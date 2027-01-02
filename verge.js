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
// Seeded forest roots confirmed on the Listvyanka road surface in
// either season. Keep the two hand-placed trees at the final turnout.
// Quantize the local world coordinates to centimetres once per root.
const rootKey=(x,z)=>Math.round(x*100)*1e7+Math.round(z*100);
const listvyankaRoadRoots=new Set([
 [19236.04185,31222.80556],[19238.10756,31222.13729],[19253.32062,30567.60690],[19256.33260,30753.82437],
 [19282.51926,31244.20143],[19283.43943,30825.58681],[19290.10396,30850.54671],[19295.95766,30698.15125],
 [19296.64447,30731.31429],[19296.94209,30702.21406],[19297.64290,30694.69413],[19303.56765,30607.84972],
 [19305.61741,30593.82343],[19313.41372,30895.59498],[19321.93148,30905.05296],[19322.28125,31251.14927],
 [19330.65507,30906.39816],[19331.74092,30914.16502],[19331.98125,31249.25445],[19333.25452,31254.27776],
 [19344.00529,30942.99898],[19345.76175,30932.09596],[19349.81107,30982.93813],[19356.55591,30942.92367],
 [19359.14562,31030.14908],[19365.87451,30948.83488],[19368.51519,31057.36791],[19370.80313,31063.01389],
 [19382.22730,31257.90108],[19389.80139,30985.00353],[19390.57884,30979.90158],[19390.95931,31101.13932],
 [19395.61157,31119.51961],[19397.96601,31117.04910],[19399.55907,31113.45730],[19400.31151,31124.42246],
 [19401.09189,31257.99541],[19403.02872,31104.66788],[19405.68456,31352.29677],[19409.49798,31140.22767],
 [19411.19286,31152.06158],[19413.08926,31151.76724],[19413.84923,31080.39144],[19414.05986,31151.54428],
 [19414.78991,31149.92729],[19415.73071,31258.33073],[19417.60216,31157.56036],[19418.52845,31156.04575],
 [19420.59154,31256.34024],[19420.63817,31165.04518],[19420.71539,31159.25637],[19424.67413,31168.09529],
 [19424.74157,31168.63212],[19425.34369,31169.02445],[19427.64879,31169.35650],[19443.18935,31170.15701],
 [19443.61015,31252.83948],[19444.43242,31175.89543],[19445.21695,31171.57268],[19445.39523,31247.60351],
 [19482.16885,31371.51566],[19492.86233,31350.86786],[19498.09180,31354.51309],[19515.69738,31328.76477],
 [19521.83741,31209.82788],[19525.21605,31323.04953],[19531.04984,31318.12482],[19547.95372,31302.06489],
 [19552.95488,31289.69859],[19555.59124,31289.36609],[19556.91789,31287.27625],[19557.41180,31279.79478],
 [19558.87930,31277.79241],[19559.33291,31281.04124],[19562.39140,31279.47414],[19721.45851,31317.41121],
 [19721.95296,31357.28809],[19722.30311,31311.55164],[19724.02479,31355.69703],[19724.63451,31351.44727],
 [19725.18380,31354.92385],[19730.21546,31414.70781],[19765.12661,31401.48343],[19766.63983,31401.80926],
 [19781.06079,31402.26761],[20251.44749,31658.44531],[20266.16313,31602.62349],[20800.52484,32127.04324],
 [20826.69303,32077.67082],[20827.97167,32081.18649],[20828.03511,31970.11377],[20867.74793,31982.71091],
 [20879.51658,31959.16388],[21202.69855,32540.59860],[21203.96994,32541.60597],[21225.01535,32583.99804],
 [21230.42163,32587.16692],[21246.32484,32597.03088],[21250.83897,32594.87477],[21275.47857,32522.27315],
 [21281.22782,32517.11880],[21284.27464,32510.79813],[21325.39678,32607.24620],[21327.52092,32429.35797],
 [21334.42191,32714.88156],[21342.55420,32580.65357],[21350.38706,32566.35427],[21354.89413,32700.81499],
 [21363.40993,32537.99898],[21367.63010,32683.94256],[21398.93447,32627.86989],[21412.82546,32607.65435],
 [21415.78626,32600.31758],[21430.98211,32574.62338],[21434.32779,32706.36817],[21445.20465,32801.75850],
 [21458.78052,32780.15486],[21482.18782,32753.85988],[21484.82722,32749.56018],[21500.39850,32747.68638],
 [21505.83936,32722.00594],[21510.66724,32719.94133],[21518.05369,32710.33258],[21558.91790,32659.65515],
 [21564.34858,32949.09817],[21567.86789,32798.03587],[21568.37391,32949.12459],[21587.75556,32820.74552],
 [21596.71576,32823.83663],[21598.39579,32827.49662],[21598.57174,32875.46661],[21622.00751,32819.47454],
 [21622.17966,32817.04596],[21650.74942,32762.88634],[21986.46476,33301.17470],[21994.46957,33307.52724],
 [22005.25410,33308.95421],[22012.28799,33313.15739],[22023.18792,33318.39668],[22030.20315,33235.02640],
 [22038.52091,33306.45097],[22043.06063,33301.37749],[22045.77501,33297.10830],[22047.03291,33206.28034],
 [22052.92206,33188.50657],[22053.02597,33189.49517],[22069.15209,33253.92599],[22072.93751,33243.35512],
 [22097.39452,33211.18197],[22368.86719,33817.80949],[22427.78988,33881.43046],[22434.33235,33875.40165],
 [22456.40605,33859.00888],[22527.23834,33799.19357],[22536.96893,33789.66762]
].map(([x,z])=>rootKey(x,z)));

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
   // Suppress both cards and contact. Keep the original random stream.
   const inLane=!near&&!b.shared&&Z>30000&&listvyankaRoadRoots.has(rootKey(X,Z));
   // Keep the Novolisikha boarding walk clear of its winter trunk.
   const onBayWalk=!b.shared&&Math.abs(X+6637.91454)<.01&&Math.abs(Z+10002.70629)<.01;
   if(inLane||onBayWalk||insideBuilding(X,Z))b=omit;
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
// Seeded trunks in Nikola on exposed asphalt, checked with a vehicle
// footprint in both seasons. Match centres to 1 cm, not the entire verge.
// Coordinates are independent of neighbouring tile load order.
const nikolaTrunks=[
 19036.972,28389.119,19047.530,28367.297,19087.028,28311.285,19231.352,29613.945,
 19233.839,29623.742,19236.380,29627.460,19239.815,29642.806,19242.814,29645.838,
 19251.639,29684.835,19252.584,29678.993,19257.395,29719.991,19258.450,29417.371,
 19259.095,29719.456,19259.661,29725.300,19259.670,29722.131,19260.630,29404.686,
 19260.758,29377.551,19261.082,29399.720,19262.635,29384.790,19263.338,29364.587,
 19263.501,29378.546,19263.597,29732.934,19263.751,29734.685,19267.488,30344.820,
 19279.319,29517.636,19281.180,29526.170,19281.723,29534.254,19283.684,29545.332,
 19285.148,29564.485,19286.256,29568.729,19286.648,29569.492,19287.062,29566.281,
 19287.363,29380.972,19287.600,29568.601,19288.470,29596.302,19289.354,29609.575,
 19289.488,29588.316,19290.263,29603.872,19290.575,29614.311,19291.727,29607.820,
 19292.343,29632.639,19292.702,29633.948,19293.379,29632.840,19293.672,29656.542,
 19294.230,29651.284,19295.593,29647.060,19295.615,29673.725,19296.115,29666.047,
 19296.990,29671.214,19298.128,29668.996,19299.274,29674.883,19299.314,29680.596,
 19302.001,29688.020,19304.092,29705.067,19304.563,29698.910,19305.103,29704.685,
 19305.145,29702.452,19305.328,29699.983,19305.590,29713.241,19306.217,29704.899,
 19306.728,29704.721,19309.262,29715.952,19313.483,29730.883,19327.095,29369.169,
 19338.521,29390.754,19338.672,30333.733,19339.694,30427.886,19343.936,29402.086,
 19345.311,29951.654,19347.571,29997.091,19347.773,30160.570,19349.130,30147.205,
 19350.457,30025.092,19363.294,29454.579
];
export function nikolaRoadTree(x,z){
 if(x<18900||x>19500||z<28200||z>30600)return false;
 for(let j=0;j<nikolaTrunks.length;j+=2){
  if(Math.abs(x-nikolaTrunks[j])<.01&&Math.abs(z-nikolaTrunks[j+1])<.01)return true
 }
 return false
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
   birch(seg<267&&nikolaRoadTree(x,z)?omit:b,[x,y-1.6,z],(14+rnd()*21)*(dist>136?1.25:1),id,rnd,false,world.winter)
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
    const variant=rand()>.483?0:rand()>.21?1:2;
    // Leave the short gravel entrance bare without perturbing adjacent plants.
    if(side>0&&Math.abs(u-64592.5)<5.2){rand();rand();rand();continue}
    bush(b,mark,h,variant,rand,false)
   }
  }
 }
}
