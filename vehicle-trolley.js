import * as T from 'three';
import {Batch,PI,mat,canvasMap,group,mix,smooth} from './vehicle-mesh.js';
import {finishTrim,hardware,glazing,occupant,wheelGeometry,projector} from './vehicle-coachwork.js';
import {linePoint} from './trolley-wire.js';

const sides=[-1,1],w=1.25,L=5.95,R=.493,ax=3.0125;
const rubber=0x171b1f,rim=0xb3b6b2,body=0xe6e7dc,ivory=0xd4d7d4,yellow=0xc89533;
function paintSigns(no,dir){
 const dark='#13191c',paper='#ebe8d8',dest=dir>0?'мкр. ПЕРВОМАЙСКИЙ':'СКВЕР КИРОВА';
 const sheet=canvasMap(1024,512,(c,W,H)=>{
  c.fillStyle=dark;c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';
  const label=(x,y,t,size,width,color)=>{c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(t,x,y,width)};
  c.fillStyle=paper;c.fillRect(4,4,150,143);label(80,85,'7',157,135,dark);
  label(585,67,dest,89,822,paper);label(580,126,'ХУДОЖЕСТВЕННЫЙ МУЗЕЙ    •    ТРУД    •    БАЙКАЛЬСКАЯ',29,804,'#dcc884');
  c.fillStyle=paper;c.fillRect(0,159,1024,185);
  label(211,262,no,191,397,'#1e2c36');label(725,245,'7',169,211,dark);
  c.fillStyle='#be361a';c.beginPath();c.moveTo(420,331);c.lineTo(516,170);c.lineTo(612,331);c.closePath();c.fill();
  c.fillStyle='#fff9d8';c.beginPath();c.moveTo(446,316);c.lineTo(516,198);c.lineTo(586,316);c.closePath();c.fill();
  label(519,272,'!',87,55,dark);
  c.fillStyle='#eed479';c.fillRect(4,358,1016,148);
  for(const [x,t] of [[225,'ИРКУТСК'],[740,'ГОРТРАНС']])label(x,434,t,110,464,dark);
  c.fillStyle='#1f4059';c.fillRect(863,161,158,179);
  label(941,232,'Т',122,98,'#fafdf7');label(942,313,'ТРОЛЛЕЙБУС',25,150,'#fafdf7');
 });
 return mat(0xffffff,.64,.04,{map:sheet})
}
function board(b,signs,uv,centre,ww,hh,axis){
 const [x,y,z]=centre,[x0,y0,x1,y1]=uv,[nx,,nz]=axis;
 b.panel(signs,1,1,(u,v)=>[x+nz*ww*(u-.5),y+hh*(v-.5),z-nx*ww*(u-.5),1,mix(x0,x1,u)/1024,1-mix(y1,y0,v)/512],axis)
}
function finish(b,parent,trim,tag){
 for(const o of b.finish(parent,tag)){
  o.castShadow=!o.material.transparent;
  if(o.material===trim)finishTrim(o.geometry)
 }
}
function opening(parent,trim,glass,c,width,col){
 const hinges=[],depth=width*.5;
 for(const side of sides){
  const root=group(parent,'Door leaf');
  root.position.set(1.235,0,c+side*depth);
  const a=new Batch(),mid=-side*depth*.5;
  for(const [h,y] of [[.174,.428],[.106,2.489],[.12,1.444]]){
   a.box(trim,[0,y,mid],[.055,h,depth-.011],.008,null,y>1.8?body:col,1);
  }
  for(const k of sides){
   a.box(trim,[0,1.437,mid+k*(depth/2-.035)],[.056,2.13,.061],.006,null,body);
   a.box(trim,[.018,1.437,mid+k*(depth/2-.014)],[.033,2.124,.024],0,null,rubber);
  }
  for(const [y,h] of [[1.986,.917],[.967,.821]]){
   const b=depth*.5-.064;
   a.panel(glass,1,1,(u,v)=>[.003,y+h*(v-.5),mid+(u*2-1)*b],[1,0,0]);
   const path=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,t])=>[.019,y+t*h*.5,mid+x*b]);
   a.tube(trim,path,.015,5,0x15191b)
  }
  a.tube(trim,[[-.024,1.53,mid],[-.117,1.594,mid],[-.117,2.116,mid],[-.023,2.16,mid]],.017,6,yellow);
  finish(a,root,trim,'Folding panels');hinges.push([root,side])
 }
 return hinges
}
function roof(b,trim){
 for(const s of sides){
  for(let i=0;i<5;i++){
   const x=s*(.332+i*.114);
   b.box(trim,[x,3.126,.336],[.051,.032,10.05],0,null,0x939fa1)
  }
  b.tube(trim,[[s*.357,3.224,1.09],[s*.76,3.219,2.62],[s*.804,3.19,3.96],[s*.946,3.16,5.3]],.026,7,rubber);
  b.box(trim,[s*.827,3.226,4.981],[.083,.243,.071],.008,null,0x414949,1);
  b.tube(trim,[[s*.83,3.34,4.981],[s*.746,3.468,4.981],[s*.284,3.468,4.981]],.021,6,0x323834)
 }
 for(const z of [-4.02,-2.61,3.74]){
  b.box(trim,[0,3.155,z],[1.317,.138,.83],.04,null,0x838989,2);
  b.box(trim,[0,3.24,z],[1.267,.046,.78],.02,[.036,0,0],ivory,1);
  for(let k=0;k<8;k++)b.box(trim,[0,3.264+(k-4)*.002,z+.073*(k-3.5)],[1.07,.014,.032],0,null,0x485153);
 }
 b.box(trim,[0,3.193,.759],[1.638,.12,2.497],.04,null,0x555e61);
 for(const side of sides){
  const x=side*.311;
  for(let i=0;i<3;i++){
   b.cylinder(trim,[x,3.273+i*.037,1.045],'y',.175-i*.023,.028,12,0x343b3c)
  }
  for(const bridge of sides){
   const dx=x+bridge*.092;
   b.tube(trim,[[dx,3.336,1.239],[dx,3.299,.17]],.028,6,rim);
   for(let j=0;j<16;j++)b.cylinder(trim,[dx,3.3,.267+j*.041],'z',.047,.031,7,0x232928)
  }
  for(let j=0;j<7;j++)b.box(trim,[side*.691,3.296,-.342+j*.19],[.123,.07,.07],.017,null,rubber,1)
 }
}
function collector(root,side,variant){
 const pole=group(root,'Штанга'),wire=group(root,'Трос штангоуловителя');
 const foot=new T.Vector3(side*.31,3.35,1.106),reel=new T.Vector3(side*.608,1.689,5.999);
 const shape=new Batch(),m=mat(0xffffff,.417,.33);
 const len=6.17;
 shape.cylinder(m,[0,.5,0],'y',.026,1,10,variant?0x4c6163:0x273333);
 for(const [y,h,r,col] of [[.094,.181,.045,0x303936],[.19,.11,.029,0xd7ac39],[.814,.012,.035,0xacc4af],[.907,.01,.031,0xabb9b4],[.973,.058,.039,0x292f30]])shape.cylinder(m,[0,y,0],'y',r,h,8,col);
 shape.finish(pole,'Current collector');
 const head=new T.Mesh(new T.BoxGeometry(.061,.074,.376),new T.MeshStandardMaterial({color:0x322d29,roughness:.674}));
 head.name='Sliding shoe';root.add(head);
 const tether=new T.Mesh(new T.CylinderGeometry(.008,.008,1,5),new T.MeshStandardMaterial({color:0x373a38}));wire.add(tether);
 const v=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3(),h=new T.Vector3(),a=new T.Vector3(),up=new T.Vector3(0,1,0);
 const set=(obj,from,to)=>{
  v.subVectors(to,from);obj.scale.y=v.length();obj.quaternion.setFromUnitVectors(up,v.normalize());
  obj.position.lerpVectors(from,to,.5)
 };
 function update(r,car,inverse){
  if(car){
   const dir=car.dir,s=car.wireS??car.s;
   // Solve |contact(s) - pivot| = pole length, even while the vehicle
   // is on a different tangent than the shoe (turning onto Baikalskaya).
   let low=.39,high=14.75;
   for(let i=0;i<11;i++){
    const back=(low+high)*.5;
    linePoint(r,s-dir*back,dir,side,p).applyMatrix4(inverse);
    p.y-=.036;
    if(p.distanceToSquared(foot)>len*len)high=back;else low=back
   }
   linePoint(r,s-dir*(low-.25),dir,side,a).applyMatrix4(inverse);
   linePoint(r,s-dir*(low+.25),dir,side,q).applyMatrix4(inverse);
   head.quaternion.setFromUnitVectors(h.set(0,0,1),q.sub(a).normalize())
  }else p.set(side*.3,5.836,6.753);
  head.position.copy(p);
  q.subVectors(p,foot);pole.position.copy(foot);pole.scale.y=q.length();
  pole.quaternion.setFromUnitVectors(up,q.normalize());
  h.lerpVectors(foot,p,.96);set(wire,reel,h)
 }
 update();return update
}

export function createTrolley(id,contactShadow){
 const modern=id===33,dir=modern?-1:1,no=modern?'295':'268';
 const col=modern?0x265b92:0x387898,band=modern?0x3e95c2:0x5391a4;
 const root=group(null,modern?'ВМЗ · 295':'ЗиУ · 268'),a=new Batch(),m=hardware();
 const win=glazing(.534);win.color.setHex(0x213035);
 const plate=paintSigns(no,dir);
 const head=mat(0xe4ddca,.186,.33,{emissive:0xffe6bc}),red=mat(0xc62411,.192,.11,{emissive:0xff180a});
 const indicators=sides.map(()=>mat(0xef7621,.322,.11,{emissive:0xff7c10}));
 const box=(c,d,t=body,r=.005,rot=null)=>a.box(m,c,d,r,rot,t,1);
 const hinges=[],doors=[[-4.791,.898],[-.478,1.35],[4.69,1.34]];
 // Aluminium extrusions bound the double-leaf openings. The floor is
 // stepped down at all three doors rather than cut into the curb itself.
 for(const [z,d] of doors){
  hinges.push(...opening(root,m,win,z,d,col));
  for(let j=0;j<3;j++){
   box([1.13-.247*j,.365+j*.225,z],[.268,.079,d],rubber);
   box([1.258-.247*j,.394+j*.225,z],[.025,.027,d],yellow)
  }
  for(const s of sides){
   box([.957,.647,z+s*(d*.5+.03)],[.494,.53,.056],0x383c3f);
   a.tube(m,[[1.132,.955,z+s*d*.5],[1.132,1.53,z+s*d*.5],[.91,1.784,z+s*d*.5]],.02,6,yellow)
  }
 }
 const fen=(s,z1,z2,lo=1.41,hi=2.553)=>{
  const p=(u,v,k=0)=>[s*(w-.027+k-.008*v),mix(lo,hi,v),mix(z1,z2,u)];
  a.panel(win,2,2,(u,v)=>p(u,v),[s,0,0]);
  const rim=[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>p(u,v,.009));
  a.tube(m,rim,.026,6,rubber);
  const x=s*(w-.009);
  box([x,hi-.286,(z1+z2)*.5],[.031,.035,z2-z1],0x292f33);
  box([x,hi-.143,(z1+z2)*.5],[.032,.29,.031],0x343b40);
  box([x,hi-.274,mix(z1,z2,.72)],[.045,.019,.14],rimGrey)
 };
 const rimGrey=0x8e989c;
 const flank=(s,za,zb,number)=>{
  const d=zb-za,z=.5*(za+zb),x=s*(w-.036);
  box([x,1.251,z],[.078,.34,d],body,.012);
  for(const [h,y,c] of [[.055,1.372,col],[.015,1.302,band],[.106,1.019,col],[.046,.947,band]]){
   box([s*(w-.017),y,z],[.043,h,d],c)
  }
  // Arched tyre cut-outs, return panels and rolled rubbers.
  const stations=[za,zb];
  const arches=[-ax,ax].filter(v=>za<v-.555&&zb>v+.555);
  for(const v of arches){
   const radius=R+.076,edge=[];
   for(let j=0;j<=18;j++){
    const u=j*PI/18,t=v-radius*Math.cos(u),y=R+radius*Math.sin(u);
    stations.push(t);edge.push([s*(w+.006),y,t]);
   }
   for(const k of sides){stations.push(v+k*(radius+.001))}
   a.tube(m,edge,.024,6,rubber);
   a.panel(m,18,1,(u,k)=>[s*(w-.322*k),R+radius*Math.sin(PI*u),v-radius*Math.cos(PI*u)],[0,-1,0],rubber);
   box([s*(w-.315),.767,v],[.04,.622,1.178],rubber);
   box([s*(w-.174),.282,v+.577],[.293,.334,.021],rubber)
  }
  stations.sort((x,y)=>x-y);
  a.panel(m,stations.length-1,4,(u,v)=>{
   const t=stations[Math.round(u*(stations.length-1))];
   let y=.313;
   for(const c of arches)if(Math.abs(t-c)<R+.0761)y=R+Math.sqrt(Math.max(0,(R+.076)**2-(t-c)**2));
   return [s*(w-.009*(1-v)**3),mix(y,1.134,v),t,.57+.43*Math.sqrt(v)]
  },[s,0,0],col);
  for(let i=0;i<number;i++){
   const k=za+d*i/number,t=za+d*(i+1)/number;
   const gap=modern?.053:.048;
   fen(s,k+gap,t-gap);
   box([x,1.969,k+.018],[.082,1.192,.076],modern?0x292e31:body);
   if(arches.every(v=>Math.abs(k-v)>.572)){
    box([s*(w+.001),.691,k],[.005,.695,.009],0x1e3540,0);
    if(k>-.3)box([s*(w+.005),.802,k+.121],[.022,.025,.113],rimGrey)
   }
  }
  box([x,1.975,zb-.022],[.084,1.183,.078],modern?0x292e31:body);
  for(let j=0;j<d-.42;j+=1.02){
   const t=za+j+.59;
   if(t>zb||arches.some(v=>Math.abs(t-v)<.64))continue;
   box([s*(w-.021),.357,t],[.048,.043,Math.min(.86,2*(zb-t))],rubber)
  }
 };
 flank(-1,-5.725,-3.982,1);flank(-1,-3.982,5.723,7);
 let z0=-5.725;
 for(const [i,[z,d]] of doors.entries()){
  flank(1,z0,z-.5*d,i?3:1);z0=z+.5*d
 }
 flank(1,z0,5.725,1);
 for(const side of sides){
  box([side*(w-.079),2.737,0],[.151,.343,11.603],body,.039);
  box([side*(w-.025),2.625,0],[.052,.068,11.532],col,.006);
  box([side*(w-.021),2.844,0],[.046,.021,11.542],0x566162);
  for(let j=0;j<8;j++){
   const z=-5.58+j*1.6;
   box([side*(w-.004),2.772,z],[.021,.067,.014],0xbfc4c1);
   if(j===0||j===7){
    const c=j?red:head;
    a.box(c,[side*w,2.77,z+.03],[.026,.061,.14],.01,null,0xffddb4,1)
   }
  }
  for(let k of [-5.62,-2.16,1.27,5.6]){
   box([side*w,.593,k],[.031,.089,.174],0x07121a,.011);
   a.box(indicators[side===1?1:0],[side*(w+.018),.593,k],[.028,.051,.131],.011,null,0xffdfa1,1)
  }
  for(let i=0;i<10;i++)box([side*(w+.002),.523+i*.037,4.234*side-1.11],[.011,.016,.614],0x18272e,0);
 }
 // Embossed roof and two end caps. Horizontal split, old folded lip,
 // rubber-mounted glass, corners of the broad steel body.
 box([0,2.942,0],[2.46,.354,11.811],body,.169);
 box([0,2.861,0],[2.473,.067,11.737],0xa9b2b1,.034);
 box([0,.813,.07],[1.548,.26,11.209],0x454947,.071);
 box([-.42,.914,.093],[1.542,.112,11.512],0x434b50,.021);
 box([0,.482,.07],[1.309,.498,9.217],0x282e32,.057);
 for(const s of sides){
  const front=s<0,target=[0,0,s],Z=s*5.758;
  const face=(x,y,k=0)=>[x,y,s*(5.898+k-.049*(x/1.23)**4-(front?Math.max(0,y-1.274)*(modern?.118:.043):0))];
  box([0,.845,Z],[2.466,1.055,.282],col,.131);
  box([0,1.248,Z],[2.474,.287,.29],body,.116);
  box([0,2.718,Z-s*.06],[2.413,.369,.29],body,.113);
  box([0,.403,s*(L-.069)],[2.437,.164,.155],0x1d2326,.039);
  box([0,.432,s*(L-.014)],[2.327,.034,.052],0x7d8584,.02);
  for(const side of sides){
   const x=side*1.151;
   box([x,1.981,Z-s*.047],[.184,1.353,.292],body,.083,front?[-.046,0,0]:null);
   const p=(u,v,k=0)=>face(side*(.022+u*1.114),1.341+v*1.223,k);
   a.panel(win,12,4,(u,v)=>p(u,v),target);
   for(const k of [0,1]){
    a.curve(m,9,t=>p(t,k,.01),.026,6,rubber);
    a.curve(m,3,t=>p(k,t,.01),.023,6,rubber)
   }
   if(front){
    a.tube(m,[face(.34*side,1.266,.019),face(.39*side,1.346,.045),face(.538*side,1.853,.067)],.011,6,0x191b1d);
    a.tube(m,[face(.467*side,1.416,.059),face(.61*side,2.258,.061)],.014,6,0x15191b);
    const x=side*.891;
    box([x,.833,-5.884],[.557,.253,.086],rubber,.04);
    for(const k of sides)projector(a,m,head,(u,v,t)=>[x+k*.128+u,.837+v,-5.93-t],target,modern?.094:.101,2);
    a.box(indicators[side>0?1:0],[side*1.097,1.142,-5.891],[.134,.109,.066],.021,null,0xffe9ad,1);
    a.tube(m,[[side*1.16,2.47,-5.582],[side*1.493,2.384,-5.88],[side*1.527,2.274,-5.876],[side*1.527,2.157,-5.866]],.024,7,0x191d21);
    box([side*1.496,1.986,-5.846],[.229,.446,.113],rubber,.053,[0,-side*.22,0]);
    box([side*1.479,1.986,-5.795],[.196,.413,.023],0x697982,.011,[0,-side*.22,0])
   }else{
    box([side*1.069,.858,5.871],[.155,.587,.094],rubber,.039);
    for(let i=0;i<4;i++){
     a.box(i===2?indicators[side>0?1:0]:i===3?head:red,[side*1.069,.654+i*.138,5.923],[.116,.115,.041],.022,null,0xffffff,1)
    }
    const p=[side*.608,1.689,5.926];
    a.cylinder(m,p,'z',.181,.119,18,0x3b4145);
    a.ring(m,[p[0],p[1],5.992],'z',.164,.016,18,5,0xa5aaa0);
    a.disc(m,[p[0],p[1],5.991],'z',.084,1,16,0x797e74);
    a.cylinder(m,[p[0],p[1],5.999],'z',.03,.024,10,rubber);
    for(let j=0;j<11;j++)box([side*.615,.581+j*.041,5.901],[.52,.02,.018],0x142932,0)
   }
  }
  if(front){
   const z=modern?-5.838:-5.867;
   box([0,2.708,z],[1.664,.311,.105],rubber,.03);
   board(a,plate,[0,0,1024,152],[0,2.705,z-.055],1.601,.249,target);
   box([0,1.093,-5.887],[1.283,.066,.059],rim,.019);
   for(let j=0;j<4;j++)box([0,.66+.037*j,-5.902],[.708,.018,.023],0x202c34,.007);
   board(a,plate,[0,168,406,339],[0,1.246,-5.907],.407,.157,target)
  }else{
   board(a,plate,[620,160,842,339],[.819,2.236,5.91],.369,.325,target);
   board(a,plate,[0,163,408,339],[0,1.247,5.908],.506,.192,target);
   board(a,plate,[415,166,614,341],[0,.792,5.911],.333,.307,target)
  }
 }

 for(const s of sides){
  const axis=[s,0,0];
  const z=s===1?1.245:-2.93;
  board(a,plate,[0,0,1024,152],[s*1.228,1.677,z],1.266,.193,axis);
  board(a,plate,[0,164,407,342],[s*1.254,1.221,z],.421,.159,axis);
  board(a,plate,[3,354,1018,505],[s*1.254,1.224,z+1.034],1.364,.177,axis);
 }
 // Seats, driver, cabin partition and safety rails remain visible in low sun.
 box([0,1.234,-5.611],[2.233,.173,.376],0x2a2e32,.053);
 box([-.492,1.31,-4.146],[1.381,.651,.044],0x383c3b,.014);
 a.panel(win,2,2,(u,v)=>[1.438*u-1.163,1.628+v*.99,-4.139],[0,0,1]);
 occupant(a,m,-.602,-5.068,1.783,0x35485d,0x211c19,true,1);
 a.ring(m,[-.602,1.489,-5.298],'y',.253,.017,22,6,rubber);
 for(const side of sides){
  const x=side*.778;
  a.tube(m,[[x,2.77,-4.119],[x,2.466,-3.96],[x,2.466,5.067],[x,2.76,5.29]],.019,7,yellow);
  for(let j=0;j<12;j++){
   const z=-3.69+j*.811;
   if(side>0&&doors.some(([d,w])=>Math.abs(z-d)<w*.5+.36))continue;
   box([x,1.225,z],[.773,.117,.436],0x343e4c,.042);
   box([x,1.472,z+.198],[.758,.531,.088],0x515b61,.035,[-.098,0,0]);
   if((j+side)%3===0)occupant(a,m,x,z-.033,1.81,side>0?0x405463:0x795b46,0x3e3331,false,0);
   if(j%2===0)a.tube(m,[[x,1.698,z+.198],[x,2.461,z+.197]],.019,6,yellow)
  }
 }
 roof(a,m);finish(a,root,m,'Троллейбус · кузов');
 const wheels=new T.InstancedMesh(wheelGeometry(R,'bus',m,1,1),m,4);
 wheels.boundingSphere=new T.Sphere(new T.Vector3(0,R,0),4.638);wheels.name='Moving wheels';root.add(wheels);
 const roll=new T.Matrix4(),matrix=new T.Matrix4(),inverse=new T.Matrix4();
 const poles=sides.map(s=>collector(root,s,modern));
 contactShadow(root,L*2,w*2);
 root.userData={kind:'trolley',length:11.9,width:2.5,
  setTravel(s){
   roll.makeRotationX(-s/R);
   for(let j=0;j<4;j++){
    const side=sides[j%2];
    matrix.makeRotationY(side===1?0:PI).premultiply(roll);
    matrix.setPosition(side*(w-.161),R,j<2?-ax:ax);
    wheels.setMatrixAt(j,matrix)
   }
   wheels.instanceMatrix.needsUpdate=true
  },
  setDoor(value){
   const f=smooth(0,1,value);
   for(const [door,k] of hinges)door.rotation.y=k*f*1.536
  },
  setLights(braking,beams,dir){
   head.emissiveIntensity=beams?1.57:.11;
   red.emissiveIntensity=braking?2.54:.201;
   indicators[0].emissiveIntensity=dir<0?2.65:.07;
   indicators[1].emissiveIntensity=dir>0?2.65:.07
  },
  setWire(r,v){
   root.updateMatrixWorld(true);inverse.copy(root.matrixWorld).invert();
   for(const pole of poles)pole(r,v,inverse)
  }
 };
 root.userData.setTravel(0);root.userData.setLights(false,false,0);
 return root
}
