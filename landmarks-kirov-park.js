// Kirov Square. Bed edges and the two large axial walks follow OSM.
// Short spans stay close to the road/DEM blend, even on the east edge.
import * as T from 'three';
import {PI,TAU,sides,glass,sheet,metal,bronze,snow,glow} from './landmarks-masonry.js';
import {garden} from './landmarks-kirov-paths.js';
import {centre,place,vertex,level} from './landmarks-kirov-garden.js';
import {seat,bin,edging,blossoms,postAt,solidAt,bulbAt} from './landmarks-square.js';
import {Batch} from './mesh.js';
import {desktopTier} from './desktop-quality.js';
import {bush} from './verge.js';
import {earthSampler} from './road-ground.js';

const iron=sheet(0x282e2d),trim=sheet(0x47473c),lamp=glow(0xfff6de),granite=0x985e4b;
const curb=0xbcb29f,brass=bronze(0xb28949),grass=0x829453,walkway=0xc4a08d;
function walk(b,path,m=walkway,height=.029,turf=false){
  const ring=path.map(([x,z])=>new T.Vector2(x,z)),points=path.map(([x,z])=>vertex(b,x,z,height));
  const mat=turf?b.mats?.turf:b.mats?.sidewalk;
  for(const [a,i,j] of T.ShapeUtils.triangulateShape(ring,[])){
    const corners=[points[a],points[j],points[i]],c=b.winter?snow:m;
    if(mat)(turf?b.lawn:b.paving).tri(...corners,c,corners.flatMap(([x,y,z])=>[x/5.38,z/5.38]));
    else b.face(...corners,null,c);
  }
}
function ribbon(b,a,c,w,height=.029,m=walkway){
  const [x,z]=a,[u,v]=c,l=Math.hypot(u-x,v-z);
  const piece=(t,d)=>[x+t*(u-x)+d*(v-z)/l,z+t*(v-z)-d*(u-x)/l];
  const n=Math.max(1,Math.ceil(l/4.031));
  for(let j=0;j<n;j++)
    walk(b,[piece(j/n,w/2),piece((j+1)/n,w/2),piece((j+1)/n,-w/2),piece(j/n,-w/2)],m,height);
}
function lawn(b,id,shrubs=false){
  const path=garden[id];
  const [x,z]=centre(id);
  const raised=id===264114492;
  walk(b,path,0xe7eece,raised?.19:.039,true);
  for(let i=0;i<path.length;i++){
    const [a,c]=path[i],[u,v]=path[(i+1)%path.length];
    const dist=Math.hypot(a-u,c-v),n=Math.ceil(dist/5.26);
    for(let j=0;j<n;j++){
      const t=(j+.5)/n;
      place(b,a+(u-a)*t,c+(v-c)*t,Math.atan2(c-v,u-a),()=>{
        b.box(0,raised?-.04:-.196,0,dist/n+.008,.284,.128,b.winter?snow:curb);
        if(raised)solidAt(b,'raised-planter',dist/n+.008,.284,.128,0,-.04,0);
      });
    }
  }
  if(!shrubs)return;
  for(let i=0;i<path.length;i+=2){
    const [a,c]=path[i],px=.51*a+.49*x,pz=.51*c+.49*z;
    place(b,px,pz,i,()=>{
      const h=1.09+b.random()*.23;
      if(b.winter){
        for(let j=0;j<12;j++){
          const a=j*TAU/12,r=.644*b.random()+.109;
          b.rod([0,-.076,0],[r*Math.cos(a),h*(1.021-r*.437),r*Math.sin(a)],.019,0x776451,3);
        }
      }else if(b.mats?.herb){
        b.herb??=new Batch();
        bush(b,b.transform(0,.067,0),h*1.396,1+i%3,b.random,true);
      }else b.turn(0,.019,0,0x516434,[[0,.472],[.52,.829],[h,.649],[h+.256,.04]],8,true);
    });
  }
}
function light(b,scale=1,avenue=false){
  const h=5.287*scale;
  postAt(b,'park-lamp',.171,h+.31);bulbAt(b,h+.376);
  b.turn(0,-.431,0,iron,[[0,.174],[.562,.192],[.784,.14],[1.314,.111],[1.366,.169],
    [1.459,.114],[1.486,.083],[h-.192,.069],[h-.154,.115],[h+.051,.076],[h+.509,.071]],8,true);
  // Pole coordinates start 0.431 below grade. Carry it into the central
  // socket (h + 0.066), not just up to the four horizontal brackets.
  const detailed=avenue&&!b.world?.mobile&&desktopTier!==2;
  const arm=detailed?[[.32,-.289],[.287,-.449],[.419,-.501],[.615,-.419],[.726,-.249],[.701,-.112],[.603,-.079],[.559,-.174]]:null;
  const globe=(y,z)=>{
    b.turn(0,y,z,iron,[[0,.085],[.085,.102],[.132,.193],[.185,.201]],6);
    if(avenue){
      // Warm acorn glasses on the walk facing the main tree, December 2026.
      b.turn(0,y+.174,z,lamp,[[0,.187],[.182,.246],[.344,.206],[.428,.108],[.538,.057]],7,true);
      if(detailed)b.turn(0,y+.55,z,trim,[[0,.171],[.034,.163],[.041,.133]],7);
      b.turn(0,y+.706,z,iron,[[0,.066],[.069,0]],6)
    }else b.turn(0,y+.171,z,lamp,[[0,.193],[.191,.247],[.383,.195],[.602,.054],[.633,.019]],7,true);
  };
  for(let i=0;i<4;i++)b.at(0,h-.419,0,i*PI/2,()=>{
    b.rod([0,-.52,0],[0,-.18,.474],.035,iron,5);
    b.rod([0,-.18,.474],[0,.018,.627],.033,iron,5);
    b.rod([0,-.033,0],[0,-.033,.594],.019,iron,4);
    if(arm){
      for(let j=1;j<arm.length;j++){
        const [u,h0]=arm[j-1],[v,h1]=arm[j];
        b.rod([0,h0,u],[0,h1,v],.021,iron,3)
      }
    }
    globe(0,.628);
  });
  globe(h+.066,0);
}
function map(b){
  solidAt(b,'park-model',2.964,.684,2.024);
  solidAt(b,'park-board',.472,1.66,.126,-1.742);
  const plate=bronze(0x6a6560),relief=bronze(0x827b6a);
  b.box(0,-.267,0,2.964,.442,2.024,0x6c5a50);
  b.box(0,.164,0,2.948,.411,1.991,granite);
  b.box(0,.574,0,2.953,.046,2.019,0x9a5844);
  b.box(.017,.619,0,2.736,.052,1.809,plate);
  for(let row=0;row<8;row++){
    for(let j=0;j<12;j++){
      const x=-1.24+j*.213+.016*row,z=-.758+row*.211;
      if(j<5&&row<=1||j<3&&row>4||j>8&&row===0)continue;
      if((j+row*2)%9===0){
        b.box(x,.674,z,.082,.041,.093,relief);
        b.turn(x,.712,z,relief,[[0,.028],[.051,.032],[.074,.039],[.101,.007]],5);
        b.turn(x-.046,.679,z,relief,[[0,.023],[.088,.023],[.114,0]],5);
      }else{
        const h=.018+.024*b.random();
        b.box(x,.67,z,.106,h,.071,relief);
        b.roof(x,.67+h,z,.111,.022,.083,relief,.086);
        if(b.random()<.54)b.box(x,.67,z+.061,.136,h*.73,.035,relief);
      }
    }
  }
  for(const d of sides)b.box(1.337*d,.164,1.003,.009,.447,.016,0x653e34);
  b.box(-1.106,.67,.514,.347,.015,.621,brass);
  // Upright information panel next to the scale model.
  b.box(-1.742,-.116,0,.472,1.771,.126,iron);
  b.sign(-1.742,.142,.069,.421,1.381,['ИРКУТСК','1900','—','1917'],'#fff4df','#67483d','Georgia',.318);
}
function bicyclePosts(b){
  for(let i=0;i<5;i++){
    const x=(i-2)*.416;
    b.at(x,0,0,PI/2,()=>{
      solidAt(b,'park-rack',.975,.825,.07);
      for(const s of sides)b.rod([s*.455,-.048,0],[s*.455,.791,0],.035,iron,5);
      b.rod([-.455,.791,0],[.455,.791,0],.034,iron,5);
    });
  }
}
function chess(b){
  const [x,z]=centre(533375838);
  place(b,x,z,.267,()=>{
    b.pad(0,.086,0,4.681,4.681,0xb1a390);
    if(b.winter)return;
    for(let row=0;row<8;row++)for(let j=0;j<8;j++){
      const x=(j-3.5)/2,z=(row-3.5)/2;
      if(!((row+j)%2))b.box(x,.086,z,.498,.027,.497,0x423e37);
      if(row<2||row>5){
        const h=row===1||row===6?.542:[.741,.781,.828,.967,.923,.828,.781,.741][j];
        const shade=row<3?0xe8debf:0x39322e;
        postAt(b,'park-chess',.145,h,x,.119,z);
        b.turn(x,.119,z,shade,[[0,.156],[.081,.161],[.162,.097],[h*.625,.054],
          [h*.727,.091],[h*.842,.109],[h,.022]],7,true);
      }
    }
  });
}
function artistBoards(b){
  // Small prints on the western railing, in the public panorama.
  for(const [c,s] of [1062.5,1068.21,1073.91,1100.45,1106.17].entries())b.place(s,-11.27,.021,()=>{
    solidAt(b,'park-panel',1.782,.678,.056,0,.254);
    b.panel(0,.254,0,1.782,.678,.047,0xe3dbc5);
    b.panel(0,.439,.052,1.678,.438,0,0x91bccd);
    b.panel(0,.343,.054,1.683,.169,0,c%2?0x70834b:0x748e9d);
    for(let j=0;j<7;j++){
      const x=(j-3)*.214,z=.058,y=.114+.211*b.random();
      b.panel(x,.407,z,.204,y,0,[0xd8bd95,0xe9ddd2,0xd78e55][(j+c)%3]);
      b.face([x-.119,.407+y,z],[x+.119,.407+y,z],[x,.484+y,z],null,0x905156);
    }
  });
}
// Small green service pavilion behind the west railing. Observed in the
// 2026 Lenina panoramas on either side of the main path; the visible
// form is known, the precise use/interior is not. Original local mesh.
function greenPavilion(b){
 const x=-18375.614,z=-15299.411,w=3.9,d=2.38,y=b.world?earthSampler(b.world)(x,z):b.r.past(x,z).y-.2;
 b.at(x-b.base.x,y-b.base.y,z-b.base.z,-PI/2-.165,()=>{
  const wall=0x65745a,edge=sheet(0x747c65),shade=0x35463d,roof=sheet(0x4b5350);
  // One coarse, rooted contact matches the entire low closed structure.
  solidAt(b,'kirov-green-pavilion',4.04,2.52,2.52,0,-.18,0);
  b.box(0,-.18,0,4,.26,2.46,0x818478);
  // Horizontal body halves share the same exterior and avoid redundant
  // facade contacts over the intentional complete body box.
  b.box(0,.08,0,w,1.08,d,wall);b.box(0,1.16,0,w,1.08,d,wall);
  b.box(0,2.24,0,4.04,.10,2.52,b.winter?snow:roof);
  b.box(0,2.194,0,4.02,.067,2.50,edge);
  const flank=(W,depth,front)=>{
   for(let j=1;j<=10;j++)
    b.panel(0,.105+j*.185,depth,W-.014,.019,0,0x495c48,.94);
   for(const k of sides)b.panel(k*(W*.5-.041),.08,depth+.019,.082,2.16,.033,edge);
   if(front){
    // Small square pale-edged opening visible from the street.
    b.panel(.25,.97,depth+.012,.645,.594,.041,0xc0c5b5);
    b.panel(.25,1.047,depth+.058,.484,.443,.01,shade);
    b.panel(.25,.941,depth+.026,.713,.053,.095,edge);
   }
  };
  flank(w,d*.5+.011,true);
  b.at(-w*.5,0,0,-PI/2,()=>{
   flank(d,.011,false);
   b.panel(.02,.081,.017,1.1,1.925,.029,shade);
   for(const k of sides)b.panel(.02+k*.533,.081,.049,.067,1.975,.027,edge);
   b.panel(.02,1.989,.042,1.14,.056,.038,edge);
   b.panel(-.37,1.04,.07,.131,.039,.033,0x818c7e)
  });
  // Unobserved back and second end remain the plain original box.
 });
}

export function approach(b){
  // Paired paths widen to the square at the western crossing.
  const west=garden[287807930],east=garden[287807935];
  for(let i=0;i<west.length-1;i++){
    const a=west[i],c=west[i+1],d=east[i+1],e=east[i];
    const steps=Math.ceil(Math.hypot(a[0]-c[0],a[1]-c[1])/3);
    const mix=(A,B,j)=>A.map((v,k)=>v+(B[k]-v)*j/steps);
    for(let j=0;j<steps;j++)walk(b,[mix(a,c,j),mix(a,c,j+1),mix(e,d,j+1),mix(e,d,j)],0xbb8874,.152);
  }
  for(const [id,shrubs] of [[264114492,true],[264114494,true],[264114499,true],
    [264114501,true],[264114504,true],[264114483,false],[264114497,false],[264114496,false]])
    lawn(b,id,shrubs);
  greenPavilion(b);
  place(b,-18382.4,-15330.6,-PI/2-.165,()=>map(b),.049);
  place(b,-18382.28,-15339.73,-PI/2-.165,()=>bicyclePosts(b),.024);
  for(const [j,id] of [264114483,264114497,264114496].entries()){
    const points=garden[id];
    const pairs=j===0?[[0,3]]:j===1?[[0,1]]:[[0,1],[1,2]];
    for(const [a,c] of pairs){
      const start=vertex(b,...points[a],.048),end=vertex(b,...points[c],.048);
      // Only the Lenina run facing the university. Match the collider
      // to the stone base and keep both existing axial openings.
      const west=id===264114483;
      edging(b,start,end,west?1.014:.918,iron,west?.325:.059);
      // Pink stone plinth beneath the existing ironwork. Keep the gaps
      // in front of the axial paths and follow the grade of each panel.
      const [x,y,z]=start,[u,v,w]=end,L=Math.hypot(u-x,w-z),n=Math.ceil(L/2.39);
      for(let k=0;k<n;k++){
        const t=(k+.5)/n;
        b.at(x+(u-x)*t,y+(v-y)*t,z+(w-z)*t,Math.atan2(z-w,u-x),()=>{
          if(west){
            b.box(0,-.163,0,L/n-.008,.451,.298,k%3===0?0xa2766e:0xb08175);
            b.box(0,.288,0,L/n-.006,.063,.325,b.winter?snow:0xd19c8c);
            const d=L/n;
            for(const flip of [0,PI])b.at(0,0,0,flip,()=>{
              for(const s of sides)for(const v of sides)b.strip(0,.674+v*.296,s*.518,.674,.022,.096,0,iron);
              b.strip(-d*.5,.976,d*.5,.976,.022,.085,0,iron)
            })
          }else{
            b.box(0,-.139,0,L/n,.295,.25,0xab7e72);
            b.box(0,.156,0,L/n,.044,.283,b.winter?snow:0xcc9b8c)
          }
        });
      }
    }
  }
  // Pink granite cap and repeating lozenges on the west railing.
  for(const [id,i,j] of [[264114497,0,1],[264114496,0,1]]){
    const a=garden[id][i],c=garden[id][j],d=Math.hypot(a[0]-c[0],a[1]-c[1]),n=Math.ceil(d/2.39);
    for(let k=0;k<n;k++){
      const t=(k+.5)/n;
      place(b,a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t,Math.atan2(a[1]-c[1],c[0]-a[0]),()=>{
        if(!b.world?.mobile&&desktopTier!==2)for(const s of sides)for(const v of sides)b.rod([0,.6+v*.31,0],[s*.559,.6,0],.024,iron,3);
        b.box(0,.851,0,d/n,.086,.084,iron);
      });
    }
  }
  // The June 2026 children's gallery was physically removed on 14 October.
  // Winter shows the real iron railing alone; no reproduction of the artwork.
  if(!b.winter)artistBoards(b);
  for(const [s,d] of [[993.5,-11.4],[1017,-11.94],[1040,-12.32],[1076.37,-12.73],
    [1096.31,-12.38],[1121.44,-12.1],[1146.23,-10.73],[1155.41,-12.1],[1188.23,-13.02],[1222.83,-15.71]])
    b.place(s,d,.013,()=>light(b));
  for(const [s,d] of [[1004.13,-13.54],[1028.73,-13.498],[1051.32,-13.851],
    [1108.79,-13.531],[1134.2,-12.8],[1171.67,-15.132],[1203.54,-16.683]]){
    b.place(s,d,PI-.033,()=>{
      seat(b);
      b.at(-1.642,0,0,0,()=>bin(b));
    });
  }
}

function carpet(b){
  const [a,c,d,e]=garden[43932028],n=24;
  const edge=(x,k)=>[c[0]+(a[0]-c[0])*k/n+(d[0]-c[0]+(e[0]-a[0]-d[0]+c[0])*k/n)*x,
    c[1]+(a[1]-c[1])*k/n+(d[1]-c[1]+(e[1]-a[1]-d[1]+c[1])*k/n)*x];
  for(let i=0;i<n;i++){
    const [x,z]=edge(.5,i+.5),points=[edge(0,i),edge(0,i+1),edge(1,i+1),edge(1,i)];
    walk(b,points,0x809952,.094,true);
    for(const k of [0,1]){
      const [x,z]=edge(k,i+.5);
      place(b,x,z,.08,()=>b.box(0,-.183,0,.137,.307,3.126,b.winter?snow:curb));
    }
    if(!b.winter)place(b,x,z,.08,()=>{
      for(const s of sides)b.at(s*4.292,.088,0,PI/2,()=>blossoms(b,3.121,1.008,2,.079));
    });
  }
  for(const k of [0,n])place(b,...edge(.5,k),.08,()=>b.box(0,-.187,0,9.843,.309,.139,b.winter?snow:curb));
  if(b.winter)return;
  // Patterned drifts of red salvia, marigolds and white bedding flowers.
  for(let i=0;i<9;i++){
    const [x,z]=edge(.5,(i+.5)*n/9);
    place(b,x,z,.08,()=>{
      const colors=i%2?[0xb52236,0xfca938,0xe85242,0xb72937]:[0xf5ebca,0xbd2848,0xff8840,0xffc72d];
      for(let j=0;j<4;j++){
        const r=.612+j*.899,n=12+j*4;
        const p=(a,u,h)=>[Math.sin(a)*u,h,Math.cos(a)*u];
        for(let l=0;l<n;l++){
          const a=TAU*l/n,t=TAU*(l+1)/n,y=.311+Math.cos(a*4)*.068-.026*j;
          const radius=q=>r+(j>0?.251*Math.cos(q*4+i*PI*.5):0);
          const A=p(a,radius(a)+.328,y),C=p(t,radius(t)+.328,y+.036);
          b.face(A,C,p(t,Math.max(0,radius(t)-.59),y),p(a,Math.max(0,radius(a)-.59),y+.029),colors[j],.78+b.random()*.22);
          b.face(p(a,radius(a)+.331,y-.138),p(t,radius(t)+.331,y-.139),C,A,0x6a8736);
        }
      }
    });
  }
}
// Secondary paths are already baked as narrow, pale pavements (+103 mm).
// Follow the centre lines with a warm surface above that existing deck.
function paths(b){
 const ids=[287807927,287807928,287807931,287807932,287807936,287807937,
   287807938,287807939,287807940,287807941,287807942,287807943,287808138,
   287808139,287808140,287808142,287808143,288152138];
 for(const [k,id] of ids.entries()){
  const p=garden[id];
  for(let j=1;j<p.length;j++)ribbon(b,p[j-1],p[j],id===287807931?3.7:2.86,.133+.003*(k%5),0xcb9b84);
 }
 for(const id of [264114500,264114503,264114485,264114489,264114506,264114507]) {
  const p=garden[id];
  for(let j=0;j<p.length;j++)ribbon(b,p[j],p[(j+1)%p.length],.19,.162,0xe2c8ae);
 }
 // Respect openings at the radial paths. Keep the existing detailed rail
 // along Lenina. The opposite edge uses flat double-sided iron panels.
 for(const [id,start,end] of [[264114500,0,5],[264114503,1,7],
    [264114485,2,3],[264114506,0,2],[264114507,2,6]]){
  const p=garden[id];
  for(let j=start;j<end;j++)rail(b,p[j],p[j+1]);
 }
 const east=garden[287808140];
 for(let i=1;i<east.length-1;i++){
  const [x,z]=east[i-1],[u,v]=east[i];
  const a=[x+1.79,z+1.6],c=[u+1.79,v-1.6];
  if(v-z>4)rail(b,a,c);
 }
}
function rail(b,a,c){
 const compact=b.world?.mobile||desktopTier===2;
 const d=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.ceil(d/(compact?4.7:2.66)),w=d/n;
 for(let j=0;j<n;j++){
  const t=(j+.5)/n;
  place(b,a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1]),Math.atan2(a[1]-c[1],c[0]-a[0]),()=>{
   solidAt(b,'park-rail',w+.01,1.15,.26);
   b.box(0,-.17,0,w+.01,.44,.26,0xb07969);
   if(!compact)b.box(0,.27,0,w,.055,.31,b.winter?snow:0xd9ab9a);
   b.box(-w/2,.27,0,.079,.88,.083,iron);
   for(const flip of [0,PI])b.at(0,0,0,flip,()=>{
    // The existing medium LOD retains edges wider than 8 cm. Use a
    // rolled cap with a deep top return rather than isolated stanchions.
    b.strip(-w/2,.345,w/2,.345,0,.084,0,iron);
    b.strip(-w/2,.976,w/2,.976,0,.094,0,iron);
    for(let i=-3;i<=3;i++)b.strip(i*w/8,.35,i*w/8,i%2?1.07:.96,0,.032,0,iron);
    // On the short western bend a 0.086 m strap fell below the
    // middle LOD's area cut. Keep the diamond on every panel.
    const strap=Math.max(.086,.056/Math.hypot(w/4,.29));
    for(const s of sides)for(const v of sides)b.strip(0,.66+v*.29,s*w/4,.66,0,strap,0,iron);
    if(!compact)for(const s of sides){
     const x=s*w*.382;
     b.strip(x-.117,.664,x,.864,0,.034,0,iron);
     b.strip(x,.864,x+.117,.664,0,.034,0,iron);
     b.strip(x+.117,.664,x,.464,0,.034,0,iron);
     b.strip(x,.464,x-.117,.664,0,.034,0,iron)
    }
   });
  });
 }
}
function axis(b,id,w=4.931){
  const p=garden[id];
  for(let i=0;i<p.length-1;i++)ribbon(b,p[i],p[i+1],w,.156);
}
// The winter 2026/27 photographs show illuminated strands above the
// principal walking zones. Suspend a restrained, original icicle-light
// approximation from the existing paired lamp rows, not new posts or artwork.
// These three spans stay well inside the park and use the existing light batch.
function starSky(b){
 const compact=b.world?.mobile||desktopTier===2,cord=sheet(0x696b66);
 const links=[
   [[-18359,-15425.87],[-18328.27,-15428]],
   [[-18356.4,-15397.1],[-18326.05,-15399.33]],
   [[-18354.17,-15371.57],[-18323.87,-15373.46]]
 ];
 for(const [a,c] of links){
   const A=vertex(b,...a,4.35),C=vertex(b,...c,4.35);
   const p=t=>[A[0]+(C[0]-A[0])*t,A[1]+(C[1]-A[1])*t-.57*4*t*(1-t),A[2]+(C[2]-A[2])*t];
   for(let j=0;j<5;j++)b.rod(p(j/5),p((j+1)/5),.016,cord,3);
   const n=compact?11:21;
   for(let j=0;j<n;j++){
     const [x,y,z]=p((j+.5)/n),h=.14+.25*((j*7)%11)/10;
     // Small warm vertical lamps, deliberately neutral unbranded geometry.
     b.rod([x,y,z],[x,y-h,z],compact?.023:.019,lamp,3);
   }
 }
}
export function mainAvenue(b){
  paths(b);
  carpet(b);
  axis(b,287807924,5.301);
  axis(b,287807926,5.371);
  axis(b,287808141,5.193);
  ribbon(b,[-18355.2,-15461.13],[-18352.71,-15433.63],14.22,.125);
  ribbon(b,[-18343.15,-15463.38],[-18341.98,-15429.81],21.33,.132);
  ribbon(b,[-18408,-15426.6],[-18278,-15435.4],3.24,.146);
  for(const [x,z] of [[-18359,-15425.87],[-18356.4,-15397.1],[-18354.17,-15371.57],
    [-18352.71,-15344.99],[-18328.27,-15428],[-18326.05,-15399.33],[-18323.87,-15373.46],
    [-18322.06,-15349.88],[-18348.93,-15316.57],[-18318.96,-15319.39],
    [-18332.07,-15307.7],[-18320.63,-15273.45],[-18302.23,-15234.21]])
    place(b,x,z,.07,()=>light(b,.892,true));
  if(b.winter)starSky(b);
  for(const id of [287807924,287807926]){
    const p=garden[id],c=p[0],d=p[p.length-1],sign=id===287807924?1:-1;
    for(let i=0;i<6;i++){
      const t=(i+.41)/6;
      const x=c[0]+(d[0]-c[0])*t+sign*2.39,z=c[1]+(d[1]-c[1])*t-sign*.23;
      place(b,x,z,.08-sign*PI/2,()=>{
        seat(b);
        if(i%2)b.at(1.401,0,0,0,()=>bin(b));
      },.049);
    }
  }
  chess(b);
}
// Temporary dark sheet-metal wall on the Lenina side of Tikhvin square,
// directly observed in the 2026 street panoramas. Stop short of the
// existing south pedestrian paving: the further gate and canopy join
// are not part of this source-supported strip.
function tikhvinWorksFence(b){
  const A=[-18322.277,-15151.852],B=[-18328.387,-15118.901];
  const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),len=32.55;
  const yaw=Math.atan2(-dz,dx),earth=b.world?earthSampler(b.world):null;
  const side=[sheet(0x293641),sheet(0x2d3944),sheet(0x2b3742)],rib=sheet(0x3c4853),seam=sheet(0x202c37),cap=sheet(0x394550);
  // Keep the 1.65m interval surrounding the mapped old railing crossing
  // unbuilt rather than overlapping the historic railing or inventing a gate.
  let span=0;
  for(const [lo,hi] of [[0,10.95],[12.6,len]]){
   const n=Math.ceil((hi-lo)/2.325),step=(hi-lo)/n;
   for(let j=0;j<n;j++,span++){
    const t=(lo+(j+.5)*step)/L,x=A[0]+dx*t,z=A[1]+dz*t;
    const y=earth?earth(x,z):b.r.past(x,z).y-.2;
    b.at(x-b.base.x,y-b.base.y,z-b.base.z,yaw,()=>{
      const W=step+.018,H=2.76;
      solidAt(b,'tikhvin-works-fence',W,H+.16,.135,0,-.16,0);
      // A low stack rather than duplicated facade-wall contacts. Rear
      // remains plain, the side facing the driver carries the folds.
      for(let v=0;v<4;v++){
        const a=-.16+v*.73,c=a+.73,l=-W*.5,r=W*.5,z=.046,m=side[span%3];
        b.face([l,a,z],[r,a,z],[r,c,z],[l,c,z],m);
        b.face([r,a,-z],[l,a,-z],[l,c,-z],[r,c,-z],m);
      }
      b.face([-W*.5,-.16,-.046],[-W*.5,-.16,.046],[-W*.5,H,.046],[-W*.5,H,-.046],side[span%3]);
      b.face([W*.5,-.16,.046],[W*.5,-.16,-.046],[W*.5,H,-.046],[W*.5,H,.046],side[span%3]);
      b.box(0,H-.035,0,W,.052,.133,b.winter?snow:cap);
      for(let k=1;k<11;k++){
        const u=(k/11-.5)*step;
        b.panel(u,-.142,.064,.039,H+.125,0,rib);
      }
      b.panel(step*.5-.035,-.142,.065,.07,H+.125,0,seam);
    });
   }
  }
}
export function southern(b){
  for(const id of [195680609,195680610,195680615])axis(b,id,2.973);
  for(const [x,z,yaw] of [[-18305.19,-15162.5,-.443],[-18287.41,-15155.29,-1.785],
    [-18266.8,-15164.35,.93],[-18283.04,-15153.1,1.332],[-18300.23,-15149.32,2.697]]){
    place(b,x,z,yaw,()=>{
      seat(b);
      b.at(-1.826,0,0,0,()=>bin(b));
    },.055);
  }
  tikhvinWorksFence(b);
  // Existing verge between the pedestrian paths and Lenin Street.
  const path=garden[264138136];
  for(let i=0;i<7;i++){
    const a=path[i],c=path[i+1];
    if(i!==3&&i!==6)edging(b,vertex(b,...a,.019),vertex(b,...c,.019),.688,iron);
    place(b,...a,.119,()=>light(b,.859));
  }
}
export function north(b){
  const [x,z]=centre(80927111);
  const corners=[[-8,8],[8,8],[8,-8],[-8,-8]].map(([u,v])=>[x+u*.983+v*.176,z+v*.983-u*.176]);
  walk(b,corners,0xc0ad9a,.035);
  for(const [u,v] of corners)place(b,u,v,.173,()=>light(b,.813));
  for(const id of [81058551,81058559,81058560]){
    const p=garden[id],a=p[0],c=p[1];
    edging(b,vertex(b,...a,.086),vertex(b,...c,.086),.689,iron);
  }
  // Stone edge along the paved plaza. Leave the two pedestrian landings flush.
  for(const path of [
    [[-18422,-15502.1],[-18349,-15496.04]],
    [[-18341.5,-15496],[-18332,-15496.2],[-18270,-15509.6]],
    [[-18412,-15446],[-18407,-15452.5],[-18399,-15457.5],[-18355,-15469.2],[-18345.4,-15470.19]],
    [[-18338.8,-15470.87],[-18333,-15471.5],[-18312,-15469.6],[-18292,-15465],[-18283,-15458],[-18276,-15449]]
  ]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/3.2);
      for(let j=0;j<n;j++){
        const f=(j+.5)/n;
        place(b,x+f*(u-x),z+f*(v-z),Math.atan2(z-v,u-x),()=>{
          b.box(0,-.17,0,d/n-.012,.299,.218,b.winter?snow:0xbab5a8);
        });
      }
    }
  }
  const main=garden[1408519240];
  ribbon(b,main[0],[-18345.08,-15495.75],5.3,.131);
  ribbon(b,[-18342.1,-15470.42],[-18341,-15460.5],5.3,.169);
}
