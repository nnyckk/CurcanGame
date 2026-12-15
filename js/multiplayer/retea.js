'use strict';
// ===== MULTIPLAYER: rețeaua (Firebase Realtime Database) =====
// rooms/{COD}: host, created, meta {state (lobby|count|done), level, start}; players, pos, fin, ev
const MP_MAX=4,MP_SEND=3,MP_OLD=7200000,MP_ABC='ABCDEFGHJKLMNPRSTUVWXYZ';   // fără I, O, Q
const MP_COLS=['#ff5a5a','#4aa8ff','#5adc5a','#ffd23f','#b77dff','#ff9a3c'];   // roșu, albastru, verde, galben, mov, portocaliu
const MP_COL_ORD=[0,5,3,2,1,4];   // în paletă: ca în curcubeu
const MP={ready:false,loading:null,db:null,off:0,code:'',ref:null,host:'',hostDc:false,state:'',level:'ferma',start:0,players:{},fin:{},stats:{},msg:'',busy:false,offs:[],res:[],ping:0,pings:[],pinging:false,pick:false,seen:false,copied:-999,sayT:0,sayN:0,slow:-999,inv:'',notes:[],conn:null,lostT:0,cl:null,tabEmpty:false,myLast:'',lastOff:'ferma'};
const mpNow=()=>Date.now()+MP.off;   // ora serverului
const mpMe=()=>CLOUD.user?CLOUD.user.uid:'';
const mpIsHost=()=>!!MP.code&&MP.host===mpMe();
const mpCount=()=>Object.keys(MP.players).length;
const mpAllReady=()=>mpCount()>=2&&Object.keys(MP.players).every(u=>u===MP.host||MP.players[u].rdy);   // gazda: pornirea e semnul ei
// SDK-ul bazei de date: doar când intri în multiplayer
function mpLoad(){
  if(MP.ready)return Promise.resolve();
  if(!CLOUD.ready||!FIREBASE_CFG||!FIREBASE_CFG.databaseURL)return Promise.reject({code:'mp-off'});
  if(MP.loading)return MP.loading;
  return MP.loading=new Promise((ok,no)=>{
    const s=document.createElement('script');s.src=FB_URL+'firebase-database-compat.js';
    s.onload=()=>{try{MP.db=firebase.database();MP.db.ref('.info/serverTimeOffset').on('value',v=>{MP.off=v.val()||0;});MP.ready=true;ok();}catch(e){MP.loading=null;no({code:'mp-off'});}};
    s.onerror=()=>{MP.loading=null;no({code:'auth/network-request-failed'});};
    document.head.appendChild(s);
  });
}
function mpCode(){let c='';for(let i=0;i<4;i++)c+=MP_ABC[Math.random()*MP_ABC.length|0];return c;}
const mpName=()=>CLOUD.name||'JUCĂTOR';
// Camera nouă: un cod liber (sau unul vechi de peste 2 ore)
async function mpCreate(){
  await mpLoad();const me=mpMe(),name=mpName();
  for(let n=0;n<10;n++){
    const code=mpCode(),ref=MP.db.ref('rooms/'+code),now=mpNow();
    const r=await ref.transaction(cur=>{if(cur&&now-(cur.created||0)<MP_OLD)return;return {host:me,created:now,meta:{state:'lobby',level:'ferma',start:0},players:{[me]:{name,col:0,av:avMe(),t:now}}};},undefined,false);
    if(r.committed){mpEnter(code);return;}
  }
  throw {code:'mp-busy'};
}
async function mpJoin(code){
  await mpLoad();const me=mpMe(),ref=MP.db.ref('rooms/'+code),r=(await ref.get()).val();
  if(!r||!r.host||mpNow()-(r.created||0)>=MP_OLD)throw {code:'mp-none'};
  const pl=r.players||{};
  if(!pl[me]){
    if(!r.meta||r.meta.state!=='lobby')throw {code:'mp-started'};
    if(Object.keys(pl).length>=MP_MAX)throw {code:'mp-full'};
    const used=Object.values(pl).map(p=>p.col);
    await ref.child('players/'+me).set({name:mpName(),col:MP_COLS.findIndex((_,c)=>!used.includes(c)),av:avMe(),t:mpNow()});
  }
  mpEnter(code);
}
// În cameră: ascultă tot ce se schimbă
function mpEnter(code){
  mpOff();const me=mpMe(),ref=MP.db.ref('rooms/'+code);
  Object.assign(MP,{code,ref,host:'',hostDc:false,state:'lobby',players:{},fin:{},stats:{},msg:'',ping:0,pings:[],pick:false,seen:false,sayT:0,sayN:0,notes:[],log:[],logK:{},chatUp:0,conn:null,lostIn:false,cl:null,tabEmpty:false});
  const on=(path,ev,fn)=>{const r=ref.child(path);r.on(ev,fn);MP.offs.push(()=>r.off(ev,fn));};
  on('host','value',s=>{const h=s.val();
    if(!h){if(MP.code&&MP.players[me])ref.child('host').transaction(c=>c?undefined:me);return;}   // gazda a plecat: primul care prinde devine gazdă
    if(MP.host&&h!==MP.host)mpNote(h===me?'TU EȘTI GAZDA ACUM':mpWho(h)+' E GAZDA ACUM','#9fe8ff');   // gazda nouă
    MP.host=h;
    if(h===me&&!MP.hostDc){MP.hostDc=true;ref.child('host').onDisconnect().remove();}
    if(h===me&&G.race)worldBecomeHost();});   // preiei mobii din ultima stare
  on('meta','value',s=>{const v=s.val();if(!v||!MP.code)return;MP.level=v.level||'ferma';if(!MP.level.startsWith('c:'))MP.lastOff=MP.level;MP.start=v.start||0;   // toate odată: starea, nivelul, ora
    const old=MP.state;MP.state=v.state;mpState(v.state,old);});
  on('players','value',s=>{const prev=MP.players;MP.players=s.val()||{};mpLobbySfx(prev,MP.players);for(const u in MP.players)avSets(MP.players[u].av);   // desenele, gata dinainte de cursă
    const mine=MP.players[me];   // doi au intrat deodată cu aceeași culoare: cel cu codul mai mare își ia alta
    if(mine&&Object.keys(MP.players).some(u=>u<me&&MP.players[u].col===mine.col)){const used=Object.values(MP.players).map(p=>p.col),c=MP_COLS.findIndex((_,c)=>!used.includes(c));if(c>=0)ref.child('players/'+me+'/col').set(c);}
    if(MP.code&&!MP.players[me])mpGone(Date.now()-MP.lostT<120000?'AI PIERDUT CONEXIUNEA':'CAMERA S-A ÎNCHIS');});
  on('fin','value',s=>{MP.fin=s.val()||{};});
  on('cl','value',s=>{const v=s.val();MP.cl=null;if(!v||typeof v.d!=='string'||v.d.length>300000)return;   // nivelul din editor al gazdei
    try{const L=edNorm(edUnpack(JSON.parse(v.d)));if(L)MP.cl={id:String(v.id),n:String(v.n||'NIVEL').toUpperCase().slice(0,24),L};}catch(e){}});
  on('pos','child_added',s=>remSnap(s.key,s.val()));
  on('pos','child_changed',s=>remSnap(s.key,s.val()));
  on('pos','child_removed',s=>remDrop(s.key));
  on('ev','child_added',s=>mpEvent(s.val()));
  // Lumea comună: mobii, întâmplările, ce a luat fiecare, statisticile
  on('w/m','child_added',s=>worldMobSnap(s.val()));on('w/m','child_changed',s=>worldMobSnap(s.val()));
  on('w/e','child_added',s=>worldEvent(s.val()));
  on('w/c','child_added',s=>worldCoinTaken(s.key,s.val()));
  on('w/i','child_added',s=>worldItemTaken(s.key,s.val()));
  on('w/s','value',s=>{MP.stats=s.val()||{};});
  // Conexiunea ta: s-a pierdut / a revenit
  const ci=MP.db.ref('.info/connected'),cf=s=>{const v=!!s.val();if(MP.conn&&!v){MP.lostT=Date.now();MP.lostIn=true;mpNote('CONEXIUNEA S-A PIERDUT','#ff6a72');}
    else if(v&&MP.lostIn){MP.lostIn=false;mpNote('CONECTAT DIN NOU','#7fff7f');}MP.conn=v;};
  ci.on('value',cf);MP.offs.push(()=>ci.off('value',cf));
  ref.child('players/'+me).onDisconnect().remove();ref.child('pos/'+me).onDisconnect().remove();
  const iv=setInterval(mpPing,1500);MP.offs.push(()=>clearInterval(iv));
}
// Ping-ul: cât face o scriere până la server și înapoi (doar în cameră, înainte de cursă)
function mpPing(){
  if(!MP.ref||MP.state!=='lobby'||MP.pinging)return;const t=performance.now();MP.pinging=true;
  MP.ref.child('players/'+mpMe()).transaction(c=>{if(!c)return;if(MP.ping)c.ms=MP.ping;return c;},undefined,false)   // camera nu mai e: nu o reface
    .then(r=>{if(!r.committed)return;const P=MP.pings;P.push(performance.now()-t);if(P.length>5)P.shift();
      const s=P.slice().sort((a,b)=>a-b);MP.ping=Math.max(1,Math.round(s[s.length>>1]));})
    .catch(()=>{}).finally(()=>{MP.pinging=false;});
}
// Nu mai asculta (fără să șteargă nimic)
function mpOff(){
  MP.offs.forEach(f=>f());MP.offs=[];
  if(MP.ref){const me=mpMe();MP.ref.onDisconnect().cancel();MP.ref.child('host').onDisconnect().cancel();MP.ref.child('players/'+me).onDisconnect().cancel();MP.ref.child('pos/'+me).onDisconnect().cancel();}
  MP.code='';MP.ref=null;MP.host='';MP.players={};MP.fin={};MP.stats={};remClear();
}
// Ieși din cameră: gazda o închide de tot
function mpLeave(){
  const ref=MP.ref,me=mpMe(),host=mpIsHost(),alone=mpCount()<=1;if(!ref)return;
  mpOff();
  if(alone){ref.remove();return;}   // ultimul: camera dispare
  const go=()=>{ref.child('players/'+me).remove();ref.child('pos/'+me).remove();if(host)ref.child('host').remove();};   // gazda pleacă: preia altul
  ref.child('players/'+me+'/bye').set(1).then(go,go);   // întâi „a ieșit”, ca ceilalți să nu creadă că s-a deconectat
}
// Camera a dispărut (gazda a plecat)
function mpGone(msg){
  if(!MP.code)return;mpOff();
  if(G.race||G.state!=='title'){raceStop();G.state='title';stopSong();playSong('title');}
  openMenu('mp',0);MP.msg=msg;
}
function mpState(st,old){
  if(st==='count'&&old!=='count'){mpMine(c=>{delete c.rdy;});raceBegin(MP.level,MP.start);}   // după cursă: toți negata
  else if(st==='done'&&old!=='done'){if(G.race)raceResults();}   // dacă nu l-a văzut deja singur
  else if(st==='lobby'&&old!=='lobby'){if(G.race){raceStop();G.state='title';stopSong();playSong('title');}openLobby();}
}
// Gazda
const mpSetLevel=id=>{if(mpIsHost())MP.ref.child('meta/level').set(id);};
const mpGo=()=>{if(mpIsHost()&&mpAllReady())MP.ref.update({'meta/state':'count','meta/start':mpNow()+4000,fin:null,ev:null,pos:null,w:null});};
const mpEndRace=()=>{if(mpIsHost())MP.ref.child('meta/state').set('done');};
const mpToLobby=()=>{if(mpIsHost())MP.ref.child('meta/state').set('lobby');};
// Jucătorul
// Doar în nodul tău, cât încă ești în cameră
function mpMine(fn){if(MP.ref)MP.ref.child('players/'+mpMe()).transaction(c=>{if(!c)return;fn(c);return c;},undefined,false).catch(()=>{});}
const mpReady=()=>mpMine(c=>{if(c.rdy)delete c.rdy;else c.rdy=true;});
const mpMsgs=p=>(p&&p.m?Object.values(p.m):[]).filter(o=>o&&typeof o.s==='string'&&typeof o.t==='number');
const mpLastT=p=>mpMsgs(p).reduce((a,o)=>Math.max(a,o.t),0);
// Anunțurile: în chat (cameră) și sus pe ecran (cursă)
const mpWho=u=>String((MP.players[u]||{}).name||'CINEVA').toUpperCase();
function mpNote(s,col){MP.notes.push({s,col,t:mpNow()});if(MP.notes.length>12)MP.notes.shift();}
// În cameră: cine intră, cine iese, cine e gata, mesaje
function mpLobbySfx(prev,nw){
  const me=mpMe(),first=!MP.seen;MP.seen=true;if(first)return;
  for(const u in nw)if(u!==me&&!prev[u])mpNote(String(nw[u].name||'CINEVA').toUpperCase()+' A INTRAT','#7fff7f');
  for(const u in prev)if(u!==me&&!nw[u]){const n=String(prev[u].name||'CINEVA').toUpperCase();   // a ieșit singur sau i-a căzut netul
    mpNote(prev[u].bye?n+(G.race?' A IEȘIT DIN CURSĂ':' A IEȘIT'):n+' S-A DECONECTAT',prev[u].bye?'#ffd23f':'#ff6a72');}
  if(MP.state!=='lobby'||G.race)return;
  const ids=Object.keys(nw);
  if(ids.some(u=>!prev[u]))sfx.bell();
  else if(Object.keys(prev).some(u=>!nw[u]))sfx.bump();
  else if(ids.some(u=>u!==me&&mpLastT(nw[u])>mpLastT(prev[u])))sfx.plip();
  else if(ids.some(u=>u!==me&&nw[u].rdy&&!prev[u].rdy))sfx.blip();
}
function mpSendPose(s){if(MP.ref)MP.ref.child('pos/'+mpMe()).set(s);}
function mpFinish(ms){if(MP.ref)MP.ref.child('fin/'+mpMe()).set(ms);}
function mpEmit(o){if(MP.ref)MP.ref.child('ev').push(Object.assign({from:mpMe(),t:mpNow()},o));}
// Ce trimit ceilalți: pene, rafale, sărit pe cap
function mpEvent(e){
  if(!e||!G.race||e.from===mpMe()||(e.to&&e.to!==mpMe()))return;
  if(e.t<G.race.start-1000||mpNow()-e.t>3000)return;   // vechi
  raceEvent(e);
}
