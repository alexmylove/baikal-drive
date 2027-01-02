import * as T from 'three';
import {actorPlates} from './traffic-ru.js';
import {hatchPreview} from './park-hatch.js';
import {prepare,damage} from './traffic-damage.js';

// One existing CR-V *colour duplicate* is now a compact. This car shares the parked original and decoded caches;
// it never adds another active vehicle, density ticket, shadow light, scene scan or network timer.
const dims=[3.78,1.67],base=2.391,rad=.289;
const centres=[[-.67972,.29021,-1.12628],[.67783,.28933,-1.12650],[-.68015,.29022,1.26562],[.67795,.28935,1.26499]];
const names=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'];let parts=null;
function coldPieces(){
 if(parts)return parts;const [full,mat]=hatchPreview(),count=full.index.count;
 // The four source wheels end the closed cold stream in FL,FR,RL,RR order (6 cylinder intervals; 48 triangles / wheel).
 const wheelIndices=48*3,bodyIndices=count-4*wheelIndices;const list=[];
 for(let k=0;k<5;k++){const a=k?bodyIndices+(k-1)*wheelIndices:0,l=k?wheelIndices:bodyIndices;
 const g=new T.BufferGeometry();for(const [name,attr] of Object.entries(full.attributes))g.setAttribute(name,attr);
 g.setIndex(new T.BufferAttribute(full.index.array.subarray(a,a+l),1));g.computeBoundingSphere();list.push(g)}
 return parts={full,mat,list}
}
// Indicators, low beam and brake LEDs illuminate *the deposited source lens* rather than a free-floating rectangle.
// Original mesh vertices can be quantized or transformed by gltfpack, so pass the per-mesh model-space transform.
function paintLamps(mat,meshToCar,levels){
 const m=mat.clone();m.onBeforeCompile=shader=>{
 shader.uniforms.mHatchLamps=levels;shader.uniforms.mHatchBody={value:meshToCar};
 shader.vertexShader='uniform mat4 mHatchBody; varying vec3 vHatchCar;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vHatchCar=(mHatchBody*vec4(transformed,1.)).xyz;');
 shader.fragmentShader='uniform vec4 mHatchLamps; varying vec3 vHatchCar;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 vec3 hp=vHatchCar;float hx=abs(hp.x);float front=1.-smoothstep(-1.69,-1.49,hp.z);
 float lensX=smoothstep(.285,.335,hx)*(1.-smoothstep(.634,.695,hx));float lensY=smoothstep(.591,.627,hp.y)*(1.-smoothstep(.725,.751,hp.y));
 float lens=front*lensX*lensY*smoothstep(.12,.28,diffuseColor.g);
 float rear=smoothstep(1.48,1.71,hp.z)*smoothstep(.577,.629,hx)*(1.-smoothstep(.768,.806,hx))*smoothstep(.669,.707,hp.y)*(1.-smoothstep(.832,.864,hp.y));
 float side=hx>.64?1.:0.;float indicator=hp.x<0.?mHatchLamps.z:mHatchLamps.w;
 totalEmissiveRadiance+=vec3(1.,.89,.71)*lens*mHatchLamps.x +vec3(1.,.025,.012)*rear*mHatchLamps.y+vec3(1.,.34,.014)*indicator*(front*lensY*smoothstep(.586,.618,hx)*(1.-smoothstep(.72,.76,hx))+rear*side);`);
 };
 m.customProgramCacheKey=()=> 'mint-moving-lamps1';return m
}
function modelBody(o,body){for(let n=o;n&&n!==body;n=n.parent)if(n.name==='Body')return true;return false}
export function makeTrafficHatch(contactShadow,load,borrow,mobile,tier,retryShared=()=>false){
 const root=new T.Group();root.name='Traffic · 1990s compact';const data=root.userData;
 Object.assign(data,{kind:'sedan',variant:34,length:dims[0],width:dims[1],fleetId:'34',fleetLOD:3,fleetLoading:false});
 contactShadow(root,dims[0],dims[1],.023,true);
 const levels={value:new T.Vector4(0,.05,0,0)},c=coldPieces(),cold=new T.Group(),still=new T.Mesh(c.full,c.mat);
 still.name='Source hatch · distant shell';still.userData.keep=true;root.add(still,cold);
 const ccMat=paintLamps(c.mat,new T.Matrix4(),levels),coldBody=new T.Mesh(c.list[0],ccMat);cold.add(coldBody);coldBody.userData.keep=true;
 const cw=centres.map((p,i)=>{const a=new T.Group(),m=new T.Mesh(c.list[i+1],c.mat);a.name=names[i];a.position.fromArray(p);a.rotation.order='YXZ';m.position.copy(a.position).negate();a.add(m);cold.add(a);m.userData.keep=true;return a});
 const setPlate=actorPlates(root,'34');
 const templates=[],jobs=new Map(),retry=new Map(),leases=new Map();let enabled=false,seq=0,wanted=3,live=-1,distance=1e6,miles=0,last=NaN,lastYaw=0,steer=0,left=0,right=0,marks=null;
 function wheels(w){for(let i=0;i<4;i++){const o=w[i];if(!o)continue;const spin=-miles/(o.userData.rollingRadiusM||rad),a=i===0?left:i===1?right:0;o.rotation.set(spin,a,0,'YXZ')}}
 function deform(v){
  if(v.marks===marks)return;v.marks=marks;
  const hits=(marks||[]).slice(-4).filter(m=>[m.x,m.z,m.nx,m.nz,m.impact].every(Number.isFinite)&&m.impact>=1.7).map(m=>prepare(m,dims[1],dims[0]));
  for(const [mesh,orig,matrix] of v.skin){if(mesh.geometry!==orig){mesh.geometry.dispose();mesh.geometry=orig}
   if(hits.length){const g=damage(orig,hits,matrix);if(g)mesh.geometry=g}}
 }
 function install(template,k){
  if(templates[k]||!template)return;const body=template.clone(true);body.updateMatrixWorld(true);const w=names.map(n=>body.getObjectByName(n)),skin=[],mats=[];
  body.traverse(o=>{if(!o.isMesh)return;o.userData.keep=true;o.receiveShadow=true;o.castShadow=k===0;
   if(modelBody(o,body)){const mx=o.matrixWorld.clone(),m=paintLamps(o.material,mx,levels);o.material=m;mats.push(m);skin.push([o,o.geometry,mx])}});
  body.name='fleet-r4/34/LOD'+k;body.visible=false;root.add(body);templates[k]={body,w,skin,mats,marks:null};
 }
 function show(){let selected=wanted===3?3:templates[wanted]?wanted:wanted===0&&templates[1]?1:templates[2]?2:3;
  if(!mobile&&tier()===0&&wanted!==3&&!templates[wanted]&&templates[live])selected=live;
  setPlate.distance(distance);setPlate(selected);live=selected;data.fleetLOD=selected;data.fleetLoading=false;
  still.visible=selected===3&&distance>210;cold.visible=selected===3&&!still.visible;
  templates.forEach((v,k)=>{if(v)v.body.visible=k===selected});if(selected===3){if(cold.visible)wheels(cw)}else{wheels(templates[selected].w);deform(templates[selected])}
 }
 function request(k){if(templates[k]||jobs.has(k)||performance.now()<(retry.get(k)||0)||retryShared(k))return;const epoch=seq,lease=mobile?borrow(k):null;if(lease)leases.set(k,lease);
  const failed=()=>{if(epoch!==seq)return;if(lease&&leases.get(k)===lease){lease.release();leases.delete(k)}retry.set(k,performance.now()+8000)};
  const p=(lease?.promise??load(k)).then(t=>{if(epoch!==seq||!enabled)return;if(!t){failed();return}install(t,k);show()}).catch(failed).finally(()=>{if(epoch===seq)jobs.delete(k)});jobs.set(k,p)}
 data.setDistance=(d,speed=0)=>{if(!Number.isFinite(d))return;enabled=true;distance=d;const q=mobile?2:tier(),lead=q===0?Math.min(96,Math.abs(speed||0)*2):0;
  const far=q===2?132:q===1?258:418;wanted=d>far*(wanted===3?1:1.04)?3:q===2?2:q===1?(d<(wanted===1?104:96)?1:2):d<(wanted===0?219:205)+lead*.25?0:d<(wanted===1?351:325)?1:2;
  if(wanted!==3)request(2);if(q<2&&d<(q===1?127:Math.min(418,380+lead*.5)))request(1);if(!q&&d<265+lead)request(0);show()};
 data.firstFleet=()=>jobs.get(wanted)||null;
 data.setTravel=(m,car)=>{miles=Number.isFinite(m)?m:0;const h=car?.h;
  if(Number.isFinite(h)){const ds=miles-last,dh=Math.atan2(Math.sin(h-lastYaw),Math.cos(h-lastYaw));let a=steer;
   if((car.dynamic||car.street)&&Number.isFinite(car.steer))a=car.steer;else if(!Number.isFinite(ds)||ds<-.02||ds>12||Math.abs(dh)>.8)a=0;else if(Math.abs(ds)>.0005)a+=(Math.max(-.56,Math.min(.56,Math.atan(base*dh/ds)))-a)*(-Math.expm1(-Math.abs(ds)/.55));
   steer=Math.max(-.56,Math.min(.56,a));last=miles;lastYaw=h;const tan=Math.tan(steer);left=-Math.atan2(tan,1+.68/base*tan);right=-Math.atan2(tan,1-.68/base*tan)}
  if(live>=0&&live<3)wheels(templates[live].w);else if(cold.visible)wheels(cw)};
 data.setLights=(braking=false,on=false,turn=0,running=false)=>levels.value.set(on?1.54:running?.62:.06,braking?2.36:on?.27:.055,turn<0?2.2:0,turn>0?2.2:0);
 data.setDents=next=>{marks=next?.length?next:null;if(live>=0&&live<3)deform(templates[live])};data.setDoor=()=>{};
 data.releaseFleet=()=>{if(!enabled)return;enabled=false;seq++;jobs.clear();if(mobile){for(const [k,l] of leases){const v=templates[k];if(v){for(const [m,g] of v.skin)if(m.geometry!==g)m.geometry.dispose();v.mats.forEach(m=>m.dispose());v.body.removeFromParent();templates[k]=null}l.release()}leases.clear()}wanted=3;distance=1e6;last=NaN;left=right=steer=0;marks=null;show()};
 still.visible=true;cold.visible=false;return root
}
