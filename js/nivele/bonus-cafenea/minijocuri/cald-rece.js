'use strict';
// ===== MINI-JOCUL DIN CAFENEA: CALD SAU RECE =====
// 8 blocuri (N în hartă) pe rândul 7; premiul e într-unul, ai 3 încercări
const HOT_TX=[7,8,9,10,11,12,13,14],HOT_TY=7,HOT_TRIES=3;
const HOT_TXT=['','FOARTE CALD!','CALD!','RECE!'],HOT_COL=['','#ff3a3a','#ffa020','#5aa0ff'];   // stare: 0 neatins, 1-3 gol, 4 premiul
function hotPlace(c){for(const x of HOT_TX)grid[HOT_TY][c.a+x]='N';}
function hotNew(c){c.mg={ph:c.done?'done':'play',t:0,prize:Math.random()*8|0,tries:0,state:Array(8).fill(0),bump:Array(8).fill(-1),show:-1,res:SLOT_NONE};return c.mg;}
// Lovit cu capul (din hitBlock)
function hotHit(tx,ty){
  const c=cafe;if(!c||!inCafe())return;const i=HOT_TX.indexOf(tx-c.a);if(i<0)return;
  const m=c.mg||hotNew(c);m.bump[i]=0;
  if(m.ph!=='play'||m.state[i]){sfx.bump();return;}
  m.tries++;const bx=tx*TS+8,by=ty*TS;
  if(i===m.prize){m.state[i]=4;m.ph='end';m.t=0;m.res=m.tries===1?SLOT_2UP:cafePower();m.show=m.res;   // din prima: 2 vieți
    sfx.coin();sparkle(bx,by);return;}
  const d=Math.abs(i-m.prize),k=d===1?1:d===2?2:3;m.state[i]=k;popup(HOT_TXT[k],bx,by-12,HOT_COL[k]);sfx.bump();
  if(m.tries>=HOT_TRIES){m.ph='reveal';m.t=0;}
}
function updateHot(c){
  const m=c.mg;if(!m)return;m.t++;
  for(let i=0;i<8;i++)if(m.bump[i]>=0&&++m.bump[i]>=BUMPY.length)m.bump[i]=-1;
  if(m.ph==='end'&&m.t===30){c.res=m.res;slotPrize();m.ph='done';}
  // N-ai nimerit: premiul iese din blocul lui
  if(m.ph==='reveal'&&m.t===40){m.state[m.prize]=4;m.show=cafePower();m.bump[m.prize]=0;sfx.pop();
    openTalk(['ERA AICI!']);c.res=SLOT_NONE;slotPrize();m.ph='done';}
}
function hotTalk(c){
  if(c.done){openTalk([CAFE_BYE]);return;}
  const left=HOT_TRIES-(c.mg?c.mg.tries:0);
  openTalk([left===HOT_TRIES?'PREMIUL E ÎNTR-UNUL DIN BLOCURI. AI 3 ÎNCERCĂRI!':'MAI AI '+left+(left===1?' ÎNCERCARE':' ÎNCERCĂRI')+'. ȚINE MINTE: CALD E APROAPE, RECE E DEPARTE!']);
}
// Blocurile: maro cu semnul întrebării; golite, în culoarea indiciului; premiul, auriu
function drawHot(cx){
  const c=cafe,x0=Math.round(c.a*TS-cx);if(x0>W||x0+CAFE_W*TS<0)return;
  const m=c.mg;
  for(let i=0;i<8;i++){
    const s=m?m.state[i]:0,x=x0+HOT_TX[i]*TS,y=HOT_TY*TS-(m&&m.bump[i]>=0?BUMPY[m.bump[i]]:0);
    const P=(px,py,w,h,cl)=>{ctx.fillStyle=cl;ctx.fillRect(x+px,y+py,w,h);};
    if(s===4)glow(x+8,y+8,22,'255,210,90',0.5);
    P(0,0,16,16,'#3a2010');
    if(s===0){P(1,1,14,14,'#9a6030');P(1,1,14,2,'#b07840');P(1,1,2,14,'#b0784080');P(1,13,14,2,'#00000040');
      txt('?',x+7,y+4,c.done?'#7a5a38':'#ffd23f',1,'c','#3a2010');}
    else if(s===4){P(1,1,14,14,'#ffd23f');P(1,1,14,2,'#fff3b0');P(1,13,14,2,'#c89a20');if(m.show>=0)drawPrizeSmall(m.show,x+8,y+8);}   // premiul, pe bloc
    else{P(1,1,14,14,'#5a3a22');P(1,13,14,2,'#00000040');ctx.globalAlpha=0.85;P(4,4,8,8,HOT_COL[s]);ctx.globalAlpha=1;}
  }
}
