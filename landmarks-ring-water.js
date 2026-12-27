// Irkutsk reservoir. Exact clipped OSM outline (relations 1922029 / 1922030),
// with a shaded shallow shelf and separately frozen water in winter.
import * as T from 'three';
import {tracks,reservoir} from './landmarks-ring-paths.js';
import {steleX,steleZ} from './landmarks-ring-level.js';
const shaderv=`
  varying vec2 basinCoords;
  uniform float seconds;
`;
const shaderf=`
  varying vec2 basinCoords;
  uniform float seconds;
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.113,.097,.171));
    q+=dot(q,q.zxy+23.123);
    return fract((q.x+q.z)*q.y);
  }
  float noise2(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
`;
function water(winter,lower){
  const ice=winter&&!lower;
  const time={value:0};
  const m=new T.MeshStandardMaterial({color:ice?0xb7c7d0:lower?0x20515a:0x285466,metalness:ice?.12:.472,
    roughness:ice?.431:.203,envMapIntensity:ice?.641:.909,side:T.DoubleSide});
  m.userData.local=true;
  m.customProgramCacheKey=()=>ice?'reservoir-ice':'reservoir-water';
  m.onBeforeCompile=shader=>{
    shader.uniforms.seconds=time;
    shader.vertexShader=shaderv+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n basinCoords=position.xz;');
    const fragment=ice?`
      vec2 uv=basinCoords;
      float frost=noise2(uv*.283)*.64+noise2(uv*1.41)*.23+noise2(uv*.031)*.13;
      float seam=(1.-smoothstep(.021,.044,abs(noise2(uv*.293)-.55)))*.206;
      float snow=smoothstep(.259,.692,frost);
      diffuseColor.rgb=mix(vec3(.073,.164,.242),vec3(.789,.838,.897),snow)+seam;
      normal=normalize(normal+vec3(frost-.5,0.,noise2(uv*2.347)-.5)*.069);
    `:`
      vec2 p=basinCoords;
      float now=seconds;
      vec2 g=vec2(0.);
      float l=length(vViewPosition);
      g+=cos(dot(p,vec2(.883,1.091))-now*3.204)*vec2(.042,.057);
      g+=cos(dot(p,vec2(-1.178,2.911))-now*5.237)*vec2(-.021,.049);
      g+=cos(dot(p,vec2(3.018,-.639))-now*5.669)*vec2(.033,-.006);
      float n=noise2(p*vec2(2.561,6.45)+now*vec2(.871,-1.31));
      float u=noise2(p*vec2(4.571,2.83)+now*vec2(-1.341,.636));
      g+=(vec2(n,u)-.5)*.142;
      g*=mix(1.,.232,smoothstep(103.,724.,l));
      normal=normalize(normal+vec3(g.x,.02,g.y));
      float r=dot(g,g);
      diffuseColor.rgb*=.79+.388*noise2(p*.059)+.091*(u-n);
      diffuseColor.rgb+=smoothstep(.033,.051,r)*.049;
    `;
    shader.fragmentShader=shaderf+shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n'+fragment);
  };
  return [m,time];
}
function surface(loops,winter,lower){
  const vertices=[],idx=[];
  const point=([x,z])=>[x-steleX,0,z-steleZ];
  for(const path of loops){
    const first=vertices.length/3,ring=path.map(([x,z])=>new T.Vector2(x,z));
    for(const p of path)vertices.push(...point(p));
    for(const [a,i,j] of T.ShapeUtils.triangulateShape(ring,[]))idx.push(first+a,first+j,first+i);
    if(lower)continue;
    // Keep a narrow submerged skirt under the contrasting road embankments.
    const orient=T.ShapeUtils.area(ring)>0?1:-1;
    for(let i=0;i<path.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length],u=c.x-a.x,v=c.y-a.y;
      const len=Math.hypot(u,v)||1,b=vertices.length/3;
      for(const q of [a,c]){
        vertices.push(q.x-steleX,0,q.y-steleZ,
          q.x-steleX+orient*5.32*v/len,-.062,q.y-steleZ-orient*5.32*u/len);
      }
      if(orient===1)idx.push(b,b+2,b+1,b+1,b+2,b+3);
      else idx.push(b,b+1,b+2,b+1,b+3,b+2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
  const [mat,clock]=water(winter,lower),mesh=new T.Mesh(geo,mat);
  mesh.position.set(steleX,lower?-32.8:-.174,steleZ);
  mesh.name=lower?'Ангара · нижний бьеф':'Иркутское водохранилище · заливы';
  mesh.receiveShadow=true;
  mesh.onBeforeRender=()=>{clock.value=performance.now()*.001};
  return mesh;
}
export function localWater(winter){
  const group=new T.Group();
  const channel=[[-13839.614,-11522.773],[-13812.211,-11522.773],
    [-13812.114,-11484.391],[-13839.196,-11483.029]];
  group.add(surface([...reservoir,tracks[264623908],tracks[-1922030],channel],winter,false));
  group.add(surface([[[-14219,-11460],[-15478,-12090],[-16880,-10361],[-15731,-9500]]],winter,true));
  return group;
}
