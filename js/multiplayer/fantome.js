'use strict';
// ===== MULTIPLAYER: curcanii celorlalți jucători =====
// Se văd cu puțin în urmă, între ultimele două poze primite; întârzierea se potrivește după cum vin pozele fiecăruia
const REM={},REM_W=56,REM_H=48,REM_FX=28,REM_FY=40;
// Poza trimisă: listă de numere, în ordinea asta
const POSE_K=['x','y','f','fm','vx','vy','og','pd','bt','gl','d','iv','st','a','pr','t'];
const poseObj=a=>{if(!Array.isArray(a))return a;const o={};POSE_K.forEach((k,i)=>{o[k]=a[i];});return o;};
const [REM_CV,REM_G]=mkCanvas(REM_W,REM_H);
function remClear(){for(const k in REM)delete REM[k];}
function remDrop(uid){delete REM[uid];}
function remSnap(uid,s){
  s=poseObj(s);if(!s||uid===mpMe())return;
  const r=REM[uid]||(REM[uid]={buf:[],lag:lagNew(),s:null,area:0,cool:0,
    p:{x:0,y:0,w:10,h:13,fx:0,fy:0,face:1,anim:0,idle:0,airT:99,landT:99,landK:-1,lvy:0,alpha:1,inv:0,onGround:true,vx:0,vy:0,lean:0,pound:0,butt:0,glide:false,gT:0,dead:false,big:false}});
  r.p.uid=uid;lagAdd(r.lag,s.t);r.buf.push(s);if(r.buf.length>12)r.buf.shift();
}
// Poza de acum: interpolată (sare direct la reapariție / schimbarea zonei)
function remAt(r){
  const b=r.buf;if(!b.length)return null;const t=mpNow()-lagDelay(r.lag,1000/60*MP_SEND);
  if(t<=b[0].t)return {s:b[0],x:b[0].x,y:b[0].y};
  for(let i=b.length-1;i>0;i--){const A=b[i-1],B=b[i];if(A.t>t)continue;if(t>B.t)break;
    const k=B.t>A.t?clamp((t-A.t)/(B.t-A.t),0,1):1,jump=Math.abs(B.x-A.x)>64||Math.abs(B.y-A.y)>64||A.a!==B.a;
    if(jump)return k<0.5?{s:A,x:A.x,y:A.y}:{s:B,x:B.x,y:B.y};
    return {s:k<0.5?A:B,x:A.x+(B.x-A.x)*k,y:A.y+(B.y-A.y)*k};}
  // după ultima poză: continuă puțin cu viteza ei, ca să nu înghețe
  const L=b[b.length-1];if(L.d)return {s:L,x:L.x,y:L.y};const dt=Math.min(150,t-L.t)/16.7;
  return {s:L,x:L.x+(L.vx||0)/10*dt,y:L.y+(L.og?0:clamp((L.vy||0)/10,-2,2)*dt)};
}
// O dată pe cadru: poza și cronometrele animației, refăcute local
function remTick(){
  for(const uid in REM){
    const r=REM[uid],q=remAt(r);if(!q)continue;
    const p=r.p,s=q.s,big=s.fm>0,w=big?12:10,h=big?20:13,dx=q.x-p.fx;
    p.fx=q.x;p.fy=q.y;p.w=w;p.h=h;p.x=q.x-w/2;p.y=q.y-h;p.big=big;p.fire=s.fm===2;p.ice=s.fm===3;p.wind=s.fm===4;
    p.face=s.f||1;p.vx=(s.vx||0)/10;p.vy=(s.vy||0)/10;
    const was=p.onGround;p.onGround=!!s.og;
    const here=r.area===raceArea();
    if(p.onGround){if(!was){p.landT=0;p.landK=p.lvy<SOFT_VY?-1:clamp((p.lvy-2.5)/4.5,0,1);
        if(here&&(p.pound<0||s.bt)){poundDust(p.fx,p.fy);remLoud(p.fx,()=>sfx.pound(),0.6);}else if(here&&p.lvy>3)dust(p.fx,p.fy,4);}   // praful aterizării / al loviturii
      else if(p.landT<99)p.landT++;p.anim+=Math.abs(dx)*0.22;
      if(here&&Math.abs(p.vx)>0.3&&Math.sign(p.vx)!==p.face&&G.t%4===0)dust(p.fx,p.fy,1);}   // se întoarce din fugă
    else{p.airT=was?0:Math.min(99,p.airT+1);p.lvy=p.vy;if(was&&p.vy<-1&&r.area===raceArea())remLoud(p.fx,()=>sfx.jump(),0.5);}   // a sărit: se aude, mai încet
    p.idle=p.onGround&&Math.abs(p.vx)<=0.1?p.idle+1:0;
    p.pound=s.pd>0?(p.pound>0?Math.max(1,p.pound-1):POUND_HANG):s.pd<0?-1:0;
    p.butt=s.bt?5:0;const wg=p.glide;p.glide=!!s.gl;p.gT=p.glide?(wg?p.gT+1:0):0;
    if(s.d&&!p.dead&&r.area===raceArea())remLoud(p.fx,()=>(s.d===2?sfx.splash:sfx.hurt)(),0.6);   // a murit / a căzut în apă
    p.dead=!!s.d;p.drown=s.d===2;p.inv=s.iv?G.t:0;   // clipește ca al tău
    if(s.st===1&&p.onGround){p.landT=0;p.landK=1;}   // turtit
    if(s.st===2&&G.t%5===0)raceSmoke(p);   // ars
    r.s=s;r.area=s.a|0;if(r.cool>0)r.cool--;
  }
}
const remCol=uid=>{const pl=MP.players[uid];return pl?MP_COLS[pl.col]||'#ffffff':'#ffffff';};
const remSeen=(r,cx)=>!!r.s&&r.area===raceArea()&&r.p.fx-cx>-40&&r.p.fx-cx<W+40;
// Curcanul lui, cu avatarul lui, puțin transparent
function drawRemotes(cx){
  if(!G.race)return;
  for(const uid in REM){
    const r=REM[uid],p=r.p;if(!remSeen(r,cx)||!MP.players[uid])continue;
    const ox=p.x,oy=p.y,old=ctx;p.x=REM_FX-p.w/2;p.y=REM_FY-p.h;
    REM_G.setTransform(1,0,0,1,0,0);REM_G.clearRect(0,0,REM_W,REM_H);
    ctx=REM_G;try{drawPlayer(0,p,{av:avSets(MP.players[uid].av)});}finally{ctx=old;p.x=ox;p.y=oy;}
    ctx.globalAlpha=0.85;ctx.drawImage(REM_CV,Math.round(p.fx-cx-REM_FX),Math.round(p.fy-REM_FY));ctx.globalAlpha=1;
    raceStunFx(p,r.s.st,cx);
  }
}
// Numele deasupra capului (după umbra nopții)
function drawRemoteTags(cx){
  if(!G.race)return;
  for(const uid in REM){const r=REM[uid],p=r.p,pl=MP.players[uid];if(!remSeen(r,cx)||!pl||p.dead)continue;
    const s=String(pl.name).toUpperCase(),x=Math.round(p.fx-cx-tinyW(s)/2),y=Math.round(p.y-9);
    tinyTxt(s,x+1,y+1,'#000000');tinyTxt(s,x,y,remCol(uid));}
}
// În afara ecranului: o săgeată pe margine, cu numele
function drawRemoteArrows(){
  const cx=Math.floor(cam.x),a=raceArea();
  for(const uid in REM){const r=REM[uid],p=r.p,pl=MP.players[uid];if(!r.s||!pl||r.area!==a||p.dead)continue;
    const sx=p.fx-cx;if(sx>=0&&sx<=W)continue;
    const left=sx<0,y=clamp(Math.round(p.fy-cam.y-12),22,H-20),col=remCol(uid),s=String(pl.name).toUpperCase();
    ctx.fillStyle=col;for(let i=0;i<4;i++)ctx.fillRect(left?3+i:W-4-i,y-i,1,1+i*2);   // vârful spre margine
    tinyTxt(s,left?9:W-9-tinyW(s),y-2,col);}
}
