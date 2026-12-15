'use strict';
// ===== FONTUL PIXEL =====
const FONT={
A:"EHHVHHH",B:"UHHUHHU",C:"EHGGGHE",D:"UHHHHHU",E:"VGGUGGV",F:"VGGUGGG",G:"EHGNHHF",H:"HHHVHHH",I:"E44444E",J:"72222IC",
K:"HIKOKIH",L:"GGGGGGV",M:"HRLLHHH",N:"HHPLJHH",O:"EHHHHHE",P:"UHHUGGG",Q:"EHHHLID",R:"UHHUKIH",S:"FGGE11U",T:"V444444",
U:"HHHHHHE",V:"HHHHHA4",W:"HHHLLLA",X:"HHA4AHH",Y:"HHA4444",Z:"V12488V",
"0":"EHJLPHE","1":"4C4444E","2":"EH1248V","3":"V2421HE","4":"26AIV22","5":"VGU11HE","6":"68GUHHE","7":"V124888","8":"EHHEHHE","9":"EHHF12C",
" ":"0000000","!":"4444404",".":"00000CC",",":"0000C48",":":"0CC0CC0","-":"000V000","?":"EH12404","/":"122488G",
a:"00E1FHF",b:"GGMPHHU",c:"00EGGHE",d:"11DJHHF",e:"00EHVGE",f:"698S888",g:"00FHHF1E",h:"GGMPHHH",i:"40C444E",j:"20622IC",
k:"GGIKOKI",l:"C44444E",m:"00QLLHH",n:"00MPHHH",o:"00EHHHE",p:"00UHHUGG",q:"00FHHF11",r:"00MPGGG",s:"00FGE1U",t:"88S8896",
u:"00HHHJD",v:"00HHHA4",w:"00HHLLA",x:"00HA4AH",y:"00HHHF1E",z:"00V248V","ı":"00C444E",
">":"8421248","<":"248G842","'":"4480000","+":"044V440","(":"2488842",")":"8422248","→":"042V240","←":"048V840","↑":"4EL4444","↓":"4444LE4","„":"00000AK","”":"AAK0000","@":"EHNLNGE","_":"000000V","%":"PQ248BJ","*":"04LEL40",";":"0CC0C48","=":"00V0V00",'"':"AA00000","#":"AAVAVAA","^":"4A00000"   // ghilimele
};
const DIA={'Ă':['A',1],'Â':['A',2],'Î':['I',2],'Ș':['S',3],'Ş':['S',3],'Ț':['T',3],'Ţ':['T',3],'É':['E',4],'ă':['a',5],'â':['a',6],'î':['ı',6],'ș':['s',3],'ş':['s',3],'ț':['t',3],'ţ':['t',3],'é':['e',7]};   // É, é: din MesoCafé
function txtChar(g,chr,x,y,sc){
  let ch=chr,m=0;if(DIA[ch]){m=DIA[ch][1];ch=DIA[ch][0];}
  const gl=FONT[ch]||FONT[' '];
  for(let r=0;r<gl.length;r++){const v=parseInt(gl[r],32);for(let b=0;b<5;b++)if(v&(16>>b))g.fillRect(x+b*sc,y+r*sc,sc,sc);}
  if(m===1){g.fillRect(x+sc,y-3*sc,sc,sc);g.fillRect(x+3*sc,y-3*sc,sc,sc);g.fillRect(x+2*sc,y-2*sc,sc,sc);}
  else if(m===2){g.fillRect(x+sc,y-2*sc,sc,sc);g.fillRect(x+3*sc,y-2*sc,sc,sc);g.fillRect(x+2*sc,y-3*sc,sc,sc);}
  else if(m===3){g.fillRect(x+2*sc,y+8*sc,sc,sc);g.fillRect(x+sc,y+9*sc,sc,sc);}
  else if(m===4){g.fillRect(x+3*sc,y-3*sc,sc,sc);g.fillRect(x+2*sc,y-2*sc,sc,sc);}
  else if(m===5){g.fillRect(x+sc,y,sc,sc);g.fillRect(x+3*sc,y,sc,sc);g.fillRect(x+2*sc,y+sc,sc,sc);}   // ă
  else if(m===6){g.fillRect(x+sc,y+sc,sc,sc);g.fillRect(x+3*sc,y+sc,sc,sc);g.fillRect(x+2*sc,y,sc,sc);}   // â, î
  else if(m===7){g.fillRect(x+3*sc,y,sc,sc);g.fillRect(x+2*sc,y+sc,sc,sc);}   // é
}
// Literele gata desenate: o literă = un drawImage. Doar pentru culori opace, scară întreagă, fără rotire/scalare
const GLYPHS=new Map(),OPAQUE=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
function glyphImg(chr,col,sc){const k=chr+'|'+col+'|'+sc;let c=GLYPHS.get(k);if(c)return c;
  if(GLYPHS.size>3000)GLYPHS.clear();
  const [gc,g]=mkCanvas(5*sc,13*sc);g.fillStyle=col;txtChar(g,chr,0,3*sc,sc);GLYPHS.set(k,gc);return gc;}
function txtRaw(g,s,x,y,col,sc){
  g.fillStyle=col;
  let fast=OPAQUE.test(col)&&sc>0&&sc%1===0&&x%1===0&&y%1===0&&g.globalCompositeOperation==='source-over';
  if(fast){const t=g.getTransform();fast=t.a===t.d&&t.a%1===0&&t.a>0&&t.b===0&&t.c===0&&t.e%1===0&&t.f%1===0&&(t.a===1||!g.imageSmoothingEnabled);}   // și la mărire întreagă
  for(const chr of s){
    if(fast){if(chr!==' ')g.drawImage(glyphImg(chr,col,sc),x,y-3*sc);}else txtChar(g,chr,x,y,sc);
    x+=6*sc;
  }
}
function txt(s,x,y,col='#fff',sc=1,al='l',sh='#000',g=ctx){
  s=String(s).toUpperCase();const w=[...s].length*6*sc-sc;
  if(al==='c')x-=Math.floor(w/2);else if(al==='r')x-=w;
  x=Math.round(x);y=Math.round(y);
  if(sh)txtRaw(g,s,x+sc,y+sc,sh,sc);
  txtRaw(g,s,x,y,col,sc);
}
// Text cu litere mici și mari, cum e scris
function txtMix(s,x,y,col='#fff',sc=1,sh=null,g=ctx){
  x=Math.round(x);y=Math.round(y);s=String(s);
  if(sh)txtRaw(g,s,x+sc,y+sc,sh,sc);
  txtRaw(g,s,x,y,col,sc);
}
// Titlu "drăguț": litere care se leagănă, contur alb
const cuteCache={};
function cuteLetter(ch,sc,fill,shadow){
  const k=ch+'|'+sc+fill+shadow;if(cuteCache[k])return cuteCache[k];
  const b=Math.floor(sc/2),ox=2,oy=3*sc+2;
  // Destul de înalt și pentru virgula de sub Ș și Ț
  const [c,g]=mkCanvas(5*sc+b+7,13*sc+b+8);
  const bold=(col,dx,dy)=>{for(let i=0;i<=b;i++)for(let j=0;j<=b;j++)txtRaw(g,ch,ox+dx+i,oy+dy+j,col,sc);};
  bold(shadow,2,3);
  for(const [rx,ry] of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]])bold('#ffffff',rx,ry);
  bold(fill,0,0);
  return cuteCache[k]={c,ox,oy,b};
}
function txtCute(s,cx,y,sc,fill,shadow,f=1){   // f: micșorare fină
  const chars=[...String(s).toUpperCase()],b=Math.floor(sc/2),adv=(6*sc+2+b)*f,w=chars.length*adv-(sc+2)*f,x0=Math.round(cx-w/2);
  chars.forEach((ch,i)=>{
    if(ch===' ')return;
    const L=cuteLetter(ch,sc,fill,shadow);
    const lx=x0+i*adv,by=y+Math.round(Math.sin(G.t*0.08+i*0.7)*1.5);
    if(f===1)ctx.drawImage(L.c,lx-L.ox,by-L.oy);else ctx.drawImage(L.c,lx-L.ox*f,by-L.oy*f,L.c.width*f,L.c.height*f);
  });
}
