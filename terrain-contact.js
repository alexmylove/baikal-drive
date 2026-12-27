// Collision data lives and dies with the same streamed sectors as the
// render meshes. Every lookup is in world metres, including the independent
// alignment and height of the returning carriageway on the Baikal tract.
import {isTown,gasAccess} from './route.js';
import {upperTractFloor} from './tract-spans.js';
import {fuelStops,serviceObstacles} from './fuel-stops.js';
import {ringLevel,steleX,steleZ,steleY} from './landmarks-ring-level.js';

const CELL=12, KEY=1e5, CONTACT_PADDING=3.25;
const ROAD=3,SIDEWALK=2,GRAVEL=1;
const key=(x,z)=>Math.floor(x/CELL)*KEY+Math.floor(z/CELL);
const q=x=>Math.round(x*5);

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
   if(!cell){cell={faces:[],objects:[]};this.map.set(k,cell)}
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
  const k=q(x)*1e6+q(z),prev=this.poles.get(k);
  if(prev&&prev.maxY>y-.5&&prev.minY<y+h+.5){
   prev.minY=Math.min(y,prev.minY);prev.maxY=Math.max(y+h,prev.maxY);
   return
  }
  const o={kind:'circle',source,x,z,r,minY:y-.03,maxY:y+h};
  this.poles.set(k,o);this.add(o,x-r,z-r,x+r,z+r);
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
 box(x,y,z,h,wid,len,height,source){
  const c=Math.abs(Math.cos(h)),s=Math.abs(Math.sin(h));
  const dx=(c*wid+s*len)*.5,dz=(s*wid+c*len)*.5;
  this.add({kind:'box',source,x,z,h,wid,len,minY:y-.18,maxY:y+height},x-dx,z-dz,x+dx,z+dz)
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
 house(id,poly,y,height){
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
 facades(p,ids,m,start=0){
  const y=m?m[13]:0;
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
   const q=this.world.route.past(.5*(x+u),.5*(z+v));
   if(q.dist>145)continue;
   const ground=this.world.ground(.5*(x+u),.5*(z+v),q);
   if(lo>ground+1.66||hi<ground+.16)continue;
   this.edge([x,lo,z],[u,lo,v],.045,hi-lo,'facade')
  }
 }
 additions(b,group){
  for(const a of [b.solid,b.concrete,b.brick,b.glass])if(a)this.facades(a.pos,a.idx,null,a.firstFacade??a.idx.length);
  group.updateWorldMatrix(true,true);
  group.traverse(o=>{
   const g=o.geometry;
   if(!g?.index||!o.castShadow||o.name.includes('LOD'))return;
   const m=o.matrixWorld.elements;
   if(m[0]!==1||m[5]!==1||m[10]!==1)return;
   this.facades(g.attributes.position.array,g.index.array,m)
  })
 }
 parked(group){
  // The park builder emits one oriented shadow quad per actual car. Its
  // extents include falloff, so undo those two scale factors for the body.
  group.traverse(o=>{
   if(o.name!=='Street · shade')return;
   const p=o.geometry.attributes.position.array;
   for(let i=0;i+11<p.length;i+=12){
    const dx=p[i+6]-p[i+3],dz=p[i+8]-p[i+5];
    const len=Math.hypot(dx,dz)/1.216;
    const wid=Math.hypot(p[i+3]-p[i],p[i+5]-p[i+2])/1.49;
    const x=(p[i]+p[i+6])*.5,y=(p[i+1]+p[i+7])*.5,z=(p[i+2]+p[i+8])*.5;
    this.box(x,y,z,Math.atan2(dx,-dz),wid,len,len>4.8?2.12:1.55,'parked')
   }
  })
 }
 triangles(batch,type){
  if(!batch)return;
  const p=batch.pos,ids=batch.idx;
  for(let i=0;i<ids.length;i+=3){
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
   this.indexBounds(lo,near,hi,far,'faces',face);
   this.faces++
  }
 }

}

export class TerrainContact{
 constructor(world){
  this.world=world;this.sectors=new Map();this.cells=new Map();this.visitId=0;
  const route=world.route;
  route.contacts=this;route.freeDrive=Infinity;
  route.obstacles=(x,z,r,visit)=>this.near(x,z,r,visit);
 }
 begin(index,b){
  const part=new ContactSector(this.world,index);
  for(const layer of [b.metal,b.concrete,b.solid])if(layer)layer.contact=part;
  if(index===30)part.circle(steleX,steleY-5,steleZ,5.2,45,'stele');
  for(const stop of fuelStops)if(stop.side<0&&Math.floor(stop.s/250)===index){
   for(const o of serviceObstacles(this.world.route,stop)){
    if(o.source===stop.shop)part.houseIds.add(stop.shop);
    part.box(o.x,o.y,o.z,o.h,o.wid,o.len,o.source==='pump'?4.83:5.7,o.source)
   }
  }
  return part
 }
 commit(part,b,group){
  const index=part.index;
  if(index<=53)part.additions(b,group);
  part.parked(group);
  part.triangles(b.road,ROAD);part.triangles(b.sidewalk,SIDEWALK);part.triangles(b.gravel,GRAVEL);
  part.poles.clear();part.edges.clear();
  this.unload(index);
  for(const [k,cell] of part.map){
   let list=this.cells.get(k);if(!list)this.cells.set(k,list=[]);
   list.push(cell)
  }
  this.sectors.set(index,part)
 }
 // Add explicit render-matched detail after commit, without registering
 // the full decorative triangle/column stream. Existing cell arrays are
 // already shared; only new cell keys need to be attached to the index.
 extend(part,draw){
  const known=new Set(part.map.keys());draw();
  for(const [k,cell] of part.map)if(!known.has(k)){
   let list=this.cells.get(k);if(!list)this.cells.set(k,list=[]);list.push(cell)
  }
 }
 unload(index){
  const part=this.sectors.get(index);if(!part)return;
  for(const [k,cell] of part.map){
   const list=this.cells.get(k);if(!list)continue;
   const i=list.indexOf(cell);
   if(i>=0)list.splice(i,1);
   if(!list.length)this.cells.delete(k)
  }
  this.sectors.delete(index)
 }
 dispose(){
  this.cells.clear();this.sectors.clear();
  const r=this.world.route;
  if(r.contacts===this){r.contacts=null;r.obstacles=null;r.freeDrive=0}
 }
 near(x,z,r,visit){
  const extra=Math.max(0,r-CONTACT_PADDING),id=++this.visitId;
  const l=Math.floor((x-extra)/CELL),a=Math.floor((z-extra)/CELL);
  const u=Math.floor((x+extra)/CELL),b=Math.floor((z+extra)/CELL);
  for(let i=l;i<=u;i++)for(let j=a;j<=b;j++){
   const cells=this.cells.get(i*KEY+j);
   if(cells)for(const cell of cells)for(const o of cell.objects){
    if(o.seen===id||x+r<o.x0||x-r>o.x1||z+r<o.z0||z-r>o.z1)continue;
    o.seen=id;visit(o)
   }
  }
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
  if(!extension&&off<-.39)return base;
  let y=-Infinity,kind=0,nearWalk=false,nearStreet=false;
  const cells=this.cells.get(key(x,z));
  if(cells)for(const cell of cells)for(const t of cell.faces){
   if(x<t.lo||x>t.hi||z<t.near||z>t.far)continue;
   if(t.type===SIDEWALK)nearWalk=true;else if(t.type===ROAD)nearStreet=true;
   if(t.type<kind)continue;
   const dx=x-t.x,dz=z-t.z,u=dx*t.a+dz*t.b,v=dx*t.c+dz*t.d;
   if(u<-.0002||v<-.0002||u+v>1.0002)continue;
   const height=t.y+u*t.y1+v*t.y2;
   if(height>referenceY+1.5&&s>10850&&s<11320)continue;
   if(t.type>kind||height>y){kind=t.type;y=height}
  }
  if(!extension&&off<=.004){
   base.nearCurb=nearWalk||off>-.34&&isTown(s);
   return base
  }
  if(!kind)y=this.earth(x,z,p);
  if(s>7510&&s<7700)y=ringLevel(x,z,y);
  const paved=kind===ROAD,concrete=kind===SIDEWALK,loose=kind===GRAVEL;
  const nearCurb=nearWalk&&(nearStreet||!concrete)||off<.37&&isTown(s);
  const grip=r.winter?(paved?.374:concrete?.315:loose?.273:.229)-.029*r.snowfall:
   (paved?.91:concrete?.78:loose?.61:.52)-r.wetness*(paved?.18:concrete?.21:.152);
  // Listvyanka: the painted lake is a plane at y=0, whereas its DEM
  // is a submerged lake bed. Use shallow-water support only on the lake
  // side of the surveyed bank; never move piers or the asphalt above it.
  const waterDepth=s>=64420&&d>Math.max(4,p.bank-25)?Math.max(0,-y):0;
  if(waterDepth)y=Math.max(y,-.11);
  return {height:y,waterDepth,grip,roughness:paved?.061:concrete?.143:loose?.48:.76,nearCurb,offroad:!paved&&!concrete}
 }
}
