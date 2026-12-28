// Street furniture shared by Kirov Square and the short boulevard on Lenina.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const black=sheet(0x333632),edge=sheet(0x43403d),slat=0x875338,back=0x71412c;
const globe=0xe6e1d3,crown=sheet(0x545851),stone=0xc6bcac;
const petals=[0xd83b43,0xe39caa,0xf7de70,0xefefe3,0xb7355e];

// Record the same builder transform used by the visible batch. Quay.complete
// owns one set even when lower LODs share its vertex buffers. The sector
// consumes the records once at commit, and unloads them with its geometry.
function siteAt(b,x,y,z){
 return [b.base.x+b.x+b.cos*x+b.sin*z,b.base.y+b.y+y,b.base.z+b.z+b.cos*z-b.sin*x]
}
export function solidAt(b,id,w,h,d,x=0,y=0,z=0){
 if(!b.base)return;
 (b.fixtures??=[]).push(['box',...siteAt(b,x,y,z),-Math.atan2(b.sin,b.cos),w,d,h,id])
}
export function padAt(b,w,d,x,y,z){
 if(!b.base)return;
 const pos=[];
 for(const [a,c] of [[-1,-1],[1,-1],[1,1],[-1,1]])
  pos.push(...siteAt(b,x+a*w*.5,y,z+c*d*.5));
 (b.fixtures??=[]).push(['walk',pos])
}
export function postAt(b,id,r,h,x=0,y=0,z=0){
 if(!b.base)return;
 (b.fixtures??=[]).push(['circle',...siteAt(b,x,y,z),r,h,id])
}
export function bulbAt(b,h){
 if(!b.base)return;
 (b.fixtures??=[]).push(['light',...siteAt(b,0,h,0),true,h])
}

export function seat(b){
  solidAt(b,'park-seat',1.951,.934,.548,0,.026,-.018);
  for(const s of sides){
    const x=s*.834;
    b.box(x,.349,0,.075,.097,.603,black);
    b.box(x,.043,-.196,.069,.891,.065,black);
    b.box(x,.044,.197,.064,.589,.058,black);
    b.box(x,.621,0,.081,.052,.477,black);
  }
  for(let i=0;i<4;i++)b.box(0,.438,i*.114-.178,1.951,.044,.107,i%2?slat:back);
  for(let i=0;i<3;i++)b.box(0,.581+.136*i,-.202,1.926,.116,.058,i%2?slat:back);
  if(b.winter)b.box(0,.478,-.004,1.92,.048,.449,snow);
}
export function bin(b){
  postAt(b,'park-bin',.238,.759);
  b.turn(0,.03,0,edge,[[0,.227],[.073,.203],[.188,.146],[.713,.241],[.749,.246],[.759,.103]],7);
  b.turn(0,.704,0,b.winter?snow:0x21211e,[[0,.199],[.023,0]],7);
}
export function lantern(b,arms=1,height=3.951){
  postAt(b,'park-lamp',.151,height+.395);
  bulbAt(b,height+.14);
  b.turn(0,-.534,0,black,[[0,.182],[.714,.189],[.762,.141],[1.179,.14],[1.269,.081],
    [height+.348,.064],[height+.398,.12]],7);
  const ball=(x,y,r)=>{
    b.turn(x,y,0,black,[[0,.094],[.112,.129]],6);
    b.turn(x,y+.075,0,globe,[[0,.075],[r*.5,r*.848],[r,r],[r*1.624,r*.736],[r*1.993,.014]],8,true);
    b.turn(x,y+.075+1.91*r,0,crown,[[0,.128],[.036,.084],[.087,.018]],6);
  };
  if(arms>1)for(const s of sides){
    b.rod([0,height-.619,0],[s*.425,height-.346,0],.039,black,5);
    b.rod([s*.425,height-.346,0],[s*.425,height-.281,0],.041,black,5);
    ball(s*.425,height-.299,.209);
  }
  if(arms!==2)ball(0,height-.154,.232);
}

// Decorative low fence, in sections following the original sidewalk grade.
export function edging(b,a,c,h=.762,m=black){
  const [x,y,z]=a,[u,v,w]=c;
  const len=Math.hypot(u-x,w-z),n=Math.max(1,Math.ceil(len/2.39));
  for(let j=0;j<n;j++){
    const t=(j+.5)/n,l=len/n;
    b.at(x+(u-x)*t,y+(v-y)*t,z+(w-z)*t,Math.atan2(z-w,u-x),()=>{
      const dy=(v-y)/n;
      solidAt(b,'park-rail',l,h+.105,.059,0,-.02);
      b.box(-l/2,-.417-dy/2,0,.056,h+.507,.058,m);
      for(const q of [.167,h])b.rod([-l/2,q-dy/2,0],[l/2,q+dy/2,0],.024,m,4);
      for(let k=0;k<8;k++){
        const f=(k+.5)/8-.5;
        b.rod([f*l,.168+f*dy,0],[f*l,h+f*dy,0],.0145,m,3);
      }
    });
  }
}
export function blossoms(b,w,d,rows=3,h=.129){
  if(b.winter)return;
  const n=Math.ceil(w/.461);
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const x=(i+.5+b.random()*.254)*w/n-w/2,z=(j+.5+b.random()*.549)*d/rows-d/2;
    const a=petals[(j+(i%13===4?1:0))%petals.length],s=.151+b.random()*.102,y=h+.046+b.random()*.113;
    for(const dir of sides){
      const bl=[x-s*.884,h,z],br=[x+s*.884,h,z],top=[x,y+.067,z+dir*s*.885];
      b.face(dir<0?bl:br,dir<0?br:bl,top,null,0x538035);
      const points=[[x-s,y,z-dir*s*.17],[x+s,y,z-dir*s*.17],[x+s*.657,y+.076,z+dir*s*.509],[x-s*.789,y+.096,z+dir*s*.509]];
      if(dir>0)points.reverse();
      b.face(...points,a,.75+b.random()*.25);
    }
  }
}

export function allee(b){
  for(let k=0;k<21;k++){
    const s=2054.84+7.343*k,t=s+7.343;
    const d=u=>18.914+(u-2055)*.021;
    const p=(u,v)=>b.point(u,d(u)+v,-.021);
    const q=[p(s,4.291),p(t,4.291),p(t,-4.331),p(s,-4.331)];
    // Continue the south steps onto the visible tiled alley.
    (b.fixtures??=[]).push(['walk',q.flatMap(([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z])]);
    if(b.mats?.sidewalk)b.paving.quad(...q,b.winter?snow:0xb29b85,[s/6,0,t/6,1.51]);
    else b.face(...q,b.winter?snow:stone);
  }
  // Oriented centres and lengths of OSM beds 288319290–295.
  for(const [j,[s,d,w]] of [[2093.6,19.74,17.245],[2115.3,20.216,13.43],
    [2135.4,21.21,13.539],[2156.7,21.69,13.186],[2176.6,22.189,13.177],[2196.6,22.254,12.941]].entries()){
    b.place(s,d,-.025,()=>{
      b.box(0,-.346,0,w,.445,3.126,b.winter?snow:0x5c692d);
      for(const a of sides){
        b.box(0,-.208,1.557*a,w,.36,.102,b.winter?snow:stone);
        b.box(a*w/2,-.208,0,.106,.36,3.062,b.winter?snow:stone);
        b.at(a*w*.372,.012,-1.944,PI,()=>seat(b));
      }
      b.at(0,.077,0,0,()=>blossoms(b,w-.465,2.184,2,.079));
      b.at(w/2+.451,-.039,-1.927,0,()=>bin(b));
    });
    b.place(s-8.498,d-2.218,0,()=>lantern(b,3,3.919));
  }
  for(const j of [2054,2092,2131,2170,2209]){
    const a=b.point(j+1.974,9.838,-.024),c=b.point(j+32.147,9.735,-.026);
    edging(b,a,c,.632);
  }
  b.place(2021.14,21.036,-.02,()=>{
    b.box(0,-.231,0,12.494,.312,3.612,b.winter?snow:0x556932);
    blossoms(b,12.296,3.528,4,.119);
  });
  for(const s of sides)b.place(2033.486,20.36+s*6.324,0,()=>lantern(b,3,4.173));
}
