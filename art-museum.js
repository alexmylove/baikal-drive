// Lenina 5, OSM relation 15966824. Join the two mapped front edges
// across the entrance node, rather than repeating two storeys per half.
import {museumRelief} from './city-heritage.js';
import {at,axis} from './mesh.js';
import {pin,sign,steps,post,band} from './city-parts.js';
import {storey,roofHip} from './city-parcels.js';
import {ogee,pediment} from './city-windows.js';
const ivory=0xfff3dc,plaster=0xe9d9b9,limestone=0xd5c6af,shade=0x928775;
// Lenina 5, main entrance and upper inscription, Culture38 frontal view.
// Open relief on existing surfaces only. The masonry and door own collision.
function entranceDetail(b,p){
 const S=b.solid,wood=0x713b29,edge=0xac7251,pale=0xfff0d7,shadow=0xab9678;
 const flat=(x,h,d,w,t,c)=>band(S,p,x,h,-d,w,t,c);
 const bevel=(x,h,w,t,d,r,inner,hi,lo)=>{
  const a=w/2,u=a-r,y=h+t;
  const q=(x0,y0,D)=>at(p,x+x0,y0,-D);
  const A=q(-a,h,d),B=q(a,h,d),C=q(a,y,d),D=q(-a,y,d);
  const E=q(-u,h+r,d+.029),F=q(u,h+r,d+.029),G=q(u,y-r,d+.029),I=q(-u,y-r,d+.029);
  S.quad(A,B,F,E,lo);S.quad(B,C,G,F,lo);
  S.quad(C,D,I,G,hi);S.quad(D,A,E,I,hi);S.quad(E,F,G,I,inner)
 };
 // Two leaves with raised panels, a central meeting stile and a glazed fan.
 for(const side of [-1,1]){
  const x=side*.588;
  bevel(x,.595,.845,1.128,.579,.117,wood,edge,0x451f19);
  bevel(x,1.994,.845,1.145,.579,.117,wood,edge,0x451f19);
  flat(side*1.065,.375,.517,.049,2.882,0x472019);
  const u=side*1.496;
  for(const [h,w,t] of [[.512,.566,.117],[3.77,.573,.092],[4.024,.642,.081],[4.16,.721,.089]]){
   flat(u,h-.037,.819,w,.039,shadow);
   flat(u,h,.832,w,t,pale)
  }
  flat(u-.154,1.026,.766,.046,2.587,0xd1c1ab)
 }
 flat(0,.353,.564,.067,2.934,0x4e251c);
 flat(0,3.21,.615,2.233,.107,wood);
 ogee(S,p,0,3.29,-.622,.417,.312,.063,edge,12);
 ogee(S,p,0,3.29,-.621,.973,.711,.069,wood,14);
 // Dark plaque with an arched head to the left of the doors.
 flat(-2.113,1.756,.314,.427,.684,0x25231f);
 ogee(S,p,-2.113,2.412,-.317,0,0,.213,0x312c25,10);
 ogee(S,p,-2.113,2.412,-.322,.17,.17,.015,0x99805e,10);
 // Paired corbels over each pilaster, below the tooth course.
 for(let i=0;i<6;i++){
  const x=(i-2.5)*4.21;
  for(const sign of [-1,1]){
   const u=x+sign*.301;
   bevel(u,12.387,.243,.421,.474,.048,limestone,pale,shadow);
   flat(u,12.798,.536,.296,.092,pale)
  }
 }
 for(let i=-2;i<=2;i++){
  const x=i*4.21;
  ogee(S,p,x,9.735,-.347,1.38,1.34,.066,pale,14);
  bevel(x,10.864,.351,.364,.417,.072,limestone,pale,shadow);
  if(i)for(const side of [-1,1]){
   const u=x+side*.628;
   bevel(u,4.342,.337,.465,.231,.065,limestone,pale,shadow)
  }
 }
 // Recessed tablet with a narrow border and raised end stones.
 for(const h of [13.735,14.791])flat(0,h,.441,12.896,.047,shadow);
 for(const side of [-1,1]){
  const x=side*6.71;
  flat(side*6.418,13.769,.446,.049,1.065,shadow);
  bevel(x,13.819,.372,.931,.622,.058,plaster,pale,shadow);
  S.tri(at(p,x-.473,15.047,-.64),at(p,x+.473,15.047,-.64),at(p,x,15.312,-.64),pale,undefined,[-p.fx,0,-p.fz]);
  flat(x,14.957,.647,.926,.096,limestone)
 }
}
export function artMuseum(world,b,g,o,H){
 const v=o.path,p=axis(v[2],o.y,v[3],Math.atan2(v[5]-v[1],v[4]-v[0]));
 const L=o.edges[0].l,R=o.edges[1].l;
 const B=b.solid,M=b.metal;
 const piece=(x,h,d,w,t,c,l=.088)=>B.box(p,x,h,d,w,t,l,c);
 const cornice=(x,h,w,t,c,d=-.27)=>piece(x,h,d,w,t,c,Math.abs(d)*1.72);
 // Fanlights have separate radiating bars, panes and a keystone.
 const arch=(x,h,rx,ry,z,c)=>{
  for(let j=0;j<12;j++){
   const q=j*Math.PI/12,t=(j+1)*Math.PI/12;
   B.tri(at(p,x,h,z),at(p,x+rx*Math.cos(q),h+ry*Math.sin(q),z),at(p,x+rx*Math.cos(t),h+ry*Math.sin(t),z),c,undefined,[-p.fx,0,-p.fz])
  }
  // Two short spokes stop at the clear inner semicircle on Lenina.
  // Keep the doorway's wooden fan separate from the five upper windows.
  for(const a of [.25,.75]){
   const t=a*Math.PI,dx=rx*Math.cos(t),dy=ry*Math.sin(t);
   M.rod(at(p,x+dx*.512,h+dy*.512,z-.063),at(p,x+dx,h+dy,z-.063),.035,h>6?ivory:0x946249,5)
  }
  ogee(B,p,x,h,z-.026,rx,ry,.147,ivory,14);
  ogee(B,p,x,h,z-.014,rx+.161,ry+.161,.053,shade,14);
  if(h>6)piece(x,h+ry-.09,z-.075,.296,.45,ivory)
 };
 for(const e of o.edges.slice(0,2)){
  storey(b,e.p,e.l,-.08,5.92,'lime',0xf1ddae,.94);
  storey(b,e.p,e.l,5.84,H-5.84,'lime',plaster,.97)
 }
 for(const [h,w,c,d] of [[0,.68,shade,-.128],[.68,.13,ivory,-.16],[5.33,.09,shade,-.174],[5.45,.29,ivory,-.2],[6.1,.16,limestone,-.18],[11.96,.19,ivory,-.23],[12.55,.17,ivory,-.26],[13.08,.13,shade,-.275],[13.25,.37,ivory,-.31]]){
  cornice((R-L)*.5,h,L+R+.13,w,c,d)
 }
 for(let j=0;j<13;j++)piece(.5*(R-L),.91+j*.335,-.095,L+R,.024,0xb7a787,.046);
 for(let a=-14.92;a<R;a+=.577)piece(a,12.82,-.297,.23,.3,ivory,.313);
 // Five tall arched windows, each with a grid of four by four panes.
 for(let j=-2;j<=2;j++){
  const x=4.21*j;
  piece(x,6.24,-.143,2.44,3.498,ivory);
  piece(x,6.35,-.213,2.23,3.25,j%2?0x587079:0x465e71);
  for(let i=-1;i<=1;i++)piece(x+i*.553,6.35,-.277,.053,3.29,ivory);
  for(let n=1;n<=3;n++)piece(x,6.33+n*.813,-.277,2.27,n===2?.091:.056,ivory);
  band(B,p,x,9.522,-.344,2.356,.137,ivory);
  arch(x,9.735,1.145,1.107,-.27,0x3d596c);
  cornice(x,6.11,2.69,.127,ivory);
  if(j)for(const k of [-1,1]){
   const a=x+k*.628;
   piece(a,1.36,-.133,.953,2.94,ivory);
   piece(a,1.47,-.196,.768,2.72,0x354855);
   for(const m of [-1,0,1])piece(a+m*.183,1.47,-.272,.028,2.71,0x2f3435);
   piece(a,3.68,-.274,.79,.058,shade);
   piece(a,4.18,-.214,1.09,.106,ivory)
  }
 }
 for(const a of [-10.57,-6.315,-2.105,2.105,6.315,10.57]){
  piece(a,5.83,-.158,.83,6.26,shade,.201);
  for(let j=0;j<12;j++)piece(a,5.87+j*.5,-.27,.84,.468,plaster);
  piece(a,11.816,-.34,1.02,.175,ivory)
 }
 for(const a of [-12.98,13.48]){
  const w=a<0?4.83:5.77;
  piece(a,0,-.23,w,H,plaster,.414);
  for(let i=0;i<27;i++)piece(a,.69+i*.445,-.45,w,.028,shade,.043);
  for(const m of [-1,1]){
   piece(a+m*(w*.5-.29),.62,-.48,.41,12.73,ivory,.294);
   piece(a+m*(w*.5-.29),13.17,-.59,.66,.33,ivory)
  }
  for(const h of [1.19,6.28]){
   piece(a,h,-.48,1.91,3.58,ivory,.25);
   piece(a,h+.139,-.659,1.615,3.32,0x4b5b65);
   piece(a,h+.139,-.73,.082,3.32,ivory);
   for(let i=1;i<=3;i++)piece(a,h+.139+.82*i,-.73,1.65,.07,ivory);
   piece(a,h-.121,-.613,2.12,.186,ivory,.391)
  }
  pediment(b,p,a,10.15,-.692,2.67,.586,limestone,ivory);
  piece(a,13.02,-.5,w+.19,.54,ivory,.468);
  pediment(b,p,a,13.63,-.673,w+.434,1.321,plaster,ivory,true)
 }
 // Carved double doors and a shallow segmental pediment.
 piece(0,-.115,-.272,2.47,4.15,0x783d27,.323);
 B.contact?.box(...at(p,0,-.094,-.272),p.h,2.47,.323,4.13,'museum-doors');
 for(const m of [-1,1]){
  for(const h of [.59,1.976]){
   piece(m*.586,h,-.452,.89,1.166,0x562c1d);
   piece(m*.586,h+.072,-.51,.737,1.02,0x874d2b)
  }
  // Mount the handles in front of the projecting bevelled panels.
  piece(m*.131,1.48,-.672,.059,.411,0xc5944e);
  for(const y of [1.507,1.855])piece(m*.131,y,-.619,.052,.049,0x906739,.121);
  piece(m*1.496,-.117,-.41,.455,4.79,ivory,.694);
  for(const h of [.16,4.26])piece(m*1.496,h,-.477,.62,.268,limestone,.732)
 }
 piece(0,3.318,-.47,2.441,.775,plaster);
 arch(0,3.29,1.03,.755,-.532,0x553125);
 piece(0,4.52,-.323,3.976,.359,ivory,.896);
 ogee(B,p,0,4.914,-.708,1.903,.695,.155,ivory,16);
 piece(-2.113,1.749,-.244,.463,.73,0x3c362e);
 museumRelief(world,b,p);
 steps(b,p,0,-.19,-1.43,2.645,1.12,.457,3,o.snow);
 roofHip(b,p,.7,H,6.28,L+R+.2,12.72,1.868,o.snow?0xe4e7eb:0x687375);
 piece(0,13.566,-.112,13.46,1.42,plaster,.596);
 piece(0,14.917,-.171,13.72,.188,o.snow?0xf2f4ed:ivory,.71);
 for(const x of [-6.71,6.71])piece(x,13.586,-.243,.432,1.535,ivory,.742);
 entranceDetail(b,p);
 sign(g,p,0,14.251,-.477,11.97,.716,'ХУДОЖЕСТВЕННЫЙ  МУЗЕЙ','#443427','','bold 90px Georgia',3);
 pin(world,g,'art','Музей им. В. П. Сукачёва',1519,p,0,14.508,-.55);
 // 294685585 goes through gate 2982808820. Keep the walk clear of posts.
 for(const s of [1516.361,1521.975]){
  const a=world.route.at(s,-33.034);
  a.y=world.paving(a.x,a.z)+.027;
  post(b,a,0,-.276,0,3.6,0x343839,.084);
  B.box(a,0,3.207,0,.366,.547,.386,0xe6d8b2);
  B.box(a,0,3.758,0,.511,.104,.533,0x343839);
  B.rod(at(a,0,3.82,0),at(a,0,4.041,0),.32,0x343839,5,.026);
  for(let k=-1;k<=1;k+=2)for(let j=-1;j<=1;j+=2)M.box(a,k*.187,3.207,j*.19,.036,.56,.032,0x343839)
 }
}
