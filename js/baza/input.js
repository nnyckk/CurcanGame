'use strict';
// ===== INPUT: tastatură, mouse, butoanele de pe telefon =====
const keys={},pressed={},touch={left:0,right:0,jump:0,run:0};
// Browserele nu pornesc sunetul până la prima apăsare
addEventListener('keydown',e=>{
  if(e.target&&e.target.tagName==='INPUT')return;   // se scrie în pagina contului
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)||(e.code==='Tab'&&G.race))e.preventDefault();   // Tab în cursă: clasamentul
  initAudio();
  if(!keys[e.code]){const m=menuOn();if(m)menuKey(e.code);if(!m||e.code==='KeyM')pressed[e.code]=true;}   // tastele meniului nu ajung și la joc
  keys[e.code]=true;
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;for(const k in touch)touch[k]=0;});
// Controale: ← → merge, SPACE sare, X fuge
const inLeft=()=>!mpLock()&&(keys.ArrowLeft||touch.left);
const inRight=()=>!mpLock()&&(keys.ArrowRight||touch.right);
const inJump=()=>!mpLock()&&(keys.Space||touch.jump);
const inRun=()=>!mpLock()&&(keys.KeyX||touch.run);
const jumpPressed=()=>!mpLock()&&(pressed.Space||pressed.TouchJump);
// ↑: intri / ieși din cafeneaua din nivelul bonus
const upPressed=()=>!mpLock()&&(pressed.ArrowUp||pressed.KeyW||pressed.TouchUp);
// ↓ în aer: lovitura în pământ
const downPressed=()=>!mpLock()&&(pressed.ArrowDown||pressed.KeyS||pressed.TouchDown);
// O apăsare scurtă pe X aruncă o pană de foc
const firePressed=()=>!mpLock()&&(pressed.KeyX||pressed.TouchRun);
const startPressed=()=>pressed.Enter||pressed.Space||pressed.TouchJump||pressed.Tap;
// Butoanele de atingere: doar pe telefon / tabletă, nu pe desktop cu ecran tactil
const TOUCH_DEV=matchMedia('(pointer: coarse)').matches&&matchMedia('(hover: none)').matches;
if(TOUCH_DEV){document.getElementById('touch').classList.add('on');document.getElementById('pauseBtn').classList.add('on');}
const TOUCH_UI=document.getElementById('touch').classList.contains('on')?document.getElementById('touch'):null;
document.querySelectorAll('[data-k]').forEach(b=>{
  const k=b.dataset.k;
  const down=e=>{e.preventDefault();initAudio();if(k==='pause'){pressed.KeyP=true;return;}touch[k]=1;if(k==='jump')pressed.TouchJump=true;if(k==='run')pressed.TouchRun=true;if(k==='up')pressed.TouchUp=true;if(k==='down')pressed.TouchDown=true;if(k==='stash')pressed.TouchStash=true;};
  const up=e=>{e.preventDefault();if(k!=='pause')touch[k]=0;};
  b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);
  b.addEventListener('contextmenu',e=>e.preventDefault());
});
// În meniu, butoanele se apasă la „click”
let downOnTitle=false;
cv.addEventListener('pointerdown',()=>{initAudio();G.kbd=false;downOnTitle=menuOn();if(!downOnTitle)pressed.Tap=true;});
// Sliderul de volum: se poate trage cu mouse-ul / degetul
let volDrag=-1;
cv.addEventListener('pointerdown',e=>{if(!menuOn())return;const i=menuHit(e);volDrag=i>=0&&MENU[G.menu][i].slider?i:-1;});
cv.addEventListener('pointermove',e=>{if(volDrag<0||!menuOn()||!MENU[G.menu][volDrag]||!MENU[G.menu][volDrag].slider)return;const it=MENU[G.menu][volDrag],v=it.slider.get();volClick(e,volDrag,true);if(it.slider.get()!==v)sfx.tick();});
addEventListener('pointerup',()=>{volDrag=-1;});
cv.addEventListener('click',e=>{initAudio();if(!menuOn()||!downOnTitle)return;const i=menuHit(e);if(i>=0&&MENU[G.menu][i].slider){G.sel=i;volClick(e,i);sfx.tick();}else if(i>=0){G.tap=true;menuPick(i);G.tap=false;}});
cv.addEventListener('pointermove',e=>{G.kbd=false;const i=menuOn()?menuHit(e):-1;menuHover(i);const it=i>=0?MENU[G.menu][i]:null;cv.style.cursor=it&&!(it.off&&it.off())?'pointer':'';});
cv.addEventListener('pointerleave',()=>{G.hover=-1;});
