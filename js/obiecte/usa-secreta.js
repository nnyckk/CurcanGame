'use strict';
// ===== UȘA SECRETĂ: ↑ la ea și ieși pe drumul secret de pe hartă =====
let sdoor=null;
const DOOR_W=16,DOOR_H=33;   // cu 2 rânduri de zăpadă deasupra
function makeDoor(m){const d=m.doorDef;sdoor=d?{x:d.x*TS,y:d.y*TS-DOOR_H,gy:d.y*TS,open:false}:null;}
// Ușa: arc de piatră, lemn, steluță aurie
const DOOR_IMG={};
function doorImg(open,snow){const k=(open?1:0)+''+(snow?1:0);if(DOOR_IMG[k])return DOOR_IMG[k];
  const [cv2,g]=mkCanvas(DOOR_W,DOOR_H),P=(x,y,c)=>{g.fillStyle=c;g.fillRect(x,y,1,1);};
  const T=2,R=7.5,r=5.5,hw=(py,rr,top)=>{const d=py-top;return d>=rr?rr:d<0?-1:Math.sqrt(Math.max(0,rr*rr-(rr-d-0.5)**2));};
  const inO=(x,y)=>y<DOOR_H-1&&Math.abs(x+0.5-8)<=hw(y,R,T),inI=(x,y)=>y<DOOR_H-1&&Math.abs(x+0.5-8)<=hw(y,r,T+2);
  const STAR=["..#..",".###.","#####",".###.",".#.#."];
  for(let y=0;y<DOOR_H;y++)for(let x=0;x<DOOR_W;x++){
    if(y===DOOR_H-1){if(x>0&&x<15)P(x,y,'#4a4c5e');continue;}   // pragul
    if(inI(x,y)){
      if(open){P(x,y,x<5?(x===4?'#5a3216':'#8a5428'):y>DOOR_H-6?'#3a2a50':'#1a1030');continue;}   // deschisă: întuneric
      let c=x===5||x===10?'#5a3216':x===2||x===6||x===11?'#b07038':'#8a5428';
      if(y===T+8||y===T+21)c='#3a3a48';
      P(x,y,c);continue;}
    if(inO(x,y)){const edge=!inO(x-1,y)?'#b8bacb':!inO(x+1,y)?'#5d5f73':null;
      P(x,y,edge||((y-T)%6===5&&(x<2||x>13)?'#4a4c5e':Math.abs(x+0.5-8)<1.5&&y<T+3?'#c8cad8':'#8d8fa3'));}
    else if(snow&&(inO(x,y+1)||inO(x,y+2))&&!inO(x,y))P(x,y,inO(x,y+1)?'#ffffff':'#d8ecf8');   // zăpada de pe arc
  }
  if(!open){STAR.forEach((row,j)=>{for(let i=0;i<5;i++)if(row[i]==='#')P(6+i,T+12+j,j===4||i===0||i===4?'#b88a10':'#ffd23f');});
    P(11,T+17,'#ffd23f');P(11,T+18,'#b88a10');}   // clanța
  return DOOR_IMG[k]=cv2;}
// Lângă ușă, pe podea
const doorNear=()=>!!sdoor&&!G.race&&!!player&&!player.dead&&player.onGround&&overlap(player,{x:sdoor.x+3,y:sdoor.y+6,w:DOOR_W-6,h:DOOR_H-6});
function updateDoor(){
  if(!sdoor||G.race)return;
  if(G.t%26===0&&sdoor.x>cam.x-20&&sdoor.x<cam.x+W+20)   // sclipește, ca să se vadă
    parts.push({type:'twinkle',x:Math.round(sdoor.x+1+Math.random()*14),y:Math.round(sdoor.y+3+Math.random()*24),vx:0,vy:0,g:0,life:24,max:24});
  if(G.state==='play'&&doorNear()&&upPressed())secretExit();
}
// Ieșirea secretă: pe hartă se deschide drumul secret
function secretExit(){G.exitType='s';sdoor.open=true;sfx.pop();popup('DRUM SECRET!',sdoor.x+8,sdoor.y-6,'#ffd23f');levelClear(false);G.secretOut=true;}
function drawDoor(cx){if(!sdoor)return;const x=Math.round(sdoor.x-cx);if(x<-DOOR_W||x>W)return;
  ctx.drawImage(doorImg(sdoor.open,!!theme.snow&&!inUnder()),x,sdoor.y);}
function drawDoorHint(cx){if(G.state!=='play'||G.talk||!doorNear())return;upHint(Math.round(sdoor.x+8-cx)-4,sdoor.y-14);}
