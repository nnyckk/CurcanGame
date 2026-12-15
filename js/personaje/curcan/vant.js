'use strict';
// ===== PĂPĂDIA: planarea, dungile de vânt, rafala =====
const GLIDE_MAX=1.0;   // cât de repede cade cât planează
const GUST_R=4*TS,GUST_V=2.2,GUST_T=36;   // rafala: cât de departe, cât de tare, cât stau amețiți
// Dungile de vânt = aerul care trece pe lângă el, în sens opus mișcării
function windWisp(p){const sp=Math.hypot(p.vx,p.vy);if(sp<0.9||Math.random()>Math.min(0.5,(sp-0.9)*0.3))return;
  const ux=-p.vx/sp,uy=-p.vy/sp,v=sp*0.4;
  parts.push({type:'wisp',x:p.x+p.w/2+(Math.random()-0.5)*16,y:p.y+2+Math.random()*16,vx:ux*v,vy:uy*v,g:0,ux,uy,life:14,max:14,len:2+Math.min(5,Math.round(sp*1.4))});}
function drawWisp(p,cx){ctx.globalAlpha=Math.min(1,p.life/p.max)*0.8;ctx.fillStyle='#ffffff';
  for(let i=0;i<p.len;i++)ctx.fillRect(Math.round(p.x+p.ux*i-cx),Math.round(p.y+p.uy*i),1,1);ctx.globalAlpha=1;}
// Rafala la aterizarea din lovitura în pământ: 2 pereți de vânt, mobii din jur împinși înapoi
function windGustFx(x,y){
  G.shake=Math.max(G.shake,6);
  for(const s of [-1,1])for(let i=0;i<9;i++){const v=2+Math.random()*1.2,uy=-0.1*Math.random();
    parts.push({type:'wisp',x:x+s*(3+Math.random()*6),y:y-1-Math.random()*12,vx:s*v,vy:uy*v,g:0,ux:s,uy,life:14+(Math.random()*7|0),max:18,len:2+(Math.random()*4|0)});}
}
function windGust(x,y){
  windGustFx(x,y);
  if(!G.race||WORLD.host)gustMobs(x,y);
}
function gustMobs(x,y){
  for(const e of enemies){if(e.dead||e.remove||e.sink||e.enter||e.thrown||!e.active||(e.mole&&moleUnder(e)))continue;
    const dx=e.x+e.w/2-x,dy=e.y+e.h-y;if(Math.abs(dx)>GUST_R||Math.abs(dy)>2*TS)continue;
    const s=Math.sign(dx)||1,k=1-Math.abs(dx)/GUST_R;e.gust=GUST_T;e.windT=G.t;e.gvx=s*(1+GUST_V*k);e.vy=-1.2-1.4*k;e.onGround=false;e.plat=null;
    if(typeof e.dir==='number')e.dir=-s;}   // se uită spre tine
}
// Mobul împins: zboară înapoi, alunecă, apoi își vede de drum
function gustStep(e){
  e.gust--;if(e.onGround)e.gvx*=0.9;e.vx=e.gvx;e.vy=Math.min((e.vy||0)+0.35,6);
  moveX(e);if(e.hitWall)e.gvx=0;moveY(e);
  if(e.lit>0&&--e.lit<=0){explode(e);e.remove=true;return;}   // bomba aprinsă arde mai departe
  if(e.y+e.h>WATER_Y&&overPit(e)){e.gust=0;addScore(e.type==='bomb'||e.boy?100:200,e.x+e.w/2,WATER_Y-14);enterWater(e);return;}   // aruncat de rafală: puncte
  if(e.y>H+20){if(e.key)keyDrop(e,true);e.remove=true;}
}
// Păpădia din bloc: o ia vântul în sus și într-o parte, apoi coboară legănat și aterizează
function updateSeed(it){
  if(it.fv===undefined){it.fv=it.down?0.3:-1.1;it.fdx=it.dir*0.38;it.t=0;}
  it.t++;
  const rest=it.fv>0&&it.onGround;
  if(rest){it.vx=Math.sin(it.t*0.05)*0.15;moveX(it);it.vy=0.35;moveY(it);}   // jos: doar se leagănă
  else{it.fv=Math.min(it.fv+0.012,0.35);it.fdx*=0.995;it.vx=it.fdx+Math.sin(it.t*0.06)*0.35;moveX(it);if(it.hitWall)it.fdx=-it.fdx;
    it.vy=it.fv;moveY(it);if(it.headHit)it.fv=Math.max(it.fv,0);}
  if(it.y+it.h>WATER_Y&&overPit(it)){it.remove=true;if(!inUnder())splash(it.x+it.w/2);return;}
  if(it.y>H+16){it.remove=true;return;}
  if(overlap(player,it)&&(!G.race||worldItemFor(it))){it.remove=true;if(G.race)worldTakeItem(it);seedBurst(it.x+4,it.y+4);powerWind(it.x+4,it.y);}
}
// Puful se împrăștie în semințe
function seedBurst(x,y){for(let i=0;i<12;i++){const a=Math.random()*TAU,v=0.3+Math.random()*0.6;
  parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-0.3,g:-0.01,life:40+(Math.random()*20|0),max:60,col:i%3?'#ffffff':'#c8b88a',s:1});}}
