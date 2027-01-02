// Shape replacement only. Physics, spawning and path following belong to the game.
import * as T from 'three';
import {desktopTier} from './desktop-quality.js';
import {makeTrafficHatch} from './moving-hatch.js';
import {parkHatch} from './park-hatch.js';
import {parkMicra} from './park-micra.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/meshopt_decoder.module.js';
import {actorPlates,mask18,mazdaParkingPlate} from './traffic-ru.js';
import {COROLLA_MEASURE,COROLLA_COLORS} from './corolla-spec.js';
import {corollaSignal} from './corolla-signal.js';
import {MAZDA_MEASURE,MAZDA_COLORS} from './mazda-spec.js';
import files from './fleet-index.js';
import {prepareTrafficOccupants,trafficPassenger} from './traffic-occupants.js';
import {prepare,damage} from './traffic-damage.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache=new Map();
// Only the eight re-shaped Camry variants need a new cache key. Other fleet models stay warm.
const xv40R15=new Set(['0','7','9','16','17','22','25','28']);
const c5R16=new Set(['19','21','30']);
const suvR17=new Set(['1','13','24','27']);
const lacR17=new Set(['2','14','23']);
const sevenR17=new Set(['4','20','29']);
const kopekR18=new Set(['12','26','31']);
const pazR18=new Set(['5','6']);
const vectorR18=new Set(['8','11']);
const vmzR18=new Set(['32','33']);
const tramR18=new Set(['tram0','tram1']);
const genericBusR18=new Set(['15']);
const vanR18=new Set(['3','10','18','park3']);
const parkedR18=new Set(['park0','park1','park2']);
const sevenR19=new Set(['4','20','29']);
const park0R19=new Set(['park0']);
const park1R19=new Set(['park1']);
const park2R19=new Set(['park2']);
const r22Traffic=new Set(["19","21","27","30"]);
const url=(id,k)=>new URL('assets/traffic-r4/'+files[id][k]+(String(id)==='36'?'?v=corolla-e180-source-final-16529fe3':String(id)==='35'?'?v=mazda6-rc2-02c1e404':String(id)==='9'||String(id)==='16'?'?v=r107-traffic':String(id)==='5'?'?v=r58-paz65':String(id)==='1'?'?v=r56-lc200':String(id)==='7'?'?v=r56-camry40':String(id)==='6'?'?v=r57-paz30':String(id)==='2'?'?v=r55-nexia':String(id)==='13'?'?v=r55-w463':String(id)==='4'&&Number(k)<2?'?v=r108-fielder-front-grille-r2':String(id)==='4'?'?v=r108-fielder':String(id)==='3'?'?v=r114-van-id3':String(id)==='10'?'?v=r54-panel':String(id)==='27'&&Number(k)===2?'?v=r109-lc100-far-metallic-r1':r22Traffic.has(String(id))?'?v=r22-rc1':park2R19.has(String(id))?'?v=park2-side-normal-r2':String(id)==='park1'&&Number(k)===2?'?v=park1-normal-seam-r2':park1R19.has(String(id))?'?v=r19park1':park0R19.has(String(id))?'?v=r19park0':String(id)==='20'?'?v=r70-vaz20':sevenR19.has(String(id))?'?v=r19seven':parkedR18.has(String(id))?'?v=r18park':String(id)==='18'?'?v=r119-delivery18':vanR18.has(String(id))?'?v=r19x250':genericBusR18.has(String(id))?'?v=r129-bus15':tramR18.has(String(id))?'?v=r18tram':vmzR18.has(String(id))?'?v=r18vmz':String(id)==='8'?'?v=r122-bus8':String(id)==='11'?'?v=r132-route11':vectorR18.has(String(id))?'?v=r20vector':pazR18.has(String(id))?'?v=r20paz':String(id)==='31'&&Number(k)===2?'?v=r68-id31-lod2':kopekR18.has(String(id))?'?v=r18kopek':sevenR17.has(String(id))?'?v=r17seven':String(id)==='14'&&Number(k)===2?'?v=leaf-rear-trim-r1':lacR17.has(String(id))?'?v=r17lac':suvR17.has(String(id))?'?v=r17suv':c5R16.has(String(id))?'?v=r16':String(id)==='17'?'?v=r116-taxi17':String(id)==='0'?'?v=r125-sedan0':xv40R15.has(String(id))?'?v=r15':'?v=r14'),import.meta.url).href;
const mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
// A live mesh borrows geometry and maps from the GLB. Only close bitmap
// sources on final eviction, never on a WebGL context reset.
const residents=new Map(),queue=[];
let active=0;
function trimFleet(){
 let idle=0;
 for(const [name,e] of residents)if(!e.refs&&e.model)idle++;
 for(const [name,e] of residents){
  if(idle<=8)break;
  if(e.refs||!e.model)continue;
  residents.delete(name);idle--;
  const geometries=new Set(),mats=new Set(),textures=new Set(),images=new Set();
  e.model.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);mats.add(o.material)}});
  for(const g of geometries)g.dispose();
  for(const m of mats){
   for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
   m.dispose()
  }
  for(const t of textures){images.add(t.image);t.dispose()}
  for(const image of images)image?.close?.()
 }
}
async function decode(e){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);
 try{
  const response=await fetch(e.name,{signal:abort.signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  const bytes=await response.arrayBuffer();
  if(!e.refs){residents.delete(e.name);e.resolve(null);return}
  const gltf=await loader.parseAsync(bytes,new URL('./',e.name).href);
  e.model=gltf.scene;e.model.updateMatrixWorld(true);e.resolve(e.model);
  trimFleet()
 }catch(error){residents.delete(e.name);e.reject(error)}
 finally{clearTimeout(timer);active--;pump()}
}
function pump(){
 while(active<2&&queue.length){
  const e=queue.shift();
  if(!e.refs){residents.delete(e.name);e.resolve(null);continue}
  active++;decode(e)
 }
}
function borrow(id,k){
 const name=url(id,k);
 let e=residents.get(name);
 if(!e){
  e={name,refs:0};
  e.promise=new Promise((resolve,reject)=>{e.resolve=resolve;e.reject=reject});
  if(k===1||String(id)==='19'&&k===0)queue.unshift(e);else queue.push(e)
 }
 e.refs++;residents.delete(name);residents.set(name,e);pump();
 return {promise:e.promise,release(){if(!--e.refs)trimFleet()}}
}
// Strong desktop only: use a decoded real middle mesh before admission.
const licensedDetail=new Set(['2','4','9','10','14','16','21','22','23','24','25','26','27','28','29','30']);
const decodedDetail=new Map(),detailRetryAt=new Map(),detailPriming=new Map(),detailAdmissionSince=new Map();
const unavailableDetail=Promise.resolve(null);
const detailedBoost=id=>licensedDetail.has(String(id))&&!mobile&&desktopTier===0&&
 (fleetStyle==='high'||fleetStyle==='auto'&&fleetHint===0);
const retryDetail=(id,k)=>performance.now()<(detailRetryAt.get(url(id,k))||0);
const desktopQueue=[];let desktopLoads=0;
async function fetchDesktopModel(name,urgent){
 if(!urgent)return loader.loadAsync(name);
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);
 try{
  const response=await fetch(name,{signal:abort.signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  return await loader.parseAsync(await response.arrayBuffer(),new URL('./',name).href)
 }finally{clearTimeout(timer)}
}
function pumpDesktop(){while(desktopLoads<2&&desktopQueue.length){const job=desktopQueue.shift();desktopLoads++;
 fetchDesktopModel(job.name,job.urgent||job.controlled).then(job.resolve,job.reject).finally(()=>{desktopLoads--;pumpDesktop()})}}
function fetchDesktop(name,urgent,controlled){if(!desktopTier&&!controlled)return fetchDesktopModel(name,urgent);
 return new Promise((resolve,reject)=>{const job={name,urgent,controlled,resolve,reject};if(urgent)desktopQueue.unshift(job);else desktopQueue.push(job);pumpDesktop()})}
function load(id,k){
 const name=url(id,k),tracked=licensedDetail.has(String(id)),controlled=detailedBoost(id)||String(id)==='36';
 if(!cache.has(name))cache.set(name,fetchDesktop(name,String(id)==='19'&&k===(promotedImpreza()?0:1),controlled).then(g=>{
  g.scene.updateMatrixWorld(true);if(tracked)decodedDetail.set(name,g.scene);detailRetryAt.delete(name);if(String(id)==='9'&&k===1)primeCorolla();return g.scene
 }).catch(e=>{cache.delete(name);if(String(id)!=='19')detailRetryAt.set(name,performance.now()+8000);throw e}));return cache.get(name)
}
// Reuse the normal decoded-template cache rather than retaining another asset.
// A broken/missing asset may use the legacy body during a bounded retry window.
function primeDetailed(id,k=1){
 const name=url(id,k);
 if(decodedDetail.has(name))return cache.get(name);
 if(retryDetail(id,k))return unavailableDetail;
 let job=detailPriming.get(name);
 if(!job){
  if(k===1)detailAdmissionSince.set(name,performance.now());
  job=load(id,k).catch(()=>null).finally(()=>{detailPriming.delete(name);detailAdmissionSince.delete(name)});detailPriming.set(name,job)
 }
 return job
}
export function waitFirstDetailedFleet(cars,station,ms=1600){
 const ids=[...new Set(cars.filter(v=>v.active&&Math.abs(v.s-station)<270&&detailedBoost(v.variantId??v.id)).
  sort((a,b)=>Math.abs(a.s-station)-Math.abs(b.s-station)).map(v=>String(v.variantId??v.id)))];
 if(!ids.length)return Promise.resolve();
 let timer;return Promise.race([Promise.all(ids.map(id=>primeDetailed(id))),new Promise(ok=>timer=setTimeout(ok,ms))]).finally(()=>clearTimeout(timer))
}
// One decoded first-view template, shared with the ordinary loader/cache. Do not
// interpret a warm HTTP response as a drawable mesh. Auto uses the startup GPU
// hint, not transient frame-pressure changes, to choose this one hero traffic car.
let fleetStyle='auto',fleetHint=0,imprezaPin=null,imprezaRetryAt=0;
// This optional heavy source is admitted only on strong desktop High. Both
// real middle and far meshes must decode sequentially after the old donor. Constrained profiles never
// request it. One failed pair shares an 8s retry, like the existing fleet.
const corollaStrong=()=>!mobile&&desktopTier===0&&(fleetStyle==='high'||fleetStyle==='auto'&&fleetHint===0);
let corollaPin=null,corollaRetryAt=0;
function primeCorolla(){
 if(!corollaStrong()||!decodedDetail.has(url('9',1)))return null;
 if(corollaPin)return corollaPin;
 if(performance.now()<corollaRetryAt)return null;
 const p=corollaPin={models:[],ready:false,high:null};
 p.promise=load('36',1).then(model=>{p.models[1]=model;return load('36',2)}).then(model=>{p.models[2]=model;p.ready=true;return true}).catch(()=>{
  if(corollaPin===p){corollaPin=null;corollaRetryAt=performance.now()+8000}return false
 });return p
}
export const readyCorolla=()=>!!primeCorolla()?.ready;
function primeCorollaHigh(){
 const p=corollaPin;if(!corollaStrong()||!p?.ready||p.models[0]||p.high||retryDetail('36',0))return;
 p.high=load('36',0).then(model=>p.models[0]=model).catch(()=>null).finally(()=>p.high=null)
}

// A single bounded pin for the optional authored Mazda's same-source LOD1+2.
// No alternate physical or parked placement is admitted until BOTH genuine
// meshes decode. Mobile never requests LOD0. Use the existing shared loader
// and leases/retry window rather than a second texture/asset pipeline.
let mazdaPin=null,mazdaRetryAt=0;
function primeMazda(){
 if(mazdaPin)return mazdaPin;
 if(performance.now()<mazdaRetryAt)return null;
 const p=mazdaPin={models:[],leases:[],ready:false,promise:null,high:null};
 p.promise=Promise.all([1,2].map(k=>{
  const lease=mobile?borrow('35',k):null;if(lease)p.leases.push(lease);
  return (lease?.promise??load('35',k)).then(model=>{
   if(!model)throw Error('optional Mazda decode cancelled');p.models[k]=model;return model
  })
 })).then(()=>{p.ready=true;return true}).catch(()=>{
  for(const lease of p.leases)lease.release();p.leases.length=0;
  if(mazdaPin===p){mazdaPin=null;mazdaRetryAt=performance.now()+8000}
  return false
 });
 return p
}
export const readyMazda=()=>!!primeMazda()?.ready;
function primeMazdaHigh(){
 const p=mazdaPin;if(!p?.ready||mobile||desktopTier!==0||p.models[0]||p.high||retryDetail('35',0))return;
 p.high=load('35',0).then(model=>p.models[0]=model).catch(()=>null).finally(()=>p.high=null)
}

function promotedImpreza(){
 return mobile?fleetStyle==='high':fleetStyle==='high'||fleetStyle==='medium'||fleetStyle==='auto'&&fleetHint===0;
}
function primeImpreza(){
 const k=promotedImpreza()?0:1;
 if(imprezaPin?.k===k)return imprezaPin;
 if(performance.now()<imprezaRetryAt)return null;
 const prev=imprezaPin,lease=mobile?borrow('19',k):null;
 const p=imprezaPin={k,lease,model:null,promise:null};
 prev?.lease?.release();
 p.promise=(lease?.promise??load('19',k)).then(model=>{
  if(imprezaPin===p)p.model=model;
  return model
 }).catch(()=>{
  if(imprezaPin===p){p.lease?.release();imprezaPin=null;imprezaRetryAt=performance.now()+8000}
  return null
 });
 return p
}
export function setFleetDetail(style,hint=desktopTier){
 fleetStyle=style;fleetHint=hint??desktopTier;primeImpreza();primeMazda();primeCorolla()
}
// Wait for ONE model behind the loading screen, in parallel with the world,
// never during driving. On timeout admit this optional actor at its next normal
// spawn only; never place an invisible collider, move, or hide a live actor.
export function waitFirstImpreza(ms=1600){
 const p=primeImpreza();if(!p||p.model)return Promise.resolve(!!p?.model);
 let timer;return Promise.race([p.promise.then(Boolean),new Promise(ok=>timer=setTimeout(()=>ok(false),ms))]).finally(()=>clearTimeout(timer))
}
export function canSpawnFleet(id){
 if(String(id)==='36')return readyCorolla();
 if(String(id)==='35')return readyMazda();
 if(String(id)==='19')return !!primeImpreza()?.model;
 if(!detailedBoost(id)||decodedDetail.has(url(id,1))||retryDetail(id,1))return true;
 primeDetailed(id);
 // Severe stalled fetch/decode must not starve the physical roster forever.
 // Only this exceptional path can admit the original visible collision body.
 return !((performance.now()-(detailAdmissionSince.get(url(id,1))??performance.now()))<12000)
}
function imprezaLevel(d,prior){
 if(promotedImpreza()){
  if(d<=(prior===0?270:240))return 0;
  return d<=(prior===1?365:330)?1:2
 }
 // On constrained profiles retain a real middle mesh at normal city distances;
 // no additional high meshes, and outside this one envelope keep the far LOD.
 return d<=(prior===1?93:75)?1:2
}
// Three's normal scene update walks hidden traffic and every inactive LOD.
// A hidden branch cannot cast a shadow or enter a reflection; when re-enabled,
// force one full transform update so moving wheels/doors and world positions catch up.
function skipHiddenMatrices(root){
 const update=root.updateMatrixWorld;let skipped=false;
 root.updateMatrixWorld=function(force){if(!this.visible){skipped=true;return}
  const refresh=force||skipped;skipped=false;return update.call(this,refresh)}
}
const lamps=/^(?:Headlights|TailLights|IndicatorL|IndicatorR)$/;
// Some R6 lamps combine their two lenses in one mesh without indicator
// materials. Reserve the outside of each actual lens. No new geometry,
// draw calls or spot lights. Quantized positions are in mesh-local units.
function signalSection(mesh,turn,redLensOnly=false){
 const g=mesh.geometry,m=mesh.material;
 if(!g.boundingBox)g.computeBoundingBox();
 const {min,max}=g.boundingBox;
 const center=(min.x+max.x)*.5,radius=(max.x-min.x)*.5;
 if(!(radius>0))return;
 const direction=mesh.matrixWorld.elements[0]<0?-1:1;
 const lens=new T.Vector2(center,direction/radius);
 m.onBeforeCompile=shader=>{
  shader.uniforms.lensSpan={value:lens};
  shader.uniforms.flashSide=turn;
  shader.vertexShader='uniform vec2 lensSpan; varying float lensX;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nlensX=(position.x-lensSpan.x)*lensSpan.y;');
  shader.fragmentShader='uniform float flashSide; varying float lensX;\n'+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',`#include <emissivemap_fragment>${redLensOnly?`
    #ifdef USE_EMISSIVEMAP
    // Existing Mazda rear atlas has clear chambers as well as red lenses.
    // Reuse the sampled texture; neutral glass is not a brake/tail emitter.
    float redLensChroma=(emissiveColor.r-max(emissiveColor.g,emissiveColor.b))/max(emissiveColor.r,.0001);
    totalEmissiveRadiance*=smoothstep(.20,.45,redLensChroma);
    #endif`:''}
    float amber=smoothstep(.845,.862,lensX*flashSide);
    totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(2.75,.80,.015),amber);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.21,.012),amber);`);
 };
 m.customProgramCacheKey=()=>redLensOnly?'integrated-lens-mazda-red-mask-r1':'integrated-lens-r6'
}
// Some R6 models have side repeaters but no signal visible through
// one end of the body. Use the outer section of the paired lens there.
// Do not hide the original side repeaters or add any new draw calls.
const combined=new Set(['0','2','7','17']);
const frontOnly=new Set(['8','11','12','15','31']);
const rearOnly=new Set(['13']);
const classic=new Set(['12','31']);
function excludeBadge(n){
 // The right indicator material on the small saloon includes a centre
 // badge. Position attributes here are quantized in mesh-local units.
 const m=n.material,e=n.matrixWorld.elements;
 const axis=new T.Vector4(e[0],e[4],e[8],e[12]);
 m.onBeforeCompile=shader=>{
  shader.uniforms.signalAxis={value:axis};
  shader.vertexShader='uniform vec4 signalAxis; varying float unitX;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nunitX=dot(signalAxis,vec4(position,1.));');
  shader.fragmentShader='varying float unitX;\n'+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(unitX < .23)totalEmissiveRadiance=vec3(.04,.012,0.);')
 };
 m.customProgramCacheKey=()=>'saloon-outer-r13'
}
function instantiate(template,id,level){
 const body=template.clone(true),wheels=[],doors=[],lights=[],skins=[],privateMats=new Map(),collectors=[],paints=id==='35'?[]:null,corolla=id==='36'?{paints:[],turn:{value:0}}:null;
 body.updateMatrixWorld(true);body.traverse(n=>{
  if((corolla?/^Wheel_(?:FL|FR|RL|RR)$/:/^Wheel_/).test(n.name)){
   // Steering about the vertical kingpin precedes spin about the wheel axle.
   if(n.name==='Wheel_FL'||n.name==='Wheel_FR')n.rotation.order='YXZ';
   wheels.push(n)
  }
  if(/^Door_/.test(n.name))doors.push(n);
  if(/^Collector_/.test(n.name))collectors.push(n);
  if(!n.isMesh)return;
  n.castShadow=!n.material.transparent;n.receiveShadow=true;n.userData.keep=true;
  if(id==='18'&&n.material.name==='Trim')n.geometry=mask18(n.geometry,level);
  if(n.material.name==='Paint'){
   if(paints){n.material=n.material.clone();paints.push(n.material)}
   if(corolla){n.material=n.material.clone();corolla.paints.push(n.material)}
   skins.push([n,n.geometry,n.matrixWorld.clone()])
  }
  // Keep the original dark mounting frame; only the authored white blank is replaced.
  if(corolla&&n.material.name==='Material.010'&&/^(?:PlateFront|PlateRear)$/.test(n.parent?.name||''))n.visible=false;
  if(corolla)corollaSignal(n,corolla.turn);

  if(lamps.test(n.material.name)){
   if(!privateMats.has(n.material)){const m=n.material.clone();m.emissive.set(m.name==='Headlights'?0xfff1d0:m.name==='TailLights'?0xec2212:0xff9300);privateMats.set(n.material,m);lights.push(m)}
   n.material=privateMats.get(n.material)
  }
 });
 let flash=null;
 const both=!corolla&&(lights.length===2||combined.has(id));
 const front=both||frontOnly.has(id),back=both||rearOnly.has(id);
 if(front||back){
  flash={value:0};
  body.traverse(n=>{
   if(!n.isMesh||!lights.includes(n.material))return;
   const name=n.material.name;
   if((front&&name==='Headlights')||(back&&name==='TailLights'))signalSection(n,flash,id==='35'&&name==='TailLights');
   if(name==='IndicatorR'&&classic.has(id))excludeBadge(n)
  })
 }
 skipHiddenMatrices(body);
 return {body,wheels,doors,lights,skins,collectors,flash,dents:null,...(paints?{paints}:{}),...(corolla?{corolla}:{})}
}
function setHits(v,marks,length,width){
 if(v.dents===marks)return;v.dents=marks;
 const hits=(marks||[]).slice(-4).filter(m=>m.impact>=1.7).map(m=>prepare(m,width,length));
 for(const [mesh,src,mat] of v.skins){
  if(mesh.geometry!==src){mesh.geometry.dispose();mesh.geometry=src}
  if(!hits.length)continue;
  const result=damage(src,hits,mat);if(result)mesh.geometry=result
 }
}
// Mint's moving and parked variants share the same real GLB URL. Keep a
// fetched/decoded mobile rejection across streamed sector and actor lifetimes.
// One tracked promise per resident request; null means cancelled, not failed.
const mintMobileJobs=new WeakMap();
function borrowMint(id,k){
 const lease=borrow(id,k);let promise=mintMobileJobs.get(lease.promise);
 if(!promise){const name=url(id,k);promise=lease.promise.then(model=>{if(model)detailRetryAt.delete(name);return model},error=>{detailRetryAt.set(name,performance.now()+8000);throw error});mintMobileJobs.set(lease.promise,promise)}
 return {promise,release:lease.release}
}
const mintRetry=k=>mobile&&retryDetail('park4',k);
export function mintTraffic(contactShadow){return makeTrafficHatch(contactShadow,k=>load('park4',k),k=>borrowMint('park4',k),mobile,()=>desktopTier,mintRetry)}
export function attachFleet(root,id,{wire=false}={}){
 id=String(id);if(!files[id])return root;
 const original=root.children.slice(),versions=[],pending=new Map(),data=root.userData;
 // Per-actor backoff only for a failed Subaru target mesh. Its decoded
 // admission template remains drawable while that existing LOD retries.
 const setPlate=actorPlates(root,id);
 const heroRetry=id==='19'?[]:null;
 const wireNames=['Штанга','Трос штангоуловителя','Sliding shoe'];
 skipHiddenMatrices(root);for(const child of original)if(child.children.length)skipHiddenMatrices(child);
 data.fleetLoading=true;
 const hooks={...data};let wanted=-1,live=null,meters=0,open=0,lighting=[false,true,0,false],marks=null;
 // One emitter update on state changes or LOD swaps. Brakes and turn signals
 // remain independent of reduced daytime intensity. No per-vehicle lights.
 function applyLamps(){
  const [brake,low,turn,running]=lighting;
  if(live.flash)live.flash.value=Math.sign(turn||0);
  if(live.corolla)live.corolla.turn.value=Math.sign(turn||0);
  for(const m of live.lights){
   if(m.name==='TailLights')m.emissiveIntensity=brake?2.45:low?.27:running?.22:.06;
   else if(m.name==='Headlights')m.emissiveIntensity=low?1.62:running?.92:.145;
   else m.emissiveIntensity=(m.name==='IndicatorL'?turn<0:turn>0)?2.75:.04
  }
 }
 // Physical controllers already expose the rack angle. Path-following traffic instead
 // supplies consecutive headings: tan(steer)=wheelbase*curvature. No path queries.
 const fallbackWheels=root.getObjectByName('Moving wheels');
 const mx=new T.Matrix4(),yaw=new T.Matrix4();
 let prevMeters=NaN,prevHeading=0,centerSteer=0,leftYaw=0,rightYaw=0;
 function rack(m,car){
  if(!car)return; // rail bogies never steer like a road axle
  const h=car.h,base=car.base;
  if(!Number.isFinite(h)||!(base>0))return;
  const ds=m-prevMeters,delta=h-prevHeading;
  const dh=Math.abs(delta)<=Math.PI?delta:Math.atan2(Math.sin(delta),Math.cos(delta));
  let a=centerSteer;
  if((car.dynamic||car.street)&&Number.isFinite(car.steer))a=car.steer;
  else if(!Number.isFinite(ds)||ds<-.02||ds>12||Math.abs(dh)>.8)a=0;
  else if(Math.abs(ds)>.0005){
   const wanted=Math.atan(base*dh/ds);
   a+=(Math.max(-.56,Math.min(.56,wanted))-a)*(-Math.expm1(-Math.abs(ds)/.55));
  }
  prevMeters=m;prevHeading=h;a=Math.max(-.56,Math.min(.56,a));
  if(Math.abs(a)<.00015)a=0;
  if(a===centerSteer)return;
  centerSteer=a;
  // Approximate half track (vehicle width minus the tyre inset). Positive dynamics
  // steering is a right turn; the visual nose is -Z, hence a negative Three yaw.
  const tan=Math.tan(a),halfTrack=id==='36'?COROLLA_MEASURE.halfTrack:id==='35'?MAZDA_MEASURE.halfTrack:Math.max(.35,(data.width||1.8)*.5-.12);
  leftYaw=-Math.atan2(tan,1+halfTrack/base*tan);
  rightYaw=-Math.atan2(tan,1-halfTrack/base*tan);
 }
 function poseWheels(){
  for(const w of live.wheels){
   const a=w.name==='Wheel_FL'?leftYaw:w.name==='Wheel_FR'?rightYaw:0;
   const spin=-meters/(w.userData.rollingRadiusM||w.position.y||.32);
   if(w.rotation.y!==a||w.rotation.x!==spin)w.rotation.set(spin,a,0,w.rotation.order);
  }
 }
 function fallbackPose(){
  hooks.setTravel?.(meters);
  if(!fallbackWheels?.isInstancedMesh||(!leftYaw&&!rightYaw))return;
  for(let i=0;i<2;i++){
   fallbackWheels.getMatrixAt(i,mx);
   const x=mx.elements[12],y=mx.elements[13],z=mx.elements[14];
   mx.premultiply(yaw.makeRotationY(i?rightYaw:leftYaw)).setPosition(x,y,z);
   fallbackWheels.setMatrixAt(i,mx);
  }
  fallbackWheels.instanceMatrix.needsUpdate=true;
 }
 function keepState(){
  poseWheels();
  for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*open*1.22;
  applyLamps()
  setHits(live,marks,data.length||12,data.width||2.5);
 }
 let cabinDistance=Infinity,passengerSeat=true,passengerActor=NaN,passengerService=NaN,passengerFactor=NaN;
 function updatePassenger(car){
  if(id!=='26'||!car||passengerActor===car.id&&passengerService===car.service&&passengerFactor===car.factor)return;
  const seat=trafficPassenger(car);if(seat===null)return;
  passengerActor=car.id;passengerService=car.service;passengerFactor=car.factor;
  passengerSeat=seat;live?.occupants?.setPassenger(seat)
 }
 function updateCabin(d){cabinDistance=d;live?.occupants?.update(d,mobile||desktopTier===2)}
 function show(k,bridge=false){
  if(k!==wanted&&!bridge||!versions[k]||live===versions[k])return;
  if(live){live.occupants?.show(false);live.body.visible=false;live.body.matrixWorldAutoUpdate=false;}
  for(const n of original)if(n.name!=='Contact'&&!(wire&&wireNames.includes(n.name)))n.visible=false;
  live=versions[k];setPlate(k);data.fleetLoading=false;live.body.matrixWorldAutoUpdate=true;live.body.visible=true;data.fleetLOD=k;data.fleetId=id;
  if(id==='35')for(const paint of live.paints)paint.color.setHex(data.mazdaPaint??MAZDA_COLORS[0]);
  if(live.corolla)for(const m of live.corolla.paints)m.color.setHex(data.corollaPaint??COROLLA_COLORS[0]);
  keepState()
  if(k<2&&!live.occupantsPrepared){live.occupantsPrepared=true;live.occupants=prepareTrafficOccupants(live.body,id,passengerSeat)}
  if(id==='26')live.occupants?.setPassenger(passengerSeat);
  live.occupants?.update(cabinDistance,mobile||desktopTier===2)
 }
 function installDesktop(k,template){
  if(versions[k])return;
  const v=instantiate(template,id,k);if(wire)for(const o of v.collectors)o.visible=false;
  versions[k]=v;v.body.name='fleet-r4/'+id+'/LOD'+k;v.body.visible=false;root.add(v.body)
 }
 // Strong desktop road actors: preserve the old near tier, promote only middle LOD at distance.
 const roadActor=/^\d+$/.test(id)&&id!=='19';
 function distance(d,speed=0){
  updateCabin(d);
  const high=roadActor&&desktopTier===0&&(fleetStyle==='high'||fleetStyle==='auto'&&fleetHint===0);
  const lead=high?Math.min(96,Math.abs(speed||0)*2):0;
  const promoted=id==='19'&&promotedImpreza(),boost=detailedBoost(id);
  const k=id==='19'?imprezaLevel(d,wanted):high?(d<(wanted===0?26:24)?0:d<(wanted===1?245:220)+lead*.5?1:2):desktopTier===2?(d<(wanted===1?20:14)?1:2):desktopTier===1?(d<(wanted===1?39:28)?1:2):wanted===0&&d<26?0:wanted===1&&d>21&&d<79?1:wanted===2&&d>69?2:d<24?0:d<75?1:2;
  if(id==='36'&&corollaPin?.ready){
   // A previous High admission remains genuinely drawable through a preset
   // change. Use already-decoded fine/far tiers; do not request new High assets.
   const strong=corollaStrong(),q=strong?k:d<(wanted===1?39:28)?1:2;
   // At speed, decode the same authored near body before crossing the unchanged 24 m tier.
   if(strong&&q===1&&lead>0&&d<24+lead)primeCorollaHigh();
   wanted=q;if(versions[q]){show(q);return}
   const t=corollaPin.models[q];if(t){installDesktop(q,t);show(q);return}
   if(!live){installDesktop(1,corollaPin.models[1]);show(1,true)}
   if(q===0)primeCorollaHigh();return
  }
  // Begin the next mesh download before crossing an LOD boundary.
  // Keep the outgoing car and its marks until the correctly posed mesh exists.
  if(promoted&&k===2&&d<390&&!versions[1]&&!pending.has(1))load(id,1).catch(()=>{});
  if(boost){
   if(k===2&&d<320+lead&&!versions[1]&&!pending.has(1))primeDetailed(id);
   if(k===1&&d<90&&!versions[0]&&!pending.has(0))primeDetailed(id,0)
  }else{
   if(id!=='19'&&!desktopTier&&k===2&&d<(high?320+lead:94)&&!versions[1]&&!pending.has(1)&&!retryDetail(id,1))load(id,1).catch(()=>{});
   if(id!=='19'&&!desktopTier&&k===1&&d<34&&!versions[0]&&!pending.has(0)&&!retryDetail(id,0))load(id,0).catch(()=>{})
  }
  wanted=k;if(versions[k]){show(k);return}
  if(id==='35'&&mazdaPin?.ready){
   const model=mazdaPin.models[k];
   if(model){installDesktop(k,model);show(k);return}
   // High0 may still be cold; retain the exact same authored car at LOD1.
   if(!live){const pk=1;installDesktop(pk,mazdaPin.models[pk]);show(pk,true)}
   if(k===0)primeMazdaHigh()
  }
  if(boost){
   const ready=decodedDetail.get(url(id,k));
   if(ready){installDesktop(k,ready);show(k);return}
   // Real middle body bridges asynchronous far/high. Never hide a live collider.
   const middle=decodedDetail.get(url(id,1));
   if(!live&&middle){installDesktop(1,middle);show(1,true)}
   // A cold approach can cross 220 m before the far mesh finishes.
   // Use that installed body while the requested mesh is still in flight.
   else if(!live&&versions[2])show(2,true)
   if(retryDetail(id,k))return
  }
  // Camry ID 0 can cross the middle threshold before LOD2 arrives.
  if(high&&id==='0'&&k===1&&!live&&versions[2])show(2,true);
  if(heroRetry&&imprezaPin?.model&&(imprezaPin.k===k||!live)){
   // The exact Subaru is already decoded before simulated admission. First
   // sight may be in the middle or far band; don't wait on that second mesh
   // with fleetLoading=true and the unrelated procedural body exposed.
   const pin=imprezaPin.k;installDesktop(pin,imprezaPin.model);show(pin,pin!==k);
   if(pin===k)return
  }
  // Ordinary desktop actors share one GLB retry window. Retain the old or
  // procedural body until recovery; prefetch and recycled actors obey it too.
  if(pending.has(k)||heroRetry&&performance.now()<(heroRetry[k]||0)||!heroRetry&&retryDetail(id,k))return;
  pending.set(k,load(id,k).then(template=>{
   if(versions[k])return; // shared warm slot can mount before this promise callback
   installDesktop(k,template);show(k)
  }).catch(e=>{if(heroRetry)heroRetry[k]=performance.now()+8000;if(wanted===k)data.fleetLoading=false;console.warn('Traffic model unavailable',id,k,e.message)}).finally(()=>{pending.delete(k)}));
 }
 if(mobile){
  // Keep the outgoing LOD (including dents) until the replacement is posed.
  const visible=original.map(o=>o.visible);
  let request=null,retryAt=0,previousLights=null;
  function discard(replacing=false){
   // A new LOD acquires its shader on first draw, after the old body leaves.
   // Bridge that gap with just the preceding slot's private lamp materials.
   // Never retain the old body or a GLB lease. Release both sets on exit.
   if(previousLights){
    for(const m of previousLights)m.dispose();
    previousLights=null
   }
   if(!live)return;
   live.occupants?.dispose();live.body.removeFromParent();
   for(const [mesh,src] of live.skins)if(mesh.geometry!==src)mesh.geometry.dispose();
   for(const paint of live.paints??[])paint.dispose();
   if(replacing)previousLights=live.lights;
   else for(const m of live.lights)m.dispose();
   live.lease.release();versions[data.fleetLOD]=null;live=null
  }
  data.releaseFleet=()=>{
   if(wanted<0)return;
   request?.release();request=null;pending.clear();discard();wanted=-1;
   data.fleetLoading=true;delete data.fleetLOD;delete data.fleetId;
   setPlate(-1);original.forEach((o,i)=>o.visible=visible[i]);hooks.setDents?.(null)
  };
  data.setDistance=d=>{
   updateCabin(d);
   setPlate.distance?.(d);if(!live)hooks.setDistance?.(d);
   const k=id==='19'?imprezaLevel(d,wanted):d<(wanted===1?43:36)?1:2;
   if(wanted!==k){request?.release();request=null;pending.clear();wanted=k;retryAt=0}
   if(request||data.fleetLOD===k||performance.now()<retryAt||(id!=='19'&&retryDetail(id,k)))return;
   if(id==='35'&&mazdaPin?.ready&&mazdaPin.models[k]){
    const v=instantiate(mazdaPin.models[k],id,k);v.lease=borrow(id,k);
    discard(true);hooks.setDents?.(null);versions[k]=v;v.body.name='fleet-r4/'+id+'/LOD'+k;
    root.add(v.body);show(k);return
   }
   if(id==='19'&&!live&&imprezaPin?.model&&imprezaPin.k!==k){
    // Share the already-decoded pinned asset, not a second download. This
    // short-lived visual lease follows normal mobile discard/release rules.
    const pk=imprezaPin.k,bridge=instantiate(imprezaPin.model,id,pk);
    bridge.lease=borrow(id,pk);versions[pk]=bridge;bridge.body.name='fleet-r4/'+id+'/LOD'+pk;
    root.add(bridge.body);show(pk,true)
   }
   const lease=request=borrow(id,k);
   const mount=model=>{
    if(request!==lease)return;
    const v=instantiate(model,id,k);
    if(wire)for(const o of v.collectors)o.visible=false;
    discard(true);hooks.setDents?.(null);
    versions[k]=v;v.lease=lease;v.body.name='fleet-r4/'+id+'/LOD'+k;
    root.add(v.body);show(k);request=null;pending.clear()
   };
   if(id==='19'&&imprezaPin?.k===k&&imprezaPin.model){mount(imprezaPin.model);return}
   // A real failed ordinary mobile GLB has the same URL after a tier switch
   // or stream recycle. Keep its existing 8 s window across those lifetimes;
   // a different tier may still load, and the outgoing native body stays visible.
   // Record only the fetched/decoded asset rejection here, even if its old
   // actor has switched bands. Do not retry a partially mounted body globally.
   const ready=id==='19'?lease.promise:lease.promise.then(model=>{
    if(model)detailRetryAt.delete(url(id,k));return model
   },error=>{detailRetryAt.set(url(id,k),performance.now()+8000);throw error});
   pending.set(k,ready.then(mount).catch(error=>{
    if(request!==lease)return;
    lease.release();request=null;pending.clear();data.fleetLoading=false;
    retryAt=performance.now()+8000;
    console.warn('Traffic model unavailable',id,k,error.message)
   }))
  }
 }else data.setDistance=(d,speed)=>{setPlate.distance?.(d);if(!live)hooks.setDistance?.(d);distance(d,speed)};
 if(id==='35')data.setPaint=color=>{
  if(data.mazdaPaint===color)return;data.mazdaPaint=color;
  for(const v of versions)if(v?.paints)for(const m of v.paints)m.color.setHex(color)
 };
 if(id==='36')data.setCorollaPaint=color=>{
  if(data.corollaPaint===color)return;data.corollaPaint=color;
  for(const v of versions)if(v?.corolla)for(const m of v.corolla.paints)m.color.setHex(color)
 };
 data.firstFleet=()=>live?null:pending.get(wanted);
 data.setTravel=(m,car)=>{meters=m;updatePassenger(car);rack(m,car);if(live)poseWheels();else fallbackPose()};
 data.setDoor=o=>{open=o;if(live)for(const d of live.doors)d.rotation.y=(d.name.endsWith('_A')?-1:1)*o*1.22;else hooks.setDoor?.(o)};
 data.setLights=(b,on,t,run=false)=>{
  if(live&&lighting[0]===b&&lighting[1]===on&&lighting[2]===t&&lighting[3]===run)return;
  lighting[0]=b;lighting[1]=on;lighting[2]=t;lighting[3]=run;
  if(live)applyLamps();else hooks.setLights?.(b,on,t,run)
 };
 data.setDents=next=>{marks=next??null;if(live)setHits(live,marks,data.length||12,data.width||2.5);else hooks.setDents?.(next)};
 return root
}
// Optional, exactly two measured dry-fit existing row slots use the same
// ready textured source as the moving Mazda. No generic parked LOD change.
export function parkMazda(parent,items){
 if(!items.length)return;
 const p=mazdaPin;if(!p?.ready)throw Error('Mazda parking selected without decoded source');
 const point=new T.Vector3(),eye=new T.Vector3();
 for(const row of items){
  const root=new T.LOD();root.name='Parked · Mazda6 35';root.matrixAutoUpdate=false;
  root.matrix.copy(row.matrix);root.matrixWorldNeedsUpdate=true;parent.add(root);
  const versions=[],privatePaint=[],plate=mazdaParkingPlate(root,row.matrix);
  let live=-1,disposed=false;
  function show(k){
   if(k===live)return;
   if(!versions[k]){
    const model=p.models[k];if(!model)return;
    const body=model.clone(true);body.name='Parked traffic/35/LOD'+k;body.traverse(n=>{
     if(!n.isMesh)return;n.userData.keep=true;n.receiveShadow=true;n.castShadow=!mobile&&!desktopTier&&k===0;
     if(n.material.name==='Paint'){n.material=n.material.clone();n.material.color.setHex(row.tint);privatePaint.push(n.material)}
    });
    versions[k]=body;root.add(body);body.updateWorldMatrix(true,true)
   }
   for(let i=0;i<versions.length;i++)if(versions[i])versions[i].visible=i===k;
   live=k
  }
  show(2);plate.set(2,Infinity);
  root.update=function(camera){
   if(disposed)return;root.getWorldPosition(point);camera.getWorldPosition(eye);const d=point.distanceTo(eye);
   const high=!mobile&&desktopTier===0;
   // Reuse High parking's speed lookahead for the already-authorized Mazda near source.
   // Keep the existing drawn LOD boundaries and shared retry/cache lease unchanged.
   const lead=high?Math.max(0,Math.min(96,camera.userData.parkLead||0)):0;
   if(lead&&d>=24&&d<24+lead&&!p.models[0])primeMazdaHigh();
   let k=high?(d<(live===0?28:24)?0:d<(live===1?238:220)?1:2):
    mobile||desktopTier===2?(d<(live===1?17:14)?1:2):(d<(live===1?36:28)?1:2);
   if(k===0&&!p.models[0]){primeMazdaHigh();k=1}
   show(k);plate.set(live,d)
  };
  root.updateWorldMatrix(true,false);
  const cleanup=()=>{if(disposed)return;disposed=true;for(const m of privatePaint)m.dispose();plate.dispose();
   root.removeEventListener('sector-dispose',cleanup);root.removeEventListener('removed',cleanup)};
  root.addEventListener('sector-dispose',cleanup);root.addEventListener('removed',cleanup)
 }
}
// Parked rows keep instancing. Shared GLB meshes are baked once per tier;
// instance matrices and colours vary per bay. Preserve the native plate batch.
export function parkFleet(parent,placements,fallback){
 const hatch=placements.filter(v=>v.style===4);if(hatch.length)parkHatch(parent,hatch,load,borrowMint,mobile,mintRetry);
 const micra=placements.filter(v=>v.style===5);if(micra.length)parkMicra(parent,micra,load,borrow,mobile);
 const temp=new T.Matrix4();let gone=false;const own=new Set(),leases=[];
 function releaseParkingLease(lease){
  const at=leases.indexOf(lease);if(at>=0){leases.splice(at,1);lease.release()}
 }
 function dispose(){
  if(gone)return;
  gone=true;for(const m of own)m.dispose();
  for(const lease of leases)lease.release();leases.length=0;
  parent.removeEventListener('removed',dispose)
 }
 parent.addEventListener('sector-dispose',dispose);
 parent.addEventListener('removed',dispose);
 for(let id=0;id<4;id++){
  const items=placements.filter(v=>v.style===id);if(!items.length)continue;
  const lod=new T.LOD(),centre=lod.position;let radius=0;
  for(const v of items)centre.add(new T.Vector3().setFromMatrixPosition(v.matrix));centre.divideScalar(items.length);
  for(const v of items)radius=Math.max(radius,new T.Vector3().setFromMatrixPosition(v.matrix).distanceTo(centre));
  parent.add(lod);
  const lazy=[],groups=[];
  for(const k of mobile?[2]:[2,1,0]){
   const group=new T.Group();lod.addLevel(group,mobile||k===0?0:k===1?18+radius*.3:43+radius,.1);
   const proxy=k===2&&fallback?fallback(id,items,centre):[];
   if(proxy.length)group.userData.coldParking=proxy;for(const mesh of proxy){own.add(mesh);group.add(mesh)}
   groups[k]=group;
   const start=()=>{if(gone||retryDetail('park'+id,k))return;lazy[k]=null;
    const lease=mobile?borrow('park'+id,k):null;
    if(lease)leases.push(lease);
    const request=lease?.promise??load('park'+id,k);
    // A mobile parking sector kept the cheap preview forever after one failed GLB.
    // Release that rejected lease, share the URL's 8 s retry window across sectors,
    // and only rearm the same LOD2 while the existing sector is still visible.
    // The desktop load/rearm path remains unchanged; do not retry partial mounting.
    const ready=mobile?request.catch(error=>{
     detailRetryAt.set(url('park'+id,k),performance.now()+8000);
     releaseParkingLease(lease);if(!gone)lazy[k]=start;throw error
    }):request.catch(error=>{if(!gone)lazy[k]=start;throw error});
    ready.then(model=>{if(gone||!model)return;let plugged=0;model.traverse(mesh=>{
    if(!mesh.isMesh||mesh.material.name.includes('Dynamic_Parking_Plate'))return;
    const batch=new T.InstancedMesh(mesh.geometry,mesh.material,items.length);batch.name='fleet-r4/park'+id+'/LOD'+k;
    batch.userData.keep=true;batch.castShadow=k===0&&!mesh.material.transparent;batch.receiveShadow=true;
    items.forEach((v,i)=>{temp.copy(v.matrix);temp.elements[12]-=centre.x;temp.elements[13]-=centre.y;temp.elements[14]-=centre.z;
     batch.setMatrixAt(i,temp.multiply(mesh.matrixWorld));if(mesh.material.name==='Paint')batch.setColorAt(i,new T.Color(v.tint))});
    batch.computeBoundingSphere();group.add(batch);own.add(batch);plugged++
   });
   if(plugged){if(mobile)detailRetryAt.delete(url('park'+id,k));delete group.userData.coldParking;for(const mesh of proxy){group.remove(mesh);own.delete(mesh);mesh.dispose()}}
   }).catch(e=>console.warn('Parking model unavailable',id,k,e.message))};
   lazy[k]=start;if(!desktopTier||mobile||k===2)start()
  }
  if(mobile){const update=lod.update;
   lod.update=function(camera){lazy[2]?.();update.call(this,camera)}
  }
  if(!mobile){const update=lod.update,point=new T.Vector3(),eye=new T.Vector3();
   lod.update=function(camera){
    const bridge=groups[2].userData.coldParking;if(bridge){this.getWorldPosition(point);camera.getWorldPosition(eye);for(const mesh of bridge)mesh.userData.parkBridgeDistance?.(Math.max(0,point.distanceTo(eye)-radius))}
    if(!desktopTier){for(const start of lazy)start?.();update.call(this,camera);
     // A native THREE.LOD can select an empty asynchronously-loading group. Keep showing
     // the nearest *ready* lower detail. This is only a visibility swap: no extra GLB request.
     const selected=groups.findIndex(g=>g.visible);if(selected>=0&&!groups[selected].children.length){
       const show=groups[1].children.length&&selected===0?1:groups[2].children.length?2:groups[0].children.length?0:1;
       groups.forEach((g,k)=>g.visible=k===show)
     }return}
    this.getWorldPosition(point);camera.getWorldPosition(eye);
    const distance=point.distanceTo(eye),target=desktopTier===1&&distance<22+radius*.3?1:2;
    lazy[target]?.();const chosen=groups[target]?.children.length?target:2;
    groups.forEach((g,k)=>g.visible=k===chosen)
   }
  }
 }
}
