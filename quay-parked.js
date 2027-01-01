// Close static cars, written straight into the street batches. The same
// four contact-shadow corners drive TerrainContact's actual parked boxes.
// The numbers below are local model dimensions, not measured vehicle data.
import {axis,at} from './mesh.js';

export function quayCar(b,origin,yaw,grade,bank,style,tint,reg,uv){
 const base=axis(...origin,yaw);
 const P=(d,y,s)=>at(base,d,y+s*grade+d*bank,s);
 const wagon=style===2,suv=style===3,van=style===4,long=wagon||suv||van;
 const L=van?2.36:suv?2.31:wagon?2.23:2.18;
 const W=van?.949:suv?.936:wagon?.876:.887;
 const H=van?2.036:suv?1.82:wagon?1.571:1.482;
 const belt=van?1.126:suv?1.054:wagon?.951:.893;
 const glass=reg%2?0x2d414b:0x344653,black=0x202126,alloy=0x9e9fa0;
 const paint=b.metal,windows=b.glass;
 const ring=(w,h,tail,nose,cut)=>[
  P(-w+cut,h,-tail),P(w-cut,h,-tail),P(w,h,-tail+cut),P(w,h,nose-cut),
  P(w-cut,h,nose),P(-w+cut,h,nose),P(-w,h,nose-cut),P(-w,h,-tail+cut)
 ];
 const band=(a,c,batch,col,shade=1)=>{
  for(let i=0;i<8;i++){const j=(i+1)%8;batch.quad(a[i],a[j],c[j],c[i],col,undefined,undefined,shade)}
 };
 const floor=ring(W*.93,.18,L-.061,L-.056,.164);
 const bumper=ring(W,.407,L,L,.169);
 const sill=ring(W-.024,belt,L-.077,L-.104,.196);
 band(floor,bumper,paint,suv||van?0x4c5051:tint,.36);
 band(bumper,sill,paint,tint,.62);
 const cabinStart=long?L-.16:1.57,cabinEnd=van?1.925:1.28;
 const pillarStart=long?cabinStart-.175:1.116,pillarEnd=van?1.494:.631;
 const sillW=W-.047,roofW=W-(van?.094:.173);
 const mid=ring(sillW,belt+.054,cabinStart,cabinEnd,.123);
 const roof=ring(roofW,H-.056,pillarStart,pillarEnd,.121);
 band(sill,mid,paint,tint);
 band(mid,roof,windows,glass,.6);
 const lid=ring(roofW-.035,H,pillarStart-.035,pillarEnd-.025,.108);
 band(roof,lid,paint,tint);
 paint.quad(lid[0],lid[1],lid[4],lid[5],tint);
 for(const side of [-1,1]){
  const i=side<0?7:2,j=side<0?6:3;
  paint.quad(lid[i],lid[j],lid[side<0?5:4],lid[side<0?0:1],tint,undefined,[0,1,0]);
  const pillar=(bottom,top,w,col)=>{
   const A=(z,y,d)=>P(side*(d+.013),y,z);
   paint.quad(A(bottom-w,belt+.054,sillW),A(bottom+w,belt+.054,sillW),
    A(top+w,H-.056,roofW),A(top-w,H-.056,roofW),col);
  };
  pillar(-cabinStart+.146,-pillarStart+.146,.061,tint);
  pillar(cabinEnd-.133,pillarEnd-.133,.045,tint);
  pillar(-.285,-.294,.052,black);
  if(long)pillar(-1.22,-1.156,.044,black);
  for(const z of [-1.254,.054]){
   const y=belt-.121;
   paint.quad(P(side*W,y,z),P(side*W,y,z+.189),P(side*W,y+.033,z+.189),P(side*W,y+.033,z),alloy);
  }
  for(const nose of [-1,1]){
   const r=van||suv?.352:.312,z=nose*L*.625;
   const face=(angle,d,radius)=>P(side*d,r+.004+Math.sin(angle)*radius,z+Math.cos(angle)*radius);
   const count=10;
   for(let k=0;k<count;k++){
    const a=2*Math.PI*k/count,c=2*Math.PI*(k+1)/count;
    const A=face(a,W+.015,r),B=face(c,W+.015,r),C=face(c,W+.021,r*.61),D=face(a,W+.021,r*.61);
    paint.quad(A,B,C,D,black);
    paint.tri(D,C,P(side*(W+.026),r+.004,z),k%2?alloy:0x686b72,undefined,[side*base.rx,0,side*base.rz]);
    if(k>=count/2)paint.quad(A,B,face(c,W-.19,r),face(a,W-.19,r),0x19191b);
   }
  }
 }
 for(const nose of [-1,1]){
  const y=belt-.248;
  const panel=(x,h,w,t,col,id)=>{
   const F=(d,height)=>P(x+d,height,nose*(L+.015-(height-.407)*(nose<0?.075:.1)/(belt-.407)));
   const a=F(-w*.5,h),z=F(w*.5,h),c=F(w*.5,h+t),f=F(-w*.5,h+t);
   if(id)b.paper.quad(a,z,c,f,0xffffff,uv(id));else paint.quad(a,z,c,f,col)
  };
  for(const k of [-1,1])panel(k*(W-.348),y,.301,.127,nose<0?0xb1242a:0xcad3d6);
  if(nose>0)panel(0,y-.06,.819,.18,black);
  panel(0,nose<0?y-.137:.441,.489,.108,0,'reg'+reg)
 }
 if(suv||wagon)for(const d of [-.51,.51])paint.rod(P(d,H+.048,-1.69),P(d,H+.048,.53),.046,0x35383a,4);
 const shade=(x,z)=>P(x*W*1.49,.018,z*L*1.216);
 b.shade.quad(shade(-1,-1),shade(1,-1),shade(1,1),shade(-1,1),0xffffff);
 b.quayRoofs.push(origin[1]+H)
}
