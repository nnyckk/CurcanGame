'use strict';
// ===== MULTIPLAYER: avatarul (cap, haine, pene, aur) =====
// Doar în multiplayer; în poveste rămâi Meso
const AV_KEY='curcan_avatar',AV_ROW=17,AV_RW=140,AV_TABY=19,AV_CACHE=new Map();
// Aceleași culori peste tot (pălărie, haină, gât, cap, aripă, coadă); cele noi la coadă, ca să nu se schimbe ce e salvat
const AV_COLS=['#e0222c','#ff8a1a','#ffd23f','#4cc04a','#3a86e8','#9a4ae0','#ff7ab8','#1e1e28','#f4f4f8','#f2e2bc','#a8acb8','#b0703e','#c0602a'];   // roșu, portocaliu, galben, verde, albastru, mov, roz, negru, alb, crem, gri, maro, roșcat
const AV_COL_ORD=[8,9,10,7,11,12,0,1,2,3,4,5,6],AV_COL_K=['hc','shirt','nc','head','wing','tail'];   // ordinea la < >: albe, închise, vii
const avFeath=c=>avLum(c)<0.15?'#3a3846':c;   // pene negre: nu cât conturul
// Desenele peste rânduri: [primul rând, rândurile] sau [[rând, coloană, pixeli]]; '.' rămâne, '_' șterge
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
    small:[0,["........G.G_G...",".......kGGGGGk..",".......kHJHJHk.."]]},
  {n:'JOBEN',col:1,   // al lui Conu' Gușălan
    big:[[0,10,'kkkkkk'],[1,10,'kvuuUk'],[2,10,'kvuuUk'],[3,9,'_kxxxxk_'],[4,7,'kUuuuuuuuuUk']],   // mai înalt: borul pe frunte
    small:[[0,9,'kkkk'],[1,9,'kvUk'],[2,8,'_kxxk_'],[3,6,'kUuuuuuuUk']]},
  {n:'DE PAIE',col:1,   // a lui Nenea Penel; culoarea: panglica
    big:[[0,10,'kkkkkk'],[1,10,'k4454k'],[2,10,'kuuuuk'],[3,7,'k4444444444k']],
    small:[[0,9,'k44k'],[1,9,'kuuk'],[2,6,'k44444444k']]},
  {n:'CU FLOARE',col:1,   // a Doamnei Glu-Glu
    big:[[0,10,'kkkkkk'],[1,10,'k2222k'],[2,10,'kuuuuk'],[3,7,'k2222222222k'],[0,9,'p'],[1,8,'PGP'],[2,9,'P'],[2,8,'T']],   // ca cea de paie
    small:[[0,9,'k22k'],[1,9,'kuuk'],[2,6,'k22222222k'],[0,8,'p'],[1,7,'PGP'],[2,8,'P']]}];
const AV_GLASSES=[
  {n:'FĂRĂ'},
  {n:'ROTUNZI',big:[5,["............ddd.....",".........dddjj.d....","...........djj.d....","............ddd....."]],
    small:[3,["...........dd...","........dddj.d..","..........dj.d..","...........dd..."]]},
  {n:'DE SOARE',big:[5,["...........kkkkk....",".........kkkXxxk....","...........kxxxk....","............kkk....."]],
    small:[3,["..........kkkk..","........kkkXxk..","..........kxxk..","...........kk..."]]},
  {n:'MONOCLU',big:[[5,13,'GGG'],[6,13,'G'],[6,15,'G'],[7,13,'G'],[7,15,'G'],[8,13,'GGG'],[9,13,'G'],[10,12,'G']],
    small:[[3,11,'GGG'],[4,11,'G'],[4,13,'G'],[5,11,'G'],[5,13,'G'],[6,11,'GGG'],[7,11,'G']]}];
const AV_FACES=[
  {n:'FĂRĂ'},
  {n:'MUSTAȚĂ',big:[[8,14,'MM6MMM'],[9,13,'MM'],[9,19,'M']],small:[[6,11,'MM6MM'],[7,11,'M'],[7,15,'M']]},   // a lui Nenea Țepoșel
  {n:'PAI',big:[[8,17,'5'],[9,18,'4'],[10,19,'4']],small:[[6,14,'5'],[7,15,'4']]}];
// Haina: corpul umbrit în trei nuanțe (B, 9 lumina, 0 umbra), ca la curcanii prinși
const AV_SHIRT_B=["..WrWk9999BBBB0kR...","...WknNnnn9BBBB0k...","....knnNnnBBBBB0k...","....kmnnNnBBBBB0k...",
  "....kNmnnnBBBB00k...",".....kNnnBBBB00k....","......k0BBB0000k....",".......kk0000kk....."];
const AV_SHIRT_S=["...WknNn9BBB0k..","....knnN9BBB0k..","....kNnnBBBB0k..",".....kNBBB00k...","......kk000kk..."];
const AV_TOPS=[
  {n:'TRICOU'},
  {n:'HAINĂ',big:[[13,12,'V'],[15,12,'V'],[17,12,'V']],small:[[9,10,'V'],[11,10,'V']]},   // cu nasturi
  {n:'CU DUNGI',stripe:{big:[14,16,18],small:[10,12]}}];
// Tricoul urcă până sus pe gât (fără nimic la gât, papion)
const AV_NECK_UP={big:[[10,7,'9999990'],[11,7,'9BBBBB0'],[12,6,'9BBBBBBB0']],small:[[7,7,'999990'],[8,7,'9BBBB0']]};
// La gât; neck: dungile negre ale fularului devin [0], cele albe [1]; de bază e fularul lui Meso
const AV_NECKS=[
  {n:'FĂRĂ',big:AV_NECK_UP.big,small:AV_NECK_UP.small},
  {n:'FULAR',col:1,neck:'7'},
  {n:'FULAR GROS',col:1,   // de lână: rulou umbrit (3 sus, 7, 8 jos), dungi de tricotat, capătul cu ciucuri
    big:[[10,6,'k33333333k'],[11,5,'k778778778k'],[12,6,'k88888888k'],[13,10,'k778k'],[14,10,'k778k'],[15,10,'k778k'],[16,11,'3.3']],
    small:[[7,6,'k333333k'],[8,5,'k7787787k'],[9,9,'k78k'],[10,9,'k78k'],[11,10,'33']]},
  {n:'PAPION',col:1,   // pe tricou; aripioarele umbrite (3 lumina, 8 umbra), nodul la mijloc, cu contur
    big:AV_NECK_UP.big.concat([[11,9,'k3kkk3k'],[12,9,'k77877k'],[13,9,'k8kkk8k']]),small:AV_NECK_UP.small.concat([[8,8,'3kkk3'],[9,8,'77877'],[10,8,'8kkk8']])}];
const AV_LISTS={hat:AV_HATS,gl:AV_GLASSES,face:AV_FACES,top:AV_TOPS,neck:AV_NECKS};
const AV_ORDER=['hat','hc','gl','face','top','shirt','neck','nc','head','wing','tail','gold'];
const AV_DEF={hat:0,hc:0,gl:0,face:0,top:0,shirt:7,neck:1,nc:7,head:8,wing:11,tail:0,gold:0};   // de bază: Meso
const AV_N={hat:AV_HATS.length,hc:AV_COLS.length,gl:AV_GLASSES.length,face:AV_FACES.length,top:AV_TOPS.length,shirt:AV_COLS.length,
  neck:AV_NECKS.length,nc:AV_COLS.length,head:AV_COLS.length,wing:AV_COLS.length,tail:AV_COLS.length,gold:2};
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
function avStep(k,d){const a=Object.assign({},avMe()),n=AV_N[k];
  if(AV_COL_K.includes(k)){const O=AV_COL_ORD;a[k]=O[(Math.max(0,O.indexOf(a[k]))+d+n)%n];}else a[k]=(a[k]+d+n)%n;avSave(a);}
// Culori: mai închis (f<0) sau mai deschis (f>0)
const avShade=(c,f)=>{const n=parseInt(c.slice(1),16),m=v=>Math.round(f<0?v*(1+f):v+(255-v)*f);
  return '#'+((1<<24)|(m(n>>16)<<16)|(m(n>>8&255)<<8)|m(n&255)).toString(16).slice(1);};
const avLum=c=>{const n=parseInt(c.slice(1),16);return ((n>>16)*0.3+(n>>8&255)*0.59+(n&255)*0.11)/255;};
const avBig=rows=>rows[0].length>=20;
// Coada: r-urile din stânga conturului primesc culoarea ei (creasta rămâne)
const avTail=rows=>rows.map(r=>{const k=r.indexOf('k');return k>0?r.slice(0,k).replace(/r/g,'t')+r.slice(k):r;});
// Capul: albul lui devine culoarea capului (C, umbra K); fularul de dedesubt rămâne
const avHead=rows=>{const a=avBig(rows)?3:2,b=avBig(rows)?9:6;
  return rows.map((r,y)=>y<a||y>b?r:r.slice(0,7)+r.slice(7).replace(/W/g,'C').replace(/g/g,'K'));};
// Fularul lui Meso (dungi negre și albe): negrul devine m[0], albul m[1] (dacă e)
const avNeck=(rows,m)=>{const a=avBig(rows)?10:7,x1=avBig(rows)?14:13;
  return rows.map((r,y)=>y<a||y>a+1?r:r.slice(0,7)+r.slice(7,x1).replace(/[kW]/g,ch=>ch==='k'?m[0]:m[1]||ch)+r.slice(x1));};
const avStripe=(rows,ys)=>rows.map((r,y)=>ys.includes(y)?r.replace(/[B90]/g,'1'):r);
// Costumul de foc/gheață fără scrisul de pe el (dungile albe și roșii)
const avLogo=rows=>rows.map(r=>{const b=r.indexOf('B');return b<0?r:r.slice(0,b)+r.slice(b).replace(/[Wr]/g,'B');});
const avPut=(rows,o)=>!o?rows:rows.map((r,y)=>{const v=o[1][y-o[0]];if(!v)return r;
  return [...r].map((c,x)=>v[x]==='_'?'.':v[x]&&v[x]!=='.'?v[x]:c).join('');});
const avDraw=(rows,ops)=>{if(!ops)return rows;const g=rows.map(r=>[...r]);
  for(const [y,x,s] of ops)for(let i=0;i<s.length;i++){const c=s[i];if(c!=='.'&&g[y]&&x+i<g[y].length)g[y][x+i]=c==='_'?'.':c;}
  return g.map(r=>r.join(''));};
const avDo=(rows,o)=>!o?rows:typeof o[0]==='number'?avPut(rows,o):avDraw(rows,o);
const avPick=(pal,keys)=>Object.fromEntries([...keys].map(k=>[k,pal[k]]));
// Toate desenele unui avatar: mic, mare, foc, gheață, aviator (ținute minte)
function avSets(a){
  const av=avFix(a),key=AV_ORDER.map(k=>av[k]).join('.');let S=AV_CACHE.get(key);if(S)return S;
  const base=av.gold?TKG_PAL:TK_PAL,hat=AV_HATS[av.hat],gl=AV_GLASSES[av.gl],fc=AV_FACES[av.face],tp=AV_TOPS[av.top],nk=AV_NECKS[av.neck];
  const u=AV_COLS[av.hc],nc=AV_COLS[av.nc],hd=avFeath(AV_COLS[av.head]),wg=avFeath(AV_COLS[av.wing]),dh=av.head===AV_DEF.head;
  const sh=av.shirt===AV_DEF.shirt?base.B:AV_COLS[av.shirt];
  const ov={t:av.tail===AV_DEF.tail?base.r:AV_COLS[av.tail],u,U:avShade(u,-0.3),v:avShade(u,0.35),w:'#ffffff',
    G:'#ffd23f',H:'#c8901a',J:'#e0222c',d:'#7a4a2a',j:'#cfefff',x:'#1e1e28',X:'#9a9ab8',C:dh?base.W:hd,K:dh?base.g:avShade(hd,-0.2),
    2:'#f4ecdc',4:'#f0d070',5:'#c8a040',P:'#ff6a8a',T:'#4aa04a',M:'#1a1414',6:'#3a3434',3:avShade(nc,0.4),7:av.nc===7&&av.neck===1?base.k:nc,8:avShade(nc,-0.35)};
  const wing=av.wing===AV_DEF.wing?{}:{n:wg,N:avShade(wg,-0.35),m:avShade(wg,0.3)};
  const shirt={B:sh,9:mixHex(sh,'#ffffff',0.3),0:mixHex(sh,'#000000',0.4),V:'#ffd23f',1:avLum(sh)>0.6?avShade(sh,-0.45):'#ffffff'};
  // body: doar la mic și mare (haina, gâtul); capul la toate
  const build=(rows,sz,body)=>{let r=rows;
    if(body){r=avDraw(r,tp[sz]);if(tp.stripe)r=avStripe(r,tp.stripe[sz]);}
    r=avTail(avHead(r));
    if(body){if(nk.neck)r=avNeck(r,nk.neck);r=avDo(r,nk[sz]);}
    return avDo(avDo(avDo(r,fc[sz]),gl[sz]),hat[sz]);};
  const LB=[LEG_A,LEG_B,LEG_C,LEG_J],LS=[SLEG_A,SLEG_B,SLEG_C,SLEG_J],P=(...o)=>Object.assign({},base,...o,ov,wing);
  const head=gl.big?TK_TOP.slice(0,10):AV_HEAD;   // cu ochelarii tăi, aviatorul își scoate ochelarii de zbor
  S={gold:!!av.gold,
    big:turkeySet(build(TK_TOP.slice(0,12).concat(AV_SHIRT_B),'big',true),LB,P(shirt)),
    small:turkeySet(build(TKS_TOP.slice(0,9).concat(AV_SHIRT_S),'small',true),LS,P(shirt)),
    fire:turkeySet(build(avLogo(TKF_TOP),'big'),LB,P(avPick(TKF_PAL,'BDEOQ'))),
    ice:turkeySet(build(avLogo(TKI_TOP),'big'),LB,P(avPick(TKI_PAL,'BDESsIF'))),
    wind:avSet(Object.assign({},av.gold?AV_GPAL:AV_PAL,shirt,ov,wing),build(head.concat(AV_BODY),'big'))};
  if(AV_CACHE.size>=8)AV_CACHE.delete(AV_CACHE.keys().next().value);
  AV_CACHE.set(key,S);return S;
}
// ---- Pagina AVATAR: taburi (CAP, HAINE, PENE), un rând pentru fiecare lucru, cu < > ----
const AV_TABS=['CAP','HAINE','PENE'],AVT={tab:0};
const avSide=()=>{const b=menuRects()[G.sel];return G.tap&&b&&G.ptX<b.x+b.w/2?-1:1;};   // clic: stânga înapoi
const avVis=it=>it.tab===AVT.tab&&(!it.vis||it.vis());
function avRow(label,k,tab,o={}){
  const it=Object.assign({label,avrow:k,tab},o);
  it.off=()=>!avVis(it)||!!(it.dis&&it.dis());it.lr=d=>avStep(k,d);it.act=()=>avStep(k,avSide());return it;}
function avTabClick(){const b=menuRects()[G.sel];AVT.tab=G.tap&&b?clamp(Math.floor((G.ptX-b.x)/(b.w/3)),0,2):(AVT.tab+1)%3;}
MENU.avatar=[
  {label:'',avtab:1,lr:d=>{AVT.tab=(AVT.tab+d+3)%3;},act:()=>avTabClick()},
  avRow('PĂLĂRIE','hat',0),avRow('CULOARE','hc',0,{sub:1,vis:()=>!!AV_HATS[avMe().hat].col}),avRow('OCHELARI','gl',0),avRow('FAȚA','face',0),
  avRow('HAINA','top',1),avRow('CULOARE','shirt',1,{sub:1}),avRow('LA GÂT','neck',1),avRow('CULOARE','nc',1,{sub:1,vis:()=>!!AV_NECKS[avMe().neck].col}),
  avRow('CAPUL','head',2),avRow('ARIPA','wing',2),avRow('COADA','tail',2),avRow('AUR','gold',2,{dis:()=>!goldOK()}),
  {label:'RESET',avbtn:1,act:()=>avSave(AV_DEF)},{label:'RANDOM',avbtn:2,act:()=>avRandom()},   // sub curcan
  {label:'ÎNAPOI',act:()=>menuBack()}];
// La întâmplare: tot, în afară de aur (rămâne cum l-ai ales)
function avRandom(){const a={};for(const k of AV_ORDER)a[k]=Math.floor(Math.random()*AV_N[k]);a.gold=avMe().gold;avSave(a);}
// Unde stă: taburile sus, rândurile tabului ales dedesubt; culoarea, puțin spre dreapta, sub lucrul ei
function avRect(L,it){
  if(it.avbtn){const bw=Math.floor((L.w-AV_RW-16)/2);return {it,x:L.x+(it.avbtn-1)*(bw+4),y:L.av+84,w:bw,h:15};}   // RESET, RANDOM
  const x=L.x+L.w-AV_RW;if(it.avtab)return {it,x,y:L.rows,w:AV_RW,h:14};
  if(!avVis(it))return {it,x:0,y:0,w:0,h:0,hidden:true};
  const i=MENU.avatar.filter(q=>q.avrow&&avVis(q)).indexOf(it),sub=it.sub?10:0;
  return {it,x:x+sub,y:L.rows+AV_TABY+i*AV_ROW,w:AV_RW-sub,h:15};
}
function drawAvTabs(b,on,hov){
  const tw=Math.floor((b.w-4)/3),ht=hov?clamp(Math.floor((G.ptX-b.x)/(b.w/3)),0,2):-1;
  AV_TABS.forEach((s,i)=>{const x=b.x+i*(tw+2),act=i===AVT.tab;
    if(act&&on&&!hov)uiBox(x,b.y,tw,b.h,'#e8323e','#ffffff','#ff6a72','#a01822');   // din tastatură
    else if(act)uiBox(x,b.y,tw,b.h,'#3c3462','#ffffff','#4e4680','#241e40');
    else uiBox(x,b.y,tw,b.h);
    txt(s,x+tw/2,b.y+4,act||i===ht?'#ffffff':'#8a84a8',1,'c',null);});
}
function drawAvBtn(b,it,on){
  if(on)uiBox(b.x,b.y,b.w,b.h,'#e8323e','#ffffff','#ff6a72','#a01822');else uiBox(b.x,b.y,b.w,b.h);
  txt(it.label,b.x+b.w/2,b.y+4,on?'#ffffff':'#d8e4f0',1,'c',on?'#7a0a10':null);
}
function drawAvRow(b,it,on){
  const {x,y,w,h}=b,off=it.off&&it.off(),hl=on&&!off,a=avMe(),k=it.avrow,fg=off?'#4a4466':hl?'#ffffff':'#d8e4f0';
  if(it.sub){ctx.fillStyle='#4a4466';ctx.fillRect(x-6,y-2,1,9);ctx.fillRect(x-6,y+7,5,1);}   // legat de rândul de deasupra
  if(hl)uiBox(x,y,w,h,'#e8323e','#ffffff','#ff6a72','#a01822');else uiBox(x,y,w,h);
  txt(it.label,x+5,y+4,fg,1,'l',hl?'#7a0a10':null);
  const vx=x+62,mid=vx+Math.round((w-66)/2);
  if(off){if(k==='gold'){const t='TOATE PENELE';tinyTxt(t,mid-Math.round(tinyW(t)/2),y+5,'#4a4466');}else txt('-',mid,y+4,fg,1,'c',null);return;}
  txt('<',vx,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);txt('>',x+w-9,y+4,hl?'#ffffff':'#8a84a8',1,'l',null);
  if(AV_LISTS[k])txt(AV_LISTS[k][a[k]].n,mid,y+4,fg,1,'c',null);
  else if(k==='gold')txt(a.gold?'DA':'NU',mid,y+4,fg,1,'c',null);
  else{ctx.fillStyle='rgba(255,255,255,0.7)';ctx.fillRect(mid-6,y+3,12,9);ctx.fillStyle=k==='wing'&&a[k]===AV_DEF.wing?TK_PAL.n:AV_COLS[a[k]];ctx.fillRect(mid-5,y+4,10,7);}   // pătrățelul culorii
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
function drawAvPage(L){drawAvBig(L.x+Math.round((L.w-AV_RW-12)/2),L.av+76,3,avSets(avMe()));}
