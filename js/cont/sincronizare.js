'use strict';
// ===== CONTUL: progresul din browser, oglindit în Firebase =====
// localStorage rămâne copia de lucru; aici doar urcă și coboară
const SYNC_KEYS=['curcan_pene','curcan_custi','curcan_ach','curcan_mos','curcan_legenda','curcan_hi','curcan_niveluri','curcan_povesti','curcan_avatar','curcan_harta'];
const SYNC_PROG={curcan_pene:'pene',curcan_custi:'custi',curcan_ach:'ach',curcan_mos:'mos',curcan_legenda:'legenda',curcan_hi:'hi',curcan_avatar:'avatar',curcan_harta:'harta'};
const SYNC_LISTS={curcan_niveluri:'niveluri',curcan_povesti:'povesti'};   // câte un document pe nivel
const GUEST_KEY='curcan_oaspete',RELOAD_KEY='curcan_cont_rel',PEND_KEY='curcan_cont_pend',SYNC_T=3000,SYNC_RETRY=15000;
const FB_URL='https://www.gstatic.com/firebasejs/10.12.2/';
// full: jocul; push: editorul (doar urcă); off: jocul din editor
const CLOUD_MODE=/[?&](edit|hartaed)\b/.test(location.search)?'off':/(editor|harta)\.html$/.test(location.pathname)?'push':'full';
// state: off (nelogat) | busy (se salvează) | idle (salvat) | offline
const CLOUD={on:!!FIREBASE_CFG&&CLOUD_MODE!=='off',ready:false,user:null,name:'',email:'',state:'off',dirty:new Set(),timer:0,
  auth:null,db:null,quiet:false,loading:false,registering:false,subs:[]};
const cloudNotify=()=>CLOUD.subs.forEach(f=>f());
const userDoc=()=>CLOUD.db.collection('users').doc(CLOUD.user.uid);
// Ce scrie jocul în cheile de progres: urcă după câteva secunde de liniște
{const set=Storage.prototype.setItem,rm=Storage.prototype.removeItem;
  Storage.prototype.setItem=function(k,v){set.call(this,k,v);if(this===localStorage&&SYNC_KEYS.includes(k))cloudDirty(k);};
  Storage.prototype.removeItem=function(k){rm.call(this,k);if(this===localStorage&&SYNC_KEYS.includes(k))cloudDirty(k);};}
// Logat = progresul fără cont e deoparte
const acctMode=()=>localStorage.getItem(GUEST_KEY)!=null;
// Ce s-a scris și n-a urcat încă (ține și peste reîncărcări)
function pendGet(){try{const a=JSON.parse(localStorage.getItem(PEND_KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function pendSet(a){try{if(a.length)localStorage.setItem(PEND_KEY,JSON.stringify(a));else localStorage.removeItem(PEND_KEY);}catch(e){}}
function cloudDirty(k){
  if(CLOUD.quiet||!CLOUD.on||!acctMode())return;
  const p=pendGet();if(!p.includes(k)){p.push(k);pendSet(p);}
  if(CLOUD.loading||!CLOUD.user)return;   // urcă după ce se încarcă contul
  CLOUD.dirty.add(k);CLOUD.state='busy';clearTimeout(CLOUD.timer);CLOUD.timer=setTimeout(cloudPush,SYNC_T);cloudNotify();
}
// Același conținut, oricare ar fi ordinea cheilor
function canon(s){if(s==null)return '';try{const o=JSON.parse(s),f=v=>Array.isArray(v)?v.map(f):v&&typeof v==='object'?Object.keys(v).sort().reduce((r,k)=>(r[k]=f(v[k]),r),{}):v;return JSON.stringify(f(o));}catch(e){return String(s);}}
// SDK-ul Firebase, în fundal: jocul nu-l așteaptă
function fbLoad(){
  if(!CLOUD.on)return;const files=['firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js'];let n=0;
  const next=()=>{if(n>=files.length){fbInit();return;}const s=document.createElement('script');s.src=FB_URL+files[n++];s.onload=next;s.onerror=()=>{CLOUD.state='offline';cloudNotify();};document.head.appendChild(s);};
  next();
}
function fbInit(){
  try{firebase.initializeApp(FIREBASE_CFG);CLOUD.auth=firebase.auth();CLOUD.auth.languageCode='ro';CLOUD.db=firebase.firestore();}
  catch(e){CLOUD.state='offline';cloudNotify();return;}
  CLOUD.ready=true;CLOUD.auth.onAuthStateChanged(u=>{if(!CLOUD.registering)cloudUser(u);});cloudNotify();
}
// Logat (la pornire sau acum): progresul contului ia locul celui din browser
async function cloudUser(u){
  CLOUD.user=u;CLOUD.authed=true;CLOUD.email=u?u.email||'':'';
  if(!u){CLOUD.name='';CLOUD.state='off';cloudNotify();return;}
  CLOUD.state='busy';CLOUD.loading=true;cloudNotify();
  try{
    const snap=await userDoc().get(),d=snap.exists?snap.data():{};CLOUD.name=d.name||'';
    if(CLOUD_MODE==='full'){
      const vals=await cloudRead(d);
      if(!acctMode()){guestStash();pendSet([]);}   // logare acum: în browser era progresul fără cont
      const changed=cloudWriteLocal(vals,pendGet());CLOUD.loading=false;   // ce n-a urcat încă rămâne
      if(changed&&!sessionStorage.getItem(RELOAD_KEY)){sessionStorage.setItem(RELOAD_KEY,'1');location.reload();return;}   // o singură dată
      sessionStorage.removeItem(RELOAD_KEY);}
    CLOUD.loading=false;CLOUD.state='idle';
  }catch(e){CLOUD.loading=false;CLOUD.state='offline';}
  cloudPend();cloudNotify();
}
// Din cont: {cheie: text sau null}
async function cloudRead(d){
  const out={},p=d.progress||{};
  for(const k in SYNC_PROG){const v=p[SYNC_PROG[k]];out[k]=v===undefined||v===null?null:JSON.stringify(v);}
  for(const k in SYNC_LISTS){const s=await userDoc().collection(SYNC_LISTS[k]).get();
    out[k]=s.empty?null:JSON.stringify(s.docs.map(x=>x.data()).sort((a,b)=>a.i-b.i).map(x=>JSON.parse(x.data)));}
  return out;
}
function cloudWriteLocal(vals,keep=[]){
  let changed=false;CLOUD.quiet=true;
  try{for(const k of SYNC_KEYS){if(keep.includes(k))continue;const v=vals[k];if(canon(localStorage.getItem(k))===canon(v))continue;changed=true;
    if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v);}}
  finally{CLOUD.quiet=false;}
  return changed;
}
// Ce a rămas neurcat (fără internet, înainte de logare): urcă acum
function cloudPend(){
  if(!CLOUD.user||!acctMode())return;const p=pendGet();if(!p.length)return;
  const t=CLOUD.state==='offline'?SYNC_RETRY:SYNC_T;p.forEach(k=>CLOUD.dirty.add(k));CLOUD.state='busy';clearTimeout(CLOUD.timer);CLOUD.timer=setTimeout(cloudPush,t);
}
// Urcă cheile schimbate
async function cloudPush(){
  if(!CLOUD.user||!CLOUD.db||!CLOUD.dirty.size)return;
  const keys=[...CLOUD.dirty];CLOUD.dirty.clear();clearTimeout(CLOUD.timer);CLOUD.state='busy';cloudNotify();
  try{
    const FV=firebase.firestore.FieldValue,prog={};let any=false;
    for(const k of keys){
      if(SYNC_LISTS[k]){await pushList(k);continue;}
      const v=localStorage.getItem(k);let o=null;try{o=v==null?null:JSON.parse(v);}catch(e){}
      prog[SYNC_PROG[k]]=o===null?FV.delete():o;any=true;}
    if(any)await userDoc().set({progress:prog,updated:FV.serverTimestamp()},{merge:true});
    pendSet(pendGet().filter(k=>!keys.includes(k)||CLOUD.dirty.has(k)));   // urcate
    CLOUD.state=CLOUD.dirty.size?'busy':'idle';
  }catch(e){keys.forEach(k=>CLOUD.dirty.add(k));CLOUD.state='offline';CLOUD.timer=setTimeout(cloudPush,SYNC_RETRY);}   // reîncearcă
  cloudNotify();
}
// Nivelurile / poveștile: contul are exact ce e în browser (și ce ai șters dispare)
async function pushList(k){
  const col=userDoc().collection(SYNC_LISTS[k]);let a=[];try{a=JSON.parse(localStorage.getItem(k)||'[]');}catch(e){}if(!Array.isArray(a))a=[];
  const snap=await col.get(),gone=new Set(snap.docs.map(d=>d.id)),b=CLOUD.db.batch();
  a.forEach((it,i)=>{if(!it||!it.id)return;const id=String(it.id);gone.delete(id);b.set(col.doc(id),{i,data:JSON.stringify(it),date:it.date||0});});
  gone.forEach(id=>b.delete(col.doc(id)));await b.commit();
}
// Progresul jucat fără cont: deoparte cât ești logat, înapoi când ieși
function guestStash(){
  if(localStorage.getItem(GUEST_KEY)!=null)return;const o={};
  for(const k of SYNC_KEYS){const v=localStorage.getItem(k);if(v!=null)o[k]=v;}
  try{localStorage.setItem(GUEST_KEY,JSON.stringify(o));}catch(e){}
}
function guestRestore(){
  let o={};try{o=JSON.parse(localStorage.getItem(GUEST_KEY)||'{}')||{};}catch(e){}
  CLOUD.quiet=true;
  try{for(const k of SYNC_KEYS){if(o[k]!=null)localStorage.setItem(k,o[k]);else localStorage.removeItem(k);}localStorage.removeItem(GUEST_KEY);pendSet([]);}
  finally{CLOUD.quiet=false;}
}
// Ieși din cont: întâi salvează ce mai era, apoi revine progresul fără cont
async function cloudLogout(){
  try{await cloudPush();}catch(e){}
  CLOUD.registering=true;   // nu mai încărca nimic
  try{await CLOUD.auth.signOut();}catch(e){}
  guestRestore();sessionStorage.removeItem(RELOAD_KEY);location.reload();
}
// Înainte să închizi pagina: ce a rămas de urcat
addEventListener('pagehide',()=>{if(CLOUD.dirty.size)cloudPush();});
fbLoad();
