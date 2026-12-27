// Lake Baikal fleet. Model-space origin at the waterline, bow pointing down -Z.
// Hull sections, windows, rails, fenders and mast stays are actual geometry.
import * as THREE from 'three';
import {Builder, PI, TAU, sides, sheet, glass, metal} from './landmarks-masonry.js';

const white=sheet(0xf5f2e9), cream=sheet(0xdddbc9), grey=sheet(0x838b91), zinc=metal(0xabb4b9);
const orange=sheet(0xf56626), red=sheet(0xb63226), green=sheet(0x008446);
const azure=sheet(0x2479a9), navy=sheet(0x103554), blue=sheet(0x1d548c), teal=sheet(0x17746c);
const graphite=sheet(0x293133), black=0x202323, rust=0x84392d, teak=0x996c49;
const windows=[glass(0x406474),glass(0x2d5061),glass(0x263e50),glass(0x3f596b)];
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(p,q,t)=>p.map((v,k)=>lerp(v,q[k],t));

export class Ship extends Builder {
  // Stations are longitudinal fraction, half-beam fraction and sheer. The
  // changing rake above and below the waterline gives the bow its sharp stem.
  hull(length,width,deck,depth,stations,colors){
    const {side,accent,cap,chine,surface}=colors;
    const B=width/2,L=length/2;
    const sections=stations.map(([u,f,h])=>{
      const z=u*L,y=deck+h;
      const flared=Math.max(0,(-u-.42)/.58);
      const stern=Math.max(0,(u-.72)/.28);
      const rake=length*.056*flared;
      const abaft=length*.026*stern;
      const pt=(beam,y,k,extra=0)=>[B*f*beam+extra*f,y,z+k*(rake-abaft)];
      return [
        pt(.003,-depth,1.79),pt(.457,-depth*.876,1.54),
        pt(.756,-depth*.573,1.21),pt(.895,-depth*.131,.993),pt(.901,.063,.96),
        pt(.913,.156,.892),pt(.981,y*.694,.289),
        pt(.988,y*.757,.241),pt(1,y-.127,.038),
        pt(1,y-.096,0,.056),pt(1,y-.021,0,.056),pt(.997,y,0),
      ];
    });
    const finish=[rust,rust,rust,rust,chine,side,accent,side,cap,cap,cap];
    const reflect=(p,s)=>[p[0]*s,p[1],p[2]];
    const last=sections.length-1,top=finish.length;
    for(let i=0;i<last;i++){
      const a=sections[i],b=sections[i+1];
      for(const s of sides){
        for(let k=0;k<top;k++){
          const l=s>0?a:b,r=s>0?b:a;
          this.face(reflect(l[k],s),reflect(l[k+1],s),reflect(r[k+1],s),reflect(r[k],s),finish[k]);
        }
      }
      this.face(a[top],reflect(a[top],-1),reflect(b[top],-1),b[top],surface);
      this.face(reflect(a[0],-1),a[0],b[0],reflect(b[0],-1),rust);
    }
    for(const s of sides){
      const section=sections[s<0?0:last];
      for(let j=0;j<top;j++){
        this.face(reflect(section[j],-s),reflect(section[j],s),reflect(section[j+1],s),reflect(section[j+1],-s),finish[j]);
      }
    }
    this.length=length;this.width=width;this.deck=deck;
    this.sections=sections.map(p=>p[top]);
  }
  rail(points,h=.86,m=white,strands=2,pitch=1.12,r=.023){
    const raise=(p,d)=>[p[0],p[1]+d,p[2]];
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/pitch));
      for(let j=0;j<n;j++){
        const p=mix(a,b,j/n);
        this.rod(p,raise(p,h+.023),r*1.17,m,5);
      }
      for(let k=1;k<=strands;k++){
        const y=k*h/strands;
        this.rod(raise(a,y),raise(b,y),k===strands?r:r*.731,m,5);
      }
    }
    const last=points.at(-1);
    this.rod(last,raise(last,h+.017),r,m,5);
  }
  bulwark(h,m=white,skip=0,r=.023){
    const end=this.sections.at(-1);
    for(const s of sides){
      const path=this.sections.slice(0,this.sections.length-skip).map(p=>[p[0]*s*.98,p[1],p[2]]);
      this.rail(path,h,m,2,1.3,r);
    }
    if(!skip)this.rail([[-end[0],end[1],end[2]],end],h,m,2,1.23,r);
  }
  ring(x,y,z,r,thickness,life=true){
    const point=i=>[x+r*Math.cos(i*TAU/16),y+r*Math.sin(i*TAU/16),z];
    for(let i=0;i<16;i++)
      this.rod(point(i),point(i+1),thickness,life?(i%4===0?white:orange):black,7);
    if(!life){
      this.rod([x-.056,y+r-.037,z],[x-.124,y+r*2.087,z-.163],.02,graphite,5);
      this.rod([x+.056,y+r-.037,z],[x+.124,y+r*2.087,z-.163],.02,graphite,5);
    }
  }
  porthole(x,y,z,r){
    for(let j=0;j<12;j++){
      const p=(n,s,d)=>[x+Math.cos(n*PI/6)*s,y+Math.sin(n*PI/6)*s,z+d];
      this.face(p(j,r,.048),p(j,r*1.24,.037),p(j+1,r*1.24,.037),p(j+1,r,.048),zinc);
      this.face([x,y,z+.046],p(j,r,.048),p(j+1,r,.048),null,windows[2]);
    }
  }
  // Polygonal deckhouse with canted glazing and continuously wrapping sills.
  house(z0,z1,w,y,h,m=white,coaming=blue,slant=.012,paneWidth=1.12,bridge=false){
    const bevel=Math.min(.49,w*.137);
    const W=w/2-bevel;
    const shape=[[-W,z0],[W,z0],[w/2,z0+bevel],[w/2,z1-bevel],[W,z1],[-W,z1],[-w/2,z1-bevel],[-w/2,z0+bevel]];
    const poly=(j,offset,t)=>{
      const [x,z]=shape[j%8];
      return [x+Math.sign(x)*offset,y+t*h,z+(z<(z1+z0)/2?-offset:offset)];
    };
    const bands=[[0,0],[0,.055],[0,bridge?.336:.386],[.032,bridge?.375:.424],[slant,.856],
      [slant,.921],[slant+.134,.944],[slant+.135,1]];
    const colors=[coaming,m,coaming,windows[1],m,coaming,m];
    for(let j=0;j<8;j++){
      for(let k=0;k<bands.length-1;k++){
        const a=poly(j,...bands[k]),b=poly(j,...bands[k+1]),c=poly(j+1,...bands[k+1]),d=poly(j+1,...bands[k]);
        if(k!==3){this.face(a,b,c,d,colors[k]);continue;}
        const n=Math.max(1,Math.round(Math.hypot(a[0]-d[0],a[2]-d[2])/paneWidth));
        const post=.031/Math.max(.5,Math.hypot(a[0]-d[0],a[2]-d[2])/n);
        for(let u=0;u<n;u++){
          const width=(u+post)/n,last=(u+1-post)/n;
          const p=mix(a,d,width),q=mix(b,c,width),r=mix(b,c,last),s=mix(a,d,last);
          this.face(p,q,r,s,windows[(u*3+j)%4]);
          this.face(mix(a,d,u/n),mix(b,c,u/n),q,p,m);
          this.face(s,r,mix(b,c,(u+1)/n),mix(a,d,(u+1)/n),m);
          if(bridge&&j===0){
            const f=mix(p,s,.259),g=mix(q,r,.543);
            f[2]-=.039;g[2]-=.037;
            this.rod(f,g,.017,graphite,4);
          }
        }
      }
      const top=bands.at(-1);
      this.face([0,y+h,(z0+z1)/2],poly(j+1,...top),poly(j,...top),null,m);
    }
  }
  // Horizontal line of double bitt bollards along the deck's centre line.
  bitts(x,y,z,size=1){
    this.box(x,y,z,.537*size,.081*size,.375*size,graphite);
    for(const s of sides){
      this.turn(x+s*.141*size,y+.058*size,z,ironCoat,[[0,.087*size],[.257*size,.087*size],
        [.27*size,.113*size],[.319*size,.113*size],[.319*size,0]],8);
    }
  }
  stairs(x,y,z,width,height,run){
    const count=Math.ceil(height/.228);
    for(let k=0;k<count;k++)this.box(x,y+k*height/count,z-k*run/count,width,.073,run/count+.018,grey);
    for(const s of sides){
      const a=[x+width/2*s,y,z],b=[x+width/2*s,y+height,z-run];
      this.rod(a,b,.055,white,5);
      this.rail([a,b],.778,white,1,.764);
    }
  }
  flag(x,y,z,size=1){
    const p=(u,v)=>[x+size*(.386*u+.107*Math.sin(5.397*u+.42*v)*u),
      y+size*(-.599*v-.129*u+.05*Math.sin(5.883*u)*u),z+size*.928*u];
    for(let j=0;j<3;j++)for(let k=0;k<7;k++){
      const c=[white,blue,red][j];
      const a=p(k/7,j/3),b=p((k+1)/7,j/3),d=p(k/7,(j+1)/3),q=p((k+1)/7,(j+1)/3);
      this.face(a,b,q,d,c);this.face(d,q,b,a,c);
    }
  }
  navigation(x,y,z,h,flag=true){
    this.rod([x,y,z],[x,y+h,z+h*.073],h*.024,white,7);
    this.rod([x,y+h*.417,z+.04*h],[x-.318*h,y,z+.34*h],.031,steelCoat,4);
    this.rod([x,y+h*.417,z+.04*h],[x+.318*h,y,z+.34*h],.031,steelCoat,4);
    this.box(x,y+.588*h,z+.041*h,h*.766,.091,.073,white);
    for(const s of sides){
      const p=[x+s*h*.348,y+h*.646,z+.043*h];
      this.rod([p[0],p[1]-.062,p[2]],p,.068,s===1?green:red,8);
      this.rod([x+s*h*.348,y+h*.628,z+.043*h],[x,y+h*.897,z+.073*h],.012,ironCoat,4);
    }
    this.rod([x,y+h,z+h*.071],[x,y+h*1.33,z+h*.089],.014,ironCoat,5);
    this.turn(x,y+h*.899,z+.069*h,white,[[0,.102],[.168,.104],[.205,.001]],8);
    if(flag)this.flag(x,y+h*.88,z+h*.074,.347*h);
  }
  radar(y,z,s=1){
    this.turn(0,y,z,cream,[[0,s*.153],[s*.21,s*.154],[s*.255,s*.264],[s*.336,s*.261]],10);
    this.box(0,y+.336*s,z,1.377*s,.142*s,.169*s,white);
    this.box(0,y+.355*s,z-.095*s,1.034*s,.054*s,.011*s,grey);
  }
  funnel(x,y,z,h,d,color){
    this.turn(x,y,z,color,[[0,d],[h*.76,d*.93]],12,true,1.47);
    this.turn(x,y+h*.76,z,cream,[[0,d*.941],[h*.074,d*.948]],12,true,1.47);
    this.turn(x,y+h*.83,z,graphite,[[0,d*.943],[h*.17,d*.967],[h*.18,0]],12,true,1.47);
    for(const s of sides)this.turn(x,y+h*.907,z+s*.436*d,black,[[0,.396*d],[.244*h,.396*d],[.244*h,0]],9,true);
  }
}

const ironCoat=sheet(0x31383c),steelCoat=sheet(0xb5b6b3);

function passenger(){
  const b=new Ship();
  b.hull(28.48,5.866,1.43,1.149,[
    [-1,.012,.787],[-.955,.26,.631],[-.87,.531,.457],[-.757,.744,.286],
    [-.619,.891,.123],[-.447,.977,.016],[-.272,1,0],[.13,1,0],[.402,1,0],
    [.704,.983,0],[.879,.943,.027],[.969,.867,.051],[1,.769,.053]
  ],{side:white,accent:blue,cap:navy,chine:navy,surface:teak});
  b.bulwark(.844,white);
  // Passenger saloon and bridge with blue trim and an open stern promenade.
  b.house(-7.835,8.225,4.405,1.428,2.29,white,azure,.031,1.162);
  b.box(0,3.717,.631,5.614,.145,18.384,white);
  b.box(0,3.846,.631,5.647,.095,18.414,blue);
  b.box(0,3.937,.631,5.517,.026,18.297,grey);
  b.house(-7.189,-2.698,4.113,3.942,2.316,white,navy,.256,.881,true);
  b.box(0,3.951,-1.455,2.832,1.307,2.647,cream);
  b.box(0,5.24,-1.455,2.977,.135,2.734,white);
  b.funnel(0,5.348,-1.297,1.244,.407,blue);
  b.navigation(0,6.248,-5.736,2.487);
  b.radar(6.251,-6.736);
  b.bitts(0,1.871,-12.068);
  b.turn(0,1.724,-10.912,grey,[[0,.437],[.311,.439],[.361,.314],[.634,.314],[.635,0]],10);
  b.rod([0,2.23,-13.962],[0,3.776,-14.003],.031,white,6);
  b.rod([0,3.774,-14.003],[0,8.113,-5.636],.011,grey,4);
  b.rod([0,8.217,-5.692],[0,6.346,8.974],.013,grey,4);
  b.rod([0,4.109,9.257],[0,6.393,8.971],.043,white,5);
  b.stairs(1.37,1.47,12.432,.966,2.492,2.612);
  b.bitts(0,1.486,13.711);
  // Aft canvas shelter and timber benches on the observation deck.
  b.box(0,6.048,5.043,4.915,.11,7.648,azure);
  for(const s of sides){
    b.at(s*2.35,0,5.022,s*PI/2,()=>{
      b.panel(0,5.902,.022,7.635,.207,.084,blue);
      b.panel(0,5.949,.12,7.619,.038,.019,white);
    });
    for(const z of [1.357,3.811,6.318,8.744])b.rod([s*2.358,3.916,z],[s*2.358,6.054,z],.04,white,5);
    for(const z of [2.598,5.033,7.474]){
      b.box(s*1.697,4.319,z,.586,.133,2.071,teak);
      b.box(s*1.953,4.426,z,.093,.379,2.083,teak);
      b.box(s*1.694,3.946,z,.513,.376,1.541,white);
    }
    for(const z of [-5.751,-2.511,.771,4.168,7.846])
      b.rod([s*2.687,1.426,z],[s*2.687,3.722,z],.046,white,5);
    b.rail([[s*2.705,3.951,-8.364],[s*2.705,3.951,9.697]],.891,white,2);
    b.at(s*2.852,0,0,s*PI/2,()=>{
      for(let j=-4;j<=4;j++)b.porthole(1.151*j,.739,-.031,.15);
      for(const z of [-4.414,3.036,7.865])b.ring(-s*z,.991,.101,.224,.082,false);
      for(const z of [-5.611,-.924,6.542])b.ring(-s*z,1.985,-.012,.309,.085);
      b.ring(s*3.639,4.471,-.086,.321,.084);
    });
    b.at(s*2.215,0,-6.132,s*PI/2,()=>{
      b.panel(0,1.478,.041,.978,2.091,.089,white);
      b.panel(0,2.397,.151,.702,.958,.041,windows[3]);
      b.panel(.273,2.222,.167,.164,.055,.043,grey);
    });
    // Searchlight, life-raft drums, side running lights and cleats.
    b.turn(s*1.661,6.234,-6.327,white,[[0,.137],[.235,.123],[.26,.092]],8);
    b.rod([s*1.661,6.56,-6.251],[s*1.661,6.584,-6.584],.149,white,10);
    b.box(s*1.659,6.488,-6.598,.212,.211,.041,cream);
    b.box(s*2.281,6.214,-5.796,.184,.174,.307,s>0?green:red);
    b.bitts(s*2.179,1.526,-8.641,.829);
    b.bitts(s*2.189,1.471,11.395,.829);
    for(const z of [.206,-.836]){
      b.turn(s*2.013,3.979,z,white,[[0,.284],[.055,.371],[.634,.371],[.72,.28],[.738,0]],12,true);
      b.turn(s*2.013,4.244,z,orange,[[0,.378],[.075,.378]],12,true);
    }
  }
  b.rail([[-2.702,3.95,-8.371],[2.702,3.95,-8.371]],.89,white,2);
  b.rail([[-2.703,3.95,9.699],[.811,3.95,9.699]],.89,white,2);
  b.rail([[1.942,3.95,9.699],[2.703,3.95,9.699]],.89,white,2);
  return b.finish('Экскурсионный теплоход');
}

function tug(){
  const b=new Ship();
  b.hull(18.731,5.233,1.232,1.578,[
    [-1,.078,.844],[-.97,.446,.754],[-.867,.737,.574],[-.748,.903,.442],
    [-.615,.958,.257],[-.448,1,.134],[-.312,1,.052],[-.137,1,.003],
    [.223,1,0],[.586,.978,.012],[.769,.921,.028],[.917,.797,.064],
    [.989,.612,.11],[1,.347,.115]
  ],{side:azure,accent:navy,cap:graphite,chine:graphite,surface:grey});
  b.bulwark(.673,cream,2);
  b.house(-4.907,1.589,3.845,1.243,2.249,white,azure,.016,1.017);
  b.box(0,3.489,-1.584,4.552,.176,7.102,cream);
  b.box(0,3.635,-1.581,4.568,.084,7.126,navy);
  b.house(-4.351,-.921,3.624,3.718,2.082,white,azure,.157,.737,true);
  b.navigation(0,5.798,-2.542,2.511);
  b.radar(5.785,-3.775,.814);
  b.funnel(0,3.691,.394,2.823,.687,azure);
  b.box(0,1.235,2.386,3.238,1.046,1.852,cream);
  b.box(0,2.271,2.38,3.443,.162,2.024,azure);
  b.bitts(0,1.807,-7.977,1.136);
  for(const s of sides){
    b.bitts(s*1.746,1.291,6.496,1.077);
    b.rail([[2.212*s,3.714,-5.082],[2.212*s,3.714,1.921]],.687,cream,2);
    b.at(2.603*s,0,0,s*PI/2,()=>{
      for(let j=0;j<6;j++){
        const z=-5.264+j*2.067,f=j===0||j===5?-.057:.046;
        b.ring(-s*z,j===0?1.021:.794,f+.099,.303,.121,false);
      }
    });
    b.at(s*1.932,0,-1.736,s*PI/2,()=>{
      b.panel(-1.832*s,1.301,.034,.926,2.046,.077,cream);
      b.porthole(-1.832*s,2.733,.119,.207);
      b.ring(1.291*s,1.859,.247,.304,.092);
      b.ring(-1.608*s,4.035,.307,.297,.083);
    });
    b.box(s*1.971,5.793,-3.441,.183,.16,.29,s>0?green:red);
    b.box(s*1.491,2.334,2.149,.119,.466,.726,white);
    // Fender belt follows the sheer rather than a straight slab to the stem.
    const path=b.sections.map(p=>[p[0]*s*1.004,p[1]-.207,p[2]]);
    for(let i=1;i<path.length;i++)b.rod(path[i-1],path[i],.104,graphite,7);
    b.rod([s*.703,1.216,7.556],[s*.683,2.393,7.529],.161,graphite,8);
  }
  b.rail([[-2.228,3.714,-5.079],[2.228,3.714,-5.079]],.692,white);
  b.rod([-.801,2.317,7.531],[.801,2.317,7.531],.167,graphite,8);
  // Working winch, tow line, guide rollers and a compact lifting jib.
  b.box(0,1.236,4.919,2.172,.18,1.257,navy);
  b.rod([-.734,1.916,4.912],[.734,1.916,4.912],.407,grey,14);
  for(let i=-5;i<=5;i++)b.rod([.126*i-.018,1.916,4.912],[.126*i+.017,1.916,4.912],.423,graphite,12);
  for(const s of sides)b.box(s*.871,1.387,4.903,.227,.947,1.12,azure);
  b.rod([0,2.183,4.921],[0,1.652,7.561],.031,ironCoat,6);
  b.turn(-1.373,1.241,3.938,azure,[[0,.372],[.211,.371],[.391,.187],[2.724,.191],[2.729,0]],10);
  b.rod([-1.373,3.393,3.937],[-1.373,4.613,6.685],.132,azure,7);
  b.rod([-1.373,3.939,3.938],[-1.373,4.619,6.686],.038,grey,5);
  b.rod([-1.373,4.605,6.637],[-1.373,3.093,6.637],.019,black,4);
  b.box(-1.373,2.938,6.638,.192,.197,.173,orange);
  b.stairs(1.622,1.234,4.177,.724,2.483,2.263);
  return b.finish('Байкальский буксир');
}

function fishing(){
  const b=new Ship();
  b.hull(8.191,2.677,.69,.596,[
    [-1,.012,.417],[-.919,.405,.319],[-.773,.729,.19],[-.627,.877,.117],
    [-.421,.966,.046],[-.153,1,0],[.316,1,0],[.747,.972,0],[1,.919,0]
  ],{side:white,accent:teal,cap:graphite,chine:teal,surface:cream});
  b.bulwark(.464,zinc,3,.017);
  b.box(0,.691,-.732,1.991,.398,3.751,cream);
  b.house(-1.97,.957,1.986,1.083,1.482,white,teal,-.183,.756,true);
  b.box(0,2.543,-.402,2.042,.084,3.305,teal);
  b.box(0,2.626,-.402,1.921,.05,3.136,white);
  b.radar(2.666,-1.143,.544);
  b.rod([.624,2.642,.197],[.62,3.955,.481],.019,zinc,5);
  b.rod([-.617,2.644,.213],[-.615,3.519,.326],.022,zinc,5);
  b.bitts(0,.921,-3.168,.534);
  // Rear bench, tackle chest, rod rests and a dark outboard engine.
  b.box(0,.686,3.606,2.211,.477,.463,white);
  b.box(0,1.162,3.604,2.22,.086,.51,teak);
  b.box(0,.682,1.914,.947,.466,.731,azure);
  b.box(0,1.132,1.914,1.008,.097,.76,white);
  for(const s of sides){
    b.box(s*1.167,.694,2.469,.179,.31,2.992,cream);
    b.rod([s*1.052,.893,2.147],[s*1.19,1.139,2.421],.047,grey,5);
    b.rod([s*1.189,1.133,2.421],[s*1.358,2.488,3.351],.022,graphite,4);
    b.rod([s*1.358,2.488,3.351],[s*1.373,3.13,4.121],.013,black,4);
    b.rod([s*1.373,3.13,4.121],[s*1.29,.544,4.091],.004,grey,3);
    b.at(s*1.243,0,1.373,s*PI/2,()=>b.ring(0,1.117,0,.231,.068));
    b.turn(s*1.289,.272,-.89,white,[[0,.03],[.067,.111],[.39,.113],[.493,.03]],8,true);
    b.rod([s*1.289,.731,-.89],[s*1.227,1.093,-.903],.016,graphite,4);
    b.box(s*.965,2.538,-1.664,.074,.052,.098,s>0?green:red);
  }
  b.box(0,.237,4.104,.513,.353,.437,grey);
  b.turn(0,.342,4.327,graphite,[[0,.203],[.147,.322],[.661,.348],[.803,.257],[.831,0]],10,true,1.226);
  b.turn(0,.677,4.327,red,[[0,.349],[.064,.348]],10,true,1.226);
  b.box(0,-.309,4.365,.174,.707,.264,black);
  b.rod([0,-.262,4.327],[0,-.291,4.704],.073,grey,7);
  return b.finish('Рыбацкий катер');
}

const make={passenger,tug,fishing},templates=new Map();

export function createShip(type){
  if(!Object.hasOwn(make,type))throw new Error('Unknown vessel: '+type);
  if(!templates.has(type)){
    const template=make[type]();
    const box=new THREE.Box3().setFromObject(template);
    template.userData.length=box.max.z-box.min.z;
    template.userData.width=box.max.x-box.min.x;
    const dx=(box.min.x+box.max.x)*.5,dz=(box.min.z+box.max.z)*.5;
    for(const mesh of template.children){
      // Centre fore-and-aft including the motor. The keel remains below y=0.
      mesh.geometry.translate(-dx,0,-dz);
      mesh.geometry.userData.keep=true;
      mesh.material.userData.keep=true;
      mesh.userData.keep=true;
    }
    templates.set(type,template);
  }
  // Clones share immutable buffers and materials, with independent transforms.
  return templates.get(type).clone();
}

