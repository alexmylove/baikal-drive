// Flight-only atmospheric perspective. ROAD/terrain/trees share extinction
// so a roof or the highway doesn't go milky while its hillside is still crisp.
// Local lighting, seasons, VFX and surface maps stay those of the actual game.
import * as T from 'three';
import {bench} from './shore-rest.js';
import {smooth} from './route.js';
export function canopy(x,z,height){
 const grove=.49+.21*Math.sin(x*.0063+z*.0031)+.14*Math.sin(z*.0129-x*.0027)+.095*Math.cos(x*.0201+z*.014);
 return Math.max(.035,Math.min(.96,(.21+.78*smooth(height,6,81))*(.48+.85*grove)));
}
export function flightMaterials(world,detail){
 // The nine detailed 160 m cells are required before the actual cinematic
 // can lift off. Let that near world own its buildings, terrain and coast.
 const old=world.mats;
 const material=(src,id)=>{
  const m=src.clone();
  m.onBeforeCompile=(sh,renderer)=>{
   src.onBeforeCompile(sh,renderer);
   const own=id==='village';
   Object.assign(sh.uniforms,detail.uniforms);
   sh.vertexShader='varying vec2 vAerialXZ;\n'+(own?'attribute float aFlightOwner; varying float vFlightOwner;\n':'')+sh.vertexShader.replace('#include <project_vertex>',(id==='groves'?`#include <project_vertex>
    #ifdef USE_INSTANCING
     vAerialXZ=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xz;
    #else
     vAerialXZ=(modelMatrix*vec4(transformed,1.)).xz;
    #endif`:'#include <project_vertex>\n vAerialXZ=(modelMatrix*vec4(transformed,1.)).xz;')+(own?'vFlightOwner=aFlightOwner;':''));
   // The existing tree/emissive atlas keeps its exact slot and UV inset.
   // Native ownership must use the transformed instance, not the template.
   if(id==='groves')sh.vertexShader=`#ifdef USE_INSTANCING
    attribute float aFlightAtlas;
   #endif
   `+sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
     #ifdef USE_MAP
      vMapUv+=(mapTransform*vec3(aFlightAtlas,0.,0.)).xy;
     #endif
     #ifdef USE_EMISSIVEMAP
      vEmissiveMapUv+=(emissiveMapTransform*vec3(aFlightAtlas,0.,0.)).xy;
     #endif
    #endif`);
   sh.fragmentShader='varying vec2 vAerialXZ; uniform sampler2D uNativeCells; uniform sampler2D uNativePaving; uniform vec2 uNativeCellBase; uniform vec2 uNativePavingBase; uniform int uNativeSector[16]; uniform int uNativeSectorBase;\n'+(own?'varying float vFlightOwner;\n':'')+'bool nativeSector(float owner){if(owner<0.||owner>286.)return false;int ix=int(owner+.5)-uNativeSectorBase;return ix>=0&&ix<16&&uNativeSector[ix]>0;}\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec2 cellUV=(floor(vAerialXZ/160.)-uNativeCellBase+.5)/24.;
    float nativeCell=0.;
    if(all(greaterThan(cellUV,vec2(0.)))&&all(lessThan(cellUV,vec2(1.))))nativeCell=texture2D(uNativeCells,cellUV).r;
    ${id!=='village'?'if(nativeCell>.25)discard;':'if(nativeCell>.25&&nativeCell<.75&&vFlightOwner<0.)discard;'}
    ${id==='ground'||id==='village'?`vec2 pavingUV=(vAerialXZ-uNativePavingBase)/2048.;
    if(all(greaterThan(pavingUV,vec2(0.)))&&all(lessThan(pavingUV,vec2(1.)))){
      vec2 paverCode=texture2D(uNativePaving,pavingUV).rg;
      float nativePaver=floor(paverCode.r*255.+.5)+256.*floor(paverCode.g*255.+.5)-1.;
      if(nativeSector(nativePaver)${own?'&&vFlightOwner<0.':''})discard;
    }`:''}
    ${own?'if(nativeSector(vFlightOwner))discard;':''}`);
   // Leave the native fog include untouched: shared view-dependent fog
   // gives the same atmospheric extinction on both sides of LOD ownership.
  };
  m.customProgramCacheKey=()=>src.customProgramCacheKey()+'-r93-native-vista-'+id+(id==='groves'?'-instance':'');
  return m
 };
 return {turf:material(old.turf,'ground'),tree:material(old.tree,'groves'),solid:material(old.solid,'village')}
}
// Modest pitched roofs on four-corner residential footprints. General
// cadastral polygons keep their exact footprint and flat surveyed outline.
export function addCottage(b,poly,y,id,levels,usage,col,winter){
 if(poly.length!==4||levels>2||usage===2)return false;
 const d=(a,c)=>Math.hypot(a[0]-c[0],a[1]-c[1]),mid=(a,c)=>[(a[0]+c[0])*.5,(a[1]+c[1])*.5];
 let P=poly.slice(),lens=P.map((a,i)=>d(a,P[(i+1)%4]));
 if(Math.max(...lens)>30||Math.min(...lens)<2.6)return false;
 if(lens[0]+lens[2]>lens[1]+lens[3])P.push(P.shift());
 const [a,c,e,g]=P,ac=mid(a,c),eg=mid(e,g),rise=Math.min(3.9,.26*Math.min(d(a,c),d(e,g)));
 let one=[ac[0]*.91+eg[0]*.09,y+rise,ac[1]*.91+eg[1]*.09],two=[eg[0]*.91+ac[0]*.09,y+rise,eg[1]*.91+ac[1]*.09];
 const A=[a[0],y,a[1]],C=[c[0],y,c[1]],E=[e[0],y,e[1]],G=[g[0],y,g[1]];
 const ridge=Math.max(1,Math.hypot(two[0]-one[0],two[2]-one[2])),dx=(two[0]-one[0])/ridge,dz=(two[2]-one[2])/ridge;
 const face=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x*(n[1]<0?-1:1)/l)};
 b.tri(C,A,one,col,undefined,face(C,A,one));b.tri(G,E,two,col,undefined,face(G,E,two));
 b.quad(A,G,two,one,col,undefined,face(A,G,one));
 b.quad(E,C,one,two,col,undefined,face(E,C,two));
 return true
}

// Detailed geometry remains resident at the parked player. Preserve both
// the actual terrain cells and the real road/terrace/steps outside that
// radius; the latter are indexed by the existing authored contact triangles.
// Raster samples are the four corners AND the centre of each 2m texel:
// never carve a field based on its bounding box or a partial triangle.
export function detailCoverage(world){
 const SIZE=24,N=1024,small=new Uint8Array(SIZE*SIZE),pixels=new Uint8Array(N*N*2),rows=new Int32Array(16);
 const texture=(data,size,format)=>{const t=new T.DataTexture(data,size,size,format,T.UnsignedByteType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
 const cell=texture(small,SIZE,T.RedFormat),surface=texture(pixels,N,T.RGFormat);
 const uniforms={uNativeCells:{value:cell},uNativePaving:{value:surface},uNativeCellBase:{value:new T.Vector2()},uNativePavingBase:{value:new T.Vector2()},uNativeSector:{value:rows},uNativeSectorBase:{value:270}};
 let coverJob=null,lastCells='',lastSectors='',disposed=false,completedSignature='';
 function* raster(parts,px,pz,signature){
  const marks=new Uint8Array(N*N),owners=new Uint16Array(N*N);let visits=0;
  for(const part of parts){
   const code=part.index+1,seen=new Set();
   for(const slot of part.map.values())for(const f of slot.faces){
    if(seen.has(f))continue;seen.add(f);
    if(++visits%160===0)yield;
    if(f.type<1||f.type>4)continue; // actual contact-backed surfaces only
    const l=Math.max(0,Math.floor((f.lo-px)/2)),h=Math.min(N-1,Math.floor((f.hi-px)/2));
    const a=Math.max(0,Math.floor((f.near-pz)/2)),b=Math.min(N-1,Math.floor((f.far-pz)/2));
    for(let j=a;j<=b;j++)for(let i=l;i<=h;i++){
     const slot=j*N+i;if(marks[slot]===31)continue;
     // Each pixel certifies coverage by one live sector. Do not mask an
     // absent native surface when a different sector has been evicted.
     if(owners[slot]&&owners[slot]!==code)continue;
     let bits=marks[slot],x=px+i*2,z=pz+j*2;
     for(let n=0;n<5;n++){
      if(bits&(1<<n))continue;
      const dx=x+(n===4?1:(n&1)*2)-f.x,dz=z+(n===4?1:(n>>1)*2)-f.z;
      const U=dx*f.a+dz*f.b,V=dx*f.c+dz*f.d;
      if(U>=-.00002&&V>=-.00002&&U+V<=1.00002)bits|=1<<n
     }
     if(bits){owners[slot]=code;marks[slot]=bits}
    }
   }
  }
  const next=new Uint8Array(pixels.length);
  for(let n=0;n<marks.length;n++){
   if(n%32768===0)yield;
   if(marks[n]===31){next[n*2]=owners[n]&255;next[n*2+1]=owners[n]>>8}
  }
  // Atomic publish to the renderer. The previous complete atlas may remain
  // during work because each texel's owner is independently checked live.
  pixels.set(next);uniforms.uNativePavingBase.value.set(px,pz);surface.needsUpdate=true;completedSignature=signature
 }
 return {uniforms,step(){
  if(disposed)return;
  const anchor=world.cinematic?.anchor??bench,focus=world.cinematic?.focus??286;
  const cx=Math.floor(anchor.x/160)-SIZE/2,cz=Math.floor(anchor.z/160)-SIZE/2;
  const base=Math.max(0,Math.min(271,focus-7));
  uniforms.uNativeSectorBase.value=base;rows.fill(0);
  const parts=[];
  for(const [i,s] of world.segments||[])if(i>=base&&i<base+rows.length&&s.g.visible){
   rows[i-base]=1;const p=world.contacts?.sectors?.get(i);if(p)parts.push(p)
  }
  const native=[],visibleCells=[];
  for(const [key,c] of world.cells||[])if(c.obj?.visible!==false)visibleCells.push([c.ix,c.iz]);
  // Use only the actual published Distant spans, and not a hidden detailed
  // cell's removed backing mesh. The native road atlas owns side streets.
  for(const part of world.distant?.parts?.values()||[])if(part.g.visible)
   for(const id of part.spans.keys()){
    const x=Math.round(id/65536),z=id-x*65536;
    if(!world.cells?.has(x+':'+z))native.push([x,z])
   }
  const sign=cx+':'+cz+'|'+visibleCells.map(c=>c.join(':')).join(',')+'|'+native.map(c=>c.join(':')).join(',');
  if(sign!==lastCells){
   lastCells=sign;small.fill(0);uniforms.uNativeCellBase.value.set(cx,cz);
   const put=(c,v)=>{const i=c[0]-cx,j=c[1]-cz;if(i>=0&&i<SIZE&&j>=0&&j<SIZE)small[j*SIZE+i]=v};
   for(const c of native)put(c,128);for(const c of visibleCells)put(c,255);cell.needsUpdate=true
  }
  const px=Math.floor((anchor.x-1024)/480)*480,pz=Math.floor((anchor.z-1024)/480)*480;
  const signature=px+':'+pz+'|'+parts.map(p=>p.index+':'+p.faces).join(',');
  if(signature!==lastSectors){
   lastSectors=signature;coverJob?.return();coverJob=parts.length?raster(parts,px,pz,signature):null
  }
  if(coverJob){const start=performance.now();let jumps=0;do{if(coverJob.next().done){coverJob=null;break}}while(++jumps<8&&performance.now()-start<.75)}
 },stats(){return {sectorBase:uniforms.uNativeSectorBase.value,rows:Array.from(rows),pavingReady:completedSignature===lastSectors,cellBase:[uniforms.uNativeCellBase.value.x,uniforms.uNativeCellBase.value.y]}},
 dispose(){disposed=true;coverJob?.return();coverJob=null;cell.dispose();surface.dispose()}}
}

