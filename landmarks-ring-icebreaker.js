// Museum icebreaker "Angara", OSM 192900603 and access pier 350927759.
// 61 by 10.7 m, 1900. Two raked white funnels and a black riveted hull.
import {PI,TAU,sides,snow,metal,sheet,glass} from './landmarks-masonry.js';
import {Ship} from './landmarks-ships.js';
import {span,heading,lerp,black,salt} from './landmarks-ring-tools.js';

const iron=sheet(0x282728),white=sheet(0xf6f3eb),cream=0xe6e1d3,rust=0xa6362b;
const red=sheet(0xb4262a),zinc=metal(0xaaa79c),bronze=sheet(0x927c54);
const size=[-14049.81,-11140.649],yaw=-.527;
function funnel(b,z){
  const pt=(a,h,r)=>[Math.sin(a)*r,5.723+h,z+Math.cos(a)*r+h*.117];
  const profile=[[0,1.52],[.441,1.41],[6.523,1.31],[7.411,1.304],[8.013,1.297],[8.148,1.382],[8.306,1.349],[8.297,1.171],[7.631,1.161]];
  const shades=[cream,white,red,white,zinc,white,iron,iron];
  for(let i=0;i<16;i++){
    const a=TAU*i/16,c=TAU*(i+1)/16;
    for(let k=0;k<shades.length;k++){
      const v=profile[k],w=profile[k+1];
      b.face(pt(a,...v),pt(c,...v),pt(c,...w),pt(a,...w),shades[k]);
    }
    b.face(pt(a,7.636,1.16),pt(c,7.636,1.16),pt(c,7.634,.001),null,iron);
  }
  for(const s of sides)b.rod([0,5.763,z+s*4.278],[0,11.917,z+s*1.288+.702],.026,iron,4);
}
function starboard(b){
  b.hull(61,10.7,3.911,4.027,[[-1,.012,1.292],[-.956,.171,1.096],[-.868,.413,.823],
    [-.758,.724,.554],[-.62,.913,.287],[-.467,.996,.087],[-.26,1,0],[.176,1,0],
    [.471,.989,.035],[.679,.919,.104],[.814,.712,.204],[.92,.441,.322],[.973,.247,.411],[1,.039,.47]],
    {side:iron,accent:iron,cap:black,chine:rust,surface:b.winter?snow:0x9d8b73});
  b.house(-20.321,13.618,8.371,3.884,2.382,white,red,0,1.983);
  b.house(-18.781,-11.168,7.317,6.244,2.027,white,white,.069,1.281,true);
  b.box(0,8.242,-14.971,7.691,.132,7.662,b.winter?snow:white);
  b.box(0,4.096,18.761,5.42,1.054,6.441,white);
  b.rail([[-3.61,8.359,-11.282],[-3.61,8.359,-18.483],[3.61,8.359,-18.483],[3.61,8.359,-11.282]],.789,white,2,1.271,.034);
  for(const s of sides){
    b.at(s*5.187,0,0,s*PI/2,()=>{
      for(let j=0;j<20;j++){
        const x=(j-9.5)*1.716;
        b.arch(x,3.212,.157,0,.142,.017,cream,6);
        b.arch(x,3.212,.183,0,.101,.017,iron,6);
      }
    });
    b.at(s*4.251,0,0,s*PI/2,()=>{
      for(let k=0;k<12;k++)b.porthole(s*(-12.617+k*2.319),5.231,.025,.201);
      for(const x of [-10.36,.231,8.679])b.ring(x,5.938,.191,.473,.064);
    });
    b.box(s*4.367,4.768,-15.094,.109,1.011,9.127,white);
    for(let j=0;j<5;j++)b.box(s*4.437,4.878,-18.424+j*1.663,.036,.629,1.132,glass(0x3e555c));
    b.box(s*4.327,5.947,-3.449,.163,.189,33.382,red);
    const rail=b.sections.map(p=>[p[0]*s*.984,p[1],p[2]]);
    b.rail(rail,.819,white,2,2.24,.028);
    for(const z of [-1.503,11.119]){
      const x=s*2.244;
      b.turn(x,6.032,z,white,[[0,.315],[1.281,.263],[2.033,.311],[2.281,.38]],8);
      b.rod([x,8.096,z],[x+.418*s,8.513,z-.389],.438,white,8);
      b.rod([x+.413*s,8.507,z-.385],[x+.477*s,8.568,z-.44],.377,rust,8);
    }
  }
  for(const z of [-5.941,5.613])funnel(b,z);
  for(const [z,y,h] of [[-21.398,4.364,12.493],[19.021,5.133,10.411]]){
    const tip=[0,y+h,z+h*.11];
    b.rod([0,y,z],tip,.104,white,8);
    b.box(0,y+h*.632,z+.691,4.331,.092,.096,white);
    for(const s of sides)b.rod([s*4.264,y,z-1.771],tip,.019,iron,4);
    b.rod([0,y,z+Math.sign(z)*7.186],tip,.024,iron,4);
  }
  b.rod([0,16.855,-20.024],[0,15.542,20.163],.017,iron,4);
  b.flag(0,13.331,-20.39,1.38);
}
import {mark} from './history-tags.js';
export function museum(b){
  const ship=new Ship(b.winter);
  ship.batches=b.batches;
  mark(ship,'icebreaker',()=>ship.at(...b.xyz(size,-.092,true),yaw,()=>starboard(ship)));
  b.site(size,yaw,()=>{
    for(const s of sides)b.at(s*3.927,0,-23.151,s*PI/2+s*.403,()=>{
      b.sign(0,3.677,.145,5.674,.749,'А Н Г А Р А','#f5ede1');
    });
  },-.092,true);
  const a=[-14039.67,-11142.216],c=[-14001.142,-11121.394],length=span(a,c);
  b.site(lerp(a,c,.5),heading(a,c),()=>{
    b.box(0,0,0,length,.454,2.537,iron);
    b.box(0,.462,0,length,.149,2.397,b.winter?snow:0x998e79);
    for(const s of sides){
      for(let j=0;j<=16;j++){
        b.box(length*(j/16-.5),.579,s*1.19,.065,1.049,.064,iron);
        if(j%4===0)b.box(length*(j/16-.5),-5.217,s*.869,.278,5.253,.269,iron);
      }
      for(const y of [.746,1.251,1.603])b.box(0,y,s*1.19,length,.048,.045,iron);
    }
  },1.049,true);
}
