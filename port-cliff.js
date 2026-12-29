// The road turns inland after the wheel. The perpendicular to the last
// road.bin sample meets this shoreline on the *negative* side of the axis.
// Horizontal positions are OSM. The cliff profile and bed are estimates.
import {bankLine} from './geo/port-bank.js';

const clamp=x=>Math.max(0,Math.min(1,x));
const rise=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const blend=(a,b,t)=>a+(b-a)*t;
const last=bankLine.length-1;

export function portBank(s){
 let lo=0,hi=last;
 while(hi-lo>1){
  const k=(lo+hi)>>1;
  if(bankLine[k][0]<=s)lo=k;else hi=k
 }
 const [a,x]=bankLine[lo],[b,y]=bankLine[hi];
 return blend(x,y,clamp((s-a)/(b-a)))
}

// Distances along the old transverse axis can be 8x the actual setback
// around the spit. Project to the nearest segment before shaping the cliff.
const spans=bankLine.slice(1).map(([s,d],i)=>{
 const [x,z]=bankLine[i],u=s-x,v=d-z;
 return {x,z,u,v,k:1/(u*u+v*v)}
});
export function portSetback(s,d,bank){
 const signed=bank-d;
 let square=signed*signed;
 for(let i=0;i<spans.length;i++){
  const e=spans[i],a=s-e.x,b=d-e.z;
  if(a<0&&a*a>square)break;
  if(a>e.u&&(a-e.u)**2>square)continue;
  const t=clamp((a*e.u+b*e.v)*e.k);
  square=Math.min(square,(a-t*e.u)**2+(b-t*e.v)**2)
 }
 return Math.sign(signed)*Math.sqrt(square)
}

// The last cliff used to carry grass below water. Tint the existing mesh
// from grey shingle through weathered stone to grass on the dry shelf.
export function portTone(c,s,d,h){
 const grit=.5+.25*Math.sin(1.46*s+.32*d)+.2*Math.cos(.58*s-.89*d);
 const t=rise(s,72300,72322)*(1-rise(h,1.52+grit,4.87+1.66*grit));
 const l=(.64+.57*grit)*(.65+.35*rise(h,-5,1.2));
 const shingle=rise(s,72510,72529)*(1-rise(s,72571,72582))*rise(h,-.48,.06);
 c.r=blend(c.r,l*(1.19-.523*shingle),t);c.g=blend(c.g,l*(.799+.061*shingle),t);
 c.b=blend(c.b,l*(1.314+.405*shingle),t)
}

export function portGround(s,d,bank,land){
 const gap=portSetback(s,d,bank);
 // Steps OSM 302910883 in the local tangent frame. The old shelf
 // remained dead level for the full 40.88 m. Cut only the dry hillside
 // below the access, leaving the level of the terminal road untouched.
 if(gap>0&&s>72488&&s<72578&&d> -295&&d< -215){
  const x=s-72507.825,z=d+274.277;
  const along=x*.841883+z*.539690,side=z*.841883-x*.539690;
  // Protect both the mapped house pad to the east and the 7.224 m
  // road ribbon. The cut may widen only below the last bend.
  const downslope=Math.max(0,along-8);
  const toe=Math.max(0,along-27);
  const weight=rise(side,-5.24-.94*toe,-3.93-.29*toe)*(1-rise(side,3.98+.24*downslope,4.91+.91*downslope));
  const cut=clamp((along+1.64)/40.9);
  land=blend(land,Math.min(land,17.67-16.12*cut),weight*(1-rise(s,72573,72578)))
 }
 if(gap>=19)return land;
 if(gap<=0){
  const reach=Math.min(104,-gap);
  const relief=.21*Math.sin(.28*s+.18*d)+.13*Math.cos(.53*d-.15*s);
  return -Math.min(2.36,reach*.39333)-Math.max(0,reach-6)*.139+rise(reach,3,11)*relief
 }
 // A shingle strip gives way to the wooded slope. Keep the crest and
 // the old road-bearing shelf unchanged right up to the hotel approach.
 const width=15.8+1.4*Math.sin(s*.108)+1.2*Math.sin(d*.204);
 const beach=.131*gap+.077*Math.sin(s*1.6+d*.7)*rise(gap,0,3);
 return blend(beach,land,rise(gap,2.1,width))
}
