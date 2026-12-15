'use strict';
// ===== SETUP: ecranul, constantele de bază, utilitare =====
// ?toate: pene, curcani și achievements, toate deblocate (fără să salveze)
const ALL_OPEN=/[?&]toate\b/.test(location.search);
const GAME_VERSION='1.6.8.1';
// Editorul de niveluri: jocul din editor.html (merge ca modul de test)
const EDIT=/[?&]edit\b/.test(location.search);
// Editorul de hartă: jocul din harta.html
const MAP_ED=/[?&]hartaed\b/.test(location.search);
// ?boss: JOACĂ duce direct la boss, mare și cu foc
const BOSS_GO=/[?&]boss\b/.test(location.search);// Testul din editor: fără cronometru, vieți infinite, salvări separate
const TEST=EDIT||MAP_ED;
// W: lățimea zonei de joc (variabilă); K: mărirea la care se desenează în buf; KV: mărirea de pe ecran (poate fi x,5); CROP: cât e în plus jos
let W=400,K=1,KV=1,OXV=0,OYV=0,VH=224,CROP=0,buf=null,bufCtx=null,VG={k:1,kv:1,w:400,vh:224},VGM=null;   // VGM: harta lumii, mai de departe
const H=224,TS=16,ROWS=14,TAU=Math.PI*2,ED_VH=240;
const SKY_ROWS=14;   // rândurile de deasupra (-1 … -14), doar în nivelurile din editor
const cv=document.getElementById('game');
// „let”: noaptea
let ctx=cv.getContext('2d');
let [shadeCv,shadeCtx]=mkCanvas(W,H+32);   // +32: lumea urcată la dialog
cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false;
// Versiunea jocului stă jos
const INFO_VW=[...('V'+GAME_VERSION)].length*6,INFO_VH=8;
const INFO={V:document.getElementById('infoV'),out:false,shown:false};
INFO.V.width=INFO_VW;INFO.V.height=INFO_VH;
function resize(){
  const iw=innerWidth,ih=innerHeight,s=Math.min(iw/400,ih/224);VGM=null;
  if(EDIT){const vh=ED_VH,k=Math.min(iw/400,ih/vh);VG={k:1,kv:1,w:400,vh,css:k};cv.width=400;cv.height=vh;cv.style.width=Math.floor(400*k)+'px';cv.style.height=Math.floor(vh*k)+'px';}   // editorul: un rând de pământ în plus, ca jocul pe 1920×1080
  else if(MAP_ED){const vh=256,w=Math.max(400,Math.min(640,Math.floor(iw*vh/ih))),k=Math.min(iw/w,ih/vh);VG={k:1,kv:1,w,vh,css:k};cv.width=w;cv.height=vh;cv.style.width=Math.floor(w*k)+'px';cv.style.height=Math.floor(vh*k)+'px';}   // harta întreagă pe înălțime
  else if(s<2){VG={k:1,kv:1,w:400,vh:224,css:s};cv.width=400;cv.height=224;cv.style.width=Math.floor(400*s)+'px';cv.style.height=Math.floor(224*s)+'px';}
  else{
    // mărire în trepte de 1/2; jos se vede pământ în plus (până la 32 px), benzi doar dincolo
    const kv=Math.floor(s*2)/2;VG={kv,k:Math.ceil(kv),w:Math.min(520,Math.ceil(iw/kv-0.01)),vh:Math.min(H+32,Math.ceil(ih/kv-0.01))};
    cv.width=iw;cv.height=ih;cv.style.width=iw+'px';cv.style.height=ih+'px';
    // Harta: cu o treaptă mai mică, toată pe înălțime (16 rânduri); benzi negre sus și jos
    const km=Math.max(1,Math.floor(ih/256*2)/2-0.5);VGM={kv:km,k:Math.ceil(km),w:Math.min(640,Math.ceil(iw/km-0.01)),vh:Math.max(256,Math.min(352,Math.ceil(ih/km-0.01)))};}   // benzile: bare cu informații
  const bw=Math.max(VG.w*VG.k,VGM?VGM.w*VGM.k:0),bh=Math.max(VG.vh*VG.k,VGM?VGM.vh*VGM.k:0);
  [buf,bufCtx]=mkCanvas(bw,bh);
  [shadeCv,shadeCtx]=mkCanvas(buf.width,buf.height+32*VG.k);
  if(typeof bgCache!=='undefined')for(const k in bgCache)delete bgCache[k];
  INFO.out=false;applyView();
  if(typeof bg!=='undefined'&&typeof theme!=='undefined'){const i=THEMES.indexOf(theme);if(i>=0)bg=getBG(i);}   // cerul nivelului, refăcut cât ecranul nou
}
function applyView(){const v=VGM&&typeof G!=='undefined'&&G.state==='map'?VGM:VG;K=v.k;KV=v.kv;W=v.w;VH=v.vh;CROP=VH-H;
  OXV=v.css?0:Math.floor((cv.width-W*KV)/2);OYV=v.css?0:Math.floor((cv.height-VH*KV)/2);}
addEventListener('resize',resize);resize();
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return [c,g];}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function pcirc(g,cx,cy,r,col){g.fillStyle=col;for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y));g.fillRect(Math.round(cx-w),Math.round(cy+y),w*2+1,1);}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const pad=(n,l)=>String(n).padStart(l,'0');
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const rnd=(a,b)=>a+Math.random()*(b-a);
