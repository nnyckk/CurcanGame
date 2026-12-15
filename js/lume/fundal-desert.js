'use strict';
// ===== DEȘERTUL DIN FUNDAL =====
// Departe: piramide, palmieri, cactuși, o caravană de cămile și, rar, o oază
// Cămila (spre stânga): corpul, apoi picioarele în doi pași
const CAMEL=[
  "..##...........",
  ".####...###....",
  "##.##..#####...",
  "...##.#######..",
  "...###########.",
  "....##########.",
  ".....########.#"];
const CAMEL_LEGS=[
  [".....#.#..#.#..",".....#.#..#.#..",".....#.#..#.#.."],
  [".....#.#..#.#..","....#..#.#...#.","....#..#.#...#."]];
// Palmierii: 5 feluri (înălțime, aplecare, frunze, nuci de cocos)
const PALM_V=[
  {ht:30,bend:1.3,lean:4,fr:[0.2,-0.4,-1.1,-2.0,-2.7,-3.3],len:12,droop:0.06},
  {ht:22,bend:0.9,lean:-4,fr:[0.5,-0.3,-1.3,-2.2,-3.0],len:10,droop:0.1},
  {ht:36,bend:1.7,lean:7,fr:[0.1,-0.5,-1.0,-1.6,-2.2,-2.8,-3.4],len:14,droop:0.05},
  {ht:17,bend:0.4,lean:1,fr:[0.2,-0.5,-1.4,-2.4,-3.3],len:9,droop:0.06,nuts:1},
  {ht:27,bend:1.1,lean:-6,fr:[0.3,-0.2,-0.9,-1.9,-2.6,-3.1],len:11,droop:0.08,nuts:1}];
// P(x,y,w,h,culoare); k = mărimea; c: t/tl/td trunchi, l/ll/ld frunze, n nuci
function drawPalm(P,x,b,v,k,c){const V=PALM_V[v],d=Math.sign(V.lean),ht=Math.round(V.ht*k),tw=k>1.2?3:2,len=V.len*k;
  // Trunchiul: o margine luminată, crestături din loc în loc
  for(let i=0;i<ht;i++){const sx=x+Math.round(Math.sin(i/ht*V.bend)*V.lean*k);P(sx,b-i,tw,1,c.t);P(sx+tw-1,b-i,1,1,c.tl);if(i%3===0)P(sx,b-i,1,1,c.td);}
  const tx=x+Math.round(Math.sin(V.bend)*V.lean*k)+(tw>>1),ty=b-ht;
  P(tx-2,ty-1,4,3,c.ld);
  // Frunzele: nervura arcuită, cu foițe atârnând, mai lungi la mijloc
  for(const a of V.fr){const ca=d*Math.cos(a),sa=Math.sin(a);
    for(let j=0;j<=len;j+=0.5){const lx=Math.round(tx+ca*j),ly=Math.round(ty+sa*j+j*j*V.droop/k),hg=Math.round(Math.sin(Math.PI*j/len)*1.6*k);
      if(hg>0){P(lx,ly+1,1,hg,c.l);P(lx,ly+hg,1,1,c.ld);}P(lx,ly,1,1,c.ll);}}
  if(V.nuts){P(tx-2,ty+2,2,2,c.n);P(tx+1,ty+2,2,2,c.n);}}
function desertFar(g,th,R,hill,FW){
  const F=th.far,L=th.farL,night=!!th.stars,haze=night?0.7:0.45;
  const lit=mixHex(F,L,0.75),hy=x=>hill(((x%FW)+FW)%FW);
  const px=(x,y,w=1,h=1,c=F)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const wrap=fn=>{fn(0);fn(-FW);fn(FW);};
  // Baza = cel mai înalt punct al dealului sub obiect; dedesubt, umplut până la deal
  const base=(x0,w)=>{let b=H;for(let x=x0;x<x0+w;x++)b=Math.min(b,hy(x));for(let x=x0;x<x0+w;x++)px(x,b,1,hy(x)-b+1);return b+1;};
  // Piramida: fața din umbră și fața luminată; laturile coboară până în cel mai jos punct, iar duna o acoperă unde e mai sus
  const pyramid=(c,hw)=>wrap(o=>{const x=c+o,h=Math.round(hw*1.15);let b=0;for(let i=x-hw;i<x+hw;i++)b=Math.max(b,hy(i)+1);
    for(let y=0;y<h;y++){const w=Math.round(hw*(1-y/h));px(x-w,b-1-y,w,1,F);px(x,b-1-y,w,1,lit);}
    for(let y=4;y<h-3;y+=5){const w=Math.round(hw*(1-y/h));px(x+1,b-1-y,w-2,1,mixHex(lit,F,0.25));}   // rândurile de blocuri, abia văzute
    px(x-1,b-h-1,2,2,L);
    for(let i=x-hw;i<x+hw;i++)px(i,hy(i),1,b-hy(i));});   // nisipul din față
  const FC={t:F,tl:F,td:F,l:F,ll:F,ld:F,n:F};
  const palm=(x0,b0,v)=>wrap(o=>{const x=x0+o,b=Math.max(b0,hy(x0)+2);px(x,b,2,H-b);drawPalm(px,x,b,v,1,FC);});
  // Cactusul cu brațe (saguaro)
  const cactus=(x0,ht,arms)=>wrap(o=>{const x=x0+o,b=base(x-1,5);
    px(x,b-ht+1,3,ht);px(x+1,b-ht,1,1);px(x,b-ht+1,1,ht-1,L);
    for(const [side,ay,up] of arms){if(side<0){px(x-3,b-ay,3,2);px(x-3,b-ay-up,2,up);px(x-3,b-ay-up,1,up,L);}else{px(x+3,b-ay,3,2);px(x+4,b-ay-up,2,up);}}});   // cot, apoi în sus
  // Oaza: un ochi de apă, tufe verzi
  const oasis=(x0,w)=>wrap(o=>{const x=x0+o,b=base(x,w);
    const water=mixHex(th.water.body,F,haze),wl=mixHex(th.water.top,F,haze),green=mixHex('#5e9a34',F,haze),gl=mixHex('#8cc44c',F,haze);
    for(let i=0;i<w;i++){const d=Math.abs(i-w/2)/(w/2),dep=Math.round(3*(1-d*d));if(dep>0)px(x+i,b-1,1,dep,water);}
    px(x+3,b-1,w-6,1,wl);
    for(const [bx,r] of [[1,4],[w-2,4],[w/2-9,3],[w/2+8,3]]){pcirc(g,x+bx,b-2,r,green);px(x+bx-1,b-2-r,2,1,gl);}});
  pyramid(190,54);pyramid(266,22);   // un singur grup, rar
  oasis(696,60);
  // [x, baza, fel]; la 330 doi palmieri din aceeași tulpină
  [[60,150,0],[90,153,3],[330,150,2],[333,151,1],[362,153,4],[702,150,4],[742,153,0],[600,151,1],[628,153,3]].forEach(([x,b,v])=>palm(x,b,v));
  cactus(36,20,[[-1,9,6],[1,13,5]]);cactus(346,16,[[1,7,5]]);cactus(408,22,[[-1,12,6],[1,8,7]]);cactus(560,19,[[1,9,6]]);cactus(784,18,[[-1,7,6]]);
  // Caravana se mișcă: desenată la fiecare cadru (drawDesertLife)
  const hl=new Int16Array(FW);for(let x=0;x<FW;x++)hl[x]=hy(x);
  return {desert:true,night,F,hill:hl,camels:[{x:452,dy:1,ph:0},{x:470,dy:0,ph:9},{x:488,dy:1,ph:17},{x:60,dy:1,ph:5}]};   // trei împreună și una singură
}
// Caravana: merge încet spre stânga, cu pașii și capul care se clatină
function drawDesertLife(){
  const d=bg.dyn,FWc=bg.far.width,hl=d.hill;
  let ox=-((cam.x*0.2)%FWc);if(ox>0)ox-=FWc;ox=Math.floor(ox);
  ctx.fillStyle=d.F;
  for(const c of d.camels){const fx=((Math.round(c.x-G.t*0.06)%FWc)+FWc)%FWc,step=((G.t+c.ph)>>4)%2,b=hl[(fx+7)%FWc]+c.dy;
    for(const o of [ox,ox+FWc]){const x=fx+o;if(x<-20||x>W+20)continue;
      const top=b-CAMEL.length-3;
      CAMEL.forEach((r,y)=>{const bob=y<3&&step?1:0;for(let i=0;i<r.length;i++)if(r[i]==='#')ctx.fillRect(x+i,top+y+bob,1,1);});
      CAMEL_LEGS[step].forEach((r,y)=>{for(let i=0;i<r.length;i++)if(r[i]==='#')ctx.fillRect(x+i,top+CAMEL.length+y,1,1);});}}
}
// Mai aproape, pe dune: oase de animale, altfel la fiecare trecere
// b os, s umbră, h corn, e orbita și nara, t dinți
const SKULL=[
  "h...h......",
  ".hbh.......",
  ".bbbbb.....",
  "bebbbbbbb..",
  "bbbbbbbbbs.",
  ".tbtbssss.."];
const BONE_LIE=["bb...bb",".bbbbb.","ss...ss"];
const BONE_DIAG=["bb....","bbb...","..bb..","...bb.","....bb","....ss"];
const RIBS=[
  "...bbb.bbb.bbb..",
  "..b...b...b...b.",
  "..b...b...b...b.",
  "bbbbbbbbbbbbbbbs",
  ".s.s.s.s.s.s.s.."];
// Grupuri: [desen, deplasare]; jos aliniate
const BONE_SETS=[[[SKULL,0],[BONE_LIE,14]],[[SKULL,0]],[[SKULL,0],[RIBS,11]],[[RIBS,0],[BONE_LIE,19]],[[BONE_DIAG,0],[BONE_LIE,9]]];
const BONE_RW=28;
function desertMid(g,th,FW,dune,band){
  const night=!!th.stars,k=night?0.65:0.18,C=c=>mixHex(c,th.midC,k);
  const pal={b:C('#ecdcbe'),s:C('#c9ab84'),h:C('#4e4a52'),e:C('#2a1a12'),t:C('#ffffff')};
  // Fiecare grup, și oglindit
  const bones=BONE_SETS.map(set=>{const w=Math.max(...set.map(([s,dx])=>dx+s[0].length)),h=6,out=[];
    for(const m of [0,1]){const [c,cg]=mkCanvas(w,h);
      for(const [s,dx] of set)s.forEach((r,y)=>{for(let i=0;i<r.length;i++)if(r[i]!=='.'){cg.fillStyle=pal[r[i]];cg.fillRect(m?w-1-dx-i:dx+i,h-s.length+y,1,1);}});
      out.push(c);}
    return out;});
  // Mai aproape decât cele din depărtare: mai mari și cu puțină culoare
  const kp=night?0.72:0.45,green=mixHex('#5a8a36',th.midC,kp),greenL=mixHex('#86b450',th.midC,kp),trunk=mixHex('#8a6438',th.midC,kp),trunkL=mixHex('#b08a54',th.midC,kp);
  const MC={t:trunk,tl:trunkL,td:mixHex('#5e4024',th.midC,kp),l:green,ll:greenL,ld:mixHex('#3e6a26',th.midC,kp),n:mixHex('#5a3a1e',th.midC,kp)};
  const P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const cactus=(x,ht,arms)=>{const b=dune(x+2)+2;
    P(x,b-ht+1,4,ht,green);P(x+1,b-ht,2,1,green);P(x+1,b-ht+1,1,ht-2,greenL);
    for(const [side,ay,up] of arms){const ax=side<0?x-4:x+4;P(side<0?ax:x+4,b-ay,4,3,green);P(side<0?ax:ax+1,b-ay-up,3,up,green);P(side<0?ax:ax+1,b-ay-up,1,up,greenL);P((side<0?ax:ax+1)+1,b-ay-up-1,1,1,green);}};
  const CX=[[70,30,[[-1,13,8],[1,19,7]]],[480,34,[[-1,16,9],[1,11,8]]],[610,24,[[1,10,7]]],[750,26,[[-1,10,7]]]],PX=[[130,1],[158,0],[372,3],[440,2],[444,4]];
  for(const [x,ht,arms] of CX)cactus(x,ht,arms);
  for(const [x,v] of PX)drawPalm(P,x,dune(x)+2,v,1.5,MC);
  // Locuri pentru oase: departe de plante, cu nisip între creastă și fâșia închisă
  const busy=[...CX.map(([p])=>[p-12,p+16]),...PX.map(([p])=>[p-30,p+40])],cand=[];
  for(let x=20;x<FW-BONE_RW-20;x+=2){if(busy.some(([a,b])=>b>x-26&&a<x+BONE_RW+26))continue;
    let hi=0,lo=1e9;for(let i=-14;i<BONE_RW+30;i++){hi=Math.max(hi,dune(x+i));lo=Math.min(lo,band(x+i));}
    if(lo-hi<10)continue;
    cand.push({x,gap:lo-hi,gy:Math.min(lo-2,hi+Math.max(8,Math.round((lo-hi)*0.6)))});}
  cand.sort((a,b)=>b.gap-a.gap);const spots=[];
  for(const c of cand)if(spots.length<4&&spots.every(s=>Math.abs(s.x-c.x)>90))spots.push(c);
  return {bones,spots,scorpC:mixHex('#4a2c18',th.midC,night?0.6:0.15)};
}
// La fiecare trecere a dunelor: alt grup de oase, alt loc, 0-3 scorpioni; uneori nimic
const SCORP_T=300;
function drawDesertNear(){
  const d=bg.dyn;if(!d.spots||!d.spots.length)return;
  const FWc=bg.mid.width,sx=cam.x*0.45;let ox=-(sx%FWc);if(ox>0)ox-=FWc;ox=Math.floor(ox*K)/K;
  const n0=Math.floor(sx/FWc);
  for(let ci=0;ci<2;ci++){const o=ox+ci*FWc,h=vhash(n0+ci,91);
    if(h%5===0)continue;
    const sp=d.spots[(h>>>3)%d.spots.length],img=d.bones[(h>>>6)%d.bones.length][(h>>>9)&1];
    const x=o+sp.x+(h>>>10)%7,w=img.width;if(x>W+40||x+w<-40)continue;
    ctx.drawImage(img,x,sp.gy-img.height+1);
    ctx.fillStyle=d.scorpC;
    const ns=(h>>>13)%4,at=[[-12,1],[w+6,-1],[w+18,1],[-24,-1]];
    for(let i=0;i<ns;i++)drawScorp(x+at[i][0],sp.gy+1,at[i][1],(h>>>(15+i*4))*37);}
}
// Scorpionul stă pe loc; din când în când împunge cu coada și deschide cleștii
function drawScorp(x,y,dir,ph){
  const t=(G.t+ph)%SCORP_T,jab=t<30&&((t>>2)%2);
  const X=i=>dir>0?x+i:x+7-i;   // capul spre dir
  ctx.fillRect(Math.min(X(2),X(5)),y-2,4,1);   // corpul
  for(const i of [2,4,5])ctx.fillRect(X(i),y-1,1,1);   // picioarele
  ctx.fillRect(X(6),y-3,1,1);ctx.fillRect(X(7),y-(jab?4:3),1,1);   // cleștii
  ctx.fillRect(X(1),y-3,1,1);ctx.fillRect(X(0),y-4,1,1);ctx.fillRect(X(0),y-5,1,1);ctx.fillRect(X(jab?2:1),y-6,1,1);   // coada; acul înainte
}
// Șoimul: foarte rar, planează peste deșert; din când în când bate din aripi (cadre pixel)
const FALCON_T=5400;
const FALCON={
  up:["#.............#",".##.........##.","...##.....##...",".....######....","...##.........."],
  lvl:["...............","...............",".#####...#####.","#....######...#","...##.........."],
  down:["...............","...............","...............",".....######....","...##.....##...",".##.........##.","#.............#"]};
function drawFalcon(){
  const t=G.t%FALCON_T;if(t>1500||bg.dyn.night)return;
  const x=Math.round(-20+t*0.3),y=Math.round(38+Math.sin(t*0.012)*9),bt=t%220;
  const fr=bt<72?['up','lvl','down','lvl'][(bt/6|0)%4]:'lvl';   // trei bătăi, apoi planează
  ctx.fillStyle='#5a3e2a';
  FALCON[fr].forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]==='#')ctx.fillRect(x-7+i,y-3+j,1,1);});
}
