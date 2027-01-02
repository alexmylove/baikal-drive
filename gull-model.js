// The original .110 gull, not the later volumetric redesign.
// Exact old anchor points, swept profile, head/tail and colour panels.
// Curved tessellation adds surface detail; the old perimeter stays put.
// Wing motion uses the same two articulated segments with flexible tips.
import * as T from 'three';
import {smooth,clamp,mix} from './route.js';

const TAU=Math.PI*2;
const white=0xfffdf6,silver=0xb3c4d2,grey=0x8097aa,ink=0x2b3038;
const head=[0,.058,-.235],belly=[0,-.074,-.028],back=[0,.063,.01],tail=[0,.014,.225];
function bodyFaces(d){
 const root=[d*.063,.006,-.013],cheek=[d*.045,.015,-.172];
 return [[head,back,root,white],[head,root,cheek,white],[cheek,root,belly,silver],
  [head,cheek,[0,.019,-.30],0xe8a843],[back,tail,root,silver],[root,tail,belly,grey],
  [tail,[d*.102,.036,.298],root,white],[tail,[d*.102,.036,.298],[0,.02,.28],silver]]
}
function wingFaces(d){
 const a=[d*.324,.061,-.075],b=[d*.318,.041,.09],ridge=[d*.18,.069,-.01];
 const inner=[[[0,.032,-.114],ridge,a,white],[a,ridge,b,silver],
  [b,ridge,[0,.038,.128],grey],[[0,.038,.128],ridge,[0,.032,-.114],silver]];
 const lead=[0,0,0],edge=[d*.24,-.05,.053],tip=[d*.416,-.056,.191],heel=[d*.23,-.063,.16];
 const outer=[[lead,edge,heel,silver],[lead,heel,[0,-.02,.165],grey],
  [edge,tip,heel,ink],[heel,[d*.342,-.064,.202],edge,ink]];
 return {a,inner,outer}
}
const tone=new T.Color(),normal=new T.Vector3(),uvec=new T.Vector3(),vvec=new T.Vector3();
function mesh(parent,mat,faces,n,body=false){
 const pos=[],rgb=[],idx=[];
 for(const [a,b,c,color] of faces){
  tone.setHex(color);
  // Gentle doming of each old patch. Barycentric bubble goes to zero
  // on every original edge: coloured joins and silhouette stay exact.
  uvec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vvec.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
  normal.crossVectors(uvec,vvec).normalize();
  if(body){
   const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3-.004,z=(a[2]+b[2]+c[2])*.13;
   if(normal.x*x+normal.y*y+normal.z*z<0)normal.negate()
  }else if(normal.y<0)normal.negate();
  const amount=body?(color===0xe8a843?.0008:.0048):.0054;
  const start=pos.length/3,rows=[];
  for(let i=0;i<=n;i++){
   const row=[];rows.push(row);
   for(let j=0;j<=n-i;j++){
    const u=i/n,v=j/n,w=1-u-v,bubble=27*u*v*w;
    const bulge=amount*bubble,shade=1-.032*bubble;
    pos.push(a[0]*w+b[0]*u+c[0]*v+normal.x*bulge,a[1]*w+b[1]*u+c[1]*v+normal.y*bulge,a[2]*w+b[2]*u+c[2]*v+normal.z*bulge);
    rgb.push(tone.r*shade,tone.g*shade,tone.b*shade);row.push(pos.length/3-1)
   }
  }
  for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
   idx.push(rows[i][j],rows[i+1][j],rows[i][j+1]);
   if(j<n-i-1)idx.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1])
  }
 }
 const geo=new T.BufferGeometry(),attr=new T.Float32BufferAttribute(pos,3);
 attr.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',attr);
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere();
 // The maximum flexible excursion is under 5.5cm. Keep a conservative
 // fixed culling radius, with no normals/bounding recompute each frame.
 geo.boundingSphere.radius+=.10;
 const o=new T.Mesh(geo,mat);parent.add(o);return o
}
function flexState(o,span){
 const a=o.geometry.attributes.position,rest=a.array.slice(),weights=new Float32Array(a.count),twist=new Float32Array(a.count);
 for(let i=0;i<a.count;i++){const u=Math.abs(rest[i*3])/span;weights[i]=u*u;twist[i]=u*(rest[i*3+2]-.028)}
 return {a,rest,weights,twist,move(bend,curl){
  const pos=a.array;
  for(let i=0;i<a.count;i++)pos[i*3+1]=rest[i*3+1]+bend*weights[i]+curl*twist[i];
  a.needsUpdate=true
 }}
}
function glide(t,a,b){
 const u=clamp((t-a)/(b-a),0,1);
 return u*u*u*(10+u*(6*u-15))
}
export function createGull(scene){
 const group=new T.Group();group.name='Переход в чайку';group.visible=false;
 // The familiar white/silver graphic design and night treatment are
 // intentionally the old model's. No new eyes, bill or material palette.
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:0,depthWrite:true});
 const body=mesh(group,mat,[...bodyFaces(-1),...bodyFaces(1)],7,true);
 body.name='Classic gull • original body';
 const wings=[];
 for(const d of [-1,1]){
  const f=wingFaces(d),inner=mesh(group,mat,f.inner,9),outer=mesh(inner,mat,f.outer,10);
  inner.name='Classic gull • shoulder';outer.name='Classic gull • primaries';
  outer.position.set(...f.a);
  wings.push({d,inner,outer,a:f.a,inside:flexState(inner,.324),outside:flexState(outer,.416)})
 }
 scene.add(group);
 const displacement=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ');
 const screenPoint=new T.Vector3(),clip=new T.Matrix4(),meshClip=new T.Matrix4();
 const pieces=[body,...wings.flatMap(w=>[w.inner,w.outer])];
 const projected=pieces.map(o=>new Float64Array(o.geometry.attributes.position.count*3));
 // The first on-screen pixel, not visibility of the submitted group: the
 // first part of the current glide is hidden below the cinematic matte.
 // Short-circuit at the first pixel. Called only around the entry cue.
 function firstPixel(cam,{width,height,matte}){
  if(!group.visible||!(width>0&&height>0))return false;
  const left=0,right=Math.ceil(width)-1,top=Math.max(0,Math.ceil(matte-.5)),bottom=Math.min(Math.ceil(height)-1,Math.floor(height-matte-.5));
  if(bottom<top)return false;
  group.updateMatrixWorld(true);clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  for(let m=0;m<pieces.length;m++){
   const o=pieces[m],g=o.geometry,p=g.attributes.position,I=g.index,xy=projected[m];
   meshClip.multiplyMatrices(clip,o.matrixWorld);
   for(let i=0;i<p.count;i++){
    screenPoint.fromBufferAttribute(p,i).applyMatrix4(meshClip);
    xy[i*3]=(screenPoint.x+1)*width*.5;xy[i*3+1]=(1-screenPoint.y)*height*.5;xy[i*3+2]=screenPoint.z
   }
   for(let i=0;i<I.count;i+=3){
    const a=I.getX(i)*3,b=I.getX(i+1)*3,c=I.getX(i+2)*3;
    if(xy[a+2]<-1||xy[a+2]>1||xy[b+2]<-1||xy[b+2]>1||xy[c+2]<-1||xy[c+2]>1)continue;
    const ax=xy[a],ay=xy[a+1],bx=xy[b],by=xy[b+1],cx=xy[c],cy=xy[c+1];
    const x0=Math.max(left,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(right,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(top,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(bottom,Math.floor(Math.max(ay,by,cy)-.5));
    if(x0>x1||y0>y1)continue;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-10)continue;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const u=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/det,v=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/det;
     if(u>=0&&v>=0&&u+v<=1)return true
    }
   }
  }return false
 }
 return {group,firstPixel,update(t,cam,night,frame){
  group.visible=t>=0;if(!group.visible)return;
  // A smoother asymmetric stroke: every pulse shares the same phase.
  // Glide intervals fade in/out gradually, and the outer hand lags the
  // shoulder by a fraction of a beat, never changing pose abruptly.
  const phi=TAU*2.15*t+.27*Math.sin(t*.38),beat=Math.sin(phi);
  const packet=smooth(Math.sin(t*.253+.72),.44,.95);
  // First the lake breeze carries the bird with open wings.
  const launch=1-smooth(t,8.0,11.5),flap=mix(.26*packet,.40,launch)*smooth(t,5.1,8.3);
  const gliding=.024*Math.sin(t*.48);
  for(const {inner,outer,d,a,inside,outside} of wings){
   const rootStroke=flap*(beat+.12*Math.sin(2*phi-.55));
   inner.rotation.z=d*(rootStroke-.022+gliding);
   inner.rotation.y=d*(.012+.055*flap*Math.sin(phi-.4));
   inner.rotation.x=.021+.064*flap*Math.sin(phi-.63);
   const innerBend=.018*flap*Math.sin(phi-1.10)+.0023*Math.sin(t*.77);
   // Flex rises quadratically along the inner mesh. The wrist origin is
   // advanced by the actual bend at its shared anchor, so no seam opens.
   inside.move(innerBend,.032*flap*Math.sin(phi-.92));
   const anchorTwist=(a[2]-.028)*.032*flap*Math.sin(phi-.92);
   outer.position.set(a[0],a[1]+innerBend+anchorTwist,a[2]);
   const tangent=Math.atan(2*innerBend/.324);
   outer.rotation.z=d*(.048+tangent+.39*flap*Math.sin(phi-1.16));
   outer.rotation.y=d*(-.014+.072*flap*Math.cos(phi-.92));
   const distal=.044*flap*Math.sin(phi-1.60)+.0045*Math.sin(t*.67);
   outside.move(distal,.11*flap*Math.sin(phi-1.05))
  }
  // A close pass from below the lower right edge. Express the entry in
  // lens space so wide screens see the same sweeping arc as narrower ones.
  // Hand back to the existing course with zero residual speed/acceleration.
  const enter=smooth(t,1.0,6),dist=mix(3.35,4.55,enter),bob=Math.sin(phi-.4)*.036*flap;
  displacement.set(dist*(.125+.038*Math.sin(t*.47)),dist*(-.051+.019*Math.sin(t*.73))+bob,-dist);
  let approach=0;
  if(t<16.5){
   const settle=glide(t,10.2,16.5),depth=mix(1.86,3.54,glide(t,2.15,10.6));
   const lens=cam.projectionMatrix.elements;
   // Begin fully outside the lower-right lens; enter with a longer,
   // deliberate glide while the camera gains speed on the breath.
   const x=.30+1.19*(1-glide(t,1.5,10.7))+.023*Math.sin(t*.77);
   const y=-.12-1.30*(1-glide(t,1.2,10.2))+.18*glide(t,6,12)+.029*Math.sin(t*.73);
   displacement.set(mix(depth*x/lens[0],displacement.x,settle),
    mix(depth*y/lens[5]+bob,displacement.y,settle),-mix(depth,dist,settle));
   approach=1-glide(t,4.4,9.6)
  }
  group.position.copy(displacement.applyQuaternion(cam.quaternion).add(cam.position));
  if(frame&&Number.isFinite(frame.heading)){
   euler.set(clamp((frame.bodyPitch??0)*.62,-.23,.29)+.025*flap*beat,-frame.heading-.045*Math.sin(t*.38),clamp((frame.roll??0)*1.12,-.36,.36)+.022*Math.sin(t*.52),'YXZ');
   if(approach){euler.y+=.23*approach;euler.x+=.085*approach;euler.z-=.115*approach}
   group.quaternion.setFromEuler(euler)
  }else{
   group.quaternion.copy(cam.quaternion);group.rotateX(.08);group.rotateY(-.08*Math.sin(t*.38))
  }
  mat.color.setScalar(1-.66*(night||0));mat.opacity=1
 },dispose(){group.removeFromParent();group.traverse(o=>{if(o.isMesh)o.geometry.dispose()});mat.dispose()}}
}
