import {mix,smooth,width,rng} from './route.js';
import {portLevel} from './port-road.js';
import {WALL,shingle} from './lake-steps.js';
import {at} from './mesh.js';

// Run the surface out over the visual terrain cut. The contact grid samples
// these same gravel faces. The footway is supported by a vertical
// wall, even where the width of the parking bays falls away.
export function portShore(world,b){
 const r=world.route,c=b.solid,m=b.metal,snow=world.winter,rand=rng(27615);
 const colors=snow?[0xa0a5ac,0x90929a,0xb7bdc1,0x8e8785,0xbfbfc1]:[0x91857e,0x755f55,0x656361,0x807872,0x79776d,0x5a5d63,0x9b9792];
 const rock=(p,size)=>{
  const phase=rand()*6.28,tilt=rand()-.5,n=5+Math.floor(rand()*3);
  const color=colors[Math.floor(rand()*colors.length)],height=size*(.35+.44*rand());
  const top=[p[0]+tilt*size*.8,p[1]+height,p[2]+tilt*.3*size];
  let prev,first;
  for(let i=0;i<=n;i++){
   const k=phase+6.283*i/n,R=(.8+.3*rand())*size;
   const q=i===n?first:[p[0]+R*Math.cos(k),p[1]-size*.33,p[2]+R*Math.sin(k)*.87];
   if(prev)c.tri(prev,top,q,snow&&i%3===0?0xd4dce4:color,undefined,[.51*Math.cos(k-.47),.86,.51*Math.sin(k-.47)]);
   else first=q;
   prev=q
  }
 };
 function slice(s){
  const p=r.at(s),bank=p.bank;
  // Match the roadway's 2 m chords in the tight taper.
  const a=2*Math.floor(s*.5),edge=mix(width(a).edge,width(a+2).edge,(s-a)*.5);
  const wall=s<=71675?WALL:edge+2.12,lid=portLevel(s,p.y)+.122;
  const xyz=(d,y)=>at(p,d,y-p.y);
  const beach=d=>{
   const dx=d-wall,t=Math.max(0,dx/(bank-wall)),gap=bank-d;
   const crest=(1-smooth(t,0,.91))**1.45;
   const ridge=1.96+.34*Math.cos(.22*s)+.18*Math.sin(.63*s);
   const surf=.056+Math.min(.532,gap*.16)+ridge*crest;
   const noise=(.092*Math.cos(.91*s+d*1.28)+.068*Math.sin(d*1.97-.6*s)+.069*Math.cos(s*.26-d*.82))*smooth(gap,0,2);
   const h=mix(shingle(r,s,d),surf+noise,smooth(s,71671,71698));
   const channel=1-smooth(Math.abs(s-71786),1.37,4.27);
   return xyz(d,mix(h,Math.min(h,.061+.018*gap-.161*smooth(dx,.23,5.3)),channel))
  };
  return {s,wall,lid,bank,xyz,beach}
 }
 let u=slice(71671),post;
 for(let i=1;i<=282;i++){
  const v=slice(71671+i*.5);
  if(u.s>=71675){
   const f=(t,d,h)=>t.xyz(t.wall+d,t.lid+h);
   b.concrete.quad(f(u,0,-5.51),f(v,0,-5.51),f(v,0,0),f(u,0,0),0xa7a39c,[u.s/4,0,v.s/4,1.3]);
   c.quad(f(u,-.28,.001),f(u,.053,.001),f(v,.053,.001),f(v,-.28,.001),snow?0xd9e1e9:0xb1aba3);
   c.quad(f(u,.053,-.14),f(v,.053,-.14),f(v,.053,.001),f(u,.053,.001),0x8f8a82);
   if(u.s%4===0)c.rod(f(u,.012,-4.73),f(u,.012,-.143),.021,0x635c54,4);
   if(u.s<71696){
    if(!post||u.s%2===0){
     if(post){
      // A one-metre lead-in is shorter than the general rod threshold.
      c.contact?.edge(f(post,-.091,.172),f(u,-.091,.172),.035,.868,'quay-rail');
      for(const h of [.172,.914,1.04])m.rod(f(u,-.091,h),f(post,-.091,h),h===1.04?.035:.021,0x303636,5);
      m.rod(f(post,-.091,.192),f(u,-.091,.898),.016,0x303636,5);
      m.rod(f(u,-.091,.192),f(post,-.091,.898),.016,0x303636,5)
     }
     m.rod(f(u,-.091,0),f(u,-.091,1.079),.054,0x343b40,5);post=u
    }
    if(v.s===71696){
     // The three visible bars formerly ran two metres beyond their collider.
     c.contact?.edge(f(post,-.091,.172),f(v,-.108,.172),.035,.868,'quay-rail');
     for(const h of [.172,.914,1.04])m.rod(f(v,-.108,h),f(post,-.091,h),.032,0x343b40,5)
    }
   }
  }
  // Twenty narrow strips fan open from the small beach. Use metric UVs
  // so the size of the shingle does not stretch as the strand widens.
  const land=(k,t)=>mix(t.wall-.13,t.bank+2.94,k/20);
  const mark=b.gravel.pos.length/3,gravel=b.gravel;
  for(let k=0;k<=20;k++)for(const p of [u,v]){
   const d=land(k,p),a=p.beach(d),t=smooth(a[1],-.08,.571);
   const detail=.972+.084*Math.sin(p.s*.72+d*.84)*Math.cos(.331*p.s-d);
   const shade=detail*mix(snow?.34:.392,1,t)*mix(.63,1,smooth(d-p.wall,0,.78));
   gravel.vertex(a,[0,1,0],snow?0xd9e1eb:0xbdb6b0,d/2.69,p.s/2.69,shade)
  }
  for(let k=mark;k<mark+40;k+=2)gravel.idx.push(k,k+2,k+3,k,k+3,k+1);
  const beach=slice(u.s+.08+.37*rand());
  for(let j=0;j<12;j++){
   const t=rand(),d=mix(beach.wall+.121,beach.bank+.26,t),p=beach.beach(d);
   const coarse=smooth(beach.s,71675,71709)*(1-smooth(t,.23,.69));
   const size=(.083+.42*coarse)*(.29+rand()**1.62);
   if(Math.abs(beach.s-71786)>1.65||t>.41)rock(p,size)
  }
  u=v
 }
 // Return face of the ferry landing at the end of the beach.
 const stop=u.bank+.371;
 // The exposed vertical return previously had a drawable face but no collision.
 // Order from street to lake makes the outward normal point to the beach. Reuse the
 // established one-sided quay rule: catch returning cars but do not eject falling cars.
 // End below the cap so traffic on the upper landing remains unimpeded.
 c.contact?.edge(u.xyz(3,-1.167),u.xyz(stop,-1.167),.034,3.315+1.167-.10,'quay-face');
 b.concrete.quad(u.xyz(stop,-1.167),u.xyz(3,-1.167),u.xyz(3,3.315),u.xyz(stop,3.315),0xa69d91,[0,0,4.11,1.32]);
 c.quad(u.xyz(stop,3.315),u.xyz(4.62,3.315),u.xyz(4.62,3.19),u.xyz(stop,3.19),0xd3cabc)
}
