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
// O fâșie de drum, colorată pe zone; marginile se clatină puțin (aceleași la margine și la drum)
const mapWob=v=>v%6===0?-1:v%6===1?1:0;
function mapStrip(g,x,y,hz,a,b,half,key){for(let t=a;t<b;t+=2){const n=Math.min(2,b-t),p=((hz?x:y)+t)>>2,q=(hz?y:x)*7;
  const s1=half+mapWob(vhash(p,q+1)),s2=half+mapWob(vhash(p,q+2));
  g.fillStyle=MAP_PAL[hz?mapZone(x+t+n/2,y):mapZone(x,y+t+n/2)][key];if(hz)g.fillRect(x+t,y-s1,n,s1+s2);else g.fillRect(x-s1,y+t,s1+s2,n);}}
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
  if(zs!=null&&ze>zs)for(let i=0,n=Math.round((ze-zs)*3.5);i<n;i++){const x0=zs*TS+vhash(i,11)%((ze-zs)*TS),y=Math.floor((vhash(i,12)%HP+G.t*(0.25+(i%3)*0.12))%HP),x=Math.round(x0+Math.sin(G.t*0.02+i)*3);
    if(!vis(x)||mapZone(x,y)!==1)continue;const s=i%5===0?2:1;ctx.fillStyle=i%4?'#ffffff':'#c4d4e2';ctx.fillRect(x,y,s,s);}
}
// ===== Punctele, lacătele, curcanul =====
// Bulina punctului: un covoraș rotund, văzut puțin din față, cu mijlocul deschis (acolo stă curcanul)
const MAP_PAD_W=[9,13,15,17,17,17,15,13,9],MAP_PAD_MID=["..#####..",".#######.","#########",".#######.","..#####.."];
const MAP_PAD_C={   // fața, lumina, mijlocul, marginea, grosimea, conturul, semnul
  open:['#e8323e','#ff7a80','#fff3e0','#a01822','#6e0e16','#2a0a10','#e8323e'],
  done:['#ffd23f','#fff3b0','#fff8d8','#c08010','#8a5608','#4a2804','#d89a18'],
  shut:['#6a6488','#8a84a8','#a8a2c0','#4a4466','#322e4a','#16121e','#6a6488'],
  cp:['#8a8478','#b0aaa0','#a8a296','#5a5448','#45403a','#24201c',null],
  save:['#4ac85a','#9af0a0','#e8ffe8','#2a8a3a','#1a5a24','#0a200e',null]};   // steagul unde ai salvat
const MAP_PADS={};
function mapPadImg(st){if(MAP_PADS[st])return MAP_PADS[st];
  const C=MAP_PAD_C[st],h=MAP_PAD_W.length,[c,g]=mkCanvas(19,h+3);
  const F=(x,y)=>y>=0&&y<h&&Math.abs(x-8)*2<MAP_PAD_W[y],E=(x,y)=>F(x,y)||F(x,y-1),M=(x,y)=>(MAP_PAD_MID[y-2]||'')[x-4]==='#';
  for(let y=-1;y<=h+1;y++)for(let x=-1;x<18;x++){let col=null;
    if(F(x,y))col=!F(x-1,y)||!F(x+1,y)||!F(x,y-1)||!F(x,y+1)?C[3]:M(x,y)?C[2]:y<3&&x<8?C[1]:C[0];
    else if(E(x,y))col=C[4];
    else if(E(x-1,y)||E(x+1,y)||E(x,y-1)||E(x,y+1))col=C[5];
    if(col){g.fillStyle=col;g.fillRect(x+1,y+1,1,1);}}
  return MAP_PADS[st]=c;}
// Semnele din mijloc: steaua bonusului, semnul întrebării
const MAP_STAR=["..#..","#####",".###.",".#.#."],MAP_QM=["##.","..#",".#.","...",".#."];
// Covorașul stă pe mijlocul drumului (cu grosimea lui cu tot)
const MAP_PAD_DY=-2;
function mapPad(x,y,st,mark){y+=MAP_PAD_DY;
  ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+6,10,3,'#000');ctx.globalAlpha=1;
  ctx.drawImage(mapPadImg(st),x-9,y-4);
  if(mark)icon(mark,x-(mark[0].length>>1),y+1-(mark.length>>1),MAP_PAD_C[st][6]);}
// Startul: cuibul curcanului, din crenguțe, cu ouă
function mapNest(x,y){const F=(a,b,w,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,w,hh);};
  ctx.globalAlpha=0.25;mapEll(ctx,x+1,y+6,12,3,'#000');ctx.globalAlpha=1;
  mapEll(ctx,x,y+2,11,5,'#4a2a10');mapEll(ctx,x,y+1,11,5,'#6a4018');mapEll(ctx,x,y,10,4,'#8a5a2a');
  mapEll(ctx,x,y,7,2,'#4a2a10');mapEll(ctx,x,y+1,6,2,'#5a3010');   // adâncitura
  // Crenguțele de pe margine
  for(let i=0;i<22;i++){const a=i/22*TAU,px=Math.round(Math.cos(a)*9),py=Math.round(1+Math.sin(a)*4);F(px-1,py,3,1,i%2?'#b07a3a':'#a06a2a');if(i%3===0)F(px,py-1,1,1,'#c89050');}
  for(const [a,b] of [[-12,0],[-11,3],[11,-1],[12,2],[-6,-4],[7,-4],[-2,5],[4,5]])F(a,b,2,1,'#e8c060');   // paie
  mapEll(ctx,x-3,y,2,2,'#f2ecdc');mapEll(ctx,x+1,y+1,2,2,'#e8e0cc');mapEll(ctx,x+4,y-1,2,2,'#f2ecdc');F(-4,-1,1,1,'#ffffff');F(3,-2,1,1,'#ffffff');}
// Checkpointul: steagul din joc, pe o piatră cât un covoraș de nivel
function mapFlag(x,y,on,st='cp'){mapPad(x,y,st,null);y+=MAP_PAD_DY;
  ctx.fillStyle='#5a5448';ctx.fillRect(x-1,y+1,3,1);
  ctx.fillStyle='#cfd3dc';ctx.fillRect(x-1,y-15,2,16);ctx.fillStyle='#ffd23f';ctx.fillRect(x-2,y-17,4,3);
  for(let i=0;i<9;i++){const o=on?Math.round(Math.sin(G.t*0.2-i*0.6)):0;ctx.fillStyle=on?(i<1?'#c08010':'#ffcf40'):'#8a8a9a';ctx.fillRect(x+1+i,(on?y-14:y-8)+o,1,7-Math.floor(i/4));}}   // gri: coborât la baza stâlpului
// Lacătul auriu și câte pene îi trebuie; dx, dy, a: când tremură sau sare
function mapLock(k,dx=0,dy=0,a=1){const x=k.x*TS+8+dx,y=k.y*TS+8+dy,R=(p,q,w,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x+p,y+q,w,hh);};
  const D='#7a4a08',M='#c08010',ML='#e8b030',Y='#ffd23f';
  ctx.globalAlpha=0.25*a;mapEll(ctx,k.x*TS+9,k.y*TS+17,8,2,'#000');ctx.globalAlpha=a;
  // Toarta, groasă
  R(-4,-11,9,1,D);R(-5,-10,1,8,D);R(5,-10,1,8,D);R(-4,-10,9,1,ML);R(-4,-9,3,1,M);R(2,-9,3,1,M);R(-1,-9,3,1,D);
  R(-4,-8,2,6,M);R(3,-8,2,6,M);R(-4,-8,1,6,ML);R(-2,-8,1,6,D);R(2,-8,1,6,D);
  // Corpul și gaura cheii
  R(-7,-3,15,12,D);R(-6,-2,13,10,Y);R(-6,-2,13,1,'#fff3b0');R(-6,-1,1,8,'#ffe680');R(-6,7,13,1,'#e0a020');R(6,-1,1,8,'#e0a020');
  R(-1,0,3,3,'#5a3008');R(0,3,1,3,'#5a3008');ctx.globalAlpha=1;
  // Deasupra: câte pene îi trebuie
  if(dy)return;const t=String(k.n),w=[...t].length*6+16,bx=x-(w>>1),by=y-31;
  uiBox(bx,by,w,15);drawGoldMini(bx+5,by+4,'got');txt(t,bx+13,by+4,'#ffd23f',1,'l',null);}
// Lacătul care se deschide: tremură, sare și dispare, cu sclipiri
function mapLockFx(k,t){
  if(t<24){mapLock(k,(t>>1)%2?1:-1);return;}
  const u=(t-24)/36,x=k.x*TS+8,y=k.y*TS+8;mapLock(k,0,-Math.round(Math.sin(Math.min(1,u*1.4)*Math.PI*0.5)*16),Math.max(0,1-u*1.3));
  for(let i=0;i<6;i++){const a=i/6*TAU+u*2,r=6+u*16,sx=Math.round(x+Math.cos(a)*r),sy=Math.round(y-6+Math.sin(a)*r*0.7);
    ctx.fillStyle=i%2?'#fff3b0':'#ffffff';ctx.fillRect(sx-1,sy,3,1);ctx.fillRect(sx,sy-1,1,3);}}
function mapNodes(m,edit){const P=MAPC.plan,locks=new Set(),f=m.fx[0];
  if(!edit)for(const l of MAP.links){const k=l.lock;if(!k||l.secret||MAPS.open[lockKey(k)]||locks.has(k))continue;locks.add(k);
    if(f&&f.k==='lock'&&f.lock===k)mapLockFx(k,f.t);
    else mapLock(k,m.shake&&m.shake.lock===k?Math.round(Math.sin(m.shake.t*1.6)*2):0);}
  for(const n of MAP.h.nodes){const x=n.x*TS+8,y=n.y*TS+8,reach=m.reach.has(n.id);
    if(n.t==='secret'&&!reach)continue;
    if(n.t==='start'){mapNest(x,y);continue;}
    if(n.t==='cp'){const vis=!edit&&!!MAPS.done[n.id]&&reach;mapFlag(x,y,edit||vis,edit?'cp':MAPS.cp===n.id?'save':vis?'open':'cp');continue;}   // verde: salvat; roșu: atins, merge călătoria; gri: încă nu
    const st=MAPS.done[n.id]?'done':reach?'open':'shut';mapPad(x,y,st,n.t==='bonus'?MAP_STAR:edit&&n.t==='secret'?MAP_QM:null);
    const def=n.lvl?mapDef(n.lvl):null,th=def&&THEMES[def.theme];
    if(th&&th.night){icon(MOON_ICON,x+6,y-8,'#1c1730');icon(MOON_ICON,x+5,y-9,'#fff3b0');}
    if(n.label&&edit){const d=P.lab.get(n.id)||[0,1],tw=tinyW(n.label);
      const lx=d[0]>0?x+11:d[0]<0?x-15-tw:x-((tw+4)>>1),ly=d[1]>0?y+10:d[1]<0?y-17:y-4;
      ctx.fillStyle='rgba(16,8,32,0.7)';ctx.fillRect(lx,ly,tw+4,9);tinyTxt(n.label,lx+2,ly+2,st==='shut'?'#8a84a8':'#ffffff');}}
}
// Săgețile spre drumurile deschise
function mapArrows(m){if(m.walk||m.warp||m.fx.length)return;const x=m.at.x*TS+8,y=m.at.y*TS+8,b=(G.t>>4)%2;
  for(const l of MAP.from.get(m.at.id)){if(!m.open.has(l))continue;const [dx,dy]=l.dir,I=dx>0?ARROW_ICON.r:dx<0?ARROW_ICON.l:dy<0?ARROW_ICON.u:ARROW_ICON.d;
    const ax=x+dx*(14+b)-(I[0].length>>1),ay=y-2+dy*(14+b)-(I.length>>1);icon(I,ax+1,ay+1,'#1c1730');icon(I,ax,ay,'#ffffff');}}
function mapTurkey(m){const S=tkSmall(),x=Math.round(m.x),y=Math.round(m.y),w=m.warp;
  if(w){const u=w.t<14?w.t/14:(28-w.t)/14;   // sclipiri cât dispare și apare
    for(let i=0;i<6;i++){const a=i/6*TAU+G.t*0.15,r=4+u*10,sx=Math.round(x+Math.cos(a)*r),sy=Math.round(y-7+Math.sin(a)*r*0.7);
      ctx.fillStyle=i%2?'#fff3b0':'#ffffff';ctx.fillRect(sx-1,sy,3,1);ctx.fillRect(sx,sy-1,1,3);}
    ctx.globalAlpha=1-u;}
  const img=(m.walk?S.WK[Math.floor(m.dist/TK_WALK_PX)%6]:((G.t>>5)%4===3?S.I||S.A:S.A))[m.face>0?'r':'l'];
  ctx.globalAlpha=0.25;mapEll(ctx,x,y+1,m.walk?5:4,1,'#000');ctx.globalAlpha=1;   // umbra: pe drum, sau pe covoraș
  ctx.drawImage(img,x-(img.width>>1),y+1-img.height);ctx.globalAlpha=1;   // picioarele: pe mijlocul drumului
  mapArrows(m);}
// ===== Pe ecran: sus vieți și pene (peste hartă), în dreapta panoul =====
function mapHUD(m){const vw=mapVW();
  if(mapBars()){mapBarsDraw(m,vw);return;}
  ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,vw,15);
  ctx.drawImage(headImg(),6,3);txt('X'+G.lives,16,4,'#fff');
  drawGoldMini(42,3,'got');txt(goldFound()+'/'+goldTotal(),50,4,'#ffd23f');
  if(MAP_ED)txt('ESC - EDITOR',vw-5,4,'#ffffff',1,'r');}   // în joc: fără indiciu, ESC merge oricum
// Barele de sus și de jos, ca o ramă: sus vieți și pene, jos lumea și nivelurile ei
function mapBarsDraw(m,vw){const top=mapTop(),mb=top+MAP_ROWS*TS,R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  R(0,0,W,top,'#1c1730');R(0,mb,W,VH-mb,'#1c1730');   // pe toată lățimea; panoul stă între ele
  R(0,top-2,W,1,'#c08010');R(0,top-1,W,1,'#2a1a30');R(0,mb,W,1,'#2a1a30');R(0,mb+1,W,1,'#c08010');   // linia aurie spre hartă
  const ty=Math.floor((top-2-7)/2),by=mb+2+Math.floor((VH-mb-2-7)/2);
  if(top-2>=14){const y=Math.floor((top-2-11)/2);   // o dată și jumătate: puțin mai mari
    ctx.save();ctx.translate(8,y);ctx.scale(1.5,1.5);
    ctx.drawImage(headImg(),0,-1);txt('X'+G.lives,10,0,'#ffffff',1,'l','#0a0814');
    const gs=goldFound()+'/'+goldTotal(),cx=44+[...gs].length*6+12,cs=cageFound()+'/'+cageTotal(),cok=cageOK();
    drawGoldMini(36,-1,'got');txt(gs,44,0,'#ffd23f',1,'l','#0a0814');
    icon(CAGE_ICON,cx,0,cok?'#ffd23f':'#a8a2c0');txt(cs,cx+10,0,cok?'#ffd23f':'#ffffff',1,'l','#0a0814');ctx.restore();}   // curcanii salvați, din toate lumile
  else{ctx.drawImage(headImg(),8,ty-1);txt('X'+G.lives,18,ty,'#ffffff',1,'l',null);
    const gs=goldFound()+'/'+goldTotal(),cx=54+[...gs].length*6+12;drawGoldMini(46,ty-1,'got');txt(gs,54,ty,'#ffd23f',1,'l',null);
    icon(CAGE_ICON,cx,ty,cageOK()?'#ffd23f':'#a8a2c0');txt(cageFound()+'/'+cageTotal(),cx+10,ty,cageOK()?'#ffd23f':'#ffffff',1,'l',null);}
  if(MAP_ED)txt('ESC - EDITOR',W-6,ty,'#ffffff',1,'r',null);
  // Muzica oprită: nota tăiată, jos în dreapta
  if(!G.music){const ix=W-17,iy=mb+2+Math.floor((VH-mb-2-7)/2);uiBox(ix-5,iy-4,17,15);icon(NOTE_ICON,ix,iy,'#d8e4f0');   // în căsuță, ca în joc
    for(let i=-1;i<=7;i++){ctx.fillStyle='#1c1730';ctx.fillRect(ix+i+1,iy+i,1,1);ctx.fillStyle='#ff4a5a';ctx.fillRect(ix+i,iy+i,1,1);}}
  // Numele lumii în care ești
  const z=mapZone(m.x,m.y);
  const big=VH-mb-2>=17,zn=MAP_ZNAME[z];   // numele lumii, mare, pe mijloc
  if(big)txt(zn,W/2,mb+2+Math.floor((VH-mb-2-14)/2),'#ffffff',2,'c','#0a0814');else txt(zn,W/2,by,'#ffffff',1,'c',null);}   // pe mijlocul ecranului: panoul nu-l mută
// ===== Panoul: punctul pe care stai (sau spre care mergi) și ce e de găsit acolo =====
const CHECK_ICON=["......#",".....##","#...##.","##.##..",".###...","..#...."];
const CHECK_BIG=["......##",".....##.","##..##..",".####...","..##...."];   // bifa din rânduri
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
  if(mapSecretExit(n))R.push({ic:'secret',t:'SECRET',ok:MAPS.done[n.id]==='s'});
  return R;}
// Contur închis în jurul iconiței, ca să se vadă pe hârtie
function mapOutline(map,x,y){ctx.fillStyle=MAP_INK;map.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]!=='.')ctx.fillRect(x+i-1,y+j-1,3,3);});}
function mapRowIcon(k,x,y,ok){
  if(k==='gold'){mapOutline(FEATHER_PIX,x+1,y-1);drawGoldMini(x+1,y-1,'got');}
  else if(k==='cage'){mapOutline(CAGE_ICON,x,y);icon(CAGE_ICON,x,y,'#a8a2c0');
    if(!ok){mapOutline(LOCK_ICON,x+4,y+3);icon(LOCK_ICON,x+4,y+3,'#ffd23f');ctx.fillStyle=MAP_INK;ctx.fillRect(x+6,y+6,1,1);}}   // lacătul, cât e închis
  else if(k==='cave'){mapOutline(CAVE_ICON,x,y);icon(CAVE_ICON,x,y,'#a8a2c0');icon(CAVE_IN,x,y,MAP_INK);}
  else if(k==='cafe'){mapOutline(CUP_ICON,x,y);icon(CUP_ICON,x,y,'#d89a48');}
  else if(k==='secret'){mapOutline(QM_ICON,x+1,y);icon(QM_ICON,x+1,y,'#b88aff');}}
// Insigna rotundă de pe poză, ca bulina de pe hartă: aurie cu bifă = terminat; goală = încă nu
function mapDoneBadge(x,y,ok){const R=(a,b,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,w,h);},C=MAP_PAD_C.done,o=ok?C[5]:MAP_INK,f=ok?C[0]:'#fff8e6';
  R(3,0,7,13,o);R(0,3,13,7,o);R(1,1,11,11,o);R(3,1,7,11,f);R(1,3,11,7,f);R(2,2,9,9,f);
  if(ok){R(3,1,6,1,C[1]);R(1,3,1,4,C[1]);R(3,11,7,1,C[3]);R(11,6,1,4,C[3]);icon(CHECK_ICON,x+3,y+4,C[4]);}else R(5,5,3,3,'#e0d0b0');}
// Eticheta mică, cu litere mărunte; dă lățimea
function mapPillTiny(s,x,y,C){const w=tinyW(s)+5,R=(a,b,ww,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(x+a,y+b,ww,hh);};
  R(1,0,w-2,9,C[0]);R(0,1,w,7,C[0]);R(1,8,w-2,1,C[1]);tinyTxt(s,x+3,y+2,C[2]);return w;}
const MAP_PILL={lvl:['#e8323e','#a01822','#ffffff'],bonus:['#ffd23f','#b88a10','#3a2400'],secret:['#a060ff','#6a2ab8','#ffffff']};
// Panoul se desenează deoparte, apoi intră din dreapta și se aprinde
let MAP_PANC=null;
function mapPanel(m){m.btns=[];m.tpBtns=[];const n=m.panN;if(!m.pp||!n)return;
  const pw=MAP_PW,e=mapPanE(),x0=W-Math.round(pw*e),bars=mapBars(),py=bars?mapTop():0,ph=bars?MAP_ROWS*TS:VH;   // cu bare: doar cât harta
  if(!MAP_PANC||MAP_PANC[0].height!==ph)MAP_PANC=mkCanvas(pw,ph);
  const [pc,pg]=MAP_PANC,keep=ctx,vh=VH;ctx=pg;VH=ph;let card=null;
  try{card=mapPanelDraw(m,n,pw);}finally{ctx=keep;VH=vh;}
  ctx.globalAlpha=0.3*e;ctx.fillStyle='#000';ctx.fillRect(x0-2,py,2,ph);
  ctx.globalAlpha=Math.min(1,e*1.4);ctx.drawImage(pc,x0,py);ctx.globalAlpha=1;
  if(m.pp>=1){if(card)m.btns.push({x:x0+card.x,y:py+card.y,w:card.w,h:card.h});for(const b of m.tpBtns)m.btns.push({...b,x:x0+b.x,y:py+b.y});}}
function mapPanelDraw(m,n,pw){
  const R=(a,b,ww,hh,c)=>{ctx.fillStyle=c;ctx.fillRect(a,b,ww,hh);},def=mapDef(n.lvl),L=10,RX=pw-8,IW=RX-L+1;
  ctx.clearRect(0,0,pw,VH);
  R(0,0,1,VH,MAP_INK);R(1,0,pw-1,VH,'#fff8e6');R(1,0,2,VH,'#ecdcbc');
  if(n.t==='cp')return mapCpPanel(m,n,L,RX,IW,R);
  // Sus: eticheta mică, apoi numele pe același rând
  const pw2=mapPillTiny(n.t==='bonus'?'BONUS':n.t==='secret'?'SECRET':n.label||'NIVEL',L-1,9,MAP_PILL[n.t]||MAP_PILL.lvl)+5;
  const lines=wrapWords(mapName(n.lvl),Math.floor((IW-pw2)/6)).slice(0,2);
  lines.forEach((s,i)=>txt(s,L-1+pw2,10+i*9,MAP_INK,1,'l',null));
  let y=10+lines.length*9+5;
  // Poza nivelului
  R(L-1,y,IW,56,MAP_INK);drawLvlThumb(def,L,y+1,IW-2,54);
  if((THEMES[def.theme]||{}).night){icon(MOON_ICON,RX-11,y+5,'#1c1730');icon(MOON_ICON,RX-12,y+4,'#fff3b0');}
  const done=MAPS.done[n.id]?1:0;mapDoneBadge(L+2,y+3,done);   // terminat: bifă verde pe poză
  y+=63;
  // Sub poză: cât la sută e gata nivelul (terminat + ce ai găsit)
  const rows=mapLvlRows(n,def);let got=0,all=0;
  for(const r of rows){if(r.k){all+=r.k;for(let j=0;j<r.k;j++)if(r.got(j))got++;}else{all++;if(r.ok)got++;}}
  const pc=Math.round(100*(done+got)/(1+all)),full=pc>=100;
  txt('COMPLETAT',L,y,MAP_DIM,1,'l',null);txt(pc+'%',RX,y,full?MAP_PAD_C.done[3]:MAP_INK,1,'r',null);
  R(L-1,y+10,IW,5,MAP_INK);R(L,y+11,IW-2,3,'#e8dcc0');R(L,y+11,Math.round((IW-2)*pc/100),3,'#ffd23f');
  y+=27;
  // Ce e de găsit
  const head='DE GĂSIT',hw=[...head].length*6;txt(head,L,y,MAP_DIM,1,'l',null);R(L+hw+3,y+3,RX-L-hw-3,1,'#e0d0b0');
  y+=16;
  const by=VH-26,bw=IW,rs=Math.min(15,Math.floor((by-6-y)/Math.max(1,rows.length)));
  if(!rows.length)txt('NIMIC ASCUNS AICI',L,y,MAP_DIM,1,'l',null);
  for(const r of rows){mapRowIcon(r.ic,L,y,r.ok);txt(r.t,L+11,y,MAP_INK,1,'l',null);
    if(r.k){for(let j=0;j<r.k;j++){const fx=RX-r.k*8+3+j*8;if(r.got(j)){mapOutline(FEATHER_PIX,fx,y-1);drawGoldMini(fx,y-1,'got');}else icon(GOLD_MINI,fx,y-1,'#b4a284');}}
    else{if(r.ok){icon(CHECK_BIG,RX-7,y+1,MAP_PAD_C.done[3]);}else icon(QM_ICON,RX-5,y,MAP_DIM);}
    y+=rs;}
  // Jos: butonul
  if(m.hovCard)uiBox(L-1,by,bw,15,'#ff4a56','#ffffff','#ff8a90','#a01822');   // mouse-ul pe buton
  else uiBox(L-1,by,bw,15,'#e8323e',MAP_INK,'#ff6a72','#a01822');
  txt('INTRĂ',L-1+bw/2,by+4,'#ffffff',1,'c','#7a0a10');
  return {x:L-1,y:by,w:bw,h:15};}
// Panoul steagului: întrebarea cu butonul, ce păstrezi și, cu mai multe steaguri, unde poți sări
const FLAG_ICON=["#.....","####..","#####.","####..","#.....","#.....","#....."];
function mapCpPanel(m,n,L,RX,IW,R){const here=MAPS.cp===n.id,C=MAP_PAD_C[here?'save':'open'];
  const pw2=mapPillTiny('STEAG',L-1,9,[C[0],C[3],'#ffffff'])+5;txt('CHECKPOINT',L-1+pw2,10,MAP_INK,1,'l',null);
  const all=MAP.h.nodes.filter(x=>x.t==='cp'),go=mapCps().filter(x=>x!==n).slice(0,Math.max(0,Math.floor((VH-6-26-132)/17)));
  const tot=go.length?130+go.length*17:104;let y=Math.max(24,Math.round(22+(VH-22-6-tot)/2));   // totul pe mijloc
  // Starea, într-o fâșie colorată
  R(L-1,y,IW,24,C[3]);R(L,y+1,IW-2,22,here?'#e4f6e0':'#fde6e2');
  const s=here?'SALVAT AICI':'SALVEZI AICI?',sw=[...s].length*6+(here?11:0),sx=L-1+Math.round((IW-sw)/2);
  if(here)icon(CHECK_BIG,sx,y+9,C[3]);txt(s,sx+(here?11:0),y+8,here?C[3]:'#a01822',1,'l',null);
  // Butonul, chiar sub întrebare
  y+=29;const by=y,bw=IW;
  if(here)uiBox(L-1,by,bw,15,'#c8bca0',MAP_INK,'#ddd2b8','#a8987a');
  else if(m.hovCard)uiBox(L-1,by,bw,15,'#4ac85a','#ffffff','#8af09a','#1e6a2a');
  else uiBox(L-1,by,bw,15,'#3aa04a',MAP_INK,'#6ad87a','#1e6a2a');
  txt(here?'SALVAT':'SALVEAZĂ',L-1+bw/2,by+4,'#ffffff',1,'c',here?'#7a6a50':'#0e3a16');
  // Ce păstrezi dacă rămâi fără vieți
  const hd=(t,yy)=>{const hw=[...t].length*6;txt(t,L,yy,MAP_DIM,1,'l',null);R(L+hw+3,yy+3,RX-L-hw-3,1,'#e0d0b0');};
  y+=31;hd('LA ÎNTOARCERE',y);
  y+=16;ctx.drawImage(headImg(),L,y-1);txt('VIEȚI',L+11,y,MAP_INK,1,'l',null);txt('X 3',RX,y,MAP_INK,1,'r',null);
  const bef=mapBeforeCp(n),kept=MAP.h.nodes.filter(x=>x.t==='lvl'&&bef.has(x.id)&&MAPS.done[x.id]).length;
  y+=15;mapOutline(DOT_ICON,L+1,y+1);icon(DOT_ICON,L+1,y+1,MAP_PAD_C.done[0]);txt('NIVELURI',L+11,y,MAP_INK,1,'l',null);txt(String(kept),RX,y,MAP_INK,1,'r',null);
  // Călătorește: celelalte steaguri atinse, câte încap
  if(go.length){y+=21;hd('CĂLĂTOREȘTE',y);y+=13;
    for(const c of go){const hv=m.hovTp===c.id,sv=MAPS.cp===c.id;
      if(hv)uiBox(L-1,y,IW,15,'#ffe9a8',MAP_INK,'#fff6d0','#d8b860');else{R(L-1,y,IW,15,'#e0d0b0');R(L,y+1,IW-2,13,'#f8eed8');}
      icon(FLAG_ICON,L+3,y+4,sv?MAP_PAD_C.save[3]:'#c08010');txt('STEAGUL '+(all.indexOf(c)+1),L+12,y+4,MAP_INK,1,'l',null);
      const zn=MAP_ZNAME[mapNodeZone(c)]||'',tx=L+12+[...('STEAGUL '+(all.indexOf(c)+1))].length*6;if(RX-9-tinyW(zn)>tx+3)tinyTxt(zn,RX-9-tinyW(zn),y+5,MAP_DIM);   // lumea, doar dacă încapetxt('→',RX-3,y+4,hv?MAP_INK:MAP_DIM,1,'r',null);
      m.tpBtns.push({n:c,x:L-1,y,w:IW,h:15});y+=17;}}
  return {x:L-1,y:by,w:bw,h:15};}
function mapDraw(){
  const m=G.map,cx=Math.round(m.cx),f=m.fx[0],top=mapTop();
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,VH);ctx.drawImage(MAPC.full[0],-cx,top);
  ctx.save();ctx.translate(-cx,top);
  if(f&&f.k==='road')mapRoadGrow(ctx,f.l,f.s);
  mapLife(MAPC.plan,cx);mapNodes(m);mapTurkey(m);ctx.restore();
  mapHUD(m);mapPanel(m);
}
// Ecranul nivelului: lumea și penele nivelului, în locul drumului vechi
function mapIntroInfo(y){const n=MAP&&MAP.byId.get(G.mapNode);if(!n)return;
  const z=mapNodeZone(n),def=LEVELS[G.level],k=goldCounts()[G.level]||0,x0=Math.round(W/2-(k*8-3)/2);
  txt('LUMEA '+(z+1)+' - '+MAP_ZNAME[z],W/2,y,'#9fe8ff',1,'c','#000');
  for(let j=0;j<k;j++)drawGoldMini(x0+j*8,y+12,goldSaved(def.id,j)?'got':'empty');}
