'use strict';
// ===== HARTA LUMII: legăturile, progresul, mersul =====
const MAP_SPD=1.5,MAP_GROW=4,MAP_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
let MAP=null;   // harta pregătită
const mapDef=id=>LEVELS.find(d=>d.id===id)||null;
const MAP_NAMES={iarna:'IARNA',bonus:'CAFENEAUA'};
const mapName=id=>MAP_NAMES[id]||(typeof RACE_NAMES!=='undefined'&&RACE_NAMES[id])||String(id).toUpperCase();
// Progresul: unde ești, ce ai trecut, lacătele deschise, viețile, puterile
const MAP_KEY='curcan_harta';
const mapFresh=()=>({v:1,at:null,cp:null,done:{},open:{},lives:3,coins:0,pw:null,stash:null,run:null});
let MAPS=(()=>{try{const o=JSON.parse(localStorage.getItem(MAP_KEY)||'null');if(o&&o.v===1)return Object.assign(mapFresh(),o);}catch(e){}return mapFresh();})();
function mapSave(){if(ALL_OPEN)return;try{localStorage.setItem(MAP_KEY,JSON.stringify(MAPS));}catch(e){}}
// Legăturile: de la fiecare punct, pe celulele de drum, până la alt punct
function mapPrep(h){
  const isP=(x,y)=>{const c=h.grid[y]&&h.grid[y][x];return c==='#'||c==='s';};
  const at=new Map(h.nodes.map(n=>[n.x+','+n.y,n])),locks=new Map((h.locks||[]).map(l=>[l.x+','+l.y,l]));
  const links=[],from=new Map(h.nodes.map(n=>[n.id,[]]));
  for(const n of h.nodes)for(const [dx,dy] of MAP_DIRS){
    let px=n.x,py=n.y,x=n.x+dx,y=n.y+dy,to=null;const cells=[[n.x,n.y]];
    if(!isP(x,y))continue;
    for(let k=0;k<2000;k++){cells.push([x,y]);to=at.get(x+','+y)||null;if(to)break;
      const nx=MAP_DIRS.map(([a,b])=>[x+a,y+b]).filter(([a,b])=>isP(a,b)&&!(a===px&&b===py));
      if(nx.length!==1)break;   // capăt sau ramificație fără punct
      px=x;py=y;[x,y]=nx[0];}
    if(!to||to===n)continue;
    const l={a:n,b:to,dir:[dx,dy],cells,secret:cells.some(([a,b])=>h.grid[b][a]==='s'),
      lock:cells.map(([a,b])=>locks.get(a+','+b)).find(Boolean)||null};
    links.push(l);from.get(n.id).push(l);
  }
  return {h,isP,node:(x,y)=>at.get(x+','+y)||null,links,from,byId:new Map(h.nodes.map(n=>[n.id,n]))};
}
const mapKey=l=>[l.cells[1].join(),l.cells[l.cells.length-2].join()].sort().join('|');   // aceeași legătură, oricare sens
const lockKey=k=>k.x+','+k.y;
const mapStartNode=()=>MAP.h.nodes.find(n=>n.t==='start')||MAP.h.nodes[0];
const mapNodeZone=n=>mapZone(n.x*TS+8,n.y*TS+8);
const mapLvlNode=n=>(n.t==='lvl'||n.t==='bonus'||n.t==='secret')&&!!mapDef(n.lvl);
// Startul e trecut din oficiu; checkpointul, când ajungi la el
const mapPassed=n=>n.t==='start'||!!MAPS.done[n.id];
function mapLinkOpen(l){if(ALL_OPEN)return true;
  if(l.secret?MAPS.done[l.a.id]!=='s'&&MAPS.done[l.b.id]!=='s':!mapPassed(l.a)&&!mapPassed(l.b))return false;
  return !l.lock||!!MAPS.open[lockKey(l.lock)];}
// Ce e deschis și unde poți ajunge, de la start
function mapCalc(){
  const m=G.map,open=new Set(MAP.links.filter(mapLinkOpen)),reach=new Set(),s=mapStartNode(),q=[s];reach.add(s.id);
  while(q.length){const n=q.shift();for(const l of MAP.from.get(n.id))if(open.has(l)&&!reach.has(l.b.id)){reach.add(l.b.id);q.push(l.b);}}
  for(const l of [...open])if(!reach.has(l.a.id))open.delete(l);
  m.open=open;m.reach=reach;
}
const mapOpenKeys=()=>new Set([...G.map.open].map(mapKey));
// Lacătele gata de deschis: pene destule și drumul ajunge la ele
function mapLocksReady(){const m=G.map,out=[];
  for(const l of MAP.links){const k=l.lock;if(!k||l.secret||MAPS.open[lockKey(k)]||out.includes(k)||goldFound()<k.n)continue;
    if((mapPassed(l.a)&&m.reach.has(l.a.id))||(mapPassed(l.b)&&m.reach.has(l.b.id)))out.push(k);}
  return out;}
// Drumurile noi apar pe rând, de la curcan încolo
function mapReveal(old){const m=G.map,fresh=new Map();
  for(const l of m.open){const k=mapKey(l);if(old.has(k))continue;const p=fresh.get(k);if(!p||(!m.reach.has(p.a.id)&&m.reach.has(l.a.id)))fresh.set(k,l);}
  if(!fresh.size)return;
  const dist=new Map([[m.at.id,0]]),q=[m.at];
  while(q.length){const n=q.shift();for(const l of MAP.from.get(n.id))if(m.open.has(l)&&!dist.has(l.b.id)){dist.set(l.b.id,dist.get(n.id)+1);q.push(l.b);}}
  // Fiecare drum crește din capătul mai apropiat de curcan
  const list=[...fresh.values()].map(l=>{const da=dist.get(l.a.id)??99,db=dist.get(l.b.id)??99;return da<=db?l:MAP.from.get(l.b.id).find(r=>mapKey(r)===mapKey(l))||l;});
  list.sort((a,b)=>(dist.get(a.a.id)??99)-(dist.get(b.a.id)??99));
  for(const l of list){m.hide.add(mapKey(l));m.fx.push({k:'road',l,s:0});}
}
// POVESTE: harta, cu progresul salvat
function mapOpen(){
  if(!MAP||MAP.h!==HARTA)MAP=mapPrep(HARTA);
  G.mapRun=true;G.lives=MAPS.lives>0?MAPS.lives:3;G.coins=MAPS.coins||0;
  const pw=MAPS.pw||{};G.carryBig=!!pw.big;G.carryFire=!!pw.fire;G.carryIce=!!pw.ice;G.carryWind=!!pw.wind;G.stash=MAPS.stash||null;
  G.mapNode=(MAP.byId.get(MAPS.at)||mapStartNode()).id;G.mapOld=null;
  mapShow(null);
}
// Harta pe ecran; old: drumurile deschise înainte de nivel
function mapShow(old){
  const n=MAP.byId.get(G.mapNode)||mapStartNode();
  G.state='map';G.stateT=0;G.paused=false;applyAudio();
  G.map={at:n,walk:null,route:[],x:n.x*TS+8,y:n.y*TS+8,face:G.map?G.map.face:1,dist:0,pan:0,cx:0,fx:[],hide:new Set(),shake:null,card:null};
  mapCalc();if(old)mapReveal(old);
  for(const k of mapLocksReady())G.map.fx.push({k:'lock',lock:k,t:0});
  mapPaint();G.map.cx=mapCamX(mapFocus());
  stopSong();playSong('title');
}
// Înapoi pe hartă: după nivel, din pauză, de la ecranul nivelului
function mapBack(){MAPS.lives=Math.max(1,G.lives);mapSave();const old=G.mapOld;G.mapOld=null;mapShow(old);}
function mapEnter(n){
  const i=LEVELS.findIndex(d=>d.id===n.lvl);if(i<0)return;
  if(n.label&&/-1$/.test(n.label))MAPS.run={z:mapNodeZone(n),ok:true,done:[]};   // NEMURITOR: de la primul nivel al lumii
  MAPS.at=n.id;mapSave();
  G.mapNode=n.id;G.level=i;G.exitType='n';G.lives=MAPS.lives>0?MAPS.lives:3;
  G.cp=null;G.slotUsed=null;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.secretLv=-1;G.secretNow=null;
  sfx.blip();toIntro(true);stopSong();
}
// Nivel terminat: se ține minte pe loc
function mapCleared(){
  const n=MAP&&MAP.byId.get(G.mapNode);if(!n||!G.map)return;
  G.mapOld=mapOpenKeys();
  if(MAPS.done[n.id]!=='s')MAPS.done[n.id]=G.exitType==='s'?'s':'n';
  MAPS.lives=G.lives;MAPS.coins=G.coins;MAPS.stash=G.stash||null;
  MAPS.pw={big:!!G.carryBig,fire:!!G.carryFire,ice:!!G.carryIce,wind:!!G.carryWind};
  // NEMURITOR: toate nivelurile lumii, fără nicio viață pierdută
  const r=MAPS.run;
  if(r&&r.ok&&n.t==='lvl'&&mapNodeZone(n)===r.z){if(!r.done.includes(n.id))r.done.push(n.id);
    if(MAP.h.nodes.filter(x=>x.t==='lvl'&&mapNodeZone(x)===r.z).every(x=>r.done.includes(x.id))){achUnlock('nemuritor');MAPS.run=null;}}
  mapSave();
}
function mapLifeLost(){MAPS.lives=Math.max(0,G.lives);if(MAPS.run)MAPS.run.ok=false;if(G.lives<=0)mapGameOver();else mapSave();}
// Fără vieți: la ultimul checkpoint, cu 3 vieți; ce e după el se joacă din nou
function mapGameOver(){
  const cp=MAP.byId.get(MAPS.cp)||mapStartNode(),st=mapStartNode(),before=new Set([st.id]),q=[st];
  if(cp!==st)while(q.length){const n=q.shift();for(const l of MAP.from.get(n.id))if(l.b!==cp&&!before.has(l.b.id)){before.add(l.b.id);q.push(l.b);}}
  for(const id of Object.keys(MAPS.done))if(!before.has(id)&&id!==cp.id)delete MAPS.done[id];
  Object.assign(MAPS,{at:cp.id,lives:3,coins:0,pw:null,stash:null,run:null});mapSave();
  G.mapNode=cp.id;G.mapOld=null;
}
// După ecranul JOC TERMINAT
function mapAfterGameOver(){G.lives=3;G.coins=0;G.score=0;G.carryBig=G.carryFire=G.carryIce=G.carryWind=false;G.stash=null;mapShow(null);}
const mapPxW=()=>MAP.h.w*TS;
function mapCamX(fx){const mw=mapPxW();return mw<=W?Math.round((mw-W)/2):clamp(Math.round(fx-W/2),0,mw-W);}
// Unde se uită camera: curcanul sau ce se deschide acum
function mapFocus(){const m=G.map,f=m.fx[0];
  if(f&&f.k==='lock')return f.lock.x*TS+8;
  if(f&&f.k==='road'){const i=Math.min(f.l.cells.length-1,Math.floor(f.s/TS));return f.l.cells[i][0]*TS+8;}
  return m.x+m.pan;}
function mapHeld(){
  if(keys.ArrowRight||keys.KeyD||touch.right)return [1,0];
  if(keys.ArrowLeft||keys.KeyA||touch.left)return [-1,0];
  if(keys.ArrowUp||keys.KeyW||pressed.TouchUp)return [0,-1];
  if(keys.ArrowDown||keys.KeyS||pressed.TouchDown)return [0,1];
  return null;}
// Drumul cel mai scurt până la un punct, pe drumuri deschise
function mapRoute(to){const m=G.map,prev=new Map([[m.at.id,null]]),q=[m.at];
  while(q.length){const n=q.shift();if(n===to)break;for(const l of MAP.from.get(n.id))if(m.open.has(l)&&!prev.has(l.b.id)){prev.set(l.b.id,l);q.push(l.b);}}
  if(!prev.has(to.id))return null;const r=[];for(let id=to.id;prev.get(id);id=prev.get(id).a.id)r.unshift(prev.get(id));return r;}
function mapWalk(l){const m=G.map;m.walk={l,s:0,len:(l.cells.length-1)*TS};m.pan=0;if(l.dir[0])m.face=l.dir[0];}
function mapArrive(n){const m=G.map;m.at=n;m.walk=null;m.x=n.x*TS+8;m.y=n.y*TS+8;
  MAPS.at=n.id;
  if(n.t==='cp'&&!MAPS.done[n.id]){const old=mapOpenKeys();MAPS.cp=n.id;MAPS.done[n.id]='n';sfx.cp();mapCalc();mapReveal(old);
    if(m.fx.length){m.route=[];mapPaint();}}   // checkpoint: drumul mai departe se deschide
  mapSave();
  if(m.route.length)mapWalk(m.route.shift());}
// Animațiile: lacătul care se deschide, drumul care crește
function mapFxStep(){const m=G.map,f=m.fx[0];
  if(f.k==='road'){f.s+=MAP_GROW;if(f.s%32<MAP_GROW)sfx.tick();
    if(f.s>=(f.l.cells.length-1)*TS){m.hide.delete(mapKey(f.l));m.fx.shift();mapPaint();}
    return;}
  f.t++;if(f.t===24)sfx.gold();
  if(f.t>=60){m.fx.shift();MAPS.open[lockKey(f.lock)]=1;mapSave();
    const old=mapOpenKeys(),rest=m.fx.splice(0);mapCalc();mapReveal(old);
    for(const k of mapLocksReady())if(!rest.some(r=>r.lock===k))m.fx.push({k:'lock',lock:k,t:0});
    m.fx.push(...rest);mapPaint();}
}
function updateMap(){
  const m=G.map;G.stateT++;if(m.shake&&--m.shake.t<=0)m.shake=null;
  if(m.fx.length)mapFxStep();
  else if(pressed.Escape||pressed.KeyP){G.state='title';openMenu('joaca');return;}
  else if(m.walk){const w=m.walk;w.s=Math.min(w.len,w.s+MAP_SPD);m.dist+=MAP_SPD;
    const i=Math.min(w.l.cells.length-2,Math.floor(w.s/TS)),f=w.s/TS-i,[x0,y0]=w.l.cells[i],[x1,y1]=w.l.cells[i+1];
    m.x=(x0+(x1-x0)*f)*TS+8;m.y=(y0+(y1-y0)*f)*TS+8;if(x1!==x0)m.face=x1>x0?1:-1;
    if(w.s>=w.len)mapArrive(w.l.b);}
  else if((pressed.Enter||pressed.Space||pressed.TouchJump)&&mapLvlNode(m.at)){mapEnter(m.at);return;}
  else{const d=mapHeld();
    if(d){const l=MAP.from.get(m.at.id).find(l=>l.dir[0]===d[0]&&l.dir[1]===d[1]);
      if(l&&m.open.has(l))mapWalk(l);
      else if(l&&l.lock&&!l.secret&&!MAPS.open[lockKey(l.lock)]&&!m.shake){m.shake={lock:l.lock,t:16};sfx.bump();}}}   // lacăt: tremură
  // Camera: lin, după curcan sau după animație
  const t=mapCamX(mapFocus());m.cx+=(t-m.cx)*0.15;if(Math.abs(t-m.cx)<0.5)m.cx=t;
}
// Mouse și atingere: clic pe un punct te duce acolo, clic pe cartonaș intri
function mapPtr(e){const r=cv.getBoundingClientRect();return [((e.clientX-r.left)/r.width*cv.width-OXV)/KV,((e.clientY-r.top)/r.height*cv.height-OYV)/KV];}
function mapHit(x,y){const m=G.map;
  if(y<15&&x>W-80)return {k:'menu'};
  const c=m.card;if(c&&x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h)return {k:'card'};
  const mx=x+Math.round(m.cx);
  for(const n of MAP.h.nodes)if(m.reach.has(n.id)&&Math.abs(mx-(n.x*TS+8))<=9&&Math.abs(y-(n.y*TS+8))<=9)return {k:'node',n};
  return null;}
cv.addEventListener('pointerdown',e=>{if(G.state!=='map'||!G.map||G.map.fx.length)return;const m=G.map,h=mapHit(...mapPtr(e));if(!h)return;
  if(h.k==='menu'){G.state='title';openMenu('joaca');return;}
  if(h.k==='card'){if(!m.walk&&mapLvlNode(m.at))mapEnter(m.at);return;}
  if(m.walk)return;
  if(h.n===m.at){if(mapLvlNode(m.at))mapEnter(m.at);return;}
  const r=mapRoute(h.n);if(r&&r.length){m.route=r;mapWalk(m.route.shift());}});
cv.addEventListener('pointermove',e=>{if(G.state!=='map'||!G.map)return;const h=mapHit(...mapPtr(e));cv.style.cursor=h?'pointer':'';});
// Rotița: te uiți pe hartă
cv.addEventListener('wheel',e=>{if(G.state!=='map'||!G.map)return;e.preventDefault();const m=G.map,b=m.x-W/2;
  m.pan=clamp(m.pan+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*0.6,-b,mapPxW()-W-b);},{passive:false});
