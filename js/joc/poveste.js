'use strict';
// ===== POVESTEA: cadrele ilustrate de la început =====
// Fiecare cadru: poza (2560×1440, cu benzi negre) și textul de jos
const TALE=[
  {img:'img/poveste/01.png',text:'DEMULT, LA FERMA FERMIERULUI-ȘEF, CURCANII TRĂIAU FERICIȚI. SE PLIMBAU PRIN CURTE, CIUGULEAU GRĂUNȚE ȘI NU SE GÂNDEAU LA NIMIC RĂU.'},
  {img:'img/poveste/02.png',text:'DAR ÎNTR-O DIMINEAȚĂ, PE GARD A APĂRUT UN AFIȘ MARE: MARELE FESTIVAL! FERMIERII ZÂMBEAU... IAR CURCANII AU ÎNȚELES CĂ NU E DE BINE.'},
  {img:'img/poveste/03.png',text:'NOAPTEA, CURCANII SE ADUNAU ÎN JURUL CĂRȚII VECHI ȘI CITEAU LEGENDA MESOPOTAMIEI: UN LOC DEPARTE, UNDE CURCANII STAU LA MASĂ, NU PE MASĂ.'},
  {img:'img/poveste/04.png',text:'APOI AU VENIT FERMIERII. UNUL CÂTE UNUL, CURCANII AU FOST PRINȘI, ÎNCHIȘI ÎN COLIVII ȘI DUȘI DEPARTE. CURTEA S-A GOLIT... ȘI NICIUNUL NU S-A MAI ÎNTORS.'},
  {img:'img/poveste/05.png',text:'ÎN NOAPTEA ACEEA, MESO A VĂZUT DEPARTE, PE CER, O PANĂ DE AUR STRĂLUCIND. ȘI PENTRU PRIMA DATĂ A AVUT SPERANȚĂ: LEGENDA ERA ADEVĂRATĂ!'},
  {img:'img/poveste/06.png',text:'AȘA CĂ MESO ȘI-A LUAT INIMA ÎN DINȚI... ADICĂ ÎN CIOC, ȘI A FUGIT DE LA FERMĂ, ÎN CĂUTAREA MESOPOTAMIEI.'},
];
// Finalul secret: toate penele și toți curcanii
const TALE_END=[
  {img:'img/poveste/07.png',text:'ÎN SEARA ACEEA, LA MASA LUNGĂ, MOȘ CURCAN A SCOS O PANĂ DE AUR. „PE ASTA N-AM MAI LĂSAT-O PE DRUM”, A ZIS. „AM PĂSTRAT-O PENTRU TINE.”'},
  {img:'img/poveste/08.png',text:'CURCANUL DE AUR DIN LEGENDĂ ERA CHIAR EL: PRIMUL MESO, CARE FUGISE DEMULT DE LA ACEEAȘI FERMĂ. EL SCRISESE CARTEA.'},
  {img:'img/poveste/09.png',text:'MOȘ I-A PRINS PANA ÎN COADĂ LUI MESO. „DE AZI, TU EȘTI CURCANUL DE AUR, FIULE. AI GRIJĂ DE EI.”'},
];
for(const f of TALE.concat(TALE_END)){f.pic=new Image();f.pic.src=f.img;}
const TALE_SPEED=0.5,TALE_FADE=30,TALE_ZOOM=0.0025/60,TALE_BAND=1045/1440;   // zoom: foarte încet; BAND: unde se termină poza în imagine
const taleSet=()=>G.taleSet||TALE;
function taleStart(set=TALE){G.state='tale';G.stateT=0;G.taleI=0;G.taleN=0;G.taleOut=0;G.taleSet=set;playSong('tale');}
function taleEnd(){if(taleSet()===TALE_END){secretEndDone();return;}mapOpen();}
// Final secret: toate penele și toți curcanii
const secretEndOK=()=>goldOK()&&cageOK();
function secretEndDone(){G.taleSet=null;
  if(!MOS.secretEnd){G.goldSkin=true;if(!ALL_OPEN)saveSettings();}   // prima dată: curcanul se face de aur (se scoate din carte)
  if(!ALL_OPEN){MOS.secretEnd=1;mosSave();}   // ?toate: nu salvează
  achUnlock('adevar');if(G.mapRun){mapBack();return;}G.state='title';stopSong();playSong('title');}
function updateTale(){
  const T=taleSet();G.stateT++;const len=[...T[G.taleI].text].length,prev=Math.floor(G.taleN);
  if(G.taleOut>0){if(--G.taleOut===0){if(++G.taleI>=T.length){taleEnd();return;}G.taleN=0;G.stateT=0;}return;}   // trecerea prin negru
  if(G.stateT>TALE_FADE&&G.taleN<len){G.taleN=Math.min(len,G.taleN+TALE_SPEED);const n=Math.floor(G.taleN);if(n!==prev&&n%2===0)sfx.talk();}
  if(pressed.Escape){taleEnd();return;}   // sari peste tot
  if(G.stateT>TALE_FADE&&startPressed()){sfx.blip();
    if(G.taleN<len)G.taleN=len;
    else G.taleOut=TALE_FADE;}
}
// Rânduri egale, nu un cuvânt singur jos
function taleWrap(t){let m=Math.min(62,Math.floor((W-40)/6));const n=wrapWords(t,m).length;while(m>20&&wrapWords(t,m-1).length===n)m--;return wrapWords(t,m);}
function drawTale(){
  const f=taleSet()[G.taleI];ctx.fillStyle='#000';ctx.fillRect(0,0,W,VH);
  const ok=f.pic.complete&&f.pic.naturalWidth>0,iw=ok?f.pic.naturalWidth:2560,ih=ok?f.pic.naturalHeight:1440;
  // Pe tot ecranul (acoperă), cu zoom foarte lent spre mijloc
  const s=Math.max(W/iw,VH/ih),z=1+G.stateT*TALE_ZOOM,dw=iw*s*z,dh=ih*s*z;
  if(ok){ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(f.pic,(W-dw)/2,(VH-dh)/2,dw,dh);ctx.imageSmoothingEnabled=false;}
  else txt('LIPSEȘTE '+f.img.toUpperCase(),W/2,VH/2-3,'#5a5468',1,'c',null);
  // Intrare și ieșire prin negru
  const a=G.taleOut>0?1-G.taleOut/TALE_FADE:G.stateT<TALE_FADE?1-G.stateT/TALE_FADE:0;
  if(a>0){ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.fillRect(0,0,W,VH);}
  // Textul, în banda neagră de jos (sub poză, și după zoom)
  const band=VH/2+(TALE_BAND-0.5)*ih*s*1.08,rows=taleWrap(f.text);
  const ty=Math.round(band+(VH-band-rows.length*12+5)/2)-4;let left=Math.floor(G.taleN);
  if(G.taleOut===0)rows.forEach((l,i)=>{const t=[...l].slice(0,Math.max(0,left)).join('');left-=[...l].length+1;
    if(t)txt(t,Math.round(W/2-[...l].length*3),ty+i*12,'#f2ecdc',1,'l',null);});
  if(G.taleOut===0&&G.taleN>=[...f.text].length&&(G.t>>5)%2===0){const ax=W-24,ay=VH-14;ctx.fillStyle='#8a84a8';ctx.fillRect(ax,ay,5,1);ctx.fillRect(ax+1,ay+1,3,1);ctx.fillRect(ax+2,ay+2,1,1);}
  tinyTxt('ESC - SARI',W-tinyW('ESC - SARI')-6,6,'#5a5468');
}
