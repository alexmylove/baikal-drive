// Structural panel classes are derived from connected shells. No vertex
// numbers are baked in: Meshopt may reorder the quantised Web mesh.
import * as T from 'three';
import {clamp,smooth,group,mat,Batch,PI} from './vehicle-mesh.js';

export const HOOD=1,WING=2,FRONT=3,REAR=4,LEFT=5,RIGHT=6;
const sq=x=>x*x;
function classify(name,c){
  const [x0,x1,y0,y1,z0,z1]=c;
  if(name.startsWith('Door_')){
    const mirror=y0>.908&&y1>.933&&z0>-.861&&z1<-.524&&Math.max(-x0,x1)>.877;
    return mirror?(name[5]==='L'?LEFT:RIGHT):0;
  }
  if(name==='Frame_CandyWhite'){
    if(z0<-2.03&&z1<-.905&&y0>.715&&x0<-.595&&x1>.595)return HOOD;
    if(z0<-1.611&&z1<-.781&&y1>.665&&(x0>.672||x1<-.672))return WING;
  }
  if(name==='Frame_Seal'&&z0<-.931&&z1<-.913&&y0>.719&&y1>.727&&
    (z0<-1.827||z1<-1.835))return HOOD;
  if(z1<-1.652&&y1<.641&&y0>.196&&z0<-1.851)return FRONT;
  if(z1<-1.688&&y1<.455&&z0<-1.881)return FRONT;
  // The removable rear valance is a separate shell. Leave exhaust tips,
  // crash structure and the trunk with the car, including its numberplate.
  if(z0>1.786&&z1>2.112&&y1<.46&&name!=='Frame_Steel'&&name!=='Frame_Deep'&&
    !(x0>-.604&&x1<-.396&&y0<.369))return REAR;
  return 0;
}
export function* identifySteps(layer,sliced=false){
  const geo=layer.geo,p=layer.world,id=new Int32Array(p.length/3),idx=geo.index.array;
  for(let i=0;i<id.length;i++){if(sliced&&i%4096===0)yield;id[i]=i}
  function root(i){
    while(id[i]!==i){id[i]=id[id[i]];i=id[i]}
    return i;
  }
  for(let i=0;i<idx.length;i+=3){
    if(sliced&&i%6144===0)yield;
    const c=root(idx[i]);id[root(idx[i+1])]=c;id[root(idx[i+2])]=c;
  }
  const groups=new Map();
  for(let j=0;j<id.length;j++){
    if(sliced&&j%4096===0)yield;
    const i=3*j,r=id[j]=root(j);
    const x=p[i],y=p[i+1],z=p[i+2];
    let a=groups.get(r);
    if(!a){groups.set(r,[x,x,y,y,z,z]);continue}
    a[0]=Math.min(a[0],x);a[1]=Math.max(a[1],x);
    a[2]=Math.min(a[2],y);a[3]=Math.max(a[3],y);
    a[4]=Math.min(a[4],z);a[5]=Math.max(a[5],z);
  }
  const tag=new Uint8Array(id.length);
  let n=0;
  for(const [k,c] of groups){if(sliced&&n++%1024===0)yield;tag[k]=classify(layer.o.name,c)}
  let flags=0;
  for(let i=0;i<id.length;i++){if(sliced&&i%4096===0)yield;tag[i]=tag[id[i]];flags|=1<<tag[i]}
  layer.tags=tag;layer.flags=flags;layer.originalIndex=geo.index;
  layer.door=layer.o.name.startsWith('Door_');
}
export function identify(layer){for(const _ of identifySteps(layer)){} }

export function hinges(hits,followHood=false){
  const states=[],choose=(id,h,energy)=>{
    // A later central blow can have more energy but less leverage than
    // the corner hit that tore the bumper free. Never relatch that joint.
    const bumper=id===FRONT||id===REAR;
    const off=bumper?energy>.746&&h.impact>=(id===FRONT?21.4:20.8)-4.18*smooth(.207,.734,Math.abs(h.x)):
      id>=LEFT&&energy>.589;
    const prev=states[id];
    // Joint engagement saturates before the crease and backing do.
    // At equal engagement keep the deeper load, even on a second strike.
    const deeper=prev&&prev.energy===energy&&(bumper||id===HOOD)&&
      // The hood keeps collapsing beyond the bumper's 30 m/s plateau.
      // Rank equally engaged loads by actual impact, retaining the first tie.
      (followHood&&id===HOOD?h.impact:Math.min(30,h.impact))>prev.impact;
    if(energy>0&&(!prev||(prev.off===off?prev.energy<energy||deeper:off)))
      states[id]={id,hit:h,x:h.x,z:h.z,energy,off,sign:Math.sign(h.x)||1,impact:h.impact};
  };
  // Keep a separate load on each front wing. A new strike on the other
  // side must not replace an existing fold when the saved hits are replayed.
  const wings=states.wings=[null,null];
  for(const h of hits){
    if(h.roof)continue;
    const ax=Math.abs(h.x),front=smooth(-1.543,-1.933,h.z),rear=smooth(1.776,2.218,h.z);
    const nose=front*smooth(.127,.858,-h.nz);
    const end=rear*smooth(.24,.817,h.nz);
    choose(HOOD,h,nose*smooth(5.5,20.5,h.impact));
    const wing=smooth(4.7,17.4,h.impact)*smooth(-.827,-1.453,h.z)*smooth(.059,.564,ax);
    if(wing>0){
      for(let i=0;i<2;i++){
        const direct=i===+(h.x>0);
        // Only a full-width nose strike can load the far wing.
        if(!direct&&h.z>=-1.385)continue;
        const energy=direct?wing:wing*.089;
        if(wings[i]&&wings[i].energy>=energy)continue;
        const load=wings[i]={id:WING,hit:h,x:h.x,z:h.z,energy,off:false,sign:Math.sign(h.x),impact:h.impact};
        if(!states[WING]||energy>states[WING].energy)states[WING]=load
      }
    }
    choose(FRONT,h,nose*smooth(3.88,17.8,h.impact));
    choose(REAR,h,end*smooth(4.6,18.55,h.impact));
    if(ax>.641&&Math.abs(h.z+.641)<.603&&Math.abs(h.nx)>.494)
      choose(h.x<0?LEFT:RIGHT,h,smooth(4.7,10.38,h.impact)*(1-.331*Math.abs(h.z+.641)));
  }
  let detach=0;
  for(const h of states){
    if(!h)continue;
    const corner=smooth(.207,.734,Math.abs(h.x));
    if(h.id===FRONT||h.id===REAR){
      h.slack=Math.min(.159,h.energy*(.095+.071*corner));
    }
    if(h.id===HOOD){
      h.force=smooth(10,30,h.impact);
      h.collapse=smooth(15,38,h.impact);
      h.lip=smooth(15,19,h.impact);
      h.retreat=.102+.124*h.force;
      h.pleat=.031+.056*h.force
    }
    if(h.off)detach|=1<<h.id;
  }
  states.detach=detach;
  return states;
}
// The bonnet buckles along a skewed line normal to the load. Its hinges stay
// put at the windshield while the grille-side lip rises off the broken latch.
export function bend(x,y,z,part,states,D){
  const h=part===WING?states.wings[+(x>0)]:states[part];
  if(!h)return 0;
  const energy=h.energy;
  if(part===HOOD){
    const t=clamp((-z-.984)/1.143);
    const peak=.588+.099*h.sign*x;
    const crest=Math.max(0,1-Math.sqrt(sq(t-peak)+sq(.027))/(t<peak?peak:1-peak));
    const local=.576+.424*Math.exp(-sq((x-.51*h.x)/.574));
    const kink=energy*smooth(.01,.185,t)*local;
    // Leave the driver's sightline over the cowl clear. The crease shortens
    // the bonnet more than it lifts the sheet, even in a second impact.
    const force=h.force;
    const buckle=crest*(.161+force*(.159+.044*Math.sin(12*x-5*t))+.021*Math.sin(13*x+3*t));
    // A smaller return fold runs from the load point into the shoulder.
    // It stops short of the hinge, latch and far wing.
    const rib=smooth(.137,.012,Math.abs(t-.367+.193*h.sign*(x-h.x)));
    // Compress the centre of the loaded half into a second pleat. Keep
    // the hinge clear while the lip retreats towards the new fold.
    const crush=h.collapse*local;
    const shoulder=crest*local*(force*local*(.049*rib-.012)+crush*(.102*rib-.019));
    D.y=Math.min(.364,D.y+kink*(buckle+shoulder+.047*smooth(.292,1,t)));
    D.z+=kink*((h.retreat+.047*crush)*smooth(.257,.996,t)+(h.pleat+.092*crush)*crest);
    D.x-=kink*.017*h.x*t;
    // When the crushed leading edge reaches the top of the engine bay,
    // let the lip and its bonded seal ride over it together. Fade in
    // ahead of the support, keeping the hinge and primary crease free.
    if(t>.735&&D.z>0&&h.impact>15){
      const lip=smooth(.735,.914,t)*h.lip;
      D.y=Math.min(.364,D.y+lip*Math.min(.136,.222*D.z))
    }
    return .144*kink*crest;
  }
  if(part===WING){
    const sideLoad=energy*smooth(-.874,-1.788,z)*smooth(.321,.778,y);
    D.x+=h.sign*sideLoad*(.073+.032*Math.sin(16*(y-.346)));
    D.y+=sideLoad*(.041+.034*Math.sin(11*z));
    D.z+=sideLoad*(.032+.117*smooth(11,28,h.impact));
    return .053*sideLoad;
  }
  if(part===FRONT||part===REAR){
    const f=part===FRONT?-1:1;
    const side=.17+.83*smooth(-.816,.83,h.sign*x);
    const loose=h.slack*side*(h.off?.661:1);
    D.y-=loose*(1+.088*Math.sin(6*x));
    D.z+=f*loose*(.533+.571*smooth(.61,.191,y));
    D.x+=h.sign*loose*.239;
    return .056*side*energy;
  }
  return 0;
}
function supports(body,states){
  const b=new Batch(),m=mat(0xffffff,.698,.198,{side:T.DoubleSide});
  const black=0x141619,foam=0x23262b,steel=0x696b6c;
  const g=group(body,'Crash structure');
  if(states[HOOD]||states[FRONT]||states[WING]){
    b.panel(m,20,10,(u,v)=>{
      const x=2*u-1;
      return [.742*x,.684+.171*v-.018*x*x,-2.047+.284*x*x+v*(.967-.254*x*x)];
    },[0,1,0],black);
    b.box(m,[0,.494,-1.881],[1.126,.429,.117],.026,null,black,1);
    for(let i=0;i<16;i++)b.box(m,[0,.29+i*.022,-1.945],[.963,.01,.018],0,null,0x35373a);
    const loose=states[FRONT]?.off;
    const bar=loose?-1.944:-1.829;
    b.box(m,[0,.451,bar],[1.271,.109,.094],.023,null,steel,1);
    b.box(m,[0,.443,bar-.054],[1.185,.101,.034],.014,null,foam,1);
    for(let s of [-1,1]){
      b.box(m,[s*.584,.461,-1.746],[.267,.312,.128],.046,null,black,1);
      b.box(m,[s*.453,.451,-1.785],[.23,.131,.377],.021,null,steel,1);
      b.cylinder(m,[s*.571,.439,bar-.071],'z',.023,.01,7,black);
      for(let j=0;j<3;j++)b.cylinder(m,[s*(.47+.053*j),.474,bar-.071],'z',.009,.013,6,steel);
      b.tube(m,[[s*.595,.593,-1.866],[s*.643,.481,-1.811],[s*.644,.31,-1.767]],.014,6,foam);
    }
  }
  if(states[REAR]){
    b.box(m,[0,.36,2.179],[1.521,.142,.163],.028,null,black,1);
    b.box(m,[0,.331,2.266],[1.242,.077,.081],.014,null,steel,1);
  }
  for(let o of b.finish(g,'Under-panel trim',true,true))o.renderOrder=-1;
  return g;
}

// Adjust existing support geometry after subsequent heavy hits. Always
// measure from its rest depth, so there is no creep on repeated impacts.
function fitSupports(g,states){
  const front=states[FRONT],rear=states[REAR];
  for(const mesh of g.children){
    const p=mesh.geometry.attributes.position;
    const rest=mesh.userData.restDepth;
    if(!rest)mesh.userData.restDepth=new Float32Array(p.count);
    for(let i=0;i<p.count;i++){
      const z=rest?rest[i]:p.getZ(i),end=z<0?front:rear;
      if(!rest)mesh.userData.restDepth[i]=z;
      if(!end){if(rest)p.setZ(i,z);continue}
      const t=smooth(12,30,end.impact)*end.energy;
      const w=smooth(1.28,1.94,Math.abs(z))*(.55+.45*smooth(.95,0,Math.abs(p.getX(i)-end.x)));
      p.setZ(i,z+(z<0?.225:-.251)*t*w)
    }
    p.needsUpdate=true;
    mesh.geometry.computeBoundingSphere()
  }
}

// Build a free rigid body from the deformed source triangles. Its materials
// and UVs are copied so the body colour, lens covers and plate are retained.
const point=new T.Vector3(),normal=new T.Vector3();
function extract(layer,indices,record){
  const src=layer.geo,g=new T.BufferGeometry();
  // 'indices' belongs solely to this fragment. Reuse it for the compact
  // index buffer. One-based slots keep zero available as the empty value.
  const slot=new Uint32Array(src.attributes.position.count),used=[];
  for(let k=0;k<indices.length;k++){
    const i=indices[k];
    if(!slot[i])slot[i]=used.push(i);
    indices[k]=slot[i]-1
  }
  for(const name in src.attributes){
    const old=src.attributes[name],attr=new T.BufferAttribute(new Float32Array(used.length*old.itemSize),old.itemSize);
    for(let dst=0;dst<used.length;dst++){
      const i=used[dst];
      if(name==='position'){
        point.fromBufferAttribute(old,i).applyMatrix4(layer.frame);
        point.sub(record.pivot);attr.setXYZ(dst,point.x,point.y,point.z);
        record.points.push(point.x,point.y,point.z);
      }else if(name==='normal'){
        normal.fromBufferAttribute(old,i).applyMatrix3(layer.normalFrame).normalize();
        attr.setXYZ(dst,normal.x,normal.y,normal.z);
      }else for(let k=0;k<old.itemSize;k++)attr.setComponent(dst,k,old.getComponent(i,k));
    }
    g.setAttribute(name,attr);
  }
  g.setIndex(indices);
  const material=layer.o.material.clone();
  if(material.emissive)material.emissiveIntensity=0;
  material.side=T.DoubleSide;
  const mesh=new T.Mesh(g,material);mesh.name='Detached · '+layer.o.name;
  mesh.castShadow=!material.transparent;mesh.receiveShadow=true;record.g.add(mesh);
}
function releaseShape(g){
  if(!g)return;
  g.removeFromParent();
  const materials=new Set();
  g.traverse(o=>{if(o.isMesh||o.isLineSegments){o.geometry.dispose();materials.add(o.material)}});
  for(const m of materials)m.dispose();
}
function createBody(h){
  const front=h.id===FRONT,rear=h.id===REAR,mirror=h.id>=LEFT;
  const pivot=front?new T.Vector3(0,.378,-2.033):rear?new T.Vector3(0,.288,2.236):
    new T.Vector3(h.sign*.91,1.027,-.651);
  return {g:group(null,mirror?'Detached mirror':'Detached bumper'),pivot,points:[],mirror,h,age:0,
    v:new T.Vector3(),spin:new T.Vector3(),asleep:false,spawned:false};
}
function sample(record){
  const {points}=record;
  // A convex support sample for fast ground contacts. Include end corners
  // so a rotating bumper settles flat even when one end hits the road first.
  // Vertices arrive in triangle order. Bound small consecutive blocks
  // once and reject only those unable to improve the current support.
  // Preserve all 80 directions and the first-vertex rule on ties.
  const stride=32*3;
  const boxes=points.length>=stride*8?new Float64Array(6*Math.ceil(points.length/stride)):null;
  if(boxes)for(let k=0,b=0;k<points.length;k+=stride,b+=6){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    const end=Math.min(k+stride,points.length);
    for(let i=k;i<end;i+=3){
      x0=Math.min(x0,points[i]);x1=Math.max(x1,points[i]);
      y0=Math.min(y0,points[i+1]);y1=Math.max(y1,points[i+1]);
      z0=Math.min(z0,points[i+2]);z1=Math.max(z1,points[i+2])
    }
    boxes[b]=x0;boxes[b+1]=x1;boxes[b+2]=y0;boxes[b+3]=y1;boxes[b+4]=z0;boxes[b+5]=z1;
  }
  const hull=[],seen=new Set();
  for(let j=0;j<80;j++){
    const a=2.39996323*j,y=(j+.5)/40-1,t=Math.sqrt(1-y*y),x=t*Math.cos(a),z=t*Math.sin(a);
    let far=-Infinity,idx=0;
    const X=x>0?1:0,Y=y>0?3:2,Z=z>0?5:4;
    for(let base=0,b=0;base<points.length;base+=stride,b+=6){
      if(boxes&&boxes[b+X]*x+boxes[b+Y]*y+boxes[b+Z]*z<=far)continue;
      const end=Math.min(base+stride,points.length);
      for(let k=base;k<end;k+=3){
        const d=points[k]*x+points[k+1]*y+points[k+2]*z;
        if(d>far){far=d;idx=k}
      }
    }
    if(!seen.has(idx)){
      seen.add(idx);hull.push(new T.Vector3().fromArray(points,idx))
    }
  }
  record.hull=hull;record.points=null;
}
function spawn(record,scene,rig,sim){
  const body=rig.model.parent;
  const {g,pivot,h,spin,v,mirror}=record;
  body.updateWorldMatrix(true,false);
  g.position.copy(pivot).applyMatrix4(body.matrixWorld);
  body.getWorldQuaternion(g.quaternion);
  const f=h.id===FRONT?-1:1;
  v.set(h.sign*(mirror?1.484:.823),mirror?.547:.382,mirror?.92:f*(1.231+.093*h.impact)).applyQuaternion(g.quaternion);
  const car=sim?.car;
  v.x+=clamp(car?.vx||0,-18,18)*.623;
  v.z+=clamp(car?.vz||0,-18,18)*.623;
  spin.set(mirror?9.277:f*1.065,mirror?5.647*h.sign:h.sign*.672,mirror?8.21*h.sign:h.sign*.79).applyQuaternion(g.quaternion);
  // The fracture mesh uses the closed-door frame. Carry the whole mirror
  // through the live hinge once, leaving the impact impulse in chassis axes.
  if(mirror){
    const door=rig.get(h.id===LEFT?'Door_L':'Door_R');
    if(door&&Math.abs(door.quaternion.w)<1){
      const hinge=door.getWorldPosition(new T.Vector3());
      const frame=door.parent.getWorldQuaternion(new T.Quaternion());
      const turn=frame.clone().multiply(door.quaternion).multiply(frame.invert()).normalize();
      g.position.sub(hinge).applyQuaternion(turn).add(hinge);
      g.quaternion.premultiply(turn).normalize();
    }
  }
  record.floor=body.matrixWorld.elements[13];record.spawned=true;
  sample(record);scene.add(g);
}

const q=new T.Quaternion(),axis=new T.Vector3(),contact=new T.Vector3(),hit=new T.Vector3();
function step(record,dt,sim,emit){
  const {g,v,spin,hull,mirror}=record;
  if(record.asleep)return;
  record.age+=dt;
  v.y-=9.81*dt;g.position.addScaledVector(v,dt);
  spin.multiplyScalar(Math.exp(-dt*.416));
  q.setFromAxisAngle(axis.copy(spin).normalize(),spin.length()*dt);
  g.quaternion.premultiply(q).normalize();
  let bottom=Infinity;
  for(let i=0;i<hull.length;i++){
    point.copy(hull[i]).applyQuaternion(g.quaternion);
    if(point.y<bottom){bottom=point.y;contact.copy(point)}
  }
  const y=sim?.route?.surface?.(g.position.x+contact.x,g.position.z+contact.z)?.height??record.floor;
  if(g.position.y+bottom<y+.007){
    g.position.y=y+.007-bottom;
    const speed=Math.hypot(v.x,v.z);
    if(!mirror&&speed>1.173&&v.y<-.31)emit(hit.copy(g.position).add(contact),speed);
    const invI=mirror?147:4.15;
    const k=1+invI*(contact.x**2+contact.z**2);
    const vy=v.y+spin.z*contact.x-spin.x*contact.z;
    const impulse=Math.max(0,-vy*(mirror?1.32:1.172)/k);
    v.y+=impulse;
    spin.x-=contact.z*impulse*invI;spin.z+=contact.x*impulse*invI;
    spin.multiplyScalar(Math.exp(-dt*(mirror?12:17)));
    const loss=Math.max(0,1-.67*(impulse+dt*2.39)/Math.max(.0001,speed));
    v.x*=loss;v.z*=loss;
    if((record.age>.413&&speed<.042&&Math.abs(v.y)<.22&&spin.length()<.581)||record.age>5.841){
      spin.setScalar(0);v.setScalar(0);record.asleep=true;
    }
  }
}

function sparkPool(){
  const n=72,data=new Float32Array(n*6),colour=new Float32Array(n*6);
  const geom=new T.BufferGeometry();
  const pos=new T.BufferAttribute(data,3),rgb=new T.BufferAttribute(colour,3);
  geom.setAttribute('position',pos);geom.setAttribute('color',rgb);
  const m=new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const lines=new T.LineSegments(geom,m);lines.frustumCulled=false;lines.visible=false;lines.name='Impact sparks';
  const pool=Array.from({length:n},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}));
  let tail=0,cool=0;
  function emit(p,speed){
    if(cool>0)return;cool=.051;
    for(let i=0;i<6;i++){
      const s=pool[tail];tail=(tail+1)%pool.length;
      s.p.copy(p);s.v.set((Math.random()-.5)*speed,Math.random()*1.34+.48,(Math.random()-.5)*speed);
      s.life=.073+.166*Math.random();
    }
  }
  function update(dt){
    cool-=dt;
    let j=0;
    for(let s of pool){
      if(s.life<=0)continue;
      s.life-=dt;s.v.y-=9.81*dt;s.p.addScaledVector(s.v,dt);
      const {x,y,z}=s.p;
      pos.setXYZ(2*j,x,y,z);pos.setXYZ(2*j+1,x-s.v.x*.024,y-s.v.y*.024,z-s.v.z*.024);
      rgb.setXYZ(2*j,clamp(s.life*11)*4,clamp(s.life*8),clamp(s.life*3));rgb.setXYZ(2*j+1,.873,.143,.016);j++;
    }
    lines.visible=j>0;
    if(j){geom.setDrawRange(0,j*2);pos.needsUpdate=rgb.needsUpdate=true}
  }
  return {lines,emit,update};
}

// A panel usually spans many adjacent triangles. Keep runs in draw order
// and copy surviving ranges straight into one exact-sized index buffer.
function separate(layer,mask,fresh){
  const all=layer.originalIndex.array,tags=layer.tags,keep=[],pieces=new Map();
  let count=0,wide=false;
  for(let start=0,end;start<all.length;start=end){
    const tag=tags[all[start]];
    end=start+3;
    while(end<all.length&&tags[all[end]]===tag)end+=3;
    if(!(mask&(1<<tag))){
      count+=end-start;keep.push(start,end);
      // Match Three's setIndex(array) primitive restart boundary.
      if(!wide&&layer.world.length/3>=65536)
        for(let i=start;i<end;i++)if(all[i]>=65535){wide=true;break}
    }else if(fresh.has(tag)){
      let indices=pieces.get(tag);
      if(!indices)pieces.set(tag,indices=[]);
      for(let i=start;i<end;i++)indices.push(all[i]);
    }
  }
  for(const [tag,index] of pieces)extract(layer,index,fresh.get(tag));
  const remain=wide?new T.Uint32BufferAttribute(count,1):new T.Uint16BufferAttribute(count,1);
  for(let i=0,j=0;i<keep.length;i+=2){
    remain.array.set(all.subarray(keep[i],keep[i+1]),j);
    j+=keep[i+1]-keep[i];
  }
  layer.geo.setIndex(remain);
}

export function breakaway(){
  const loose=new Map();
  let frame=null,active=null,flashes=null,mask=0,supportKey=0,previousDamage=0;
  let frontHit=null,rearHit=null;
  function apply(entry,states,restoring=false){
    const body=entry.rig.model.parent;
    if(!body)return;
    const changed=active!==entry;
    active=entry;
    // The first light contact may already have built the supports. Follow
    // further deep crush even if the bumper was lost on an earlier hit.
    const zone=(states[FRONT]||states[WING]||states[HOOD]?1:0)|(states[REAR]?2:0);
    const front=states[FRONT]?.hit,rear=states[REAR]?.hit;
    const rebuild=changed||zone!==supportKey||!!((states.detach^mask)&((1<<FRONT)|(1<<REAR)))||!frame;
    if(rebuild){
      releaseShape(frame);frame=zone?supports(body,states):null
    }
    if(frame&&(rebuild||front!==frontHit||rear!==rearHit))fitSupports(frame,states);
    supportKey=zone;frontHit=front;rearHit=rear;
    mask=states.detach;
    for(const side of [-1,1]){
      const mirror=entry.rig.model.getObjectByName('Rear view '+side);
      if(!mirror)continue;
      mirror.userData.missing=!!(mask&(1<<(side<0?LEFT:RIGHT)));
      if(mirror.userData.missing)mirror.visible=false;
    }
    if(!mask)return;
    const fresh=new Map();
    // Missing parts in a saved car have already fallen off in a previous
    // session. Retain their mask without throwing them off a second time.
    if(restoring)previousDamage=mask;
    for(let i=FRONT;i<=RIGHT;i++)if((mask&~previousDamage)&(1<<i)&&!loose.has(i))fresh.set(i,createBody(states[i]));
    for(const layer of entry.layers){
      if(!layer.geo||!(layer.flags&mask)||layer.mask===mask)continue;
      separate(layer,mask,fresh);
      layer.o.geometry=layer.geo;layer.dirty=true;layer.mask=mask;
    }
    for(const [id,p] of fresh){
      if(!p.points.length)continue;
      loose.set(id,p);previousDamage|=1<<id;
    }
  }
  function update(dt,sim,root){
    if(!active||!root?.parent||!loose.size)return;
    const scene=root.parent;
    flashes??=sparkPool();
    if(!flashes.lines.parent)scene.add(flashes.lines);
    const time=clamp(dt||0,0,.137),n=Math.ceil(time*120);
    for(let p of loose.values()){
      if(!p.spawned)spawn(p,scene,active.rig,sim);
      if(p.asleep)p.age+=time;
      if(p.age>7.5){releaseShape(p.g);loose.delete(p.h.id);continue}
      if(p.asleep)continue;
      for(let i=0;i<n;i++)step(p,time/n,sim,flashes.emit);
    }
    flashes.update(time);
    if(!loose.size){releaseShape(flashes.lines);flashes=null}
  }
  function reset(){
    for(const p of loose.values())releaseShape(p.g);
    loose.clear();releaseShape(frame);releaseShape(flashes?.lines);
    if(active)for(let side of [-1,1]){
      const mirror=active.rig.model.getObjectByName('Rear view '+side);
      if(mirror?.userData.missing){
        mirror.userData.missing=false;
        mirror.visible=active.rig.model.getObjectByName('Rear view 0')?.visible??false;
      }
    }
    flashes=null;frame=null;active=null;frontHit=rearHit=null;mask=0;previousDamage=0;
  }
  return {apply,update,reset};
}
