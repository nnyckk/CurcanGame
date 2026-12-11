'use strict';
// ===== HARTA LUMII: desenul, făcut de joc pe zone =====
const MAP_PAL=[
  {g:'#5cc23a',g2:'#52b234',gL:'#8ae060',gD:'#3a8a28',road:'#e2c08a',edge:'#9a6a36',peb:'#c8a06a'},   // ferma
  {g:'#f2f6fa',g2:'#e1eaf3',gL:'#ffffff',gD:'#c6d6e6',road:'#d4c3ae',edge:'#8a7462',peb:'#b8a48e'},   // iarna
  {g:'#e8c47a',g2:'#f0d08e',gL:'#f8dc98',gD:'#c8a058',road:'#c8945a',edge:'#7a5228',peb:'#a87640'}];   // deșertul
const MAP_ZNAME=['FERMA','IARNA','DEȘERTUL'];
const MOON_ICON=[".##.","##..","##..","##..",".##."];
const ARROW_ICON={r:["#..","##.","###","##.","#.."],l:["..#",".##","###",".##","..#"],u:["..#..",".###.","#####"],d:["#####",".###.","..#.."]};
let MAPC=null;   // pânzele hărții, gata desenate
// Granița dintre zone: zimțată, în trepte de 4 px
const mapEdge=(k,y)=>MAP.h.zones[k]*TS+((vhash(k+7,y>>2)%5)-2)*3;
function mapZone(x,y){let z=0;for(let k=0;k<MAP.h.zones.length;k++)if(x>=mapEdge(k,y))z=k+1;return Math.min(z,2);}
// Zgomot lin, pentru petele de iarbă
function mapNoise(x,y,s,seed){const fx=x/s,fy=y/s,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;
  const v=(a,b)=>vhash(a*7+seed,b*13+seed*3)/4294967296,a=v(ix,iy)+(v(ix+1,iy)-v(ix,iy))*tx,b=v(ix,iy+1)+(v(ix+1,iy+1)-v(ix,iy+1))*tx;
  return a+(b-a)*ty;}
// Elipsă plină, pe rânduri
function mapEll(g,cx,cy,rx,ry,col){g.fillStyle=col;
  for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry+0.01))));g.fillRect(cx-w,cy+y,w*2+1,1);}}
const mapShadow=(g,x,y,rx)=>{g.globalAlpha=0.18;mapEll(g,x,y,rx,Math.max(1,rx>>2),'#000');g.globalAlpha=1;};
// Râul: o coloană din fermă pe care drumurile o taie doar drept
function mapPickRiver(){const h=MAP.h,z=h.zones[0]||h.w,lk=new Set((h.locks||[]).map(k=>k.x+','+k.y));let best=null,bs=-1e9;
  for(let c=Math.floor(z*0.3);c<=Math.floor(z*0.7);c++){let ok=true,cross=0;
    for(let r=0;r<MAP_ROWS&&ok;r++)for(const x of [c-1,c,c+1]){if(!MAP.isP(x,r))continue;
      if(MAP.node(x,r)||lk.has(x+','+r)||!MAP.isP(x-1,r)||!MAP.isP(x+1,r)){ok=false;break;}if(x===c)cross++;}
    if(!ok||!cross)continue;const s=cross*10-Math.abs(c-z/2);if(s>bs){bs=s;best=c;}}
  return best;}
// Ce stă pe hartă și unde: apă, clădiri, copaci
function mapPlan(){
  const h=MAP.h,R=MAP_ROWS,used=Array.from({length:R},()=>new Uint8Array(h.w)),P={ponds:[],objs:[],smoke:[],mills:[],ducks:[],lab:new Map()};
  P.river=mapPickRiver();const rx0=P.river==null?0:P.river*TS+8;
  P.riverX=y=>Math.round(rx0+Math.sin(y*0.045)*4+Math.sin(y*0.12+1)*2);
  const inB=(c,r)=>c>=0&&c<h.w&&r>=0&&r<R,mark=(c,r)=>{if(inB(c,r))used[r][c]=1;};
  const riverC=c=>P.river!=null&&Math.abs(c-P.river)<=1;
  const near=(c,r)=>{for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)if(MAP.isP(x,y))return true;return false;};
  const free=(c,r)=>inB(c,r)&&!used[r][c]&&!near(c,r)&&!riverC(c);
  const loose=(c,r)=>inB(c,r)&&!used[r][c]&&!MAP.isP(c,r)&&!riverC(c);   // lângă drum: doar clădirile punctelor
  const fits=(c,r,w,hh,f)=>{for(let y=r;y<r+hh;y++)for(let x=c;x<c+w;x++)if(!f(x,y))return false;return true;};
  // Etichetele: sub punct, sau unde nu e drum
  for(const n of h.nodes){mark(n.x,n.y);if(!n.label)continue;
    const d=[[0,1],[1,0],[-1,0],[0,-1]].find(([dx,dy])=>!MAP.isP(n.x+dx,n.y+dy))||[0,1];P.lab.set(n.id,d);mark(n.x+d[0],n.y+d[1]);}
  for(const k of h.locks||[])mark(k.x,k.y-1);   // cartonașul lacătului
  const placed=[],zr=k=>[k===0?0:h.zones[k-1],k<h.zones.length?h.zones[k]:h.w];
  const spot=(c0,c1,w,hh,f,score)=>{let best=null,bs=-1e9;
    for(let r=1;r+hh<=14;r++)for(let c=Math.max(0,c0);c+w<=Math.min(h.w,c1);c++){if(!fits(c,r,w,hh,f))continue;
      const s=score(c,r);if(s>bs){bs=s;best=[c,r];}}
    return best;};
  const spread=(c,r)=>placed.reduce((m,[a,b])=>Math.min(m,Math.hypot(a-c,b-r)),12);
  const put=(k,c,r,w,hh)=>{for(let y=r;y<r+hh;y++)for(let x=c;x<c+w;x++)mark(x,y);placed.push([c,r]);mapLand(P,k,c*TS,r*TS,w,hh);};
  // Clădirile punctelor: cafeneaua la bonus, restaurantul la final
  for(const n of h.nodes){const def=n.lvl?mapDef(n.lvl):null;if(!def)continue;
    const k=n.t==='bonus'?'cafe':mapFinal(def)?'rest':null;if(!k)continue;const w=k==='rest'?3:2;
    const s=spot(n.x-w-2,n.x+w+3,w,2,loose,(c,r)=>-Math.hypot(c+w/2-n.x-0.5,r+1-n.y-0.5));
    if(s)put(k,s[0],s[1],w,2);}
  // Pe zone: apă, case, câmpuri
  const LANDS=[[['pond',4,2],['barn',2,2],['mill',2,2],['field',3,2],['house',2,2],['field',3,2],['house',2,2]],
    [['ice',4,2],['cabin',2,2],['snowman',1,1]],[['zigg',3,2],['oasis',3,2]]];
  LANDS.forEach((list,z)=>{const [a,b]=zr(z);if(b-a<5)return;
    list.forEach(([k,w,hh],i)=>{const s=spot(a+1,b-1,w,hh,free,(c,r)=>(k==='zigg'?-(c-a)*2-Math.abs(r-6):spread(c,r)*2)+(vhash(c*31+r,i+z*9)%100)/25);   // zigurata: la intrarea în deșert
      if(s)put(k,s[0],s[1],w,hh);});});
  // Copaci, tufe, pietre: unde a rămas loc
  for(let r=0;r<R;r++)for(let c=0;c<h.w;c++)if(free(c,r))mapBits(P,c,r);
  P.objs.sort((a,b)=>a.y-b.y);
  return P;
}
// Nivelul cu restaurantul
const mapFinal=def=>{try{const g=def.build().goalDef;return !!g&&g.type==='restaurant';}catch(e){return false;}};
function mapLand(P,k,x0,y0,w,hh){const add=(f,yy=y0+hh*TS-2)=>P.objs.push({y:yy,f}),snow=mapZone(x0+w*8,y0+hh*8)===1;
  switch(k){
    case 'pond':{const p={k,cx:x0+w*8,cy:y0+hh*8,rx:w*8-4,ry:hh*8-5};P.ponds.push(p);P.ducks.push({...p,ph:vhash(x0,y0)%100});break;}
    case 'ice':P.ponds.push({k,cx:x0+w*8,cy:y0+hh*8,rx:w*8-4,ry:hh*8-5});break;
    case 'oasis':P.ponds.push({k,cx:x0+24,cy:y0+20,rx:13,ry:6});add(g=>mapPalm(g,x0+6,y0+17,0),y0+17);add(g=>mapPalm(g,x0+40,y0+13,1),y0+13);break;
    case 'barn':add(g=>mapBarn(g,x0,y0));break;
    case 'house':add(g=>mapHouse(g,x0,y0));P.smoke.push({x:x0+20,y:y0+2});break;
    case 'mill':add(g=>mapMill(g,x0,y0));P.mills.push({x:x0+16,y:y0+9});break;
    case 'field':add(g=>mapField(g,x0,y0,vhash(x0,y0)%2));break;
    case 'cabin':add(g=>mapCabin(g,x0,y0));P.smoke.push({x:x0+22,y:y0+1});break;
    case 'snowman':add(g=>mapSnowman(g,x0,y0));break;
    case 'zigg':add(g=>mapZigg(g,x0,y0));break;
    case 'cafe':add(g=>mapCafe(g,x0,y0,snow));P.smoke.push({x:x0+23,y:y0});break;
    case 'rest':add(g=>mapRest(g,x0,y0,snow));P.smoke.push({x:x0+38,y:y0});break;
  }}
// Decorul mic dintr-o celulă liberă
function mapBits(P,c,r){
  const x=c*TS+8,y=r*TS+12,z=mapZone(x,y),hs=vhash(c,r+101),k=hs%100,v=hs>>>16,bx=x+((hs>>>8)%9)-4,by=y+((hs>>>12)%5)-2;
  const add=(yy,f)=>P.objs.push({y:yy,f}),firC=['#2b5a4a','#24503f','#336650'];
  const brad=(g,X,B,hg,col)=>{mapShadow(g,X+1,B,5);fir(g,X,B,hg,col,'#f4f8fc','#c4d4e2','#4a3a30');};
  if(z===0){
    if(k<24)add(by,g=>mapTree(g,bx,by,v));
    else if(k<30){add(by-3,g=>mapTree(g,bx-3,by-3,v));add(by+1,g=>mapTree(g,bx+4,by+1,v>>3));}
    else if(k<37)add(by,g=>mapBush(g,bx,by,v));
    else if(k<40)add(by,g=>mapHay(g,bx,by));
    else if(k<43)add(by,g=>mapRock(g,bx,by,['#8a8478','#b0aaa0','#5a5448']));
  }else if(z===1){
    if(k<28)add(by,g=>brad(g,bx,by,15+v%8,firC[v%3]));
    else if(k<36){add(by-2,g=>brad(g,bx-4,by-2,11+v%4,firC[1]));add(by+1,g=>brad(g,bx+4,by+1,12+(v>>2)%4,firC[2]));}
    else if(k<41)add(by,g=>mapRock(g,bx,by,['#8a94a4','#f4f8fc','#5e6878']));
    else if(k<45)add(by,g=>mapBush(g,bx,by,v,true));
  }else{
    if(k<6)add(by,g=>mapCactus(g,bx,by,v));
    else if(k<10)add(by,g=>mapPalm(g,bx,by,v));
    else if(k<16)add(by,g=>mapRock(g,bx,by,['#b8864a','#d0a060','#8a5e30']));
    else if(k<26)add(-1,g=>mapDune(g,bx,by));
  }}
// ===== Solul: iarbă, zăpadă, nisip; râul și iazurile =====
function mapGround(g,P){
  const h=MAP.h,WP=h.w*TS,HP=MAP_ROWS*TS,nz=h.zones.length;
  for(let y=0;y<HP;y+=4)for(let x=0;x<WP;x+=4){let z=mapZone(x+2,y+2);
    // Trecerea: pete din zona vecină, lângă graniță
    for(let k=0;k<nz;k++){const d=x+2-mapEdge(k,y+2);if(Math.abs(d)<24&&vhash(x>>3,(y>>3)+k*977)%100<(24-Math.abs(d))*2)z=d<0?k+1:k;}
    const C=MAP_PAL[Math.min(z,2)];g.fillStyle=mapNoise(x,y,28,z*5)>0.6?C.g2:C.g;g.fillRect(x,y,4,4);}
  // Smocuri, flori, troienițe, valuri de nisip
  for(let y=0;y<HP;y+=8)for(let x=0;x<WP;x+=8){const hs=vhash(x>>3,(y>>3)+5000),k=hs%23,z=mapZone(x+4,y+4),C=MAP_PAL[z];
    const px=x+(hs>>>5)%5,py=y+(hs>>>9)%5,R=(a,b,w,hh,c)=>{g.fillStyle=c;g.fillRect(px+a,py+b,w,hh);};
    if(z===0){if(k<3){R(0,1,1,2,C.gD);R(2,0,1,3,C.gD);R(1,1,1,2,C.gL);}
      else if(k===3){const f=['#ffffff','#ffe14a','#ff8ac0'][(hs>>>13)%3];R(0,1,3,1,f);R(1,0,1,3,f);R(1,1,1,1,'#ffd23f');}}
    else if(z===1){if(k<3){R(0,1,4,1,C.gD);R(1,0,2,1,'#ffffff');}}
    else if(k<4){R(0,1,4,1,C.gD);R(1,0,3,1,C.gL);}
    else if(k===4){R(0,0,2,1,'#b8864a');R(0,1,2,1,'#8a5e30');}}
  // Râul, cu malul de nisip
  if(P.river!=null)for(let y=0;y<HP;y++){const r=P.riverX(y);
    g.fillStyle='#3a8a28';g.fillRect(r-8,y,16,1);g.fillStyle='#c8a06a';g.fillRect(r-7,y,14,1);
    g.fillStyle='#3a8ee8';g.fillRect(r-6,y,12,1);g.fillStyle='#2662b8';g.fillRect(r-6,y,1,1);g.fillRect(r+5,y,1,1);
    if(y%4===1&&vhash(y>>2,77)%4===0){g.fillStyle='#a8e0ff';g.fillRect(r-3+vhash(y,78)%4,y,3,1);}}
  for(const p of P.ponds)mapPondDraw(g,p);
}
function mapPondDraw(g,p){const {cx,cy,rx,ry}=p;
  if(p.k==='ice'){mapEll(g,cx,cy,rx+2,ry+2,'#d6e2ee');mapEll(g,cx,cy,rx+1,ry+1,'#a6d2ea');mapEll(g,cx,cy,rx,ry,'#c4e6f6');
    g.fillStyle='#e6f6fe';for(let i=0;i<5;i++){const x=cx-rx+6+i*Math.floor((rx*2-14)/5),y=cy-ry+3+(i*4)%Math.max(1,ry*2-6);g.fillRect(x,y,5,1);g.fillRect(x+2,y+1,3,1);}
    g.fillStyle='#ffffff';let x=cx-5,y=cy-2;for(let i=0;i<9;i++){g.fillRect(x,y,1,1);x++;if(i%3===1)y++;}   // o crăpătură
    return;}
  const sand=p.k==='oasis';
  mapEll(g,cx,cy,rx+2,ry+2,sand?'#c8a058':'#3a8a28');mapEll(g,cx,cy,rx+1,ry+1,sand?'#b8864a':'#c8a06a');mapEll(g,cx,cy,rx,ry,'#3a8ee8');
  // Umbra malului, sus
  g.fillStyle='#2662b8';for(let x=-rx+2;x<=rx-2;x++)g.fillRect(cx+x,cy-Math.round(ry*Math.sqrt(Math.max(0,1-(x*x)/(rx*rx)))),1,1);
  g.fillStyle='#a8e0ff';g.fillRect(cx-rx+5,cy+1,4,1);g.fillRect(cx+2,cy+ry-3,5,1);g.fillRect(cx+rx-9,cy-2,3,1);
  if(sand){for(let i=0;i<10;i++){const a=i/10*TAU,x=Math.round(cx+Math.cos(a)*(rx+3)),y=Math.round(cy+Math.sin(a)*(ry+3));
      g.fillStyle='#3a8a28';g.fillRect(x,y-1,1,2);g.fillStyle='#5cc23a';g.fillRect(x+1,y-2,1,3);}
    return;}
  // Nuferi și papură
  for(const [dx,dy,fl] of [[-rx+8,-1,1],[rx-10,2,0],[3,-ry+4,0]]){const x=cx+dx,y=cy+dy;
    g.fillStyle='#2f7a2a';g.fillRect(x-2,y,5,2);g.fillRect(x-1,y-1,3,1);g.fillStyle='#5aa83a';g.fillRect(x-1,y-1,2,1);
    if(fl){g.fillStyle='#ff9ac0';g.fillRect(x,y-1,2,2);g.fillStyle='#ffffff';g.fillRect(x,y-1,1,1);}}
  for(let i=0;i<4;i++){const x=cx-rx-1+i*2,y=cy+ry-6+(i%2);g.fillStyle='#3a8a28';g.fillRect(x,y,1,6);g.fillStyle='#6e3c18';g.fillRect(x,y-2,1,3);}
}
// ===== Drumurile: deschise, nedeschise, secrete =====
// O fâșie de drum, colorată pe zone, la 4 px
function mapStrip(g,x,y,hz,a,b,half,key){for(let t=a;t<b;t+=4){const n=Math.min(4,b-t);
  g.fillStyle=MAP_PAL[hz?mapZone(x+t+n/2,y):mapZone(x,y+t+n/2)][key];if(hz)g.fillRect(x+t,y-half,n,half*2);else g.fillRect(x-half,y+t,half*2,n);}}
// Bucățile unui drum, de la capătul a, până la upto px
function mapSegs(l,upto,f){for(let i=0;i+1<l.cells.length;i++){const s=i*TS;if(s>=upto)break;
  const [x0,y0]=l.cells[i],[x1,y1]=l.cells[i+1],n=Math.min(TS,upto-s),fw=x1>x0||y1>y0;
  f(Math.min(x0,x1)*TS+8,Math.min(y0,y1)*TS+8,x0!==x1,fw?0:TS-n,fw?n:TS);}}
// Marginea: plină, sau punctată la drumul secret
function mapEdgePass(g,l,upto){mapSegs(l,upto,(x,y,hz,a,b)=>{if(!l.secret){mapStrip(g,x,y,hz,a-4,b+4,4,'edge');return;}
  for(let i=a-4;i<=b+4;i+=3){const px=hz?x+i:x,py=hz?y:y+i;g.fillStyle=MAP_PAL[mapZone(px,py)].edge;
    if(hz){g.fillRect(px,y-4,1,1);g.fillRect(px,y+3,1,1);}else{g.fillRect(x-4,py,1,1);g.fillRect(x+3,py,1,1);}}});}
const mapFillPass=(g,l,upto)=>mapSegs(l,upto,(x,y,hz,a,b)=>mapStrip(g,x,y,hz,a-3,b+3,3,'road'));
// Un drum care crește (animația)
function mapRoadGrow(g,l,upto){mapEdgePass(g,l,upto);mapFillPass(g,l,upto);}
function mapRoads(g){
  const m=G.map,seen=new Set(),open=[],shut=[],vis=new Set();
  for(const l of MAP.links){const key=mapKey(l);if(seen.has(key))continue;seen.add(key);
    if(m.open.has(l)&&!m.hide.has(key))open.push(l);else if(!l.secret)shut.push(l);else continue;
    for(const c of l.cells)vis.add(c.join());}
  // Nedeschise: doar puncte pe mijloc
  g.globalAlpha=0.55;
  for(const l of shut)mapSegs(l,1e9,(x,y,hz)=>{for(let i=0;i<16;i+=4){const px=hz?x+i:x,py=hz?y:y+i;g.fillStyle=MAP_PAL[mapZone(px,py)].edge;g.fillRect(px-1,py-1,2,2);}});
  g.globalAlpha=1;
  for(const l of open)mapEdgePass(g,l,1e9);
  for(const l of open)mapFillPass(g,l,1e9);
  for(const l of open)for(const [cx,cy] of l.cells){const hs=vhash(cx,cy+333),x=cx*TS+8,y=cy*TS+8;g.fillStyle=MAP_PAL[mapZone(x,y)].peb;
    g.fillRect(x-2+hs%5,y-2+(hs>>>4)%5,1,1);if(hs%3===0)g.fillRect(x-2+(hs>>>8)%5,y-2+(hs>>>12)%5,2,1);}
  return vis;
}
// Podurile peste râu, unde trece un drum care se vede
function mapBridges(g,P,vis){P.bridges=new Set();if(P.river==null)return;
  const R=(a,b,w,hh,c)=>{g.fillStyle=c;g.fillRect(a,b,w,hh);};
  for(let r=0;r<MAP_ROWS;r++){if(!MAP.isP(P.river,r)||!vis.has(P.river+','+r))continue;P.bridges.add(r);const y=r*TS+8,x=P.riverX(y);
    R(x-10,y-4,20,8,'#6a4020');for(let i=0;i<20;i+=3)R(x-10+i,y-4,2,8,(i/3)%2?'#946232':'#a8743c');
    R(x-11,y-6,22,2,'#5a3a22');R(x-11,y+4,22,2,'#5a3a22');R(x-11,y-6,22,1,'#7a5232');
    for(const px of [x-12,x+10]){R(px,y-7,2,3,'#3a2414');R(px,y+3,2,3,'#3a2414');}}
}
// ===== Copacii și restul, desenați din față =====
function mapTree(g,x,b,v){const c=['#3e8a36','#347a2e','#4c9a40'][v%3],t=(v>>2)%4,D='#2a6a22';
  mapShadow(g,x+1,b,6);g.fillStyle='#5a4426';
  if(t===1){const hg=14+(v>>4)%5;g.fillRect(x,b-3,2,3);   // plop
    for(let i=0;i<hg;i++){const hw=Math.round(3*Math.sin(Math.PI*(i+0.5)/hg));g.fillStyle=c;g.fillRect(x+1-hw,b-3-i,hw*2+1,1);g.fillStyle=D;g.fillRect(x+1+hw,b-3-i,1,1);}
    g.fillStyle='#7ccc5c';g.fillRect(x,b-hg+1,1,3);return;}
  if(t===2){g.fillRect(x,b-3,2,3);   // brad
    for(let k=0;k<3;k++){const yb=b-3-k*4;for(let r=0;r<6;r++){const hw=Math.round((6-k*1.5)*(r+1)/6);g.fillStyle=c;g.fillRect(x+1-hw,yb-6+r,hw*2+1,1);g.fillStyle=D;g.fillRect(x+1+hw,yb-6+r,1,1);}}
    return;}
  const r=4+(v>>4)%2,cy=b-4-r;g.fillRect(x,b-5,2,5);
  pcirc(g,x+2,cy+1,r,D);pcirc(g,x+1,cy,r,c);g.fillStyle='#7ccc5c';g.fillRect(x-r+3,cy-r+2,2,1);g.fillRect(x-r+2,cy-r+3,1,1);
  if(t===3)for(let i=0;i<4;i++){g.fillStyle=['#e84a3a','#ffb030'][i%2];g.fillRect(x+1+Math.round(Math.cos(i*1.9)*(r-2)),cy+Math.round(Math.sin(i*1.9)*(r-2)),1,1);}   // fructe
}
function mapBush(g,x,b,v,snow){mapShadow(g,x+1,b,4);
  if(snow){pcirc(g,x+1,b-2,3,'#24503f');pcirc(g,x,b-3,3,'#336650');g.fillStyle='#f4f8fc';g.fillRect(x-2,b-6,5,2);g.fillRect(x-3,b-5,1,1);return;}
  const c=['#3e8a36','#4c9a40'][v%2];pcirc(g,x+1,b-2,3,'#2a6a22');pcirc(g,x,b-3,3,c);pcirc(g,x+4,b-2,2,'#2a6a22');pcirc(g,x+3,b-3,2,c);
  g.fillStyle='#7ccc5c';g.fillRect(x-1,b-5,2,1);}
function mapHay(g,x,b){mapShadow(g,x+1,b,5);const R=(a,c,w,hh,col)=>{g.fillStyle=col;g.fillRect(x+a,b+c,w,hh);};
  R(-3,-7,9,7,'#b88a30');R(-3,-7,9,5,'#e0b850');R(-3,-8,8,1,'#f2d070');
  pcirc(g,x-3,b-4,3,'#c89a38');R(-4,-5,2,1,'#a87a28');R(-3,-4,1,1,'#e8c868');}
function mapRock(g,x,b,C){mapShadow(g,x,b,4);mapEll(g,x,b-2,3,2,C[2]);mapEll(g,x,b-3,3,2,C[0]);g.fillStyle=C[1];g.fillRect(x-2,b-5,3,1);g.fillRect(x-1,b-6,2,1);}
function mapCactus(g,x,b,v){mapShadow(g,x+1,b,4);const R=(a,c,w,hh,col)=>{g.fillStyle=col;g.fillRect(x+a,b+c,w,hh);},hg=9+v%4;
  R(-1,-hg,3,hg,'#48a83e');R(1,-hg,1,hg,'#2e7a30');R(-1,-hg+1,1,hg-1,'#6ac458');
  R(-3,-hg+4,2,1,'#48a83e');R(-3,-hg+1,1,3,'#48a83e');   // brațul stâng
  R(2,-hg+6,2,1,'#2e7a30');R(3,-hg+3,1,4,'#2e7a30');   // brațul drept
  R(0,-hg+2,1,1,'#c8f0a0');R(0,-hg+6,1,1,'#c8f0a0');}
function mapPalm(g,x,b,v){mapShadow(g,x+3,b,6);let tx=x,ty=b;
  for(let i=0;i<13;i++){tx=x+Math.round(Math.sin(i/13*1.3)*3*(v%2?1:-1));ty=b-i;g.fillStyle=i%4<2?'#8a5a2a':'#6a4018';g.fillRect(tx,ty,2,1);}
  for(const a of [0.3,-0.4,-1.2,-1.95,-2.75,-3.4])for(let j=1;j<8;j++){const fx=Math.round(tx+1+Math.cos(a)*j),fy=Math.round(ty+Math.sin(a)*j+j*j*0.09);
    g.fillStyle='#2e7a30';g.fillRect(fx,fy+1,1,1);g.fillStyle='#48a83e';g.fillRect(fx,fy,1,1);}
  g.fillStyle='#5a3010';g.fillRect(tx,ty+1,1,1);g.fillRect(tx+2,ty+2,1,1);}
function mapDune(g,x,b){for(let i=-7;i<=7;i++){const o=Math.round(i*i*0.07);g.fillStyle='#f8dc98';g.fillRect(x+i,b-4+o,1,1);g.fillStyle='#d8b068';g.fillRect(x+i,b-3+o,1,1);}}
// Hambarul roșu, cu acoperiș frânt, și silozul
function mapBarn(g,x0,y0){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(1,29,30,2,'#000');g.globalAlpha=1;
  P(23,9,7,21,'#c8c8d0');P(28,9,2,21,'#9a9aa8');for(let y=12;y<29;y+=4)P(23,y,7,1,'#a8a8b4');
  P(23,8,7,1,'#8a8a98');P(24,7,5,1,'#8a8a98');P(25,6,3,1,'#8a8a98');
  for(let y=5;y<30;y++){const hw=y<9?3+(y-5)*2:y<16?9+Math.round((y-9)/3):11;
    P(12-hw,y,hw*2+1,1,'#c0392b');P(12+hw-2,y,3,1,'#8e2a1e');
    if(y<16){P(12-hw,y,2,1,'#5a2a1a');P(12+hw-1,y,2,1,'#5a2a1a');}}
  P(9,5,7,1,'#5a2a1a');
  P(10,10,5,4,'#f2ecdc');P(11,11,3,2,'#3a1a10');   // fereastra de fân
  P(6,19,13,11,'#f2ecdc');P(7,20,11,10,'#8e2a1e');P(12,20,1,10,'#f2ecdc');   // ușa cu X
  for(let i=0;i<10;i++){P(7+Math.round(i*10/9),20+i,1,1,'#f2ecdc');P(17-Math.round(i*10/9),20+i,1,1,'#f2ecdc');}
}
function mapHouse(g,x0,y0){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(2,29,28,2,'#000');g.globalAlpha=1;
  P(19,3,4,9,'#7a2a18');P(19,3,4,1,'#5a2a1a');   // hornul
  P(5,16,22,13,'#e2c290');P(23,16,4,13,'#c8a46a');P(5,28,22,1,'#a8844a');
  for(let y=5;y<17;y++){const hw=Math.min(13,2+(y-5));P(16-hw,y,hw*2,1,(y-5)%3===2?'#8a3420':'#a8442a');P(16+hw-3,y,3,1,'#7a2a18');}
  P(3,16,26,1,'#7a2a18');
  P(13,21,5,8,'#a8743c');P(13,21,5,1,'#6a4020');P(16,25,1,1,'#ffd23f');
  P(7,19,4,4,'#6a4020');P(8,20,2,2,'#ffd23f');P(21,19,4,4,'#6a4020');P(22,20,2,2,'#ffd23f');
}
function mapMill(g,x0,y0){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(8,29,18,2,'#000');g.globalAlpha=1;
  for(let y=10;y<30;y++){const hw=3+Math.round((y-10)*3/19);P(16-hw,y,hw*2,1,'#e2c290');P(16+hw-2,y,2,1,'#c8a46a');}
  P(14,24,4,6,'#6a4020');P(15,15,2,3,'#6a4020');
  P(11,6,10,4,'#7a2a18');P(12,5,8,1,'#7a2a18');P(11,9,10,1,'#5a2a1a');
}
// Ogorul: grâu sau varză, cu gard
function mapField(g,x0,y0,wheat){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  P(2,3,44,24,'#8a5226');
  for(let y=4;y<26;y+=4){P(3,y,42,2,'#a8683a');P(3,y+2,42,1,'#6e3c18');
    for(let x=4;x<44;x+=3){if(wheat){P(x,y-1,1,3,'#e8c060');if(vhash(x0+x,y0+y)%3===0)P(x,y-2,1,1,'#f8dc98');}
      else if(x%6===1){P(x,y-1,3,2,'#4c9a40');P(x,y-1,1,1,'#7ccc5c');}}}
  P(0,26,48,1,'#a8743c');P(0,29,48,1,'#a8743c');for(let x=0;x<48;x+=9)P(x,24,2,7,'#6a4020');P(46,24,2,7,'#6a4020');
  P(0,3,1,24,'#a8743c');P(47,3,1,24,'#a8743c');P(0,2,2,3,'#6a4020');P(46,2,2,3,'#6a4020');
}
function mapCabin(g,x0,y0){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.15;P(2,29,28,2,'#000');g.globalAlpha=1;
  P(20,2,4,9,'#7a7a8a');P(20,2,4,1,'#f4f8fc');
  P(5,16,22,13,'#8a5a30');for(let y=18;y<29;y+=3)P(5,y,22,1,'#6a4020');P(23,16,4,13,'#6a4020');
  for(let y=5;y<17;y++){const hw=Math.min(14,2+(y-5));P(16-hw,y,hw*2,1,y<14?'#f4f8fc':'#c8d8e8');P(16-hw,y,1,1,'#9aaabb');P(16+hw-1,y,1,1,'#9aaabb');}
  P(2,16,28,1,'#5a3a22');
  P(13,21,5,8,'#3a2414');P(7,19,5,4,'#3a2414');P(8,20,3,2,'#ffd23f');P(20,19,5,4,'#3a2414');P(21,20,3,2,'#ffd23f');
}
function mapSnowman(g,x0,y0){const x=x0+8,b=y0+15,R=(a,c,w,hh,col)=>{g.fillStyle=col;g.fillRect(x+a,b+c,w,hh);};
  mapShadow(g,x+1,b,5);pcirc(g,x,b-5,5,'#b8c8d8');pcirc(g,x,b-5,4,'#ffffff');pcirc(g,x,b-12,4,'#b8c8d8');pcirc(g,x,b-12,3,'#ffffff');
  R(-2,-13,1,1,'#14121c');R(1,-13,1,1,'#14121c');R(0,-6,1,1,'#14121c');R(0,-4,1,1,'#14121c');R(0,-12,3,1,'#e8870e');
  R(-3,-9,7,2,'#e0222c');R(2,-8,2,3,'#e0222c');
  R(-7,-9,3,1,'#6a4020');R(-8,-10,1,1,'#6a4020');R(5,-8,3,1,'#6a4020');R(8,-9,1,1,'#6a4020');}
// Zigurata: tema Mesopotamiei
function mapZigg(g,x0,y0){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(2,30,46,2,'#000');g.globalAlpha=1;
  const tier=(x,y,w,hh)=>{P(x,y,w,hh,'#d0a060');P(x+w-4,y,4,hh,'#b8864a');P(x,y,w,1,'#e8c88a');for(let yy=y+3;yy<y+hh;yy+=3)P(x,yy,w,1,'#b8864a');};
  tier(2,22,44,8);tier(8,15,32,7);tier(14,9,20,6);
  P(19,3,10,6,'#c8945a');P(19,3,10,1,'#e8c88a');P(26,3,3,6,'#a87640');P(22,5,3,4,'#5a3a22');   // templul de sus
  for(let y=9;y<30;y+=2){P(21,y,6,1,'#e8c88a');P(21,y+1,6,1,'#c8945a');}   // scările
}
// Litere mici, scrise pe o pânză
function mapTiny(g,s,x,y,col){const keep=ctx;ctx=g;try{tinyTxt(s,x,y,col);}finally{ctx=keep;}}
// Cafeneaua, mică
function mapCafe(g,x0,y0,snow){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(1,29,30,2,'#000');g.globalAlpha=1;
  P(21,1,5,8,'#a8442a');P(21,4,5,1,'#7a2a18');P(20,0,7,2,'#5a2a1a');if(snow)P(20,0,7,1,'#f4f8fc');   // hornul
  for(let y=4;y<13;y++){const l=Math.round(8-(y-4)*0.9),r=Math.round(24+(y-4)*0.9);P(l,y,r-l,1,(y-4)%3===2?'#2a2026':'#3e3238');P(l,y,1,1,'#54464e');}
  if(snow){P(8,3,16,2,'#f4f8fc');P(7,4,2,1,'#f4f8fc');P(23,4,2,1,'#f4f8fc');}
  P(1,13,30,7,'#16121a');P(1,20,30,1,'#ffd23f');mapTiny(g,'CAFE',x0+16-(tinyW('CAFE')>>1),y0+14,'#ffd23f');
  P(3,21,26,9,'#6e5040');P(26,21,3,9,'#56392c');
  P(5,23,6,5,'#e0a818');P(6,24,4,3,'#ffe9a0');P(21,23,6,5,'#e0a818');P(22,24,4,3,'#ffe9a0');
  P(13,22,6,8,'#3a2414');P(14,23,4,7,'#a8743c');P(17,26,1,1,'#ffd23f');
}
// Restaurantul MESOPOTAMIA, mic
function mapRest(g,x0,y0,snow){const P=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x0+x,y0+y,w,hh);};
  g.globalAlpha=0.18;P(1,30,46,2,'#000');g.globalAlpha=1;
  P(35,1,6,9,'#a8442a');P(35,4,6,1,'#7a2a18');P(34,0,8,2,'#5a2a1a');if(snow)P(34,0,8,1,'#f4f8fc');
  for(let y=3;y<12;y++){const l=Math.round(10-(y-3)*1.1),r=Math.round(38+(y-3)*1.1);P(l,y,r-l,1,(y-3)%3===2?'#2a2026':'#3e3238');P(l,y,1,1,'#54464e');}
  if(snow){P(10,2,28,2,'#f4f8fc');P(9,3,2,1,'#f4f8fc');P(37,3,2,1,'#f4f8fc');}
  P(0,12,48,7,'#16121a');P(0,19,48,1,'#ffd23f');mapTiny(g,'MESOPOTAMIA',x0+24-(tinyW('MESOPOTAMIA')>>1),y0+13,'#ffd23f');
  P(2,20,44,10,'#a8442a');for(let y=22;y<30;y+=3)P(2,y,44,1,'#7a2a18');
  for(let y=20,row=0;y<30;y+=3,row++)for(let x=2+(row%2)*3;x<46;x+=6)P(x,y,1,2,'#7a2a18');
  P(2,20,2,10,'#5a3a22');P(44,20,2,10,'#5a3a22');P(17,20,2,10,'#5a3a22');P(29,20,2,10,'#5a3a22');
  P(6,22,9,5,'#e0a818');P(7,23,7,3,'#ffe9a0');P(33,22,9,5,'#e0a818');P(34,23,7,3,'#ffe9a0');
  P(20,21,8,9,'#3a2414');P(21,22,6,8,'#a8743c');P(22,23,4,2,'#ffe9a0');P(25,26,1,1,'#ffd23f');
  P(2,30,44,1,'#8a5a30');
}
// ===== Pânzele: o dată, și din nou când se schimbă drumurile =====
function mapPaint(){
  if(!MAPC||MAPC.map!==MAP){const P=mapPlan(),wp=MAP.h.w*TS,hp=MAP_ROWS*TS,[gc,gg]=mkCanvas(wp,hp),[oc,og]=mkCanvas(wp,hp);
    mapGround(gg,P);for(const o of P.objs)o.f(og);MAPC={map:MAP,plan:P,ground:gc,objs:oc,full:mkCanvas(wp,hp)};}
  const [f,g]=MAPC.full;g.clearRect(0,0,f.width,f.height);g.drawImage(MAPC.ground,0,0);
  const vis=mapRoads(g);mapBridges(g,MAPC.plan,vis);g.drawImage(MAPC.objs,0,0);
}
// ===== Ce se mișcă: apa, morile, fumul, fulgii =====
function mapLife(P,cx){const vis=x=>x>cx-40&&x<cx+W+40,HP=MAP_ROWS*TS;
  if(P.river!=null)for(let k=0;k<16;k++){const y=Math.floor((G.t*0.6+k*16.3)%HP),x=P.riverX(y)-3+vhash(k,5)%6;
    if(vis(x)&&!P.bridges.has(Math.floor(y/TS))){ctx.fillStyle='#d8f0ff';ctx.fillRect(x,y,2,1);}}
  // Rața de pe iaz
  for(const d of P.ducks){if(!vis(d.cx))continue;const a=G.t*0.006+d.ph,x=Math.round(d.cx+Math.cos(a)*d.rx*0.55),y=Math.round(d.cy+Math.sin(a)*d.ry*0.4),f=Math.sin(a)>0?-1:1,hx=f>0?x+2:x-3;
    ctx.fillStyle='#a8e0ff';ctx.fillRect(x-4,y+2,9,1);
    ctx.fillStyle='#ffffff';ctx.fillRect(x-3,y-1,6,3);ctx.fillRect(hx,y-3,2,2);ctx.fillRect(f>0?x-4:x+3,y-2,1,1);
    ctx.fillStyle='#d0d4de';ctx.fillRect(x-2,y,4,1);ctx.fillStyle='#ffc21a';ctx.fillRect(f>0?x+4:x-4,y-2,1,1);
    ctx.fillStyle='#14121c';ctx.fillRect(f>0?x+3:x-3,y-3,1,1);}
  for(const w of P.mills){if(!vis(w.x))continue;const a=G.t*0.03;
    for(let k=0;k<4;k++){const an=a+k*TAU/4,c=Math.cos(an),s=Math.sin(an);
      for(let j=2;j<=11;j++){ctx.fillStyle='#5a3a22';ctx.fillRect(Math.round(w.x+c*j),Math.round(w.y+s*j),1,1);
        if(j>4)for(let q=1;q<=2;q++){ctx.fillStyle='#f2ecdc';ctx.fillRect(Math.round(w.x+c*j-s*q),Math.round(w.y+s*j+c*q),1,1);}}}
    ctx.fillStyle='#3a2414';ctx.fillRect(w.x-1,w.y-1,2,2);}
  for(const s of P.smoke){if(!vis(s.x))continue;
    for(let k=0;k<4;k++){const t=((G.t*0.4+k*25)%100)/100;ctx.globalAlpha=0.6*(1-t);pcirc(ctx,s.x+Math.round(t*6+Math.sin(t*6+k)*1.5),Math.round(s.y-t*16),1+Math.round(t*2),'#e4eaf0');}
    ctx.globalAlpha=1;}
  // Fulgi, doar peste iarnă
  const zs=MAP.h.zones[0],ze=MAP.h.zones[1]||MAP.h.w;
  if(zs!=null&&ze>zs)for(let i=0;i<70;i++){const x0=zs*TS+vhash(i,11)%((ze-zs)*TS),y=Math.floor((vhash(i,12)%HP+G.t*(0.25+(i%3)*0.12))%HP),x=Math.round(x0+Math.sin(G.t*0.02+i)*3);
    if(!vis(x)||mapZone(x,y)!==1)continue;const s=i%5===0?2:1;ctx.fillStyle=i%4?'#ffffff':'#c4d4e2';ctx.fillRect(x,y,s,s);}
}
// ===== Punctele, lacătele, curcanul =====
function mapPad(x,y,st,mark){
  const C=st==='done'?['#ffd23f','#b88a10','#fff3b0','#7a4a00']:st==='open'?['#e8323e','#a01822','#ff6a72','#ffffff']:['#4a4466','#2a2640','#6a6488','#8a84a8'];
  ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+4,7,4,'#000');ctx.globalAlpha=1;
  mapEll(ctx,x,y+2,7,4,C[1]);mapEll(ctx,x,y,7,4,C[1]);mapEll(ctx,x,y,6,3,C[0]);
  ctx.fillStyle=C[2];ctx.fillRect(x-3,y-3,4,1);ctx.fillRect(x-5,y-2,1,1);
  icon(mark,x-(mark[0].length>>1),y-(mark.length>>1),C[3]);}
// Startul: cuibul curcanului
function mapNest(x,y){ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+4,8,3,'#000');ctx.globalAlpha=1;
  mapEll(ctx,x,y+1,8,4,'#6a4018');mapEll(ctx,x,y,7,3,'#8a5a2a');mapEll(ctx,x,y+1,5,2,'#5a3010');
  ctx.fillStyle='#e8c060';for(const [a,b] of [[-7,0],[-5,-3],[2,-3],[6,-1],[-3,3],[4,3],[7,1]])ctx.fillRect(x+a,y+b,2,1);
  mapEll(ctx,x-2,y,2,2,'#f2ecdc');mapEll(ctx,x+2,y+1,2,2,'#e8e0cc');ctx.fillStyle='#ffffff';ctx.fillRect(x-3,y-1,1,1);}
// Checkpointul: steagul din joc, mic
function mapFlag(x,y,on){ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+3,5,2,'#000');ctx.globalAlpha=1;
  mapEll(ctx,x,y+1,5,3,'#5a5448');mapEll(ctx,x,y,5,2,'#8a8478');
  ctx.fillStyle='#cfd3dc';ctx.fillRect(x-1,y-15,2,16);ctx.fillStyle='#ffd23f';ctx.fillRect(x-2,y-17,4,3);
  for(let i=0;i<9;i++){const o=on?Math.round(Math.sin(G.t*0.2-i*0.6)):0;ctx.fillStyle=on?(i<1?'#c08010':'#ffcf40'):'#8a8a9a';ctx.fillRect(x+1+i,y-14+o,1,7-Math.floor(i/4));}}
// Lacătul auriu și câte pene îi trebuie; dx, dy, a: când tremură sau sare
function mapLock(k,dx=0,dy=0,a=1){const x=k.x*TS+8+dx,y=k.y*TS+8+dy,R=(p,q,w,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x+p,y+q,w,hh);};
  ctx.globalAlpha=0.25*a;mapEll(ctx,k.x*TS+9,k.y*TS+13,5,2,'#000');ctx.globalAlpha=a;
  R(-3,-7,7,1,'#7a4a08');R(-3,-6,1,3,'#7a4a08');R(3,-6,1,3,'#7a4a08');R(-2,-6,5,1,'#c08010');   // toarta
  R(-5,-3,11,8,'#7a4a08');R(-4,-2,9,6,'#ffd23f');R(-4,3,9,1,'#e0a020');R(-4,-2,9,1,'#fff3b0');
  R(-1,-1,3,2,'#5a3008');R(0,1,1,2,'#5a3008');ctx.globalAlpha=1;
  if(dy)return;const t=String(k.n),w=tinyW(t)+14,bx=x-(w>>1);uiBox(bx,y-23,w,12);drawGoldMini(bx+3,y-21,'got');tinyTxt(t,bx+10,y-19,'#ffd23f');}
// Lacătul care se deschide: tremură, sare și dispare, cu sclipiri
function mapLockFx(k,t){
  if(t<24){mapLock(k,(t>>1)%2?1:-1);return;}
  const u=(t-24)/36,x=k.x*TS+8,y=k.y*TS+8;mapLock(k,0,-Math.round(Math.sin(Math.min(1,u*1.4)*Math.PI*0.5)*16),Math.max(0,1-u*1.3));
  for(let i=0;i<6;i++){const a=i/6*TAU+u*2,r=6+u*16,sx=Math.round(x+Math.cos(a)*r),sy=Math.round(y-6+Math.sin(a)*r*0.7);
    ctx.fillStyle=i%2?'#fff3b0':'#ffffff';ctx.fillRect(sx-1,sy,3,1);ctx.fillRect(sx,sy-1,1,3);}}
function mapNodes(m){const P=MAPC.plan,locks=new Set(),f=m.fx[0];
  for(const l of MAP.links){const k=l.lock;if(!k||l.secret||MAPS.open[lockKey(k)]||locks.has(k))continue;locks.add(k);
    if(f&&f.k==='lock'&&f.lock===k)mapLockFx(k,f.t);
    else mapLock(k,m.shake&&m.shake.lock===k?Math.round(Math.sin(m.shake.t*1.6)*2):0);}
  for(const n of MAP.h.nodes){const x=n.x*TS+8,y=n.y*TS+8,reach=m.reach.has(n.id);
    if(n.t==='secret'&&!reach)continue;
    if(n.t==='start'){mapNest(x,y);continue;}
    if(n.t==='cp'){mapFlag(x,y,reach);continue;}
    const st=MAPS.done[n.id]?'done':reach?'open':'shut';mapPad(x,y,st,n.t==='bonus'?STAR_ICON:DOT_ICON);
    const def=n.lvl?mapDef(n.lvl):null,th=def&&THEMES[def.theme];
    if(th&&th.night){icon(MOON_ICON,x+6,y-8,'#1c1730');icon(MOON_ICON,x+5,y-9,'#fff3b0');}
    if(n.label){const d=P.lab.get(n.id)||[0,1],tw=tinyW(n.label);
      const lx=d[0]>0?x+9:d[0]<0?x-13-tw:x-((tw+4)>>1),ly=d[1]>0?y+8:d[1]<0?y-17:y-4;
      ctx.fillStyle='rgba(16,8,32,0.7)';ctx.fillRect(lx,ly,tw+4,9);tinyTxt(n.label,lx+2,ly+2,st==='shut'?'#8a84a8':'#ffffff');}}
}
// Săgețile spre drumurile deschise
function mapArrows(m){if(m.walk||m.fx.length)return;const x=m.at.x*TS+8,y=m.at.y*TS+8,b=(G.t>>4)%2;
  for(const l of MAP.from.get(m.at.id)){if(!m.open.has(l))continue;const [dx,dy]=l.dir,I=dx>0?ARROW_ICON.r:dx<0?ARROW_ICON.l:dy<0?ARROW_ICON.u:ARROW_ICON.d;
    const ax=x+dx*(14+b)-(I[0].length>>1),ay=y-2+dy*(14+b)-(I.length>>1);icon(I,ax+1,ay+1,'#1c1730');icon(I,ax,ay,'#ffffff');}}
function mapTurkey(m){const S=tkSmall(),x=Math.round(m.x),y=Math.round(m.y);
  const img=(m.walk?S.WK[Math.floor(m.dist/TK_WALK_PX)%6]:((G.t>>5)%4===3?S.I||S.A:S.A))[m.face>0?'r':'l'];
  if(m.walk){ctx.globalAlpha=0.25;mapEll(ctx,x,y+4,5,1,'#000');ctx.globalAlpha=1;}
  ctx.drawImage(img,x-(img.width>>1),y+4-img.height);
  mapArrows(m);}
// ===== Pe ecran: sus vieți și pene, jos nivelul pe care stai =====
function mapHUD(m){
  ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,W,15);
  ctx.drawImage(headImg(),6,3);txt('X'+G.lives,16,4,'#fff');
  drawGoldMini(42,3,'got');txt(goldFound()+'/'+goldTotal(),50,4,'#ffd23f');
  txt(MAP_ZNAME[mapZone(m.x,m.y)],W/2,4,'#9fe8ff',1,'c');
  txt('ESC - MENIU',W-5,4,'#ffffff',1,'r');}
function mapCard(m){m.card=null;if(m.walk||m.fx.length)return;const n=m.at,top=m.y>VH-74;   // jos e curcanul: cartonașul sus
  if(mapLvlNode(n)){const def=mapDef(n.lvl),w=200,h=42,x=Math.round(W/2-w/2),y=top?20:VH-h-6,th=THEMES[def.theme]||{};
    uiBox(x,y,w,h);ctx.fillStyle='#0d0b14';ctx.fillRect(x+4,y+4,62,34);drawLvlThumb(def,x+5,y+5,60,32);
    txt(n.t==='bonus'?'NIVEL BONUS':n.t==='secret'?'NIVEL SECRET':'NIVELUL '+n.label,x+72,y+6,'#9fe8ff',1,'l',null);
    txt(mapName(n.lvl),x+72,y+17,'#ffffff',1,'l',null);
    if(th.night)icon(MOON_ICON,x+w-11,y+7,'#fff3b0');
    const k=goldCounts()[LEVELS.indexOf(def)]||0;
    for(let j=0;j<k;j++)drawGoldMini(x+72+j*8,y+29,goldSaved(def.id,j)?'got':'empty');
    // Butonul de intrare, ca cel de pe ecranul nivelului
    const bw=44,bx=x+w-bw-5,by=y+h-17;uiBox(bx,by,bw,13,'#e8323e','#ffffff','#ff6a72','#a01822');txt('INTRĂ',bx+bw/2,by+3,'#ffffff',1,'c','#7a0a10');
    txt('→',bx-10+((G.t>>4)%2),by+3,'#ffffff',1,'l','#000');
    m.card={x,y,w,h};return;}
  const s=n.t==='cp'?'CHECKPOINT':n.t==='start'?'START':'',w=[...s].length*6+16,x=Math.round(W/2-w/2),y=top?20:VH-21;
  if(s){uiBox(x,y,w,15);txt(s,W/2,y+4,'#ffffff',1,'c',null);}}
function mapDraw(){
  const m=G.map,cx=Math.round(m.cx),f=m.fx[0];
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,VH);ctx.drawImage(MAPC.full[0],-cx,0);
  ctx.save();ctx.translate(-cx,0);
  if(f&&f.k==='road')mapRoadGrow(ctx,f.l,f.s);
  mapLife(MAPC.plan,cx);mapNodes(m);mapTurkey(m);ctx.restore();
  mapHUD(m);mapCard(m);
}
// Ecranul nivelului: lumea și penele nivelului, în locul drumului vechi
function mapIntroInfo(y){const n=MAP&&MAP.byId.get(G.mapNode);if(!n)return;
  const z=mapNodeZone(n),def=LEVELS[G.level],k=goldCounts()[G.level]||0,x0=Math.round(W/2-(k*8-3)/2);
  txt('LUMEA '+(z+1)+' - '+MAP_ZNAME[z],W/2,y,'#9fe8ff',1,'c','#000');
  for(let j=0;j<k;j++)drawGoldMini(x0+j*8,y+12,goldSaved(def.id,j)?'got':'empty');}
