'use strict';
// ===== JOC NOU, ECRANUL DINAINTEA NIVELULUI =====
function newGame(){G.stash=null;G.secretLv=-1;G.secretNow=null;G.custRun=false;G.cafeLv=-1;G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;G.lives=3;G.score=0;G.coins=0;G.level=0;G.cp=null;G.slotUsed=null;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.tip=null;G.underOpen=-1;
  G.fullRun=false;G.runDeaths=0;G.mapRun=false;
  const first=!MOS.tale;MOS.plays++;MOS.tale=1;mosSave();if(bossGo())return;
  if(first)taleStart();else mapOpen();}   // povestea: doar la primul joc, apoi harta
// ?boss: la checkpointul dinaintea boss-ului
function bossGo(){if(!BOSS_GO)return false;const i=LEVELS.findIndex(d=>d.id==='iarna');if(i<0)return false;
  G.level=i;G.cp={level:i,x:211};G.carryBig=true;G.carryFire=true;G.fullRun=false;toIntro(true);return true;}
// Ecranul de dinaintea nivelului
const introTipN=()=>Math.max(0,(G.stateT-18)*1.2);
// Sfatul se alege înainte ca Moș Curcan să-și noteze nivelul nou
function toIntro(first){
  if(first){G.lvlDeaths=0;G.underOpen=-1;G.caveNew=false;G.lvlHurt=false;G.lvlSeen=false;}
  G.state='intro';G.stateT=0;G.tip=LEVELS[G.level].custom?custTip(first):pickTip(first);
  if(first&&!LEVELS[G.level].arena){MOS.last=G.level;MOS.best=Math.max(MOS.best,G.level);mosSave();}
}
// quiet = doar pregătește nivelul, fără muzică
function startLevel(quiet){
  const def=LEVELS[G.level],m=def.build();if(m.grid.length===ROWS)deepRows(m);if(G.race)raceStrip(m);   // nivel vechi: fără rânduri copiate jos
  grid=m.grid;cols=m.w;topRow=m.tall?-SKY_ROWS:0;botRow=m.grid.length;cam.y=0;   // sus: doar în nivelurile înalte (editorul îl pune și el)
  theme=THEMES[def.theme];tiles=getTiles(def.theme);bg=getBG(def.theme);goal=m.goalDef;if(goal){goal.hit=-1;goal.best=0;goal.bell=false;goal.swing=0;}
  enemies=m.ents.map(d=>makeEnemy(d.type,d.x,d.y));raccTrash=[];boxMap=new Map((m.boxes||[]).map(b=>[b[0]+','+b[1],b]));   // ce iese din blocuri   // raccTrash: gunoaiele ratonilor
  if(G.duck){G.duck=false;applyAudio();}G.frame=0;plats=m.plats.map(makePlat);currents=(m.winds||[]).map(c=>({...c}));slickInit(m);boss=m.bossDef?makeBoss(m.bossDef):null;cafe=m.cafeDef?makeCafe(m.cafeDef):null;under=m.underDef?makeUnder(m.underDef):null;G.inUnder=false;G.subT=0;G.doorT=0;G.inCafe=false;G.talk=null;G.lift=0;golds=makeGolds(m);
  // Mobii puși pe o platformă care se mișcă stau pe ea de la început
  for(const e of enemies){const p=plats.find(p=>Math.abs(p.y-(e.y+e.h))<1&&e.x+e.w>p.x&&e.x<p.x+p.w);if(p)e.plat=p;}
  makeCage(m);   // colivia și cine are cheia
  makeDoor(m);   // ușa secretă
  sleepInit();   // noaptea, unii fermieri dorm
  coins=m.coins.map(([x,y])=>({x:x*TS+8,y:y*TS+8,taken:false}));G.lvlCoins=0;   // bănuții luați acum
  for(const it of items)if(it.ghost)G.stash=it.type;   // pica din traistă când ai murit: se întoarce
  items=[];parts=[];popups=[];booms=[];scorches=[];bumps=[];feathers=[];
  iceCrack=new Float32Array(cols);iceHole=new Int16Array(cols);iceTouch=new Int32Array(cols);
  const atCp=G.cp&&G.cp.level===G.level;
  // La reapariție, punctele de salvare până la cel atins sunt deja ridicate
  // În peșteră: steagul stă pe podeaua coloanei (gy)
  const inCaveX=x=>!!under&&x>=under.a&&x<under.a+under.w;
  cps=m.cps.map(e=>{const [x,fy]=Array.isArray(e)?e:[e,null],done=atCp&&x<=G.cp.x,cave=inCaveX(x);let r=fy??12;if(fy==null&&cave)while(r>0&&solid(tileAt(x,r-1)))r--;return {x:x*TS,tx:x,ty:fy,on:done,raise:done?1:0,cave,gy:r*TS};});
  const sx=(atCp?G.cp.x:def.start!==undefined?def.start:2)*TS+3;   // start: coloana din editor
  const big=!!G.carryBig;
  // Pe sol, chiar dacă pământul de acolo e mai sus (insulă înălțată, deal)
  let gy=12;const gx=[Math.floor(sx/TS),Math.floor((sx+11)/TS)];while(gy>topRow&&gx.some(c=>solid(tileAt(c,gy-1))))gy--;
  if(atCp&&Number.isInteger(G.cp.y))gy=G.cp.y;   // editor: pus de mână (deal, platformă)
  player={x:sx,y:gy*TS-(big?20:13),w:big?12:10,h:big?20:13,big,fire:big&&!!G.carryFire,ice:big&&!!G.carryIce,wind:big&&!!G.carryWind,vx:0,vy:0,face:1,onGround:false,coyote:0,jbuf:0,inv:0,anim:0,combo:0,dead:false,alpha:1};
  if(TEST&&G.testLucky)player.lucky=luckyAt(player);   // test: cu pana norocoasă
  if(TEST&&G.testStash&&!G.stash)G.stash=G.testStash;   // test: traista aleasă
  G.growT=0;
  G.time=300;G.frame=0;G.paused=false;G.tally=0;
  cam.dir=player.face;cam.turnT=0;cam.lv=0;cam.look=player.face*CAM_LOOK;cam.x=clamp(camX(),0,cols*TS-W);
  if(atCp&&inCaveX(G.cp.x)){G.inUnder=true;cam.x=underCam();}   // checkpointul din peșteră
  // Startul din peșteră (nivelul din editor)
  if(!atCp&&def.startCave!=null&&under){G.inUnder=true;player.x=(under.a+def.startCave)*TS+3;
    let cy=12;const c0=[Math.floor(player.x/TS),Math.floor((player.x+11)/TS)];while(cy>0&&c0.some(c=>solid(tileAt(c,cy-1))))cy--;
    player.y=cy*TS-player.h;cam.x=underCam();}
  snapCamY();
  lakeLife=initLakeLife();
  G.state='play';if(quiet)return;
  playSong(G.inUnder?'cave':def.song||'main');
  applyAudio();
}
function levelClear(final){player.glide=false;G.secretOut=false;goldSaveLevel();cageSaveLevel();achLevelClear();G.carryBig=player.big;G.carryFire=player.fire;G.carryIce=player.ice;G.carryWind=player.wind;feathers=[];G.state='clear';G.final=final;G.stateT=0;G.tally=0;G.clearTime=G.time;stopSong();playSong('clear');player.vx=0;
  if(G.mapRun)mapCleared();}   // harta: nivelul trecut se ține minte pe loc
