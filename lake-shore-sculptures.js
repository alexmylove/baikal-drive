import * as T from 'three';
import {Batch,axis,at,normal} from './mesh.js';
import {hKey} from './history-tags.js';

// Original small faceted figures, observed in 2026 on the Gorkogo waterfront.
// Historical WGS84 is retained in heritage.json. Adhere to the existing
// virtual quay and its support rather than inserting a post in the walkway.
const FISH={id:'lake-fisher',s:70187,d:8.52};
const DIVE={id:'lake-diver',s:70768.14709116497,d:9.06};
const rust=0x59483c,iron=0x393735,steel=0x5d5c55,edge=0x786855,dark=0x272b2c;
const tau=Math.PI*2;
function face(B,a,b,c,origin,col){
 let n=normal(a,b,c);
 if((a[0]+b[0]+c[0]-3*origin[0])*n[0]+(a[1]+b[1]+c[1]-3*origin[1])*n[1]+(a[2]+b[2]+c[2]-3*origin[2])*n[2]<0){[b,c]=[c,b];n=normal(a,b,c)}
 B.tri(a,b,c,col,undefined,n);
}
// Flat, deliberately sculptural facets. Nondegenerate end caps.
function oval(B,p,x,y,z,rx,ry,rz,col,n=8){
 const o=at(p,x,y,z),q=(i,j)=>{const a=i*Math.PI/4,b=j*tau/n;return at(p,x+rx*Math.sin(a)*Math.cos(b),y+ry*Math.cos(a),z+rz*Math.sin(a)*Math.sin(b))};
 for(let i=0;i<4;i++)for(let j=0;j<n;j++){
  const a=q(i,j),b=q(i+1,j),c=q(i+1,j+1),d=q(i,j+1);
  if(i<3)face(B,a,b,c,o,col);if(i>0)face(B,a,c,d,o,col);
 }
}
function can(B,p,x,y,z,r,h,col,n=8,rt=r){
 const a=at(p,x,y,z),b=at(p,x,y+h,z),o=at(p,x,y+h*.5,z);
 B.rod(a,b,r,col,n,rt);
 for(let j=0;j<n;j++){
  const u=j*tau/n,v=(j+1)*tau/n;
  face(B,a,at(p,x+r*Math.cos(u),y,z+r*Math.sin(u)),at(p,x+r*Math.cos(v),y,z+r*Math.sin(v)),o,col);
  face(B,b,at(p,x+rt*Math.cos(u),y+h,z+rt*Math.sin(u)),at(p,x+rt*Math.cos(v),y+h,z+rt*Math.sin(v)),o,col);
 }
}
function line(B,p,a,b,r,c,rt=r,n=6){B.rod(at(p,...a),at(p,...b),r,c,n,rt)}
function build(world,b,g,site,draw){
 const q=world.route.at(site.s,site.d);
 // Right of road, facing the lake. Fisher anchors onto the actual W-beam
 // crest (+.887); diver onto existing quay cap (+.118).
 const base=q.y+(site===FISH?.872:.093),p=axis(q.x,base,q.z,q.h+Math.PI*.5);
 const B=new Batch(),group=new T.Group();
 group.name=site.id;const tag=hKey(site.id);if(tag)group.userData.historyId=tag;
 draw(B,p);
 const mesh=B.emit(group,world.mats.metal,false,true);mesh.name=site.id+'-authored-metal';
 g.add(group);
 if(site===DIVE){
  // Only the real 26cm diameter freestanding post participates in physics.
  // This is on the solid quay beyond the 8.67m pedestrian edge.
  const radius=.13;
  b.solid.contact?.add({kind:'circle',source:'lake-diver-post-12071355088',x:q.x,z:q.z,r:radius,minY:base,maxY:base+.94},q.x-radius,q.z-radius,q.x+radius,q.z+radius);
 }
}
function fisherman(B,p){
 // Narrow saddle overlaps the old rail crest; no standalone plinth.
 B.box(p,0,-.013,.028,.21,.036,.235,iron);
 // A short clamp bridges the actual folded bracket below the crest.
 B.box(p,0,-.074,.065,.09,.093,.183,iron);
 can(B,p,0,.017,.05,.077,.082,rust,8,.068);
 oval(B,p,0,.17,.055,.139,.105,.116,iron);
 // Bent seated legs, forward boots, torso and upturned collar.
 for(const side of [-1,1]){
  line(B,p,[side*.083,.16,.108],[side*.106,.127,.195],.045,rust);
  line(B,p,[side*.106,.127,.195],[side*.104,.065,.185],.044,iron);
  oval(B,p,side*.104,.045,.214,.052,.028,.071,dark,7);
 }
 oval(B,p,0,.315,.048,.125,.169,.108,rust);
 can(B,p,0,.427,.067,.067,.072,edge,8,.061);
 oval(B,p,0,.505,.071,.096,.116,.094,rust,10);
 // A broad-brimmed little hat, protruding nose and angled chin.
 can(B,p,0,.584,.055,.166,.021,iron,12,.163);
 can(B,p,0,.602,.055,.104,.065,rust,10,.087);
 oval(B,p,0,.667,.055,.087,.043,.085,iron,8);
 oval(B,p,0,.515,.169,.041,.039,.043,edge,8);
 oval(B,p,0,.463,.142,.06,.045,.052,dark,8);
 // Two bent arms meet the thin rod, pointed away from the pedestrian side.
 line(B,p,[-.11,.386,.052],[-.16,.295,.168],.039,rust);
 line(B,p,[-.16,.295,.168],[-.055,.282,.249],.031,iron);
 line(B,p,[.113,.385,.056],[.16,.302,.163],.038,rust);
 line(B,p,[.16,.302,.163],[.09,.309,.253],.029,iron);
 oval(B,p,-.055,.28,.249,.031,.028,.033,edge,7);
 oval(B,p,.09,.31,.253,.03,.027,.035,edge,7);
 line(B,p,[.08,.295,.195],[.05,.43,.392],.012,edge,.008);
 line(B,p,[.05,.43,.392],[.007,.582,.606],.008,iron,.005);
 line(B,p,[.007,.582,.606],[.006,.49,.619],.0025,steel);
 oval(B,p,.006,.473,.619,.012,.022,.012,0x8c3328,6);
 // Short open bucket rim and dark hollow top beside the figure.
 can(B,p,.165,.027,.097,.063,.145,steel,10,.079);
 can(B,p,.165,.171,.097,.08,.008,edge,10);
 can(B,p,.165,.179,.097,.055,.004,dark,10);
}
function diver(B,p){
 can(B,p,0,0,0,.128,.94,iron,10,.124);
 can(B,p,0,.026,0,.13,.04,steel,10,.13);
 can(B,p,0,.864,0,.126,.027,edge,10);
 // Seated/leaning figure with hanging fins, split supply cylinders and mask.
 oval(B,p,0,.974,.023,.13,.09,.102,rust);
 for(const side of [-1,1]){
  line(B,p,[side*.078,.968,.066],[side*.104,.829,.138],.044,iron);
  line(B,p,[side*.104,.829,.138],[side*.107,.732,.19],.037,rust);
  const a=at(p,side*.11-.04,.738,.163),b=at(p,side*.11+.04,.738,.163),c=at(p,side*.11+.075,.698,.329),d=at(p,side*.11-.065,.698,.329);
  B.quad(a,b,c,d,iron,undefined,[0,1,0]);B.quad(d,c,b,a,dark,undefined,[0,-1,0]);
 }
 oval(B,p,0,1.135,.035,.15,.188,.112,rust);
 for(const side of [-1,1]){
  can(B,p,side*.078,1.002,-.112,.055,.329,steel,8,.052);
  oval(B,p,side*.078,1.333,-.112,.052,.055,.052,edge,8);
  line(B,p,[side*.122,1.221,.043],[side*.184,1.08,.128],.042,iron);
  line(B,p,[side*.184,1.08,.128],[side*.098,1.065,.205],.033,rust);
  line(B,p,[side*.078,1.341,-.112],[side*.151,1.343,.005],.015,dark);
  line(B,p,[side*.151,1.343,.005],[side*.087,1.363,.143],.014,dark);
 }
 can(B,p,0,1.265,.032,.072,.088,edge,8,.066);
 oval(B,p,0,1.425,.047,.132,.149,.124,steel,10);
 oval(B,p,0,1.434,.151,.117,.077,.037,dark,10);
 for(const side of [-1,1])oval(B,p,side*.054,1.441,.183,.042,.044,.014,0x777e70,8);
 oval(B,p,0,1.37,.158,.037,.041,.033,iron,8);
 line(B,p,[.135,1.288,-.098],[.171,1.552,-.064],.017,edge,.014);
 line(B,p,[.171,1.552,-.064],[.193,1.702,-.035],.014,iron,.011);
}
export function shoreFigures(world,b,g,index){
 if(index===280)build(world,b,g,FISH,fisherman);
 if(index===283)build(world,b,g,DIVE,diver);
}
