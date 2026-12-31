// World-space exhaust, tyre spray and braking marks. Three draws total,
// irrespective of the emission rate or number of tyre tracks.
import * as T from 'three';
import {width,roadEdge} from './route.js';
import {SprayFragments} from './vehicle-spray.js';
import { clamp,mix,smooth,TAU } from './vehicle-mesh.js';

const MAX_PUFFS=224,MAX_MARKS=1536;
const steam=new T.Color(0xdce5ec),smoke=new T.Color(0xa8aaa9),dust=new T.Color(0xb69b81);
const ice=new T.Color(0xdce9f5),spray=new T.Color(0xa6b7c8),gravel=new T.Color(0x9c8b78);

function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
  function n(a,b){
    let h=Math.imul(a,374761393)+Math.imul(b,668265263);
    h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;
  }
  return mix(mix(n(i,j),n(i+1,j),u),mix(n(i,j+1),n(i+1,j+1),u),v);
}
// The cloud, small eddies and tread share a single texture. Sample the
// green channel at a moving second scale, without an opaque sprite border.
function particleMap(){
  const n=192,bytes=new Uint8Array(n*n*4),rnd=seeded(610037);
  // Every texel uses the same six noise frequencies and channel weights.
  // Keep the original powers in double precision and the summation order.
  const octaves=Array.from({length:6},(_,k)=>({
    frequency:4*2**k,cloud:.73*.571**k,ripple:k ? .851*.714**(k-1) : 0
  }));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n,v=(j+.5)/n,x=2*u-1,y=2*v-1,rad=Math.hypot(x,y);
    let fbm=0,ripple=0;
    for(let k=0;k<octaves.length;k++){
      const octave=octaves[k],f=octave.frequency;
      const value=noise(u*f+12,v*f+6)-.5;
      fbm+=value*octave.cloud;
      if(k)ripple+=Math.abs(value)*octave.ripple;
    }
    const cloud=clamp(smooth(1,.09,rad+fbm*.413)*(.822+fbm)+.152*fbm);
    const shift=.009*(rnd()-.5),t=Math.abs(x)+shift;
    const gutter=.1+.9*smooth(.018,.056,Math.min(Math.abs(t-.234),Math.abs(t-.618)));
    const ridge=1-.29*smooth(.81,1,Math.cos(TAU*(v*6-t*.97)));
    const worn=smooth(1,.73,t)*gutter*ridge*(.54+.46*rnd());
    const p=(j*n+i)*4;
    bytes[p]=255*cloud;bytes[p+1]=255*clamp(ripple*1.686);bytes[p+2]=255*worn;bytes[p+3]=255;
  }
  const map=new T.DataTexture(bytes,n,n,T.RGBAFormat);
  map.wrapS=T.ClampToEdgeWrapping;map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function attribute(geometry,name,n,size,instance=false){
  const C=instance?T.InstancedBufferAttribute:T.BufferAttribute;
  const attr=new C(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(name,attr);return attr;
}

class Plumes {
  constructor(scene,map){
    const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
    this.centre=attribute(geometry,'iCentre',MAX_PUFFS,4,true);
    this.draw=attribute(geometry,'iDraw',MAX_PUFFS,4,true);
    this.tint=attribute(geometry,'iTint',MAX_PUFFS,3,true);
    geometry.instanceCount=0;
    this.pool=Array.from({length:MAX_PUFFS},()=>({}));
    this.air=attribute(geometry,'iAir',MAX_PUFFS,4,true);
    const shader=new T.ShaderMaterial({
      uniforms:{mask:{value:map},nearFade:{value:1.75},localFromWorld:{value:new T.Matrix4()},sunlight:{value:1}},
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute vec4 iCentre;
        attribute vec4 iDraw;
        attribute vec4 iAir;
        attribute vec3 iTint;
        uniform float nearFade,sunlight;
        uniform mat4 localFromWorld;
        varying vec4 vTint;
        varying vec2 vUv;
        varying vec4 vAir;
        void main(){
          float c=cos(iCentre.w),s=sin(iCentre.w);
          vec4 mv=modelViewMatrix*vec4(iCentre.xyz,1.);
          vec2 offset=mat2(c,s,-s,c)*(position.xy*iDraw.xy);
          vec3 local=(localFromWorld*vec4(iCentre.xyz,1.)).xyz;
          float hull=max(max(abs(local.x)-.96,abs(local.z-.108)-2.36),local.y-1.42);
          float cabin=smoothstep(-.23,.116,hull);
          float proximity=smoothstep(.72,nearFade,-mv.z);
          float above=iCentre.y-iAir.x+dot(viewMatrix[1].xy,offset);
          vUv=uv;
          vAir=vec4(above,iAir.yzw);
          float shade=.833+.166*smoothstep(-.02,.39,above);
          vTint=vec4(iTint*sunlight*shade,iDraw.w*proximity*cabin);
          mv.xy+=offset;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform sampler2D mask;
        varying vec4 vTint;
        varying vec2 vUv;
        varying vec4 vAir;
        void main(){
          vec2 q=2.*vUv-1.;
          float r=dot(q,q);
          if(r>=1.||vAir.x<-.038)discard;
          float t=vAir.y,seed=vAir.z;
          vec2 whorl=vec2(-q.y,q.x)*(.32*(1.-r)*(t-.17)+.016*seed);
          vec2 st=vUv+whorl;
          vec2 micro=.27+.71*st.yx+vec2(.132*seed,-.168*seed+t*.176);
          vec2 grain=texture2D(mask,clamp(micro,.004,.994)).rg;
          vec2 field=texture2D(mask,clamp(st+.045*(grain.gr-.46),.004,.994)).rg;
          float opacity=field.r*(1.+vAir.w*(grain.g+.558*field.g-.762));
          float edge=1.-smoothstep(.461,.991,r);
          float floorMask=smoothstep(-.038,.106,vAir.x);
          float a=vTint.a*opacity*edge*floorMask;
          if(a<.001)discard;
          gl_FragColor=vec4(vTint.rgb*(1.119-.252*grain.g),a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.mesh=new T.Mesh(geometry,shader);
    this.mesh.name='Exhaust, mist and dust';this.mesh.renderOrder=3;this.mesh.frustumCulled=false;
    scene.add(this.mesh);this.reset();
  }
  reset(){
    this.size=0;this.next=0;this.mesh.geometry.instanceCount=0;this.mesh.visible=false;
  }
  add(origin,previous,u,colour,kind,dt){
    const p=this.size===MAX_PUFFS?this.pool[this.next++%MAX_PUFFS]:this.pool[this.size++];
    p.x=mix(previous.x,origin.x,u);p.y=mix(previous.y,origin.y,u);p.z=mix(previous.z,origin.z,u);
    p.age=-dt*u;p.kind=kind;p.colour=colour;p.gravity=0;p.aspect=1;
    p.floor=p.y-.14;p.dx=p.dz=0;p.grain=.518;p.seed=0;p.value=1;
    return p;
  }
  step(fx,dt,cockpit){
    const uniforms=this.mesh.material.uniforms;
    uniforms.nearFade.value=cockpit?2.54:1.94;
    uniforms.localFromWorld.value.copy(fx.car.root.matrixWorld).invert();
    uniforms.sunlight.value=fx.light;
    for(let i=this.size-1;i>=0;i--){
      const p=this.pool[i];p.age+=dt;
      if(p.age>=p.life){
        this.pool[i]=this.pool[--this.size];this.pool[this.size]=p;
        continue;
      }
      const elapsed=Math.min(dt,p.age),drag=1-Math.exp(-p.resistance*elapsed);
      const eddy=Math.sin(p.age*5.4+p.seed*15.3+fx.clock*.239);
      p.vx+=(fx.windX+.256*eddy-p.vx)*drag;
      p.vz+=(fx.windZ-.273*eddy-p.vz)*drag;
      p.vy+=elapsed*(.054*eddy-p.gravity);
      p.x+=elapsed*p.vx;p.y+=elapsed*p.vy;p.z+=elapsed*p.vz;
      p.floor+=elapsed*(p.dx*p.vx+p.dz*p.vz);
      p.angle+=elapsed*p.spin*(1-.38*p.age/p.life);
    }
    this.mesh.visible=this.size>0;
    this.mesh.geometry.instanceCount=this.size;
    if(!this.size)return;
    for(let i=0;i<this.size;i++){
      const p=this.pool[i],t=p.age/p.life;
      const sz=p.start+p.grow*(1-(1-t)**1.39);
      const alpha=p.opacity*smooth(0,p.kind==='exhaust'?.079:.045,t)*smooth(1,.305,t);
      this.centre.setXYZW(i,p.x,p.y,p.z,p.angle);
      this.draw.setXYZW(i,sz,sz*p.aspect,0,alpha);
      this.air.setXYZW(i,p.floor,t,p.seed,p.grain);
      this.tint.setXYZ(i,p.value*p.colour.r,p.value*p.colour.g,p.value*p.colour.b);
    }
    this.centre.needsUpdate=this.draw.needsUpdate=this.tint.needsUpdate=this.air.needsUpdate=true;
  }
}

class Tracks {
  constructor(scene,map){
    const geometry=new T.BufferGeometry(),indices=[];
    this.pos=attribute(geometry,'position',MAX_MARKS*4,3);
    this.uv=attribute(geometry,'uv',MAX_MARKS*4,2);
    this.data=attribute(geometry,'stamp',MAX_MARKS*4,2);
    for(let i=0;i<MAX_MARKS;i++){
      const a=i*4;
      indices.push(a,a+1,a+2,a+2,a+1,a+3);
    }
    geometry.setIndex(indices);
    const shader=new T.ShaderMaterial({
      uniforms:{mask:{value:map},elapsed:{value:0},ink:{value:new T.Color()}},
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-.64,
      side:T.DoubleSide,forceSinglePass:true,
      vertexShader:`
        attribute vec2 stamp;
        uniform float elapsed;
        varying vec3 vTrack;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float age=elapsed-stamp.x;
          float opacity=stamp.y*(1.-smoothstep(7.,13.,age))*(1.-smoothstep(55.,103.,-mv.z));
          vTrack=vec3(uv,opacity);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec3 vTrack;
        uniform sampler2D mask;
        uniform vec3 ink;
        void main(){
          gl_FragColor=vec4(ink,texture2D(mask,vTrack.xy).b*vTrack.z);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.mesh=new T.Mesh(geometry,shader);
    this.mesh.name='Tyre contact tracks';this.mesh.frustumCulled=false;this.mesh.renderOrder=-3;
    scene.add(this.mesh);this.reset();
  }
  reset(){
    this.count=0;this.index=0;this.last=-99;this.mesh.visible=false;
    this.mesh.geometry.setDrawRange(0,0);
  }
  put(i,x,y,z,dx,dz,t,now,amount){
    this.pos.setXYZ(i,x-dx,y,z-dz);this.pos.setXYZ(i+1,x+dx,y,z+dz);
    this.uv.setXY(i,0,t);this.uv.setXY(i+1,1,t);
    this.data.setXY(i,now,amount);this.data.setXY(i+1,now,amount);
  }
  segment(old,head,x,y,z,dx,dz,next,amount,now){
    const i=4*this.index;
    this.put(i,head.x,head.y,head.z,old.dx,old.dz,old.t,now,old.alpha);
    this.put(i+2,x,y,z,dx,dz,next,now,amount);
    this.count=Math.min(MAX_MARKS,this.count+1);
    this.index=(this.index+1)%MAX_MARKS;
    this.last=now;
  }
  flush(start,now,winter){
    const u=this.mesh.material.uniforms;
    u.elapsed.value=now;
    u.ink.value.setHex(winter?0x576574:0x171719);
    this.mesh.visible=now-this.last<13;
    if(start===this.index)return;
    for(const a of [this.pos,this.data,this.uv]){
      const stride=4*a.itemSize;
      if(a.updateRanges.length>=48){
        a.clearUpdateRanges();a.addUpdateRange(0,a.array.length);continue;
      }
      if(this.index>start)a.addUpdateRange(start*stride,(this.index-start)*stride);
      else{
        a.addUpdateRange(start*stride,(MAX_MARKS-start)*stride);
        if(this.index)a.addUpdateRange(0,this.index*stride);
      }
      a.needsUpdate=true;
    }
    this.mesh.geometry.setDrawRange(0,this.count*6);
  }
}

function emitter(){
  return {
    point:new T.Vector3(),previous:new T.Vector3(),flow:0,ready:false,
    head:new T.Vector3(),active:false,alpha:0,dx:0,dz:0,t:0
  };
}
function prime(e){
  if(e.ready)return;
  e.previous.copy(e.point);e.ready=true;
}

export class VehicleFX {
  constructor(scene,car,route=null){
    this.car=car;this.route=route;
    this.map=particleMap();
    this.clouds=new Plumes(scene,this.map);this.tracks=new Tracks(scene,this.map);
    this.grit=new SprayFragments(scene);
    this.exhaust=emitter();
    this.treads=[emitter(),emitter(),emitter(),emitter()];
    this.rear=new T.Vector3();this.right=new T.Vector3();
    this.world=new T.Vector3();this.lastPosition=new T.Vector3();
    this.disposed=false;
    this.reset();
  }
  reset(){
    this.clouds.reset();this.tracks.reset();this.grit.reset();
    this.clock=0;this.hasPose=false;this.winter=null;this.rnd=seeded(901277);
    this.pipe=1;
    for(const e of [this.exhaust,...this.treads]){
      e.flow=e.heat=e.grains=0;e.kind=null;e.ready=e.active=false;e.t=0;
    }
  }
  dispose(){
    if(this.disposed)return;
    for(const {mesh} of [this.clouds,this.tracks,this.grit]){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();
    }
    this.map.dispose();this.disposed=true;
  }
  tailpipe(physics,engine,dt){
    const e=this.exhaust,random=this.rnd,car=this.car;
    e.point.set(-.5265,.164,2.403).applyMatrix4(car.body.matrixWorld);
    prime(e);
    const load=clamp((physics.rpm??800)/6900+.42*(physics.throttle??0));
    const temp=this.winter?1:.16;
    const rate=engine?(6+23*temp+load*9):0;
    const step=rate*dt;
    e.flow+=step;
    while(e.flow>=1){
      e.flow-=1;
      const p=this.clouds.add(e.point,e.previous,clamp(1-e.flow/step),steam,'exhaust',dt);
      p.seed=random();
      const offset=this.pipe*.0385;this.pipe*=-1;
      p.x+=this.right.x*offset;p.z+=this.right.z*offset;
      const jet=.935+.83*random()+1.73*load;
      p.vx=.54*this.vx+this.rear.x*jet+(random()-.5)*.24;
      p.vz=.54*this.vz+this.rear.z*jet+(random()-.5)*.24;
      p.vy=.086+.107*random()+jet*this.rear.y;
      p.gravity=-(.21+random()*.31);p.resistance=1.63+random()*.64;
      p.start=.043+.038*random();p.grow=.34+.46*random()+.21*load;
      p.aspect=.71+.39*random();p.angle=TAU*random();p.spin=(random()-.5)*2.34;
      p.life=(.31+.57*temp+.471*random())/(1+this.speed*.04);
      p.opacity=temp*(.079+.088*random()+.05*load)/(1+this.speed*.089);
    }
    e.previous.copy(e.point);
  }
  // Determine which tyre has actually left the paved area. The terrain
  // contact solver takes precedence at service stations and side streets.
  // Some sections only have a route profile, so keep the paved shoulder
  // there too. No road-centre dust on a clean summer lane.
  looseMaterial(e,tyre,roughness){
    const patch=e.patch;
    const r=tyre?.roughness??roughness;
    if(r<=.215||tyre?.offroad===false)return 0;
    const amount=smooth(.227,.532,r);
    if(!Number.isFinite(patch?.s)||!Number.isFinite(patch.d))return amount;
    const {s,d}=patch,w=width(s);
    const right=d-w.edge,left=w.l-d,side=right>=left?1:-1;
    const margin=Math.max(left,right);
    if(margin<=0)return 0;
    const verge=roadEdge(s,side);
    const penetration=margin-verge.hard;
    if(penetration<=0)return 0;
    const coverage=smooth(0,.204,penetration);
    const coarse=verge.loose>0&&penetration<verge.loose;
    return amount*coverage*(coarse?.94:.706);
  }
  // The aerated fraction already lost much of its forward momentum at
  // contact. Gravity controls the heavy fraction in SprayFragments.
  billow(e,u,kind,dt,speed,energy,sign,intensity){
    const random=this.rnd,wet=kind==='water',frozen=kind==='snow',rubber=kind==='rubber';
    const colour=wet?spray:frozen?ice:rubber?smoke:random()<.47?gravel:dust;
    const p=this.clouds.add(e.point,e.previous,u,colour,kind,dt);
    const speedFactor=clamp(speed/27,.076,1.29);
    const offset=e.side*(.044+.089*random());
    const aft=sign*(.063+random()*.142);
    p.x+=e.rx*offset+e.bx*aft;
    p.z+=e.rz*offset+e.bz*aft;
    p.floor=p.y;p.y+=.045+random()*.101;
    p.dx=e.dxSlope;p.dz=e.dzSlope;
    const lateral=e.side*(.644+(.931+1.936*speedFactor+energy*1.29)*random());
    const jet=sign*(.418+random()*(.866+2.55*speedFactor));
    const inheritance=.147+.439*random();
    p.vx=this.vx*inheritance+e.rx*lateral+e.bx*jet;
    p.vz=this.vz*inheritance+e.rz*lateral+e.bz*jet;
    p.vy=.462+random()*(.43+.835*speedFactor+.561*energy)+(frozen?.21*intensity:0);
    p.gravity=wet?1.87:frozen?1.52:rubber?-.121:.763;
    p.resistance=1.94+random()*1.34;
    p.aspect=.66+.32*random();p.angle=TAU*random();
    p.spin=(random()-.5)*3.11;
    p.seed=random();p.grain=wet?.597:frozen?.988:1.021;
    p.value=frozen?.691+random()*.515:(rubber?.738:.854)+random()*.276;
    p.life=(wet?.279:frozen?.406:rubber?.522:.658)*(.836+random()*.724)+.19*energy;
    p.start=.196+random()*.235+.113*speedFactor;
    p.grow=(.601+random()*.679+.548*speedFactor)*(rubber?.76:1);
    const opacity=wet?.196:frozen?.32:rubber?.115:.206;
    p.opacity=opacity*(.617+.828*random())*(.394+.646*intensity);
  }
  contact(i,tyre,physics,roughness,dt){
    const e=this.treads[i],swivel=this.car.wheels[i].steer;
    if(this.car.damageState?.wheelMask&(1<<i)){
      e.active=e.ready=false;e.flow=e.heat=e.grains=0;return
    }
    // In the owner's GLB the local X axis is longitudinal. Build the
    // contact frame from the physical toe angle in the vehicle frame.
    swivel.updateWorldMatrix(true,false);
    e.point.set(0,-(this.car.wheels[i].y||.317),0).applyMatrix4(swivel.matrixWorld);
    if(Number.isFinite(tyre?.h))e.point.y=tyre.h;
    prime(e);
    const {x,y,z}=e.point;
    const patch=e.patch=this.route?.past?.(x,z,this.route.station);
    const slope=Number.isFinite(patch?.slope)?Math.tan(patch.slope):0;
    e.dxSlope=(patch?.fx||0)*slope;e.dzSlope=(patch?.fz||0)*slope;
    const q=physics.wheelSteer?.[i]??(i<2?(physics.steer||0):0);
    const c=Math.cos(q),s=Math.sin(q);
    e.rx=c*this.right.x+s*this.rear.x;e.rz=c*this.right.z+s*this.rear.z;
    e.bx=c*this.rear.x-s*this.right.x;e.bz=c*this.rear.z-s*this.right.z;
    e.side=i%2?1:-1;
    // Capacity includes friction. Only normal load tells us how much
    // powder the wheel can displace on snow or during a weight transfer.
    const load=physics.normalLoads?.[i]??tyre?.capacity??tyre?.staticLoad??1;
    const relative=load/(tyre?.staticLoad||1);
    const stopped=this.speed<.73,grounded=relative>.047;
    const shoulder=this.looseMaterial(e,tyre,roughness);
    const roll=tyre?.treadSpeed??physics.speed??0;
    const spin=Math.abs(tyre?.spinSlip??0);
    const slide=clamp(Math.max(tyre?.slip??physics.slip??0,spin));
    const stress=smooth(.076,.455,slide);
    const drifting=smooth(.067,.353,Math.abs(physics.lateralSpeed??0)/(this.speed+1));
    const burnout=i<2?smooth(1.37,7,Math.abs(roll)-this.speed):0;
    const ejection=Math.max(this.speed,Math.abs(roll));
    const sign=Math.sign(roll||physics.speed||1);
    const skid=Math.max(stress,drifting*.85,burnout);
    const braking=Math.max(clamp(physics.brake??0),i>=2?clamp(physics.handbrake??0):0);
    const friction=Math.max(stress,drifting,braking*smooth(.643,.951,braking)*smooth(2,8,this.speed)*.53);
    const pressure=clamp(relative,.1,1.12);
    const speed=smooth(.94,6.18,ejection),v=Math.min(ejection,38);
    const heat=grounded?smooth(.239,.766,slide)*smooth(2.4,9.7,ejection):0;
    e.heat+=(heat-e.heat)*(1-Math.exp(-dt*(heat>e.heat?5.7:1.83)));
    let kind='dust',intensity=0;
    if(this.winter){
      kind='snow';
      intensity=.244+.223*this.snow+.613*shoulder+.428*friction;
    }else if(this.wet>.107){
      kind='water';
      intensity=smooth(.083,.879,this.wet)*(.381+.411*smooth(4,23,v)+.285*friction);
    }else if(shoulder>.002){
      intensity=shoulder*(.798+.471*skid);
    }else if(e.heat>.269&&heat>.031){
      kind='rubber';
      intensity=.51*smooth(.269,.757,e.heat)*Math.sqrt(heat);
    }
    intensity=grounded?clamp(intensity*pressure):0;
    if(e.kind!==kind||!intensity){
      e.flow=0;e.grains=0;e.kind=kind;
    }
    const scale=speed*Math.sqrt(intensity)*(i<2?.719:1);
    const mist=dt*scale*(12.4+v*2.045);
    const bits=kind==='rubber'?0:dt*scale*(15+v*(kind==='water'?21.32:kind==='snow'?13.892:4.811));
    e.flow+=mist;e.grains+=bits;
    while(e.flow>=1){
      e.flow-=1;
      this.billow(e,clamp(1-e.flow/mist),kind,dt,ejection,friction,sign,intensity);
    }
    while(e.grains>=1){
      e.grains-=1;
      this.grit.scatter(this,e,clamp(1-e.grains/bits),kind,dt,ejection,friction,sign);
    }
    e.previous.copy(e.point);
    const mark=(this.winter?.124+.589*friction:(.946*friction+.174*shoulder)*(1-.68*this.wet))*pressure;
    if(stopped||!grounded||mark<.023){
      e.active=false;return;
    }
    const distance=e.active?Math.hypot(x-e.head.x,z-e.head.z):0;
    if(e.active&&distance<.227)return;
    const road=Number.isFinite(patch?.y)&&Math.abs(patch.y-y)<.037&&!shoulder;
    const surface=road?patch.y+.021:y+.011;
    const half=.099,dx=half*e.rx,dz=half*e.rz;
    if(e.active&&distance<4&&Math.abs(surface-e.head.y)<.22+distance*.23){
      const t=e.t+distance*1.52;
      this.tracks.segment(e,e.head,x,surface,z,dx,dz,t,mark,this.clock);
      e.t=t%1;
    }
    e.head.set(x,surface,z);e.dx=dx;e.dz=dz;e.active=true;e.alpha=mark;
  }
  update(physics,{dt=0,time,winter=false,engine=true,cockpit=false,roughness=.04,weather=null}={}){
    if(this.disposed||!(dt>0))return;
    dt=Math.min(.09,dt);
    const {root,body}=this.car;
    root.updateWorldMatrix(true,false);body.updateWorldMatrix(false,false);
    this.world.setFromMatrixPosition(root.matrixWorld);
    if((this.winter!==null&&this.winter!==winter)||
      (this.hasPose&&this.world.distanceToSquared(this.lastPosition)>49))this.reset();
    this.lastPosition.copy(this.world);this.hasPose=true;this.winter=winter;
    this.clock+=dt;
    this.rear.set(0,0,1).transformDirection(root.matrixWorld);
    this.right.set(1,0,0).transformDirection(root.matrixWorld);
    this.vx=physics.vx??-this.rear.x*(physics.speed??0);
    this.vz=physics.vz??-this.rear.z*(physics.speed??0);
    this.speed=Math.hypot(this.vx,this.vz);
    const wet=clamp(weather?.wet??this.route?.wetness??0);
    const snow=clamp(weather?.snow??this.route?.snowfall??0);
    const storm=clamp(weather?.storm??0);
    this.wet=wet;this.snow=snow;
    this.light=Math.max(.31,1-.394*(weather?.cloud||0)-.176*storm+.384*(weather?.u?.flash?.value||0));
    // Same prevailing direction as weather.js precipitation. Slower
    // near the road, with a low-frequency crosswind on a still day.
    const phase=time??this.clock;
    const rain=clamp(weather?.rain??wet);
    this.windX=mix(.321+.36*Math.sin(phase*.48),winter?1.834:2+storm*3.1,winter?snow:rain)*.643;
    this.windZ=mix(.29*Math.cos(phase*.33),winter?-.92:-1.8,winter?snow:rain)*.643;
    const first=this.tracks.index;
    this.tailpipe(physics,engine,dt);
    for(let i=0;i<4;i++)this.contact(i,physics.tyres?.[i],physics,roughness,dt);
    this.tracks.flush(first,this.clock,winter);
    this.clouds.step(this,dt,cockpit);
    this.grit.step(this,dt);
  }
}
