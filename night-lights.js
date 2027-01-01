import * as T from 'three';

const bulbVS=`
 uniform float size;
 attribute float lampScale;
 varying float fade;
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  float d=max(.2,-v.z);
  fade=smoothstep(.04,4.,d)*(1.-smoothstep(160.,435.,d));
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(size/d,7.,122.)*lampScale;
  fade*=mix(.54,1.,lampScale);
 }`;
const bulbFS=`
 uniform float intensity;
 varying float fade;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  float halo=exp(-r*4.8)*.46+exp(-r*10.)*.78;
  float hot=.89*(1.-smoothstep(.0,.105,r));
  gl_FragColor=vec4(vec3(1.,.817,.559)*halo+vec3(1.,.958,.871)*hot,fade*intensity*(1.-smoothstep(.69,1.,r)));
 }`;

export function lightPoints(g,bulbs,r,segment){
 // Promenade globes now register once at their actual model position.
 if(!bulbs.length)return;
 const coords=[],sizes=[];
 for(const a of bulbs){
  a.mount=a[4]??Math.max(2.8,Math.min(10,a[1]-r.past(a[0],a[2]).y));
  coords.push(a[0],a[1]-.116,a[2]);sizes.push(a[5]==='stair-guide'?.30:1)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('lampScale',new T.Float32BufferAttribute(sizes,1));
 const u={size:{value:1600},intensity:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:bulbVS,fragmentShader:bulbFS,
  depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 mat.userData.local=true;
 const points=new T.Points(geo,mat);
 points.name='Уличные фонари';points.renderOrder=3;points.visible=false;
 g.add(points);
 return {points,u}
}

// The atlas is a 3×2 collection of 3×3 storey panels. Inject light into
// the dark glass only. Preserve stone mullions and ironwork.
export function windows(material){
 const power=material.userData.windowLight={value:0};
 material.onBeforeCompile=shader=>{
  shader.uniforms.windowLight=power;
  shader.vertexShader='varying vec3 faceWorld;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
   '#include <worldpos_vertex>\nfaceWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 faceWorld; uniform float windowLight;\n'+shader.fragmentShader
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec2 grid=vMapUv*vec2(9.,6.);
    vec2 pane=abs(fract(grid)-.5);
    float dark=1.-smoothstep(.047,.108,dot(diffuseColor.rgb,vec3(.21,.72,.07)));
    float paneTone=1.-smoothstep(.006,.041,diffuseColor.r-diffuseColor.b);
    float mask=dark*paneTone*(1.-smoothstep(.23,.275,pane.x))*(1.-smoothstep(.27,.357,pane.y));
    vec2 tile=floor(grid)+vec2(floor(faceWorld.y*.27),floor(dot(faceWorld.xz,vec2(.014,.007))));
    float choose=fract(sin(dot(mod(tile,103.),vec2(42.234,15.77)))*1426.2);
    vec3 temp=mix(vec3(.81,.396,.118),vec3(.43,.58,.72),step(.898,choose));
    totalEmissiveRadiance+=temp*windowLight*mask*step(.733,choose)*(.61+choose*.24);`);
 };
 material.customProgramCacheKey=()=> 'evening-panes-v1'
}

export function monumentLight(poi,k){
 // Only the landmark's own materials are touched. The strong contrast
 // between light stone and dark bronze remains visible after dusk.
 const energy={gate:.38,epiphany:.28,savior:.23,government:.18,mayak:.18,ferris:.224};
 for(const [id,pin] of poi){
  if(!pin.g.visible||!energy[id])continue;
  if(!pin.lit){
   const unique=new Set();
   pin.g.traverse(o=>{if(o.isMesh&&o.material?.emissive&&!o.material.transparent&&!o.material.emissiveMap&&o.material.emissive.getHex()===0)unique.add(o.material)});
   pin.lit=[...unique];
   for(const mat of pin.lit){
    // Each facade is a single batch painted with vertex colours. Tint
    // the local light by the stone, windows and metal in that batch.
    mat.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance*=diffuseColor.rgb*(.46+.76*max(0.,dot(normal,normalize(vec3(.58,-.33,.68)))));')
    };
    mat.customProgramCacheKey=()=> 'landmark-flood-v2';
    mat.needsUpdate=true
   }
  }
  for(const mat of pin.lit){
   mat.emissive.setScalar(k*energy[id]*1.3);
   mat.emissive.g*=.817;mat.emissive.b*=.526
  }
 }
}

// The light field is anchored to the ground in metres. Only the live scenery
// segments can contribute. Re-centering shifts it by whole texels, so the
// same road patch keeps the same samples in both directions of travel.
const side=384,step=1.5,span=side*step;
// Exact sub-texel profiles, at most two per mounted bulb and 160 bulbs
// per field (696,960 bytes including row bounds). Prune untouched keys every rebuild;
// evict the field on dispose. No quantized phase or visual approximation.
const diameter=33,half=(diameter-1)/2,profileLimit=160;
function profileFor(cache,lamp,cx,cz,h2,power,epoch){
 const ax=Math.floor(cx),az=Math.floor(cz);
 // For a coordinate in (-1,0), subtracting the integer anchor can
 // round the fractional part. Don't generalize that rare boundary.
 if(cx>-1&&cx<0||cz>-1&&cz<0)return;
 const fx=cx-ax,fz=cz-az;
 let box=cache.get(lamp);
 if(box){
  box.epoch=epoch;
  const prev=box.items;
  let hit=-1;
  for(let i=0;i<prev.length;i++){
   const v=prev[i];
   if(v.fx===fx&&v.fz===fz&&v.h2===h2&&v.power===power){hit=i;break}
  }
  if(hit>=0){
   if(hit>0){const item=prev[hit];prev[hit]=prev[0];prev[0]=item}
   return prev[0].pixels
  }
 }
 // Only well-defined lamps with h >= 1 m use this 16-bit profile;
 // their maximum possible energy is < 12100, so each value is exact.
 if(!(Number.isFinite(h2)&&h2>=1&&power>0&&power<=149*Math.sqrt(h2)/Math.PI))return;
 // Avoid calculating a full stamp that is barely on the texture.
 if(cx<0||cz<0||cx>=side||cz>=side)return;
 if(!box){
  if(cache.size>=profileLimit)return; // keep the original stamp path
  cache.set(lamp,box={epoch,items:[]})
 }
 const prev=box.items;
 // Reuse storage once the two exact phases are established.
 const entry=prev.length===2?prev.pop():{pixels:new Uint16Array(diameter*diameter)};
 const pixels=entry.pixels;
 pixels.fill(0);
 for(let j=az-half;j<=az+half;j++){
  const dz=(j-cz)*step,row=(j-az+half)*diameter;
  // Column 0 is at floor(cx)-16, always at least 24 m from the
  // centre. Its energy is zero by the same d2 >= 576 cutoff below.
  for(let i=ax-half+1;i<=ax+half;i++){
   const dx=(i-cx)*step,d2=h2+dx*dx+dz*dz;
   if(d2>=576)continue;
   const fall=1-d2*d2/(576*576);
   pixels[row+i-ax+half]=Math.round(255*power*fall*fall/Math.pow(d2,1.36))
  }
  // Trim only zeros after rounding. Encode an empty row as start > end.
  let left=1,right=diameter-1;
  while(left<diameter&&!pixels[row+left])left++;
  while(right>left&&!pixels[row+right])right--;
  pixels[row]=left|(right<<8)
 }
 entry.fx=fx;entry.fz=fz;entry.h2=h2;entry.power=power;
 if(prev.length)prev[1]=prev[0];
 prev[0]=entry;
 return pixels
}
function outside(cx,cz){
 return cx< -16||cz< -16||cx>side+16||cz>side+16
}
// Same conservative bounds as stamp, including the 24 m spill at every edge.
function reachesField(bulbs,ox,oz){
 for(const a of bulbs)if(!outside((a[0]-ox)/step-.5,(a[2]-oz)/step-.5))return true;
 return false
}
function sameField(owners,segments,ox,oz){
 // Committed bulb lists are immutable. Preserve order too: equal-strength
 // lamps at different heights can write different receiver levels.
 const previous=owners.values();
 function next(){
  let item;
  while(!(item=previous.next()).done)if(reachesField(item.value,ox,oz))return item.value
 }
 for(const v of segments.values()){
  if(!v.g.visible||!v.bulbs?.length||!reachesField(v.bulbs,ox,oz))continue;
  if(next()!==v.bulbs)return false
 }
 return !next()
}
function stamp(data,lamp,ox,oy,oz,cache,epoch){
 const [x,y,z,old]=lamp;
 const cx=(x-ox)/step-.5,cz=(z-oz)/step-.5;
 if(outside(cx,cz))return;
 const h=lamp.mount-.22,h2=h*h,power=(lamp[5]==='stair-guide'?8:old?42:148)*h/Math.PI;
 const ground=Math.min(255,Math.max(0,Math.round((y-lamp.mount-oy)*2+128)));
 const l=Math.max(0,Math.ceil(cx-16)),r=Math.min(side-1,Math.floor(cx+16));
 const a=Math.max(0,Math.ceil(cz-16)),b=Math.min(side-1,Math.floor(cz+16));
 const ax=Math.floor(cx)-half,az=Math.floor(cz)-half;
 const profile=l>=ax&&r<ax+diameter&&a>=az&&b<az+diameter?profileFor(cache,lamp,cx,cz,h2,power,epoch):null;
 if(profile){
  // Keep iteration and accumulation order; the byte that describes the
  // strongest source uses the original un-clamped integer, too.
  for(let j=a;j<=b;j++){
   const row=j*side,start=(j-az)*diameter,k=start-ax,bounds=profile[start];
   const first=Math.max(l,ax+(bounds&255)),last=Math.min(r,ax+(bounds>>8));
   for(let i=first;i<=last;i++){
    const e=profile[k+i];
    const t=(row+i)*4;
    if(e>data[t+3]){data[t+2]=ground;data[t+3]=e}
    const channel=t+(old?1:0);
    data[channel]=Math.min(255,data[channel]+e)
   }
  }
  return
 }
 for(let j=a;j<=b;j++){
  const dz=(j-cz)*step,row=j*side;
  for(let i=l;i<=r;i++){
   const dx=(i-cx)*step,d2=h2+dx*dx+dz*dz;
   if(d2>=576)continue;
   // Same 24 m cutoff, 1.72 decay, horizontal Lambert receiver as the pool.
   const fall=1-d2*d2/(576*576),e=Math.round(255*power*fall*fall/Math.pow(d2,1.36));
   if(!e)continue;
   const t=(row+i)*4;
   if(e>data[t+3]){data[t+2]=ground;data[t+3]=e}
   const channel=t+(old?1:0);
   data[channel]=Math.min(255,data[channel]+e)
  }
 }
}

// One shared filtered lookup for asphalt, markings, pavements and gravel.
// Use a diffuse floor instead of adding a second copy of the near light.
// Depth, wet-road reflection, fog and film exposure remain in the physical
// material. Separate levels of an interchange must not light one another.
export function streetField(materials){
 const origin={value:new T.Vector3()},tex={value:null},amount={value:0};
 let data,ox,oz,oy,epoch=0;
 const profiles=new Map();
 const owners=new Map();
 for(const mat of materials){
  const before=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-street12';
  mat.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   Object.assign(shader.uniforms,{lampGrid:tex,lampBase:origin,lampMix:amount});
   shader.vertexShader='varying vec3 litRoad; uniform vec3 lampBase;\n'+shader.vertexShader
    .replace('#include <project_vertex>',`#include <project_vertex>
      litRoad=(modelMatrix*vec4(transformed,1.)).xyz-lampBase;`);
   shader.fragmentShader='varying vec3 litRoad; uniform sampler2D lampGrid; uniform float lampMix;\n'+shader.fragmentShader
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     if(lampMix>.001){
      float distanceFade=1.-smoothstep(145.,234.,length(vViewPosition));
      vec3 patchLight=texture2D(lampGrid,litRoad.xz/${span}.).rgb;
      float level=1.-smoothstep(1.65,4.35,abs(litRoad.y-(patchLight.b*255.-128.)*.5));
      vec3 streetColour=vec3(1.,.761,.485)*patchLight.r+vec3(1.,.558,.227)*patchLight.g;
      vec3 floorLight=diffuseColor.rgb*streetColour*lampMix*level*distanceFade;
      reflectedLight.directDiffuse=max(reflectedLight.directDiffuse,floorLight);
     }`);
  }
 }
 const road=materials[0];
 road.addEventListener('dispose',()=>{tex.value?.dispose();owners.clear();profiles.clear()});
 road.userData.streetField=(world,p,k)=>{
  amount.value=0;
  if(k<=.001)return
  const x=Math.round(p.x/48)*48-span/2,z=Math.round(p.z/48)*48-span/2;
  let changed=ox!==x||oz!==z||Math.abs(oy-p.y)>20,n=0;
  for(const [index,v] of world.segments){
   if(!v.g.visible||!v.bulbs?.length)continue;
   n++;
   if(owners.get(index)!==v.bulbs)changed=true
  }
  if(!n){profiles.clear();return}
  if(changed||n!==owners.size){
   // A distant sector can appear or retire without touching this texture.
   // Only test on invalidation. Keep distant glow and per-frame mix live.
   if(ox===x&&oz===z&&oy===Math.round(p.y)&&sameField(owners,world.segments,x,z)){
    owners.clear();
    for(const [index,v] of world.segments)if(v.g.visible&&v.bulbs?.length)owners.set(index,v.bulbs);
    amount.value=k*.84;
    return
   }
   if(!data){
    data=new Uint8Array(side*side*4);
    const map=tex.value=new T.DataTexture(data,side,side);
    map.magFilter=map.minFilter=T.LinearFilter;
    map.generateMipmaps=false
   }else data.fill(0);
   ox=x;oz=z;oy=Math.round(p.y);
   origin.value.set(ox,oy,oz);
   owners.clear();epoch++;
   for(const [index,v] of world.segments){
    if(!v.g.visible||!v.bulbs?.length)continue;
    owners.set(index,v.bulbs);
    for(const a of v.bulbs)stamp(data,a,ox,oy,oz,profiles,epoch)
   }
   for(const [lamp,box] of profiles)if(box.epoch!==epoch)profiles.delete(lamp);
   tex.value.needsUpdate=true
  }
  amount.value=k*.84
 }
}
