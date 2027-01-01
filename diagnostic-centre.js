// Baikalskaya 109, cadastral outline in the sector, not the cinema at 107.
// Local +x follows the front wall; -v points to the avenue and fountain.
import {desktopTier} from './desktop-quality.js';
import {at,boardTexture,roadSign} from './mesh.js';
import {FrontSide,Float32BufferAttribute} from 'three';
import {band,frame,steps,relief,ball} from './city-parts.js';
import {edgeFrame} from './chkalova.js';
import {birch} from './verge.js';
import {rng} from './route.js';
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
 }
 // A continuous transom has the same endpoints as the individual panes.
 if(h>1.6)band(S,p,x,y+h*.74,z-.033,w-.09,.063,ice)
}
// The clinic's 07.07.2025 published view and its 2019 side/aerial
// photographs show folded window hoods and vent boxes, not an exposed grid.
// Use opaque geometry in the same batch; there is no new textured/photo mesh.
function upperHood(S,p,x,h,w,snow){
 const v=(u,y,z)=>at(p,x+u,y,z);
 const left=-w*.5,right=w*.5,mid=h+.31,outer=-.74,back=-.16;
 S.tri(v(left,h,outer),v(right,h,outer),v(0,mid,outer),0x198b95,undefined,[-p.fx,0,-p.fz]);
 S.quad(v(left,h,outer),v(0,mid,outer),v(0,mid,back),v(left,h,back),snow?0xd9e4e6:edge);
 S.quad(v(0,mid,outer),v(right,h,outer),v(right,h,back),v(0,mid,back),snow?0xd9e4e6:edge);
}
function wallGrille(S,p,x,y){
 const v=(u,h,z)=>at(p,x+u,y+h,z);
 const a=v(-.222,-.08,-.61),b=v(.222,-.08,-.61),c=v(.222,.17,-.70),d=v(-.222,.17,-.70);
 const A=v(-.222,-.08,-.45),B=v(.222,-.08,-.45),C=v(.222,.17,-.45),D=v(-.222,.17,-.45);
 S.quad(a,b,c,d,0x12747e);S.quad(d,c,C,D,edge);
 S.quad(b,B,C,c,teal);S.quad(A,a,d,D,teal);S.quad(A,B,b,a,deep);
}
// The upper ribbon spans the full Baikalskaya elevation independently
// of the shopfront and piers below. Seven six-light openings are flanked
// by solid turquoise returns. The vent pitch is about a third of a bay.
function clinicGallery(S,p,L,snow,compact){
 const pitch=L*.109,w=pitch*.77,half=w*.5,foot=5.12,head=6.71;
 const trim=snow?0xcddeda:0x87cdd1;
 for(let j=-3;j<=3;j++){
  const x=j*pitch-L*.004;
  const v=(s,y,d)=>at(p,x+s*half,y,d);
  // The glass sits behind the face of the folded hoods. Close both
  // reveals, the sill and the underside for views along the street.
  glass(S,p,x,foot,-.18,w,head-foot,6,j+9);
  S.quad(v(-1,foot,-.464),v(-1,foot,-.18),v(-1,head,-.18),v(-1,head,-.464),0x168c94);
  S.quad(v(1,foot,-.18),v(1,foot,-.464),v(1,head,-.464),v(1,head,-.18),0x127c88);
  S.quad(v(-1,foot-.052,-.485),v(1,foot-.052,-.485),v(1,foot,-.18),v(-1,foot,-.18),trim);
  S.quad(v(-1,head,-.18),v(1,head,-.18),v(1,head,-.74),v(-1,head,-.74),0x146175);
  upperHood(S,p,x,head,w,snow);
  for(const s of [-1,1])band(S,p,x+s*(half+.044),4.97,-.464,.091,1.89,edge);
 }
 // Closed end bays and vertical joints run past the first and last lights.
 for(let j=0;j<=7;j++){
  const x=(j-3.5)*pitch-L*.004;
  band(S,p,x,4.97,-.172,.041,1.87,deep)
 }
 if(!compact)for(const s of [-1,1])for(let j=1;j<=6;j++){
  band(S,p,s*(L*.5-j*.96),4.963,-.174,.029,1.87,0x1a9ca8)
 }
 band(S,p,0,7.32,-.461,L,.032,deep);
 // IDC facade, July 2025. Standing folds across the narrow upper
 // turquoise band catch the sky between the rows of louvres.
 if(!compact){
  const n=Math.round(L/.34);
  for(let i=0;i<n;i++){
   const x=L*((i+.5)/n-.5);
   band(S,p,x,6.954,-.478,.036,1.48,i%3?0x188894:0x5caeb2)
  }
 }
 for(let j=0;j<24;j++)wallGrille(S,p,L*(.0465+.036*j-.5),7.67);
 // Thin roof-edge guard visible against the sky. Flat strips in the
 // existing opaque batch keep these off the pole collision pass.
 for(const y of [8.738,9.016])band(S,p,0,y,.059,L-.31,.038,0x55727a);
 for(let j=0;j<=27;j++)band(S,p,(L-.31)*(j/27-.5),8.461,.035,.053,.595,0x49666f)
}
function wing(S,p,L,count,main,snow,start=0,side=2,compact=false){
 const bay=L/count;
 band(S,p,0,-5,0,L,5.53,0x71706d);
 band(S,p,0,.53,0,L,7.78,0xf1f2ed);
 band(S,p,0,.61,-.017,L,3.57,side===0?0xc68a75:0x8bafb4);
 relief(S,p,0,4.52,-.12,L,.44,.68,edge);
 relief(S,p,0,4.94,-.035,L,1.91,.24,teal);
 relief(S,p,0,6.85,-.19,L,1.5,.52,teal);
 S.box(p,0,8.29,-.22,L+.25,.18,.69,snow?0xfaffff:edge);
 if(side===0)clinicGallery(S,p,L,snow,compact);
 for(let k=0;k<count;k++){
  const x=bay*(k+.5-count/2);
  // The service elevation is screened from Baikalskaya by the clinic.
  // Keep the bay rhythm, roof edge and projecting piers at both corners.
  if(!main){
   band(S,p,x,.68,-.063,bay-.49,3.54,panes[(k+1)%5]);
   band(S,p,x,5.12,-.203,bay-.67,1.59,panes[(k+2)%5]);
   relief(S,p,x,4.17,-.18,bay,.32,.72,ice,12|(k===0?2:k===count-1?1:0));
   relief(S,p,x-bay/2,-.23,-.27,.53,5.09,.73,chalk,3);
   relief(S,p,x-bay/2,4.41,-.32,.72,.43,.85,ice,15);
   continue
  }
  if(k>=start){
   if(side===0||side===1&&k===0){
    // Visible long front wing and first transverse bay in 2019: a
    // white slab fascia over peach masonry with narrow upright windows.
    // The existing ground piers and wall extent remain physical.
    band(S,p,x,.68,-.027,bay-.49,2.38,0xc68a75);
    for(const d of [-1,1])glass(S,p,x+d*bay*.23,.78,-.045,Math.min(1.35,bay*.29),2.13,2,k+(d===1?1:0));
    // Keep inside the old columns' depth. A fascia below 1.46 m height
    // does not generate an additional ground-level collision plane.
    relief(S,p,x,3.04,-.247,bay,1.14,.73,chalk,12|(k===start?2:k===count-1?1:0));
    band(S,p,x,3.59,-.615,bay,.025,0xa6a9a7);
    for(const d of [-.25,.25])band(S,p,x+d*bay,3.047,-.615,.025,1.13,0xa6a9a7);
   }else glass(S,p,x,.68,-.045,bay-.38,3.54,5,k);
   relief(S,p,x,4.17,-.18,bay,.32,.72,ice,12|(k===start?2:k===count-1?1:0));
   relief(S,p,x-bay/2,-.23,-.27,.53,5.09,.73,chalk,7);
   relief(S,p,x-bay/2,4.41,-.32,.72,.43,.85,ice)
  }
  if(side===0)continue;
  glass(S,p,x,5.12,-.18,bay-.67,1.59,5,k+6);
  band(S,p,x-bay/2,4.9,-.181,.082,2,deep);
  if(side!==2){
   // The photographed repeat: folded hood at the window head, two
   // tiny rectangular vent boxes above. Rear service elevation stays simple.
   upperHood(S,p,x,6.70,bay-.54,snow);
   for(const t of [-.25,.25])wallGrille(S,p,x+t*bay,7.67);
   band(S,p,x,7.32,-.455,bay,.026,deep)
  }else{
   for(const t of [-.25,.25]){
    band(S,p,x+t*bay,6.86,-.47,.041,1.48,deep);
    relief(S,p,x+t*bay,7.66,-.5,.225,.143,.27,deep)
   }
   for(const v of [.31,.75,1.19])band(S,p,x,6.83+v,-.462,bay,.029,0x1fa9b9)
  }
 }
}
// Separate the white door leaves from the fixed side panes. The small
// portal lettering is permanent; dated anniversary banners are omitted.
function entranceDoors(S,p,x,w,y,main,detail){
 const width=main?1.99:1.75,h=main?2.36:2.26;
 band(S,p,x,y,-.149,w,2.95,0xe5e6df);
 const wing=(w-width)/2;
 for(const k of [-1,1]){
  const X=x+k*(width+wing)/2;
  band(S,p,X,y+.079,-.167,wing-.088,h-.12,0x354348);
  if(wing>1)band(S,p,X,y+.075,-.194,.067,h-.098,ice);
  const a=x+k*width/4;
  band(S,p,a,y+.06,-.17,width/2-.121,h-.11,k<0?0x243b42:0x354952);
  band(S,p,a,y+.73,-.193,width/2,.067,chalk);
  band(S,p,a,y+.14,-.191,width/2-.122,.52,0x45535b);
  if(detail){
   const u=x+k*.155;
   S.box(p,u,y+.88,-.243,.046,.428,.071,0xceb884);
   for(const v of [.88,1.27])S.box(p,u,y+v,-.213,.045,.054,.106,0x9e8e71)
  }
 }
 for(let i=0;i<4;i++)band(S,p,x+w*(i-1.5)/4,y+h+.038,-.163,w/4-.074,2.84-h,panes[i+1]);
 if(main){
  band(S,p,x-1.37,y+1.29,-.214,.38,.48,0xe0dcd2);
  band(S,p,x+2.01,y+1.49,-.221,.58,.34,0xc0c6c6);
  for(const a of [-1.22,1.22])band(S,p,x+a,y+1.39,-.223,.116,.116,0xebb531)
 }
}
function accessRamp(b,p,world){
 const S=b.solid,M=b.metal;
 const a=3.71,c=10.72,u=-4.212,v=-2.491;
 // Three parallel rails at the entrance (IDC facade published 07.07.2025).
 // The thinner infill follows the same posts and adds no contact edges.
 const middle=(.46+.91)/2,levels=[.46,middle,.91];
 const radius=(h,outer)=>h===middle ? .022 : outer;
 const base=S.idx.length;
 S.box(p,2.945,-.31,-3.074,1.538,.93,2.292,0x9f9990);S.contact?.stepTop(S,base);
 const [x,,z]=at(p,c,0,(u+v)/2);
 const foot=world.contactGround(x,z,world.route.past(x,z))+.103-p.y;
 const y=(s)=>.62+(foot-.62)*(s-a)/(c-a);
 const top=(t,d,h=0)=>at(p,t,y(t)+h,d);
 const start=S.idx.length;
 S.quad(top(a,u),top(c,u),top(c,v),top(a,v),world.winter?0xc7c8c3:0x9b9790,undefined,[0,1,0]);
 S.contact?.stepTop(S,start);
 for(const d of [u,v]){
  S.quad(at(p,a,-.55,d),at(p,c,-.55,d),top(c,d),top(a,d),0x72685d);
  for(const h of levels)M.rod(top(a,d,h),top(c,d,h),radius(h,.035),al,5);
  for(let j=0;j<=4;j++){
   const k=a+(c-a)*j/4;
   M.rod(top(k,d,-.07),top(k,d,.92),.039,al,5)
  }
  M.contact?.edge(top(a,d),top(c,d),.043,.91,'handrail')
 }
 // Keep the walkable strip level with the landing. The last ramp post
 // on the landing is offset from the wall and the stair return.
 for(const h of levels)M.rod(top(a,u,h),at(p,2.203,.62+h,u),radius(h,.035),al,5);
 M.rod(at(p,2.203,.6,u),at(p,2.203,1.54,u),.041,al,5);
 for(const k of [-1,1]){
  const x=k*1.98;
  for(const h of levels){
   if(k<0)M.rod(at(p,x,.62+h,-2.68),at(p,k*3.19,.62+h,-2.33),radius(h,.036),al,5);
   M.rod(at(p,x,-.036+h,-4.18),at(p,x,.62+h,-2.68),radius(h,.037),al,5)
  }
  for(const z of [-4.16,-3.29,-2.68]){
   const y=.62+(z+2.68)*.443;
   M.rod(at(p,x,y-.18,z),at(p,x,y+.93,z),.038,al,5)
  }
 }
}
function flowerbeds(b,site,world){
 const S=b.solid,compact=world.mobile||desktopTier>0;
 const flowers=[0xe7d2c2,0xa54dac,0xe8a23c,0x844a9a,0xf6d5aa,0xb7383d];
 for(const x of [-25.87,-10.28]){
  const q=site(x,-26.44,.095),len=6.9;
  S.box(q,0,-.34,0,2.55,.65,len,0xb58871);
  S.box(q,0,.285,0,2.61,.062,len+.07,world.winter?0xdbe0e6:0xd19f81);
  S.box(q,0,.338,0,2.24,.043,len-.35,world.winter?0xe9edf2:0x3c5633);
  S.contact?.box(q.x,q.y-.24,q.z,q.h,2.59,len,.65,'flowerbed');
  for(let j=-3;j<=3;j++){
   const w=.43+.075*Math.cos(j*2.3);
   S.rod(at(q,0,.372,j*.837),at(q,0,.91+w*.21,j*.837),w,world.winter?0xa9bbc0:0x4f7035,compact?4:6,w*.34);
   if(world.winter)S.rod(at(q,0,.773,j*.837),at(q,0,1.06,j*.837),w*.764,0xf3f7f8,5,.075)
  }
  if(!world.winter)for(let k=0;k<(compact?10:21);k++)for(const d of [-1,1]){
   const z=(k+.5)/(compact?10:21)*6.29-3.15;
   const a=d*(.775+.123*Math.cos(21*k)),h=.48+.058*Math.sin(k*14+d);
   const v=flowers[(k*7+d+1)%6],w=compact?.29:.152;
   S.quad(at(q,a-w,.377,z+.1),at(q,a+w,.377,z-.1),at(q,a+w,h,z+.19),at(q,a-w,h,z+.23),v,undefined,[0,1,0]);
   if(!compact)S.quad(at(q,a-.11,h,z-.17),at(q,a+.15,h,z-.14),at(q,a+.095,h+.043,z+.17),at(q,a-.142,h,z+.13),v,undefined,[0,1,0])
  }
 }
 // The rings follow the sloping paving, not a level disc over the plaza.
 if(!world.winter)for(const [r,R,col] of [[2.74,2.98,0x746058],[2.98,3.54,0xbd907d],[3.54,3.73,0x7d6856],[3.73,4.14,0xb5a795]]){
  const n=compact?24:48;
  const point=(j,w)=>{
   const a=j*2*Math.PI/n,t=site(-18.08+w*Math.cos(a),-29.05+w*Math.sin(a),.143);
   return [t.x,t.y,t.z]
  };
  for(let j=0;j<n;j++)S.quad(point(j,r),point(j,R),point(j+1,R),point(j+1,r),col,undefined,[0,1,0])
 }
}
// Permanent fascia photographed at the clinic on 25 September 2026.
// Keep the original title pixels; the empty top corners also hold the plaque inscription.
function clinicName(g,q){
 const map=boardTexture(896,192,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  for(const [text,y,size,max] of [['ИРКУТСКИЙ',36,60,355],['ДИАГНОСТИЧЕСКИЙ ЦЕНТР',99,57,782],['им. И.В. Ушакова',158,58,516]]){
   c.font='bold '+size+'px Arial';
   c.fillStyle='#374249';c.fillText(text,w/2+6,y+7,max);
   c.fillStyle='#42625f';c.fillText(text,w/2+3,y+4,max);
   c.lineWidth=3.6;c.strokeStyle='#e3ece5';c.strokeText(text,w/2,y,max);
   c.fillStyle='#00766b';c.fillText(text,w/2,y,max)
  }
  // Opening photograph, 25 Sep 2026: role and tenure over surname, then first
  // name and patronymic. Original lettering, not a scan or a sculptural image.
  c.fillStyle='#51372f';
  for(const [text,x,y,size,max] of [
   ['ПЕРВЫЙ ГЛАВНЫЙ ВРАЧ',112,15,19,196],
   ['ИРКУТСКОГО ДИАГНОСТИЧЕСКОГО ЦЕНТРА',112,35,13,201],
   ['С 1999 ГОДА ПО 2021 ГОД',112,51,13,193],
   ['УШАКОВ',784,21,37,197],['ИГОРЬ ВАСИЛЬЕВИЧ',784,49,19,197]
  ]){
   c.font='bold '+size+'px Arial, "Liberation Sans", sans-serif';c.fillText(text,x,y,max)
  }
 });
 const o=roadSign(g,q,0,4.501,-2.476,6.99,1.494,map);
 o.material.side=FrontSide;o.name='Иркутский диагностический центр им. И. В. Ушакова';
 const pos=[],uv=[],norm=[],idx=[];
 function rect(x0,y0,x1,y1,z,u0,v0,u1,v1){
  const i=pos.length/3;
  pos.push(x0,y1,z,x1,y1,z,x0,y0,z,x1,y0,z);
  uv.push(u0/896,1-v0/192,u1/896,1-v0/192,u0/896,1-v1/192,u1/896,1-v1/192);
  for(let j=0;j<4;j++)norm.push(0,0,1);
  idx.push(i,i+2,i+1,i+2,i+3,i+1)
 }
 function title(u0,v0,u1,v1){
  rect((u0/896-.5)*6.99,(.5-v1/192)*1.494,(u1/896-.5)*6.99,(.5-v0/192)*1.494,0,u0,v0,u1,v1)
 }
 title(224,0,672,68);title(0,68,896,192);
 // Same face orientation, but recessed behind the canopy next to its door.
 const x=-4.212,y=1.862-4.501,z=-2.476+.202;
 rect(x-.344,y,x+.344,y+.189,z,6,2,218,62);
 rect(x-.344,y-.189,x+.344,y,z,678,2,890,62);
 for(const [key,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])
  o.geometry.setAttribute(key,new Float32BufferAttribute(a,n));
 o.geometry.setIndex(idx);o.geometry.computeBoundingSphere()
}
// Both shop fronts use a single 128 px sign strip, preserving the original
// lettering scale and the separate depths of the two panels.
function sideSigns(g,q){
 const left=640,right=Math.ceil(5.5/.57*128),W=left+right;
 const map=boardTexture(W,128,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle';c.font='bold 95px Arial';
  c.letterSpacing='6px';c.lineJoin='round';
  for(const [dx,dy,color] of [[8,10,'#253535'],[4,5,'#31655c'],[2,2,'#458c7d'],[0,0,'#bde7d5']]){
   c.fillStyle=color;c.fillText('АПТЕКА',left*.5+dx,h*.5+dy,left*.94)
  }
  c.font='700 91px Arial';c.letterSpacing='0px';c.fillStyle='#006566';
  c.shadowColor='rgba(12,18,24,0.68)';c.shadowOffsetX=3;c.shadowOffsetY=3;c.shadowBlur=3;
  c.fillText('ФИЛОСОФИЯ ЗДОРОВЬЯ',left+right*.5,h*.55,right*.96)
 });
 const o=roadSign(g,q,0,4.17,-.603,1,1,map);o.material.side=FrontSide;
 o.name='Байкальская, 109 · Боковые вывески';
 const pos=[],normals=[],uv=[],idx=[];
 function panel(x,z,w,h,u,v){
  const i=pos.length/3;
  for(const k of [1,-1])for(const j of [-1,1]){
   pos.push(x+j*w/2,k*h/2,z);normals.push(0,0,1);uv.push(j<0?u:v,k>0?1:0)
  }
  idx.push(i,i+2,i+1,i+2,i+3,i+1)
 }
 panel(-7.48,.007,3.42,.68,0,left/W);
 panel(7.49,0,5.5,.57,left/W,1);
 for(const [name,a,n] of [['position',pos,3],['normal',normals,3],['uv',uv,2]])
  o.geometry.setAttribute(name,new Float32BufferAttribute(a,n));
 o.geometry.setIndex(idx);o.geometry.computeBoundingSphere()
}
// Narrow grey soffit slats and recessed downlights visible from the steps.
// The underside occupies the original canopy footprint without extra meshes.
function soffit(S,q,detail){
 const tile=(x,z,w,d,h,c)=>{
  const corner=(i,j)=>at(q,x+i*w/2,h,z+j*d/2);
  S.quad(corner(-1,-1),corner(-1,1),corner(1,1),corner(1,-1),c)
 };
 tile(0,-1.28,7.245,2.211,3.731,0x363a39);
 tile(0,-1.21,6.63,2.05,3.719,0xb1b3aa);
 for(let i=-9;i<=9;i++)tile(i*.331,-1.21,.012,2.04,3.706,0x666860);
 for(const x of [-2.14,-.78,.78,2.14]){
  tile(x,-1.58,.177,.18,3.695,0x8b8980);
  tile(x,-1.58,.135,.135,3.687,0xe7e0c9)
 }
 if(!detail)return;
 // Compact bracket under the left return, not the temporary event hardware.
 const l=frame(q,-3.41,3.724,-1.36,Math.PI*.24);
 band(S,l,0,-.148,-.013,.055,.149,0x454947);
 band(S,l,0,-.218,-.019,.211,.101,0xb0aea3);
 band(S,l,-.076,-.203,-.028,.045,.07,0x252929)
}
function portal(b,g,p,world){
 const snow=world.winter,detail=!world.mobile&&desktopTier===0;
 const S=b.solid,q=frame(p,-17.95);
 S.box(q,0,-1,.56,21.56,6.12,1.23,chalk);
 S.box(q,0,.07,-.065,21.55,.46,.14,0x92877c);
 for(let k=-8;k<=8;k++)band(S,q,k*1.24,.54,-.064,.032,4.53,0xc3c5c2);
 for(let i=0;i<5;i++)band(S,q,0,.59+i*.936,-.067,21.54,.034,0xb5bdbb);
 for(const [x,w] of [[-7.55,4.49],[0,6.11],[7.48,4.42]]){
  const main=x===0;
  const width=main?5.32:3.17;
  entranceDoors(S,q,x,width,main?.62:.403,main,detail);
  if(!main){
   S.box(q,x,3.66,-.273,6.83,1.02,.58,0x838d90);
   for(let j=-3;j<=3;j++)band(S,q,x+j*.918,3.68,-.58,.021,.97,0x4d5858);
   for(const h of [3.86,4.36])band(S,q,x,h,-.583,6.79,.019,0x515b5e);
   band(S,q,x,3.664,-.584,6.82,.057,0x3e4645);
   band(S,q,x,3.39,-.221,width+.27,.175,0xe7e9e4);
   band(S,q,x,3.354,-.224,width+.27,.046,0x747a77);
   steps(b,q,x,x<0?-.098:.095,-1.62,3.46,1.47,x<0?.501:.308,3,snow);
   continue
  }
  for(let j=-1;j<=1;j+=2)S.box(q,x+j*w/2,.57,-.169,.16,3.18,.26,chalk);
  S.box(q,x,3.59,-.173,w+.53,.22,.4,al);
  for(let i=-2;i<=2;i++){
   const u=i*1.051;
   band(S,q,u,2.935,-.217,.99,.646,0x26383e);
   band(S,q,u,2.942,-.229,.987,.159,0x46616b)
  }
  for(const i of [-1,1])band(S,q,i*2.65,.621,-.213,.076,3.051,0xe6e5dd)
 }
 for(const k of [-1,1]){
  S.box(q,k*2.86,.56,-1.64,.46,3.32,.49,chalk);
  S.box(q,k*2.86,.5,-1.64,.54,.45,.58,al);
  const reveal=frame(q,k*2.628,.94,-1.64,k*Math.PI/2);
  band(S,reveal,0,.01,-.012,.472,2.79,0x8c908a);
  band(S,q,k*2.86,.961,-1.899,.45,2.76,0xe7e7db);
  S.box(q,k*6.98,4.94,2.71,7.6,.26,6.12,deep);
  S.box(q,k*6.98,5.2,2.71,7.56,.08,6.12,snow?0xe4e8eb:teal)
 }
 S.box(q,0,3.745,-1.12,7.25,1.511,2.56,0x838c8e);
 soffit(S,q,detail);
 band(S,q,0,3.748,-2.418,7.25,.076,0x343a3b);
 for(const a of [-2.69,-1.77,-.893,0,.893,1.77,2.69])band(S,q,a,3.779,-2.412,.019,1.473,0x747c7e);
 band(S,q,0,4.714,-2.413,7.25,.067,0x424c51);
 // The right-hand brass plate is independent of the memorial at left.
 // Keep the text unresolved. It cannot be read in the wide view.
 band(S,q,4.202,2.088,-.122,.965,.716,0x92745d);
 band(S,q,4.202,2.125,-.132,.898,.649,0xc3a17a);
 for(const [h,w] of [[2.27,.45],[2.378,.605],[2.492,.735],[2.606,.563]])
  band(S,q,4.202,h,-.147,w,.032,0x72594d);
 // Granite plaque on the left pier between pharmacy and main entrance.
 // September 2026: stone on a pale mounting panel, four corner
 // studs and a raised bronze bust. Abstract planes, no facial likeness.
 const plaque=-4.212;
 S.box(q,plaque,1.452,-.123,.832,1.36,.096,0x55595a);
 band(S,q,plaque,1.278,-.081,1.398,1.742,0xd1d7dc);
 S.box(q,plaque,1.449,-.121,1.057,1.369,.11,0x656467);
 band(S,q,plaque,1.467,-.181,1.025,1.331,0xa7a6a4);
 for(const x of [-.454,.454])for(const y of [1.543,2.713])
  S.box(q,plaque+x,y-.018,-.192,.036,.036,.027,0x3c3934);
 // The bottom of the relief clears the existing two inscription panels.
 const bust=(x,y,d)=>at(q,plaque+x,y,-d);
 const courses=[[2.084,.302,.227],[2.178,.348,.258],[2.228,.291,.257],[2.3,.115,.235],[2.335,.105,.264],
  [2.395,.137,.279],[2.519,.144,.296],[2.611,.122,.272],[2.658,.075,.243],[2.667,.041,.219]];
 for(let j=1;j<courses.length;j++){
  const [a,u,d]=courses[j-1],[h,v,e]=courses[j];
  for(const k of [-1,1]){
   const A=bust(0,a,d),B=bust(u*k,a,.213),C=bust(v*k,h,.213),D=bust(0,h,e);
   const L=bust(u*k,a,.181),R=bust(v*k,h,.181);
   if(k>0){S.quad(A,B,C,D,0x493a30);S.quad(B,L,R,C,0x322c27)}
   else{S.quad(B,A,D,C,0x584638);S.quad(L,B,C,R,0x3c332c)}
  }
 }
 for(const k of [-1,1]){
  const lapel=(u,h,d,v,g,e,w,i,f)=>{
   const A=bust(u*k,h,d),B=bust(v*k,g,e),C=bust(w*k,i,f);
   S.tri(A,k>0?B:C,k>0?C:B,k>0?0x655040:0x79614b,undefined,[-q.fx,0,-q.fz])
  };
  lapel(.021,2.104,.254,.178,2.216,.247,.104,2.294,.245);
  lapel(.031,2.199,.263,.093,2.287,.249,.012,2.246,.258)
 }
 for(const [j,up] of [[0,false],[courses.length-1,true]]){
  const [h,w,d]=courses[j],l=up?-w:w;
  const A=bust(l,h,.213),B=bust(-l,h,.213);
  S.quad(A,B,bust(-l,h,.181),bust(l,h,.181),0x43362e);
  S.tri(A,bust(0,h,d),B,0x493b32,undefined,[0,up?1:-1,0])
 }
 S.box(q,0,5.256,-1.12,7.34,.086,2.64,snow?chalk:al);
 S.box(q,0,4.52,.28,10.84,1.24,1.21,chalk);
 clinicName(g,q);
 sideSigns(g,q);
 steps(b,q,0,-.235,-4.34,4.36,2,.855,5,snow);
 for(const j of [0,4])band(S,q,0,-.132+j*.171,-4.369+j*.4,3.95,.049,snow?ice:0xe9c954);
 const idx=S.idx.length;
 S.box(q,0,-.38,-1.18,6.38,1,2.34,0xb0aaa2);S.contact?.stepTop(S,idx);
 accessRamp(b,q,world);
}
// The centre's own front and elevated views show the same bank of
// three stepped louvres to the left of the atrium and one on the right.
// Hide their lower returns inside the roof without changing the skylight.
function roofFittings(S,p,D,snow,compact){
 const cap=snow?0xe8edef:0xabc1c3;
 for(const [x,h] of [[-15.64,11.84],[-14.19,12.07],[-12.74,12.3],[14.22,11.91]]){
  const z=D*.418,w=1.446;
  S.box(p,x,9.36,z,w,h-9.36,1.02,0x299ba9);
  S.box(p,x,h,z,w+.084,.092,1.119,cap);
  band(S,p,x,h-.961,z-.524,w-.057,.935,0x505b60);
  const count=compact?3:6;
  for(let i=0;i<count;i++)band(S,p,x,h-.893+i*.879/count,z-.541,w-.104,.385/count,0xd1d6d3)
 }
 // The parapet at the outer ends of the pharmacy and health centre
 // carries small white globes. No new spotlights or shadow passes.
 const portal=frame(p,-17.95);
 for(const side of [-1,1]){
  const x=side*9.17;
  S.box(portal,x,4.635,-.498,.521,.672,.471,chalk);
  S.box(portal,x,5.304,-.498,.596,.058,.535,cap);
  S.box(portal,x,5.353,-.498,.172,.115,.172,al);
  ball(S,portal,x,5.584,-.498,.177,0xebece3,compact?4:6,true)
 }
 // Low triangular cap above the central portal, behind the sign face.
 const top=(x,y,z)=>at(portal,x,y,z);
 S.tri(top(-2.38,5.746,-.33),top(2.38,5.746,-.33),top(0,6.338,-.33),
  chalk,undefined,[-p.fx,0,-p.fz]);
 for(const side of [-1,1]){
  const x=side*2.413;
  const [left,right]=side>0?[0,x]:[x,0],height=u=>u===0?6.338:5.746;
  const a=height(left),b=height(right);
  S.quad(top(right,b,-.396),top(right,b,1.026),top(left,a,1.026),
   top(left,a,-.396),snow?0xf1f4f3:teal);
  S.quad(top(left,a,-.405),top(right,b,-.405),top(right,b+.056,-.405),
   top(left,a+.056,-.405),al)
 }
}
// The clinic aerial shows rectangular perimeter eaves surrounding a circular
// clerestory, not a shallow cone standing on a large flat rectangle.
// Four trapezoidal planes are lofted between the surveyed eaves and drum.
function atrium(S,p,W,D,snow){
 const c=frame(p,0,8.31,D/2),n=32;
 const v=(j,r,h)=>at(c,r*Math.cos(2*Math.PI*j/n),h,r*Math.sin(2*Math.PI*j/n));
 const corner=(j)=>{
  const t=(j%n)/8,side=Math.floor(t),u=t-side;
  const A=[[1,1],[-1,1],[-1,-1],[1,-1]],a=A[side],b=A[(side+1)%4];
  return at(c,(a[0]+u*(b[0]-a[0]))*(W/2-.16),.055,(a[1]+u*(b[1]-a[1]))*(D/2-.16))
 };
 const ring=(j,r,y)=>v(j+4,r,y);
 for(let j=0;j<n;j++){
  const k=j+1;
  const strip=(a,h,b,y,col)=>S.quad(v(j,a,h),v(k,a,h),v(k,b,y),v(j,b,y),col);
  const A=corner(j),B=corner(k),U=ring(j,10.81,2.32),V=ring(k,10.81,2.32);
  S.quad(A,B,V,U,(snow?[0xe1e7eb,0xdbe3e7,0xd5dfe6,0xe3e9ec]:[0x4abfc4,0x52c8ca,0x48b4bb,0x56cace])[Math.floor(j/8)]);
  // Flush standing seams; no collision primitive, new material or rear draw.
  if((j%8===0||(!snow&&desktopTier===0&&j%2===0))){
   const slide=(a,b)=>a.map((v,i)=>v+(b[i]-v)*.023+(i===1?.018:0));
   S.quad(A,slide(A,B),slide(U,V),U,snow?0xb7c9cd:0x399a9e)
  }
  strip(11.1,2.26,11.1,3.64,panes[(j+2)%5]);
  strip(11.24,2.19,11.24,2.57,teal);strip(11.35,3.59,11.35,3.97,teal);
  strip(11.38,3.96,5.31,4.76,snow?0xeff6f8:0x62d0d2);
  strip(5.31,4.76,3.78,5.7,panes[(j+3)%5]);strip(3.78,5.7,.01,6.29,teal);
  S.rod(v(j,11.25,2.48),v(j,11.25,3.71),.105,ice,4);
  if(j%2===0)S.rod(v(j,11.3,4),v(j,5.39,4.81),.073,edge,4)
 }
}

function cascade(b,p,snow,compact){
 const S=b.solid;S.contact?.circle(p.x,p.y-.37,p.z,2.74,1.03,'fountain');
 const turn=(y,r,h,R,c)=>S.rod(at(p,0,y),at(p,0,h),r,c,24,R);
 const slate=0x3f4847,grey=0x797d79;
 turn(-.36,2.61,.38,2.76,slate);turn(.38,2.76,.51,2.69,grey);
 turn(.51,2.69,.52,2.41,slate);turn(.52,2.41,.53,.02,snow?0xe1e8ed:0x68989f);
 turn(.5,.54,1.53,.29,slate);turn(1.07,.47,1.46,1.44,slate);
 turn(1.46,1.44,1.59,1.45,grey);turn(1.59,1.45,1.62,.01,snow?chalk:0x608791);
 turn(1.59,.27,2.55,.13,slate);turn(2.22,.19,2.51,.75,slate);
 turn(2.51,.75,2.6,.76,grey);turn(2.6,.76,2.62,.001,snow?chalk:0x74969d);
 turn(2.56,.148,2.94,.152,slate);turn(2.92,.17,3.135,.018,snow?chalk:0x98bfd4);
 // Rolled dark stone rim and lower moulding in the axial fountain view.
 turn(.255,2.74,.305,2.79,0x353837);turn(.305,2.79,.369,2.754,0x696963);
 turn(.366,2.754,.423,2.774,0x444246);turn(.423,2.774,.513,2.69,0x655f60);
 turn(.041,2.7,.109,2.76,0x564f4b);turn(.109,2.76,.18,2.697,0x302e32);
 turn(1.43,1.411,1.508,1.461,0x524e4e);turn(1.508,1.461,1.592,1.443,0x726f6d);
 if(!snow)for(let i=0;i<22;i++){
  const t=i*Math.PI/11,a=Math.cos(t),v=Math.sin(t);
  const high=at(p,a*1.43,1.56,v*1.43),low=at(p,a*1.69,.53,v*1.69);
  S.rod(high,low,.009,0x8c999d,3,.014);
  if(!compact){
   // Static drops occupy the bowl only, using the existing opaque batch.
   for(let j=1;j<=11;j++){
    const u=(j+.37*Math.sin(i*17+j))/12,r=1.451+.233*u,theta=t+.14+.12*Math.sin(16*i+j*21);
    const x=r*Math.cos(theta),z=r*Math.sin(theta),y=1.597-u*u*1.064;
    S.tri(at(p,x-.016,y,z),at(p,x,y-.081,z+.012),at(p,x+.021,y,z-.011),j%3?0xb2c9ce:0xe1eeef)
   }
  }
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
 flag(-42,-13.61,44,-10.11,0xb1bccc);flag(-30,-10.11,-5,0,0xc2cbd4);
 flag(-30,-35.8,-4,-13.61,0xb9c3cf);flag(-42,-35.8,-30,-32.76,0xb1a392);
 flag(-4,-20.99,42,-13.61,0xc1b8ab);flag(5.47,-35.8,11.6,-20.99,0xb9afa3);
 flag(-4,-38.46,43,-35.8,0xa29889);flag(-30,-38.46,-4,-35.8,0xa29889);
 flag(-20.07,-67.4,-15.96,-38.46,0xb0ab9e);
 flag(-41.6,-68.13,44,-65.71,0xc6bdaf,.118);
 for(const x of [-22.8,-13.2])flag(x-.16,-35.8,x+.16,-4.68,0x937565,.124);
 flowerbeds(b,site,world);
 cascade(b,site(-18.08,-29.05,.096),snow,world.mobile||desktopTier>0);
 for(const x of [-26.22,-10.06,-2.2,10.58,24.65,38.8]){
  const t=site(x,-14.41,.09);
  b.metal.rod(at(t,0,-.2),at(t,0,4.36),.085,0x343c40,6,.046);
  for(const d of [-1,1]){
   b.metal.rod(at(t,0,3.86),at(t,d*.64,4.39),.043,0x3e434a,5);
   const center=d*.64,compact=world.mobile||desktopTier>0;
   // Faceted lanterns flare upward under a flat dark cap (plaza view).
   const point=(i,r,h)=>at(t,center+Math.cos(i*Math.PI/2+.7854)*r,h,Math.sin(i*Math.PI/2+.7854)*r);
   for(let j=0;j<4;j++){
    const a=point(j,.084,4.31),b=point(j+1,.084,4.31),u=point(j,.303,4.76),v=point(j+1,.303,4.76);
    S.quad(a,b,v,u,j%2?0xa2ada7:0xc2c5b7);
    if(!compact){
     const x=a.map((c,i)=>c+(b[i]-c)*.093),y=u.map((c,i)=>c+(v[i]-c)*.093);
     S.quad(a,x,y,u,0x384343)
    }
   }
   S.rod(at(t,center,4.756),at(t,center,4.797),.382,0x343b3c,8,.343)
  }
 }
 for(const x of [-27,-9,1.4,16.6,28.1]){
  const q=site(x,-20.34,.091);
  S.contact?.box(q.x,q.y,q.z,q.h,2.2,.64,.86,'bench');
  for(const i of [-.853,.853])S.box(q,i,-.07,0,.063,.48,.45,0x323332);
  for(let j=0;j<4;j++)S.box(q,0,.414,j*.13-.22,2.18,.073,.111,snow?ice:0x9b4d29);
  for(let j=0;j<3;j++)S.box(q,0,.53+j*.127,.252,2.18,.106,.058,0xa6572d)
 }
 const random=rng(80579447);
 for(let i=0;i<7;i++){
  const q=site(-3.69+i*4.94,-4.31),H=6.47+Math.sin(i*13)*.93;
  b.metal.rod(at(q,0,-.23),at(q,0,H*.76),.134,0x675446,6,.089);
  // Use the same seasonal spruce atlas and batch as the street. The prior
  // five crown envelopes still feed exactly the same physical contacts.
  birch(b,at(q,0,0),H*1.002,4,random,false,snow,true);
  if(S.contact)for(let j=0;j<5;j++){
   const h=H*(.11+j*.145),r=1.56-j*.21;
   S.contact.rod(at(q,0,h),at(q,0,h+H*(.38-.017*j)),r,.04);
   if(snow)S.contact.rod(at(q,0,h+.52),at(q,0,h+H*(.38-.017*j)+.16),r*.88,.05)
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
  wing(S,q,L,j%2?10:8,j!==2,snow,j===0?3:0,j,world.mobile||desktopTier!==0)
 }
 portal(b,g,p,world);atrium(S,p,W,D,snow);
 roofFittings(S,p,D,snow,world.mobile||desktopTier!==0);
 garden(b,p,world)
}
