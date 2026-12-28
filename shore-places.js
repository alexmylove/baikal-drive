import {axis,at} from './mesh.js';
import {sign,band} from './city-parts.js';
import {roofHip} from './city-parcels.js';

// OSM 907753043 (node 8296713717), 263772989, 326525344.
// Positions follow the imported walls. Materials and trims are illustrative.
export function shorePlace(b,g,id,poly,p,y,winter){
 if(id===907753043){
  const q=axis(p.x,y,p.z,p.h-Math.PI/2),B=b.solid;
  // route.past returns the road centre, recover the footprint centre
  q.x+=p.rx*p.d;q.z+=p.rz*p.d;
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length];
   const edge=axis((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x));
   const w=Math.hypot(u-x,v-z);
   B.box(edge,0,-1.7,0,w,4.52,.17,0xc0a780);
   B.box(edge,0,.92,0,w-.26,1.22,.21,0x354752);
   for(const h of [.72,2.24,2.62])B.box(edge,0,h,0,w+.09,.112,.29,0x963c28);
   for(const side of [-1,1])B.box(edge,side*w*.465,.02,0,.123,2.75,.28,0x73442d);
   B.tri([x,y+2.79,z],[u,y+2.79,v],[q.x,y+4.46,q.z],winter?0xd9e1eb:i%2?0xa78a69:0xc2a37d);
  }
  B.rod(at(q,0,4.06),at(q,0,4.53),.85,0x644737,10,.75);
  B.box(q,0,0,-3.93,1.47,2.23,.33,0x663b21);
  sign(g,q,0,2.58,-4.14,3.54,.59,'АЛТАН','#ffe1a3','#792c20');
  b.gravel.quad(at(q,-1.23,.036,-4),at(q,1.23,.036,-4),at(q,1.77,.018,-11),at(q,-1.77,.018,-11),winter?0xe1e5eb:0xae9875,[0,0,1,3],[0,1,0]);
  return true
 }
 if(id!==263772989&&id!==326525344)return false;
 const admin=id===263772989;
 const [x,z]=poly[admin?3:1],[u,v]=poly[admin?0:2];
 const midX=poly.reduce((n,a)=>n+a[0],0)/poly.length,midZ=poly.reduce((n,a)=>n+a[1],0)/poly.length;
 const q=axis(midX,y,midZ,Math.atan2(v-z,u-x)),B=b.solid;
 if((q.x-x)*q.fx+(q.z-z)*q.fz<0)Object.assign(q,axis(midX,y,midZ,q.h+Math.PI));
 const w=Math.hypot(u-x,v-z),d=2*Math.abs((q.x-x)*q.fx+(q.z-z)*q.fz),H=6.7;
 if(!admin)return hotel(b,g,q,w,d,winter);
 B.box(q,0,-3,0,w,H+3,d,0xd8c6a9);
 for(let side of [-1,1])for(let f=0;f<2;f++)for(let j=0,n=Math.round(w/2.5);j<n;j++){
  const a=w*((j+.5)/n-.5),h=1+f*3.23;
  if(!f&&Math.abs(a)<1.72)continue;
  B.box(q,a,h,side*d/2,1.5,1.81,.16,0xe7dcd0);
  for(const k of [-1,1])B.box(q,a+k*.334,h+.086,side*d/2,.591,1.61,.19,0x39464b)
 }
 B.box(q,0,0,-d/2,1.71,2.41,.2,0x3c3934);
 B.box(q,0,2.47,-d/2-.65,3,.18,1.7,0x405453);
 sign(g,q,0,3.23,-d/2-.14,5.8,.76,'АДМИНИСТРАЦИЯ','#fff4d6','#264358');
 for(const k of [-1,1])B.box(q,k*1.22,-.15,-d/2-1.23,.135,2.7,.135,0x354447);
 for(let i=0;i<3;i++){
  B.box(q,0,-.18,-d/2-.47-i*.34,2.47,.45-i*.092,.71,0x90897f);
  B.contact?.stepTop(B)
 }
 const reach=14;
 b.gravel.quad(at(q,-1.17,.062,-d/2),at(q,1.17,.062,-d/2),at(q,1.41,.054,-d/2-reach),at(q,-1.41,.054,-d/2-reach),winter?0xe4e9ef:0xaf9e83,[0,0,1,5],[0,1,0]);
 for(const side of [-1,1])for(let i=0;i<3;i++)B.box(q,side*w*.5,1.02,-d*.29+i*d*.29,.14,1.68,1.39,0x39464b);
 roofHip(b,q,0,H,0,w+.62,d+.62,2.14,winter?0xebf0f3:0x576464);
 return true
}

// Partizanskaya 1. Four principal tiers over a stone base, steep brick
// gables and open lake-facing galleries. Keep the original site polygon.
function hotel(b,g,q,w,d,winter){
 const B=b.solid,brick=0xb17351,tan=0xd49769,beam=0x553632,steel=0x333637;
 const roof=winter?0xe0e3e7:0x864a38,y=12.64;
 const wing=(x,h,z,W,H,D,c)=>{
  B.box(q,x,h,z,W,H,D,c);
  if(h<1.2)B.contact?.box(...at(q,x,h,z),q.h,W,D,H,'hotel')
 };
 B.box(q,0,-4,0,w,4.54,d,0x71685f);
 B.box(q,0,.54,0,w,y-.54,d,brick);
 B.box(q,0,.45,0,w+.28,.22,d+.28,0x7b5547);
 B.box(q,0,y-.3,0,w+.37,.32,d+.37,beam);
 roofHip(b,q,0,y,0,w+.83,d+.92,3.25,roof,.55);
 function pane(p,x,h,z,W=1.42,H=1.94){
  band(B,p,x,h-.105,z-.025,W+.26,H+.23,beam);
  band(B,p,x,h,z-.044,W,H,0x262b30);
  for(const k of [-1,1])band(B,p,x+k*W*.24,h+.1,z-.069,W*.43,H-.18,0x506273);
  band(B,p,x,h+H-.42,z-.086,W,.088,steel);
  B.box(p,x,h-.13,z-.076,W+.41,.126,.27,tan)
 }
 function gable(p,x,z,W){
  const a=at(p,x-W/2,y-.25,z),c=at(p,x+W/2,y-.25,z),v=at(p,x,y+2.72,z);
  B.tri(a,c,v,tan,undefined,[-p.fx,0,-p.fz]);
  for(const k of [-1,1]){
   const e=at(p,x+k*(W/2+.28),y-.32,z-.26),u=at(p,x,y+2.98,z-.26);
   const E=at(p,x+k*(W/2+.28),y-.32,z+4.3),U=at(p,x,y+2.98,z+4.3);
   if(k>0)B.quad(u,e,E,U,roof);else B.quad(e,u,U,E,roof);
   B.rod(e,u,.124,beam,5);
   const l=x+(k<0?-W*.27:.14),r=x+(k<0?-.14:W*.27);
   B.quad(at(p,l,y-.12,z-.068),at(p,r,y-.12,z-.068),at(p,r,y+(k<0?1.86:.69),z-.068),at(p,l,y+(k>0?1.86:.69),z-.068),0x35424a)
  }
 }
 for(let side=0;side<4;side++){
  const p=axis(q.x,q.y,q.z,q.h+side*Math.PI/2),W=side%2?d:w,z=-(side%2?w:d)/2;
  const n=side%2?5:8;
  for(let j=0;j<n;j++)for(let f=0;f<4;f++){
   if(!side&&!f&&(j===3||j===4))continue;
   const x=W*((j+.5)/n-.5);
   pane(p,x,.99+2.95*f,z,f===3?1.55:1.29,1.84);
  }
  for(const k of [-1,1])for(let i=0;i<21;i++)band(B,p,k*(W/2-.22),.7+i*.55,z-.039,i%2?.36:.58,.51,tan);
  if(side%2)gable(p,0,z-.014,7.24);
  if(side===0||side===2)for(const k of [-1,1])gable(p,k*W*.31,z-.014,6.34)
 }
 const z=-d/2;
 for(const k of [-1,1]){
  const x=k*w*.319;
  for(let j=1;j<=3;j++){
   const h=.74+j*2.95;
   B.box(q,x,h,z-.78,5.36,.23,1.7,tan);
   B.box(q,x,h+1.08,z-1.52,5.28,.093,.12,steel);
   for(let i=-6;i<=6;i++)B.box(q,x+i*.41,h+.23,z-1.52,.045,.85,.044,steel);
   for(const u of [-1,1])B.box(q,x+u*2.53,h+.2,z-.765,.078,.88,1.49,steel);
  }
  for(const u of [-1,1])B.box(q,x+u*2.45,3.76,z-1.48,.23,8.85,.24,0xefe0bc);
  B.box(q,x,12.46,z-.88,5.71,.17,2.04,roof)
 }
 wing(0,-.23,z-.11,3.65,2.89,.27,beam);
 for(const k of [-1,1]){
  band(B,q,k*.74,.31,z-.26,1.34,2.14,0x374758);
  B.box(q,k*2.24,-.18,z-2.31,.23,3.02,.23,beam);
  B.box(q,k*.17,1.09,z-.31,.07,.52,.13,0xc29856)
 }
 B.box(q,0,2.74,z-1.34,5.8,.29,2.92,beam);
 B.box(q,0,3.05,z-2.68,6.55,.83,.19,0x383b34);
 sign(g,q,0,3.47,z-2.8,6.25,.64,'ХРАНИТЕЛЬ БАЙКАЛА','#ffe3a6');
 for(let i=0;i<3;i++){
  B.box(q,0,-.18,z-1.2-i*.57,4.14,.61-i*.103,1.31,0x82776b);
  B.contact?.stepTop(B)
 }
 for(const side of [0,1,2]){
  const p=axis(q.x,q.y,q.z,q.h+side*Math.PI/2),v=-(side%2?w:d)/2;
  for(const sign of [-1,1]){
   const x=sign*(side%2?4.69:3.1);
   B.box(p,x,3.36,v-.23,.118,.486,.42,steel);
   B.box(p,x,3.389,v-.438,.215,.267,.215,0xffdda5);
   b.bulbs?.push([...at(p,x,3.518,v-.596),true,3.518])
  }
 }
 const pad=(x,v,u,l,W,c)=>{
  const a=at(q,x,.146,v),e=at(q,u,.146,l),r=Math.atan2(e[2]-a[2],e[0]-a[0]);
  const f=axis(...a,r),L=Math.hypot(e[2]-a[2],e[0]-a[0]);
  b.gravel.quad(at(f,0,0,W/2),at(f,0,0,-W/2),at(f,L,0,-W/2),at(f,L,0,W/2),winter?0xe3e6ea:c,[0,0,L/5,W/5],[0,1,0])
 };
 pad(0,z-1,0,z-20,3.24,0xb29679);pad(-11,z-6,24,z-6,6.3,0xb9a48e);
 return true
}
