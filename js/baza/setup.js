'use strict';
// ===== SETUP: ecranul, constantele de bază, utilitare =====
// ?toate: pene, curcani și achievements, toate deblocate (fără să salveze)
const ALL_OPEN=/[?&]toate\b/.test(location.search);
const GAME_VERSION='1.3';
// Editorul de niveluri: jocul din editor.html (merge ca modul de test)
const EDIT=/[?&]edit\b/.test(location.search);
// Testul din editor: fără cronometru, vieți infinite, salvări separate
const TEST=EDIT;
// W: lățimea zonei de joc (variabilă); K: mărirea la care se desenează în buf; KV: mărirea de pe ecran (poate fi x,5); CROP: cât se taie jos
let W=400,K=1,KV=1,OXV=0,OYV=0,VH=224,CROP=0,buf=null,bufCtx=null,VG={k:1,kv:1,w:400,vh:224};
const H=224,TS=16,ROWS=14,TAU=Math.PI*2;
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
  const iw=innerWidth,ih=innerHeight,s=Math.min(iw/400,ih/224);
  if(EDIT||s<2){VG={k:1,kv:1,w:400,vh:224,css:EDIT||s<2?s:Math.floor(s)};cv.width=400;cv.height=224;cv.style.width=Math.floor(400*VG.css)+'px';cv.style.height=Math.floor(224*VG.css)+'px';}
  else{
    // jocul: mărire în trepte de 1/2 (ex. 4,5); se desenează la mărirea întreagă de deasupra și se micșorează fin
    const kv=Math.floor(s*2)/2;VG={kv,k:Math.ceil(kv),w:Math.min(520,Math.floor(iw/kv)),vh:Math.min(Math.floor(ih/kv),H)};
    cv.width=iw;cv.height=ih;cv.style.width=iw+'px';cv.style.height=ih+'px';}
  [buf,bufCtx]=mkCanvas(VG.w*VG.k,VG.vh*VG.k);
  [shadeCv,shadeCtx]=mkCanvas(buf.width,buf.height+32*VG.k);
  if(typeof bgCache!=='undefined')for(const k in bgCache)delete bgCache[k];
  INFO.out=false;applyView();
}
function applyView(){const v=VG;K=v.k;KV=v.kv;W=v.w;VH=v.vh;CROP=Math.min(0,VH-H);
  OXV=v.css?0:Math.floor((cv.width-W*KV)/2);OYV=v.css?0:Math.floor((cv.height-VH*KV)/2);}
addEventListener('resize',resize);resize();
function mkCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return [c,g];}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function pcirc(g,cx,cy,r,col){g.fillStyle=col;for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(r*r-y*y));g.fillRect(Math.round(cx-w),Math.round(cy+y),w*2+1,1);}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const pad=(n,l)=>String(n).padStart(l,'0');
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const rnd=(a,b)=>a+Math.random()*(b-a);
