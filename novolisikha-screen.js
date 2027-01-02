import * as T from 'three';
import {Batch,at,raise} from './mesh.js';
import {tractProfile,westPoint} from './tract.js';

// Views 650–657. Estimated extents and dimensions, on the outside of
// the independent return axis. Leave the path and the next slip road open.
export function noiseScreen(world,b,group,sector,contacts){
 const panels=new Batch(),frame=b.metal;
 const runs=sector===63?[[15868,15986],[15994,16000]]:[[16000,16060]];
 const height=4.2,post=0x657077,trim=0x7e898e;
 function station(s){
  const profile=tractProfile(s),p=westPoint(world.route,s,profile);
  const [x,,z]=at(p,-profile.back*.5-4.4);
  const y=world.contactGround(x,z,world.route.past(x,z));
  return {p,base:[x,y-.35,z]}
 }
 function upright({base:[x,y,z],p}){
  const q={...p,x,y,z};
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(q,.085*u,0,.074*v));
  const top=ring.map(v=>raise(v,height+.38));
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   frame.quad(ring[i],ring[j],top[j],top[i],post)
  }
  frame.quad(top[0],top[1],top[2],top[3],trim)
 }
 for(const [from,to] of runs){
  const n=Math.ceil((to-from)/4);
  let a=station(from);
  upright(a);
  for(let i=1;i<=n;i++){
   const c=station(from+(to-from)*i/n),u=a.base,v=c.base;
   const band=(batch,low,high,tint)=>{
    const l=raise(u,low),r=raise(v,low),h=raise(v,high),k=raise(u,high);
    batch.quad(l,r,h,k,tint);
   };
   band(frame,0,.73,0x899093);
   band(panels,.73,height+.25,0xb0b9bd);
   band(frame,height+.25,height+.35,trim);
   contacts.edge(u,v,.09,height+.35,'novolisikha-screen');
   if(i<n||to!==16000)upright(c);
   a=c
  }
 }
 const material=new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.71,
  depthWrite:false,side:T.DoubleSide});
 material.forceSinglePass=true;
 material.userData.local=true;
 panels.emit(group,material,false,false).name='novolisikha-screen'
}


