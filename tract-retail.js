// Original procedural facades. Plan from OSM 445262804 and 656379022.
// Heights, facade divisions, planting and parking markings are estimates.
import {axis,at,boardTexture,roadSign} from './mesh.js';
import {rng,fuelDepth} from './route.js';
import {birch,bush} from './verge.js';
const frame=0x46525b,trim=0xb6b8af,glass=0x436a83;
function nameplate(g,p,name,y,s,w,h,color,back){
 const tex=boardTexture(1024,176,(c,W,H)=>{
  if(back){c.fillStyle=back;c.fillRect(0,0,W,H)}
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font='900 151px Arial';c.fillText(name,W*.5,H*.55,W-10)
 });
 roadSign(g,p,0,y,s,w,h,tex)
}
function lane(world,b,from,to,left,right,grade=.044,deck=null){
 const r=world.route;
 const a=(s,d)=>{
  const p=r.at(s,d);
  return [p.x,(deck?deck(s):world.paving(p.x,p.z))+grade,p.z]
 };
 for(let s=from;s<to;s+=2){
  const t=Math.min(to,s+2),l=left(s),e=left(t),h=right(s),q=right(t);
  b.road.quad(a(s,l),a(s,h),a(t,q),a(t,e),world.winter?0xfbfafa:0xc2c3c4,[l/6.4,s/6.4,h/6.4,t/6.4],[0,1,0]);
 }
 return a
}
function stalls(b,a,start,count,near,far){
 for(let i=0;i<count;i++){
  const s=start+i*2.7;
  b.paint.quad(a(s,near),a(s,far),a(s+.095,far),a(s+.095,near),0xdfdccd)
 }
}
export function novaDacha(world,b,g,poly){
 // Keep the entire mapped footprint and its existing ContactSector.house.
 const level=world.route.at(13930).y-.21,H=11.2,top=world.winter?0xe5e8ea:0x7a8281;
 const center=[-8070,level+H,-10716];
 for(let i=0;i<poly.length;i++){
  const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],w=Math.hypot(u-x,v-z);
  const p=axis((x+u)*.5,level,(z+v)*.5,Math.atan2(v-z,u-x));
  const wall=(y,h,d,c)=>b.solid.box(p,0,y,d,w+.045,h,.24,c);
  wall(-5,H+5,.11,0xd3be9a);
  const A=[x,level+H,z],B=[u,level+H,v];
  b.solid.tri(center,A,B,top);
  wall(H-.14,.39,0,top);
  if(!i)continue;
  const front=i>=3&&i<=8;
  if(front)wall(.2,10.48,-.093,glass);
  else wall(5.55,3.98,-.09,glass);
  for(const height of [5.26,9.43])wall(height,.32,-.212,frame);
  for(let j=0,n=Math.ceil(w/2.5);j<n;j++){
   const off=w*(j/n-.5);
   b.metal.box(p,off,front?.12:5.37,-.256,.112,front?10.6:4.32,.135,trim);
   if(!front&&j%3===0)b.solid.box(p,off,0,-.191,1.14,H,.42,0xbcaa8d)
  }
  if(i===5||i===6||i===4){
   b.solid.box(p,0,4.78,-1.69,w+.13,.45,3.49,frame);
   b.solid.box(p,0,5.22,-1.69,w+.13,.068,3.49,top);
   for(const k of [-1,1])b.metal.box(p,k*(w*.5-.4),-1,-3,.18,5.79,.18,trim)
  }
  if(i===5){
   b.solid.box(p,0,.15,-.48,7.23,3.52,.88,frame);
   for(let j=-2;j<=2;j++)b.solid.box(p,j*1.35,.22,-.95,1.26,3.14,.11,0x325263);
   for(const k of [-1,0,1])b.metal.box(p,k*5.2,H,.09,.13,2.01,.12,frame);
   nameplate(g,p,'НОВАЯ ДАЧА',12.46,-.31,18.3,3.02,'#86cd25');
   nameplate(g,p,'FOOD MARKET',6.73,-.389,11.81,1.91,'#f1efe3','#2e353c')
  }
 }
 // Match the service drive (809839812) in front of the curved facade.
 const ground=lane(world,b,13876,13973,()=>13.3,s=>40+Math.max(0,Math.abs(s-13932)-16)*.23,.071,s=>level+(s-13930)*.008);
 stalls(b,(s,d)=>{const a=ground(s,d);a[1]+=.024;return a},13884,31,18.5,23.64)
}
// Public record confirms only the 12th km, not the individual portal's
// chainage. The sign is a game direction cue, not real-time traffic data.
export function tractDisplay(r,b,g){
 const p=r.at(14096),dark=0x262f36,zinc=0x858d90;
 for(const d of [-6.31,6.31]){
  b.solid.box(p,d,-.56,0,.84,1.15,.84,0x939698);
  for(const z of [-.32,.32])b.metal.rod(at(p,d,.49,z),at(p,d,7.99,z),.107,zinc,8);
  for(let i=0;i<8;i++)b.metal.rod(at(p,d,.59+i*.84,.32),at(p,d,1.43+i*.84,-.32),.041,zinc,5)
 }
 for(const h of [6.24,7.66])for(const z of [-.32,.32])b.metal.rod(at(p,-6.49,h,z),at(p,6.49,h,z),.079,zinc,6);
 for(let i=0;i<14;i++)for(const z of [-.32,.32]){
  b.metal.rod(at(p,-6.3+i*.9,i%2?7.66:6.24,z),at(p,-5.4+i*.9,i%2?6.24:7.66,z),.035,zinc,6)
 }
 b.solid.box(p,0,5.86,-.57,9.42,2.24,.36,dark);
 const tex=boardTexture(768,168,(c,w,h)=>{
  c.fillStyle='#14191b';c.fillRect(0,0,w,h);c.fillStyle='#ffbb48';c.font='bold 99px monospace';
  c.textAlign='center';c.textBaseline='middle';c.fillText('ЛИСТВЯНКА  ↑',w/2,h*.54,w-28);
  c.fillStyle='#10141899';
  for(let x=0;x<w;x+=6)c.fillRect(x,0,1,h);
  for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1)
 });
 roadSign(g,p,0,6.98,-.771,9.13,1.98,tex)
}
// These footprints are normally filtered out of sector-014 by the service
// station clearing. Do not duplicate the fuel shop, pumps or bank. The
// 252Б/4 corner by the public parking bays cannot be placed intact.
const serviceFronts=[
 [656379017,4.12,[[-14494.7,-11623.6],[-14494.8,-11611.5],[-14502.6,-11611.6],[-14502.5,-11623.6]]],
 [656379016,4.38,[[-14495.7,-11610.2],[-14495,-11599],[-14503.1,-11598.5],[-14503.8,-11609.7]]],
 [656379015,5.04,[[-14495,-11599],[-14492.4,-11573.1],[-14504.1,-11580],[-14503.1,-11598.5]]],
 [656379014,4.84,[[-14492.4,-11573.1],[-14492.7,-11557.9],[-14510.8,-11568.7],[-14504.1,-11580]]],
 [129741495,4.12,[[-14483.8,-11535.7],[-14489.8,-11526.2],[-14498,-11531.3],[-14492,-11540.9]]],
 [656379021,3.98,[[-14428.2,-11514.4],[-14431.7,-11509],[-14437.3,-11512.7],[-14433.8,-11518.1]]]
];
function services(world,b){
 const r=world.route;
 for(const [id,H,poly] of serviceFronts){
  const y=Math.max(...poly.map(([x,z])=>world.ground(x,z)))+.18;
  const roof=y+H,garage=id===656379015||id===656379014;
  b.solid.contact?.house(id,poly,y-4,H+4);
  b.solid.quad(...[3,2,1,0].map(k=>[poly[k][0],roof,poly[k][1]]),world.winter?0xeaf0f5:0x62676c);
  for(let i=0;i<4;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%4],w=Math.hypot(u-x,v-z);
   const p=axis((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x));
   const panel=(x,h,d,width,height,c)=>{
    const l=x-width/2,r=x+width/2;
    b.metal.quad(at(p,l,h,d),at(p,r,h,d),at(p,r,h+height,d),at(p,l,h+height,d),c)
   };
   panel(0,-4,0,w,H+4,0xd5d3c8);
   panel(0,-4,.009,w,4.4,0x737573);
   panel(0,H-.71,.012,w,.57,garage?0x42655d:0x70827d);
   panel(0,H-.14,.012,w,.14,world.winter?0xe6e8ed:frame);
   if(i!==(id===656379021?3:0))continue;
   const count=Math.round(w/(garage?4.22:2.41)),pitch=(w-.58)/count;
   for(let j=0;j<count;j++){
    const a=(j-(count-1)*.5)*pitch,l=pitch-(garage?.57:.14),low=garage?.08:.46;
    panel(a,low,.024,l,H-low-1,frame);
    panel(a,low+.09,.046,l-.16,H-low-1.18,garage?0x999e9b:glass);
    panel(a,H-1.86,.057,l-.16,garage?.49:.08,garage?glass:trim);
    if(garage)for(let k=1;k<=4;k++)panel(a,k*.53,.062,l-.16,.045,0x737573);
   }
  }
 }
 // Connect the mall car park to the forecourt (369455947), extend the
 // service paving to the row of workshops, and follow 1418010895 behind
 // the pump lanes. Only the extension goes in this batch: the existing
 // pad and its entire driving path keep their original grade.
 const rim=s=>fuelDepth(s)+3.25;
 const point=(s,d)=>{
  const p=r.at(s,d);
  const y=p.y-.01,grade=world.ground(p.x,p.z)+.105;
  const k=Math.min(1,Math.max(0,(d-rim(s))/13));
  return [p.x,y+(grade-y)*k,p.z]
 };
 function strip(path){
  for(let i=1;i<path.length;i++){
   const [s,l,h]=path[i-1],[t,m,n]=path[i],steps=Math.ceil((t-s)/1.6);
   const cut=(j,a,c)=>point(s+(t-s)*j/steps,a+(c-a)*j/steps);
   for(let j=0;j<steps;j++){
    const a=cut(j,l,m),c=cut(j,h,n),e=cut(j+1,h,n),f=cut(j+1,l,m);
    b.road.quad(a,c,e,f,world.winter?0xd9dce2:0xbcbebd,[0,(s+(t-s)*j/steps)/6,
     Math.max(h-l,n-m)/6,(s+(t-s)*(j+1)/steps)/6],[0,1,0])
   }
  }
 }
 strip([[7251,11.63,27.7],[7256,14,32],[7260,rim(7260),41],[7268,rim(7268),57],
  [7272,rim(7272),74.6],[7294,rim(7294),74.6],[7301,rim(7301),rim(7301)]]);
 strip([[7324,rim(7324),100.4],[7348,rim(7348),99.7],[7350,rim(7350),98.8],
  [7362,rim(7362),90.6],[7364.7,rim(7364.7),87.2]])
}
export function forecourt(world,b,g){
 const r=world.route,winter=world.winter,random=rng(6942099);
 // Forecourt of 250/1. Keep the covered stairs clear. The frontage road
 // turns into the existing entrance at the far end of the mall.
 lane(world,b,7171,7251,s=>s<7246?16.63:16.63-(s-7246),()=>27.7,.063);
 stalls(b,(s,d)=>{const p=r.at(s,d);return [p.x,world.paving(p.x,p.z)+.094,p.z]},7184,23,22.58,27.56);
 services(world,b);
 // 250Б/9 sits outside the narrow exit drive at the fuel station.
 const p=axis(-14417.06,r.at(7370).y,-11538.845,-.257);
 b.solid.box(p,0,-2.36,0,11.27,6.53,9.67,0xd2cfbe);
 b.solid.contact?.box(p.x,p.y-2.36,p.z,p.h,11.27,9.67,6.53,'ring-bank');
 for(const sign of [-1,1]){
  for(let j=-3;j<=3;j++)b.solid.box(p,j*1.42,.43,sign*4.86,1.28,2.32,.11,glass);
  for(let j=-2;j<=2;j++)b.solid.box(p,sign*5.66,.43,j*1.46,.11,2.32,1.33,glass);
 }
 b.solid.box(p,0,3.04,0,11.57,.96,10.02,0xf1eee1);
 b.solid.box(p,0,3.98,0,11.59,.22,10.07,0x408247);
 b.solid.box(p,0,4.21,0,11.59,.16,10.07,winter?0xe6e8ed:frame);
 nameplate(g,p,'СБЕР',3.56,5.03,4.69,.86,'#138448');
 // Short diagonal dashes along the free side of the island, following
 // 677267717. End before the give-way manoeuvre into the right lane.
 for(let i=0;i<8;i++){
  const s=7363+i*5,d=36-i*4;
  const t=(x,y)=>at(r.at(x),y,.034);
  b.paint.quad(t(s,d),t(s,d+.17),t(s+2,d-1.43),t(s+2,d-1.6),0xebe4d9)
 }
 // Derzhavin alley. Edge plantings set back behind the mapped footway.
 for(let j=0;j<12;j++){
  const q=r.at(7418+4.57*j,16+random()*3),h=world.ground(q.x,q.z);
  if(j%2===0)birch(b,[q.x,h,q.z],6.1+random()*3.8,j%3,random,true,winter);
  if(!winter)bush(b,[q.x,h,q.z],1.22+random()*.72,j%5,random,true)
 }
}
