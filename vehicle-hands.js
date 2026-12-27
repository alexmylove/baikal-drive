// Optional gloved driver, all dimensions in the tilted steering-column frame.
// The right glove is authored around the rim centre and mirrored on the left.
import * as T from 'three';
import { Batch,group,TAU,PI,smooth,linear,mix,mat,pebble } from './vehicle-mesh.js';

const wrist=[.024,-.05,.08];
function glove(m){
  const g=group(null,'Driving glove'),b=new Batch();
  // Cross sections follow the palm from the knuckles to the wrist.
  const shapes=[
    [-.024,.028,.004,.003,.021],[-.016,.031,.003,.011,.036],[-.006,.036,.002,.016,.045],
    [.006,.038,.001,.02,.048],[.018,.034,-.001,.025,.048],[.029,.028,-.005,.031,.049],
    [.039,.024,-.009,.033,.049],[.049,.021,-.016,.036,.046],[.057,.021,-.026,.036,.043],
    [.066,.023,-.037,.034,.039],[.079,.024,-.047,.031,.036],[.091,.026,-.054,.031,.034]
  ];
  const palm=(a,i,k=0)=>{
    const [z,x,y,w,h]=shapes[i];
    const c=Math.cos(a),s=Math.sin(a);
    return [x+(w+k)*Math.sign(c)*Math.abs(c)**.82,y+(h+k)*Math.sign(s)*Math.abs(s)**.89,z];
  };
  b.panel(m.soft,20,shapes.length-1,(u,v)=>[...palm(TAU*u,Math.round(v*(shapes.length-1))),.64+.35*v],false);
  b.panel(m.pad,12,6,(u,v)=>[...palm(mix(-1.15,1.08,u),Math.round(3+v*6),.0014),.84+.16*v],false);
  for(const a of [-1.17,1.1]){
    b.tube(m.seam,shapes.slice(3,10).map((_,i)=>palm(a,i+3,.0018)),.00068,4);
  }
  // Four fingers curl around the rear of the 41 mm steering rim.
  function finger(nodes,rad,material=m.soft){
    const curve=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p)));
    const path=curve.getPoints(15).map(v=>v.toArray());
    b.tube(material,path,s=>rad*linear([0,.71,.18,1.16,.45,1,.69,.932,.87,.91,.94,.675,1,.032],s),10);
  }
  for(let i=0;i<4;i++){
    const y=.033-.0213*i,r=[.0115,.0116,.011,.0097][i],d=.0032*Math.abs(i-1.6);
    finger([
      [.034,y,.026],[.039-d,y+.002,.005],[.03-d,y,-.019],[.01-d,y-.002,-.033],
      [-.011-d,y-.003,-.03],[-.024,y-.003,-.016],[-.027,y-.004,-.003]
    ],r);
    const a=1.03-i*.652;
    for(let j=0;j<3;j++){
      const pts=[palm(a-.063,5+j,.0013),palm(a,5+j,.0012),palm(a+.063,5+j,.0015)];
      b.tube(m.line,pts,.00084,4);
    }
  }
  const thumb=[
    [.027,-.044,.071],[.012,-.027,.058],[.002,-.005,.047],
    [-.006,.016,.036],[-.015,.036,.026],[-.021,.051,.016],[-.022,.059,.009]
  ];
  finger(thumb,.0156);
  b.tube(m.seam,[[-.002,-.034,.063],[-.007,-.009,.055],[-.017,.009,.043],[-.022,.029,.035],[-.029,.046,.023]],.00074,4);
  for(let j=0;j<2;j++){
    const i=8+j;
    b.curve(m.rubber,22,u=>palm(u*TAU,i,.0008),.0012,5);
  }
  b.finish(g,'Nappa',false,false);
  return g;
}

function sleeve(m){
  const g=group(null,'Sleeve'),b=new Batch();
  const profile=[
    [-.016,.029],[-.009,.04],[.002,.043],[.008,.043],[.009,.041],[.018,.042],
    [.021,.046],[.027,.051],[.033,.051],[.04,.046],[.049,.047],[.067,.056],
    [.077,.054],[.087,.052],[.096,.056],[.108,.059],[.133,.06],[.173,.063],
    [.191,.061],[.202,.066],[.218,.068],[.243,.066],[.278,.071],[.341,.07]
  ];
  const p=(a,i,t=0)=>{
    const [z,r]=profile[i];
    const d=smooth(.018,.056,z),h=r+t+.0019*Math.sin(a*7-z*12)*d;
    return [Math.cos(a)*h,Math.sin(a)*h*.943,z+.0038*Math.cos(a*3+z*13)*d,.586+.42*d,.5*a/PI,z*3];
  };
  b.panel(m.cloth,28,profile.length-1,(u,v)=>p(TAU*u,Math.round(v*(profile.length-1))),false);
  for(let i of [1,5,7])b.curve(i===7?m.seam:m.rubber,28,u=>p(u*TAU,i,.001),.0014,5);
  b.tube(m.line,profile.slice(7).map((_,i)=>p(2.07,i+7,.001)),.001,4);
  b.finish(g,'Jacket',false,false);
  return g;
}

const axis=new T.Vector3(0,0,1),towardElbow=new T.Vector3();
// A push-pull hand follows the rim until it runs out of reach, then slides
// back while its counterpart holds the wheel. Phases do not overlap at peak lift.
function grip(turn,side,carrier,hand,arm){
  const phase=side*.302,period=2.06,stop=.72;
  const local=T.MathUtils.euclideanModulo(turn+phase+stop,period)-stop;
  const f=smooth(stop,period-stop,local),lift=Math.sin(PI*f);
  const a=side*(side>0?.27:.324)+local-phase-f*period;
  const r=.171+.017*lift;
  carrier.rotation.z=a;
  hand.position.set(side*r,0,.012*lift);
  const q=arm.position.set(side*(r+wrist[0]),wrist[1],wrist[2]+hand.position.z);
  q.applyQuaternion(carrier.quaternion);
  towardElbow.set(side*.297,-.241,.346).sub(q);
  arm.quaternion.setFromUnitVectors(axis,towardElbow.normalize());
}
export function driverHands(column,m){
  const root=group(column,'Driver');
  const gloves={
    soft:mat(0x28272a,.593,.02,{map:pebble(.63,147),bumpMap:pebble(1),bumpScale:.0019}),
    cloth:mat(0x252b37,.792,.01,{map:pebble(1.34,144),bumpMap:pebble(1.57),bumpScale:.0032}),
    pad:mat(0x323234,.618,.022,{map:pebble(.72,163)}),
    seam:mat(0x545353,.763),
    rubber:m.rubber,line:m.dark
  };
  const palm=glove(gloves),jacket=sleeve(gloves);
  const hands=[-1,1].map(side=>{
    const carrier=group(root,side<0?'Left hand':'Right hand');
    const hand=palm.clone(),arm=jacket.clone();
    hand.scale.x=side;carrier.add(hand);root.add(arm);
    return {side,carrier,hand,arm};
  });
  // Accessory animations borrow one glove or both while steering continues.
  // Leave the driver's own visibility setting untouched.
  root.userData.hold=(left=false,right=false)=>{
    for(const {side,carrier,arm} of hands)arm.visible=carrier.visible=!(side<0?left:right);
  };
  root.userData.recoil=(q,side)=>{
    root.position.set(side*q*.019,q*.011,-q*.024);
    root.rotation.z=side*q*.048;
  };
  function update(turn){for(const {side,carrier,hand,arm} of hands)grip(turn,side,carrier,hand,arm)}
  update(0);
  return {root,update};
}
