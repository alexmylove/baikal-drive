import * as T from 'three';

// Only immutable, untagged, opaque sector batches. Each draw range shares
// every GPU buffer with its siblings. Each camera tests its own frustum,
// including the mirrors, the sun and the water. Nothing is evicted on yaw.
export function divideBatch(mesh){
 const g=mesh.geometry,src=g.index?.array,whole=g.boundingSphere;
 if(!src||src.length<24000||!whole||whole.radius<70||g.userData.hRanges||
    g.groups.length||mesh.material.transparent)return mesh;
 const xyz=g.attributes.position.array,{x,z}=whole.center;
 const bins=Array.from({length:4},()=>({box:new T.Box3(),size:0}));
 const key=j=>(xyz[j]>=x?1:0)+(xyz[j+2]>=z?2:0);
 const point=new T.Vector3();
 for(let i=0;i<src.length;i+=3){
  const cell=bins[key(3*src[i])];cell.size+=3;
  for(let j=i;j<i+3;j++)cell.box.expandByPoint(point.fromArray(xyz,3*src[j]))
 }
 const used=bins.filter(c=>c.size);
 if(used.length<2)return mesh;
 let offset=0,cost=0;
 for(const cell of used){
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
 for(const {start,size,box,sphere} of used){
  const part=start===0?mesh:new T.Mesh(new T.BufferGeometry(),mesh.material);
  if(start){
   for(const k in g.attributes)part.geometry.setAttribute(k,g.attributes[k]);
   part.geometry.setIndex(g.index);
   part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
  }
  part.geometry.boundingSphere=sphere;part.geometry.boundingBox=box;
  part.geometry.setDrawRange(start,size);group.add(part)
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
