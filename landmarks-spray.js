// Pool caustics and jets for both squares. Positions are local metres and
// every streamline has independent ballistic flight and landing scatter.
import * as T from 'three';
import {rng} from './route.js';

const vertex=`
  attribute vec4 flight;
  attribute vec3 offset;
  uniform float seconds;
  varying float alpha;
  void main(){
    float t=fract(seconds*flight.z+flight.w);
    vec3 a=position;
    a.xz+=offset.xy*t;
    a.y+=flight.x*t*(1.0-t)+offset.z*t;
    vec4 view=modelViewMatrix*vec4(a,1.);
    float d=max(.2,-view.z);
    gl_Position=projectionMatrix*view;
    gl_PointSize=clamp(flight.y*projectionMatrix[1][1]*360./d,1.3,12.);
    alpha=(1.-smoothstep(70.,210.,d))*mix(.69,.31,t);
  }
`;
const fragment=`
  varying float alpha;
  void main(){
    float d2=dot(gl_PointCoord-.5,gl_PointCoord-.5);
    float a=1.-smoothstep(.085,.249,d2);
    if(a<.03||alpha<.01)discard;
    gl_FragColor=vec4(vec3(.79, .95,1.17)+max(0.,.151-d2)*2.1,a*alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// surface is an upward-facing, convex XZ polygon at local y=0.
// Jet: [x,z,apex above nozzle,dx,dz,count,dispersion,launch y,landing y].
export function spray(surface,jets,seed=701){
  const g=new T.Group(),random=rng(seed);
  const t={value:0},advance=()=>{t.value=performance.now()*.001};
  const geometry=new T.BufferGeometry(),index=[];
  geometry.setAttribute('position',new T.Float32BufferAttribute(surface.flatMap(p=>[p[0],0,p[1]]),3));
  for(let i=1;i<surface.length-1;i++)index.push(0,i,i+1);
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  if(geometry.attributes.normal.getY(0)<0){
    geometry.setIndex(index.reverse());
    geometry.computeVertexNormals();
  }
  const water=new T.MeshStandardMaterial({roughness:.185,metalness:.668,color:0x658387,envMapIntensity:1.481});
  water.userData.local=true;
  water.customProgramCacheKey=()=>'irkt-fountain-water-v1';
  water.onBeforeCompile=shader=>{
    shader.uniforms.seconds=t;
    shader.vertexShader='varying vec2 drift;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n drift=position.xz;');
    shader.fragmentShader='varying vec2 drift; uniform float seconds;\n'+shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float a=sin(dot(drift,vec2(12.,9.2))+seconds*3.43+sin(drift.y*3.));
        float b=cos(dot(drift,vec2(-7.3,13.2))+seconds*4.68+sin(drift.x*5.));
        float c=sin(dot(drift,vec2(2.2,-4.73))+seconds*2.83);
        normal=normalize(normal+vec3(.11*a+.071*c,.04*c,.084*b));
        diffuseColor.rgb*=1.+.092*(a+b+c);
      `);
  };
  const plane=new T.Mesh(geometry,water);
  plane.onBeforeRender=advance;
  plane.receiveShadow=true;
  g.add(plane);
  const p=[],v=[],u=[];
  let extent=0;
  for(const [x,z,h,dx,dz,n=120,spread=.32,launch=0,landing=0] of jets){
    extent=Math.max(extent,Math.hypot(Math.hypot(dx,dz)+spread,Math.max(h*1.2,Math.abs(launch-landing))));
    for(let i=0;i<n;i++){
      const radius=Math.pow(random(),1.77)*spread,angle=random()*Math.PI*2;
      const speed=(.921+.158*random())*Math.sqrt(19.62*h);
      const duration=(speed+Math.sqrt(Math.max(0,speed*speed+19.62*(launch-landing))))/9.81;
      p.push(x+.025*(random()-.5),launch+.03,z+.025*(random()-.5));
      v.push(4.905*duration*duration,.018+.054*random(),1/duration,(i+random())/n);
      u.push(dx+radius*Math.cos(angle),dz+radius*Math.sin(angle),landing-launch);
    }
  }
  if(v.length){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geometry.setAttribute('flight',new T.Float32BufferAttribute(v,4));
    geometry.setAttribute('offset',new T.Float32BufferAttribute(u,3));
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius+=extent;
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
      uniforms:{seconds:t},transparent:true,depthWrite:false,depthTest:true});
    material.userData.local=true;
    const drops=new T.Points(geometry,material);
    drops.onBeforeRender=advance;
    g.add(drops);
  }
  g.name='Фонтан · вода и струи';
  return g;
}
