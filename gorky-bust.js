// Gorky / Lenina, OSM n1894590223. Original procedural granite silhouette
// using public-location observations, not a scan, image or sculptural replica.
import {axis,at,Batch,normal} from './mesh.js';
import {hKey} from './history-tags.js';
const lat=52.282682,lon=104.281387;
export const gorkySite={osm:1894590223,x:(lon-104.55)*111320*Math.cos(lat*Math.PI/180),z:-(lat-52.15)*111270,s:1662};
const stone=0xa18b82,shade=0x8c7971,light=0xa99087,dark=0x75635b;
const pick=(i,j,accent=false)=>accent?(i+j)%7===0?0x9e877e:stone:(i*17+j*7)%13===0?0x9d887f:stone;
// World-facing ring cross-sections, rounded shoulders and a restrained,
// angular portrait. The same compact silhouette is used at every preset.
function shape(S,p,rows,n=24,hair=false){
 const ring=rows.map(([y,w,d,c=0],j)=>Array.from({length:n},(_,i)=>{
  const a=i*Math.PI*2/n,s=Math.sin(a),q=Math.cos(a),front=Math.max(0,s);
  return at(p,w*q,y,c+d*s+(hair&&j<5?.016*Math.pow(front,5):0))
 }));
 const normals=ring.map((r,j)=>r.map((v,i)=>{
  const a=r[(i+n-1)%n],b=r[(i+1)%n],c=ring[Math.max(0,j-1)][i],d=ring[Math.min(ring.length-1,j+1)][i];
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],k=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const length=Math.hypot(...k)||1;return k.map(a=>a/length)
 }));
 // Shared analytic vertex normals keep the small original stone mesh from
 // becoming a checkerboard of flat dark quads in oblique afternoon light.
 for(let j=0;j<ring.length-1;j++)for(let i=0;i<n;i++){
  const k=(i+1)%n,start=S.pos.length/3,col=pick(i,j,hair&&j>=rows.length-4);
  for(const [a,b] of [[j,i],[j,k],[j+1,k],[j+1,i]])S.vertex(ring[a][b],normals[a][b],col,0,0);
  S.idx.push(start,start+1,start+2,start,start+2,start+3)
 }
 for(const j of [0,ring.length-1]){
  const [y,,,c=0]=rows[j],top=j>0,a=at(p,0,y,c);
  for(let i=0;i<n;i++){const k=(i+1)%n;S.tri(a,ring[j][top?k:i],ring[j][top?i:k],top?light:shade,undefined,[0,top?1:-1,0])}
 }
}
function triangle(S,p,a,b,c,col=stone){const A=at(p,...a);let B=at(p,...b),C=at(p,...c),n=normal(A,B,C);if(n[0]*p.fx+n[2]*p.fz<0){[B,C]=[C,B];n=normal(A,B,C)}S.tri(A,B,C,col,undefined,n)}
function face(S,p){
 // The real bust is a broad-shouldered portrait with a strongly modelled
 // moustache. Model the basic features rather than projecting a photograph.
 const patches=[
  // Broad nose, central ridge and two cheekward planes.
  [[-.035,3.246,.212],[.035,3.246,.212],[0,3.126,.303],light],
  [[-.035,3.246,.212],[0,3.126,.303],[-.055,3.104,.218],stone],
  [[0,3.126,.303],[.035,3.246,.212],[.055,3.104,.218],shade],
  [[-.055,3.104,.218],[0,3.126,.303],[.055,3.104,.218],shade],
  [[-.075,3.014,.205],[0,3.006,.225],[.075,3.014,.205],shade],
  // Restrained collar/lapel facets at the front of the bust.
  [[-.125,2.878,.16],[-.263,2.755,.21],[-.045,2.59,.281],light],
  [[.125,2.878,.16],[.045,2.59,.281],[.263,2.755,.21],shade]
 ];
 for(const [a,b,c,col] of patches)triangle(S,p,a,b,c,col);
 for(const k of [-1,1]){
  // Five short curved sections make the characteristic swept, full moustache
  // in stone. Nothing is painted onto it, and all facets are hand-authored.
  const xs=[.008,.042,.08,.113,.144],ys=[3.085,3.092,3.083,3.064,3.032],zs=[.246,.239,.226,.208,.18];
  for(let i=0;i<xs.length-1;i++){
   const a=j=>[k*xs[j],ys[j],zs[j]],m=j=>[k*xs[j],ys[j]-.017,zs[j]+.024],d=j=>[k*xs[j],ys[j]-.043,zs[j]+.007];
   triangle(S,p,a(i),a(i+1),m(i+1),shade);triangle(S,p,a(i),m(i+1),m(i),shade);
   triangle(S,p,m(i),m(i+1),d(i+1),dark);triangle(S,p,m(i),d(i+1),d(i),dark)
  }
  const x=k*.088;
  triangle(S,p,[x-k*.052,3.231,.212],[x+k*.066,3.218,.183],[x,3.255,.227],light);
  triangle(S,p,[x-k*.047,3.211,.219],[x,3.188,.226],[x+k*.055,3.202,.19],shade);
  // Simple stone outer ear and recessed inner face, integral to silhouette.
  triangle(S,p,[k*.183,3.261,.047],[k*.228,3.198,.064],[k*.19,3.12,.06],stone);
  triangle(S,p,[k*.183,3.261,.047],[k*.19,3.12,.06],[k*.202,3.198,-.015],shade)
 }
}
export function gorkyBust(world,b,g){
 const {x,z,s}=gorkySite,q=world.route.past(x,z),road=world.route.at(s);
 // The front faces the adjoining plaza/street; its exact surveyed azimuth
 // and monument heights are not available, so use source-proportion estimates.
 const h=Math.atan2(road.x-x,-(road.z-z));
 const floor=world.contactGround(x,z,q),paving=world.paving(x,z);
 // Here the actual terrain is the existing walkable support. The generic
 // paving level is only a potential surface; a bounded rise anchors the
 // monument without creating an invisible 23 cm step on the bare ground.
 const y=Math.min(Math.max(floor,paving),floor+.035),p=axis(x,y,z,h),S=new Batch();
 // The small square granite platform is sunk into its existing substrate.
 S.box(p,0,-.18,0,1.82,.26,1.82,world.winter?0xc1b6ad:0x96857d);
 const owner=b.solid?.contact;owner?.walkQuad(S,0,true);
 // Fine stone joint lines, not lettering or an invented information panel.
 for(const k of [-1,1]){
  S.quad(at(p,-.897,.081,k*.304-.004),at(p,.897,.081,k*.304-.004),at(p,.897,.081,k*.304+.004),at(p,-.897,.081,k*.304+.004),shade,undefined,[0,1,0]);
 }
 S.box(p,0,.08,0,.485,2.35,.49,0x927c74);
 owner?.box(x,y+.08,z,h,.485,.49,2.35,'gorky-pedestal',.02);
 // Source photos show the shoulders overhanging the tall slender column.
 shape(S,p,[[2.43,.38,.225],[2.47,.485,.272],[2.565,.525,.282],[2.69,.485,.25],[2.79,.335,.207],[2.865,.16,.13]],36);
 shape(S,p,[[2.825,.135,.119],[2.91,.145,.13,.013],[2.97,.153,.149,.015],[3.045,.173,.166,.019],[3.14,.197,.183,.022],[3.235,.202,.191,.013],[3.325,.195,.184,.004],[3.407,.154,.147,-.008],[3.455,.08,.096,-.015],[3.47,.015,.025,-.02]],36,true);
 face(S,p);
 owner?.box(x,y+2.43,z,h,1.04,.57,1.04,'gorky-bust',0);
 const mesh=S.emit(g,world.mats.solid,true,true);
 mesh.name='Бюст Максима Горького · гранит';mesh.userData.historyId=hKey('gorky');
 mesh.userData.gorkyModel=true;
 return mesh
}
