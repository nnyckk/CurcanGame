'use strict';
// ===== IARNA: lacurile înghețate =====
// Fiecare tile de gheață strânge „crăpături” cât timp
const ICE_CRACK_T=120,ICE_HEAL=0.6,ICE_REFREEZE_T=300,ICE_ACC=0.15,ICE_FRICTION=0.07;
let iceCrack=new Float32Array(0),iceHole=new Int16Array(0),iceTouch=new Int32Array(0);
// Stratul de gheață de pe blocuri (din editor): alunecă, nu se sparge
let slickSet=new Set();
const slickK=(x,y)=>(y+32)*8192+x;
const onSlick=(tx,ty)=>slickSet.size>0&&slickSet.has(slickK(tx,ty))&&tileAt(tx,ty)!=='.';
function onIce(e){if(!e.onGround)return false;if(e.plat)return !!e.plat.ice;const tx=Math.floor((e.x+e.w/2)/TS),ty=Math.floor((e.y+e.h+1)/TS);return tileAt(tx,ty)==='I'||onSlick(tx,ty);}
function iceUnder(e){const ty=Math.floor((e.y+e.h+1)/TS),out=[];
  for(let tx=Math.floor(e.x/TS);tx<=Math.floor((e.x+e.w-1)/TS);tx++)if(tileAt(tx,ty)==='I')out.push(tx);return out;}
function iceStage(tx){const c=iceCrack[tx]/ICE_CRACK_T;return c>0.8?3:c>0.5?2:c>0.2?1:0;}
function stepOnIce(under){
  let brk=false;
  for(const tx of under){const s0=iceStage(tx);iceCrack[tx]++;iceTouch[tx]=G.frame;
    if(iceStage(tx)>s0)sfx.crack();
    if(iceCrack[tx]>=ICE_CRACK_T)brk=true;}
  // Se sparge tot ce e sub picioare deodată
  if(brk){for(const tx of under)breakIce(tx,true);sfx.iceBreak();achIceFall();}
}
// quiet: fără sunet
function breakIce(tx,quiet){
  if(G.race&&!WORLD.replay)worldEmit({k:'ice',x:tx});
  grid[12][tx]='.';iceCrack[tx]=0;iceHole[tx]=ICE_REFREEZE_T;
  for(let i=0;i<7;i++)parts.push({x:tx*TS+2+Math.random()*12,y:12*TS+1,vx:(Math.random()-0.5)*2.4,vy:-1.5-Math.random()*2,g:0.25,life:30,max:30,col:i%2?'#ffffff':'#bfe6f8',s:2,edge:'#7ab0d0'});
  if(!quiet)sfx.iceBreak();
}
function updateIce(){
  if(G.race)worldIceSteps();   // crapă și sub ceilalți
  for(let tx=0;tx<cols;tx++){
    if(iceCrack[tx]>0&&iceTouch[tx]!==G.frame)iceCrack[tx]=Math.max(0,iceCrack[tx]-ICE_HEAL);
    if(iceHole[tx]>0&&--iceHole[tx]===0){
      // Nu îngheață peste curcan cât timp e chiar în gaură
      const box={x:tx*TS,y:12*TS,w:TS,h:ICE_SLAB};
      if(!player.dead&&overlap(player,box))iceHole[tx]=1;
      else{grid[12][tx]='I';
        for(let i=0;i<5;i++)parts.push({x:tx*TS+2+Math.random()*12,y:12*TS-1-Math.random()*3,vx:0,vy:-0.3,g:0,life:20,max:20,col:'#ffffff',s:1});
        if(tx*TS>cam.x-TS&&tx*TS<cam.x+W)sfx.freeze();}
    }
  }
}
// Stratul de pe blocuri: marginea de jos în valuri; spre lac se îngroașă cât placa lui, la capete se subțiază
let slickCache=new Map();
function slickInit(m){slickSet=new Set((m.slick||[]).map(([x,y])=>slickK(x,y)));slickCache=new Map();}
// Fâșia de gheață, lată de w px: mid = grosimea medie, amp = cât de tare unduiește; sL/sR: 'lake' (se îngroașă), 'end' (se subțiază)
function iceStrip(w,X0,yk,sL,sR,mid,amp){
  const [cv,g]=mkCanvas(w,ICE_SLAB);
  for(let i=0;i<w;i++){const X=X0+i;
    let t=mid+(Math.sin(X*0.41)*1.2+Math.sin(X*0.17+1.3)*0.9)*amp;
    for(const [s,d] of [[sL,i],[sR,w-1-i]]){if(s==='lake'&&d<6)t+=(ICE_SLAB-t)*(1-d/6);else if(s==='end')t=Math.min(t,2+d*0.8);}
    t=Math.max(2,Math.min(ICE_SLAB,Math.round(t)));
    for(let r=0;r<t;r++){g.fillStyle=ICE_ROWS[r===t-1?ICE_SLAB-1:Math.min(r,ICE_SLAB-2)];g.fillRect(i,r,1,1);}
    if(vhash(X,yk)%9===0&&t>3){g.fillStyle='#ffffff';g.fillRect(i,1,1,1);if(i<w-1)g.fillRect(i+1,2,1,1);}}   // luciu
  return cv;
}
// Blocul lovit: gheața de pe el se sparge în cioburi și nu mai revine
function slickBreak(tx,ty){
  if(!slickSet.delete(slickK(tx,ty)))return;
  for(const d of [-1,0,1])slickCache.delete(slickK(tx+d,ty));   // vecinii își refac capetele
  for(let i=0;i<8;i++)parts.push({x:tx*TS+2+Math.random()*12,y:ty*TS-1,vx:(Math.random()-0.5)*2.4,vy:-1.5-Math.random()*2,g:0.25,life:30,max:30,col:i%2?'#ffffff':'#bfe6f8',s:2,edge:'#7ab0d0'});
  sfx.iceBreak();
}
function slickImg(tx,ty){
  const k=slickK(tx,ty);let c=slickCache.get(k);if(c)return c;
  const side=d=>{const n=tileAt(tx+d,ty);return n==='I'?'lake':onSlick(tx+d,ty)?'':'end';};
  c=iceStrip(TS,tx*TS,ty,side(-1),side(1),5,1);slickCache.set(k,c);return c;
}
// Gheața de pe platforma care se mișcă sau cade: mai subțire, peste scândură
function drawPlatIce(p,x,y){if(!p.iceImg)p.iceImg=iceStrip(p.w,p.x0,Math.round(p.y0/TS),'end','end',3,0.6);ctx.drawImage(p.iceImg,x,y-1);}
function drawSlick(tx,ty,x,y){ctx.drawImage(slickImg(tx,ty),x,y);}
// Placa de gheață a lacului
const ICE_TEETH=[1,2,1,2,2,1,0];
function drawIce(cx,s,e,waveTop){
  for(let tx=s;tx<=e;tx++){const x=tx*TS-cx,y=12*TS;
    if(grid[12][tx]==='I'){
      ctx.drawImage(pickVar(tiles.Iv,tx,12),x,y);const st=iceStage(tx);if(st)ctx.drawImage(tiles.Icrack[st-1],x,y);
      const h=vhash(tx,5);
      for(let r=0;r<ICE_SLAB;r++){const len=ICE_TEETH[(r+h)%ICE_SLAB];if(!len)continue;ctx.fillStyle=ICE_ROWS[r];
        if(grid[12][tx+1]==='.')ctx.fillRect(x+TS,y+r,len,1);
        if(tx>0&&grid[12][tx-1]==='.')ctx.fillRect(x-len,y+r,len,1);}
    }else{
      const h=vhash(tx,9);if(h%3===0)continue;
      const bx=x+3+(h>>>4)%8,top=waveTop(bx+cx);
      ctx.fillStyle='#ffffff';ctx.fillRect(bx,top-1,4,1);ctx.fillStyle='#c4e6f6';ctx.fillRect(bx,top,4,1);ctx.fillStyle='#8cc4e2';ctx.fillRect(bx+1,top+1,2,1);
    }
  }
}
