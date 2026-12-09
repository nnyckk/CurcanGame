'use strict';
// ===== MULTIPLAYER: rețeaua (Firebase Realtime Database) =====
// rooms/{COD}: host, created, meta {state (lobby|count|done), level, start}; players, pos, fin, ev
const MP_MAX=4,MP_SEND=6,MP_OLD=7200000,MP_ABC='ABCDEFGHJKLMNPRSTUVWXYZ';   // fără I, O, Q
const MP_COLS=['#ff5a5a','#4aa8ff','#5adc5a','#ffd23f'];   // roșu, albastru, verde, galben
const MP={ready:false,loading:null,db:null,off:0,code:'',ref:null,host:'',hostDc:false,state:'',level:'ferma',start:0,players:{},fin:{},msg:'',busy:false,offs:[],res:[]};
const mpNow=()=>Date.now()+MP.off;   // ora serverului
const mpMe=()=>CLOUD.user?CLOUD.user.uid:'';
const mpIsHost=()=>!!MP.code&&MP.host===mpMe();
const mpCount=()=>Object.keys(MP.players).length;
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
    const r=await ref.transaction(cur=>{if(cur&&now-(cur.created||0)<MP_OLD)return;return {host:me,created:now,meta:{state:'lobby',level:'ferma',start:0},players:{[me]:{name,col:0,av:avMe()}}};},undefined,false);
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
    await ref.child('players/'+me).set({name:mpName(),col:[0,1,2,3].find(c=>!used.includes(c)),av:avMe()});
  }
  mpEnter(code);
}
// În cameră: ascultă tot ce se schimbă
function mpEnter(code){
  mpOff();const me=mpMe(),ref=MP.db.ref('rooms/'+code);
  Object.assign(MP,{code,ref,host:'',hostDc:false,state:'lobby',players:{},fin:{},msg:''});
  const on=(path,ev,fn)=>{const r=ref.child(path);r.on(ev,fn);MP.offs.push(()=>r.off(ev,fn));};
  on('host','value',s=>{const h=s.val();if(!h){mpGone('CAMERA S-A ÎNCHIS');return;}MP.host=h;
    if(h===me&&!MP.hostDc){MP.hostDc=true;ref.onDisconnect().remove();}});   // gazda pleacă: camera dispare
  on('meta','value',s=>{const v=s.val();if(!v||!MP.code)return;MP.level=v.level||'ferma';MP.start=v.start||0;   // toate odată: starea, nivelul, ora
    const old=MP.state;MP.state=v.state;mpState(v.state,old);});
  on('players','value',s=>{MP.players=s.val()||{};for(const u in MP.players)avSets(MP.players[u].av);   // desenele, gata dinainte de cursă
    if(MP.code&&!MP.players[me])mpGone('CAMERA S-A ÎNCHIS');});
  on('fin','value',s=>{MP.fin=s.val()||{};});
  on('pos','child_added',s=>remSnap(s.key,s.val()));
  on('pos','child_changed',s=>remSnap(s.key,s.val()));
  on('pos','child_removed',s=>remDrop(s.key));
  on('ev','child_added',s=>mpEvent(s.val()));
  ref.child('players/'+me).onDisconnect().remove();ref.child('pos/'+me).onDisconnect().remove();
}
// Nu mai asculta (fără să șteargă nimic)
function mpOff(){
  MP.offs.forEach(f=>f());MP.offs=[];
  if(MP.ref){const me=mpMe();MP.ref.onDisconnect().cancel();MP.ref.child('players/'+me).onDisconnect().cancel();MP.ref.child('pos/'+me).onDisconnect().cancel();}
  MP.code='';MP.ref=null;MP.host='';MP.players={};MP.fin={};remClear();
}
// Ieși din cameră: gazda o închide de tot
function mpLeave(){
  const ref=MP.ref,me=mpMe(),host=mpIsHost();if(!ref)return;
  mpOff();
  if(host)ref.remove();else{ref.child('players/'+me).remove();ref.child('pos/'+me).remove();}
}
// Camera a dispărut (gazda a plecat)
function mpGone(msg){
  if(!MP.code)return;mpOff();
  if(G.race||G.state!=='title'){raceStop();G.state='title';stopSong();playSong('title');}
  openMenu('mp',0);MP.msg=msg;
}
function mpState(st,old){
  if(st==='count'&&old!=='count')raceBegin(MP.level,MP.start);
  else if(st==='done'&&old!=='done'){if(G.race)raceResults();}   // dacă nu l-a văzut deja singur
  else if(st==='lobby'&&old!=='lobby'){if(G.race){raceStop();G.state='title';stopSong();playSong('title');}openLobby();}
}
// Gazda
const mpSetLevel=id=>{if(mpIsHost())MP.ref.child('meta/level').set(id);};
const mpGo=()=>{if(mpIsHost())MP.ref.update({'meta/state':'count','meta/start':mpNow()+4000,fin:null,ev:null,pos:null});};
const mpEndRace=()=>{if(mpIsHost())MP.ref.child('meta/state').set('done');};
const mpToLobby=()=>{if(mpIsHost())MP.ref.child('meta/state').set('lobby');};
// Jucătorul
function mpSendPose(s){if(MP.ref)MP.ref.child('pos/'+mpMe()).set(s);}
function mpFinish(ms){if(MP.ref)MP.ref.child('fin/'+mpMe()).set(ms);}
function mpEmit(o){if(MP.ref)MP.ref.child('ev').push(Object.assign({from:mpMe(),t:mpNow()},o));}
// Ce trimit ceilalți: pene, rafale, sărit pe cap
function mpEvent(e){
  if(!e||!G.race||e.from===mpMe()||(e.to&&e.to!==mpMe()))return;
  if(e.t<G.race.start-1000||mpNow()-e.t>3000)return;   // vechi
  raceEvent(e);
}
