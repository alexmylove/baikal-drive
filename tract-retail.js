// Original procedural facades. Plan from OSM 445262804 and 656379022.
// Heights, facade divisions, planting and parking markings are estimates.
import {axis,at,boardTexture,roadSign} from './mesh.js';
import {rng,fuelDepth,mix,smooth,limit} from './route.js';
import {band} from './city-parts.js';
import {birch,bush} from './verge.js';
const frame=0x46525b,trim=0xb6b8af,glass=0x436a83;
function nameplate(g,p,name,y,s,w,h,color,back){
 const tex=boardTexture(1024,176,(c,W,H)=>{
  if(back){c.fillStyle=back;c.fillRect(0,0,W,H)}
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  if(name==='Новая Дача'&&!back){
   // Stacked roof lettering visible in the mall's public photograph.
   c.font='italic bold 53px Georgia';c.fillText('Новая',W*.643,28,415);
   c.font='bold 136px Georgia';c.fillText('Дача',W*.5,98,W-19)
  }else{
   c.font='900 151px Arial';c.fillText(name,W*.5,H*.55,W-10)
  }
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
// 12A. The foreground of the DEM varies across individual stalls. Use the
// local road elevation and feather the service aisles back into the slope.
// The 0.132 m offset is the same clearance used by pavingLevel.
export function novaGround(r,p,h){
 const s=p.s,d=p.d;
 const reach=smooth(s,13824,13856)*(1-smooth(s,13997,14036))*smooth(d,9,12)*(1-smooth(d,53,88));
 const deck=r.raw(13930,2)-.134+(s-13930)*.006;
 const t=smooth(d,11,29)*smooth(s,13853,13899)*(1-smooth(s,13953,13999));
 return mix(h,mix(p.y+.015,deck,t)-.132,reach)
}
function novaParking(world,b){
 const r=world.route;
 const atGrade=(s,d,h=.037)=>{
  const p=r.at(s,d);
  const margin=Math.min(s-13876,13973-s,rim(s)-d);
  return [p.x,world.paving(p.x,p.z)+h-.17*(1-smooth(margin,0,2)),p.z]
 };
 const rim=s=>40+Math.max(0,Math.abs(s-13932)-16)*.23;
 for(let s=13876;s<13973;s+=2){
  const t=Math.min(s+2,13973);
  for(let d=13;d<Math.max(rim(s),rim(t));d+=2){
   const a=Math.min(rim(s),d),c=Math.min(rim(t),d),u=Math.min(rim(s),d+2),v=Math.min(rim(t),d+2);
   b.road.quad(atGrade(s,a),atGrade(s,u),atGrade(t,v),atGrade(t,c),world.winter?0xfbfafa:0xb9bcb9,[d/6.4,s/6.4,(d+2)/6.4,t/6.4],[0,1,0])
  }
 }
 // Leave 12A/2 and the two aisles open. No stalls inside the shop.
 const paint=(s,d)=>atGrade(s,d,.058);
 for(const [s,n] of [[13883,6],[13916,6],[13936,7],[13958,4]])stalls(b,paint,s,n,18.5,23.64)
}
// Side shop 838952470. The mall's outdoor kiosk photo shows a shallow
// barrel roof, dark plinth, white frames and two-tone fascia. The
// photographed tenant is not securely tied to this footprint. Keep 12A/2.
export function novaKiosk(world,b,g,poly){
 const [x,z]=poly[3],[u,v]=poly[0],w=Math.hypot(u-x,v-z);
 const p=axis((x+u)*.5,world.paving(x,z),(z+v)*.5,Math.atan2(v-z,u-x));
 const panel=(a,h,s,l,t,d,c)=>b.solid.box(p,a,h,s,l,t,d,c);
 panel(0,-.6,3.69,w,4.09,7.36,0xe0d6bf);
 b.solid.contact?.box(...at(p,0,-.6,3.69),p.h,w,7.36,4.09,'nova-kiosk');
 panel(0,-.3,.04,w,.71,.16,0x493530);
 const S=b.solid,edge=0x46302d,light=0xf3f0e7;
 panel(0,3.05,3.66,w+.13,.49,7.54,edge);
 panel(0,3.08,-.152,w-.1,.55,.191,0xbc2534);
 band(S,p,0,3.08,-.25,w-.1,.234,0xdd642f);
 panel(0,.019,0,w,.3,.2,edge);
 // Two lights on either side of the entrance. Preserve the doorstep and
 // its physical coordinates exactly, including the offset from centre.
 const entry=w*(2.5/6-.5);
 const splits=[-w/2,-w/3,entry-w/12,entry+w/12,(entry+w/12+w/2)*.5,w/2];
 for(let i=0;i<5;i++){
  const a=(splits[i]+splits[i+1])*.5,L=splits[i+1]-splits[i],door=i===2;
  panel(a,door?.03:.31,-.04,L-.074,door?2.97:2.68,.12,light);
  band(S,p,a,door?.18:.439,-.131,L-.255,door?2.705:2.443,i%2?0x435459:0x39494d);
  band(S,p,a,2.499,-.14,L-.25,.38,0x637580);
  band(S,p,a,2.421,-.165,L-.111,.08,light);
  band(S,p,a,.955,-.166,L-.112,.062,light);
  if(door){
   panel(a+.52,.94,-.214,.045,.63,.059,light);
   panel(a,.017,-.394,1.67,.136,.51,0x827874);
   S.contact?.box(...at(p,a,.017,-.394),p.h,1.67,.51,.136,'kiosk-step');
   band(S,p,a+.476,.131,-.17,.062,2.291,light)
  }
 }
 // Eight roof strips and two end profiles. The back stays a plain wall.
 const crown=(x,i)=>at(p,x,3.535+.504*Math.sin(Math.PI*i/8),-.086+i*7.53/8);
 for(let j=0;j<8;j++){
  const a=w*.5+.087;
  S.quad(crown(-a,j),crown(a,j),crown(a,j+1),crown(-a,j+1),world.winter?0xe8eced:j%2?0x7d807e:0x868983);
  for(const k of [-1,1]){
   const v=(i)=>crown(k*a,i),u=at(p,k*a,3.535,3.679);
   const start=k<0?j:j+1,end=k<0?j+1:j;
   S.tri(v(start),v(end),u,0xe4daca,undefined,[p.rx*k,0,p.rz*k])
  }
 }
 for(const a of [-1,1]){
  const side=axis(p.x,p.y,p.z,p.h-a*Math.PI/2),z=-w*.5;
  // The flanks are seen on the approach, on the return and from the car park.
  for(const [s,L] of [[2.27,2.87],[5.39,2.87]]){
   band(S,side,a*s,1.063,z-.04,L+.139,1.586,light);
   band(S,side,a*s,1.14,z-.065,L,1.42,0x516570);
   band(S,side,a*s,1.14,z-.086,.075,1.42,light);
   band(S,side,a*s,2.182,z-.085,L,.065,light)
  }
 }
 nameplate(g,p,'12А/2',3.369,-.262,2.71,.46,'#ffedcd')
}
function novaDoor(b,p,x,w){
 const c=0xaabfc3;
 b.solid.box(p,x,-.24,-.37,w,3.39,.63,0x243d4a);
 b.solid.contact?.box(...at(p,x,-.24,-.37),p.h,w,.63,3.39,'nova-portal');
 for(const a of [-1,1]){
  b.solid.box(p,x+a*w*.23,.09,-.72,w*.451,2.68,.089,0x52778a);
  b.metal.box(p,x+a*.18,.9,-.81,.044,.92,.04,c)
 }
 b.solid.box(p,x,2.95,-.75,w+.08,.26,.21,c)
}
export function novaDacha(world,b,g,poly){
 // 445262804. Entrance node 6408665446 is at the bend between faces
 // 7 and 8. Keep the glass gallery separate from the roadside shop.
 const level=world.route.at(13930).y-.21,H=13.85,top=world.winter?0xe5e8ea:0x7a8281;
 const center=[-8070,level+H,-10716],blue=0x15668d,navy=0x16486d,sand=0xc7ad83;
 for(let i=0;i<poly.length;i++){
  const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],w=Math.hypot(u-x,v-z);
  const p=axis((x+u)*.5,level,(z+v)*.5,Math.atan2(v-z,u-x));
  const box=(a,h,s,l,t,d,c)=>b.solid.box(p,a,h,s,l,t,d,c);
  const wall=(y,h,d,c)=>box(0,y,d,w+.045,h,.24,c);
  const front=i>=3&&i<=8;
  wall(-5,H+5,.11,front?blue:0xd3be9a);
  b.solid.tri(center,[x,level+H,z],[u,level+H,v],top);
  wall(H-.2,.36,0,front?navy:top);
  if(!i)continue;
  for(const height of [4.25,9.16])wall(height,.27,-.107,front?navy:frame);
  const n=Math.ceil(w/2.32),pitch=w/n;
  for(let j=0;j<n;j++){
   const a=pitch*(j+.5-n*.5);
   if(front){
    // Flush panes, shadows and mullions only need the outward face.
    band(b.solid,p,a,.19,-.189,pitch-.095,3.59,j%3?0x385569:0x416779);
    band(b.solid,p,a,2.79,-.196,pitch-.095,.811,j%3?0x476879:0x567681);
    band(b.solid,p,a,2.74,-.207,pitch,.063,navy);
    if((i===4||i===6)&&j>0&&j<n-1){
     box(a,5.36,-.154,pitch-.06,3.17,.21,sand);
     box(a,8.14,-.27,pitch-.08,.32,.054,0xa78d69)
    }
    if(i===3||i===7||i===8){
     band(b.solid,p,a,4.68,-.191,pitch-.084,8.31,0x4a727f);
     band(b.solid,p,a,10.95,-.196,pitch-.09,1.72,0x698799)
    }
    for(const h of [6.18,7.89,10.94,12.67])band(b.solid,p,a,h,-.242,pitch,.046,navy);
    band(b.solid,p,a-pitch*.5,4.48,-.236,.043,9.24,navy)
   }else{
    band(b.solid,p,a,5.39,-.152,pitch-.063,3.61,glass);
    band(b.solid,p,a,7.651,-.166,pitch-.046,.081,frame);
    if(j%4===0)box(a,0,-.191,.97,H,.42,0xbcaa8d)
   }
  }
  if(!front)continue;
  // Projecting gallery. Supports have individual column contacts, the
  // full-height void under the balcony stays open.
  box(0,3.72,-1.57,w+.28,.56,3.3,sand);
  box(0,4.26,-1.57,w+.31,.11,3.36,top);
  const m=Math.max(1,Math.ceil(w/4.9));
  const columns=i===5?[-5.98,-3.46,3.46,5.98]:i===7?[-1.34]:i===8?[1.49]:
    Array.from({length:m},(_,j)=>w*((j+.5)/m-.5));
  for(const a of columns)box(a,-.61,-2.85,.49,4.35,.53,blue);
  for(let j=0;j<n;j++)box(j*pitch-w*.5,4.34,-3.16,.055,1.04,.051,navy);
  for(const h of [4.68,5.325])box(0,h,-3.16,w+.22,.056,.057,navy);
  if(i===5){
   novaDoor(b,p,0,5.91);
   // Two-tone raised bay clad in stone and glass, two vertical shop directories.
   box(0,4.37,-1.42,5.37,6.99,2.69,0x93b0b3);
   box(0,4.44,-2.81,4.96,4.62,.19,0x375970);
   for(const a of [-1,1]){
    box(a*2.68,4.38,-1.54,.195,4.71,2.24,0x34576a);
    for(const y of [6.12,7.78])box(a*2.68,y,-1.56,.213,.073,2.48,navy);
    box(a*4.14,5.01,-.65,2.53,3.39,1.31,0xb19161);
    box(a*4.14,5.03,-1.38,2.29,2.66,.21,0x43586a);
    box(a*6.11,4.52,-.49,1.354,8.88,.93,navy);
    for(let j=0;j<8;j++)box(a*6.11,4.77+j*1.058,-.99,1.216,.87,.14,[0xe4ede7,0xd2c4b7,0xa7c6cc][j%3]);
    box(a*3.06,H,.09,.11,1.79,.11,frame)
   }
   for(let i=-2;i<=2;i++)box(i*.82,4.43,-2.94,.058,4.69,.066,navy);
   for(const h of [6.12,7.78,9.04])box(0,h,-2.933,5.24,.065,.059,navy);
   // The operator's facade views show a cream course wrapping both
   // returns above the glazing. Keep the existing bay envelope.
   const course=(y,h,c)=>{
    band(b.solid,p,0,y,-2.78,5.4,h,c);
    for(const a of [-1,1]){
     const edge=axis(p.x,p.y,p.z,p.h-a*Math.PI/2);
     band(b.solid,edge,-a*1.43,y,-2.7,2.7,h,c)
    }
   };
   course(9.96,.45,0xe3ded1);
   course(10.41,.03,0xbab9af);
   course(10.44,.45,0xeee9dc);
   course(9.25,.04,0x496a72);
   nameplate(g,p,'Новая Дача',15.19,-.31,10.9,2.58,'#2db458');
   nameplate(g,p,'FOOD MARKET',4.048,-3.28,6.49,.526,'#164b83','#edd3a5')
  }
  if(i===4||i===6)nameplate(g,p,'Новая Дача',6.99,-.339,i===4?7.36:3.62,i===4?1.49:.92,'#27704d','#f9eed0');
  if(i===7||i===8)novaDoor(b,p,(i===7?1:-1)*(w*.5-1.13),2.13)
 }
 novaParking(world,b)
}
// Public record confirms only the 12th km, not the individual portal's
// chainage. Conditions come from Route and match the in-car instruments.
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
 const speed=limit(14096);
 // Reuse a single canvas. Wetness can change while this segment is loaded.
 const tex=boardTexture(768,168,()=>{}),c=tex.image.getContext('2d');
 let last=-1;
 function refresh(){
  const state=r.winter?2:r.wetness>(last===1?.12:.20)?1:0;
  if(last===state)return;
  last=state;
  c.fillStyle='#11191c';c.fillRect(0,0,768,168);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffbe50';
  c.font='bold 66px Arial';c.fillText('ЛИСТВЯНКА  ↑',295,46,544);
  c.font='bold 57px Arial';c.fillStyle=state?'#ffd18c':'#ffb643';
  c.fillText(['СУХО','МОКРО','СНЕГ'][state]+'   '+(r.winter?'−16':'+20')+' °C',295,126,531);
  c.beginPath();c.arc(675,84,66,0,2*Math.PI);c.strokeStyle='#ff5931';c.lineWidth=11;c.stroke();
  c.font='bold 81px Arial';c.fillStyle='#ffdc96';c.fillText(speed,675,89,108);
  c.fillStyle='#11171a66';
  for(let x=0;x<768;x+=6)c.fillRect(x,0,1,168);
  for(let y=0;y<168;y+=6)c.fillRect(0,y,768,1);
  tex.needsUpdate=true
 }
 refresh();
 roadSign(g,p,0,6.98,-.771,9.13,1.98,tex).onBeforeRender=refresh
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
