// Baikalskaya 109, cadastral outline in the sector, not the cinema at 107.
// Local +x follows the front wall; -v points to the avenue and fountain.
import {at} from './mesh.js';
import {band,frame,sign,steps} from './city-parts.js';
import {edgeFrame} from './chkalova.js';
const chalk=0xf4f3e9,ice=0xd5e0e0,al=0x8c9799,teal=0x20bac7,deep=0x057880,edge=0x36d4dc;
const panes=[0x466771,0x365761,0x67848b,0x596f78,0x284755];
export function clinicPlaza(x,z){
 if(x< -16361||x> -16247||z< -12954||z> -12821)return false;
 const u=x+16274.85,v=z+12905.45,X=.342*u+.94*v,V=.94*u-.342*v;
 return X> -41.8&&X<43&&V> -73&&V<.2
}
function glass(S,p,x,y,z,w,h,n,i){
 band(S,p,x,y,z,w,h,al);
 const delta=(w-.09)/n;
 for(let k=0;k<n;k++){
  const d=x+delta*(k+.5-n/2);
  band(S,p,d,y+.063,z-.018,delta-.068,h-.13,panes[(i+k)%5]);
  if(h>1.6)band(S,p,d,y+h*.74,z-.033,delta,.063,ice)
 }
}
function wing(S,p,L,count,main,snow,start=0){
 const bay=L/count;
 band(S,p,0,-5,0,L,5.53,0x71706d);
 band(S,p,0,.53,0,L,7.78,0xf1f2ed);
 band(S,p,0,.61,-.017,L,3.57,0x8bafb4);
 S.box(p,0,4.52,-.12,L,.44,.68,edge);
 S.box(p,0,4.94,-.035,L,1.91,.24,teal);
 S.box(p,0,6.85,-.19,L,1.5,.52,teal);
 S.box(p,0,8.29,-.22,L+.25,.18,.69,snow?0xfaffff:edge);
 for(let k=0;k<count;k++){
  const x=bay*(k+.5-count/2);
  if(k>=start){
   glass(S,p,x,.68,-.045,bay-.38,3.54,main?5:3,k);
   S.box(p,x,4.17,-.18,bay,.32,.72,ice);
   S.box(p,x-bay/2,-.23,-.27,.53,5.09,.73,chalk);
   S.box(p,x-bay/2,4.41,-.32,.72,.43,.85,ice)
  }
  glass(S,p,x,5.12,-.18,bay-.67,1.59,main?5:3,k+6);
  band(S,p,x-bay/2,4.9,-.181,.082,2,deep);
  for(const t of [-.25,.25]){
   band(S,p,x+t*bay,6.86,-.47,.041,1.48,deep);
   if(main)S.box(p,x+t*bay,7.66,-.5,.225,.143,.27,deep)
  }
  if(main)for(const v of [.31,.75,1.19])band(S,p,x,6.83+v,-.462,bay,.029,0x1fa9b9)
 }
}
function portal(b,g,p,snow){
 const S=b.solid,q=frame(p,-17.95);
 S.box(q,0,-1,.56,21.56,6.12,1.23,chalk);
 S.box(q,0,.07,-.065,21.55,.46,.14,0x92877c);
 for(let k=-8;k<=8;k++)band(S,q,k*1.24,.54,-.064,.032,4.53,0xc3c5c2);
 for(let i=0;i<5;i++)band(S,q,0,.59+i*.936,-.067,21.54,.034,0xb5bdbb);
 for(const [x,w,n] of [[-7.55,4.49,4],[0,6.11,6],[7.48,4.42,4]]){
  glass(S,q,x,.67,-.111,w,2.96,n,x>0?2:0);
  for(let j=-1;j<=1;j+=2)S.box(q,x+j*w/2,.57,-.169,.16,3.18,.26,chalk);
  S.box(q,x,3.59,-.173,w+.53,.22,.4,al)
 }
 for(const k of [-1,1]){
  S.box(q,k*2.86,.56,-1.64,.46,3.32,.49,chalk);
  S.box(q,k*2.86,.5,-1.64,.54,.45,.58,al);
  S.box(q,k*6.98,4.94,2.71,7.6,.26,6.12,deep);
  S.box(q,k*6.98,5.2,2.71,7.56,.08,6.12,snow?0xe4e8eb:teal)
 }
 S.box(q,0,3.76,-1.12,7.18,.83,2.56,0xb4afa7);
 S.box(q,0,4.59,-1.12,7.34,.086,2.64,snow?chalk:ice);
 S.box(q,0,4.52,.28,10.84,1.24,1.21,chalk);
 sign(g,q,0,5.24,-.36,10.42,.75,'ДИАГНОСТИЧЕСКИЙ ЦЕНТР','#007681');
 sign(g,q,-7.48,4.17,-.19,3.42,.68,'АПТЕКА','#006566');
 sign(g,q,7.49,4.17,-.19,5.5,.57,'ФИЛОСОФИЯ ЗДОРОВЬЯ','#006566');
 steps(b,q,0,-.22,-4.34,6.38,2,.84,5,snow);
 const idx=S.idx.length;
 S.box(q,0,-.38,-1.18,6.38,1,2.34,0xb0aaa2);S.contact?.stepTop(S,idx);
 for(const x of [-3.06,3.06]){
  for(let j=0;j<3;j++){
   const y=.012+.365*j,z=-4.13+.875*j;
   b.metal.rod(at(q,x,y-.11,z),at(q,x,y+.82,z),.042,al)
  }
  b.metal.rod(at(q,x,.79,-4.26),at(q,x,1.61,-2.28),.049,al)
 }
}
function atrium(S,p,W,D,snow){
 const c=frame(p,0,8.31,D/2),n=32;
 const v=(j,r,h)=>at(c,r*Math.cos(2*Math.PI*j/n),h,r*Math.sin(2*Math.PI*j/n));
 for(let j=0;j<n;j++){
  const k=j+1;
  const strip=(a,h,b,y,col)=>S.quad(v(j,a,h),v(k,a,h),v(k,b,y),v(j,b,y),col);
  strip(Math.min(W,D)*.49,0,10.8,2.32,snow?0xd0dce0:0x46c7cd);
  strip(11.1,2.26,11.1,3.64,panes[(j+2)%5]);
  strip(11.24,2.19,11.24,2.57,teal);strip(11.35,3.59,11.35,3.97,teal);
  strip(11.38,3.96,5.31,4.76,snow?0xeff6f8:0x62d0d2);
  strip(5.31,4.76,3.78,5.7,panes[(j+3)%5]);strip(3.78,5.7,.01,6.29,teal);
  S.rod(v(j,11.25,2.48),v(j,11.25,3.71),.105,ice,4);
  if(j%2===0)S.rod(v(j,11.3,4),v(j,5.39,4.81),.073,edge,4)
 }
}

function cascade(b,p,snow){
 const S=b.solid;S.contact?.circle(p.x,p.y-.37,p.z,2.74,1.03,'fountain');
 const turn=(y,r,h,R,c)=>S.rod(at(p,0,y),at(p,0,h),r,c,24,R);
 const slate=0x3f4847,grey=0x797d79;
 turn(-.36,2.61,.38,2.76,slate);turn(.38,2.76,.51,2.69,grey);
 turn(.51,2.69,.52,2.41,slate);turn(.52,2.41,.53,.02,snow?0xe1e8ed:0x68989f);
 turn(.5,.54,1.53,.29,slate);turn(1.07,.47,1.46,1.44,slate);
 turn(1.46,1.44,1.59,1.45,grey);turn(1.59,1.45,1.62,.01,snow?chalk:0x608791);
 turn(1.59,.27,2.55,.13,slate);turn(2.22,.19,2.51,.75,slate);
 turn(2.51,.75,2.6,.76,grey);turn(2.6,.76,2.62,.001,snow?chalk:0x74969d);
 if(!snow)for(let i=0;i<22;i++){
  const t=i*Math.PI/11,a=Math.cos(t),v=Math.sin(t);
  S.rod(at(p,a*1.43,1.56,v*1.43),at(p,a*1.69,.53,v*1.69),.02,0xafd5d8,3,.037);
  if(i%2===0)S.rod(at(p,a*.74,2.57,v*.74),at(p,a*.98,1.61,v*.98),.02,0xacd7df,3,.031)
 }
}
function garden(b,p,world){
 const S=b.solid,snow=world.winter;
 const y=(x,v)=>{
  const [a,,z]=at(p,x,0,v);
  return world.contactGround(a,z,world.route.past(a,z))-p.y
 };
 const site=(x,v,h=0)=>frame(p,x,y(x,v)+h,v);
 function flag(a,u,c,v,color,raise=.093){
  const point=(x,z)=>at(p,x,y(x,z)+raise,z);
  const m=Math.ceil((c-a)/4.5),n=Math.ceil((v-u)/4);
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){
   const l=a+(c-a)*i/m,r=a+(c-a)*(i+1)/m,A=u+(v-u)*j/n,B=u+(v-u)*(j+1)/n;
   b.sidewalk.quad(point(l,A),point(r,A),point(r,B),point(l,B),snow?0xd8e0e7:color,[0,0,(r-l)/4,(B-A)/4])
  }
 }
 flag(-42,-13.61,44,-10.11,0xc5b8a5);flag(-30,-10.11,-5,0,0xcfc7bb);
 flag(-30,-35.8,-4,-13.61,0xcabeb0);flag(-42,-35.8,-30,-32.76,0xb1a392);
 flag(-4,-20.99,42,-13.61,0xc1b8ab);flag(5.47,-35.8,11.6,-20.99,0xb9afa3);
 flag(-4,-38.46,43,-35.8,0xa29889);flag(-30,-38.46,-4,-35.8,0xa29889);
 flag(-20.07,-67.4,-15.96,-38.46,0xb0ab9e);
 flag(-41.6,-68.13,44,-65.71,0xc6bdaf,.118);
 for(const x of [-22.8,-13.2])flag(x-.16,-35.8,x+.16,-4.68,0x937565,.124);
 cascade(b,site(-18.08,-29.05,.096),snow);
 for(const x of [-26.22,-10.06,-2.2,10.58,24.65,38.8]){
  const t=site(x,-14.41,.09);
  b.metal.rod(at(t,0,-.2),at(t,0,4.36),.085,0x343c40,6,.046);
  for(const d of [-1,1]){
   b.metal.rod(at(t,0,3.86),at(t,d*.64,4.39),.043,0x3e434a,5);
   S.rod(at(t,d*.64,4.32),at(t,d*.64,4.69),.109,0xe9e6d8,6,.226);
   S.rod(at(t,d*.64,4.69),at(t,d*.64,4.77),.33,0x383f41,7,.04)
  }
 }
 for(const x of [-27,-9,1.4,16.6,28.1]){
  const q=site(x,-20.34,.091);
  S.contact?.box(q.x,q.y,q.z,q.h,2.2,.64,.86,'bench');
  for(const i of [-.853,.853])S.box(q,i,-.07,0,.063,.48,.45,0x323332);
  for(let j=0;j<4;j++)S.box(q,0,.414,j*.13-.22,2.18,.073,.111,snow?ice:0x9b4d29);
  for(let j=0;j<3;j++)S.box(q,0,.53+j*.127,.252,2.18,.106,.058,0xa6572d)
 }
 for(let i=0;i<7;i++){
  const q=site(-3.69+i*4.94,-4.31),H=6.47+Math.sin(i*13)*.93;
  b.metal.rod(at(q,0,-.23),at(q,0,H*.76),.134,0x675446,6,.089);
  for(let j=0;j<5;j++){
   const h=H*(.11+j*.145),r=1.56-j*.21;
   S.rod(at(q,0,h),at(q,0,h+H*(.38-.017*j)),r,[0x294637,0x2e5344,0x2f594a,0x386650,0x477259][j],8,.04);
   if(snow)S.rod(at(q,0,h+.52),at(q,0,h+H*(.38-.017*j)+.16),r*.88,0xdfebee,8,.05)
  }
  const h=site(-3.69+i*4.94,-8.35);
  S.box(h,0,-.25,0,4.91,1.33,1.04,0x4b673b);S.contact?.box(h.x,h.y,h.z,h.h,4.91,1.04,1.07,'hedge');
  if(snow)S.box(h,0,1.047,0,4.97,.135,1.11,0xdde4eb)
 }
}
export function clinic(b,g,world,id,poly){
 const [a,,,d]=poly,[p,W]=edgeFrame(a,d,world.ground(...a)+.05),D=Math.hypot(a[0]-poly[1][0],a[1]-poly[1][1]),S=b.solid,snow=world.winter;
 S.contact?.house(id,poly,p.y-5,15);
 S.box(p,0,8.1,D/2,W,.24,D,snow?0xd6e2e3:0x4ec3ca);
 for(let j=0;j<4;j++){
  const [q,L]=edgeFrame(poly[(4-j)%4],poly[(7-j)%4],p.y);
  wing(S,q,L,j%2?10:8,j!==2,snow,j===0?3:0)
 }
 portal(b,g,p,snow);atrium(S,p,W,D,snow);garden(b,p,world)
}
