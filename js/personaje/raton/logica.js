'use strict';
// ===== RATONUL: stă în fund; când vede curcanul, aruncă în el cu gunoaie; de aproape, fuge speriat (din editor) =====
// Un dușman ca ceilalți (tip 'man', ca fermierul, cu racc): îl învingi sărindu-i în cap, cu pene de foc, cu gheață (apoi îl spargi),
// cu bombe, lovind blocul de sub el; cade în apă, moare pe țepi. Te rănește dacă îl atingi sau te nimerește un gunoi
let raccTrash=[];
const RACC_V=0.35,RACC_GRAV=0.4,RACC_PX=2;   // RACC_PX: la câți pixeli de drum vine următorul cadru de mers
// Cât stă în fund (de obicei), cât merge, cât stă în patru labe până se așază (în cadre)
const RACC_SIT_T=()=>240+Math.random()*300|0,RACC_WALK_T=()=>90+Math.random()*150|0,RACC_STOP_T=()=>25+Math.random()*30|0;
// Speriat: curcanul în elipsa mică (3 pătrate în lateral, 2 în sus/jos) → fuge în salturi, ca o pisică
const RACC_NEAR=3*TS,RACC_NEAR_Y=2*TS,RACC_FLEE_V=1.1,RACC_FLEE_T=120,RACC_CALM_T=120,RACC_COWER_T=70;
// Un salt (în cadre): ghemuit, în aer, aterizează; cât de sus sare (în pixeli)
const RACC_HOP_T=24,RACC_HOP_UP=6,RACC_HOP_AIR=14,RACC_HOP_H=5;
// Pe teren, ca fermierii: de pe o treaptă cade, pe un bloc sare (cu gravitație). Săritura: cât de tare, cât de repede înainte; aterizarea (cadre)
const RACC_JUMP=-4.6,RACC_JUMP_V=0.8,RACC_LAND=5;
// Vede curcanul: o elipsă în jurul ochilor lui (până la mijlocul curcanului): cât în lateral, cât în sus/jos
const RACC_SEE=8*TS,RACC_SEE_Y=5*TS;   // aruncă de oriunde te vede
// Aruncatul (în cadre): laba sus, cu gunoiul; o duce în față; întinsă (aici îi dă drumul); pauza până la următorul
const RACC_TOSS_UP=22,RACC_TOSS_MID=4,RACC_TOSS_OUT=12,RACC_TOSS_CD=()=>55+Math.random()*45|0,RACC_TOSS_FIRST=25;
// Gunoiul: cade mai încet decât restul (arc lung); cât zboară (în cadre, după distanță); cât stă pe jos până dispare
const JUNK_G=0.12,JUNK_T0=36,JUNK_T1=66,JUNK_LIE=40,JUNK_BOX=8;
// Te-a văzut: semnul exclamării (cadre). Te-a pierdut din ochi (după câte cadre): confuz, cu semnul întrebării (cadre)
const RACC_ALERT=28,RACC_LOST_T=60,RACC_PUZZLE_T=70;
// Merge să vadă mai bine (i s-a părut că te-a văzut / te-a pierdut): cât stă întâi (cu „?”), cât de repede merge, cât caută cel mult (cadre)
const RACC_LOOK_WAIT=20,RACC_LOOK_V=0.5,RACC_LOOK_T=300;
// Cutia: îngustă, sub picioare, ca la fermieri (cade de pe treaptă); desenul e cu 5 px mai lat în fiecare parte
// Peretele îl vede cu 5 px mai înainte, ca să nu bage capul în el
const RACC_W=12,RACC_OX=5,RACC_LOOK=5;
function makeRacc(tx,ty){return {type:'man',racc:true,active:false,dead:0,deadT:0,anim:0,cd:0,atk:0,chasing:false,
  x:tx*TS+2,y:(ty+1)*TS-12,w:RACC_W,h:12,vx:0,vy:0,dir:1,onGround:true,air:false,
  ph:'sit',t:RACC_SIT_T(),dist:0,hop:0,calm:0,land:0,toss:0,tcd:RACC_TOSS_FIRST,junk:0,mad:0,alert:0,lost:0,puzzled:0,wait:0};}   // la început: în fund (și în editor)
// Ce e în față: 'ok', 'up' (un bloc: sare pe el), 'down' (o treaptă: merge și cade) sau 'block' (perete, groapă, țepi: se întoarce)
function raccAhead(e){
  const d=e.dir,front=d>0?e.x+e.w:e.x,tx=Math.floor((front+d*RACC_LOOK)/TS),ty=Math.floor((e.y+e.h-1)/TS),free=(c,r)=>!solid(tileAt(c,r));
  if(spikeAhead(e,d))return 'block';
  if(!free(tx,ty)){   // perete: doar un bloc, cu loc deasupra lui și deasupra ratonului
    let room=free(tx,ty-1);for(let c=Math.floor(e.x/TS);c<=Math.floor((e.x+e.w-1)/TS);c++)if(!free(c,ty-1))room=false;
    return room?'up':'block';}
  if(groundAhead(e,d))return 'ok';
  return stepDownAhead(e,d)?'down':'block';
}
// Sare pe bloc: ca fermierul, cu gravitație, înaintând
function raccHopUp(e){e.vy=RACC_JUMP;e.vx=e.jvx=e.dir*Math.max(RACC_JUMP_V,Math.abs(e.vx));e.onGround=false;e.air=true;}
// Se oprește în patru labe, apoi se așază în fund (turn: întâi se întoarce, ca să plece de lângă groapă / perete)
function raccStop(e,turn){e.ph='stop';e.t=RACC_STOP_T();e.vx=0;if(turn)e.dir*=-1;}
const raccCower=e=>{e.ph='cower';e.t=RACC_COWER_T;e.vx=0;};
// Curcanul e aproape (și pe același etaj, cam)
function raccScared(e){if(!player||player.dead||e.calm>0)return false;return raccIn(e,RACC_NEAR,RACC_NEAR_Y)&&raccLook(e);}
// Mijlocul curcanului e în elipsa din jurul ochilor lui (rx în lateral, ry în sus/jos)
function raccIn(e,rx,ry){const a=raccEye(e),dx=(player.x+player.w/2-a.x)/rx,dy=(player.y+player.h/2-a.y)/ry;return dx*dx+dy*dy<=1;}
function raccFlee(e){e.dir=Math.sign(e.x+e.w/2-(player.x+player.w/2))||e.dir;e.ph='flee';e.t=RACC_FLEE_T;e.hop=0;e.toss=0;e.puzzled=0;}   // fuge în partea cealaltă
// Vede curcanul (în orice parte), dar nu prin pământ: dealurile, pereții și blocurile îl ascund
function raccSees(e){if(!player||player.dead)return false;return raccIn(e,RACC_SEE,RACC_SEE_Y)&&raccLook(e);}
// Linia de la ochii lui la curcan (verificată din 4 în 4 pixeli): unde se oprește în pământ, sau null dacă trece doar prin aer
const raccEye=e=>({x:e.x+e.w/2,y:e.y+e.h-11});
const raccRay=(e,t)=>losRay(raccEye(e),t||playerPt());   // linia de vedere: în fizica.js, comună cu fermierul și bomba
const raccLook=e=>!raccRay(e);
// I se pare că te-a văzut (după un colț): unde
function raccGlimpse(e){if(!player||player.dead||!raccIn(e,RACC_SEE,RACC_SEE_Y))return null;return losGlimpse(raccEye(e));}
// Merge într-acolo să vadă mai bine: întâi stă o clipă (cu „?”), apoi pornește; țintă nouă: doar o schimbă
function raccInvestigate(e,x,y){if(e.ph!=='look'){e.wait=RACC_LOOK_WAIT;e.toss=0;e.vx=0;}e.ph='look';e.t=RACC_LOOK_T;e.lx=x;e.ly=y;e.puzzled=0;}
// A ajuns (sau nu poate merge mai departe, sau a obosit căutând): se așază și se uită în jur, confuz
function raccLookEnd(e){e.ph='sit';e.t=RACC_SIT_T();e.vx=0;e.puzzled=RACC_PUZZLE_T;}
// Desenul în fund: unde începe (stânga), pe ecran sau în lume
const raccSitX=e=>e.x-RACC_OX+(e.dir<0?0:5);
// Laba (cu gunoiul): în desenul cu mâna liberă în stânga, oglindit când se uită spre dreapta
function raccPaw(e,[px,py]){const x0=raccSitX(e)-(e.dir<0?3:0);return {x:x0+(e.dir<0?px:19-px),y:e.y+e.h-16+py};}
// Îi dă drumul gunoiului: pe un arc, spre curcan (cât zboară: după distanță)
function raccThrow(e){
  const p=raccPaw(e,RACC_PAW_GO),see=raccSees(e),tx=see?player.x+player.w/2:e.lastX,ty=see?player.y+player.h/2:e.lastY,dx=tx-p.x,dy=ty-p.y;   // nu te mai vede: unde te-a văzut ultima dată
  const T=clamp(Math.abs(dx)/1.6,JUNK_T0,JUNK_T1);   // cu boltă mare, încet: la 7 pătrate urcă vreo 3-4 pătrate și zboară cam o secundă
  raccTrash.push({x:p.x,y:p.y,vx:dx/T,vy:Math.max(-5,(dy-0.5*JUNK_G*T*T)/T),k:e.junk,rot:0,t:0,lie:0});
  mobSfx(e,'stab',0.7);
}
// Aruncatul, cadru cu cadru (doar stând în fund)
function raccTossStep(e){
  if(!e.toss){if(e.tcd<=0&&raccSees(e)){e.toss=1;e.junk=Math.random()*JUNK.length|0;}return;}
  e.toss++;
  if(e.toss===RACC_TOSS_UP+RACC_TOSS_MID)raccThrow(e);
  if(e.toss>RACC_TOSS_UP+RACC_TOSS_MID+RACC_TOSS_OUT){e.toss=0;e.tcd=RACC_TOSS_CD();}
}
// Cutia care rănește: corpul și capul (fără coadă și urechi); în fund e mai înalt și mai îngust
function raccBox(e){const sx=e.x-RACC_OX,gy=e.y+e.h-raccLift(e);
  if(e.ph==='sit'&&!e.air&&!e.land){const s=raccSitX(e);return {x:s+(e.dir<0?2:7),y:gy-13,w:8,h:13};}
  return {x:sx+(e.dir<0?2:5),y:gy-10,w:15,h:10};}
// Cât e de sus în saltul de fugă (doar desenat)
function raccLift(e){if(e.ph!=='flee'||e.air||e.land)return 0;const p=e.hop%RACC_HOP_T,air=p-RACC_HOP_UP;
  return p>=RACC_HOP_UP&&air<RACC_HOP_AIR?Math.round(RACC_HOP_H*Math.sin(Math.PI*air/RACC_HOP_AIR)):0;}
function updateRacc(e){
  if(e.land>0)e.land--;
  e.t--;if(e.calm>0)e.calm--;if(e.tcd>0)e.tcd--;if(e.alert>0)e.alert--;
  // Te vede: se înfurie; îi apare semnul exclamării (ca la fermieri) și aruncă abia după el
  // Te pierde din ochi: e confuz, nu știe unde ai fugit: semnul întrebării, se uită în cealaltă parte, apoi se liniștește
  // I se pare că te-a văzut (după un colț) sau te-a pierdut: merge într-acolo să vadă mai bine
  const free=e.ph!=='flee'&&e.ph!=='cower';
  if(free&&raccSees(e)){e.lost=0;e.lastX=player.x+player.w/2;e.lastY=player.y+player.h/2;   // ține minte unde te-a văzut
    if(!e.mad||e.puzzled){e.puzzled=0;e.alert=RACC_ALERT;e.tcd=Math.max(e.tcd,RACC_ALERT);if(G.t-G.lastAlert>30){mobSfx(e,'alert');G.lastAlert=G.t;}}
    e.mad=1;}
  else if(free&&!e.air){const g=raccGlimpse(e);
    if(e.mad){if(g){e.lastX=g.x;e.lastY=g.y;}   // ți se mai vede o bucată: ține minte unde
      if(++e.lost>=RACC_LOST_T){e.mad=0;e.alert=0;if(e.toss&&e.toss<RACC_TOSS_UP+RACC_TOSS_MID)e.toss=0;   // n-a apucat să arunce: lasă gunoiul
        raccInvestigate(e,e.lastX,e.lastY);}}
    else if(g&&!e.toss)raccInvestigate(e,g.x,g.y);}
  if(e.puzzled>0){e.puzzled--;if(e.puzzled===RACC_PUZZLE_T>>1)e.dir*=-1;}   // la jumătate: se uită în cealaltă parte
  if(e.ph!=='flee'&&e.ph!=='cower'&&raccScared(e))raccFlee(e);
  // Vede curcanul: se așază în fund (aruncă doar de acolo)
  if(!e.air&&e.onGround&&(e.ph==='walk'||e.ph==='stop'||e.ph==='look')&&raccSees(e)){e.ph='sit';e.t=RACC_SIT_T();e.vx=0;}
  // În aer (a sărit pe un bloc sau cade de pe o treaptă): zboară mai departe, nu hotărăște nimic
  if(!e.air){
    const way=e.onGround&&(e.ph==='walk'||e.ph==='flee')?raccAhead(e):'ok';
    if(e.ph==='flee'){
      e.hop++;const p=e.hop%RACC_HOP_T;
      if(way==='up')raccHopUp(e);
      else if(way==='block')raccCower(e);   // groapă sau perete în față: se oprește și stă speriat
      else if(e.t<=0&&p===0){raccStop(e,false);e.calm=RACC_CALM_T;}   // se oprește doar pe pământ, nu în aer
      else e.vx=e.land?0:p<RACC_HOP_UP?e.dir*RACC_FLEE_V*0.4:e.dir*RACC_FLEE_V;   // ghemuit: aproape pe loc; apoi țâșnește
    }else if(e.ph==='cower'){e.vx=0;if(e.t<=0){raccStop(e,false);e.calm=RACC_CALM_T;}}
    else if(e.ph==='walk'){
      if(way==='up')raccHopUp(e);
      else if(way==='block')raccStop(e,true);   // marginea, peretele: se oprește, se întoarce și se așază
      else if(e.t<=0)raccStop(e,Math.random()<0.5);
      else e.vx=e.land?0:e.dir*RACC_V;   // pe o treaptă în jos merge mai departe și cade
    }else if(e.ph==='look'){
      // Merge să vadă mai bine: se întoarce într-acolo, stă o clipă, apoi merge (sare pe blocuri, coboară treptele)
      const d=e.lx-(e.x+e.w/2);if(Math.abs(d)>2)e.dir=Math.sign(d);
      if(e.wait>0){e.wait--;e.vx=0;}
      else if(Math.abs(d)<6||e.t<=0)raccLookEnd(e);
      else{const w=e.onGround?raccAhead(e):'ok';if(w==='up')raccHopUp(e);else if(w==='block')raccLookEnd(e);else e.vx=e.land?0:e.dir*RACC_LOOK_V;}
    }else if(e.ph==='stop'){e.vx=0;if(e.t<=0){e.ph='sit';e.t=RACC_SIT_T();}}
    else if(e.ph==='sit'){
      e.vx=0;
      // Vede curcanul: se întoarce spre el (nu în mijlocul aruncatului), rămâne în fund și aruncă
      if(raccSees(e)){if(!e.toss)e.dir=Math.sign(player.x+player.w/2-(e.x+e.w/2))||e.dir;e.t=Math.max(e.t,60);}
      if(e.puzzled)e.t=Math.max(e.t,60);   // confuz: rămâne în fund
      raccTossStep(e);
      // Altfel: se mai uită în cealaltă parte; apoi se ridică și merge puțin
      if(!e.toss&&!e.puzzled&&!raccSees(e)){if(e.t===120&&Math.random()<0.5)e.dir*=-1;
        if(e.t<=0){if(Math.random()<0.5)e.dir*=-1;e.ph='walk';e.t=RACC_WALK_T();}}}
  }
  if(e.air)e.vx=e.jvx;   // în aer își păstrează viteza înainte, ca fermierii: alunecă pe lângă bloc până trece de el
  e.vy=Math.min(e.vy+RACC_GRAV,7);
  const x0=e.x;moveX(e);moveY(e);
  // A dat cu fața de un bloc (a venit prea repede): sare pe el, dacă se poate
  if(e.hitWall&&e.onGround&&(e.ph==='walk'||e.ph==='flee'||e.ph==='look')){if(raccAhead(e)==='up')raccHopUp(e);else if(e.ph==='walk')raccStop(e,true);else if(e.ph==='look')raccLookEnd(e);else raccCower(e);}
  // Cade de pe o treaptă: e în aer; aterizează: un pic pe labele din față
  if(!e.onGround&&e.vy>1&&!e.air){e.air=true;e.jvx=e.vx;}
  else if(e.onGround&&e.air){e.air=false;e.land=RACC_LAND;e.hop=0;if(e.ph==='walk')e.vx=e.dir*RACC_V;}
  e.dist+=Math.abs(e.x-x0);   // cadrele de mers merg după drum, nu după timp
  if(e.y+e.h>WATER_Y&&overPit(e)){enterWater(e);return;}   // în apă: se scufundă, ca fermierul
  if(e.onGround&&standsOnSpikes(e)){killMan(e,2,200);mobSfx(e,'stomp');return;}   // pe țepi: moare
  if(e.y>H+20)e.remove=true;
}
// Înghețat: când se dezgheață, e tot în fund
function raccFrozen(e){e.ph='sit';e.t=RACC_SIT_T();e.toss=0;e.air=false;e.land=0;e.vx=0;e.mad=0;e.puzzled=0;e.wait=0;}
// Cutia gunoiului (cât zboară)
const junkBox=j=>({x:j.x-JUNK_BOX/2,y:j.y-JUNK_BOX/2,w:JUNK_BOX,h:JUNK_BOX});
function updateTrash(){
  for(const j of raccTrash){
    if(j.lie){if(--j.lie<=0)j.gone=true;continue;}   // pe jos: nu mai rănește, dispare încet
    j.t++;j.vy+=JUNK_G;j.x+=j.vx;j.y+=j.vy;if(j.t%4===0)j.rot=(j.rot+(j.vx<0?3:1))%4;   // se rotește în zbor
    if(!player.dead&&overlap(player,junkBox(j))){hurt(Math.sign(j.vx)||1);j.gone=true;continue;}
    // A dat de pământ sau de un perete: cade acolo
    const hh=JUNK[j.k].height/2;
    if(solid(tileAt(Math.floor(j.x/TS),Math.floor((j.y+hh)/TS)))){j.lie=JUNK_LIE;j.y=Math.floor((j.y+hh)/TS)*TS-hh;j.rot=0;
      for(let i=0;i<4;i++)parts.push({x:j.x,y:j.y+2,vx:(Math.random()-0.5)*1.4,vy:-0.8-Math.random(),g:0.15,life:14,max:14,col:i%2?'#8a6040':'#6a4a30',s:1});}
    if(j.y>H+20||j.t>400)j.gone=true;
  }
  raccTrash=raccTrash.filter(j=>!j.gone);
}
function drawTrash(cx){
  for(const j of raccTrash){const x=Math.round(j.x-cx),y=Math.round(j.y);if(x<-10||x>W+10)continue;
    if(j.lie)ctx.globalAlpha=Math.min(1,j.lie/15);
    const im=JUNK[j.k];ctx.save();ctx.translate(x,y);ctx.rotate(j.rot*Math.PI/2);ctx.drawImage(im,-(im.width>>1),-(im.height>>1));ctx.restore();ctx.globalAlpha=1;}
}
// Desenele lui sunt cu fața spre stânga: .r = spre stânga, .l = spre dreapta
function drawRacc(e,cx){
  const sx=Math.round(e.x-cx)-RACC_OX,gy=Math.round(e.y+e.h);if(sx<-30||sx>W+30)return;
  const side=e.dir<0?'r':'l',J=e.ph==='flee'||e.ph==='cower'?RACC.HOP:RACC.LEAP;   // speriat: cu ochii mari
  // Mort, ca fermierul: turtit (i-ai sărit în cap) sau răsturnat, zburând (pană de foc, bombă, țepi)
  if(e.dead===1){if(e.ph==='sit')ctx.drawImage(RACC.SIT[side],sx+(e.dir<0?0:5),gy-8,17,8);else ctx.drawImage(RACC.STAND[side],sx,gy-6,22,6);return;}
  if(e.dead){ctx.drawImage(RACC.FLIP[side],sx,gy-13);return;}
  // În aer (întins), apoi aterizează pe labele din față
  const q=()=>{if(e.ph==='look')txt('?',sx+(e.dir<0?4:15),gy-25,'#ffd23f',1,'l','#000');};   // merge să vadă mai bine
  if(e.air||e.land>0){ctx.drawImage(J[e.air?1:2][side],sx,gy-13);q();return;}
  // În fund (ridicat în două labe): capul rămâne unde era; aruncând: cu mâna (desenul are 3 coloane în plus în stânga)
  if(e.ph==='sit'){const s=sx+(e.dir<0?0:5);
    if(e.toss){const f=e.toss<=RACC_TOSS_UP?0:e.toss<=RACC_TOSS_UP+RACC_TOSS_MID?1:2;ctx.drawImage(RACC.TOSS[f][side],s-(e.dir<0?3:0),gy-16);
      if(f===0){const p=raccPaw(e,RACC_PAW_UP),im=JUNK[e.junk];ctx.drawImage(im,Math.round(p.x-cx)-(im.width>>1),Math.round(p.y)-im.height+1);}   // gunoiul, în labă
    }else ctx.drawImage((e.mad?RACC.SIT_MAD:RACC.SIT)[side],s,gy-16);   // te-a văzut: fața furioasă
    if(e.alert>0)txt('!',s+(e.dir<0?4:10),gy-28,'#ff4040',1,'l','#000');   // semnul exclamării, deasupra capului, ca la fermieri
    else if(e.puzzled>0)txt('?',s+(e.dir<0?4:10),gy-28,'#ffd23f',1,'l','#000');   // confuz: semnul întrebării
    return;}
  if(e.ph==='cower'){ctx.drawImage(RACC.FEAR[side],sx,gy-13);return;}
  // În salturi: ghemuit, apoi în aer (desenat mai sus, pe un arc), apoi aterizează
  if(e.ph==='flee'){const p=e.hop%RACC_HOP_T,air=p-RACC_HOP_UP,f=p<RACC_HOP_UP?0:air<RACC_HOP_AIR?1:2;
    ctx.drawImage(RACC.HOP[f][side],sx,gy-13-raccLift(e));return;}
  const img=(e.ph==='walk'||e.ph==='look')&&e.vx?RACC.WALK[Math.floor(e.dist/RACC_PX)%4]:RACC.STAND;
  ctx.drawImage(img[side],sx,gy-13);q();
}
