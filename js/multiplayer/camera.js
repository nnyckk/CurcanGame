'use strict';
// ===== MULTIPLAYER: paginile din meniu (MULTIPLAYER, codul, camera, clasamentul) =====
const MP_ERR={'mp-off':'MULTIPLAYERUL NU E PREGĂTIT','mp-none':'CAMERA NU EXISTĂ','mp-full':'CAMERA E PLINĂ','mp-started':'CURSA A ÎNCEPUT DEJA',
  'mp-busy':'NU A MERS. ÎNCEARCĂ DIN NOU.','PERMISSION_DENIED':'NU AI VOIE AICI','auth/network-request-failed':'FĂRĂ INTERNET'};
const mpErr=e=>MP_ERR[e&&e.code]||(e&&String(e.message||'').includes('ermission')?MP_ERR.PERMISSION_DENIED:'NU A MERS. ÎNCEARCĂ DIN NOU.');
MENU.mp=[
  {label:'FĂ O CAMERĂ',act:()=>mpDo(async()=>{await mpCreate();openLobby();})},
  {label:'INTRĂ CU UN COD',act:()=>openMpCode()},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.mpcode=[
  {label:'CODUL CAMEREI',field:'mc',act:()=>contFocus('mc')},
  {label:'INTRĂ',go:1,off:()=>MP.busy||contInput('mc').value.length!==4,act:()=>mpDo(async()=>{await mpJoin(contInput('mc').value);openLobby();})},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.lobby=[
  {label:'',mplvl:1,off:()=>!mpIsHost(),lr:d=>mpLvlStep(d),act:()=>{const b=mpRects(MENU.lobby)[0];mpLvlStep(G.tap&&G.ptX<b.x+b.w/2?-1:1);}},   // click: stânga înapoi, dreapta înainte
  {get label(){return mpIsHost()?'PORNEȘTE':'AȘTEAPTĂ GAZDA...';},go:1,off:()=>!mpIsHost()||mpCount()<2,act:()=>mpGo()},
  {label:'ÎNAPOI',act:()=>menuBack()}];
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
function openLobby(){openMenu('lobby',mpIsHost()?1:2);}
function mpLvlStep(d){const i=RACE_LEVELS.indexOf(MP.level),n=RACE_LEVELS.length;mpSetLevel(RACE_LEVELS[((i<0?0:i)+d+n)%n]);}
// Înapoi, din fiecare pagină
function mpBack(){
  if(G.menu==='mp')openMenu('joaca',MENU.joaca.findIndex(it=>it.label==='MULTIPLAYER'));
  else if(G.menu==='mpcode'){if(!MP.busy)openMenu('mp',1);}
  else{mpLeave();openMenu('mp',0);}   // camera / clasamentul: ieși din cameră
}
// Unde stă fiecare lucru: cardul la mijloc, între titlu și ÎNAPOI
const MP_CW={mp:120,mpcode:120,lobby:264,mpres:180},MP_BW=112,MP_PW=128,MP_LW=120,MP_LH=48;   // lățimi: card, buton, jucători, nivel
function mpLayout(){
  const m=G.menu,w=MP_CW[m]||120,L={x:Math.round(W/2-w/2),w};let y=0;
  if(m==='mp'){L.av=0;L.b=[66,85];y=100;}
  else if(m==='mpcode'){L.field=0;y=31;L.msg=y+3;L.go=y+14;y=L.go+15;}
  else if(m==='lobby'){L.code=0;L.head=27;L.rows=35;L.lvl=35;y=L.rows+MP_LH;L.msg=y+6;L.go=y+16;y=L.go+15;}
  else if(m==='mpres'){L.rows=0;y=4*12;L.msg=y+3;L.go=y+14;y=L.go+15;}
  const pad=8,dy=Math.round((44+BACK_Y-4)/2-(y-pad*2)/2-pad);L.top=-pad+dy;L.bot=y+pad+dy;
  for(const k of ['field','msg','go','rows','lvl','code','head','av'])if(L[k]!=null)L[k]+=dy;if(L.b)L.b=L.b.map(v=>v+dy);
  if(m==='mp')L.msg=L.bot+5;   // mesajul: sub card
  return L;
}
function mpRects(items){
  const L=mpLayout(),narrow=G.menu==='lobby'||G.menu==='mpres';let bi=0;
  return items.map(it=>it.label==='ÎNAPOI'?{it,x:W/2-48,y:BACK_Y,w:96,h:15}
    :it.field?{it,x:L.x,y:L.field+10,w:L.w,h:15}
    :it.mplvl?{it,x:L.x+L.w-MP_LW,y:L.lvl,w:MP_LW,h:MP_LH}
    :it.go?{it,x:narrow?Math.round(W/2-MP_BW/2):L.x,y:L.go,w:narrow?MP_BW:L.w,h:15}
    :{it,x:L.x,y:L.b[bi++],w:L.w,h:15});
}
const mpTitle=()=>({mp:'MULTIPLAYER',mpcode:'INTRĂ ÎN CAMERĂ',lobby:'CAMERA',mpres:'CLASAMENT'}[G.menu]);
const mpTiny=(s,y,col)=>tinyTxt(s,Math.round(W/2-tinyW(s)/2),y,col);
function drawMpPage(){
  const L=mpLayout(),m=G.menu;
  txtCute(mpTitle(),W/2,14,3,'#e8323e','#000000');
  uiBox(L.x-20,L.top,L.w+40,L.bot-L.top);   // loc și pentru săgeată
  if(m==='mp')drawMpMe(W/2,L.av+48);
  if(m==='lobby'){   // codul, jucătorii, nivelul
    txt('CODUL:',W/2-4,L.code+4,'#8a84a8',1,'r',null);txt(MP.code,W/2+2,L.code,'#ffd23f',2,'l','#000');
    ctx.fillStyle='#2e2a48';ctx.fillRect(L.x,L.code+19,L.w,1);
    tinyTxt('JUCĂTORI',L.x+2,L.head,'#8a84a8');tinyTxt('NIVEL',L.x+L.w-MP_LW,L.head,'#8a84a8');
    const ids=Object.keys(MP.players).sort((a,b)=>MP.players[a].col-MP.players[b].col);
    for(let i=0;i<MP_MAX;i++){const y=L.rows+i*12+2,uid=ids[i],pl=uid&&MP.players[uid];
      if(!pl){txt('LOC LIBER',L.x+14,y+1,'#4a4466',1,'l',null);continue;}
      ctx.fillStyle=MP_COLS[pl.col]||'#ffffff';ctx.fillRect(L.x+2,y+1,7,7);
      txt(pl.name,L.x+14,y+1,uid===mpMe()?'#ffffff':'#d8e4f0',1,'l',null);
      if(uid===MP.host)tinyTxt('GAZDĂ',L.x+MP_PW-tinyW('GAZDĂ'),y+2,'#ffd23f');}
  }
  if(m==='mpres'){   // locul, numele, timpul
    MP.res.forEach((o,i)=>{const y=L.rows+i*12;txt(String(i+1),L.x+2,y+1,i?'#d8e4f0':'#ffd23f',1,'l',null);
      ctx.fillStyle=o.col;ctx.fillRect(L.x+12,y+1,5,7);txt(o.name,L.x+22,y+1,'#ffffff',1,'l',null);
      txt(o.fin!=null?raceTime(o.fin):'-',L.x+L.w-2,y+1,o.fin!=null?'#7fff7f':'#8a84a8',1,'r',null);});
  }
  const col=MP.msg==='...'?'#7fff7f':'#ff6a72';
  if(MP.msg&&m==='mp'){const tw=tinyW(MP.msg);uiBox(Math.round(W/2-tw/2)-6,L.msg,tw+12,13);mpTiny(MP.msg,L.msg+5,col);}   // mic, sub card
  else if(MP.msg&&L.msg!=null)mpTiny(MP.msg,L.msg,col);
  else if(m==='lobby'&&mpCount()<2)mpTiny('AȘTEAPTĂ ÎNCĂ UN JUCĂTOR',L.msg,'#9fe8ff');   // singur: de ce nu pornește
  contPlace();
}
// Caracterul tău, mare, cu numele dedesubt (aici va veni avatarul)
const MP_ME={x:0,y:0,w:12,h:20,big:true,face:1,anim:0,idle:0,airT:99,landT:99,landK:-1,lvy:0,alpha:1,inv:0,onGround:true,vx:0,vy:0,lean:0,pound:0,butt:0,glide:false,gT:0,dead:false};
function drawMpMe(cx,fy){
  const p=MP_ME,old=ctx;p.idle=IDLE_WAIT+1+G.t%BREATH_T;p.x=REM_FX-p.w/2;p.y=REM_FY-p.h;   // respiră
  REM_G.setTransform(1,0,0,1,0,0);REM_G.clearRect(0,0,REM_W,REM_H);
  ctx=REM_G;try{drawPlayer(0,p,{gold:goldSkinOn()});}finally{ctx=old;}
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.fillRect(cx-13,fy-1,26,2);ctx.fillRect(cx-9,fy+1,18,1);   // umbra
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(REM_CV,cx-REM_FX*2,fy-REM_FY*2,REM_W*2,REM_H*2);ctx.imageSmoothingEnabled=sm;
  txt(mpName(),cx,fy+5,'#ffffff',1,'c',null);
}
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
