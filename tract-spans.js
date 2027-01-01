// Original lightweight landmarks. Plan coordinates: © OpenStreetMap contributors,
// ODbL 1.0, regional extract 2026-12-25. Heights/finish are game estimates.
// Topology: two grade-separated road crossings, not signs or pedestrian bridges.
const spans=[
 {id:374084884,s:12111.04,width:12.5,edge:1.55,
  line:[[-9796.89,-11394.03],[-9801.54,-11387.15],[-9805.58,-11378.26],[-9808.7,-11364.67],[-9809,-11356.37],[-9809,-11346.79],[-9805.45,-11330.45],[-9789.32,-11270.86],[-9776.06,-11214.94],[-9770,-11187.55]],
  start:6,end:7,skin:0xafb3b0,depth:1.35},
 {id:533725464,s:15347.01,width:11.2,edge:1.15,
  line:[[-6739.88,-10234.02],[-6770.12,-10189.48],[-6783.94,-10169.12],[-6828.18,-10102.35],[-6841.13,-10081.57],[-6776.81,-10033.85]],
  start:2,end:3,skin:0xa7aca9,depth:1.5}
];
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
const plans=new WeakMap(),up=[0,1,0];
const limits=spans.map(o=>{
 const xx=o.line.map(a=>a[0]),zz=o.line.map(a=>a[1]);
 return [Math.min(...xx),Math.max(...xx),Math.min(...zz),Math.max(...zz)]
});
// Occupy only the actual road ribbon plus a small tree/fixture margin.
// Used when building sectors, never each rendering frame.
export function underSpanPlan(x,z,padding=0){
 for(let j=0;j<spans.length;j++){
  const o=spans[j],w=o.width*.5+padding,[minX,maxX,minZ,maxZ]=limits[j];
  if(x<minX-w||x>maxX+w||z<minZ-w||z>maxZ+w)continue;
  for(let i=1;i<o.line.length;i++){
   const [ax,az]=o.line[i-1],[bx,bz]=o.line[i],dx=bx-ax,dz=bz-az;
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
   if((x-ax-dx*t)**2+(z-az-dz*t)**2<=w*w)return true
  }
 }
 return false
}

export const mappedUpperSpans=spans.map(({id,s,width})=>({id,s,width}));
function layout(world,o){
 const r=world.route,pts=o.line.map(([x,z])=>({x,z})),atLength=[0];
 for(let i=1;i<pts.length;i++)atLength[i]=atLength[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);
 const L=atLength.at(-1),a=atLength[o.start],b=atLength[o.end];
 const surface=(x,z)=>world.paving(x,z);
 const left=surface(pts[0].x,pts[0].z),right=surface(pts.at(-1).x,pts.at(-1).z);
 // Clear both independent carriageway grades across the full width of the slab.
 let roadTop=-Infinity;
 for(let s=Math.floor(o.s-30);s<=o.s+30;s+=2)for(let dir of [-1,1]){
  const p=r.atLane(s,dir,0);roadTop=Math.max(roadTop,p.y)
 }
 const deck=roadTop+5.53+o.depth;
 const eased=t=>{t=clamp(t);return t*t*(3-2*t)};
 function y(u){return u<a?mix(left+.035,deck,eased(u/a)):
   u>b?mix(deck,right+.035,eased((u-b)/(L-b))):deck}
 const rows=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],A=pts[Math.max(0,i-1)],B=pts[Math.min(pts.length-1,i+1)];
  const prev=i?Math.hypot(p.x-A.x,p.z-A.z):1,next=i+1<pts.length?Math.hypot(B.x-p.x,B.z-p.z):1;
  let dx=(p.x-A.x)/prev+(B.x-p.x)/next,dz=(p.z-A.z)/prev+(B.z-p.z)/next,k=Math.hypot(dx,dz);p.nx=-dz/k;p.nz=dx/k;
 }
 for(let i=1;i<pts.length;i++){
  const A=pts[i-1],B=pts[i],n=Math.ceil((atLength[i]-atLength[i-1])/7.5);
  for(let j=+(i!==1);j<=n;j++){
   const t=j/n,u=mix(atLength[i-1],atLength[i],t),nx=mix(A.nx,B.nx,t),nz=mix(A.nz,B.nz,t),k=Math.hypot(nx,nz);
   rows.push({x:mix(A.x,B.x,t),z:mix(A.z,B.z,t),nx:nx/k,nz:nz/k,y:y(u),u})
  }
 }
 // Cache the actual vertices of the three upper ribbons. Matching the asphalt
 // and raised kerbs separately also respects the changing normal on the approaches.
 const half=o.width*.5,lane=half-o.edge;
 for(const p of rows)p.floor=[point(p,-half,.125),point(p,-lane,.125),point(p,-lane,.001),
  point(p,lane,.001),point(p,lane,.125),point(p,half,.125)];
 return {o,rows,a,b,L,deck}
}
function plan(world,o){
 let cache=plans.get(world);if(!cache){cache=new Map();plans.set(world,cache)}
 if(!cache.has(o.id))cache.set(o.id,layout(world,o));
 return cache.get(o.id)
}
const point=(p,d,h=0)=>[p.x+p.nx*d,p.y+h,p.z+p.nz*d];
// This is the SAME ribbon as the visible upper surface. No deck triangles enter
// the generic lower-road height index (which chooses the highest road).
function elevation(x,z,A,B,C){
 const dx=x-A[0],dz=z-A[2],ux=B[0]-A[0],uz=B[2]-A[2],vx=C[0]-A[0],vz=C[2]-A[2];
 const den=ux*vz-uz*vx;
 if(Math.abs(den)<.001)return null;
 const u=(dx*vz-dz*vx)/den,v=(dz*ux-dx*uz)/den;
 return u>=-.00001&&v>=-.00001&&u+v<=1.00001?A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]):null
}
export function upperTractFloor(world,x,z,station,referenceY){
 const o=station>12017&&station<12214?spans[0]:station>15262&&station<15444?spans[1]:null;
 if(!o)return null;
 const {rows}=plan(world,o),w=o.width*.5;
 for(let i=1;i<rows.length;i++){
  const A=rows[i-1],B=rows[i];if(x<Math.min(A.x,B.x)-w||x>Math.max(A.x,B.x)+w||z<Math.min(A.z,B.z)-w||z>Math.max(A.z,B.z)+w)continue;
  const band=(l,r)=>elevation(x,z,A.floor[l],A.floor[r],B.floor[r])??
   elevation(x,z,A.floor[l],B.floor[r],B.floor[l]);
  // At the kerb's shared edge prefer the tread. The underside is not a floor.
  const h=band(0,1)??band(4,5)??band(2,3);
  if(h===null)continue;
  // Drivable from the approaches or when landing from above; never drag a
  // car on the motorway up onto the bridge. Unknown wheel height = lower route.
  if(!Number.isFinite(referenceY)||referenceY+.92<h)return null;
  return h
 }
 return null
}
function draw(world,b,o,winter){
 const {rows,a,b:end,L}=plan(world,o),w=o.width/2,drive=w-o.edge;
 const asphalt=winter?0xc1c6c8:0x5d6164,edge=winter?0xe1e2e4:0xa1a3a2,zinc=0x9ca5a6,steel=0x777e7f,wall=o.skin;
 const q=(batch,p,v,l,r,h,col)=>batch.quad(point(p,l,h),point(p,r,h),point(v,r,h),point(v,l,h),col,undefined,up);
 const face=(batch,p,v,d,h0,h1,col,k=1)=>k>0?batch.quad(point(p,d,h0),point(v,d,h0),point(v,d,h1),point(p,d,h1),col):
  batch.quad(point(v,d,h0),point(p,d,h0),point(p,d,h1),point(v,d,h1),col);
 const foot=(p,d)=>{let [x,,z]=point(p,d);return [x,world.ground(x,z)-.45,z]};
 for(let i=1;i<rows.length;i++){
  const p=rows[i-1],v=rows[i],u=(p.u+v.u)/2,over=u>a&&u<end,approach=!over;
  // Winding for left-to-right normal in x/z: +d points left in plan coordinates,
  // so point(-d),point(+d),next(+d) has its geometric normal UP.
  q(b.solid,p,v,-drive,drive,.001,asphalt);
  for(const k of [-1,1]){
   const sep=k*drive;
   q(b.solid,p,v,Math.min(sep,k*w),Math.max(sep,k*w),.125,edge);
   face(b.solid,p,v,sep,0,.125,edge,-k);
   q(b.paint,p,v,sep-.25*k-.06,sep-.25*k+.06,.021,winter?0xb7b9b9:0xe9e6d8);
   if(over){
    face(b.solid,p,v,k*w,-.52,.125,wall,k);
    face(b.solid,p,v,k*(w-.47),-o.depth,-.52,0x849191,k);
    q(b.solid,p,v,Math.min(k*(w-.47),k*w),Math.max(k*(w-.47),k*w),-.52,0x858d8c);
    // Fences read distinctly in side silhouette. Built into existing batches.
    const rail=k*(w-.16);
    for(const h of [.46,1.04])face(b.metal,p,v,rail,h,h+.085,zinc,k);
    // Keep feet and car noses on the deck between stanchions. The collider
    // starts at the lower rail, never at terrain level above the motorway.
    b.metal.contact?.edge(point(p,rail,.46),point(v,rail,.46),.043,.665,'tract-deck-rail-'+o.id);
    for(const t of [0,.5]){
     const x=mix(p.x,v.x,t),z=mix(p.z,v.z,t),nx=mix(p.nx,v.nx,t),nz=mix(p.nz,v.nz,t);
     const post={x:x+k*(w-.16)*nx,y:mix(p.y,v.y,t),z:z+k*(w-.16)*nz,rx:nx,rz:nz,fx:nz,fz:-nx,h:Math.atan2(nz,nx)};
     b.metal.box(post,0,.125,0,.085,.995,.085,steel);
    }
   }else{
    // Earth-backed approach: skirts taper into the same local game terrain.
    const blend=Math.min(1,p.u/12,(L-p.u)/12),next=Math.min(1,v.u/12,(L-v.u)/12);
    // Weld both outside edges to the raised kerb, including at the abutments.
    const topA=point(p,k*w,.125),topB=point(v,k*w,.125);
    const widen=(r,t)=>{const ground=foot(r,k*w)[1];return Math.max(.12,Math.min(8,(r.y-ground)*.9))*t};
    const toeA=foot(p,k*(w+widen(p,blend))),toeB=foot(v,k*(w+widen(v,next)));
    const pts=k>0?[topB,topA,toeA,toeB]:[topA,topB,toeB,toeA];
    b.solid.quad(...pts,winter?0xd4d8d6:0x92907a)
   }
  }
  if(Math.floor(i/2)%2===0)q(b.paint,p,v,-.059,.059,.022,winter?0xb6b8b8:0xe6e1d4);
  if(approach)continue;
  // Underside faces down toward the passing driver; no vertical piers in a lane.
  b.solid.quad(point(v,-w+.47,-o.depth),point(v,w-.47,-o.depth),point(p,w-.47,-o.depth),point(p,-w+.47,-o.depth),0x777d7c);
  for(const d of [-w*.58,w*.58]){
   face(b.solid,p,v,d-.17,-o.depth+.02,-.48,0x727d7b,-1);
   face(b.solid,p,v,d+.17,-o.depth+.02,-.48,0x727d7b,1)
  }
 }
 for(const u of [a,end]){
  const p=rows.reduce((x,v)=>Math.abs(v.u-u)<Math.abs(x.u-u)?v:x,rows[0]);
  const A=point(p,-w,.001),B=point(p,w,.001),C=foot(p,w),D=foot(p,-w);
  b.solid.quad(...(u===a?[A,B,C,D]:[B,A,D,C]),wall);
  for(const k of [-1,1]){
   const l=k<0?-w:drive,r=k<0?-drive:w;
   const lip=[point(p,l,.001),point(p,r,.001),point(p,r,.125),point(p,l,.125)];
   b.solid.quad(...(u===a?lip:lip.reverse()),wall)
  }
  const low=Math.min(D[1],C[1]);D[1]=C[1]=low;
  b.solid.contact?.edge(D,C,.12,Math.max(.05,p.y-low-.55),'tract-abutment-'+o.id)
 }
}
export function drawTractSpans(world,b,lo,hi,winter){
 if(!world)return;
 for(const o of spans)if(lo<=o.s&&o.s<hi)draw(world,b,o,winter)
}
