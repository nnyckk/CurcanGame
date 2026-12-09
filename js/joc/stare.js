'use strict';
// ===== STAREA JOCULUI, setările =====
const G={state:'title',t:0,level:0,lives:3,score:0,coins:0,time:300,hi:0,cp:null,frame:0,shake:0,stateT:0,music:true,sfx:true,menu:'main',sel:0,paused:false,final:false,tally:0,lastAlert:0};
try{G.hi=+localStorage.getItem('curcan_hi')||0;}catch(e){}
// Setările se țin minte în browser
// Volumul: trepte 0–10 (7 = cât era înainte)
const VOL_STEPS=10,VOL_DEF=7;G.musVol=VOL_DEF;G.sfxVol=VOL_DEF;
try{const s=JSON.parse(localStorage.getItem('curcan_settings')||'{}');G.music=s.music!==false;G.sfx=s.sfx!==false;G.goldSkin=!!s.gold;
  if(s.mv!=null)G.musVol=Math.max(0,Math.min(VOL_STEPS,s.mv|0));if(s.sv!=null)G.sfxVol=Math.max(0,Math.min(VOL_STEPS,s.sv|0));}catch(e){}
function saveSettings(){try{localStorage.setItem('curcan_settings',JSON.stringify({music:G.music,sfx:G.sfx,gold:!!G.goldSkin,mv:G.musVol,sv:G.sfxVol}));}catch(e){}}
// Volumul muzicii și al efectelor, după setări
function applyAudio(){if(!AC)return;const m=0.32*G.musVol/VOL_DEF;musicG.gain.value=G.music?(G.paused?m*0.19:G.duck?m*0.31:m):0;sfxG.gain.value=G.sfx?0.7*G.sfxVol/VOL_DEF:0;}   // duck: mai încet, la jocul cu note
function saveHi(){if(G.custRun||G.race)return;if(G.score>G.hi){G.hi=G.score;try{localStorage.setItem('curcan_hi',G.hi);}catch(e){}}}
let grid=null,cols=0,theme=THEMES[0],tiles=getTiles(0),bg=getBG(0),goal=null;
let player=null,enemies=[],coins=[],items=[],parts=[],popups=[],booms=[],scorches=[],bumps=[],cps=[],feathers=[],plats=[],boss=null,cafe=null;
const cam={x:0,y:0};
let topRow=0,botRow=ROWS;   // botRow: până unde se desenează (ROWS + rândurile de dedesubt)   // cel mai de sus rând folosit: 0 sau -SKY_ROWS
