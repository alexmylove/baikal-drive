// Partizanskaya 1. OSM 326525344 and 302910882-4 bound the usable shelf.
// The verge follows the existing cliff. Its fence, wear and individual
// stall spacing are illustrative, not surveyed cadastral dimensions.
import {birch} from './verge.js';
import {rng} from './route.js';
import {axis,at,roadSign,boardTexture} from './mesh.js';
import {centre,halfWidth,portLevel} from './port-road.js';

// OSM 878611761, ground link behind Partizanskaya 1. Shared nodes
// 8173595852 on the service fork and 957146316 at the street junction.
// Show the worn surface only. Its width is estimated from the adjoining
// forest fork, with the closest mapped building 2.2 m off the axis.
function groundLink(world,G){
 const x=23038.78,z=34304.77,dx=23100.39-x,dz=34277.8-z;
 const length=Math.hypot(dx,dz),n=Math.ceil(length/2);
 const cuts=[-1.91,-.97,-.61,.61,.97,1.91];
 const coat=world.winter?[0xd8dfe3,0xbfcad1,0xd2d9dd]:[0x948471,0xb49d84,0x9e9079];
 let last;
 for(let i=0;i<=n;i++){
  const t=i/n;
  const row=cuts.map(k=>{
   const X=x+t*dx-k*dz/length,Z=z+t*dz+k*dx/length;
   // This shelf is flat. Keep the two ends below the intersecting
   // surfaces (+.052 and +.047) to avoid coplanar triangles.
   return [X,world.contactGround(X,Z,world.route.past(X,Z))+.027,Z]
  });
  if(last)for(let j=0;j<cuts.length-1;j++){
   const uv=[cuts[j]/4,(i-1)*length/n/4,cuts[j+1]/4,t*length/4];
   G.quad(last[j],last[j+1],row[j+1],row[j],coat[Math.min(j,4-j)],uv,[0,1,0])
  }
  last=row
 }
}

export function overlook(world,b){
 const snow=world.winter,G=b.gravel,M=b.metal,S=b.solid;
 const y=world.contactGround(23070,34325,world.route.past(23070,34325))+.087;
 // Single shallow crossfall toward the cliff. Both fans, the rail
 // feet and the wear marks use this plane (local engineering estimate).
 const pos=(x,z,h=0)=>[23000+x,y+.099+.0023*(34-z)-.00031*(x-60)+h,34300+z];
 const asphalt=snow?0xe4e9ec:0xe1dfdb,A=b.road;
 // Two adjoining fans avoid both the hotel foundation and the stairs.
 // Per-vertex world UVs keep the grain continuous around all the corners.
 const west=[[65.4,21.6],[42.8,25.9],[40.2,33.7],[39.8,42.9],[51.3,43.5],[65,44.4],[71.95,43.63],[76.46,38.74]];
 const east=[west[0],west.at(-1),[80.9,32.6],[84.16,24.06],[87.45,15.28],[87.46,5.4],[68,2.2]];
 const fan=(p,x,z)=>{
  const add=(a,h,t)=>A.vertex(pos(...a,h),[0,1,0],asphalt,a[0]/6.4,a[1]/6.4,t);
  const base=A.pos.length/3;
  add([x,z],0,1.017);
  for(let i=0;i<p.length;i++){
   const a=p[i],c=p[(i+1)%p.length];
   const join=(a===west[0]&&c===west.at(-1))||(c===west[0]&&a===west.at(-1));
   const n=join?1:Math.ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/2.75);
   for(let j=0;j<n;j++){
    const u=a[0]+(c[0]-a[0])*j/n,v=a[1]+(c[1]-a[1])*j/n;
    add([u,v],0,.91+.06*Math.sin(u*2.6+v));
   }
  }
  const end=A.pos.length/3;
  for(let i=base+1;i<end;i++)A.idx.push(base,i,i+1<end?i+1:base+1);
 };
 fan(west,60,32.4);fan(east,74.9,19.2);
 groundLink(world,G);
 // Low weathered rectangular steel railing visible in the July 2024 viewpoint photo. Leave a gate over
 // the path from the hotel, and the head of the concrete stairs open.
 const rail=(a,c)=>{
  const l=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.ceil(l/2.4),width=l/n;
  const q=axis(...pos(...a),Math.atan2(c[1]-a[1],c[0]-a[0]));
  const end=at(q,l);
  M.contact?.edge(at(q),end,.063,.87,'overlook-rail');
  for(let i=0;i<=n;i++){
   const d=width*i;
   M.box(q,d,-.28,0,.112,1.13,.104,0x473e38);
   M.box(q,d,.848,0,.102,.017,.106,snow?0xe7eced:0x65544a);
   if(i===n)break;
   const u=d+width/2;
   M.box(q,u,.784,0,width-.069,.097,.066,i%2?0x4d423a:0x59483c);
   
   if(snow)S.box(q,u,.855,0,width-.069,.016,.051,0xe3e7e9)
  }
 };
 for(const [a,c] of [
  [[51.3,43.5],[65,44.4]],[[65,44.4],[71.95,43.63]],[[71.95,43.63],[73.34,42.12]],
  [[76.46,38.74],[79.74,33.91]],[[81.81,30.56],[84.16,24.06]],
  [[91.49,15.53],[96.69,15.08]]
 ])rail(a,c);
 // Fine branching seams in the weathered asphalt. Ride and tyre
 // support come only from the two continuous fans below.
 if(!snow){
  for(const [x,z,h] of [[48,32.8,.85],[58,36.4,-.23],[72,16.9,.51],[76,26.5,-.4]]){
   const q=axis(x,0,z,h);
   const p=(j,d)=>{const [X,,Z]=at(q,j*.5,0,d+.17*Math.sin(j*3.6)+.25*Math.sin(j*1.3));return pos(X,Z,.008)};
   for(let j=0;j<10;j++)b.paint.quad(p(j,0),p(j+1,0),p(j+1,.024),p(j,.024),0x474646,undefined,[0,1,0])
  }
 }
 // Ragged gravel fringe. Keep both paths open.
 const rand=rng(326525344);
 for(const [a,c] of [[west[1],west[2]],[west[3],west[4]],[west[4],west[5]],[west[5],west[6]],[east[3],east[4]]]){
  const L=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.ceil(L/.85);
  let row;
  for(let i=0;i<=n;i++){
   const x=a[0]+(c[0]-a[0])*i/n,z=a[1]+(c[1]-a[1])*i/n;
   const pt=d=>pos(x+(c[1]-a[1])*d/L,z-(c[0]-a[0])*d/L,d<0?.009:-.19);
   const p=[pt(-.13-.31*rand()),pt(.43+.28*rand())];
   if(row)G.quad(row[0],row[1],p[1],p[0],snow?0xd5dfe6:0x9b9385,[0,i/3,.35,(i+1)/3],[0,1,0]);
   row=p
  }
 }
 for(const [x,z,h,k] of [[46,28.6,9.3,3],[58.6,26.3,11.1,3],[67.6,24.8,8.4,2],
  [52.7,42.64,8.4,3],[69.8,42.14,11.4,3],[71.1,6.1,8.6,3]]){
  const origin=pos(x,z);
  birch(b,origin,h,k,rand,true,snow);
  for(let j=0;j<12;j++){
   const p=(a,r)=>pos(x+Math.sin(a*Math.PI/6)*r,z+Math.cos(a*Math.PI/6)*r,.015);
   S.tri(p(0,0),p(j,.71+.09*Math.sin(j*7)),p(j+1,.71+.09*Math.sin((j+1)*7)),snow?0xd3dadf:j%3?0x665648:0x716253)
  }
 }
}

// Streets in lake.json, from the old parking area to the wheel. Tie
// the masked street-file approaches back to the actual asphalt edge.
export function portApproaches(world,b,g){
 const r=world.route,M=b.metal,S=b.solid,snow=world.winter;
 const material=snow?0xdce4ea:0xadb0b3;
 for(const [s,x,z,half,label] of [
  [71744.09,22421.33,33886.86,2.91,'ул. Гудина'],
  [71827.29,22451.67,33964,2.18,''],
  [71857.43,22511.57,33947.24,2.76,'пер. Шторкмана']
 ]){
  const o=r.at(s,centre(s)),t=axis(o.x,0,o.z,Math.atan2(x-o.x,o.z-z));
  const a=halfWidth(s)-.16,n=13,step=(16.95+centre(s)-a)/n;
  const pair=i=>{
   const m=a+i*step,k=i/n;
   return [-1,1].map(u=>{
    const [x,,z]=at(t,u*(half+1.15*(1-k)**5),0,m);
    const p=r.past(x,z,s),level=world.contactGround(x,z,p)+.122;
    return [x,portLevel(s,o.y)+.015+(level-portLevel(s,o.y)-.015)*k,z]
   })
  };
  let row=pair(0);
  for(let i=1;i<=n;i++){
   const q=pair(i);
   b.road.quad(row[0],row[1],q[1],q[0],material,[0,(i-1)*step/5.5,1,i*step/5.5],[0,1,0]);row=q
  }
  if(!label)continue;
  const site=s<71800?71750.28:71863.7,p=r.at(site,centre(site)-5.49);
  p.y=portLevel(site,p.y);
  // Schematic street nameplate, facing approaching traffic.
  M.rod(at(p,0,-.21),at(p,0,2.67),.053,0x666f74,7);
  M.box(p,0,2.17,0,2.142,.473,.066,0x8c9599);
  roadSign(g,p,0,2.405,-.044,2.116,.457,boardTexture(512,112,(c,w,h)=>{
   c.fillStyle='#214b69';c.fillRect(0,0,w,h);c.strokeStyle='#e6ebe9';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
   c.fillStyle='#ffffff';c.textAlign='center';c.font='bold 55px Arial';c.fillText('←  '+label,w/2,75,470)
  }))
 }
 // OSM node 2906663805 sits on perimeter way 287000385, by the
 // mapped hospital plot. No kindergarten can be placed here from these
 // tags. Keep the entrance open. Set the posts back 3.8 m inside the lot:
 // the game's recovery shoulder is wider than this one-lane street.
 const gateX=22872.67,gateZ=34329.62,dx=65.41,dz=27.35,l=Math.hypot(dx,dz);
 const ax=dx/l,az=dz/l,ix=-az,iz=ax;
 const pair=(side,deep,along)=>{
  const x=gateX+ax*(side*2.15+along)+ix*(3.8+deep);
  const z=gateZ+az*(side*2.15+along)+iz*(3.8+deep);
  return [x,world.ground(x,z),z]
 };
 for(const side of [-1,1]){
  const a=pair(side,0,0),e=pair(side,2.1,side*.28);
  const post=axis(...a,Math.atan2(az,ax)), cap=snow?0xd4dae0:0x92968d;
  S.box(post,0,-.17,0,.135,1.66,.135,0x59645f);
  S.box(post,0,1.49,0,.167,.047,.167,cap);
  const A=(h,k=0)=>[a[0]+(e[0]-a[0])*k,a[1]+(e[1]-a[1])*k+h,a[2]+(e[2]-a[2])*k];
  for(const h of [.22,1.29])M.rod(A(h),A(h,1),.027,0x56635d,5);
  M.rod(A(.22),A(1.29,1),.026,0x69746d,5);
  for(let j=1;j<=6;j++)M.rod(A(.23,j/6),A(1.31,j/6),.022,0x637169,5);
  M.contact?.edge(A(.18),A(.18,1),.049,1.15,'yard-open-2906663805')
 }
 // OSM 14093518660. Convex roadside mirror with a fixed sky band.
 // No framebuffer reads and no extra reflection pass.
 const x=22791.95,z=34271.53,q=axis(x,world.ground(x,z),z,2.02);
 M.rod(at(q,0,-.37),at(q,0,2.87),.061,0x676d72,8);
 M.rod(at(q,0,2.63),at(q,0,2.63,-.134),.467,0xd55c2a,16);
 for(let i=0;i<16;i++){
  const rim=(k,r,h)=>at(q,r*Math.sin(k*Math.PI/8),2.63+r*Math.cos(k*Math.PI/8),h);
  const a=rim(i,.466,-.132),c=rim(i+1,.466,-.132),u=rim(i,.411,-.163),v=rim(i+1,.411,-.163);
  S.quad(a,c,v,u,i%2?0xe7e1d9:0xc94025);
  S.tri(u,v,at(q,0,2.63,-.239),i<=2||i>=13?0xaec6ce:i===3||i===12?0x6a766a:0x636a6b,undefined,[-q.fx,0,-q.fz]);
  S.tri(rim(i+1,.466,.001),rim(i,.466,.001),at(q,0,2.63,.044),0xb94727)
 }
 // Private access 879815084, gate 8184398480. The two leaves
 // stand at the mapped entrance, outside the through lane and mirror.
 const gate=axis(22796.44,world.ground(22796.44,34279.39),34279.39,-.39);
 const grey=0x60675f,green=0x48685c;
 S.contact?.box(...at(gate,0,-.12),gate.h,4.83,.139,1.61,'gate-8184398480');
 for(const d of [-1,1]){
  S.box(gate,d*2.35,-.307,0,.139,2.014,.149,grey);
  S.box(gate,d*2.35,1.71,0,.178,.073,.179,snow?0xdadfe3:0x85837e);
  for(const h of [.13,1.39])M.box(gate,d*1.14,h,0,2.266,.069,.081,grey);
  M.rod(at(gate,d*.023,.156),at(gate,d*2.29,1.416),.035,green,5);
  for(let i=0;i<12;i++)M.box(gate,d*(i+.45)*.19,.14,0,.034,1.291,.038,green)
 }
 // Node 8184398481 is shared with Gorkogo (59933172). The mapped
 // centreline meets the road obliquely, not at right angles to the gate.
 // Clip to each real shoulder chord. Reuse the gate width at the mouth
 // as an estimate and keep the surface entirely on the private side.
 const driveX=gate.x-22793.2,driveZ=gate.z-34267.04,half=2.41;
 const cross=p=>(p[0]-gate.x)*driveZ-(p[2]-gate.z)*driveX;
 return (a,c)=>{
  const length=Math.hypot(c[0]-a[0],c[2]-a[2]);
  const delta=cross(c)-cross(a);
  if(delta<=0)return;
  const start=cross(a)*length/delta,end=start+length;
  const left=Math.max(-half,start),right=Math.min(half,end);
  if(left>=right)return;
  const edge=u=>a.map((v,i)=>v+(c[i]-v)*((u-start)/length));
  b.gravel.quad(at(gate,left,.084),at(gate,right,.084),edge(right),edge(left),
   snow?0xe5e8ea:0xb0a590,[(left+half)/4.4,0,(right+half)/4.4,1.45],[0,1,0])
 }
}
