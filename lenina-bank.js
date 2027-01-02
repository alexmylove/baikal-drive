// Lenina 16, plot 103155558. Local x follows each surveyed wall.
// From the car the side wing appears first, then the banking hall,
// then the rounded junction with the recessed residential wing.
import {desktopTier} from './desktop-quality.js';
import {mark} from './history-tags.js';
import {axis,at} from './mesh.js';
import {pane} from './city-windows.js';
import {band,frame,sign,relief} from './city-parts.js';
import {roofHip,storey} from './city-parcels.js';
const salmon=0xe8ac8b,biscuit=0xf0c4a2,granite=0x837672;
const bronze=0x735037,gold=0xe4ba55,mullion=0x3e3330;
const lights=[0x484e53,0x666765,0x464340,0x605950,0x6f7475,0x47494b];
function window(b,p,x,y,w,h,i,near=true){
 // Inner court: one shaded atlas aperture instead of three overlapping
 // planes. Keep the same size, centre and storey rhythm on every wall.
 if(!near){pane(b,p,x,y,-.06,w,h,'bay',i%9,.65);return}
 const S=b.solid;
 band(S,p,x,y-.089,-.026,w+.18,h+.15,bronze);
 band(S,p,x,y,-.045,w,h,mullion);
 band(S,p,x,y+.093,-.062,w-.192,h-.19,lights[i%lights.length]);
 band(S,p,x,y+.08,-.091,.081,h-.18,mullion);
 band(S,p,x,y+h*.73,-.096,w-.1,.107,mullion);
 band(S,p,x,y-.11,-.12,w+.32,.126,0xe7c29c)
}
function recessedBalconies(b,p,w,near,snow){
 const S=b.solid,x=-w*.5+4.46;
 for(const h of [4.51,8.94,13.37]){
  S.box(p,x,h,-.804,5.1,.212,1.71,0xd39872);
  S.box(p,x,h+.206,-1.625,5.17,.085,.149,snow?0xe8ecf1:0xefbd96);
  for(const y of [.37,1.24])S.box(p,x,h+y,-1.561,5.02,.067,.088,mullion);
  for(const d of [-1,1]){
   S.box(p,x+2.436*d,h+.215,-.827,.061,1.073,.068,bronze);
   S.box(p,x+2.436*d,h+1.24,-.827,.065,.067,1.51,mullion)
  }
  const n=near?22:9;
  for(let j=0;j<=n;j++)band(S,p,x+4.92*(j/n-.5),h+.312,-1.559,.046,.967,mullion)
 }
 for(let j=0;j<6;j++)band(S,p,-w*.5+8.87,13.91+j*.461,-.047,17.41,.039,0xb78876);
 S.box(p,x-2.95,.36,-.151,.131,17.48,.21,0x897869)
}
function gallery(b,g,p,w){
 const S=b.solid,dx=w/6;
 relief(S,p,0,4.38,-.19,w+.57,12.61,.42,0xe4d9c4);
 for(let i=0;i<6;i++){
  const x=dx*(i-2.5),span=dx*.677;
  band(S,p,x,4.56,-.425,span+.235,10.02,bronze);
  band(S,p,x,4.68,-.44,span,9.78,0x473832);
  for(let row=0;row<3;row++){
   const y=4.69+row*3.23;
   band(S,p,x,y,-.469,span-.061,3.09,[0x69635b,0x776b56,0x594f43,0x695d50,0x514944,0x76664b][(row*3+i+2)%6]);
   band(S,p,x,y+2.36,-.487,span,.086,mullion);
   band(S,p,x,y+3.03,-.502,span,.149,mullion)
  }
  for(const k of [-2,-1,0,1,2])band(S,p,x+k*span*.244,4.68,-.51,k%2?.069:.119,9.8,mullion);
  for(const [y,h] of [[5.09,2.58],[8.29,2.56],[11.52,2.57]]){
   const u=x-span*.49;
   band(S,p,u+span*.119,y,-.485,span*.216,h,i%2?0x63513f:0x736047);
   band(S,p,u+span*.626,y+.19,-.485,span*.211,h-.19,i%3?0x655b4d:0x786948)
  }
  if(i!==5){
   const a=x+dx/2;
   relief(S,p,a,4.41,-.46,dx*.27,10.21,.3,0xe9e2d6);
   for(let j=1;j<9;j++)band(S,p,a,4.43+j*1.108,-.625,dx*.269,.026,0xb5aa98);
   relief(S,p,a,4.4,-.49,dx*.302,.37,.44,0xcfb8a1)
  }
 }
 relief(S,p,0,14.58,-.41,w+.16,2.18,.53,salmon);
 for(const y of [4.21,14.49,16.65]){
  S.box(p,0,y,-.435,w+.47,.226,.74,bronze);
  S.box(p,0,y+.134,-.48,w+.65,.19,.85,gold)
 }
 sign(g,p,0,15.67,-.713,w*.91,1.38,'Г О С Б А Н К      С. С. С. Р.','#ffe09b','','700 107px Arial',10);
 for(let j=0;j<8;j++){
  const x=(j-3.5)*w/8;
  band(S,p,x,17.18,-.033,w*.097,1.29,mullion);
  band(S,p,x,17.27,-.05,w*.092,1.09,0x53595b);
  band(S,p,x,17.27,-.071,.075,1.19,mullion);
  band(S,p,x,17.88,-.079,w*.092,.075,mullion)
 }
}
// Lenina / Kanadzavy. The three pairs of doors and projecting gallery
// share the two central facets. Offset the shared seam along the bisector
// to join both faces without a crack at the jamb or the balcony.
function corner(b,o,j,detail){
 const S=b.solid,{p,l}=o.edges[j],left=j===3,k=left?-1:1;
 const seam=Math.tan((o.edges[3].p.h-o.edges[4].p.h)/2);
 const edge=d=>-k*(l*.5+seam*d);
 const place=(u,d)=>edge(d)+k*u;
 const plate=(u,y,d,w,h,c)=>band(S,p,place(u,d),y,-d,w,h,c);
 const width=d=>Math.abs(edge(d))+l*.5;
 const course=(y,d,h,c)=>plate(width(d)/2,y,d,width(d),h,c);
 const skin=0xe6a188,wood=0x996d47,frame=0x543623,glass=0x392f2b;
 // Keep the stone skirting below the painted plaster. The masonry
 // behind it, including its original contact faces, remains unaltered.
 course(.485,.171,1.237,skin);
 course(1.722,.171,1.237,skin);
 course(2.959,.171,1.129,skin);
 course(.082,.248,.568,granite);
 course(.646,.249,.037,0xd3c6af);
 // The local paving rises 0.58–0.66 m above the lot datum. Keep
 // the lower panels above the stone threshold and below the transoms.
 const leaf=(u,y,d,w,h,c)=>plate(u,.664+(y-.129)*.844,d,w,h*.844,c);
 for(const center of [.421,2.035,2.877]){
  const side=center===2.035?1:-1;
  leaf(center,.129,.254,.837,1.351,frame);
  leaf(center,1.48,.254,.837,1.351,frame);
  leaf(center,.176,.265,.782,1.307,wood);
  leaf(center,1.483,.265,.782,1.274,wood);
  leaf(center,.883,.275,.693,1.814,glass);
  leaf(center,.881,.289,.045,1.826,wood);
  for(let i=1;i<6;i++)leaf(center,.877+i*.304,.292,.699,.045,wood);
  if(detail){
   for(const a of [-.18,.18])for(const y of [.245,.546])
    leaf(center+a,y,.282,.277,.247,0x765037);
   leaf(center+side*.333,.719,.305,.043,.686,0x4f382a)
  }
  leaf(center+side*.29,.816,.323,.054,.464,gold);
  plate(center,3.102,.237,.837,.703,frame);
  plate(center,3.161,.251,.726,.58,glass);
  plate(center,3.16,.266,.043,.587,wood);
  if(detail)plate(center,3.453,.271,.741,.041,wood)
 }
 // Brass plates in the return between the door pairs. No invented text.
 plate(1.22,1.618,.205,.489,.738,0x785633);
 plate(1.22,1.65,.218,.437,.681,0xc39960);
 if(!left)plate(1.22,2.462,.218,.428,.282,0xc39960);
 // Continuous projecting balcony. The underside and top each use one
 // trapezoid per facet, closed at both ends rather than by a full box.
 const v=(y,d,mid)=>at(p,mid?edge(d):k*l*.5,y,-d);
 const A=v(4.031,1.026,!left),B=v(4.031,1.026,left);
 const C=v(4.031,0,left),D=v(4.031,0,!left);
 S.quad(A,D,C,B,0x9e735a);
 const a=v(5.177,1.026,!left),c=v(5.177,1.026,left);
 S.quad(a,c,v(5.177,0,left),v(5.177,0,!left),o.snow?0xe8edf0:0xe8b596);
 if(left)S.quad(D,A,a,v(5.177,0,false),skin);
 else S.quad(B,C,v(5.177,0,false),c,skin);
 course(4.031,1.026,1.146,skin);
 course(4.037,1.034,.123,bronze);
 course(5.071,1.042,.101,o.snow?0xe5eced:0xf6bd99);
 for(const x of [.74,2.958]){
  plate(x,4.301,1.056,1.426,.646,0xaa725b);
  plate(x,4.363,1.065,1.313,.519,skin)
 }
 // Three aligned bays over the three entry pairs. Split the centre frame
 // at the mitre, so both faces meet even on the projecting sill.
 const halfBay=(w,y,h,d,c)=>plate(w*.5,y,d,w,h,c);
 const lightTrim=0xd88f72;
 for(let f=0;f<3;f++){
  const y=5.07+4.43*f;
  const glassTone=f===0?0x8c5629:f===1?0x63544c:0x7d8383;
  halfBay(.872,y-.074,2.921,.049,0xac745c);
  halfBay(.793,y,2.762,.063,frame);
  halfBay(.702,y+.108,2.544,.075,glassTone);
  halfBay(.033,y+.096,2.572,.105,mullion);
  if(f>0)plate(.266,y+.091,.104,.057,2.591,frame);
  halfBay(.727,y+2.013,.115,.106,frame);
  halfBay(.941,y-.12,.105,.151,lightTrim);
  const x=2.451;
  plate(x,y-.074,.049,1.748,2.921,0xac745c);
  plate(x,y,.066,1.611,2.762,frame);
  plate(x,y+.108,.076,1.428,2.544,lights[f+2]);
  for(const s of [-1,1])plate(x+s*.254,y+.086,.106,.065,2.592,frame);
  plate(x,y+2.013,.112,1.47,.106,frame);
  plate(x,y-.12,.15,1.913,.105,lightTrim)
 }
 // Recesses in the balcony face separated by a ribbed central pier.
 for(const x of [.74,2.958]){
  plate(x,4.355,1.072,1.262,.042,0xf2bc9f);
  plate(x,4.844,1.073,1.262,.038,0x985e49)
 }
 for(let i=-1;i<=1;i++)plate(1.854+i*.142,4.211,1.075,.065,.796,0xa46b52);
 // The narrow metal letters of БАНК РОССИИ follow the bend, sharing
 // the existing opaque batch. The historical legend stays on the hall.
 const word=left?'БАНК':'РОССИИ',step=left?.718:.599;
 for(let n=0;n<word.length;n++){
  const cx=place(.435+(left?word.length-1-n:n)*step,.132);
  const width=left?.503:.427;
  for(const [x,y,u,v] of lettering[word[n]]){
   const dx=(u-x)*width,dy=(v-y)*.648,f=.033/Math.hypot(dx,dy);
   const point=(x,y,k)=>at(p,cx+(x-.5)*width-k*dy*f,17.055+y*.648+k*dx*f,-.132);
   S.quad(point(x,y,-1),point(u,v,-1),point(u,v,1),point(x,y,1),0xffdc81)
  }
 }
}
const stem=[0,0,0,1],top=[0,1,1,1],mid=[0,.49,1,.49],base=[0,0,1,0],end=[1,0,1,1];
const lettering={
 Б:[stem,top,mid,base,[1,0,1,.49]],А:[[0,0,.5,1],[.5,1,1,0],[.202,.386,.798,.386]],
 Н:[stem,mid,end],К:[stem,[0,.47,1,1],[0,.47,1,0]],
 Р:[stem,top,mid,[1,.49,1,1]],О:[stem,top,end,base],С:[stem,top,base],И:[stem,end,[0,0,1,1]]
};
function lantern(B,o,H){
 const p=axis(-18375.42,o.y,-15126.5);
 const pt=(i,r,h)=>at(p,Math.cos(i*Math.PI/10)*r,H+h,Math.sin(i*Math.PI/10)*r);
 for(let j=0;j<20;j++){
  const a=pt(j,9.68,.18),b=pt(j+1,9.68,.18),c=pt(j+1,1.46,3.37),e=pt(j,1.46,3.37);
  B.quad(pt(j,9.68,-.37),pt(j+1,9.68,-.37),b,a,bronze);
  B.quad(a,b,c,e,o.snow?0xd2d8de:j%3?0x94afb9:0x7896a4);
  B.rod(a,e,.078,0x625a50,5);
  for(let k=0;k<3;k++)B.rod(pt(j,9.69-k*2.61,k*.999+.215),pt(j+1,9.69-k*2.61,k*.999+.215),.059,0x675c4f,4);
  B.tri(e,c,pt(0,0,3.51),bronze)
 }
}
export function bankWing(world,b,g,o,H){
 const S=b.solid,roof=o.snow?0xe3e8ea:0x646264;
 for(const {p,j,l:L} of o.edges){
  const emit=()=>{
  const exposed=j>=1&&j<=8,round=j>=2&&j<=5,front=j===6;
  const edgeID=j,ground=round?0xcf9170:granite,cornerDoor=j===3||j===4;
  storey(b,p,L,-.13,4.53,'concrete',ground,.85);
  storey(b,p,L,4.4,H-4.38,'lime',salmon,.91);
  if(L<.7)return;
  if(exposed){
   for(const h of [0,.48,4.09,H-.48]){
    S.box(p,0,h,-.094,L+.043,h===0?.49:.24,.28,h===0?0x635958:h<1?granite:bronze);
    if(h>.6)S.box(p,0,h+.18,-.18,L+.086,.115,.36,gold)
   }
   for(let y=.99;y<4.16;y+=.537)band(S,p,0,y,-.019,L,.038,0x544c49)
  }
  const n=round?1:Math.max(1,Math.round(L/4.12)),step=L/n;
  for(let j=0;j<n;j++){
   const x=step*(j+.5-n/2);
   const w=Math.min(1.89,step*.6);
   if(exposed&&!cornerDoor)window(b,p,x,.81,w,2.48,j,true);
   else{
    // Retain the ground-floor reveals that the facade collision pass reads.
    band(S,p,x,.81-.089,-.026,w+.18,2.48+.15,bronze);
    band(S,p,x,.81,-.045,w,2.48,mullion);
    band(S,p,x,.81+.093,-.062,w-.192,2.48-.19,lights[j%lights.length])
   }
   if(cornerDoor){
    corner(b,o,edgeID,!world.mobile&&desktopTier===0)
   }else if(exposed){
    for(const side of [-1,1])band(S,p,x+side*(w*.5+.126),.63,-.053,.083,2.83,0xc39476);
    band(S,p,x,3.36,-.054,w+.337,.1,0xc39476);
    if(front)for(let k=-1;k<=1;k+=2)band(S,p,x+k*w*.246,.91,-.127,.043,2.34,0x342e2a)
   }
   if(cornerDoor||(front&&x> -11.6))continue;
   for(let f=0;f<3;f++){
    window(b,p,x,5.07+f*4.43,Math.min(1.83,step*.58),2.76,f*5+j,exposed);
    if(exposed&&j%3===0&&!round)band(S,p,x,4.47+f*4.43,-.013,step*.87,.36,biscuit)
   }
   if(!round&&exposed&&j>0&&j%3===0)S.box(p,x-step/2,4.45,-.11,1.015,H-5,.34,0xf5e9d5)
  }
  if(round){
   if(j===2||j===5)S.box(p,L*.5-.25,4.52,-.084,.536,8.72,.254,0xeedbc0);
   for(let k=0;k<6;k++)band(S,p,0,13.88+k*.48,-.036,L,.046,0x956e56);
   for(const y of [4.61,8.87,13.33,17.91])S.box(p,0,y,-.15,L+.21,.19,.41,0xd89979)
  }
  if(front){gallery(b,g,frame(p,8.42),L-18.7);recessedBalconies(b,p,L,!world.mobile&&desktopTier===0,o.snow)}
  if(j===1||j===6||j===7){
   const depth=j===1?15:16.4;
   roofHip(b,p,0,H,depth*.5-.26,L+.46,depth,3.94,roof,.79);
   if(front)for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    const x=(i-3.5)*6.14+(2*j-1)*.83;
    const pt=(u,v)=>at(p,x+u,H+.24+v*3.94/(depth*.5),v-.26);
    S.quad(pt(-.67,1.56),pt(.67,1.56),pt(.67,3.62),pt(-.67,3.62),o.snow?0xa9c2cb:0x9faeb0)
   }
  }
  };
  // Only existing public corner facade faces confirmed by the protected
  // building description are tagged. The larger lot, roofs and rear are not.
  if(j>=2&&j<=4)mark(b,'state-bank-ussr',emit,g);else emit();
 }
 lantern(S,o,H)
}
