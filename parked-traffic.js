// Static passenger cars use only actual active moving fleet LOD2, prepacked for the first frame.
// This code does not change original actors, collisions, routes or cinematic car geometry.
import * as T from 'three';
import {desktopTier} from './desktop-quality.js';
import {hardware} from './vehicle-coachwork.js';
import {batch as plateBatch,parkedPlates,mask18} from './traffic-ru.js';
import shapes from './parked-traffic-shapes.js';
const data=shapes;
const shapeModels=[[9,22],[22,9],[21,21,27],[18,26]];
const mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
const cache=new Map(),paint=new T.Color(),normal=new T.Vector3(),point=new T.Vector3(),eye=new T.Vector3();
function material(transparent){
 const m=hardware(),compile=m.onBeforeCompile;m.side=T.DoubleSide;
 m.transparent=transparent;m.depthWrite=!transparent;m.forceSinglePass=true;
 m.name=transparent?'Parked traffic · source glazing':'Parked traffic · source surfaces';
 m.onBeforeCompile=shader=>{
  compile(shader);
  shader.vertexShader='attribute float painted;\n'+shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#if defined( USE_INSTANCING_COLOR ) && defined( USE_COLOR )\n vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor, painted);\n#endif');
 };
 m.customProgramCacheKey=()=>transparent?'parked-active-traffic-alpha-r1':'parked-active-traffic-r1';return m
}
const mats=[material(false),material(true)];
// Packed immutable model data uses LZ4 blocks; strict lengths and back-reference bounds.
function decode([size,s]){
 const src=Uint8Array.from(atob(s),x=>x.charCodeAt(0)),out=new Uint8Array(size);let i=0,o=0;
 function ext(n){if(n===15){let b;do{if(i>=src.length)throw Error('Parked model length');b=src[i++];n+=b}while(b===255)}return n}
 while(i<src.length){const tag=src[i++],len=ext(tag>>4);if(i+len>src.length||o+len>size)throw Error('Parked model literal');out.set(src.subarray(i,i+len),o);i+=len;o+=len;if(i===src.length)break;
  if(i+1>=src.length)throw Error('Parked model offset');const off=src[i]|src[i+1]<<8;i+=2;const run=ext(tag&15)+4;if(!off||off>o||o+run>size)throw Error('Parked model match');for(let k=0;k<run;k++)out[o+k]=out[o+k-off];o+=run;
 }
 if(o!==size)throw Error('Parked model size');return out
}
function geometry(id,tier,alpha=0){
 const key=id+':'+tier+':'+alpha;if(cache.has(key))return cache.get(key);
 const payload=data[id].tiers[tier][alpha];if(!payload)return null;
 const v=decode(payload[0]),ib=decode(payload[1]),table=payload[2],n=v.length/13;
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),rgb=new Float32Array(n*(alpha?4:3)),finish=new Float32Array(n*2),mask=new Uint8Array(n),color=new T.Color(),s=data[id].size;
 const sn=v=>v>127?v-256:v;
 for(let i=0,o=0;i<n;i++,o+=13){
  pos.set([(v[o]+256*v[o+1])/65535-.5,(v[o+2]+256*v[o+3])/65535,(v[o+4]+256*v[o+5])/65535-.5],i*3);
  normal.set(sn(v[o+6])*s[0],sn(v[o+7])*s[1],sn(v[o+8])*s[2]).normalize().toArray(nor,i*3);
  color.setRGB(v[o+9]/255,v[o+10]/255,v[o+11]/255,T.SRGBColorSpace);const c=i*(alpha?4:3);color.toArray(rgb,c);
  const [rough,metal,opacity,painted]=table[v[o+12]];if(alpha)rgb[c+3]=opacity/255;
  finish.set([rough/255,metal/255],i*2);mask[i]=painted?255:0;
 }
 const idx=new Uint16Array(ib.length/2);for(let i=0;i<idx.length;i++)idx[i]=ib[2*i]+256*ib[2*i+1];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(rgb,alpha?4:3));g.setAttribute('painted',new T.BufferAttribute(mask,1,true));g.setAttribute('surfaceFinish',new T.BufferAttribute(finish,2));g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();const render=id===18&&!alpha?mask18(g,tier,true):g;cache.set(key,render);return render
}
function modelFor(shape,m){
 const e=m.elements,hash=Math.imul(Math.round(e[12]*19),0x45d9f3b)^Math.imul(Math.round(e[14]*23),0x27d4eb2d);
 const pool=shapeModels[shape];return pool[((hash^(hash>>>16))>>>0)%pool.length]
}
export function emitParkedTraffic(parent,rows){
 if(!rows.length)return;
 const byModel=new Map();for(const row of rows){const id=modelFor(row.shape,row.matrix);if(!byModel.has(id))byModel.set(id,[]);byModel.get(id).push(row)}
 for(const [id,items] of byModel){
  const lod=new T.LOD(),centre=new T.Vector3(),positions=items.map(v=>new T.Vector3().setFromMatrixPosition(v.matrix));for(const p of positions)centre.add(p);centre.divideScalar(items.length);lod.position.copy(centre);lod.name='Parked · active traffic '+id;
  const group=new T.Group();lod.addLevel(group,0);parent.add(lod);
  const local=positions.map(p=>p.clone().sub(centre)),relative=items.map(row=>{const m=row.matrix.clone();m.elements[12]-=centre.x;m.elements[13]-=centre.y;m.elements[14]-=centre.z;return m}),colors=items.map(row=>paint.clone().setHex(row.tint));
  const plates=plateBatch(group,items.length);
  let warmed=0;
  const assigned=new Int8Array(items.length).fill(-1),batches=new Map();let disposed=false,lastQuality=-1;
  let highParts=null;
  function instance(k,alpha,capacity=items.length){
   const g=geometry(id,k,alpha);if(!g)return null;
   const o=new T.InstancedMesh(g,mats[alpha],capacity);o.userData.keep=true;o.receiveShadow=true;o.name='Parked traffic/'+id+'/LOD'+k+(alpha?'/glazing':'');group.add(o);
   // LOD.update can create a batch during WebGLRenderer's project traversal,
   // after the normal scene matrix pass. Synchronize its real parent chain now.
   o.updateWorldMatrix(true,false);return o
  }
  // The actual sun camera used to submit an entire long opaque row if one
  // vehicle touched its frustum. Keep every High body and split only long
  // rows along their dominant axis. Shared geometry and original instance
  // matrices; the renderer culls each conservative native sphere in each pass.
  function highPartition(){
   if(highParts!==null)return highParts;
   highParts=[];
   if(items.length<6)return highParts;
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
   for(const p of local){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z)}
   const axis=x1-x0>=z1-z0?'x':'z',min=axis==='x'?x0:z0,span=axis==='x'?x1-x0:z1-z0;
   if(span<=64)return highParts;
   const bins=new Map();local.forEach((p,i)=>{const k=Math.floor((p[axis]-min)/48);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(i)});
   highParts=[...bins.values()].map(indexes=>({indexes,mesh:null}));return highParts
  }
  function rebuild(k,q){
   const indexes=[];for(let i=0;i<assigned.length;i++)if(assigned[i]===k)indexes.push(i);
   if(k===0&&!mobile&&highPartition().length>1){
    let batch=batches.get(k);if(!batch&&indexes.length){batch=[null,instance(k,1)];batches.set(k,batch)}if(!batch)return;
    function fill(o,ids,cast){
     if(!o)return;o.count=ids.length;o.visible=!!ids.length;o.castShadow=cast;
     if(!ids.length)return;
     for(let i=0;i<ids.length;i++){o.setMatrixAt(i,relative[ids[i]]);o.setColorAt(i,colors[ids[i]])}
     o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingSphere()
    }
    for(const part of highParts){const ids=part.indexes.filter(i=>assigned[i]===0);if(!part.mesh&&ids.length)part.mesh=instance(k,0,part.indexes.length);fill(part.mesh,ids,q===0)}
    fill(batch[1],indexes,false);return
   }
   let batch=batches.get(k);if(!batch&&indexes.length){batch=[instance(k,0),instance(k,1)];batches.set(k,batch)}if(!batch)return;
   for(const o of batch){if(!o)continue;o.count=indexes.length;o.visible=!!indexes.length;o.castShadow=q===0&&k===0&&o===batch[0];
    if(!indexes.length)continue;
    for(let i=0;i<indexes.length;i++){o.setMatrixAt(i,relative[indexes[i]]);o.setColorAt(i,colors[indexes[i]])}
    o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;o.computeBoundingSphere();
   }
  }
  // One stable, synchronous far batch per source model. At each actual camera update,
  // change only per-instance tier membership, never over-detail the rest of a long row.
  assigned.fill(2);rebuild(2,mobile?2:desktopTier);
  lod.update=function(camera){
   if(disposed)return;const q=mobile?2:desktopTier;this.getWorldPosition(point);camera.getWorldPosition(eye);const changed=new Set();
   const near=q===0?210:q===1?24:12.5,mid=q===0?340:q===1?105:45;
   const lead=camera.userData.parkLead||0;
   let closest=Infinity;
   for(let i=0;i<local.length;i++){const p=local[i],last=assigned[i],d=Math.hypot(point.x+p.x-eye.x,point.y+p.y-eye.y,point.z+p.z-eye.z),k=d<near*(last===0||last===3?1.09:1)?(q===0?0:3):d<mid*(last!==2?1.10:1)?1:2;if(q===0)closest=Math.min(closest,d);if(k!==last){assigned[i]=k;changed.add(last);changed.add(k)}}
   // Decode shared source geometry before admission. No hidden instance buffers.
   const detail=q===0?0:3;
   if(q===0&&!(warmed&2)&&closest<mid+30+lead){geometry(id,1);geometry(id,1,1);warmed|=2}
   if(q===0&&!(warmed&(1<<detail))&&closest<near+30+lead){geometry(id,detail);geometry(id,detail,1);warmed|=1<<detail}
   if(q!==lastQuality){for(const k of batches.keys())changed.add(k);lastQuality=q}
   for(const k of changed)if(k>=0)rebuild(k,q);
   if(changed.size){parkedPlates(plates,id,items,relative,assigned);plates.updateWorldMatrix(true,false)}
  };
  const dispose=()=>{if(disposed)return;disposed=true;plates.dispose();for(const part of highParts??[])part.mesh?.dispose();for(const batch of batches.values())for(const o of batch)o?.dispose();batches.clear();lod.removeEventListener('sector-dispose',dispose);lod.removeEventListener('removed',dispose)};
  lod.addEventListener('sector-dispose',dispose);lod.addEventListener('removed',dispose);
 }
}
