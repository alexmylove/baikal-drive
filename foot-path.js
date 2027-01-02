import {nearCastle,onCastleStairs,stairLength,stairPoint,stairPosition} from './port-access.js';
import {pierHeight} from './lake-fixtures.js';
import {clamp} from './route.js';
import {beachLevel,TOP,GATE,BOTTOM,WALL,OUT} from './lake-steps.js';

const sq=x=>x*x;
function box(x,z,c,yaw,w,l){
 const dx=x-c.x,dz=z-c.z,s=Math.sin(yaw),t=Math.cos(yaw);
 return Math.abs(dx*t+dz*s)<w*.5+.255&&Math.abs(dx*s-dz*t)<l*.5+.255
}
function inside(x,z,o){
 if(o.kind==='box')return box(x,z,o,o.h,o.wid,o.len);
 const X=x-o.x,Z=z-o.z,r=o.r+.23;
 if(o.kind==='circle')return X*X+Z*Z<r*r;
 const a=o.x2-o.x,b=o.z2-o.z,t=clamp((a*X+b*Z)/(a*a+b*b||1),0,1);
 return sq(X-a*t)+sq(Z-b*t)<r*r
}
export function ground(sim,x,z,p,linear=false,referenceY=sim.car.height){
 const r=sim.route,{d,s}=p;
 // In external walking view the shoe solver and camera use this path.
 // Use the same deck as footPoint. The road and vehicle stay independent.
 if(s>=71301&&s<=71356&&d>p.bank-.31){
  const deck=pierHeight(r,x,z,p,referenceY);
  if(deck!==null)return deck
 }
 // The quay convenience floor must not hide the visible wheel platform.
 // Only the exact sector-owned pedestrian step/deck footprints take over.
 if(s>=72070&&s<=72108){
  const floor=r.contacts?.ferrisGround?.(x,z);
  if(floor!=null)return floor
 }
 const level=beachLevel(r,s,d,linear);
 if(level!=null)return level;
 if(s>71812&&s<72117.1&&d>7&&d<p.bank+.4)return 3.315;
 if(s>72050&&s<72117.1&&d>=-10&&d<=7)return 3.315;
 let floor=r.surface(x,z,referenceY,s).height;
 // Only the two existing right curb cap quads at the m3140 zebra.
 // Their real Float32 top spans a small unregistered gap in the foot
 // floor; the unchanged vehicle surface and collision objects stay separate.
 if(s>3137.5&&s<3142.5&&d>6.65&&d<7.15){
  for(const a of r.contacts?.sectors?.get(12)?.crossing3140Foot??[]){
   for(const [b,c] of [[3,6],[6,9]]){
    const dx=x-a[0],dz=z-a[2],ux=a[b]-a[0],uz=a[b+2]-a[2],vx=a[c]-a[0],vz=a[c+2]-a[2];
    const det=ux*vz-uz*vx;
    if(Math.abs(det)<.0006)continue;
    const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
    if(u>=0&&v>=0&&u+v<=1)floor=Math.max(floor,a[1]+u*(a[b+1]-a[1])+v*(a[c+1]-a[1]))
   }
  }
 }
 // Broad phase only. The existing sidewalk triangles define the edge.
 if(s>66581.8&&s<66586.3&&d< -3.9&&d> -6.2)
  return r.contacts?.landingGround?.(x,z,floor)??floor;
 return floor
}
export function footClear(sim,x,z,h,traffic=true,height=1.79){
 const c=sim.car,r=sim.route,pad=traffic?0:.22;
 if(box(x,z,c,c.heading,1.81+pad,4.7+pad)&&Math.abs(c.height-h)<2.7)return false;
 if(traffic)for(const v of sim.traffic.renderCars){
  if(v.active&&Math.abs(v.y-h)<2&&box(x,z,v,v.h,v.wid,v.len))return false
 }
 // A few of the horizontal rendered wheel rails are above the old
 // landmark section cut. Match that existing rail for feet only.
 if(r.contacts?.ferrisRail?.(x,z,h,height))return false;
 let hit=false;
 r.obstacles?.(x,z,.39,o=>{
  if(hit||o.maxY<h+.21||o.minY>h+height)return;
  // A foot can cross low kerbs and shallow roadside drains.
  if(inside(x,z,o))hit=true
 });
 return !hit
}
export function footPoint(sim,x,z,seed,y,traffic=true,guided=false){
 const c=sim.car,r=sim.route,pad=traffic?0:.22;
 if(box(x,z,c,c.heading,1.81+pad,4.7+pad))return null;
 const p=r.past(x,z,seed),{s,d,bank}=p;
 if(s<590&&d>bank-1.6)return null;
 let h=s>64450&&d>bank-.31?pierHeight(r,x,z,p,y):ground(sim,x,z,p,false,y);
 // The summer wheel beach deck has its own existing native tread. Manual
 // movement already follows that tread via footLakeStep. Let a guided path
 // use the same floor, only within the actual deck's contact footprint.
 if(h===null&&guided&&!r.winter&&s>=72144&&s<=72156&&y>=0){
  let deck=null;
  r.obstacles?.(x,z,.01,o=>{
   if(o.source!=='wheel-beach-deck'||o.kind!=='box')return;
   const dx=x-o.x,dz=z-o.z,c=Math.cos(o.h),si=Math.sin(o.h);
   if(Math.abs(dx*c+dz*si)<=o.wid*.5&&Math.abs(dx*si-dz*c)<=o.len*.5)deck=o.maxY
  });
  if(deck!==null){
   const support=r.surface(x,z,y,s);
   if(!support.offroad&&!support.waterDepth&&Math.abs(support.height-deck)<.001)h=support.height
  }
 }
 if(h===null||Math.abs(h-y)>.317||!footClear(sim,x,z,h,traffic))return null;
 return {x,z,h,s,d,bank,yaw:p.h}
}

// Local walk mesh search. Sample just the near field around an obstacle,
// preserving the actual Jetta pose, lamp posts and other parked cars.
export function via(sim,start,end){
 const step=.46,dx=end.x-start.x,dz=end.z-start.z;
 if(Math.hypot(dx,dz)>79)return null;
 const tx=Math.round(dx/step),tz=Math.round(dz/step),open=[],seen=new Map();
 const push=n=>{
  n.f=n.cost+1.027*Math.hypot(n.i-tx,n.j-tz);
  let u=open.length;
  while(u>0&&open[(u-1)>>1].f>n.f){open[u]=open[(u-1)>>1];u=(u-1)>>1}
  open[u]=n;seen.set(n.i*4096+n.j,n.cost)
 };
 const take=()=>{
  const n=open[0],q=open.pop();
  if(open.length){
   let i=0;
   while(i*2+1<open.length){
    let j=i*2+1;if(j+1<open.length&&open[j+1].f<open[j].f)j++;
    if(open[j].f>=q.f)break;
    open[i]=open[j];i=j
   }
   open[i]=q
  }
  return n
 };
 push({i:0,j:0,p:start,cost:0});
 for(let k=0;k<4600&&open.length;k++){
  const n=take();
  if(n.cost>seen.get(n.i*4096+n.j))continue;
  if(n.i===tx&&n.j===tz||Math.hypot(n.p.x-end.x,n.p.z-end.z)<.34){
   const path=[];let a=n,di,dj;
   while(a.prev){
    const u=a.i-a.prev.i,v=a.j-a.prev.j;
    if(u!==di||v!==dj)path.unshift(a.p);
    di=u;dj=v;a=a.prev
   }
   let at=start;
   for(let j=0;j<path.length-1;j++){
    // Discard the grid staircase only when the straight chord is clear.
    for(let i=path.length-1;i>j;i--){
     const target=path[i],n=Math.ceil(Math.hypot(target.x-at.x,target.z-at.z)/.134);
     let p=at;
     for(let k=1;k<=n&&p;k++)p=footPoint(sim,at.x+(target.x-at.x)*k/n,at.z+(target.z-at.z)*k/n,p.s,p.h,false,true);
     if(p){path.splice(j,i-j);break}
    }
    at=path[j]
   }
   return path
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v)continue;
   const i=n.i+u,j=n.j+v,cost=n.cost+(u&&v?1.414214:1);
   if(cost>=(seen.get(i*4096+j)??Infinity)-1e-5)continue;
   const x=start.x+i*step,z=start.z+j*step;
   const mid=footPoint(sim,(x+n.p.x)*.5,(z+n.p.z)*.5,n.p.s,n.p.h,false,true);
   if(!mid)continue;
   const p=footPoint(sim,x,z,mid.s,mid.h,false,true);
   if(p)push({p,i,j,prev:n,cost})
  }
 }
 return null
}
// The existing straight stair has a flat lead-in behind its cheek. Approach
// it from the real upper axis rather than cutting across the side rail.
// Validate the full chord set, including the final exact waypoint; the
// ordinary 46 cm grid can otherwise miss a narrow edge between two nodes.
function castleApproach(sim,from,top){
 const r=sim.route;
 for(const m of [-4.2,-5.4,-6.8]){
  const entry=stairPoint(r,m),path=via(sim,from,entry);
  if(!path)continue;
  const nodes=[...path,entry,top];let p=from;
  for(const node of nodes){
   const a=p;if(!a)break;
   const n=Math.max(1,Math.ceil(Math.hypot(node.x-a.x,node.z-a.z)/.055));
   for(let j=1;j<=n&&p;j++)p=footPoint(sim,a.x+(node.x-a.x)*j/n,a.z+(node.z-a.z)*j/n,p.s,p.h,false)
  }
  if(p)return nodes
 }
 return null
}
export function pathTo(sim,from,door,home,finish=false){
 const r=sim.route,pt=(s,d)=>r.at(s,d),d=(WALL+OUT)*.5;
 // Route the actual exit door to the head of the staircase. A direct
 // grid search through the cliff can cut corners across the rails.
 if(finish||nearCastle(door,from)){
  const top=stairPoint(r,-1.34),base=stairPoint(r,stairLength+1.38);
  const here=stairPosition(from);
  const on=onCastleStairs(from),low=here.along>stairLength&&from.h<3.6;
  // The first guided descent ends beside the bench. P again continues
  // to the water. Sitting is always a separate deliberate action.
  const shore=stairPoint(r,finish&&!low?stairLength+4:55.25);
  // From the parked car, reach the original straight shore stair on
  // actual walkable terrain. No guide waypoints on retired elevated flights.
  if(!home){
   if(low){const path=via(sim,from,shore);return path&&[...path,shore]}
   if(on)return [base,shore];
   const path=castleApproach(sim,from,top);
   return path&&[...path,base,shore]
  }
  if(on||low){
   const path=castleApproach(sim,door,top),head=low?via(sim,from,base):[];
   if(head&&path)return [...head,...(low?[base]:[]),...path.slice().reverse(),door]
  }
 }
 const near=from.s>71606&&from.s<71693&&door.s>71583&&door.s<71698;
 const down=[pt(GATE,12.31),pt(GATE,d),pt(TOP-.26,d),pt(BOTTOM+.8,d),pt(BOTTOM+2.55,16.9)];
 const lower=from.d>WALL&&from.h<1.6,stair=near&&from.d>WALL&&from.d<OUT&&from.s>=TOP&&from.s<BOTTOM;
 if(home){
  if(near&&(stair||lower||from.s>=71632.5&&from.d>WALL&&from.s<TOP)){
   const tail=via(sim,{...down[0],h:down[0].y+.118},door);
   return tail&&[...!lower?[]:[pt(BOTTOM+1.32,d)],...stair||lower?[down[2]]:[],down[1],down[0],...tail,door]
  }
  const route=via(sim,from,door);return route&&[...route,door]
 }
 if(near){
  if(stair)return down.slice(3);
  if(lower)return [down.at(-1)];
  const path=via(sim,from,down[0]);return path&&[...path,...down]
 }
 if(from.s>71812&&from.s<72115){
  const u=clamp(from.s,71820,72110);
  return via(sim,from,pt(u,r.at(u).bank-1.53))
 }
 return null
}
