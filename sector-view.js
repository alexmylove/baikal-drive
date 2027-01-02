import * as T from 'three';
import {desktopTier} from './desktop-quality.js';

// Only our own immutable partitions may opt into finite range clipping.
const partitions=new WeakMap();
const stride=1536,cap=96;

// Only immutable, untagged, opaque sector batches. Each draw range shares
// every GPU buffer with its siblings. Each camera tests its own frustum,
// including the mirrors, the sun and the water. Nothing is evicted on yaw.
export function divideBatch(mesh){
 const g=mesh.geometry,src=g.index?.array,whole=g.boundingSphere;
 if(!src||src.length<24000||!whole||whole.radius<70||g.userData.hRanges||
    g.groups.length||mesh.material.transparent)return mesh;
 const xyz=g.attributes.position.array,{x,z}=whole.center;
 // On reduced desktop tiers the following stable sort preserves triangle
 // order within each bin. Collect each range's bounds during this pass.
 // Mobile has no range clipping and keeps a single box per bin.
 const bins=Array.from({length:4},()=>({
  box:new T.Box3(),size:0,next:desktopTier?stride:Infinity,chunks:null
 }));
 const key=j=>(xyz[j]>=x?1:0)+(xyz[j+2]>=z?2:0);
 const point=new T.Vector3();
 for(let i=0;i<src.length;i+=3){
  const cell=bins[key(3*src[i])];
  if(cell.size===cell.next){
   if(cell.size===stride*cap){
    // Very large bins need a variable stride, known only after sorting.
    for(const chunk of cell.chunks)cell.box.union(chunk);
    cell.chunks=null;cell.next=Infinity
   }else{
    (cell.chunks??=[]).push(cell.box);
    cell.box=new T.Box3();cell.next+=stride
   }
  }
  cell.size+=3;
  for(let j=i;j<i+3;j++)cell.box.expandByPoint(point.fromArray(xyz,3*src[j]))
 }
 const used=bins.filter(c=>c.size);
 if(used.length<2)return mesh;
 let offset=0,cost=0;
 for(const cell of used){
  if(cell.chunks){
   cell.chunks.push(cell.box);
   cell.box=new T.Box3();
   for(const chunk of cell.chunks)cell.box.union(chunk)
  }
  cell.sphere=cell.box.getBoundingSphere(new T.Sphere());
  cell.sphere.radius+=1;
  cell.start=cell.cursor=offset;offset+=cell.size;
  cost+=cell.sphere.radius*cell.size
 }
 if(cost>whole.radius*src.length*.8)return mesh;
 const sorted=new src.constructor(src.length);
 for(let i=0;i<src.length;i+=3){
  const cell=bins[key(3*src[i])];
  sorted[cell.cursor++]=src[i];sorted[cell.cursor++]=src[i+1];sorted[cell.cursor++]=src[i+2]
 }
 g.index.array=sorted;
 const group=new T.Group();
 group.name='Сектор · части';
 mesh.parent.add(group);
 for(const {start,size,box,sphere,chunks} of used){
  const part=start===0?mesh:new T.Mesh(new T.BufferGeometry(),mesh.material);
  if(start){
   for(const k in g.attributes)part.geometry.setAttribute(k,g.attributes[k]);
   part.geometry.setIndex(g.index);
   part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
  }
  part.geometry.boundingSphere=sphere;part.geometry.boundingBox=box;
  part.geometry.setDrawRange(start,size);
  const p=g.attributes.position,ix=g.index;
  const cache=chunks&&size>=12288&&sphere.radius>=35?
   {chunks,p,ix,xyz,sorted,pv:p.version,iv:ix.version}:null;
  partitions.set(part.geometry,{start,count:size,cache});
  group.add(part)
 }
 return group
}

// The near ring and the existing one-job-per-frame budget stay unchanged.
// Reserve 30° outside the horizontal FOV and a further 15° before demotion.
// Behind the driver the full resident cache is still available for an instant turn.
const forward=new T.Vector3();
export function nextStream(jobs,busy,camera){
 if(!camera?.isPerspectiveCamera)return busy?jobs.findIndex(j=>!j.sector):0;
 forward.set(0,0,-1).applyQuaternion(camera.quaternion);
 const length=Math.hypot(forward.x,forward.z),half=Math.atan(1/camera.projectionMatrix.elements[0]);
 const enter=Math.cos(half+Math.PI/6),exit=Math.cos(half+Math.PI/4);
 let best=Infinity,slot=-1;
 for(let i=0;i<jobs.length;i++){
  const job=jobs[i];
  if(busy&&job.sector)continue;
  let priority=job.d;
  if(job.x!==undefined&&priority>220&&length>.1){
   const x=job.x-camera.position.x,z=job.z-camera.position.z;
   job.ahead=forward.x*x+forward.z*z>=length*Math.hypot(x,z)*(job.ahead?exit:enter);
   if(job.ahead)priority=Math.max(220,priority-85)
  }
  if(priority<best){best=priority;slot=i}
 }
 return slot
}

// Opaque, immutable triangle lists only. Never reorder a facade, split a draw
// or share a visibility decision between the eye, water, mirrors and shadows.
// Boxes include every vertex, even on a triangle crossing a chunk boundary.
const localClip=new T.Frustum(),mvp=new T.Matrix4();
// Adjacent static batches use the same world coordinates. Reuse only
// the six planes, never draw ranges or visibility. Cameras (including
// shadow cameras) and transforms can change in place between draws.
const lastProjection=new T.Matrix4(),lastView=new T.Matrix4(),lastModel=new T.Matrix4();
let planesReady=false;
function preparePlanes(camera,model){
 const projection=camera.projectionMatrix,view=camera.matrixWorldInverse;
 if(planesReady&&lastProjection.equals(projection)&&lastView.equals(view)&&lastModel.equals(model))return;
 localClip.setFromProjectionMatrix(mvp.multiplyMatrices(projection,view).multiply(model));
 lastProjection.copy(projection);lastView.copy(view);lastModel.copy(model);
 planesReady=true
}
// Packed landmark positions. Keep the per-index hot loop separate
// from the per-mesh setup and the original sector partition cache.
function landmarkBox(box,vertices,indices,start,end){
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 for(let j=start;j<end;j++){
  const k=3*indices[j],x=vertices[k],y=vertices[k+1],z=vertices[k+2];
  x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
  x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
 }
 box.min.set(x0,y0,z0);box.max.set(x1,y1,z1)
}
const ordinary=T.Object3D.prototype;
export function clipStaticRanges(mesh,landmark=false,packed=false){
 if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.isInstancedMesh||mesh.isBatchedMesh||
    mesh.userData.keep||mesh.userData.historyId||mesh.customDepthMaterial||
    mesh.onBeforeRender!==ordinary.onBeforeRender||mesh.onAfterRender!==ordinary.onAfterRender||
    mesh.onBeforeShadow!==ordinary.onBeforeShadow||mesh.onAfterShadow!==ordinary.onAfterShadow)return;
 const g=mesh.geometry,m=mesh.material,p=g.attributes.position,ix=g.index;
 const {start:base,count}=g.drawRange,part=partitions.get(g);
 const cache=part?.cache;
 if(cache)part.cache=null;
 // Lenina: keep the original index order and all history spans intact.
 // Only the rendered interval can change, and only inside one camera pass.
 const spans=g.userData.hRanges;
 if(spans&&(desktopTier!==2||part||spans.length!==1||
    (spans[0][0]!=='dramtheatre'&&spans[0][0]!=='youth')))return;
 const limit=part?base+count:ix?.count;
 if(!ix||(part?base!==part.start||count!==part.count:base!==0||count!==Infinity)||
    limit>ix.count||(!landmark&&limit-base<12288)||
    g.groups.length||g.morphAttributes.position||
    !p||p.itemSize!==3||p.normalized||!(p.array instanceof Float32Array)||
    p.isInterleavedBufferAttribute||p.usage!==T.StaticDrawUsage||
    (!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)||m.transparent||m.displacementMap)return;
 // Keep small landmark meshes whole, but include them in the same
 // bounding pass. No callbacks or ranges for those meshes.
 if(landmark&&limit-base<12288){
  if(!g.boundingBox&&limit>0){
   const box=new T.Box3();
   landmarkBox(box,p.array,ix.array,0,limit);
   g.boundingBox=box
  }
  return
 }
 if(!g.boundingSphere)g.computeBoundingSphere();
 if(!landmark&&g.boundingSphere.radius<35)return;
 const size=Math.max(stride,3*Math.ceil((limit-base)/(3*cap)));
 const vertices=p.array,indices=ix.array;
 const pv=p.version,iv=ix.version;
 const reuse=cache&&size===stride&&p===cache.p&&ix===cache.ix&&pv===cache.pv&&iv===cache.iv&&
  vertices===cache.xyz&&indices===cache.sorted&&cache.chunks.length===Math.ceil(count/size);
 const boxes=reuse?cache.chunks:[];
 if(reuse){
  for(const box of boxes)box.expandByScalar(1)
 }else{
  // Builder.face emits only referenced vertices. Combine unpadded local
  // bounds before Box3.setFromObject visits each fixed city landmark.
  const extent=landmark&&!g.boundingBox?new T.Box3():null;
  const point=new T.Vector3();
  for(let start=base;start<limit;start+=size){
   const box=new T.Box3(),end=Math.min(limit,start+size);
   if(landmark||spans||packed||desktopTier===2)landmarkBox(box,vertices,indices,start,end);
   else for(let j=start;j<end;j++)box.expandByPoint(point.fromArray(vertices,3*indices[j]));
   if(extent)extent.union(box);
   boxes.push(box.expandByScalar(1))
  }
  if(extent)g.boundingBox=extent
 }
 let changed=false;
 function clip(camera){
  if(landmark&&desktopTier!==2)return;
  if(spans&&desktopTier!==2)return;
  if(mesh.geometry!==g||g.drawRange.start!==base||g.drawRange.count!==count||
     g.index!==ix||g.attributes.position!==p||p.version!==pv||ix.version!==iv)return;
  preparePlanes(camera,mesh.matrixWorld);
  let first=0,last=boxes.length-1;
  while(first<=last&&!localClip.intersectsBox(boxes[first]))first++;
  while(last>=first&&!localClip.intersectsBox(boxes[last]))last--;
  if(first===0&&last===boxes.length-1)return;
  const start=Math.min(base+first*size,limit);
  g.setDrawRange(start,Math.min(base+(last+1)*size,limit)-start);
  changed=true
 }
 function restore(){
  if(changed){g.setDrawRange(base,count);changed=false}
 }
 mesh.onBeforeRender=(renderer,scene,camera)=>clip(camera);
 mesh.onBeforeShadow=(renderer,object,camera,shadowCamera)=>clip(shadowCamera);
 mesh.onAfterRender=mesh.onAfterShadow=restore
}
