// Gorkogo 121–145. One original tile sheet and one indexed draw for
// the whole street. No image downloads, extra shadow pass or frame loop.
import {DataTexture,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {at,Batch} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {rng} from './route.js';

const surfaces=new WeakMap();
let pixels;
function grain(){
 if(pixels)return pixels;
 const bytes=new Uint8Array(512*256*4),seed=rng(269711);
 const noise=Float32Array.from({length:4096},()=>seed()-.5);
 const n=(x,y)=>noise[(x&63)+64*(y&63)];
 const wave=Float32Array.from({length:128},(_,x)=>Math.sin(x*.19)+.6*Math.sin(x*.39));
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const flea=n(x,y)*16,blotch=n(x>>3,y>>3)*5+n(x>>2,y>>2)*4;
  const lane=(x+1)%10,r=y%10,board=n(y>>4,x>>5)*4;
  const ring=n((x>>2),y+Math.floor(wave[x]*.5))*12+wave[x]*1.7;
  const line=n(x,Math.floor(y/9))*17+wave[y]*2;
  const rust=(y<16?(16-y)*1.74:0)+Math.max(0,n(x,19))*(128-y)*.34;
  const seam=(x+(y>>3)%2*13)%26;
  const window=138+75*y/128+wave[x]*6+wave[y]*3+(x>19&&x<39?20:0)+(x<7||x>119?-35:0)
    -(y<13?34:0)-(y>87-.43*x&&y<102-.43*x?12:0);
  // UV origin at the foot of the facade. Padded tile boundaries limit
  // cross-colour between materials at oblique viewing angles.
  const tone=[
   218+ring+board+n(y/10|0,3)*16+(r===0?-79:r===1?-31:r<5?2:23-r*2),
   230+ring*.45+n(y>>3,0)*12+(y%8===0?-50:y%8===1?10:0),
   219+blotch+n(seam>>4,y>>3)*14+(seam===0||!(y%8)?-46:seam===1||y%8===1?12:0),
   211+line+n(x/11|0,14)*33+(x%11===0?-67:x%11===1?16:0)-rust,
   220+line*.33+(lane===0?-49:lane<3?-17:lane<7?6:lane===7?30:-9)-rust,
   222+line*.32+([14,21,17,5,-12,-23,-10,2][x%8])+(y===31||y===96?-25:0),
   window,
   212+blotch*2+flea+n(x>>1,y>>1)*27+n((x+(y>>4)%2*15)>>5,y>>4)*29-
    (y%16===0||(x+(y>>4)%2*15)%32===0?38:0)
  ];
  for(let i=0;i<8;i++){
   const k=4*((i>>2)*65536+(i&3)*128+x+y*512);
   const v=Math.max(10,Math.min(255,tone[i]+flea*(i===6?.2:.81)));
   bytes[k]=v;bytes[k+1]=v;bytes[k+2]=v;bytes[k+3]=255
  }
 }
 pixels=bytes;
 return bytes
}

// The atlas uses neutral tones, multiplied by site-specific paint.
export function skin(S,type,a,c,d,e,tint,shade=1,flip=false){
 let A=surfaces.get(S);
 if(!A){A=new Batch();surfaces.set(S,A)}
 const x=(type&3)*128,y=(type>>2)*128;
 // Type 8 is a smooth painted plaster face. Sample one neutral original
 // atlas texel, so the existing indexed quads, atlas and draw are unchanged.
 const uv=type===8?[192.5/512,49.5/256,192.5/512,49.5/256]:[(x+(flip?125:2))/512,(y+2)/256,(x+(flip?2:125))/512,(y+125)/256];
 A.quad(a,c,d,e,tint,uv,null,shade)
}
export function finishStreet(S,g,world){
 const A=surfaces.get(S);if(!A)return;
 const t=new DataTexture(grain(),512,256);
 t.colorSpace=SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=2;
 t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.needsUpdate=true;
 const m=world.mats.solid.clone();m.userData.local=true;m.map=t;
 const mesh=A.emit(g,m,false);mesh.name='Gorkogo surfaces';
 surfaces.delete(S)
}

export function boards(S,p,type,w,y,h,f,tint,dy=2.73){
 const n=Math.max(1,Math.ceil(w/(type===3?2.16:type===2?3.46:4.08)));
 const rows=Math.max(1,Math.round((h-y)/dy));
 for(let j=0;j<rows;j++){
  const lo=y+j*(h-y)/rows,hi=y+(j+1)*(h-y)/rows;
  for(let i=0;i<n;i++){
   const l=w*(i/n-.5),r=l+w/n;
   skin(S,type,at(p,l,lo,f),at(p,r,lo,f),at(p,r,hi,f),at(p,l,hi,f),tint,j===0?.85:1,!!(i%2))
  }
 }
}

const iron=0x494848,glass=0x7491a0;
export function glazing(S,p,x,h,w,l,seed){
 const a=x-w/2,c=x+w/2,H=h+l-.027;
 const pt=(d,y)=>at(p,d,y,-.149);
 skin(S,6,pt(a,h),pt(c,h),pt(c,H),pt(a,H),seed%3===0?0x8597a1:seed%4===0?0x72838a:glass,.72,!!(seed&1));
 // The reveal is folded underneath the frame. Narrow curtains differ
 // in width even on houses with identical window spacing.
 if(!(seed%3)){
  const s=seed%2?1:-1,d=x+s*(w/2-.012),v=(u,y)=>at(p,u,y,-.153);
  S.quad(v(d,h),v(d-s*w*.27,h),v(d-s*w*.16,H),v(d,H),seed%5?0xaca89c:0xbdb6ad)
 }
 const ledge=(u,k)=>at(p,x+u*(w*.5+.147),h-.084-.032*k,-.186-.159*k);
 S.quad(ledge(-1,0),ledge(1,0),ledge(1,1),ledge(-1,1),seed%3?0xaba9a0:0xbdb7a5)
}
export function eave(S,p,w,H,tint,gutter,seed){
 const edge=w*.5,fascia=0x6a5747;
 // Underside and fascia share the actual street eave and corner.
 const P=(d,y,f)=>at(p,d,y,f);
 S.quad(P(-edge,H-.225,-.275),P(edge,H-.225,-.275),P(edge,H-.225,0),P(-edge,H-.225,0),fascia);
 S.quad(P(-edge,H-.225,-.276),P(edge,H-.225,-.276),P(edge,H-.079,-.276),P(-edge,H-.079,-.276),tint);
 const n=Math.ceil(w/.89);
 for(let i=0;i<n;i++){
  const x=w*((i+.5)/n-.5);
  S.quad(P(x-.052,H-.344,-.048),P(x+.052,H-.344,-.048),P(x+.052,H-.224,-.269),P(x-.052,H-.224,-.269),0x6b513d)
 }
 if(!gutter)return;
 const x=(seed%2?-1:1)*(edge-.307),color=seed%3?0x898781:0x606669;
 // Half-round trough and shoe. Visual fittings project by under 30 cm.
 const drop=(h,f)=>P(x,h,f);
 for(let i=0;i<4;i++){
  const section=(k,u)=>P(u,H-.131-.078*Math.sin(k*Math.PI/4),-.324+.078*Math.cos(k*Math.PI/4));
  S.quad(section(i,-edge),section(i,edge),section(i+1,edge),section(i+1,-edge),color)
 }
 const pts=[drop(H-.159,-.324),drop(H-.434,-.156),drop(.473,-.156),drop(.299,-.302)];
 for(let i=1;i<pts.length;i++)S.rod(pts[i-1],pts[i],.054,color,6);
 for(let j=.61;j<H-.271;j+=1.72)S.rod(drop(j,-.156),drop(j+.041,-.156),.066,iron,6)
}

// Small bars, wind braces, straps and ribbed porcelain caps on the
// existing utility line. No new crossings, visitors or overhead lights.
export function fittings(S,p,off,bar,width,wood){
 const P=(d,h,f=0)=>at(p,d+off*h/(bar+.62),h,f);
 const tint=wood?0x6b5c4a:0xa7a59a;
 for(const s of [-1,1]){
  const a=P(.08*s,bar-.66,-.061),z=at(p,off+s*width*.87,bar+.011,-.061);
  S.rod(a,z,.022,iron,4);
  const x=off+s*width;
  for(let i=0;i<3;i++)S.rod(at(p,x,bar+.128+i*.062),at(p,x,bar+.16+i*.062),.088,0xdedbc9,4,.067)
 }
 for(const h of [1.01,1.22,bar-1.11,bar-.51]){
  const r=h<2?.169:.127;
  S.rod(P(0,h),P(0,h+.062),r,h<2?0x65594d:iron,5)
 }
 for(let j=0;j<7;j++){
  const edge=(u,h)=>{
   const a=u*Math.PI*2/7,r=.162-.047*h/bar;
   return P(Math.cos(a)*r,h,Math.sin(a)*r)
  };
  skin(S,wood?3:7,edge(j,-.11),edge(j+1,-.11),edge(j+1,1.12),edge(j,1.12),tint,.56)
 }
}
// Profiled leaves are joined to actual fence end points. Roll the ribs
// around a shallow folded seam and expose the galvanised top return.
export function sheetMetal(S,p,paint,top,seed,green=false,gate=false){
 const v=(u,h,f=.017)=>p(u,h,f),m=seed%3===0;
 if(green)skin(S,4,v(0,top),v(0,-.157),v(1,-.157),v(1,top),paint,.91);
 else skin(S,4,v(0,-.176),v(1,-.176),v(1,top),v(0,top),paint,.81,m);
 const shade=gate?0x2d3940:green?0x35544a:0x5d6366;
 const low=top-.074;
 S.quad(v(0,top,.048),v(1,top,.048),v(1,top,-.044),v(0,top,-.044),0x9a9b91);
 S.quad(v(0,low,.047),v(1,low,.047),v(1,top,.047),v(0,top,.047),shade);
 if(!green){
  for(const a of [0,.5]){
   const pt=(d,h,f)=>v(a+d,h,f);
   S.quad(pt(0,-.058,.019),pt(.026,-.058,.052),pt(.026,low,.052),pt(0,low,.019),shade);
   S.quad(pt(.026,-.058,.052),pt(.037,-.058,.02),pt(.037,low,.02),pt(.026,low,.052),paint)
  }
 }
 if(gate){
  for(const u of [.012,.971]){
   S.quad(v(u,-.151,.074),v(u+.023,-.151,.074),v(u+.023,top,.074),v(u,top,.074),shade);
   for(const h of [.31,top-.315])S.quad(v(u-.029,h,.089),v(u+.055,h,.089),v(u+.055,h+.061,.089),v(u-.029,h+.061,.089),0x292f32)
  }
  S.quad(v(.043,.11,.055),v(.96,top-.189,.055),v(.96,top-.115,.055),v(.043,.18,.055),shade);
  S.quad(v(.053,.761,.096),v(.136,.761,.096),v(.136,.853,.096),v(.053,.853,.096),0x3e3a36)
 }
}

export function pier(S,p,x,h,w=.344){
 const out=w*.5+.008,l=x-w*.5,r=x+w*.5;
 skin(S,7,p(l,-.094,out),p(r,-.094,out),p(r,h,out),p(l,h,out),0xb6ab99,.83);
 for(const side of [-1,1]){
  const X=x+out*side;
  skin(S,7,p(X,-.094,-out),p(X,-.094,out),p(X,h,out),p(X,h,-out),0xa39585,.81)
 }
}

export function planks(S,p,w,h,paint,random,round=false){
 const n=Math.ceil(w/.167);
 for(let i=0;i<n;i++){
  const l=w*(i/n-.5),r=l+w*.855/n,H=h+.067*random();
  const t=(x,y,f)=>p(x+(y+.07)*.012*Math.cos(i*13.72),y,f);
  if(round){
   // Cut the rounded shoulders from the existing flat top; peak H and
   // the RNG call above stay exact. Four short original arc facets;
   // only the existing high/mid detail path emits the top returns.
   const radius=Math.min(.075,(r-l)*.49),y=H-radius;
   const c=t(l,-.07,.053),d=t(r,-.07,.053),e=t(r,y,.053),f=t(l,y,.053);
   S.quad(c,d,e,f,paint,undefined,null,.79+.21*Math.sin(i*12.566+.491*i)**2);
   const normal=S.nor.slice(-3),mid=(l+r)*.5,center=t(mid,y,.053);
   const arc=(k,z)=>t(mid+(r-l)*.5*Math.cos(k*Math.PI/4),y+radius*Math.sin(k*Math.PI/4),z);
   for(let k=0;k<4;k++){
    S.tri(center,arc(k,.053),arc(k+1,.053),paint,undefined,normal);
    if(desktopTier<2)S.quad(arc(k,.053),arc(k+1,.053),arc(k+1,-.018),arc(k,-.018),0xb39779)
   }
   S.quad(d,t(r,-.07,-.018),t(r,y,-.018),e,0x514839);
   continue
  }
  const c=t(l,-.07,.053),d=t(r,-.07,.053),e=t(r,H,.053),f=t(l,H,.053);
  S.quad(c,d,e,f,paint,undefined,null,.79+.21*Math.sin(i*12.566+.491*i)**2);
  S.quad(d,t(r,-.07,-.018),t(r,H,-.018),e,0x514839);
  if(desktopTier<2)S.quad(e,f,t(l,H,-.018),t(r,H,-.018),0xb39779)
 }
}
// Sparse little plant communities on the dry verge. Positions and
// spacing taper around the known entrances. Reuse the S286 leaf cards.
export function verges(world,b,leaves,road,bush,place){
 const winter=world.winter,S=b.solid,r=rng(266611);
 const light=world.mobile||desktopTier>=2,clusters=[
  [8,17,-4.71,.31],[21,26,-5.27,.53],[32,47,-5.5,.4],[43,51,3.98,.25],[53,63,-4.96,.28],
  [67,73,4.14,.26],[83,93,-4.78,.41],[97,109,-5.91,.54],[112,122,5.13,.34],
  [126,145,-6.58,.44],[135,147,4.76,.49],[149,161,4.7,.34],[161,171,-5.53,.39],
  [179,189,4.18,.27],[191,208,-5.54,.48],[202,221,4.04,.34],[219,233,-5.52,.46],
  [226,238,4.13,.31],[251,257,-4.11,.32],[249,263,4.21,.34],[269,276,-4.71,.43],
  [274,291,5.37,.64],[294,305,-4.73,.45],[307,317,4.72,.53],[312,321,-5.11,.3],
  [324,335,-5.21,.56],[341,355,4.09,.39],[349,372,-4.67,.67],[365,379,4.06,.43],
  [379,403,-5.53,.63],[387,409,4.34,.66],[411,421,-6.62,.65],[421,449,-5.52,.46],
  [432,457,5.03,.37],[457,491,-6.74,.61],[457,471,5.3,.57],[491,500,5.44,.36],
  [498,527,-6.07,.62],[529,542,-6.84,.68],[556,566,8.34,.4]
 ];
 const plant=(q,h,k,large)=>{
  const y=large?.087:.054;
  if(!winter)bush({herb:leaves},at(q,0,-y),h,k,r,false);
  else if(large&&(!light||r()<.32)){
   const v=at(q,0,-.074);
   for(let j=0;j<4;j++){
    const x=r()*.39-.19,u=r()*.45-.23;
    S.tri(v,at(q,x-.015,h*.71,u),at(q,x+.016,h*.71,u+.034),0x6a5a44)
   }
  }
 };
 for(const [a,c,d,k] of clusters){
  for(let m=a;m<c;m+=(light?.87:.431)+.65*r()){
   const h=(.57+r()*.62)*k;
   const q=road(m,d+.42*r()-.21);
   plant(q,h,Math.floor(r()*5),h>.39);
   if(!winter&&!light&&r()<.47){
    const t=road(m+.26,d*.55+Math.sign(d)*1.78);
    plant(t,.19+r()*.18,5,false)
   }
  }
 }
 for(const [m,d,k,h] of [
  [15,-7.42,5,1.08],[42,-6.64,6,1.24],[69,-5.72,4,.72],[109,-10.51,7,1.23],
  [114,10.48,5,1.36],[122,8.35,6,1.09],[128,7.86,8,1.02],[139,-10.63,8,1.31],[173,-10.68,6,1.46],[196,6.11,4,1.56],
  [211,7.31,7,1.72],[230,7.25,9,1.89],[242,-11.41,7,1],[271,-8.25,7,1.28],
  [293,7.91,7,1.74],[311,-8.04,6,1.3],[337,-9.41,7,1.28],[355,-7.27,11,1.34],
  [368,6.81,10,1.74],[382,-8.06,9,1.47],[396,7.36,8,1.67],[405,-9.14,10,1.33],
  [429,-9.51,9,1.34],[447,8.42,7,1.21],[463,-8.42,9,1.01],[480,10.43,7,.83],
  [501,-10.76,9,1.1],[518,9.42,8,.78],[538,9.08,6,.72],[512,-7.91,8,.77],[545,-9.62,6,.81]
 ]){
  for(let i=0;i<k;i+=light?2:1){
   const t=road(m+.58*i,d+.91*r()-.53);
   plant(t,h*(.47+.61*r()),i%5,true)
  }
 }
 // 2026 views at 104.882559 and 104.882986 now cover the gap.
 // One previously missing concrete pole and the re-sited first approximation
 // join the older second pole on the wooded side.
 // The adjacent old wooden support does not invent an additional feeder.
 const old=road(438,-5.9),M=b.metal;
 M.rod(at(old,0,-.21),at(old,0,7.43),.143,0x725f50,7,.087);
 for(const h of [.26,.51,5.22,5.35])M.rod(at(old,0,h),at(old,0,h+.066),.15,0x4e4b42,6,.145);
 let last;
 for(const [m,d,concrete] of [[441.5,-4.65,true],[478.2,-4.75,true],[520,-5.77,true]]){
  const q=road(m,d),M=b.metal;
  M.contact?.circle(...at(q,0,-.16),.15,7.88,'gorkogo-coast-pole');
  M.rod(at(q,0,-.34),at(q,0,7.69),.147,concrete?0xada99d:0x776553,concrete?4:7,.087);
  M.box(q,0,7.14,0,1.56,.117,.123,iron);
  fittings(S,q,0,7.14,.67,!concrete);
  for(const s of [-1,1]){
   const end=at(q,.67*s,7.412);
   M.rod(at(q,.67*s,7.16),end,.041,iron,4);
   if(last){
    const from=at(last,.67*s,7.412);
    const line=t=>from.map((x,j)=>x+(end[j]-x)*t-(j===1?2.54*t*(1-t):0));
    for(let i=0;i<7;i++)M.rod(line(i/7),line((i+1)/7),.018,iron,3)
   }
  }
  last=q
 }
 // Sand, loose stones and short grass around the edge of the hotel
 // parking shelf. Keep the gaps to both paths, the marked trees and P.
 const centre=world.contactGround(23070,34325,world.route.past(23070,34325))+.186;
 for(const [a,c] of [[[15,46.84],[28,46.1]],[[28,46.1],[39.8,44.84]],[[39.8,44.84],[51,43.53]],
  [[51.3,43.5],[65,44.4]],[[65,44.4],[71.95,43.63]],[[76.46,38.74],[79.74,33.91]],[[81.81,30.56],[84.16,24.06]]]){
  const X=c[0]-a[0],Z=c[1]-a[1],L=Math.hypot(X,Z),n=Math.ceil(L/.74);
  const pos=(u,k)=>{
   const x=a[0]+u*X-k*Z/L,z=a[1]+u*Z+k*X/L;
   return [23000+x,centre+.0023*(34-z)-.00031*(x-60)+.011,34300+z]
  };
  for(let j=0;j<n;j++){
   const k=r()*.19+.16,u=(j+.21+r()*.58)/n;
   S.tri(pos(j/n,-.09),pos(u,-k),pos((j+1)/n,-.087),winter?0xcad3da:0x73695c);
   if(j%3===0){
    const [x,y,z]=pos(u,.29+r()*.36),t=place(x,z);
    if(k>.21&&t.y>y-.76)plant(t,r()*.51+.33,j%5,true)
   }
  }
 }
}
