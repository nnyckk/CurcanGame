'use strict';
// ===== FERMIERUL ȘI UCENICUL: comportamentul =====
// Zona în care lovește furca, în fața fermierului
function forkBox(e){return {x:e.dir>0?e.x+e.w-2:e.x-MAN_REACH+1,y:e.y+9,w:MAN_REACH+1,h:4};}   // doar coada furcii
// pts = punctele fermierului cu furcă
function killMan(e,mode,pts){
  e.dead=mode;e.deadT=mode===1?SQ_T:120;e.frozen=0;   // turtit: stă puțin mai mult
  if(e.key)keyDrop(e);   // cheia coliviei cade din el
  if(mode===2){e.vy=-4.5;e.vx=(Math.random()<0.5?-1:1)*1.2;}
  addScore(e.boy?pts/2:pts,e.x+5,e.y-4);
}
// În peșteră e mereu întuneric
const darkFor=e=>!!theme.night||(!!under&&e.x>=under.a*TS);
// Ziua: te vede într-o elipsă în jurul ochilor (până la mijlocul tău), dar nu prin pământ: dealurile și blocurile te ascund
const MAN_SEE=140,MAN_SEE_Y=64,MAN_PEEK_T=360;   // MAN_PEEK_T: cât vine să vadă, cel mult (cadre)
const manEye=e=>({x:e.x+5,y:e.y+5});
const manIn=e=>{const a=manEye(e),dx=(player.x+player.w/2-a.x)/MAN_SEE,dy=(player.y+player.h/2-a.y)/MAN_SEE_Y;return dx*dx+dy*dy<=1;};
// 'see' = te vede; {x,y} = i se pare că te-a văzut (ți se vede doar capul sau picioarele); null = nu te vede
function manDaySight(e){if(player.dead||!manIn(e))return null;const a=manEye(e);return losRay(a,playerPt())?losGlimpse(a):'see';}
function updateMan(e){
  if(e.dead){e.deadT--;
    if(e.dead===2){e.vy+=0.35;e.y+=e.vy;e.x+=e.vx;
      // Fermierul aruncat de pe ecran face pleosc doar
      if(!e.wet&&e.y+e.h>WATER_Y){e.wet=true;if(overPit(e)&&!inUnder())splash(e.x+e.w/2);}}
    if(e.deadT<=0)e.remove=true;return;}
  if(e.sink){sinkStep(e);return;}
  if(e.frozen){updateFrozen(e);return;}
  if(e.mole){updateMole(e);return;}
  if(e.racc){updateRacc(e);return;}
  if(e.sleep||e.wake){updateSleep(e);return;}   // doarme / se trezește
  const dx=(player.x+player.w/2)-(e.x+5),dy=(player.y+player.h)-(e.y+e.h);
  // Chemat de boss: intră pe jos în poiană
  if(e.enter){
    const b=boss;
    if(!b||(e.enter>0?e.x>=b.a0+16:e.x+e.w<=b.a1-16)){e.enter=0;e.dir=Math.sign(dx)||e.dir;e.cd=30;}
    else{e.dir=e.enter;e.vx=0;e.x+=e.enter*(e.boy?0.6:0.9);e.dist=(e.dist||0)+(e.boy?0.6:0.9);return;}
  }
  if(e.cd>0)e.cd--;
  if(e.boy){
    // Ucenicul nu te urmărește și nu atacă
    // Speriat: fuge mai repede
    if(e.scared>0)e.scared--;
    const bs=e.scared>0?BOY_SPEED*3:BOY_SPEED;
    e.vx=e.dir*bs;
    if(e.onGround&&(!groundAhead(e,e.dir)||spikeAhead(e,e.dir))){e.dir*=-1;e.vx=e.dir*bs;}
  }else if(e.atk){
    // Atac cu furca: trage furca înapoi
    e.atk++;e.vx=0;
    const st=e.atk-MAN_WIND_T;
    if(st===1)mobSfx(e,'stab');
    if(st>0&&st<=6&&e.onGround&&groundAhead(e,e.dir))e.vx=e.dir*1.4;
    if(st>0&&st<=10&&!player.dead&&overlap(player,forkBox(e)))hurt(e.dir);
    if(st>=MAN_STAB_T){e.atk=0;e.cd=50;}
  }else{
    // Ziua te vede de departe
    let see,tdx=dx;
    if(darkFor(e)){   // noaptea sau în peșteră: doar felinarul vede
      if(!player.dead&&lanternSees(e)){see=true;e.lastX=player.x+player.w/2;e.lost=0;}
      else if(e.chasing){e.lost=(e.lost||0)+1;tdx=e.lastX-(e.x+5);see=e.lost<LOST_T&&Math.abs(tdx)>6;if(!see)e.puzzled=70;}
      else see=false;
    }else{
      // Ziua: dacă te pierde, merge unde te-a văzut (ca noaptea); dacă i se pare că te-a văzut, vine încet să vadă mai bine (cu „?”)
      const g=manDaySight(e),wasPeek=!!e.peek;
      if(g==='see'){see=true;e.lastX=player.x+player.w/2;e.lost=0;e.peek=false;if(wasPeek)e.chasing=false;}   // după „?”: acum te vede (îi apare „!”)
      else if(g&&!e.chasing){see=true;e.peek=true;e.peekT=0;e.puzzled=0;e.lastX=g.x;e.lost=1;tdx=e.lastX-(e.x+5);}
      else if(e.chasing){if(g)e.lastX=g.x;e.lost=(e.lost||0)+1;if(e.peek){e.peekT++;if(g)e.lost=1;}   // încă îți vede o bucată: caută mai departe
        tdx=e.lastX-(e.x+5);see=e.lost<LOST_T&&(!e.peek||e.peekT<MAN_PEEK_T)&&Math.abs(tdx)>6;if(!see){e.puzzled=70;e.peek=false;}}
      else see=false;
    }
    if(see&&theme.night)G.lvlSeen=true;   // te-a văzut un fermier cu felinar
    if(see&&!e.chasing&&!e.peek){e.alert=28;e.puzzled=0;if(G.t-G.lastAlert>30){mobSfx(e,'alert');G.lastAlert=G.t;}}
    e.chasing=see;
    if(napTick(e))return;   // adoarme
    if(e.puzzled>0){e.puzzled--;e.vx=0;if(e.puzzled===35)e.dir*=-1;}
    else if(e.alert>0){e.alert--;e.vx=0;if(Math.abs(dx)>2)e.dir=Math.sign(dx);}
    else if(e.chasing&&!(e.lost>0)&&!e.cd&&e.onGround&&Math.abs(dx)<30&&Math.abs(dy)<12){
      // Curcanul e foarte aproape și la aceeași înălțime
      e.atk=1;e.vx=0;e.dir=Math.sign(dx)||e.dir;mobSfx(e,'windup');
    }else{
      if(e.chasing&&Math.abs(tdx)>6)e.dir=Math.sign(tdx);
      const sp=e.peek?0.5:e.chasing?0.8:0.35;e.vx=e.dir*sp;   // vine să vadă: mai încet
      // La marginea unei gropi sau în fața țepilor
      if(e.onGround&&(!groundAhead(e,e.dir)||spikeAhead(e,e.dir))){
        // Urmărind, coboară o treaptă de un bloc
        if(e.chasing&&!spikeAhead(e,e.dir)&&stepDownAhead(e,e.dir)){}
        else if(e.chasing)e.vx=0;else{e.dir*=-1;e.vx=e.dir*sp;}}
    }
  }
  e.vy=Math.min(e.vy+0.4,7);
  const moving=e.vx!==0,x0=e.x;
  moveX(e);if(e.hitWall&&!e.atk){if(e.chasing&&e.onGround){const h=wallH(e);if(h<=2)e.vy=-Math.sqrt(0.8*(h*TS+3));}else if(!e.chasing)e.dir*=-1;}
  moveY(e);
  if(e.y+e.h>WATER_Y&&overPit(e)){enterWater(e);return;}
  // Ajuns totuși cu picioarele pe țepi
  if(e.onGround&&standsOnSpikes(e)){killMan(e,2,mobPushed(e)?200:0);mobSfx(e,'stomp');return;}
  if(moving)e.dist=(e.dist||0)+Math.abs(e.x-x0);   // cadrele de mers merg după drum
  if(e.y>H+20){if(e.key)keyDrop(e,true);e.remove=true;}
}
// Cât de înalt e peretele din față (în tile-uri): sare doar cât trebuie
function wallH(e){const tx=Math.floor((e.dir>0?e.x+e.w+1:e.x-1)/TS),fy=Math.floor((e.y+e.h-1)/TS);let h=0;while(h<3&&solid(tileAt(tx,fy-h)))h++;return Math.max(1,h);}
