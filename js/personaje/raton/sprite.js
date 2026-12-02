'use strict';
// ===== RATONUL: desenele =====
// Desenul tău, pătrățel cu pătrățel (23 × 19): fața spre noi, coada în dreapta (desenat cu fața spre stânga)
const RACC_PAL={k:'#14191f',d:'#353c42',g:'#63696d',l:'#85898e',w:'#a7a7a7',c:'#e2dcd3',e:'#f3f1ee'};
const RACC_BASE=[
"..kk........kk.........",
"..kgk......kgk.........",
"..kdgkkkkkkgdk.........",
"..kdggggggggdk.........",
"..kggggggggggk.........",
".kggccwgwcclggk........",
".kgckkkdkkkclgk.....kk.",
"kddkkekdkekkllk....kkkk",
"kdkkkkgggkkkklk....kddk",
".kkkkckkcdkkkk....kgggk",
"...kgcccclgkggk...kkkgd",
"....kdddddgggggk..kkkkk",
"....kgggggggggggk.kggkk",
"....kggggggggdggk.kkgdk",
"....kgdgggggdgggdkgkkd.",
"....kgdkggkgdgggdkddk..",
"....kdkkggkddgggdkdk...",
"....kdk.kdkkkkdddkk....",
"...kkkkkkk.kddddk......",
];
// Pune pătrățele peste desen: [rând, coloană, culoare]
const raccPut=(rows,pts)=>{const r=rows.map(s=>s.split(''));for(const [y,x,c] of pts)r[y][x]=c;return r.map(s=>s.join(''));};
// Aruncă: laba din față ridicată, lângă cap
const RACC_ARM=[[12,3,'k'],[11,3,'d'],[11,2,'k'],[10,2,'d'],[10,1,'k'],[10,3,'k'],[9,0,'k'],[9,1,'d'],[8,0,'k']];
// ===== Ratonul mic: cât curcanul mic, ghemuit, cu fața ca în desenul tău (tot spre stânga) =====
// În patru labe: capul tău, mai mic, în față; corpul ghemuit în spate; coada ta ridicată
const RACC_TOP=[
".kk.....kk.........kk.",
".kgk...kgk........kkkk",
".kdgkkkgdkkkk.....kddk",
"kgggggggggkdddkk.kgggk",
"kccwgggwcckgggldkkkkgd",
"kkkkkdkkkkkggglldkkkkk",
"kkekkdkkekkgggglwkggkk",
".kkkcgckkkggggglldkgdk",
"..kcckcckggggggggkgkkd",
"..kkcccckgddgggggkddk.",
];
const RACC_BELLY="..kkkkkkkdddddddddk...";
// Picioarele, ca în desenul tău (kdk): două din față, sub cap, două din spate; x = coloana din stânga, când stă
const RACC_LEGX=[2,7,11,15];
// [mutat, ridicat] pentru fiecare picior: -1 = în față, 1 = în spate
function raccLegs(offs){
  const r=[RACC_BELLY.split(''),Array(22).fill('.'),Array(22).fill('.')];
  RACC_LEGX.forEach((x0,i)=>{const [dx,up]=offs[i],x=x0+dx;
    for(let j=0;j<3;j++){const c='kdk'[j];
      if(c==='d'||r[0][x+j]==='.')r[0][x+j]=c;
      if(up)r[1][x+j]='k';else{r[1][x+j]=c;r[2][x+j]='k';}}});   // ridicat: laba urcă un rând
  return r.map(a=>a.join(''));
}
// Pașii: în diagonală (față-stânga cu spate-dreapta), ca la raton: întins, trece, întins invers, trece
const RA=[-1,0],RN=[0,0],RB=[1,0],RL=[0,1];
const RACC_STEPS=[[RA,RB,RB,RA],[RN,RL,RL,RN],[RB,RA,RA,RB],[RL,RN,RN,RL]];
// Ridicat în două labe: desenul tău, la mărimea ratonului mic
const RACC_SIT=[
".kk.....kk.......",
".kgk...kgk.......",
".kdgkkkgdk.......",
"kgggggggggk......",
"kccwgggwcck..kk..",
"kkkkkdkkkkk.kkkk.",
"kkekkdkkekk.kddk.",
".kkkcgckkk.kgggk.",
"..kcckcckk.kkkgd.",
"..kkcccckgk.kkkk.",
"...kdddgggk.kggk.",
"...kgggggglkkkgdk",
"...kgdgggdlkgkkd.",
"...kgdkgkdlkddk..",
"...kdk.kdddkdk...",
"..kkkkkkkkkkk....",
];
// Speriat: ochii mari, coada zbârlită
const RACC_SCARED=[[5,2,'e'],[5,8,'e'],[0,18,'k'],[0,21,'k'],[2,17,'k'],[9,21,'k']];
const raccFear=r=>raccPut(r,RACC_SCARED);
// Săritura, ca o pisică: ghemuit (labele strânse sub el), în aer (întins), aterizează pe labele din față
// fear: cu ochii mari și coada zbârlită (fuga speriată, în salturi)
const raccJump=fear=>{const F=fear?raccFear:r=>r;return [
  ['.'.repeat(22)].concat(F(RACC_TOP.concat(raccLegs([[2,1],[2,1],[-1,1],[-1,1]]).slice(0,2)))),   // corpul cu un rând mai jos, picioare scurte
  F(RACC_TOP.concat(raccLegs([[-2,1],[-2,1],[2,1],[2,1]]))),
  F(RACC_TOP.concat(raccLegs([[-2,0],[-2,0],[2,1],[2,1]])))];};
// Furios (te-a văzut): sprâncenele în V, ochii trași spre mijloc, gura strânsă (pe desenul în fund)
const RACC_ANGRY=[[3,1,'c'],[3,2,'c'],[3,8,'c'],[3,9,'c'],[4,1,'g'],[4,2,'g'],[4,3,'c'],[4,4,'c'],[4,6,'c'],[4,7,'c'],[4,8,'g'],[4,9,'g'],
  [6,2,'k'],[6,3,'e'],[6,7,'e'],[6,8,'k'],[9,4,'k'],[9,5,'c'],[9,6,'k']];
const RACC_SIT_MAD=raccPut(RACC_SIT,RACC_ANGRY);
// Aruncă cu gunoaie, stând în fund: ridică laba lângă obraz (cu gunoiul în ea), o duce în față, o întinde și îi dă drumul
// Desenul în fund, cu 3 coloane libere în stânga, pentru mână; mâna se desenează peste el
const raccPad=rows=>rows.map(r=>'...'+r);
const raccArm=(base,x0,y0,art)=>raccPut(raccPad(base),art.flatMap((r,j)=>[...r].map((c,i)=>[y0+j,x0+i,c]).filter(p=>p[2]!=='.')));
const RACC_ARMS=[[0,6,[".kkk...","kdddk..","kdddk..",".kddk..","..kddk.","...kddk","....kdk"]],   // laba sus, lângă obraz
  [0,7,["kk.....","kdk....","kddkk..",".kdddkk","..kkddk","....kdk"]],   // o duce în față
  [0,7,["kkk...","kddkk.","kdddddk",".kkkddk","....kdk"]]];   // întinsă: aici îi dă drumul
const raccToss=base=>RACC_ARMS.map(([x,y,a])=>raccArm(base,x,y,a));
// Unde e laba (în desenul de mai sus, cu fața spre stânga): ținând gunoiul / când îi dă drumul
const RACC_PAW_UP=[2,6],RACC_PAW_GO=[1,9];
// Gunoaiele: coajă de banană, cotor de măr, cutie de conservă
const JUNK_PAL={k:'#14191f',y:'#f0d040',Y:'#b89020',r:'#d83838',R:'#902020',w:'#f0ece4',g:'#9aa0a6',G:'#58a038',b:'#7a5030'};
const JUNK=[
  ["...kkk...","..kyyYk..","..kyyYk..",".kyykyyk.","kyyk.kyyk","kyk...kyk",".k.....k."],
  ["...kk..","..kGGk.",".kkbk..","krrrrrk",".kwwwk.","..kwk..",".kwwwk.","krrrrRk",".kkkkk."],
  [".kkkkk.","kgwwwgk","kgggggk","krrrrrk","krwwrRk","krrrrRk","kgggggk","kgwwwgk",".kkkkk."]].map(r=>mkSprite(r,JUNK_PAL,false));
// Desenul tău mare (A, THROW) rămâne aici; în joc ratonul folosește desenele mici: STAND, WALK, SIT, TOSS (aruncă), LEAP (sare pe un bloc), HOP (fuge speriat), FEAR
// Atenție: toate sunt desenate cu fața spre stânga, deci .r = spre stânga, .l = spre dreapta (invers decât la cârtiță)
const RACC={A:spr(RACC_BASE,RACC_PAL),THROW:spr(raccPut(RACC_BASE,RACC_ARM),RACC_PAL),
  STAND:spr(RACC_TOP.concat(raccLegs([RN,RN,RN,RN])),RACC_PAL),SIT:spr(RACC_SIT,RACC_PAL),SIT_MAD:spr(RACC_SIT_MAD,RACC_PAL),
  TOSS:raccToss(RACC_SIT_MAD).map(r=>spr(r,RACC_PAL)),
  WALK:RACC_STEPS.map(s=>spr(RACC_TOP.concat(raccLegs(s)),RACC_PAL)),
  LEAP:raccJump(false).map(r=>spr(r,RACC_PAL)),HOP:raccJump(true).map(r=>spr(r,RACC_PAL)),FEAR:spr(raccFear(RACC_TOP.concat(raccLegs([RN,RN,RN,RN]))),RACC_PAL)};   // FEAR: stă pe loc, speriat
// Înghețat (în fund, în blocul de gheață) și răsturnat (ars de o pană de foc, aruncat de o bombă), la mărimea ratonului mic
RACC.ICE=spr(RACC_SIT,icePal(RACC_PAL));
RACC.FLIP=spr(RACC_TOP.concat(raccLegs([RN,RN,RN,RN])).reverse(),RACC_PAL);
// Turtit: urechile strivite, ochii strânși în mască, coada culcată
RACC.SQ=spr([
".kk...kk..............",
"kcwgggwckkkkkkkk.kkkk.",
"kkggkdggkggggggdkdgdgk",
"kkcckcckkgddggglkdgdgk",
"kdkkkkkdkkkkkkdkkkkkk.",
],RACC_PAL);
