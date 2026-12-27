// Angara hotel, Sukhbaatar St. 7. The station-side canopy is a roof,
// not a development volume. Retain the drive-up passenger passage.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {iron,alloy,zinc,chalk} from './landmarks-quay-tools.js';

const cladding=0xd6cfc3,cap=sheet(0xafaba2),frame=0xefe9dc,ends=0xb9a18b;
const panes=[0x51677c,0x59748b,0x547285,0x74899a,0x6f7884,0x657484,0x566879];
const signage=sheet(0xf4f5ef),skylight=glass(0x41586c),blue=sheet(0x293d5d);
const glyphs={
  А:['002440','1131'],Г:['000444'],О:['011030414334140301'],С:['4334140301103041'],
  Т:['0444','2420'],И:['04004440'],Н:['0004','4044','0242'],Ц:['04004044','4050'],
  Р:['00043443423202']
};
function letters(b,text,x,y,z,w,h,onRoof=false){
  const pitch=w/text.length;
  for(let i=0;i<text.length;i++){
    const dx=x+(i-(text.length-1)/2)*pitch;
    if(onRoof){
      b.rod([dx,y-1.304,z-.294],[dx,y+h*.477,z-.294],.062,iron,5);
      b.rod([dx,y-1.282,z-1.641],[dx,y+h*.489,z-.294],.048,iron,5);
    }
    const p=(u,v)=>[dx+(+u-2)*h*.218,y+v*.241*h];
    if(text[i]==='Ц')b.strip(dx+.654*h,y,dx+.654*h,y-.214*h,z-.044,.149*h,.075,signage);
    for(const path of glyphs[text[i]]||[])for(let n=2;n<path.length;n+=2){
      const a=p(path[n-2],path[n-1]),c=p(path[n],path[n+1]);
      b.strip(...a,...c,z-.274,.152*h,.233,blue);
      b.strip(...a,...c,z-.027,.151*h,.034,signage);
    }
  }
}

function crown(b,h){
  const x=34.713;
  b.box(x,h-.069,-6.348,26.197,2.073,9.279,cap);
  b.box(x,h+1.961,-6.341,26.42,.155,9.688,b.winter?snow:cap);
  for(let i=0;i<10;i++){
    const a=26.474+1.019*i;
    b.face([a,h,-.411],[a+.954,h,-.411],[a+.954,h+1.787,-1.682],[a,h+1.787,-1.682],skylight);
    b.rod([a-.039,h,-.409],[a-.039,h+1.857,-1.682],.056,signage,5);
  }
  letters(b,'ГОСТИНИЦА',-15.69,h+.861,-1.792,61.034,2.64,true);
  letters(b,'АНГАРА',x,h+2.644,-2.14,25.884,2.812,true);
  b.box(x,h+2.184,-2.433,23.401,.092,.075,iron);
  b.box(-15.69,h+.475,-2.092,56.361,.07,.078,iron);
  b.rod([-43.146,h,-4.328],[-43.146,h+6.733,-4.328],.051,iron,6);
}
function facade(b,w,h,rear){
  const count=38,step=(w-.421)/count;
  for(let row=0;row<6;row++){
    const y=5.728+row*3.018;
    b.panel(0,y-.123,.019,w-.301,2.061,.023,0x5e5c54);
    for(let i=0;i<count;i++){
      const x=(i-(count-1)*.5)*step;
      const tint=glass(panes[Math.floor(b.random()*panes.length)]);
      b.panel(x,y,.072,step-.122,1.799,0,tint,.748+b.random()*.422);
      b.panel(x-step*.497,y-.08,.078,.152,1.957,0,frame);
      b.panel(x+step*.177,y,.08,.079,1.838,0,frame);
      if(!rear){
        if(b.random()<.814){
          const l=.924*b.random()+.097;
          b.panel(x-step*.176,y+1.8-l,.089,step*.597,l,0,glass(0xb3ada4),.388+b.random()*.351);
        }
        b.panel(x-step*.318,y+.076,.093,.267,1.629,0,glass(0x989598),.487+b.random()*.45);
      }
    }
    b.panel(0,y+1.82,.029,w-.209,.096,.132,0x7d7a75);
    b.panel(0,y-.132,.031,w-.208,.123,.233,b.winter?snow:cap);
    b.panel(0,y+.031,.092,w-.268,.035,0,frame);
  }
  for(let j=0;j<27;j++)b.panel((j-13)*4.223,24.181,.012,.191,.47,0,0x4c4946);
  b.panel(0,h-.151,.017,w,.153,.177,cap);
  if(!rear)crown(b,h);
}
function rooms(b,id){
  b.shell(id,25.697,cladding,{skirt:.849,stone:0x735951,roof:cap,lift:.185},(i,w,h)=>{
    if(i===1||i===3)return facade(b,w,h,i===3);
    b.panel(0,4.657,.004,w,21.04,.071,ends);
    for(let j=0;j<6;j++){
      const y=5.728+j*3.018;
      b.pane(0,y,.077,2.203,1.839,{panes:2,frame,trim:.069,lintel:0,sill:true});
    }
    for(let j=0;j<96;j++)b.panel(0,4.691+.216*j,.081,w,.014,0,0x8e7965);
    for(const s of sides)b.pipe(s*(w/2-.14),h,.175,cap,.119,4.626);
  });
}
function arcade(b,id){
  b.shell(id,4.843,0xbeb39f,{skirt:.471,stone:0x67443a,roof:cap,lift:-.07},(i,w,h)=>{
    if(w<2.8)return;
    const count=Math.max(1,Math.round(w/2.35)),step=(w-.236)/count;
    const colors=[0x29414a,0x455b60,0x455459,0x6b7979,0x353c3d];
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*step;
      b.panel(x,.536,.053,step-.072,3.019,0,glass(colors[(j+i)%colors.length]),.74+b.random()*.247);
      b.panel(x-step/2,.447,.116,.117,3.217,0,alloy);
      if(i!==10)b.panel(x,.652,.095,step-.209,.221,0,glass(0x72877b));
      b.panel(x,2.951,.127,step-.074,.073,0,alloy);
      if(i!==10&&j%3===0)b.panel(x-step/2,.115,.137,.343,3.571,.109,0xae9f90);
    }
    b.panel(0,3.497,.129,w,.179,.172,deep);
    b.panel(0,3.663,.013,w,1.062,.375,0xc0ad98);
    b.panel(0,4.693,.184,w,.15,.25,b.winter?snow:cap);
    if(i===4)b.sign(0,3.723,.411,14.121,.938,'Р Е С Т О Р А Н','#ddd6cc','#752a21');
    if(i===0)b.sign(0,3.728,.412,9.247,.915,'АНГАРА','#fdf8e8','#5a4637');
    if(i===7){
      for(const x of [-4.3,-1.427,1.427,4.3])b.pane(x,.081,.198,2.713,3.413,
        {panes:2,frame:alloy,trim:.081,color:skylight,lintel:.742,sill:false,detail:false});
      for(let j=0;j<3;j++)b.rod([4.937+j*.618,.127,.862],[4.937+j*.618,3.981,1.066],.038,alloy,5);
    }
  });
  const a=-1.566;
  b.at(-18251.371-b.base.x,-22.432-b.base.y,-15298.683-b.base.z,a,()=>{
    b.box(0,3.554,0,35.9,1.17,11.86,0xbaa995);
    b.box(0,4.729,0,36.071,.088,12.027,b.winter?snow:cap);
    b.box(0,3.429,0,35.874,.128,11.829,0x76604d);
    for(const x of [-15.221,-6.662,6.662,15.221]){
      for(const z of [-3.61,4.101]){
        b.turn(x,-.961,z,0xb9aea0,[[0,.723],[1.489,.724],[4.422,1.265]],4);
        b.turn(x,-.969,z,0x82594a,[[0,.807],[1.739,.816]],4);
      }
    }
    letters(b,'АНГАРА',-2.923,4.929,5.808,19.843,1.858);
    b.sign(-2.187,3.608,5.965,21.237,1.057,'Г О С Т И Н И Ч Н Ы Й   К О М П Л Е К С','#423828');
    b.sign(13.762,3.702,5.969,5.912,1.031,'Hotel','#fffefc');
    for(const side of sides){
      b.strip(-14.073-1.62*side,4.72,-14.073,6.944,5.704,.221,.214,signage);
    }
    b.box(-14.073,4.689,5.868,3.238,.151,.117,signage);
    b.box(-14.077,5.248,5.867,2.461,.141,.119,signage);
  });
}
const deep=sheet(0x645749);
export {rooms,arcade};
