// A shared tailored jacket and 3-bone sleeve/trouser shells. Measurements are
// metres in a right-handed frame, front -Z. Cloth stays continuous over a
// flexing joint; there are no separate cylinders ending at the elbow.
import * as T from 'three';
import {Batch,canvasMap,mat,group,mix,smooth,clamp,TAU,PI} from './vehicle-mesh.js';

const V=T.Vector3;
const zip=0x191f24,outer=0x3c4651,inner=0x1d242d,stitch=0x54606b;
const denim=0x425569,faded=0x54677a,jeansThread=0x83684b;
const sq=(a,b)=>Math.sign(a)*Math.pow(Math.abs(a),b);

function twill(){
  const map=canvasMap(256,256,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h);
    let r=1310369;
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      r=(Math.imul(1664525,r)+1013904223)>>>0;
      const n=(j*w+i)*4;
      const v=207+15*Math.cos(i*TAU/4)+12*Math.cos((i-j*2)*TAU/8)+(r/4294967296-.5)*35;
      data.data.set([v,v,v,255],n);
    }
    ctx.putImageData(data,0,0);
  });
  map.colorSpace=T.NoColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}

export function tailored(){
  const cloth=twill();
  const weave=mat(0xffffff,.812,.004,{map:cloth,bumpMap:cloth,bumpScale:.00125,envMapIntensity:.68});
  const rubber=mat(0xffffff,.593,.019,{envMapIntensity:.68});
  const alloy=mat(0xffffff,.358,.58);
  const hair=mat(0xffffff,.71,.001,{map:cloth,bumpMap:cloth,bumpScale:.00043,envMapIntensity:.67});
  return {weave,rubber,alloy,hair};
}

function loft(table,v){
  let j=0;
  while(j<table.length-2&&v>table[j+1][0])j++;
  const b=table[j],c=table[j+1],a=table[Math.max(0,j-1)],d=table[Math.min(table.length-1,j+2)];
  const span=c[0]-b[0],t=clamp((v-b[0])/span),s=1-t;
  return b.map((val,i)=>mix(val,c[i],t*t*(3-2*t))+t*s*span*(
    s*(c[i]-a[i])/(c[0]-a[0])-t*(d[i]-b[i])/(d[0]-b[0])));
}
const bodice=[
 [-.084,.108,.059,-.006,.4],[-.067,.159,.092,-.002,.57],
 [-.049,.172,.102,-.007,.82],[-.018,.171,.103,-.012,.73],
 [.003,.187,.117,-.011,.86],[.033,.191,.121,-.011,.994],
 [.065,.181,.115,-.009,.8],[.112,.177,.118,-.008,.995],
 [.165,.165,.112,-.004,.91],[.232,.177,.115,-.007,.95],
 [.296,.179,.121,-.006,1],[.346,.186,.121,-.009,.96],
 [.379,.194,.110,-.003,.92],[.413,.201,.102,.001,.87],
 [.435,.195,.097,.005,.985],[.45,.177,.089,.009,.885],
 [.464,.145,.081,.013,.81],[.481,.102,.069,.011,.926],
 [.486,.074,.058,.011,.659],[.491,.006,.003,.013,.4]
];
// Origin at the pelvis. Shoulder width, front and back depths are independent
// of height so the same outfit follows standing and seated postures.
export function makeCoat(parent,m,driving){
  const g=group(parent,'Jacket · lining and hardware'),b=new Batch();
  const bottom=driving?-.022:-.042;
  function cut(a,v,extra=0){
    const [y,rx,rz,zc,k]=loft(bodice,v);
    const sx=Math.sin(a),cz=Math.cos(a),flank=Math.abs(sx);
    const main=smooth(-.015,.082,y)*smooth(.466,.38,y);
    const flap=main*.0034*Math.sin(a*14.1+3.1*Math.sin(y*12.7));
    const hem=1-smooth(-.016,.005,y);
    const pressed=driving?smooth(.14,-.018,y):0;
    const seam=1-smooth(0,.14,Math.abs(sx));
    // The rear camera looks straight at the join. Keep each angular
    // frequency periodic and leave ease for the waistband under the coat.
    const creases=main*(.0045*Math.sin((driving?5.5:5)*a+19.2*y+2.17*Math.sin(a*3+13.8*y))+
      .0028*Math.sin((driving?7.5:7)*a+y*59.7+.3*Math.cos((driving?16.33:16)*a)))+flap+hem*.0011*Math.sin(a*106);
    const fold=creases+extra+seam*(.0028+.0016*Math.sin(y*41));
    const axilla=flank*smooth(.28,.413,y);
    const t=driving?.142*y:0;
    const ease=driving?0:smooth(.149,.006,y);
    const x=(rx+fold+.015*ease)*sq(sx,.893);
    const z=zc+t+.008*ease-(rz+fold+.023*ease)*sq(cz,.864)-pressed*(.011+.012*flank);
    return [x,y+.0037*main*Math.sin(4*a+11*y),z,k*(1+creases*16-.156*axilla-.064*seam),a*1.527,y*8.6];
  }
  b.panel(m.weave,90,84,(u,v)=>cut(TAU*(u-(driving?.5:0)),mix(bottom,.491,v)),true,outer);
  // Raised elastic hem and the front zipper, with staggered teeth.
  if(!driving){
    b.panel(m.weave,90,7,(u,t)=>{
      const p=cut(TAU*(u-.5),bottom,-.018*t);
      p[1]+=.0064*t;p[3]=.597-.15*t;return p;
    },[0,-1,0],inner);
    b.panel(m.weave,4,50,(u,v)=>cut(PI+(u-.5)*.064,mix(.014,.376,v),.00104),[0,0,1],0x38414b);
    for(let sign of [-1,1]){
      const stitched=(u,extra)=>cut(sign*(PI-.023),mix(.019,.375,u),extra);
      b.curve(m.weave,43,u=>stitched(u,.001),.00087,4,0x414951);
    }
    for(let h of [-.041,-.015])b.curve(m.weave,80,u=>cut(TAU*(u-.5),h,.0009),.0014,5,zip);
  }
  b.panel(m.weave,6,56,(u,v)=>cut((u-.5)*.122,mix(bottom,.45,v),.0018),true,zip);
  for(let sign of [-1,1]){
    for(let i=0;i<2;i++)
      b.curve(m.weave,49,u=>cut(sign*(.059+i*.018),mix(bottom,.441,u),.00218),i===0?.00088:.00053,4,i?stitch:inner);
    for(let i=0;i<74;i++){
      const y=mix(bottom+.005,.437,(i+.47*(1+sign))/75);
      const q=cut(sign*.014,y,.0028);
      b.box(m.alloy,q,[.00415,.00171,.00145],0,null,0x646665);
    }
    // A diagonal double welt built into the front of the jacket.
    const welt=(u,v,r=0)=>cut(sign*(.562+.488*u+(v-.5)*.186),.039+.137*u-.013*v,r);
    b.panel(m.weave,28,5,(u,v)=>welt(u,v,.003+.00255*Math.sin(v*PI)),[0,0,-1],inner);
    for(let k of [.054,.23,.877,.972])b.curve(m.weave,26,u=>welt(u,k,k===.23?.0057:.0042),k===.23?.00186:.00073,4,k===.23?zip:stitch);
    // Panel seams run under the arms, around the scapula and over the shoulder.
    for(let k of [-.008,.017])
      b.curve(m.weave,42,u=>cut(sign*(1.46+k+.144*Math.sin(PI*u)),mix(bottom,.426,u),.00084),.00074,4,inner);
    b.curve(m.weave,34,u=>cut(sign*(.033+1.79*u),.359-.081*u+.013*Math.sin(PI*u),.001),.0011,5,inner);
    b.curve(m.weave,34,u=>cut(sign*(.033+1.79*u),.363-.081*u+.013*Math.sin(PI*u),.0011),.00058,4,stitch);
    b.curve(m.weave,39,u=>cut(sign*(PI-u*1.841),.342+.034*Math.cos(PI*u),.00089),.0012,4,inner);
  }
  const pull=cut(0,.438,.0058);
  b.box(m.alloy,pull,[.012,.014,.005],.0016,null,0x8c8275);
  b.box(m.alloy,[pull[0]+.001,pull[1]-.013,pull[2]-.004],[.007,.023,.003],.001,[.19,0,-.074],0x70695e);
  // Standing padded collar and a ribbed crew-neck below it.
  function collar(u,v,r=0){
    const a=PI+(u-.5)*(TAU-.362-.64*v);
    const flare=smooth(.41,1,v),pulse=.0031*Math.cos(6*a)*Math.sin(PI*v);
    const z=driving?.066:.003,neck=.079+.01*flare+pulse+r;
    return [Math.sin(a)*(neck+.015),.424+v*(.077-.024*Math.cos(a)),z-Math.cos(a)*(neck+.004),.68+.26*Math.sin(v*PI),u*5,v];
  }
  b.panel(m.weave,49,12,(u,v)=>collar(u,v),true,outer);
  b.panel(m.weave,49,12,(u,v)=>collar(u,v,-.0035),false,inner);
  b.curve(m.weave,48,u=>collar(u,1,-.002),.00272,5,zip);
  for(let side of [0,1])b.curve(m.weave,12,v=>collar(side,v,-.0017),.0027,5,inner);
  b.panel(m.weave,40,9,(u,v)=>{
    const a=u*TAU;
    return [(.072-.015*v)*Math.sin(a),.439+.044*v,(driving?.054:-.007)-(.08-.019*v)*Math.cos(a),.85,u*4,v];
  },true,0x5d6164);
  b.finish(g,'Windbreaker',false,true);
  return g;
}

// The skin starts at the shoulder or hip, follows +Z to 0.6/0.85 m. A central
// joint frame preserves the outside volume instead of pinching it to a line.
const armProfile=[[0,.0001,.61],[.015,.034,.78],[.048,.058,.85],[.112,.073,.95],[.161,.073,1],
 [.232,.069,.88],[.302,.067,.98],[.348,.064,.91],[.391,.065,.887],[.443,.061,.86],
 [.47,.065,.98],[.497,.063,.87],[.533,.059,.92],[.59,.065,.91],[.646,.062,1],
 [.699,.058,.95],[.744,.06,.91],[.795,.057,.96],[.84,.052,.848],[.885,.055,.92],
 [.909,.05,.79],[.924,.051,.83],[.932,.049,.714],[.943,.042,.821],[.949,.042,.776],
 [.97,.043,.828],[.989,.042,.806],[.997,.04,.967],[1,.025,.5]];
const legProfile=[[0,.065,.68],[.046,.092,.818],[.136,.092,.9],[.186,.089,1],[.245,.085,.982],
 [.324,.081,.944],[.41,.072,.967],[.473,.071,.925],[.504,.069,.879],[.533,.069,.88],
 [.583,.065,.973],[.625,.063,.952],[.676,.064,.857],[.74,.06,.978],[.789,.058,.903],
 [.846,.056,.894],[.889,.055,.806],[.915,.058,.895],[.946,.053,.822],[.968,.055,.943],
 [.992,.055,.84],[1,.046,.654]];
const Z=new V(0,0,1),X=new V(),Y=new V(),U=new V(),W=new V(),B=new V(),S=new V();
const axis=new V(),norm=new V(),ortho=new V();
const mat4=new T.Matrix4(),unit=new T.Quaternion(),quarter=new T.Quaternion();
function align(bone,origin,tangent,length,d,r=1,frame=null,dt=0){
  X.set(1,0,0);
  X.addScaledVector(tangent,-tangent.x);
  const condition=X.length();
  X.normalize();
  if(X.lengthSq()<.5)X.set(0,0,1);
  if(frame){
    // The projected X axis becomes ill-conditioned when the seated
    // forearm crosses the wheel laterally. Transport its prior radius
    // through the new tangent, then bound only the axial re-alignment.
    // Keep the original frame exactly away from that cone and recovery.
    if(frame.ready&&(condition<.42||frame.limited)){
      ortho.copy(frame.x).applyQuaternion(quarter.setFromUnitVectors(frame.z,tangent)).normalize();
      const delta=Math.atan2(norm.crossVectors(ortho,X).dot(tangent),ortho.dot(X));
      const limit=Math.max(0,dt)*8.5;
      const turn=clamp(delta,-limit,limit);
      frame.limited=Math.abs(delta-turn)>1e-8;
      if(frame.limited)X.copy(ortho).applyAxisAngle(tangent,turn).normalize();
    }
    frame.x.copy(X);frame.z.copy(tangent);frame.ready=true;
  }
  Y.crossVectors(tangent,X).normalize();
  S.copy(tangent).multiplyScalar(length);
  bone.matrix.makeBasis(X.multiplyScalar(r),Y,S);
  bone.matrix.setPosition(origin.x-S.x*d,origin.y-S.y*d,origin.z-S.z*d);
  bone.matrixWorldNeedsUpdate=true;
}
export function makeLimb(parent,m,arm,side,driving){
  const b=new Batch(),table=arm?armProfile:legProfile;
  const length=arm?.562:.834,joint=.517;
  const sleeveColor=arm?outer:denim;
  const material=m.weave;
  const rows=arm?74:61,columns=arm?50:34;
  const fit=(driving?(arm?.928:.886):1);
  function cut(a,v,h=0){
    const [,radius,k]=loft(table,v);
    const around=Math.sin(a),across=Math.cos(a);
    const hem=arm?smooth(.928,.958,v):0;
    const knee=1-smooth(.002,.088,Math.abs(v-joint));
    const lower=smooth(.549,.78,v);
    const bend=(1-hem)*smooth(.007,.142,v);
    const ridge=.0015*Math.sin(6.11*a+32*v+1.617*Math.sin(4*a-22*v));
    const wave=.00168*Math.cos(3*a+38*v);
    const accordion=.0037*Math.cos(7*a-v*97+4.63*Math.cos(3*a+v*18));
    const rib=hem*.00091*Math.sin(21*a);
    const fold=bend*(ridge+wave+accordion*(.26+.54*lower+.54*knee))+rib;
    const ankle=!arm&&!driving?smooth(.883,.945,v):0;
    const r=(radius*fit+h+fold+.0038*ankle),y=r*(arm?.945:1.034);
    const z=length*v+bend*(.0052*Math.sin(4*a+11.5*v)+.0027*Math.cos(3*a-39*v))*(1-smooth(.9,.995,v));
    const ao=k*(1+fold*17.64-.15*hem+.08*knee*(1-around))*(.86+.113*side*across);
    return [r*across,y*around,z,ao,a*(arm?.55:.624),v*(arm?4.7:5.7)];
  }
  b.panel(material,columns,rows,(u,v)=>cut(TAU*u,v),false,sleeveColor);
  // Underarm gusset, double-stitched outseam and the cuff ribbing.
  for(let dir of [1,-1]){
    const a=dir===side?0:PI;
    for(let d of [-.038,.052])
      b.curve(material,rows-1,u=>cut(a+d-(arm?.067:.144)*Math.sin(PI*u),mix(.065,.925,u),.00104),
        d<0?.00087:.00053,4,d<0?(arm?inner:0x233145):(arm?stitch:jeansThread));
  }
  if(arm){
    for(let k of [.121,.923,.945,.972])
      b.curve(material,columns,u=>cut(TAU*u,k,.0009),k===.945?.00112:.00084,4,k===.945?stitch:inner);
  }else{
    for(let k of [.949,.957,.99])b.curve(material,columns,u=>cut(TAU*u,k,.001),.00092,4,k===.949?jeansThread:0x293345);
    if(!driving){
      // A folded-in patch pocket follows the thigh during the swing.
      const rear=(u,v,k=.00172)=>{
        const a=PI*.5+(u-.5)*(1.287-.118*v)-.071*side;
        const t=.1+.139*v-.021*v*Math.abs(2*u-1)+.012*side*(u-.5);
        return cut(a,t,k);
      };
      b.panel(material,19,17,(u,v)=>rear(u,v),[0,1,0],0x41546a);
      for(const k of [.029,.968]){
        b.curve(material,19,u=>rear(u,k,.00224),.00068,4,0x263346);
        b.curve(material,19,u=>rear(k,u,.00224),.00061,4,0x494c45);
      }
      b.curve(material,17,u=>rear(u,.073,.0023),.00074,4,jeansThread);
      b.curve(material,17,u=>rear(u,.591+.108*Math.sin(PI*u),.00218),.00071,4,0x675f51);
    }
    const start=side>0?-1.51:PI+.387;
    b.curve(material,16,u=>cut(start+u*1.123,.062+.092*(side>0?u:1-u),.0016),.00194,5,0x24303f);
    b.curve(material,16,u=>cut(start+u*1.123,.077+.092*(side>0?u:1-u),.0018),.00076,4,jeansThread);
  }
  const temp=group(null);
  const geo=b.finish(temp)[0].geometry,p=geo.attributes.position;
  const skinIndices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
  for(let i=0;i<p.count;i++){
    const v=p.getZ(i)/length,t=smooth(.003,.149,Math.abs(v-joint));
    skinIndices[4*i]=v<joint?0:2;skinIndices[4*i+1]=1;
    weights[4*i]=t;weights[4*i+1]=1-t;
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,material);
  mesh.name=(side<0?'Left ':'Right ')+(arm?'sleeve':'jeans');
  const bones=Array.from({length:3},(_,i)=>{
    const bone=new T.Bone();bone.name=mesh.name+' '+['upper','hinge','lower'][i];
    bone.matrixAutoUpdate=false;mesh.add(bone);return bone;
  });
  mesh.bind(new T.Skeleton(bones),new T.Matrix4());
  // Both the seated and standing avatar travel tens of kilometres from
  // the scene origin. World-space float32 bone textures quantize cuff and
  // seam vertices before the inverse bind transform cancels translation.
  // Poses are already expressed in mesh space; keep the bone matrices
  // local for both rigs so the renderer's model-view matrix applies the
  // vehicle/avatar transform once, at full CPU precision.
  mesh.bindMode=T.DetachedBindMode;
  for(const bone of bones)bone.matrixWorldAutoUpdate=false;
  mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=!driving;
  parent.add(mesh);
  const pivot=joint*length;
  const forearm=arm&&driving?{x:new V(),z:new V(),ready:false,limited:false}:null;
  function pose(a,c,e,dt=0){
    U.subVectors(c,a);const u=U.length();U.normalize();
    W.subVectors(e,c);const w=W.length();W.normalize();
    B.copy(U).add(W).normalize();
    if(B.lengthSq()<.5)B.copy(U);
    align(bones[0],a,U,u/pivot,0);
    align(bones[1],c,B,Math.min(1,(u+w)/length),pivot,1+.046*(1-U.dot(W)));
    align(bones[2],c,W,w/(length-pivot),pivot,1,forearm,dt);
    for(const bone of bones)bone.matrixWorld.copy(bone.matrix);
  }
  return {mesh,pose};
}

// Analytic two-link IK with a pole vector. The driver additionally has
// workspace limits around the bolster, knee, door pull and centre console.
export function solveJoint(start,end,pole,l1,l2,result){
  axis.subVectors(end,start);
  const actual=Math.max(axis.length(),.001),d=Math.min(actual,l1+l2-.001);
  axis.multiplyScalar(1/actual);
  const centre=clamp((l1*l1-l2*l2+d*d)/(2*d),0,l1);
  const r=Math.sqrt(Math.max(0,l1*l1-centre*centre));
  norm.copy(pole).addScaledVector(axis,-pole.dot(axis));
  if(norm.lengthSq()<1e-5)norm.set(axis.y,-axis.x,0);
  norm.normalize();
  return result.copy(start).addScaledVector(axis,centre*actual/d).addScaledVector(norm,r);
}

export function shoes(parent,m,side,driving=true){
  const g=group(parent,side===1?'Right boot':'Left boot'),b=new Batch();
  // Ankle origin, sole 73 mm below it. A flat toe box and rolled heel.
  const shape=[[-.079,.001,.012],[-.078,.011,.036],[-.067,.038,.071],[-.042,.045,.089],[-.018,.047,.095],
   [.012,.046,.09],[.042,.048,.045],[.07,.05,.016],[.111,.055,-.002],
   [.151,.051,-.011],[.178,.038,-.022],[.19,.006,-.028],[.191,.0001,-.032]];
  const at=(u,t,extra=0)=>{
    const [z,w,h]=loft(shape,t),a=u*TAU;
    const arch=.008*smooth(.104,.19,t);
    const width=w+extra;
    const rise=clamp(.5+.5*sq(Math.sin(a),.634));
    const x=width*sq(Math.cos(a),.717)+side*(.003*Math.cos(29*t)-.003);
    return [x,mix(-.054,h,rise)+arch,-z,.831+.152*rise,u*3,t*8];
  };
  b.panel(m.weave,32,34,(u,v)=>at(u,mix(-.079,.191,v)),true,0x212327);
  for(let toe of [true,false]){
    const z=toe?.19:-.078;
    b.panel(m.rubber,10,5,(u,v)=>{
      const x=(u-.5)*(toe?.016:.024);
      return [x,-.073+.038*v+(toe?.008:0),-z+(toe?-1:1)*.0012*Math.sin(PI*u)];
    },[0,0,toe?-1:1],0x383738);
    b.box(m.rubber,[0,toe?-.048:-.056,-z],[toe?.017:.024,.014,.002],.0009,null,0xd3cabc);
  }
  for(let i=0;i<4;i++){
    const [y,h,tint,extra]=[[-.073,.007,0x272623,.0013],[-.066,.014,0xd3cabc,.0025],
     [-.052,.005,0xbfb8ab,.0031],[-.047,.004,0x3e4148,.0018]][i];
    for(let dir of [-1,1])b.panel(m.rubber,26,2,(u,v)=>{
      const t=mix(-.078,.19,u);
      const q=at(dir===1?0:.5,t,extra-.0016*Math.abs(v-.5));
      q[1]=y+h*v+.008*smooth(.104,.19,t);return q;
    },[dir,0,0],tint);
  }
  b.panel(m.rubber,12,24,(u,v)=>{
    const z=mix(-.078,.19,v),p=at(0,z),q=at(.5,z);
    return [mix(q[0],p[0],u),-.073+.008*smooth(.104,.19,z),-z];
  },[0,-1,0],0x272623);
  for(let i=0;i<6;i++)for(let d of [-1,1]){
    const z=.012+i*.0146;
    b.curve(m.rubber,9,u=>{
      const t=z+.011*(d===1?u:1-u);
      const pp=at(.163+u*.174,t);pp[1]+=.0028+(d===1?.001:0);return pp;
    },.00187,5,0x56514e);
  }
  for(let t of [.093,.101])b.curve(m.weave,22,u=>at(.037+.421*u,t,.0012),.00085,4,0x787272);
  if(!driving){
    // Heel counter, piping around the quarters and opaque knitted sock
    // under the moving trouser cuff.
    b.cylinder(m.weave,[0,.071,-.001],'y',.030,.072,21,0x22252c);
    // Carry the vulcanised rubber strip around the very end of each toe.
    const tipX=side*(.003*Math.cos(29*.19)-.003);
    for(const [y,h,colour] of [[-.065,.007,0x232225],[-.058,.0147,0xd3cabc],[-.0433,.0045,0xbfb8ab]]){
      b.panel(m.rubber,14,2,(u,v)=>{
        const x=u-.5;
        return [tipX+x*.026,y+h*v,-.1924+.0144*x*x];
      },[0,0,-1],colour);
    }
    b.panel(m.rubber,24,7,(u,v)=>{
      const a=PI*(u-.5);
      const x=.044*Math.sin(a),z=.045+.0343*Math.cos(a);
      return [x,-.043+v*(.068+.024*Math.sin(a)**2),z,.63+.24*v,u*2,v];
    },[0,0,1],0x222328);
    b.curve(m.weave,29,u=>{
      const a=PI*(u-.5);
      return [.0442*Math.sin(a),.024+.024*Math.sin(a)**2,.045+.0347*Math.cos(a)];
    },.00128,5,0x48474b);
    b.panel(m.rubber,11,8,(u,v)=>{
      const a=(u-.5)*.732;
      return [.047*Math.sin(a),-.036+v*.038,.042+.0385*Math.cos(a)];
    },[0,0,1],0x303238);
    b.box(m.rubber,[0,-.061,.0791],[.031,.014,.002],.0009,null,0xcec7bc);
    b.box(m.rubber,[0,-.049,.0797],[.022,.003,.0015],.0005,null,0x39383a);
  }
  b.finish(g,'Shoes',!driving,true);
  return g;
}

export function makeWaist(parent,m,driving){
  const g=group(parent,'Denim waistband'),b=new Batch();
  b.panel(m.weave,48,22,(u,v)=>{
    const a=TAU*u,t=(v-.5)*PI;
    const r=sq(Math.cos(t),.67);
    return [.173*sq(Math.sin(a),.82)*r,.096*sq(Math.sin(t),.82),
      -.115*sq(Math.cos(a),.91)*r-(driving?.023:0),.742+.139*v,u*8,v*2];
  },true,denim);
  b.finish(g,'Denim',!driving,true);return g;
}

export function sash(parent,m){
  const b=new Batch(),g=group(parent,'Seat belt');
  // Cubic control points run from the B pillar over the shoulder and
  // over the coat, before turning into the receiver alongside the seat.
  const path=[
    [-.285,.493,.182],[-.206,.499,.102],[-.157,.487,.035],
    [-.144,.448,-.007],[-.133,.409,-.035],[-.112,.377,-.068],
    [-.073,.321,-.083],[.011,.209,-.109],[.085,.106,-.116],
    [.132,.036,-.114],[.158,-.005,-.087],[.189,-.058,-.023]
  ];
  const curve=new T.CatmullRomCurve3(path.map(q=>new V(...q)));
  const at=(u,v)=>{
    const p=curve.getPoint(u),t=curve.getTangent(u);
    const d=new V(-t.y,t.x,0).normalize();
    d.lerp(new V(1,0,0),smooth(.39,0,u)).normalize();
    return [...p.addScaledVector(d,(v-.5)*.045).toArray(),.79+Math.sin(v*PI)*.18,u*7,v];
  };
  b.panel(m.weave,48,8,at,[0,0,-1],0x1d1e22);
  b.panel(m.weave,48,8,at,[0,0,1],0x181b1e);
  for(let k of [.021,.089,.908,.975])b.curve(m.weave,46,u=>at(u,k),.00068,4,0x36393b);
  b.finish(g,'Safety belt',false,true);return g;
}
