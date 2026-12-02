'use strict';
// ===== TURTIT: fermierul și ucenicul când le sari în cap =====
const SQ_T=48;   // cât stă turtit
// Turtit: clătită plată, pălăria strivită, mâinile și bocancii în lături (16 lat, cât în picioare)
const MAN_SQ=[
"..kkkkkkkkkkkk..",
".kHyHRRRRRRHyHk.",
".kkhKKbKKbKKhkk.",
"kssRRRRwwRRRRssk",
"kkkkPPPpPPPPkkkk",
];
// Ucenicul: banda verde, cămașa cu bretele
const BOY_SQ=[
"..kkkkkkkkkkkk..",
".kHyHNNNNNNHyHk.",
".kkhKKsKKsKKhkk.",
"ksNGPGGGGGGPGNsk",
"kkkkPPPpPPPPkkkk",
];
MAN.SQ=spr(MAN_SQ,MAN_PAL);BOY.SQ=spr(BOY_SQ,BOY_PAL);
// Furca care cade (baza jos), furca culcată, găleata
const SQ_FORK=mkSprite(["g.g.g","ggggg"].concat(Array(13).fill("..f..")),MAN_PAL,false);
const SQ_FORK_FLAT=mkSprite(["...........g...","fffffffffffgggg"],MAN_PAL,false);
const SQ_BUCKET=mkSprite([".kk.","k..k","kllk","kbbk","kbBk",".kk."],BOY_PAL,false);
// t = cadre de la săritură, cx = mijlocul, gy = pământul
function drawSquash(e,t,cx,gy){
  const im=(e.boy?BOY:MAN).SQ[e.dir>0?'r':'l'];
  // Furca cade înainte și sare puțin când lovește pământul
  if(!e.boy){const T=14;ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(cx+e.dir*8,gy-1);ctx.scale(e.dir,1);
    if(t<T){ctx.rotate((Math.PI/2)*(t*t)/(T*T));ctx.drawImage(SQ_FORK,-2,-14);}
    else{ctx.rotate(t<T+8?-0.12*Math.sin(Math.PI*(t-T)/8):0);ctx.drawImage(SQ_FORK_FLAT,0,-1);}
    ctx.restore();}
  // Găleata cade, se răstoarnă, se rostogolește puțin
  if(e.boy&&!e.noBucket){const fy=Math.min(3,t*t*0.2),tip=Math.min(1,Math.max(0,(t-3)/8)),roll=Math.max(0,Math.min(4,(t-11)*0.5));
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(cx+e.dir*(11+roll),gy-4+fy);ctx.scale(e.dir,1);ctx.rotate(tip*Math.PI/2);ctx.drawImage(SQ_BUCKET,-3,-5);ctx.restore();}
  ctx.drawImage(im,Math.round(cx-8),gy-im.height);
  squashDust(cx,gy,t,8);
}
// Praful de la impact, în ambele părți; hw = jumătate din lățime
function squashDust(cx,gy,t,hw){
  if(t>=12)return;ctx.fillStyle='rgba(240,236,224,'+(1-t/12)+')';
  for(const d of [-1,1])for(let i=0;i<3;i++)ctx.fillRect(Math.round(cx+d*(hw+t*0.9+i*2)),gy-1-i-Math.round(t*0.25*(i+1)),i===1?2:1,i===1?2:1);
}
