'use strict';
// ===== SEMNUL DE FINAL ȘI PUNCTELE DE SALVARE =====
// Poarta de final: cu cât treci mai sus, cu atât mai multe puncte; clopotul de sus = maximul
const GATE_BANDS=[[0,60,100,'#4a8ad0'],[60,95,500,'#e0403a'],[95,120,2000,'#f09a30']],GATE_BELL=5000;   // [de la, până la (px peste sol), puncte, culoare]
const GATE_TOP=40,GATE_PL=6,GATE_PR=60;   // arcada și stâlpii, față de goal.x*TS
const gateBellBox=()=>({x:goal.x*TS+28,y:GATE_TOP+8,w:16,h:24});
function drawSign(cx){
  const x=goal.x*TS-cx;if(x<-100||x>W+20)return;const hit=goal.hit??-1,fl=(G.t>>3)%2;
  const P=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+px,py,w,h);};
  // Stâlpii, cu lumină pe stânga, fibra lemnului și căciulă ascuțită
  for(const px of [GATE_PL,GATE_PR]){P(px,GATE_TOP,6,192-GATE_TOP,'#5a3510');P(px+1,GATE_TOP,2,192-GATE_TOP,'#8a5a2a');P(px+5,GATE_TOP,1,192-GATE_TOP,'#3e2408');
    for(let y=GATE_TOP+14;y<188;y+=17)P(px+2+((y>>4)%2),y,2,1,'#4a2a0c');
    P(px+2,GATE_TOP-6,2,1,'#9a6a34');P(px+1,GATE_TOP-5,4,1,'#8a5a2a');P(px,GATE_TOP-4,6,2,'#7a4a1c');P(px-1,GATE_TOP-2,8,2,'#5a3510');P(px,GATE_TOP-4,1,2,'#9a6a34');
    if(theme.snow){P(px+1,GATE_TOP-7,4,2,'#f4f8fc');}}
  // Crestăturile colorate pe stâlpul din stânga, cu punctele alături
  GATE_BANDS.forEach(([a,b,pts,c],i)=>{const y0=192-b,on=hit===i;
    P(GATE_PL+6,y0+1,3,b-a-2,on&&fl?'#ffe060':c);P(GATE_PL+6,y0,3,1,'#3e2408');
    const s=String(pts);tinyTxt(s,Math.round(x+GATE_PL-2-tinyW(s)),Math.round(y0+(b-a)/2-2),on?'#ffe060':'#ffffff');});
  // Arcada, cu cuie, potcoava norocului și contrafișe în colțuri
  P(2,GATE_TOP,70,8,'#6a4018');P(2,GATE_TOP,70,2,'#9a6a34');P(2,GATE_TOP+7,70,1,'#3e2408');P(2,GATE_TOP+4,70,1,'#5a3510');
  for(const nx of [4,9,63,68])P(nx,GATE_TOP+3,1,1,'#2a1a08');
  for(let i=0;i<12;i++){P(GATE_PL+6+i,GATE_TOP+19-i,3,2,'#6a4018');P(GATE_PR-3-i,GATE_TOP+19-i,3,2,'#6a4018');P(GATE_PL+6+i,GATE_TOP+21-i,3,1,'#3e2408');P(GATE_PR-3-i,GATE_TOP+21-i,3,1,'#3e2408');}
  {const hx=17,hy=GATE_TOP+1;for(const [a,b,w] of [[1,0,1],[5,0,1],[0,1,1],[6,1,1],[0,2,1],[6,2,1],[0,3,1],[6,3,1],[1,4,1],[5,4,1],[2,5,3]])P(hx+a,hy+b,w,1,'#c0c4cc');P(hx,hy+1,1,1,'#ffffff');P(hx+1,hy+4,1,1,'#7a7e88');P(hx+5,hy+4,1,1,'#7a7e88');}
  if(theme.snow){P(1,GATE_TOP-2,72,3,'#f4f8fc');P(4,GATE_TOP+1,6,1,'#f4f8fc');P(50,GATE_TOP+1,9,1,'#f4f8fc');}
  // Iederă cu flori pe stâlpul din dreapta (nu și iarna)
  if(!theme.snow)for(let y=188,k=0;y>120;y-=3,k++){const vx=GATE_PR+((k>>1)%2?4:1);P(vx,y,2,2,k%3?'#3a8a2a':'#5ac04a');if(k%6===2)P(vx+(k%12===2?3:-2),y-1,2,2,k%12===2?'#ff6a8a':'#ffd23f');}
  // La picior: baloți de fân, doi jos și unul deasupra
  const bale=(hx,hy,top)=>{P(hx,hy,16,12,'#c8a040');P(hx,hy,16,2,'#e8c860');for(let i=1;i<16;i+=3)P(hx+i,hy+3,1,8,'#a88030');
    P(hx+4,hy,1,12,'#7a5a20');P(hx+11,hy,1,12,'#7a5a20');P(hx,hy+11,16,1,'#8a6a28');if(top&&theme.snow)P(hx,hy-2,16,3,'#f4f8fc');};
  bale(69,180,false);bale(86,180,true);bale(77,168,true);
  // Clopotul: atârnă de arcadă și se leagănă când îl atingi
  const bx=x+36,by=GATE_TOP+8,ang=Math.sin((goal.swingT||0)*0.35)*(goal.swing||0);
  ctx.save();ctx.translate(Math.round(bx),by);ctx.rotate(ang);
  const B=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px,py,w,h);},gold=false;   // clopotul nu se luminează
  B(-1,0,2,4,'#3e2408');   // funia
  B(-3,4,6,2,gold?'#fff0a0':'#e0b040');B(-5,6,10,3,gold?'#fff0a0':'#d8a838');B(-6,9,12,7,gold?'#fff0a0':'#c8962c');B(-7,16,14,2,gold?'#ffe060':'#b88620');B(-8,18,16,2,gold?'#ffe060':'#a87818');   // clopotul mare
  B(-4,6,1,10,'#f8e090');B(-3,6,1,4,'#f0d070');B(5,9,1,8,'#8a6418');B(-2,20,4,3,'#5a3a10');   // luciu, umbră, limba
  ctx.restore();
}
// Cât de sus ești între stâlpi; clopotul sună dacă îl atingi
function gateTrack(){
  const p=player,gx=goal.x*TS,c=p.x+p.w/2;if(c<gx+GATE_PL||c>gx+GATE_PR+6)return;
  goal.best=Math.max(goal.best||0,192-(p.y+p.h/2));   // mijlocul corpului
  if(!goal.bell&&overlap(p,gateBellBox())){goal.bell=true;goal.swing=0.6;goal.swingT=0;sfx.bell();}
}
// La trecere: punctele zonei
function gateScore(){
  let i=GATE_BANDS.findIndex(b=>(goal.best||0)<b[1]);if(i<0)i=GATE_BANDS.length-1;
  if(goal.bell)i=4;else{goal.swing=0.35;goal.swingT=0;sfx.bell();}goal.hit=i;   // treci pe poartă: sună
  const pts=i===4?GATE_BELL:GATE_BANDS[i][2];
  addScore(pts,goal.x*TS+36,i===4?GATE_TOP-6:192-GATE_BANDS[i][1]-6);
}
// Clopotul se oprește încet
function gateSwing(){if(goal&&goal.swing>0){goal.swingT=(goal.swingT||0)+1;goal.swing=Math.max(0,goal.swing-0.006);}}
function drawCP(cp,cx){
  const x=cp.x-cx+7;if(x<-20||x>W+20)return;const dy=(cp.gy||192)-192;   // dy: în peșteră, pe podea
  ctx.fillStyle='#cfd3dc';ctx.fillRect(x,146+dy,2,46);ctx.fillStyle='#ffd23f';ctx.fillRect(x-1,143+dy,4,4);
  const fy=Math.round(178+dy-cp.raise*30);
  for(let i=0;i<13;i++){const off=cp.on?Math.round(Math.sin(G.t*0.2-i*0.6)):0;ctx.fillStyle=cp.on?(i<1?'#c08010':'#ffcf40'):'#8a8a9a';ctx.fillRect(x+2+i,fy+off,1,9-Math.floor(i/5));}
  if(cp.on){ctx.fillStyle='#6a2a0a';const o=Math.round(Math.sin(G.t*0.2-4*0.6));ctx.fillRect(x+5,fy+2+o,1,4);ctx.fillRect(x+9,fy+2+o,1,4);ctx.fillRect(x+6,fy+3+o,1,1);ctx.fillRect(x+8,fy+3+o,1,1);ctx.fillRect(x+7,fy+4+o,1,1);}
}
