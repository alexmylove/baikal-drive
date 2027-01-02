import * as T from 'three';
// Four period-appropriate production finishes. Zero preserves the CC0 source red.
const palette=[[0,0,0],[.21,.38,.60],[.78,.81,.82],[.14,.36,.25]].map(v=>new T.Color(...v));
export function finishCode(x,z){
 let h=Math.imul(Math.round(x*2),0x9e3779b1)+Math.imul(Math.round(z*2),0x85ebca6b);
 h=Math.imul(h^(h>>>16),0x27d4eb2d);return palette[(h^(h>>>15))>>>0&3]
}
// Keep the atlas + one instanced draw: only the authored red painted metal changes.
// Glass, amber/red lamps, number plates, rubber and grille keep their own colours.
export function coatPanel(base,matrix){
 const m=base.clone(),body=matrix?matrix.clone():new T.Matrix4();m.name=base.name+' / factory finishes';
 m.onBeforeCompile=s=>{
  s.uniforms.hatchPaintBasis={value:body};
  s.vertexShader='uniform mat4 hatchPaintBasis; varying vec3 hatchPanelPos;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nhatchPanelPos=(hatchPaintBasis*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 hatchPanelPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
#ifdef USE_COLOR
 if(vColor.r>0.){
  vec3 c=diffuseColor.rgb, p=hatchPanelPos; float ax=abs(p.x),dark=max(c.g,c.b),red=max(0.,c.r-dark);
  // Exclude the actual two pairs of lamp lenses and plates, even for red taillights.
  bool lamp=(p.z< -1.51&&ax>.28&&ax<.718&&p.y>.588&&p.y<.755&&c.g>c.r*.33)||(p.z>1.56&&abs(ax-.653)<.083&&p.y>.673&&p.y<.977);
  bool plate=ax<.31&&p.y<.55&&(p.z< -1.71||p.z>1.69);
  float mask=lamp||plate?0.:smoothstep(.00,.09,c.r-1.64*dark-.019)*smoothstep(.028,.12,red);
  vec3 finish=vec3((c.g+c.b)*.5)+red*vColor.rgb;
  diffuseColor.rgb=mix(c,finish,mask);
 }
#else
 #include <color_fragment>
#endif
`);
 };
 m.customProgramCacheKey=()=>'mint-static-authored-paint-v1';return m
}
