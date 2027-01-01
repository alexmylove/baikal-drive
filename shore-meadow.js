// Dry land between the wheel and the eastern service loop. OSM contributors,
// ODbL 1.0, local lake.json ways 879815083, 879815085 and 879815086.
// Sentinel-2 48UVC 2026-08-12 / 09-01: green low ground, pale clearings,
// narrow light outer strand. Individual tussocks and roof height estimated.
import {InstancedMesh,BufferGeometry,Float32BufferAttribute,Matrix4,Color} from 'three';
import {shoreWidth} from './coast-level.js';
import {portSetback} from './port-cliff.js';
import {axis,at} from './mesh.js';
import {rng} from './route.js';
import {desktopTier} from './desktop-quality.js';

const loop=[[22796.44,34279.39],[22804.3,34303.92],[22805.4,34308.9],[22808.82,34324.39],
 [22807.05,34341.72],[22799.91,34351.86],[22792.54,34354.26],[22785.9,34353.15],
 [22780.87,34345.59],[22785.61,34331.58],[22798.1,34319.6],[22805.4,34308.9]];
const run=[[22759.95,34367.16],[22778.92,34280.32]];
const ramp=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
function distance(x,z,line){
 let best=1e6;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],u=x-a[0],v=z-a[1];
  const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
  best=Math.min(best,(u-dx*t)**2+(v-dz*t)**2)
 }
 return Math.sqrt(best)
}
function setback(s,d){
 const bank=shoreWidth(72000+s,0);
 return s<287?bank-d:portSetback(72000+s,d,bank)
}
function groundPattern(s,d,x,z,gap){
 const scatter=Math.sin(x*.324+z*.114)*Math.cos(.417*z-.138*x);
 const stripe=Math.sin(s*.056+d*.096)*Math.cos(s*.11-d*.21);
 const shore=1-ramp(gap,6+stripe*1.7,13+scatter*2+stripe*3);
 // Two faded clearings in the turf, broken wheel tracks on the loop.
 const worn=(u,v,w,h)=>1-ramp(((s-u)/w)**2+((d-v)/h)**2+.42*scatter+.37*stripe,.03,1.09);
 const bare=Math.max(worn(172,9,36,14),worn(247,9,18,26),worn(134,-38,22,11));
 const drive=x>22769?1-ramp(distance(x,z,loop),1.95,4.56):0;
 const fringe=1-ramp(Math.abs(gap-15-stripe*2),1.2,6.6);
 const shade=.47+.24*stripe+.16*scatter+.13*Math.cos(s*.16+d*.19);
 return {shade,shore,bare,drive,fringe}
}
// Tint the original terrain vertices and their coarse LOD in the same frame.
// No decal layer, extra terrain, waterline changes or duplicate contact mesh.
export function meadowTone(c,x,z,snow){
 const u=x-22552.36749,v=z-34106.26188;
 const s=.64578874*u+.76351615*v,d=-.76351615*u+.64578874*v;
 if(s<115||s>374||d< -79||d>71)return c;
 const gap=setback(s,d);
 if(gap<0)return c;
 const blend=ramp(s,115,124)*ramp(s,374,353)*ramp(d,-66-13*ramp(x,22778,22795),-54-17*ramp(x,22778,22795))*ramp(gap,0,2.4);
 const {shade,shore,bare,drive,fringe}=groundPattern(s,d,x,z,gap);
 const grit=Math.max(shore,drive),dry=.47*bare+.4*shade;
 const light=.84+.37*shade-.17*fringe;
 // Multiplier over existing albedo. Keep snow on the interior clearings.
 const tint=(a,b)=>a+(b-a)*grit;
 const apply=(k,value)=>{c[k]+=(value-c[k])*blend};
 if(snow){
  const l=.81+shade*.19-.074*fringe+.081*bare;
  apply('r',tint(.85*l,.53+.26*shade));
  apply('g',tint(.95*l,.55+.26*shade));
  apply('b',tint(1.05*l,.56+.32*shade))
 }else{
  apply('r',tint((.47+.93*dry)*light,1.37+.69*shade));
  apply('g',tint((1.12-.13*dry)*light,1.36+.56*shade));
  apply('b',tint((.87+.02*dry)*light,2.73+1.32*shade))
 }
 return c
}

// The gabled hut faces the mapped access loop. Close the foundation into
// the slope on all sides. Existing gate and village fences remain owners.
function yard(b,ground,snow,axis,at){
 const S=b.solid,M=b.metal;
 const x=22794.35,z=34340.16,h=Math.atan2(4.96,4.76);
 const q=axis(x,ground(x,z)+.51,z,h);
 const p=(u,y,v)=>at(q,u,y,v),plinth=0x938b7e,blue=0x66879b,trim=0xe6e1d3;
 S.contact?.box(x,q.y-1.42,z,h,6.88,11.19,5.86,'shore-hut-879815085');
 for(const k of [-1,1]){
  const face=(depth,l,r,y,a,c)=>S.quad(p(l,y,k*depth),p(r,y,k*depth),p(r,a,k*depth),p(l,a,k*depth),c);
  face(5.595,-3.44,3.44,-1.47,.165,plinth);
  face(5.595,-3.44,3.44,.165,3.13,blue);
  S.tri(p(-3.44,3.13,k*5.595),p(0,4.44,k*5.595),p(3.44,3.13,k*5.595),blue);
  face(5.62,-3.47,3.47,3,3.16,trim);
  if(k===1){
   face(5.63,-.69,.69,-.12,2.45,trim);
   face(5.658,-.58,.58,-.12,2.32,0x514b40);
   face(5.674,-.42,.42,1.56,2.13,0x304656)
  }
  for(const a of [-2.04,2.04]){
   face(5.624,a-.69,a+.69,.96,2.32,trim);
   face(5.65,a-.58,a+.58,1.06,2.2,0x354956);
   face(5.665,a-.032,a+.032,1.06,2.2,trim)
  }
  const side=(w,l,r,y,a,c)=>S.quad(p(k*w,y,l),p(k*w,y,r),p(k*w,a,r),p(k*w,a,l),c);
  side(3.44,-5.595,5.595,-1.47,.165,plinth);
  side(3.44,-5.595,5.595,.165,3.13,blue);
  for(const a of [-3.61,0,3.61]){
   side(3.46,a-.82,a+.82,.91,2.25,trim);
   side(3.48,a-.71,a+.71,1.03,2.14,0x324657)
  }
  S.quad(p(0,4.44,-5.93),p(k*3.86,2.97,-5.93),p(k*3.86,2.97,5.93),p(0,4.44,5.93),snow?0xe2e8eb:k===1?0x4a759d:0x365877);
  side(3.86,-5.93,5.93,2.84,2.975,trim)
 }
 // End the dry return before the beach and the gate-side tree.
 const point=t=>{
  const x=run[0][0]+t*18.97,z=run[0][1]-t*86.84;
  return [x,ground(x,z),z]
 };
 let a=point(0);
 for(let i=1;i<=35;i++){
  const v=point(i/35),up=(p,h)=>[p[0],p[1]+h,p[2]];
  M.contact?.edge(a,v,.067,1.59,'shore-return-879815083');
  M.quad(up(a,-.21),up(v,-.21),up(v,1.56),up(a,1.56),i%4?0x435762:0x4b6069);
  M.quad(up(a,1.53),up(v,1.53),up(v,1.63),up(a,1.63),snow?0xe2e6e9:0x808982);
  M.quad(up(a,-.13),[a[0]+.13,a[1]-.13,a[2]+.025],[a[0]+.13,a[1]+1.72,a[2]+.025],up(a,1.72),0x493f39);
  a=v
 }
}

// Instanced reed/tussock clumps and short scrub. Keep the same seed layout
// in each profile, with a stable subset on mobile. No distance pop or timers.
function cards(snow,grass){
 const P=[],N=[],C=[],UV=[],I=[];
 for(let k=0;k<2;k++){
  const u=snow?k/3:grass?k*2/3:0,v=(snow||grass) ? .5 : 0;
  const r=k?.46:.54;
  const base=k*4;
  for(const [side,h] of [[-1,0],[1,0],[1,1],[-1,1]]){
   const a=side*r+h*.046;
   P.push(k?0:a,h*(k?.937:1),k?a:0);N.push(0,1,0);
   const l=h?1:.47;C.push(l,l,l);
   UV.push(u+(side<0?.005:.328),v+(h?.493:snow?.089:.011))
  }
  I.push(base,base+1,base+2,base,base+2,base+3)
 }
 const g=new BufferGeometry();
 for(const [n,list,d] of [['position',P,3],['normal',N,3],['color',C,3],['uv',UV,2]])
  g.setAttribute(n,new Float32BufferAttribute(list,d));
 g.setIndex(I);return g
}
function pebble(){
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute([-.52,-.3,-.24,.04,-.3,-.43,.57,-.3,.04,.22,-.3,.41,-.39,-.3,.34,-.07,.72,.01],3));
 g.setAttribute('color',new Float32BufferAttribute([.63,.65,.66,.68,.71,.72,.69,.66,.65,.59,.63,.61,.68,.65,.63,1,1,1],3));
 g.setIndex([1,0,5,2,1,5,3,2,5,4,3,5,0,4,5]);g.computeVertexNormals();return g
}
function scatter(g,name,geometry,mat,items){
 const mesh=new InstancedMesh(geometry,mat,items.length);
 const m=new Matrix4(),c=new Color();
 let i=0;
 for(const [x,y,z,w,h,d,a,col] of items){
  m.makeRotationY(a);m.scale({x:w,y:h,z:d});m.setPosition(x,y,z);
  mesh.setMatrixAt(i,m);mesh.setColorAt(i++,c.setHex(col))
 }
 mesh.name=name;mesh.receiveShadow=true;mesh.computeBoundingSphere();
 // The sector disposer owns geometry and keeps shared atlas materials alive.
 geometry.addEventListener('dispose',()=>mesh.dispose());
 g.add(mesh)
}

export function shoreMeadow(world,b,g,ground){
 const {winter:snow,mats,route}=world;
 yard(b,ground,snow,axis,at);
 const random=rng(879815083),grass=[],scrub=[],stones=[];
 const light=world.mobile||desktopTier===2,mid=desktopTier===1;
 const density=light ? .42 : mid ? .7 : 1;
 // Preserve open views over the two pale patches. Windrows follow the
 // shingle break and the backs of existing fences, never the active lane.
 function clump(s,d,bush){
  if(s<120||s>361||d< -57)return;
  const gap=setback(s,d);
  if(gap<7.6)return;
  const {x,z}=route.at(72000+s,d);
  if(x>22767&&distance(x,z,loop)<4.2||x>22783&&x<22806&&z>34329&&z<34352)return;
  if(x>22738&&x<22778&&z<34284||x>=22826||distance(x,z,run)<1.07)return;
  const {shade,bare,shore}=groundPattern(s,d,x,z,gap);
  if(random()<bare*.94+shore*.77)return;
  const h=bush ? .77+random()*1.41 : .27+.65*random();
  const w=h*(bush?1.43:1.75)+random()*.91;
  const p=[x,ground(x,z)-.098,z,w,h,w*.91,random()*Math.PI,
   snow?shade>.47?0x9ca5af:0xc2bdb2:bush?shade>.53?0xa9b77d:0x849372:shade>.47?0xe0c897:0xbfc57d];
  if(random()>density)return;
  if(bush)scrub.push(p);else if(!snow)grass.push(p)
 }
 for(let i=0;i<268;i++){
  const s=122+random()*211;
  const d=i<52?shoreWidth(72000+s,0)-11-random()*10:i<93?-54+random()*16:-51+random()*102;
  const thick=i%4===0||i<95;
  const k=3+Math.floor(random()*6);
  for(let n=0;n<k;n++)clump(s+random()*11-5,d+random()*6-3,thick&&n<3)
 }
 for(let i=0;i<31;i++){
  const t=(i+random())/32;
  const x=22759.95+18.97*t-2.6-random()*4,z=34367.16-86.84*t;
  const a=route.past(x,z);clump(a.s-72000,a.d,true)
 }
 for(let i=0;i<186;i++){
  const s=121+random()*199;
  const gap=2.9+random()*5.6,d=shoreWidth(72000+s,0)-gap;
  const {x,z}=route.at(72000+s,d);
  if(setback(s,d)<2.65||Math.abs(s-187.68)<6||Math.abs(s-235)<7||Math.abs(s-316)<7)continue;
  const y=ground(x,z);
  if(y<.47||Math.abs(ground(x+1,z)-y)>.57||Math.abs(ground(x,z+1)-y)>.57)continue;
  const w=.43+random()*.84;
  const p=[x,y-.025,z,w,w*(.27+.32*random()),w*.76,random()*Math.PI,snow?0xbcc4cc:i%2?0x89857e:0x786d64];
  if(random()<=density)stones.push(p)
 }
 if(!snow)scatter(g,'Shore grass',cards(false,true),mats.herb,grass);
 scatter(g,'Shore scrub',cards(snow,false),snow?mats.tree:mats.herb,scrub);
 scatter(g,'Shore shingle',pebble(),mats.solid,stones)
}
