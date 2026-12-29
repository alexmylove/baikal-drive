// The terrain is a four-metre triangulated grid, not the continuous DEM.
// Match its actual triangles without waiting for a particular streamed tile.
export function earthSampler(world){
 const cache=new Map(),sample=(i,j)=>{
  const k=i*1e7+j;if(!cache.has(k)){
   const x=i*4,z=j*4,p=world.route.past(x,z);cache.set(k,Math.fround(world.contactGround(x,z,p)))
  }
  return cache.get(k)
 };
 return (x,z)=>{
  const i=Math.floor(x/4),j=Math.floor(z/4),u=x/4-i,v=z/4-j;
  const a=sample(i,j),b=sample(i+1,j),c=sample(i,j+1),d=sample(i+1,j+1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
 }
}
// QuadRoad duplicates the shared vertices at every two metres; OSM masks
// share indices instead. Cancel each pair by its quantized world positions.
const layers=['road','sidewalk','gravel','snowRoad'];
export const roadLimits=b=>layers.map(k=>b[k]?.idx.length||0);
export function roadEdges(b,primary=roadLimits(b),secondary=primary,regions=[]){
 const edges=new Map(),key=p=>p.map(x=>Math.round(x*1000)).join('/');
 for(let layer=0;layer<layers.length;layer++){
  const batch=b[layers[layer]];
  if(!batch)continue;const p=batch.pos,a=batch.idx;
  const get=i=>[p[i*3],p[i*3+1],p[i*3+2]];
  const limit=regions.length?secondary[layer]:primary[layer];
  for(let i=0;i<limit;i+=3){
   const A=get(a[i]),B=get(a[i+1]),C=get(a[i+2]),sign=Math.sign((B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]));
   if(!sign)continue;
   const main=i<primary[layer];
   for(const [u,v] of [[A,B],[B,C],[C,A]]){
    if(!main&&!regions.some(([x,z,r])=>Math.abs((u[0]+v[0])*.5-x)<r&&Math.abs((u[2]+v[2])*.5-z)<r))continue;
    const l=key(u),r=key(v),id=l<r?l+'|'+r:r+'|'+l;
    const prev=edges.get(id);if(prev){edges.delete(id);continue}
    const dx=v[0]-u[0],dz=v[2]-u[2],len=Math.hypot(dx,dz);if(len<.08)continue;
    edges.set(id,{a:u,b:v,nx:sign*dz/len,nz:-sign*dx/len,len,main})
   }
  }
 }
 return [...edges.values()]
}
import {bridges} from './road-edge.js';
import {otherRoad} from './tract-world.js';
import {landTone} from './land-tone.js';
import {isTown,smooth} from './route.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),blend=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const nearSpan=s=>s>12000&&s<12235||s>15240&&s<15465;
// Grade-separated approaches and mapped waterfronts already have their own
// decks/retaining structures. Never close a legitimate water/road opening.
function permitted(world,x,z,p){
 const s=p.s;
 if(s<650||s>64420||p.dist>145||s>4572&&s<4650||s>7360&&s<7990||
    s>10835&&s<11340||nearSpan(s))return false;
 if(s>22504&&bridges.some(([a,b])=>s>a-6&&s<b+6))return false;
 if(s>10650&&s<22504&&p.d<0){
  const q=otherRoad(world.route,x,z);
  if(q&&q.off<15&&(q.s>10835&&q.s<11340||nearSpan(q.s)))return false
 }
 return true
}
function covered(part,x,z){
 const cell=part.map.get(Math.floor(x/12)*1e5+Math.floor(z/12));
 if(!cell)return false;
 for(const f of cell.faces){
  if(f.type<1||x<f.lo||x>f.hi||z<f.near||z>f.far)continue;
  const dx=x-f.x,dz=z-f.z,u=dx*f.a+dz*f.b,v=dx*f.c+dz*f.d;
  if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return true
 }
 return false
}
// Close only exposed pavement edges with an earth-backed batter. The top
// and longitudinal profile are unchanged. Use the existing turf mesh and
// its UV/colour field; no extra draw call or per-frame CPU work.
// Secondary masks include thousands of edges per city block, often overlapping
// other streets. First checkpoint limits expensive secondary reconstruction to
// measured areas, while the ordinary through-road bed uses the shared rule.
const checkedSecondary={
 8:[[-17935.54,-14137.91,17],[-17957.49,-14106.4,17]],
 20:[[-16253.82,-12789.52,16]],
 76:[[-4485.26,-7142.69,16],[-4496.19,-7161.45,16]],
 220:[[12772.02,21592.30,16],[12644.02,21496.8,16]]
};
export function* roadGroundSteps(world,b,part,primary=roadLimits(b),secondary=primary){
 if(!b.turf||!part||part.index>257)return;
 const earth=earthSampler(world),route=world.route,skirts=b.turf;
 let n=0,steps=0,work=0;
 const colour=(x,z,p)=>landTone(x,z,world.winter,isTown(p.s)?1-smooth(p.dist,7,23):0);
 for(const e of roadEdges(b,primary,secondary,checkedSecondary[part.index]||[])){
  // Most two-metre main-road edges and small OSM edges take a single pass.
  const chunks=Math.ceil(e.len/5.5);
  for(let j=0;j<chunks;j++){
   if(!(work++%24))yield;
   const A=blend(e.a,e.b,j/chunks),B=blend(e.a,e.b,(j+1)/chunks),x=(A[0]+B[0])*.5,y=(A[1]+B[1])*.5,z=(A[2]+B[2])*.5,p=route.past(x,z);
   // Sector cut edges are not the ends of the road.
   if(Math.min(Math.abs(p.s-part.index*250),Math.abs(p.s-(part.index+1)*250))<1.6&&Math.abs(p.fx*e.nx+p.fz*e.nz)>.65)continue;
   if(!permitted(world,x,z,p)||covered(part,x+e.nx*.15,z+e.nz*.15))continue;
   const gap=y-earth(x,z);
   // Conventional road layers need a few centimetres of thickness. Preserve
   // tiny curbs/texture offsets; no ramp for a nominal mesh separation.
   if(gap<(e.main?.095:.21))continue;
   let run=clamp(.24+gap*1.6,.38,2.7);
   while(run>.28&&covered(part,x+e.nx*run,z+e.nz*run))run*=.58;
   // Do not write a ramp across a neighbouring driveway/footway.
   const ramp=run>=.28&&!covered(part,x+e.nx*run*.5,z+e.nz*run*.5);
   const L=[A[0],A[1]-.012,A[2]],R=[B[0],B[1]-.012,B[2]];
   // A narrow facing beneath the original edge also seals sharp convex
   // corners where neighbouring outward batters have different normals.
   const foot=P=>[P[0],Math.min(P[1]-.018,earth(P[0],P[2])-.035),P[2]];
   const D=foot(L),C=foot(R);
   const k=skirts.pos.length/3,colour0=colour(x,z,p);
   const vertex=(P,n,wall=false)=>skirts.vertex(P.map(Math.fround),n,colour0,wall?(P[0]+P[2])/9:P[0]/9,wall?P[1]/9:P[2]/9);
   const wallNormal=[e.nx,0,e.nz];
   vertex(L,wallNormal,true);vertex(R,wallNormal,true);vertex(C,wallNormal,true);vertex(D,wallNormal,true);
   // The soil edge faces outward; preserve the underside at convex corners.
   const front=(B[0]-A[0])*e.nz-(B[2]-A[2])*e.nx;
   if(front<0)skirts.idx.push(k,k+1,k+2,k,k+2,k+3);
   else skirts.idx.push(k,k+3,k+2,k,k+2,k+1);
   n++;
   if(!ramp)continue;
   const toe=P=>{const x=P[0]+e.nx*run,z=P[2]+e.nz*run;return [x,earth(x,z)-.018,z]};
   const E=toe(L),F=toe(R),base=skirts.pos.length/3,start=skirts.idx.length;
   const dx=R[0]-L[0],dy=R[1]-L[1],dz=R[2]-L[2],ux=F[0]-L[0],uy=F[1]-L[1],uz=F[2]-L[2];
   const norm=[dy*uz-dz*uy,dz*ux-dx*uz,dx*uy-dy*ux],scale=(norm[1]<0?-1:1)/(Math.hypot(...norm)||1);const normal=norm.map(v=>v*scale);
   vertex(L,normal);vertex(R,normal);vertex(F,normal);vertex(E,normal);
   if(front<0)skirts.idx.push(base,base+1,base+2,base,base+2,base+3);
   else skirts.idx.push(base,base+3,base+2,base,base+2,base+1);
   part.soilTop(skirts,start);steps++
  }
 }
 return {sealed:n,ramps:steps}
}
export function addRoadGround(...args){const g=roadGroundSteps(...args);let t=g.next();while(!t.done)t=g.next();return t.value}
