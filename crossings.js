import * as T from 'three';
import {trimRingEntryWalk} from './city-junction-clearance.js';
import {isRetained} from './landmarks-shore-level.js';
import {axis,at,raise,Batch} from './mesh.js';
import {entries} from './geo/entries.js';
import {width,clamp,smooth,mix,isTown} from './route.js';
import {otherRoad} from './tract-world.js';

const nearby=Array.from({length:287},(_,i)=>entries.filter(e=>e[0]>=250*i-65&&e[0]<(i+1)*250+65));
export const openings=i=>nearby[i]||[];
export function exitNear(s,side,offset=0,padding=2.2){
 // One continuous paved opening between the two OSM directions.
 if(side>0&&(s>=5064&&s<=5088||s>=5126&&s<=5196))return true;
 if(side<0&&(s>=910&&s<972||s>=1236&&s<1326))return true;
 const list=nearby[clamp(Math.floor(s/250),0,286)];
 return list.some(([k,sign,half,t])=>side===sign&&Math.abs(s-k-clamp(t/Math.sqrt(1-t*t),-2.2,2.2)*offset)<half+padding);
}

const loaded=new Map(),streetWindow=6;
export async function streetFile(i){
 if(!loaded.has(i)){
  if(globalThis.document?.documentElement?.hasAttribute?.('data-mobile')&&loaded.size>=streetWindow)loaded.delete(loaded.keys().next().value);
  const src=new URL('geo/streets/'+String(i).padStart(3,'0')+'.bin',import.meta.url);
  if(i===15||i===16)src.search='?v=r75-ring';
  const task=fetch(src).then(res=>{if(!res.ok)throw Error('Не загружены улицы '+i);return res.arrayBuffer()});
  loaded.set(i,task);task.catch(()=>{if(loaded.get(i)===task)loaded.delete(i)})
 }
 return loaded.get(i)
}

const up=[0,1,0];
export function pavingLevel(world,x,z,p){
 p=p||world.route.past(x,z);
 const city=isTown(p.s),lo=city?20:10;
 // The port road now has a graded, driveable surface of its own.
 if(p.s>71694&&p.d> -16&&p.d<10)return world.ground(x,z,p)-.34;
 // Fade into the same sampled terrain as the grass mesh, out of sight of the kerb.
 if(p.s>64500&&p.d>5.3)return mix(p.y+.015,world.ground(x,z,p)+.125,smooth(p.d,5.3,8.5));
 const t=smooth(p.dist,lo,lo+(city?16:9));
 const level=t===0?p.y+.015:mix(p.y+.015,world.ground(x,z,p)+.132,t);
 // Bring the OSM road and the return strip to the same grade where
 // the northern arc meets the through lanes at either end.
 if(p.d<0&&(p.s>7410&&p.s<7490||p.s>7850&&p.s<7954)){
  const fade=smooth(p.s,7410,7430)*(1-smooth(p.s,7470,7490))+
   smooth(p.s,7850,7870)*(1-smooth(p.s,7934,7954));
  return mix(level,p.y-.003,fade*(1-smooth(width(p.s).l-p.d,.54,3.79)))
 }
 // Some OSM branches share a polygon with the returning carriageway.
 // Keep that old mask under its own deck, including on the steeper
 // slopes where using the outbound height would bury the other road.
 if(p.s>=10745&&p.s<22504&&p.d<0){
  const q=otherRoad(world.route,x,z);
  if(q&&q.off<10){
   const y=q.s>10952&&q.s<11176?Math.min(level,q.y-.06):q.y-.06;
   return mix(y,level,smooth(q.off,2.4,10))
  }
 }
 return level
}

// The street masks end at the old ribbon. Finish only the mouths on the
// tract, on the current kerb normal. The same triangles provide the tyre
// surface and the asphalt. No new shoulder or median openings are made.
function tractMouths(world,b,cx,cz,station){
 const route=world.route,block=Math.floor(station/500);
 if(block<21||block>128)return;
 const surface=b.road,color=world.winter?0xeef1f4:0xc4c5c6;
 for(const [s,side,half,t,grade] of entries){
  if(s<10745||s>=64500||Math.floor(s/500)!==block||side<0&&s<22504)continue;
  if(side<0&&(Math.abs(s-54063)<55||Math.abs(s-63675)<32))continue;
  // The mapped crossing of the road edge is 22 cm outside the lane.
  const tangent=clamp(t/Math.sqrt(1-t*t),-3.5,3.5);
  const radius=!grade?1.45:s<22504?6.55:2.08;
  let prev;
  for(const u of [-.08,.24,.68,1.25,1.98,2.92,4.12,5.4,6.55]){
   const v=clamp(u,0,radius);
   const flare=radius-Math.sqrt(v*(2*radius-v));
   const center=s+(u-.22)*tangent;
   const k=surface.pos.length/3,steps=Math.max(2,Math.ceil(half/1.7));
   for(let j=0;j<=steps;j++){
    const along=center+(half+flare)*(2*j/steps-1),w=width(along);
    const p=route.at(along,(side<0?w.l:w.r)+side*u);
    // Keep the patch below the existing OSM asphalt (+15 mm) and
    // follow the grade as the service road leaves the main deck.
    const y=pavingLevel(world,p.x,p.z)+.007*smooth(u,0,1)-.012;
    surface.vertex([p.x,y,p.z],up,color,(p.x-cx)/6.4,(p.z-cz)/6.4);
    if(prev===undefined||!j)continue;
    const a=prev+j-1,c=k+j-1;
    if(side>0)surface.idx.push(a,c,c+1,a,c+1,a+1);
    else surface.idx.push(a,a+1,c+1,a,c+1,c)
   }
   prev=k;
   if(u>=radius)break
  }
 }
}

// Visual street rail: one fixed batch per street cell, no tyre surface or
// shadow caster. Join the quantized strips before offsetting the two rails.
function tramHeads(world,b,paths,winter){
 if(!paths.length)return;
 const joins=new Map(),sampleCells=new Map(),head=b.tramHead||b.metal;
 const key=(x,z)=>Math.floor(x/12)*65536+Math.floor(z/12);
 const crossKey=p=>p[0]+':'+p[2];
 // Cell 004, both Babr approaches. Rejoin only the two known chains
 // before rounding, so a binary strip boundary cannot leave a sharp elbow.
 if(paths.length>34&&Math.abs(paths[34][0][0]+17970.39)<.02&&
    Math.abs(paths[34][0][2]+14055.31)<.02){
  paths=paths.slice();
  for(const ids of [[32,33,34,13],[14,15,16,17]]){
   const src=ids.map(i=>paths[i]);
   if(!src.every((l,i)=>!i||crossKey(l[0])===crossKey(src[i-1].at(-1))))continue;
   const pts=src.flatMap((l,i)=>i?l.slice(1):l),out=[],cuts=[];
   for(let i=0;i<pts.length;i++){
    const p=pts[i],a=pts[i-1],c=pts[i+1];
    const bend=p[0]>-18008&&p[0]<-17936&&p[2]>-14091;
    // Quadratic from midpoint to midpoint, with the survey knot as
    // control. Retain the original grade until the deck pass below.
    const round=bend&&a&&c;
    const radius=round?2:0;
    for(let j=-radius;j<=radius;j++){
     if(!j)cuts.push(out.length);
     if(!round){out.push(p);continue}
     const t=.5+j/5;
     out.push(p.map((v,k)=>k===1?v+Math.abs(j)/5*((j<0?a:c)[k]-v):
      v+.5*((a[k]-v)*(1-t)**2+(c[k]-v)*t*t)))
    }
   }
   let start=0;
   ids.forEach((id,i)=>{
    const end=start+src[i].length-1;
    paths[id]=out.slice(cuts[start],cuts[end]+1);start=end
   })
  }
 }
 for(const line of paths)for(let i=1;i<line.length;i++){
  const a=line[i-1],c=line[i],dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz);
  // Only segment ends need information across consecutive binary strips.
  if(len<.035)continue;
  for(const [p,sign,outer] of [[a,1,i===1],[c,-1,i===line.length-1]])if(outer){
   const id=crossKey(p);if(!joins.has(id))joins.set(id,[]);
   joins.get(id).push([dx*sign/len,dz*sign/len]);
  }
 }
 const strips=[];
 for(const raw of paths){
  const line=raw.filter((p,i)=>!i||Math.hypot(p[0]-raw[i-1][0],p[2]-raw[i-1][2])>.035);
  if(line.length<2)continue;
  const dirs=line.slice(1).map((p,i)=>{const a=line[i],x=p[0]-a[0],z=p[2]-a[2],l=Math.hypot(x,z);return [x/l,z/l]});
  const ends=(p,v,sign)=>{
   let best=.70,other=v;
   for(const [x,z] of joins.get(crossKey(p))||[]){
    const dot=sign*(v[0]*x+v[1]*z);
    if(dot>best){best=dot;other=[sign*x,sign*z]}
   }
   return other
  };
  const tracks=[[],[]];strips.push(...tracks);
  line.forEach((p,i)=>{
   const a=i?dirs[i-1]:ends(p,dirs[0],-1),c=i<dirs.length?dirs[i]:ends(p,dirs.at(-1),1);
   const dot=a[0]*c[0]+a[1]*c[1],div=Math.max(1.38,1+dot);
   const nx=-(a[1]+c[1])/div,nz=(a[0]+c[0])/div,l=Math.hypot(nx,nz)||1;
   for(let j=0;j<2;j++){
    const d=j?.762:-.762,x=p[0]+nx*d,z=p[2]+nz*d;
    const h={x,z,nx,nz,ux:nx/l,uz:nz/l,base:p[1],deck:-Infinity};
    tracks[j].push(h);
    const k=key(x,z);if(!sampleCells.has(k))sampleCells.set(k,[]);sampleCells.get(k).push(h)
   }
  })
 }
 // Match the triangles that were actually emitted, not just the centreline
 // grade: the OSM road and route ribbon can overlap at different heights.
 function onDeck(pos,idx){
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,c=idx[i+1]*3,d=idx[i+2]*3,ax=pos[a],az=pos[a+2];
  const bx=pos[c]-ax,bz=pos[c+2]-az,dx=pos[d]-ax,dz=pos[d+2]-az,den=bx*dz-bz*dx;
  if(Math.abs(den)<1e-8)continue;
  const x0=Math.floor((ax+Math.min(0,bx,dx))/12),x1=Math.floor((ax+Math.max(0,bx,dx))/12);
  const z0=Math.floor((az+Math.min(0,bz,dz))/12),z1=Math.floor((az+Math.max(0,bz,dz))/12);
  for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){
   const list=sampleCells.get(ix*65536+iz);if(!list)continue;
   for(const h of list){
    const x=h.x-ax,z=h.z-az,u=(x*dz-z*dx)/den,v=(z*bx-x*bz)/den;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)h.deck=Math.max(h.deck,pos[a+1]+(pos[c+1]-pos[a+1])*u+(pos[d+1]-pos[a+1])*v)
   }
  }
 }
 }
 onDeck(b.road.pos,b.road.idx);
 // Street files span two independently streamed ribbon cells. At Lenina
 // the other half may not be in b.road yet. Evaluate its original 2 m
 // ribbon triangles for height only; never render them or register contacts.
 let lo=Infinity,hi=-Infinity;
 for(const line of paths)for(const p of [line[0],line.at(-1)]){
  const s=world.route.past(p[0],p[2]).s;lo=Math.min(lo,s);hi=Math.max(hi,s)
 }
 if(lo>1200&&hi<3000){
  const pp=[],ii=[];
  for(let s=Math.floor((lo-12)/2)*2,end=Math.ceil((hi+12)/2)*2;s<=end;s+=2){
   const a=world.route.at(s),w=width(s),k=pp.length/3;
   for(const off of [w.l,w.edge])pp.push(a.x+a.rx*off,a.y,a.z+a.rz*off);
   if(k)ii.push(k-2,k-1,k+1,k-2,k+1,k)
  }
  onDeck(pp,ii)
 }

 // 72 mm worn crown, narrow bevels on both edges, shallow recessed flangeway.
 // A moderate polished finish retains diffuse contrast in shade and winter.
 const offsets=[-.046,-.036,.036,.046],lift=[.008,.026,.026,.008],normalX=[-.88,-.14,.14,.88];
 const colours=[0x69717a,0xd4dce1,0xd4dce1,0x69717a],groove=winter?0x4d565d:0x3f454a;
 for(let j=0;j<strips.length;j++){
  const line=strips[j],inside=j%2?-1:1;
  for(let i=0;i<line.length;i++){
   const h=line[i],y=Number.isFinite(h.deck)?h.deck:h.base;
   const k=head.pos.length/3,m=b.paint.pos.length/3;
   for(let q=0;q<4;q++){
    const u=normalX[q],off=offsets[q];
    head.vertex([h.x+h.nx*off,y+lift[q],h.z+h.nz*off],[u*h.ux,Math.sqrt(1-u*u),u*h.uz],colours[q],q/3,i)
   }
   for(const off of [-.055+Math.min(0,inside*.030),.055+Math.max(0,inside*.030)])
    b.paint.vertex([h.x+h.nx*off,y+.005,h.z+h.nz*off],up,groove,0,i);
   if(i){for(let q=0;q<3;q++)head.idx.push(k-4+q,k-3+q,k+q+1,k-4+q,k+q+1,k+q);
    b.paint.idx.push(m-2,m-1,m+1,m-2,m+1,m)}
  }
 }
}


// A dropped sector may be rebuilt while its immutable street file is still
// warm. Reuse only the static grades, scoped to this scenery and exact file.
// Tokens avoid retaining evicted file buffers. Never retain meshes or batches.
const streetKeys=new WeakMap(),streetGrades=new WeakMap();

// Geometry derived from OSM. Each downloaded block carries unique quantized
// vertices for the paved areas and short polylines for rail tracks and curbs.
// OSM 80362799 to 25585811. Approximate outside flare at the two
// moving viewpoints. Keep the guidance lanes and return island fixed.
export function exitFlare(s,edge){
 if(s<=7886||s>=7934)return 0;
 const lip=2.55+.72*smooth(s,7886,7894)+2.64*smooth(s,7894,7921)-.11*smooth(s,7921,7934);
 return Math.max(0,lip-edge)
}
// At the institute, the original walking surface is a fan of long
// triangles. Split only the triangles cut by the parallel parking bay.
// Surviving pieces retain the source slope, winding and paving UVs.
function instituteWalk(r,surface,p,q,t,cx,cz,color,scale){
 if(Math.max(p[0],q[0],t[0])<-18442||Math.min(p[0],q[0],t[0])>-18431||
    Math.max(p[2],q[2],t[2])<-15485||Math.min(p[2],q[2],t[2])>-15458)return false;
 let inside=[p,q,t].map(pt=>{
  const {s,d}=r.past(pt[0],pt[2]);
  return {pt,s,d}
 });
 if(!inside.some(v=>v.d>6.49&&v.d<9.21)||
    !inside.some(v=>v.s>926)||!inside.some(v=>v.s<950))return false;
 const emit=poly=>{
  if(poly.length<3)return;
  const first=surface.pos.length/3;
  for(const {pt} of poly)surface.vertex(pt,up,color,(pt[0]-cx)/scale,(pt[2]-cz)/scale);
  const a=poly[0].pt;
  for(let i=1;i<poly.length-1;i++){
   const b=poly[i].pt,c=poly[i+1].pt;
   const cross=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
   if(cross<-.000001)surface.idx.push(first,first+i,first+i+1);
   if(cross>.000001)surface.idx.push(first,first+i+1,first+i)
  }
 };
 for(const value of [v=>v.s-926,v=>950-v.s,v=>9.204-v.d]){
  if(!inside.length)break;
  const outer=[],rest=[];
  let a=inside.at(-1),d=value(a);
  for(const z of inside){
   const f=value(z);
   if((d<0)!==(f<0)){
    const k=d/(d-f),point={pt:a.pt.map((v,i)=>v+(z.pt[i]-v)*k),s:mix(a.s,z.s,k),d:mix(a.d,z.d,k)};
    outer.push(point);rest.push(point)
   }
   (f<0?outer:rest).push(z);
   a=z;d=f
  }
  emit(outer);
  inside=rest
 }
 return true
}

// RV019's dated OSM way 291346598 is ground/gravel, not asphalt.
// The packed tile contains several unrelated roads. Only the exact
// 132-face interior of this 142-face connected component is eligible.
// Ten triangles at the existing paved mouth/transition remain road.
const rv019GroundFaces=new Set([111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,155,156,157,158,159,160,161,162,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,331,332,333,334,335,336,337,338,339,341,342,343,344,345,346,347,348,349,350,351,352,353,354,355,357,358,359,360,361,362,363,364,465,466,467,468,469,470,471,472,473,474,475,476,477,478,479,480,481,482,483,484,485,486,487,488,489,491,492,493,494,495,496,497,498]);
// Move only render indices, after every road-ground and contact pass.
// Keep the original ROAD triangle registration and physical grade.
export function finishRv019Ground(b,winter){
 const marks=b.rv019Ground;
 if(!marks||marks.length!==132)return;
 const r=b.road,g=b.gravel;
 if(!g||marks.some(([k,a,c,d])=>r.idx[k]!==a||r.idx[k+1]!==c||r.idx[k+2]!==d))return;
 const remap=new Map(),skip=new Set(marks.map(q=>q[0])),keep=[];
 const id=v=>{
  if(remap.has(v))return remap.get(v);
  const p=r.pos.slice(v*3,v*3+3),n=r.nor.slice(v*3,v*3+3),k=g.pos.length/3;
  g.vertex(p,n,winter?0xcbd1d2:0xb6ab99,(p[0]-17402.162109375)/4.2,(p[2]-26027.5625)/4.2);
  remap.set(v,k);return k
 };
 for(let k=0;k<r.idx.length;k+=3){
  if(skip.has(k))g.idx.push(id(r.idx[k]),id(r.idx[k+1]),id(r.idx[k+2]));
  else keep.push(r.idx[k],r.idx[k+1],r.idx[k+2])
 }
 r.idx=keep
}
// Baikalskaya, before Barguzin: direct #241–244 Yandex 2026 shows a grass
// separator and red frontage-side fence. Keep the two existing roads and
// all mouths. Only the middle of the confirmed parallel grass strip is bound.
// This local polygon stays at least 0.23m beyond the 6.90m main edge and
// 0.09m inside the mapped 4.10m service road's inner edge (not a survey).
const barguzinVergePoly=[[-16423.185364664194,-13039.924866135514],[-16425.034684111375,-13039.275545273169],[-16406.12271941275,-12986.49476310219],[-16404.08315111485,-12987.235749713536]];
// The exact raw piece has 18 triangles crossing this polygon. Split all
// four clipping lines on their convex pieces, then also insert their shared
// edge nodes into immediate neighbours. No T-junction can open after the
// Float32 render conversion (including the four polygon corners).
const barguzinVergeFaces=new Set([270,271,272,278,406,407,473,516,545,569,589,607,621,635,636,1819,2398,2436]);
function barguzinVergePlan(verts,data,offset,cx,cz){
 const sides=barguzinVergePoly.map(([x,z],i)=>{const a=barguzinVergePoly[(i+1)%4];return v=>(a[1]-z)*(v[0]-x)-(a[0]-x)*(v[2]-z)});
 const area=v=>{let a=0,base=v[0];for(let j=1;j+1<v.length;j++)a+=(v[j][0]-base[0])*(v[j+1][2]-base[2])-(v[j][2]-base[2])*(v[j+1][0]-base[0]);return a*.5};
 const index=k=>[0,2,4].map(u=>data.getUint16(offset+6*k+u,true));
 let stamp=2166136261;
 for(const k of barguzinVergeFaces){const ids=index(k);
  for(const x of [k,...ids,...ids.flatMap(i=>[Math.round((verts[i][0]-cx)*40),Math.round((verts[i][2]-cz)*40)])])stamp=Math.imul(stamp^x,16777619)>>>0
 }
 if(stamp!==3916732616)return null;
 const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a,points=new Map(),parts=new Map();
 const edgeParam=(a,b,p)=>{const dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz;return [(dx*(p[0]-a[0])+dz*(p[2]-a[2]))/l,Math.abs(dx*(p[2]-a[2])-dz*(p[0]-a[0]))/Math.sqrt(l)]};
 for(const k of barguzinVergeFaces){
  const ids=index(k),src=ids.map(i=>verts[i]);let pieces=[{poly:src,grass:true}];
  for(const val of sides){const next=[];for(const {poly,grass} of pieces){const keep=[],out=[];let a=poly.at(-1),d=val(a);
   for(const z of poly){const f=val(z);if((d>=0)!==(f>=0)){
    const u=d/(d-f),v=a.map((x,j)=>mix(x,z[j],u));keep.push(v);out.push(v)
   }(f>=0?keep:out).push(z);a=z;d=f}
   for(const [v,g] of [[keep,grass],[out,false]])if(v.length>=3&&Math.abs(area(v))>1e-8)next.push({poly:v,grass:g})
  }pieces=next}
  if(!pieces.some(q=>q.grass))return null;
  // Shared raw edge subdivision is canonical, not dependent on triangle order.
  for(let j=0;j<3;j++){
   const a=src[j],q=src[(j+1)%3],id=edgeKey(ids[j],ids[(j+1)%3]);let row=points.get(id);
   for(const {poly} of pieces)for(const v of poly){const [t,e]=edgeParam(a,q,v);if(e>1e-6||t<1e-6||t>1-1e-6)continue;
    if(!row)points.set(id,row=[]);
    if(!row.some(x=>Math.hypot(x[0]-v[0],x[2]-v[2])<1e-6))row.push(v)
   }
  }parts.set(k,pieces)
 }
 // Inject the same exact point on both sides of each original shared edge.
 const nodes=(poly,src,ids)=>{
  const out=[];for(let j=0;j<poly.length;j++){
   const a=poly[j],q=poly[(j+1)%poly.length];out.push(a);const list=[];
   if(Math.hypot(q[0]-a[0],q[2]-a[2])<1e-8)continue;
   for(let h=0;h<3;h++){
    const row=points.get(edgeKey(ids[h],ids[(h+1)%3]));if(!row)continue;
    const A=src[h],B=src[(h+1)%3];if(edgeParam(A,B,a)[1]>1e-6||edgeParam(A,B,q)[1]>1e-6)continue;
    for(const v of row){const [t,e]=edgeParam(a,q,v);if(e<1e-6&&t>1e-6&&t<1-1e-6)list.push([t,v])}
   }
   list.sort((a,b)=>a[0]-b[0]);for(const [,v] of list)if(Math.hypot(v[0]-out.at(-1)[0],v[2]-out.at(-1)[2])>1e-6)out.push(v)
  }return out
 };
 return (k,ids)=>{
  const src=ids.map(i=>verts[i]),split=parts.get(k);
  if(split)return split.map(v=>({...v,poly:nodes(v.poly,src,ids)}));
  if(!ids.some((a,i)=>points.has(edgeKey(a,ids[(i+1)%3]))))return null;
  return [{poly:nodes(src,src,ids),grass:false}]
 }
}
function barguzinVerge(b,world,pieces,cx,cz,color,scale){
 const emit=(batch,poly,c,uv)=>{
  // A fan from an interior hub preserves collinear shared boundary nodes.
  const first=batch.pos.length/3,mid=poly.reduce((q,v)=>q.map((x,j)=>x+v[j]/poly.length),[0,0,0]);
  batch.vertex(mid,up,c,...uv(mid));
  for(const pt of poly)batch.vertex(pt,up,c,...uv(pt));
  for(let j=0;j<poly.length;j++){
   const a=poly[j],q=poly[(j+1)%poly.length],sign=(a[0]-mid[0])*(q[2]-mid[2])-(a[2]-mid[2])*(q[0]-mid[0]);
   if(sign< -1e-8)batch.idx.push(first,first+1+j,first+1+(j+1)%poly.length);
   else if(sign>1e-8)batch.idx.push(first,first+1+(j+1)%poly.length,first+1+j)
  }
 };
 let hit=false;
 for(const {poly,grass} of pieces){
  if(!grass)emit(b.road,poly,color,pt=>[(pt[0]-cx)/scale,(pt[2]-cz)/scale]);
  else{const soil=world.winter?b.snow:b.turf,start=soil.idx.length;
   emit(soil,poly,world.winter?0xe1e6e5:0x9ca66f,pt=>[(pt[0]-cx)/5.5,(pt[2]-cz)/5.5]);
   b.solid.contact?.triangles(soil,.5,start,soil.idx.length);hit=true
  }
 }
 return hit
}
function barguzinVergeFence(world,b){
 const M=b.metal,r=world.route,c=0x8c4239;
 const edge=f=>{const A=barguzinVergePoly[1],B=barguzinVergePoly[2],x=mix(A[0],B[0],f)+.076,z=mix(A[1],B[1],f)-.027;return [x,pavingLevel(world,x,z),z]};
 // Restricted confirmed core. Two low horizontal tubes, thin vertical
 // bars and paired posts, no ornamental arches or claimed exact spacing.
 const n=28;
 for(let j=0;j<n;j++){
  const a=edge(j/n),q=edge((j+1)/n),h=.67,lower=.285;
  M.contact?.edge(a,q,.028,h+.025,'barguzin-verge-fence');
  M.rod(raise(a,-.08),raise(a,h+.017),.029,c,5);
  if(j===n-1)M.rod(raise(q,-.08),raise(q,h+.017),.029,c,5);
  for(const y of [lower,h])M.rod(raise(a,y),raise(q,y),.027,c,6);
  for(let k=1;k<6;k++){const v=a.map((x,i)=>mix(x,q[i],k/6));M.rod(raise(v,lower),raise(v,h),.011,c,4)}
 }
}

export function layOut(world,b,bin){
 const data=new DataView(bin);
 let j=0;
 const fl=()=>{j+=4;return data.getFloat32(j-4,true)},int=()=>{j+=2;return data.getUint16(j-2,true)},sgn=()=>{j+=2;return data.getInt16(j-2,true)};
 const cx=fl(),cz=fl(),pieces=int(),lines=int();
 const station=world.route.past(cx,cz).s,shoreCell=station>67400;
 const barguzin=cx===-16430.59375&&cz===-13081.802734375&&pieces===3&&lines===59;
 let vergeFaces=0;
 tractMouths(world,b,cx,cz,station);
 let key=streetKeys.get(bin),grades=streetGrades.get(world);
 if(!key)streetKeys.set(bin,key={});
 if(!grades)streetGrades.set(world,grades=new Map());
 const cached=grades.get(key),levels=cached||[];
 let vertex=0;
 const quay=(x,z)=>{
  const p=world.route.past(x,z);
  return p.d>3.3&&p.d<11&&isRetained(p.s,p.bank)
 };
 let taltsyLip;
 const position=kind=>{
  let x=cx+sgn()/40,z=cz+sgn()/40;
  // Rzhanova: the street tiles were cut to the former 100 m taper.
  // Move the inner walk with the four lanes, fading into the corners.
  if(x>-12745&&x<-12635&&z>-11535&&z<-11490){
   const {s,d}=world.route.past(x,z);
   if(s>9139&&s<9236){
    const w=width(s),old=smooth(s,9139,9239);
    const off=d>0?d-(7.2-3.9*old):(-7.2-4.3*old-w.split)-d;
    if(off>-.28&&off<4.4){
     const edge=d>0?w.r:w.l;
     const sign=d>0?1:-1,span=4.4+sign*(d-edge)-off;
     // Allow for the chord across the curved right kerb. Recess the
     // two tiled asphalt returns under the walk at their acute tips.
     const shift=kind===2?span*Math.max(0,off-.14)/4.26+(d>0&&s>9217&&s<9223?.055:0):span*off/4.4-.14;
     const station=s+(kind===2?0:d>0&&s>9196&&s<9199?-.4:d<0&&s>9208&&s<9212?-.12:0);
     const a=world.route.at(station,edge+sign*shift);
     x=a.x;z=a.z
    }
   }
  }
  // Follow the revised Gorkogo kerb with the existing inner sidewalk
  // vertices only. Leave the outer walk, crossing, rails and fences fixed.
  if(kind===2&&x>-18331&&x<-18324&&z>-14748&&z<-14706){
   const p=world.route.past(x,z),w=width(p.s);
   if(p.s>1676&&p.s<1715&&Math.abs(p.d-w.c-w.fw)<.17){
    const a=world.route.at(p.s,w.r);
    x=a.x;z=a.z
   }
  }
  // Taltsy crossing. Only the two road-facing vertices of the
  // mapped path used to span the new outer lane. Keep its far end.
  if(kind===2&&x>8303&&x<8305&&z>16720&&z<16723){
   const p=world.route.past(x,z);
   if(p.s>48484&&p.s<48486&&Math.abs(p.d-3.63)<.01){
    const q=world.route.at(p.s,width(p.s).edge);
    x=q.x;z=q.z;
    (taltsyLip??=new Set()).add(b.sidewalk.pos.length/3)
   }
  }
  // The opposite road-facing vertices of this same mapped walk span
  // the new photographed pavement. Relocate them to the new kerb only.
  if(kind===2&&x>8308&&x<8310&&z>16715&&z<16718){
   const p=world.route.past(x,z);
   if(p.s>48483.7&&p.s<48485.8&&Math.abs(p.d+3.61)<.045){
    const q=world.route.at(p.s,width(p.s).l);
    x=q.x;z=q.z;
    (taltsyLip??=new Set()).add(b.sidewalk.pos.length/3)
   }
  }
  // Match only the two inner pavement vertices before the zebra.
  // Leave the outer walk, the signal corner and the stop line in place.
  if(kind===2&&x>-16783&&x<-16775&&z>-13946&&z<-13942){
   const p=world.route.past(x,z);
   if(p.s>3782&&p.s<3790&&Math.abs(p.d-width(p.s).r)<.14){
    const s=p.s<3786?3782:3790,a=world.route.at(s,width(s).edge);
    x=a.x;z=a.z
   }
  }
  const y=cached?cached[vertex]:(levels[vertex]=pavingLevel(world,x,z));
  vertex++;
  // Donskaya, s5619.063. The two tile edges diverge just before
  // the curb. Move only the shared walk corner one Float32 step
  // toward the asphalt, keeping the pavement grade and road intact.
  if(kind===2&&Math.fround(x)===-15917.587890625&&Math.fround(z)===-12438.515625)x+=1/1024;
  return [x,y+(kind===2?.103:kind===1?.018:0),z]
 };
 for(let i=0;i<pieces;i++){
  const kind=int(),count=int(),n=int()+65536*int(),verts=[];
  const surface=kind===2?b.sidewalk:b.road;
  const scale=kind===2?3.9:6.4;
  // Mapped sidewalk triangles in this cell used to poke up through the
  // asphalt of the parking bays. Clip only complete triangles inside them.
  const covered=kind===2&&station>749&&station<751?new Uint8Array(count):null;
  // Exact tile header and piece; later validate the selected raw
  // triangle indices and quantized X/Z against the source-backed fit.
  const verge=barguzin&&i===0&&kind===0&&count===2892&&n===10017;
  const rv019=cx===17402.162109375&&cz===26027.5625&&pieces===2&&lines===0&&i===0&&kind===0&&count===498&&n===1653?[]:null;
  let rv019Hash=2166136261;
  const color=(world.winter?[0xeef1f4,0xe9ebed,0xe0e2e5]:[0xc4c5c6,0xb9babb,0xdedcda])[kind];
  const base=surface.pos.length/3;
  for(let k=0;k<count;k++){
   const pt=position(kind);verts.push(pt);
   // Carry the mapped walk with the kerb, fading to its fixed outer edge.
   if(kind===2&&pt[0]>-14000&&pt[0]<-13937&&pt[2]>-11499&&pt[2]<-11478){
    const p=world.route.past(pt[0],pt[2]),edge=width(p.s).edge;
    if(p.d>edge-.1){
     const d=exitFlare(p.s,edge)*clamp(1-Math.max(0,p.d-edge-.21)/4,0,1);
     pt[0]+=d*p.rx;pt[2]+=d*p.rz
    }
   }
   // The concrete path continues behind the grass on the city exit.
   // Retain the mapped outer vertices. Align the first and last inner
   // pairs with the six-metre tapers in streets.js.
   if(kind===2&&pt[0]>-11866&&pt[0]<-11539&&pt[2]>-11518&&pt[2]<-11508){
    const {s,d}=world.route.past(pt[0],pt[2]);
    if(s>10017&&s<10342&&d>3&&d<6){
     const inner=d<4;
     let u=s;
     if(inner&&s<10026)u=s<10019?10020:10026;
     if(inner&&s>10333)u=s>10340?10340:10334;
     const f=Math.min(1,(u-10020)/6,(10340-u)/6);
     const p=world.route.at(u,inner?3.345+2.695*f:d+1.37*f);
     pt[0]=p.x;pt[1]=p.y+.118;pt[2]=p.z
    }
   }
   // Open westbound merge at 11.45 km. The usual 60 mm underlay
   // projects past the shoulder here. Follow the return road at the lip
   // and fade back into the mapped apron away from its edge.
   if(kind===0&&pt[0]>-10438&&pt[0]<-10411&&pt[2]>-11517&&pt[2]<-11502){
    const q=otherRoad(world.route,pt[0],pt[2]);
    if(q&&q.off<7&&q.s>11443&&q.s<11467)
     pt[1]=mix(q.y-.006,pt[1],smooth(q.off,3.8,7))
   }
   if(covered&&pt[0]>-18516&&pt[0]<-18465&&pt[2]>-15816&&pt[2]<-15724){
    const t=world.route.past(pt[0],pt[2]);
    covered[k]=t.s>=586&&t.s<670.12&&t.d>6.66&&t.d<11.94
   }
   surface.vertex(pt,up,color,(pt[0]-cx)/scale,(pt[2]-cz)/scale)
  }
  const vergePlan=verge?barguzinVergePlan(verts,data,j,cx,cz):null;
  for(let k=0;k<n;k+=3){
   const a=int(),d=int(),c=int(),p=verts[a],q=verts[d],r=verts[c];
   const clipped=vergePlan?.(k/3,[a,d,c]);
   if(clipped){if(barguzinVerge(b,world,clipped,cx,cz,color,scale))vergeFaces++;continue;}
   if(covered){
    if(covered[a]&&covered[d]&&covered[c])continue;
    if(instituteWalk(world.route,surface,p,q,r,cx,cz,color,scale))continue
   }
   if(shoreCell&&(kind===2||station>71400&&kind===1)){
    const x=(p[0]+q[0]+r[0])/3,z=(p[2]+q[2]+r[2])/3;
    if(kind===2&&quay(x,z))continue;
    // The old OSM parking apron overlaps both the beach and its steps.
    if(station>71400){
     const t=world.route.past(x,z);
     if(t.s>=71631&&t.s<71812&&t.d>3.32)continue
    }
   }
   const sign=(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);
   if(sign<0)surface.idx.push(base+a,base+d,base+c);
   else surface.idx.push(base+a,base+c,base+d);
   if(rv019&&rv019GroundFaces.has(k/3)){
    for(const v of [k/3,a,d,c,...[p,q,r].flatMap(P=>[Math.round((P[0]-cx)*40),Math.round((P[2]-cz)*40)])])
     rv019Hash=Math.imul(rv019Hash^v,16777619)>>>0;
    rv019.push([surface.idx.length-3,...surface.idx.slice(-3)])
   }
   // The hard shoulder lies underneath the old raised path. Reuse
   // only the touching faces as raised TREAD (4), like curbTop.
   if(kind===2&&taltsyLip&&(taltsyLip.has(base+a)||taltsyLip.has(base+c)||taltsyLip.has(base+d)))
    b.solid.contact?.triangles(surface,4,surface.idx.length-3,surface.idx.length,true)
  }
  if(rv019?.length===132&&rv019Hash===3503210257)Object.defineProperty(b,'rv019Ground',{value:rv019});
 }
 const tram=[];
 for(let i=0;i<lines;i++){
  const type=data.getUint8(j++),n=data.getUint8(j++),w=int()*.01;
  let a=position(0);
  if(type===3){const line=[a];for(let k=1;k<n;k++)line.push(position(0));tram.push(line);continue}
  for(let k=1;k<n;k++){
   const q=position(0),x=q[0]-a[0],z=q[2]-a[2],len=Math.hypot(x,z);
   if(len>.035&&!(shoreCell&&type===0&&quay((q[0]+a[0])*.5,(q[2]+a[2])*.5))){
    const dx=-z/len,dz=x/len;
    const edge=(pt,d,h)=>[pt[0]+dx*d,pt[1]+h,pt[2]+dz*d];
    const tape=(batch,d,span,h,col)=>batch.quad(edge(a,d-span/2,h),edge(a,d+span/2,h),edge(q,d+span/2,h),edge(q,d-span/2,h),col,undefined,up);
    // Three isolated two-point curb remnants at the eastern exit,
    // 7904–7911 return lane. Keep connected edges and painted lines.
    if(type===0&&n===2&&len<.29&&a[0]>-13974&&a[0]<-13968){
     const stub=(x,z,end)=>Math.abs(a[0]-x)<.005&&Math.abs(a[2]-z)<.005&&Math.abs(q[0]-end)<.005&&Math.abs(q[2]-z)<.03;
     if(stub(-13968.747,-11501.270,-13969.022)||stub(-13969.322,-11501.295,-13969.572)||stub(-13973.547,-11501.395,-13973.822)){
      a=q;continue
     }
    }
    if(type===0){
     // Timiryazev at Lenina, mapped inner walk edge. Keep the existing
     // footprint and crown. The chamfer faces the carriageway.
     if(a[0]>-17956&&a[0]<-17909&&x<0&&z>0&&
        Math.abs(a[2]+14068.51+.61*(a[0]+17953.84))<1.6){
      const snow=world.winter,S=b.solid,count=Math.ceil(len/1.26);
      const point=(t,d,h)=>edge([a[0]+x*t,mix(a[1],q[1],t),a[2]+z*t],d,h);
      for(let j=0;j<count;j++){
       const start=j/count,end=(j+1)/count,stop=end-.019/len;
       const strip=(d,h,e,y,color,to=stop,from=start)=>
        S.quad(point(from,d,h),point(from,e,y),point(to,e,y),point(to,d,h),color);
       const dark=snow?0x9ca4ab:0x706d68;
       strip(-.10,-.135,-.10,.077,snow?0xa9afb4:0x827e79);
       strip(-.10,.077,-.07,.107,snow?0xe4e8eb:0xc2bbb1);
       strip(-.07,.107,.10,.107,snow?0xd9dfe3:j%2?0xaaa69f:0xb3ada5);
       strip(-.10,-.135,-.10,.077,dark,end,stop);
       strip(-.10,.077,-.07,.107,dark,end,stop);
       strip(-.07,.107,.10,.107,dark,end,stop)
      }
     }else{
      b.solid.quad(raise(a,-.135),raise(q,-.135),raise(q,.099),raise(a,.099),0x9b9792,undefined,undefined,.54);
      tape(b.solid,0,.2,.107,world.winter?0xe0e2df:0xaca8a2)
     }
     // 2026 Timiryazev at Lenina, two oblique views: only the verified
     // left commercial frontage. Keep the corner and crossing unblocked.
     if(Math.abs(a[0]+17942.5168)<.003&&Math.abs(a[2]+14075.50762)<.003&&
        x<0&&z>0&&len>4.42&&len<4.46&&Math.abs(x+3.775)<.003){
      const I=Object.create(b.metal),color=0xb7b9b6;
      I.contact=null;
      // Only the clear first stretch. Keep the existing narrow facade
      // passage and both adjoining openings clear of additional rails.
      const p=(u,h)=>{
       const t=mix(.03,.66,u);
       return edge([a[0]+x*t,mix(a[1],q[1],t),a[2]+z*t],.09,.107+h)
      };
      b.metal.contact?.edge(p(0,0),p(1,0),.044,.94,'timiryazev-2026-x');
      for(let j=0;j<2;j++){
       const u=j*.5,v=(j+1)*.5;
       I.rod(p(u,-.04),p(u,.94),.034,color,4);
       for(const y of [.12,.91])I.rod(p(u,y),p(v,y),.027,color,4);
       I.rod(p(u,.12),p(v,.91),.019,color,4);
       I.rod(p(u,.91),p(v,.12),.019,color,4)
      }
      I.rod(p(1,-.04),p(1,.94),.034,color,4)
     }
    }else{
     tape(b.paint,0,.107,.016,world.winter?0xa9a59a:0xcac6b9);
     if(type===2){
      tape(b.paint,-.235,.108,.016,world.winter?0xbab5a8:0xcac6b9);
      if(k%2===0&&w>10)for(let side of [-.25,.25])tape(b.paint,side*w,.115,.016,world.winter?0xb3ada2:0xc7c3ba)
     }
    }
   }
   a=q
  }
 }
 tramHeads(world,b,tram,world.winter);
 if(barguzin&&vergeFaces===18)barguzinVergeFence(world,b);
 if(station>7749&&station<7751)trimRingEntryWalk(world.route,b.sidewalk);
 // Commit only a complete decode. Double precision preserves contact geometry.
 if(!cached&&vertex){
  if(grades.size>=streetWindow)grades.delete(grades.keys().next().value);
  grades.set(key,new Float64Array(levels))
 }
}

function arcadeMaterial(){
 const m=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  uniforms:{phase:{value:0},station:{value:0}},
  vertexShader:`
    varying vec2 vUv;
    attribute vec3 color;
    varying float fade;
    varying float impact;
    uniform float station;
    void main(){
     vUv=uv;
     vec4 mv=modelViewMatrix*vec4(position,1.);
     float dist=color.x-station;
     impact=color.y;
     fade=smoothstep(-9.,1.5,dist)*(1.-smoothstep(mix(31.,54.,impact),mix(56.,95.,impact),dist));
     gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader:`
   varying vec2 vUv;
   varying float fade,impact;
   uniform float phase;
   void main(){
    if(fade<.005)discard;
    vec2 p=vec2(fract(vUv.x),vUv.y);
    float y=abs(p.y-.5);
    float u=.234+1.01*y;
    float dist=abs(p.x-u);
    float aa=clamp(fwidth(p.x)+fwidth(y),.009,.12);
    float signal=1.-smoothstep(.096-aa*.55,.096+aa,dist);
    signal*=1.-smoothstep(.35-aa*.5,.35+aa*.9,y);
    float band=1.-smoothstep(.465,.501,y);
    float rim=(1.-smoothstep(.008,.015+aa*.7,abs(y-.471)))*.52;
    float flash=pow(.5+.5*cos(phase*6.8+floor(vUv.x)*1.42),2.);
    vec3 lamp=mix(vec3(1.0,.38,.012),vec3(1.0,.91,.29),flash)*(1.56+flash*1.7);
    vec3 base=vec3(.014,.019,.022);
    vec3 col=mix(base,lamp,signal);
    col+=.14*lamp*exp(-dist*10.)*band;
    col+=rim*lamp*.34;
    float alpha=fade*band*(.415+signal*.5+rim*.22+flash*.08)*mix(.87,1.,impact);
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 m.userData.local=true;return m
}

// The last four numbers are two endpoints in the approach road frame.
// An oblique gate across a 90° turn otherwise looks edge-on to the driver.
const custom={
 622:[590,-3.6,40.5,3.8,39.8],
 2438:[2400,-1.7,51.7,6.6,50.4],
 2491:[2450,-17.8,38.2,-24.3,30.7],
 2949:[2900,-6.8,57.4,1.8,54.1],
 3147:[3110,1.5,46.3,9.3,43.8],
 3811:[3780,4.5,40.8,-10.4,36.7],
 7562:[7525,.88,46.6,9,44],
 7757:[7735,-3.1,31.0,4.2,29.3],
 7827:[7735,-71.7,59.6,-68.5,48.5]
};
export function arrowEnd(r,e,u){
 const [s,side,half,t,grade,guide]=e;
 const spec=custom[Math.round(s)];
 if(spec){
  const [approach,d1,v1,d2,v2]=spec,p=r.at(approach);
  const [x,,z]=at(p,mix(d1,d2,u),0,mix(v1,v2,u));
  return {x,z,y:r.past(x,z,s).y}
 }
 const cross=Math.sqrt(1-t*t);
 const transverse=clamp(half*cross*1.7,3.8,11.6);
 const drift=t>.45?half*.76:0;
 const approach=t<-.2?half*1.31:half*.93;
 // From the driver's seat the far end of the band must project to the
 // outside, including on shallow slip roads.
 const nearS=s-approach+drift;
 const farS=s+half*(t<-.32?.02:t<.48?.64:.91)+drift*.43;
 const lateral=side*mix(.71,.71+transverse*.87,u);
 const st=mix(nearS,farS,u);
 const span=width(st);
 return r.at(st,(side<0?span.l:span.edge)+lateral)
}
export function chevrons(r,i,group){
 const b=new Batch();
 for(const e of openings(i)){
  const [s,side,half,t,grade,guide]=e;
  // Guide left at OSM 80362795. The Solnechny slip road stays driveable.
  // A physical hoarding now closes the old service drive in this view.
  if(!guide||Math.floor(s/250)!==i||s===7459.3||s===622.2)continue;
  const n=clamp(Math.round(1.19*half),4,9);
  const height=guide>1?1.44:1.12;
  const data=new T.Color().setRGB(s,guide-1,side);
  for(let k=0;k<n;k++){
   const a=arrowEnd(r,e,k/n),q=arrowEnd(r,e,(k+1)/n);
   const p1=[a.x,a.y+.15,a.z],p2=[q.x,q.y+.15,q.z];
   b.quad(p1,p2,raise(p2,height),raise(p1,height),data,[k,0,k+1,1]);
  }
 }
 if(!b.idx.length)return null;
 const mat=arcadeMaterial();
 const obj=b.emit(group,mat,false,false);
 obj.name='Ограничение проезда';obj.renderOrder=3;
 return (s,t)=>{
  mat.uniforms.phase.value=t;mat.uniforms.station.value=s;
  obj.visible=s>250*i-103&&s<250*(i+1)+12
 }
}
