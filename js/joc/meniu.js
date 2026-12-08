'use strict';
// ===== MENIUL =====
// Meniul principal și pagina de setări
const FS_OK=!!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
const isFS=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function toggleFS(){try{
  const d=document,el=d.documentElement;
  const p=isFS()?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
  if(p&&p.catch)p.catch(()=>{});
}catch(e){}}
// Setările
function settingsItems(){return [
  {label:'MUZICĂ',slider:{get:()=>G.music?G.musVol:0,set:v=>{G.musVol=v;G.music=v>0;}},act:()=>volStep(MENU.settings[0],1,true)},
  {label:'EFECTE SONORE',slider:{get:()=>G.sfx?G.sfxVol:0,set:v=>{G.sfxVol=v;G.sfx=v>0;}},act:()=>volStep(MENU.settings[1],1,true)},
  ...(FS_OK?[{label:'ECRAN COMPLET',val:isFS,act:toggleFS}]:[]),
  {label:'CONTROALE',sub:true,act:()=>openMenu('controls')},
  {label:'ÎNAPOI',act:()=>menuBack()}];}
// Sliderul de volum: o treaptă în sus / jos (Enter: în sus, apoi de la 0)
function volStep(it,d,wrap){const s=it.slider;let v=s.get()+d;if(wrap&&v>VOL_STEPS)v=0;s.set(Math.max(0,Math.min(VOL_STEPS,v)));saveSettings();applyAudio();}
// Click pe slider: treapta de sub mouse
function volClick(e,i,drag){const b=menuRects()[i],r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*cv.width-OXV)/KV,x0=b.x+b.w-VOL_W-8;
  if(x<x0-6&&!drag){volStep(b.it,1,true);return;}b.it.slider.set(Math.max(0,Math.min(VOL_STEPS,Math.round((x-x0)/VOL_SEG))));saveSettings();applyAudio();}
const VOL_SEG=6,VOL_W=VOL_STEPS*VOL_SEG;
// Meniul e deschis: pe ecranul de titlu sau pe pauză, în timpul jocului
const menuOn=()=>G.state==='title'||(G.state==='play'&&G.paused&&!TEST);
function pauseOpen(){G.paused=true;sfx.pause();applyAudio();openMenu('pause');}
function pauseClose(){G.paused=false;sfx.pause();applyAudio();}
function toMainMenu(){if(G.custRun){custBack();return;}G.paused=false;applyAudio();G.state='title';stopSong();playSong('title');openMenu('main');}
function openMenu(m,sel=0){if(m==='settings')MENU.settings=settingsItems();G.menu=m;G.sel=sel;G.hover=-1;}
// Paginile meniului: principal → SETĂRI → CONTROALE
const MENU={
  main:[
    {label:'JOACĂ',act:()=>newGame()},
    {label:'NIVELURILE MELE',act:()=>openMine()},
    {label:'EDITOR',act:()=>{location.href='editor.html';}},
    {label:'SETĂRI',sub:true,act:()=>openMenu('settings')},
    {label:'PENE',badge:'pene',act:()=>openBook()},
    {label:'CURCANI',badge:'custi',act:()=>openMenu('custi')},
    {label:'ACHIEVEMENTS',badge:'ach',act:()=>{G.achPage=0;openMenu('ach');}},
    {label:'CHANGELOG',badge:'news',act:()=>{G.newsY=G.newsTo=0;openMenu('news');}}],
  news:[
    {label:'ÎNAPOI',act:()=>menuBack()}],
  settings:[],   // vezi settingsItems
  // Pauza din joc (ESC)
  pause:[
    {label:'CONTINUĂ',act:()=>pauseClose()},
    {label:'REIA NIVELUL',act:()=>{G.cp=null;startLevel();}},
    {label:'SETĂRI',sub:true,act:()=>openMenu('settings')},
    {label:'IEȘI LA MENIU',act:()=>toMainMenu()}],
  controls:[
    {label:'ÎNAPOI',act:()=>menuBack()}],
  pene:[
    {label:'ÎNAPOI',act:()=>menuBack()}],
  custi:[
    {label:'ÎNAPOI',act:()=>menuBack()}],
  mine:[],   // vezi openMine
  // Pagina ACHIEVEMENTS: cartonașele, ÎNAPOI, săgețile paginilor
  ach:ACH.map(a=>({label:a.name,ach:a.id,info:true,act:()=>{}})).concat([{label:'ÎNAPOI',act:()=>menuBack()},
    {label:'<',pg:-1,act:()=>{}},{label:'>',pg:1,act:()=>{}}]),
};
const mainIx=l=>Math.max(0,MENU.main.findIndex(it=>it.label===l));
// CHANGELOG: ce aduce fiecare versiune, cea mai nouă prima
const NEWS=[
  {t:'VERSIUNEA 1.3.2',cats:[{c:'LEGENDA',items:['Pagina PENE DE AUR e acum o carte veche','Fiecare nivel are o pagină, cu penele lui','Strângi toate cele 3 pene și afli ce scrie pe pagină','Pagina nouă se scrie singură, literă cu literă','Curcanul de aur se pornește din ultima foaie a cărții','Pe dosul copertei, un desen vechi','Cartea stă pe o masă veche, în lumină de lumânare','Intri la carte ca pe ușa cafenelei','La carte cântă muzica poveștii','Panglica te duce la ultima foaie și înapoi la prima','Răsfoiești dând clic pe pagini: colțul se îndoaie sub mouse','Pe masă: paie și grăunțe aruncate','Ultima pagină, când le ai pe toate']},{c:'MOȘ CURCAN',items:['La cafenea îți spune, câte puțin, povestea lui']},{c:'TRAISTA',items:['Ai deja o putere? Cea nouă intră în traistă']},{c:'POARTA',items:['Contează unde ajunge mijlocul curcanului','La final de nivel, cartonașul așteaptă să apeși ENTER']},{c:'MENIU',items:['Butonul LEGENDA, cu o carte','CHANGELOG stă în dreapta, cu versiunea sub el']}]},
  {t:'VERSIUNEA 1.3.1',cats:[{c:'POVESTE',items:['Povestea lui Meso, la început, în 6 cadre ilustrate','Muzică nouă pentru poveste','ESC sare peste poveste']},{c:'ECRAN',items:['Jocul umple tot ecranul, fără benzi negre']},{c:'PEȘTERA',items:['Sclipiri de diamant ies din intrarea în peșteră']},{c:'MECANICI',items:['Orice mob atins cu picioarele e turtit','Fermierul sare mai normal']},{c:'SUNETE',items:['Melodiile scurte se aud și cu muzica oprită']},{c:'ACHIEVEMENTS',items:['Mesajul vine din dreapta, jos']},{c:'REPARAȚII',items:['Butonul ÎNAPOI e mereu în același loc','MesoCafé: fără mobi și bănuți în cafenea']}]},
  {t:'VERSIUNEA 1.3',cats:[{c:'NIVELURI',items:['Două niveluri noi: dealurile cu vânt și peștera lungă','Nivelurile 1 și 2, refăcute','Jocul are acum 7 niveluri și bonusul']},{c:'CURCANII PRINȘI',items:['Nenea Penel și Nenea Țepoșel s-au mutat în nivelurile noi']},{c:'PENE DE AUR',items:['21 de pene de aur de găsit']},{c:'MESAJE',items:['Controale noi, mai clare','Cheia ștearsă când nu mai e nimic de eliberat']}]},
  {t:'VERSIUNEA 1.2.9',cats:[{c:'TRAISTA',items:['Ce câștigi la MesoCafé intră în traistă','O putere pe care o ai deja intră și ea în traistă','SHIFT: puterea din traistă pică din cer']},{c:'FINAL',items:['Poartă de final cu clopot','Cu cât treci mai sus, cu atât mai multe puncte']},{c:'CURCANII PRINȘI',items:['Curcanul eliberat îți dă o pană norocoasă','Pana te apără de o lovitură']},{c:'EDITOR',items:['La Test: pana norocoasă și traista']}]},
  {t:'VERSIUNEA 1.2.8',cats:[{c:'PUTERI',items:['Puterea de foc vine acum dintr-un ardei iute','Când iei o putere, îi vezi numele']},{c:'PEȘTERA',items:['Peștera poate fi lungă până la 300 de pătrate','Peștera urcă și ea un ecran în sus, ca afară','Țurțurii cad și pe mobi și îi omoară']},{c:'EDITOR',items:['Alegi ce iese din blocul cu putere, mic sau mare','Cafeneaua se pune și pe dealuri','Decor și țepi și în partea de sus a peșterii','Editorul nu se mai blochează când pui ceva']},{c:'REPARAȚII',items:['Cu păpădia, ↓ în curent se oprește cu săritura','Nu mai dai cu capul în tavan la nesfârșit','Pământul se lipește frumos de blocuri','Harta mică fără dungi']}]},
  {t:'VERSIUNEA 1.2.7',cats:[{c:'PUTERI',items:['Putere nouă: păpădia, din blocul alb','Curcanul aviator planează cât ții săritura','Lovitura în pământ face o rafală de vânt']},{c:'EDITOR',items:['Blocul cu păpădie, la Bloc cu putere','Forma aviator, în Test','Curent de aer, în orice direcție']},{c:'REPARAȚII',items:['Țurțurii nu mai cad prin cărămizi și blocuri','Blocul de foc se sparge și de sus','Cărămizile se sparg fără sacadare']}]},
  {t:'VERSIUNEA 1.2.6.1',cats:[{c:'ANIMAȚII',items:['Curcanul se întinde puțin când sare','Și se turtește ușor când aterizează']},{c:'EDITOR',items:['„De aici”: alegi pe hartă unde pornești']}]},
  {t:'VERSIUNEA 1.2.6',cats:[{c:'MUZICĂ',items:['Temă nouă, veselă, în meniul de start','Ziua, noaptea, boss-ul și iarna, pe tema nouă','Iarna sună de Crăciun','Toate piesele la același volum']},{c:'SETĂRI',items:['Slider pentru muzică și pentru sunete']},{c:'NIVELURI',items:['Nivelurile 1 și 2 refăcute']},{c:'MOBI',items:['Bomba are mers nou și clipește','Fitilul arde până explodează']},{c:'ANIMAȚII',items:['Explozie nouă, cu urmă pe jos']},{c:'SUNETE',items:['Sunete noi la butoane']},{c:'REPARAȚII',items:['MesoCafe stă în fața dealurilor']}]},
  {t:'VERSIUNEA 1.2.5.2',cats:[{c:'MOBI',items:['Cârtița are codiță și mers nou, mai liniștit','Fermierul și ucenicul nu mai alunecă pe iarbă']},{c:'ANIMAȚII',items:['Curcanul are mers nou, ca o pasăre','Mobii arată mai bine când îi turtești','Furca cade, găleata se răstoarnă']},{c:'EDITOR',items:['Iconița cârtiței are târnăcop']},{c:'REPARAȚII',items:['Furca nu mai rămâne la picioare la atac']}]},
  {t:'VERSIUNEA 1.2.5.1',cats:[{c:'MOBI',items:['Mob nou în editor: ratonul, aruncă cu gunoaie','Fermierii nu mai văd prin dealuri','Dacă li se pare că te-au văzut, vin să vadă']},{c:'NIVELURI',items:['Cârtițe miner în peșteri']},{c:'EDITOR',items:['Hitbox-ul arată cât văd mobii']}]},
  {t:'VERSIUNEA 1.2.5',cats:[{c:'EDITOR',items:['Nivelurile pot urca încă un ecran în sus','Camera urcă după curcan peste rândul 0','Poți desena și sub nivel, ce se vede la dialog']},{c:'MOBI',items:['Ucenicul și fermierul au mers nou','Hitbox-uri mai mici, mai corecte','Cârtița merge și sapă doar când trebuie']},{c:'GRAFICĂ',items:['Textele cu puncte sunt mai mici','Felinarele au un galben mai deschis','Blocurile lovite de sus se lasă în jos']}]},
  {t:'VERSIUNEA 1.2.4.1',cats:[{c:'ANIMAȚII',items:['Curcanul are acum o animație de fugă','Lovitura în pământ: aterizează în fund']}]},
  {t:'VERSIUNEA 1.2.4',cats:[{c:'MOBI',items:['Ucenicul speriat scapă găleata cu un bănuț','Mobul cu cheia strălucește','În peșteră, fermierii văd doar cu felinarul','Cârtița rănește doar când e afară pe jumătate']},{c:'GRAFICĂ',items:['Fermierul și ucenicul, desenați din profil','Haine texturate și mers mai bun','Fermierul se miră când te vede','Stalactitele stau pe tavan și sub platforme','Intrarea în peșteră se vede mai bine']},{c:'MECANICI',items:['Ieși din peșteră și pe gaura de intrare','Camera se întoarce cu întârziere, mai lin']},{c:'EDITOR',items:['Puțurile peșterii au înălțime reglabilă']},{c:'CAFENEA',items:['Ceștile încep de la masă','La blocuri cânți liber; muzica mai încet','Premiu doar după toate rundele']},{c:'REPARAȚII',items:['Minor bug fixes']}]},
  {t:'VERSIUNEA 1.2.3.1',cats:[{c:'MECANICI',items:['Curcanul pornește și se oprește lin','Te ajută la colțuri și la margini','Camera arată mai mult în față','Gheața e mai alunecoasă','Viață nouă la 100 de bănuți']},{c:'EDITOR',items:['Pointer și Mutare într-o singură unealtă']},{c:'REPARAȚII',items:['Minor bug fixes']}]},
  {t:'VERSIUNEA 1.2.3',cats:[{c:'MOBI',items:['Noaptea, unii fermieri dorm lângă felinar','Zgomotul și lumina îi trezesc','Ucenicii fug de bombe','Fermierii coboară de pe blocuri']}]},
  {t:'VERSIUNEA 1.2.2',cats:[{c:'MOBI',items:['Mob nou: cârtița miner, în editor','Felinarele nu mai văd prin pereți']},{c:'SUNET',items:['Sunetele de departe se aud mai încet']}]},
  {t:'VERSIUNEA 1.2.1',cats:[{c:'CAFENEA',items:['Mini-jocuri: Ghicește ceșcuța, Blocurile lui Moș','Fiecare cafenea are alt mini-joc']},{c:'NIVELURI',items:['Blocuri de foc și de gheață','Deșertul are acum și ziua']}]},
  {t:'VERSIUNEA 1.2',cats:[{c:'EDITOR',items:['Editor de niveluri și Nivelurile mele','Povești de până la 10 niveluri','Cod de partajare, pentru prieteni']}]}];
// Chenarul listei și cât se derulează
const NEWS_BOX={get w(){return Math.min(W-24,440);},get x(){return Math.round((W-this.w)/2);},y:44,h:154},NEWS_TITLE=15,NEWS_CAT=11,NEWS_ROW=12,NEWS_GAP=9;
const newsH=()=>NEWS.reduce((h,g)=>h+NEWS_TITLE+g.cats.reduce((k,c)=>k+NEWS_CAT+c.items.reduce((n,t)=>n+newsWrap(t).length,0)*NEWS_ROW+3,0)+NEWS_GAP,8);
// Rândurile lungi se rup pe cuvinte, înainte de bara de derulare
function newsWrap(t){const mx=Math.floor((NEWS_BOX.w-42)/6),out=[];let l='';
  for(const w of t.split(' ')){if(l&&[...(l+' '+w)].length>mx){out.push(l);l=w;}else l=l?l+' '+w:w;}out.push(l);return out;}
function newsScroll(d){G.newsTo=clamp((G.newsTo||0)+d,0,Math.max(0,newsH()-NEWS_BOX.h));}
cv.addEventListener('wheel',e=>{if(menuOn()&&G.menu==='news'){e.preventDefault();newsScroll(Math.sign(e.deltaY)*24);}},{passive:false});
// Pe telefon: tragi lista cu degetul
{let ly=null;
  cv.addEventListener('pointerdown',e=>{ly=menuOn()&&G.menu==='news'?e.clientY:null;});
  cv.addEventListener('pointermove',e=>{if(ly===null||!(menuOn()&&G.menu==='news'))return;const k=H/cv.getBoundingClientRect().height;newsScroll((ly-e.clientY)*k);G.newsY=G.newsTo;ly=e.clientY;});
  addEventListener('pointerup',()=>{ly=null;});}
const newsBadgeRect=()=>({x:W-4-74,y:H-19,w:74,h:15});
// Înapoi: o pagină mai sus
function menuBack(){
  if(G.menu==='controls')openMenu('settings',MENU.settings.findIndex(it=>it.label==='CONTROALE'));
  else if(G.menu==='settings')openMenu(G.state==='play'?'pause':'main',G.state==='play'?2:mainIx('SETĂRI'));
  else if(G.menu==='mine')openMenu('main',mainIx('NIVELURILE MELE'));
  else if(G.menu==='pause')pauseClose();
  else if(G.menu==='pene')bookFade(()=>{playSong('title');openMenu('main',0);});   // ca la ușa cafenelei
  else if(G.menu==='custi'||G.menu==='ach'||G.menu==='news')openMenu('main',0);
}
// Unde stă fiecare buton, în pixeli de joc
// Insignele de jos, în dreapta recordului: PENE, ACHIEVEMENTS
const BADGE_W=50;   // PENE și ACHIEVEMENTS: doar iconița și numărul
const GOLD_W=65;   // LEGENDA: cartea și cuvântul
const goldBadgeRect=()=>({x:106+(BADGE_W+4)*2,y:H-19,w:GOLD_W,h:15});
const cageBadgeRect=()=>({x:106+BADGE_W+4,y:H-19,w:BADGE_W,h:15,s:cageFound()+'/'+cageTotal()});
const BACK_Y=H-19;   // ÎNAPOI: mereu jos, în dreptul butonului de sunet
function menuRects(){
  const m=G.menu,items=MENU[m],h=15;
  if(m==='ach')return achRects(items);
  if(m==='mine')return mineRects(items);
  if(m==='pene')return bookRects(items);
  const L=m==='main'?{w:112,gap:3,y0:98}:m==='settings'?{w:168,gap:4,y0:76}:m==='pause'?{w:120,gap:5,y0:78}:m==='pene'?{w:96,gap:0,y0:168}:m==='custi'?{w:96,gap:0,y0:186}:m==='news'?{w:96,gap:0,y0:204}:{w:96,gap:0,y0:156};
  return items.map((it,i)=>it.badge?Object.assign({it},it.badge==='ach'?achBadgeRect():it.badge==='news'?newsBadgeRect():it.badge==='custi'?cageBadgeRect():goldBadgeRect())
    :{it,x:W/2-L.w/2,y:it.label==='ÎNAPOI'?BACK_Y:L.y0+i*(h+L.gap),w:L.w,h});
}
function menuHit(e){
  const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*cv.width-OXV)/KV,y=((e.clientY-r.top)/r.height*cv.height-OYV)/KV;
  return menuRects().findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
}
function menuPick(i){if(BOOK.tr)return;const it=MENU[G.menu][i];if(it.bk){bookStep(it.bk);return;}if(it.pg){achFlip(it.pg,0,false);return;}if(!it.badge)G.sel=i;if(it.info){sfx.tick();return;}it.act();if(!it.rib)sfx.click();}
// Mouse-ul peste un buton
function menuHover(i){G.hover=i;const it=MENU[G.menu][i];if(it&&!it.badge&&!it.pg)G.sel=i;}
function menuKey(code){
  if(BOOK.tr)return;   // în timpul trecerii
  if(G.menu==='ach'&&code.startsWith('Arrow')){achMenuKey(code);return;}
  if(G.menu==='pene'&&(code==='ArrowUp'||code==='ArrowDown'))return;   // în carte: doar ← →
  if(G.menu==='pene'&&(code==='ArrowLeft'||code==='ArrowRight'||code==='Enter'||code==='Space')){bookKey(code);return;}   // răsfoiești
  if(G.menu==='news'&&(code==='ArrowUp'||code==='ArrowDown')){newsScroll(code==='ArrowUp'?-24:24);return;}   // derulează lista
  if(code==='KeyP'&&G.state==='play'){pauseClose();return;}   // P: înapoi în joc, din orice pagină
  // Săgețile trec doar prin butoanele obișnuite
  const idx=MENU[G.menu].map((it,i)=>it.badge?-1:i).filter(i=>i>=0),n=idx.length;
  if(code==='ArrowUp'||code==='ArrowDown'){const k=Math.max(0,idx.indexOf(G.sel));G.sel=idx[(k+(code==='ArrowUp'?-1:1)+n)%n];sfx.tick();}
  else if(code==='Enter'||code==='Space')menuPick(G.sel);
  else if((code==='ArrowLeft'||code==='ArrowRight')&&MENU[G.menu][G.sel].slider){volStep(MENU[G.menu][G.sel],code==='ArrowLeft'?-1:1,false);sfx.tick();}
  else if((code==='ArrowLeft'||code==='ArrowRight')&&MENU[G.menu][G.sel].val)menuPick(G.sel);
  else if(code==='Escape'||code==='Backspace')menuBack();
}

// ---- NIVELURILE MELE: nivelurile salvate în editor (curcan_niveluri) ----
function custSaves(){try{const a=JSON.parse(localStorage.getItem('curcan_niveluri')||'[]');return Array.isArray(a)?a.filter(s=>s&&s.id&&s.L):[];}catch(e){return [];}}
function openMine(sel=0){
  const stories=custStories().map(s=>({label:String(s.name||'POVESTEA MEA').toUpperCase().slice(0,24),story:s,act:()=>playStory(s)}));
  MENU.mine=stories.concat(custSaves().map(s=>({label:String(s.name||'FĂRĂ NUME').toUpperCase().slice(0,24),lvl:s,act:()=>playCustom(s)}))
    .concat([{label:'^',scroll:-1,badge:'arrow',act:()=>mineScroll(-1)},{label:'v',scroll:1,badge:'arrow',act:()=>mineScroll(1)},
      {label:'EDITOR',act:()=>{location.href='editor.html';}},{label:'ÎNAPOI',act:()=>menuBack()}]));
  G.mineTop=0;openMenu('mine',sel<MENU.mine.length&&!MENU.mine[sel].badge?sel:MENU.mine.findIndex(it=>it.label==='EDITOR'));
}
// Rândurile nivelurilor (câte 8), săgețile din dreapta, EDITOR și ÎNAPOI jos
const MINE_VIS=8;
function mineRects(items){
  const nl=items.filter(mineRow).length,off={hidden:true,x:-999,y:-999,w:0,h:0};
  if(G.sel<nl){if(G.sel<G.mineTop)G.mineTop=G.sel;if(G.sel>=G.mineTop+MINE_VIS)G.mineTop=G.sel-MINE_VIS+1;}
  G.mineTop=clamp(G.mineTop||0,0,Math.max(0,nl-MINE_VIS));
  return items.map((it,i)=>{
    if(mineRow(it)){const k=i-G.mineTop;return k>=0&&k<MINE_VIS?{it,x:W/2-120,y:42+k*18,w:240,h:15}:Object.assign({it},off);}
    if(it.scroll)return nl>MINE_VIS?{it,x:W/2+124,y:it.scroll<0?42:42+(MINE_VIS-1)*18,w:15,h:15}:Object.assign({it},off);
    return {it,x:it.label==='EDITOR'?W/2-102:W/2+4,y:BACK_Y,w:98,h:15};
  });
}
function mineScroll(d){
  const nl=MENU.mine.filter(mineRow).length;if(nl<=MINE_VIS)return;
  G.mineTop=clamp((G.mineTop||0)+d*4,0,nl-MINE_VIS);if(G.sel<nl)G.sel=clamp(G.sel,G.mineTop,G.mineTop+MINE_VIS-1);
}
cv.addEventListener('wheel',e=>{if(menuOn()&&G.menu==='mine'){e.preventDefault();mineScroll(Math.sign(e.deltaY));}},{passive:false});
// Joci un nivel salvat: 3 vieți, 300 de secunde, scor; nimic nu intră în progresul jocului
function playCustom(s){
  let L=null;try{L=edNorm(s.L);}catch(e){}if(!L)return;
  G.story=null;CUSTOM.bonus=false;
  G.stash=null;G.secretLv=-1;G.secretNow=null;  G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;G.lives=3;G.score=0;G.coins=0;G.cp=null;G.slotUsed=null;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.tip=null;G.underOpen=-1;
  G.fullRun=false;G.runDeaths=0;G.god=false;G.cageRun=false;
  edUse(L);G.level=CUSTOM_IX;G.custRun=true;G.custId=s.id;stopSong();toIntro(true);
}
// Gata (terminat sau fără vieți): înapoi în listă, pe nivelul jucat
function custBack(){
  G.paused=false;applyAudio();G.custRun=false;G.story=null;CUSTOM.bonus=false;G.state='title';stopSong();playSong('title');
  const id=G.custId;openMine();const i=MENU.mine.findIndex(it=>(it.lvl||it.story)&&(it.lvl||it.story).id===id);if(i>=0)G.sel=i;
}
const custName=()=>(CUSTOM.L&&CUSTOM.L.name)||'NIVELUL TĂU';
// Rândurile listei: niveluri și povești
const mineRow=it=>!!(it.lvl||it.story);
function custStories(){try{const a=JSON.parse(localStorage.getItem('curcan_povesti')||'[]');return Array.isArray(a)?a.filter(s=>s&&s.id&&Array.isArray(s.items)&&s.items.length):[];}catch(e){return [];}}
// O poveste: nivelurile pe rând, cu aceleași vieți; puterile trec mai departe, ca în jocul principal
function playStory(s){
  const items=[];for(const it of s.items.slice(0,10)){let L=null;try{L=edNorm(it.L);}catch(e){}if(L)items.push({L,bonus:!!it.bonus});}
  if(!items.length)return;
  G.story={id:s.id,name:String(s.name||'POVESTEA MEA').toUpperCase(),items};G.custId=s.id;G.custRun=true;
  storyRestart();
}
// De la primul nivel: 3 vieți, scor zero (și după ce pierzi toate viețile)
function storyRestart(){
  G.stash=null;G.secretLv=-1;G.secretNow=null;  G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;G.lives=3;G.score=0;G.coins=0;G.tip=null;G.fullRun=false;G.runDeaths=0;G.god=false;G.cageRun=false;
  stopSong();storyLevel(0);
}
function storyLevel(i){
  const it=G.story.items[i];G.storyIdx=i;
  G.cp=null;G.slotUsed=null;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.underOpen=-1;   // totul de la zero, ca la un nivel nou
  edUse(it.L);CUSTOM.bonus=it.bonus;G.level=CUSTOM_IX;toIntro(true);
}
// „NIVEL 2” sau „BONUS”: bonusurile nu se numără
const storyNum=()=>G.story.items.slice(0,G.storyIdx+1).filter(x=>!x.bonus).length;
const storyTag=()=>G.story.items[G.storyIdx].bonus?'BONUS':'NIVEL '+storyNum();
