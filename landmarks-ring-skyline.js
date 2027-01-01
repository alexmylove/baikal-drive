// Blocks on the two banks beyond the short street chunks. Wall lengths,
// floor counts and roof footprints come from OpenStreetMap. Panel and balcony
// colours are estimated from street-level views of Zhukova and V. Naberezhnaya.
import * as T from 'three';
import {sheet,glass,PI,snow} from './landmarks-masonry.js';
import {reservoirBed} from './landmarks-ring-level.js';
import {tracks} from './landmarks-ring-paths.js';
import {span,heading,lerp,black} from './landmarks-ring-tools.js';

const east=[[549539755,9,0],[679561457,19,1],[679561462,20,1],[679561465,14,1],
  [679561469,16,1],[679561514,12,1],[192900548,1,3]];
const west=[[1244820595,16,2],[1244820596,16,2]];
export const skylineIds=[...east,...west].map(a=>a[0]);

function house(b,[id,levels,kind]){
  const path=tracks[id],ring=path.map(([x,z])=>new T.Vector2(x,z)),reverse=T.ShapeUtils.area(ring)>0;
  let west=kind===2;
  const h=levels*(kind===1?3.215:3.027)+(kind===3?2.16:1.324);
  const x=path.reduce((s,p)=>s+p[0],0)/path.length,z=path.reduce((s,p)=>s+p[1],0)/path.length;
  const y=b.altitude([x,z])-.337;
  const top=path.map(p=>b.xyz(p,y+h,true));
  const white=0xe0dcd2,dark=0x5d5653,glaze=glass(west?0x59707c:0x516671);
  for(const [a,i,j] of T.ShapeUtils.triangulateShape(ring,[]))b.face(top[a],top[j],top[i],null,b.winter?snow:0x787777);
  for(let i=0;i<path.length;i++){
    const j=(i+1)%path.length;
    const a=path[reverse?j:i],c=path[reverse?i:j],w=span(a,c),angle=heading(a,c);
    if(w<.1)continue;
    b.site(lerp(a,c,.5),angle,()=>{
      b.panel(0,-8,0,w,8.52,0,kind===0?0x73554b:dark);
      b.panel(0,h-.291,0,w,.368,.094,b.winter?snow:white);
      if(kind===3){
        b.panel(0,.492,0,w,h-.771,0,0x966b4d);
        if(w>3.64)for(let f=-w/2+1.853;f<w/2-.821;f+=2.344)b.panel(f,1.016,0,1.748,2.966,.138,glaze);
        return;
      }
      if(west&&w>21){
        b.panel(0,.462,0,w,h-.726,0,glaze);
        const cols=Math.floor(w/2.84);
        for(let l=0;l<=cols;l++){
          const strong=l===0||l===cols,center=l===Math.floor(cols*.47)||l===Math.floor(cols*.61);
          b.panel((l/cols-.5)*w,.491,.032,strong?1.77:center?.365:.148,h-.78,.153,center?0xb95535:dark);
        }
        for(let l=1;l<levels;l++)b.panel(0,l*3.023,.014,w,.481,.097,dark);
        return;
      }
      const col=[0,1/3,2/3][kind],tint=[0xe9e9e9,0xe6e1d9,0xafa7a2][kind];
      const n=Math.ceil(w/10.44),m=Math.ceil(levels/3);
      if(b.mats?.modern&&w>2.42){
        for(let l=0;l<n;l++)for(let row=0;row<m;row++){
          const x=w*(l/n-.5),u=x+w/n,Y=.471+(h-.733)*row/m,V=Y+(h-.733)/m;
          const count=Math.max(1,Math.min(3,Math.round((u-x)/3.153)));
          b.modern.quad(b.transform(x,Y,0),b.transform(u,Y,0),b.transform(u,V,0),b.transform(x,V,0),
            tint,[col+.002,.502,col+count/9-.002,.996]);
        }
      }else b.panel(0,.471,0,w,h-.733,0,tint);
      if(west){
        b.panel(0,1.723,0,2.649,h-2.117,.089,dark);
        b.panel(0,1.885,.09,1.971,h-2.53,.042,glaze);
      }
      if(w<8.877||kind===0&&w<11) return;
      const nlog=kind===0?Math.floor(w/10):Math.ceil(w/23);
      for(let j=0;j<nlog;j++){
        const X=w*((j+.5)/nlog-.5),W=Math.min(4.015,w/nlog*.427);
        b.panel(X,3.913,0,W,h-4.839,.639,white);
        b.panel(X,4.311,.647,W-.326,h-5.478,0,glaze);
        for(let f=1;f<levels;f++){
          b.panel(X,f*3.114+.751,.653,W,.643,.057,kind===0?white:0xbdb6ad);
        }
      }
      if(kind===1)b.panel(-w*.421,.432,0,1.061,h-.636,.124,0x96948f);
    },y,true);
  }
  if(kind!==3){
    b.site([x,z],heading(path[0],path[1]),()=>{
      b.box(0,0,0,5.913,2.044,4.119,kind===0?0x958074:0xa69d91);
      b.box(0,2.008,0,6.127,.244,4.452,b.winter?snow:0x726f6f);
      b.box(-1.912,2.179,.413,.094,4.471,.104,black);
    },y+h,true);
  }
}
function margin(b,east){
  // Outside the regular 540 m terrain cells add a coarse, slightly lower
  // duplicate of the surveyed bank. It prevents long views of floating blocks
  // without hiding the native close-up pavement or the water.
  const [x0,z0,n,m,step]=east?[-14121,-11451,39,43,23.384]:[-15045,-11641,30,31,24.435];
  const sample=(i,j)=>{
    const x=x0+i*step,z=z0+j*step;
    const h=b.world?.ground(x,z)??b.altitude([x,z])-.143;
    const y=reservoirBed(x,z,h)-1.624;
    return b.xyz([x,z],y,true);
  };
  const last=Array.from({length:n+1},(_,i)=>sample(i,0));
  for(let j=1;j<=m;j++){
    const now=Array.from({length:n+1},(_,i)=>sample(i,j));
    for(let i=0;i<n;i++){
      const v=[now[i],now[i+1],last[i+1],last[i]];
      const x=x0+(i+.5)*step,z=z0+(j-.5)*step;
      if(east&&z<-11253&&x<-13761)continue;
      if(!east&&((x+14352.86)*-.793-(z+11274.32)*.61<63||x> -14457))continue;
      if(v.every(p=>p[1]+b.base.y<-.27))continue;
      b.slab(...v,b.winter?snow:0xa0b18f,[x/9,z/9,(x+step)/9,(z+step)/9],'turf');
    }
    for(let i=0;i<=n;i++)last[i]=now[i];
  }
}
function trees(b,pairs){
  for(const [a,c,size,rows] of pairs){
    const count=Math.floor(span(a,c)/(size*.396));
    for(let n=0;n<rows;n++)for(let i=0;i<count;i++){
      const p=lerp(a,c,(i+b.random())/count,(n-.18)*size*.48+(b.random()-.5)*2.437);
      const h=b.altitude(p);
      if(reservoirBed(...p,h)<.5)continue;
      b.plant(p,size*(.593+b.random()*.694),Math.floor(b.random()*6),h-1.947);
    }
  }
}
function bank(b){
  // The mapped museum quay. Carry it right down to the local reservoir.
  const edge=[[-14021.57,-11025.81],[-14030.24,-11075.37],[-14018.89,-11128.68],
    [-13992.14,-11152.16],[-13997.78,-11163.59],[-13966.25,-11192.73],[-13955.78,-11179.56],
    [-13898.44,-11224.52],[-13884.13,-11241.42]];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],c=edge[i],len=span(a,c),yaw=heading(a,c);
    const count=Math.ceil(len/9.752);
    for(let j=0;j<count;j++){
      const u=j/count,v=(j+1)/count;
      const at=(t,d,y)=>b.xyz(lerp(a,c,t,d),y,true);
      b.face(at(v,0,-1.763),at(u,0,-1.763),at(u,0,1.861),at(v,0,1.861),0x8e8782);
      const top=[at(u,6.34,1.846),at(v,6.34,1.846),at(v,0,1.861),at(u,0,1.861)];
      b.slab(...top,b.winter?snow:0xb4a594,[0,0,len/count/4,1.585],'sidewalk');
      const part=b.shared?.solid.contact;
      if(part){
        // This is the raised museum quay, including its water-facing
        // wall. Approaching over the ice must not lift a car onto it.
        const world=([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z];
        part.walkQuad({pos:top.flatMap(world),idx:[0,1,2,0,2,3]},0,true);
        const edgeAt=(d,lo,hi,r,id)=>part.edge(world(at(u,d,lo+r)),world(at(v,d,lo+r)),r,hi-lo-2*r,id);
        edgeAt(0,-1.763,1.861,.012,'museum-quay');
        edgeAt(.333,2.886,3,.057,'museum-rail');
        for(const f of [u,u+(v-u)*.5])part.circle(...world(at(f,.333,1.834)),.065,1.154,'museum-post');
      }
      b.rod(at(u,.333,2.943),at(v,.333,2.943),.057,black,4);
      for(const f of [u,u+(v-u)*.5])b.rod(at(f,.333,1.834),at(f,.333,2.988),.065,black,4);
    }
  }
}
export function outerBank(b,isEast){
  margin(b,isEast);
  const list=isEast?[[[-14008,-11116],[-13971,-11002],12.2,3],[[-13964,-11164],[-13862,-11232],11.744,2],
    [[-13930,-11019],[-13908,-10736],16.62,4],[[-13931,-10997],[-13517,-10793],13.47,6],
    [[-13813,-11249],[-13421,-11022],9.792,2],[[-13812,-11294],[-13418,-11068],8.94,1],
    [[-13894,-11047],[-13622,-10957],12.41,3],[[-13719,-11284],[-13444,-11131],12.52,3]]:
    [[[-14556,-11189],[-14374,-11337],10.416,3],[[-14671,-11127],[-14828,-10958],10.834,3],
    [[-14621,-11193],[-14372,-11412],13.438,4],[[-14784,-11057],[-14587,-11246],12.413,4]];
  trees(b,list);
  if(isEast)bank(b);
  for(const part of isEast?east:west)house(b,part);
}

