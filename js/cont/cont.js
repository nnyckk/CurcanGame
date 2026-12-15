'use strict';
// ===== CONTUL: logarea, contul nou, fereastra și insigna din meniu =====
const CONT_ERR={'auth/invalid-credential':'EMAIL SAU PAROLĂ GREȘITĂ','auth/wrong-password':'EMAIL SAU PAROLĂ GREȘITĂ','auth/user-not-found':'EMAIL SAU PAROLĂ GREȘITĂ',
  'auth/invalid-login-credentials':'EMAIL SAU PAROLĂ GREȘITĂ','auth/email-already-in-use':'EMAILUL ARE DEJA UN CONT','auth/weak-password':'PAROLA: CEL PUȚIN 6 CARACTERE',
  'auth/invalid-email':'EMAILUL NU E BUN','auth/missing-password':'SCRIE PAROLA','auth/too-many-requests':'PREA MULTE ÎNCERCĂRI. MAI AȘTEAPTĂ PUȚIN.',
  'auth/network-request-failed':'FĂRĂ INTERNET','name-taken':'NUMELE E DEJA LUAT','name-bad':'NUMELE: 3-12 LITERE SAU CIFRE','not-ready':'SE CONECTEAZĂ... ÎNCEARCĂ IAR'};
const contErr=e=>CONT_ERR[e&&e.code]||'NU A MERS. ÎNCEARCĂ DIN NOU.';
const NAME_OK=/^[A-Z0-9ĂÂÎȘȚ_-]{3,12}$/;
// Cont nou: numele rezervat, contul gol (pornește de la 0)
async function contRegister(name,email,pass){
  name=name.trim().toUpperCase();if(!NAME_OK.test(name))throw {code:'name-bad'};
  if(!CLOUD.ready)throw {code:'not-ready'};
  const nd=CLOUD.db.collection('names').doc(name);if((await nd.get()).exists)throw {code:'name-taken'};
  CLOUD.registering=true;
  try{
    const cred=await CLOUD.auth.createUserWithEmailAndPassword(email,pass),u=cred.user;CLOUD.user=u;
    try{await nd.set({uid:u.uid});}catch(e){}   // luat chiar acum de altcineva: rămâne fără rezervare
    await userDoc().set({name,created:firebase.firestore.FieldValue.serverTimestamp(),progress:{}});
    u.sendEmailVerification().catch(()=>{});
    CLOUD.registering=false;await cloudUser(u);   // browserul: deoparte, contul gol
  }finally{CLOUD.registering=false;}
}
async function contLogin(email,pass){if(!CLOUD.ready)throw {code:'not-ready'};await CLOUD.auth.signInWithEmailAndPassword(email,pass);}
async function contReset(email){if(!CLOUD.ready)throw {code:'not-ready'};await CLOUD.auth.sendPasswordResetEmail(email);}
// ---- Pagina contului: ca restul meniului, cu literele jocului ----
// Câmpurile sunt <input> invizibile peste casete: tastatura scrie în ele, canvasul le desenează
const CONT_UI={view:'in',busy:false,msg:'',ok:false,show:false,inputs:{}};
const CONT_FIELDS={cu:['NUME DE JUCĂTOR','text','nickname',12],ce:['EMAIL','email','email',64],cp:['PAROLĂ','password','current-password',64],mc:['CODUL CAMEREI','text','off',4],ch:['MESAJ','text','off',40],rc:['MESAJ','text','off',40]};   // rc: chatul din cursă
const CONT_VIEWS={
  in:{t:'LOG IN',f:['ce','cp'],go:['INTRĂ','in'],links:[['CONT NOU','new'],['AM UITAT PAROLA','reset']]},
  new:{t:'CONT NOU',f:['cu','ce','cp'],go:['FĂ CONTUL','mk'],links:[['AM DEJA CONT','in']]},
  reset:{t:'PAROLĂ NOUĂ',f:['ce'],go:['TRIMITE LINKUL','rs'],links:[]},
  me:{t:'MY ACCOUNT',f:[],go:['IEȘI DIN CONT','out'],links:[]}};
const CONT_STATE={idle:'SALVAT ÎN CONT',busy:'SE SALVEAZĂ...',offline:'FĂRĂ INTERNET: SE SALVEAZĂ MAI TÂRZIU',off:''};
const CONT_FW=200;
function contItems(){const V=CONT_VIEWS[CONT_UI.view];
  return [...V.f.map(id=>({label:CONT_FIELDS[id][0],field:id,act:()=>contFocus(id)})),
    {label:V.go[0],go:1,off:()=>!contReady()||CONT_UI.busy,act:()=>contAct(V.go[1])},
    ...V.links.map(([l,v])=>({label:l,link:1,act:()=>contView(v)})),
    {label:'ÎNAPOI',act:()=>contBack()},
    ...(V.f.includes('cp')?[{label:'',badge:'eye',act:()=>{contShow(!CONT_UI.show);if(!TOUCH_DEV)contFocus('cp');}}]:[])];}
function contOpen(){if(!CLOUD.on)return;contShow(false);for(const k of ['cu','cp'])if(CONT_UI.inputs[k])CONT_UI.inputs[k].value='';contView(CLOUD.user?'me':'in');}
function contView(v){
  CONT_UI.view=v;CONT_UI.msg='';MENU.cont=contItems();openMenu('cont');
  const F=CONT_VIEWS[v].f;contFieldsShow(F);
  CONT_UI.inputs.cp.autocomplete=v==='new'?'new-password':'current-password';if(v==='me')CONT_UI.inputs.cp.value='';
  if(F[0]&&!TOUCH_DEV)contFocus(F[0]);else contBlur();
}
function contBack(){if(CONT_UI.busy)return;if(CONT_UI.view==='new'||CONT_UI.view==='reset')contView('in');else openMenu('main',0);}
// Doar câmpurile paginii de acum
function contFieldsShow(F){for(const id in CONT_FIELDS)contInput(id).style.display=F.includes(id)?'block':'none';}
// Ieși din pagină: câmpurile dispar
function contInputsOff(){contBlur();for(const id in CONT_UI.inputs)CONT_UI.inputs[id].style.display='none';}
function contInput(id){
  let i=CONT_UI.inputs[id];if(i)return i;const [,type,ac,max]=CONT_FIELDS[id];
  i=document.createElement('input');i.type=type;i.autocomplete=ac;i.maxLength=max;i.className='cin';i.spellcheck=false;i.setAttribute('autocapitalize','off');
  i.addEventListener('focus',()=>{const k=(MENU[G.menu]||[]).findIndex(it=>it.field===id);if(k>=0)G.sel=k;});
  i.addEventListener('input',()=>{CONT_UI.msg='';if(id==='mc'){i.value=i.value.toUpperCase().replace(/[^A-Z]/g,'');MP.msg='';}
    if(id==='ch'||id==='rc'){const v=mpChatClean(i.value);if(v!==i.value)i.value=v;}});   // codul: doar litere mari
  i.addEventListener('keydown',e=>{e.stopPropagation();if(id==='rc')rchatKey(e);else contFieldKey(e,id);});   // tastele nu ajung la joc
  if(id==='rc')i.addEventListener('blur',()=>rchatClose());   // clic în altă parte: se închide
  document.body.appendChild(i);return CONT_UI.inputs[id]=i;
}
// Ochiul: arată / ascunde parola
function contShow(on){CONT_UI.show=on;const i=contInput('cp');i.type=on?'text':'password';}
function contFocus(id){contInput(id).focus({preventScroll:true});}
function contBlur(){const a=document.activeElement;if(a&&a.classList&&a.classList.contains('cin'))a.blur();}
// În câmp: Enter trimite, ↑↓ / Tab trec de la un câmp la altul, Esc înapoi
function contFieldKey(e,id){
  const items=MENU[G.menu]||[],F=items.filter(it=>it.field).map(it=>it.field),k=F.indexOf(id),gi=items.findIndex(it=>it.go),go=items[gi];
  const fi=items.find(it=>it.field===id);   // chatul: Enter trimite, Esc doar iese din câmp
  if(fi&&fi.enter&&(e.key==='Enter'||e.key==='Escape')){e.preventDefault();if(e.key==='Enter')fi.enter();else contBlur();return;}
  if(e.key==='Enter'){e.preventDefault();if(go&&!(go.off&&go.off())){sfx.click();go.act();}else sfx.tick();}
  else if(e.key==='Escape'){e.preventDefault();menuBack();}
  else if(e.key==='ArrowDown'||e.key==='Tab'&&!e.shiftKey){e.preventDefault();if(k<F.length-1)contFocus(F[k+1]);else{contBlur();if(gi>=0)G.sel=gi;}sfx.tick();}
  else if(e.key==='ArrowUp'||e.key==='Tab'&&e.shiftKey){e.preventDefault();if(k>0){contFocus(F[k-1]);sfx.tick();}}
}
// Butonul principal merge doar cu toate câmpurile scrise
const contReady=()=>CONT_VIEWS[CONT_UI.view].f.every(id=>CONT_UI.inputs[id]&&CONT_UI.inputs[id].value.trim());
function contMsg(s,ok){CONT_UI.msg=s;CONT_UI.ok=ok==='info'?ok:!!ok;}
async function contAct(a){
  if(CONT_UI.busy||!contReady())return;const v=k=>CONT_UI.inputs[k]?CONT_UI.inputs[k].value:'';
  CONT_UI.busy=true;contMsg('...',true);
  try{
    if(a==='in'){await contLogin(v('ce').trim(),v('cp'));contMsg('SE ÎNCARCĂ PROGRESUL...',true);}
    else if(a==='mk'){await contRegister(v('cu'),v('ce').trim(),v('cp'));contMsg('GATA!',true);}
    else if(a==='rs'){await contReset(v('ce').trim());contMsg('AM TRIMIS LINKUL PE EMAIL.',true);}
    else if(a==='out'){contMsg('SE SALVEAZĂ...',true);await cloudLogout();}
  }catch(e){contMsg(contErr(e));}
  CONT_UI.busy=false;
  if(CLOUD.user&&CONT_UI.view!=='me'&&G.menu==='cont')contView('me');
}
// Unde stă fiecare lucru, în pixeli de joc
// Cardul stă la mijloc, între titlu și ÎNAPOI
function contLayout(){
  const V=CONT_VIEWS[CONT_UI.view],me=CONT_UI.view==='me',L={x:Math.round(W/2-CONT_FW/2),fields:{}};
  let y=0;
  for(const id of V.f){L.fields[id]=y;y+=31;}   // eticheta sus, caseta cu 10 mai jos
  if(me){L.name=0;L.mail=22;L.msg=34;L.go=54;}   // numele, emailul, starea
  else{L.msg=y+2;L.go=y+14;L.links=y+33;}
  const pad=me?12:8,bot=(V.links.length?L.links:L.go)+15+pad;
  L.top=-pad;L.bot=bot;
  const dy=Math.round((44+BACK_Y-4)/2-(L.top+L.bot)/2);
  for(const id in L.fields)L.fields[id]+=dy;for(const k of ['name','mail','msg','go','links','top','bot'])if(L[k]!=null)L[k]+=dy;
  return L;
}
function contRects(items){
  const L=contLayout(),nl=items.filter(it=>it.link).length,hw=CONT_FW/2-2;let li=0;
  return items.map(it=>it.badge==='eye'?{it,x:L.x+CONT_FW-18,y:L.fields.cp+10,w:18,h:15}
    :it.field?{it,x:L.x,y:L.fields[it.field]+10,w:it.field==='cp'?CONT_FW-18:CONT_FW,h:15}
    :it.go?{it,x:L.x,y:L.go,w:CONT_FW,h:15}
    :it.link?(nl===1?{it,x:L.x,y:L.links,w:CONT_FW,h:15}:{it,x:L.x+(li++)*(hw+4),y:L.links,w:hw,h:15})
    :{it,x:W/2-48,y:BACK_Y,w:96,h:15});
}
// Câmpurile invizibile stau exact peste casetele desenate
function contPlace(){
  const r=cv.getBoundingClientRect(),sx=r.width/cv.width,sy=r.height/cv.height;
  for(const b of menuRects()){if(!b.it.field)continue;const s=contInput(b.it.field).style;
    s.left=(r.left+(OXV+b.x*KV)*sx)+'px';s.top=(r.top+(OYV+b.y*KV)*sy)+'px';s.width=(b.w*KV*sx)+'px';s.height=(b.h*KV*sy)+'px';}
}
function drawContPage(){
  const V=CONT_VIEWS[CONT_UI.view],L=contLayout();
  txtCute(V.t,W/2,14,3,'#e8323e','#000000');
  uiBox(L.x-12,L.top,CONT_FW+24,L.bot-L.top);   // cardul, ca textul să se vadă
  if(CONT_UI.view==='me'){
    txt(CLOUD.name||'JUCĂTOR',W/2,L.name,'#ffd23f',2,'c','#000');
    const e=CLOUD.email||'';txtMix(e,Math.round(W/2-([...e].length*6-1)/2),L.mail,'#ffffff',1,'#000');
    if(!CONT_UI.msg)txt(CONT_STATE[CLOUD.state]||'',W/2,L.msg,CLOUD.state==='idle'?'#7fff7f':CLOUD.state==='busy'?'#ffd23f':'#d8e4f0',1,'c','#000');   // mesajul ia locul stării
  }
  if(CONT_UI.msg){const s=CONT_UI.msg,col=CONT_UI.ok==='info'?'#ffd23f':CONT_UI.ok?'#7fff7f':'#ff6a72';   // mai lat decât câmpurile: scris mic
    if([...s].length*6>CONT_FW)tinyTxt(s,Math.round(W/2-tinyW(s)/2),L.msg+2,col);else txt(s,W/2,L.msg,col,1,'c','#000');}
  contPlace();
}
// Caseta unui câmp: eticheta, textul scris (parola cu stele) și cursorul
function drawContField(b,it){
  const inp=CONT_UI.inputs[it.field],foc=!!inp&&document.activeElement===inp,{x,y,h}=b,eye=it.field==='cp',w=eye?CONT_FW:b.w;   // parola: ochiul ocupă capătul
  if(it.label)txt(it.label,x+1,y-10,foc?'#ffd23f':'#ffffff',1,'l','#000');
  uiBox(x,y,w,h,'#120e20',foc?'#ffd23f':'rgba(255,255,255,0.45)','#1c1730','#0a0814');
  const val=inp?inp.value:'',ch=[...(eye&&!CONT_UI.show?'*'.repeat([...val].length):val)];
  const max=Math.floor((w-12-(eye?16:0))/6),pos=foc&&inp.selectionStart!=null?[...val.slice(0,inp.selectionStart)].length:ch.length,st=Math.max(0,pos-max+1);
  const vis=ch.slice(st,st+max).join('');
  if(!val&&!foc&&it.ph)txt(it.ph,x+6,y+4,'#5a5478',1,'l',null);   // gol: ce poți scrie
  if(it.field==='cu'||it.field==='mc'||it.field==='ch')txt(vis,x+6,y+4,'#ffffff',1,'l',null);else txtMix(vis,x+6,y+4,'#ffffff',1,null);
  if(foc&&(G.t>>4)%2===0){ctx.fillStyle='#ffd23f';ctx.fillRect(x+5+(pos-st)*6,y+3,1,9);}
}
// ---- Insigna din colțul de sus-dreapta al meniului principal ----
const contLabel=()=>CLOUD.user?'MY ACCOUNT':'LOG IN';
function contBadgeRect(){
  if(!CLOUD.on)return {hidden:true,x:-999,y:-999,w:0,h:0};
  const w=contLabel().length*6+11+(CLOUD.user?7:0);return {x:W-4-w,y:TOUCH_DEV?contUnderPause():4,w,h:15};
}
// Pe telefon, butonul de pauză stă în colț: insigna merge sub el
function contUnderPause(){const p=document.getElementById('pauseBtn').getBoundingClientRect(),r=cv.getBoundingClientRect();
  return Math.max(4,Math.ceil(((p.bottom-r.top)/r.height*cv.height-OYV)/KV)+3);}
const CONT_DOT={idle:'#7fff7f',busy:'#ffd23f',offline:'#8a84a8',off:'#8a84a8'};
function drawContBadge(b,on){
  const {x,y,w,h}=b;if(on)uiBox(x,y,w,h,'#e8323e','#ffffff','#ff6a72','#a01822');else uiBox(x,y,w,h);
  if(CLOUD.user){ctx.fillStyle=on?'#7a0a10':'#000';ctx.fillRect(x+5,y+5,5,5);ctx.fillStyle=CONT_DOT[CLOUD.state]||'#8a84a8';ctx.fillRect(x+6,y+6,3,3);}   // starea salvării
  txt(contLabel(),x+w-6,y+4,'#ffffff',1,'r',on?'#7a0a10':null);
}
// Butonul principal: roșu (gri cât lipsește ceva); legăturile: doar text
function drawContBtn(b,it,on){
  const {x,y,w,h}=b,c=x+w/2;
  if(it.link){const col=on?'#ffffff':'#8a84a8',tw=[...it.label].length*6-1;
    txt(it.label,c,y+4,col,1,'c',on?'#000':null);ctx.fillStyle=col;ctx.fillRect(Math.round(c-tw/2),y+12,tw,1);return;}
  if(it.off&&it.off()){uiBox(x,y,w,h,'#2a2640','rgba(255,255,255,0.15)','#322e4a','#1e1a30');txt(it.label,c,y+4,'#5a5478',1,'c',null);return;}
  if(it.green&&it.green()){if(on)uiBox(x,y,w,h,'#3fcc5a','#ffffff','#7ae890','#16702a');else uiBox(x,y,w,h,'#2fb84a','#b8f5c4','#5ad870','#16702a');   // verde: SUNT GATA
    txt(it.label,c,y+4,'#ffffff',1,'c','#0a4a18');return;}
  if(on)uiBox(x,y,w,h,'#ff4450','#ffffff','#ff8a90','#a01822');else uiBox(x,y,w,h,'#e8323e','#ffb0b4','#ff6a72','#a01822');
  txt(it.label,c,y+4,'#ffffff',1,'c','#7a0a10');
}
const EYE_ICON=["..#####..",".#..#..#.","#..###..#",".#..#..#.","..#####.."];
function drawContEye(b,on){
  const x=b.x+4,y=b.y+5,col=on?'#ffffff':CONT_UI.show?'#ffd23f':'#8a84a8';icon(EYE_ICON,x,y,col);
  if(CONT_UI.show){ctx.fillStyle=col;for(let i=0;i<7;i++)ctx.fillRect(x+1+i,y+5-i,1,1);}   // tăiat: apeși și se ascunde
}
