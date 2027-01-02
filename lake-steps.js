import {at,quadRoad} from './mesh.js';
import {clamp,rng,smooth,mix} from './route.js';

// Playable descent to the shingle. The landing location and stair count
// are game design, not survey data. Heights shared by mesh and feet.
export const TOP=71638, GATE=71635.25, WALL=13.17, OUT=15.66, N=26, STEP=.33, LOW=.32, BOTTOM=TOP+N*STEP;
export const tread=r=>(r.at(TOP).y+.122-LOW)/N;
const topAt=(r,s)=>r.at(s).y+.122;
export const shingle=(r,s,d)=>mix(LOW,-.79,smooth(d,15.98,r.at(s).bank+2.42));
export function beachLevel(r,s,d,linear=false){
 if(s<71623||s>71671||d<WALL-.01)return null;
 if(s<TOP&&s>=71632.5&&d<OUT)return topAt(r,s);
 if(s>=TOP&&s<BOTTOM&&d<OUT){
  const u=(s-TOP)/STEP;
  return LOW+(N-(linear?u:Math.floor(u)+1))*tread(r)
 }
 return shingle(r,s,d)
}
function fence(r,b,s0,s1,d){
 const n=Math.ceil((s1-s0)/2.46),metal=0x293034;
 let prev;
 for(let i=0;i<=n;i++){
  const p=r.at(mix(s0,s1,i/n)),m=b.metal;
  m.box(p,d,.116,0,.079,1.08,.079,metal);m.box(p,d,1.196,0,.105,.044,.105,0x444746);
  m.box(p,d,.124,0,.163,.124,.163,0x464846);
  if(prev){
   for(const h of [.292,.989,1.163])m.rod(at(prev,d,h),at(p,d,h),h===1.163?.034:.02,metal,6);
   // Actual 2026 outer parking railing seen from two nearby street views:
   // a thin upper zigzag band and lower upright pickets, not the generic
   // full-height diamond/circular ornament. Only complete existing panels
   // in the bounded observed interval; original three rails/posts stay.
   if(prev.s>=71618&&p.s<=71654){
    const V=Object.create(m);V.contact=null;
    const nX=Math.max(4,Math.round((p.s-prev.s)/.39)),nV=Math.max(6,Math.round((p.s-prev.s)/.23));
    const node=t=>r.at(mix(prev.s,p.s,t));
    for(let j=0;j<nX;j++){const a=node(j/nX),c=node((j+1)/nX);
     V.rod(at(a,d,j%2?1.163:.989),at(c,d,j%2?.989:1.163),.016,metal,4)
    }
    for(let j=1;j<nV;j++){const a=node(j/nV);V.rod(at(a,d,.18),at(a,d,.989),.015,metal,4)}
   }else{
    const v=r.at((prev.s+p.s)/2),center=at(v,d,.648);
    for(const k of [prev,p])for(const h of [.312,.971])m.rod(at(k,d,h),center,.017,metal,5);
    for(let j=0;j<12;j++){
     const ring=i=>at(v,d,.648+.108*Math.sin(Math.PI*i/6),.108*Math.cos(Math.PI*i/6));
     m.rod(ring(j),ring(j+1),.012,metal,4)
    }
   }
  }
  prev=p
 }
}
export function lakeSteps(world,b){
 const r=world.route,m=b.metal,k=b.solid,rise=tread(r),winter=world.winter;
 const stepColor=winter?0xe9eff5:0xbcb9b1,stone=winter?0xc0c6ca:0x938f86;
 const pos=(s,d,y)=>{const a=r.at(s,d);return [a.x,y,a.z]};
 const slab=(s,t,d,e,y,z,c,mesh=b.sidewalk)=>{
  const a=r.at(s),q=r.at(t);
  quadRoad(mesh,a,q,d,e,d,e,y-a.y,z-q.y,c,[d/2.87,s/2.87,e/2.87,t/2.87])
 };
 // Full retaining wall behind the rail with coping and concrete seams.
 for(let s=71582;s<71675;s++){
  const a=r.at(s),q=r.at(s+1);
  k.quad(at(a,WALL,-5.3),at(q,WALL,-5.3),at(q,WALL,.118),at(a,WALL,.118),s%5?0x77756f:0x7d7a74,[0,0,.31,1.9]);
  slab(s,s+1,WALL-.186,WALL+.03,a.y+.121,q.y+.121,stone,k);
  if(s%3===0)k.box(a,WALL,-4.85,0,.033,4.96,.028,0x635f5a)
 }
 fence(r,b,71582,71632.5,WALL-.077);fence(r,b,TOP,71675,WALL-.077);
 slab(71632.5,TOP,WALL-.04,OUT,topAt(r,71632.5),topAt(r,TOP),stepColor);
 const outerY=s=>LOW+clamp((BOTTOM-s)/STEP,0,N)*rise;
 const rail=(s,d,e,t)=>{
  const a=pos(s,d,outerY(s)),q=pos(t,e,outerY(t));
  for(const [x,y,z] of [a,q])m.rod([x,y-.121,z],[x,y+1,z],.032,0x595c5c,7);
  for(const y of [.5,1])m.rod([a[0],a[1]+y,a[2]],[q[0],q[1]+y,q[2]],y===1?.038:.017,y===1?0x999998:0x46484a,7)
 };
 rail(71632.5,WALL,OUT,71632.5);rail(71632.5,OUT,OUT,TOP);
 for(let i=0;i<N;i++){
  const s=TOP+STEP*i,t=s+STEP,y=LOW+rise*(N-i-1);
  slab(s,t,WALL,OUT,y,y,stepColor);
  k.quad(pos(s,WALL,y),pos(s,OUT,y),pos(s,OUT,y+rise),pos(s,WALL,y+rise),stone);
  slab(t-.048,t,WALL,OUT,y+.004,y+.004,0x686865,k);
  if(i%4===0)rail(s,OUT,OUT,Math.min(BOTTOM,s+4*STEP))
 }
 for(const s of [71632.5,TOP,...Array.from({length:6},(_,i)=>TOP+(i+1)*STEP*4)]){
  const t=s<TOP?TOP:Math.min(BOTTOM,s+STEP*4);
  const a=pos(s,OUT,-.45),q=pos(t,OUT,-.45);
  k.quad(a,q,pos(t,OUT,outerY(t)),pos(s,OUT,outerY(s)),0x848078);
  // The sloped handrails and the short final span miss the automatic rod
  // filter. Match the solid outside face up to its rail, leaving both ends open.
  if(s>=TOP)m.contact?.edge(a,q,.038,outerY(s)-a[1]+1,'lake-steps-outer');
  k.quad(pos(s,OUT-.073,outerY(s)),pos(s,OUT+.073,outerY(s)),pos(t,OUT+.073,outerY(t)),pos(t,OUT-.073,outerY(t)),0x95948c)
 }
 k.quad(pos(71632.5,WALL,-.32),pos(71632.5,WALL,outerY(TOP)),pos(71632.5,OUT,outerY(TOP)),pos(71632.5,OUT,-.32),0x77766f);
 const rand=rng(61846);
 for(let s=71623;s<71671;s++){
  const v=(s,d)=>pos(s,d,shingle(r,s,d));
  for(let d=13;d<23;d+=.5){
   b.gravel.quad(v(s,d),v(s,d+.5),v(s+1,d+.5),v(s+1,d),winter?0xdae4ed:d>r.at(s).bank-1?0x797976:0xbcb9b2,
    [d/2.69,s/2.69,(d+.5)/2.69,(s+1)/2.69],[0,1,0])
  }
  for(let j=0;j<39;j++){
   const u=s+rand(),d=13.29+rand()*6.68;
   if(d<15.71&&u<71647&&u>71632)continue;
   const a=v(u,d),size=(.02+.11*rand()**3)*(d<13.9?1.82:1);
   const color=[0x807772,0x615e58,0xb3a99b,0x657077,0x7e8181][Math.floor(5*rand())];
   const peak=[a[0]+size*.16,a[1]+size*.63,a[2]+size*.09];
   let prev;
   for(let j=0;j<=7;j++){
    const u=j*Math.PI*2/7,pt=[a[0]+Math.cos(u)*size*1.13,a[1]-.012,a[2]+Math.sin(u)*size*.87];
    if(prev)k.tri(prev,peak,pt,color,undefined,[.52*Math.cos(u),.81,.52*Math.sin(u)]);
    prev=pt
   }
  }
 }
}
