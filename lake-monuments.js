import {mark} from './history-tags.js';
import {chapaevaMemorials} from './lake-chapaeva-memorial.js';
import {shoreFigures} from './lake-shore-sculptures.js';
// OSM 1419344939 & 13045118153, both beside Gorkogo Street.
// Cross sections and sculptural details are hand authored approximations.
import {at,axis} from './mesh.js';
import {frame,ball,pin,sign,band,half} from './city-parts.js';

const tau=2*Math.PI;
function lot(world,s,d){
 const p=world.route.at(s,d);
 return axis(p.x,Math.max(world.ground(p.x,p.z),world.paving(p.x,p.z))+.045,p.z,p.h-half)
}
function court(b,p,w,depth,snow,stone=true){
 // Don't bury the garden edge or lay a floating terrace on the highway.
 const h=snow?0xf0f0f3:stone?0xc7bdb0:0xc2bbb1;
 const batch=stone?b.sidewalk:b.gravel;
 batch.quad(at(p,-w/2,-.019,-depth),at(p,w/2,-.019,-depth),at(p,w/2,0),at(p,-w/2,0),h,[0,0,w/3.2,depth/3.2],[0,1,0]);
}
function shrine(world,b,g){
 const p=lot(world,70669.77,-20.806),C=b.solid,M=b.metal;
 const cream=0xf5ebd7,granite=0x9a938b,bronze=0x87602e,gold=0xe0aa33;
 const point=(r,y,a)=>at(p,r*Math.sin(a),y,-r*Math.cos(a));
 // OSM1419344939: the eight open bays must not acquire a solid cylinder.
 // Register the actual masonry, not the bounding circle of the monument.
 // Separate height bands deliberately bypass the continuous-pole merger.
 const disc=(q,y,H,r,id)=>{
  const [x,foot,z]=q(y);
  C.contact?.add({kind:'circle',source:id,x,z,r,minY:foot,maxY:foot+H},x-r,z-r,x+r,z+r)
 };
 const tapered=(q,h,H,r,R,id)=>{
  const n=Math.max(1,Math.ceil(Math.abs(r-R)/.05));
  for(let i=0;i<n;i++)disc(q,h+H*i/n,H/n,Math.max(r+(R-r)*i/n,r+(R-r)*(i+1)/n),id)
 };
 const bodyBox=(q,h,w,H,id)=>C.contact?.box(q.x,q.y+h,q.z,q.h,w,w,H,id,0);
 const turn=(batch,path,sides=36)=>{
  for(let i=1;i<path.length;i++){
   const [u,h]=path[i-1],[r,y,c]=path[i];
   for(let j=0;j<sides;j++){
    const a=j*tau/sides,d=(j+1)*tau/sides;
    batch.quad(point(u,h,a),point(u,h,d),point(r,y,d),point(r,y,a),c)
   }
  }
 };
 court(b,p,3.54,15.14,world.winter);
 for(const side of [-1,1]){
  C.box(p,side*1.771,-.087,-8.77,.122,.161,11.92,0xb6aea7);
  for(let j=0;j<6;j++){
   const h=world.winter?0xebecee:0x938c7c;
   C.box(p,side*2.9,-.04,-3.52-j*1.91,.236,.332,.244,h);
   if(j<5)M.rod(at(p,side*2.9,.26,-3.52-j*1.91),at(p,side*2.9,.26,-5.43-j*1.91),.035,0x444843,6)
  }
 }
 const stepStart=C.idx.length;
 turn(C,[[2.86,-.38],[2.86,.137,granite],[2.58,.137,0xddd8cd],[2.58,.299,granite],[2.31,.299,0xe8dfce],
  [2.31,.504,granite],[0,.505,0xdedbd2]]);
 // Actual inclined/tier-top triangles only; vertical risers are discarded
 // by ContactSector.triangles, and TREAD is gated by the visitor's height.
 C.contact?.triangles(C,4,stepStart,C.idx.length);
 turn(C,[[1.164,.484],[1.164,3.67,cream],[0,3.67,cream]]);
 disc(h=>point(0,h,0),.484,3.186,1.164,'rotunda-core');
 // Open rotunda, mottled stone drums and shaped capitals.
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8,base=h=>point(1.919,h,a),j=frame(p,1.919*Math.sin(a),0,-1.919*Math.cos(a),a);
  C.box(j,0,.502,0,.614,.324,.614,0xaaa49c);
  bodyBox(j,.502,.614,.324,'rotunda-plinth');
  disc(base,.82,2.665,.193,'rotunda-shaft');
  for(let y=0;y<13;y++)C.rod(base(.82+y*.205),base(1.025+y*.205),.193,[0xb8a99b,0xc0b4a1,0xd3c2ac,0xb1aaa3][(y+i*3)%4],12,.19);
  for(const [h,r,R] of [[.785,.321,.236],[.932,.24,.21],[3.3,.21,.286],[3.433,.27,.374]]){
   C.rod(base(h),base(h+.144),r,cream,12,R);
   tapered(base,h,.144,r,R,'rotunda-collar')
  }
  C.box(j,0,3.576,0,.691,.156,.691,cream);
  bodyBox(j,3.576,.691,.156,'rotunda-capital')
 }
 for(let i=0;i<8;i++){
  const q=frame(p,0,0,0,i*tau/8);
  C.box(q,0,.552,-1.127,.787,1.992,.116,bronze);
  band(C,q,0,.662,-1.19,.686,1.79,i?0x9b7854:0x492f20);
  if(!i){M.box(q,.215,1.38,-1.207,.065,.279,.05,gold);M.box(q,0,.58,-1.226,.115,1.866,.035,0x603e27)}
  else{
   M.box(q,0,1.212,-1.209,.057,.813,.037,gold);
   M.box(q,0,1.761,-1.209,.428,.059,.044,gold)
  }
 }
 const canopy=[[0,3.704],[2.193,3.704,0xbbad97],[2.42,3.93,cream],[2.42,4.059,0xe7d9c2],[2.29,4.11,cream],
  [2.29,4.432,cream],[2.49,4.58,0xdfd7c8],[2.52,4.73,cream],[1.74,4.85,cream]];
 turn(C,canopy);
 // Preserve the overhead masonry, but never extend it into the open bays.
 for(let i=2;i<canopy.length;i++){
  const [r,y]=canopy[i-1],[R,h]=canopy[i];
  if(h>y)tapered(t=>point(0,t,0),y,h-y,r,R,'rotunda-canopy')
 }
 const profile=[[2.53,4.708],[2.51,4.796,bronze],[2.32,4.86,gold],[2.08,5.08,0xffcb50],[1.63,5.451,gold],[1.29,5.77,0xe1a833],
  [.837,6.037,0xecbc4a],[.46,6.18,0xedc15b],[.24,6.299,gold],[.154,6.55,gold]];
 turn(M,profile,48);
 for(let j=0;j<24;j++)for(let i=2;i<profile.length;i++){
  const a=j*tau/24;
  M.rod(point(profile[i-1][0],profile[i-1][1]+.014,a),point(profile[i][0],profile[i][1]+.014,a),.017,0x92611c,4)
 }
 ball(M,p,0,6.576,0,.198,gold,12);
 const cross=frame(p,0,0,0,-.416);
 for(const [x,y,z,t] of [[0,6.62,0,7.974],[-.186,7.815,.186,7.815],[-.391,7.49,.391,7.49],[-.255,7.132,.255,6.985]])
  M.rod(at(cross,x,y),at(cross,z,t),.047,0xe2b545,6);
 pin(world,g,'baikal-chapel','Часовня Байкальской иконы Божией Матери',70670,p,0,6.1,0)
}

// Gorkogo 1N. OSM 361826643 / 361826644, public project of the
// regional urban design centre and the 2018 event account. The frontage,
// outdoor furniture and shelters are original approximations.
// OSM way 361826644 runs from the north-west corner of the pavilion.
// Keep the building corner clear and leave an opening from the square.
const hillX=20835.72,hillZ=32169.77,hillDX=-11.56,hillDZ=-31.91;
const hillLength=Math.hypot(hillDX,hillDZ);
export function stairCorridor(x,z){
 if(x<20822||x>20839||z<32135||z>32173)return false;
 x-=hillX;z-=hillZ;
 const d=(x*hillDX+z*hillDZ)/hillLength;
 return d>=.6&&d<=hillLength+1&&Math.abs(x*hillDZ-z*hillDX)<1.925*hillLength
}
function hillsideStair(world,b,p){
 const B=b.solid,M=b.metal,ice=world.winter;
 const a=axis(hillX,p.y,hillZ,Math.atan2(hillDX,-hillDZ));
 const n=18,start=1.38,landing=8.261,len=(hillLength-landing)/n;
 const end=world.ground(hillX+hillDX,hillZ+hillDZ)-p.y+.163;
 const foot=(v,h,d)=>at(a,v,h,d);
 const span=(lo,hi,y,h=0)=>{
  const rise=Math.max(.39,y+.57);
  B.box(a,0,y-rise,(lo+hi)*.5,2.194,rise,hi-lo+.002,ice?0xdbe0e5:0xa79e90);
  B.contact?.stepTop(B);
  if(h>0)B.box(a,0,y-.046,lo-.004,2.203,.046,.048,ice?0xd1d4df:0x777979)
 };
 const rail=(x,lo,hi,h,t)=>{
  const c=Math.ceil((hi-lo)/1.27),col=0xd9dcd7;
  for(let j=0;j<c;j++){
   const d=lo+(hi-lo)*j/c,y=h+(t-h)*j/c;
   M.rod(foot(x,y-.045,d),foot(x,y+.94,d),.027,col,5)
  }
  B.contact?.edge(foot(x,h,lo),foot(x,t,hi),.04,.948,'hillside-rail');
  for(const y of [.25,.57,.936])M.rod(foot(x,h+y,lo),foot(x,t+y,hi),.025,col,5)
 };
 // The landing joins the existing plaza, not a second street.
 B.box(p,-19.161,-.493,6.119,4.24,.509,12.987,ice?0xe4e8ed:0xb2a897);B.contact?.stepTop(B);
 B.box(p,-19.435,-.497,-3.659,3.693,.51,7.371,ice?0xe4e8ed:0xb2a897);B.contact?.stepTop(B);
 span(start,landing,.025);
 const level=i=>.025+(end-.025)*Math.pow(i/n,1.49);
 for(let j=0;j<n;j++){
  const f=landing+j*len;
  span(f,f+len,level(j+1),1)
 }
 for(const side of [-1,1]){
  const x=side*1.036;
  if(side>0)rail(x,start,landing,.025,.025);
  for(let j=0;j<n;j+=3)rail(x,landing+j*len,landing+(j+3)*len,level(j),level(j+3));
  M.rod(foot(x,end-.059,hillLength),foot(x,end+.956,hillLength),.03,0xe1e1df,5)
 }
}

function plaza(world,b,g){
 const p=lot(world,69425.48,-16.736),B=b.solid,M=b.metal,ice=world.winter;
 const white=0xd8dbd7,iceCap=0xe3e8ed,iron=0x383d42,dark=0x232931,wood=0xab7849;
 const H=3.592,D=10.416,W=32.265;
 const q=(x,y,z)=>at(p,x,y,z);
 const box=(x,y,z,w,h,d,id)=>B.contact?.box(...q(x,y,z),p.h,w,d,h,id);
 const cloth=(x,y,z,w,h,c)=>{
  const a=x-w/2,l=x+w/2;
  B.quad(q(a,y,z),q(l,y,z),q(l,y+h,z),q(a,y+h,z),c)
 };
 court(b,p,38,11.392,ice);
 hillsideStair(world,b,p);
 for(const s of [-1,1]){
  const e=frame(p,19*s,-.329,-5.695);
  B.box(e,0,-.095,0,.106,.41,11.387,0x877c74)
 }
 // Full visible ground-floor perimeter, a separate walkable roof and
 // two tread runs. No second contact body on the old open stage.
 B.box(p,0,-1.161,D*.5,W,H+1.143,D,iron);
 box(0,-1.161,D*.5,W,H+1.131,D,'terrace-hall');
 B.box(p,0,H-.119,D*.5,W+.218,.119,D+.162,ice?iceCap:0x868483);B.contact?.stepTop(B);
 B.box(p,0,2.958,-.023,W+.161,.533,.152,dark);
 for(let j=0;j<18;j++){
  const pitch=(W-.341)/18,x=pitch*(j-8.5),door=[4,9,13].includes(j);
  const col=[0x47535b,0x47585f,0x465660,0x45515a][j%4];
  cloth(x,.091,-.016,pitch-.057,2.842,col);
  cloth(x,1.685,-.024,pitch-.062,1.214,ice?0x7d8e9b:0x798892);
  const delta=.089*Math.cos(j*1.672);
  B.quad(q(x-pitch*.482,1.566,-.031),q(x+pitch*.482,1.566,-.031),q(x+pitch*.482,1.843+delta,-.031),q(x-pitch*.482,1.852-delta,-.031),0x505e64);
  cloth(x,.19,-.035,pitch-.063,.446,ice?0x77868d:0x51545a);
  cloth(x,.89,-.04,pitch-.069,.031,0x747d7e);
  if(door){
   B.box(p,x,.01,-.052,.077,2.957,.098,iron);
   for(const k of [-1,1])M.rod(q(x+k*.143,.802,-.107),q(x+k*.143,1.61,-.107),.019,white)
  }
 }
 sign(g,p,7.173,3.204,-.108,5.27,.423,'БУРЯТСКАЯ КУХНЯ','#faf2dd');
 sign(g,p,-9.217,3.195,-.109,3.1,.418,'СУВЕНИРЫ','#faf2dd');
 // Open balustrade. The rail and the treads share the same local frame.
 function rail(x,z,u,v,a=H,c=H){
  const n=Math.ceil(Math.hypot(u-x,v-z)/.843);
  const pt=(t,h)=>q(x+(u-x)*t,a+(c-a)*t+h,z+(v-z)*t);
  for(const h of [.159,.513,.765,1.054])M.rod(pt(0,h),pt(1,h),h>1?.036:.018,white,5);
  for(let j=0;j<=n;j++)M.rod(pt(j/n,0),pt(j/n,1.059),.028,white,5);
  B.contact?.edge(pt(0,0),pt(1,0),.042,1.058,'terrace-rail')
 }
 const start=-6.246;
 for(const side of [-1,1]){
  const x=side*10.27,n=21,d=-start/n;
  rail(16.056*side,.055,16.056*side,D-.044);
  rail(11.497*side,.055,16.056*side,.055);
  for(let j=0;j<n;j++){
   const z=start+d*(j+.5),h=H*(j+1)/n;
   B.box(p,x,-.036,z,2.47,h+.036,d,iron);
   B.box(p,x,h-.043,z,2.513,.043,d+.002,ice?iceCap:0x979da1);B.contact?.stepTop(B);
   B.box(p,x,h-.058,z-d/2-.012,2.531,.056,.027,white)
  }
  for(const k of [-1,1]){
   const u=x+1.249*k;
   rail(u,start,u,0,.126,H);
   M.rod(q(u,.037,start),q(u,H-.124,0),.071,white,5)
  }
 }
 rail(-9.018,.055,9.018,.055);rail(-16.055,D-.044,16.055,D-.044);
 // Three light shelters on the terrace. Low-sided polygonal vaults use
 // the same batches as the building. No glass sorting or point lights.
 for(let t=0;t<3;t++){
  const x=(t-1)*5.962,z=4.591,R=2.431;
  const arc=(i,j)=>{
   const angle=i*tau/16,elev=j*Math.PI/8;
   return q(x+R*Math.cos(angle)*Math.cos(elev),H+.303+R*Math.sin(elev),z+R*Math.sin(angle)*Math.cos(elev))
  };
  for(let i=0;i<16;i++){
   const a=arc(i,0),c=arc(i+1,0);
   B.contact?.edge([a[0],a[1]-.303,a[2]],[c[0],c[1]-.303,c[2]],.056,R+.28,'terrace-shelter');
   B.quad([a[0],a[1]-.303,a[2]],a,c,[c[0],c[1]-.303,c[2]],iron);
   for(let j=0;j<4;j++){
    const f=arc(i,j),r=arc(i+1,j),u=arc(i+1,j+1),v=arc(i,j+1);
    const tone=(j===3&&ice)?iceCap:[0x475962,0x657178,0x8496a0,0x9aa9b1][j];
    if(j===3)B.tri(f,r,v,tone);else B.quad(f,r,u,v,tone);
    M.rod(f,v,.021,white,4);
    if(j<3)M.rod(f,r,.016,white,4)
   }
  }
 }
 for(let i=0;i<12;i++){
  if(i===1||i===4||i===8||i===10)continue;
  const x=-16.83+i*3.047;
  const z=-10.55;
  B.rod(q(x,-.06,z),q(x,.574,z),.167,0x9c5246,8,.15);
  for(const y of [.19,.437])M.rod(q(x,y,z),q(x,y+.061,z),.167,white,8);
  B.contact?.circle(...q(x,-.1,z),.169,.69,'terrace-post')
 }
 // Timber seats on solid low supports and matching planters.
 for(const x of [-5.513,5.531,14.042]){
  const z=-4.795;
  B.box(p,x,-.109,z,2.204,.532,.724,0xc1b9ad);
  box(x,-.109,z,2.224,.614,.751,'terrace-bench');
  for(let j=-2;j<=2;j++)B.box(p,x,.423,z+j*.15,2.296,.084,.136,ice?iceCap:wood);
  const u=x-1.7;
  B.rod(q(u,0,z),q(u,.607,z),.378,0xa99580,10,.472);
  B.contact?.circle(...q(u,-.03,z),.47,.71,'terrace-tub');
  B.rod(q(u,.592,z),q(u,.679,z),.407,ice?iceCap:0x627648,10)
 }
 mark(b,'lake-heart',()=>{const q=lot(world,69410.54,-13.02);
 const h=frame(q,0,0,0,-.266),c=0x54463f;
 const path=[[0,.141,0,1.157],[.157,1.24,.037,1.096],[-.086,2.15,0,.946],[.063,3.16,0,.911],[-.125,3.78,.02,.867],[0,4.747,0,.572]];
 B.box(h,0,-.181,0,2.38,.424,2.261,0x898785);
 B.contact?.box(...at(h,0,-.181,0),h.h,2.38,2.261,.424,'heart-base');
 B.contact?.circle(...at(h,0,.231,0),1.062,2.316,'heart-cliff');
 for(let j=1;j<path.length;j++){
  const [x,y,z,r]=path[j-1],[u,v,w,t]=path[j];
  B.rod(at(h,x,y,z),at(h,u,v,w),r,j===1?0x918e87:j%2?0x807565:0x736d61,10,t);
  for(let i=0;i<9;i++){
   const k=i*tau/9,a=Math.cos(k),l=Math.sin(k);
   B.rod(at(h,x+r*a,y,z+r*l),at(h,u+t*a,v,w+t*l),.057,i%2?0x948677:0x696255,4,.023)
  }
 }
 const heart=(t,r,z)=>at(h,r*1.253*Math.sin(t)**3,5.92+r*(13*Math.cos(t)-5*Math.cos(t*2)-2*Math.cos(t*3)-Math.cos(t*4))*.085,z);
 for(let i=0;i<64;i++){
  const a=i*tau/64,k=a+tau/64;
  for(const z of [-.16,.16]){
   for(const r of [.795,1])M.rod(heart(a,r,z),heart(k,r,z),r===1?.061:.037,c,6);
   M.rod(heart(a,i%2?.795:1,z),heart(k,i%2?1:.795,z),.014,0x8b765c,4)
  }
  if(i%3===0)M.rod(heart(a,1,-.16),heart(a,1,.16),.027,c,5)
 }
 for(const a of [-1,1]){
  B.rod(at(h,0,3.127,0),at(h,.675*a,4.163,.057),.237,0x6d5c4d,8,.159);
  B.rod(at(h,.675*a,4.163,.057),at(h,.633*a,5.024,.031),.159,0x6d5c4d,7,.096)
 }
 // Freestanding scrollwork in the central opening, no texture or decal.
 for(let j=0;j<6;j++)for(let side of [-1,1]){
  const angle=(j+.68)*Math.PI/6;
  const [x,y,z]=heart(angle*side,.576,0);
  const a=axis(x,y,z,h.h);
  const coil=i=>at(a,(.239-i*.011)*Math.cos(i*.612),(.239-i*.011)*Math.sin(i*.612),-.035);
  for(let i=0;i<14;i++)M.rod(coil(i),coil(i+1),.015,0x615246,4)
 }
 pin(world,g,'lake-heart','Сердце',69410,q,0,7,0)},g)
}

export const shoreSites=new Set([1419344939,361826643]);
export function lakeMonuments(world,b,g,index){
 if(index===280||index===283)shoreFigures(world,b,g,index);
 if(index===282)mark(b,'baikal-chapel',()=>shrine(world,b,g),g);
 if(index===277)plaza(world,b,g);
 if(index===284)chapaevaMemorials(world,b,g,index)
}
