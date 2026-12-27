// Posyolok Nikola, the lower terrace of Angarskaya Street. The river-facing
// axis is the long direction of OSM way 267940903, with X along the shore.
// Hotel Nikola opposite has a confirmed address pin but no footprint here.
import {sheet,glass,snow,sides,PI} from './landmarks-masonry.js';
import {black,salt,silver} from './landmarks-ring-tools.js';
import {nikola} from './landmarks-ring-banks.js';
import {runabout} from './landmarks-ring-boats.js';

const cream=0xe6dcc8,plaster=0xe0c8ac,white=0xf0efe9,stone=0xaf9070;
const walnut=0x5c3929,oak=0x96643d,cedar=0x785034,coffee=sheet(0x41332d);
const window=glass(0x49606f),coal=sheet(0x484441),slate=sheet(0x637b8f);
const wall=0x71442d,post=sheet(0x433d39),paving=0xb69b83;

function rails(b,x,y,z,w,h=.964,tone=walnut,n=10){
  b.box(x,y+h-.064,z,w,.071,.091,tone);
  b.box(x,y+.247,z,w,.097,.083,tone);
  for(let i=0;i<=n;i++)b.box(x+w*(i/n-.5),y,z,.065,h,.075,tone);
}

// The two gable ends are visible from opposite sides of the main road.
function gable(b,x,z,w,d,y,rise,color,trim,roof,overhang=.479){
  const r=w/2+overhang,D=d/2+overhang;
  b.at(x,y,z,0,()=>{
    for(const s of sides)b.at(0,0,s*d/2,s>0?0:PI,()=>{
      b.face([-w/2,-.01,0],[w/2,-.01,0],[0,rise,0],null,color);
      for(const sign of sides)b.strip(0,rise,sign*r,-.31,overhang-.053,.201,.068,trim);
    });
    const m=b.winter?snow:roof;
    b.face([-r,-.174,D],[0,rise+.155,D],[0,rise+.155,-D],[-r,-.174,-D],m);
    b.face([0,rise+.155,D],[r,-.174,D],[r,-.174,-D],[0,rise+.155,-D],m);
    b.box(0,rise+.126,0,.147,.079,2*D,trim);
    for(const side of sides){
      b.box(side*r,-.318,0,.113,.176,2*D,trim);
      b.box(side*(r-overhang*.5),-.327,0,overhang,.122,2*D,walnut);
    }
  });
}
function timberWindow(b,x,y,z,w,h,panes=2){
  b.pane(x,y,z,w,h,{frame:coffee,color:window,panes,lintel:.744,detail:false,trim:.071,sill:false});
  b.panel(x,y-.071,z+.006,w+.151,.081,.133,walnut);
}
function porch(b,x,z,w,depth=1.327){
  b.box(x,.018,z+depth/2,w,.336,depth,stone);
  b.box(x,2.966,z+depth*.547,w+.316,.164,depth+.26,b.winter?snow:coffee);
  for(const s of sides)b.box(x+s*(w/2-.157),.341,z+depth-.183,.171,2.651,.183,walnut);
}
function mansards(b,x,z,w,d,y,n,color,frame,m){
  const step=w/n;
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*step;
    b.box(u,y,z,step*.692,1.976,d,color);
    timberWindow(b,u,y+.174,z+d/2,step*.543,1.503);
    b.box(u,y+1.92,z,step*.749,.124,d+.307,b.winter?snow:m);
    b.box(u,y+1.813,z+d/2+.116,step*.74,.132,.153,frame);
  }
}
function annex(b,x,z,w,d,y,rise,short=false){
  b.at(x,0,z,0,()=>{
    b.box(0,-2.61,0,w,y+2.61,d,cream);
    b.box(0,-2.673,0,w+.089,3.54,d+.079,stone);
    b.box(0,3.13,0,w+.079,.229,d+.073,walnut);
    b.box(0,y-.274,0,w+.123,.278,d+.134,coffee);
    gable(b,0,0,w,d,y,rise,white,coffee,coal,.741);
    for(const side of sides)b.at(0,0,side*d/2,side>0?0:PI,()=>{
      for(let j=0;j<3;j++){
        const X=(j-1)*w*.276;
        timberWindow(b,X,.733,.021,w*.225,2.208,2);
        timberWindow(b,X,3.529,.041,w*.223,2.101,2);
      }
      timberWindow(b,0,y+.171,.052,w*.284,rise*.545,3);
      if(!short||side>0){
        b.box(0,3.172,.683,w*.873,.207,1.426,walnut);
        rails(b,0,3.336,1.32,w*.87,.878,walnut,15);
        for(const s of sides)b.box(s*w*.382,.089,1.251,.186,3.136,.193,walnut);
      }
      b.panel(0,y-.052,.094,w*.699,.166,.117,coffee);
      for(const s of sides){
        b.panel(s*(w/2-.246),.831,.097,.158,y-.811,.081,coffee);
        b.strip(0,y+rise-.278,s*w*.414,y+.034,.108,.174,.064,coffee);
      }
    });
    for(const s of sides)b.at(s*w/2,0,0,s*PI/2,()=>{
      const count=Math.max(2,Math.floor(d/3.052));
      for(let k=0;k<count;k++){
        const x=d*((k+.5)/count-.5);
        for(const h of [.968,3.552])timberWindow(b,x,h,.051,1.871,1.749);
      }
      for(const t of sides)b.pipe(t*(d/2-.374),y-.067,.161,coffee);
      if(!short){
        b.box(0,y+.087,-1.933,d*.737,1.931,3.743,walnut);
        for(let j=0;j<count;j++){
          const x=d*.717*((j+.5)/count-.5);
          timberWindow(b,x,y+.48,-.047,d*.707/count-.142,1.011);
        }
        b.box(0,y+1.936,-1.687,d*.761,.152,4.217,b.winter?snow:coal);
      }
    });
  });
}

function tower(b){
  b.turn(0,-.653,0,coffee,[[0,1.366],[1.376,1.332],[9.827,1.263]],10);
  b.turn(0,8.857,0,window,[[0,1.226],[1.217,1.226]],10);
  for(const y of [.673,3.481,6.329,8.933,10.014]){
    b.turn(0,y,0,coffee,[[0,1.651],[.163,1.682],[.231,1.316]],10);
    b.turn(0,y+.077,0,0xe2bf7b,[[0,1.687],[.061,1.688]],10);
  }
  for(let i=0;i<10;i++)b.at(0,0,0,i*PI/5,()=>{
    b.panel(0,.924,1.288,.057,8.987,.046,walnut);
    if(!(i%2))for(let k=0;k<3;k++)b.panel(0,1.371+k*2.661,1.298,.397,1.344,.061,window);
  });
  b.turn(0,10.168,0,b.winter?snow:coal,[[0,1.868],[.421,1.212],[1.767,.123],[2.256,.033]],10);
  b.rod([0,12.068,0],[0,13.053,0],.052,black,4);
}
function anastasia(b){
  // The main wings use the L-shaped footprint, including the low single-
  // storey connectors. Extra river structures sit outside the cadastral lot.
  annex(b,-16.073,17.146,9.333,26.633,6.259,4.977);
  annex(b,1.781,13.732,15.433,19.29,6.647,5.871);
  annex(b,-16.038,-17.981,9.494,24.971,5.994,4.931,true);
  b.at(.032,0,-1.089,PI/2,()=>annex(b,0,0,14.787,41.149,6.811,5.835));
  b.box(-8.371,-.668,1.541,7.237,4.207,11.947,cream);
  b.roof(-8.361,3.474,1.517,8.071,2.811,12.303,b.winter?snow:coal);
  b.at(2.139,0,24.568,0,()=>tower(b));
  b.box(-7.279,-.692,13.537,9.182,.789,12.632,paving);
  b.box(-7.259,3.125,13.691,9.719,.21,12.213,coffee);
  for(const x of [-10.70,-7.727,-5.993])b.box(x,-.139,19.472,.158,3.359,.151,walnut);
  b.box(12.323,.111,-9.084,15.709,.402,4.061,paving);
  b.box(9.69,5.971,-4.819,1.456,5.606,1.699,stone);
  for(const z of [-17.199,11.011])b.box(-15.666,7.663,z,1.131,3.439,1.285,stone);
  b.at(-1.419,0,-30.773,PI,()=>{
    const w=43,n=23;
    for(let i=0;i<n;i++){
      const x=w*((i+.5)/n-.5);
      if(Math.abs(x)<4.809)continue;
      b.box(x,-.802,0,w/n-.031,2.936,.124,wall);
      b.box(x-w/n*.5,-.793,0,.134,3.261,.247,post);
      b.box(x,2.128,0,w/n,.113,.257,b.winter?snow:coffee);
    }
    b.box(9.042,.297,.242,8.423,1.369,.167,coffee);
    b.sign(9.042,.356,.332,7.75,1.264,'АНАСТАСИЯ','#ebd9b8');
  });
}

function nicola(b){
  const w=37.739,d=14.912,H=6.911;
  b.box(0,-3.334,0,w,H+3.334,d,white);
  b.box(0,-2.671,0,w+.049,3.816,d+.02,0xc17c4d);
  b.at(0,0,0,PI/2,()=>gable(b,0,0,d,w,H,7.764,cream,walnut,slate));
  for(const s of sides)b.at(0,0,d*.5*s,s===1?0:PI,()=>{
    for(let j=-4;j<=4;j++){
      const x=j*3.989;
      if(j===-3||j===3)continue;
      for(let k=0;k<2;k++){
        const y=k?4.079:.449;
        timberWindow(b,x,y,.035,k?2.797:1.923,k?1.763:2.564,k?3:2);
      }
      b.panel(x+1.884,.123,.06,.489,6.784,.122,stone);
    }
    mansards(b,0,-1.724,17.432,3.665,H+.21,3,cream,coffee,slate);
    b.box(0,H-.049,.341,w-.58,.19,.612,coffee);
    rails(b,0,H+.071,.574,18.48,.762,post,26);
    for(const t of sides)b.pipe(t*17.883,H,.179,coffee);
    if(s===1)porch(b,0,0,4.527);
  });
  for(const x of [-12.839,12.839])b.at(x,0,0,0,()=>{
    const wide=x<0,W=wide?10.911:8.487,D=wide?18.384:16.819;
    b.box(0,-2.832,0,W,H+2.841,D,cream);
    gable(b,0,0,W,D,H,wide?8.923:6.697,white,walnut,slate);
    for(const s of sides)b.at(0,0,s*D*.5,s>0?0:PI,()=>{
      if(wide){
        for(let k=0;k<3;k++)for(let j of sides)timberWindow(b,j*W*.211,.514+3.176*k,.012,2.227,1.737);
        timberWindow(b,0,10.044,0,3.031,2.873,3);
        b.sign(0,9.056,.075,6.572,.819,'НИКОЛА','#7b3b40');
      }else{
        b.panel(0,-.272,.013,W,2.487,.073,0xc77941);
        for(let j=0;j<2;j++)timberWindow(b,0,2.741+j*3.442,.031,W*.479,3.287,3);
        timberWindow(b,0,9.591,.014,W*.276,1.338,2);
      }
      b.box(0,3.068,.581,W*.991,.191,1.247,walnut);
      rails(b,0,3.254,1.118,W*.972,.861,walnut,13);
    });
  });
  for(let k=0;k<7;k++)b.box(10.071-k*3.052,10.826,-1.009,.489,4.658,.561,silver);
  b.box(0,-.638,12.73,w+3.293,.699,7.578,b.winter?snow:stone);
  for(const s of sides){
    b.at(s*(w/2+1.92),0,.323,s*PI/2,()=>rails(b,0,.042,0,26.299,1.487,black,63));
    b.at(s*11.713,0,16.445,0,()=>rails(b,0,0,0,16.234,1.446,black,38));
    for(let j=-3;j<=3;j++){
      const x=20.991*s;
      b.box(x,-.452,j*4.32,.19,2.286,.19,black);
      b.oval(x,1.91,j*4.32,.163,.182,.172,white,7);
    }
  }
}

// The circular pool and the small timber vessel alongside the landing
// are particularly visible at the water's edge from the upper bend.
function pool(b,x,z){
  const r=7.833,n=24;
  b.at(x,-.391,z,0,()=>{
    b.turn(0,-5.216,0,stone,[[0,r+.271],[5.277,r+.271]],n);
    b.turn(0,.039,0,b.winter?snow:0xb5c3c0,[[0,r+.282],[.483,r+.282],[.483,r-.72]],n);
    b.turn(0,.011,0,b.winter?snow:glass(0x398898),[[0,r-.632],[.424,r-.632],[.424,0]],n);
    const w=2*r*Math.sin(PI/n);
    for(let i=0;i<n;i++)if(i<14||i>16)b.at(0,0,0,i*PI/12,()=>{
      const d=r*Math.cos(PI/n);
      b.box(0,.434,d,w-.035,1.972,.052,glass(0x8eafb4));
      b.box(-w/2,.424,d,.092,2.104,.097,white);
      b.box(0,2.311,d,w,.111,.106,white);
      b.box(0,1.396,d,w,.066,.094,white);
    });
  });
}
function clipper(b){
  const line=(u,v,r=.022,m=black)=>b.rod(u,v,r,m,4);
  const a=[[-8.574,1.437,2.784],[-7.682,2.174,2.341],[-4.162,2.481,2.081],[3.834,2.475,2.033],[6.36,1.761,2.371],[8.773,.079,3.124]];
  for(let i=1;i<a.length;i++){
    const [z,w,h]=a[i-1],[u,q,H]=a[i];
    for(const s of sides){
      const A=[s*w*.538,-.687,z],B=[s*w,h,z],C=[s*q,H,u],D=[s*q*.538,-.617,u];
      if(s>0)b.face(A,B,C,D,walnut);else b.face(D,C,B,A,walnut);
      const rib=(x,y)=>line([s*w*x,h-y,z],[s*q*x,H-y,u],.064,oak);
      rib(1.02,0);rib(.921,.718);rib(.805,1.341);
    }
    b.face([-w,h,z],[-q,H,u],[q,H,u],[w,h,z],cedar);
  }
  b.box(0,1.265,-6.027,3.679,2.557,4.728,wall);
  b.box(0,3.762,-6.012,4.041,.268,4.938,b.winter?snow:coffee);
  b.at(0,0,-8.399,PI,()=>{
    for(let j=-1;j<=1;j++)timberWindow(b,j*1.012,2.626,.178,.931,.814);
  });
  line([0,2.545,7.212],[0,4.927,12.284],.126,walnut);
  for(const z of [-5.496,-.532,4.412]){
    const h=z<0&&z>-4?16.83:13.518;
    line([0,1.73,z],[0,h,z],.128,walnut);
    line([0,h,z],[0,3.943,10.629]);
    for(const side of sides){
      for(const d of [-1.469,.847])line([side*1.949,2.154,z+d],[0,h-.633,z]);
      line([0,h-.117,z],[side*1.761,2.081,z]);
    }
    for(let j=0;j<3;j++){
      const y=h-2.712-j*2.554,w=1.849+j*.854;
      line([-w,y,z],[w,y,z],.077,walnut);
      line([-w*.848,y-.113,z-.04],[w*.848,y-.113,z-.04],.171,cream);
      for(const s of sides)line([s*w,y,z],[0,h-.588-j*2.211,z]);
    }
  }
}

function terrace(b){
  const deck=b.winter?snow:0x9d7c61;
  b.box(-1.532,-.764,15.032,51.991,.753,31.687,b.winter?snow:paving);
  b.box(-7.168,-1.883,34.174,48.373,1.84,6.791,b.winter?snow:0x6a8541);
  b.box(-9.46,-5.038,39.96,45.062,5.067,5.911,deck);
  b.box(-10.419,-.013,37.361,42.645,.177,.429,stone);
  for(const x of [-27.239,4.642]){
    b.box(x,-.163,34.241,2.725,.207,8.588,deck);
    for(const s of sides)b.rod([x+1.325*s,.614,31.291],[x+1.325*s,.621,37.795],.041,silver,5);
  }
  for(const x of [-30.353,-21.397,-12.734,-4.126])b.box(x,-.116,32.271,7.163,.403,.601,0x537742);
  b.at(-31.894,.026,39.641,PI/2,()=>rails(b,0,0,0,5.899,.968));
  b.box(18.071,-5.483,39.312,21.347,5.213,19.132,deck);
  pool(b,18.417,39.524);
  b.box(-.259,-5.829,53.739,4.574,3.316,19.488,deck);
  b.box(5.302,-5.224,61.76,33.876,2.208,11.154,deck);
  b.box(19.76,-4.649,54.988,5.074,1.834,16.689,deck);
  b.steps(.102,-2.523,42.826,3.842,2.562,14,deck,.332);
  b.steps(.063,-3.013,54.224,3.872,.517,3,deck,.363);
  for(const s of sides){
    b.at(s*2.029,-2.562,50.711,s*PI/2,()=>rails(b,0,0,0,7.413,.902,silver,6));
    b.rod([s*1.973,.926,42.817],[s*1.973,-1.626,47.569],.052,silver,5);
  }
  for(let i=0;i<4;i++)b.steps(14.947+3.307*i,-2.787,48.857,3.307,2.53,13,deck,.318);
  for(let i=0;i<8;i++){
    const x=-9.621+i*4.371;
    b.box(x,-4.93,66.972,.223,2.693,.233,black);
  }
  b.box(14.638,-2.976,61.651,8.783,2.952,5.793,walnut);
  b.box(14.63,-.033,61.641,9.221,.196,6.16,b.winter?snow:0x937244);
  for(let i=0;i<5;i++)timberWindow(b,11.146+i*1.727,-2.033,64.558,1.536,1.832);
  b.at(31.682,-3.563,45.017,PI*.792,()=>clipper(b));
  if(!b.winter){
    b.at(-14.727,-3.742,60.289,.155,()=>runabout(b,12.326,3,true));
    b.at(3.14,-3.737,71.313,PI/2-.138,()=>runabout(b,12.829,4,true));
    b.at(26.541,-3.745,67.419,PI/4,()=>runabout(b,12.305,0,true));
    b.at(-4.413,-3.745,52.724,-.076,()=>runabout(b,7.422,0,true));
  }
}

export function lodging(b){
  const [x,z,yaw]=nikola[267940903];
  b.site([x,z],yaw-PI/2,()=>{anastasia(b);terrace(b)},3.751,true);
  b.site([18901.77,28668.84],-.476,()=>nicola(b),3.752,true);
  for(const [x,z] of [[18849,28691],[18866,28670],[18928,28697],[18913,28775],
    [18867,28751],[18928,28714],[18938,28724],[18955,28752],[18884,28654],[18878,28665]]){
    b.plant([x,z],7.381+b.random()*4.883,2,3.672);
  }
}

