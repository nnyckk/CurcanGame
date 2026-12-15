'use strict';
// ===== DESEN: lumea nivelului =====
function drawWorld(){pm();
  const sa=G.shake>0?Math.min(3,1+G.shake/5):0,sh=Math.round((Math.random()-0.5)*2*sa),shy=Math.round((Math.random()-0.5)*2*sa);   // zguduirea: și sus-jos; explozia: până la 3px
  const cq=Math.round((inCafe()?cam.x+sh:clamp(cam.x+sh,0,cols*TS-W))*K)/K,cx=Math.floor(cq),fx=cq-cx;   // zguduirea nu arată marginea hărții
  // În cafenea, camera dinăuntru ține loc de cer și fundal
  const lift=inCafe()?0:Math.round(G.lift||0),vy=(inCafe()?CAFE_VY:-lift)+shy;ctx.save();ctx.translate(0,vy);
  const cyq=inCafe()?0:Math.round(cam.y*K)/K,cy=Math.floor(cyq),fy=cyq-cy;   // camera sus / jos (și în peșteră)
  if(inCafe())drawCafeRoom(cx);else if(inUnder())drawUnderBG(cx,cy);else drawBG(cyq);
  pm('dBG');
  ctx.translate(-fx,-cy-fy);
  // Noaptea: lumea de joc se desenează pe un canvas separat
  const night=theme.night||inUnder(),main=ctx;   // în peșteră e mereu întuneric
  if(night){ctx=shadeCtx;ctx.setTransform(K,0,0,K,-fx*K,(-cy-fy)*K);ctx.clearRect(0,cy,W+1,VH+32);}
  const drawItem=it=>{
    if(it.ghost&&!it.onGround&&(G.t>>2)%2)return;   // din traistă: clipește cât cade
    const gx=Math.round(it.x-cx),gy=Math.round(it.y),ice=it.type==='ice',berry=it.type==='berry'||ice;
    if(G.race&&worldItemGhost(it)){ctx.globalAlpha=0.45;ctx.drawImage(it.type==='wind'?DANDELION:ice?ICEBERRY:berry?BERRY:GRAIN,gx,gy);ctx.globalAlpha=1;return;}   // cursa: încă e a celui care a lovit blocul
    if(it.type==='wind'){if(night&&!(it.rise>0))glow(gx+4,gy+5,13,'235,245,255',0.5);ctx.drawImage(DANDELION,gx,gy);return;}   // păpădia: fără aură
    // Aură care pulsează: aurie pentru grăunte
    if(night&&!(it.rise>0))glow(gx+5,gy+5,15+Math.sin(G.t*0.15)*1.5,ice?'140,210,255':berry?'255,80,60':'255,210,90',0.6);
    else{ctx.globalAlpha=(berry?0.34:0.28)+0.12*Math.sin(G.t*(berry?0.3:0.2));pcirc(ctx,gx+5,gy+5,9+Math.round(Math.sin(G.t*0.15)),ice?'#7fd0ff':berry?'#ff4a3a':'#ffe060');ctx.globalAlpha=1;}
    ctx.drawImage(ice?ICEBERRY:berry?BERRY:GRAIN,gx,gy);
    const a=G.t*(berry?-0.16:0.12);
    for(let k=0;k<3;k++){const ang=a+k*TAU/3;ctx.fillStyle=berry&&k%2?(ice?'#bfe8ff':'#ffd040'):'#fff';ctx.fillRect(Math.round(gx+5+Math.cos(ang)*10),Math.round(gy+5+Math.sin(ang)*10),1,1);}};
  // Noaptea bănuții strălucesc
  const drawCoins=()=>coins.forEach((c,i)=>{if(c.taken||(cafe&&inCafe()&&c.x<cafe.a*TS)||c.x-cx<=-10||c.x-cx>=W+10)return;const y=c.y+Math.round(Math.sin(G.t*0.08+i)*1);
    if(night)glow(Math.round(c.x-cx),y,13+Math.sin(G.t*0.1+i)*1.5,'255,190,70',0.6);
    drawCoin(c.x-cx,y,i*0.5);});
  drawTiles(cx,()=>{   // tunelul și dealurile din spate: mereu cel mai în spate
    if(goal){if(goal.type==='sign')drawSign(cx);else drawRestaurant(cx);}
    for(const cp of cps)drawCP(cp,cx);
    for(const it of items)if(!it.ghost&&(!night||it.rise>0))drawItem(it);   // din traistă: în față, mai jos
    if(cafe)drawCafeHouse(cx);
    drawDoor(cx);});
  pm('dTER');
  drawScorches(cx);
  for(const e of enemies)drawMoleSink(e,cx);   // cârtița care intră/iese: tăiată la sol
  if(inUnder())drawCaveLife(cx);else drawHoleCracks(cx);   // stalactite, lilieci, pânze / crăpăturile de deasupra peșterii
  drawPlats(cx);
  if(inCafe())drawCafeFrame(cx);   // întunericul din jurul cafenelei
  if(cafe)drawCafeNPC(cx);
  drawCage(cx);   // colivia cu curcanul prins
  // Mobii chemați de boss care încă intră în poiană trec
  const entering=e=>e.enter&&!e.dead;
  for(const e of enemies)if(entering(e))drawEnemy(e,cx);
  drawArena(cx);
  if(theme.snow&&!inRoom())drawLakeBase(cx);   // în peșteră nu e apă
  if(!night){drawCoins();drawGolds(cx);}
  // Noaptea, bomba aprinsă luminează: nu primește umbra
  const litBomb=e=>night&&e.type==='bomb'&&e.lit>0&&!e.sink;
  drawCurrents(cx);   // curenții de aer, în spatele personajelor
  for(const e of enemies)if((e.active||(e.x-cx<W+24))&&!litBomb(e)&&!entering(e))drawEnemy(e,cx);
  drawTrash(cx);   // gunoaiele aruncate de ratoni
  drawBoss(cx);
  drawKeys(cx);
  drawRemotes(cx);   // ceilalți jucători, sub curcanul tău
  drawPlayer(cx);drawRaceSelf(cx);if(!night)drawLucky(cx);   // pana norocoasă
  if(!night)for(const it of items)if(it.ghost)drawItem(it);   // din traistă: în fața curcanului
  // Decorul de pe sol stă în fața personajelor
  if(theme.farm)drawGroundDecor(cx,theme,tx=>grid[12][tx]==='G'&&grid[11][tx]==='.'&&tileAt(tx-1,12)!=='.'&&tileAt(tx+1,12)!=='.');
  else if(theme.snow&&!inRoom())drawSnowDecor(cx,tx=>grid[12]&&grid[12][tx]==='G'&&grid[11][tx]==='.'&&!'.I'.includes(tileAt(tx-1,12))&&!'.I'.includes(tileAt(tx+1,12)));
  if(!inRoom())drawWater(cx);   // în cafenea și în peșteră nu e apă
  if(lakeLife&&!inRoom())drawLakeLife(cx);   // în peșteră nu sunt pești
  pm('dPER');
  if(night){
    // Umbra de noapte
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle='rgba(12,18,56,0.4)';ctx.fillRect(0,cy,W,VH+32);
    ctx.globalCompositeOperation='source-over';ctx.setTransform(1,0,0,1,0,0);
    ctx=main;drawRestaurantBehind(cx);ctx.save();ctx.setTransform(1,0,0,1,0,vy*K);ctx.drawImage(shadeCv,0,0);ctx.restore();   // ferestrele luminate, sub umbră
    // Curcanul de aur luminează noaptea
    if(player&&!player.dead&&goldSkinOn()){ctx.globalAlpha=0.62+0.18*Math.sin(G.t*0.035);drawPlayer(cx);ctx.globalAlpha=1;}
    drawNightLights(cx);
    // Strălucire portocalie care pulsează odată cu clipirea
    for(const e of enemies)if(e.active&&litBomb(e)){const fl=(e.lit<36)?(e.lit>>1)%2:(e.lit>>3)%2;
      glow(Math.round(e.x+6-cx),Math.round(e.y+(e.sit?8:6)),e.lit<36?22:17,'255,120,40',fl?0.75:0.45);drawEnemy(e,cx);}
    for(const it of items)if(!(it.rise>0))drawItem(it);
    drawCoins();drawGolds(cx);drawLucky(cx);
  }
  pm('dNOA');
  for(const f of feathers.concat(mpFeathers)){
    // Ușoară fluturare în zbor
    const img=(f.ice?FEATHER_ICE:FEATHER)[(f.t>>2)%2?'B':'A'][f.dir>0?'r':'l'];
    ctx.globalAlpha=clamp((FEATHER_RANGE-f.dist)/28,0.35,1);
    ctx.drawImage(img,Math.round(f.x-cx),Math.round(f.y-2+Math.sin(f.t*0.6)));
    ctx.globalAlpha=1;
  }
  for(const b of booms)drawBoom(b,cx);
  for(const p of parts){
    if(p.type==='coin'){drawCoin(p.x-cx,p.y,G.t*0.3);continue;}
    if(p.type==='wisp'){drawWisp(p,cx);continue;}   // dungile de vânt
    if(p.type==='bucket'){drawBucket(p,cx);continue;}
    if(p.type==='twinkle'){const x=Math.round(p.x-cx),y=Math.round(p.y),k=p.life/p.max,r=k>0.3&&k<0.7?1:0;ctx.fillStyle='#ffe27a';ctx.fillRect(x-r,y,r*2+1,1);ctx.fillRect(x,y-r,1,r*2+1);ctx.fillStyle='#ffffff';ctx.fillRect(x,y,1,1);continue;}   // sclipirea cheii: o cruciuliță
    if(p.type==='gold'){ctx.globalAlpha=Math.min(1,p.life/(p.max*0.4));ctx.drawImage(GOLD_PANA,Math.round(p.x-cx)-3,Math.round(p.y)-7);ctx.globalAlpha=1;continue;}
    if(p.edge){ctx.fillStyle=p.edge;ctx.fillRect(Math.round((p.x-cx)*K)/K-1,Math.round(p.y*K)/K-1,p.s+2,p.s+2);}
    ctx.globalAlpha=p.max?Math.min(1,p.life/(p.max*0.5)):1;ctx.fillStyle=p.col;ctx.fillRect(Math.round((p.x-cx)*K)/K,Math.round(p.y*K)/K,p.s,p.s);ctx.globalAlpha=1;
  }
  if(theme.snow&&!inRoom())drawSnowfall();
  // Textele plutitoare: litere mici, puțin transparente
  ctx.globalAlpha=0.75;for(const p of popups){const s=String(p.s).toUpperCase(),x=Math.round(p.x-cx-tinyW(s)/2),y=Math.round(p.y);tinyTxt(s,x+1,y+1,'#000');tinyTxt(s,x,y,p.c);}ctx.globalAlpha=1;
  drawRemoteTags(cx);
  if(cafe)drawCafeHints(cx);
  drawCageHint(cx);drawRestHint(cx);drawDoorHint(cx);
  if(TEST&&G.showHB)drawHitboxes(cx);
  if(inCafe())drawCafeMask(cx);   // nimic din nivel nu se vede în jurul cafenelei
  ctx.restore();pm('dFX');
  // Lumea urcată
  // (și în editor, sub rândul 13: ce se vede la dialog)
  const bot=H-lift-cy+shy+(botRow-ROWS)*TS;for(let y=bot;y<VH;y+=TS){const h=Math.min(TS,VH-y);ctx.drawImage(ctx.canvas,0,(bot-TS)*K,W*K,h*K,0,y,W,h);}
  ctx.save();ctx.translate(0,CROP);drawTalk();ctx.restore();   // caseta de dialog, fixă pe ecran
  // Intrarea / ieșirea din cafenea
  const fade=G.doorT>0?G.doorT:G.subT>0?G.subT:0;   // ușa cafenelei sau gaura peșterii
  if(fade){ctx.fillStyle=`rgba(13,11,20,${1-Math.abs(fade-DOOR_T/2)/(DOOR_T/2)})`;ctx.fillRect(0,0,W,VH);}
}
