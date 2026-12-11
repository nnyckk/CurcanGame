'use strict';
// ===== EDITORUL DE HARTĂ: panoul din harta.html =====
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const frame=$('#frame'),mainEl=$('#main');
const send=(cmd,data)=>{try{frame.contentWindow.postMessage(Object.assign({cmd},data),'*');}catch(e){}};
const focusGame=()=>{try{frame.focus();frame.contentWindow.focus();}catch(e){}};
const press=(b,on)=>{const v=String(!!on);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// ---- Uneltele, punctele, clădirile ----
const TOOLS=[
  {id:'sel',name:'Pointer',k:'V',px:'pointer',d:'Click pe un punct, un lacăt sau o clădire ca să-i schimbi setările. Tragi ca să-l muți. Linia punctată dintre lumi se trage și ea.'},
  {id:'road',name:'Drum',k:'B',px:'road',d:'Tragi ca să desenezi drumul. Un drum leagă două puncte; unde se desparte în mai multe, pui un punct. Click dreapta îl șterge.'},
  {id:'sroad',name:'Drum secret',k:'N',px:'sroad',d:'Apare doar după ieșirea secretă din nivelul de la capătul lui. Până atunci nu se vede nici drumul, nici ce e la capăt.'},
  {id:'erase',name:'Gumă',k:'E',px:'erase',d:'Șterge drumul, punctele, lacătele și clădirile. Click dreapta șterge cu orice unealtă.'},
  {id:'nodecor',name:'Fără decor',k:'F',px:'nodecor',d:'Pe pătrățelele hașurate nu crește nimic: nici copaci, nici tufe, nici pietre. Click dreapta le curăță.'}];
const PTS=[
  {id:'start',name:'Start',k:'1',d:'Cuibul curcanului: de aici pleacă. E unul singur; dacă îl pui altundeva, se mută acolo.'},
  {id:'lvl',name:'Nivel',k:'2',d:'Un nivel de pe drum. Alegi ce nivel e și eticheta lui (1-3).'},
  {id:'bonus',name:'Bonus',k:'3',d:'Un nivel bonus, de obicei pe un drum lateral. Lângă el apare cafeneaua.'},
  {id:'secret',name:'Secret',k:'4',d:'Un nivel secret: se vede doar după ce se deschide drumul secret spre el.'},
  {id:'cp',name:'Checkpoint',k:'5',d:'Steagul: când rămâi fără vieți, te întorci la ultimul steag atins, cu 3 vieți.'},
  {id:'lock',name:'Lacăt',k:'6',d:'Pe drumul dintre două puncte. Se deschide când ai strâns destule pene de aur (penele nu se consumă).'}];
const BLDS=[{k:'barn',name:'Hambar'},{k:'mill',name:'Moară'},{k:'field',name:'Ogor'},{k:'house',name:'Casă'},
  {k:'cabin',name:'Cabană'},{k:'snowman',name:'Om de zăpadă'},{k:'zigg',name:'Zigurată'}];
// Terenul: pensule
const TERS=[
  {k:'g',name:'Iarbă',d:'Un petic de iarbă oriunde, și în deșert sau la iarnă. Pe el cresc copaci, tufe și flori.'},
  {k:'z',name:'Zăpadă',d:'Zăpadă oriunde. Pe ea cresc brazi.'},
  {k:'n',name:'Nisip',d:'Nisip oriunde. Pe el cresc cactuși și palmieri.'},
  {k:'w',name:'Apă',d:'Lacuri și râuri, pătrățel cu pătrățel; malul se face singur. Un drum peste apă devine pod, iar un punct pus pe apă stă pe o insulă.'},
  {k:'i',name:'Gheață',d:'Un lac înghețat. Drumul trece direct peste gheață.'},
  {k:'.',name:'Ca lumea',d:'Pune la loc pământul lumii: iarbă la fermă, zăpadă la iarnă, nisip în deșert.'}];
const TER_N=Object.fromEntries(TERS.map(t=>[t.k,t]));
const BLD_N=Object.fromEntries(BLDS.map(b=>[b.k,b.name]));
const T_SHORT={lvl:'Nivel',bonus:'Bonus',secret:'Secret',cp:'Steag',start:'Start'};
const LVL_T=t=>t==='lvl'||t==='bonus'||t==='secret';
const PAINT=['road','sroad','nodecor','erase','ter'];
const ZN=['Ferma','Iarna','Deșertul'];

// ---- Harta și nivelurile mele ----
const DRAFT='curcan_harta_ed',SAVES='curcan_niveluri';
const gameMap=()=>hmNorm(JSON.parse(JSON.stringify(HARTA_START)));
const blankMap=()=>hmNorm({w:60,zones:[20,40],grid:[],nodes:[{id:'start',x:2,y:7,t:'start'}],locks:[],objs:[]});
let H=null;try{const s=localStorage.getItem(DRAFT);if(s)H=hmNorm(JSON.parse(s));}catch(e){}
if(!H)H=gameMap();
// Starea panoului
let terK='w',terS=1,terSkip=false;
let undo=[],redo=[],pending=null,sel=null,tool={t:'sel'},bldK='barn',lastN=6,playing=false,hover=null,view={cam:0,view:35},GAME=[],GOLD_ALL=0,THUMB={},ICON={},autoAct=false;
let gridOn=true;try{gridOn=localStorage.getItem('curcan_harta_ed_grila')!=='0';}catch(e){}
const allIn=$('#all');try{allIn.checked=localStorage.getItem('curcan_harta_ed_tot')==='1';}catch(e){}
allIn.addEventListener('change',()=>{try{localStorage.setItem('curcan_harta_ed_tot',allIn.checked?'1':'0');}catch(e){}});
function loadSaves(){try{const a=JSON.parse(localStorage.getItem(SAVES)||'[]');return Array.isArray(a)?a.filter(s=>s&&s.id&&s.L):[];}catch(e){return [];}}
let SAVED=loadSaves();
const myKey=id=>'my-'+id;
const myName=s=>String(s.name||(s.L&&s.L.name)||'NIVELUL MEU').toUpperCase();
function ownLevels(){const o={};for(const s of SAVED){try{o[myKey(s.id)]={name:myName(s),L:edPack(s.L)};}catch(e){}}return o;}
// Nivelul punctului, pentru joc
const gameHas=id=>!GAME.length||GAME.some(g=>g.id===id);
const lvlOf=n=>n.my?(SAVED.some(s=>s.id===n.my)?myKey(n.my):null):(n.lvl&&gameHas(n.lvl)?n.lvl:null);
function lvlName(n){if(n.my){const s=SAVED.find(q=>q.id===n.my);return s?myName(s):'ȘTERS';}const g=GAME.find(q=>q.id===n.lvl);return g?g.name:String(n.lvl||'').toUpperCase();}
// Harta pentru joc: nivelurile mele ca „my-…”
function resolved(){const h=JSON.parse(JSON.stringify(H));for(const n of h.nodes)if(n.my){const k=lvlOf(n);delete n.my;if(k)n.lvl=k;}return h;}
const nodeTitle=n=>n.t==='lvl'?'Nivelul '+(n.label||'fără etichetă'):n.t==='bonus'?'Bonusul':n.t==='secret'?'Nivelul secret':n.t==='cp'?'Checkpointul':'Startul';

// ---- Anularea ----
const begin=()=>{if(pending===null)pending=JSON.stringify(H);};
function commit(light){if(pending!==null){const now=JSON.stringify(H);if(now!==pending){undo.push(pending);if(undo.length>200)undo.shift();redo=[];}pending=null;}changed(light);}
function afterLoad(){if(sel&&(sel.k!=='node'||!nodeById(sel.id)))sel=null;drag=null;last=null;pending=null;}
function undoIt(){if(!undo.length||playing)return;redo.push(JSON.stringify(H));H=hmNorm(JSON.parse(undo.pop()));afterLoad();changed();}
function redoIt(){if(!redo.length||playing)return;undo.push(JSON.stringify(H));H=hmNorm(JSON.parse(redo.pop()));afterLoad();changed();}
// Altă hartă: cea de acum rămâne în anulare
function openMap(h,msg){undo.push(JSON.stringify(H));redo=[];H=hmNorm(h);sel=null;afterLoad();changed();send('hdCam',{x:0});status(msg,6000);}
// După orice schimbare
let sendQ=false,saveT=0;
function changed(light){
  if(!sendQ){sendQ=true;requestAnimationFrame(()=>{sendQ=false;send('hdMap',{h:resolved()});});}
  clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(DRAFT,JSON.stringify(H));}catch(e){status('Nu s-a putut ține minte harta: memoria browserului e plină.',6000);}},400);
  sendSel();drawMini();syncUI();drawChecks();if(!light)drawProps();
}

// ---- Ce e unde ----
const nodeAt=(x,y)=>H.nodes.find(n=>n.x===x&&n.y===y)||null;
const nodeById=id=>H.nodes.find(n=>n.id===id)||null;
const lockAt=(x,y)=>H.locks.findIndex(k=>k.x===x&&k.y===y);
const objIn=(o,x,y)=>{const s=MAP_BLD[o.k];return x>=o.x&&x<o.x+s[0]&&y>=o.y&&y<o.y+s[1];};
const objAt=(x,y)=>(H.objs||[]).findIndex(o=>objIn(o,x,y));
const cellAt=(x,y)=>H.grid[y][x];
const isPath=(x,y)=>{const c=H.grid[y]&&H.grid[y][x];return c==='#'||c==='s';};
function setCell(x,y,c){const r=H.grid[y];if(r[x]===c)return false;H.grid[y]=r.slice(0,x)+c+r.slice(x+1);return true;}
function setTer(x,y,c){const r=H.ter[y];if(r[x]===c)return false;H.ter[y]=r.slice(0,x)+c+r.slice(x+1);return true;}
const wetAt=(x,y)=>H.ter[y][x]==='w'||H.ter[y][x]==='i';
// Pătratul pensulei de teren
const brush=(x,y,f)=>{const o=-((terS-1)>>1);for(let j=0;j<terS;j++)for(let i=0;i<terS;i++){const X=x+o+i,Y=y+o+j;if(X>=0&&Y>=0&&X<H.w&&Y<MAP_ROWS)f(X,Y);}};
const zoneOf=x=>x>=H.zones[1]?2:x>=H.zones[0]?1:0;
const borderAt=px=>{for(let k=0;k<2;k++)if(H.zones[k]<H.w&&Math.abs(px-H.zones[k]*16)<=5)return k;return -1;};
// Clădirea încape aici
function bldOk(k,x,y,skip){const s=MAP_BLD[k];if(!s||x<0||y<0||x+s[0]>H.w||y+s[1]>MAP_ROWS)return false;
  for(let r=y;r<y+s[1];r++)for(let c=x;c<x+s[0];c++)if(isPath(c,r)||wetAt(c,r))return false;
  return !(H.objs||[]).some((o,i)=>{if(i===skip)return false;const t=MAP_BLD[o.k];return x<o.x+t[0]&&o.x<x+s[0]&&y<o.y+t[1]&&o.y<y+s[1];});}

// ---- Desenatul ----
const newId=()=>{let i=1;while(H.nodes.some(n=>n.id==='n'+i))i++;return 'n'+i;};
// Eticheta propusă: lumea și următorul număr din ea
function autoLabel(n){const z=zoneOf(n.x),used=new Set(H.nodes.filter(q=>q!==n&&q.label).map(q=>q.label));
  let k=H.nodes.filter(q=>q!==n&&q.t==='lvl'&&zoneOf(q.x)===z).length+1;while(used.has((z+1)+'-'+k))k++;return (z+1)+'-'+k;}
// Primul nivel liber din joc
function defLvl(t){const used=new Set(H.nodes.map(n=>n.lvl).filter(Boolean));
  if(t==='bonus')return GAME.some(g=>g.id==='bonus')&&!used.has('bonus')?'bonus':null;
  if(t==='lvl'){const g=GAME.find(g=>!g.bonus&&!used.has(g.id));return g?g.id:null;}
  return null;}
function setType(n,t){n.t=t;
  if(t==='start'){const s=H.nodes.find(q=>q.t==='start'&&q!==n);if(s)H.nodes=H.nodes.filter(q=>q!==s);}
  if(!LVL_T(t)){delete n.lvl;delete n.my;}
  if(t!=='lvl')delete n.label;else if(!n.label)n.label=autoLabel(n);
  if(LVL_T(t)&&!n.lvl&&!n.my){const d=defLvl(t);if(d)n.lvl=d;}}
function placeNode(t,x,y){
  if(objAt(x,y)>=0){status('Acolo stă o clădire: mut-o sau șterge-o întâi.');return;}
  let n=nodeAt(x,y);
  if(!n){n={id:newId(),x,y,t:''};H.nodes.push(n);const li=lockAt(x,y);if(li>=0)H.locks.splice(li,1);setCell(x,y,'#');}
  if(n.t!==t)setType(n,t);
  sel={k:'node',id:n.id};}
function placeLock(x,y){
  const li=lockAt(x,y);if(li>=0){sel={k:'lock',i:li};return;}
  if(!isPath(x,y)){status('Lacătul se pune pe un drum.');return;}
  if(nodeAt(x,y)){status('Lacătul nu se pune pe un punct: pune-l pe drumul dintre două puncte.');return;}
  if(cellAt(x,y)==='s'){status('Pe drumul secret nu se pune lacăt.');return;}
  H.locks.push({x,y,n:lastN});sel={k:'lock',i:H.locks.length-1};}
function placeBld(k,x,y){
  if(!bldOk(k,x,y,-1)){status(BLD_N[k]+' nu încape aici: îi trebuie loc fără drum, fără apă și fără altă clădire.');return;}
  if(!H.objs)H.objs=[];H.objs.push({k,x,y});sel={k:'obj',i:H.objs.length-1};}
function paintAt(t,x,y){
  if(t==='road'){if(objAt(x,y)<0)setCell(x,y,'#');}
  else if(t==='sroad'){if(!nodeAt(x,y)&&lockAt(x,y)<0&&objAt(x,y)<0)setCell(x,y,'s');}
  else if(t==='nodecor'){if(cellAt(x,y)==='.')setCell(x,y,'x');}
  else if(t==='ter')brush(x,y,(X,Y)=>{if((terK==='w'||terK==='i')&&objAt(X,Y)>=0){terSkip=true;return;}setTer(X,Y,terK);});}
// all: tot ce e acolo
function eraseAt(x,y,all){
  const n=nodeAt(x,y);if(n){H.nodes=H.nodes.filter(q=>q!==n);if(sel&&sel.k==='node'&&sel.id===n.id)sel=null;if(!all)return;}
  const li=lockAt(x,y);if(li>=0){H.locks.splice(li,1);if(sel&&sel.k==='lock')sel=null;if(!all)return;}
  const oi=objAt(x,y);if(oi>=0){H.objs.splice(oi,1);if(sel&&sel.k==='obj')sel=null;if(!all)return;}
  setCell(x,y,'.');}
// Click dreapta: șterge
function rightAt(t,x,y){
  if(t==='nodecor'){if(cellAt(x,y)==='x')setCell(x,y,'.');return;}
  if(t==='ter'){brush(x,y,(X,Y)=>setTer(X,Y,'.'));return;}
  if(t==='road'||t==='sroad'){if(isPath(x,y)&&!nodeAt(x,y)&&lockAt(x,y)<0)setCell(x,y,'.');return;}
  eraseAt(x,y,true);}
// Pătrățelele dintre două puncte, ca linia să nu aibă goluri
// Linia, fără pași pe diagonală
function line(a,b,f){let x=a.x,y=a.y;const dx=Math.abs(b.x-x),dy=Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1;f(x,y);
  for(let ix=0,iy=0;ix<dx||iy<dy;){if((0.5+ix)/dx<(0.5+iy)/dy){x+=sx;ix++;}else{y+=sy;iy++;}f(x,y);}}
// Pointer: apuci ce e sub mouse
let drag=null,last=null;
function grab(p){
  const n=nodeAt(p.x,p.y);if(n){sel={k:'node',id:n.id};return {k:'node',n};}
  const li=lockAt(p.x,p.y);if(li>=0){sel={k:'lock',i:li};return {k:'lock',l:H.locks[li]};}
  const oi=objAt(p.x,p.y);if(oi>=0){const o=H.objs[oi];sel={k:'obj',i:oi};return {k:'obj',o,i:oi,ox:p.x-o.x,oy:p.y-o.y};}
  const b=borderAt(p.px);if(b>=0)return {k:'zone',i:b};
  sel=null;return null;}
function dragTo(p){const d=drag;let ok=false;
  if(d.k==='node'){const n=d.n;if((n.x!==p.x||n.y!==p.y)&&!nodeAt(p.x,p.y)&&lockAt(p.x,p.y)<0&&objAt(p.x,p.y)<0){n.x=p.x;n.y=p.y;setCell(p.x,p.y,'#');ok=true;}}
  else if(d.k==='lock'){const l=d.l;if((l.x!==p.x||l.y!==p.y)&&cellAt(p.x,p.y)==='#'&&!nodeAt(p.x,p.y)&&lockAt(p.x,p.y)<0){l.x=p.x;l.y=p.y;ok=true;}}
  else if(d.k==='obj'){const o=d.o,nx=p.x-d.ox,ny=p.y-d.oy;if((o.x!==nx||o.y!==ny)&&bldOk(o.k,nx,ny,d.i)){o.x=nx;o.y=ny;ok=true;}}
  else if(d.k==='zone'){const i=d.i,v=clamp(Math.round(p.px/16),i===0?1:H.zones[0],i===0?H.zones[1]:H.w);if(v!==H.zones[i]){H.zones[i]=v;ok=true;}}
  if(ok)changed(true);}
// Mouse-ul pe hartă, venit din joc
function onPtr(p){
  if(playing)return;
  hover=p;showPos();
  if(p.t==='hover')return;
  const t=tool.t,er=p.b===2;
  if(p.t==='down'){drag=null;last=null;begin();
    if(er){rightAt(t,p.x,p.y);last=p;changed(true);return;}
    if(p.b!==0)return;
    if(t==='sel'){drag=grab(p);changed();return;}
    if(PAINT.includes(t)){if(t==='erase')eraseAt(p.x,p.y,false);else paintAt(t,p.x,p.y);last=p;changed(true);return;}
    if(T_SHORT[t])placeNode(t,p.x,p.y);else if(t==='lock')placeLock(p.x,p.y);else if(t==='bld')placeBld(bldK,p.x,p.y);
    changed();return;}
  if(p.t==='move'){
    if(drag){dragTo(p);return;}
    if(!last)return;
    line(last,p,(x,y)=>{if(er)rightAt(t,x,y);else if(t==='erase')eraseAt(x,y,true);else paintAt(t,x,y);});last=p;changed(true);return;}
  if(p.t==='up'){drag=null;last=null;commit();if(terSkip){terSkip=false;status('Apa și gheața ocolesc clădirile: mută clădirea întâi.');}}
}
const selBox=()=>{if(!sel)return null;
  if(sel.k==='node'){const n=nodeById(sel.id);return n?{x0:n.x,y0:n.y,x1:n.x,y1:n.y}:null;}
  if(sel.k==='lock'){const l=H.locks[sel.i];return l?{x0:l.x,y0:l.y,x1:l.x,y1:l.y}:null;}
  const o=(H.objs||[])[sel.i];if(!o)return null;const s=MAP_BLD[o.k];return {x0:o.x,y0:o.y,x1:o.x+s[0]-1,y1:o.y+s[1]-1};};
const sendSel=()=>send('hdSel',{sel:selBox()});
function delSel(){if(!sel||playing)return;begin();
  if(sel.k==='node')H.nodes=H.nodes.filter(n=>n.id!==sel.id);else if(sel.k==='lock')H.locks.splice(sel.i,1);else if(H.objs)H.objs.splice(sel.i,1);
  sel=null;commit();}
function setTool(t,k){tool={t};if(t==='bld'){if(k)bldK=k;tool.k=bldK;}if(t==='lock')tool.n=lastN;if(t==='ter'){if(k!=null)terK=k;tool.k=terK;tool.s=terS;}
  if(t!=='sel')sel=null;send('hdTool',{tool});sendSel();syncUI();drawProps();}

// ---- Setările hărții ----
function setW(nw){nw=clamp(nw,MAP_MIN_W,MAP_MAX_W);if(nw===H.w||playing)return;begin();const ow=H.w,lost=H.nodes.filter(n=>n.x>=nw).length;
  const fit=r=>nw>r.length?r+'.'.repeat(nw-r.length):r.slice(0,nw);H.grid=H.grid.map(fit);H.ter=H.ter.map(fit);
  H.nodes=H.nodes.filter(n=>n.x<nw);H.locks=H.locks.filter(k=>k.x<nw);if(H.objs)H.objs=H.objs.filter(o=>o.x+MAP_BLD[o.k][0]<=nw);
  H.zones=H.zones.map(z=>z>=ow?nw:Math.min(z,nw));H.w=nw;sel=null;commit();
  if(lost)status('Am scos '+lost+(lost===1?' punct':' puncte')+' de la capăt. Ctrl+Z le aduce înapoi.',5000);}
function setZone(i,v){if(playing)return;v=clamp(v,i===0?1:H.zones[0],i===0?H.zones[1]:H.w);if(v===H.zones[i])return;begin();H.zones[i]=v;commit();}
// Etichetele, pe lumi
function renumber(){if(playing)return;const P=mapPrep(H),st=H.nodes.find(n=>n.t==='start');if(!st){status('Pune întâi Startul.');return;}
  const order=[],seen=new Set([st.id]),q=[st];
  while(q.length){const a=q.shift();order.push(a);for(const l of [...P.from.get(a.id)].sort((u,v)=>u.b.x-v.b.x||u.b.y-v.b.y))if(!seen.has(l.b.id)){seen.add(l.b.id);q.push(l.b);}}
  for(const n of [...H.nodes].sort((a,b)=>a.x-b.x))if(!seen.has(n.id))order.push(n);
  begin();const cnt=[0,0,0];for(const n of order)if(n.t==='lvl'){const z=zoneOf(n.x);n.label=(z+1)+'-'+(++cnt[z]);}commit();
  status('Gata: nivelurile sunt numerotate pe lumi, de la Start încolo.');}
// Clădirile puse de joc
function autoBld(){if(playing)return;begin();autoAct=true;delete H.objs;if(sel&&sel.k==='obj')sel=null;changed();status('Clădirile se așază…');}
function onAuto(lands){if(H.objs)return;H.objs=(lands||[]).filter(o=>MAP_BLD[o.k]).map(o=>({k:o.k,x:o.x,y:o.y}));
  if(autoAct){autoAct=false;commit();status('Gata: clădirile s-au așezat. Le poți muta sau șterge.');}else changed();}

// ---- Verificările ----
function checks(){const P=mapPrep(H),out=[],nm=n=>nodeTitle(n)+(n.t==='lvl'&&n.label?'':' (coloana '+n.x+')');
  const st=H.nodes.find(n=>n.t==='start');
  if(!st)out.push({t:'Lipsește Startul (cuibul curcanului).'});
  for(const n of H.nodes){
    if(LVL_T(n.t)&&!lvlOf(n))out.push({t:nm(n)+': n-are nivel ales.',n});
    if(!P.from.get(n.id).length&&H.nodes.length>1)out.push({t:nm(n)+': nu e legat de niciun drum.',n});
    else if(n.y===0||n.y>=14)out.push({t:nm(n)+': stă pe margine, unde poate să nu se vadă.',n});}
  if(st){const seen=new Set([st.id]),q=[st];while(q.length){const a=q.shift();for(const l of P.from.get(a.id))if(!seen.has(l.b.id)){seen.add(l.b.id);q.push(l.b);}}
    for(const n of H.nodes)if(!seen.has(n.id)&&P.from.get(n.id).length)out.push({t:nm(n)+': nu se ajunge la el de la Start.',n});}
  const inL=new Set();for(const l of P.links)for(const c of l.cells)inL.add(c.join());
  let bad=0,at=null;for(let y=0;y<MAP_ROWS;y++)for(let x=0;x<H.w;x++)if(isPath(x,y)&&!inL.has(x+','+y)){bad++;at=at||{x,y};}
  if(bad)out.push({t:(bad===1?'Un pătrățel de drum nu leagă':bad+' pătrățele de drum nu leagă')+' două puncte (sunt roșii). Un drum are câte un punct la capete și la fiecare ramificație.',at});
  for(const k of H.locks){const ls=P.links.filter(l=>l.lock===k);
    if(!ls.length)out.push({t:'Lacătul de la coloana '+k.x+' nu stă pe un drum dintre două puncte.',at:k});
    else if(ls.every(l=>l.secret))out.push({t:'Lacătul de la coloana '+k.x+' e pe un drum secret: acolo nu contează.',at:k});}
  const by=new Map();for(const n of H.nodes){const k=lvlOf(n);if(!k)continue;if(!by.has(k))by.set(k,[]);by.get(k).push(n);}
  for(const a of by.values())if(a.length>1)out.push({t:'Nivelul '+lvlName(a[0])+' e pus de '+a.length+' ori. Penele lui se numără o singură dată.',n:a[1]});
  const lb=new Map();for(const n of H.nodes)if(n.label){if(!lb.has(n.label))lb.set(n.label,[]);lb.get(n.label).push(n);}
  for(const [k,a] of lb)if(a.length>1)out.push({t:'Eticheta '+k+' apare de '+a.length+' ori.',n:a[1]});
  (H.objs||[]).forEach((o,i)=>{if(!bldOk(o.k,o.x,o.y,i))out.push({t:BLD_N[o.k]+' (coloana '+o.x+') stă peste un drum, peste apă sau peste altă clădire.',at:o});});
  return out;}
function drawChecks(){const box=$('#checkList');if(!box)return;const list=checks();
  box.innerHTML=list.length?'<ul class="checks">'+list.map((c,i)=>`<li><button data-ck="${i}">${esc(c.t)}</button></li>`).join('')+'</ul>':'<p class="ok">Totul e în regulă.</p>';
  box.querySelectorAll('[data-ck]').forEach(b=>b.onclick=()=>{const c=list[+b.dataset.ck];
    if(c.n){sel={k:'node',id:c.n.id};send('hdCam',{x:c.n.x+0.5});changed();}else if(c.at)send('hdCam',{x:c.at.x+0.5});focusGame();});}

// ---- Panoul din dreapta: ce e ales, sau unealta ----
const propsBox=$('#propsEl');
const icImg=(k,max)=>ICON[k]?`<img src="${ICON[k]}" alt="" data-fit="${max}">`:'';
function toolProps(){
  if(tool.t==='ter'){const t=TER_N[terK];return `<section><div class="ihead"><div class="big">${icImg('t_'+terK,64)}</div><b>${esc(t.name)}</b><small>${esc(t.d)}</small></div>
    <div class="opt" style="margin-top:12px"><span>Pensula</span><div class="seg" role="group" aria-label="Mărimea pensulei">${[1,2,3,5].map(s=>`<button data-bs="${s}" aria-pressed="${terS===s}">${s}×${s}</button>`).join('')}</div></div>
    <p class="hint" style="margin-top:10px">Tragi ca să pictezi. Click dreapta pune la loc pământul lumii.</p></section>`;}
  if(tool.t==='bld')return `<section><div class="ihead"><div class="big">${icImg('b_'+bldK,72)}</div><b>${esc(BLD_N[bldK])}</b><small>Click pe hartă ca s-o pui. Îi trebuie loc fără drum și fără altă clădire. Cu Pointerul o muți.</small></div></section>`;
  const t=TOOLS.find(q=>q.id===tool.t),p=PTS.find(q=>q.id===tool.t),o=t||p;
  return `<section><div class="ihead"><div class="big">${t?pix(t.px):icImg(p.id,56)}</div><b>${esc(o.name)}</b><small>${esc(o.d)}</small></div></section>`;}
function lvlCards(n){
  const cur=n.my?myKey(n.my):n.lvl,uses=new Map();for(const q of H.nodes){if(q===n)continue;const k=q.my?myKey(q.my):q.lvl;if(k&&!uses.has(k))uses.set(k,q);}
  const card=(id,name,night,tag)=>{const u=uses.get(id),th=THUMB[id];
    return `<button class="lv" data-lv="${esc(id)}" aria-pressed="${cur===id}"><img alt=""${th?` src="${th}"`:''}><span>${night?pix('moon'):''}${esc(name)}</span>${u?`<em>și la ${esc(nodeTitle(u).toLowerCase())}</em>`:tag?`<em>${tag}</em>`:''}</button>`;};
  let h=GAME.length?'<div class="lvls">'+GAME.map(g=>card(g.id,g.name,g.night,g.bonus?'bonus, cu cafeneaua':g.fin?'cu restaurantul':'')).join('')+'</div>':'<p class="hint">Se încarcă nivelurile…</p>';
  h+='<h2 class="sub">Nivelurile mele</h2>';
  h+=SAVED.length?'<div class="lvls">'+SAVED.map(s=>card(myKey(s.id),myName(s),!!(s.L&&s.L.night),'')).join('')+'</div>'
    :'<p class="hint">N-ai niveluri salvate. Le faci în <a href="editor.html">editorul de niveluri</a> și apar aici.</p>';
  return h;}
function nodeProps(n){
  const p=PTS.find(q=>q.id===n.t);
  let h=`<section><div class="ihead"><div class="big">${icImg(n.t,56)}</div><b>${esc(nodeTitle(n))}${LVL_T(n.t)&&lvlOf(n)?' · '+esc(lvlName(n)):''}</b><small>${esc(p.d)}</small></div>
    <div class="ictx">${ZN[zoneOf(n.x)]} · coloana ${n.x}, rândul ${n.y}</div>
    <div class="opt"><span>Ce punct e</span></div>
    <div class="seg ntype" role="group" aria-label="Tipul punctului">${['lvl','bonus','secret','cp','start'].map(t=>`<button data-nt="${t}" aria-pressed="${n.t===t}">${T_SHORT[t]}</button>`).join('')}</div>`;
  if(n.t==='lvl')h+=`<div class="opt" style="margin-top:12px"><span>Eticheta</span><input id="lab" class="lab" maxlength="5" spellcheck="false" autocomplete="off" value="${esc(n.label||'')}" aria-label="Eticheta"></div>`;
  h+='</section>';
  if(LVL_T(n.t))h+=`<section><h2>Ce nivel se joacă</h2>${lvlCards(n)}</section>`;
  return h+`<section><button class="btn danger wide" id="delSel">${pix('x')}Șterge punctul</button></section>`;}
function lockProps(l){
  return `<section><div class="ihead"><div class="big">${icImg('lock',64)}</div><b>Lacăt</b><small>${esc(PTS[5].d)}</small></div>
    <div class="opt"><span>Pene de aur</span><span class="len"><button class="btn sq" data-ln="-1" aria-label="Mai puține">−</button><b>${l.n}</b><button class="btn sq" data-ln="1" aria-label="Mai multe">+</button></span></div>
    <p class="hint" style="margin-top:10px">${GOLD_ALL?'În joc sunt '+GOLD_ALL+' pene de aur. ':''}Cu Shift, din 5 în 5.</p></section>
    <section><button class="btn danger wide" id="delSel">${pix('x')}Șterge lacătul</button></section>`;}
function objProps(o){
  return `<section><div class="ihead"><div class="big">${icImg('b_'+o.k,72)}</div><b>${esc(BLD_N[o.k])}</b><small>Cu Pointerul o tragi în alt loc. Copacii din jur se mută singuri.</small></div></section>
    <section><button class="btn danger wide" id="delSel">${pix('x')}Șterge clădirea</button></section>`;}
function drawProps(){
  const n=sel&&sel.k==='node'?nodeById(sel.id):null,l=sel&&sel.k==='lock'?H.locks[sel.i]:null,o=sel&&sel.k==='obj'?(H.objs||[])[sel.i]:null;
  const keep=propsBox.scrollTop;
  propsBox.innerHTML=(n?nodeProps(n):l?lockProps(l):o?objProps(o):toolProps())+'<section><h2>Verificări</h2><div id="checkList"></div></section>';
  propsBox.querySelectorAll('img[data-fit]').forEach(fitImg);
  if(n&&sel.id===propsBox.dataset.was)propsBox.scrollTop=keep;propsBox.dataset.was=n?n.id:'';
  wireProps(n,l);drawChecks();}
// Iconițele din joc: mari, dar cât încap
function fitImg(img){const go=()=>{const m=+img.dataset.fit||56,k=Math.min(3,m/img.naturalWidth,m/img.naturalHeight);img.style.width=Math.round(img.naturalWidth*k)+'px';img.style.imageRendering='pixelated';};
  if(img.complete&&img.naturalWidth)go();else img.onload=go;}
function wireProps(n,l){
  $$('[data-nt]').forEach(b=>b.onclick=()=>{if(playing)return;begin();setType(n,b.dataset.nt);commit();});
  const lab=$('#lab');
  if(lab){lab.onfocus=()=>begin();lab.oninput=()=>{const v=lab.value.toUpperCase().replace(/[^0-9A-ZĂÂÎȘȚ\-]/g,'').slice(0,5);if(lab.value!==v)lab.value=v;if(v)n.label=v;else delete n.label;changed(true);};
    // fără să refacă panoul
    lab.onchange=lab.onblur=()=>commit(true);lab.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')lab.blur();};}
  $$('.lv[data-lv]').forEach(b=>b.onclick=()=>{if(playing)return;const id=b.dataset.lv;begin();
    if(id.startsWith('my-')){n.my=id.slice(3);delete n.lvl;}else{n.lvl=id;delete n.my;}commit();});
  $$('[data-ln]').forEach(b=>b.onclick=e=>{if(playing)return;begin();l.n=clamp(l.n+(+b.dataset.ln)*(e.shiftKey?5:1),1,99);lastN=l.n;commit();});
  $$('[data-bs]').forEach(b=>b.onclick=()=>{terS=+b.dataset.bs;tool.s=terS;send('hdTool',{tool});drawProps();focusGame();});
  const d=$('#delSel');if(d)d.onclick=()=>{delSel();focusGame();};}

// ---- Panoul din stânga ----
function buildPalette(){
  $('#modes').innerHTML=TOOLS.map(t=>`<button class="mode" data-tool="${t.id}" data-tip="${esc(t.name)}|${t.k}|${esc(t.d)}">${pix(t.px)}<span>${t.name}</span><kbd>${t.k}</kbd></button>`).join('');
  $('#pts').innerHTML=PTS.map(p=>`<button class="el" data-tool="${p.id}" data-tip="${esc(p.name)}|${p.k}|${esc(p.d)}"><span class="ic"><img data-ic="${p.id}" alt=""></span>${p.name}</button>`).join('');
  $('#ters').innerHTML=TERS.map(t=>`<button class="el" data-ter="${t.k}" data-tip="${esc(t.name)}|R|${esc(t.d)}"><span class="ic"><img data-ic="t_${t.k}" alt=""></span>${t.name}</button>`).join('');
  $('#blds').innerHTML=BLDS.map(b=>`<button class="el" data-bld="${b.k}" data-tip="${esc(b.name)}||Click pe hartă ca s-o pui. Îi trebuie loc fără drum."><span class="ic"><img data-ic="b_${b.k}" alt=""></span>${b.name}</button>`).join('');
  $$('[data-tool]').forEach(b=>b.onclick=()=>{setTool(b.dataset.tool);focusGame();});
  $$('[data-bld]').forEach(b=>b.onclick=()=>{setTool('bld',b.dataset.bld);focusGame();});
  $$('[data-ter]').forEach(b=>b.onclick=()=>{setTool('ter',b.dataset.ter);focusGame();});}
function onIcons(){
  $$('img[data-ic]').forEach(img=>{const s=ICON[img.dataset.ic];if(!s)return;img.dataset.fit=img.dataset.ic.startsWith('b_')?'64':'40';fitImg(img);img.src=s;});
  const logo=$('#logo');if(ICON.head&&!logo.src)logo.src=ICON.head;drawProps();}
function syncUI(){
  $$('[data-tool]').forEach(b=>press(b,tool.t===b.dataset.tool));
  $$('[data-bld]').forEach(b=>press(b,tool.t==='bld'&&bldK===b.dataset.bld));
  $$('[data-ter]').forEach(b=>press(b,tool.t==='ter'&&terK===b.dataset.ter));
  $('#undo').disabled=!undo.length||playing;$('#redo').disabled=!redo.length||playing;
  const tb=$('#test'),lbl=playing?'Oprește':'Testează';if(tb.dataset.st!==lbl){tb.dataset.st=lbl;tb.innerHTML=pix(playing?'stop':'play')+lbl;}
  tb.classList.toggle('primary',!playing);tb.classList.toggle('stop',playing);
  $('#gridBtn').classList.toggle('on',gridOn);mainEl.classList.toggle('playing',playing);
  $('#wv').textContent=H.w;$('#z0').textContent=H.zones[0]>=H.w?'fără':H.zones[0];$('#z1').textContent=H.zones[1]>=H.w?'fără':H.zones[1];}
function toggleGrid(){gridOn=!gridOn;try{localStorage.setItem('curcan_harta_ed_grila',gridOn?'1':'0');}catch(e){}send('hdGrid',{v:gridOn});syncUI();}

// ---- Harta mică ----
const mapCv=$('#map'),mg=mapCv.getContext('2d');
const MINI_T={g:'#5cc23a',z:'#e2ebf4',n:'#e8c47a',w:'#3a8ee8',i:'#bfe3f5'};
const MINI_Z=['#5cc23a','#e2ebf4','#e8c47a'],MINI_R=['#8a5a26','#8a7462','#7a5228'],MINI_N={start:'#ffffff',lvl:'#e8323e',bonus:'#ffd23f',secret:'#a060ff',cp:'#2a6ae8'};
function drawMini(){
  const r=mapCv.getBoundingClientRect();if(!r.width)return;const dpr=devicePixelRatio||1,cw=Math.round(r.width*dpr),ch=Math.round(r.height*dpr);
  if(mapCv.width!==cw||mapCv.height!==ch){mapCv.width=cw;mapCv.height=ch;}
  const sx=cw/H.w,sy=ch/MAP_ROWS,X=x=>Math.floor(x*sx),Y=y=>Math.floor(y*sy),Wd=(x,w)=>Math.max(1,X(x+w)-X(x)),Hd=(y,h)=>Math.max(1,Y(y+h)-Y(y));
  for(let x=0;x<H.w;x++){mg.fillStyle=MINI_Z[zoneOf(x)];mg.fillRect(X(x),0,Wd(x,1),ch);}
  for(let y=0;y<MAP_ROWS;y++)for(let x=0;x<H.w;x++){const t=H.ter[y][x];if(t!=='.'){mg.fillStyle=MINI_T[t];mg.fillRect(X(x),Y(y),Wd(x,1),Hd(y,1));}}
  mg.fillStyle='rgba(0,0,0,0.22)';for(const o of H.objs||[]){const s=MAP_BLD[o.k];mg.fillRect(X(o.x),Y(o.y),Wd(o.x,s[0]),Hd(o.y,s[1]));}
  for(let y=0;y<MAP_ROWS;y++)for(let x=0;x<H.w;x++){const c=H.grid[y][x];if(c==='.')continue;
    mg.fillStyle=c==='x'?'rgba(255,255,255,0.4)':c==='s'?'#a060ff':MINI_R[zoneOf(x)];mg.fillRect(X(x),Y(y),Wd(x,1),Hd(y,1));}
  mg.fillStyle='#ffd23f';for(const k of H.locks)mg.fillRect(X(k.x),Y(k.y),Wd(k.x,1),Hd(k.y,1));
  const s=Math.max(4,Math.round(sy*1.5));
  for(const n of H.nodes){const cx=Math.round((n.x+0.5)*sx-s/2),cy=Math.round((n.y+0.5)*sy-s/2);mg.fillStyle='#14121c';mg.fillRect(cx-1,cy-1,s+2,s+2);mg.fillStyle=MINI_N[n.t];mg.fillRect(cx,cy,s,s);}
  if(!playing){mg.strokeStyle='#ffffff';mg.lineWidth=Math.max(1,Math.round(dpr));const vx=Math.round(view.cam*sx),vw=Math.round(view.view*sx);mg.strokeRect(vx+0.5,0.5,vw-1,ch-1);}}
let miniDrag=false;
const miniGo=e=>{if(playing)return;const r=mapCv.getBoundingClientRect();send('hdCam',{x:clamp((e.clientX-r.left)/r.width,0,1)*H.w});};
mapCv.addEventListener('pointerdown',e=>{miniDrag=true;mapCv.setPointerCapture(e.pointerId);miniGo(e);});
mapCv.addEventListener('pointermove',e=>{if(miniDrag)miniGo(e);});
mapCv.addEventListener('pointerup',()=>{miniDrag=false;focusGame();});

// ---- Starea, jos ----
let statusT=0;
function status(s,ms){const el=$('#status');el.textContent=s;clearTimeout(statusT);statusT=setTimeout(()=>{el.textContent=playing?'Testezi harta: T, sau Esc pe hartă, te întoarce la desenat.':'';},ms||4000);}
function showPos(){$('#pos').textContent=hover&&!playing?ZN[zoneOf(hover.x)]+' · coloana '+hover.x+', rândul '+hover.y:'';}

// ---- Testul ----
function play(){if(playing)return;
  if(!H.nodes.some(n=>n.t==='start')){status('Pune întâi Startul (unealta Start, tasta 1).',5000);return;}
  const w=checks();if(w.length)status('De verificat: '+w[0].t+(w.length>1?' (și încă '+(w.length-1)+')':''),7000);
  playing=true;syncUI();drawMini();send('hdPlay',{h:resolved(),all:allIn.checked,levels:ownLevels()});focusGame();}
$('#test').onclick=()=>{if(playing){send('hdStop');focusGame();}else play();};

// ---- Bara de sus ----
$('#new').onclick=()=>{if(!playing)openMap(blankMap(),'Hartă nouă. Ctrl+Z aduce înapoi harta de dinainte.');};
$('#game').onclick=()=>{if(!playing)openMap(gameMap(),'Harta jocului e încărcată. Ctrl+Z aduce înapoi harta ta.');};
$('#undo').onclick=undoIt;$('#redo').onclick=redoIt;$('#gridBtn').onclick=toggleGrid;
$$('[data-w]').forEach(b=>b.onclick=()=>setW(H.w+(+b.dataset.w)));
$$('[data-z]').forEach(b=>b.onclick=e=>setZone(+b.dataset.z,H.zones[+b.dataset.z]+(+b.dataset.d)*(e.shiftKey?5:1)));
$('#renum').onclick=renumber;$('#autoB').onclick=autoBld;
// Codul: CURCANH1: + harta și nivelurile
const H_CODE='CURCANH1:';
function encodeMap(){const h=JSON.parse(JSON.stringify(H)),levels={};h.grid=h.grid.map(edRle);h.ter=h.ter.map(edRle);
  for(const n of H.nodes)if(n.my&&!levels[n.my]){const s=SAVED.find(q=>q.id===n.my);if(s)levels[s.id]={name:myName(s),L:edPack(s.L)};}
  return H_CODE+edB64(JSON.stringify({v:1,h,levels}));}
function decodeMap(code){const t=String(code||'').replace(/\s+/g,''),i=t.indexOf(H_CODE);if(i<0)return null;
  try{const o=JSON.parse(edUnB64(t.slice(i+H_CODE.length)));if(!o||!o.h||!Array.isArray(o.h.grid))return null;
    o.h.grid=o.h.grid.map(r=>edUnrle(String(r)));if(Array.isArray(o.h.ter))o.h.ter=o.h.ter.map(r=>edUnrle(String(r)));const levels={};
    for(const id in o.levels||{}){const v=o.levels[id],L=v&&edUnpack(v.L);if(L)levels[id]={name:String(v.name||L.name||'NIVELUL MEU').toUpperCase().slice(0,24),L};}
    return {h:hmNorm(o.h),levels};}catch(e){return null;}}
const codeBox=$('#codeBox'),helpBox=$('#helpBox'),codeOut=$('#codeOut'),codeIn=$('#codeIn'),codeErr=$('#codeErr');
const closeBoxes=()=>{codeBox.hidden=true;helpBox.hidden=true;};
function openHelp(){closeBoxes();helpBox.hidden=false;$('#helpClose').focus();}
$('#code').onclick=()=>{closeBoxes();codeOut.value=encodeMap();codeIn.value='';codeErr.hidden=true;codeBox.hidden=false;codeOut.focus();codeOut.select();};
$('#codeClose').onclick=()=>{closeBoxes();focusGame();};$('#helpClose').onclick=()=>{closeBoxes();focusGame();};$('#helpBtn').onclick=openHelp;
for(const b of [codeBox,helpBox])b.addEventListener('pointerdown',e=>{if(e.target===b){closeBoxes();focusGame();}});
$('#codeCopy').onclick=()=>{codeOut.select();const ok=()=>status('Codul e copiat.');
  if(navigator.clipboard)navigator.clipboard.writeText(codeOut.value).then(ok,()=>{document.execCommand('copy');ok();});else{document.execCommand('copy');ok();}};
$('#codeLoad').onclick=()=>{const d=decodeMap(codeIn.value);if(!d){codeErr.hidden=false;return;}
  // Nivelurile din cod: în Nivelurile mele
  const a=loadSaves();let added=0;for(const id in d.levels)if(!a.some(s=>s.id===id)){a.unshift({id,name:d.levels[id].name,date:Date.now(),L:d.levels[id].L});added++;}
  if(added){try{localStorage.setItem(SAVES,JSON.stringify(a));}catch(e){status('Nu s-au putut salva nivelurile din cod: memoria browserului e plină.',6000);}}
  SAVED=loadSaves();send('hdLevels',{levels:ownLevels()});closeBoxes();
  openMap(d.h,'Harta din cod e încărcată'+(added?', cu '+added+(added===1?' nivel nou':' niveluri noi')+' în Nivelurile mele':'')+'. Ctrl+Z aduce înapoi harta de dinainte.');focusGame();};
// Nivelurile salvate între timp
function refreshSaves(){const s=JSON.stringify(loadSaves());if(s===JSON.stringify(SAVED))return;SAVED=JSON.parse(s);send('hdLevels',{levels:ownLevels()});changed();}
addEventListener('focus',refreshSaves);addEventListener('storage',e=>{if(e.key===SAVES)refreshSaves();});

// ---- Scurtăturile ----
function keyCmd(k){
  if(k==='test'){$('#test').click();return;}
  if(playing)return;
  if(k==='undo')undoIt();else if(k==='redo')redoIt();else if(k==='grid')toggleGrid();else if(k==='help')openHelp();
  else if(k==='esc'){if(sel){sel=null;changed();}else if(tool.t!=='sel')setTool('sel');}
  else if(k==='del')delSel();
  else if(k==='ter')setTool('ter');
  else if(TOOLS.some(t=>t.id===k)||PTS.some(p=>p.id===k))setTool(k);}
addEventListener('keydown',e=>{
  if(!codeBox.hidden||!helpBox.hidden){if(e.key==='Escape'){closeBoxes();focusGame();}return;}
  if(e.target.closest&&e.target.closest('input,textarea,select'))return;
  const c=e.ctrlKey||e.metaKey;
  const k=c?(e.code==='KeyZ'?(e.shiftKey?'redo':'undo'):e.code==='KeyY'?'redo':null)
    :({KeyV:'sel',KeyB:'road',KeyN:'sroad',KeyE:'erase',KeyF:'nodecor',KeyR:'ter',Digit1:'start',Digit2:'lvl',Digit3:'bonus',Digit4:'secret',Digit5:'cp',Digit6:'lock',KeyG:'grid',KeyT:'test',Escape:'esc',Delete:'del'})[e.code]||(e.key==='?'?'help':null);
  if(k){e.preventDefault();keyCmd(k);}});

// ---- Mesajele de la joc ----
addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||!e.data)return;const d=e.data;
  if(d.hdIcons){ICON=d.hdIcons;onIcons();}
  if(d.hdGame){GAME=Array.isArray(d.hdGame.list)?d.hdGame.list:[];GOLD_ALL=d.hdGame.gold|0;drawProps();}
  if(d.hdThumbs){Object.assign(THUMB,d.hdThumbs);$$('.lv[data-lv]').forEach(b=>{const s=THUMB[b.dataset.lv],img=b.querySelector('img');if(s&&img&&img.getAttribute('src')!==s)img.src=s;});}
  if(d.hdView){view=d.hdView;const p=view.state!=='edit';if(p!==playing){playing=p;syncUI();if(!p){status('Testul s-a oprit.');hover=null;}}drawMini();}
  if(d.hdPtr)onPtr(d.hdPtr);
  if(d.hdKey)keyCmd(d.hdKey);
  if(d.hdAuto)onAuto(d.hdAuto);
});
const sendTool=()=>send('hdTool',{tool});
frame.addEventListener('load',()=>{send('hdHello');send('hdLevels',{levels:ownLevels()});send('hdGrid',{v:gridOn});sendTool();send('hdMap',{h:resolved()});sendSel();focusGame();
  status('Alege o unealtă din stânga și desenează pe hartă. ? arată scurtăturile.',6000);});

// ---- Așezarea ----
function layout(){
  const r=mainEl.getBoundingClientRect(),mb=$('#mapbox').offsetHeight,sb=$('#statusbar').offsetHeight,gap=10,B=4;
  const aw=Math.floor(r.width)-B,ah=Math.floor(innerHeight-r.top-mb-sb-gap*2-14)-B;
  // Între 560 și 640 de pixeli din hartă pe lățime
  const k=Math.max(Math.min(ah/256,aw/560),aw/640),h=Math.max(100,Math.min(ah,Math.round(256*k))),w=Math.max(200,Math.min(aw,Math.round(h*640/256)));
  frame.style.width=w+B+'px';frame.style.height=h+B+'px';
  for(const id of ['#mapbox','#statusbar'])$(id).style.width=w+B+'px';
  drawMini();}
addEventListener('resize',layout);
// ---- Tooltipurile: data-tip = „Nume|Tastă|Ce face” ----
const tipEl=$('#tip');let tipT=0,tipFor=null;
function tipShow(el){
  const [t,k,d]=(el.dataset.tip||'').split('|');if(!t)return;
  tipEl.innerHTML='<b>'+esc(t)+'</b>'+(k?'<kbd>'+esc(k)+'</kbd>':'')+(d?'<span>'+esc(d)+'</span>':'');
  tipEl.hidden=false;const r=el.getBoundingClientRect(),w=tipEl.offsetWidth,h=tipEl.offsetHeight;
  let x=r.left+r.width/2-w/2,y=r.bottom+8;if(y+h>innerHeight-6)y=r.top-h-8;
  tipEl.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';tipEl.style.top=Math.max(6,y)+'px';}
const tipHide=()=>{clearTimeout(tipT);tipEl.hidden=true;};
document.addEventListener('pointerover',e=>{const el=e.target.closest?e.target.closest('[data-tip]'):null;if(el===tipFor)return;tipFor=el;tipHide();
  if(el&&e.pointerType!=='touch')tipT=setTimeout(()=>{if(tipFor===el&&el.isConnected)tipShow(el);},420);});
document.addEventListener('pointerdown',()=>{tipHide();tipFor=null;},true);
addEventListener('keydown',tipHide,true);
if(window.ResizeObserver){const ro=new ResizeObserver(()=>requestAnimationFrame(layout));ro.observe(mainEl.parentElement);ro.observe(document.querySelector('.bar'));}
buildPalette();fillPx(document);syncUI();layout();drawProps();
