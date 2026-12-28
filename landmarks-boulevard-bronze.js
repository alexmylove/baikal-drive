// Two fixed public monuments on Lenina. The figures and the little aircraft
// are reliefs within the bronze batches, never characters or moving objects.
import {PI,TAU,sides,snow,metal,sheet,glass,bronze} from './landmarks-masonry.js';
import {solidAt,padAt,postAt} from './landmarks-square.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const dark=bronze(0x302f2a),cast=bronze(0x46443d),raised=bronze(0x615e52);
const black=sheet(0x272729),basalt=0x474442,flint=sheet(0x343338),grout=0x6a6662;
const sun=0xffeed9;

function overcoat(b){
  const n=20;
  // Open front with a low, wind-swept tail. The three centre panels of the
  // suit and the two lapels are visible through the opening.
  const row=[
    [1.124,.962,1.161,-.313,.469],
    [1.296,.958,1.146,-.301,.472],
    [2.216,.817,.801,-.166,.429],
    [3.012,.749,.689,-.141,.435],
    [3.686,.702,.617,-.072,.458],
    [4.247,.714,.51,-.027,.511],
    [4.427,.699,.433,-.051,.499],
    [4.607,.384,.323,-.023,.502],
    [4.668,.267,.233,.021,.531]
  ];
  const sample=(j,k)=>{
    const [y,rx,rz,z0,u]=row[k],a=u+(TAU-2*u)*j/n;
    const t=(1-k/row.length)**2,m=1+.082*Math.cos(a*7.1)*t;
    const hem=t*(.34*Math.sin(a)-.24*Math.cos(a*1.6)+.097*Math.sin(a*6.5));
    return [Math.sin(a)*rx*m-.059,y+.025*Math.cos(a*4)+hem,z0+Math.cos(a)*rz*m];
  };
  for(let k=0;k<row.length-1;k++)for(let j=0;j<n;j++){
    const p=sample(j,k),q=sample(j+1,k),r=sample(j+1,k+1),s=sample(j,k+1);
    b.face(p,q,r,s,cast,.94+.061*Math.cos(j*2.013));
    b.face(q,p,s,r,dark,.941);
  }
  for(const j of [0,n]){
    const path=row.map((_,k)=>sample(j,k));
    for(let k=0;k<path.length-1;k++)b.rod(path[k],path[k+1],.033,raised,5);
  }
  for(const s of sides){
    b.fold(1,[[s*.212,3.319,.476],[s*.322,3.751,.454],[s*.509,4.089,.306],
      [s*.371,4.368,.449],[s*.172,4.658,.241]],.086,raised);
    b.fold(1,[[s*.489,2.214,.381],[s*.612,2.676,.304],[s*.548,3.081,.286],
      [s*.529,3.491,.311]],.043,raised);
    b.rod([s*.501,3.051,.327],[s*.727,3.131,.076],.036,dark,5);
  }
}

function casting(b){
  const loft=(axis,path,m=cast,n=11)=>b.loft(axis,path,m,n,2);
  for(const s of sides){
    const x=s*.298,z=s*.149;
    b.oval(x,.124,z+.116,.228,.144,.417,dark,10);
    loft(1,[[x,.063,z,.201,.268],[x,.204,z,.214,.221],[x,.421,z,.194,.201],
      [x-.019,.674,z+.043,.223,.227],[x-.032,1.216,z+.106,.248,.283],
      [x-.013,1.513,z+.097,.245,.277],[x,1.748,z+.032,.283,.294],
      [x*.906,2.313,0,.341,.341],[x*.798,2.898,-.017,.358,.389],
      [x*.798,3.058,-.017,.292,.286]]);
    b.fold(1,[[x,.11,z+.165],[x,.417,z+.201],[x-.024,1.242,z+.381],
      [x,1.62,z+.336],[x*.887,2.371,.341]],.039,raised);
    b.fold(1,[[x-.123,.403,z+.133],[x,.544,z+.198],[x+.154,.683,z+.217]],.034,dark);
  }
  loft(1,[[0,2.602,0,.646,.414],[0,2.773,.007,.639,.448],
    [0,3.288,.018,.533,.469],[0,3.721,.012,.563,.453],
    [0,4.161,.021,.632,.418],[0,4.349,.01,.714,.361],
    [0,4.522,.005,.578,.323],[0,4.662,.046,.263,.261]],cast,14);
  overcoat(b);
  b.fold(1,[[.064,2.672,.401],[0,2.904,.471],[0,3.487,.479],[0,4.159,.477],[0,4.452,.374]],.034,dark);
  for(let j=0;j<4;j++)b.oval(.063,3.023+j*.301,.489,.037,.036,.023,raised,6);
  b.rod([-.077,4.467,.309],[.008,4.095,.481],.062,dark,6);

  // The left sleeve doubles back to the lapel. The extended palm is open.
  loft(0,[[.399,4.317,0,.14,.181],[.557,4.336,-.01,.248,.284],
    [.778,4.264,.039,.266,.271],[.986,4.117,.231,.244,.261],
    [1.114,4.039,.411,.231,.224],[1.193,4.049,.469,.089,.129]]);
  loft(0,[[.415,4.377,.59,.133,.137],[.595,4.304,.622,.203,.193],
    [.671,4.252,.617,.232,.211],[.974,4.074,.527,.262,.227],
    [1.082,4.032,.426,.214,.218],[1.19,4.016,.375,.104,.104]]);
  b.oval(.379,4.443,.561,.157,.194,.195,raised,10);
  for(let j=0;j<4;j++)b.oval(.326,4.338+.067*j,.704,.123,.039,.061,cast,7);
  loft(0,[[-1.794,5.038,1.031,.163,.157],[-1.719,4.976,.934,.214,.21],
    [-1.679,4.928,.874,.194,.213],[-1.429,4.667,.603,.243,.238],
    [-1.183,4.432,.421,.225,.257],[-1.08,4.371,.343,.256,.269],
    [-.948,4.34,.213,.233,.244],[-.743,4.328,.044,.257,.268],
    [-.577,4.362,-.034,.266,.199],[-.425,4.358,-.043,.171,.124]]);
  loft(0,[[-2.103,5.216,1.348,.098,.064],[-1.992,5.171,1.267,.128,.113],
    [-1.849,5.062,1.119,.09,.107],[-1.737,4.996,.947,.098,.118]],raised,9);
  for(let j=0;j<4;j++){
    const q=.061*j,len=[.215,.264,.254,.188][j];
    b.rod([-2.016,5.238-q,1.254],[-2.016-len,5.347-q,1.33+len*.642],.031,raised,7);
  }
  b.rod([-1.929,5.189,1.228],[-1.957,5.398,1.256],.055,raised,7);
  b.turn(0,4.479,.052,cast,[[0,.211],[.231,.189],[.386,.187]],11,true);
  b.at(-.033,4.517,.112,-.232,()=>{
    loft(1,[[0,.143,.117,.11,.092],[0,.211,.119,.162,.178],
      [0,.297,.077,.216,.259],[0,.428,.02,.244,.288],
      [0,.529,0,.246,.297],[0,.631,-.016,.219,.268],
      [0,.678,-.028,.187,.246],[0,.742,-.031,.1,.132],[0,.756,-.034,.011,.021]],cast,14);
    b.oval(0,.333,.316,.044,.082,.056,raised,8);
    b.oval(0,.189,.264,.134,.112,.087,dark,8);
    for(const s of sides){
      b.oval(.083*s,.315,.291,.113,.034,.049,dark,7);
      b.oval(.247*s,.376,-.01,.033,.074,.052,raised,7);
      b.oval(.109*s,.451,.231,.101,.027,.059,dark,7);
      b.rod([s*.032,.437,.299],[s*.163,.486,.219],.026,raised,6);
    }
  });
}

function flowerBowl(b,x,z){
  postAt(b,'lenina-bowl',.386,.16,x,.59,z);
  const bowl=0x49443d;
  b.turn(x,.59,z,bowl,[[0,.213],[.086,.362],[.116,.351],[.145,.386],[.16,0]],8);
  if(b.winter)return;
  for(let j=0;j<10;j++){
    const a=TAU*j/10,r=b.random()*.222,base=[x+.178*Math.sin(a),.748,z+.178*Math.cos(a)];
    const tip=[x+(.174+r)*Math.sin(a),.901+b.random()*.16,z+(.174+r)*Math.cos(a)];
    b.rod(base,tip,.027,0x4a692d,4);
    b.turn(...tip,j%3?0xbc2a36:sun,[[0,.032],[.074,.068],[.106,0]],5);
  }
}

export function monument(b){
  // OSM 1249894844 and ways 288319283–285. The perimeter and two
  // stair axes are mapped. Rise and tread count are a local assumption.
  const y=b.r.at(2043.8).y-b.base.y+.936;
  b.at(-18204.8-b.base.x,y,-14401.11-b.base.z,-2.636,()=>{
    const w=9.712,half=5.735,col=b.winter?snow:0xb7ad9c;
    b.box(0,-1.27,0,w,1.259,2*half,0x897e70);
    const top=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,k])=>b.transform(i*w/2,0,k*half));
    b.paving.quad(...top,col,[0,0,w/4,half/2]);
    padAt(b,w,2*half,0,0,0);
    solidAt(b,'lenina-base',6.667,.823,6.634,0,-.224,0);
    solidAt(b,'lenina-core',3.336,4.669,3.336,0,.59,0);
    for(const dir of sides){
      const run=dir>0?2.945:4.919,n=dir>0?6:8,t=run/n;
      // Guard the two exposed side faces without spanning a staircase.
      const offset=dir*(w/2-.121);
      solidAt(b,'lenina-wall',.241,1.282,2*half,offset,-1.27,0);
      b.box(offset,-1.27,0,.248,1.282,half*2,b.winter?snow:0x938776);
      // The path only covers part of the stair width. Continue the
      // lower landing down to the verge where the grass is exposed.
      const toe=dir*(half+run),last=b.transform(0,0,toe);
      const near=b.r.past(last[0]+b.base.x,last[2]+b.base.z);
      const lo=near.y+.118-b.base.y-y;
      const apron=[[-1,0],[1,0],[1,1],[-1,1]].map(([i,k])=>b.transform(i*w/2,lo-.163*k,toe+dir*k*2.52));
      if(dir>0)apron.reverse();
      b.paving.quad(...apron,col,[0,0,w/4,.63]);
      (b.fixtures??=[]).push(['walk',apron.flatMap(([x,y,z])=>[x+b.base.x,y+b.base.y,z+b.base.z])]);
      for(let j=0;j<n;j++){
        const d=dir*(half+(j+.5)*t),pt=b.transform(0,0,d);
        const q=b.r.past(pt[0]+b.base.x,pt[2]+b.base.z);
        const foot=q.y+.118-b.base.y-y,h=foot*(j+1)/n;
        b.box(0,h-1.11,d,w,1.11,t+.004,b.winter?snow:j%2?0xa9a398:0xbdb6a9);
        b.box(0,h-.049,d+dir*(t/2-.021),w,.049,.048,b.winter?snow:0xe1d7c8);
        padAt(b,w,t+.004,0,h,d);
        for(const s of sides){
          const x=s*(w/2-.121);
          b.box(x,h-.84,d,.242,1.01,t+.006,b.winter?snow:0x94897b);
          solidAt(b,'lenina-rim',.242,1.01,t+.006,x,h-.84,d)
        }
      }
    }
    b.box(0,-.224,0,6.697,.619,6.43,basalt);
    for(let k=0;k<4;k++)b.at(0,0,0,k*PI*.5,()=>{
      for(let j=0;j<6;j++){
        const x=(j-2.5)*1.084;
        b.panel(x,.003,3.194,1.068,.461,.154,0x494949,.86+.18*b.random());
      }
    });
    b.box(0,.424,0,6.629,.18,6.633,b.winter?snow:flint);
    const slabs=[[1.668,.59,.432],[1.531,1.022,.376],[1.378,1.398,.238],
      [1.271,1.636,3.253],[1.116,4.886,.216],[.941,5.102,.157]];
    for(const [w,h,l] of slabs)b.box(0,h,0,2*w,l,2*w,l>1?grout:black);
    for(let k=0;k<4;k++)b.at(0,0,0,k*PI*.5,()=>{
      for(let j=0;j<3;j++)for(let f=0;f<3;f++){
        b.panel((j-1)*.846,1.643+f*1.082,1.271,.84,1.077,.014,flint,.746+.226*b.random());
      }
      for(let j=0;j<6;j++)b.panel((j-2.5)*.443,1.406,1.382,.438,.215,.008,flint);
    });
    b.sign(0,3.911,1.298,1.251,.327,'Л Е Н И Н','#988877','','Georgia',.831);
    for(const s of sides)flowerBowl(b,s*1.093,2.633);
    b.at(0,5.259,0,0,()=>casting(b));
  });
}

// Memorial to N. I. Kamov and M. L. Mil, installed in 2023.
// The concentric arcs are interrupted like the rotor marks in the memorial.
const core=0xb6a08b,plate=bronze(0x584e45),golden=metal(0x968270);
function modelHelicopter(b,x,y,z,n){
  const m=n===0?plate:n===1?zinc:0x829196;
  b.at(x,y,z,-.276-.313*n,()=>{
    b.oval(0,.085,0,.115,.071,.061,m,8);
    b.oval(-.063,.102,.016,.069,.042,.049,glass(0x514d46),7);
    b.rod([.074,.095,0],[.263,.113,0],.02,m,5);
    b.rod([.259,.107,0],[.294,.169,0],.012,m,5);
    b.rod([0,.148,0],[0,.177,0],.007,dark,5);
    b.rod([-.184,.184,0],[.184,.184,0],.006,dark,4);
    b.rod([0,.183,.184],[0,.183,-.184],.006,dark,4);
  });
}
function display(b){
  b.box(0,-.076,0,1.453,2.677,.76,core);
  b.box(0,.17,.002,1.471,.021,.767,0x776a5d);
  b.box(0,1.531,.002,1.471,.017,.766,0x9a8271);
  b.box(.095,.279,-.136,2.632,2.311,.123,plate);
  b.box(0,2.572,.083,3.396,.061,.282,plate);
  b.box(.741,1.784,.521,1.057,.039,.398,plate);
  for(let n=0;n<3;n++)modelHelicopter(b,.386+n*.31,1.804,.591,n);
  b.sign(0,2.337,.396,1.112,.116,'АВИАКОНСТРУКТОРАМ','#4f3d31','','Arial',.796);
  b.sign(-.327,2.042,.396,.576,.271,['НИКОЛАЮ','КАМОВУ'],'#44372c');
  b.sign(.327,2.042,.396,.571,.271,['МИХАИЛУ','МИЛЮ'],'#44372c');
  b.sign(-.037,1.894,.396,1.246,.112,'УЧИВШИМ ЛЕТАТЬ МЕТАЛЛ','#564237');
  b.sign(1.047,2.285,-.058,.473,.093,'ЗЕМЛЯКАМ','#dfc8a9');
  b.sign(1.056,1.263,-.058,.425,.376,['ИРКУТСК','2023'],'#d0bfa1');
  b.box(-1.049,2.534,-.122,.316,2.386,.091,plate);
  b.box(1.201,2.542,-.106,.094,2.164,.11,plate);
  b.box(.718,2.59,.195,.053,2.191,.096,plate);
  b.box(-1.417,1.787,.108,.068,2.509,.097,plate);
  for(const [x,y,w] of [[-.731,3.499,1.824],[1.165,3.011,.648],[-.536,4.604,2.3],[1.039,4.587,.824]])
    b.box(x,y,.067,w,.061,.167,plate);
  const c=[.095,3.797,.171];
  for(const [r,t,a0,a1] of [[.195,.044,.036,5.92],[.32,.041,-1.472,.816],[.353,.04,1.199,4.591],
    [.471,.141,.812,2.926],[.541,.047,-1.576,.697],[.698,.049,-.621,2.888],[.819,.041,1.43,3.059],
    [.984,.151,-1.329,.345],[1.102,.074,.521,1.607],[1.094,.157,3.266,4.556]]){
    const steps=Math.max(5,Math.round((a1-a0)*r*7.5));
    const at=i=>{const a=a0+(a1-a0)*i/steps;return [c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]};
    for(let i=0;i<steps;i++)b.strip(...at(i),...at(i+1),.072,t,.086,plate);
  }
  b.oval(...c,.092,.183,.093,raised,10);
  b.rod([c[0],3.986,.179],[c[0],4.199,.181],.019,plate,5);
  for(let i=0;i<5;i++){
    const a=TAU*i/5+.187;
    b.rod(c,[c[0]+.442*Math.cos(a),c[1]+.442*Math.sin(a),.209],.023,cast,5);
  }
}
function lamp(b){
  b.box(0,0,0,.11,3.86,.112,iron);
  b.box(0,3.81,.441,.112,.071,.926,iron);
  b.box(0,3.799,.644,.122,.035,.562,0xf5ebca);
}
export function aviators(b){
  const y=b.r.at(2232).y-b.base.y+.155;
  b.at(-18119.73-b.base.x,y,-14233.63-b.base.z,1.997,()=>{
    b.pad(0,0,.537,8.122,9.054,0xc0ad99);
    b.at(0,.006,0,.424,()=>display(b));
    for(const s of sides){
      b.at(s*3.438,.019,-1.43,-s*PI/2,()=>lamp(b));
      b.turn(s*.642,.015,1.838,plate,[[0,.121],[.134,.063],[.598,.127],[.611,0]],8);
      if(!b.winter){
        for(let i=0;i<8;i++){
          const a=TAU*i/8,y=.683+.062*b.random();
          const x=s*.642+.117*Math.cos(a),z=1.838+.117*Math.sin(a);
          b.rod([s*.642,.588,1.838],[x,y,z],.017,0x51723e,4);
          b.turn(x,y,z,0xb32331,[[0,.029],[.067,.063],[.092,0]],5);
        }
      }
    }
  });
}
