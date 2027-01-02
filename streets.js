import * as T from 'three';
import {zeonHump,schoolHump,baikalRail,width,isTown,onCoast,limit,clamp,smooth,mix,LENGTH,FUEL,fuelDepth,fuelIsland,islandInset,rng} from './route.js';
import {northBay,northZebra,parkEnd,officeFrontage,squareEntry,instituteEdge,squareSpan} from './lenina-north.js';
import {gateBay,gateSignal,foundersHeads,foundersPark} from './quay-start.js';
import {bush} from './verge.js';
import {at,raise,axis,Batch,quadRoad,roadSign,boardTexture} from './mesh.js';

import {shoulderWalk,quay,hotelAccess} from './lake-profile.js';
import {centreSolid,signedSpeeds,twoLaneTract} from './road-edge.js';
import {tractDetails,shoulder as tractShoulder} from './tract-verge.js';
import {underSpanPlan} from './tract-spans.js';
import {dualRoad,returnCrossings} from './tract-world.js';
import {westPoint} from './tract.js';
import {legacyLamp,accentPole} from './city-street.js';
import {openings,exitNear,exitFlare} from './crossings.js';
import {powerLines,spanWire} from './trolley-wire.js';
import {signalState,stopOffset} from './traffic.js';
import {serviceArea,pavedAt} from './fuel-stops.js';
import {mark} from './history-tags.js';
import {trimRingMedian,trimRingEntry} from './city-junction-clearance.js';
export {signalState};
// Elovy #760–761. Approximate dimensions in the crossing's local frame.
// Independent galvanized triangular cantilevers, not a continuous span.
function elovyFrames(r,b,s){
 const p=r.at(s-3),m=b.metal,steel=0x9ca5aa,web=0x858f97,shoe=0x646e74;
 for(const side of [-1,1]){
  const mast=side<0?-7.05:8.60,tip=side*1.04;
  // Buried toe and tapered pole share the native vertical rod contact.
  m.rod(at(p,mast,-.40),at(p,mast,6.70),.164,steel,10,.119);
  m.box(p,mast,-.18,0,.39,.066,.39,shoe);
  m.box(p,mast,5.83,0,.35,.19,.54,shoe);
  m.box(p,mast,6.58,0,.31,.16,.34,steel);
  const bays=side<0?6:7;
  const node=(i,row=0)=>{
   const f=i/bays;
   return at(p,mast+(tip-mast)*f,row?5.94:6.65-.31*f,row*.19)
  };
  m.rod(node(0),node(bays),.053,steel,6);
  for(const row of [-1,1]){
   m.rod(node(0,row),node(bays,row),.046,steel,6);
   for(let i=0;i<bays;i++){
    const peak=node(i+.5);
    m.rod(node(i,row),peak,.026,web,5);
    m.rod(peak,node(i+1,row),.026,web,5)
   }
   m.rod(node(bays,row),node(bays),.035,steel,5)
  }
  for(let i=1;i<=bays;i++)m.rod(node(i,-1),node(i,1),.027,web,5);
  m.box(p,tip,5.88,0,.075,.123,.47,shoe)
 }
}
function pedestrian(ctx,w,h){
 ctx.fillStyle='#cedf2f';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e7e9ef';ctx.fillRect(18,18,w-36,h-36);
 ctx.fillStyle='#145baa';ctx.fillRect(22,22,w-44,h-44);
 ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(128,28);ctx.lineTo(224,220);ctx.lineTo(32,220);ctx.fill();
 ctx.fillStyle='#121519';ctx.beginPath();ctx.arc(136,102,12,0,Math.PI*2);ctx.fill();
 ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle='#121519';ctx.lineWidth=12;
 for(const arr of [[132,120,115,157,92,190],[119,156,147,168,152,193],[130,119,150,136,157,154],[129,120,105,143,87,145]]){
  ctx.beginPath();ctx.moveTo(...arr.slice(0,2));ctx.lineTo(...arr.slice(2,4));ctx.lineTo(...arr.slice(4));ctx.stroke()
 }
 for(let i=0;i<5;i++)ctx.fillRect(52+32*i,202,23,11);
}
function signTexture(text,white=false){
 return boardTexture(1024,218,(c,w,h)=>{
 c.fillStyle=white?'#efeee7':'#155b9c';c.fillRect(0,0,w,h);
 c.strokeStyle=white?'#171822':'#f6fcff';c.lineWidth=8;c.strokeRect(10,10,w-20,h-20);
 c.fillStyle=c.strokeStyle;c.textAlign='center';c.textBaseline='middle';
 c.font='bold 94px Arial';c.fillText(text,w/2,h*.54,w-75)
 })
}
function limitTexture(text){
 return boardTexture(256,256,(c,w,h)=>{
 c.fillStyle='#da2e25';c.beginPath();c.arc(128,128,127,0,6.284);c.fill();
 c.fillStyle='white';c.beginPath();c.arc(128,128,104,0,6.284);c.fill();
 c.fillStyle='#17181d';c.font='bold 140px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,128,138,182)
 })
}
const signs=[
 [53986,'←   АЗС    ·    125 М'],[63520,'←   АЗС    ·    125 М'],
 [545,'←   ул. ЛЕНИНА'],[2310,'УЛ. СЕДОВА   ↖'],[2820,'СОВЕТСКАЯ   ↑'],[3704,'БАЙКАЛЬСКАЯ   →'],[7221,'АЗС   →'],[7419,'ЛИСТВЯНКА   ↑'],[8109,'ЛИСТВЯНКА   63'],[10772,'БАЙКАЛЬСКИЙ ТРАКТ'],[12889,'ЛИСТВЯНКА   58'],[22409,'ЛИСТВЯНКА   49'],[37019,'ЛИСТВЯНКА   34'],[48219,'ТАЛЬЦЫ    →'],[53839,'БОЛЬШАЯ РЕЧКА',1],[56147,'р. БОЛЬШАЯ РЕЧКА'],[62489,'ЛИСТВЯНКА   9'],[64689,'НИКОЛА',1],[66839,'ЛИСТВЯНКА',1]
];
const warm=0xfff0cc,metal=0x50565a;
function rail(b,p,q,d,e,height=.94,town=true,base=.1,finish){
 const posts=town?3:2,c=finish??(town?0x343a3b:0x9a9d9f);
 for(let k=0;k<posts;k++){
  const h=base+height*(1-k*.355);
  b.rod(at(p,d,h),at(q,e,h),town?.026:.048,c,4)
 }
 b.rod(at(p,d,base-.12),at(p,d,base+height+.03),.05,c,5);
 if(town)b.rod(at(q,e,base-.12),at(q,e,base+height+.03),.048,c,5);
 if(town){
  b.rod(at(p,d,base+.14),at(q,e,base+height-.04),.019,c,4);
  b.rod(at(p,d,base+height-.04),at(q,e,base+.14),.019,c,4)
 }
}
function crashRail(b,p,q,A,B,winter){
 const metal=winter?0xced0d0:0xa8a7a4;
 const oa=A.c-.52,ob=B.c-.52;
 b.metal.contact?.edge(at(p,oa,0),at(q,ob,0),.31,.86,'barrier');
 const shape=[[-.076,.465],[.018,.521],[.018,.554],[-.062,.631],[.018,.704],[.018,.744],[-.076,.8]];
 for(const sign of [-1,1]){
  const X=oa+.295*sign,Y=ob+.295*sign;
  for(let k=1;k<shape.length;k++){
   let [r,v]=shape[k-1],[t,u]=shape[k];
   b.metal.quad(at(p,X+sign*r,v),at(q,Y+sign*r,v),at(q,Y+sign*t,u),at(p,X+sign*t,u),metal)
  }
  if(p.s%8===0){
   b.solid.box(p,X,.727,0,.052,.175,.094,0x44484c);
   b.lit.box(p,X,.742,-.052,.049,.107,.012,sign===1?0xeedcd2:0xb22c17)
  }
 }
 if(p.s%4===0){
  b.metal.box(p,oa,0,0,.132,.781,.145,0x6a6b69);
  b.metal.box(p,oa,.538,0,.54,.156,.17,0x96948e)
 }
}
function lamp(b,p,d,isVintage){
 const side=Math.sign(d),h=isVintage?4.7:8.8;
 b.bulbs?.push([...at(p,d-(isVintage?0:side*2.38),h+(isVintage?.47:.91)),isVintage]);
 b.solid.rod(at(p,d,-.05),at(p,d,1.08),isVintage?.175:.135,isVintage?0x34383b:0x696b6c,8,.112);
 b.metal.rod(at(p,d,.12),at(p,d,h),.106,isVintage?0x303437:0x818381,8,.065);
 if(isVintage){
  for(let i=-1;i<=1;i++){
   let c=at(p,d+i*.47,h+.48-.31*Math.abs(i));
   b.metal.rod(at(p,d,h-.61),c,.035,0x35383a,6);
   b.solid.rod(raise(c,-.11),c,.10,0x3f4544,7,.17);
   b.lit.rod(c,raise(c,.24),.135,warm,9,.18);
   b.lit.rod(raise(c,.24),raise(c,.32),.18,warm,9,.045)
  }
 }else{
  b.metal.rod(at(p,d,h),at(p,d-side*.37,h+.49),.066,0x858787,7,.051);
  b.metal.rod(at(p,d-side*.37,h+.49),at(p,d-side*2.15,h+.98),.051,0x8c8f91,6,.046);
  b.solid.box(p,d-side*2.38,h+.94,0,1.02,.16,.42,0x5b6264);
  b.lit.box(p,d-side*2.38,h+.90,0,.91,.05,.38,0xfff5dc);
 }
}
// Paint follows the two-metre road sections. A single level decal
// intersects the uphill side and floats above the downhill side.
function humpPanels(r,b,winter,profile,offset=0){
 const {s,step,half,bevel,levels}=profile;
 const school=profile===schoolHump;
 const rubber=winter?0x393e42:0x242526,insert=winter?0xcaaa47:0xf0b821;
 for(let j=1-levels.length;j<levels.length-1;j++){
  const a=r.at(s+j*step,offset),c=r.at(s+(j+1)*step,offset);
  const h=levels[Math.abs(j)],k=levels[Math.abs(j+1)];
  const l=half-bevel*h/levels[0],m=half-bevel*k/levels[0];
  const strip=(x,y,u=x,v=y,col=rubber)=>b.solid.quad(at(a,x,h),at(a,y,h),at(c,v,k),at(c,u,k),col);
  // Taper into the road before the kerbs. No overlapping decal planes.
  for(const sign of [-1,1]){
   const A=at(a,sign*l,h),C=at(c,sign*m,k);
   const P=at(a,sign*half),Q=at(c,sign*half);
   if(h&&k){
    if(sign>0)b.solid.quad(A,P,Q,C,rubber);else b.solid.quad(P,A,C,Q,rubber)
   }else if(h)b.solid.tri(sign>0?A:P,sign>0?P:A,C,rubber);
   else b.solid.tri(A,sign>0?Q:C,sign>0?C:Q,rubber)
  }
  // Match every transverse subdivision on both sides of the inserts.
  // Otherwise float32 rounding opens tiny cracks along the crest.
  const crown=j===-1||j===0;
  if(!school&&!crown){strip(-l,l,-m,m);continue}
  let x=-l,u=-m;
  const count=school?5:20;
  for(let i=0;i<count;i++){
   const d=(i-(count-1)*.5)*(school?.50:.6);
   // Unevenly worn yellow inserts, cut into the same rubber mesh.
   const worn=school&&(i+(offset<0?1:0))%3===0;
   const radius=school?(worn?.096:.133):.15;
   const yellow=worn?(winter?0x8c8059:0x9b7a39):(winter?0xb7a262:0xd9a837);
   const tone=crown?(school?yellow:insert):rubber;
   strip(x,d-radius,u,d-radius);
   strip(d-radius,d+radius,d-radius,d+radius,tone);
   x=u=d+radius
  }
  strip(x,l,u,m)
 }
}
function zebra(r,s,b,winter,west=false){
 if(s===752&&!west)return northZebra(b,r,winter);
 const atGate=s===26&&!west,founders=s===360&&!west;
 const atKanazawa=s===1340&&!west;
 const unit=atGate?.473:founders?.508:.57,half=founders?2.36:atKanazawa?2.177:1.62;
 const start=atGate?21.704:s-half,end=atGate?26.756:s+half;
 const nodes=[start];
 for(let k=2*Math.ceil(start/2);k<end;k+=2)if(k>start)nodes.push(k);
 nodes.push(end);
 const rows=nodes.map(t=>{
  const w=width(t);
  return west?{p:westPoint(r,t),l:-w.back*.5,r:w.back*.5}:{p:r.at(t),l:w.l,r:w.r,
   paintL:s===48484?(w.leftTravelEdge??w.l):w.l}
 });
 // Bolshaya Rechka entrance: the six separated white bars seen before the fuel turnout.
 if(s===54073&&!west){
  const tone=winter?0xc1beb1:0xe1dfd3;
  for(let j=0;j<6;j++){
   const d=(j-2.5)*1.20-.275,e=d+.55;
   for(let k=1;k<rows.length;k++)quadRoad(b.paint,rows[k-1].p,rows[k].p,d,e,d,e,.027,.027,tone)
  }
  return
 }
 // Gorkogo at Altan, three 2026 views: separated white bars extend
 // past the lane-edge line over the existing lakeside parking asphalt.
 // Keep the mapped crossing station, longitudinal strip and driving
 // logic. Approximate regular width/spacing, not a measured survey.
 if(s===70122&&!west){
  const left=Math.max(...rows.map(q=>q.l))+.12,right=Math.min(...rows.map(q=>width(q.p.s).edge))-.12;
  const tone=winter?0xc1beb1:0xe1dfd3,bar=.52,pitch=1.06,count=Math.max(1,Math.floor((right-left-bar)/pitch)+1),span=(count-1)*pitch+bar,origin=(left+right-span)*.5;
  for(let j=0;j<count;j++){
   const d=origin+j*pitch,e=d+bar;
   for(let k=1;k<rows.length;k++)quadRoad(b.paint,rows[k-1].p,rows[k].p,d,e,d,e,.027,.027,tone)
  }
  return
 }
 const left=Math.max(...rows.map(q=>q.l))+.093,right=Math.min(...rows.map(q=>q.r))-.093;
 // At Taltsy preserve each accepted museum-side stripe; continue the
 // same yellow/white phase into the directly observed opposite apron.
 const paintL=west?left:Math.max(...rows.map(q=>q.paintL))+.093;
 const count=Math.floor((right-paintL+.023)/unit),origin=(paintL+right-count*unit+.023)*.5;
 const parity=Math.round(origin/unit);
 // Gorkogo/Ostrovskogo crossing (2026): the existing yellow/white
 // phase continues over the paved parking lane toward the lake curb.
 // Keep all original bars and the mapped crossing station. Fit only
 // full continuation bars inside the existing native asphalt/curb margin.
 const endCount=s===70482&&!west?Math.max(count,Math.floor((Math.min(...rows.map(q=>width(q.p.s).edge))-.15-origin+.023)/unit)):count;
 for(let j=s===48484&&!west?Math.min(0,Math.ceil((left-origin)/unit)):0;j<endCount;j++){
  const d=origin+j*unit,e=d+unit-.023,even=(parity+j)%2===0;
  const col=founders?(winter?(even?0xc0bbae:0x9f7d73):(even?0xdedbcf:0xb15445)):
   winter?(even?0xb5b3a5:0xb6ac83):atGate?(even?0xb7b3a3:0xb3985d):(even?0xe1dfd3:0xd9b552);
  for(let k=1;k<rows.length;k++)quadRoad(b.paint,rows[k-1].p,rows[k].p,d,e,d,e,.027,.027,col)
 }
}
function newSignal(p,w,b,group,lights,r){
 if(p.s===26)return gateSignal(b,group,lights,r,pedestrian);
 const d=w.r+.54, h=5.44;
 // Donskaya 2026: the main roadside mast is on the upstream sidewalk,
 // behind the red railing, not inside the existing open side street.
 // Approximate two-view ground fit; keep full mast width on native pavers.
 const loc=p.s===5614?r.at(5608.9,5.02):null;
 const mount=loc?{...p,x:loc.x,z:loc.z,y:loc.y+.118}:p,md=loc?0:d;
 b.metal.rod(at(mount,md,-.02),at(mount,md,6.84),.122,metal,9,.076);
 const a=at(p,w.l-1.6,6.75),m=at(p,w.drive,6.48),z=at(mount,md,6.68);
 b.metal.rod(a,m,.015,0x1e2224,4);b.metal.rod(m,z,.015,0x1e2224,4);
 b.metal.rod(at(p,w.l-1.6,0),a,.091,metal,8);
 b.metal.rod(m,at(p,w.drive,h+.32),.04,metal);
 const groupLight=[];
 for(const [frame,x,y] of [[p,w.drive,h],[mount,md,3.54]]){
  b.solid.box(frame,x,y-.66,0,.49,1.32,.29,0x171b1c);
  for(let i=0;i<3;i++){
   const h1=y+.406-i*.405;
   const bulb=new T.Mesh(new T.CircleGeometry(.159,20),new T.MeshBasicMaterial({color:0x292f32,toneMapped:false}));
   bulb.material.userData.local=true;bulb.position.fromArray(at(frame,x,h1,-.169));bulb.rotation.y=-frame.h;
   group.add(bulb);groupLight.push(bulb);
   b.solid.box(frame,x,h1+.16,-.164,.4,.04,.32,0x1d2124)
  }
 }
 lights.push({s:p.s,bulbs:groupLight,phase:p.s===360?foundersHeads(b,p,group,w):null});
 roadSign(group,p,w.drive+1.04,h+.12,0,.9,.9,boardTexture(256,256,pedestrian));
 roadSign(group,p,w.l-1.6,3.2,-.122,.79,.79,boardTexture(256,256,pedestrian));
 const stop=p.s-stopOffset(p.s),line=r.at(stop),q=width(stop);
 const other=width(stop+.34);
 quadRoad(b.paint,line,r.at(stop+.34),q.c+.08,q.r-.15,other.c+.08,other.r-.15,.028,.028,0xdad7ca)
}
export function setSignals(lights,time){
 for(const e of lights){
  const state=signalState(e.s,time);
  if(e.state===state)continue;
  e.state=state;e.phase?.(state);e.bulbs.forEach((v,i)=>{
   const k=i%3,active=k===0?(state==='red'||state==='ready'):k===1?(state==='amber'||state==='ready'):state==='green';
   v.material.color.setHex(active?[0xff291c,0xffbe13,0x16ff88][k]:[0x372124,0x342c21,0x18322e][k])
  })
 }
}
// Parallel service aisles on OSM ways 355435454 → 677267712 and
// 355435453 → 677267714. Split the drivable pad in the existing road
// batch. Keep UVs continuous and no stacked surfaces at lane seams.
function stationPad(road,a,q,edge,edge2,far,far2,winter){
 const slab=(l,r,m,n,c)=>quadRoad(road,a,q,l,r,m,n,-.01,-.01,c,
  [(l-edge)/5,a.s/5,(r-edge)/5,q.s/5]);
 const pad=0xd9d7d3;
 if(a.s<7284||a.s>=7378){slab(edge,far,edge2,far2,pad);return}
 const cuts=(s,e,f)=>{
  const first=29.3-(s-7284.5)*.052;
  const second=36.1-(s-7289.9)*.044;
  const u=3.12*smooth(s,7284,7290)*(1-smooth(s,7370,7378));
  const v=3.09*smooth(s,7288,7294)*(1-smooth(s,7362,7368));
  return [e,first-u,first+u,second-v,second+v,f]
 };
 const left=cuts(a.s,edge,far),right=cuts(q.s,edge2,far2);
 for(let i=0;i<5;i++){
  if(left[i]===left[i+1]&&right[i]===right[i+1])continue;
  slab(left[i],left[i+1],right[i],right[i+1],i%2?(winter?0xc6c7ca:0xb1b1b2):pad)
 }
}
function stationVerge(r,b,winter){
 const surface=winter?b.snow:b.turf,random=rng(4041);
 const point=(u,l,h)=>({a:r.at(FUEL+u),u,l,h});
 const sample=(a,b,t)=>point(mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t));
 const top=(a,d)=>at(a,d,.117);
 const turf=(a,c,d)=>surface.tri(a,c,d,winter?0xf3f4fd:0x9ca781,
  [a[0]/7,a[2]/7,c[0]/7,c[2]/7,d[0]/7,d[2]/7]);
 const curb=(p,q,side)=>{
  const d=side>0?p.h:p.l,e=side>0?q.h:q.l;
  const a=at(p.a,d,-.03),c=at(q.a,e,-.03),tone=winter?0xd4d8de:0xb1afaa;
  const x=raise(a,.164),z=raise(c,.164);
  b.solid.quad(a,c,z,x,tone,undefined,null,.6);
  b.solid.quad(x,z,at(q.a,e-side*.155,.134),at(p.a,d-side*.155,.134),tone,undefined,[0,1,0]);
 };
 let prev=point(...fuelIsland[0]);
 for(let i=1;i<fuelIsland.length;i++){
  const a=fuelIsland[i-1],b=fuelIsland[i],n=Math.ceil((b[0]-a[0])/1.54);
  for(let k=1;k<=n;k++){
   const next=sample(a,b,k/n);
   const x=top(prev.a,prev.l),y=top(prev.a,prev.h),z=top(next.a,next.h),w=top(next.a,next.l);
   turf(x,y,z);turf(x,z,w);
   curb(prev,next,-1);curb(prev,next,1);
   prev=next
  }
 }
 // Keep sight lines low for drivers waiting to rejoin the right lane.
 if(!winter&&b.herb){
  for(let i=0;i<92;i++){
   const u=FUEL-39+random()*93,d=5+random()*29;
   if(islandInset(u,d)<1||Math.sin(.21*u-.41*d)>.49)continue;
   const height=.34+random()*.46;
   if(u>=7341&&u<=7364&&d<width(u).edge+8.1){random();random();random();continue}
   bush(b,at(r.at(u),d,.117),height,i%6,random,true)
  }
 }
}
// West merge of OSM 25586132. Project the existing return strip's
// outer edge (3.58 m from its axis) onto the main 2 m cross sections.
// Only the asphalt edge, kerb and its snow bank need the extra width.
const westMerge=[.093,.658,1.354,1.686,1.596,1.336,.921,.422];
export function streets(seg,r,b,group,lampList,winter){
 const start=seg*250,end=start+250,lo=seg===0?-90:start,hi=end>LENGTH?71696:end;
 const within=s=>s>=lo&&s<hi;
 const breaks=[...r.signals,...r.crossings,2450,2946,3140,3816,4175,4566,5120,7559,7899,FUEL-56,FUEL+88].filter(s=>s>lo-22&&s<hi+22);
 const cuts=breaks.map(s=>[s-5.3,s+5.3]);
 if(seg===18)cuts.push([4640,4648]);
 if(seg===20)cuts.push([5066,5088]);
 if(seg===26||seg===27){
  // Lisikhinsky park road-facing boundary. Actual 2026 views #309,
  // #310, #312 and #314 show a low black decorative fence on the left.
  // Local OSM park way 26302465 supplies its boundary chord, not a
  // fence-tagged line. Only the conservative central observed span is
  // represented; both mapped pedestrian openings (6632 and 6644 m)
  // and unsurveyed ends remain untouched.
  const part=b.solid.contact,world=part?.world,V=Object.create(b.solid,{contact:{value:null}});
  const A=[-14795.632559122363,-11855.217642000727],B=[-15119.70528164832,-12027.675015000788];
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]),dx=(B[0]-A[0])/L,dz=(B[1]-A[1])/L;
  const X=u=>A[0]+u*dx,Z=u=>A[1]+u*dz;
  const station=u=>r.past(X(u),Z(u),6740).s;
  const low=98.8,high=232.9;
  let left=low,right=high;
  for(let i=0;i<34;i++){const m=(left+right)*.5;if(station(m)>6750)left=m;else right=m}
  const split=(left+right)*.5,l=seg===27?low:split,h=seg===27?split:high,n=Math.ceil((h-l)/2.78);
  const ground=u=>{const x=X(u),z=Z(u),q=r.past(x,z,6740);
   return bothHeight(x,z,q)};
  const bothHeight=(x,z,q)=>world?world.contactGround(x,z,q):r.surface(x,z,undefined,q.s).height;
  const colour=0x303738,postColor=0x232b30;
  for(let j=0;j<n;j++){
   const u=l+(h-l)*j/n,v=l+(h-l)*(j+1)/n,y=ground(u),z=ground(v);
   const p=(t,Y)=>[X(u+(v-u)*t),y+(z-y)*t+Y,Z(u+(v-u)*t)];
   const y0=Math.min(y,z)-.22;
   part?.edge([X(u),y0,Z(u)],[X(v),y0,Z(v)],.046,Math.max(y,z)+1.04-y0,'lisikha-2026-park-rail');
   // Sample soil at each physical post. The welded bars and their narrow
   // visual ornamental profile stay above the gentle existing grade.
   if(j>0||seg===27)V.rod(p(0,-.24),p(0,1.04),.048,postColor,5);
   for(const H of [.16,.87])V.quad(p(0,H),p(1,H),p(1,H+.051),p(0,H+.051),colour);
   const bars=Math.max(1,Math.floor((v-u)/.26));
   for(let i=1;i<=bars;i++){
    const t=i/(bars+1),top=.89+.067*Math.sin(Math.PI*t),side=.014/(v-u);
    V.quad(p(t-side,.16),p(t+side,.16),p(t+side,top),p(t-side,top),colour);
   }
   if(j===n-1)V.rod(p(1,-.24),p(1,1.04),.048,postColor,5);
  }
 }
 if(seg===1)foundersPark(b,r,winter);
 if(seg===2)parkEnd(b,r,winter);
 if(seg===16||seg===17){
  // Yandex 2026 direct views #219 (4216.9m) and #220 (4247.3m)
  // show the green/white profiled construction screen on the right
  // with a darker, horizontally ribbed low base. Only this bounded
  // central portion is represented. The real ends/driveway and exact
  // dimensions are not surveyed; keep every pavement and existing rail.
  const part=b.solid.contact,world=part?.world,V=Object.create(b.solid,{contact:{value:null}});
  const foot=s=>{
   const p=r.at(s,13.3),p0=r.past(p.x,p.z,s);
   const y=world?world.contactGround(p.x,p.z,p0):r.surface(p.x,p.z,undefined,s).height;
   return [p.x,y,p.z]
  };
  const n=14,a=4222,c=4261.2,base=0x7f7a72,shade=0x655a4d,post=0x777a76;
  for(let i=0;i<n;i++){
   // m4250 is an actual panel junction; each segment owns its own span.
   if((i<10?16:17)!==seg)continue;
   const A=foot(a+(c-a)*i/n),B=foot(a+(c-a)*(i+1)/n),dx=B[0]-A[0],dz=B[2]-A[2],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
   const p=(u,h,d=0)=>[A[0]+dx*u+nx*d,A[1]+(B[1]-A[1])*u+h,A[2]+dz*u+nz*d];
   const q=(u,v,l,h,d,col)=>V.quad(p(u,l,d),p(v,l,d),p(v,h,d),p(u,h,d),col);
   const loY=Math.min(A[1],B[1])-.24;
   part?.edge([A[0],loY,A[2]],[B[0],loY,B[2]],.078,Math.max(A[1],B[1])+2.26-loY,'trilissera-2026-screen');
   q(0,1,-.24,.60,-.04,base);q(1,0,-.24,.60,.04,base);
   for(const H of [.035,.185,.335,.485])q(0,1,H,H+.041,-.055,shade);
   const colour=i%2?0xe2dfd4:0x3e644d,other=i%2?0xc2c4bc:0x344c3e;
   q(1,0,.60,2.25,.04,other);
   for(let j=0;j<16;j++){
    const u=j/16,v=(j+1)/16,f=k=>k%2?-.048:-.057;
    V.quad(p(u,.594,f(j)),p(v,.594,f(j+1)),p(v,2.25,f(j+1)),p(u,2.25,f(j)),j%2?other:colour)
   }
   V.quad(p(0,2.25,-.057),p(1,2.25,-.057),p(1,2.25,.04),p(0,2.25,.04),post);
   V.rod(p(0,-.30),p(0,2.26),.057,post,5);
   if(i===n-1)V.rod(p(1,-.30),p(1,2.26),.057,post,5)
  }
 }
 if(seg===5){
  // One short pedestrian barrier beyond the right-hand mouth. Leave
  // room on both sides of the flower lamp and in front of the zebra.
  // One edge per panel already covers its post and diagonal members.
  const metalRail=Object.assign(Object.create(b.metal),{contact:null});
  for(const [a,end,n] of [[1321.64,1325.43,2],[1326.59,1335.47,4]]){
   const step=(end-a)/n;
   for(let j=0;j<n;j++){
    const s=a+j*step,t=s+step,p=r.at(s),q=r.at(t),d=width(s).r+.411,e=width(t).r+.411;
    b.metal.contact?.edge(at(p,d,.024),at(q,e,.024),.057,1.083,'corner-rail');
    rail(metalRail,p,q,d,e,.925,true,.128,0x767d7b)
   }
  }
 }
 if(seg===3){
  officeFrontage(b,r,winter);
  squareEntry(b,r,group,winter);
  instituteEdge(b,r,winter);
  squareSpan(b,r,986)
 }
 const feeds=openings(seg);
 for(let [s,side,half,t,grade] of feeds)if(grade>0)cuts.push([s-half-1.6,s+half+1.6]);
 const roadColor=winter?0xfefefe:0xd0d1d8;
 function lines(a,q,A,B,la,lb,w,c){
  quadRoad(b.paint,a,q,la-w/2,la+w/2,lb-w/2,lb+w/2,.017,.017,c)
 }
 const town=isTown(start),rnd=rng(seg*101+902);
 for(let s=lo;s<hi;){
  const step=Math.min(hi-s,s===7250||s===7251?1:2),t=s+step,a=r.at(s),q=r.at(t),A=width(s),B=width(t,t===10650);
  if(A.tract){dualRoad(b,r,a,q,winter,crashRail);s=t;continue}
  if(s>=7416&&s<7434){
   const j=(s-7418)/2;
   A.l-=westMerge[j]??0;
   B.l-=westMerge[j+1]??0;
  }
  const tract=twoLaneTract(s),city=!tract&&isTown(s),junction=cuts.some(v=>s>=v[0]&&s<=v[1]),nearGas=fuelDepth(s+step*.5)>0;
  const col=winter?0xaaa79b:tract?0xc1bfb5:0xd3cfc0;
  if(s>=5044&&s<5182){
   quadRoad(b.road,a,q,A.l,A.c-A.split,B.l,B.c-B.split,0,0,roadColor,[-A.back/6.4,s/6.4,0,t/6.4]);
   quadRoad(b.road,a,q,A.c,A.edge,B.c,B.edge,0,0,roadColor,[0,s/6.4,A.fw/6.4,t/6.4]);
   // Barguzin, first splitter only. The projected nose is in the return
   // lanes, so fit this approximate kerb inside the existing paved gap.
   if(s>=5058&&s<5072){
    const x=-7.70-(s-5058)*.90/14,z=-7.70-(t-5058)*.90/14;
    const curb=(s/2)%2?(winter?0x75797c:0x353639):0xe3e1d8;
    const pave=(l,r,L,R)=>quadRoad(b.road,a,q,l,r,L,R,-.008,-.008,roadColor,[(l-A.c)/6.4,s/6.4,(r-A.c)/6.4,t/6.4]);
    pave(A.c-A.split,x,B.c-B.split,z);
    pave(x+1.04,A.c,z+1.04,B.c);
    quadRoad(b.sidewalk,a,q,x,x+1.04,z,z+1.04,.105,.105,winter?0xcbd1d7:0x99978f,[0,s/3,1/3,t/3]);
    for(const side of [0,1]){
     const X=x+1.04*side,Z=z+1.04*side,D=side?-.122:.122;
     const p=at(a,X,-.018),v=at(q,Z,-.018),m=at(a,X,.105),n=at(q,Z,.105);
     if(side)b.solid.quad(p,v,n,m,curb);
     else b.solid.quad(p,m,n,v,curb);
     quadRoad(b.solid,a,q,X+Math.min(D,0),X+Math.max(D,0),Z+Math.min(D,0),Z+Math.max(D,0),.11,.11,curb)
    }
    if(s===5058)b.solid.quad(at(a,x,-.018),at(a,x+1.04,-.018),at(a,x+1.04,.105),at(a,x,.105),curb);
    if(t===5072)b.solid.quad(at(q,z,-.018),at(q,z,.105),at(q,z+1.04,.105),at(q,z+1.04,-.018),curb)
   }else if(s<5058)quadRoad(b.road,a,q,A.c-A.split,A.c,B.c-B.split,B.c,-.008,-.008,roadColor,[-A.split/6.4,s/6.4,0,t/6.4]);
   else quadRoad(winter?b.snow:b.turf,a,q,A.c-A.split,A.c,B.c-B.split,B.c,-.041,-.041,winter?0xd8e2e8:0x8fa976,[0,s/6,A.split/6,t/6]);
  }else if(s>=48164&&s<48672){
   // Original through ribbon and verified museum-side strip stay intact.
   // Separate western apron joins the same road-grade edge and UVs.
   const x=A.c+(A.stripePitch??A.fw),z=B.c+(B.stripePitch??B.fw);
   const l=A.leftTravelEdge??A.l,L=B.leftTravelEdge??B.l;
   quadRoad(b.road,a,q,l,x,L,z,0,0,roadColor,[(l-A.c)/6.4,s/6.4,(x-A.c)/6.4,t/6.4]);
   if(s<48640)quadRoad(b.road,a,q,x,A.edge,z,B.edge,0,0,roadColor,[(x-A.c)/6.4,s/6.4,(A.edge-A.c)/6.4,t/6.4]);
   if(A.l<l||B.l<L)quadRoad(b.road,a,q,A.l,l,B.l,L,0,0,roadColor,[(A.l-A.c)/6.4,s/6.4,(l-A.c)/6.4,t/6.4]);
  }else quadRoad(b.road,a,q,A.l,A.edge,B.l,B.edge,0,0,roadColor,[(A.l-A.c)/6.4,s/6.4,(A.edge-A.c)/6.4,t/6.4]);
  if(s>=7886&&s<7934){
   const x=A.edge,z=B.edge;
   A.edge+=exitFlare(s,x);B.edge+=exitFlare(t,z);
   // Append only the new strip, preserving the existing road triangles.
   quadRoad(b.road,a,q,x,A.edge,z,B.edge,0,0,roadColor,[(x-A.c)/6.4,s/6.4,(A.edge-A.c)/6.4,t/6.4]);
   quadRoad(b.sidewalk,a,q,A.edge,A.edge+.38,B.edge,B.edge+.38,.109,.109,winter?0xe0e2e5:0xdedcda,[0,s/3.9,.1,t/3.9])
  }
  for(let side of [-1,1]){
   const edge=side>0?A.edge:A.l,edge2=side>0?B.edge:B.l;
   if(s>=756&&s<802&&northBay(b,a,q,s,t,side,winter))continue;
   if(side>0&&s>=926&&s<950&&northBay(b,a,q,s,t,side,winter)){
    if(winter)rnd();
    continue
   }
   if(s>=32&&s<250&&gateBay(b,a,q,s,t,side,winter)){
    if(side>0)rail(b.metal,a,q,a.bank-1.72,q.bank-1.72,1.06,true);
    continue
   }
   // At the works the asphalt shoulder replaces the old curb and walk.
   // The four original lanes, their marks and their widths are untouched.
   if(side>0&&s>=542&&s<670)continue;
   const stop=side<0&&serviceArea(s,-4.35);
   const mouth=stop&&(pavedAt(stop,s,-4.35)||pavedAt(stop,t,-4.35));
   const rightLot=side>0&&((s<66748&&t>66738)||(s<66885&&t>66876));
   const opening=rightLot||side>0&&hotelAccess(s+step*.5)||mouth||exitNear(s+step*.5,side,0,1.75)||(side>0&&s>1733&&s<1744);
   const waterside=shoulderWalk(s,side),shelf=waterside===0;
   const ringMouth=side<0&&(s>=7446&&s<7476||s>=7890&&s<7954);
   const noCurb=(nearGas&&side>0)||opening||shelf||ringMouth;
   const shoulder=waterside!==null?waterside||1.293:city?(side>0&&s>67889?1.57:s<575&&side>0?Math.max(4,a.bank-A.edge-1.4):s>884&&s<1260?7:4.85):1.68+.21*Math.sin((s+t)*.36)+.11*rnd();
   const h=city&&!noCurb?.118:-.017;
   const outside=waterside!==null?(shoulderWalk(t,side)||1.293):shoulder;
   const d=edge+shoulder*side,d1=edge2+outside*side;
   const connect=(batch,c,hr=h)=>{
    quadRoad(batch,a,q,side>0?edge:d,side>0?d:edge,side>0?edge2:d1,side>0?d1:edge2,hr,hr,c,[0,s/3.15,shoulder/3.15,t/3.15])
   };
   if(tract){
    tractShoulder(b,a,q,edge,edge2,side,winter,opening)
   }else if(nearGas&&side===1){
    const far1=A.r+fuelDepth(s),far2=B.r+fuelDepth(t);
    stationPad(b.road,a,q,edge,edge2,far1,far2,winter)
   }else if(side<0&&s>=1222&&s<1228){
    // #080. Continue the pavement at road grade to the recessed walk.
    // Keep the downstream snow sequence unchanged.
    if(winter)rnd();
    quadRoad(b.road,a,q,-9.2,edge,-9.2,edge2,0,0,roadColor,
     [(-9.2-edge)/6.4,s/6.4,0,t/6.4])
   }else if(side===1&&s>=10020&&t<=10340){
    // Exit past Rzhanova. Taper the unbound verge into the existing
    // kerbs. Keep the lamp bases, outside walk and winter seed sequence.
    if(winter)rnd();
    const row=(p,u,d)=>{
     const f=Math.min(1,(u-10020)/6,(10340-u)/6);
     const lap=u===10020?-.004:u===10340?.004:0;
     return [at(p,d-Math.abs(lap),0,lap),at(p,d+.018+1.522*f,-.016*f,lap),at(p,d+.047+2.728*f,.114,lap)]
    };
    const [l,m,n]=row(a,s,edge),[L,M,N]=row(q,t,edge2);
    const gravel=winter?0xcbd1d2:0xb6ab99;
    b.gravel.quad(l,m,M,L,gravel,[0,s/4,.39,t/4],[0,1,0]);
    const grass=winter?b.snow:b.turf,start=grass.idx.length;
    grass.quad(m,n,N,M,winter?0xe7edf1:0x9ca46c,[0,s/4,.32,t/4],[0,1,0]);
    b.solid.contact?.soilTop(grass,start)
   }else if(ringMouth){
    // The true return roadway is drawn across this opening by ringPaint.
   }else if(!noCurb&&city){
    if(s>=5000&&s<5182&&side<0||s>=10779||s<0||s<586&&side>0||s>=2476&&s<2610)connect(b.sidewalk,winter?0xcbd1d7:0xd3dfeb);
    const color=s>66489&&side===1?(Math.floor(s/2)%2?0xd4d3d0:0x404040):0xa9a7a4;
    b.solid.quad(at(a,edge,-.12),at(q,edge2,-.12),at(q,edge2,h),at(a,edge,h),color,undefined,undefined,.47);
    quadRoad(b.solid,a,q,edge-.13,edge+.13,edge2-.13,edge2+.13,h+.005,h+.005,winter?0xe1e7ed:color);
    // The existing signalised zebra at m3140 has a narrow visible right
    // curb cap. Keep a foot-only copy of its actual emitted vertices.
    // Do not register these faces in the vehicle surface or alter the mesh.
    if(side===1&&s>=3138&&t<=3142&&b.solid.contact){
     const part=b.solid.contact;
     (part.crossing3140Foot??=[]).push(b.solid.pos.slice(-12).map(Math.fround))
    }
    // Sovetskaya turn. Match the cap and asphalt Float32 vertices.
    // Register only the part outside the road. Keep the barycentric
    // tolerance inside the visible lip, even on the short taper.
    if(side===1&&s>=3776&&t<=3796&&b.solid.contact){
     const top=(p,d)=>at(p,d,h+.005).map(Math.fround);
     const rim=(p,d)=>{
      const inner=top(p,d),outer=top(p,d+.13);
      return [inner.map((v,i)=>v+(outer[i]-v)*.00021),outer.map((v,i)=>v+(inner[i]-v)*.00021)]
     };
     const [l,r]=rim(a,edge),[u,v]=rim(q,edge2);
     const cap={pos:[...l,...r,...v,...u],idx:[0,1,2,0,2,3]};
     b.solid.contact.curbTop(cap)
    }
    if(winter&&!(s<500&&side===1)){
     const bank=.18+rnd()*.15;
     b.snow.quad(at(a,edge+side*.08,.13),at(q,edge2+side*.08,.13),at(q,edge2+side*.49,bank),at(a,edge+side*.49,bank),0xd6d9d6);
     b.snow.quad(at(a,edge+side*.49,bank),at(q,edge2+side*.49,bank),at(q,edge2+side*.81,.13),at(a,edge+side*.81,.13),0xe6eaf0)
    }
   }else{
    if(!opening||s>10779)connect(!city||shelf&&!opening?b.gravel:b.road,winter?0xd5d8d8:shelf?(s>=64900&&s<65000||s>=67480&&s<67542?0x949c9d:0xb1aaa3):city?0xb5b2ab:0x9d9a8f);
    if(!city&&!opening){
     const f=edge+side*(1.12+.17*Math.sin(s*.37)),g=edge2+side*(1.12+.17*Math.sin(t*.37));
     const cover=winter?b.snow:b.forest;
     const cr=winter?0xd2d8de:0x979372;
     quadRoad(cover,a,q,side>0?f:edge+side*5,side>0?edge+side*5:f,side>0?g:edge2+side*5,side>0?edge2+side*5:g,-.085,-.085,cr,[0,s/6,1,t/6]);
     if(winter){
      const h=.14+.095*Math.sin(s*.38)+rnd()*.044;
      const h2=.14+.095*Math.sin(t*.38)+rnd()*.044;
      b.snow.quad(at(a,f,-.04),at(q,g,-.04),at(q,g+side*.69,h2),at(a,f+side*.69,h),0xdde1e0,[0,0,1,.43]);
      b.snow.quad(at(a,f+side*.69,h),at(q,g+side*.69,h2),at(q,g+side*2.7,-.09),at(a,f+side*2.7,-.09),0xd2d8df)
     }
    }
   }
   if(side===1&&s<551)rail(b.metal,a,q,a.bank-1.72,q.bank-1.72,1.06,true);

   if(!junction&&s<619&&(s<76||s>265&&s<398)&&side===1)rail(b.metal,a,q,edge+.38,edge2+.38,.82,true);
   if(side<0&&!opening&&((s>=350&&t<=356)||(s>=364&&t<=380)||(s>=392&&t<=396))){
    rail(b.metal,a,q,edge-.411,edge2-.411,.921,true,.111,0xa7aeb0)
   }
   if(s>=402&&s<520){
    // Only the narrow concrete lip remains visible inside the cut.
    const l=side>0?7.303:-7.694;
    quadRoad(b.solid,a,q,l,l+.391,l,l+.391,.129,.129,winter?0xe0e4ea:0xa6a39d)
   }

   if(!opening&&!junction&&!nearGas&&(!city||s>64609)){
    if(A.park>.12&&side>0){
     if(s%2===0)lines(a,r.at(s+.81),A,B,A.r,A.r,.11,col)
    }else if(side>0&&s>=55176&&s<55220){
     if(s%6<2)lines(a,q,A,B,edge-.09,edge2-.09,.106,col)
    }else if(!(quay(s)&&side<0&&s>69288&&s<70082))lines(a,q,A,B,edge-side*(tract?.078:.26),edge2-side*(tract?.078:.26),tract?.106:.12,col)
   }
  }
  if(!junction){
   const soviet=s>=3152&&s<3822,unstriped=soviet&&s<3708;
   // The double centre at #1355–1370 becomes a single line before
   // the valley. Only paint; no inferred movement permissions.
   const taltsyDouble=s>=48164&&s<48652&&(A.leftApron??0)>.22;
   if(!(s>=14&&s<54)&&(!unstriped||s%10<4)&&A.back>1&&!(s>7450&&s<7529)&&(!tract||s%12<4||centreSolid(r,s)||taltsyDouble)&&(!(s>=68204&&s<68255||quay(s)&&s<69937||s>70272&&s<71201||s>71340&&s<71543)||s%10<4)){
    lines(a,q,A,B,A.c,B.c,.125,col);
    if(!soviet&&(A.back>5.5||taltsyDouble))lines(a,q,A,B,A.c-.19-A.split,B.c-.19-B.split,.125,col);
    if(A.split>.4&&s>=10639){
     quadRoad(b.solid,a,q,A.c-A.split,A.c-.13,B.c-B.split,B.c-.13,.055,.055,0x797970);
     rail(b.metal,a,q,A.c-.56,B.c-.56,.78,false,.1)
    }
   }
   // An outer marked strip exists opposite the museum too. Reuse the
   // former road edge as the separator, solid at the bus/pedestrian frontage.
   if((A.leftApron??0)>.55&&(B.leftApron??0)>.55&&(s%10<4||s>=48372&&s<48540))
    lines(a,q,A,B,A.leftTravelEdge,B.leftTravelEdge,.115,col);
   if(!(s>=22&&s<54)&&(s%10+10)%10<4){
    if(A.stripePitch||B.stripePitch){
     for(let i=1;i<A.n;i++)lines(a,q,A,B,A.c+i*(A.stripePitch??A.fw/A.n),B.c+i*(B.stripePitch??B.fw/A.n),.115,col);
     if(A.markedN>A.n)lines(a,q,A,B,A.r-A.rightOnly,B.r-(B.rightOnly||A.rightOnly),.115,col)
    }else if(!unstriped)for(let i=1;i<A.n;i++)lines(a,q,A,B,A.c+i*A.fw/A.n,B.c+i*B.fw/A.n,.115,col);
    if(A.back>6&&!(s>=7428&&s<7954)){
     const n=soviet?1:clamp(A.nb,2,4);
     for(let k=1;k<n;k++)lines(a,q,A,B,A.c-A.split-A.back*k/n,B.c-B.split-B.back*k/n,.119,col)
    }
   }
  }
  if(s>=5136&&s<5182&&baikalRail(s+step*.5))crashRail(b,a,q,A,B,winter);
  // The actual island ends at the western meeting of the two ring arms.
  // Follow the existing taper all the way to the roadway, never flatten it
  // into a raised grey concrete triangle in the middle of moving traffic.
  if(s>=7502&&s<7530&&A.split>.001){
   const ha=.085*smooth(A.split,0,2.1),hb=.085*smooth(B.split,0,2.1);
   quadRoad(winter?b.snow:b.turf,a,q,A.c-A.split,A.c-Math.min(.069,A.split*.25),B.c-B.split,B.c-Math.min(.069,B.split*.25),ha,hb,winter?0xe1e5e8:0x96a681,[0,s/6,A.split/6,t/6]);
   if(B.split>.3)for(const f of [0,1])lines(a,q,A,B,A.c-A.split*f,B.c-B.split*f,.165,col)
  }else if((s>=5182&&s<7529||s>=9200&&s<10639)&&A.split>.3){
   if(A.split<2.1)quadRoad(b.solid,a,q,A.c-A.split,A.c-.059,B.c-B.split,B.c-.059,.057,.057,winter?0xc1c4cb:0x716f6b);
   else{
    quadRoad(winter?b.snow:b.turf,a,q,A.c-A.split,A.c-.069,B.c-B.split,B.c-.069,.085,.085,winter?0xe1e5e8:0x96a681,[0,s/6,A.split/6,t/6]);
    for(const f of [0,1])lines(a,q,A,B,A.c-A.split*f,B.c-B.split*f,.165,col)
   }
   if(baikalRail(s+step*.5))crashRail(b,a,q,A,B,winter)
  }
  s=t
 }
 if(seg===Math.floor(zeonHump.s/250))humpPanels(r,b,winter,zeonHump);
 if(seg===Math.floor(schoolHump.s/250)){
  for(const sign of [-1,1])humpPanels(r,b,winter,schoolHump,sign*schoolHump.offset)
 }
 // Mount the lane directions on the existing right-hand lamp.
 if(within(48294)){
  // Through + right arrows on the moving outer lane before the
  // museum driveway. Keep the triangles on each two-metre grade.
  const tone=winter?0xaaa79b:0xc1bfb5;
  for(const s of [48294,48350]){
   const d=(width(s).edge+3.61)*.5;
   const pt=(x,u)=>at(r.at(s+u),d+x,.019);
   for(const u of [-2,0])quadRoad(b.paint,r.at(s+u),r.at(s+(u<0?0:1.52)),d-.083,d+.083,d-.083,d+.083,.019,.019,tone);
   b.paint.tri(pt(-.42,1.52),pt(.42,1.52),pt(0,2.63),tone);
   b.paint.quad(pt(.083,-.51),pt(.77,-.51),pt(.77,-.34),pt(.083,-.34),tone);
   b.paint.tri(pt(.72,-.82),pt(1.43,-.425),pt(.72,-.03),tone)
  }
 }
 if(within(6426)){
  const p=r.at(6426),w=width(6426);
  b.metal.rod(at(p,w.r+.92,5.17),at(p,w.r-2.42,5.17),.043,metal,6);
  b.metal.rod(at(p,w.r+.92,5.8),at(p,w.r-.44,5.17),.027,metal,5);
  roadSign(group,p,w.r-1.28,5.17,-.07,2.1,1.05,boardTexture(512,256,c=>{
   c.fillStyle='#1358a4';c.fillRect(0,0,512,256);
   c.strokeStyle=c.fillStyle='#fff';c.lineWidth=7;c.strokeRect(8,8,496,240);
   const arrow=(x,y,dir)=>{
    c.save();c.translate(x,y);c.rotate(dir*Math.PI*.5);
    c.beginPath();c.moveTo(0,-32);c.lineTo(29,12);c.lineTo(-29,12);c.closePath();c.fill();c.restore()
   };
   for(const x of [100,207,316]){
    c.fillRect(x-9,62,18,151);arrow(x,66,0)
   }
   c.fillRect(57,114,48,18);arrow(61,123,-1);
   c.fillRect(398,86,18,127);c.fillRect(398,86,56,18);arrow(449,95,1)
  }))
 }
 if(seg===29)trimRingMedian(r,winter?b.snow:b.turf);
 if(seg===30)trimRingEntry(winter?b.snow:b.turf);
 for(const s of r.signals)if(within(s)){
  const stop=s===4638?4644.9:s,a=r.at(stop),w=width(stop);
  newSignal({...a,s},w,b,group,lampList,r);zebra(r,stop,b,winter)
 }
 for(const s of r.crossings)if(within(s)){
  const a=r.at(s),w=width(s);
  // OSM 12597954558 v4 (2026-08-17): crossing:markings=no.
  // Keep the crossing, sign and its driving logic; omit only the paint.
  if(s!==850)zebra(r,s,b,winter);
  if(s===54073){
   // Two opposed verges, both faces visible on the forward panorama.
   const tex=boardTexture(256,256,pedestrian);
   for(const d of [w.l-1.6,w.edge+1.6]){
    b.metal.rod(at(a,d,0),at(a,d,3.31),.048,metal);
    roadSign(group,a,d,3.05,-.074,.77,.77,tex)
   }
   continue
  }
  if(s===19158)elovyFrames(r,b,s);
  b.metal.rod(at(a,w.edge+.57,0),at(a,w.edge+.57,3.31),.048,metal);
  roadSign(group,a,w.edge+.57,3.05,-.074,.77,.77,boardTexture(256,256,pedestrian))
 }
 for(const s of returnCrossings)if(within(s)){
  const a=westPoint(r,s),d=-width(s).back*.5-.72;
  zebra(r,s,b,winter,true);
  // Standard sign treatment and offset are inferred, not surveyed.
  b.metal.rod(at(a,d,-.38),at(a,d,3.31),.048,metal);
  roadSign(group,a,d,3.05,.074,.77,.77,boardTexture(256,256,pedestrian),Math.PI)
 }
 tractDetails(r,b,group,lo,hi,winter);
 const pitch=town?34:93;
 for(let s=Math.ceil(lo/pitch)*pitch;s<hi;s+=pitch){
  if(s>22389)continue;
  if(breaks.some(v=>Math.abs(v-s)<9)||s<18&&s>=0||Math.abs(s-FUEL)<102)continue;
  const p=r.at(s),w=width(s);
  if(s<545)lamp(b,p,p.bank-2.6,true);
  // Double-arm posts at the actual corners are built with the enclosure.
  if(s===578)continue;
  const post=d=>{
   if(s>12000&&s<15500&&underSpanPlan(p.x+p.rx*d,p.z+p.rz*d,2.4))return;
   if(s>1086&&s<2020){legacyLamp(b,p,d,winter);b.bulbs?.push([...at(p,d,6.8),true])}
   else{
    lamp(b,p,d,false);
    if(s>2550&&s<3780)accentPole(b,p,d,winter)
   }
  };
  const stop=serviceArea(s,-4.35);
  // Keep both the lamp foot and its span anchor on the remaining walk.
  const wireWidth=s===1224?{...w,l:-9.51}:w;
  if(!(stop&&pavedAt(stop,s,-4.35))&&!exitNear(s,-1,.85,1.3)&&!(s>=7886&&s<=7954))post(s>=68&&s<=238?-10.622:wireWidth.l-.85);
  if(town&&!exitNear(s,1,.92,1.35)&&s>670&&s<10499&&w.fw>6&&!(s>2945&&s<2975))post(w.r+.92);
  if(s===374){
   // Terminate the two existing lines on a transverse suspension.
   post(w.r+.92);
   spanWire(b,p,w);
   for(const k of [-.65,.65])b.metal.rod(at(p,k,6.89),at(p,k,7.01),.019,0x353738,4)
  }
  if(s<7503&&(s+pitch<400||s>=606)){
   const q=r.at(s+pitch);
   if(s<1120)for(let k of [-.65,.65]){const pt=r.at(s+pitch*.5),h=6.9;const x=at(pt,k,h-.34);b.metal.rod(at(p,k,h),x,.012,0x292928,3);b.metal.rod(x,at(q,k,h),.012,0x292928,3)}
   if(s>=272&&s<=340)post(w.r+.92);
   if(s>=68&&s<=238)spanWire(b,p,{l:-9.772,r:9.857});
   else if(s===918||s===952||s===1020)squareSpan(b,r,s);
   // The actual return conductor is off the route axis at this merge.
   // trolley-wire.js builds these spans on their real anchor frames.
   else if(s!==612&&s!==1258&&s!==1292&&s!==1326)spanWire(b,p,s===646?{...wireWidth,r:12.28}:wireWidth)
  }
 }
 for(const [s,t,light] of signs)if(within(s)){
  const p=r.at(s),d=width(s).edge+(s===545?5.78:2.9);
  for(let k of [-1.34,1.34])b.metal.rod(at(p,d+k,-.3),at(p,d+k,3.1),.065,metal);
  const board=()=>roadSign(group,p,d,2.82,-.09,4.84,1.03,signTexture(t,light),.07);
  if(s===48219||s===53839)mark(b,s===48219?'taltsy':'bolshaya-rechka',board,group);else board();
 }
 for(let s of [112,7579,8029,...signedSpeeds.map(a=>a[0]),68489,69789,70889])if(within(s)){
  const p=r.at(s),d=width(s).edge+(s===112?3.21:twoLaneTract(s)?2.04:.84);b.metal.rod(at(p,d,0),at(p,d,3.3),.045,metal);
  roadSign(group,p,d,2.97,-.057,.81,.81,limitTexture(String(limit(s))),.04)
 }

 powerLines(b,r,seg);
 if(within(FUEL))stationVerge(r,b,winter);
}

