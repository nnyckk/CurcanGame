'use strict';
// ===== BUCLA PRINCIPALĂ ȘI PORNIREA JOCULUI =====
let last=performance.now(),acc=0;
const STEP=1000/60;
// F3: cât durează un cadru (calcul, desen, cel mai mare vârf din ultimele 2 s)
const PERF={on:false,u:0,r:0,log:[],m:0,c:{},s:{},g:0,gs:0};
addEventListener('keydown',e=>{if(e.code==='F3'){e.preventDefault();PERF.on=!PERF.on;}});
// Pe bucăți: timpul de la marcajul trecut
function pm(k){if(!PERF.on)return;const t=performance.now();if(k)PERF.c[k]=(PERF.c[k]||0)+t-PERF.m;PERF.m=t;}
const PERF_U=[['uJUC','CURCAN'],['uMOB','MOBI'],['uFX','EFECTE']],PERF_D=[['dBG','FUNDAL'],['dTER','TEREN'],['dPER','PERSONAJE'],['dNOA','NOAPTE'],['dFX','EFECTE']];
function drawPerf(t){
  while(PERF.log.length&&PERF.log[0][0]<t-2000)PERF.log.shift();
  const pk=PERF.log.reduce((m,l)=>Math.max(m,l[1]),0),fps=PERF.log.filter(l=>l[0]>t-1000).length,f=v=>v.toFixed(1),s=PERF.s;
  const part=(L,tot)=>{let sum=0,top=null;const o=L.map(([k,n])=>{const v=s[k]||0;sum+=v;if(!top||v>top[1])top=[n,v];return [n,v];});o.push(['REST',Math.max(0,tot-sum)]);return o;};
  const row=o=>o.map(([n,v])=>n+' '+f(v)).join('  ');
  const L=[['FPS '+fps+'   CALCUL '+f(PERF.u)+'   DESEN '+f(PERF.r)+'   VARF '+f(pk),pk>16||fps<55?'#ff6060':'#7fff7f'],
    ['CALCUL: '+row(part(PERF_U,PERF.u)),'#ffffff'],['DESEN: '+row(part(PERF_D,PERF.r)),'#ffffff'],
    ['MOBI '+enemies.filter(e=>e.active&&!e.dead).length+'/'+enemies.length+'  PARTICULE '+parts.length+'  LUMINI '+Math.round(PERF.gs)+'  MARIRE '+K+(KV!==K?' / '+KV:''),'#9fe8ff']];
  const S=Math.max(1,Math.round(KV/2)),w=Math.max(...L.map(l=>tinyW(l[0])))+4;
  ctx.save();ctx.setTransform(S,0,0,S,0,0);ctx.globalAlpha=0.8;ctx.fillStyle='#000';ctx.fillRect(2,2,w,L.length*8+2);ctx.globalAlpha=1;
  L.forEach((l,i)=>tinyTxt(l[0],4,4+i*8,l[1]));ctx.restore();}
function frame(now){
  acc+=Math.min(100,now-last)*(G.speed||1);last=now;
  const t0=performance.now();
  while(acc>=STEP){applyView();update();acc-=STEP;}
  const t1=performance.now();render();const t2=performance.now();
  PERF.u=PERF.u*0.9+(t1-t0)*0.1;PERF.r=PERF.r*0.9+(t2-t1)*0.1;PERF.log.push([t2,t2-t0]);
  // Media pe bucăți
  if(PERF.on){for(const [k] of PERF_U.concat(PERF_D))PERF.s[k]=(PERF.s[k]||0)*0.9+(PERF.c[k]||0)*0.1;PERF.c={};PERF.gs=PERF.gs*0.9+PERF.g*0.1;PERF.g=0;}
  if(PERF.on)drawPerf(t2);else if(PERF.log.length>200)PERF.log.splice(0,100);
  requestAnimationFrame(frame);
}
achRetro();   // achievements pentru ce ai făcut
if(EDIT){G.god=true;edShow(edNewLevel());}   // editorul: pânza goală, până vine nivelul
else if(MAP_ED)hedInit();   // editorul de hartă
else playSong('title');
requestAnimationFrame(frame);
