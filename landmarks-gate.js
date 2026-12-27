import {Builder, PI, sides, sheet, glass, metal, snow} from './landmarks-masonry.js';

// Lower Embankment. The ceremonial opening is genuinely vaulted: the reveal,
// ceiling, entrances and two rows of Doric columns can all be seen in profile.
export function makeGate(winter) {
  const b=new Builder(winter);
  const ochre=0xf5c777, plaster=0xfffbef, shadow=0x9d8160, redstone=0xaf7260;
  const roof=sheet(0x244b44), flashing=sheet(0x303935), wood=0x533627;
  const window=glass(0x345054), pane=glass(0x47655d);
  const CAP=winter?snow:roof;
  function trim(x,y,z,w,h,d,m=plaster,shade=1) { b.box(x,y,z,w,h,d,m,shade); }
  function frame(x,y,z,w,h,nx,ny) {
    b.panel(x,y-.05,z,w+.14,h+.1,.036,shadow,.65);
    b.panel(x,y,z+.04,w,h,.018,window);
    for(const s of sides)b.panel(x+s*(w*.5+.089),y-.04,z,.176,h+.09,.155,plaster);
    b.panel(x,y+h,z,w+.36,.18,.16,plaster);
    b.panel(x,y-.09,z,w+.46,.115,.23,plaster);
    for(let i=0;i<ny;i++)for(let j=0;j<nx;j++)
      if((j+3*i)%4===0)b.panel(x-w*.5+(j+.5)*w/nx,y+i*h/ny,z+.062,w/nx,h/ny,0,pane);
    for(let i=0;i<=nx;i++)b.panel(x+(i/nx-.5)*w,y,z+.073,.049,h,.022,wood);
    for(let i=0;i<=ny;i++)b.panel(x,y+h*i/ny-.022,z+.077,w,.045,.02,wood);
  }
  function column(x) {
    trim(x,3.34,2.93,1.05,.39,1.04);
    trim(x,3.73,2.93,.99,.094,.98);
    b.turn(x,0,2.93,plaster,[
      [3.81,.49],[3.92,.49],[3.98,.439],[6.06,.431],[10.61,.369],
      [10.63,.405],[10.69,.418],[10.73,.455],[10.81,.455],[10.83,.401],
      [10.95,.401],[11,.489],[11.051,.489],[11.061,.446],[11.132,.491],
      [11.147,.535],[11.206,.535],[11.217,.492],[11.285,.548],[11.301,.581],[11.37,.581]
    ],20,true);
    trim(x,11.37,2.93,1.21,.11,1.15);
    trim(x,11.48,2.93,1.26,.105,1.2);
    trim(x,3.39,3.53,.39,.11,.14,flashing);
    trim(x,3.40,3.608,.32,.067,.017,0x93989b);
  }
  function metopes(width,z,count) {
    for(let k=0;k<count;k++){
      const x=width*((k+.5)/count-.5);
      b.panel(x,11.98,z,.48,.45,.037,plaster);
      if(k%2===0){
        b.panel(x,12.01,z+.04,.351,.38,0,0xc0ad8e);
        for(let l=-1;l<=1;l++)b.panel(x+l*.135,12.027,z+.043,.059,.36,.065,plaster);
      }else{
        b.panel(x,12.03,z+.04,.373,.338,0,0xd1bb93);
        for(let j=0;j<4;j++) {
          const co=Math.cos(j*PI/4)*.154,si=Math.sin(j*PI/4)*.154;
          b.strip(x-co,12.199-si,x+co,12.199+si,z+.048,.076,.034,plaster);
        }
      }
      b.panel(x,12.585,z,.427,.094,.115,plaster);
    }
  }
  function gable(w,y,h,z,fill,ridge) {
    b.face([-w/2,y,z],[w/2,y,z],[0,y+h,z],null,fill);
    for(const s of sides){
      const x=s*w/2;
      b.strip(0,y+h,x,y,z-.02,.278,.23,plaster);
      b.strip(0,y+h+.13,x,y+.13,z+.02,.078,.265,ridge);
      for(let j=0;j<8;j++){
        const d=(j+.5)/8;
        b.strip(x*(d-.032),y+h*(1-d+.032)-.17,x*(d+.032),y+h*(1-d-.032)-.17,z,.105,.1,plaster);
      }
    }
  }
  // The small date is raised lettering, built from strokes at the scale of the attic.
  function date(x,word) {
    const glyph={
      '1':[[.07,.75,.49,1,.49,0],[.14,0,.92,0]],
      '8':[[.28,.5,0,.7,0,.88,.18,1,.81,1,1,.88,1,.7,.72,.5,1,.3,1,.115,.82,0,.18,0,0,.115,0,.3,.28,.5,.72,.5]],
      'Г':[[0,0,0,1,1,1,1,.79]],
      'О':[[0,.2,0,.81,.21,1,.78,1,1,.81,1,.2,.77,0,.23,0,0,.2]],
      'Д':[[0,-.14,0,0,1,0,1,-.14],[.1,0,.28,1,.84,1,.84,0]],
      'А':[[0,0,.5,1,1,0],[.23,.36,.77,.36]]
    };
    for(let j=0;j<word.length;j++){
      const a=x+(j-word.length*.5)*.352;
      for(const path of glyph[word[j]])for(let k=2;k<path.length;k+=2)
        b.strip(a+path[k-2]*.243,14.78+path[k-1]*.45,a+path[k]*.243,14.78+path[k+1]*.45,2.568,.049,.043,plaster);
    }
  }
  for(const s of sides){
    const x=5.455*s;
    trim(x,-.37,0,5.75,1.40,6.34,redstone);
    trim(x,1.03,0,5.86,.13,6.46);
    trim(x,1.16,0,5.74,1.78,6.32,ochre);
    trim(x,2.94,0,5.82,.094,6.46);
    trim(x,3.034,0,5.99,.127,6.62);
    trim(x,3.161,0,6.075,.18,6.78);
    trim(x,3.341,0,5.578,8.26,5.32,ochre);
    trim(x,7.53,0,5.662,.074,5.41,shadow);
    trim(x,7.604,0,5.78,.142,5.57);
    trim(x,7.746,0,5.86,.186,5.68);
    b.at(s*2.581,0,0,-s*PI/2,()=>{
      b.panel(0,.01,0,1.56,2.58,.08,plaster);
      b.panel(0,0,.085,1.31,2.43,.04,0x3b2921);
      for(let j=0;j<3;j++)
        b.panel(0,.13+j*.77,.13,1.075,.62,.042,0x483227);
      b.panel(.46,1.08,.17,.065,.285,.051,metal(0xa7885d));
    });
    b.at(8.244*s,0,0,s*PI/2,()=>{
      frame(0,4.07,0,1.20,1.895,3,6);
      frame(0,8.365,0,1.102,1.87,3,6);
      for(const a of sides)for(let k=0;k<6;k++)b.panel(a*1.715,3.767+k*.665,0,1.79,.289,.091,plaster);
      b.panel(0,6.133,0,1.60,.197,.09,plaster);
      b.arch(0,6.275,.109,0,.761,.101,plaster,12,.87);
      frame(0,1.26,.087,1.106,1.04,3,3);
      metopes(5.90,.185,6);
    });
  }
  b.vault(0,7.926,2.66,2.667,11.6,5.32,ochre,32);
  trim(0,11.28,0,16.56,.156,5.65);
  trim(0,11.54,0,16.92,.305,6.56);
  trim(0,11.845,0,17.04,.127,6.68);
  trim(0,11.972,0,16.856,.477,6.49,ochre);
  trim(0,12.449,0,17.20,.135,6.88);
  trim(0,12.584,0,17.384,.088,7.02);
  trim(0,12.672,0,17.816,.194,7.22);
  trim(0,12.866,0,17.934,.109,7.34,CAP);
  trim(0,12.975,0,16.32,.427,5.80,ochre);
  trim(0,13.403,0,16.65,.123,6.064);
  trim(0,13.526,0,15.123,.737,5.003,ochre);
  trim(0,14.263,0,15.647,.122,5.379);
  trim(0,14.385,0,15.742,.074,5.402,CAP);
  trim(0,14.46,0,12.791,2.044,5.13,ochre);
  trim(0,16.51,0,12.99,.144,5.357);
  for(const s of sides)b.at(0,0,0,s===1?0:PI,()=>{
    b.face([-6.61,16.692,-2.712],[-6.61,16.692,2.712],[0,18.922,2.712],[0,18.922,-2.712],CAP);
    b.face([-6.61,16.692,2.712],[-6.61,16.692,-2.712],[0,18.922,-2.712],[0,18.922,2.712],flashing,.57);
    b.face([-6.61,16.692,-2.712],[6.61,16.692,-2.712],[6.61,16.692,2.712],[-6.61,16.692,2.712],plaster,.73);
    for(let i=-5;i<=5;i++)
      b.rod([-6.598,16.715,i*.474],[0,18.945,i*.474],.024,CAP,4);
    b.at(6.392,0,0,PI/2,()=>{
      b.panel(0,15.46,0,5.175,.161,.152,plaster);
      b.panel(0,16.193,0,5.28,.112,.187,plaster);
      for(let j=-2;j<=2;j++)b.panel(j*1.082,15.616,0,.37,.904,.102,plaster);
    });
  });
  for(const s of sides)b.at(0,0,0,s===1?0:PI,()=>{
    b.arch(0,7.926,2.719,2.667,2.855,.055,plaster,32);
    b.arch(0,7.926,2.745,2.868,2.936,.079,plaster,32);
    b.face([-.16,10.492,3.28],[.16,10.492,3.28],[.295,11.54,3.28],[-.295,11.54,3.28],plaster);
    b.face([-.16,10.492,2.661],[.16,10.492,2.661],[.16,10.492,3.28],[-.16,10.492,3.28],plaster,.72);
    for(const t of sides){
      const x=5.455*t;
      const z1=t===1?3.28:2.66,z2=t===1?2.66:3.28;
      b.face([t*.16,10.492,z1],[t*.16,10.492,z2],[t*.295,11.54,z2],[t*.295,11.54,z1],plaster,.84);
      frame(x,1.26,3.161,1.12,1.014,3,3);
      b.panel(x,2.44,3.161,1.27,.42,.072,plaster);
      b.panel(x,2.44,3.249,.14,.42,.047,ochre);
      if(s===1)b.panel(x-1.771*t,2.035,3.169,.695,.442,.065,metal(0x604633));
      frame(x,3.984,2.664,1.18,2.0,3,6);
      frame(x,8.351,2.664,1.089,1.94,3,6);
      b.panel(x,8.011,2.665,1.748,.253,.22,plaster);
      b.panel(x,6.171,2.664,1.478,.209,.131,plaster);
      b.arch(x,6.405,2.726,0,.697,.065,plaster,14,.91);
      b.strip(x,7.04,x,7.563,2.664,.157,.082,plaster);
      for(const a of sides){
        for(let i=0;i<6;i++)b.panel(x+a*1.708,3.792+i*.655,2.669,1.741,.3,.117,plaster);
        column(x+a*1.994);
      }
      b.face([x-1.463,3.367,3.394],[x+1.463,3.367,3.394],[x+1.463,3.842,2.675],[x-1.463,3.842,2.675],CAP);
      for(let j=-3;j<=3;j++)b.rod([x+j*.424,3.38,3.395],[x+j*.424,3.858,2.675],.023,flashing,4);
      b.panel(x,14.586,2.57,2.697,1.073,.028,ochre,.87);
      for(let i=0;i<10;i++){
        const cx=t*(3.92+i*.327);
        b.turn(cx,13.54,2.644,plaster,[[0,.093],[.096,.093],[.261,.059],[.412,.108],[.577,.069],[.716,.118]],8,true);
      }
      for(const cx of [3.458,7.226])b.panel(t*cx,13.52,2.481,.566,.756,.32,plaster);
      b.panel(t*4.478,15.584,2.498,3.983,.139,.31,plaster);
      for(let k=0;k<4;k++){
        const cx=t*(3.064+k*.971);
        b.turn(cx,15.691,2.674,plaster,[[0,.099],[.354,.238],[.52,.251],[.652,.158],[.755,.093],[.801,.191],[.842,.174],[.91,0]],10,true);
      }
      b.panel(t*4.592,16.603,2.502,3.852,.148,.351,plaster);
    }
    metopes(15.926,3.249,15);
    b.arch(0,13.542,2.64,0,2.918,.084,pane,28);
    b.arch(0,13.542,2.79,2.898,3.097,.178,plaster,28);
    for(let j=-7;j<=7;j++){
      const x=j*.39;
      b.panel(x,13.552,2.664,.062,Math.sqrt(2.92*2.92-x*x),.053,wood);
    }
    for(let j=1;j<=7;j++){
      const h=j*.383;
      b.panel(0,13.542+h,2.666,2*Math.sqrt(2.92*2.92-h*h),.068,.052,wood);
    }
    for(const t of sides)b.panel(t*1.036,13.544,2.717,.292,2.755,.171,plaster);
    b.panel(0,16.393,2.722,.361,.498,.094,plaster);
    gable(12.957,16.664,2.157,2.680,ochre,CAP);
    for(let j=-6;j<=6;j++){
      const x=j*.934;
      b.panel(x,16.726,2.70,.362,1.969-Math.abs(x)*.333,.156,plaster);
    }
    b.panel(0,16.678,2.741,12.92,.106,.157,plaster);
    date(-4.84,'1811');
    date(4.84,'ГОДА');
    gable(10.21,12.849,1.841,3.568,ochre,CAP);
    for(const sign of sides){
      const z0=sign>0?3.78:2.53,z1=sign>0?2.53:3.78;
      b.face([0,14.861,z0],[sign*5.16,12.999,z0],[sign*5.16,12.999,z1],[0,14.861,z1],CAP);
    }
    b.panel(0,12.791,3.536,10.198,.161,.247,plaster);
    for(const t of sides){
      for(let j=0;j<3;j++){
        const offset=j*.117;
        b.strip(t*.103,14.119-offset,t*.518,13.292-offset,3.603,.078,.093,plaster);
        b.strip(t*.509,13.292-offset,t*1.523,13.239-offset,3.608,.094,.119,plaster);
      }
      for(let j=0;j<7;j++){
        const u=.202-j*.012, xx=t*(1.297+j*.227);
        b.panel(xx,13.105,3.615,u,u,.107,plaster);
        b.panel(xx,13.357-.047*j,3.589,u*.76,u*.76,.096,plaster);
      }
    }
  });
  const result=b.finish('Московские ворота');
  return result;
}

