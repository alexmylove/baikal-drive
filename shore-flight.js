import * as T from 'three';
import {clamp,mix,smooth,LENGTH} from './route.js';
import {createFlightCourse} from './flight-course.js';
import {makeLongFlightScenery} from './flight-scenery.js';
import {bench,stand,canRest} from './shore-rest.js';
import {makeFlightRelief} from './flight-relief.js';
import {footPoint} from './foot-path.js';

const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const point=(x,z)=>({x:bench.x+x*bench.rx+z*bench.fx,z:bench.z+x*bench.rz+z*bench.fz});
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*u*(10+u*(6*u-15))};
export const duration=39,loopPeriod=46;
const join=14,omega=2*Math.PI/loopPeriod,Rx=50,Rz=72,Cz=78;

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

// Smooth entry into a bounded, periodic coastal loop. Match position,
// velocity and acceleration at the join; the world streaming anchor stays
// at the bench. No end stop or look-at-player zoom: the lens follows the gull.
export function arc(t,eye){
 const phi=omega*((Math.max(0,t-join))%loopPeriod);
 let x,z,dx,dz;
 if(t<join){
  const u=clamp(t/join,0,1),v=Rz*omega*join,X=.5*Rx*omega*omega*join*join;
  const a=10*Cz-4*v,b=-15*Cz+7*v,c=6*Cz-3*v;
  x=X*u**3*(1-u)**2;z=u**3*(a+u*(b+u*c));
  dx=X*u*u*(3-8*u+5*u*u);dz=u*u*(3*a+u*(4*b+u*5*c))
 }else{
  x=Rx*(1-Math.cos(phi));z=Cz+Rz*Math.sin(phi);
  dx=Rx*Math.sin(phi);dz=Rz*Math.cos(phi)
 }
 const p=point(x,z),climb=ease(t,0,22);
 const y=t<22?mix(eye,101,climb):78+23*Math.cos(omega*((t-22)%loopPeriod));
 const turn=Math.atan2(dx,dz)*ease(t,0,5),bank=ease(t,8,join+4);
 return {...p,y,yaw:bench.h+turn,
  pitch:.205-.29*ease(t,0,11)-.18*ease(t,9,23)+.045*Math.sin(phi)*bank,
  roll:-.11*bank+.017*Math.sin(t*.57)*bank,
  lens:ease(t,0,9),haze:smooth(t,0,12)}
}

// One small faceted gull. Articulated outer primaries lag the shoulders.
// The silhouette glides through the exhale and stays in the lead.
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
   group.visible=t>.8;
   if(!group.visible)return;
   const enter=ease(t,.8,11),beat=Math.sin(t*3.6);
   // Short sets of strokes, then glide. The same bird remains ahead even
   // while credits are shown and on every orbit.
   const flap=(1-smooth(t,7,13))*.42+.28*smooth(Math.sin(t*.22),.57,.98);
   for(const {inner,outer,d} of wings){
    inner.rotation.z=d*(beat*flap-.038+.068*Math.sin(t*.81));
    outer.rotation.z=d*(.37*flap*Math.sin(t*5.3-1.1)+.09)
   }
   const dist=3.1+enter*2.35;
   group.position.set(dist*(.22+.075*Math.sin(.31*t)),dist*(-.036+.045*Math.sin(.65*t)),-dist);
   group.position.applyQuaternion(cam.quaternion).add(cam.position);
   group.quaternion.copy(cam.quaternion);group.rotateY(-.18*Math.cos(t*.31));
   group.rotateZ(-.19*Math.sin(t*.36));group.rotateX(.09*beat*flap);
   mat.color.setScalar(1-.66*(night||0));mat.opacity=smooth(t,.8,5.4)
  },
  dispose(){group.removeFromParent();for(const geo of parts)geo.dispose();mat.dispose()}
 }
}

const packKeys=['count','phase','elapsed','age','remaining','shed','fall','hitAge','hitSide','jolt','cinematicHold','cinematicHidden','cinematicSlow','lucky','luckyInHand','drawSlot','blockedLuckyAt'];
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
  // Already lighting or smoking? Continue that very cigarette instead of
  // replacing it. For a very short stub hold only its remaining paper at
  // its existing visible length during the three temporary puffs.
  const existing=['pack','light','smoke','puff','exhale'].includes(pack.phase)&&pack.remaining>0;
  if(existing){
   pack.cinematicHold=pack.remaining<.55;
   // Keep the same lit cigarette and phase without an animation jump.
   if(!pack.cinematicSlow&&pack.phase==='puff')pack.elapsed*=3/1.08;
   if(!pack.cinematicSlow&&pack.phase==='exhale')pack.elapsed*=4.2/2.27;
  }
  pack.cinematicHidden=false;pack.cinematicSlow=true;
  this.active=true;this.paused=false;this.credits=false;this.age=0;this.puffs=existing&&pack.phase==='puff'?1:0;
  this.third=null;this.lift=null;this.haze=0;this.bird=null;this.rolling=existing;this.newCigarette=false;this.spent=null;this.noSmoke=false;this.viewPoint=null;
  this.course=createFlightCourse(stage.world.route);
  this.scenery=makeLongFlightScenery(stage.world);stage.scene.add(this.scenery.group);
  this.prepared=shoreReady(stage.world,true);
  this.bird=gull(stage.scene);
  this.relief=makeFlightRelief(stage.world);this.relief.group.visible=false;stage.scene.add(this.relief.group);
  this.onChange?.('begin')
 }
 pause(value){
  if(!this.active||value===this.paused)return;
  this.paused=value;
  if(value)this.walk.stage.smoke.sound.stop();
  this.onChange?.(value?'pause':'resume')
 }
 markSpent(pack){
  if(!this.newCigarette||this.spent)return;
  if(pack.phase==='light'&&pack.elapsed>=.722||['smoke','puff','exhale'].includes(pack.phase)){
   this.spent={count:pack.count,phase:'idle',remaining:0,lucky:pack.lucky};
   this.onCigaretteSpent?.(this.spent)
  }
 }
 frame(dt,cam){
  if(this.paused)return;
  const w=this.walk,{stage}=w,pack=stage.smoke;
  this.age+=dt;
  this.relief.step();
  const age=this.age,blend=ease(age,0,1.7);
  this.prepared||=shoreReady(stage.world);
  this.markSpent(pack);
  if(!this.rolling&&!this.noSmoke&&age>=1.9&&pack.phase==='idle'){
   // An actually empty migrated/replayed pack stays empty. The greeting
   // still works as a quiet breath and flight, without a fictitious refill.
   if(!pack.count){this.noSmoke=true;this.third=age+1.3}
   else{
    // At the eligible final bench, use the actual reserved item if present.
    // The central action gate rejects this path anywhere else.
    if(!pack.action(true))return this.stop();
    this.rolling=true;this.newCigarette=true
   }
  }
  if(this.rolling&&pack.canPuff&&this.puffs<3&&age>=3.2&&pack.elapsed>1.82){
   if(!pack.action())return this.stop();
   if(++this.puffs===3)this.third=age
  }
  if(this.third!==null&&this.lift===null&&(this.noSmoke?age>=this.third+5.1:pack.phase==='exhale'&&pack.elapsed>=1.8)){
   if(this.prepared)this.lift=age;
   else return this.stop()
  }
  if(age>46&&this.lift===null)return this.stop();
  const t=this.lift===null?0:age-this.lift;
  const head=this.third===null?0:ease(age-this.third,0,4.6);
  const a=this.course.frame(t,this.eye);
  if(this.lift!==null)this.scenery.step(a);
  const remote=this.scenery.usesScenery();
  this.viewPoint=remote?stage.world.route.at(clamp(a.s??0,0,LENGTH)):null;
  if(t>2.25)pack.cinematicHidden=true;
  if(t<4){
   if(w.mesh.root.visible&&blend>=.82){w.mesh.root.visible=false;w.trail(null)}
  }else if(!w.mesh.root.visible){
   // Pose the existing avatar once, behind the departing lens, so the
   // return shot sees the sitter. The flight transform below owns the lens.
   w.camera(dt,cam,true)
  }
  this.haze=a.haze;
  // Render-only coast backdrop follows the same stationary stream anchor.
  this.relief.group.visible=t>.5&&!remote;
  if(t>.5&&cam.far<2200){this.oldFar??=cam.far;cam.far=2200}
  const breath=.004*Math.sin(age*2.7)*(1-head);
  cam.position.set(a.x,a.y+breath,a.z).lerp(this.start.position,1-blend);
  cam.rotation.set(mix(-.326+breath,a.pitch,head),-a.yaw,a.roll,'YXZ');
  cam.quaternion.slerp(this.start.rotation,1-blend);
  const fov=cam.aspect<1?78:66;
  cam.fov=mix(this.start.fov,mix(fov,cam.aspect<1?67:55,a.lens),blend);
  cam.near=mix(this.start.near,.016,blend)+.31*smooth(t,.35,3.3);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  this.bird?.update(t,cam,stage.light?.night);
  const veil=.51*smooth(t,0,1.7)*(1-smooth(t,1.7,6.2));
  const end=this.course.creditsAt;
  this.onFrame?.(veil,.55*smooth(t,end-5,end));
  if(t>=end&&!this.credits){this.credits=true;this.onChange?.('credits')}
 }
 stop(){
  this.cancel();
  if(!this.active)return;
  const w=this.walk,{camera:cam,smoke:pack}=w.stage;
  this.markSpent(pack);
  this.active=false;this.paused=false;this.credits=false;this.haze=0;
  this.bird?.dispose();this.bird=null;this.relief?.dispose();this.relief=null;
  this.scenery?.dispose();this.scenery=null;this.course=null;this.viewPoint=null;
  if(this.oldFar!=null){cam.far=this.oldFar;this.oldFar=null}
  pack.reset();Object.assign(pack,this.before);
  if(this.spent){
   Object.assign(pack,this.spent,{elapsed:0,age:0,shed:0,luckyInHand:false,drawSlot:0,cinematicHold:false,cinematicHidden:false,cinematicSlow:false});
  }
  cam.position.copy(this.start.position);cam.quaternion.copy(this.start.rotation);
  cam.fov=this.start.fov;cam.near=this.start.near;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  w.mesh.root.visible=this.start.visible;w.input={};w.puffDue=false;w.shoot=false;
  w.ui(pack);this.onChange?.('end')
 }
}
