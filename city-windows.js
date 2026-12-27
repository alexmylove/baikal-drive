import {at} from './mesh.js';
import {band,tint} from './city-parts.js';
// Crops of the existing local atlas are inset between new masonry reveals.
// Windows use their own UVs so the size of the block need not dictate the bays.
const cuts={
 // material, centres along the first row, row centres, width and height in atlas units
 antique:['old',[51,128,205],[56,145,229],32,39],
 arch:['old',[51,128,205],[45,134,218],59,69],
 bay:['old',[306,387,467],[49,143,224],34,52],
 frame:['old',[566,646,726],[52,147,225],31,50],
 rus:['old',[51,128,205],[307,389,473],38,54],
 flat:['old',[306,387,467],[310,394,481],30,47],
 carving:['old',[566,646,726],[304,391,475],69,84],
 chocolate:['wood',[48,130,213],[43,127,212],61,71],
 siberian:['wood',[303,386,469],[44,128,211],56,80],
 izba:['wood',[562,643,725],[43,125,211],59,77],
 villa:['wood',[48,131,213],[302,383,467],55,67],
 new:['wood',[304,386,469],[301,383,466],51,65],
 brick:['wood',[560,643,725],[300,383,466],48,63]
};
export function pane(b,p,x,y,z,w,h,type,variant=0,shade=1){
 const [sheet,xs,ys,sw,sh]=cuts[type];
 const u=xs[variant%3],v=ys[Math.floor(variant/3)%3];
 band(b[sheet],p,x,y,z,w,h,tint(0xffffff,shade),[(u-sw*.5)/770,1-(v+sh*.5)/513,(u+sw*.5)/770,1-(v-sh*.5)/513],.9)
}
export function ogee(B,p,x,y,z,rx,ry,rim,cl,count=14,bands=false){
 for(let k=0;k<count;k++){
  const t=k*Math.PI/count,u=(k+1)*Math.PI/count;
  const point=(a,s)=>at(p,x+(rx+s)*Math.cos(a),y+(ry+s)*Math.sin(a),z);
  B.quad(point(t,0),point(t,rim),point(u,rim),point(u,0),bands&&k%2?tint(cl,.8):cl)
 }
}
export function moulding(b,p,x,y,z,w,h,color,curve=0){
 const y0=y+h-curve;
 for(const k of [-1,1])b.solid.box(p,x+k*(w*.5+.057),y,z,.133,h-curve+.022,.133,color);
 if(curve){
  ogee(b.solid,p,x,y0,z-.062,w*.5,curve,.127,color,14,true);
  b.solid.box(p,x,y0+curve-.047,z-.09,.213,.26,.18,color)
 }else b.solid.box(p,x,y0,z,w+.32,.114,.14,color)
}
export function windowBay(b,p,x,y,z,w,h,style,variant,trim,grand,shadow=1){
 const arch=style==='arch'||style==='rus',depth=z-.028;
 const S=b.solid;
 if(grand&&arch){
  // Rounded fanlight with a projecting archivolt. Split uv into vertical
  // strips to retain the wall behind the haunches of the arch.
  const r=w*.493,ch=Math.min(r,h*.265),dy=h-ch,yy=y+dy;
  const c=[0x4b606c,0x40525e,0x384957,0x5e7181][variant%4];
  band(b.glass,p,x,y,depth,w,dy+.012,c,undefined,.62);
  for(let k=0;k<12;k++){
   let a=k*Math.PI/12,t=(k+1)*Math.PI/12;
   const edge=u=>at(p,x+r*Math.cos(u),yy+ch*Math.sin(u),depth);
   b.glass.tri(at(p,x,yy,depth),edge(a),edge(t),c,undefined,[-p.fx,0,-p.fz]);
   if(k%2===0&&k)b.solid.rod(at(p,x,yy,depth-.016),edge(a),.019,0x493b32,4)
  }
  pane(b,p,x,y+.015,depth-.006,w*.945,dy-.05,'flat',variant,shadow*.69);
  band(S,p,x,yy-.075,depth-.021,w,.092,0x493c34);
  moulding(b,p,x,y,z-.077,w,h,trim,ch)
 }else{
  pane(b,p,x,y,depth,w,h,style,variant,shadow);
  if(grand)moulding(b,p,x,y,z-.078,w,h,trim)
 }
 if(grand){
  S.box(p,x,y-.125,z-.103,w+.356,.126,.315,trim);
  if(!arch){
   S.box(p,x,y+h+.13,z-.156,w+.463,.107,.368,trim);
   for(let k of [-1,1])S.box(p,x+w*.492*k,y+h-.115,z-.142,.19,.261,.185,tint(trim,.89))
  }
 }else band(S,p,x,y-.065,z-.075,w+.15,.085,trim)
}
export function pediment(b,p,x,y,z,w,rise,fill,trim,round=false){
 const S=b.solid;
 S.tri(at(p,x-w*.5,y,z),at(p,x+w*.5,y,z),at(p,x,y+rise,z),fill,undefined,[-p.fx,0,-p.fz]);
 S.box(p,x,y-.09,z,w+.14,.12,.233,trim);
 for(let k of [-1,1]){
  const l=at(p,x+w*.504*k,y-.02,z-.072),m=at(p,x,y+rise,z-.072);
  S.rod(l,m,Math.min(.143,w*.041),trim,5)
 }
 if(round){
  const r=rise*.178;S.rod(at(p,x,y+rise*.35,z+.045),at(p,x,y+rise*.35,z-.112),r*1.35,trim,14);
  b.glass.rod(at(p,x,y+rise*.35,z-.11),at(p,x,y+rise*.35,z-.141),r,0x3e4448,14)
 }
}
export function balcony(b,p,x,y,z,w,closed=false,stone=0xcfc4ae){
 const I=b.metal,s=0x323331;
 b.solid.box(p,x,y-.18,z-.48,w+.21,.196,1.08,stone);
 if(closed){
  b.glass.box(p,x,y,z-.48,w,2.52,.98,0x39464d);
  for(let k=0;k<=5;k++)band(I,p,x+w*(k/5-.5),y,z-.99,.052,2.56,s);
  for(let h of [.88,2.37,2.51])I.box(p,x,y+h,z-.48,w+.1,.061,1.05,s);
  band(b.solid,p,x,y,z-.997,w,.817,0x787777);
  return
 }
 for(let h of [.11,.68,.961]){
  I.box(p,x,y+h,z-.974,w,.047,.052,s);
  for(let k of [-1,1])I.box(p,x+k*w*.5,y+h,z-.48,.04,.053,1,s)
 }
 const n=Math.max(9,Math.ceil(w/.167));
 for(let k=0;k<=n;k++){
  let u=x+w*(k/n-.5);
  band(I,p,u,y,z-.989,k%4?.025:.043,.995,s);
  if(k%2&&k<n)for(let f of [-1,1])I.rod(at(p,u,y+.21,z-.99),at(p,u+f*.115,y+.44,z-.99),.012,s,3)
 }
 for(let k of [-1,1])for(let t of [.22,.48,.74])I.box(p,x+k*w*.5,y,z-t,.028,.97,.028,s)
}
export function shop(b,p,x,y,z,w,h,v,door=false,c=0x373f43){
 const g=0x293841,ink=0x202c32;
 b.glass.box(p,x,y,z-.055,w,h,.12,g);
 const n=Math.max(2,Math.round(w/1.26));
 for(let j=0;j<n;j++){
  const u=x+w*((j+.5)/n-.5),pitch=w/n;
  band(b.glass,p,u,y+.068,z-.123,pitch-.069,h-.156,[0x485b65,0x35444a,0x32424e,0x526372][(j+v)%4],undefined,.41);
  if(!door&&w>2){
   // A shadowed display case, cooler transom and the shop's opaque kick plate.
   pane(b,p,u,y+.111,z-.127,pitch-.07,h*.73,v%2?'flat':'brick',v+j,.29);
   band(b.glass,p,u,y+h*.813,z-.136,pitch-.094,h*.143,0x596572);
   band(b.solid,p,u,y+.15,z-.135,pitch-.067,h*.24,0x30414b);
   for(let t=0;t<3;t++){
    const u1=u+(t-1)*pitch*.265;
    band(b.solid,p,u1,y+.22,z-.14,.18+.12*(j%2),.36+(v+t)%4*.099,[0xab8b78,0x556460,0x817566][(v+t)%3])
   }
  }
  if(j===0&&door)b.metal.box(p,u+w*.16,y+.85,z-.19,.032,.47,.063,0xd9cfaf);
  if(j%2===0)band(b.solid,p,u,y+h-.24,z-.145,pitch*.442,.038,0xd0bfa1)
 }
 for(let j=0;j<=n;j++)b.metal.box(p,x+w*(j/n-.5),y,z-.14,.063,h,.089,c);
 for(let v1 of [0,h*.79,h])b.metal.box(p,x,y+v1,z-.14,w+.08,.075,.082,c);
 b.solid.box(p,x,y-.128,z-.12,w+.17,.128,door?.83:.328,0x908780);
 if(door){
  b.metal.box(p,x,y+h+.081,z-.57,w+.52,.102,1.21,c);
  for(let k of [-1,1])b.metal.rod(at(p,x+k*w*.38,y+h+.057,z-1.09),at(p,x+k*w*.38,y+h+.58,z),.023,c,4)
 }
}
