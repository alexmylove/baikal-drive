import * as T from 'three';
import {clamp,mix,smooth} from './route.js';
import {bench,stand,canRest} from './shore-rest.js';
import {footPoint} from './foot-path.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const point=(x,z)=>({x:bench.x+x*bench.rx+z*bench.fx,z:bench.z+x*bench.rz+z*bench.fz});
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*u*(10+u*(6*u-15))};
export const duration=39;

// The A* mesh has a 46 cm pitch. A diagonal across its last two nodes can
// graze the corner of the seat. Approach the open strip between bench and fire
// from either flank, validating the *whole* chord with live foot contacts.
export function seatRoute(sim,from,front){
 const x=from.x-bench.x,z=from.z-bench.z;
 const side=Math.sign(x*bench.rx+z*bench.rz)||1;
 const along=x*bench.fx+z*bench.fz;
 const candidates=[[front]];
 for(const sign of [side,-side]){
  const corner=point(1.58*sign,1.08);
  candidates.push([corner,front],[point(1.58*sign,along<0?-.95:3.54),corner,front])
 }
 for(const nodes of candidates){
  let p=from;
  for(const node of nodes){
   const start=p,n=Math.max(1,Math.ceil(gap(p,node)/.05));
   for(let i=1;i<=n&&p;i++)p=footPoint(sim,mix(start.x,node.x,i/n),mix(start.z,node.z,i/n),p.s,p.h);
   if(!p)break
  }
  if(p)return nodes
 }
 return null
}

// Stay inside the normal streamed footprint. The 3×3 centre tiles contain
// the entire arc and the near shore. The existing queue remains the only
// producer, with its normal one-job and asynchronous sector budgets.
export function shoreReady(world,prioritize=false){
 const cx=Math.floor(bench.x/160),cz=Math.floor(bench.z/160);
 const near=(x,z)=>Math.abs(x-cx)<=1&&Math.abs(z-cz)<=1;
 if(prioritize&&world.pending?.length){
  const rank=j=>j.sector?1:near(Math.floor(j.x/160),Math.floor(j.z/160))?0:2;
  world.pending.sort((a,b)=>rank(a)-rank(b))
 }
 if(!world.segments.has(286))return false;
 for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)if(!world.cells.has(x+':'+z))return false;
 return true
}

// One continuous lens. A cubic in the seat's right/forward frame, with a
// separate gaze leading the bank. No yaw wrap and zero end velocities.
export function arc(t,eye){
 const u=.5-.5*Math.cos(Math.PI*clamp(t/duration,0,1)),v=1-u;
 const p=point(3*v*u*u*145+26*u**3,3*v*v*u*197+3*v*u*u*165+36*u**3);
 const climb=smooth(t,0,22),home=ease(t,21,duration);
 const turn=smooth(t,6,35),bank=Math.sin(Math.PI*turn);
 return {...p,y:mix(eye,101,climb)-73*home,
  yaw:bench.h+(Math.PI+.625)*turn,
  pitch:.205-.29*ease(t,0,11)-.22*ease(t,10,26)-.20*home,
  roll:-.129*bank+.021*Math.sin(t*.57)*Math.sin(Math.PI*u),
  lens:ease(t,0,9),haze:smooth(t,0,12)}
}

// One small faceted gull. Articulated outer primaries lag the shoulders.
// The silhouette glides through the exhale, leads the bank and peels away.
function gull(scene){
 const group=new T.Group(),parts=[],wings=[];
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false});
 function part(parent,faces){
  const geo=new T.BufferGeometry(),pos=[],rgb=[];
  for(const [a,b,c,color] of faces){
   pos.push(...a,...b,...c);
   const tone=new T.Color(color);for(let i=0;i<3;i++)rgb.push(tone.r,tone.g,tone.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  const mesh=new T.Mesh(geo,mat);parent.add(mesh);parts.push(geo);return mesh
 }
 const white=0xfffdf6,silver=0xb3c4d2,grey=0x8097aa,ink=0x2b3038;
 const head=[0,.058,-.235],belly=[0,-.074,-.028],back=[0,.063,.01],tail=[0,.014,.225];
 for(const d of [-1,1]){
  const root=[d*.063,.006,-.013],cheek=[d*.045,.015,-.172];
  part(group,[[head,back,root,white],[head,root,cheek,white],[cheek,root,belly,silver],
   [head,cheek,[0,.019,-.30],0xe8a843],[back,tail,root,silver],[root,tail,belly,grey],
   [tail,[d*.102,.036,.298],root,white],[tail,[d*.102,.036,.298],[0,.02,.28],silver]]);
  const a=[d*.324,.061,-.075],b=[d*.318,.041,.09],ridge=[d*.18,.069,-.01];
  const inner=part(group,[[[0,.032,-.114],ridge,a,white],[a,ridge,b,silver],
   [b,ridge,[0,.038,.128],grey],[[0,.038,.128],ridge,[0,.032,-.114],silver]]);
  const lead=[0,0,0],edge=[d*.24,-.05,.053],tip=[d*.416,-.056,.191],heel=[d*.23,-.063,.16];
  const outer=part(inner,[[lead,edge,heel,silver],[lead,heel,[0,-.02,.165],grey],
   [edge,tip,heel,ink],[heel,[d*.342,-.064,.202],edge,ink]]);
  outer.position.set(...a);wings.push({d,inner,outer})
 }
 group.name='Байкал · чайка';group.visible=false;scene.add(group);
 return {
  update(t,cam,night){
   group.visible=t>.3&&t<36;
   if(!group.visible)return;
   const enter=ease(t,.3,5),exit=ease(t,30,36),beat=Math.sin(t*5.3);
   const flap=(1-smooth(t,4,8))*.51+.33*smooth(t,26,29);
   for(const {inner,outer,d} of wings){
    inner.rotation.z=d*(beat*flap-.038+.068*Math.sin(t*.81));
    outer.rotation.z=d*(.37*flap*Math.sin(t*5.3-1.1)+.09)
   }
   const dist=3.1+enter*4.4+exit*5.8;
   group.position.set(dist*(.13*Math.sin(.31*t)-.63*exit),dist*(-.1+.043*Math.sin(.65*t)+.31*exit),-dist);
   group.position.applyQuaternion(cam.quaternion).add(cam.position);
   group.quaternion.copy(cam.quaternion);group.rotateY(-.18*Math.cos(t*.31)+.75*exit);
   group.rotateZ(-.22*Math.sin(t*.36)+.52*exit);group.rotateX(.09*beat*flap);
   mat.color.setScalar(1-.8*(night||0));mat.opacity=smooth(t,.3,2.9)*(1-smooth(t,32,36))
  },
  dispose(){group.removeFromParent();for(const geo of parts)geo.dispose();mat.dispose()}
 }
}

const packKeys=['count','phase','elapsed','age','remaining','shed','fall','hitAge','hitSide','jolt'];
export class ShoreFlight {
 constructor(walk){this.walk=walk;this.active=false;this.paused=false;this.haze=0}
 get eligible(){
  const {sim,active,mode}=this.walk;
  return active&&mode==='walk'&&sim.completed&&sim.arrived&&sim.parking
 }
 get guided(){return this.eligible&&gap(this.walk.p,bench)<85}
 // This token belongs to one successful H / touch route only. Neither sit
 // pose nor a loaded completed save can mint a token on its own.
 arm(path){this.ticket=this.eligible?path:null}
 seated(path){this.pending=!!path&&path===this.ticket;this.ticket=null}
 cancel(){this.pending=false;this.ticket=null}
 settle(cam){
  const w=this.walk;
  if(!this.pending)return;
  if(!w.seated||!this.eligible||!canRest(w.p)||gap(w.p,stand)>.05){this.cancel();return}
  if(w.pose<1)return;
  this.cancel();
  const {stage}=w,pack=stage.smoke;
  this.start={position:cam.position.clone(),rotation:cam.quaternion.clone(),near:cam.near,fov:cam.fov,visible:w.mesh.root.visible};
  this.eye=w.y+1.25;
  this.before=Object.fromEntries(packKeys.map(k=>[k,pack[k]]));
  pack.reset();
  this.active=true;this.paused=false;this.credits=false;this.age=0;this.puffs=0;
  this.third=null;this.lift=null;this.haze=0;this.bird=null;this.rolling=false;
  this.prepared=shoreReady(stage.world,true);
  this.bird=gull(stage.scene);
  this.onChange?.('begin')
 }
 pause(value){
  if(!this.active||value===this.paused)return;
  this.paused=value;
  if(value)this.walk.stage.smoke.sound.stop();
  this.onChange?.(value?'pause':'resume')
 }
 frame(dt,cam){
  if(this.paused||this.credits)return;
  const w=this.walk,{stage}=w,pack=stage.smoke;
  this.age+=dt;
  const age=this.age,blend=ease(age,0,1.7);
  this.prepared||=shoreReady(stage.world);
  if(!this.rolling&&age>=1.72){
   // Borrow the existing hand rig and synthetic sounds. This cinematic
   // cigarette is temporary, even if the personal pack was already empty.
   this.rolling=true;
   if(!pack.action())return this.stop()
  }
  if(this.rolling&&pack.canPuff&&this.puffs<3&&pack.elapsed>.61){
   if(!pack.action())return this.stop();
   if(++this.puffs===3)this.third=age
  }
  if(this.third!==null&&this.lift===null&&pack.phase==='exhale'&&pack.elapsed>=.35){
   if(this.prepared)this.lift=age;
   else return this.stop()
  }
  if(age>24&&this.lift===null)return this.stop();
  const t=this.lift===null?0:age-this.lift;
  const head=this.third===null?0:ease(age-this.third,0,1.43);
  const a=arc(t,this.eye);
  if(t>1.55&&pack.phase!=='idle')pack.reset();
  if(t<4){
   if(w.mesh.root.visible&&blend>=.82){w.mesh.root.visible=false;w.trail(null)}
  }else if(!w.mesh.root.visible){
   // Pose the existing avatar once, behind the departing lens, so the
   // return shot sees the sitter. The flight transform below owns the lens.
   w.camera(dt,cam,true)
  }
  this.haze=a.haze;
  const breath=.004*Math.sin(age*2.7)*(1-head);
  cam.position.set(a.x,a.y+breath,a.z).lerp(this.start.position,1-blend);
  cam.rotation.set(mix(-.326+breath,a.pitch,head),-a.yaw,a.roll,'YXZ');
  cam.quaternion.slerp(this.start.rotation,1-blend);
  const fov=cam.aspect<1?78:66;
  cam.fov=mix(this.start.fov,mix(fov,cam.aspect<1?67:55,a.lens),blend);
  cam.near=mix(this.start.near,.016,blend)+.31*smooth(t,.16,1.55);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  this.bird?.update(t,cam,stage.light?.night);
  const veil=.63*smooth(t,0,1.1)*(1-smooth(t,1.1,3.8));
  this.onFrame?.(veil,smooth(t,35,duration));
  if(t>=duration){this.credits=true;this.onChange?.('credits')}
 }
 stop(){
  this.cancel();
  if(!this.active)return;
  const w=this.walk,{camera:cam,smoke:pack}=w.stage;
  this.active=false;this.paused=false;this.credits=false;this.haze=0;
  this.bird?.dispose();this.bird=null;
  pack.reset();Object.assign(pack,this.before);
  cam.position.copy(this.start.position);cam.quaternion.copy(this.start.rotation);
  cam.fov=this.start.fov;cam.near=this.start.near;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  w.mesh.root.visible=this.start.visible;w.input={};w.puffDue=false;w.shoot=false;
  w.ui(pack);this.onChange?.('end')
 }
}
