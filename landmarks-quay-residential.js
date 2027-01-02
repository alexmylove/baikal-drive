// The long five-storey block at the east corner of the cathedral enclosure.
// Red rustication covers two floors. The centre has paired residential
// entrances, with the larger arched storefront openings towards each end.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const red=0xd58670,redLine=0xb76f5f,wall=0xf1ce77,light=0xfbe9bc;
const amber=0xe5ac4e,crown=0xf8e3ae,shade=0xae7438,stone=0x5d5447;
const cream=0xfff8e9,silver=sheet(0xafb6b5),oxide=sheet(0x75463b);
const black=0x392c2b;

function cornice(b,w,h,near){
  for(const [a,t,d,m] of [[.42,.098,.091,stone],[7.176,.083,.061,shade],
    [7.258,.199,.186,amber],[7.441,.086,.223,crown],
    [14.13,.124,.196,amber],[14.249,.106,.236,crown],
    [h-.978,.091,.131,amber],[h-.574,.163,.436,crown],
    [h-.321,.229,.525,amber],[h-.094,.113,.725,crown],
    [h+.031,.098,.767,b.winter?snow:oxide]]){
    b.panel(0,a,-.024,w+d*1.014,t,d,m);
  }
  if(near){
    const n=Math.max(2,Math.round(w/.802));
    for(let k=0;k<n;k++)b.panel((w-.142)*((k+.5)/n-.5),h-.932,.101,.317,.37,.352,crown);
  }
}

function tallBay(b,x,w=3.325){
  for(const s of sides){
    const u=x+s*(w/2-.246);
    b.panel(u,7.303,.087,.443,6.937,.194,amber);
    b.panel(u,7.815,.278,.297,5.866,.067,light,.918);
    b.panel(u,13.778,.078,.652,.254,.359,crown);
    b.panel(u,14.032,.121,.821,.166,.369,amber);
    b.panel(u,7.212,.194,.713,.521,.219,amber);
    b.panel(u,7.71,.174,.724,.191,.286,crown);
    b.panel(u,6.545,.095,.688,.633,.31,crown);
    b.panel(u,6.822,.122,.81,.19,.317,cream);
  }
  b.panel(x,14.162,.121,w+.514,.237,.328,shade);
  b.panel(x,14.396,.117,w+.534,.124,.483,crown);
  for(const s of sides)b.panel(x+s*.531,14.562,.171,.893,.213,.396,crown);
  b.panel(x,13.622,.115,w-.551,.098,.222,crown);
  b.panel(x,14.813,.139,w+.346,.16,.426,amber);
}
function porch(b,x){
  b.panel(x,.229,.065,1.861,3.319,.136,cream);
  b.arch(x,3.508,.209,0,.933,.139,cream,8,.343);
  b.panel(x,.251,.205,1.716,2.526,.116,0x71463c);
  b.panel(x,.43,.328,1.572,2.224,.037,black);
  b.panel(x,.453,.369,.073,2.22,.041,oxide);
  b.panel(x,2.811,.214,.773,.312,.063,redLine);
  for(const s of sides)b.panel(x+s*.413,.509,.384,.715,1.864,.024,0x563e39);
  b.panel(x-.976,1.338,.093,.173,.319,.121,iron);
  b.steps(x,.031,.227,1.966,.369,3);
}

function store(b,x,w){
  b.panel(x,.585,.045,w+.382,3.027,.149,cream);
  b.arch(x,3.566,.202,0,w/2+.189,.125,cream,8,.253);
  b.panel(x,.727,.214,w,2.473,.094,0x595151);
  b.panel(x,.867,.324,w-.182,2.256,.033,glass(0x39464d));
  b.panel(x,.846,.381,.066,2.316,.015,0x8c9493);
  b.panel(x,1.014,.378,w-.184,.064,.027,0x878e8d);
  b.panel(x,3.257,.325,w+.149,.078,.094,0xd4caba);
  for(const sign of sides)b.panel(x+sign*(w*.5-.088),.888,.352,.053,2.241,.03,0xb7bbb4);
  b.panel(x,2.675,.383,w,.068,.025,0x777e7a);
  b.panel(x,.598,.17,w+.249,.134,.298,putty);
  b.panel(x,3.204,.197,w+.079,.124,.149,cream);
}

function upperWindow(b,x,y,isSide=false){
  const w=isSide?1.32:1.415;
  b.pane(x,y,.067,w,1.703,{frame:cream,lintel:0,sill:false,detail:true});
  b.panel(x,y+1.653,.099,w+.083,.119,.043,light,.804);
  // Light frames across the full rhythm of the upper floors.
  b.panel(x,y+1.158,.128,w-.104,.039,.041,cream);
  b.panel(x,y+.067,.134,.042,1.541,.032,cream);
  b.panel(x,y-.092,.031,w+.129,.107,.194,b.winter?snow:silver);
}

export function ochreHouse(b,id){
  const height=18.566;
  b.shell(id,height,wall,{skirt:.41,stone,roof:silver,lift:.019},(i,w,h)=>{
    const main=i===5,side=i===4||i===6,near=main||side;
    b.panel(0,.448,.007,w,6.773,.019,red);
    if(near)b.grid(w,.447,6.733,.029,1.733,.422,redLine,.024);
    cornice(b,w,h,near);
    if(main){
      b.roof(0,h,-8.011,w+.216,1.412,16.688,b.winter?snow:silver,w-12.431);
      b.pad(0,.081,1.894,w+1.624,4.047,0xcac1b2);
      for(let j=0;j<9;j++){
        const x=(j-4)*6.91;
        b.box(x,h+.735,-4.417,1.058,1.411,.781,light);
        b.box(x,h+2.134,-4.417,1.19,.11,.953,b.winter?snow:iron);
      }
      for(let j=0;j<4;j++){
        const x=-17.38+j*12.438;
        b.rod([x,h+.901,-8.212],[x,h+3.156,-8.212],.037,iron,4);
        b.rod([x-.832,h+3.078,-8.212],[x+.843,h+3.078,-8.212],.026,iron,4);
      }
      for(const x of [-23.38,-7.75,7.75,23.38])tallBay(b,x,3.65);
      const n=20;
      for(let j=0;j<n;j++){
        const x=(j-9.5)*3.103;
        for(let f=0;f<3;f++)upperWindow(b,x,8.243+3.239*f);
        b.pane(x,4.551,.077,1.429,1.809,{frame:chalk,lintel:0,detail:false});
        b.panel(x,5.761,.143,1.35,.043,.036,cream);
        b.panel(x,4.583,.139,.043,1.71,.033,cream);
        b.panel(x,4.46,.092,1.565,.079,.139,b.winter?snow:silver);
        if(j===7||j===12)porch(b,x);
        else if(j<6||j>13)store(b,x,2.15);
        else{
          b.pane(x,1.459,.094,1.321,1.698,{frame:chalk,lintel:0,detail:true});
          b.panel(x,3.158,.106,1.443,.101,.109,stone);
        }
      }
      for(const x of [-32.479,-20.221,19.96,32.314])b.pipe(x,h-.151,.317,zinc,.31);
      // Light wear in the paint is concentrated on the sheltered centre.
      for(let j=0;j<63;j++){
        const x=(b.random()-.5)*8.917,y=.583+b.random()*.536,ww=.031+b.random()*.161;
        b.face([x,y,.056],[x+ww,y-.026,.055],[x+ww*1.29,y+.088,.055],[x+.029,y+.117,.055],0xb58a6f,.63+b.random()*.31);
      }
      // Small worn patches at the exposed foot of the salmon-coloured
      // lower facade. Keep sign text and the existing openings untouched.
      for(let j=0;j<21;j++){
        const x=(j-10)*3.103,y=.73+.143*(j%4),w=.115+((j*7)%5)*.064;
        if(j===3||j===8||j===12||j===17)continue;
        b.face([x-w,y,.069],[x+.053,y-.059,.069],[x+w*.49,y+.093,.069],[x-.048,y+.141,.069],0xb6967a,.913)
      }
      b.address(31.87,3.512,.08,'НИЖНЯЯ НАБЕРЕЖНАЯ','2');
      return;
    }
    if(side){
      b.pad(0,.019,.746,w+.066,1.523,0xc1bcb3);
      for(let j=0;j<5;j++){
        const x=(j-2)*3.013;
        for(let f=0;f<3;f++)upperWindow(b,x,8.247+3.241*f,true);
        b.pane(x,4.551,.077,1.395,1.865,{frame:chalk,lintel:0,sill:true});
        if(j===2)porch(b,x);
        else store(b,x,1.902);
      }
      for(const s of sides)b.pipe(s*7.776,h-.153,.304,oxide);
      return;
    }
    if(w<6.982)return;
    const n=Math.max(2,Math.round(w/3.511));
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      for(let f=0;f<5;f++){
        b.pane(x,1.161+f*3.431,.079,1.351,1.742,{frame:chalk,lintel:0,sill:false,detail:false});
        if(j%4===2&&f>0){
          b.panel(x,.916+f*3.431,.041,2.124,.18,1.12,stone);
          b.panel(x,1.09+f*3.431,1.138,2.1,.795,.039,0xbfb1a5);
        }
      }
    }
  });
}

// L-shaped grey corner on Surikova St. The road side is the restrained
// rendered facade. Recessed circulation and glazed bays face the courtyard.
export function surikova(b,id){
  const grey=0xa7a6a1,concrete=0x767671,dark=0x666863,roof=b.winter?snow:sheet(0x52735f);
  b.shell(id,15.804,grey,{stone:concrete,skirt:.824,roof,lift:-.076},(i,w,h)=>{
    const main=i===1,front=main||i===2,rear=i===3||i===4;
    b.panel(0,h-.454,.007,w,.313,.067,0xb9b7ac);
    b.panel(0,h-.144,.02,w,.157,.274,roof);
    b.grid(w,.787,h-.807,.014,3.349,2.973,0x8c8e8a,.032);
    if(front){
      // Low-contrast casting joints, rain streaks and isolated local repairs.
      // Use a local pattern so that the original window colours remain fixed.
      const n=Math.round(w/3.349),unit=w/n;
      for(let j=0;j<n;j++){
        const axis=unit*(j+.5-n/2);
        for(let k=0;k<5;k++){
          const y=.836+k*2.99;
          b.panel(axis,y,.004,unit-.055,2.927,0,grey,.949+.016*((j*7+k*3)%6));
          if((j+2*k)%3===1){
            const x=axis+unit*.419;
            b.panel(x,y+.194,.009,.087,.234+.056*(j%4),0,0x93948e,.962);
            b.panel(x-.137,y+.236,.009,.157,.128,0,0x999891,.982)
          }
        }
      }
    }
    if(main){
      // 2026 pano at the Surikova/Lenina junction: the four-storey
      // dark banner is on the long street wall, just beyond the
      // corner, not on the short end wall. Original generic plumbing
      // pictogram; do not copy the advertiser's art or claims.
      const x=-w*.5+3.03,y=3.15,width=4.35,height=10.6;
      b.panel(x,y,.209,width,height,.075,0x535f64);
      b.panel(x,y+.08,.289,width-.16,height-.16,.009,0x303f50);
      for(const k of sides){
        b.panel(x+k*(width*.5-.043),y-.052,.265,.086,height+.098,.041,zinc);
        for(let j=0;j<5;j++)b.panel(x+k*(width*.5+.047),y+.231+j*2.04,.008,.156,.095,.257,iron)
      }
      for(const k of [y-.018,y+height-.054])b.panel(x,k,.268,width+.148,.08,.041,zinc);
      // Large understated geometric motif, unlike the photographed ad.
      const z=.301,light=0x9ca8ae,dull=0x76868e;
      const path=[[x-.79,y+4.4],[x-.79,y+7.16],[x-.55,y+7.72],[x,y+7.91],[x+.66,y+7.75],[x+.87,y+7.36],[x+.87,y+6.84]];
      for(let j=1;j<path.length;j++)b.strip(...path[j-1],...path[j],z,.15,0,light);
      b.panel(x-.79,y+4.24,z,.77,.14,0,dull);
      b.panel(x+.87,y+6.65,z,.46,.17,0,light);
      for(const k of [-.11,.11])b.strip(x+.87+k,y+6.54,x+.87+k,y+5.95,z,.039,0,dull);
      b.panel(x,y+3.45,z,2.38,.038,0,dull);
      b.panel(x,y+1.66,z,2.91,.067,0,0x7d8992);
      b.panel(x,y+1.39,z,2.39,.047,0,0x687987)
    }
    if(main){
      b.roof(0,h,-8.311,w+.537,1.596,16.98,roof,w-11.944);
      for(let j=0;j<7;j++){
        const x=(j-3)*7.768;
        b.box(x,h+.61,-6.589,1.098,1.644,.996,0xbfb8ab);
        b.box(x,h+2.217,-6.589,1.224,.126,1.21,b.winter?snow:zinc);
        if(j%2){
          b.rod([x-.856,h+.287,-4.631],[x-.856,h+4.421,-4.631],.044,iron,4);
          b.rod([x-1.773,h+4.362,-4.631],[x,h+4.362,-4.631],.033,iron,4);
        }
      }
      b.address(-w*.5+1.178,2.873,.186,'СУРИКОВА','26');
      b.pad(0,-.015,.718,w,.981,0xaaa799);
    }
    if(i===6)b.roof(0,h,-7.489,w+.509,1.462,15.448,roof,w-12.212);
    const n=main?18:i===2?4:Math.max(3,Math.round(w/3.263));
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5),entry=main&&j%6===4;
      if(entry){
        b.panel(x,.842,.027,2.941,14.479,0,dark);
        b.panel(x,.126,.041,1.193,2.216,.099,iron);
        b.panel(x,.222,.153,1.033,1.999,.019,0x363e41);
        b.panel(x,2.401,.062,2.063,.128,1.114,b.winter?snow:sheet(0x585f5f));
        for(let f=0;f<5;f++)b.pane(x,3.441+f*2.636,.083,1.307,.878,
          {panes:2,frame:chalk,lintel:0,sill:false,detail:false});
        b.steps(x,-.319,.219,1.982,.536,3);
        continue;
      }
      const wide=(j%6===2||j%6===5),width=wide?2.104:1.482;
      for(let f=0;f<5;f++){
        const y=1.383+f*2.893;
        if(i===2&&(j===0||j===3))continue;
        b.pane(x,y,.043,width,1.446,{panes:wide?3:2,frame:b.random()<.783?0xf0f0ec:0xac9f87,
          lintel:0,detail:front,sill:front});
        if(rear&&f>0&&j%3===2){
          b.panel(x,y-.385,.046,2.811,.146,1.032,concrete);
          b.panel(x,y-.247,1.009,2.817,.866,.067,b.random()<.51?putty:0x9b6951);
          if(b.random()<.68)b.pane(x,y+.614,1.026,2.767,1.658,{panes:4,lintel:0,sill:false,detail:false});
        }
      }
      if(front&&j%3===2)b.panel(x,.292,.069,.657,.21,.023,deep);
    }
    if(front){
      for(const s of sides)b.pipe(s*(w/2-.277),h-.207,.234,zinc,.166);
      for(let j=0;j<Math.floor(w/7);j++)b.panel((b.random()-.5)*w,.163,.028,.231+b.random()*.55,.157,.013,0x847d73);
    }
  });
}

// Merchant Sizykh house, Surikova 24. Contemporary photograph (IrCity, May
// 2024) and the Taltsy museum view agree on the eight bays and blind sixth.
// Original geometry; no photographs or map imagery are sampled into materials.
export function sizykh(b,id){
  const plum=0x817d87, stucco=0xc89b89, upper=0xddb9aa,
    trim=0xe7ded2, shadow=0x99908a, plinth=0x49484a,
    slate=b.winter?snow:sheet(0x70695e);
  b.shell(id,9.12,stucco,{skirt:.42,stone:plinth,roof:slate},(edge,w,h)=>{
    const main=edge===3, side=edge===4;
    b.panel(0,4.52,.012,w,4.49,0,upper);
    b.panel(0,4.55,.026,w,.76,0,plum);
    b.panel(0,4.49,.014,w,.112,.080,trim);
    b.panel(0,5.28,.021,w,.105,.087,trim);
    b.panel(0,h-.19,.008,w,.174,.144,trim);
    if(!main&&!side)return; // service-side projections keep their simple shell
    if(main){
      b.roof(0,h,-5.30,w+.24,1.10,10.81,slate,w-6.1);
      const n=Math.floor(w/.37);
      for(let j=0;j<n;j++)
        b.panel(w*((j+.5)/n-.5),h-.275,.034,.151,.093,.083,shadow);
      b.panel(0,1.91,.039,w,.085,.064,trim);
    }
    const bays=main?8:2;
    for(let i=0;i<bays;i++){
      const x=main ? w*((i+.52)/8-.5) : w*(i===0?-.31:.31);
      // Front faces +local Z; +local X is right as viewed from the street.
      const infill=main&&i===5;
      for(let floor=0;floor<2;floor++){
        if(side&&floor===0)continue;
        const y=floor?5.39:2.00,wh=floor?2.45:1.75,ww=floor?1.13:1.22;
        for(const s of [-1,1])b.panel(x+s*(ww/2+.065),y-.036,.052,.134,wh+.044,.071,trim);
        b.panel(x,y-.05,.054,ww+.25,.090,.085,trim);
        b.arch(x,y+wh,.162,ww/2,ww/2+.137,.061,trim,8,.35);
        if(!infill){
          b.pane(x,y,.082,ww,wh,{frame:trim,panes:2,lintel:.67,detail:false,sill:false});
          b.arch(x,y+wh,.099,0,ww/2,0,glass(0x64737a),6,.32);
        }else{
          b.panel(x,y,.08,ww,wh,0,floor?upper:stucco);
          b.arch(x,y+wh,.083,0,ww/2,0,floor?upper:stucco,6,.35);
        }
        if(floor) b.arch(x,y+wh+.25,.193,ww*.52,ww*.74,.089,trim,9,.36);
        else if(main){
          for(const s of [-1,1])b.arch(x+s*.29,y+wh+.175,.155,.102,.164,.035,trim,5,.80);
        }
      }
      if(main){
        b.panel(x,4.66,.04,1.19,.47,.045,trim);
        b.panel(x,4.724,.094,1.01,.332,0,plum);
        if(i===0)for(const s of [-1,1])b.panel(x+s*.675,.45,.047,.115,1.48,.065,trim);
      }
    }
    if(main){
      b.panel(-w/2+.37,3.10,.089,.37,.398,.035,0x354e6c);
      b.sign(-w/2+.37,3.13,.128,.3,.28,'24','#eeeeea','','Arial',.78);
    }
  });
}
// Surikova 22; the photographed late timber dwelling beside the Ogla(d)in
// courtyard. This is NOT a reconstruction of either listed 22a/22b monument.
// IrCity (26 July 2021), labelled photo of no.22: pale horizontal timber,
// dark carved window heads, blue-grey pilasters, vertical boards on plinth.
// As the hidden ends are not documented, keep their treatment inexpensive.
export function surikovaTimber22(b,id){
  const pale=0x9e9889,beam=0x6a6b6d,base=0x5c5548,
    trim=0x797879, sash=0xc4c7bd, shadow=0x514b43,
    roof=b.winter?snow:sheet(0x747775);
  const height=7.20;
  b.shell(id,height,pale,{skirt:.94,stone:base,roof},(edge,w,h)=>{
    const main=edge===3, sides22=edge===2||edge===6,
      detail=main||sides22;
    if(w<.04)return;
    // The overlap of the bevelled boarding is a thin strip, not a row of logs.
    // These simple quads use the shared Quay masonry batch and existing LOD.
    if(detail){
      const step=.188;
      for(let y=.98,i=0;y<h-.41;y+=step,i++){
        b.panel(0,y,.006,w,.025,0,shadow,.69+.13*(i%3));
        b.panel(0,y+.024,.012,w,.052,0,pale,.82+.16*((i*5+2)%7)/6);
      }
      const n=Math.max(2,Math.round(w/.20));
      for(let i=0;i<n;i++)b.panel((i+.5-n/2)*w/n,.29,.020,.013,.64,0,shadow);
    }
    b.panel(0,.18,.018,w,.112,.075,beam);
    b.panel(0,.922,.025,w,.092,.10,beam);
    b.panel(0,h-.43,.012,w,.140,.106,beam);
    b.panel(0,h-.22,-.01,w+.20,.17,.28,beam);
    b.panel(0,h-.052,-.015,w+.2,.10,.41,b.winter?snow:roof);
    for(const k of [-1,1]){
      const x=k*(w*.5-.105);
      b.panel(x,.245,.031,.195,h-.38,.071,beam,1.04);
      b.panel(x,3.54,.054,.21,.139,.028,shadow);
    }
    if(!detail)return;
    // Relief beneath the eave: spaced cut-out rhythm inferred from the
    // photograph, without reproducing a protected pattern or photo texture.
    const n=Math.max(2,Math.floor(w/.34));
    for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)*w/n;
      b.panel(x,h-.557,.124,.16,.12,.034,beam);
      b.face([x-.078,h-.528,.166],[x+.078,h-.528,.166],[x,h-.639,.166],null,beam);
    }
    const bays=main?4:edge===2?6:2;
    for(let k=0;k<bays;k++){
      const x=w*((k+.5)/bays-.5), ww=main?1.06:1.04;
      for(let floor=0;floor<2;floor++){
        const y=floor?4.04:1.24,wh=floor?1.99:1.77;
        b.panel(x,y-.05,.043,ww+.44,wh+.1,.098,trim);
        b.pane(x,y,.147,ww,wh,{frame:sash,panes:2,lintel:.66,detail:false,sill:false});
        b.panel(x,y-.095,.093,ww+.34,.119,.133,trim);
        b.panel(x,y+wh+.016,.092,ww+.34,.12,.12,trim);
        for(const s of [-1,1]) {
          b.panel(x+s*(ww/2+.11),y,.101,.14,wh,.06,trim);
          b.panel(x+s*(ww/2+.13),y+wh-.048,.12,.18,.29,.08,beam);
        }
        // Projecting pitched cornice, lighter along its upper rails.
        const zz=.224,top=y+wh+.14,half=(ww+.41)*.5;
        b.face([x-half,top,zz],[x+half,top,zz],[x,top+.25,zz],null,beam);
        b.strip(x-half-.035,top+.017,x,top+.291,zz+.015,.059,.055,trim);
        b.strip(x,top+.291,x+half+.035,top+.017,zz+.015,.059,.055,trim);
      }
    }
    if(main){
      // Low hipped roof on the street core; the two rear wings are separate
      // rectangles placed within the irregular surveyed footprint.
      b.roof(0,h,-4.99,w+.15,1.43,10.17,roof,Math.max(1,w-5.45));
      b.at(3.88,h,-15.60,PI/2,()=>b.roof(0,0,0,11.38,1.23,6.42,roof,4.90));
      b.roof(-8.04,h-.03,-5.06,2.0,.43,6.13,roof,.45);
      b.sign(-w*.50+.51,2.82,.095,.35,.27,'22','#ece9df','#3c5a73','Arial',.75);
    }
  });
}
