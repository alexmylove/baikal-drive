import {block} from './lake-fixtures.js';
import {solidAt,postAt} from './landmarks-square.js';
import {mark} from './history-tags.js';
// OSM nodes 1593934019 and 957145955. The deck is based on the wave-shaped
// lookout opened in July 2026. Rectangular coordinates below are measured
// from the centre of the marble stone, with +Z towards the road.
import {PI,TAU,sides,snow,metal,sheet,glass} from './landmarks-masonry.js';
import {black,salt,silver,span,heading} from './landmarks-ring-tools.js';
import {paving} from './landmarks-ring-entrance.js';

export const memorialPoint=[19193.06,31251.44];
// OSM node 957145955, WGS84 51.871847 N, 104.820803 E (Angara outflow).
export const shamanPoint=[18612.69,30950.08];
const wood=0xb36a33,plank=0xd79352,rail=sheet(0x563627),dark=sheet(0x292f33);
const bone=0xe3ded3,marble=0xeee9df,bronze=metal(0x786146),concrete=0xada7a1;


// Both gneiss tips are intentionally small. At normal reservoir levels,
// only roughly a metre of the original ridge remains above the water.
export function shamanRock(b){
  b.site(shamanPoint,1.129,()=>{
    const rock=(x,z,r,h,offset,n)=>{
      const rings=[];
      for(let j=0;j<6;j++){
        const level=[-1.621,-.116,.136,h*.442,h*.821,h][j],size=[1.223,1.11,1,.889,.584,.144][j];
        const pts=[];
        for(let i=0;i<n;i++){
          const a=TAU*(i+.116*Math.cos(4*j+i))/n,R=size*r*(.872+b.random()*.216);
          pts.push([x+R*Math.sin(a)+offset*j/5,level+(b.random()-.5)*.198,z+R*.738*Math.cos(a)]);
        }
        rings.push(pts);
      }
      for(let i=0;i<n;i++){
        const m=(i+1)%n;
        for(let j=1;j<rings.length;j++){
          const a=rings[j-1],c=rings[j],t=b.winter&&j===5?snow:j<3?0x645648:j===5?0xb7a58d:0x95816b;
          b.face(a[i],a[m],c[i],null,t,.692+b.random()*.514);
          b.face(a[m],c[m],c[i],null,t,.651+b.random()*.594);
        }
        b.face(rings[5][i],rings[5][m],[x+offset,h+.096,z],null,b.winter?snow:0xbdb099);
      }
    };
    // Visual faces only: no solid, walk surface, obstacle or physics fixture.
    mark(b,'shaman-rock',()=>{
      rock(-.763,.128,1.068,1.447,.134,12);
      rock(.933,-.059,.827,.883,-.436,11);
      for(let i=0;i<7;i++){
        const a=i/6,r=.128+b.random()*.248;
        rock(-1.728+3.611*a,-.521-b.random()*.222,r,r*.696,.006,6);
      }
    });
    for(let j=0;j<3;j++)for(let i=0;i<34;i++){
      if((j+3*i)%7===0)continue;
      const at=(k,r)=>{
        const a=TAU*k/34,q=.958+Math.sin(k*41.131+j)*.038+.133*j;
        return [Math.sin(a)*(2.067*q+r),.042+j*.013,Math.cos(a)*(q+r)-.447*j];
      };
      b.face(at(i,0),at(i+.81,0),at(i+.81,.064),at(i,.064),0x92acac);
    }
  },0,true);
}

function stone(b){
  b.box(0,.042,0,1.979,.114,1.468,concrete);
  b.box(0,.152,0,1.724,.167,1.211,b.winter?snow:marble);
  const levels=[
    [.276,1.543,1.067,.064], [.455,1.579,1.084,.042],
    [1.046,1.512,1.028,.002], [1.529,1.426,.972,-.037],
    [2.26,1.31,.894,-.139], [2.671,1.272,.849,-.163],
    [3.47,1.233,.823,-.171], [3.557,1.193,.731,-.166]];
  const rows=levels.map(([h,w,d,x],j)=>{
    const pts=[];
    for(const [u,v] of [[-.461,.431],[-.317,.49],[-.114,.5],[.231,.5],[.419,.458],[.498,.289],[.5,-.294],
        [.346,-.479],[.163,-.499],[-.229,-.485],[-.459,-.399],[-.496,-.189],[-.47,.176]]){
      const rough=j>3?.026:.086;
      pts.push([x+u*w+(b.random()-.5)*rough,h+(b.random()-.5)*rough,
        v*d+(b.random()-.5)*rough*1.214]);
    }
    return pts;
  });
  for(let i=0;i<rows[0].length;i++){
    const m=(i+1)%rows[0].length;
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],c=rows[j];
      b.face(a[i],a[m],c[i],null,marble,.876+b.random()*.126);
      b.face(a[m],c[m],c[i],null,marble,.851+b.random()*.17);
    }
    b.face(rows.at(-1)[i],rows.at(-1)[m],[-.163,3.588,0],null,b.winter?snow:marble);
  }
  for(let k=0;k<81;k++){
    const x=(b.random()-.55)*1.23,y=.48+b.random()*1.618;
    const z=.528-.043*y+(b.random()-.5)*.033;
    const size=.037+b.random()*.071;
    b.face([x,y,z],[x+size*.421,y-.026,z+.021],[x+size,y+.094,z],null,bone,.887+b.random()*.203);
  }
  for(let i=0;i<11;i++){
    const x=-.741+.114*i,y=2.133-.057*i;
    b.rod([x,y,.489],[x+.179,y-.154,.516],.063,marble,4);
  }
  b.panel(-.137,2.569,.388,.485,.721,.061,0x423c33);
  b.panel(-.137,2.594,.449,.438,.672,.012,0x261f1b);
  // A small bronze bas-relief on the face of the stone.
  b.oval(-.136,2.973,.47,.104,.144,.041,bronze,10);
  b.oval(-.137,2.748,.476,.152,.108,.043,bronze,10);
  b.oval(-.142,3.064,.489,.117,.086,.051,0x49382a,10);
  b.rod([-.126,3.031,.513],[-.1,2.949,.535],.018,bronze,6);
  b.sign(-.144,2.164,.493,.789,.33,['АЛЕКСАНДР','ВАМПИЛОВ','1937 — 1972'],'#6b625a','','Georgia',.688);
  block(b,'memorial-plinth',-1.07,.041,1.214,.694,.502,.396,bone);
  b.box(-1.07,.529,1.214,.789,.115,.436,marble);
  for(const s of sides)b.box(-1.07+s*.191,.073,1.435,.092,.424,.044,marble);
  // Low square surround and posts at the edge of the paving.
  const floor=b.winter?snow:0xe9e5db;
  for(let i=0;i<6;i++)for(let j=0;j<5;j++)b.box((i-2.5)*.718,.012,(j-1.633)*.729,.706,.107,.717,floor);
  for(let i=0;i<=6;i++){
    const x=(i-3)*.712;
    for(const s of sides)if(i%2===0)block(b,'memorial-marker',x,.076,s*1.821+.261,.104,.347,.104,bone);
  }
  for(const s of sides){
    b.box(s*2.169,.087,.266,.092,.131,3.816,bone);
    b.box(0,.087,s*1.858+.261,4.406,.121,.092,bone);
  }
}

function fencing(b,a,c){
  const n=Math.max(1,Math.round(span(a,c)/1.417));
  b.at((a[0]+c[0])/2,0,(a[1]+c[1])/2,heading(a,c),()=>{
    const step=span(a,c)/n;
    solidAt(b,'memorial-fence',span(a,c),.704,.066,0,-.103,0);
    for(let i=0;i<=n;i++){
      const x=step*(i-n*.5);
      b.box(x,-.103,0,.045,.704,.048,dark);
      if(i===n)continue;
      for(const h of [.07,.566])b.box(x+step*.5,h,0,step,.032,.029,dark);
      for(const k of [.093,.203,.797,.907])b.box(x+step*k,.092,0,.028,.478,.028,dark);
      for(let j=0;j<10;j++){
        const p=t=>[x+step*(.5+.302*Math.sin(t)),.325+.219*Math.cos(t),.007];
        b.rod(p(TAU*j/10),p(TAU*(j+1)/10),.018,dark,4);
      }
      for(const s of sides)b.rod([x+step*.5,.322,.016],[x+step*(.5+.328*s),.305,.016],.018,dark,4);
    }
  });
}

function waveDeck(b){
  const x0=-8.673,x1=13.267;
  const phase=x=>(x-2.441)*.396;
  const wave=x=>-8.557+.93*Math.cos(phase(x));
  const front=x=>-2.849;
  const mat=b.winter?snow:sheet(0x303638);
  const lift=.167;
  const surface=(a,c,z,w)=>{
    const y=lift;
    const q=[[a,y,z(a)],[c,y,z(c)],[c,y,w(c)],[a,y,w(a)]];
    paving(b,q.map(p=>b.transform(...p)),b.winter?snow:0x57595b,
      [a/5.38,z(a)/5.38,c/5.38,w(c)/5.38],'sidewalk');
    const k=q.map(([x,h,z])=>[x,h+.019,z]);
    b.face(...k,mat);
  };
  const n=28,dx=(x1-x0)/n;
  const spans=Array.from({length:n+1},(_,i)=>x0+dx*i);
  for(let i=0;i<n;i++){
    const a=spans[i],c=spans[i+1];
    surface(a,c,front,wave);
    b.face([c,-.102,wave(c)],[a,-.102,wave(a)],[a,.197,wave(a)],[c,.197,wave(c)],dark);
    b.rod([a,.096,front(a)],[c,.096,front(c)],.096,dark,4);
    if(!(i%3)){
      for(const z of [wave(a)+.21,front(a)-.427]){
        b.rod([a,-4.331,z],[a,.108,z],.085,dark,6);
        b.box(a,-.168,z,.283,.279,.283,dark);
      }
    }
    b.rod([a,.023,wave(a)+.084],[a,.023,front(a)],.096,dark,4);
    if(!b.winter){
      // A low-contrast grate over the darker deck. Sparse enough to avoid
      // moiré when the player approaches at road speed.
      for(let j=0;j<4;j++){
        const x=a+(j+.217)*dx/4;
        b.face([x,.196,front(x)],[x+.017,.196,front(x)],[x+.017,.196,wave(x)],[x,.196,wave(x)],0x515455);
      }
      for(let j=1;j<30;j++){
        const z=front(a)-j*.204;
        if(z<Math.max(wave(a),wave(c)))break;
        b.face([a,.196,z],[c,.196,z],[c,.196,z-.017],[a,.196,z-.017],0x515455);
      }
    }
  }
  for(const [a,c,end] of [[x0,-5.631,6.941],[9.939,x1,5.27]]){
    const len=end-front(0);
    surface(a,c,()=>end,front);
    for(let i=0;i<=6;i++)b.box(a+i*(c-a)/6,.19,(end+front(0))*.5,.014,.011,len,0x535655);
    for(let i=0;i<38;i++)b.box((a+c)*.5,.191,front(0)+len*i/38,c-a,.009,.017,0x55595a);
    for(const x of [a,c])b.box(x,-.264,(end+front(0))/2,.121,.437,len,dark);
    if(end<6)b.box((a+c)/2,.063,end+.287,c-a,.039,.574,marble);
  }
  function railing(points){
    const pos=(i,y)=>[points[i][0],y,points[i][1]];
    for(let i=0;i<points.length;i++){
      if(i%2===0||i===points.length-1){
        b.rod(pos(i,.049),pos(i,1.235),.037,silver,6);
        postAt(b,'memorial-post',.053,1.213,points[i][0],.032,points[i][1]);
        b.box(points[i][0],.176,points[i][1],.107,.102,.107,black);
      }
      if(!i)continue;
      b.rod(pos(i-1,1.257),pos(i,1.257),.048,rail,6);
      for(const h of [.341,.548,.762,.956])b.rod(pos(i-1,h),pos(i,h),.009,salt,3);
    }
  }
  railing(spans.map(x=>[x,wave(x)+.074]));
  for(const x of [x0,x1]){
    const a=wave(x),end=x===x0?6.818:5.211;
    railing(Array.from({length:17},(_,j)=>[x,a+(end-a)*j/16]));
  }
  // Two sweeping rows at the July 2026 lookout. The timber courses follow
  // the lake edge. Section lengths and walking gaps are model estimates.
  function bench(a,c,offset,width,boards){
    const edge=x=>wave(x)+offset;
    const base=.194,lip=.575,top=.637;
    const point=(x,y,f)=>{
      const slope=-.93*.396*Math.sin(phase(x));
      const shift=f*width/Math.hypot(1,slope);
      return [x-shift*slope,y,edge(x)+shift];
    };
    const tone=b.winter?snow:plank;
    for(let j=0;j<boards;j++){
      const lo=a+(c-a)*j/boards,hi=a+(c-a)*(j+1)/boards;
      const shade=.89+b.random()*.135;
      for(let k=0;k<3;k++){
        const l=k/3-.5,r=(k+1)/3-.5;
        b.face(point(lo,top,r),point(hi,top,r),point(hi,top,l),point(lo,top,l),
          tone,shade*(k===1?.938:1));
      }
      for(const side of sides){
        const u=side>0?lo:hi,v=side>0?hi:lo,f=side*.5;
        const left=point(u,lip,f),right=point(v,lip,f);
        b.face(point(u,base,f),point(v,base,f),right,left,wood,shade);
        b.face(left,right,point(v,top,f),point(u,top,f),tone,.91);
      }
    }
    for(const side of sides){
      const x=side>0?c:a,f=side*.5;
      b.face(point(x,base,f),point(x,base,-f),point(x,top,-f),point(x,top,f),wood);
    }
    // Short chords track the bends without closing either end of the aisle.
    const n=Math.ceil((c-a)/.94);
    for(let i=0;i<n;i++){
      const u=a+(c-a)*i/n,v=a+(c-a)*(i+1)/n;
      const start=[u,edge(u)],end=[v,edge(v)];
      b.at((u+v)/2,0,(start[1]+end[1])/2,heading(start,end),()=>{
        solidAt(b,'memorial-seat',span(start,end)+.05,top-base,width+.032,0,base);
      });
    }
  }
  // Retain the original number of timber samples and downstream RNG state.
  bench(-7.117,-2.862,1.437,.774,16);
  bench(-1.862,6.665,1.437,.774,32);
  bench(7.665,11.342,1.437,.774,14);
  bench(-5.123,3.672,3.317,.636,32);
  bench(4.672,8.739,3.317,.636,16);
}

function information(b){
  const x=14.686,z=-4.314;
  b.at(x,0,z,-.661,()=>{
    for(const s of sides)block(b,'memorial-board',s*.594,-.861,0,.053,3.119,.061,dark);
    solidAt(b,'memorial-board',1.32,1.079,.057,0,1.148);
    b.box(0,1.148,0,1.32,1.079,.057,0x2d393f);
    b.panel(0,1.196,.03,1.249,.968,.032,0xe8e5dc);
    b.panel(-.374,1.671,.066,.288,.412,.012,0x817771);
    b.sign(.185,1.783,.077,.749,.257,['АЛЕКСАНДР','ВАМПИЛОВ'],'#3d3b39','','Georgia',.769);
    b.sign(0,1.311,.078,1.112,.269,['1937 — 1972','ИРКУТСК • ЛИСТВЯНКА'],'#4b4945');
  });
}
export function vampilov(b){
  const p=b.r.at(67520),yaw=1.5*PI-p.h;
  b.site(memorialPoint,yaw,()=>{
    const terrain=(x,z,w,d,y,m,kind='turf')=>{
      const q=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]].map(([X,Z])=>b.transform(X,y,Z));
      paving(b,q,b.winter?snow:m,[0,0,w/4.871,d/4.871],kind);
    };
    terrain(2.237,2.273,15.683,10.229,.029,0xa2c384);
    // Fine pale aggregate inside the existing iron enclosure.
    const gravel=[[-5.39,.039,6.53],[9.65,.039,6.53],[9.65,.039,-2.62],[-5.39,.039,-2.62]];
    b.face(...gravel,b.winter?snow:0xc8c6bc);
    if(!b.winter)for(let j=0;j<420;j++){
      const x=-5.31+14.89*((j*.61803399)%1),z=-2.56+9.01*((j*.338471)%1);
      const size=.052+.065*(.5+.5*Math.sin(j));
      b.face([x-size,.041,z],[x,.048,z+size],[x+size,.041,z],null,j%3?0xc7c5bb:0xf7f4ed);
    }
    terrain(4.691,5.856,10.376,2.541,.071,0xddd8cf,'sidewalk');
    b.box(4.691,.073,5.856,10.376,.024,2.541,b.winter?snow:marble);
    terrain(13.089,7.011,6.821,3.931,.052,0xbfb8ab,'sidewalk');
    for(let j=0;j<6;j++){
      const x=-1.173+j*.634;
      b.box(x,.044,3.347,.621,.041,2.296,b.winter?snow:marble);
    }
    const fence=[[-5.459,6.774],[-5.459,-2.682],[9.724,-2.682],[9.724,6.611],[2.816,6.611]];
    for(let j=1;j<fence.length;j++)fencing(b,fence[j-1],fence[j]);
    mark(b,'vampilov-lake',()=>stone(b));
    waveDeck(b);
    information(b);
    for(const x of [10.394,13.661,16.299])b.oval(x,.029,8.202,.291,.261,.29,concrete,9);
    if(!b.winter)for(let i=0;i<32;i++){
      const x=(b.random()-.5)*1.626,y=.263+b.random()*.076,z=.856+b.random()*.29;
      b.rod([x-.497,.18,z],[x,y,z],.014,0x58713f,4);
      b.oval(x,y,z,.073,.063,.078,i%3?0x941b22:0xf9dfcd,6);
    }
  },p.y-.011,true);
}

