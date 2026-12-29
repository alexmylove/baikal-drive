import {axis,at} from './mesh.js';
import {rng} from './route.js';
import {birch} from './verge.js';
import {sign,band} from './city-parts.js';
import {roofHip,addressPlate} from './city-parcels.js';

// Path strips run from the threshold to the verge. Wind toward the sky.
// Use the same height as the terrain vertices and existing gravel contacts.
function footpath(b,q,start,run,left,right,coat){
 const w=b.solid.contact?.world,n=Math.ceil(run/1.2);
 function point(i,side){
  const u=i/n,v=start-u*run;
  const p=at(q,side*(left+u*(right-left)),.035,v);
  if(w&&i){
   const h=w.contactGround(p[0],p[2],w.route.past(p[0],p[2]))+.054;
   p[1]+=(h-p[1])*Math.min(1,i*.41)
  }
  return p
 }
 let a=point(0,-1),c=point(0,1);
 for(let i=1;i<=n;i++){
  const u=point(i,-1),v=point(i,1);
  b.gravel.quad(a,u,v,c,coat,[(i-1)*run/n/2.6,0,i*run/n/2.6,1],[0,1,0]);
  a=u;c=v
 }
}

// Altan. OSM footprint. Front and lantern based on Voltmetro's
// 13 Sep 2026 photograph (Commons, CC BY 4.0). No image pixels used.
// The entrance depth, rear wall and step count are approximations.
function altan(b,g,poly,p,y,winter){
 const B=b.solid,q=axis(p.x+p.rx*p.d,y,p.z+p.rz*p.d,p.h-Math.PI/2);
 const n=36,cloth=0xe6e5de,rope=0x5d5650,wood=0xb17a48,dark=0x684938;
 const radius=poly.reduce((v,[x,z])=>v+Math.hypot(x-q.x,z-q.z)/poly.length,0);
 const pt=(i,r,h)=>at(q,Math.sin(i*2*Math.PI/n)*r,h,-Math.cos(i*2*Math.PI/n)*r);
 // Deliberately keep the original polygon collider and avoid a filled
 // cylinder primitive, which would add a second, larger trunk contact.
 for(let i=0;i<n;i++){
  const strip=(r,a,R,h,c)=>B.quad(pt(i,r,a),pt(i+1,r,a),pt(i+1,R,h),pt(i,R,h),c);
  strip(radius,-.54,radius,2.54,i%3===0?0xdedfdc:cloth);
  for(const h of [.37,.87,1.43,2.04])strip(radius+.022,h,radius+.022,h+.054,rope);
  strip(radius+.046,2.36,radius+.045,2.58,0xdfded9);
  strip(radius+.045,2.58,1.04,3.83,winter?0xf1f3f5:0xc9cdcf);
  strip(1.05,3.83,.72,4.14,0xa6c0c6);
  strip(.73,4.14,.68,4.22,0x646560);
  if(i%3===0)B.rod(pt(i,1.06,3.82),pt(i,.735,4.16),.026,0x525450,4)
 }
 B.rod(at(q,0,4.19),at(q,0,4.26),.69,0xb7b9b8,12,.64);
 B.rod(at(q,0,4.24),at(q,0,4.39),.37,0x838981,12,.34);
 const door=axis(q.x,y,q.z,q.h-.34);
 B.box(door,0,.026,-radius,1.33,2.19,.25,wood);
 B.box(door,0,.105,-radius-.141,1.06,2.035,.068,dark);
 for(const h of [.235,1.11])B.box(door,0,h,-radius-.194,.849,.761,.048,0x92552c);
 B.box(door,.404,.96,-radius-.24,.058,.24,.079,0xcfab66);
 B.contact?.box(...at(door,0,.04,-radius-.12),door.h,1.33,.293,2.15,'altan-door');
 // A low landing, stair flight and upper threshold all share tread tops.
 const top=(x,z,h,w,l,color)=>{
  B.box(q,x,-.17,z,w,h+.17,l,color);B.contact?.stepTop(B)
 };
 const plank=winter?0xd6d6d3:0x9d8b72,ox=.62;
 top(ox,-4.75,.121,3.68,2.63,plank);
 for(let i=0;i<6;i++)top(ox,-6.249-i*.368,.265+i*.144,2.55,.371,i%2||winter?plank:0x95816b);
 top(ox,-8.928,1.095,2.86,1.313,plank);
 for(const side of [-1,1]){
  const x=ox+side*1.234;
  for(let i=0;i<4;i++)B.box(q,x,.075+i*.28,-6.08-i*.722,.084,1.082,.09,wood);
  const a=at(q,x,1.136,-6.039),c=at(q,x,2.014,-8.308);
  B.rod(a,c,.059,wood,5);
  B.contact?.edge(at(q,x,.18,-6.039),at(q,x,1.01,-8.308),.055,.955,'altan-rail');
  B.box(q,ox+side*1.47,-.15,-6.002,.145,3.166,.152,wood);
  const l=side>0?3.26:4.84,mid=ox+side*(1.495+l*.5);
  for(let j=0;j<9;j++)B.box(q,mid,-.041+j*.175,-6.006,l,.165,.113,j%3===0?0x67483d:0x513b33);
  for(let j=1;j<=2;j++)B.box(q,ox+side*(1.48+l*j/2),-.238,-6.04,.138,1.838,.154,0x624638);
  B.contact?.box(...at(q,mid,-.041,-6.006),q.h,l,.113,1.568,'altan-fence')
 }
 for(const h of [2.478,2.931])B.box(q,ox,h,-6.02,3.51,.203,.19,wood);
 sign(g,q,ox-2.37,1.123,-6.086,1.316,.362,'АЛТАН','#ffedcf','#564336');
 const a=at(q,5.19,.021,-4.14);
 birch(b,a,5.73,4,rng(907753043),true,winter);
 // Short apron to the pavement. No obstacle or invisible wall at road level.
 const apron=(z,h,x)=>at(q,ox+x,h,z);
 b.gravel.quad(apron(-9.57,1.09,-1.43),apron(-13.94,1.289,-1.51),apron(-13.94,1.289,1.51),apron(-9.57,1.09,1.43),winter?0xd1d4d8:0xb39f7e,[0,0,1.4,1.4],[0,1,0]);
 return true
}

// OSM 907753043 (node 8296713717), 263772989, 326525344.
// Positions follow the imported walls. Materials and trims are illustrative.
export function shorePlace(b,g,id,poly,p,y,winter){
 if(id===907753043)return altan(b,g,poly,p,y,winter);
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
 sign(g,q,0,3.42,-d/2-.14,6.21,.69,'АДМИНИСТРАЦИЯ','#fff4d6','#264358');
 sign(g,q,0,2.973,-d/2-.15,6.21,.33,'ЛИСТВЯНСКИЙ АДМИНИСТРАТИВНЫЙ ОКРУГ','#fff4d6','#264358');
 addressPlate(b,g,q,w*.5-.61,2.26,-d/2-.129,'87');
 for(const k of [-1,1])B.box(q,k*1.22,-.15,-d/2-1.23,.135,2.7,.135,0x354447);
 for(let i=0;i<3;i++){
  // Keep the outer risers in place, with a 1 cm overlap at the joints.
  const depth=i===0 ? .71 : .35;
  B.box(q,0,-.18,-d/2-.825-i*.34+depth/2,2.47,.45-i*.092,depth,0x90897f);
  B.contact?.stepTop(B)
 }
 footpath(b,q,-d/2-.815,13.185,1.17,1.41,winter?0xe4e9ef:0xaf9e83);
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
   // Solid brick faces with pale quoins. Keep the two sides open.
   B.box(q,x,h+.22,z-1.52,5.21,.812,.189,0xa65839);
   B.box(q,x,h+1.032,z-1.52,5.36,.102,.286,winter?0xe7edf1:beam);
   for(const u of [-1,1]){
    B.box(q,x+u*2.445,h+.18,z-1.53,.302,.881,.302,0xead8b4);
    B.box(q,x+u*.937,h+.401,z-1.626,1.719,.461,.045,0x974930)
   }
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
 B.box(q,2.482,1.83,z-.13,.941,.52,.163,0x294962);
 sign(g,q,2.482,2.091,z-.223,.767,.413,'1','#f8f6df');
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
