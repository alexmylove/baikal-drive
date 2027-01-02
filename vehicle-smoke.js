// Driver accessories. Meshes are in metres in the eye frame. No screen
// overlays and no changes to the main camera or to the user's hands setting.
import * as T from 'three';
import { Sculpt,humanMaterials } from './vehicle-skin.js';
import { SmokeAudio } from './vehicle-smoke-audio.js';
import { Batch,group,TAU,PI,smooth,clamp,mix,mat,unlit,canvasMap,pebble } from './vehicle-mesh.js';

const V=T.Vector3,Q=T.Quaternion;
const up=new V(0,1,0),down=new V(0,-1,0);
const FILT=.022,PAPER=.062,R=.00394;
const TIMES={pack:2.81,light:1.9,puff:1.08,exhale:2.27,finish:1.21,drop:.724};
const CINEMATIC_TIMES={puff:3,exhale:4.2};
const duration=(phase,slow,final=false)=>slow&&CINEMATIC_TIMES[phase]?(final?2:1)*CINEMATIC_TIMES[phase]:TIMES[phase]||Infinity;
const BURN_TIME=124,PUFF=.068;
const seats=[];
for(let row=0;row<3;row++){
  const n=row===1?7:6;
  for(let i=0;i<n;i++)seats.push(new V((i-(n-1)*.5)*.00803,.0416+.00032*Math.sin(i+3*row),(row-1)*.00742));
}
function grainTexture(filter){
  return canvasMap(160,256,(g,w,h)=>{
    let seed=910832;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
    g.fillStyle=filter?'#bc7a39':'#e9e3ce';g.fillRect(0,0,w,h);
    for(let i=0;i<(filter?1635:2200);i++){
      g.fillStyle=filter?random()>.264?'#f6cf9279':'#7f421843':random()>.35?'#fff9e854':'#b5b4a324';
      g.fillRect(random()*w,random()*h,.7+random()*2,.8+random()*2.2);
    }
    if(!filter)for(let y=0;y<256;y+=4){g.fillStyle='#cecac04a';g.fillRect(0,y,w,1)}
  });
}
function makeMaterials(){
  const grain=pebble(.84,142),bump=pebble(1.41),filter=grainTexture(true);
  return {
    ...humanMaterials(),
    cloth:mat(0x272d3c,.788,.023,{map:grain,bumpMap:bump,bumpScale:.0026}),
    cuff:mat(0x19191b,.65,.038),seam:mat(0x606068,.64),
    white:mat(0xffffff,.64,.035),metal:mat(0xffffff,.251,.737),
    paper:mat(0xfffcf7,.69,.005,{map:grainTexture(false)}),
    cork:mat(0xfffbef,.641,.013,{map:filter}),
    ash:mat(0x8c8580,.855,.011,{map:pebble(1.6,42)}),
    coal:mat(0x58210a,.684,.021,{emissive:0xff4b0d,emissiveIntensity:0}),
    flame:unlit(0xffffff,{transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false})
  };
}
function drawPack(g,w,h){
  g.fillStyle='#1d3044';g.fillRect(0,0,w,h);
  g.fillStyle='#c2baa4';g.fillRect(0,7,w,4);g.fillRect(0,139,w,4);
  g.fillStyle='#e7e6db';g.fillRect(0,152,w,h-152);
  g.fillStyle='#11151b';g.fillRect(9,161,w-18,h-169);
  g.font='800 44px Arial';g.fillStyle='#fffef5';g.textAlign='center';
  g.fillText('КУРЕНИЕ',w*.5,218);g.fillText('УБИВАЕТ',w*.5,273);
  g.lineWidth=3;g.strokeStyle='#e0d7b8';g.beginPath();g.moveTo(91,93);g.lineTo(153,35);g.lineTo(203,93);g.lineTo(91,93);g.lineTo(127,80);g.lineTo(143,90);g.lineTo(181,67);g.stroke();
  g.fillStyle='#dfdaca';g.font='600 17px Arial';g.fillText('С И Г А Р Е Т Ы',w*.5,126);
}
function makePack(parent,m){
  const root=group(parent,'Packet'),b=new Batch(),card=0xf0f0e5,blue=0x20344b;
  const box=(x,y,z,w,h,d,c)=>b.box(m.white,[x,y,z],[w,h,d],.0004,null,c);
  // The driving prop has a solid insert behind its short filter caps. For
  // the full-length reserve, give that same case a floor, walls and an open
  // foil slot. Keep the original label, hinge, grip and instanced contents.
  function board(through){
    if(through){
      box(0,-.0435,0,.059,.001,.027,blue);
      for(const s of [-1,1]){
        box(0,-.0125,s*.013,.059,.061,.001,blue);
        box(s*.029,-.0125,0,.001,.061,.025,blue);
      }
    }else box(0,-.013,0,.059,.062,.027,blue);
    box(0,.019,-.013,.059,.022,.0014,blue);
    for(let side of [-1,1]){
      box(side*.0287,.0229,0,.00115,.01,.0267,card);
      box(side*.0249,.019,.013,.008,.008,.0011,card);
    }
    const foil=(x,z,w,d)=>b.box(m.metal,[x,.019,z],[w,.002,d],.00054,null,0x93948e);
    if(through){
      const {x,z}=seats[0],r=.00465;
      foil((x-r-.02845)/2,0,x-r+.02845,.025);
      foil((x+r+.02845)/2,0,.02845-x-r,.025);
      foil(x,(z+r+.0125)/2,2*r,.0125-z-r);
      foil(x,(z-r-.0125)/2,2*r,z-r+.0125);
    }else foil(0,0,.0569,.025);
    b.box(m.metal,[0,.017,.0131],[.043,.0056,.0018],.0004,null,0xddd4c2);
    return b.finish(root,'Folded board',false,false);
  }
  const solid=board(false);
  let sleeve;
  function slot(active){
    sleeve??=board(true);
    for(const mesh of solid)mesh.visible=!active;
    for(const mesh of sleeve)mesh.visible=active;
  }
  const label=mat(0xffffff,.614,.02,{map:canvasMap(296,304,drawPack)});
  b.panel(label,1,1,(u,v)=>[.0583*(u-.5),-.0436+.06*v,.01371],[0,0,1]);
  b.finish(root,'Folded board',false,false);
  const lid=group(root,'Hinged lid');
  lid.position.set(0,.028,-.0136);
  box(0,.0159,.0136,.0594,.0018,.0279,blue);
  box(0,.0028,.027,.0594,.0246,.0013,blue);
  for(let side of [-1,1]){
    b.face(m.white,[[side*.0294,.0157,0],[side*.0294,.0157,.027],[side*.0294,-.0093,.027],[side*.0294,-.0001,0]],[side,0,0],blue);
  }
  box(0,.0148,.0135,.0559,.0006,.0251,card);
  box(0,.0016,.026,.0573,.0214,.0005,card);
  b.box(m.metal,[0,-.007,.0277],[.058,.0009,.0006],0,null,0xdbbe83);
  b.finish(lid,'Lid',false,false);
  // One instanced draw represents every filter remaining in the packet.
  b.cylinder(m.white,[0,-.0109,0],'y',R,.0218,16,0xba864f);
  b.disc(m.white,[0,.0001,0],'y',.00354,1,16,0xf2eed9);
  b.ring(m.white,[0,0,0],'y',.00362,.00029,16,5,0xe3c084);
  const temp=group(),item=b.finish(temp,'Filter ends',false,false)[0];
  const filters=new T.InstancedMesh(item.geometry,m.white,seats.length-1);
  filters.name='Reserve';root.add(filters);
  const M=new T.Matrix4();
  seats.slice(1).forEach((v,i)=>filters.setMatrixAt(i,M.makeTranslation(v.x,v.y,v.z)));
  filters.computeBoundingSphere();
  // Slot zero holds the last, upside-down cigarette: white paper rim and
  // dark tobacco instead of the filter face. It is not a second inventory.
  const lucky=group(root,'Lucky cigarette tobacco end'),tip=new Batch();
  lucky.position.copy(seats[0]);
  tip.cylinder(m.white,[0,-.0109,0],'y',R,.0218,16,0xf5ecd1);
  tip.disc(m.white,[0,.0001,0],'y',.00354,1,16,0x684423);
  tip.ring(m.white,[0,0,0],'y',.00362,.00029,16,5,0xf1dfbc);
  for(let i=0;i<13;i++){const a=i*2.3999,r=.0031*Math.sqrt((i+.5)/13);tip.disc(m.white,[Math.cos(a)*r,.00015,Math.sin(a)*r],'y',.00045,1,6,i%2?0xa57a49:0x493019)}
  tip.finish(lucky,'Tobacco grains',false,false);
  return {root,lid,filters,lucky,slot};
}
// Pinch points live in the prop frame. A common skin sculptor makes the
// steering hands, packet grip, lighter grip and index/thumb pinch consistent.
function makeGrip(parent,m,pose){
  const root=group(parent,pose+' hand'),b=new Batch(),left=pose==='packet';
  const sign=left?-1:1,skin=new Sculpt(pose,1.738);
  const wrist=left?[-71,-62,9]:pose==='grip'?[76,-77,17]:[97,-39,19];
  const [wx,wy,wz]=wrist;
  const axis=new V(sign*.681,-.799,.466).normalize();
  const orient=new Q().setFromUnitVectors(new V(0,0,1),axis);
  const forearm=new V(...wrist).addScaledVector(axis,22);
  const sleeve=forearm.toArray();
  skin.lobe([wx,wy,wz,22],[...sleeve,22.9],8,1.137,1.163,.95);
  if(left){
    skin.lobe([-72,-61,9,22],[-54,-41,-3,23],7)
      .lobe([-52,-42,-7,22],[-49,-5,-16,16],8,1.081,1.243,1.162)
      .lobe([-49,-40,-18,18],[-34,-16,-23,14],8,.98,1.423,.971);
    for(let i=0;i<4;i++){
      const y=8-i*18.363,d=3.12*Math.abs(1.2-i),r=i===3?8.673:9.489;
      skin.finger([[-48,y-4,-23,r+2.03],[-22,y,-26,r+1.12],[12-d,y+1,-25,r],
        [31-d,y,-17,r+.123],[37-d,y-1,-1,r-.494],[33-d,y-2,12,r-.853],[23-d,y-2,20,r-1.153]],
        [.461,.055,1],5.421);
    }
    skin.finger([[-61,-49,14,14.758],[-48,-32,23,14],[-37,-15,25,12.737],
      [-25,-8,26,12.063],[-13,-5,25.3,11.38],[-6,-4,24.47,10.036]],[.05,.212,1],6.893);
  }else if(pose==='pinch'){
    skin.lobe([96,-39,19,21],[74,-25,3,24.216],7,1.136,1.49,.879)
      .lobe([73,-43,-4,16],[70,2,-9,14],7,1.156,1.081,1.217)
      .lobe([82,-28,13,16.438],[49,-19,18,14.357],7,1,1.147,.942);
    skin.finger([[78,4,-7,11.54],[61,12,-16,11.09],[39,15,-18,10.126],[19,10,-16,9.961],
      [4,3,-13.7,9.154],[-5.7,-.5,-13.2,8.917],[-10,-2,-12.47,8.238]],[-.538,.039,-1],5.13);
    for(let i=0;i<3;i++){
      const y=-11.7-18.023*i,r=9.514-i*.553;
      skin.finger([[74,y,-10,r+1.776],[53,y+7,-23,r+1.208],[32,y+4,-28,r+.891],
        [20+3*i,y-3,-22,r+.219],[23+3*i,y-8,-10,r-.317],[36,y-9,-7,r-.701],[47,y-8,-9,r-1.019]],
        [.4,.023,1],4.387);
    }
    skin.finger([[88,-41,18,13.619],[63,-33,22,12.953],[44,-20,22,12.633],[25,-9,19,12.176],
      [10,-4,16,11.677],[0,-3,14.9,10.913],[-7,-3,14.36,10.11]],[0,.417,1],6.983);
  }else{
    skin.lobe([76,-77,17,22],[52,-54,5,21],7,1.213,1.371,1.031)
      .lobe([51,-68,-5,18],[45,-26,-6,16],7,1.122,1.068,1.149)
      .lobe([59,-63,12,16],[54,-36,12,13],6);
    for(let i=0;i<4;i++){
      const y=-18-i*17.454,r=9.682-i*.511;
      skin.finger([[53,y-8,-9,r+2.275],[39,y,-19,r+1.119],[17,y+2,-19,r+.721],
        [-6,y,-17,r+.163],[-12,y,-7,r-.126],[-8,y-2,8,r-.395],[6,y-2,15,r-.911],[14,y-4,14,r-1.162]],
        [.103,.14,1],4.97);
    }
  }
  skin.finish(root,m,'Prop grip');
  const rows=[[-10,28],[-7,37],[-4,42],[4,42],[11,40],[16,42],[21,47],[27,51],[32,50],[39,46],[55,52],[64,56],[84,52],[102,61],[126,58],[175,63],[234,66],[290,67]];
  const jacket=(u,i,r=0)=>{
    const [z,w]=rows[i],a=u*TAU;
    const l=w+r+(1.6*Math.cos(7*a-z*.071)+.5*Math.sin(5*a+z*.077))*smooth(11,72,z);
    return new V(l*Math.cos(a),l*Math.sin(a),z+1.6*Math.sin(a*3+z*.051)).applyQuaternion(orient).add(forearm).multiplyScalar(.001).toArray();
  };
  b.panel(m.cloth,27,rows.length-1,(u,v)=>jacket(u,Math.round(v*(rows.length-1))));
  for(let i of [1,4,6,8])b.curve(i===6?m.seam:m.cuff,24,u=>jacket(u,i,1.2),i===6?.00085:.0013,5);
  const sleeves=b.finish(root,'Jacket',false,false);
  root.userData.handAnchor=forearm.clone().multiplyScalar(.001);
  root.userData.setSleeve=visible=>{for(let obj of sleeves)obj.visible=visible};
  let thumb;
  if(pose==='grip'){
    thumb=group(root,'Lighter thumb');thumb.position.set(.058,-.052,.011);
    const sculpt=new Sculpt('strike',1.293);
    sculpt.finger([[6,-4,1,14.62],[1,8,7,14.318],[-8,25,11,13.615],[-20,42,11,12.84],
      [-29,53,6,12.214],[-37,54,1,11.73],[-42,53,-2,10.94]],[-.042,.737,1],7.04);
    sculpt.finish(thumb,m,'Striker');
  }
  return {root,thumb};
}
function makeLighter(parent,m){
  const root=group(parent,'Lighter'),b=new Batch();
  b.box(m.white,[.0126,-.0449,0],[.0248,.066,.013],.00448,null,0x24516b,4);
  b.box(m.white,[.0126,-.0778,0],[.0231,.002,.012],.00081,null,0x11151c);
  b.box(m.metal,[.0126,-.0129,0],[.0253,.0036,.0136],.00116,null,0x7d7772);
  b.box(m.metal,[.0034,-.006,0],[.0134,.014,.0139],.0024,null,0xb7b9ba,3);
  b.box(m.white,[.021,-.006,0],[.011,.0081,.011],.0021,null,0xb12316,2);
  b.cylinder(m.metal,[.0138,-.0009,0],'z',.0053,.011,18,0x494647);
  for(let i=0;i<16;i++){
    const a=TAU*i/16;
    b.box(m.metal,[.0138+.00535*Math.cos(a),-.0009+.00535*Math.sin(a),0],[.00082,.00082,.009],0,[0,0,a],0x858784);
  }
  for(let s of [-1,1]){
    b.disc(m.metal,[.0138,-.0009,s*.00567],'z',.0021,s,10,0x959391);
    for(let i=0;i<3;i++)b.disc(m.white,[.0001+i*.00323,-.0048,s*.00711],'z',.00111,s,10,0x171719);
  }
  b.finish(root,'Igniter',false,false);
  const grip=makeGrip(root,m,'grip'),flame=group(root,'Flame');
  // Two nested teardrops. The blue base stays stationary at the gas jet.
  const path=[[0,.0013,0x2759fa],[.002,.0028,0x428afa],[.004,.0031,0xc3eeff],[.007,.00354,0xfffc8c],[.012,.0033,0xffeb73],[.016,.0024,0xffbc22],[.022,.00124,0xff7017],[.027,.00004,0xff3308]];
  for(let i=0;i<path.length-1;i++){
    const [y0,r0,c0]=path[i],[y1,r1,c1]=path[i+1];
    b.panel(m.flame,12,1,(u,v)=>{
      const h=mix(y0,y1,v),r=mix(r0,r1,v);
      return [.001+.055*h+r*Math.cos(TAU*u),h,-r*Math.sin(TAU*u)];
    },false,new T.Color(c0).lerp(new T.Color(c1),.47));
  }
  b.finish(flame,'Fire',false,false);
  return {root,flame,thumb:grip.thumb};
}
function makeCigarette(parent,m){
  const root=group(parent,'Cigarette'),b=new Batch();
  // +Y points from the end of the filter to the lit tip.
  b.lathe(m.cork,[0,0,0],'y',28,[[0,R,.87],[FILT,R,1]]);
  b.disc(m.white,[0,0,0],'y',R,-1,22,0xe3d7c6);
  b.ring(m.metal,[0,FILT-.0018,0],'y',R,.00027,25,6,0xc99454);
  b.ring(m.white,[0,FILT-.003,0],'y',R,.00017,25,6,0xf2e5b6);
  const cork=b.finish(root,'Cork',false,false);
  const paper=group(root,'Burn length');paper.position.y=FILT-.00012;
  b.lathe(m.paper,[0,0,0],'y',28,[[0,R,.899],[PAPER*.22,R,1],[PAPER*.978,R,.973],[PAPER,R,.817]]);
  b.disc(m.white,[0,PAPER,0],'y',R,1,18,0x72482f);
  b.finish(paper,'Paper',false,false);
  const ember=group(root,'Ember');
  function rough(mat,slices,rows,fn){
    b.panel(mat,slices,rows,(u,v)=>{
      const a=u*TAU,[y,r]=fn(a,v),rand=Math.sin(a*7+v*9.41)*Math.cos(a*11-v*15.3);
      return [r*Math.cos(a),y,-r*Math.sin(a),.742+.254*rand];
    });
  }
  rough(m.ash,36,3,(a,v)=>[-.0021+v*.00163+.00048*Math.sin(a*6),R+.00009]);
  rough(m.coal,32,5,(a,v)=>[-.0015+v*.00324+.00033*Math.sin(a*6),R+.00023*Math.sin(a*8+v*7)]);
  b.disc(m.coal,[0,.00162,0],'y',R*.944,1,22);
  b.finish(ember,'Coal',false,false);
  const ash=group(ember,'Ash');ash.position.y=.00087;
  rough(m.ash,40,12,(a,v)=>[
    v*.00814+v*.00077*Math.sin(6*a+v*3),
    R-.00028-.00052*v+.00061*Math.sin(a*5+v*13.4)*Math.cos(a*8-v*5.2)
  ]);
  b.disc(m.ash,[0,.00803,0],'y',R*.903,1,24);
  b.finish(ash,'Cinder',false,false);
  return {root,paper,ember,ash,trim:cork.filter(o=>o.material!==m.cork)};
}
function hazeTexture(){
  // Soft-edged turbulent sprite, procedurally seeded and rotated for each puff.
  return canvasMap(128,128,(g,w,h)=>{
    const im=g.createImageData(w,h);
    const hash=(x,y)=>{const a=Math.sin(x*11.85+y*71.73)*43758.611;return a-Math.floor(a)};
    const noise=(x,y)=>{
      const a=Math.floor(x),b=Math.floor(y),u=smooth(0,1,x-a),v=smooth(0,1,y-b);
      return mix(mix(hash(a,b),hash(a+1,b),u),mix(hash(a,b+1),hash(a+1,b+1),u),v);
    };
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=2*i/w-1,y=2*j/h-1;
      const n=.514*noise(4*x,4*y)+.324*noise(x*8-3,y*8)+.162*noise(22*x,22*y);
      const opacity=clamp(1.74*n-.23)*smooth(1,.125,Math.hypot(x,y));
      im.data.set([226,235,255,255*opacity],(i+j*w)*4);
    }
    g.putImageData(im,0,0);
  });
}
function glowMap(){
  return canvasMap(64,64,g=>{
    const f=g.createRadialGradient(32,32,0,32,32,32);
    f.addColorStop(0,'#ffd289e6');f.addColorStop(.21,'#ff912a99');f.addColorStop(.47,'#ff56084a');f.addColorStop(1,'#ff360000');
    g.fillStyle=f;g.fillRect(0,0,64,64);
  });
}
// A single dynamic mesh per particle family. Per-vertex alpha avoids toggling
// materials when a particle fades. No new GPU allocations during a trip.
function quads(parent,name,capacity,material){
  const geo=new T.BufferGeometry(),indices=[];
  const xyz=new T.BufferAttribute(new Float32Array(12*capacity),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(16*capacity),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(8*capacity),2);
  for(let i=0;i<capacity;i++){
    const j=i*4;
    indices.push(j,j+1,j+2,j+2,j+3,j);
    uv.setXY(j,0,0);uv.setXY(j+1,1,0);uv.setXY(j+2,1,1);uv.setXY(j+3,0,1);
  }
  geo.setAttribute('position',xyz);geo.setAttribute('color',rgba);geo.setAttribute('uv',uv);geo.setIndex(indices);
  const mesh=new T.Mesh(geo,material);parent.add(mesh);mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=381;
  let index=0;
  function paint(x,y,z,r,aspect,a,luma,alpha){
    if(index>=capacity)return;
    const c=r*Math.cos(a),s=r*Math.sin(a),j=4*index++;
    xyz.setXYZ(j,x-c+s*aspect,y-s-c*aspect,z);xyz.setXYZ(j+1,x+c+s*aspect,y+s-c*aspect,z);
    xyz.setXYZ(j+2,x+c-s*aspect,y+s+c*aspect,z);xyz.setXYZ(j+3,x-c-s*aspect,y-s+c*aspect,z);
    for(let k=j;k<j+4;k++)rgba.setXYZW(k,luma,luma,luma,alpha);
  }
  function flush(){
    geo.setDrawRange(0,index*6);mesh.visible=index>0;
    if(index){xyz.needsUpdate=true;rgba.needsUpdate=true}index=0;
  }
  flush();return {paint,flush};
}
function makeClouds(parent){
  const soft=quads(parent,'Smoke',144,unlit(0xffffff,{transparent:true,map:hazeTexture(),depthWrite:false,toneMapped:false}));
  const hard=quads(parent,'Falling ash',24,unlit(0xffffff,{transparent:true,depthWrite:false}));
  const lit=quads(parent,'Warm light',4,unlit(0xffffff,{transparent:true,map:glowMap(),blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  // Particles are advanced in the previous eye pose then reprojected in the
  // new one. Looking to the side leaves the previous puff over the dashboard.
  const slots=Array.from({length:164},()=>({p:new V(),v:new V(),t:0,life:0}));
  let tail=0,nextWisp=0,nextBreath=0,seed=1546858;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  const rotation=new Q(),drift=new V();
  function spawn(kind,p,plume){
    const q=slots[tail];tail=(tail+1)%slots.length;
    q.p.copy(p);q.t=0;q.kind=kind;q.seed=rand();q.spin=TAU*rand();
    const r=rand()-.5;
    q.plume=plume;
    if(kind===0){
      q.v.set(.013+r*.026,.057+rand()*.035,-.009-.013*rand());q.life=1.48+rand()*.662;
    }else if(plume){
      // A few wider, longer rolls on the final breath. Same atlas, slots
      // and draw as the close wisps. They stay in space as the eye passes.
      q.v.set(.105+r*.24,.17+rand()*.16,-.87-rand()*.39).add(drift);
      q.life=3.1+rand()*.68;
    }else if(kind===1){
      q.v.set(.102+r*.107,.062+rand()*.078,-.163-rand()*.172);q.life=1.533+rand()*.626;
    }else{
      q.v.set(.088*r,-.008-rand()*.025,-rand()*.041);q.life=.396+rand()*.157;
    }
  }
  function clear(){
    tail=0;nextWisp=0;nextBreath=0;
    for(const q of slots){q.life=0;q.plume=null}
    soft.flush();hard.flush();lit.flush();
  }
  function update(dt,transform,tip,source,heat,flame,exhale,fall,t,winter,plume,view){
    rotation.setFromRotationMatrix(transform);
    for(let i=0;i<slots.length;i++){
      const q=slots[(tail+i)%slots.length];
      if(q.t>=q.life)continue;
      q.t+=dt;
      if(q.t>=q.life)continue;
      const u=q.t/q.life,phase=q.spin;
      q.p.applyMatrix4(transform);q.v.applyQuaternion(rotation);
      if(q.kind===2)q.v.y-=2.02*dt;
      else{
        const damping=Math.exp(-dt*(q.plume?.55:q.kind===1?1.26:.36));q.v.multiplyScalar(damping);
        q.v.y+=dt*(q.kind===1?.108:.036);
        q.v.x+=dt*(.036+.077*Math.sin(t*5+q.p.y*19.1));
      }
      q.p.addScaledVector(q.v,dt);
      const {x,y,z}=q.p;
      if(z>-.035)continue;
      if(q.kind===0){
        const r=.00245+u*.026;
        const alpha=.184*smooth(0,.068,u)*smooth(1,.128,u);
        soft.paint(x+Math.sin(15*u+t*4)*r*.495,y,z,r,1.58,phase+2*u,1,alpha);
      }else if(q.plume){
        // Feather each sprite before the near plane and bound overdraw.
        const r=Math.min(-z*.76,.014+(.23+.086*q.seed)*q.t);
        const alpha=.38*smooth(0,.35,q.t)*smooth(1,.63,u)*smooth(.09,.46,-z);
        if(alpha>0)soft.paint(x,y,z,r,1.12,phase-.74*q.t,.89-.67*q.plume.night,alpha);
      }else if(q.kind===1){
        const r=.011+.089*u+.029*q.seed*u;
        const alpha=(winter?.148:.114)*smooth(0,.134,u)*smooth(1,.216,u);
        soft.paint(x,y,z,r,1.15,phase-2*u,.97,alpha);
      }else hard.paint(x,y,z,.00029+.00083*q.seed,1.3,phase+8*u,.129+.36*q.seed,smooth(1,.46,u));
    }
    if(heat>0){
      nextWisp+=dt;
      while(nextWisp>=.027){spawn(0,tip);nextWisp-=.027}
      lit.paint(tip.x,tip.y,tip.z+.0034,.0096+.0073*heat,1,0,1,clamp(heat*.46));
    }
    if(exhale&&(!plume||source.z<.48)){
      nextBreath+=dt*exhale;
      // The breeze carries some of the breath lakeward even when the
      // player is turning back from a side glance. Fewer, broader quads.
      if(plume){
        drift.copy(plume.forward).transformDirection(view);
        drift.z+=1;drift.multiplyScalar(.7);
      }
      const interval=plume?.076:.0173;
      while(nextBreath>=interval){spawn(1,source,plume);nextBreath-=interval}
    }
    if(fall)for(let k=0;k<8;k++)spawn(2,tip);
    if(flame)lit.paint(tip.x,tip.y-.008,tip.z+.005,.022,1.36,0,1,flame*.684);
    soft.flush();hard.flush();lit.flush();
  }
  return {update,clear};
}
// Bend only the two distal pads (including nails) of the existing pinch.
// Cache the resting vertices once, so seeking, pause and reuse never accumulate
// a displacement. The driving pose is always the original closed mesh.
function makeLuckyGrip(hand){
  const pads=[];
  hand.getObjectByName('Prop grip').traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position,keys=[];
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const weight=smooth(.032,.012,Math.hypot(x+.004,y))*clamp(z/.003,-1,1);
      if(weight)keys.push(i,z,.0042*weight);
    }
    pads.push({p,keys});
  });
  const cuff=hand.children.filter(o=>o.name==='Jacket'),pivot=hand.userData.handAnchor;
  const bend=new V(.8,.52,.24).normalize();
  let last=0,previous=0;
  return (spread,flex=0)=>{
    if(flex!==previous)for(const mesh of cuff){
      mesh.quaternion.setFromAxisAngle(bend,-.68*flex);
      mesh.position.copy(pivot).applyQuaternion(mesh.quaternion).negate().add(pivot);
    }
    previous=flex;
    if(last===spread)return;
    for(const {p,keys} of pads){
      for(let j=0;j<keys.length;j+=3)p.setZ(keys[j],keys[j+1]+spread*keys[j+2]);
      p.needsUpdate=true;
    }
    last=spread;
  };
}
function makeProps(frame){
  const m=makeMaterials(),pack=makePack(frame,m);
  const leftGrip=makeGrip(pack.root,m,'packet').root;
  const lighter=makeLighter(frame,m),pinch=makeGrip(frame,m,'pinch').root;
  const lightGrip=lighter.root.getObjectByName('grip hand');
  const targets=[null,null],joints=[new V(),new V()],inverse=new T.Matrix4();
  const cig=makeCigarette(frame,m),clouds=makeClouds(frame);
  function attachGrip(index,node,enabled){
    targets[index]=null;
    if(!node)return;
    node.userData.setSleeve(!enabled);
    if(!enabled)return;
    node.updateWorldMatrix(true,false);
    targets[index]=joints[index].copy(node.userData.handAnchor).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
  }
  const position=new V(),mouth=new V(),source=new V(),tip=new V(),axis=new V(),aim=new V(),grasp=new V();
  const packed=new Q(),finish=new Q(),rotation=new Q();
  const wrist=new V(),offset=new V(),turn=new Q(),roll=new Q().setFromAxisAngle(new V(0,0,1),.98);
  let grip,drawingLucky=false;
  function drawLucky(t,w,count,aspect){
    const lift=smooth(.008,.59,t),open=smooth(.28,.675,t)*(1-smooth(1.724,1.94,t));
    const snap=smooth(.68,.824,t)*(1-smooth(.824,.997,t));
    const rise=smooth(.794,.959,t),pull=smooth(1.234,1.626,t),carry=smooth(1.635,2.273,t);
    const lower=smooth(1.635,2.214,t),back=1-lift;
    const packet=pack.root;
    pack.lid.rotation.x=-2.67*open;
    // Let the folded lip flex over the front row, keeping the rear seam
    // pinned. The two embossed rings sit flush while between other filters.
    const swing=-pack.lid.rotation.x;
    pack.lid.scale.z=1+.14*smooth(0,.31,swing)*(1-smooth(.66,1.12,swing));
    const trim=.96+.04*smooth(.6,.9,pull);
    for(const mesh of cig.trim)mesh.scale.set(trim,1,trim);
    pack.filters.count=count;
    pack.lucky.visible=false;
    // Pivot about the packet hand's wrist. One upstroke, then brake and
    // recover as the tobacco end slides out under its own momentum.
    packet.position.set(-.031-.026*w-.059*back,-.092-.214*back,-.267+.055*back);
    packet.rotation.set(.31-.13*back,.24-.09*back,-.268+.21*back);
    wrist.set(-.071,-.07,.009);
    packet.position.add(offset.copy(wrist).applyQuaternion(packet.quaternion));
    packet.rotation.x+=.105*snap;
    packet.rotation.z+=.141*snap;
    packet.position.sub(offset.copy(wrist).applyQuaternion(packet.quaternion));
    packet.position.addScaledVector(aim.copy(up).applyQuaternion(packet.quaternion),.022*snap);

    // Up is filter -> tobacco. Keep the two axes coincident all the way
    // past the tallest neighbouring filter. Lower the case independently
    // only after the filter has cleared it.
    const length=PAPER+FILT;
    position.copy(seats[0]);
    position.y+=length*(rise/3-1)+.068*pull;
    position.applyQuaternion(packet.quaternion).add(packet.position);
    rotation.copy(packet.quaternion).slerp(finish,carry);
    position.lerp(mouth,carry);
    position.x+=.025*Math.sin(PI*carry);position.y+=.019*Math.sin(PI*carry);
    packet.position.x-=.081*lower;packet.position.y-=.231*lower;packet.position.z+=.038*lower;
    packet.rotation.x-=.24*lower;packet.rotation.z+=.32*lower;

    // Measured pad centres straddle the paper 8–10 mm from the tobacco
    // end. Twist about that same axis, never about the hidden filter.
    const reach=1-smooth(.717,1.138,t),leave=smooth(2.346,2.8,t);
    const release=smooth(2.28,2.39,t);
    grip??=makeLuckyGrip(pinch);
    grip(1-smooth(1.107,1.212,t)+release,1-carry);
    const angle=mix(.28-.24*smooth(2.12,3.55,aspect),.66-.27*w,carry);
    turn.setFromAxisAngle(up,angle).premultiply(rotation);
    pinch.quaternion.copy(turn).multiply(roll);
    pinch.position.set(.001814,length-.0048,-.000095).applyQuaternion(turn).add(position);
    pinch.position.x+=.31*reach+.154*leave;
    pinch.position.y+=-.271*reach+.139*Math.sin(PI*reach)-.215*leave;
    pinch.position.z+=.046*reach-.083*leave;
  }
  const carToEye=new T.Matrix4(),twist=new Q(),eyeTurn=new Q(),flightAxis=new V();
  // Once loose, the cigarette moves in the car frame, independently of the
  // driver's head bob, collision shake and view direction. Its centre falls
  // under gravity and is deflected by the steering wheel towards the footwell.
  function loose(smoke,bump,t,position,rotation){
    const len=.5*(FILT+PAPER*Math.max(.052,smoke.remaining));
    if(!bump.origin){
      eyeTurn.setFromRotationMatrix(smoke.frame.matrix);
      bump.origin=new V(0,len,0).applyQuaternion(rotation).add(position).applyMatrix4(smoke.frame.matrix);
      bump.orientation=rotation.clone().premultiply(eyeTurn);
      bump.tumble=new V(-.632,bump.sign*.415,.69).normalize();
    }
    const charge=bump.force;
    const vz=.963+.597*charge,vx=bump.sign*(.239+.416*charge);
    const toRim=clamp((bump.origin.z+.178)/vz,.037,.353);
    const contact=Math.abs(bump.origin.x+vx*toRim+.351)<.203;
    const strike=contact?Math.max(0,t-toRim):0;
    position.copy(bump.origin);
    position.x+=vx*t+bump.sign*.193*strike;
    position.y+=(.394+.231*charge)*t-4.905*t*t;
    position.z-=vz*(t-strike)-.377*strike;
    twist.setFromAxisAngle(bump.tumble,(8.93+6.6*charge)*t-6*strike);
    rotation.copy(bump.orientation).premultiply(twist);
    carToEye.copy(smoke.frame.matrix).invert();
    position.applyMatrix4(carToEye);
    rotation.premultiply(eyeTurn.setFromRotationMatrix(carToEye));
    position.addScaledVector(flightAxis.copy(up).applyQuaternion(rotation),-len);
  }
  // Keep the tip outside the instruments in a normal driving view, with a
  // narrower pose for a portrait phone. Props stay on the near side of the wheel.
  function pose(smoke,dt,transform,winter){
    const {remaining,age,count,camera}=smoke;
    const bump=smoke.fall,flight=bump?smoke.elapsed:0;
    const phase=bump?.phase??smoke.phase,t=bump?.time??smoke.elapsed;
    const recoil=smoke.jolt*(bump?.force??1);
    const take=phase==='pack',light=phase==='light',ending=phase==='finish';
    const puff=phase==='puff'?Math.sin(PI*clamp(t/duration(phase,smoke.cinematicSlow,smoke.sound.finalBreath))):0;
    const breathe=!bump&&phase==='exhale'?Math.sin(PI*clamp((t-.05)/(smoke.cinematicSlow?(smoke.sound.finalBreath?7.6:3.8):1.44))):0;
    const w=clamp((camera.aspect-.42)/.92),fy=Math.tan(camera.fov*PI/360);
    const yaw=.129*Math.sin(age*.912)*.054;
    const reserve=take&&!!smoke.luckyInHand;
    const settle=light?1-smooth(.021,.573,t):reserve?1:0;
    mouth.set(.008+.018*w+yaw*.17,-.085*fy*1.059+.00093*Math.sin(age*3.4),-.085+.0028*puff);
    // Reproject the seated eye origin into the departing camera's frame.
    // All parts of the cigarette, including ash, glow and emission points,
    // inherit that offset together. Never scale or fade away the prop.
    if(smoke.cinematicPlume)mouth.add(aim.copy(smoke.cinematicPlume.origin).applyMatrix4(camera.matrixWorldInverse));
    axis.set(.364+.345*w+yaw,.209+.091*puff+.012*Math.sin(2.93*age)+settle*.034,-.714-.239*(1-w)).normalize();
    finish.setFromUnitVectors(up,axis);
    position.copy(mouth);rotation.copy(finish);
    const drop=ending?smooth(.318,1.116,t):0;
    pack.root.visible=take&&t<2.235;
    pinch.visible=take&&t>.532||ending;
    lighter.root.visible=light;
    let left=false,right=false;
    if(reserve!==drawingLucky){
      drawingLucky=reserve;
      pack.slot(reserve);
      leftGrip.position.y=reserve?-.008:0;
      if(!reserve){
        grip(0);
        pack.lid.scale.z=1;
        for(const mesh of cig.trim)mesh.scale.set(1,1,1);
      }
    }
    if(reserve){
      drawLucky(t,w,count,camera.aspect);
      left=t<2.217;right=t>.555;
    }else if(take){
      const lift=smooth(.008,.646,t),lower=smooth(1.621,2.211,t);
      const open=smooth(.375,.941,t)*(1-smooth(1.671,1.993,t));
      const picked=smooth(1.213,1.774,t),carry=smooth(1.57,2.282,t);
      const back=1-lift+lower;
      pack.root.position.set(-.059-.036*w-.061*back,-.092-.194*back+.006*Math.sin(3*t),-.272+.054*back);
      pack.root.rotation.set(.19+.186*open+.114*back,.207+.095*lift,.143-.151*back);
      pack.lid.rotation.x=-open*2.176;
      pack.filters.count=Math.max(0,count-(smoke.lucky?1:0));
      pack.lucky.visible=!!smoke.lucky;
      packed.setFromAxisAngle(new V(1,0,0),PI).premultiply(pack.root.quaternion);
      position.copy(seats[smoke.drawSlot]||seats[0]);
      position.applyQuaternion(pack.root.quaternion).add(pack.root.position);
      // Pull the whole length clear of the foil before tilting to the mouth.
      position.addScaledVector(aim.copy(up).applyQuaternion(pack.root.quaternion),.099*picked);
      position.x+=.0064*picked;
      position.lerp(mouth,carry);
      position.x+=.012*Math.sin(PI*carry);position.y+=.023*Math.sin(PI*carry);
      rotation.copy(packed).slerp(finish,smooth(1.635,2.216,t));
      const reach=1-smooth(.623,1.155,t),leave=smooth(2.286,2.764,t);
      pinch.rotation.set(.124-.251*carry,-.142+.895*carry,.247*reach-.27*leave);
      grasp.copy(up).applyQuaternion(rotation).multiplyScalar(.0089).add(position);
      pinch.position.copy(grasp);
      pinch.position.x+=reach*.274+.153*leave;
      pinch.position.y+=-.157*reach-.125*leave+.064*Math.sin(PI*reach);
      pinch.position.z+=.043*reach-.077*leave;
      left=t<2.217;right=t>.555;
    }
    if(ending){
      const reach=1-smooth(0,.347,t);
      position.x+=drop*(.081+.046*w);position.y-=.162*drop;
      position.z-=.067*drop;
      rotation.slerp(packed.setFromUnitVectors(up,aim.set(.348,-.634,-.791).normalize()),drop);
      pinch.rotation.set(-.151,.714*(1-drop),-.064+drop*.52);
      pinch.position.copy(up).applyQuaternion(rotation).multiplyScalar(.014).add(position);
      pinch.position.x+=.144*reach;pinch.position.y-=.106*reach;pinch.position.z-=.071*reach;
      right=true;
    }
    const started=light?smooth(.722,.968,t):take?0:1;
    const flame=light&&!bump?smooth(.524,.617,t)*(1-smooth(1.136,1.262,t)):0;
    const quench=bump?1-smooth(.205,.497,flight):1-smooth(.256,.698,ending?t:0);
    const intensity=(.426+.092*Math.sin(age*11)+.041*Math.sin(age*37)+1.744*puff+.895*flame)*started*quench;
    const consumed=(1-remaining)*7.3;
    const ash=consumed-Math.floor(consumed);
    const fall=bump?started>.049&&!bump.ash:smoke.shed<Math.floor(consumed)||ending&&smoke.shed<8&&t>.401;
    if(fall)smoke.shed=ending?8:Math.floor(consumed);
    cig.root.visible=!bump||flight<.496;
    if(bump){
      bump.ash=true;
      loose(smoke,bump,flight,position,rotation);
    }
    cig.root.position.copy(position);cig.root.quaternion.copy(rotation);
    cig.paper.scale.y=Math.max(.052,remaining);
    cig.ember.position.y=FILT+PAPER*cig.paper.scale.y;
    cig.ember.visible=started>.02;cig.ash.scale.y=.063+ash;
    m.coal.emissiveIntensity=intensity*2.57;
    tip.copy(up).applyQuaternion(rotation).multiplyScalar(cig.ember.position.y+.00042).add(position);
    if(light){
      right=true;
      const approach=1-smooth(0,.597,t),away=smooth(1.212,1.852,t);
      const hide=approach+away,flick=smooth(.384,.587,t)*(1-smooth(1.166,1.391,t));
      // One deliberate thumb strike. The wrist then rests, following the breathing mouth.
      const strike=smooth(.37,.515,t)*(1-smooth(.53,.73,t));
      const width=1+.088*Math.sin(t*68)+.061*Math.sin(t*127);
      // The lighter stays in the driver's fist when the cigarette is knocked free.
      if(bump)bump.tip??=tip.clone();
      lighter.root.position.copy(bump?.tip??tip);
      lighter.root.position.x+=.0032+hide*(.057+.063*w);
      lighter.root.position.y-=.0197+.139*hide+.003*Math.sin(t*9.23)*approach;
      lighter.root.position.z-=.0058+.036*hide;
      lighter.root.rotation.set(.126*hide,.371,.126+.032*strike-.213*hide);
      lighter.thumb.rotation.z=.208*flick-.024;
      lighter.flame.visible=flame>.001;
      // The flame flutters about its core. Its visual flicker never drives the physical hand.
      lighter.flame.rotation.z=-.053;
      lighter.flame.scale.set(width,flame,1.08-.08*Math.cos(t*52));
      lighter.flame.position.set(.002*(1-width),0,0).applyQuaternion(lighter.flame.quaternion);
      if(!bump){
        // A fixed physical contact on the burner, independent of animated flame geometry.
        offset.set(.002,.018,0).applyQuaternion(lighter.flame.quaternion)
          .applyQuaternion(lighter.root.quaternion);
        lighter.root.position.lerp(aim.copy(tip).sub(offset),smooth(.39,.65,t)*(1-smooth(1.13,1.4,t)));
      }
    }
    if(bump){
      const lower=smooth(.076,.389,flight),sign=bump.sign;
      for(const token of [pack.root,pinch,lighter.root]){
        if(!token.visible)continue;
        token.position.x+=sign*.036*recoil+(token===pack.root?-.038:.059)*lower;
        token.position.y+=.024*recoil-.254*lower;
        token.position.z-=.051*recoil+.031*lower;
        token.rotation.z+=.397*recoil*sign;
        token.visible=flight<.394;
      }
      if(flight>.326)left=right=false;
    }
    source.copy(mouth);source.x-=.014;source.y+=.004;
    clouds.update(dt,transform,tip,source,intensity,flame,breathe,fall,age,winter,smoke.cinematicPlume,camera.matrixWorldInverse);
    // Let go and draw the arm towards the driver's lap before the prop
    // enters frame. Hands return in reverse order as the objects are stowed.
    const leftMotion=take?smooth(0,.286,t)*(1-smooth(2.084,2.387,t)):0;
    const rightMotion=take?smooth(.338,.624,t):light?1-smooth(1.639,1.899,t):
      ending?smooth(0,.181,t)*(1-smooth(.948,1.209,t)):0;
    const recover=bump?1-smooth(.259,.603,flight):1;
    const d=smoke.driver??=smoke.car.root.getObjectByName('Driver');
    const attach=d?.visible&&d.userData.articulated;
    if(attach){
      d.updateWorldMatrix(true,false);
      inverse.copy(d.matrixWorld).invert();
    }
    attachGrip(0,pack.root.visible?leftGrip:null,attach);
    attachGrip(1,lighter.root.visible?lightGrip:pinch.visible?pinch:null,attach);
    smoke.hold(left,right,leftMotion*recover,rightMotion*recover,targets);
  }
  // Nothing burns underwater. Only the unlit props travel through the eye frame:
  // the right hand places the cigarette, withdraws, then brings the inert lighter.
  function wetPose(t,camera){
    const w=clamp((camera.aspect-.42)/.92),fy=Math.tan(camera.fov*PI/360);
    const down=1-smooth(0,.54,t)+smooth(1.95,2.52,t);
    const away=smooth(.55,.79,t)*(1-smooth(1.67,1.93,t));
    const lower=1-smooth(.79,1.11,t)+smooth(1.43,1.7,t);
    pack.root.visible=false;cig.root.visible=true;cig.ember.visible=false;cig.paper.scale.y=1;
    cig.trim.forEach(o=>o.scale.set(1,1,1));m.coal.emissiveIntensity=0;
    axis.set(.364+.345*w,.209,-.714-.239*(1-w)).normalize();
    rotation.setFromUnitVectors(up,axis);
    position.set(.008+.018*w+.064*down,-.085*fy*1.059-.235*down,-.085-.068*down);
    cig.root.position.copy(position);cig.root.quaternion.copy(rotation);
    tip.copy(axis).multiplyScalar(FILT+PAPER).add(position);
    pinch.visible=t<.79||t>1.67;pinch.rotation.set(-.13,.62,-.13);
    pinch.position.copy(position).addScaledVector(axis,.013);
    pinch.position.x+=.12*away;pinch.position.y-=.23*away;pinch.position.z-=.051*away;
    lighter.root.visible=t>=.79&&t<=1.7;lighter.flame.visible=false;lighter.thumb.rotation.z=-.024;
    lighter.root.rotation.set(.12*lower,.37,.11-.21*lower);
    lighter.root.position.copy(tip);lighter.root.position.x+=.006+.073*lower;
    lighter.root.position.y-=.019+.21*lower;lighter.root.position.z-=.006+.036*lower;
    pinch.userData.setSleeve(true);lightGrip.userData.setSleeve(true);
  }
  return {pose,clouds,wetPose};
}

export class VehicleSmoke {
  constructor(scene,car,camera){
    this.car=car;this.camera=camera;
    this.frame=group(car.root,'Driver accessories');this.frame.matrixAutoUpdate=false;
    this.previous=new T.Matrix4();this.transform=new T.Matrix4();
    this.props=null;this.driver=null;this.borrowed=false;
    this.sound=new SmokeAudio();
    this.reset();
  }
  setAudio(audio){this.sound.setAudio(audio)}
  get canPuff(){return this.phase==='smoke'&&this.remaining>0}
  hold(left=false,right=false,leftMotion=0,rightMotion=0,targets=null){
    const active=!!(left||right||leftMotion||rightMotion);
    if(active||this.borrowed){
      this.driver??=this.car.root.getObjectByName('Driver');
      if(this.driver?.userData.gestures)this.driver.userData.hold(leftMotion,rightMotion,targets);
      else this.driver?.userData.hold?.(left,right);
    }
    this.borrowed=active;
  }
  stage(name){this.phase=name;this.elapsed=0}
  reset(){
    this.wetTime=null;this.sound.stop();this.sound.finalBreath=false;this.hold();this.frame.visible=false;this.props?.clouds.clear();
    this.cinematicPlume=null;
    this.fall=null;this.jolt=0;this.hitAge=1;this.hitSide=0;this.driver?.userData.recoil?.(0,0);this.driver?.userData.smoking?.(0,0);this.external=false;
    this.count=seats.length;this.remaining=0;this.shed=0;this.age=0;this.cinematicHold=false;this.cinematicHidden=false;this.cinematicSlow=false;this.lucky=true;this.luckyInHand=false;this.drawSlot=0;this.blockedLuckyAt=-Infinity;this.stage('idle');
  }
  get reservedOnly(){return this.lucky&&this.count===1}
  action(atFinalBench=false){
    if(this.disposed)return false;
    if(this.phase==='idle'&&this.count>0){
      const lucky=!!(atFinalBench&&this.cinematicSlow&&this.lucky);
      const normals=this.count-(this.lucky?1:0);
      if(!lucky&&normals<=0){
        const now=performance.now();if(now-this.blockedLuckyAt>6000){this.blockedLuckyAt=now;this.onLuckyBlocked?.()}
        return false
      }
      this.luckyInHand=lucky;this.drawSlot=lucky?0:normals;
      if(lucky)this.lucky=false;
      this.count--;this.shed=0;this.age=0;this.remaining=1;
      this.stage('pack');return true;
    }
    if(this.canPuff){this.stage('puff');return true}
    return false;
  }
  putOut(){
    if(this.disposed||!['smoke','puff','exhale'].includes(this.phase))return false;
    this.stage('finish');return true;
  }
  wetAttempt(){
    if(this.disposed||this.wetTime!==null||this.phase!=='idle'||this.count-(this.lucky?1:0)<=0)return false;
    this.wetTime=0;return true;
  }
  // Swimming interrupts extraction, ignition, drag or smoke without
  // touching the reserved last cigarette or creating another pack.
  extinguishWater(){
    if(this.disposed)return false;
    const active=this.phase!=='idle';this.wetTime=null;
    this.stage('idle');this.remaining=0;this.shed=0;this.fall=null;this.luckyInHand=false;
    this.cinematicHold=false;this.cinematicHidden=false;this.cinematicSlow=false;this.cinematicPlume=null;
    this.frame.visible=false;this.props?.clouds.clear();this.sound.stop();this.hold();
    this.driver?.userData.smoking?.(0,0);this.external=false;
    return active
  }
  // Only an explicit collision event can dislodge a cigarette. Neither
  // braking nor a missed physics frame can trigger it. action() reserved
  // one cigarette at pack opening, so dropping it must not debit another.
  impact(severity,side=0){
    if(this.disposed||this.phase==='idle'||this.phase==='drop'||!Number.isFinite(severity)||severity<4)return false;
    this.hitAge=0;this.hitSide=Math.sign(side)||0;
    this.hitForce=clamp((severity-3)/16,.246,1);
    if(severity<5.2)return false;
    this.fall={phase:this.phase,time:this.elapsed,force:this.hitForce,sign:this.hitSide||1};
    this.stage('drop');this.sound.stop();return true;
  }
  snapshot(){
    // An unresolved extraction is returned to the pack. Once the lighter
    // catches, a reload resumes normal smouldering without a free refill.
    const active=this.phase==='light'?this.elapsed>.722:['smoke','puff','exhale'].includes(this.phase);
    const returned=this.phase==='pack'||this.phase==='light'&&!active;
    return {count:this.count+(returned?1:0),phase:active?'smoke':'idle',remaining:active?this.remaining:0,lucky:this.lucky||!!(returned&&this.luckyInHand)};
  }
  restore(data){
    this.reset();
    if(!data||typeof data!=='object'||!Number.isFinite(data.count))return;
    this.count=clamp(Math.trunc(data.count),0,seats.length);
    // Older checkpoints have exactly their old count; migrate one existing
    // item when possible, never conjure a cigarette into an empty pack.
    this.lucky=this.count>0&&data.lucky!==false;
    if(!this.lucky)this.count=Math.min(this.count,seats.length-1);
    if(data.phase==='smoke'&&this.count<seats.length&&Number.isFinite(data.remaining)&&data.remaining>0){
      this.remaining=clamp(data.remaining);this.shed=Math.floor((1-this.remaining)*7.3);
      this.stage('smoke');
    }
  }
  // Integrate over phase boundaries, independent of render FPS and game time.
  advance(dt){
    while(dt>1e-8&&this.phase!=='idle'){
      const phase=this.phase,period=duration(phase,this.cinematicSlow,this.sound.finalBreath);
      const burn=phase==='smoke'||phase==='puff'||phase==='exhale';
      const rate=burn&&!this.cinematicHold?1/BURN_TIME+(phase==='puff'?PUFF/period:0):0;
      const end=rate?this.remaining/rate:Infinity;
      const step=Math.min(dt,Math.max(0,period-this.elapsed),end);
      this.elapsed+=step;this.age+=step;dt-=step;
      this.remaining=Math.max(0,this.remaining-step*rate);
      if(end<=step+1e-9){this.remaining=0;this.stage('finish');continue}
      if(this.elapsed+1e-8<period)break;
      if(phase==='finish'||phase==='drop'){this.stage('idle');this.remaining=0;this.fall=null}
      else this.stage(phase==='pack'?'light':phase==='puff'?'exhale':'smoke');
    }
  }
  update({dt=0,cockpit=false,winter=false,mirror=false}={}){
    if(this.disposed)return;
    const step=Number.isFinite(dt)?Math.max(dt,0):0;
    if(this.cinematicHidden){
      // The lens has left the cigarette, not the last breath. Keep this
      // existing procedural exhale alive at the same clock, without drawing
      // an offscreen prop or restarting the audio source at the cut.
      const last=this.cinematicSlow&&this.sound.finalBreath&&this.phase==='exhale';
      if(this.frame.visible){this.frame.visible=false;this.props?.clouds.clear();this.hold();if(!last)this.sound.stop()}
      if(last){this.advance(step);this.sound.update(this.phase,this.elapsed,step>0,this.cinematicSlow)}
      else this.sound.stop();
      return
    }
    this.advance(step);
    if(this.hitAge<.71||this.jolt){
      this.hitAge+=step;
      this.jolt=this.hitAge<.71?Math.sin(29*this.hitAge)*Math.exp(-6.793*this.hitAge):0;
      this.driver??=this.car.root.getObjectByName('Driver');
      this.driver?.userData.recoil?.(this.jolt*this.hitForce,this.hitSide);
    }
    const was=this.frame.visible;
    if(this.wetTime!==null){
      this.wetTime+=step;
      if(this.wetTime>=2.52||this.phase!=='idle'||!cockpit)this.wetTime=null;
    }
    this.frame.visible=!!cockpit&&!mirror&&(this.phase!=='idle'||this.wetTime!==null);
    this.sound.update(this.phase,this.elapsed,this.frame.visible&&step>0,this.cinematicSlow);
    // In a chase camera the cigarette is attached to the driver's actual lips,
    // never to the orbiting camera. The two instances share one burn clock.
    const exterior=!cockpit&&!mirror&&(
      this.phase==='smoke'||this.phase==='puff'||this.phase==='exhale'||
      this.phase==='light'&&this.elapsed>.684||this.phase==='finish'&&this.elapsed<.27
    );
    if(exterior||this.external){
      this.driver??=this.car.root.getObjectByName('Driver');
      this.driver?.userData.smoking?.(exterior?(this.phase==='puff'?1:.45):0,this.remaining);
      this.external=exterior;
    }
    if(!this.frame.visible){
      if(was)this.props?.clouds.clear();
      this.hold();return;
    }
    this.props??=makeProps(this.frame);
    this.car.root.updateWorldMatrix(true,false);this.camera.updateWorldMatrix(true,false);
    const M=this.frame.matrix;
    if(was)this.previous.copy(M);
    M.copy(this.car.root.matrixWorld).invert().multiply(this.camera.matrixWorld);
    this.frame.matrixWorldNeedsUpdate=true;
    if(was)this.transform.copy(M).invert().multiply(this.previous);else this.transform.identity();
    if(this.wetTime!==null)this.props.wetPose(this.wetTime,this.camera);
    else this.props.pose(this,Math.min(step,.125),this.transform,winter);
  }
  dispose(){
    if(this.disposed)return;
    this.reset();this.sound.setAudio(null);this.disposed=true;this.frame.removeFromParent();
    const seen=new Set(),release=v=>{if(v&&!seen.has(v)){seen.add(v);v.dispose?.()}};
    this.frame.traverse(o=>{
      if(!o.isMesh)return;
      release(o.geometry);release(o.material?.map);release(o.material?.bumpMap);release(o.material);
      if(o.isInstancedMesh)release(o);
    });
    this.frame.clear();this.props=null;this.driver=null;
  }
}
