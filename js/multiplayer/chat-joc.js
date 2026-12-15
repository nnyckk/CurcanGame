'use strict';
// ===== MULTIPLAYER: chatul din cursă (Enter) și clasamentul (Tab) =====
const RC_SHOW=480,RC_FADE=60,RC_N=5,RC_LH=10,RC_W=200,RC_ST_EVERY=90;   // un mesaj stă 8 s; statisticile: din 1,5 în 1,5 s
const RC={on:false,stLast:''};
// Enter: deschizi chatul; cât scrii, curcanul stă
function rchatOpen(){
  if(RC.on||!MP.ref)return;RC.on=true;
  for(const k in keys)keys[k]=false;
  const i=contInput('rc');i.value='';i.style.display='block';rchatPlace();contFocus('rc');
}
function rchatClose(){if(!RC.on)return;RC.on=false;const i=contInput('rc');i.style.display='none';i.blur();}
// În câmp: Enter trimite (gol: doar închide), Esc închide
function rchatKey(e){
  const i=contInput('rc');
  if(e.key==='Enter'){e.preventDefault();if(i.value.trim()){mpSay('rc');if(i.value)return;}rchatClose();}   // prea repede: rămâne deschis
  else if(e.key==='Escape'){e.preventDefault();rchatClose();}
  else if(e.key==='Tab')e.preventDefault();
}
// Câmpul invizibil stă peste rândul de scris
function rchatPlace(){const r=cv.getBoundingClientRect(),sx=r.width/cv.width,sy=r.height/cv.height,s=contInput('rc').style,y=rchatBot()-13;
  s.left=(r.left+(OXV+4*KV)*sx)+'px';s.top=(r.top+(OYV+y*KV)*sy)+'px';s.width=(RC_W*KV*sx)+'px';s.height=(13*KV*sy)+'px';}
// Pe fiecare cadru din cursă
function rcTick(){
  if(RC.on&&(G.paused||!['play','dying','raceDone'].includes(G.state)))rchatClose();
  else if(pressed.Enter&&!G.paused&&['play','dying','raceDone'].includes(G.state))rchatOpen();
  // Mobii și punctele tale: la ceilalți, pentru Tab
  const R=G.race;if(R&&R.st&&MP.ref&&G.t%RC_ST_EVERY===0){R.st.s=G.score;const j=JSON.stringify(R.st);if(j!==RC.stLast){RC.stLast=j;MP.ref.child('w/s/'+mpMe()).set(R.st);}}
}
// Jos în stânga
const rchatBot=()=>VH-6;
function drawRaceChat(){
  const all=mpChat().filter(o=>o.name);   // anunțurile au locul lor, sus
  const list=RC.on?all.slice(-RC_N):all.filter(o=>G.t-(o.at||0)<RC_SHOW).slice(-RC_N);
  const line=(o,y,a)=>{const nm=o.name.toUpperCase()+': ',w=tinyW(nm+o.s)+6;ctx.globalAlpha=a;
    ctx.fillStyle='rgba(0,0,0,0.5)';ctx.fillRect(4,y,w,RC_LH-1);tinyTxt(nm,7,y+2,o.col);tinyTxt(o.s,7+tinyW(nm)+1,y+2,'#ffffff');ctx.globalAlpha=1;};
  const fade=o=>RC.on?1:Math.min(1,(RC_SHOW-(G.t-(o.at||0)))/RC_FADE);
  let y=rchatBot();
  if(RC.on){y-=13;const i=contInput('rc'),v=i.value,pos=i.selectionStart!=null?[...v.slice(0,i.selectionStart)].length:[...v].length;
    uiBox(4,y,RC_W,13,'rgba(18,14,32,0.85)','#ffd23f','#1c1730','#0a0814');
    tinyTxt('SPUNE:',8,y+4,'#ffd23f');const tx=8+tinyW('SPUNE:')+4;tinyTxt(v,tx,y+4,'#ffffff');
    if((G.t>>4)%2===0){ctx.fillStyle='#ffd23f';ctx.fillRect(tx+tinyW([...v].slice(0,pos).join(''))+(pos?1:0),y+3,1,7);}
    if(G.t-MP.slow<60){const s='AȘTEAPTĂ PUȚIN';tinyTxt(s,4+RC_W-4-tinyW(s),y-8,'#ff6a72');}
    y-=2;}
  for(let j=list.length-1;j>=0;j--){y-=RC_LH;line(list[j],y,fade(list[j]));}
}
// Tab: clasamentul cu tot ce contează despre fiecare
const RC_TAB_W=300;
function drawRaceTab(){
  if(!keys.Tab||RC.on||!G.race)return;
  const rk=raceRank(),me=mpMe(),x=Math.round(W/2-RC_TAB_W/2),h=32+rk.length*14,y=Math.round(VH/2-h/2);   // centrat pe ecran
  uiBox(x,y,RC_TAB_W,h);
  txt('CLASAMENT',W/2,y+6,'#ffd23f',1,'c','#000');
  const C={nr:x+10,col:x+22,name:x+34,cup:x+160,mob:x+206,pts:x+254,ping:x+RC_TAB_W-10},hy=y+20;
  tinyTxt('#',Math.round(C.nr-tinyW('#')/2),hy,'#8a84a8');tinyTxt('JUCĂTOR',C.name,hy,'#8a84a8');
  for(const [k,s] of [['cup','TROFEE'],['mob','MOBI'],['pts','PUNCTE'],['ping','PING']])tinyTxt(s,C[k]-tinyW(s),hy,'#8a84a8');
  ctx.fillStyle='#2e2a48';ctx.fillRect(x+6,hy+7,RC_TAB_W-12,1);
  rk.forEach((o,j)=>{const ry=hy+11+j*14,pl=MP.players[o.uid]||{},mine=o.uid===me,st=mine?Object.assign({},G.race.st,{s:G.score}):MP.stats[o.uid]||{};
    if(mine){ctx.fillStyle='rgba(255,255,255,0.08)';ctx.fillRect(x+6,ry-2,RC_TAB_W-12,12);}
    txt(String(j+1),C.nr,ry,j?'#d8e4f0':'#ffd23f',1,'c',null);
    ctx.fillStyle=o.col;ctx.fillRect(C.col,ry,7,7);
    txt(String(o.name||''),C.name,ry,o.fin!=null?'#7fff7f':mine?'#ffffff':'#d8e4f0',1,'l',null);   // verde: a sosit
    const cups=String(pl.win|0);drawMpCup(C.cup-tinyW(cups)-8,ry+1);txt(cups,C.cup,ry,'#ffd23f',1,'r',null);
    txt(String(st.k|0),C.mob,ry,'#ffffff',1,'r',null);txt(String(st.s|0),C.pts,ry,'#ffffff',1,'r',null);
    const ms=Math.min(999,(mine&&MP.ping)||pl.ms|0);txt(ms>0?String(ms):'-',C.ping,ry,ms<=0?'#8a84a8':ms<80?'#7fff7f':ms<150?'#ffd23f':'#ff6a72',1,'r',null);});
}
