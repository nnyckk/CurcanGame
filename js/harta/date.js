'use strict';
// ===== HARTA LUMII: datele =====
const MAP_ROWS=16;
// Harta de pornire, cu nivelurile de acum
const HARTA_START=(()=>{const w=76,g=Array.from({length:MAP_ROWS},()=>Array(w).fill('.'));
  // Drum drept, din colț în colț
  const seg=(c,...p)=>{for(let i=1;i<p.length;i++){let [x,y]=p[i-1];const [x2,y2]=p[i];
    for(;;){g[y][x]=c;if(x===x2&&y===y2)break;x+=Math.sign(x2-x);y+=Math.sign(y2-y);}}};
  seg('#',[2,6],[5,6],[5,3],[12,3],[12,7],[17,7],[17,4],[25,4],[25,8],[30,8],[30,3],[43,3],[43,7],[52,7]);
  seg('#',[30,8],[37,8],[37,10]);   // spre cafenea
  seg('s',[17,8],[17,11],[37,11]);   // drumul secret
  return {v:1,w,zones:[37,57],grid:g.map(r=>r.join('')),
    nodes:[{id:'start',x:2,y:6,t:'start'},
      {id:'n1',x:5,y:6,t:'lvl',label:'1-1',lvl:'ferma'},
      {id:'n2',x:9,y:3,t:'lvl',label:'1-2',lvl:'noapte'},
      {id:'cp1',x:12,y:7,t:'cp'},
      {id:'n3',x:17,y:7,t:'lvl',label:'1-3',lvl:'dealuri'},
      {id:'n4',x:25,y:4,t:'lvl',label:'1-4',lvl:'pestera'},
      {id:'n5',x:30,y:8,t:'lvl',label:'1-5',lvl:'lac'},
      {id:'b1',x:37,y:10,t:'bonus',lvl:'bonus'},
      {id:'cp2',x:38,y:3,t:'cp'},
      {id:'n6',x:43,y:3,t:'lvl',label:'2-1',lvl:'padure'},
      {id:'n7',x:52,y:7,t:'lvl',label:'2-2',lvl:'iarna'}],
    locks:[{x:33,y:8,n:6}]};
})();
let HARTA=HARTA_START;
// Eticheta nivelului pe hartă (1-3)
const mapLabel=id=>{const n=HARTA.nodes.find(n=>n.lvl===id&&n.label);return n?n.label:null;};
