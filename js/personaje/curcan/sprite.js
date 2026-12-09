'use strict';
// ===== CURCANUL: desenele =====
// --- Turkey --- Mascota "Meso": cap alb, creastă roșie
const TK_PAL={k:'#14121c',W:'#ffffff',g:'#d0d4de',r:'#e0222c',R:'#a01018',y:'#ffc21a',o:'#e8870e',b:'#3a86e8',
  p:'#ffa8b8',B:'#1e1e28',h:'#3a3a48',n:'#8a4a22',N:'#5a2c12',m:'#b8723a',l:'#e8282c',L:'#a01820'};   // L: piciorul din spate
const TK_TOP=[
"............rr......",
"...........rRrr.....",
"..........krrrRk....",
"W.r......kWWWWWWk...",
"WrW.r...kWWWWWWWWk..",
"rWgrW...kWWWWWWWWk..",
"WWrWgr..kWWWWWkWyyy.",
"rWWrWg..kWWWWWkWyyyo",
"WrWWrWg.kWWWWpWWrrk.",
"WWrWWrWkgWWWWWWryok.",
"rWWrWWkWkWkWkWrr....",
".WrWWkkWkWkWkWkrR...",
"..WrWkBBBBBBBBBkR...",
"...WknNnnnBBBBhBk...",
"....knnNnnBWBWWrk...",
"....kmnnNnBBBBBBk...",
"....kNmnnnBBBBBBk...",
".....kNnnBBBBBBk....",
"......kBBBBBBBBk....",
".......kkBBBBkk.....",
];
const LEG_A=["..........l..l......","..........l..l......","..........lll.lll..."];
const LEG_B=[".........l....l.....","........l......l....",".......lll.....lll.."];
const LEG_C=["..........l.l.......","..........l.l.......","..........lllll....."];
const LEG_J=[".........l....l.....","........ll...ll.....","...................."];
const TK={A:spr(TK_TOP.concat(LEG_A),TK_PAL),B:spr(TK_TOP.concat(LEG_B),TK_PAL),C:spr(TK_TOP.concat(LEG_C),TK_PAL),J:spr(TK_TOP.concat(LEG_J),TK_PAL)};
TK.DEAD=mkSprite(TK_TOP.concat(LEG_A).reverse(),TK_PAL,false);
// Pentru ecranul JOC TERMINAT: curcanul în picioare
TK.OVER=mkSprite(TK_TOP.map((r,y)=>{const a=[...r];
  if(y===5||y===7){a[13]='k';a[14]=y===7?'W':a[14];a[15]='k';}
  return a.join('');}).concat(LEG_A),TK_PAL,false);
// Curcanul de FOC: tot mare
const TKF_TOP=TK_TOP.slice(0,10).concat([
"rWWrWWkOOQQOOQrr....",   // fularul, în culorile focului
".WrWWkQOOQQOOQkrR...",
"..WrWkEEEEBBBBDkR...",
"...WknNnnnEBBBBDk...",
"....knnNnnBWBWWDk...",
"....kmnnNnBBBBBDk...",
"....kNmnnnBBBBDDk...",
".....kNnnBBBBDDk....",
"......kDBBBDDDDk....",
".......kkDDDDkk.....",
]);
const TKF_PAL=Object.assign({},TK_PAL,{B:'#a81e1e',D:'#5c0c12',E:'#cc3a2c',O:'#e04a3a',Q:'#6a0c14'});const TKF={A:spr(TKF_TOP.concat(LEG_A),TKF_PAL),B:spr(TKF_TOP.concat(LEG_B),TKF_PAL),C:spr(TKF_TOP.concat(LEG_C),TKF_PAL),J:spr(TKF_TOP.concat(LEG_J),TKF_PAL)};
TKF.DEAD=mkSprite(TKF_TOP.concat(LEG_A).reverse(),TKF_PAL,false);
// Curcanul de GHEAȚĂ: costum umbrit albastru deschis
const TKI_TOP=TK_TOP.slice(0,10).concat([
"rWWrWWkSSssSSsrr....",
".WrWWksSSssSSskrR...",
"..WrWkEEEEBBBBDkR...",
"...WknNnnnEBBBBDk...",
"....knnNnnBWBWWDk...",
"....kmnnNnBBBBBDk...",
"....kNmnnnBBBBDDk...",
".....kFnFBBBBDDk....",
"......kIIIIIIIIk....",
".......kIkIIkIk.....",
]);
const TKI_PAL=Object.assign({},TK_PAL,{B:'#7cc4ea',D:'#3a86b8',E:'#c8eeff',S:'#3a7ad8',s:'#ffffff',I:'#dff6ff',F:'#e8f8ff'});
const TKI={A:spr(TKI_TOP.concat(LEG_A),TKI_PAL),B:spr(TKI_TOP.concat(LEG_B),TKI_PAL),C:spr(TKI_TOP.concat(LEG_C),TKI_PAL),J:spr(TKI_TOP.concat(LEG_J),TKI_PAL)};
TKI.DEAD=mkSprite(TKI_TOP.concat(LEG_A).reverse(),TKI_PAL,false);
// Pixelii costumului
const TKI_SHEEN=[];TKI_TOP.forEach((r,y)=>{for(let x=0;x<r.length;x++)if('BEDI'.includes(r[x]))TKI_SHEEN.push([x,y]);});
// Curcanul MIC — starea de start
const TKS_TOP=[
"..........rr....",
".........rrRr...",
"W.r.....kWWWWk..",
"WrW.r..kWWWWWWk.",
"rWgrW..kWWWWkWyy",
"WWrWgr.kWWWWkWyo",
"rWWrWg.kWWWpWrr.",
".WrWWrkWkWkWkr..",
"..WrWkkWkWkWkR..",
"...WknNnBBBBBk..",
"....knnNBWWrBk..",
"....kNnnBBBBBk..",
".....kNBBBBBk...",
"......kkBBBkk...",
];
const SLEG_A=["........l..l....","........ll.ll..."];
const SLEG_B=[".......l....l...","......ll....ll.."];
const SLEG_C=["........l.l.....","........llll...."];
const SLEG_J=[".......l...l....","......ll..ll...."];
const TKS={A:spr(TKS_TOP.concat(SLEG_A),TK_PAL),B:spr(TKS_TOP.concat(SLEG_B),TK_PAL),C:spr(TKS_TOP.concat(SLEG_C),TK_PAL),J:spr(TKS_TOP.concat(SLEG_J),TK_PAL)};
TKS.DEAD=mkSprite(TKS_TOP.concat(SLEG_A).reverse(),TK_PAL,false);
// ===== Mersul: 6 cadre, pas de pasăre =====
// Fazele unui picior, [dx față de șold, rând]; mare = 3 rânduri, mic = 2
// 0 pune piciorul în față, 1 sub el, 2 în spate, 3 se desprinde din vârf, 4 strâns sub burtă, 5 întins înainte
const TK_STEP={
  big:{walk:[[[0,0],[1,1],[2,2],[3,2],[4,2]],[[0,0],[0,1],[0,2],[1,2],[2,2]],[[0,0],[-1,1],[-2,2],[-1,2],[0,2]],[[0,0],[-1,1],[-2,2]],[[0,0],[-1,1],[0,1]],[[0,0],[1,1],[2,1],[3,1]]],
       run:[[[0,0],[1,1],[2,2],[3,2],[4,2]],[[0,0],[-1,1],[-2,2],[-1,2],[0,2]],[[0,0],[-1,0],[-2,1],[-3,1]],[[0,0],[-1,0]],[[0,0],[1,0],[1,1],[2,1]],[[0,0],[1,1],[2,1],[3,1]]]},   // alergat: câte un cadru în aer
  small:{walk:[[[0,0],[1,1],[2,1]],[[0,0],[0,1],[1,1]],[[0,0],[-1,1],[0,1]],[[0,0],[-1,1]],[[0,0],[-1,0]],[[0,0],[1,0],[2,0]]]},   // mic: aleargă cu pașii de mers
};
const TK_HIP={big:[10,13],small:[8,11]};   // șoldul piciorului din spate, din față
const TK_WALK_PX=7,TK_RUN_PX=5;   // un cadru la atâția px de drum
// Picioarele unui cadru: cel din spate (mai închis, decalat cu 3 faze), apoi cel din față
function tkLegs(size,kind,i){
  const w=size==='big'?20:16,g=Array.from({length:size==='big'?3:2},()=>Array(w).fill('.')),P=TK_STEP[size][kind]||TK_STEP[size].walk,[hb,hf]=TK_HIP[size];
  for(const [h,ph,c] of [[hb,(i+3)%6,'L'],[hf,i,'l']])for(const [dx,y] of P[ph])g[y][h+dx]=c;
  return g.map(a=>a.join(''));
}
function tkWalk(s,top,pal,size){const six=[0,1,2,3,4,5];
  s.WK=six.map(i=>spr(top.concat(tkLegs(size,'walk',i)),pal));s.RN=six.map(i=>spr(top.concat(tkLegs(size,'run',i)),pal));tkSoft(s,top,pal,size);}
// ===== Săritura elastică: întins la plecare, turtit la aterizare =====
// neck: rând dublat; belly: rând scos; body: de aici se lățește; mid: coloana dublată
const TK_SOFT={
  big:{neck:10,belly:16,body:12,mid:10,legs:LEG_A,
    push:["..........l..l......","..........l..l......","..........l..l......",".........l..l......."],   // din vârfuri
    flat:[".........llll..llll..."]},   // tălpi răsfirate
  small:{neck:7,belly:11,body:9,mid:8,legs:SLEG_A,
    push:["........l..l....","........l..l....",".......l..l....."],
    flat:[".......lll...lll.."]}};
// ST întins; SQ1 mai scund; SQ2 turtit și lat (+ cadrele de mers)
function tkSoft(s,top,pal,size){
  const Z=TK_SOFT[size],six=[0,1,2,3,4,5],noRow=(r,y)=>r.filter((_,i)=>i!==y);
  const sq1=noRow(top,Z.belly),sq2=noRow(top.map((r,y)=>y<Z.body?'.'+r+'.':r.slice(0,Z.mid+1)+r[Z.mid]+r[Z.mid]+r.slice(Z.mid+1)),Z.belly);
  const low=l=>l.slice(1).map(r=>'.'+r+'.');   // fără șold, centrat
  s.ST=spr(top.slice(0,Z.neck+1).concat([top[Z.neck]],top.slice(Z.neck+1),Z.push),pal);
  s.SQ1=spr(sq1.concat(Z.legs),pal);s.SQ2=spr(sq2.concat(Z.flat),pal);
  for(const [k,a,b] of [['walk','WK1','WK2'],['run','RN1','RN2']]){const L=six.map(i=>tkLegs(size,k,i));
    s[a]=L.map(l=>spr(sq1.concat(l),pal));s[b]=L.map(l=>spr(sq2.concat(low(l)),pal));}
}
tkWalk(TK,TK_TOP,TK_PAL,'big');tkWalk(TKF,TKF_TOP,TKF_PAL,'big');tkWalk(TKI,TKI_TOP,TKI_PAL,'big');tkWalk(TKS,TKS_TOP,TK_PAL,'small');
// Cadrul de mers după drum (p.anim crește cu 0.22 pe pixel)
const tkStepI=(anim,run)=>Math.floor(anim/(0.22*(run?TK_RUN_PX:TK_WALK_PX)))%6;
const tkStep=(S,anim,run)=>(run?S.RN:S.WK)[tkStepI(anim,run)];
// Respirația, când stă pe loc
TK.I=spr(TK_TOP.concat(LEG_A.slice(1)),TK_PAL);
TKF.I=spr(TKF_TOP.concat(LEG_A.slice(1)),TKF_PAL);
TKI.I=spr(TKI_TOP.concat(LEG_A.slice(1)),TKI_PAL);
TKS.I=spr(TKS_TOP.concat(SLEG_A.slice(1)),TK_PAL);
const IDLE_WAIT=40,BREATH_T=100,BREATH_OUT=45;
// CURCANUL DE AUR: același curcan, mare sau mic
const TKG_PAL={k:'#3a2206',W:'#ffe68a',g:'#e8bc48',r:'#d08a12',R:'#9a5e06',y:'#fff4c0',o:'#e0901a',b:'#5a3606',
  p:'#ffd070',B:'#e6a828',h:'#b07810',n:'#d29a24',N:'#8a5a0c',m:'#f6cc5a',l:'#d89a1c',L:'#9a6410'};
const turkeySet=(top,legs,pal)=>{const s={A:spr(top.concat(legs[0]),pal),B:spr(top.concat(legs[1]),pal),C:spr(top.concat(legs[2]),pal),
  J:spr(top.concat(legs[3]),pal),I:spr(top.concat(legs[0].slice(1)),pal)};s.DEAD=mkSprite(top.concat(legs[0]).reverse(),pal,false);tkWalk(s,top,pal,top[0].length<20?'small':'big');return s;};   // mic: 16 lățime
const TKG=turkeySet(TK_TOP,[LEG_A,LEG_B,LEG_C,LEG_J],TKG_PAL),TKGS=turkeySet(TKS_TOP,[SLEG_A,SLEG_B,SLEG_C,SLEG_J],TKG_PAL);
TKG.OVER=mkSprite(TK_TOP.map((r,y)=>{const a=[...r];if(y===5||y===7){a[13]='k';a[14]=y===7?'W':a[14];a[15]='k';}return a.join('');}).concat(LEG_A),TKG_PAL,false);
// Cu costum de foc sau de gheață
const TKGF=turkeySet(TKF_TOP,[LEG_A,LEG_B,LEG_C,LEG_J],Object.assign({},TKG_PAL,{B:'#a81e1e',D:'#5c0c12',E:'#cc3a2c',O:'#e04a3a',Q:'#6a0c14'}));
const TKGI=turkeySet(TKI_TOP,[LEG_A,LEG_B,LEG_C,LEG_J],Object.assign({},TKG_PAL,{B:'#7cc4ea',D:'#3a86b8',E:'#c8eeff',S:'#3a7ad8',s:'#ffffff',I:'#dff6ff',F:'#e8f8ff'}));
// Sclipirea trece peste tot curcanul de aur
const sheenPx=(top,skip)=>{const o=[];top.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(!skip.includes(r[x]))o.push([x,y]);});return o;};
const TKG_SHEEN=sheenPx(TK_TOP,'.kl'),TKGS_SHEEN=sheenPx(TKS_TOP,'.kl');
const TKGF_SHEEN=sheenPx(TKF_TOP,'.klBDE'),TKGI_SHEEN=sheenPx(TKI_TOP,'.klBDESsIF');
// Seturile de desene ale curcanului: cele de aur
const goldSkinOn=()=>TEST?!!G.testGold:!!G.goldSkin&&goldOK();   // în test: doar din panou
const tkBig=()=>goldSkinOn()?TKG:TK,tkSmall=()=>goldSkinOn()?TKGS:TKS;
const tkFire=()=>goldSkinOn()?TKGF:TKF,tkIce=()=>goldSkinOn()?TKGI:TKI;
const HEAD_ROWS=["...rr...","..krrk..",".kWWWWk.","kWWWWkWy","kWWWWkyo","kWWpWrr.",".kWkWkr.","..kkkkR."];
const HEAD=mkSprite(HEAD_ROWS,TK_PAL,false),HEADG=mkSprite(HEAD_ROWS,TKG_PAL,false);
// Capul din HUD
const headImg=()=>goldSkinOn()?HEADG:HEAD;
