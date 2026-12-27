import * as T from 'three';

// A laminated top edge follows the existing GLB morph. Its distance field
// is measured on the undeformed sheet, so no extra plane remains in the air.
// Surveyed upper contour of the two front panes, in door coordinates (mm).
const lip=[162,264,202,292,243,320,284,347,325,372,366,397,406,420,447,441,
 488,462,529,482,569,498,610,512,651,524,692,534,733,542,773,550,814,555,
 855,560,896,565,936,569,977,573,1018,576,1059,578,1100,579,1140,580];
export function sideTint(panes){
 for(const pane of panes){
  const pos=pane.geometry.attributes.position,p=new T.Vector3(),a=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).multiply(pane.scale).add(pane.position);
   const x=p.x*1000;
   let k=2;while(k<lip.length-2&&x>lip[k])k+=2;
   const t=(x-lip[k-2])/(lip[k]-lip[k-2]);
   const y=lip[k-1]+t*(lip[k+1]-lip[k-1]);
   a[i]=Math.max(0,y*.001-p.y)
  }
  pane.geometry.setAttribute('toGlassLip',new T.BufferAttribute(a,1))
 }
 const m=panes[0].material.clone();
 m.forceSinglePass=true;m.depthWrite=false;m.transparent=true;
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float toGlassLip; varying float edgeDistance;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nedgeDistance=toGlassLip;');
  shader.fragmentShader='varying float edgeDistance;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    float aa=clamp(fwidth(edgeDistance),.00027,.005);
    float rim=1.-smoothstep(.0032,.0042+aa,edgeDistance);
    float glint=1.-smoothstep(.00046,.0011+aa*.35,edgeDistance);
    outgoingLight=mix(outgoingLight,vec3(.009,.029,.028),.84*rim)+glint*vec3(.157,.235,.22);
    diffuseColor.a=mix(diffuseColor.a,.89,rim);
    #include <opaque_fragment>
   `);
 };
 m.customProgramCacheKey=()=> 'jetta-glass-edge-v1';
 for(const pane of panes)pane.material=m;
 // Keep the outside sky reflection. From inside the car, the tint is
 // calibrated against the same view through an open window.
 const clear=m.opacity;
 return inside=>{
  m.opacity=inside?.254:1-(1-clear)*.87;
  m.envMapIntensity=inside?.145:1;
  m.clearcoat=inside?.028:.49;
  m.metalness=inside?.022:.28;
  m.color.setRGB(...(inside?[.004,.012,.014]:[.015,.034,.034]))
 }
}
