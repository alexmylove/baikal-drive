import * as T from 'three';
import {Batch,mat} from './vehicle-mesh.js';
import {occupant} from './vehicle-coachwork.js';

// Existing accepted shells measured in their own native axle frames. Do not
// expose dark atlas windows or other glass/lamp materials on unverified cars.
const cabin=Object.freeze({
  '7':{x:.354,z:-.05,shoulder:1.04,floor:.45,passenger:false,transmit:.27,tint:1,windowFaces:[2188,308]},
  '26':{x:.386,z:-.25,shoulder:1.255,floor:.52,passenger:true,transmit:.18,tint:.45,windowFaces:[1348,698]},
  '29':{x:.345,z:.015,shoulder:.951,floor:.40,passenger:false,transmit:.18,tint:.45,windowFaces:[2806,1056]}
});
const templates=new Map();
const trim=mat(0xffffff,.82,.025,{side:T.DoubleSide,forceSinglePass:true});
// The extra occupant is validated only for the existing measured Odyssey seat.
 // Reuse the native birth's identity, service station and already sampled
 // factor; no additional route RNG draw, time or camera dependence.
export function trafficPassenger(car){
 if(!Number.isInteger(car?.id)||!Number.isInteger(car.service)||!Number.isFinite(car.factor))return null;
 let seed=Math.imul(car.id+1,0x9e3779b1)^Math.imul(car.service+1,0x85ebca6b)^Math.floor(car.factor*0x1000000);
 seed=Math.imul(seed^(seed>>>16),0x7feb352d);seed=Math.imul(seed^(seed>>>15),0x846ca68b);
 return ((seed^(seed>>>16))>>>0)<0x70000000
}
function geometry(id,q,passenger){
 const key=q.passenger&&!passenger?id+':driver':id;
 if(templates.has(key))return templates.get(key);
 const b=new Batch(),{x,z,shoulder:y,floor}=q;
 // One dark, minimal internal visual shell; no hidden detailed cabin, no new
 // collisions, no bones, no animation, and one shared draw for all passengers.
 b.box(trim,[0,floor-.04,z+.40],[1.04,.08,1.30],0,null,0x15191e);
 b.box(trim,[0,y-.205,z-.46],[1.04,.23,.27],0,null,0x202327);
 b.box(trim,[0,y-.22,z+.87],[1.05,.48,.12],0,null,0x1c2024);
 for(const t of [-x,x]){
  b.box(trim,[t,y-.18,z+.19],[.405,.43,.115],0,[-.10,0,0],0x293037);
  b.box(trim,[t,y+.11,z+.19],[.19,.17,.12],0,null,0x272d32);
  b.box(trim,[t,y-.38,z-.03],[.40,.10,.39],0,null,0x272d32);
 }
 b.ring(trim,[-x,y-.15,z-.41],'z',.151,.013,12,4,0x23282d);
 occupant(b,trim,-x,z,y,0x33404a,0x272323,'car',0);
 if(passenger)occupant(b,trim,x,z+.035,y-.032,0x65534a,0x4c3a30,false,0);
 const holder=new T.Group(),mesh=b.finish(holder,'Traffic occupants',false,false)[0];mesh.geometry.computeBoundingSphere();templates.set(key,mesh.geometry);return mesh.geometry;
}
export function prepareTrafficOccupants(body,id,withPassenger=true){
 id=String(id);const q=cabin[id];if(!q)return null;
 const windows=[];body.traverse(n=>{if(n.isMesh&&n.material.name==='Glazing'&&!n.material.transparent)windows.push(n)});
 if(windows.length!==1||!q.windowFaces.includes(windows[0].geometry.index?.count/3??windows[0].geometry.attributes.position.count/3))return null;
 // Private clone only on verified cabin glazing. Cache nothing on source
 // templates; lamps, body color, trim and all other original materials stay.
 const original=windows[0].material;let glass=null,layer=null,shown=false,disposed=false,passenger=!!(q.passenger&&withPassenger);
 function build(){
  glass=original.clone();glass.transparent=true;glass.opacity=1-q.transmit;glass.color.multiplyScalar(q.tint);glass.depthWrite=true;glass.forceSinglePass=true;
  layer=new T.Mesh(geometry(id,q,passenger),trim);layer.name='Traffic occupants · cabin';layer.castShadow=false;layer.receiveShadow=false;layer.visible=false;layer.userData.keep=true;layer.userData.occupants=passenger?2:1;body.add(layer)
 }
 const show=near=>{if(disposed||near===shown)return;if(near&&!layer)build();shown=near;if(layer)layer.visible=near;windows[0].material=near?glass:original};
 return {show,setPassenger(value){
  const next=!!(q.passenger&&value);if(disposed||next===passenger)return;
  passenger=next;
  if(layer){layer.geometry=geometry(id,q,passenger);layer.userData.occupants=passenger?2:1}
 },update(distance,constrained){const limit=constrained?12:21;show(distance<limit+(shown?2:0))},dispose(){if(disposed)return;disposed=true;windows[0].material=original;layer?.removeFromParent();glass?.dispose()},get layer(){return layer},window:windows[0]};
}
