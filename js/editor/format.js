'use strict';
// ===== EDITORUL: formatul nivelului (în joc și în editor.html) =====
const ED_SKY=14;   // rândurile de deasupra (= SKY_ROWS din joc), în L.sky: sky[0] = rândul -14
// L.grid are ED_ROWS+ED_DEEP rânduri: ultimele 5 sunt sub nivel, doar decor (doar teren)
const ED_DEEP=5;
const ED_ROWS=14,ED_MIN_W=25,ED_MAX_W=2000,ED_CAVE_MIN=25,ED_CAVE_MAX=300,ED_GOLDS=3;
// Biomul, zi sau noapte → tema jocului
const ED_BIOMES={ferma:{name:'Fermă',day:0,night:3},iarna:{name:'Iarnă',day:1,night:5},desert:{name:'Deșert',day:7,night:2}};
const edTheme=L=>{const b=ED_BIOMES[L.biome]||ED_BIOMES.ferma;return L.night?b.night:b.day;};
const edSong=t=>t===3?'night':t===1||t===5?'winter':undefined;
// Terenul și blocurile care se pot desena
const ED_TILES='DZWYXI^=BMHARQv<>';   // v < > = țepii întorși (tavan, pereți)
const ED_SPIKES={up:'^',down:'v',left:'<',right:'>'},ED_SPIKE_NAMES={up:'În sus',down:'În jos',left:'Spre stânga',right:'Spre dreapta'};   // H, A, R = bloc cu putere: normală, gheață, foc
// Mini-jocurile din cafenea (blocks, mouse, hotcold: vin pe rând)
const ED_CAFE_GAMES=['slot','cups','blocks','mouse','hotcold','random'];   // random: Moș alege unul, la fiecare joc
const ED_MOBS=['boy','man','bomb','mole','racc'];   // mole: cârtița miner, doar în peșteră; racc: ratonul (doar se plimbă)
const ED_GOLD_KINDS=['open','brick','hidden'];
// Ce iese din blocul cu putere obișnuit: când curcanul e mic / mare (auto = foc sau gheață, după biom)
const ED_BOX_SMALL=['grain','berry','ice','wind','coin'],ED_BOX_BIG=['auto',...ED_BOX_SMALL];
// [x, y, mic, mare], doar pe blocurile H
function edBoxes(a,g,w){const o=[],seen=new Set();for(const b of a||[])if(Array.isArray(b)&&Number.isInteger(b[0])&&Number.isInteger(b[1])&&b[0]>=0&&b[0]<w&&b[1]>=-ED_SKY&&b[1]<ED_ROWS&&g[b[1]]&&g[b[1]][b[0]]==='H'&&!seen.has(b[0]+','+b[1])){seen.add(b[0]+','+b[1]);
    const s=ED_BOX_SMALL.includes(b[2])?b[2]:'grain',k=ED_BOX_BIG.includes(b[3])?b[3]:'auto';if(s!=='grain'||k!=='auto')o.push([b[0],b[1],s,k]);}
  return o;}
// Viteza platformei care se mișcă: 1–5, în pătrate pe secundă
const ED_SPEEDS=[1,2,3,4,6],ED_SPEED_NAMES=['Foarte încet','Încet','Normal','Repede','Foarte repede'];
// Curentul de aer: încotro bate și cât de tare (px/cadru): în sus = cât de repede urci, altfel = cât împinge
const ED_WIND_DIRS=['up','down','left','right'],ED_WIND_UP=[0.8,1.2,1.6,2.0,2.5],ED_WIND_PUSH=[0.6,0.9,1.2,1.6,2.0],ED_WIND_MAX=20;
// Pânza goală: doar solul
function edNewLevel(w=60){
  const L={v:1,name:'NIVEL NOU',biome:'ferma',night:false,w,grid:[],coins:[],ents:[],cps:[],start:2,
    golds:[],cage:null,plats:[],winds:[],boxes:[],slick:[],goal:null,cave:null,cafe:null,door:null};
  for(let y=0;y<ED_ROWS+ED_DEEP;y++)L.grid.push((y>=12?'D':'.').repeat(w));
  L.sky=Array.from({length:ED_SKY},()=>'.'.repeat(w));
  return edSkyFix(L);
}
// Rândul de sub nivel, din rândul 13: doar pământul și fundalul continuă
const edDeepRow=r=>[...r].map(c=>'DZWYX'.includes(c)?c:'.').join('');
// L.grid[-1] … L.grid[-14] citesc și scriu în L.sky (după JSON.parse trebuie puse din nou)
function edSkyFix(L){
  if(!L||!Array.isArray(L.grid)||!Array.isArray(L.sky))return L;
  for(let k=1;k<=ED_SKY;k++)Object.defineProperty(L.grid,-k,{get(){return L.sky[ED_SKY-k];},set(v){L.sky[ED_SKY-k]=v;},configurable:true,enumerable:false});
  if(L.cave)edSkyFix(L.cave);   // și peștera are rânduri sus
  return L;
}
// Camera peșterii, nouă: doar pereții (îi face jocul)
// Forma de pornire a camerei: tavan, podea, pereți, puțul în care cazi (2) și cel de ieșire (w-4), cu treaptă
// (ca peșterile din joc; apoi o desenezi cum vrei)
function edCaveBase(w,ceil){
  ceil=ceil||4;const g=[];
  for(let y=0;y<ED_ROWS;y++){let r='';for(let x=0;x<w;x++)r+=y<ceil||y>=12||x===0||x===w-1?'D':'.';g.push(r);}
  const set=(x,y,c)=>{if(x>0&&x<w-1)g[y]=g[y].slice(0,x)+c+g[y].slice(x+1);};
  for(const s of [2,w-4]){for(let y=ceil;y<6;y++)for(let i=-1;i<3;i++)set(s+i,y,'D');for(let y=0;y<6;y++){set(s,y,'Y');set(s+1,y,'Y');}}
  for(const [x,y] of [[w-4,10],[w-3,10],[w-4,11],[w-3,11],[w-5,11]])set(x,y,'D');
  return g;
}
// Sus, peste peșteră: piatră (o sapi cum vrei)
const edCaveSky=w=>Array.from({length:ED_SKY},()=>'D'.repeat(w));
function edNewCave(x,x2){const w=30;return edSkyFix({v:2,x,x2,w,in:2,out:w-4,grid:edCaveBase(w),sky:edCaveSky(w),coins:[],ents:[],golds:[],gems:[],bats:[],fall:[],pools:[],plats:[],winds:[],boxes:[],cps:[]});}
// Stratul de gheață (iarna, pe drum): [x, y] = blocul de sub el, cu fața de sus liberă
const ED_SLICK_ON='DXBMHARQ=';
const edSlickOn=(L,x,y)=>ED_SLICK_ON.includes(L.grid[y][x])||(L.golds||[]).some(g=>g.kind==='brick'&&g.x===x&&g.y===y);   // și cărămida cu pană
const edSlickOk=(L,x,y)=>Number.isInteger(x)&&x>=0&&x<L.w&&Number.isInteger(y)&&y>=-ED_SKY&&y<ED_ROWS&&edSlickOn(L,x,y)&&(y===-ED_SKY||!ED_SOLID.includes(L.grid[y-1][x]));
// Rândurile grilei, curățate
function edRows(src,w,def,n=ED_ROWS){const out=[];
  for(let y=0;y<n;y++){const r=String(src&&src[y]||'');let s='';
    for(let x=0;x<w;x++){const c=r[x];s+=c&&ED_TILES.includes(c)?c:(r.length?'.':def(y));}
    out.push(s);}
  return out;}
// Checkpointul: coloana sau [coloana, rândul podelei]
const cpX=c=>Array.isArray(c)?c[0]:c,cpR=c=>Array.isArray(c)?c[1]:12,cpSort=(a,b)=>cpX(a)-cpX(b);
// Pe drum: podeaua de sub click (pământ, bloc, scândură, deal)
const CP_FLOOR='DGBPMHARQXIZWNF=';
function cpFloor(L,x,y){const g=L.grid,F=c=>CP_FLOOR.includes(c);   // doar chiar sub mouse: altfel e în aer
  if(y<-ED_SKY||y>=ED_ROWS)return null;
  if(F(g[y][x]))return y>-ED_SKY&&!F(g[y-1][x])?y:null;
  return y+1<ED_ROWS&&F(g[y+1][x])?y+1:null;}
// De ce nu se poate pune steagul aici ('' = se poate)
function cpWhy(L,x,r,y){
  if((L.plats||[]).some(p=>{const b=edPlatBox(p);return x>=b.x0&&x<=b.x1&&((y!=null&&y>=b.y0&&y<=b.y1)||(r!=null&&b.y0<=r-1&&b.y1>=r-3));}))return 'Steagul nu se pune pe platforme care se mișcă sau cad.';
  if(r==null)return 'Steagul are nevoie de podea chiar sub el.';
  if((L.cps||[]).some(c=>cpX(c)===x&&Math.abs(cpR(c)-r)<3))return 'Aici e deja un steag.';   // pe aceeași coloană: doar unul sub altul
  for(let y=Math.max(-ED_SKY,r-3);y<r;y++)if('DGBPMHARQXIZWNF=^v<>SEK'.includes(L.grid[y][x]))return 'Steagul nu încape: deasupra podelei trebuie 3 pătrățele libere.';
  return '';}
const edInt=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
function edObjs(src,w,o,top=0){   // bănuți, inamici, pene, într-o zonă lată de w (top: -ED_SKY pe drum)
  const inX=x=>Number.isInteger(x)&&x>=0&&x<w,inY=y=>Number.isInteger(y)&&y>=top&&y<ED_ROWS,seen=new Set();
  o.coins=[];for(const c of (src&&src.coins)||[])if(Array.isArray(c)&&inX(c[0])&&inY(c[1])&&!seen.has(c+'')){seen.add(c+'');o.coins.push([c[0],c[1]]);}
  o.ents=[];for(const e of (src&&src.ents)||[])if(e&&ED_MOBS.includes(e.t)&&inX(e.x)&&inY(e.y))o.ents.push({t:e.t,x:e.x,y:e.y});
  o.golds=[];for(const g of (src&&src.golds)||[])if(g&&ED_GOLD_KINDS.includes(g.kind)&&inX(g.x)&&inY(g.y))o.golds.push({x:g.x,y:g.y,kind:g.kind});
}
// Repară un nivel venit din altă parte
// Platformele (pe drum sau în peșteră)
function edPlats(a,inX,top=0){const o=[];for(const p of a||[])if(p&&(p.kind==='move'||p.kind==='fall')&&inX(p.x)&&Number.isInteger(p.y)&&p.y>=top&&p.y<ED_ROWS)
    o.push(Object.assign(p.kind==='move'?{kind:'move',x:p.x,y:p.y,w:edInt(p.w,1,ED_MAX_W,3),ax:p.ax==='y'?'y':'x',range:edInt(p.range,1,ED_MAX_W,p.ax==='y'?4:6),speed:edInt(p.speed,1,5,3)}:{kind:'fall',x:p.x,y:p.y,w:edInt(p.w,1,ED_MAX_W,1)},p.ice===true?{ice:true}:{}));   // ice: gheață pe ea
  return o;}
// Curenții de aer: dreptunghiuri în zonă (top: -ED_SKY pe drum)
function edWinds(a,zw,top=0){const o=[];for(const c of a||[]){if(!c||!ED_WIND_DIRS.includes(c.dir)||!Number.isInteger(c.x)||!Number.isInteger(c.y)||c.x<0||c.x>=zw||c.y<top||c.y>=ED_ROWS)continue;
    o.push({x:c.x,y:c.y,w:edInt(c.w,1,zw-c.x,2),h:edInt(c.h,1,ED_ROWS-c.y,4),dir:c.dir,speed:edInt(c.speed,1,5,3)});if(o.length>=ED_WIND_MAX)break;}
  return o;}
function edNorm(L){
  L=L||{};
  const w=edInt(L.w,ED_MIN_W,ED_MAX_W,60),inX=x=>Number.isInteger(x)&&x>=0&&x<w;
  const o={v:1,name:String(L.name||'NIVEL NOU').slice(0,24),biome:ED_BIOMES[L.biome]?L.biome:'ferma',night:!!L.night,w};
  if(L.look==='cave'||L.look==='lake')o.look=L.look;   // fereastra din multiplayer: peșteră sau lac
  const deepIn=Array.isArray(L.grid)&&L.grid.length>ED_ROWS;
  o.grid=edRows(L.grid,w,y=>y>=12?'D':'.',ED_ROWS+ED_DEEP);
  if(!deepIn)for(let y=ED_ROWS;y<ED_ROWS+ED_DEEP;y++)o.grid[y]=edDeepRow(o.grid[ED_ROWS-1]);   // nivel vechi: pământul continuă în jos
  o.sky=edRows(L.sky,w,()=>'.',ED_SKY);edSkyFix(o);
  edObjs(L,w,o,-ED_SKY);
  {const seen=new Set();o.cps=(L.cps||[]).filter(c=>inX(cpX(c))).map(c=>{const r=Array.isArray(c)?edInt(c[1],1-ED_SKY,13,12):12;return r===12?cpX(c):[cpX(c),r];}).filter(c=>{const k=cpX(c)+','+cpR(c);return !seen.has(k)&&seen.add(k);}).sort(cpSort);}
  o.boxes=edBoxes(L.boxes,o.grid,w);
  {const seen=new Set();o.slick=o.biome==='iarna'?(L.slick||[]).filter(s=>Array.isArray(s)&&edSlickOk(o,s[0],s[1])&&!seen.has(s[0]+','+s[1])&&seen.add(s[0]+','+s[1])).map(s=>[s[0],s[1]]):[];}
  o.start=inX(L.start)?L.start:2;
  o.cage=L.cage&&inX(L.cage.x)?{x:L.cage.x,y:edInt(L.cage.y,1-ED_SKY,13,12),capt:edInt(L.cage.capt,0,4,0)}:null;
  o.plats=edPlats(L.plats,inX,-ED_SKY);o.winds=edWinds(L.winds,w,-ED_SKY);if(o.biome!=='iarna')o.plats.forEach(p=>delete p.ice);
  o.goal=L.goal&&(L.goal.type==='sign'||L.goal.type==='restaurant')&&inX(L.goal.x)?{type:L.goal.type,x:L.goal.x}:null;
  o.door=L.door&&inX(L.door.x)?{x:L.door.x,y:edInt(L.door.y,2-ED_SKY,13,12)}:null;   // ușa secretă: y = rândul podelei
  o.cafe=L.cafe&&inX(L.cafe.x)?{x:L.cafe.x,y:edInt(L.cafe.y,6-ED_SKY,13,12),game:ED_CAFE_GAMES.includes(L.cafe.game)?L.cafe.game:'slot'}:null;
  const c=L.cave;o.cave=null;o.cstart=null;
  if(c&&inX(c.x)&&inX(c.x2)){
    const cw=edInt(c.w,ED_CAVE_MIN,ED_CAVE_MAX,30),cx=x=>Number.isInteger(x)&&x>=0&&x<cw,rng=r=>Array.isArray(r)&&cx(r[0])&&cx(r[1])&&r[0]<=r[1]?[r[0],r[1]]:null;
    const cv={v:2,x:c.x,x2:c.x2,w:cw,in:edInt(c.in,1,cw-3,2),out:edInt(c.out,1,cw-3,cw-4),inH:edInt(c.inH,1,6,6),outH:edInt(c.outH,1,6,6)};   // inH/outH: cât de înalt e puțul
    if(c.v===2)cv.grid=edRows(c.grid,cw,()=>'.');
    else{   // peștera de dinainte: forma de pornire, cu ce desenaseși peste ea
      cv.grid=edCaveBase(cw,edInt(c.ceil,4,7,4));const old=edRows(c.grid,cw,()=>'.');
      cv.grid=cv.grid.map((r,y)=>[...r].map((ch,x)=>old[y][x]!=='.'?old[y][x]:(c.pit&&y>=12&&x>=c.pit[0]&&x<=c.pit[1]?'.':ch)).join(''));}
    cv.sky=Array.isArray(c.sky)?edRows(c.sky,cw,()=>'D',ED_SKY):edCaveSky(cw);edSkyFix(cv);   // rândurile de sus
    cv.boxes=edBoxes(c.boxes,cv.grid,cw);
    edObjs(c,cw,cv,-ED_SKY);
    // Decorul: pe tavanul sau podeaua aleasă (y); cristalele cu mărime și culoare
    const topHang=x=>{let y=0;while(y<12&&cv.grid[y][x]==='D')y++;return y;},topFloor=x=>{let y=topHang(x);while(y<12&&!'DX'.includes(cv.grid[y][x]))y++;return y;};
    const ry=y=>Number.isInteger(y)&&y>=-ED_SKY&&y<ED_ROWS,o2=v=>Number.isInteger(v)&&v>=0&&v<=2,sc=(b,s,k)=>o2(s)&&o2(k)?b.concat([s,k]):b;
    const uq=a=>[...new Map(a.map(v=>[JSON.stringify(v),v])).values()],hang=a=>uq((a||[]).map(b=>cx(b)?[b,topHang(b)]:Array.isArray(b)&&cx(b[0])&&ry(b[1])?[b[0],b[1]]:null).filter(Boolean));
    cv.gems=(c.gems||[]).map(g=>cx(g)?g:!Array.isArray(g)?null:(g[0]==='L'||g[0]==='R')&&ry(g[1])&&g[1]<12?sc([g[0],g[1]],g[2],g[3])
      :g[0]==='C'&&cx(g[1])?sc(['C',g[1],ry(g[2])?g[2]:topHang(g[1])],g[3],g[4]):g[0]==='F'&&cx(g[1])&&ry(g[2])?sc(['F',g[1],g[2]],g[3],g[4]):null).filter(g=>g!==null);
    cv.bats=hang(c.bats);cv.fall=hang(c.fall);cv.plats=edPlats(c.plats,cx,-ED_SKY);cv.plats.forEach(p=>delete p.ice);cv.winds=edWinds(c.winds,cw,-ED_SKY);cv.cps=[...new Set((c.cps||[]).filter(x=>cx(x)&&x>0&&x<cw-1))].sort((a,b)=>a-b);
    cv.door=!o.door&&c.door&&cx(c.door.x)?{x:c.door.x,y:edInt(c.door.y,2-ED_SKY,13,12)}:null;   // ușa din peșteră (doar una pe nivel)
    cv.cage=!o.cage&&c.cage&&cx(c.cage.x)?{x:c.cage.x,y:edInt(c.cage.y,1-ED_SKY,13,12),capt:edInt(c.cage.capt,0,4,0)}:null;   // colivia din peșteră (doar una pe nivel)
    cv.pools=(c.v===2?(c.pools||[]):(c.pool?[c.pool]:[])).map(r=>{const v=rng(r);return v?[v[0],v[1],ry(r[2])?r[2]:topFloor(v[0])]:null;}).filter(Boolean).slice(0,30);
    o.cave=cv;o.cstart=Number.isInteger(L.cstart)&&L.cstart>0&&L.cstart<cw-1?L.cstart:null;   // startul din peșteră
  }
  // Cel mult 3 pene, cu tot cu peștera
  if(o.golds.length>ED_GOLDS)o.golds.length=ED_GOLDS;
  if(o.cave&&o.golds.length+o.cave.golds.length>ED_GOLDS)o.cave.golds.length=ED_GOLDS-o.golds.length;
  return o;
}
// Harta jocului din nivelul desenat: întâi drumul, apoi camera peșterii, apoi camera cafenelei
// (iarba o pune m.done; customBuild se cheamă doar în joc)
// Colivia: pământ drept sub ea și loc liber în stânga, unde sare curcanul eliberat
const ED_CAGE_GROUND='DBMHARQXI=';
const edCageBox=(x,y)=>({x0:x-2,x1:x+1,y0:y-3,y1:y-1});
function edCageWhy(L,x,y){
  if(x<2||x>L.w-2||y<(L.sky?4-ED_SKY:4))return 'Colivia nu încape aici.';
  const b=edCageBox(x,y),inB=(px,py)=>px>=b.x0&&px<=b.x1&&py>=b.y0&&py<=b.y1,cols=(a,w)=>a<=b.x1&&a+w-1>=b.x0;
  for(let i=b.x0;i<=x;i++)if(!ED_CAGE_GROUND.includes(L.grid[y][i]))return 'Sub colivie și în stânga ei, unde aterizează curcanul, trebuie pământ drept.';
  for(let r=b.y0;r<=b.y1;r++)for(let i=b.x0;i<=b.x1;i++)if((ED_CAGE_GROUND+'^v<>').includes(L.grid[r][i]))return 'Colivia are nevoie de loc liber: curcanul sare afară prin stânga.';
  const busy=L.coins.some(c=>inB(c[0],c[1]))||L.ents.some(m=>inB(m.x,m.y)||inB(m.x,m.y-1))||L.golds.some(g=>inB(g.x,g.y))
    ||L.plats.some(p=>{const mv=p.kind==='move',mx=mv&&p.ax==='x'?p.range:0,my=mv&&p.ax==='y'?p.range:0;return cols(p.x,p.w+mx)&&p.y<=b.y1&&p.y+my>=b.y0;})
    ||(L.cps||[]).some(c=>cols(cpX(c),1))||cols(L.start,1)||(Number.isInteger(L.in)&&((b.y0<(L.inH||6)&&cols(L.in,2))||(b.y0<(L.outH||6)&&cols(L.out,2))))||(L.cave&&['in','out'].some(k=>{const r=edHoleBox(L,k);return r.x0<=b.x1&&r.x1>=b.x0&&r.y0<=y&&r.y1>=b.y0;}))
    ||(L.goal&&cols(L.goal.x,L.goal.type==='sign'?5:12))||(L.cafe&&cols(L.cafe.x,6));
  return busy?'Lângă colivie trebuie să fie liber: fără bănuți, inamici, platforme sau alte obiecte.':'';
}
// Platforma: tot drumul ei, fără teren, blocuri sau obiecte în cale
const ED_SOLID='DBMHARQXI=^v<>';
function edPlatBox(p){const mv=p.kind==='move';return {x0:p.x,x1:p.x+p.w-1+(mv&&p.ax==='x'?p.range:0),y0:p.y,y1:p.y+(mv&&p.ax==='y'?p.range:0)};}
function edPlatWhy(L,p){
  const b=edPlatBox(p);
  if(b.x0<0||b.x1>=L.w||b.y0<(L.sky?-ED_SKY:0)||b.y1>=ED_ROWS)return 'Platforma iese din nivel.';
  const inB=(x,y)=>x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1,hit=r=>r.x0<=b.x1&&r.x1>=b.x0&&r.y0<=b.y1&&r.y1>=b.y0;
  for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)if(ED_SOLID.includes(L.grid[y][x]))return 'Platforma nu intră în pământ sau în blocuri: pe drumul ei e ceva în cale.';
  if(L.ents.some(m=>inB(m.x,m.y)||inB(m.x,m.y-1))||L.golds.some(g=>inB(g.x,g.y)))return 'Pe drumul platformei e un inamic sau o pană.';
  if(L.plats.some(q=>q!==p&&hit(edPlatBox(q))))return 'Drumul platformei se lovește de altă platformă.';
  if(L.cage&&hit(edCageBox(L.cage.x,L.cage.y)))return 'Platforma trece prin locul coliviei.';
  if(L.cave&&(hit(edHoleBox(L,'in'))||hit(edHoleBox(L,'out'))))return 'Platforma blochează intrarea sau ieșirea peșterii.';
  let sr=12;if(Number.isInteger(L.start))while(sr>(L.sky?-ED_SKY:0)&&'DBMHXI^'.includes(L.grid[sr-1][L.start]))sr--;
  const g=L.goal,sg=g&&g.type==='sign';
  if(Number.isInteger(L.in)&&(hit({x0:L.in,x1:L.in+1,y0:0,y1:(L.inH||6)-1})||hit({x0:L.out,x1:L.out+1,y0:0,y1:(L.outH||6)-1})))return 'Platforma blochează puțul peșterii.';
  if(hit({x0:L.start,x1:L.start,y0:sr-1,y1:sr})||(L.cps||[]).some(c=>hit({x0:cpX(c),x1:cpX(c),y0:cpR(c)-3,y1:cpR(c)+1}))
    ||(g&&hit({x0:g.x,x1:g.x+(sg?4:11),y0:sg?2:7,y1:13}))||(L.cafe&&hit({x0:L.cafe.x,x1:L.cafe.x+5,y0:(L.cafe.y??12)-6,y1:(L.cafe.y??12)+1})))return 'Platforma trece prin start, checkpoint, final sau cafenea.';
  return '';
}
// Găurile peșterii: intrarea (o spargi; ieșind pe ea sari spre stânga) și ieșirea (sari afară spre dreapta)
function edHoleBox(L,k){const c=L.cave,x=k==='in'?c.x:c.x2;return k==='in'?{x0:Math.max(0,x-2),x1:x+1,y0:8,y1:13}:{x0:x,x1:Math.min(L.w-1,x+3),y0:8,y1:13};}
function edHoleWhy(L,k){
  if(!L.cave)return '';
  const b=edHoleBox(L,k),inB=(x,y)=>x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1,hit=r=>r.x0<=b.x1&&r.x1>=b.x0&&r.y0<=b.y1&&r.y1>=b.y0;
  const n=k==='in'?'Intrarea în peșteră':'Ieșirea din peșteră';
  for(let y=b.y0;y<12;y++)for(let x=b.x0;x<=b.x1;x++)if(ED_SOLID.includes(L.grid[y][x]))return n+' e blocată: deasupra ei trebuie loc liber.';
  if(L.ents.some(m=>inB(m.x,m.y)||inB(m.x,m.y-1))||L.golds.some(g=>inB(g.x,g.y))||L.plats.some(p=>hit(edPlatBox(p)))||(L.cage&&hit(edCageBox(L.cage.x,L.cage.y))))
    return n+' e blocată de un obiect, o platformă sau colivie.';
  return '';
}
// Ce s-a stricat: colivia și fiecare platformă (true = stricat)
// Cafeneaua: pe orice pământ (y = rândul pământului de sub ea); 6 coloane, 6 rânduri deasupra
function edCafeRow(L,x,y){if(x<0||x+5>=L.w)return null;let r=Math.max(-ED_SKY,y);while(r<ED_ROWS&&!ED_CAGE_GROUND.includes(L.grid[r][x+3]))r++;return r<ED_ROWS?r:null;}
function edCafeWhy(L,x,gy){
  if(gy==null||x<0||x+5>=L.w||gy-6<-ED_SKY)return 'Cafeneaua nu încape aici.';
  for(let i=0;i<6;i++)if(!ED_CAGE_GROUND.includes(L.grid[gy][x+i]))return 'Sub cafenea trebuie pământ drept, pe toată lățimea ei.';
  for(let r=gy-6;r<gy;r++)for(let i=0;i<6;i++)if(ED_SOLID.includes(L.grid[r][x+i]))return 'Cafeneaua are nevoie de loc liber deasupra pământului.';
  return '';
}
// Ușa secretă: podea sub ea și 2 pătrățele libere deasupra
function edDoorWhy(L,x,y){
  if(y==null||x<0||x>=L.w||y-2<(L.sky?-ED_SKY:0))return 'Ușa nu încape aici.';
  if(!ED_CAGE_GROUND.includes(L.grid[y][x]))return 'Ușa are nevoie de podea chiar sub ea.';
  for(let r=y-2;r<y;r++)if(ED_SOLID.includes(L.grid[r][x]))return 'Ușa are nevoie de 2 pătrățele libere deasupra podelei.';
  return '';
}
const edZoneBad=L=>[!!(L.cage&&edCageWhy(L,L.cage.x,L.cage.y)),...L.plats.map(p=>!!edPlatWhy(L,p)),!!edHoleWhy(L,'in'),!!edHoleWhy(L,'out')];
function customBuild(L){
  const cv=L.cave,ca=L.w+(cv?cv.w:0),m=newMap(ca+(L.cafe?CAFE_W:0));
  const put=(rows,ox)=>rows.forEach((r,y)=>{for(let x=0;x<r.length;x++)if(r[x]!=='.')m.grid[y][ox+x]=r[x];});
  const objs=(o,ox)=>{for(const [x,y] of o.coins)m.c(ox+x,y);for(const e of o.ents)m.e(e.t,ox+e.x,e.y);for(const g of o.golds)m.pana(ox+g.x,g.y,g.kind);};
  for(let y=ED_ROWS;y<ED_ROWS+ED_DEEP;y++)m.grid[y]=new Array(m.w).fill('.');   // rândurile de dedesubt (doar decor)
  put(L.grid,0);
  for(let y=ED_ROWS;y<ED_ROWS+ED_DEEP;y++)for(let x=0;x<L.w;x++)if(m.grid[y][x]==='.'&&m.grid[y-1][x]!=='.')m.grid[y][x]='D';   // sub nivel: gol doar sub o groapă
  for(let x=0;x<L.w;x++)if('.I'.includes(L.grid[12][x])&&L.grid[13][x]==='.')for(let y=ED_ROWS;y<ED_ROWS+ED_DEEP;y++)m.grid[y][x]='.';   // sub apă: malurile merg până jos
  if(cv){const cr=edDeepRow(cv.grid[ED_ROWS-1]);for(let y=ED_ROWS;y<ED_ROWS+ED_DEEP;y++)for(let x=0;x<cr.length;x++){const c=y>ED_ROWS?'D':cr[x];if(c!=='.')m.grid[y][L.w+x]=c;}}   // sub peșteră: pământ; gropile au fund
  if(L.sky)L.sky.forEach((r,i)=>{for(let x=0;x<r.length;x++)if(r[x]!=='.')m.grid[i-ED_SKY][x]=r[x];});   // rândurile de sus
  m.tall=true;   // nivelurile din editor: camera urcă oricând curcanul trece de marginea de sus
  // Perioada: dus-întors cu viteza aleasă
  const plats=(a,ox)=>{for(const p of a||[]){if(p.kind==='move')m.mv(ox+p.x,p.y,p.w,p.ax,p.range,Math.max(40,Math.round(2*p.range*60/ED_SPEEDS[(p.speed||3)-1])));else m.fall(ox+p.x,p.y,p.w);if(p.ice)m.plats[m.plats.length-1].ice=true;}};
  plats(L.plats,0);
  // Curenții de aer, în pixeli
  m.winds=[];const winds=(a,ox)=>{for(const c of a||[])m.winds.push({x:(ox+c.x)*TS,y:c.y*TS,w:c.w*TS,h:c.h*TS,dir:c.dir,v:(c.dir==='up'?ED_WIND_UP:ED_WIND_PUSH)[(c.speed||3)-1]});};
  winds(L.winds,0);
  objs(L,0);m.boxes=(L.boxes||[]).map(b=>b.slice());   // ce iese din blocuri
  m.slick=(L.slick||[]).map(s=>[s[0],s[1]]);   // gheața de pe blocuri
  for(const c of L.cps)m.cp(cpX(c),Array.isArray(c)?c[1]:null);
  if(L.cage)m.colivie(L.cage.x,L.cage.y);
  if(L.goal)m.goal(L.goal.type,L.goal.x);
  if(L.door)m.doorDef={x:L.door.x,y:L.door.y};
  if(cv){const a=L.w;
    put(cv.grid,a);cv.sky.forEach((r,i)=>{for(let x=0;x<r.length;x++)if(r[x]!=='.')m.grid[i-ED_SKY][a+x]=r[x];});   // și sus
    // Tavanul: cel mai de sus rând fără pământ, pe coloanele camerei (fără puțuri)
    let ceil=12;for(let x=1;x<cv.w-1;x++){if((x>=cv.in&&x<cv.in+2)||(x>=cv.out&&x<cv.out+2))continue;let y=0;while(y<12&&cv.grid[y][x]==='D')y++;ceil=Math.min(ceil,y);}
    m.underDef={x:cv.x,x2:cv.x2,a,w:cv.w,opt:{ceil:Math.max(2,Math.min(7,ceil)),gems:cv.gems,bats:cv.bats,fall:cv.fall,pools:cv.pools,in:cv.in,out:cv.out,inH:cv.inH,outH:cv.outH}};
    objs(cv,a);for(const b of cv.boxes||[])m.boxes.push([a+b[0],b[1],b[2],b[3]]);plats(cv.plats,a);winds(cv.winds,a);for(const x of cv.cps)m.cp(a+x);if(cv.cage)m.colivie(a+cv.cage.x,cv.cage.y);if(cv.door)m.doorDef={x:a+cv.door.x,y:cv.door.y};}
  if(L.cafe)m.cafe(L.cafe.x,ca,L.cafe.game,L.cafe.y??12);
  return m.done();
}

// ---- Codul de partajare: CURCAN1: + JSON cu rândurile scurtate (D12 = 12 de D), în base64 ----
const ED_CODE='CURCAN1:';
const edRle=r=>r.replace(/(.)\1*/g,m=>m[0]+(m.length>1?m.length:''));
const edUnrle=r=>r.replace(/(\D)(\d*)/g,(m,c,n)=>c.repeat(n?Math.min(+n,ED_MAX_W):1));
const edB64=str=>{const b=new TextEncoder().encode(str);let s='';for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s);};
const edUnB64=t=>new TextDecoder().decode(Uint8Array.from(atob(t),c=>c.charCodeAt(0)));
// Nivelul strâns (rândurile scurtate) și desfăcut la loc
function edPack(L){const o=JSON.parse(JSON.stringify(edNorm(L)));o.grid=o.grid.map(edRle);o.sky=o.sky.map(edRle);if(o.cave){o.cave.grid=o.cave.grid.map(edRle);o.cave.sky=o.cave.sky.map(edRle);}return o;}
function edUnpack(o){if(!o||!Array.isArray(o.grid))return null;o.grid=o.grid.map(r=>edUnrle(String(r)));if(Array.isArray(o.sky))o.sky=o.sky.map(r=>edUnrle(String(r)));if(o.cave&&Array.isArray(o.cave.grid))o.cave.grid=o.cave.grid.map(r=>edUnrle(String(r)));if(o.cave&&Array.isArray(o.cave.sky))o.cave.sky=o.cave.sky.map(r=>edUnrle(String(r)));return edNorm(o);}
function edEncode(L){return ED_CODE+edB64(JSON.stringify(edPack(L)));}
// Nivelul din cod, sau null dacă nu e un cod bun
function edDecode(code){
  const t=String(code||'').replace(/\s+/g,''),i=t.indexOf(ED_CODE);if(i<0)return null;
  try{const s=atob(t.slice(i+ED_CODE.length)),o=JSON.parse(new TextDecoder().decode(Uint8Array.from(s,c=>c.charCodeAt(0))));
    if(!o||!Array.isArray(o.grid))return null;
    o.grid=o.grid.map(r=>edUnrle(String(r)));if(Array.isArray(o.sky))o.sky=o.sky.map(r=>edUnrle(String(r)));if(o.cave&&Array.isArray(o.cave.grid))o.cave.grid=o.cave.grid.map(r=>edUnrle(String(r)));if(o.cave&&Array.isArray(o.cave.sky))o.cave.sky=o.cave.sky.map(r=>edUnrle(String(r)));
    return edNorm(o);}catch(e){return null;}
}
// ---- Codul poveștii: CURCANP1: + numele și nivelurile ei (cel mult 10) ----
const ED_STORY='CURCANP1:',ED_STORY_MAX=10;
function edEncodeStory(s){return ED_STORY+edB64(JSON.stringify({v:1,name:s.name,items:s.items.slice(0,ED_STORY_MAX).map(it=>({L:edPack(it.L),bonus:!!it.bonus}))}));}
function edDecodeStory(code){
  const t=String(code||'').replace(/\s+/g,''),i=t.indexOf(ED_STORY);if(i<0)return null;
  try{const o=JSON.parse(edUnB64(t.slice(i+ED_STORY.length)));if(!o||!Array.isArray(o.items))return null;
    const items=o.items.slice(0,ED_STORY_MAX).map(it=>({L:edUnpack(it&&it.L),bonus:!!(it&&it.bonus)})).filter(it=>it.L);if(!items.length)return null;
    return {name:String(o.name||'POVESTEA MEA').toUpperCase().slice(0,24),items};}catch(e){return null;}
}
