'use strict';
// ===== UPDATE: un cadru de joc =====
// Camera arată mai mult în fața curcanului, oriunde se uită
const CAM_LOOK=44,CAM_TURN_T=90,CAM_WALK_T=15,CAM_SPRING=0.0035,CAM_DAMP=0.88,CAM_FOLLOW=0.12;   // CAM_TURN_T: cât aștepți întors până se mută camera
const MOB_PAD=2;   // hitbox-ul mobilor, mai mic
const mobBox=e=>{if(e.mole)return {x:e.dir>0?e.x:e.x+2,y:e.y+2,w:8,h:e.h-2};   // cârtița: corpul
  if(e.racc)return raccBox(e);   // ratonul: corpul și capul
  const sx=e.type==='bomb'?1:MOB_PAD,ty=e.type==='bomb'?0:MOB_PAD;return {x:e.x+sx,y:e.y+ty,w:e.w-sx*2,h:e.h-ty};};
const camX=()=>player.x+player.w/2-W/2+(cam.look||0);
function updateCam(){
  // Te uiți în spate: camera așteaptă puțin
  if(player.face!==cam.dir){cam.turnT=(cam.turnT||0)+(player.vx*player.face>0.5?CAM_TURN_T/CAM_WALK_T:1);
    if(cam.turnT>=CAM_TURN_T||cam.dir===undefined){cam.dir=player.face;cam.turnT=0;}}else cam.turnT=0;   // mergi încolo: se mută repede
  // Arcul: pornește încet, se oprește încet (ca un resort moale)
  cam.lv=((cam.lv||0)+(cam.dir*CAM_LOOK-(cam.look||0))*CAM_SPRING)*CAM_DAMP;cam.look=(cam.look||0)+cam.lv;
  // În lupta cu boss-ul, camera stă pe poiană
  const target=boss&&boss.lock?boss.a0-TS:inCafe()?cafeCamX():inUnder()?underCam():clamp(camX(),0,camMax());
  cam.x+=(target-cam.x)*CAM_FOLLOW;
  updateCamY();
}
// Sus și jos: doar în nivelurile înalte; curcanul stă între margini
const CAM_TOP=3*TS,CAM_BOT=5*TS,CAM_FOLLOW_Y=0.15,CAM_BACK_Y=0.08;   // BACK: coborârea, mai lină
function updateCamY(){
  if(topRow>=0||inCafe()){cam.y=0;return;}   // și în peșteră
  const p=player;let t=cam.y;
  if(p.y+p.h>0)t=0;   // sub rândul 0: ecranul obișnuit, ca și cum sus n-ar exista
  else if(p.y-cam.y<CAM_TOP)t=p.y-CAM_TOP;else if(p.y+p.h-cam.y>H-CAM_BOT)t=p.y+p.h-(H-CAM_BOT);
  t=clamp(t,topRow*TS,0);cam.y+=(t-cam.y)*(t>cam.y?CAM_BACK_Y:CAM_FOLLOW_Y);if(Math.abs(t-cam.y)<0.3)cam.y=t;
}
// La pornire: camera direct la curcan
function snapCamY(){cam.y=0;if(topRow>=0||inCafe())return;if(player.y+player.h<=0)cam.y=clamp(player.y-CAM_TOP,topRow*TS,0);}
function updatePlay(){
  // Afară, cât vorbește cineva
  G.lift=(G.lift||0)+((G.talk&&!inCafe()?TALK_LIFT:0)-(G.lift||0))*0.25;if(G.lift<0.5&&!G.talk)G.lift=0;
  // Animația de creștere/micșorare îngheață jocul pentru o clipă
  if(G.growT>0){G.growT--;return;}
  // Intrarea / ieșirea din cafenea: ecranul se întunecă
  if(G.doorT>0){if(--G.doorT===DOOR_T/2){cafeTeleport();luckySnap();}updateFx();return;}
  // Intrarea / ieșirea din peșteră: tot cu întunecare
  if(G.subT>0){if(--G.subT===DOOR_T/2){subTeleport();luckySnap();}updateFx();return;}
  // Cât vorbește cineva, jocul stă: doar caseta de dialog
  if(G.talk){updateTalk();if(cafe)updateCafe();updateFx();return;}
  G.frame++;
  if(!TEST&&!G.race&&!inCafe()&&G.frame%60===0){G.time--;   // în cafenea timpul stă pe loc
    if(G.time===100){sfx.hurry();popup('GRĂBEȘTE-TE!',player.x+5,player.y-12,'#ff6060');}
    if(G.time<=0){G.time=0;die('time');return;}}
  pm();updatePlats();
  if(G.race)raceStep();   // cursa: amețeala, penele celorlalți
  updatePlayer();pm('uJUC');
  if(G.race)raceContact();
  // Nivelul din editor (și 1, 2): perete nevăzut la capătul drumului
  {const dl=LEVELS[G.level];if(dl.L&&!inRoom()){const mx=dl.L.w*TS-player.w;if(player.x>mx){player.x=mx;player.vx=0;}}}
  // După restaurant: perete nevăzut, la marginea ecranului
  if(goal&&goal.type==='restaurant'&&!inRoom()){const mx=camMax()+W-2-player.w;if(player.x>mx){player.x=mx;player.vx=0;}}
  if(G.state!=='play'){updateFx();return;}
  updateUnder();pm();
  if(cafe){updateCafe();const d=cafeAction();
    if(d&&upPressed()){if(d==='cups')cupsStart(cafe);else if(d==='talk'){if(cafe.game==='cups')cupsTalk(cafe);else if(cafe.game==='blocks')notesTalk(cafe);else if(cafe.game==='mouse')mouseTalk(cafe);else if(cafe.game==='hotcold')hotTalk(cafe);else openTalk([cafeLine()]);}else{G.doorT=DOOR_T;G.doorTo=d;player.vx=0;sfx.bell();}}}
  const wm=!!G.race&&!WORLD.host;   // cursa: mobii trăiesc la gazdă, aici sunt păpuși
  if(!wm)updateMobs();
  if(G.state==='play')for(const e of enemies){
    if(!e.active||e.dead||e.remove||e.sink||player.dead||offstage(e)||(e.mole&&moleUnder(e)))continue;   // cârtița mai mult de jumătate în pământ: nu se atinge
    const box=e.sit?{x:e.x-BOMB_PUSH_PAD,y:e.y,w:e.w+BOMB_PUSH_PAD*2,h:e.h}:mobBox(e);   // hitbox cu 2 px mai mic
    if(!overlap(player,box))continue;
    const stomp=(player.y+player.h-e.y)<=Math.max(8,player.vy+3);   // picioarele pe capul lui: moare, oricum te miști
    if(stomp&&e.mole&&!moleOut(e)){player.y=e.y-player.h;player.vy=-4.3;sfx.bump();continue;}   // cât intră/iese: săritura doar te respinge
    if(stomp){
      player.y=e.y-player.h;player.vy=inJump()||player.jbuf>0?-6.6:-4.3;player.jbuf=0;player.airT=0;
      if(wm){worldStomp(e);continue;}   // la gazdă se întâmplă; aici doar se vede
      if(G.race&&(e.frozen||e.type==='man'))G.race.st.k++;
      // Înghețat: săritura în cap sparge gheața cu el
      if(e.frozen){shatter(e,[200,400,800,1600,3200][Math.min(player.combo,4)]);player.combo++;}
      else if(e.type==='man'){killMan(e,1,[200,400,800,1600,3200][Math.min(player.combo,4)]);player.combo++;sfx.stomp();}
      else{
        // Bomba: prima săritură în cap o așază în fund
        if(!e.sit||e.slideDir)sitBomb(e);else kickBomb(e,player.face);
        e.byPlayer=true;sfx.stomp();   // byPlayer: dacă te prinde explozia ei, e AUTOGOL
      }
      noiseAt(player.x+player.w/2,player.y+player.h,4*TS);
      if(player.combo>=4)achUnlock('combo');   // 4 dușmani la rând
    }else if(e.frozen||(e.type==='bomb'&&e.sit)){if(wm)worldPushOut(e,box);else pushBomb(e,box);e.byPlayer=true;}   // înghețații nu rănesc: se împing
    else if(e.type==='man'&&!e.sleep&&!e.wake)hurt(Math.sign(player.x-e.x)||1);   // cel care doarme nu rănește
  }
  enemies=enemies.filter(e=>!e.remove);
  if(!wm)updateTrash();   // gunoaiele aruncate de ratoni (cursa: la gazdă)
  if(boss){updateBoss();bossArenaBounds();enemies=enemies.filter(e=>!e.remove);}
  pm('uMOB');updateIce();
  updateFeathers();
  for(let i=0;i<coins.length;i++){const c=coins[i];if(!c||c.taken)continue;if(overlap(player,{x:c.x-5,y:c.y-6,w:10,h:12})){if(G.race){worldCoin(i);continue;}c.taken=true;addCoin(c.x,c.y);sparkle(c.x,c.y);}}
  updateGolds();
  updateCage();updateLucky();if(G.talk){updateFx();return;}   // curcanul eliberat vorbește
  stashDrop();   // Shift: din traistă
  for(const it of items){
    if(it.ghost){updateGhost(it);continue;}   // pică din traistă, prin pereți
    if(it.rise>0){it.y+=it.down?1:-1;it.rise--;continue;}   // down: iese pe dedesubt
    if(it.type==='wind'){updateSeed(it);continue;}   // păpădia plutește
    // Ardeiul iute stă pe loc deasupra blocului
    if(it.type==='berry'||it.type==='ice'){if(it.down){it.vy=Math.min(it.vy+0.35,6);moveY(it);if(it.y+it.h>WATER_Y&&overPit(it)){it.remove=true;if(!inUnder())splash(it.x+it.w/2);continue;}}   // ieșită pe dedesubt: cade drept pe pământ
      if(overlap(player,it)&&(!G.race||worldItemFor(it))){it.remove=true;if(G.race)worldTakeItem(it);if(it.type==='ice')powerIce(it.x+5,it.y);else powerFire(it.x+5,it.y);}continue;}
    it.vx=it.dir*0.8;it.vy=Math.min(it.vy+0.35,6);moveX(it);if(it.hitWall)it.dir*=-1;moveY(it);
    if(it.y+it.h>WATER_Y&&overPit(it)){it.remove=true;if(!inUnder())splash(it.x+it.w/2);continue;}
    if(overlap(player,it)&&(!G.race||worldItemFor(it))){it.remove=true;if(G.race)worldTakeItem(it);powerUp(it.x+5,it.y);}
  }
  items=items.filter(i=>!i.remove);
  for(const cp of cps){if(cp.on){cp.raise=Math.min(1,cp.raise+0.05);continue;}
    if((cp.cave?inUnder():!inRoom())&&player.x+player.w>cp.x+6&&(cp.ty==null||Math.abs(player.y+player.h-cp.gy)<48)){cp.on=true;G.cp={level:G.level,x:cp.tx,y:cp.ty};goldCheckpoint();cageCheckpoint();sfx.cp();popup('SALVAT!',cp.x+8,(cp.gy??192)-42,'#7fff7f');}}
  if(G.state==='play'&&goal&&!inRoom()){
    if(goal.type==='sign'){gateTrack();if(player.x+player.w>goal.x*TS+34){if(G.race)raceFinish();else{gateScore();luckyBreak();levelClear(false);}}}   // poarta: cât de sus treci
    else if(goal.type==='restaurant'&&restAtDoor()&&upPressed())levelClear(true);   // intri doar cu sus
  }
  updateDoor();   // ușa secretă
  pm();updateFx();pm('uFX');updateCam();
}
// Mobii: fiecare cadru. Cursa: doar la gazdă, iar fiecare mob se uită după cel mai apropiat jucător
function updateMobs(){
  if(G.race){if(WORLD.simT===G.t)return;WORLD.simT=G.t;WORLD.me=player;}
  try{for(const e of enemies){
    if(e.remove)continue;
    if(!e.active){if(G.race?worldNear(e):(e.x<cam.x+W+24&&e.x>cam.x-80))e.active=true;else continue;}
    if(G.race)player=worldTarget(e);
    if(e.gust>0)gustStep(e);   // împins de rafală
    else if(e.type==='man')updateMan(e);else updateBomb(e);
    if(G.race)player=WORLD.me;
    if(G.state!=='play'&&!G.race)break;
  }}finally{if(G.race){player=WORLD.me;WORLD.me=null;}}
}
function updateDying(){
  G.stateT++;
  if(player.drown){
    // Se scufundă încet
    player.vy=player.vy*0.88+0.04;player.y+=player.vy;
    if(G.stateT%7===0&&G.stateT<130)bubble(player.x+player.w/2,player.y+4);
  }else{
    if(G.stateT===30)player.vy=-6.5;
    if(G.stateT>30){player.vy+=0.35;player.y+=player.vy;}
  }
  if(G.race&&G.stateT>=RACE_RESPAWN){raceRespawn();return;}   // cursa: reapari la steag, lumea rămâne cum e
  if(G.stateT>=160){if(TEST&&!G.mapRun){startLevel();return;}G.lives--;if(G.mapRun)mapLifeLost();
    if(G.lives<=0){G.state='gameover';G.stateT=0;playSong('gameover');saveHi();}
    else toIntro(false);}
}
function updateClear(){
  G.stateT++;
  if(G.secretOut){const tx=sdoor.x+(DOOR_W-player.w)/2;player.x+=Math.sign(tx-player.x)*Math.min(0.8,Math.abs(tx-player.x));player.anim+=0.2;   // intră pe ușa secretă
    if(G.stateT>25)player.alpha=Math.max(0,player.alpha-0.04);}
  else if(!G.final){player.face=1;player.vx=1.3;player.vy=Math.min(player.vy+0.42,7);moveX(player);moveY(player);player.anim+=0.3;}
  else{const d=doorRect(),tx=d.x+d.w/2-player.w/2;player.x+=Math.sign(tx-player.x)*Math.min(0.8,Math.abs(tx-player.x));player.anim+=0.2;
    if(G.stateT>25)player.alpha=Math.max(0,player.alpha-0.04);}
  updateCam();
  if(G.stateT>60){
    if(G.time>0){const d=Math.min(G.time,3);G.time-=d;G.score+=d*50;if(G.stateT%4===0)sfx.blip();}
    else if(++G.tally>90){
      if(LEVELS[G.level].custom){if(EDIT)edStop();
        else if(G.story&&G.storyIdx<G.story.items.length-1)storyLevel(G.storyIdx+1);   // povestea: nivelul următor, cu puterile de acum
        else if(G.story){G.state='storyEnd';G.stateT=0;playSong('win');}
        else if(startPressed())custBack();}   // nivelul tău: cartonașul rămâne până apeși
      else if(!startPressed()){}   // cartonașul rămâne până apeși, ca să ai timp să citești
      else if(G.final){G.state='win';G.stateT=0;G.winTalk=false;G.photoT=0;saveHi();playSong('win');MOS.wins++;mosSave();
        achUnlock('pofta');if(MOS.wins>=5)achUnlock('gustul');}
      else if(G.mapRun)mapBack();   // harta: drumurile noi se deschid
      else{G.level++;G.cp=null;toIntro(true);}
    }
  }
}
function updateWin(){
  // Întâi Moș Curcan, din casetă: după câți curcani ai salvat
  const own=!!LEVELS[G.level].custom;   // nivelul din editor: fără replica de final și fără poză
  if(!G.winTalk){G.winTalk=true;if(!own)openTalk([captEndLine(cageFound(),cageTotal())]);}
  G.lift=(G.lift||0)+((G.talk?TALK_LIFT:0)-(G.lift||0))*0.25;if(G.lift<0.5&&!G.talk)G.lift=0;
  if(G.talk){updateTalk();updateFx();return;}
  // Toți salvați: poza de grup
  if(!G.photoT&&cageOK()&&!own){G.photoT=1;sfx.pop();}else if(G.photoT)G.photoT++;
  G.stateT++;
  if(G.stateT%28===1){const x=cam.x+40+Math.random()*(W-80),y=30+Math.random()*70;const cols=['#ff4a5a','#ffd23f','#5ad0ff','#7fff7f','#ff8ae0','#ffffff'];const c=cols[Math.random()*cols.length|0];
    for(let i=0;i<34;i++){const a=i/34*TAU,s=1.2+Math.random()*1.4;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:0.035,life:55,max:55,col:i%3?c:'#fff',s:2});}sfx.pop();}
  updateFx();
  if(G.stateT>120&&startPressed()){
    if(EDIT){edStop();return;}   // editorul: înapoi la desenat
    if(TEST&&!G.mapRun){G.cp=null;startLevel();return;}   // în modul de test nu există meniu
    if(!own&&secretEndOK()){taleStart(TALE_END);return;}   // finalul secret
    if(G.mapRun){mapBack();return;}
    G.state='title';stopSong();playSong('title');}
}
function toggleMusic(){G.music=!G.music;if(G.music&&!G.musVol)G.musVol=VOL_DEF;saveSettings();applyAudio();}   // M: pornită cu volum 0 = treapta obișnuită
function update(){
  G.t++;
  if(pressed.KeyM)toggleMusic();
  if(TEST&&!G.mapRun&&pressed.KeyR&&G.state!=='edit'&&G.state!=='mapEd')testReset();
  switch(G.state){
    case 'edit':edUpdate();break;   // editorul de niveluri
    case 'title':cam.x+=0.6;bookTrStep();if(AC&&!seq.song)playSong('title');break;
    // Ecranul de dinaintea nivelului stă până apeși ENTER / SPACE
    case 'tale':updateTale();break;   // povestea de la început
    case 'map':updateMap();break;   // harta lumii
    case 'mapEd':hedUpdate();break;   // editorul de hartă
    case 'intro':G.stateT++;
      {const n=Math.floor(introTipN()),len=[...(G.tip||'')].length;if(n>0&&n<len&&G.stateT%3===0)sfx.talk();}   // Moș Curcan vorbește
      if(G.mapRun&&pressed.Escape){mapBack();break;}   // ESC: înapoi pe hartă
      if(G.stateT>40&&startPressed())startLevel();break;
    case 'play':
      if(raceWaiting()){updateFx();break;}   // cursa: 3, 2, 1
      if(pressed.KeyP||pressed.Escape){if(TEST&&!G.mapRun){G.paused=!G.paused;sfx.pause();applyAudio();}else if(G.paused)pauseClose();else pauseOpen();}
      // G.stepOnce: pe pauză, jocul avansează un singur cadru
      if(!G.paused||G.stepOnce||G.race){G.stepOnce=false;updatePlay();}break;
    case 'dying':updateDying();updateFx();break;
    case 'clear':updateClear();updateFx();break;
    case 'raceDone':updateRaceDone();updateFx();break;   // cursa: ai sosit
    case 'win':updateWin();break;
    case 'storyEnd':G.stateT++;updateFx();if(G.stateT>60&&startPressed())custBack();break;
    case 'gameover':G.stateT++;if(G.stateT>90&&startPressed()){if(G.story)storyRestart();else if(G.custRun)custBack();else if(G.mapRun)mapAfterGameOver();else{G.state='title';stopSong();playSong('title');}}break;
  }
  if(G.race){raceTick();worldTick();rcTick();}
  updateAch();
  for(const k in pressed)delete pressed[k];
  if(TOUCH_UI)TOUCH_UI.classList.toggle('door',G.state==='play'&&(!!cafeAction()||cageNear()||captNear()||restAtDoor()));
  if(EDIT)edSendView();
  if(MAP_ED)hedSendView();
}
