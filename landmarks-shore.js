// The shore is built from the same OSM bank distances as the terrain.
// Sections follow the actual carriageway normal; only the loose boulders,
// variation in gravel colour, and low vegetation are procedurally scattered.
import {rng,clamp,smooth,mix} from './route.js';
import {shoreGround} from './coast-level.js';
import {wallInner,wallOuter,isRetained,hasParapet,bermWidth,shingleProfile} from './landmarks-shore-level.js';
import {bush,birch} from './verge.js';
import {desktopTier} from './desktop-quality.js';

export const shoreGaps=[
  [65544,65556,29,54],[66018,66056,43,85],
  [67185,67186,73,76],[67605,67616,57,73],
  // Mapped Rogatka loading apron: no generated riprap or beach over its pavement.
  [67606.8,67619.8,47,61],[67765,67768,33,51],
  [68417,68423,13,24],[68685,68689,20,29],[68695,68697,20,23],
  [69443,69447,16,20],[70689,70692,9,24],[70945,70947,9,20],
  [71158,71188,16,58],[71302,71353,27,92],[71350,71354,30,36],
  [71385,71388,31,44],[71438,71439,42,45]
];
const streams=[[67833,2.77],[69303,3.54],[70207,2.78],[71096,2.88],[71786,3.04]];
const reserved=[[67495.8,67545.7],...streams.map(([s,w])=>[s-w,s+w])];
const dry=[0x7b736b,0x8e8477,0x696761,0x70695e,0x6a6b6b,0x8a7863,0x756d68];
const wet=[0x514b44,0x505150,0x63594b,0x393e3d,0x50443d,0x333438,0x635947];
const flake=[0x9faeb5,0xaabdc7,0xbad1d8,0xcbdbe0,0x8dabb6];
const TAU=Math.PI*2;
const xyz=(p,d,h,t=0)=>[p.x+p.rx*d+p.fx*t,h,p.z+p.rz*d+p.fz*t];
function blocked(s,d,r=0){
  if(reserved.some(([a,c])=>s>a-r&&s<c+r))return true;
  return shoreGaps.some(([a,c,x,z])=>s>a-1.6-r&&s<c+1.6+r&&d>=x-3.13-r&&d<z+2+r);
}
function faceNormal(a,b,c){
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
  const x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
  const X=v*z-w*y,Y=w*x-u*z,Z=u*y-v*x;
  const m=Math.hypot(X,Y,Z)||1;
  return [X/m,Y/m,Z/m];
}

// Hand-sized pebbles are in the common gravel material. The larger
// fractured granite blocks have their own asymmetric, buried bases,
// chamfered top planes, a waterline tint and a convex snow cap in winter.
function boulder(mesh,position,radius,height,rot,random,winter,ice=false){
  const [x,y,z]=position;
  const u=Math.cos(rot),v=Math.sin(rot);
  const W=radius,D=radius*(.54+.43*random());
  const dx=(random()-.5)*.51,dz=(random()-.5)*.48;
  const slope=.31*random(),worn=random()*.275+.41;
  const rows=radius>.595?6:5;
  const ground=[],ledge=[],crown=[];
  for(let i=0;i<rows;i++){
    const a=TAU*(i+random()*.31)/rows;
    const c=Math.cos(a),s=Math.sin(a),f=.797+.226*random();
    const at=(e,k,y0)=>[x+W*e*u-D*k*v,y0,z+W*e*v+D*k*u];
    ground.push(at(c*f*.827,s*f*.827,y-1.46*height-.294));
    ledge.push(at(c*f,s*f,y+height*(.18+.257*random()+s*.093)));
    crown.push(at(c*worn+dx,s*worn+dz,y+height*(.751+s*slope+c*.146+random()*.137)));
  }
  const tone=ice?flake:y<.38?wet:dry;
  const m=tone[Math.floor(random()*tone.length)];
  const cap=ice?0xccdce3:winter&&y>.048?0xe2e6e5:m;
  const top=[x+dx*W*u-dz*D*v,y+height*.917,z+dx*W*v+dz*D*u];
  for(let i=0;i<rows;i++){
    const j=(i+1)%rows;
    mesh.quad(ground[i],ledge[i],ledge[j],ground[j],m,undefined,null,.54);
    mesh.quad(ledge[i],crown[i],crown[j],ledge[j],m,undefined,null,.88);
    mesh.tri(crown[i],top,crown[j],cap,undefined,faceNormal(crown[i],top,crown[j]));
  }
}

function section(r,s){
  const p=r.at(s),edge=p.bank,span=clamp(edge-6.327,1.3,36);
  // Narrow banks are riprap. Broader bays have lighter strips of pea
  // gravel and a swash zone. The relief never crosses the footway.
  const wave=Math.sin(s*.0341)*.84+Math.cos(s*.053)*.51+Math.sin(s*.173)*.13;
  let beach=smooth(span,5,16);
  if(s<67877)beach=.451+.286*Math.sin(s*.017);
  if(s>71151&&s<71349)beach*=.51;
  const detritus=(Math.sin(s*.287)*.36+Math.cos(s*.523)*.299+Math.sin(s*.0612)*.513);
  const apron=s<67000||s>71162||span>16?.892:.21;
  const retained=isRetained(s);
  const end=retained?wallOuter+bermWidth(s,edge):
    edge+clamp(.919+beach*(1.297+wave*.971)+detritus*apron,.387,3.717);
  const inset=Math.min(span-.319,3.823+beach*6.733+wave*.762);
  let head=Math.max(6.34,edge-inset+detritus*.71);
  if(s>71128)head=Math.max(head,Math.min(edge-.724,12.598));
  if(s>71515)head=Math.max(head,Math.min(edge-.355,16.319));
  if(retained)head=wallOuter+.121;
  const inner=retained?wallOuter-.032:Math.max(6.052,head-Math.min(.994,span*.175));
  const waveHeight=.139*Math.sin(.28*s)+.073*Math.sin(.92*s)+.083*Math.cos(.115*s);
  const ground=d=>retained?shingleProfile(s,d,edge,p.y):shoreGround({s,d,bank:edge,y:p.y})??p.y-.194;
  function level(d){
    const t=clamp((d-head)/(end-head),0,1);
    const stepped=Math.max(0,edge-d)*(.111+.019*wave)+.129;
    const line=stepped*(1-smooth(t,.818,.988))+.096*waveHeight;
    const lift=s<67000&&s>65110&&(s<65541||s>66092)?.409:.181;
    const y=ground(d)+.126+lift*Math.sin(t*Math.PI)+waveHeight*.271;
    const raised=Math.max(y,line+waveHeight*.53,Math.min(.731,ground(head))*(1-smooth(t,.345,.925)));
    const rubble=.131*Math.sin(d*1.52+s*.576)+.034*Math.cos(d*.98-s*2.174);
    return mix(raised+rubble*Math.sin(t*Math.PI),-.942,smooth(t,.839,1));
  }
  return {p,s,edge,head,inner,end,beach,ground,level,retained};
}

// Share vertices and UVs between rows. Projecting the gravel by horizontal
// distance rather than by strip ID avoids a visible ripple every two metres.
function gravelRow(batch,seg,winter){
  if(seg.start!=null)return seg.start;
  const {p,s,head,inner,end,level,ground}=seg;
  const start=seg.start=batch.pos.length/3;
  for(const t of [-1,0,.138,.336,.539,.727,.866,.927,1]){
    const d=t<0?inner:mix(head,end,t),h=t<0?ground(d)-.248:level(d);
    const slope=(level(d-.521)-level(d+.521))/1.042;
    const len=Math.hypot(slope,1);
    const norm=[p.rx*slope/len,1/len,p.rz*slope/len];
    const fleck=Math.sin(s*.147+d*.392)*.08+Math.cos(s*.469-d*.365)*.092;
    // On the long oblique shot, two-metre rows with a blue/black wetness step
    // read as a second moving sheet of water. This is the existing pebble beach,
    // not water: keep its stone texture, damp gradation and winter snow.
    const shade=(.66+.31*smooth(h,-.16,1.22)+fleck*.23)*(t<0?.66:1);
    const color=winter?0xb7d7f0:0xb1aaa0;
    const cross=d-h*.354,jitter=.211*Math.sin(d*.774+s*.541);
    batch.vertex(xyz(p,d,h),norm,color,(.789*cross-.615*s+jitter)/2.358,
      (.615*cross+.789*s-jitter)/2.358,winter?.974+fleck*.355:shade);
  }
  return start;
}
function beachStrip(batch,a,c,winter){
  const A=gravelRow(batch,a,winter),B=gravelRow(batch,c,winter);
  if(a.s===68254&&c.s===68255){
    // At the first end wall the inner edge steps seaward. Continue the
    // last gravel triangle to the landward foot of that same wall.
    const corner=batch.pos.length/3,h=batch.pos[3*B+1];
    batch.vertex(xyz(c.p,wallInner-.032,h),[0,1,0],winter?0xb7d7f0:0xb1aaa0,
      batch.uv[2*B]-.18,batch.uv[2*B+1]-.14);
    batch.idx.push(A,B,corner)
  }
  for(let i=0;i<8;i++)batch.idx.push(A+i,A+i+1,B+i+1,A+i,B+i+1,B+i);
}

function retainingWall(b,a,c,winter,seed){
  const A=a.p,C=c.p;
  const near=wallInner,far=wallOuter;
  const at=(p,d,h,t=0)=>xyz(p,d,p.y+h,t);
  const cap=seed%9<3?0xa59f94:0xb6b3a1;
  const lid=winter?0xe1e5e6:0xc2bdb2,slab=b.solid,panel=b.concrete??slab;
  const raised=hasParapet((a.s+c.s)*.5);
  const height=raised?.396:.118,plinth=height-.101;
  slab.quad(at(C,near,-.517),at(A,near,-.517),at(A,near,plinth),at(C,near,plinth),cap);
  const rim=(e,f,y,m)=>slab.quad(at(A,e,y),at(A,f,y),at(C,f,y),at(C,e,y),m,
    [0,a.s/1.697,(f-e)/1.697,c.s/1.697]);
  rim(near-(raised?.041:0),far+.067,height,lid);
  const hits=slab.contact;
  if(hits){
    hits.walkQuad(slab);
    // Keep the seaward face solid only below the actual lip. The flush
    // sections must remain walkable and the stream gaps stay open.
    const bottom=p=>xyz(p,far+.068,-1.77);
    hits.edge(bottom(A),bottom(C),.059,Math.max(A.y,C.y)+height+1.702,'quay-face');
    if(raised){
      const U=at(A,(near+far+.026)*.5,0),V=at(C,(near+far+.026)*.5,0);
      const dx=V[0]-U[0],dz=V[2]-U[2],low=Math.min(A.y,C.y);
      hits.box((U[0]+V[0])*.5,low+.091,(U[2]+V[2])*.5,Math.atan2(dx,-dz),
        far-near+.108,Math.hypot(dx,dz),Math.max(A.y,C.y)-low+height-.091,'quay-parapet')
    }
  }
  slab.quad(at(C,near-.041,plinth-.014),at(A,near-.041,plinth-.014),
    at(A,near-.041,height),at(C,near-.041,height),cap);
  slab.quad(at(A,far+.067,plinth-.013),at(C,far+.067,plinth-.013),
    at(C,far+.067,height),at(A,far+.067,height),cap);
  for(let i=0;i<4;i++){
    const t=i/4,r=(i+1)/4;
    const point=(p,t)=>xyz(p,far+.148*(1-t),mix(-1.77,p.y+plinth,t));
    const value=(i===0?.241:i===1?.603:i===2?.788:1.027)*(.943+.077*Math.cos((seed>>1)*14.782+i*10.994)+.079*Math.sin(seed*.262));
    const color={r:value,g:value*1.286,b:value*1.851};
    const patina=.886+.064*Math.sin(seed*.258);
    panel.quad(point(A,t),point(C,t),point(C,r),point(A,r),color,
      [a.s/3.28,t*1.584,c.s/3.28,r*1.584],null,patina);
    if(i>0){
      const crack=(p,e)=>xyz(p,far+.148*(1-t)+.014,mix(-1.77,p.y+plinth,t)+e);
      b.solid.quad(crack(A,0),crack(C,0),crack(C,.032),crack(A,.032),0x5b594f);
    }
  }
  if(seed%2===0){
    b.solid.quad(at(A,far+.165,-4.571),at(A,far+.165,-4.571,.027),
      at(A,far+.014,plinth,.027),at(A,far+.014,plinth),0x6d655e);
    const top=at(A,far+.076,height+.004),inner=at(A,near-.044,height+.004);
    b.solid.quad(top,xyz(A,far+.076,A.y+height+.004,.036),
      xyz(A,near-.044,A.y+height+.004,.036),inner,0x6e665d);
  }
  // Circular scuppers set in the wall and irregular mineral streaks below.
  if(seed%9===4){
    const toe=-1.173;
    const e=(y,t,bias=.023)=>at(A,far+.148*(plinth-y)/(A.y+plinth+1.77)+bias,y,t);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,c=(i+1)*TAU/8;
      const circle=(a,r)=>e(toe+Math.sin(a)*r,.835+Math.cos(a)*r,.035);
      slab.quad(circle(a,.081),circle(a,.123),circle(c,.123),circle(c,.081),0x72685b);
      slab.tri(circle(a,.081),circle(c,.081),e(toe,.835,.034),0x28272a,undefined,[A.rx,0,A.rz]);
    }
    const base=toe-1.159-.731*Math.sin(seed*.831);
    slab.quad(e(base,.788),e(base+.247,.867),e(toe,.901),e(toe,.764),0x636158);
    slab.quad(e(base-.314,.941),e(base-.419,.954),e(toe-.056,.937),e(toe-.082,.914),0x636057);
  }
  // Removable cedar slats appear only on selected coping sections.
  if(raised&&(seed%14===5||seed%14===6)){
    for(let i=0;i<5;i++){
      const d=near-.032+i*.121;
      b.solid.quad(at(A,d,height+.053),at(A,d+.106,height+.053),
        at(C,d+.106,height+.053),at(C,d,height+.053),winter?0xcad3d6:i%2?0x83563a:0x996c49);
      if(!i)b.solid.quad(at(C,d,height),at(A,d,height),at(A,d,height+.053),at(C,d,height+.053),0x6f4935);
    }
  }
}
function endWall(b,q,sign,winter){
  const p=q.p,m=winter?0xbcc0bc:0x9f9b92;
  const y=p.y+(hasParapet(q.s-sign*.47)?.396:.118);
  const a=xyz(p,wallInner,p.y-.515),c=xyz(p,wallOuter+.117,-1.167),
    d=xyz(p,wallOuter+.066,y),e=xyz(p,wallInner-.042,y);
  if(sign===1)b.solid.quad(a,c,d,e,m);else b.solid.quad(e,d,c,a,m);
}
function fragments(b,sec,rnd,winter){
  const {p,head,edge,end,beach,retained,level}=sec;
  const riprap=retained&&p.s>70014;
  const line=retained?(riprap?1.071:.612):1.107+.346*Math.cos(p.s*.082);
  const terrain=retained?(riprap?1.15:.816):1.268;
  if(rnd()<Math.min(1.0,terrain-.38*beach)){
    const cluster=retained?(rnd()<.53?2:1):(rnd()<.35?4:rnd()<.61?2:1);
    const centre=mix(head,end,rnd()*.754+.052);
    for(let n=0;n<cluster;n++){
      const d=clamp(centre+n*(rnd()-.527)*1.833,head+.133,end-.7);
      const size=(n?.233:.319)+rnd()**2*(1.01-.337*beach)*line*(n?.633:1);
      if(d-size<(retained?wallInner:6.156)||blocked(p.s,d,size+.72))continue;
      const t=(rnd()-.5)*(n?2.414:1.412),y=level(d)-size*.122;
      boulder(b.solid,xyz(p,d,y,t),size,size*(.578+.391*rnd()),rnd()*TAU,rnd,winter);
    }
  }
  // Isolated stacks of pressure ice sit just outside the breakers in winter.
  if(winter&&rnd()<.117){
    for(let n=0;n<3;n++){
      const d=edge+rnd()*3.24+1.317;
      if(blocked(p.s,d,1.56))continue;
      const size=.441+.791*rnd();
      boulder(b.solid,xyz(p,d,-.227,(rnd()-.5)*2.91),size,size*(.66+rnd()),rnd()*TAU,rnd,true,true);
    }
  }
}

// Small, partially buried cobbles grouped along the swash line. Only the
// larger boulders above need individual bevels, so this uses five triangles
// per stone and shares the existing static solid batch.
function cobbles(b,sec,rnd,winter){
  const {p,head,edge,end,level}=sec;
  const density=.6+.22*Math.sin(p.s*.071)+.15*Math.sin(.182*p.s);
  if(rnd()>density)return;
  const count=3+Math.floor(rnd()*8);
  const d0=mix(head,end,rnd()*.679+.187);
  for(let i=0;i<count;i++){
    const radius=.116+.316*rnd()**2;
    const d=clamp(d0+1.727*(rnd()-.5),head+.17,end-.448);
    if(d-radius<6.334||blocked(p.s,d,radius+.795))continue;
    const t=(rnd()-.5)*3.013;
    const h=level(d)-radius*.115;
    const [x,y,z]=xyz(p,d,h,t);
    const top=[x,y+radius*(.54+.411*rnd()),z];
    const color=winter&&h>.196?0xcad4d9:(h<.384||d>edge-.632?wet:dry)[Math.floor(rnd()*7)];
    const base=[],angle=rnd()*TAU;
    for(let j=0;j<5;j++){
      const q=angle+j*TAU/5,k=radius*(.764+.48*rnd());
      base.push([x+k*Math.sin(q),y-radius*(.46+.47*rnd()),z+k*.846*Math.cos(q)]);
    }
    for(let j=0;j<5;j++){
      const a=base[j],c=base[(j+1)%5];
      b.solid.tri(a,c,top,color,undefined,faceNormal(a,c,top));
    }
  }
}
function plants(b,sec,rnd,winter){
  const {p,s,head,ground}=sec;
  if(sec.retained||s>71138||s>67936&&s<68324&&head<9.5||head<8.199)return;
  // Narrow footpaths to the ferry terminal and the existing slipway remain
  // open. Near the memorial the interruption in the bank is intentional.
  if(s>67598&&s<67621||s>67740&&s<67770)return;
  const room=head-7.211;
  const d=7.174+rnd()*Math.max(.69,room-.615);
  if(s<67773&&((d>15.21&&d<25.5)||(s>67457&&s<67575&&d>29.3)))return;
  const field=.6+Math.sin(s*.097)*.147+.206*Math.sin(s*.041);
  if(!winter&&rnd()<field&&b.herb){
    for(let i=0;i<4;i++){
      const offset=clamp(d+rnd()*1.855-.927,7.166,head-.127);
      if(blocked(s,offset,1.034))continue;
      const h=(.19+.44*rnd())*(i===0?1.47:1.082);
      bush(b,xyz(p,offset,ground(offset)-.043,rnd()*2.209-1.024),h,
        Math.floor(rnd()*5),rnd,false);
    }
  }
  if(s<67603&&room>18.6&&d>27.49&&rnd()<.16&&b.tree){
    const height=4.913+rnd()*3.739;
    birch(b,xyz(p,d,ground(d)-.05),height,rnd()<.48?2:0,rnd,false,winter);
  }
}
function lowBrush(b,sec,rnd){
  const {p,s,head,ground}=sec;
  if(!b.herb||s>71557||s>71152&&s<71193||s>71204&&s<71225||s>71406&&s<71543)return;
  const yards=s>65527&&s<66076;
  if(yards||s<67000&&s>66686)return;
  const d0=Math.max(head-1.714-rnd()*1.521,s>71100?10.772:9.267);
  if(d0>head-.466||ground(d0)<.115||blocked(s,d0,2.117))return;
  if(rnd()>.46+Math.sin(.067*s)*.227)return;
  const count=2+Math.floor(rnd()*6);
  for(let k=0;k<count;k++){
    const d=d0+(rnd()-.5)*1.324;
    const height=.271+.86*rnd();
    bush(b,xyz(p,d,ground(d)-.127,(rnd()-.5)*3.477),height,Math.floor(rnd()*5),rnd,false);
  }
}

function foreshore(world,b,index,start,finish){
  const lo=Math.max(start,index*250),hi=Math.min((index+1)*250,finish);
  if(hi<=lo)return;
  const r=world.route,rnd=rng(73113+index*6167),scatter=rng(277+index*127),winter=world.winter;
  let a=section(r,lo);
  for(let s=lo;s<hi;){
    const stop=s===68254||s===69290||s%2===1?s+1:s+2;
    const c=section(r,Math.min(hi,stop)),mid=(s+c.s)*.5;
    const clear=!reserved.some(([u,v])=>s<v&&c.s>u);
    const base=mid<71577||Math.max(a.edge,c.edge)>17.13;
    if(clear&&base){
      const dry=shoreGaps.some(([u,v,d])=>s<v+.3&&c.s>u-.3&&d<Math.max(a.head,c.head)+1);
      if(!dry){
        const layer=b.gravel??b.concrete??b.solid;
        beachStrip(layer,a,c,winter);
        // Under the existing truss, a lower walkway overlaps the shingle.
        // Reuse only the three visible rows across that seam as top faces.
        // The high deck and the last submerged row stay separate.
        if(a.s===68418||a.s===68420){
          for(let j=4;j<=6;j++)b.solid.contact?.stepTop(layer,layer.idx.length-(8-j)*6)
        }
      }
      if(a.retained&&c.retained){
        retainingWall(b,a,c,winter,Math.floor(s/2));
        const raised=hasParapet(mid);
        if(!isRetained(s-1)||raised&&!hasParapet(s-.5)||streams.some(([t,w])=>s>t+w&&s<=t+w+2))endWall(b,a,-1,winter);
        if(!isRetained(c.s+1)||raised&&!hasParapet(c.s+.5)||streams.some(([t,w])=>c.s<t-w&&c.s>=t-w-2))endWall(b,c,1,winter);
      }
      fragments(b,a,rnd,winter);
      if(s>67000)plants(b,a,rnd,winter);
      cobbles(b,a,scatter,winter);
      if(!winter&&!a.retained&&(s<67000||s>71138))lowBrush(b,a,scatter);
    }
    a=c;s=c.s;
  }
}
export function nikolaForeshore(world,b,index){
  foreshore(world,b,index,65060,66723);
}
// Nine successive 2026 panorama positions show the dry, wooded
// lakeward slope just before the village entrance. The previous narrow
// beach clearance removed every tree here. Maintain an open view through
// the last widely spaced trunks; actual individual roots remain approximate.
function approachBirches(world,b,index){
  const r=world.route,lo=index*250,hi=lo+250;
  if(hi<=67998||lo>68250)return;
  const row=[68000,68008,68015,68024,68032,68039,68047,68054,
    68063,68071,68079,68086,68094,68101,68109,68116,68124,68132,
    68140,68148,68157,68165,68173,68181,68189,68197,68206,68218,68238,68247];
  const add=(s,d,h,kind)=>{
    if(s<lo||s>=hi||blocked(s,d,.65))return;
    const q=r.at(s,d),y=world.contactGround(q.x,q.z,r.past(q.x,q.z,s));
    if(q.bank-d<3.6||y<1.17)return;
    const random=rng(Math.round(s*100)^Math.imul(Math.round(d*100),31));
    birch(b,[q.x,y-.13,q.z],h,kind,random,!world.mobile&&desktopTier<2,world.winter)
  };
  for(let i=0;i<row.length;i++){
    const s=row[i],random=rng(27655+i*211),d=7.65+random()*2.15;
    add(s,d,9.3+random()*6.6,i===8||i===17||i===22?3:1);
    // Fewer second-row stems where the 2026 views open onto the lake.
    if(i%3===0&&s<68206)add(s+3.1,d+3.15,9.6+random()*4.1,i%2?1:3)
  }
}
export function shoreDetails(world,b,g,index){
  foreshore(world,b,index,67162,71623);
  approachBirches(world,b,index)
}

