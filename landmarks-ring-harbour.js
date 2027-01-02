import {block,shoreLamp,quayPanel} from './lake-fixtures.js';
import {solidAt,postAt,padAt} from './landmarks-square.js';
// Beyond the end of the drive the bazaar, boat rows and the five-storey
// Vera form the visible foreground of the observation wheel. They stream
// with sector 286. The wheel is a separate, animated landmark.
import {sheet,glass,snow,sides,PI} from './landmarks-masonry.js';
import {black,salt,silver,heading,span} from './landmarks-ring-tools.js';
import {harbour,lines} from './landmarks-ring-banks.js';
import {shoreGround} from './coast-level.js';
import {halfWidth,portLevel} from './port-road.js';
import {earthSampler} from './road-ground.js';
import {barrier,jetty,moor,finger} from './landmarks-ring-boats.js';

export const harbourIds=Object.keys(harbour).map(Number);
// The mapped outlines of these market sheds predate the final art/setbacks.
export const modelledMarketIds=new Set(harbourIds.filter(id=>id!==287000365));
// The same rotated primitive supplies the visible millwork and car contact.
// Ground floors stay solid, but the air in front of a recessed facade stays free.
function marketBox(b,id,x,y,z,w,h,d,m){
  b.box(x,y,z,w,h,d,m);
  const c=b.shared?.solid?.contact;
  if(!id||!c)return;
  const [u,v,t]=b.transform(x,y,z);
  c.box(b.base.x+u,b.base.y+v,b.base.z+t,-Math.atan2(b.sin,b.cos),w,d,h,id);
}
const chalk=0xe9e5d8,white=0xf0f0eb,stone=0xb6aaa0,ochre=0xc9976d;
const brown=0x5d392b,pine=0x8c5c37,frame=sheet(0x41332d),iron=sheet(0x50464a);
const lake=glass(0x42545b),blue=sheet(0x39657c),cherry=sheet(0x843d3a);
const sign=(b,y,z,w,h,text,tone=0x704126)=>{b.panel(0,y,z,w,h,.107,tone);
  b.sign(0,y+.031,z+.126,w-.19,h-.068,text,'#fff7e2','','Arial',.74)};

function shed(b,x,z,w,d,height,wall,cap,id){
  marketBox(b,id,x,-2.716,z,w,height+2.716,d,wall);
  b.box(x,-1.976,z,w+.043,2.329,d+.041,0x806454);
  b.roof(x,height,z,w+.447,Math.min(w,d)*.209,d+.379,b.winter?snow:cap,w*.831);
  b.box(x,height-.173,z,w+.451,.186,d+.397,frame);
}
// Gorkogo 111/1, Irkedition, 22 April 2025. Counter service, with the
// fascia at the outer edge of the existing awning. Keep both window
// calls so later shops receive the same seeded glazing as before.
function coffeeCounter(b,w,z,text){
  const coffee=sheet(0x53372e),oak=sheet(0xae662e),cream=sheet(0xf3ede3);
  b.panel(0,.178,z,w-.23,2.438,.032,coffee);
  for(let i=0;i<8;i++)
    b.panel(0,.207+i*.108,z+.032,w-.31,.081,.042,i%2?oak:sheet(0xc68042));
  for(const s of sides){
    const x=s*w*.247;
    b.pane(x,1.099,z+.041,w*.474-.126,1.391,
      {frame:cream,trim:.068,sill:false,panes:2,detail:false,lintel:.734});
    // Thin braces between the dark transom and the underside of the roof.
    b.rod([x,2.51,z+.026],[x,3.257,z+.961],.024,frame,5);
  }
  b.box(0,1.045,z+.257,w-.274,.086,.524,oak);
  b.panel(0,1.044,z+.517,w-.27,.034,.012,coffee);
  // Merchandise behind the service glass, drawn as flat unbranded shapes.
  const drinks=[0x745139,0x526e73,0x985b44,0x617663];
  for(let j=0;j<7;j++){
    const x=.343+j*.15,h=.213+(j%3)*.037;
    b.panel(x,1.201,z+.083,.111,h,0,drinks[j%4]);
    b.panel(x,1.196+h,z+.083,.047,.055,0,drinks[j%4]);
    b.panel(x,1.267,z+.09,.108,.068,0,0xdac498);
  }
  sign(b,2.541,z+1.143,w-.322,.719,text,coffee);
}
function display(b,w,z,text,tone=cherry,id,counter=false){
  const n=Math.max(2,Math.floor(w/2.42));
  if(counter)coffeeCounter(b,w,z,text);
  else for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5),door=j===Math.floor(n/2);
    b.pane(x,door?.204:.852,z,w/n-.254,door?2.232:1.524,
      {frame:chalk,trim:.076,sill:false,panes:door?2:1,detail:false,lintel:door?.782:0});
    if(!door)b.panel(x,.393,z,w/n-.258,.364,.16,tone);
  }
  marketBox(b,id,0,-.469,z+.465,w,.654,.951,stone);
  if(text&&!counter)sign(b,2.463,z+.101,w-.246,.723,text,tone);
  b.box(0,3.257,z+.559,w+.201,.083,1.455,b.winter?snow:tone);
  for(const s of sides)marketBox(b,id,s*(w/2-.133),.126,z+1.191,.091,3.172,.108,frame);
}
// The corner house is seen from both streets. Keep its original footprint.
function gorkogo121(b,x,z,yaw,w,d){
  const zinc=sheet(0x838581),vinyl=0xe6e1d6,trim=0xf3f1e7;
  b.site([x,z],yaw,()=>{
    marketBox(b,287000354,0,-.52,0,w,1.26,d,0x777474);
    marketBox(b,287000354,0,.74,0,w,6.32,d,vinyl);
    for(let i=0;i<4;i++){
      const W=i%2?d:w,F=(i%2?w:d)/2;
      b.at(0,0,0,i*PI/2,()=>{
        b.panel(0,.69,F,W+.14,.094,.1,zinc);
        if(i<2)for(let k=1;k<34;k++)b.panel(0,.72+k*.184,F+.004,W,.017,0,0xa9a59e);
        for(let j=-2;j<=2;j++){
          const X=j*(W-.38)/5;
          for(let y of [1.47,4.59]){
            b.pane(X,y,F+.021,1.34,1.58,{frame:trim,color:glass(0x626e74),detail:false,trim:.093,sill:false});
            if(i<2){
              // Recess, folded metal drip cap and partial shading of
              // individual windows on the two exposed street fronts.
              const u=j+3+i*5+(y>3?10:0);
              b.panel(X,y-.036,F+.058,1.51,.072,.135,b.winter?snow:0xb8b8b2);
              b.panel(X,y+1.559,F+.036,1.54,.072,.087,trim);
              b.panel(X,y+1.396,F+.049,1.081,.065,0,0x596062);
              if(u%4!==1){
                const t=u%3===0?.369:u%3===1?.568:.241;
                b.panel(X,y+1.449-t,F+.049,1.087,t,0,u%3?0x9ca29f:0xb6b8b1);
                b.panel(X+(u%2?.427:-.427),y+.128,F+.05,.185,1.312-t,0,0xb7b9b4);
                b.panel(X,y+.142,F+.069,.052,1.32,0,trim)
              }
            }
            b.panel(X-.21,y+.82,F+.082,.85,.042,.016,trim)
          }
          b.panel(X-.78, .263,F+.011,.396,.17,.01,0x393d3f);
          b.panel(X+(W-.38)/10,.73,F+.018,.062,6.3,.018,trim)
        }
        if(i<2){
          const x=W/2-.155;
          b.rod([x,.44,F+.109],[x,6.61,F+.109],.071,zinc,6);
          b.rod([x,6.61,F+.109],[x,6.979,F+.298],.071,zinc,6);
          b.rod([x,.44,F+.109],[x,.26,F+.318],.071,zinc,6);
          for(const h of [.88,3.54,5.91])b.rod([x,h,F+.109],[x,h+.044,F+.109],.088,iron,5)
        }
        b.box(0,6.988,F,W+.27,.214,.53,trim)
      });
    }
    const cap=b.winter?snow:sheet(0xaaa79f);
    b.roof(0,7.17,0,w+.79,2.284,d+.79,cap,w-4.1);
    for(const s of sides)for(let j=-21;j<=21;j++)
      b.rod([j*.40,7.19,s*(d/2+.39)],[j*.30,9.472,0],.025,zinc,3);
    b.at(-1.5,7.28,d/2-.48,0,()=>{
      b.panel(0,0,0,2.7,.73,.11,vinyl);
      b.face([-1.35,.72,.11],[1.35,.72,.11],[0,1.58,.11],null,vinyl);
      for(const s of sides){
        b.face([s*1.52,.68,.23],[0,1.66,.23],[0,1.66,-3.37],[s*1.52,.68,-2.36],cap);
        b.strip(s*1.52,.68,0,1.66,.23,.105,.05,zinc);
        for(let j=0;j<6;j++)b.panel(s*.79,.04+j*.122,.12,.52,.064,0,0x4b4945)
      }
      b.panel(0,.06,.12,.72,.97,.033,lake)
    });
    for(const [x,h] of [[-1.6,3.8],[-.44,3.83],[2.46,3.43],[4.32,4.33],[6.68,3.79],[-.49,7.52]]){
      const f=d/2+.44;
      b.rod([x,h-.28,f-.46],[x,h,f],.038,iron,4);
      b.oval(x,h,f,.362,.315,.076,0xc0c0b9,8);
      b.rod([x,h-.258,f],[x+.13,h-.08,f+.34],.02,iron,4);
      b.rod([x+.13,h-.08,f+.34],[x+.11,h-.04,f+.26],.052,frame,5);
      b.strip(x,h-.24,x+.19,.76,f-.355,.016,0,0x55514f)
    }
  },4.51,true)
}

// Surveyed order looking along the spur. The inverted volume leans
// towards the wheel, with its roof at ground level.
// No.125, café at the end of the asphalt. hillsideLot retains the
// existing building collision. Footprint follows 287000356.
function streetShops(b){
  b.site([22630.515,34085.1],-.751,()=>{
    b.box(0,-.96,0,5.755,3.719,6.759,0xb79a71);
    for(const a of [0,-PI/2])b.at(0,0,0,a,()=>{
      const f=a?2.89:3.393,w=a?6.74:5.76;
      b.panel(0,2.52,f,w,.478,.119,0x684031);
      b.panel(0,2.902,f+.104,w+.137,.087,.164,0x453432);
      for(let j=0;j<4;j++)b.panel(0,2.568+j*.079,f+.124,w,.019,0,0x927057);
      for(const s of sides)b.panel(s*(w/2-.063),.008,f+.099,.151,2.94,.09,0x66442d);
      b.panel(0,.852,f,w-.081,1.486,.051,lake);
      for(let j=0;j<=6;j++){
        const x=(j/6-.5)*(w-.114);
        b.panel(x,.814,f+.06,.069,1.579,.052,white);
        if(j<6){
          const X=x+w/12;
          b.panel(X,1.887,f+.057,w/6-.085,.424,.012,0xafaba1);
          b.panel(X,1.764,f+.073,w/6-.082,.078,.042,white);
          b.panel(X+(j%2?.14:-.103),.938,f+.057,.067,.799,0,0x6a7a78);
          b.panel(X,1.373,f+.061,w/6-.083,.102,0,0x485754)
        }
      }
      b.panel(0,.776,f+.06,w,.096,.102,white);
      for(let j=0;j<5;j++)b.panel(0,.196+.105*j,f+.069,w-.11,.015,0,0x624d38);
      b.panel(0,.127,f,w,.612,.063,0x876441);
      b.sign(0,.187,f+.094,3.881,.497,'Кафе','#ffdbb1','#85362a')
    });
    b.box(0,2.97,0,6.174,.143,7.088,b.winter?snow:iron);
  },9.285,true);
  // 2026 eastward view. Continue the single counter along the glazed
  // sales front, where the sheet gates end. No second stall at the rear.
  b.site([22633.984,34089.626],-.612423,()=>{
    block(b,'cafe-window',0,-.851,0,4.7,3.737,3.8,0x9a7652);
    b.box(0,2.833,0,5.067,.169,4.217,b.winter?snow:iron);
    b.panel(0,2.492,2.014,5.032,.453,.146,0x62382c);
    b.panel(0,2.912,2.085,5.141,.088,.137,0x4f312a);
    for(let i=0;i<18;i++)b.panel((i-8.5)*.274,2.545,2.097,.023,.358,0,0x805642);
    for(let i=0;i<5;i++){
      const u=(i-2)*.91;
      b.panel(u,.778,1.924,.887,1.397,.051,lake);
      b.panel(u,1.825,1.958,.86,.297,.051,i%2?0xa89887:0xbab3a4);
      b.panel(u,.788,1.961,.879,.079,.062,salt);
      b.panel(u,1.781,1.967,.878,.062,.041,salt);
      b.panel(u-.451,.735,1.969,.068,1.496,.047,white);
      b.panel(u,2.157,1.972,.884,.072,.054,white);
    }
    for(const s of sides)b.panel(s*2.293,-.129,1.94,.127,2.684,.101,0x66442d);
    b.panel(0,.676,1.939,4.676,.111,.157,white);
    for(let j=0;j<5;j++)b.panel(0,.082+j*.104,1.909,4.648,.016,.018,0x634733);
    // Axis along the road, facing traffic and clear of the pole and the
    // continuous 7.224 m physical recovery strip.
    block(b,'fish-counter',1.064,-.31,2.478,2.098,1.247,.87,0xb43929);
    b.box(1.064,.941,2.478,2.218,.078,1.009,salt);
    b.sign(1.064,.177,2.93,1.91,.558,'РЫБА','#fff4da','#b43929');
    for(let i=0;i<8;i++){
      const u=.246+i*.234;
      b.oval(u,1.064,2.472,.083,.051,.319,i%2?0x704932:0x9b6b46,4)
    }
  },9.246,true);
  // Narrow, glazed gable by the iron fence on the hotel side.
  b.site([22615.1,34097.78],-2.182,()=>{
    const roof=b.winter?snow:0x813e34;
    block(b,'vera-annex',0,-1.57,0,6.8,4.282,9.87,white);
    b.roof(0,2.692,0,7.347,1.87,10.45,roof,.36);
    b.at(-3.42,0,1.614,-PI/2,()=>{
      b.face([-1.66,0,.022],[1.66,0,.022],[.369,4.23,.022],[-.369,4.23,.022],glass(0x415058));
      for(const s of sides){
        b.strip(1.76*s,0,.449*s,4.32,.04,.26,.061,frame);
        b.strip(1.58*s,0,.321*s,4.19,.041,.086,.07,white)
      }
      b.panel(0,1.7,.06,2.23,.083,.05,white);
      b.panel(0,2.57,.06,1.71,.074,.05,white);
      b.panel(0,.091,.06,.067,4.114,.062,white);
      b.panel(0,4.173,.06,.98,.249,.16,frame);
      for(const s of sides)b.face([s*1.89,0,.135],[s*1.89,0,-1.89],[s*.54,4.39,-1.89],[s*.54,4.39,.135],roof)
    })
  },8.15,true)
}


function attractions(b,xyz){
  streetShops(b);
  const angle=PI/2-b.r.at(72036).h;
  b.site(xyz(72035.4,-15.86),angle-PI/2,()=>{
    const p=(x,y,z)=>[x+.195*(y-4),y-.195*x,z],wood=0x54352c;
    for(const side of sides){
      const f=(x,y)=>p(x,y,side*2.85);
      b.face(f(-3,2.14),f(3,2.14),f(3,8.36),f(-3,8.36),wood);
      b.face(f(-3,2.14),f(0,-.21),f(3,2.14),null,0x342b29);
      b.face(f(3*side,2.14),p(side*3,2.14,-side*2.85),p(side*3,8.36,-side*2.85),f(3*side,8.36),0x432d24);
      b.face(p(0,-.21,3),p(0,-.21,-3),p(side*3.23,2.22,-3),p(side*3.23,2.22,3),iron);
      for(let j=0;j<23;j++){
        const y=2.28+j*.267;
        b.rod(f(-3,y),f(3,y),.018,0x271e1e,3);
        b.rod(f(3*side,y),p(side*3,y,-side*2.85),.018,0x271e1e,3)
      }
      for(const x of [-1.6,1.6]){
        const v=(u,y,r)=>p(x+u,y,side*r);
        b.face(v(-.66,4,2.91),v(.66,4,2.91),v(.66,6,2.91),v(-.66,6,2.91),lake);
        for(const y of [4,5.51,6])b.rod(v(-.71,y,2.93),v(.71,y,2.93),.055,0xad7543,4);
        for(const d of sides)b.rod(v(d*.66,4,2.93),v(d*.66,6,2.93),.055,0xad7543,4)
      }
      for(const y of [8.36,8.61])b.face(p(-3.17,y,-3),p(-3.17,y,3),p(3.17,y,3),p(3.17,y,-3),iron);
      b.face(p(3.17*side,8.36,3),p(3.17*side,8.61,3),p(3.17*side,8.61,-3),p(3.17*side,8.36,-3),iron);
      b.face(p(-3.17,8.36,3*side),p(3.17,8.36,3*side),p(3.17,8.61,3*side),p(-3.17,8.61,3*side),iron)
    }
    for(const side of sides){
      const label='ДОМ ПЕРЕВЁРТЫШ';
      const box=(x,y)=>p(side*2.39+x,y,2.944);
      const points=[box(-.23,2.71),box(.23,2.71),box(.23,7.99),box(-.23,7.99)];
      b.face(...points,0x382a26);
      // Vertical marquee on the same label atlas as the storefronts.
      const pt=[3,0,1,2].map(j=>{const [x,y,z]=points[j];return b.transform(x,y,z+.016)});
      b.signs?.push({p:pt,w:5.28,h:.46,lines:[label],ink:'#f8f2da',bg:'',face:'Arial',size:.74})
    }
    solidAt(b,'inverted-house',6.54,8.44,5.7,-.345,-.15,0)
  },3.95,true);
  b.site(xyz(72044,-16.73),angle,()=>{
    for(let j=0;j<16;j++){
      const pt=(i,h)=>[3.31*Math.sin(i*PI/8),h,3.31*Math.cos(i*PI/8)];
      const m=j%2?0xe9b838:0x438760;
      b.face(pt(j,3.75),pt(j+1,3.75),[0,5.51,0],null,b.winter?snow:m);
      b.face(pt(j,3.49),pt(j+1,3.49),pt(j+1,3.75),pt(j,3.75),m);
      if(j%2)b.rod(pt(j,.23),pt(j,3.69),.052,0xeeba48,5)
    }
    b.turn(0,-.31,0,0x82412e,[[0,3.37],[.55,3.37],[.55,0]],16);
    postAt(b,'carousel',3.31,3.4,0,-.31,0);
    b.rod([0,.24,0],[0,5.82,0],.23,0xba9438,7,.076)
  },3.56,true);
  b.site(xyz(72047.6,-11.41),angle-PI/2,()=>{
    block(b,'vr',0,-.39,0,3.42,3.22,2.25,0x202933);
    b.panel(0,.38,1.131,2.77,1.63,.045,lake);
    b.sign(0,2.08,1.164,2.91,.53,'VR','#eef1ff');
    b.box(0,2.82,0,3.74,.19,2.59,b.winter?snow:frame)
  },3.48,true)
}


function rows(b){
  const market=[
    [345,3.56,ochre,cherry,'ОЛЬГА'],[346,3.612,brown,cherry,'КОФЕ И ЧАЙКИ'],
    [347,4.117,ochre,0x683728,'ПОДСОЛНУХ'],[348,3.713,stone,blue,'СУВЕНИРЫ'],
    [349,3.778,brown,cherry,'АНАСТАСИЯ'],[350,3.536,ochre,blue,'КАФЕ'],
    [351,6.732,0xa8734e,0x704a39,'АНГАРСКАЯ ВОЛНА'],[352,4.596,0xd7d3c4,blue,'АЙГУЛЬ'],
    [354,6.811,0xd8c6a9,cherry,''],[377,3.689,0x857873,iron],[378,4.301,0x989280,iron],
    [375,3.176,0x80674d,iron],[590763254,5.646,0xa76f4c,iron]
  ];
  for(const [suffix,h,m,roof,label] of market){
    const id=suffix<1000?287000000+suffix:suffix,[x,z,yaw,w,d,outline]=harbour[id];
    if(suffix===354){gorkogo121(b,x,z,yaw,w,d);continue}
    let y=suffix===375?3.305:suffix>1e6?6.286:suffix===348||suffix===378?5.013:4.642;
    // Baseline canopy corners projected 0.50 m/0.49 m into the road by
    // Olga and the neighbouring cafe. Move each complete shop uphill; keep
    // the original proportions rather than cutting another metre off the cafe.
    const inset=suffix===345||suffix===346?1.31:0;
    b.site([x-inset*Math.sin(yaw),z-inset*Math.cos(yaw)],yaw,()=>{
      // The cadastral ice-cream stalls touch the road in the old tracing.
      // Set back their awnings to preserve today's usable carriageway.
      const recess=suffix===346?4.119:suffix===345||suffix===349?3.227:0;
      const front=d/2-recess;
      if(outline){
        shed(b,0,3.317,w,d-6.623,h,m,roof,id);
        shed(b,5.426,-6.176,7.764,6.713,h-.145,m,roof,id);
      }else shed(b,0,-recess*.5,w,d-recess,h,m,roof,id);
      if(label!=null){
        const n=suffix===346||suffix===351||suffix===352?2:1;
        for(let l=0;l<n;l++)b.at(w*((l+.5)/n-.5),0,front,0,()=>{
          const second=suffix===346?'СУВЕНИРЫ':suffix===352?'КАФЕ':'БАЙКАЛ';
          display(b,w/n-.109,.007,l?second:label,roof,id,suffix===346&&l===0);
          if(h>5.841){
            const bays=Math.floor(w/n/2.587);
            for(let j=0;j<bays;j++)b.pane(w/n*((j+.5)/bays-.5),4.038,.017,1.702,1.841,
              {frame:chalk,trim:.084,detail:false});
          }
        });
        if(d>11.1&&suffix!==351)for(const s of sides)b.at(s*w*.5,0,-recess*.5,s*PI*.5,()=>{
          const count=Math.floor((d-recess)/3.531);
          for(let j=0;j<count;j++){
            const mid=(d-recess)*((j+.5)/count-.5);
            b.panel(mid,.734,.019,2.619,1.739,.021,frame);
            b.panel(mid,.815,.044,2.451,1.554,0,lake);
            b.panel(mid,2.676,0,2.697,.433,.061,roof);
          }
        });
      }else{
        const n=Math.ceil(w/4.767);
        for(let i=0;i<n;i++){
          const x=w*((i+.5)/n-.5);
          b.panel(x,.092,front,w/n-.237,2.691,.048,iron);
          b.panel(x,1.931,front+.075,w/n-.472,.424,0,lake);
          b.panel(x,.179,front+.076,.037,2.314,0,salt);
        }
      }
    },y,true);
  }
  for(const id of [287000387,287000388])barrier(b,lines[id],4.522,1.714,true,0x70342a);
}
function podkova(b){
  const [x,z,yaw,w,d]=harbour[287000365];
  b.site([x,z],yaw,()=>{
    block(b,'podkova',0,-1.434,0,w,5.674,d,0xcbab82);
    b.roof(0,4.142,0,w+.226,1.727,d+.449,b.winter?snow:0x684d41,.067);
    for(let k=0;k<8;k++)b.panel(0,3.312+k*.115,d/2,w,.027,.024,stone);
    sign(b,2.6,d/2+.116,7.444,.738,'КАФЕ ПОДКОВА',0x446e65);
    b.pane(.083,.351,d/2+.031,1.411,2.168,{frame:frame,color:lake,detail:false});
    for(const s of sides)b.pane(s*2.557,1.029,d/2+.057,1.596,1.414,{frame:brown,detail:false});
    b.box(0,2.491,d/2+.614,7.914,.143,1.637,b.winter?snow:chalk);
    b.box(0,-.247,d/2+.715,8.828,.619,1.47,stone);
    padAt(b,8.828,1.47,0,.372,d/2+.715,'tread');
    b.at(w/2,0,0,PI/2,()=>{
      b.panel(0,-.813,0,d,1.391,.053,brown);
      for(let j=0;j<20;j++)b.panel(0,.623+j*.172,.023,d,.021,0,0x927c63);
      for(let j=0;j<4;j++)b.pane((j-1.5)*2.733,.974,.042,1.973,1.531,
        {frame:brown,trim:.077,detail:false,lintel:.778});
      for(const s of sides)b.pipe(s*(d*.5-.275),4.217,.271,iron);
      sign(b,2.851,.069,8.176,.718,'КАФЕ ПОДКОВА',0x446e65);
      block(b,'podkova-planter',0,.123,.561,d-.67,.493,.812,0x635043);
      if(!b.winter)for(let k=0;k<8;k++)b.oval((k-3.5)*1.346,.72,.573,.742,.353,.349,0x536931,5);
    });
    b.at(-w/2-5.323,0,.812,0,()=>{
      shed(b,0,0,10.691,d-1.602,5.229,0x318096,iron,'briz');
      const z=d/2-.782;
      display(b,10.638,z,'БРИЗ',blue,'briz');
      sign(b,3.478,z+.053,10.377,1.322,'МИНИМАРКЕТ',0x33557e);
      b.rod([4.812,5.292,z],[4.812,7.276,z],.05,salt,4);
      for(let j=0;j<3;j++)b.box(3.84,6.434+j*.268,z,1.918,.267,.043,[0x417134,0xefe9db,0x416592][j]);
    });
    for(let i=0;i<2;i++)b.at(-w/2-15.354-i*9.382,0,1.826,0,()=>{
      shed(b,0,0,9.284,8.291,3.709,i?chalk:ochre,iron,'market-side');
      if(i){
        b.box(-3.87,2.34,4.87,.083,1.22,1.23,0xf5f2e9);
        b.box(-3.87,2.42,4.87,.119,1.06,.36,0x0e9b5b);
        b.box(-3.87,2.77,4.87,.123,.36,1.06,0x0e9b5b)
      }
      display(b,9.033,4.151,i?'АПТЕКА':'КАШЕМИР',i?0x46744c:0x514433,'market-side');
    });
    b.at(.01,0,-d*.5,PI,()=>{
      for(let i=0;i<5;i++)b.pane((i-2)*2.192,.788,0,1.729,2.157,{frame:brown,detail:false});
      b.box(0,-.398,1.743,w+.152,.516,3.578,0x846548);
      padAt(b,w+.152,3.578,0,.118,1.743,'tread');
      for(const s of sides)block(b,'podkova-pillar',s*(w/2-.361),.051,3.069,.191,3.397,.185,brown);
      b.box(0,3.443,1.872,w+.427,.197,3.924,b.winter?snow:iron);
    });
  },3.318,true);
}

// The hotel does not yet have a building outline in this OSM extract.
// Its centre follows the hotel and restaurant pins. The restaurant entrance
// and glazed stair turret face the forecourt adjoining the wheel.
function vera(b){
  const front=9.802,w=26.3;
  const cedar=sheet(0x44332f),roof=sheet(0x763e36),dark=glass(0x54636e);
  b.site([22596.72,34104.14],-2.48533,()=>{
    b.box(0,-2.682,0,w,4.27,front*2,0x956043);
    // Rear ground climbs above the low lake-facing plinth.
    solidAt(b,'vera',w,8.26,front*2,0,-2.682,0);
    b.box(0,1.56,0,w,10.741,front*2,white);
    for(const s of sides)b.at(0,0,s*front,s>0?0:PI,()=>{
      const n=7,span=w/n;
      for(let j=0;j<=3;j++)b.panel(0,1.512+j*3.564,.033,w,.148,.054,cedar);
      for(let i=0;i<n;i++){
        const x=(i-3)*span;
        b.panel(x-span/2,1.527,.044,.127,10.796,.052,cedar);
        if(s===1&&i===6)continue;
        b.pane(x,.491,.01,1.451,.581,{frame:cedar,sill:false,detail:false,lintel:0});
        for(let l=0;l<3;l++){
          const y=2.448+l*3.562;
          b.pane(x,y,.031,1.758,2.184,{frame:white,color:lake,detail:false,trim:.076});
          for(const d of sides){
            b.panel(x+d*1.173,y-.062,.061,.537,2.249,.055,cedar);
            if(s===1&&l<2){
              const X=x+d*1.173;
              for(const t of [.063,1.019,1.96])b.panel(X,y+t,.127,.477,.076,0,0x62463a);
              b.panel(X-.198*d,y+.021,.124,.038,2.083,0,0x322522);
              b.panel(X+.198*d,y+.021,.124,.038,2.083,0,0x322522);
              if((i+l)%3!==1)b.panel(x+d*.677,y+.131,.069,.175,1.837,0,0x96948d)
            }
            b.strip(x-d*(span/2-.078),y-.86,x+d*(span/2-.061),y-.132,.072,.113,0,cedar);
          }
          b.panel(x,y-.066,.071,1.942,.07,.092,salt);
        }
      }
    });
    b.roof(0,12.227,0,w+.513,4.774,2*front+.502,b.winter?snow:roof,w-1.662);
    for(let i=-3;i<=2;i++){
      const x=w/7*i;
      b.box(x,12.267,front-1.646,2.287,2.761,3.519,white);
      b.pane(x,12.431,front+.129,1.909,2.313,{frame:white,detail:false});
      b.box(x,14.894,front-1.67,2.587,.247,3.942,b.winter?snow:roof);
    }
    // Two direct 2026 views of the road-facing Vera attic: six inclined
    // trapezoidal glazed fronts on the negative-Z slope. Approximate the
    // visible rhythm within the existing roof, not a surveyed roof plan.
    // The opposite slope, main roof, columns, footprint and all contacts stay.
    const roadRoofZ=-9.53,roadRoofTopZ=-7.20,roadRoofEave=12.227,
      roadRoofD=front+.251,roadRoofRise=4.774,roadRoofTop=15.18;
    const roadRoofBase=roadRoofEave+roadRoofRise*(1+roadRoofZ/roadRoofD)+.006;
    const roadRoofBack=roadRoofD*((roadRoofTop-roadRoofEave)/roadRoofRise-1);
    for(const x of [-9.78,-6.02,-2.26,1.50,5.26,9.02]){
      const W=t=>1.07-.49*t;
      const p=(u,t,off=0)=>[x+u,roadRoofBase+(roadRoofTop-roadRoofBase)*t,
        roadRoofZ+(roadRoofTopZ-roadRoofZ)*t-off];
      // Actual taper is part of the window silhouette, not painted trim.
      b.face(p(W(0),0),p(-W(0),0),p(-W(1),1),p(W(1),1),white);
      const rear=s=>[x+s*W(1),roadRoofTop,roadRoofBack];
      b.face(p(W(0),0),p(W(1),1),rear(1),null,roof);
      b.face(p(-W(0),0),rear(-1),p(-W(1),1),null,roof);
      b.face(p(W(1),1),p(-W(1),1),rear(-1),rear(1),b.winter?snow:roof);
      // Existing material slots; pale framing and muted original glass.
      for(const s of sides)for(const [a,c] of [[.08,.51],[.55,.92]]){
        const L=t=>s<0?-W(t)+.112:.043,R=t=>s<0?-.043:W(t)-.112;
        b.face(p(R(a),a,.012),p(L(a),a,.012),p(L(c),c,.012),p(R(c),c,.012),lake);
      }
    }
    for(const s of sides)b.at(s*w*.5,0,0,s*PI*.5,()=>{
      solidAt(b,'vera-side',front*2,4.05,.351,0,1.522,.195);
      b.panel(0,1.522,.02,front*2,14.652,.235,chalk);
      for(let j=0;j<4;j++){
        const y=1.609+j*3.499;
        b.panel(0,y,.252,front*2,.161,.076,frame);
        for(let k=-3;k<=3;k++){
          b.panel(k*2.661,y,.297,.122,3.561,.078,cedar);
          if(Math.abs(k)===2||j===3||s<0&&k%2===0)
            b.pane(k*2.661-1.19,y+.45,.302,2.033,2.751,{frame:frame,color:lake,detail:false});
        }
      }
      b.panel(0,15.731,.274,front*2+.6,.541,.464,b.winter?snow:chalk);
    });
    b.at(w/2-.865,0,front-.633,PI*.25,()=>{
      // Vera Baikal, Gorkogo 8. Align the mullions with the actual corners
      // of the glass facets. The broad floor bands are separate from the
      // narrow transoms, with the deepest band just below the top two rows.
      const facets=20,spandrel=sheet(0x332e34);
      b.turn(0,-.213,0,dark,[[0,3.013],[17.013,3.013]],facets);
      postAt(b,'vera-tower',3.013,2.25,0,-.213,0);
      for(let j=0;j<facets;j++){
        const a=(j-.5)*2*PI/facets;
        const x=3.019*Math.sin(a),z=3.019*Math.cos(a);
        b.rod([x,1.319,z],[x,16.793,z],.042,black,4);
      }
      for(const [y,h] of [[1.511,.209],[4.905,.279],[7.979,.347],[10.724,.64],[13.871,.31]])
        b.turn(0,y,0,spandrel,[[0,3.033],[h,3.033]],facets);
      for(const y of [3.442,6.485,9.483,11.958,13.403,15.963])
        b.turn(0,y,0,black,[[0,3.027],[.067,3.027]],facets);
      // Octagonal overhang, dark drip edge and a smaller pyramidal crown.
      b.turn(0,16.729,0,white,[[0,2.863],[.109,3.814],[.417,3.814]],8);
      b.turn(0,17.146,0,frame,[[0,3.814],[.073,3.814]],8);
      b.turn(0,17.219,0,b.winter?snow:roof,[[0,3.814],[.048,2.303],[2.541,.101]],8);
      for(const a of [0,PI/2,-PI/2])b.at(0,0,0,a,()=>{
        b.panel(0,17.42,1.94,.98,.84,.13,frame);
        b.panel(0,17.48,2.09,.77,.71,.023,dark);
        b.panel(0,17.48,2.125,.046,.73,.02,salt)
      });
      b.rod([0,19.494,0],[0,20.644,0],.059,black,4);
      // Chamfer the street corners without moving the posts, stair or deck.
      const outline=[[-3.734,1.43],[-3.734,5.769],[-2.06,6.342],
                     [2.06,6.342],[3.734,5.769],[3.734,1.43]];
      for(let j=0;j<outline.length;j++){
        const [x,z]=outline[j],[u,v]=outline[(j+1)%outline.length];
        const a=h=>[x,h,z],c=h=>[u,h,v];
        b.face(a(4.823),c(4.823),c(5.239),a(5.239),white);
        b.face(a(5.239),c(5.239),c(5.297),a(5.297),black);
        b.face([0,5.297,3.886],a(5.297),c(5.297),null,b.winter?snow:chalk);
        b.face([0,4.823,3.886],c(4.823),a(4.823),null,white,.71);
      }
      b.box(0,4.68,5.77,6.748,.148,.166,black);
      b.sign(0,4.849,6.358,3.246,.359,'ОТЕЛЬ ВЕРА','#282328');
      b.box(0,-.612,3.793,6.966,2.033,4.88,0x946849);
      padAt(b,6.966,4.88,0,1.421,3.793,'tread');
      for(const s of sides)solidAt(b,'vera-landing',.147,2.033,4.88,3.409*s,-.612,3.793);
      b.steps(0,-.211,6.221,5.966,1.646,9,stone,.341);
      b.pane(0,1.49,3.041,2.619,2.893,{frame:cedar,detail:false});
      for(const s of sides){
        const x=3.286*s;
        b.box(x,1.316,5.77,.172,3.597,.172,frame);
        solidAt(b,'vera-post',.172,3.597,.172,x,1.316,5.77);
        for(const y of [.728,1.052]){
          b.rod([x,y+1.383,6.197],[s*2.943,y-.102,9.206],.042,silver,5);
          b.rod([x,y+1.383,6.197],[x,y+1.383,2.061],.042,silver,5);
        }
      }
    });
    b.panel(-3.211,1.37,front+.16,7.89,1.01,.22,cedar);
    b.sign(-3.211,1.43,front+.407,7.6,.873,'ГРИБОЕДОВ','#f2e5d7','#56352a');
  },4.642,true);
}
function strand(b){
  const O=b.r;
  const section=[[71812,-2.16],[71827.3,-2.7],[71857.4,-3.7],[71997.5,-6.7],[72025.4,-4.3],[72050.1,-4.9]];
  const end=72050.1,first=71812;
  const center=s=>{
    if(s>=end)return -4.9;
    let j=1;while(s>section[j][0])j++;
    const [a,u]=section[j-1],[c,v]=section[j];
    return u+(v-u)*(s-a)/(c-a);
  };
  const make=(s,d,y)=>{
    const p=O.at(s,d);return b.xyz([p.x,p.z],y,true);
  };
  const edge=s=>O.at(s).bank+.371;
  const ground=b.world&&earthSampler(b.world);
  const level=(s,d)=>{
    const h=(shoreGround(O.at(s,d))??3.191)+.132;
    // The terrain is sampled every four metres. Bridge the convex part
    // of the drop without burying the paving in the coarser triangle fan.
    const bump=Math.max(0,1-Math.abs(d-4.728)/2.219);
    const y=Math.max(3.315,h+.322*bump);
    if(s<=72003||s>end||d< -12.43)return y;
    const axis=center(s),edge=axis+halfWidth(s),top=portLevel(s,4.555);
    const weight=Math.min(1,(s-72003)/7);
    if(d>=edge){
      // Ease into the existing quay, keeping both tie-in elevations.
      const t=(d-edge)/(7-edge),u=Math.max(0,(t-.58)/.42);
      return y+weight*(top-(top-3.315)*(.69*t*t+.31*u*u*(3-2*u))-y)
    }
    if(d<axis&&ground){
      const p=O.at(s,-12.43),toe=ground(p.x,p.z)+.026;
      const t=Math.max(0,(axis-halfWidth(s)-d)/(axis-halfWidth(s)+12.43));
      return y+weight*(top+(toe-top)*t-y)
    }
    return y;
  };
  function slope(a,c,x0,x1,y0,y1,tiles=6){
    for(let i=0;i<tiles;i++){
      const lo=x0+(x1-x0)*i/tiles,hi=x0+(x1-x0)*(i+1)/tiles;
      const l=y0+(y1-y0)*i/tiles,h=y0+(y1-y0)*(i+1)/tiles;
      const points=[make(a,lo,level(a,lo)),make(a,hi,level(a,hi)),make(c,h,level(c,h)),make(c,l,level(c,l))];
      const tint=b.winter?snow:0xbdb6a9,uv=[lo/4.817,a/4.817,hi/4.817,c/4.817];
      // Before the service spur ends, the visible slope connects the
      // raised tile strip to the quay. Register its original triangles.
      // The broad final shelf still has its own existing foot-level rule.
      if(a<end)quayPanel(b,...points,tint,uv);
      else b.slab(...points,tint,uv,'sidewalk');
    }
  }
  // The wheel spur narrows after the turn. Keep the existing paving
  // boundaries and grade just the exposed strip between them.
  function shoulder(a,c,side){
    const soil=b.shared?.turf;
    if(!soil||a<72006)return;
    const row=s=>{
      const w=halfWidth(s),d=center(s),lip=d+side*4.78;
      const edge=O.at(s,d+side*w),top=O.at(s,lip);
      return [[edge.x,portLevel(s,edge.y)-.002,edge.z],[top.x,level(s,lip)-.002,top.z]]
    };
    const [A,B]=row(a),[D,C]=row(c),start=soil.idx.length;
    soil.quad(...(side>0?[A,B,C,D]:[B,A,D,C]),b.winter?0xd4d8da:0xa8a28b,[0,a/4,.5,c/4],[0,1,0]);
    b.shared.solid.contact?.soilTop(soil,start)
  }
  function apron(a,c){
    if(a<end){
      const x=center(a)+4.78,y=center(c)+4.78;
      // Follow the crests of the four-metre earth grid at the outer edge.
      const cuts=a>=72026&&c-a>1?4:1;
      for(let j=0;j<cuts;j++){
        const s=a+(c-a)*j/cuts,t=a+(c-a)*(j+1)/cuts;
        slope(s,t,-12.43,center(s)-4.78,-12.43,center(t)-4.78,2)
      }
      slope(a,c,x,7,y,7,a>=72006?10:6);
      shoulder(a,c,-1);shoulder(a,c,1);
      b.face(make(a,x,3.051),make(c,y,3.051),make(c,y,level(c,y)),make(a,x,level(a,x)),stone);
    }else{
      slope(a,c,-27.91,7,-27.91,7,13);
    }
    const u=edge(a),v=edge(c);
    quayPanel(b,make(a,7,3.315),make(a,u,3.315),make(c,v,3.315),make(c,7,3.315),
      b.winter?snow:0xc2b7a3,[7/4.817,a/4.817,u/4.817,c/4.817]);
    b.face(make(a,u,-1.152),make(c,v,-1.152),make(c,v,3.315),make(a,u,3.315),0x83796b);
    b.face(make(a,u,2.911),make(a,u-.069,2.911),make(a,u-.069,-.709),make(a,u,-.709),0x6a6b63);
    b.rod(make(a,u,3.216),make(c,v,3.216),.144,0xa59c8f,4);
  }
  let x=first;
  for(const stop of [...section.slice(1,4).map(a=>a[0]),72006,end,72117.4]){
    // Share exact two-metre road sections, including the last 10 cm.
    if(stop===end){
      for(let s=x;s<end;s+=2)apron(s,Math.min(end,s+2));
      x=stop;continue
    }
    const n=Math.ceil((stop-x)/2.535);
    for(let k=0;k<n;k++)apron(x+(stop-x)*k/n,x+(stop-x)*(k+1)/n);
    x=stop;
  }
  const along=s=>{const p=O.at(s,edge(s)-.313);return [p.x,p.z]};
  function ironRange(lo,hi){
    const n=Math.ceil((hi-lo)/4.99);
    barrier(b,Array.from({length:n+1},(_,i)=>along(lo+(hi-lo)*i/n)),3.302,1.083);
  }
  let previous=first;

  for(let i=0;i<10;i++){
    const s=71827.256+i*14.279;
    ironRange(previous,s-1.141);
    previous=s+1.141;
    const lip=s+3.516,mid=O.at(lip,edge(lip)-1.863);
    b.site([mid.x,mid.z],PI/2-mid.h,()=>{
      if(i%2===0){
        shoreLamp(b,0,-.224,0,4.705,.16);
        b.turn(0,-.224,0,black,[[0,.211],[.723,.152],[1.13,.098],[4.493,.061]],6);
        for(const s of sides){
          b.rod([0,3.459,0],[s*.462,3.992,0],.053,black,4);
          b.oval(s*.462,4.156,0,.209,.242,.211,chalk,7);
        }
        b.oval(0,4.481,0,.244,.268,.238,white,8);
      }
      block(b,'pier-bin',1.346,-.057,0,.522,.863,.519,0x446051);
      b.box(1.346,.801,0,.565,.078,.565,black);
      block(b,'pier-sign',-2.141,-.017,-.554,1.183,2.311,.092,frame);
      b.sign(-2.141,.674,-.499,1.086,1.421,['ПРОГУЛКИ','ПО БАЙКАЛУ'],'#f1e7d8','#276087');
      b.at(-2.141,0,-.613,PI,()=>b.sign(0,.674,0,1.086,1.421,['ПРОГУЛКИ','ПО БАЙКАЛУ'],'#f1e7d8','#276087'));
    },3.31,true);
  }
  ironRange(previous,72117.316);
}

function landing(b){
  const O=b.r;
  const xyz=(s,d)=>{const a=O.at(s,d);return [a.x,a.z]};
  attractions(b,xyz);
  for(let i=0;i<10;i++){
    const s=71827.256+i*14.279,bank=O.at(s).bank;
    const reach=14.113+(i%4)*1.158;
    jetty(b,s,bank+.289,bank+reach,3.321,1.291,12);
    if(!b.winter){
      const offset=bank+reach-4.545;
      for(const side of sides){
        const len=(i%3)*1.731+6.153;
        moor(b,s+side*2.677,offset+.582*side,PI+.049*side,len,
          i+(side===1?2:1),(i+side)%3!==0);
      }
    }
  }
  const pier=lines[864525028];
  // Way 864525028 maps the deck. Carry its axis through the stairs
  // so the last tread meets the landward endpoint. Fit the stairs to the game bank.
  const [tip,,heel]=pier,height=2.71,run=2.60,ratio=run/span(heel,tip);
  const approach=heel.map((p,i)=>p+(p-tip[i])*ratio);
  finger(b,approach,tip,height,1.582,11,true,run);
  const a=xyz(72019.9,28.432),c=xyz(72036.7,30.689);
  b.shared?.solid?.contact?.box((a[0]+c[0])/2,2.605,(a[1]+c[1])/2,-heading(a,c),span(a,c),6.213,.771,'landing');
  b.site(a,heading(a,c),()=>{
    const w=span(a,c);
    b.box(w/2,-.684,0,w,.771,6.213,0x897463);
    padAt(b,w,6.213,w/2,.087,0);
    solidAt(b,'landing-rail',w,.89,.169,w/2,.031,2.846);
    for(const s of sides)b.box(w/2,.055,s*2.697,w,.169,.338,0x6a4833);
    b.box(w/2,.031,2.846,w,.761,.093,iron);
    b.box(w/2,.812,2.838,w,.111,.169,silver);
  },3.289,true);
  for(const id of [879815081,879815082]){
    const points=lines[id];
    const ground=p=>b.world?.ground(p[0],p[1])??3.233;
    // Keep an open pedestrian approach from the parking apron to the clock.
    if(id===879815081){
      barrier(b,[points[0],[22590.58,34160.54]],ground,1.941,false,blue);
      barrier(b,[[22597.64,34158.16],...points.slice(1)],ground,1.941,false,blue)
    }else barrier(b,points,ground,1.941,true,blue);
  }
  for(const side of [-1,1]){
    const a=xyz(72050,-2+side*6.41),c=xyz(72073,-2+side*6.41);
    barrier(b,[a,c],3.311,1.081);
  }
  b.site(xyz(72050,17.476),PI/2-O.at(72050).h,()=>{
    for(let i=0;i<3;i++){
      const x=-7.293+i*7.519;
      block(b,'wheel-kiosk',x,-.803,0,6.841,3.273,5.975,blue);
      b.panel(x,.924,2.988,5.473,1.274,.064,lake);
      b.box(x,.837,3.283,5.763,.137,.936,white);
      b.roof(x,2.437,0,7.421,2.382,6.417,b.winter?snow:0x387eae,.182);
    }
  },3.301,true);
}


// The regular scattering pass ends at the finish line. Continue the
// forest on the steep slope *behind* the houses, with a low, coarse
// terrain skirt for the sight line outside the normal 540 m tile radius.
function woodedSlope(b){
  if(!b.mats?.tree||!b.world)return;
  const r=b.r;
  const sample=(s,d)=>{
    const {x,z}=r.at(s,d);
    return [x,z,b.world.ground(x,z)];
  };
  const n=40,m=15;
  function row(k){
    const d=-92-k*18.367;
    return Array.from({length:n+1},(_,i)=>{
      const [x,z,h]=sample(71626+i*19.729,d);
      return b.xyz([x,z],h-2.773,true);
    });
  }
  let p=row(0);
  for(let k=1;k<=m;k++){
    const q=row(k);
    for(let i=0;i<n;i++)b.slab(p[i],p[i+1],q[i+1],q[i],b.winter?snow:0x798456,
      [i*3.13,k*3.26,(i+1)*3.13,(k+1)*3.26],'turf');
    p=q;
  }
  for(let i=0;i<2320;i++){
    const s=71657+b.random()*733.13;
    const d=-108.7-b.random()**1.21*233.7;
    // Keep Cheremshanka and the residential yards open.
    if(s<71831&&d>-220||s<71803&&s>71747&&d>-284)continue;
    const [x,z,h]=sample(s,d);
    const density=.71+.159*Math.cos(.047*s)+.157*Math.sin(.109*d+.061*s);
    if(b.random()>density)continue;
    const size=8.91+b.random()*9.468+Math.sin(d*.067)*1.517;
    const idx=[0,3,4,3,4,5,4,4,1][Math.floor(b.random()*9)];
    b.plant([x,z],size,idx,h-(d< -195?2.978:1.074));
  }
  for(const [s,d,count] of [[71678,-51,14],[71706,-117,9],[71792,-77,9],
    [71837,-132,18],[71887,-112,13],[71931,-107,9],[71991,-112,17],
    [72068,-44,7],[72146,-53,8],[72192,-54,11],[72244,-42,9]]){
    for(let i=0;i<count;i++){
      const [x,z,h]=sample(s+22.74*(b.random()-.5),d+13.361*(b.random()-.5));
      b.plant([x,z],6.247+7.396*b.random(),Math.floor(b.random()*6),h-.344);
    }
  }
}


// Summer pavement market seen in the 2026 harbour photographs. The gaps
// between sellers keep every pontoon and the 9.5 m carriageway clear.
function watersideStalls(b){
  const fabric=[0x336d53,0x2698b8,0x404f37,0x8199a7,0xbf7065,0xdaaa66,0xe3e0cf];
  const gifts=[0xb97933,0x945638,0xd7b467,0xd9d3ba,0x4e8daf,0x497e7f,0xa43834,0xbb9365];
  const slat=0x6e5138;
  const item=()=>gifts[Math.floor(b.random()*gifts.length)];
  function shade(i){
    const rim=2.18+.26*b.random(),peak=rim+.58+.227*b.random();
    const radius=1.293+.421*b.random();
    const top=[0,peak,-.118],ring=[];
    for(let k=0;k<8;k++)ring.push([radius*Math.sin(k*PI/4),rim,-.118+radius*Math.cos(k*PI/4)]);
    b.box(0,-.077,-.118,.052,peak+.166,.052,salt);
    for(let k=0;k<8;k++){
      const u=ring[k],v=ring[(k+1)%8];
      const m=i%6===1?fabric[k%6]:i%3===2&&k%2?chalk:fabric[i%7];
      b.face(u,v,top,null,m);
      b.face(top,v,u,null,m,.644);
      b.face(u,[u[0],rim-.112,u[2]],[v[0],rim-.112,v[2]],v,m,.791);
    }
    b.box(0,peak-.033,-.118,.11,.11,.109,silver);
  }
  function table(i,w){
    const cloth=i%2?0x2d5947:0xd9d3be;
    b.box(0,.034,0,w-.111,.739,.807,cloth,.86);
    b.box(0,.763,0,w,.083,.941,cloth);
    const n=7+Math.floor(b.random()*4);
    if(i%3===0){
      b.box(0,1.08,-.315,w-.211,.138,.183,slat);
      for(let j=0;j<n;j++){
        const x=(w-.259)*((j+.5)/n-.5),y=1.149;
        b.turn(x,y,-.301,item(),[[0,.047],[.088,.093],[.18,.071],[.206,0]],4);
        b.box(x,.863,.146,.119+b.random()*.115,.142,.326,item());
      }
      b.panel(0,.297,.412,w-.241,.376,.018,slat);
      b.sign(0,.348,.44,w-.282,.265,'СУВЕНИРЫ','#ece1bf');
    }else if(i%3===1){
      for(let j=0;j<n+2;j++){
        const x=(w-.101)*((j+.5)/(n+2)-.5);
        const z=j%2?.273:-.014;
        b.box(x,.847,z,.227,.042,.236,item());
        b.box(x,.888,z,.196,.046,.202,item());
        b.panel(x,.952,-.241,.203,.232,.021,item());
      }
      b.box(0,.851,-.379,w-.109,.089,.129,woodColor);
    }else{
      const k=4;
      for(let j=0;j<k;j++){
        const x=w*((j+.5)/k-.5);
        b.box(x,.841,.036,w/k-.061,.171,.742,j%2?chalk:woodColor);
        b.box(x,.997,.036,w/k-.124,.027,.61,slat);
        for(let l=0;l<3;l++)b.box(x,1.026,l*.169-.142,w/k-.208,.071,.138,item());
      }
    }
  }
  const woodColor=0x7d522a;
  for(let i=0;i<10;i++){
    const first=71827.256+i*14.279;
    for(let j=0;j<(i%3===0?3:2);j++){
      if(b.winter&&j!==0)continue;
      const s=first+(j===0?-5.095:j===1?4.141:-1.6)+.381*b.random();
      const d=(j===1?14.16:8.819)+(b.random()-.5)*1.038;
      const p=b.r.at(s,d),yaw=PI*1.5-p.h+(b.random()-.5)*.064;
      const w=2.429+.447*b.random(),height=3.317;
      b.site([p.x,p.z],yaw,()=>{
        table(i+j,w);
        if(!b.winter&&(i+j)%4!==2)shade(i+2*j);
        if(i%4===0){
          block(b,'market-crate',-w/2-.224,-.083,-.114,.378,.548,.459,slat);
          b.box(-w/2-.224,.433,-.114,.341,.036,.41,woodColor);
        }
      },height,true);
      b.shared?.solid?.contact?.box(p.x,height,p.z,-yaw,w,.841,1.147,'market');
    }
    if(i%3===0){
      const p=b.r.at(first+5.661,8.243);
      b.plant([p.x,p.z],5.443+b.random()*2.618,i===6?3:2,3.271);
      b.site([p.x,p.z],PI/2-p.h,()=>{
        block(b,'market-planter',0,-.045,0,1.253,.411,1.239,0x827464);
        b.box(0,.361,0,1.159,.053,1.147,b.winter?snow:0x544e36);
      },3.31,true);
    }
  }
}
export function harbourDistrict(b){
  rows(b);podkova(b);vera(b);strand(b);landing(b);woodedSlope(b);watersideStalls(b);
}

