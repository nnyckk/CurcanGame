'use strict';
// ===== MULTIPLAYER: paginile din meniu (MULTIPLAYER, codul, camera, clasamentul) =====
const MP_ERR={'mp-off':'MULTIPLAYERUL NU E PREGĂTIT','mp-none':'CAMERA NU EXISTĂ','mp-full':'CAMERA E PLINĂ','mp-started':'CURSA A ÎNCEPUT DEJA',
  'mp-busy':'NU A MERS. ÎNCEARCĂ DIN NOU.','PERMISSION_DENIED':'NU AI VOIE AICI','auth/network-request-failed':'FĂRĂ INTERNET'};
const mpErr=e=>MP_ERR[e&&e.code]||(e&&String(e.message||'').includes('ermission')?MP_ERR.PERMISSION_DENIED:'NU A MERS. ÎNCEARCĂ DIN NOU.');
const MP_FW=200;
MENU.mp=[
  {label:'FĂ O CAMERĂ',act:()=>mpDo(async()=>{await mpCreate();openLobby();})},
  {label:'INTRĂ CU UN COD',act:()=>openMpCode()},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.mpcode=[
  {label:'CODUL CAMEREI',field:'mc',act:()=>contFocus('mc')},
  {label:'INTRĂ',go:1,off:()=>MP.busy||contInput('mc').value.length!==4,act:()=>mpDo(async()=>{await mpJoin(contInput('mc').value);openLobby();})},
  {label:'ÎNAPOI',act:()=>menuBack()}];
MENU.lobby=[
  {label:'',mplvl:1,off:()=>!mpIsHost(),lr:d=>mpLvlStep(d),act:()=>mpLvlStep(1)},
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
function mpLayout(){
  const m=G.menu,L={x:Math.round(W/2-MP_FW/2)};let y=0;
  if(m==='mp'){L.b=[0,19];y=34;}
  else if(m==='mpcode'){L.field=0;y=31;L.msg=y+2;L.go=y+14;y=L.go+15;}
  else if(m==='lobby'){L.code=0;L.rows=24;y=L.rows+4*12;L.lvl=y+4;L.msg=L.lvl+19;L.go=L.msg+12;y=L.go+15;}
  else if(m==='mpres'){L.rows=0;y=4*12;L.msg=y+2;L.go=y+14;y=L.go+15;}
  if(m==='mp'){L.msg=y+2;y+=10;}
  const pad=8,dy=Math.round((44+BACK_Y-4)/2-(y-pad*2)/2-pad);L.top=-pad+dy;L.bot=y+pad+dy;
  for(const k of ['field','msg','go','rows','lvl','code'])if(L[k]!=null)L[k]+=dy;if(L.b)L.b=L.b.map(v=>v+dy);
  return L;
}
function mpRects(items){
  const L=mpLayout();let bi=0;
  return items.map(it=>it.label==='ÎNAPOI'?{it,x:W/2-48,y:BACK_Y,w:96,h:15}
    :it.field?{it,x:L.x,y:L.field+10,w:MP_FW,h:15}
    :it.mplvl?{it,x:L.x,y:L.lvl,w:MP_FW,h:15}
    :it.go?{it,x:L.x,y:L.go,w:MP_FW,h:15}
    :{it,x:L.x,y:L.b[bi++],w:MP_FW,h:15});
}
const mpTitle=()=>({mp:'MULTIPLAYER',mpcode:'INTRĂ ÎN CAMERĂ',lobby:'CAMERA',mpres:'CLASAMENT'}[G.menu]);
function drawMpPage(){
  const L=mpLayout(),m=G.menu;
  txtCute(mpTitle(),W/2,14,3,'#e8323e','#000000');
  uiBox(L.x-12,L.top,MP_FW+24,L.bot-L.top);
  if(m==='lobby'){   // codul, apoi cei din cameră
    txt('CODUL:',W/2-4,L.code+4,'#8a84a8',1,'r',null);txt(MP.code,W/2+2,L.code,'#ffd23f',2,'l','#000');
    ctx.fillStyle='#2e2a48';ctx.fillRect(L.x,L.code+18,MP_FW,1);
    const ids=Object.keys(MP.players).sort((a,b)=>MP.players[a].col-MP.players[b].col);
    for(let i=0;i<MP_MAX;i++){const y=L.rows+i*12,uid=ids[i],pl=uid&&MP.players[uid];
      if(!pl){txt('LOC LIBER',L.x+14,y+1,'#4a4466',1,'l',null);continue;}
      ctx.fillStyle=MP_COLS[pl.col]||'#ffffff';ctx.fillRect(L.x+2,y+1,7,7);
      txt(pl.name,L.x+14,y+1,uid===mpMe()?'#ffffff':'#d8e4f0',1,'l',null);
      if(uid===MP.host)txt('GAZDĂ',L.x+MP_FW-2,y+1,'#ffd23f',1,'r',null);}
  }
  if(m==='mpres'){   // locul, numele, timpul
    MP.res.forEach((o,i)=>{const y=L.rows+i*12;txt(String(i+1),L.x+2,y+1,i?'#d8e4f0':'#ffd23f',1,'l',null);
      ctx.fillStyle=o.col;ctx.fillRect(L.x+12,y+1,5,7);txt(o.name,L.x+22,y+1,'#ffffff',1,'l',null);
      txt(o.fin!=null?raceTime(o.fin):'-',L.x+MP_FW-2,y+1,o.fin!=null?'#7fff7f':'#8a84a8',1,'r',null);});
  }
  if(MP.msg&&L.msg!=null)txt(MP.msg,W/2,L.msg,MP.msg==='...'?'#7fff7f':'#ff6a72',1,'c','#000');
  else if(m==='lobby'&&mpCount()<2){const t='AȘTEAPTĂ ÎNCĂ UN JUCĂTOR';tinyTxt(t,Math.round(W/2-tinyW(t)/2),L.msg+2,'#9fe8ff');}   // singur: de ce nu pornește
  contPlace();
}
// Nivelul ales: gazda îl schimbă cu ← →
function drawMpLevel(b,it,on){
  const {x,y,w,h}=b,host=mpIsHost(),hl=host&&on;
  if(hl)uiBox(x,y,w,h,'#e8323e','#ffffff','#ff6a72','#a01822');else uiBox(x,y,w,h);
  txt('NIVEL: '+(RACE_NAMES[MP.level]||MP.level),x+w/2,y+4,hl?'#ffffff':'#d8e4f0',1,'c',hl?'#7a0a10':null);
  if(host){txt('<',x+6,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);txt('>',x+w-11,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);}
}
