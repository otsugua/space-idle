// GLSL — WebGL 1 (GLSL ES 1.00)

export const VS_QUAD = `
attribute vec2 aP; uniform vec4 uRect; uniform vec2 uRes;
void main(){ vec2 px=mix(uRect.xy,uRect.zw,aP); gl_Position=vec4(px/uRes*2.-1.,0.,1.); }`;

// Ruído simplex 3D (Ian McEwan, Ashima Arts — licença MIT) + utilitários
export const NOISE = `
#define PI 3.14159265
#define D2R 0.01745329
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float f=0.,a=0.5; for(int i=0;i<6;i++){ f+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return f; }
float fbm3(vec3 p){ float f=0.,a=0.5; for(int i=0;i<3;i++){ f+=a*snoise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return f; }
float ridge(vec3 p){ float f=0.,a=0.5; for(int i=0;i<5;i++){ float n=1.-abs(snoise(p)); f+=a*n*n; p=p*2.1+vec3(3.1,1.3,7.7); a*=0.5; } return f; }
vec3 hash3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453123); }
float wdeg(float a){ return mod(a+180.,360.)-180.; }
vec3 LL(float la,float lo){ float a=la*D2R,o=lo*D2R; return vec3(cos(a)*cos(o),sin(a),-cos(a)*sin(o)); }
float adeg(vec3 p,vec3 c){ return acos(clamp(dot(p,c),-1.,1.))/D2R; }
float blob(float la,float lo,float lc,float oc,float rx,float ry,float w){
  float dx=wdeg(lo-oc)*cos(lc*D2R); float dy=la-lc;
  float e=sqrt(dx*dx/(rx*rx)+dy*dy/(ry*ry))+w;
  return 1.-smoothstep(0.7,1.0,e);
}
`;

// Corpos: crateras e raios
export const GEN_COMMON = `
uniform vec2 uRes; uniform sampler2D uMask; uniform vec3 uSeed;
vec2 craters(vec3 p,float freq,float dens){
  vec3 q=p*freq; vec3 i=floor(q); vec3 f=fract(q); float h=0.,br=0.;
  for(int iz=-1;iz<=1;iz++) for(int iy=-1;iy<=1;iy++) for(int ix=-1;ix<=1;ix++){
    vec3 g=vec3(float(ix),float(iy),float(iz));
    vec3 o=hash3(i+g+uSeed);
    if(o.x<dens){
      vec3 c=g+o*0.8+0.1; float d=length(c-f);
      float r=0.16+0.3*o.y*o.y; float t=d/r;
      if(t<2.4){
        float bowl=t<1.?(t*t-1.)*0.9:0.;
        float rim=exp(-(t-1.)*(t-1.)/0.05)*0.4;
        float ej=t>1.?exp(-(t-1.)*3.)*0.12:0.;
        float peak=(r>0.33&&t<0.22)?(0.22-t)*2.:0.;
        h+=(bowl+rim+ej+peak)*r;
        if(o.z>0.84) br+=t<1.3?0.55:exp(-(t-1.3)*2.)*0.55;
      }
    }
  }
  return vec2(h,br);
}
float rays(vec3 p,vec3 c,float len){
  float d=acos(clamp(dot(p,c),-1.,1.));
  vec3 e1=normalize(cross(c,vec3(0.013,1.,0.007))); vec3 e2=cross(c,e1);
  float a=atan(dot(p,e2),dot(p,e1));
  float s=snoise(vec3(cos(a)*9.,sin(a)*9.,c.x*7.+d*2.));
  return smoothstep(0.25,0.9,s)*exp(-d/len)*smoothstep(0.02,0.06,d)+exp(-d*d/0.0015)*0.7;
}
float cells(vec3 p,float freq,float dens,out float id){
  vec3 q=p*freq; vec3 i=floor(q); vec3 f=fract(q); float md=9.; id=0.;
  for(int iz=-1;iz<=1;iz++) for(int iy=-1;iy<=1;iy++) for(int ix=-1;ix<=1;ix++){
    vec3 g=vec3(float(ix),float(iy),float(iz)); vec3 o=hash3(i+g+uSeed*1.7);
    if(o.x<dens){ float d=length(g+o-f)/(0.4+0.6*o.y); if(d<md){ md=d; id=o.z; } }
  }
  return md;
}
`;

export const GEN_MAIN = `
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float lon=(uv.x-0.5)*2.*PI, lat=(uv.y-0.5)*PI;
  vec3 p=vec3(cos(lat)*cos(lon),sin(lat),-cos(lat)*sin(lon));
  gl_FragColor=BODYFN(p,lat/D2R,lon/D2R,uv);
}`;

// ---------- Mapas de superfície por corpo: vec4(cor, altura) ----------
export const BODY_GLSL = {
sol: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // the chromosphere, a few thousand km above the visible surface, as solar telescopes photograph it: in the ultraviolet
  // light of hot helium (30.4 nm, which NASA's SDO shows in orange) or the red light of hydrogen.
  // r: brightness, g: active regions, b: filaments, a: a number per cell for the shimmer
  vec3 wq=p+0.035*vec3(snoise(p*14.+uSeed),snoise(p*14.+uSeed+5.),snoise(p*14.+uSeed+9.));
  // the network: bright knots along the edges of supergranules, cells of rising gas about 30,000 km across
  float sid; float sg=cells(wq,24.,1.,sid);
  float net=smoothstep(0.5,1.05,sg)*(0.55+0.45*snoise(p*95.+uSeed));
  // mottles and fibrils: small bright and dark blobs, and short streaks between them
  float m1=fbm(p*30.+uSeed*1.3), m2=snoise(p*140.+uSeed*2.1);
  float I=0.42+0.3*m1+0.08*m2+0.24*net;
  float pl=0., spot=0.;
  for(int i=0;i<9;i++){
    // the same groups the flares and loops come from (see region() in the body shader)
    vec3 h=hash3(vec3(float(i)*7.13,uSeed.y,3.7));
    float lat=(h.x<0.5?1.:-1.)*(8.+h.y*24.), lon=h.z*360.;
    vec3 c=LL(lat,lon);
    float d=adeg(p,c), sz=0.6+h.y*1.6;
    if(d>sz*9.) continue;
    vec3 e=normalize(cross(vec3(0.,1.,0.),c)), u=cross(c,e), q=p-c;
    float x=dot(q,e)/D2R, y=dot(q,u)/D2R;
    // plage: bright gas over the group's magnetic field, much wider than its spots, with a ragged edge
    float ar=1.-smoothstep(0.5,1.,d/(sz*5.)+0.45*fbm3(p*16.+float(i)*3.1));
    // inside it, bright loops and knots stretched between the group's two magnetic poles, east to west
    float st=0.5+0.5*snoise(vec3(x*0.9,y*2.6,float(i)*5.));
    float kn=pow(max(0.,snoise(p*120.+float(i))),2.);
    pl=max(pl,ar);
    I+=ar*(0.24+0.3*st+0.4*kn)*(0.65+0.35*h.y);
    // the spots themselves: dark in hydrogen light (in helium light the loops above hide them)
    vec3 c2=normalize(c+e*(0.02+0.03*h.x));
    float wob=snoise(p*40.+float(i))*0.25;
    spot=max(spot,1.-smoothstep(0.3*sz,0.48*sz,d+wob*0.3));
    spot=max(spot,(1.-smoothstep(0.22*sz,0.36*sz,adeg(p,c2)+wob*0.3))*step(0.4,h.x));
  }
  // filaments: prominences seen from above, long dark threads of cooler gas held up by magnetic fields.
  // The same ones stand out as prominences when the Sun's turning brings them to the edge
  float fil=0.;
  for(int j=0;j<9;j++){
    vec3 h=hash3(vec3(float(j)*5.31+2.,uSeed.z,8.9));
    vec3 c=LL((h.x<0.5?1.:-1.)*(12.+h.y*48.),h.z*360.+float(j)*40.);
    if(dot(p,c)<0.9) continue;
    float an=h.x*10.7+h.y*2.;
    vec3 e0=normalize(cross(vec3(0.,1.,0.),c)), n0=cross(c,e0);
    vec3 e=e0*cos(an)+n0*sin(an), u=cross(c,e), q=p-c;
    float x=dot(q,e)/D2R, y=dot(q,u)/D2R, L=5.+h.y*11.;
    float yy=y-sin(x*0.3+h.z*6.)*1.3-snoise(vec3(x*0.25,h.x*9.,1.))*1.1;
    float w=(0.35+0.45*h.z)*(1.-smoothstep(0.55,1.,abs(x)/L))*(0.55+0.45*snoise(vec3(x*0.7,h.y*7.,2.)));
    fil=max(fil,(1.-smoothstep(w*0.35,w,abs(yy)))*step(0.02,w));
  }
  I=mix(I,0.1,spot*0.8);
  I*=1.-fil*0.7;
  return vec4(clamp(I,0.,1.),pl,fil,fract(sid*7.3));
}`,
proxb: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // artist's impression: locked to its star, a sea on the day side and ice everywhere else
  float n=fbm(p*2.2+uSeed), n2=fbm3(p*7.+4.), n3=fbm3(p*22.+1.);
  float d=adeg(p,LL(0.,0.))+n*26.+n2*8.;
  float sea=1.-smoothstep(38.,46.,d);
  float land=smoothstep(0.15,0.45,fbm(p*4.+9.)+n3*0.2)*(1.-smoothstep(60.,95.,d));
  vec3 ice=mix(vec3(0.78,0.8,0.84),vec3(0.93,0.93,0.95),smoothstep(-0.3,0.5,n2));
  ice=mix(ice,vec3(0.6,0.64,0.72),smoothstep(0.55,0.8,abs(snoise(p*9.)))*0.35);
  vec3 rock=mix(vec3(0.36,0.27,0.22),vec3(0.52,0.4,0.31),smoothstep(-0.4,0.6,n3));
  vec3 ocean=mix(vec3(0.03,0.09,0.15),vec3(0.06,0.16,0.24),smoothstep(-0.5,0.5,n2));
  vec3 col=mix(ice,rock,land*(1.-sea)); col=mix(col,ocean,sea);
  col=mix(col,vec3(0.55,0.62,0.68),(1.-smoothstep(0.,6.,abs(d-44.)))*0.5);
  float cl=smoothstep(0.05,0.55,fbm(p*3.+vec3(2.,7.,1.)+n*0.8))*(1.-smoothstep(20.,40.,d+n*10.));
  col=mix(col,vec3(0.92,0.92,0.9),cl*0.8);
  float h=mix(0.3+n2*0.1,-0.2,sea)+land*0.25+n3*0.05;
  return vec4(col,h);
}`,
barnb: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // artist's impression: a hot, airless rock baked by its star
  float n=fbm(p*2.6+uSeed), n2=fbm3(p*8.+3.), n3=fbm3(p*24.);
  vec2 c1=craters(p,3.5,0.35), c2=craters(p,9.,0.5), c3=craters(p,22.,0.55);
  float mare=smoothstep(0.05,0.35,n+n2*0.3);
  vec3 col=mix(vec3(0.46,0.4,0.35),vec3(0.2,0.18,0.17),mare);
  col=mix(col,vec3(0.52,0.35,0.24),smoothstep(0.2,0.6,n2)*0.35);
  col*=0.85+0.3*n3;
  col=mix(col,col*1.35,clamp(c2.y+c3.y,0.,1.)*0.5);
  float h=c1.x*0.9+c2.x*0.5+c3.x*0.3-mare*0.15+n*0.08;
  return vec4(col,h);
}`,
epserib: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // artist's impression: a cold gas giant, banded like Jupiter
  vec3 q=vec3(p.x,p.y*9.,p.z)*1.3+uSeed;
  float w=fbm(q), w2=fbm3(vec3(p.x*3.,p.y*30.,p.z*3.)+w*1.5);
  float lp=la+w*3.5;
  float b=0.5+0.5*sin(lp*0.32+w2*0.8)+0.25*sin(lp*0.9+1.);
  vec3 c=mix(vec3(0.6,0.54,0.46),vec3(0.86,0.8,0.69),clamp(b,0.,1.));
  c=mix(c,vec3(0.55,0.6,0.66),smoothstep(55.,80.,abs(la))*0.5);
  float dx=wdeg(lo+60.)*cos(28.*D2R)/11., dy=(la+28.)/6.;
  float ds=length(vec2(dx,dy))+w*0.2;
  c=mix(c,vec3(0.78,0.64,0.5),1.-smoothstep(0.6,1.,ds));
  c=mix(c,vec3(0.96,0.93,0.86),(1.-smoothstep(0.,0.35,ds))*0.6);
  return vec4(c,0.5);
}`,
tauf: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // artist's impression, if it exists: a cold super-Earth of ice sheets, dark rock and frozen seas
  float n=fbm(p*1.8+uSeed), n2=fbm3(p*6.+2.), n3=fbm3(p*20.+5.);
  float land=smoothstep(0.0,0.25,n+n2*0.25);
  vec3 rock=mix(vec3(0.3,0.28,0.27),vec3(0.46,0.42,0.38),smoothstep(-0.4,0.5,n3));
  vec3 sea=mix(vec3(0.62,0.72,0.8),vec3(0.8,0.86,0.9),smoothstep(-0.4,0.6,n2));
  vec3 col=mix(sea,rock,land);
  float snow=smoothstep(0.1,0.5,n2*0.6+abs(la)/90.-0.2+n3*0.2);
  col=mix(col,vec3(0.92,0.94,0.97),snow*land*0.85);
  float cr=1.-smoothstep(0.,0.04,abs(snoise(p*14.+n)));
  col=mix(col,vec3(0.4,0.5,0.6),cr*(1.-land)*0.5);
  float cl=smoothstep(0.15,0.6,fbm(vec3(p.x*1.5,p.y*4.,p.z*1.5)+n*0.6+7.));
  col=mix(col,vec3(0.88,0.9,0.92),cl*0.55);
  return vec4(col,land*0.4+n3*0.08-cr*0.05);
}`,
trap1e: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  // artist's impression: locked to its star, a wide sea on the day side under a deck of cloud, ice on the night side
  float n=fbm(p*2.+uSeed), n2=fbm3(p*7.+1.), n3=fbm3(p*21.+8.);
  float d=adeg(p,LL(0.,0.))+n*30.+n2*8.;
  float isl=smoothstep(0.32,0.5,fbm(p*5.+3.)+n3*0.15);
  float sea=1.-smoothstep(62.,74.,d);
  vec3 ocean=mix(vec3(0.04,0.14,0.22),vec3(0.08,0.24,0.32),smoothstep(-0.4,0.6,n2));
  vec3 rock=mix(vec3(0.38,0.3,0.24),vec3(0.55,0.46,0.34),smoothstep(-0.4,0.6,n3));
  vec3 ice=mix(vec3(0.8,0.82,0.86),vec3(0.94,0.95,0.97),smoothstep(-0.3,0.5,n2));
  vec3 col=mix(ice,rock,smoothstep(0.3,0.6,n+0.3)*0.4*(1.-smoothstep(70.,120.,d)));
  col=mix(col,ocean,sea*(1.-isl));
  col=mix(col,rock,sea*isl);
  float cl=smoothstep(0.1,0.6,fbm(p*2.6+vec3(5.,1.,3.)+n))*(1.-smoothstep(25.,55.,d+n*12.));
  cl=max(cl,smoothstep(0.3,0.7,fbm3(vec3(p.x*2.,p.y*6.,p.z*2.)+9.))*0.5*(1.-smoothstep(50.,80.,d)));
  col=mix(col,vec3(0.94,0.94,0.93),cl*0.85);
  return vec4(col,mix(0.3+n3*0.08,-0.2+isl*0.4,sea)+n*0.06);
}`,
terra: `
float landAt(vec2 m){ float s=0.; vec2 tx=vec2(1./1024.,1./512.)*1.3;
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture2D(uMask,m+vec2(float(i),float(j))*tx).r; return s/9.; }
float inlandAt(vec2 m){ float s=0.;
  for(int i=0;i<12;i++){ float a=float(i)*0.5236; vec2 o=vec2(cos(a)*0.5,sin(a));
    s+=texture2D(uMask,m+o*0.012).r+texture2D(uMask,m+o*0.026).r; } return s/24.; }
float pop(float la,float lo){
  float p=blob(la,lo,50.,10.,18.,9.,0.);
  p=max(p,blob(la,lo,40.,-4.,7.,4.,0.)); p=max(p,blob(la,lo,25.,80.,12.,10.,0.));
  p=max(p,blob(la,lo,32.,115.,11.,10.,0.)); p=max(p,blob(la,lo,37.,-82.,12.,7.,0.));
  p=max(p,blob(la,lo,36.,138.,5.,4.,0.)); p=max(p,blob(la,lo,-23.,-46.,7.,5.,0.));
  p=max(p,blob(la,lo,30.,31.,3.,5.,0.)); p=max(p,blob(la,lo,20.,-100.,6.,5.,0.));
  p=max(p,blob(la,lo,36.,-120.,4.,6.,0.)); p=max(p,blob(la,lo,-7.,110.,7.,2.,0.));
  p=max(p,blob(la,lo,8.,6.,5.,4.,0.)); p=max(p,blob(la,lo,55.,38.,8.,4.,0.));
  p=max(p,blob(la,lo,-34.,-60.,4.,3.,0.)); p=max(p,blob(la,lo,-33.,150.,3.,4.,0.));
  return p;
}
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec2 m=vec2(uv.x,1.-uv.y);
  float n=fbm(p*5.+uSeed), n2=fbm(p*17.+4.);
  float raw=landAt(m+vec2(fbm3(p*18.),fbm3(p*18.+5.))*0.0018);
  float land=smoothstep(0.42,0.58,raw+n2*0.12);
  float inl=inlandAt(m);
  float A=abs(la);
  vec3 ocean=mix(vec3(0.008,0.035,0.1),vec3(0.03,0.13,0.22),smoothstep(0.05,0.5,raw)*0.85+0.08*n);
  float des=blob(la,lo,23.,12.,36.,10.,n*.3);
  des=max(des,blob(la,lo,24.,46.,11.,9.,n*.3)); des=max(des,blob(la,lo,-25.,132.,15.,9.,n*.3));
  des=max(des,blob(la,lo,43.,103.,14.,6.,n*.3)); des=max(des,blob(la,lo,-23.,21.,6.,6.,n*.3));
  des=max(des,blob(la,lo,30.,62.,10.,7.,n*.3)); des=max(des,blob(la,lo,34.,-112.,7.,7.,n*.3));
  des=max(des,blob(la,lo,-23.,-69.,2.5,9.,n*.3)); des=max(des,blob(la,lo,42.,62.,10.,5.,n*.3));
  des=max(des,blob(la,lo,27.,71.,5.,5.,n*.3));
  float rain=max(max(blob(la,lo,-4.,-62.,17.,11.,n*.3),blob(la,lo,0.,22.,10.,6.,n*.3)),blob(la,lo,0.,110.,15.,8.,n*.4));
  vec3 grass=vec3(0.25,0.29,0.13), forest=vec3(0.08,0.15,0.06), boreal=vec3(0.06,0.11,0.075);
  vec3 sand=vec3(0.74,0.6,0.4), tundra=vec3(0.38,0.36,0.3), rock=vec3(0.4,0.35,0.3);
  vec3 lc=mix(grass,forest,smoothstep(-0.25,0.35,n));
  lc=mix(lc,boreal,smoothstep(47.,56.,A+n*6.)*step(0.,la));
  lc=mix(lc,tundra,smoothstep(62.,70.,A+n*5.));
  lc=mix(lc,vec3(0.05,0.16,0.045),rain);
  lc=mix(lc,mix(sand,rock,0.5),smoothstep(0.,0.6,n*0.5+0.5)*smoothstep(12.,22.,A)*(1.-smoothstep(30.,38.,A))*0.4);
  lc=mix(lc,sand*(0.85+0.25*fbm3(p*30.)),des);
  float mtn=ridge(p*8.+uSeed)*smoothstep(0.55,0.95,inl)*(0.5+0.5*n2);
  lc=mix(lc,rock*1.15,clamp(mtn*0.7,0.,1.));
  lc=mix(lc,vec3(0.9,0.9,0.92),smoothstep(0.75,0.95,mtn)*smoothstep(25.,45.,A+n*20.));
  float ice=(1.-smoothstep(-66.,-61.,la+n*3.))+blob(la,lo,73.,-41.,12.,11.,n*.2);
  vec3 col=mix(ocean,lc,land);
  col=mix(col,vec3(0.9,0.92,0.95),clamp(ice,0.,1.)*land);
  col=mix(col,vec3(0.78,0.84,0.9),(1.-land)*smoothstep(77.,84.,la+n*5.));
  float h=mix(0.42,0.55+inl*0.12+mtn*0.35,land);
  return vec4(col,h);
}
vec4 aux(vec3 p,float la,float lo,vec2 uv){
  vec3 q=p*2.1+uSeed;
  vec3 w=vec3(fbm3(q+vec3(1.7,9.2,0.)),fbm3(q+vec3(8.3,2.8,4.)),fbm3(q+vec3(3.,6.,1.)));
  float A=abs(la);
  float c=fbm(q*1.5+w*1.6);
  float det=fbm(p*13.+w*2.5);
  float zon=exp(-A*A/60.)*0.22+exp(-(A-55.)*(A-55.)/220.)*0.32-exp(-(A-25.)*(A-25.)/80.)*0.28+0.02;
  float sp=0.;
  vec3 sc[4]; sc[0]=LL(50.,-30.); sc[1]=LL(-52.,70.); sc[2]=LL(16.,-125.); sc[3]=LL(-48.,-120.);
  for(int i=0;i<4;i++){
    vec3 cc=sc[i]; float d=acos(clamp(dot(p,cc),-1.,1.));
    if(d<0.3){ vec3 e1=normalize(cross(cc,vec3(0.,1.,0.))); vec3 e2=cross(cc,e1);
      float a=atan(dot(p,e2),dot(p,e1)); float s=sin(a*2.+log(d+0.01)*(i==2?5.:4.)*(cc.y>0.?1.:-1.));
      sp+=smoothstep(0.2,0.9,s)*exp(-d/0.12)*0.6+exp(-d*d/0.0006)*0.6*(i==2?-1.:0.); }
  }
  float cl=smoothstep(0.08,0.7,c+det*0.38+zon+sp);
  vec2 m=vec2(uv.x,1.-uv.y);
  float land=smoothstep(0.5,0.62,texture2D(uMask,m).r);
  float pp=pop(la,lo);
  float cities=smoothstep(0.62,0.9,snoise(p*95.)*0.5+0.5+fbm3(p*30.)*0.35)*(0.18+pp)
              +smoothstep(0.78,0.96,snoise(p*240.)*0.5+0.5)*pp*0.7;
  cities*=land*(1.-smoothstep(62.,70.,A));
  return vec4(cl,clamp(cities,0.,1.),1.-land,1.);
}`,

lua: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed);
  // lava flooded the basins unevenly: ragged shorelines at several scales
  la+=fbm3(p*4.+2.)*7.+fbm3(p*13.+9.)*2.6+fbm3(p*36.)*0.9;
  lo+=fbm3(p*4.+7.)*9.+fbm3(p*13.+4.)*3.2+fbm3(p*36.+3.)*1.1;
  float w=n*0.18;
  float m=blob(la,lo,18.,-57.,22.,26.,w);
  m=max(m,blob(la,lo,4.,-42.,16.,14.,w)); m=max(m,blob(la,lo,33.,-16.,17.,13.,w*.8));
  m=max(m,blob(la,lo,28.,17.,9.,9.,w*.8)); m=max(m,blob(la,lo,8.5,31.,12.,9.,w));
  m=max(m,blob(la,lo,17.,59.,6.,7.,w*.6)); m=max(m,blob(la,lo,-8.,51.,7.,10.,w));
  m=max(m,blob(la,lo,-15.,35.,5.,5.,w*.8)); m=max(m,blob(la,lo,-21.,-17.,10.,8.,w));
  m=max(m,blob(la,lo,-24.,-39.,5.,5.,w*.8)); m=max(m,blob(la,lo,56.,-5.,30.,4.5,w*1.2));
  m=max(m,blob(la,lo,13.,4.,5.,4.,w*.8)); m=max(m,blob(la,lo,27.,147.,4.,4.,w*.8));
  m=max(m,blob(la,lo,-19.,-93.,4.,4.,w*.8)); m=max(m,blob(la,lo,-1.,-30.,10.,6.,w));
  vec2 c1=craters(p,3.,0.35), c2=craters(p,8.,0.45), c3=craters(p,19.,0.5), c4=craters(p,45.,0.5);
  float h=c1.x*0.9+c2.x*0.55+c3.x*0.32+c4.x*0.18+fbm3(p*14.)*0.04;
  float br=c1.y*0.6+c2.y*0.7+c3.y*0.5+c4.y*0.3;
  h=mix(h,h*0.3-0.06,m);
  float ray=rays(p,LL(-43.3,-11.2),0.9)*0.65+rays(p,LL(9.6,-20.1),0.45)*0.45+rays(p,LL(8.1,-38.),0.25)*0.3;
  // flows of different ages: titanium-rich lava is darker and bluer (Tranquillitatis), older flows browner
  float ti=blob(la,lo,8.5,31.,14.,11.,0.)+blob(la,lo,4.,-42.,16.,14.,0.)*0.6+smoothstep(0.1,0.6,fbm3(p*7.+5.))*0.5;
  float flow=fbm3(p*9.+1.)*0.045+fbm3(p*26.)*0.02;
  float hl=fbm3(p*6.+3.)*0.06+fbm3(p*19.)*0.03;
  float alb=mix(0.62+hl,0.26-ti*0.04+flow,m)+n*0.04+br*0.16+ray*0.22+fbm3(p*22.)*0.035;
  vec3 col=alb*mix(vec3(1.0,0.97,0.93),mix(vec3(0.95,0.92,0.88),vec3(0.84,0.89,1.),clamp(ti,0.,1.)),m*0.8);
  return vec4(col,clamp(0.5+h*0.5,0.,1.));
}`,

mercurio: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*2.5+uSeed);
  vec2 c1=craters(p,3.,0.4), c2=craters(p,8.,0.5), c3=craters(p,20.,0.55), c4=craters(p,46.,0.55);
  float plains=smoothstep(0.1,0.45,fbm(p*1.6+9.));
  float h=c1.x*0.8+c2.x*0.55+c3.x*0.35+c4.x*0.2;
  h=mix(h,h*0.45,plains);
  float dc=adeg(p,LL(30.5,-170.8));
  float cal=1.-smoothstep(18.,21.,dc+n*2.);
  h+=cal*-0.08+exp(-pow((dc-20.)/1.2,2.))*0.25+exp(-pow((dc-24.)/1.5,2.))*0.12;
  float br=c1.y*0.5+c2.y*0.7+c3.y*0.6+c4.y*0.4;
  float ray=rays(p,LL(-58.,-120.),0.6)*0.6+rays(p,LL(23.,26.),0.4)*0.4;
  float alb=0.45+n*0.06+plains*0.05+br*0.15+ray*0.2+cal*0.06+fbm3(p*25.)*0.03;
  vec3 col=alb*vec3(0.98,0.93,0.86);
  return vec4(col,clamp(0.5+h*0.5,0.,1.));
}`,

venus: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float sl=lo*D2R+abs(la*D2R)*1.3;
  vec3 q=vec3(cos(sl)*1.1,sin(sl)*1.1,la*D2R*3.2)+uSeed;
  float w=fbm(q*1.5);
  float n=fbm(q+w*0.7);
  float fine=fbm3(vec3(cos(sl)*4.,sin(sl)*4.,la*D2R*14.)+w);
  vec3 c=mix(vec3(0.84,0.74,0.55),vec3(0.98,0.94,0.84),smoothstep(-0.55,0.55,n+fine*0.25));
  c*=0.93+0.07*(1.-smoothstep(55.,75.,abs(la)));
  c=mix(c,vec3(0.95,0.92,0.86),smoothstep(70.,85.,abs(la))*0.5);
  return vec4(c,0.5);
}`,

marte: `
float volc(vec3 p,vec3 c,float r){ float d=acos(clamp(dot(p,c),-1.,1.)); float cone=pow(max(0.,1.-d/r),1.4); return cone-(1.-smoothstep(r*0.06,r*0.13,d))*0.35; }
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*2.5+uSeed), n2=fbm(p*3.5+3.)*0.6+fbm3(p*12.)*0.25;
  float w=n*0.3;
  float la2=la+fbm3(p*5.+1.)*6.+fbm3(p*16.)*2.2, lo2=lo+fbm3(p*5.+6.)*8.+fbm3(p*16.+2.)*2.8;
  float dk=blob(la2,lo2,8.,70.,11.,18.,w);
  dk=max(dk,blob(la2,lo2,-4.,8.,22.,5.,w)); dk=max(dk,blob(la2,lo2,-10.,35.,25.,7.,w));
  dk=max(dk,blob(la2,lo2,45.,-30.,18.,10.,w)); dk=max(dk,blob(la2,lo2,-25.,-40.,22.,10.,w));
  dk=max(dk,blob(la2,lo2,-20.,145.,30.,10.,w)); dk=max(dk,blob(la2,lo2,-20.,105.,18.,9.,w));
  dk=max(dk,blob(la2,lo2,-26.,-87.,7.,5.,w*.8)); dk=max(dk,blob(la2,lo2,58.,60.,30.,6.,w));
  dk*=0.7+0.3*n2;
  float south=1.-smoothstep(-12.,12.,la+n*22.+12.*sin(lo*D2R));
  vec2 c1=craters(p,4.,0.3), c2=craters(p,10.,0.45), c3=craters(p,25.,0.5);
  float cr=c1.x*0.8+c2.x*0.5+c3.x*0.3;
  float h=mix(-0.12,0.08,south)+cr*mix(0.3,1.,south)+n*0.07;
  h+=blob(la,lo,2.,-110.,30.,30.,0.)*0.2;
  h+=volc(p,LL(18.65,-133.8),0.12)*1.4+volc(p,LL(-8.3,-120.1),0.05)*0.8+volc(p,LL(1.5,-113.),0.05)*0.8+volc(p,LL(11.8,-104.5),0.05)*0.8;
  float t=clamp((lo+95.)/52.,0.,1.);
  float ctr=-8.+2.5*sin(t*6.)+n*1.5-3.*t*(1.-t);
  float wd=1.2+0.9*(0.5+0.5*sin(t*9.+1.));
  float vm=step(-97.,lo)*step(lo,-42.)*(1.-smoothstep(wd*0.5,wd,abs(la-ctr)))*smoothstep(0.,0.08,t)*(1.-smoothstep(0.9,1.,t));
  h-=vm*0.22;
  float hel=blob(la,lo,-42.4,70.5,20.,16.,n*0.2);
  h-=hel*0.3;
  vec3 base=mix(vec3(0.72,0.41,0.23),vec3(0.82,0.56,0.36),smoothstep(-0.5,0.7,n2));
  vec3 col=mix(base,vec3(0.4,0.25,0.17),dk*0.72);
  col=mix(col,vec3(0.85,0.66,0.5),hel*0.55);
  col=mix(col,col*0.8,vm*(0.7+0.3*n2));
  float r=90.-la; float sw=sin(lo*D2R+r*0.6)*0.5+0.5;
  float npc=smoothstep(79.,83.,la+n*4.)*(1.-0.35*smoothstep(0.75,0.95,sw)*smoothstep(83.,86.,la+1.));
  float spc=1.-smoothstep(-85.,-81.,la-n*3.+2.*sin(lo*D2R));
  col=mix(col,vec3(0.95,0.95,0.96),max(npc,spc));
  return vec4(col,clamp(0.5+h*0.42,0.,1.));
}`,

ceres: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed);
  vec2 c1=craters(p,3.5,0.4), c2=craters(p,9.,0.5), c3=craters(p,22.,0.5);
  float h=(c1.x*0.8+c2.x*0.5+c3.x*0.3)*0.8+n*0.05;
  float dO=adeg(p,LL(19.8,-120.7));
  float occ=1.-smoothstep(4.,5.,dO);
  h+=-occ*0.1+exp(-pow((dO-5.)/0.6,2.))*0.2;
  float alb=0.2+n*0.03+(c2.y+c3.y)*0.05+fbm3(p*20.)*0.02;
  float spot=1.-smoothstep(0.5,1.3,dO+fbm3(p*60.)*0.5);
  spot=max(spot,(1.-smoothstep(0.3,0.8,adeg(p,LL(20.5,-118.)))) *0.8);
  spot=max(spot,(1.-smoothstep(0.4,1.2,adeg(p,LL(19.2,-119.)) +fbm3(p*80.)*0.6))*0.7);
  float ah=1.-smoothstep(0.5,1.6,adeg(p,LL(-10.5,-43.8)));
  h+=ah*0.3;
  vec3 col=vec3(alb)*vec3(1.,0.98,0.95);
  col=mix(col,vec3(0.95,0.96,0.97),max(spot,ah*0.6));
  return vec4(col,clamp(0.5+h*0.5,0.,1.));
}`,

jupiter: `
vec3 jb(float l){
  vec3 zone=vec3(0.93,0.88,0.78), belt=vec3(0.6,0.4,0.27), beltR=vec3(0.73,0.47,0.31), pol=vec3(0.56,0.53,0.5);
  float b=1.-smoothstep(0.,2.5,abs(l-12.5)-5.5);
  b+=(1.-smoothstep(0.,2.,abs(l+13.5)-6.))*0.9;
  b+=(1.-smoothstep(0.,1.5,abs(l-27.)-3.))*0.6;
  b+=(1.-smoothstep(0.,1.5,abs(l+30.)-3.))*0.55;
  b+=(1.-smoothstep(0.,2.,abs(l-40.)-2.5))*0.4;
  b+=(1.-smoothstep(0.,2.,abs(l+43.)-2.5))*0.4;
  vec3 c=mix(zone,mix(belt,beltR,0.5+0.5*sin(l*0.37)),clamp(b,0.,1.));
  c=mix(c,vec3(0.92,0.8,0.62),(1.-smoothstep(0.,4.,abs(l)-3.))*0.35);
  c=mix(c,pol,smoothstep(47.,63.,abs(l))*0.85);
  return c;
}
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=vec3(p.x,p.y*9.,p.z)*1.6+uSeed;
  float w=fbm(q*1.2);
  float w2=fbm(q*2.6+w*2.);
  float edge=abs(sin(la*0.25));
  float lp=la+w*2.+w2*1.4*(0.5+edge)+sin(lo*D2R*14.+la*0.5)*0.35*edge;
  vec3 c=jb(lp);
  float fine=fbm(vec3(p.x*3.,p.y*30.,p.z*3.)+w*1.5);
  c*=0.9+0.16*fine;
  float fest=(1.-smoothstep(0.,2.,abs(la-6.5)))*smoothstep(0.1,0.6,snoise(vec3(lo*D2R*9.,la*0.3,2.)));
  c=mix(c,vec3(0.42,0.45,0.52),fest*0.55);
  float pm=smoothstep(55.,70.,abs(la));
  float cid; float cd=cells(p,14.,0.8,cid);
  c=mix(c,c*(0.75+0.35*cid),pm*(1.-smoothstep(0.25,0.55,cd)));
  float gx=wdeg(lo+60.)*cos(22.*D2R), gy=la+22.;
  vec2 g=vec2(gx/8.,gy/5.3); float gr=length(g);
  if(gr<2.5){
    float ang=atan(g.y,g.x)+(1.-smoothstep(0.,1.6,gr))*3.5;
    float sw=fbm(vec3(cos(ang)*gr*2.2,sin(ang)*gr*2.2,3.));
    vec3 grs=mix(vec3(0.72,0.33,0.2),vec3(0.86,0.55,0.38),clamp(smoothstep(-0.4,0.6,sw)+gr*0.25,0.,1.));
    float ins=1.-smoothstep(0.85,1.05,gr+sw*0.08);
    float col2=exp(-pow((gr-1.15)/0.16,2.))*0.65;
    c=mix(c,vec3(0.96,0.91,0.83),col2*(1.-ins));
    c=mix(c,grs,ins);
  }
  for(int i=0;i<6;i++){
    float fi=float(i);
    float ox=wdeg(lo-(fi*58.+20.))*cos(41.*D2R), oy=la+41.+mod(fi,2.)*2.;
    float od=length(vec2(ox/2.8,oy/2.));
    c=mix(c,vec3(0.97,0.95,0.92),1.-smoothstep(0.7,1.,od));
  }
  return vec4(c,0.5);
}`,

saturno: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=vec3(p.x,p.y*10.,p.z)*1.3+uSeed;
  float w=fbm(q);
  float lp=la+w*1.6;
  vec3 a=vec3(0.9,0.81,0.62), b=vec3(0.78,0.66,0.47), z=vec3(0.95,0.89,0.74);
  float s=0.5+0.5*sin(lp*0.34+0.4)*cos(lp*0.11);
  vec3 c=mix(b,a,s);
  c=mix(c,z,(1.-smoothstep(0.,6.,abs(lp)-5.))*0.6);
  c*=0.94+0.1*fbm(vec3(p.x*3.,p.y*26.,p.z*3.)+w);
  float r=90.-la; float ang=lo*D2R;
  float hx=12.*0.866/cos(mod(ang,1.0472)-0.5236);
  float inHex=1.-smoothstep(hx-0.6,hx+0.6,r);
  c=mix(c,vec3(0.66,0.66,0.62)*(0.92+0.16*fbm3(p*40.)),inHex*0.4);
  c=mix(c,vec3(0.86,0.8,0.68),exp(-pow((r-hx)/0.8,2.))*0.3);
  c=mix(c,vec3(0.3,0.33,0.38),1.-smoothstep(1.,2.5,r));
  c=mix(c,vec3(0.72,0.7,0.62),smoothstep(60.,80.,-la)*0.5);
  return vec4(c,0.5);
}`,

urano: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float w=fbm(vec3(p.x,p.y*12.,p.z)*1.4+uSeed);
  vec3 c=vec3(0.62,0.83,0.86)*(0.97+0.035*w+0.02*sin(la*0.3));
  c=mix(c,vec3(0.8,0.93,0.94),smoothstep(50.,75.,la)*0.65);
  c=mix(c,vec3(0.92,0.98,0.98),(1.-smoothstep(0.5,1.,length(vec2(wdeg(lo-40.)*cos(30.*D2R)/3.,(la-30.)/1.5))))*0.6);
  return vec4(c,0.5);
}`,

neptuno: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  vec3 q=vec3(p.x,p.y*10.,p.z)*1.4+uSeed;
  float w=fbm(q);
  float lp=la+w*2.;
  vec3 c=mix(vec3(0.33,0.52,0.8),vec3(0.42,0.62,0.86),0.5+0.5*sin(lp*0.2));
  c=mix(c,vec3(0.22,0.36,0.66),(1.-smoothstep(0.,6.,abs(lp+62.)-3.))*0.6);
  float cir=smoothstep(0.35,0.75,fbm(vec3(p.x*2.,p.y*34.,p.z*2.)+w*2.));
  float band=(1.-smoothstep(0.,6.,abs(la-28.)-4.))+(1.-smoothstep(0.,5.,abs(la+40.)-3.))*0.8;
  c=mix(c,vec3(0.95,0.97,1.),cir*band*0.85);
  float dx=wdeg(lo-40.)*cos(22.*D2R)/9., dy=(la+22.)/5.;
  float ds=length(vec2(dx,dy));
  c=mix(c,vec3(0.13,0.22,0.5),1.-smoothstep(0.7,1.05,ds+w*0.15));
  c=mix(c,vec3(0.97,0.98,1.),(1.-smoothstep(0.6,1.,length(vec2(dx*1.4,(dy+1.3)*2.4))))*0.9);
  return vec4(c,0.5);
}`,

io: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed), n2=fbm(p*9.+2.), n3=fbm3(p*25.);
  vec3 c=vec3(0.86,0.8,0.55);
  c=mix(c,vec3(0.95,0.94,0.84),smoothstep(0.0,0.6,n));
  c=mix(c,vec3(0.8,0.6,0.32),smoothstep(0.25,0.75,n2)*0.5);
  c=mix(c,vec3(0.72,0.74,0.5),smoothstep(0.3,0.8,fbm(p*5.+7.))*0.25);
  c=mix(c,vec3(0.58,0.44,0.33),smoothstep(45.,72.,abs(la)+n*12.)*0.65);
  c*=0.93+0.09*n3;
  float id; float d=cells(p,9.,0.55,id);
  float has=step(0.45,id), sz=0.07+0.11*fract(id*7.31);
  float pat=has*(1.-smoothstep(sz*0.7,sz,d+n3*0.07+n2*0.04));
  float halo=exp(-pow((d-sz-0.12)/0.07,2.))*step(0.8,id)*(0.5+0.5*n2);
  c=mix(c,vec3(0.78,0.42,0.2),halo*0.35);
  c=mix(c,mix(vec3(0.16,0.13,0.1),vec3(0.5,0.32,0.18),step(0.75,fract(id*3.7))),pat*0.8);
  float dp=adeg(p,LL(-18.7,104.7));
  float ring=exp(-pow((dp-15.+n*3.)/4.,2.))*(0.6+0.4*n2);
  c=mix(c,vec3(0.75,0.28,0.13),ring*0.8);
  c=mix(c,vec3(0.06,0.05,0.04),1.-smoothstep(0.8,2.,dp));
  c=mix(c,vec3(0.05,0.045,0.04),blob(la,lo,13.,51.,5.,3.5,n*0.3));
  float pr=adeg(p,LL(-1.5,-153.));
  c=mix(c,vec3(0.97,0.95,0.86),exp(-pow((pr-4.)/1.6,2.))*0.7);
  c=mix(c,vec3(0.08,0.06,0.05),1.-smoothstep(0.6,1.2,pr));
  return vec4(c,0.5+n2*0.05-pat*0.08);
}`,

europa: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*4.+uSeed);
  vec3 c=vec3(0.86,0.83,0.76)*(0.95+0.08*n);
  float tr=smoothstep(-0.2,1.,dot(p,LL(0.,90.)));
  c=mix(c,vec3(0.68,0.56,0.43),tr*0.38);
  float l1=pow(1.-abs(snoise(p*2.2+uSeed)),60.);
  float l2=pow(1.-abs(snoise(p*5.+7.)),90.);
  float l3=0.;
  for(int i=0;i<12;i++){
    vec3 nn=normalize(hash3(vec3(float(i),3.,7.)+uSeed)-0.5);
    float d=dot(p,nn);
    l3=max(l3,exp(-d*d/0.000012)*smoothstep(0.45,0.6,snoise(p*1.4+float(i))*0.5+0.5));
  }
  float lines=max(max(l1,l2*0.8),l3);
  c=mix(c,vec3(0.6,0.38,0.24),lines*0.62);
  float ch=smoothstep(0.35,0.6,fbm(p*5.+11.));
  c=mix(c,vec3(0.6,0.44,0.32)*(0.8+0.35*fbm3(p*35.)),ch*0.5);
  float dpw=adeg(p,LL(-25.,89.));
  c=mix(c,vec3(0.97,0.96,0.94),(1.-smoothstep(0.5,1.,dpw/2.))*0.9+rays(p,LL(-25.,89.),0.25)*0.35);
  return vec4(c,0.5+lines*0.05-ch*0.04);
}`,

ganimedes: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*2.+uSeed);
  float dark=smoothstep(-0.05,0.25,n);
  dark=max(dark,blob(la,lo,35.,-145.,40.,28.,n*0.3));
  vec3 dir=normalize(vec3(1.,0.3,0.6)+vec3(fbm3(p*1.5),fbm3(p*1.5+3.),fbm3(p*1.5+6.))*0.9);
  float gro=0.5+0.5*sin(dot(p,dir)*170.);
  vec3 c=mix(vec3(0.68,0.66,0.62)*(0.9+0.12*gro),vec3(0.36,0.31,0.26)*(0.9+0.2*fbm3(p*20.)),dark);
  c=mix(c,vec3(0.86,0.87,0.9),smoothstep(45.,66.,abs(la)+n*10.)*0.6);
  vec2 cr=craters(p,9.,0.3), cr2=craters(p,22.,0.4);
  c+=(cr.y+cr2.y*0.6)*0.22;
  c+=rays(p,LL(-4.,-15.),0.3)*0.2;
  return vec4(c,clamp(0.5+(cr.x+cr2.x*0.5)*0.35+gro*0.02*(1.-dark),0.,1.));
}`,

calisto: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed);
  vec2 c1=craters(p,6.,0.5), c2=craters(p,15.,0.6), c3=craters(p,36.,0.6);
  float h=c1.x*0.7+c2.x*0.45+c3.x*0.25;
  float br=c1.y+c2.y+c3.y*0.8;
  float dv=adeg(p,LL(18.,-56.));
  float val=(1.-smoothstep(25.,32.,dv))*(0.5+0.5*sin(dv*1.9+n*6.))*smoothstep(-0.25,0.45,fbm3(p*9.));
  float ctr=1.-smoothstep(4.,7.,dv+n*2.);
  vec3 c=vec3(0.25,0.22,0.19)*(0.9+0.2*n)+br*0.2;
  c=mix(c,vec3(0.6,0.56,0.5),max(ctr*0.8,val*0.12));
  return vec4(c,clamp(0.5+h*0.45+val*0.03,0.,1.));
}`,

tita: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*2.+uSeed);
  vec3 c=mix(vec3(0.78,0.51,0.21),vec3(0.88,0.63,0.3),0.5+0.35*n);
  c*=0.9+0.1*smoothstep(-40.,40.,la);
  c=mix(c,vec3(0.58,0.4,0.22),smoothstep(55.,80.,la)*0.5);
  return vec4(c,0.5);
}`,

encelado: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*5.+uSeed);
  vec3 c=vec3(0.95,0.96,0.975)*(0.96+0.04*n);
  float north=smoothstep(-35.,-5.,la);
  vec2 cr=craters(p,9.,0.5), cr2=craters(p,20.,0.55);
  float wr=ridge(p*7.+3.)*(1.-north);
  float h=0.5+(cr.x+cr2.x*0.6)*0.4*north+wr*0.06;
  float s=0.;
  if(la<-55.){
    vec2 q=vec2(p.x,p.z); q=vec2(0.8*q.x+0.6*q.y,-0.6*q.x+0.8*q.y);
    float wob=fbm3(p*6.)*0.03;
    float st=abs(fract((q.x+wob)/0.14)-0.5);
    s=(1.-smoothstep(0.05,0.12,st))*(1.-smoothstep(0.22,0.3,abs(q.y)))*(1.-smoothstep(0.26,0.3,abs(q.x)));
  }
  c=mix(c,vec3(0.55,0.78,0.82),s*0.85);
  return vec4(c,h-s*0.08);
}`,

miranda: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed);
  vec2 cr=craters(p,7.,0.45), cr2=craters(p,17.,0.5);
  vec3 c=vec3(0.6,0.6,0.6)*(0.9+0.15*n)+(cr.y+cr2.y)*0.12;
  float h=0.5+(cr.x+cr2.x*0.5)*0.4;
  vec3 cs[3]; cs[0]=LL(-66.,-35.); cs[1]=LL(-20.,-90.); cs[2]=LL(-25.,95.);
  for(int i=0;i<3;i++){
    float d=adeg(p,cs[i])+n*10.+fbm3(p*12.)*3.;
    float m=1.-smoothstep(28.,34.,d);
    float band=0.5+0.5*sin(d*1.6+float(i));
    c=mix(c,mix(vec3(0.5,0.5,0.5),vec3(0.7,0.7,0.69),band),m*0.6);
    h=mix(h,0.5+band*0.08,m);
  }
  float vr=exp(-pow((adeg(p,LL(-18.,-10.))-12.)/0.7,2.))*smoothstep(0.,0.4,snoise(p*3.));
  c=mix(c,vec3(0.9),vr*0.7); h+=vr*0.25;
  return vec4(c,clamp(h,0.,1.));
}`,

tritao: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed);
  vec3 c=vec3(0.78,0.75,0.7)*(0.92+0.1*n);
  float id; float d=cells(p,26.,0.95,id);
  float cant=smoothstep(0.1,0.6,d);
  float north=smoothstep(-5.,15.,la+n*15.);
  c=mix(c,mix(vec3(0.62,0.66,0.6),vec3(0.75,0.77,0.72),cant),north*0.8);
  float cap=1.-smoothstep(-20.,-8.,la+n*12.);
  c=mix(c,vec3(0.93,0.84,0.8),cap*0.85);
  vec3 dir=normalize(vec3(1.,0.6,0.4));
  float st=smoothstep(0.6,0.85,snoise(vec3(dot(p,dir)*14.,dot(p,cross(dir,vec3(0.,1.,0.)))*70.,1.)+uSeed.x))*smoothstep(0.15,0.6,snoise(p*8.));
  c=mix(c,vec3(0.36,0.3,0.28),st*cap*0.55);
  return vec4(c,0.5+(1.-cant)*north*0.05);
}`,

plutao: `
vec4 surf(vec3 p,float la,float lo,vec2 uv){
  float n=fbm(p*3.+uSeed), n2=fbm(p*10.);
  vec3 c=vec3(0.78,0.6,0.46)*(0.85+0.25*n2);
  float wdth=14.+6.*sin(lo*D2R*2.);
  float cth=1.-smoothstep(0.6,1.,length(vec2(wdeg(lo-95.)/66.,(la+3.)/wdth))+n*0.3);
  c=mix(c,vec3(0.3,0.15,0.1)*(0.85+0.3*n2),cth);
  float hw=blob(la,lo,24.,177.,21.,27.,n*0.22+(1.-smoothstep(-30.,10.,la))*0.2);
  float he=blob(la,lo,2.,-148.,24.,21.,n*0.3);
  float id; float cd=cells(p,28.,1.,id);
  float sp=hw*(1.-smoothstep(0.85,1.,cd)*0.25);
  c=mix(c,vec3(0.97,0.94,0.88),max(sp,he*0.75));
  c=mix(c,vec3(0.58,0.5,0.46),smoothstep(55.,78.,la+n*8.)*0.6);
  vec2 cr=craters(p,8.,0.4);
  float h=0.5+cr.x*0.4*(1.-max(hw,he))+ridge(p*6.)*0.05*(1.-hw);
  return vec4(c,clamp(h,0.,1.));
}`
};

// ---------- Céu ----------
// the tools a sky is painted with (a pack's own sky uses them too)
export const SKY_LIB = `
uniform vec2 uRes; uniform float uGrain;
// The sky is a sphere around the camera, stored as an equirectangular map (u = longitude, v = latitude).
// Every feature is placed by direction, so it looks right from any angle, poles included.
vec3 D;
float wrapd(float a){ return a-floor(a+0.5); }
vec3 dirOf(vec2 uv){ float lo=uv.x*2.*PI, la=(uv.y-0.5)*PI; return vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la)); }
// coordinates of D on the plane touching the sphere at c, in units of PI radians
vec2 tang(vec2 c){
  float lo=c.x*2.*PI, la=(c.y-0.5)*PI;
  vec3 cd=vec3(cos(la)*cos(lo),cos(la)*sin(lo),sin(la));
  float k=dot(D,cd); if(k<0.2) return vec2(1e3);
  vec3 e1=vec3(-sin(lo),cos(lo),0.), e2=vec3(-sin(la)*cos(lo),-sin(la)*sin(lo),cos(la));
  return vec2(dot(D,e1),dot(D,e2))/k/PI;
}
vec3 neb(vec2 c,float rad,vec3 ca,vec3 cb,float seed,float inten){
  vec2 q=tang(c)/rad; float r=length(q);
  if(r>2.3) return vec3(0.);
  vec3 P=vec3(q,seed);
  // bend only the big shapes: bending the fine grain too turns it into contour lines
  float a=fbm3(P*0.55), b=fbm3(P*0.55+31.);
  vec3 W=P+vec3(a,b,0.)*0.6;
  float big=fbm3(W*0.85), fine=fbm(P*2.3+vec3(b,a,0.)*0.3+5.);
  float body=smoothstep(-0.5,0.85,big+fine*0.38-r*0.3)*exp(-r*r*0.55);
  float fil=pow(1.-abs(fbm3(W*1.25+13.)+fine*0.12),7.)*exp(-r*r*0.8);
  float dust=smoothstep(0.02,0.5,fbm3(W*1.15+19.)+fine*0.3)*exp(-r*r*0.45);
  vec3 col=mix(cb,ca,smoothstep(-0.35,0.45,big*0.7+r*0.45-0.1+fine*0.2));
  float core=exp(-r*r*5.)*(0.6+0.4*fine)*0.3;
  return (col*(body*0.8+fil*0.28)+mix(cb,vec3(1.),0.35)*core)*inten*(1.-dust*0.82);
}
vec3 mcloud(vec2 c,float rad,float ang,float seed,float inten){
  vec2 q=tang(c)/rad; float r=length(q);
  if(r>2.6) return vec3(0.);
  vec2 t=vec2(cos(ang)*q.x+sin(ang)*q.y,-sin(ang)*q.x+cos(ang)*q.y);
  float n=fbm(vec3(q*1.8,seed));
  float disc=exp(-r*r*1.3)*(0.6+0.55*n), bar=exp(-t.x*t.x*2.6-t.y*t.y*16.)*(0.8+0.3*n);
  float knots=smoothstep(0.45,0.8,fbm3(vec3(q*4.5,seed+9.)))*exp(-r*r*1.1);
  return (vec3(0.72,0.8,1.)*disc*0.55+vec3(1.,0.9,0.78)*bar*0.6+vec3(0.95,0.4,0.5)*knots*0.5)*inten;
}
vec3 galaxyQ(vec2 q,float ang,float tilt,float inten){
  if(dot(q,q)>6.) return vec3(0.);
  float ca=cos(ang),sa=sin(ang); q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y); q.y/=tilt;
  float r=length(q);
  float core=exp(-r*10.), disk=exp(-r*2.4);
  float arms=0.65+0.35*sin(atan(q.y,q.x)*2.-r*10.);
  float lanes=(1.-smoothstep(0.,0.06,abs(r-0.5+0.06*q.y)))*0.7+(1.-smoothstep(0.,0.05,abs(r-0.78)))*0.45;
  lanes*=smoothstep(-0.2,0.2,q.y);
  vec3 col=vec3(1.,0.88,0.72)*core*1.7+vec3(0.76,0.82,1.)*disk*arms*0.6;
  return col*(1.-lanes*0.75)*inten;
}
vec3 galaxy(vec2 c,float size,float ang,float tilt,float inten){ return galaxyQ(tang(c)/size,ang,tilt,inten); }
vec3 helix(vec2 c,float size){
  vec2 q=tang(c)/size; float r=length(q*vec2(1.,1.15));
  if(r>2.) return vec3(0.);
  float n=fbm3(vec3(q*4.,2.));
  float ring=exp(-pow((r-0.62-0.08*n)/0.2,2.));
  float inner=exp(-r*r*5.)*0.8;
  float rr=0.6+0.4*snoise(vec3(cos(atan(q.y,q.x))*6.,sin(atan(q.y,q.x))*6.,r*4.));
  vec3 col=vec3(0.2,0.8,0.78)*ring*rr*1.2+vec3(0.95,0.22,0.16)*inner*(0.6+0.4*n)+vec3(0.95,0.35,0.25)*exp(-pow((r-0.9)/0.12,2.))*0.5;
  return col*0.8;
}
// The galactic frame: x towards the Galactic centre, z to the galactic north pole (see catalog.js)
const mat3 G2S=mat3(-0.4466519,-0.7552472,-0.4796913,-0.8384250,0.5404692,-0.0702612,-0.3123229,-0.3708029,0.8746197);`;
export const SKY_FS = SKY_LIB + `
vec3 milky(){
  vec3 g=D*G2S;
  float l=atan(g.y,g.x), b=asin(clamp(g.z,-1.,1.));
  float lt=l/(2.*PI); float gc=exp(-lt*lt/0.004);          // the bulge around the centre
  float w=0.062+0.012*cos(l*2.+0.6)+0.07*gc;               // half-width, in units of PI radians
  float d=b/PI;
  float band=exp(-d*d/(w*w)); float halo=exp(-d*d/(w*w*9.));
  vec3 P=D;
  float n1=fbm(P*1.8); float nw=fbm3(P*1.8);
  // only the broad shapes are bent; the fine grain is left straight, or it draws contour lines
  float fg=fbm(P*21.+3.); float n2=fbm3(P*5.+vec3(nw*1.2))+fg*0.13;
  // brightest towards the centre, and in Cygnus and Carina where we look along the spiral arms
  float arm=0.85+0.2*cos(l)+0.3*exp(-pow((l-1.4)/0.32,2.))+0.25*exp(-pow((l+1.27)/0.3,2.));
  float lum=band*(0.45+0.55*(n2*0.5+0.5))*(0.55+0.7*gc)*arm+halo*0.12*(0.6+0.4*n1);
  float dust=smoothstep(0.,0.55,fbm3(P*3.2+vec3(5.,1.,nw))+fg*0.16)*exp(-d*d/(w*w*0.3));
  lum*=1.-0.9*dust;
  // the Great Rift, dust clouds that split the band from Cygnus to Sagittarius, and the Coalsack by the Southern Cross
  float rift=exp(-pow((b-0.035)/0.055,2.))*smoothstep(-0.55,-0.25,l)*(1.-smoothstep(1.3,1.6,l));
  lum*=1.-0.7*rift*(0.65+0.35*n1);
  lum*=1.-0.75*exp(-(1.-dot(g,vec3(0.5156,-0.8564,-0.0175)))/0.0014);
  float grain=snoise(P*70.)*0.5+0.5;
  vec3 c=mix(vec3(0.5,0.58,0.82),vec3(1.,0.8,0.58),clamp(gc*0.9+n1*0.25,0.,1.));
  vec3 col=c*lum*0.42+vec3(1.,0.9,0.8)*pow(grain,7.)*band*0.75*(1.-dust)*uGrain;
  float h2=smoothstep(0.35,0.7,fbm3(P*7.+11.))*band*(1.-dust);
  col+=vec3(0.9,0.25,0.35)*h2*0.12;
  return col;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  D=dirOf(uv);
  vec3 col=vec3(0.004,0.005,0.012)+milky();
  // nebulae and galaxies at their real places (sizes exaggerated a little so they read on a small screen)
  col+=neb(vec2(0.0840,0.5439),0.04,vec3(0.95,0.3,0.36),vec3(0.5,0.5,0.95),3.,0.6);   // Orion Nebula and its cloud
  col+=neb(vec2(0.8668,0.4722),0.045,vec3(0.95,0.38,0.32),vec3(0.95,0.72,0.45),7.,0.6);   // Carina Nebula
  col+=neb(vec2(0.6461,0.3324),0.024,vec3(0.95,0.32,0.42),vec3(0.9,0.6,0.5),13.,0.5);   // Lagoon Nebula
  col+=neb(vec2(0.6428,0.3373),0.008,vec3(0.95,0.35,0.45),vec3(0.45,0.55,0.95),37.,0.4);   // Trifid Nebula
  col+=neb(vec2(0.6801,0.4387),0.055,vec3(0.95,0.68,0.32),vec3(0.4,0.55,0.95),17.,0.4);   // Rho Ophiuchi clouds
  col+=neb(vec2(0.4187,0.4625),0.032,vec3(0.95,0.28,0.3),vec3(0.9,0.5,0.42),23.,0.45);   // North America Nebula
  col+=neb(vec2(0.2160,0.5743),0.028,vec3(0.95,0.28,0.32),vec3(0.85,0.4,0.45),29.,0.35);   // California Nebula
  col+=neb(vec2(0.0832,0.6411),0.02,vec3(0.95,0.3,0.38),vec3(0.95,0.55,0.5),31.,0.45);   // Rosette Nebula
  col+=neb(vec2(0.4372,0.3935),0.022,vec3(0.35,0.8,0.8),vec3(0.95,0.35,0.35),41.,0.35);   // Veil Nebula
  col+=neb(vec2(0.1939,0.5205),0.016,vec3(0.35,0.5,1.0),vec3(0.6,0.72,1.0),43.,0.38);   // Pleiades
  col+=neb(vec2(0.9411,0.5440),0.11,vec3(0.85,0.25,0.3),vec3(0.6,0.3,0.5),47.,0.18);   // Gum Nebula
  col+=mcloud(vec2(0.9322,0.3370),0.026,0.5,53.,0.5);   // Large Magellanic Cloud
  col+=neb(vec2(0.9323,0.3452),0.005,vec3(0.95,0.35,0.5),vec3(0.95,0.6,0.6),59.,0.5);   // Tarantula Nebula
  col+=mcloud(vec2(0.9079,0.2277),0.014,-0.8,61.,0.4);   // Small Magellanic Cloud
  col+=helix(vec2(0.3966,0.0817),0.008);   // Helix Nebula
  col+=galaxy(vec2(0.3054,0.4532),0.03,1.8017,0.32,0.9);   // Andromeda
  col+=galaxy(vec2(0.3049,0.4511),0.004,0.,0.8,0.5)+galaxy(vec2(0.3070,0.4543),0.005,2.1017,0.5,0.35);   // M32, M110
  col+=galaxy(vec2(0.2652,0.4308),0.01,1.3620,0.6,0.35);   // Triangulum
  gl_FragColor=vec4(col,1.);
}`;

// Drawing the sky through a perspective camera. uCam turns world directions into view directions
// (x right, y up, the camera looks down -z); the world has y pointing to the sky's north pole.
// Near light speed the sky changes: light from every direction seems to come from further ahead (aberration),
// and it is bluer and brighter ahead, redder and dimmer behind (Doppler). uVel: the way the ship moves; uBeta: v/c.
export const REL_GLSL = `
uniform vec3 uVel; uniform float uBeta;
vec3 dshift(vec3 c,float D){
  float k=clamp(log2(D),-2.,2.);
  vec3 t=k>0.?mix(vec3(1.),vec3(0.66,0.82,1.3),k*0.5):mix(vec3(1.),vec3(1.35,0.72,0.42),-k*0.5);
  return c*t*clamp(D*D,0.,3.);
}`;
export const SKY_DRAW_FS = `
uniform sampler2D uSky; uniform vec2 uRes; uniform vec2 uC; uniform float uF; uniform float uLon; uniform mat3 uCam; uniform float uGain; uniform vec3 uTint;
uniform float uDet; uniform vec2 uTx; uniform float uRelief; uniform float uDetK;
void main(){
  vec3 rv=normalize(vec3((gl_FragCoord.xy-uC)/uF,-1.));
  vec3 w=rv*uCam;
  float dop=1.;
  if(uBeta>0.001){
    // the light seen in direction w left its source in a direction further back
    float cp=dot(w,uVel); vec3 pp=w-uVel*cp; float pl=length(pp);
    float cs=(cp-uBeta)/(1.-uBeta*cp);
    if(pl>1e-5) w=uVel*cs+pp/pl*sqrt(max(0.,1.-cs*cs));
    dop=sqrt(1.-uBeta*uBeta)/(1.-uBeta*cp);
  }
  vec3 s=vec3(-w.x,-w.z,w.y);
  float ang=atan(s.y,s.x)+uLon;
  float u=ang/(2.*3.14159265);
  float v=asin(clamp(s.z,-1.,1.))/3.14159265+0.5;
  vec2 st=vec2(u,v);
  vec3 c=texture2D(uSky,st).rgb;
  if(uDet>0.5){
    // sharpen what the map holds, then add structure finer than it can hold
    vec3 a=texture2D(uSky,st+vec2(uTx.x,0.)).rgb+texture2D(uSky,st-vec2(uTx.x,0.)).rgb
          +texture2D(uSky,st+vec2(0.,uTx.y)).rgb+texture2D(uSky,st-vec2(0.,uTx.y)).rgb;
    c=max(c+(c-a*0.25)*0.9,0.);
    float cl=length(s.xy);
    vec3 d=vec3(cl*cos(ang),cl*sin(ang),s.z);           // fixed to the sky, so it turns with it
    float l=dot(c,vec3(0.3,0.5,0.2)), on=smoothstep(0.012,0.09,l);
    if(uDetK<-0.5) c*=mix(1.,0.9+0.35*snoise(d*85.),on);    // the light levels: one octave is enough
    else if(on>0.){
      // billows of gas with thinner dust threads through them, down to the size of a pixel
      float w1=snoise(d*38.+7.), w2=snoise(d*85.+w1*0.7);
      float n=w2*0.42+snoise(d*190.+w2*0.8)*0.3+snoise(d*430.+w1)*0.17*uDetK+snoise(d*900.)*0.1*uDetK;
      float dust=smoothstep(0.05,0.75,snoise(d*62.+vec3(w1*0.8,w2*0.5,3.))*0.6+n*0.55);
      c*=mix(1.,exp(n*0.75)*(1.-0.42*dust),on);
      c=mix(c,c*vec3(1.14,0.94,0.76),dust*on*0.6);          // light through dust turns redder
    }
    // the Milky Way is stars, too many and too faint to pick out one by one
    float la=asin(clamp(s.z,-1.,1.)), K=360.;
    float row=floor(la*K), nc=max(1.,floor(6.2832*cos((row+0.5)/K)*K));
    vec2 gp=vec2(fract(ang/6.2831853)*nc,la*K), ci=floor(gp);
    vec3 hs=fract(sin(vec3(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3)),dot(ci,vec2(419.2,371.9))))*43758.5453);
    float px=K/uF; vec2 e=(fract(gp)-0.25-0.5*hs.yz)/max(px,0.16);
    float pr=clamp(0.006+l*1.5,0.,0.4);
    if(hs.x<pr) c+=mix(vec3(1.,0.82,0.62),vec3(0.75,0.86,1.),hs.y)*exp(-dot(e,e)*1.6)*(0.05+0.5*pow(hs.z,5.))*(0.5+l*3.)*(px>0.7?0.4:1.);
    if(uRelief>0.){
      // clouds of gas and dust have a lit side and a shaded side: light them from one way, like a relief
      vec2 k=uTx*2.5;
      float gx=dot(texture2D(uSky,st+vec2(k.x,0.)).rgb-texture2D(uSky,st-vec2(k.x,0.)).rgb,vec3(0.3,0.5,0.2));
      float gy=dot(texture2D(uSky,st+vec2(0.,k.y)).rgb-texture2D(uSky,st-vec2(0.,k.y)).rgb,vec3(0.3,0.5,0.2));
      float sh=(gx*0.6+gy*0.8)/(l+0.035);
      float rim=clamp(length(vec2(gx,gy))/(l+0.035),0.,1.5);
      c*=clamp(1.+uRelief*sh*1.6,0.35,2.2);
      c+=c*rim*uRelief*0.35*smoothstep(0.02,0.1,l);
    }
  }
  c*=uGain*uTint;
  if(uBeta>0.001) c=dshift(c,dop);
  c=max(c-0.012,0.)*1.08;
  gl_FragColor=vec4(c,1.);
}`;

export const STAR_VS = `
attribute vec4 aPos; attribute float aSize; attribute float aMag; attribute vec3 aCol;
uniform vec2 uRes; uniform vec2 uC; uniform float uF; uniform float uLon; uniform mat3 uCam; uniform float uGain; uniform float uDpr;
uniform vec3 uVel; uniform float uBeta; uniform vec3 uObs; uniform float uSpkS; uniform float uHere;
varying vec3 vCol; varying float vS; varying float vP;
void main(){
  gl_Position=vec4(2.,2.,2.,1.); vCol=vec3(0.); vS=0.; vP=1.;
  vec3 s0=aPos.xyz; float size=aSize; vec3 col=aCol;
  if(aPos.w>0.){
    // a star at its real distance (aPos: where it is, in light-years; w: the distance its magnitude is given at).
    // Seen from somewhere else it sits in another direction, brighter or fainter by the square of the distance.
    vec3 q=aPos.xyz-uObs; float d=length(q);
    if(d<uHere) return;                      // the star you are at: drawn as the Sun
    s0=q/d;
    float m=aMag+5.*0.30103*log2(d/aPos.w);
    size=m<=2.6?clamp(22.-5.*m,10.,70.):max(2.,8.-1.6*(m-2.6));
    float it=(m<=2.6?clamp(1.7-0.3*m,0.9,4.):max(0.25,1.2-0.3*(m-2.6)))*clamp(7.-m,0.,1.);
    if(it<=0.) return;
    col*=it;
  }
  float cl=cos(uLon), sl=sin(uLon);
  vec3 s=vec3(s0.x*cl+s0.y*sl,-s0.x*sl+s0.y*cl,s0.z);
  vec3 w=vec3(-s.x,s.z,-s.y); float D=1.;
  if(uBeta>0.001){
    // a star at angle θ from the way ahead is seen at a smaller angle, bluer and brighter (or redder and dimmer behind)
    float c=dot(w,uVel); vec3 pp=w-uVel*c; float pl=length(pp);
    float co=(c+uBeta)/(1.+uBeta*c);
    if(pl>1e-5) w=uVel*co+pp/pl*sqrt(max(0.,1.-co*co));
    D=(1.+uBeta*c)/sqrt(1.-uBeta*uBeta);
  }
  vec3 p=uCam*w;
  float k=clamp(log2(D),-2.,2.);
  vec3 tint=k>0.?mix(vec3(1.),vec3(0.66,0.82,1.3),k*0.5):mix(vec3(1.),vec3(1.35,0.72,0.42),-k*0.5);
  vCol=col*uGain*tint*clamp(D*D,0.,6.); vS=size; float ps=size*uDpr*(size>8.?uSpkS:1.); vP=ps; gl_PointSize=ps;
  if(p.z>-0.02){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 px=uC+p.xy*uF/(-p.z);
  gl_Position=vec4(px/uRes*2.-1.,0.,1.);
}`;

export const STAR_FS = `
varying vec3 vCol; varying float vS; varying float vP; uniform float uSpk; uniform float uSpkS;
// a diffraction spike: light spread by the edges of the mirror and the struts that hold the secondary
float ray(vec2 q,float an){ vec2 dr=vec2(cos(an),sin(an)); float al=abs(dot(q,dr))*2., pe=abs(dot(q,vec2(-dr.y,dr.x)))*vP;
  return exp(-pe*pe/0.55)*exp(-al*4.2)*clamp(1.-al,0.,1.)*1.3; }
void main(){
  vec2 q=gl_PointCoord-0.5; float d=length(q)*2.;
  float a;
  if(vS>8.&&uSpk>0.5){
    float dc=d*uSpkS;
    a=(1.-smoothstep(0.1,0.35,dc))+exp(-dc*3.)*0.25;
    if(uSpk<1.5) a+=ray(q,0.)+ray(q,1.5708);
    else if(uSpk<2.5) a+=ray(q,1.5708)+ray(q,1.5708+1.0472)+ray(q,1.5708-1.0472)+0.4*ray(q,0.);
    else a+=exp(-dc*1.1)*0.22;
  }
  else if(vS>8.){ vec2 aq=abs(q); a=(aq.x<0.09||aq.y<0.09)?(1.-max(aq.x,aq.y)*1.7):0.; a=max(a,1.-smoothstep(0.1,0.35,d)); }
  else a=1.-smoothstep(0.55,1.,d);
  gl_FragColor=vec4(vCol*a,0.);
}`;

// Volume II: the sky around the Galactic centre (uKind 1) and between the galaxies (uKind 2).
// Directions are in the ship's frame, like the planets: uA is where the main sight lies.
export const DEEP_FS = `
uniform vec2 uC; uniform float uF; uniform mat3 uCam; uniform float uGain; uniform float uKind;
uniform vec3 uA; uniform vec3 uN; uniform vec3 uB; uniform vec3 uNB;
float hs(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
// stars too many to list: one in some of the cells of a grid on the sphere
vec3 field(vec3 d,float k,float dens,float px){
  vec3 q=d*k; vec3 i=floor(q); vec3 acc=vec3(0.);
  for(int z=0;z<2;z++) for(int y=0;y<2;y++) for(int x=0;x<2;x++){
    vec3 g=i+vec3(float(x),float(y),float(z));
    float h=hs(g); if(h>dens) continue;
    vec3 sp=normalize(g+vec3(hs(g+1.7),hs(g+3.1),hs(g+5.3)));
    float a=acos(clamp(dot(d,sp),-1.,1.))/px;
    float m=pow(hs(g+9.1),6.);
    vec3 col=mix(vec3(1.,0.78,0.55),vec3(0.8,0.88,1.),hs(g+7.7));
    acc+=col*(0.25+m*3.)*exp(-a*a/(0.8+m*2.));
  }
  return acc;
}
// a spiral galaxy seen from outside: c towards its centre (at distance 1), n its axis, sz its radius
vec3 galaxy(vec3 d,vec3 c,vec3 n,float sz,float seed){
  float dn=dot(d,n); float t=dot(c,n)/(abs(dn)<1e-4?1e-4:dn);
  float ad=acos(clamp(dot(d,c),-1.,1.))/atan(sz);
  vec3 col=vec3(1.,0.86,0.66)*exp(-pow(ad/0.08,0.65)*2.6)*2.2;          // the bulge, a ball of old yellow stars
  if(t>0.){
    vec3 q=(d*t-c)/sz;
    vec3 e1=normalize(cross(n,vec3(0.31,0.9,0.12))), e2=cross(n,e1);
    vec2 x=vec2(dot(q,e1),dot(q,e2)); float r=length(x), a=atan(x.y,x.x);
    float disc=exp(-r/0.42)*(1.-smoothstep(0.9,1.3,r));
    float sp=a-log(max(r,0.03))/0.23;                                       // two arms, wound about 13°
    float wob=snoise(vec3(x*2.6,seed))*0.7;
    float arms=pow(0.5+0.5*cos(2.*sp+wob),2.5);
    float lane=pow(0.5+0.5*cos(2.*sp+wob+0.95),8.)*smoothstep(0.06,0.2,r)*(1.-smoothstep(0.8,1.1,r));
    float knot=smoothstep(0.45,0.85,snoise(vec3(x*26.,seed+3.)))*arms;
    float thick=clamp(0.35/max(abs(dn),0.05),1.,4.);                         // a tilted disc piles up along the line of sight
    vec3 dc=(vec3(0.74,0.8,0.98)*(0.3+arms)+vec3(1.,0.45,0.62)*knot*1.4)*disc*0.75*thick;
    col+=dc; col*=1.-lane*0.8*smoothstep(0.,0.12,disc);
    col+=vec3(0.9,0.85,0.8)*exp(-r/0.9)*0.06*thick;                         // the faint halo
  }
  return col;
}
void main(){
  vec3 rv=normalize(vec3((gl_FragCoord.xy-uC)/uF,-1.));
  vec3 d=rv*uCam;
  float px=1./uF;
  vec3 col=vec3(0.);
  if(uKind<1.5){
    // inside the Milky Way's core: the disc all around as a band, the crowded heart ahead, dust across it
    float ac=acos(clamp(dot(d,uA),-1.,1.));
    float band=exp(-abs(dot(d,uN))/0.16);
    float dust=smoothstep(0.1,0.6,fbm3(d*7.+2.))*exp(-abs(dot(d,uN)+0.04*snoise(d*5.))/0.07);
    col+=vec3(1.,0.72,0.42)*(band*0.26+exp(-ac/0.4)*0.42+0.03);
    col+=field(d,95.,0.2,px)*(0.25+band*0.55+exp(-ac/0.5)*0.55);
    col+=field(d,240.,0.09,px)*(0.12+band*0.4+exp(-ac/0.35)*0.5);
    col*=1.-dust*0.8;
    // the minispiral: three arms of glowing gas around Sagittarius A*
    vec3 e1=normalize(cross(uN,uA)), e2=cross(uA,e1);
    vec2 x=vec2(dot(d,e1),dot(d,e2))/0.34; float r=length(x), a=atan(x.y,x.x);
    if(dot(d,uA)>0.){
      float arm=0.;
      for(int i=0;i<3;i++){ float fi=float(i); float sp=a-log(max(r,0.04))*1.4+fi*2.094+snoise(vec3(x*2.,fi))*0.5;
        arm+=pow(0.5+0.5*cos(sp),10.)*exp(-pow(r/(0.55+0.2*fi),2.)); }
      float gas=arm*(0.6+0.8*smoothstep(-0.3,0.6,fbm3(vec3(x*6.,4.))));
      col+=vec3(1.,0.32,0.42)*gas*1.7+vec3(1.,0.8,0.6)*exp(-r*r/0.0016)*0.9;
    }
  } else {
    // between the galaxies: Andromeda ahead, the Milky Way behind, a few faraway galaxies
    col+=galaxy(d,uA,uN,0.72,1.3);
    col+=galaxy(d,uB,uNB,0.02,7.1);
    col+=field(d,90.,0.08,px)*0.35;
    vec3 q=d*14.; vec3 i=floor(q);
    float h=hs(i); if(h<0.16){ vec3 gp=normalize(i+vec3(hs(i+2.),hs(i+4.),hs(i+6.))); float a=acos(clamp(dot(d,gp),-1.,1.))/px;
      col+=vec3(0.95,0.85,0.75)*exp(-a*a/(4.+h*30.))*0.35; }
  }
  gl_FragColor=vec4(col*uGain,0.);
}`;

export const SUN_FS = `
uniform vec2 uC; uniform float uDisk; uniform float uGlow; uniform float uI; uniform vec3 uCol; uniform float uSpk;
void main(){
  vec2 d=gl_FragCoord.xy-uC; float r=length(d), q=r/uGlow;
  float disk=1.-smoothstep(uDisk-1.,uDisk+1.,r);
  // light scattered in the eye and the lens: a hot core, a glow round it and a faint veil that dies away
  float core=exp(-q*9.)+uDisk*uDisk/(uDisk*uDisk+r*r*0.35);
  float soft=step(0.5,uSpk);           // the light levels have no film grade to hold the glow back: less of it there
  float g=core+exp(-q*mix(3.4,2.6,soft))*mix(0.2,0.36,soft)+mix(0.05,0.13,soft)/(1.+q*q*2.2)*(1.-smoothstep(2.2,4.9,q));
  // fine uneven rays close to the disc, never long ones
  float a=atan(d.y,d.x);
  float s=0.5+0.5*sin(a*9.+1.1)*sin(a*5.-0.6)+0.35*sin(a*23.+2.)*sin(a*14.);
  g+=pow(clamp(s,0.,1.),3.)*exp(-q*2.2)*mix(0.12,0.2,soft);
  vec3 c=mix(uCol*uCol,vec3(1.),clamp(core*1.4,0.,1.));
  gl_FragColor=vec4(uCol*disk*2.+c*g*uI,0.);
}`;

// ---------- Esfera (planeta/lua) ----------
// ---------- Final pass: pixel art (palette, dithering, foreground composite) ----------
// Final pass: the 70s print look. Colours are pulled to a seven-ink palette and laid down
// as halftone dots on a 45° screen, over paper with fibres and mottling.
export const PRINT_FS = `
uniform sampler2D uScene; uniform sampler2D uPlan; uniform vec2 uRes; uniform float uDpr; uniform float uDim; uniform float uDimP; uniform vec3 uP[7]; uniform float uReal; uniform float uSkyM;
uniform float uArt; uniform sampler2D uBloom; uniform float uBloomK; uniform float uHalo; uniform vec4 uStr; uniform vec2 uPivot; uniform float uT;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
// the sky; in a long exposure it is smeared along the way the stars move across the frame
vec3 skyS(vec2 uv){
  if(abs(uStr.z)<=0.0001&&abs(uStr.w)<0.0001) return texture2D(uScene,uv).rgb;
  vec2 p=uv*uRes; vec3 acc=vec3(0.); float j=h21(p);
  for(int i=0;i<16;i++){ float t=(float(i)+j)/16.;
    vec2 d=p-uPivot; float a=-uStr.w*t; float c=cos(a),s=sin(a); vec2 q=uPivot+vec2(c*d.x-s*d.y,s*d.x+c*d.y);
    vec2 e=uStr.xy-q; float el=length(e); if(el>1.) q+=e/el*min(el,uRes.y*0.9)*uStr.z*t;
    acc+=texture2D(uScene,q/uRes).rgb*(1.-t*0.45); }
  return acc/16.*0.95;
}
// the sky, with the planets laid over it unless they are printed apart
vec3 base(vec2 uv){ vec3 s=skyS(uv); if(uReal>0.5) return s; vec4 p=texture2D(uPlan,uv); return s*(1.-p.a)+p.rgb; }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }
float fb(vec2 p){ float s=0., a=0.5; for(int i=0;i<3;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.3); a*=0.5; } return s*1.3; }
float lum(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
vec3 grade(vec3 c){ float l=lum(c); c=mix(vec3(l),c,1.6)*1.15; return max(c-0.06,0.)/0.94; }
vec3 near2(vec3 c, out vec3 p2, out float t){
  float d1=1e9, d2=1e9; vec3 p1=uP[0]; p2=uP[0];
  for(int i=0;i<7;i++){ vec3 p=uP[i]; vec3 e=(c-p)*vec3(1.,1.25,0.8); float d=dot(e,e);
    if(d<d1){ d2=d1; p2=p1; d1=d; p1=p; } else if(d<d2){ d2=d; p2=p; } }
  t=sqrt(d1)/(sqrt(d1)+sqrt(d2)+1e-5);
  return p1;
}
// one screen of an analogue halftone: dots that grow and join into a chequer at 50%
float screen(vec2 px,float ang,float v,float cell){
  float c=cos(ang),s=sin(ang); vec2 g=mat2(c,-s,s,c)*px/cell*6.2832;
  float f=(cos(g.x)+cos(g.y))*0.5;
  return smoothstep(-0.18,0.18,f-(1.-2.*clamp(v,0.,1.)));
}
// four-colour process print, as space photographs were printed in books and magazines
vec3 process(vec3 c,vec2 px){
  c=clamp(c,0.,1.);
  float k=1.-max(max(c.r,c.g),c.b); k*=k;              // black only in the deep shadows
  vec3 cmy=clamp((1.-c-k)/max(1.-k,1e-3),0.,1.);
  float cell=2.1;
  float dc=screen(px,0.2618,cmy.x,cell), dm=screen(px,1.309,cmy.y,cell), dy=screen(px,0.,cmy.z,cell), dk=screen(px,0.7854,k,cell);
  vec3 col=vec3(0.96,0.93,0.86);
  col*=mix(vec3(1.),vec3(0.05,0.66,0.9),dc);
  col*=mix(vec3(1.),vec3(0.93,0.16,0.5),dm);
  col*=mix(vec3(1.),vec3(1.,0.9,0.1),dy);
  col*=mix(vec3(1.),uP[0]*0.85,dk);
  return col;
}
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
// photographic looks: B, a long exposure on film; C, a deep field from a space telescope
vec3 photo(vec2 uv,vec2 px){
  vec4 pl=texture2D(uPlan,uv);
  vec3 sky=skyS(uv);
  vec2 q=uv-0.5;
  if(uArt<2.5){
    sky=mix(vec3(lum(sky)),sky,1.35)*vec3(0.92,0.97,1.12);
  } else {
    // infrared deep field: dust glows gold, hot gas and young stars blue
    float l=lum(sky); vec3 g=mix(vec3(0.16,0.32,0.62),vec3(1.0,0.66,0.32),smoothstep(0.02,0.22,l));
    sky=mix(sky,g*l*1.8,0.24); sky=mix(vec3(lum(sky)),sky,1.12);
  }
  // the sky and the worlds can be dimmed apart: the chart darkens its sky, never its planets
  vec3 c=sky*(1.-uDim*0.72)*(1.-pl.a)+pl.rgb*(1.-uDimP*0.72);
  vec3 b=texture2D(uBloom,uv).rgb*(1.-uDimP*0.72);
  if(uArt<2.5){
    c+=b*uBloomK*vec3(1.1,0.55,0.38)+b*b*uBloomK*0.5;                    // halation: film glows red around bright light
    // an anamorphic lens draws bright lights out into a long level streak
    vec3 hs=vec3(0.); for(int i=1;i<=10;i++){ float o=float(i)*0.016; float w=exp(-float(i)*0.28);
      hs+=(texture2D(uBloom,uv+vec2(o,0.)).rgb+texture2D(uBloom,uv-vec2(o,0.)).rgb)*w; }
    c+=hs*vec3(0.35,0.55,1.1)*uBloomK*0.22;
  }
  else {
    c+=b*uBloomK*vec3(0.9,0.92,1.0);
    c+=(b*vec3(1.1,0.55,0.38)+b*b*0.45)*uBloomK*uHalo;                  // a touch of film halation, warm round bright light
  }
  c=aces(c*(uArt<2.5?1.0:1.15));
  c=pow(c,vec3(uArt<2.5?1.08:1.0));
  float gr=h21(floor(px*1.3)+uT)-0.5;
  c+=gr*(uArt<2.5?0.05:0.025)*(0.35+0.65*sqrt(lum(c)));
  c*=1.-dot(q,q)*(uArt<2.5?0.75:0.45);
  return c;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec2 px=gl_FragCoord.xy/uDpr;
  if(uArt>1.5){ gl_FragColor=vec4(photo(uv,px),1.); return; }
  vec3 raw=base(uv);
  if(uArt>0.5) raw+=texture2D(uBloom,uv).rgb*uBloomK;
  vec3 c=grade(raw);
  vec3 cr=grade(base(uv+vec2(1.3,-0.9)*uDpr/uRes)+(uArt>0.5?texture2D(uBloom,uv).rgb*uBloomK:vec3(0.)));
  c.r=mix(c.r,cr.r,0.6);
  c*=1.-uDim*0.72;
  vec3 col;
  if(uSkyM>0.5&&uSkyM<1.5){
    // the sky in four-colour process, like the planets
    col=mix(mix(process(c,px),c,0.4),uP[0],(1.-smoothstep(0.012,0.07,lum(c)))*0.85);
  } else {
    vec3 p2; float t; vec3 p1=near2(c,p2,t);
    float dk=1.-smoothstep(0.07,0.12,lum(c)); t*=1.-dk; p1=mix(p1,uP[0],dk);
    // round halftone dots on a 45 degree screen
    float cs=uSkyM>1.5?2.3:3.6;
    mat2 rot=mat2(0.7071,-0.7071,0.7071,0.7071);
    vec2 g=rot*px/cs; vec2 cell=fract(g)-0.5;
    float r=sqrt(t*2./3.14159)*0.78;
    float dotm=1.-smoothstep(r-0.08,r+0.08,length(cell));
    col=mix(p1,p2,dotm*step(0.04,t));
    if(uSkyM>1.5){
      // the same inks, finer, with some of the true tone let through
      vec3 tone=mix(vec3(lum(c)),c,0.75);
      col=mix(col,mix(uP[0],tone,smoothstep(0.03,0.2,lum(c))),0.35);
    }
  }
  // the planets keep their own colours, printed finer
  float m=0.;
  if(uReal>0.5){
    vec4 pl=texture2D(uPlan,uv); m=pl.a;
    vec3 P=pl.rgb*(1.-uDimP*0.72);
    P=mix(vec3(lum(P)),P,1.12); P=P*1.06/(1.+P*0.06);
    if(uReal<1.5){
      // the disc in four-colour process; the glow of the air simply adds light
      vec3 S=P/max(m,1e-3);
      vec3 rc=mix(mix(process(S,px),S,0.4),uP[0],(1.-smoothstep(0.012,0.06,lum(S)))*0.85);
      col=mix(col,rc,m)+P*(1.-m);
    } else {
      vec3 rc=P+(h21(floor(px*1.7))-0.5)*0.045*(0.4+lum(P))*m;
      col=col*(1.-m)+rc;
    }
  }
  // paper: fibre, mottling, ink speckle
  float fib=vn(px*vec2(0.9,0.07))*0.5+vn(px*vec2(0.07,0.9))*0.5;
  float mott=fb(px*0.012);
  float isDark=1.-smoothstep(0.08,0.25,lum(col));
  col+=isDark*vec3(0.95,0.9,0.8)*step(0.994,h21(floor(px*0.8)))*0.2*(1.-m);
  col*=0.93+0.07*fib; col*=0.94+0.1*mott;
  col=mix(col, col*vec3(1.02,0.98,0.9), 0.5);
  vec2 q=uv-0.5; col*=1.-dot(q,q)*0.35;
  gl_FragColor=vec4(col,1.);
}`;

// puts the pieces of a real map together. The pictures have north at the top, the game's maps at v = 1
export const PACK_FS = `
uniform sampler2D uA; uniform sampler2D uB; uniform vec2 uRes; uniform float uMode;
void main(){
  vec2 q=gl_FragCoord.xy/uRes; q.y=1.-q.y;
  if(uMode>1.5){ // clouds, city lights (top half of the second picture) and water (bottom half)
    float v=clamp(q.y,0.001,0.999)*0.5;
    gl_FragColor=vec4(texture2D(uA,q).r,texture2D(uB,vec2(q.x,v)).r,texture2D(uB,vec2(q.x,v+0.5)).r,1.);
  } else gl_FragColor=vec4(texture2D(uA,q).rgb,uMode>0.5?texture2D(uB,q).r:0.5);
}`;
export const BODY_FS = `
uniform float uLod; float vLod;
uniform vec2 uC; uniform float uR;
// a world painted on the sky: each pixel's line of sight is carried into the picture the world was composed in
// (uDU: this camera -> that one; uDC/uDR: principal point and focal of each; uDP: the world there, centre and radius),
// so it turns, grows and stretches toward the edges exactly as the stars round it do. uFlat blends to a plain disc
uniform float uDec; uniform mat3 uDU; uniform vec3 uDC; uniform vec3 uDR; uniform vec3 uDP; uniform float uFlat;
uniform mat3 uM; uniform mat3 uMc;
uniform vec3 uLb; uniform vec3 uVb; uniform vec3 uL; uniform vec3 uAxis;
uniform sampler2D uTex; uniform sampler2D uAux; uniform vec2 uTexel;
uniform vec3 uAtm; uniform float uAtmStr; uniform float uAtmTh; uniform vec3 uHaze2;
uniform vec4 uOpt; // x: modo (0 normal,1 sem atmosfera,2 gigante) y: relevo z: aux w: escurecimento do limbo
uniform vec4 uRing; // interior, exterior, tipo, detalhe
uniform float uExpo; uniform float uFade; uniform float uAmb; uniform float uReal; uniform vec3 uLc; uniform float uTime;
uniform vec4 uNite; uniform vec3 uCloud; // the lights of the night side (w: how much of them shows by day); the clouds' colour
uniform vec3 uSeed;
// ---- the Sun's activity: the active regions are the same sunspot groups its surface map was painted with ----
void region(int i,out vec3 c,out vec3 e,out vec3 h){
  h=hash3(vec3(float(i)*7.13,uSeed.y,3.7));
  float lat=(h.x<0.5?1.:-1.)*(8.+h.y*24.), lon=h.z*360.;
  c=normalize(vec3(cos(lat*D2R)*cos(lon*D2R),sin(lat*D2R),-cos(lat*D2R)*sin(lon*D2R)));
  e=normalize(cross(vec3(0.,1.,0.),c));
}
// seconds since this region's last flare. Real flares come every few hours to days from one group; here every minute or two
float flareT(vec3 h){ float P=50.+70.*fract(h.z*13.7+h.x*3.1); return mod(uTime+h.x*97.+h.z*31.,P); }
// a flare's light: up in a second or two, fading over several (real ones: minutes to hours)
float flareK(vec3 h){ if(h.y<0.2) return 0.; float t=flareT(h); return t<1.5?t/1.5:exp(-(t-1.5)/5.); }
// distance from p to the segment ab, and where along it
vec2 segD(vec2 p,vec2 a,vec2 b){ vec2 ab=b-a; float t=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-8),0.,1.); return vec2(length(p-a-ab*t),t); }
// the colours of the Sun in these pictures, from faint to brightest: dark red, red-orange, orange, gold, white
vec3 solCol(float I){
  I=max(I,0.);
  vec3 c=vec3(0.3,0.025,0.)*smoothstep(0.,0.22,I);
  c=mix(c,vec3(0.86,0.2,0.015),smoothstep(0.12,0.42,I));
  c=mix(c,vec3(1.,0.47,0.06),smoothstep(0.38,0.66,I));
  c=mix(c,vec3(1.,0.74,0.3),smoothstep(0.62,0.92,I));
  c=mix(c,vec3(1.,0.95,0.82),smoothstep(0.88,1.35,I));
  return c;
}
// an arch of gas over the edge, seen side on: a few twisted strands from one footpoint to the other.
// u: the direction of its middle, L: half its width (radians round the edge), H: its height, in solar radii
float arch(vec2 p,vec2 u,float L,float H,float wid,float tw,float sd){
  if(length(p-u*(1.+H*0.55))>max(L*1.15,H*0.7)+0.05) return 0.;
  vec2 tn=vec2(-u.y,u.x); float acc=0.;
  for(int k=0;k<3;k++){
    float fk=float(k), dm=9., tm=0.;
    vec2 q0=u*cos(L)+tn*sin(L);
    for(int s=1;s<=12;s++){
      float th=float(s)/12.*PI;
      float ph=L*cos(th)+tw*L*0.18*sin(th*2.+fk*2.1+sd);
      float rh=1.+H*sin(th)*(1.+0.14*sin(th*3.+fk*1.7+sd))+tw*H*0.08*sin(th*5.+fk*2.9);
      vec2 q1=(u*cos(ph)+tn*sin(ph))*rh;
      vec2 sg=segD(p,q0,q1);
      if(sg.x<dm){ dm=sg.x; tm=(float(s)-1.+sg.y)/12.*PI; }
      q0=q1;
    }
    float ww=wid*(0.55+0.9*sin(tm));
    float along=0.6+0.4*snoise(vec3(tm*5.,fk*3.1+sd,uTime*0.03));     // knots and gaps along the strand
    acc+=exp(-pow(dm/ww,2.))*along*(1.-0.22*fk);
  }
  return acc;
}
// loops of hot gas over the active regions (bright when a region flares), prominences of cooler gas held up by
// magnetic fields at the edge, and, after the biggest flares, a prominence that erupts and climbs away
vec3 activity(vec2 p,float r2){
  vec3 em=vec3(0.); float onDisc=step(r2,1.); float pr=sqrt(r2);
  float w=max(0.0025,1.1/uR);
  vec3 loopC=vec3(1.,0.52,0.1)*0.5, flareC=vec3(1.,0.8,0.42);
  for(int i=0;i<9;i++){
    vec3 c,e,h; region(i,c,e,h);
    vec3 cv=c*uM, ev=e*uM;                       // into view space
    if(cv.z<-0.5) continue;                      // well round the far side: nothing shows over the edge
    float t=flareT(h);
    // an eruptive prominence: a twisted arch of gas lifting off after a big flare near the edge.
    // Some of it falls back; the rest leaves as a coronal mass ejection, about a billion tonnes
    if(h.y>0.55&&t<24.&&abs(cv.z)<0.5&&onDisc<0.5){
      float v=t/24.;
      float A=arch(p,normalize(cv.xy),0.08+v*0.1,0.12+v*0.72,max(0.005,1.5/uR)*(2.+v*5.),1.,float(i));
      em+=solCol(0.5)*A*1.4*(1.-v)*(1.-v)*smoothstep(0.,0.1,v+0.02);
    }
    float F=flareK(h), sz=(0.6+h.y*1.6)*D2R;
    float Hm=0.03+0.1*h.y*h.y;                   // the tallest loops reach about 90,000 km
    if(length(p-cv.xy)>sz*3.+Hm+0.05) continue;
    if(onDisc>0.5&&(cv.z<0.||F<0.04)) continue;  // against the bright disc only a flaring arcade shows
    float knot=0.6+0.4*snoise(vec3(p*90.,float(i)+uTime*0.05));   // blobs of cooling gas sliding down: coronal rain
    vec3 col=loopC*(1.-onDisc)+flareC*F;
    for(int k=0;k<4;k++){
      float fk=float(k), dm=9., tm=0.;
      float L=sz*(1.25+fk*0.3), H=Hm*(0.55+0.2*fk)+0.008;
      vec3 bn=cross(cv,ev)*(snoise(vec3(float(i),fk,7.))*0.35);
      vec3 q0=normalize(cv-ev*L);
      for(int s=1;s<=10;s++){
        float th=float(s)/10.*PI;
        vec3 q1=normalize(cv+ev*cos(th)*L+bn*sin(th)*L)*(1.+H*sin(th));
        vec2 sd=segD(p,q0.xy,q1.xy); float z=mix(q0.z,q1.z,sd.y);
        if(onDisc>0.5&&z<0.) sd.x=9.;                                 // behind the Sun
        if(sd.x<dm){ dm=sd.x; tm=(float(s)-1.+sd.y)/10.*PI; }
        q0=q1;
      }
      em+=exp(-pow(dm/w,2.))*smoothstep(0.,0.3,sin(tm))*knot*(1.-0.15*fk)*col;
    }
  }
  if(onDisc<0.5&&pr<1.3){
    // quiet prominences: the filaments on the disc, seen side on as the Sun's turning carries them over the edge
    float a=atan(p.y,p.x), hg=pr-1.;
    for(int j=0;j<9;j++){
      vec3 hh=hash3(vec3(float(j)*5.31+2.,uSeed.z,8.9));
      vec3 c=LL((hh.x<0.5?1.:-1.)*(12.+hh.y*48.),hh.z*360.+float(j)*40.);
      vec3 cv=c*uM;
      float vis=1.-smoothstep(0.2,0.55,abs(cv.z));
      if(vis<0.01) continue;
      float a0=atan(cv.y,cv.x), da=mod(a-a0+PI,2.*PI)-PI;
      float wA=(4.+hh.y*9.)*D2R, Hp=0.045+0.1*hh.z;            // 30,000 to 100,000 km high
      if(abs(da)>wA*1.25||hg>Hp*1.6) continue;
      vec2 u=vec2(cos(a0),sin(a0));
      float tex=0.5+0.5*snoise(vec3(a*260.,hg*30.,float(j)*3.+uTime*0.02));   // threads, mostly upright
      float I;
      if(hh.x>0.62){
        // some hang as arches, with dark gaps under them
        I=arch(p,u,wA,Hp,max(0.003,1.5/uR)*(2.5+hh.z*3.),0.7,float(j))*0.75;
      } else {
        // most stand like hedgerows or flames, ragged on top
        float xa=da/wA, prof=sqrt(max(0.,1.-xa*xa));
        float top=Hp*prof*(0.65+0.45*snoise(vec3(xa*3.5,float(j),uTime*0.01)));
        I=(1.-smoothstep(top*0.45,top,hg))*smoothstep(0.,0.15,prof);
      }
      I*=(0.35+0.65*tex)*vis;
      em+=solCol(0.38+0.4*I)*I*1.5;
    }
  }
  return em;
}
vec2 uvOf(vec3 b){ return vec2(atan(-b.z,b.x)/(2.*PI)+0.5, asin(clamp(b.y,-1.,1.))/PI+0.5); }
float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
float vn(float x){ float i=floor(x); float f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
vec4 satRing(float d){
  float a=0.; vec3 c=vec3(0.84,0.76,0.62);
  float det=uRing.w;
  float fine=mix(0.85,0.55+0.9*vn(d*900.),det)*mix(1.,0.8+0.4*vn(d*230.),det);
  if(d>1.11&&d<1.236){ a=0.03; c=vec3(0.6); }
  else if(d<1.527){ a=0.13+0.08*vn(d*120.); c=vec3(0.58,0.55,0.5); }
  else if(d<1.951){ a=0.72+0.22*vn(d*60.); c=vec3(0.87,0.78,0.63); a*=smoothstep(1.527,1.56,d); }
  else if(d<2.027){ a=0.05; c=vec3(0.5); }
  else if(d<2.269){ a=0.46+0.14*vn(d*80.); c=vec3(0.8,0.74,0.64); if(abs(d-2.214)<0.0045) a*=0.08; if(d>2.262) a*=0.3; }
  else if(abs(d-2.326)<0.004){ a=0.3; c=vec3(0.9); }
  return vec4(c,clamp(a*fine,0.,0.97));
}
vec4 uraRing(float d){
  float a=0.;
  float px=1./uR;
  float w=max(0.004,px*1.5);
  a+=exp(-pow((d-2.0)/w,2.))*0.5;
  a+=exp(-pow((d-1.86)/w,2.))*0.25+exp(-pow((d-1.84)/w,2.))*0.2+exp(-pow((d-1.79)/w,2.))*0.2;
  a+=exp(-pow((d-1.73)/w,2.))*0.15+exp(-pow((d-1.68)/w,2.))*0.15+exp(-pow((d-1.64)/w,2.))*0.15;
  a*=min(1.,0.004/w*1.5)+0.15;
  return vec4(vec3(0.55,0.58,0.6),clamp(a,0.,0.8)*(uReal>0.5?0.35:1.));
}
// wide bands of red dust, with thin gaps (a pack's desert world)
vec4 dustRing(float d){
  float det=uRing.w, a=0.3+0.34*vn(d*17.+2.)+0.2*vn(d*46.); a*=mix(1.,0.7+0.6*vn(d*210.),det);
  a*=smoothstep(uRing.x,uRing.x+0.07,d)*(1.-smoothstep(uRing.y-0.16,uRing.y,d));
  a*=1.-0.86*exp(-pow((d-1.72)/0.022,2.)); a*=1.-0.7*exp(-pow((d-1.98)/0.012,2.));
  vec3 c=mix(vec3(0.62,0.3,0.2),vec3(1.05,0.68,0.5),vn(d*23.+7.));
  return vec4(c,clamp(a,0.,0.86));
}
vec4 ringAt(float d){ return uRing.z<1.5?satRing(d):uRing.z<2.5?uraRing(d):dustRing(d); }
// a shield round a whole world: a thin shell that shows at the edge, as fine cells, with one bright gate
vec3 shieldAt(vec2 p){
  float R=uRing.y-0.012, q=dot(p,p); if(q>R*R) return vec3(0.);
  vec3 n=vec3(p,sqrt(R*R-q))/R, b=uM*n; float day=0.35+0.65*smoothstep(-0.35,0.5,dot(n,uL)), rim=pow(1.-n.z,5.);
  float la=asin(clamp(b.y,-1.,1.)), lo=atan(-b.z,b.x), k=64./6.28318; vec2 g=vec2(lo*k*2.*floor(cos(la)*8.+1.)/8.,la*k*2.);
  vec2 h=vec2(1.,1.732), u=mod(g,h)-h*0.5, v=mod(g-h*0.5,h)-h*0.5, w=dot(u,u)<dot(v,v)?u:v; w=abs(w);
  float e=0.5-max(dot(w,normalize(h)),w.x), px=1.5*k*2./(uR*max(n.z,0.12)), cell=(1.-smoothstep(0.,0.035+px,e))/(1.+px*9.);
  float s=0.5+0.5*snoise(b*2.6+3.7); vec3 G=normalize(vec3(0.62,0.42,0.66)); float d=acos(clamp(dot(b,G),-1.,1.));
  float gate=exp(-pow((d-0.036)/max(0.0022,1.2/uR),2.))+0.45*exp(-pow((d-0.022)/max(0.0014,1./uR),2.)), halo=exp(-d*d/0.012);
  return (vec3(0.22,0.66,1.)*(rim*0.75+cell*(0.03+0.1*s*s+0.32*halo)*(0.35+0.65*(1.-n.z)+halo)+0.012)+vec3(0.75,0.93,1.)*gate*0.8)*day*smoothstep(0.,2.5,(R-sqrt(q))*uR);
}
// small craters with the slope of their walls and rims, for close views of airless worlds
vec3 mcr(vec3 p,float freq,float dens){
  vec3 q=p*freq; vec3 i=floor(q); vec3 f=fract(q); vec3 g=vec3(0.);
  for(int iz=-1;iz<=1;iz++) for(int iy=-1;iy<=1;iy++) for(int ix=-1;ix<=1;ix++){
    vec3 o=vec3(float(ix),float(iy),float(iz)); vec3 hh=hash3(i+o+7.3);
    if(hh.x<dens){
      vec3 d=f-(o+hh*0.8+0.1); float r=0.1+0.3*hh.y*hh.y; float L=length(d); float t=L/r;
      if(t<1.8){
        float dh=t<1.?1.6*t:0.;
        dh-=exp(-(t-1.)*(t-1.)/0.05)*0.4*2.*(t-1.)/0.05;
        g+=dh*d/max(L,1e-4);
      }
    }
  }
  return g;
}
void main(){
  vec2 p=(gl_FragCoord.xy-uC)/uR;
  if(uDec>0.5){
    vec3 rr=uDU*vec3((gl_FragCoord.xy-uDC.xy)/uDC.z,-1.);
    vec2 pd=rr.z<-1e-4?(uDR.xy+uDR.z*rr.xy/(-rr.z)-uDP.xy)/uDP.z:vec2(1e3);
    p=mix(pd,p,uFlat);
  }
  float r2=dot(p,p); vLod=uLod;
  if(uOpt.x>2.5){
    // a star: it shines by itself. Shown as solar telescopes picture it, in the light of hot helium or hydrogen:
    // the chromosphere, a brighter edge, a fringe of spicules and the prominences standing off it
    vec3 sc=vec3(0.); float sa=0.;
    if(r2<1.){
      vec3 n=vec3(p,sqrt(1.-r2)); float mu=n.z; vec3 b=uM*n;
      vec4 s=TX(uTex,uvOf(b));
      float I=s.r;
      float zk=clamp(uR/350.,0.,1.);                                 // finer grain once it is big enough to see
      I+=(snoise(b*300.+vec3(0.,0.,uTime*0.03))*0.06+snoise(b*700.+vec3(uTime*0.05,0.,0.))*0.04)*zk;
      I*=0.95+0.05*sin(uTime*0.9+s.a*40.);                           // the chromosphere changes from minute to minute
      I*=0.86+0.42*pow(1.-mu,2.5);                                   // brighter towards the edge: we look through more hot gas
      // flares: two bright ribbons either side of the line between a group's spots, and a white flash at the peak
      float fl=0.;
      for(int i=0;i<9;i++){
        vec3 c,e,h; region(i,c,e,h);
        float F=flareK(h); if(F<0.01) continue;
        float sz=0.6+h.y*1.6, dd=acos(clamp(dot(b,c),-1.,1.))/D2R;
        if(dd>sz*5.) continue;
        vec3 u=cross(c,e), d=b-c; float x=dot(d,e)/D2R, y=dot(d,u)/D2R;
        float ns=snoise(b*70.+float(i)+uTime*0.2)*0.45;
        float rib=exp(-pow((abs(y)-0.75*sz)/(0.25*sz)+ns,2.))*exp(-pow(x/(2.6*sz),4.));
        fl+=F*(rib+exp(-(x*x+y*y)/(sz*sz*0.9))*0.9*F);
      }
      I+=fl*1.2;
      sc=solCol(I)+vec3(1.,0.55,0.15)*exp(-(1.-sqrt(r2))*uR/1.3)*0.3;   // and a thin bright rim at the very edge
      sc+=activity(p,r2); sa=1.;
    } else {
      float r=sqrt(r2), h=r-1., a=atan(p.y,p.x);
      // spicules: jets of gas 5,000 to 10,000 km tall all round the edge, like grass
      float sp=0.55*pow(vn(a*240.+uTime*0.1),3.)+0.3*vn(a*90.-uTime*0.05)+0.15*vn(a*600.);
      float hs=max(0.007+0.014*sp,1.3/uR);
      float spic=(1.-smoothstep(0.,hs,h))*(0.55+0.45*vn(a*900.+h*uR*0.3));
      // above them the faint red glow of the low corona, and its streamers further out, turning slowly with the Sun
      float dr=uTime*0.004;
      float st=0.55+0.45*vn(a*3.2+dr)*vn(a*7.+2.-dr)+0.35*pow(vn(a*11.+5.+dr*2.),3.);
      float glow=exp(-h*14.)*0.4+exp(-h*4.)*0.08*st+exp(-h*1.2)*0.022*st;
      sc=solCol(0.6+0.32*sp)*spic+vec3(0.62,0.12,0.01)*glow;
      sc+=activity(p,r2);
      sc*=1.-smoothstep(uAtmTh*0.7,uAtmTh,h);
    }
    // from far away it is white-hot; exposure above 1 blends towards that
    float hot=clamp(uExpo-1.,0.,1.); sc=mix(sc*min(uExpo,1.),vec3(9.,8.5,7.8)*sa,hot);
    gl_FragColor=vec4(sc,sa)*uFade;
    return;
  }
  vec4 ring=vec4(0.); float rz=-9.;
  if(uRing.z>0.5&&uRing.z<8.&&abs(uAxis.z)>0.0005){
    float z=-(p.x*uAxis.x+p.y*uAxis.y)/uAxis.z;
    vec3 P=vec3(p,z); float d=length(P);
    if(d>uRing.x&&d<uRing.y){
      ring=ringAt(d);
      float b=dot(P,uL); float disc=b*b-(dot(P,P)-1.);
      float sh=(disc>0.&&b<0.)?0.05:1.;
      float sl=dot(uAxis,uL);
      float face=sl*uAxis.z>0.?1.:0.4;
      ring.rgb*=sh*face*(0.3+0.7*smoothstep(0.,0.35,abs(sl)))*uExpo;
      rz=z;
    }
  }
  vec3 col=vec3(0.); float alpha=0.;
  if(r2<1.){
    vec3 n=vec3(p,sqrt(1.-r2));
    vec3 b=uM*n; vLod+=0.45*log2(1./max(n.z,0.12));
    vec2 uv=uvOf(b);
    vec4 s=TX(uTex,uv);
    vec3 nb=b;
    if(uOpt.y>0.){
      vec2 tx=uTexel;
      float hx=TX(uTex,uv+vec2(tx.x,0.)).a-TX(uTex,uv-vec2(tx.x,0.)).a;
      float hy=TX(uTex,uv+vec2(0.,tx.y)).a-TX(uTex,uv-vec2(0.,tx.y)).a;
      vec3 e=normalize(vec3(b.z,0.,-b.x)+vec3(1e-4,0.,0.)); vec3 nn=cross(b,e);
      nb=normalize(b-uOpt.y*(hx*e+hy*nn));
    }
    float tp=uR*0.0031*2048.*uTexel.x/1.5;           // screen pixels per map texel
    float dA=uReal>0.5?smoothstep(0.7,3.,tp)*smoothstep(0.04,0.3,n.z):0.;   // none at the very edge, where it would shimmer
    float micro=0.;
    if(dA>0.&&uOpt.x>0.5&&uOpt.x<1.5){
      // small hills, boulders and pits too small for the map: they appear as you come closer
      vec3 q=b*420.+uOpt.y; float e=0.3;
      float n0=snoise(q); vec3 gq=vec3(snoise(q+vec3(e,0.,0.))-n0,snoise(q+vec3(0.,e,0.))-n0,snoise(q+vec3(0.,0.,e))-n0)/e;
      vec3 q2=q*2.9; float m0=snoise(q2); vec3 gq2=vec3(snoise(q2+vec3(e,0.,0.))-m0,snoise(q2+vec3(0.,e,0.))-m0,snoise(q2+vec3(0.,0.,e))-m0)/e;
      vec3 gg=gq*0.035+gq2*0.02+mcr(b,620.,0.5)*0.11+mcr(b,1800.,0.55)*0.07; gg-=b*dot(gg,b);
      nb=normalize(nb-gg*dA*(0.5+uOpt.y*0.12));
      micro=(n0*0.05+m0*0.035)*dA;
    }
    if(dA>0.&&uOpt.x>1.5){
      // fine streaks and eddies along the cloud bands of the giants
      float st=snoise(vec3(b.x*30.,b.y*700.,b.z*30.))*0.6+snoise(vec3(b.x*90.,b.y*1500.,b.z*90.))*0.4;
      micro=st*0.045*dA;
    }
    float ndl=dot(nb,uLb), ndl0=dot(b,uLb);
    float lit;
    if(uOpt.x>0.5&&uOpt.x<1.5){
      float mu0=max(ndl,0.), mu=max(dot(nb,uVb),0.05);
      lit=mix(mu0,2.*mu0/(mu0+mu),0.55);
    } else {
      // a deep haze (Titan) carries sunlight round the edge of night
      float wr=0.06+0.2*smoothstep(0.04,0.07,uAtmTh);
      lit=clamp((ndl+wr)/(1.+wr),0.,1.);
      lit=lit*lit*(3.-2.*lit)*0.35+lit*0.65;
    }
    if(uReal>0.5) lit=pow(lit,0.84);                    // light falls off as on a photograph
    col=s.rgb*lit*(1.+micro);
    if(uOpt.w>0.) col*=mix(1.,pow(n.z,0.35),uOpt.w);
    if(uOpt.z>0.5){
      vec4 ax=TX(uAux,uv);
      // the clouds float above the ground: lit on the side toward the Sun, with their shadows on the far side
      vec3 Lt=uL-n*dot(n,uL);
      float cl0=TX(uAux,uvOf(uMc*n)).r;
      float cu=TX(uAux,uvOf(uMc*normalize(n+Lt*0.0045))).r;
      float cs=TX(uAux,uvOf(uMc*normalize(n+Lt*0.007/max(ndl0,0.35)))).r;
      float cl=cl0*(1.55-0.55*cl0)*0.96;
      col*=1.-0.6*cs*step(0.,ndl0);
      // the Sun mirrored in the sea: a small bright patch in a wider, fainter sheen, broken by the waves
      vec3 hv=normalize(uLb+uVb); float hd=max(dot(b,hv),0.);
      float sp=(pow(hd,420.)*0.42+pow(hd,60.)*0.13)*ax.b*(1.-cl);
      col+=vec3(1.,0.95,0.86)*sp*smoothstep(0.,0.2,ndl0);
      float clit=clamp((ndl0+0.05)/1.05,0.,1.); clit=pow(clit,0.8);
      vec3 cc=uCloud*(0.8+0.2*cl0)*(1.+clamp((cl0-cu)*1.1,-0.4,0.22));
      col=mix(col,cc*clit,cl);
      float night=1.-smoothstep(-0.18,0.04,ndl0);
      col+=uNite.rgb*ax.g*mix(night,1.,uNite.a)*(1.-cl*0.85)*1.3;
    }
    float fres=pow(1.-n.z,2.4);
    float alit=clamp((ndl0+0.3)/1.3,0.,1.);
    if(uReal>0.5&&uAtmStr>0.){
      // light scattered by the air along the line of sight: more towards the edge,
      // and reddened where the sunlight crosses a lot of air, near the terminator
      float Hh=uAtmStr>0.9?uAtmTh:max(uAtmTh*0.35,2.5/uR);
      vec3 beta=uAtm/max(max(uAtm.r,uAtm.g),uAtm.b);
      float tau=uAtmStr*Hh*4./(n.z+Hh*1.2);
      float ts=uAtmStr*Hh*2.5/(max(ndl0,0.)+Hh*1.5);
      float deep=smoothstep(0.04,0.07,uAtmTh);
      vec3 sunT=exp(-(1.25-beta)*ts*mix(2.2,0.7,deep));
      float sv=smoothstep(-0.12-0.2*deep,0.18+0.4*deep,ndl0);
      vec3 ins=uAtm*(1.-exp(-tau))*sv*sunT*1.15;
      col=col*exp(-tau*0.55)+ins;
      if(uAtmStr>0.9) col=mix(col,uAtm*sv*0.75,fres*0.35);
    } else {
      col+=uAtm*fres*uAtmStr*alit;
      if(uAtmStr>0.9) col=mix(col,uAtm*alit*0.8,fres*0.5);
    }
    col+=s.rgb*uAmb;
    col*=uExpo;
    alpha=1.;
    if(uRing.z>0.5&&uRing.z<8.){
      float dn=dot(uL,uAxis);
      if(abs(dn)>0.001){ float t=-dot(n,uAxis)/dn; if(t>0.){ float d=length(n+t*uL); if(d>uRing.x&&d<uRing.y){ col*=1.-ringAt(d).a*0.85; } } }
      if(ring.a>0.&&rz>n.z) col=mix(col,ring.rgb,ring.a);
    }
  } else {
    float r=sqrt(r2);
    if(uAtmTh>0.&&uReal>0.5){
      float Hh=uAtmStr>0.9?uAtmTh:max(uAtmTh*0.35,2.5/uR);
      float h=(r-1.)/Hh;
      if(h<1.6){
        vec2 dir=p/r;
        float sd=dot(vec3(dir,0.),uL);
        vec3 beta=uAtm/max(max(uAtm.r,uAtm.g),uAtm.b);
        float tauL=uAtmStr*2.6*exp(-h*3.2)*(1.-smoothstep(1.,1.6,h));
        float deep=smoothstep(0.04,0.07,uAtmTh);
        vec3 sunT=exp(-(1.25-beta)*uAtmStr*mix(0.9,0.3,deep)/(max(sd,0.)+0.12));
        float lit=smoothstep(-0.3,0.3,sd);
        float fwd=pow(max(-uL.z,0.),3.)*smoothstep(-0.8,0.2,sd)*2.2;
        vec3 ac=mix(uAtm,uHaze2,smoothstep(0.45,1.1,h)*step(0.01,dot(uHaze2,vec3(1.))));
        vec3 gcol=ac*(1.-exp(-tauL))*(lit*sunT+fwd)*mix(1.2,0.62,deep);
        col=gcol*uExpo; alpha=0.;
      }
    } else if(uAtmTh>0.){
      float h=(r-1.)/uAtmTh;
      if(h<1.){
        float dens=exp(-h*3.2)*(1.-h);
        vec2 dir=p/r;
        float sd=dot(vec3(dir,0.),uL);
        float lit=smoothstep(-0.45,0.45,sd);
        float fwd=pow(max(-uL.z,0.),2.)*smoothstep(-0.7,0.3,sd)*1.6;
        vec3 ac=mix(uAtm,uHaze2,smoothstep(0.35,0.8,h)*step(0.01,dot(uHaze2,vec3(1.))));
        float g=dens*(lit+fwd)*uAtmStr;
        col=ac*g*uExpo; alpha=clamp(g*0.25,0.,1.);
      }
    }
    if(ring.a>0.){ col=col*(1.-ring.a)+ring.rgb*ring.a; alpha=alpha+ring.a*(1.-alpha); }
  }
  if(uRing.z>8.) col+=shieldAt(p)*uExpo;
  gl_FragColor=vec4(col*uLc,alpha)*uFade;
}`;

// ---------- the look: light that spills, star trails, diffraction spikes ----------
// Bloom: the bright parts of sky + planets, a quarter of the size
export const BRIGHT_FS = `
uniform sampler2D uScene; uniform sampler2D uPlan; uniform vec2 uRes; uniform vec2 uSrc; uniform float uThr;
vec3 at(vec2 uv){ vec3 s=texture2D(uScene,uv).rgb; vec4 p=texture2D(uPlan,uv); return s*(1.-p.a)+p.rgb; }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec2 o=1.0/uSrc;
  vec3 c=(at(uv+o*vec2(-1.,-1.))+at(uv+o*vec2(1.,-1.))+at(uv+o*vec2(-1.,1.))+at(uv+o*vec2(1.,1.)))*0.25;
  vec3 m=max(max(at(uv+o*vec2(-1.,-1.)),at(uv+o*vec2(1.,1.))),max(at(uv+o*vec2(1.,-1.)),at(uv+o*vec2(-1.,1.))));
  c=mix(c,m,0.5);
  float l=max(max(c.r,c.g),c.b);
  gl_FragColor=vec4(c*smoothstep(uThr,uThr+0.35,l),1.);
}`;
export const BLUR_FS = `
uniform sampler2D uTex; uniform vec2 uRes; uniform vec2 uDir;
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec3 c=texture2D(uTex,uv).rgb*0.1964825;
  c+=(texture2D(uTex,uv+uDir*1.411765).rgb+texture2D(uTex,uv-uDir*1.411765).rgb)*0.2969069;
  c+=(texture2D(uTex,uv+uDir*3.294118).rgb+texture2D(uTex,uv-uDir*3.294118).rgb)*0.09447039;
  c+=(texture2D(uTex,uv+uDir*5.176471).rgb+texture2D(uTex,uv-uDir*5.176471).rgb)*0.01038216;
  gl_FragColor=vec4(c,1.);
}`;
// Star trails, as in a long exposure: each bright star becomes a ribbon of segments.
// t runs from 0 (the star now) to 1 (where it was when the shutter opened).
export const TRAIL_VS = `
attribute vec4 aPos; attribute float aSize; attribute float aMag; attribute vec3 aCol; attribute vec2 aK;
uniform vec2 uRes; uniform vec2 uC; uniform float uF; uniform float uLon; uniform mat3 uCam; uniform float uGain; uniform float uDpr;
uniform vec3 uVel; uniform float uBeta; uniform vec3 uObs; uniform float uHere;
uniform float uZoom; uniform vec2 uPivot; uniform float uSpin; uniform float uSeg; uniform float uWid;
varying vec3 vCol; varying vec2 vQ;
// the light tunnel: a star's light swept back along the sky towards the way the ship is going (uVel),
// a share of the angle between them. Worked out on the sky, so it follows the course whichever way the camera looks
vec3 sweep(vec3 w,float t){
  float c=clamp(dot(w,uVel),-1.,1.); vec3 n=uVel-w*c; float nl=length(n);
  if(nl<1e-4) return w;
  float th=acos(c)*uZoom*t;
  return w*cos(th)+n/nl*sin(th);
}
vec2 spun(vec2 h,float t){ vec2 d=h-uPivot; float a=-uSpin*t; float c=cos(a),s=sin(a); return uPivot+vec2(c*d.x-s*d.y,s*d.x+c*d.y); }
void main(){
  gl_Position=vec4(2.,2.,2.,1.); vCol=vec3(0.); vQ=vec2(0.);
  vec3 s0=aPos.xyz; float size=aSize; vec3 col=aCol;
  if(aPos.w>0.){
    vec3 q=aPos.xyz-uObs; float d=length(q);
    if(d<uHere) return;
    s0=q/d;
    float m=aMag+5.*0.30103*log2(d/aPos.w);
    size=m<=2.6?clamp(22.-5.*m,10.,70.):max(2.,8.-1.6*(m-2.6));
    float it=(m<=2.6?clamp(1.7-0.3*m,0.9,4.):max(0.25,1.2-0.3*(m-2.6)))*clamp(7.-m,0.,1.);
    if(it<=0.) return;
    col*=it;
  }
  float cl=cos(uLon), sl=sin(uLon);
  vec3 s=vec3(s0.x*cl+s0.y*sl,-s0.x*sl+s0.y*cl,s0.z);
  vec3 w=vec3(-s.x,s.z,-s.y); float D=1.;
  if(uBeta>0.001){
    float c=dot(w,uVel); vec3 pp=w-uVel*c; float pl=length(pp);
    float co=(c+uBeta)/(1.+uBeta*c);
    if(pl>1e-5) w=uVel*co+pp/pl*sqrt(max(0.,1.-co*co));
    D=(1.+uBeta*c)/sqrt(1.-uBeta*uBeta);
  }
  float k=clamp(log2(D),-2.,2.);
  vec3 tint=k>0.?mix(vec3(1.),vec3(0.66,0.82,1.3),k*0.5):mix(vec3(1.),vec3(1.35,0.72,0.42),-k*0.5);
  float t0=aK.x/uSeg, t1=(aK.x+1.)/uSeg;
  vec3 pa=uCam*sweep(w,t0), pb=uCam*sweep(w,t1);
  if(pa.z>-0.02||pb.z>-0.02) return;
  vec2 a=spun(uC+pa.xy*uF/(-pa.z),t0), b=spun(uC+pb.xy*uF/(-pb.z),t1);
  vec2 dir=b-a; float L=length(dir); dir=L>1e-3?dir/L:vec2(1.,0.); vec2 nrm=vec2(-dir.y,dir.x);
  float wd=(0.7+size*0.05)*uWid*uDpr*2.;
  float cn=aK.y; // corners 0..5 of two triangles
  float along=(cn==1.||cn==2.||cn==4.)?1.:0.;
  float side=(cn==0.||cn==1.||cn==4.)?-1.:1.;
  vec2 P=mix(a,b,along)+nrm*side*wd+dir*(along*2.-1.)*wd*0.5;
  vQ=vec2(side, mix(t0,t1,along));
  float total=L*uSeg+1.;
  float spread=clamp(size*1.6*uDpr/total,0.,1.);
  float far=mix(0.35,1.,smoothstep(0.,0.3,acos(clamp(dot(w,uVel),-1.,1.))));
  vCol=col*uGain*tint*clamp(D*D,0.,3.)*mix(0.22,0.8,spread)*far;
  gl_Position=vec4(P/uRes*2.-1.,0.,1.);
}`;
// The rest of the light tunnel: a field of specks in a long tube round the ship's course, streaming past it from
// ahead to behind, so the tunnel fills the whole sky whichever way the camera looks (Settings can turn it off).
// aP: x, y across the tube (its radius 0..1), place along it 0..1, a random number; aK: corner 0..5 of the streak
export const WARP_VS = `
attribute vec4 aP; attribute float aK;
uniform vec2 uRes; uniform vec2 uC; uniform float uF; uniform mat3 uCam; uniform vec3 uVel;
uniform float uK; uniform float uT; uniform float uGain; uniform float uDpr;
varying vec3 vCol; varying float vX;
void main(){
  gl_Position=vec4(2.,2.,2.,1.); vCol=vec3(0.); vX=0.;
  vec3 ax=uVel, u=normalize(abs(ax.y)<0.9?cross(ax,vec3(0.,1.,0.)):cross(ax,vec3(1.,0.,0.))), v=cross(ax,u);
  float Lz=9., r=mix(0.55,3.2,aP.x*aP.x), an=aP.y*6.2831853;
  float sp=mix(5.,26.,uK)*mix(0.8,1.25,aP.w);                      // how fast the specks go by
  float z=Lz-mod(aP.z*2.*Lz+sp*uT,2.*Lz);                            // from ahead (+) to behind (-)
  float tl=sp*mix(0.03,0.065,uK);                                    // the streak: where it was a moment ago
  vec3 side=(u*cos(an)+v*sin(an))*r;
  vec3 pa=uCam*(side+ax*z), pb=uCam*(side+ax*(z+tl));
  float nz=-0.05;
  if(pa.z>nz&&pb.z>nz) return;
  if(pa.z>nz) pa=mix(pb,pa,(pb.z-nz)/(pb.z-pa.z));                   // cut the streak where it passes the camera
  if(pb.z>nz) pb=mix(pa,pb,(pa.z-nz)/(pa.z-pb.z));
  vec2 a=uC+pa.xy*uF/(-pa.z), b=uC+pb.xy*uF/(-pb.z);
  vec2 dir=b-a; float L=length(dir); dir=L>1e-3?dir/L:vec2(1.,0.); vec2 nrm=vec2(-dir.y,dir.x);
  L=min(L,uRes.y*0.8); b=a+dir*L;
  float wd=mix(0.55,1.25,1.-aP.x)*uDpr;
  float along=(aK==1.||aK==2.||aK==4.)?1.:0.;
  float sd=(aK==0.||aK==1.||aK==4.)?-1.:1.;
  vec2 P=mix(a,b,along)+nrm*sd*wd+dir*(along*2.-1.)*wd*0.5;
  vX=sd;
  // blue-white ahead, reddened behind (the light of things ahead is squeezed, behind stretched); fading in
  // and out at the ends of the tube, and dimmer for the specks further out
  float c=dot(normalize(side+ax*z),ax);
  vec3 col=c>0.?mix(vec3(0.85,0.9,1.),vec3(0.62,0.78,1.25),c):mix(vec3(0.85,0.9,1.),vec3(1.2,0.66,0.42),-c);
  float fade=smoothstep(Lz,Lz*0.55,abs(z))*mix(1.,0.45,aP.x)*mix(0.55,1.,aP.w);
  float thin=clamp(10.*uDpr/(L+10.*uDpr),0.3,1.);                     // a long streak spreads its light out
  vCol=col*uGain*mix(0.45,1.,uK)*fade*thin*2.2;
  gl_Position=vec4(P/uRes*2.-1.,0.,1.);
}`;
export const WARP_FS = `
varying vec3 vCol; varying float vX;
void main(){ gl_FragColor=vec4(vCol*exp(-vX*vX*3.),0.); }`;
export const TRAIL_FS = `
varying vec3 vCol; varying vec2 vQ;
void main(){
  float x=vQ.x; float a=exp(-x*x*3.2);
  float fade=mix(1.,0.35,vQ.y*vQ.y);
  gl_FragColor=vec4(vCol*a*fade,0.);
}`;
