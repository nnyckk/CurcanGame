'use strict';
// ===== CURCANUL AVIATOR (păpădia): desenele =====
// Ochelari de aviator, geacă cu blană, fular roșu; aripile mari doar când planează
// e/E/i: aripa din spate, mai închisă
const AV_PAL=Object.assign({},TK_PAL,{a:'#8a4e24',A:'#5c3014',c:'#b47640',Y:'#3a1e0a',S:'#e0222c',s:'#ff6a5a',f:'#f2e6c8',F:'#cbb68c',
  z:'#d8a24c',Z:'#8a5a20',Q:'#6ab8e8',q:'#b8ecff',e:'#6a3818',E:'#3e1c08',i:'#8a5228'});
// Capul, cu ochelarii pe ochi (ochiul se vede prin sticlă)
const AV_HEAD=TK_TOP.slice(0,10);
AV_HEAD.splice(4,5,
"WrW.r...kWWWzzzWWk..",
"rWgrW...kWWzWqqzWk..",
"WWrWgr..kAAzqqkZyyy.",
"rWWrWg..kWWzQqkZyyyo",
"WrWWrWg.kWWpZZZWrrk.");
// Geaca până la centură, dedesubt corpul negru
const AV_BODY=[
"rWWrWWkWkWkWkWrr....",
".WrWWkSSsSSSfFkrR...",   // fularul, sub blană
"..WrWkffFffFfFfkR...",   // gulerul de blană
"...WkaaaaaaaazAAk...",   // fermoarul
"....kaaaaaaaaYAAk...",
"....kaaaaaaaaAAAk...",
"....kaaaaaaaaYAAk...",
".....kAAAAzAAYAk....",
"......kBBBBBBBBk....",
".......kkBBBBkk.....",
];
const avOver=(rows,y0,ov)=>rows.map((r,y)=>{const o=ov[y-y0];if(!o)return r;return [...r].map((c,x)=>o[x]&&o[x]!=='.'?o[x]:c).join('');});
// Aripa lui de acum, cu blăniță spre geacă
const AV_WING_N=[13,[
"....knNnnnf",
"....knnNnnF",
"....kmnnNnf",
"....kNmnnnF",
".....kNnnf."]];
const AV_HB=AV_HEAD.concat(AV_BODY),avTopOf=hb=>avOver(hb,AV_WING_N[0],AV_WING_N[1]);   // hb: cap + corp (avatarul își pune al lui)
const AV_TOP=avTopOf(AV_HB);
// Aripa întinsă, din umăr: unghi 0 = drept în spate
function avWingPx(rx,ry,ang,len,wid,far,curl){
  const r=ang*Math.PI/180,dx=-Math.cos(r),dy=-Math.sin(r),nx=dy,ny=-dx,px=new Map();
  for(let y=-40;y<40;y++)for(let x=-40;x<40;x++){const vx=x+0.5-rx,vy=y+0.5-ry,a=vx*dx+vy*dy;let b=vx*nx+vy*ny;
    b+=curl*Math.max(0,a/len-0.55)**2*len;   // vârful ridicat
    if(a<0||a>len||b<-1.3)continue;const t=a/len,W=wid*(t<0.55?1:1-(t-0.55)*0.9);
    const fing=t>0.5&&(a%2.6)<0.9?1.6:0;   // vârfurile penelor
    if(b>W-fing||a>len-(b+1.3)*0.55)continue;
    px.set(x+','+y,far?(b<1?'i':Math.floor(a)%3===0&&b>1.5?'E':'e'):(b<1?'m':Math.floor(a)%3===0&&b>1.5?'N':'n'));}
  px.inner=new Map(px);   // fără contur
  for(const [k] of [...px]){const [x,y]=k.split(',').map(Number);if([[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>!px.has((x+u)+','+(y+v))))px.set(k,'k');}
  return px;}
const AV_PAD=10,AV_PADY=6,AV_ANG=[10,22];   // în spate, deasupra; unghiurile aripilor
// Bătaia, abia: cadre din 2 în 2 grade
const AV_OFF_MIN=-8,AV_OFF_MAX=8,AV_OFF_STEP=2,AV_OFFS=[];for(let o=AV_OFF_MIN;o<=AV_OFF_MAX;o+=AV_OFF_STEP)AV_OFFS.push(o);
// Planarea în 2 straturi: back (corp, aripa din spate), front (aripa din față); fularul trece între ele
function avGlideRows(off,hb=AV_HB){
  const W=20+AV_PAD,H=23+AV_PADY,g=Array.from({length:H},()=>Array(W).fill('.')),fr=Array.from({length:H},()=>Array(W).fill('.'));
  const bare=Array(AV_PADY).fill('.'.repeat(W)).concat(hb.concat(LEG_J).map(r=>'.'.repeat(AV_PAD)+r));
  const far=avWingPx(AV_PAD+10.5,AV_PADY+12,AV_ANG[1]+off,9.5,3.9,true,0.9),near=avWingPx(AV_PAD+9.5,AV_PADY+13,AV_ANG[0]+off,11.5,4.8,false,0.9);
  const tail=(x,y)=>{const k=bare[y].indexOf('k');return k>0&&x<k;},onBody=(x,y)=>bare[y]&&bare[y][x]!=='.'&&!tail(x,y);
  bare.forEach((r,y)=>{for(let x=0;x<W;x++){const c=r[x],f=far.get(x+','+y);g[y][x]=f&&(c==='.'||tail(x,y))?f:c;}});
  for(let [key,c] of near){const [x,y]=key.split(',').map(Number);if(y<0||y>=H||x<0||x>=W)continue;
    if(c==='k'&&onBody(x,y))c=near.inner.get(key);   // pe corp: iese din geacă
    fr[y][x]=c;}
  // Blănița de la gaura aripii
  const nb=new Set([...near.keys()].filter(k=>{const [x,y]=k.split(',').map(Number);return onBody(x,y);}));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!nb.has(x+','+y)&&'aAc'.includes(bare[y][x])&&[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>nb.has((x+u)+','+(y+v))))g[y][x]=(x+y)%2?'F':'f';
  return {back:g.map(a=>a.join('')),front:fr.map(a=>a.join(''))};}
const AV_GLIDE=AV_OFFS.map(o=>avGlideRows(o));
// Setul: stă, merge, sare (tkWalk, săritura elastică) și planarea
function avSet(pal,hb){const T=hb?avTopOf(hb):AV_TOP,gl=hb?AV_OFFS.map(o=>avGlideRows(o,hb)):AV_GLIDE;
  const s={A:spr(T.concat(LEG_A),pal),J:spr(T.concat(LEG_J),pal),I:spr(T.concat(LEG_A.slice(1)),pal)};
  s.DEAD=mkSprite(T.concat(LEG_A).reverse(),pal,false);tkWalk(s,T,pal,'big');
  s.GLB=gl.map(r=>spr(r.back,pal));s.GLF=gl.map(r=>spr(r.front,pal));return s;}
const TKW=avSet(AV_PAL);
// Aviatorul de aur: penele aurii, haina și fularul rămân ale lor
const AV_GPAL=Object.assign({},AV_PAL,TKG_PAL,{a:AV_PAL.a,A:AV_PAL.A,c:AV_PAL.c,Y:AV_PAL.Y,e:'#9a6410',E:'#6a4006',i:'#c8902c'}),TKGW=avSet(AV_GPAL);
const TKGW_SHEEN=sheenPx(AV_TOP,'.klaAcYSsfFzZQq');   // luciul: doar pe pene
const tkWind=()=>goldSkinOn()?TKGW:TKW;
// Rar, o înclinare lină a aripilor
const AV_BEAT=36,AV_FLAP_T=200;
function avWingIx(gT){const t=gT%AV_FLAP_T;let o=0;if(t<AV_BEAT){const v=Math.sin(t/AV_BEAT*TAU);o=v>0?v*AV_OFF_MAX:-v*AV_OFF_MIN;}
  return Math.round((o-AV_OFF_MIN)/AV_OFF_STEP);}
// Fularul roșu: din guler; pe sol spre spate, în zbor pe deasupra aripii
function avScarf(ax,ay,p){
  const face=p.face,run=Math.min(1,Math.abs(p.vx)/3),air=!p.onGround;
  for(const [len,oy,ph] of [[7,0,0],[5,1,1.3]])for(let i=0;i<len;i++){
    const k=i+1,sx=-face*(0.6+run*0.7+(air?0.3:0))*k,sy=air?(-0.32-Math.min(p.vy,2)*0.05)*k:(1-run)*k*0.5+run*k*0.1;
    const wave=Math.sin(G.t*(0.25+run*0.2)-i*0.8+ph)*(0.3+run*1.2+(air?0.8:0))*(i/len);
    ctx.fillStyle=i===len-1?'#7a0a10':((i>>1)%2)?'#a01018':'#e0222c';ctx.fillRect(Math.round(ax+sx),Math.round(ay+oy+sy+wave),2,2);}
}
