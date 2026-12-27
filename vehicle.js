import * as T from 'three';
import { group,clamp } from './vehicle-mesh.js';
import { buildBody,buildWheels,carMaterials } from './vehicle-body.js';
import { contactShadow } from './vehicle-traffic.js';
import { buildCabin } from './vehicle-cabin.js';
import { deformation } from './vehicle-damage.js';
export { createTrafficCar } from './vehicle-traffic.js';

const AXLES=['Wheel_FL','Wheel_FR','Wheel_RL','Wheel_RR'];

/**
 * Vehicle pose in SI units. The caller owns root.position/yaw/grade.
 * body is a suspension-only frame, suitable for body.localToWorld(eye.clone()).
 * Positive steering is right. wheelSpin is the integral of forward speed / radius.
 */
export function createCar(){
  const root=group(null,'Jetta');
  const body=group(root,'Sprung mass');
  const m=carMaterials();
  const { external,mirrorShell,cowl,season,mirrors:side }=buildBody(body,m);
  const wheels=buildWheels(root,m);
  const cabin=buildCabin(body,m);
  const eye=new T.Vector3(-.351,1.181,.244);
  const mirrors=[cabin.rearview,...side];
  const shade=contactShadow(root,4.612,1.767,.025,true);
  const pivot=new T.Vector3(0,.54,0);
  let custom=null,customWheels=[],customOwner=null,customVisible=true,cockpit=false,lastPose={};
  const {damage,resetDamage}=deformation(body,external,m,()=>!!custom);
  function showModel(){
    external.visible=!custom&&!cockpit;
    cowl.visible=cockpit;
    mirrorShell.visible=!custom||cockpit;
    for(const mirror of side)mirror.visible=cockpit;
    if(custom)custom.visible=!cockpit;
    wheels.forEach((w,i)=>{
      w.stock.visible=!customWheels[i];
      w.steer.visible=!cockpit;
    });
    cabin.group.visible=cockpit;
  }
  /**
   * Accept an already loaded GLTF.scene, or null to restore the stock model.
   * See vehicle-model.md for pivots and the optional independent wheel nodes.
   * The incoming scene is adopted in place; ownership of resources stays with
   * the loader, so cached geometry remains valid when switching exteriors.
   */
  function setExterior(model){
    if(model===custom)return;
    if(model&&!model.isObject3D)throw new TypeError('Expected a THREE.Object3D or null');
    for(const entry of customWheels)if(entry){
      const {node,owner,bind,rotor,position,rotation,scale}=entry;
      owner.add(node);
      node.position.copy(position);node.quaternion.copy(rotation);node.scale.copy(scale);
      node.matrix.copy(bind);node.matrixWorldNeedsUpdate=true;
      rotor.removeFromParent();
    }
    customWheels=[];
    if(custom){
      custom.visible=customVisible;
      body.remove(custom);
      if(customOwner)customOwner.add(custom);
      customOwner=null;
    }
    custom=model??null;
    if(custom){
      customOwner=custom.parent;customVisible=custom.visible;
      body.add(custom);body.updateWorldMatrix(true,true);
      const inverseBody=new T.Matrix4().copy(body.matrixWorld).invert();
      customWheels=AXLES.map((name,i)=>{
        const node=custom.getObjectByName(name);
        if(!node||node===custom)return null;
        const owner=node.parent,bind=node.matrix.clone(),axle=wheels[i];
        const position=node.position.clone(),rotation=node.quaternion.clone(),scale=node.scale.clone();
        const rotor=group(axle.steer,'Imported rotor');
        // Bind in the rest pose even when switching models mid-corner.
        const {x,z}=axle.steer.position;
        const local=new T.Matrix4().makeTranslation(-x,-.317,-z).multiply(inverseBody).multiply(node.matrixWorld);
        rotor.add(node);rotor.rotation.x=axle.spin.rotation.x;
        node.matrix.copy(local);local.decompose(node.position,node.quaternion,node.scale);
        return {node,owner,bind,rotor,position,rotation,scale};
      });
    }
    showModel();
  }
  function setCockpit(value){
    if(cockpit===!!value)return;
    cockpit=!!value;showModel();
    if(cockpit)cabin.update(lastPose);
  }
  function update(s={}){
    lastPose=s;season(!!s.winter);
    const steer=clamp(s.steer??0,-.8,.8),delta=Math.tan(steer);
    body.rotation.set(s.pitch??0,0,s.roll??0,'ZXY');
    body.position.copy(pivot).applyQuaternion(body.quaternion).negate().add(pivot);
    body.position.y+=s.heave??0;
    for(let i=0;i<4;i++){
      const wheel=wheels[i],swivel=wheel.steer;
      swivel.position.y=.317+(s.wheels?.[i]??0);
      swivel.rotation.y=-(s.wheelSteer?.[i]??(i<2?Math.atan(delta/(1-swivel.position.x*delta/2.65)):0));
      wheel.spin.rotation.x=-(s.wheelSpins?.[i]??s.wheelSpin??0);
      if(customWheels[i])customWheels[i].rotor.rotation.x=wheel.spin.rotation.x;
    }
    const brake=clamp(+s.brake||0);
    const engine=s.engine!==false&&!s.engineOff;
    const lights=engine&&(s.lights??true);
    m.stopGlow.visible=brake>.01;m.stopGlow.opacity=brake*.316;
    m.lowGlow.visible=lights;m.lowGlow.opacity=lights?.206:0;
    m.highStop.emissiveIntensity=brake*1.41;
    m.brake.emissiveIntensity=(lights?.16:.024)+brake*1.126;
    m.stop.emissiveIntensity=(lights?.135:.032)+brake*.994;
    m.diode.emissiveIntensity=(lights?.36:.081)+brake*1.664;
    m.day.emissiveIntensity=lights?2.36:engine?.73:0;
    m.light.emissiveIntensity=lights?2.64:.035;
    m.reverse.emissiveIntensity=engine&&s.gear===-1?1.62:0;
    if(cockpit)cabin.update(s);
  }
  update();showModel();
  return {root,body,eye,wheels,mirrors,shade,setCockpit,setExterior,setHands:cabin.setHands,update,damage,resetDamage};
}
