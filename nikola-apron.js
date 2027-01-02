import {raise,normal} from './mesh.js';
import {parkingRows} from './vehicle-park.js';
import {quayCar} from './quay-parked.js';

// RV011L2, looking back west. Approximate, unnamed scene. Keep the existing
// falling ground and shoulder profile. No changes to the route or its width.
const mouth=d=>64592+(d-5.3)*.31;
const half=d=>2.3+Math.max(0,9-d)*.53+Math.max(0,d-24)*.46;
export function apronClearing(r,x,z){
 const {s,d}=r.past(x,z,64597);
 return d>5&&d<30&&Math.abs(s-mouth(d))<half(d)+2.4||
  d>25&&d<64&&s>64585&&s<64620||
  d>7&&d<=25&&s>64585&&s<64615
}


// Height on this lot's *rendered* gravel triangles, not the coarser terrain
// underneath. Only queried when loading this sector (four tyre points/car).
function gravelY(batch,first,end,x,z){
 const p=batch.pos,ix=batch.idx;
 for(let k=first;k<end;k+=3){
  const a=ix[k]*3,b=ix[k+1]*3,c=ix[k+2]*3,dx=x-p[a],dz=z-p[a+2];
  const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2],det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-8)continue;
  const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1])
 }
}
// Sparse representative occupancy at the far gravel margin, not a census of
// the panorama. Existing shared traffic meshes; the entrance and aisle stay open.
function apronCars(world,group,b,first,end){
 parkingRows(group,world.route,[],world.winter,b,world,[],[],(r,cars)=>{
  cars.quayRoofs=[];
  cars.parkingRow="nikola-turnout";
  for(const [s,d,turn,style,tint] of [[64593.1,48.9,.05,1,0xc0c6c8],[64596.8,49.05,-.065,2,0x536e87],[64600.6,48.8,.11,1,0xb08c64]]){
   const o=r.at(s,d),front=r.at(s,d-1),yaw=Math.atan2(front.x-o.x,o.z-front.z)+turn;
   const fx=Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
   const at=(s,d)=>gravelY(b.gravel,first,end,o.x+s*fx+d*rx,o.z+s*fz+d*rz);
   const L=1.30,W=.75,fl=at(L,-W),fr=at(L,W),bl=at(-L,-W),br=at(-L,W);
   if([fl,fr,bl,br].some(v=>v===undefined))continue;
   quayCar(cars,[o.x,(fl+fr+bl+br)*.25,o.z],yaw,(fl+fr-bl-br)/(4*L),(fr+br-fl-bl)/(4*W),style,tint)
  }
 })
}

export function nikolaApron(world,b,contacts,group){
 const r=world.route,winter=world.winter,G=b.gravel,M=b.metal;
 const ground=(s,d)=>{
  const {x,z}=r.at(s,d);
  return [x,world.ground(x,z),z]
 };
 const deck=(s,d)=>{
  const a=ground(s,d),y=r.at(s).y;
  a[1]=d<10?Math.max(a[1]+.029,y-.071-(d-5.3)*.034):a[1]+.029;
  return a
 };
 const tone=winter?0xdee2e4:0xd9cbb9,edge=winter?0xd4d8da:0xc2b39e;
 function patch(a,c,e,f,tint=tone){
  const u=Math.hypot(c[0]-a[0],c[2]-a[2])/4,v=Math.hypot(f[0]-a[0],f[2]-a[2])/4;
  G.quad(a,c,e,f,tint,[0,0,u,v])
 }
 // Shared vertices across the splayed throat and apron. The gravel batch
 // supplies both the visible triangles and native loose-surface contacts.
 // Narrow exposed edges meet the existing earth. Vertical faces are
 // decorative only, and the original terrain remains continuous underneath.
 const lip=(a,c)=>b.solid.quad(a,c,raise(c,-.15),raise(a,-.15),winter?0xcbd0d1:0x9a8b76);
 function margins(a,c){
  lip(a[0],c[0]);lip(a.at(-1),c.at(-1))
 }
 const sides=[-1,-.28,.28,1];
 let prev;
 for(const d of [5.3,6.6,8.7,11,14,16,18,21,24,26,28]){
  const row=sides.map(t=>deck(mouth(d)+half(d)*t,d));
  if(prev)margins(prev,row);
  if(prev)for(let k=0;k<3;k++)patch(prev[k],row[k],row[k+1],prev[k+1],k===1?edge:tone);
  prev=row
 }
 const lotStart=G.idx.length;
 const stations=[64588,64591,64594,...sides.map(t=>mouth(28)+half(28)*t),64606,64609,64613,64617];
 prev=null;
 for(const d of [28,30,33,36,39,42,45,48,50,52]){
  const bevel=Math.max(0,30-d,d-50);
  const row=stations.map((s,k)=>deck(s+(k===0?bevel:k===stations.length-1?-bevel:0),d));
  if(prev)margins(prev,row);
  for(let k=0;k<row.length-1;k++)if(d===52||d===28&&(k<3||k>=6))lip(row[k],row[k+1]);
  if(prev)for(let k=0;k<row.length-1;k++)patch(prev[k],row[k],row[k+1],prev[k+1],k===0||k===row.length-2?edge:tone);
  prev=row
 }
 apronCars(world,group,b,lotStart,G.idx.length);
 // A dark panel run with a short return behind the gravel. One edge per
 // panel, including post thickness. No barrier across the drive.
 const post=0x34383a,face=0x474947;
 let last;
 for(const [s,d] of [[64587,47],[64587,50.4],...Array.from({length:12},(_,i)=>[64587+2.8*i,54])]){
  const a=ground(s,d);
  M.rod(raise(a,-.13),raise(a,1.77),.068,post,4);
  if(last){
   const u=raise(last,.045),v=raise(a,.045),c=raise(last,1.62),e=raise(a,1.62);
   M.quad(u,v,e,c,face,undefined,undefined,.62);
   M.quad(c,e,raise(e,.066),raise(c,.066),post);
   contacts.edge(last,a,.075,1.7,'nikola-fence')
  }
  last=a
 }
 // Only a canopy silhouette behind the fence, no assumed venue or graphics.
 const top=raise(ground(64595,59),4.3),rim=[];
 for(const [s,d] of [[64592.4,56.6],[64592.4,61.4],[64597.6,61.4],[64597.6,56.6]]){
  const base=ground(s,d),a=[base[0],top[1]-1.37,base[2]];
  rim.push(a);M.rod(raise(base,-.14),a,.074,0x743f25,5)
 }
 for(let i=0;i<4;i++){
  const a=rim[i],c=rim[(i+1)%4],color=i%2?0xd8591c:0xed802d;
  b.solid.tri(a,c,top,winter?0xe5e8ea:color,undefined,normal(a,c,top));
  b.solid.quad(raise(c,-.35),raise(a,-.35),a,c,color)
 }
}
