// A restrained, original procedural memorial silhouette at OSM n13009155442.
// Only the documented location, broad bronze/stone forms and meaning are used.
// No photograph, source texture, scan or reproduction of the sculptor's details.
import {axis,at,Batch,normal} from './mesh.js';
import {hKey} from './history-tags.js';
const lat=52.291412,lon=104.279355;
export const childSite={osm:13009155442,x:(lon-104.55)*111320*Math.cos(lat*Math.PI/180),z:-(lat-52.15)*111270,s:686};
const patina=0x5e554d,brighter=0x6a6158,shade=0x4c4943,stone=0xa59385;
function tri(S,p,a,b,c,col=patina){const A=at(p,...a),B=at(p,...b),C=at(p,...c);S.tri(A,B,C,col,undefined,normal(A,B,C))}
function quad(S,p,a,b,c,d,col=patina){S.quad(at(p,...a),at(p,...b),at(p,...c),at(p,...d),col)}
function rod(S,p,a,b,r,c=patina,n=10,end=r){S.rod(at(p,...a),at(p,...b),r,c,n,end)}
// Soft original elliptical sections in a slightly asymmetric standing pose.
function forms(S,p,rows,n=16){
 const R=rows.map(([y,x,z,w,d],j)=>Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n;return at(p,x+w*Math.cos(a),y,z+d*Math.sin(a))}));
 for(let j=0;j<R.length-1;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n;S.quad(R[j][i],R[j][k],R[j+1][k],R[j+1][i],(i+j)%9===0?brighter:patina)
 }
 for(const j of [0,R.length-1]){const r=rows[j],top=j>0,a=at(p,r[1],r[0],r[2]);for(let i=0;i<n;i++){const k=(i+1)%n;S.tri(a,R[j][top?k:i],R[j][top?i:k],patina,undefined,[0,top?1:-1,0])}}
}
function roughBase(S,p,winter,owner){
 const poly=[[-.91,-.44],[-.65,-.66],[.57,-.61],[.91,-.29],[.86,.42],[.55,.65],[-.59,.61],[-.94,.26]],lo=-.09,H=.365;
 const bot=poly.map(([x,z])=>at(p,x,lo,z));
 const top=poly.map(([x,z],i)=>at(p,x*.94,H,z*.92));
 for(let i=0;i<poly.length;i++){
  const j=(i+1)%poly.length;
  S.quad(bot[i],bot[j],top[j],top[i],i%3?stone:0x958477)
 }
 const start=S.idx.length,center=at(p,0,H,0);
 for(let i=0;i<top.length;i++){let a=top[i],b=top[(i+1)%top.length];if(normal(center,a,b)[1]<0)[a,b]=[b,a];S.tri(center,a,b,winter?0xc0b3a5:0xb29e8d,undefined,[0,1,0])}
 // Exact visible top support; 2 is the existing SIDEWALK face class, with
 // the same raised-face path as walkQuad, not an overlapping road surface.
 owner?.triangles(S,2,start,S.idx.length,true);
 // The rough, sloped outer skirt has no invisible extension beyond its
 // inscribed stone core. A small additional head/figure volume owns itself.
 owner?.box(p.x,p.y-.04,p.z,p.h,1.56,1.045,H+.04,'child-memorial-stone',.05);
 // The source has a dark plaque on the front. Attach the unlettered
 // panel flush to the sloped stone face rather than intersecting its mesh.
 // No fabricated lettering or image is presented as historical evidence.
 const front=(x,y)=>{const t=(y-lo)/(H-lo),a=poly[5],b=poly[6],ax=a[0]*(1-.06*t),bx=b[0]*(1-.06*t),az=a[1]*(1-.08*t),bz=b[1]*(1-.08*t);return [x,y,az+(bz-az)*(x-ax)/(bx-ax)+.008]};
 quad(S,p,front(-.035,.09),front(-.035,.279),front(.50,.279),front(.50,.09),0x514943);
}
export function childMemorial(world,b,g){
 const {x,z,s}=childSite,q=world.route.past(x,z),road=world.route.at(s),h=Math.atan2(road.x-x,-(road.z-z));
 const y=world.contactGround(x,z,q),p=axis(x,y,z,h),S=new Batch(),owner=b.solid?.contact;
 roughBase(S,p,world.winter,owner);
 // Standing open frame, rough bronze arms upward at the ends. This is a
 // symbolic memorial, not a reconstruction of actual camp infrastructure.
 const posts=[[[ -.49,.36,-.08],[-.49,2.92,-.08],[-.58,3.32,-.05],[-.50,3.58,-.06]],[[.48,.36,-.07],[.48,2.96,-.07],[.37,3.12,-.07],[.11,3.36,-.065]]];
 for(let j=0;j<posts.length;j++){
  const points=posts[j];for(let i=0;i<points.length-1;i++)rod(S,p,points[i],points[i+1],i?.047:.065,i?brighter:shade,8,i?.038:.057);
  const [X,Y,Z]=at(p,...points[0]);owner?.circle(X,Y,Z,.065,2.64,'child-memorial-post')
 }
 // Three restrained, crossed bronze lines convey the source's frame. All
 // elevated details are decorative; no hazard or interaction is added.
 for(const [a,c] of [[[-.49,2.91,-.08],[.48,2.89,-.06]],[[-.49,2.69,-.07],[.48,2.93,-.065]],[[-.49,2.92,-.065],[.48,2.67,-.08]]])rod(S,p,a,c,.012,shade,5);
 const lamp=[-.48,3.26,-.006];rod(S,p,[-.54,3.30,-.04],lamp,.023,patina,7);rod(S,p,lamp,[-.42,3.215,.06],.067,shade,14,.105);
 // A small dignified figure, stepping forward, face lifted and arms open.
 // This is a fresh stylized pose, without copying the sculpted likeness.
 S.box(p,0,.365,0,.69,.095,.46,shade);
 // Plant one leg and create the slight bend of the stepping leg.
 for(const [a,knee,ankle,foot] of [
  [[-.10,1.27,.028],[-.12,.88,.015],[-.135,.51,.025],[-.14,.47,.12]],
  [[.10,1.27,.06],[.20,.95,.18],[.16,.64,.27],[.18,.49,.30]]
 ]){
  rod(S,p,a,knee,.083,patina,13,.060);rod(S,p,knee,ankle,.060,patina,13,.041);rod(S,p,ankle,foot,.045,brighter,10,.052);
 }
 forms(S,p,[[1.16,.025,.048,.215,.145],[1.22,.025,.052,.199,.151],[1.35,.025,.036,.153,.127],[1.49,.018,.016,.144,.123],[1.64,.008,.012,.199,.128],[1.72,.005,.006,.165,.10],[1.79,-.014,.016,.062,.060]],20);
 // Draped fabric is suggested with a few new planes, not replicated folds.
 for(const [a,c,d,e] of [
  [[-.16,1.70,.052],[.165,1.64,.073],[.114,1.53,.145],[-.071,1.58,.141]],
  [[-.179,1.58,.103],[.11,1.50,.144],[.104,1.39,.14],[-.145,1.43,.107]],
  [[.10,1.38,.138],[.055,1.22,.189],[-.18,1.20,.13],[-.09,1.32,.128]]
 ])quad(S,p,a,c,d,e,brighter);
 const arms=[[[ -.165,1.67,.008],[-.31,1.56,.014],[-.435,1.49,.047],[-.49,1.47,.05]],[[.164,1.67,.013],[.31,1.57,.026],[.425,1.47,.09],[.478,1.44,.105]]];
 for(const [a,c,d,e] of arms){rod(S,p,a,c,.059,patina,13,.044);rod(S,p,c,d,.043,patina,11,.029);rod(S,p,d,e,.03,brighter,9,.033)}
 forms(S,p,[[1.745,-.014,.027,.059,.052],[1.81,-.019,.044,.061,.061],[1.835,-.026,.061,.089,.084],[1.90,-.027,.058,.099,.098],[1.975,-.023,.043,.104,.094],[2.04,-.015,.026,.067,.067],[2.065,-.010,.018,.023,.028]],20);
 // Tiny restrained facial plane facing the sky; the silhouette is not a likeness.
 tri(S,p,[-.042,1.965,.139],[-.006,1.959,.143],[-.026,1.935,.172],brighter);
 tri(S,p,[-.042,1.965,.139],[-.026,1.935,.172],[-.052,1.921,.136],patina);
 owner?.box(x,y+.46,z,h,.5,.38,1.6,'child-memorial-figure',.01);
 const mesh=S.emit(g,world.mats.solid,true,true);mesh.name='Памятный знак детям — узникам концлагерей';mesh.userData.historyId=hKey('child-memorial');mesh.userData.childMemorial=true;
 return mesh
}
