// Shared buffers, independent lamps and wheel poses for each traffic vehicle.
import {attachFleet,mintTraffic} from './fleet-runtime.js';
import {COROLLA_ID,COROLLA_DONOR,COROLLA_MEASURE} from './corolla-spec.js';
import {MAZDA_ID,MAZDA_DONOR,MAZDA_MEASURE} from './mazda-spec.js';
import * as T from 'three';
import {attachTrafficDamage} from './traffic-damage.js';
import {localSpec} from './local-spec.js';
import {createTrolley} from './vehicle-trolley.js';
import {minibus} from './vehicle-paz.js';
import {TYPES,vehiclePattern,inset} from './vehicle-fleet.js';
import {lodControl} from './vehicle-coachwork.js';
import {PI,clamp,smooth,canvasMap} from './vehicle-mesh.js';

const cache=new Map();
const mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
let ao;
export function contactShadow(parent,length,width,y=.023,car=false) {
  if(!ao){
    // Bake several penumbra widths into a common lookup so the shadow is
    // still visible on tiled road meshes outside the moving shadow frustum.
    const map=canvasMap(128,256,(g,w,h)=>{
      const img=g.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=Math.abs((i+.5)*2/w-1),z=Math.abs((j+.5)*2/h-1);
        const d=Math.hypot(Math.max(0,x-.34),Math.max(0,z-.534)*1.84);
        let a=.53*smooth(.648,.006,d)+.165*smooth(.46,.036,d);
        const wheel=Math.hypot((x-.576)*9,(z-.46)*12);
        a+=.52*smooth(1.89,.16,wheel);
        img.data.set([9,11,15,Math.round(255*clamp(a))],(j*w+i)*4);
      }
      g.putImageData(img,0,0);
    });
    ao=new T.MeshBasicMaterial({map,transparent:true,opacity:.93,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  const shade=new T.Mesh(new T.PlaneGeometry(width*1.52,length*1.268),ao);
  shade.rotation.x=-PI/2;shade.position.set(0,y,car?.084:0);shade.name='Contact';
  shade.renderOrder=-2;parent.add(shade);
  return shade;
}

function pattern(kind,variant,spec){
  const key=spec?spec.model+(spec.extra||""):kind+variant;
  if(!cache.has(key)){
    // On phones this is only a placeholder until the R6 asset arrives.
    const near=vehiclePattern(kind,mobile?0:2,variant,false,spec);
    const [length,w]=TYPES[kind];
    contactShadow(near.g,spec?.length??length,spec?.width??w*2);
    const templates=mobile?[near]:[near,vehiclePattern(kind,0,variant,false,spec)];
    near.buffers=templates.map(t=>t.g.children.map(o=>o.geometry));
    cache.set(key,near);
  }
  return cache.get(key);
}
// Actual Stage entry selector. Only this one inactive-admitted physical
// slot can change between the original and the ready source, and the renderer
// never changes its variant in a GLB callback.
export function syncMazdaTrafficRoot(stage,car,i){
 let obj=stage.others[i];
 if(car.id!==MAZDA_DONOR||!car.active)return obj;
 const mazda=car.variantId===MAZDA_ID;
 if(mazda!==!!obj.userData.mazdaTraffic){
  obj.visible=false;obj.userData.releaseFleet?.();stage.scene.remove(obj);
  if(stage.nextFleet===obj){stage.nextFleet=null;stage.nextLinked=false;stage.nextReflected=false}
  obj=mazda?(stage.mazdaRoot??=createTrafficCar(car.type,car.color,MAZDA_ID)):stage.mazdaDonorRoot;
  obj.visible=false;stage.scene.add(obj);stage.others[i]=obj
 }
 if(mazda)obj.userData.setPaint?.(car.color);
 return obj
}
// Only the already-admitted optional source variant switches its scene root.
export function syncCorollaTrafficRoot(stage,car,i){
 let obj=stage.others[i];
 if(car.id!==COROLLA_DONOR||!car.active)return obj;
 const corolla=car.variantId===COROLLA_ID;
 if(corolla!==!!obj.userData.corollaTraffic){
  obj.visible=false;obj.userData.releaseFleet?.();stage.scene.remove(obj);
  if(stage.nextFleet===obj){stage.nextFleet=null;stage.nextLinked=false;stage.nextReflected=false}
  obj=corolla?(stage.corollaRoot??=createTrafficCar(car.type,car.color,COROLLA_ID)):(stage.corollaDonorRoot??=createTrafficCar(car.type,car.color,COROLLA_DONOR));
  obj.visible=false;stage.scene.add(obj);stage.others[i]=obj
 }
 if(corolla)obj.userData.setCorollaPaint?.(car.color);
 return obj
}
export function createTrafficCar(type='sedan',color=0xc7c8c8,id) {
  if(Number(id)===COROLLA_ID){
   const obj=new T.Group();obj.userData.kind='sedan';obj.userData.length=COROLLA_MEASURE.length;obj.userData.width=COROLLA_MEASURE.width;
   obj.userData.corollaTraffic=true;obj.userData.corollaPaint=color;contactShadow(obj,COROLLA_MEASURE.length,COROLLA_MEASURE.width);
   return attachFleet(obj,id)
  }
  if(Number(id)===34)return mintTraffic(contactShadow);
  if(Number(id)===MAZDA_ID){
   // Admission guarantees a real decoded source. No generic sedan fallback
   // disguised as a Mazda, no translucent cabin or fabricated driver.
   const obj=new T.Group();obj.userData.kind='sedan';obj.userData.length=MAZDA_MEASURE.length;obj.userData.width=MAZDA_MEASURE.width;
   obj.userData.mazdaTraffic=true;obj.userData.mazdaPaint=color;contactShadow(obj,MAZDA_MEASURE.length,MAZDA_MEASURE.width);
   return attachFleet(obj,id)
  }
  if(type==='trolley')return attachFleet(attachTrafficDamage(createTrolley(id,contactShadow)),id,{wire:true});
  if(type==='paz'||type==='pazVector')return attachFleet(attachTrafficDamage(minibus(type,color,contactShadow)),id);
  const kind=Object.hasOwn(TYPES,type)?type:'sedan';
  const spec=localSpec(id);
  if(spec)color=spec.color;
  const variant=spec?(['camry70','c5','gelik'].includes(spec.model)?1:0):kind==='bus'?0:((color>>10)^(color>>3))&1;
  const {g,paint,head,red,left,right,buffers}=pattern(kind,variant,spec);
  const obj=g.clone();
  const body=paint.clone(),f=head.clone(),r=red.clone(),l=left.clone(),p=right.clone();
  body.color.set(color);
  const byMaterial=new Map([[paint,body],[head,f],[red,r],[left,l],[right,p]]);
  obj.children.forEach(o=>{if(byMaterial.has(o.material))o.material=byMaterial.get(o.material)});
  obj.userData.kind=kind;obj.userData.length=spec?.length??TYPES[kind][0];obj.userData.width=spec?.width??TYPES[kind][1]*2;
  const wheels=obj.getObjectByName('Moving wheels'),matrix=new T.Matrix4(),spin=new T.Matrix4();
  const width=obj.userData.width*.5,radius=spec?.radius??TYPES[kind][4],wheelbase=spec?.base??TYPES[kind][5];
  obj.userData.setTravel=distance=>{
    spin.makeRotationX(-distance/radius);
    for(let i=0;i<4;i++){
      const side=i%2?1:-1;
      matrix.makeRotationY(side===1?0:PI).premultiply(spin);
      matrix.setPosition(side*(width-inset(kind)),radius,i<2?-wheelbase/2:wheelbase/2);
      wheels.setMatrixAt(i,matrix);
    }
    wheels.instanceMatrix.needsUpdate=true;
  };
  obj.userData.setTravel(0);
  obj.userData.setLights=(braking=false,lights=true,turn=0,running=false)=>{
    r.emissiveIntensity=braking?2.45:lights?.274:running?.22:.06;
    f.emissiveIntensity=lights?1.62:running?.92:.145;
    l.emissiveIntensity=turn<0?2.75:.04;
    p.emissiveIntensity=turn>0?2.75:.04;
  };
  lodControl(obj,buffers,[kind==='bus'?86:kind==='van'?64:53]);
  obj.userData.variant=variant;
  obj.userData.setLights();
  return attachFleet(attachTrafficDamage(obj),id);
}
