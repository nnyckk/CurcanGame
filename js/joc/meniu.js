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
const menuOn=()=>G.state==='title'||(G.state==='play'&&G.paused&&(!TEST||G.mapRun));   // harta din editor: cu meniul de pauză
function pauseOpen(){G.paused=true;sfx.pause();applyAudio();openMenu(G.race?'rpause':'pause');}   // în cursă: jocul merge mai departe
function pauseClose(){G.paused=false;sfx.pause();applyAudio();}
function toMainMenu(){if(G.custRun){custBack();return;}G.paused=false;applyAudio();G.state='title';stopSong();playSong('title');openMenu('main');}
function openMenu(m,sel=0){if(typeof contInputsOff==='function')contInputsOff();if(m==='settings')MENU.settings=settingsItems();G.menu=m;G.sel=sel;G.hover=-1;}
// Paginile meniului: principal → SETĂRI → CONTROALE
const MENU={
  main:[
    {label:'JOACĂ',act:()=>openMenu('joaca')},
    {label:'EDITOR',act:()=>{location.href='editor.html';}},
    {label:'SETĂRI',sub:true,act:()=>openMenu('settings')},
    {label:'PENE',badge:'pene',act:()=>openBook()},
    {label:'CURCANI',badge:'custi',act:()=>openMenu('custi')},
    {label:'ACHIEVEMENTS',badge:'ach',act:()=>{G.achPage=0;openMenu('ach');}},
    {label:'CHANGELOG',badge:'news',act:()=>{G.newsY=G.newsTo=0;openMenu('news');}},
    {label:'CONT',badge:'cont',act:()=>contOpen()}],
  // JOACĂ: povestea, multiplayer (încă nu), nivelurile tale
  joaca:[
    {label:'POVESTE',act:()=>newGame()},
    {label:'MULTIPLAYER',off:()=>!CLOUD.on,act:()=>mpOpen()},
    {label:'NIVELURILE MELE',act:()=>openMine()},
    {label:'ÎNAPOI',act:()=>menuBack()}],
  news:[
    {label:'ÎNAPOI',act:()=>menuBack()}],
  settings:[],   // vezi settingsItems
  // Pauza din joc (ESC)
  pause:[
    {label:'CONTINUĂ',act:()=>pauseClose()},
    {label:'REIA NIVELUL',act:()=>{G.cp=null;startLevel();}},
    {label:'SETĂRI',sub:true,act:()=>openMenu('settings')},
    {get label(){return G.mapRun?'ÎNAPOI PE HARTĂ':'IEȘI LA MENIU';},act:()=>G.mapRun?mapBack():toMainMenu()}],   // povestea: nivelul nu se socotește, viețile rămân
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
  {t:'VERSIUNEA 1.6.8.1',cats:[{c:'CURSA',items:['Clasamentul (Tab) stă pe mijlocul ecranului','Fundalul numelor din stânga sus le cuprinde întregi']},{c:'CONT',items:['Mesaj mai scurt când intri în multiplayer fără cont','Mesajele lungi din cont se scriu mic, să încapă']}]},
  {t:'VERSIUNEA 1.6.8',cats:[{c:'CURSA',items:['Enter: scrii în chat în timpul cursei','Mesajele apar mic, jos în stânga, apoi dispar','Ții apăsat Tab: clasamentul cu trofee, mobi, puncte, ping','Țurțurii din peșteră cad la fel la toți']},{c:'CAMERA',items:['Chatul are bară de scroll: citești mesajele vechi','Mesaj mai clar când intri fără cont']},{c:'EDITOR',items:['Checkpointul se pune oriunde: deal, bloc, scândură','Perimetru verde unde se poate pune, roșu unde nu','Rândurile de sub nivel nu mai au găuri']},{c:'GRAFICĂ',items:['Tunelul și dealurile din spate se văd după țepi','La fel după scânduri, blocuri și blocul lovit','Steagurile și finalul stau în fața tunelului']},{c:'PUNCTE',items:['Mobii morți singuri nu mai dau puncte','Puncte doar dacă i-ai omorât tu']}]},
  {t:'VERSIUNEA 1.6.7',cats:[{c:'CAMERA',items:['Clic pe cod: copiezi linkul camerei, pe telefon îl trimiți','Cine deschide linkul intră direct în cameră, după ce intră în cont','Butonul SUNT GATA: gazda pornește doar când toți sunt gata','Auzi când intră sau iese cineva din cameră','O cupă lângă nume pentru fiecare cursă câștigată în cameră','Nivelurile din cursă au numele corecte: FERMA 1 și FERMA 2','Fereastra nivelului arată peștera ca o peșteră, iar la lac curcanul sare peste iazuri cu rațe și nuferi','Nivelul bonus nu mai e în cursă']},{c:'CHAT',items:['Scrii mesaje în cameră, până la 40 de litere','Enter trimite mesajul, până la 5 la rând, apoi o pauză scurtă','Numele apare în culoarea jucătorului']}]},
  {t:'VERSIUNEA 1.6.5',cats:[{c:'LUMEA COMUNĂ',items:['În cursă sunteți toți în aceeași lume: aceiași mobi, bănuți și blocuri','Bănuțul, blocul sau puterea sunt ale celui care ajunge primul','Platformele merg la fel la toți, iar gheața crapă și sub ceilalți','Auzi ce fac ceilalți (blocuri, bănuți, sărituri, mobi), tot mai încet cu distanța','Ceilalți curcani se mișcă mai lin']},{c:'CLASAMENT',items:['La final: cel mai rapid, mobi, bănuți, puncte și încurcături','Campion e cel care câștigă cele mai multe']},{c:'CAMERA',items:['Fiecare își alege culoarea, din 6, cu clic pe pătratul lui','Ping-ul fiecărui jucător, lângă nume']},{c:'AVATAR',items:['Pe taburi: CAP, HAINE și PENE','Joben, pălărie de paie, pălărie cu floare, monoclu, mustață și pai','La gât: fular, fular gros sau papion','Haina: tricou, cu nasturi sau cu dungi, umbrită','Culoarea capului și a aripii, aceleași culori peste tot','Butoanele RESET și RANDOM']},{c:'MENIU',items:['Butoanele se aprind doar cât ții mouse-ul pe ele','Pământul ajunge până jos pe orice ecran']}]},
  {t:'VERSIUNEA 1.6',cats:[{c:'AVATAR',items:['Îți faci curcanul tău pentru multiplayer: MULTIPLAYER → AVATAR','Pălării: șapcă, căciulă cu moț și coroană','Ochelari rotunzi sau de soare, culoarea cozii și a tricoului','Cu toate penele de aur poți fi curcan de aur și în multiplayer','Avatarul se salvează în cont; în poveste rămâi Meso']},{c:'MULTIPLAYER',items:['Ceilalți jucători se văd cu avatarul lor','Cursa se termină și când gazda e pe alt tab','Meniul de multiplayer, mai frumos']}]},
  {t:'VERSIUNEA 1.5',cats:[{c:'MULTIPLAYER',items:['Cursă online: până la 4 jucători, pe același nivel','Faci o cameră și le dai prietenilor codul de 4 litere','Fiecare curcan are culoarea lui și numele deasupra capului','Gazda alege nivelul și pornește cursa: 3, 2, 1, START!','Cine ajunge primul la final câștigă; la sfârșit, clasamentul']},{c:'ÎNCURCĂTURI',items:['Sari pe capul altuia: e turtit și amețit','Pana de foc îl arde, cea de gheață îl îngheață','Rafala aviatorului îl aruncă înapoi','Cine e lovit pierde puterea și timp, dar nu moare']}]},
  {t:'VERSIUNEA 1.4.1',cats:[{c:'MENIU',items:['Meniul principal: doar JOACĂ, EDITOR și SETĂRI','JOACĂ deschide POVESTE, MULTIPLAYER și NIVELURILE MELE','MULTIPLAYER vine în curând']}]},
  {t:'VERSIUNEA 1.4',cats:[{c:'CONT',items:['Îți poți face cont, cu email și parolă','Progresul se salvează în cont și îl ai pe orice calculator','Nivelurile și poveștile tale din editor urcă și ele în cont','Contul e opțional: fără cont joci ca până acum','Un cont nou pornește de la început','Când ieși din cont, revine progresul jucat fără cont']},{c:'MENIU',items:['Butonul LOG IN, sus în dreapta (MY ACCOUNT când ești logat)']},{c:'POVESTE',items:['Povestea de la început apare doar la primul joc']}]},
  {t:'VERSIUNEA 1.3.4',cats:[{c:'POVESTE',items:['Un final secret, pentru cine găsește tot','Un achievement secret nou']},{c:'BOSS',items:['Penele de foc îl ard pe Fermierul-Șef','Bară de foc sub inimile boss-ului']},{c:'MECANICI',items:['Mobii aruncați în apă cu rafala dau puncte']},{c:'GRAFICĂ',items:['Nivelurile vechi au pământ și apă până jos','Aviatorul de aur își păstrează geaca','Pagina CONTROALE: tastele ca pe tastatură, pe grupe','Textele se desenează mai repede']},{c:'SUNET',items:['Muzica meniului intră încet']},{c:'REPARAȚII',items:['Ghilimelele se văd în texte','La final de nivel, curcanul strânge aripile','Minor bug fixes']}]},
  {t:'VERSIUNEA 1.3.3',cats:[{c:'MESOCAFÉ',items:['Mini-joc nou: Prinde șoricelul, în 10 secunde','Mini-joc nou: Cald sau rece, cu 3 încercări','Moș alege la întâmplare dintre toate cele 5 mini-jocuri','Prinzi șoricelul și scapă premiul pe jos','La Cald sau rece, premiul se vede pe bloc','Păpădia se poate câștiga și ea','Când pierzi, Moș îți spune ce n-a mers']},{c:'EDITOR',items:['Cele două mini-jocuri noi se pot alege la cafenea']},{c:'NIVEL TERMINAT',items:['Cartonașul așteaptă să apeși ENTER, ca să ai timp să citești']}]},
  {t:'VERSIUNEA 1.3.2',cats:[{c:'LEGENDA',items:['Pagina PENE DE AUR e acum o carte veche','Fiecare nivel are o pagină, cu penele lui','Strângi toate cele 3 pene și afli ce scrie pe pagină','Pagina nouă se scrie singură, literă cu literă','Curcanul de aur se pornește din ultima foaie a cărții','Pe dosul copertei, un desen vechi','Cartea stă pe o masă veche, în lumină de lumânare','Intri la carte ca pe ușa cafenelei','La carte cântă muzica poveștii','Panglica te duce la ultima foaie și înapoi la prima','Răsfoiești dând clic pe pagini: colțul se îndoaie sub mouse','Pe masă: paie și grăunțe aruncate','Ultima pagină, când le ai pe toate']},{c:'MOȘ CURCAN',items:['La cafenea îți spune, câte puțin, povestea lui']},{c:'TRAISTA',items:['Ai deja o putere? Cea nouă intră în traistă']},{c:'POARTA',items:['Contează unde ajunge mijlocul curcanului']},{c:'MENIU',items:['Butonul LEGENDA, cu o carte','CHANGELOG stă în dreapta, cu versiunea sub el']}]},
  {t:'VERSIUNEA 1.3.1',cats:[{c:'POVESTE',items:['Povestea lui Meso, la început, în 6 cadre ilustrate','Muzică nouă pentru poveste','ESC sare peste poveste']},{c:'ECRAN',items:['Jocul umple tot ecranul, fără benzi negre']},{c:'PEȘTERA',items:['Sclipiri de diamant ies din intrarea în peșteră']},{c:'MECANICI',items:['Orice mob atins cu picioarele e turtit','Fermierul sare mai normal']},{c:'SUNETE',items:['Melodiile scurte se aud și cu muzica oprită']},{c:'ACHIEVEMENTS',items:['Mesajul vine din dreapta, jos']},{c:'REPARAȚII',items:['Butonul ÎNAPOI e mereu în același loc','MesoCafé: fără mobi și bănuți în cafenea']}]},
  {t:'VERSIUNEA 1.3',cats:[{c:'NIVELURI',items:['Două niveluri noi: dealurile cu vânt și peștera lungă','Nivelurile 1 și 2, refăcute','Jocul are acum 7 niveluri și bonusul']},{c:'CURCANII PRINȘI',items:['Nenea Penel și Nenea Țepoșel s-au mutat în nivelurile noi']},{c:'PENE DE AUR',items:['21 de pene de aur de găsit']},{c:'MESAJE',items:['Controale noi, mai clare','Cheia ștearsă când nu mai e nimic de eliberat']}]}];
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
  else if(G.menu==='mine')openMenu('joaca',MENU.joaca.findIndex(it=>it.label==='NIVELURILE MELE'));
  else if(G.menu==='joaca')openMenu('main',mainIx('JOACĂ'));
  else if(G.menu==='pause')pauseClose();
  else if(G.menu==='pene')bookFade(()=>{playSong('title');openMenu('main',0);});   // ca la ușa cafenelei
  else if(G.menu==='custi'||G.menu==='ach'||G.menu==='news')openMenu('main',0);
  else if(G.menu==='cont')contBack();
  else if(G.menu in MP_CW)mpBack();   // paginile de multiplayer
  else if(G.menu==='rpause')pauseClose();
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
  if(m==='cont')return contRects(items);
  if(m in MP_CW)return mpRects(items);
  const L=m==='main'||m==='joaca'?{w:112,gap:3,y0:94}:m==='settings'?{w:168,gap:4,y0:76}:m==='pause'||m==='rpause'?{w:120,gap:5,y0:78}:m==='pene'?{w:96,gap:0,y0:168}:m==='custi'?{w:96,gap:0,y0:186}:m==='news'?{w:96,gap:0,y0:204}:{w:96,gap:0,y0:156};
  return items.map((it,i)=>it.badge?Object.assign({it},it.badge==='ach'?achBadgeRect():it.badge==='news'?newsBadgeRect():it.badge==='cont'?contBadgeRect():it.badge==='custi'?cageBadgeRect():goldBadgeRect())
    :{it,x:W/2-L.w/2,y:it.label==='ÎNAPOI'?BACK_Y:L.y0+i*(h+L.gap),w:L.w,h});
}
function menuHit(e){
  const r=cv.getBoundingClientRect(),x=((e.clientX-r.left)/r.width*cv.width-OXV)/KV,y=((e.clientY-r.top)/r.height*cv.height-OYV)/KV;
  G.ptX=x;return menuRects().findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
}
function menuPick(i){if(BOOK.tr)return;const it=MENU[G.menu][i];if(it.off&&it.off())return;if(it.bk){bookStep(it.bk);return;}if(it.pg){achFlip(it.pg,0,false);return;}if(!it.badge)G.sel=i;if(it.info){sfx.tick();return;}it.act();if(!it.rib)sfx.click();}
// Mouse-ul peste un buton
function menuHover(i){G.hover=i;const it=MENU[G.menu][i];if(it&&!it.badge&&!it.pg&&!(it.off&&it.off()))G.sel=i;}
function menuKey(code){
  G.kbd=true;   // ales din tastatură
  if(BOOK.tr)return;   // în timpul trecerii
  if(G.menu==='ach'&&code.startsWith('Arrow')){achMenuKey(code);return;}
  if(G.menu==='pene'&&(code==='ArrowUp'||code==='ArrowDown'))return;   // în carte: doar ← →
  if(G.menu==='pene'&&(code==='ArrowLeft'||code==='ArrowRight'||code==='Enter'||code==='Space')){bookKey(code);return;}   // răsfoiești
  if(G.menu==='news'&&(code==='ArrowUp'||code==='ArrowDown')){newsScroll(code==='ArrowUp'?-24:24);return;}   // derulează lista
  if(code==='KeyP'&&G.state==='play'){pauseClose();return;}   // P: înapoi în joc, din orice pagină
  // Săgețile trec doar prin butoanele obișnuite
  const idx=MENU[G.menu].map((it,i)=>it.badge||(it.off&&it.off())?-1:i).filter(i=>i>=0),n=idx.length;
  if(code==='ArrowUp'||code==='ArrowDown'){const k=Math.max(0,idx.indexOf(G.sel));G.sel=idx[(k+(code==='ArrowUp'?-1:1)+n)%n];sfx.tick();if(MENU[G.menu][G.sel].field)MENU[G.menu][G.sel].act();}   // pe un câmp: scrii direct
  else if(code==='Enter'||code==='Space')menuPick(G.sel);
  else if((code==='ArrowLeft'||code==='ArrowRight')&&MENU[G.menu][G.sel].slider){volStep(MENU[G.menu][G.sel],code==='ArrowLeft'?-1:1,false);sfx.tick();}
  else if((code==='ArrowLeft'||code==='ArrowRight')&&MENU[G.menu][G.sel].val)menuPick(G.sel);
  else if((code==='ArrowLeft'||code==='ArrowRight')&&MENU[G.menu][G.sel].lr&&!(MENU[G.menu][G.sel].off&&MENU[G.menu][G.sel].off())){MENU[G.menu][G.sel].lr(code==='ArrowLeft'?-1:1);sfx.tick();}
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
  G.fullRun=false;G.runDeaths=0;G.god=false;G.cageRun=false;G.mapRun=false;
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
  G.stash=null;G.secretLv=-1;G.secretNow=null;  G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;G.lives=3;G.score=0;G.coins=0;G.tip=null;G.fullRun=false;G.runDeaths=0;G.god=false;G.cageRun=false;G.mapRun=false;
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
