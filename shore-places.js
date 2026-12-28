import {axis,at} from './mesh.js';
import {sign} from './city-parts.js';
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
 const w=Math.hypot(u-x,v-z),d=2*Math.abs((q.x-x)*q.fx+(q.z-z)*q.fz),H=admin?6.7:7;
 B.box(q,0,-3,0,w,H+3,d,admin?0xd8c6a9:0x9d7152);
 for(let side of [-1,1])for(let f=0;f<2;f++)for(let j=0,n=Math.round(w/2.5);j<n;j++){
  const a=w*((j+.5)/n-.5),h=1+f*3.23;
  if(!f&&Math.abs(a)<1.72)continue;
  B.box(q,a,h,side*d/2,1.5,1.81,.16,0xe7dcd0);
  for(const k of [-1,1])B.box(q,a+k*.334,h+.086,side*d/2,.591,1.61,.19,0x39464b)
 }
 B.box(q,0,0,-d/2,1.71,2.41,.2,0x3c3934);
 B.box(q,0,2.47,-d/2-.65,3,.18,1.7,0x405453);
 sign(g,q,0,3.23,-d/2-.14,admin?5.8:5,.76,admin?'АДМИНИСТРАЦИЯ':'ПАНОРАМА','#fff4d6','#264358');
 for(const k of [-1,1])B.box(q,k*1.22,-.15,-d/2-1.23,.135,2.7,.135,0x354447);
 for(let i=0;i<3;i++)B.box(q,0,-.18,-d/2-.47-i*.34,2.47,.45-i*.092,.71,0x90897f);
 const reach=admin?14:21;
 b.gravel.quad(at(q,-1.17,.062,-d/2),at(q,1.17,.062,-d/2),at(q,1.41,.054,-d/2-reach),at(q,-1.41,.054,-d/2-reach),winter?0xe4e9ef:0xaf9e83,[0,0,1,5],[0,1,0]);
 for(const side of [-1,1])for(let i=0;i<3;i++)B.box(q,side*w*.5,1.02,-d*.29+i*d*.29,.14,1.68,1.39,0x39464b);
 roofHip(b,q,0,H,0,w+.62,d+.62,2.14,winter?0xebf0f3:0x576464);
 return true
}
