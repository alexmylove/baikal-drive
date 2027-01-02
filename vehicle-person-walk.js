// The last walk on the shore. Only this rig owns the two planted-foot
// constraints and the cigarette. The motorist uses his separate seated IK.
import * as T from 'three';
import {PI,TAU,clamp,smooth,mix,group,canvasMap,Batch,mat} from './vehicle-mesh.js';
import {Sculpt} from './vehicle-skin.js';
import {solveJoint} from './vehicle-person-cloth.js';
import {footwork} from './vehicle-person-gait.js';

const V=T.Vector3,Q=T.Quaternion;
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),down=new V(0,-1,0);
const spin=(axis,angle)=>new Q().setFromAxisAngle(axis,angle);
const sin=Math.sin,cos=Math.cos;
const pinch=new V(-.008,-.129,-.0103);

function shoreHand(m){
  // The thumb lies in front of the palm. The distal pads of the index and
  // middle finger close on an 8 mm cylinder. The other fingers remain bent.
  const skin=new Sculpt('shore',1.466);
  skin.lobe([1,18,0,21.5],[1,-28,0,19.5],7,1.05,1.08,1.382)
    .lobe([2,-32,-11,19],[2,-64,-13,15.7],9,1.043,1.08,1.499)
    .lobe([2,-34,11,18],[1,-69,17,15.9],9,.982,1.091,1.348)
    .lobe([6,-61,-19,13.4],[5,-67,19,12.7],7.04,1.072,1.62,1.152)
    .lobe([-8,-32,-13,15.8],[-13,-58,-17,13.7],9.1,1.031,1.17,1.051);
  const fingers=[
    [[7,-62,-21,14.4],[8,-83,-25.5,11.23],[7.5,-95,-24.3,9.87],
     [3.19,-112,-23.48,10.05],[-1.95,-122,-23.19,9.27],[-7.45,-130,-23.37,9.04],
     [-18.16,-139,-23.24,8.35],[-28.52,-145.39,-22.7,8.227]],
    [[7,-63,-4,14],[8,-86,-4.82,11.61],[7,-101,.08,10.36],
     [3.13,-116,2.097,10.21],[-2.81,-125.05,2.896,9.83],[-12.34,-135.88,2.868,9.421],
     [-20.67,-142.86,2.49,8.98],[-33.11,-148.74,2.21,8.58]],
    [[7,-61,14,13.6],[7,-84,15.7,10.8],[5.3,-96,19.7,9.9],
     [-1,-109,22.14,9.73],[-11.9,-117,21.61,9.41],[-23,-121,21.6,8.9],
     [-35.8,-120,20.889,8.65],[-47.7,-116.76,19.7,8.13]],
    [[5,-56,26.4,11.3],[5,-76.4,33.77,9.13],[3.32,-90.41,37.48,8.89],
     [-4.3,-101,38.2,8.36],[-14,-106.06,38.67,8.01],[-23,-108,38.08,7.77],
     [-34,-105.45,36.9,7.32],[-42.39,-101,35.81,7.21]]
  ];
  for(const [i,nodes] of fingers.entries()){
    skin.finger(nodes,i<2?[.239,-1,.012]:[-.271,-.955,.013],5.42,.959);
    const [x,y,z]=nodes[1];
    skin.lobe([x+8,y+1,z,4.27],[18.79,y+22,z*.823,3.54],3.82)
      .lobe([18.59,y+18,z*.826,3.61],[19.9,-21,z*.347,1.98],3.82);
  }
  skin.finger([[-6,-31,-17,15.81],[-18,-53,-28,14.1],[-25,-65,-29.3,13.47],
    [-32.71,-77.4,-27.9,11.43],[-35.41,-86.9,-21.7,10.79],[-36.6,-95.6,-11.7,10.28]],
    [-.765,-.36,-.439],5.56,1.02);
  skin.lobe([-10,-54,-21,11.9],[-6,-74,-22,8.921],5.7);
  const hand=skin.finish(null,m,'Shore hand');
  for(const mesh of hand.children){
    const g=mesh.geometry,p=g.attributes.position;
    const curled=p.clone();
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const q=smooth(-.097,-.148,y)*smooth(.018,.004,z);
      const bend=q*.559;
      const tx=x+.008,ty=y+.115;
      curled.setXYZ(i,tx*cos(bend)+ty*sin(bend)-.008-.011*q,
        -tx*sin(bend)+ty*cos(bend)-.115+.008*q,
        z+q*(z<-.012?.005:-.0023));
    }
    const tmp=new T.BufferGeometry();
    tmp.setAttribute('position',curled);tmp.setIndex(g.index);tmp.computeVertexNormals();
    g.morphAttributes.position=[curled];g.morphAttributes.normal=[tmp.attributes.normal];
    mesh.updateMorphTargets();tmp.dispose();mesh.frustumCulled=false;
    mesh.castShadow=mesh.receiveShadow=true;
  }
  return hand;
}

function cigarette(root,m){
  const g=group(root,'Cigarette'),paper=group(g,'Paper'),tip=group(g,'Live ember');
  const heat=mat(0xffffff,.824,0,{emissive:0xff4412,emissiveIntensity:.989});
  const b=new Batch();
  b.cylinder(m.rubber,[.011,0,0],'x',.00394,.022,18,0xc1894f);
  for(const x of [.0186,.0203])b.ring(m.alloy,[x,0,0],'x',.00394,.00018,18,5,0xf5c267);
  b.finish(g,'Cork');
  paper.position.x=.022;
  b.cylinder(m.rubber,[.0287,0,0],'x',.003921,.0574,18,0xeee7d9);
  for(let i=0;i<7;i++)b.ring(m.rubber,[.0065+.0068*i,0,0],'x',.00391,.00008,18,4,0xc9c3bd);
  b.finish(paper,'Paper');
  b.cylinder(heat,[.00118,0,0],'x',.003966,.0025,20,0x9b4424);
  b.panel(m.rubber,24,7,(u,v)=>{
    const a=TAU*u,t=v*.0069,r=.00397*(1-.213*v+.031*sin(4*a+9*v));
    return [.00161+t+.00071*cos(7*a+v*3),r*cos(a),r*sin(a),
      .37+.23*v+.067*sin(13*a-6*v)];
  },true,0xa59884);
  b.lathe(m.rubber,[0,0,0],'x',16,[[.0071,.00299],[.0084,.00274],[.0088,0]],false,0x695f58);
  b.finish(tip,'Coal');
  const glow=canvasMap(96,96,(ctx,w,h)=>{
    const a=ctx.createRadialGradient(w/2,h/2,.7,w/2,h/2,.5*w);
    a.addColorStop(0,'#ffecb6f7');a.addColorStop(.139,'#ffaf3bba');
    a.addColorStop(.334,'#ff630939');a.addColorStop(1,'#ff361000');
    ctx.fillStyle=a;ctx.fillRect(0,0,w,h);
  });
  const lamp=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));
  lamp.position.x=.0023;tip.add(lamp);lamp.renderOrder=3;
  function paint(holding,puff,age,remaining,hint){
    g.visible=holding;
    paper.scale.x=clamp(remaining,.047,1);
    tip.position.x=.022+.0574*paper.scale.x;
    const pulse=.942+.043*sin(23.8*age)+.019*sin(51.56*age);
    heat.emissiveIntensity=(.481+3.85*puff)*pulse;
    lamp.material.opacity=(.153+.813*puff)*pulse;
    lamp.scale.setScalar(.017+.0202*puff);
    hint.set(tip.position.x+.0078,0,0).applyQuaternion(g.quaternion).add(g.position);
  }
  function dispose(){lamp.material.dispose();glow.dispose()}
  return {g,paint,dispose};
}

// Cigarette is held on the index side of the right hand. At the top of
// the arc its filter meets the animated lip marker exactly.
const drawing=spin(Y,-.103).multiply(spin(X,.215))
  .multiply(spin(Z,-2.54)).multiply(spin(Y,PI*.5));
// The cylinder rotates between the fingertips during the lift. The wrist
// follows the forearm, independent of the downward slope of the cigarette.
const drawn=spin(Y,-.209).multiply(spin(X,-.118))
  .multiply(spin(Z,-2.54)).multiply(spin(Y,PI*.5));
const relative=drawing.clone().invert().multiply(drawn);
const mid=spin(X,1.364).multiply(spin(Y,.648)).multiply(spin(Z,-.598));

export function onFoot(root,m,rig){
  const {pelvis,chest,head,limbs,top}=rig;
  const step=footwork(root,limbs),hand=shoreHand(m),gear=cigarette(root,m);
  const mouth=new V(),tip=new V(),point=new V(),target=new V(),pole=new V(),upper=new V();
  const hip=new V(),axis=new V(),direction=new V(),cuff=new V();
  const palm=new Q(),raised=new Q(),temp=new Q(),shaft=new Q();
  let age=0,lift=0,light=0,charge=0,phase=0,alive=true;
  let movement=0,turn=0,roll=0,swing=0,pelvisY=.88,rootY=0;
  const api={root,mouth,tip,puff:0,update,dispose};
  pelvis.scale.set(.939,.94,.851);
  for(const limb of limbs){
    const obj=hand.clone();
    obj.scale.x=limb.side;
    obj.name=limb.side<0?'Left hand':'Right hand';
    root.add(obj);limb.hand=obj;
  }
  for(const part of [chest,pelvis])part.traverse(o=>{
    if(o.isMesh){o.castShadow=!o.material.transparent;o.receiveShadow=true}
  });
  function update(dt=0,stride=0,smoking=0,terrain=null){
    if(!alive)return;
    dt=clamp(Number(dt)||0,0,.24);
    stride=clamp(Number(stride)||0,-3.69,3.69);
    smoking=clamp(Number(smoking)||0);
    age+=dt;
    const g=step(dt,stride,terrain);
    const fade=k=>1-Math.exp(-dt*k);
    const holding=smoking>0;
    const goal=smooth(.307,.985,smoking);
    const remaining=clamp(terrain?.remaining??.966);
    const bite=mix(.018,.038,smooth(.048,.421,remaining));
    // Keep an explicit rate limit even if the finale toggles a pose in a
    // single frame. A drag and release have slightly different velocities.
    lift+=clamp((goal-lift)*fade(19),-dt*1.426,dt*1.651);
    lift=clamp(lift);
    const draw=smooth(0,1,lift);
    const puff=api.puff=holding?smooth(.991,1,draw):0;
    light=mix(light,puff,fade(puff>light?19:5.7));
    charge=mix(charge,+holding,fade(26));
    phase=mix(phase,draw,fade(7.5));
    const breath=.00436*sin(1.607*age+.113*sin(age*1.39));
    const fidget=sin(1.03*age+.611);
    const [left,right]=g.feet;
    movement=mix(movement,g.effort,fade(18));
    swing=mix(swing,g.travel,fade(34));
    turn=mix(turn,g.turn,fade(31));
    roll=mix(roll,g.sway,fade(31));
    const swim=!!terrain?.swim,swimPace=clamp((terrain?.swimSpeed||0)/1.8);
    const seat=clamp(terrain?.seat??0);
    const run=g.run*(1-g.stairs)*(1-seat);
    const gaitLean=.054*movement+.104*run+.038*draw+.031*g.stairs+.091*seat;
    const level=g.ground+.8923+g.bob+.0013*fidget-.0035*phase;
    pelvis.position.set(roll+.0039*sin(.739*age),level,.003+(1-movement)*.004*fidget);
    pelvis.rotation.set(-.036+.011*sin(2.05*age),turn-.031*(1-movement),
      1.18*roll+g.tilt,'YXZ');
    // Keep both leg lengths inside their reachable workspace, including
    // the outgoing heel on a rise, before solving the two knee hinges.
    let ceiling=level;
    for(const f of [left,right]){
      hip.set(.086*f.side,0,0).applyQuaternion(pelvis.quaternion);
      const ac=f.leg.ankle;
      const x=hip.x+pelvis.position.x-ac.x,z=hip.z+pelvis.position.z-ac.z;
      const height=Math.sqrt(Math.max(.04,.823*.823-x*x-z*z));
      ceiling=Math.min(ceiling,ac.y+height-hip.y);
    }
    // Smooth pelvis height in world space, not in the frame that jumps
    // every time the collision sampler changes stair tread.
    // The upper bound must be respected even when the feet span two heights.
    const yTarget=Math.min(ceiling,g.ground+.894);
    const carried=pelvisY+rootY-root.position.y;
    pelvisY=dt===0||Math.abs(rootY-root.position.y)>.35?yTarget:mix(carried,yTarget,fade(24));
    pelvisY=Math.min(pelvisY,yTarget+.004);
    rootY=root.position.y;
    pelvis.position.y=pelvisY;
    if(seat){
      // Place the hips on the slats and reach the shingle with both heels.
      // The usual leg solver still controls the knee and preserves lengths.
      pelvis.position.y=mix(pelvis.position.y,.536,seat);
      for(const f of g.feet){
        const {ankle,shoe,contact}=f.leg,side=f.side;
        const shift=terrain.seatSpan??{x:0,z:.78};
        // Alternate two short recovery steps as the pelvis lowers. The
        // support foot is fixed in world coordinates during the other step.
        const t=side<0?smooth(.012,.43,seat):smooth(.455,.923,seat);
        const x=mix(side<0?-.121:.114,shift.x+.148*side,t)-shift.x*seat;
        const z=mix(side<0?.054:-.052,shift.z-.436+.024*side,t)-shift.z*seat;
        const h=terrain.ground(x,z),lift=.058*sin(PI*t)**2;
        ankle.set(x,h+.075+lift,z);
        shoe.rotation.set(-.087*sin(PI*t),-side*.12,0,'YXZ');
        shoe.position.copy(ankle);
        contact.position.set(x,h+.006,z-.044);
        contact.rotation.set(0,-side*.12,0);
        contact.material.opacity=.79-.32*sin(PI*t)**2;
      }
    }
    // A seat transition can change both ankle heights after the normal
    // walking IK target was computed. Enforce the physical reach again.
    if(seat)for(const f of g.feet){
      hip.set(.086*f.side,0,0).applyQuaternion(pelvis.quaternion);
      const a=f.leg.ankle,x=hip.x+pelvis.position.x-a.x,z=hip.z+pelvis.position.z-a.z;
      const reach=Math.sqrt(Math.max(.04,.823*.823-x*x-z*z));
      pelvis.position.y=Math.min(pelvis.position.y,a.y+reach-hip.y)
    }
    chest.position.copy(pelvis.position);
    chest.position.y+=breath+.0114*phase;
    chest.position.x-=roll*.164;
    chest.rotation.set(-.034-gaitLean+.009*sin(.883*age)+breath*1.821,
      -.878*turn+.029*sin(.718*age)-.044*phase,-.931*roll+.0091*fidget+.288*g.tilt,'YXZ');
    top.scale.set(1+.0017*phase,1.119+breath*.352+.004*phase,1+breath*.741+.009*phase);
    const scan=age%19.7;
    const glance=.178*(smooth(2.31,3.54,scan)-smooth(6.414,7.397,scan))
      -.134*(smooth(12.81,13.78,scan)-smooth(15.021,16.168,scan));
    head.g.rotation.set(-.029-.063*draw-.163*g.stairs+gaitLean*.512+.0164*sin(age*1.29),
      .641*turn+.041*sin(age*.916)+.068*phase+(1-phase)*glance,
      .68*roll-.017*sin(age*.717)+.029*draw,'YXZ');
    rig.poseBase();rig.lipPoint(mouth);
    for(const f of g.feet){
      const {hip,knee,ankle,leg,shoe,shoulder,elbow,wrist,arm,side,hand}=f.leg;
      if(terrain?.hop){
        const lift=terrain.hop;
        ankle.y+=lift*(.073+.026*side);ankle.z+=.072*lift;
        shoe.position.copy(ankle);shoe.rotation.x-=.21*lift;
        f.leg.contact.material.opacity=0
      }
      if(swim){
        const kick=sin(age*(2.8+2.7*swimPace)+side*PI*.5);
        ankle.set(side*.105,.10+.035*kick,.08+(.055+.09*swimPace)*kick);
        shoe.position.copy(ankle);shoe.rotation.set(-.31+.22*kick,-side*.035,0);
        f.leg.contact.material.opacity=0;
      }
      pole.set(.118*side,0,-1);
      solveJoint(hip,ankle,pole,.419,.408,knee);
      cuff.copy(ankle).lerp(knee,.138);
      leg.pose(hip,knee,cuff);

      const rightHand=side>0,free=rightHand?draw:0;
      const armSwing=side*swing;
      // Run with flexed elbows and counter-swing, not stiff walking arms.
      const fore=-.048-.103*run+(.205+.092*run)*armSwing+.0094*sin(1.09*age+side*2.35);
      const out=side*(.052+.0057*cos(2.41*age+side)+.013*movement+.009*free);
      const armReach=.533-.117*run;
      const arc=Math.sqrt(Math.max(.065,armReach*armReach-fore*fore-out*out));
      wrist.set(shoulder.x+out,shoulder.y-arc+.006*sin(1.12*age+side*.628),shoulder.z+fore);
      if(seat){
        wrist.x=mix(wrist.x,side*.176,seat);
        wrist.y=mix(wrist.y,.651+.007*fidget,seat);
        wrist.z=mix(wrist.z,-.292,seat)
      }
      if(swim){
        const phase=age*(1.15+1.78*swimPace)+(side<0?0:PI),stroke=.5+.5*cos(phase);
        wrist.set(shoulder.x+side*(.08+.31*stroke),shoulder.y-.26+.51*stroke,shoulder.z-.15-.17*sin(phase));
      }
      if(rightHand){
        raised.copy(chest.quaternion).multiply(head.g.quaternion).multiply(drawing);
        shaft.copy(raised).multiply(relative);
        target.copy(mouth).sub(point.copy(pinch).applyQuaternion(raised))
          .addScaledVector(axis.copy(X).applyQuaternion(shaft),bite);
        // Let the elbow lift first. Arc around the jacket pocket on the
        // upward reach, then bring the filter towards the face from below.
        const bow=sin(PI*free);
        wrist.lerp(target,free);
        wrist.x+=(.064+.019*(1-free))*bow;
        wrist.z-=(.254+.064*(1-free))*bow;
        wrist.y-=.036*bow;
        const span=axis.subVectors(wrist,shoulder).length();
        if(span>.521){
          // Keep the elbow soft even if the lift starts at the end of
          // a forward arm swing during a brisk step.
          const radius=.521+.023*Math.tanh((span-.521)/.023);
          wrist.copy(shoulder).addScaledVector(axis,radius/span);
        }
      }
      pole.set(side*(.377+.611*free),-.361-.767*free,.972-.977*free);
      solveJoint(shoulder,wrist,pole,.301,.26,elbow);
      upper.subVectors(shoulder,elbow).normalize().multiplyScalar(.057).add(shoulder);
      upper.x-=side*.028;
      upper.y+=.007;
      arm.pose(upper,elbow,wrist);
      axis.subVectors(wrist,elbow).normalize();
      direction.copy(axis).lerp(down,.387-.127*movement).normalize();
      palm.setFromUnitVectors(down,direction);
      palm.multiply(temp.setFromAxisAngle(Y,side*(.044+.069*sin(1.18*age)+.16*charge*(rightHand?1:0))));
      if(rightHand){
        palm.slerp(mid,smooth(.098,.579,free)).slerp(raised,smooth(.411,.971,free));
        gear.g.quaternion.copy(palm).multiply(temp.identity().slerp(relative,free));
        gear.g.position.copy(pinch).applyQuaternion(palm).add(wrist)
          .addScaledVector(axis.copy(X).applyQuaternion(gear.g.quaternion),-bite);
      }
      hand.position.copy(wrist);hand.quaternion.copy(palm);
      const curl=(rightHand?1-charge:1)*(.78+.083*sin(1.397*age+side*1.8)+.064*movement);
      for(const o of hand.children)o.morphTargetInfluences[0]=curl;
    }
    gear.paint(holding,light,age,remaining,tip);
  }
  function dispose(){
    if(!alive)return;
    alive=false;
    root.removeFromParent();gear.dispose();
    const seen=new Set(),release=v=>{if(v&&!seen.has(v)){seen.add(v);v.dispose?.()}};
    root.traverse(o=>{
      if(!o.isMesh)return;
      release(o.skeleton);release(o.geometry);release(o.material?.map);release(o.material?.bumpMap);release(o.material);
    });
  }
  update(0,0,0);
  return api;
}
