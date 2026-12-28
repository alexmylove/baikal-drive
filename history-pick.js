import * as T from 'three';
import {hKey} from './history-tags.js';
// Candidate geometry is genuinely rendered geometry, not approximate spheres.
// Spheres are only the broad phase. Exact triangles decide final hit position.
const ray=new T.Raycaster(),ndc=new T.Vector2(),sphere=new T.Sphere(),v=new T.Vector3(),hits=[];
const surface=new T.MeshBasicMaterial({side:T.DoubleSide}),depthMat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,blending:T.NoBlending,side:T.DoubleSide});
function crop(owner,start,count){
 const g=owner.geometry,ids=g.index.array.subarray(start,start+count),pos=g.attributes.position;
 // Both CPU builders issue vertices in face order. Compact copies keep GPU
 // residency, bounds and triangle raycasts proportional to this landmark.
 let min=Infinity,max=-Infinity;for(let i=0;i<ids.length;i++){min=Math.min(min,ids[i]);max=Math.max(max,ids[i])}
 const arr=new Float32Array((max-min+1)*3),ind=new (max-min>65535?Uint32Array:Uint16Array)(ids.length);
 for(let i=min;i<=max;i++){const j=(i-min)*3;arr[j]=pos.getX(i);arr[j+1]=pos.getY(i);arr[j+2]=pos.getZ(i)}
 for(let i=0;i<ids.length;i++)ind[i]=ids[i]-min;
 const child=new T.BufferGeometry();child.setAttribute('position',new T.BufferAttribute(arr,3));child.setIndex(new T.BufferAttribute(ind,1));child.computeBoundingSphere();child.computeBoundingBox();return child
}
function structure(node){
 const rows=[],owned=[];let gone=false;
 function add(obj,id,span){
  if(!id||!obj.geometry?.attributes.position)return;
  rows.push({owner:obj,id,span,proxy:null})
 }
 function visit(obj,inherited){
  const k=obj.userData.historyId||inherited;
  if(obj.isMesh&&!obj.isInstancedMesh){
   if(k)add(obj,k,null);else for(const [id,a,n] of obj.geometry?.userData.hRanges||[])add(obj,id,[a,n])
  }
  for(const c of obj.children)visit(c,k)
 }
 visit(node,null);
 function dispose(){
  if(gone)return;gone=true;
  for(const geo of owned)geo.dispose();for(const e of rows)e.proxy=null;
  rows.length=0;owned.length=0;node.removeEventListener('sector-dispose',dispose);
  node.removeEventListener('removed',dispose)
 }
 node.addEventListener('sector-dispose',dispose);node.addEventListener('removed',dispose);
 return {rows,owned}
}
function isVisible(o){for(;o;o=o.parent)if(!o.visible)return false;return true}
const vertex='varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
const probeVert='uniform vec3 pos;uniform vec2 pixel;void main(){gl_Position=vec4(pos.xy+position.xy*pixel,pos.z,1.);}';
const probeFrag='uniform bool film;uniform sampler2D mainDepth;uniform vec2 resolution;uniform float selectedZ;void main(){if(film && selectedZ>texture2D(mainDepth,gl_FragCoord.xy/resolution).r+.00000025)discard;gl_FragColor=vec4(0.);}';
const borderFrag=`
#include <packing>
varying vec2 coord;uniform sampler2D mask,mainDepth;uniform vec2 stepPx;uniform bool film;
float z(vec2 uv){return unpackRGBAToDepth(texture2D(mask,uv));}
void main(){
 float center=z(coord),l=z(coord-vec2(stepPx.x,0.)),r=z(coord+vec2(stepPx.x,0.)),b=z(coord-vec2(0.,stepPx.y)),t=z(coord+vec2(0.,stepPx.y));
 float nearest=min(min(l,r),min(t,b)),furthest=max(max(l,r),max(t,b));bool inside=center<.99999;
 if((inside&&furthest<.99999)||(!inside&&nearest>=.99999))discard;
 float surfaceZ=inside?center:nearest;
 if(film&&surfaceZ>texture2D(mainDepth,coord).r+.0000013)discard;
 // A dark outer and pale lime inner stroke stay readable over snow and night.
 gl_FragDepth=clamp(surfaceZ-.000001,0.,1.);gl_FragColor=inside?vec4(.85,.98,.44,.96):vec4(.04,.12,.08,.82);
}`;
function fullscreen(mat){
 const s=new T.Scene(),m=new T.Mesh(new T.PlaneGeometry(2,2),mat);m.frustumCulled=false;s.add(m);return s
}
const filter=T.NearestFilter;
export class HistoryPicker{
 constructor(stage,items){
  this.stage=stage;this.items=items;this.cache=new WeakMap();this.mode='';this.pass=0;this.picks=0;this.queries=0;this.lastPickMs=0;this.peakPickMs=0;
  this.screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.proxyScene=new T.Scene();this.proxyScene.overrideMaterial=depthMat;
  const u=this.probeU={pos:{value:new T.Vector3()},pixel:{value:new T.Vector2()},resolution:{value:new T.Vector2()},film:{value:false},mainDepth:{value:null},selectedZ:{value:0}};
  this.probeMat=new T.ShaderMaterial({vertexShader:probeVert,fragmentShader:probeFrag,uniforms:u,depthTest:true,depthWrite:false,colorWrite:false});
  this.probeQuad=fullscreen(this.probeMat);this.query=null;
  const ou=this.edgeU={mask:{value:null},mainDepth:{value:null},stepPx:{value:new T.Vector2()},film:{value:false}};
  this.edgeMat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:borderFrag,uniforms:ou,depthWrite:false,transparent:true});
  this.edge=fullscreen(this.edgeMat);this.rt=null
 }
 structure(node){let s=this.cache.get(node);if(!s)this.cache.set(node,s=structure(node));return s}
 sync(){
  const s=this.stage,w=s.world,groups=[];if(!w)return groups;
  const pos=s.sim.p.s;
  for(const [id,p] of w.poi)if(p.g.isObject3D&&p.g.visible&&this.items.has(hKey(id)))groups.push(this.structure(p.g));
  for(const [i,p] of w.segments)if(p.g.visible&&Math.abs(i*250+125-pos)<880)groups.push(this.structure(p.g));
  return groups
 }
 parts(id,groups=this.sync()){
  const out=[];for(const group of groups)for(const e of group.rows){
   if(id!==e.id||!isVisible(e.owner)||e.owner.material?.visible===false)continue;
   if(!e.proxy){const g=e.span?crop(e.owner,...e.span):e.owner.geometry;
    if(e.span)group.owned.push(g);
    if(!g.boundingSphere)g.computeBoundingSphere();
    e.proxy=new T.Mesh(g,surface);e.proxy.matrixAutoUpdate=false;e.proxy.matrixWorldAutoUpdate=false;
   }
   e.proxy.matrixWorld.copy(e.owner.matrixWorld);out.push(e.proxy)
  }return out
 }
 hit(camera,x,y){
  const t=performance.now(),stage=this.stage,rect=stage.renderer.domElement.getBoundingClientRect();
  ndc.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1);
  ray.setFromCamera(ndc,camera);ray.near=camera.near;ray.far=Math.min(camera.far,850);
  const groups=this.sync();let best=null;
  for(const entry of this.items.values()){
   if(!entry.bind||Math.abs(entry.routeM-stage.sim.p.s)>850)continue;
   for(const obj of this.parts(entry.id,groups)){
    sphere.copy(obj.geometry.boundingSphere).applyMatrix4(obj.matrixWorld);
    if(!ray.ray.intersectsSphere(sphere)||ray.ray.origin.distanceTo(sphere.center)-sphere.radius>ray.far)continue;
    hits.length=0;obj.raycast(ray,hits);for(const h of hits)if(h.distance<ray.far){
     ray.far=h.distance;const p=h.point.clone().project(camera);best={id:entry.id,ndc:p,world:h.point.clone(),distance:h.distance,x,y}
    }
   }
  }
  this.picks++;this.lastPickMs=performance.now()-t;this.peakPickMs=Math.max(this.lastPickMs,this.peakPickMs);return best
 }
 poll(r){
  const gl=r.getContext(),q=this.query;if(!q||!gl.getQueryParameter(q.handle,gl.QUERY_RESULT_AVAILABLE))return;
  this.query=null;const visible=gl.getQueryParameter(q.handle,gl.QUERY_RESULT);gl.deleteQuery(q.handle);if(!q.stale)q.callback(visible)
 }
 forget(r){if(this.query){const gl=r.getContext();gl.deleteQuery(this.query.handle);this.query=null}}
 probe(r,cam,tex,hit,callback){
  if(this.query)return false;
  const gl=r.getContext(),handle=gl.createQuery();if(!handle)return false;
  const w=r.domElement.width,h=r.domElement.height,u=this.probeU;
  u.pos.value.copy(hit.ndc);u.pos.value.z-=.0000005;u.pixel.value.set(1.05/w,1.05/h);
  u.resolution.value.set(w,h);u.film.value=!!tex;u.mainDepth.value=tex;u.selectedZ.value=hit.ndc.z*.5+.5;
  this.probeMat.depthTest=!tex;let clear=r.autoClear,sort=r.sortObjects;
  try{r.autoClear=false;r.sortObjects=false;gl.beginQuery(gl.ANY_SAMPLES_PASSED,handle);
    try{r.render(this.probeQuad,this.screenCam)}finally{gl.endQuery(gl.ANY_SAMPLES_PASSED)}
  }finally{r.autoClear=clear;r.sortObjects=sort}
  this.queries++;this.query={handle,callback};return true
 }
 outline(r,cam,tex,id){
  const parts=this.parts(id);if(!parts.length)return;
  const w=r.domElement.width,h=r.domElement.height,k=Math.min(1,768/Math.max(w,h)),a=Math.max(2,Math.round(w*k)),b=Math.max(2,Math.round(h*k));
  if(!this.rt)this.rt=new T.WebGLRenderTarget(a,b,{minFilter:filter,magFilter:filter,depthBuffer:true});
  this.rt.setSize(a,b);this.edgeU.mask.value=this.rt.texture;
  this.edgeU.mainDepth.value=tex;this.edgeU.film.value=!!tex;this.edgeMat.depthTest=!tex;
  const px=Math.max(1.05,.00175*Math.max(a,b));this.edgeU.stepPx.value.set(px/a,px/b);
  const oldClear=r.autoClear,c=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),target=r.getRenderTarget();
  try{r.autoClear=false;this.proxyScene.add(...parts);r.setRenderTarget(this.rt);r.setClearColor(0xffffff,1);r.clear();
   r.render(this.proxyScene,cam);r.setRenderTarget(target);r.render(this.edge,this.screenCam);this.pass++;
  }finally{this.proxyScene.remove(...parts);r.setRenderTarget(target);r.autoClear=oldClear;r.setClearColor(c,alpha)}
 }
}
