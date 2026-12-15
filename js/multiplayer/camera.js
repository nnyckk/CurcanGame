'use strict';
// ===== MULTIPLAYER: paginile din meniu (MULTIPLAYER, codul, camera, clasamentul) =====
const MP_ERR={'mp-off':'MULTIPLAYERUL NU E PREGĂTIT','mp-none':'CAMERA NU EXISTĂ','mp-full':'CAMERA E PLINĂ','mp-started':'CURSA A ÎNCEPUT DEJA',
  'mp-busy':'NU A MERS. ÎNCEARCĂ DIN NOU.','PERMISSION_DENIED':'NU AI VOIE AICI','auth/network-request-failed':'FĂRĂ INTERNET'};
const mpErr=e=>MP_ERR[e&&e.code]||(e&&String(e.message||'').includes('ermission')?MP_ERR.PERMISSION_DENIED:'NU A MERS. ÎNCEARCĂ DIN NOU.');
MENU.mp=[
  {label:'FĂ O CAMERĂ',act:()=>mpDo(async()=>{await mpCreate();openLobby();})},
  {label:'INTRĂ CU UN COD',act:()=>openMpCode()},
  {label:'AVATAR',act:()=>openMenu('avatar',0)},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.mpcode=[
  {label:'CODUL CAMEREI',field:'mc',act:()=>contFocus('mc')},
  {label:'INTRĂ',go:1,off:()=>MP.busy||contInput('mc').value.length!==4,act:()=>mpDo(async()=>{await mpJoin(contInput('mc').value);openLobby();})},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.lobby=[
  {label:'',mplvl:1,off:()=>!mpIsHost(),lr:d=>mpLvlStep(d),act:()=>{const b=mpRects(MENU.lobby)[0];mpLvlStep(G.tap&&G.ptX<b.x+b.w/2?-1:1);}},   // click: stânga înapoi, dreapta înainte
  {get label(){return !mpIsHost()?((MP.players[mpMe()]||{}).rdy?'NU SUNT GATA':'SUNT GATA'):mpCount()<2?'AȘTEAPTĂ JUCĂTORI':!mpAllReady()?'NU SUNT TOȚI GATA':'PORNEȘTE';},
    go:1,green:()=>!mpIsHost()&&!(MP.players[mpMe()]||{}).rdy,off:()=>mpIsHost()?!mpAllReady():!MP.players[mpMe()],act:()=>mpIsHost()?mpGo():mpReady()},
  {label:'ÎNAPOI',act:()=>menuBack()},
  {label:'',mpcol:1,off:()=>!MP.players[mpMe()],lr:d=>mpColStep(d),act:()=>mpPickOpen()},   // pătratul tău: clic, alegi culoarea
  ...MP_COL_ORD.map(k=>({label:'',mpsw:k,off:()=>!MP.pick||mpColUsed(k),lr:d=>mpSwStep(d),act:()=>mpSetCol(k)})),
  {label:'',mpcopy:1,act:()=>mpCopy()},   // codul: clic, copiezi linkul
  {label:'',field:'ch',ph:'SCRIE UN MESAJ...',act:()=>contFocus('ch'),enter:()=>mpSay()},
  ...[0,1].map(k=>({label:'',mptab:k,off:()=>!mpIsHost(),act:()=>mpLvlTab(k)}))];   // NIVELURI / NIVELURILE MELE
MENU.mpres=[
  {get label(){return mpIsHost()?'ÎNCĂ O CURSĂ':'AȘTEAPTĂ GAZDA...';},go:1,off:()=>!mpIsHost(),act:()=>mpToLobby()},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.rpause=[{label:'CONTINUĂ',act:()=>pauseClose()},{label:'IEȘI DIN CURSĂ',act:()=>raceQuit()}];
// JOACĂ → MULTIPLAYER: doar cu cont
function mpOpen(){
  if(!CLOUD.user){contOpen();contMsg('MULTIPLAYER DOAR CU CONT','info');return;}
  MP.msg='';openMenu('mp',0);mpLoad().catch(e=>{MP.msg=mpErr(e);});
}
async function mpDo(fn){if(MP.busy)return;MP.busy=true;MP.msg='...';try{await fn();MP.msg='';}catch(e){MP.msg=mpErr(e);}MP.busy=false;}
function openMpCode(){MP.msg='';openMenu('mpcode',0);contInput('mc').value='';contFieldsShow(['mc']);if(!TOUCH_DEV)contFocus('mc');}
function openLobby(){MP.pick=false;MP.tabEmpty=false;openMenu('lobby',1);contFieldsShow(['ch']);}
// Linkul camerei: pe telefon îl trimiți, pe calculator se copiază
function mpCopy(){
  const url=location.origin+location.pathname+'?cam='+MP.code,done=()=>{MP.copied=G.t;};
  if(TOUCH_DEV&&navigator.share){navigator.share({title:'Curcanul în Fugă',text:'Hai în camera mea: '+MP.code,url}).catch(()=>{});return;}
  const old=()=>{const a=document.createElement('textarea');a.value=url;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();
    try{if(document.execCommand('copy'))done();}catch(e){}a.remove();};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(done,old);else old();
}
// Ai deschis un link ?cam=COD: după cont, intri direct
MP.inv=((location.search.match(/[?&]cam=([A-Za-z]{4})\b/)||[])[1]||'').toUpperCase();
function mpInvite(){
  if(!MP.inv||!CLOUD.authed||G.state!=='title')return;
  if(!CLOUD.user){if(!MP.invAsk){MP.invAsk=true;contOpen();contMsg('MULTIPLAYER DOAR CU CONT','info');}return;}
  if(CLOUD.state!=='idle')return;
  const c=MP.inv;MP.inv='';const u=new URL(location.href);u.searchParams.delete('cam');history.replaceState(null,'',u.pathname+u.search+u.hash);
  MP.msg='';openMenu('mp',0);mpDo(async()=>{await mpJoin(c);openLobby();});
}
CLOUD.subs.push(mpInvite);
// Chatul: litere mari, doar ce desenează fontul, fără cuvinte urâte
const mpChatClean=s=>s.toUpperCase().replace(/Ş/g,'Ș').replace(/Ţ/g,'Ț').replace(/[^A-Z0-9ĂÂÎȘȚ !?.,:;'"\/+\-()<>*_@=%#^]/g,'');   // doar ce are fontul
const MP_BAD=/^(PUL[AĂEI].*|PIZD.*|MUI[EA]|FUT.*|C[AĂ]C[AĂ]T.*|FUCK.*|SHIT.*)$/;
const mpBad=s=>s.split(' ').map(w=>MP_BAD.test(w.replace(/[^A-ZĂÂÎȘȚ]/g,''))?'*'.repeat([...w].length):w).join(' ');
function mpSay(id='ch'){
  const inp=contInput(id),s=mpBad(mpChatClean(inp.value).trim().slice(0,40));if(!s||!MP.ref)return;
  const now=mpNow();if(now-MP.sayT>=2000)MP.sayN=0;   // 2 secunde de liniște: iar 5
  if(MP.sayN>=5){MP.slow=G.t;sfx.tick();return;}   // 5 la rând, apoi pauză
  MP.sayN++;MP.sayT=now;inp.value='';sfx.plip();MP.chatUp=0;   // scrii: te întorci jos
  mpMine(c=>{const m=mpMsgs(c).slice(-4);m.push({s,t:now});c.m=m;});
}
// Tot chatul din cameră, de când ai intrat (fiecare ține doar ultimele 5 ale lui)
const MP_LOG_MAX=60;
function mpChat(){let add=0;
  const put=(k,o)=>{if(MP.logK[k])return;MP.logK[k]=1;o.at=G.t;MP.log.push(o);add++;};   // at: când a sosit la mine
  for(const u of mpIds()){const p=MP.players[u];for(const o of mpMsgs(p))put(u+'|'+o.t+'|'+o.s,{name:String(p.name||''),col:MP_COLS[p.col]||'#ffffff',s:mpBad(mpChatClean(o.s).slice(0,40)),t:o.t});}
  for(const o of MP.notes)put('n|'+o.t+'|'+o.s,{name:'',col:o.col,s:o.s,t:o.t});   // anunțurile: fără nume
  if(add){MP.log.sort((a,b)=>a.t-b.t);if(MP.log.length>MP_LOG_MAX)MP.log.splice(0,MP.log.length-MP_LOG_MAX);if(MP.chatUp>0)MP.chatUp+=add;}   // citești mai sus: rămâi pe loc
  MP.chatUp=Math.max(0,Math.min(MP.chatUp,MP.log.length-MP_CHAT_N));return MP.log;}
const MP_CHAT_N=3,MP_CHAT_LH=9,MP_SB=5;   // MP_SB: lățimea barei
const mpChatBox=L=>({x:L.x,y:L.chat,w:L.w,h:MP_CHAT_N*MP_CHAT_LH+4});
// Bara de scroll: șina și mânerul
function mpSbar(L){const b=mpChatBox(L),n=MP.log.length,max=n-MP_CHAT_N;if(max<=0)return null;
  const tx=b.x+b.w-MP_SB-2,ty=b.y+2,th=b.h-4,hh=Math.max(6,Math.round(th*MP_CHAT_N/n)),hy=ty+Math.round((th-hh)*(1-MP.chatUp/max));
  return {tx,ty,tw:MP_SB,th,hy,hh,max};}
function drawMpChat(L){
  const {x,y,h}=mpChatBox(L);
  ctx.fillStyle='#120e20';ctx.fillRect(x,y,L.w,h);ctx.fillStyle='#2e2a48';mpFrame(x,y,L.w,h);
  const all=mpChat(),msgs=all.slice(Math.max(0,all.length-MP_CHAT_N-MP.chatUp),all.length-MP.chatUp),sb=mpSbar(L);
  if(!msgs.length)tinyTxt('SPUNE CEVA!',x+5,y+5,'#4a4466');
  if(sb){ctx.fillStyle='#221c38';ctx.fillRect(sb.tx,sb.ty,sb.tw,sb.th);ctx.fillStyle=MP.sbDrag||MP.sbHov?'#ffffff':'#6a6488';ctx.fillRect(sb.tx,sb.hy,sb.tw,sb.hh);}
  ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,L.w-2-(sb?MP_SB+3:0),h-2);ctx.clip();
  msgs.forEach((o,j)=>{const ly=y+5+j*MP_CHAT_LH;if(!o.name){tinyTxt(o.s,x+5,ly,o.col);return;}
    const nm=o.name.toUpperCase()+':';tinyTxt(nm,x+5,ly,o.col);tinyTxt(o.s,x+5+tinyW(nm+' '),ly,'#d8e4f0');});
  ctx.restore();
  if(G.t-MP.slow<60){const s='AȘTEAPTĂ PUȚIN';tinyTxt(s,x+L.w-5-(sb?MP_SB+3:0)-tinyW(s),y+5,'#ff6a72');}   // prea repede
}
// Cupa: câte curse ai câștigat în camera asta
const MP_CUP=['#####','.###.','..#..','..#..','.###.'];
function drawMpCup(x,y){MP_CUP.forEach((r,j)=>{ctx.fillStyle=j<4?'#ffd23f':'#a0682a';for(let i=0;i<5;i++)if(r[i]==='#')ctx.fillRect(x+i,y+j,1,1);});}
// Codul de sus: clic copiază linkul
// Semnul de copiere: două foi; după copiere, o bifă verde
const MP_TICK=['.......#','......##','#....##.','##..##..','.####...','..##....'];
function drawMpCopyIco(x,y,on,ok){
  if(ok){ctx.fillStyle='#7fff7f';MP_TICK.forEach((r,j)=>{for(let i=0;i<8;i++)if(r[i]==='#')ctx.fillRect(x+i,y+2+j,1,1);});return;}
  const c=on?'#ffffff':'#8a84a8';ctx.fillStyle=c;mpFrame(x,y,6,7);
  ctx.fillStyle='#1c1730';ctx.fillRect(x+2,y+2,6,7);ctx.fillStyle=c;mpFrame(x+2,y+2,6,7);
}
function drawMpCopy(b,on){
  txt('CODUL:',W/2-38,b.y+3,'#8a84a8',1,'l',null);txt(MP.code,W/2+3,b.y+3,on?'#ffffff':'#ffd23f',1,'l',null);
  const ok=G.t-MP.copied<120;drawMpCopyIco(W/2+31,b.y+2,on,ok);
  if(ok)tinyTxt('COPIAT!',W/2+44,b.y+4,'#7fff7f');   // lângă bifă, doar o clipă
  if(MP.msg)mpTiny(MP.msg,b.y+13,MP.msg==='...'?'#7fff7f':'#ff6a72');   // doar erorile, sub cod
}
// Culoarea ta: una din 6, dintre cele libere
const mpColUsed=k=>Object.keys(MP.players).some(u=>u!==mpMe()&&MP.players[u].col===k);
const mpIds=()=>Object.keys(MP.players).sort((a,b)=>(MP.players[a].t||0)-(MP.players[b].t||0)||(a<b?-1:1));   // în ordinea intrării
const mpColIx=()=>MENU.lobby.findIndex(it=>it.mpcol);
const mpSwIx=k=>MENU.lobby.findIndex(it=>it.mpsw===k);
function mpSetCol(k){if(!MP.ref||mpColUsed(k))return;MP.ref.child('players/'+mpMe()+'/col').set(k);MP.pick=false;G.sel=mpColIx();}
function mpPickOpen(){MP.pick=!MP.pick;const me=MP.players[mpMe()],i=me?mpSwIx(me.col):-1;if(MP.pick&&i>=0)G.sel=i;}
function mpNextFree(k,d){const n=MP_COL_ORD.length;let j=MP_COL_ORD.indexOf(k);
  for(let s=0;s<n;s++){j=(j+d+n)%n;if(!mpColUsed(MP_COL_ORD[j]))return MP_COL_ORD[j];}return -1;}
function mpColStep(d){const me=MP.players[mpMe()],k=me?mpNextFree(me.col,d):-1;if(k>=0)mpSetCol(k);}
function mpSwStep(d){const k=mpNextFree(MENU.lobby[G.sel].mpsw,d);if(k>=0)G.sel=mpSwIx(k);}
// Pătratul tău și paleta de lângă el, pe rândul tău
function mpSwRect(L,it){const i=mpIds().indexOf(mpMe());if(i<0||(it.mpsw!=null&&!MP.pick))return {it,x:0,y:0,w:0,h:0,hidden:true};
  const y=L.rows+i*12+1;return {it,x:it.mpcol?L.x:L.x+13+MP_COL_ORD.indexOf(it.mpsw)*11,y,w:11,h:11};}
const mpFrame=(x,y,w,h)=>{ctx.fillRect(x,y,w,1);ctx.fillRect(x,y+h-1,w,1);ctx.fillRect(x,y,1,h);ctx.fillRect(x+w-1,y,1,h);};
function drawMpSw(b,it,on,hov){
  if(it.mpcol){ctx.fillStyle=hov||MP.pick||on?'#ffffff':'#6a6488';mpFrame(b.x+1,b.y+1,9,9);return;}   // rama: gri; albă cu mouse-ul pe el
  const k=it.mpsw,used=mpColUsed(k),mine=(MP.players[mpMe()]||{}).col===k;
  ctx.globalAlpha=used?0.3:1;ctx.fillStyle=MP_COLS[k];ctx.fillRect(b.x+2,b.y+2,7,7);ctx.globalAlpha=1;
  if(used){ctx.fillStyle='#120e20';for(let d=0;d<7;d++){ctx.fillRect(b.x+2+d,b.y+2+d,1,1);ctx.fillRect(b.x+8-d,b.y+2+d,1,1);}}   // luată
  if(on||mine){ctx.fillStyle=on?'#ffffff':'rgba(255,255,255,0.45)';mpFrame(b.x+1,b.y+1,9,9);}
}
// Nivelul: din joc sau din NIVELURILE MELE (editor); ← → trec prin lista aleasă
const mpLvlMine=()=>!!MP.tabEmpty||String(MP.level).startsWith('c:');
function mpLvlStep(d){
  if(mpLvlMine()){const a=custSaves();if(!a.length)return;const cur=String(MP.level).slice(2);let i=a.findIndex(s=>String(s.id)===cur);
    mpSetCustom(a[i<0?0:(i+d+a.length)%a.length]);return;}
  const i=RACE_LEVELS.indexOf(MP.level),n=RACE_LEVELS.length;mpSetLevel(RACE_LEVELS[((i<0?0:i)+d+n)%n]);}
function mpLvlTab(k){
  if(k===1){if(mpLvlMine())return;const a=custSaves();if(!a.length){MP.tabEmpty=true;return;}mpSetCustom(a.find(s=>String(s.id)===MP.myLast)||a[0]);return;}
  MP.tabEmpty=false;if(String(MP.level).startsWith('c:'))mpSetLevel(RACE_LEVELS.includes(MP.lastOff)?MP.lastOff:RACE_LEVELS[0]);
}
// Nivelul tău din editor: îl trimiți în cameră, la toți (împachetat, câțiva KB)
function mpSetCustom(s){
  if(!mpIsHost()||!s)return;let d='';try{d=JSON.stringify(edPack(s.L));}catch(e){return;}
  MP.tabEmpty=false;MP.myLast=String(s.id);
  MP.ref.update({cl:{id:String(s.id),n:String(s.name||'FĂRĂ NUME').toUpperCase().slice(0,24),d},'meta/level':'c:'+s.id});
}
// Ce arată fereastra: nivelul din joc, al tău, se încarcă sau n-ai niciunul
function mpLvlDef(){
  if(MP.tabEmpty)return {empty:true};
  const id=String(MP.level);
  if(id.startsWith('c:'))return MP.cl&&'c:'+MP.cl.id===id?{def:{id:{cave:'pestera',lake:'lac'}[MP.cl.L.look]||'custom',theme:edTheme(MP.cl.L)},name:MP.cl.n}:{loading:true};   // fereastra aleasă în editor
  const def=LEVELS.find(d=>d.id===id)||LEVELS[0];return {def,name:RACE_NAMES[def.id]||def.id};
}
// Taburile de deasupra ferestrei
const MP_TAB0=44;   // lățimea tabului NIVELURI; restul: NIVELURILE MELE
// Tabul ales iese din fereastră: aceeași ramă, fără linie între ele; celălalt stă în spate, mai jos
const mpTabAct=it=>(it.mptab===1)===mpLvlMine();
const mpLvlHl=()=>mpIsHost()&&G.menu==='lobby'&&G.sel===0&&(G.kbd!==false||G.hover===0);   // fereastra luminată: rama albă
function mpTabRect(L,it){const x0=L.x+L.w-MP_LW-1,x=it.mptab?x0+MP_TAB0+2:x0,w=it.mptab?MP_LW+2-MP_TAB0-2:MP_TAB0;
  return mpTabAct(it)?{it,x,y:L.lvl-12,w,h:12}:{it,x,y:L.lvl-10,w,h:9};}
function drawMpTab(b,it,hov){
  const act=mpTabAct(it),s=it.mptab?'NIVELURILE MELE':'NIVELURI',h=hov&&mpIsHost()&&!act,{x,y,w}=b,hh=b.h;
  ctx.fillStyle=act?'#3c3462':'#221c38';ctx.fillRect(x+1,y+1,w-2,hh-1);   // ales: coboară peste rama ferestrei
  ctx.fillStyle=act?(mpLvlHl()?'#ffffff':'rgba(255,255,255,0.45)'):h?'rgba(255,255,255,0.6)':'rgba(255,255,255,0.25)';
  ctx.fillRect(x,y,w,1);ctx.fillRect(x,y+1,1,hh-1);ctx.fillRect(x+w-1,y+1,1,hh-1);
  tinyTxt(s,Math.round(x+w/2-tinyW(s)/2),y+(act?4:2),act?'#ffd23f':h?'#ffffff':'#8a84a8');
}
// Înapoi, din fiecare pagină
function mpBack(){
  if(G.menu==='mp')openMenu('joaca',MENU.joaca.findIndex(it=>it.label==='MULTIPLAYER'));
  else if(G.menu==='mpcode'){if(!MP.busy)openMenu('mp',1);}
  else if(G.menu==='avatar')openMenu('mp',2);
  else if(G.menu==='lobby'&&MP.pick){const c=MENU.lobby[G.sel];if(c&&(c.mpcol||c.mpsw!=null)){MP.pick=false;G.sel=mpColIx();}}   // Esc: închide paleta
  else{mpLeave();openMenu('mp',0);}   // camera / clasamentul: ieși din cameră
}
// Unde stă fiecare lucru: cardul la mijloc, între titlu și ÎNAPOI
const MP_CW={mp:120,mpcode:120,lobby:288,mpres:180,avatar:264},MP_BW=112,MP_PW=152,MP_LW=120,MP_LH=48;   // lățimi: card, buton, jucători, nivel
function mpLayout(){
  const m=G.menu,w=MP_CW[m]||120,L={x:Math.round(W/2-w/2),w};let y=0;
  if(m==='mp'){L.av=0;L.b=[66,85,104];y=119;}
  else if(m==='avatar'){L.av=0;L.rows=0;y=6*AV_ROW-2;}
  else if(m==='mpcode'){L.field=0;y=31;L.msg=y+3;L.go=y+14;y=L.go+15;}
  else if(m==='lobby'){L.code=0;L.head=28;L.rows=36;L.lvl=36;y=L.rows+MP_LH;L.chat=y+4;L.go=L.chat+MP_CHAT_N*MP_CHAT_LH+7;y=L.go+15;}   // jos: chatul, apoi câmpul și butonul
  else if(m==='mpres'){L.rows=0;L.cat=4*12+4;y=L.cat+RES_CATS.length*9+12;L.msg=y+3;L.go=y+14;y=L.go+15;}
  const pad=8,dy=Math.round((44+BACK_Y-4)/2-(y-pad*2)/2-pad);L.top=-pad+dy;L.bot=y+pad+dy;
  for(const k of ['field','msg','go','rows','lvl','code','head','av','cat','chat'])if(L[k]!=null)L[k]+=dy;if(L.b)L.b=L.b.map(v=>v+dy);
  if(m==='mp')L.msg=L.top-17;   // mesajul: deasupra cardului
  return L;
}
function mpRects(items){
  const L=mpLayout(),lob=G.menu==='lobby',narrow=G.menu==='mpres';let bi=0;
  return items.map(it=>it.label==='ÎNAPOI'?{it,x:W/2-48,y:BACK_Y,w:96,h:15}
    :it.field==='ch'?{it,x:L.x,y:L.go,w:L.w-MP_BW-4,h:15}
    :it.field?{it,x:L.x,y:L.field+10,w:L.w,h:15}
    :it.mpcopy?{it,x:W/2-41,y:L.code+1,w:84,h:12}
    :it.mpcol||it.mpsw!=null?mpSwRect(L,it)
    :it.mplvl?{it,x:L.x+L.w-MP_LW,y:L.lvl,w:MP_LW,h:MP_LH}
    :it.mptab!=null?mpTabRect(L,it)
    :it.avrow||it.avtab||it.avbtn?avRect(L,it)
    :it.go?{it,x:lob?L.x+L.w-MP_BW:narrow?Math.round(W/2-MP_BW/2):L.x,y:L.go,w:lob||narrow?MP_BW:L.w,h:15}
    :{it,x:L.x,y:L.b[bi++],w:L.w,h:15});
}
const mpTitle=()=>({mp:'MULTIPLAYER',mpcode:'INTRĂ ÎN CAMERĂ',lobby:'CAMERA',mpres:'CLASAMENT',avatar:'AVATAR'}[G.menu]);
const mpTiny=(s,y,col)=>tinyTxt(s,Math.round(W/2-tinyW(s)/2),y,col);
function drawMpPage(){
  const L=mpLayout(),m=G.menu;
  txtCute(mpTitle(),W/2,14,3,'#e8323e','#000000');
  uiBox(L.x-20,L.top,L.w+40,L.bot-L.top);   // loc și pentru săgeată
  if(m==='mp')drawMpMe(W/2,L.av+48);
  if(m==='avatar')drawAvPage(L);
  if(m==='lobby'){   // jucătorii, nivelul, chatul (codul: drawMpCopy)
    ctx.fillStyle='#2e2a48';ctx.fillRect(L.x,L.code+21,L.w,1);
    tinyTxt('JUCĂTORI',L.x+2,L.head,'#8a84a8');tinyTxt('PING',L.x+MP_PW-tinyW('PING'),L.head,'#8a84a8');
    const ids=mpIds(),cur=MENU.lobby[G.sel];
    if(MP.pick&&!(cur&&(cur.mpcol||cur.mpsw!=null)))MP.pick=false;   // ai plecat de pe culori: se închide
    for(let i=0;i<MP_MAX;i++){const y=L.rows+i*12+2,uid=ids[i],pl=uid&&MP.players[uid];
      if(!pl){txt('LOC LIBER',L.x+14,y+1,'#4a4466',1,'l',null);continue;}
      ctx.fillStyle=MP_COLS[pl.col]||'#ffffff';ctx.fillRect(L.x+2,y+1,7,7);
      txt(pl.name,L.x+14,y+1,uid===mpMe()?'#ffffff':'#d8e4f0',1,'l',null);
      const ms=Math.min(999,(uid===mpMe()&&MP.ping)||pl.ms|0),ps=ms>0?String(ms):'-';   // al meu: pe loc
      tinyTxt(ps,L.x+MP_PW-tinyW(ps),y+2,ms<=0?'#8a84a8':ms<80?'#7fff7f':ms<150?'#ffd23f':'#ff6a72');
      const sx=L.x+MP_PW-18;   // dreapta: cupe, GAZDĂ / GATA, ping
      if(uid===MP.host)tinyTxt('GAZDĂ',sx-tinyW('GAZDĂ'),y+2,'#ffd23f');else if(pl.rdy)tinyTxt('GATA',sx-tinyW('GATA'),y+2,'#7fff7f');
      const nw=pl.win|0;if(nw>0){const s=String(Math.min(99,nw)),cx=sx-tinyW('GAZDĂ')-5-tinyW(s)-6;drawMpCup(cx,y+2);tinyTxt(s,cx+6,y+2,'#ffd23f');}}
    drawMpChat(L);
    if(MP.pick){const r=mpSwRect(L,MENU.lobby[mpSwIx(MP_COL_ORD[0])]);if(!r.hidden)uiBox(r.x-2,r.y-2,MP_COL_ORD.length*11+4,15);}   // paleta
  }
  if(m==='mpres'){   // locul, numele, timpul
    MP.res.forEach((o,i)=>{const y=L.rows+i*12;txt(String(i+1),L.x+2,y+1,i?'#d8e4f0':'#ffd23f',1,'l',null);
      ctx.fillStyle=o.col;ctx.fillRect(L.x+12,y+1,5,7);txt(o.name,L.x+22,y+1,'#ffffff',1,'l',null);
      txt(o.fin!=null?raceTime(o.fin):'-',L.x+L.w-2,y+1,o.fin!=null?'#7fff7f':'#8a84a8',1,'r',null);});
    drawResCats(L);
  }
  const col=MP.msg==='...'?'#7fff7f':'#ff6a72';
  if(MP.msg&&m==='mp'){const tw=tinyW(MP.msg);uiBox(Math.round(W/2-tw/2)-6,L.msg,tw+12,13);mpTiny(MP.msg,L.msg+5,col);}   // mic, deasupra cardului
  else if(MP.msg&&L.msg!=null)mpTiny(MP.msg,L.msg,col);
  contPlace();
}
// Categoriile cursei: cine e primul la fiecare; campionul are cele mai multe
const RES_CATS=[['CEL MAI RAPID',o=>o.fin!=null?-o.fin:null,o=>raceTime(o.fin)],['MOBI',o=>o.st.k,o=>o.st.k],['BĂNUȚI',o=>o.st.c,o=>o.st.c],
  ['PUNCTE',o=>o.st.s,o=>o.st.s],['ÎNCURCĂTURI',o=>o.st.h,o=>o.st.h]];
function resCats(){
  const all=MP.res.map(o=>Object.assign({},o,{st:Object.assign({c:0,k:0,s:0,h:0},MP.stats[o.uid]||{})})),wins={};
  const rows=RES_CATS.map(([name,f,show])=>{let best=null;for(const o of all){const v=f(o);if(v==null||v<=0&&name!=='CEL MAI RAPID')continue;if(!best||v>f(best))best=o;}
    if(best)wins[best.uid]=(wins[best.uid]||0)+1;return {name,o:best,v:best?show(best):''};});
  let champ=null;for(const o of all)if(wins[o.uid]&&(!champ||wins[o.uid]>wins[champ.uid]))champ=o;
  return {rows,champ};
}
function drawResCats(L){
  const {rows,champ}=resCats();
  rows.forEach((r,i)=>{const y=L.cat+i*9;tinyTxt(r.name,L.x+2,y,'#9fe8ff');
    if(r.o){const s=String(r.o.name).toUpperCase()+' '+r.v;tinyTxt(s,L.x+L.w-2-tinyW(s),y,r.o.col);}else tinyTxt('-',L.x+L.w-2-tinyW('-'),y,'#8a84a8');});
  if(champ){const y=L.cat+rows.length*9+2,s='CAMPION: '+String(champ.name).toUpperCase();txt(s,W/2,y,'#ffd23f',1,'c','#000');}
}
// Avatarul tău, mare, cu numele dedesubt
function drawMpMe(cx,fy){drawAvBig(cx,fy,2,avSets(avMe()));txt(mpName(),cx,fy+5,'#ffffff',1,'c',null);}
// Nivelul ales: o fereastră spre nivel; gazda îl schimbă cu ← → sau cu săgețile de pe ea
function drawMpLevel(b,it,on){
  const {x,y,w,h}=b,host=mpIsHost(),hl=host&&on,lv=mpLvlDef();
  if(lv.def){drawLvlThumb(lv.def,x,y,w,h);ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(x,y+h-12,w,12);txt(lv.name,x+w/2,y+h-10,'#ffffff',1,'c',null);}
  else{ctx.fillStyle='#120e20';ctx.fillRect(x,y,w,h);const t=(s,ty,c)=>tinyTxt(s,Math.round(x+w/2-tinyW(s)/2),ty,c);   // n-ai niveluri / se încarcă
    if(lv.empty){t('NU AI NIVELURI',y+16,'#d8e4f0');t('FĂ UNUL ÎN EDITOR',y+27,'#8a84a8');}else t('SE ÎNCARCĂ...',y+21,'#8a84a8');}
  if(host&&!lv.empty){const ay=y+Math.round((h-12)/2)-7;ctx.fillStyle=hl?'#e8323e':'rgba(0,0,0,0.5)';ctx.fillRect(x+2,ay,9,14);ctx.fillRect(x+w-11,ay,9,14);
    txt('<',x+4,ay+4,'#ffffff',1,'l',null);txt('>',x+w-9,ay+4,'#ffffff',1,'l',null);}
  ctx.fillStyle=hl?'#ffffff':'rgba(255,255,255,0.45)';ctx.fillRect(x,y-1,w,1);ctx.fillRect(x,y+h,w,1);ctx.fillRect(x-1,y,1,h);ctx.fillRect(x+w,y,1,h);   // rama
}
// Peștera: peretele din spate, cristale, tavan cu țurțuri, podea de pământ
function drawCaveThumb(th,T,x,y,w,h,s){
  const fc=Math.floor(s),off=-(fc%16),c0=(fc-fc%16)/16,gy=y+h-14,D=(tx,ty)=>T.Dv?pickVar(T.Dv,tx,ty):T.D;
  for(let gx=off,k=0;gx<w;gx+=16,k++)for(let ty=0;ty*16<h;ty++)ctx.drawImage(T.Yv[vhash(c0+k,ty)%3],x+gx,y+ty*16);
  ctx.fillStyle='rgba(12,18,56,0.4)';ctx.fillRect(x,y,w,h);
  for(let i=Math.floor(fc/38)-1;i<(fc+w)/38+1;i++){const hh=vhash(i,123);if(hh%3===0)continue;   // cristalele din perete
    const a=0.5+0.5*Math.sin(G.t*0.04+(hh%50));drawDiamond(x+Math.round(i*38+(hh>>>4)%30-fc),y+14+(hh>>>9)%(gy-y-22),(hh>>>18)%5<3?0:1,DIAMOND_COL[(hh>>>14)%4],a);}
  for(let gx=off,k=0;gx<w;gx+=16,k++){const tx=c0+k,v=vhash(tx,77);ctx.drawImage(D(tx,0),x+gx,y-8);ctx.drawImage(D(tx,12),x+gx,gy);
    if(v%3)continue;const len=5+v%7,sw=4+(v>>>5)%3,sx=x+gx+2+(v>>>3)%8;   // țurțurul
    for(let j=0;j<len;j++){const ww=Math.max(1,Math.round(sw*(1-j/len)));ctx.fillStyle=j?th.dirt:th.dirtD;ctx.fillRect(sx+((sw-ww)>>1),y+8+j,ww,1);}}
}
// Lacul: iazuri de câte 2 tile-uri între maluri; în ele o rață sau nuferi
const LAKE_N=7;   // la 7 tile-uri: 5 mal, 2 apă
function drawLakeWater(th,x,w,gy,fc){
  const wt=th.water,P=LAKE_N*16,top=wx=>gy+5+Math.round(Math.sin(wx*0.3+G.t*0.07)*1.2);
  for(let sx=0;sx<w;sx++){const wx=fc+sx;if(wx%P<P-32)continue;const t=top(wx);
    ctx.globalAlpha=0.82;ctx.fillStyle=wt.body;ctx.fillRect(x+sx,t+1,1,8);ctx.fillStyle=wt.deep;ctx.fillRect(x+sx,t+9,1,24);ctx.globalAlpha=1;
    ctx.fillStyle=wt.top;ctx.fillRect(x+sx,t,1,1);
    if(wx%12===0&&(((G.t>>3)+wx/12*5)%7)<2){ctx.fillStyle=wt.glint;ctx.fillRect(x+sx,gy+8+(wx/12%3)*3,2,1);}}   // sclipiri
  for(let k=Math.floor(fc/P)-1;k<=(fc+w)/P;k++){const a=k*P+P-32-fc;if(a<-40||a>w+8)continue;
    if(k%2){const dx=x+a+9+Math.round(Math.sin(G.t*0.02+k)*4),img=DUCK.r,ih=img.height-2,t=top(dx-x+fc);   // rața
      ctx.drawImage(img,0,0,img.width,ih,dx,t-ih,img.width,ih);ctx.fillStyle=wt.top;ctx.fillRect(dx+1,t,img.width-2,1);}
    else for(const o of [5,19]){const px=x+a+o,t=top(px-x+fc);   // nuferii
      ctx.fillStyle='#2f7a2a';ctx.fillRect(px,t,7,2);ctx.fillRect(px+1,t-1,5,1);ctx.fillStyle='#5aa83a';ctx.fillRect(px+1,t-1,3,1);
      if(o===5){ctx.fillStyle='#ff9ac0';ctx.fillRect(px+4,t-2,2,2);ctx.fillStyle='#ffffff';ctx.fillRect(px+4,t-2,1,1);}}}
}
// Decorul nivelului, mic, care curge; curcanul aleargă pe el
function drawLvlThumb(def,x,y,w,h){
  const th=THEMES[def.theme],B=getBG(def.theme),T=getTiles(def.theme),s=G.t*0.6,gy=y+h-14,oy=gy-192;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  if(def.id==='pestera')drawCaveThumb(th,T,x,y,w,h,s);else{
  const par=(img,f)=>{const iw=img.width,ox=x-Math.floor((s*f)%iw);ctx.drawImage(img,ox,oy);ctx.drawImage(img,ox+iw,oy);};
  ctx.drawImage(B.sky,x,oy);if(B.clouds)par(B.clouds,0.15);par(B.far,0.25);par(B.mid,0.5);if(B.near)par(B.near,0.75);
  const fc=Math.floor(s),off=-(fc%16);
  const lake=def.id==='lac';if(lake)drawLakeWater(th,x,w,gy,fc);
  for(let gx=off;gx<w;gx+=16){const tx=(fc+gx)/16;if(lake&&tx%LAKE_N>=LAKE_N-2)continue;ctx.drawImage(T.Gv?pickVar(T.Gv,tx,12):T.G,x+gx,gy);}
  if(th.night){ctx.fillStyle='rgba(12,18,56,0.4)';ctx.fillRect(x,gy,w,y+h-gy);}}
  const P=LAKE_N*16,u=((Math.floor(s)+28-(P-44))%P+P)%P,hop=def.id==='lac'&&u<56,lift=hop?Math.round(48*(u/56)*(1-u/56)):0;   // la lac: sare peste apă
  const img=hop?tkSmall().J.r:tkSmall().RN[Math.floor(G.t/4)%6].r;ctx.drawImage(img,x+28-(img.width>>1),gy-img.height-lift);
  ctx.restore();
}
// Chatul: rotița, mânerul tras, clic pe șină
const mpChatOn=()=>menuOn()&&G.menu==='lobby'&&!!MP.ref;
function mpPt(e){const r=cv.getBoundingClientRect();return {x:((e.clientX-r.left)/r.width*cv.width-OXV)/KV,y:((e.clientY-r.top)/r.height*cv.height-OYV)/KV};}
const mpIn=(p,x,y,w,h)=>p.x>=x&&p.x<x+w&&p.y>=y&&p.y<y+h;
function mpSbTo(py,sb){const f=(py-MP.sbOff-sb.ty)/Math.max(1,sb.th-sb.hh);MP.chatUp=Math.round((1-Math.max(0,Math.min(1,f)))*sb.max);}
cv.addEventListener('wheel',e=>{if(!mpChatOn())return;const L=mpLayout(),b=mpChatBox(L);if(!mpIn(mpPt(e),b.x,b.y,b.w,b.h))return;e.preventDefault();
  MP.chatUp=Math.max(0,Math.min(MP.log.length-MP_CHAT_N,MP.chatUp+(e.deltaY<0?1:-1)));},{passive:false});
cv.addEventListener('pointerdown',e=>{if(!mpChatOn())return;const sb=mpSbar(mpLayout()),p=mpPt(e);if(!sb||!mpIn(p,sb.tx-2,sb.ty,sb.tw+4,sb.th))return;
  MP.sbOff=p.y>=sb.hy&&p.y<sb.hy+sb.hh?p.y-sb.hy:sb.hh/2;MP.sbDrag=true;mpSbTo(p.y,sb);cv.setPointerCapture(e.pointerId);});   // pe șină: sare acolo
cv.addEventListener('pointermove',e=>{if(!mpChatOn()){MP.sbHov=false;return;}const sb=mpSbar(mpLayout()),p=mpPt(e);
  MP.sbHov=!!sb&&mpIn(p,sb.tx-2,sb.ty,sb.tw+4,sb.th);if(MP.sbDrag&&sb)mpSbTo(p.y,sb);});
addEventListener('pointerup',()=>{MP.sbDrag=false;});
