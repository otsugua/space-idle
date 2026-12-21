// The game is made for an iPad mini or larger. On anything smaller the page shows a notice (#small in index.html, which
// uses the same two numbers in its media query: keep them in step) and this module holds the game back: main.js imports
// it first, so nothing of the game runs until the window is big enough. Later, main.js rests whenever it is not.
// 700 x 520 leaves room for the browser's bars on an iPad mini, held either way; every phone is under one of the two.
export const BIG = matchMedia('(min-width:700px) and (min-height:520px)');
if (!BIG.matches) await new Promise(go => BIG.addEventListener('change', function f() { if (BIG.matches) { BIG.removeEventListener('change', f); go(); } }));
