// Incoming Lenina traffic follows 30192527, 30192511, 848888546 and
// 863820000 to Zhelyabova. The two directional ways share the asphalt.
import {directionArrow,sideLine,streetFrame,crossing} from './city-markings.js';
const start=1336,stop=1120;
export const onKirov=s=>s>stop&&s<=start;
const geometry=new WeakMap();
function centre(r){
 const p=r.at(start,-3.45),q=r.at(start-11,-3.45);
 let line=[[p.x,p.z],[q.x,q.z],[-18339.87,-15110.34],[-18337.75,-15146.57],[-18335.47,-15159.77],
  [-18328.47,-15173.5],[-18318.92,-15182.6],[-18294.88,-15191.25],[-18275.43,-15198.25],
  [-18248.98,-15208.33],[-18233.85,-15215.63],[-18212.66,-15225.02],[-18157.37,-15252.48],[-18065.29,-15300.2]];
 // Chaikin corner cuts retain the endpoints and avoid an angular snap.
 for(let pass=0;pass<4;pass++){
  const curve=[line[0]];
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i];
   for(const t of [.25,.75])curve.push([x+(u-x)*t,z+(v-z)*t])
  }
  curve.push(line.at(-1));line=curve
 }
 const points=[];
 for(const [x,z] of line){
  const a=points.at(-1);
  points.push({x,z,u:a?a.u+Math.hypot(x-a.x,z-a.z):0})
 }
 const pick=u=>{
  let i=1;
  while(i<points.length-1&&points[i].u<u)i++;
  const a=points[i-1],b=points[i],t=(u-a.u)/(b.u-a.u);
  return [a.x+t*(b.x-a.x),a.z+t*(b.z-a.z)]
 };
 const track=[];
 for(let j=-2;j<=start-stop+3;j++){
  const [x,z]=pick(j),[a,b]=pick(j-2.8),[c,d]=pick(j+2.8);
  const dx=c-a,dz=d-b,L=Math.hypot(dx,dz);
  const split=Math.min(1,Math.max(0,(j-97)/26))*3.37*Math.min(1,Math.max(0,(170-j)/24));
  track.push({x,z,rx:-dz/L,rz:dx/L,split})
 }
 return [false,true].map(inner=>{
  const pts=track.map(({x,z,rx,rz,split})=>{
   const shift=(inner?1.64:-1.64)+split;
   return [x+rx*shift,z+rz*shift]
  });
  return pts.slice(2,-2).map(([x,z],i)=>{
   const [a,b]=pts[i],[c,d]=pts[i+4],dx=c-a,dz=d-b;
   const p=r.past(x,z);
   return {x,z,d:p.d,h:Math.atan2(dx,-dz),scale:Math.hypot(dx,dz)*.25,y:p.y}
  })
 })
}
export function kirovPose(r,s,inner,contact=true){
 let lanes=geometry.get(r);
 if(!lanes){lanes=centre(r);geometry.set(r,lanes)}
 const u=Math.max(0,Math.min(start-stop,start-s)),j=Math.floor(u),f=u-j;
 const lane=lanes[inner?1:0],a=lane[j],b=lane[j+1];
 const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
 const h=a.h+Math.atan2(Math.sin(b.h-a.h),Math.cos(b.h-a.h))*f;
 const y=contact&&r.contacts?r.surface(x,z,a.y,null).height:a.y+(b.y-a.y)*f;
 return {x,z,h,y,d:a.d+(b.d-a.d)*f,scale:a.scale+(b.scale-a.scale)*f}
}

// #080. Clip only the walk over the short extension laid by streets().
// The split is made before tyre triangles are registered. Preserve the
// authored UVs, winding and height of every surviving piece.
function kirovTip(r,b,color){
 const walk=b.sidewalk,mid=r.at(1225);
 const ref=(s,d,y=0)=>{const p=r.at(s,d);return [p.x,p.y+y,p.z]};
 const a=ref(1222,-9.2),c=ref(1228,-9.2);
 const start=r.at(1222),end=r.at(1228);
 const planes=[
  v=>(v[0]-start.x)*start.fx+(v[2]-start.z)*start.fz-.005,
  v=>(end.x-v[0])*end.fx+(end.z-v[2])*end.fz-.005,
  v=>(v[0]-a[0])*(a[2]-c[2])+(v[2]-a[2])*(c[0]-a[0]),
  v=>-5-(v[0]-mid.x)*mid.rx-(v[2]-mid.z)*mid.rz
 ];
 const N=walk.idx.length;
 for(let j=0;j<N;j+=3){
  const k=3*walk.idx[j];
  if(Math.abs(walk.pos[k]-mid.x)>24||Math.abs(walk.pos[k+2]-mid.z)>24)continue;
  const ids=walk.idx.slice(j,j+3);
  let poly=ids.map(i=>[...walk.pos.slice(i*3,i*3+3),walk.uv[i*2],walk.uv[i*2+1]]);
  if(planes.some(f=>poly.every(v=>f(v)<=0)))continue;
  const saved=[];
  for(const f of planes){
   const keep=[],cut=[];
   let p=poly.at(-1);
   for(const q of poly){
    const u=f(p),v=f(q);
    if((u<0)!==(v<0)){
     const m=p.map((x,i)=>x+(q[i]-x)*u/(u-v));
     keep.push(m);cut.push(m)
    }
    (v<0?keep:cut).push(q);p=q
   }
   if(keep.length>=3)saved.push(keep);
   poly=cut;
   if(!poly.length)break
  }
  if(poly.length<3)continue;
  const first=walk.idx.length;
  for(const face of saved){
   const base=walk.pos.length/3;
   for(const v of face){
    walk.pos.push(v[0],v[1],v[2]);walk.nor.push(0,1,0);walk.uv.push(v[3],v[4]);
    walk.color.push(...walk.color.slice(k,k+3))
   }
   for(let i=2;i<face.length;i++)walk.idx.push(base,base+i-1,base+i)
  }
  // Keep the boundary of the pre-existing mapped batch stable.
  const n=walk.idx.length;
  for(let i=0;i<3;i++)walk.idx[j+i]=n>first?walk.idx[n-3+i]:ids[0];
  if(n>first)walk.idx.length=n-3
 }
 // Close the exposed sidewalk sides without a cap crossing the paint.
 const face=(p,q)=>b.solid.quad(p,q,[q[0],q[1]+.118,q[2]],[p[0],p[1]+.118,p[2]],0xa9a7a4);
 face(ref(1222,-6.58),a);face(a,c);face(c,ref(1228,-6.32));
 // Estimated outline from the recorded near-tip bounds, no physical mesh.
 const line=(p,q)=>{
  const dx=q[0]-p[0],dz=q[2]-p[2],w=.065/Math.hypot(dx,dz);
  const edge=(v,i)=>[v[0]-i*w*dz,v[1],v[2]+i*w*dx];
  b.paint.quad(edge(p,-1),edge(p,1),edge(q,1),edge(q,-1),color,undefined,[0,1,0])
 };
 const tip=ref(1222.2,-6.53,.022),left=ref(1227.53,-8.87,.022),right=ref(1227.53,-4.81,.022);
 line(tip,left);line(left,right);line(right,tip)
}

// Broken guides through the shared asphalt. Their ends stop before the
// existing crosswalk on Lenina. Both are nonphysical pigment.
export function approachMarkings(world,b){
 const r=world.route,color=world.winter?0xc1bbae:0xede8dc;
 // 1135725462 (four lanes) divides into 138700361 (three ahead)
 // and 30192532 (two entering Zhelyabova). Keep the shared lane.
 // turn:lanes = left | left;through | through | none. The outer lane
 // still carries traffic but has no surveyed directional arrow.
 for(let lane=0;lane<3;lane++){
  const sample=(s,x)=>{
   const p=r.at(1198+s,-6.6+(lane+.5)*3.3+x);
   return [p.x,p.y+.032,p.z]
  };
  directionArrow(b.paint,sample,color,lane<2?-1:0,lane!==0)
 }
 kirovTip(r,b,color);
 const branch=[[-18366.65,-15199.18],[-18358.1,-15187.54],[-18348.63,-15180.6],
  [-18340.94,-15178.31],[-18330.98,-15178.55],[-18318.92,-15182.6]];
 sideLine(world,b.paint,branch,0,50.4,color,true,9.3);
 const receive=[[-18318.92,-15182.6],[-18294.88,-15191.25],[-18283.69,-15195.28],[-18275.43,-15198.25],[-18248.98,-15208.33]];
 // OSM 2031577408 / 192609741 on Zhelyabova. The pedestrian
 // path crosses all four lanes of 30192511. Cut all three dividers
 // at the same station. Continue on the four-lane 848888546.
 const end=receive[2],dist=Math.hypot(end[0]-receive[0][0],end[1]-receive[0][1]);
 for(const offset of [-3.29,0,3.29]){
  sideLine(world,b.paint,receive,offset,Math.floor((dist-2)/7)*7,color,true,4.2);
  sideLine(world,b.paint,receive,offset,62.2,color,true,dist+2)
 }
 const pt=streetFrame(world,end,receive[1],receive[3],.035);
 for(let j=-6;j<=6;j++){
  const d=j*.99;
  b.paint.quad(pt(-1.6,d-.245),pt(-1.6,d+.245),pt(1.6,d+.245),pt(1.6,d-.245),color,undefined,[0,1,0])
 }
 // Kanadzavy, 2061048341 / 195680611. Bicolour, no island.
 crossing(world,b.paint,[-18358.35,-15106.2],[-18343.69,-15112.01],[-18418.05,-15082.44],9.5,3.2,color);
 for(const offset of [0,-3.29]){
  const sample=(s,w)=>{
   const p=kirovPose(r,s,false,false),q=kirovPose(r,s,true,false);
   const x=(p.x+q.x)/2+Math.cos(p.h)*(w+offset);
   const z=(p.z+q.z)/2+Math.sin(p.h)*(w+offset);
   return [x,world.paving(x,z)+.026,z]
  };
  for(let s=1311;s>=(offset?1274:1204);s-=6.2){
   for(let i=0;i<2;i++){
    const a=s-i*1.28,e=a-1.28;
    // Finish the curved guide where the receiving street begins.
    const tip=sample(e,0);
    if((tip[0]-receive[0][0])*(end[0]-receive[0][0])+(tip[2]-receive[0][1])*(end[1]-receive[0][1])>0)break;
    b.paint.quad(sample(a,-.063),sample(a,.063),sample(e,.063),sample(e,-.063),color,undefined,[0,1,0])
   }
  }
 }
}
