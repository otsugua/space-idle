// Black holes, drawn by tracing light backwards from the camera through the curved space around them.
// Units: Schwarzschild radii (Rs = 1), c = 1, so GM = 1/2. Light is moved with the classic "Binet" form,
// a = -1.5 h² r / |r|^5 (h = r × v, conserved), which is exact for light around a hole that does not spin.
// Light that passes far from the hole is hardly bent; that part is worked out in one step (the weak-field
// formula, for an observer at a finite distance, with the second-order term), so only the middle is traced.
// Two passes: HOLE_FS traces the middle (at a lower resolution where needed), HOLE_MIX_FS lays it into the
// picture at full resolution and bends the rest of the sky in one step.
const COMMON = `
uniform sampler2D uScene; uniform sampler2D uAtlas; uniform sampler2D uLens;
uniform vec2 uRes; uniform vec2 uC; uniform float uF; uniform mat3 uCw;
uniform vec3 uPos; uniform vec3 uN; uniform vec3 uE1;
uniform vec4 uDiskG;   // inner edge, outer edge, thickness (H/R), brightness
uniform vec4 uDiskL;   // peak temperature (K), opacity, beaming exponent, exposure
uniform float uT;      // time, in Rs/c
uniform vec4 uSpot;    // hot spot: radius, phase, brightness, size
uniform float uTanA; uniform float uFar; uniform mat3 uRot;  // uRot turns today's sky back onto the one the atlas was drawn with
uniform vec4 uQ;       // step scale, most steps, impact parameter past which the bend is done in one step, noise octaves
uniform float uS; uniform vec2 uLensRes;  // the traced picture: its scale and size
vec3 bbody(float T){
  float t=clamp(T,1000.,40000.)/100.;
  float r=t<=66.?1.:clamp(1.29293618606*pow(t-60.,-0.1332047592),0.,1.);
  float g=t<=66.?clamp(0.39008157876*log(t)-0.63184144378,0.,1.):clamp(1.12989086089*pow(t-60.,-0.0755148492),0.,1.);
  float b=t>=66.?1.:(t<=19.?0.:clamp(0.54320678911*log(t-10.)-1.19625408914,0.,1.));
  return vec3(r,g,b);
}
// the whole sky around the camera: six 95° faces in one texture, for light that comes round from off the screen
vec3 atlas(vec3 w){
  vec3 a=abs(w); vec2 uv; float fi;
  if(a.x>=a.y&&a.x>=a.z){ if(w.x>0.){fi=0.;uv=vec2(w.z,w.y)/w.x;} else {fi=1.;uv=vec2(-w.z,w.y)/(-w.x);} }
  else if(a.y>=a.z){ if(w.y>0.){fi=2.;uv=vec2(w.x,w.z)/w.y;} else {fi=3.;uv=vec2(w.x,-w.z)/(-w.y);} }
  else { if(w.z>0.){fi=4.;uv=vec2(-w.x,w.y)/w.z;} else {fi=5.;uv=vec2(w.x,w.y)/(-w.z);} }
  uv=clamp(0.5+0.5*uv/uTanA,0.002,0.998);
  vec2 st=(vec2(mod(fi,3.),floor(fi/3.))+uv)/vec2(3.,2.);
  return texture2D(uAtlas,st).rgb;
}
vec3 skyAt(vec3 w){
  vec3 p=uCw*w;
  if(p.z<-0.05){
    vec2 px=uC+p.xy*uF/(-p.z);
    if(px.x>1.&&px.y>1.&&px.x<uRes.x-1.&&px.y<uRes.y-1.) return texture2D(uScene,px/uRes).rgb;
  }
  return atlas(w*uRot);
}
vec3 rayAt(vec2 px){ return normalize(vec3((px-uC)/uF,-1.))*uCw; }
// the bend of a ray that leaves pos along v (unit), from there to infinity, in one step
vec3 weak(vec3 pos, vec3 v){
  float D=length(pos), c0=-dot(pos,v)/D;
  vec3 q=-pos+dot(pos,v)*v; float b=length(q);
  if(b<1e-5) return v;
  float al=(1.+c0)*(1./b+1.4726/(b*b));   // 1.4726 = 15π/32
  return normalize(v*cos(al)+(q/b)*sin(al));
}
// bright gas keeps its colour as it saturates; only the very brightest turns white
vec3 tone(vec3 col){
  float Y=max(max(col.r,col.g),max(col.b,1e-5))*uDiskL.w;
  vec3 lum=col*uDiskL.w/Y*(1.-exp(-Y));
  return mix(lum,vec3(1.),smoothstep(1.6,5.,Y)*0.55);
}
`;

// the sky direction of each traced ray, kept to 16 bits a component in an ordinary 8-bit texture (octahedral map)
const DIRS = `
vec2 octE(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 p=n.xy; if(n.z<0.) p=(1.-abs(p.yx))*vec2(p.x>=0.?1.:-1.,p.y>=0.?1.:-1.); return p*0.5+0.5; }
vec4 encDir(vec3 d){ vec2 p=floor(clamp(octE(d),0.,1.)*65535.+0.5); vec2 hi=floor(p/256.); return vec4(hi.x,p.x-hi.x*256.,hi.y,p.y-hi.y*256.)/255.; }
vec3 decDir(vec4 e){
  vec4 q=floor(e*255.+0.5); vec2 p=(q.xz*256.+q.yw)/65535.*2.-1.;
  vec3 n=vec3(p,1.-abs(p.x)-abs(p.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
  return normalize(n);
}
`;

export const HOLE_FS = COMMON + `
void main(){
  vec3 w=rayAt(gl_FragCoord.xy/uS);
  vec3 pos=uPos, vel=w;
  vec3 hv=cross(pos,vel); float h2=dot(hv,hv), b=sqrt(h2);
  if(dot(pos,vel)>0.||b>uQ.z+4.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }   // done in one step by the next pass
  float robs=length(uPos), rOut=max(uQ.z+2.,uDiskG.y*1.2+2.);
  vec3 e1=uE1, e2=cross(uN,uE1);
  vec3 col=vec3(0.); float tr=1.; bool hit=false;
  for(int i=0;i<420;i++){
    if(float(i)>=uQ.y) break;
    float r=length(pos);
    if(r<1.){ hit=true; break; }
    // on its way out and past the disc: the rest of the bend in one step
    if(r>rOut&&dot(pos,vel)>0.){ vel=weak(pos,normalize(vel)); break; }
    if(r>uFar&&dot(pos,vel)>0.) break;
    if(tr<0.01) break;
    float dt=0.07*r*uQ.x;
    float z=dot(pos,uN); vec3 pr=pos-z*uN; float rc=length(pr);
    bool inD=uDiskG.w>0.&&rc<uDiskG.y*1.05&&rc>uDiskG.x*0.8&&abs(z)<3.5*uDiskG.z*rc+0.2;
    bool nearD=uDiskG.w>0.&&rc<uDiskG.y*1.05&&abs(z)<6.*uDiskG.z*rc+1.5;
    if(nearD) dt=min(dt,max(0.04,0.45*uDiskG.z*rc)*uQ.x);
    float sp=length(vel);
    vec3 acc=-1.5*h2*pos/pow(r,5.);
    vel+=acc*dt*0.5; pos+=vel*dt; r=length(pos); acc=-1.5*h2*pos/pow(r,5.); vel+=acc*dt*0.5;
    if(inD){
      z=dot(pos,uN); pr=pos-z*uN; rc=length(pr);
      float hh=uDiskG.z*rc;
      float rad=smoothstep(uDiskG.x*0.9,uDiskG.x*1.3,rc)*(1.-smoothstep(uDiskG.y*0.45,uDiskG.y,rc));
      float dens=exp(-z*z/(2.*hh*hh))*rad;
      vec3 k=-normalize(vel);
      float gg=sqrt(max(1.-1./r,0.02)/(1.-1./robs));   // the climb out of the hole's gravity reddens the light
      float ds=sp*dt;
      if(dens>0.003){
        float ph=atan(dot(pr,e2),dot(pr,e1));
        float om=sqrt(0.5/(rc*rc*rc));
        float pc=ph-om*uT;
        float lr=log(rc);
        // gas sheared by the faster inner orbits: long streaks along the orbit, a slight spiral, thin lanes
        float sw=pc+lr*1.3;
        float n1=snoise(vec3(cos(sw)*2.1,sin(sw)*2.1,lr*11.+z/rc*1.5));
        float n2=uQ.w>1.5?snoise(vec3(cos(sw)*5.,sin(sw)*5.,lr*30.+3.7)):0.;
        float n3=uQ.w>2.5?snoise(vec3(cos(sw)*12.,sin(sw)*12.,lr*70.+9.1)):0.;
        float lane=0.75+0.25*sin(lr*42.+n1*2.5);
        float tex=clamp((0.58+0.5*n1+0.26*n2+0.14*n3)*lane,0.03,1.9);
        vec3 vd=normalize(cross(uN,pr));
        float be=min(0.92,sqrt(0.5/max(rc-1.,0.25)));
        float gd=sqrt(1.-be*be)/(1.-be*dot(vd,k));   // Doppler: gas coming towards us is brighter and bluer
        float g=gd*gg;
        float x=uDiskG.x/rc;
        float tp=pow(x,0.75)*pow(max(1.-sqrt(x*0.97),0.001),0.25)/0.488;   // a thin disc's temperature, 1 at its hottest
        vec3 bb=pow(bbody(uDiskL.x*tp*g),vec3(1.6));
        float I=dens*tex*pow(g,uDiskL.z)*tp*tp;
        col+=tr*bb*I*ds*uDiskG.w;
        tr*=exp(-dens*tex*ds*uDiskL.y);
      }
      if(uSpot.z>0.){
        vec3 ps=uSpot.x*(cos(uSpot.y)*e1+sin(uSpot.y)*e2);
        vec3 dq=pos-ps; vec3 vd=normalize(cross(uN,ps));
        // a blob of hot gas, drawn out along its orbit by the shear
        float da=dot(dq,vd), dn=dot(dq,uN); vec3 drv=dq-da*vd-dn*uN;
        float w2=uSpot.w*uSpot.w;
        float s=exp(-(da*da/(2.*w2*9.)+dot(drv,drv)/(2.*w2)+dn*dn/(2.*w2*0.5)));
        if(s>0.002){
          float be=min(0.92,sqrt(0.5/max(uSpot.x-1.,0.25)));
          float g=sqrt(1.-be*be)/(1.-be*dot(vd,k))*gg;
          col+=tr*bbody(uDiskL.x*1.25*g)*s*pow(g,uDiskL.z)*uSpot.z*ds;
        }
      }
    }
  }
  vec3 sky=hit?vec3(0.):skyAt(normalize(vel));
  gl_FragColor=vec4(sky*tr+tone(col),1.);
}`;

// where the device can write two pictures at once: the traced pass keeps the glowing gas, how much sky shows through,
// and where that sky is; the full-size pass then looks the sky up for every pixel, so the stars stay sharp
export const HOLE_FS2 = '#extension GL_EXT_draw_buffers : require\n' + COMMON.replace('vec3 bbody', DIRS + 'vec3 bbody') + HOLE_FS.slice(COMMON.length)
  .replace('gl_FragColor=vec4(0.,0.,0.,1.); return;', 'gl_FragData[0]=vec4(0.,0.,0.,1.); gl_FragData[1]=encDir(weak(uPos,w)); return;')
  .replace(`  vec3 sky=hit?vec3(0.):skyAt(normalize(vel));
  gl_FragColor=vec4(sky*tr+tone(col),1.);`, `  gl_FragData[0]=vec4(tone(col),hit?0.:tr);
  gl_FragData[1]=encDir(normalize(vel));`);

export const HOLE_MIX_FS = COMMON + `
void main(){
  vec3 w=rayAt(gl_FragCoord.xy);
  float b=length(cross(uPos,w));
  vec3 far=skyAt(weak(uPos,w));
  if(dot(uPos,w)>0.||b>=uQ.z+2.){ gl_FragColor=vec4(far,1.); return; }
  vec3 near=texture2D(uLens,gl_FragCoord.xy*uS/uLensRes).rgb;
  gl_FragColor=vec4(mix(near,far,clamp((b-uQ.z)*0.5,0.,1.)),1.);
}`;

export const HOLE_MIX_FS2 = COMMON + DIRS + `
uniform sampler2D uLensD;
void main(){
  vec3 w=rayAt(gl_FragCoord.xy);
  float b=length(cross(uPos,w));
  vec3 far=skyAt(weak(uPos,w));
  if(dot(uPos,w)>0.||b>=uQ.z+2.){ gl_FragColor=vec4(far,1.); return; }
  // the four traced rays round this pixel: their gas blended as usual; their sky directions blended where they agree,
  // so a star falls where it should between them; where they don't (the thin rings of light that went round the hole) their skies are
  vec2 tp=gl_FragCoord.xy*uS-0.5, i0=floor(tp), f=tp-i0;
  vec3 em=vec3(0.), dsum=vec3(0.), sk=vec3(0.); float sw=0.;
  vec3 dd[4]; float kk[4];
  for(int j=0;j<4;j++){
    vec2 o=vec2(mod(float(j),2.),floor(float(j)/2.));
    vec2 uv=(i0+o+0.5)/uLensRes;
    vec4 E=texture2D(uLens,uv);
    float k=(o.x>0.5?f.x:1.-f.x)*(o.y>0.5?f.y:1.-f.y);
    vec3 d=decDir(texture2D(uLensD,uv));
    em+=E.rgb*k; float ka=k*E.a; sw+=ka; dsum+=d*ka; dd[j]=d; kk[j]=ka;
  }
  vec3 sky=vec3(0.);
  if(sw>1e-4){
    if(length(dsum)/sw>0.9998) sky=skyAt(normalize(dsum));
    else { for(int j=0;j<4;j++) if(kk[j]>0.) sky+=skyAt(dd[j])*kk[j]; sky/=sw; }
  }
  // the gas again with a sharper (Catmull-Rom) filter: nine reads of the smoothly filtered picture instead of the plain blend
  {
    vec2 w0=f*(-0.5+f*(1.-0.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(0.5+f*(2.-1.5*f)), w3=f*f*(-0.5+0.5*f);
    vec2 w12=w1+w2, t0=(i0-0.5)/uLensRes, t3=(i0+2.5)/uLensRes, t12=(i0+0.5+w2/w12)/uLensRes;
    vec3 c=(texture2D(uLens,vec2(t0.x,t0.y)).rgb*w0.x+texture2D(uLens,vec2(t12.x,t0.y)).rgb*w12.x+texture2D(uLens,vec2(t3.x,t0.y)).rgb*w3.x)*w0.y
          +(texture2D(uLens,vec2(t0.x,t12.y)).rgb*w0.x+texture2D(uLens,vec2(t12.x,t12.y)).rgb*w12.x+texture2D(uLens,vec2(t3.x,t12.y)).rgb*w3.x)*w12.y
          +(texture2D(uLens,vec2(t0.x,t3.y)).rgb*w0.x+texture2D(uLens,vec2(t12.x,t3.y)).rgb*w12.x+texture2D(uLens,vec2(t3.x,t3.y)).rgb*w3.x)*w3.y;
    em=max(c,vec3(0.));
  }
  vec3 near=em+sky*sw;
  gl_FragColor=vec4(mix(near,far,clamp((b-uQ.z)*0.5,0.,1.)),1.);
}`;
