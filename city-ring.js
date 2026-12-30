// OSM © OpenStreetMap contributors (ODbL), local metre projection.
// The two arms northeast of the stele continue past the strip sampled
// by otherRoad. Do not scatter background trees on either carriageway.
import {sideLine,streetFrame,directionArrow,accessCrossing} from './city-markings.js';
import {at,axis} from './mesh.js';
import {width} from './route.js';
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
 approachSigns(world,b);
 // Sidewalks 1495798139 and 1495798132 cross the two adjoining
 // service drives at marked nodes 13686440042 and 13703152287.
 const serviceStart=paint.pos.length;
 accessCrossing(world,paint,[-14311.04,-11423.83],[-14312.96,-11412.56],[-14304.06,-11464.84],4);
 accessCrossing(world,paint,[-14321.11,-11415.11],[-14312.96,-11412.56],[-14322.5,-11415.55],4);
 matchArmHeight(b.road,paint.pos,serviceStart,-14325,-14307,-11428,-11411);
 // Northern arms have oblique crossing paths (375905665, 1199472209).
 // Keep paint strokes parallel to traffic. Move each stroke along its
 // own lane so both ends meet the mapped footway across the carriageway.
 function skew(centre,prev,next,from,to){
  const pt=streetFrame(world,centre,prev,next,.045);
  const x=next[0]-prev[0],z=next[1]-prev[1];
  const a=to[0]-from[0],b=to[1]-from[1],slope=(a*x+b*z)/(b*x-a*z);
  return (s,d)=>pt(s+d*slope,d)
 }
 for(const i of [0,1,3]){
  const [centre,prev,next]=nodes[i];
  const point=streetFrame(world,centre,prev,next,.045);
  for(let j=-3;j<=3;j++){
   const k=j*.941;
   paint.quad(point(-1.63,k-.238),point(-1.63,k+.238),point(1.63,k+.238),point(1.63,k-.238),white,undefined,[0,1,0])
  }
 }
 const first=paint.pos.length;
 // Mark both legs of the pedestrian route on the north side of the ring.
 // 3792455428 crosses two lanes, 3792449856 crosses three. Keep each
 // half of a stripe short enough to follow the crown of the road.
 for(const [centre,a,c,n,path] of [
  [incoming[5],incoming[4],incoming[6],7,[[-14132.87,-11578.32],[-14124.34,-11574.09]]],
  [...nodes[2],7,[[-14110.75,-11566.42],[-14094.69,-11557.48]]],
  [[-14134.52,-11559.01],[-14130.04,-11557.36],[-14140.45,-11560.92],10]
 ]){
  const point=path?skew(centre,a,c,...path):streetFrame(world,centre,a,c,.043);
  for(let j=0;j<n;j++){
   const d=(j-(n-1)/2)*.938;
   for(const z of [-1.61,0])
    paint.quad(point(z,d-.234),point(z,d+.234),point(z+1.61,d+.234),point(z+1.61,d-.234),white,undefined,[0,1,0])
  }
 }
 sideLine(world,paint,incoming,0,40.3,white,true,6,.046);
 sideLine(world,paint,incoming,0,66.8,white,true,45.1,.046);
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
function matchArmHeight(road,v,first,west=-14162,east=-14083,north=-11610,south=-11528){
 const {idx,pos}=road;
 for(let j=0;j<idx.length;j+=3){
  const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2];
  const x=pos[a],z=pos[a+2],x1=pos[b],z1=pos[b+2],x2=pos[c],z2=pos[c+2];
  if(Math.max(x,x1,x2)<west||Math.min(x,x1,x2)>east||
     Math.max(z,z1,z2)<north||Math.min(z,z1,z2)>south)continue;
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
 // 250/1. The tenant's exterior view shows a dark recessed glass strip
 // behind the bright green tower, not mirror-bright single-storey windows.
 // Draw inset panes, visible floor bands and a return under each canopy.
 // All details stay on the existing envelope and use the sector solid batch.
 for(const x of [-21.628,1.552,20.241]){
  const low=world.mobile||desktopTier>0;
  for(let j=0;j<4;j++)for(let k=0;k<3;k++){
   const X=x+(k-1)*1.48,y=3.96+j*2.10;
   rect(X,y,-.932,1.38,1.976,[0x263e37,0x263c33,0x34483f,0x21342f][(j+2*k)%4]);
   if(!low&&j===1){rect(X,y+.14,-.94,1.31,.74,k===0?0x46534b:0x4c5c55)}
   if(j===2&&k===1)rect(X,y+.51,-.953,.63,.039,0xb7b9a2)
  }
  for(const side of [-1,1]){
   const X=x+side*2.308;
   rect(X,3.951,-.958,.113,8.35,0x339037);
   if(!low)rect(X+side*.36,4.11,-.817,.021,6.81,0x497e39)
  }
  for(let j=1;j<4;j++)rect(x,3.926+j*2.1,-.949,4.63,.085,0x2d6839);
  // A small charcoal under-canopy band at the storefront, not a new sign.
  rect(x,3.506,-2.75,8.96,.144,0x252b28)
 }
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

// Baikalskaya towards the stele. The April 2026 approach photo shows
// three straight arrows, then a right turn. Use the existing four-lane
// cross-wire, before the merge (OSM 796676059 / 139069836). No road edits.
function approachSigns(world,b){
 const s=219*34,p=world.route.at(s),w=width(s),M=b.metal,S=b.solid;
 const blue=0x165ca9,white=0xf5f7f1,red=0xc82b29,back=0x888d90;
 // A shared solid batch, with flat markings kept clear of the reverse plate.
 function face(q,d,y){
  const pt=(x,v,z)=>at(q,d+x,y+v,z);
  const normal=[-q.fx,0,-q.fz];
  function poly(points,col,z,reverse=false){
   const a=points.map(([x,v])=>pt(x,v,z));
   for(let j=2;j<a.length;j++){
    const u=a[j-1],v=a[j];
    if(reverse)S.tri(a[0],v,u,col,undefined,[q.fx,0,q.fz]);
    else S.tri(a[0],u,v,col,undefined,normal)
   }
  }
  function plate(shape,col){poly(shape,back,-.056,true);poly(shape,col,-.069)}
  return {poly,plate}
 }
 if(w.n===4)for(let j=0;j<4;j++){
  const d=w.c+w.fw*(j+.5)/4,y=7.535;
  const {poly,plate}=face(p,d,y);
  const sq=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
  // Above the 7 m cross-wire, including the trolleybus hangers below it.
  for(const u of [-.235,.235])M.rod(at(p,d+u,6.99),at(p,d+u,y+.284,-.055),.019,back,4);
  plate(sq(.44),white);poly(sq(.408),blue,-.083);
  // White broken lane borders on the actual overhead blue signs.
  for(const side of [-1,1])for(let n=0;n<4;n++){
   const x=side*.339,t=-.327+.179*n;
   poly([[x-.014,t],[x+.014,t],[x+.014,t+.124],[x-.014,t+.124]],white,-.098)
  }
  if(j<3){
   poly([[-.063,-.291],[.063,-.291],[.063,.09],[-.063,.09]],white,-.098);
   poly([[-.185,.071],[.185,.071],[0,.31]],white,-.098)
  }else{
   poly([[-.235,-.291],[-.117,-.291],[-.117,.076],[-.235,.076]],white,-.098);
   poly([[-.235,.075],[.09,.075],[.09,.191],[-.235,.191]],white,-.098);
   poly([[.073,-.044],[.314,.13],[.073,.302]],white,-.098)
  }
 }
 // Turquoise collars below the lamp arms on the existing wire supports.
 // Short sleeves start above head height. No new ground-level columns.
 for(const d of [w.l-.85,w.r+.92]){
  const edge=(j,h,r)=>at(p,d+r*Math.cos(j*Math.PI/4),h,r*Math.sin(j*Math.PI/4));
  for(let j=0;j<8;j++){
   M.quad(edge(j,7.923,.138),edge(j+1,7.923,.138),edge(j+1,8.002,.138),edge(j,8.002,.138),0x235561);
   M.quad(edge(j,8.002,.138),edge(j+1,8.002,.138),edge(j+1,8.799,.074),edge(j,8.799,.074),0x167386)
  }
 }
 // The priority diamond shares the existing right-hand luminaire.
 const diamond=r=>[[0,-r],[r,0],[0,r],[-r,0]];
 const priority=face(p,w.r+.92,3.8);
 priority.plate(diamond(.502),white);priority.poly(diamond(.383),0xecac0d,-.112);
 // Before the west merge, on the outside of each edge of the approach.
 // Preserve both the entire through carriageway and the separate return arc.
 const entry=7506,q=world.route.at(entry),road=width(entry);
 for(const d of [road.c-1.42,road.r+1.24]){
  const [x,,z]=at(q,d),base=world.route.surface(x,z,q.y,entry).height-q.y;
  M.rod(at(q,d,base-.12),at(q,d,base+3.89),.047,back,7);
  const yieldSign=face(q,d,base+3.516);
  const triangle=r=>[[-r,.577*r],[0,-1.154*r],[r,.577*r]];
  yieldSign.plate(triangle(.522),red);yieldSign.poly(triangle(.39),white,-.087);
  const ring=face(q,d,base+2.436);
  const circle=r=>Array.from({length:20},(_,i)=>[Math.cos(i*Math.PI/10)*r,Math.sin(i*Math.PI/10)*r]);
  ring.plate(circle(.406),white);ring.poly(circle(.372),blue,-.084);
  const atAngle=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  for(let j=0;j<3;j++){
   const a=j*2*Math.PI/3;
   for(let i=0;i<4;i++){
    const u=a+.337*i,v=u+.341;
    ring.poly([atAngle(u,.179),atAngle(u,.247),atAngle(v,.247),atAngle(v,.179)],white,-.097)
   }
   ring.poly([atAngle(a+1.255,.122),atAngle(a+1.369,.309),atAngle(a+1.903,.218)],white,-.097)
  }
 }
}

// 776679515, Baikalskaya 251B. Postal counter 664075 (7246784667).
// The survey joins this low annex to the nine-storey block on edge 2.
// Retain its original roof fan and the house body registered by scenery.
export function ringPost(world,b,corners,top,apex,eave){
 const S=b.solid,M=b.metal,ice=world.winter,pale=0xd1d5d3,trim=0xb7bdbd;
 const metal=0x636e72,ink=0x243c5c,grey=0x848c8d;
 const [a,v]=corners,W=Math.hypot(v[0]-a[0],v[2]-a[2]);
 const p=axis((a[0]+v[0])/2,a[1]-.36,(a[2]+v[2])/2,Math.atan2(v[2]-a[2],v[0]-a[0]));
 const H=top[0][1]-p.y;
 const pt=(u,h,d)=>at(p,u,h,d);
 const face=(x,y,z,w,h,tone)=>{
  const u=x-w/2,r=u+w;
  S.quad(pt(u,y,z),pt(r,y,z),pt(r,y+h,z),pt(u,y+h,z),tone)
 };
 for(let j=0;j<4;j++){
  const k=(j+1)%4,t=corners[j],u=corners[k];
  const atY=([x,y,z],d)=>[x,y+d,z];
  const wall=(lo,hi,c)=>S.quad(atY(t,lo),atY(u,lo),atY(u,hi),atY(t,hi),c);
  wall(-6,.216,grey);
  if(j!==2){
   wall(.216,3.622,trim);
   wall(3.622,3.738,metal);
   wall(3.738,H-.36,pale);
  }else wall(.216,H-.36,pale);
  S.tri(top[j],top[k],apex,eave,undefined,[.2,.96,.2])
 }
 // Vertical sheet-metal fascia, horizontal shop shutters and a glazed
 // first-floor vestibule. Only the street face carries narrow seams.
 const hi=!world.mobile&&desktopTier===0;
 if(hi){
  for(let i=1;i<43;i++)face(W*(i/43-.5),4.135,-.014,.021,H-4.165,trim);
  for(let j=0;j<18;j++)face(0,.72+j*.177,-.017,W,.024,0x9ca4a4)
 }
 face(0,3.966,-.049,W,.124,0x727e81);
 face(0,H-.113,-.047,W,.111,ice?0xe4edf2:0x9ba4a4);
 for(const [x,w,open] of [[-10.162,8.638,false],[2.317,4.507,true]]){
  face(x,.59,-.044,w+.201,3.196,metal);
  face(x,.665,-.059,w,3.044,0x526471);
  face(x,.661,-.077,.091,3.102,pale);
  const start=open?2.147:.673;
  face(x,start,-.093,w,3.714-start,0xb1b4ae);
  if(hi)for(let y=start+.086;y<3.714;y+=.123)face(x,y,-.113,w,.014,grey);
  face(x,.476,-.113,w+.272,.136,pale)
 }
 const door=-2.016;
 S.box(p,door,-.24,-.514,3.22,3.952,1.066,pale);
 S.contact?.box(...pt(door,-.24,-.514),p.h,3.22,1.066,3.952,'post-vestibule');
 face(door,.019,-1.064,1.633,2.876,metal);
 face(door,.036,-1.081,1.479,2.754,0xc1cacf);
 for(const k of [-1,1]){
  face(door+k*.344,1.083,-1.096,.581,1.511,0x384c58);
  face(door+k*.129,.951,-1.122,.05,.439,metal);
  face(door+k*1.151,1.629,-1.078,.457,.623,k<0?0x4b7359:0x425675);
  for(let j=0;j<3;j++)face(door+k*1.151,1.736+.147*j,-1.094,.338,.032,pale);
  const x=door+k*1.558;
  M.rod(pt(x,-.146,-2.486),pt(x,4.357,-2.486),.048,metal,6);
  M.rod(pt(x,3.366,-.061),pt(x,4.329,-1.796),.031,metal,5)
 }
 S.box(p,door,4.316,-1.271,3.47,.168,2.694,ice?0xdbe4e9:0x646e74);
 face(door,4.299,-2.633,3.472,.153,ink);
 // Plain lettering in the existing solid batch. No copied insignia or
 // raster advertising, no new material or draw submission.
 const strokes={
  'П':[[0,0,0,1,1,1,1,0]],'О':[[.14,0,0,.14,0,.86,.14,1,.86,1,1,.86,1,.14,.86,0,.14,0]],
  'Ч':[[0,1,0,.58,.18,.47,1,.47],[1,1,1,0]],'Т':[[0,1,1,1],[.5,1,.5,0]],
  'А':[[0,0,.48,1,.55,1,1,0],[.19,.398,.81,.398]],'Р':[[0,0,0,1,.852,1,1,.881,1,.63,.84,.51,0,.51]],
  'С':[[1,.93,.85,1,.13,1,0,.839,0,.13,.125,0,.871,0,1,.114]],'И':[[0,1,0,0,1,1,1,0]]
 };
 let x=-9.32;
 for(const c of 'ПОЧТА РОССИИ'){
  for(const line of strokes[c]||[])for(let i=2;i<line.length;i+=2){
   const l=x+.62*line[i-2],r=x+.62*line[i],a=5.056+.884*line[i-1],z=5.056+.884*line[i+1];
   const f=.057/Math.hypot(r-l,z-a),dx=(z-a)*f,dy=(l-r)*f;
   S.quad(pt(l+dx,a+dy,-.09),pt(r+dx,z+dy,-.09),pt(r-dx,z-dy,-.09),pt(l-dx,a-dy,-.09),ink)
  }
  x+=c===' '?.421:.842
 }
 // The low sill and covered landing join mapped path 1495479663.
 for(let j=0;j<5;j++){
  const apron=(i,d)=>{
   const q=pt(door-5.1+2.04*i,0,-d);
   q[1]=d===.05?p.y+.041:world.ground(q[0],q[2])+.219;
   return q
  };
  b.sidewalk.quad(apron(j,.05),apron(j,3.816),apron(j+1,3.816),apron(j+1,.05),ice?0xe4e7ea:0xc1bdb5,[0,0,.623,1.146],[0,1,0])
 }
}
