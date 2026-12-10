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
  {get label(){return !mpIsHost()?'AȘTEAPTĂ GAZDA...':mpCount()<2?'AȘTEAPTĂ JUCĂTORI':'PORNEȘTE';},go:1,off:()=>!mpIsHost()||mpCount()<2,act:()=>mpGo()},
  {label:'ÎNAPOI',act:()=>menuBack()},
  {label:'',mpcol:1,off:()=>!MP.players[mpMe()],lr:d=>mpColStep(d),act:()=>mpPickOpen()},   // pătratul tău: clic, alegi culoarea
  ...MP_COL_ORD.map(k=>({label:'',mpsw:k,off:()=>!MP.pick||mpColUsed(k),lr:d=>mpSwStep(d),act:()=>mpSetCol(k)}))];
MENU.mpres=[
  {get label(){return mpIsHost()?'ÎNCĂ O CURSĂ':'AȘTEAPTĂ GAZDA...';},go:1,off:()=>!mpIsHost(),act:()=>mpToLobby()},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.rpause=[{label:'CONTINUĂ',act:()=>pauseClose()},{label:'IEȘI DIN CURSĂ',act:()=>raceQuit()}];
// JOACĂ → MULTIPLAYER: doar cu cont
function mpOpen(){
  if(!CLOUD.user){contOpen();contMsg('INTRĂ ÎN CONT CA SĂ JOCI ÎMPREUNĂ');return;}
  MP.msg='';openMenu('mp',0);mpLoad().catch(e=>{MP.msg=mpErr(e);});
}
async function mpDo(fn){if(MP.busy)return;MP.busy=true;MP.msg='...';try{await fn();MP.msg='';}catch(e){MP.msg=mpErr(e);}MP.busy=false;}
function openMpCode(){MP.msg='';openMenu('mpcode',0);contInput('mc').value='';contFieldsShow(['mc']);if(!TOUCH_DEV)contFocus('mc');}
function openLobby(){MP.pick=false;openMenu('lobby',mpIsHost()?1:2);}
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
function mpLvlStep(d){const i=RACE_LEVELS.indexOf(MP.level),n=RACE_LEVELS.length;mpSetLevel(RACE_LEVELS[((i<0?0:i)+d+n)%n]);}
// Înapoi, din fiecare pagină
function mpBack(){
  if(G.menu==='mp')openMenu('joaca',MENU.joaca.findIndex(it=>it.label==='MULTIPLAYER'));
  else if(G.menu==='mpcode'){if(!MP.busy)openMenu('mp',1);}
  else if(G.menu==='avatar')openMenu('mp',2);
  else if(G.menu==='lobby'&&MP.pick){const c=MENU.lobby[G.sel];if(c&&(c.mpcol||c.mpsw!=null)){MP.pick=false;G.sel=mpColIx();}}   // Esc: închide paleta
  else{mpLeave();openMenu('mp',0);}   // camera / clasamentul: ieși din cameră
}
// Unde stă fiecare lucru: cardul la mijloc, între titlu și ÎNAPOI
const MP_CW={mp:120,mpcode:120,lobby:264,mpres:180,avatar:264},MP_BW=112,MP_PW=128,MP_LW=120,MP_LH=48;   // lățimi: card, buton, jucători, nivel
function mpLayout(){
  const m=G.menu,w=MP_CW[m]||120,L={x:Math.round(W/2-w/2),w};let y=0;
  if(m==='mp'){L.av=0;L.b=[66,85,104];y=119;}
  else if(m==='avatar'){L.av=0;L.rows=0;y=6*AV_ROW-2;}
  else if(m==='mpcode'){L.field=0;y=31;L.msg=y+3;L.go=y+14;y=L.go+15;}
  else if(m==='lobby'){L.code=0;L.head=27;L.rows=35;L.lvl=35;y=L.rows+MP_LH;L.msg=y+6;L.go=y+16;y=L.go+15;}
  else if(m==='mpres'){L.rows=0;L.cat=4*12+4;y=L.cat+RES_CATS.length*9+12;L.msg=y+3;L.go=y+14;y=L.go+15;}
  const pad=8,dy=Math.round((44+BACK_Y-4)/2-(y-pad*2)/2-pad);L.top=-pad+dy;L.bot=y+pad+dy;
  for(const k of ['field','msg','go','rows','lvl','code','head','av','cat'])if(L[k]!=null)L[k]+=dy;if(L.b)L.b=L.b.map(v=>v+dy);
  if(m==='mp')L.msg=L.top-17;   // mesajul: deasupra cardului
  return L;
}
function mpRects(items){
  const L=mpLayout(),narrow=G.menu==='lobby'||G.menu==='mpres';let bi=0;
  return items.map(it=>it.label==='ÎNAPOI'?{it,x:W/2-48,y:BACK_Y,w:96,h:15}
    :it.field?{it,x:L.x,y:L.field+10,w:L.w,h:15}
    :it.mpcol||it.mpsw!=null?mpSwRect(L,it)
    :it.mplvl?{it,x:L.x+L.w-MP_LW,y:L.lvl,w:MP_LW,h:MP_LH}
    :it.avrow||it.avtab||it.avbtn?avRect(L,it)
    :it.go?{it,x:narrow?Math.round(W/2-MP_BW/2):L.x,y:L.go,w:narrow?MP_BW:L.w,h:15}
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
  if(m==='lobby'){   // codul, jucătorii, nivelul
    txt('CODUL:',W/2-32,L.code+4,'#8a84a8',1,'l',null);txt(MP.code,W/2+9,L.code+4,'#ffd23f',1,'l',null);
    ctx.fillStyle='#2e2a48';ctx.fillRect(L.x,L.code+19,L.w,1);
    tinyTxt('JUCĂTORI',L.x+2,L.head,'#8a84a8');tinyTxt('NIVEL',L.x+L.w-MP_LW,L.head,'#8a84a8');tinyTxt('PING',L.x+MP_PW-tinyW('PING'),L.head,'#8a84a8');
    const ids=mpIds(),cur=MENU.lobby[G.sel];
    if(MP.pick&&!(cur&&(cur.mpcol||cur.mpsw!=null)))MP.pick=false;   // ai plecat de pe culori: se închide
    for(let i=0;i<MP_MAX;i++){const y=L.rows+i*12+2,uid=ids[i],pl=uid&&MP.players[uid];
      if(!pl){txt('LOC LIBER',L.x+14,y+1,'#4a4466',1,'l',null);continue;}
      ctx.fillStyle=MP_COLS[pl.col]||'#ffffff';ctx.fillRect(L.x+2,y+1,7,7);
      txt(pl.name,L.x+14,y+1,uid===mpMe()?'#ffffff':'#d8e4f0',1,'l',null);
      const ms=Math.min(999,(uid===mpMe()&&MP.ping)||pl.ms|0),ps=ms>0?String(ms):'-';   // al meu: pe loc
      tinyTxt(ps,L.x+MP_PW-tinyW(ps),y+2,ms<=0?'#8a84a8':ms<80?'#7fff7f':ms<150?'#ffd23f':'#ff6a72');
      if(uid===MP.host)tinyTxt('GAZDĂ',L.x+MP_PW-18-tinyW('GAZDĂ'),y+2,'#ffd23f');}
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
  const {x,y,w,h}=b,host=mpIsHost(),hl=host&&on,def=LEVELS.find(d=>d.id===MP.level)||LEVELS[0];
  drawLvlThumb(def,x,y,w,h);
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(x,y+h-12,w,12);
  txt(RACE_NAMES[def.id]||def.id,x+w/2,y+h-10,'#ffffff',1,'c',null);
  if(host){const ay=y+Math.round((h-12)/2)-7;ctx.fillStyle=hl?'#e8323e':'rgba(0,0,0,0.5)';ctx.fillRect(x+2,ay,9,14);ctx.fillRect(x+w-11,ay,9,14);
    txt('<',x+4,ay+4,'#ffffff',1,'l',null);txt('>',x+w-9,ay+4,'#ffffff',1,'l',null);}
  ctx.fillStyle=hl?'#ffffff':'rgba(255,255,255,0.45)';ctx.fillRect(x,y-1,w,1);ctx.fillRect(x,y+h,w,1);ctx.fillRect(x-1,y,1,h);ctx.fillRect(x+w,y,1,h);   // rama
}
// Decorul nivelului, mic, care curge; curcanul aleargă pe el
function drawLvlThumb(def,x,y,w,h){
  const th=THEMES[def.theme],B=getBG(def.theme),T=getTiles(def.theme),s=G.t*0.6,gy=y+h-14,oy=gy-192;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const par=(img,f)=>{const iw=img.width,ox=x-Math.floor((s*f)%iw);ctx.drawImage(img,ox,oy);ctx.drawImage(img,ox+iw,oy);};
  ctx.drawImage(B.sky,x,oy);if(B.clouds)par(B.clouds,0.15);par(B.far,0.25);par(B.mid,0.5);if(B.near)par(B.near,0.75);
  const fc=Math.floor(s),off=-(fc%16);
  for(let gx=off;gx<w;gx+=16)ctx.drawImage(T.Gv?pickVar(T.Gv,(fc+gx)/16,12):T.G,x+gx,gy);
  if(th.night){ctx.fillStyle='rgba(12,18,56,0.4)';ctx.fillRect(x,gy,w,y+h-gy);}
  const img=tkSmall().RN[Math.floor(G.t/4)%6].r;ctx.drawImage(img,x+28-(img.width>>1),gy-img.height);
  ctx.restore();
}
