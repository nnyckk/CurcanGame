'use strict';
// ===== LEGENDA: pagina PENE DE AUR e o carte veche; fiecare nivel are o pagină =====
// Pe dosul copertei, puțin (litere mici: fără virgule, K Q W X Y)
const LEGEND_INSIDE=[];   // fără subtitlu
const LEGEND_END='LA CAPĂTUL DRUMULUI A RIDICAT O CASĂ CU O MASĂ LUNGĂ, LA CARE NU SE MĂNÂNCĂ NICIODATĂ CURCAN. A NUMIT-O MESOPOTAMIA.';
const BK={PW:140,PH:160,PY:14,FLIP:22,COVER:34,INK:0.7};   // pagina, sus, durate (foaie, copertă), litere pe cadru
// Cartea stă pe mijlocul ecranului, cu tot cu panglici (coperta: PY-5 … panglicile: PY+PH+28)
const bookLayout=()=>{BK.PY=Math.round((VH-(BK.PH+33))/2)+5;};
const BK_INK='#3a2210',BK_RED='#a0281e',BK_FAINT='#c4ae88',BK_PAPER='#f0e2c0';
const BOOK={s:-1,flip:null,ink:null,parts:[],pt:0,cache:new Map(),tr:null,cr:0,cl:0,ht:0};   // s: deschiderea (-1: închisă)
// Paginile: din nivelurile cu „legend”, plus ultima
function legendPages(){
  const out=LEVELS.map((d,i)=>({d,i})).filter(o=>o.d.legend&&!o.d.arena).map(({d,i})=>{const n=goldCounts()[i]||0;
    return {k:'page',i,text:d.legend,open:n>0&&goldFoundIn(i)>=n};});
  out.push({k:'page',text:LEGEND_END,open:out.length>0&&out.every(p=>p.open),end:true});
  out.forEach((p,j)=>p.n=j+1);return out;
}
const legendGot=()=>legendPages().filter(p=>p.open).length;
// Fețele: coperta dinăuntru, paginile, spatele
function bookSides(){const s=[{k:'inside'},...legendPages()];if(s.length%2===0)s.push({k:'blank'});s.push({k:'back'});return s;}
// Hârtia: chenar subțire, colțuri
function bookPaper(g){const {PW,PH}=BK,P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  P(0,0,PW,PH,BK_PAPER);P(0,0,PW,1,'#e4d2aa');P(0,PH-1,PW,1,'#e4d2aa');
  P(6,6,PW-12,1,'#dcc69c');P(6,PH-7,PW-12,1,'#dcc69c');P(6,6,1,PH-12,'#dcc69c');P(PW-7,6,1,PH-12,'#dcc69c');
  for(const [x,y] of [[9,9],[PW-11,9],[9,PH-11],[PW-11,PH-11]])P(x,y,2,2,'#dcc69c');
}
const bookTiny=(g,s,x,y,col)=>{const o=ctx;ctx=g;try{tinyTxt(s,Math.round(x-tinyW(s)/2),y,col);}finally{ctx=o;}};
// O față de pagină, desenată o dată (se șterge la fiecare deschidere)
function bookPage(side){
  const ink=legInk(side),full=ink&&!LEG_SEEN[legKey(side)],key=side.k+(side.n||'')+(full?'i':ink?'s':'')+(side.end&&sigOn()?'g':'')+(side.k==='back'?(goldOK()?1:0)+''+(G.goldSkin?1:0):'');let c=BOOK.cache.get(key);if(c)return c;   // ink: încă nescrisă
  const {PW,PH}=BK,[cv2,g]=mkCanvas(PW,PH),mid=PW>>1,T=(s,y,col,sc=1)=>txt(s,mid,y,col,sc,'c',null,g);
  bookPaper(g);
  if(side.k==='page'){
    // Sus: penele nivelului (găsite sau nu) și nivelul
    const lv=side.end?null:LEVELS[side.i],n=lv?goldCounts()[side.i]||0:1,x0=Math.round(mid-(n*12-5)/2);
    for(let j=0;j<n;j++){const got=lv?goldSaved(lv.id,j):side.open;
      if(got)g.drawImage(GOLD_PANA,x0+j*12,12);else{g.globalAlpha=0.3;g.drawImage(GOLD_PANA_DIM,x0+j*12,12);g.globalAlpha=1;}}
    g.fillStyle=side.open?'#c8a060':'#e0d0ac';g.fillRect(x0-28,19,22,1);g.fillRect(x0+n*12+1,19,22,1);
    T(lv?'NIVELUL '+levelLabel(side.i):'ULTIMA PAGINĂ',32,side.open?BK_RED:'#9a7e5a');
    if(side.open&&!full){const rows=bookRows(side.text),y0=bookY0(rows.length),o=ctx;ctx=g;try{rows.forEach((l,j)=>tinyTxt(l,BK_PAD,y0+j*BK_LH,BK_INK));}finally{ctx=o;}   // mărunt, aliniat la stânga
      if(side.end)T('SFÂRȘIT',PH-34,BK_RED);
      if(side.end&&sigOn()&&!ink){const [sx,sy]=sigPos(side);ctx=g;try{tinyTxt(LEG_SIG,sx,sy,BK_INK);}finally{ctx=o;}}}   // semnătura
    else if(!side.open)bookBlur(g,side.n,side.end?5:7);   // scris șters, de necitit
    bookMargin(g,side);bookTiny(g,'- '+side.n+' -',mid,PH-17,'#9a7a54');
  }else if(side.k==='inside'){   // ex libris
    T('LEGENDA',30,BK_RED,2);T('MESOPOTAMIEI',50,BK_INK);
    g.fillStyle='#c8a060';g.fillRect(mid-30,63,60,1);
    let ty=70;for(const p of LEGEND_INSIDE)for(const l of tinyWrap(p,122)){bookTiny(g,l,mid,ty,BK_INK);ty+=12;}   // scris mărunt
    bookSketch(g);
  }else if(side.k==='back')bookBackPage(g);   // curcanul de aur
  else{g.globalAlpha=0.35;g.drawImage(GOLD_PANA_DIM,mid-3,PH/2-7);g.globalAlpha=1;}
  BOOK.cache.set(key,cv2);return cv2;
}
// Dosul copertei ca un caiet vechi: un desen și două rânduri
const LEGEND_OLD='DEMULT UN CURCAN A FUGIT DE LA FERMĂ. NU S-A MAI ÎNTORS.';
const RUNES=[["#.#","###","#.#","...","###"],[".##","#..",".#.","..#","##."],["###","#.#","#.#","#.#","..."],["#..","###","..#","###","#.."],
  [".#.","#.#",".#.","#.#",".#."],["###",".#.","###",".#.","###"],["#.#","#.#",".#.",".#.","#.#"],["..#",".##","###",".##","..#"]];
// Din când în când, semne vechi pe marginea de afară a paginii
function bookMargin(g,side){
  const R=rng(side.n*131+7);if(R()<0.45)return;
  const x=side.n%2?BK.PW-7:4,n=4+(R()*6|0);let y=44+(R()*(96-n*7)|0);g.fillStyle='#b09068';
  for(let k=0;k<n;k++){if(R()<0.15){y+=4;continue;}RUNES[R()*RUNES.length|0].forEach((row,j)=>{for(let i=0;i<3;i++)if(row[i]==='#')g.fillRect(x+i,y+j,1,1);});y+=7;}
}
// Schița: noaptea cu lună plină, grajdul, gardul rupt și urmele care pleacă departe (fără curcan)
const SK_STEP=["...#","..#.","####","..#.","...#"];   // urma unei labe, spre dreapta
function bookSketch(g){
  const P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);},K='#5a3a20',M='#a68866',L='#b8986e',bx=14,by=70,bw=112,bh=44,gy=by+34;
  const ln=(x0,y0,x1,y1,c)=>{const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)P(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),1,1,c);};
  for(let x=bx;x<=bx+bw;x+=2){P(x,by,1,1,L);P(x,by+bh,1,1,L);}for(let y=by;y<=by+bh;y+=2){P(bx,y,1,1,L);P(bx+bw,y,1,1,L);}   // chenarul
  // Luna plină și câteva stele
  const mx=bx+bw-16,my=by+11;for(let a=0;a<360;a+=4)P(Math.round(mx+Math.cos(a*Math.PI/180)*6),Math.round(my+Math.sin(a*Math.PI/180)*6),1,1,K);
  P(mx-2,my-2,2,1,M);P(mx+1,my+1,2,2,M);P(mx-3,my+2,1,1,M);
  for(const [x,y] of [[30,8],[52,5],[68,13],[84,6],[44,16]]){P(bx+x-1,by+y,3,1,M);P(bx+x,by+y-1,1,3,M);P(bx+x,by+y,1,1,K);}
  // Pământul și dealurile din depărtare
  for(let x=bx+2;x<bx+bw-1;x++)P(x,gy+Math.round(Math.sin(x*0.2)*0.6),1,1,M);
  for(let x=bx+70;x<bx+bw-1;x++)P(x,Math.round(gy-1-Math.sin((x-bx-70)/(bw-72)*Math.PI)*7),1,1,M);
  // Grajdul
  const fx=bx+5;ln(fx,gy-8,fx+7,gy-15,K);ln(fx+7,gy-15,fx+14,gy-8,K);ln(fx+1,gy-8,fx+1,gy,K);ln(fx+13,gy-8,fx+13,gy,K);
  P(fx+5,gy-5,5,1,K);ln(fx+5,gy-5,fx+5,gy,K);ln(fx+9,gy-5,fx+9,gy,K);ln(fx+5,gy-5,fx+9,gy,M);ln(fx+9,gy-5,fx+5,gy,M);P(fx+6,gy-12,3,2,M);
  // Gardul, cu o scândură ruptă și un stâlp strâmb
  for(const x of [22,29,36])ln(bx+x,gy,bx+x,gy-7,K);ln(bx+22,gy-5,bx+36,gy-5,K);ln(bx+22,gy-2,bx+36,gy-2,K);
  ln(bx+36,gy-5,bx+41,gy-1,M);ln(bx+44,gy,bx+46,gy-6,K);
  // Urmele: ies prin gard și se pierd spre dealuri
  for(let i=0;i<8;i++){const x=bx+48+i*7,y=gy+2+(i%2?2:0),c=i<4?K:M;
    SK_STEP.forEach((r,j)=>{for(let k=0;k<4;k++)if(r[k]==='#'&&(i<7||k>1))P(x+k,y+j,1,1,c);});}
  // Rândurile de sub desen
  let y=by+bh+6;for(const l of tinyWrap(LEGEND_OLD,bw)){const o=ctx;ctx=g;try{tinyTxt(l,bx,y,BK_INK);}finally{ctx=o;}y+=10;}
}
// Rânduri de scris încețoșat: cuvinte palide, cu pete de litere
function bookBlur(g,seed,n){
  const R=rng(seed*977+13),{PW}=BK;
  for(let r=0;r<n;r++){const y=48+r*11,max=r===n-1?50+R()*30:100+R()*14,ws=[];let tot=-5;
    while(tot<max-14){const w=8+(R()*20|0);ws.push(w);tot+=w+5;}
    let x=Math.round(PW/2-tot/2);
    for(const w of ws){
      g.fillStyle='#ebdcba';g.fillRect(x-1,y,w+2,7);g.fillRect(x,y-1,w,9);   // ceața
      g.fillStyle='#e0cea8';g.fillRect(x,y+1,w,5);
      g.fillStyle='#d2bc94';for(let k=x+1;k<x+w-1;k+=2+(R()*2|0))if(R()<0.7)g.fillRect(k,y+1+(R()*3|0),1+(R()<0.4),2);   // urme de litere
      x+=w+5;}}
}
// Pe copertă: desenele aurii (curcani, pene, ornamente)
function bookIcon(g,rows,x,y,col){const o=ctx;ctx=g;try{icon(rows,x,y,col);}finally{ctx=o;}}
// Coperta groasă, din față
function bookCoverImg(){
  let c=BOOK.cache.get('cover');if(c)return c;
  const w=BK.PW+6,h=BK.PH+14,[cv2,g]=mkCanvas(w,h),P=(x,y,ww,hh,col)=>{g.fillStyle=col;g.fillRect(x,y,ww,hh);};
  const AU='#c89a38',AD='#8a6020',SH='#2a1206';
  P(0,0,w,h,'#1e0e06');P(1,1,w-2,h-2,'#6a3418');P(1,1,w-2,1,'#8a4a24');P(1,h-2,w-2,1,'#4a2410');
  // Cotorul: benzi aurii
  P(1,1,4,h-2,'#4a2410');P(5,1,1,h-2,'#2a1408');
  for(const y of [12,16,h-18,h-14])P(1,y,4,2,AU);
  // Chenarul dublu, cu colțuri
  const fx=10,fy=8,fw=w-18,fh=h-16,cx=fx+fw/2;
  P(fx,fy,fw,1,AU);P(fx,fy+fh-1,fw,1,AU);P(fx,fy,1,fh,AU);P(fx+fw-1,fy,1,fh,AU);
  P(fx+3,fy+3,fw-6,1,AD);P(fx+3,fy+fh-4,fw-6,1,AD);P(fx+3,fy+3,1,fh-6,AD);P(fx+fw-4,fy+3,1,fh-6,AD);
  for(const [x,y] of [[fx,fy],[fx+fw-1,fy],[fx,fy+fh-1],[fx+fw-1,fy+fh-1]])P(x-1,y-1,3,3,'#ffd23f');
  // Puncte pe chenar, din loc în loc
  for(let x=fx+8;x<fx+fw-6;x+=8){P(x,fy+1,1,1,AD);P(x,fy+fh-2,1,1,AD);}
  for(let y=fy+8;y<fy+fh-6;y+=8){P(fx+1,y,1,1,AD);P(fx+fw-2,y,1,1,AD);}
  // Pene mici în colțuri
  for(const [x,y] of [[fx+6,fy+6],[fx+fw-13,fy+6],[fx+6,fy+fh-20],[fx+fw-13,fy+fh-20]])g.drawImage(GOLD_PANA,x,y);
  txt('LEGENDA',cx,24,'#ffd23f',2,'c',SH,g);txt('MESOPOTAMIEI',cx,45,'#e8c060',1,'c',SH,g);
  // Linia de sub titlu, cu romb
  P(cx-38,58,30,1,AU);P(cx+9,58,30,1,AU);P(cx-1,56,3,5,'#ffd23f');P(cx-2,57,5,3,'#ffd23f');P(cx,58,1,1,AD);
  P(cx-41,58,1,1,AU);P(cx+41,58,1,1,AU);
  // Medalionul: pana mare, între doi curcani de aur
  const my=96;pcirc(g,cx,my,27,SH);pcirc(g,cx,my,26,AU);pcirc(g,cx,my,25,'#5a2a12');pcirc(g,cx,my,22,AD);pcirc(g,cx,my,21,'#5a2a12');
  for(let a=0;a<12;a++){const t=a/12*TAU;P(Math.round(cx+Math.cos(t)*23.5),Math.round(my+Math.sin(t)*23.5),1,1,'#ffd23f');}
  g.drawImage(GOLD_PANA,Math.round(cx-7),my-14,14,28);   // de 2 ori
  const tl=TKG.A.r,tr=TKG.A.l,ty=my+26-tl.height;
  g.drawImage(tl,cx-29-tl.width,ty);g.drawImage(tr,cx+29,ty);
  P(cx-29-tl.width-2,my+26,tl.width+4,1,AD);P(cx+27,my+26,tl.width+4,1,AD);   // iarba lor
  // Penele găsite, cu câte o peniță de o parte și de alta
  const s=goldFound()+' / '+goldTotal(),sw=[...s].length*6-1;
  txt(s,cx,132,'#e8c060',1,'c',SH,g);bookIcon(g,GOLD_MINI,Math.round(cx-sw/2-10),131,AU);bookIcon(g,GOLD_MINI,Math.round(cx+sw/2+5),131,AU);
  // Jos: un șir de penițe și puncte
  for(let x=cx-36,k=0;x<=cx+36;x+=12,k++){if(k%2===0)bookIcon(g,GOLD_MINI,x-2,147,AD);else P(x,150,2,2,AD);}
  g.clearRect(w-1,0,1,1);g.clearRect(w-1,h-1,1,1);
  BOOK.cache.set('cover',cv2);return cv2;
}
// Paginile citite: scrisul nou apare literă cu literă, o singură dată
const LEG_SEEN_KEY=TEST?'curcan_legenda_test':'curcan_legenda';
let LEG_SEEN={};try{LEG_SEEN=JSON.parse(localStorage.getItem(LEG_SEEN_KEY)||'{}')||{};}catch(e){}
const legKey=side=>side.end?'_end':LEVELS[side.i].id;
// Semnătura lui Moș, după finalul secret
const LEG_SIG='- MESO, CEL DINTÂI',sigOn=()=>ALL_OPEN||!!MOS.secretEnd;
const sigNew=side=>side.end&&sigOn()&&!LEG_SEEN._sig;
const sigPos=side=>[BK.PW-BK_PAD-tinyW(LEG_SIG),bookY0()+bookRows(side.text).length*BK_LH+4];
const legInk=side=>side.k==='page'&&side.open&&(!LEG_SEEN[legKey(side)]||sigNew(side));
function legSee(side,sig){LEG_SEEN[sig?'_sig':legKey(side)]=1;if(!GOLD_ALL)try{localStorage.setItem(LEG_SEEN_KEY,JSON.stringify(LEG_SEEN));}catch(e){}}
// Deschizi pagina PENE DE AUR: cartea închisă, în mijloc
function openBook(){bookFade(bookOpenNow);}   // întâi se întunecă
function bookOpenNow(){BOOK.cache.clear();BOOK.s=-1;BOOK.flip=null;BOOK.ink=null;BOOK.after=null;BOOK.parts=[];BOOK.pt=G.t;BOOK.cr=BOOK.cl=0;roomReset();playSong('tale');openMenu('pene',0);}   // muzica poveștii
function bookStep(d){if(!BOOK.flip)bookJump(BOOK.s+d);}
// Întorci foaia (sau sari direct la deschiderea „to”); închisă: întâi coperta
function bookJump(to){
  if(BOOK.flip||to===BOOK.s||to<-1||to>=bookSides().length/2)return;
  if(BOOK.s<0&&to>0){BOOK.after=to;to=0;}
  BOOK.ink=null;   // scrisul neterminat o ia de la capăt data viitoare
  const far=Math.abs(to-BOOK.s)>1;
  BOOK.flip={from:BOOK.s,to,t0:G.t,d:BOOK.s<0||to<0?BK.COVER:far?Math.round(BK.FLIP*1.5)+Math.min(8,Math.abs(to-BOOK.s))*3:BK.FLIP};sfx.page();   // coperta: mai încet
  BOOK.cr=BOOK.cl=0;
}
// Panglica: duce la ultima foaie (curcanul de aur)
const bookToEnd=()=>bookJump(bookSides().length/2-1);
// Desenul cărții
const bookP=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
function bookBoard(x,y,w,h){bookP(x,y,w,h,'#1e0e06');if(w<3)return;bookP(x+1,y+1,w-2,h-2,'#5a2c14');bookP(x+1,y+1,w-2,1,'#7a4020');bookP(x+1,y+h-5,w-2,4,'#3a1a0a');}
// Sub copertă: doar umbra (la fel închisă și deschisă)
function bookHalfBase(gx,side,w=BK.PW+6){bookP(side>0?gx+2:gx-w-2,BK.PY-3,w,BK.PH+14,'rgba(0,0,0,0.22)');bookBoard(side>0?gx:gx-w,BK.PY-5,w,BK.PH+14);}
// Foile de sub pagină (side: -1 stânga, 1 dreapta, 0 amândouă)
function bookStack(gx,side,pw=BK.PW){const {PH,PY}=BK,x0=side>0?gx:gx-pw-2,x1=side<0?gx:gx+pw+2;
  bookP(x0,PY+1,x1-x0,PH+2,'#d4bf96');bookP(x0,PY+PH+2,x1-x0,1,'#b89c74');
  if(side<=0)bookP(x0,PY+1,1,PH+2,'#b89c74');if(side>=0)bookP(x1-1,PY+1,1,PH+2,'#b89c74');}
function bookGutter(gx,l,r){for(let i=0;i<6;i++){ctx.fillStyle=`rgba(70,36,0,${(6-i)*0.035})`;if(l)ctx.fillRect(gx-1-i,BK.PY,1,BK.PH);if(r)ctx.fillRect(gx+i,BK.PY,1,BK.PH);}}
// Panglica-semn: duce la curcanul de aur (ultima foaie); de acolo, înapoi la prima pagină
const RIB_PAL={end:{e:'#5a0e0a',l:'#e0483c',c:'#c0302a',d:'#a02420',L:'#ff6a5a',C:'#e8443a',s:'#e8b440',ic:()=>HEADG}};
// O panglică groasă, cusută, cu vârful în V și un cap de curcan pe ea; sub mouse se aprinde și coboară puțin
function bookTape(x,y,h,k,hi){
  const P=RIB_PAL[k],cols=[P.e,0,hi?P.L:P.l,...Array(6).fill(hi?P.C:P.c),hi?P.c:P.d,0,P.e],nv=i=>Math.max(0,4-Math.abs(i*2-11)/2|0);
  for(let i=0;i<12;i++)bookP(x+i+1,y+1,1,h-nv(i),'rgba(0,0,0,0.3)');   // umbra
  for(let i=0;i<12;i++){const hh=h-nv(i);if(cols[i])bookP(x+i,y,1,hh,cols[i]);
    else for(let j=0;j<hh;j++)bookP(x+i,y+j,1,1,j%3===1?P.s:i<6?cols[2]:cols[9]);}   // cusătura
  const hy=y+h-13;ctx.drawImage(P.ic(),x+2,hy);return hy;
}
function bookRibbon(gx){
const it=G.menu==='pene'&&MENU.pene[G.hover],he=!!it&&it.rib==='end',x=gx+14,hy=bookTape(x,BK.PY+BK.PH-2,28+(he?2:0),'end',he);
  const t=G.t%150;if(t<10)bookStar(x+7,hy+3,t<3||t>=7?1:2,'#fff6c0');   // capul de aur sclipește din când în când
}
function bookHalf(side,x,w){if(w>=0.5)ctx.drawImage(bookPage(side),x,BK.PY,w,BK.PH);}
// Foaia care se întoarce: se curbează și se ridică puțin; lumină pe muchia îndoită
function bookWarp(img,gx,dir,w,y,h,a,sh){
  if(w<0.5)return;const sw=img.width,n=Math.ceil(w),lift=4*a;
  for(let i=0;i<n;i++){const t=(i+0.5)/w,b=Math.sin(t*Math.PI/2),sx=Math.min(sw-1,Math.floor(Math.pow(t,1+0.5*a)*sw)),hh=h*(1+0.1*a*b),
    cw=Math.min(1,w-i),x=dir>0?gx+i:gx-i-cw,yy=y-(hh-h)/2-lift*b;
    ctx.drawImage(img,dir>0?sx:sw-1-sx,0,1,img.height,x,yy,cw,hh);
    if(sh>0){ctx.fillStyle=`rgba(40,20,0,${sh*(0.25+0.75*(1-t))})`;ctx.fillRect(x,yy,cw,hh);}
    const hl=0.35*a*Math.exp(-(((t-0.8)/0.12)**2));if(hl>0.02){ctx.fillStyle=`rgba(255,248,225,${hl})`;ctx.fillRect(x,yy,cw,hh);}}
}
// Umbra foii pe pagina de dedesubt
function bookShade(gx,dir,w,a){const {PW,PY,PH}=BK,l=Math.min(12*a,PW-w);if(l<1)return;
  for(let i=0;i<l;i++){ctx.fillStyle=`rgba(40,20,0,${0.22*a*(1-i/l)})`;ctx.fillRect(dir>0?gx+w+i:gx-w-i-1,PY,1,PH);}}
function bookBase(gx){bookHalfBase(gx,-1);bookHalfBase(gx,1);bookStack(gx,0);}
function bookSpread(gx,L,R){bookBase(gx);bookHalf(L,gx-BK.PW,BK.PW);bookHalf(R,gx,BK.PW);bookGutter(gx,1,1);bookRibbon(gx);}
// Coperta se deschide: o = 0 închisă … 1 deschisă (închisă = tot desenul ăsta, cu o=0)
function bookCoverFlip(o,S){
  const {PW,PH,PY}=BK,CW=PW+6,CH=PH+14,e=(1-Math.cos(o*Math.PI))/2,gx=Math.round(W/2-(PW/2+3)*(1-e)),c=Math.cos(o*Math.PI),a=Math.sin(o*Math.PI);
  bookHalfBase(gx,1);bookStack(gx,1);bookHalf(S[1],gx,PW);bookGutter(gx,0,1);bookRibbon(gx);
  if(c>0){const w=CW*c;bookShade(gx,1,w,a);bookWarp(bookCoverImg(),gx,1,w,PY-5,CH,a*0.6,0.3*a);}
  else{const w=CW*-c,pw=PW*-c;bookHalfBase(gx,-1,w);bookStack(gx,-1,pw);bookHalf(S[0],gx-pw,pw);if(pw>8)bookGutter(gx,1,0);
    if(a>0.02){ctx.fillStyle=`rgba(40,20,0,${0.3*a})`;ctx.fillRect(gx-w,PY-5,w,CH);}}
  return gx;
}
// Sclipiri aurii: ies din carte la deschidere, plutesc încet cât e deschisă
function bookDust(x0,x1,y0,y1,n,spd,max=60){for(let i=0;i<n;i++)BOOK.parts.push({x:rnd(x0,x1),y:rnd(y0,y1),vx:rnd(-0.3,0.3),vy:-rnd(0.2,0.8)*spd,t:0,max:max+rnd(0,40)|0});}
function bookParts(){
  let k=Math.min(4,G.t-BOOK.pt);BOOK.pt=G.t;
  while(k-->0){for(const p of BOOK.parts){p.t++;p.x+=p.vx;p.y+=p.vy;p.vx*=0.98;p.vy*=0.985;}BOOK.parts=BOOK.parts.filter(p=>p.t<p.max);}
  for(const p of BOOK.parts){const x=Math.round(p.x),y=Math.round(p.y),tw=(p.t+(x*7&15))%16<8;
    ctx.globalAlpha=1-p.t/p.max;bookP(x,y,1,1,tw?'#fff3b0':'#ffd23f');
    if(tw&&p.t<p.max*0.4){bookP(x-1,y,3,1,'rgba(255,240,180,0.6)');bookP(x,y-1,1,3,'rgba(255,240,180,0.6)');}}
  ctx.globalAlpha=1;
}
// Steluța care sclipește
function bookStar(x,y,r,col='#ffffff'){bookP(x-r,y,r*2+1,1,col);bookP(x,y-r,1,r*2+1,col);}
// Penele găsite de pe pagină sclipesc pe rând
function bookTwinkle(side,px){
  if(side.k!=='page')return;const lv=side.end?null:LEVELS[side.i],n=lv?goldCounts()[side.i]||0:1,fx=Math.round((BK.PW>>1)-(n*12-5)/2);
  for(let j=0;j<n;j++){if(!(lv?goldSaved(lv.id,j):side.open))continue;const t=(G.t+side.n*37+j*53)%110;if(t>=12)continue;
    bookStar(px+fx+j*12+3,BK.PY+17,t<3||t>=9?1:2);}
}
// Scrisul nou: literele apar una câte una, cerneala proaspătă e mai deschisă, vârful penei sclipește
// Textul paginii: scris mărunt, aliniat la stânga
const BK_LH=10,BK_PAD=18,bookRows=t=>tinyWrap(t,BK.PW-BK_PAD*2),bookY0=()=>54;   // de sus, cu margini largi
// Doar semnătura e nouă: se scrie singură, sub text
function bookSigInk(px){
  const k=BOOK.ink,s=[...LEG_SIG],n=Math.floor((G.t-k.t0)*BK.INK),m=Math.max(0,Math.min(n,s.length)),f=Math.min(m,3),[sx,sy]=sigPos(k.side);
  const a=s.slice(0,m-f).join(''),b=s.slice(m-f,m).join(''),x=px+sx,y=BK.PY+sy,wa=a?tinyW(a)+1:0;tinyTxt(a,x,y,BK_INK);tinyTxt(b,x+wa,y,'#9a7650');
  if(m>0){const tx=x+wa+(b?tinyW(b):0),ty=y+4;if((G.t>>1)%2)bookStar(tx,ty,1,'#ffd23f');if(G.t%5===0)bookDust(tx-1,tx+1,ty-1,ty,1,0.4,30);}
  if(n>k.n){if(Math.floor(n/3)>Math.floor(k.n/3))sfx.quill();k.n=n;}
  if(n>=s.length+20){legSee(k.side,true);BOOK.ink=null;}
}
function bookInk(px){
  if(BOOK.ink.sig){bookSigInk(px);return;}
  const k=BOOK.ink,{PW,PH,PY}=BK,mid=px+(PW>>1),rows=bookRows(k.side.text).map(r=>[...r]),y0=PY+bookY0(rows.length);
  if(k.side.end)rows.push([...'SFÂRȘIT']);
  const total=rows.reduce((s,r)=>s+r.length,0),n=Math.floor((G.t-k.t0)*BK.INK);let left=n,tip=null;
  rows.forEach((r,j)=>{if(left<=0)return;const m=Math.min(left,r.length);left-=r.length;
    const end=k.side.end&&j===rows.length-1,fresh=left<=0?Math.min(m,3):0,a=r.slice(0,m-fresh).join(''),b=r.slice(m-fresh,m).join('');   // doar rândul de acum are cerneală proaspătă
    if(end){const y=PY+PH-34,x=Math.round(mid-Math.floor((r.length*6-1)/2));txt(a,x,y,BK_RED,1,'l',null);txt(b,x+a.length*6,y,'#9a7650',1,'l',null);tip=[x+m*6-1,y+6];return;}
    const y=y0+j*BK_LH,x=px+BK_PAD,wa=a?tinyW(a)+1:0;tinyTxt(a,x,y,BK_INK);tinyTxt(b,x+wa,y,'#9a7650');tip=[x+wa+(b?tinyW(b):0),y+4];});
  if(tip){if((G.t>>1)%2)bookStar(tip[0],tip[1],1,'#ffd23f');if(G.t%5===0)bookDust(tip[0]-1,tip[0]+1,tip[1]-1,tip[1],1,0.4,30);}
  if(n>k.n){if(Math.floor(n/3)>Math.floor(k.n/3))sfx.quill();k.n=n;}
  if(n>=total+20){legSee(k.side);BOOK.ink=null;}   // gata: rămâne scris
}
// Luciul care trece peste aurul copertei închise
function bookShine(x,y){
  const C=bookCoverImg();let m=BOOK.cache.get('mask');
  if(!m){const [mc,mg]=mkCanvas(C.width,C.height);mg.drawImage(C,0,0);const d=mg.getImageData(0,0,C.width,C.height),p=d.data;
    for(let i=0;i<p.length;i+=4)if(!(p[i]>180&&p[i+1]>120&&p[i+2]<130))p[i+3]=0;mg.putImageData(d,0,0);BOOK.cache.set('mask',m=mc);}
  const t=G.t%220;if(t>=70)return;
  const [tc,tg]=BOOK.shine||(BOOK.shine=mkCanvas(C.width,C.height)),H=C.height,p=-H+t/70*(C.width+H+20);
  tg.globalCompositeOperation='source-over';tg.clearRect(0,0,C.width,H);tg.drawImage(m,0,0);
  tg.globalCompositeOperation='source-in';tg.fillStyle='rgba(255,255,235,0.85)';
  tg.beginPath();tg.moveTo(p+H,0);tg.lineTo(p+H+12,0);tg.lineTo(p+12,H);tg.lineTo(p,H);tg.closePath();tg.fill();
  ctx.drawImage(tc,x,y);
}
// Ca să se vadă că dai clic pe pagini: colțul paginii de sub mouse se îndoaie; din când în când, și singur
function bookHover(){
  const it=G.menu==='pene'&&MENU.pene[G.hover],h=it&&it.hit?it.bk:0,k=Math.min(4,Math.max(0,G.t-BOOK.ht));BOOK.ht=G.t;
  const sp=bookSides().length/2,ph=G.t%240,idle=!h&&ph<40,pulse=Math.sin(ph/40*Math.PI);
  const tr=h>0?12:idle&&BOOK.s>=0&&BOOK.s<sp-1?pulse*6:0,tl=h<0&&BOOK.s>0?12:0;   // dosul copertei nu se îndoaie
  for(let i=0;i<k;i++){BOOK.cr+=(tr-BOOK.cr)*0.3;BOOK.cl+=(tl-BOOK.cl)*0.3;}
}
// Colțul de jos îndoit: (x,y) colțul paginii, c mărimea, dir 1 = pagina din dreapta
function bookCurl(x,y,c,dir){
  c=Math.round(c);if(c<2)return;
  for(let j=0;j<c;j++){const yy=y-c+j,cut=j,flap=c-j;   // rândul j de sus în jos
    if(cut)bookP(dir>0?x-cut:x,yy,cut,1,'#c4a982');   // foaia de dedesubt
    if(cut)bookP(dir>0?x-cut:x+cut-1,yy,1,1,'#a88c64');   // umbra de lângă îndoitură
    bookP(dir>0?x-c:x+cut,yy,flap,1,j===0?'#c8ab80':'#f2e6cc');   // dosul foii
    bookP(dir>0?x-cut-1:x+cut,yy,1,1,'#b8986e');   // îndoitura
    bookP(dir>0?x-c:x+c-1,yy,1,1,'#c8ab80');}
}
function drawBook(){bookLayout();
  const {PW,PH,PY}=BK,S=bookSides(),gx=W/2;let f=BOOK.flip;
  if(f&&G.t-f.t0>=f.d){BOOK.s=f.to;BOOK.flip=f=null;if(BOOK.after!=null){const to=BOOK.after;BOOK.after=null;bookJump(to);}}
  if(!f){
    bookHover();
    if(BOOK.s<0){const cx=bookCoverFlip(0,S);bookShine(cx,PY-5);}
    else{const L=S[2*BOOK.s],R=S[2*BOOK.s+1];bookSpread(gx,L,R);bookCurl(gx+PW,PY+PH,BOOK.cr,1);bookCurl(gx-PW,PY+PH,BOOK.cl,-1);bookTwinkle(L,gx-PW);bookTwinkle(R,gx);if(R.k==='back')bookBackLive(gx);
      if(!BOOK.ink){const nx=legInk(L)?[L,gx-PW]:legInk(R)?[R,gx]:null;if(nx)BOOK.ink={side:nx[0],px:nx[1],t0:G.t+12,n:0,sig:!!LEG_SEEN[legKey(nx[0])]};}
      if(BOOK.ink)bookInk(BOOK.ink.px);
      if(G.t%45===0)bookDust(gx-PW+10,gx+PW-10,PY+20,PY+PH-10,1,0.25,90);}   // praf în lumină
    bookParts();return;}
  const u=clamp((G.t-f.t0)/f.d,0,1),q=(1-Math.cos(u*Math.PI))/2;   // încet la capete
  if(f.from<0||f.to<0){const cx=bookCoverFlip(f.to===0?q:1-q,S);
    if(f.to===0&&u>0.35&&!f.burst){f.burst=true;bookDust(cx+8,cx+PW-8,PY+20,PY+PH-20,30,1);}   // se deschide: sclipiri
    bookParts();return;}
  const c=Math.cos(q*Math.PI),w=PW*Math.abs(c),a=Math.sin(q*Math.PI),s=f.from,t=f.to,fw=t>s;
  // Dedesubt: stânga de unde pleci / unde ajungi, dreapta la fel (merge și peste mai multe foi)
  bookBase(gx);bookHalf(S[fw?2*s:2*t],gx-PW,PW);bookHalf(S[fw?2*t+1:2*s+1],gx,PW);bookGutter(gx,1,1);bookRibbon(gx);
  // Sărind peste foi: câteva foi goale trec repede înaintea celei de sus
  const blank=bookPage({k:'blank'});
  const nl=Math.min(8,Math.abs(t-s)-1),gap=nl>0?0.4/nl:0;let past=0;for(let j=1;j<=nl;j++)if(u*1.4-j*gap>=0.5)past++;
  while((f.snd||0)<past){f.snd=(f.snd||0)+1;sfx.leaf();}   // fiecare foaie se aude
  for(let j=nl;j>=1;j--){const v=clamp(u*1.4-j*gap,0,1),qq=(1-Math.cos(v*Math.PI))/2;if(v<=0||v>=1)continue;
    const cc=Math.cos(qq*Math.PI),ww=PW*Math.abs(cc),aa=Math.sin(qq*Math.PI),d=(fw?1:-1)*(cc>0?1:-1);bookWarp(blank,gx,d,ww,PY,PH,aa,0.3*aa);}
  if(fw){if(c>0){bookShade(gx,1,w,a);bookWarp(bookPage(S[2*s+1]),gx,1,w,PY,PH,a,0.3*a);}
    else{bookShade(gx,-1,w,a);bookWarp(bookPage(S[2*t]),gx,-1,w,PY,PH,a,0.3*a);}}
  else{if(c>0){bookShade(gx,-1,w,a);bookWarp(bookPage(S[2*s]),gx,-1,w,PY,PH,a,0.3*a);}
    else{bookShade(gx,1,w,a);bookWarp(bookPage(S[2*t+1]),gx,1,w,PY,PH,a,0.3*a);}}
  if(u>0.5&&!f.burst){f.burst=true;bookDust(gx-4,gx+4,PY+10,PY+PH-10,6,0.6);}
  bookParts();
}
// Ultima foaie: curcanul de aur (umbra lui, până ai toate penele); clic pe el îl pornește / oprește
const BK_BTN={x:40,y:53,w:60,h:69};   // curcanul, de 3 ori mai mare
// Curcanul colorat într-o singură culoare (umbra, mai închis, luminat sub mouse)
function bookTint(col){const t=TKG.A.r,[c,g]=mkCanvas(t.width,t.height);g.drawImage(t,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=col;g.fillRect(0,0,t.width,t.height);return c;}
function bookBackPage(g){
  const {PW}=BK,b=BK_BTN;
  if(!goldOK()){const t=TKG.A.r,[sc,sg]=mkCanvas(t.width,t.height);sg.drawImage(t,0,0);sg.globalCompositeOperation='source-in';sg.fillStyle='#dccaa4';sg.fillRect(0,0,t.width,t.height);
    g.drawImage(sc,b.x,b.y,b.w,b.h);return;}
  txt('CURCANUL DE AUR',PW>>1,20,BK_RED,1,'c',null,g);
  g.drawImage(G.goldSkin?TKG.A.r:bookTint('rgba(70,45,20,0.6)'),b.x,b.y,b.w,b.h);   // oprit: mai închis
}
const bookLast=()=>BOOK.s===bookSides().length/2-1&&!BOOK.flip;
function bookGoldToggle(){
  if(!goldOK())return;G.goldSkin=!G.goldSkin;saveSettings();
  for(const k of [...BOOK.cache.keys()])if(k.startsWith('back'))BOOK.cache.delete(k);
  if(G.goldSkin){sfx.coin();bookDust(W/2+30,W/2+110,BK.PY+40,BK.PY+120,24,0.9);}
}
// Tastele: ← → răsfoiesc; Enter pe ultima foaie pornește curcanul de aur
function bookKey(code){
  if(code==='ArrowLeft')bookStep(-1);else if(code==='ArrowRight')bookStep(1);
  else if(bookLast()&&goldOK()){bookGoldToggle();sfx.click();}else bookStep(1);
}
// Pornit: sclipește; sub mouse se luminează
function bookBackLive(px){
  if(!goldOK())return;const {PY}=BK,b=BK_BTN;
  if(G.goldSkin)for(const [dx,dy,ph] of [[38,60,0],[100,48,40],[92,100,75],[46,108,20]]){const t=(G.t+ph)%95;if(t<12)bookStar(px+dx,PY+dy,t<3||t>=9?1:2,'#ffe680');}
  const i=MENU.pene.findIndex(it=>it.tog);if(G.hover===i){const m=BOOK.cache.get('glow')||bookTint('#ffffff');BOOK.cache.set('glow',m);ctx.globalAlpha=0.2;ctx.drawImage(m,px+b.x,PY+b.y,b.w,b.h);ctx.globalAlpha=1;}
}
// Butoanele: X-ul din colț, panglica, paginile (clic pe ele) și butonul curcanului de aur
MENU.pene=[{label:'',close:true,badge:'bk',act:()=>menuBack()},{label:'',rib:'end',badge:'bk',act:()=>bookLast()?bookJump(0):bookToEnd()},   // panglica: ultima foaie ↔ prima pagină
  {label:'',bk:-1,hit:true,badge:'bk',act:()=>{}},{label:'',bk:1,hit:true,badge:'bk',act:()=>{}},
  {label:'',tog:true,badge:'bk',act:()=>bookGoldToggle()}];
function bookRects(items){bookLayout();
  const {PW,PH,PY}=BK,sp=bookSides().length/2,s=BOOK.s,gx=W/2,cw=PW+6,none={x:0,y:0,w:0,h:0};
  return items.map(it=>{
    if(it.close)return {it,x:4,y:4,w:17,h:17};   // X-ul din colț
    if(it.rib){if(BOOK.flip)return Object.assign({it},none);const b=s<0?Math.round(W/2-(PW/2+3)):gx,ry=s<0?PY+PH+9:PY+PH-2;   // panglica
      return {it,x:b+13,y:ry,w:14,h:PY+PH+28-ry};}
    if(it.tog)return bookLast()&&goldOK()?{it,x:gx+BK_BTN.x,y:PY+BK_BTN.y,w:BK_BTN.w,h:BK_BTN.h}:Object.assign({it},none);
    if(BOOK.flip||(it.bk<0?s<0:s>=sp-1))return Object.assign({it},none);
    if(it.hit){if(s<0)return it.bk>0?{it,x:Math.round(W/2-cw/2),y:PY-5,w:cw,h:PH+14}:Object.assign({it},none);
      return {it,x:it.bk<0?gx-PW:gx,y:PY,w:PW,h:PH};}
    return Object.assign({it},none);});
}
// X-ul din colțul stânga sus: ieși din carte (discret, se aprinde sub mouse)
function drawBookClose(b,hi){
  const x=b.x+4,y=b.y+4,c=hi?'#ffd23f':'#c8b490';ctx.globalAlpha=hi?1:0.7;
  for(let i=0;i<9;i++){bookP(x+i+1,y+i+1,2,1,'rgba(0,0,0,0.6)');bookP(x+9-i,y+i+1,2,1,'rgba(0,0,0,0.6)');}
  for(let i=0;i<9;i++){bookP(x+i,y+i,2,1,c);bookP(x+8-i,y+i,2,1,c);}
  ctx.globalAlpha=1;
}
