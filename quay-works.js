// Temporary works at the Nizhnyaya Naberezhnaya / Lenina turn.
// Observed in 2026 views at 552.94, 572.13, 588.59 and 608.01 m.
// Locations, opening dimensions, vehicle mix and crane heights are estimates.
// No photography is used as a game asset.
import {axis,at,raise,quadRoad,roadSign,boardTexture} from './mesh.js';
import {width,mix,smooth,rng} from './route.js';
import {quayCar} from './quay-parked.js';
import {birch,bush} from './verge.js';
import {retainingSection} from './quay-retaining.js';
import {earthSampler} from './road-ground.js';

const steel=0x5d6160, zinc=0x959b9c, deep=0x2d3539, chalk=0xd4d3cb, iron=0x353c3d;
const pi=Math.PI;
const rim=s=>s<547?retainingSection(s,1).d:13.75+6.75*smooth(s,587,622)-6.35*smooth(s,623,652);
const apron=(s,d)=>.004+.151*smooth(d-width(s).edge,0,.5);
const pt=(r,s,d,y)=>at(r.at(s),d,y);
const grade=(r,s,d)=>pt(r,s,d,apron(s,d));
function edgeBox(c,a,b,width,h,tag){
 const dx=b[0]-a[0],dz=b[2]-a[2];
 c?.box((a[0]+b[0])/2,Math.min(a[1],b[1])-.08,(a[2]+b[2])/2,
  Math.atan2(dx,-dz),width,Math.hypot(dx,dz)+.015,h+Math.abs(a[1]-b[1])+.08,tag)
}
function paving(r,b,winter){
 // An off-lane paved shoulder. Only the replacement curb is omitted;
 // all original road quads remain underneath the original four lanes.
 const c=winter?0xe0e5e7:0xb8b8b8;
 for(let s=542;s<670;s+=2){
  const t=s+2,a=r.at(s),z=r.at(t),l=width(s).edge,m=width(t).edge;
  const qa=[l,l+.5,rim(s)+.12],qb=[m,m+.5,rim(t)+.12];
  for(let i=0;i<2;i++){
   const h=i?.155:.004;
   b.road.quad(at(a,qa[i],h),at(a,qa[i+1],.155),at(z,qb[i+1],.155),at(z,qb[i],h),
    c,[qa[i]/6.4,s/6.4,qa[i+1]/6.4,t/6.4],[0,1,0]);
  }
  if(s===542||t===670){
   const f=s===542?a:z,q=s===542?qa:qb;
   b.solid.quad(at(f,q[0],-.38),at(f,q[2],-.38),at(f,q[2],.155),at(f,q[0],.004),steel)
  }
 }
 // The low inner parapet runs out into a broad light-paved corner.
 for(let s=520;s<618;s+=2){
  const t=s+2,a=r.at(s),z=r.at(t);
  const end=u=>u<585.7?retainingSection(u,-1).d:12+7.6*smooth(u,585.7,597)-7.6*smooth(u,601,618);
  const l=-end(s),m=-end(t),u=width(s).l,v=width(t).l;
  const scale=s<586?5.8:1.08;
  quadRoad(s<586?b.road:b.sidewalk,a,z,l,u-.084,m,v-.084,.133,.133,
   winter?0xd4d8dc:s<586?0x92908c:0xdaeeff,[l/scale,s/scale,u/scale,t/scale]);
  quadRoad(b.solid,a,z,u-.18,u+.01,v-.18,v+.01,.141,.141,s%6?0xa9a89f:0x9f9e96);
 }
}
function panels(r,b,winter){
 const cap=winter?0xdae0df:0x9a9c98;
 // Stagger the seams in a battered concrete foot, fluted sheet and a
 // translucent dust screen. One collision prism per panel, no rib colliders.
 // 2026 follow-through on Lenina: the dark panels remain on the right
 // after m696 and stop just before the side junction. Retain the original
 // panel breaks through 696. Ease only the outgoing fence toward the
 // sidewalk (source projection disagrees slightly with native lane width).
 // At least 1.8 m to the original curb; no narrowing the actual lanes.
 const fenceEnd=731.2,frontD=s=>mix(rim(s),width(s).r+2.03,smooth(s,670,694));
 const point=(s,h,off=0)=>pt(r,s,frontD(s)+off,.155+h);
 for(const [a,z,count,front] of [[547,622,28,false],[622,696,32,true],[696,fenceEnd,15,true]]){
  const base=s=>front?0:2.324-.89*smooth(s,547,569);
  for(let i=0;i<count;i++){
   const s=mix(a,z,i/count),t=mix(a,z,(i+1)/count);
   const p=(h,d=0)=>point(s,h,d),q=(h,d=0)=>point(t,h,d);
   const top=front?3.84:5.94,start=top,low=base(s),end=base(t);
   const post=(pos,h)=>b.metal.rod(pos(0),pos(h),.061,front?0x646e6f:steel,4);
   const wall=front?3.84:2.73;
   if(!front){
    b.solid.quad(p(-.46,-.36),q(-.46,-.36),q(end),p(low),i%4?0x95958e:0x9f9e96,undefined,undefined,.8);
    b.solid.rod(p(-.11,-.31),p(low),.018,0x676863,4);
    b.solid.rod(p(low),q(end),.049,cap,4)
   }
   const col=front?[0x1b2532,0x1d2735,0x212b3a,0x202935][i%4]:(i%3?0xa9afb1:0x969da0);
   b.metal.quad(p(front?-.49:low),q(front?-.49:end),q(wall),p(wall),col);
   b.metal.rod(p(wall),q(wall),.048,front?0x252b2e:zinc,4);
   post(p,start+.095);if(i+1===count&&z!==696)post(q,top+.095);
   if(!front){
    // Thin light and dark facets catch the corrugation at glancing angles.
    for(let k=1;k<14;k++){
     const u=k/14,f=mix(s,t,u),h=mix(low,end,u);
     const l=point(f-.031,h,-.025),v=point(f,h,-.055);
     b.metal.quad(l,v,raise(v,wall-h),raise(l,wall-h),0x737e83)
    }
    b.shelterGlass.quad(p(wall),q(wall),q(top),p(start),0x535456);
    b.metal.rod(p(start),q(top),.044,0x686967,4);
    b.metal.rod(p(start-.07),p(wall,1.04),.037,steel,4)
   }else{
    // Rib edges in the panel plane. Interpolate between post bases
    // instead of sampling around the outside of a curved corner.
    const facet=(f,d)=>{const a=p(-.16,d),z=q(-.16,d);return a.map((v,k)=>mix(v,z[k],f))};
    const ribs=Math.ceil(Math.hypot(p(0)[0]-q(0)[0],p(0)[2]-q(0)[2])/.22);
    for(let k=1;k<ribs;k++){
     const x=facet((k-.23)/ribs,-.006),y=facet(k/ribs,-.039);
     b.metal.quad(x,y,raise(y,wall+.154),raise(x,wall+.154),0x111823)
    }
    if(i%4===0)b.metal.rod(p(.23,.88),p(wall-.08),.049,iron,4)
   }
   edgeBox(b.physical,p(0,front?0:-.12),q(0,front?0:-.12),front?.17:.44,top,'quay-hoarding')
  }
 }
 // The last photo before crossing still shows the road-facing fence;
 // the next has passed its end. Close the terminal edge of that panel
 // rather than inventing the former 12m transverse wall inside the site.
 const p=point(fenceEnd,-.44,-.055),q=point(fenceEnd,-.44,.055);
 b.metal.quad(p,q,raise(q,4.28),raise(p,4.28),deep)
}
function volumes(r,b,winter){
 // The observed dark gable and a small windowed site cabin are temporary.
 // Only the visible elevations get vertical ribs and window reveals.
 const hall=(s,d,h,wide,length,heading,office)=>{
  const a=r.at(s,d),p=axis(a.x,a.y-.35,a.z,heading*pi/180);
  const P=(x,y,z)=>at(p,x,y,z),w=wide/2,l=length/2;
  const color=office?0x9a7165:0x535756;
  b.solid.box(p,0,-.75,0,wide,h+.75,length,color);
  b.physical?.box(p.x,p.y-.75,p.z,p.h,wide,length,2,office?'quay-cabin':'quay-shed');
  if(office){
   for(const base of [1.01,4.25])for(const x of [-2.46,-.76,.94,2.64]){
    b.solid.box(p,x,base,-l,1.58,2.22,.14,0xbda495);
    b.glass.box(p,x,base+.14,-l-.074,1.32,1.89,.084,0x39464a);
    b.metal.box(p,x,base+1.53,-l-.123,1.33,.061,.05,steel);
    b.metal.box(p,x,base+.14,-l-.123,.058,1.89,.05,steel)
   }
   b.solid.box(p,0,h,0,wide+.23,.19,length+.24,winter?chalk:iron);
   b.solid.box(p,0,3.54,0,wide+.12,.14,length+.15,0x674a43);
   return
  }
  const ridge=h+1.81;
  for(const z of [-l,l])b.solid.tri(P(-w,h,z),P(w,h,z),P(0,ridge,z),deep,undefined,[p.fx*Math.sign(z),0,p.fz*Math.sign(z)]);
  for(const sign of [-1,1]){
   const A=P(0,ridge,-l-.35),B=P(w*sign+.34*sign,h-.11,-l-.35);
   const C=P(w*sign+.34*sign,h-.11,l+.35),D=P(0,ridge,l+.35);
   b.metal.quad(A,B,C,D,winter?0xdfe2e3:0x8b8b83);
   b.metal.rod(A,B,.086,deep,5);
   b.metal.rod(B,C,.069,iron,5);
   for(let i=0;i<20;i++){
    const z=mix(-l,l,i/19);
    b.metal.rod(P(0,ridge+.015,z),P(sign*w,h+.045,z),.023,0x686960,3)
   }
  }
  for(let i=-9;i<=9;i++){
   const x=w*i/10;
   b.metal.box(p,x,.1,-l,.063,h-.1+1.8*(1-Math.abs(x)/w),.074,deep)
  }
 };
 hall(610.3,29.3,5.87,12.6,16.9,247,false);
 hall(637.2,24.5,6.86,8.48,5.86,253,true);
 // Bare slab and upright reinforcement seen from the outgoing tangent.
 // A single low box per block, independent of the decorative bar count.
 for(const s of [648,663,678]){
  const p=r.at(s,23.41),h=4.81;
  b.solid.box(p,0,-.8,0,9.52,h+.56,15.2,0x848582);
  b.solid.box(p,0,h-.24,0,10.15,.42,15.43,0xb7b3a7);
  b.physical?.box(p.x,p.y-.48,p.z,p.h,10.15,15.43,2,'quay-slab');
  for(let i=0;i<30;i++){
   const k=i*.49-7.15;
   b.metal.rod(at(p,-4.43,h,k),at(p,-4.43,h+(i%7===0?2.23:1.04),k),.026,0x654636,3)
  }
  for(const u of [.55,.95])b.metal.rod(at(p,-4.43,h+u,-7.2),at(p,-4.43,h+u,7.2),.023,0x6d503a,3)
 }
}
// Bearing-fit approximate 2026 anchors, in the existing world coordinates.
function crane(r,b,x,z,s,height,bearing,reach,rise,color,trim,far,earth){
 const a=r.past(x,z,s),y=earth?earth(x,z):a.y-.32,p=axis(x,y,z,bearing*pi/180),P=(x,y,z)=>at(p,x,y,z);
 const m=b.metal,h=height,half=.71,rod=(a,z,rad=.042,col=color)=>m.rod(a,z,rad,col,3);
 // Match the native terrain triangles. Distant structures use only a
 // two-metre coarse foundation/body contact, not aerial truss colliders.
 // The near crane has separate foundation and mast, no overhead cables.
 b.solid.box(p,0,-.29,0,3.98,.98,3.98,0x737473);
 b.physical?.box(p.x,p.y-.29,p.z,p.h,3.98,3.98,far?2.29:.98,'quay-crane-base');
 if(!far)b.physical?.box(p.x,p.y+.68,p.z,p.h,1.56,1.56,h-.68,'quay-crane-mast');
 const n=Math.ceil((h-1.6)/(far?5.7:2.17));
 for(const side of [-1,1]){
  const X=half*side;
  for(const z of [-half,half])rod(P(X,.7,z),P(X,h,z),.084);
  for(let i=0;i<n;i++){
   const y=.7+(h-1.6)*i/n,u=.7+(h-1.6)*(i+1)/n,k=i%2?-half:half;
   rod(P(X,y,-half),P(X,y,half),.044);
   rod(P(X,y,k),P(X,u,-k),.053);
   rod(P(-half,y,X),P(half,y,X),.044);
   rod(P(k,y,X),P(-k,u,X),.053)
  }
 }
 m.box(p,0,h-.95,0,2.38,.63,2.34,trim);
 m.box(p,0,h-.31,0,1.81,.49,1.81,iron);
 m.box(p,-1.03,h-.1,1.19,1.17,1.68,1.58,trim);
 b.glass.box(p,-1.09,h+.39,1.27,1.18,.97,1.65,0x30414d);
 m.box(p,-1.06,h+1.35,1.18,1.38,.16,1.91,chalk);
 m.box(p,0,h,-5.7,1.85,.45,10.6,trim);
 for(let i=0;i<4;i++)b.solid.box(p,0,h-.95,-10.85+i*.67,1.98,2.09,.61,0x77766b);
 const H=z=>h+rise*Math.max(0,z)/reach,top=P(0,h+1.23,0);
 rod(top,P(0,H(reach)+1.23,reach),.086,trim);
 // Keep source silhouette on distant cranes, with fewer subdivisions
 // than the close truss. Jib pitch is perspective-fit, not a survey.
 for(const k of [-.69,.69]){
  rod(P(k,h,-11.2),P(k,h,0),.084,trim);
  rod(P(k,h,0),P(k,H(reach),reach),.084,trim);
  const count=Math.ceil((reach+11.2)/(far?5.4:2));
  for(let i=0;i<count;i++){
   const z=mix(-11.2,reach,i/count),t=mix(-11.2,reach,(i+1)/count);
   const v=P(0,H((z+t)/2)+1.23,(z+t)/2);
   rod(P(k,H(z),z),v,.046,trim);rod(v,P(k,H(t),t),.046,trim);
   if(k<0)rod(P(k,H(z),z),P(-k,H(z),z),.044,trim)
  }
  rod(P(k,h,-11.2),P(0,h+1.23,0),.044,steel)
 }
 m.box(p,0,H(reach*.59)-.17,reach*.59,1.48,.29,.85,iron);
 for(const k of [-.16,.16])rod(P(k,H(reach*.59),reach*.59),P(k,h*.58,reach*.59),.022,iron);
 m.box(p,0,h*.58-.49,reach*.59,.47,.56,.45,trim)
}
function forecourt(r,b,winter,g,palette,uv,trafficBoard,bulbs){
 const park=(s,d,ang,style,col)=>{
  b.parkingRow=s<597?"works-parallel":s<628?"works-central":"works-outgoing";
  const p=r.at(s,d),y=apron(s,d),a=ang*pi/180;
  const grade=Math.tan(p.slope)/(1+Math.max(0,r.at(s-1).h-r.at(s+1).h)*d*.5);
  quayCar(b,[p.x,p.y+y+.012,p.z],p.h+a,grade*Math.cos(a),-grade*Math.sin(a),style,palette[col],
   Math.floor(s)%5,uv)
 };
 // Parallel wagons by the foot of the wall, then nose-in parking.
 // Leave the service gate, both lamp bases and the inside lanes clear.
 for(const [i,s] of [551.8,557.9,564.1,570.4,576.9,583.1,588.57,593.9].entries())
  park(s,9.78+.12*(i%3),i===1?180:0,[2,1,3,2,2,3,2,2][i],[0,4,10,1,2,4,1,0][i]);
 for(const [i,s] of [597.1,599.83,602.55,605.33,608.07,610.92,613.62,616.4].entries())
  park(s,11.44,i%4===0?78:-101,i===6?4:i%3===2?2:1,[6,2,4,10,4,2,4,1][i]);
 for(const [i,s] of [628.3,631.24,634.02,636.91,639.91,642.8,649.6,652.75,655.64,658.73,661.71,664.68].entries())
  park(s,10.82,i%3===1?89:-90,i===4?4:i%3===0?2:1,[0,1,10,2,0,1,6,0,1,4,0,1][i]);
 // Pair of angled lamp heads and slack wires at the temporary boundary.
 const pole=(s,d)=>{
  const p=r.at(s,d);
  b.metal.rod(at(p,0,-.46),at(p,0,8.64),.134,0x76736b,7,.082);
  b.physical?.circle(p.x,p.y-.28,p.z,.142,8.94,'quay-post');
  for(const side of [-1,1]){
   const k=side*1.72;
   b.metal.rod(at(p,0,8.1),at(p,k*.25,9.24),.046,steel,4);
   b.metal.rod(at(p,k*.25,9.24),at(p,k,9.69),.042,steel,4);
   b.metal.box(p,k,9.6,0,.78,.173,.318,iron);
   b.lit.box(p,k,9.57,0,.72,.05,.284,0xf5ecd1);
   bulbs?.push([...at(p,k,9.53),false])
  }
  return p
 };
 const near=pole(615.3,18.2),far=pole(646,13.2),left=r.at(612,width(612).l-.85);
 const wire=(a,z,h,slack)=>{
  let old=at(a,0,h);
  for(let i=1;i<=8;i++){
   const t=i/8,v=[mix(a.x,z.x,t),mix(a.y,z.y,t)+h-4*t*(1-t)*slack,mix(a.z,z.z,t)];
   b.metal.rod(old,v,.017,iron,3);old=v
  }
 };
 wire(near,far,7.4,.63);wire(near,far,6.1,.78);
 wire(near,left,7.12,.39);wire(near,left,6.83,.56);
 trafficBoard(b,axis(near.x,near.y,near.z,252*pi/180),0,2.16,-.19,.81,.81,'park');
 const p=r.at(606.3,16.4);
 b.metal.rod(at(p,0,-.23),at(p,0,2.92),.044,zinc,5);
 b.physical?.circle(p.x,p.y-.2,p.z,.052,3.13,'quay-sign');
 roadSign(g,p,0,2.53,-.075,.925,.925,boardTexture(128,128,c=>{
  c.fillStyle='#653527';c.beginPath();c.arc(64,64,63,0,2*pi);c.fill();
  c.fillStyle='#e2b54d';c.beginPath();c.arc(64,64,54,0,2*pi);c.fill();
  c.fillStyle='#302c28';c.font='bold 62px Arial';c.textAlign='center';c.fillText('40',64,86)
 }),-.33);
 // Plain notice panels; lettering was not legible in the supplied view.
 const a=r.at(629.1,rim(629.1)-.58),board=axis(a.x,a.y,a.z,253*pi/180);
 b.solid.box(board,-.62,1.29,0,2.93,1.45,.11,0xc3ac4e);
 b.solid.box(board,1.72,1.29,0,1.58,1.45,.11,0xd1d3c9);
 for(let j=0;j<4;j++)b.solid.box(board,-.71,1.57+j*.22,-.058,2.34,.039,.018,0xa88b39);
 // A low trimmed edge beside the park. Keep the cross-paths open.
 const rand=rng(25721);
 for(const [a,end] of [[621,635],[642,659],[667,681]]){
  for(let s=a;s<end;s+=2){
   const t=Math.min(end,s+2),u=pt(r,s,-12.63,.02),v=pt(r,t,-12.63,.02);
   const p=r.at((s+t)/2,-12.63),len=Math.hypot(u[0]-v[0],u[2]-v[2]);
   b.solid.box(p,0,-.17,0,.777,.827,len+.015,winter?0x93988a:0x556333);
   edgeBox(b.physical,u,v,.82,.657,'quay-hedge');
   if(winter)b.solid.box(p,0,.65,0,.83,.087,len+.025,0xe3e5e8);
   else for(let k=0;k<5;k++)bush(b,pt(r,mix(s,t,(k+.5)/5),-12.31,.034),.76+rand()*.07,2,rand,false)
  }
 }
 for(const s of [646,680]){
  // Supplement the existing inward arm, reusing its pole and contact.
  const a=r.at(s,width(s).l-.85);
  for(const z of [-1,1]){
   b.metal.rod(at(a,0,8.62),at(a,-.42,9.36,z*.51),.052,steel,4);
   b.metal.rod(at(a,-.42,9.36,z*.51),at(a,-.94,9.75,z*1.52),.044,steel,4);
   b.metal.box(a,-.94,9.69,z*1.52,.68,.122,.42,iron);
   b.lit.box(a,-.94,9.64,z*1.52,.65,.051,.37,0xf5ecd1);
   bulbs?.push([...at(a,-.94,9.6,z*1.52),false])
  }
 }
 
 for(const [s,d,h,kind] of [[560,-16.8,10.9,1],[570.7,-16.6,12.2,0],[577.4,-14.97,11.8,0],[580.2,-15.1,9.3,1],[583.6,-16.3,10.2,2],[591.4,-24.3,8.9,1]]){
  const k=r.at(s,d);
  birch(b,[k.x,k.y+(s<583?.6:-.19),k.z],h,kind,rand,true,winter)
 }
}
export function quayWorks(r,batches,winter,group,palette,uv,trafficBoard,bulbs){
 batches.quayRoofs=[];
 const b={...batches,physical:batches.metal.contact};
 // Decorative diagonals never become hundreds of invisible obstacles.
 for(const k of ['metal','solid','concrete'])b[k]=Object.assign(Object.create(batches[k]),{contact:null});
 paving(r,b,winter);panels(r,b,winter);volumes(r,b,winter);
 // Four distinct masts, independently visible in adjacent Yandex
 // 2026 views. Actual ground offsets span 23/110/150/205 metres.
 const earth=b.physical?.world?earthSampler(b.physical.world):null;
 crane(r,b,-18507.188,-15692.140,706,36.3,-45.79,57.03,2.26,0x586252,0x697b55,false,earth);
 crane(r,b,-18626.087,-15646.343,719,42.8,64.99,74.28,.89,0x743c37,0x92453c,true,earth);
 crane(r,b,-18606.167,-15730.494,653,55.8,-50.15,66.29,-.06,0x69403c,0x93483e,true,earth);
 crane(r,b,-18701.337,-15723.420,652,39.5,172.62,63.61,.49,0x68725d,0x819166,true,earth);
 forecourt(r,b,winter,group,palette,uv,trafficBoard,bulbs)
}
