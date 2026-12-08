'use strict';
// ===== TRAISTA: puterea de la MesoCafé, păstrată pentru mai târziu =====
const STASH_IMG={berry:BERRY,ice:ICEBERRY,wind:DANDELION,grain:GRAIN};
const stashPressed=()=>pressed.ShiftLeft||pressed.ShiftRight||pressed.TouchStash;
const stashBoxX=()=>82+golds.length*8+12;   // după pene și cheie
// Ce câștigi la cafenea intră în traistă
function stashPut(type,x,y){G.stash=type;popup('ÎN TRAISTĂ!',x,y-16,'#ffd23f');sparkle(x,y-6);sfx.coin();}
// Ai luat ce aveai deja: merge în traistă
function stashSame(type){stashPut(type,player.x+player.w/2,player.y-10);}
// Shift: pică din căsuța din HUD
function stashDrop(){
  if(!G.stash||inCafe()||!stashPressed())return;
  const sx=stashBoxX()+1;items.push({type:G.stash,ghost:true,sx,x:cam.x+sx,y:Math.round(cam.y)+3,w:10,h:10,vx:0,vy:0,t:0});
  G.stash=null;sfx.sprout();
}
// Cade drept: prin pământ trece, apoi stă pe iarbă, platformă, bloc sau cărămidă
const inSolid=e=>{const l=Math.floor(e.x/TS),r=Math.floor((e.x+e.w-0.01)/TS),t=Math.floor(e.y/TS),b=Math.floor((e.y+e.h-0.01)/TS);for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)if(solid(tileAt(x,y)))return true;return false;};
function updateGhost(it){
  it.t++;if(inSolid(it)){it.y+=1.6;it.onGround=false;}else{it.vy=1.6;moveY(it);}   // prin pământ trece; afară se pune pe ce găsește
  if(!inUnder()&&it.y+it.h>WATER_Y&&overPit(it)&&!inSolid(it)){it.remove=true;splash(it.x+it.w/2);return;}   // în apă: pierdută; în groapa cu țepi cade mai departe
  if(it.y>ROWS*TS+16){it.remove=true;return;}
  if(!overlap(player,it))return;
  it.remove=true;const x=it.x+5,y=it.y;
  if(it.type==='berry')powerFire(x,y,true);else if(it.type==='ice')powerIce(x,y,true);
  else if(it.type==='wind'){seedBurst(x,y+4);powerWind(x,y,true);}else powerUp(x,y);
}
// Căsuța din HUD
function drawStashSlot(){
  const x=stashBoxX(),y=1;
  ctx.fillStyle=G.stash?'#cfe8ff':'rgba(207,232,255,0.35)';ctx.fillRect(x,y,13,13);
  ctx.fillStyle='#14202e';ctx.fillRect(x+1,y+1,11,11);
  if(G.stash)ctx.drawImage(STASH_IMG[G.stash],x+2,y+2,9,9);
}
