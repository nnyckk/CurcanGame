'use strict';
// ===== CURENTUL DE AER (din editor): dungi care curg și împing curcanul =====
let currents=[];
const UP_ACC=0.18,UP_NOFEATHER=1.8,CUR_GROUND=0.35,CUR_NOFEATHER=0.5;   // tăria: pe sol, în aer fără păpădie
const currentAt=p=>currents.find(c=>p.x+p.w>c.x&&p.x<c.x+c.w&&p.y+p.h>c.y&&p.y<c.y+c.h)||null;
// Sus / jos: pe viteza verticală (după gravitație). Întoarce true dacă urcă planând.
function currentLift(p,jh){
  const c=p.inCur=p.pound?null:currentAt(p);if(!c||p.onGround)return false;
  const wing=p.wind&&p.big;
  if(c.dir==='up'){if(wing&&jh&&!p.noDrag){if(p.vy<-c.v)return false;   // încă sare: săritura merge normal
      p.vy=Math.max(p.vy-UP_ACC-FALL_G,-c.v);return true;}   // cu păpădia: urcă
    if(p.vy>UP_NOFEATHER)p.vy=UP_NOFEATHER;return false;}   // fără: doar cade mai încet
  if(c.dir==='down')p.vy=Math.min(p.vy+0.3*(wing?1:CUR_NOFEATHER),MAX_FALL);
  return false;
}
// Stânga / dreapta: cât îl împinge în cadrul ăsta (se adaugă doar la mutare)
function currentPush(p){const c=p.inCur;if(!c||(c.dir!=='left'&&c.dir!=='right'))return 0;
  const k=p.onGround?CUR_GROUND:p.wind&&p.big?1:CUR_NOFEATHER;return (c.dir==='left'?-1:1)*c.v*k;}
// Dungile: curg în direcția vântului, peste o umbră foarte ușoară
function drawCurrents(cx){
  for(const c of currents){const x0=c.x-cx;if(x0>W||x0+c.w<0)continue;
    ctx.fillStyle='rgba(255,255,255,0.06)';ctx.fillRect(Math.round(x0),c.y,c.w,c.h);
    const vert=c.dir==='up'||c.dir==='down',sg=c.dir==='up'||c.dir==='left'?-1:1,len=vert?c.h:c.w,across=vert?c.w:c.h,n=Math.max(2,Math.round(c.w*c.h/180));
    ctx.fillStyle='rgba(255,255,255,0.55)';
    for(let i=0;i<n;i++){const h=vhash(i*7+c.x,c.y+i*13),a=(h%997)/997*across;let d=((h>>>10)%997)/997*len+sg*G.t*c.v*1.3;d=((d%len)+len)%len;
      const l=Math.min(4,len-d);if(vert)ctx.fillRect(Math.round(x0+a),Math.round(c.y+d),1,l);else ctx.fillRect(Math.round(x0+d),Math.round(c.y+a),l,1);}}
}
