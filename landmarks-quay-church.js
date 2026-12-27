// OSM 139061493 traces the cathedral enclosure, not a second church.
import {PI,TAU,sides,glass,sheet,metal,snow,gold} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';
import {footprints} from './landmarks-quay-paths.js';

const ochre=0xc79552,white=0xfff8ea,red=0xb24931,cap=sheet(0x435f53);
function arcade(b,w,ornate=true){
  const n=Math.max(1,Math.round(w/2.296)),step=w/n,r=(step-.377)/2;
  b.box(0,-.669,0,w,3.126,.367,white);
  b.box(0,-.332,.023,w,.742,.453,0xe9dfcc);
  b.box(0,2.388,.016,w,.172,.47,0xf6ebd9);
  b.box(0,2.542,0,w,.09,.552,b.winter?snow:cap);
  if(!ornate)return;
  b.panel(0,.39,.189,w,.078,.115,white);
  b.panel(0,2.236,.209,w,.064,.043,ochre);
  b.panel(0,2.416,.218,w,.038,.049,red);
  for(let j=0;j<=n;j++){
    const u=-w*.5+j*step;
    b.panel(u,.45,.171,.414,.814,.104,red);
    b.panel(u,.466,.277,.243,.762,.012,0xc35537);
    b.panel(u,1.18,.21,.526,.1,.105,white);
    b.panel(u,1.274,.208,.6,.069,.112,ochre);
    b.panel(u,1.343,.189,.414,.481,.073,red);
    if(j===n)continue;
    const x=u+step/2;
    b.arch(x,1.295,.285,r-.052,r+.096,.104,red,9,.896);
    b.arch(x,1.295,.294,r-.052,r-.005,0,ochre,9,.896);
    b.arch(x,1.295,.192,r-.174,r-.054,0,0xd4c9b8,9,.896);
    b.panel(x,2.049,.229,.206,.163,.068,0xdb9547);
  }
}

function doorway(b,width){
  const h=2.492,r=width*.47;
  for(const s of sides){
    const x=s*width*.5;
    b.box(x,0,0,.599,2.623,.728,white);
    b.box(x,.143,.162,.641,.26,.486,red);
    b.box(x,2.217,.071,.746,.161,.913,red);
    b.box(x,2.382,.02,.787,.141,.931,white);
    b.rod([x,.189,.046],[x*.067,1.891,.046],.035,iron);
  }
  for(const y of [.253,1.802])b.box(0,y,-.021,width,.058,.081,iron);
  for(let i=1;i<21;i++){
    const x=width*(i*.05-.5);
    b.box(x,.149,0,.036,1.973-.094*Math.abs(x),.049,iron);
  }
  b.arch(0,h,.303,r-.21,r+.14,.647,white,12,.677);
  b.arch(0,h,.332,r-.164,r-.016,.031,red,12,.677);
  b.box(0,h+r*.68-.187,.156,.286,.337,.525,ochre);
}

export function enclosure(b,id){
  const ring=footprints[id],height=b.r.at(326).y-b.base.y+.055;
  for(const i of [0,3,4,6,7,8,9]){
    const [x,z]=ring[(i+1)%ring.length],[u,v]=ring[i],len=Math.hypot(u-x,v-z);
    b.at((x+u)/2-b.base.x,height,(z+v)/2-b.base.z,Math.atan2(z-v,u-x),()=>{
      if(i!==4)return arcade(b,len,i===6||i===7||i===8||i===9);
      const n=(len-3.49)*.5;
      for(const s of sides)b.at(s*(n+3.49)*.5,0,0,0,()=>arcade(b,n));
      doorway(b,3.49);
    });
  }
}

// Polish church in Sukhbaatar St. The western portal, rose window and paired
// gatehouses are grouped around the original first edge of the OSM polygon.
const brick=0xb35e3c,umbra=0x883b29,clay=0xc5794e,brass=0xc49b64,paint=0xede6d7;
const ruby=sheet(0x743c41),pane=glass(0x342935);

function rosette(b,x,y,z,r,n=10){
  const pt=(a,t,h)=>[x+Math.cos(a)*r*t,y+Math.sin(a)*r*t,z+h];
  for(let i=0;i<2*n;i++){
    const a=TAU*i/(2*n),d=TAU*(i+1)/(2*n);
    for(const [u,v,h,c] of [[0,.78,.021,pane],[.78,.837,.052,paint],[.837,.932,.032,umbra],
      [.932,1,.022,brass]]){
      b.face(pt(a,u,h),pt(a,v,h),pt(d,v,h),u?pt(d,u,h):null,c);
    }
    const p=pt(a,i%2?.786:.593,.063),q=pt(d,i%2?.593:.786,.063);
    b.strip(p[0],p[1],q[0],q[1],z+.065,.043,0,paint);
    if(!(i%2)){
      const c=pt(a,.301,.067);
      b.strip(c[0],c[1],p[0],p[1],z+.067,.052,0,paint);
      const l=pt(a+TAU/n,.301,.067);
      b.strip(c[0],c[1],l[0],l[1],z+.067,.048,0,paint);
    }
  }
}

function lancet(b,x,y,z,r,h,door=false){
  const top=y+h,roof=r*1.467,n=5;
  const bed=door?0xaf895b:pane;
  b.panel(x,y,z,2*r,h,.055,bed);
  for(const s of sides){
    const t=door?.111:.088;
    b.panel(x+s*(r+.048),y,z,t,h,.097,paint);
    const k=(roof*roof-r*r)/(2*r),a=Math.acos(k/(k+r));
    const pt=(u,d)=>[x+s*((k+r)*Math.cos(u*a)-k),top+(k+r)*Math.sin(u*a),z+d];
    for(let i=0;i<n;i++){
      const p=pt(i/n,.051),q=pt((i+1)/n,.051);
      b.face([x,top,z+.051],s===1?p:q,s===1?q:p,null,pane);
      for(const [dy,c,w] of [[.155,brass,.163],[.019,paint,t]]){
        b.strip(p[0],p[1]+dy,q[0],q[1]+dy,z+.058,w,.042,c);
      }
    }
    for(let j=0;j<2;j++){
      const f=door?.5:.331;
      b.panel(x+s*(j+1)*f*r,y,z+.064,.035,h,0,door?0x816243:paint);
    }
    if(!door){
      b.strip(x+s*r*.825,y+.271,x-s*r*.825,top-.172,z+.072,.034,0,paint);
      b.strip(x+s*r*.825,y+.271+h*.5,x-s*r*.825,top-.172,z+.072,.034,0,paint);
    }
  }
  b.panel(x,y,z+.083,.047,h,0,door?deep:paint);
  b.panel(x,top-.071,z+.083,2*r,.086,0,paint);
  b.panel(x,y-.162,z,2*r+.342,.17,.211,umbra);
  rosette(b,x,top+.496*r,z+.062,.412*r,6);
}
function pediment(b,x,y,z,w,h,m=clay){
  const a=[x-w/2,y,z],c=[x+w/2,y,z],p=[x,y+h,z];
  b.face(a,c,p,null,m);
  for(const s of sides){
    b.strip(x+s*w/2,y,x,y+h,z,.136,.096,brass);
    b.strip(x+s*w/2,y+.156,x,y+h+.156,z,.146,.122,b.winter?snow:ruby);
  }
}

function finial(b,x,y,z,w,h,m=clay){
  b.box(x,y,z,w,h,w,m);
  b.box(x,y+h-.239,z,w+.116,.248,w+.145,umbra);
  b.roof(x,y+h,z,w+.181,w*2.7,w+.193,b.winter?snow:ruby);
  b.box(x,y+h+w*2.63,z,.084,.467,.074,iron);
  pediment(b,x,y+h-.013,z+w*.542,w*1.113,w*.871);
}

function steeple(b,z,m){
  const r=2.989;
  b.turn(0,12.191,z,brick,[[0,r],[5.077,r],[5.287,r+.103],[5.517,r-.344],
    [10.318,r-.344],[10.692,2.44]],8);
  b.turn(0,22.633,z,m,[[0,2.668],[6.68,.112]],8);
  for(let j=0;j<8;j++){
    const yaw=TAU*j/8;
    b.at(0,12.191,z,yaw,()=>{
      const u=2.449;
      b.panel(0,5.515,u-.017,1.801,4.841,.08,umbra);
      lancet(b,0,5.843,u+.069,.559,2.917);
      pediment(b,0,9.253,u+.163,1.911,1.058);
      b.panel(0,4.614,2.782,2.303,.282,.097,brass);
      for(let k=-1;k<=1;k++)b.arch(k*.688,4.066,2.825,.232,.321,.069,umbra,6);
    });
    b.at(0,12.191,z,yaw+PI/8,()=>{
      b.panel(0,0,r-.129,.383,5.159,.239,clay);
      finial(b,0,5.12,r-.327,.368,5.221);
    });
  }
  b.turn(0,29.187,z,iron,[[0,.054],[.253,.199],[.462,.221],[.669,.422],[1.098,.097]],8);
  b.box(0,30.069,z,.071,1.13,.061,iron);
  b.box(0,30.763,z,.844,.062,.059,iron);
}

function westernFace(b,w,h,m){
  const u=w/2;
  b.box(0,-4.631,-1.15,w+8.321,4.486,6.072,0x998473);
  b.pad(0,.022,-1.04,w+8.28,5.977,0xb7aa9c);
  b.panel(0,.026,0,5.19,12.746,.427,brick);
  b.panel(0,0,.341,4.82,1.267,.373,brass);
  pediment(b,0,11.538,.453,5.86,3.126);
  rosette(b,0,10.024,.461,1.741);
  pediment(b,0,5.214,.499,5,3.114);
  rosette(b,0,6.395,.59,.489,7);
  lancet(b,0,.831,.653,1.032,2.531,true);
  b.steps(0,0,.823,3.503,.849,5,deep,.279);
  for(const s of sides){
    for(let k=0;k<4;k++){
      const x=1.177+k*.122,y=3.432,z=.636+k*.09;
      b.panel(s*x,.814,z,.142,2.612,.088,white);
      b.strip(s*x,y,s*.731,y+.948+k*.118,z,.122,.085,white);
      b.strip(s*.731,y+.948+k*.118,0,y+1.538+k*.121,z,.122,.085,white);
    }
    finial(b,s*2.586,0,.436,.654,12.107);
    finial(b,s*(u-.347),0,.211,.617,10.994);
    b.box(s*2.583,.024,.487,.911,.963,.952,brass);
    b.box(s*4.841,.327,.138,3.056,.512,.383,brass);
    b.pane(s*4.769,1.008,.08,.91,.914,{sill:false,detail:false,frame:paint,color:pane});
    lancet(b,s*4.823,4.01,.07,.718,2.877);
    for(let k=0;k<4;k++){
      const v=s*(u-.621-k*.944);
      b.box(v,9.979+k*.735,-.241,.941,1.184,.836,brick);
      b.box(v,11.127+k*.735,-.241,1.016,.158,.892,m);
      b.arch(v,10.169+k*.735,.213,.221,.319,.082,ochre,6,1.5);
    }
    // Side gates and little buttresses to the street.
    b.at(s*(u+2.031),0,-.441,0,()=>{
      b.box(0,-.44,-.142,3.903,4.011,.486,brick);
      pediment(b,0,3.492,.145,3.876,2.363);
      lancet(b,0,.012,.164,1.261,2.079,true);
      for(const j of sides)b.box(1.812*j,-.37,.091,.524,4.071,.657,brick);
    });
  }
  b.address(-6.099,2.154,.154,'Сухэ-Батора','1');
  b.at(0,h,-8.847,PI/2,()=>b.roof(0,0,0,17.844,4.261,w+.481,m,16.91));
  steeple(b,-2.548,m);
}

export function organHall(b,id){
  const m=b.winter?snow:ruby;
  b.shell(id,10.426,brick,{stone:brass,skirt:.92,roof:m,lift:8.071},(i,w,h)=>{
    b.panel(0,h-.253,.002,w,.253,.207,umbra);
    if(!i)return westernFace(b,w,h,m);
    if(i===6)b.roof(0,h-.001,-2.936,w,3.217,6.14,m,3.36);
    if(w<4.2)return;
    const n=i===6?3:4,step=w/n;
    for(let k=0;k<n;k++){
      const x=step*(k+.5)-w*.5;
      lancet(b,x,3.362,.037,.803,4.119);
      b.panel(x,1.144,.017,1.241,.735,.057,pane);
      b.panel(x,2.421,.015,step,.168,.131,clay);
      for(let j=0;j<5;j++)b.arch(x+(j-2)*.704,9.437,.082,.286,.351,.087,clay,6,1.63);
      if(k<n-1){
        b.panel(x+step*.5,.014,0,.715,h+.018,.417,clay);
        pediment(b,x+step*.5,h-.089,.423,.836,.616);
      }
    }
  });
}

