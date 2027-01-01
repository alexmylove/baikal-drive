// Two neighbouring fountains. The horizontal water level is deliberately
// independent of the slope. The surrounding apron meets the DEM at its rim.
import {PI,TAU,sides,sheet,snow} from './landmarks-masonry.js';
import {level,place} from './landmarks-kirov-garden.js';
import {seat,bin,postAt} from './landmarks-square.js';
import {spray} from './landmarks-spray.js';

const iron=sheet(0x252326),lip=sheet(0x393435),granite=0x875648,stone=0xb9b7af;
const basins=[
  // Fitted circles of the OSM rings 43932029 and 195680621.
  {x:-18334.11,z:-15329.21,r:9.785,step:.199,water:.321,walk:17.27},
  {x:-18279.69,z:-15137.18,r:3.86,step:.158,water:.447,walk:6.11},
];
function pad(b,basin){
  const {x,z,r,step,walk}=basin;
  const n=r>5?48:32,y=level(b,x,z,step);
  const point=(k,t)=>{
    const a=TAU*k/n,rad=r-.237+(walk-r+.237)*t;
    const px=x+rad*Math.sin(a),pz=z+rad*Math.cos(a);
    const py=level(b,px,pz,r>5?.175:.042);
    return [px-b.base.x,y+(py-y)*t,pz-b.base.z];
  };
  const emit=(a,c,d,e,m,uv)=>b.mats?.sidewalk?b.paving.quad(a,c,d,e,m,uv):b.face(a,c,d,e,m);
  const colors=b.winter?[snow,snow,snow,snow]:[0xbe9d87,0x966f58,0xb89c85,0xb79a87];
  const radii=[0,.188,.243,.652,1];
  for(let i=0;i<n;i++)for(let j=1;j<radii.length;j++){
    const t=radii[j],u=radii[j-1],s=TAU*(walk+r)/(2*n*5.41);
    emit(point(i,t),point(i+1,t),point(i+1,u),point(i,u),colors[j-1],
      [i*s,u*(walk-r)/5.41,(i+1)*s,t*(walk-r)/5.41]);
  }
}
function column(b){
  b.turn(0,.034,0,granite,[[0,1.329],[.603,1.328],[.664,1.265],[.691,1.254],
    [.743,1.206],[2.186,1.014],[2.249,.927],[2.257,0]],8);
  b.turn(0,2.284,0,iron,[[0,.81],[.108,.788],[.178,.697],[.422,.573],
    [.509,.564],[.578,.688],[.631,.689],[.701,.554],[.797,.478],
    [.882,.896],[.989,1.661],[1.097,1.853],[1.286,1.932],[1.381,1.953],
    [1.459,2.032],[1.511,2.016],[1.567,2.081],[1.623,2.098],[1.711,1.951],
    [1.716,1.913],[1.583,1.858],[1.536,0]],32,true);
  b.turn(0,3.813,0,b.winter?snow:iron,[[0,1.867],[.108,1.876],[.109,.258]],32);
  b.turn(0,3.871,0,iron,[[0,.281],[.214,.196],[.294,.213],[.382,.149],[.487,.047]],12,true);
  // Scallops, spouts and tiered catch bowls.
  // Swept iron ribs follow the underside rather than sinking into it.
  for(let j=0;j<56;j++)b.at(0,3.304,0,j*TAU/56,()=>{
    const profile=[[-.164,.902],[-.068,1.67],[.047,1.862],[.287,1.969]];
    for(let i=1;i<profile.length;i++){
      const [y,z]=profile[i-1],[u,v]=profile[i];
      for(const s of sides){
        const q=[[0,y,z+.046],[0,u,v+.046],[s*.054,u,v-.018],[s*.054,y,z-.018]];
        if(s>0)q.reverse();
        b.face(...q,s>0?lip:iron)
      }
    }
  });
  for(let j=0;j<8;j++)b.at(0,0,0,j*PI/4,()=>{
    // April 2026 drained basin: circular outlets over fluted cups.
    // The octagonal pedestal tapers towards the collar.
    const rim=(k,r,d)=>[r*Math.cos(TAU*k/12),1.632+r*Math.sin(TAU*k/12),d-.134*r*Math.sin(TAU*k/12)];
    for(let j=0;j<12;j++){
      b.face(rim(j,.156,1.053),rim(j+1,.156,1.053),rim(j+1,.109,1.076),rim(j,.109,1.076),lip);
      b.face(rim(j,.109,1.076),rim(j+1,.109,1.076),rim(j+1,.109,1.046),rim(j,.109,1.046),iron);
      b.face(rim(j,.109,1.046),rim(j+1,.109,1.046),[0,1.632,1.046],null,0x171515)
    }
    b.turn(0,1.026,1.071,lip,[[0,.069],[.044,.178],[.16,.258],
      [.221,.293],[.265,.302],[.271,.241],[.231,0]],10,true);
    b.rod([0,3.874,1.77],[0,4.087,2.123],.047,lip,6);
  });
}
function central(b){
  const basin=basins[0],{x,z,r,step}=basin;
  pad(b,basin);
  place(b,x,z,0,()=>{
    postAt(b,'park-fountain',r,.89,0,-.28);
    b.turn(0,-1.23,0,granite,[[0,r],[1.287,r],[1.299,r-.022],[1.641,r-.025],
      [1.657,r],[1.744,r],[1.774,r-.028],[1.776,r-.422]],54,true);
    b.turn(0,.546,0,stone,[[0,r-.422],[-.471,r-.485],[-.496,0]],54);
    // Carry the 54 cap joints down the same radial planes.
    for(let i=0;i<54;i++)b.at(0,0,0,TAU*i/54,()=>b.panel(0,.086,r-.035,.021,.517,.028,0x58372d));
    if(b.winter){
      b.turn(0,.084,0,snow,[[0,r-.471],[.087,r-.424],[.118,0]],48);
      b.turn(0,.544,0,snow,[[0,r-.012],[.057,r-.066],[.069,r-.41]],48);
    }
    // Profile and joints in the red granite coping at street viewing height.
    b.turn(0,.491,0,b.winter?snow:0xa9715b,[[0,r+.04],[.082,r+.04],[.113,r-.017],[.113,r-.45]],54);
    for(let j=0;j<54;j++)b.at(0,0,0,j*TAU/54,()=>b.box(0,.6,r-.206,.025,.009,.465,b.winter?snow:0x68423a));
    column(b);
  },step);
  for(const a of [.681,1.554,2.14,3.171,4.08,4.694,5.25,5.79]){
    const px=x+17.774*Math.sin(a),pz=z+17.774*Math.cos(a);
    place(b,px,pz,a+PI,()=>{
      seat(b);
      b.at(1.559,0,0,0,()=>bin(b));
    });
  }
}

// The historical Tikhvin basin is shown dry, as on pre-work photos.
// The raised cup and spire shown in the renovation proposal are omitted.
function tikhvin(b){
  const basin=basins[1],{x,z,r,step}=basin;
  pad(b,basin);
  place(b,x,z,0,()=>{
    postAt(b,'park-fountain',r,.74,0,-.25);
    b.turn(0,-.96,0,0x6a5651,[[0,r],[.992,r],[1.049,r-.113],[1.283,r-.114],
      [1.32,r],[1.403,r],[1.442,r-.052],[1.444,r-.337]],36);
    b.turn(0,.481,0,b.winter?snow:0x88857c,[[0,r-.337],[-.308,r-.423],[-.41,0]],36);
    b.turn(0,.104,0,lip,[[0,.346],[.079,.341],[.087,.097],[.31,.064]],12);
  },step);
}

export function runningKirov(route,world){
  const {x,z,r,step,water}=basins[0];
  const surface=Array.from({length:54},(_,i)=>[Math.sin(TAU*i/54)*(r-.396), Math.cos(TAU*i/54)*(r-.396)]);
  const jets=[[0,0,3.239,0,0,479,1.121,4.24-water,3.909-water]];
  for(let i=0;i<8;i++){
    const a=TAU*i/8,dx=Math.sin(a),dz=Math.cos(a);
    jets.push([dx*2.085,dz*2.085,.137,dx*5.442,dz*5.442,242,.259,4.025-water]);
    jets.push([dx*7.527,dz*7.527,.137,dx*.224,dz*.224,48,.811]);
    jets.push([dx*1.074,dz*1.074,.039,dx*.601,dz*.601,49,.112,1.579-water]);
    jets.push([dx*.111,dz*.111,2.218,dx*1.137,dz*1.137,59,.71,4.166-water,3.919-water]);
  }
  const g=spray(surface,jets,579);
  g.position.set(x,(world?.paving(x,z)??route.past(x,z).y+.029)+step+water,z);
  return g;
}
export {central,tikhvin};
