import * as T from 'three';
import {at} from './mesh.js';

const bulbVS=`
 uniform float size;
 varying float fade;
 void main(){
  vec4 v=modelViewMatrix*vec4(position,1.);
  float d=max(.2,-v.z);
  fade=smoothstep(.04,4.,d)*(1.-smoothstep(160.,435.,d));
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(size/d,7.,122.);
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
 if(segment===0)for(const s of [-22,13,84,108,159,178])bulbs.push([...at(r.at(s),s<100?30.824:24.151,3.349),true]);
 if(segment===1)for(const s of [384.736,399.183,428.395,454.121])bulbs.push([...at(r.at(s),28.654,3.349),true]);
 if(!bulbs.length)return;
 const coords=[];
 for(const a of bulbs)coords.push(a[0],a[1]-.116,a[2]);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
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
