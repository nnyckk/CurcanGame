'use strict';
// ===== EDITORUL DE HARTĂ: partea din joc (index.html?hartaed, în harta.html) =====
// Starea editorului de hartă
const HED={h:null,tool:{t:'sel'},sel:null,hover:null,down:null,hb:-1,grid:true,cx:0,due:0,view:'',lv:new Map(),inLink:new Set(),vw:0,vh:0};
function hedInit(){G.state='mapEd';G.stateT=0;HED.h=hmNorm(HARTA_START);hedUse();}
// Legăturile acum, desenul puțin mai târziu
function hedUse(){HARTA=HED.h;MAP=mapPrep(HARTA);HED.inLink=new Set();
  for(const l of MAP.links)for(const c of l.cells)HED.inLink.add(c.join());
  if(!HED.due)HED.due=performance.now()+(HED.down?300:30);}
function hedSet(h){HED.h=hmNorm(h);if(G.state==='mapEd')hedUse();}   // cât testezi, harta nouă așteaptă
// Nivelurile mele intră în LEVELS
function hedLevels(lv){const ch=[];
  for(const id in lv||{}){const o=lv[id];if(!o||!o.L)continue;const key=JSON.stringify(o.L)+'|'+o.name;if(HED.lv.get(id)===key)continue;
    let def;try{def=edLevel({id,name:String(o.name||'NIVELUL MEU').toUpperCase().slice(0,24)},o.L);void def.theme;}catch(e){continue;}
    const i=LEVELS.findIndex(d=>d.id===id);if(i>=0)LEVELS[i]=def;else LEVELS.push(def);HED.lv.set(id,key);ch.push(id);}
  if(ch.length){GOLD_COUNTS=null;GOLD_OK=null;hedThumbs(ch);if(MAP){MAPC=null;HED.due=performance.now()+30;}}}
// Nivelurile jocului, pentru lista din panou
function hedGame(){
  const list=LEVELS.filter(d=>!d.arena&&!d.custom&&!HED.lv.has(d.id)).map(d=>({id:d.id,name:mapName(d.id),night:!!(THEMES[d.theme]||{}).night,bonus:!!d.bonus,fin:mapFinal(d)}));
  toParent({hdGame:{list,gold:goldTotal()}});hedThumbs(list.map(d=>d.id));}
// Pozele nivelurilor, ca în CAMERĂ
function hedThumbs(ids){const out={};
  for(const id of ids){const def=mapDef(id);if(!def)continue;const [c,g]=mkCanvas(120,60),keep=ctx;ctx=g;
    try{drawLvlThumb(def,0,0,120,60);}catch(e){}finally{ctx=keep;}out[id]=c.toDataURL();}
  toParent({hdThumbs:out});}
// O clădire, desenată din față
function hedBld(k,x0,y0){const s=MAP_BLD[k],P={objs:[],smoke:[],mills:[],ducks:[]};mapLand(P,k,x0,y0,s[0],s[1]);
  for(const o of P.objs)o.f(ctx);}
// Iconița unui teren: un petic, cu ce crește pe el
function hedTerIc(k){const R=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  if(k==='.'){for(let z=0;z<3;z++)R(z*10,0,10,20,MAP_PAL[z].g);return;}
  if(k==='w'||k==='i'){const w=k==='w';R(0,0,30,20,MAP_PAL[0].g);
    mapEll(ctx,15,10,12,7,w?'#3a8a28':'#d6e2ee');mapEll(ctx,15,10,11,6,w?'#c8a06a':'#a6d2ea');mapEll(ctx,15,10,10,5,MAP_TCOL[k]);
    R(9,10,4,1,w?'#a8e0ff':'#e6f6fe');R(17,12,5,1,w?'#a8e0ff':'#e6f6fe');return;}
  const z=MAP_TI[k],C=MAP_PAL[z];R(0,0,30,20,C.g);R(3,3,8,5,C.g2);R(17,11,9,6,C.g2);
  if(z===0){R(6,12,1,2,C.gD);R(8,11,1,3,C.gD);R(7,12,1,2,C.gL);R(20,4,3,1,'#ffe14a');R(21,3,1,3,'#ffe14a');}
  else if(z===1){R(5,13,4,1,C.gD);R(6,12,2,1,'#ffffff');R(19,5,4,1,C.gD);}
  else{R(5,13,4,1,C.gD);R(6,12,3,1,C.gL);R(19,5,4,1,C.gD);R(20,4,3,1,C.gL);}}
// Iconițele din panou: punctele și clădirile
function hedIcons(){
  const u=(w,h,f)=>{const [c,g]=mkCanvas(w,h),keep=ctx;ctx=g;try{f();}finally{ctx=keep;}return c.toDataURL();};
  const ic={start:u(19,11,()=>mapNest(8,3)),lvl:u(17,13,()=>mapPad(7,4,'open',DOT_ICON)),bonus:u(17,13,()=>mapPad(7,4,'open',STAR_ICON)),
    secret:u(17,13,()=>mapPad(7,4,'open',MAP_QM)),cp:u(16,23,()=>mapFlag(5,17,true)),lock:u(24,32,()=>{ctx.translate(4,0);mapLock({x:0,y:1,n:6});})};
  for(const k in MAP_BLD){const s=MAP_BLD[k];ic['b_'+k]=u(s[0]*TS,s[1]*TS+6,()=>{ctx.translate(0,6);hedBld(k,0,0);});}
  for(const k of '.'+MAP_TER)ic['t_'+k]=u(30,20,()=>hedTerIc(k));
  ic.head=headImg().toDataURL();
  toParent({hdIcons:ic});}
const hedClamp=x=>{const mw=HED.h.w*TS;return mw<=W?Math.round((mw-W)/2):Math.max(0,Math.min(mw-W,x));};
const hedBorder=px=>{const h=HED.h;for(let k=0;k<2;k++)if(h.zones[k]<h.w&&Math.abs(px-h.zones[k]*TS)<=5)return k;return -1;};
const hedIn=(o,x,y)=>{const s=MAP_BLD[o.k];return x>=o.x&&x<o.x+s[0]&&y>=o.y&&y<o.y+s[1];};
// Clădirea încape aici
function hedBldOk(k,x,y){const h=HED.h,s=MAP_BLD[k];if(!s||x<0||y<0||x+s[0]>h.w||y+s[1]>MAP_ROWS)return false;
  for(let r=y;r<y+s[1];r++)for(let c=x;c<x+s[0];c++)if(MAP.isP(c,r)||mapWet(c,r))return false;
  return !(h.objs||[]).some(o=>{const t=MAP_BLD[o.k];return x<o.x+t[0]&&o.x<x+s[0]&&y<o.y+t[1]&&o.y<y+s[1];});}
function hedUpdate(){
  if(innerWidth!==HED.vw||innerHeight!==HED.vh){HED.vw=innerWidth;HED.vh=innerHeight;resize();}
  if(!HED.h)return;
  const sp=keys.ShiftLeft||keys.ShiftRight?14:6;
  if(keys.ArrowLeft||keys.KeyA)HED.cx-=sp;if(keys.ArrowRight||keys.KeyD)HED.cx+=sp;
  HED.cx=hedClamp(HED.cx);
  // Decorul se reface după o pauză
  if(HED.due&&performance.now()>=HED.due){HED.due=0;mapCache();if(!HED.h.objs)toParent({hdAuto:MAPC.plan.lands});}
}
// Drumurile, direct din grilă
function hedRoads(cx){const h=HED.h,x0=Math.max(0,Math.floor(cx/TS)-1),x1=Math.min(h.w-1,Math.floor((cx+W)/TS)+1),segs=[],lone=[],vis=new Set(),isP=MAP.isP;
  const sec=(x,y)=>h.grid[y][x]==='s';
  for(let y=0;y<MAP_ROWS;y++)for(let x=x0;x<=x1;x++){if(!isP(x,y))continue;vis.add(x+','+y);
    if(isP(x+1,y))segs.push({cells:[[x,y],[x+1,y]],secret:sec(x,y)||sec(x+1,y)});
    if(isP(x,y+1))segs.push({cells:[[x,y],[x,y+1]],secret:sec(x,y)||sec(x,y+1)});
    if(!isP(x+1,y)&&!isP(x-1,y)&&!isP(x,y+1)&&!isP(x,y-1))lone.push([x,y]);}
  for(const l of segs)mapEdgePass(ctx,l,1e9);
  for(const [x,y] of lone){ctx.fillStyle=MAP_PAL[mapZone(x*TS+8,y*TS+8)].edge;ctx.fillRect(x*TS+4,y*TS+4,8,8);}
  for(const l of segs)mapFillPass(ctx,l,1e9);
  for(const [x,y] of lone){ctx.fillStyle=MAP_PAL[mapZone(x*TS+8,y*TS+8)].road;ctx.fillRect(x*TS+5,y*TS+5,6,6);}
  return vis;}
function hedDraw(){
  ctx.fillStyle='#0d0b14';ctx.fillRect(0,0,W,VH);if(!MAPC||!HED.h)return;
  const cx=Math.round(HED.cx);
  ctx.save();ctx.translate(-cx,0);
  ctx.drawImage(MAPC.ground,0,0);
  hedTerNow(cx);
  mapBridges(ctx,hedRoads(cx));
  ctx.drawImage(MAPC.objs,0,0);
  mapLife(MAPC.plan,cx);
  hedMarks(cx);
  ctx.restore();
}
// Terenul pictat acum, până se reface desenul
function hedTerNow(cx){const T=HED.h.ter,B=MAPC.ter;if(!T||!B||T===B)return;
  const x0=Math.max(0,Math.floor(cx/TS)),x1=Math.min(HED.h.w-1,Math.floor((cx+W)/TS));
  for(let r=0;r<MAP_ROWS;r++){if(T[r]===B[r])continue;
    for(let c=x0;c<=x1;c++){const t=T[r][c];if(t===B[r][c])continue;ctx.fillStyle=t==='.'?MAP_PAL[mapZone(c*TS+8,r*TS+8)].g:MAP_TCOL[t];ctx.fillRect(c*TS,r*TS,TS,TS);}}}
// Semnele editorului, peste hartă
function hedMarks(cx){const h=HED.h,x0=Math.max(0,Math.floor(cx/TS)),x1=Math.min(h.w-1,Math.floor((cx+W)/TS)),HP=MAP_ROWS*TS;
  ctx.fillStyle='rgba(255,255,255,0.4)';
  for(let y=0;y<MAP_ROWS;y++)for(let x=x0;x<=x1;x++)if(h.grid[y][x]==='x')for(let i=0;i<TS;i++){ctx.fillRect(x*TS+i,y*TS+(i+4)%TS,1,1);ctx.fillRect(x*TS+i,y*TS+(i+12)%TS,1,1);}
  ctx.fillStyle='rgba(255,40,40,0.6)';
  for(let y=0;y<MAP_ROWS;y++)for(let x=x0;x<=x1;x++)if(MAP.isP(x,y)&&!HED.inLink.has(x+','+y))ctx.fillRect(x*TS+3,y*TS+3,10,10);
  if(HED.grid){ctx.fillStyle='rgba(0,0,0,0.14)';for(let x=x0;x<=x1+1;x++)ctx.fillRect(x*TS,0,1,HP);for(let y=1;y<MAP_ROWS;y++)ctx.fillRect(x0*TS,y*TS,(x1-x0+2)*TS,1);}
  // Marginile: bara de sus, rândurile de jos
  ctx.fillStyle='rgba(13,11,20,0.45)';ctx.fillRect(cx,0,W,15);ctx.fillRect(cx,224,W,HP-224);
  tinyTxt('AICI E BARA DE SUS',cx+4,5,'#d8d4e8');tinyTxt('AICI: DOAR PE ECRANE MARI',cx+4,229,'#d8d4e8');
  const chip=(s,x,on)=>{const w=tinyW(s)+6;ctx.fillStyle=on?'#ffd23f':'rgba(16,8,32,0.8)';ctx.fillRect(x,17,w,9);tinyTxt(s,x+3,19,on?'#1f1800':'#ffffff');};
  chip(MAP_ZNAME[0],2,false);
  for(let k=0;k<2;k++){const z=h.zones[k];if(z>=h.w)continue;const x=z*TS,on=HED.hb===k;
    ctx.fillStyle=on?'#ffd23f':'rgba(255,255,255,0.9)';for(let y=15;y<HP;y+=6)ctx.fillRect(x-1,y,2,3);chip(MAP_ZNAME[k+1],x+3,on);}
  const m={reach:new Set(h.nodes.map(n=>n.id)),fx:[],shake:null},keep=MAPS;MAPS=mapFresh();
  try{mapNodes(m,true);}finally{MAPS=keep;}
  for(const k of h.locks)mapLock(k);
  // Fără nivel ales: semnul roșu
  for(const n of h.nodes)if((n.t==='lvl'||n.t==='bonus'||n.t==='secret')&&!mapDef(n.lvl)){const x=n.x*TS+15,y=n.y*TS+1;
    pcirc(ctx,x,y,4,'#ffffff');pcirc(ctx,x,y,3,'#e8323e');ctx.fillStyle='#ffffff';ctx.fillRect(x,y-2,1,3);ctx.fillRect(x,y+2,1,1);}
  const s=HED.sel;if(s){ctx.strokeStyle='#ffd23f';ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.strokeRect(s.x0*TS+0.5,s.y0*TS+0.5,(s.x1-s.x0+1)*TS-1,(s.y1-s.y0+1)*TS-1);ctx.setLineDash([]);}
  const p=HED.hover;if(!p)return;
  const t=HED.tool.t,X=p.x*TS,Y=p.y*TS,box=col=>{ctx.strokeStyle=col;ctx.lineWidth=1;ctx.strokeRect(X+0.5,Y+0.5,TS-1,TS-1);};
  // Pensula de teren: pătratul ei
  if(t==='ter'){const s=HED.tool.s||1,o=-((s-1)>>1),k=HED.tool.k,rub=HED.down&&HED.down.b===2;
    if(!rub){ctx.globalAlpha=0.7;
      for(let j=0;j<s;j++)for(let i=0;i<s;i++){const c=p.x+o+i,r=p.y+o+j;if(c<0||r<0||c>=h.w||r>=MAP_ROWS)continue;
        ctx.fillStyle=k==='.'?MAP_PAL[mapZone(c*TS+8,r*TS+8)].g:MAP_TCOL[k]||'#fff';ctx.fillRect(c*TS,r*TS,TS,TS);}
      ctx.globalAlpha=1;}
    ctx.strokeStyle=rub?'#ff4a4a':'#ffffff';ctx.lineWidth=1;ctx.strokeRect((p.x+o)*TS+0.5,(p.y+o)*TS+0.5,s*TS-1,s*TS-1);return;}
  if(t==='erase'||(HED.down&&HED.down.b===2)){box('#ff4a4a');return;}
  if(t==='sel'){if(HED.hb<0)box('#ffffff');return;}
  ctx.globalAlpha=0.75;
  if(t==='road'||t==='sroad'){const C=MAP_PAL[mapZone(X+8,Y+8)];ctx.fillStyle=C.edge;ctx.fillRect(X+4,Y+4,8,8);ctx.fillStyle=C.road;ctx.fillRect(X+5,Y+5,6,6);}
  else if(t==='nodecor'){ctx.fillStyle='#ffffff';for(let i=0;i<TS;i++){ctx.fillRect(X+i,Y+(i+4)%TS,1,1);ctx.fillRect(X+i,Y+(i+12)%TS,1,1);}}
  else if(t==='start')mapNest(X+8,Y+8);
  else if(t==='cp')mapFlag(X+8,Y+8,true);
  else if(t==='lvl'||t==='bonus'||t==='secret')mapPad(X+8,Y+8,'open',t==='bonus'?STAR_ICON:t==='secret'?MAP_QM:DOT_ICON);
  else if(t==='lock'){mapLock({x:p.x,y:p.y,n:HED.tool.n||6},0,0,0.75);ctx.globalAlpha=0.75;}
  else if(t==='bld'&&MAP_BLD[HED.tool.k]){const k=HED.tool.k,sz=MAP_BLD[k],ok=hedBldOk(k,p.x,p.y);hedBld(k,X,Y);ctx.globalAlpha=1;
    if(!ok){ctx.fillStyle='rgba(255,60,60,0.3)';ctx.fillRect(X,Y,sz[0]*TS,sz[1]*TS);}
    ctx.strokeStyle=ok?'#ffffff':'#ff4a4a';ctx.strokeRect(X+0.5,Y+0.5,sz[0]*TS-1,sz[1]*TS-1);return;}
  ctx.globalAlpha=1;box('rgba(255,255,255,0.8)');
}
// Testul: harta de la zero
function hedPlay(d){
  if(d.levels)hedLevels(d.levels);HED.h=hmNorm(d.h);if(!HED.h.nodes.length)return;
  HARTA=HED.h;MAP=mapPrep(HARTA);MAPS=mapFresh();G.mapAll=!!d.all;
  Object.assign(G,{stash:null,secretLv:-1,secretNow:null,custRun:false,story:null,cafeLv:-1,carryBig:false,carryFire:false,carryIce:false,carryWind:false,
    score:0,coins:0,cp:null,slotUsed:null,bossMet:false,goldLv:-1,cageLv:-1,cafeSeen:false,tip:null,underOpen:-1,fullRun:false,runDeaths:0,god:false,paused:false,talk:null});
  G.map=null;HED.hover=null;cv.style.cursor='';mapOpen();
}
function hedStop(){stopSong();G.mapRun=false;G.mapAll=false;G.paused=false;G.talk=null;G.state='mapEd';applyAudio();cv.style.cursor='';hedUse();}
// Panoul află ce se vede și dacă testezi
function hedSendView(){const st=G.state==='mapEd'?'edit':'play',v=st+'|'+Math.round(HED.cx)+'|'+W;if(v===HED.view)return;HED.view=v;
  toParent({hdView:{state:st,cam:HED.cx/TS,view:W/TS}});}
// Comenzile de la harta.html
const HED_CMDS={
  hdHello(){hedIcons();hedGame();HED.view='';},
  hdLevels(d){hedLevels(d.levels);},
  hdMap(d){hedSet(d.h);},
  hdTool(d){HED.tool=d.tool&&typeof d.tool==='object'?d.tool:{t:'sel'};},
  hdSel(d){HED.sel=d.sel||null;},
  hdGrid(d){HED.grid=!!d.v;},
  hdCam(d){if(G.state==='mapEd')HED.cx=hedClamp(Math.round((+d.x||0)*TS-W/2));},   // x: coloana din mijloc
  hdPlay(d){hedPlay(d);},
  hdStop(){if(G.state!=='mapEd')hedStop();},
};
if(MAP_ED){
  addEventListener('message',e=>{
    if(e.source!==window.parent||!(location.protocol==='file:'||e.origin===location.origin))return;
    const d=e.data;if(!d||typeof d.cmd!=='string'||!Object.prototype.hasOwnProperty.call(HED_CMDS,d.cmd))return;
    HED_CMDS[d.cmd](d);
  });
  // Pătrățelul de sub mouse
  const cell=e=>{const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W+Math.round(HED.cx),py=(e.clientY-r.top)/r.height*VH;
    return {x:Math.max(0,Math.min(HED.h.w-1,Math.floor(px/TS))),y:Math.max(0,Math.min(MAP_ROWS-1,Math.floor(py/TS))),px:Math.round(px)};};
  const hit=p=>{const h=HED.h;if(h.nodes.some(n=>n.x===p.x&&n.y===p.y)||h.locks.some(k=>k.x===p.x&&k.y===p.y)||(h.objs||[]).some(o=>hedIn(o,p.x,p.y)))return 'move';return HED.hb>=0?'ew-resize':'';};
  const ptr=(t,p,b)=>toParent({hdPtr:{t,x:p.x,y:p.y,px:p.px,b}});
  cv.addEventListener('pointerdown',e=>{if(G.state!=='mapEd'||!HED.h)return;cv.setPointerCapture(e.pointerId);const p=cell(e);
    HED.hover=p;HED.down={b:e.button,px:p.px};ptr('down',p,e.button);});
  cv.addEventListener('pointermove',e=>{if(G.state!=='mapEd'||!HED.h)return;const p=cell(e),o=HED.hover,d=HED.down;
    if(!d){HED.hb=HED.tool.t==='sel'?hedBorder(p.px):-1;cv.style.cursor=HED.tool.t==='sel'?hit(p):'crosshair';}
    const moved=!o||o.x!==p.x||o.y!==p.y;if(!moved&&!(d&&Math.abs(p.px-d.px)>=4))return;
    HED.hover=p;if(d)d.px=p.px;ptr(d?'move':'hover',p,d?d.b:-1);});
  const up=e=>{if(!HED.down)return;const b=HED.down.b;HED.down=null;if(G.state==='mapEd'&&HED.h)ptr('up',cell(e),b);};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{if(!HED.down){HED.hover=null;HED.hb=-1;}});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  // Rotița: harta la stânga și la dreapta
  cv.addEventListener('wheel',e=>{if(G.state!=='mapEd'||!HED.h)return;e.preventDefault();HED.cx=hedClamp(HED.cx+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*0.6);},{passive:false});
  // Scurtăturile merg la panou
  addEventListener('keydown',e=>{
    if(e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){e.preventDefault();toParent({hdKey:'test'});return;}
    if(G.state!=='mapEd'||!HED.h)return;
    if(e.code==='Home'||e.code==='End'){e.preventDefault();HED.cx=hedClamp(e.code==='Home'?0:1e9);return;}
    const c=e.ctrlKey||e.metaKey;
    const k=c?(e.code==='KeyZ'?(e.shiftKey?'redo':'undo'):e.code==='KeyY'?'redo':null)
      :({KeyV:'sel',KeyB:'road',KeyN:'sroad',KeyE:'erase',KeyF:'nodecor',KeyR:'ter',Digit1:'start',Digit2:'lvl',Digit3:'bonus',Digit4:'secret',Digit5:'cp',Digit6:'lock',
        KeyG:'grid',Escape:'esc',Delete:'del',Backspace:'del'})[e.code]||(e.key==='?'?'help':null);
    if(k){e.preventDefault();toParent({hdKey:k});}
  });
}
