// The Irkutsk hydroelectric station is visible down the continuation of
// the right-bank slip road. The carriageway's route is the OSM centreline.
// Height above the headpond and architectural sections are reconstructed.
import * as T from 'three';
import {PI,sides,metal,sheet,glass,snow} from './landmarks-masonry.js';
import {tracks} from './landmarks-ring-paths.js';
import {lerp,heading,span,curb,salt,silver,black} from './landmarks-ring-tools.js';
import {section,pole} from './landmarks-ring-bridges.js';

const crest=4.31, steel=sheet(0x60696d), concrete=0x9b9793, white=0xe6e1d5;
const blue=sheet(0x637b87), safety=sheet(0xe4b733), iron=sheet(0x323d45);
const lead=sheet(0x4a4b4d),ceramic=glass(0x659387);
const arm=[[17.89,4.14],[21.21,-4.76],[24.53,4.14],[29.21,0]];

function tower(b,near){
  const sections=near?[[-1.28,2.184],[2.632,1.968],[6.121,1.749],[9.717,1.519],[12.776,1.314],
      [15.439,1.122],[17.893,.969],[21.203,.853],[24.53,.633],[26.181,.511],[29.21,.105]]:
    [[-4.441,2.421],[3.032,1.907],[10.078,1.539],[17.893,.969],[21.203,.853],[24.53,.633],[29.21,.105]];
  for(let i=0;i<4;i++)b.at(0,0,0,PI*i*.5,()=>{
    b.box(2.093,-1.342,2.093,.861,1.86,.861,concrete);
    b.box(2.093,.51,2.093,.73,.147,.73,iron);
    for(let j=1;j<sections.length;j++){
      const [y,a]=sections[j-1],[h,c]=sections[j];
      b.rod([a,y,a],[c,h,c],.094,steel,4);
      b.rod([-a,y,a],[c,h,c],.053,steel,3);
      if(near||j%2)b.rod([a,y,a],[-c,h,c],.044,steel,3);
      if(near||j%2)b.rod([-c,h,c],[c,h,c],.053,steel,3);
    }
  });
  for(const [h,z] of arm.slice(0,3)){
    const d=Math.sign(z);
    for(const s of sides){
      const p=[s*.233,h+1.173,z+d*.257];
      b.rod([s*.87,h,.837*d],p,.073,steel,3);
      b.rod([s*.81,h+1.219,.79*d],p,.063,steel,3);
      if(near)b.rod([s*.811,h+.346,d*1.72],[s*.681,h+1.215,d*2.613],.044,steel,3);
    }
    b.rod([-.287,h+1.175,z+d*.257],[.287,h+1.175,z+d*.257],.102,steel,4);
    b.rod([0,h-.066,z],[0,h+1.164,z],.085,ceramic,6);
    if(near){
      for(let j=0;j<7;j++)b.rod([0,h+.155+j*.133,z],[0,h+.202+j*.133,z],.149,ceramic,5);
    }
  }
}

export function electricity(b){
  // The two intermediate OSM points without power=tower are cable joints.
  const path=tracks[1178750987].filter((_,i)=>i!==4&&i!==6);
  let prev;
  for(let i=0;i<path.length;i++){
    const p=path[i],a=path[Math.max(0,i-1)],c=path[Math.min(path.length-1,i+1)];
    const yaw=heading(a,c),base=Math.max(2.262,b.altitude(p))-.123;
    b.site(p,yaw,()=>tower(b,i>=4),base,true);
    const pins=arm.map(([h,z])=>b.xyz([p[0]+Math.sin(yaw)*z,p[1]+Math.cos(yaw)*z],base+h,true));
    if(i>0){
      const count=Math.ceil(span(a,p)/17.41),sag=span(a,p)*.0251;
      for(let k=0;k<arm.length;k++){
        const point=t=>pins[k].map((x,j)=>x*t+prev[k][j]*(1-t)-(j===1?sag*4*t*(1-t):0));
        for(let l=0;l<count;l++)b.rod(point(l/count),point((l+1)/count),.027,lead,3);
      }
    }
    prev=pins;
  }
}
function approach(b){
  // The crossings mesh already includes the two slip roads and the first
  // 19 m beyond 80362806. Use the same sampled elevations for the stripes.
  for(const id of [25315090,80362810,80362806]){
    const path=tracks[id],both=id===80362806;
    // The local loop (684103576 and 160558965) shares this kerb from
    // metre 27 to 55. Place the two adjacent lights outside its mouths.
    const outward=id===25315090;
    let length=0,next=6,light=both?23:outward?19.5:41;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],c=path[i],len=span(a,c),yaw=heading(a,c);
      const at=(u,d,h=.044)=>b.xyz(lerp(a,c,u/len,d),h);
      const line=(u,v,d)=>b.face(at(u,d+.058),at(v,d+.058),at(v,d-.058),at(u,d-.058),white);
      while(next<length+len){
        const t=next-length;
        if(both||id===25315090&&next>14&&next<91||id===80362810&&next>20&&next<113){
          for(const d of both?[-3.317,3.317]:[0])line(t,t+3.031,d);
        }
        next+=10.32;
      }
      while(light<length+len){
        const u=(light-length)/len;
        if(both||outward&&light<97||id===80362810&&light<109){
          for(const s of both?sides:[1]){
            const p=lerp(a,c,u,s*(both?8.375:5.371));
            pole(b,...b.xyz(p),yaw+(s===1?PI:0),9.78);
          }
        }
        light+=outward?37.75:34.925;
      }
      if(both){
        for(let j=0;j<14;j++){
          const u=len*j/14,v=len*(j+1)/14;
          for(const s of sides){
            line(u,v,s*.112);
            const d=s*7.199;
            b.rod(at(u,d,.604),at(v,d,.604),.139,salt,4);
            for(const k of [u,(u+v)*.5])b.rod(at(k,d,-.19),at(k,d,.721),.087,steel,4);
          }
        }
      }
      length+=len;
    }
  }
}

function embankment(b){
  const first=tracks[946241779],begin=lerp(first[0],first[1],.0286),start=b.altitude(begin)+.058;
  const ids=[946241779,946241780,176810916,176810915,80362798];
  let phase=0;
  for(const id of ids){
    const path=tracks[id];
    for(let j=1;j<path.length;j++){
      const a=id===ids[0]&&j===1?begin:path[j-1],c=path[j];
      const len=span(a,c),count=Math.max(1,Math.round(len/34.91));
      const height=l=>start+(crest-start)*Math.min(1,l/78);
      for(let k=0;k<count;k++){
        const u=k/count,v=(k+1)/count,t0=phase+len*u,t1=phase+len*v;
        const A=lerp(a,c,u),C=lerp(a,c,v),ya=height(t0),yc=height(t1);
        const structure=id===176810916,near=t0<486||structure;
        section(b,A,C,ya,yc,{w:13.28,lanes:4,median:true,walk:2.127,phase:t0,
          slope:!structure,rail:near,detail:false,posts:near&&len>21});
        if(near)continue;
        b.site(lerp(A,C,.5),heading(A,C),()=>{
          for(const s of sides){
            b.box(0,.438,7.056*s,len/count,.264,.185,salt);
            b.box(0,.989,8.489*s,len/count,.116,.088,steel);
            if(len<18)continue;
            b.box(0,-.074,s*7.723,.181,10.03,.181,salt);
            b.box(0,9.876,s*6.367,.274,.204,2.995,salt);
          }
        },ya,true);
      }
      phase+=len;
    }
  }
  // Slim line of barrier between the existing asphalt and our first section.
  for(const s of sides){
    const a=first[0],c=begin;
    const point=(t,h)=>b.xyz(lerp(a,c,t,s*7.149),h);
    b.rod(point(0,.572),point(1,.572),.139,salt,4);
    for(let j=0;j<5;j++)b.rod(point(j/5,-.19),point(j/5,.714),.087,steel,4);
    for(const d of [.115,3.317]){
      const f=(t,diff)=>b.xyz(lerp(a,c,t,s*d+diff),.049);
      const u=d<1?0:.19,v=d<1?1:.481;
      b.face(f(u,.058),f(v,.058),f(v,-.058),f(u,-.058),white);
    }
  }
}

// Gate gantries on the reservoir side. The two rails run parallel to the
// dam crest. The diagonal columns carry the crossbeam and the yellow cab.
function gantry(b,x){
  b.at(x,-.182,-25.926,0,()=>{
    for(const s of sides){
      const z=11.353*s;
      b.box(0,.381,z,9.917,1.005,1.259,iron);
      for(const q of sides){
        b.box(q*3.481,.051,z,1.427,.672,1.424,steel);
        b.rod([q*3.234,1.172,z],[q*1.737,20.7,z],.579,blue,4);
        b.rod([q*3.282,1.311,z],[q*3.282,19.982,z-1.855*s],.415,blue,4);
        b.rod([q*3.282,14.803,z],[q*3.282,20.032,z-4.119*s],.439,blue,4);
      }
      for(let j=0;j<4;j++)b.box(0,4.814+j*4.039,z,6.314,.329,.622,blue);
      b.box(0,20.086,z,8.293,1.327,2.994,blue);
      b.box(3.488,9.627,z,1.342,1.347,2.167,safety);
      b.box(3.566,10.982,z,1.212,1.064,1.988,glass(0x384c58));
    }
    for(const s of sides){
      b.box(s*2.99,19.719,0,1.058,1.622,27.783,blue);
      b.box(s*3.614,22.367,0,.074,.129,28.294,safety);
      for(let j=0;j<=16;j++)b.box(s*3.614,21.221,-14.079+j*1.756,.071,1.173,.071,safety);
      for(const q of sides)b.rod([s*2.958,20.191,q*1.46],[s*2.958,11.641,q*1.46],.052,iron,4);
    }
    b.box(0,21.109,0,7.452,.288,28.184,steel);
    b.box(0,11.073,0,6.289,.674,3.719,safety);
    b.box(0,21.371,-1.318,7.741,1.768,8.138,safety);
    b.box(0,23.111,-1.318,7.789,1.219,8.241,glass(0x2d3f49));
    b.box(0,24.329,-1.318,7.741,1.771,8.138,safety);
    for(const q of sides){
      for(const z of [-5.289,-3.468,-1.318,.811,2.647])b.box(q*3.911,23.033,z,.096,1.391,.161,safety);
      b.box(q*3.177,22.946,2.794,.112,1.571,.166,safety);
    }
    b.box(0,26.055,-1.318,7.921,.186,8.282,b.winter?snow:0xb6aca2);
  });
}
function control(b,x,dir){
  b.at(x,.041,24.592,dir===-1?PI:0,()=>{
    b.box(0,-29,0,24.369,44.883,20.916,0x84959a);
    b.box(0,14.947,0,25.389,.533,21.919,concrete);
    b.box(0,15.389,0,24.389,2.193,20.929,0xbcb2a0);
    b.box(0,17.549,0,24.538,.223,21.132,b.winter?snow:iron);
    b.box(0,17.647,-6.519,12.328,.839,4.317,white);
    for(let i=0;i<4;i++)b.at(0,0,0,i*PI*.5,()=>{
      const d=i%2?12.193:10.46,n=i%2?6:8;
      for(let j=0;j<n;j++){
        const x=(j-(n-1)*.5)*2.916;
        b.panel(x,-.297,d,2.091,12.433,.061,0xb4a68f);
        for(let l=0;l<2;l++){
          const y=.747+l*6.817;
          b.panel(x,y,d+.066,1.419,3.891,.065,white);
          b.panel(x,y+.133,d+.137,1.115,3.617,.046,glass(0x405a62));
          b.panel(x,y+2.912,d+.188,1.315,.096,.059,white);
        }
      }
      b.sign(0,13.338,d+.137,17.888,1.284,'ИРКУТСКАЯ  ГЭС','#f6f2e5');
    });
    for(const s of sides){
      b.box(s*10.919,17.671,-8.479,.225,5.879,.235,salt);
      b.box(s*10.919,22.177,-8.479,.39,.983,.411,white);
    }
  });
}
function station(b){
  const [a,c]=tracks[176810916];
  b.site(lerp(a,c,.5),heading(a,c),()=>{
    b.box(15,-45.63,1.631,230.019,45.399,23.417,concrete);
    b.box(13.919,-8.216,-25.282,228.419,7.449,30.015,concrete);
    b.box(114.912,-8.217,-47.529,32.119,7.459,15.392,concrete);
    for(const z of [-14.559,-37.266]){
      b.box(8.691,-.789,z,212.586,.473,1.381,concrete);
      b.box(8.691,-.323,z,212.565,.149,.265,iron);
    }
    for(let j=0;j<8;j++){
      const x=-82.22+23.459*j;
      b.box(x,-44.362,-19.589,22.961,39.738,41.01,concrete);
      b.box(x,-.772,-24.998,19.068,.219,16.279,white);
      b.box(x,-.549,-24.998,14.632,.071,11.758,steel);
      for(let k=0;k<6;k++)b.box(x,-.51,-30.329+k*2.154,14.81,.076,.157,silver);
      b.box(x,-46.311,31.889,22.657,22.356,41.791,0x908982);
      for(const q of sides)b.box(x+q*4.723,-42.517,52.897,8.091,14.172,.771,black);
      b.box(x,-24.021,32.938,23.278,11.477,34.019,0x777d7c);
      b.box(x,-13.067,26.711,22.416,.917,17.881,b.winter?snow:0xb7b2aa);
      for(let k=0;k<4;k++){
        const dx=x+(k-1.5)*4.657;
        b.box(dx,-19.619,50.019,2.576,5.751,.256,glass(0x37484e));
        b.box(dx,-18.814,50.191,.098,5.039,.091,white);
      }
    }
    for(let j=0;j<=8;j++)b.box(-93.912+j*23.459,-45.612,33.274,1.793,22.792,45.451,concrete);
    b.box(3.067,-31.237,13.844,218.397,31.302,6.342,0x948e80);
    b.box(1.316,-.197,13.838,209.15,.269,8.313,b.winter?snow:concrete);
    for(let j=0;j<31;j++){
      const x=-91.391+j*6.037;
      b.box(x,-21.321,17.093,4.117,17.791,.123,glass(0x414f55));
      b.box(x,-8.403,17.225,4.178,.256,.139,white);
      b.box(x,-22.913,17.209,.181,20.117,.369,white);
    }
    for(const z of [-38.729,-10.193,17.314]){
      for(let i=0;i<36;i++)b.box(-93.073+i*5.651,-1.21,z,.116,2.543,.116,steel);
      for(const y of [.433,1.299])b.box(5.784,y,z,197.873,.084,.093,steel);
    }
    control(b,-99.737,-1);control(b,108.633,1);
    gantry(b,-49.876);gantry(b,51.613);
  },crest,true);
}
export function dam(b){
  approach(b);
  embankment(b);
  station(b);
}

// The normal urban visibility radius would completely hide the turbine hall
// 2.2 km from the ring. Preserve the haze in front of it and thin the far
// haze gradually on this group's unique materials only.
export function distantPlant(g){
  g.traverse(o=>{
    if(!o.isMesh||!o.material.userData.local)return;
    const m=o.material;
    m.customProgramCacheKey=()=>'ir-hpp-v1';
    m.onBeforeCompile=shader=>{
      const depth='(min(vFogDepth,185.) + max(vFogDepth - 185., 0.) * .191)';
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',
        T.ShaderChunk.fog_fragment.replaceAll('vFogDepth',depth));
    };
  });
  return g;
}

