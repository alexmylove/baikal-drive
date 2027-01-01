// Former Irkutsk men's theological school. The two large floors stand over
// a partly exposed basement. Six bays face the river, ten face the crossing.
import {PI,TAU,sides,glass,sheet,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const ochre=0xe9b957,butter=0xedc36e,plinth=0xa88265;
const white=0xeee0bf,umbral=0xaa8051,oxblood=sheet(0x854d40),dark=0x594637;
const glassGrey=glass(0x444c4c),painted=sheet(0xbeb9a3);

function schoolWindow(b,x,basement,detail){
  // Segmental basement lights behind cast grilles. A sloping metal cover
  // shields the window wells in the long elevation on Dekabrskikh Sobytiy.
  if(basement){
    b.panel(x,.024,.052,1.31,1.04,.061,white);
    b.arch(x,1.06,.115,0,.664,.053,white,8,.35);
    b.panel(x,.034,.122,.962,.974,0,0x3e3936);
    b.arch(x,.996,.128,0,.48,0,0x3e3936,7,.35);
    for(let j=-2;j<=2;j++)b.panel(x+j*.167,.02,.14,.037,1.03,0,iron);
    b.panel(x,.55,.141,.963,.036,0,iron);
    if(basement==='hood'){
      b.face([x-.879,.354,1.13],[x+.879,.354,1.13],[x+.756,1.031,.15],[x-.756,1.031,.15],b.winter?snow:iron);
      b.panel(x,.292,1.084,1.784,.076,.054,iron);
      for(const s of sides)b.rod([x+s*.846,.035,1.034],[x+s*.846,.38,1.034],.025,iron,4);
    }
  }
  if(basement==='hood'){
    // The top half of each hood is curved, as seen from the cross street.
    for(let i=0;i<8;i++){
      const section=(j,front)=>{
        const t=PI*j/8,x0=(front?.882:.759)*Math.cos(t);
        return [x+x0,(front?.369:1.04)+.21*Math.sin(t),front?1.132:.145];
      };
      b.face(section(i+1,true),section(i,true),section(i,false),section(i+1,false),b.winter?snow:sheet(0x47474a));
    }
  }
  // Square-headed lower sash with a white voussoir and rubbed red sill.
  b.pane(x,3.187,.129,1.42,2.489,{frame:0xe9e4d7,lintel:.78,detail:true,sill:false,color:glassGrey});
  for(const a of [.269,.526])b.panel(x,3.187+2.49*a,.177,1.273,.043,0,painted);
  b.panel(x,3.063,.044,1.68,.112,.29,oxblood);
  b.panel(x,5.691,.084,.962,.535,.127,umbral);
  for(const a of [-1,0,1]){
    const u=x+a*.313;
    b.face([u-.09,5.71,.224],[u+.09,5.71,.224],[u+.18+a*.103,6.206,.224],[u-.18+a*.103,6.206,.224],white);
  }
  // Upper sash, muntins and the three receding offsets of its archivolt.
  b.panel(x,7.77,.066,1.516,2.077,0,deep);
  b.arch(x,9.845,.077,0,.758,0,deep,11);
  b.panel(x,7.79,.084,1.407,2.064,0,glassGrey,.8+b.random()*.32);
  if(b.random()<.54)b.panel(x-.322,7.834,.114,.563,1.847,0,glass(0x89908d),.64+b.random()*.19);
  b.arch(x,9.836,.094,0,.706,0,glassGrey,11);
  b.panel(x,7.706,.09,1.827,.093,.209,oxblood);
  b.panel(x,7.781,.137,.064,2.717,0,painted);
  for(let j=1;j<=4;j++)b.panel(x,7.78+.514*j,.138,1.403,.043,0,painted);
  for(const s of sides){
    b.panel(x+s*.708,7.779,.145,.07,2.056,0,painted);
    b.strip(x,9.841,x+s*.49,10.313,.15,.036,0,painted);
    b.panel(x+s*.846,7.706,.018,.194,2.148,.075,white);
    b.panel(x+s*.941,7.691,.05,.058,2.151,.06,umbral);
    b.panel(x+s*.883,9.79,.041,.333,.095,.266,white);
    b.panel(x+s*.793,7.234,.065,.132,.467,.068,white);
  }
  b.panel(x,7.268,.038,1.21,.379,0,umbral);
  b.panel(x,7.298,.052,1.161,.32,.053,white);
  b.arch(x,9.832,.171,.638,.702,0,painted,11);
  b.arch(x,9.83,.148,.765,.948,.112,white,12);
  b.arch(x,9.83,.212,.929,1.016,.134,white,12);
  if(detail){
    b.arch(x,9.83,.23,.801,.836,.091,umbral,12);
    b.arch(x,9.83,.168,1.018,1.071,.102,umbral,12);
  }
  b.panel(x,10.584,.176,.31,.627,.14,white);
  b.panel(x,11.114,.138,.465,.092,.216,white);
}

function pediment(b,x,y,z,w,h,m,roof){
  for(const s of sides){
    b.strip(x+s*w/2,y,x,y+h,z,.23,.212,m);
    b.strip(x+s*(w/2+.065),y+.113,x,y+h+.129,z,.067,.256,roof);
    b.strip(x+s*(w/2-.56),y+.007,x,y+h-.264,z,.118,.089,m);
  }
  b.face([x-w/2,y,z+.04],[x+w/2,y,z+.04],[x,y+h,z+.04],null,m,.659);
  b.panel(x,y-.039,z,w+.077,.156,.232,m);
}

function schoolDoor(b,x){
  b.panel(x,.14,.14,1.473,2.595,.092,dark);
  b.panel(x,.257,.244,1.239,2.235,.009,0x604834);
  b.panel(x,.28,.261,.071,2.194,.047,oxblood);
  for(const s of sides){
    b.panel(x+s*.331,.51,.288,.421,1.453,0,0x453526);
    b.panel(x+s*.86,.112,.11,.203,2.677,.303,white);
    b.panel(x+s*.862,2.681,.073,.437,.252,.458,white);
    b.rod([x+s*1.065,.024,2.313],[x+s*1.065,2.79,2.313],.063,iron,8);
    b.rod([x+s*1.065,2.11,2.313],[x+s*1.065,2.758,1.74],.037,iron,5);
    b.box(x+s*1.065,2.696,1.409,.119,.162,2.415,iron);
    b.box(x+s*1.065,.054,2.313,.187,.417,.193,iron);
    b.rod([x+s*1.4,2.872,2.746],[x,3.463,2.746],.066,iron,5);
    b.arch(x+s*.481,3.003,2.629,.158,.2,.04,iron,9);
    b.rod([x+s*.441,2.868,2.67],[x+s*.338,3.251,2.67],.023,iron,5);
  }
  b.panel(x-1.487,1.41,.148,.72,.554,.044,white);
  b.panel(x-1.487,1.448,.195,.634,.466,0,0x514636);
  b.box(x,2.794,1.401,2.788,.124,2.654,iron);
  b.roof(x,2.911,1.423,2.91,.54,2.62,b.winter?snow:oxblood,0);
  // A true gable at the street end, supported on two posts.
  for(const s of sides){
    const c=[x,3.456,2.728],d=[x,3.456,.117],a=[x+s*1.443,2.87,.117],e=[x+s*1.443,2.87,2.728];
    b.face(...(s>0?[c,e,a,d]:[e,c,d,a]),b.winter?snow:oxblood);
  }
  b.steps(x,.01,.198,2.15,.231,2);
  b.box(x,.076,1.468,2.386,.079,2.385,putty);
}

export function seminary(b,id){
  const height=12.181;
  b.shell(id,height,butter,{skirt:2.078,stone:plinth},(i,w,h)=>{
    const front=i===2,side=i===3,detail=front||side;
    const end=w/2,long=side||i===1;
    const positions=(long?[.07,.209,.293,.375,.463,.547,.635,.726,.814,.915]:
      [.119,.27,.437,.573,.715,.88]).map(t=>(t-.5)*w);
    if(i===2){
      b.at(0,h,-19.444,PI/2,()=>b.roof(0,0,0,39.14,2.129,23.318,b.winter?snow:sheet(0x905149),23.09));
      b.pad(0,.044,3.011,w+9,6.49,0xcac0b4);
      b.rail(-5.3,.048,4.59,14.4);
      b.rail(4.23,.048,4.59,3.12);
      b.rail(12.86,.048,4.59,4.914);
    }
    if(side){
      b.pad(0,.023,2.231,w+2.525,5.231,0xc2bbb0);
      b.rail(11.42,.029,4.526,16.04);
      b.address(end-1.127,3.857,.158,'НИЖНЯЯ НАБЕРЕЖНАЯ','8');
    }
    b.panel(0,-.179,.012,w,.89,.061,0xefe1c9);
    if(detail)b.grid(w,.018,.654,.078,.494,.32,0xc5b296,.026);
    b.panel(0,.677,.022,w,.112,.136,white);
    b.panel(0,2.158,.006,w,.818,.046,ochre);
    for(const x of positions)b.panel(x,2.49,.065,1.476,.312,.058,white);
    // Staggered rustication, interrupted by real window openings.
    b.panel(0,3.093,.007,w,3.121,.009,0xa47c47);
    const gaps=[-end,...positions.flatMap(x=>[x-.722,x+.722]),end];
    for(let j=0;j<6;j++){
      let y=3.102+j*.519;
      const fill=(a,c)=>{
        const pitch=1.354;
        for(let l=a;l<c-.026;){
          let r=Math.min(c,l+((l===a&&j%2)?.679:pitch));
          if(c-r<.286)r=c;
          b.panel((l+r)/2,y,.022,r-l-.026,.49,detail?.089:.032,ochre,.95+.05*b.random());
          l=r;
        }
      };
      if(j===5)fill(-end,end);
      else for(let k=0;k<gaps.length;k+=2)fill(gaps[k],gaps[k+1]);
    }
    for(const [y,t,d,m] of [[1.958,.113,.197,white],[2.076,.071,.223,oxblood],
      [2.148,.109,.11,white],[2.986,.114,.137,white],[3.086,.078,.229,oxblood],
      [6.216,.061,.142,umbral],[6.278,.147,.219,white],[6.43,.272,.19,white],
      [6.725,.093,.346,oxblood],[7.121,.072,.062,white],[9.727,.123,.076,white],
      [11.154,.093,.118,white],[11.637,.179,.213,white],[11.847,.169,.324,white],
      [12.024,.112,.439,white],[12.143,.085,.504,oxblood]]){
      b.panel(0,y,-.021,w+d*.82,t,d,m);
    }
    for(let j=0;j<positions.length;j++){
      const x=positions[j];
      if(!detail){
        b.pane(x,3.196,.134,1.445,2.472,{detail:false});
        b.pane(x,7.706,.089,1.45,2.095,{detail:false});
        b.arch(x,9.803,.11,0,.728,0,glassGrey,8);
        b.arch(x,9.803,.145,.727,.906,.104,white,8);
        continue;
      }
      schoolWindow(b,x,side?'hood':front&&j===5?false:true,true);
      // A recessed lower sash and a narrow shadow under the sill.
      b.panel(x,3.031,.109,1.59,.046,.138,0x714833);
      if(front&&j!==5){
        b.panel(x,.339,.151,1.013,.064,.043,iron);
        b.panel(x,.056,.152,.073,.917,.051,iron)
      }
      if(front&&j===5)schoolDoor(b,x);
      for(const s of sides){
        b.panel(x+s*.941,5.849,.112,.167,.355,.069,white);
        b.panel(x+s*.981,6.184,.114,.372,.111,.095,white);
      }
    }
    const thick=long?[.011,.138,.409,.59,.854,.989]:[.017,.347,.789,.983];
    for(const t of thick){
      const x=w*(t-.5);
      b.panel(x,7.095,.019,.556,4.5,.159,white);
      if(detail)b.panel(x,7.236,.187,.397,4.177,.046,0xf5ebcf);
      for(const [y,h] of [[7.117,.18],[9.696,.16],[11.108,.21],[11.447,.214]])
        b.panel(x,y,.031,.737,h,.246,white);
      b.panel(x,6.291,.094,.653,.395,.19,white);
    }
    if(detail){
      for(const t of (long?[.139,.409,.59]:[.348,.788]))b.pipe(w*(t-.5),12.194,.312,zinc,.138,.15);
      if(front)for(const [x,caption] of [[-9.94,['А. П.','ОКЛАДНИКОВ']],[10.06,['БАЗАРЫН','ШИРЭНДЭВ']]]){
        b.panel(x,1.036,.025,.66,.824,.072,0x554539);
        b.panel(x,1.059,.099,.612,.769,.038,0x373432);
        b.arch(x,1.566,.151,0,.159,0,0x866d51,11,1.17);
        b.panel(x,1.495,.151,.337,.095,0,0x866d51);
        b.sign(x,1.117,.154,.556,.323,caption,'#cfb793','','Georgia');
      }
      const n=Math.round(w/3.38);
      for(let j=0;j<=n;j++){
        const x=(w-.76)*(j/n-.5);
        b.box(x,12.171,-.162,.811,.94,.624,white);
        b.box(x,13.091,-.162,.89,.10,.694,oxblood);
      }
      b.panel(0,12.974,-.132,w,.093,.117,oxblood);
      for(let j=0;j<n*12;j++){
        const x=(j/(n*12)-.5)*w;
        b.panel(x,12.187,-.094,.064,.81,0,iron);
        if(j%2===0)b.panel(x,12.432,-.085,.098,.279,0,0x827464)
      }
      for(const t of (long?[.073,.928]:[.884])){
        const x=w*(t-.5),pw=long?5.508:4.85;
        b.panel(x,12.194,-.146,pw,.824,.288,white);
        b.panel(x,13.012,-.197,pw+.039,.114,.421,oxblood);
        pediment(b,x,11.922,.252,pw+.438,1.095,white,oxblood);
      }
    }
  });
}
