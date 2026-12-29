// OSM © OpenStreetMap contributors, ODbL. Ordered eastward (traffic drives
// the other way). 25586132, 853696400/401/402/403, 80362805. The two
// through lanes leave the route at the eastern gore and rejoin in the west.
// Station is a monotone traffic coordinate. On the north side a Euclidean
// nearest projection would jump across 300 m of the southern carriageway.
import {ringExits} from './city-ring.js';
import {width,smooth,mix} from './route.js';
const nodes=[
 [-14329.17,-11571.08],[-14317.98,-11568.54],[-14307.37,-11566.77],
 [-14233.04,-11558.12],[-14216.24,-11556.74],[-14205.39,-11557.06],
 [-14187.12,-11561.68],[-14175.18,-11563.57],[-14161.05,-11563.98],
 [-14151.72,-11563.19],[-14144.01,-11561.92],[-14134.52,-11559.01],
 [-14125.11,-11555.17],[-14112.79,-11548.86],[-14092.71,-11535.69],
 [-14082.29,-11525.14],[-14068.05,-11508.86],[-14059.13,-11503.58],
 [-14052.09,-11501.36],[-14045.54,-11500.56],[-14035.16,-11499.72],
 [-14019.6,-11499],[-13990,-11499.1],[-13961,-11500.6]
];
const paths=new WeakMap();
export const onReturn=s=>s>=7410&&s<=7954;
function main(r,s){
 const w=width(s),p=r.at(s,w.c-w.split-w.back*.5);
 return [p.x,p.z]
}
function path(r){
 if(paths.has(r))return paths.get(r);
 const a=[main(r,7408),main(r,7410),main(r,7418),...nodes,main(r,7940),main(r,7954),main(r,7956)];
 const u=[7408,7410,7418,7430,7440,7450];
 const len=(i,j)=>Math.hypot(a[j][0]-a[i][0],a[j][1]-a[i][1]);
 for(let i=6;i<a.length-3;i++)u[i]=u[i-1]+len(i-1,i);
 const k=(7920-7450)/(u.at(-1)-7450);
 for(let i=6;i<u.length;i++)u[i]=7450+(u[i]-7450)*k;
 u.push(7940,7954,7956);
 const v=a.map((p,i)=>!i||i===a.length-1?null:p.map((_,j)=>(a[i+1][j]-a[i-1][j])/(u[i+1]-u[i-1])));
 const get=s=>{
  let i=1;
  while(i<u.length-3&&u[i+1]<s)i++;
  const m=u[i+1]-u[i],t=(s-u[i])/m,t2=t*t,h=t2*(3-2*t);
  const coord=j=>mix(a[i][j],a[i+1][j],h)+m*t*(1-t)*((1-t)*v[i][j]-t*v[i+1][j]);
  const dx=j=>6*t*(1-t)*(a[i+1][j]-a[i][j])/m+(1-t)*(1-3*t)*v[i][j]+t*(3*t-2)*v[i+1][j];
  const x=coord(0),z=coord(1),fx=dx(0),fz=dx(1),scale=Math.hypot(fx,fz);
  const third=smooth(x,-14212,-14190)*(1-smooth(x,-14082,-14064));
  return {x,z,fx:fx/scale,fz:fz/scale,rx:-fz/scale,rz:fx/scale,scale,third}
 };
 paths.set(r,get);return get
}
// Elevation follows the northern arc, whose nearest point on the south
// carriageway switches by 316 m at the crest. Fit a gentle vertical curve
// between the existing asphalt tangents. Heights are game estimates in m.
const levels=[[7450,14.55,-.017],[7510,13.38,-.015],[7556,13.07,0],
 [7598,13.33,0],[7630,13.03,-.022],[7662,11.98,-.042],
 [7736,8.85,-.042],[7782,6.99,-.030],[7810,6.32,-.010],[7840,6.00,-.010]];
function crest(s){
 let j=0;while(j<levels.length-2&&s>levels[j+1][0])j++;
 const [a,y,d]=levels[j],[b,z,e]=levels[j+1],m=b-a,t=(s-a)/m;
 return mix(y,z,t*t*(3-2*t))+m*t*(1-t)*((1-t)*d-t*e)
}
const northern=new WeakMap();
export function ringGround(r,x,z,base){
 if(x< -14338||x> -14003||z< -11604||z> -11460)return base;
 let rows=northern.get(r);
 if(!rows){
  rows=[];const get=path(r);
  for(let s=7448;s<=7840;s+=2){const p=get(s);rows.push({s,x:p.x,z:p.z})}
  northern.set(r,rows)
 }
 // x increases monotonically here. Project only nearby two-metre segments.
 let lo=0,hi=rows.length-1;
 while(lo<hi){const j=(lo+hi)>>1;if(rows[j].x<x-32)lo=j+1;else hi=j}
 let best=30*30,s;
 for(let j=Math.max(0,lo-1);j<rows.length-1&&rows[j].x<x+32;j++){
  const a=rows[j],b=rows[j+1],u=b.x-a.x,v=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*u+(z-a.z)*v)/(u*u+v*v)));
  const d=(x-a.x-u*t)**2+(z-a.z-v*t)**2;
  if(d<best){best=d;s=a.s+t*2}
 }
 if(s==null||s<=7450||s>=7836)return base;
 const weight=smooth(s,7450,7504)*(1-smooth(s,7784,7836))*(1-smooth(Math.sqrt(best),8,30));
 return mix(base,crest(s)-.132,weight)
}
export function returnLane(s,inner){
 const w=width(s),e=w.c-w.split-w.back*.5;
 // Keep both traffic lanes separate for car-following even where the
 // opposing section of the *outgoing* ribbon narrows to zero.
 const span=smooth(s,7410,7490)*(1-smooth(s,7900,7954));
 return mix(e,-40,span)+(inner?-1:1)*1.78
}
export function returnPose(r,s,inner){
 const a=path(r)(s),k=(inner?-1:1)*1.78;
 const x=a.x+k*a.rx,z=a.z+k*a.rz,p=r.past(x,z);
 // Sample the rendered street, especially across the Voronoi seam where
 // the nearest outgoing station changes abruptly on the north side.
 const level=r.contacts&&r.surface(x,z,p.y,null);
 const y=level&&!level.offroad?level.height:r.contacts?.world?.paving(x,z)??p.y;
 return {x,z,y,d:returnLane(s,inner),h:Math.atan2(-a.fx,a.fz),scale:a.scale}
}
// Connect the short gaps between the baked street triangles and the
// shared road. All of these faces feed TerrainContact in the same sector.
export function ringPaint(world,b,index){
 const r=world.route,get=path(r),winter=world.winter;
 if(index===30||index===31)ringExits(world,b,index);
 const p=(s,d,h)=>{
  const a=get(s),x=a.x+a.rx*d,z=a.z+a.rz*d;
  // Lower the joining strip to the main mesh before lanes overlap.
  const near=r.past(x,z),off=width(near.s).l-near.d;
  const join=h===.008?1-smooth(off,.72,3.9):0;
  return [x,world.paving(x,z)+h-.009*join,z]
 };
 for(let s=Math.max(index*250,7426);s<Math.min(index*250+250,7954);s+=2){
  const a=get(s),e=get(s+2);
  const strip=(batch,l,m,q,t,h,color)=>batch.quad(p(s,l,h),p(s,m,h),p(s+2,t,h),p(s+2,q,h),color,[l/6.4,s/6.4,m/6.4,(s+2)/6.4],[0,1,0]);
  const half=u=>3.58+1.49*u.third;
  // Include the narrow unsurfaced break between mapped pieces at 7526 m.
  if(s<7536||s>=7836)strip(b.road,-3.58,3.58,-3.58,3.58,.008,winter?0xfefefe:0xd0d1d8);
  // Keep the dash out of the two crossing ribbons, including its far end.
  if(s%10<4&&Math.abs(a.x+14045.54)>3.2&&Math.abs(a.x+14134.52)>3.2&&Math.abs(e.x+14134.52)>3.2){
   for(const k of (a.third>.42?[-1,1]:[0])){
    const d=k*half(a)/3,f=k*half(e)/3;
    strip(b.paint,d-.064,d+.064,f-.064,f+.064,.052,winter?0xaaa79b:0xe3e1da);
   }
  }
 }
}
