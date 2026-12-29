// Baikalskaya at Trilissera. Preserve the survey footprints (including
// near-side contact walls). The rear attic of no. 56 is not a full storey.
import {natureHouse} from './city-bay-fronts.js';
import {ShapeUtils,Vector2} from 'three';
import {axis,at,roadSign,boardTexture} from './mesh.js';

const lots=new Map([
 // OSM way, street edge, wall height, house number, approximate street level
 [136955315,[2,4.94,56,4202]],
 [133116460,[2,3.66,54,4159]],
 [133116449,[1,4.59,52,4138]],
 [133116714,[3,7.56,77,4082]],
 [655518566,[0,19.86,75,4054]]
]);
const ivory=0xe4dfd4,ink=0x384145,snow=0xe1e6ec;
const glass=[0x566a78,0x869391,0x5c7382,0x687677,0x8395a4,0x6d7f90];
function plane(S,p,x,y,z,w,h,c){
 const a=x-w/2,d=a+w;
 S.quad(at(p,a,y,z),at(p,d,y,z),at(p,d,y+h,z),at(p,a,y+h,z),c)
}
function letters(g,p,x,y,n,w,h,bg,name){
 const tex=boardTexture(512,112,(c,W,H)=>{
  c.fillStyle=bg;c.fillRect(0,0,W,H);c.textAlign='center';
  c.fillStyle='#f3eee0';c.font='bold 81px Arial';c.fillText(name,W*.5,85,W-31)
 });
 roadSign(g,p,x,y,n,w,h,tex)
}
function arch(S,p,x,y,z,w,h,rise,c){
 plane(S,p,x,y,z,w,h,c);
 const a=at(p,x,y+h,z);
 const knot=i=>at(p,x+w*.5*Math.cos(i*Math.PI/8),y+h+rise*Math.sin(i*Math.PI/8),z);
 for(let j=0;j<8;j++)S.tri(a,knot(j),knot(j+1),c)
}
function carved(S,p,x,y,i,pale,upstairs=false){
 const z=upstairs?-.029:-.059,w=upstairs?.904:1.201,h=upstairs?1.36:1.85;
 const rim=pale?0xbeb8a9:0x4f5252,rise=upstairs?.46:.153;
 arch(S,p,x,y,z,w+.195,h+.171,rise,0x484745);
 arch(S,p,x,y+.058,z-.009,w+.129,h+.084,rise,rim);
 arch(S,p,x,y+.113,z-.028,w-.058,h-.038,rise,pale?0x526069:i%3?0xd0cec1:0x99a8ac);
 const c=pale?ivory:0x5c6163;
 plane(S,p,x,y+.113,z-.039,.057,h-.037,c);
 for(const dy of (upstairs?[h+.057]:[h*.45,h*.605]))plane(S,p,x,y+dy,z-.043,w,.058,c);
 S.box(p,x,y-.097,z-.026,w+.299,.122,.171,0x695f52);
 if(!upstairs){
  S.box(p,x,y+h+.286,z-.065,w+.272,.091,.135,rim);
  for(const k of [-1,1])plane(S,p,x+k*(w*.5+.042),y+.035,z-.043,.035,h+.11,0xc0b4a3)
 }
}
// Baikalskaya 56. Finished cladding and profiled navy trim, January 2026.
// Keep the surveyed walls and the low rear cross-gable. The door and plaque
// are flush to the wall, without a new pavement collider.
const navy=0x232e3c,board=0x58789b,frame=0xe9e6d9;
function shalamovWindow(S,p,x,i){
 const y=.832,w=1.166;
 arch(S,p,x,y,-.064,w+.27,2.08,.163,0x1f2a35);
 arch(S,p,x,y+.092,-.085,w+.077,1.918,.16,0x414449);
 arch(S,p,x,y+.127,-.103,w-.029,1.838,.154,frame);
 arch(S,p,x,y+.197,-.118,w-.183,1.691,.142,[0x4b6070,0x647986,0x485963][i%3]);
 plane(S,p,x,y+.178,-.134,.055,1.86,frame);
 plane(S,p,x,y+1.407,-.135,w-.128,.064,frame);
 for(const dir of [-1,1]){
  plane(S,p,x+dir*.659,y+.015,-.122,.079,2.1,navy);
  plane(S,p,x+dir*.669,y+.09,-.138,.025,1.91,0x70757b)
 }
 S.box(p,x,y-.072,-.099,1.562,.105,.233,navy);
 S.box(p,x,y+2.243,-.091,1.53,.078,.201,navy)
}
function wood(S,p,w,j,d,ice){
 S.box(p,0,-3,.106,w+.058,7.94,.228,board);
 S.box(p,0,-2,.044,w+.096,2.637,.146,0x665e56);
 // The courtyard ground floor retains its openings and no layered trim.
 if(j!==0){
  for(let k=0;k<22;k++){
   const y=.661+k*.188;
   plane(S,p,0,y,-.031,w+.044,.182,[0x5c7da1,0x56779a,0x537496,board][(k+j)%4]);
   plane(S,p,0,y,-.036,w+.04,.016,0x324f6d)
  }
  for(const side of [-1,1])plane(S,p,side*(w*.5-.092),.631,-.052,.217,3.934,0x486789)
 }
 for(const y of [4.32,4.491,4.621])S.box(p,0,y,-.034,w+.167,.091,.137,navy);
 const n=j===2?7:3;
 for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*(w-.712)/n;
  if(j===2&&i===n-1){
   plane(S,p,x,.264,-.064,1.471,3.07,navy);
   plane(S,p,x,.283,-.074,1.334,2.935,0x475969);
   for(let k=0;k<18;k++)plane(S,p,x,.372+k*.155,-.081,1.322,.018,0x293644)
  }else if(j!==0)shalamovWindow(S,p,x,i);
  else if(Math.abs(x-1.511)>3){
   plane(S,p,x,.832,-.061,1.411,2.129,navy);
   plane(S,p,x,.965,-.082,1.063,1.862,0x465c6f)
  }
 }
 S.box(p,0,4.714,.016,w+.626,.238,.657,navy);
 if(j!==2)return;
 const roof=ice?snow:0x35414f;
 const q=(x,z,y=4.948)=>at(p,x,y,z);
 const f=w/2+.411,e=f-d*.494;
 const a0=q(-f,-.408),a1=q(f,-.408),a2=q(f,d+.408),a3=q(-f,d+.408);
 const b0=q(-e,d/2,6.663),b1=q(e,d/2,6.663);
 S.quad(a0,a1,b1,b0,roof);S.tri(a1,a2,b1,roof);
 S.quad(a2,a3,b0,b1,roof);S.tri(a3,a0,b0,roof);
 for(const a of [a0,a1,a2,a3])S.rod(a,a===a0||a===a3?b0:b1,.073,ice?snow:navy);
 S.rod(b0,b1,.079,ice?snow:navy);
 for(const x of [-5.3,5.8]){
  S.box(p,x,5.425,d*.43,.516,1.804,.594,0x916457);
  S.box(p,x,7.147,d*.43,.692,.147,.739,ice?snow:0x78544b)
 }
 // The arched lights look into the yard. Keep the small cross-gable
 // within the recorded footprint, away from the bus-stop pavement.
 const [x,y,z]=q(-1.511,d,0),a=axis(x,y,z,p.h+Math.PI);
 S.box(a,0,4.421,1.873,5.98,2.689,3.779,board);
 for(let i=0;i<4;i++){
  const t=(i-1.5)*1.321;
  arch(S,a,t,5.032,-.044,.944,1.5,.17,navy);
  arch(S,a,t,5.093,-.063,.828,1.389,.149,frame);
  arch(S,a,t,5.151,-.081,.716,1.276,.137,0x293746);
  plane(S,a,t,5.136,-.095,.047,1.427,frame)
 }
 plane(S,a,0,.187,-.051,1.64,3.169,navy);
 arch(S,a,0,2.091,-.067,.951,.842,.11,frame);
 arch(S,a,0,2.155,-.078,.827,.711,.106,navy);
 plane(S,a,0,.549,-.068,.954,1.408,frame);
 plane(S,a,0,.617,-.081,.829,1.274,navy);
 plane(S,a,-1.302,1.952,-.072,.656,1.059,0x242627);
 const k=(t,v,h=7.11)=>at(a,t,h,v);
 S.tri(k(-2.99,0),k(2.99,0),k(0,0,8.43),navy);
 for(const t of [-1,1]){
  S.quad(k(t*3.347,-.287),k(0,-.287,8.539),k(0,4.065,8.539),k(t*3.347,4.065),roof);
  S.rod(k(t*3.347,-.287),k(0,-.287,8.539),.104,ice?snow:navy);
 }
 S.tri(k(2.99,3.73),k(-2.99,3.73),k(0,3.73,8.446),navy);
}
function urban(S,g,p,w,H,no,front,ice){
 const office=no===75,small=no===54,shop=no===52;
 const count=office?5:small||shop?1:2;
 const wall=office?0xcbc5bb:small?0x989383:shop?0xc3b7a5:0xdbd7cc;
 const trim=office?0x584a40:small?0x4d605f:shop?0x445464:0x73534d;
 const cap=ice?snow:office?ink:small?0x65645d:shop?0x565b5d:0x694f46;
 S.box(p,0,-3,.084,w+.117,H+3,.183,wall);
 S.box(p,0,-2.05,.04,w+.129,2.613,.116,0x776c64);
 S.box(p,0,H-.233,.033,w+.483,.217,.492,cap);
 if(small)for(let k=0;k<16;k++)plane(S,p,0,.584+.174*k,-.022,w,.021,trim);
 const n=office?Math.round(w/3.11):small?Math.round(w/3.205):shop?Math.round(w/3.693):Math.round(w/3.187);
 const span=(w-.859)/n;
 for(let row=0;row<count;row++){
  const y=.684+(H-.752)*row/count,h=office?2.316:small?1.953:shop?2.419:1.823;
  if(office){
   plane(S,p,0,y-.076,-.052,w+.091,h+.422,trim);
   plane(S,p,0,y+h+.472,-.062,w,.116,ivory)
  }
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*span,door=front&&!row&&i===(no===77?Math.floor(n*.75):Math.floor(n/2));
   const W=door?1.638:span*(office?.842:shop?.831:small?.469:.623);
   const bottom=door?.033:y+(office?.172:shop?.013:.346),top=y+h+(shop?.017:office?.231:.301);
   if(small&&!door){carved(S,p,x,.764,i,true);continue}
   plane(S,p,x,bottom-.09,-.081,W+.194,top-bottom+.188,trim);
   plane(S,p,x,bottom,-.094,W,top-bottom,office?0xa1a8ad:ivory);
   plane(S,p,x,bottom+.049,-.119,W-.134,top-bottom-.101,glass[(i*5+row)%6]);
   if(front){
    plane(S,p,x,bottom,-.137,.065,top-bottom,ivory);
    plane(S,p,x,top-.453,-.142,W,.061,ivory);
    if(!door&&shop){
     plane(S,p,x,bottom+.061,-.129,W-.201,.309,0x645b65);
     for(let j=0;j<4;j++)plane(S,p,x+(.132*j-.195)*W,bottom+.587,-.127,.203,1.028+.263*(j%2),0x9da8a7);
     plane(S,p,x,top-.468,-.131,.741,.37,0x514056)
    }
    if(!door&&!shop&&i%3===0)plane(S,p,x+W*.238,bottom+.081,-.128,W*.394,top-.584-bottom,0x979995);
    if(!door)S.box(p,x,bottom-.151,-.103,W+.181,.065,.178,0xa4a2a1);
    else{
     S.box(p,x,top+.153,-.439,W+.761,.151,1.055,cap);
     plane(S,p,x+.38,1.415,-.132,.461,.457,ivory);
     for(const k of [-1,1])plane(S,p,x+k*.115,.886,-.147,.049,.459,0xd1c9b2)
    }
   }
  }
 }
 if(!front)return;
 if(shop)letters(g,p,1.034,3.915,-.166,5.628,.768,'#49364d','МИЛОРД');
 if(no===77)letters(g,p,.319*w,3.52,-.169,4.208,.592,'#4c4a48','РИТУАЛ');
 letters(g,p,-w*.5+.981,office?3.381:2.78,-.191,1.576,.394,'#285783','БАЙКАЛЬСКАЯ  '+no)
}
export function trilisseraPlot(world,b,g,id,poly){
 const lot=lots.get(id);
 if(!lot||poly.length!==4)return false;
 const [street,H,no,s]=lot;
 const y=world.route.at(s).y+(no===77?-.074:no===75?-.182:.081),S=b.solid;
 if(no===54){natureHouse(world,b,g,id,poly,y,letters);return true}
 S.contact?.house(id,poly,y-5,H+5);
 const points=poly.map(v=>new Vector2(...v));
 const reverse=ShapeUtils.area(points)>0?Math.PI:0,ice=world.winter;
 for(let j=0;j<4;j++){
  const [x,z]=poly[j],[u,v]=poly[(j+1)%4],w=Math.hypot(u-x,v-z);
  const p=axis((x+u)/2,y,(z+v)/2,Math.atan2(v-z,u-x)+reverse);
  if(no===56)wood(S,p,w,j,points[1].distanceTo(points[2]),ice);
  else urban(S,g,p,w,H,no,j===street,ice)
 }
 if(no===56)return true;
 if(no===77){
  // Small access off the public pavement, sloped to the shop threshold.
  const ramp=(s,d)=>{
   const r=world.route.at(s,-d),u=Math.max(0,Math.min(1,(d-12.7)/4.25));
   return [r.x,(r.y+.147)*(1-u)+(y+.041)*u,r.z]
  };
  for(const [s0,s1] of [[4084.53,4087.75],[4087.75,4091.198]]){
   for(let j=0;j<5;j++){
    const d=11.37+j*1.151,e=d+1.151;
    const a=ramp(s0,d),v=ramp(s1,d),u=ramp(s1,e),f=ramp(s0,e);
    S.quad(a,v,u,f,ice?snow:j%2?0xbeb6a8:0xb8b1a6);
    S.contact?.walkQuad(S);
    for(const [c,l] of s0<4087?[[a,f]]:[[u,v]]){
     const foot=t=>[t[0],t[1]-.503,t[2]];
     S.quad(c,l,foot(l),foot(c),0x797671);S.quad(l,c,foot(c),foot(l),0x797671)
    }
   }
  }
 }
 const top=poly.map(([x,z])=>[x,y+H-.071,z]);
 if(no===75||no===52){
  S.quad(...(reverse?top.reverse():top),ice?snow:0x757371)
 }else{
  const v=top.map((_,i)=>top[(street+i)%4]);
  const along=Math.hypot(v[1][0]-v[0][0],v[1][2]-v[0][2])>Math.hypot(v[3][0]-v[0][0],v[3][2]-v[0][2]);
  if(!along)v.push(v.shift());
  const ridge=t=>[0,1,2].map(k=>k===1?y+H+(no===54?1.48:1.85):((v[0][k]+v[3][k])*(1-t)+(v[1][k]+v[2][k])*t)*.5);
  const a=ridge(.178),d=ridge(.822),c=ice?snow:no===54?0x65645d:0x775e53;
  S.quad(v[0],v[1],d,a,c);S.quad(v[2],v[3],a,d,c);S.tri(v[1],v[2],d,c);S.tri(v[3],v[0],a,c)
 }
 return true
}
