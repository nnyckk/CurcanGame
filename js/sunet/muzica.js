'use strict';
// ===== MUZICA: melodiile și sequencer-ul =====
// --- Music sequencer
const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function P(str){return str.trim().split(/\s+/).map(t=>{if(t==='-')return 0;if(t==='.')return -1;const m=t.match(/^([A-G])(b|#)?(\d)$/);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);});}
function bassBars(bars){const out=[];for(const b of bars)for(let h=0;h<2;h++){const r=b[h]??b[0];for(let e=0;e<4;e++)out.push(e%2?r+12:r,0);}return out;}
// Piesa cafenelei e în swing: 3 pași pe timp
function walkBass(bars){const out=[];for(const b of bars)for(const n of b)out.push(n,0,0);return out;}
function chordTrack(bars){const out=[];for(const bar of bars){const a=new Array(12).fill(0);for(const [st,n,d] of bar)a[st]={n,d};out.push(...a);}return out;}
// Acordurile, fără fundamentală
const JZ={F:[57,60,64,67],D7:[54,57,60,64],Gm:[58,62,65,69],C7:[58,62,64,69],Am:[55,60,64,67],Bb:[57,62,65,69],Bbm:[56,61,65,68],Eb7:[55,58,61,65]};
// Ritmul acordurilor
const comp1=c=>[[0,JZ[c],2],[5,JZ[c],7]],comp2=(a,b)=>[[0,JZ[a],5],[6,JZ[b],6]];
// Scris în optimi: fiecare cuvânt ține 2 pași
function P8(str){return P(str.trim().split(/\s+/).map(t=>t==='.'?'. .':t==='-'?'- -':t+' -').join(' '));}
// Bas săltăreț (um-pa pe optimi) și bas liniștit (fundamentala și cvinta, pe timpi)
function bounce(bars){const out=[];for(const [r,f] of bars)for(let i=0;i<4;i++)out.push(r,-1,f,-1);return out;}
function rootFifth(bars){const out=[];for(const [r,f] of bars)out.push(r,0,0,-1,f,0,0,-1,r,0,0,-1,f,0,0,-1);return out;}
// Acorduri pe 16 pași: [pas, note, durată]; chuck = scurte pe contratimp, ca o chitară
function chord16(bars){const out=[];for(const bar of bars){const a=new Array(16).fill(0);for(const [st,n,d] of bar)a[st]={n,d};out.push(...a);}return out;}
const TR={G:[55,59,62],C:[55,60,64],D:[54,57,62],Em:[55,59,64],Am:[57,60,64],B7:[54,57,59,63]};
const chuck=c=>[2,6,10,14].map(st=>[st,TR[c],1]);
// Tema: acordurile și basul (fundamentală, cvintă) pe 16 măsuri
const TH_CH=['G','C','G','D','G','C','D','G','Em','C','G','D','C','G','D','G'];
const TH_BASS=[[43,50],[48,55],[43,50],[50,57],[43,50],[48,55],[50,57],[43,50],[40,47],[48,55],[43,50],[50,57],[48,55],[43,50],[50,57],[43,50]];
const SONGS={
  // Tema jocului: „Dimineață la fermă”, Sol major, săltăreață (meniul de start)
  title:{bpm:124,loop:true,leadType:'pulse',leadVol:0.065,leadMax:3,bassVol:0.28,chordVol:0.04,drums:'k.h.s.h.k.h.s.hh',
    lead:P8(`B4 - D5 B4 A4 G4 A4 B4   C5 - E5 C5 B4 A4 G4 -   D5 - B4 - G4 A4 B4 D5   A4 - - - . . . .
             B4 - D5 B4 A4 G4 A4 B4   C5 - E5 - G5 - E5 C5   D5 - C5 B4 A4 - B4 A4   G4 - - - . . . .
             G5 - E5 - D5 B4 - .      E5 - C5 - B4 A4 - .    D5 - B4 - G4 B4 D5 G5   F#5 - - - E5 - D5 -
             E5 - - D5 C5 - B4 -      D5 - - C5 B4 - A4 -    A4 B4 C5 D5 E5 - F#5 -  G5 - - - . . . .`),
    bass:bounce(TH_BASS),chords:chord16(TH_CH.map(chuck))},
  // Ziua: variație pe temă, aceleași acorduri, ceva mai liniștită
  main:{bpm:118,loop:true,leadType:'pulse',leadVol:0.065,leadMax:3,bassVol:0.28,chordVol:0.04,drums:'k.h.s.h.k.h.s.h.',
    lead:P8(`G4 B4 D5 - B4 - D5 -     E5 - C5 - G4 - C5 E5   D5 - B4 G4 D5 - B4 -    A4 B4 A4 F#4 D4 - . .
             G4 B4 D5 - G5 - D5 B4    C5 E5 G5 - E5 - C5 -  D5 E5 F#5 - A5 - F#5 D5  G5 - D5 - B4 - G4 -
             E5 - G5 - B5 - G5 E5     C5 - E5 - G5 - E5 C5  B4 - D5 - G5 - D5 B4    A4 - D5 - F#5 - E5 D5
             E5 - - - C5 - E5 -       D5 - - - B4 - D5 -    C5 B4 A4 B4 C5 D5 E5 F#5  G5 - - - . . . .`),
    bass:bounce(TH_BASS),chords:chord16(TH_CH.map(chuck))},
  // Noaptea: tema, o octavă mai jos și mai lentă, legată, cu acorduri care țin
  night:{bpm:88,loop:true,leadType:'triangle',leadVol:0.2,bassVol:0.26,chordVol:0.035,drums:'k.......h...h...',
    lead:null,bass:rootFifth(TH_BASS.map(([r,f])=>[r,f-12])),chords:chord16(TH_CH.map(c=>[[0,TR[c],14]]))},
  // Pădurea de brazi și iarna: tema, ca de Crăciun — clopoței sus, zurgălăi de sanie, acorduri de viori care țin
  winter:{bpm:112,loop:true,leadType:'bell',leadVol:0.07,leadMax:4,bassVol:0.26,chordType:'strings',chordVol:0.022,drums:'kjjjsjjjkjjjsjjJ',
    lead:null,bass:rootFifth(TH_BASS),chords:chord16(TH_CH.map(c=>[[0,TR[c],7],[8,TR[c],7]]))},
  // MesoCafe: jazz lent și liniștit, în Fa major, în swing
  cafe:{bpm:66,loop:true,leadType:'triangle',leadVol:0.18,bassVol:0.36,chordVol:0.055,drums:'q..R.rr..R.r',
    lead:P(`. . . . . C5 E5 - - D5 - C5     A4 - - - - . F#4 - A4 C5 - -
            Bb4 - - - - A4 Bb4 - D5 F5 - -   E5 - - - - . D5 - C5 Bb4 - G4
            A4 - - - - . . . E4 G4 - C5      B4 - - A4 - F#4 A4 - - - - .
            . . D5 F5 - E5 D5 - Bb4 G4 - E4  F4 - - - - - - - . . . C5
            D5 - - - - C5 D5 - F5 A5 - -     Ab5 - - - - F5 G5 - F5 Db5 - -
            C5 - - - - . E5 - D5 C5 - A4     C5 - - - - . A4 - B4 C5 - D5
            F5 - - - - D5 Bb4 - - - - .      . . G4 Bb4 - D5 E5 - D5 C5 - Bb4
            A4 - - - - C5 A4 - - F#4 - -     G4 - - - - . E4 - G4 Bb4 - .`),
    bass:walkBass([[41,45,48,49],[50,48,45,42],[43,45,46,47],[48,46,45,43],[45,48,52,51],[50,48,45,44],[43,50,48,40],[41,45,48,45],
      [46,50,53,47],[46,49,51,46],[45,48,52,51],[50,42,45,44],[43,46,50,49],[48,46,43,40],[41,45,50,44],[43,50,48,40]]),
    chords:chordTrack([comp1('F'),comp1('D7'),comp1('Gm'),comp1('C7'),comp1('Am'),comp1('D7'),comp2('Gm','C7'),comp1('F'),
      comp1('Bb'),comp2('Bbm','Eb7'),comp1('Am'),comp1('D7'),comp1('Gm'),comp1('C7'),comp2('F','D7'),comp2('Gm','C7')])},
  // Lupta cu Fermierul-Șef: tema în mi minor, ca o orchestră — alămuri, viori pe optimi, timpane
  boss:{bpm:152,loop:true,leadType:'brass',leadVol:0.075,leadMax:4,bassVol:0.3,chordType:'strings',chordVol:0.03,drums:'k.hsk.hsk.hsk.ss',
    lead:P8(`B4 - D5 B4 A4 G4 A4 B4   E5 - - - B4 - G4 -     C5 - E5 C5 B4 A4 G4 -    A4 - D5 - F#5 - A5 -
             B5 - A5 G5 F#5 - E5 -    G5 - F#5 E5 D5 - B4 -  D#5 - F#5 - A5 - F#5 D#5  B4 - - - D#5 - F#5 -
             A5 - E5 - C5 - E5 A5     G5 - E5 C5 A4 - C5 E5  G5 - E5 - B4 - E5 G5     F#5 - D5 B4 G4 - B4 D5
             E5 - G5 - C6 - B5 A5     F#5 - A5 - D6 - C6 B5  A5 G5 F#5 E5 D#5 E5 F#5 A5  B5 - - - B4 - - -`),
    bass:bassBars([[40],[40],[36],[38],[40],[40],[35],[35],[45],[45],[40],[40],[36],[38],[35],[35]]),
    chords:chord16(['Em','Em','C','D','Em','Em','B7','B7','Am','Am','Em','Em','C','D','B7','B7'].map(c=>[0,2,4,6,8,10,12,14].map(st=>[st,TR[c],1])))},
  // Peștera: lent, rece și gol, cu ecou; o inimă care bate și vânt prin galerii
  cave:{bpm:56,loop:true,echo:true,leadType:'sine',leadVol:0.12,bassVol:0.2,drums:'k..k....w.......k..k......p.....',
    lead:P(`D4 - - - - - - - . . . . F4 - - -
            E4 - - - - - Bb3 - - - - - . . . .
            A3 - - - - - - - . . . . C4 - C#4 -
            D4 - - - - - - - - - - - . . . .
            F4 - - - E4 - - - D4 - - - G#3 - - -
            A3 - - - - - - - . . . . . . . .
            D5 - - - - - . . C#5 - - - - - . .
            A4 - - - - - - - - - - - . . . .`),
    bass:P(`D2 - - - - - - - - - - - - - - - Bb1 - - - - - - - - - - - - - - -
           A1 - - - - - - - - - - - - - - - D2 - - - - - - - - - - - - - - -
           G1 - - - - - - - - - - - - - - - A1 - - - - - - - - - - - - - - -
           Bb1 - - - - - - - - - - - - - - - A1 - - - - - - - - - - - - - - -`)},
  // Povestea de la început: tema în Sol major, lentă, cu speranță — viori, timpane, ecou
  tale:{bpm:80,loop:true,echo:true,leadType:'strings',leadVol:0.07,bassVol:0.3,chordType:'strings',chordVol:0.022,
    drums:'T...............T.......t.......T...............T.......t.t.tttt',
    lead:P(`B4 - - - D5 - - - B4 - A4 - G4 - - -    C5 - - - - - - - E5 - - - C5 - B4 -
            D5 - - - - - B4 - G4 - - - A4 - B4 -    A4 - - - - - - - - - - - . . . .
            B4 - - - D5 - - - B4 - A4 - G4 - - -    E5 - - - - - - - G5 - - - E5 - C5 -
            D5 - - - - - - - F#5 - - - A5 - F#5 -   A4 - - - - - - - - - - - . . . .
            G4 - - - B4 - - - E5 - - - G5 - - -     G5 - - - - - E5 - C5 - - - E5 - - -
            B4 - - - D5 - - - G5 - - - B5 - - -     A5 - - - - - F#5 - D5 - - - A4 - - -
            C6 - - - - - B5 - A5 - - - G5 - - -     B5 - - - - - G5 - D5 - - - G5 - B5 -
            A5 - - - - - - - F#5 - - - D5 - - -     G5 - - - - - - - - - - - . . . .`),
    bass:[43,36,40,38,43,36,38,38,40,36,43,38,36,43,38,43].flatMap(r=>[r,0,0,0,0,0,0,0,r,0,0,0,0,0,0,0]),
    chords:chord16(['G','C','Em','D','G','C','D','D','Em','C','G','D','C','G','D','G'].map(c=>[[0,TR[c],16]]))},
  clear:{bpm:190,loop:false,drums:'k...k...k.......',lead:P('D5 F#5 A5 D6 - - A5 D6 - - - - - - - -'),bass:P('D3 - - - - - A2 D3 - - - - - - - -')},
  death:{bpm:170,loop:false,drums:'',lead:P('A4 Bb4 A4 G4 F#4 Eb4 D4 - - - - - . . . .'),bass:P('D3 - - - - - D2 - - - - - . . . .')},
  gameover:{bpm:120,loop:false,drums:'',lead:P('D5 - - A4 - - F#4 - - Eb4 - - D4 - - - - - - - . . . .'),bass:P('D3 - - - - - - - - Eb2 - - D2 - - - - - - - . . . .')},
  win:{bpm:170,loop:false,next:'title',drums:'k.h.s.h.k.h.s.h.',
    lead:P('D5 D5 D5 - A4 - D5 - F#5 - - - A5 - - - G5 F#5 Eb5 F#5 D5 - - - A5 - - - D6 - - - - - - - . . . .'),
    bass:bassBars([[38],[43,39],[38]])},
};
SONGS.night.lead=SONGS.title.lead.map(n=>n>0?n-12:n);   // noaptea: tema, o octavă mai jos
SONGS.winter.lead=SONGS.title.lead.map(n=>n>0?n+12:n);   // iarna: tema, o octavă mai sus, pe clopoței
// Toate piesele la fel de tare (măsurat: energia pe o buclă, basul cântărit mai puțin)
const SONG_GAIN={tale:1.1,title:1.29,main:1.28,night:1.01,winter:1.21,cafe:0.75,boss:0.9,cave:1.26,clear:0.88,death:1.32,gameover:1.27,win:0.96};
for(const k in SONG_GAIN)SONGS[k].gain=SONG_GAIN[k];
const seq={song:null,step:0,next:0,pending:null};
const SFX_JINGLE=0.46;   // jingle-urile pe sunete: cât muzica (0.32 față de 0.7)
// Meniul principal: muzica intră încet
const MUS_FADE=2.5;
function musicFade(d){const g=fadeG.gain,t=AC.currentTime;g.cancelScheduledValues(t);if(d>0){g.setValueAtTime(0,t);g.linearRampToValueAtTime(1,t+d);}else g.setValueAtTime(1,t);}
function playSong(n){if(!AC){seq.pending=n;return;}musicFade(n==='title'?MUS_FADE:0);seq.song=SONGS[n];seq.step=0;seq.next=AC.currentTime+0.06;}
function stopSong(){seq.song=null;seq.pending=null;}
function sched(){
  if(!AC||!seq.song)return;
  if(seq.next<AC.currentTime-0.2)seq.next=AC.currentTime+0.05;
  while(seq.song&&seq.next<AC.currentTime+0.15){
    const s=seq.song,sd=60/s.bpm/4,i=seq.step,out=s.echo?echoIn:s.loop?musicG:sfxG,k=(s.gain||1)*(s.loop?1:SFX_JINGLE);   // echo: ecoul de peșteră; fără buclă = sunet (merge și cu muzica oprită)
    if(!s.loop&&i>=s.lead.length){seq.song=null;if(s.next)playSong(s.next);break;}
    const li=i%s.lead.length,L=s.lead[li];
    if(L>0){let n=1;while(n<16&&s.lead[(li+n)%s.lead.length]===0&&(s.loop||li+n<s.lead.length))n++;if(s.leadMax)n=Math.min(n,s.leadMax);tone(s.leadType||'pulse',mtof(L),seq.next,sd*n*0.95,(s.leadVol||0.1)*k,out);}
    if(s.bass&&s.bass.length){const bi=i%s.bass.length,B=s.bass[bi];if(B>0){let n=1;while(n<16&&s.bass[(bi+n)%s.bass.length]===0)n++;tone('triangle',mtof(B),seq.next,sd*n*0.9,(s.bassVol||0.3)*k,out);}}
    // Acordurile: {n: notele, d: câți pași țin}
    if(s.chords){const c=s.chords[i%s.chords.length];if(c)for(const m of c.n)tone(s.chordType||'sine',mtof(m),seq.next,sd*c.d,(s.chordVol||0.04)*k,out);}
    if(s.drums){const d=s.drums[i%s.drums.length],t=seq.next;
      if(d==='k')tone('sine',160,t,0.12,0.5*k,out,40);
      else if(d==='s')noise(t,0.12,0.22*k,out,1800);
      else if(d==='h')noise(t,0.03,0.1*k,out,7000);
      // Peștera: vânt înfundat și o picătură
      else if(d==='w')noise(t,1.4,0.07*k,out,380,'lowpass');
      // Timpane: T lovitură mare, t mică (tremolo)
      else if(d==='T'){tone('sine',82,t,1.1,0.42*k,out,52);noise(t,0.3,0.08*k,out,220,'lowpass');}
      else if(d==='t')tone('sine',82,t,0.3,0.2*k,out,60);
      else if(d==='p')tone('sine',1300,t,0.08,0.05*k,out,600);
      // Zurgălăi de sanie: j încet, J mai tare
      else if(d==='j'||d==='J')noise(t,0.07,(d==='J'?0.14:0.07)*k,out,7500,'bandpass');
      // Jazz: r = ride, R = ride + perie pe tobă
      else if(d==='r'||d==='R'||d==='q'){noise(t,0.22,0.06*k,out,6500);
        if(d==='R')noise(t,0.16,0.1*k,out,2600,'bandpass');
        if(d==='q')tone('sine',105,t,0.16,0.26*k,out,52);}}
    seq.step++;seq.next+=sd;
  }
}
setInterval(sched,25);

