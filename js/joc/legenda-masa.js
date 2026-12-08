'use strict';
// ===== LEGENDA: masa veche, lumina unei lumânări din afara ecranului și trecerea =====
const ROOM={key:'',lit:null,v:1,vt:0,t0:-999};
const BOOK_TR=32;   // trecerea: ca la ușa cafenelei
// Lumina vine din stânga sus, de la o lumânare care nu se vede; din dreapta, una mai slabă
const roomPos=()=>({fx:-50,fy:60});
function roomEll(g,cx,cy,rx,ry,col){g.fillStyle=col;for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/(ry+0.5))**2)));g.fillRect(cx-w,cy+y,w*2+1,1);}}
// Scândurile mesei, văzute de sus
function roomTable(w,h){
  const [c,g]=mkCanvas(w,h),R=rng(1871),p=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(x,y,ww,hh);};
  const tones=['#5c3a22','#54341c','#603e24','#4e301a'];
  for(let y=-7,k=0;y<h;k++){const ph=22+(R()*10|0);
    p(0,y,w,ph,tones[k%4]);
    for(let i=0;i<8;i++){const gy=y+2+R()*(ph-4),a=0.4+R()*1.6,f=0.01+R()*0.03,o=R()*7;g.fillStyle=R()<0.65?'#422614':'#6e482a';   // fibrele
      for(let x=R()*30|0;x<w;){const n=10+(R()*70|0);for(let j=0;j<n&&x+j<w;j++)g.fillRect(x+j,Math.round(gy+Math.sin((x+j)*f+o)*a),1,1);x+=n+(R()*40|0);}}
    if(R()<0.75){const kx=R()*w|0,ky=y+6+(R()*(ph-12)|0);roomEll(g,kx,ky,7,2,'#4a2c16');roomEll(g,kx,ky,5,1,'#382010');p(kx-1,ky,3,1,'#24140a');}   // nod
    p(0,y,w,1,'#74502e');p(0,y+ph-1,w,1,'#1c0e06');
    for(let jx=R()*140|0;jx<w;jx+=110+(R()*160|0)){p(jx,y+1,1,ph-2,'#1c0e06');p(jx+1,y+1,1,ph-2,'#6a4628');   // capete și cuie
      for(const nx of [jx-4,jx+4])for(const ny of [y+4,y+ph-6]){p(nx,ny,2,2,'#1e140c');p(nx,ny,1,1,'#5a4a3a');}}
    for(let i=0;i<3;i++){const sx=R()*w|0,sy=y+3+(R()*(ph-6)|0),l=5+(R()*12|0),d=R()<0.5?0.3:-0.3;g.fillStyle='#7a5434';for(let j=0;j<l;j++)g.fillRect(sx+j,Math.round(sy+j*d),1,1);}   // zgârieturi
    y+=ph;}
  // Urma unei căni
  for(let a=0;a<64;a++){if(a>40&&a<48)continue;const t=a/64*Math.PI*2;p(Math.round(w/2-118+Math.cos(t)*9),Math.round(214+Math.sin(t)*9),1,1,a%3?'#3a2210':'#462a14');}
  roomScatter(g,w,h);
  return c;
}
// Paie și grăunțe aruncate pe masă, văzute de sus (nu sub carte, nu sub X și săgeți)
function roomScatter(g,w,h){
  const R=rng(4242),p=(x,y,ww,hh,c)=>{g.fillStyle=c;g.fillRect(x,y,ww,hh);},sh='rgba(20,10,4,0.55)';
  const PY=Math.round((h-(BK.PH+33))/2)+5,cy=PY+BK.PH/2;
  const free=(x,y)=>!(x>w/2-152&&x<w/2+152&&y>PY-8&&y<PY+BK.PH+32)&&!(x<26&&y<26)&&!(Math.abs(Math.abs(x-w/2)-165)<14&&Math.abs(y-cy)<18);
  const pick=()=>{for(let k=0;k<40;k++){const x=R()*w,y=R()*h;if(free(x,y))return [x,y];}return null;};
  // Firele de pai: drepte sau puțin îndoite, unele mai groase
  for(let i=0;i<30;i++){const q=pick();if(!q)continue;let [x,y]=q,a=R()*Math.PI;const L=6+(R()*16|0),bend=(R()-0.5)*0.5,th=R()<0.3,pts=[];
    for(let j=0;j<L;j++){if(j===L>>1)a+=bend;x+=Math.cos(a);y+=Math.sin(a);pts.push([Math.round(x),Math.round(y)]);}
    const flat=Math.abs(Math.cos(a))>0.7,tw=th&&!flat?2:1,thh=th&&flat?2:1;
    for(const [px,py] of pts)p(px+1,py+1,tw,thh,sh);
    pts.forEach(([px,py],j)=>p(px,py,tw,thh,j===0||j===L-1?'#9a7430':j%5===2?'#e8c870':'#c8a048'));}
  // Grăunțele: grâu și porumb, câte un pumn și câteva singure
  const grain=(x,y)=>{x=Math.round(x);y=Math.round(y);if(!free(x,y))return;
    if(R()<0.6){const hz=R()<0.5,gw=hz?3:2,gh=hz?2:3;p(x+1,y+1,gw,gh,sh);p(x,y,gw,gh,'#c89a40');p(x,y,1,1,'#f0d27a');p(x+gw-1,y+gh-1,1,1,'#8a6424');}
    else{p(x+1,y+1,2,2,sh);p(x,y,2,2,'#e8b030');p(x,y,1,1,'#ffe080');}};
  for(let i=0;i<9;i++){const q=pick();if(!q)continue;const n=3+(R()*6|0);for(let j=0;j<n;j++)grain(q[0]+(R()-0.5)*14,q[1]+(R()-0.5)*10);}
  for(let i=0;i<20;i++){const q=pick();if(q)grain(q[0],q[1]);}
}
// Lumina, în trepte (ca la jocurile vechi); dim: umbra peste carte
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function roomLit(T,w,h,fx,fy,R,R2){   // R2: lumina mai slabă din dreapta
  const [c,g]=mkCanvas(w,h),[dc,dg]=mkCanvas(w,h);g.drawImage(T,0,0);
  const d=g.getImageData(0,0,w,h),p=d.data,o=dg.createImageData(w,h),q=o.data,N=8;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const dx=x-fx,dy=(y-fy)*1.15,f=Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/R),ex=x-w-50,ey=(y-150)*1.15,f2=Math.max(0,1-Math.sqrt(ex*ex+ey*ey)/R2),ux=x/w-0.5,uy=y/h-0.5,v=Math.max(0.4,1-1.4*(ux*ux+uy*uy)),
      ww=f*f+0.5*f2*f2,l=(0.12+0.95*ww)*v,lq=Math.min(N,Math.floor(l*N+BAYER[(y&3)*4+(x&3)]/16))/N;
    p[i]=Math.min(255,p[i]*lq*(1.1+0.35*ww));p[i+1]=Math.min(255,p[i+1]*lq*(0.92+0.1*ww));p[i+2]=p[i+2]*lq*(0.72-0.12*ww);
    q[i]=10;q[i+1]=5;q[i+2]=2;q[i+3]=Math.round(255*0.28*Math.max(0,1-1.5*Math.max(f,f2*0.7)));}
  g.putImageData(d,0,0);dg.putImageData(o,0,0);return {lit:c,dim:dc};
}
// Patru lumini puțin diferite: pâlpâie între ele, ca o flacără
function roomGet(){
  const k=W+'x'+VH;if(ROOM.key===k)return ROOM.lit;
  const P=roomPos(),T=roomTable(W,VH),R=430+(W-400)/2;
  ROOM.lit=[[0.95,1],[0.983,0],[1.017,0],[1.05,-1]].map(([s,dy])=>roomLit(T,W,VH,P.fx,P.fy+dy,R*s,R*0.7*(2-s)));ROOM.key=k;return ROOM.lit;
}
function roomReset(){ROOM.t0=G.t;}
// Masa în lumina care pâlpâie; la intrare, lumina crește încet
function drawRoom(){
  const L=roomGet(),k=clamp((G.t-ROOM.t0-6)/40,0,1);
  if(G.t>=ROOM.vt){ROOM.v=clamp(ROOM.v+(Math.random()<0.5?-1:1),0,3);ROOM.vt=G.t+2+(Math.random()*6|0);}
  ctx.drawImage(L[k<1?Math.min(ROOM.v,Math.floor(k*4)):ROOM.v].lit,0,0);
  if(k<1){ctx.fillStyle=`rgba(6,3,2,${(1-k)*0.85})`;ctx.fillRect(0,0,W,VH);}
}
// Partea cărții departe de lumânare e mai în umbră
function drawRoomShade(){ctx.drawImage(roomGet()[ROOM.v].dim,0,0);}
// Trecerea: se întunecă, se schimbă pagina la mijloc, apoi se luminează
function bookFade(go){if(!BOOK.tr)BOOK.tr={t:0,go};}
function bookTrStep(){const r=BOOK.tr;if(!r)return;if(++r.t===BOOK_TR>>1)r.go();if(r.t>=BOOK_TR)BOOK.tr=null;}
function bookTrDraw(){const r=BOOK.tr;if(!r)return;const h=BOOK_TR/2;ctx.fillStyle=`rgba(13,11,20,${1-Math.abs(r.t-h)/h})`;ctx.fillRect(0,0,W,VH);}
