// Shared construction details for cars, coaches and the PAZ fleet. These
// are geometry templates: trucks never allocate a tyre, bulb or seat per tick.
import * as T from 'three';
import {Batch,PI,TAU,clamp,smooth,mix,mat,paintMat,canvasMap,group} from './vehicle-mesh.js';

const black=0x17181b,chrome=0xc4c9d0,seal=0x2a2a2d;
let dust;
function roadFilm(){
  if(dust)return dust;
  dust=canvasMap(1024,256,(c,w,h)=>{
    let seed=87391;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const img=c.createImageData(w,h);
    const waves=Array.from({length:97},random);
    for(let i=0;i<w;i++)for(let j=0;j<h;j++){
      const n=(j*w+i)*4,s=j/h;
      const t=97*i/w,a=Math.floor(t);
      const streak=mix(waves[a],waves[(a+1)%97],smooth(0,1,t-a));
      const mist=smooth(.14,.886,s+.056*Math.sin(i*.031))*(.043+.076*random()+.036*streak);
      const splash=smooth(.66,1,s+.162*streak)*(.081+.052*random());
      const v=mist+splash;
      img.data[n]=255-191*v;img.data[n+1]=255-208*v;img.data[n+2]=255-241*v;img.data[n+3]=255;
    }
    c.putImageData(img,0,0);
    for(let i=0;i<3024;i++){
      const y=h*(.354+.645*Math.sqrt(random()));
      c.fillStyle=random()>.37?'rgba(246,244,238,.18)':'rgba(72,69,67,.12)';
      c.fillRect(random()*w,y,.41+random()*1.97,.41+random()*1.72);
    }
  });
  dust.wrapS=T.RepeatWrapping;
  return dust;
}
export function enamel(){
  const m=paintMat(0xffffff);
  m.map=roadFilm();m.envMapIntensity=1.42;m.clearcoatRoughness=.142;
  return m;
}
export function finishPaint(g,tall=false){
  const {position,uv,color}=g.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const t=tall?(y-.3)/.929:(y-.129)/.528;
    uv.setXY(i,.302*z+.484*x,clamp(t));
    const a=clamp(t,.1,1);
    const shade=.856+.144*Math.sqrt(a);
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
  }
}

// All plastic, chrome, upholstery and rubber can share one draw. Per-vertex
// finish parameters keep the tyre matte and the reflector cups mirror-like.
export function hardware(){
  const m=mat(0xffffff,.411,.24,{envMapIntensity:1.298});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 surfaceFinish; varying vec2 vFinish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vFinish = surfaceFinish;');
    shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor = vFinish.y;');
  };
  m.customProgramCacheKey=()=> 'vehicle-fittings-1';
  return m;
}
export function finishTrim(g){
  const c=g.attributes.color,values=new Float32Array(c.count*2);
  for(let i=0;i<c.count;i++){
    const r=c.getX(i),b=c.getZ(i),green=c.getY(i);
    const hi=Math.max(r,b,green),lo=Math.min(r,b,green);
    let rough=.593,metal=.071;
    if(lo>.177&&hi-lo<.228){
      rough=mix(.312,.144,smooth(.178,.74,hi));
      metal=.764;
    }else if(hi-lo<.087&&hi>.067){
      rough=.374;metal=.427;
    }else if(hi<.028){
      rough=.753;metal=.024;
    }else if(hi>.146&&hi>lo*2.7){
      rough=.301;metal=.187;
    }
    values[i*2]=rough;values[i*2+1]=metal;
  }
  g.setAttribute('surfaceFinish',new T.BufferAttribute(values,2));
}
export function glazing(tint=.734){
  return mat(0x1e2c39,.098,.198,{transparent:true,opacity:tint,
    side:T.DoubleSide,depthWrite:false,forceSinglePass:true,envMapIntensity:1.776});
}

// A single instanced geometry is used for all four rotating wheels. Tread
// grooves and ventilation holes have actual depth on the near model.
export function wheelGeometry(r,kind,m,level=2,variant=0){
  const b=new Batch(),org=[0,0,0],rest=[1,0,0];
  const commercial=kind==='van'||kind==='bus'||kind.startsWith('paz');
  const heavy=kind==='bus'||kind.startsWith('paz');
  const width=heavy?.134:(kind==='suv'?.113:.106);
  const polished=variant===1?0x9ca1a7:0xc2c5c6;
  const rim=heavy?0xb7b8b2:commercial?0xa4a4a0:polished;
  const R=r*(heavy?.624:commercial?.633:kind==='suv'?.658:.699);
  const n=level>1?36:level?24:16;
  const rubber=0x232326,groove=0x121418;
  const tyre=level?[
    [-width*.858,R,.423],[-width,r*.838,.762],[-width*.94,r*.939,.751],[-width*.716,r*.996,.874],
    [-width*.34,r],[-width*.31,r*.975,.276],[-width*.272,r],[width*.272,r],[width*.31,r*.975,.276],
    [width*.34,r],[width*.729,r*.996],[width*.897,r*.966],[width,r*.906],[width*1.04,r*.821,.883],
    [width,R+.01,.69],[width*.954,R-.013,.284]
  ]:[[-width*.86,.823*r],[-width*.728,r],[width*.728,r],[width,r*.897],[width,R,.66]];
  b.lathe(m,org,'x',n,tyre,false,rubber);
  const x=width*1.012;
  const point=(a,t,d)=>[d,R*t*Math.cos(a),R*t*Math.sin(a)];
  b.lathe(m,org,'x',n,level?[[.077,R-.009,.42],[x-.006,R+.002,.71],[x,R],[x+.003,R-.008],[x-.003,R-.017],[x-.027,R-.022,.472]]:
    [[x-.027,R-.002,.318],[x,R],[x+.003,R-.015]],false,rim);
  b.disc(m,[x-.051,0,0],'x',.97*R,1,n,0x151619);
  if(level>1){
    for(let k of [.802,.906]){
      const d=k>.87?width:width*1.041;
      b.ring(m,[d,0,0],'x',k*r,.0017,n,3,0x343338);
    }
    // Shallow diagonal cuts break the smooth tyre shoulders.
    for(let j=0;j<36;j++){
      const a=j*TAU/36;
      const tread=(x,a,d)=>[width*x,r*d*Math.cos(a),r*d*Math.sin(a)];
      b.face(m,[tread(.492,a,.999),tread(.851,a+.056,.982),
        tread(.851,a+.076,.982),tread(.492,a+.017,.999)],[0,Math.cos(a),Math.sin(a)],groove);
    }
  }
  if(commercial){
    const bolts=heavy?6:5;
    b.lathe(m,org,'x',n,level?[[x-.032,.929*R,.897],[x-.041,.844*R,.834],
      [x-.033,.667*R,.741],[x-.009,.579*R],[x+.002,.528*R],[x+.006,.301*R,.844]]:
      [[x-.025,.97*R,.742],[x,.55*R],[x,.264*R]],false,rim);
    b.cylinder(m,[x+.011,0,0],'x',R*.285,.029,level?16:9,0x696b6d);
    for(let j=0;j<bolts;j++){
      const a=TAU*j/bolts;
      const p=point(a,.748,x-(level?.026:.004));
      b.disc(m,p,'x',R*.128,1,level?9:5,groove);
      if(level){
        b.disc(m,point(a+.51,.435,x+.009),'x',R*.081,1,7,0x47474a);
        b.cylinder(m,point(a+.51,.435,x+.018),'x',R*.048,.02,6,0x767472);
      }
    }
  }else if(variant===2){
    b.lathe(m,org,'x',n,[[x-.017,.964*R,.84],[x-.025,.853*R],[x-.012,.681*R],[x,.601*R],[x+.013,.462*R]],false,0xabadac);
    b.disc(m,[x+.008,0,0],'x',.52*R,1,n,0xa9abab);
    const count=12;
    for(let i=0;i<count;i++){
      const angle=i*TAU/count;
      b.disc(m,point(angle,.762,x-.011),'x',R*.099,1,level?9:5,groove)
    }
    b.ring(m,[x+.01,0,0],'x',.57*R,.008,n,4,0xbec5c8);
    b.lathe(m,org,'x',n,[[x+.001,.538*R],[x+.021,.498*R],[x+.032,.351*R],[x+.034,.038*R]],false,0xc0c7ca);
    b.disc(m,[x+.036,0,0],'x',.115*R,1,9,seal);
  }else{
    const blades=variant===1?7:5,split=kind==='suv'||variant===0;
    if(level)b.disc(m,[x-.045,0,0],'x',.728*R,1,20,0x696966);
    const spoke=(a,b1,t,u,h,k,p,q)=>{
      const A=point(a-h,t,p),B=point(a+h,t,p),C=point(b1+k,u,q),D=point(b1-k,u,q);
      b.face(m,[A,D,C,B],rest,rim);
      if(level){
        const inset=([x,y,z])=>[x-.021,y,z];
        b.face(m,[A,inset(A),inset(D),D],[0,Math.sin(a),-Math.cos(a)],0x51555c);
        b.face(m,[B,inset(B),inset(C),C],[0,-Math.sin(a),Math.cos(a)],0x666970);
      }
    };
    for(let i=0;i<blades;i++){
      const a=TAU*i/blades;
      if(split){
        spoke(a,a+.032,.197,.543,.26,.162,x-.013,x+.001);
        for(let s of [-1,1])spoke(a+.032+s*.077,a+.128+s*.16,.536,.946,.084,.067,x+.001,x-.002);
      }else spoke(a,a+.157,.192,.95,.222,.081,x-.012,x-.002);
    }
    b.lathe(m,org,'x',12,[[x-.026,R*.288],[x-.006,R*.293],[x+.003,R*.16]],false,polished);
    b.disc(m,[x+.005,0,0],'x',R*.166,1,14,0x373a40);
    b.disc(m,[x+.007,0,0],'x',R*.12,1,12,0x90959c);
    if(level)for(let i=0;i<5;i++){
      const a=TAU*(i+.33)/5;
      b.disc(m,point(a,.223,x+.001),'x',.0096,1,6,seal);
    }
  }
  const geo=b.finish(group(null),'Wheel')[0].geometry;
  finishTrim(geo);
  return geo;
}

// Parabolic light cup, chrome bezel, Fresnel flutes and a recessed source.
// loc(dx,dy,depth) follows both the curved fascia and its local orientation.
export function projector(b,trim,bulb,loc,target,r,level=2,warm=0xfff1d8){
  const n=level>1?24:level?16:10;
  const ring=(m,lo,hi,d,z,tint)=>{
    b.panel(m,n,1,(u,v)=>{
      const a=TAU*u,t=r*mix(lo,hi,v);
      return loc(t*Math.cos(a),t*Math.sin(a),mix(d,z,v));
    },target,tint);
  };
  ring(trim,0,1,.002,.001,black);
  ring(trim,.822,.963,.007,.004,0x75797c);
  if(level){
    ring(trim,.793,.879,.009,.008,chrome);
    const count=level>1?18:12;
    for(let j=0;j<count;j++){
      b.panel(trim,1,2,(u,v)=>{
        const a=TAU*(j+u)/count,t=mix(.207,.793,v)*r;
        const f=.258+.936*smooth(-.62,.955,Math.sin(a))+.245*Math.cos(a*4)+.176*u;
        return [...loc(t*Math.cos(a),t*Math.sin(a),.004+.004*v*v),Math.max(.09,f)*(.662+.333*v)];
      },target,0xd1dde5);
    }
    ring(trim,.336,.407,.009,.011,0x2c3240);
    ring(trim,.279,.339,.011,.014,chrome);
  }
  ring(bulb,0,level?.292:.48,.017,.015,warm);
}

// A near/far pair shares object identities, transforms, lights and materials.
// The buffers are swapped atomically with hysteresis. Both silhouettes are
// produced by the same section functions, unlike a separate impostor card.
export function lodControl(obj,levels,ranges){
  const active=obj.children;
  let index=0;
  obj.userData.setDistance=(distance)=>{
    let next=index;
    while(next+1<levels.length&&distance>ranges[next]*1.075)next++;
    while(next>0&&distance<ranges[next-1]*.925)next--;
    if(next===index)return;
    const target=levels[next];
    for(let i=0;i<active.length;i++){
      const detail=target[i];
      if(!detail)continue;
      active[i].geometry=detail;
    }
    obj.userData.detail=index=next;
  };
  obj.userData.detail=0;
}

export function occupant(b,trim,x,z,height,coat,hair,driver=false,level=2){
  const skin=driver?0xa57a67:0x9d7869;
  const ring=(layers,n,colour)=>{
    b.panel(trim,n,layers.length-1,(u,v)=>{
      const [y,rx,rz,dz,tint]=layers[Math.round(v*(layers.length-1))],a=TAU*u;
      return [x+rx*Math.sin(a),height+y,z+dz-rz*Math.cos(a),tint];
    },true,colour);
  };
  ring([[-.451,.185,.126,.038,.317],[-.079,.226,.138,.016,.716],
    [-.026,.211,.115,.008,.88],[.022,.094,.069,0,.79],[.022,.041,.046,0,.418]],8,coat);
  ring([[0,.059,.049,0,.315],[.076,.054,.058,-.014,.463],[.081,.053,.077,-.047,.54],
    [.132,.083,.086,-.041,.698],[.178,.086,.093,-.035,.749],[.231,.084,.093,-.024,.713]],10,skin);
  // Hairline follows the ears and the nape. Vary the profile by seat.
  const length=driver?.077:z>1.18?.169:.081;
  b.panel(trim,10,3,(u,v)=>{
    const a=TAU*u,c=Math.cos(a),cut=length*(1-c);
    const y=[.213-cut,.249-.16*cut,.283,.294][Math.round(3*v)];
    const R=[1,1.04,.645,.003][Math.round(3*v)];
    return [x+.088*R*Math.sin(a),height+y,z-.023-.115*R*c,.49+.395*v];
  },true,hair);
  if(level>0){
  const nose=[x,height+.144,z-.151],bridge=[x,height+.183,z-.126];
  for(const k of [-1,1]){
    b.face(trim,[bridge,nose,[x+k*.015,height+.136,z-.119]], [k,0,-1],skin);
    b.box(trim,[x+k*.029,height+.173,z-.122],[.023,.008,.004],0,[0,-k*.334,0],hair,1);
  }
  }
  if(driver==='car'){
    for(let s of [-1,1]){
      const elbow=[x+s*.203,height-.211,z-.091],wrist=[x+s*.139,height-.166,z-.353];
      b.tube(trim,[[x+s*.145,height-.073,z],elbow,wrist],u=>.063-.027*u,6,coat);
      b.tube(trim,[wrist,[wrist[0],wrist[1]+.013,z-.407]],.035,5,skin);
    }
  }else if(driver){
    // Arms meet the actual rim instead of disappearing beneath the dash.
    for(const k of [-1,1]){
      const wrist=[x+k*.216,1.539,z-.102];
      b.tube(trim,[[x+k*.171,height-.067,z],[x+k*.237,height-.163,z+.014],wrist],u=>.064-.019*u,7,coat);
      b.tube(trim,[wrist,[wrist[0],1.514,z-.152]],.035,6,skin);
      if(level===0)continue;
      b.tube(trim,[[x+k*.087,1.417,z+.053],[x+k*.109,1.406,z-.234],[x+k*.093,1.094,z-.328]],u=>.094-.041*u,7,0x24303a);
      b.box(trim,[x+k*.093,1.065,z-.386],[.107,.11,.217],.038,null,black,1);
      b.box(trim,[x+k*.084,height+.147,z-.024],[.019,.039,.037],.009,null,skin,1);
    }
    if(level===0)return;
    b.box(trim,[x,height+.211,z-.112],[.156,.027,.129],.013,[.088,0,0],hair,1);
    b.tube(trim,[[x-.021,height+.114,z-.124],[x+.021,height+.114,z-.124]],.0033,4,0x643a2d);
    b.box(trim,[x,1.347,z-.036],[.493,.126,.443],.039,null,0x31343c,1);
    b.box(trim,[x,1.142,z+.021],[.277,.305,.278],.016,null,seal,1);
  }
}
