import {mark} from './history-tags.js';
// Pedestrian side of the Lower Embankment. Stations and offsets are measured
// from the centre of the game's route, positive offset towards the Angara.
import {PI,TAU,sides,sheet,metal,bronze,glow,snow} from './landmarks-masonry.js';
import {Sculpture} from './landmarks-babr.js';
import {rng} from './route.js';
import {Batch} from './mesh.js';
import {solidAt,postAt,padAt,bulbAt} from './landmarks-square.js';

const iron=sheet(0x303935),edge=sheet(0x484c46),cap=metal(0x9b8659);
const cherry=0x87503a,oak=0x98603f,granite=0x958882,stone=0xb6aaa0;
const bronzeCast=bronze(0x5e574c),bronzeDark=bronze(0x42423b),high=bronze(0x79705e);
const blooms=[0xfff0cc,0xd84965,0x972d4b,0xd78f32,0xc3362c,0x9367be];
const shrubs=[0x4c652e,0x79883c,0x73893d,0x46602c,0x64742f,0x404f28];

class Promenade extends Sculpture {
  constructor(route,winter,index,mats){
    super(winter);
    this.route=route;
    this.base=route.at(index*250);
    this.random=rng(9187+index*9131);
    this.mats=mats;
    this.turf=new Batch();
    this.trees=new Batch();
    this.paving=new Batch();
  }
  point(s,d,h=0){
    const p=this.route.at(s),o=this.base;
    return [p.x+d*p.rx-o.x,p.y-o.y+.118+h,p.z+d*p.rz-o.z];
  }
  place(s,d,yaw,build){
    this.at(...this.point(s,d),PI/2-this.route.at(s).h+yaw,build);
  }
  // Polygon strips keep the alternating long beds and paved paths from the map.
  plot(stations,material){
    const color=material||(this.winter?snow:0x7d8f4a),rim=this.winter?0xc1c9ca:stone;
    for(let i=1;i<stations.length;i++){
      const [x0,l0,r0]=stations[i-1],[x1,l1,r1]=stations[i],n=Math.ceil((x1-x0)/2.37);
      for(let j=0;j<n;j++){
        const pointAt=(k,d,h=.064)=>this.point(x0+(x1-x0)*k/n,
          (l0+(l1-l0)*k/n)*(1-d)+(r0+(r1-r0)*k/n)*d,h);
        const a=pointAt(j,0),b=pointAt(j,1),c=pointAt(j+1,1),d=pointAt(j+1,0);
        if(!material&&this.mats?.turf){
          const shade=this.winter?0xe1e7eb:0xc2ecb6;
          this.turf.quad(a,b,c,d,shade,[l0/5,(x0+j*(x1-x0)/n)/5,r0/5,(x0+(j+1)*(x1-x0)/n)/5],[0,1,0]);
        }else if(material&&this.mats?.gravel){
          this.paving.quad(a,b,c,d,color,[l0/7,(x0+j*(x1-x0)/n)/7,r0/7,(x0+(j+1)*(x1-x0)/n)/7],[0,1,0]);
        }else this.face(a,b,c,d,color,this.winter?.932:.90+.106*this.random());
        for(const [u,v] of [[a,d],[c,b]]){
          const m=[u[0],-.058+u[1],u[2]],f=[v[0],-.058+v[1],v[2]];
          this.face(m,f,v,u,rim);
          this.rod(u,v,.048,rim,4);
        }
        if(!j&&i===1)this.rod(a,b,.055,rim,5);
        if(j===n-1&&i===stations.length-1)this.rod(c,d,.055,rim,5);
        if(material||this.winter)continue;
        // Irregular grass tufts break the hard edge of the beds.
        for(let k=0;k<8;k++){
          const [x,y,z]=pointAt(j+this.random(),this.random());
          const shade=shrubs[Math.floor(this.random()*shrubs.length)];
          const h=.09+this.random()*.132,s=.079+this.random()*.085;
          this.face([x-s,y,z],[x+.017,y+h,z-.02],[x+s,y,z],null,shade);
          this.face([x,y,z+s],[x+.016,y+h,z],[x,y,z-s],null,shade);
        }
      }
    }
  }
  bench(){
    solidAt(this,'bank-seat',2.082,1.003,.667,0,.009,-.039);
    // Cast-iron arm rests and warm timber slats.
    for(const s of sides){
      const x=.844*s;
      for(const d of sides){
        this.box(x,.018,d*.214,.164,.043,.144,iron);
        this.rod([x,.032,d*.218],[x,.465,d*.163],.049,iron,6);
      }
      this.box(x,.377,0,.082,.084,.631,iron);
      this.rod([x,.289,-.197],[x,.994,-.359],.037,iron,6);
      this.rod([x,.434,.238],[x,.674,.204],.036,iron,6);
      this.rod([x,.682,.203],[x,.721,-.29],.037,iron,6);
      this.rod([x,.447,-.211],[x,.681,.083],.023,edge,5);
    }
    for(let i=0;i<5;i++)this.box(0,.438,i*.108-.191,2.082,.054,.096,i%2?oak:cherry);
    for(let i=0;i<4;i++)this.box(0,.554+i*.117,-.208-i*.031,2.079,.098,.065,i%2?cherry:oak);
    if(this.winter){
      this.box(0,.488,-.031,2.072,.062,.38,snow);
      this.box(0,.986,-.301,2.096,.036,.087,snow);
    }
  }
  bin(){
    postAt(this,'bank-bin',.268,.733);
    this.turn(0,.022,0,iron,[[0,.176],[.069,.214],[.118,.218],[.568,.231],
      [.619,.264],[.688,.268],[.711,.174],[.662,.157],[.617,.01]],9);
    this.turn(0,.443,0,edge,[[0,.241],[.052,.242]],9);
    this.turn(0,.63,0,this.winter?snow:cap,[[0,.264],[.027,.276],[.053,.239]],9);
    for(const s of sides)this.box(s*.257,0,0,.049,.671,.069,iron);
  }
  crown(x,y,z,width,height,seed,cut){
    const index=seed%3,u=index/3,cx=this.x+x*this.cos+z*this.sin,cy=this.y+y,cz=this.z+z*this.cos-x*this.sin;
    const color=this.winter?0xebf0f3:0xced3bd;
    for(let i=0;i<3;i++){
      const t=PI*i/3+seed*1.214,dx=Math.sin(t)*width*.5,dz=Math.cos(t)*width*.5;
      this.trees.quad([cx-dx,cy,cz-dz],[cx+dx,cy,cz+dz],[cx+dx,cy+height,cz+dz],[cx-dx,cy+height,cz-dz],
        color,[u+.003,.5+.5*cut,u+1/3-.003,.997],[0,1,0],.576);
    }
  }
  sapling(s,d,h,kind){
    if(!this.mats?.tree)return;
    this.place(s,d,0,()=>{
      postAt(this,'bank-tree',h*.014,h*.511,.022,.03,-.02);
      this.crown(0,.026,0,h*.883,h,kind,[.17,.145,.12][kind%3]);
      this.rod([0,.034,0],[.066,h*.511,-.063],h*.014,kind===1?0xc1bbb1:0x60564a,5);
    });
  }
  foliage(x,y,z,r,seed=0){
    const m=shrubs[seed%shrubs.length];
    if(this.mats?.tree){
      this.crown(x,y-.025,z,r*2.581,r*1.554,seed,.443);
      this.crown(x+.134*r,y-.049,z-.166*r,r*2.377,r*1.163,seed+1,.394);
    }else this.turn(x,y,z,m,[[0,r*.833],[.477*r,r],[.914*r,.566*r],[1.032*r,0]],9,true);
    if(this.winter)this.turn(x,y+.065*r,z,snow,[[0,.993*r],[.526*r,.804*r],[.696*r,.381*r],[.719*r,0]],10,true);
  }
  flowers(radius,y,count){
    if(this.winter){
      this.turn(0,y,0,snow,[[0,radius],[.091,radius*.926],[.152,radius*.489],[.18,0]],12,true);
      return;
    }
    if(this.mats?.tree)this.crown(0,y-.014,0,radius*2.238,radius*.839,1,.388);
    this.turn(0,y-.012,0,shrubs[3],[[0,.926*radius],[radius*.266,radius*.962],[.553*radius,radius*.622],[.671*radius,0]],11,true);
    const start=Math.floor(this.random()*blooms.length);
    for(let i=0;i<count;i++){
      const angle=2.39996*i;
      const r=radius*Math.sqrt((i+.5)/count);
      const x=r*Math.cos(angle),z=r*Math.sin(angle);
      const h=y+radius*(.663-.411*(r/radius)**2)+this.random()*.083;
      const m=blooms[(start+(i%7===0?2:i%3===0?1:0))%blooms.length];
      const size=.055+this.random()*.048;
      this.turn(x,h-.041,z,m,[[0,.017],[size*.62,size],[size,.011]],5);
      this.face([x-.04,h+.013,z],[x+.015,h+.069,z+.04],[x+.039,h+.02,z-.029],null,i%4===0?0xffd05e:m);
      const px=radius*1.104*Math.cos(angle),pz=radius*1.104*Math.sin(angle);
      this.face([x,h-.133,z],[px,y-.012,pz],[x-.091,h+.029,z+.14],null,shrubs[i%6]);
      this.face([x-.091,h+.029,z+.14],[px,y-.012,pz],[x,h-.133,z],null,shrubs[i%6]);
    }
  }
  planter(){
    postAt(this,'bank-planter',.619,.65);
    this.turn(0,.01,0,granite,[[0,.441],[.081,.472],[.168,.447],[.204,.281],
      [.293,.416],[.456,.623],[.556,.68],[.611,.679],[.643,.584],[.601,.567],[.602,0]],12);
    this.turn(0,.461,0,stone,[[0,.643],[.056,.684],[.081,.681]],12);
    this.flowers(.598,.609,42);
  }
  // The river promenade has short metal posts with pale globes in addition
  // to the larger three-arm lamps and road lights placed by streets.js.
  globe(){
    postAt(this,'bank-lamp',.104,3.396);
    bulbAt(this,3.196);
    this.turn(0,-.013,0,iron,[[0,.167],[.139,.166],[.225,.112],[.67,.092],[.742,.068],
      [2.876,.057],[2.927,.138],[3.016,.158]],8);
    this.turn(0,2.997,0,glow(0xf4eccf),[[0,.125],[.081,.211],[.204,.247],[.339,.197],[.387,.087]],10,true);
    this.turn(0,3.319,0,iron,[[0,.221],[.068,.217],[.163,.041],[.199,0]],10);
    for(const s of sides)this.rod([0,2.762,0],[s*.243,3.179,0],.021,iron,5);
  }
  benchSet(s,d,dir){
    this.place(s,d,dir,()=>{
      this.bench();
      this.at(1.539,0,.049,0,()=>this.bin());
    });
  }
}

function plaza(b){
  const gate=b.route.meta.landmarks.find(v=>v[0]==='gate');
  const O=b.base;
  b.at(gate[1]-O.x,b.route.at(gate[5]).y-O.y+.118,gate[2]-O.z,gate[3]*PI/180,()=>{
    const slate=b.winter?0xd4dce0:0x867f75,ivory=b.winter?0xe6ecf1:0xc0b29d;
    padAt(b,37.42,18.792,0,.065,0);
    b.box(0,-.069,0,37.42,.128,18.792,slate);
    for(let i=-6;i<=6;i++){
      const x=2.92*i;
      b.box(x,.061,0,.162,.017,18.765,ivory);
      if(i===-6)continue;
      for(let j=-3;j<=3;j++){
        const z=2.482*j;
        b.box(x-1.465,.056,z,2.713,.012,2.132,b.winter?0xdbe3e7:0x8e887e,.916+.052*b.random());
      }
    }
    for(let j=-3;j<=4;j++)b.box(0,.064,(j-.5)*2.481,37.404,.013,.18,ivory);
    for(const s of sides){
      b.at(s*11.347,.071,3.984,0,()=>b.planter());
      b.at(s*11.768,.071,-4.607,0,()=>b.planter());
      for(const d of sides)b.at(s*15.896,.072,2.324*d,-s*PI/2,()=>b.bench());
      b.at(s*15.977,.074,-.031,0,()=>b.bin());
      for(let j=0;j<4;j++)postAt(b,'bank-bollard',.208,.456,s*(7.944+j*3.073),.073,8.446);
      // Red granite safety bollards along the two approaches.
      for(let j=0;j<4;j++)b.turn(s*(7.944+j*3.073),.073,8.446,granite,
        [[0,.209],[.098,.214],[.154,.154],[.333,.161],[.417,.122],[.456,0]],9,true);
    }
  });
  // Small information board beside the marked crossing, separate from the
  // functional road signs. The arch motif remains recognisable at a distance.
  b.place(26.331,15.376,PI,()=>{
    solidAt(b,'bank-board',1.139,1.577,.099,0,.677,.012);
    for(const s of sides)solidAt(b,'bank-board-leg',.069,2.313,.113,s*.533);
    for(const s of sides)b.box(s*.533,0,0,.069,2.313,.113,edge);
    b.box(0,.677,0,1.139,1.577,.074,iron);
    b.panel(0,.744,.051,1.012,1.433,.013,0xe3dbc9);
    b.panel(0,1.908,.083,.987,.221,0,0x77523e);
    b.panel(0,1.123,.081,.874,.652,0,0xa4b8ac);
    b.panel(0,1.243,.099,.462,.303,0,0xdfb57b);
    b.arch(0,1.25,.126,0,.127,0,0x635548,10);
    b.panel(0,1.516,.132,.52,.056,.021,0xf6e9d8);
    for(let j=0;j<4;j++)b.panel(0,.814+.064*j,.096,.788,.023,0,0x746e64);
  });
}

function playground(b){
  b.plot([[124.316,13.859,25.932],[144.112,13.577,25.731]],b.winter?0xe7ebf2:0xb79770);
  b.plot([[144.112,13.577,21.405],[152.458,13.292,21.216]],b.winter?0xe9ebf2:0xaa8465);
  const wood=0xc38d3f,burgundy=sheet(0xc67b23),marine=sheet(0x326670);
  b.place(133.933,19.577,.099,()=>{
    for(const x of [-2.119,2.119]){
      for(const s of sides)for(const d of sides)solidAt(b,'bank-play-post',.133,2.986,.124,x+s*.763,.051,d*.766);
      solidAt(b,'bank-play-deck',1.726,.119,1.726,x,1.29);
      for(const s of sides)for(const d of sides)b.box(x+s*.763,.051,d*.766,.133,2.986,.124,wood);
      b.box(x,1.29,0,1.726,.119,1.726,oak);
      b.roof(x,2.92,0,2.229,1.253,2.241,b.winter?snow:sheet(0xe7a329));
      for(const s of sides){
        b.box(x,2.865,s*.913,1.886,.142,.118,0xf1ba4a);
        b.box(x+s*.91,2.865,0,.129,.142,1.851,0xd18d2d);
        for(let j=-2;j<=2;j++)b.box(x+.254*j,1.909,s*.78,.045,.413,.041,wood)
      }
      for(const s of sides){
        b.box(x,1.441,s*.791,1.618,.486,.069,marine);
        b.box(x,2.279,s*.782,1.666,.072,.088,wood);
      }
    }
    // A taller turret, stepped bridge and second slide share the original
    // platform of the waterfront playground. No second playground is made.
    const x0=-2.119,z0=3.14;
    for(const a of sides)for(const d of sides){
      const x=x0+a*.746,z=z0+d*.746;
      b.box(x,.042,z,.143,3.682,.143,wood);
      solidAt(b,'bank-play-post',.143,3.682,.143,x,.042,z)
    }
    b.box(x0,1.932,z0,1.688,.126,1.688,oak);
    solidAt(b,'bank-play-deck',1.688,.126,1.688,x0,1.932,z0);
    b.roof(x0,3.631,z0,2.273,1.326,2.271,b.winter?snow:sheet(0xefb33c));
    for(const a of sides){
      b.box(x0+a*.767,2.057,z0,.092,.574,1.508,marine);
      b.box(x0+a*.79,2.954,z0,.074,.084,1.493,wood);
      b.box(x0,3.564,z0+a*.879,1.881,.151,.113,0xe89b32);
      for(let j=-2;j<=2;j++)b.box(x0+a*.779,2.613,z0+j*.224,.043,.363,.047,wood);
      b.rod([x0+a*.448,2.157,.802],[x0+a*.448,2.828,2.398],.041,marine)
    }
    for(let j=0;j<5;j++){
      const y=1.415+.126*j,z=.952+.318*j;
      b.box(x0,y,z,.884,.143,.331,oak);solidAt(b,'bank-step',.884,.143,.331,x0,y,z)
    }
    b.face([x0-.329,1.372,-.823],[x0+.329,1.372,-.823],[x0+.329,.196,-4.18],[x0-.329,.196,-4.18],b.winter?snow:metal(0xb7b9b2));
    for(const a of sides)b.rod([x0+a*.331,1.446,-.827],[x0+a*.331,.265,-4.166],.073,burgundy);
    for(let j=0;j<10;j++)solidAt(b,'bank-slide',.79,.147,.345,x0,1.256-.117*j,-.986-.335*j);
    solidAt(b,'bank-play-deck',2.675,.113,.944,0,1.311);
    b.box(0,1.311,0,2.675,.113,.944,oak);
    for(const s of sides){
      b.box(0,2.096,s*.411,2.779,.07,.07,marine);
      for(let j=-3;j<=3;j++)b.box(.362*j,1.363,s*.408,.052,.743,.052,wood);
      b.rod([2.834,1.448,s*.319],[5.73,.266,s*.319],.077,burgundy);
    }
    b.face([2.828,1.382,.309],[5.762,.187,.309],[5.762,.187,-.309],[2.828,1.382,-.309],b.winter?snow:metal(0xabb1ac));
    // Follow the descent in short sections without closing the space below.
    for(let j=0;j<9;j++)solidAt(b,'bank-slide',.333,.147,.762,2.991+.324*j,1.274-j*.133);
    for(let k=0;k<6;k++)solidAt(b,'bank-step',.237,.184,.727,-4.128+.22*k,.068+.209*k);
    for(let k=0;k<6;k++)b.box(-4.128+.22*k,.068+.209*k,0,.237,.184,.727,wood);
  });
  b.place(147.577,17.563,PI/2,()=>{
    for(const x of sides)for(const d of sides)for(let k=0;k<6;k++)
      solidAt(b,'bank-swing-leg',.128,.411,.295,2.176*x,k*.411,d*1.099*(1-(k+.5)/6));
    for(const x of sides)for(const d of sides)b.rod([2.176*x,0,1.099*d],[x*2.176,2.465,0],.064,marine);
    b.box(0,2.424,0,4.598,.144,.139,burgundy);
    for(const x of sides){
      solidAt(b,'bank-swing',.638,.086,.328,x,.526,.01);
      b.box(x,.526,.01,.638,.086,.328,wood);
      for(const d of sides)b.rod([x+d*.269,.557,.013],[x+d*.282,2.453,0],.012,iron);
    }
  });
}

// Static bronze monuments, with hand-modelled clothing and silhouettes.
// The founder is the collective Cossack figure from the monument inscription.
function figure(b,h,kind){
  const guard=kind==='founder',teacher=kind==='teacher',child=!guard&&!teacher;
  const boy=kind==='boy';
  const point=(...v)=>v.map(x=>h*x);
  const loft=(path,m=bronzeCast,n=10)=>b.loft(1,path.map(p=>point(...p)),m,n,2);
  const oval=(x,y,z,rx,ry,rz,m=bronzeCast,n=10)=>b.oval(...point(x,y,z,rx,ry,rz),m,n);
  const rod=(a,d,r,m=bronzeCast)=>b.rod(point(...a),point(...d),r*h,m,7);
  const fold=(path,r,m=bronzeCast)=>b.fold(1,path.map(p=>point(...p)),h*r,m);
  const size=child?1.154:1;
  for(const s of sides){
    const x=(guard?.072:.054)*s,z=s*(guard?.059:.026);
    loft([[x,.014,z,.031,.061],[x,.053,z,.033,.053],[x,.092,z,.029,.031],
      [x,.179,z*.618,.041,.045],[x,.249,z*.287,.039,.037],
      [s*.051,.311,0,.043,.052],[s*.049,.482,0,.053,.063]],guard?bronzeDark:bronzeCast,8);
    oval(x,.029,z+.018,.041,.033,.079,bronzeDark);
    if(guard){
      oval(x,.175,z*.683,.048,.024,.051,high);
      oval(x,.133,z*.813,.043,.019,.042,bronzeCast);
    }
  }
  const hem=guard?.17:teacher?.271:boy?.426:.342,wide=guard?.196:teacher?.171:boy?.098:.158;
  loft([[0,hem,-.047,wide,.125],[0,hem+.037,-.044,wide*.988,.121],
    [0,.467,-.017,.12,.099],[0,.568,0,.097,.083],[0,.664,.003,.098,.077],
    [0,.741,.004,.119,.084],[0,.789,-.011,.138,.072],[0,.806,0,.104,.067],
    [0,.829,0,.052,.054],[0,.844,.017,.041,.033]],bronzeCast,14);
  for(let k=-2;k<=2;k++){
    const x=wide*k*.327;
    fold([[x,hem,-.016],[x*.92,hem+.084,.066-x*x*2],
      [x*.677,.451,.084-x*x],[x*.36,.599,.08]],.013,bronzeDark);
  }
  if(guard){
    loft([[0,.552,0,.114,.091],[0,.59,0,.119,.093],[0,.616,0,.115,.084]],bronzeDark,12);
    b.box(.02*h,.561*h,.093*h,.047*h,.038*h,.012*h,high);
    rod([-.147,.413,.094],[.123,.771,.079],.032,high);
    rod([-.09,.413,.137],[.114,.686,.114],.013,bronzeDark);
    rod([.077,.539,.041],[-.317,.278,-.119],.019,bronzeDark);
    rod([-.319,.278,-.119],[-.406,.277,-.136],.02,bronzeDark);
    oval(-.133,.491,-.002,.063,.071,.071,bronzeDark);
    // Long straight staff in the right hand.
    rod([-.192,-.043,.138],[-.161,.934,.172],.011,bronzeDark);
    rod([-.192,-.045,.139],[-.184,.263,.147],.022,bronzeCast);
  }else if(!boy){
    for(const s of sides)rod([.08*s,.8,.053],[0,.727,.099],.014,high);
  }
  for(const s of sides){
    const upper=[s*.109,.778,-.002];
    const elbow=[s*(teacher?.189:.151),teacher?.636:.619,guard&&s<0?.069:.007];
    const hand=guard?(s<0?[-.171,.624,.153]:[.176,.455,.068]):
      teacher?[s*.267,.551,.047]:[s*.175,.493,.054];
    const scale=guard?1.13:1;
    const shoulder=mixPoint(upper,elbow,.061);
    loft([[...hand,.022,.021],[...mixPoint(hand,elbow,.534),.036*scale,.033*scale],
      [...elbow,.041*scale,.041*scale],[...mixPoint(upper,elbow,.428),.042*scale,.046*scale],
      [...shoulder,.05*scale,.052*scale],[upper[0]*.822,upper[1]+.022,-.003,.045,.038],
      [upper[0]*.774,upper[1]+.039,-.012,.013,.01]],bronzeCast,9);
    oval(...hand,.028,.039,.033,high);
    if(guard)rod(mixPoint(elbow,hand,.698),mixPoint(elbow,hand,.834),.048,high);
    if(child&&s<0)b.box(-.172*h,.268*h,.086*h,.107*h,.19*h,.152*h,bronzeDark);
  }
  oval(0,.847,.008,.044,.071,.042);
  oval(0,.909,.013,.067*size,.081*size,.074*size,high,14);
  oval(0,.911,-.024,.071*size,.088*size,.067*size,bronzeDark);
  oval(0,.908,.088,.012,.017,.017,high,8);
  for(const s of sides)oval(s*.024,.923,.08,.011,.005,.006,bronzeDark,7);
  if(guard){
    oval(0,.861,.063,.057,.063,.035,bronzeDark);
    oval(0,.979,.002,.088,.036,.091,bronzeDark);
    for(let i=0;i<9;i++){
      const a=i*TAU/9;
      oval(.07*Math.sin(a),.971,.075*Math.cos(a),.027,.023,.023,bronzeCast,7);
    }
  }
  if(teacher)oval(.014,.95,-.088,.041,.042,.042,bronzeCast);
  if(kind==='girl')for(const s of sides)oval(s*.081,.937,-.011,.035,.048,.032,high,7);
}

function mixPoint(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}

function teacher(b){
  b.place(196.81,18.63,PI,()=>{
    for(let k=-3;k<=3;k++){
      const d=k*.4;
      solidAt(b,'bank-teacher',3.636*Math.sqrt(1-(d/1.49)**2),.386,.405,0,-.042,d)
    }
    for(const [x,z,r,h] of [[0,-.147,.378,2.58],[-.744,.099,.224,1.55],[.649,.162,.245,1.48],[.063,.614,.211,1.355]])
      postAt(b,'bank-sculpture',r,h,x,.372,z);
    b.turn(0,-.076,0,granite,[[0,1.851],[.153,1.844],[.193,1.568],[.329,1.495],[.33,0]],13,false,.769);
    b.turn(0,.246,0,bronzeDark,[[0,1.329],[.113,1.267],[.128,0]],11,false,.787);
    b.at(0,.372,-.147,.128,()=>figure(b,2.586,'teacher'));
    b.at(-.744,.372,.099,.654,()=>figure(b,1.548,'boy'));
    b.at(.649,.372,.162,-.734,()=>figure(b,1.483,'girl'));
    b.at(.063,.372,.614,2.971,()=>figure(b,1.355,'boy'));
  });
}

function inscription(b,text,h,y,z){
  // Raised letters kept in the same cast-metal batch as the statue.
  const glyphs={
    '0':['011030414334140301'], '1':['032420','1040'], '2':['03143443420040'],
    '6':['43341403011030413202'],
    'А':['002440','1131'], 'В':['000434433202','0232413000'],
    'Г':['000444'], 'Е':['44040040','0232'], 'Ж':['000224','042240','2024','442200','4022'],
    'И':['04004440'], 'К':['0004','0244','0240'], 'Л':['0014144440'],
    'М':['0004224440'], 'Н':['0004','4044','0242'], 'О':['011030414334140301'],
    'Р':['00043443423202'], 'С':['4334140301103041'], 'Т':['0444','2420'],
    'У':['042244','222000'], 'Я':['40441403021242','0022']
  };
  const pitch=h*.902,left=-pitch*(text.length-.27)/2;
  for(let i=0;i<text.length;i++)for(const path of glyphs[text[i]]||[]){
    const x=left+pitch*i;
    for(let k=2;k<path.length;k+=2)b.strip(
      x+Number(path[k-2])*h*.169,y+Number(path[k-1])*h*.246,
      x+Number(path[k])*h*.169,y+Number(path[k+1])*h*.246,z,h*.124,.039,bronzeCast);
  }
}

function founders(b){
  b.place(379.72,23.12,PI,()=>{
    // Broad sloped base in polished red granite, six stone courses above.
    const red=0x875146,edge=0x693e3b;
    const square=(a,y,u,h,m)=>{
      const radius=Math.SQRT2;
      b.turn(0,y,0,m,[[0,0],[0,a*radius],[h,u*radius],[h,0]],4);
    };
    solidAt(b,'bank-base',8.794,.278,8.794,0,-.064);
    solidAt(b,'bank-plinth',7.72,.469,7.72,0,.214);
    solidAt(b,'bank-monument',3.81,5.45,3.81,0,.68);
    square(4.397,-.064,4.397,.278,edge);
    square(4.388,.214,3.376,.469,b.winter?snow:red);
    square(2.095,.68,2.095,.229,edge);
    for(let k=0;k<6;k++){
      const r=1.881-.088*k,y=.908+k*.844;
      square(r,y,r-.074,.826,red);
      square(r,y+.821,r-.078,.027,edge);
    }
    square(1.43,5.953,1.43,.178,b.winter?snow:red);
    b.turn(0,6.105,0,bronzeDark,[[0,1.341],[.326,1.26],[.503,1.116],[.674,.839],[.678,0]],9,false,.786);
    b.at(0,6.74,0,-.169,()=>figure(b,5.883,'founder'));
    // Cast crest and individual lines below it, sized for the passing camera.
    b.panel(0,4.191,1.629,.881,.961,.039,bronzeDark);
    b.arch(0,5.142,1.693,0,.463,.078,bronzeCast,10,.498);
    for(const s of sides){
      for(let j=0;j<4;j++)b.strip(.367*s,4.059+j*.233,.577*s,4.404+j*.239,1.694,.073,.105,bronzeCast);
      b.strip(0,4.113,.382*s,4.203,1.699,.134,.076,bronzeCast);
    }
    inscription(b,'1661',.163,3.624,1.651);
    inscription(b,'ОСНОВАТЕЛЯМ',.151,3.221,1.723);
    inscription(b,'ИРКУТСКА',.211,2.824,1.749);
    inscription(b,'ОТ ГОРОЖАН',.155,2.473,1.759);
    inscription(b,'2011',.163,2.098,1.803);
  });
}

function westernBeds(b,i){
  // Separate the footways with layers of trees on the existing beds.
  for(const [s,d,h,kind] of [[210.3,15.31,5.7,1],[224.4,14.57,6.44,2],[235.8,14.87,5.36,0],
   [248.7,15.21,6.12,2],[254.8,14.44,5.9,1],[268.4,14.6,6.8,0],
   [275.5,15.22,5.24,2],[280.3,14.72,5.96,1],[304.7,14.49,6.34,2]]){
    if((s<250)===(i===0))b.sapling(s,d,h,kind);
  }
  // The mapped footpath between the two strips stays clear.
  if(i===0){
    b.plot([[207.4,12.5,16.6],[244.3,12.7,16.4],[250,12.69,16.45]]);
    b.plot([[207.5,20.3,26.7],[234.4,20.36,28.2],[250,20.4,28.75]]);
  }else{
    b.plot([[250,12.69,16.45],[267.5,12.6,16.6],[290.6,12.3,16.33],[321.8,11.9,16.05],[359.5,11.8,15.7]]);
    b.plot([[250,20.4,28.75],[283.4,20.2,30.1],[359.7,19.5,30.8]]);
  }
  for(let s=211;s<358;s+=5.414){
    if((s<250)!==(i===0))continue;
    b.place(s,13.778-b.random()*.309,0,()=>{
      b.foliage(0,.066,0,.393+.131*b.random(),Math.floor(b.random()*6));
    });
  }
  for(const s of [211,242,259,288,321,353]){
    if((s<250)!==(i===0))continue;
    b.benchSet(s,17.119,s===353?PI:0);
    b.benchSet(s+1.901,31.325,0);
    b.place(s+.681,19.117,0,()=>b.planter());
  }
  for(const s of [217,246,278,313,346]){
    if((s<250)!==(i===0))continue;
    b.place(s,20.562,0,()=>b.globe());
  }
}

export function makeEmbankment(route,winter=false,i=0,mats=null){
  const b=new Promenade(route,winter,i,mats);
  if(i===0){
    b.plot([[-47.571,25.9,31.4],[-1.4,25.9,32.2]]);
    b.plot([[.631,25.92,32.3],[22.24,25.92,32.56],[25.516,21.82,32.621]]);
    b.plot([[22.267,13.331,17.745],[25.346,13.472,17.647]]);
    b.plot([[-47.514,13.233,25.818],[22.159,13.244,25.817]],winter?0xcbd1d9:0x938f89);
    b.plot([[70.79,11.42,30.05],[123.72,12.001,26.232]]);
    b.plot([[123.73,12.001,13.643],[152.381,12.29,13.186],[152.939,12.298,16.298],[186.731,12.723,16.221]]);
    b.plot([[144.356,21.65,25.683],[152.839,21.548,25.769],[153.336,20.143,25.773],[187.1,20.324,25.813]]);
    plaza(b);playground(b);mark(b,'teacher',()=>teacher(b));
    for(const [s,d,h,j] of [[5,29.027,3.717,1],[19,28.951,4.126,0],[76,23.286,4.47,2],[97,22.69,3.613,1],
      [113.91,22.133,4.932,0],[168.76,23.357,3.87,2],[221,24,3.694,0],[237,24.741,4.219,1]])b.sapling(s,d,h,j);
    for(const s of [-26,4,91,117,166,183])b.benchSet(s,s<100?32.441:27.914,0);
    for(const s of [-22,13,84,108,159,178])b.place(s,s<100?30.824:24.151,0,()=>b.globe());
    for(const s of [8.764,17.997,79,103,116,172,184,190.724,202.726])
      b.place(s,s<22?12.098:s<181?10.774:s<189?17.322:18.712,0,()=>b.planter());
    for(let k=0;k<11;k++)b.place(80.231+k*3.976,12.856,0,()=>b.foliage(0,.073,0,.34+b.random()*.225,k%6));
  }
  if(i===1){
    mark(b,'founders',()=>founders(b));
    for(const [s,d,h,j] of [[262.15,24.6,3.621,2],[273.72,24.53,4.669,0],[304.45,25.79,4.835,2],
      [324.81,26.57,3.916,0],[342.45,26.28,3.482,1],[408.57,23.8,4.134,0],[425.8,25.1,3.924,1]])b.sapling(s,d,h,j);
    b.plot([[397.331,18.3,28.71],[427.544,18.353,28.727],[432.469,28.481,28.717]]);
    b.plot([[396.998,10.36,14.33],[427.321,9.457,14.318],[492.051,9.866,14.414]]);
    b.plot([[440.739,18.471,18.664],[446.357,18.41,26.302],[451.588,18.4,32.832],
      [458.929,18.406,35.868],[484.17,18.399,35.963]]);
    for(const s of [367.714,391.758,404.11,425.255,447.663]){
      b.benchSet(s,29.744,0);b.place(s+.653,17.072,0,()=>b.planter());
    }
    for(const s of [384.736,399.183,428.395,454.121])b.place(s,28.654,0,()=>b.globe());
    for(let j=0;j<12;j++)b.place(400.053+j*7.371,11.847,0,()=>b.foliage(0,.074,0,.501+b.random()*.235,j%6));
  }
  if(i===0||i===1)westernBeds(b,i);
  const group=b.finish('Нижняя набережная Ангары');
  // Keep the vertex positions near zero to preserve the millimetre details.
  group.position.set(b.base.x,b.base.y,b.base.z);
  group.traverse(o=>{if(o.isMesh)o.material.userData.local=true;});
  if(b.fixtures)group.userData.fixtures=b.fixtures;
  const layer=(batch,mat,kind)=>{
    const mesh=batch.emit(group,mat);
    if(mesh)mesh.userData.contactFrame=[b.base.x,b.base.y,b.base.z,kind]
  };
  if(mats?.turf)layer(b.turf,mats.turf,'gravel');
  if(mats?.tree)b.trees.emit(group,mats.tree,true);
  if(mats?.gravel)layer(b.paving,mats.gravel,'gravel');
  return group;
}
