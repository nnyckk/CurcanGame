'use strict';
// ===== DESEN: utilitare =====
// Lumină „aditivă” care se stinge spre margini
// Strălucirile: fiecare mărime/culoare se desenează o dată, apoi se refolosește
const GLOW_CACHE=new Map();
function glowImg(r,rgb,a){const k=r+'|'+rgb+'|'+a;let c=GLOW_CACHE.get(k);if(c)return c;
  if(GLOW_CACHE.size>96)GLOW_CACHE.clear();const [cv,g]=mkCanvas(r*2,r*2),al=a/20,gr=g.createRadialGradient(r,r,0,r,r,r);
  gr.addColorStop(0,`rgba(${rgb},${al})`);gr.addColorStop(0.45,`rgba(${rgb},${al*0.35})`);gr.addColorStop(1,`rgba(${rgb},0)`);
  g.fillStyle=gr;g.fillRect(0,0,r*2,r*2);GLOW_CACHE.set(k,cv);return cv;}
function glow(x,y,r,rgb,a){
  if(PERF.on)PERF.g++;   // F3: câte lumini
  r=Math.max(1,Math.round(r));const img=glowImg(r,rgb,Math.round(a*20));
  ctx.globalCompositeOperation='lighter';ctx.drawImage(img,Math.round(x-r),Math.round(y-r));ctx.globalCompositeOperation='source-over';
}
// Tasta „↑” de deasupra unei uși sau a cuiva cu care poți vorbi
function upHint(x,y){ctx.fillStyle='rgba(20,14,30,0.7)';ctx.fillRect(x,y,9,11);ctx.fillStyle='rgba(255,255,255,0.3)';ctx.fillRect(x,y,9,1);txt('↑',x+2,y+2,'#e0d8c8',1,'l',null);}
function panel(x,y,w,h){ctx.fillStyle='rgba(16,8,32,0.85)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#ffcf40';ctx.fillRect(x,y,w,2);ctx.fillRect(x,y+h-2,w,2);ctx.fillRect(x,y,2,h);ctx.fillRect(x+w-2,y,2,h);}
// Casetă în stilul meniului: colțuri rotunjite, contur
function uiBox(x,y,w,h,fill='#1c1730',edge='rgba(255,255,255,0.45)',hi='#2c2645',lo='#120e20'){
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.fillRect(x+1,y+2,w,h);
  ctx.fillStyle=edge;ctx.fillRect(x+1,y,w-2,1);ctx.fillRect(x+1,y+h-1,w-2,1);ctx.fillRect(x,y+1,1,h-2);ctx.fillRect(x+w-1,y+1,1,h-2);
  ctx.fillStyle=fill;ctx.fillRect(x+1,y+1,w-2,h-2);
  ctx.fillStyle=hi;ctx.fillRect(x+1,y+1,w-2,1);
  ctx.fillStyle=lo;ctx.fillRect(x+1,y+h-2,w-2,1);
}
// Iconiță mică desenată din text
function icon(rows,x,y,col){ctx.fillStyle=col;rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]==='#')ctx.fillRect(x+i,y+j,1,1);});}
function wrapWords(s,max){const out=[];let line='';
  for(const w of String(s).split(' ')){if(line&&(line+' '+w).length>max){out.push(line);line=w;}else line=line?line+' '+w:w;}
  if(line)out.push(line);return out;}
