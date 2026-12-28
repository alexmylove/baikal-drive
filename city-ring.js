// OSM © OpenStreetMap contributors (ODbL), local metre projection.
// The two arms northeast of the stele continue past the strip sampled
// by otherRoad. Do not scatter background trees on either carriageway.
import {sideLine,streetFrame,directionArrow} from './city-markings.js';
import {at} from './mesh.js';
import {desktopTier} from './desktop-quality.js';

const incoming=[[-14098.87,-11607.14],[-14109,-11595.27],[-14115.96,-11587.67],[-14121.13,-11582.97],[-14125.42,-11579.2],[-14128.47,-11576.43],[-14132.2,-11573.64],[-14134.65,-11571.87],[-14137.55,-11570.2],[-14140.63,-11568.73],[-14143.68,-11567.24],[-14147.27,-11565.98],[-14149.87,-11565.21],[-14152.39,-11564.52],[-14157.71,-11563.66]];
const outgoing=[[-14092.71,-11535.69],[-14096.7,-11540.72],[-14098.52,-11543.62],[-14100.44,-11547.08],[-14101.71,-11549.5],[-14102.67,-11551.44],[-14103.71,-11553.76],[-14104.64,-11556.97],[-14105.11,-11559.38],[-14105.21,-11561.46],[-14105.27,-11563.32],[-14105.01,-11567.13],[-14104.15,-11574.06],[-14102.55,-11579.87],[-14100.97,-11583.71],[-14098.86,-11587.91],[-14094.22,-11594.41],[-14087.95,-11603.37]];
export function ringRoadTree(x,z){
 for(const path of [incoming,outgoing])for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dz=v-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  if((x-a-dx*t)**2+(z-b-dz*t)**2<4.2**2)return true
 }
 return false
}

// 2600735573, 3792457275, 3100337808, 937822010. Crossings 7624
// and 7838 on the itinerary are already drawn by the base road code.
const nodes=[
 [[-14256.76,-11451.44],[-14254.73,-11468.91],[-14256.91,-11448.41]],
 [[-14206.44,-11415.23],[-14210.76,-11414.74],[-14203.3,-11415.52]],
 [[-14105.27,-11563.32],[-14105.21,-11561.46],[-14105.01,-11567.13]],
 [[-14045.54,-11500.56],[-14035.16,-11499.72],[-14052.09,-11501.36]]
];
export function ringExits(world,b,index){
 const paint=b.paint,white=world.winter?0xb7b09d:0xe6e1d4;
 if(index!==30)return;
 for(const i of [0,1,2,3]){
  const [centre,prev,next]=nodes[i];
  const point=streetFrame(world,centre,prev,next,.045);
  for(let j=-3;j<=3;j++){
   const k=j*.941;
   paint.quad(point(-1.63,k-.238),point(-1.63,k+.238),point(1.63,k+.238),point(1.63,k-.238),white,undefined,[0,1,0])
  }
 }
 const first=paint.pos.length;
 sideLine(world,paint,incoming,0,66.8,white,true,6,.046);
 sideLine(world,paint,outgoing,0,25.4,white,true,7,.046);
 sideLine(world,paint,outgoing,0,73.4,white,true,34,.046);
 for(const [path,i] of [[incoming,3],[outgoing,14]]){
  const pt=streetFrame(world,path[i],path[i-1],path[i+1],.049);
  for(const d of [-1.67,1.67])directionArrow(paint,(s,w)=>pt(s,d+w),white)
 }
 matchArmHeight(b.road,paint.pos,first)
}

// The DEM between the two north approaches is steeper than their
// triangulated street. Project these few decals onto that same mesh
// once, during construction of sector 30. No per-frame raycasts.
function matchArmHeight(road,v,first){
 const {idx,pos}=road;
 for(let j=0;j<idx.length;j+=3){
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
  const x=pos[a],z=pos[a+2],x1=pos[b],z1=pos[b+2],x2=pos[c],z2=pos[c+2];
  if(Math.max(x,x1,x2)<-14162||Math.min(x,x1,x2)>-14083||
     Math.max(z,z1,z2)<-11610||Math.min(z,z1,z2)>-11528)continue;
  const dx=x1-x,dz=z1-z,ex=x2-x,ez=z2-z,det=dx*ez-ex*dz;
  if(Math.abs(det)<.00001)continue;
  for(let n=first;n<v.length;n+=3){
   const u=v[n]-x,w=v[n+2]-z,t=(u*ez-w*ex)/det,f=(w*dx-u*dz)/det;
   if(t<0||f<0||t+f>1)continue;
   v[n+1]=pos[a+1]*(1-t-f)+pos[b+1]*t+pos[c+1]*f+.052
  }
 }
}

// 354728686. The exposed ground-floor strip beneath the sign boards
// is a dark arcade with inset shop fronts, not a second stucco wall.
export function retailWindows(world,b,p){
 const rect=(x,y,z,w,h,col)=>{
  const v=(u,t)=>at(p,x+w*u,y+h*t,z);
  b.solid.quad(v(-.5,0),v(.5,0),v(.5,1),v(-.5,1),col)
 };
 for(const [l,h,n] of [[-29.4,-23.92,2],[-19.32,-.78,8],[3.86,17.92,6],[22.56,29.4,3]]){
  const x=(l+h)*.5,w=h-l;
  rect(x,.516,-.133,w,2.896,0x353b38);
  rect(x,2.949,-.175,w,.352,0x212925);
  for(let j=0;j<n;j++){
   const u=l+w*(j+.5)/n;
   rect(u,.621,-.153,w/n-.111,2.285,[0x303f40,0x495658,0x3e494c,0x536163][j%4]);
   if(world.mobile||desktopTier>0)continue;
   rect(u,2.42,-.166,w/n-.075,.068,0x788282);
   rect(u,.617,-.171,.051,2.306,0x515956);
   if(j%3===0)rect(u,1.204,-.16,.684,.977,j%2?0x9a8b68:0x687d75)
  }
 }
}

// Local paint on the outer ends of the pump islands only. Leave the
// drive-through lane, turn radii and access to the shop obstruction-free.
export function islandPaint(b){
 for(const x of [-9,9])for(const d of [58,68])for(const k of [-1,1]){
  const u=x+2.568*k;
  b.marking(u,d-1.228,u+k*1.418,d,.103,0xe6b949);
  b.marking(u+k*1.418,d,u,d+1.228,.103,0xe6b949);
  b.marking(u+k*.616,d-.63,u+k*.616,d+.63,.096,0xe6b949)
 }
}
