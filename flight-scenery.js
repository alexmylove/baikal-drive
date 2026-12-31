// Cinematic LOD — deliberately separate from the playable Scenery and its
// contacts, saved state and stream epoch. Once over the village it keeps a
// bounded moving window of coarse relief, mapped road and cadastral shells.
// OpenStreetMap contours are reused from the local project's coast sectors.
import * as T from 'three';
import {coastBuildings} from './flight-coast-buildings.js';
import {desktopTier} from './desktop-quality.js';
import {smooth,mix,LENGTH,rng} from './route.js';
import {bench} from './shore-rest.js';
import {Batch,axis} from './mesh.js';

const TILE=960,RANGE=205;
const key=(a,b)=>a+':'+b;
const floor=v=>Math.floor(v/TILE);
const clamp=v=>Math.max(0,Math.min(1,v));
const dry=(x,z,r)=>mix(r.terrain(x,z),
 (35+18*Math.sin(x*.0009+z*.0005)+14*Math.cos(z*.0017-x*.0009))*(.8+.2*Math.cos(x*.004)),
 smooth(-r.mapMargin({x,z}),0,1850));
function region(index,a,b){
 const k=key(a,b);let q=index.get(k);if(!q)index.set(k,q={segments:[],road:[],buildings:[]});return q
}
const none={segments:[],road:[],buildings:[]};
function* buildIndex(r,index){
 let last=r.at(0);
 // Dense enough that the low-detail road follows the real centre line,
 // including urban bends, but stored only in small spatial buckets.
 for(let s=20;s<=LENGTH+19;s+=20){
  if(s%800===0)yield;
  const p=r.at(Math.min(s,LENGTH)),a=last,b=p,u=b.x-a.x,v=b.z-a.z,l=u*u+v*v;
  if(l<.01){last=p;continue}
  const seg={a,b,u,v,k:1/l},mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
  for(let i=floor(Math.min(a.x,b.x)-RANGE);i<=floor(Math.max(a.x,b.x)+RANGE);i++)
   for(let j=floor(Math.min(a.z,b.z)-RANGE);j<=floor(Math.max(a.z,b.z)+RANGE);j++)region(index,i,j).segments.push(seg);
  region(index,floor(mx),floor(mz)).road.push(seg);last=p
 }
 for(const [id,levels,usage,path] of coastBuildings){
  const poly=[];let x=0,z=0;
  for(let i=0;i<path.length-2;i+=2){poly.push([path[i],path[i+1]]);x+=path[i];z+=path[i+1]}
  x/=poly.length;z/=poly.length;
  region(index,floor(x),floor(z)).buildings.push({id,levels,usage,poly,x,z})
 }
}
function nearest(index,x,z){
 let min=RANGE*RANGE,out=null;
 for(const e of (index.get(key(floor(x),floor(z)))||none).segments){
  const dx=x-e.a.x,dz=z-e.a.z,t=clamp((dx*e.u+dz*e.v)*e.k);
  const a=dx-e.u*t,b=dz-e.v*t,sq=a*a+b*b;
  if(sq>=min)continue;min=sq;
  const d=(a*-e.v+b*e.u)*Math.sqrt(e.k),s=mix(e.a.s,e.b.s,t);
  out={s,d,dist:Math.sqrt(sq),y:mix(e.a.y,e.b.y,t),bank:mix(e.a.bank,e.b.bank,t)}
 }
 return out
}
function grade(world,index,x,z){
 const raw=dry(x,z,world.route),p=nearest(index,x,z);
 if(!p)return raw;
 const coast=p.s>64500;
 if(coast&&p.d>Math.max(4,p.bank)){
  const water=smooth(p.d,Math.max(4,p.bank)-4,Math.max(4,p.bank)+22);
  return mix(Math.min(raw,p.y-.26),Math.min(raw,-4.75),water)
 }
 return mix(p.y-.20,raw,smooth(p.dist,11,coast?85:121))
}
function* tile(world,group,index,i,j,low){
 const winter=world.winter,n=low?12:20,step=TILE/n,X=i*TILE,Z=j*TILE;
 const rows=[],colors=[],pos=[],uv=[],norm=[],ids=[];let lo=Infinity,hi=-Infinity;
 // Sample the identical global grid, including its shared borders.
 // This means adjacent tiles have exactly the same edge heights/normals.
 for(let z=0;z<=n;z++){
  if(z%2===0)yield;let row=[];rows.push(row);
  for(let x=0;x<=n;x++){
   const a=X+x*step,b=Z+z*step,h=grade(world,index,a,b);row.push(h);
   lo=Math.min(lo,h);hi=Math.max(hi,h);pos.push(a,h,b);uv.push(a/9,b/9);
   if(x&&z){const u=(z-1)*(n+1)+x-1;ids.push(u,u+n+1,u+1,u+1,u+n+1,u+n+2)}
   const raw=dry(a,b,world.route);
   const p=nearest(index,a,b),side=smooth(p?.dist??200,12,88);
   const d=smooth(raw,15,85)*side;
   const band=.5+.24*Math.sin(a*.021+b*.009)+.16*Math.sin(b*.038-a*.006)+.09*Math.sin(a*.062+b*.047);
   const t=d*(.49+.44*band);
   if(winter)colors.push(mix(.86,.27,t),mix(.94,.38,t),mix(1,.46,t));
   else colors.push(mix(.79,.33,t),mix(1.02,.58,t),mix(.71,.41,t))
  }
 }
 for(let z=0;z<=n;z++){
  if(z%3===0)yield;
  for(let x=0;x<=n;x++){
   const a=X+x*step,b=Z+z*step,
    l=x?rows[z][x-1]:grade(world,index,a-step,b),
    r=x<n?rows[z][x+1]:grade(world,index,a+step,b),
    u=z?rows[z-1][x]:grade(world,index,a,b-step),
    d=z<n?rows[z+1][x]:grade(world,index,a,b+step);
   const dx=(l-r)/(2*step),dz=(u-d)/(2*step),k=1/Math.hypot(dx,1,dz);norm.push(dx*k,k,dz*k)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);
 g.boundingBox=new T.Box3(new T.Vector3(X,lo,Z),new T.Vector3(X+TILE,hi,Z+TILE));g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());
 const land=new T.Mesh(g,world.mats.turf);group.add(land);land.name='Flight tile ground';
 // Roofs, road strips and tree bases follow the very same triangulated
 // heightfield, including triangles straddling a neighbouring tile.
 function skin(x,z){
  const a=Math.floor(x/step)*step,b=Math.floor(z/step)*step,u=(x-a)/step,v=(z-b)/step;
  const ix=Math.round((a-X)/step),iz=Math.round((b-Z)/step);
  const y=(i,j)=>rows[j]?.[i]??grade(world,index,X+i*step,Z+j*step);
  const A=y(ix,iz),B=y(ix+1,iz),C=y(ix,iz+1),D=y(ix+1,iz+1);
  return u+v<=1?A+(B-A)*u+(C-A)*v:D+(C-D)*(1-u)+(B-D)*(1-v)
 }
 const blocks=new Batch(),trees=new Batch(),rec=index.get(key(i,j))||none;
 let count=0;
 for(const e of rec.road){
  if(++count%28===0)yield;
  const {a,b}=e,w=4.7,mat=winter?0x8c9398:0x505153;
  const pt=(p,d,mark=0)=>{
   const x=p.x+p.rx*d,z=p.z+p.rz*d,h=skin(x,z);
   // Coarse terrain may interpolate below the lake across a 48m coastal
   // cell. The actual surveyed road is dry and follows its original grade.
   const y=p.s>64500?Math.max(h+.26,.43,p.y+.04):h+.26;
   return [x,y+mark,z]
  };
  const soil=(p,side,edge)=>{
   const d=side*(side>0?Math.max(w+1.6,Math.min(w+6.6,p.bank-.42)):w+6.6),
    x=p.x+p.rx*d,z=p.z+p.rz*d;
   return [x,skin(x,z)-.06,z]
  };
  // Fit every few metres to the same triangle field, including both
  // halves of the ribbon. A longer quad could cut through a crest.
  let p=a;
  for(let n=1;n<=4;n++){
   const q=n===4?b:world.route.at(mix(a.s,b.s,n/4));
   for(const [l,r] of [[-w,0],[0,w]])blocks.quad(pt(p,l),pt(p,r),pt(q,r),pt(q,l),mat,undefined,[0,1,0]);
   if(p.s>64500){
    const c=winter?0xb7bdbe:0x857a59;
    // The dry shoulder continues to the exact neighbouring terrain mesh.
    // Avoid a floating asphalt bridge or water appearing through its edge.
    for(const side of [-1,1]){
     const a=pt(p,side*w),b=pt(q,side*w),c0=soil(p,side),d=soil(q,side);
     if(side<0)blocks.quad(c0,a,b,d,c,undefined,[0,1,0]);
     else blocks.quad(a,c0,d,b,c,undefined,[0,1,0])
    }
   }
   // One pale centre stripe, actual alignment, no fake active traffic.
   if((Math.floor(a.s/20)&1)===0)blocks.quad(pt(p,-.08,.038),pt(p,.08,.038),pt(q,.08,.038),pt(q,-.08,.038),winter?0xe1e7e7:0xd9d3be,undefined,[0,1,0]);
   p=q
  }
 }
 for(const {id,levels,usage,poly,x,z} of rec.buildings){
  if(++count%20===0)yield;
  const y=skin(x,z);if(y<.4)continue;
  const h=3.1*Math.max(1,levels||((usage===2)?3:1))+.45;
  const tone=[0xc4b49e,0xbfb9ac,0xcebfb7,0xbcc0ba,0xb8a696,0xc0ad9a][Math.abs(id)%6],roof=winter?0xcad3d8:[0x655b55,0x8e5143,0x505b5c,0x78675d][Math.abs(id)%4];
  for(let k=0;k<poly.length;k++){
   const [a,b]=poly[k],[c,d]=poly[(k+1)%poly.length];
   if(Math.hypot(c-a,d-b)<.05)continue;
   blocks.quad([a,skin(a,b)-.32,b],[c,skin(c,d)-.32,d],[c,y+h,d],[a,y+h,b],tone)
  }
  const rings=poly.map(([a,b])=>new T.Vector2(a,b));
  for(let tri of T.ShapeUtils.triangulateShape(rings,[])){
   const v=tri.map(k=>[poly[k][0],y+h,poly[k][1]]);
   const s=(v[1][2]-v[0][2])*(v[2][0]-v[0][0])-(v[1][0]-v[0][0])*(v[2][2]-v[0][2]);
   if(s<0)[v[1],v[2]]=[v[2],v[1]];blocks.tri(...v,roof,undefined,[0,1,0])
  }
 }
 const rnd=rng(Math.imul(i,52849)^Math.imul(j,92821)^5779),limit=low?100:180;
 for(let a=0;a<limit;a++){
  if(a%32===0)yield;
  const x=X+rnd()*TILE,z=Z+rnd()*TILE,y=skin(x,z),p=nearest(index,x,z);
  if(y<15||p&&p.dist<23||rec.buildings.some(b=>Math.hypot(x-b.x,z-b.z)<16))continue;
  if(rnd()>.58+.25*Math.sin(x*.014+z*.019))continue;
  const h=14+rnd()*13,w=h*(.28+.07*rnd()),f=rnd()*Math.PI,slot=(rnd()*3|0)/3;
  const s=.72+.3*rnd(),tone={r:s*.94,g:s,b:s*(winter?1.09:.89)};
  for(let n=0;n<2;n++){
   const a=f+n*Math.PI*.5,u=Math.sin(a)*w,v=Math.cos(a)*w;
   trees.quad([x-u,y-.4,z-v],[x+u,y-.4,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],tone,[slot+.002,.008,slot+.331,.496],[0,1,0],.46)
  }
 }
 yield;blocks.emit(group,world.mats.solid,false,false);trees.emit(group,world.mats.tree,false,false)
}
export function makeLongFlightScenery(world){
 const group=new T.Group();group.name='Long flight scenic window';group.visible=false;
 const index=new Map(),indexJob=buildIndex(world.route,index),tiles=new Map();
 let indexed=false,disposed=false,cx=null,cz=null,work=null,wanted=[],inUse=false;
 const low=world.mobile||desktopTier===2,radius=low?2:3;
 const release=o=>{o.removeFromParent();o.traverse(v=>v.geometry?.dispose())};
 const fill=(x,z)=>{
  const a=floor(x),b=floor(z);if(a===cx&&b===cz)return;
  cx=a;cz=b;
  wanted=[];const keep=new Set();
  for(let i=a-radius;i<=a+radius;i++)for(let j=b-radius;j<=b+radius;j++){
   const k=key(i,j);keep.add(k);if(!tiles.has(k))wanted.push({i,j,k,d:(i-a)**2+(j-b)**2})
  }
  wanted.sort((a,b)=>a.d-b.d);
  for(const [k,o] of tiles)if(!keep.has(k)){release(o);tiles.delete(k)}
  if(work&&!keep.has(work.k)){work.job.return();release(work.group);work=null}
 };
 const ready=()=>cx!==null&&[-1,0,1].every(a=>[-1,0,1].every(b=>tiles.has(key(cx+a,cz+b))));
 function step(a){
  if(disposed||Math.hypot(a.x-bench.x,a.z-bench.z)<420)return;
  fill(a.x,a.z);
  const start=performance.now();let jumps=0;
  do{
   if(!indexed){indexed=indexJob.next().done;continue}
   if(!work){let q=wanted.shift();while(q&&tiles.has(q.k))q=wanted.shift();if(!q)break;
    const g=new T.Group();work={...q,group:g,job:tile(world,g,index,q.i,q.j,low)}}
   if(work.job.next().done){group.add(work.group);tiles.set(work.k,work.group);work=null}
  }while(++jumps<8&&performance.now()-start<2.1);
  if(!inUse&&Math.hypot(a.x-bench.x,a.z-bench.z)>1220&&ready()){
   inUse=true;group.visible=true
  }
 }
 return {group,step,usesScenery(){return inUse},stats(){return {tiles:tiles.size,wanted:wanted.length,ready:ready(),inUse,radius}},
 dispose(){if(disposed)return;disposed=true;indexJob.return();if(work){work.job.return();release(work.group);work=null}
  group.removeFromParent();for(const o of tiles.values())release(o);tiles.clear();index.clear();wanted=[];inUse=false}
 }
}
