'use strict';
// ===== HARTA LUMII: legăturile și mersul =====
const MAP_SPD=1.5,MAP_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
let MAP=null;   // harta pregătită
// Proba: un progres de încercare, ca să se vadă toate felurile de puncte
const MAP_DEMO={done:{n1:'n',n2:'n',n3:'s'},at:'n3',lockShut:true};
const mapDef=id=>LEVELS.find(d=>d.id===id)||null;
const MAP_NAMES={iarna:'IARNA',bonus:'CAFENEAUA'};
const mapName=id=>MAP_NAMES[id]||(typeof RACE_NAMES!=='undefined'&&RACE_NAMES[id])||String(id).toUpperCase();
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
// Startul și checkpointurile sunt trecute din oficiu
const mapPassed=(n,p)=>n.t==='start'||n.t==='cp'||!!p.done[n.id];
const mapLockOpen=(k,p)=>!p.lockShut&&(!!(p.open||{})[k.x+','+k.y]||goldFound()>=k.n);
function mapLinkOpen(l,p){
  if(l.secret?p.done[l.a.id]!=='s'&&p.done[l.b.id]!=='s':!mapPassed(l.a,p)&&!mapPassed(l.b,p))return false;
  return !l.lock||mapLockOpen(l.lock,p);}
// Ce e deschis și unde poți ajunge, de la start
function mapCalc(){
  const m=G.map,p=m.p,open=new Set(MAP.links.filter(l=>mapLinkOpen(l,p))),reach=new Set();
  const s=MAP.h.nodes.find(n=>n.t==='start'),q=s?[s]:[];if(s)reach.add(s.id);
  while(q.length){const n=q.shift();for(const l of MAP.from.get(n.id))if(open.has(l)&&!reach.has(l.b.id)){reach.add(l.b.id);q.push(l.b);}}
  for(const l of [...open])if(!reach.has(l.a.id))open.delete(l);
  m.open=open;m.reach=reach;
}
function mapStart(){
  MAP=mapPrep(HARTA);const p=MAP_DEMO,n=MAP.byId.get(p.at)||MAP.h.nodes.find(n=>n.t==='start');
  G.state='map';G.stateT=0;G.map={p,at:n,walk:null,x:n.x*TS+8,y:n.y*TS+8,face:1,dist:0,pan:0,cx:0};
  mapCalc();mapPaint();G.map.cx=mapCamX();
  if(!seq.song)playSong('title');
}
const mapPxW=()=>MAP.h.w*TS;
function mapCamX(){const m=G.map,mw=mapPxW();
  return mw<=W?Math.round((mw-W)/2):clamp(Math.round(m.x-W/2+m.pan),0,mw-W);}
function mapHeld(){
  if(keys.ArrowRight||keys.KeyD||touch.right)return [1,0];
  if(keys.ArrowLeft||keys.KeyA||touch.left)return [-1,0];
  if(keys.ArrowUp||keys.KeyW||pressed.TouchUp)return [0,-1];
  if(keys.ArrowDown||keys.KeyS||pressed.TouchDown)return [0,1];
  return null;}
function updateMap(){
  const m=G.map;G.stateT++;
  if(pressed.Escape){G.state='title';openMenu('joaca');return;}
  if(m.walk){const w=m.walk;w.s=Math.min(w.len,w.s+MAP_SPD);m.dist+=MAP_SPD;
    const i=Math.min(w.l.cells.length-2,Math.floor(w.s/TS)),f=w.s/TS-i,[x0,y0]=w.l.cells[i],[x1,y1]=w.l.cells[i+1];
    m.x=(x0+(x1-x0)*f)*TS+8;m.y=(y0+(y1-y0)*f)*TS+8;if(x1!==x0)m.face=x1>x0?1:-1;
    if(w.s>=w.len){m.at=w.l.b;m.walk=null;m.x=m.at.x*TS+8;m.y=m.at.y*TS+8;}}
  else{const d=mapHeld();
    if(d){const l=MAP.from.get(m.at.id).find(l=>l.dir[0]===d[0]&&l.dir[1]===d[1]);
      if(l&&m.open.has(l)){m.walk={l,s:0,len:(l.cells.length-1)*TS};m.pan=0;if(l.dir[0])m.face=l.dir[0];}}}
  // Camera: după curcan, lin
  const t=mapCamX();m.cx+=(t-m.cx)*0.15;if(Math.abs(t-m.cx)<0.5)m.cx=t;
}
// Rotița: te uiți pe hartă
cv.addEventListener('wheel',e=>{if(G.state!=='map')return;e.preventDefault();const m=G.map,b=m.x-W/2;
  m.pan=clamp(m.pan+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*0.6,-b,mapPxW()-W-b);},{passive:false});
