'use strict';
// ===== POWER-UP-URI: grăuntele, ardeiul iute =====
// Grăuntele auriu luminos
const GRAIN=mkSprite([
"....kk....",
"...kYYk...",
"..kYWYyk..",
".kYWYyyyk.",
".kYYyyyok.",
"kYyyyyyyok",
"kYyyyyyook",
"kyyyyyyook",
".kyyyyook.",
"..kooook..",
"...kkkk...",
],{k:'#7a4a00',Y:'#fff2a0',W:'#ffffff',y:'#ffc61a',o:'#e08a00'},false);
// Ardeiul iute: dă pene de foc
const BERRY=mkSprite([
"...gg.....","..gGGg....",".kkggkk...","kRRWrrrk..","kRWrrrrk..",".kRrrrok..",".kRrrrok..","..kRrrok..","...krrok..","....krrok.",".....kkok.",
],{k:'#5a0a10',R:'#ff7a7a',W:'#ffffff',r:'#e8202a',o:'#a01018',G:'#5ac04a',g:'#2a7a2a'},false);
// Afina înghețată — albastră, cu chiciură și coroniță
const ICEBERRY=mkSprite([
"....kk....",
"...kFFk...",
"..kFkkFk..",
".kBBbbbbk.",
"kBWWBbbFbk",
"kBWBbbbbdk",
"kBbbbFbbdk",
"kbbFbbbddk",
".kbbbbdFk.",
"..kddddk..",
"...kkkk...",
],{k:'#1a2a5a',B:'#8ab8f0',W:'#ffffff',b:'#4a6ad8',d:'#2a3a9a',F:'#dff4ff'},false);
// Schimbă mărimea curcanului păstrând picioarele pe loc
function setBig(b){
  const p=player,ow=p.w,oh=p.h;p.big=b;p.w=b?12:10;p.h=b?20:13;
  p.x+=(ow-p.w)/2;p.y+=oh-p.h;
}
function powerUp(x,y){
  addScore(1000,x,y);
  popup('GRĂUNTE!',player.x+player.w/2,player.y-14,'#ffd23f');   // ce ai luat
  if(!player.big){setBig(true);G.morph='size';G.growT=48;sfx.grow();}else stashSame('grain');   // ești deja mare: în traistă
}
// Ai deja o putere: noua merge în traistă (force: din traistă, o schimbă)
const hasPower=()=>player.fire||player.ice||player.wind;
function powerFire(x,y,force){
  addScore(1000,x,y);popup('ARDEI IUTE!',player.x+player.w/2,player.y-14,'#ff9a3a');
  if(player.fire||!force&&hasPower()){stashSame('berry');return;}   // în traistă
  // Chiar dacă e mic
  const wasSmall=!player.big;
  if(wasSmall)setBig(true);
  player.fire=true;player.ice=false;player.wind=false;G.morph=wasSmall?'size':'fire';G.growT=48;sfx.fireUp();
}
// Afina înghețată
function powerIce(x,y,force){
  addScore(1000,x,y);popup('AFINĂ!',player.x+player.w/2,player.y-14,'#9fe8ff');
  if(player.ice||!force&&hasPower()){stashSame('ice');return;}
  const wasSmall=!player.big;
  if(wasSmall)setBig(true);
  player.ice=true;player.fire=false;player.wind=false;G.morph=wasSmall?'size':'ice';G.growT=48;sfx.iceUp();
}
// Păpădia: puf alb cu semințe, pe o tulpină
const DANDELION=mkSprite([
"..k.k.k..",
".kWkWkWk.",
"kWwWwWwWk",
".kWwywWk.",
"kWwyYywWk",
".kWwywWk.",
"kWwWwWwWk",
".kWkgkWk.",
"..k.g.k..",
"....g....",
"...kgk...",
],{k:'#7a8a9c',W:'#ffffff',w:'#d0dcea',y:'#c8a860',Y:'#8a6a30',g:'#4aa83a'},false);
// Păpădia: curcanul aviator, planează
function powerWind(x,y,force){
  addScore(1000,x,y);popup('PĂPĂDIE!',player.x+player.w/2,player.y-14,'#ffffff');
  if(player.wind||!force&&hasPower()){stashSame('wind');return;}
  const wasSmall=!player.big;
  if(wasSmall)setBig(true);
  player.wind=true;player.fire=false;player.ice=false;G.morph=wasSmall?'size':'wind';G.growT=48;sfx.windUp();
}
