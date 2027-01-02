import {Vector2,Vector4} from 'three';

// Only the existing tram crown material, not the road, groove, or other metal.
// Distances use the current rendering camera; no new light, texture, pass,
// physical width or collision. On non-MSAA targets use the optical lobe alone.
const defaultMSAA=new WeakMap();
export function railSheen(material){
 const size={value:new Vector2(1,1)},enabled={value:0},viewport=new Vector4();
 material.alphaToCoverage=true;
 material.onBeforeRender=renderer=>{
  const target=renderer.getRenderTarget();
  let active;
  if(target)active=Math.min(target.samples||0,renderer.capabilities.maxSamples||0)>0;
  else{
   const gl=renderer.getContext();
   if(!defaultMSAA.has(gl))defaultMSAA.set(gl,!!gl.getContextAttributes()?.antialias&&gl.getParameter(gl.SAMPLES)>0);
   active=defaultMSAA.get(gl)
  }
  renderer.getCurrentViewport(viewport);
  size.value.set(Math.max(1,viewport.z),Math.max(1,viewport.w));
  enabled.value=active?1:0
 };
 material.onBeforeCompile=shader=>{
  shader.uniforms.uRailViewport=size;shader.uniforms.uRailAA=enabled;
  shader.vertexShader=`uniform vec2 uRailViewport;uniform float uRailAA;varying float vRailCoverage;\n`+shader.vertexShader
   .replace('#include <project_vertex>',`
    #include <project_vertex>
    vRailCoverage=1.0;
    // The authored rail crown is 72 mm wide. Estimate its projection from
    // the actual outward bevel/crown normal, so bends and oblique views agree.
    // Once it is subpixel, extend each raster edge by at most half a pixel,
    // preserving the integrated crown coverage using MSAA alpha-to-coverage.
    // The original mesh, depths, normals and world position remain untouched.
    if(uRailAA>.5&&gl_Position.w>.1){
     vec3 railAcross=vec3(normal.x,0.,normal.z);
     float railAcrossLen=length(railAcross);
     if(railAcrossLen>.001){
      railAcross*=.072/railAcrossLen;
      vec4 railOther=projectionMatrix*(mvPosition+modelViewMatrix*vec4(railAcross,0.));
      if(railOther.w>.1){
       vec2 railPx=(railOther.xy/railOther.w-gl_Position.xy/gl_Position.w)*uRailViewport*.5;
       float railWidth=length(railPx);
       if(railWidth>.075&&railWidth<1.){
        // Beyond a block the bevel, crown and dark groove occupy the
        // same screen sample. Rasterize that optical footprint with a
        // bounded support (never widen the collision or actual rail).
        float railDepth=length(mvPosition.xyz);
        // Fade back into the ordinary coverage when the paired rails approach
        // the horizon, rather than turning a distant junction into a stipple.
        float railFar=smoothstep(120.,185.,railDepth)*(1.-smoothstep(220.,285.,railDepth))
          *(1.-smoothstep(.72,1.,railWidth));
        float railSupport=mix(1.,1.62,railFar);
        float railPad=min(.70,(railSupport-railWidth)*.5)*smoothstep(12.,55.,length(mvPosition.xyz))*smoothstep(.075,.24,railWidth);
        gl_Position.xy+=railPx/railWidth*railPad*2./uRailViewport*gl_Position.w;
        vRailCoverage=railWidth/max(railWidth+2.*railPad,.0001);
        // Keep a quarter-sample highlight from being quantized away
        // by the four MSAA coverage bins. Actual light and fog do
        // all the shading, including rain, dusk and night.
        vRailCoverage=mix(vRailCoverage,max(vRailCoverage,.80),railFar);
       }
      }
     }
    }
   `);
  shader.fragmentShader='varying float vRailCoverage;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    // The distant broad lobe is continuous; close retains .31 roughness.
    float railDistance=length(vViewPosition);
    float railBlend=smoothstep(6.0,42.0,railDistance);
    roughnessFactor=mix(roughnessFactor,.37,railBlend);
   `)
   .replace('#include <opaque_fragment>',`
    // The lighter crown shares the bevel's material. Leave the dark bevel
    // intact. Only real diffuse/specular illumination supplies this broad
    // lobe; no emissive term and normal fog remains downstream.
    float railCrown=smoothstep(.22,.62,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
    float railGrazing=1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
    vec3 railWide=totalDiffuse*(.85+1.6*railGrazing*railGrazing)+
      totalSpecular*(.16+.38*railGrazing);
    outgoingLight+=railBlend*railCrown*railWide*vec3(.94,.98,1.02);
    #include <opaque_fragment>
    // Override the opaque chunk's alpha only for the MSAA coverage sample.
    // Opaque queue, sorting, depth test and depth writes are unchanged.
    gl_FragColor.a=vRailCoverage;
   `);
 };
 material.customProgramCacheKey=()=> 'rail-sheen-optical-v5';
 return material
}
