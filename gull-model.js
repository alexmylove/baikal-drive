// The shore bird flies towards -Z. Profiles are in millimetres, output in metres.
// One vertex-colour material keeps the white plumage readable in all day cycles.
import * as T from 'three';
import {smooth,clamp,mix} from './route.js';

const TAU=Math.PI*2;
const colour=hex=>new T.Color(hex);
const white=colour(0xfffdf6),pearl=colour(0xdce9f4),mantle=colour(0xabbfd1);
const slate=colour(0x748ca4),ink=colour(0x242b37),smoke=colour(0x3c4656);
const tint=(a,b,t)=>a.clone().lerp(b,t);

// Adjacent sections share the full ring, including the wrist and trailing edge.
function shell(){
 const p=[],rgb=[],idx=[];
 function vertex(x,y,z,c){
  p.push(x*.001,y*.001,z*.001);rgb.push(c.r,c.g,c.b);return p.length/3-1
 }
 function join(a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   idx.push(a[i],a[j],b[i],b[i],a[j],b[j])
  }
 }
 function close(r,flip){
  // Ear-to-ear strip across a thin airfoil, or convex end of a loft.
  let a=0,b=r.length-1;
  while(b-a>1){
   const i=r[a],j=r[b],k=(b-a)%2?r[++a]:r[--b];
   if(flip)idx.push(i,j,k);else idx.push(i,k,j)
  }
 }
 function loft(n,ring){
  let last;
  for(let i=0;i<=n;i++){
   const row=ring(i);
   if(last)join(last,row);else close(row,true);
   last=row
  }
  close(last,false)
 }
 function build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(idx);g.computeBoundingSphere();return g
 }
 return {vertex,loft,build}
}

function torso(){
 const m=shell();
 // z, half width, crown/back, throat/keel. One unbroken nape and shoulder.
 const profile=[
  [-244,5,39,23],[-241,14,46,16],[-237,21,52,10],[-230,28,60,4],
  [-221,34,67,-1],[-210,38,71,-5],[-198,40,73,-7],[-186,40,72,-8],
  [-174,39,68,-10],[-160,37,62,-14],[-146,37,56,-20],[-132,39,52,-29],
  [-116,44,51,-40],[-99,50,53,-53],[-80,56,57,-63],[-59,60,60,-70],
  [-36,63,62,-74],[-10,64,63,-74],[16,63,62,-71],[41,61,59,-65],
  [65,57,55,-56],[91,52,50,-45],[114,46,45,-34],[136,40,39,-24],
  [157,34,33,-15],[176,28,28,-7],[193,20,23,0],[207,12,19,6],[216,4,16,11]
 ];
 function round(rows,count,paint){
  m.loft(rows.length-1,i=>{
   const [z,w,high,low]=rows[i],row=[];
   for(let j=0;j<count;j++){
    const angle=j*TAU/count,h=Math.sin(angle),x=w*Math.cos(angle);
    row.push(m.vertex(x,mix(low,high,.5+.5*h),z,paint(z,h,Math.cos(angle))))
   }
   return row
  })
 }
 round(profile,24,(z,h,side)=>{
  const back=smooth(z,-122,-58)*(1-smooth(z+37*(1-h),73,170))*smooth(h,.14,.71);
  const c=tint(pearl,white,smooth(h,-.68,.74)).lerp(mantle,back);
  const shadow=smooth(z,-130,-65)*(1-smooth(z,77,145))*(1-smooth(Math.abs(h-.17),0,.46));
  const keel=smooth(z,-160,-75)*(1-smooth(z,133,204));
  // Soft sky key across the nape, cooler occlusion under the scapulars.
  const light=smooth(h-.38*side,-.93,1.08);
  const coverts=back*(1-smooth(h,.53,.98));
  const rump=smooth(z,122,208)*smooth(h,-.47,.73);
  return c.multiplyScalar(1-(.52+.19*keel)*(1-light)-.20*shadow-.22*coverts-.19*rump)
 });
 // Tapered bill with a hooked maxilla, mouth line and red gonys mark.
 const bill=[
  [-300,1.3,17,14],[-298,3.8,22,14],[-295,5.5,26,15],[-291,6.8,29,14],
  [-287,7.6,30,12],[-283,8,31,11],[-279,8.5,31,11],[-275,8.8,32,12],
  [-268,9,33,14],[-262,9.5,34,14],[-256,10,35,14],[-252,10.4,36,14],
  [-246,11,38,13],[-237,13,42,12],[-226,15,45,10]
 ];
 round(bill,16,(z,h)=>{
  const c=tint(colour(0xdb8825),colour(0xffcf51),smooth(h,-1,.8));
  if(z>=-291&&z<=-279&&h<-.2)c.lerp(colour(0xbf3822),.95);
  if(z>-296&&Math.abs(h)<.01)c.multiplyScalar(.32);
  if(z===-256&&h>.32&&h<.40)c.multiplyScalar(.24);
  return c
 });
 for(const side of [-1,1]){
  // Successive rings sit just proud of the cheek. The dark pupil is ~5 mm.
  const eye=[[35,6.4,0xa36b4c],[38.6,5.6,0xa1452e],[39.1,4.8,0x522d25],
   [39.5,4.1,0xd3a75c],[39.9,3.1,0xb19055],[40.3,2.7,0x151821],[40.6,.8,0x0d1520]];
  m.loft(eye.length-1,i=>{
   const [x,r,col]=eye[i],row=[];
   for(let j=0;j<12;j++){
    const a=side*j*TAU/12,dy=r*Math.cos(a),dz=r*Math.sin(a);
    row.push(m.vertex(side*(x+.13*dz-.11*dy),37+dy,-209+dz,
     colour(i===5&&dy>1&&dz<-.5?0xd4e5e9:col)))
   }
   return row
  })
 }
 return m.build()
}

// Rounded nose, arched upper surface, thin shared feather edge.
// A complete ring connects dorsal and ventral faces without a two-sided pass.
function section(samples,point){
 const row=[];
 for(const v of samples)row.push(point(v,1));
 for(let j=samples.length-2;j>0;j--)row.push(point(samples[j],-1));
 return row
}
function tailFan(){
 const m=shell();
 m.loft(36,i=>{
  const q=i/3,u=q/6-1,edge=u*u,groove=Math.cos(TAU*q);
  return section([0,.22,.46,.72,.92,1],(v,face)=>{
   const x=u*mix(23,94,v+.55*v*(1-v)),z=mix(114,297-10*edge-2.2*groove,v);
   const y=9+13*v-8*edge*v+Math.sin(Math.PI*v)*(face*(6-4*v)+4)-.85*groove*v;
   const c=tint(pearl,white,smooth(v,.53,1));
   c.multiplyScalar((face>0?1:.66)*(.66+.34*v-.14*groove*v));
   return m.vertex(x,y,z,c)
  })
 });
 return m.build()
}

// Each interval runs from a covert at the leading edge to its own remex.
// The primaries fan aft and outboard beyond the carpal bend.
// [leading x,z, trailing x,z] at successive feather boundaries.
const plan=[
 [16,-64,16,82],[43,-77,43,111],[70,-80,70,126],[97,-79,97,131],
 [124,-78,123,133],[151,-79,149,132],[178,-82,175,130],[205,-86,201,127],
 [232,-91,227,123],[259,-96,253,118],[286,-100,279,113],[312,-102,305,108],
 [334,-101,332,103],[351,-99,362,99],[368,-96,396,98],[385,-92,433,99],
 [404,-87,473,101],[425,-82,517,104],[449,-75,564,110],[475,-67,615,118],
 [505,-56,659,127],[540,-42,705,129],[584,-24,747,108]
];
function wing(){
 const m=shell(),chord=[0,.048,.155,.33,.51,.60,.78,.863,.94,.98,1];
 // Three intervals per secondary and four per primary.
 m.loft(76,i=>{
  const q=i<=36?i/3:12+(i-36)/4,k=Math.min(21,Math.floor(q)),f=q-k;
  const [x0,z0,x1,z1]=plan[k].map((x,j)=>mix(x,plan[k+1][j],f));
  const cleft=Math.pow(Math.abs(2*f-1),3),hand=smooth(q,12,22);
  return section(chord,(v,face)=>{
   const edge=smooth(v,.48,1),flute=cleft*edge;
   const length=v-flute*(.014+.092*hand**3)*(1-smooth(q,21.5,22));
   const outer=smooth(q,19,22),arc=4*length*(1-length);
   const x=mix(x0,x1,length)+outer*arc*9,z=mix(z0,z1,length)-outer*arc*11;
   const end=1-.88*smooth(q,21,22);
   const thick=(15-9*hand)*Math.sqrt(6.75*v)*(1-v)*end;
   const y=arc*(11-6*hand)*end-(v-.24)*(16-9*hand)+face*thick-1.9*flute;
   const c=face>0?tint(white,mantle,smooth(v,.04,.32)).lerp(slate,.67*smooth(v,.51,.60)):
    tint(pearl,white,.77*edge);
   // Charcoal outer webs, contrasting white trailing bar and P10 mirror.
   const black=smooth(q,15.35,16.1)*smooth(v,.98-.125*(q-15),1.03-.125*(q-15));
   c.lerp(face>0?ink:smoke,black);
   const mirror=smooth(q,21.12,21.55)*smooth(v,.78,.86)*(1-smooth(v,.86,.94));
   c.lerp(white,Math.max(mirror,smooth(v,.81+.17*black,.865+.135*black)));
   const shade=(face>0?1:.68)-.17*smooth(v,.33,.60)*(1-smooth(v,.60,.78));
   c.multiplyScalar((shade-.26*flute)*(1-.29*(1-smooth(x,42,132))));
   return m.vertex(x,y+21,z,c)
  })
 });
 const geo=m.build(),position=geo.attributes.position,rest=position.array.slice();
 position.setUsage(T.DynamicDrawUsage);
 // Conservative bounds for either handedness at full stroke.
 geo.boundingSphere=new T.Sphere(new T.Vector3(),.84);
 // Integrate local tangents at constant arc length. Recovery folds the wrist
 // and sweeps the fingers aft, while the power stroke opens the hand again.
 const n=32,step=.76/n,frames=new Float32Array((n+1)*6);
 const stations=Array.from({length:n+1},(_,i)=>{
  const x=i*step;
  return {root:smooth(x,.03,.105),hand:smooth(x,.24,.46),tip:smooth(x,.48,.75),
   arch:.24-.15*smooth(x,.08,.29)-.32*smooth(x,.25,.42)+.20*smooth(x,.47,.74)}
 });
 function pose(t,phi,flap){
  const stroke=flap*(Math.sin(phi)+.1*Math.sin(2*phi-.55));
  const recoil=flap*Math.cos(phi-.16),wrist=flap*Math.sin(phi-1.26),tipLag=flap*Math.sin(phi-1.82);
  const float=.022*Math.sin(t*.48),flutter=.031*Math.sin(t*.67);
  let x=0,y=0,z=0,dx=1,dy=0,dz=0;
  for(let i=0;i<=n;i++){
   const {root,hand,tip,arch}=stations[i];
   const angle=root*(arch+stroke*(1-.36*hand)+float+hand*(.83*wrist-.10*flap)+tip*(.38*tipLag+flutter));
   const sweep=hand*(.15*flap+.29*recoil),twist=root*(.08*wrist-.38*hand*recoil);
   const c=Math.cos(angle),s=Math.sin(angle),cs=Math.cos(sweep),sn=Math.sin(sweep);
   if(i){x+=(dx+c*cs)*step*.5;y+=(dy+s*cs)*step*.5;z+=(dz+sn)*step*.5}
   dx=c*cs;dy=s*cs;dz=sn;
   const k=i*6;
   frames[k]=x;frames[k+1]=y;frames[k+2]=z;frames[k+3]=c;frames[k+4]=s;frames[k+5]=twist
  }
  const p=position.array;
  for(let i=0;i<p.length;i+=3){
   const a=rest[i]/step,j=Math.floor(a),k=6*j,f=a-j;
   const twist=mix(frames[k+5],frames[k+11],f);
   const h=rest[i+1]-.021-(rest[i+2]+.025)*twist;
   p[i]=mix(frames[k],frames[k+6],f)-h*mix(frames[k+4],frames[k+10],f);
   p[i+1]=.021+mix(frames[k+1],frames[k+7],f)+h*mix(frames[k+3],frames[k+9],f);
   p[i+2]=rest[i+2]+mix(frames[k+2],frames[k+8],f)+(rest[i+1]-.021)*twist
  }
  position.needsUpdate=true
 }
 return {geo,pose}
}

export function createGull(scene){
 const group=new T.Group();group.name='Переход в чайку';group.visible=false;
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:true});
 const body=torso(),fan=tailFan(),foil=wing();
 function part(name,geo){
  const o=new T.Mesh(geo,mat);o.name='Classic gull • '+name;group.add(o);return o
 }
 part('body',body);
 const tail=part('tail',fan),left=part('left wing',foil.geo),right=part('right wing',foil.geo);
 left.scale.x=-1;
 scene.add(group);
 const displacement=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
 return {group,update(t,cam,night,frame){
  group.visible=t>.48;if(!group.visible)return;
  // Retain the release's beat, glide windows, camera-relative offset and fade.
  const phi=TAU*2.15*t+.27*Math.sin(t*.38),beat=Math.sin(phi);
  const packet=smooth(Math.sin(t*.253+.72),.44,.95);
  const launch=1-smooth(t,4.6,10.5),flap=mix(.26*packet,.44,launch);
  foil.pose(t,phi,flap);
  const bank=clamp(frame?.roll??0,-.27,.27);
  left.rotation.z=right.rotation.z=-.064*bank+.009*Math.sin(t*.84);
  tail.rotation.x=.021*Math.sin(t*.82)-.062*flap*Math.sin(phi-.96);
  tail.rotation.y=-.12*bank;
  const enter=smooth(t,.48,6),dist=mix(3.35,4.55,enter),bob=Math.sin(phi-.4)*.036*flap;
  displacement.set(dist*(.125+.038*Math.sin(t*.47)),dist*(-.051+.019*Math.sin(t*.73))+bob,-dist);
  group.position.copy(displacement.applyQuaternion(cam.quaternion).add(cam.position));
  if(frame&&Number.isFinite(frame.heading)){
   euler.set(clamp((frame.bodyPitch??0)*.62,-.23,.29)+.025*flap*beat,-frame.heading-.045*Math.sin(t*.38),clamp((frame.roll??0)*1.12,-.36,.36)+.022*Math.sin(t*.52),'YXZ');
   group.quaternion.setFromEuler(euler)
  }else{
   group.quaternion.copy(cam.quaternion);group.rotateX(.08);group.rotateY(-.08*Math.sin(t*.38))
  }
  mat.color.setScalar(1-.66*(night||0));mat.opacity=smooth(t,.48,3.8)
 },dispose(){group.removeFromParent();body.dispose();fan.dispose();foil.geo.dispose();mat.dispose()}}
}
