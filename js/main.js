'use strict';
// ===== BUCLA PRINCIPALĂ ȘI PORNIREA JOCULUI =====
let last=performance.now(),acc=0;
const STEP=1000/60;
// F3: cât durează un cadru (calcul, desen, cel mai mare vârf din ultimele 2 s)
const PERF={on:false,u:0,r:0,log:[]};
addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();PERF.on=!PERF.on;}});
function drawPerf(t){
  while(PERF.log.length&&PERF.log[0][0]<t-2000)PERF.log.shift();
  const pk=PERF.log.reduce((m,l)=>Math.max(m,l[1]),0),f=v=>v.toFixed(1);
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=0.75;ctx.fillStyle='#000';ctx.fillRect(2,2,128,9);ctx.globalAlpha=1;
  tinyTxt('UPD '+f(PERF.u)+' DES '+f(PERF.r)+' VARF '+f(pk),4,4,pk>16?'#ff6060':'#7fff7f');ctx.restore();}
function frame(now){
  acc+=Math.min(100,now-last)*(G.speed||1);last=now;
  const t0=performance.now();
  while(acc>=STEP){update();acc-=STEP;}
  const t1=performance.now();render();const t2=performance.now();
  PERF.u=PERF.u*0.9+(t1-t0)*0.1;PERF.r=PERF.r*0.9+(t2-t1)*0.1;PERF.log.push([t2,t2-t0]);
  if(PERF.on)drawPerf(t2);else if(PERF.log.length>200)PERF.log.splice(0,100);
  requestAnimationFrame(frame);
}
achRetro();   // achievements pentru ce ai făcut
if(EDIT){G.god=true;edShow(edNewLevel());}   // editorul: pânza goală, până vine nivelul
else if(TEST){G.god=true;G.level=ARENA;startLevel();}   // în test pornești invincibil
else playSong('title');
requestAnimationFrame(frame);
