// The white octagonal memorial chapel on the site of the former cathedral.
// Ring sizes and principal axes are derived from OSM 80927111.
import {PI,TAU,sides,glass,sheet,metal,bronze,gold,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';
import {garden} from './landmarks-kirov-paths.js';
import {seat,lantern,bin,edging,blossoms} from './landmarks-square.js';

const lime=0xfffcf4,stone=0xe6e1d7,shadow=0xb9b5b3,skirt=sheet(0x302e32);
const roof=sheet(0x3c4657),lattice=sheet(0x323234),lightGold=metal(0xffcc66);
const curb=0xbba691;

export function centre(id){
  const ring=garden[id];
  return ring.reduce(([x,z],[a,c])=>[x+a/ring.length,z+c/ring.length],[0,0]);
}
export function level(b,x,z,h=0){
  return (b.world?.paving(x,z)??b.r.past(x,z).y+.029)-b.base.y+h;
}
export function place(b,x,z,yaw,build,h=0){
  b.at(x-b.base.x,level(b,x,z,h),z-b.base.z,yaw,build);
}
export function vertex(b,x,z,h=0){
  return [x-b.base.x,level(b,x,z,h),z-b.base.z];
}

function archway(b,stairs){
  const r=.712,w=2.432,z=2.943,y=5.095;
  b.arch(0,y,z+.03,r+.012,r+.159,.062,lime,10);
  for(const s of sides){
    b.box(s*(w/4+r*.5),1.726,z-.319,w/2-r,y-1.727,.637,lime);
    b.panel(s*.794,1.763,z-.044,.174,y-1.759,.119,lime);
    b.turn(s*1.065,1.729,z+.049,lime,[[0,.221],[.123,.207],[.225,.134],
      [2.302,.137],[2.415,.214],[2.466,.224],[2.538,.108]],8,true);
    b.panel(s*1.041,4.228,z,.404,.119,.237,stone);
    b.panel(s*1.041,4.351,z,.452,.103,.28,lime);
    if(!stairs){
      b.panel(s*.663,.416,z+.19,1.182,.537,.11,stone);
      b.arch(s*.663,.943,z+.307,.431,.543,.133,lime,8);
      b.arch(s*.663,.943,z+.263,.337,.426,.081,shadow,8);
      b.arch(s*.663,.943,z+.274,0,.331,.077,lime,8);
    }
  }
  b.vault(0,y,z,r,6.177,.657,lime,10);
  b.arch(0,4.634,z+.058,1.083,1.211,.108,lime,12,1.211);
  for(let j=0;j<12;j++){
    const a=PI*(j+.5)/12;
    b.panel(Math.cos(a)*1.063,4.536+1.238*Math.sin(a),z+.026,.124,.141,.131,stone);
  }
  b.panel(0,1.577,z-.206,w,.162,.613,lime);
  if(stairs){
    b.steps(0,0,z+.161,1.986,1.733,9,skirt,.257);
    for(const s of sides)b.at(s*1.044,0,z,PI*.5,()=>{
      b.strip(-.046,1.739,-2.631,.065,-.076,.267,.158,skirt);
    });
  }
  for(const s of sides){
    for(let i=0;i<5;i++){
      const cy=2.253+i*.691,cx=s*.288;
      const point=k=>[cx+.232*Math.sin(TAU*k/8),cy+.329*Math.cos(TAU*k/8)];
      for(let k=0;k<8;k++)b.strip(...point(k),...point(k+1),z-.137,.018,0,lattice);
    }
    b.panel(.585*s,1.772,z-.136,.026,3.669,0,lattice);
  }
  b.panel(0,1.782,z-.141,.029,3.844,0,lattice);
  b.panel(0,2.994,z-.113,1.421,.028,0,lattice);
}
function cupola(b){
  b.turn(0,6.124,0,lime,[[0,2.703],[.272,2.718],[.393,2.747]],38,true);
  b.turn(0,6.482,0,roof,[[0,2.774],[.124,2.798],[.628,2.378]],34,true);
  b.turn(0,7.084,0,lime,[[0,2.367],[.086,2.437],[.511,2.427],[.566,2.489]],38,true);
  b.turn(0,7.613,0,roof,[[0,2.473],[.106,2.463],[.175,2.327]],38,true);
  const section=[[0,2.32],[.56,2.182],[1.144,1.897],[1.651,1.451],[1.984,.967],[2.153,.647]];
  b.turn(0,7.78,0,gold,section,36,true);
  for(let j=0;j<24;j++)b.at(0,7.78,0,TAU*j/24,()=>{
    b.box(0,-1.62,2.711,.232,.267,.082,lime);
    b.strip(-.265,-.504,0,-.191,2.423,.057,.032,stone);
    b.strip(.265,-.504,0,-.191,2.423,.057,.032,stone);
    if(j%2)return;
    for(let k=0;k<section.length-1;k++){
      const [y,r]=section[k],[h,u]=section[k+1];
      for(const d of sides){
        const a=d*(k%2?PI/12:0),c=d*(k%2?0:PI/12);
        b.rod([Math.sin(a)*r,y,Math.cos(a)*r],[Math.sin(c)*u,h,Math.cos(c)*u],.012,metal(0xd2912c),4);
      }
    }
  });
  b.turn(0,9.819,0,lightGold,[[0,.773],[.173,.893],[.224,.857],[.329,.587],
    [.613,.286],[.773,.24],[.828,.269],[.919,.177],[1.199,.136],[1.404,.232],
    [1.587,.161],[1.652,.052]],16,true);
  b.box(0,11.457,0,.086,1.683,.079,lime);
  b.box(0,12.476,0,.956,.077,.081,lime);
  b.box(0,11.807,0,.529,.069,.076,lime);
  for(const [x,y] of [[-.502,12.521],[.502,12.521],[0,13.139],[0,12.512],[0,11.853]])
    b.turn(x,y-.092,0,gold,[[0,.016],[.053,.091],[.132,.087],[.176,.017]],7,true);
}

export function chapel(b,id){
  const [x,z]=centre(id);
  place(b,x,z,-3*PI/8,()=>{
    b.turn(0,-.739,0,skirt,[[0,3.479],[1.041,3.479],[1.041,0]],8);
    b.turn(0,.302,0,lime,[[0,3.423],[1.236,3.413],[1.301,3.522],[1.426,3.511],[1.427,0]],8);
    for(let k=0;k<8;k++)b.at(0,0,0,k*PI/4,()=>archway(b,k%2===0));
    // Interior icon and lectern read through the tall openings.
    b.turn(0,1.72,0,skirt,[[0,.507],[.147,.513],[1.629,.36],[1.69,.448]],8);
    b.panel(0,3.416,-.211,.724,.923,.223,gold);
    b.panel(0,3.495,.021,.542,.733,.021,bronze(0x785131));
    b.arch(0,3.996,.068,0,.18,.018,lightGold,8);
    cupola(b);
  },.012);
}
