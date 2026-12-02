'use strict';
// ===== DUȘMANII: cum se creează și cum se desenează =====
// Un mob nou care stă pe tile-ul — ty e rândul în care stă
function makeEnemy(type,tx,ty){if(type==='mole')return makeMole(tx,ty);   // cârtița miner
  if(type==='racc')return makeRacc(tx,ty);   // ratonul
  return type==='man'||type==='boy'
  ?{type:'man',boy:type==='boy',x:tx*TS+3,y:(ty+1)*TS-18,w:10,h:18,vx:0,vy:0,dir:-1,active:false,dead:0,deadT:0,anim:0,chasing:false,alert:0,atk:0,cd:0,onGround:false}
  :{type:'bomb',x:tx*TS+2,y:(ty+1)*TS-12,w:12,h:12,vx:0,vy:0,dir:-1,active:false,lit:0,sit:false,slideDir:0,slideT:0,kickT:0,anim:0,onGround:false};}
function drawEnemy(e,cx){
  const sx=Math.round(e.x-cx);if(sx<-24||sx>W+24)return;
  if(e.frozen&&!e.dead){drawFrozen(e,sx);return;}
  if(e.mole){drawMole(e,sx);return;}
  if(e.racc){drawRacc(e,cx);return;}
  if(e.type==='man'){e.bob=0;
    const S=e.boy?BOY:MAN;
    if(e.dead===1){drawSquash(e,SQ_T-e.deadT,sx+5,Math.round(e.y+e.h));return;}   // turtit
    if(e.dead===2){ctx.drawImage(S.FLIP,sx-3,Math.round(e.y-2));return;}
    if(e.sleep||e.wake){drawSleep(e,sx);return;}
    if(e.atk){
      // Sprite-urile de atac sunt mai late
      const wind=e.atk<=MAN_WIND_T,img=(wind?MAN.WIND:MAN.STAB)[e.dir>0?'r':'l'];
      const shake=wind&&e.atk>6?((e.atk>>1)%2?1:-1):0;
      ctx.drawImage(img,sx-3-(e.dir>0?0:img.width-16)+shake,Math.round(e.y-2));keyShine(e,img,sx-3-(e.dir>0?0:img.width-16)+shake,Math.round(e.y-2));
      return;
    }
    // 8 faze de mers (WK)
    const ph=e.vx!==0?Math.floor((e.dist||0)/WALK_PX)%8:-1,img=e.boy&&e.scared>0?(ph<0?BOY.SCP:BOY.SCK[ph]):e.noBucket?(ph<0?BOY.NA:BOY.NWK[ph]):ph>=0?S.WK[ph]:(e.alert>0&&!e.boy)?MAN.SURP:S.A;   // ucenicul speriat: mâinile sus
    ctx.drawImage(img[e.dir>0?'r':'l'],sx-3,Math.round(e.y-2)+e.bob);keyShine(e,img[e.dir>0?'r':'l'],sx-3,Math.round(e.y-2)+e.bob);
    if(e.alert>0||e.scared>SCARE_T-45)txt('!',sx+3,Math.round(e.y-12),'#ff4040',1,'l','#000');
    else if(e.puzzled>0||e.peek)txt('?',sx+3,Math.round(e.y-12),'#ffd23f',1,'l','#000');
  }else{
    if(e.dead){ctx.drawImage(BOMB.FLIP,sx-2,Math.round(e.y-4));return;}   // aruncată de pe ecran
    const lit=e.lit>0,flash=lit&&((e.lit<36)?(e.lit>>1)%2:(e.lit>>3)%2);
    const ph=e.vx!==0&&e.onGround&&!e.sit?Math.floor((e.dist||0)/BOMB_PX)%4:-1;
    const blink=!lit&&!e.angry&&!e.sit&&(G.t+(e.seed||(e.seed=1+Math.random()*169|0)))%170<7;   // clipește din când în când
    const set=e.sit?BOMB.SN[flash?1:0]:flash?BOMB.WKL[ph+1]:BOMB.WK[lit?2:e.angry?1:blink?3:0][ph+1];
    const shake=lit&&e.lit<36?(G.t%2?1:-1):0;
    const bx=sx-2+shake,by=Math.round(e.y-4);
    ctx.drawImage(set[e.dir>0?'r':'l'],bx,by);
    // Fitilul: scade cât arde
    const n=lit&&!e.sink?Math.max(1,Math.ceil(4*e.lit/(e.litMax||e.lit))):4,X=x=>e.dir>0?bx+x:bx+15-x,oy=by+(e.sit?2:0);
    ctx.fillStyle=BOMB_PAL.f;for(let i=0;i<n;i++)ctx.fillRect(X(BOMB_FUSE[i][0]),oy+BOMB_FUSE[i][1],1,1);
    if(!lit||e.sink)return;   // stinsă: fără scânteie
    const fx=X(BOMB_FUSE[n][0]),fy=oy+BOMB_FUSE[n][1],k=G.t%3;
    if(theme.night)glow(fx,fy,6,'255,220,120',0.8);   // noaptea, scânteia de pe fitil luminează
    ctx.fillStyle=k===1?'#ff7a1a':'#ffd23f';ctx.fillRect(fx-1,fy,3,1);ctx.fillRect(fx,fy-1,1,3);ctx.fillStyle='#fff';ctx.fillRect(fx,fy,1,1);
    if(k===0){ctx.fillStyle='#fff3a0';ctx.fillRect(fx-2,fy-2,1,1);ctx.fillRect(fx+2,fy-2,1,1);}
    if(!G.paused&&e.spark!==G.t&&Math.random()<0.3){e.spark=G.t;const r=Math.random();parts.push({x:fx+cx,y:fy,vx:(Math.random()-0.5)*1.2,vy:-0.4-r*0.7,g:0.07,life:6+(r*6|0),max:12,col:['#fff3a0','#ffd23f','#ff9a2a'][Math.random()*3|0],s:1});}   // scântei mici
  }
}
