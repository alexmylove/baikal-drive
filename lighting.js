import * as T from 'three';
import {desktopTier} from './desktop-quality.js';
import {bindPlayerShadow} from './road-light.js';
import {windows,streetField} from './night-lights.js';
import {DayCycle} from './day-cycle.js';
import {wetUniforms,wetRoad} from './puddles.js';
import {railSheen} from './rail-sheen.js';
import {pit} from './shore-rest.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {mix,smooth,clamp,rng} from './route.js';
const envLoader=new HDRLoader(),imgLoader=new T.TextureLoader();
const sunRight=new T.Vector3(),sunUp=new T.Vector3();
const airCool=new T.Color(0x788c9a),airWarm=new T.Color(0x9c9b8f);
const mobile=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
// A single budget for JPEG/WebP decode and the HDR loader's staging buffers.
const waiters=[];
let pending=0;
async function load(loader,url,lite=false){
 if(!mobile&&!lite)return loader.loadAsync(url);
 if(pending>=3)await new Promise(ok=>waiters.push(ok));
 else pending++;
 try{return await loader.loadAsync(url)}
 finally{const resume=waiters.shift();if(resume)resume();else pending--}
}
const textureBank=new Map();
let enhanced=false;
const extraNormals=new Set(['irk_brick','irk_log','snow_02','pavement_02']);
function plusMap(path){
 return enhanced&&!/(?:pine_bark|concrete_wall_004)_/.test(path)
}
export function texture(url,linear=false,lite=false){
 const key=lite&&!mobile?'lite:'+url:url;
 if(!textureBank.has(key)){
  const file=mobile?(plusMap(url)?'plus/':'mobile/')+url.split('/').pop().replace(/\.(png|jpg)$/,'.webp'):lite?'mobile/'+url.split('/').pop().replace(/\.(png|jpg)$/,'.webp'):url;
  const request=load(imgLoader,new URL('assets/'+file,import.meta.url).href,lite).then(t=>{
   t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?(enhanced?(url.includes('asphalt')?8:4):2):lite?4:8;if(!linear)t.colorSpace=T.SRGBColorSpace;return t
  });
  textureBank.set(key,request);
  request.catch(()=>{if(textureBank.get(key)===request)textureBank.delete(key)});
 }
 return textureBank.get(key)
}
const mat = a=>new T.MeshStandardMaterial({roughness:.82,vertexColors:true,side:T.DoubleSide,...a});
export async function makeMaterials(winter,detail=false,lite=false){
 if(mobile&&enhanced!==detail){
  // Quality changes happen behind the loading screen after world disposal.
  enhanced=detail;
  for(const old of textureBank.values())old.then(t=>t.dispose(),()=>{});
  textureBank.clear()
 }
 const tex=(url,linear=false)=>texture(url,linear,lite);
 const ground=(name,kind='diff')=>(lite||mobile&&!(enhanced&&extraNormals.has(name)))&&kind==='nor_gl'&&!name.startsWith('asphalt_')?null:tex('material/'+name+'_'+kind+'.jpg',kind!=='diff');
 // The previous scenery has already been torn down by Stage.prepare().
 // Retain shared facades and the road roughness map, evict seasonal maps.
 for(const [url,request] of textureBank){
  const wrongTier=!mobile&&(url.startsWith('lite:')!==lite);
  if(!wrongTier&&(!(mobile||lite)||!(winter?/summer\.png|undergrowth|asphalt_02_(diff|nor_gl)|grass_ground|pavement_02|sandy_gravel/:/winter\.png|asphalt_snow/).test(url)))continue;
  textureBank.delete(url);request.then(t=>t.dispose(),()=>{});
 }
 const wallTextures=Promise.all(['lime','brick','log'].map(async name=>{
  const [map,normalMap]=await Promise.all([ground('irk_'+name),ground('irk_'+name,'nor_gl')]);
  const strength=name==='lime'?.36:name==='log'?.81:.61;
  return [name,mat({map,normalMap,normalScale:new T.Vector2(strength,strength),roughness:.89})]
 }));
 const rd=winter?'asphalt_snow':'asphalt_02';
 const [asphalt,normal,rough,grass,paving,gravel,concrete,tree,old,modern]=await Promise.all([
  ground(rd),ground(rd,'nor_gl'),ground('asphalt_02','rough'),ground(winter?'snow_02':'grass_ground'),ground(winter?'snow_02':'pavement_02'),
  ground(winter?'snow_02':'sandy_gravel_02'),ground('concrete_wall_004'),tex(winter?'winter.png':'summer.png'),tex('historic.png'),tex('residential.png')]);
 const [bark,barkN,bushes,wood,paveN,forest]=await Promise.all([
   ground('pine_bark'),ground('pine_bark','nor_gl'),winter?null:tex('undergrowth.png'),tex('wooden.png'),
   ground(winter?'snow_02':'pavement_02','nor_gl'),winter?null:ground('forest_ground_04')
  ]);
 // The winter verge replaces forest ground with snow. Its diffuse and
 // normal maps are already loaded for the winter turf and sidewalk.
 const snow=winter?grass:null,smN=winter?paveN:null;
 const road=mat({map:asphalt,normalMap:normal,normalScale:new T.Vector2(.34,.34),roughnessMap:rough,roughness:winter?.9:.85,envMapIntensity:winter?.7:1.04});
 const puddle=road.userData.puddle=wetUniforms();
 road.onBeforeCompile=shader=>{
  shader.uniforms.uSnow={value:snow};
  shader.fragmentShader='uniform sampler2D uSnow;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    float rWidth=vMapUv.x*6.4;
    float centerLine=abs(mod(rWidth+1.75,3.54)-1.77);
    float grooves=1.-smoothstep(.056,.41,abs(centerLine-.91+.036*sin(vMapUv.y*.53)));
    vec3 second=texture2D(map, vMapUv.yx*.264).rgb;
    float patchTone=clamp(.65+second.r*2.7,.58,1.32);
    // Two continuous scales in road UVs, no screen-space grain shimmer.
    float undulation=sin(vMapUv.x*4.21+sin(vMapUv.y*1.63))*sin(vMapUv.y*2.35+vMapUv.x*1.7);
    float wear=undulation*.021+(second.g-second.r)*.08;
    diffuseColor.rgb*=patchTone*(.957+.05*grooves+wear);
    ${winter?'diffuseColor.rgb=mix(diffuseColor.rgb*.42,texture2D(uSnow,vMapUv*1.35).rgb,.075+.32*(1.-grooves)+.025*patchTone);':''}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    // Linear roughness map mean 196/255. Keep the aggregate broad and
    // matte in sunlight. Water accumulates separately inside wetRoad().
    roughnessFactor=clamp(roughness+.26*(roughnessFactor-roughness*.77)+wear-.033*grooves,.67,.965);`);
  wetRoad(shader,puddle);
 };
 road.customProgramCacheKey=()=>winter?'winter':'summer';
 const paint=mat({roughness:.76,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const trees=mat({map:tree,alphaTest:.43,roughness:1,emissiveMap:tree,emissive:0x535353,envMapIntensity:.35});
 trees.forceSinglePass=true;
 // Cards have crown normals facing the sky even when seen from the reverse.
 trees.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 const facades=[old,modern,wood].map(map=>mat({map,roughness:.8}));
 facades.forEach(windows);
 const grassCards=mat({map:bushes,alphaTest:.32,roughness:1,emissiveMap:bushes,emissive:0x434343,envMapIntensity:.35});
 grassCards.onBeforeCompile=trees.onBeforeCompile;
 const trunk=mat({map:bark,normalMap:barkN,normalScale:new T.Vector2(.42,.42),roughness:.94});
 const gravelM=mat({map:gravel,roughness:.963});
 if(!winter){
  gravelM.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float grit=dot(diffuseColor.rgb,vec3(.31,.582,.108));
    vec3 granules=texture2D(map,vMapUv*3.4).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grit)*vec3(1.09,1.02,.918),.77)*(.834+.87*granules.g);`)
  };
  gravelM.customProgramCacheKey=()=> 'gravel'
 }
 const snowM=mat({map:snow,normalMap:smN,normalScale:new T.Vector2(.52,.52),roughness:.84});
 const sidewalk=mat({map:paving,normalMap:paveN,normalScale:new T.Vector2(.36,.36)});
 const materials={...Object.fromEntries(await wallTextures),glass:mat({roughness:.185,metalness:.27,envMapIntensity:1.04}),road,paint,trunk,wood:facades[2],herb:grassCards,forest:mat({map:forest}),tree:trees,old:facades[0],modern:facades[1],turf:mat({map:grass,roughness:1}),sidewalk,gravel:gravelM,concrete:mat({map:concrete}),metal:mat({roughness:.48,metalness:.45}),tramHead:railSheen(mat({roughness:.31,metalness:.66,envMapIntensity:.96,side:T.FrontSide})),solid:mat({}),lit:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),snow:snowM}
 // Keep the existing untextured solid appearance, except for the shared
 // nocturnal ground field on the actual staircase treads. No ordinary
 // sector Batch, new light or texture; the terminal alone emits this mesh.
 const stairTread=materials.solid.clone();
 // The one-slot phone light can fade out at the fire/guide rank crossover.
 // Only the existing terminal terrain cell receives the same guide-light
 // floor, in its short walking pocket. No new texture, draw or light.
 const campTurf=mobile?materials.turf.clone():null;
 streetField(campTurf?[road,paint,sidewalk,gravelM,stairTread,campTurf]:[road,paint,sidewalk,gravelM,stairTread]);
 if(campTurf){
  const field=campTurf.onBeforeCompile,key=campTurf.customProgramCacheKey();
  const campSource={value:new T.Vector4()},campColor=new T.Color(0xff993e);
  // The actual emitter supplies its unranked power, even when the sole
  // physical phone slot fades to a guide. Use the same material response
  // as the point light, as a floor (never an additional copy of it).
  campTurf.userData.campReceiver=(source,power)=>{
   if(source&&power>0)campSource.value.set(source[0],source[1],source[2],power);
   else campSource.value.w=0
  };
  campTurf.onBeforeCompile=function(shader,renderer){
   field.call(this,shader,renderer);
   shader.uniforms.campSource=campSource;
   shader.fragmentShader=shader.fragmentShader.replace('uniform sampler2D lampGrid;','uniform sampler2D lampGrid; uniform vec3 lampBase; uniform vec4 campSource;')
    .replace('vec3 floorLight=diffuseColor.rgb*streetColour*lampMix*level*distanceFade;',`float campDistance=length(litRoad.xz-(vec2(${pit.x.toFixed(5)},${pit.z.toFixed(5)})-lampBase.xz));
     float campReceiver=smoothstep(4.8,6.1,campDistance)*(1.-smoothstep(8.8,11.2,campDistance));
     vec3 floorLight=diffuseColor.rgb*streetColour*lampMix*level*distanceFade*campReceiver;
     float fireReceiver=1.-smoothstep(8.8,11.2,campDistance);
     if(campSource.w>0.&&fireReceiver>0.){
      vec3 fireVector=(campSource.xyz-lampBase)-litRoad;
      float fireDistance=max(.01,length(fireVector));
      vec3 fireDir=mat3(viewMatrix)*(fireVector/fireDistance);
      float fireEnergy=campSource.w*getDistanceAttenuation(fireDistance,13.5,1.86)*saturate(dot(normal,fireDir));
      vec3 fireColour=vec3(${campColor.r.toFixed(8)},${campColor.g.toFixed(8)},${campColor.b.toFixed(8)});
      vec3 fireIrradiance=fireColour*fireEnergy*fireReceiver;
      vec3 fireFloor=BRDF_Lambert(material.diffuseContribution)*fireIrradiance;
      floorLight=max(floorLight,fireFloor);
      vec3 fireSpecular=fireIrradiance*BRDF_GGX_Multiscatter(fireDir,geometryViewDir,geometryNormal,material);
      reflectedLight.directSpecular=max(reflectedLight.directSpecular,fireSpecular);
     }`);
  };
  campTurf.customProgramCacheKey=()=>key+'-camp-turf';
  campTurf.userData.campCircle=[pit.x,pit.z,11.2];
  Object.defineProperty(materials,'campTurf',{value:campTurf});
  materials.turf.addEventListener('dispose',()=>campTurf.dispose())
 }
 Object.defineProperty(materials,'stairTread',{value:stairTread});
 materials.solid.addEventListener('dispose',()=>stairTread.dispose());
 return materials
}
const environments={};
async function environment(winter,dusk=false,custom,lite=false){
 const id=custom||(dusk?'industrial_sunset_puresky':winter?'qwantani_late_afternoon_puresky':'kloppenheim_06_puresky');
 const folder=(mobile||lite)&&!custom?'mobile':'material',key=lite&&!mobile&&!custom?'lite:'+id:id;
 if(!environments[key])environments[key]=load(envLoader,new URL('assets/'+folder+'/'+id+'.hdr',import.meta.url).href,lite).then(t=>{
  t.mapping=T.EquirectangularReflectionMapping;
  let m=0,ix=0;const {data,width}=t.image;
  for(let i=1;i<data.length;i+=mobile?4:16)if(data[i]>m){m=data[i];ix=Math.floor(i/4)%width}
  t.userData.sun=2*Math.PI*(ix/width-.5);return t
 },error=>{delete environments[key];throw error});return environments[key]
}
export class Daylight{
 constructor(scene,renderer,compact){
  this.scene=scene;this.renderer=renderer;this.compact=compact;this.mobile=mobile;
  const sun=new T.DirectionalLight(0xffe6c6,2.7);sun.castShadow=true;
  const v=compact?43:62;
  Object.assign(sun.shadow.camera,{left:-v,right:v,top:v,bottom:-v,near:1,far:300});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(compact?1536:3072);
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.021;sun.shadow.radius=2;
  this.hemi=new T.HemisphereLight(0xe4efff,0x948174,.89);
  this.sun=sun;scene.add(sun,sun.target,this.hemi);scene.fog=new T.FogExp2(0xc8d7e3,.0021);
  this.skyHaze=this.scene.fog.color.clone();this.landHaze=new T.Color();this.clearFogDensity=this.scene.fog.density;
  this.playerShadow=bindPlayerShadow(renderer,scene,sun);
  this.direction=new T.Vector3(-.72,.66,-.24).normalize();this.dusk=false
 }
 async set(winter,dusk=false,custom,lite=false){
  const gen=this.generation=(this.generation??0)+1;
  const scene=this.scene,[tex,set]=await Promise.all([environment(winter,dusk,custom,lite),environment(false,true,undefined,lite)]);
  if(gen!==this.generation)return;
  const previous=scene.environment;
  this.cycle??=new DayCycle(this);this.cycle.set(tex,set);
  if((mobile||lite||this.wasLite)&&previous&&previous!==tex&&previous!==set){
   // Releases the renderer's PMREM cube as well as the raw sky texture.
   previous.dispose();
   for(const [key,request] of Object.entries(environments))request.then(t=>{
    if(t===previous&&environments[key]===request)delete environments[key]
   },()=>{});
  }
  this.wasLite=lite;
  this.cycle.dome.visible=false;
  const a=dusk?1.97:winter?.95:Math.PI*.947;
  scene.background=scene.environment=tex;
  const rotation=a-tex.userData.sun;
  scene.backgroundRotation.y=scene.environmentRotation.y=rotation;
  this.direction.set(Math.cos(a),dusk?.189:winter?.351:.41,Math.sin(a)).normalize();
  scene.backgroundIntensity=dusk?.72:winter?.73:.8;
  scene.environmentIntensity=dusk?.43:winter?.535:.396;
  this.renderer.toneMappingExposure=dusk?1.09:winter?.97:1.015;
  this.sun.color.setHex(dusk?0xff9455:winter?0xffdbb8:0xffdbab);
  this.sun.intensity=dusk?2.68:winter?3.62:5.7;
  this.hemi.intensity=dusk?.81:winter?1.24:1.12;
  scene.fog.color.setHex(dusk?0xefada1:winter?0xcbd6e3:0xbacfe2);this.skyHaze.copy(scene.fog.color);
  this.winter=winter;this.dusk=dusk;
  this.baseline={sun:this.sun.intensity,sky:scene.backgroundIntensity,hemi:this.hemi.intensity,
    fog:scene.fog.color.clone(),sunColor:this.sun.color.clone(),environment:scene.environmentIntensity};
 }
 update(p,dt,camera,minute,world){
  this.cycle?.frame(minute,p,camera,world);
  const sun=this.sun,dir=this.direction;
  // Snap in the two axes of the *sun camera*, including vertical road
  // travel. World X/Z rounding drifts through texels on a slope.
  const anchor=sun.target.position.set(p.x+p.fx*18,p.y,p.z+p.fz*18);
  const ortho=sun.shadow.camera,extent=sun.shadow.mapSize;
  const dx=(ortho.right-ortho.left)/extent.x,dy=(ortho.top-ortho.bottom)/extent.y;
  sunRight.set(dir.z,0,-dir.x).normalize();sunUp.crossVectors(dir,sunRight).normalize();
  const x=anchor.dot(sunRight),y=anchor.dot(sunUp);
  anchor.addScaledVector(sunRight,Math.round(x/dx)*dx-x).addScaledVector(sunUp,Math.round(y/dy)*dy-y);
  sun.position.copy(anchor).addScaledVector(dir,126);
  this.playerShadow?.(dt);
  this.scene.fog.density=(this.winter?.00296:.00257)*(p.s>64789||p.s<580?.73:1);
  if(mobile)this.scene.fog.density=Math.max(this.scene.fog.density,2.2/Math.max(420,camera?.far||640));
  // Fade the distant sector edge and no change to the near depth/camera.
  if(desktopTier)this.scene.fog.density=Math.max(this.scene.fog.density,desktopTier===2?.0051:.0039);
  this.clearFogDensity=this.scene.fog.density;
   }
 // Keep the colored lake/sky horizon independent from atmospheric
 // extinction over vegetation, stone and road. Near-ground driving uses
 // its original fog, including the low-profile visibility budget.
 airForView(p,camera,cinematic){
  const fog=this.scene.fog;this.skyHaze.copy(fog.color);
  if(!cinematic||!camera)return;
  // Above the ground-layer the column of air is much thinner. Near the
  // bench this weights in smoothly as the actual camera climbs; use the
  // view direction (not the parked driver's heading or elapsed film time).
  const loft=smooth(camera.position.y-p.y,8,72);
  if(loft<=0)return;
  const m=camera.matrixWorld.elements,down=smooth(m[9],.01,.44);
  const k=(this.winter?.00076:.00066)*(1-.18*down);
  // Rain/snow/storm add their original extinction after Daylight.update.
  // Retain every part of that extra weather density.
  const weatherExtra=Math.max(0,fog.density-this.clearFogDensity);
  fog.density=mix(fog.density,k+weatherExtra,loft);
  const clear=1-(this.overcast||0),twilight=this.twilightAmount||0;
  if(clear>0&&twilight>0){
   const sun=this.cycle?.u.sun.value??this.direction;
   const look=-(m[8]*sun.x+m[10]*sun.z)/Math.max(.001,Math.hypot(m[8],m[10])*Math.hypot(sun.x,sun.z));
   const facing=smooth(look,-.25,.95);
   // Muted blue/aerosol haze on the shaded land, amber-grey toward the sun,
   // not the bright rose sky poured uniformly over nearby buildings.
   this.landHaze.copy(airCool).lerp(airWarm,facing);
   // At the authored farewell, haze over the remote slopes is lit by
   // the same aerosol-rich sky as the lake horizon, not a second grey
   // sky. Airlight takes its chromaticity from the existing sunset.
   // Keep its radiance below the sky itself so distant land reads as
   // layered silhouettes rather than a pale cut-out band. The small
   // cool contribution retains natural shadow air on the anti-sun side.
   // Only the controlled cinematic sunset enters this correction;
   // ordinary daylight, close foreground, weather and night keep their
   // existing extinction, lighting and palette.
   const farewell=smooth(this.flightDusk||0,.045,.94);
   if(farewell>.001){
    const air=this.farewellAir??=new T.Color();
    air.copy(this.skyHaze).multiplyScalar(.50+.18*facing);
    air.lerp(airCool,.10*(1-facing));
    this.landHaze.lerp(air,farewell)
   }
   fog.color.lerp(this.landHaze,loft*twilight*clear*.89*(1-.5*(this.night||0)));
   // Soft skylight opens green foliage and facade shadow detail. Direct
   // sun remains the source of the warm highlights; no global saturation.
   if(!this.winter)this.hemi.intensity*=1+.29*loft*twilight*clear*(this.dayFactor||0)*(1-(this.night||0));
  }
 }
}

