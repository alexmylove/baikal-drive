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
// The caller may pause a private sector while shared OSM edges cancel.
// Keep the synchronous public helper for direct loads and geometry tools.
export function roadEdges(b,primary=roadLimits(b),secondary=primary,regions=[]){
 const work=collectRoadEdges(b,primary,secondary,regions);
 let step=work.next();
 while(!step.done)step=work.next();
 return [...step.value]
}
function* collectRoadEdges(b,primary,secondary,regions){
 // Share millimetre identities across layers, but keep the original points
 // for winding, lengths and contact geometry. All state belongs to this job.
 const edges=new Map(),points=new Map();
 let count=0;
 // Broad phase only. The original strict midpoint test still selects each
 // individual edge, including on region boundaries and across two layers.
 const bounds=regions.map(([x,z,r])=>[x-r,x+r,z-r,z+r]);
 for(let layer=0;layer<layers.length;layer++){
  const batch=b[layers[layer]];
  if(!batch)continue;const p=batch.pos,a=batch.idx;
  const get=i=>[p[i*3],p[i*3+1],p[i*3+2]];
  const ids=[];
  const pointId=i=>{
   if(ids[i]!==undefined)return ids[i];
   const j=i*3,k=Math.round(p[j]*1000)+'/'+Math.round(p[j+1]*1000)+'/'+Math.round(p[j+2]*1000);
   let id=points.get(k);
   if(id===undefined){id=points.size;points.set(k,id)}
   return ids[i]=id
  };
  const limit=regions.length?secondary[layer]:primary[layer];
  for(let i=0;i<limit;i+=3){
   if(++count===128){count=0;yield}
   const main=i<primary[layer];
   if(!main){
    const u=a[i]*3,v=a[i+1]*3,w=a[i+2]*3;
    const x0=Math.min(p[u],p[v],p[w]),x1=Math.max(p[u],p[v],p[w]);
    const z0=Math.min(p[u+2],p[v+2],p[w+2]),z1=Math.max(p[u+2],p[v+2],p[w+2]);
    let inside=false;
    for(let k=0;k<bounds.length;k++){
     const q=bounds[k];
     if(x1>=q[0]&&x0<=q[1]&&z1>=q[2]&&z0<=q[3]){inside=true;break}
    }
    if(!inside)continue
   }
   const A=get(a[i]),B=get(a[i+1]),C=get(a[i+2]),sign=Math.sign((B[0]-A[0])*(C[2]-A[2])-(B[2]-A[2])*(C[0]-A[0]));
   if(!sign)continue;
   for(let side=0;side<3;side++){
    const u=side===0?A:side===1?B:C,v=side===0?B:side===1?C:A;
    if(!main&&!regions.some(([x,z,r])=>Math.abs((u[0]+v[0])*.5-x)<r&&Math.abs((u[2]+v[2])*.5-z)<r))continue;
    const l=pointId(a[i+side]),r=pointId(a[i+(side===2?0:side+1)]);
    const lo=Math.min(l,r),hi=Math.max(l,r);
    // Pack two 16-bit IDs. Larger jobs use a distinct string key instead
    // of truncating either ID or changing cancellation across the boundary.
    const id=hi<65536?(lo<<16)|hi:lo+'|'+hi;
    const prev=edges.get(id);if(prev){edges.delete(id);continue}
    const dx=v[0]-u[0],dz=v[2]-u[2],len=Math.hypot(dx,dz);if(len<.08)continue;
    edges.set(id,{a:u,b:v,nx:sign*dz/len,nz:-sign*dx/len,len,main})
   }
  }
 }
 return edges.values()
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
// Offline verified secondary edges. No complete OSM edge scan for these.
// The final pass runs after localDetails, so its footprint check also sees
// the later forecourts and other explicit paving contacts.
import {roadBatterEdges,joinedEdges,vergeFaces} from './geo/road-batters.js';
function onCurrentPaving(part,x,y,z){
 const cell=part.map.get(Math.floor(x/12)*1e5+Math.floor(z/12));
 if(!cell)return false;
 for(const f of cell.faces){
  if(f.type<1||f.type>3||x<f.lo||x>f.hi||z<f.near||z>f.far)continue;
  const dx=x-f.x,dz=z-f.z,u=dx*f.a+dz*f.b,v=dx*f.c+dz*f.d;
  if(u>=-.00002&&v>=-.00002&&u+v<=1.00002&&Math.abs(f.y+u*f.y1+v*f.y2-y)<.08)return true
 }
 return false
}
// Test the complete planned batter footprint against actual paved triangles.
// Ignore only the centimetre shared border; never cover a different paved
// level. The part may contain newly-added cells not yet in the world index.
function clearFootprint(world,part,a,b,nx,nz,len,run){
 const tx=(b[0]-a[0])/len,tz=(b[2]-a[2])/len;
 const local=(x,z)=>{const u=x-a[0],v=z-a[2];return [u*tx+v*tz,u*nx+v*nz]};
 const clip=(poly,k,s,sign)=>{
  const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],u=(a[k]-s)*sign,v=(b[k]-s)*sign;
   if(u>=0)out.push(a);
   if((u>=0)!==(v>=0)){const f=u/(u-v);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
  }return out
 };
 const x0=Math.min(a[0],b[0],a[0]+nx*run,b[0]+nx*run),
       x1=Math.max(a[0],b[0],a[0]+nx*run,b[0]+nx*run),
       z0=Math.min(a[2],b[2],a[2]+nz*run,b[2]+nz*run),
       z1=Math.max(a[2],b[2],a[2]+nz*run,b[2]+nz*run);
 const seen=new Set();
 const overlaps=cell=>{
  if(!cell)return false;
  for(const f of cell.faces){
   if(f.type<1||f.hi<x0||f.lo>x1||f.far<z0||f.near>z1||seen.has(f))continue;
   seen.add(f);
   const det=f.a*f.d-f.b*f.c;if(Math.abs(det)<1e-12)continue;
   let poly=[local(f.x,f.z),local(f.x+f.d/det,f.z-f.c/det),local(f.x-f.b/det,f.z+f.a/det)];
   poly=clip(clip(clip(clip(poly,0,.025,1),0,len-.025,-1),1,.028,1),1,run,-1);
   let area=0;for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0]}
   if(Math.abs(area)>.0036)return true
  }
  return false
 };
 for(let i=Math.floor(x0/12);i<=Math.floor(x1/12);i++)for(let j=Math.floor(z0/12);j<=Math.floor(z1/12);j++){
  const key=i*1e5+j;if(overlaps(part.map.get(key)))return false;
  for(const cell of world.contacts.cells.get(key)||[])if(overlaps(cell))return false
 }
 return true
}
function* verifiedRoadEdges(world,part){
 yield* measured(world,part,roadBatterEdges[part.index],false);
 yield* measured(world,part,joinedEdges[part.index],true);
 yield* measured(world,part,vergeFaces[part.index],true,true)
}
function* measured(world,part,q,closed,faceOnly=false){
 if(!q)return;
 for(let k=0;k<q.length;k+=9){
  const a=[q[k],q[k+1],q[k+2]],b=[q[k+3],q[k+4],q[k+5]],nx=q[k+6],nz=q[k+7],runLimit=q[k+8],len=Math.hypot(b[0]-a[0],b[2]-a[2]);
  if(len<.08)continue;
  let valid=true;
  for(const f of [.15,.5,.85]){
   const x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f;
   if(!onCurrentPaving(part,x-nx*.055,y,z-nz*.055)||covered(part,x+nx*.15,z+nz*.15)){valid=false;break}
  }
  // Unlike a sloping strip this face has zero horizontal footprint.
  if(valid&&(faceOnly||clearFootprint(world,part,a,b,nx,nz,len,Math.abs(runLimit)))){
   const estate=closed&&part.index===26&&q===joinedEdges[26],zazerkalye=closed&&part.index===202&&q===joinedEdges[202],near=(v,x,z)=>Math.abs(v[0]-x)<.008&&Math.abs(v[2]-z)<.008,khutora=closed&&part.index===250&&q===joinedEdges[250]&&near(a,17889.4589844,26984.6796875)&&near(b,17891.3419922,26983.4082031),rv019=closed&&part.index===246&&q===joinedEdges[246]&&near(a,17434.1870117,26102.6191406)&&near(b,17433.1432227,26103.2533594),zazOpposite=zazerkalye&&near(a,9840.6203564453,18402.2039062500)&&near(b,9841.8575585938,18400.8257812500);
   const rosneft=closed&&part.index===216&&q===joinedEdges[216];
   yield {a,b,nx,nz,len,closed,faceOnly,runLimit:Math.abs(runLimit),wallOnly:runLimit<0,main:false,
    taperStart:rosneft&&near(a,11817.24679,20794.52523)||estate&&near(a,-14987.172207,-11909.3832813)||zazerkalye&&near(a,9837.6014453,18400.3849219)||khutora||rv019||zazOpposite,
    taperEnd:rosneft&&(near(b,11813.21110,20798.62324)||near(b,11809.30629,20800.11836))||estate&&near(b,-14993.1833984,-11901.4044922)||zazerkalye&&near(b,9834.4658203,18403.8886719)||khutora||rv019||zazOpposite,lipInset:zazerkalye||khutora||rv019?.006:0,endReach:khutora?.8:rv019?.58:zazOpposite?.6:0,startStitch:khutora,startReach:rv019?.8:zazOpposite?.6:0,rv019Stitch:rv019||zazOpposite}
  }
 }
}

// Close only exposed pavement edges with an earth-backed batter. The top
// and longitudinal profile are unchanged. Use the existing turf mesh and
// its UV/colour field; no extra draw call or per-frame CPU work.
// Secondary masks include thousands of edges per city block, often overlapping
// other streets. First checkpoint limits expensive secondary reconstruction to
// measured areas, while the ordinary through-road bed uses the shared rule.
const checkedSecondary={
 90:[[-2769.89,-4130.31,13]],
 182:[[7145.35,14418.51,13]],
 198:[[9266.91,17744.26,13]],
 240:[[16353.10,24652.61,13]],
 252:[[18101.55,27350.65,13]],
 8:[[-17935.54,-14137.91,17],[-17957.49,-14106.4,17],[-17962.99,-14028.20,16],[-17986.59,-14088.0,16]],
 20:[[-16253.82,-12789.52,16]],
 60:[[-7087.04,-10273.72,16]],
 76:[[-4485.26,-7142.69,16],[-4496.19,-7161.45,16],[-4524.54,-7171.09,16],[-4418.09,-7029.68,16],[-4391.49,-6985.64,16]],
 108:[[-118.81,-497.32,16],[-133.40,-513.94,16]],
 122:[[1944.65,1611.99,16]],
 220:[[12772.02,21592.30,16],[12644.02,21496.8,16],[12877.79,21675.75,16],[12763.84,21646.56,16],[12619.75,21479.69,16],[12684.09,21577.54,16],[12987.12,21687.64,16]]
};
// Along a measured strip, split at every terrain triangle boundary
// crossed by its outer edge. A single chord over a dip can hang in air.
function toeCuts(e){
 const reach=e.wallOnly?0:e.runLimit,x=e.a[0]+e.nx*reach,z=e.a[2]+e.nz*reach;
 const dx=e.b[0]-e.a[0],dz=e.b[2]-e.a[2],cuts=[0,1];
 for(const [a,d] of [[x,dx],[z,dz],[x+z,dx+dz]]){
  const hi=Math.max(a,a+d);
  for(let k=Math.floor(Math.min(a,a+d)/4)+1;k*4<hi;k++)cuts.push((k*4-a)/d)
 }
 return cuts.sort((a,b)=>a-b).filter((t,i,v)=>!i||t===1||t-v[i-1]>.000001&&t<.999999)
}
function* sealRoadEdges(world,b,part,edges){
 const earth=earthSampler(world),route=world.route,skirts=b.turf;
 let n=0,steps=0,work=0;
 // Keep the two actual strip-end toes of one convex corner.
 const corner=part.index===240?[]:null;
 const colour=(x,z,p)=>landTone(x,z,world.winter,isTown(p.s)?1-smooth(p.dist,7,23):0);
 for(const e of edges){
  // Most two-metre main-road edges and small OSM edges take a single pass.
  const cuts=e.closed?toeCuts(e):null,chunks=cuts?cuts.length-1:Math.ceil(e.len/5.5);
  for(let j=0;j<chunks;j++){
   if(!(work++%24))yield;
   const A=blend(e.a,e.b,cuts?cuts[j]:j/chunks),B=blend(e.a,e.b,cuts?cuts[j+1]:(j+1)/chunks),x=(A[0]+B[0])*.5,y=(A[1]+B[1])*.5,z=(A[2]+B[2])*.5,p=route.past(x,z);
   // Sector cut edges are not the ends of the road.
   if(Math.min(Math.abs(p.s-part.index*250),Math.abs(p.s-(part.index+1)*250))<1.6&&Math.abs(p.fx*e.nx+p.fz*e.nz)>.65)continue;
   if(!permitted(world,x,z,p)||covered(part,x+e.nx*.15,z+e.nz*.15))continue;
   const gap=y-earth(x,z);
   // Conventional road layers need a few centimetres of thickness. Preserve
   // tiny curbs/texture offsets; no ramp for a nominal mesh separation.
   const approach=!e.main&&e.runLimit===undefined&&
    (part.index===90||part.index===182||part.index===198||part.index===240||part.index===252);
   // A 7 m edge near the 45.83 km junction loses 19 cm at one end,
   // yet its midpoint falls below the usual 13.5 cm cutoff. This one
   // measured half-edge needs its missing batter; no lower global threshold.
   const shortGap=approach&&part.index===182&&Math.abs(x-7139.697)<.08&&Math.abs(z-14414.50)<.08;
   if(gap<(shortGap?.043:e.faceOnly?.003:e.closed?.05:e.main?.095:approach?.135:.21))continue;
   let run=e.closed?e.runLimit:Math.min(approach?clamp(.4+gap*4,.6,2.3):clamp(.24+gap*1.6,.38,2.7),e.runLimit??2.7);
   while(run>.28&&covered(part,x+e.nx*run,z+e.nz*run))run*=.58;
   // Do not write a ramp across a neighbouring driveway/footway.
   const ramp=run>=.28&&!covered(part,x+e.nx*run*.5,z+e.nz*run*.5);
   if(!e.faceOnly&&e.runLimit!==undefined&&!ramp)continue;
   const inset=e.faceOnly?0:.012;
   const lip=e.lipInset||0,L=[A[0]-e.nx*lip,A[1]-inset,A[2]-e.nz*lip],R=[B[0]-e.nx*lip,B[1]-inset,B[2]-e.nz*lip];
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
   // A negative verified extent marks an already-correct physical curb.
   // Close the visible air beneath that edge without introducing a tyre ramp.
   if(!ramp||e.wallOnly)continue;
   const toe=P=>{const x=P[0]+e.nx*run,z=P[2]+e.nz*run;return [x,earth(x,z)-.018,z]};
   const E=toe(L),F=toe(R),base=skirts.pos.length/3,start=skirts.idx.length;
   const dx=R[0]-L[0],dy=R[1]-L[1],dz=R[2]-L[2],ux=F[0]-L[0],uy=F[1]-L[1],uz=F[2]-L[2];
   const norm=[dy*uz-dz*uy,dz*ux-dx*uz,dx*uy-dy*ux],scale=(norm[1]<0?-1:1)/(Math.hypot(...norm)||1);const normal=norm.map(v=>v*scale);
   vertex(L,normal);vertex(R,normal);vertex(F,normal);vertex(E,normal);
   if(e.rv019Stitch&&(!j||j===chunks-1)){
    // Use identical Float32 feather endpoints on both exposed ends.
    // Retessellate each original soil triangle without changing its plane.
    const fan=(P,Q,a,b,enabled)=>{const edge=[a];if(enabled)for(let i=1;i<8;i++){edge.push(skirts.pos.length/3);vertex(blend(P,Q,i/8),normal)}edge.push(b);return edge};
    const end=fan(R,F,base+1,base+2,j===chunks-1),startEdge=fan(L,E,base,base+3,!j);
    for(let i=0;i+1<end.length;i++)if(front<0)skirts.idx.push(base,end[i],end[i+1]);else skirts.idx.push(base,end[i+1],end[i]);
    for(let i=0;i+1<startEdge.length;i++)if(front<0)skirts.idx.push(startEdge[i],base+2,startEdge[i+1]);else skirts.idx.push(startEdge[i],startEdge[i+1],base+2)
   }else if(e.startStitch&&!j){
    // Share the feather's exact Float32 cross-edge at this measured start.
    // The old two-point edge and independently rounded subdivisions opened
    // a sub-millimetre hole. Retessellate only the adjacent soil triangle.
    const edge=[base];
    for(let i=1;i<8;i++){edge.push(skirts.pos.length/3);vertex(blend(L,E,i/8),normal)}
    edge.push(base+3);
    if(front<0){
     skirts.idx.push(base,base+1,base+2);
     for(let i=0;i<8;i++)skirts.idx.push(edge[i],base+2,edge[i+1])
    }else{
     for(let i=0;i<8;i++)skirts.idx.push(edge[i],edge[i+1],base+2);
     skirts.idx.push(base,base+2,base+1)
    }
   }else if(front<0)skirts.idx.push(base,base+1,base+2,base,base+2,base+3);
   else skirts.idx.push(base,base+3,base+2,base,base+2,base+1);
   // soilTop registers a two-triangle quad; the local stitched fan
   // has more faces. Register its full range as the same FILL type.
   if(e.startStitch&&!j||e.rv019Stitch&&(!j||j===chunks-1))part.triangles(skirts,.5,start,skirts.idx.length);
   else part.soilTop(skirts,start);
   steps++
   if(corner&&!e.main&&e.runLimit===undefined){
    for(const [top,end] of [[L,E],[R,F]])if(Math.abs(top[0]-16353.324)<.026&&Math.abs(top[2]-24651.773)<.026)corner.push([top,end])
   }
   if(e.closed){
    // Close only the two exposed ends. The adjoining halves share their
    // exact toe. These vertical faces add no wheel floor or solid wall.
    const cap=(top,foot,toe,sign)=>{
     const n=[sign*(e.b[0]-e.a[0])/e.len,0,sign*(e.b[2]-e.a[2])/e.len],j=skirts.pos.length/3;
     vertex(top,n,true);vertex(foot,n,true);vertex(toe,n,true);
     if(sign*front<0)skirts.idx.push(j,j+1,j+2);else skirts.idx.push(j,j+2,j+1)
    };
    // Feather only explicitly measured strip ends into existing dry
    // soil. The adjacent pavement remains above the fill; do not broaden it.
    const blendEnd=(top,toe,sign)=>{
     const tx=sign*(e.b[0]-e.a[0])/e.len,tz=sign*(e.b[2]-e.a[2])/e.len,reach=sign>0&&e.endReach?e.endReach:sign<0&&e.startReach?e.startReach:1.38;
     const floor=(x,z)=>{
      const seen=new Set(),cells=[part.map.get(Math.floor(x/12)*1e5+Math.floor(z/12)),...(world.contacts.cells.get(Math.floor(x/12)*1e5+Math.floor(z/12))||[])];let y=Infinity;
      for(const cell of cells)if(cell&&!seen.has(cell)){seen.add(cell);for(const q of cell.faces){
       if(q.type<1||x<q.lo||x>q.hi||z<q.near||z>q.far)continue;
       const dx=x-q.x,dz=z-q.z,u=dx*q.a+dz*q.b,v=dx*q.c+dz*q.d;
       if(u>=-.00002&&v>=-.00002&&u+v<=1.00002)y=Math.min(y,q.y+u*q.y1+v*q.y2)
      }}return y
     };
     const cross=[-.26,-.13,0,.125,.25,.375,.5,.625,.75,.875,1];
     const row=f=>cross.map(u=>{
      const P=blend(top,toe,u),x=P[0]+tx*reach*f,z=P[2]+tz*reach*f,base=earth(x,z)-.018;
      const B=blend(top,toe,Math.max(0,u)),rise=B[1]-(earth(B[0],B[2])-.018);
      let y=base+(1-f)*Math.max(0,rise)*(u<0?clamp((u+.26)/.26,0,1):1);
      if(f===0&&u>=0)y=P[1];else y=Math.min(y,floor(x,z)-.025);
      return [x,y,z]
     });
     let q=row(0);
     for(let v=1;v<=8;v++){
      const p=row(v/8);
      for(let u=0;u+1<cross.length;u++){
       const A=q[u],B=q[u+1],C=p[u+1],D=p[u],U=B.map((x,k)=>x-A[k]),V=C.map((x,k)=>x-A[k]),n=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]],scale=(n[1]<0?-1:1)/(Math.hypot(...n)||1),N=n.map(x=>x*scale),first=skirts.idx.length,j=skirts.pos.length/3;
       for(const P of [A,B,C,D])vertex(P,N);
       if(n[1]<0)skirts.idx.push(j,j+3,j+2,j,j+2,j+1);else skirts.idx.push(j,j+1,j+2,j,j+2,j+3);
       part.soilTop(skirts,first)
      }q=p
     }
    };
    if(!j){cap(L,D,E,-1);if(e.taperStart)blendEnd(L,E,-1)}
    if(j===chunks-1){cap(R,C,F,1);if(e.taperEnd)blendEnd(R,F,1)}
   }
  }
 }
 // Neighbouring road-edge normals diverge here. Their two tapered strips
 // shared the same high vertex but left a wedge back down to the DEM.
 // Join the *actual* emitted tops and toes; never extend a road surface.
 if(corner&&corner.length===2){
  const [[top,a],[top2,d]]=corner,area=(a[0]-top[0])*(d[2]-top[2])-(a[2]-top[2])*(d[0]-top[0]);
  if(Math.abs(top[1]-top2[1])<.001&&Math.abs(area)>.02&&Math.abs(area)<1.8){
   const b0=area>0?d:a,b1=area>0?a:d,x=(top[0]+a[0]+d[0])/3,z=(top[2]+a[2]+d[2])/3;
   if(!covered(part,x,z)){
    const start=skirts.idx.length,j=skirts.pos.length/3,dx=b0[0]-top[0],dy=b0[1]-top[1],dz=b0[2]-top[2],ux=b1[0]-top[0],uy=b1[1]-top[1],uz=b1[2]-top[2],normal=[dy*uz-dz*uy,dz*ux-dx*uz,dx*uy-dy*ux],l=Math.hypot(...normal),N=normal.map(v=>v/l),C=colour(x,z,route.past(x,z));
    for(const p of [top,b0,b1])skirts.vertex(p.map(Math.fround),N,C,p[0]/9,p[2]/9);
    skirts.idx.push(j,j+1,j+2);part.soilTop(skirts,start);steps++
   }
  }
 }
 return {sealed:n,ramps:steps}
}
export function* roadGroundSteps(world,b,part,primary=roadLimits(b),secondary=primary){
 if(!b.turf||!part||part.index>257)return;
 const edges=yield* collectRoadEdges(b,primary,secondary,checkedSecondary[part.index]||[]);
 return yield* sealRoadEdges(world,b,part,edges)
}
// Only a short precomputed list; no full edge walk and no yielding once
// the shared contact sector has been committed.
export function addVerifiedRoadGround(world,b,part){
 if(!b.turf||!part||(!roadBatterEdges[part.index]&&!joinedEdges[part.index]&&!vergeFaces[part.index]))return;
 const g=sealRoadEdges(world,b,part,verifiedRoadEdges(world,part));let t=g.next();while(!t.done)t=g.next();return t.value
}
export function addRoadGround(...args){const g=roadGroundSteps(...args);let t=g.next();while(!t.done)t=g.next();return t.value}

// Sector 42. The downloaded walk and kerb cross both return lanes where
// the through road splits. Subtract the actual main-road quads only from
// the incoming map batches, before either render or contact geometry is built.
export function trimTractWalk(b,main,start){
 const road=b.road,quads=[];
 for(let k=0;k<main[0];k+=6){
  const poly=[0,1,2,5].map(j=>{const i=road.idx[k+j]*3;return [road.pos[i],road.pos[i+2]]});
  const X=poly.map(p=>p[0]),Z=poly.map(p=>p[1]),lo=Math.min(...X),hi=Math.max(...X);
  if(hi<-11239||lo>-11136||Math.hypot(X[0]-X[1],Z[0]-Z[1])<6)continue;
  quads.push({lo,hi,z0:Math.min(...Z),z1:Math.max(...Z),poly})
 }
 const minus=(points,quad,out)=>{
  const clipped=[];let remain=points;
  for(let j=0;j<4;j++){
   const [x,z]=quad[j],[u,v]=quad[(j+1)%4],side=p=>(p[0]-x)*(v-z)-(p[2]-z)*(u-x);
   const inner=[],outer=[];
   for(let i=0;i<remain.length;i++){
    const a=remain[i],c=remain[(i+1)%remain.length],da=side(a),dc=side(c);
    (da>=0?inner:outer).push(a);
    if((da>=0)!==(dc>=0)){
     const t=da/(da-dc),p=a.map((val,k)=>val+t*(c[k]-val));inner.push(p);outer.push(p)
    }
   }
   if(inner.length<3){out.push(points);return}
   if(outer.length>=3)clipped.push(outer);
   remain=inner
  }
  out.push(...clipped)
 };
 for(const [mesh,first] of [[b.sidewalk,start[0]],[b.solid,start[1]]]){
  const {idx,pos,nor,uv,color}=mesh,old=idx.splice(first);
  const read=i=>[...pos.slice(3*i,3*i+3),...nor.slice(3*i,3*i+3),...uv.slice(2*i,2*i+2),...color.slice(3*i,3*i+3)];
  for(let k=0;k<old.length;k+=3){
   const ids=old.slice(k,k+3),X=ids.map(i=>pos[i*3]),Z=ids.map(i=>pos[i*3+2]);
   const lo=Math.min(...X),hi=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z);
   if(hi<-11240||lo>-11134||z0>-11523||z1<-11562){idx.push(...ids);continue}
   const tri=ids.map(read);let parts=[tri];
   for(const q of quads){
    if(q.hi<lo||q.lo>hi||q.z1<z0||q.z0>z1)continue;
    const out=[];for(const p of parts)minus(p,q.poly,out);parts=out;
    if(!parts.length)break
   }
   if(parts.length===1&&parts[0]===tri){idx.push(...ids);continue}
   const added=new Map();
   function vertex(v){
    if(added.has(v))return added.get(v);
    const n=pos.length/3;added.set(v,n);
    pos.push(...v.slice(0,3));nor.push(...v.slice(3,6));uv.push(...v.slice(6,8));color.push(...v.slice(8));
    return n
   }
   // Coplanar cut points may coincide at Float32 render precision.
   for(const p of parts)for(let j=2;j<p.length;j++){
    const A=p[0],B=p[j-1],C=p[j];
    const delta=(v,k)=>Math.fround(v[k])-Math.fround(A[k]);
    const x=delta(B,0),y=delta(B,1),z=delta(B,2),u=delta(C,0),v=delta(C,1),t=delta(C,2);
    if(Math.hypot(y*t-z*v,z*u-x*t,x*v-y*u)>1e-7)idx.push(vertex(A),vertex(B),vertex(C))
   }
  }
 }
}
