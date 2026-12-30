import * as THREE from 'three';
import {Builder, PI, TAU, sides, sheet, glass, snow} from './landmarks-masonry.js';

const count=18, radius=16.722, elevation=20.084;
const white=sheet(0xefeee8), steel=sheet(0xc2c9c8), iron=sheet(0x59636d);
const teal=glass(0x3b6075), blue=sheet(0x34659a), canopy=sheet(0xe4b238);
const graphite=sheet(0x26373e),gasket=sheet(0x18272e),roller=sheet(0x33302c);

// The street view (26 May 2025) places the clock above the entrance.
// S. Volkov, AG0A0031, July 2026: marker spans ~130 px across a ~435 px
// rim. Match that silhouette, keeping the dial and plain housings original.
// This is an original simple, static clock/metal-frame visual marker: no
// copied ornamental figures, artwork, puppet movement, or music.
function entranceClock(b){
  const brass=sheet(0xd2a443),rim=sheet(0xa9843d),silver=sheet(0xb8bec0),face=sheet(0xf1eddd),ink=sheet(0x38414a);
  // The Gorkogo approach is on local -Z. Keep this static marker outside
  // the gondola sweep and above the roof of the pedestrian entry.
  const H=10.16,Z=-5.15,ring=4.63;
  for(const h of [H-1.42,H+1.40]){
    const t=(h-.693)/(elevation-.693),x=8.116*(1-t),z=-4.242+1.763*t;
    for(const s of sides)b.rod([s*x,h,z],[s*x,h,Z+.16],.079,steel,4);
    b.rod([-x,h,Z+.16],[x,h,Z+.16],.08,steel,4);
    for(const s of sides){
      const u=s*Math.sqrt(ring*ring-(h-H)**2);
      b.rod([u,h,Z+.16],[u,h,Z+.045],.082,steel,4);
    }
  }
  b.at(0,H,Z,PI,()=>{
    const n=32,point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    // Simple original clock face and physical outer housing. Thin
    // framed windows hint at the twelve hour positions without recreating
    // any individual sculptural window or character from the real piece.
    for(let i=0;i<n;i++){
      const a=TAU*i/n,c=TAU*(i+1)/n;
      b.face([0,0,.06],point(1.038,a,.06),point(1.038,c,.06),null,face);
      b.face(point(1.038,a,.065),point(1.24,a,.11),point(1.24,c,.11),point(1.038,c,.065),brass);
      b.face(point(1.24,a,-.12),point(1.24,c,-.12),point(1.24,c,.11),point(1.24,a,.11),rim);
      b.face([0,0,-.12],point(1.24,c,-.12),point(1.24,a,-.12),null,rim);
      const A=point(ring,a,-.045),B=point(ring,c,-.045);
      b.rod(A,B,.048,silver,4);
    }
    for(let j=0;j<12;j++){
      const a=TAU*j/12,cos=Math.cos(a),sin=Math.sin(a),x=4.21*cos,y=4.21*sin;
      // Functional hour marks, simple sun-like radial fittings and
      // rectangular housings under the front mounting hoop.
      b.strip(.83*cos,.83*sin,.995*cos,.995*sin,.073,j%3===0?.049:.025,0,ink);
      b.strip(1.21*cos,1.21*sin,4.14*cos,4.14*sin,.01,.138,.04,brass);
      b.box(x,y-.67,-.11,1.23,1.34,.29,j%2===0?rim:silver);
      b.panel(x,y-.55,.181,1.01,1.1,.029,j%2===0?silver:brass);
      b.panel(x,y-.45,.212,.82,.9,.009,ink);
      b.panel(x,y-.40,.222,.73,.8,0,j%2===0?sheet(0x78694b):sheet(0x8c9393));
    }
    // Static display, 10:10. Not a recreation of the musical mechanism.
    b.strip(0,0,-.43,.30,.087,.067,.046,ink);
    b.strip(0,0,.76,.44,.087,.045,.046,ink);
    b.box(0,-.045,.144,.095,.095,.057,brass);
  });
}

// Shallow yellow arch above the central stairs (AG0A6289). Carry it
// from the existing side frames, outside the gondolas' +/-1.089 m sweep.
function stairCover(b,winter){
  const front=-5.38,back=-1.52;
  const edge=(i,z)=>{const u=i/4-1;return [2.04*u,4.14-.56*u*u,z]};
  for(let i=0;i<8;i++){
    const a=edge(i,front),c=edge(i+1,front),d=edge(i+1,back),e=edge(i,back);
    b.face(a,e,d,c,winter?snow:canopy);
    b.face(a,c,d,e,canopy,.88);
    b.rod(a,c,.052,white,4);
    b.rod(e,d,.045,steel,4);
  }
  for(const s of sides){
    const x=2.04*s;
    b.rod([x,3.58,front],[x,3.58,back],.055,white,4);
    for(const z of [-2.799,-1.459])b.rod([3.008*s,3.58,z],[x,3.58,z],.061,white,4);
    b.rod([3.008*s,1.78,-2.799],[x,3.58,front],.054,white,4);
  }
}

// S. Volkov, AG0A6289 (26 May 2025). The street-facing stair has two
// lanes under one arch. Keep the existing four treads and landing height.
function boardingLanes(b){
  for(const x of [-1.76,0,1.76]){
    for(const [z,y,h] of [[-4.206,.268,1.002],[-3.42,.535,.962],[-2.85,.627,.87]])
      b.box(x,y,z,.073,h,.073,white);
    b.rod([x,1.202,-4.44],[x,1.497,-3.42],.048,steel,6);
    b.rod([x,1.497,-3.42],[x,1.497,-2.85],.048,steel,6);
  }

  // Read left to right when looking from -Z. Simple block strokes in
  // the existing metal batch, with no font, image or extra material.
  const red=sheet(0xb6273e);
  const letters={
    В:[[0,0,0,6],[0,6,3,6],[3,6,3,0],[3,3,0,3],[3,0,0,0]],
    Х:[[0,0,3,6],[0,6,3,0]],
    О:[[0,0,0,6],[0,6,3,6],[3,6,3,0],[3,0,0,0]],
    Ы:[[0,0,0,6],[0,3,2,3],[2,3,2,0],[2,0,0,0],[3.6,0,3.6,6]],
    Д:[[-.4,0,-.4,1],[-.4,1,3.4,1],[3.4,1,3.4,0],[0,1,.8,6],[.8,6,2.8,6],[2.8,6,2.8,1]]
  };
  b.at(0,3.58,-5.38,PI,()=>{
    b.box(0,-.028,0,4.08,.056,.055,white);
    b.box(0,0,0,.041,.56,.042,white);
    for(const [x,label] of [[-.88,'ВХОД'],[.88,'ВЫХОД']]){
      b.box(x,-.143,.046,.717,.286,.043,white);
      b.panel(x,-.123,.072,.677,.246,0,red);
      for(let i=0;i<label.length;i++){
        const u=x+(i-(label.length-1)/2)*.122-.036;
        for(const [a,c,d,e] of letters[label[i]])
          b.strip(u+a*.024,(c-3)*.022,u+d*.024,(e-3)*.022,.078,.018,0,white);
      }
    }
  });
}

function base(winter){
  const b=new Builder(winter);
  const cover=winter?snow:white;
  b.box(0,-.335,0,20.704,.511,11.721,0x948e87);
  b.box(0,.162,0,12.869,.38,6.163,0xa99d8b);
  b.box(0,.523,0,13.153,.117,6.336,cover);
  for(const s of sides)for(const d of sides){
    const x=s*8.116,z=d*4.242,top=[0,elevation,d*2.479];
    b.box(x,.01,z,2.411,.629,1.897,0xa9a7a7);
    b.box(x,.622,z,1.811,.097,1.376,iron);
    b.rod([x,.693,z],top,.387,white,10);
    b.rod([x-s*.998,.657,z-d*.182],top,.143,steel,6);
    b.rod([x,.945,z],[x*.692,6.394,z*.673],.133,white,6);
    for(let i=1;i<=5;i++){
      const t=i/6,r=1-t;
      const p=[x*r,.667*r+elevation*t,z*r+top[2]*t];
      const q=[p[0]-.066*s,p[1]+.151,p[2]-.015*d];
      b.rod(p,q,.426,steel,10);
    }
    b.rod([x,.75,z],[x,.75,0],.106,iron,6);
  }
  for(const d of sides){
    // End the street-side rail at the stair posts, clear of both lanes.
    if(d<0){
      for(const s of sides)b.rod([s*8.291,.874,-4.206],[s*1.76,.874,-4.206],.11,white,6);
    }else b.rod([-8.291,.874,4.206],[8.291,.874,4.206],.11,white,6);
    // Platform, axle housing and the fixed drive assembly visible from the
    // approach along Gorkogo. The lower rails stay clear of all the cabins.
    for(let i=0;i<5;i++){
      const y=5.696+i*.734,w=8.059*(1-y/elevation);
      b.rod([-w,y,d*(4.282-y*.092)],[w,y,d*(4.282-y*.092)],i%2?.084:.112,steel,5);
    }
    b.box(0,19.06,d*2.675,3.682,.176,1.664,white);
    for(const s of sides){
      b.box(s*1.713,19.187,d*3.294,.091,1.929,.094,steel);
      b.box(s*1.347,19.231,d*2.938,.412,.764,.383,iron);
      b.rod([s*6.864,3.587,d*3.882],[s*7.179,4.094,d*1.765],.147,white,5);
      // Narrow access ladder on the outer face of each A-frame.
      if(s===1)continue;
      const edge=(t,q)=>[s*(8.129-7.471*t)+q,1.027+t*17.914,d*(4.746-1.719*t)];
      for(const q of sides)b.rod(edge(0,.27*q),edge(1,.27*q),.037,steel,4);
      for(let j=0;j<47;j++)b.rod(edge(j/47,-.27),edge(j/47,.27),.029,steel,4);
    }
    for(const y of [20.216,21.113])b.box(0,y,d*3.294,3.477,.059,.067,white);
    b.rod([0,elevation,2.207*d],[0,elevation,2.976*d],.951,white,18);
    const f=d*2.982;
    b.at(0,elevation,f,d<0?PI:0,()=>{
      b.arch(0,-.003,.005,0,.958,.041,white,17);
      for(let j=0;j<20;j++){
        const a=TAU*j/20,c=a+TAU/20,r=.956;
        b.face([0,0,.013],[r*Math.cos(a),r*Math.sin(a),.013],[r*Math.cos(c),r*Math.sin(c),.013],null,white);
      }
      b.rod([0,0,.024],[0,0,.066],.497,steel,16);
      for(let j=0;j<10;j++){
        const a=TAU*j/10,x=.761*Math.cos(a),y=.761*Math.sin(a);
        b.rod([x,y,.013],[x,y,.097],.057,iron,6);
      }
    });
  }
  // Loading platform, steel railings, ticket booth and side awnings.
  for(const s of sides){
    const x=s*4.551;
    for(const d of sides){
      b.box(x,.631,d*2.914,3.257,.071,.061,iron);
      b.box(x,1.568,d*2.914,3.257,.066,.059,iron);
      for(let j=0;j<16;j++)b.box(x+(j-7.5)*.212,.655,d*2.914,.033,.95,.033,iron);
    }
    // Keep the entire sweep of the cabins clear down the centre.
    for(const d of sides)for(const j of sides){
      for(const h of [1.459,2.799])b.box(x+1.543*d,.625,j*h,.077,3.677,.077,white);
      if(d<0)continue;
      b.box(x,4.157,j*2.216,3.507,.161,1.704,winter?snow:canopy);
      b.box(x,3.807,j*3.038,3.556,.369,.09,canopy);
    }
    for(let j=0;j<4;j++)b.box(0,.167+j*.089,s*(4.282-.266*j),3.527,.112,.617,0xcac1b2);
  }
  b.box(-4.537,.193,4.486,2.412,2.419,2.263,white);
  b.box(-4.537,2.532,4.486,2.621,.214,2.473,winter?snow:blue);
  b.panel(-4.547,1.124,5.646,1.817,.926,.055,teal);
  b.panel(-4.551,1.083,5.676,1.936,.117,.211,blue);
  b.panel(-4.547,1.104,5.723,.054,.954,.046,white);
  stairCover(b,winter);
  boardingLanes(b);
  entranceClock(b);
  return b.finish('Колесо обозрения «Око Байкала»');
}

function rim(){
  const b=new Builder();
  // Built at normal elevation for consistent shading, moved to a local
  // axle-centred pivot before rotation. Each spoke has a matching aft truss.
  const point=(k,r,z)=>[Math.cos(TAU*k/count)*r,Math.sin(TAU*k/count)*r+elevation,z];
  b.rod([0,elevation,-2.641],[0,elevation,2.641],.617,steel,20);
  for(const s of sides){
    for(let j=0;j<count;j++){
      const z=1.469*s;
      const A=point(j,radius,z),B=point(j+1,radius,z),C=point(j+.5,radius-1.785,1.413*s);
      b.rod(A,B,.112,white,8);
      b.rod(A,C,.074,steel,6);
      b.rod(C,B,.074,white,6);
      b.rod(C,point(j+1.5,radius-1.785,1.413*s),.073,white,6);
      const H=point(j,1.377,1.979*s);
      // Two visible intermediate chords on the spokes, ~0.29R and
      // ~0.56R in the axial July view. Share the existing rotor batch.
      const inner=radius*.29,outer=radius*.56;
      b.rod(point(j,inner,1.735*s),point(j+1,inner,1.735*s),.052,white,4);
      b.rod(H,A,.104,white,6);
      b.rod(point(j,outer,1.735*s),C,.045,white,5);
      b.rod(point(j,outer,1.735*s),point(j+1,outer,1.735*s),.066,steel,5);
      b.rod(H,point(j+1,1.377,1.979*s),.114,white,6);
      b.rod(H,[0,elevation,s*1.973],.115,steel,6);
      b.rod(A,point(j,radius,1.628*s),.241,white,8);
      b.rod(C,point(j+.5,radius-1.785,0),.052,steel,5);
      if(s>0)b.rod(A,point(j,radius,-1.498),.111,iron,6);
    }
  }
  const rotor=b.finish('Барабан и спицы');
  for(const mesh of rotor.children)mesh.geometry.translate(0,-elevation,0);
  rotor.position.y=elevation;
  return rotor;
}

// All gondolas share the same geometry buffers and remain upright as the
// wheel turns. No per-frame allocations and no per-seat material instances.
function gondolas(root,winter){
  const b=new Builder(winter);
  b.turn(0,2,0,white,[[0,0],[0,.828],[.123,1.038],[.307,1.096],[.511,1.104]],10,false,.923);
  b.turn(0,2.504,0,teal,[[0,1.103],[.277,1.114],[1.07,1.11],[1.461,1.044]],10,false,.923);
  b.turn(0,2.461,0,graphite,[[0,1.107],[.105,1.12]],10,false,.923);
  b.turn(0,3.721,0,graphite,[[0,1.113],[.089,1.117],[.178,1.078]],10,false,.923);
  b.turn(0,3.932,0,white,[[0,1.06],[.212,1.043],[.287,1.012]],10,false,.923);
  b.turn(0,4.191,0,winter?snow:white,[[0,1.012],[.165,.758],[.221,.362],[.239,0]],10,false,.923);
  for(let i=0;i<10;i++){
    const a=TAU*(i+.5)/10;
    b.rod([1.107*Math.sin(a),2.477,1.023*Math.cos(a)],[1.069*Math.sin(a),3.952,.992*Math.cos(a)],.051,graphite,4);
  }
  for(const s of sides){
    b.rod([0,2.473,s*.984],[0,3.876,s*.971],.044,gasket,4);
    b.box(.099,3.136,s*.987,.042,.32,.052,steel);
    b.box(-.099,3.136,s*.987,.042,.32,.052,steel);
    b.box(0,4.391,s*.321,.721,.147,.283,graphite);
    b.rod([s*.418,4.553,.021],[s*.418,4.553,.498],.116,roller,6);
    b.rod([s*.551,4.306,0],[0,4.671,0],.073,steel,5);
    b.box(0,4.484,s*.552,.176,.198,.14,white);
    b.rod([0,4.622,s*.594],[0,4.231,s*.829],.051,steel,5);
  }
  const prototype=b.finish('Кабина');
  const batch=prototype.children.map(mesh=>{
    mesh.geometry.translate(0,-4.654,0);
    const cars=new THREE.InstancedMesh(mesh.geometry,mesh.material,count);
    cars.name=mesh.name;
    cars.castShadow=mesh.castShadow;cars.receiveShadow=true;
    cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    cars.geometry.addEventListener('dispose',()=>cars.dispose());
    // Swept volume for every angle of rotation.
    cars.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,elevation-1.371,0),radius+2.012);
    cars.boundingBox=new THREE.Box3(
      new THREE.Vector3(-radius-1.144,elevation-radius-2.665,-1.089),
      new THREE.Vector3(radius+1.144,elevation+radius+.149,1.089));
    root.add(cars);
    return cars;
  });
  return batch;
}

export function makeFerris(winter){
  const root=base(winter),rotor=rim();
  root.add(rotor);
  const cars=gondolas(root,winter);
  const mat=new THREE.Matrix4();
  root.userData.tick=(seconds=0)=>{
    const angle=(seconds%360)*TAU/360;
    rotor.rotation.z=angle;
    for(let j=0;j<count;j++){
      const theta=angle+j*TAU/count;
      mat.makeTranslation(radius*Math.cos(theta),elevation+radius*Math.sin(theta),0);
      for(const mesh of cars)mesh.setMatrixAt(j,mat);
    }
    for(const mesh of cars)mesh.instanceMatrix.needsUpdate=true;
  };
  root.userData.tick(0);
  return root;
}
