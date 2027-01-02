// Ambient screen-scale fleet for the film only. No cloned physics, traffic AI,
// contacts, GLBs, timers or save mutations. The same film age owns the gull
// and these positions; pausing never advances one independently of the other.
import * as T from 'three';
import {width,clamp,smooth,mix} from './route.js';
import {desktopTier} from './desktop-quality.js';
import {quayFlightShell} from './quay-parked.js';
import {TURN,HOTEL,PORT,centre,portLevel,hillAt,villagePoint} from './port-road.js';
import {shoreGround} from './coast-level.js';
import {onReturn,returnPose} from './landmarks-ring-return.js';
import {onKirov,kirovPose} from './kirov-lanes.js';

const START=8,END=HOTEL-19,L=END-START,TURNLEN=17,LOOP=2*(L+TURNLEN);
const palette=[0xceccc4,0x697a89,0x86453b,0xc0c8cc,0x505c63,0xe7ded0,0x446582,0x767965,0x9b6d51];
const hash=i=>{let b=Math.imul(i^0x74ac912b,0x45d9f3b);b=Math.imul(b^(b>>>16),0x45d9f3b);return (b^(b>>>16))>>>0};
const mod=(a,b)=>a-b*Math.floor(a/b);
const tau=Math.PI*2;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const sat=(x,a,b)=>clamp(x,a,b);
function lane(world,s,dir){
 const r=world.route;
 if(dir<0&&onReturn(s))return returnPose(r,s,false);
 if(dir<0&&onKirov(s))return kirovPose(r,s,false,false);
 if(s<TURN-6){
  const q=r.atLane(s,dir,0);
  if(s>=PORT)q.y=portLevel(s,q.y);
  return q
 }
 // The surveyed axis of the last uphill road folds back. Its trip metres
 // are *not* tangent-road stations. Smooth the tangent around the hairpins
 // before applying a right-hand lane offset; never cut across the hill.
 const at=m=>m<=TURN?r.at(m,centre(m)):villagePoint(r,...hillAt(m));
 const a=at(s-2),b=at(s+2),p=at(s),h=Math.atan2(b.x-a.x,a.z-b.z);
 const road=width(s),d=mix(dir>0?road.drive-centre(s):road.opposite-centre(s),dir*1.3,smooth(s,TURN-6,TURN+8));
 const x=p.x+Math.cos(h)*d,z=p.z+Math.sin(h)*d;
 const terrain=mix(portLevel(p.s,p.y),shoreGround({...p,d:p.d+(x-p.x)*p.rx+(z-p.z)*p.rz})+.155,smooth(s,TURN,TURN+14));
 // The last metres are the flat asphalt apron: same plane as port-overlook.
 const apron=x>23037?world.contactGround(23070,34325,r.past(23070,34325))+.186+.0023*(34334-z)-.00031*(x-23060):0;
 return {x,z,y:mix(terrain,apron,smooth(x,23037,23044.5)),h:h+(dir<0?Math.PI:0)}
}
function easeEnd(n){
 // Brake into either end of the route instead of an instant reversal.
 const range=22,u=n/range;
 return n<range?n*(.36+1.28*u-.64*u*u):n
}
function station(q){const end=q>L/2;return end?END-easeEnd(L-q):START+easeEnd(q)}
function cacheLanes(world){
 // Each sample is reused for every car across consecutive frames. Fixed
 // slots bound memory during arbitrarily long flights, no entire-route LUT.
 const slots=[new Array(2048),new Array(2048)];
 const cached=(k,dir)=>{
  const row=slots[dir>0?0:1],i=k&2047,old=row[i];if(old?.k===k)return old;
  const a=lane(world,clamp(k*2,START,END),dir);a.k=k;return row[i]=a
 };
 return (s,dir,p)=>{
  const k=Math.floor(s/2),u=s/2-k,a=cached(k,dir),b=cached(k+1,dir),dh=wrap(b.h-a.h);
  p.set(mix(a.x,b.x,u),mix(a.y,b.y,u)+.04,mix(a.z,b.z,u));return [a.h+dh*u,Math.atan2(dir*(b.y-a.y),Math.max(.5,Math.hypot(b.x-a.x,b.z-a.z)))]
 }
}
// A sedan and a taller estate each have a painted shell and neutral trim.
// Painted vertices can take per-instance colour without tinting glass,
// rubber and lamps. Four instanced draws for all cars together.
function shell(estate,trim){
 const xyz=[],rgb=[],white=0xffffff,c=new T.Color();
 function tri(a,b,d,k){c.setHex(k);xyz.push(...a,...b,...d);for(let i=0;i<3;i++)rgb.push(c.r,c.g,c.b)}
 function quad(a,b,d,e,k){tri(a,b,d,k);tri(a,d,e,k)}
 const pair=(w,y,z)=>[[-w,y,z],[w,y,z]];
 function belt(a,b,k,rev=false){if(rev)quad(b[0],b[1],a[1],a[0],k);else quad(a[0],a[1],b[1],b[0],k)}
 const nose=pair(.76,.67,-2.14),hood=pair(.85,.89,-1.62),baseF=pair(.88,.9,-.99),topF=pair(.67,estate?1.52:1.41,-.49),topR=pair(.68,estate?1.52:1.4,estate?1.36:.73),baseR=pair(.84,.9,estate?1.77:1.39),tail=pair(.78,.87,2.1);
 const bands=[nose,hood,baseF,topF,topR,baseR,tail],low=[pair(.74,.27,-2.14),pair(.81,.25,-1.62),pair(.82,.25,-.99),pair(.79,.26,baseR[0][2]),pair(.76,.28,2.1)];
 if(!trim){
  for(const [a,b] of [[nose,hood],[hood,baseF],[topF,topR],[baseR,tail]])belt(a,b,white,true);
  for(let i=0;i<2;i++){
   const j=i===0?0:1,lines=[nose,hood,baseF,baseR,tail];
   for(let z=1;z<lines.length;z++)quad(low[z-1][j],low[z][j],lines[z][j],lines[z-1][j],0xdbdfe3);
  }
  belt(low[0],nose,0xced1d2);belt(tail,low.at(-1),0xc7c8ca)
 }else{
  belt(baseF,topF,0x384c58,true);belt(topR,baseR,0x384852,true);
  for(let j=0;j<2;j++){
   quad(baseF[j],topF[j],topR[j],baseR[j],0x384854);
   const side=j?1:-1;for(const z of [-1.40,1.33]){
    // Only the outside tyre disc is visible at this scale.
    for(let i=0;i<8;i++){const a=i*tau/8,b=(i+1)*tau/8;tri([side*.838,.305,z],[side*.843,.305+.302*Math.sin(a),z+.302*Math.cos(a)],[side*.843,.305+.302*Math.sin(b),z+.302*Math.cos(b)],0x242729)}
   }
   for(const front of [true,false]){
    const z=front?-2.149:2.109;quad([side*.48,.53,z],[side*.735,.53,z],[side*.735,.655,z],[side*.48,.655,z],front?0xeeddb7:0x9d372b)
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g
}
export function createFlightTraffic(stage){
 const group=new T.Group();group.name='Flight road traffic';group.visible=false;
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const max=84,obj=new T.Object3D(),color=new T.Color(),endA=new T.Vector3(),endB=new T.Vector3(),pr=new T.Vector3();
 const rows=[false,true].map(estate=>[false,true].map(trim=>{
  const m=new T.InstancedMesh(shell(estate,trim),material,max);
  m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m
 }));
 // High-only reuse of the four existing packed, credited R3 silhouettes.
 // Same screen-scale Lambert lighting and per-car palette, no GLB or
 // detailed-geometry request. In Low/Mid these instances never exist.
 const scale3=new T.Vector3(),paintMatrix=new T.Matrix4(),nearLimit=6,nearDistance=230;
 let quality=null;
 function openQuality(){
  if(quality)return quality;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float painted;\n'+shader.vertexShader.replace('#include <color_vertex>',
    '#include <color_vertex>\n#if defined( USE_INSTANCING_COLOR ) && defined( USE_COLOR )\n vColor.rgb = color * mix(vec3(1.0), instanceColor, painted);\n#endif');
  };
  mat.customProgramCacheKey=()=> 'flight-quay-fleet-paint-1';
  const carRows=[],slots=[],counts=[];
  for(let shape=0;shape<4;shape++)for(const tier of [2,1]){
   const {geometry,size}=quayFlightShell(shape,tier),m=new T.InstancedMesh(geometry,mat,tier===1?nearLimit:2*max);
   m.name='Flight R3/'+shape+'/LOD'+tier;m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);
   carRows.push({m,size});counts.push(0)
  }
  for(let i=0;i<2*max;i++)slots.push({m:new T.Matrix4(),near:false});
  return quality={mat,carRows,slots,counts,close:[],used:0}
 }
 function closeQuality(){
  if(!quality)return;
  // Do not dispose R3 shared geometry also used by the static rows.
  for(const {m} of quality.carRows){group.remove(m);m.dispose()}
  quality.mat.dispose();quality=null
 }
 function addQuality(id,v,estate,point,a,matrix,tint){
  const q=quality.slots[quality.used++];q.id=id;q.shape=estate?((v>>>12)%3===0?3:2):((v>>>12)%3===0?1:0);
  q.tint=tint;q.m.copy(matrix);q.near=false;
  q.distance=Math.hypot(point.x-a.x,point.y-a.y,point.z-a.z);
  if(q.distance<nearDistance)quality.close.push(q)
 }
 function showQuality(){
  const q=quality;q.counts.fill(0);
  // Cap the 200m-class bodies at six closest; the remaining actors still
  // have the same recognizable source silhouette at the compact far LOD.
  q.close.sort((a,b)=>a.distance-b.distance||a.id-b.id);
  for(let i=0;i<Math.min(nearLimit,q.close.length);i++)q.close[i].near=true;
  for(let j=0;j<q.used;j++){
   const car=q.slots[j],k=car.shape*2+(car.near?1:0),{m,size}=q.carRows[k],i=q.counts[k]++;
   paintMatrix.copy(car.m).scale(scale3.fromArray(size));m.setMatrixAt(i,paintMatrix);m.setColorAt(i,color.setHex(car.tint))
  }
  for(let k=0;k<q.carRows.length;k++){
   const m=q.carRows[k].m;m.count=q.counts[k];m.visible=!!m.count;m.instanceMatrix.needsUpdate=true;
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
  for(const row of rows)for(const m of row){m.count=0;m.visible=false}
 }
 const sample=cacheLanes(stage.world);
 function pose(phase){
  if(phase<=L)return sample(station(phase),1,pr);
  if(phase>=L+TURNLEN&&phase<=2*L+TURNLEN)return sample(station(2*L+TURNLEN-phase),-1,pr);
  const end=phase<L+TURNLEN,s=end?END:START,u=(phase-(end?L:2*L+TURNLEN))/TURNLEN,ang=Math.PI*u;
  const [h]=sample(s,end?1:-1,endA);sample(s,end?-1:1,endB);const radius=endA.distanceTo(endB)/2;
  pr.copy(endA).lerp(endB,(1-Math.cos(ang))/2);pr.x+=Math.sin(h)*radius*Math.sin(ang);pr.z-=Math.cos(h)*radius*Math.sin(ang);
  return [h-Math.PI*u,0]
 }
 function show(t,a){
  const density=stage.sim.trafficDensity;
  if(!(density>0)||a.s==null){group.visible=false;closeQuality();return}
  group.visible=true;
  const mobile=stage.world.mobile,lo=stage.style==='low'||stage.style==='auto'&&(desktopTier===2||mobile),mid=!lo&&(stage.style==='medium'||mobile||stage.style==='auto'&&desktopTier===1);
  const reach=lo?1080:mid?1450:1950,high=!lo&&!mid;
  if(high){const q=openQuality();q.used=0;q.close.length=0}else closeQuality();
  // Analytic timetable: identities and speeds never depend on the camera
  // or which sector streamed last. Density only selects a stable subset.
  const n=630,pitch=LOOP/n,offset=t*10.6+43,counts=[0,0];
  const seen=new Set(),center=sat(a.s-START,0,L);
  for(const focus of [center,2*L+TURNLEN-center]){
   const k=Math.floor((focus-offset)/pitch),radius=Math.ceil((reach+200)/pitch);
   for(let j=k-radius;j<=k+radius;j++){
    const id=mod(j,n);if(seen.has(id))continue;seen.add(id);
    const v=hash(id+11),prob=(hash(id+5921)>>>0)/4294967296;
    if(prob>Math.min(1,density))continue;
    const phase=mod(j*pitch+offset+((v>>>8)%991/991-.5)*pitch*.47,LOOP);
    const [h,tilt]=pose(phase);
    const dist=Math.hypot(pr.x-a.x,pr.z-a.z);
    const factor=(1-smooth(dist,reach*.88,reach))*smooth(t,0,2.1);
    if(factor<.002)continue;
    const estate=(v%5<2)?1:0,i=counts[estate]++;if(i>=max)continue;
    obj.position.copy(pr);obj.rotation.set(tilt,-h,0,'YXZ');
    const scale=.94+((v>>>16)%21)*.006;
    obj.scale.set(scale*factor,scale*factor*(estate?1.05:1),scale*factor*(estate?1.065:1));obj.updateMatrix();
    const tint=palette[(v>>>3)%palette.length];
    if(high)addQuality(id,v,estate,pr,a,obj.matrix,tint);
    else{
     const [paint,trim]=rows[estate];paint.setMatrixAt(i,obj.matrix);trim.setMatrixAt(i,obj.matrix);
     color.setHex(tint);paint.setColorAt(i,color)
    }
   }
  }
  if(high){showQuality();return}
  for(let j=0;j<rows.length;j++)for(const mesh of rows[j]){
   mesh.count=Math.min(max,counts[j]);mesh.visible=!!mesh.count;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
 return {group,show,dispose(){group.removeFromParent();closeQuality();for(const m of rows.flat()){m.geometry.dispose();m.dispose()}material.dispose()}}
}
