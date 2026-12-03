'use strict';
// ===== MODUL DE TEST =====
// Laboratorul
const TEST_LEVEL={theme:0,tip:'',arena:true,build(){const m=newMap(64);m.g(0,63);
  m.f(0,0,1,12,'X');m.f(63,0,1,12,'X');
  m.r(6,8,'BHBMB');m.c(7,5,3);m.r(14,8,'H');
  m.r(22,8,'======');m.c(23,7,4);
  // Groapa cu apă e pe primul ecran
  if(THEMES[TEST_LEVEL.theme].snow){m.lake(19,28);m.pit(23,24);}else m.pit(20,22);
  m.e('bomb',17);m.c(20,9,3);m.e('boy',30);
  // Deal cu pasaj în trepte, deal mare în spate și un bloc sus
  m.hill(32,[4,4,4,4,4,4,4,4,4,4,4,4]);m.tunnel(32,10,12,2);m.tunnel(34,9,8,1);m.c(35,9,6);m.e('bomb',38);
  m.back(40,[6,6,6,6,6,6,6]);m.c(41,5,3);m.e('man',45,5);m.r(43,2,'M');
  m.st(50,3,1);
  m.sp(56,2);
  return m.done();}};
const ARENA_SONG={0:undefined,1:'winter',2:undefined,3:'night',5:'winter'};
const ARENA_THEMES=[0,3,1,5,2];   // decorurile arenei: zi, noapte
// Arena e ultima în LEVELS
const ARENA=TEST?LEVELS.push(TEST_LEVEL)-1:-1;
// Pornește nivelul lv de la început sau de la punctul de salvare cp
function testLoad(lv,cp){
  const alive=player&&!player.dead;
  G.carryBig=alive&&player.big;G.carryFire=alive&&player.fire;G.carryIce=alive&&player.ice;G.carryWind=alive&&player.wind;
  G.level=lv;G.slotUsed=null;G.cafeLv=-1;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.underOpen=-1;
  G.lvlHurt=false;G.lvlSeen=false;G.fullRun=false;   // achievements: nivelul ales e luat de la început
  const x=cp>0?LEVELS[lv].build().cps[cp-1]:undefined;
  G.cp=x===undefined?null:{level:lv,x};
  startLevel();
}
// Rândul pe care se poate sta în coloana x
function standRow(x){
  for(let y=0;y<ROWS;y++){const t=tileAt(x,y);if(t==='K')continue;
    if(solid(t)||ledge(x,y))return y<2||t==='^'||(t==='I'&&iceHole[x]>0)?-1:y;}
  return -1;
}
// Mută curcanul pe coloana tx
function testTeleport(tx){
  if(G.state!=='play'||player.dead||!isFinite(tx))return;
  tx=clamp(Math.floor(tx),1,cols-2);
  for(let d=0;d<40;d++)for(const x of d?[tx+d,tx-d]:[tx]){
    if(x<1||x>cols-2)continue;
    const y=standRow(x);if(y<0)continue;
    const p=player;p.x=x*TS+(TS-p.w)/2;p.y=y*TS-p.h;p.vx=0;p.vy=0;p.onGround=false;
    feathers=[];cam.x=clamp(p.x+p.w/2-W*0.42,0,cols*TS-W);
    // În nivelul bonus
    G.inCafe=!!cafe&&p.x>=cafe.a*TS;if(G.inCafe)cam.x=cafe.a*TS+CAFE_CAMX;
    G.inUnder=!!under&&p.x>=under.a*TS;if(G.inUnder)cam.x=underCam();   // în peștera de sub pământ
    dust(p.x+p.w/2,p.y+p.h,6);
    return;
  }
}
// Forma curcanului, aleasă din panou: mic, mare
function testForm(f){
  if(G.state!=='play'||player.dead)return;
  const p=player,x=p.x+p.w/2,y=p.y;
  if(f==='small'){p.fire=false;p.ice=false;p.wind=false;if(p.big){setBig(false);G.morph='size';G.growT=48;sfx.shrink();}}
  else if(f==='big'){if(!p.big)powerUp(x,y);else if(p.fire||p.ice||p.wind){G.morph=p.fire?'fire':p.ice?'ice':'wind';p.fire=false;p.ice=false;p.wind=false;G.growT=48;sfx.shrink();}}
  else if(f==='fire')powerFire(x,y);
  else if(f==='ice')powerIce(x,y);
  else if(f==='wind')powerWind(x,y);
}
// Pune un mob nou pe sol
function testSpawn(type){
  if(G.state!=='play'||player.dead)return null;
  const tx=clamp(Math.floor((player.x+player.w/2+player.face*96)/TS),1,cols-2);
  let ty=Math.max(0,Math.floor(player.y/TS));
  while(ty<ROWS&&!solid(tileAt(tx,ty))&&!ledge(tx,ty))ty++;   // și pe scânduri / iarba din spate
  if(ty>=ROWS)return null;
  const e=makeEnemy(type,tx,ty-1);e.active=true;e.dir=-player.face;enemies.push(e);
  return e;
}
const TEST_CMDS={
  // Panoul s-a încărcat: îi trimitem nivelurile
  hello(){testHello();testMap();},
  // Un nivel adevărat sau arena într-un decor
  level(d){
    if(d.arena!==undefined){const t=d.arena|0;if(!THEMES[t])return;TEST_LEVEL.theme=t;TEST_LEVEL.song=ARENA_SONG[t];testLoad(ARENA,0);}
    else testLoad(clamp(d.level|0,0,ARENA-1),0);},
  // Nivelul de acum
  from(d){testLoad(G.level,d.cp|0);},
  // Repornește de unde ai reapărea dacă ai muri
  reset(){const alive=!player.dead;G.carryBig=alive&&player.big;G.carryFire=alive&&player.fire;G.carryIce=alive&&player.ice;G.carryWind=alive&&player.wind;startLevel();},
  tp(d){testTeleport(+d.x);},
  form(d){testForm(d.form);},
  boy(){testSpawn('boy');},
  man(){testSpawn('man');},
  mole(){testSpawn('mole');},
  bomb(){testSpawn('bomb');},
  sitbomb(){const e=testSpawn('bomb');if(e)sitBomb(e);},
  clear(){enemies=[];},
  goldskin(){G.testGold=!G.testGold;},   // curcanul de aur, pornit / oprit
  god(){G.god=!G.god;},
  haskey(){G.testKey=!G.hasKey;G.hasKey=G.testKey;},   // cheia coliviei
  hitbox(){G.showHB=!G.showHB;},
  speed(d){G.speed=[1,0.5,0.25].includes(d.v)?d.v:1;},
  pause(){if(G.state!=='play')return;G.paused=!G.paused;sfx.pause();applyAudio();},
  // Un singur cadru: dacă jocul merge
  step(){if(G.state!=='play')return;if(!G.paused){G.paused=true;sfx.pause();applyAudio();}else G.stepOnce=true;},
};
if(TEST)addEventListener('message',e=>{
  // Doar comenzi de la pagina care ne-a deschis
  if(e.source!==window.parent||!(location.protocol==='file:'||e.origin===location.origin))return;
  const d=e.data;if(!d||!Object.prototype.hasOwnProperty.call(TEST_CMDS,d.cmd)||!player)return;
  TEST_CMDS[d.cmd](d);
});
const toParent=msg=>{if(window.parent!==window)window.parent.postMessage(msg,'*');};
// O dată, la cererea panoului: nivelurile
function testHello(){
  const u=c=>c.toDataURL();
  const levels=LEVELS.slice(0,ARENA).map((d,i)=>({name:THEMES[d.theme].name,theme:d.theme,cps:d.build().cps.length,
    bonus:!!d.bonus,num:d.bonus?'★':String(levelNum(i))}));
  const themes=THEMES.map(t=>({sky:t.sky,grass:t.grass,night:!!t.night}));
  toParent({hello:{version:GAME_VERSION,levels,arenaTheme:TEST_LEVEL.theme,themes,
    icons:{tks:u(TKS.A.r),tk:u(TK.A.r),tkf:u(TKF.A.r),tki:u(TKI.A.r),tkw:u(TKW.A.r),boy:u(BOY.A.l),man:u(MAN.A.l),mole:u(MOLE.A.l),bomb:u(BOMB.A.l),sit:u(BOMB.S.l),head:u(HEAD)}}});
}
// Harta nivelului pentru panou
function testMap(){
  const def=LEVELS[G.level],th=theme;
  toParent({map:{level:G.level,arena:!!def.arena,bonus:!!def.bonus,num:def.arena?0:levelNum(G.level),theme:def.theme,name:th.name,cols,rows:grid.map(r=>r.join('')),
    cps:cps.map(c=>c.tx),goal,colors:{sky:th.sky,grass:th.grass,dirt:th.dirt,water:th.water.body,night:!!th.night},
    plats:plats.map(p=>({kind:p.kind,x:p.x0/TS,y:p.y0/TS,w:p.w/TS,ax:p.ax,range:p.range/TS})),
    golds:golds.map(g=>({x:g.tx,y:g.ty,kind:g.kind})),cage:cage?{x:(cage.x-8)/TS,y:cage.y/TS-1}:null}});
}
// Starea, de 10 ori pe secundă
function testStatus(){
  if(!player)return;
  const p=player,r1=v=>Math.round(v*10)/10;
  toParent({status:{level:G.level,state:G.state,form:!p.big?'small':p.fire?'fire':p.ice?'ice':p.wind?'wind':'big',
    god:!!G.god,hitbox:!!G.showHB,goldskin:!!G.testGold,haskey:!!G.hasKey,speed:G.speed||1,paused:!!G.paused,
    px:r1((p.x+p.w/2)/TS),py:r1((p.y+p.h)/TS),cam:r1(cam.x/TS),view:W/TS,
    cp:G.cp&&G.cp.level===G.level?cps.findIndex(c=>c.tx===G.cp.x)+1:0,cpOn:cps.map(c=>c.on),
    gold:golds.map(g=>g.taken?2:g.ghost?1:0),
    // Colivia: 0 încuiată, 1 deschisă acum, 2 salvată deja; cheia: unde e
    cage:cage?(cage.st==='locked'?0:G.cageNow||G.cageHeld?1:2):-1,
    key:G.hasKey?'got':keyIt?[r1((keyIt.x+2)/TS),r1((keyIt.y+keyIt.h)/TS)]:(k=>k?[r1((k.x+k.w/2)/TS),r1((k.y+k.h)/TS)]:null)(enemies.find(e=>e.key&&!e.dead&&!e.remove)),
    mobs:enemies.filter(e=>!e.dead&&!e.remove).map(e=>[r1((e.x+e.w/2)/TS),r1((e.y+e.h)/TS),e.frozen?'f':e.type==='bomb'?'b':e.boy?'u':'m'])
      .concat(boss&&(bossFighting()||boss.st==='wait')?[[r1((boss.x+boss.w/2)/TS),r1((boss.y+boss.h)/TS),'B']]:[])}});
}
// Contururile hitbox-urilor: verde = curcan
function drawHitboxes(cx){
  ctx.lineWidth=1;
  const r=(o,col)=>{ctx.strokeStyle=col;ctx.strokeRect(Math.round(o.x-cx)+0.5,Math.round(o.y)+0.5,Math.max(1,Math.round(o.w)-1),Math.max(1,Math.round(o.h)-1));};
  if(player&&!player.dead)r(player,'#00ff66');
  const edit=G.state==='edit';   // în editor: toți mobii, cu furca / târnăcopul arătate mereu
  for(const e of enemies){if(!(e.active||edit)||e.dead||e.remove)continue;
    r(e.sit?e:mobBox(e),e.type==='man'?(e.boy?'#ffffff':'#ff4040'):'#ffa000');
    if(e.type==='man'&&!e.boy&&!e.mole&&!e.racc&&(edit||e.atk>MAN_WIND_T&&e.atk-MAN_WIND_T<=10))r(forkBox(e),'#ff40ff');
    if(e.mole&&(edit||e.ph==='atk'&&e.t>MOLE_WIND&&e.t<=MOLE_WIND+6))r(pickBox(e),'#ff40ff');
    if(e.type==='bomb'&&e.sit&&BOMB_PUSH_PAD)r({x:e.x-BOMB_PUSH_PAD,y:e.y,w:e.w+BOMB_PUSH_PAD*2,h:e.h},'#ffff40');}
  drawMinds(cx,edit);   // cum gândesc mobii: unde te văd, ce fac acum
  // Gunoaiele ratonilor, cât zboară
  for(const j of raccTrash)if(!j.lie)r(junkBox(j),'#ff40ff');
  for(const it of items)r(it,'#40c0ff');
  for(const f of feathers)r(f,'#ffc080');
  for(const p of plats)if(p.solid)r(p,'#40ffd0');
  // Stalactitele care cad (în peșteră)
  const ud=under&&G.inUnder&&under.deco;
  if(ud)for(const s of ud.falls)if(s.st!=='gone')r({x:s.x+1,y:s.y+s.len*0.3,w:s.w-2,h:s.len*0.7},'#ff60c0');
  // Bomba aprinsă: cât prinde explozia (după mijlocul tău)
  ctx.strokeStyle='#ffa000';ctx.setLineDash([3,3]);
  for(const e of enemies)if(e.type==='bomb'&&e.lit>0&&!e.dead){ctx.beginPath();ctx.arc(Math.round(e.x+6-cx),Math.round(e.y+6),38,0,TAU);ctx.stroke();}
  for(const b of booms)if(b.t<10){ctx.beginPath();ctx.arc(Math.round(b.x-cx),Math.round(b.y),38,0,TAU);ctx.stroke();}
  ctx.setLineDash([]);
  // Apa și gropile: linia de sub care mori (mijlocul tău peste groapă)
  {const dy=ud?PIT_TIP_Y:WATER_Y,xa=Math.max(0,Math.floor(cx/TS)),xb=Math.min(cols-1,Math.floor((cx+W)/TS));
    ctx.fillStyle='#40a0ff';for(let tx=xa;tx<=xb;tx++)if(tileAt(tx,12)==='.'&&tileAt(tx,13)==='.')ctx.fillRect(tx*TS-cx,dy,TS,1);}
  // Țepii: partea cu vârfuri, cea care rănește
  {const x0=Math.max(0,Math.floor(cx/TS)),x1=Math.min(cols-1,Math.floor((cx+W)/TS)),cy=Math.round(cam.y),y0=Math.max(topRow,Math.floor(cy/TS)),y1=Math.min(ROWS-1,Math.floor((cy+H)/TS));
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=tileAt(tx,ty),X=tx*TS,Y=ty*TS;
      // un pixel sub vârfuri (vârful e la 3 px de margine)
      if(c==='^')r({x:X,y:Y+4,w:TS,h:3},'#ff60c0');else if(c==='v')r({x:X,y:Y+TS-7,w:TS,h:3},'#ff60c0');
      else if(c==='<')r({x:X+4,y:Y,w:3,h:TS},'#ff60c0');else if(c==='>')r({x:X+TS-7,y:Y,w:3,h:TS},'#ff60c0');}}
  if(bossFighting()||(boss&&boss.st==='wait')){r(boss,'#ff4040');for(const f of boss.forks)if(!f.stuckT)r(forkTip(f),'#ff40ff');
    if(boss.st==='strike'&&boss.ext>0)r(bossStrikeBox(),'#ff40ff');}
}

// ---- Cum gândesc mobii (în Hitbox): unde te văd; cutiile lor de lovire sunt cele de mai sus, neschimbate ----
// Galben = unde te vede; albastru = de aproape (ratonul fuge, bomba își aprinde fitilul); mov = atacă / te trezește; linia: verde = te vede
function drawMinds(cx,edit){
  const play=G.state==='play'&&!!player&&!player.dead,px=player?player.x+player.w/2:0,py=player?player.y+player.h/2:0;
  const X=x=>Math.round(x-cx)+0.5,Y=y=>Math.round(y)+0.5,dash=on=>ctx.setLineDash(on?[3,3]:[]);
  const rect=(x0,y0,x1,y1,col)=>{ctx.strokeStyle=col;dash(true);ctx.strokeRect(X(Math.min(x0,x1)),Y(Math.min(y0,y1)),Math.round(Math.abs(x1-x0)),Math.round(Math.abs(y1-y0)));dash(false);};
  const ell=(x,y,rx,ry,col)=>{ctx.strokeStyle=col;dash(true);ctx.beginPath();ctx.ellipse(Math.round(x-cx),Math.round(y),rx,ry,0,0,TAU);ctx.stroke();dash(false);};
  const line=(x0,y0,x1,y1,col,d)=>{ctx.strokeStyle=col;dash(!!d);ctx.beginPath();ctx.moveTo(X(x0),Y(y0));ctx.lineTo(X(x1),Y(y1));ctx.stroke();dash(false);};
  // Conul felinarului (fermierul noaptea / în peșteră, cârtița): razele se opresc în pereți, ca în joc
  const cone=e=>{const l=lanternPos(e),LL=lanternLen(e),t=lanternTilt(e),N=10;ctx.beginPath();ctx.moveTo(X(l.x),Y(l.y));
    for(let i=0;i<=N;i++){const a=t-LANTERN_HALF+2*LANTERN_HALF*i/N,ang=e.dir>0?a:Math.PI-a,d=lightRay(l.x,l.y,ang,LL);ctx.lineTo(X(l.x+Math.cos(ang)*d),Y(l.y+Math.sin(ang)*d));}
    ctx.closePath();ctx.fillStyle='rgba(255,224,64,0.12)';ctx.fill();ctx.strokeStyle='#ffe040';dash(true);ctx.stroke();dash(false);};
  for(const e of enemies){
    if(e.dead||e.remove||e.frozen||e.sink||!(e.active||edit))continue;
    const fx=e.x+(e.type==='bomb'?6:5),fy=e.y+e.h,dx=px-fx;
    if(e.type==='bomb'){
      // Își aprinde fitilul când vii mai aproape de 40 px; se încruntă când ești în fața ei
      if(!e.sit&&!e.lit){ell(fx,e.y+6,40,40,'#60c0ff');rect(fx,fy-48,fx+e.dir*120,fy+48,'#ffe040');
        if(play&&e.angry){const a=bombEye(e);line(a.x,a.y,px,py,'#00ff66');}}   // se încruntă: te vede
      continue;}
    if(e.boy)continue;   // ucenicul nu vede: doar fuge de explozii
    if(e.racc){
      // Ratonul: elipsele din jurul ochilor; linia spre tine (roșie până unde o oprește pământul)
      const a=raccEye(e);
      if(e.ph!=='flee'&&e.ph!=='cower'){ell(a.x,a.y,RACC_SEE,RACC_SEE_Y,'#ffe040');ell(a.x,a.y,RACC_NEAR,RACC_NEAR_Y,'#60c0ff');}
      if(play&&raccIn(e,RACC_SEE,RACC_SEE_Y)){const hit=raccRay(e);
        if(!hit)line(a.x,a.y,px,py,'#00ff66');
        else{line(a.x,a.y,hit.x,hit.y,'#ff4040');line(hit.x,hit.y,px,py,'rgba(255,64,64,0.4)',true);ctx.fillStyle='#ff4040';ctx.fillRect(Math.round(hit.x-cx)-1,Math.round(hit.y)-1,3,3);
          const g=raccGlimpse(e);if(g)line(a.x,a.y,g.x,g.y,'#ffd23f');}}   // i se pare că te-a văzut: îți vede capul / picioarele
      if(e.mad&&e.lost>0&&e.lastX!==undefined)line(a.x,a.y,e.lastX,e.lastY,'#ffe040',true);   // te-a pierdut: unde te-a văzut ultima dată
      if(e.ph==='look'&&e.lx!==undefined){line(a.x,a.y,e.lx,e.ly,'#ffd23f',true);ctx.fillStyle='#ffd23f';ctx.fillRect(Math.round(e.lx-cx)-2,Math.round(e.ly)-2,5,5);}   // merge acolo să vadă mai bine
      continue;}
    if(e.mole){
      // Cârtița: lanterna de pe cască (doar cât e afară); lovește doar foarte de aproape
      if(moleOut(e)){cone(e);rect(fx-16,fy-14,fx+16,fy+14,'#ff40ff');if(play&&lanternSees(e))line(lanternPos(e).x,lanternPos(e).y,px,py,'#00ff66');}
      continue;}
    // Fermierul
    if(e.sleep||e.wake){
      // Doarme: se trezește dacă stai în lumina felinarului pus jos sau dacă alergi pe lângă el
      const l=sleepLight(e);ell(l.x,l.y,SLEEP_SENSE,SLEEP_SENSE,'#b080ff');rect(fx-3*TS,e.y-2*TS+player.h/2,fx+3*TS,e.y+2*TS+player.h/2,'#b080ff');
      continue;}
    if(darkFor(e)){cone(e);if(play&&lanternSees(e))line(lanternPos(e).x,lanternPos(e).y,px,py,'#00ff66');}   // noaptea / în peșteră: doar ce luminează felinarul
    else{const a=manEye(e);ell(a.x,a.y,MAN_SEE,MAN_SEE_Y,'#ffe040');   // ziua: elipsa din jurul ochilor; nu vede prin pământ
      if(play&&manIn(e)){const hit=losRay(a,playerPt());
        if(!hit)line(a.x,a.y,px,py,'#00ff66');
        else{line(a.x,a.y,hit.x,hit.y,'#ff4040');line(hit.x,hit.y,px,py,'rgba(255,64,64,0.4)',true);ctx.fillStyle='#ff4040';ctx.fillRect(Math.round(hit.x-cx)-1,Math.round(hit.y)-1,3,3);
          const g=losGlimpse(a);if(g)line(a.x,a.y,g.x,g.y,'#ffd23f');}}}   // i se pare că te-a văzut: îți vede capul / picioarele
    rect(fx-30,fy-12,fx+30,fy+12,'#ff40ff');   // de aici te împunge cu furca
    if(e.chasing&&e.lost>0&&e.lastX!==undefined){line(fx,e.y+4,e.lastX,fy-4,e.peek?'#ffd23f':'#ffe040',true);if(e.peek){ctx.fillStyle='#ffd23f';ctx.fillRect(Math.round(e.lastX-cx)-2,Math.round(fy)-6,5,5);}}   // te-a pierdut / vine să vadă: unde
  }
}
