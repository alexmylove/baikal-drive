// Local building coordinates are right, above grade, toward the back of a facade.
import {axis,at,normal,boardTexture,roadSign} from './mesh.js';
import * as T from 'three';
export const frame=(base,d=0,h=0,v=0,turn=0)=>axis(...at(base,d,h,v),base.h+turn);
export const half=Math.PI*.5;
export const tint=(c,strength)=>new T.Color(c).multiplyScalar(strength);
export function band(b,p,x,y,z,w,h,color,uvw=[0,0,1,1],shade=1){
 const l=x-w*.5,r=x+w*.5;
 b.quad(at(p,l,y,z),at(p,r,y,z),at(p,r,y+h,z),at(p,l,y+h,z),color,uvw,null,shade)
}
// Relief fixed to a masonry wall. The wall closes the rear face. Retain the
// exact collision primitive and the visible returns, including a sill's soffit.
// mask bits: 1 right, 2 left, 4 top, 8 bottom. No mask omits the front.
export function relief(b,p,x,y,z,w,h,d,c,mask=15){
 b.contact?.column(p,x,y,z,w,h,d);
 if(!mask)return band(b,p,x,y,z-d/2,w,h,c,undefined,.8);
 const l=x-w*.5,r=x+w*.5,f=z-d*.5,t=z+d*.5;
 const a=at(p,l,y,f),v=at(p,r,y,f),A=at(p,l,y+h,f),V=at(p,r,y+h,f);
 const q=at(p,l,y,t),s=at(p,r,y,t),Q=at(p,l,y+h,t),P=at(p,r,y+h,t);
 b.quad(a,v,V,A,c,undefined,null,.8);
 if(mask&1)b.quad(v,s,P,V,c,undefined,null,.8);
 if(mask&2)b.quad(q,a,A,Q,c,undefined,null,.8);
 if(mask&4)b.quad(Q,A,V,P,c);
 if(mask&8)b.quad(q,s,v,a,c)
}
export function sign(g,p,d,h,v,w,H,words,ink='#f6eddc',bg='',font='700 91px Arial',track=0){
 const W=Math.min(1536,Math.ceil(w/H*128)),tex=boardTexture(W,128,(ctx,W,Y)=>{
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,W,Y)}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=font;
  ctx.letterSpacing=track+'px';ctx.fillStyle=ink;
  if(!bg){ctx.shadowColor='rgba(12,18,24,0.68)';ctx.shadowOffsetX=3;ctx.shadowOffsetY=3;ctx.shadowBlur=3}
  ctx.fillText(words,W/2,Y*.55,W*.96);
 });
 const obj=roadSign(g,p,d,h,v,w,H,tex);
 obj.material.side=T.FrontSide;
 return obj
}
export function pin(w,g,id,label,s,p,d,h,v){
 const target=new T.Vector3(...at(p,d,h,v));
 // Keep pins independent of geometry streaming and avoid toggling whole streets.
 if(!w.poi.has(id))w.poi.set(id,{target,label,s,id,g:{visible:true,userData:{}}})
}
export function post(b,p,x,y,v,h,shade=0x323535,r=.053){
 b.metal.rod(at(p,x,y,v),at(p,x,y+h,v),r,shade,7,r*.77);
 b.metal.rod(at(p,x,y,v),at(p,x,y+h*.16,v),r*1.7,shade,7,r*1.65)
}
export function ball(B,p,x,y,v,r,col,segments=8,trimPoles=false){
 const a=(i,j)=>{let r1=r*Math.sin(i*Math.PI/6),t=j*Math.PI*2/segments;return at(p,x+r1*Math.cos(t),y+r*Math.cos(i*Math.PI/6),v+r1*Math.sin(t))};
 for(let i=0;i<6;i++)for(let j=0;j<segments;j++){
   let l=i+1,m=j+1;
   let A=a(i,j),B0=a(l,j),C=a(l,m),D=a(i,m);
   // At either pole the last triangle collapses to a line. Keep the
   // original winding, UVs and normal of the visible hemisphere.
   if(trimPoles&&(i===0||i===5)){
    const pts=i===5?[D,A,B0]:[A,B0,C];
    B.tri(...pts,col,[0,0,1,0,1,1],normal(...pts))
   }else if(i===5)B.quad(D,A,B0,C,col);else B.quad(A,B0,C,D,col)
 }
}
export function steps(b,p,x,y,v,w,run,rise,count,winter=false){
 const h=rise/count,a=run/count;
 for(let j=0;j<count;j++){
  const z=v+(j+.5)*a;
  const start=b.solid.idx.length;
  b.solid.box(p,x,y-.25,z,w,.25+(j+1)*h,a+.009,winter?0xc1c4c6:j%2?0xa9a39c:0xafa8a5);
  // Batch.box emits the tread first. Its risers and underside must
  // never create an alternate surface beneath a staircase.
  b.solid.contact?.stepTop(b.solid,start);
  // Only the two vertical faces crossing the flight are risers. Keep
  // horizontal collision clearance without inflating their top edges.
  if(.25+(j+1)*h>=1.459){
   const risers=b.solid.risers??=new Set();
   for(const k of [6,9,18,21])risers.add(start+k)
  }
  b.solid.box(p,x,y+(j+1)*h-.047,z-a*.48,w,.048,a*.11,winter?0xf0f0f3:0xd9d3c8)
 }
}
// A ribbon paralleled by its two metal caps, used on sloped stair parapets.
export function ribbon(B,p,x,y,z,u,H,v,width,height,color){
 const L=Math.hypot(u-x,v-z)||.01,a=(z-v)*width*.5/L,c=(u-x)*width*.5/L;
 const corners=[[x-a,y,z-c],[x+a,y,z+c],[u+a,H,v+c],[u-a,H,v-c]],lo=[],hi=[];
 for(const [d,h,s] of corners){lo.push(at(p,d,h,s));hi.push(at(p,d,h+height,s))}
 for(let i=0;i<4;i++){let j=(i+1)%4;B.quad(lo[i],lo[j],hi[j],hi[i],color)}
 B.quad(...hi.slice().reverse(),color,[0,0,L,width],[0,1,0])
}
