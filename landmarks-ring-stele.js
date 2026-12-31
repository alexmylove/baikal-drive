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

// Trim the one broad entrance apron to the surveyed inner kerb of the
// southern carriageway; the older rectangular cover extended into its lane.
// Keep the original three cells and texture coordinates, cutting only their
// road-facing corners against the actual (almost straight) asphalt edge.
function entranceApron(b,a,c,width){
 const len=span(a,c),n=Math.ceil(len/3.91),colour=b.winter?snow:0xa18b7e;
 const limit=p=>-11440.29+.601*(p[0]+14206.49)-.22-p[1];
 function clipped(poly){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const A=poly[i],C=poly[(i+1)%poly.length],a=limit(A),c=limit(C);
   if(a>=0)out.push(A);
   if((a>=0)!==(c>=0)){
    const t=a/(a-c);out.push(A.map((x,j)=>x+(C[j]-x)*t))
   }
  }
  return out
 }
 for(let i=0;i<n;i++){
  const point=(k,s)=>[...lerp(a,c,k/n,s*width/2),k*len/n/4,s>0?0:width/4];
  const poly=clipped([point(i,1),point(i+1,1),point(i+1,-1),point(i,-1)]);
  if(poly.length<3)continue;
  const xyz=p=>b.xyz(p,.163);
  for(let j=1;j<poly.length-1;j++){
   const tri=[poly[0],poly[j],poly[j+1]],p=tri.map(xyz),uv=tri.flatMap(q=>q.slice(2));
   if(b.mats?.sidewalk)b.paving.tri(...p,colour,uv,[0,1,0]);
   else b.face(p[0],p[1],p[2],p[2],colour)
  }
 }
}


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
  entranceApron(b,gate,lerp(a,c,.477),21.896);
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
  const satin=sheet(0xd4d7d6),joint=sheet(0x737877),edge=metal(0xe4e5df);
  for(const s of sides){
    // Split the wide face at the diagonal joints. The strips share their
    // boundary vertices with the warm reflective sheets on both sides.
    const band=(lo,hi,tone)=>{
      b.face(corner(-s,s,lo[0]),corner(s,s,lo[1]),
        corner(s,s,hi[1]),corner(-s,s,hi[0]),tone);
    };
    let last=[base,base];
    for(let k=0;k<16;k++){
      const y=9.635+.519*k;
      const cut=[y+2.274,y],lip=[cut[0]+.041,y+.041],next=[cut[0]+.104,y+.104];
      band(last,cut,goldGrey);
      band(cut,lip,bronzeDark);
      band(lip,next,edge);
      last=next;
    }
    band(last,[top,top],goldGrey);

    // Slim folded borders run past the horizontal joints uninterrupted.
    const rim=(d,y)=>{
      const p=corner(s,d*s,y);
      p[0]+=.026*s;
      return p;
    };
    b.face(corner(s,s,base),rim(.82,base),rim(.82,top),corner(s,s,top),edge);
    b.face(rim(-.82,base),corner(s,-s,base),corner(s,-s,top),rim(-.82,top),edge);
    const course=(lo,hi,tone)=>b.face(rim(.82,lo),rim(-.82,lo),rim(-.82,hi),rim(.82,hi),tone);
    let bottom=base;
    for(let i=1;i<21;i++){
      const y=base+(top-base)*i/21;
      course(bottom,y-.017,satin);
      course(y-.017,y+.017,joint);
      bottom=y+.017;
    }
    course(bottom,top,satin);
    b.face(corner(s,s,top),rim(.82,top),rim(-.82,top),corner(s,-s,top),silver);
  }
  b.face(corner(-1,-1,top),corner(-1,1,top),corner(1,1,top),corner(1,-1,top),silver);

  // Only the +X face looks along Marshal Zhukov Avenue. Lay the shortened
  // decree on the inclined steel itself, without a vertical backing board.
  const onSteel=(u,y,lift)=>[corner(1,0,y)[0]+.026+lift,y,-u];
  const ink=(u,y)=>b.transform(...onSteel(u,y,.018));
  const w=1.333,h=1.736,y=8.619;
  b.signs.push({p:[ink(-w/2,y),ink(w/2,y),ink(w/2,y+h),ink(-w/2,y+h)],
    w,h,lines:['УКАЗ','ПРЕЗИДЕНТА РОССИЙСКОЙ ФЕДЕРАЦИИ','','ГОРОД ТРУДОВОЙ ДОБЛЕСТИ','','г. ИРКУТСК','02.07.2020'],
    ink:'#42352d',bg:'',face:'Georgia',size:.524});
  // Keep the existing simplified mark parallel to the inscription.
  const stroke=(u,v,x,z,width,lift,tone)=>{
    const dx=x-u,dy=z-v,k=width/(2*Math.hypot(dx,dy));
    const p=(a,c,d)=>onSteel(a+d*dy*k,c-d*dx*k,lift);
    b.face(p(u,v,1),p(x,z,1),p(x,z,-1),p(u,v,-1),tone);
  };
  for(const side of sides){
    stroke(0,10.534,side*.353,10.915,.109,.022,cast);
    stroke(0,10.489,side*.292,10.587,.089,.017,cast);
    stroke(0,10.516,side*.208,10.364,.051,.012,cast);
  }
  stroke(0,10.476,0,10.917,.231,.033,bronzeDark);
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
