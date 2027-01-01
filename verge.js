import * as T from 'three';
import {width,rng,clamp,smooth,isTown,onCoast,FUEL,LENGTH} from './route.js';
import {twoLaneTract,roadEdge} from './road-edge.js';
import {otherRoad} from './tract-world.js';
import {underSpanPlan} from './tract-spans.js';
import {exitNear} from './crossings.js';

import {at} from './mesh.js';
import {insideBuilding} from './geo/occupied.js';
const empty={quad(){},rod(){},box(){}};
const omit={tree:empty,trunk:empty,solid:empty,snow:empty};

// Nearest trunks have real volume and surface normals. The crown is a
// collection of interlocking photographic cards that also casts dappled light.
function trunk(b,x,y,z,h,idx,rnd,winter){
 const r=clamp(h*(.008+.004*rnd()),.081,.32),bark=idx===1?0xf9ead9:idx===3?0xb69676:0x9b8c81;
 const material=idx===1?b.solid:b.trunk;
 const count=7,lean=(rnd()-.5)*.11,height=h*([.37,.32,.27,.54,.24,.34][idx]);
 for(let i=0;i<count;i++){
  const a=2*Math.PI*i/count,da=2*Math.PI/count;
  const point=(angle,d,H)=>[x+Math.cos(angle)*r*d+lean*H/height,y+H,z+Math.sin(angle)*r*d];
  material.quad(point(a,1.08,-.32),point(a+da,1.08,-.32),point(a+da,.61,height),point(a,.61,height),
   bark,[i/count,0,(i+1)/count,height/1.94],undefined,.55)
 }
 if(winter&&rnd()<.7){
  b.snow.rod([x,y-.33,z],[x,y+.19,z],r*2.35,0xc3cfdd,6,r*.95)
 }
 if(idx===1)for(let k=0;k<8;k++){
  const q=rnd()*Math.PI*2,l=(rnd()*.59+.35)*h*.19;
  const yy=y+l*1.12,x1=x+Math.sin(q)*r*1.02,z1=z+Math.cos(q)*r*1.02;
  b.solid.box({x:x1,y:yy,z:z1,fx:-Math.sin(q),fz:Math.cos(q),rx:Math.cos(q),rz:Math.sin(q)},0,0,0,r*(.2+.67*rnd()),.021+rnd()*.068,r*.19,0x443d37)
 }
}
export function birch(b,p,h,idx,rnd,near,winter,registered=false){
 // Auxiliary trees share their render sector, including district-local meshes.
 // Suppressed crowns still consume the same random samples.
 if(!registered){
  const contact=b.physical??b.shared?.metal?.contact??b.metal?.contact;
  if(contact){
   const origin=b.shared?b.base:null;
   const X=p[0]+(origin?.x??0),Y=p[1]+(origin?.y??0),Z=p[2]+(origin?.z??0);
   if(insideBuilding(X,Z))b=omit;
   else contact.circle(X,Y-.25,Z,clamp(.015*h,.065,.37),h+.35,b.shared?'district-tree':'verge-tree')
  }
 }
 const [x,y,z]=p,rot=rnd()*Math.PI,f=idx>=3?.48+rnd()*.29:.61+rnd()*.29;
 const shade=.68+rnd()*.52;
 const color=new T.Color().setRGB(shade*.94,shade,shade*(winter?1.09:.89));
 const u=idx%3/3,v=idx>2?0:.5;
 const cut=near?([.132,.134,.139,.31,.069,.061][idx]):.011;
 const uv=[u+.002,v+.5*cut,u+1/3-.002,v+.496];
 const cards=near?3:2;
 for(let j=0;j<cards;j++){
  const a=rot+j*Math.PI/cards,X=Math.sin(a)*h*.5*f,Z=Math.cos(a)*h*.5*f;
  const lean=(j===0?.01:-.01)*h;
  b.tree.quad([x-X,y-.31+h*cut,z-Z],[x+X,y-.31+h*cut,z+Z],[x+X+lean,y+h,z+Z],[x-X+lean,y+h,z-Z],color,uv,[0,1,0],.46)
 }
 if(near)trunk(b,x,y,z,h,idx,rnd,winter)
}
export function bush(b,xyz,h,idx,rnd,detail){
 const [x,y,z]=xyz,a=rnd()*Math.PI;
 const f=idx===5?.77+rnd()*.33:.98+rnd()*.63;
 const s=.45+.47*rnd();
 const color=new T.Color().setRGB(s,s*.95,s*.83);
 const u=idx%3/3,v=idx>2?0:.5,uv=[u+.003,v+.015,u+.327,v+.494];
 const n=detail?3:2;
 for(let j=0;j<n;j++){
  const q=a+Math.PI*j/n,X=Math.sin(q)*h*.5*f,Z=Math.cos(q)*h*.5*f;
  const lean=h*.083;
  b.herb.quad([x-X,y-.065,z-Z],[x+X,y-.065,z+Z],[x+X+lean,y+h,z+Z],[x-X+lean,y+h,z-Z],color,uv,[0,1,0],.28)
 }
}
export function courtyard(s,d){
 return d>0&&s>15957&&s<16145&&d<58||
  s>48408&&s<48494&&d>0&&d<50||
  s>48441&&s<48497&&d<0&&d>-17
}

// Clearance behind the verge. The first stretch has frontage roads and
// showrooms on the right, a motorway junction and pasture on the left.
export function clearing(u,side){
  if(side>0&&u>13805&&u<14047)return 118;
  if(side>0&&u>=14047&&u<14125)return 12;
 if(u<10780||u>13640)return 0;
 if(side<0)return u<11500?104:u<12200?85:u<12730?22:14;
 if(u<11400)return 96;
 if(u<11736)return 18;
 if(u<11902||u>12190&&u<12802||u>13086&&u<13490)return 86;
 return 26
}
export function undergrowth(b,r,world,seg,roads){
 const rnd=rng(seg*71+22153),lo=seg*250;
 if(!world.winter&&lo+250>22504&&lo<64639)grassFringe(b,r,lo);
 for(let s=lo;s<Math.min(lo+250,LENGTH+106);s+=isTown(s)?3.82:2.08){
  const u=s+rnd()*2,w=width(u),p=r.at(u),town=isTown(u),shore=u>64539;
  if(u<570||Math.abs(u-FUEL)<113||town&&roads.some(k=>Math.abs(k-u)<10))continue;
  for(let side of [-1,1]){
   if((shore||p.bank<18)&&side===1)continue;
   if(side<0&&(u>68432&&u<68615||u>68670&&u<68816||u>69181&&u<69236||u>69378&&u<69491||u>69756&&u<69791||u>70659&&u<70678||u>70971&&u<71022||u>71106&&u<71173||u>70278&&u<70294||u>67735&&u<67824||u>71398&&u<71491||u>71710&&u<71757))continue;
   const edge=side>0?w.edge:w.l;
   const verge=twoLaneTract(u)||w.tract&&side>0&&u>=10790?roadEdge(u,side):null;
   if(verge?.deck)continue;
   const clearingSite=courtyard(u,side*7);
   if(clearing(u,side)>0&&side>0)continue;
   if(!world.winter){
    if(exitNear(u,side,6,6))continue;
    const patch=Math.sin(u*.039+side*2.3)+.5*Math.sin(.28*u);
    const n=town?(shore?3:2):verge?(patch<-.68?0:patch<.05?2:6):clearing(u,side)>0?patch<.28?0:3:patch<-.7?4:8;
    for(let j=0;j<n;j++){
     const weed=j<4&&!town,low=weed||rnd()<.33;
     const dist=town?5.71+rnd()*6.01:weed?(verge?Math.max(3,verge.hard+verge.loose+1.12):1.52)+rnd()*2.46:(verge?5.62:4.15)+11.57*rnd();
     const [x,,z]=at(p,edge+side*dist,0,rnd()*2.13);
     if(side<0&&u<22590&&(otherRoad(r,x,z)?.off??1e3)<2.57)continue;
     const y=dist>5.85?world.ground(x,z):p.y-(dist<2.8?.058:.187);
     const id=weed?(rnd()<.08?1:patch<.18||rnd()<.13?2:0):low?0:3+Math.floor(rnd()*3);
     const h=low?(weed?verge?.16:.31:.58)+rnd()*(weed&&verge?.32:.54):(town?.79:1.04)+rnd()*(town?1.36:2.22);
     // Maintain random consumption across both sides of the route.
     if(clearingSite||seg===61&&underSpanPlan(x,z)){rnd();rnd();rnd();continue}
     const open=Math.abs(u-37500)<53||Math.abs(u-30250)<95;
     bush(b,[x,y,z],open&&dist<7?h*.48:h,id,rnd,!low)
    }
   }else if(!town&&!clearingSite){
    const dist=(verge?Math.max(3.12,verge.hard+verge.loose+1.6):3.12)+rnd()*10.7,[x,,z]=at(p,edge+side*dist);
    if(clearing(u,side)>0||exitNear(u,side,dist,4))continue;
    if(side<0&&u<22590&&(otherRoad(r,x,z)?.off??1e3)<2.71)continue;
    const y=dist>6?world.ground(x,z):p.y-.18;
    // The small winter trees bypass the main forest clearance. Exclude
    // only roots beneath 533725464 and consume the same random samples.
    const vergeBatch=seg===61&&underSpanPlan(x,z)?omit:b;
    if(rnd()<.48)birch(vergeBatch,[x,y,z],1.28+rnd()*2.52,4,rnd,false,true);
    else for(let j=-1;j<2;j++){
     const a=[x+j*.3,y-.29,z+j*.44];
     vergeBatch.solid.rod(a,[a[0]+(rnd()-.5)*.78,y+.37+rnd()*.84,a[2]+rnd()*.6],.021,0x726251,3,.008)
    }
   }
  }
 }
 // The forest above Listvyanka: the tall tree line starts behind the houses.
 if(lo>64479){
  const count=lo>=67189?300:140;
  for(let j=0;j<count;j++){
   const u=lo+rnd()*250,p=r.at(u),dist=31+rnd()**.87*272;
   const [x,,z]=at(p,-dist,0);const v=r.past(x,z);
   if(v.dist<26||v.d>0)continue;
   let y=world.ground(x,z,v);
   const id=rnd()<.48?3:rnd()<.66?4:1;
   birch(b,[x,y-1.6,z],(14+rnd()*21)*(dist>136?1.25:1),id,rnd,false,world.winter)
  }
 }
}

// Separate seed so patches of road-edge herbs cannot move any tree,
// traffic sign or fuel-station obstacle on a neighbouring section.
function grassFringe(b,r,lo){
 const rand=rng(lo+7128301);
 for(const side of [-1,1]){
  for(let station=Math.max(lo,22504);station<Math.min(lo+250,64639);station+=1.348+rand()*1.34){
   const mood=.52+.21*Math.sin(station*.071+side)+.239*Math.cos(station*.183-side);
   if(rand()>mood+.148||exitNear(station,side,5,4))continue;
   const lip=roadEdge(station,side);
   if(courtyard(station,side*7)||lip.deck||Math.abs(station-56146)<18)continue;
   if(side<0&&station>47986&&station<48258)continue;
   const w=width(station),edge=side>0?w.edge:w.l;
   for(let j=0,n=Math.round(3+rand()*6);j<n;j++){
    const u=station+rand()*2.23,p=r.at(u),dx=rand()**1.53*2.519;
    const d=edge+side*(lip.hard+lip.loose+.259+dx);
    const h=(.13+rand()**1.23*.36)*(.51+mood*.94);
    const mark=at(p,d,-.119-dx*.044);
    bush(b,mark,h,rand()>.483?0:rand()>.21?1:2,rand,false)
   }
  }
 }
}
