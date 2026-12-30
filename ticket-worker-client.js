import * as T from 'three';
import {geometrySpec,descriptor,copyChunk,stillGeometry,sameGeometry,workerSizes,CHUNK_BYTES} from './ticket-worker-data.js';
const MAX_CAR_MESH=280,MAX_CAR_TRI=680000,MAX_CAR_BYTES=46*1024*1024,MAX_WORLD_MESH=90,MAX_WORLD_TRI=145000,MAX_WORLD_BYTES=12*1024*1024,MAX_SCAN=1800,MAX_LATE=17500;
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const damage=stage=>JSON.stringify(stage.jet.snapshotDamage?.()?.hits??[]);
const mesh=n=>n.isMesh&&!n.isSkinnedMesh&&!n.isBatchedMesh&&!!n.geometry?.attributes.position;
const triangles=n=>{const g=n.geometry,a=g.index?.count??g.attributes.position.count;return Math.ceil(Math.min(a,g.drawRange.count)/3)*(n.isInstancedMesh?n.count:1)};
const materials=n=>(Array.isArray(n.material)?n.material:[n.material]).map(m=>({color:m?.color?.toArray()??[.55,.55,.55],map:m?.map??null,opacity:m?.opacity??1,vertexColors:!!m?.vertexColors,transparent:!!m?.transparent,alphaTest:m?.alphaTest?Math.min(.6,m.alphaTest):0}));
function meshRecord(n){
 let instances=null;
 if(n.isInstancedMesh){if(n.count>72||n.morphTexture)return null;instances={count:n.count,matrix:Array.from(n.instanceMatrix.array.subarray(0,n.count*16)),color:n.instanceColor?Array.from(n.instanceColor.array.subarray(0,n.count*3)):null}}
 return {name:n.name,spec:geometrySpec(n.geometry),matrix:n.matrixWorld.toArray(),weights:n.morphTargetInfluences?.slice()??null,materials:materials(n),instances,tri:triangles(n)}
}
function recordCar(stage){
 const jet=stage.jet,body=jet.root,inside=stage.view.cockpit,nodes=[];let tri=0,plate=null,bad=false;
 if(inside)jet.setCockpit(false);
 try{
  // Stage.tick just rendered this same physical pose. No world traversal,
  // geometry copy or renderer call occurs at the violation.
  body.traverseVisible(n=>{
   if(bad||!mesh(n))return;
   if(nodes.length>=MAX_CAR_MESH||(tri+=triangles(n))>MAX_CAR_TRI){bad=true;return}
   const r=meshRecord(n);if(!r){bad=true;return}nodes.push(r);
   if(n.name==='OwnerPlate_F')plate=n.matrixWorld.toArray()
  })
 }finally{if(inside)jet.setCockpit(true)}
 if(bad||!plate||!nodes.length)return null;
 const car=new T.Vector3().setFromMatrixPosition(body.matrixWorld),nose=new T.Vector3(0,0,-1).transformDirection(body.matrixWorld);nose.y=0;nose.normalize();
 return {nodes,tri,plate,car,nose}
}
function rootsNear(world,s,pos,range){
 const roots=[];
 for(const q of world?.cells?.values()??[])if(Math.hypot(q.ix*160+80-pos.x,q.iz*160+80-pos.z)<range+119)roots.push({root:q.obj,terrain:true});
 for(const [i,q] of world?.segments??[])if(Math.abs(i*250+125-s)<range+255)roots.push({root:q.g,road:true});
 for(const q of world?.poi?.values()??[])if(Math.abs(q.s-s)<range+65)roots.push({root:q.g});
 return roots
}
function frusta(shot){
 const specs=[[7.8,1.05,2.25,28,.76],[13.3,-4.4,4.6,35,.58],[-8.3,4.6,2.7,34,.72]],car=shot.car,nose=shot.nose,side=new T.Vector3(-nose.z,0,nose.x);
 return shot.sizes.map(([w,h],i)=>{
  const [f,s,high,fov,look]=specs[i],cam=new T.PerspectiveCamera(fov,w/h,.18,shot.range);
  cam.position.copy(car).addScaledVector(nose,f).addScaledVector(side,s);cam.position.y=car.y+high;cam.lookAt(car.x,car.y+look,car.z);cam.updateMatrixWorld(true);
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 })
}
function shotOf(stage,event){
 const t=performance.now(),car=recordCar(stage);if(!car)return null;
 const range=stage.compact||stage.eco||stage.style==='low'?76:106;
 return {...car,range,sizes:workerSizes(stage),world:stage.world,kind:stage.jet.kind,winter:stage.sim.winter,damage:damage(stage),roots:rootsNear(stage.world,event.at,car.car,range),recordMs:performance.now()-t}
}
function checkShot(stage,job){const s=job.shot;return !!s&&!job.cancelled&&performance.now()-job.start<MAX_LATE&&stage.world===s.world&&stage.jet.kind===s.kind&&stage.sim.winter===s.winter&&damage(stage)===s.damage}
const meta=t=>({colorSpace:t.colorSpace,wrapS:t.wrapS,wrapT:t.wrapT,repeat:t.repeat.toArray(),offset:t.offset.toArray(),center:t.center.toArray(),rotation:t.rotation});
function dimensions(image){return [image?.videoWidth||image?.naturalWidth||image?.width||0,image?.videoHeight||image?.naturalHeight||image?.height||0]}
export class TicketWorkerClient{
 constructor(stage){this.stage=stage;this.epoch=0;this.next=0;this.worker=null;this.ready=false;this.reason='not prepared';this.jobs=new Map();this.chain=Promise.resolve();this.geos=new Map();this.tex=new Map();this.carBytes=0;this.carTexBytes=0;this.recordMaxMs=0;this.acks=0;this.prepReason=null}
 available(){return !!this.worker&&this.reason===null}
 stop(){
  this.cancelAll();this.epoch++;
  const old=this.worker;this.worker=null;this.ready=false;if(old)old.terminate();
  this.geos.clear();this.tex.clear();this.carBytes=this.carTexBytes=0;this.chain=Promise.resolve()
 }
 fail(reason){
  this.reason=String(reason||'worker failed');this.ready=false;
  for(const j of this.jobs.values()){j.cancelled=true;j.resolve?.({reason:this.reason});j.done?.({reason:this.reason})}
  this.jobs.clear();this.worker?.terminate();this.worker=null
 }
 async prepare(){
  this.stop();this.reason='OffscreenCanvas worker unsupported';this.prepReason=null;
  if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap!=='function')return false;
  const epoch=this.epoch;
  try{
   this.worker=new Worker(new URL('./ticket-photo-worker.js?v=r26-rc1',import.meta.url),{type:'module',name:'baikal-photo'});this.reason=null;
   const instance=this.worker,init=new Promise(ok=>{
    instance.onmessage=e=>{if(this.epoch!==epoch||this.worker!==instance){e.data.bitmap?.close?.();return}const m=e.data;
     if(m.kind==='ready'){this.ready=true;ok(true)}
     else if(m.kind==='unavailable'){this.fail(m.reason);ok(false)}
     else this.message(m)};
    instance.onerror=e=>{if(this.worker===instance)this.fail(e.message||'photo worker module error');ok(false)}
   });
   const ready=await Promise.race([init,sleep(850).then(()=>null)]);
   if(ready===false||!this.worker)return false;
   // Enqueue and return: the only loading wait above is initialization.
   // Shared car geometry is prepared once in small tasks, not in the gate RAF.
   const car=recordCar(this.stage);
   if(car)this.chain=this.chain.then(()=>this.preload(car,epoch)).catch(e=>{if(this.epoch===epoch)this.prepReason=String(e?.message||e)});
   return true
  }catch(e){this.fail(e?.message);return false}
 }
 message(m){
  if(m.kind==='ack'){this.acks++;return}
  if(m.kind==='error'){this.prepReason=m.reason;return}
  const j=this.jobs.get(m.id);
  if(!j||j.cancelled){m.bitmap?.close?.();return}
  if(m.kind==='frame'){
   if(!m.bitmap||m.index<0||m.index>2){m.bitmap?.close?.();return}
   j.frame?.(m)
  }else if(m.kind==='done')j.resolve?.(m)
 }
 cancelAll(){
  for(const j of this.jobs.values()){j.cancelled=true;try{this.worker?.postMessage({kind:'cancel',id:j.id})}catch{}j.resolve?.({reason:'cancelled'});j.done?.({reason:'cancelled'})}
  this.jobs.clear()
 }
 cancel(id){
  const j=this.jobs.get(id);if(!j)return;
  j.cancelled=true;this.jobs.delete(id);try{this.worker?.postMessage({kind:'cancel',id})}catch{}j.resolve?.({reason:'cancelled'})
 }
 guard(epoch,job=null){
  if(this.epoch!==epoch||!this.worker||this.reason!==null||job&&(job.cancelled||performance.now()-job.start>=MAX_LATE))throw Error('photo transfer cancelled')
 }
 clock(){return {t:performance.now(),bytes:0,maxMs:0,maxBytes:0}}
 async checkpoint(clock,bytes,epoch,job=null){
  clock.bytes+=bytes;
  const elapsed=performance.now()-clock.t;clock.maxMs=Math.max(clock.maxMs,elapsed);clock.maxBytes=Math.max(clock.maxBytes,clock.bytes);
  if(clock.bytes>=CHUNK_BYTES||elapsed>=1.2){
   await sleep(0);this.guard(epoch,job);clock.t=performance.now();clock.bytes=0
  }
 }
 async waitReady(epoch,job=null){for(let i=0;i<100&&!this.ready;i++){await sleep(30);this.guard(epoch,job)}if(!this.ready)throw Error('photo worker initialization timeout')}
 send(m,transfer=[]){this.worker.postMessage(m,transfer)}
 async geom(spec,persist,epoch,j,clock){
  this.guard(epoch,j);
  const cache=persist?this.geos:j.geos,old=cache.get(spec.g);
  if(old&&sameGeometry(old.spec,spec))return old.id;
  if(!stillGeometry(spec))throw Error('violation mesh changed before transfer');
  const bytes=persist?this.carBytes:j.worldBytes,cap=persist?MAX_CAR_BYTES:MAX_WORLD_BYTES;
  if(bytes-(old?.spec.bytes??0)+spec.bytes>cap)throw Error('photo vertex budget');
  if(old){this.send({kind:'free',ids:[old.id]});cache.delete(spec.g);if(persist)this.carBytes-=old.spec.bytes;else j.worldBytes-=old.spec.bytes}
  const id='g'+(++this.next);
  if(!persist)j.tempIds.add(id);
  try{
   this.send({kind:'geometry',id,spec:descriptor(spec)});
   for(const p of spec.parts)for(let offset=0;offset<p.count;){
    this.guard(epoch,j);if(!stillGeometry(spec))throw Error('violation mesh changed during transfer');
    const data=copyChunk(p,offset),count=data.length,bytes=data.byteLength;this.send({kind:'chunk',id,key:p.key,offset,data},[data.buffer]);offset+=count;
    // data.buffer was a fresh copy. The game's live attribute is untouched.
    await this.checkpoint(clock,bytes,epoch,j)
   }
   this.send({kind:'geometry-done',id});cache.set(spec.g,{id,spec});if(persist)this.carBytes+=spec.bytes;else j.worldBytes+=spec.bytes;
   return id
  }catch(e){if(this.epoch===epoch&&this.worker)this.send({kind:'free',ids:[id]});throw e}
 }
 async texture(t,persist,mandatory,epoch,j,clock){
  this.guard(epoch,j);if(!t||t.isVideoTexture||(t.channel??0)!==0)return null;
  const cache=persist?this.tex:j.tex,old=cache.get(t);if(old&&old.version===t.version)return old.id;
  if(old){this.send({kind:'free',ids:[old.id]});cache.delete(t);if(persist)this.carTexBytes-=old.bytes;else j.texBytes-=old.bytes}
  if(!mandatory&&cache.size>=(persist?10:6))return null;
  const image=t.image,[w,h]=dimensions(image);if(!w||!h||!mandatory&&!persist&&Math.max(w,h)>2048)return null;
  const max=mandatory?1248:512,k=Math.min(1,max/Math.max(w,h)),rw=Math.max(1,Math.round(w*k)),rh=Math.max(1,Math.round(h*k)),n=rw*rh*4;
  if((persist?this.carTexBytes:j.texBytes)+n>(persist?11*1024*1024:6*1024*1024))return null;
  let bitmap;
  try{const request=createImageBitmap(image,{resizeWidth:rw,resizeHeight:rh,resizeQuality:'medium',imageOrientation:t.flipY?'flipY':'none'});bitmap=await Promise.race([request,sleep(1000).then(()=>null)]);if(!bitmap){request.then(b=>b.close?.()).catch(()=>{});return null}clock.t=performance.now();clock.bytes=0}
  catch{return null}
  try{
   this.guard(epoch,j);const id='t'+(++this.next),bytes=bitmap.width*bitmap.height*4;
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
  if(!this.available()||this.jobs.size>=2)return false;
  let shot;try{shot=shotOf(this.stage,event)}catch{return false}if(!shot)return false;
  const j={id:event.eventId,start:performance.now(),shot,frame,done,cancelled:false,geos:new Map(),tex:new Map(),tempIds:new Set(),worldBytes:0,texBytes:0,resolve:null};
  this.jobs.set(j.id,j);const epoch=this.epoch;this.recordMaxMs=Math.max(this.recordMaxMs,shot.recordMs);
  this.chain=this.chain.catch(()=>{}).then(()=>this.run(j,epoch));
  return true
 }
 async describe(n,persist,epoch,j,clock){
  const geometry=await this.geom(n.spec,persist,epoch,j,clock),mats=[];
  for(const m of n.materials){const map=await this.texture(m.map,persist,n.name==='OwnerPlate_F',epoch,j,clock);if(n.name==='OwnerPlate_F'&&!map)throw Error('actual game plate texture unavailable');
   mats.push({...m,map})}
  return {name:n.name,geometry,matrix:n.matrix,weights:n.weights,materials:mats,instances:n.instances}
 }
 async collectWorld(j,epoch,clock,meshes){
  const s=j.shot,fs=frusta(s),sphere=new T.Sphere(),stack=s.roots.slice().reverse().map(tag=>({n:tag.root,tag}));
  let scan=0,count=0,tri=0,terrain=false,road=false;
  while(stack.length&&scan++<MAX_SCAN&&count<MAX_WORLD_MESH&&tri<MAX_WORLD_TRI){
   this.guard(epoch,j);const {n,tag}=stack.pop();
   if(n?.visible){
    const cap=Math.min(n.children.length,160,MAX_SCAN-stack.length);for(let i=cap-1;i>=0;i--)stack.push({n:n.children[i],tag});
    const bound=n.isInstancedMesh?n.boundingSphere:n.geometry?.boundingSphere;
    if(mesh(n)&&bound&&(!n.isInstancedMesh||n.count<=72&&!n.morphTexture)){
     sphere.copy(bound).applyMatrix4(n.matrixWorld);const tr=triangles(n);
     if(tr<=48000&&tri+tr<=MAX_WORLD_TRI&&fs.some(f=>f.intersectsSphere(sphere))){
      const n0=meshRecord(n);
      try{if(n0){meshes.push(await this.describe(n0,false,epoch,j,clock));count++;tri+=tr;if(tag.terrain)terrain=true;if(tag.road)road=true}}
      catch(e){this.guard(epoch,j);/* skip unready/oversized background; never invent it */}
     }
    }
   }
   await this.checkpoint(clock,0,epoch,j)
  }
  if(!terrain||!road)throw Error('actual nearby road/ground unavailable');
  return {car:s.nodes.length,world:count,tri:s.tri+tri}
 }
 async run(j,epoch){
  const clock=this.clock();let result={reason:'photo worker cancelled',frames:0},sceneCount=null;
  try{
   this.guard(epoch,j);await this.waitReady(epoch,j);clock.t=performance.now();
   if(!checkShot(this.stage,j))throw Error('violation state changed/expired');
   const meshes=[];
   for(const n of j.shot.nodes){this.guard(epoch,j);if(!checkShot(this.stage,j))throw Error('violation state changed/expired');meshes.push(await this.describe(n,true,epoch,j,clock))}
   sceneCount=await this.collectWorld(j,epoch,clock,meshes);
   if(!checkShot(this.stage,j))throw Error('violation state changed/expired');
   // FIFO transfer protocol: all geometry chunks/done and texture messages
   // precede the one render command on the same worker.
   const completion=new Promise(ok=>j.resolve=ok);
   this.send({kind:'render',job:{id:j.id,car:j.shot.car.toArray(),nose:j.shot.nose.toArray(),plate:j.shot.plate,sizes:j.shot.sizes,range:j.shot.range,meshes}});
   const left=Math.max(1,MAX_LATE-(performance.now()-j.start));
   result=await Promise.race([completion,sleep(left).then(()=>({reason:'photo worker deadline',frames:0}))]);
   if(result.reason==='photo worker deadline'){this.fail(result.reason)}
  }catch(e){result={reason:String(e?.message||e),frames:0}}
  finally{
   if(this.epoch===epoch&&this.worker){try{this.send({kind:'free',ids:[...j.tempIds]})}catch{}}
   if(this.jobs.get(j.id)===j)this.jobs.delete(j.id);
   if(!j.cancelled)j.done?.({...result,sceneCount,recordMs:j.shot.recordMs,maxSliceMs:clock.maxMs,maxSliceBytes:clock.maxBytes,elapsed:performance.now()-j.start})
  }
 }
}
