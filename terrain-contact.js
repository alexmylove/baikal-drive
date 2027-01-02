// Collision data lives and dies with the same streamed sectors as the
// render meshes. Every lookup is in world metres, including the independent
// alignment and height of the returning carriageway on the Baikal tract.
import {registerDetails} from './street-fixtures.js';
import {lowerLane} from './piskunova.js';
import {farPlans} from './geo/far-plans.js';
import {isTown,gasAccess,gradeNoise,width} from './route.js';
import {upperTractFloor} from './tract-spans.js';
import {fuelStops,serviceObstacles} from './fuel-stops.js';
import {ringLevel,steleX,steleZ,steleY} from './landmarks-ring-level.js';
import {waterAt,MAX_WATER_LEVEL} from './water-zones.js';

const CELL=12, KEY=1e5, CONTACT_PADDING=3.25;
const TREAD=4,ROAD=3,SIDEWALK=2,GRAVEL=1,FILL=.5;
const key=(x,z)=>Math.floor(x/CELL)*KEY+Math.floor(z/CELL);
const q=x=>Math.round(x*5);

// The return-side curb is already rendered. Take the cap from that very
// batch, only on the two runs where the imported walk stops short of it.
// Never put a contact across an opening or on a lower carriageway.
function bindLeftCaps(part,b,from,to){
 const r=part.world.route,{pos,idx}=b.solid;
 const starts=new Map();
 for(let s=from;s<to;s+=2){
  const p=r.at(s),l=width(s).l-.13;
  starts.set(Math.round((p.x+p.rx*l)*1000),[s,p.z+p.rz*l,p.y+.123])
 }
 for(let k=0;k+5<idx.length;k+=3){
  const j=idx[k]*3,match=starts.get(Math.round(pos[j]*1000));
  if(!match||Math.abs(pos[j+2]-match[1])>.001||Math.abs(pos[j+1]-match[2])>.001)continue;
  const n=idx[k+1]*3;
  if(Math.abs(Math.hypot(pos[n]-pos[j],pos[n+2]-pos[j+2])-.26)>.001||
     idx[k]!==idx[k+3]||idx[k+2]!==idx[k+4])continue;
  part.walkQuad(b.solid,k,true)
 }
}
function portalApron(part,b){
 const r=part.world.route,road=b.road,first=road.idx.length;
 // Only the surveyed hairline openings between the upper carriageway,
 // slip road and its kerb. Recess the overlap under the existing asphalt.
 const strip=(rows)=>{
  const row=([s,inner,outer])=>{
   const p=r.at(s),edge=width(s).l;
   return [outer,inner].map(off=>[p.x+p.rx*(edge-off),p.y-.006,p.z+p.rz*(edge-off)])
  };
  let a=row(rows[0]);
  for(let i=1;i<rows.length;i++){
   const c=row(rows[i]);
   road.quad(a[0],a[1],c[1],c[0],part.world.winter?0xeef1f2:0xbfc0c0,[0,0,.03,.3],[0,1,0]);
   a=c
  }
 };
 strip([[4582,-.003,.008],[4584,-.003,.024],[4586,-.003,.046],[4588,-.003,.058],[4590,-.003,.058]]);
 strip([[4588.99,.763,.806],[4589.54,.195,.265],[4589.56,.19,.247],[4589.8,.14,.181],[4590,.081,.133]]);
 strip([[4633.1,-.01,.012],[4633.8,.157,.204],[4633.84,.165,.247],[4634.34,.66,.731]]);
 part.triangles(road,ROAD,first,road.idx.length,true)
}

// Lenina / Zhelyabova. The two existing pavement rims diverge from
// s=1232.15 to 1239.95. Recess just their small overlap below both tops.
function kirovApron(part,b){
 const route=part.world.route,road=b.road;
 let a;
 for(const [s,gap] of [[1232,.005],[1234,.030],[1236,.054],[1238,.076],[1240,.085]]){
  const p=route.at(s),l=width(s).l;
  const row=[l-gap,l+.005].map(d=>[p.x+p.rx*d,p.y-.006,p.z+p.rz*d]);
  if(a)road.quad(a[0],a[1],row[1],row[0],part.world.winter?0xeef1f2:0xbfc0c0,[0,0,.015,.313],[0,1,0]);
  a=row
 }
}

class ContactSector{
 constructor(world,index){
  this.world=world;this.index=index;this.map=new Map();
  this.objects=[];this.faces=0;this.poles=new Map();this.edges=new Map();this.houseIds=new Set();
 }
 indexBounds(x,z,u,v,kind,item){
  const l=Math.floor(x/CELL),r=Math.floor(u/CELL),a=Math.floor(z/CELL),b=Math.floor(v/CELL);
  for(let i=l;i<=r;i++)for(let j=a;j<=b;j++){
   const k=i*KEY+j;
   let cell=this.map.get(k);
   if(!cell){cell={faces:[],objects:[]};this.map.set(k,cell);this.background?.include(k,cell)}
   cell[kind].push(item)
  }
 }
 add(shape,x,z,u,v){
  shape.x0=x;shape.z0=z;shape.x1=u;shape.z1=v;
  this.objects.push(shape);
  const p=CONTACT_PADDING;
  this.indexBounds(x-p,z-p,u+p,v+p,'objects',shape);
 }
 circle(x,y,z,r,h,source='pole'){
  if(!(r>0&&h>0))return;
  const k=q(x)*1e6+q(z),prev=!this.background&&this.poles.get(k);
  if(prev&&prev.maxY>y-.5&&prev.minY<y+h+.5){
   prev.minY=Math.min(y,prev.minY);prev.maxY=Math.max(y+h,prev.maxY);
   return
  }
  const o={kind:'circle',source,x,z,r,minY:y-.03,maxY:y+h};
  if(!this.background)this.poles.set(k,o);
  this.add(o,x-r,z-r,x+r,z+r);
 }
 edge(a,b,r,h,source='rail'){
  const [x,y,z]=a,[x2,y2,z2]=b;
  if(Math.abs(x2-x)+Math.abs(z2-z)<.03)return;
  const minY=Math.min(y,y2)-r,maxY=Math.max(y,y2)+h+r;
  const u=q(x)*1e6+q(z),v=q(x2)*1e6+q(z2);
  const id=u<v?u+','+v:v+','+u;
  const prev=this.edges.get(id);
  if(prev&&minY<prev.maxY+1&&maxY>prev.minY-1){
   prev.minY=Math.min(minY,prev.minY);prev.maxY=Math.max(maxY,prev.maxY);
   return
  }
  const o={kind:'wall',source,x,z,x2,z2,r,minY,maxY};
  this.edges.set(id,o);
  this.add(o,Math.min(x,x2)-r,Math.min(z,z2)-r,Math.max(x,x2)+r,Math.max(z,z2)+r)
 }
 box(x,y,z,h,wid,len,height,source,basePadding=.18){
  const c=Math.abs(Math.cos(h)),s=Math.abs(Math.sin(h));
  const dx=(c*wid+s*len)*.5,dz=(s*wid+c*len)*.5;
  this.add({kind:'box',source,x,z,h,wid,len,minY:y-basePadding,maxY:y+height},x-dx,z-dz,x+dx,z+dz)
 }
 rod(a,b,r,rt){
  const radius=Math.max(r,rt);
  if(radius<.024)return;
  const dx=b[0]-a[0],dz=b[2]-a[2],dy=Math.abs(b[1]-a[1]);
  const sq=dx*dx+dz*dz;
  if(sq<.052&&dy>.55&&radius>.031){
   this.circle((a[0]+b[0])*.5,Math.min(a[1],b[1]),(a[2]+b[2])*.5,radius,dy)
  }else if(sq>1.15&&dy*dy<sq*.19&&radius<.255)this.edge(a,b,radius,0)
 }
 column(p,d,h,s,w,dy,l){
  if(dy<.71||w>.88||l>.88||w<.061||l<.061)return;
  this.box(p.x+p.rx*d+p.fx*s,p.y+h,p.z+p.rz*d+p.fz*s,p.h,w,l,dy,'column')
 }
 // Groups with a walk-through opening never enter this path. Simple plans
 // get one oriented box. Concave or skew plans keep their actual perimeter
 // as narrow boxes so a courtyard never acquires an invisible fourth side.
 lowHouse(id,poly,foot,roof,perimeter=false){
  this.houseIds.add(id);
  const put=(x,z,h,w,l)=>{
   const y=this.background?foot:this.world.contactGround(x,z,this.world.route.past(x,z));
   const base=Number.isFinite(y)?y:foot;
   const c=Math.abs(Math.cos(h)),s=Math.abs(Math.sin(h));
   const dx=(c*w+s*l)*.5,dz=(s*w+c*l)*.5;
   this.add({kind:'box',source:id,x,z,h,wid:w,len:l,minY:base,maxY:base+2,
    low:true,foot,roof,distant:!!this.background},x-dx,z-dz,x+dx,z+dz)
  };
  if(!perimeter&&poly.length===4){
   const [x,z]=poly[0],dx=poly[1][0]-x,dz=poly[1][1]-z,w=Math.hypot(dx,dz);
   if(w>.2){
    const c=dx/w,s=dz/w;
    const project=([u,v])=>[(u-x)*c+(v-z)*s,(u-x)*s-(v-z)*c];
    const [a,b]=project(poly[2]),[e,f]=project(poly[3]);
    if(Math.max(Math.abs(a-w),Math.abs(e),Math.abs(f-b))<.095&&Math.abs(b)>.2){
     const u=(w+a+e)*.25,v=(b+f)*.25;
     put(x+c*u+s*v,z+s*u-c*v,Math.atan2(s,c),(w+a-e)*.5,Math.abs(b+f)*.5);
     return
    }
   }
  }
  for(let j=0;j<poly.length;j++){
   const [x,z]=poly[j],[u,v]=poly[(j+1)%poly.length],w=Math.hypot(u-x,v-z);
   if(w>.025)put((x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),w+.055,.087)
  }
 }
 house(id,poly,y,height){
  if(farPlans.has(id))return this.lowHouse(id,poly,y,y+height);
  this.houseIds.add(id);
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length];
   this.edge([x,y,z],[u,y,v],.055,height,id)
  }
 }
 // POIs are purposely excluded from the OSM house tiles. Intersect their
 // actual world-space meshes at bumper height. This leaves the gate arch
 // open, follows the hotel wings and does not wall off open courtyards.
 landmark(group,id){
  group.updateWorldMatrix(true,true);
  // Sector-owned pedestrian-only fixtures share the exact landmark matrix.
  // Never publish them as ROAD or TREAD faces for wheels.
  const boarding=id==='ferris'&&group.userData.boardingFoot;
  if(boarding){
   const m=group.matrixWorld.elements;
   this.ferrisFoot={x:m[12],y:m[13],z:m[14],c:m[0],s:m[8],
     pads:boarding.pads,rails:boarding.rails,joins:boarding.joins}
  }
  const level=group.position.y+.72;
  group.traverse(o=>{
   const mesh=o.geometry;
   if(!mesh||!mesh.index)return;
   const m=o.matrixWorld.elements,coords=mesh.attributes.position.array,indices=mesh.index.array;
   const y=k=>coords[k]*m[1]+coords[k+1]*m[5]+coords[k+2]*m[9]+m[13];
   const cut=(a,b,u,v)=>{
    const t=(level-u)/(v-u);
    const x=coords[a]+(coords[b]-coords[a])*t;
    const z=coords[a+2]+(coords[b+2]-coords[a+2])*t;
    const h=coords[a+1]+(coords[b+1]-coords[a+1])*t;
    return [x*m[0]+h*m[4]+z*m[8]+m[12],level-9,x*m[2]+h*m[6]+z*m[10]+m[14]]
   };
   for(let j=0;j<indices.length;j+=3){
    const a=3*indices[j],b=3*indices[j+1],c=3*indices[j+2];
    const u=y(a),v=y(b),w=y(c),ab=(u<level)!==(v<level),bc=(v<level)!==(w<level);
    if(!ab&&!bc)continue;
    const A=ab?cut(a,b,u,v):cut(a,c,u,w),B=bc?cut(b,c,v,w):cut(a,c,u,w);
    this.edge(A,B,.048,18,id)
   }
  })
 }
 // Architectural additions such as a projecting glass lobby and market
 // stalls can extend past mapped footprints. Index vertical wall panels
 // only, excluding ornamental trim and upper floors.
 facades(p,ids,m,start=0,risers=null){
  const y=m?m[13]:0;
  // Both triangles of a vertical panel often sample the same midpoint.
  // Reuse only the terrain query within this mesh, never the wall decision.
  let lastX,lastZ,ground;
  for(let i=start;i<ids.length;i+=3){
   const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2];
   const lo=Math.min(p[a+1],p[b+1],p[c+1])+y;
   const hi=Math.max(p[a+1],p[b+1],p[c+1])+y;
   if(hi-lo<1.46)continue;
   const dx=p[b]-p[a],dz=p[b+2]-p[a+2],ux=p[c]-p[a],uz=p[c+2]-p[a+2];
   if(Math.abs(dx*uz-ux*dz)>.002)continue;
   const n=dx*dx+dz*dz>ux*ux+uz*uz?b:c;
   if((p[n]-p[a])**2+(p[n+2]-p[a+2])**2<1.45)continue;
   const x=p[a]+(m?m[12]:0),z=p[a+2]+(m?m[14]:0);
   const u=p[n]+(m?m[12]:0),v=p[n+2]+(m?m[14]:0);
   const mx=.5*(x+u),mz=.5*(z+v);
   if(!Object.is(mx,lastX)||!Object.is(mz,lastZ)){
    const q=this.world.route.past(mx,mz);
    ground=q.dist>145?null:this.world.ground(mx,mz,q);
    lastX=mx;lastZ=mz
   }
   if(ground===null||lo>ground+1.66||hi<ground+.16)continue;
   this.edge([x,lo,z],[u,lo,v],.045,hi-lo-(risers?.has(i)?.045:0),'facade')
  }
 }
 additions(b,group){
  for(const a of [b.solid,b.concrete,b.brick,b.glass])if(a)this.facades(a.pos,a.idx,null,a.firstFacade??a.idx.length,a.risers);
  group.updateWorldMatrix(true,true);
  group.traverse(o=>{
   const g=o.geometry;
   // A cutout crown is two or three flat cards several metres wide.
   // Their crossed planes are never walls. The real trunk owns its post.
   if(!g?.index||!o.castShadow||o.name.includes('LOD')||o.material===this.world.mats?.tree)return;
   const m=o.matrixWorld.elements;
   if(m[0]!==1||m[5]!==1||m[10]!==1)return;
   this.facades(g.attributes.position.array,g.index.array,m)
  })
 }
 streetObjects(group,b){
  // The park builder emits one oriented shadow quad per actual car. Its
  // extents include falloff, so undo those two scale factors for the body.
  group.traverse(o=>{
   const frame=o.userData.contactFrame;
   if(frame&&o.geometry?.index){
    const src=o.geometry.attributes.position.array,pos=new Float64Array(src.length);
    for(let i=0;i<src.length;i+=3){
     pos[i]=src[i]+frame[0];pos[i+1]=src[i+1]+frame[1];pos[i+2]=src[i+2]+frame[2]
    }
    this.triangles({pos,idx:o.geometry.index.array},frame[3]==='road'?ROAD:frame[3]==='gravel'?GRAVEL:SIDEWALK);
    delete o.userData.contactFrame
   }
   const fixtures=o.userData.fixtures;
   if(fixtures){
    for(const [type,...args] of fixtures){
     if(type==='walk'||type==='tread')this.triangles({pos:args[0],idx:[0,1,2,0,2,3]},type==='tread'?TREAD:SIDEWALK);
     else if(type==='light')b.bulbs?.push(args);
     else if(type==='box')this.box(...args);
     else if(type==='circle')this.circle(...args)
    }
    delete o.userData.fixtures
   }
   if(o.name!=='Street · shade')return;
   const p=o.geometry.attributes.position.array,roofs=o.userData.parkedRoofY;
   for(let i=0;i+11<p.length;i+=12){
    const dx=p[i+6]-p[i+3],dz=p[i+8]-p[i+5];
    const len=Math.hypot(dx,dz)/1.216;
    const wid=Math.hypot(p[i+3]-p[i],p[i+5]-p[i+2])/1.49;
    const x=(p[i]+p[i+6])*.5,y=(p[i+1]+p[i+7])*.5,z=(p[i+2]+p[i+8])*.5;
    // The projected shade supplies the unchanged plan. Its length is not
    // a roof height: use this parked variant's authored, tilted centre.
    const roof=roofs?.[i/12];
    this.box(x,y,z,Math.atan2(dx,-dz),wid,len,Number.isFinite(roof)?roof-y:len>4.8?2.12:1.55,'parked')
   }
   delete o.userData.parkedRoofY
  })
 }
 // A solid cap can also support tyres or feet. Reuse just that quad of
 // the visible batch. Do not feed vertical panels or hidden faces to it.
 curbTop(batch){
  // Only low curb tops explicitly clipped to the outside of the road.
  this.triangles(batch,TREAD,0,6,true)
 }
 stepTop(batch,start=batch.idx.length-36){
  this.triangles(batch,TREAD,start,start+6)
 }
 roadQuad(batch,raised=false){this.triangles(batch,ROAD,0,batch.idx.length,raised)}
 walkQuad(batch,start=batch.idx.length-6,raised=false){
  this.triangles(batch,SIDEWALK,start,start+6,raised)
 }
 // Road batter is ground, never a new asphalt lane or a solid vertical obstacle.
 soilTop(batch,start){this.triangles(batch,FILL,start,start+6)}
 // A grounded loose shoulder can cover an existing lower gravel face.
 // This explicit opt-in keeps ordinary earth, roads and gravel precedence.
 groundedLooseTop(batch,start){this.triangles(batch,GRAVEL,start,start+6,false,true)}
 triangles(batch,type,start=0,end=batch?.idx.length,raised=false,grounded=false){
  if(!batch)return;
  const p=batch.pos,ids=batch.idx;
  for(let i=start;i<end;i+=3){
   const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2];
   const x=p[a],z=p[a+2],x2=p[b],z2=p[b+2],x3=p[c],z3=p[c+2];
   const ux=x2-x,uz=z2-z,vx=x3-x,vz=z3-z;
   const det=ux*vz-uz*vx;
   if(Math.abs(det)<.0006)continue;
   const lo=Math.min(x,x2,x3)-.39,hi=Math.max(x,x2,x3)+.39;
   const near=Math.min(z,z2,z3)-.39,far=Math.max(z,z2,z3)+.39;
   const face={x,z,type,lo,hi,near,far,y:p[a+1],
    y1:p[b+1]-p[a+1],y2:p[c+1]-p[a+1],
    a:vz/det,b:-vx/det,c:-uz/det,d:ux/det};
   if(raised)face.raised=true;
   if(grounded)face.grounded=true;
   if(batch.apronStart!==undefined&&i>=batch.apronStart)face.apron=true;
   this.indexBounds(lo,near,hi,far,'faces',face);
   this.faces++
  }
 }

}


// Distant coverage is streamed in independent 480 m regions. Store only
// ground plans and trunk axes in a coarse index. Instantiate the local
// colliders once, on a query close to a plan, never per rendered frame.
const BACK=64;
function forBackCells(x,z,u,v,fn){
 const a=Math.floor(x/BACK),b=Math.floor(u/BACK),c=Math.floor(z/BACK),d=Math.floor(v/BACK);
 for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)fn(i*KEY+j)
}
class BackgroundContacts{
 constructor(owner){
  this.owner=owner;this.bins=new Map();
  this.active=new ContactSector(owner.world,null);
  this.active.background=owner;
 }
 bin(k){
  let entry=this.bins.get(k);
  if(!entry)this.bins.set(k,entry={group:this,trees:[],houses:[]});
  return entry
 }
 tree(x,y,z,height){
  this.bin(Math.floor(x/BACK)*KEY+Math.floor(z/BACK)).trees.push(x,y,z,height)
 }
 house(id,rings,y,roof){
  let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity;
  for(const a of rings[0]){
   x=Math.min(x,a.x);z=Math.min(z,a.y);u=Math.max(u,a.x);v=Math.max(v,a.y)
  }
  const plan={id,rings,y,roof};
  forBackCells(x-.1,z-.1,u+.1,v+.1,k=>this.bin(k).houses.push(plan))
 }
 connect(){
  const pending=this.owner.pendingBack;this.owner.lastBack=null;
  for(const [k,bin] of this.bins){
   let set=pending.get(k);if(!set)pending.set(k,set=new Set());
   set.add(bin)
  }
 }
 activate(k,bin){
  const part=this.active;
  this.bins.delete(k);
  const a=bin.trees;
  for(let i=0;i<a.length;i+=4){
   const h=a[i+3];
   part.circle(a[i],a[i+1],a[i+2],Math.min(.32,.013*h),h,'far-tree')
  }
  for(const plan of bin.houses){
   const {rings,id,y,roof}=plan;
   if(!rings)continue;
   for(const ring of rings){
    const poly=ring.map(p=>[p.x,p.y]);
    part.lowHouse(id,poly,y-1.6,roof,rings.length!==1)
   }
   plan.rings=null
  }
 }
 dispose(){
  const pending=this.owner.pendingBack;
  for(const [k,bin] of this.bins){
   const set=pending.get(k);
   if(set){set.delete(bin);if(!set.size)pending.delete(k)}
  }
  this.bins.clear();this.owner.detach(this.active)
 }
}

export class TerrainContact{
 constructor(world){
  this.world=world;this.sectors=new Map();this.cells=new Map();this.visitId=0;
  this.pendingBack=new Map();this.lastBack=null;
  const route=world.route;
  route.contacts=this;route.freeDrive=Infinity;
  route.obstacles=(x,z,r,visit)=>this.near(x,z,r,visit);
 }
 background(){return new BackgroundContacts(this)}
 include(k,cell){
  let list=this.cells.get(k);if(!list)this.cells.set(k,list=[]);
  list.push(cell)
 }
 activateBack(x,z,r){
  const radius=r+.36;
  const a=Math.floor((x-radius)/BACK),b=Math.floor((x+radius)/BACK);
  const c=Math.floor((z-radius)/BACK),d=Math.floor((z+radius)/BACK);
  if(a===b&&c===d){
   const k=a*KEY+c;if(k===this.lastBack)return;
   this.lastBack=k
  }
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
   const k=i*KEY+j,set=this.pendingBack.get(k);
   if(!set)continue;
   this.pendingBack.delete(k);
   for(const bin of set)bin.group.activate(k,bin)
  }
 }
 begin(index,b){
  const part=new ContactSector(this.world,index);
  for(const layer of [b.metal,b.concrete,b.solid])if(layer)layer.contact=part;
  if(index===30){
    // Labour stele: the moulded bronze skirt overhangs a narrow stone foot.
    // The old single 5.2 m post blocked the open air below it. Shapes are
    // created once for this sector only, in the same frame as skirt()/tower().
    const axis=-.415,facets=9,half=Math.PI/facets;
    const rect=(y,h,w,d)=>part.box(steleX,steleY+y,steleZ,-axis,w,d,h,'stele',0);
    rect(-.18,1.673,2.978,2.709);
    const skirt=(lo,hi,r)=>{
     const halfWidth=r*Math.sin(half)+.045,depth=r*Math.cos(half)+.065;
     // Each rectangle spans one facet back to the middle. Their union is a
     // solid nonagon, not nine blocking spikes or an empty shell.
     for(let j=0;j<facets;j++){const a=axis+j*2*half;
      part.box(steleX+Math.sin(a)*depth*.5,steleY+lo,steleZ+Math.cos(a)*depth*.5,
       -a,halfWidth*2,depth,hi-lo,'stele',0)
     }
    };
    // Two bands bound the shallow taper with no per-frame mesh intersection.
    for(let i=0;i<2;i++)skirt(i?3.4175:1.36,1.397+(i+1)*2.0205,5.017-i*.377);
    // Airborne shoulder contacts use short enclosing discs. Keep separate
    // height ranges; the pole-merging path is only for continuous uprights.
    for(let i=0;i<4;i++){const r=4.264-i*.57425+.035,y=steleY+5.438+i*.1025;
     part.add({kind:'circle',source:'stele',x:steleX,z:steleZ,r,minY:y,maxY:y+.1025},
      steleX-r,steleZ-r,steleX+r,steleZ+r)
    }
    part.circle(steleX,steleY+5.319,steleZ,1.968,.581,'stele');
    for(let i=0;i<6;i++){const f=i/6;rect(5.847+i*4.191,4.191,
     2*(1.413-1.287*f+(i<2?.20:.07)),2*(1.042-.433*f+.07))}
  }
  for(const stop of fuelStops)if(stop.side<0&&Math.floor(stop.s/250)===index){
   for(const o of serviceObstacles(this.world.route,stop)){
    if(o.source===stop.shop)part.houseIds.add(stop.shop);
    part.box(o.x,o.y,o.z,o.h,o.wid,o.len,o.source==='pump'?4.83:5.7,o.source)
   }
  }
  return part
 }
 prepareRoads(part,b){
  if(part.roadsPrepared)return;
  part.roadsPrepared=true;
  // The mapped sidewalk at the north end of Vostsibugol is in tile 4.
  // Close the taper only while both paving rims and their common tip
  // are present. The same visible face feeds the contact mesh below.
  if(part.index===4){
   const {pos}=b.sidewalk;
   let left,right,tip;
   for(let i=0;i<pos.length;i+=3){
    const x=pos[i],z=pos[i+2];
    if(Math.abs(x+18332.495)<.002&&Math.abs(z+15105.965)<.002)left=pos.slice(i,i+3);
    if(Math.abs(x+18332.070)<.002){
     if(Math.abs(z+15108.790)<.002)right=pos.slice(i,i+3);
     if(Math.abs(z+15101.940)<.002)tip=pos.slice(i,i+3)
    }
   }
   if(left&&right&&tip){
    const t=(left[2]-right[2])/(tip[2]-right[2]);
    const rim=[right[0],right[1]+(tip[1]-right[1])*t,left[2]];
    b.sidewalk.tri(left,tip,rim,part.world.winter?0xe0e2e5:0xdedcda,[0,0,.109,1.032,.109,0])
   }
  }
  if(part.index===4)kirovApron(part,b);
  part.triangles(b.road,ROAD);part.triangles(b.sidewalk,SIDEWALK);part.triangles(b.gravel,GRAVEL);
  // Donskaya. Seal the measured seams under the two existing mouths.
  // Leave the median, stop line and traffic signal supports alone.
  if(part.index===22){
   const road=b.road,first=road.idx.length;
   const strip=rows=>{
    let last;
    for(const [s,l,r] of rows){
     const p=part.world.route.at(s);
     const row=[l,r].map(d=>[p.x+p.rx*d,p.y-.004,p.z+p.rz*d]);
     if(last)road.quad(last[0],last[1],row[1],row[0],part.world.winter?0xeef1f4:0xc4c5c6,[0,0,(r-l)/6.4,(s-last[2])/6.4],[0,1,0]);
     last=[...row,s]
    }
   };
   strip([[5600.9,-16.13,-16.098],[5602,-16.13,-16.094],[5608,-16.133,-16.094],
    [5610,-16.127,-16.094],[5612,-16.113,-16.094],[5614,-16.149,-16.094],
    [5616,-16.168,-16.094],[5618,-16.172,-16.094],[5622,-16.166,-16.094],
    [5624,-16.156,-16.094],[5628.25,-16.114,-16.094]]);
   strip([[5615,4.694,4.711],[5616,4.694,4.729],[5618,4.694,4.709]]);
   part.triangles(road,ROAD,first);
   // At the two curved lips give the raised walk priority over
   // sub-centimetre overlaps, as on the adjacent concrete surface.
   const corner=road.idx.length;
   strip([[5610.05,4.71,4.73],[5610.49,4.798,4.865],[5611,5.30,5.406],[5611.18,5.89,5.942]]);
   strip([[5617.77,5.78,5.82],[5617.85,5.402,5.515],[5618.17,5.095,5.14],[5618.39,4.883,4.922]]);
   part.triangles(road,SIDEWALK,corner)
  }
  if(part.index===18){bindLeftCaps(part,b,4590,4626);portalApron(part,b)}
  if(part.index===36)bindLeftCaps(part,b,9090,9102)
 }
 commit(part,b,group){
  const index=part.index;
  if(index<=53)part.additions(b,group);
  if(index<=41)registerDetails(part);
  part.streetObjects(group,b);
  this.prepareRoads(part,b);
  part.poles.clear();part.edges.clear();
  this.unload(index);
  for(const [k,cell] of part.map)this.include(k,cell);
  this.sectors.set(index,part)
 }
 // Add explicit render-matched detail after commit, without registering
 // the full decorative triangle/column stream. Existing cell arrays are
 // already shared; only new cell keys need to be attached to the index.
 extend(part,draw){
  const known=new Set(part.map.keys());draw();
  for(const [k,cell] of part.map)if(!known.has(k))this.include(k,cell);
 }
 unload(index){
  const part=this.sectors.get(index);if(!part)return;
  this.sectors.delete(index);this.detach(part)
 }
 detach(part){
  for(const [k,cell] of part.map){
   const list=this.cells.get(k);if(!list)continue;
   const i=list.indexOf(cell);
   if(i>=0)list.splice(i,1);
   if(!list.length)this.cells.delete(k)
  }
 }
 dispose(){
  this.cells.clear();this.pendingBack.clear();this.sectors.clear();
  const r=this.world.route;
  if(r.contacts===this){r.contacts=null;r.obstacles=null;r.freeDrive=0}
 }
 near(x,z,r,visit){
  if(this.pendingBack.size)this.activateBack(x,z,r);
  const extra=Math.max(0,r-CONTACT_PADDING),id=++this.visitId;
  const l=Math.floor((x-extra)/CELL),a=Math.floor((z-extra)/CELL);
  const u=Math.floor((x+extra)/CELL),b=Math.floor((z+extra)/CELL);
  for(let i=l;i<=u;i++)for(let j=a;j<=b;j++){
   const cells=this.cells.get(i*KEY+j);
   if(cells)for(const cell of cells)for(const o of cell.objects){
    if(o.seen===id||x+r<o.x0||x-r>o.x1||z+r<o.z0||z-r>o.z1)continue;
    o.seen=id;
    if(o.low){
     // A long facade can cross a grade. Resolve elevation at the closest
     // footprint point against the same streamed terrain as the tyres.
     const c=Math.cos(o.h),s=Math.sin(o.h),dx=x-o.x,dz=z-o.z;
     const u=Math.max(-o.wid*.5,Math.min(o.wid*.5,dx*c+dz*s));
     const v=Math.max(-o.len*.5,Math.min(o.len*.5,dx*s-dz*c));
     const px=o.x+u*c+v*s,pz=o.z+u*s-v*c;
     const ground=this.earth(px,pz,this.world.route.past(px,pz));
     // Do not block a hillside above an entirely buried wall, or empty
     // space underneath a raised mesh. Never test the upper storeys.
     const foot=o.distant&&o.foot>ground?Math.min(o.foot,this.world.route.terrain(px,pz)-1.4):o.foot;
     const floor=Math.max(ground,foot),top=Math.min(ground+2,o.roof);
     if(top<=floor)continue;
     o.minY=floor;o.maxY=top
    }
    visit(o)
   }
  }
 }
 // The existing Ferris boarding floor is fixed in sector 286. Query only
 // these visible pedestrian fixtures, not the general vehicle surface.
 // Pedestrian landing above the road at the left rail opening.
 landingGround(x,z,floor){
  const cells=this.cells.get(key(x,z));
  if(cells)for(const cell of cells)for(const t of cell.faces){
   if(t.type!==SIDEWALK||x<t.lo||x>t.hi||z<t.near||z>t.far)continue;
   const dx=x-t.x,dz=z-t.z,u=dx*t.a+dz*t.b,v=dx*t.c+dz*t.d;
   if(u<0||v<0||u+v>1)continue;
   const top=t.y+u*t.y1+v*t.y2;
   if(top>floor&&top-floor<.16)floor=top
  }
  return floor
 }
 ferrisGround(x,z){
  const q=this.sectors.get(286)?.ferrisFoot;
  if(!q||Math.abs(x-q.x)>13||Math.abs(z-q.z)>13)return null;
  const dx=x-q.x,dz=z-q.z,u=q.c*dx-q.s*dz,v=q.s*dx+q.c*dz;
  let y=-Infinity;
  for(const [a,h,b,w,d] of q.pads)
   if(Math.abs(u-a)<=w*.5&&Math.abs(v-b)<=d*.5)y=Math.max(y,h);
  for(const [sign,from,to,half,h] of q.joins)
   if(Math.abs(u)<=half&&v*sign>=from&&v*sign<=to)y=Math.max(y,h);
  return Number.isFinite(y)?q.y+y:null
 }
 ferrisRail(x,z,h,height){
  const q=this.sectors.get(286)?.ferrisFoot;
  if(!q||Math.abs(x-q.x)>13||Math.abs(z-q.z)>13)return false;
  const dx=x-q.x,dz=z-q.z,u=q.c*dx-q.s*dz,v=q.s*dx+q.c*dz,y=h-q.y;
  for(const [a,b,r] of q.rails){
   const lo=Math.min(a[1],b[1])-r*Math.sqrt(.75),hi=Math.max(a[1],b[1])+r*Math.sqrt(.75);
   if(hi<y+.21||lo>y+height)continue;
   const ex=b[0]-a[0],ez=b[2]-a[2];
   const t=Math.max(0,Math.min(1,((u-a[0])*ex+(v-a[2])*ez)/(ex*ex+ez*ez||1)));
   if((u-a[0]-ex*t)**2+(v-a[2]-ez*t)**2<(r+.23)**2)return true
  }
  return false
 }
 // Interpolate the same two triangles per 4 m cell as groundMesh. In
 // steep fields the continuous DEM alone can miss the tyres by 30 cm.
 earth(x,z,p){
  const i=Math.floor(x/160),j=Math.floor(z/160);
  const g=this.world.cells?.get(i+':'+j)?.obj?.geometry;
  if(!g)return this.world.contactGround?.(x,z,p)??this.world.ground(x,z,p);
  const a=g.attributes.position.array,u=x*.25-i*40,v=z*.25-j*40;
  const c=Math.floor(u),r=Math.floor(v),t=u-c,f=v-r,k=(41*r+c)*3+1;
  const left=a[k],right=a[k+3],lower=a[k+123],far=a[k+126];
  return t+f<=1?left+(right-left)*t+(lower-left)*f:
   far+(lower-far)*(1-t)+(right-far)*(1-f)
 }
 surface(x,z,p,w,base,referenceY){
  const s=p.s,d=p.d,left=w.l-d,right=d-w.edge,off=Math.max(left,right);
  const r=this.world.route;
  if((s>12017&&s<12214)||(s>15262&&s<15444)){
   const h=upperTractFloor(this.world,x,z,s,referenceY);
   if(h!==null)return {height:h,grip:r.winter?.374:.91-.18*r.wetness,roughness:r.winter?.147:.06,offroad:false};
  }
  if(gasAccess(s,d))return base;
  // The mapped spur, its turn uphill and the quay use their own mesh
  // heights. The tangent of the old finish is no longer a surface.
  const extension=s>=71696||s< -90;
  const highWalk=s>2770&&s<2975&&referenceY>p.y+3.45;
  const portal=s>=4584&&s<=4636,lower=portal&&lowerLane(x,z,p,w,referenceY);
  const sedova=s>5044&&s<5182&&d>w.c-w.split&&d<w.c;
  if(!extension&&off<-.39&&!highWalk&&!lower&&!sedova)return base;
  let y=-Infinity,tread=-Infinity,kind=0,nearWalk=false,nearStreet=false,curb=false,support;
  const cells=this.cells.get(key(x,z));
  if(cells)for(const cell of cells)for(const t of cell.faces){
   if(x<t.lo||x>t.hi||z<t.near||z>t.far)continue;
   if(t.type===SIDEWALK)nearWalk=true;else if(t.type===ROAD)nearStreet=true;
   if(t.type<kind)continue;
   const dx=x-t.x,dz=z-t.z,u=dx*t.a+dz*t.b,v=dx*t.c+dz*t.d;
   const eps=t.type===FILL?1e-8:.0002;
   if(u< -eps||v< -eps||u+v>1+eps)continue;
   let height=t.y+u*t.y1+v*t.y2;
   if(t.grounded)height=Math.max(height,this.earth(x,z,p));
   if(portal&&off<2.84&&(lower?height>p.y-3:height<p.y-3))continue;
   // A vehicle arriving beneath the separate bridge does not teleport
   // to the upper deck. An arriving tyre / descending body keeps the floor.
   if(t.raised&&Number.isFinite(referenceY)&&height>referenceY+1.15)continue;
   // A mapped side street may extend under a staircase. Use the actual
   // top at the visitor's level, never hoist traffic onto a higher flight.
   if(t.type===TREAD){
    // A marked curb also supports unseeded ground queries. Ordinary
    // stair treads still require a previous height to select a flight.
    if(Number.isFinite(referenceY)?height<=referenceY+.54:t.raised){
     tread=Math.max(tread,height);
     if(t.raised&&off>0)curb=true
    }
    continue
   }
   if(height>referenceY+1.5&&s>10850&&s<11320)continue;
   if(t.type>kind||height>y){kind=t.type;y=height;support=t}
  }
  if(!extension&&!lower&&!sedova&&off<=.004&&!curb&&!(highWalk&&tread>base.height+3.45)){
   base.nearCurb=nearWalk||off>-.34&&isTown(s);
   return base
  }
  if(!kind){
   const street=this.world.distant?.streetAt?.(x,z);
   if(street){kind=street.mark===244?ROAD:GRAVEL;y=street.height??this.earth(x,z,p)}
   else y=sedova?p.y-.041:this.earth(x,z,p);
  }
  else if(kind===FILL)y=Math.max(y,this.earth(x,z,p));
  if(tread>y){kind=SIDEWALK;y=tread}
  if(s>7510&&s<7700)y=ringLevel(x,z,y);
  if(kind===ROAD&&d<0&&off<1.33&&(s>7410&&s<7490||s>7850&&s<7954)){
   // Blend the through-lane millimetre texture noise into the road
   // triangles over 1.33 metres. Keep curbs intact.
   const t=Math.max(0,off)/1.33;
   const bare=p.y+gradeNoise(x,z,s)*(r.winter?1.8:1);
   y=bare+(y-bare)*t*t*(3-2*t)
  }
  // Gorkogo forecourt. Only reclassify the winning visible asphalt face.
  // Never promote it over a parking fan or a stair, or change the support Y.
  if(kind===GRAVEL&&support?.apron&&x>=23007.6&&x<=23044.5)kind=ROAD;
  const paved=kind===ROAD,concrete=kind===SIDEWALK,loose=kind===GRAVEL;
  const nearCurb=nearWalk&&(nearStreet||!concrete)||!lower&&off<.37&&isTown(s);
  const grip=r.winter?(paved?.374:concrete?.315:loose?.273:.229)-.029*r.snowfall:
   (paved?.91:concrete?.78:loose?.61:.52)-r.wetness*(paved?.18:concrete?.21:.152);
  // Resolve the actual support first; decks above water keep their road
  // traction. Wet beds and frozen surfaces use the visible body's level.
  const zone=y<MAX_WATER_LEVEL?waterAt(r,p,x,z,25):null;
  const waterDepth=zone?Math.max(0,zone.level-y):0;
  if(waterDepth&&zone.frozen)return {height:zone.level,waterDepth:0,grip:.134,roughness:.08,offroad:true};
  if(waterDepth>.12)return {height:y,waterDepth,grip:Math.min(.33,grip),roughness:.33,offroad:true};
  return {height:y,waterDepth,grip,roughness:paved?.061:concrete?.143:loose?.48:.76,nearCurb,offroad:!paved&&!concrete}
 }
}
