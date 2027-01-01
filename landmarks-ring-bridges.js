// OSM links marked bridge=yes were intentionally excluded from the street
// triangulation. Fill only those gaps and areas beyond the street clip.
import {PI,TAU,sides,snow,sheet,metal} from './landmarks-masonry.js';
import {width} from './route.js';
import {tracks} from './landmarks-ring-paths.js';
import {lerp,heading,span,curb,salt,silver,black} from './landmarks-ring-tools.js';

const concrete=0x9a958d,white=0xe6e1d3,edge=sheet(0x69716e),strut=sheet(0x677780);
const red=0xb1382e,fixture=0xffe6bc;
export function pole(b,x,y,z,yaw=0,height=9.441,both=false){
  b.at(x,y,z,yaw,()=>{
    b.turn(0,-.244,0,salt,[[0,.163],[.62,.159],[.739,.103],[height+.195,.063]],6,true);
    for(const s of both?sides:[1]){
      b.rod([0,height-.571,0],[0,height+.071,s*.721],.043,salt,4);
      b.rod([0,height+.071,s*.721],[0,height+.346,s*2.347],.051,salt,4);
      b.box(0,height+.272,s*2.455,.341,.141,1.025,edge);
      b.box(0,height+.228,s*2.461,.296,.043,.773,fixture);
    }
  });
}
function handrail(b,at,d,len,detail,side){
  const n=Math.max(2,Math.ceil(len/(detail?2.36:6.62)));
  const steel=detail?edge:salt;
  for(let i=0;i<=n;i++){
    const [x,y,z]=at(i/n,d,.064);
    b.box(x,y-.089,z,.092,1.124,.092,steel);
    if(!detail)continue;
    for(let k=1;k<7&&i<n;k++){
      const p=at((i+k/7)/n,d,.182),q=at((i+k/7)/n,d,1.038);
      b.rod(p,q,.017,steel,3);
    }
  }
  for(const h of [.223,1.064])b.rod(at(0,d,h),at(1,d,h),.043,steel,5);
  if(!detail)return;
  for(let i=0;i<n;i++){
    const end=at((i+.5)/n,d,.664);
    b.rod(at(i/n,d,.233),end,.021,steel,3);
    b.rod(end,at((i+1)/n,d,.243),.021,steel,3);
  }
}
function crash(b,at,d,len,sign,detail){
  const n=Math.ceil(len/(detail?3.04:7.237));
  for(let i=0;i<=n;i++){
    const [x,y,z]=at(i/n,d,.078);
    b.box(x,y-.078,z,.091,.759,.093,edge);
    if(detail&&!(i%2)){
      const [x,y,z]=at(i/n,d-sign*.088,.713);
      b.box(x,y,z,.096,.136,.096,red);
    }
  }
  for(const h of detail?[.409,.584,.754]:[.568]){
    b.rod(at(0,d-sign*.052,h),at(1,d-sign*.052,h),detail?.091:.132,salt,4);
  }
}
function section(b,a,c,ya,yc,opt={}){
  const {w=9.958,lanes=3,cover=true,median=false,bridge=false,exposedPiers=false,detail=true,rail=true,
    walk=1.644,sidewalk=true,slope=false,posts=false,phase=0,piers=[.084,.916]}=opt;
  const len=span(a,c),half=w*.5,theta=heading(a,c);
  const at=(t,d,h=0)=>b.xyz(lerp(a,c,t,d),ya+(yc-ya)*t+h,true);
  // Only 26135651 uses the main carriageway mesh underneath this span.
  // District sends positions relative to its origin, contacts use world metres.
  const part=b.shared?.solid.contact;
  const global=([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z];
  const line=(i,j,d,width,h,color)=>{
    b.face(at(i,d+width/2,h),at(j,d+width/2,h),at(j,d-width/2,h),at(i,d-width/2,h),color);
  };
  if(cover){
    const asphalt=b.winter?0xebf0f3:0xc2c3c4;
    const q=[at(0,half),at(1,half),at(1,-half),at(0,-half)];
    b.slab(...q,asphalt,[0,phase/6.4,w/6.4,(phase+len)/6.4],'road');
    // Reuse the rendered deck's exact triangles, not the reservoir bed or
    // the centreline of the playable route. Own these with sector 31.
    part?.roadQuad({pos:q.flatMap(global),idx:[0,1,2,0,2,3]},true);
    for(let j=1;j<lanes;j++){
      const d=(j/lanes-.5)*w;
      if(j===lanes*.5&&median){
        for(const s of sides)line(0,1,s*.112,.104,.026,white);
      }else{
        const n=Math.max(1,Math.round(len/11));
        for(let i=0;i<n;i++)line((i+.283)/n,(i+.65)/n,d,.112,.024,white);
      }
    }
    for(const s of sides)line(0,1,(half-.195)*s,.11,.019,white);
  }
  for(const s of sides){
    const inside=s*half,outside=s*(half+walk);
    if(sidewalk){
      const u=at(0,inside,.167),v=at(1,inside,.167),w=at(1,outside,.167),t=at(0,outside,.167);
      const q=[t,w,v,u];if(s<0)q.reverse();
      b.slab(...q,b.winter?snow:0xb8b3a5,[0,0,len/5.62,walk/5.62],'sidewalk');
      if(part)part.walkQuad({pos:q.flatMap(global),idx:[0,1,2,0,2,3]},0,cover);
      const edge=[at(0,inside,-.179),at(1,inside,-.179),v,u];
      if(s>0)edge.reverse();
      b.face(...edge,curb);
    }
    if(rail){
      handrail(b,at,outside-s*.147,len,detail,s);
      crash(b,at,inside+s*.211,len,s,detail);
      if(part){
        const edgeAt=(d,r,top,id)=>part.edge(global(at(0,d,.167+r)),global(at(1,d,.167+r)),r,top-.167-2*r,id);
        edgeAt(outside-s*.147,.046,1.107,'bridge-handrail');
        edgeAt(inside+s*.159,.132,.759,'bridge-guard');
      }
    }
    if(bridge){
      const faces=[at(0,outside,-1.099),at(1,outside,-1.099),at(1,outside,.161),at(0,outside,.161)];
      if(s<0)faces.reverse();
      b.face(...faces,concrete);
      for(const h of [-.517,-.316])b.rod(at(0,outside,h),at(1,outside,h),.081,strut,4);
    }
    if(slope){
      // The long straight bank in the reservoir outline runs 54–61 m
      // south-east of the carriageway. Carry the slope into the water.
      const lower=s===-1?[-.82,73.74]:[-37.49,104];
      const pt=t=>b.xyz(lerp(a,c,t,s*lower[1]),lower[0],true);
      const q=[pt(0),pt(1),at(1,outside,.143),at(0,outside,.143)];
      if(s<0)q.reverse();
      b.slab(...q,b.winter?snow:s===1?0xb5c18f:0x9bba86,[0,0,len/8,lower[1]/8],'turf');
    }
    if(posts)pole(b,...at(.094,outside-s*.618,.123),theta+(s>0?PI:0),9.844);
  }
  if(bridge){
    const edge=half+walk;
    b.face(at(0,-edge,-1.09),at(1,-edge,-1.09),at(1,edge,-1.09),at(0,edge,-1.09),0x6e6864);
    for(const t of piers){
      const [x,y,z]=at(t,0);
      b.at(x,y,z,theta,()=>{
        // Only the two lagoon spans have accessible lower supports. Use
        // the actual box axes and limits so traffic above stays clear.
        const support=(dy,d,w,h,len)=>{
          b.box(0,dy,d,w,h,len,concrete);
          if(exposedPiers&&part)part.box(b.base.x+x+b.sin*d,b.base.y+y+dy,b.base.z+z+b.cos*d,
            -theta,w,len,h,'solar-pier',0);
        };
        support(-1.625,0,1.241,.627,2*edge);
        for(const s of sides)support(-9,s*edge*.613,.957,7.621,1.412);
      });
      if(cover)b.face(at(t-.003,edge,.008),at(t+.003,edge,.008),at(t+.003,-edge,.008),at(t-.003,-edge,.008),black);
    }
  }
}

function dual(b,id){
  const [a,c]=tracks[id],both=id===369254521||id===369254234;
  const ya=b.altitude(a),yc=b.altitude(c);
  const y0=both?Math.max(1.829,ya):ya,y1=both?Math.max(1.829,yc):yc;
  section(b,lerp(a,c,-.021),lerp(a,c,1.021),y0+.021,y1+.021,
    {bridge:true,exposedPiers:both,posts:true,phase:id%38});
}
function wing(b,a,c,start,end,phase,detail=false){
  const len=span(a,c),n=Math.max(1,Math.ceil(len/13.506));
  const level=t=>Math.max(b.altitude(lerp(a,c,t))+.044,start+(end-start)*t);
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n;
    const A=lerp(a,c,u),C=lerp(a,c,v),ya=level(u),yc=level(v);
    const rail=phase+len*u<46;
    section(b,A,C,ya,yc,{detail,rail,phase:phase+len*u});
    if(len/n>7&&Math.floor((phase+len*u)/37)!==Math.floor((phase+len*v)/37)){
      const point=lerp(A,C,.54,5.71),y=ya*.46+yc*.54+.063;
      pole(b,...b.xyz(point,y,true),heading(a,c)+PI,9.86);
      // The unguarded footway is reachable from both outer lanes.
      if(!rail)b.shared?.solid.contact?.circle(point[0],y-.244,point[1],.153,9.86+.195,'solar-lamp');
    }
    if(phase+len*u>98)continue;
    for(const s of sides){
      const q=[b.xyz(lerp(A,C,0,s*13.9),ya-5.8,true),b.xyz(lerp(A,C,1,s*13.9),yc-5.8,true),
        b.xyz(lerp(A,C,1,s*6.616),yc+.151,true),b.xyz(lerp(A,C,0,s*6.616),ya+.151,true)];
      if(s<0)q.reverse();
      b.slab(...q,b.winter?snow:0xb8c198,[0,0,2.1,1.532],'turf');
    }
  }
}
function tie(b,a,c,outbound){
  // The merged road mesh remains under this raised causeway. The ends meet
  // the existing surface and gradually lift it clear of the lagoon.
  const len=span(a,c),n=Math.ceil(len/9.992);
  const y0=b.altitude(a),y1=Math.max(1.829,b.altitude(c));
  const level=t=>Math.max(b.altitude(lerp(a,c,t))+.024,y0*(1-t)+y1*t+.018);
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n;
    const A=lerp(a,c,u),C=lerp(a,c,v);
    section(b,A,C,level(u),level(v),{posts:!(i%4),phase:u*len,rail:false,detail:false});
    for(const s of sides){
      const q=[b.xyz(lerp(a,c,u,s*9.237),-3.682,true),b.xyz(lerp(a,c,v,s*9.237),-3.682,true),
        b.xyz(lerp(a,c,v,s*6.617),level(v)+.149,true),b.xyz(lerp(a,c,u,s*6.617),level(u)+.149,true)];
      if(s<0)q.reverse();
      b.slab(...q,b.winter?snow:0xb4bd90,[0,0,2.1,1.532],'turf');
    }
  }
  const at=(t,d,h)=>b.xyz(lerp(a,c,t,d),level(t)+h,true);
  for(const d of sides){
    const n=8;
    for(let i=0;i<n;i++){
      const point=(k,f,h)=>at((i+k)/n,f,h);
      handrail(b,point,d*6.433,len/n,false,d);
      crash(b,point,d*5.199,len/n,d,false);
      const part=b.shared?.solid.contact,g=([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z];
      const edgeAt=(f,r,top,source)=>part?.edge(g(point(0,f,.167+r)),g(point(1,f,.167+r)),r,top-.167-2*r,source);
      edgeAt(d*6.433,.046,1.107,'bridge-handrail');
      edgeAt(d*5.147,.132,.759,'bridge-guard');
    }
  }
}
// OSM 80362795 at the roundabout. X, asphalt Z, footway Z and
// underside grade from the two clipped rims relative to (-14078,-11395).
// Overlap both edges by 4 mm below the paving, keeping the kerb step.
function solarApron(b){
  const part=b.shared?.solid.contact;
  const fill=q=>{
    b.slab(...q.map(([x,y,z])=>b.xyz([x,z],y,true)),b.winter?snow:0xb8b3a5,
      [0,0,.26,.016],'sidewalk');
    part?.walkQuad({pos:q.flat(),idx:[0,1,2,0,2,3]},0);
  };
  const rows=[[-1.875,.342,.342,6.011],[-1.847,.328,.405,6.011],
    [-.918,-.129,-.071,6.014],[-.872,-.148,-.095,6.024],
    [.104,-.520,-.470,6.031],[.128,-.514,-.470,6.031],[.500,-.429,-.383,6.032]];
  const point=([x,z,w,y],outer)=>[-14078+x,y,-11395+(outer?w+.004:z-.004)];
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],c=rows[i];
    fill([point(a,true),point(c,true),point(c,false),point(a,false)]);
  }
  // Two quantised walk triangles diverge by 1.1 mm at the inside corner.
  const tip=[-14080.671875,6.127,-11389.495117];
  fill([tip,[-14077.868,6.136,-11395.51953],[-14077.901,6.136,-11395.46973],tip]);
  // The next 1.82 m already have a solid kerb. Reuse its exact top only.
  part?.walkQuad({pos:[-14077.47461,6.14559,-11395.54199,-14077.51855,6.14559,-11395.34766,
    -14075.74414,6.14890,-11394.94727,-14075.70020,6.14890,-11395.14258],idx:[0,1,2,0,2,3]},0);
}
function firstApproach(b,id){
  if(id===80362795)solarApron(b);
  const p=tracks[id],out=id===80362795;
  const A=out?p.at(-2):p[1],C=out?p.at(-1):p[0],a=lerp(A,C,-.897);
  const f=(t,d,h=.024)=>{
    const point=lerp(a,C,t,d);
    return b.xyz(point,h);
  };
  for(const s of sides){
    const u=s*3.054,v=s*4.984;
    const q=[f(0,u),f(1,v),f(1,0),f(0,0)];
    if(s<0)q.reverse();
    b.slab(...q,b.winter?snow:0xc0c0c0,[0,0,span(a,C)/6.4,.74],'road');
    b.shared?.solid.contact?.roadQuad({pos:q.flatMap(([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z]),idx:[0,1,2,0,2,3]});
  }
  // Existing slip roads follow OSM 80362795 / 369254008. Delineate the
  // merge without narrowing it at the actual roundabout entrance.
  for(let i=0;i<p.length-1;i++){
    const a=p[i],c=p[i+1],len=span(a,c);
    const v=(t,d)=>b.xyz(lerp(a,c,t,d),.039);
    if(i%2===0&&i!==0&&i!==p.length-2)
      b.face(v(.069,.054),v(.83,.054),v(.83,-.054),v(.069,-.054),white);
    if(i===5||i===13)pole(b,...v(.3,4.647),heading(a,c)+PI,9.259);
  }
}
// Close only the little outside wedges at adjacent original strip ends.
// Both strips and the patch are at the same authored grade at this joint;
// the inside edges already overlap so no surface is added there.
function wingJoin(b,a,p,c,y,phase){
  const u=[p[0]-a[0],p[1]-a[1]],v=[c[0]-p[0],c[1]-p[1]];
  const sign=-Math.sign(u[0]*v[1]-u[1]*v[0]);
  if(!sign||span(a,p)<.01||span(p,c)<.01)return;
  const half=9.958*.5,walk=1.644,at=(q,h=0)=>b.xyz(q,y+h,true);
  const x=d=>at(lerp(a,p,1,sign*d)),z=d=>at(lerp(p,c,0,sign*d));
  const edge=[x(half),z(half)],centre=at(p,0);
  const q=sign<0?[centre,edge[1],edge[0],edge[0]]:[centre,edge[0],edge[1],edge[1]];
  const part=b.shared?.solid.contact,global=([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z];
  b.slab(...q,b.winter?0xebf0f3:0xc2c3c4,[0,phase/6.4,1.56,phase/6.4+.16],'road');
  part?.roadQuad({pos:q.flatMap(global),idx:[0,1,2,0,2,3]},true);
  const f=(t,d)=>at(t===0?lerp(a,p,1,sign*d):lerp(p,c,0,sign*d),.167);
  const foot=[f(0,half),f(0,half+walk),f(1,half+walk),f(1,half)];
  if(sign<0)foot.reverse();
  b.slab(...foot,b.winter?snow:0xb8b3a5,[0,0,.4,.29],'sidewalk');
  part?.walkQuad({pos:foot.flatMap(global),idx:[0,1,2,0,2,3]},0,true);
}
const solarRoads=[369254010,369254007,369254009,369254233,369254521,369254234,
  80362795,369254008,1255522200,657931117,657931118,375791067,369254530,657931120,657931119];
export function solnechnyNear(x,z,radius=85){
  if(x<-14170||x>-13280||z<-11535||z>-10925)return false;
  for(const id of solarRoads){
    const p=tracks[id];for(let j=1;j<p.length;j++){
      const a=p[j-1],c=p[j],dx=c[0]-a[0],dz=c[1]-a[1];
      if(x<Math.min(a[0],c[0])-radius||x>Math.max(a[0],c[0])+radius||z<Math.min(a[1],c[1])-radius||z>Math.max(a[1],c[1])+radius)continue;
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
      if((x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2<radius*radius)return true
    }
  }
  return false
}
export function solnechny(b){
  for(const id of [369254010,369254007,369254521,369254234])dual(b,id);
  tie(b,...tracks[369254009],true);
  tie(b,...[...tracks[369254233]].reverse(),false);
  for(const id of [80362795,369254008])firstApproach(b,id);
  // Continue both lanes of Zhukova beyond the clipped city street tiles.
  for(const phase of [0,1]){
    const ids=phase?[1255522200,657931117,657931118,375791067]:[369254530,657931120,657931119];
    let length=0,last=null;
    for(const id of ids){
      const path=phase?[...tracks[id]].reverse():tracks[id];
      for(let j=1;j<path.length;j++){
        const a=path[j-1],c=path[j];
        const level=p=>Math.max(1.84,b.altitude(p)+.044);
        if(last&&span(last[1],a)<.02)wingJoin(b,last[0],a,c,level(a),length);
        wing(b,a,c,level(a),level(c),length);last=[a,c];
        length+=span(a,c);
      }
    }
  }
}
// OSM 141922396, projected onto the route. The two shells share this
// alignment. Bore, spacing and trestle details are visual estimates.
function causewayPipes(b){
  const anchors=[[7919.96,16.29],[8042.18,18.58],[8042.05,25.12],
    [8047.35,25.21],[8047.49,17.88],[8155.55,19.31]].map(([s,d])=>b.r.at(s,d));
  const contact=b.shared?.solid.contact,nodes=[],radius=.32;
  for(let i=1;i<anchors.length;i++){
    const a=anchors[i-1],c=anchors[i],n=Math.ceil(Math.hypot(c.x-a.x,c.z-a.z)/12);
    for(let j=0;j<n;j++){
      const x=a.x+(c.x-a.x)*j/n,z=a.z+(c.z-a.z)*j/n;
      nodes.push({x,z,y:b.r.past(x,z).y+.86})
    }
  }
  const last=anchors.at(-1);
  nodes.push({x:last.x,z:last.z,y:last.y+.86});
  const normal=(a,c)=>{
    const l=Math.hypot(c.x-a.x,c.z-a.z);
    return [(a.z-c.z)/l,(c.x-a.x)/l]
  };
  const local=([x,y,z])=>b.xyz([x,z],y,true);
  let prev;
  for(let i=0;i<nodes.length;i++){
    const p=nodes[i],a=nodes[i-1],c=nodes[i+1];
    // Miter the two runs separately around the expansion loop.
    const u=a?normal(a,p):normal(p,c),v=c?normal(p,c):u,k=1+u[0]*v[0]+u[1]*v[1];
    const nx=(u[0]+v[0])/k,nz=(u[1]+v[1])/k;
    const at=(d,h=0)=>[p.x+nx*d,p.y+h,p.z+nz*d];
    const yaw=Math.atan2(nx,nz),w=Math.hypot(nx,nz);
    b.site([p.x,p.z],yaw,()=>{
      const span=1.02*w+.98;
      b.box(0,-.57,0,.38,.25,span,strut);
      contact?.box(p.x,p.y-.57,p.z,-yaw,.38,span,.25,'pipe-support',0);
      for(const side of sides){
        const d=side*.51,[x,,z]=at(d);
        b.turn(0,-2.3-p.y,d*w,concrete,[[0,.184],[p.y+1.73,.184]],6,true);
        contact?.circle(x,-2.3,z,.184,p.y+1.73,'pipe-pier')
      }
    },p.y,true);
    for(const side of sides){
      const offset=side*.51,center=at(offset),ring=[];
      for(let j=0;j<8;j++){
        const angle=j*TAU/8;
        ring.push(local(at(offset+radius*Math.cos(angle),radius*Math.sin(angle))))
      }
      if(prev){
        const q=prev[side],tone=sheet(side<0?0xa74d36:0x903d2b);
        for(let j=0;j<8;j++){
          const t=(j+1)%8;
          b.face(q.ring[j],ring[j],ring[t],q.ring[t],b.winter&&(j===1||j===2)?snow:tone)
        }
        contact?.edge(q.center,center,radius,0,'causeway-pipe')
      }
      if(!a||!c)for(let j=0;j<8;j++){
        const t=(j+1)%8;
        b.face(local(center),ring[a?t:j],ring[a?j:t],null,edge)
      }
      p[side]={center,ring}
    }
    prev=p
  }
  causewayGallery(b,nodes)
}
// Short inspection gallery over the channel, carried by the pipe piers.
// Dimensions, rail bays and basket spacing are illustrative.
function causewayGallery(b,piers){
  const part=b.shared?.solid.contact;
  const local=([x,y,z])=>b.xyz([x,z],y,true);
  const at=(s,d,h)=>{
    const p=b.r.at(s,d);
    return [p.x,p.y+h,p.z]
  };
  const beam=(a,c,r,tone)=>b.rod(local(a),local(c),r,tone,4);
  const slab=(q,h,tone)=>{
    const upper=q.map(local),lower=upper.map(([x,y,z])=>[x,y-h,z]);
    b.face(...upper,tone);
    b.face(...lower.slice().reverse(),edge);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      b.face(upper[i],lower[i],lower[j],upper[j],strut)
    }
    part?.walkQuad({pos:q.flat(),idx:[0,1,2,0,2,3]},0,true)
  };
  let prev;
  for(const node of piers){
    const [x,y,z]=node[-1].center,{s,d}=b.r.past(x,z);
    if(s<8030||s>8073||d>19)continue;
    const a=at(s,15.35,.04),c=[x,y-.82,z];
    beam(a,c,.133,strut);
    part?.edge(a,c,.133,0,'inspection-arm');
    if(prev){
      const n=Math.ceil((s-prev)/2.6);
      slab([at(prev,16.55,.29),at(s,16.55,.29),at(s,15.35,.29),at(prev,15.35,.29)],.17,b.winter?snow:salt);
      for(const d of [15.4,16.5]){
        for(let i=1;i<=n;i++){
          const t=prev+(s-prev)*i/n;
          beam(at(t,d,.26),at(t,d,1.31),.033,edge)
        }
        for(const h of [.71,1.31])beam(at(prev,d,h),at(s,d,h),.034,salt);
        part?.edge(at(prev,d,.315),at(s,d,.315),.034,.96,'inspection-rail')
      }
    }else for(const d of [15.4,16.5])beam(at(s,d,.26),at(s,d,1.31),.033,edge);
    prev=s
  }
  // Small run of stone baskets on the existing near bank. No change
  // to the reservoir outline, road embankment height or public path.
  for(let i=0;i<5;i++){
    const p=b.r.at(8021+2*i,12.76),top=p.y-1.42;
    const point=(x,y,z)=>[p.x+p.fx*x+p.rx*z,top+y,p.z+p.fz*x+p.rz*z];
    const q=[point(-1,0,.49),point(1,0,.49),point(1,0,-.49),point(-1,0,-.49)];
    slab(q,1.6,b.winter?snow:0x958977);
    part?.box(p.x,top-1.6,p.z,p.h,.98,2,1.6,'bank-basket',0);
    for(const side of sides){
      const face=(x,y)=>point(x,y,side*.495);
      for(let j=0;j<3;j++)for(let k=0;k<6;k++){
        const u=(k-3)/3,v=-.32*j;
        const quad=[face(u,v),face(u,v-.32),face(u+1/3,v-.32),face(u+1/3,v)];
        if(side<0)quad.reverse();
        b.face(...quad.map(local),[0x887f73,0x9f9684,0x776e62,0x92867a][(j*5+k*3+i)%4])
      }
      const wire=(x,y,w,h)=>{
        const pt=(u,v)=>point(u,v,side*.505);
        const q=[pt(x,y),pt(x,y-h),pt(x+w,y-h),pt(x+w,y)];
        if(side<0)q.reverse();
        b.face(...q.map(local),edge)
      };
      for(let k=0;k<6;k++)wire((k-3)/3,0,.018,.96);
      for(let j=0;j<=3;j++)wire(-1,-.32*j,2,.018)
    }
  }
}
export function baikalBridge(b){
  causewayPipes(b);
  const [a,c]=[...tracks[26135651]].reverse(),sa=b.r.past(...a).s,sc=b.r.past(...c).s;
  for(let i=0;i<6;i++){
    const u=sa+(sc-sa)*i/6,v=sa+(sc-sa)*(i+1)/6;
    const A=b.r.at(u),C=b.r.at(v);
    section(b,[A.x,A.z],[C.x,C.z],A.y,C.y,{w:width(u).r-width(u).l,
      cover:false,bridge:true,detail:false,walk:2.331,piers:i===1||i===4?[.53]:[]});
  }
  for(const s of sides){
    for(let i=0;i<2;i++){
      const t=(i===0?sa:sc),p=b.r.at(t,s*9.117);
      const part=b.shared?.solid.contact;
      part?.box(p.x,p.y-3.499,p.z,p.h,.506,.704,4.812,'bridge-end');
      part?.box(p.x,p.y+1.303,p.z,p.h,.572,.804,.148,'bridge-cap');
      b.site([p.x,p.z],-p.h,()=>{
        b.box(0,-3.499,0,.506,4.812,.704,concrete);
        b.box(0,1.303,0,.572,.148,.804,b.winter?snow:0xb5b3ad);
      },p.y,true);
    }
  }
}
export {section};
