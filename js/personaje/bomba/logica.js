'use strict';
// ===== BOMBA: comportamentul =====
const bombEye=e=>({x:e.x+6,y:e.y+5});   // de unde se uită bomba
function lightBomb(e){if(e.type!=='bomb'||e.frozen)return;if(!e.lit){e.lit=e.litMax=96;mobSfx(e,'fuse');}}
// Bomba lovită de un dușman înghețat
function knockBomb(e){
  e.dead=2;e.deadT=120;e.lit=0;e.sit=false;e.slideDir=0;e.vy=-4.5;e.vx=(Math.random()<0.5?-1:1)*1.2;
  addScore(100,e.x+6,e.y-4);
}
// Lovită, bomba se așază în fund pe loc și se aprinde
function sitBomb(e){
  if(!e.sit){addScore(100,e.x+6,e.y-4);e.lit=e.litMax=BOMB_SIT_FUSE;mobSfx(e,'fuse');}
  e.sit=true;e.slideDir=0;e.vx=0;
}
// Bomba care stă în fund e solidă din lateral
function pushBomb(e,box){
  const p=player,d=Math.sign((e.x+e.w/2)-(p.x+p.w/2))||p.face;
  // Scoate curcanul din bombă ca dintr-un perete
  const pen=d>0?(p.x+p.w)-box.x:(box.x+box.w)-p.x;
  if(pen>0){const vx=p.vx;p.vx=-d*pen;moveX(p);p.vx=vx;}
  if(!e.kickT)kickBomb(e,d);
}
// Pornește bomba din nou cu viteză maximă
function kickBomb(e,d){
  e.slideDir=d;e.slideT=0;e.dir=d;e.kickT=12;mobSfx(e,'kick');dust(e.x+6,e.y+e.h,2);
}
// Bubuitura: focul, fumul, sunetul, tremuratul (și la ceilalți jucători, în cursă)
function boomFx(cx,cy,e){
  booms.push({x:cx,y:cy,t:0,seed:Math.random()*TAU,smoke:[]});
  noiseAt(cx,cy,8*TS);mobSfx(e||{x:cx-6,w:12},'boom');G.shake=Math.round(14*sfxNear(cx));   // departe: tremură mai puțin
  boomBits(cx,cy);
}
function explode(e){
  const cx=e.x+6,cy=e.y+6,R=38;boomFx(cx,cy,e);
  if(G.race){explodeRace(e,cx,cy,R);return;}
  // Te prinde explozia unei bombe pe care ai așezat-o / împins-o chiar tu
  if(!player.dead){const dx=player.x+player.w/2-cx,dy=player.y+player.h/2-cy;
    if(dx*dx+dy*dy<R*R){if(e.byPlayer&&player.inv<=0&&!G.god&&G.state==='play')achUnlock('autogol');hurt(Math.sign(dx)||1);}}
  explodeWorld(e,cx,cy,R);
}
// Cursa: lovește toți jucătorii din jur; mobii omorâți nu dau puncte nimănui
function explodeRace(e,cx,cy,R){
  worldEmit({k:'boom',x:Math.round(cx),y:Math.round(cy)});
  for(const p of worldPlayers()){if(p.dead)continue;const dx=p.x+p.w/2-cx,dy=p.y+p.h/2-cy;if(dx*dx+dy*dy<R*R)withPlayer(p,()=>hurt(Math.sign(dx)||1));}
  const mu=WORLD.mute;WORLD.mute=true;try{explodeWorld(e,cx,cy,R);}finally{WORLD.mute=mu;}
}
function explodeWorld(e,cx,cy,R){
  for(const o of enemies){if(o===e||o.dead||o.remove||o.sink||moleSafe(o))continue;const dx=o.x+o.w/2-cx,dy=o.y+o.h/2-cy;
    if(dx*dx+dy*dy<R*R){const pts=e.byPlayer?300:0;if(o.frozen)shatter(o,pts);else if(o.type==='man')killMan(o,2,pts);else{if(!o.lit)o.litMax=12;o.lit=o.lit?Math.min(o.lit,12):12;if(e.byPlayer)o.byPlayer=true;}}}   // puncte: doar din bomba pornită de tine
  scareBoys(cx,cy);   // ucenicii fug
  // Boss-ul e mare
  if(bossFighting()){const dx=boss.x+boss.w/2-cx,dy=boss.y+boss.h/2-cy;if(dx*dx+dy*dy<(R+14)*(R+14))bossHit(Math.sign(dx)||1);}
  const t0=Math.floor((cy-R)/TS),t1=Math.floor((cy+R)/TS),l0=Math.floor((cx-R)/TS),l1=Math.floor((cx+R)/TS);
  for(let ty=t0;ty<=t1;ty++)for(let tx=l0;tx<=l1;tx++){if(tileAt(tx,ty)!=='B'&&tileAt(tx,ty)!=='P')continue;const dx=tx*TS+8-cx,dy=ty*TS+8-cy;if(dx*dx+dy*dy<R*R)breakBrick(tx,ty);}
  // Explozia sparge și gheața lacurilor pe care o atinge
  let ice=false;
  for(let tx=l0;tx<=l1;tx++){if(tileAt(tx,12)!=='I')continue;const dx=tx*TS+8-cx,dy=12*TS+3-cy;if(dx*dx+dy*dy<R*R){breakIce(tx,true);ice=true;}}
  if(ice)mobSfx(e,'iceBreak');
  // Urma arsă: doar dacă după explozie mai e ceva sub bombă (cărămizile sparte nu)
  if(e.onGround&&!inRoom()&&solid(tileAt(Math.floor(cx/TS),Math.floor((e.y+e.h+1)/TS))))scorches.push({x:cx,y:e.y+e.h,t:0});
}
function updateBomb(e){
  // Aruncată de pe ecran: cade ca fermierii
  if(e.dead){e.deadT--;e.vy+=0.35;e.y+=e.vy;e.x+=e.vx;
    if(!e.wet&&e.y+e.h>WATER_Y){e.wet=true;if(overPit(e)&&!inUnder())splash(e.x+e.w/2);}
    if(e.deadT<=0)e.remove=true;return;}
  if(e.sink){sinkStep(e);return;}
  if(e.frozen){updateFrozen(e);return;}
  if(e.kickT>0)e.kickT--;
  // Încruntată când curcanul e în fața ei și îl vede (nu prin pereți)
  const sdx=(player.x+player.w/2)-(e.x+6),sdy=(player.y+player.h)-(e.y+e.h);
  e.angry=!player.dead&&Math.sign(sdx)===e.dir&&Math.abs(sdx)<120&&Math.abs(sdy)<48&&!losRay(bombEye(e),playerPt());
  if(e.sit){
    // Stă în fund: nu mai fuge după curcan
    if(e.thrown){if(e.onGround){e.thrown=false;e.vx=0;mobSfx(e,'bump');}}
    else if(e.slideDir){
      e.slideT+=onIce(e)?0.5:1;   // pe gheață alunecă de două ori mai mult
      if(e.slideT>=BOMB_SLIDE_T){e.slideDir=0;e.vx=0;}
      else{e.vx=e.slideDir*bombSlideSpeed(e.slideT);if(e.onGround&&G.t%3===0&&Math.abs(e.vx)>0.8)dust(e.x+6,e.y+e.h,1);}
    }else e.vx=0;
  }else if(!e.lit){
    const dx=(player.x+player.w/2)-(e.x+6),dy=(player.y+player.h-6)-(e.y+6);
    if(!player.dead&&dx*dx+dy*dy<40*40)lightBomb(e);
    e.vx=e.dir*0.4;if(e.onGround&&!groundAhead(e,e.dir)){e.dir*=-1;e.vx=e.dir*0.4;}
  }else{
    const dx=(player.x+player.w/2)-(e.x+6);if(Math.abs(dx)>3)e.dir=Math.sign(dx);
    e.vx=e.dir*0.7;if(e.onGround&&!groundAhead(e,e.dir))e.vx=0;
  }
  if(e.lit){
    e.lit--;if(e.lit%(e.lit<36?5:10)===0)mobSfx(e,'tick');
    if(e.lit<=0){explode(e);e.remove=true;return;}
  }
  e.vy=Math.min(e.vy+0.4,7);
  const x0=e.x;moveX(e);e.dist=(e.dist||0)+Math.abs(e.x-x0);   // pașii merg după drum
  if(e.hitWall){if(e.slideDir){e.slideDir=-e.slideDir;e.dir*=-1;mobSfx(e,'bump');}else if(!e.lit)e.dir*=-1;}
  moveY(e);if(!e.sit)e.anim++;
  if(e.y+e.h>WATER_Y&&overPit(e)){enterWater(e);return;}
  if(e.y>H+20)e.remove=true;
}
