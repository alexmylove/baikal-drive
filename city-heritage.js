// Original details in each landmark's existing sector batches.
// The high-detail layer adds no lights, render passes or texture maps.
import {at} from './mesh.js';
import {band} from './city-parts.js';
import {desktopTier} from './desktop-quality.js';

const full=w=>!w.mobile&&desktopTier===0;
const stone=0xe6dcc8,shadow=0x9e927f;

export function portico(world,b,p,foy){
 const S=b.solid,M=b.metal;
 // Four physical supports carry the tiled canopy. Standard column
 // contacts are produced by Batch.box. Keep the centre doors clear.
 for(const x of [-11.34,-3.78,3.78,11.34]){
  S.box(foy,x,-.186,-2.613,.569,4.027,.61,stone);
  S.box(foy,x,-.076,-2.613,.616,.237,.655,0x897d70);
  band(S,foy,x+.066,.16,-2.932,.04,3.618,shadow)
 }
 for(const x of [-6.48,0,6.48]){
  S.box(foy,x,3.26,-3.22,.316,4.841,.265,0xe9e3d6);
  band(M,foy,x,3.31,-3.361,.042,4.69,0xb7b1a3)
 }
 for(let i=0;i<14;i++){
  const x=(i-6.5)*1.62,entry=Math.abs(x)<3.46;
  if(!entry){
   band(S,foy,x,.095,-.374,1.591,2.797,0x56372b);
   band(S,foy,x,1.49,-.388,1.397,1.167,0x3b4141);
   for(const k of [-1,1]){
    band(S,foy,x+k*.371,.166,-.389,.673,1.084,0x8a5838);
    band(S,foy,x+k*.371,.251,-.408,.512,.917,0x65402e)
   }
  }else{
   band(M,foy,x,2.703,-.372,1.583,.117,0x947951);
   band(M,foy,x+.365,1.324,-.405,.136,.136,0xe8c95b)
  }
  if(full(world)){
   band(S,foy,x,4.96,-.154,.039,6.716,0x9e9a8d);
   band(S,foy,x-.129,4.98,-.148,.347,6.681,i%3?0x495663:0x364755)
  }
 }
 // Steel parapet over the foyer, panel joints on the fly tower.
 for(const h of [15.801,16.062])M.box(foy,0,h,-.682,27.522,.057,.063,0x687075);
 for(let j=-5;j<=5;j++)M.box(foy,j*2.719,15.638,-.682,.063,.462,.066,0x666d6e);
 for(const x of [-107.56,-104.24,-100.92,-97.6,-94.28])
  band(S,p,x,26.917,46.881,.035,11.011,0xafa99d);
 for(const h of [28.85,33.41,37.83])band(S,p,-101.48,h,46.844,16.214,.043,0xbaaf9e);
 if(!full(world))return;
 for(let j=0;j<3;j++){
  const x=-107.89+j*.71;
  M.box(p,x,39.128,54.48,.074,1.935,.075,0x777e81);
  M.box(p,x,39.931,54.48,.213,.973,.128,0xbeb9b1)
 }
}

export function museumRelief(world,b,p){
 const S=b.solid,M=b.metal,c=0xfff2d9,dark=0x4f4d45;
 for(let i=-2;i<=2;i++){
  const x=i*4.21;
  // Concentric fanlight beneath an elongated keystone.
  const node=(j,r)=>at(p,x+Math.cos(j*Math.PI/9)*r,9.738+Math.sin(j*Math.PI/9)*r*.97,-.336);
  for(let j=0;j<9;j++)S.quad(node(j,.552),node(j,.619),node(j+1,.619),node(j+1,.552),c);
  band(S,p,x,10.874,-.375,.386,.267,0xcbbb9d);
  band(S,p,x,11.058,-.388,.574,.113,stone);
  if(!i)continue;
  for(const k of [-1,1]){
   const u=x+k*.628;
   band(S,p,u,.878,-.145,1.03,.403,0xd1c4a8);
   band(S,p,u,.915,-.158,.911,.327,0xe8d8b8);
   band(M,p,u,1.934,-.291,.776,.041,dark);
   band(M,p,u,2.063,-.291,.776,.041,dark);
   if(full(world))for(let j=-1;j<=1;j++){
    const a=u+j*.189;
    S.quad(at(p,a-.073,2,-.304),at(p,a,1.924,-.304),at(p,a+.073,2,-.304),at(p,a,2.081,-.304),0xc4bda9)
   }
  }
 }
 for(const k of [-1,1]){
  const x=k*1.49;
  for(const y of [.584,3.821,3.987])band(S,p,x,y,-.778,.477,.059,0xb7ac94);
  for(const y of [.887,2.289])band(S,p,k*.588,y,-.566,.508,.47,0x64331f)
 }
 for(let j=0;j<8;j++){
  const t=j*Math.PI/8,u=(j+1)*Math.PI/8;
  const edge=a=>at(p,1.881*Math.cos(a),4.898+.643*Math.sin(a),-.718);
  S.tri(at(p,0,4.898,-.718),edge(t),edge(u),0xe6d6ad,undefined,[-p.fx,0,-p.fz])
 }
}

export function verandaTrim(world,b,p,l){
 const S=b.solid,cream=0xeee6d0;
 // The projecting green sign and the two thin carved bands
 // sit above the walk. The veranda remains open at street height.
 for(const k of [-1,1]){
  S.box(p,k*1.308,4.271,-1.92,.105,.227,.558,0x6d5943);
  band(S,p,k*2.091,3.37,-2.048,.654,.608,0x327454)
 }
 for(const y of [5.218,7.036])band(S,p,0,y,-1.793,l-.162,.067,cream);
 S.box(p,0,4.045,-1.616,l+.129,.101,.144,0x446450);
 for(let j=0;j<6;j++){
  const x=(l-.45)*((j+.5)/6-.5);
  for(const k of [-1,1]){
   const v=x+k*(l-.45)/12;
   const a=at(p,v,7.091,-1.731),c=at(p,v-k*.431,7.091,-1.731);
   S.tri(k<0?c:a,k<0?a:c,at(p,v,6.748,-1.731),cream,undefined,[-p.fx,0,-p.fz])
  }
  if(!full(world))continue;
  for(let k=-3;k<=3;k++){
   const u=x+k*.238;
   S.quad(at(p,u-.082,6.967,-1.79),at(p,u,6.822,-1.79),at(p,u+.082,6.967,-1.79),at(p,u,7.082,-1.79),cream)
  }
 }
}
