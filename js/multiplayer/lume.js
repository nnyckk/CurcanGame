'use strict';
// ===== MULTIPLAYER: lumea comună =====
// Mobii trăiesc la gazdă (ceilalți îi văd ca păpuși); bănuții, blocurile și puterile sunt ale primului care le ia
// rooms/{COD}/w: m (mobii, inel de 8), e (evenimente), c (bănuți luați), t (blocuri lovite), i (puteri luate), s (statistici)
const W_MOB_EVERY=4,W_KEY_EVERY=30,W_PRIO=2000,W_RING=8;   // mobii: 15/s, tot din 2 în 2 s; puterea: 2 s a celui care a lovit
const WORLD={q:0,last:{},pend:[],pos:{},lag:null,lastQ:-1,itemN:0,me:null,mute:false,replay:false,host:false,stT:0};
const worldOn=()=>!!G.race&&!!MP.ref;
const worldHost=()=>worldOn()&&mpIsHost();
const wRef=p=>MP.ref.child('w/'+p);
// La pornirea cursei: fiecare mob are un număr, la fel la toți
function worldStart(){
  Object.assign(WORLD,{q:0,last:{},pend:[],pos:{},lag:lagNew(),lastQ:-1,itemN:0,me:null,mute:false,replay:false,host:mpIsHost(),stT:0});
  enemies.forEach((e,i)=>{e.id=i;});
  G.race.st={c:0,k:0,s:0,h:0};
}
const mobById=id=>enemies.find(e=>e.id===id);
// ---- Întârzierea adaptivă (jucători și mobi) ----
// d: cât au întârziat ultimele pachete (ora mea - ora trimiterii); redarea stă puțin în urma celor mai întârziate
function lagNew(){return {d:[],delay:140};}
function lagAdd(L,t){L.d.push(mpNow()-t);if(L.d.length>40)L.d.shift();}
function lagDelay(L,interval){
  if(L.d.length>=3){const s=L.d.slice().sort((a,b)=>a-b),hi=s[Math.min(s.length-1,Math.floor(s.length*0.9))];
    const want=clamp(hi+interval+15,40,600);L.delay+=(want-L.delay)*(want>L.delay?0.2:0.03);}   // crește repede, scade încet
  return L.delay;
}
// Poziția la ora t, din eșantioane [{t,x,y,vx,vy}]; după ultimul: continuă cu viteza lui, cel mult 150 ms
function lerpAt(b,t){
  if(!b.length)return null;if(t<=b[0].t)return {x:b[0].x,y:b[0].y,s:b[0]};
  for(let i=b.length-1;i>0;i--){const A=b[i-1],B=b[i];if(A.t>t)continue;
    if(t>B.t)break;const k=B.t>A.t?(t-A.t)/(B.t-A.t):1;
    if(Math.abs(B.x-A.x)>64||Math.abs(B.y-A.y)>64)return k<0.5?{x:A.x,y:A.y,s:A}:{x:B.x,y:B.y,s:B};   // a sărit (reapariție)
    return {x:A.x+(B.x-A.x)*k,y:A.y+(B.y-A.y)*k,s:k<0.5?A:B};}
  const L=b[b.length-1],dt=Math.min(150,t-L.t)/16.7;
  return {x:L.x+(L.vx||0)*dt,y:L.y+Math.max(-2,Math.min(2,L.vy||0))*dt,s:L};
}
// ---- Gazda: starea mobilor ----
function mobState(e){const o={};for(const k in e){if(k==='id')continue;const v=e[k],t=typeof v;
  if(t==='number')o[k]=Math.round(v*100)/100;else if(t==='boolean'||t==='string')o[k]=v;}return o;}
function worldSendMobs(){
  const key=WORLD.q%W_KEY_EVERY===0,d={},ids=new Set(enemies.map(e=>e.id));let n=0;
  for(const id in WORLD.last)if(!ids.has(+id)){d['m'+id]={remove:true};n++;delete WORLD.last[id];}   // a dispărut: și la ceilalți
  for(const e of enemies){if(e.id==null)continue;const s=mobState(e),L=WORLD.last[e.id]||{},o={};let ch=false;
    s.pl=e.plat&&e.plat.kind==='move'?plats.indexOf(e.plat):-1;s.px=s.pl>=0?Math.round((e.x-e.plat.x)*100)/100:0;   // pe platformă: locul pe ea
    for(const k in s)if(key||s[k]!==L[k]){o[k]=s[k];ch=true;}
    if(ch){d['m'+e.id]=o;n++;WORLD.last[e.id]=s;}}
  const tr=raccTrash.map(j=>[Math.round(j.x),Math.round(j.y),Math.round(j.vx*100)/100,Math.round(j.vy*100)/100,j.k,j.rot,j.t,j.lie]);
  wRef('m/'+(WORLD.q%W_RING)).set({q:WORLD.q,t:mpNow(),k:key?1:0,d:n?d:0,tr:tr.length?tr:0});WORLD.q++;
}
// ---- Ceilalți: păpușile ----
function worldMobSnap(m){
  if(!m||WORLD.host||m.q<=WORLD.lastQ)return;WORLD.lastQ=m.q;lagAdd(WORLD.lag,m.t);
  const d=m.d||{};
  for(const key in d){const o=d[key],id=+key.slice(1),b=WORLD.pos[id]||(WORLD.pos[id]=[]),L=b.length?b[b.length-1]:null;
    b.push({t:m.t,x:o.x!=null?o.x:L?L.x:null,y:o.y!=null?o.y:L?L.y:null,vx:o.vx!=null?o.vx:L?L.vx:0,vy:o.vy!=null?o.vy:L?L.vy:0,pl:o.pl!=null?o.pl:L?L.pl:-1,px:o.px!=null?o.px:L?L.px:0});
    if(b.length>12)b.shift();}
  WORLD.pend.push(m);
}
// Pe fiecare cadru, la cei care nu sunt gazdă: aplică ce s-a întâmplat până la ora redării, poziția netezită
function worldPuppets(){
  const tp=mpNow()-lagDelay(WORLD.lag,1000/60*W_MOB_EVERY);
  while(WORLD.pend.length&&WORLD.pend[0].t<=tp){const m=WORLD.pend.shift();worldApply(m);}
  const now=mpNow();
  for(const e of enemies){if(e.lock>now&&e.dead&&e.deadT>0)e.deadT--;   // turtit de tine: animația merge până confirmă gazda
    const b=WORLD.pos[e.id];if(!b||!b.length||b[0].x==null)continue;const q=lerpAt(b,tp);if(q){e.x=q.x;e.y=q.y;}
    const P=q&&q.s.pl>=0?plats[q.s.pl]:null;if(P){e.x=P.x+lerpPx(b,tp);e.y=P.y-e.h;}}   // pe platformă: stă pe ea și la tine
  // gunoaiele: zboară mai departe de la ultima stare primită
  for(const j of raccTrash){if(j.lie){if(--j.lie<=0)j.gone=true;continue;}j.t++;j.vy+=JUNK_G;j.x+=j.vx;j.y+=j.vy;
    if(!player.dead&&overlap(player,junkBox(j))){hurt(Math.sign(j.vx)||1);j.gone=true;}}
  raccTrash=raccTrash.filter(j=>!j.gone);
}
// Locul pe platformă la ora t
function lerpPx(b,t){
  for(let i=b.length-1;i>0;i--){const A=b[i-1],B=b[i];if(A.t>t)continue;
    if(t>=B.t)return B.px;if(A.pl!==B.pl)return t-A.t<B.t-t?A.px:B.px;return A.px+(B.px-A.px)*(t-A.t)/(B.t-A.t);}
  return b.length?b[0].px:0;}
function worldApply(m){
  const d=m.d||{},now=mpNow();
  for(const key in d){const e=mobById(+key.slice(1)),o=d[key];if(!e)continue;const n0=e.sfxN,d0=e.dead;
    for(const k in o){if(k==='x'||k==='y')continue;
      if(e.lock>now&&(k==='dead'||k==='deadT'))continue;   // l-ai turtit chiar tu: nu-l învia o stare veche
      e[k]=o[k];}
    if(!(e.lock>now)){if(e.sfxN!==n0&&e.sfxK)mobSfx(e,e.sfxK,e.sfxV||1);else if(e.dead&&!d0)mobSfx(e,e.dead===1?'stomp':'burn');}}   // sunetul mobului, de la gazdă (nu și cel turtit de tine)
  if(m.tr!==undefined)raccTrash=(m.tr||[]).map(a=>({x:a[0],y:a[1],vx:a[2],vy:a[3],k:a[4],rot:a[5],t:a[6],lie:a[7]}));
}
// Gazda a plecat și am preluat eu: pornesc mobii din ultima stare primită
function worldBecomeHost(){
  if(WORLD.host||!G.race)return;WORLD.host=true;
  while(WORLD.pend.length)worldApply(WORLD.pend.shift());
  for(const e of enemies){const b=WORLD.pos[e.id];if(b&&b.length&&b[b.length-1].x!=null){const L=b[b.length-1];e.x=L.x;e.y=L.y;}}
  WORLD.pos={};WORLD.last={};WORLD.q=WORLD.lastQ+1;
}
// ---- Mobii văd și lovesc pe oricine (la gazdă) ----
// Jucătorii din aceeași zonă: tu și ceilalți (curcanii lor, ca la desen)
function worldPlayers(){const me=WORLD.me||player,out=[me];
  for(const uid in REM){const r=REM[uid];if(r.s&&!r.p.dead)out.push(r.p);}return out;}
const wCave=x=>!!under&&x>=under.a*TS;
function worldTarget(e){
  const me=WORLD.me||player,ex=e.x+(e.w||10)/2,cave=wCave(ex);let best=me,bd=me.dead||wCave(me.x)!==cave?1e9:Math.abs(me.x+me.w/2-ex);
  for(const uid in REM){const r=REM[uid],p=r.p;if(!r.s||p.dead||wCave(p.x)!==cave)continue;const d=Math.abs(p.x+p.w/2-ex);if(d<bd){bd=d;best=p;}}
  return best;
}
// Rulează fn cu „player” = p (mobul îl vede pe el); hurt pe altul = mesaj către el
function withPlayer(p,fn){const old=player;if(!WORLD.me)WORLD.me=old;player=p;try{return fn();}finally{player=old;if(old===WORLD.me)WORLD.me=null;}}
// Mobul se trezește dacă e aproape de oricine
function worldNear(e){for(const p of worldPlayers()){const px=p.x+p.w/2;if(e.x<px+W/2+24&&e.x>px-W/2-80)return true;}return false;}
// Furca, târnăcopul: fiecare se verifică singur, cu mobii cum îi vede el
function worldMobHits(){
  if(player.dead||G.state!=='play')return;
  for(const e of enemies){if(e.dead||e.remove||!e.active)continue;
    if(e.mole){if(e.ph==='atk'&&e.t>MOLE_WIND&&e.t<=MOLE_WIND+6&&overlap(player,pickBox(e)))hurt(e.dir);}
    else if(e.type==='man'&&e.atk){const st=e.atk-MAN_WIND_T;if(st>0&&st<=10&&overlap(player,forkBox(e)))hurt(e.dir);}}
}
// Explozia de la gazdă: te prinde dacă ești aproape, la tine
function worldBoomHit(x,y){if(player.dead||G.state!=='play')return;const dx=player.x+player.w/2-x,dy=player.y+player.h/2-y;if(dx*dx+dy*dy<38*38)hurt(Math.sign(dx)||1);}
// ---- Lovituri pe mobi, de la cei care nu sunt gazdă ----
function worldAskMob(e,how,extra){mpEmit(Object.assign({to:MP.host,k:'mob',i:e.id,how},extra||{}));}
// La gazdă: cererea cuiva (puncte doar la el)
function worldMobAsk(ev){
  const e=mobById(ev.i);if(!e||e.dead||e.remove)return;
  WORLD.mute=true;try{
    if(ev.how==='stomp'){if(e.frozen)shatter(e,0);else if(e.type==='man'){killMan(e,1,0);remLoud(e.x,()=>sfx.stomp());}else{if(!e.sit||e.slideDir)sitBomb(e);else kickBomb(e,ev.dir||1);}}
    else if(ev.how==='kick'){if(!e.kickT)kickBomb(e,ev.dir||1);}
    else if(ev.how==='ice'){freeze(e);}
    else if(ev.how==='tite'){if(e.frozen)shatter(e,0);else if(e.type==='man')killMan(e,2,0);else lightBomb(e);}   // țurțurele căzut la altul
    else if(ev.how==='fire'){if(e.frozen)shatter(e,0);else if(e.type==='man'){killMan(e,2,0);remLoud(e.x,()=>sfx.burn());}else if(!e.sit)sitBomb(e);}
  }finally{WORLD.mute=false;}
}
// Turtit chiar acum, la mine (până confirmă gazda)
function worldLocalKill(e,mode){e.dead=mode;e.deadT=mode===1?SQ_T:120;e.lock=mpNow()+1200;if(mode===2){e.vy=-4.5;e.vx=1.2;}}
// Săritura în capul unei păpuși: punctele și turtirea aici, restul la gazdă
function worldStomp(e){
  const p=player;sfx.stomp();
  if(e.frozen||e.type==='man'){const pts=[200,400,800,1600,3200][Math.min(p.combo,4)];worldLocalKill(e,1);addScore(e.boy?pts/2:pts,e.x+5,e.y-4);p.combo++;G.race.st.k++;}
  worldAskMob(e,'stomp',{dir:p.face});
}
// Țurțurele cade pe un mob la tine: îl vezi mort pe loc, gazda îl omoară la toți
function worldTiteHit(e,mine){if(e.askT>mpNow())return;e.askT=mpNow()+300;if(e.frozen||e.type==='man'){worldLocalKill(e,2);if(mine){addScore(e.boy?100:200,e.x+5,e.y-4);G.race.st.k++;}}worldAskMob(e,'tite');}   // mine: l-ai pornit tu
// Pana ta lovește o păpușă: focul o arde aici pe loc, gheața o îngheață gazda
function worldFeatherHit(e,f){
  if(!f.ice&&(e.frozen||e.type==='man')){worldLocalKill(e,2);addScore(e.boy?100:200,e.x+5,e.y-4);G.race.st.k++;sfx.burn();}
  worldAskMob(e,f.ice?'ice':'fire');
}
// Bomba care stă / mobul înghețat: te scoate din el ca dintr-un perete; șutul îl dă gazda
function worldPushOut(e,box){
  const p=player,d=Math.sign((e.x+e.w/2)-(p.x+p.w/2))||p.face,pen=d>0?(p.x+p.w)-box.x:(box.x+box.w)-p.x;
  if(pen>0){const vx=p.vx;p.vx=-d*pen;moveX(p);p.vx=vx;}
  if(!e.kickT&&!(e.askT>mpNow())){e.askT=mpNow()+300;worldAskMob(e,'kick',{dir:d});}
}
// ---- Evenimentele lumii: cărămizi, gheață, găuri, blocuri, puteri, explozii ----
function worldEmit(o){if(worldOn())wRef('e').push(Object.assign({from:mpMe()},o));}
function worldEvent(ev){
  if(!ev||!G.race||ev.from===mpMe())return;
  WORLD.replay=true;WORLD.mute=true;
  try{
    if(ev.k==='brick'){if('BP'.includes(tileAt(ev.x,ev.y)))remLoud(ev.x*TS+8,()=>breakBrick(ev.x,ev.y));}
    else if(ev.k==='ice'){if(tileAt(ev.x,12)==='I')remLoud(ev.x*TS+8,()=>breakIce(ev.x,false));}
    else if(ev.k==='holes'){if(under&&!holesOpen()){openHoles();G.underOpen=G.level;remLoud(under.x*TS,()=>holeBurst(under.x,false));}}
    else if(ev.k==='blk'){if(grid[ev.y]&&grid[ev.y][ev.x]!=='U'){const c=grid[ev.y][ev.x];grid[ev.y][ev.x]='U';bumps.push({tx:ev.x,ty:ev.y,t:0,dn:!!ev.dn});
      remLoud(ev.x*TS+8,()=>{sfx.bump();if(c==='M')sfx.coin();});
      if(c==='M')parts.push({type:'coin',x:ev.x*TS+8,y:ev.y*TS-6,vx:0,vy:-3.6,g:0.35,life:16,max:16});}}
    else if(ev.k==='item'){if(!items.some(it=>it.id===ev.id)){remLoud(ev.x,()=>sfx.sprout());items.push({type:ev.type,x:ev.x,y:ev.y,w:ev.w,h:ev.h,vx:0,vy:0,rise:ev.rise,down:!!ev.dn,dir:ev.dir,id:ev.id,own:ev.from,until:ev.until});}}
    else if(ev.k==='boom'){boomFx(ev.x,ev.y);worldBoomHit(ev.x,ev.y);}
    else if(ev.k==='bump'&&worldHost()){bumpMobs(ev.x,ev.y);}
    else if(ev.k==='plat'){const p=plats[ev.i];if(p&&p.kind==='fall'&&p.st===0){p.st=1;p.t=0;remLoud(p.x+p.w/2,()=>sfx.creak());}}   // altul a călcat pe scândura care cade
    else if(ev.k==='tite'){const s=under&&caveDeco().falls[ev.i];if(s&&s.st==='wait'){if(inUnder()){s.st='shake';s.t=0;remLoud(s.x,()=>sfx.bump());}else s.st='gone';}}   // țurțurele din peșteră, pornit de altul
    else if(ev.k==='coin'){if(coins[ev.i]==null)coins[ev.i]={x:ev.x,y:ev.y,taken:false};}
  }finally{WORLD.replay=false;WORLD.mute=false;}
}
// ---- Bănuți: primul care îl atinge ----
function worldCoin(i){
  const c=coins[i];c.taken=true;addCoin(c.x,c.y);sparkle(c.x,c.y);
  wRef('c/'+i).transaction(cur=>cur?undefined:mpMe(),undefined,false).then(r=>{
    if(r.committed){G.race&&G.race.st&&G.race.st.c++;return;}
    G.coins=Math.max(0,G.coins-1);G.lvlCoins=Math.max(0,(G.lvlCoins||1)-1);G.score=Math.max(0,G.score-100);}).catch(()=>{});
}
function worldCoinTaken(i,uid){const c=coins[+i];if(c&&!c.taken&&uid!==mpMe()){c.taken=true;sparkle(c.x,c.y);remLoud(c.x,()=>sfx.coin(),0.7);}}
// Bănuț nou (căzut de la un mob): la gazdă, îl anunță
function worldNewCoin(i){if(worldHost()){const c=coins[i];worldEmit({k:'coin',i,x:c.x,y:c.y});}}
// ---- Blocuri: primul care îl lovește ia ce e în el ----
function worldBlock(tx,ty,top,fn){
  const n0=items.length,c0=G.coins,s0=G.score;fn();
  const mine=items.slice(n0),now=mpNow();
  for(const it of mine){it.id=mpMe()+'_'+(WORLD.itemN++);it.own=mpMe();it.until=now+W_PRIO;
    worldEmit({k:'item',id:it.id,type:it.type,x:it.x,y:it.y,w:it.w,h:it.h,rise:it.rise,dn:it.down?1:0,dir:it.dir,until:it.until});}
  worldEmit({k:'blk',x:tx,y:ty,dn:top?1:0});
  wRef('t/'+tx+'_'+ty).transaction(cur=>cur?undefined:mpMe(),undefined,false).then(r=>{if(r.committed)return;
    items=items.filter(it=>!mine.includes(it));if(G.coins>c0){G.coins=c0;G.score=s0;}}).catch(()=>{});   // altul a fost primul
}
// ---- Puteri: 2 s ale celui care a lovit blocul ----
const worldItemFor=it=>!it.own||it.own===mpMe()||mpNow()>=it.until;
const worldItemGhost=it=>!!G.race&&!worldItemFor(it);
function worldTakeItem(it){if(!it.id)return;wRef('i/'+it.id).transaction(cur=>cur?undefined:mpMe(),undefined,false).catch(()=>{});}
const W_ITEM_SFX={grain:'grow',berry:'fireUp',ice:'iceUp',wind:'windUp'};
function worldItemTaken(id,uid){if(uid===mpMe())return;const it=items.find(q=>q.id===id);
  if(it)remLoud(it.x,()=>sfx[W_ITEM_SFX[it.type]||'grow']());items=items.filter(q=>q.id!==id);}
// ---- Sunetele celorlalți: tare cât se văd, apoi tot mai încet ----
function remLoud(x,fn,v=1){const o=SFX_K;SFX_K=Math.max(0.001,sfxNear(x)**2*v);try{fn();}finally{SFX_K=o;}}
// La gazdă: sunetul mobului pleacă și la ceilalți, cu starea lui
function worldSfxNote(e,name,v){if(WORLD.host&&e.id!=null&&!WORLD.replay){e.sfxN=(e.sfxN||0)+1;e.sfxK=name;e.sfxV=v;}}
// Gheața crapă și sub ceilalți; o sparge doar el, la el (vine ca eveniment)
function worldIceSteps(){
  const a=raceArea();
  for(const uid in REM){const r=REM[uid],p=r.p;if(!r.s||r.area!==a||p.dead||!p.onGround)continue;
    for(const tx of iceUnder(p)){const s0=iceStage(tx);iceCrack[tx]=Math.min(ICE_CRACK_T-1,iceCrack[tx]+1);iceTouch[tx]=G.frame;
      if(iceStage(tx)>s0)remLoud(tx*TS+8,()=>sfx.crack());}}
}
// ---- Moarte: reapari la steag, lumea rămâne ----
function raceRespawn(){
  const def=LEVELS[G.level],R=G.race;R.stun=0;R.push=0;
  const atCp=G.cp&&G.cp.level===G.level,cave=x=>!!under&&x>=under.a&&x<under.a+under.w;
  const sx=(atCp?G.cp.x:def.start!==undefined?def.start:2)*TS+3;
  let gy=12;const gx=[Math.floor(sx/TS),Math.floor((sx+11)/TS)];while(gy>topRow&&gx.some(c=>solid(tileAt(c,gy-1))))gy--;
  if(atCp&&Number.isInteger(G.cp.y))gy=G.cp.y;
  player={x:sx,y:gy*TS-13,w:10,h:13,big:false,fire:false,ice:false,wind:false,vx:0,vy:0,face:1,onGround:false,coyote:0,jbuf:0,inv:90,anim:0,combo:0,dead:false,alpha:1};
  feathers=[];G.growT=0;G.state='play';G.stateT=0;G.inUnder=!!(atCp&&cave(G.cp.x));
  cam.dir=1;cam.turnT=0;cam.lv=0;cam.look=CAM_LOOK;cam.x=G.inUnder?underCam():clamp(camX(),0,cols*TS-W);snapCamY();
  stopSong();playSong(G.inUnder?'cave':def.song||'main');
}
// ---- Pe fiecare cadru ----
function worldTick(){
  if(!worldOn())return;
  if(WORLD.host){
    // curcanul gazdei a murit / a sosit: mobii merg mai departe pentru ceilalți
    if(G.state!=='play'&&!raceWaiting()){updateMobs();enemies=enemies.filter(e=>!e.remove);updateTrash();}
    if(G.t%W_MOB_EVERY===0)worldSendMobs();}
  else worldPuppets();
  worldMobHits();
  const R=G.race;if(R.st&&mpNow()-WORLD.stT>1000){WORLD.stT=mpNow();R.st.s=G.score;wRef('s/'+mpMe()).set(R.st);}
}
