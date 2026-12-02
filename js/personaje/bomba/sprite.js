'use strict';
// ===== BOMBA: desenele și constantele =====
// --- Bomb --- Bombă rotundă cu capac de alamă
const BOMB_PAL={k:'#0b0b14',b:'#2c2c40',w:'#9a9ac8',W:'#ffffff',f:'#c8a070',o:'#f08a24',O:'#b05814',c:'#c8902a',C:'#ffd070'};   // O = piciorul din spate
const BOMB_LIT=Object.assign({},BOMB_PAL,{b:'#c0283a',w:'#ff9a9a'});
const BOMB_HEAD=[
"................",
"................",
"..........ff....",
".........f......",
"......kccf......",
"....kkcCckk.....",
];
// Liniștită: doi ochi albi întregi
const BOMB_EYES_CALM=[
"...kbwwbbbbk....",
"..kbwbWWbWWbk...",
"..kbbbWWbWWbk...",
"..kbbbWWbWWbk...",
];
// Încruntată: sprâncene și colțul interior al ochilor tăiat pe diagonală
const BOMB_EYES_ANGRY=[
"...kbwkbbbkk....",
"..kbwbWkbkWbk...",
"..kbbbWWbWWbk...",
"..kbbbWWbWWbk...",
];
// Furioasă: sprâncene groase coborâte
const BOMB_EYES_FURIOUS=[
"...kbkkbbbkk....",
"..kbwbbkbkbbk...",
"..kbbbWkbkWbk...",
"..kbbbWWbWWbk...",
];
const BOMB_BOTTOM=[
"..kbbbbbbbbbk...",
"..kbbbbbbbbbk...",
"...kbbbbbbbk....",
"....kkkkkkk.....",
];
const bombTop=mood=>BOMB_HEAD.concat([BOMB_EYES_CALM,BOMB_EYES_ANGRY,BOMB_EYES_FURIOUS][mood],BOMB_BOTTOM);
const BF_A=["....oo...oo.....","...ooo...ooo...."];
const BF_B=[".....oo.oo......","....ooo.ooo....."];
// A/B = liniștită, AA/AB = încruntată, FA/FB = furioasă
const BOMB={A:spr(bombTop(0).concat(BF_A),BOMB_PAL),B:spr(bombTop(0).concat(BF_B),BOMB_PAL),
  AA:spr(bombTop(1).concat(BF_A),BOMB_PAL),AB:spr(bombTop(1).concat(BF_B),BOMB_PAL),
  FA:spr(bombTop(2).concat(BF_A),BOMB_PAL),FB:spr(bombTop(2).concat(BF_B),BOMB_PAL),
  LA:spr(bombTop(2).concat(BF_A),BOMB_LIT)};
// Bomba „în fund”: corpul coborât până la sol
const BOMB_SIT=["................","................"].concat(bombTop(2).slice(0,12),[
"...kbbbbbbbk.oo.",
"....kkkkkkkooo..",
]);
BOMB.S=spr(BOMB_SIT,BOMB_PAL);BOMB.SL=spr(BOMB_SIT,BOMB_LIT);
// Mersul: 4 pași după drum, vârful înainte, piciorul din spate mai închis
const BOMB_STEPS=[[[-1,0],[1,0]],[[0,-1],[0,0]],[[1,0],[-1,0]],[[0,0],[0,-1]]],BOMB_STAND=[[0,0],[0,0]],BOMB_PX=3,BOMB_FOOT=["oo.","ooo"];
// mood: 0 liniștită, 1 încruntată, 2 furioasă, 3 clipește; ph -1 = stă
function bombRows(mood,ph){
  const g=Array.from({length:16},()=>Array(16).fill('.')),st=ph<0?BOMB_STAND:BOMB_STEPS[ph];
  [[3,'O'],[9,'o']].forEach(([x0,c],i)=>{const [ox,oy]=st[i];BOMB_FOOT.forEach((r,j)=>{for(let k=0;k<3;k++)if(r[k]!=='.'&&14+oy+j<16)g[14+oy+j][x0+ox+k]=c;});});
  const top=bombTop(mood===3?0:mood).map(r=>r.replace(/f/g,'.'));   // fitilul se desenează separat
  if(mood===3)for(const y of [7,8,9])top[y]=top[y].slice(0,6)+(y===8?'kkbkk':'bbbbb')+top[y].slice(11);
  top.forEach((r,y)=>{for(let x=0;x<16;x++)if(r[x]!=='.')g[y][x]=r[x];});
  return g.map(a=>a.join(''));
}
// WK[mood][ph+1], WKL = furioasă roșie; SN = în fund fără fitil (normal, roșu)
BOMB.WK=[0,1,2,3].map(m=>[-1,0,1,2,3].map(ph=>spr(bombRows(m,ph),BOMB_PAL)));
BOMB.WKL=[-1,0,1,2,3].map(ph=>spr(bombRows(2,ph),BOMB_LIT));
BOMB.SN=[BOMB_PAL,BOMB_LIT].map(p=>spr(BOMB_SIT.map(r=>r.replace(/f/g,'.')),p));
// Fitilul, pixel cu pixel: scade cât arde; ultimul punct = scânteia
const BOMB_FUSE=[[9,4],[9,3],[10,2],[11,2],[11,1]];
BOMB.FLIP=mkSprite(bombTop(0).concat(BF_A).reverse(),BOMB_PAL,false);   // întoarsă, când e aruncată de pe ecran
// Fitilul după ce stă în fund și alunecarea după ce e împinsă
const BOMB_SIT_FUSE=200,BOMB_KICK=4.5,BOMB_SLIDE_T=84;
// Viteza de alunecare: ușor de împins
function bombSlideSpeed(t){return BOMB_KICK*Math.cos(Math.PI/2*Math.min(1,t/BOMB_SLIDE_T));}
// Cât de lată e zona „solidă” a bombei față de hitbox
const BOMB_PUSH_PAD=0;
