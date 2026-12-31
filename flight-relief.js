// Distant land for the bench film only. Heights are the game's existing
// 48 m DEM, not new surveyed village geometry. The shoreline, drivable
// meshes and collisions remain owned by the detailed scene.
import * as T from 'three';
import {villageRoad} from './port-road.js';
import {portPlots} from './geo/port-plots.js';
import {desktopTier} from './desktop-quality.js';
import {smooth,rng} from './route.js';
import {Batch} from './mesh.js';

const X=23088,Z=34368;
const bbox=poly=>{let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
 for(let i=0;i<poly.length;i+=2){a=Math.min(a,poly[i]);b=Math.min(b,poly[i+1]);c=Math.max(c,poly[i]);d=Math.max(d,poly[i+1])}return [a,b,c,d]};
const plots=portPlots.map(row=>bbox(row[3]));
const clamp=n=>Math.min(1,Math.max(0,n));
const lerp=(a,b,t)=>a+(b-a)*t;
function line(path){
 return path.slice(1).map((b,i)=>{const a=path[i],x=b.x-a.x,z=b.z-a.z;return [a.x,a.z,x,z,1/(x*x+z*z||1)]})
}
function corridor(route){
 const shore=[];
 for(let s=67600;s<71664;s+=60)shore.push(route.at(s));
 shore.push(route.at(71664),route.at(71827,-2.7),route.at(72050,-4.9));
 const spans=[...line(shore),...line(villageRoad.map(([s,d])=>route.at(s,d)))];
 return (x,z)=>{
  let min=220*220;
  for(const [a,b,u,v,k] of spans){
   if(Math.abs(x-a)>400||Math.abs(z-b)>400)continue;
   const dx=x-a,dz=z-b,f=clamp((dx*u+dz*v)*k);
   min=Math.min(min,(dx-u*f)**2+(dz-v*f)**2)
  }
  for(const [a,b,c,d] of plots){
   const dx=Math.max(0,a-x,x-c),dz=Math.max(0,b-z,z-d);min=Math.min(min,dx*dx+dz*dz)
  }
  return Math.sqrt(min)
 }
}
function knots(outer,dense){
 const a=[0];for(let n=0;n<outer;){n+=n<620?dense:n<1300?48:96;a.push(n)}return a.slice(1).reverse().map(v=>-v).concat(a)
}
// Use the dry-land grid as a continuous rendering mesh; the authored near
// bank remains on top around streets, the steps, the grove and the hotel.
// The original DEM has open-water shore cells several metres above zero:
// sink that fringe under the real water rather than synthesising dry land.
function* buildFlightRelief(world,group){
 const route=world.route,offset=corridor(route),winter=world.winter,small=world.mobile||desktopTier===2;
 const xs=knots(4080,small?32:24).map(v=>X+v),zs=knots(4080,small?32:24).map(v=>Z+v).filter(z=>z<Z+1280);
 const grade=(x,z)=>{
  const raw=route.terrain(x,z),reach=Math.hypot(x-X,z-Z);
  const close=1-smooth(reach,460,820),d=close?offset(x,z):220;
  const inland=smooth(raw,5,39);
  // Match the near world’s +9m wooded upland bias immediately outside
  // its detail grid, then return to the source datum in the far hills.
  const dem=raw-8*(1-inland)+(10.8*(1-smooth(reach,600,1100)))*inland;
  const keep=close*(1-smooth(d,31,132+19*Math.sin(x*.019+z*.007)+11*Math.cos(z*.035-.012*x)));
  return {h:lerp(dem,Math.min(-8,dem),keep),keep,raw,d,reach}
 };
 const pos=[],norm=[],rgb=[],uv=[],idx=[],rows=[];let minY=Infinity,maxY=-Infinity;
 for(let j=0;j<zs.length;j++){if(j%2===0)yield;const row=[];rows.push(row);
  for(let i=0;i<xs.length;i++){
   const x=xs[i],z=zs[j],{h,raw}=grade(x,z);row.push(h);minY=Math.min(minY,h);maxY=Math.max(maxY,h);pos.push(x,h,z);uv.push(x/9,z/9);
   // Broken canopy colour follows the slopes, not a row of identical
   // trees. Actual photographic foliage cards supply the near silhouettes.
   const band=.5+.24*Math.sin(x*.021+z*.009)+.16*Math.sin(z*.038-x*.006)+.09*Math.sin(x*.062+z*.047);
   const woodland=smooth(raw,12,72),t=woodland*(.5+.45*band);
   if(winter)rgb.push(lerp(.83,.27,t),lerp(.90,.36,t),lerp(.99,.42,t));
   else rgb.push(lerp(.76,.33,t),lerp(1.02,.58,t),lerp(.71,.41,t));
   if(i&&j){const a=(j-1)*xs.length+i-1,b=a+1,c=a+xs.length,d=c+1;
    // Do not even submit lake floor where all 4 corners are submerged.
    if(Math.max(rows[j-1][i-1],rows[j-1][i],row[i-1],h)>-.6)idx.push(a,c,b,b,c,d)
   }
  }
 }
 // Smooth finite-difference normals on the same variable-pitch surface.
 // Yield while calculating them too: computing every triangle normal at
 // once is measurable on a cold integrated-graphics laptop.
 for(let j=0;j<zs.length;j++){if(j%3===0)yield;
  const j0=Math.max(0,j-1),j1=Math.min(zs.length-1,j+1);
  for(let i=0;i<xs.length;i++){
   const i0=Math.max(0,i-1),i1=Math.min(xs.length-1,i+1);
   const dx=-(rows[j][i1]-rows[j][i0])/(xs[i1]-xs[i0]),dz=-(rows[j1][i]-rows[j0][i])/(zs[j1]-zs[j0]);
   const len=1/Math.hypot(dx,1,dz);norm.push(dx*len,len,dz*len)
  }
 }
 yield;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 geo.boundingBox=new T.Box3(new T.Vector3(xs[0],minY,zs[0]),new T.Vector3(xs.at(-1),maxY,zs.at(-1)));
 geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
 // Use the ordinary turf/foliage textures, scene lighting and day/night.
 // Terrain beyond local tiles needs softer atmospheric extinction, as in
 // the main route’s distant DEM. Keep dense fog and storms dense.
 const material=source=>{const m=source.clone();m.onBeforeCompile=shader=>{
  source.onBeforeCompile(shader);
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`
#ifdef USE_FOG
 #ifdef FOG_EXP2
  float air=1.-smoothstep(.0024,.0055,fogDensity);
  float path=max(0.,vFogDepth-.43*max(vFogDepth-375.,0.)*air);
  float amount=1.-exp(-fogDensity*fogDensity*path*path);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,amount);
 #else
  #include <fog_fragment>
 #endif
#endif`);
 };m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-shore-flight-air-v1';return m};
 
 const ground=new T.Mesh(geo,material(world.mats.turf));ground.name='Flight DEM';group.add(ground);
 const crowns=new Batch(),random=rng(613224),count=small?1250:desktopTier===1?2050:3000;
 // Interpolate exactly the submitted triangles so roots stay on the slope.
 function cell(arr,v){let a=0,b=arr.length-1;while(b-a>1){let m=(a+b)>>1;if(arr[m]<=v)a=m;else b=m}return a}
 function skin(x,z){
  const i=cell(xs,x),j=cell(zs,z),u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
  const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i],d=rows[j+1][i+1];
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
 }
 const nearCount=small?950:desktopTier===1?1500:2100;
 for(let n=0;n<count+nearCount;n++){
  if(n%96===0)yield;
  // Extra sampling only on the backdrop directly behind the hotel and
  // the wheel, where the gull sees individual crowns. Broad irregular
  // groves, not rows, with an open margin around the village streets.
  const near=n>=count;
  const x=near?X-690+random()*1250:X+(random()*2-1)*1420,z=near?Z-730+random()*680:Z-1320+random()*1530;
  const h=skin(x,z);if(h<16)continue;
  const local=Math.hypot(x-X,z-Z);
  if(local<830&&offset(x,z)<(near?52:115))continue;
  const density=.46+.23*Math.sin(x*.024+z*.009)+.16*Math.cos(z*.035-.007*x);
  if(random()>density)continue;
  const height=(near?13:11)+random()*13,w=height*(.26+.1*random()),ang=Math.PI*random(),u=(random()*.999*3|0)/3,v=0;
  const tone=.75+.2*random(),col={r:tone*.94,g:tone,b:tone*(winter?1.06:.92)};
  for(let k=0;k<2;k++){
   const a=ang+k*Math.PI*.5,dx=Math.sin(a)*w,dz=Math.cos(a)*w;
   crowns.quad([x-dx,h-.55,z-dz],[x+dx,h-.55,z+dz],[x+dx,h+height,z+dz],[x-dx,h+height,z-dz],col,[u+.002,v+.007,u+.331,v+.496],[0,1,0],.46)
  }
 }
 yield;
 const trees=crowns.emit(group,material(world.mats.tree),false,false);trees.name='Flight canopy';
 // A single geometry and atlas draw each. No shadows, physics, frame loop,
 // external files or persistent allocations after leaving the film.
}
export function makeFlightRelief(world){
 const group=new T.Group();group.name='Listvyanka flight relief';
 const work=buildFlightRelief(world,group);let ready=false;
 return {group,get ready(){return ready},step(){
  if(ready)return;
  // Use the time already spent seated. No new load jobs, timers, idle
  // promises or callbacks to outlive a skip. Bound each step in low FPS.
  const start=performance.now();let n=0;
  do{ready=work.next().done}while(!ready&&++n<4&&performance.now()-start<1.6);
 },dispose(){ready=true;work.return();group.removeFromParent();for(const m of group.children){m.geometry.dispose();m.material.dispose()}}}
}