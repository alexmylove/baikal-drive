// Педагогический институт. Compare the grey tiled building and the smaller
// two-storey range with the university's own entrance photographs and plan.
import {solidAt,postAt,padAt} from './landmarks-square.js';
import {PI,TAU,sides,glass,sheet,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const tile=0xb7b2ac,white=0xf4f3ec,umber=0x50403f,trim=0xebebe9,grout=0x888684;
const glassBlue=glass(0x466372),stone=0xb6aaa0,red=sheet(0xb74336);
const brick=0xa85846,coral=0xce8172,top=sheet(0x92908c);

function barrier(b,ref,x,z,h,side=1){
  // The mapped point is on the service centreline. The boom is up.
  // Leave the 3 m through opening free between the cabinet and verge.
  const X=x-2.06*Math.cos(h),Z=z-2.06*Math.sin(h);
  const p=b.r.past(X,Z),y=p.y+.058;
  b.at(X-b.base.x,y-b.base.y,Z-b.base.z,-h,()=>{
    solidAt(b,'local-gate-'+ref,.451,1.369,.492,0,-.134);
    solidAt(b,'local-reader-'+ref,.195,1.182,.187,side*.384,-.126);
    solidAt(b,'local-arm-'+ref,.107,2.966,.117,0,1.212);
    b.box(0,-.134,0,.427,1.235,.447,0xf5ebd6);
    b.box(0,1.074,0,.491,.161,.524,iron);
    b.box(0,.587,0,.449,.324,.491,red);
    b.box(0,1.212,0,.098,2.966,.106,white);
    for(let k=0;k<5;k++)b.box(0,1.49+k*.617,0,.109,.186,.121,red);
    b.box(side*.384,-.126,0,.147,.991,.126,iron);
    b.box(side*.384,.818,0,.221,.238,.212,0x645c57);
  });
}

function walkway(b,w){
  const first=-35.78,last=w/2+1.196,n=13,length=last-first;
  for(let k=0;k<=n;k++){
    const u=first+length*k/n;
    solidAt(b,'local-campus-base',.631,.972,.638,u,-.457,4.522);
    postAt(b,'campus-shaft',.158,3.719,u,.506,4.522);
    b.box(u,-.457,4.522,.631,.899,.638,stone);
    b.box(u,.417,4.522,.552,.098,.56,white);
    b.turn(u,.506,4.522,white,[[0,.203],[.158,.183],[.21,.154],[3.467,.154],[3.51,.207],[3.66,.214]],8,true);
    b.box(u,4.164,4.522,.546,.116,.523,white);
  }
  b.box((first+last)/2,4.218,4.522,length+.53,.366,.442,trim);
  b.box((first+last)/2,4.569,4.522,length+.694,.09,.514,white);
  b.panel(last-4.794,4.12,-.137,10.278,.273,5.972,trim);
  b.panel(last-4.79,4.383,-.062,10.423,.109,5.926,b.winter?snow:top);
  b.box(last,4.073,-1.364,.53,.374,12.911,white);
  for(const z of [-5.746,-.966]){
    solidAt(b,'local-campus-pier',.652,4.549,.644,last,-.283,z);
    b.box(last,-.283,z,.652,4.549,.644,trim);
    b.box(last,-.28,z,.73,.695,.726,stone);
  }
  b.pad(1.191,.028,2.722,w+1.853,6.17,0xcac6be);
}
function vestibule(b,x){
  b.panel(x,.116,.117,7.974,3.985,1.017,tile);
  for(const s of sides){
    b.panel(x+s*2.881,.492,1.145,1.791,2.832,.022,trim);
    b.panel(x+s*2.881,.563,1.173,1.654,2.64,.021,glassBlue);
    b.panel(x+s*2.881,2.612,1.206,1.713,.069,.042,trim);
    b.panel(x+s*.887,.178,1.146,1.714,3.498,.061,white);
    b.panel(x+s*.887,.267,1.209,1.588,3.297,.017,glassBlue);
    b.panel(x+s*.887,2.745,1.23,1.642,.093,.028,trim);
    b.panel(x+s*.134,1.121,1.235,.047,.611,.048,alloy);
  }
  b.steps(x,.013,1.144,4.082,.182,2);
}
function mainWing(b,w){
  const left=-w/2;
  b.grid(w,1.274,15.151,.011,.64,.634,grout,.018);
  b.grid(w,.024,1.241,.017,.644,.641,0x3e3130,.027);
  for(let k=0;k<5;k++)b.panel(0,1.292+k*.639,.019,w,.057,0,trim);
  const bays=27,pitch=(w-2.013)/bays;
  for(let j=0;j<bays;j++){
    const x=(j-(bays-1)/2)*pitch;
    for(let k=0;k<4;k++){
      if(j>=24&&k===0)continue;
      const y=1.316+k*3.771;
      b.pane(x,y,.069,1.707,2.29,{frame:trim,lintel:.214,sill:true,panes:2});
      b.panel(x,y+2.227,.101,1.768,.097,.083,grout);
      for(const s of sides)b.panel(x+s*.869,y,.022,.048,2.35,.105,putty);
      if(k===0)b.panel(x,y+1.29,.127,1.608,.044,0,trim);
    }
    if([1,4,7,11,15,19,23,26].includes(j))b.pipe(x-1.446,16.692,.184,trim,.159,.24);
  }
  for(const [j,k] of [[4,1],[9,0],[11,1],[13,3],[16,0],[17,0],[20,1],[21,2],[23,1]])
    b.condenser((j-12.5)*pitch,2.062+k*3.771,.106);
  // Blue relief letters mounted between the second and third rows of glass.
  b.sign(-13.802,7.452,.109,6.45,1.318,['ИРКУТСКИЙ','ГОСУДАРСТВЕННЫЙ','УНИВЕРСИТЕТ'],'#234991','','Arial',.94);
  b.at(-17.501,8.109,.115,0,()=>{
    b.arch(0,0,.018,0,.649,0,0x395483,12);
    for(let i=0;i<12;i++){
      const a=i*PI/12,c=(i+1)*PI/12;
      b.face([0,0,.018],[-.65*Math.cos(a),-.65*Math.sin(a),.018],[-.65*Math.cos(c),-.65*Math.sin(c),.018],null,0x395483);
    }
    for(let i=0;i<5;i++)b.panel((i-2)*.14,-.066,.046,.054,.299,0,white);
    b.panel(0,.271,.05,.752,.071,0,white);
    b.sign(0,-.441,.076,.879,.278,'ИГУ','#edf1f0');
  });
  vestibule(b,41.115);
  walkway(b,w);
}

export function institute(b,id){
  b.shell(id,16.684,tile,{skirt:1.291,stone:umber,roof:top},(i,w,h)=>{
    b.panel(0,h-.419,-.013,w+.033,.426,.171,white);
    b.panel(0,h+.016,-.087,w+.219,.108,.328,b.winter?snow:top);
    if(i===10){mainWing(b,w);return;}
    if(w<6.4)return;
    const front=i===9||i===11;
    const n=Math.max(2,Math.round((w-.983)/3.741));
    if(front)b.grid(w,1.285,h-1.726,.018,.671,.637,grout,.021);
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      for(let f=0;f<4;f++){
        if(!front&&w<10&&f===1)continue;
        b.pane(x,1.322+3.711*f,.062,1.63,2.237,{frame:trim,
          lintel:front?.217:0,panes:2,detail:front,sill:front});
      }
    }
    if(front)for(const s of sides)b.pipe(s*(w/2-.514),h,.18,white,.05);
  });
  barrier(b,13877480409,-18044.23,-15880.97,1.037);
  barrier(b,13877480406,-18100.26,-15871.84,2.0711);
}

function stair(b,x){
  b.panel(x,.144,.111,4.585,2.843,.177,0xddd2bb);
  b.panel(x,.174,.339,1.692,2.779,.12,0x76604a);
  b.panel(x,.201,.472,1.442,2.519,.041,glassBlue);
  b.panel(x,3.201,.132,4.011,1.582,3.967,0xd1c1a8);
  b.panel(x,4.738,.126,4.747,.228,4.672,white);
  b.panel(x,4.956,.083,4.633,.131,4.624,putty);
  b.panel(x,4.921,.104,1.957,2.383,.086,white);
  b.panel(x,4.999,.214,1.789,2.338,.016,glass(0x3d4748));
  b.panel(x,5.008,.246,.079,2.375,.047,chalk);
  b.panel(x,7.427,.064,2.991,.138,1.879,b.winter?snow:iron);
  for(const s of sides){
    const n=20,run=.289,rise=.244;
    for(let k=0;k<n;k++){
      const u=x+s*(2.112+run*(k+.5)),y=.116+rise*(n-k);
      b.box(u,y-.249,3.395,run+.009,.249,2.48,white);
      padAt(b,run+.009,2.48,u,y,3.395,'tread');
      solidAt(b,'campus-rail',run+.009,1.142,.079,u,y-.134,4.574);
      if(k%2===1)b.rod([u,y,4.574],[u,y+.961,4.574],.027,iron,4);
    }
    b.strip(x+s*2.01,4.627,x+s*7.884,-.207,2.178,.542,2.531,putty);
    b.rod([x+s*2.005,6.035,4.568],[x+s*8.109,1.043,4.568],.042,iron,5);
    b.box(x+s*1.697,.036,3.994,.449,4.719,.46,white);
  }
  for(let j=-5;j<=5;j++)b.box(x+j*.375,5.02,4.583,.032,1.004,.032,iron);
  b.box(x,5.961,4.583,4.156,.064,.06,iron);
}
export function schoolWing(b,id){
  const cream=0xf5e4bd;
  b.shell(id,8.618,cream,{skirt:.639,stone:0xc2b7a4,roof:top,lift:.166},(i,w,h)=>{
    if(i===9){
      b.roof(-1.789,h,-8.887,53.843,2.047,18.483,b.winter?snow:sheet(0x6a807a),39.48);
      stair(b,0);
      b.pad(0,.073,3.036,w+.031,6.172,0xc6c0b9);
      b.panel(0,h+.036,-.104,w+.439,.176,.616,b.winter?snow:top);
    }
    b.panel(0,h-.278,.026,w+.077,.258,.233,white);
    b.panel(0,4.147,.004,w,.134,.112,white);
    if(w<4.734)return;
    const n=Math.round(w/3.416);
    for(let j=0;j<n;j++)for(let f=0;f<2;f++){
      const x=w*((j+.5)/n-.5);
      if(i===9&&Math.abs(x)<2)continue;
      b.pane(x,1.211+f*4.181,.037,1.411,1.908,{frame:chalk,detail:i===9,sill:i===9});
    }
    if(i===9)for(let s of sides)b.pipe(s*21.046,h,.186,zinc);
  });
}

export function dormitory(b,id){
  b.shell(id,13.794,0xe3ceaa,{skirt:.681,stone:0xb39c82,roof:top},(i,w,h)=>{
    const main=i===0||i===2,detail=i===0||i===1;
    b.panel(0,h-.437,-.074,w+.413,.453,.374,white);
    b.panel(0,3.684,.006,w,.087,.113,white);
    if(detail)b.grid(w,.681,h-.968,.021,.694,.656,0xcbb99a,.021);
    const n=main?21:4;
    for(let j=0;j<n;j++)for(let k=0;k<4;k++){
      b.pane(w*((j+.5)/n-.5),1.114+k*3.148,.047,1.407,1.863,{frame:white,sill:false,detail:false,lintel:0});
    }
    if(i===0){
      const x=-21.984;
      b.panel(x,.154,.06,3.457,3.361,.193,0xb7a58d);
      b.panel(x,.596,.307,1.618,2.563,.035,white);
      b.panel(x,.668,.359,1.416,2.409,0,glassBlue);
      b.panel(x,.69,.381,.097,2.42,.022,white);
      b.panel(x,3.148,.042,3.479,.174,1.926,iron);
      b.sign(x,3.396,.264,5.177,.517,'ПРИЁМНАЯ КОМИССИЯ','#234980');
      b.steps(x,-.03,.12,2.66,.616,4);
      b.pad(x,.029,1.417,3.796,3.087,0xbbae9d);
    }
    if(i===1)b.pipe(-w/2+.503,h,.198,zinc);
  });
}

export function annex(b,id){
  b.shell(id,7.615,0xdedacc,{skirt:.877,stone:0x9f7670,roof:top},(i,w,h)=>{
    b.panel(0,h-.168,.049,w,.186,.149,iron);
    if(i===1){
      b.panel(0,.123,.082,2.592,2.641,.068,0x463c36);
      b.panel(0,.532,.174,2.086,2.221,.133,deep);
      for(let s of sides)b.rod([s*1.427,.024,1.849],[s*1.427,3.016,1.849],.051,iron,6);
      b.roof(0,3.019,1.083,3.671,.563,2.399,b.winter?snow:sheet(0x66544c),1.807);
      b.pane(0,4.623,.072,1.671,1.714,{frame:zinc,lintel:0});
      b.pad(0,.065,1.364,w+.219,3.563,0xbab4ac);
      b.steps(0,.036,.087,3.148,.411,3);
      return;
    }
    for(let j=0;j<7;j++)for(let f=0;f<2;f++)
      b.pane(w*((j+.5)/7-.5),1.376+f*3.265,.032,1.364,1.731,{frame:chalk,sill:false,detail:false});
    b.pipe(-w/2+.255,h,.168,iron);
  });
}
