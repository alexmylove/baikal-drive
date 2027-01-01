import * as T from 'three';

// The second directional light contributes depth only. The first is the
// existing sun. Take the darker visibility once, even when both layers
// cover the same receiver. This is the directional loop in the pinned
// Three build, expanded by its unroll pass. Leave point and spot lights alone.
let installed=false;
function installVisibility(){
 if(installed)return true;
 const chunk=T.ShaderChunk.lights_fragment_begin;
 const assignment=/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \],[^;]+;/;
 const original=chunk.match(assignment)?.[0];
 if(!original||!original.includes('vDirectionalShadowCoord[ i ]'))return false;
 const sample=original.slice(original.indexOf('getShadow('),original.indexOf(' : 1.0;'));
 if(!sample.endsWith(')'))return false;
 const local=sample.replaceAll('[ i ]','[ 1 ]').replaceAll('directionalLightShadow.','directionalLightShadows[ 1 ].');
 const start=chunk.indexOf('directionalLight = directionalLights[ i ];');
 const end=chunk.indexOf(');',chunk.indexOf('RE_Direct(',start))+2;
 const body=chunk.slice(start,end);
 if(start<0||!body.includes(original))return false;
 const pair='NUM_DIR_LIGHT_SHADOWS == 2 && NUM_DIR_LIGHTS == 2 && defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )';
 // Drop the second BRDF as well. In the two-map loop the only colour
 // comes from the original sun, and the extra texture is depth-only.
 const merged=body.replace(assignment,`
  #if ${pair}
   directLight.color *= ( directLight.visible && receiveShadow ) ? min( ${sample}, ${local} ) : 1.0;
  #else
   ${original}
  #endif
 `);
 T.ShaderChunk.lights_fragment_begin=chunk.replace(body,`
  #if !( ${pair} ) || UNROLLED_LOOP_INDEX == 0
   ${merged}
  #endif
 `);
 // A rotating screen-space PCF tap pattern shimmers on moving edges.
 // Use stable taps only for the local orthographic 256-pixel map.
 const noise='float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;';
 T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(noise,
  'float phi = shadowMapSize.x == 256.0 && shadowCoord.w == 1.0 ? 0.0 : interleavedGradientNoise( gl_FragCoord.xy ) * PI2;');
 installed=true;
 return true
}

// Run inside the renderer's shadow phase, after world matrices have been
// updated and before Three collects the maps for the main colour pass.
// Reflections, mirrors and the photo camera reuse these maps read-only.
export function playerShadow(renderer,scene,sun,root){
 if(!root||renderer.shadowMap?.type!==T.PCFShadowMap||
    typeof renderer.shadowMap.render!=='function'||renderer.capabilities.maxTextures<16||
    !installVisibility())return null;
 const lamp=new T.DirectionalLight(0xffffff,0),shadow=lamp.shadow;
 lamp.name='Jetta · local depth';lamp.castShadow=true;
 shadow.autoUpdate=false;shadow.needsUpdate=false;
 shadow.mapSize.setScalar(256);
 Object.assign(shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:1,far:96});
 shadow.camera.updateProjectionMatrix();
 shadow.normalBias=.012;shadow.bias=-.00015;
 scene.add(lamp,lamp.target);
 const onlyCar=[lamp],relative=new T.Matrix4(),inverse=new T.Matrix4();
 const lastDir=new T.Vector3(),localDir=new T.Vector3(),dir=new T.Vector3();
 const center=new T.Vector3(),previous=new T.Vector3();
 // A mirror sees this frame's chassis before the main colour pass.
 // Carry the inverse through all read-only views of that exact pose.
 const previewPose=new T.Matrix4();
 let system,age=Infinity,valid=false,preview=false;
 function attach(){
  system=renderer.shadowMap;
  const render=system.render.bind(system);
  function renderWorld(lights,world,camera,visible){
   // Never bake the chassis into the world. Detached parts stay there.
   try{
    root.visible=false;
    render(lights,world,camera)
   }finally{root.visible=visible}
  }
  system.render=function(lights,world,camera){
   if(world!==scene||!system.enabled||
      !lights.includes(lamp)||!lights.includes(sun))return render(lights,world,camera);
   const aligned=preview&&previewPose.equals(root.matrixWorld);
   if(!system.autoUpdate){
    // Reproject only the local lookup. Both depth textures and the
    // world's shadow matrix stay untouched, even during cabin masking.
    if(!aligned&&valid&&root.visible&&shadow.map){
     previewPose.copy(root.matrixWorld);
     inverse.copy(previewPose).invert();
     shadow.matrix.multiplyMatrices(relative,inverse);
     preview=true
    }
    return
   }
   preview=false;
   const main=sun.shadow,visible=root.visible;
   // Three prepares shadow state and restores the target even when every
   // light is cached. A car-only pass will do that work itself. Defer the
   // empty call only for the known, initialized pair with no forced work.
   const defer=main.needsUpdate===false&&main.autoUpdate===false&&
    shadow.needsUpdate===false&&shadow.autoUpdate===false&&lights.length===2&&
    !system.needsUpdate&&system.type===T.PCFShadowMap&&visible&&valid&&main.map&&shadow.map;
   if(!defer)renderWorld(lights,world,camera,visible);
   // Keep even an empty depth target valid for subsequent read-only views.
   if(!visible&&shadow.map){shadow.intensity=0;valid=false;return}
   const low=main.mapSize.x<=1024,high=main.mapSize.x>2048;
   shadow.intensity=visible?main.intensity:0;
   shadow.radius=Math.min(3.5,main.radius*(low?1.12:.9));
   if(!aligned)inverse.copy(root.matrixWorld).invert();
   center.setFromMatrixPosition(root.matrixWorld);
   dir.subVectors(sun.position,sun.target.position).normalize();
   localDir.copy(dir).transformDirection(inverse);
   // Translation and body motion follow the chassis on EVERY frame.
   // Only a changed sun direction in car space or a periodically resampled
   // wheel/door/deformation pose needs another raster of the Jetta.
   // Lower sun means a longer projection and less tolerance to rotation.
   const angle=(low?.009:high?.003:.006)*Math.min(1,Math.max(.15,dir.y*3));
   if(!valid||!shadow.map||age>=(low?.095:high?.032:.055)||
      localDir.distanceToSquared(lastDir)>angle*angle||center.distanceToSquared(previous)>64){
    lamp.target.position.copy(center);lamp.target.position.y+=.75;
    lamp.position.copy(lamp.target.position).addScaledVector(dir,24);
    lamp.target.updateMatrixWorld();lamp.updateMatrixWorld();
    shadow.needsUpdate=true;
    try{render(onlyCar,root,camera)}
    finally{shadow.needsUpdate=false}
    relative.multiplyMatrices(shadow.matrix,root.matrixWorld);
    lastDir.copy(localDir);previous.copy(center);age=0;valid=visible
   }else{
    // With no car pass, preserve the renderer's usual state setup once.
    if(defer)renderWorld(lights,world,camera,visible);
    // Use the last captured transform, never integrate incremental deltas.
    if(!aligned)shadow.matrix.multiplyMatrices(relative,inverse)
   }
  }
 }
 attach();
 return function update(dt){
  preview=false;
  if(system!==renderer.shadowMap){
   // Three replaces its shadow system on WebGL context restoration.
   shadow.map?.dispose();shadow.map=null;valid=false;
   // The existing reflection warm-up guard waits for the main map.
   sun.shadow.map?.dispose();sun.shadow.map=null;
   sun.shadow.needsUpdate=true;attach()
  }
  lamp.visible=system.enabled;
  if(!dt||!system.enabled||sun.shadow.map===null)valid=false;
  age+=dt
 }
}
