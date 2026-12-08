'use strict';
// ===== MINI-JOCUL DIN CAFENEA: PRINDE ȘORICELUL =====
// Un șoricel fuge pe podea; îi sari în cap și scapă premiul pe jos
const MOUSE_HOLE=150,MOUSE_T=600,MOUSE_FLOOR=CAFE_FLOOR*TS;   // gaura (față de cameră), 10 secunde
const MOUSE_ROWS=[["...........ee...","......gggggggg..","....gggggggggkg.","ttt.gggggggggggp","...tgddddddddgg.",".....f......f..."],
  ["...........ee...","......gggggggg..","....gggggggggkg.","ttt.gggggggggggp","...tgddddddddgg.","......f....f...."]];   // lunguieț, 16 px
const MOUSE_PAL={e:'#e8a0a8',g:'#9a9aa8',d:'#7a7a88',k:'#1a1a1a',p:'#ff8aa0',t:'#c8909a',f:'#d8a0a8'};
const MOUSE_SPR={r:MOUSE_ROWS.map(r=>mkSprite(r,MOUSE_PAL,false)),l:MOUSE_ROWS.map(r=>mkSprite(r,MOUSE_PAL,true))};
// După salut: iese din gaură când nu te aștepți
function mouseStart(c){c.mg={prize:Math.random()<0.15?SLOT_2UP:cafePower(),ph:'wait',t:0,wait:120+(Math.random()*300|0),left:MOUSE_T,x:c.a*TS+MOUSE_HOLE-8,yo:0,vy:0,dir:1,turnT:30,dash:0,pvy:0,gone:false};}
function updateMouse(c){
  if(!c.mg&&!c.done&&c.met&&!G.talk)mouseStart(c);
  const m=c.mg,p=player;if(!m)return;m.t++;
  const base=c.a*TS,minX=base+CAFE_L+4,maxX=base+CAFE_R-19,hole=base+MOUSE_HOLE-8;
  if(m.ph==='wait'){if(!G.talk&&m.t>=m.wait){m.ph='run';m.t=0;sfx.alert();popup('PRINDE-L!',c.npcX+OLD_W/2,CAFE_FLOOR*TS-OLD_H-12,'#ffd23f');}return;}
  if(m.ph==='caught'){mouseDrop(c,m,minX+8,maxX+8);return;}
  if(m.ph==='done')return;
  // Săritura mică
  m.vy+=0.3;m.yo=Math.min(0,m.yo+m.vy);if(m.yo===0)m.vy=0;
  // Fuge înapoi în gaură
  if(m.ph==='home'){const d=hole-m.x;if(d)m.dir=Math.sign(d);m.x+=Math.sign(d)*Math.min(3.2,Math.abs(d));
    if(Math.abs(d)<1){m.ph='done';m.gone=true;c.res=SLOT_NONE;slotPrize();}return;}
  if(G.talk)return;
  if(--m.left<=0){m.ph='home';popup('A SCĂPAT!',m.x+8,MOUSE_FLOOR-16,'#ff7a7a');sfx.nope();return;}
  if(m.left%60===0)m.left<=180?sfx.blip():sfx.tick();
  // Fuge de curcan; prins la perete, țâșnește pe lângă el
  const px=p.x+p.w/2,mx=m.x+8,near=Math.abs(px-mx)<56&&p.y+p.h>MOUSE_FLOOR-56;let sp=1.5;
  if(m.dash>0){m.dash--;sp=3.2;}
  else if(near){m.dir=px<mx?1:-1;sp=2.6;if(m.yo===0&&Math.random()<0.04)m.vy=-2.4;
    if((m.x<=minX&&m.dir<0)||(m.x>=maxX&&m.dir>0)){m.dir=-m.dir;m.dash=36;}}
  else if(--m.turnT<=0){m.dir=Math.random()<0.5?-1:1;m.turnT=40+(Math.random()*60|0);}
  m.x+=m.dir*sp;
  if(m.x<minX){m.x=minX;m.dir=1;}if(m.x>maxX){m.x=maxX;m.dir=-1;}
  // Prins: curcanul cade peste el
  const pb=p.y+p.h,top=MOUSE_FLOOR-6+m.yo;
  if(!p.dead&&(p.vy>0||m.pvy>0)&&p.x+p.w>m.x+1&&p.x<m.x+15&&pb>=top-2&&pb<=top+7){
    m.ph='caught';m.t=0;p.vy=-4.5;sfx.stomp();sfx.pop();
    m.drop={x:m.x+8,y:top-4,vx:(px<m.x+8?1:-1)*0.8,vy:-3.2};   // premiul sare din el
    popup('PRINS!',m.x+8,MOUSE_FLOOR-18,'#7fff7f');sparkle(m.x+8,top);}
  m.pvy=p.vy;
}
// Premiul cade pe podea; îl iei când treci prin el
function mouseDrop(c,m,x0,x1){
  const d=m.drop,p=player,fl=MOUSE_FLOOR-6;if(!d)return;
  if(d.y<fl||d.vy<0){d.vy+=0.25;d.x=clamp(d.x+d.vx,x0,x1);d.y=Math.min(fl,d.y+d.vy);if(d.y===fl){d.vy=0;d.vx=0;}}
  if(m.t>10&&!p.dead&&p.x<d.x+5&&p.x+p.w>d.x-5&&p.y+p.h>d.y-6&&p.y<d.y+6){c.res=m.prize;slotPrize();m.ph='done';m.drop=null;}
}
function mouseTalk(c){
  if(c.done){openTalk([CAFE_BYE]);return;}
  if(!c.mg||c.mg.ph==='wait')openTalk(['ȘȘȘ... STAI LA PÂNDĂ!']);
}
// Din gaură se văd doar ochii: clipesc și se uită stânga-dreapta
const HOLE_IN=[5,9,11,11,11,11,11,11,11];
function drawMousePeek(hx,fy,t){
  if(t>=70||(t>=26&&t<30)||(t>=56&&t<59))return;
  const dx=t>=12&&t<22?-1:t>=36&&t<48?1:0;ctx.fillStyle='#fff2c0';ctx.fillRect(hx-2+dx,fy-5,1,1);ctx.fillRect(hx+1+dx,fy-5,1,1);
}
// Gaura din perete, șoricelul, numărătoarea
function drawMouse(cx){
  const c=cafe,x0=Math.round(c.a*TS-cx);if(x0>W||x0+CAFE_W*TS<0)return;
  const m=c.mg,hx=x0+MOUSE_HOLE,fy=MOUSE_FLOOR;
  const n=HOLE_IN.length;ctx.fillStyle='#2a1a12';HOLE_IN.forEach((w,j)=>ctx.fillRect(hx-(w>>1)-1,fy-n+j-1,w+2,2));
  ctx.fillStyle='#0a0604';HOLE_IN.forEach((w,j)=>ctx.fillRect(hx-(w>>1),fy-n+j,w,1));
  // Înainte de joc: din când în când se uită afară
  if(!m&&!c.done)drawMousePeek(hx,fy,G.t%240);else if(m&&m.ph==='wait')drawMousePeek(hx,fy,G.t%120);
  if(!m||m.gone||m.ph==='wait')return;
  const mv=m.ph==='run'||m.ph==='home',img=MOUSE_SPR[m.dir>0?'r':'l'][mv?(G.t>>2)%2:0],x=Math.round(m.x-cx),y=fy-6+Math.round(m.yo);
  ctx.drawImage(img,x,y);
  if(m.drop){const d=m.drop,bob=d.vy===0&&d.y>=MOUSE_FLOOR-6?((G.t>>4)%2):0;glow(d.x-cx,d.y-1,10,'255,230,150',0.35);drawPrizeSmall(m.prize,Math.round(d.x-cx),Math.round(d.y-bob));}
  if(m.ph==='caught'||m.ph==='done'){for(let k=0;k<2;k++){const a=G.t*0.15+k*Math.PI;ctx.fillStyle='#ffe680';ctx.fillRect(Math.round(x+11+Math.cos(a)*5),Math.round(y-3+Math.sin(a)*1.5),1,1);}}   // amețit
  if(m.ph==='run'){const s=Math.ceil(m.left/60);txt(String(s),x0+((CAFE_L+CAFE_R)>>1),66,s<=3?'#ff5a5a':'#ffd23f',3,'c','#000000');}
}
