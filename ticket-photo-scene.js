import * as T from 'three';
const caches=new WeakMap(),MAX_CAR_NODES=260,MAX_CAR_TRI=680000,MAX_WORLD_NODES=100,MAX_WORLD_TRI=145000,MAX_SCAN=1800,MAX_VARIANTS=36,MAX_MATS=480;
const sources=n=>Array.isArray(n.material)?n.material:[n.material];
const mesh=n=>n.isMesh&&!n.isSkinnedMesh&&!n.isBatchedMesh&&!!n.geometry?.attributes.position;
const triangles=n=>{const g=n.geometry,a=g.index?.count??g.attributes.position.count;return Math.ceil(Math.min(a,g.drawRange.count)/3)*(n.isInstancedMesh?n.count:1)};
const mapOK=m=>m?.map&&!m.map.isVideoTexture&&(m.map.channel??0)===0;
const resident=(r,t)=>!!(r.properties?.has(t)&&r.properties.get(t).__webglTexture);
const traits=(n,m)=>{
 const g=n.geometry,a=g.attributes,b=g.morphAttributes;
 return JSON.stringify([!!n.isInstancedMesh,!!n.instanceColor,!!n.morphTexture,!!a.normal,!!a.uv,!!a.color,a.color?.itemSize??0,!!m.vertexColors,!!m.transparent,
  b.position?.length??0,b.normal?.length??0,b.color?.length??0])
};
function sceneFor(range){
 const scene=new T.Scene();scene.background=new T.Color(0xc3d6e5);scene.fog=new T.FogExp2(0xc5d5de,2.1/range);
 const sun=new T.DirectionalLight(0xfff0dc,1.55),hemi=new T.HemisphereLight(0xf1f6ff,0x928e87,1.12);
 sun.position.set(-17,25,12);scene.add(sun,hemi);return scene
}
function photoMat(cache,n,m,loading=false,opacity=m?.opacity??1){
 if(!m||m.isShaderMaterial||!n.geometry.attributes.normal)return null;
 const signature=traits(n,m);
 if(!loading&&!cache.ready.has(signature))return null;
 const canMap=mapOK(m)&&(loading||resident(cache.r,m.map));
 // The owner's actual plate texture is mandatory for evidence, never
 // substitute a colour swatch or a fake identifier.
 if(n.name==='OwnerPlate_F'&&(!canMap||!m.map))return null;
 const key=m.id+':'+Number(canMap)+':'+Number(!!m.vertexColors)+':'+opacity;
 let mat=cache.materials.get(key);
 if(!mat){
  if(cache.materials.size>=MAX_MATS)return null;
  mat=new T.MeshLambertMaterial({color:m.color??0xaaa9a5,map:canMap?m.map:cache.white,vertexColors:!!m.vertexColors,
   side:T.DoubleSide,transparent:!!m.transparent,opacity,alphaTest:.08,depthWrite:!m.transparent,forceSinglePass:true,toneMapped:false});
  cache.materials.set(key,mat)
 }
 return mat
}
function materials(cache,n,loading=false,opacities=null){
 const mats=sources(n).map((m,i)=>photoMat(cache,n,m,loading,opacities?.[i]??m?.opacity??1));
 if(mats.some(m=>!m))return null;
 return Array.isArray(n.material)?mats:mats[0]
}
function proxy(cache,n,matrix,weights,loading=false,opacities=null){
 const mat=materials(cache,n,loading,opacities);if(!mat)return null;
 let p;
 if(n.isInstancedMesh){
  if(n.count>72||n.morphTexture)return null;
  p=new T.InstancedMesh(n.geometry,mat,n.count);p.instanceMatrix=n.instanceMatrix;p.instanceColor=n.instanceColor;p.boundingSphere=n.boundingSphere;
 }else p=new T.Mesh(n.geometry,mat);
 p.name=n.name;p.castShadow=p.receiveShadow=false;p.matrixAutoUpdate=false;p.matrix.copy(matrix);
 if(weights&&p.morphTargetInfluences)p.morphTargetInfluences=weights.slice();
 p.frustumCulled=loading?false:n.frustumCulled;return p
}
function rootsNear(world,s,pos,range){
 const roots=[];
 for(const q of world?.cells?.values()??[])if(Math.hypot(q.ix*160+80-pos.x,q.iz*160+80-pos.z)<range+119)roots.push({root:q.obj,terrain:true});
 for(const [i,q] of world?.segments??[])if(Math.abs(i*250+125-s)<range+255)roots.push({root:q.g,road:true});
 // A map label from city-parts.pin has no mesh tree to warm or photograph.
 for(const q of world?.poi?.values()??[])if(q.g?.isObject3D&&Math.abs(q.s-s)<range+65)roots.push({root:q.g});
 return roots
}
function enqueueChildren(stack,n,tag){const cap=Math.min(n.children.length,160,MAX_SCAN-stack.length);for(let i=cap-1;i>=0;i--)stack.push({n:n.children[i],tag})}
function makeCache(stage){
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.colorSpace=T.SRGBColorSpace;white.needsUpdate=true;
 return {r:stage.renderer,world:stage.world,kind:stage.jet.kind,white,materials:new Map(),ready:new Set(),warming:true}
}
export function disposeWarm(stage){
 const c=caches.get(stage);if(!c)return;caches.delete(stage);c.ready.clear();for(const m of c.materials.values())m.dispose();c.white.dispose()
}
// Only exact Lambert photo material/geometry families are linked, in a small
// two-light photo scene and matching sRGB target, while loading is active.
// Custom game shader programs, environment, lights and shadow pass never
// participate in the picture renderer.
export async function warm(stage){
 const r=stage.renderer,gl=r.getContext();
 disposeWarm(stage);
 if(!r.compileAsync||!r.extensions.has('KHR_parallel_shader_compile')||gl.isContextLost())return;
 const cache=makeCache(stage);caches.set(stage,cache);
 const inside=stage.view.cockpit,variantScene=sceneFor(100),keys=new Set(),car=stage.jet.root,stack=[];
 // Representative meshes chosen from the actual loaded vehicle first.
 // Limit scan and shader families; never compile a newly observed family
 // while driving.
 if(inside)stage.jet.setCockpit(false);
 try{
  car.updateWorldMatrix(true,true);
  stack.push(...rootsNear(stage.world,stage.sim.p.s,car.position,120).reverse().map(v=>({n:v.root,tag:'world'})),{n:car,tag:'car'});
  let scan=0,carCount=0,carTri=0,worldTri=0;
  while(stack.length&&scan++<2200){
   const {n,tag}=stack.pop();if(!n||!n.visible)continue;enqueueChildren(stack,n,tag);
   if(!mesh(n)||n.isInstancedMesh&&(n.count>72||n.morphTexture)||!n.geometry.attributes.normal)continue;
   const mats=sources(n);if(mats.some(m=>!m||m.isShaderMaterial))continue;
   const sig=mats.map(m=>traits(n,m));
   const newCount=sig.filter(k=>!keys.has(k)).length,tri=triangles(n);if(keys.size+newCount>MAX_VARIANTS)continue;
   if(tag==='car'){if(++carCount>MAX_CAR_NODES||(carTri+=tri)>MAX_CAR_TRI)continue}else{if(!newCount||tri>18000||worldTri+tri>72000)continue;worldTri+=tri}
   const p=proxy(cache,n,n.matrixWorld,n.morphTargetInfluences,true);if(!p)continue;
   variantScene.add(p);for(const k of sig)keys.add(k);
  }
  r.initTexture?.(cache.white);
  const plate=car.getObjectByName('OwnerPlate_F');if(plate?.material?.map)r.initTexture?.(plate.material.map)
 }finally{if(inside)stage.jet.setCockpit(true)}
 if(!keys.size){disposeWarm(stage);return}
 const old=r.getRenderTarget(),face=r.getActiveCubeFace?.()||0,mip=r.getActiveMipmapLevel?.()||0,target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,depthBuffer:true});
 const cam=new T.PerspectiveCamera(29,1,.18,100);cam.position.copy(car.position).add(new T.Vector3(2,2,-7));cam.lookAt(car.position);cam.updateMatrixWorld(true);
 let task;
 try{r.setRenderTarget(target);task=r.compileAsync(variantScene,cam)}
 catch(e){target.dispose();disposeWarm(stage);return}
 finally{r.setRenderTarget(old,face,mip)}
 const done=task.then(()=>{
  // Make texture/vertex uploads happen only on the already-visible loading
  // screen. If parallel linking finishes too late, decline photos for this
  // scene instead of sneaking a cold render into gameplay.
  if(caches.get(stage)!==cache||gl.isContextLost())return;
  if(document.body.dataset.state!=='loading'){disposeWarm(stage);return}
  const prev=r.getRenderTarget(),f=r.getActiveCubeFace?.()||0,m=r.getActiveMipmapLevel?.()||0;
  const auto=r.shadowMap.autoUpdate,needs=r.shadowMap.needsUpdate;
  try{
   r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.setRenderTarget(target);r.clear();r.render(variantScene,cam);
   cache.ready=keys;cache.warming=false
  }finally{r.setRenderTarget(prev,f,m);r.shadowMap.autoUpdate=auto;r.shadowMap.needsUpdate=needs}
 }).catch(()=>{if(caches.get(stage)===cache)disposeWarm(stage)}).finally(()=>{variantScene.clear();target.dispose()});
 await Promise.race([done,new Promise(ok=>setTimeout(ok,1500))])
}
export function ready(stage){
 const c=caches.get(stage);return c&&c.world===stage.world&&c.kind===stage.jet.kind&&!c.warming&&c.ready.size>0?c:null
}
// Cheap compact event snapshot: one packed matrix array for the actual
// visible mesh leaves, not clones of every transform in the player's tree.
// Morph weights copied only on meshes that have them.
export function recordCar(stage){
 const cache=ready(stage);if(!cache)return null;
 const jet=stage.jet,body=jet.root,inside=stage.view.cockpit,nodes=[],weights=[],opacities=[],matrices=new Float64Array(MAX_CAR_NODES*16);
 let tri=0,plate=null,bad=false;
 if(inside)jet.setCockpit(false);
 try{
  // Stage.tick just rendered this same physical pose. No world traversal or
  // cloned hierarchy is needed; matrices are already current.
  body.traverseVisible(n=>{
   if(bad||!mesh(n))return;
   if(nodes.length>=MAX_CAR_NODES||(tri+=triangles(n))>MAX_CAR_TRI){bad=true;return}
   matrices.set(n.matrixWorld.elements,nodes.length*16);nodes.push(n);weights.push(n.morphTargetInfluences?.slice()??null);opacities.push(sources(n).map(m=>m?.opacity??1));
   if(n.name==='OwnerPlate_F')plate=n.matrixWorld.clone()
  })
 }finally{if(inside)jet.setCockpit(true)}
 if(bad||!plate||!nodes.length)return null;
 return {cache,nodes,matrices,weights,opacities,plate,tri}
}
export function startBuild(stage,shot,cams,range){
 if(ready(stage)!==shot.cache)return null;
 const scene=sceneFor(range),frusta=cams.map(cam=>new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)));
 const stack=rootsNear(shot.world,shot.s,shot.car,range).reverse().map(tag=>({n:tag.root,tag}));
 return {scene,frusta,stack,shot,cache:shot.cache,carIndex:0,worldCount:0,worldTri:0,scan:0,terrain:false,road:false,done:false,failed:false,mat:new T.Matrix4(),sphere:new T.Sphere()}
}
// No geometry buffers or textures are copied here. Construct only actual
// nearby mesh wrappers and reuse already warmed cheap materials. Hard caps
// bound both scene draw calls/triangles and CPU visits in a deadline slice.
export function buildStep(b,slack){
 let visited=0,added=0;
 while(!b.done&&!b.failed&&visited++<32&&added<10&&slack()){
  if(b.carIndex<b.shot.nodes.length){
   const i=b.carIndex++,n=b.shot.nodes[i],matrix=b.mat.fromArray(b.shot.matrices,i*16);
   const p=proxy(b.cache,n,matrix,b.shot.weights[i],false,b.shot.opacities[i]);
   if(!p){b.failed=true;break}b.scene.add(p);added++;continue
  }
  if(!b.stack.length||b.scan>=MAX_SCAN||b.worldCount>=MAX_WORLD_NODES||b.worldTri>=MAX_WORLD_TRI){
   b.done=true;if(!b.terrain||!b.road)b.failed=true;break
  }
  b.scan++;const {n,tag}=b.stack.pop();if(!n||!n.visible)continue;enqueueChildren(b.stack,n,tag);
  if(!mesh(n)||n.isInstancedMesh&&(n.count>72||n.morphTexture))continue;
  const bound=n.isInstancedMesh?n.boundingSphere:n.geometry.boundingSphere;
  if(!bound)continue;
  b.sphere.copy(bound).applyMatrix4(n.matrixWorld);
  if(!b.frusta.some(f=>f.intersectsSphere(b.sphere)))continue;
  const tri=triangles(n);if(tri>48000||b.worldTri+tri>MAX_WORLD_TRI)continue;
  const p=proxy(b.cache,n,n.matrixWorld,n.morphTargetInfluences);if(!p)continue;
  b.worldTri+=tri;b.worldCount++;b.scene.add(p);added++;if(tag.terrain)b.terrain=true;if(tag.road)b.road=true
 }
 return b.failed?'failed':b.done?'ready':'building'
}
export function releaseBuild(b){if(b)b.scene.clear()}
