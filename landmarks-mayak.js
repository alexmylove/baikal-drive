// The passenger apron opposite Mayak, east of the ticket hall. The timber
// cabin (879815089) looks across the promenade. The shore and kiosk polygons
// constrain the layout. Furniture positions and the deck lip are estimates.
import {PI, sheet, snow, sides} from './landmarks-masonry.js';
import {solidAt, postAt, bulbAt} from './landmarks-contact.js';
import {black, heading} from './landmarks-ring-tools.js';
import {bin} from './landmarks-square.js';
const wood=0x805037,dark=0x583b2b,iron=sheet(0x343331),silver=sheet(0xb1b4b4);

// Pier opposite Mayak, views published 2019-11-07 and 2025-01-08.
// The seat dips before the back rises. Pairs are [height, depth] along
// the underside of the slats, from the lake towards the street.
const saddle=[[.43,.26],[.407,.173],[.392,.087],[.387,0],[.389,-.085],
 [.404,-.158],[.446,-.217],[.522,-.243],[.619,-.253],[.715,-.269],
 [.809,-.292],[.896,-.322]];
function slat(b,i){
 const [y,z]=saddle[i],[v,w]=saddle[i+1],dy=v-y,dz=w-z;
 const len=Math.hypot(dy,dz),gap=.011/len;
 const pt=(x,t,h)=>[x,y+t*dy-h*dz/len,z+t*dz+h*dy/len];
 const board=(x,h)=>[pt(x,gap,h),pt(x,1-gap,h)];
 const [a,c]=board(-1.0165,0),[d,e]=board(1.0165,0);
 const [A,C]=board(-1.0165,.034),[D,E]=board(1.0165,.034);
 const m=i%2?wood:dark;
 b.face(a,c,e,d,m,.68);
 b.face(a,d,D,A,m);
 b.face(e,c,C,E,m);
 b.face(a,A,C,c,m);
 b.face(d,e,E,D,m);
 b.face(A,D,E,C,b.winter&&i<6?snow:m);
}
function seat(b){
 solidAt(b,'mayak-seat',2.036,.974,.696,0,-.01,-.013);
 for(let i=0;i<saddle.length-1;i++)slat(b,i);
 // Continuous forged side frames, with the feet curling inwards.
 for(const side of sides){
  const x=side*.922;
  const bow=(r,...points)=>{
   for(let i=1;i<points.length;i++)b.rod([x,...points[i-1]],[x,...points[i]],r,iron,3);
  };
  bow(.019,[.423,.254],[.376,.071],[.375,-.097],[.406,-.197],
   [.514,-.252],[.704,-.279],[.89,-.335]);
  bow(.015,[.105,.303],[.051,.314],[.012,.296],[.013,.248],
   [.077,.215],[.22,.241],[.313,.222],[.398,.141]);
  bow(.016,[.402,.201],[.334,.031],[.236,-.113],[.109,-.201],
   [.027,-.212],[.013,-.17],[.044,-.143],[.078,-.154]);
  bow(.015,[.42,-.205],[.312,-.269],[.159,-.31],[.01,-.327],[.027,-.212]);
  bow(.016,[.432,-.214],[.561,-.121],[.657,-.003],[.688,.117],
   [.661,.206],[.589,.243],[.532,.217],[.523,.158],[.565,.137]);
  // Upper return curls across the back in the plane of the long slats.
  const loop=[[0,.879],[.063,.942],[.159,.951],[.225,.912],[.218,.863],[.16,.847]];
  const pt=([u,y])=>[x-side*u,y,-.334+Math.max(.89-y,0)*.52];
  for(let i=1;i<loop.length;i++)b.rod(pt(loop[i-1]),pt(loop[i]),.012,iron,3);
 }
 b.rod([0,.469,-.234],[0,.7,-.276],.016,iron,4);
 b.rod([0,.7,-.276],[0,.89,-.33],.016,iron,4);
}
function planter(b){
 postAt(b,'mayak-stand',.413,1.22);
 b.rod([0,-.016,0],[0,1.127,0],.031,black,5);
 for(const s of sides){
  b.rod([0,.056,0],[s*.466,.05,0],.025,black,4);
  b.rod([0,.056,0],[0,.05,s*.404],.024,black,4);
  b.rod([0,.34,0],[s*.434,.544,0],.019,black,4);
  b.rod([0,.351,0],[0,.554,s*.432],.018,black,4);
 }
 for(const [x,y,z] of [[0,1,0],[-.424,.53,0],[.424,.53,0],[0,.53,.414],[0,.53,-.414]]){
  b.turn(x,y,z,iron,[[0,.123],[.18,.181],[.213,.184],[.22,0]],7);
  if(b.winter)b.turn(x,y+.209,z,snow,[[0,.172],[.045,.124],[.06,0]],6);
  else{
   b.turn(x,y+.181,z,0x526339,[[0,.139],[.071,.24],[.166,.142],[.174,0]],6);
   for(const s of sides)b.box(x+.077*s,y+.287,z+.062*s,.142,.082,.144,s>0?0xb93a44:0xe1b0ac);
  }
 }
}
function mast(b){
 postAt(b,'mayak-lamp',.126,7.8);
 bulbAt(b,7.604);
 b.turn(0,-.156,0,silver,[[0,.129],[.78,.123],[.819,.081],[7.73,.057]],7);
 for(const s of sides){
  b.rod([0,6.838,0],[s*.51,7.463,0],.036,silver,5);
  b.rod([s*.51,7.463,0],[s*1.417,7.74,0],.035,silver,5);
  b.box(s*1.447,7.648,0,.543,.119,.205,iron);
  b.box(s*1.447,7.616,0,.439,.033,.176,0xf2edcd);
 }
}
// Passenger apron, facing the ticket hall. The inner frame has one central
// divider and four offset ties, not two uninterrupted bars. Fractions are
// estimates from two adjacent bays in the sunset view published 2025-01-08.
function railInfill(b,x,y,length,rise){
 const low=.216,high=1.039,bottom=.437,top=.806,mid=(bottom+top)/2;
 const point=(u,h)=>[x+length*u,y+rise*u+h,0];
 const link=(a,h,c,k)=>b.rod(point(a,h),point(c,k),.017,black,4);
 const upright=(u,h,k)=>b.box(...point(u,h),.035,k-h,.036,black);
 b.box(x,y-.006,0,.155,.021,.124,black);
 for(const h of [bottom,top])link(.19,h,.81,h);
 link(.5,bottom,.5,top);
 for(const side of sides){
  const outer=.5+side*.42,inner=.5+side*.31,tie=.5+side*.18;
  upright(outer,low,high);
  upright(inner,bottom-.017,top+.017);
  link(outer,mid,inner,mid);
  link(tie,low,tie,bottom);
  link(tie,top,tie,high);
 }
}
function edge(b,a,c,level){
 const [s,d]=a,[t,e]=c,p=b.r.at(s,d-.18),q=b.r.at(t,e-.18);
 const u=[p.x,p.z],v=[q.x,q.z],w=Math.hypot(q.x-p.x,q.z-p.z);
 const n=Math.ceil(w/2.882),l=w/n,y=level(s,d),h=level(t,e)-y;
 b.site(u,heading(u,v),()=>{
  for(let i=0;i<n;i++){
   const x=l*i,H=h*i/n,X=x+l;
   solidAt(b,'mayak-rail',l,1.122,.071,x+l/2,H-.034,0);
   solidAt(b,'mayak-wall',l,5.27,.179,x+l/2,H-5.311,.18);
   b.box(x,H-.09,0,.064,1.244,.068,black);
   b.box(x,H+1.133,0,.089,.028,.089,black);
   for(const Y of [.216,1.039])
    b.rod([x,H+Y,0],[X,H+h/n+Y,0],.029,black,4);
   railInfill(b,x,H,l,h/n);
  }
 },y,true);
}
export function mayak(b,chain,level){
 const place=(s,d,fn,angle=0)=>{
  const a=b.r.at(s,d);
  b.site([a.x,a.z],PI/2-a.h+angle,()=>fn(b),level(s,d),true);
 };
 for(let i=1;i<chain.length;i++)if(chain[i-1][0]>=71464&&chain[i][0]<=71538)
  edge(b,[chain[i-1][0],chain[i-1][2]],[chain[i][0],chain[i][2]],level);
 if(b.index===286){
  place(71538,27.268,b=>{postAt(b,'mayak-end',.042,1.15);b.box(0,-.076,0,.073,1.223,.079,black)});
  place(71505,31.294,bin);
  place(71508.1,30.976,mast);
  return;
 }
 for(let i=0;i<7;i++)place(71473.89+i*3.528,31.129+i*.021,seat);
 for(const s of [71482.71,71493.33])place(s,31.184,bin);
 for(let i=0;i<4;i++)place(71476.1+i*6.39,24.47,planter);
 for(let i=0;i<5;i++)place(71479.8+i*4.49,9.741,b=>{
  solidAt(b,'mayak-stop',3.005,.636,.768,0,-.052,0);
  b.box(0,-.044,0,2.879,.566,.711,dark);
  for(const x of [-1.355,0,1.355])b.box(x,-.033,0,.108,.572,.768,iron);
  for(let j=0;j<5;j++)b.box(0,.512,j*.152-.304,3.005,.068,.143,b.winter?snow:j%2?wood:0x97694a);
 });
 place(71469.067,25.398,mast);
}
