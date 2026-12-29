// Partizanskaya 1. OSM 326525344 and 302910882-4 bound the usable shelf.
// The verge follows the existing cliff. Its fence, wear and individual
// stall spacing are illustrative, not surveyed cadastral dimensions.
import {axis,at,roadSign,boardTexture} from './mesh.js';
import {centre,halfWidth,portLevel} from './port-road.js';

export function overlook(world,b){
 const snow=world.winter,G=b.gravel,M=b.metal,S=b.solid;
 const y=world.contactGround(23070,34325,world.route.past(23070,34325))+.087;
 const pos=(x,z,h=0)=>[23000+x,y+h,34300+z];
 const gravel=snow?0xdde2e4:0xb5a48a;
 // Two adjoining fans avoid both the hotel foundation and the stairs.
 // Per-vertex world UVs keep the grain continuous around all the corners.
 const west=[[65.4,21.6],[45.7,24.64],[43.7,32.4],[51.3,43.5],[65,44.4],[71.95,43.63],[76.46,38.74]];
 const east=[west[0],west.at(-1),[80.9,32.6],[84.16,24.06],[87.45,15.28],[87.46,5.4],[68,2.2]];
 const fan=(p,x,z)=>{
  const add=(a,h,t)=>G.vertex(pos(...a,h),[0,1,0],gravel,a[0]/4.56,a[1]/4.56,t);
  const base=G.pos.length/3;
  add([x,z],.024,1.027);
  for(let i=0;i<p.length;i++){
   const a=p[i],c=p[(i+1)%p.length];
   const join=(a===west[0]&&c===west.at(-1))||(c===west[0]&&a===west.at(-1));
   const n=join?1:Math.ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/2.75);
   for(let j=0;j<n;j++){
    const u=a[0]+(c[0]-a[0])*j/n,v=a[1]+(c[1]-a[1])*j/n;
    add([u,v],0,.91+.06*Math.sin(u*2.6+v));
   }
  }
  const end=G.pos.length/3;
  for(let i=base+1;i<end;i++)G.idx.push(base,i,i+1<end?i+1:base+1);
 };
 fan(west,60,32.4);fan(east,74.9,19.2);
 // A low timber rail, steel shoes and reflectors. Leave a gate over
 // the path from the hotel, and the head of the concrete stairs open.
 const rail=(a,c)=>{
  const l=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.ceil(l/2.4),width=l/n;
  const q=axis(...pos(...a),Math.atan2(c[1]-a[1],c[0]-a[0]));
  const end=at(q,l);
  M.contact?.edge(at(q),end,.087,.812,'overlook-rail');
  for(let i=0;i<=n;i++){
   const d=width*i;
   M.box(q,d,-.66,0,.111,1.51,.115,0x434c4e);
   S.box(q,d,.832,0,.142,.037,.155,snow?0xe7eced:0x6b6965);
   M.box(q,d,.39,.067,.068,.072,.018,0xfac581);
   if(i===n)break;
   const u=d+width/2;
   S.box(q,u,.632,0,width-.082,.162,.126,i%2?0x836040:0x8f704e);
   S.box(q,u,.796,0,width-.082,.022,.131,snow?0xe3e7e9:0xab825b);
   S.box(q,u,.281,0,width-.082,.094,.09,0x75593e);
   for(const k of [-1,1])M.box(q,u+k*(width/2-.105),.692,.066,.033,.033,.011,0xbebcb5)
  }
 };
 for(const [a,c] of [
  [[51.3,43.5],[65,44.4]],[[65,44.4],[71.95,43.63]],[[71.95,43.63],[73.34,42.12]],
  [[76.46,38.74],[79.74,33.91]],[[81.81,30.56],[84.16,24.06]],
  [[91.49,15.53],[96.69,15.08]]
 ])rail(a,c);
 // Weathered concrete stops on the two outer rows. Keep 59933172 and
 // the diagonal walk from the arrival marker to the stair landing clear.
 for(const [x,z,angle,count] of [[54.6,42.19,.064,6],[70.2,5.04,.245,5]]){
  for(let k=0;k<count;k++){
   const p=axis(...pos(x+2.83*k*Math.cos(angle),z+2.83*k*Math.sin(angle)),angle+(z<20?Math.PI:0));
   const tone=snow?0xd9e0e3:k%2?0x888078:0x9a9181;
   S.box(p,0,-.102,0,1.63,.256,.212,tone);
   S.contact?.box(...at(p,0,-.033),p.h,1.63,.212,.192,'overlook-stop');
   for(const u of [-.57,.57])S.box(p,u,.081,0,.196,.079,.221,snow?0xececec:0xd3bc7c);
   for(const u of [-.79,.79]){
    // Uneven wheel marks fade into the centre of the gravel apron.
    for(let i=0;i<3;i++){
     const m=.28+i*1.14,t=m+1.14,d=.109+.026*Math.sin(k+i);
     S.quad(at(p,u-d,.031,m),at(p,u+d,.031,m),at(p,u+d*.85,.031,t),at(p,u-d*.85,.031,t),snow?0xc3cbd1:0x9f8d75,undefined,[0,1,0])
    }
   }
  }
 }
}

// Streets in lake.json, from the old parking area to the wheel. Tie
// the masked street-file approaches back to the actual asphalt edge.
export function portApproaches(world,b,g){
 const r=world.route,M=b.metal,S=b.solid,snow=world.winter;
 const material=snow?0xdce4ea:0xadb0b3;
 for(const [s,x,z,half,label] of [
  [71744.09,22421.33,33886.86,2.91,'ул. Гудина'],
  [71827.29,22451.67,33964,2.18,''],
  [71857.43,22511.57,33947.24,2.76,'пер. Шторкмана']
 ]){
  const o=r.at(s,centre(s)),t=axis(o.x,0,o.z,Math.atan2(x-o.x,o.z-z));
  const a=halfWidth(s)-.16,n=13,step=(16.95+centre(s)-a)/n;
  const pair=i=>{
   const m=a+i*step,k=i/n;
   return [-1,1].map(u=>{
    const [x,,z]=at(t,u*(half+1.15*(1-k)**5),0,m);
    const p=r.past(x,z,s),level=world.contactGround(x,z,p)+.122;
    return [x,portLevel(s,o.y)+.015+(level-portLevel(s,o.y)-.015)*k,z]
   })
  };
  let row=pair(0);
  for(let i=1;i<=n;i++){
   const q=pair(i);
   b.road.quad(row[0],row[1],q[1],q[0],material,[0,(i-1)*step/5.5,1,i*step/5.5],[0,1,0]);row=q
  }
  if(!label)continue;
  const site=s<71800?71750.28:71863.7,p=r.at(site,centre(site)-5.49);
  p.y=portLevel(site,p.y);
  // Schematic street nameplate, facing approaching traffic.
  M.rod(at(p,0,-.21),at(p,0,2.67),.053,0x666f74,7);
  M.box(p,0,2.17,0,2.142,.473,.066,0x8c9599);
  roadSign(g,p,0,2.405,-.044,2.116,.457,boardTexture(512,112,(c,w,h)=>{
   c.fillStyle='#214b69';c.fillRect(0,0,w,h);c.strokeStyle='#e6ebe9';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
   c.fillStyle='#ffffff';c.textAlign='center';c.font='bold 55px Arial';c.fillText('←  '+label,w/2,75,470)
  }))
 }
 // OSM 14093518660. Convex roadside mirror with a fixed sky band.
 // No framebuffer reads and no extra reflection pass.
 const x=22791.95,z=34271.53,q=axis(x,world.ground(x,z),z,2.02);
 M.rod(at(q,0,-.37),at(q,0,2.87),.061,0x676d72,8);
 M.rod(at(q,0,2.63),at(q,0,2.63,-.134),.467,0xd55c2a,16);
 for(let i=0;i<16;i++){
  const rim=(k,r,h)=>at(q,r*Math.sin(k*Math.PI/8),2.63+r*Math.cos(k*Math.PI/8),h);
  const a=rim(i,.466,-.132),c=rim(i+1,.466,-.132),u=rim(i,.411,-.163),v=rim(i+1,.411,-.163);
  S.quad(a,c,v,u,i%2?0xe7e1d9:0xc94025);
  S.tri(u,v,at(q,0,2.63,-.239),i<=2||i>=13?0xaec6ce:i===3||i===12?0x6a766a:0x636a6b,undefined,[-q.fx,0,-q.fz]);
  S.tri(rim(i+1,.466,.001),rim(i,.466,.001),at(q,0,2.63,.044),0xb94727)
 }
 // Unclassified drive 879815084, gate 8184398480. The two leaves
 // stand at the mapped entrance, outside the through lane and mirror.
 const gate=axis(22796.44,world.ground(22796.44,34279.39),34279.39,-.39);
 const grey=0x60675f,green=0x48685c;
 S.contact?.box(...at(gate,0,-.12),gate.h,4.83,.139,1.61,'gate-8184398480');
 for(const d of [-1,1]){
  S.box(gate,d*2.35,-.307,0,.139,2.014,.149,grey);
  S.box(gate,d*2.35,1.71,0,.178,.073,.179,snow?0xdadfe3:0x85837e);
  for(const h of [.13,1.39])M.box(gate,d*1.14,h,0,2.266,.069,.081,grey);
  M.rod(at(gate,d*.023,.156),at(gate,d*2.29,1.416),.035,green,5);
  for(let i=0;i<12;i++)M.box(gate,d*(i+.45)*.19,.14,0,.034,1.291,.038,green)
 }
 const [X,,Z]=at(gate,0,0,4.);
 const drive=axis(X,world.ground(X,Z)+.157,Z,gate.h);
 b.gravel.quad(at(gate,-2.41,.084),at(gate,2.41,.084),at(drive,2.41),at(drive,-2.41),snow?0xe5e8ea:0xb0a590,[0,0,1.1,1],[0,1,0])
}
