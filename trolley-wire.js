import {clamp,mix,width} from './route.js';
import {sharedLimits,wireLimits,trolleyFrame} from './trolley-line.js';
import {at} from './mesh.js';

// Each shoe follows the very same chord as the copper it touches.
// Contact height includes 9 cm of sag between consecutive suspenders.
const half=.30,step=3.4,pitch=34,wire=0x332c28,rope=0x525150;
const cache=new WeakMap();
function span(r,dir){
 let bag=cache.get(r);if(!bag){bag={};cache.set(r,bag)}
 if(bag[dir])return bag[dir];
 const [lo,hi]=wireLimits(dir),start=Math.floor(lo/step),end=Math.ceil(hi/step),rows=[];
 for(let i=start;i<=end;i++){
  const s=clamp(step*i,lo,hi),f=trolleyFrame(r,s,dir);
  const k=s/pitch-Math.floor(s/pitch),height=5.91-.36*k*(1-k);
  rows.push({s,f,points:[at(f,-half,height),at(f,half,height)]})
 }
 return bag[dir]={start,end,rows}
}
export function linePoint(r,s,dir,side,out){
 const {start,rows}=span(r,dir);
 const i=clamp(Math.floor(s/step)-start,0,rows.length-2);
 const a=rows[i],b=rows[i+1],t=clamp((s-a.s)/(b.s-a.s||1),0,1),k=side<0?0:1;
 const p=a.points[k],q=b.points[k];
 return out.set(mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t))
}
// The return pair turns away from the straight Lenina alignment.
// Fit the cross spans to the actual shoes without moving either wire.
// The two new feet are on the paved outer walk, clear of the merge.
function squareReturnSpan(m,r,s,f){
 const p=r.at(s),w=width(s),knot=at(f,0,6.84);
 const right=at(p,w.r+.92,7.079);
 let left;
 if(s===1326)left=at(p,w.l-.85,7.08);
 else{
  const side=s===1258?r.at(1265.6,-26.91):r.at(1291.7,-16.274);
  left=at(side,0,7.303);
  m.rod(at(side,0,-.343),at(side,0,7.556),.134,0x868986,8,.077);
  m.rod(at(side,0,.117),at(side,0,.638),.144,0x4e5656,7,.139)
 }
 for(const end of [right,left]){
  m.rod(knot,end,.017,rope,4);
  const a=knot.map((v,i)=>v+(end[i]-v)*.761),t=knot.map((v,i)=>v+(end[i]-v)*.775);
  m.rod(a,t,.052,0x494941,5)
 }
}

export function powerLines(b,r,sector){
 if(sector<4||sector>32)return;
 const m=b.metal;
 for(const dir of [-1,1]){
  const {start,rows}=span(r,dir),[lo,hi]=sharedLimits(dir);
  const i0=Math.max(0,Math.floor(sector*250/step)-start);
  for(let i=i0;i<rows.length-1;i++){
   const {s,f,points}=rows[i];
   if(s>=(sector+1)*250)break;
   if(s<sector*250)continue;
   for(let j=0;j<2;j++)m.rod(points[j],rows[i+1].points[j],.0145,wire,4);
   if((i+start)%10)continue;
   const a=at(f,-.753,6.45),z=at(f,.753,6.45);
   m.rod(a,z,.022,rope,5);
   for(let j=0;j<2;j++){
    const side=2*j-1,hook=at(f,side*half,6.433);
    m.rod(hook,points[j],.014,wire,4);
    m.rod(at(f,side*half,6.14),at(f,side*half,6.31),.047,0x43433d,7);
    m.rod(at(f,side*half,5.953,-.15),at(f,side*half,5.953,.15),.032,rope,5);
    m.rod(at(f,0,6.84),at(f,side*.69,6.45),.011,rope,3)
   }
   if(dir<0&&(s===1258||s===1292||s===1326)){
    squareReturnSpan(m,r,s,f)
   }else if(s<lo||s>hi){
    // Off-axis sections are on the connecting streets.
    for(const side of [-1,1]){
     const anchor=at(f,side*10,7.36);
     m.rod(at(f,0,6.84),anchor,.014,rope,4)
    }
   }else m.rod(at(f,0,6.84),at(f,0,7),.018,rope,4)
  }
 }
}
// The suspension needs no extra physics colliders in the traffic lanes.
export function spanWire(b,p,w){
 b.metal.rod(at(p,w.l-.85,7),at(p,w.r+.92,7),.015,rope,4)
}
