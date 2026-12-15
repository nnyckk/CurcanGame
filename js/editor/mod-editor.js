'use strict';
// ===== EDITORUL: partea din joc (index.html?edit, în editor.html) =====
// Nivelul desenat: ultimul în LEVELS
const CUSTOM={id:'custom',theme:0,tip:'',arena:true,custom:true,start:2,capt:0,L:null,build(){return customBuild(CUSTOM.L);}};
const CUSTOM_IX=LEVELS.push(CUSTOM)-1;   // și pentru NIVELURILE MELE din meniu
const ED={marks:{sel:null,hi:null},tool:{mode:'paint',el:'D'},hover:null,down:null,lastShow:0,dirty:false,view:'',iconTheme:-1,region:'main'};
function edUse(L){const o=edNorm(L);CUSTOM.L=o;CUSTOM.theme=edTheme(o);CUSTOM.song=edSong(CUSTOM.theme);CUSTOM.start=o.start;CUSTOM.capt=o.cage?o.cage.capt:o.cave&&o.cave.cage?o.cave.cage.capt:0;CUSTOM.startCave=o.cave&&o.cstart!=null?o.cstart:undefined;}
// Ca la modul de test: nivelul de la zero
function edReset(){G.slotUsed=null;G.cafeLv=-1;G.bossMet=false;G.goldLv=-1;G.cageLv=-1;G.cafeSeen=false;G.underOpen=-1;G.cageRun=false;
  G.lvlHurt=false;G.lvlSeen=false;G.fullRun=false;G.stash=null;items=[];G.carryBig=false;G.carryFire=false;G.carryIce=false;G.carryWind=false;G.paused=false;G.inCafe=false;G.inUnder=false;}
// Zona desenată: drumul sau camera peșterii (prima coloană, lățimea)
const edZone=()=>ED.region==='cave'&&under?{a:under.a,w:under.w}:{a:0,w:CUSTOM.L.w};
const edCamClamp=x=>{const z=edZone();return clamp(x,z.a*TS,Math.max(z.a*TS,(z.a+z.w)*TS-W));};
// Sus: până la rândul -14; jos: 5 pătrate sub nivel (ce se vede la dialog). În peșteră: fix
const ED_DOWN=5*TS;
const edCamClampY=y=>clamp(y,topRow*TS,ED.region==='cave'?0:Math.max(0,Math.min(ED_DOWN,botRow*TS-VH)));   // jos: ultimul rând la marginea ecranului   // în peșteră: doar în sus
// Arată nivelul nemișcat, pentru desenat
function edShow(L){
  const cx=cam.x,cy=cam.y,now=performance.now(),quick=now-ED.lastShow<300,oldShade=SHADE.cv,oldBk=SHADE.bk,oldTheme=theme,oldGrid=grid,wasCave=ED.region==='cave'&&!!under;
  ED.lastShow=now;edUse(L);edReset();G.level=CUSTOM_IX;G.cp=null;
  startLevel(true);G.state='edit';topRow=-SKY_ROWS;   // în editor se desenează și sus
  if(!under)ED.region='main';
  G.inUnder=ED.region==='cave';
  player.x=-999;player.y=-9999;player.vx=0;player.vy=0;
  cam.x=edCamClamp(wasCave===G.inUnder?cx:G.inUnder?under.a*TS:0);cam.y=edCamClampY(wasCave===G.inUnder?cy:0);
  // Umbra pământului se reface doar când te oprești din desenat
  if(oldShade&&oldGrid&&oldShade.width===cols*TS&&SHADE.top===topRow&&SHADE.bot===botRow&&theme===oldTheme){SHADE.grid=grid;SHADE.cv=oldShade;SHADE.bk=oldBk;
    let a=1e9,b=-1;for(let y=topRow;y<botRow;y++){const o=oldGrid[y],n=grid[y];if(!o||!n){a=0;b=cols-1;break;}for(let x=0;x<cols;x++)if(o[x]!==n[x]){if(x<a)a=x;if(x>b)b=x;}}   // ce tile-uri s-au schimbat
    if(b>=0){ED.dx0=Math.min(ED.dx0??1e9,a);ED.dx1=Math.max(ED.dx1??-1,b);if(quick)ED.dirty=true;else{shadeDirty(ED.dx0,ED.dx1);ED.dx0=1e9;ED.dx1=-1;}}}
  if(ED.iconTheme!==CUSTOM.theme)edIcons();
}
// Joci nivelul: de la start sau de la coloana from
function edPlay(L,from,god){
  let cp=null;ED.place=false;
  if(from&&typeof from==='object'){const a=from.r==='cave'&&under?under.a:0,x=clamp(a+(from.x|0),0,cols-1),f=edDrop(x,from.y|0);
    cp={level:CUSTOM_IX,x,y:f>=0?f:(from.y|0)+1};}   // pus pe hartă
  else if(Number.isInteger(from))cp={level:CUSTOM_IX,x:clamp(from,0,CUSTOM.L.w-1)};
  edUse(L);edReset();G.level=CUSTOM_IX;G.god=!!god;
  {const f=(ED.test||{}).form||'small';G.carryBig=f!=='small';G.carryFire=f==='fire';G.carryIce=f==='ice';G.carryWind=f==='wind';}   // forma aleasă în Test
  G.cp=cp;
  startLevel();
}
function edStop(){stopSong();const cx=cam.x,cy=cam.y,inside=!!G.inUnder;if(inside!==(ED.region==='cave'))ED.region=inside?'cave':'main';edShow(CUSTOM.L);cam.x=edCamClamp(cx);cam.y=edCamClampY(cy);}
// Un cadru în editor: camera, umbra, animațiile
function edUpdate(){
  if(innerWidth!==ED.vw||innerHeight!==ED.vh){ED.vw=innerWidth;ED.vh=innerHeight;resize();}   // mărimea ferestrei, verificată la fiecare cadru
  if(!grid)return;
  const sp=keys.ShiftLeft||keys.ShiftRight?14:6;
  if(keys.ArrowLeft||keys.KeyA)cam.x-=sp;if(keys.ArrowRight||keys.KeyD)cam.x+=sp;
  if(keys.ArrowUp||keys.KeyW)cam.y-=sp;if(keys.ArrowDown||keys.KeyS)cam.y+=sp;   // sus / jos
  cam.x=edCamClamp(cam.x);cam.y=edCamClampY(cam.y);
  if(ED.dirty&&performance.now()-ED.lastShow>250){ED.dirty=false;if(ED.dx0<=ED.dx1)shadeDirty(ED.dx0,ED.dx1);ED.dx0=1e9;ED.dx1=-1;}   // doar coloanele schimbate
  updateFx();
}
// Panoul află ce se vede și ce face jocul
function edSendView(){
  // Când testezi: harta urmează curcanul (drum sau peșteră)
  const play=G.state!=='edit',cave=play?!!(G.inUnder&&under):ED.region==='cave',r=cave?'cave':'main';
  const z=!play?edZone():cave?{a:under.a,w:under.w}:{a:0,w:CUSTOM.L?CUSTOM.L.w:cols};
  const camY=cam.y/TS;   // și sus / jos, în rânduri
  const v=JSON.stringify([Math.round(cam.x/TS*10)/10,Math.round(camY*10)/10,G.state,r,z.a,z.w]);if(v===ED.view)return;ED.view=v;
  toParent({edView:{cam:cam.x/TS-z.a,camY,view:W/TS,cols:z.w,state:G.state,region:r}});
}
// Iconițele din panou, în culorile biomului
function edIcons(){
  ED.iconTheme=CUSTOM.theme;
  const u=c=>c?c.toDataURL():'',can=(w,h,f)=>{const [c,g]=mkCanvas(w,h);f(g,c);return c;};
  const draw=(w,h,f)=>can(w,h,g=>{const old=ctx;ctx=g;try{f();}finally{ctx=old;}});   // desenele jocului, pe un canvas mic
  const H=can(16,16,g=>{g.drawImage(tiles.M[0],0,0);g.fillStyle='#e8323e';g.fillRect(11,1,4,4);g.fillStyle='#fff';g.fillRect(12,2,2,2);});
  // Apa: groapă între două maluri, cu valuri și luciu
  const WAT=can(16,16,g=>{const w=theme.water,p=(c,x,y,a,b)=>{g.fillStyle=c;g.fillRect(x,y,a,b);};
    g.drawImage(tiles.G,0,0,3,16,0,0,3,16);g.drawImage(tiles.G,13,0,3,16,13,0,3,16);   // malurile
    p(w.body,3,5,10,6);p(w.deep,3,11,10,5);
    for(const [x,y] of [[3,4],[4,3],[5,3],[6,4],[7,4],[8,4],[9,3],[10,3],[11,4],[12,4]])p(w.top,x,y,1,1);   // valurile
    p(w.foam,4,3,2,1);p(w.foam,9,3,2,1);p(w.glint,5,7,3,1);p(w.glint,9,9,2,1);p(w.top,6,12,2,1);});
  const CPI=can(16,16,g=>{g.fillStyle='#cfd3dc';g.fillRect(3,1,2,15);g.fillStyle='#ffcf40';g.fillRect(5,2,9,6);});
  const plank=img=>can(32,8,g=>{g.drawImage(img,0,0);g.drawImage(img,16,0);});
  const Dc=can(16,16,g=>{g.drawImage(tiles.D,0,0);g.fillStyle=theme.dirtL;g.fillRect(0,0,16,1);});   // pământul din peșteră: fără iarbă
  toParent({edIcons:{D:u(tiles.G),Dc:u(Dc),H_ice:u(tiles.A[0]),H_fire:u(tiles.R[0]),H_wind:u(tiles.Q[0]),Z:u(tiles.ZG),W:u(tiles.WG),Y:u(tiles.Yv[0]),X:u(tiles.X),I:u(tiles.I),'^':u(tiles['^']),tk_small:u(TKS.A.r),tk_big:u(TK.A.r),tk_fire:u(TKF.A.r),tk_ice:u(TKI.A.r),tk_wind:u(TKW.A.r),spk_up:u(tiles['^']),spk_down:u(tiles.v),spk_left:u(tiles['<']),spk_right:u(tiles['>']),'=':u(tiles['=']),
    B:u(tiles.B),M:u(tiles.M[0]),H:u(H),water:u(WAT),coin:u(COIN),cp:u(CPI),start:u(TKS.A.r),
    boy:u(BOY.A.r),man:u(MAN.A.r),mole:u(draw(22,20,()=>{ctx.drawImage(MOLE.A.r,0,0);drawPick(2,0,1,'hold');})),racc:u(RACC.SIT.l),bomb:u(BOMB.A.r),head:u(HEAD),
    gopen:u(GOLD_PANA),gbrick:u(can(16,16,g=>{g.drawImage(tiles.B,0,0);g.drawImage(GOLD_PANA,5,1);})),
    ghidden:u(can(16,16,g=>{g.globalAlpha=0.4;g.drawImage(GOLD_PANA,5,1);g.globalAlpha=1;g.strokeStyle='#ffd23f';g.setLineDash([2,2]);g.strokeRect(0.5,0.5,15,15);})),
    cage:u(draw(32,40,()=>drawCageBars(16,40,false,0))),door:u(doorImg(false,false)),
    mvx:u(plank(tiles['='])),mvy:u(plank(tiles['='])),fall:u(plank(PLANK_WORN[0])),
    wind:u(can(16,16,g=>{g.fillStyle='#cfe8f8';g.fillRect(0,0,16,16);g.fillStyle='#ffffff';for(const [x,y] of [[3,9],[8,4],[12,10],[6,13]])g.fillRect(x,y,1,3);g.fillStyle='#4a78a0';g.fillRect(7,2,2,9);g.fillRect(5,4,6,1);g.fillRect(6,3,4,1);})),
    capt:CAPT.map(s=>u(s.L.r)),
    bx_grain:u(can(12,12,g=>g.drawImage(GRAIN,1,0))),bx_berry:u(can(12,12,g=>g.drawImage(BERRY,1,0))),bx_ice:u(can(12,12,g=>g.drawImage(ICEBERRY,1,0))),bx_wind:u(can(12,12,g=>g.drawImage(DANDELION,1,0))),bx_coin:u(can(12,12,g=>g.drawImage(COIN,0,0))),
    bx_auto:u(can(16,14,g=>{g.drawImage(BERRY,0,0);g.drawImage(ICEBERRY,6,3);})),   // ce iese din bloc
    ...Object.fromEntries([0,1,2].flatMap(s=>[0,1,2].map(c=>['gem'+s+c,u(draw(40,40,()=>drawGems({x:15,y:38,dir:-1,c,sz:s},0)))])))},
    edTheme:{sky:theme.sky,grass:theme.grass,dirt:theme.dirt,water:theme.water.body,night:!!theme.night,snow:!!theme.snow}});
}
// Rândul pe care stă curcanul la start (ca în startLevel)
function edStartRow(x){let gy=12;while(gy>topRow&&solid(tileAt(x,gy-1)))gy--;return gy;}
const edLabel=(s,x,y,col)=>tinyTxt(s,x-Math.floor(tinyW(s)/2),y,col);
// Silueta unui desen, într-o culoare
const ED_GHOST=new Map();
function edGhost(img,col){let m=ED_GHOST.get(img);if(!m)ED_GHOST.set(img,m={});if(m[col])return m[col];
  const [s,g]=mkCanvas(img.width,img.height);g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,img.width,img.height);return m[col]=s;}
// De aici: rândul pe care stă curcanul pus la tx,ty (iese din pământ, cade pe ce e dedesubt; -1 = groapă)
function edDrop(tx,ty){let r=ty;while(r>topRow&&solid(tileAt(tx,r)))r--;
  for(let f=r;f<botRow;f++)if(solid(tileAt(tx,f))||ledge(tx,f)||plats.some(p=>p.y0===f*TS&&tx*TS+3<p.x0+p.w&&tx*TS+15>p.x0))return f;
  return -1;}
// Silueta care urmează mouse-ul
function edPlaceGhost(h,cx){
  const f=(ED.test||{}).form||'small',big=f!=='small',S=f==='fire'?TKF:f==='ice'?TKI:f==='wind'?TKW:big?TK:TKS,sw=big?20:16,sh=big?23:16,w=big?12:10;
  const r=edDrop(h.x,h.y),pit=r<0,gy=pit?h.y+1:r,px=Math.round(h.x*TS+3+w/2-sw/2)-cx,py=gy*TS-sh,col=pit?'#ff4a4a':'#ffffff';
  ctx.globalAlpha=0.7;ctx.drawImage(edGhost(S.A.r,col),px,py);ctx.globalAlpha=1;
  if(!pit){ctx.fillStyle=col;ctx.fillRect(px+2,gy*TS,sw-4,1);}   // pe ce stă
  edLabel(pit?'GROAPĂ':'START TEST',px+sw/2,py-8,col);
}
// Peste lume: grila, startul, semnele, fantoma uneltei
// Locul coliviei: aerul liber, pământul de sub ea și unde aterizează curcanul
function edCageZone(x,y,cx,bad){
  const b=edCageBox(x,y),col=bad?'#ff4a4a':'#7fff7f',a=ctx.globalAlpha;ctx.globalAlpha=1;
  ctx.fillStyle=bad?'rgba(255,74,74,0.18)':'rgba(127,255,127,0.12)';ctx.fillRect(b.x0*TS-cx,b.y0*TS,(b.x1-b.x0+1)*TS,(b.y1-b.y0+1)*TS);
  ctx.strokeStyle=col;ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.strokeRect(b.x0*TS-cx+0.5,b.y0*TS+0.5,(b.x1-b.x0+1)*TS-1,(b.y1-b.y0+1)*TS-1);ctx.setLineDash([]);
  ctx.fillStyle=col;ctx.fillRect(b.x0*TS-cx,y*TS,3*TS,2);   // pământul de sub ea
  ctx.fillRect(b.x0*TS-cx+5,y*TS-4,6,2);ctx.fillRect(b.x0*TS-cx+7,y*TS-7,2,3);   // aici aterizează curcanul
  ctx.globalAlpha=a;
}
// Un perimetru punctat (fill = și umplut ușor)
function edBox(b,cx,bad,fill){
  const a=ctx.globalAlpha;ctx.globalAlpha=1;
  if(fill||bad){ctx.fillStyle=bad?'rgba(255,74,74,0.18)':'rgba(127,255,127,0.10)';ctx.fillRect(b.x0*TS-cx,b.y0*TS,(b.x1-b.x0+1)*TS,(b.y1-b.y0+1)*TS);}
  ctx.strokeStyle=bad?'#ff4a4a':'#7fff7f';ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.strokeRect(b.x0*TS-cx+0.5,b.y0*TS+0.5,(b.x1-b.x0+1)*TS-1,(b.y1-b.y0+1)*TS-1);ctx.setLineDash([]);
  ctx.globalAlpha=a;
}
// Un curent de aer pe hartă (x în coloanele zonei; za = unde începe zona)
function edWindBox(c,za,cx,ghost){
  const X=(c.x+za)*TS-cx,Y=c.y*TS,w=c.w*TS,h=c.h*TS,a=ctx.globalAlpha;ctx.globalAlpha=1;
  ctx.fillStyle=ghost?'rgba(159,216,255,0.25)':'rgba(159,216,255,0.12)';ctx.fillRect(X,Y,w,h);
  ctx.strokeStyle='#9fd8ff';ctx.lineWidth=1;ctx.setLineDash([3,2]);ctx.strokeRect(X+0.5,Y+0.5,w-1,h-1);ctx.setLineDash([]);
  // săgețile, una la 2 pătrate
  const vx=c.dir==='left'?-1:c.dir==='right'?1:0,vy=c.dir==='up'?-1:c.dir==='down'?1:0;ctx.fillStyle='#ffffff';
  for(let ty=0;ty<c.h;ty+=2)for(let tx=0;tx<c.w;tx+=2){const mx=X+tx*TS+8,my=Y+ty*TS+8;
    for(let i=-3;i<=3;i++)ctx.fillRect(mx+vx*i,my+vy*i,1,1);   // coada
    for(let i=1;i<=2;i++){ctx.fillRect(mx+vx*3-vx*i+vy*i,my+vy*3-vy*i+vx*i,1,1);ctx.fillRect(mx+vx*3-vx*i-vy*i,my+vy*3-vy*i-vx*i,1,1);}}   // vârful
  // mânerul din colț: mărimea
  if(!ghost&&ED.tool.mode==='pointer'){const hx=X+w-4,hy=Y+h-4;ctx.fillStyle='#14121c';ctx.fillRect(hx-1,hy-1,5,5);ctx.fillStyle='#9fd8ff';ctx.fillRect(hx,hy,3,3);}
  ctx.globalAlpha=a;}
// Peste lume, cu camera sus / jos
function drawEditOverlay(){const cy=Math.round(cam.y);ctx.save();ctx.translate(0,-cy);try{drawEditMarks(cy);}finally{ctx.restore();}}
function drawEditMarks(cy){
  const cx=Math.round(cam.x),x0=Math.floor(cx/TS),x1=Math.min(cols-1,x0+W/TS+1),L=CUSTOM.L,main=ED.region==='main';
  if(ED.grid!==false){ctx.fillStyle='rgba(255,255,255,0.07)';   // grila (se poate ascunde)
    for(let x=-(cx%TS);x<W;x+=TS)ctx.fillRect(x,cy,1,VH);
    for(let y=Math.floor(cy/TS)*TS+TS;y<cy+VH;y+=TS)ctx.fillRect(0,y,W,1);
    ctx.fillStyle='rgba(255,210,63,0.35)';if(cy<0)ctx.fillRect(0,0,W,1);if(cy>0)ctx.fillRect(0,ED_VH,W,1);}   // rândul 0 și marginea de jos din joc (1920×1080)
  const BZ=main?L:L.cave,ba=main?0:edZone().a,bm=new Map(((BZ&&BZ.boxes)||[]).map(b=>[(b[0]+ba)+','+b[1],b])),BIMG={grain:GRAIN,berry:BERRY,ice:ICEBERRY,wind:DANDELION,coin:COIN};   // ce iese din blocuri
  for(let ty=topRow;ty<botRow;ty++)for(let tx=x0;tx<=x1;tx++){const c=grid[ty][tx],x=tx*TS-cx,y=ty*TS;
    // Blocul cu putere: semn roșu, ca să nu-l confunzi cu M
    if(c==='H'){ctx.fillStyle='#e8323e';ctx.fillRect(x+11,y+1,4,4);ctx.fillStyle='#fff';ctx.fillRect(x+12,y+2,2,2);
      const b=bm.get(tx+','+ty)||[tx,ty,'grain','auto'];{ctx.fillStyle='rgba(0,0,0,0.55)';ctx.fillRect(x,y+8,TS,8);   // mic | mare (și cel obișnuit)
        for(const [k,ox] of [[b[2],0],[b[3],8]]){const im=BIMG[k];if(k==='auto'){ctx.drawImage(BERRY,x+ox,y+8,5,5);ctx.drawImage(ICEBERRY,x+ox+3,y+11,5,5);}else if(im){ctx.drawImage(im,x+ox,y+8,8,8);}else{ctx.fillStyle='#aaa';ctx.fillRect(x+ox+3,y+11,2,2);}}}}
    // Pana din cărămidă și pana ascunsă
    else if(c==='P')ctx.drawImage(GOLD_PANA,x+5,y+1);
    else if(c==='V'){ctx.globalAlpha=0.45;ctx.drawImage(GOLD_PANA,x+5,y+1);ctx.globalAlpha=1;ctx.strokeStyle='rgba(255,210,63,0.8)';ctx.setLineDash([2,2]);ctx.strokeRect(x+0.5,y+0.5,TS-1,TS-1);ctx.setLineDash([]);}}
  // Startul: pe drum sau în peșteră
  {const cs=Number.isInteger(L.cstart);if(main!==cs){const sx=main?L.start:edZone().a+L.cstart,sy=edStartRow(sx)*TS;
    ctx.globalAlpha=0.9;ctx.drawImage(TKS.A.r,sx*TS-cx,sy-16);ctx.globalAlpha=1;
    edLabel('START',sx*TS-cx+8,sy-24,'#ffd23f');}}
  if(main){
    // Găurile peșterii
    if(under)for(const [hx,s] of [[under.x,'INTRARE'],[under.x2,'IEȘIRE']]){const x=hx*TS-cx;
      ctx.strokeStyle='rgba(159,232,255,0.9)';ctx.setLineDash([3,2]);ctx.strokeRect(x+0.5,12*TS+0.5,SUB_SHAFT*TS-1,2*TS-1);ctx.setLineDash([]);
      edLabel(s,x+TS,12*TS-8,'#9fe8ff');}
  }
  // Locul coliviei, mereu: verde = liber, roșu = stricat
  {const CZ=main?L:L.cave,ca=main?0:edZone().a;if(CZ&&CZ.cage)edCageZone(CZ.cage.x+ca,CZ.cage.y,cx,!!edCageWhy(CZ,CZ.cage.x,CZ.cage.y));}
  // Aerul de deasupra găurilor peșterii
  if(main&&L.cave)for(const k of ['in','out'])edBox(edHoleBox(L,k),cx,!!edHoleWhy(L,k),true);
  // Curenții de aer: chenar punctat, săgeți, dungi care curg
  {const WZ=main?L:L.cave,wa=main?0:edZone().a;if(WZ)for(const c of WZ.winds||[])edWindBox(c,wa,cx,false);}
  // Drumul fiecărei platforme: verde = liber, roșu = ceva în cale
  const PZ=main?L:L.cave,pa=main?0:edZone().a,sh=b=>({x0:b.x0+pa,x1:b.x1+pa,y0:b.y0,y1:b.y1});   // în peșteră: coordonatele camerei
  if(PZ)for(const p of PZ.plats||[])edBox(sh(edPlatBox(p)),cx,!!edPlatWhy(PZ,p),p.kind==='move');
  // Mânerele platformelor: capătul (lungimea) și capătul drumului (cât merge)
  if(PZ)for(const p of PZ.plats||[]){const on=ED.tool.mode==='pointer',a=on?1:0.55;ctx.globalAlpha=a;
    const ex=(p.x+pa+p.w)*TS-cx;ctx.fillStyle='#14121c';ctx.fillRect(ex-3,p.y*TS-1,3,8);ctx.fillStyle='#ffd23f';ctx.fillRect(ex-2,p.y*TS,1,6);
    if(p.kind==='move'){const hx=(pa+(p.ax==='x'?p.x+p.w-1+p.range:p.x+((p.w-1)>>1)))*TS-cx+8,hy=(p.ax==='x'?p.y:p.y+p.range)*TS+3;
      ctx.fillStyle='#14121c';ctx.fillRect(hx-3,hy-3,7,7);ctx.fillStyle='#ffd23f';ctx.fillRect(hx-2,hy-2,5,5);ctx.fillStyle='#14121c';ctx.fillRect(hx,hy,1,1);}
    ctx.globalAlpha=1;}
  // În cameră: puțul în care cazi și cel prin care ieși
  if(!main&&under){const o=under.opt||{};for(const [sx,s,col,H] of [[under.en,'AICI CAZI','#9fe8ff',o.inH||6],[under.ex,'IEȘIRE','#7fff7f',o.outH||6]]){const x=sx*TS-cx;
    ctx.strokeStyle=col;ctx.setLineDash([3,2]);ctx.strokeRect(x+0.5,0.5,SUB_SHAFT*TS-1,H*TS-1);ctx.setLineDash([]);edLabel(s,x+TS,H*TS+4,col);
    // mânerul: tras în sus/jos schimbă înălțimea
    const hx=x+TS,hy=H*TS-2;ctx.fillStyle='#14121c';ctx.fillRect(hx-5,hy-2,11,5);ctx.fillStyle=col;ctx.fillRect(hx-4,hy-1,9,3);}}
  // Bucata aleasă (Mutare) și obiectul arătat (Pointer)
  {const za=edZone().a,R=(r,col,dash)=>{if(!r)return;ctx.strokeStyle=col;ctx.lineWidth=1;ctx.setLineDash(dash?[3,2]:[]);
    ctx.strokeRect((r.x0+za)*TS-cx+0.5,r.y0*TS+0.5,(r.x1-r.x0+1)*TS-1,(r.y1-r.y0+1)*TS-1);ctx.setLineDash([]);};
    if(ED.marks.sel){const r=ED.marks.sel;ctx.fillStyle='rgba(159,232,255,0.12)';ctx.fillRect((r.x0+za)*TS-cx,r.y0*TS,(r.x1-r.x0+1)*TS,(r.y1-r.y0+1)*TS);R(r,'#9fe8ff',true);}
    R(ED.marks.hi,'#ffd23f',false);}
  const h=ED.hover;if(!h)return;
  if(ED.place){edPlaceGhost(h,cx);return;}
  const t=ED.tool,d=ED.down;
  // Dreptunghiul, cât tragi
  if(t.mode==='rect'&&d){const ax=Math.min(d.x,h.x),bx=Math.max(d.x,h.x),ay=Math.min(d.y,h.y),by=Math.max(d.y,h.y);
    const er=d.b===2;ctx.fillStyle=er?'rgba(255,74,74,0.25)':'rgba(255,210,63,0.25)';ctx.fillRect(ax*TS-cx,ay*TS,(bx-ax+1)*TS,(by-ay+1)*TS);
    ctx.strokeStyle=er?'#ff4a4a':'#ffd23f';ctx.lineWidth=1;ctx.strokeRect(ax*TS-cx+0.5,ay*TS+0.5,(bx-ax+1)*TS-1,(by-ay+1)*TS-1);return;}
  const X=h.x*TS-cx,Y=h.y*TS;
  const box=col=>{ctx.strokeStyle=col;ctx.lineWidth=1;ctx.strokeRect(X+0.5,Y+0.5,TS-1,TS-1);};
  if(t.mode==='erase'||(d&&d.b===2)){box('#ff4a4a');return;}
  if(t.mode==='pointer'){box('#ffffff');return;}
  if(t.mode==='pick'){box('#7fff7f');return;}
  const e=t.el,o=t.opt||{};ctx.globalAlpha=0.6;
  const sr=e==='I'&&ED.region==='main'&&L.grid[h.y]?(edSlickOk(L,h.x,h.y)?h.y:h.y+1<ED_ROWS&&L.grid[h.y][h.x]==='.'&&edSlickOk(L,h.x,h.y+1)?h.y+1:null):null;   // strat pe bloc
  const ip=e==='I'&&ED.region==='main'&&L.plats.find(p=>h.y===p.y&&h.x>=p.x&&h.x<p.x+p.w);   // pe platformă
  if(ip){ctx.fillStyle='#dff4ff';ctx.fillRect(X,Y-1,TS,4);}
  else if(sr!==null){ctx.fillStyle='#dff4ff';ctx.fillRect(X,sr*TS-1,TS,5);}
  else if(e==='I'){if(h.y>=12&&L.grid[12]&&L.grid[12][h.x]==='.'){ctx.fillStyle='#dff4ff';ctx.fillRect(X,12*TS,TS,6);}}   // pe apă: gheața lacului
  else if(e==='water'){ctx.fillStyle=theme.water.body;ctx.fillRect(X,12*TS+5,TS,2*TS-5);}
  else if(ED_TILES.includes(e)){const img=e==='D'?(ED.region==='cave'?tiles.D:tiles.G):e==='Z'?tiles.ZG:e==='W'?tiles.WG:e==='Y'?tiles.Yv[0]:e==='M'?tiles.M[0]:e==='H'?({ice:tiles.A,fire:tiles.R,wind:tiles.Q}[o.kind]||tiles.M)[0]:e==='^'?tiles[ED_SPIKES[o.dir]||'^']:tiles[e];if(img)ctx.drawImage(img,X,Y);}
  else if(e==='coin')ctx.drawImage(COIN,X+2,Y+2);
  else if(e==='boy'||e==='man')ctx.drawImage((e==='boy'?BOY:MAN).A.r,X,Y+TS-20);
  else if(e==='mole'){ctx.drawImage(MOLE.A.r,X-2,Y+TS-20);drawPick(X,Y+TS-20,1,'hold');}
  else if(e==='racc')ctx.drawImage(RACC.SIT.l,X+2,Y+TS-16);   // ca în drawRacc: în fund, cu fața spre dreapta
  else if(e==='bomb')ctx.drawImage(BOMB.A.r,X,Y+TS-16);
  else if(e==='cp'){let fr,bad=false;   // perimetrul: verde unde se poate pune
    if(ED.region==='cave')fr=edStartRow(h.x);else{const f=L.grid[h.y]&&h.x<L.w?cpFloor(L,h.x,h.y):null;bad=!!cpWhy(L,h.x,f,h.y);fr=f??h.y+1;}
    edBox({x0:h.x,x1:h.x,y0:fr-3,y1:fr-1},cx,bad,true);ctx.globalAlpha=0.6;const dy=fr*TS-192;ctx.fillStyle='#cfd3dc';ctx.fillRect(X+7,146+dy,2,46);ctx.fillStyle='#8a8a9a';ctx.fillRect(X+9,148+dy,12,9);}
  else if(e==='start')ctx.drawImage(TKS.A.r,X,edStartRow(h.x)*TS-16);
  else if(e==='gopen')ctx.drawImage(GOLD_PANA,X+5,Y+1);
  else if(e==='gbrick'){ctx.drawImage(tiles.B,X,Y);ctx.drawImage(GOLD_PANA,X+5,Y+1);}
  else if(e==='ghidden')ctx.drawImage(GOLD_PANA,X+5,Y+1);
  else if(e==='cage'){const cy=Math.min(13,h.y+1),CZ=ED.region==='main'?L:L.cave,bad=!!edCageWhy(CZ,h.x-edZone().a,cy);edCageZone(h.x,cy,cx,bad);ctx.globalAlpha=0.75;drawCageBars(X+8,cy*TS,false,0);}
  else if(e==='door'){const cy=Math.min(13,h.y+1),CZ=ED.region==='main'?L:L.cave,bad=!!edDoorWhy(CZ,h.x-edZone().a,cy);edBox({x0:h.x,x1:h.x,y0:cy-2,y1:cy-1},cx,bad,true);ctx.globalAlpha=0.75;ctx.drawImage(doorImg(false,ED.region==='main'&&!!theme.snow),X,cy*TS-DOOR_H);}
  else if(e==='wind'){ctx.globalAlpha=1;const dr=d&&d.b!==2,za=edZone().a;   // cât tragi, atât de mare
    edWindBox({x:(dr?Math.min(d.x,h.x):h.x)-za,y:dr?Math.min(d.y,h.y):h.y,w:dr?Math.abs(h.x-d.x)+1:1,h:dr?Math.abs(h.y-d.y)+1:1,dir:o.dir||'up',speed:o.speed||3},za,cx,true);}
  else if(e==='mvx'||e==='mvy'||e==='fall'){
    // Cât tragi, atât de lungă e
    const drag=d&&d.b!==2,w=drag?Math.abs(h.x-d.x)+1:(o.w|0)||(e==='fall'?1:3),PX=drag?Math.min(h.x,d.x)*TS-cx:X,PY=drag?d.y*TS:Y;
    {const GZ=ED.region==='main'?L:L.cave,za=edZone().a,gx=(drag?Math.min(h.x,d.x):h.x)-za,gy=drag?d.y:h.y;
      const gp=e==='fall'?{kind:'fall',x:gx,y:gy,w}:{kind:'move',x:gx,y:gy,w,ax:e==='mvx'?'x':'y',range:Math.max(1,Math.min((o.range|0)||1,e==='mvy'?13-gy:GZ.w-gx-w))};
      const b=edPlatBox(gp);edBox({x0:b.x0+za,x1:b.x1+za,y0:b.y0,y1:b.y1},cx,!!edPlatWhy({...GZ,plats:(GZ.plats||[]).filter(p=>!(p.x===gx&&p.y===gy))},gp),true);}
    for(let i=0;i<w;i++)ctx.drawImage(e==='fall'?PLANK_WORN[i%2]:tiles['='],PX+i*TS,PY);
    if(e!=='fall'){const r=(o.range|0)||1;ctx.fillStyle='rgba(255,255,255,0.8)';
      if(e==='mvx')for(let x=PX+2;x<PX+(w+r)*TS-2;x+=4)ctx.fillRect(x,PY+3,1,1);else for(let y=PY+2;y<=PY+r*TS+6;y+=4)ctx.fillRect(PX+w*TS/2,y,1,1);}
    if(drag){ctx.globalAlpha=1;edLabel(w+'',PX+w*TS/2,PY-8,'#ffd23f');}}
  else if(e==='sign'){ctx.fillStyle='#5a3510';ctx.fillRect(X+6,40,6,152);ctx.fillRect(X+60,40,6,152);ctx.fillStyle='#6a4018';ctx.fillRect(X+2,40,70,8);ctx.fillStyle='#c8962c';ctx.fillRect(X+32,51,8,8);}   // poarta cu clopot
  else if(e==='rest'){ctx.fillStyle='#a8442a';ctx.fillRect(X,130,192,62);ctx.fillStyle='#16121a';ctx.fillRect(X-8,110,208,20);}
  else if(e==='cafe'){const gy=edCafeRow(L,h.x,h.y),bad=!!edCafeWhy(L,h.x,gy),dy=((gy??12)-12)*TS;   // pe pământul de sub click
    ctx.fillStyle=bad?'#c04040':'#6e5040';ctx.fillRect(X,139+dy,96,53);ctx.fillStyle=bad?'#802828':'#3e3238';ctx.fillRect(X-6,98+dy,108,26);}
  else if(e==='cavein'||e==='caveout'){const k=e==='cavein'?'in':'out',tc={...L,cave:L.cave?{...L.cave,[k==='in'?'x':'x2']:h.x}:{x:h.x,x2:h.x}};
    edBox(edHoleBox(tc,k),cx,!!edHoleWhy(tc,k),true);ctx.fillStyle='#9fe8ff';ctx.fillRect(X,12*TS,SUB_SHAFT*TS,2*TS);}
  else if(e==='gem'||e==='bat'||e==='icicle'||e==='pool'){
    // Tavanul de deasupra și podeaua de dedesubt: acolo se lipește
    const SOL='DXBMHARQ',dr=e==='pool'&&d&&d.b!==2,sx=dr?d.x:h.x,sy=dr?d.y:h.y,inS=SOL.includes(grid[sy][sx]);
    let hr=sy;while(hr>topRow&&!SOL.includes(grid[hr-1][sx]))hr--;let fr=sy;while(fr<ROWS&&!SOL.includes(grid[fr][sx]))fr++;
    const z=edZone(),wall=h.x-z.a<=1||h.x-z.a>=z.w-2;
    if(inS);
    else if(e==='bat'){ctx.fillStyle='#3a3048';ctx.fillRect(X+2,hr*TS,12,5);}
    else if(e==='icicle'){ctx.fillStyle='#8a7a6a';for(let i=0;i<10;i++)ctx.fillRect(X+3+(i>>1),hr*TS+i,10-i,1);}
    else if(e==='pool'){const ax=dr?Math.min(d.x,h.x):h.x,w=dr&&d.x!==h.x?Math.abs(h.x-d.x)+1:3;ctx.fillStyle='#4a8ad0';ctx.fillRect(ax*TS-cx,fr*TS-4,w*TS,4);}
    else{ctx.fillStyle='#a070f0';if(wall)ctx.fillRect(X+4,Y+5,8,6);else if(h.y-hr<=1)ctx.fillRect(X+5,hr*TS,6,12);else ctx.fillRect(X+5,fr*TS-12,6,12);}}
  else if(e==='cin'||e==='cout'){ctx.fillStyle=e==='cin'?'#9fe8ff':'#7fff7f';ctx.fillRect(X,0,SUB_SHAFT*TS,6*TS);}
  ctx.globalAlpha=1;box('rgba(255,255,255,0.8)');
}
// Comenzile de la editor.html
const ED_CMDS={
  edHello(){edIcons();ED.view='';},
  edLevel(d){if(G.state==='edit'||G.state==='title')edShow(d.L);else edUse(d.L);},
  edGrid(d){ED.grid=!!d.v;},
  edPlace(d){ED.place=!!d.v;},
  // Din secțiunea Test: viteza, cheia, curcanul de aur, hitbox-urile, forma de la start
  edTest(d){const k=!!d.key;if(k!==!!G.testKey&&G.state==='play')G.hasKey=k;
    ED.test={form:['small','big','fire','ice','wind'].includes(d.form)?d.form:'small'};G.speed=[0.25,0.5,1,1.5].includes(+d.speed)?+d.speed:1;G.testKey=k;G.testGold=!!d.gold;G.showHB=!!d.hb;
    const lk=!!d.lucky;if(lk!==!!G.testLucky&&G.state==='play'&&player)player.lucky=lk?luckyAt(player):null;G.testLucky=lk;
    const st=['grain','berry','ice','wind'].includes(d.stash)?d.stash:null;if(st!==(G.testStash||null)&&G.state==='play')G.stash=st;G.testStash=st;},
  edForm(d){if(G.state==='play')testForm(d.form);},   // cât testezi: pe loc
  edCamY(d){if(G.state==='edit')cam.y=edCamClampY(+d.y||0);},
  edTool(d){ED.tool={mode:d.mode,el:d.el,opt:d.opt||{}};},
  edCam(d){if(G.state==='edit'){const z=edZone();cam.x=edCamClamp((z.a+(+d.x||0))*TS);}},
  edRegion(d){if(G.state!=='edit')return;ED.region=d.r==='cave'&&under?'cave':'main';G.inUnder=ED.region==='cave';cam.y=0;cam.x=edCamClamp(G.inUnder?under.a*TS:(under?under.x*TS-W/2:0));ED.view='';},
  edPlay(d){edPlay(d.L,d.from,d.god);},
  edStop(){if(G.state!=='edit')edStop();},
  edGod(d){G.god=!!d.v;},
  edMarks(d){ED.marks={sel:d.sel||null,hi:d.hi||null};},
};
if(EDIT){
  addEventListener('message',e=>{
    if(e.source!==window.parent||!(location.protocol==='file:'||e.origin===location.origin))return;
    const d=e.data;if(!d||typeof d.cmd!=='string'||!Object.prototype.hasOwnProperty.call(ED_CMDS,d.cmd))return;
    ED_CMDS[d.cmd](d);
  });
  // Mouse-ul pe hartă: pătrățelul de sub el (în coloanele zonei) ajunge la panou
  const tileOf=e=>{const r=cv.getBoundingClientRect(),z=edZone(),cy=Math.round(cam.y);
    return {x:clamp(Math.floor(((e.clientX-r.left)/r.width*W+Math.round(cam.x))/TS),z.a,z.a+z.w-1),y:clamp(Math.floor(((e.clientY-r.top)/r.height*VH+cy)/TS),topRow,ED.region==='cave'?ROWS-1:botRow-1)};};
  const send=(t,p,b)=>toParent({edPtr:{t,x:p.x-edZone().a,y:p.y,b,r:ED.region}});
  cv.addEventListener('pointerdown',e=>{if(G.state!=='edit')return;cv.setPointerCapture(e.pointerId);const p=tileOf(e);ED.hover=p;ED.down={x:p.x,y:p.y,b:e.button};send('down',p,e.button);});
  cv.addEventListener('pointermove',e=>{if(G.state!=='edit')return;const p=tileOf(e),h=ED.hover;
    if(h&&h.x===p.x&&h.y===p.y)return;ED.hover=p;send(ED.down?'move':'hover',p,ED.down?ED.down.b:-1);});
  const up=e=>{if(!ED.down)return;const b=ED.down.b;ED.down=null;if(G.state==='edit')send('up',tileOf(e),b);};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('pointerleave',()=>{if(!ED.down)ED.hover=null;});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  // Rotița mută harta
  cv.addEventListener('wheel',e=>{if(G.state!=='edit')return;e.preventDefault();if(e.altKey){cam.y=edCamClampY(cam.y+e.deltaY*0.6);return;}cam.x=edCamClamp(cam.x+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*0.6);},{passive:false});
  // Scurtăturile ajung la panou și când jocul are focusul
  addEventListener('keydown',e=>{
    // T: pornește / oprește testul (Shift+T: de aici)
    if(e.code==='KeyT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){e.preventDefault();toParent({edKey:e.shiftKey?'here':'test'});return;}
    if(G.state!=='edit')return;
    if(e.code==='Home'){e.preventDefault();cam.y=edCamClampY(0);return;}   // camera înapoi jos
    const k=(e.ctrlKey||e.metaKey)?(e.code==='KeyZ'?(e.shiftKey?'redo':'undo'):e.code==='KeyY'?'redo':e.code==='KeyS'?'save':null):({KeyP:'pointer',KeyB:'paint',KeyE:'erase',KeyR:'rect',KeyV:'move',KeyI:'pick',KeyG:'grid',Escape:'esc',Delete:'del',Backspace:'del'})[e.code]||(e.key==='?'?'help':null);
    if(k){e.preventDefault();toParent({edKey:k});}
  });
}
