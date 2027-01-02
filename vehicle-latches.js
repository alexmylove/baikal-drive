// R4. Angles are in radians, in order driver, passenger and boot.
// Use the plastic strain at the opening, not the speed of the car. A
// glancing blow on a rear wheel or a square frontal hit cannot pop a door.
import * as T from 'three';
import {clamp,smooth} from './vehicle-mesh.js';

const limits=[.235,.235,.29];
export function createOpenings(){
 const latches=[0,0,0],angles=[0,0,0],rate=[0,0,0];
 function pop(i,speed,threshold){
  if(speed<=threshold)return;
  const severity=smooth(threshold,threshold+12,speed);
  const target=(i===2?.071:.049)+(limits[i]-(i===2?.071:.049))*severity;
  if(target<=latches[i])return;
  latches[i]=target;
  rate[i]+=target*(i===2?6:5);
 }
 const strain=[0,0,0];
 function hit({x,y,z,impact,nx,nz,roof}){
  if(roof){
   const i=x<0?0:1;
   strain[i]+=Math.max(0,impact-3)*(z<0?1:.49);
   if(z>0)strain[2]+=Math.max(0,impact-3);
   pop(i,strain[i],6.1);pop(2,strain[2],6.9);return
  }
  const side=Math.abs(x);
  if(z>1.82&&nz>.32){
   const centre=1-.56*smooth(.28,.82,side);
   pop(2,impact*centre*smooth(1.82,2.25,z)*smooth(.32,.85,nz)*smooth(.21,.48,y),8.6);
  }
  if(side>.63&&z> -1.13&&z<.48&&Math.abs(nx)>.46){
   // Damage to the B-pillar/striker releases the catch more readily
   // than a blow against the front edge next to the hinges.
   const load=smooth(-1.13,-.39,z)*smooth(.48,.12,z);
   pop(x<0?0:1,impact*load*smooth(.46,.86,Math.abs(nx))*smooth(.21,.49,y),10.7);
  }
 }
 function update(dt,speed){
  // Damped torsion spring. Forward airflow partially closes a loose door,
  // but does not restore its catch. Use bounded substeps for a stalled frame.
  const elapsed=clamp(dt||0,0,.15),n=Math.ceil(120*elapsed);
  if(!n)return;
  const h=elapsed/n,wind=smooth(2,35,speed);
  for(let i=0;i<3;i++){
   if(!latches[i])continue;
   const goal=latches[i]*(1-wind*(i===2?.095:.45)),k=i===2?118:87;
   if(Math.abs(angles[i]-goal)<.00003&&Math.abs(rate[i])<.0005){angles[i]=goal;rate[i]=0;continue}
   for(let j=0;j<n;j++){
    rate[i]+=h*(k*(goal-angles[i])-(i===2?9.8:8.4)*rate[i]);
    angles[i]=clamp(angles[i]+h*rate[i],0,limits[i]*1.35);
   }
  }
 }
 function reset(){strain.fill(0);latches.fill(0);angles.fill(0);rate.fill(0)}
 function restore(values){
  reset();
  if(!Array.isArray(values))return;
  for(let i=0;i<3;i++)if(Number.isFinite(values[i]))angles[i]=latches[i]=clamp(values[i],0,limits[i]);
 }
 return {latches,angles,hit,update,reset,restore,strain}
}

// Both supplied Web meshes weld the boot skin to the rear body panel.
// Split crossed triangles at the actual seam in the *undamaged* body frame.
// The plate, badge, inner lamp lenses, reflectorPoint and vertex colour stay
// with their own material. Never split the bumper, rear glass or rear shelf.
const plane=[
 (x,y,z)=>z-1.742,
 (x,y,z)=>y-.650,
 (x,y,z)=>y+.96*(z-2.22)-.58,
 (x,y,z)=>.592+.078*(y-.88)-x,
 (x,y,z)=>.592+.078*(y-.88)+x,
 // The lower corners follow the inward sweep of the existing seal.
 (x,y,z)=>y-.651-1.35*(x-.469),
 (x,y,z)=>y-.651-1.35*(-x-.469),
 (x,y,z)=>y-.645-.18*(x-.407),
 (x,y,z)=>y-.645-.18*(-x-.407)
];
const candidates=/^(?:Frame_(?:CandyWhite|Seal|BlackPiano|Steel|BlackTrim|Alloy|BrightChrome|Letters|Retroreflective|Amber|Garnet|Ruby)|OwnerPlate_R|Crystal_Rear_[LR]_RedPMMA)$/;
function* partitionSteps(layer,sliced=false){
 const {geo,world}=layer,idx=geo.index.array;
 const fixed=[],mobile=[],points=[],cuts=[],size=world.length/3;
 const bits=new Uint16Array(size);
 // Most of a joined shell is forward of the seam. Only classify the
 // vertices of triangles which reach the boot, including straddlers.
 const cached=1<<plane.length;
 function classify(i){
  if(bits[i])return bits[i]&(cached-1);
  const x=world[3*i],y=world[3*i+1],z=world[3*i+2];
  let flags=0;
  for(let j=0;j<plane.length;j++)if(plane[j](x,y,z)<0)flags|=1<<j;
  bits[i]=cached|flags;
  return flags
 }
 function point(i){
  if(i>=size)return points[i-size];
  return [world[i*3],world[i*3+1],world[i*3+2]]
 }
 function cut(a,b,d){
  const A=point(a),B=point(b);
  cuts.push([a,b,d]);points.push(A.map((x,i)=>x+d*(B[i]-x)));
  return size+cuts.length-1
 }
 function fan(out,poly){for(let i=2;i<poly.length;i++)out.push(poly[0],poly[i-1],poly[i])}
 for(let k=0;k<idx.length;k+=3){
  if(sliced&&k%3072===0)yield;
  const a=idx[k],b=idx[k+1],c=idx[k+2];
  if(world[a*3+2]<1.742&&world[b*3+2]<1.742&&world[c*3+2]<1.742){
   fixed.push(a,b,c);continue
  }
  const A=classify(a),B=classify(b),C=classify(c);
  if(A&B&C){fixed.push(a,b,c);continue}
  const cross=A|B|C;
  if(!cross){mobile.push(a,b,c);continue}
  let poly=[a,b,c];
  for(let j=0;j<plane.length&&poly.length;j++){
   if(!(cross&(1<<j)))continue;
   const keep=[],discard=[],dist=plane[j];
   let u=poly.at(-1),d=dist(...point(u));
   for(const v of poly){
    const e=dist(...point(v));
    if((e<0)!==(d<0)){
     const id=cut(u,v,d/(d-e));keep.push(id);discard.push(id)
    }
    (e<0?discard:keep).push(v);
    u=v;d=e;
   }
   fan(fixed,discard);poly=keep;
  }
  fan(mobile,poly);
 }
 if(!mobile.length)return null;
 const Index=size+cuts.length>65535?Uint32Array:Uint16Array;
 if(sliced)yield;
 return {fixed:new T.BufferAttribute(new Index(fixed),1),mobile:new T.BufferAttribute(new Index(mobile),1),cuts,size}
}
function partition(layer){
 const job=partitionSteps(layer);let result;
 do{result=job.next()}while(!result.done);
 return result.value
}

// Geometry is only allocated after a broken boot latch. The original
// Float32 dent buffers remain untouched. Reuse the split for all following
// updates until the original index changes (e.g. a bumper separates).
function split(layer,result){
 const {geo,o,frame}=layer,indices=geo.index;
 if(!result)return {indices};
 const {fixed,mobile,cuts,size}=result;
 let hinge=o,base,lid,refresh;
 if(fixed.count){
  base=new T.BufferGeometry();lid=new T.BufferGeometry();
  base.setIndex(fixed);lid.setIndex(mobile);
  const channels=[];
  for(const [name,attr] of Object.entries(geo.attributes)){
   const n=attr.itemSize;
   const dst=new T.BufferAttribute(new Float32Array((size+cuts.length)*n),n);
   base.setAttribute(name,dst);lid.setAttribute(name,dst);
   channels.push({attr,dst,n,version:-1});
  }
  refresh=()=>{
   for(const ch of channels){
    const {attr,dst,n}=ch;
    if(ch.version===attr.version)continue;
    ch.version=attr.version;
    const out=dst.array;out.set(attr.array);
    let at=n*size;
    for(const [a,b,t] of cuts)for(let k=0;k<n;k++){
     const v=out[n*a+k];out[at++]=v+t*(out[n*b+k]-v);
    }
    dst.needsUpdate=true;
   }
   base.boundingBox=lid.boundingBox=geo.boundingBox;
   base.boundingSphere=lid.boundingSphere=geo.boundingSphere;
   o.geometry=base;
  };
  hinge=new T.Mesh(lid,o.material);hinge.name='Boot · '+o.name;
  hinge.castShadow=o.castShadow;hinge.receiveShadow=o.receiveShadow;
  hinge.renderOrder=o.renderOrder;o.add(hinge);
 }
 const inv=frame.clone().invert();
 const rest=hinge.matrix.clone(),auto=hinge.matrixAutoUpdate;
 // A whole part (notably the plate) remains its original named node.
 hinge.matrixAutoUpdate=false;
 function pose(rotation){
  hinge.matrix.copy(rest).multiply(inv).multiply(rotation).multiply(frame);
  hinge.matrixWorldNeedsUpdate=true;
 }
 function dispose(){
  if(base){
   hinge.removeFromParent();base.dispose();lid.dispose();
   if(o.geometry===base)o.geometry=layer.dirty?geo:layer.source;
  }else{
   o.matrix.copy(rest);o.matrixAutoUpdate=auto;o.matrixWorldNeedsUpdate=true;
  }
 }
 return {indices,pose,refresh,dispose}
}
export function bootHinge(rig){
 const panels=new Map(),turn=new T.Matrix4(),back=new T.Matrix4().makeTranslation(0,-1.065,-1.811);
 const plans=new WeakMap();
 function eligible(layer){return layer.box.max.z>=1.742&&candidates.test(layer.o.name)}
 function plan(layer){
  if(!plans.has(layer.geo.index))plans.set(layer.geo.index,partition(layer));
  return plans.get(layer.geo.index)
 }
 function prime(layer){
  if(eligible(layer))plan(layer)
 }
 function* primeSteps(layer){
  if(eligible(layer)&&!plans.has(layer.geo.index)){
   const index=layer.geo.index;
   const result=yield* partitionSteps(layer,true);
   if(layer.geo.index===index)plans.set(index,result)
  }
 }
 let liner,last=-1;
 function sync(layers,refine){
  for(const layer of layers){
   if(!eligible(layer))continue;
   if(!layer.geo)refine(layer);
   let panel=panels.get(layer);
   if(panel?.indices!==layer.geo.index){
    panel?.dispose?.();panel=split(layer,plan(layer));panels.set(layer,panel);
   }
   panel.refresh?.();
  }
  // The GLBs have no boot interior behind the joined outer skin. Add a
  // recessed dark lining to close the sightline to the rear axle.
  // Keep its full width, height and cabin-side face. End the backing
  // just behind the lid hinge in body space (z=1.79 m), clear of the
  // crushed plate, lamps and lower lip even before the lid swings up.
  if(!liner){
   liner=new T.Mesh(new T.BoxGeometry(.0895,.43,1.18),new T.MeshStandardMaterial({color:0x17181a,roughness:.96}));
   liner.name='Boot lining';liner.position.set(1.63775,.798,0);
   rig.get('BodySpace').add(liner);
  }
  last=-1;
 }
 function pose(angle){
  if(angle===last)return;
  turn.makeRotationX(-angle).setPosition(0,1.065,1.811).multiply(back);
  for(const p of panels.values())p.pose?.(turn);
  last=angle;
 }
 function reset(){
  for(const p of panels.values())p.dispose?.();
  if(liner){liner.removeFromParent();liner.geometry.dispose();liner.material.dispose();liner=null}
  panels.clear();last=-1;
 }
 return {sync,pose,reset,prime,primeSteps}
}
