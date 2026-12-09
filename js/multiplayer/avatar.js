'use strict';
// ===== MULTIPLAYER: avatarul (pălărie, ochelari, coada, tricoul, aur) =====
// Doar în multiplayer; în poveste rămâi Meso
const AV_KEY='curcan_avatar',AV_ROW=17,AV_RW=140,AV_CACHE=new Map();
const AV_COLS=['#e0222c','#ff8a1a','#ffd23f','#4cc04a','#3a86e8','#9a4ae0','#ff7ab8','#1e1e28','#f4f4f8'];   // roșu, portocaliu, galben, verde, albastru, mov, roz, negru, alb
// Desenele peste rânduri: [primul rând, rândurile]; '.' rămâne, '_' șterge
const AV_HATS=[
  {n:'FĂRĂ'},
  {n:'ȘAPCĂ',col:1,
    big:[0,["..........kkkkk.....",".........kuuuvuk....","........kuuuuuuuk...","........kUUUUUUUUuuk","..................kk"]],
    small:[0,["........kkkkk...",".......kuuuvuk..",".......kUUUUUUuk"]]},
  {n:'CĂCIULĂ',col:1,
    big:[0,["...........kwwk.....","..........kuUuuk....",".........kuuUuuUk...","........kuuuUuuUuk..","........kvvvvvvvvvk."]],
    small:[0,[".........kwwk...","........kuUuuk..",".......kuuUuuUk.",".......kvvvvvvvk"]]},
  {n:'COROANĂ',
    big:[0,[".........G..G_.G....","........kGG_G_GGk...","........kGGGGGGGk...","........kHJHGHJHk..."]],
    small:[0,["........G.G_G...",".......kGGGGGk..",".......kHJHJHk.."]]}];
const AV_GLASSES=[
  {n:'FĂRĂ'},
  {n:'ROTUNZI',big:[5,["............ddd.....",".........dddjj.d....","...........djj.d....","............ddd....."]],
    small:[3,["...........dd...","........dddj.d..","..........dj.d..","...........dd..."]]},
  {n:'DE SOARE',big:[5,["...........kkkkk....",".........kkkXxxk....","...........kxxxk....","............kkk....."]],
    small:[3,["..........kkkk..","........kkkXxk..","..........kxxk..","...........kk..."]]}];
const AV_ORDER=['hat','hc','gl','tail','shirt','gold'],AV_DEF={hat:0,hc:0,gl:0,tail:0,shirt:7,gold:0};   // de bază: Meso
const AV_N={hat:AV_HATS.length,hc:AV_COLS.length,gl:AV_GLASSES.length,tail:AV_COLS.length,shirt:AV_COLS.length,gold:2};
// Ce vine de oriunde (și de la alți jucători): doar numere bune
function avFix(a){const o={};for(const k of AV_ORDER){const v=a&&a[k];o[k]=Number.isInteger(v)&&v>=0&&v<AV_N[k]?v:AV_DEF[k];}return o;}
let AV_RAW=null,AV_ME=null;
// Avatarul tău; aurul doar cu toate penele
function avMe(){
  let raw=null;try{raw=localStorage.getItem(AV_KEY);}catch(e){}
  if(raw!==AV_RAW||!AV_ME){AV_RAW=raw;let a=null;try{a=JSON.parse(raw);}catch(e){}AV_ME=avFix(a);}
  return AV_ME.gold&&!goldOK()?Object.assign({},AV_ME,{gold:0}):AV_ME;
}
function avSave(a){try{localStorage.setItem(AV_KEY,JSON.stringify(avFix(a)));}catch(e){}}
function avStep(k,d){const a=Object.assign({},avMe()),n=AV_N[k];a[k]=(a[k]+d+n)%n;avSave(a);}
// Culori: mai închis (f<0) sau mai deschis (f>0)
const avShade=(c,f)=>{const n=parseInt(c.slice(1),16),m=v=>Math.round(f<0?v*(1+f):v+(255-v)*f);
  return '#'+((1<<24)|(m(n>>16)<<16)|(m(n>>8&255)<<8)|m(n&255)).toString(16).slice(1);};
const avLum=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*0.3+(n>>8&255)*0.59+(n&255)*0.11)/255;};
// Coada: r-urile din stânga conturului primesc culoarea ei (creasta rămâne)
const avTail=rows=>rows.map(r=>{const k=r.indexOf('k');return k>0?r.slice(0,k).replace(/r/g,'t')+r.slice(k):r;});
// Tricoul fără scrisul de pe el (dungile albe și roșii)
const avLogo=rows=>rows.map(r=>{const b=r.indexOf('B');return b<0?r:r.slice(0,b)+r.slice(b).replace(/[Wr]/g,'B');});
const avPut=(rows,o)=>!o?rows:rows.map((r,y)=>{const v=o[1][y-o[0]];if(!v)return r;
  return [...r].map((c,x)=>v[x]==='_'?'.':v[x]&&v[x]!=='.'?v[x]:c).join('');});
const avPick=(pal,keys)=>Object.fromEntries([...keys].map(k=>[k,pal[k]]));
// Toate desenele unui avatar: mic, mare, foc, gheață, aviator (ținute minte)
function avSets(a){
  const av=avFix(a),key=AV_ORDER.map(k=>av[k]).join('.');let S=AV_CACHE.get(key);if(S)return S;
  const base=av.gold?TKG_PAL:TK_PAL,hat=AV_HATS[av.hat],gl=AV_GLASSES[av.gl],u=AV_COLS[av.hc],sh=AV_COLS[av.shirt];
  const ov={t:av.tail===AV_DEF.tail?base.r:AV_COLS[av.tail],u,U:avShade(u,-0.3),v:avShade(u,0.35),w:'#ffffff',
    G:'#ffd23f',H:'#c8901a',J:'#e0222c',d:'#7a4a2a',j:'#cfefff',x:'#1e1e28',X:'#9a9ab8'};
  const shirt=av.shirt===AV_DEF.shirt?{}:{B:sh,h:avLum(sh)>0.6?avShade(sh,-0.2):avShade(sh,0.25)};
  const mod=(rows,sz)=>avPut(avPut(avTail(avLogo(rows)),gl[sz]),hat[sz]);
  const LB=[LEG_A,LEG_B,LEG_C,LEG_J],LS=[SLEG_A,SLEG_B,SLEG_C,SLEG_J],P=(...o)=>Object.assign({},base,...o,ov);
  const head=gl.big?TK_TOP.slice(0,10):AV_HEAD;   // cu ochelarii tăi, aviatorul își scoate ochelarii de zbor
  S={gold:!!av.gold,
    big:turkeySet(mod(TK_TOP,'big'),LB,P(shirt)),
    small:turkeySet(mod(TKS_TOP,'small'),LS,P(shirt)),
    fire:turkeySet(mod(TKF_TOP,'big'),LB,P(avPick(TKF_PAL,'BDEOQ'))),
    ice:turkeySet(mod(TKI_TOP,'big'),LB,P(avPick(TKI_PAL,'BDESsIF'))),
    wind:avSet(Object.assign({},av.gold?AV_GPAL:AV_PAL,shirt,ov),mod(head.concat(AV_BODY),'big'))};
  if(AV_CACHE.size>=8)AV_CACHE.delete(AV_CACHE.keys().next().value);
  AV_CACHE.set(key,S);return S;
}
// Pagina AVATAR: un rând pentru fiecare lucru, cu < >
const avSide=()=>{const b=menuRects()[G.sel];return G.tap&&b&&G.ptX<b.x+b.w/2?-1:1;};   // clic: stânga înapoi
const avRow=(label,k,off)=>({label,avrow:k,off,lr:d=>avStep(k,d),act:()=>avStep(k,avSide())});
MENU.avatar=[avRow('PĂLĂRIE','hat'),avRow('CULOARE','hc',()=>!AV_HATS[avMe().hat].col),avRow('OCHELARI','gl'),
  avRow('COADA','tail'),avRow('TRICOU','shirt'),avRow('AUR','gold',()=>!goldOK()),{label:'ÎNAPOI',act:()=>menuBack()}];
function drawAvRow(b,it,on){
  const {x,y,w,h}=b,off=it.off&&it.off(),hl=on&&!off,a=avMe(),k=it.avrow,fg=off?'#4a4466':hl?'#ffffff':'#d8e4f0';
  if(hl)uiBox(x,y,w,h,'#e8323e','#ffffff','#ff6a72','#a01822');else uiBox(x,y,w,h);
  txt(it.label,x+5,y+4,fg,1,'l',hl?'#7a0a10':null);
  const vx=x+62,mid=vx+Math.round((w-66)/2);
  if(off){if(k==='gold'){const t='TOATE PENELE';tinyTxt(t,mid-Math.round(tinyW(t)/2),y+5,'#4a4466');}else txt('-',mid,y+4,fg,1,'c',null);return;}
  txt('<',vx,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);txt('>',x+w-9,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);
  if(k==='hat'||k==='gl')txt((k==='hat'?AV_HATS:AV_GLASSES)[a[k]].n,mid,y+4,fg,1,'c',null);
  else if(k==='gold')txt(a.gold?'DA':'NU',mid,y+4,fg,1,'c',null);
  else{ctx.fillStyle='rgba(255,255,255,0.7)';ctx.fillRect(mid-6,y+3,12,9);ctx.fillStyle=AV_COLS[a[k]];ctx.fillRect(mid-5,y+4,10,7);}   // pătrățelul culorii
}
// Curcanul de previzualizare: stă și respiră
const avPv=(big,suit)=>({x:0,y:0,w:big?12:10,h:big?20:13,big,fire:suit==='fire',ice:suit==='ice',wind:suit==='wind',face:1,anim:0,idle:0,airT:99,landT:99,landK:-1,lvy:0,alpha:1,inv:0,
  onGround:true,vx:0,vy:0,lean:0,pound:0,butt:0,glide:false,gT:0,dead:false});
const AV_BIG=avPv(true,'');
// Mare (mărit de sc ori), cu umbră
function drawAvBig(cx,fy,sc,A){
  const p=AV_BIG,old=ctx;p.idle=IDLE_WAIT+1+G.t%BREATH_T;p.x=REM_FX-p.w/2;p.y=REM_FY-p.h;
  REM_G.setTransform(1,0,0,1,0,0);REM_G.clearRect(0,0,REM_W,REM_H);
  ctx=REM_G;try{drawPlayer(0,p,{av:A});}finally{ctx=old;}
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.fillRect(cx-6*sc,fy-1,12*sc,2);ctx.fillRect(cx-4*sc,fy+1,8*sc,1);
  const sm=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(REM_CV,cx-REM_FX*sc,fy-REM_FY*sc,REM_W*sc,REM_H*sc);ctx.imageSmoothingEnabled=sm;
}
// Stânga: avatarul mare, la mijloc
function drawAvPage(L){drawAvBig(L.x+Math.round((L.w-AV_RW-12)/2),L.av+84,3,avSets(avMe()));}
