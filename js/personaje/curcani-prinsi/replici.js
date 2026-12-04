'use strict';
// ===== CURCANII PRINȘI: cine sunt, ce spun =====
// Câte unul în fiecare nivel normal
const CAPT_INFO=[
  {id:'ferma',name:'DOAMNA GLU-GLU',line:'VAI, CE CAVALER! ÎȚI RĂMÂN DATOARE, DRAGĂ!'},
  {id:'noapte',name:"CONU' GUȘĂLAN",line:'MULȚUMESC, TINERE! FERMIERII N-AU MANIERE.'},
  {id:'dealuri',name:'NENEA PENEL',line:'URA, SUNT LIBER! MERSI, PRIETENE!'},
  {id:'pestera',name:'NENEA ȚEPOȘEL',line:'MUSTAȚA MEA ȚI-E DATOARE, TINERE!'},
  {id:'iarna',name:'TANTI PUFOAICA',line:'BRRR! MERSI, PUIȘORULE! CE BINE E AFARĂ!'},
];
// Moș Curcan, la final: după câți ai salvat
const CAPT_NUM=['','UN PRIETEN','DOI PRIETENI','TREI PRIETENI','PATRU PRIETENI'];
function captEndLine(n,all){
  if(!n)return 'SINGUR, FIULE? PE VREMEA MEA NU LĂSAM PE NIMENI ÎN COLIVIE!';
  if(n>=all)return 'TOȚI AICI! AZI CAFEAUA E DIN PARTEA CASEI. MDA... DOAR AZI.';
  return CAPT_NUM[n]+'! BINE, BINE... DAR AUD ÎNCĂ GLU-GLU-URI DIN PĂDURE.';
}
// După ce e liber: vorbește cu tine când apeși sus lângă el
const CAPT_TALK=[
  ['CE PENE FRUMOASE AI, DRAGĂ! MAI ALES COADA.','?UNELE BLOCURI NU LE VEZI. SARI ȘI UNDE PARE GOL, DRAGĂ.',
    '?PENELE DE AUR STAU ADESEA SUS DE TOT. CURAJ!','CĂRĂMIZILE LE SPARGI DOAR CÂND EȘTI MARE, PUIULE.'],
  ['UN CURCAN CU MANIERE NU FUGE... DECÂT DE FERMIERI.','?UITĂ-TE ȘI ÎN SPATE, TINERE. NU TOT CE E BUN E ÎNAINTE.',
    'UN GENTLEMAN SARE PE CAPUL FERMIERULUI. CU RESPECT.','?DE PE LOCURILE ÎNALTE VEZI MAI MULT. ȘTIU, AM MONOCLU.'],
  ['SARI MULT, ALEARGĂ MULT. AȘA FAC EU... ÎN GÂND.','?CE SCLIPEȘTE ÎN AER MERITĂ O SĂRITURĂ.',
    '?EU NU ZBOR, TU POATE DA. CAUTĂ PRIN LOCURI GREU DE AJUNS.','AI SĂRITURI BUNE PENTRU UN CURCAN. EU MĂ ÎNEC ȘI ÎN BALTĂ.'],
  ['AM CALCULAT: CINE STĂ PE LOC NU AJUNGE NICĂIERI.','?LOVEȘTE BLOCURILE DE JOS. UNELE ASCUND SECRETE.',
    '?AM CALCULAT: PENELE DE AUR NU STAU NICIODATĂ LA VEDERE.','MUSTAȚA MEA E NATURALĂ, SĂ ȘTII.'],
  ['ÎMBRACĂ-TE GROS, PUIȘORULE! PE DRUM E GREU.','?CAUTĂ PESTE TOT, PUIȘORULE. CELE MAI BUNE LUCRURI SUNT ASCUNSE.',
    '?CÂND SARI PE UN LOC CIUDAT, POATE AFLI CEVA.','CE CURCAN VOINIC AI AJUNS! MĂNÂNCI BINE.'],
];
// Prima replică: câte pene mai sunt; ? = indiciu, doar cât mai ai pene de găsit
function captChat(i,k){
  const n=golds.filter(g=>!g.taken&&!g.ghost).length;
  const l=[!n?'AI GĂSIT TOATE PENELE DE AUR DE AICI. BRAVO!':n===1?'MAI E O PANĂ DE AUR ASCUNSĂ PE AICI.':`MAI SUNT ${n} PENE DE AUR ASCUNSE PE AICI.`]
    .concat(CAPT_TALK[i].filter(t=>n||t[0]!=='?').map(t=>t.replace(/^[?]/,'')));
  return l[k%l.length];
}
