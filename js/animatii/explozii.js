'use strict';
// ===== EXPLOZIILE =====
// Scântei puține și mici, 3 cioburi care cad pe jos (unul de alamă)
function boomBits(x,y){
  for(let i=0;i<6;i++){const a=Math.random()*TAU,s=1+Math.random()*1.8;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,g:0.1,life:18+(Math.random()*10|0),max:28,col:['#fff3a0','#ffb02a','#ff5a1a'][i%3],s:1});}
  for(let i=0;i<3;i++){const a=-Math.PI/2+(Math.random()-0.5)*2.4,s=1.6+Math.random()*1.6;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:0.16,life:50,max:50,col:i===0?'#ffd070':'#2c2c40',edge:i===0?'#8a5a10':'#0b0b14',s:1,land:1});}
}
function boomRing(x,y,r,col){ctx.fillStyle=col;const n=Math.max(8,Math.round(r*6));for(let i=0;i<n;i++){const a=i/n*TAU;ctx.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r),1,1);}}
// Fulger, inel cât raza (38), minge de foc care urcă, puțin fum
function drawBoom(b,cx){
  const t=b.t,x=Math.round(b.x-cx),y=Math.round(b.y);
  for(const s of b.smoke){ctx.globalAlpha=Math.min(1,s.life/(s.max*0.5));pcirc(ctx,s.x-cx,s.y,Math.round(s.r),'#4a4048');pcirc(ctx,s.x-cx-1,s.y-1,Math.max(1,Math.round(s.r*0.6)),'#6e6268');ctx.globalAlpha=1;}
  if(t<12){const k=t/12,r=Math.round(38*(1-(1-k)*(1-k)));ctx.globalAlpha=1-k;boomRing(x,y,r,'#fff6c8');boomRing(x,y,r-1,'#ffd23f');ctx.globalAlpha=1;}
  if(t<2){pcirc(ctx,x,y,15,'#ffffff');ctx.fillStyle='#fff3a0';for(let i=0;i<8;i++){const a=i/8*TAU+0.2;for(let d=16;d<27;d++)ctx.fillRect(Math.round(x+Math.cos(a)*d),Math.round(y+Math.sin(a)*d),1,1);}return;}
  if(t<18){const k=(t-2)/16,R=Math.round(11+17*Math.sin(Math.min(1,k*1.6)*Math.PI/2)*(1-k*0.35)),up=Math.round(k*5),outer=k<0.6?'#e8401a':'#a83020';
    for(let i=0;i<9;i++){const a=i/9*TAU+b.seed;pcirc(ctx,x+Math.cos(a)*R*0.72,y-up+Math.sin(a)*R*0.72,Math.max(2,R*0.36|0),outer);}
    pcirc(ctx,x,y-up,R,outer);pcirc(ctx,x,y-up-1,R*0.72|0,'#ff9a1a');
    if(k<0.75)pcirc(ctx,x,y-up-2,Math.max(1,R*0.45*(1-k)|0),'#fff3a0');
    if(k<0.3)pcirc(ctx,x,y-up-2,Math.max(1,R*0.2|0),'#ffffff');}
}
function stepBoom(b){
  b.t++;if(b.t===7)for(let i=0;i<4;i++){const a=i/4*TAU+0.4;b.smoke.push({x:b.x+Math.cos(a)*7,y:b.y+Math.sin(a)*4-3,vx:Math.cos(a)*0.25,vy:-0.3-Math.random()*0.2,r:3+Math.random()*1.5,life:28,max:28});}
  for(const s of b.smoke){s.x+=s.vx;s.y+=s.vy;s.vx*=0.96;s.r+=0.07;s.life--;}b.smoke=b.smoke.filter(s=>s.life>0);
}
// Urma arsă de pe sol: se stinge încet
function drawScorches(cx){for(const s of scorches){const a=1-s.t/200,x=Math.round(s.x-cx);if(x<-20||x>W+20)continue;ctx.globalAlpha=a;ctx.fillStyle='#2a1c16';
  for(const [w,dy] of [[10,0],[14,1],[8,2]])ctx.fillRect(x-(w>>1),s.y+dy,w,1);ctx.globalAlpha=1;}}   // mică
