// Baikalskaya street elevations. No external textures or independent lights.
// Keep these surfaces in the owner sector's existing opaque batches.
import {at,axis} from './mesh.js';
import {desktopTier} from './desktop-quality.js';

function panel(b,p,x,y,z,w,h,col){
 const v=(u,t)=>at(p,x+w*u,y+h*t,z);
 b.quad(v(-.5,0),v(.5,0),v(.5,1),v(-.5,1),col)
}

// Baikalskaya 126/6, way 133025389. Irkutsk municipal photo appendix
// (16 Aug 2024, pp. 14–18): strip glazing, tiled base and white fascia.
// One street-level display run. Do not copy the temporary shop graphics.
export function retail126(world,b,a,v,H,j){
 const dx=v[0]-a[0],dz=v[2]-a[2],L=Math.hypot(dx,dz);
 const p=axis(...a,Math.atan2(dz,dx)),S=b.solid;
 const front=j===10,corner=j===11,detail=!world.mobile&&desktopTier===0;
 const paint=(x,y,w,h,d,c)=>panel(S,p,x,y,-d,w,h,c);
 const light=0xe6e9e9,grey=0xa9b4ba,seal=0x48515b;
 const sill=1.258,top=4.63,step=(top-sill)/3;
 const tiles=[0x88776c,0x76504a,0x6a6360,0xaba398,0x766c65];
 paint(L/2,.43,L,H-.43,0,0xd1d4d4);
 paint(L/2,top,L,H-top,.027,light);
 const folds=Math.round(L/(detail ? .199 : .58));
 for(let k=0;k<folds;k++)paint(L*(k+.5)/folds,top,.025,H-top,.038,0xb7c1c6);
 paint(L/2,top,L,.097,.083,grey);
 S.box(p,L/2,H-.19,0,L+.19,.27,.39,world.winter?0xf0f0ef:0x9ca7a9);
 if(j===9){
  // The short service return has plain render and stacked condensers.
  for(const y of [2.91,3.83]){
   S.box(p,L-2.27,y,-.173,1.08,.746,.362,0xd7d6cf);
   paint(L-2.143,y+.087,.67,.569,.36,0x666a6b);
   for(let i=1;i<=5;i++)paint(L-2.143,y+.105*i,.67,.03,.37,grey)
  }
  return
 }
 const bottom=corner?-.48:-.37,block=(sill-bottom)/3;
 paint(L/2,bottom,L,sill-bottom,.036,0x524c49);
 const n=Math.round(L/(detail ? .57 : 1.14)),w=L/n;
 for(let k=0;k<n;k++)for(let r=0;r<3;r++)
  paint(w*(k+.5),bottom+r*block,w-.015,block-.016,.046,tiles[(k*7+r*3+Math.floor(k/3))%5]);
 const panes=front?23:3,run=front?L:5.72,pitch=run/panes;
 const colors=[0x40525e,0x485f6c,0x374e5a,0x536875,0x49606a];
 for(let k=0;k<panes;k++){
  const x=pitch*(k+.5);
  for(let r=0;r<3;r++)
   paint(x,sill+step*r,pitch,step,.055,colors[(k+2*r)%5]);
  if(front&&[4,9,13,17].includes(k)){
   const y=.53-.026*k,W=1.09;
   paint(x,y,W+.12,2.52,.118,seal);
   paint(x,y+.02,W,2.43,.132,light);
   paint(x,y+.53,W-.174,1.77,.146,0x334651);
   paint(x+.311,y+.91,.049,.46,.165,0xa0adb1)
  }
 }
 for(let r=0;r<=3;r++)paint(run/2,sill+r*step-.04,run,.08,.075,light);
 for(let k=0;k<=panes;k++)
  paint(.042+(run-.084)*k/panes,sill-.067,.084,top-sill+.128,.09,light);
 paint(run/2,sill-.102,run,.064,.098,grey);
 if(front){
  // Numeric part of the blue street plate at the right corner. Short
  // strokes in the existing opaque batch, with no logo or sign texture.
  const x=L-1.11,y=H-.94;
  paint(x,y,1.58,.57,.058,0x214874);
  if(detail){
   const stroke=(u,t,v,r)=>{
    const a=v-u,b=r-t,f=.022/Math.hypot(a,b);
    const pt=(i,j,k)=>at(p,x+i+k*f*b,y+j-k*f*a,-.069);
    S.quad(pt(u,t,1),pt(v,r,1),pt(v,r,-1),pt(u,t,-1),light)
   };
   const glyph=(u,points)=>{
    for(let i=2;i<points.length;i+=2)
     stroke(u+points[i-2],.109+points[i-1],u+points[i],.109+points[i+1])
   };
   glyph(-.654,[0,.28,.105,.35,.105,0]);
   glyph(-.407,[0,.28,.052,.35,.151,.35,.192,.296,.192,.227,0,.016,.205,.016]);
   for(const u of [-.092,.469])glyph(u,[.18,.34,.076,.34,0,.258,0,.048,.045,0,.154,0,.198,.05,.198,.14,.151,.18,0,.18]);
   glyph(.207,[0,-.038,.171,.392])
  }
 }
 if(front&&detail){
  // Cross bracing behind the left shop glass, clipped to its first bays.
  for(const side of [-1,1]){
   const point=(k,d)=>at(p,pitch*(1.64+k*1.36)+d,sill+(1+k*side)*step*1.49,-.063);
   const v=[point(-1,-.068),point(-1,.068),point(1,.068),point(1,-.068)];
   S.quad(...(side<0?v.reverse():v),0xa2b4bc,undefined,[-p.fx,0,-p.fz])
  }
 }
 if(corner){
  paint(4.79,top+.48,1.48,.71,.075,seal);
  for(let k=0;k<7;k++)paint(4.79,top+.53+.093*k,1.44,.031,.083,grey);
  paint((L+run)/2,sill,L-run,top-sill,.049,0xbac1c2)
 }
 // The green upright stays against the mapped corner, on the existing
 // wall line. The real setback behind it is not measured.
 const x=corner ? .092 : L-.092;
 paint(x,bottom,.18,top-bottom,.108,0x215548);
 paint(x-.047,bottom,.053,top-bottom,.119,0x397769)
}

// City hospital no. 1, Baikalskaya 118 k2, Sedova elevation.
// OSM 1155710126, IrCity street view published 3 May 2025.
// The two end returns repeat the cladding. Keep the courtyard simple.
export function hospitalElevation(world,b,a,v,H,front){
 const dx=v[0]-a[0],dz=v[2]-a[2],L=Math.hypot(dx,dz);
 const p=axis(...a,Math.atan2(dz,dx)),S=b.solid;
 const pale=0xded8cf,stone=0x84908f,edge=0xaaa9a1,frame=0xd7dcd6;
 const tile=(x,y,w,h,c,out=.022)=>panel(S,p,x,y,-out,w,h,c);
 // The street grade is below the centroid used for this plot's roof.
 const plinth=-1.85;
 tile(L/2,.43,L,H-.43,pale,0);
 tile(L/2,plinth,L,.45-plinth,stone,.025);
 for(const y of [2.56,5.86,9.16,H-.74])tile(L/2,y,L,.048,edge);
 tile(L/2,H-.69,L,.061,0x716e66,.033);
 S.box(p,L/2,H-.116,-.068,L,.116,.215,world.winter?0xe6edf1:0xa7a79f);
 const count=front?13:2,pitch=L/count;
 for(let i=0;i<count;i++){
  const x=(i+.5)*pitch,W=pitch*.52;
  tile(x,.44,W,H-2.33,i%3?0x819091:0x879696,.041);
  tile(x,H-1.92,W+.18,.105,edge,.059);
  if(i)tile(x-pitch/2,.49,.034,H-1.27,0xc7c3b9,.045);
  for(let k=0;k<3;k++){
   const y=.79+3.3*k;
   if(front&&k===0&&(i===1||i===2))continue;
   for(const side of [-1,1]){
    const u=x+side*W*.255,w=W*.335;
    tile(u,y,w,1.69,frame,.065);
    tile(u,y+.076,w-.142,1.54,(k+i+(side>0))%3?0x47565b:0x617076,.083);
    tile(u+side*w*.117,y+.08,.055,1.54,frame,.097);
    tile(u,y-.052,w+.085,.081,0xb4bcb8,.11)
   }
  }
 }
 if(!front)return;
 // The unsimplified footprint has a vertex on this wall 14.6 m
 // from the SE corner. Match the low shelter to this end of the block.
 const x=2*pitch;
 tile(x,-1.57,2*pitch,3.84,0x546060,.075);
 tile(x,-1.40,5.28,3.44,0xb5b8ad,.108);
 for(let j=-2;j<=2;j++){
  tile(x+j*1.027,-1.32,.943,3.14,0x3b4849,.122);
  tile(x+j*1.027,1.19,.956,.072,frame,.139)
 }
 const canopy=2.36,width=2*pitch+.38;
 S.box(p,x,canopy,-1.09,width,.258,2.22,0x484f4d);
 S.box(p,x,canopy+.258,-1.09,width+.15,.076,2.32,world.winter?0xedf2f4:0x808783);
 const [X,Y,Z]=at(p,x,canopy,-1.09);
 S.contact?.box(X,Y,Z,p.h,width+.15,2.32,.334,'hospital-118k2-canopy',0)
}

// The three eaves and two paired windows are visible in the August
// 2025 reference. Keep the address, with no claim about the tenant.
export function natureHouse(world,b,g,id,poly,y,letters){
 const S=b.solid,ice=world.winter,detail=!world.mobile&&desktopTier===0;
 const [a,d,c,e]=poly;
 const width=Math.hypot(c[0]-e[0],c[1]-e[1]),depth=Math.hypot(c[0]-d[0],c[1]-d[1]);
 const p=axis((c[0]+e[0])/2,y,(c[1]+e[1])/2,Math.atan2(e[1]-c[1],e[0]-c[0]));
 const bark=0x422f2b,trim=0x2d2322,sill=0x59413a,glass=[0x414448,0x52494a,0x464644,0x656060];
 const tin=ice?0xe1e6e5:0x196357,edge=ice?0xbccecd:0x194f47;
 S.contact?.house(id,poly,y-5,8.64);
 S.box(p,0,-3,depth/2,width,6.64,depth,bark);
 S.box(p,0,-1.09,depth/2,width+.053,1.71,depth+.065,0x544d4b);
 if(detail)for(let k=0;k<19;k++)panel(S,p,0,.653+.153*k,-.011,width,.022,trim);
 for(const side of [-1,1]){
  const X=side*width*.224;
  panel(S,p,X,1.031,-.032,3.043,1.423,trim);
  for(const k of [-1,1]){
   const x=X+k*.744;
   panel(S,p,x,1.122,-.048,1.313,1.222,glass[(side+1)+(k>0?1:0)]);
   panel(S,p,x,1.122,-.071,.031,1.222,0x987b6c);
   for(const h of [1.525,1.91])panel(S,p,x,h,-.073,1.313,.031,0x997e70);
   if(detail)panel(S,p,x+.221*k,1.223,-.061,.509,.143,0x808274)
  }
  S.box(p,X,.997,-.073,3.114,.105,.197,sill);
  const q=axis(...at(p,side*width*.5,0,depth/2),p.h-side*Math.PI/2);
  for(const j of [-1,0,1]){
   panel(S,q,j*2.9,1.03,-.034,1.906,1.433,trim);
   panel(S,q,j*2.9,1.12,-.059,1.752,1.252,glass[j+1]);
   panel(S,q,j*2.9,1.12,-.073,.066,1.252,sill)
  }
 }
 letters(g,p,0,2.966,-.081,1.568,.609,'#ac3124','Байкальская  54');
 function tier(w,l,y,h,W,L){
  const ring=(x,z,h)=>[[-x,-z],[x,-z],[x,z],[-x,z]].map(([u,v])=>at(p,u,h,depth*.5+v));
  const A=ring(w/2,l/2,y),B=ring(W/2,L/2,y+h);
  for(let j=0;j<4;j++){
   const k=(j+1)%4;
   S.quad(A[j],A[k],B[k],B[j],j%2?edge:tin);
   const down=([x,h,z])=>[x,h-.168,z];
   S.quad(down(A[j]),down(A[k]),A[k],A[j],trim);
   S.rod(A[j],B[j],.047,edge,4)
  }
  if(detail){
   for(let j=1;j<6;j++){
    const row=(t,k)=>at(p,k*(w+(W-w)*t)*.5,y+h*t+.013,depth/2-(l+(L-l)*t)*.5);
    const v=j/6;S.quad(row(v,-1),row(v,1),row(v+.029,1),row(v+.029,-1),edge)
   }
  }
 }
 tier(width+.68,depth+.65,3.715,.855,6.394,9.254);
 S.box(p,0,4.52,depth/2,6.418,.972,9.286,bark);
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=side*(.411+i*.615);
  panel(S,p,x,4.662,(depth-9.286)/2-.024,.555,.643,glass[i])
 }
 tier(7.178,9.913,5.483,.735,3.889,6.592);
 S.box(p,0,6.19,depth/2,3.953,.763,6.661,bark);
 tier(4.723,7.23,6.941,.616,.059,2.541);
 S.box(p,0,7.51,depth/2,.112,.087,2.591,edge)
}

export function cinemaFrame(world,b,q){
 const M=b.metal;
 // Panel joints around the folded gold return. The inner screen keeps
 // the original project artwork. Use a dark frame and a thin light reveal.
 for(const side of [-1,1]){
  for(const y of [5.24,6.91,8.58,10.25,11.92,13.59,15.26]){
   panel(M,q,side*6.802,y,-3.412,1.106,.037,0x916337)
  }
  for(const x of [-4.6,-2.3,0,2.3,4.6])panel(M,q,x,9.788+side*6.222,-3.412,.041,1.098,0xa57448);
  panel(M,q,side*5.193,6.283,-2.076,.164,5.048,0xc3baba);
  panel(M,q,0,8.746+side*2.439,-2.076,10.416,.132,0x514b49);
  panel(M,q,side*4.782,1.252,-1.283,.578,1.885,0x3e555f)
 }
 if(world.mobile||desktopTier>0)return;
 for(let j=-4;j<=4;j++){
  const x=(j+.5)*1.035;
  panel(M,q,x,2.828,-1.289,.924,.073,0xc1bdba);
  panel(M,q,x,1.193,-1.289,.924,.137,0x868685)
 }
}

// On the existing glazed walls, add safety dots, a low kick strip and
// painted side trim at the five stops between Trilissera and the school.
export function stopInsets(b,p,key,depth,half){
 if(![4120,4202,4872,4950,5804].includes(key))return;
 const frame=key===5804?0x66505b:key<4700?0x5c4337:0x4e5e68;
 const cold=desktopTier===2||document.documentElement.hasAttribute('data-mobile');
 for(const k of [-1,1]){
  const q=k===1?axis(p.x,p.y,p.z,p.h+Math.PI):p;
  panel(b.metal,q,0,.159,-half-.034,depth*2-.08,.222,frame);
  panel(b.metal,q,0,2.059,-half-.033,depth*2-.12,.093,frame);
  if(!cold)for(let i=-2;i<=2;i++){
   const x=i*.269,y=1.245,z=-half-.061;
   b.metal.quad(at(q,x-.059,y,z),at(q,x,y-.059,z),at(q,x+.059,y,z),at(q,x,y+.059,z),key===5804?0xd5ccdf:0xf2cf68)
  }
 }
}

// Байкальская 99: rendered onto the existing house, not an extra shop
// in the pavement. Current notary registry confirms the address; the dated
// April 2024 corner photo shows regular residential openings, a wrapped
// maroon fascia, white enclosed balconies and rooftop vent-heads.
function notaryFront(world,b,p,w,h){
 const S=b.solid,hi=!world.mobile&&desktopTier===0,cream=0xe0d4c0,base=0xa79d89,white=0xe9e8dd,trim=0xbeb9a8;
 const flat=(q,x,y,d,W,H,col)=>panel(S,q,x,y,-d,W,H,col);
 function window(q,x,y,W,H,seed){
  const tone=[0x697774,0x889390,0x516166,0x819398,0x63767b][seed%5];
  flat(q,x,y,.078,W+.14,H+.12,trim);flat(q,x,y+.05,.09,W,H,white);
  flat(q,x,y+.115,.102,W-.12,H-.14,tone);
  flat(q,x+.10,y+.1,.112,.046,H-.10,white);
  if(hi){flat(q,x,y+H*.7,.113,W-.11,.048,white);flat(q,x,y-.016,.117,W+.15,.055,0xaea99a)}
 }
 const front=axis(...at(p,-w/2,0,6.12),p.h+Math.PI/2),D=12.24;
 for(const [q,W,n,short] of [[p,w,10,false],[front,D,3,true]]){
  flat(q,0,.395,.035,W,h-.395,cream);
  flat(q,0,.395,.053,W,.43,base);
  flat(q,0,h-.42,.077,W,.39,0xd1c8b4);
  flat(q,0,h-.47,.093,W,.074,0x8e8d80);
  const bay=W/n;
  for(let j=0;j<n;j++){
   const x=(j+.5-n/2)*bay;
   for(let f=0;f<4;f++){
    const y=.86+f*2.85,bal=!short&&(j===2||j===7)&&f>0;
    if(f===0&&!short&&j===1){
     flat(q,x,.46,.086,1.28,2.2,0x766f64);flat(q,x,.52,.11,1.09,2.06,0x493f3c);flat(q,x,.98,.12,.66,1.07,0x647177);
     continue
    }
    window(q,x,y,short?1.12:1.55,1.51,j+f);
    if(!bal)continue;
    const d=.77,Wb=2.31,col=f===3&&j===7?0xc1bba8:0xe1e3d8;
    const A=(u,dy,z)=>at(q,x+u,y+dy,z);
    S.quad(A(-Wb/2,-.25,-d),A(Wb/2,-.25,-d),A(Wb/2,.61,-d),A(-Wb/2,.61,-d),col);
    for(const k of [-1,1])S.quad(A(k*Wb/2,-.25,0),A(k*Wb/2,-.25,-d),A(k*Wb/2,.61,-d),A(k*Wb/2,.61,0),trim);
    S.quad(A(-Wb/2,-.25,0),A(Wb/2,-.25,0),A(Wb/2,-.25,-d),A(-Wb/2,-.25,-d),0xbebcae);
    if(f%2===0){
     flat(q,x,y+.61,d+.01,Wb,1.30,white);for(const k of [-1,0,1])flat(q,x+k*.727,y+.665,d+.023,.664,1.164,0x889793)
    }
   }
  }
  // Letterforms drawn from simple original line strokes, no sign image.
  const glyph={Н:[[[0,0],[0,1]],[[1,0],[1,1]],[[0,.5],[1,.5]]],О:[[[.12,0],[.88,0],[1,.18],[1,.82],[.88,1],[.12,1],[0,.82],[0,.18],[.12,0]]],Т:[[[0,1],[1,1]],[[.5,1],[.5,0]]],А:[[[0,0],[.46,1],[.55,1],[1,0]],[[.25,.4],[.75,.4]]],Р:[[[0,0],[0,1],[.78,1],[1,.82],[1,.65],[.78,.5],[0,.5]]],И:[[[0,1],[0,0],[1,1],[1,0]]],У:[[[0,1],[.54,.48],[1,1]],[[.54,.48],[.2,0]]],С:[[[1,.84],[.81,1],[.21,1],[0,.79],[0,.19],[.21,0],[.82,0],[1,.16]]]};
  const Wsign=short?4.6:6.34,m=short?W/2-Wsign/2:-W/2+Wsign/2;
  flat(q,m,2.58,.14,Wsign,.69,0x703430);
  const step=Math.min(.59,(Wsign-.2)/8);
  let u=m-step*3.5;
  for(const ch of 'НОТАРИУС'){
   for(const line of glyph[ch])for(let i=1;i<line.length;i++){
    const [x0,y0]=line[i-1],[x1,y1]=line[i],a=u+(x0-.5)*step*.74,c=u+(x1-.5)*step*.74,
     v=2.68+y0*.46,y=2.68+y1*.46,scale=.026/Math.hypot(c-a,y-v),dx=(y-v)*scale,dy=(a-c)*scale;
    S.quad(at(q,a+dx,v+dy,-.166),at(q,c+dx,y+dy,-.166),at(q,c-dx,y-dy,-.166),at(q,a-dx,v-dy,-.166),white,undefined,[-q.fx,0,-q.fz])
   }
   u+=step
  }
 }
}
// The two four-storey houses are separate from the cinema and school.
// Use the original sector vertices, including their street-facing end.
// +Z goes into the building. All panels share the existing solid batch.
export function bayApartments(world,b,id,a,c,h,end){
 const S=b.solid,green=id===100803386,detail=!world.mobile&&desktopTier===0;
 const dx=c[0]-a[0],dz=c[2]-a[2],w=Math.hypot(dx,dz);
 const p=axis((a[0]+c[0])/2,a[1],(a[2]+c[2])/2,Math.atan2(dz,dx)+(end?Math.PI:0));
 if(id===129741541)return notaryFront(world,b,p,w,h);
 const wall=(x,y,d,width,height,tint)=>panel(S,p,x,y,-d,width,height,tint);
 const ivory=0xe6e1d3,sill=0xb6b8af,frame=0x465059;
 const colour=green?(end?0x929e88:0xced3bc):0xd8bdab;
 const cap=world.winter?0xe5e8e7:green?0xe2e4da:0xc2b1a3;
 wall(0,.43,0,w,h-.43,colour);
 wall(0,h-.46,.041,w,.43,cap);
 wall(0,3.15,.048,w,.21,green?ivory:0xbba28d);
 if(detail){
  if(green){
   const n=Math.round(w/1.53);
   for(let j=1;j<n;j++)wall(w*(j/n-.5),3.37,.012,.023,h-3.84,0x899583);
  }
  for(let j=0;j<(green?6:15);j++)wall(0,3.52+(green?1.46:.59)*j,.017,w,.025,green?0x899583:0xc6aa98)
 }
 function opening(x,y,width,height,seed){
  if(detail)wall(x,y,.043,width,height,ivory);
  wall(x,y+.075,.065,width-.15,height-.15,[0x557183,0x708796,0x435762,0x7b8e96][seed%4]);
  if(detail&&width>1.3)wall(x+.17,y+.067,.082,.048,height-.14,ivory)
 }
 if(end){
  // The green tiled return behind the inbound stop has two narrow
  // window axes and a light fascia. Do not duplicate the shelter.
  for(const x of [-w*.18,w*.18])for(let f=0;f<3;f++)opening(x,4.14+f*2.99,1.08,1.49,f+1);
  wall(0,.43,.018,w,2.7,0xb9b8ab);
  for(const k of [-1,1])wall(k*(w/2-.17),.47,.081,.12,h-.98,0xaba880);
  return
 }
 const bay=w/12;
 for(let j=0;j<12;j++){
  const x=(j-5.5)*bay;
  for(let f=0;f<3;f++){
   const y=3.63+f*2.94;
   const porch=green?(j===4||j===8)&&f>0:(j===2||j===8)&&f<2;
   if(!porch){opening(x,y+.32,1.55,1.65,j+f);continue}
   // Projecting balconies are above the pavement. Caps and opaque
   // returns keep the sill closed from below and from either side.
   const W=2.41,D=.86;
   S.box(p,x,y,-D/2,W,.145,D,world.winter?cap:sill);
   S.box(p,x,y+.145,-D+.047,W,.79,.095,green?0xe0e2d9:0xe5d7c7);
   // Thin balcony side sheets are not freestanding columns.
   for(const k of [-1,1]){
    const v=(u,d)=>at(p,x+k*W/2,y+u,d);
    S.quad(v(.145,-D),v(.145,0),v(.935,0),v(.935,-D),ivory,undefined,[k*p.rx,0,k*p.rz])
   }
   opening(x,y+.16,2.10,2.18,j+f);
   if(green){
    S.box(p,x,y+.94,-D/2,W,1.54,D,0x637581);
    wall(x,y+2.42,D+.021,W,.09,ivory);
    if(detail)for(let k=-2;k<=2;k++)wall(x+k*.58,y+.94,D+.024,.049,1.49,frame)
   }else wall(x,y+.94,D+.028,W,.055,frame)
  }
 }
 // The shop bays use plain fascia colours, without commercial artwork.
 wall(0,.44,.026,w,2.69,green?0xd4cabe:0xa29387);
 for(let j=0;j<9;j++){
  const x=(j-4)*w/9,door=j===4;
  opening(x,door?.46:.78,door?1.83:2.86,door?2.19:1.75,2*j+1);
  wall(x,2.69,.097,w/9-.089,.43,green?[0x4d5650,0x80505a,0x49616c][Math.floor(j/3)]:
   j<3?0x8e3833:j<6?0xd3c4b4:0x395374)
 }
}

// Baikalskaya 190 / 192 / 196 / 198: four repeated footprints of
// the panel type 335 (regional capital repair register). Reference:
// the photographed end of No.198, August 2024. The central painted
// artwork is deliberately not copied; only architectural components.
// Other colours are conservative approximations rather than a survey.
// Five-storey panel buildings on both sides, including Nos.161/163.
// Window rhythm and muted finishes are typological estimates.
const panelRowColours={
 80579453:0xcac0bf,80579473:0xc6c9c9, // 161, 163
 80579573:0xd0c8b9,80579677:0xc9c9bf, // 178, 180
 80579424:0xcfc5bb,80579538:0xd0c8b9, // 184, 186
 80579586:0xd0c8b9,80579598:0xc9c9bf,80579591:0xcfc5bb,80579624:0xcac0bf,101005053:0xc6c9c9};
export const panelRowTone=id=>panelRowColours[id];

// Baikalskaya 207, opposite Tsvetnoy Park. June 2026 street views
// show two close central axes over a low shop band, unlike the wider
// window spacing on the short ends at Lisikha. Keep the surveyed shell.
function end207(S,face,Q,w,h,detail,winter){
 const edge=w*.5,base=3.24,rise=(h-base-.29)/5;
 const frame=0xe2e4de,shadow=0x767e83;
 face(0,.43,w,h-.43,0,0xc6c9c9);
 // Street-level glazing and fascia only. The foreground kiosks are
 // separate footprints. No guessed shop name or extra entrance.
 face(0,.43,w,base-.43,.022,0x646565);
 for(let i=0;i<6;i++)face((i-2.5)*w/6,.57,w/6-.102,1.791,.037,i%2?0x484d51:0x394249);
 face(0,2.359,w,.754,.063,0xe5dfd2);
 face(0,2.344,w,.067,.092,0x62534a);
 face(0,3.103,w,.137,.096,winter?0xe3e7e8:0x817b71);
 for(let k=1;k<5;k++)face(0,base+rise*k-.023,w,.046,.013,0xa4a9aa);
 for(const sign of [-1,1]){
  const x=sign*w*.105;
  face(sign*(edge-.116),base,.11,h-base-.207,.035,0x8b9295);
  for(let row=0;row<5;row++){
   const y=base+rise*(row+.261),W=w*.111,H=rise*.504;
   const l=x-W/2,r=x+W/2;
   face(x,y-.074,W+.184,H+.149,.029,shadow);
   face(x,y,W,H,.044,frame);
   face(x,y+.086,W-.142,H-.172,.057,[0x63727b,0x859195,0x5f686d,0x70797f,0x505e68][(row+(sign>0?1:0))%5]);
   face(x-sign*.123,y+.045,.057,H-.095,.073,frame);
   if(detail){
    // Light catches one return, the opposite reveal stays shaded.
    for(const u of [l,r]){
     const t=u+(u<x?-.099:.099);
     const v=[Q(t,y-.063,.098),Q(u,y,.041),Q(u,y+H,.041),Q(t,y+H+.084,.098)];
     S.quad(...(u<x?v.reverse():v),u<x?0xd1d4d2:0x878d90);
    }
    face(x,y+H+.027,W+.194,.083,.102,0xd8dcd9);
    S.quad(Q(l-.141,y-.053,.059),Q(r+.141,y-.053,.059),Q(r+.141,y-.091,.222),Q(l-.141,y-.091,.222),winter?0xf0f1f1:0x929999,undefined,[0,1,0]);
   }
   face(x,y-.156,W+.282,.071,detail ? .222 : .097,winter?0xdfe6eb:0xd6dcde);
  }
 }
 // Retain the original roof level and close both ends of the overhang.
 const e=edge+.095,t=h+.08;
 S.quad(Q(-edge,h-.281,0),Q(-e,h-.106,.356),Q(e,h-.106,.356),Q(edge,h-.281,0),0x727677);
 S.quad(Q(-edge,h,0),Q(edge,h,0),Q(e,t,.356),Q(-e,t,.356),winter?0xe8edef:0x747a79,undefined,[0,1,0]);
 for(const k of [-1,1]){
  const v=[Q(k*edge,h-.281,0),Q(k*edge,h,0),Q(k*e,t,.356),Q(k*e,h-.106,.356)];
  S.quad(...(k>0?v.reverse():v),0x7a8182);
 }
 face(0,h-.106,2*e,.186,.356,winter?0xe7eced:0x585f60);
}

export function panelRowEnd(world,b,a,c,h,tone,road,id){
 const S=b.solid,wide=Math.hypot(c[0]-a[0],c[2]-a[2]);
 const x=(a[0]+c[0])/2,z=(a[2]+c[2])/2,Y=a[1];
 let heading=Math.atan2(c[2]-a[2],c[0]-a[0]);
 // Explicitly orient the wall toward the main road, even if a future
 // OSM extract reverses ring ordering.
 if(Math.sin(heading)*(road.x-x)-Math.cos(heading)*(road.z-z)<0)heading+=Math.PI;
 const p=axis(x,Y,z,heading),detail=!world.mobile&&desktopTier===0;
 const Q=(u,v,d)=>at(p,u,v,d);
 const face=(x,y,w,H,d,col)=>{
  const l=x-w/2,r=x+w/2;
  S.quad(Q(l,y,d),Q(l,y+H,d),Q(r,y+H,d),Q(r,y,d),col,undefined,[p.fx,0,p.fz])
 };
 if(id===101005053)return end207(S,face,Q,wide,h,detail,world.winter);
 const pitch=(h-.43)/5,trim=0x9b9691,frame=0xe1e3e1;
 face(0,.43,wide,h-.43,0,tone);
 // Structural panel joints remain visible on every graphics preset.
 for(let f=1;f<5;f++)face(0,.43+f*pitch-.026,wide,.052,.025,0x897a73);
 for(const side of [-1,1]){
  const u=side*wide*.204;
  face(u,.43,.042,h-.43,.029,0x8e807b);
  for(let f=0;f<5;f++){
   const X=side*wide*.319,Y=.43+f*pitch+pitch*.348;
   const W=Math.min(1.70,wide*.145),H=pitch*.521;
   face(X,Y-.07,W+.19,H+.15,.034,trim);
   face(X,Y,W,H,.049,frame);
   face(X,Y+.064,W-.12,H-.128,.064,[0x657980,0x59707b,0x7d8d94][(f+(side===1?2:0))%3]);
   if(detail){
    face(X+side*.22,Y+.055,.053,H-.11,.078,frame);
    if(f%2===0)face(X,Y+H*.66,W-.1,.038,.077,0xc0c5c6)
   }
   face(X,Y-.068,W+.19,.058,.081,0xafa9a3);
  }
  // Slim rainwater pipes attached to the wall, no freestanding collider.
  const X=side*(wide*.5-.101);
  face(X,.43,.091,h-.73,.085,0x6f7473);
  for(const height of [.93,h-.829])
   face(X,height,.131,.044,.096,0xa9aea9)
 }
 // Folded roof edge and broad soffit (photographed against the sky).
 // The full old roof, ground plinth and principal house hull remain.
 const e=wide*.5+.14,col=world.winter?0xd4dce1:0x5d6260;
 S.quad(Q(-wide*.5,h-.22,0),Q(-e,h-.123,.43),Q(e,h-.123,.43),Q(wide*.5,h-.22,0),0xb9b9ae);
 S.quad(Q(-wide*.5,h,0),Q(-e,h,.43),Q(e,h,.43),Q(wide*.5,h,0),col,undefined,[0,1,0]);
 for(const k of [-1,1]){
  const end=(v,d)=>Q(k*(wide*.5+.14*d/.43),v,d);
  S.quad(end(h-.22,0),end(h,0),end(h,.43),end(h-.123,.43),0x6f7473)
 }
 face(0,h-.123,2*e,.123,.43,col);
 face(0,h-.018,2*e,.056,.447,world.winter?0xe0e4e6:0x4c5352);
 // Roof safety rail at the photographed no.198 only. Omit fine
 // subpixel posts on weak phones, retain the roof silhouette.
 if(id===80579624&&detail){
  for(const u of [-e+.10,-e*.5,0,e*.5,e-.10])face(u,h+.025,.024,.285,.36,0x555c5b);
  face(0,h+.279,2*e-.2,.019,.36,0x555c5b)
 }
}
