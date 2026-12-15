'use strict';
// ===== MULTIPLAYER: cursa =====
// Toți joacă același nivel, fiecare în lumea lui; cine ajunge primul la final câștigă
const RACE_LEVELS=['ferma','noapte','dealuri','pestera','lac','padure'];   // fără iarnă (boss) și bonus
const RACE_NAMES={ferma:'FERMA 1',noapte:'FERMA 2',dealuri:'DEALURILE',pestera:'PEȘTERA',lac:'LACUL',padure:'PĂDUREA'};
const RACE_END_WAIT=45000,RACE_RESPAWN=60;
const RACE_STUN={stomp:60,fire:50,ice:90,gust:40},RACE_ST={stomp:1,fire:2,ice:3,gust:4};
let mpFeathers=[];   // penele aruncate de ceilalți
const raceArea=()=>inCafe()?2:inUnder()?1:0;
const raceWaiting=()=>!!G.race&&mpNow()<G.race.start;
// Fără taste: pe pauză, amețit, înainte de START
const mpLock=()=>!!G.race&&(G.paused||G.race.stun>0||mpNow()<G.race.start);
// Pornirea: nivelul direct, fără ecranul dinainte
function raceBegin(id,start){
  const cust=String(id).startsWith('c:'),i=cust?CUSTOM_IX:LEVELS.findIndex(d=>d.id===id);if(i<0)return;
  if(cust){if(!MP.cl||'c:'+MP.cl.id!==id)return;edUse(MP.cl.L);CUSTOM.bonus=false;}   // nivelul din editor, primit în cameră
  contInputsOff();
  G.race={start,fin:0,stun:0,stunK:'',push:0,prog:0,ended:false,lastN:9,mos:JSON.stringify(MOS)};
  G.story=null;G.custRun=false;G.stash=null;G.secretLv=-1;G.secretNow=null;G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;
  G.lives=3;G.score=0;G.coins=0;G.cp=null;G.slotUsed=null;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.tip=null;G.underOpen=-1;
  G.fullRun=false;G.runDeaths=0;G.god=false;G.paused=false;G.mapRun=false;G.level=i;
  mpFeathers=[];stopSong();startLevel();worldStart();
}
// În cursă: fără pene de aur, colivie și cafenea
function raceStrip(m){m.golds=[];m.cageDef=null;m.cafeDef=null;}
// Ieșirea din cursă: nimic din ea nu rămâne în progres
function raceStop(){
  rchatClose();
  if(G.race&&G.race.mos){try{MOS=JSON.parse(G.race.mos);}catch(e){}}
  G.race=null;mpFeathers=[];G.paused=false;
}
function raceQuit(){mpLeave();raceStop();G.state='title';stopSong();playSong('title');openMenu('mp',0);}
// Clasamentul: întâi cine a sosit, apoi cine a ajuns mai departe
function raceRank(){
  const me=mpMe(),out=[];
  for(const uid in MP.players){const pl=MP.players[uid],r=REM[uid],last=r&&r.buf.length?r.buf[r.buf.length-1]:null;
    const fin=MP.fin[uid]!=null?MP.fin[uid]:uid===me&&G.race&&G.race.fin?G.race.fin:null;
    out.push({uid,name:pl.name,col:MP_COLS[pl.col]||'#ffffff',fin,prog:uid===me?(G.race?G.race.prog:0):last?last.pr||0:0});}
  return out.sort((a,b)=>a.fin!=null&&b.fin!=null?a.fin-b.fin:a.fin!=null?-1:b.fin!=null?1:b.prog-a.prog);
}
const raceTime=ms=>{const m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60,d=Math.floor(ms/100)%10;return m+':'+(s<10?'0':'')+s+'.'+d;};
// Pe fiecare cadru: ceilalți, poza ta, sfârșitul (gazda)
function raceTick(){
  const R=G.race;remTick();
  if(player&&G.t%MP_SEND===0&&(G.state==='play'||G.state==='dying'||G.state==='raceDone')){
    const p=player;if(G.state==='play'&&!p.dead&&!inRoom())R.prog=Math.max(R.prog,Math.round(p.x));
    mpSendPose([Math.round(p.x+p.w/2),Math.round(p.y+p.h),p.face,p.big?(p.wind?4:p.ice?3:p.fire?2:1):0,   // compact: vezi POSE_K
      Math.round(p.vx*10),Math.round(p.vy*10),p.onGround?1:0,p.pound>0?1:p.pound<0?-1:0,p.butt>0&&p.onGround?1:0,p.glide?1:0,
      p.dead?(p.drown?2:1):0,p.inv>0?1:0,R.stun>0?RACE_ST[R.stunK]||0:0,raceArea(),R.prog,mpNow()]);}
  // Numărătoarea: un sunet la fiecare secundă
  const n=Math.ceil((R.start-mpNow())/1000);if(n!==R.lastN&&n<=3&&n>=0){R.lastN=n;if(n>0)sfx.blip();else sfx.bell();}
  // Sfârșitul: au sosit toți sau a trecut destul de la primul; fiecare vede singur, fără să aștepte gazda
  if(!R.ended){const ids=Object.keys(MP.players),f=ids.filter(id=>MP.fin[id]!=null);
    if(ids.length&&(f.length===ids.length||(f.length&&mpNow()-(MP.start+Math.min(...f.map(id=>MP.fin[id])))>RACE_END_WAIT))){R.ended=true;if(mpIsHost())mpEndRace();raceResults();}}
}
// În updatePlay, înaintea curcanului: amețeala și penele celorlalți
function raceStep(){
  const R=G.race,p=player;
  if(R.stun>0){R.stun--;
    if(R.stunK==='stomp'&&p.onGround){p.landT=0;p.landK=1;}   // turtit cât e amețit
    if(R.stunK==='ice')p.vx=0;
    if(R.stunK==='fire'&&G.t%4===0)raceSmoke(p);
    if(!R.stun){p.inv=90;R.push=0;if(R.stunK==='ice'){raceShards(p);sfx.shatter();}R.stunK='';}}
  raceFeathers();
}
// Rafala te aruncă: viteza vine din ea, nu din taste
function raceForce(p){const R=G.race;if(!R||!R.push)return;p.vx=R.push;R.push*=0.93;if(Math.abs(R.push)<0.3)R.push=0;}
// După mișcare: săritul pe capul altuia (din lateral treceți unul prin altul)
function raceContact(){
  const p=player,R=G.race;if(p.dead||G.state!=='play')return;const a=raceArea();
  for(const uid in REM){const r=REM[uid],q=r.p;if(!r.s||r.area!==a||q.dead)continue;
    if(!overlap(p,q))continue;
    const stomp=p.vy>0&&(p.y+p.h-q.y)<=Math.max(8,p.vy+3);
    if(stomp){if(r.cool||r.s.st||r.s.iv||R.stun>0)continue;if(R.st)R.st.h++;
      p.y=q.y-p.h;p.vy=inJump()||p.jbuf>0?-6.6:-4.3;p.jbuf=0;p.airT=0;p.pound=0;p.onGround=false;
      sfx.stomp();r.cool=30;mpEmit({to:uid,k:'stomp'});}
  }
}
// O pană a altuia: zboară prin aceleași dale, lovește doar curcanul tău
function featherStep(f,fx){
  f.x+=f.vx;f.dist+=Math.abs(f.vx);f.t++;
  if(fx&&f.t%2===0)parts.push({x:f.x+(f.dir>0?0:9),y:f.y-2+Math.random()*3,vx:-f.dir*0.4,vy:f.ice?0.2:-0.4-Math.random()*0.5,g:-0.01,life:10,max:10,
    col:f.ice?(Math.random()<0.5?'#ffffff':'#bfe8ff'):(Math.random()<0.5?'#ffb02a':'#ffe040'),s:f.ice?1:2});
  const tx=Math.floor((f.dir>0?f.x+f.w:f.x)/TS),ty=Math.floor((f.y+f.h/2)/TS);
  if(solid(tileAt(tx,ty))||f.dist>=FEATHER_RANGE)puffFeather(f);
}
function raceFeathers(){
  for(const f of mpFeathers){featherStep(f,true);if(f.remove)continue;
    if(!player.dead&&overlap(f,player)){if(raceHit(f.ice?'ice':'fire',f.dir)&&f.from)mpEmit({to:f.from,k:'got'});puffFeather(f);}}
  mpFeathers=mpFeathers.filter(f=>!f.remove);
}
function raceEvent(e){
  if(e.k==='stomp'){raceHit('stomp',0);return;}
  if(e.k==='mob'){if(WORLD.host)worldMobAsk(e);return;}   // cineva a lovit un mob
  if(e.k==='got'){if(G.race.st)G.race.st.h++;return;}   // pana ta l-a nimerit pe altul
  if(e.k==='fire'||e.k==='ice'){
    const f={x:e.x,y:e.y,w:10,h:4,vx:e.vx,dir:e.dir,dist:0,t:0,ice:e.k==='ice',from:e.from},n=clamp(Math.round((mpNow()-e.t)/16.7),0,20);
    for(let i=0;i<n&&!f.remove;i++)featherStep(f,false);   // a zburat deja cât a mers prin rețea
    if(!f.remove)mpFeathers.push(f);return;}
  if(e.k==='gust'&&WORLD.host)gustMobs(e.x,e.y);   // rafala altuia împinge mobii (la gazdă)
  if(e.k==='gust'&&(e.a|0)===raceArea()){windGustFx(e.x,e.y);
    const p=player,dx=p.x+p.w/2-e.x,dy=p.y+p.h-e.y;if(Math.abs(dx)<=GUST_R&&Math.abs(dy)<=2*TS)raceHit('gust',Math.sign(dx)||1);}
}
// Lovit de altul: pierzi puterea și timp, dar nu mori
function raceHit(k,dir){
  const p=player,R=G.race;if(!R||p.dead||p.inv>0||R.stun>0||G.state!=='play')return false;
  if(p.big){if(p.fire){p.fire=false;G.morph='fire';}else if(p.ice){p.ice=false;G.morph='ice';}else if(p.wind){p.wind=false;G.morph='wind';}else{setBig(false);G.morph='size';}
    G.growT=30;sfx.shrink();}
  R.stun=RACE_STUN[k];R.stunK=k;G.shake=Math.max(G.shake,4);
  if(k==='stomp')sfx.stomp();else if(k==='fire')sfx.burn();else if(k==='ice')sfx.freezeHit();
  else if(k==='gust'){R.push=dir*3.2;p.vy=-3;p.onGround=false;p.pound=0;}
  return true;
}
function raceSmoke(p){parts.push({x:p.x+Math.random()*p.w,y:p.y+Math.random()*4,vx:(Math.random()-0.5)*0.4,vy:-0.5-Math.random()*0.4,g:-0.01,life:20,max:20,col:Math.random()<0.5?'#5a5468':'#8a8494',s:2});}
function raceShards(p){for(let i=0;i<10;i++)parts.push({x:p.x+Math.random()*p.w,y:p.y+Math.random()*p.h,vx:(Math.random()-0.5)*2.4,vy:-1-Math.random()*1.6,g:0.15,life:24,max:24,col:i%2?'#ffffff':'#9fdcff',s:2});}
// Amețit: steluțe care se rotesc; înghețat: cubul de gheață
function raceStunFx(p,st,cx){
  const x=Math.round(p.x-cx),y=Math.round(p.y);
  if(st===3){ctx.fillStyle='rgba(170,225,255,0.5)';ctx.fillRect(x-3,y-3,p.w+6,p.h+3);
    ctx.fillStyle='rgba(255,255,255,0.85)';ctx.fillRect(x-3,y-3,p.w+6,1);ctx.fillRect(x-3,y-3,1,p.h+3);ctx.fillRect(x-1,y-1,2,1);
    ctx.fillStyle='rgba(90,160,220,0.8)';ctx.fillRect(x+p.w+2,y-2,1,p.h+2);ctx.fillRect(x-2,y+p.h-1,p.w+5,1);}
  else if(st===1||st===2||st===4){for(let i=0;i<3;i++){const a=G.t*0.15+i*TAU/3;ctx.fillStyle=i%2?'#ffffff':'#ffd23f';
    ctx.fillRect(Math.round(x+p.w/2+Math.cos(a)*7),Math.round(y-4+Math.sin(a)*2),2,2);}}
}
// Curcanul tău: efectele de amețeală, după desen
function drawRaceSelf(cx){if(G.race&&G.race.stun>0&&player&&!player.dead)raceStunFx(player,RACE_ST[G.race.stunK]||0,cx);}
// Ai trecut de final
function raceFinish(){
  const R=G.race;R.fin=Math.max(1,Math.round(mpNow()-R.start));mpFinish(R.fin);if(R.st&&MP.ref){R.st.s=G.score;MP.ref.child('w/s/'+mpMe()).set(R.st);}
  player.glide=false;feathers=[];G.state='raceDone';G.stateT=0;stopSong();playSong('clear');
}
function updateRaceDone(){
  G.stateT++;const p=player;
  p.face=1;p.vx=G.stateT<70?1.3:0;p.vy=Math.min(p.vy+0.42,7);moveX(p);moveY(p);if(p.vx)p.anim+=0.3;
  updateCam();
}
// Gazda a încheiat cursa: clasamentul, pentru toți
function raceResults(){
  if(G.race&&G.race.st&&MP.ref){G.race.st.s=G.score;MP.ref.child('w/s/'+mpMe()).set(G.race.st);MP.stats[mpMe()]=Object.assign({},G.race.st);}   // ultimele cifre
  MP.res=raceRank();const w=MP.res[0];if(w&&w.uid===mpMe()&&w.fin!=null)mpMine(c=>{c.win=(c.win|0)+1;});   // locul 1: o cupă
  raceStop();
  G.state='title';stopSong();playSong('win');openMenu('mpres',0);
}
// Sus: timpul, locul tău și clasamentul live
// Anunțurile din cursă: cine a ieșit, gazda nouă, conexiunea; 4 secunde
function drawRaceNotes(){
  const now=mpNow(),ns=MP.notes.filter(o=>now-o.t<4000).slice(-2);
  ns.forEach((o,i)=>{const y=20+i*15,tw=[...o.s].length*6;uiBox(Math.round(W/2-tw/2)-6,y-3,tw+12,13);txt(o.s,W/2,y,o.col,1,'c',null);});
}
function drawRaceHUD(){
  const R=G.race,me=mpMe();
  ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,W,15);
  const ms=R.fin||Math.max(0,mpNow()-R.start);txt(raceTime(ms),W/2,4,'#ffffff',1,'c');
  const rk=raceRank(),i=rk.findIndex(o=>o.uid===me);
  txt(G.level===CUSTOM_IX?(MP.cl?MP.cl.n:''):RACE_NAMES[LEVELS[G.level].id]||'',6,4,'#9fe8ff');
  txt('LOCUL '+(i+1)+'/'+rk.length,W-5,4,'#ffd23f',1,'r');
  rk.forEach((o,j)=>{const y=20+j*10;ctx.fillStyle='rgba(0,0,0,0.45)';ctx.fillRect(4,y-2,17+[...o.name].length*6,10);   // cât numele + margine
    txt(String(j+1),6,y,o.uid===me?'#ffffff':'#d8e4f0',1,'l',null);ctx.fillStyle=o.col;ctx.fillRect(13,y,3,7);
    txt(o.name,19,y,o.fin!=null?'#7fff7f':o.uid===me?'#ffffff':'#d8e4f0',1,'l',null);});
  drawRemoteArrows();drawRaceNotes();
  // 3 · 2 · 1 · START!
  const left=R.start-mpNow();
  if(left>-800){const n=Math.ceil(left/1000);txtCute(n>0?String(n):'START!',W/2,70,4,'#e8323e','#000000');}
  if(G.state==='raceDone'){const w=200,x=Math.round(W/2-w/2);uiBox(x,74,w,52);
    txtCute('LOCUL '+(i+1),W/2,80,3,'#ffd23f','#000000');txt(raceTime(R.fin),W/2,110,'#ffffff',1,'c','#000');}
  drawRaceChat();drawRaceTab();   // jos: chatul; Tab: clasamentul
}
