// Flight-only atmospheric perspective. ROAD/terrain/trees share extinction
// so a roof or the highway doesn't go milky while its hillside is still crisp.
// Local lighting, seasons, VFX and surface maps stay those of the actual game.
import * as T from 'three';
import {desktopTier} from './desktop-quality.js';
import {bench} from './shore-rest.js';
import {smooth} from './route.js';
export function canopy(x,z,height){
 const grove=.49+.21*Math.sin(x*.0063+z*.0031)+.14*Math.sin(z*.0129-x*.0027)+.095*Math.cos(x*.0201+z*.014);
 return Math.max(.035,Math.min(.96,(.21+.78*smooth(height,6,81))*(.48+.85*grove)));
}
export function flightMaterials(world,detail){
 const small=world.mobile||desktopTier===2, tier=small?2:desktopTier===1?1:0;
 
 // The nine detailed 160 m cells are required before the actual cinematic
 // can lift off. Let that near world own its buildings, terrain and coast.
 const clear=world.mobile?.0024:tier===2?.0051:tier===1?.0039:.00215;
 const old=world.mats;
 const material=(src,id)=>{
  const m=src.clone();
  m.onBeforeCompile=(sh,renderer)=>{
   src.onBeforeCompile(sh,renderer);
   const own=id==='village';
   Object.assign(sh.uniforms,detail.uniforms);
   sh.vertexShader='varying vec2 vAerialXZ;\n'+(own?'attribute float aFlightOwner; varying float vFlightOwner;\n':'')+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vAerialXZ=(modelMatrix*vec4(transformed,1.)).xz;'+(own?'vFlightOwner=aFlightOwner;':''));
   sh.fragmentShader='varying vec2 vAerialXZ; uniform sampler2D uNativeCells; uniform sampler2D uNativePaving; uniform vec2 uNativeCellBase; uniform vec2 uNativePavingBase; uniform int uNativeSector[10];\n'+(own?'varying float vFlightOwner;\n':'')+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    vec2 cellUV=(floor(vAerialXZ/160.)-uNativeCellBase+.5)/16.;
    ${id!=='village'?'if(all(greaterThan(cellUV,vec2(0.)))&&all(lessThan(cellUV,vec2(1.)))&&texture2D(uNativeCells,cellUV).r>.5)discard;':''}
    ${id==='ground'||id==='village'?`vec2 pavingUV=(vAerialXZ-uNativePavingBase)/2048.;
    if(all(greaterThan(pavingUV,vec2(0.)))&&all(lessThan(pavingUV,vec2(1.)))&&texture2D(uNativePaving,pavingUV).r>.5${own?'&&vFlightOwner<0.':''})discard;`:''}
    ${own?`int ownIndex=int(vFlightOwner+.5)-277;
    if(ownIndex>=0&&ownIndex<10&&uNativeSector[ownIndex]>0)discard;`:''}`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <fog_fragment>',`
    #if defined(USE_FOG) && defined(FOG_EXP2)
      float extra=max(0.,fogDensity-${clear.toFixed(6)});
      // Bluer slopes at successive distances without painting the entire
      // foreground the colour of the sky. A storm still closes visibility.
      float k=.00091+min(extra*.66,.0055);
      float depth=max(vFogDepth,0.);
      float H=1.-exp(-k*k*depth*depth);
      vec3 air=fogColor*mix(vec3(.77,.85,.93),vec3(.95,.97,1.),smoothstep(360.,1900.,depth));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,air,H);
    #else
      #include <fog_fragment>
    #endif`);
  };
  m.customProgramCacheKey=()=>src.customProgramCacheKey()+'-r89-vista-rc2-'+id+'-'+clear;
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
 const cx=Math.floor(bench.x/160)-8,cz=Math.floor(bench.z/160)-8;
 const px=Math.floor((bench.x-1435)/2)*2,pz=Math.floor((bench.z-1050)/2)*2,N=1024;
 const small=new Uint8Array(256),pixels=new Uint8Array(N*N),rows=new Int32Array(10);
 const texture=(data,size)=>{const t=new T.DataTexture(data,size,size,T.RedFormat,T.UnsignedByteType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t};
 const cell=texture(small,16),surface=texture(pixels,N);
 const uniforms={uNativeCells:{value:cell},uNativePaving:{value:surface},uNativeCellBase:{value:new T.Vector2(cx,cz)},uNativePavingBase:{value:new T.Vector2(px,pz)},uNativeSector:{value:rows}};
 let coverJob=null,lastCells='',lastSectors='',disposed=false;
 function* raster(parts){
  const marks=new Uint8Array(N*N),seen=new Set();let visits=0;
  for(const part of parts)for(const slot of part.map.values())for(const f of slot.faces){
   if(seen.has(f))continue;seen.add(f);
   if(++visits%180===0)yield;
   if(f.type<1||f.type>4)continue; // Actual visible paved/gravel/tread triangles only.
   const l=Math.max(0,Math.floor((f.lo-px)/2)),h=Math.min(N-1,Math.floor((f.hi-px)/2));
   const a=Math.max(0,Math.floor((f.near-pz)/2)),b=Math.min(N-1,Math.floor((f.far-pz)/2));
   for(let j=a;j<=b;j++)for(let i=l;i<=h;i++){
    const slot=j*N+i;if(marks[slot]===31)continue;
    let bits=marks[slot],x=px+i*2,z=pz+j*2;
    for(let n=0;n<5;n++){
     if(bits&(1<<n))continue;
     const dx=x+(n===4?1:(n&1)*2)-f.x,dz=z+(n===4?1:(n>>1)*2)-f.z;
     const U=dx*f.a+dz*f.b,V=dx*f.c+dz*f.d;
     if(U>=-.00002&&V>=-.00002&&U+V<=1.00002)bits|=1<<n
    }
    marks[slot]=bits
   }
  }
  for(let n=0;n<pixels.length;n++){
   if(n%32768===0)yield;
   // Only fully covered texels. At the edge the unmodified landscape
   // remains underneath; no rectangular water or terrain cut-outs.
   marks[n]=marks[n]===31?255:0
  }
  pixels.set(marks);surface.needsUpdate=true
 }
 return {uniforms,step(){
  if(disposed)return;
  // Node analytical fixtures have no streaming scene; absence means no mask.
  const cells=Array.from(world.cells?.values()||[]).filter(c=>c.obj?.visible!==false),sign=cells.map(c=>c.ix+':'+c.iz).join(',');
  if(sign!==lastCells){
   lastCells=sign;small.fill(0);
   for(const c of cells){const i=c.ix-cx,j=c.iz-cz;if(i>=0&&i<16&&j>=0&&j<16)small[j*16+i]=255}
   cell.needsUpdate=true
  }
  const parts=[];
  rows.fill(0);
  for(const [i,s] of world.segments||[])if(i>=277&&i<=286&&s.g.visible){
   rows[i-277]=1;
   const p=world.contacts?.sectors?.get(i);if(p)parts.push(p)
  }
  const signature=parts.map(p=>p.index+':'+p.faces).join(',');
  if(lastSectors!==signature){
   lastSectors=signature;coverJob?.return();coverJob=raster(parts);
   // Removed sectors no longer own anything. In the actual film the
   // stationary stream normally completes before the first aerial frame.
   pixels.fill(0);surface.needsUpdate=true
  }
  if(coverJob){const start=performance.now();let jumps=0;do{if(coverJob.next().done){coverJob=null;break}}while(++jumps<8&&performance.now()-start<.75)}
 },dispose(){disposed=true;coverJob?.return();coverJob=null;cell.dispose();surface.dispose()}}
}
