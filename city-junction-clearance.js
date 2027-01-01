// R107: two residual OSM overlay intersections with the actual travelled pavement.
// The road and contact surfaces retain identical vertices. Clip only raised decoration
// against the existing road footprint, and only where sampled residuals occur.
import {at,axis,normal} from './mesh.js';
import {width} from './route.js';
import {returnPose} from './landmarks-ring-return.js';
import {desktopTier} from './desktop-quality.js';
const EPS=1e-8;
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
function area(p){
 let sum=0;for(let i=1;i+1<p.length;i++)sum+=cross(p[0],p[i],p[i+1]);
 return sum*.5
}
const box=p=>[Math.min(...p.map(v=>v[0])),Math.max(...p.map(v=>v[0])),Math.min(...p.map(v=>v[2])),Math.max(...p.map(v=>v[2]))];
const overlaps=(a,b)=>a[0]<b[1]+EPS&&a[1]>b[0]-EPS&&a[2]<b[3]+EPS&&a[3]>b[2]-EPS;
function cutters(from,to,atSection){
 const out=[];let a=atSection(from);
 for(let s=from;s<to;s+=2){
  const b=atSection(s+2),p=[a[0],a[1],b[1],b[0]];
  if(area(p)<0)p.reverse();
  if(Math.abs(area(p))>EPS)out.push({p,box:box(p)});
  a=b
 }
 return out
}
function half(poly,a,b,keepInside){
 const out=[];let p=poly.at(-1),d=cross(a,b,p)*(keepInside?1:-1);
 for(const q of poly){
  const e=cross(a,b,q)*(keepInside?1:-1);
  if((d>=0)!==(e>=0)){const t=d/(d-e);out.push(p.map((x,j)=>x+(q[j]-x)*t))}
  if(e>=0)out.push(q);
  p=q;d=e
 }
 return out
}
function subtract(poly,cutter){
 if(!overlaps(box(poly),cutter.box))return {parts:[poly],changed:false};
 const c=cutter.p,inner=[poly];let p=poly;
 for(let i=0;i<c.length;i++){
  p=half(p,c[i],c[(i+1)%c.length],true);
  if(Math.abs(area(p))<=EPS)return {parts:[poly],changed:false};
  inner.push(p)
 }
 // Parts from each outside half-space have disjoint interiors.
 const parts=[];
 for(let i=0;i<c.length;i++){
  const q=half(inner[i],c[i],c[(i+1)%c.length],false);
  if(Math.abs(area(q))>EPS)parts.push(q)
 }
 return {parts,changed:true}
}
export function trimRaised(batch,qs){
 if(!batch||!qs.length)return;
 const {pos,nor,uv,color,idx}=batch,out=[];
 // Preserve original unaffected vertex attributes and history ranges verbatim.
 // Affected triangles receive interpolated *linear* colors and texture coords.
 const read=i=>[...pos.slice(i*3,i*3+3),...nor.slice(i*3,i*3+3),...uv.slice(i*2,i*2+2),...color.slice(i*3,i*3+3)];
 const write=v=>{const i=pos.length/3;pos.push(...v.slice(0,3));nor.push(...v.slice(3,6));uv.push(...v.slice(6,8));color.push(...v.slice(8,11));return i};
 const extent=box(qs.flatMap(q=>q.p));
 const oldRange=batch.hRanges?.length?new Map():null;
 for(let i=0;i<idx.length;i+=3){
  oldRange?.set(i,out.length);
  const a=idx[i],b=idx[i+1],c=idx[i+2],aa=a*3,bb=b*3,cc=c*3;
  const x0=Math.min(pos[aa],pos[bb],pos[cc]),x1=Math.max(pos[aa],pos[bb],pos[cc]),z0=Math.min(pos[aa+2],pos[bb+2],pos[cc+2]),z1=Math.max(pos[aa+2],pos[bb+2],pos[cc+2]);
  if(!overlaps([x0,x1,z0,z1],extent)){out.push(a,b,c);continue}
  let parts=[[read(a),read(b),read(c)]],changed=false;
  for(const q of qs){
   if(!parts.length)break;
   const next=[];
   for(const p of parts){const res=subtract(p,q);changed||=res.changed;next.push(...res.parts)}
   parts=next
  }
  if(!changed){out.push(a,b,c);continue}
  for(const p of parts){
   const order=p.map(write);
   for(let j=1;j+1<p.length;j++)if(Math.abs(cross(p[0],p[j],p[j+1]))>EPS)out.push(order[0],order[j],order[j+1])
  }
 }
 if(oldRange){
  oldRange.set(idx.length,out.length);
  batch.hRanges=batch.hRanges.map(([id,a,n])=>[id,oldRange.get(a),oldRange.get(a+n)-oldRange.get(a)]).filter(r=>r[2]>0)
 }
 idx.length=0;for(const i of out)idx.push(i)
}
export function trimRingEntryWalk(r,batch){
 trimRaised(batch,cutters(7502,7538,s=>{
  const p=r.at(s),w=width(s);
  return [at(p,w.c+w.fw-.22),at(p,w.edge)]
 }))
}
export function trimSedovaWalks(r,batch){
 const section=side=>s=>{
  const p=r.at(s),w=width(s);
  // Same two-metre slices as streets(): no widening, no route edits.
  return side>0?[at(p,w.c),at(p,w.edge)]:[at(p,w.l),at(p,w.c-w.split)]
 };
 trimRaised(batch,[...cutters(5004,5034,section(1)),...cutters(5028,5054,section(-1)),...cutters(5066,5084,section(-1))])
}
// OSM 139069836 crosses the outgoing median taper. Only the raised
// cover is clipped; the continuous pavement and ring contacts are kept.
export function trimRingEntry(batch){
 const sections=[
  [-14252.165,-11525.369,-2.689,-1.998],[-14254.848,-11521.341,-2.849,-1.762],
  [-14257.471,-11516.790,-3.004,-1.482],[-14259.009,-11512.907,-3.143,-1.160],
  [-14260.926,-11507.432,-3.202,-.984],[-14261.802,-11503.816,-3.320,-.444],
  [-14262.159,-11498.219,-3.343,-.213]
 ];
 trimRaised(batch,cutters(0,12,i=>{
  const [x,z,u,v]=sections[i/2];
  return [[x-u,0,z-v],[x+u,0,z+v]]
 }))
}
export function trimRingMedian(r,batch){
 const section=s=>{
  const a=returnPose(r,s,false),b=returnPose(r,s,true);
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5,rx=(a.x-b.x)/3.56,rz=(a.z-b.z)/3.56;
  // Same 7.16 m as ringPaint's western joining strip, which already
  // covers both lanes. Do not remove the mapped central ring island.
  return [[x-rx*3.58,0,z-rz*3.58],[x+rx*3.58,0,z+rz*3.58]]
 };
 trimRaised(batch,cutters(7426,7460,section))
}
// Small original seasonal details in the existing Sedova square. Placement
// uses the real rendered surfaces, not a second road or invented terrain.
function surfaceY(batch,x,z){
 let h=-Infinity;
 if(!batch)return h;
 const {pos,idx}=batch;
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3,dx=x-pos[a],dz=z-pos[a+2],u=pos[b]-pos[a],v=pos[b+2]-pos[a+2],m=pos[c]-pos[a],n=pos[c+2]-pos[a+2],det=u*n-v*m;
  if(Math.abs(det)<EPS)continue;
  const k=(dx*n-dz*m)/det,l=(u*dz-v*dx)/det;
  if(k>=-EPS&&l>=-EPS&&k+l<=1+EPS)h=Math.max(h,pos[a+1]+k*(pos[b+1]-pos[a+1])+l*(pos[c+1]-pos[a+1]))
 }
 return h
}
function oval(batch,p,x,y,z,rx,ry,rz,color,n=8){
 const lat=n<=6?3:5,point=(i,j)=>{
  const t=i*Math.PI/lat,k=j*Math.PI*2/n;
  return at(p,x+rx*Math.sin(t)*Math.cos(k),y+ry*Math.cos(t),z+rz*Math.sin(t)*Math.sin(k))
 };
 const face=(a,b,c)=>batch.tri(a,b,c,color,undefined,normal(a,b,c));
 for(let i=0;i<lat;i++)for(let j=0;j<n;j++){
  const a=point(i,j),b=point(i,j+1),c=point(i+1,j+1),d=point(i+1,j);
  if(i)face(a,d,b);
  if(i<lat-1)face(b,d,c)
 }
}
export function sedovaDecor(world,b){
 if(world.winter)return;
 const layer=b.solid,cheap=world.mobile||desktopTier>0;
 // Panoramas 2026: low flower border on the dry eastern apron. Keep
 // this bed small and inboard from the actual mapped kerb and basin.
 const start=[-16355.74,-12812.88],end=[-16358.35,-12806.48],dx=end[0]-start[0],dz=end[1]-start[1];
 const count=cheap?12:18;
 for(let i=0;i<count;i++){
  const f=(i+.5)/count,x=start[0]+dx*f,z=start[1]+dz*f,y=surfaceY(b.sidewalk,x,z);
  if(!Number.isFinite(y))continue;
  const p=axis(x,y,z,Math.atan2(dx,-dz));
  // Original bed, foliage and flowers; no photographs or texture atlases.
  oval(layer,p,0,.12,0,.34,.14,.245,0x405e2d,6);
  for(let j=0;j<(cheap?2:3);j++){
   const k=j-(cheap?.5:1),h=.24+.035*Math.sin((i*3+j)*2.1);
   oval(layer,p,k*.182,h,.075*Math.cos(i+j),.098,.065,.09,(i+j)%3===0?0xc45526:0xb93424,5)
  }
 }
 // Official June 2026 planting report and 2026 panorama confirm a green
 // deer at the existing Sedova island (OSM 80579420). Dimensions are
 // estimated, not surveyed. No permanent sculpture is presumed in winter.
 const x=-16335,z=-12750,y=surfaceY(b.turf,x,z);
 if(!Number.isFinite(y))return;
 const p=axis(x,y-.05,z,.7),S=b.solid,F=layer,green=0x48642e,shade=0x344c29,tip=0x677a3d;
 S.box(p,0,0,0,1.22,.13,2.52,0x587044);
 S.contact?.box(p.x,p.y+.13,p.z,p.h,.78,1.85,1.26,'sedova-topiary');
 for(const s of [-.69,.67])for(const d of [-.25,.25]){
  // Four tapered legs, with dark narrow hooves.
  F.rod(at(p,d,.16,s),at(p,d,.91,s),.085,shade,5,.11);
  oval(F,p,d,.14,s,.095,.07,.17,0x34402d,5)
 }
 oval(F,p,0,1.07,0,.43,.43,1.05,green,10);
 F.rod(at(p,0,1.08,.72),at(p,0,1.82,.94),.27,green,8,.16);
 oval(F,p,0,1.88,1.05,.19,.21,.37,green,8);
 oval(F,p,0,1.78,1.33,.16,.13,.20,shade,7);
 for(const side of [-1,1]){
  oval(F,p,side*.18,2.00,1.03,.15,.105,.17,tip,6);
  const A=at(p,side*.12,2.06,1.02),B=at(p,side*.30,2.36,.98),C=at(p,side*.42,2.57,.79);
  F.rod(A,B,.048,shade,5,.037);F.rod(B,C,.037,shade,5,.021);
  F.rod(B,at(p,side*.38,2.51,1.16),.026,shade,5,.014)
 }
}
