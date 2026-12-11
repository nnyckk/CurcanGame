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
// Terenul unei celule: pictat sau al lumii (0 iarbă, 1 zăpadă, 2 nisip)
const MAP_TI={g:0,z:1,n:2},MAP_TCOL={g:'#5cc23a',z:'#f2f6fa',n:'#e8c47a',w:'#3a8ee8',i:'#c4e6f6'};
const mapT=(c,r)=>{const row=MAP.h.ter&&MAP.h.ter[r];return row&&c>=0&&c<row.length?row[c]:'.';};
const mapWet=(c,r)=>{const t=mapT(c,r);return t==='w'||t==='i';};
function mapLandT(c,r){const t=mapT(c,r);if(MAP_TI[t]!=null)return MAP_TI[t];
  if(t==='w'||t==='i')for(const [dx,dy] of MAP_DIRS){const q=mapT(c+dx,r+dy);if(MAP_TI[q]!=null)return MAP_TI[q];}
  return mapZone(c*TS+8,r*TS+8);}
// Ce stă pe hartă și unde: apă, clădiri, copaci
function mapPlan(){
  const h=MAP.h,R=MAP_ROWS,used=Array.from({length:R},()=>new Uint8Array(h.w)),P={objs:[],smoke:[],mills:[],ducks:[],wcells:[],lab:new Map(),lands:[]};
  const inB=(c,r)=>c>=0&&c<h.w&&r>=0&&r<R,mark=(c,r)=>{if(inB(c,r))used[r][c]=1;};
  const near=(c,r)=>{for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)if(MAP.isP(x,y))return true;return false;};
  const free=(c,r)=>inB(c,r)&&!used[r][c]&&!near(c,r)&&!mapWet(c,r)&&h.grid[r][c]!=='x';   // x: fără decor
  const loose=(c,r)=>inB(c,r)&&!used[r][c]&&!MAP.isP(c,r)&&!mapWet(c,r);   // lângă drum: doar clădirile punctelor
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
  // Clădirile puse de mână (editorul de hartă)
  const hand=Array.isArray(h.objs);
  if(hand)for(const o of h.objs){const s=MAP_BLD[o.k];if(s)put(o.k,o.x,o.y,s[0],s[1]);}
  // Clădirile punctelor: cafeneaua la bonus, restaurantul la final
  for(const n of h.nodes){const def=n.lvl?mapDef(n.lvl):null;if(!def)continue;
    const k=n.t==='bonus'?'cafe':mapFinal(def)?'rest':null;if(!k)continue;const w=k==='rest'?3:2;
    const s=spot(n.x-w-2,n.x+w+3,w,2,loose,(c,r)=>-Math.hypot(c+w/2-n.x-0.5,r+1-n.y-0.5));
    if(s)put(k,s[0],s[1],w,2);}
  // Pe zone: case, câmpuri
  const LANDS=[[['barn',2,2],['mill',2,2],['field',3,2],['house',2,2],['field',3,2],['house',2,2]],
    [['cabin',2,2],['snowman',1,1]],[['zigg',3,2]]];
  if(!hand)LANDS.forEach((list,z)=>{const [a,b]=zr(z);if(b-a<5)return;
    list.forEach(([k,w,hh],i)=>{const s=spot(a+1,b-1,w,hh,free,(c,r)=>(k==='zigg'?-(c-a)*2-Math.abs(r-6):spread(c,r)*2)+(vhash(c*31+r,i+z*9)%100)/25);   // zigurata: la intrarea în deșert
      if(s){put(k,s[0],s[1],w,hh);P.lands.push({k,x:s[0],y:s[1]});}});});
  mapWaterPlan(P);
  // Copaci, tufe, pietre: unde a rămas loc
  for(let r=0;r<R;r++)for(let c=0;c<h.w;c++)if(free(c,r))mapBits(P,c,r);
  P.objs.sort((a,b)=>a.y-b.y);
  return P;
}
// Nivelul cu restaurantul
const MAP_FIN=new WeakMap();
const mapFinal=def=>{if(MAP_FIN.has(def))return MAP_FIN.get(def);let v=false;try{const g=def.build().goalDef;v=!!g&&g.type==='restaurant';}catch(e){}MAP_FIN.set(def,v);return v;};
function mapLand(P,k,x0,y0,w,hh){const add=(f,yy=y0+hh*TS-2)=>P.objs.push({y:yy,f}),snow=mapZone(x0+w*8,y0+hh*8)===1;
  switch(k){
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
  const x=c*TS+8,y=r*TS+12,z=mapLandT(c,r),hs=vhash(c,r+101),k=hs%100,v=hs>>>16,bx=x+((hs>>>8)%9)-4,by=y+((hs>>>12)%5)-2;
  const add=(yy,f)=>P.objs.push({y:yy,f}),firC=['#2b5a4a','#24503f','#336650'],wet=MAP_DIRS.some(([dx,dy])=>mapT(c+dx,r+dy)==='w');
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
    if(wet&&k<40)add(by,g=>mapPalm(g,bx,by,v));   // oaza: palmieri lângă apă
    else if(k<6)add(by,g=>mapCactus(g,bx,by,v));
    else if(k<10)add(by,g=>mapPalm(g,bx,by,v));
    else if(k<16)add(by,g=>mapRock(g,bx,by,['#b8864a','#d0a060','#8a5e30']));
    else if(k<26)add(-1,g=>mapDune(g,bx,by));
  }}
// ===== Solul: iarbă, zăpadă, nisip; apa și gheața =====
let MAP_GROUND=null;
function mapGround(g){
  const h=MAP.h,WP=h.w*TS,HP=MAP_ROWS*TS,isle=h.nodes.filter(n=>mapWet(n.x,n.y)).map(n=>n.x+','+n.y).join(';');
  const key=h.w+'|'+h.zones.join()+'|'+(h.ter||[]).join('')+'|'+isle;
  if(!MAP_GROUND||MAP_GROUND.key!==key){const [c,gg]=mkCanvas(WP,HP);mapGrass(gg,WP,HP);mapWater(gg,WP,HP);MAP_GROUND={key,c};}
  g.drawImage(MAP_GROUND.c,0,0);}
// Iarba, zăpada, nisipul
function mapGrass(g,WP,HP){const nz=MAP.h.zones.length;
  for(let y=0;y<HP;y+=4)for(let x=0;x<WP;x+=4){
    // Marginea unui petic pictat: ondulată
    const c=Math.floor((x+2+Math.round((mapNoise(x,y,10,41)-0.5)*12))/TS),r=Math.floor((y+2+Math.round((mapNoise(x,y,10,43)-0.5)*12))/TS);
    let z;
    if(mapT(c,r)!=='.')z=mapLandT(c,r);
    else{z=mapZone(x+2,y+2);
      // Trecerea: pete din zona vecină, lângă graniță
      for(let k=0;k<nz;k++){const d=x+2-mapEdge(k,y+2);if(Math.abs(d)<24&&vhash(x>>3,(y>>3)+k*977)%100<(24-Math.abs(d))*2)z=d<0?k+1:k;}}
    const C=MAP_PAL[Math.min(z,2)];g.fillStyle=mapNoise(x,y,28,z*5)>0.6?C.g2:C.g;g.fillRect(x,y,4,4);}
  // Smocuri, flori, troienițe, valuri de nisip
  for(let y=0;y<HP;y+=8)for(let x=0;x<WP;x+=8){const hs=vhash(x>>3,(y>>3)+5000),k=hs%23,c=Math.floor((x+4)/TS),r=Math.floor((y+4)/TS);if(mapWet(c,r))continue;
    const z=mapT(c,r)==='.'?mapZone(x+4,y+4):mapLandT(c,r),C=MAP_PAL[z];
    const px=x+(hs>>>5)%5,py=y+(hs>>>9)%5,R=(a,b,w,hh,c)=>{g.fillStyle=c;g.fillRect(px+a,py+b,w,hh);};
    if(z===0){if(k<3){R(0,1,1,2,C.gD);R(2,0,1,3,C.gD);R(1,1,1,2,C.gL);}
      else if(k===3){const f=['#ffffff','#ffe14a','#ff8ac0'][(hs>>>13)%3];R(0,1,3,1,f);R(1,0,1,3,f);R(1,1,1,1,'#ffd23f');}}
    else if(z===1){if(k<3){R(0,1,4,1,C.gD);R(1,0,2,1,'#ffffff');}}
    else if(k<4){R(0,1,4,1,C.gD);R(1,0,3,1,C.gL);}
    else if(k===4){R(0,0,2,1,'#b8864a');R(0,1,2,1,'#8a5e30');}}
}
// Malul apei, pe terenuri: marginea, apoi nisipul sau pietrele
const MAP_SHORE=[['#3a8a28','#c8a06a'],['#b4c4d4','#8a9cb0'],['#c8a058','#b8864a']];
const mapHex=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
// Apa și gheața: pe pixeli, cu mal ondulat și colțuri rotunde
function mapWater(g,WP,HP){const h=MAP.h,T=h.ter;if(!T||!T.some(r=>/[wi]/.test(r)))return;
  const M=new Uint8Array(WP*HP),S=new Uint8Array(WP*HP),liq=[],bank=[],rim=[],R0=5;
  const kind=(c,r)=>{if(c<0||c>=h.w||r<0||r>=MAP_ROWS)return -1;const t=T[r][c];return t==='w'?1:t==='i'?2:0;};
  const ins=(a,b,s)=>2+Math.floor(mapNoise(a,b,6,s)*2.99);
  for(let r=0;r<MAP_ROWS;r++)for(let c=0;c<h.w;c++){const k=kind(c,r);if(k<=0)continue;
    const same=(dc,dr)=>{const v=kind(c+dc,r+dr);return v===k||v<0;},L=same(-1,0),Rt=same(1,0),U=same(0,-1),D=same(0,1),x0=c*TS,y0=r*TS;
    const iT=[],iB=[];for(let i=0;i<TS;i++){iT.push(U?0:ins(x0+i,y0,41));iB.push(D?0:ins(x0+i,y0+TS,43));}
    for(let ly=0;ly<TS;ly++){const py=y0+ly,iL=L?0:ins(x0,py,31),iR=Rt?0:ins(x0+TS,py,37);
      for(let lx=0;lx<TS;lx++){if(lx<iL||lx>=TS-iR||ly<iT[lx]||ly>=TS-iB[lx])continue;
        // Colțurile, rotunde
        const qx=lx<8?(L?-1:lx-iL):(Rt?-1:TS-1-iR-lx),qy=ly<8?(U?-1:ly-iT[lx]):(D?-1:TS-1-iB[lx]-ly);
        if(qx>=0&&qy>=0&&qx<R0&&qy<R0){const a=R0-qx-0.5,b=R0-qy-0.5;if(a*a+b*b>R0*R0)continue;}
        const i=py*WP+x0+lx;M[i]=k;liq.push(i);}}}
  // Insulele: sub punctele puse pe apă
  for(const n of h.nodes){if(kind(n.x,n.y)<=0)continue;const cx=n.x*TS+8,cy=n.y*TS+9;
    for(let y=cy-7;y<=cy+7;y++)for(let x=cx-10;x<=cx+10;x++){if(x<0||y<0||x>=WP||y>=HP)continue;const a=(x+0.5-cx)/10,b=(y+0.5-cy)/7;if(a*a+b*b<=1)M[y*WP+x]=0;}}
  // Malul: un pixel de nisip, apoi marginea
  for(const i of liq){const k=M[i];if(!k)continue;const x=i%WP,y=(i-x)/WP;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=WP||Y>=HP)continue;const j=Y*WP+X;if(!M[j]&&!S[j]){S[j]=k;bank.push(j);}}}
  for(const j of bank){const x=j%WP,y=(j-x)/WP;
    for(const [dx,dy] of MAP_DIRS){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=WP||Y>=HP)continue;const q=Y*WP+X;if(!M[q]&&!S[q]){S[q]=S[j]+2;rim.push(q);}}}
  const [wc,wg]=mkCanvas(WP,HP),img=wg.createImageData(WP,HP),Dt=img.data,LT=[];
  for(let r=0;r<MAP_ROWS;r++)for(let c=0;c<h.w;c++)LT.push(mapLandT(c,r));
  const put=(i,col)=>{const o=i*4;Dt[o]=col[0];Dt[o+1]=col[1];Dt[o+2]=col[2];Dt[o+3]=255;};
  const CW=['#3a8ee8','#2662b8','#a8e0ff'].map(mapHex),CI=['#c4e6f6','#a6d2ea','#e6f6fe'].map(mapHex),SH=MAP_SHORE.map(p=>p.map(mapHex)),SI=['#d6e2ee','#a6d2ea'].map(mapHex);
  // Sus, umbra malului; din loc în loc, sclipiri
  for(const i of liq){const k=M[i];if(!k)continue;const x=i%WP,y=(i-x)/WP,C=k===1?CW:CI;
    put(i,y>0&&M[i-WP]!==k?C[1]:y%4===1&&vhash(x>>2,y*3+k)%(k===1?19:11)===0?C[2]:C[0]);}
  for(const arr of [bank,rim])for(const j of arr){const x=j%WP,y=(j-x)/WP,s=S[j];
    put(j,s===2?SI[1]:s===4?SI[0]:SH[LT[Math.floor(y/TS)*h.w+Math.floor(x/TS)]][s===1?1:0]);}
  wg.putImageData(img,0,0);g.drawImage(wc,0,0);
  // Papura și nuferii la fermă, crăpăturile gheții
  const F=(x,y,w,hh,c)=>{g.fillStyle=c;g.fillRect(x,y,w,hh);};
  for(let r=0;r<MAP_ROWS;r++)for(let c=0;c<h.w;c++){const k=kind(c,r);if(k<=0||MAP.node(c,r))continue;const x0=c*TS,y0=r*TS,hs=vhash(c,r+71);
    if(k===2){if(hs%3===0){let x=x0+4+hs%5,y=y0+5+(hs>>>4)%4;g.fillStyle='#ffffff';for(let i=0;i<7;i++){g.fillRect(x,y,1,1);x++;if(i%3===1)y++;}}continue;}
    if(LT[r*h.w+c]!==0)continue;
    const n=MAP_DIRS.filter(([dx,dy])=>kind(c+dx,r+dy)===1).length;
    if(kind(c-1,r)===0&&hs%3===0){for(let i=0;i<3;i++){const x=x0+1+i*2,y=y0+8+(i%2);F(x,y,1,6,'#3a8a28');F(x,y-2,1,3,'#6e3c18');}}
    else if(n>=3&&(hs>>>6)%4===0){const x=x0+5+(hs>>>9)%6,y=y0+6+(hs>>>13)%5;
      F(x-2,y,5,2,'#2f7a2a');F(x-1,y-1,3,1,'#2f7a2a');F(x-1,y-1,2,1,'#5aa83a');
      if((hs>>>17)%2){F(x,y-1,2,2,'#ff9ac0');F(x,y-1,1,1,'#ffffff');}}}
}
// Apa: sclipirile și câte o rață pe lacurile fermei
function mapWaterPlan(P){const h=MAP.h,seen=new Set(),open=(x,y)=>mapT(x,y)==='w'&&!MAP.isP(x,y);
  for(let r=0;r<MAP_ROWS;r++)for(let c=0;c<h.w;c++){if(mapT(c,r)!=='w'||seen.has(c+','+r))continue;
    const body=[],q=[[c,r]];seen.add(c+','+r);
    while(q.length){const [x,y]=q.pop();body.push([x,y]);
      for(const [dx,dy] of MAP_DIRS){const k=(x+dx)+','+(y+dy);if(mapT(x+dx,y+dy)==='w'&&!seen.has(k)){seen.add(k);q.push([x+dx,y+dy]);}}}
    for(const b of body)if(!MAP.isP(b[0],b[1]))P.wcells.push(b);
    if(body.length<4||mapLandT(c,r)!==0)continue;
    const nb=([x,y])=>MAP_DIRS.filter(([dx,dy])=>open(x+dx,y+dy)).length;let best=null;
    for(const b of body)if(open(b[0],b[1])&&(!best||nb(b)>nb(best)))best=b;
    if(!best)continue;const [x,y]=best,L=open(x-1,y),Rt=open(x+1,y),U=open(x,y-1),D=open(x,y+1);
    P.ducks.push({cx:x*TS+8+(Rt&&!L?6:L&&!Rt?-6:0),cy:y*TS+8+(D&&!U?3:U&&!D?-3:0),ax:L&&Rt?11:L||Rt?6:2,ay:U&&D?5:U||D?3:1,ph:vhash(x,y)%100});}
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
// Podurile: unde un drum care se vede trece peste apă
function mapBridges(g,vis){for(const s of vis){const i=s.indexOf(','),x=+s.slice(0,i),y=+s.slice(i+1);if(mapT(x,y)==='w'&&!MAP.node(x,y))mapBridge(g,x,y);}}
function mapBridge(g,x,y){const cx=x*TS+8,cy=y*TS+8,F=(a,b,w,hh,c)=>{g.fillStyle=c;g.fillRect(a,b,w,hh);};
  const P=(dx,dy)=>MAP.isP(x+dx,y+dy),L=P(-1,0),R=P(1,0),U=P(0,-1),D=P(0,1);
  // Malul sau insula: acolo podul intră puțin, cu stâlpi
  const dry=(dx,dy)=>mapT(x+dx,y+dy)!=='w'||!!MAP.node(x+dx,y+dy);
  const plank=i=>i%3===2?'#6a4020':Math.floor(i/3)%2?'#946232':'#a8743c';
  if(L||R||!(U||D)){const a=L?x*TS-(dry(-1,0)?3:0):cx-6,b=R?x*TS+TS+(dry(1,0)?3:0):cx+6;
    for(let i=a;i<b;i++)F(i,cy-4,1,8,plank(i));
    F(a,cy-6,b-a,2,'#5a3a22');F(a,cy+4,b-a,2,'#5a3a22');F(a,cy-6,b-a,1,'#7a5232');
    if(L&&dry(-1,0)){F(a-1,cy-7,2,3,'#3a2414');F(a-1,cy+3,2,3,'#3a2414');}
    if(R&&dry(1,0)){F(b-1,cy-7,2,3,'#3a2414');F(b-1,cy+3,2,3,'#3a2414');}}
  if(U||D){const a=U?y*TS-(dry(0,-1)?3:0):cy-6,b=D?y*TS+TS+(dry(0,1)?3:0):cy+6;
    for(let i=a;i<b;i++)F(cx-4,i,8,1,plank(i));
    F(cx-6,a,2,b-a,'#5a3a22');F(cx+4,a,2,b-a,'#5a3a22');F(cx-6,a,1,b-a,'#7a5232');
    if(U&&dry(0,-1)){F(cx-7,a-1,3,2,'#3a2414');F(cx+4,a-1,3,2,'#3a2414');}
    if(D&&dry(0,1)){F(cx-7,b-1,3,2,'#3a2414');F(cx+4,b-1,3,2,'#3a2414');}}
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
// Planul, solul, obiectele
function mapCache(){if(MAPC&&MAPC.map===MAP)return;
  const P=mapPlan(),wp=MAP.h.w*TS,hp=MAP_ROWS*TS,[gc,gg]=mkCanvas(wp,hp),[oc,og]=mkCanvas(wp,hp);
  mapGround(gg);for(const o of P.objs)o.f(og);MAPC={map:MAP,plan:P,ground:gc,objs:oc,full:null,ter:MAP.h.ter};}
function mapPaint(){mapCache();if(!MAPC.full)MAPC.full=mkCanvas(MAPC.ground.width,MAPC.ground.height);
  const [f,g]=MAPC.full;g.clearRect(0,0,f.width,f.height);g.drawImage(MAPC.ground,0,0);
  const vis=mapRoads(g);mapBridges(g,vis);g.drawImage(MAPC.objs,0,0);
}
// ===== Ce se mișcă: apa, morile, fumul, fulgii =====
function mapLife(P,cx){const vis=x=>x>cx-40&&x<cx+W+40,HP=MAP_ROWS*TS;
  // Apa: sclipiri care vin și pleacă
  for(const [c,r] of P.wcells){const x=c*TS;if(!vis(x+8))continue;const hs=vhash(c,r+900),ph=(G.t*0.02+(hs%100)/25)%4;if(ph>1)continue;
    ctx.fillStyle='#d8f0ff';ctx.fillRect(x+3+hs%8,r*TS+4+(hs>>>8)%7,ph<0.5?2:3,1);}
  // Rața de pe iaz
  for(const d of P.ducks){if(!vis(d.cx))continue;const a=G.t*0.006+d.ph,x=Math.round(d.cx+Math.cos(a)*d.ax),y=Math.round(d.cy+Math.sin(a)*d.ay),f=Math.sin(a)>0?-1:1,hx=f>0?x+2:x-3;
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
// Bulina punctului: un disc rotund, văzut puțin din față (fața sus, grosimea jos), cu o adâncitură în mijloc
const MAP_PAD_W=[7,11,13,15,15,13,11,7],MAP_DIP_W=[5,9,9,5];
const MAP_PAD_C={   // fața, lumina, adâncitura, grosimea, grosimea jos, conturul, semnul
  open:['#e8323e','#ff7a80','#c0202c','#a01822','#6e0e16','#2a0a10','#ffffff'],
  done:['#ffd23f','#fff3b0','#e0a820','#c08010','#8a5608','#4a2804','#7a4a00'],
  shut:['#6a6488','#8a84a8','#5a5478','#4a4466','#322e4a','#16121e','#8a84a8']};
const MAP_PADS={};
function mapPadImg(st,dip){const key=st+(dip?1:0);if(MAP_PADS[key])return MAP_PADS[key];
  const C=MAP_PAD_C[st],[c,g]=mkCanvas(17,14);
  const F=(x,y)=>y>=0&&y<8&&Math.abs(x-7)*2<MAP_PAD_W[y],E=(x,y)=>F(x,y)||F(x,y-1)||F(x,y-2)||F(x,y-3);
  const D=(x,y)=>dip&&y>=2&&y<6&&Math.abs(x-7)*2<MAP_DIP_W[y-2];
  for(let y=-1;y<13;y++)for(let x=-1;x<16;x++){let col=null;
    if(F(x,y))col=D(x,y)?(D(x,y-1)?C[2]:C[3]):D(x,y-1)||(y<2&&x<8)?C[1]:C[0];
    else if(E(x,y))col=E(x,y+1)?C[3]:C[4];
    else if(E(x-1,y)||E(x+1,y)||E(x,y-1)||E(x,y+1))col=C[5];
    if(col){g.fillStyle=col;g.fillRect(x+1,y+1,1,1);}}
  return MAP_PADS[key]=c;}
function mapPad(x,y,st,mark){
  ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+6,9,3,'#000');ctx.globalAlpha=1;
  ctx.drawImage(mapPadImg(st,!mark),x-8,y-5);
  if(mark)icon(mark,x-(mark[0].length>>1),y-(mark.length>>1),MAP_PAD_C[st][6]);}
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
const MAP_QM=['###','..#','.##','...','.#.'];
function mapNodes(m,edit){const P=MAPC.plan,locks=new Set(),f=m.fx[0];
  if(!edit)for(const l of MAP.links){const k=l.lock;if(!k||l.secret||MAPS.open[lockKey(k)]||locks.has(k))continue;locks.add(k);
    if(f&&f.k==='lock'&&f.lock===k)mapLockFx(k,f.t);
    else mapLock(k,m.shake&&m.shake.lock===k?Math.round(Math.sin(m.shake.t*1.6)*2):0);}
  for(const n of MAP.h.nodes){const x=n.x*TS+8,y=n.y*TS+8,reach=m.reach.has(n.id);
    if(n.t==='secret'&&!reach)continue;
    if(n.t==='start'){mapNest(x,y);continue;}
    if(n.t==='cp'){mapFlag(x,y,reach);continue;}
    const st=MAPS.done[n.id]?'done':reach?'open':'shut';mapPad(x,y,st,n.t==='bonus'?STAR_ICON:edit&&n.t==='secret'?MAP_QM:null);
    const def=n.lvl?mapDef(n.lvl):null,th=def&&THEMES[def.theme];
    if(th&&th.night){icon(MOON_ICON,x+6,y-8,'#1c1730');icon(MOON_ICON,x+5,y-9,'#fff3b0');}
    if(n.label){const d=P.lab.get(n.id)||[0,1],tw=tinyW(n.label);
      const lx=d[0]>0?x+10:d[0]<0?x-14-tw:x-((tw+4)>>1),ly=d[1]>0?y+10:d[1]<0?y-17:y-4;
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
// ===== Pe ecran: sus vieți și pene (peste hartă), în dreapta panoul =====
function mapHUD(m){const vw=mapVW();
  ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,vw,15);
  ctx.drawImage(headImg(),6,3);txt('X'+G.lives,16,4,'#fff');
  drawGoldMini(42,3,'got');txt(goldFound()+'/'+goldTotal(),50,4,'#ffd23f');
  txt(MAP_ZNAME[mapZone(m.x,m.y)],vw/2,4,'#9fe8ff',1,'c');
  txt(MAP_ED?'ESC - EDITOR':'ESC - MENIU',vw-5,4,'#ffffff',1,'r');}
// ===== Panoul: punctul pe care stai (sau spre care mergi) și ce e de găsit acolo =====
const CHECK_ICON=["......#",".....##","#...##.","##.##..",".###...","..#...."];
const QM_ICON=[".###.","#...#","....#","..##.","..#..",".....","..#.."];
const CAVE_ICON=["..###..",".#####.","###.###","##...##","##...##","##...##"],CAVE_IN=[".......",".......","...#...","..###..","..###..","..###.."];
const CUP_ICON=["..#.#..",".#.#...",".......","######.","#####.#","######.",".####.."];
const MAP_INK='#2a1a30',MAP_DIM='#a08a70',MAP_OK='#2e8a3a';
// Ce are un nivel: pene, colivie, peșteră, cafenea (o dată pe nivel)
const MAP_LVI=new WeakMap();
function mapLvlHas(def){let v=MAP_LVI.get(def);if(v)return v;v={k:0,cage:false,cave:false,cafe:false};
  try{const b=def.build();v={k:b.golds.length,cage:!!b.cageDef,cave:!!b.underDef,cafe:!!b.cafeDef&&!def.bonus};}catch(e){}
  MAP_LVI.set(def,v);return v;}
const mapSecretExit=n=>n.t==='lvl'&&MAP.from.get(n.id).some(l=>l.secret);
// Rândurile nivelului: ce e de găsit și ce ai găsit
function mapLvlRows(n,def){const h=mapLvlHas(def),R=[];
  if(h.k)R.push({ic:'gold',t:'PENE DE AUR',k:h.k,got:j=>goldSaved(def.id,j)});
  if(h.cage){const ok=cageSaved(def.id),c=CAPT_INFO[def.custom?(def.capt|0):CAPT_INFO.findIndex(c=>c.id===def.id)];R.push({ic:'cage',t:ok&&c?c.name:'CURCAN PRINS',ok});}
  if(h.cave)R.push({ic:'cave',t:'PEȘTERĂ',ok:(MOS.caves||[]).includes(def.id)});
  if(h.cafe)R.push({ic:'cafe',t:'CAFENEA',ok:(MOS.cafes||[]).includes(def.id)});
  if(mapSecretExit(n))R.push({ic:'secret',t:'IEȘIRE SECRETĂ',ok:MAPS.done[n.id]==='s'});
  return R;}
// Rândurile lumii (la start și la checkpoint): câte ai găsit din câte sunt
function mapZoneRows(z){const S={lv:[0,0],gold:[0,0],cage:[0,0],cave:[0,0],cafe:[0,0],secret:[0,0]},add=(k,ok)=>{S[k][1]++;if(ok)S[k][0]++;};
  for(const n of MAP.h.nodes){if(!mapLvlNode(n)||mapNodeZone(n)!==z)continue;const def=mapDef(n.lvl),h=mapLvlHas(def);
    if(n.t==='lvl')add('lv',!!MAPS.done[n.id]);
    for(let j=0;j<h.k;j++)add('gold',goldSaved(def.id,j));
    if(h.cage)add('cage',cageSaved(def.id));if(h.cave)add('cave',(MOS.caves||[]).includes(def.id));
    if(h.cafe)add('cafe',(MOS.cafes||[]).includes(def.id));if(mapSecretExit(n))add('secret',MAPS.done[n.id]==='s');}
  const T={lv:'NIVELURI',gold:'PENE DE AUR',cage:'CURCANI PRINȘI',cave:'PEȘTERI',cafe:'CAFENELE',secret:'IEȘIRI SECRETE'};
  return Object.keys(T).filter(k=>S[k][1]).map(k=>({ic:k,t:T[k],a:S[k][0],b:S[k][1]}));}
function mapRowIcon(k,x,y){
  if(k==='gold')drawGoldMini(x+1,y-1,'got');
  else if(k==='cage')icon(CAGE_ICON,x,y,'#8a5a2a');
  else if(k==='cave'){icon(CAVE_ICON,x,y,'#7a7486');icon(CAVE_IN,x,y,'#2a1a30');}
  else if(k==='cafe')icon(CUP_ICON,x,y,'#8a5a2a');
  else if(k==='secret')icon(QM_ICON,x+1,y,'#8a4ad8');
  else{icon(DOT_ICON,x+1,y+1,'#e8323e');}}
// Eticheta colorată, ca bulina de pe hartă
function mapPill(s,x,y,C){const w=[...s].length*6+3,R=(a,b,ww,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,ww,hh);};
  R(1,0,w,9,C[0]);R(0,1,w+2,7,C[0]);R(1,8,w,1,C[1]);txt(s,x+3,y+1,C[2],1,'l',null);}
const MAP_PILL={lvl:['#e8323e','#a01822','#ffffff'],bonus:['#ffd23f','#b88a10','#3a2400'],secret:['#a060ff','#6a2ab8','#ffffff'],
  cp:['#3a9a4a','#226a30','#ffffff'],start:['#8a5a2a','#5a3a1a','#ffffff']};
function mapPanel(m){
  const vw=mapVW(),x0=vw,pw=W-vw,R=(a,b,ww,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(a,b,ww,hh);};
  m.card=null;
  const n=m.walk?(m.route.length?m.route[m.route.length-1].b:m.walk.l.b):m.at;
  // Hârtia
  ctx.globalAlpha=0.3;R(x0-2,0,2,VH,'#000');ctx.globalAlpha=1;
  R(x0,0,1,VH,MAP_INK);R(x0+1,0,pw-1,VH,'#fff8e6');R(x0+1,0,2,VH,'#ecdcbc');
  const lv=mapLvlNode(n),def=lv?mapDef(n.lvl):null,z=mapNodeZone(n),L=x0+7,RX=W-6;
  // Sus: eticheta, lumea, numele
  const t=lv?n.t:n.t==='cp'?'cp':'start';
  mapPill(lv?(n.t==='bonus'?'BONUS':n.t==='secret'?'SECRET':n.label||'NIVEL'):n.t==='cp'?'CHECKPOINT':'START',L-1,4,MAP_PILL[t]);
  const wz='LUMEA '+(z+1);tinyTxt(wz,RX-tinyW(wz),6,MAP_DIM);
  const lines=wrapWords(lv?mapName(n.lvl):MAP_ZNAME[z],Math.floor((pw-14)/6)).slice(0,2);
  lines.forEach((s,i)=>txt(s,L,17+i*9,MAP_INK,1,'l',null));
  let y=17+lines.length*9+2;
  if(lv){
    // Poza nivelului
    R(L-1,y,pw-12,56,MAP_INK);drawLvlThumb(def,L,y+1,pw-14,54);
    if((THEMES[def.theme]||{}).night){icon(MOON_ICON,RX-11,y+5,'#1c1730');icon(MOON_ICON,RX-12,y+4,'#fff3b0');}
    y+=61;
    if(MAPS.done[n.id]){icon(CHECK_ICON,L,y,MAP_OK);txt('TERMINAT',L+10,y,MAP_OK,1,'l',null);}
    else txt('NETERMINAT',L,y,MAP_DIM,1,'l',null);
    y+=13;
  }else{
    for(const s of wrapWords(n.t==='cp'?'DACĂ RĂMÂI FĂRĂ VIEȚI, O IEI DE AICI.':'DE AICI PLEACĂ DRUMUL. ALEGE UN NIVEL!',Math.floor((pw-14)/6))){txt(s,L,y,MAP_DIM,1,'l',null);y+=9;}
    y+=5;}
  // Ce e de găsit
  const head=lv?'DE GĂSIT':'ÎN LUMEA ASTA';txt(head,L,y,MAP_DIM,1,'l',null);R(L+[...head].length*6+3,y+3,RX-L-[...head].length*6-3,1,'#e0d0b0');
  y+=13;
  const rows=lv?mapLvlRows(n,def):mapZoneRows(z);let got=0,all=0;
  if(!rows.length)txt('NIMIC ASCUNS AICI',L,y,MAP_DIM,1,'l',null);
  for(const r of rows){mapRowIcon(r.ic,L,y);txt(r.t,L+11,y,MAP_INK,1,'l',null);
    if(r.k){for(let j=0;j<r.k;j++){const fx=RX-r.k*8+3+j*8;if(r.got(j)){drawGoldMini(fx,y-1,'got');got++;}else icon(GOLD_MINI,fx,y-1,'#dccfb0');}all+=r.k;}
    else if(r.b!=null){txt(r.a+'/'+r.b,RX,y,r.a>=r.b?MAP_OK:MAP_DIM,1,'r',null);}
    else{all++;if(r.ok){got++;icon(CHECK_ICON,RX-7,y,MAP_OK);}else icon(QM_ICON,RX-5,y,'#c8b898');}
    y+=12;}
  // Jos: cât ai găsit și butonul
  const by=VH-21;
  if(all){const s='AI GĂSIT '+got+' DIN '+all,bw=pw-14;txt(s,L,by-19,got>=all?MAP_OK:MAP_INK,1,'l',null);
    R(L-1,by-9,bw+2,5,MAP_INK);R(L,by-8,bw,3,'#e8dcc0');R(L,by-8,Math.round(bw*got/all),3,got>=all?'#5ac84a':'#ffd23f');}
  if(lv){const on=!m.walk&&!m.fx.length,C=on?['#e8323e',MAP_INK,'#ff6a72','#a01822','#ffffff','#7a0a10']:['#c8b8a0',MAP_INK,'#d8ccb4','#a89880','#f4ecdc',null];
    uiBox(L-1,by,pw-12,15,C[0],C[1],C[2],C[3]);txt('INTRĂ',L-1+(pw-12)/2,by+4,C[4],1,'c',C[5]);
    if(on)m.card={x:L-1,y:by,w:pw-12,h:15};}}
function mapDraw(){
  const m=G.map,cx=Math.round(m.cx),f=m.fx[0];
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,VH);ctx.drawImage(MAPC.full[0],-cx,0);
  ctx.save();ctx.translate(-cx,0);
  if(f&&f.k==='road')mapRoadGrow(ctx,f.l,f.s);
  mapLife(MAPC.plan,cx);mapNodes(m);mapTurkey(m);ctx.restore();
  mapHUD(m);mapPanel(m);
}
// Ecranul nivelului: lumea și penele nivelului, în locul drumului vechi
function mapIntroInfo(y){const n=MAP&&MAP.byId.get(G.mapNode);if(!n)return;
  const z=mapNodeZone(n),def=LEVELS[G.level],k=goldCounts()[G.level]||0,x0=Math.round(W/2-(k*8-3)/2);
  txt('LUMEA '+(z+1)+' - '+MAP_ZNAME[z],W/2,y,'#9fe8ff',1,'c','#000');
  for(let j=0;j<k;j++)drawGoldMini(x0+j*8,y+12,goldSaved(def.id,j)?'got':'empty');}
