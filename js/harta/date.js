'use strict';
// ===== HARTA LUMII: datele =====
const MAP_ROWS=16,MAP_MIN_W=20,MAP_MAX_W=150,MAP_DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const MAP_NODE_T=['start','lvl','bonus','secret','cp'];
// Clădirile: lățimea și înălțimea, în pătrățele
const MAP_BLD={barn:[2,2],mill:[2,2],field:[3,2],house:[2,2],cabin:[2,2],snowman:[1,1],zigg:[3,2]};
// Terenul pictat: iarbă, zăpadă, nisip, apă, gheață ('.': al lumii)
const MAP_TER='gznwi';
// Harta de pornire, cu nivelurile de acum
const HARTA_START=(()=>{const w=112,g=Array.from({length:MAP_ROWS},()=>Array(w).fill('.'));
  // Drum drept, din colț în colț
  const seg=(c,...p)=>{for(let i=1;i<p.length;i++){let [x,y]=p[i-1];const [x2,y2]=p[i];
    for(;;){g[y][x]=c;if(x===x2&&y===y2)break;x+=Math.sign(x2-x);y+=Math.sign(y2-y);}}};
  seg('#',[2,6],[5,6],[5,3],[12,3],[12,7],[17,7],[17,4],[25,4],[25,8],[30,8],[30,3],[44,3],[44,7],[49,7],[49,3],[56,3],[56,8],[63,8],[63,4],[76,4],[76,8],[84,8]);
  seg('#',[30,8],[34,8],[34,11]);   // spre cafeneaua de la fermă
  seg('#',[63,8],[67,8]);   // spre cafeneaua din nămeți
  seg('s',[49,8],[49,12],[58,12]);   // drumul secret, din 2-2
  seg('#',[58,12],[70,12],[70,4]);   // scurtătura: de la nivelul secret la steag
  // Râul, iazul, lacul înghețat, oaza
  const t=Array.from({length:MAP_ROWS},()=>Array(w).fill('.')),box=(c,x,y,bw,bh)=>{for(let j=y;j<y+bh;j++)for(let i=x;i<x+bw;i++)t[j][i]=c;};
  box('w',19,0,1,8);box('w',20,7,1,9);box('w',4,8,4,2);box('i',39,9,4,2);box('i',78,11,5,2);box('w',100,8,3,1);
  return {v:1,w,zones:[37,92],grid:g.map(r=>r.join('')),ter:t.map(r=>r.join('')),
    nodes:[{id:'start',x:2,y:6,t:'start'},
      {id:'n1',x:5,y:6,t:'lvl',label:'1-1',lvl:'ferma'},
      {id:'n2',x:9,y:3,t:'lvl',label:'1-2',lvl:'noapte'},
      {id:'cp1',x:12,y:7,t:'cp'},
      {id:'n3',x:17,y:7,t:'lvl',label:'1-3',lvl:'dealuri'},
      {id:'n4',x:25,y:4,t:'lvl',label:'1-4',lvl:'pestera'},
      {id:'n5',x:30,y:8,t:'lvl',label:'1-5',lvl:'lac'},
      {id:'b1',x:34,y:11,t:'bonus',lvl:'bonus'},
      {id:'cp2',x:38,y:3,t:'cp'},
      {id:'n6',x:44,y:3,t:'lvl',label:'2-1',lvl:'iarna-1'},
      {id:'n7',x:49,y:7,t:'lvl',label:'2-2',lvl:'iarna-2'},
      {id:'s2',x:58,y:12,t:'secret',lvl:'iarna-secret'},
      {id:'n8',x:56,y:3,t:'lvl',label:'2-3',lvl:'iarna-3'},
      {id:'n9',x:63,y:8,t:'lvl',label:'2-4',lvl:'iarna-4'},
      {id:'b2',x:67,y:8,t:'bonus',lvl:'iarna-bonus'},
      {id:'cp3',x:70,y:4,t:'cp'},
      {id:'n10',x:76,y:4,t:'lvl',label:'2-5',lvl:'iarna-5'},
      {id:'n11',x:84,y:8,t:'lvl',label:'2-6',lvl:'iarna'}],
    locks:[{x:32,y:8,n:6},{x:65,y:8,n:18}]};
})();
let HARTA=HARTA_START;
// O hartă venită din editor sau dintr-un cod: curățată
function hmNorm(o){
  o=o&&typeof o==='object'?o:{};
  const w=Math.max(MAP_MIN_W,Math.min(MAP_MAX_W,(o.w|0)||60)),src=Array.isArray(o.grid)?o.grid:[];
  const grid=Array.from({length:MAP_ROWS},(_,y)=>{const r=String(src[y]||'');let s='';for(let x=0;x<w;x++){const c=r[x];s+=c==='#'||c==='s'||c==='x'?c:'.';}return s;});
  const zones=(Array.isArray(o.zones)?o.zones:[]).slice(0,2).map(v=>Math.max(1,Math.min(w,v|0)));
  while(zones.length<2)zones.push(w);zones.sort((a,b)=>a-b);
  const tsrc=Array.isArray(o.ter)?o.ter:[];
  const ter=Array.from({length:MAP_ROWS},(_,y)=>{const r=String(tsrc[y]||'');let s='';for(let x=0;x<w;x++){const c=r[x];s+=c&&MAP_TER.includes(c)?c:'.';}return s;});
  const paint=(c,x,y,bw,bh)=>{for(let j=Math.max(0,y);j<Math.min(MAP_ROWS,y+bh);j++)for(let i=Math.max(0,x);i<Math.min(w,x+bw);i++)ter[j]=ter[j].slice(0,i)+c+ter[j].slice(i+1);};
  // Iazurile vechi: apă pictată
  const OLD={pond:['w',0,0,4,2],ice:['i',0,0,4,2],oasis:['w',0,1,3,1]};
  for(const b of Array.isArray(o.objs)?o.objs:[])if(b&&OLD[b.k]){const [c,dx,dy,bw,bh]=OLD[b.k];paint(c,(b.x|0)+dx,(b.y|0)+dy,bw,bh);}
  const inB=(x,y)=>x>=0&&x<w&&y>=0&&y<MAP_ROWS,taken=new Set(),ids=new Set(),nodes=[];
  for(const n of Array.isArray(o.nodes)?o.nodes:[]){
    if(!n||!MAP_NODE_T.includes(n.t))continue;const x=n.x|0,y=n.y|0;
    if(!inB(x,y)||taken.has(x+','+y)||(n.t==='start'&&nodes.some(q=>q.t==='start')))continue;
    let id=String(n.id||'n').slice(0,24);while(ids.has(id))id+='b';
    taken.add(x+','+y);ids.add(id);const q={id,x,y,t:n.t};
    if(n.t==='lvl'&&n.label)q.label=String(n.label).toUpperCase().slice(0,5);
    if(n.t!=='start'&&n.t!=='cp'){if(typeof n.lvl==='string'&&n.lvl)q.lvl=n.lvl.slice(0,40);else if(typeof n.my==='string'&&n.my)q.my=n.my.slice(0,40);}
    nodes.push(q);}
  // Punctele stau pe drum obișnuit (pe apă: pe o insulă)
  for(const n of nodes){const r=grid[n.y];if(r[n.x]!=='#')grid[n.y]=r.slice(0,n.x)+'#'+r.slice(n.x+1);}
  const locks=[];
  for(const k of Array.isArray(o.locks)?o.locks:[]){if(!k)continue;const x=k.x|0,y=k.y|0;
    if(!inB(x,y)||taken.has(x+','+y))continue;taken.add(x+','+y);locks.push({x,y,n:Math.max(1,Math.min(99,(k.n|0)||1))});}
  const out={v:1,w,zones,grid,ter,nodes,locks};
  if(Array.isArray(o.objs))out.objs=o.objs.filter(b=>b&&MAP_BLD[b.k]).map(b=>({k:b.k,x:b.x|0,y:b.y|0}))
    .filter(b=>b.x>=0&&b.y>=0&&b.x+MAP_BLD[b.k][0]<=w&&b.y+MAP_BLD[b.k][1]<=MAP_ROWS);
  return out;
}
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
// Eticheta nivelului pe hartă (1-3)
const mapLabel=id=>{const n=HARTA.nodes.find(n=>n.lvl===id&&n.label);return n?n.label:null;};
