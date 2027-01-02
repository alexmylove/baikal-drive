import {at} from './mesh.js';
import {band,tint,pin,frame,ball,steps,sign} from './city-parts.js';
import {roofHip,storey} from './city-parcels.js';
import {windowBay,ogee,pediment,balcony,shop,pane} from './city-windows.js';
const bone=0xfdebd1,bronze=0xad8a4c,green=0x45665a,copper=0x5f615f;
function dome(b,p,x,y,z,r,h,c,spike=false){
 const rings=[[0,1.016],[.071,1.07],[.119,.992],[.35,.942],[.605,.76],[.826,.44],[.922,.252],[.969,.27],[1,.1]];
 for(let k=1;k<rings.length;k++){
  const [a,u]=rings[k-1],[d,v]=rings[k];
  b.metal.rod(at(p,x,y+a*h,z),at(p,x,y+d*h,z),u*r,c,16,r*v)
 }
 if(spike){
  b.metal.rod(at(p,x,y+h,z),at(p,x,y+h+r*1.14,z),r*.053,bronze,8,.014);
  ball(b.metal,p,x,y+h+.32*r,z,.138*r,bronze)
 }
}
function column(b,p,x,y,z,h,r,c=bone,cap=bone){
 const S=b.solid;
 S.rod(at(p,x,y+.12,z),at(p,x,y+h-.29,z),r,c,10,r*.813);
 for(let [bottom,rim,t] of [[.018,1.62,.109],[.114,1.4,.173],[.286,1.117,.089],[h-.461,.971,.084],[h-.328,1.19,.114],[h-.21,1.39,.222]]){
  S.rod(at(p,x,y+bottom,z),at(p,x,y+bottom+t,z),rim*r,bottom>h*.5?cap:c,9,rim*r*1.021)
 }
}
// Lenina 14, northeast elevation. Two photographs (2011, IRK.ru 2023)
// show the same seven window groups and one flush entrance, not the
// old projecting colonnade. The city coat of arms is not reproduced.
function duma(b,o,H){
 const {p,l}=o.main,S=b.solid,M=b.metal;
 // The 2026 approach shows grey wall planes, a recessed stone base
 // and two-tone horizontal bands. Keep the existing seven bay groups.
 const dark=0x393b3b,stone=0x646564,sill=o.snow?0xe6e9eb:0xbab9b2;
 const lower=5.61,middle=11.04,pitch=l/23;
 const joint=(x,y,w,h,c=stone,z=-.031)=>band(M,p,x,y,z,w,h,c);
 const cap=(x,y,w,d,c)=>{
  const left=x-w/2,right=x+w/2;
  S.quad(at(p,left,y,-d),at(p,right,y,-d),at(p,right,y,-.023),at(p,left,y,-.023),c,undefined,[0,1,0]);
  joint(x,y-.061,w,.063,0x737574,-d)
 };
 // Lay out the courses inside the existing wall reveal. No box behind
 // a window or in the central doorway should become a solid obstacle.
 band(b.concrete,p,0,.01,-.017,l,1.183,0x5c5b59,[0,0,l/2.13,.57]);
 for(let k=1;k<46;k++){
  const x=(k-23)*pitch*.5;
  if(Math.abs(x)>1.59)joint(x,.055,.022,1.063,dark,-.036)
 }
 joint(0,.084,l,.111,0x464643,-.041);
 joint(0,1.109,l,.092,0x717270,-.054);
 for(let n=0;n<9;n++){
  const y=1.168+n*.471;
  joint(0,y,l,.039,dark,-.063);
  joint(0,y+.038,l,.024,0x83827e,-.064);
  for(let k=1;k<23;k++){
   const x=(k-11.5+(n%2?.067:-.067))*pitch;
   if(Math.abs(x)>2.016)joint(x,y+.059,.026,.419,0x454644,-.058)
  }
 }
 for(const h of [lower,middle]){
  joint(0,h-.406,l,.207,0x5b5e5e,-.059);
  joint(0,h-.335,l,.061,0x949591,-.061);
  S.box(p,0,h-.21,-.161,l,.207,.395,0xd4d3cd);
  M.box(p,0,h,-.166,l,.069,.49,sill);
  joint(0,h+.075,l,.096,0x777977,-.047)
 }
 // The broad intermediate wings each have five lights. The stepped
 // outer bays have three. Narrower paired lights flank the central trio.
 const light=(x,w,y,h,arch,glazing)=>{
  const rise=arch?w*.49:0,t=h-rise;
  joint(x,y,w,t,y<5?0x493f3a:0x4c4945,-.087);
  if(!arch){
   joint(x,y+t+.023,w+.152,.067,y>5?0xa9aaa6:0x767877,-.084);
   for(const side of [-1,1])joint(x+side*(w*.5+.039),y,.065,t,y>5?0x737876:0x575956,-.071)
  }
  if(arch){
   ogee(S,p,x,y+t,-.091,w/2,rise,.155,0x57504c,10,true);
   const top=j=>at(p,x+w*.49*Math.cos(j*Math.PI/10),y+t+rise*Math.sin(j*Math.PI/10),-.092);
   for(let j=0;j<10;j++)b.glass.tri(at(p,x,y+t,-.092),top(j),top(j+1),glazing,undefined,[-p.fx,0,-p.fz]);
   for(let k of [-1,1])joint(x+k*(w/2+.078),y,.155,t,0x625c55,-.083)
  }
  // Single transom and two lower leaves. Both panes end at the wall.
  band(b.glass,p,x,y+.077,-.101,w-.152,t-.765,glazing,undefined,.7);
  band(b.glass,p,x,y+t-.61,-.102,w-.152,.534,0x80949e);
  joint(x,y+.07,.056,t-.741,0x453935,-.124);
  joint(x,y-.053,w+.18,.097,sill,-.129);
  cap(x,y-.053,w+.183,.159,sill)
 };
 for(let k=-11;k<=11;k++){
  const a=Math.abs(k),end=a>=9,broad=a>=4&&!end,center=a<2;
  const x=pitch*(center?k*.68:k),w=pitch*(center?.299:broad?.526:.51);
  if(!center)light(x,w*.927,1.298,3.25,!broad,[0x48585c,0x3c474c,0x4b595d][a%3]);
  for(let j=0;j<3;j++){
   const y=6.303+j*5.225;
   light(x,w,y,3.47,false,(a+j)%3===1?0x657986:0x536977);
   if(j)joint(x,y+3.48,w,.131,0xb7ab9d,-.106)
  }
 }
 for(let k of [-1,1]){
  for(const u of [3.5,8.5]){
   const x=k*u*pitch;
   M.rod(at(p,x,.52,-.231),at(p,x,H,-.231),.089,0x8a8f91,6);
   joint(x,lower+.16,.258,H-lower-.29,0x695f58,-.068)
  }
  const x=k*6*pitch;
  joint(x,6.071,4.98*pitch,.134,0xafa99d,-.121);
  S.box(p,x,H-.31,-.147,4.96*pitch,.257,.32,sill);
  for(const u of [9.5,10.5]){
   joint(k*u*pitch,middle,.528,H-middle,0x737675,-.071)
  }
 }
 for(const group of [-10,0,10]){
  const w=3*pitch,h=group?.54:1.19,x=group*pitch;
  S.box(p,x,H-.15,.095,w,h,.485,0x808482);
  joint(x,H+h-.317,w,.158,0x606462,-.157);
  M.box(p,x,H+h-.156,.09,w+.07,.087,.561,sill)
 }
 // Rectangular stone reveal, one timber door and two burgundy plaques.
 joint(0,.084,3.152,4.816,0xb1a59a,-.141);
 joint(0,.082,2.633,4.271,0x312928,-.163);
 for(let k of [-1,1]){
  joint(k*.563,.121,1.079,3.161,0x765039,-.191);
  joint(k*.121,1.515,.062,.663,0xc5aa75,-.203);
  joint(k*3.018,2.775,1.376,.995,0x7b3b36,-.124);
  for(let j=0;j<3;j++)joint(k*3.018,3.062+j*.147,j===0?.89:.66,.035,0xc39875,-.133)
 }
 S.box(p,0,-.055,-.248,3.127,.172,.56,sill);
 // Two roof masts. The distant second flag is a plain colour field.
 for(const k of [-1,1]){
  const x=k*1.98;
  M.rod(at(p,x,H+.97,.613),at(p,x,H+5.91,.613),.054,0x555855,6);
  const colors=k<0?[0xf6f6ef,0x2c549a,0xb14437]:[0x42596a,0x42596a,0x42596a];
  for(let j=0;j<3;j++)for(let n=0;n<4;n++){
   const v=(u,t)=>at(p,x-u*.409,H+5.583-t*.369-.071*u,.619+.219*Math.sin(u*1.25));
   S.quad(v(n+1,j+1),v(n,j+1),v(n,j),v(n+1,j),colors[j])
  }
 }
}
// Lenina 23. May 2026 street view: parapet piers, squat end domes,
// five circular lights over the doorways and a raised metal roof.
// All offsets use the street edge of 849564001. Keep the stage house.
function youth(b,g,o,H){
 const {p,l}=o.main,S=b.solid,M=b.metal,G=b.glass;
 const wall=0x974832,brick=0x853f2f,ochre=0xe3b980,iron=0x334340;
 const roof=o.snow?0xe5e9ec:0x28574d,cap=o.snow?0xe0e5e7:0x425851;
 const end=8.68,outer=l/2-end,portal=10.88,pitch=(outer-portal)/5;
 const line=(x,y,w,h,c,d=.084)=>band(M,p,x,y,-d,w,h,c);
 const panel=(x,y,w,h,c,d)=>band(S,p,x,y,-d,w,h,c);
 function arch(x,y,r,h,d,entry){
  const t=y+h-r;
  const pt=i=>at(p,x+r*Math.cos(i*Math.PI/12),t+r*Math.sin(i*Math.PI/12),-d);
  for(let i=0;i<12;i++)G.tri(at(p,x,t,-d),pt(i),pt(i+1),0x3c4548,undefined,[-p.fx,0,-p.fz]);
  ogee(S,p,x,t,-d-.039,r,r,.206,brick,12,true);
  for(const k of [-1,1]){
   line(x+k*(r+.11),y,.22,t-y,brick,d+.04);
   if(entry){
    line(x+k*r*.5,y,r,t-y,0x54302a,d);
    line(x+k*r*.5,y+.219,r*.73,1.041,0x673929,d+.025);
    line(x+k*r*.5,y+1.473,r*.73,t-y-1.594,0x342b2a,d+.025)
   }else{
    band(G,p,x+k*r*.5,y,-d,r,t-y,0x485457,undefined,.746);
    line(x+k*r*.5,y+.041,.067,t-y-.041,0xb2ae98,d+.062)
   }
  }
  line(x,y,.089,t-y,entry?0x382927:0xbeb7a2,d+.061);
  line(x,t-.073,r*2,.09,entry?0x392e2b:0xbeb7a2,d+.068);
  line(x,t+r-.025,.318,.35,ochre,d+.093)
 }
 // Cornice and ground-storey rustication. The shallow trims share
 // the existing long wall instead of placing freestanding columns.
 for(let j=0;j<10;j++)line(0,.8+.495*j,l,.052,0x693227,.027);
 for(const y of [.738,5.728,8.196,H-.25]){
  S.box(p,0,y,-.053,l+.02,.174,.268,y===H-.25?ochre:0xab6044)
 }
 for(const k of [-1,1]){
  for(let j=0;j<5;j++){
   const x=k*(portal+pitch*(j+.5));
   arch(x,.78,1.045,4.06,.207,false);
   line(x,5.996,2.347,1.938,brick,.143);
   for(const a of [-1,1]){
    band(G,p,x+a*.478,6.227,-.18,.784,1.408,0x5c6361);
    line(x+a*.478,6.23,.059,1.402,0x453633,.201)
   }
   panel(x,7.727,2.42,.119,ochre,.183);
   panel(x,5.204,2.287,.215,ochre,.155);
   const post=x+k*pitch/2;
   line(post,1.015,.547,H-1.47,0xa04a34,.109);
   panel(post,5.422,.736,.415,ochre,.152);
   S.box(p,post,H-.093,.017,1.312,1.073,.522,wall);
   M.box(p,post,H+.98,.017,1.43,.092,.617,cap)
  }
  // Blind arch, paired upper light and pale inset panels in each end bay.
  const x=k*(l-end)/2;
  line(x,.031,end-.21,H-.308,wall,.152);
  for(let j=0;j<10;j++)line(x,.82+.493*j,end-.21,.044,0x793628,.181);
  if(k<0){
   panel(x,.856,2.644,2.865,0x95432e,.224);
   ogee(S,p,x,3.717,-.229,1.322,1.322,.174,brick,12,true)
  }else arch(x,.78,1.151,4.11,.243,false);
  for(const a of [-1,1]){
   panel(x+a*2.58,6.403,1.661,1.074,ochre,.233);
   band(G,p,x+a*.513,6.201,-.217,.789,1.474,0x524945);
   S.box(p,x+a*3.003,H-.092,.069,2.72,1.383,.717,wall);
   M.box(p,x+a*3.003,H+1.269,.061,2.812,.146,.796,cap)
  }
  // A broad dome bearing on the roof at each corner. No drum at grade.
  const z=end*.5;
  S.box(p,x,H-.101,z,end,.369,end,cap);
  dome(b,p,x,H+.24,z,4.018,3.815,roof);
  S.box(p,x,H+4.003,z,1.014,.865,1.012,0xe6dac4);
  M.box(p,x,H+4.858,z,1.181,.102,1.181,cap);
  dome(b,p,x,H+4.946,z,.434,.641,green);
  M.rod(at(p,x,H+5.54,z),at(p,x,H+8.84,z),.026,iron,5,.016);
  for(const y of [H+.201,H+.873])M.box(p,k*(l/2+portal)*.5,y,0,l/2-portal,.084,.081,iron);
  for(let a=portal+.069;a<l/2-.08;a+=.273)line(k*a,H+.051,.04,.843,iron,.04)
 }
 // The middle body still matches the recorded 14.60 x 1.82 m solid.
 S.box(p,0,.178,-.768,14.6,H-.149,1.82,wall);
 S.box(p,0,-.396,-.768,14.6,.65,1.82,brick);
 S.box(p,0,-.152,-1.797,14.58,.342,.552,cap);
 const w=14.6/5;
 for(let j=-2;j<=2;j++){
  const x=j*w;
  const entry=Math.abs(j)<2;
  arch(x,entry?.193:.663,1.079,entry?4.928:4.458,1.73,entry);
  const yy=7.047,r=1.024;
  const edge=(t,d=0)=>at(p,x+(r+d)*Math.cos(t*Math.PI/10),yy+(r+d)*Math.sin(t*Math.PI/10),-1.739-d*.492);
  for(let i=0;i<20;i++){
   G.tri(at(p,x,yy,-1.739),edge(i),edge(i+1),0x414b4b,undefined,[-p.fx,0,-p.fz]);
   S.quad(edge(i),edge(i,.186),edge(i+1,.186),edge(i+1),i%2?brick:0xa9523c)
  }
  for(const v of [-1,1]){
   line(x+v*w*.466,.431,.143,8.112,0xad5438,1.826)
  }
  line(x,yy-.044,2*r,.087,0x4c362f,1.792);
  line(x,yy-r,.07,2*r,0x4c362f,1.793)
 }
 // Engaged brick shafts divide the three central doors from the tall sidelights.
 for(const k of [-1.5,-.5,.5,1.5]){
  const x=k*w;
  const pt=(i,y)=>at(p,x+.223*Math.cos(i*Math.PI/8),y,-1.715-.263*Math.sin(i*Math.PI/8));
  for(let i=0;i<8;i++)S.quad(pt(i+1,.73),pt(i,.73),pt(i,8.141),pt(i+1,8.141),wall);
  S.box(p,x,.179,-1.781,.547,.568,.437,brick);
  S.box(p,x,8.115,-1.802,.561,.319,.452,ochre)
 }
 for(const k of [-1,1]){
  const x=k*(portal+7.3)/2;
  S.box(p,x,.015,-.239,portal-7.296,H+.963,.599,wall);
  panel(x,1.891,2.174,3.618,0x763926,.59);
  for(let j=0;j<7;j++)line(x,5.879+j*.508,3.559,.046,0x713324,.596);
  const gable=i=>at(p,x+1.478*Math.cos(i*Math.PI/16),H+.977+1.411*Math.sin(i*Math.PI/16),-.598);
  for(let i=0;i<16;i++)S.tri(at(p,x,H+.977,-.598),gable(i),gable(i+1),wall,undefined,[-p.fx,0,-p.fz]);
  ogee(S,p,x,H+.983,-.611,1.478,1.409,.212,brick,16,true)
 }
 for(let y of [5.405,8.473,H-.235])S.box(p,0,y,-.937,14.751,.179,1.909,0xa2593c);
 sign(g,p,0,9.261,-1.858,14.13,.777,'ТЕАТР ЮНОГО ЗРИТЕЛЯ им. А. ВАМПИЛОВА','#f7e9d5','','bold 90px Arial',2);
 // Curved central roof, shallow hips and ridge rail.
 S.box(p,0,H-.07,6.185,21.64,.33,15.931,brick);
 const shell=(i,k)=>at(p,k*(10.78-3.52*Math.sin(i*Math.PI/14)),H+.24+3.18*Math.sin(i*Math.PI/14),6.185-7.956*Math.cos(i*Math.PI/14));
 for(let i=0;i<14;i++){
  M.quad(shell(i,-1),shell(i,1),shell(i+1,1),shell(i+1,-1),roof);
  for(let k of [-1,1])S.tri(at(p,k*10.78,H+.24,6.185),shell(i,k),shell(i+1,k),roof,undefined,[k*p.rx,0,k*p.rz])
 }
 for(const y of [H+3.401,H+4.273])M.box(p,0,y,6.185,14.58,.075,.063,iron);
 for(let x=-7.2;x<7.25;x+=.311)band(M,p,x,H+3.441,6.185,.039,.837,iron);
 S.box(p,-2.32,1,35.81,31.54,16.9,45.45,0xa55640);
 S.box(p,-2.32,17.89,35.81,31.74,.38,45.65,roof)
}
// Sverdlova 14, opposite the art museum. Both the archival street
// photograph and the December 2026 view put the door on the chamfer.
// Build on the surveyed wall. The existing house owns its obstruction.
function bazanovElevation(b,e,H,snow,edges){
 const {p,l,j}=e,S=b.solid,corner=j===5;
 const plaster=0xffe6c1,shadow=0xad795c,wood=0x5c3326,brick=0xa2523f;
 const front=(x,y,d,w,h,c)=>band(S,p,x,y,-d,w,h,c);
 const relief=(x,y,d,w,h,c)=>{
  front(x,y,d,w,h,c);
  const a=x-w/2,u=x+w/2;
  for(const s of [-1,1]){
   const X=s<0?a:u,t=s<0?0:d,v=s<0?d:0;
   S.quad(at(p,X,y,-t),at(p,X,y,-v),at(p,X,y+h,-v),at(p,X,y+h,-t),shadow)
  }
  S.quad(at(p,a,y+h,-d),at(p,u,y+h,-d),at(p,u,y+h,0),at(p,a,y+h,0),snow?0xf0f0ef:c)
 };
 const peak=(x,y,w,h,d,c)=>{
  const a=at(p,x-w/2,y,-d),u=at(p,x+w/2,y,-d);
  S.tri(h>0?a:u,h>0?u:a,at(p,x,y+h,-d),c,undefined,[-p.fx,0,-p.fz])
 };
 const bar=(x,y,u,v,d,t,c)=>{
  const k=t*.5/Math.hypot(u-x,v-y),dx=(y-v)*k,dy=(u-x)*k;
  S.quad(at(p,x-dx,y-dy,-d),at(p,u-dx,v-dy,-d),at(p,u+dx,v+dy,-d),at(p,x+dx,y+dy,-d),c)
 };
 const pilaster=x=>{
  relief(x,.13,.23,.491,H-.21,plaster);
  relief(x,.11,.29,.709,.651,shadow);
  for(const y of [.812,4.76,H-.829])relief(x,y,.326,.781,.235,plaster);
  front(x,5.118,.244,.269,H-6.143,0xd4a17d);
  peak(x,H-.422,.852,.563,.361,plaster)
 };
 const bay=(x,w,upper,wide=false)=>{
  const y=upper?6.37:1.161,h=upper?2.978:2.747;
  const frame=w+.328;
  front(x,y-.064,.046,frame,h+.256,plaster);
  front(x,y,.076,w,h,wood);
  const panes=wide?3:2,span=(w-.102)/panes;
  for(let i=0;i<panes;i++){
   const u=x+(i-(panes-1)/2)*span;
   band(b.glass,p,u,y+.086,-.091,span-.067,h-.842,upper?0x3e4d54:0x514346);
   band(b.glass,p,u,y+h-.68,-.092,span-.067,.588,0x697478);
   // Trim the transom and the two-leaf upper lights with narrow wood.
   front(u,y+h-.745,.102,span,.063,0x684638);
   front(u,y+h-.683,.103,span-.052,.026,0xbc9477);
   if(span>.436)front(u,y+h-.685,.108,.031,.584,wood);
   if(!upper&&span>.43)front(u,y+1.013,.111,span-.06,.04,wood)
  }
  relief(x,y-.186,.194,frame+.127,.143,plaster);
  for(const s of [-1,1]){
   const u=x+s*(w*.5+.086);
   front(u,y,.116,.095,h,0xffefcf);
   front(x+s*w*.343,y-.358,.108,.125,.186,plaster)
  }
  if(upper){
   relief(x,y+h+.053,.167,frame+.166,.123,plaster);
   for(const s of [-1,1])front(x+s*frame*.493,y+h-.18,.176,.143,.281,plaster)
  }else{
   const t=y+h+.13;
   front(x,t,.115,frame+.128,.18,plaster);
   peak(x,t+.17,frame+.112,.423,.118,plaster);
   peak(x,t+.171,frame-.224,.277,.133,shadow);
   peak(x,t+.174,frame-.442,.178,.147,plaster)
  }
 };
 // Miter the courses at the two surveyed turns. Stop the base at the door.
 const left=j===4?0:Math.tan((edges[j-1].p.h-p.h)/2);
 const right=j===6?0:Math.tan((p.h-edges[j+1].p.h)/2);
 const course=(y,h,d,c,split=false)=>{
  const segment=(a,u,dl,dr)=>{
   const A=a-d*dl,U=u+d*dr;
   front((A+U)/2,y,d,U-A,h,c);
   S.quad(at(p,A,y+h,-d),at(p,U,y+h,-d),at(p,u,y+h),at(p,a,y+h),snow?0xf0f0ef:c);
   if(!dl)S.quad(at(p,a,y),at(p,A,y,-d),at(p,A,y+h,-d),at(p,a,y+h),shadow);
   if(!dr)S.quad(at(p,U,y,-d),at(p,u,y),at(p,u,y+h),at(p,U,y+h,-d),shadow)
  };
  if(split){
   segment(-l/2,-1.13,left,0);
   segment(1.13,l/2,0,right)
  }else segment(-l/2,l/2,left,right)
 };
 course(-.074,.871,.095,0x713b33,corner);
 course(.797,.103,.145,plaster,corner);
 course(H-.433,.205,.203,plaster);
 course(H-.691,.078,.173,plaster);
 if(corner){
  for(const s of [-1,1])pilaster(s*(l/2-.431));
  bay(0,2.52,true,true);
  // Masonry shoulders and the pointed entrance with a dark transom.
  for(const s of [-1,1]){
   for(let k=0;k<6;k++)front(s*2.369,.94+k*.562,.092,1.937,.514,plaster);
   relief(s*1.319,.093,.149,.561,3.782,plaster);
   front(s*1.315,.286,.166,.232,2.472,brick);
   for(const y of [.324,2.762,3.864])relief(s*1.319,y,.228,.674,.189,plaster);
   bar(s*1.658,3.938,0,5.883,.185,.179,plaster)
  }
  peak(0,3.869,3.433,2.076,.125,plaster);
  front(0,2.825,.128,2.192,1.051,plaster);
  front(0,.032,.141,2.079,2.923,wood);
  peak(0,2.954,2.079,1.447,.146,0x27232a);
  for(const s of [-1,1]){
   front(s*.503,.171,.156,.894,2.637,0x41282a);
   bar(0,3.737,s*.434,3.221,.164,.063,shadow);
   bar(s*.434,3.221,s*.259,2.986,.164,.063,shadow)
  }
  // A second line of recessed brick under the pointed reveal.
  for(const s of [-1,1]){
   bar(s*1.467,3.911,0,5.627,.199,.084,brick);
   bar(s*.939,2.987,0,4.291,.182,.049,shadow);
   for(const h of [.542,2.517])front(s*.505,h,.171,.762,.084,0x815b42);
   front(s*.134,1.157,.179,.048,.574,0xc0a37a)
  }
  front(0,2.904,.166,2.167,.077,shadow);
  front(0,5.331,.21,.272,.411,plaster);
  return
 }
 // The outer end, the long run of ordinary bays and the corner return
 // are separate. Match the four pier centres to the existing gables.
 const extent=l/2-5,inner=extent-3.117;
 for(const s of [-1,1]){
  pilaster(s*inner);pilaster(s*(extent+3.117));
  for(const upper of [false,true])bay(s*extent,2.14,upper,true)
 }
 const shortX=(j===4?1:-1)*(l/2-.784);
 for(const upper of [false,true])bay(shortX,.719,upper);
 const pitch=inner*2/7;
 for(let i=-3;i<=3;i++){
  const x=i*pitch;
  bay(x,1.373,false);bay(x,1.173,true);
  peak(x,5.281,.451,.316,.101,plaster);
  peak(x,5.281,.451,-.316,.101,plaster);
  for(let k=-1;k<=1;k++){
   const a=x+k*pitch/3;
   front(a,H-1.446,.089,.147,.986,plaster);
   peak(a,H-1.446,.193,-.167,.094,plaster)
  }
 }
 for(let i=0;i<6;i++)front(0,.927+i*.557,.023,l,.556,0xf5cda3);
 for(let i=0;i<6;i++)front(0,1.47+i*.557,.034,l,.023,shadow);
}
// Lenina 8A, building 122211151. Porticos face the square on edges
// 3 and 7, the recessed centre is 5, the Chkalova return is 8.
// 20 May 2021 removal and 23 Jan 2024 side view: flat lettered attics.
function languageInstitute(b,g,o,H){
 const S=b.solid,trim=0xfff1d9,stone=0xc8b699,cap=o.snow?0xe8edef:0x705356;
 for(const {p,l,j} of o.edges){
  const porch=j===3||j===7;
  if(!porch&&j!==5&&j!==8)continue;
  const n=porch?3:j===8?5:10,pitch=porch?l*.184:l/n;
  const belt=H-5.55;
  const ledge=(x,y,w,h,d,c)=>S.box(p,x,y,-d*.5+.003,w,h,d+.012,c);
  ledge(0,-.096,l,.926,.119,0x8f7966);
  if(porch){
   const w=(l-2.21)*.5;
   for(const s of [-1,1])ledge(s*(l-w)*.5,.83,w,.135,.156,stone)
  }else ledge(0,.83,l,.135,.156,stone);
  ledge(0,belt-.412,l,.548,.227,trim);
  ledge(0,belt+.117,l+.092,.131,.367,stone);
  ledge(0,belt+.232,l+.131,.142,.412,trim);
  ledge(0,H-.782,l,.572,.134,trim);
  ledge(0,H-.238,l+.101,.147,.312,stone);
  ledge(0,H-.092,l+.184,.131,.414,o.snow?cap:trim);
  // Keep the upper storey smooth above the broad horizontal band.
  for(let i=0;i<=n;i++){
   const x=(i-n*.5)*(porch?pitch:((l-(j===8?.708:.482))/n));
   const w=porch?.656:j===8?.659:.421;
   ledge(x,.962,w,belt-1.783,.135,trim);
   ledge(x,belt-.831,w+.124,.182,.235,stone);
   ledge(x,belt-.652,w+.209,.241,.291,trim)
  }
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*pitch;
   for(let k=0;k<4;k++){
    if(porch&&k===0&&i===1){
     band(S,p,x,.856,-.081,2.21,3.266,0x604438);
     for(const s of [-1,1]){
      band(S,p,x+s*.527,.923,-.116,.972,2.44,0x754736);
      band(b.glass,p,x+s*.527,1.68,-.134,.762,1.54,0x3c4849);
      band(S,p,x+s*.135,1.736,-.156,.061,.358,0xc4a787)
     }
     band(b.glass,p,x,3.477,-.119,2.01,.541,0x41494c);
     continue
    }
    const y=1.609+k*4.981,w=porch?1.726:j===8?1.854:1.365,h=k===3?2.91:2.992;
    const paneColor=[0x546069,0x435562,0x686865,0x495e68][(i*3+k+j)%4];
    band(S,p,x,y-.08,-.039,w+.158,h+.151,0xb3a186);
    band(S,p,x,y,-.057,w,h,0xfff8ec);
    band(b.glass,p,x,y+.072,-.078,w-.145,h-.151,paneColor);
    for(const side of [-1,1])band(S,p,x+side*w*.221,y+.032,-.098,.068,h-.079,trim);
    band(S,p,x,y+h-.746,-.105,w,.091,0xfff6e5);
    ledge(x,y-.128,w+.226,.118,.227,trim)
   }
  }
  if(!porch){
   if(j===5)roofHip(b,p,0,H+.014,5.67,l-.11,11.19,1.538,cap,.31);
   if(j===8){
    for(let i=0;i<=18;i++){
     const x=(i/18-.5)*(l-.869);
     S.rod(at(p,x,H,.369),at(p,x,H+.497,.369),.023,0x544f50,4)
    }
    for(const y of [.234,.493])S.rod(at(p,-l/2+.429,H+y,.369),at(p,l/2-.429,H+y,.369),.022,0x544f50,4)
   }
   continue
  }
  // Low hipped roofs behind the rectangular parapets, within each wing.
  const depth=j===7?19.89:20.747;
  roofHip(b,p,0,H+.014,depth/2+.109,l-(j===7?1.56:.373),depth,1.593,cap,.61);
  const w=l*.69,ivory=0xfff5df;
  ledge(0,H-.887,w+.139,1.064,2.823,trim);
  ledge(0,H-.901,w+.343,.159,2.947,stone);
  ledge(0,H+.066,w+.502,.209,3.076,ivory);
  ledge(0,H+.275,w,1.521,2.651,ivory);
  ledge(0,H+1.796,w+.181,.123,2.786,cap);
  for(let i=-8;i<=8;i++)ledge(w*i/17,H-.173,.182,.261,2.943,stone);
  sign(g,p,0,H+1.359,-2.684,w*.384,.524,'ИНСТИТУТ','#665546','','bold 94px Georgia',4);
  sign(g,p,0,H+.731,-2.684,w*.818,.534,'ИНОСТРАННЫХ ЯЗЫКОВ','#665546','','bold 94px Georgia',4);
  for(const i of [-1.5,-.5,.5,1.5]){
   const x=pitch*i;
   column(b,p,x,.856,-1.979,H-1.995,.621,ivory);
   for(let k=0;k<8;k++){
    const a=k*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a);
    S.rod(at(p,x+dx*.445,H-2.033,-1.979+dz*.445),at(p,x+dx*.706,H-1.314,-1.979+dz*.706),.095,bone,5,.18)
   }
   S.box(p,x,H-1.143,-1.979,1.604,.261,1.604,ivory)
  }
  // Preserve the old landing and all seven walking surfaces.
  const landing=l-.8;
  S.box(p,0,.074,-1.17,landing+1,.782,2.48,0xb7a58d);
  steps(b,p,0,-.46,-4.413,landing+.691,2,1.3,7,o.snow)
 }
}
// Lenina 38. The long wings have two floors. The round entrance bay
// continues above their roofs as an oval-windowed drum and lantern.
function bankTower(b,o,H){
 const {p,l}=o.main,S=b.solid,M=b.metal,G=b.glass;
 // Preserve the existing circle and turn the door towards the corner.
 const q=frame(p,-l*.5-1.537,0,3.718,o.edges[6].p.h-p.h);
 const R=4.821,drum=H+6.17,cream=0xffebcd,bronze=0x594336;
 const copper=0x38685e,iron=0x293734,snow=o.snow?0xe7e9ed:cream;
 const pt=(a,y,r)=>at(q,r*Math.sin(a),y,-r*Math.cos(a));
 const rim=(y,h,r,c,top=r)=>S.rod(at(q,0,y),at(q,0,y+h),r,c,32,top);
 // The original physical wall is a single upright cylinder.
 S.rod(at(q,0,-.7),at(q,0,drum),R,0xe7af88,16);
 rim(.31,.255,4.91,cream);
 rim(5.111,.319,R-.11,cream,5.425);rim(5.43,.172,5.425,cream);
 rim(5.602,.024,5.425,snow,R-.11);
 rim(H-.443,.179,4.949,cream);rim(H-.264,.231,4.984,cream,4.96);
 rim(drum-.481,.269,4.91,cream,5.072);rim(drum-.212,.212,5.072,snow,4.84);
 for(let j=-1;j<=1;j++){
  const v=frame(q,0,0,0,j*.488);
  const line=(x,y,w,h,c,d=.127)=>band(M,v,x,y,-R-d,w,h,c);
  // Three rounded openings below the balcony, central double door.
  for(let side of [-1,1]){
   line(side*.961,.45,.25,3.478,cream,.111);
   line(side*.463,.526,.877,3.376,j?0x77574a:0x4c3830,.075);
   if(!j)line(side*.099,1.721,.047,.532,0xd1ac6d)
  }
  const fan=i=>at(v,.838*Math.cos(i*Math.PI/12),3.91+.847*Math.sin(i*Math.PI/12),-R-.081);
  for(let i=0;i<12;i++)G.tri(at(v,0,3.91,-R-.081),fan(i),fan(i+1),0x495558,undefined,[-v.fx,0,-v.fz]);
  ogee(S,v,0,3.91,-R-.116,.839,.848,.228,cream,12,true);
  // Tall rectangular French windows. No additional ground contacts.
  line(0,5.75,1.781,4.372,cream);
  line(0,5.861,1.56,4.122,bronze,.15);
  for(let k of [-1,1])band(G,v,k*.366,5.977,-R-.177,.663,3.045,0x435355);
  band(G,v,0,9.137,-R-.176,1.42,.731,0x72838b);
  line(0,10.154,2.073,.181,cream,.193);
  // Set each oval on the curved wall, with an uninterrupted double rim.
  const oval=(i,r,d)=>{
   const a=i*Math.PI/9;
   return pt(j*.488+.133*r*Math.cos(a),H+2.641+1.16*r*Math.sin(a),R+d)
  };
  for(let i=0;i<18;i++){
   G.tri(pt(j*.488,H+2.641,R+.033),oval(i,.94,.044),oval(i+1,.94,.044),0x3f4744,undefined,[-v.fx,0,-v.fz]);
   S.quad(oval(i,.93,.053),oval(i,1.11,.121),oval(i+1,1.11,.121),oval(i+1,.93,.053),cream);
   S.quad(oval(i,1.11,.12),oval(i,1.22,.083),oval(i+1,1.22,.083),oval(i+1,1.11,.12),0xd39867)
  }
 }
 // Temporary timber shoring at the bank entrance. The two jambs and
 // short knee braces are an approximation. Only the posts reach grade.
 const timber=0x9b7753,cut=0xba9569,strap=0x504839;
 S.box(q,0,4.995,-5.052,2.63,.365,.255,timber);
 for(const side of [-1,1]){
  const x=side*1.14;
  // The tower datum is above the local ground on both sides.
  S.box(q,x,-.485,-5.01,.184,5.48,.19,side<0?0xab855f:0xa27b54);
  S.box(q,x,-.515,-5.01,.253,.207,.249,0x765d46);
  S.rod(at(q,x,4.154,-5.04),at(q,.414*side,5.043,-5.04),.115,cut,4);
  for(const y of [4.027,4.824])M.box(q,x,y,-5.01,.199,.063,.205,strap);
  band(S,q,x+side*.046,-.25,-5.109,.021,4.265,cut);
  band(S,q,x,5.023,-5.184,.176,.296,cut)
 }
 // Thin iron rail around the projecting arc only.
 for(let j=-18;j<=18;j++){
  const a=.043*j;
  M.rod(pt(a,5.56,5.32),pt(a,6.535,5.32),.022,iron,4);
  if(j<18)for(let y of [5.739,6.512])M.rod(pt(a,y,5.32),pt(a+.043,y,5.32),.033,iron,4)
 }
 // Ribbed bell, short lantern with round vents and a separate finial.
 const rings=[[0,4.84],[.222,4.606],[1.803,4.24],[3.301,3.69],[4.653,2.808],[5.205,1.536]];
 for(let j=1;j<rings.length;j++){
  const [y,r]=rings[j-1],[t,u]=rings[j];
  rim(drum+y,t-y,r,copper,u);
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   M.rod(pt(a,drum+y,r+.023),pt(a,drum+t,u+.023),.02,0x36534b,4)
  }
 }
 const base=drum+5.2;
 rim(base,.24,1.536,copper,1.382);rim(base+.24,2.04,1.382,0x304e48);
 for(let k=0;k<8;k++){
  const a=k*Math.PI/4;
  const v=frame(q,0,0,0,a);
  const vent=i=>at(v,.417*Math.cos(i*Math.PI/6),base+1.27+.417*Math.sin(i*Math.PI/6),-1.406);
  for(let i=0;i<12;i++)M.tri(at(v,0,base+1.27,-1.406),vent(i),vent(i+1),0x1c2927,undefined,[-v.fx,0,-v.fz]);
 }
 rim(base+2.28,.197,1.382,copper,1.456);
 dome(b,q,0,base+2.477,0,1.433,1.693,copper,true);
 roofHip(b,p,0,H,5.7,l+.13,11.6,2.252,o.snow?0xe1e6e8:0x536154)
}
export function accents(world,b,g,o,c){
 const {id,main:{p,l},snow}=o,[n,H,,tone,,type,f]=c;
 const S=b.solid,M=b.metal;
 if(f.cityHall)duma(b,o,H);
 if(f.theatre)youth(b,g,o,H);
 if(f.campus&&id===122211151)languageInstitute(b,g,o,H);
 if(f.university){
  const u=l*.5-5.48,middle=l*.077;
  for(let x of [-u,middle,u]){
   const w=x===middle?14.12:10;
   S.box(p,x,.154,-.666,w,H+.591,1.563,tone);
   S.box(p,x,.021,-.698,w,7.36,1.598,0xbd765e);
   for(let j of [-1,0,1]){
    let v=x+j*(w*.267);
    if(!j&&x===middle){
     shop(b,p,v,.411,-1.49,2.812,4.432,2,true);
     sign(g,p,x,6.115,-1.699,10.57,.79,'ИРКУТСКИЙ ГОСУДАРСТВЕННЫЙ УНИВЕРСИТЕТ','#f7d8a1','#84392e','bold 92px Arial',3)
    }else windowBay(b,p,v,1.21,-1.56,1.65,4.17,'arch',3+j,bone,true);
    windowBay(b,p,v,8.489,-1.519,1.74,4.43,'arch',6+j,bone,true)
   }
   // Carry the moulded bands across the salmon projections. The
   // through-wall and its original entrance opening remain intact.
   for(let h of [6.82,7.03,H-.67,H+.315])S.box(p,x,h,-.983,w+.493,.29,1.561,bone);
   for(const k of [-1,1]){
    const u=x+k*(w*.5-.272);
    band(S,p,u,.781,-1.519,.391,5.977,0xffe6c6);
    band(S,p,u,.603,-1.537,.526,.296,0xe4c49e);
    band(S,p,u,6.389,-1.555,.547,.363,0xf2d8af);
    band(S,p,u,6.584,-1.573,.617,.112,0xffedd0)
   }
   for(const y of [6.728,7.287,H-.746])band(S,p,x,y,-1.772,w+.501,.071,0xcaad88);
   for(let k of [-1,1])column(b,p,x+k*w*.445,7.372,-1.549,H-7.922,.25,0xffe6c1);
   const roof=snow?0xe5e9f1:0x505150;
   roofHip(b,p,x,H+.541,3.051,w+.61,9.633,2.708,roof);
   for(let side of [-1,1]){
    const a=x+side*(w*.5-.752);
    S.box(p,a,H-.87,-.761,1.697,1.931,1.942,0xe8c59d);
    dome(b,p,a,H+1.013,-.76,1.16,1.963,roof,true)
   }
  }
 }
 if(f.historic){
  // Sverdlova 14: the Dec 11 2026 corner view shows a taller pointed
  // chamfer gable and a matching pair along each street elevation.
  // Closed return roofs join the existing hip at its eaves, not loose signs.
  for(const e of o.edges.filter(e=>[4,5,6].includes(e.j))){
   bazanovElevation(b,e,H,snow,o.edges);
   const corner=e.j===5;
   for(const x of corner?[0]:[-e.l*.5+5.0,e.l*.5-5.0]){
    const q=e.p,w=corner?e.l-.5:6.25,rise=corner?4.28:3.09;
    const floor=H-.073,z=-.357,back=corner?3.5:3.9,steel=snow?0xf0f3f5:0x626465;
    pediment(b,q,x,floor,z,w,rise,tone,0xffdcb3,!corner);
    const v=(u,h,d)=>at(q,x+u,floor+h,d);
    S.quad(v(-w/2,0,z),v(0,rise,z),v(0,rise,back),v(-w/2,0,back),steel);
    S.quad(v(0,rise,z),v(w/2,0,z),v(w/2,0,back),v(0,rise,back),steel);
    S.tri(v(w/2,0,back),v(-w/2,0,back),v(0,rise,back),tone,undefined,[q.fx,0,q.fz]);
    if(corner){
     // The street view has stepped brick lancets, not an attic window.
     for(let i=-2;i<=2;i++){
      const u=i*.951,t=H+.841-Math.abs(i)*.363,h=2.347-Math.abs(i)*.705;
      band(S,q,u,t,-.387,.683,h,0x793f30);
      for(const s of [-1,1]){
       band(S,q,u+s*.391,t-.089,-.422,.132,h+.132,0xffddb5);
       band(S,q,u+s*.391,t-.149,-.443,.223,.198,0xebc99e)
      }
      band(S,q,u,t+h,-.407,.871,.132,0xffe6c1)
     }
     S.tri(at(q,-.738,H+.215,-.453),at(q,.738,H+.215,-.453),at(q,0,H+1.409,-.453),bone,undefined,[-q.fx,0,-q.fz]);
     S.tri(at(q,-.552,H+.291,-.472),at(q,.552,H+.291,-.472),at(q,0,H+1.104,-.472),0x6a483d,undefined,[-q.fx,0,-q.fz])
    }
   }
  }
 }
 if(f.bank)bankTower(b,o,H);
 if(f.corner){
  const e=id===830618290?o.edges[1]:o.edges[6];
  const q=e.p,x=id===830618290?0:-e.l*.5+3.516;
  S.box(q,x,H-.121,1.222,5.11,1.29,3.09,tone);
  S.box(q,x,H+1.09,1.22,5.404,.281,3.372,snow?0xf9fbff:bone);
  S.rod(at(q,x,H+.84,-.299),at(q,x,H+.84,-.557),.812,bone,16);
  S.rod(at(q,x,H+.84,-.558),at(q,x,H+.84,-.587),.656,tone,16);
  for(let k of [-1,1])S.box(q,x+2.344*k,H-.34,-.156,.375,1.427,.515,bone)
 }
 if(id===109084649){
  for(let x of [-l*.322,l*.322]){
   S.box(p,x,H-.82,-1.07,8.81,.89,2.426,0xf8eede);
   for(let j of [-1.5,-.5,.5,1.5])column(b,p,x+j*2.236,.184,-1.64,H-.942,.398);
   pediment(b,p,x,H,-2.173,8.856,1.759,tone,0xffeed9)
  }
 }
}
