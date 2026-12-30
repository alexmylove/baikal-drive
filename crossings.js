import * as T from 'three';
import {isRetained} from './landmarks-shore-level.js';
import {axis,at,raise,Batch} from './mesh.js';
import {entries} from './geo/entries.js';
import {width,clamp,smooth,mix,isTown} from './route.js';
import {otherRoad} from './tract-world.js';

const nearby=Array.from({length:287},(_,i)=>entries.filter(e=>e[0]>=250*i-65&&e[0]<(i+1)*250+65));
export const openings=i=>nearby[i]||[];
export function exitNear(s,side,offset=0,padding=2.2){
 // One continuous paved opening between the two OSM directions.
 if(side>0&&(s>=5064&&s<=5088||s>=5126&&s<=5196))return true;
 if(side<0&&(s>=910&&s<972||s>=1236&&s<1326))return true;
 const list=nearby[clamp(Math.floor(s/250),0,286)];
 return list.some(([k,sign,half,t])=>side===sign&&Math.abs(s-k-clamp(t/Math.sqrt(1-t*t),-2.2,2.2)*offset)<half+padding);
}

const loaded=new Map(),streetWindow=6;
export async function streetFile(i){
 if(!loaded.has(i)){
  if(globalThis.document?.documentElement?.hasAttribute?.('data-mobile')&&loaded.size>=streetWindow)loaded.delete(loaded.keys().next().value);
  const src=new URL('geo/streets/'+String(i).padStart(3,'0')+'.bin',import.meta.url);
  if(i===15)src.search='?v=r14';
  const task=fetch(src).then(res=>{if(!res.ok)throw Error('Не загружены улицы '+i);return res.arrayBuffer()});
  loaded.set(i,task);task.catch(()=>{if(loaded.get(i)===task)loaded.delete(i)})
 }
 return loaded.get(i)
}

const up=[0,1,0];
export function pavingLevel(world,x,z,p){
 p=p||world.route.past(x,z);
 const city=isTown(p.s),lo=city?20:10;
 // The port road now has a graded, driveable surface of its own.
 if(p.s>71694&&p.d> -16&&p.d<10)return world.ground(x,z,p)-.34;
 // Fade into the same sampled terrain as the grass mesh, out of sight of the kerb.
 if(p.s>64500&&p.d>5.3)return mix(p.y+.015,world.ground(x,z,p)+.125,smooth(p.d,5.3,8.5));
 const t=smooth(p.dist,lo,lo+(city?16:9));
 const level=t===0?p.y+.015:mix(p.y+.015,world.ground(x,z,p)+.132,t);
 // Bring the OSM road and the return strip to the same grade where
 // the northern arc meets the through lanes at either end.
 if(p.d<0&&(p.s>7410&&p.s<7490||p.s>7850&&p.s<7954)){
  const fade=smooth(p.s,7410,7430)*(1-smooth(p.s,7470,7490))+
   smooth(p.s,7850,7870)*(1-smooth(p.s,7934,7954));
  return mix(level,p.y-.003,fade*(1-smooth(width(p.s).l-p.d,.54,3.79)))
 }
 // Some OSM branches share a polygon with the returning carriageway.
 // Keep that old mask under its own deck, including on the steeper
 // slopes where using the outbound height would bury the other road.
 if(p.s>=10745&&p.s<22504&&p.d<0){
  const q=otherRoad(world.route,x,z);
  if(q&&q.off<10){
   const y=q.s>10952&&q.s<11176?Math.min(level,q.y-.06):q.y-.06;
   return mix(y,level,smooth(q.off,2.4,10))
  }
 }
 return level
}

// The street masks end at the old ribbon. Finish only the mouths on the
// tract, on the current kerb normal. The same triangles provide the tyre
// surface and the asphalt. No new shoulder or median openings are made.
function tractMouths(world,b,cx,cz,station){
 const route=world.route,block=Math.floor(station/500);
 if(block<21||block>128)return;
 const surface=b.road,color=world.winter?0xeef1f4:0xc4c5c6;
 for(const [s,side,half,t,grade] of entries){
  if(s<10745||s>=64500||Math.floor(s/500)!==block||side<0&&s<22504)continue;
  if(side<0&&(Math.abs(s-54063)<55||Math.abs(s-63675)<32))continue;
  // The mapped crossing of the road edge is 22 cm outside the lane.
  const tangent=clamp(t/Math.sqrt(1-t*t),-3.5,3.5);
  const radius=!grade?1.45:s<22504?6.55:2.08;
  let prev;
  for(const u of [-.08,.24,.68,1.25,1.98,2.92,4.12,5.4,6.55]){
   const v=clamp(u,0,radius);
   const flare=radius-Math.sqrt(v*(2*radius-v));
   const center=s+(u-.22)*tangent;
   const k=surface.pos.length/3,steps=Math.max(2,Math.ceil(half/1.7));
   for(let j=0;j<=steps;j++){
    const along=center+(half+flare)*(2*j/steps-1),w=width(along);
    const p=route.at(along,(side<0?w.l:w.r)+side*u);
    // Keep the patch below the existing OSM asphalt (+15 mm) and
    // follow the grade as the service road leaves the main deck.
    const y=pavingLevel(world,p.x,p.z)+.007*smooth(u,0,1)-.012;
    surface.vertex([p.x,y,p.z],up,color,(p.x-cx)/6.4,(p.z-cz)/6.4);
    if(prev===undefined||!j)continue;
    const a=prev+j-1,c=k+j-1;
    if(side>0)surface.idx.push(a,c,c+1,a,c+1,a+1);
    else surface.idx.push(a,a+1,c+1,a,c+1,c)
   }
   prev=k;
   if(u>=radius)break
  }
 }
}

// A dropped sector may be rebuilt while its immutable street file is still
// warm. Reuse only the static grades, scoped to this scenery and exact file.
// Tokens avoid retaining evicted file buffers. Never retain meshes or batches.
const streetKeys=new WeakMap(),streetGrades=new WeakMap();

// Geometry derived from OSM. Each downloaded block carries unique quantized
// vertices for the paved areas and short polylines for rail tracks and curbs.
export function layOut(world,b,bin){
 const data=new DataView(bin);
 let j=0;
 const fl=()=>{j+=4;return data.getFloat32(j-4,true)},int=()=>{j+=2;return data.getUint16(j-2,true)},sgn=()=>{j+=2;return data.getInt16(j-2,true)};
 const cx=fl(),cz=fl(),pieces=int(),lines=int();
 const station=world.route.past(cx,cz).s,shoreCell=station>67400;
 tractMouths(world,b,cx,cz,station);
 let key=streetKeys.get(bin),grades=streetGrades.get(world);
 if(!key)streetKeys.set(bin,key={});
 if(!grades)streetGrades.set(world,grades=new Map());
 const cached=grades.get(key),levels=cached||[];
 let vertex=0;
 const quay=(x,z)=>{
  const p=world.route.past(x,z);
  return p.d>3.3&&p.d<11&&isRetained(p.s,p.bank)
 };
 const position=kind=>{
  const x=cx+sgn()/40,z=cz+sgn()/40;
  const y=cached?cached[vertex]:(levels[vertex]=pavingLevel(world,x,z));
  vertex++;
  return [x,y+(kind===2?.103:kind===1?.018:0),z]
 };
 for(let i=0;i<pieces;i++){
  const kind=int(),count=int(),n=int()+65536*int(),verts=[];
  const surface=kind===2?b.sidewalk:b.road;
  const scale=kind===2?3.9:6.4;
  const color=(world.winter?[0xeef1f4,0xe9ebed,0xe0e2e5]:[0xc4c5c6,0xb9babb,0xdedcda])[kind];
  const base=surface.pos.length/3;
  for(let k=0;k<count;k++){
   const pt=position(kind);verts.push(pt);
   surface.vertex(pt,up,color,(pt[0]-cx)/scale,(pt[2]-cz)/scale)
  }
  for(let k=0;k<n;k+=3){
   const a=int(),d=int(),c=int(),p=verts[a],q=verts[d],r=verts[c];
   if(shoreCell&&(kind===2||station>71400&&kind===1)){
    const x=(p[0]+q[0]+r[0])/3,z=(p[2]+q[2]+r[2])/3;
    if(kind===2&&quay(x,z))continue;
    // The old OSM parking apron overlaps both the beach and its steps.
    if(station>71400){
     const t=world.route.past(x,z);
     if(t.s>=71631&&t.s<71812&&t.d>3.32)continue
    }
   }
   const sign=(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);
   if(sign<0)surface.idx.push(base+a,base+d,base+c);
   else surface.idx.push(base+a,base+c,base+d)
  }
 }
 for(let i=0;i<lines;i++){
  const type=data.getUint8(j++),n=data.getUint8(j++),w=int()*.01;
  let a=position(0);
  for(let k=1;k<n;k++){
   const q=position(0),x=q[0]-a[0],z=q[2]-a[2],len=Math.hypot(x,z);
   if(len>.035&&!(shoreCell&&type===0&&quay((q[0]+a[0])*.5,(q[2]+a[2])*.5))){
    const dx=-z/len,dz=x/len;
    const edge=(pt,d,h)=>[pt[0]+dx*d,pt[1]+h,pt[2]+dz*d];
    const tape=(batch,d,span,h,col)=>batch.quad(edge(a,d-span/2,h),edge(a,d+span/2,h),edge(q,d+span/2,h),edge(q,d-span/2,h),col,undefined,up);
    if(type===0){
     b.solid.quad(raise(a,-.135),raise(q,-.135),raise(q,.099),raise(a,.099),0x9b9792,undefined,undefined,.54);
     tape(b.solid,0,.2,.107,world.winter?0xe0e2df:0xaca8a2)
    }else if(type===3){
     // Irkutsk broad-gauge street tram. The steel heads are flush with the road.
     for(const side of [-.762,.762]){
      tape(b.paint,side,.193,.007,world.winter?0x706f6b:0x342f2b);
      tape(b.metal,side,.083,.013,world.winter?0x777777:0xb0aaa2)
     }
    }else{
     tape(b.paint,0,.107,.016,world.winter?0xa9a59a:0xcac6b9);
     if(type===2){
      tape(b.paint,-.235,.108,.016,world.winter?0xbab5a8:0xcac6b9);
      if(k%2===0&&w>10)for(let side of [-.25,.25])tape(b.paint,side*w,.115,.016,world.winter?0xb3ada2:0xc7c3ba)
     }
    }
   }
   a=q
  }
 }
 // Commit only a complete decode. Double precision preserves contact geometry.
 if(!cached&&vertex){
  if(grades.size>=streetWindow)grades.delete(grades.keys().next().value);
  grades.set(key,new Float64Array(levels))
 }
}

function arcadeMaterial(){
 const m=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
  uniforms:{phase:{value:0},station:{value:0}},
  vertexShader:`
    varying vec2 vUv;
    attribute vec3 color;
    varying float fade;
    varying float impact;
    uniform float station;
    void main(){
     vUv=uv;
     vec4 mv=modelViewMatrix*vec4(position,1.);
     float dist=color.x-station;
     impact=color.y;
     fade=smoothstep(-9.,1.5,dist)*(1.-smoothstep(mix(31.,54.,impact),mix(56.,95.,impact),dist));
     gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader:`
   varying vec2 vUv;
   varying float fade,impact;
   uniform float phase;
   void main(){
    if(fade<.005)discard;
    vec2 p=vec2(fract(vUv.x),vUv.y);
    float y=abs(p.y-.5);
    float u=.234+1.01*y;
    float dist=abs(p.x-u);
    float aa=clamp(fwidth(p.x)+fwidth(y),.009,.12);
    float signal=1.-smoothstep(.096-aa*.55,.096+aa,dist);
    signal*=1.-smoothstep(.35-aa*.5,.35+aa*.9,y);
    float band=1.-smoothstep(.465,.501,y);
    float rim=(1.-smoothstep(.008,.015+aa*.7,abs(y-.471)))*.52;
    float flash=pow(.5+.5*cos(phase*6.8+floor(vUv.x)*1.42),2.);
    vec3 lamp=mix(vec3(1.0,.38,.012),vec3(1.0,.91,.29),flash)*(1.56+flash*1.7);
    vec3 base=vec3(.014,.019,.022);
    vec3 col=mix(base,lamp,signal);
    col+=.14*lamp*exp(-dist*10.)*band;
    col+=rim*lamp*.34;
    float alpha=fade*band*(.415+signal*.5+rim*.22+flash*.08)*mix(.87,1.,impact);
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 m.userData.local=true;return m
}

// The last four numbers are two endpoints in the approach road frame.
// An oblique gate across a 90° turn otherwise looks edge-on to the driver.
const custom={
 622:[590,-3.6,40.5,3.8,39.8],
 2438:[2400,-1.7,51.7,6.6,50.4],
 2491:[2450,-17.8,38.2,-24.3,30.7],
 2949:[2900,-6.8,57.4,1.8,54.1],
 3147:[3110,1.5,46.3,9.3,43.8],
 3811:[3780,4.5,40.8,-10.4,36.7],
 7562:[7525,.88,46.6,9,44],
 7757:[7735,-3.1,31.0,4.2,29.3],
 7827:[7735,-71.7,59.6,-68.5,48.5]
};
export function arrowEnd(r,e,u){
 const [s,side,half,t,grade,guide]=e;
 const spec=custom[Math.round(s)];
 if(spec){
  const [approach,d1,v1,d2,v2]=spec,p=r.at(approach);
  const [x,,z]=at(p,mix(d1,d2,u),0,mix(v1,v2,u));
  return {x,z,y:r.past(x,z,s).y}
 }
 const cross=Math.sqrt(1-t*t);
 const transverse=clamp(half*cross*1.7,3.8,11.6);
 const drift=t>.45?half*.76:0;
 const approach=t<-.2?half*1.31:half*.93;
 // From the driver's seat the far end of the band must project to the
 // outside, including on shallow slip roads.
 const nearS=s-approach+drift;
 const farS=s+half*(t<-.32?.02:t<.48?.64:.91)+drift*.43;
 const lateral=side*mix(.71,.71+transverse*.87,u);
 const st=mix(nearS,farS,u);
 const span=width(st);
 return r.at(st,(side<0?span.l:span.edge)+lateral)
}
export function chevrons(r,i,group){
 const b=new Batch();
 for(const e of openings(i)){
  const [s,side,half,t,grade,guide]=e;
  if(!guide||Math.floor(s/250)!==i||s===7459.3)continue;
  const n=clamp(Math.round(1.19*half),4,9);
  const height=guide>1?1.44:1.12;
  const data=new T.Color().setRGB(s,guide-1,side);
  for(let k=0;k<n;k++){
   const a=arrowEnd(r,e,k/n),q=arrowEnd(r,e,(k+1)/n);
   const p1=[a.x,a.y+.15,a.z],p2=[q.x,q.y+.15,q.z];
   b.quad(p1,p2,raise(p2,height),raise(p1,height),data,[k,0,k+1,1]);
  }
 }
 if(!b.idx.length)return null;
 const mat=arcadeMaterial();
 const obj=b.emit(group,mat,false,false);
 obj.name='Ограничение проезда';obj.renderOrder=3;
 return (s,t)=>{
  mat.uniforms.phase.value=t;mat.uniforms.station.value=s;
  obj.visible=s>250*i-103&&s<250*(i+1)+12
 }
}
