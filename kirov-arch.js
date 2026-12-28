// Lenina 14B. The simplified sector polygon spans OSM service 784118394.
// Preserve its roof, split the two ground-floor piers around the passage.
import {axis,at} from './mesh.js';
import {band} from './city-parts.js';
import {windowBay,pane} from './city-windows.js';

export function yardPassage(b,world,id,poly,y,H){
 const [a,c,d,e]=poly,S=b.solid;
 const frame=(u,v)=>axis(u[0],y,u[1],Math.atan2(v[1]-u[1],v[0]-u[0]));
 const p=frame(e,a),rear=frame(d,c);
 const span=Math.hypot(a[0]-e[0],a[1]-e[1]),depth=Math.hypot(d[0]-e[0],d[1]-e[1]);
 const left=2.74,right=7.94,rise=4.4,trim=0xd6d2c9;
 const point=(p,t)=>[p.x+p.rx*t,p.z+p.rz*t];
 for(const [u,v] of [[0,left],[right,span]]){
  S.contact?.house(id,[point(p,u),point(p,v),point(rear,v),point(rear,u)],y-6,H+6);
 }
 const top=poly.map(([x,z])=>[x,y+H,z]);
 S.quad(top[0],top[3],top[2],top[1],world.winter?0xe9eff5:0x626569);
 for(const [f,l,gates] of [[frame(a,e),span,true],[rear,span,true],[frame(e,d),depth,false],[frame(c,a),depth,false]]){
  const front=f!==rear,lo=front?l-right:left,hi=front?l-left:right;
  const panels=gates?[[0,lo],[hi,l]]:[[0,l]];
  for(const [i,j] of panels){
   band(b.concrete,f,(i+j)/2,-6,0,j-i,6.6,0x89857e);
   band(b.lime,f,(i+j)/2,.6,0,j-i,rise-.6,0xaaa79f,[0,0,(j-i)/4,1]);
  }
  band(b.lime,f,l/2,rise,0,l,H-rise,0xbab9b5,[0,0,l/4,3]);
  for(const h of [rise,H-.52,H-.25])S.box(f,l/2,h,-.127,l+.15,.18,.38,trim);
  const n=gates?19:4;
  for(let j=0;j<n;j++){
   const x=(j+.5)*l/n;
   for(let floor=0;floor<4;floor++){
    if(gates&&!floor&&x>lo-.87&&x<hi+.87)continue;
    const variant=(j*3+floor)%8;
    if(front&&gates&&!world.mobile)
     windowBay(b,f,x,1.05+floor*3.94,-.035,1.61,2.52,'flat',variant,trim,true,.87);
    else pane(b,f,x,1.05+floor*3.94,-.035,1.61,2.52,'flat',variant,.87);
   }
  }
 }
 const middle=(left+right)/2;
 S.box(p,middle,rise-.05,-depth/2,right-left,.18,depth,0x706a62);
 for(const sign of [-1,1]){
  const t=sign<0?left:right;
  const f=frame(point(sign<0?rear:p,t),point(sign<0?p:rear,t));
  band(S,f,depth/2,-1,0,depth,rise+1,0x494850);
  // Original angular skyline. No reproduction of the photographed artwork.
  for(let j=0;j<12;j++){
   const x=(j+.5)*depth/12,h=1.28+((j*7)%5)*.37;
   const tone=[0xc76944,0xd59d60,0x54867e,0x6a8fa1,0xb64e3d][j%5];
   band(S,f,x,.16,-.023,1.15,h,tone);
   S.tri(at(f,x-.57,h+.16,-.023),at(f,x+.57,h+.16,-.023),at(f,x,h+.95,-.023),0xf0cd91,undefined,[-f.fx,0,-f.fz]);
   for(const dx of [-.24,.24])band(S,f,x+dx,h-.52,-.035,.25,.49,0x334659);
  }
  S.box(p,t+sign*.145,-.31,.14,.28,rise+.38,.38,trim);
 }
}
