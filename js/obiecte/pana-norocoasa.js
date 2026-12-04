'use strict';
// ===== PANA NOROCOASĂ: darul curcanului eliberat; zboară lângă tine și te apără o dată =====
const LUCKY_LINE='ȚINE PANA ASTA, ÎȚI VA PURTA NOROC!';
const LUCKY_ROWS=["...oo.","...wso","..wwsl","..wsml",".wsmo.",".so...","q....."],LUCKY_PAL={o:'#b8bec8',w:'#ffffff',l:'#e6e8ee',m:'#c4c8d2',s:'#8a8e98',q:'#5a5e68'};
const LUCKY_R=mkSprite(LUCKY_ROWS,LUCKY_PAL,false),LUCKY_L=mkSprite(LUCKY_ROWS,LUCKY_PAL,true);
const luckyAt=p=>({x:p.x+p.w/2-p.face*12,y:p.y-6,st:'follow'});   // direct lângă cap
function luckySnap(){const p=player;if(p&&p.lucky&&p.lucky.st!=='fly')p.lucky=luckyAt(p);}   // după ușă / gaură: deodată cu tine
// În spatele capului, la distanță fixă, plutind ușor
function updateLucky(){
  const p=player,l=p&&p.lucky;if(!l||p.dead)return;
  const tx=p.x+p.w/2-p.face*12,ty=p.y-6+Math.sin(G.t*0.08)*2,k=l.st==='fly'?0.08:0.12;
  if(l.st!=='fly'&&Math.hypot(tx-l.x,ty-l.y)>64){l.x=tx;l.y=ty;}   // peșteră, cafenea: vine cu tine
  l.x+=(tx-l.x)*k;l.y+=(ty-l.y)*k;
  if(l.st==='fly'&&Math.hypot(tx-l.x,ty-l.y)<4)l.st='follow';
  // Sclipiri galbene, rar
  l.tw=(l.tw||[]).filter(s=>--s.t>0);
  if(Math.random()<0.012){const a=Math.random()*TAU,r=Math.random()*8;l.tw.push({dx:Math.round(Math.cos(a)*r),dy:Math.round(Math.sin(a)*r),t:22});}
}
function drawLucky(cx){
  const p=player,l=p&&p.lucky;if(!l||p.dead)return;
  const x=Math.round(l.x-cx),y=Math.round(l.y);
  glow(x,y,9+Math.sin(G.t*0.05),'255,250,225',0.32);   // glow alb-auriu
  ctx.drawImage(p.face<0?LUCKY_L:LUCKY_R,x-3,y-3);
  for(const s of l.tw||[]){const k=s.t/22,r=k>0.3&&k<0.7?1:0,sx=x+s.dx,sy=y+s.dy;
    ctx.fillStyle='#ffe27a';ctx.fillRect(sx-r,sy,r*2+1,1);ctx.fillRect(sx,sy-r,1,r*2+1);ctx.fillStyle='#ffffff';ctx.fillRect(sx,sy,1,1);}
}
// O lovitură: pana se sparge ca sticla, tu rămâi cum erai
function luckySave(){
  player.inv=120;luckyBreak();G.shake=3;
}
// Se sparge: sunet de sticlă și cioburi (lovitură sau poarta de final)
function luckyBreak(){
  const p=player,l=p.lucky;if(!l)return;p.lucky=null;sfx.glass();
  for(let i=0;i<12;i++){const a=i/12*TAU;parts.push({x:l.x,y:l.y,vx:Math.cos(a)*1.4,vy:Math.sin(a)*1.2-1.2,g:0.12,life:30,max:30,col:i%4===0?'#ffe27a':i%2?'#ffffff':'#d8e0ea',s:1});}
}
