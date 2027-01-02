import * as T from 'three';
import {geometrySpec,descriptor,copyChunk,stillGeometry,sameGeometry,workerSizes,CHUNK_BYTES} from './ticket-worker-data.js';
const MAX_CAR_MESH=280,MAX_CAR_TRI=680000,MAX_CAR_BYTES=46*1024*1024,MAX_WORLD_MESH=90,MAX_WORLD_TRI=145000,MAX_WORLD_BYTES=12*1024*1024,MAX_SCAN=1800;
export const MAX_PHOTO_LATE=28000;
const ACTIVE_LIMIT=19000,RETRY_MIN=2500;
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
// A captured shot owns exact geometry revisions and transform records. Later
// damage/world streaming is not a reason to discard already saved evidence.
const supported=()=>typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function';
const remaining=j=>Math.min(j.start+MAX_PHOTO_LATE,j.activeAt+ACTIVE_LIMIT)-performance.now();
const alive=j=>!j.cancelled&&remaining(j)>0;
// A 'background' task can starve behind uninterrupted gameplay input and
// setTimeout(0) is clamped in nested tasks. Keep small cooperative slices
// moving without asking for idle frames. Never render/read on the main GPU.
let turn=null;const waits=[];
function yieldTask(){
 if(globalThis.scheduler?.postTask)return scheduler.postTask(()=>{},{priority:'user-visible'});
 if(typeof MessageChannel==='undefined')return sleep(0);
 if(!turn){turn=new MessageChannel();turn.port1.onmessage=()=>waits.shift()?.()}
 return new Promise(ok=>{waits.push(ok);turn.port2.postMessage(0)})
}
const mesh=n=>n.isMesh&&!n.isSkinnedMesh&&!n.isBatchedMesh&&!!n.geometry?.attributes.position;
const triangles=n=>{const g=n.geometry,a=g.index?.count??g.attributes.position.count;return Math.ceil(Math.min(a,g.drawRange.count)/3)*(n.isInstancedMesh?n.count:1)};
const materials=n=>(Array.isArray(n.material)?n.material:[n.material]).map(m=>({color:m?.color?.toArray()??[.55,.55,.55],map:m?.map??null,mapVersion:m?.map?.version??null,opacity:m?.opacity??1,vertexColors:!!m?.vertexColors,transparent:!!m?.transparent,alphaTest:m?.alphaTest?Math.min(.6,m.alphaTest):0}));
function meshRecord(n){
 let instances=null;
 if(n.isInstancedMesh){if(n.count>72||n.morphTexture)return null;instances={count:n.count,matrix:Array.from(n.instanceMatrix.array.subarray(0,n.count*16)),color:n.instanceColor?Array.from(n.instanceColor.array.subarray(0,n.count*3)):null}}
 return {name:n.name,spec:geometrySpec(n.geometry),matrix:n.matrixWorld.toArray(),weights:n.morphTargetInfluences?.slice()??null,materials:materials(n),instances,tri:triangles(n)}
}
function recordCar(stage){
 const jet=stage.jet,body=jet.root,inside=stage.view.cockpit,nodes=[],optional=[];let tri=0,plate=null,rearPlate=null,bad=false;
 if(inside)jet.setCockpit(false);
 try{
  // Stage.tick just rendered this same physical pose. No world traversal,
  // geometry copy or renderer call occurs at the violation.
  body.traverseVisible(n=>{
   if(bad||!mesh(n)||triangles(n)===0)return;
   // Interior-only gauges/buttons and the camera-visible auxiliary shadow
   // are optional; never lose the real exterior or plate over their budget.
   let driver=false,head=false,hands=false;
   for(let p=n.parent;p&&p!==body;p=p.parent){driver||=p.name==='Driver';head||=p.name==='Head';hands||=/hands|Left hand|Right hand|Bare hand/i.test(p.name)}
   const cockpit=/^(VDO_|(?:Frame|Door_[LR])_(?:Clima|Gauge|Dial|Button|DashSkin|Grain|SoftTouch|CarbonCloth)|WheelCore_WheelPU)/.test(n.name),shadow=/contact shadow/i.test(n.name);
   // Preserve the exact body/wheels/glass/plate first, then the actual
   // visible driver's head and torso. Detailed hand geometry alone can
   // exceed 150k triangles in the real .70 rig; it is not essential to
   // a roadside exterior photograph. Do not reject the whole violation.
   if(driver||cockpit||shadow){optional.push({n,rank:driver?(head?0:hands?3:1):shadow?4:2});return}
   if(nodes.length>=MAX_CAR_MESH||(tri+=triangles(n))>MAX_CAR_TRI){bad=true;return}
   // A separately hidden headrest can become visible on the external shot.
   n.updateWorldMatrix(true,false);
   const r=meshRecord(n);if(!r){bad=true;return}nodes.push(r);
   if(n.name==='OwnerPlate_F')plate=n.matrixWorld.toArray();else if(n.name==='OwnerPlate_R')rearPlate=n.matrixWorld.toArray()
  });
  for(const {n} of optional.sort((a,b)=>a.rank-b.rank)){
   const tr=triangles(n);if(nodes.length>=MAX_CAR_MESH||tri+tr>MAX_CAR_TRI)continue;
   n.updateWorldMatrix(true,false);const r=meshRecord(n);if(r){nodes.push(r);tri+=tr}
  }
 }finally{if(inside)jet.setCockpit(true)}
 if(bad||!nodes.length)return null;
 const car=new T.Vector3().setFromMatrixPosition(body.matrixWorld),nose=new T.Vector3(0,0,-1).transformDirection(body.matrixWorld);nose.y=0;nose.normalize();
 return {nodes,tri,plate,rearPlate,car,nose}
}
function rootsNear(world,s,pos,range){
 const roots=[];
 for(const q of world?.cells?.values()??[]){const distance=Math.hypot(q.ix*160+80-pos.x,q.iz*160+80-pos.z);if(distance<range+119)roots.push({root:q.obj,terrain:true,distance})}
 for(const [i,q] of world?.segments??[]){const distance=Math.abs(i*250+125-s);if(distance<range+255)roots.push({root:q.g,road:true,distance})}
 // city-parts.pin also registers labels without a scene graph.
 for(const q of world?.poi?.values()??[]){if(!q.g?.isObject3D)continue;const distance=Math.abs(q.s-s);if(distance<range+65)roots.push({root:q.g,distance})}
 return roots.sort((a,b)=>a.distance-b.distance)
}
function frusta(shot){
 const specs=[[7.8,1.05,2.25,28,.76],[13.3,-4.4,4.6,35,.58],[-8.3,4.6,2.7,34,.72]],car=shot.car,nose=shot.nose,side=new T.Vector3(-nose.z,0,nose.x);
 return shot.sizes.map(([w,h],i)=>{
  const [f,s,high,fov,look]=specs[i],cam=new T.PerspectiveCamera(fov,w/h,.18,shot.range);
  cam.position.copy(car).addScaledVector(nose,f).addScaledVector(side,s);cam.position.y=car.y+high;cam.lookAt(car.x,car.y+look,car.z);cam.updateMatrixWorld(true);
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 })
}
// Record the *resident actual* scenery at the crossing, before streaming or
// camera visibility can change. No vertex arrays copied, no render, no entire
// scene retained. Prioritize ground and actual road material over optional art.
function recordWorld(stage,event,shot){
 const world=stage.world,fs=frusta(shot),sphere=new T.Sphere(),roots=rootsNear(world,event.at,shot.car,shot.range);
 const candidates=[],candidateNodes=new Set(),stack=roots.slice().reverse().map(tag=>({n:tag.root,tag})),roadMat=world?.mats?.road;
 let visited=0;
 const isRoad=(n,tag)=>!!(tag.road&&(roadMat?(Array.isArray(n.material)?n.material.includes(roadMat):n.material===roadMat):n===tag.root));
 function consider(n,tag){
  if(!n||candidateNodes.has(n)||!mesh(n)||n.isInstancedMesh&&(n.count>72||n.morphTexture))return;
  const tr=triangles(n),road=isRoad(n,tag),essential=tag.terrain||road;
  if(tr>48000)return;
  // Real terrain tiles may not have been frustum-tested yet; Three computes
  // bounds lazily. Only bounded essential mesh data is allowed to calculate
  // its own CPU sphere here, never a new geometry or a renderer call.
  let bound=n.isInstancedMesh?n.boundingSphere:n.geometry?.boundingSphere;
  if(!bound&&essential){if(n.isInstancedMesh)n.computeBoundingSphere();else n.geometry.computeBoundingSphere();bound=n.isInstancedMesh?n.boundingSphere:n.geometry.boundingSphere}
  if(!bound)return;
  sphere.copy(bound).applyMatrix4(n.matrixWorld);
  if(!essential&&!fs.some(f=>f.intersectsSphere(sphere)))return;
  candidateNodes.add(n);candidates.push({n,tr,terrain:!!tag.terrain,road,distance:Math.max(0,sphere.center.distanceTo(shot.car)-sphere.radius),priority:tag.terrain?0:road?1:2});
 }
 // Sector road batches and terrain tiles are direct production meshes.
 // Protect their selection even if a complex facade exhausts MAX_SCAN.
 for(const tag of roots){if(tag.terrain)consider(tag.root,tag);else if(tag.road){if(isRoad(tag.root,tag))consider(tag.root,tag);for(const n of tag.root.children.slice(0,160))if(isRoad(n,tag))consider(n,tag)}}
 while(stack.length&&visited++<MAX_SCAN){
  const {n,tag}=stack.pop();
  // A streamed root may have been camera-culled; it is still real resident
  // scenery. Respect hidden child LODs, but not the whole sector's view cull.
  if(!n||(!n.visible&&n!==tag.root))continue;
  const cap=Math.min(n.children.length,160,MAX_SCAN-stack.length);for(let i=cap-1;i>=0;i--)stack.push({n:n.children[i],tag});
  consider(n,tag);
 }
 // Always reserve an actual terrain AND road mesh before optional urban
 // geometry can exhaust the cap. Use nearest relevant actual geometry first.
 candidates.sort((a,b)=>a.priority-b.priority||a.distance-b.distance);
 const selected=[],seen=new Set();let bytes=0,tri=0,terrain=false,road=false;
 function take(c){
  if(!c||seen.has(c)||selected.length>=MAX_WORLD_MESH||tri+c.tr>MAX_WORLD_TRI)return;
  c.n.updateWorldMatrix(true,false);const record=meshRecord(c.n);
  if(!record||bytes+record.spec.bytes>MAX_WORLD_BYTES)return;
  seen.add(c);selected.push({...record,terrain:c.terrain,road:c.road});bytes+=record.spec.bytes;tri+=c.tr;
  terrain||=c.terrain;road||=c.road
 }
 // Select first budget-admissible representatives, then a balanced context.
 for(const c of candidates)if(c.terrain&&!terrain)take(c);
 for(const c of candidates)if(c.road&&!road)take(c);
 // A streamed terrain tile or asphalt sector may still be in flight.
 // Either real support surface at the violation is usable; a missing
 // neighbour is not a reason to drop all three real car photographs.
 if(!terrain&&!road)throw Error('actual violation surroundings not resident');
 for(const c of candidates)take(c);
 return {selected,tri,bytes,visited}
}
function shotOf(stage,event){
 const t=performance.now(),car=recordCar(stage);if(!car)throw Error('actual violation car/plate outside snapshot budget or unavailable');
 const range=stage.compact||stage.eco||stage.style==='low'?76:106;
 const shot={...car,range,sizes:workerSizes(stage)};
 shot.world=recordWorld(stage,event,shot);shot.recordMs=performance.now()-t;return shot
}
const meta=t=>({colorSpace:t.colorSpace,wrapS:t.wrapS,wrapT:t.wrapT,repeat:t.repeat.toArray(),offset:t.offset.toArray(),center:t.center.toArray(),rotation:t.rotation});
function dimensions(image){return [image?.videoWidth||image?.naturalWidth||image?.width||0,image?.videoHeight||image?.naturalHeight||image?.height||0]}
const photoRasterRoot=new URL('./assets/',import.meta.url);
// Only the already-loaded, immutable project rasters may use cache-only
// worker decode. Never clone or transfer the game's live image/texture.
function cachedRaster(image){
 if(typeof HTMLImageElement==='undefined'||!(image instanceof HTMLImageElement))return null;
 try{const u=new URL(image.currentSrc||image.src,photoRasterRoot);
  return /^https?:$/.test(u.protocol)&&u.origin===photoRasterRoot.origin&&u.href.startsWith(photoRasterRoot.href)&&!u.search&&!u.hash&&/\.(?:webp|png|jpe?g)$/i.test(u.pathname)?u.href:null
 }catch{return null}
}
// divideBatch gives each sector partition its own geometry and draw range,
// but the same immutable attributes. Reuse only completed sibling uploads
// within this attempt. Never alias persistent vehicle or morph buffers.
function partitionSource(spec,job,failed){
 if(!spec.g.index||!Number.isFinite(spec.drawRange.count)||spec.groups.length||
    !spec.g.attributes.normal||spec.parts.some(p=>p.packed||p.a.usage!==T.StaticDrawUsage||p.key.startsWith('morph:')))return null;
 for(const {id,spec:s} of job.geos.values()){
  if(s.g===spec.g||s.g.index!==spec.g.index||!Number.isFinite(s.drawRange.count)||s.groups.length||s.relative!==spec.relative||
     s.bytes!==spec.bytes||s.parts.length!==spec.parts.length||failed.has(id))continue;
  if(s.parts.every((p,i)=>{
   const q=spec.parts[i];
   return p.key===q.key&&p.a===q.a&&p.raw===q.raw&&p.version===q.version&&
    p.type===q.type&&p.count===q.count&&p.itemSize===q.itemSize&&p.normalized===q.normalized
  }))return id
 }
 return null
}
export class TicketWorkerClient{
 constructor(stage){this.stage=stage;this.epoch=0;this.next=0;this.worker=null;this.ready=false;this.reason='not prepared';this.jobs=new Map();this.chain=Promise.resolve();this.geos=new Map();this.tex=new Map();this.carBytes=0;this.carTexBytes=0;this.recordMaxMs=0;this.acks=0;this.prepReason=null;this.captureReason=null;this.failedAssets=new Map();this.restarts=0;this.textureWait=null}
 available(){return !!this.worker&&this.reason===null}
 endTextureWait(ok=false){const w=this.textureWait;this.textureWait=null;w?.resolve(ok)}
 stop(){
  this.cancelAll();this.epoch++;this.endDrain();this.endTextureWait();
  const old=this.worker;this.worker=null;this.ready=false;if(old)old.terminate();
  this.geos.clear();this.tex.clear();this.failedAssets.clear();this.carBytes=this.carTexBytes=0;this.chain=Promise.resolve()
 }
 fail(reason){
  this.endDrain();this.endTextureWait();
  this.reason=String(reason||'worker failed');this.ready=false;
  for(const j of this.jobs.values())j.resolve?.({reason:this.reason,frames:0});
  const old=this.worker;this.worker=null;old?.terminate();
  this.geos.clear();this.tex.clear();this.failedAssets.clear();this.carBytes=this.carTexBytes=0
 }
 async boot(epoch,cpu=false){
  if(!supported()){this.reason='OffscreenCanvas worker unsupported';return false}
  if(this.epoch!==epoch)return false;
  try{
   this.worker=new Worker(new URL('./ticket-photo-worker.js?v=r271-secondary-angle'+(cpu?'&cpu=1':''),import.meta.url),{type:'module',name:'baikal-photo'});this.reason=null;
   const instance=this.worker,init=new Promise(ok=>{
    instance.onmessage=e=>{if(this.epoch!==epoch||this.worker!==instance){e.data.bitmap?.close?.();return}const m=e.data;
     if(m.kind==='ready'){this.ready=true;ok(true)}
     else if(m.kind==='unavailable'){this.fail(m.reason);ok(false)}
     else this.message(m)};
    instance.onerror=e=>{if(this.worker===instance)this.fail(e.message||'photo worker module error');ok(false)}
   });
   const ready=await Promise.race([init,sleep(850).then(()=>null)]);
   return ready!==false&&!!this.worker&&this.epoch===epoch
  }catch(e){this.fail(e?.message);return false}
 }
 async prepare(){
  this.stop();this.prepReason=null;this.captureReason=null;const epoch=this.epoch;
  if(!await this.boot(epoch))return false;
  // Shared car geometry preparation remains small asynchronous slices.
  const car=recordCar(this.stage);
  if(car)this.chain=this.chain.then(()=>this.preload(car,epoch)).catch(e=>{if(this.epoch===epoch)this.prepReason=String(e?.message||e)});
  return true
 }
 message(m){
  if(m.kind==='ack'){this.acks++;if(this.textureWait?.id===m.id)this.endTextureWait(true);return}
  if(m.kind==='error'){if(this.textureWait?.id===m.id)this.endTextureWait();this.prepReason=m.reason;if(m.id&&this.failedAssets.size<512)this.failedAssets.set(m.id,m.reason);return}
  if(m.kind==='done'&&this.draining?.id===m.id){this.endDrain();return}
  const j=this.jobs.get(m.id);
  if(!j||j.cancelled){m.bitmap?.close?.();return}
  if(m.kind==='frame'){
   if(!m.bitmap||m.index<0||m.index>2||j.received.has(m.index)){m.bitmap?.close?.();return}
   j.received.add(m.index);j.frame?.(m)
  }else if(m.kind==='done')j.resolve?.(m)
 }
 // A cancelled gallery no longer owns frames. The serial render chain
 // still owns the worker until its finally block sends done. Keep only
 // that one completion handle, bounded by the existing attempt deadline.
 endDrain(){
  const q=this.draining;this.draining=null;
  q?.resolve({reason:'cancelled'})
 }
 cancelAll(){
  for(const [id,j] of this.jobs){this.cancel(id);j.done?.({reason:'cancelled'})}
 }
 cancel(id){
  const j=this.jobs.get(id);if(!j)return;
  j.cancelled=true;this.jobs.delete(id);
  if(this.textureWait?.job===j){
   const {id:asset}=this.textureWait;this.endTextureWait();
   try{this.send({kind:'free',ids:[asset]})}catch{}
  }
  if(!this.worker){j.resolve?.({reason:'cancelled'});return}
  if(j.resolve)this.draining={id,resolve:j.resolve};
  try{this.worker.postMessage({kind:'cancel',id})}catch{this.fail('photo cancellation failed')}
 }
 guard(epoch,job=null){
  if(this.epoch!==epoch||!this.worker||this.reason!==null||job&&!alive(job))throw Error(this.reason??'photo transfer cancelled/expired')
 }
 clock(){return {t:performance.now(),bytes:0,maxMs:0,maxBytes:0}}
 async checkpoint(clock,bytes,epoch,job=null){
  clock.bytes+=bytes;
  const elapsed=performance.now()-clock.t;clock.maxMs=Math.max(clock.maxMs,elapsed);clock.maxBytes=Math.max(clock.maxBytes,clock.bytes);
  if(clock.bytes>=CHUNK_BYTES*3||elapsed>=.9){
   await yieldTask();this.guard(epoch,job);clock.t=performance.now();clock.bytes=0
  }
 }
 async waitReady(epoch,job=null){for(let i=0;i<100&&!this.ready;i++){await sleep(30);this.guard(epoch,job)}if(!this.ready)throw Error('photo worker initialization timeout')}
 send(m,transfer=[]){this.worker.postMessage(m,transfer)}
 async geom(spec,persist,epoch,j,clock){
  this.guard(epoch,j);
  const cache=persist?this.geos:j.geos,old=cache.get(spec.g);
  if(old&&sameGeometry(old.spec,spec)&&!this.failedAssets.has(old.id))return old.id;
  if(!stillGeometry(spec))throw Error('violation mesh changed before transfer');
  const bytes=persist?this.carBytes:j.worldBytes,cap=persist?MAX_CAR_BYTES:MAX_WORLD_BYTES;
  if(bytes-(old?.spec.bytes??0)+spec.bytes>cap)throw Error('photo vertex budget');
  if(old){this.send({kind:'free',ids:[old.id]});cache.delete(spec.g);if(persist)this.carBytes-=old.spec.bytes;else j.worldBytes-=old.spec.bytes}
  const id='g'+(++this.next);
  if(!persist)j.tempIds.add(id);
  try{
   const source=persist?null:partitionSource(spec,j,this.failedAssets);
   this.send({kind:'geometry',id,spec:descriptor(spec),source});
   if(source)await this.checkpoint(clock,0,epoch,j);
   else for(const p of spec.parts)for(let offset=0;offset<p.count;){
    this.guard(epoch,j);if(!stillGeometry(spec))throw Error('violation mesh changed during transfer');
    const data=copyChunk(p,offset),count=data.length,bytes=data.byteLength;this.send({kind:'chunk',id,key:p.key,offset,data},[data.buffer]);offset+=count;
    // data.buffer was a fresh copy. The game's live attribute is untouched.
    await this.checkpoint(clock,bytes,epoch,j)
   }
   this.send({kind:'geometry-done',id});cache.set(spec.g,{id,spec});if(persist)this.carBytes+=spec.bytes;else j.worldBytes+=spec.bytes;
   return id
  }catch(e){if(this.epoch===epoch&&this.worker)this.send({kind:'free',ids:[id]});throw e}
 }
 // A cache-only worker raster has one bounded acknowledgement. A miss or
 // timeout is the existing optional-map omission, never a main-thread retry.
 async cachedTexture(t,url,options,n,epoch,j,clock){
  if(this.textureWait||j.cachedOmitted?.get(t)===t.version)return null;
  const id='t'+(++this.next),version=t.version;let stored=false;
  // Remember only this event's omitted revision, including a timed-out ACK.
  const omit=()=>{(j.cachedOmitted??=new WeakMap()).set(t,version)};
  j.tempIds.add(id);
  const release=()=>{if(this.epoch===epoch&&this.worker){try{this.send({kind:'free',ids:[id]})}catch{}}j.tempIds.delete(id);this.failedAssets.delete(id)};
  try{
   const ack=new Promise(resolve=>{this.textureWait={id,job:j,resolve}});
   this.send({kind:'cached-texture',id,url,resize:options,meta:meta(t)});
   clock.maxMs=Math.max(clock.maxMs,performance.now()-clock.t);clock.maxBytes=Math.max(clock.maxBytes,clock.bytes);
   const ok=await Promise.race([ack,sleep(1200).then(()=>false)]);
   // This is an asynchronous wait, not a main-thread transfer slice.
   clock.t=performance.now();clock.bytes=0;
   if(this.textureWait?.id===id)this.endTextureWait();
   this.guard(epoch,j);
   if(!ok||t.version!==version){omit();release();return null}
   j.tex.set(t,{id,version,bytes:n});j.texBytes+=n;stored=true;
   await this.checkpoint(clock,0,epoch,j);return id
  }catch(e){
   if(this.textureWait?.id===id)this.endTextureWait();
   if(!stored){omit();release()}this.guard(epoch,j);return null
  }
 }
 async texture(t,persist,mandatory,epoch,j,clock){
  this.guard(epoch,j);if(!t||t.isVideoTexture||(t.channel??0)!==0)return null;
  const cache=persist?this.tex:j.tex,old=cache.get(t);if(old&&old.version===t.version&&!this.failedAssets.has(old.id))return old.id;
  if(old){this.send({kind:'free',ids:[old.id]});cache.delete(t);if(persist)this.carTexBytes-=old.bytes;else j.texBytes-=old.bytes}
  if(!mandatory&&cache.size>=(persist?10:6))return null;
  const image=t.image,[w,h]=dimensions(image);if(!w||!h||!mandatory&&!persist&&Math.max(w,h)>2048)return null;
  const max=mandatory?1248:512,k=Math.min(1,max/Math.max(w,h)),rw=Math.max(1,Math.round(w*k)),rh=Math.max(1,Math.round(h*k)),n=rw*rh*4;
  if((persist?this.carTexBytes:j.texBytes)+n>(persist?11*1024*1024:6*1024*1024))return null;
  const options={resizeWidth:rw,resizeHeight:rh,resizeQuality:'medium',imageOrientation:t.flipY?'flipY':'none'};
  const url=!persist&&!mandatory&&cachedRaster(image);
  if(url)return this.cachedTexture(t,url,options,n,epoch,j,clock);
  let bitmap;
  const make=async options=>{
   const request=createImageBitmap(image,options);
   const value=await Promise.race([request,sleep(1200).then(()=>null)]);
   if(!value)request.then(b=>b.close?.()).catch(()=>{});
   return value
  };
  try{bitmap=await make(options)}catch{}
  // Plate uses its actual original canvas if the resize option failed.
  // No replacement number, generated picture or texture swatch.
  if(!bitmap&&mandatory)try{bitmap=await make({imageOrientation:t.flipY?'flipY':'none'})}catch{}
  if(!bitmap)return null;
  clock.t=performance.now();clock.bytes=0
  try{
   this.guard(epoch,j);const bytes=bitmap.width*bitmap.height*4;if((persist?this.carTexBytes:j.texBytes)+bytes>(persist?11*1024*1024:6*1024*1024)){bitmap.close?.();return null}const id='t'+(++this.next);
   if(!persist)j.tempIds.add(id);
   this.send({kind:'texture',id,bitmap,meta:meta(t)},[bitmap]);cache.set(t,{id,version:t.version,bytes});
   if(persist)this.carTexBytes+=bytes;else j.texBytes+=bytes;
   await this.checkpoint(clock,0,epoch,j);return id
  }catch(e){bitmap.close?.();throw e}
 }
 async preload(car,epoch){
  const clock=this.clock();await this.waitReady(epoch);clock.t=performance.now();
  // Reserve the owner's actual number texture first.
  const plate=car.nodes.find(n=>n.name==='OwnerPlate_F');
  if(plate)for(const m of plate.materials)await this.texture(m.map,true,true,epoch,null,clock);
  for(const n of car.nodes){this.guard(epoch);if(this.jobs.size)break;if(!stillGeometry(n.spec))continue;
   try{await this.geom(n.spec,true,epoch,null,clock)}catch(e){this.guard(epoch);this.prepReason=String(e?.message||e)}
  }
  for(const n of car.nodes){if(this.jobs.size)break;for(const m of n.materials)if(m.map)await this.texture(m.map,true,n.name==='OwnerPlate_F',epoch,null,clock)}
  this.prepMetrics={maxSliceMs:clock.maxMs,maxSliceBytes:clock.maxBytes,carBytes:this.carBytes,texBytes:this.carTexBytes}
 }
 capture(event,frame,done){
  this.captureReason=null;
  if(!supported()||this.jobs.size>=2){this.captureReason=!supported()?'photo worker unavailable':'photo queue full';return false}
  let shot;try{shot=shotOf(this.stage,event)}catch(e){this.captureReason=String(e?.message||e);return false}
  const j={id:event.eventId,start:performance.now(),activeAt:Infinity,shot,frame,done,cancelled:false,received:new Set(),geos:new Map(),tex:new Map(),tempIds:new Set(),worldBytes:0,texBytes:0,resolve:null};
  this.jobs.set(j.id,j);const epoch=this.epoch;this.recordMaxMs=Math.max(this.recordMaxMs,shot.recordMs);
  this.chain=this.chain.catch(()=>{}).then(()=>this.run(j,epoch));
  return true
 }
 async describe(n,persist,epoch,j,clock){
  const geometry=await this.geom(n.spec,persist,epoch,j,clock),mats=[],needPlate=n.name==='OwnerPlate_F'||!j.shot.plate&&n.name==='OwnerPlate_R';
  for(const m of n.materials){const source=m.map?.version===m.mapVersion?m.map:null;const map=await this.texture(source,persist,needPlate,epoch,j,clock);if(needPlate&&!map)throw Error('actual game plate texture unavailable');
   mats.push({...m,map})}
  // Cached geometry and materials can both skip transfer checkpoints.
  await this.checkpoint(clock,0,epoch,j);
  return {name:n.name,geometry,matrix:n.matrix,weights:n.weights,materials:mats,instances:n.instances}
 }
 async collectWorld(j,epoch,clock,meshes){
  const s=j.shot;let count=0,tri=0,terrain=false,road=false;
  for(const n of s.world.selected){
   this.guard(epoch,j);
   try{
    meshes.push(await this.describe(n,false,epoch,j,clock));count++;tri+=n.tri;terrain||=n.terrain;road||=n.road
   }catch(e){this.guard(epoch,j);/* Optional context may fail; never invent it. */}
  }
  if(!terrain&&!road)throw Error('recorded actual nearby surfaces unavailable')
  return {car:s.nodes.length,world:count,tri:s.tri+tri}
 }
 clearJobAssets(j,epoch){
  if(this.epoch===epoch&&this.worker){try{this.send({kind:'free',ids:[...j.tempIds]})}catch{}}
  j.tempIds.clear();j.geos.clear();j.tex.clear();j.worldBytes=j.texBytes=0;j.resolve=null
 }
 async attempt(j,epoch,clock){
  if(!this.available()){if(!await this.boot(epoch,!!j.cpu))throw Error(this.reason||'photo worker unavailable')}
  this.guard(epoch,j);await this.waitReady(epoch,j);clock.t=performance.now();
  const meshes=[];
  // Damage refines/replaces geometry, and changing models retains cached
  // meshes. Only the current capture owns the worker while it runs; retire
  // stale prewarms before budgeting the real event revisions.
  const keep=new Set(j.shot.nodes.map(n=>n.spec.g)),keepTextures=new Set(j.shot.nodes.flatMap(n=>n.materials.map(m=>m.map)));
  const retired=[];
  for(const [g,v] of this.geos)if(!keep.has(g)){retired.push(v.id);this.geos.delete(g);this.carBytes-=v.spec.bytes;this.failedAssets.delete(v.id)}
  for(const [t,v] of this.tex)if(!keepTextures.has(t)){retired.push(v.id);this.tex.delete(t);this.carTexBytes-=v.bytes;this.failedAssets.delete(v.id)}
  if(retired.length)this.send({kind:'free',ids:retired});
  // Preserve the saved violation pose. The geometry revision check prevents
  // recollecting a later crumpled frame if an exact cached asset is missing.
  for(const n of j.shot.nodes){this.guard(epoch,j);meshes.push(await this.describe(n,true,epoch,j,clock))}
  const sceneCount=await this.collectWorld(j,epoch,clock,meshes);
  this.guard(epoch,j);
  // Let pending asset errors be observed before sending the render request.
  await yieldTask();this.guard(epoch,j);
  for(const n of meshes){
   if(this.failedAssets.has(n.geometry))throw Error(this.failedAssets.get(n.geometry));
   for(const m of n.materials)if(m.map&&this.failedAssets.has(m.map))throw Error(this.failedAssets.get(m.map))
  }
  const completion=new Promise(ok=>j.resolve=ok);
  this.send({kind:'render',job:{id:j.id,car:j.shot.car.toArray(),nose:j.shot.nose.toArray(),plate:j.shot.plate,rearPlate:j.shot.rearPlate,sizes:j.shot.sizes,range:j.shot.range,meshes,indices:[0,1,2].filter(i=>!j.received.has(i))}});
  const left=Math.max(1,Math.min(remaining(j),j.cpu?Infinity:7800)),result=await Promise.race([completion,sleep(left).then(()=>({reason:'photo worker deadline',frames:0}))]);
  j.resolve=null;if(result.reason==='photo worker deadline')this.fail(result.reason);
  return {result,sceneCount}
 }
 async run(j,epoch){
  j.activeAt=performance.now();const clock=this.clock();
  let result={reason:'photo worker cancelled',frames:0},sceneCount=null,attempts=0;
  try{
   while(alive(j)&&this.epoch===epoch&&attempts<2&&j.received.size<3){
    attempts++;
    try{const r=await this.attempt(j,epoch,clock);result=r.result;sceneCount=r.sceneCount??sceneCount}
    catch(e){result={reason:String(e?.message||e),frames:j.received.size}}
    this.clearJobAssets(j,epoch);
    if(j.received.size===3||!result.reason||remaining(j)<RETRY_MIN||j.cancelled||this.epoch!==epoch)break;
    // One bounded recovery, off the gameplay renderer. Retain captured
    // matrices and exact cached geometry revisions, retry only missing views.
    // A lost worker/cache may no longer own a changed mesh; report that
    // honestly rather than photographing current/later damage.
    if(/mesh changed|recorded actual nearby surfaces|cancelled\/expired/.test(result.reason))break;
    j.cpu=/context|render|webgl|shader|worker deadline/i.test(result.reason);this.restarts++;this.fail(result.reason);await sleep(180)
   }
  }finally{
   this.clearJobAssets(j,epoch);
   if(this.jobs.get(j.id)===j)this.jobs.delete(j.id);
   if(!j.cancelled)j.done?.({...result,frames:j.received.size,reason:j.received.size===3?null:result.reason??'incomplete actual evidence',sceneCount,attempts,recordMs:j.shot.recordMs,maxSliceMs:clock.maxMs,maxSliceBytes:clock.maxBytes,elapsed:performance.now()-j.start})
  }
 }
}
