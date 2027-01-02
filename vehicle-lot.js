// Parked cars reuse the moving fleet's shells and trim. Both buffers are
// shared across every streamed city segment. Two draws per body style:
// opaque paint/interior/wheels, then transparent glazing.
import {emitParkedTraffic} from './parked-traffic.js';
import {hatchSlot} from './park-hatch.js';
import {parkFleet,parkMazda} from './fleet-runtime.js';
import {MAZDA_ID,MAZDA_MEASURE} from './mazda-spec.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {vehiclePattern,TYPES,inset} from './vehicle-fleet.js';
import {hardware,finishTrim} from './vehicle-coachwork.js';

const palette=[0xd4d8dc,0xf5f2e9,0x263645,0x969da4,0x4c5560,0x18202d,0xc0c1ba,0x732024,0x9c9b9c,0x335676,0x252327,0xd9d8d0];
const entries=[['sedan',4.085,.836,1.467],['sedan',4.536,.866,1.443],['suv',4.651,.939,1.734],['van',4.913,.976,2.108],['sedan',3.78,.835,1.473]];
const memo=new Map();
let opaque;

function finish(){
  if(opaque)return opaque;
  const m=hardware(),compile=m.onBeforeCompile;
  m.onBeforeCompile=shader=>{
    compile(shader);
    // Per-instance colour tints only the painted exterior, never the rubber,
    // the upholstery, the alloy wheels or the lamps.
    shader.vertexShader='attribute float painted;\n'+shader.vertexShader.replace(
      '#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb=mix(color,vColor.rgb,painted);\n#endif');
  };
  m.customProgramCacheKey=()=> 'parked-vehicle-finish-1';
  return opaque=m;
}
function pattern(kind,level){
  const key=kind+level;
  if(memo.has(key))return memo.get(key);
  const model=vehiclePattern(kind,level,0,true),parts=[];
  const [,w,,,r,base]=TYPES[kind];
  const add=(g,painted=false)=>{
    if(!g.attributes.surfaceFinish)finishTrim(g);
    const paint=new T.BufferAttribute(new Float32Array(g.attributes.position.count),1);
    if(painted){
      paint.array.fill(1);
      const spec=g.attributes.surfaceFinish;
      for(let j=0;j<paint.count;j++)spec.setXY(j,.247,.245);
    }
    g.setAttribute('painted',paint);
    parts.push(g);
  };
  for(let o of model.g.children){
    if(o.material===model.glass||o===model.wheels)continue;
    const c=o.geometry.attributes.color,tint=o.material.color;
    for(let i=0;i<c.count;i++){
      const gloss=o.material===model.head?.452:1;
      c.setXYZ(i,tint.r*c.getX(i)*gloss,tint.g*c.getY(i)*gloss,tint.b*c.getZ(i)*gloss);
    }
    add(o.geometry,o.material===model.paint);
  }
  for(const s of [-1,1])for(const d of [-1,1]){
    const wheel=model.wheels.geometry.clone();
    if(s<0)wheel.rotateY(Math.PI);
    wheel.translate(s*(w-inset(kind)),r,d*base*.5);add(wheel);
  }
  const car=mergeGeometries(parts,false);
  const glass=model.g.children.find(o=>o.material===model.glass);
  const result={reg:model.reg,layers:[[car,finish()],[glass.geometry,glass.material]]};
  memo.set(key,result);
  return result;
}

const v=new T.Vector3(),euler=new T.Euler(),quat=new T.Quaternion(),scale=new T.Vector3();
export function parked(b,origin,yaw,grade,bank,style,tint,reg,uv){
  if(style===5||style===0&&hatchSlot(origin[0],origin[2]))style=4;
  const [kind,length,w,height]=style===MAZDA_ID?['sedan',MAZDA_MEASURE.length,MAZDA_MEASURE.width*.5,MAZDA_MEASURE.height]:entries[style],[L,W,H]=TYPES[kind];
  euler.set(Math.atan(grade),-yaw,Math.atan(bank),'YXZ');
  const matrix=new T.Matrix4().compose(v.fromArray(origin),quat.setFromEuler(euler),scale.set(w/W,height/H,length/L));
  b.parked.push({kind,style,matrix:new T.Matrix4().compose(v,quat,new T.Vector3(1,1,1)),tint,roofY:origin[1]+matrix.elements[5]*H});
  const project=(x,y,z)=>v.set(x,y,z).applyMatrix4(matrix).toArray();
  const ao=(side,sign)=>project(side*W*1.49,.0182,sign*L*.609);
  b.shade.quad(ao(-1,-1),ao(1,-1),ao(1,1),ao(-1,1),0xffffff);
  // Source-backed parked traffic models carry their own plates or plate planes.
  // Legacy external registration quads were tied to the retired parked meshes.
}
export {palette};

export function parkingInstances(parent,placements){
 const ordinary=placements.filter(v=>v.style<4).map(v=>{
  const [,length,w,height]=entries[v.style];
  return {shape:v.style,matrix:v.matrix.clone().scale(new T.Vector3(2*w,height,length)),tint:v.tint}
 });
 emitParkedTraffic(parent,ordinary);
 parkMazda(parent,placements.filter(v=>v.style===MAZDA_ID));
 // This actual moving-fleet compact hatch already has a stationary adapter.
 return parkFleet(parent,placements.filter(v=>v.style===4),()=>[])
}
function unusedLegacyParking(parent,placements){
  const cache=[];
  for(const kind of ['sedan','suv','van']){
    const items=placements.filter(item=>item.kind===kind);
    if(!items.length)continue;
    const lod=new T.LOD(),centre=lod.position;
    lod.name='Parking · '+kind;
    for(const {matrix} of items)centre.add(v.setFromMatrixPosition(matrix));
    centre.multiplyScalar(1/items.length);
    let extent=0;
    for(const {matrix} of items){
      v.setFromMatrixPosition(matrix).sub(centre);
      matrix.setPosition(v);extent=Math.max(extent,v.length());
    }
    for(const level of [1,0]){
      const group=new T.Group();
      for(const [geo,m] of pattern(kind,level).layers){
        const o=new T.InstancedMesh(geo,m,items.length);
        const colour=new T.Color();
        o.name='Parked · '+kind+' · '+(m.transparent?'glass':'body');
        o.userData.keep=true;o.castShadow=!m.transparent&&level>0;o.receiveShadow=true;
        for(let i=0;i<items.length;i++){
          o.setMatrixAt(i,items[i].matrix);
          if(!m.transparent)o.setColorAt(i,colour.set(items[i].tint));
        }
        o.computeBoundingSphere();group.add(o);cache.push(o);
      }
      lod.addLevel(group,level?0:42+Math.min(48,extent),.091);
    }
    parent.add(lod);
  }
  if(cache.length){
    const dispose=()=>{for(const part of cache)part.dispose();parent.removeEventListener('removed',dispose)};
    parent.addEventListener('removed',dispose);
  }
}
