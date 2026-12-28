// Additional physical contacts for the existing paved approach, lamp
// bases, retaining walls and raised paths. No changes to visible facades.
// The sector owns and unloads these exactly like other ContactSector data.
import {fixtureSites} from './geo/fixture-sites.js';

function approach(part){
 const r=part.world.route;
 // Same 3 m intervals and parabolic crest as abutments() on the quay.
 const point=(s,side)=>{
  const q=r.at(s,side*7.916);
  const a=(s-506)/(s>506?96:109);
  return {...q,top:q.y+.258+4.387*Math.max(0,1-a*a)}
 };
 for(const sign of [-1,1]){
  let u=point(397,sign);
  for(let i=397;i<601;i+=3){
   const v=point(Math.min(i+3,601),sign);
   const y=Math.min(u.y,v.y)-.295;
   part.edge([u.x,y,u.z],[v.x,y,v.z],.076,Math.max(u.top,v.top)-y,'quay-retaining');
   u=v
  }
 }
}

const idx=[0,1,2,0,2,3];
function tread(part,x,y,z,yaw,w,d){
 const c=Math.cos(yaw),s=Math.sin(yaw),pos=[];
 for(const a of [-1,1])for(const b of [a,-a]){
  pos.push(x+a*w*.5*c+b*d*.5*s,y,z+a*w*.5*s-b*d*.5*c)
 }
 part.stepTop({pos,idx},0)
}

export function registerDetails(part){
 if(part.index===2)approach(part);
 const data=fixtureSites[part.index];
 if(!data)return;
 for(const v of data.pins||[])part.circle(...v,'street-fixture');
 for(const v of data.solids||[])part.box(...v,'street-base');
 for(const v of data.tops||[])tread(part,...v)
}
