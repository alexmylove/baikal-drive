// Private reference views from 2026 inform the geometry only.
// Street fixtures at the first controlled pedestrian crossing.
import * as T from 'three';
import {axis,at,raise,quadRoad,roadSign,boardTexture} from './mesh.js';
import {width,mix,rng} from './route.js';
import {quayCar} from './quay-parked.js';
import {birch,bush} from './verge.js';
import {retainingSection} from './quay-retaining.js';

const graphite=0x262727,coal=0x22252a,steel=0x696b69;
const pi=Math.PI;
function cable(m,a,z,sag,rad=.012,n=10){
 let prev=a;
 for(let k=1;k<=n;k++){
  const t=k/n,p=[mix(a[0],z[0],t),mix(a[1],z[1],t)-4*sag*t*(1-t),mix(a[2],z[2],t)];
  m.rod(prev,p,rad,graphite,3);prev=p
 }
}
function coil(b,p,x,y,z,diameter=.6){
 for(let turn=0;turn<2;turn++){
  const point=k=>at(p,x+Math.cos(k*pi/7)*diameter*.5,y+Math.sin(k*pi/7)*diameter*.53,z-turn*.043);
  for(let k=0;k<14;k++)b.rod(point(k),point(k+1),.027,graphite,3)
 }
}
function icon(kind){
 return boardTexture(96,96,c=>{
  c.lineWidth=9;c.fillStyle=c.strokeStyle='white';c.lineJoin=c.lineCap='round';
  function line(a,b,...rest){
   c.beginPath();c.moveTo(a,b);
   for(let j=0;j<rest.length;j+=2)c.lineTo(rest[j],rest[j+1]);
   c.stroke()
  }
  if(kind==='arrow'){line(77,49,22,49);line(42,27,19,49,42,71);return}
  c.beginPath();c.arc(49,20,8.5,0,pi*2);c.fill();
  if(kind==='walk'){
   line(49,34,41,57,25,79);line(41,57,59,65,66,79);
   line(27,55,33,40,49,34,64,49,74,50)
  }else{
   line(48,34,48,58);line(32,56,35,35,60,35,64,56);
   line(41,55,41,80);line(55,55,55,80)
  }
 })
}
// The crossing in front of the founders' monument uses both original
// signal posts. Its pedestrian heads face across, along the zebra.
export function foundersHeads(b,p,group,w){
 const lenses=[];
 for(const side of [-1,1]){
  const d=side>0?w.r+.54:w.l-1.6;
  const frame=axis(...at(p,d,0,.316),p.h+side*pi/2);
  b.metal.rod(at(p,d,2.434),at(frame,0,2.434),.04,steel,4);
  b.solid.box(frame,0,2.117,0,.34,.681,.247,coal);
  for(let i=0;i<2;i++){
   const y=2.617-i*.311;
   const mat=new T.MeshBasicMaterial({map:icon(i?'walk':'stand'),color:0x303335,toneMapped:false,alphaTest:.35});
   mat.userData.local=true;
   const lens=new T.Mesh(new T.CircleGeometry(.134,16),mat);
   lens.position.fromArray(at(frame,0,y,-.132));lens.rotation.y=-frame.h;
   group.add(lens);lenses.push(mat);
   b.solid.box(frame,0,y+.135,-.147,.337,.031,.167,graphite)
  }
 }
 return state=>lenses.forEach((mat,i)=>{
  const walk=i%2===1,lit=walk?state==='red':state!=='red';
  mat.color.setHex(lit?(walk?0x17ed8b:0xfe2928):0x303335)
 })
}

// A clipped hedge follows the back of the pavement. Leave the entries
// to the square, the zebra and the entire side street open.
export function foundersPark(b,r,winter){
 // The crowns above the right wall use the game's seasonal conifers.
 // Follow the rising embankment, keeping the bridge landing unobstructed.
 const foliage=rng(501924);
 for(let s=421;s<521;s+=6){
  if(s>=499&&s<=512)continue;
  const u=s+(foliage()-.5)*1.77,d=9.41+foliage()*.93;
  const grade=(d-8.314)/(14.731-8.314),q=r.at(u,d);
  const y=q.y+.118+retainingSection(u,1).h*(1-grade)-.155*grade-.057;
  const h=4.375+foliage()*2.452;
  b.metal.contact?.circle(q.x,y-.293,q.z,Math.max(h*.015,.081),h+.32,'quay-pine');
  birch(b,[q.x,y,q.z],h,foliage()<.59?4:5,foliage,true,winter,true)
 }
 const random=rng(17174);
 for(const [a,end] of [[363.61,379.01],[392.83,401.93]]){
  const n=Math.ceil((end-a)/2.3),step=(end-a)/n;
  for(let i=0;i<n;i++){
   const p=r.at(a+(i+.5)*step,-12.883),h=.73+.089*random();
   b.solid.box(p,0,-.076,0,.88,h+.076,step+.026,winter?0x646e55:0x556738);
   b.metal.contact?.box(p.x,p.y-.076,p.z,p.h,.87,step,h+.076,'quay-shrub');
   if(winter)b.snow.box(p,0,h-.053,0,.914,.105,step+.026,0xdbe3e4);
   for(let j=0;j<4;j++){
    const v=((j+.5)/4-.5)*step;
    const h1=h*(.91+.106*random());
    b.solid.box(p,.36,.171,v,.228,h1-.171,step*.268,j%2?0x4a6139:0x597044);
    if(!winter)bush(b,at(p,.302,.29,v),h1*.72,2,random,false)
   }
  }
 }
 // The approach has two straight lanes. Approximate the spacing of
 // the worn directional arrows without introducing a turn-only lane.
 for(const d of [1.8,5.4]){
  const col=winter?0xb3aea2:0xbab8ac;
  const band=(s,t,x,y)=>quadRoad(b.paint,r.at(s),r.at(t),d-x,d+x,d-y,d+y,.024,.024,col);
  band(458.18,460,.079,.079);
  band(460,461.3,.079,.079);
  band(461.3,462,.463,.252);
  band(462,462.911,.252,.014)
 }
}

export function gateSignal(b,group,lights,r,pedestrian){
 const left=r.at(26.14,-9.76),right=r.at(20.37,11.86),m=b.metal;
 const single=(p,h)=>{
  m.rod(at(p,0,-.18),at(p,0,h),.129,0x787970,9,.093);
  for(const y of [.29,2.41,h-.43,h-.18])m.rod(at(p,0,y),at(p,0,y+.061),y<1?.148:.127,steel,7)
 };
 single(left,7.23);single(right,6.91);
 const arm=-4.57;
 m.rod(at(right,0,5.94),at(right,arm-.19,5.94),.077,steel,8,.054);
 m.rod(at(right,0,6.52),at(right,arm-.09,5.97),.019,coal,4);
 m.rod(at(right,arm,5.94),at(right,arm,5.43),.051,steel,5);
 for(const [a,z,k,d] of [[7.12,6.62,.99,.016],[6.94,6.41,.84,.019],[6.84,6.19,.96,.012],[6.49,6.09,1.02,.022]]){
  cable(m,at(left,0,a,.114),at(right,0,z,.043),k,d,14)
 }
 coil(m,right,-.057,6.36,-.022,.616);
 coil(m,left,.067,6.69,.038,.37);
 for(const [pole,y] of [[left,6.6],[right,6.18]]){
  m.rod(at(pole,.142,y),at(pole,.162,2.13),.016,graphite,3);
  b.solid.box(pole,.181,2.341,.09,.264,.51,.28,0x858582)
 }
 // Additional local lamps use the original game signal phase and time.
 // Pedestrian indications are red during vehicle green and amber.
 const face=(p,x,h,z,tex,rad=.148)=>{
  const mat=new T.MeshBasicMaterial({color:0x171c1e,toneMapped:false,...(tex?{map:tex,alphaTest:.35}:{})});
  mat.userData.local=true;
  const obj=new T.Mesh(new T.CircleGeometry(rad,18),mat);
  obj.position.fromArray(at(p,x,h,z));obj.rotation.y=-p.h;
  group.add(obj);return obj
 };
 const lamps=[];
 b.solid.box(right,arm,4.981,0,.427,1.18,.27,0x1e2022);
 for(let i=0;i<3;i++){
  const h=5.942-i*.364;
  lamps.push(face(right,arm,h,-.153,null));
  b.solid.box(right,arm,h+.154,-.209,.361,.042,.289,0x232627)
 }
 b.solid.box(right,arm-.387,5.044,0,.36,.357,.293,coal);
 const arrow=face(right,arm-.387,5.218,-.161,icon('arrow'),.157);
 const walk=[];
 for(const [p,d,y] of [[right,-.318,3.019],[left,.341,2.836]]){
  b.solid.box(p,d,y-.249,0,.353,.726,.271,coal);
  m.rod(at(p,0,y),at(p,d,y),.052,steel,5);
  walk.push(face(p,d,y+.289,-.155,icon('stand'),.145),face(p,d,y-.053,-.155,icon('walk'),.145))
 }
 const phase=state=>{
  arrow.material.color.setHex(state==='green'?0x0cd17d:0x132725);
  for(let i=0;i<walk.length;i++){
   const green=i%2===1,enabled=green?state==='red':state!=='red';
   walk[i].material.color.setHex(enabled?(green?0x17ed8b:0xfe2928):0x303335)
  }
 };
 lights.push({s:26,bulbs:lamps,phase});
 for(const [p,x,y,w,z] of [[left,-.084,3.627,.824,-.222],[right,arm+.862,5.196,.824,-.167],[right,-.426,4.146,.76,-.147]]){
  b.solid.box(p,x,y-w*.5,z+.053,w+.027,w+.027,.082,steel);
  roadSign(group,p,x,y,z,w,w,boardTexture(256,256,pedestrian))
 }
 const corner=r.at(56.14,-10.65);
 single(corner,6.92);
 b.solid.box(corner,0,3.71,0,.41,1.13,.262,coal);
 const far=[];
 for(let i=0;i<3;i++)far.push(face(corner,0,4.65-i*.365,-.157,null,.143));
 lights.push({s:26,bulbs:far});
 for(const [y,sag] of [[6.92,.88],[6.34,.514]])cable(m,at(left,0,y),at(corner,0,y-.123),sag,.013,8);
 for(const side of [-1,1]){
  const a=side>0?right:corner,end=r.at(68,side>0?10.777:-10.622);
  for(const [y,h] of [[6.1,1.124],[5.86,1.331]])cable(m,at(a,0,y),at(end,0,y+.19),h,.014,9)
 }
}

// Preserve the travel strip and existing intersection openings. These
// short bays begin at the outside road edge and end at a new curb.
export function gateBay(b,a,z,s,t,side,winter){
 const right=side>0,from=right?32:56;
 if(s<from||s>=(right?250:244)||!right&&s>=120&&s<132)return false;
 const u=width(s),v=width(t),e=right?u.edge:u.l,f=right?v.edge:v.l;
 const edge=e+side*2.604,far=f+side*2.604,y=.141;
 const section=(p,q,off1,off2,h,k,c)=>{
  const left=at(p,off1,h),outer=at(p,off2,k),out2=at(q,off2+f-e,k),left2=at(q,off1+f-e,h);
  b.road.quad(...(right?[left,outer,out2,left2]:[outer,left,left2,out2]),c,
   [off1/6.4,s/6.4,off2/6.4,t/6.4],[0,1,0])
 };
 const col=winter?0xe5e8e9:0xbcbcc0;
 section(a,z,e,e+side*.123,.005,y,col);
 section(a,z,e+side*.123,edge,y,y,col);
 b.solid.quad(at(a,edge,.055),at(z,far,.055),at(z,far,.238),at(a,edge,.238),0x8c8881);
 const cap=s%6?0xa9a59d:0x9a968f;
 quadRoad(b.solid,a,z,edge-.084,edge+.084,far-.084,far+.084,.24,.24,winter?0xdee2e4:cap);
 const x=edge+side*1.418,v2=far+side*1.418;
 const outer=right?Math.max(x,a.bank-1.4):-13.221,next=right?Math.max(v2,z.bank-1.4):-13.221;
 const pad=winter?0xd9dfe5:0xb4c7d9;
 const walk=(l,m,r,n,h,h2)=>{
  const A=at(a,l,h),B=at(a,m,h2),C=at(z,n,h2),D=at(z,r,h);
  b.sidewalk.quad(...(right?[A,B,C,D]:[B,A,D,C]),pad,[l/2.17,s/2.17,m/2.17,t/2.17],[0,1,0])
 };
 walk(edge,x,far,v2,.231,.132);walk(x,outer,v2,next,.132,.132);
 if(s===from||!right&&s===132||t===(right?250:244)||!right&&t===120){
  const first=s===from||!right&&s===132;
  const p=first?a:z,d=first?e:f;
  b.solid.quad(at(p,d,0),at(p,d+2.6*side,0),at(p,d+2.6*side,y),at(p,d,.006),cap)
 }
 return true
}
function manhole(batch,r,s,d,radius){
 // The marked rings are flush, with no obstacle or change to drive height.
 const p=r.at(s,d),k=Math.tan(p.slope);
 const pos=(u,h,z)=>at(p,u,h+k*z,z);
 const X=(j,R,H)=>pos(R*Math.cos(j*pi/10),H,R*Math.sin(j*pi/10));
 for(let j=0;j<20;j++){
  const a=radius,b=radius*.82;
  batch.quad(X(j,a,.043),X(j+1,a,.043),X(j+1,b,.044),X(j,b,.044),j%3===0?0x79766d:0x706e68,undefined,[0,1,0]);
  batch.tri(X(j,b,.044),X(j+1,b,.044),pos(0,.044,0),0x545450);
 }
 // Short raised lugs stop before the rim of the iron lid.
 for(let j=-4;j<=4;j++){
  const z=j*radius*.157,w=Math.sqrt((radius*.752)**2-z*z);
  batch.quad(pos(-w,.047,z-.007),pos(w,.047,z-.007),pos(w,.047,z+.007),pos(-w,.047,z+.007),0x74736d,undefined,[0,1,0])
 }
}
export function gateFrontage(r,batches,winter,group,palette,uv,trafficBoard,bulbs){
 const physical=batches.metal.contact;
 batches.quayRoofs=[];
 const b={...batches,physical};
 for(const k of ['metal','solid'])b[k]=Object.assign(Object.create(batches[k]),{contact:null});
 const right=[34.96,40.46,46.32,58.4,64.04,69.65,75.61,81.89,87.46,93.15,99.07,104.81,110.53,116.22,122.11,127.71,133.54,139.43,145.29,151.05,157.09,163.51,169.21,175.47,
  181.15,187.33,193.5,199.63,205.56,211.76,217.92,224.17,230.45,236.61,242.66];
 const left=[59.7,65.53,71.25,77.11,82.96,88.62,94.44,100.16,105.95,111.57,117.02,135.26,141.41,147.85,153.62,159.42,165.48,171.13,176.86,
  183.12,189.01,194.91,200.8,206.72,212.63,218.48,224.74,230.93,236.95];
 const random=rng(811028);
 for(const side of [-1,1])for(const [i,s] of (side>0?right:left).entries()){
  b.parkingRow=side<0?"gate-left":"gate-right";
  const d=side*(8.576+(random()-.5)*.134),p=r.at(s,d);
  const a=side<0?pi:0,turn=(random()-.5)*.046;
  const style=[1,3,2,2,1,1,4,2,3,1][(i+(side<0?1:0))%10];
  const tint=[5,4,10,1,0,6,2,0,4,3,11,0,1,4,7,3][(i+(side<0?4:0))%16];
  quayCar(b,[p.x,p.y+.153,p.z],p.h+a+turn,Math.tan(p.slope)*side,0,style,palette[tint],i%5,uv)
 }
 // The cross street on the school side rises independently of the quay.
 // Dry contact samples at 49 m. Do not extrapolate the through-road grade.
 for(const [i,[d,y,grade]] of [[-18,-27.602,0.00074],[-23.7,-27.615,0.00478],[-29.4,-27.6449,0.00003],[-35.1,-27.6078,-0.01009],[-40.8,-27.5048,-0.02156],[-46.5,-27.3747,-0.04827]].entries()){
  b.parkingRow="gate-school-side";
  const p=r.at(49,d),dir=i%3===0?-1:1;
  quayCar(b,[p.x,y+(winter?.012:0),p.z],p.h+dir*pi/2,grade*dir,0,i===4?2:1,
   i===4?0xb58731:palette[[4,1,5,0,6,2][i]],i%5,uv)
 }
 // A second crossing traverses the side street along the school corner.
 for(let i=0;i<13;i++){
  const t=40.37+.991*i;
  quadRoad(b.paint,r.at(t),r.at(t+.446),-12.65,-9.41,-12.65,-9.41,.054,.054,winter?0xaaa99a:0xbdb9aa)
 }
 if(!winter){
  for(const [s,d,radius] of [[20.38,-5.08,.32],[21.56,-4.69,.303],[21.99,-2.79,.322],
    [31.77,5.71,.314],[37.18,.59,.312],[41.09,.98,.309]])manhole(b.solid,r,s,d,radius)
 }
 // Rows of lamps on the city side have been shifted with the curb.
 // Double-ended promenade brackets hold the transverse lines opposite.
 let prev=null;
 for(const s of [68,102,136,170,204,238]){
  const p=r.at(s,10.777);
  b.metal.rod(at(p,0,-.116),at(p,0,8.35),.116,0x737572,8,.078);
  physical?.circle(p.x,p.y-.1,p.z,.131,8.51,'quay-lamp');
  for(const side of [-1,1]){
   const k=side*1.64;
   b.metal.rod(at(p,0,8.02),at(p,k*.44,8.93),.051,steel,4);
   b.metal.rod(at(p,k*.44,8.93),at(p,k,9.21),.041,steel,4);
   b.solid.box(p,k,9.127,0,.79,.147,.31,0x494d4b);
   b.lit.box(p,k,9.121,0,.76,.045,.29,0xffefd9);
   bulbs?.push([...at(p,k,9.12),false])
  }
  if(prev)for(const y of [6.24,5.8])cable(b.metal,at(prev,0,y),at(p,0,y),.875,.013);
  prev=p
 }
 const sign=r.at(151.09,10.39);
 b.metal.rod(at(sign,0,-.06),at(sign,0,3.112),.047,steel,6);
 physical?.circle(sign.x,sign.y-.06,sign.z,.052,3.18,'quay-parking-post');
 trafficBoard(b,sign,0,2.273,-.071,.743,.743,'park');
 // The low brick planting strip is broken for the driveway near 125 m.
 for(const [a,end] of [[108.2,118.45],[132.16,140.5]]){
  const mid=(a+end)*.5,p=r.at(mid,-13.83),len=end-a;
  b.solid.box(p,0,-.079,0,1.31,.514,len,0x95513b);
  b.solid.box(p,0,.437,0,1.36,.077,len+.06,winter?0xe0e5e5:0xad7352);
  b.solid.box(p,0,.515,0,1.039,.028,len-.32,winter?0xdfdedd:0x473b2d);
  physical?.box(p.x,p.y-.079,p.z,p.h,1.36,len+.06,.605,'quay-planter');
  for(let j=0;j<4;j++)b.solid.box(p,.658,.146+.076*j,0,.01,.011,len,0x644638);
  if(!winter)for(let k=.47;k<len-.25;k+=.413)bush(b,at(p,.21,.492,k-len/2),.59+random()*.312,2,random,false)
 }
 // The small entrance gate is on the setback, away from the mapped road.
 const p=r.at(125.23,-16.52);
 for(const side of [-1,1]){
  const a=at(p,0,.04,side*2.03);
  b.metal.box(p,0,.04,side*2.03,.22,1.13,.221,0x975139);
  physical?.box(a[0],a[1],a[2],p.h,.22,.221,1.13,'quay-entry-post')
 }
 b.solid.box(p,0,1.024,0,.104,.129,4.034,0xe8e5db);
 for(let i=0;i<6;i++)b.solid.box(p,0,1.031,-1.69+i*.648,.11,.115,.319,0xbd352f);
 physical?.box(p.x,p.y+.972,p.z,p.h,.118,4.061,.188,'quay-barrier')
}
