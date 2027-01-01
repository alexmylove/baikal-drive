import * as T from 'three';
import {clamp,smooth} from './route.js';

// Jetta VI EU halogen units. Distances below are measured on the supplied
// reflectors, in metres in BodySpace (-X forward, +Z left). Keep original
// coordinates on each vertex: the light pattern gets dented with the lens.
const lighting=`
varying vec3 lampCoord;
uniform vec4 controls; // side lights, dipped, high, fog
uniform vec4 signals;  // stop, reverse, rear fog, indicator
uniform vec3 liveL,liveR; // working lamp units
uniform float lensGain;
float oval(vec2 a,vec2 c,vec2 r){
 vec2 v=(a-c)/r;return dot(v,v);
}
float edgeAt(float x,float edge,float width){
 return 1.-smoothstep(edge-width,edge+width,x);
}
vec3 reflectorGlow(){
 vec3 xyz=lampCoord;
 bool left=xyz.z>0.;
 float z=abs(xyz.z),y=xyz.y,x=xyz.x;
 vec3 live=left?liveL:liveR;
 vec2 p=vec2(z,y);
 vec3 light=vec3(0.);
 float wink=left?max(0.,-signals.w):max(0.,signals.w);
 if(x< -1.78&&z>.389&&y>.3&&y<.794){
  vec3 warm=vec3(1.,.817,.574);
  if(y<.44){
   float d=oval(p,vec2(.689,.355),vec2(.043,.041));
   float rim=edgeAt(d,1.,.17);
   light+=vec3(1.,.785,.464)*rim*(2.5+11.*exp(-5.*d))*controls.w*live.y;
  }else if(y>.601){
   // Inner high and outer low bowls. Retain the fluting and the black
   // divider between them rather than turning on the entire clear cover.
   float outer=oval(p,vec2(.681,.712),vec2(.062,.060));
   float inner=oval(p,vec2(.569,.703),vec2(.058,.058));
   float flute=.92+.08*cos(46.*atan(y-.709,z-.678+.000001));
   float lo=(1.87*flute+13.*exp(-6.8*outer))*edgeAt(outer,.99,.148);
   float hi=(2.84+21.*exp(-7.3*inner))*edgeAt(inner,.96,.175);
   float mark=oval(p,vec2(.748,.690),vec2(.018,.021));
   light+=warm*(controls.y*lo+controls.z*hi+controls.x*3.1*exp(-mark))*live.x;
   float strip=abs(y-(.631+.129*max(0.,z-.655)));
   float ledge=edgeAt(strip,.007,.003)*smoothstep(.428,.47,z)*edgeAt(z,.744,.021);
   light+=warm*ledge*.52*controls.x*live.x;
   if(z>.52&&z<.64&&strip<.015)light+=wink*live.x*vec3(4.,1.24,.033);
  }
 }else if(x>1.876&&y>.796&&y<.969&&z>.331&&z<.782){
  // The wing section wraps around an amber centre. Its dual filament
  // changes intensity when braking. The trunk section stays at 5 W.
  float part=smoothstep(.585,.599,z-.094*(y-.88));
  vec2 outer=vec2((z-.627-.11*(y-.873))/.085,(y-.882)/.068);
  float q=length(pow(abs(outer),vec2(3.)));
  float cup=edgeAt(q,1.,.23)*(1.-edgeAt(q,.088,.05));
  float amber=edgeAt(abs(y-.893),.018,.003)*edgeAt(abs(z-.634),.028,.005);
  float spur=edgeAt(abs(y-.85),.011,.005)*edgeAt(z,.682,.009);
  float C=part*max(cup,spur)*(1.-amber)*smoothstep(.595,.615,z-.094*(y-.88));
  float plate=edgeAt(abs(y-.869),.011,.002)*edgeAt(abs(z-.417-.59*(y-.869)),.062,.003);
  float base=edgeAt(abs(y-.834-.03*(z-.48)),.018,.005);
  float top=edgeAt(abs(y-.921+.61*max(0.,.435-z)),.014,.005);
  float arc=smoothstep(.355,.402,z)*edgeAt(z,.579+.102*(y-.88),.005);
  float inner=(1.-part)*arc*(1.-plate)*max(.78*top,base);
  float ribs=.94+.046*cos(z*663.)+.042*sin(y*589.);
  vec3 red=vec3(1.,.0085,.002);
  light+=red*ribs*((.56*C+.47*inner)*controls.x+1.75*C*signals.x);
  if(left)light+=red*1.63*base*arc*signals.z;
  light+=vec3(1.,.904,.76)*3.9*signals.y*plate;
  light+=vec3(4.8,1.34,.017)*wink*amber;
  light*=live.z;
 }
 return light*lensGain;
}
`;

function applyLens(mesh,scale,state){
 const geo=mesh.geometry,p=geo.attributes.position;
 const coords=new T.BufferAttribute(new Float32Array(p.count*3),3);
 const v=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).multiply(mesh.scale).add(mesh.position);
  coords.setXYZ(i,v.x,v.y,v.z)
 }
 geo.setAttribute('reflectorPoint',coords);
 const m=mesh.material=mesh.material.clone();
 m.emissive.setHex(0);
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,state,{lensGain:{value:scale}});
  shader.vertexShader='attribute vec3 reflectorPoint; varying vec3 lampCoord;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\n lampCoord=reflectorPoint;');
  shader.fragmentShader=lighting+shader.fragmentShader
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=reflectorGlow();')
 };
 m.customProgramCacheKey=()=> 'jetta6-eu-optics-1';
 m.needsUpdate=true
}
// Dip the inner reflector briefly if high beams are already selected.
// Side markers, dipped beams and rear lamps follow the steady switch.
const highBeam=car=>car.highBeamFlash?car.beam!==3:car.beam===3;
export function attachOptics(get){
 const state={controls:{value:new T.Vector4(0,0,0,0)},signals:{value:new T.Vector4(0,0,0,0)},
  liveL:{value:new T.Vector3(1,1,1)},liveR:{value:new T.Vector3(1,1,1)}};
 for(const [id,gain] of Object.entries({Frame_Ruby:.93,Frame_Garnet:.46,Frame_Amber:.91,
  Frame_Reflector:1,Frame_BrightChrome:.87,Frame_Bezel:.78})){
  applyLens(get(id),gain,state)
 }
 const lenses=['L','R'].map((side,i)=>{
  const prefix='Crystal_Front_'+side+'_';
  const low=get(prefix+'H7Lens'),fog=get(prefix+'FogLens'),tail=get('Crystal_Rear_'+side+'_RedPMMA');
  for(const [mesh,gain] of [[low,.54],[fog,1.16],[tail,.93],[get(prefix+'H7Glass'),.64]])applyLens(mesh,gain,state);
  return {low,fog,tail,live:(i?state.liveR:state.liveL).value}
 });
 const stop=new T.Mesh(new T.BoxGeometry(.012,.019,.265),new T.MeshStandardMaterial({color:0x460910,roughness:.36,emissive:0xff1306,emissiveIntensity:0}));
 stop.position.set(1.618,1.134,0);stop.name='Parcel shelf · stop light';get('BodySpace').add(stop);
 function tick(car,sim){
  const level=car.beam||0,fog=car.fogs||0;
  let brake=!sim.idle&&car.brake>.047?1:0;
  if(car.handbrake&&!car.brake)brake=0;
  const signal=sim.time%.745<.36?(sim.blinker||0):0;
  state.controls.value.set(+(level>0),+(level>=2),+highBeam(car),+(fog>0));
  state.signals.value.set(brake,+(sim.engine&&(sim.reverse||car.gear<0)),+(fog===2),signal);
  for(const {low,fog,tail,live} of lenses)live.set(+!low.userData.broken,+!fog.userData.broken,+!tail.userData.broken);
  stop.material.emissiveIntensity=brake*3.24;
 }
 return {tick,lenses,state}
}

// The projected low beam has a flat horizon to the left and a raised right
// shoulder. Share the optical axes with the precipitation shader.
const profiles=[{angle:.394,pitch:.062,reach:68},{angle:.289,pitch:.025,reach:147},{angle:.787,pitch:.112,reach:26}];
function photometry(which){
 const profile=profiles[which],n=160,bytes=new Uint8Array(n*n*4);
 const exp=Math.exp;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n*2-1,v=(y+.5)/n*2-1;
  const h=v*Math.tan(profile.angle)-profile.pitch;
  const waist=1-smooth(h,.004+.028*smooth(u,.03,.35),.019+.039*smooth(u,.03,.35));
  const centre=exp(-5.4*u*u-43*h*h);
  const area=which===0?waist*(.18+.82*centre):which===1?.061+.81*centre+.13*exp(-2.*v*v):
    (1-smooth(h,-.021,.009))*(.08+.91*exp(-32*(h+.105)**2-1.6*u*u));
  const a=Math.round(255*clamp(area,0,1));
  bytes.set([a,a,a,255],(y*n+x)*4)
 }
 const map=new T.DataTexture(bytes,n,n,T.RGBAFormat);
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;return map
}
export function createBeams(jet){
 const maps=profiles.map((_,i)=>photometry(i));
 const lamps=[0,1,2,3].map(i=>{
  const side=i%2?1:-1,fog=i>=2;
  const light=new T.SpotLight(fog?0xffdda3:0xffe6c6,0,52,.35,.48,1.79);
  light.position.set(side*(fog?.693:.677),fog?.36:.71,fog?-2.073:-2.031);
  light.map=maps[fog?2:0];
  jet.body.add(light,light.target);
  return light
 });
 // x/y = intact left/right low/high, z/w = intact fog lamps
 const beamMask=new T.Vector4(),cone=new T.Vector4();
 function tick(c){
  if(!jet.rig)return;
  const high=highBeam(c);
  const opt=jet.rig.optics.lenses;
  const a=profiles[+high];
  cone.set(a.pitch,Math.tan(a.angle),high?.021:.073,+high);
  for(let i=0;i<4;i++){
   const fog=i>=2,side=i%2?1:-1;
   const beam=lamps[i],id=fog?2:+high,profile=profiles[id];
   const live=opt[i%2].live;
   const on=fog?c.fogs>0&&live.y:(high||c.beam>1)&&live.x;
   beamMask.setComponent(i,+on);
   if(beam.map!==maps[id])beam.map=maps[id];
   beam.intensity=on?(fog?159:high?3260:1350):0;
   beam.angle=profile.angle;beam.distance=profile.reach;
   beam.target.position.set(beam.position.x+side*(fog?.287:cone.z)*24,beam.position.y-profile.pitch*24,beam.position.z-24)
  }
 }
 return {lamps,beamMask,cone,tick}
}
