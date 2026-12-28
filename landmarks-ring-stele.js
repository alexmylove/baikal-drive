// Monument «Иркутск — город трудовой доблести», opened in 2022.
// The real dimensions are 2.5 m of turf, 5.9 m of base and 25.1 m of spire.
import {PI,TAU,sides,sheet,metal,bronze,glow,snow} from './landmarks-masonry.js';
import {steleX,steleZ,steleY,moundRadius,ringLevel} from './landmarks-ring-level.js';
import {curb,black,salt,silver,span,heading,lerp} from './landmarks-ring-tools.js';
import {tracks} from './landmarks-ring-paths.js';
import {seat,bin,postAt,bulbAt,solidAt} from './landmarks-square.js';

const point=[steleX,steleZ],axis=-.415;
const goldGrey=metal(0xc9bdac),pale=sheet(0xd8d0bc),bronzeDark=bronze(0x5d5145);
const cast=bronze(0x8e8477),rust=0x6a4940,flag=0xc21b30;
export const benches=[
  [-14155.18,-11461.91],[-14175.05,-11445.03],[-14229.52,-11488.14],
  [-14214.26,-11512.85],[-14228.21,-11503.46],[-14233.69,-11474.42],
  [-14149.14,-11478.02],[-14155.28,-11505.71],
];

function massing(b){
  const n=64;
  const p=(j,t)=>{
    const a=TAU*j/n,r=moundRadius*t;
    const x=steleX+r*Math.sin(a),z=steleZ+r*Math.cos(a);
    const bare=b.world?.ground(x,z)??b.altitude([x,z])-.132;
    return b.xyz([x,z],ringLevel(x,z,bare)+.03,true);
  };
  for(let i=0;i<n;i++)for(let j=1;j<=9;j++){
    const r=j/9,u=(j-1)/9;
    const q=[p(i,r),p(i+1,r),p(i+1,u),p(i,u)],color=b.winter?snow:0xcccfaf;
    if(b.mats?.turf){
      const uv=(a,c,d)=>[a[0],a[2],c[0],c[2],d[0],d[2]].map(v=>v/6.78);
      b.lawn.tri(q[0],q[1],q[2],color,uv(q[0],q[1],q[2]));
      if(j>1)b.lawn.tri(q[0],q[2],q[3],color,uv(q[0],q[2],q[3]));
    }else b.face(...q,b.winter?snow:0x78844c);
  }
  // Existing footways run in two concentric rings; cover the opening only
  // where the map's schematic paths widen into the paved memorial forecourt.
  for(const [id,width] of [[1410379020,3.319],[1410379021,3.693]]){
    const path=tracks[id];
    for(let i=0;i<path.length;i++){
      const a=path[i],c=path[(i+1)%path.length];
      b.cover(lerp(a,c,-.07),lerp(a,c,1.07),width,0xb7a197,.14);
    }
  }
  // Radial stairways and their granite return walls at the south entrance.
  const a=tracks[1531497381][0],c=tracks[1531497382][0];
  // Stop the broad plaza on the inside of the ring. The final mapped
  // centreline of the narrow footway is too close for a 22 m wide apron.
  const gate=lerp(tracks[1531497388][0],tracks[1531497388][1],.32);
  b.cover(gate,lerp(a,c,.477),21.896,0xa18b7e,.163);
  b.cover(lerp(a,c,.5),lerp(tracks[1531497392][0],tracks[1531497391][0],.5),14.117,0xa58373,.151);
  const stair=(id)=>{
    const [a,c]=tracks[id],dist=span(a,c),top=b.altitude(c)-b.altitude(a)+.639;
    const n=11,w=5.56;
    b.site(a,heading(a,c)-PI/2,()=>{
      b.steps(0,.122,-dist,w,Math.max(.49,top),n,0xad8172,dist/n);
      for(const sign of sides){
        const x=sign*(w/2+.108);
        b.rod([x,.139,.221],[x,top+.129,-dist],.137,0x765247,4);
        b.rod([x,1.146,.21],[x,top+1.137,-dist],.047,silver,6);
        for(let i=0;i<n;i++){
          const f=(i+.5)/n;
          solidAt(b,'stele-rail',.098,1.35,dist/n,x,top*f-.09,-dist*f);
        }
        for(let i=0;i<4;i++)b.box(x,-.027+top*i/3,-dist*i/3,.056,1.193,.064,silver);
      }
    });
  };
  stair(1531497390);
  stair(1531497393);
  const bundle=[[-23.171,14.265],[-20.91,17.584],[-17.231,20.247],
    [-12.854,23.196],[-5.601,25.741],[-.209,26.079],[7.632,25.463],[12.275,23.462]];
  for(let i=0;i<bundle.length-1;i++){
    if(i===2||i===4)continue;
    const a=bundle[i].map((q,i)=>q+point[i]),c=bundle[i+1].map((q,i)=>q+point[i]);
    const d=lerp(a,c,.5);
    b.site(d,heading(a,c),()=>{
      b.box(0,-.268,0,span(a,c)+.069,1.007,.52,rust);
      b.box(0,.734,0,span(a,c)+.115,.137,.599,b.winter?snow:0x97695a);
    });
  }
}
function skirt(b){
  b.box(0,-.18,0,2.978,1.673,2.709,goldGrey);
  b.turn(0,1.397,0,bronzeDark,[[0,0],[0,5.013],[4.041,4.259],[4.451,1.962]],9);
  for(let i=0;i<9;i++)b.at(0,0,0,i*TAU/9,()=>{
    const cc=Math.cos(PI/9),ss=Math.sin(PI/9);
    const quad=(r,y,d)=>[d*r*ss,y,r*cc+.015];
    const q=[quad(5.017,1.413,-1),quad(5.017,1.413,1),quad(4.264,5.433,1),quad(4.264,5.433,-1)];
    b.relief.push(q.map(p=>b.transform(...p)));
    b.rod(q[0],q[1],.047,cast,5);
    b.rod(q[1],q[2],.026,bronzeDark,4);
    b.rod(q[2],q[3],.049,cast,5);
  });
  b.turn(0,5.319,0,pale,[[0,1.968],[.527,1.967],[.581,1.801],[.581,0]],8);
}
function tower(b){
  const corner=(s,d,y)=>{
    const t=(y-5.866)/25.134;
    return [s*(1.413-1.287*t),y,d*(1.042-.433*t)];
  };
  const top=30.993,base=5.847;
  for(const s of sides){
    // Wide tapering faces carry the brass diagonal grooves.
    const bottomLeft=corner(-s,s,base),bottomRight=corner(s,s,base);
    b.face(bottomLeft,bottomRight,corner(s,s,top),corner(-s,s,top),goldGrey);
    for(let k=0;k<16;k++){
      const y=9.635+.519*k;
      const a=corner(-s,s,y+2.274),c=corner(s,s,y);
      a[2]+=.022*s;c[2]+=.022*s;
      b.rod(a,c,.055,bronzeDark,4);
      b.rod([a[0],a[1]+.094,a[2]],[c[0],c[1]+.094,c[2]],.036,pale,4);
    }
    const a=corner(s,s,base),c=corner(s,-s,base),d=corner(s,-s,top),e=corner(s,s,top);
    b.face(a,c,d,e,pale);
    for(let k=1;k<22;k++){
      const y=base+(top-base)*k/22;
      const a=corner(s,s,y),c=corner(s,-s,y);
      a[0]+=.019*s;c[0]+=.019*s;
      b.rod(a,c,.033,bronzeDark,4);
    }
    for(const d of sides)b.rod(corner(s,d,base),corner(s,d,top),.057,silver,5);
    // Emblem and the short inscription, on the narrow faces.
    b.at(s*1.243,9.733,0,PI*s/2,()=>{
      b.panel(0,-1.147,.082,1.354,2.684,.091,pale);
      b.sign(0,-1.114,.193,1.333,1.736,['УКАЗ','ПРЕЗИДЕНТА РОССИЙСКОЙ ФЕДЕРАЦИИ','','ГОРОД ТРУДОВОЙ ДОБЛЕСТИ','','г. ИРКУТСК','02.07.2020'],'#42352d','','Georgia',.524);
      for(const side of sides){
        b.strip(0,.801,side*.353,1.182,.187,.109,.024,cast);
        b.strip(0,.756,side*.292,.854,.187,.089,.018,cast);
        b.strip(0,.783,side*.208,.631,.187,.051,.041,cast);
      }
      b.panel(0,.743,.213,.231,.441,.021,bronzeDark);
    });
  }
}
function standard(b){
  postAt(b,'ring-standard',.346,.489);
  for(let i=0;i<5;i++){
    const tilt=(i-2)*.193;
    const pt=(t,w=0,s=0)=>[Math.sin(tilt)*t+Math.cos(tilt)*w,Math.cos(tilt)*t-Math.sin(tilt)*w,s];
    b.rod(pt(0),pt(4.861),.026,silver,5);
    for(let j=0;j<4;j++){
      const t=1.135+.918*j;
      const v=[pt(t,.019),pt(t,.634,.126*Math.sin(t+i)),pt(t+.925,.652,.114*Math.sin(t+i+1)),pt(t+.925,.019)];
      b.face(...v,flag);
      b.face(...v.reverse(),flag);
      if(j===2){
        b.rod(pt(t+.504,.163,.076),pt(t+.77,.487,.074),.04,0xffd8ab,4);
        b.rod(pt(t+.506,.472,.076),pt(t+.77,.164,.074),.039,0xffd8ab,4);
      }
    }
  }
  b.turn(0,-.044,0,black,[[0,.346],[.413,.371],[.479,0]],7);
}
function lamp(b){
  postAt(b,'ring-lamp',.082,4.74);bulbAt(b,4.22);
  b.box(0,-.501,0,.126,4.386,.129,black);
  b.box(0,3.883,0,.127,.796,.131,0xf5ebcf);
  b.box(0,4.675,0,.137,.067,.145,black);
  for(const s of sides)b.box(s*.061,3.841,0,.025,.861,.144,black);
}
import {mark} from './history-tags.js';
export function labour(b){
  massing(b);
  mark(b,'stele',()=>b.site(point,axis,()=>{skirt(b);tower(b)},steleY,true));
  for(const [x,z] of benches){
    b.site([x,z],Math.atan2(steleX-x,steleZ-z),()=>{
      seat(b);
      b.at(1.472,.003,.026,0,()=>bin(b));
    },.083);
  }
  const main=tracks[1410379020];
  for(let i=0;i<main.length;i+=4){
    const a=main[i];
    b.site(lerp(point,a,1.078),0,()=>lamp(b));
    if(i%8===0)b.site(lerp(point,a,.661),.093,()=>lamp(b));
  }
  for(const [x,z] of [[-25,25],[8,37],[-36,-12],[21,-32],[39,13]])
    b.site([x+steleX,z+steleZ],axis,()=>standard(b));
  for(let j=0;j<34;j++){
    const a=TAU*j/34;
    if(a>5.418||a<.305)continue;
    for(let i=0;i<4;i++){
      const x=steleX+Math.sin(a+i*.019)*39.23,z=steleZ+Math.cos(a+i*.019)*39.23;
      b.grass([x,z],.871+.369*b.random(),i%3);
    }
  }
}
