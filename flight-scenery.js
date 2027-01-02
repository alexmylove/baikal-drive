// Cinematic LOD — deliberately separate from the playable Scenery and its
// contacts, saved state and stream epoch. Once over the village it keeps a
// bounded moving window of coarse relief, mapped road and cadastral shells.
// OpenStreetMap contours are reused from the local project's coast sectors.
import * as T from 'three';
import {coastBuildings,approachBuildings,coastalStreets,terminalOwners} from './flight-coast-buildings.js';
import {desktopTier} from './desktop-quality.js';
import {smooth,mix,LENGTH,rng} from './route.js';
import {bench} from './shore-rest.js';
import {Batch} from './mesh.js';
import {flightForestMask,mappedForestExtent} from './flight-forest-mask.js';
import {flightBank,flightLevel,prepareFlightHydro,releaseFlightHydro} from './flight-hydro.js';
import {END_SPUR,centre,portLevel,villageRoad} from './port-road.js';
import {portPlots} from './geo/port-plots.js';
import {flightMaterials,addCottage,canopy,detailCoverage} from './flight-vista.js';

const TILE=960,RANGE=205;
const key=(a,b)=>a+':'+b;
const floor=v=>Math.floor(v/TILE);
const clamp=v=>Math.max(0,Math.min(1,v));
// The final scenic hills already use source DEM/hydro and canopy tint.
// Densify only this inland flight envelope, fading at its outer boundary.
// This is procedural scenic foliage, not a survey of individual trees.
const forestExtent=(x,z)=>smooth(x,19200,19800)*(1-smooth(x,23520,24240))*smooth(z,30720,31520)*(1-smooth(z,34880,35520));
function groveMesh(rows,material){
 if(!rows.length)return;
 // Same two existing crossed cards / atlas / bottom tint, one shared
 // template and instanced transform+colour+atlas slot per crown.
 const b=new Batch(),uv=[.002,.008,.331,.496];
 b.quad([0,0,-1],[0,0,1],[0,1,1],[0,1,-1],0xffffff,uv,[0,1,0],.53);
 b.quad([-1,0,0],[1,0,0],[1,1,0],[-1,1,0],0xffffff,uv,[0,1,0],.53);
 const geo=b.packGeometry(),slots=new Float32Array(rows.length);
 const mesh=new T.InstancedMesh(geo,material,rows.length);
 const o=new T.Object3D(),color=new T.Color();
 for(let i=0;i<rows.length;i++){
  const [x,y,z,h,w,f,slot,r,g,b]=rows[i];
  o.position.set(x,y-.55,z);o.rotation.y=f;o.scale.set(w,h+.55,w);o.updateMatrix();
  mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color.setRGB(r,g,b));slots[i]=slot
 }
 geo.setAttribute('aFlightAtlas',new T.InstancedBufferAttribute(slots,1));
 mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=false;
 return mesh
}
const dry=(x,z,r)=>mix(r.terrain(x,z),
 (35+18*Math.sin(x*.0009+z*.0005)+14*Math.cos(z*.0017-x*.0009))*(.8+.2*Math.cos(x*.004)),
 smooth(-r.mapMargin({x,z}),0,1850));
function region(index,a,b){
 const k=key(a,b);let q=index.get(k);if(!q)index.set(k,q={segments:[],road:[],lanes:[],buildings:[]});return q
}
const none={segments:[],road:[],lanes:[],buildings:[]};
function* buildIndex(r,index){
 let last=r.at(0);
 // Dense enough that the low-detail road follows the real centre line,
 // including urban bends, but stored only in small spatial buckets.
 for(let s=20;s<=END_SPUR+19;s+=20){
  if(s%800===0)yield;
  const dist=Math.min(s,END_SPUR),p=r.at(dist,dist>LENGTH?centre(dist):0);if(dist>LENGTH)p.y=portLevel(dist,p.y);const a=last,b=p,u=b.x-a.x,v=b.z-a.z,l=u*u+v*v;
  if(l<.01){last=p;continue}
  const seg={a,b,u,v,k:1/l},mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;
  for(let i=floor(Math.min(a.x,b.x)-RANGE);i<=floor(Math.max(a.x,b.x)+RANGE);i++)
   for(let j=floor(Math.min(a.z,b.z)-RANGE);j<=floor(Math.max(a.z,b.z)+RANGE);j++)region(index,i,j).segments.push(seg);
  region(index,floor(mx),floor(mz)).road.push(seg);last=p
 }
 // Split only shipped local road alignments into spatial buckets. The last
 // gravel approach runs back on itself, so sample its own polyline, not the
 // tangent of the surveyed route. Coordinates, not interpolated station IDs.
 const extra=[...coastalStreets,[5.3,1,villageRoad.flatMap(([st,d])=>{const p=r.at(st,d);return [p.x,p.z]})]];
 for(const [width,service,path] of extra){
  for(let k=2;k<path.length;k+=2){
   const x=path[k-2],z=path[k-1],u=path[k]-x,v=path[k+1]-z,len=Math.hypot(u,v);if(len<.2)continue;
   const n=Math.ceil(len/8);
   for(let m=0;m<n;m++){
    const a=m/n,b=(m+1)/n,mx=x+(a+b)*.5*u,mz=z+(a+b)*.5*v;
    region(index,floor(mx),floor(mz)).lanes.push({x:x+a*u,z:z+a*v,X:x+b*u,Z:z+b*v,rx:-v/len,rz:u/len,w:Math.min(4.4,Math.max(1.3,width*.5)),service})
   }
  }
  yield
 }
 const used=new Set();
 for(const [id,levels,usage,path] of [...coastBuildings,...approachBuildings,...portPlots]){
  if(used.has(id))continue;used.add(id);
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
 const bank=flightBank(x,z),level=flightLevel(x,z);
 const wet=bank<0,dist=Math.abs(bank);
 // The 48 m DEM contains broad water flats near exactly the source lake datum.
 // Sink mapped open water decisively and grade dry land towards its actual OSM bank.
 let h=wet ? level-Math.min(13,.31+dist*.45)
  : dist<192 ? mix(level+Math.min(dist*.30,11),Math.max(level+1.1,raw),smooth(dist,8,87)) : raw;
 if(!p)return h;
 const coast=p.s>64500;
 if(coast&&p.d>Math.max(4,p.bank)){
  const water=smooth(p.d,Math.max(4,p.bank)-4,Math.max(4,p.bank)+22);
  return mix(Math.min(h,p.y-.5),Math.min(h,-4.75),water)
 }
 return mix(p.y-.42,h,smooth(p.dist,11,coast?70:99))
}
function* tile(world,group,index,i,j,low,mats,sourceForest,forestGrid){
 const winter=world.winter,n=low?20:32,step=TILE/n,X=i*TILE,Z=j*TILE;
 const depths=[];
 const rows=[],colors=[],pos=[],uv=[],norm=[],ids=[];let lo=Infinity,hi=-Infinity;
 // Sample the identical global grid, including its shared borders.
 // This means adjacent tiles have exactly the same edge heights/normals.
 for(let z=0;z<=n;z++){
  if(z%2===0)yield;let row=[],depth=[];rows.push(row);depths.push(depth);
  for(let x=0;x<=n;x++){
   const a=X+x*step,b=Z+z*step,h=grade(world,index,a,b);row.push(h);
   lo=Math.min(lo,h);hi=Math.max(hi,h);pos.push(a,h,b);uv.push(a/9,b/9);
   const p=nearest(index,a,b),bank=flightBank(a,b),level=flightLevel(a,b);depth.push(bank);
   // Exact vector water covers deep cells. Never submit the hidden DEM floor;
   // retain a full diagonal of submerged border so no dry island can be lost.
   if(x&&z&&Math.max(depths[z-1][x-1],depths[z-1][x],depth[x-1],bank)>=-step*1.42){
    const u=(z-1)*(n+1)+x-1;ids.push(u,u+n+1,u+1,u+1,u+n+1,u+n+2)
   }
   const side=smooth(p?.dist??200,12,70),forest=canopy(a,b,h-level)*side;
   const strand=bank>=0 ? (1-smooth(bank,2,18))*smooth(h-level,-1,1.3) : 0;
   // Aerial crown masses are visible between sparse individual silhouettes;
   // shore gravel is muted rather than a bright unbroken painted outline.
   const band=.5+.24*Math.sin(a*.025+b*.015)+.18*Math.cos(b*.019-a*.007);
   const meadow=winter?[.72,.80,.89]:[.73,.86,.54];
   const pine=winter?[.10,.195,.205]:[.15,.35,.235];
   const scree=winter?[.52,.54,.56]:[.56,.53,.42];
   for(let k=0;k<3;k++)colors.push(mix(mix(meadow[k]*(.91+.14*band),pine[k],forest),scree[k],strand*.74));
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
 if(ids.length){const land=new T.Mesh(g,mats.turf);group.add(land);land.name='Flight tile ground'}else g.dispose();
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
 const finalHills=X<24240&&X+TILE>19200&&Z<35520&&Z+TILE>30720;
 const sourceHills=X<21280&&X+TILE>16000&&Z<29120&&Z+TILE>25600;
 const dense=world.route.mapMargin({x:X+TILE*.5,z:Z+TILE*.5})>-TILE&&(finalHills||sourceHills);
 const rowsTree=[],seenTrees=new Map(),cell=12,cellKey=(x,z)=>Math.floor(x/cell)+':'+Math.floor(z/cell);
 const addTree=(x,y,z,h,w,f,slot,tone)=>{
  if(dense){
   rowsTree.push([x,y,z,h,w,f,slot,tone.r,tone.g,tone.b]);
   const k=cellKey(x,z);let a=seenTrees.get(k);if(!a)seenTrees.set(k,a=[]);a.push([x,z]);return
  }
  for(let n=0;n<2;n++){
   const a=f+n*Math.PI*.5,u=Math.sin(a)*w,v=Math.cos(a)*w;
   trees.quad([x-u,y-.55,z-v],[x+u,y-.55,z+v],[x+u,y+h,z+v],[x-u,y+h,z-v],tone,[slot+.002,.008,slot+.331,.496],[0,1,0],.53)
  }
 };
 const owner=[], markOwner=(v=-2)=>{while(owner.length<blocks.pos.length/3)owner.push(v)}, owners=new Map([...terminalOwners,...portPlots.map(row=>[row[0],286])]);
 let count=0;
 for(const e of rec.road){
  if(++count%28===0)yield;
  const {a,b}=e,w=4.4,mat=winter?0x69757c:0x50565a;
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
   const st=mix(a.s,b.s,n/4),q=n===4?b:world.route.at(st,st>LENGTH?centre(st):0);if(st>LENGTH&&n!==4)q.y=portLevel(st,q.y);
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
   markOwner(Math.min(286,Math.floor((p.s+q.s)*.002)));p=q
  }
 }
 for(const l of rec.lanes){
  if(++count%32===0)yield;
  const {x,z,X,Z,rx,rz,w,service}=l;
  const midX=(x+X)/2,midZ=(z+Z)/2,p=nearest(index,midX,midZ);
  if(p&&p.dist<4.2||flightBank(midX,midZ)<-2)continue;
  const pt=(a,b,d)=>[a+rx*d,skin(a+rx*d,b+rz*d)+.18,b+rz*d];
  blocks.quad(pt(x,z,-w),pt(x,z,w),pt(X,Z,w),pt(X,Z,-w),winter?(service?0xa9aba8:0x818b93):(service?0x8c8473:0x6a6b69),undefined,[0,1,0]);
 }
 markOwner(-1);
 for(const {id,levels,usage,poly,x,z} of rec.buildings){
  if(++count%20===0)yield;
  const y=skin(x,z);if(y<flightLevel(x,z)+.32||flightBank(x,z)<-3)continue;
  const h=3.1*Math.max(1,levels||((usage===2)?3:1))+.45;
  const tone=[0xc4b49e,0xbfb9ac,0xcebfb7,0xbcc0ba,0xb8a696,0xc0ad9a][Math.abs(id)%6],roof=winter?0xcad3d8:[0x655b55,0x8e5143,0x505b5c,0x78675d][Math.abs(id)%4];
  for(let k=0;k<poly.length;k++){
   const [a,b]=poly[k],[c,d]=poly[(k+1)%poly.length];
   if(Math.hypot(c-a,d-b)<.05)continue;
   blocks.quad([a,skin(a,b)-.32,b],[c,skin(c,d)-.32,d],[c,y+h,d],[a,y+h,b],tone)
  }
  if(addCottage(blocks,poly,y+h,id,levels,usage,roof,winter)){markOwner(owners.get(id)??-2);continue;}
  const rings=poly.map(([a,b])=>new T.Vector2(a,b));
  for(let tri of T.ShapeUtils.triangulateShape(rings,[])){
   const v=tri.map(k=>[poly[k][0],y+h,poly[k][1]]);
   const s=(v[1][2]-v[0][2])*(v[2][0]-v[0][0])-(v[1][0]-v[0][0])*(v[2][2]-v[0][2]);
   if(s<0)[v[1],v[2]]=[v[2],v[1]];blocks.tri(...v,roof,undefined,[0,1,0])
  }
  markOwner(owners.get(id)??-2)
 }
 const rnd=rng(Math.imul(i,52849)^Math.imul(j,92821)^5779);
 // A bounded collection of irregular groves rather than single isolated
 // billboards; vertex canopy colour keeps their more distant mass continuous.
 const groves=low?44:78;
 for(let a=0;a<groves;a++){
  if(a%4===0)yield;
  const mx=X+rnd()*TILE,mz=Z+rnd()*TILE,spread=16+rnd()*40,num=5+(rnd()*(low?5:9)|0);
  for(let k=0;k<num;k++){
   const theta=rnd()*Math.PI*2,r=Math.sqrt(rnd())*spread,x=mx+r*Math.sin(theta),z=mz+r*Math.cos(theta);
   if(x<X||x>=X+TILE||z<Z||z>=Z+TILE)continue;
   const y=skin(x,z),p=nearest(index,x,z),d=flightBank(x,z);
   if(d<5||y<flightLevel(x,z)+1||p&&p.dist<18||rec.buildings.some(b=>Math.abs(x-b.x)<17&&Math.abs(z-b.z)<17))continue;
   const dens=canopy(x,z,y-flightLevel(x,z));
   if(rnd()>dens*.87+.08)continue;
   const h=10+rnd()*13.8,w=h*(.25+.08*rnd()),f=rnd()*Math.PI,slot=(rnd()*3|0)/3;
   const shade=.64+.27*rnd(),tone={r:shade*.88,g:shade,b:shade*(winter?1.09:.93)};
   addTree(x,y,z,h,w,f,slot,tone)
  }
 }
 if(dense&&rowsTree.length){
  // Keep the existing per-tile single draw budget: an originally empty
  // grove tile stays empty, rather than adding a second scenic owner.
  // Conservative 32m exclusion grid around all existing mapped buildings
  // and side lanes, also those just across the tile boundary. Preserve
  // clearings and the native road/settlement owner, not just the centreline.
  const excluded=new Set(),mark=(x,z,pad)=>{
   const a=Math.floor((x-pad)/32),b=Math.floor((x+pad)/32),c=Math.floor((z-pad)/32),d=Math.floor((z+pad)/32);
   for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)excluded.add(i+':'+j)
  };
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
   const region=index.get(key(a,b));if(!region)continue;
   let m=0;
   for(const l of region.lanes){if(++m%192===0)yield;mark((l.x+l.X)*.5,(l.z+l.Z)*.5,Math.max(15,l.w+10))}
   for(const p of region.buildings){if(++m%192===0)yield;let pad=19;for(const [x,z] of p.poly)pad=Math.max(pad,Math.abs(x-p.x)+10,Math.abs(z-p.z)+10);mark(p.x,p.z,pad)}
  }
  // Stratified sampling removes the existing bare bands without a regular
  // row pattern. Independent seed leaves all old grove locations unchanged.
  const size=forestGrid,step=TILE/size,random=rng(Math.imul(i,91939)^Math.imul(j,72307)^6871);
  for(let a=0;a<size;a++){
   if(a%2===0)yield;
   for(let b=0;b<size;b++){
    const x=X+(a+.15+.7*random())*step,z=Z+(b+.15+.7*random())*step,choice=random();
    // Keep at least the same crown-root spacing across tile edges as
    // inside: neighbouring existing roots may be arbitrarily close to
    // their own edge, and their random seeds are intentionally unchanged.
    if(x-X<9.2||X+TILE-x<9.2||z-Z<9.2||Z+TILE-z<9.2)continue;
    const extent=finalHills?forestExtent(x,z):0;
    const mapped=sourceHills?mappedForestExtent(x,z):0;
    // The classified inland slope has source forest only: no interpolation
    // across real clearings or missing cells, including the crown footprint.
    const forest=mapped&&sourceForest(x,z)&&sourceForest(x-7,z)&&sourceForest(x+7,z)&&sourceForest(x,z-7)&&sourceForest(x,z+7);
    if((!extent&&!forest)||world.route.mapMargin({x,z})<32||excluded.has(Math.floor(x/32)+':'+Math.floor(z/32)))continue;
    const dist=flightBank(x,z),p=nearest(index,x,z);if(dist<76||p&&p.dist<65)continue;
    const y=skin(x,z),h0=y-flightLevel(x,z),dens=canopy(x,z,h0);
    const chance=forest?mapped*smooth(h0,12,32)*.86:extent*smooth(h0,25,66)*smooth(dens,.40,.77)*.95;
    if(choice>chance)continue;
    // Leave space around the original grove seedlings and new ones.
    const cx=Math.floor(x/cell),cz=Math.floor(z/cell);let crowded=false;
    for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)for(const [a,b] of seenTrees.get(i+':'+j)||[])if((a-x)**2+(b-z)**2<81)crowded=true;
    if(crowded)continue;
    const h=12+random()*11,w=h*(.26+.066*random()),f=random()*Math.PI,slot=(random()*3|0)/3,shade=.64+.27*random();
    addTree(x,y,z,h,w,f,slot,{r:shade*.88,g:shade,b:shade*(winter?1.09:.93)})
   }
  }
 }
 yield;const streets=blocks.emit(group,mats.solid,false,false);if(streets){streets.name='Flight mapped corridor';markOwner();streets.geometry.setAttribute('aFlightOwner',new T.Float32BufferAttribute(owner,1))}
 const wood=dense?groveMesh(rowsTree,mats.tree):trees.emit(group,mats.tree,false,false);
 if(wood){if(dense)group.add(wood);wood.name='Flight groves'}
}
export function makeLongFlightScenery(world){
 const group=new T.Group();group.name='Long flight scenic window';group.visible=false;
 const mask=detailCoverage(world),mats=flightMaterials(world,mask),sourceForest=flightForestMask(),index=new Map(),indexJob=buildIndex(world.route,index),tiles=new Map();
 let indexed=false,disposed=false,cx=null,cz=null,ax=null,az=null,work=null,wanted=[],inUse=false;
 const low=world.mobile||desktopTier===2,radius=low?2:3,forestGrid=low?22:desktopTier===1?32:42;
 const release=o=>{o.removeFromParent();o.traverse(v=>{if(v.isInstancedMesh)v.dispose();v.geometry?.dispose()})};
 const fill=(x,z,ahead)=>{
  const a=floor(x),b=floor(z),u=floor(ahead?.x??x),v=floor(ahead?.z??z);if(a===cx&&b===cz&&u===ax&&v===az)return;
  cx=a;cz=b;ax=u;az=v;
  wanted=[];const keep=new Set();
  for(const [X,Z] of [[a,b],[u,v]])for(let i=X-radius;i<=X+radius;i++)for(let j=Z-radius;j<=Z+radius;j++){
   const k=key(i,j);if(keep.has(k))continue;keep.add(k);
   if(!tiles.has(k))wanted.push({i,j,k,d:Math.min((i-a)**2+(j-b)**2,(i-u)**2+(j-v)**2+.45)})
  }
  wanted.sort((a,b)=>a.d-b.d);
  for(const [k,o] of tiles)if(!keep.has(k)){release(o);tiles.delete(k)}
  if(work&&!keep.has(work.k)){work.job.return();release(work.group);work=null}
 };
 const ready=()=>cx!==null&&[-1,0,1].every(a=>[-1,0,1].every(b=>tiles.has(key(cx+a,cz+b))));
 function step(a,air=true,ahead){
  if(disposed)return;if(!world.cinematic)mask.step();if(!prepareFlightHydro())return;
  fill(a.x,a.z,ahead);
  const start=performance.now();let jumps=0;
  do{
   if(!indexed){indexed=indexJob.next().done;continue}
   if(!work){let q=wanted.shift();while(q&&tiles.has(q.k))q=wanted.shift();if(!q)break;
    const g=new T.Group();work={...q,group:g,job:tile(world,g,index,q.i,q.j,low,mats,sourceForest,forestGrid)}}
   if(work.job.next().done){group.add(work.group);tiles.set(work.k,work.group);work=null}
  }while(++jumps<8&&performance.now()-start<2.1);
  if(air&&!inUse&&Math.hypot(a.x-bench.x,a.z-bench.z)>38&&ready()){
   inUse=true;group.visible=true
  }
 }
 return {group,step,refreshNative(){if(!disposed)mask.step()},usesScenery(){return inUse},stats(){return {tiles:tiles.size,wanted:wanted.length,ready:ready(),inUse,radius,native:mask.stats()}},
 dispose(){if(disposed)return;disposed=true;indexJob.return();if(work){work.job.return();release(work.group);work=null}
  group.removeFromParent();for(const o of tiles.values())release(o);tiles.clear();index.clear();wanted=[];inUse=false;for(const m of Object.values(mats))m.dispose();mask.dispose();sourceForest.dispose();releaseFlightHydro()}
 }
}
