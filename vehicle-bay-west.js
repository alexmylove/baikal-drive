// The corner of Sovetskaya and Baikalskaya, and the blocks to Sedova.
// Frontage coordinates are tied to the 71.66 km alignment in road.bin.
// Field references and OSM IDs are listed in qa/vehicle/baikal.md.
import * as T from 'three';
import {axis,at,boardTexture} from './mesh.js';
import {rng,mix} from './route.js';

import {accessCrossing,streetFrame,directionArrow} from './city-markings.js';
import {cinemaFrame} from './city-bay-fronts.js';
import {mark} from './history-tags.js';
export const westIds=[
  136955274,133025387,120282076,133025378,139487259,648967170,81154552,129741602,
  1562667980,1562667981,1562667982,1562667983,1562667984,648976710,857120822,857120838,
  656394305,648983538,101150629
];
const PI=Math.PI,TAU=2*PI;
const salt=0xefece6,aluminium=0xbcbfc0,gunmetal=0x444a50,night=0x1d262e;
const cream=0xeee5d3,blue=0x354968,steel=0xabc0c8,light=0xf6f5f2;
const sheetW=2048,sheetH=1184,cells={};
let signMaterial;
function letterSheet(c){
  let x=4,y=4,row=0;
  const fill=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const text=(s,x,y,sz,w,col='#f5f5ee',style='800',font='Arial')=>{
    c.font=style+' '+sz+'px '+font;c.fillStyle=col;c.fillText(s,x,y,w);
  };
  function cell(id,w,h,render){
    if(x+w>sheetW){y+=row+7;row=0;x=4}
    if(y+h>sheetH)throw Error('Insufficient sign atlas height');
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();c.textAlign='center';c.textBaseline='middle';
    cells[id]=[(x+.85)/sheetW,1-(y+h-.85)/sheetH,(x+w-.85)/sheetW,1-(y+.85)/sheetH];
    render(w,h);c.restore();
    row=Math.max(row,h);x+=w+7;
  }
  function flower(x,y,r){
    c.save();c.translate(x,y);
    const colors=['#dd322b','#f4ac1c','#ffda34','#137dcc','#0063ab','#2e9c4c'];
    for(let i=0;i<6;i++){
      c.rotate(PI/3);c.fillStyle=colors[i];
      c.beginPath();c.ellipse(0,-r*.55,r*.264,r*.489,0,0,TAU);c.fill();
    }
    c.restore();
  }
  // Billboards are original illustrations. No pixels from panoramas or maps.
  cell('motor',312,374,(w,h)=>{
    fill('#e7e8e4',0,0,w,h);
    text('ДЕРЖИМ',w/2,36,39,239,'#25272a');text('ЛЕТНИЕ ЦЕНЫ',w/2,78,33,w-41,'#a62427');
    fill('#a11c26',27,105,w-54,7);
    c.fillStyle='#322e34';c.beginPath();c.ellipse(161,247,124,23,-.079,0,TAU);c.fill();
    c.beginPath();c.moveTo(24,240);c.lineTo(27,213);c.lineTo(100,185);c.lineTo(146,153);c.lineTo(237,150);
    c.lineTo(277,178);c.lineTo(283,225);c.lineTo(254,241);c.lineTo(39,256);c.closePath();
    c.fillStyle='#902024';c.fill();
    c.fillStyle='#293038';c.beginPath();c.moveTo(124,182);c.lineTo(151,158);c.lineTo(233,155);
    c.lineTo(204,179);c.closePath();c.fill();
    fill('#d7d0bc',44,223,69,13);fill('#c7a581',31,214,21,5);
    for(let j of [133,249]){c.beginPath();c.arc(j,j===133?244:227,21,0,TAU);c.fillStyle='#202025';c.fill()}
    fill('#b4b1a6',31,294,w-62,3);text('ТЕСТ-ДРАЙВ',w/2,329,32,231,'#232a34');
  });
  const scene=(id,title,sub,w,h,tone)=>{
    cell(id,w,h,()=>{
      const rnd=rng(245);
      const grad=c.createLinearGradient(0,0,w,h);
      grad.addColorStop(0,'#1c2432');grad.addColorStop(.71,tone);grad.addColorStop(1,'#365773');
      fill(grad,0,0,w,h);
      c.fillStyle='#f9c48e';c.beginPath();c.arc(w*.76,h*.46,h*.239,0,TAU);c.fill();
      for(let j=0;j<3;j++){
        c.fillStyle=['#7b5361','#523947','#242b3e'][j];c.beginPath();c.moveTo(0,h);
        for(let i=0;i<=64;i++)c.lineTo(i*w/64,h*(.578+.107*j+.093*Math.sin(10*i/64+j*2)+.066*rnd()));
        c.lineTo(w,h);c.closePath();c.fill();
      }
      text(title,w*.306,h*.361,.192*h,w*.54,'#ffe9be');
      text(sub,w*.306,h*.547,.084*h,w*.493,'#f8f6e8','700');
      fill('#df6736',w*.07,h*.729,w*.117,h*.043);
      fill('#f1e8da',w*.193,h*.729,w*.192,h*.043);
    });
  };
  scene('screen','ЭКРАН','СОБЫТИЯ ГОРОДА',625,374,'#b85443');
  scene('premiere','ПРЕМЬЕРА','СЕГОДНЯ В КИНО',522,249,'#923c39');
  scene('lake','НА БАЙКАЛ','СКОРО В КИНО',526,249,'#2f6d8d');
  cell('novy',991,135,(w,h)=>{
    flower(77,68,62);text('МТЦ НОВЫЙ',574,82,124,w-172,'#1d2936');text('МТЦ НОВЫЙ',569,77,124,w-172);
  });
  cell('mall',378,235,(w,h)=>{
    flower(189,62,61);text('НОВЫЙ',w/2+4,165,85,w-26,'#1d2936');text('НОВЫЙ',w/2,159,85,w-26);text('МНОГОФУНКЦИОНАЛЬНЫЙ',w/2,205,15,w-36);
    text('ТОРГОВЫЙ ЦЕНТР',w/2,224,16,w-58);
  });
  cell('hotel',565,117,(w,h)=>text('ЕВРОПА',w/2,63,118,w-17,'#b6382a','900','Georgia'));
  cell('roof',1008,88,(w,h)=>{
    const brand=['DNS','ЧИТАЙ-ГОРОД','X-FIT','ТАЧКИ','ROSTIC’S','ЛЭТУАЛЬ'];
    for(let i=0;i<brand.length;i++){
      fill(['#bb512a','#1c3760','#285445','#1e2931','#b83934','#204483'][i],i*168,0,163,h);
      text(brand[i],82+i*168,47,37,143);
    }
  });
  cell('retail',974,90,(w,h)=>{
    for(let i=0;i<4;i++){
      fill(['#292e31','#513820','#28212b','#391b1e'][i],244*i,0,242,h);
      text(['КОФЕ','ЦВЕТЫ','MONEY ROSES','ИНЖИР'][i],123+i*244,50,42,216);
    }
  });
  const label=(id,w,h,name,bg,fg,sz,style='800')=>cell(id,w,h,()=>{
    if(bg)fill(bg,0,0,w,h);
    text(name,w/2,h*.536,sz,w-13,fg,style);
  });
  label('puppet',594,88,'ИРКУТСКИЙ ОБЛАСТНОЙ ТЕАТР КУКОЛ',null,'#138b98',51);
  label('restaurant',371,88,'Ресторан',null,'#fff2e7',73,'italic 700');
  label('coffee',412,88,'КОФЕ   •   БАР','#332925','#fbf3e8',46);
  label('market',557,88,'ПЯТЁРОЧКА','#a32f26','#f6f7ed',59);
  label('cafe',427,97,'ЛАМУ','#3a2a27','#edd8a5',72);
  label('shops',542,97,'ДИЗАЙН    /    ИНТЕРЬЕР','#242a2c','#f2f1e9',44);
  label('rent',428,97,'А Р Е Н Д А','#ad5235','#f8f3e4',64);
  label('bank',549,97,'АТБ','#dc5628','#f4f4eb',76);
  label('film',783,118,'Баргузин',null,'#ff2825',119,'italic 900');
  cell('court',856,115,(w,h)=>{
    const name='ИРКУТСКИЙ ОБЛАСТНОЙ СУД';
    text(name,w/2+3,h*.567,77,w-22,'#503d2a','bold','Georgia');
    text(name,w/2,h*.536,77,w-22,'#98703d','bold','Georgia');
  });
  label('number',182,112,'103','#14599a','#fcfcf7',84);
  label('catering',466,99,'ЗакуCity',null,'#d8702a',89,'italic 900');
  label('archive',818,99,'ГОСУДАРСТВЕННЫЙ АРХИВ','#233e5d','#edd59f',58);
  label('library',627,89,'БИБЛИОТЕКА','#745a3e','#f3d9aa',61);
  // Last unused 96 x 124 pixels. A small stippled screen in the existing sheet
  // keeps the punched-metal effect legible without sub-pixel geometry.
  cell('frit',96,124,(w,h)=>{
    fill('#e1dfd8',0,0,w,h);
    for(let k=0;k<5;k++)fill('#b6b6b1',k*w/4,0,.8,h);
    for(let j=0;j<8;j++){
      fill('#b4b4af',0,j*h/8,w,.9);
      if(j>4)continue;
      for(let k=0;k<4;k++){
        const cx=12+24*k,cy=(j+.5)*h/8;
        c.fillStyle='rgba(88,92,94,'+(.56-.089*j)+')';
        for(let t=0;t<12;t++){
          const a=t*TAU/12,r=t%2?3.1:5.5;
          c.beginPath();c.arc(cx+r*Math.cos(a),cy+r*Math.sin(a),1.06,0,TAU);c.fill();
        }
      }
    }
  });
}
export function westLetters(){
  if(!signMaterial){
    const map=boardTexture(sheetW,sheetH,letterSheet);
    signMaterial=new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,
      emissiveMap:map,emissive:0x575958,roughness:.543,alphaTest:.416});
  }
  return signMaterial;
}

function plot(w,s,d,skew=0,lift=.173){
  const q=w.route.at(s,d);
  const y=w.paving?.(q.x,q.z)??w.ground(q.x,q.z)+.147;
  return axis(q.x,y+lift,q.z,q.h+Math.sign(d)*PI/2+skew);
}
function pillar(batch,p,x,z,y,h,r,c,top=r){
  batch.rod(at(p,x,y,z),at(p,x,y+h,z),r,c,12,top);
}
function beam(batch,p,x0,y0,z0,x1,y1,z1,r,c,n=5){
  batch.rod(at(p,x0,y0,z0),at(p,x1,y1,z1),r,c,n);
}
// Frontage X is measured to the right as seen from across the street.
export function westFrontages(kit){
  const {face,trim,rect,window,frame,curtain,entry,frontWalk,boxWall,roofTone,paneUV}=kit;
  function label(b,p,x,y,z,w,h,id){
    rect(b.letter,p,x,y,z,w,h,0xffffff,cells[id]);
  }
  function wall(b,p,x,y,z,w,h,color){rect(b.solid,p,x,y,z,w,h,color)}
  function cornice(b,p,x,y,z,w,c=cream){
    for(const [dy,dh,depth] of [[0,.118,.24],[.14,.087,.342],[.241,.289,.422]]){
      trim(b,p,x,y+dy,z-.5*depth,w+depth,dh,depth,c);
    }
  }
  function halfMoon(b,p,x,y,z,r,col,frame=.171,border=cream){
    const ring=(u,rad,bias=0)=>at(p,x+Math.cos(u*PI)*rad,y+Math.sin(u*PI)*rad,z+bias);
    for(let i=0;i<12;i++){
      const a=i/12,c=(i+1)/12;
      b.solid.tri(at(p,x,y,z),ring(a,r),ring(c,r),col,undefined,[-p.fx,0,-p.fz]);
      b.solid.quad(ring(a,r,-.008),ring(a,r+frame,-.008),ring(c,r+frame,-.008),ring(c,r,-.008),border);
    }
    for(let j=1;j<4;j++)b.metal.rod(at(p,x,y,z-.025),ring(j*.25,r,-.025),.032,border,4);
    trim(b,p,x,y-.109,z-.051,r*2+frame*2+.21,.13,.142,border);
  }
  function hipped(b,p,width,depth,y,height,tint,ridge){
    const vx=width*.5+.414,vz=.469;
    const a=at(p,-vx,y,-vz),d=at(p,vx,y,-vz),e=at(p,vx,y,depth+vz),f=at(p,-vx,y,depth+vz);
    const u=at(p,-ridge/2,y+height,depth/2),v=at(p,ridge/2,y+height,depth/2);
    const c=roofTone(b,tint);
    b.solid.quad(a,d,v,u,c);b.solid.quad(e,f,u,v,c);
    b.solid.tri(d,e,v,c);b.solid.tri(f,a,u,c);
    b.metal.rod(u,v,.081,c);
  }
  function rails(b,p,x,z,y,len,n,h=.876,col=gunmetal){
    if(y<1.55)b.solid.contact?.box(...at(p,x,y,z),p.h,len+.076,.058,h+.029,'entrance-rail');
    for(let j=0;j<=n;j++){
      const u=x-len*.5+len*j/n;
      trim(b,p,u,y,z,.054,h,.058,col);
    }
    for(let dy of [.106,h-.012])trim(b,p,x,y+dy,z,len+.076,.041,.046,col);
  }
  function flag(b,p,x,y,z){
    pillar(b.metal,p,x,z,y,3.456,.039,0xe8e8ed);
    for(let row=0;row<3;row++){
      const pt=(j,k)=>at(p,x+.332*j,y+3.46-.321*(row+k)+.094*Math.sin(j),z+.21*Math.sin(j*1.63));
      for(let j=0;j<5;j++)b.solid.quad(pt(j,0),pt(j+1,0),pt(j+1,1),pt(j,1),[0xf4f3ec,0x1956a2,0xb32c2e][row]);
    }
  }
  function screen(b,p,x,y,z,w,h,id){
    trim(b,p,x,y-.162,z,w+.312,h+.337,.237,night);
    label(b,p,x,y,z-.131,w,h,id);
  }
  function classicalColumn(b,p,x,y,z,r,h){
    const w=2.629*r;
    trim(b,p,x,y,z,w,.44,w,salt);
    pillar(b.solid,p,x,z,y+.418,h-.941,r,salt,r*.866);
    for(let [dy,rr,hh] of [[.433,1.22,.241],[.69,1.107,.11],[h-.724,.976,.11],[h-.586,1.162,.258]]){
      pillar(b.solid,p,x,z,y+dy,hh,r*rr,0xddd8c9);
    }
    trim(b,p,x,y+h-.347,z,w,.37,w,salt);
  }
  function theatre(w,b){
    const p=plot(w,3733.76,-13.99,-.009),W=45.12,D=16.48;
    const stone=0x9ebcd5,plinth=0x645758;
    trim(b,p,0,-1.89,D/2,W,9.78,D,stone);
    trim(b,p,0,-1.984,D/2,W+.14,2.77,D+.148,plinth);
    trim(b,p,0,7.618,D/2,W+.32,.42,D+.318,cream);
    trim(b,p,0,8.084,D/2,W+.14,.129,D+.12,roofTone(b,gunmetal));
    frontWalk(w,b,p,4,-2.588,37,5.384);
    for(const [x,z,len,theta,n] of [[0,0,W,0,8],[-W/2,D*.5,D,PI/2,3],[0,D,W,PI,8]]){
      const q=face(p,x,0,z,theta);
      cornice(b,q,0,7.183,0,len);
      for(let j=0;j<n;j++){
        const a=((j+.5)/n-.5)*len;
        const poster=j===n-2&&theta===0;
        if(poster)screen(b,q,a,1.43,-.158,2.486,3.126,'premiere');
        else{
          wall(b,q,a,1.199,-.051,2.001,2.112,0x829caf);
          for(let d of [-1,1])trim(b,q,a+d*1.069,1.196,-.066,.119,2.222,.174,0xd1dfeb);
        }
        halfMoon(b,q,a,3.995,-.151,1.008,0x536674,.305,0xf5f2e9);
        if(n===8&&j%2===0)trim(b,q,a-2.676,.802,-.062,.288,6.372,.144,0xb6cbdb);
      }
    }
    for(let s of [-1,1])rails(b,p,0,s===1?.259:D-.259,8.211,W-.342,24,.534,0x686665);
    const q=face(p,W*.5,0,D*.5,-PI*.5);
    // The portico faces the little fir square, at right angles to Sovetskaya.
    frontWalk(w,b,q,0,-5.451,13.245,11.38);
    for(let j=0;j<4;j++)trim(b,q,0,-.726+.183*j,-1.88+j*.158,14.313-j*.223,.939,4.27-j*.31,roofTone(b,0x9b9792));
    // Baikalskaya 32, festival in the square on 31 May 2026.
    // The three upper lights sit over one framed timber entrance
    // flanked by tall white-framed glazing. Keep the landing intact.
    const white=0xf0eee6,ochre=0xc89640,shadow=0x53718a;
    const pane=(x,y,width,height)=>{
      wall(b,q,x,y,-.122,width+.212,height+.197,white);
      rect(b.glass,q,x,y+.098,-.172,width,height,0xb5c8d0,paneUV(1));
      wall(b,q,x,y+.08,-.196,.067,height+.05,white);
      wall(b,q,x,y+height-.264,-.201,width,.059,white);
      trim(b,q,x,y-.021,-.138,width+.323,.093,.289,white);
    };
    for(const k of [-1,1]){
      pane(k*3.438,1.159,1.558,2.145);
      pane(k*3.438,4.638,1.541,1.942);
    }
    pane(0,4.593,2.249,2.019);
    trim(b,q,0,.723,-.174,2.674,3.558,.339,white);
    wall(b,q,0,.742,-.365,2.36,2.869,ochre);
    wall(b,q,0,.745,-.381,2.156,2.741,white);
    for(const k of [-1,1]){
      const x=.49*k;
      wall(b,q,x,.753,-.398,.964,2.626,0x926037);
      for(const [y,h] of [[.954,.772],[1.936,1.207]]){
        wall(b,q,x,y,-.415,.696,h,0x714625);
        wall(b,q,x,y+.063,-.428,.582,h-.127,0x9e683b);
      }
      wall(b,q,k*1.156,3.617,-.354,.103,.591,ochre);
      wall(b,q,k*1.287,3.627,-.355,.082,.644,white);
    }
    wall(b,q,0,3.66,-.359,2.196,.479,shadow);
    wall(b,q,0,3.726,-.376,2.008,.347,white);
    trim(b,q,0,4.177,-.297,2.739,.117,.328,white);
    trim(b,q,0,4.291,-.249,2.898,.088,.488,white);
    for(let j of [-1.5,-.5,.5,1.5])classicalColumn(b,q,j*3.438,.765,-2.296,.518,6.536);
    for(const k of [-1,1]){
      // Square outer piers jacket the old cylindrical cores. The
      // two central shafts remain round. No new collision bodies.
      const x=k*5.157;
      trim(b,q,x,1.178,-2.296,1.057,5.801,1.057,white);
      for(const u of [x,k*1.719])trim(b,q,u,6.967,-2.296,1.381,.087,1.381,ochre);
      wall(b,q,k*7.984,.805,-.127,.397,6.684,white);
      const a=k*6.912;
      screen(b,q,a,1.111,-.212,1.317,4.234,k<0?'lake':'premiere');
      wall(b,q,a,5.666,-.103,1.694,1.461,0x405c77);
      // Plain circular bosses, without reproducing the relief figures.
      const ring=(i,r,d)=>at(q,a+r*Math.cos(i*TAU/20),6.381+r*Math.sin(i*TAU/20),d);
      const centre=at(q,a,6.381,-.251);
      for(let i=0;i<20;i++){
        b.solid.quad(ring(i,.497,-.11),ring(i+1,.497,-.11),ring(i+1,.463,-.201),ring(i,.463,-.201),0xd6d8d4);
        b.solid.tri(centre,ring(i,.463,-.201),ring(i+1,.463,-.201),white,undefined,[-q.fx,0,-q.fz]);
      }
    }
    trim(b,q,0,7.307,-1.51,13.176,1.039,3.2,white);
    trim(b,q,0,7.334,-3.132,9.312,.834,.112,0xe3e6e0);
    label(b,q,0,7.358,-3.206,9.138,.799,'puppet');
    trim(b,q,0,8.188,-1.59,13.743,.144,3.351,white);
    const gable=(x,y)=>at(q,x,y,-3.204);
    b.solid.tri(gable(-7,8.312),gable(7,8.312),gable(0,10.802),stone,undefined,[-q.fx,0,-q.fz]);
    for(let k of [-1,1]){
      const a=at(q,k*7,8.327,-3.306),d=at(q,0,10.884,-3.306);
      b.metal.rod(a,d,.226,cream,6);
      b.solid.quad(a,d,at(q,0,10.884,.824),at(q,k*7,8.327,.824),roofTone(b,gunmetal));
    }
    halfMoon(b,q,0,8.499,-3.244,1.377,night,.195,salt);flag(b,q,0,10.792,-1.338);
  }

  function novy(w,b){
    // Blue curtain wall is set back from a lower concourse with rolled,
    // individually ribbed stainless sails. The two volumes have different spans.
    // Drive 616114012, OSM 6356512439 / 6356512432 and the
    // shopping centre's own parking circulation plan (12 June 2025).
    // First two crossings are mapped. A third is shown by the
    // operator but its current exact position is not confirmed.
    const C=[-16740.96,-13994.28],B=[-16727.18,-13955.41],A=[-16750.61,-14021.52];
    accessCrossing(w,b.paint,C,A,B,15,3.115);
    accessCrossing(w,b.paint,B,C,[-16711.3,-13910.57],15,3.115);
    const length=Math.hypot(B[0]-C[0],B[1]-C[1]);
    // Opposed one-way aisles on the same existing mapped lot. Keep
    // the inner flow towards Sovetskaya and the outer flow onwards.
    // These are wayfinding markings, not a new road or traffic path.
    const mark=streetFrame(w,C,A,B,.047),tint=w.winter?0xb9b3a5:0xebe7da;
    for(const u of [20,length+16]){
      directionArrow(b.paint,(s,d)=>mark(u-s,d-1.6),tint);
      directionArrow(b.paint,(s,d)=>mark(u+s,d+8.0),tint);
    }
    // At the return turn the separately quantized edges of 616114011
    // and 616114012 miss by up to 16 mm. Lap beneath both existing
    // surfaces inside the lot, following their 18 mm level difference.
    const apron=streetFrame(w,C,C,B,.014),aisle=streetFrame(w,C,C,B,-.004);
    for(let j=0;j<3;j++){
      const a=67.6+j*4,c=a+4;
      b.road.quad(apron(a,-1.973),aisle(a,-1.886),aisle(c,-1.886),apron(c,-1.973),
        w.winter?0xeef1f4:0xc4c5c6,[0,a/6.4,.087/6.4,c/6.4],[0,1,0]);
    }
    // Continue footway 678876942 over the short gap in the verge.
    // Its asphalt follows the existing ground, below both raised edges.
    const pathPoint=(d,t)=>{
      const x=-16740.96-.935*d+.354*t,z=-13994.28+.354*d+.935*t;
      return [x,w.ground(x,z)+.024,z];
    };
    for(let j=0;j<4;j++){
      const d=10.22+j*.97;
      b.solid.quad(pathPoint(d,-.96),pathPoint(d+.97,-.96),pathPoint(d+.97,.96),pathPoint(d,.96),
        w.winter?0xd9dfe2:0x8d8984,undefined,[0,1,0]);
    }
    const ref=plot(w,3860,-42,.018);
    const p=face(ref,-45.212,0,7.135),W=111.38,D=55.47,H=29.32;
    const cladding=0x315278,seal=0x22394d;
    const upper=face(p,-14.173,0,0),U=W-28.339;
    trim(b,upper,0,-2.242,D/2,U,H+2.291,D,cladding);
    trim(b,upper,0,H,D/2,U+.093,.765,D+.146,roofTone(b,0xc0c1ba));
    for(const [x,z,length,phi] of [[0,0,U,0],[U/2,D*.5,D,-PI/2],[-U/2,D*.5,D,PI/2]]){
      const q=face(upper,x,0,z,phi);
      const n=Math.floor(length/2.39);
      for(let i=0;i<5;i++){
        const y=10.871+3.612*i;
        curtain(b,q,0,y,-.058,length,3.147,n,0x709bd3);
        wall(b,q,0,y+3.201,-.047,length,.371,0x315c8d);
      }
      for(let j=0;j<=n*2;j++){
        const a=length*(j/(n*2)-.5);
        wall(b,q,a,10.544,-.138,.061,H-10.558,seal);
      }
      for(let j=0;j<5;j++)wall(b,q,0,11.78+3.612*j,-.146,length,.079,seal);
    }
    screen(b,p,-38.773,13.556,-.29,11.584,15.711,'motor');
    screen(b,p,-.904,14.998,-.29,19.017,9.795,'screen');
    for(let x=2;x<27;x+=4.5)pillar(b.metal,p,x,-.321,H+.122,3.322,.097,gunmetal);
    label(b,p,14.271,H+.874,-.468,25.852,3.686,'novy');
    const wing=face(p,41.012,0,-.621);
    trim(b,wing,0,-1.203,27.825,29.385,20.617,57.662,0x43576b);
    const [u,v,U1,V1]=cells.roof;
    rect(b.letter,wing,0,15.274,-1.073,29.352,3.991,0xffffff,[mix(u,U1,4/6),v,U1,V1]);
    label(b,wing,0,11.858,-1.081,27.031,3.012,'retail');
    const low=face(p,0,0,-14.116);
    trim(b,low,0,-2.136,7.995,W,14.714,15.988,0x42413f);
    frontWalk(w,b,low,0,-3.121,W+3.57,6.782);
    for(let i=0;i<10;i++){
      const x=(i-4.5)*W/10;
      curtain(b,low,x,.26,-.083,W/10-.121,3.41,6,0xcacac7);
      trim(b,low,x-W/20,-1.366,-.174,.239,5.43,.489,aluminium);
    }
    label(b,low,-5.941,3.274,-.32,32.523,1.104,'retail');
    label(b,low,-34.541,3.273,-.32,9.444,1.087,'coffee');
    label(b,low,31.838,3.277,-.32,12.437,1.091,'market');
    for(let x of [-26.628,5.612,43.221])entry(w,b,low,x,.339,-.324,3.9);
    const profile=[[4.489,.021],[4.669,-.322],[5.342,-.932],[6.281,-1.386],[7.122,-1.475],[9.387,-1.333],[11.535,-1.193],[13.486,-1.214],[14.243,-1.08],[14.482,-.749],[14.523,-.177]];
    // The concourse has a recessed graphite sign bay. Adjacent returns
    // open into tapered folds below the perforated part of the cladding.
    const len=W/18,signX=-4.5*len,signW=3*len;
    const [u0,v0,u1,v1]=cells.frit;
    const uv=y=>mix(v0,v1,(y-4.489)/(14.523-4.489));
    for(let i=0;i<18;i++){
      if(i>=3&&i<=5)continue;
      const start=W*(i/18-.5);
      const edge=(side,y,z)=>{
        const fan=Math.max(0,1-Math.abs(y-7.122)/3.18);
        return at(low,start+(side?len-.092-.055*fan:.092+.927*fan),y,z);
      };
      for(let j=1;j<profile.length;j++){
        const [y0,z0]=profile[j-1],[y1,z1]=profile[j];
        const a=edge(0,y0,z0),d=edge(1,y0,z0),e=edge(1,y1,z1),f=edge(0,y1,z1);
        b.letter.quad(a,d,e,f,0xecece8,[u0,uv(y0),u1,uv(y1)],null,.966);
        const back=(side,y)=>at(low,start+side*len,y,.074);
        b.metal.quad(a,back(0,y0),back(0,y1),f,0x686968);
        b.metal.quad(d,e,back(1,y1),back(1,y0),0x999b98);
      }
    }
    wall(b,low,signX,4.493,-.362,signW,9.99,0x50585a);
    for(const y of [4.53,9.52,14.18]){
      wall(b,low,signX,y-.091,-.388,signW,.112,0x30383c);
      wall(b,low,signX,y,-.418,signW,.11,0xbfc3c2);
    }
    for(let side of [-1,1]){
      const edge=signX+side*(signW*.5-.071);
      wall(b,low,edge,4.49,-.427,.142,9.991,0xc4c5bf);
      b.metal.quad(at(low,edge,4.49,-.424),at(low,edge,4.49,.037),
        at(low,edge,14.48,.037),at(low,edge,14.48,-.424),0x515555);
    }
    rect(b.letter,low,-5.796,14.61,-.924,35.713,1.182,0xffffff,[u,v,mix(u,U1,4/6),V1]);
    label(b,low,signX,5.211,-.514,12.581,8.433,'mall');
    // Sovietskaya 58, bldg 2. The low market behind the Europa hotel
    // is separate from the six-storey glazed centre across the aisle.
    // Sector 007, OSM 120282076. Match the existing house() perimeter
    // and roof datum. Order starts at the corner on Krasnykh Madyar.
    const plan=[[-16667.5,-13848.5],[-16558.2,-13887.4],
      [-16576.8,-13940.1],[-16686.2,-13901.1]];
    const floor=w.ground(-16622.175,-13894.275),roof=3*3.05+.52;
    const S=b.solid,clay=0xd9cdb5,stone=0x82665c,metal=0x918f89;
    const level=(i,y)=>[plan[i][0],floor+y,plan[i][1]];
    S.quad(...plan.map((_,i)=>level(i,roof)),roofTone(b,0x83827b));
    for(let i=0;i<4;i++){
      const j=(i+1)%4,[x,z]=plan[i],[u,v]=plan[j];
      const L=Math.hypot(u-x,v-z),q=axis(x,floor,z,Math.atan2(v-z,u-x));
      const band=(y,h,c)=>S.quad(level(i,y),level(j,y),level(j,h),level(i,h),c);
      band(-6,1.51,stone);
      band(1.51,roof-.36,clay);
      band(roof-.36,roof-.21,0xa79d8c);
      band(roof-.21,roof,roofTone(b,0x625c57));
      if(i!==0)continue;

      // Southern elevation, from the hotel towards the east. Tall steel
      // windows in two groups, with an uninterrupted wall between them.
      const panel=(a,y,width,h,tint,d=.034)=>wall(b,q,a,y,-d,width,h,tint);
      const glass=(a,y,width,h,index)=>rect(b.glass,q,a,y,-.026,width,h,
        0x8397ae,paneUV(index),.84);
      const bay=(a,index,overDoor=false)=>{
        const bottom=overDoor?4.11:2.49,rows=overDoor?2:3;
        panel(a,bottom-.101,3.481,7.43-bottom,0x554f47,.015);
        glass(a,bottom,3.265,7.228-bottom,index);
        panel(a,bottom,.093,7.228-bottom,metal,.048);
        for(let n=1;n<rows;n++)panel(a,bottom+n*(7.228-bottom)/rows,3.27,.092,metal,.044);
      };
      for(let k=0;k<4;k++)bay(3.62+6.18*k,4+k,k===2);
      for(let k=0;k<5;k++)bay(L-34.76+6.18*k,8+k);
      for(let k=1;k<19;k++)panel(L*k/19,1.52,.031,roof-1.91,0xbdb09a,.009);
      for(const h of [1.54,7.966])panel(L/2,h,L,.041,0xb2a896,.011);

      // Recessed light frames and blue folded valances. Keep the doors
      // closed on the existing wall contact. No free-standing obstructions.
      const door=a=>{
        const [x,,z]=at(q,a,0,0);
        const y=w.ground(x,z)-floor+.054;
        panel(a,y-.084,4.43,2.9,0x675e55,.017);
        glass(a,y,4.184,2.565,3);
        for(const dx of [-2.087,-1.154,0,1.154,2.087])panel(a+dx,y,.097,2.615,0xe3ddd0,.048);
        for(const h of [0,2.135,2.556])panel(a,y+h,4.226,.088,0xe3ddd0,.047);
        const top=y+3.257,base=y+2.659;
        const e=(s,h,d)=>at(q,a+s*2.659,h,-d);
        S.quad(e(-1,base,.945),e(1,base,.945),e(1,top,.945),e(-1,top,.945),0x354d82);
        S.quad(e(-1,top,.945),e(1,top,.945),e(1,top,0),e(-1,top,0),roofTone(b,0x506390));
        S.quad(e(-1,base,0),e(1,base,0),e(1,base,.945),e(-1,base,.945),0x293651);
        for(const s of [-1,1]){
          const d=s>0?.945:0;
          S.quad(e(s,base,d),e(s,base,.945-d),e(s,top,.945-d),e(s,top,d),0x2a4172);
        }
        if(!w.mobile)for(let n=-12;n<=12;n++)panel(a+n*.21,base,.032,top-base,0x6277aa,.964);
      };
      door(3.62+6.18*2);
      door(L-40.94);
      // Two vertically stacked service units on the plain central span.
      for(const y of [2.24,3.31]){
        const a=L-53.25;
        panel(a,y,1.225,.914,0xa6a6a0,.041);
        panel(a-.148,y+.087,.765,.739,0x636461,.052);
      }
    }
  }
  function europe(w,b){
    const p=plot(w,3922.43,-16.16,.009);
    const W=49.324,D=14.42;
    const rose=0xd8978e,base=0xb75c60,stone=0xd7cbb7,edge=0xded7c7;
    const band=(y,h,col,width=W,x=0)=>trim(b,p,x,y,D*.5,width,h,D,col);
    band(-1.693,6.435,base);band(4.734,10.392,rose);band(15.119,3.519,stone);
    band(18.631,.343,roofTone(b,gunmetal),W+.204);
    frontWalk(w,b,p,0,-2.681,W+3.611,5.855);
    for(const [x,z,len,theta] of [[0,0,W,0],[-W/2,D*.5,D,PI/2],[W/2,D*.5,D,-PI/2]]){
      const q=face(p,x,0,z,theta);
      const nX=len===W?13:4;
      for(let j=0;j<nX;j++){
        const u=(j+.5-nX/2)*len/nX;
        if(len===W&&j===12)continue;
        if(len===W&&[4,6,8,10].includes(j)){
          entry(w,b,q,u,.513,-.068,3.132,null,0x793f3d);
          if(j===4)label(b,q,u,3.681,-1.682,3.603,.453,'restaurant');
        }else{
          frame(b,q,u,.869,-.101,1.552,2.54,(j+6)%12,0xe4dbc8);
          halfMoon(b,q,u,3.446,-.179,.783,0x445667,.163,edge);
        }
        for(let level=0;level<3;level++){
          const y=5.516+3.402*level;
          window(b,q,u,y,1.531,1.935,4+(level*7+j)%12);
          for(let k of [-1,1])trim(b,q,u+k*.886,y-.047,-.141,.135,2.134,.179,edge);
          if(level<2&&j%3===2&&len===W){
            trim(b,q,u,y-.232,-.358,2.579,.144,.826,cream);
            rails(b,q,u,-.759,y-.108,2.421,7,.911,gunmetal);
          }
        }
        trim(b,q,u-len/(2*nX),4.733,-.092,.492,10.534,.204,edge);
        halfMoon(b,q,u,16.49,-.117,.742,0x536675,.131,cream);
      }
      for(let y of [4.464,14.794,18.437])cornice(b,q,0,y,0,len,stone);
      for(let i=0;i<6;i++)wall(b,q,0,.444+i*.711,-.042,len,.034,0x9b4950);
    }
    for(let i=0;i<3;i++){
      const x=-1.263+i*8.544,half=3.445;
      trim(b,p,x,-1.682,-1.293,2*half,2.241,2.595,0xc0ad9c);
      for(let j=0;j<4;j++)trim(b,p,x,.396-.165*j,-2.791-j*.38,7.049,.174,.47,0x948b82);
      for(let k of [-1,0,1])classicalColumn(b,p,x+k*2.519,.545,-1.956,.449,14.562);
      cornice(b,p,x,14.842,-2.463,6.866);
      trim(b,p,x,15.383,-1.171,6.812,3.638,2.756,stone);
      halfMoon(b,p,x,16.909,-2.596,.84,0x6a747d,.198,cream);
      cornice(b,p,x,18.982,-2.548,6.877);
      // Low circular pediments above each projecting colonnade.
      for(let n=0;n<12;n++){
        const a=PI*(n/12),d=PI*((n+1)/12),pt=a=>at(p,x+3.067*Math.cos(a),19.453+1.267*Math.sin(a),-2.214);
        b.solid.tri(at(p,x,19.451,-2.203),pt(a),pt(d),stone,undefined,[-p.fx,0,-p.fz]);
        b.metal.rod(pt(a),pt(d),.091,cream,6);
      }
    }
    trim(b,p,-18.611,18.637,D*.5,12.374,2.642,D,stone);
    cornice(b,p,-18.611,21.014,0,12.381);
    trim(b,p,-18.603,21.492,D*.5,12.591,.229,D+.295,roofTone(b,0x6c6559));
    const x=19.477,z=3.947,R=5.718;
    const round=(y,h,r,col,rt=r)=>b.solid.rod(at(p,x,y,z),at(p,x,y+h,z),r,col,28,rt);
    round(-1.662,6.337,R,base);round(4.671,10.551,R,rose);round(15.22,5.126,R,stone);
    for(let y of [4.327,14.913,17.974,20.253])round(y,.322,R+.24,edge);
    for(let j=-1;j<5;j++){
      const a=j*PI/6;
      const q=face(p,x+R*Math.sin(a),0,z-R*Math.cos(a),-a);
      trim(b,q,-1.378,4.557,-.038,.226,10.582,.332,edge);
      for(let k=0;k<4;k++)window(b,q,0,.973+k*3.437,1.432,2.252,7+(k+j+2)%9,false,-.028);
      // Europa, OSM 133025378. Bukharov, Sep 2025, street view 0a1e4adb8.
      // The arched lower openings and pale vertical mullions follow the
      // existing drum. Keep thin painted details off the contact stream.
      if(j>=0&&j<=3){
        const border=0xf5ebdf;
        for(let level=0;level<4;level++){
          const y=.973+level*3.437;
          for(const d of [-.708,0,.708])wall(b,q,d,y,-.089,d?.083:.057,2.252,border);
          for(const u of [0,.715,2.201])wall(b,q,0,y+u,-.091,1.486,.051,border)
        }
        const arc=(a,r)=>at(q,Math.cos(a)*r,3.215+Math.sin(a)*r,-.098);
        for(let k=0;k<10;k++){
          const a=k*PI/10,c=(k+1)*PI/10;
          b.solid.tri(arc(a,0),arc(a,.677),arc(c,.677),0x445667,undefined,[-q.fx,0,-q.fz]);
          b.solid.quad(arc(a,.677),arc(a,.757),arc(c,.757),arc(c,.677),border);
        }
        for(const d of [-.342,0,.342])wall(b,q,d,3.2,-.111,.044,Math.sqrt(.677**2-d*d),border);
      }
      halfMoon(b,q,0,16.214,-.228,.734,0x4c5968,.191,salt);
    }
    for(let i=0;i<6;i++){
      const a=.008+.266*i;
      const q=face(p,x+(R+.189)*Math.sin(a),0,z-(R+.189)*Math.cos(a),-a);
      const [u,v,end,t]=cells.hotel;
      rect(b.letter,q,0,18.61,-.098,1.779,1.436,0xffffff,[mix(u,end,i/6),v,mix(u,end,(i+1)/6),t]);
    }
    for(let j=0;j<6;j++){
      const f=u=>(R+.157)*Math.cos(u*PI/12);
      // Alternating meridional panels, Wikimedia Commons 0a1e4adb8.
      const pt=(n,u)=>at(p,x+f(u)*Math.cos(n*PI/16),20.556+u*.5,z+f(u)*Math.sin(n*PI/16));
      for(let n=0;n<32;n++){
        const tone=n%2===0?0xf3ebdf:roofTone(b,0x722334);
        b.solid.quad(pt(n,j),pt(n+1,j),pt(n+1,j+1),pt(n,j+1),tone);
      }
    }
    // Tapered lantern and narrow ribs at the apex. Dimensions estimated
    // against the striped dome. Reuse its mesh and existing finial contact.
    const tip=(a,h,r)=>at(p,x+Math.cos(a)*r,h,z+Math.sin(a)*r);
    const profile=[[23.314,.93],[23.527,.94],[23.58,.786],[24.364,.58],[24.409,.635],[24.79,.084]];
    for(let i=0;i<12;i++){
      const a=i*TAU/12,c=(i+1)*TAU/12;
      for(let k=1;k<profile.length;k++){
        const [h,r]=profile[k-1],[H,R]=profile[k];
        b.solid.quad(tip(a,h,r),tip(c,h,r),tip(c,H,R),tip(a,H,R),k===3?0x5c6369:k===5?roofTone(b,gunmetal):salt)
      }
      b.solid.quad(tip(a-.055,23.58,.798),tip(a+.055,23.58,.798),tip(a+.055,24.364,.596),tip(a-.055,24.364,.596),salt)
    }
    pillar(b.metal,p,x,z,23.433,1.342,.073,gunmetal,.024);
  }

  function waterTower(w,b){
    // Baikalskaya 38. Sandstone on two storeys, then brick. Repaired
    // glazing and cornice seen in the regional heritage photo, Feb 2026.
    const p=plot(w,3940.133,22.473,.12);
    const R=4.254,upper=5.117,sand=0xb59368,brick=0xaa563a,iron=0x483e39;
    const n=8,t=PI/n;
    const vertex=(i,r,y)=>at(p,r*Math.sin(i*TAU/n-t),y,-r*Math.cos(i*TAU/n-t));
    // The shared procedural sheet has 16 units per row and 48 courses.
    const ring=(y,h,r,col,rt=r,units=0,rows=0)=>{
      const batch=units?b.masonry:b.solid;
      const uv=units?[0,0,units/16,rows/48]:undefined;
      for(let j=0;j<n;j++){
        batch.quad(vertex(j,r,y),vertex(j+1,r,y),vertex(j+1,rt,y+h),vertex(j,rt,y+h),col,uv,null,.788);
      }
    };
    // Close the shoulders and eaves without a disc through the windows.
    const returnBand=(y,inner,outer,c,down=false)=>{
      for(let j=0;j<n;j++){
        const a=vertex(j,inner,y),u=vertex(j,outer,y),v=vertex(j+1,outer,y),d=vertex(j+1,inner,y);
        if(down)b.solid.quad(d,v,u,a,c);
        else b.solid.quad(a,u,v,d,c);
      }
    };
    ring(-2.482,3.541,R+.141,0x896d4e,R+.141,4,10);
    returnBand(1.059,R,R+.141,0xbd9a74);
    ring(1.047,9.727,R,sand,R,5,37);
    for(let i=0;i<5;i++)ring(10.773+.173*i,.175,R+.169*i,0x967650,R+.169*(i+1));
    const rim=upper+.091;
    returnBand(11.629,R+.664,rim,0x69503a,true);
    ring(11.629,.36,rim,0x875038);
    returnBand(11.989,upper,rim,roofTone(b,0x887f75));
    ring(11.982,4.528,upper,brick,upper,14,51);
    const glass=paneUV(1);
    function arch(q,y){
      const h=1.307,spring=y+h,r=.527,normal=[-q.fx,0,-q.fz];
      wall(b,q,0,y-.055,-.039,1.164,h+.055,iron);
      rect(b.glass,q,0,y,-.056,1.054,h,0xbec5c9,glass);
      // A plain glazed fanlight, separate from the rectangular sash.
      // Seven wedges, with a larger faceted keystone at the crown.
      const pos=(a,r,d)=>at(q,r*Math.cos(a),spring+r*Math.sin(a),-d);
      for(let k=0;k<7;k++){
        const a=PI*k/7,u=PI*(k+1)/7,outer=k===3?.874:.792;
        b.solid.tri(at(q,0,spring,-.057),pos(a,r,.057),pos(u,r,.057),0x51606b,undefined,normal);
        b.solid.quad(pos(a,r,.069),pos(a,r+.058,.069),pos(u,r+.058,.069),pos(u,r,.069),iron);
        const A=pos(a+.009,r+.059,.031),B=pos(a+.009,outer,.031);
        const C=pos(u-.009,outer,.031),D=pos(u-.009,r+.059,.031);
        if(k===3){
          const m=at(q,0,spring+.726,-.096);
          b.solid.tri(A,B,m,0xb69a72,undefined,normal);
          b.solid.tri(B,C,m,0xc8ab83,undefined,normal);
          b.solid.tri(C,D,m,0x94724d,undefined,normal);
          b.solid.tri(D,A,m,0x816242,undefined,normal);
        }else b.solid.quad(A,B,C,D,k%2?0xa88962:0xae8f69);
      }
      wall(b,q,0,spring-.064,-.082,1.167,.095,iron);
      wall(b,q,0,y-.297,-.036,1.17,.258,0x967750);
      trim(b,q,0,y-.121,-.088,1.294,.081,.217,roofTone(b,0xc3a37e));
    }
    for(let i=0;i<n;i++){
      const a=i*TAU/n,dir=r=>face(p,r*Math.sin(a),0,-r*Math.cos(a),-a);
      const q=dir(R*Math.cos(t)),top=dir(upper*Math.cos(t));
      for(const y of [1.73,6.87])arch(q,y);
      // Corner brick pilasters, a double opening and a recessed frieze.
      wall(b,top,0,12.062,-.016,3.901,.177,0x763f31);
      wall(b,top,0,12.269,-.013,3.891,.064,0xc47855);
      wall(b,top,0,12.983,-.039,1.924,1.741,0x783c2a);
      wall(b,top,0,13.124,-.065,1.676,1.495,0x382b28);
      for(const side of [-1,1]){
        rect(b.glass,top,side*.402,13.195,-.081,.727,1.342,0xe1e8ef,glass);
        wall(b,top,side*.885,13.041,-.089,.105,1.593,0xb86746);
        trim(b,top,side*1.66,12.337,-.044,.287,3.189,.104,0x8f402b);
        wall(b,top,side*1.654,12.464,-.113,.122,2.874,0xb46343);
        wall(b,top,side*1.465,12.347,-.032,.061,3.114,0xca7654);
      }
      trim(b,top,0,13.006,-.087,1.92,.094,.255,roofTone(b,0x603e31));
      trim(b,top,0,14.644,-.051,1.993,.112,.162,0xbc6c46);
      wall(b,top,0,15.526,-.025,3.887,.274,0x743a29);
      for(let j=-3;j<=3;j++){
        trim(b,top,j*.528,15.799,-.073,.257,.248,.214,0xbf6a41);
        trim(b,top,j*.528,16.299,-.201,.143,.198,.437,0x584039);
      }
    }
    ring(16.043,.128,upper+.182,0xba9271);
    returnBand(16.043,upper,upper+.182,0x734b35,true);
    returnBand(16.171,upper,upper+.182,0x986549);
    returnBand(16.501,upper,upper+.43,0x513a30,true);
    ring(16.501,.228,upper+.43,iron);
    returnBand(16.714,upper+.43,upper+.504,iron,true);
    ring(16.714,1.129,upper+.504,roofTone(b,0x5a5151),.002);
    const fence=plot(w,3940,12.926);
    trim(b,fence,0,-1.52,0,22.646,2.416,.171,0x926348);
    trim(b,fence,0,.892,0,22.646,1.507,.146,0xc6cdc9);
    for(let i=-16;i<=16;i++)trim(b,fence,i*.678,.919,-.088,.053,1.477,.072,aluminium);
    for(let i of [-1,1])trim(b,fence,i*11.227,-1.76,6.45,.156,4.142,12.997,0xc2c4c0);
  }

  function lamps(w,b){
    const p=plot(w,3992.045,21.393,-.002),W=19.139,D=29.833;
    const espresso=0x4a3733,c=0xdfd7bd,R=3.717;
    const cx=W*.5-R;
    trim(b,p,-R/2,-1.272,D*.5,W-R,19.538,D,c);
    trim(b,p,cx+R*.5,-1.273,(D+R)*.5,R,19.536,D-R,c);
    for(const [x,z,width,phi,n] of [[-R/2,0,W-R,0,3],[W/2,(D+R)*.5,D-R,-PI/2,5],[-W*.5,D/2,D,PI/2,5]]){
      const q=face(p,x,0,z,phi);
      for(let i=0;i<5;i++)curtain(b,q,0,.335+i*3.539,-.038,width,2.687,Math.round(width/1.53),0xadb9c4);
      for(let i=0;i<n;i++){
        const u=width*((i+.5)/n-.5);
        trim(b,q,u,3.352,-.122,1.087,13.997,.226,espresso);
      }
      trim(b,q,0,.028,-.091,width,3.107,.11,espresso);
      curtain(b,q,0,.16,-.202,width,2.781,Math.round(width/2.008),0x655f59);
      for(let i=0;i<Math.round(width/5.235);i++)trim(b,q,-width*.5+1.217+5.14*i,.116,-.21,.437,3.267,.551,espresso);
      trim(b,q,0,17.137,-.208,width+.207,1.374,.547,c);
    }
    // Glazing turns the corner without a column. Each floor has its own rail.
    for(let j=0;j<8;j++){
      const theta=(j+.5)*PI/16,rad=R*Math.cos(PI/32);
      const q=face(p,cx+rad*Math.sin(theta),0,R-rad*Math.cos(theta),-theta);
      const span=2*R*Math.sin(PI/32);
      for(let i=0;i<5;i++){
        rect(b.glass,q,0,.019+i*3.535,0,span,2.799,0xd1dde1,paneUV(1));
        wall(b,q,0,2.808+i*3.535,0,span,.741,i?c:espresso);
      }
      trim(b,q,0,17.165,0,span+.035,1.324,.537,c);
    }
    const sign=face(p,cx+R*.707,0,R-R*.707,-PI/4);
    label(b,sign,0,2.862,-.418,2.868,.575,'cafe');
    trim(b,p,-1.809,17.638,D*.51,W-R+.187,.546,D,c);
    entry(w,b,p,-3.392,.188,-.313,2.714);
    frontWalk(w,b,p,0,-3.226,W+3,7.552);
    frontWalk(w,b,p,-3.395,-8.651,3.326,4.319);
  }

  function archive(w,b){
    const p=plot(w,4133.652,-38.175,-.006),W=38.129,D=15.077;
    const c=0xd4d8da,grey=0x9da4ac;
    trim(b,p,0,-1.69,D/2,W,22.545,D,c);
    trim(b,p,0,-.979,D/2,W+.14,4.117,D+.149,grey);
    trim(b,p,0,20.637,D/2,W+.441,.577,D+.441,roofTone(b,grey));
    for(const [x,z,len,theta]of[[0,0,W,0],[-W/2,D*.5,D,PI/2],[W/2,D*.5,D,-PI/2]]){
      const q=face(p,x,0,z,theta);
      const n=Math.floor(len/3.8);
      for(let j=0;j<n;j++){
        const a=((j+.5)/n-.5)*len;
        if(theta===0||j===n-1)for(let k=0;k<6;k++){
          window(b,q,a,.883+k*3.27,k<1?1.67:1.074,1.702,4+(k+j)%10,false,-.132);
        }
        trim(b,q,a-len/(2*n),3.161,-.051,.105,17.521,.107,grey);
      }
      for(let k=1;k<7;k++)wall(b,q,0,3.126*k+.011,-.085,len,.064,0xb0b6bb);
    }
    for(let i=0;i<10;i++){
      const point=(k,m)=>at(p,k*W/2,21.256+2.118*Math.sin(m*PI/10),D*m/10);
      b.metal.quad(point(-1,i),point(1,i),point(1,i+1),point(-1,i+1),roofTone(b,0x89949e));
      for(let k of [-1,1])b.solid.tri(at(p,W*k*.5,21.174,D*.5),point(k,i),point(k,i+1),c,undefined,[k*p.rx,0,k*p.rz]);
    }
    frontWalk(w,b,p,14.6,-14.53,4.376,29.362);
    entry(w,b,p,14.671,.243,-.237,3.872);
    screen(b,p,14.653,3.824,-.33,6.901,.901,'archive');
    // Recessed fence line behind the birches and the city bus shelter.
    for(let [x,z,n] of [[-2.179,-21.632,11],[19.344,-21.632,2]]){
      const len=n*2.888;
      trim(b,p,x,-1.282,z,len,1.522,.299,0x797275);
      for(let j=0;j<=n;j++)trim(b,p,x+len*(j/n-.5),-.016,z,.116,2.273,.114,0x483a39);
      rails(b,p,x,z,.178,len,n*9,1.817,0x463d3a);
    }
  }

  function library(w,b){
    const p=plot(w,4204.27,-13.216,.002),W=22.821,D=16.202;
    const color=0x8998a3,base=0x666b6b;
    trim(b,p,0,-1.71,D/2,W,7.215,D,color);
    trim(b,p,0,-1.77,D/2,W+.131,2.998,D+.155,base);
    trim(b,p,0,1.212,D/2,W+.28,.142,D+.341,0xe6ded0);
    hipped(b,p,W,D,5.543,1.796,0x797975,10.614);
    for(let [x,z,len,theta,n]of[[0,0,W,0,7],[-W/2,D*.5,D,PI/2,5],[W/2,D*.25,D/2,-PI/2,2]]){
      const q=face(p,x,0,z,theta);
      cornice(b,q,0,5.081,0,len);
      for(let k of [-1,1])trim(b,q,k*(len/2-.353),.152,-.102,.427,4.994,.198,0xcac8bc);
      for(let j=0;j<n;j++){
        const a=((j+.5)/n-.5)*(len-1.144);
        if(theta>0&&j===3){
          entry(w,b,q,a,.439,0,2.117);
          screen(b,q,a,3.941,-.142,3.353,.558,'library');
          continue;
        }
        frame(b,q,a,1.684,-.079,1.196,2.258,4+(j*3)%11);
        trim(b,q,a,1.451,-.144,1.926,.185,.301,0xe8e6d9);
        for(let l of [-1,1])trim(b,q,a+l*.694,1.597,-.143,.156,2.411,.236,cream);
        trim(b,q,a,3.996,-.154,1.719,.21,.313,cream);
        const point=(x,y)=>at(q,a+x,y,-.217);
        b.solid.tri(point(-.875,4.201),point(.875,4.201),point(0,4.49),cream,undefined,[-q.fx,0,-q.fz]);
        if(j%2===0)frame(b,q,a,.382,-.136,1.038,.455,2);
      }
    }
    const annex=face(p,14.988,0,8.11);
    trim(b,annex,0,-1.64,4.143,7.51,7.149,8.286,color);
    hipped(b,annex,7.515,8.323,5.532,1.248,0x797975,2.55);
    for(let j of [-1,1])window(b,annex,j*1.417,1.764,1.262,2.118,6);
  }

  function estate(w,b,s,d,W,D,H,levels,kind){
    const p=plot(w,s,d,.017,.101),col=[0xcbc1ad,0xb9ae9d,0xcac1b2][kind],white=0xe0ded6;
    const skin=[0x86513b,0x743f30,0x9a563c][kind],slate=0x393e40,basalt=0x2d3035;
    const base=10.305,storeys=levels-2,step=(H-base)/storeys;
    const pitch=kind===1?10:kind===0?5:7;
    // Towers rise out of a dark two-storey shopping podium. Storey counts
    // and crown heights are independent, per the OSM data for each volume.
    trim(b,p,0,-2.445,D/2,W,H+2.445,D,col);
    trim(b,p,0,H-.426,D/2,W+.472,.671,D+.472,roofTone(b,0x9d9891));
    trim(b,p,0,H+.193,D*.5,W*.51,2.675,D*.443,0x988a7e);
    trim(b,p,0,H+2.842,D*.5,W*.52,.24,D*.453,roofTone(b,gunmetal));
    const shades=[0xc0ad8e,skin,0x8c4c34,0xccbfa7,0x9b6c4a];
    for(const [x,z,len,theta,n] of [[0,0,W,0,pitch],[W*.5,D*.5,D,-PI/2,Math.floor(D/3.415)],[-W*.5,D*.5,D,PI/2,Math.floor(D/3.415)]]){
      const q=face(p,x,0,z,theta),a=len/n;
      for(let j=0;j<n;j++){
        const u=(j+.5-n/2)*a,recess=(j+kind)%3===1;
        const tint=shades[(j*3+kind)%shades.length];
        const corner=j===0||j===n-1;
        trim(b,q,u,base,-.074,a*.932,H-base,.119,corner?skin:recess?0x998770:col);
        trim(b,q,u-a*.5,base,-.293,.344,H-base,.711,corner?0x854c35:tint);
        if(!recess)trim(b,q,u,base,-.129,a*.664,H-base,.194,slate);
        for(let k=0;k<storeys;k++){
          const level=base+k*step;
          if(recess){
            wall(b,q,u,level+.088,-.156,a*.881,step-.134,0x4b4945);
            frame(b,q,u,level+.262,-.174,a*.684,step*.718,(j+2*k)%8,0x9eabb0);
            trim(b,q,u,level,-.418,a*.96,.211,.968,white);
            trim(b,q,u,level+.192,-.821,a*.889,.853,.11,k%3===0?slate:0x787777);
            trim(b,q,u,level+1.062,-.818,a*.922,.048,.077,night);
          }else{
            frame(b,q,u,level+.546,-.247,a*.559,step*.654,4+(j+k*3)%12,0xd4d0c4);
            trim(b,q,u,level+.145,-.232,a*.72,.19,.211,white);
          }
        }
      }
      trim(b,q,len*.5,base,-.296,.376,H-base,.771,skin);
    }
    // Deep blue projecting boxes interrupt the vertical brick piers.
    for(const [xo,phi,span] of [[kind===0?.135:-.147,0,kind===1?W*.465:W*.581],[-.078,PI*.5,D*.37]]){
      const q=phi?face(p,-W/2,0,D*.5,phi):p;
      const floors=[3,4,5][kind],x=xo*(phi?D:W),z=-1.876,y=H-step*(floors-.159);
      trim(b,q,x,y,z*.482,span,step*(floors-.048),-z,slate);
      for(let k=0;k<floors;k++)curtain(b,q,x,y+.287+step*.925*k,z-.014,span-.817,step*.925-.115,Math.max(3,Math.floor(span/1.49)),0x91a9b5);
      trim(b,q,x,y,z-.067,span+.066,.358,.495,basalt);
      for(let j of [-1,1])trim(b,q,x+j*(span*.5-.155),y,z-.041,.382,step*(floors-.05),.452,slate);
      trim(b,q,x,y+step*(floors-.273),z-.029,span,.489,.464,roofTone(b,gunmetal));
    }
    shops(w,b,p,W,D,kind,false);
  }
  function shops(w,b,p,W,D,kind,standalone){
    const slate=0x383c3e,col=0x473c35;
    trim(b,p,0,-1.967,D*.5,W+.186,11.816,D+.172,slate);
    trim(b,p,0,-2.312,D*.5,W+.229,3.263,D+.413,0x8c5745);
    trim(b,p,0,9.779,D*.5,W+.167,.524,D+.231,roofTone(b,slate));
    for(let [x,z,span,theta]of[[0,0,W,0],[-W*.5,D*.5,D,PI/2],[W*.5,D*.5,D,-PI/2]]){
      if(standalone&&theta)continue;
      const q=face(p,x,0,z,theta),n=Math.max(2,Math.round(span/5.271)),L=span/n;
      for(let j=0;j<n;j++){
        const a=(j+.5-n/2)*L;
        curtain(b,q,a,1.267,-.217,L-.323,3.472,3,0xa2a799);
        curtain(b,q,a,5.521,-.221,L-.314,3.143,3,0xb6b8ad);
        trim(b,q,a-L/2,1.001,-.407,.229,8.937,.712,j%3?slate:col);
        trim(b,q,a+(j%2?-1:1)*.674,1.204,-.283,.737,3.513,.155,0xcac3b5);
        if(j===1&&theta===0)entry(w,b,q,a,.987,-.504,2.611);
      }
      for(let y of [4.857,8.744])trim(b,q,0,y,-.412,span,.569,.827,slate);
      if(theta===0){
        if(kind!==2||standalone)label(b,q,0,9.056,-.833,Math.min(11.62,W*.838),.781,standalone?(kind===1?'coffee':'rent'):(kind===1?'shops':'retail'));
        if(kind===2&&!standalone)label(b,q,0,5.019,-.864,W*.746,.435,'retail');
      }
    }
    frontWalk(w,b,p,0,-2.232,W+1.227,4.774);
    const gap=1.5*W/Math.max(2,Math.round(W/5.271))-W*.5;
    for(let [lo,hi] of [[-W/2,gap-2.245],[gap+2.245,W/2]]){
      if(hi-lo<.44)continue;
      const x=(lo+hi)*.5;
      trim(b,p,x,-1.252,-3.721,hi-lo,1.494,.251,0x73574c);
      rails(b,p,x,-3.721,.21,hi-lo,Math.round((hi-lo)/.373),.862,gunmetal);
    }
    if(!standalone)frontWalk(w,b,p,gap,-10.761,3.434,12.691);
  }
  function flats(w,b){
    // Align the intermediate galleries to the footprint edges. The carriageway
    // rises by roughly two metres before the taller eastern end.
    estate(w,b,4470.731,-37.064,17.123,37.418,40,12,0);
    shops(w,b,plot(w,4486.116,-33.112,.014),20.472,17.952,1,true);
    estate(w,b,4512.356,-32.594,31.751,18.144,55,15,1);
    shops(w,b,plot(w,4539.344,-32.139,.018),22.218,17.845,2,true);
    estate(w,b,4562.665,-31.637,24.127,34.078,70,17,2);
    // House 104 (101122962), facing the shops. Follow the actual 54.6 m
    // edge of sector 009, leaving the central door and wall contacts intact.
    const y=w.ground(-16472.225,-13111.8);
    const q=axis(-16466.15,y,-13114.05,Math.atan2(-51.3,-18.7));
    trim(b,q,0,3.346,-.318,54.64,.19,.852,roofTone(b,0x7e8181));
    for(let n=-7;n<=7;n++){
      const x=n*3.64;
      if(n){
        rect(b.glass,q,x,.539,-.068,3.47,2.658,0x9daeb5,paneUV(Math.abs(n)%4));
        wall(b,q,x,.524,-.142,.068,2.734,aluminium);
        trim(b,q,x,2.61,-.109,3.54,.069,.081,aluminium);
      }
      if(n%3!==0||!n)continue;
      for(let floor=0;floor<3;floor++){
        const h=3.63+floor*3.02,closed=(floor+n+9)%3;
        trim(b,q,x,h,-.558,3.04,.138,1.116,0x99978c);
        trim(b,q,x,h+.13,-1.053,2.97,.816,.119,closed?0xb2aba0:0x757675);
        if(closed){
          rect(b.glass,q,x,h+.942,-1.103,2.93,1.737,0xaac0c9,paneUV((n+floor+12)%4+4));
          for(let j of [-1,1])wall(b,q,x+.49*j,h+.933,-1.158,.049,1.769,cream);
          trim(b,q,x,h+2.663,-.54,3.03,.099,1.168,roofTone(b,gunmetal));
        }else trim(b,q,x,h+.994,-1.057,3,.064,.083,gunmetal);
      }
    }
  }

  function wooden(w,b){
    const p=plot(w,4758.173,-14.442,.019),W=13.96,D=9.113;
    const wood=0x5d513e,green=0x5a8b76,grey=0x797771;
    trim(b,p,0,-1.482,D*.5,W,5.291,D,wood);
    trim(b,p,0,-1.811,D*.5,W+.145,2.214,D+.24,0x4e3e32);
    hipped(b,p,W,D,3.795,1.862,grey,6.767);
    trim(b,p,-2.945,4.294,D*.487,.599,1.785,.653,0x824e3d);
    for(let [x,z,len,theta,n] of [[0,0,W,0,5],[-W/2,D*.5,D,PI/2,3],[W/2,D*.5,D,-PI/2,3]]){
      const q=face(p,x,0,z,theta);
      for(let j=0;j<20;j++){
        beam(b.solid,q,-len*.5-.119,.411+.168*j,.037,len*.5+.119,.411+.168*j,.037,.103,j%3?wood:0x534533,6);
      }
      for(let j=0;j<n;j++){
        const a=(j+.5-n*.5)*(len-.597)/n;
        trim(b,q,a,.883,-.162,1.402,2.033,.159,0xdbcdb7);
        frame(b,q,a,1.072,-.272,.914,1.66,6+j);
        for(let k of [-1,1]){
          const u=a+k*.847;
          trim(b,q,u,.926,-.273,.518,1.94,.163,green);
          for(let h of [1.035,1.937]){
            wall(b,q,u,h,-.358,.387,.756,0x95ab94);
            wall(b,q,u,h+.064,-.369,.306,.631,green);
          }
          beam(b.solid,q,a,3.245,-.255,a+.711*k,2.963,-.255,.064,green,5);
        }
        trim(b,q,a,.865,-.297,1.272,.133,.281,green);
        trim(b,q,a,2.89,-.29,1.433,.108,.247,green);
        const point=(x,y)=>at(q,a+x,y,-.244);
        b.solid.tri(point(-.568,2.992),point(.568,2.992),point(0,3.245),green,undefined,[-q.fx,0,-q.fz]);
      }
      trim(b,q,0,3.678,-.182,len+.574,.139,.537,0x554937);
    }
    screen(b,p,-5.074,3.149,-.395,.602,.349,'number');
    boxWall(b,p,-9.843,-.236,5.615,.302,1.367,0xb05d43);
    for(let k of [-1,1]){
      const x=-9.843+2.736*k;
      trim(b,p,x,-.695,-.114,.394,2.429,.416,0x974930);
      trim(b,p,x,1.762,-.127,.534,.142,.5,roofTone(b,0x804d3e));
    }
    trim(b,p,-15.155,-.954,-.127,4.918,3.111,.189,0x35694a);
    for(let j=0;j<30;j++)trim(b,p,-17.554+j*.163,-.009,-.254,.099,2.156,.098,0x407857);
    // Flat sheet awning above the basement lights.
    b.metal.quad(at(p,-3.141,.186,-1.395),at(p,3.583,.186,-1.395),at(p,3.583,.801,-.047),at(p,-3.141,.801,-.047),0x357065);
  }
  function offices(w,b){
    const p=plot(w,4798.737,-27.253,-.021),W=30.283,D=21.817,H=34.187;
    const c=0xbbbdbb;
    trim(b,p,-8.591,-1.741,44.247,28.456,H+1.714,44.864,0xb6b8b8);
    trim(b,p,0,-1.768,D*.5+1,W,H+1.754,D-2,c);
    trim(b,p,-8.738,-1.721,D*.5,12.814,H+3.474,D,c);
    trim(b,p,12.774,-1.732,D*.5,4.741,H+4.021,D,c);
    trim(b,p,3.925,-1.73,2.193,12.479,H+.317,1.115,gunmetal);
    trim(b,p,0,32.257,1.471,22.28,1.192,1.206,c);
    for(let i=0;i<9;i++){
      const high=i>3,h=2.869+i*3.264;
      curtain(b,p,high?4.25:.423,h,high?.429:1.524,high?11.607:5.07,3.168,high?6:3,0x9ca6d4);
    }
    trim(b,p,4.275,15.419,.624,11.948,.672,2.133,0x424c59);
    trim(b,p,7.503,-.148,.901,10.155,15.476,1.685,c);
    const seed=rng(4114);
    for(const [x,z,span,theta,height]of[[-8.738,0,12.814,0,H+1.754],[12.774,0,4.741,0,H+2.246],
      [-W/2,D/2,D,PI/2,H+1.751],[7.504,.04,10.157,0,15.3]]){
      const q=face(p,x,0,z,theta);
      const n=Math.max(2,Math.round(span/3.756)),width=span/n;
      for(let k=0;k<Math.floor(height/3.474);k++){
        for(let i=0;i<n;i++){
          const u=width*(i+.5-n*.5);
          if(theta&&i>0&&i<n-1){
            if(i===1)curtain(b,q,0,.473+3.441*k,-.137,span-7.5,3.264,7,0xa7b0c5);
            continue;
          }
          if(seed()<.432)continue;
          frame(b,q,u,.881+k*3.428,-.059,width*(.326+.456*seed()),1.318+seed()*.449,Math.floor(4+seed()*9));
        }
      }
      for(let j=1;j<=Math.floor(span/1.49);j++)wall(b,q,j*1.49-span/2,.047,-.019,.021,height,0x979e9f);
      for(let j=0;j<Math.floor(height/1.662);j++)wall(b,q,0,j*1.662,-.018,span,.021,0x9da1a1);
    }
    frontWalk(w,b,p,0,-3.81,W+3.211,8.225);
    frontWalk(w,b,p,5.28,-12.631,3.369,11.328);
    frontWalk(w,b,p,-8.661,-12.635,3.136,11.328);
    entry(w,b,p,-8.773,.709,-.728,4.229);
    trim(b,p,-8.732,4.228,-1.121,12.831,.876,2.31,0xb44824);
    label(b,p,-8.731,4.289,-2.295,7.834,.74,'bank');
    entry(w,b,p,5.238,.305,-.317,4.412);
    const side=face(p,-22.826,0,45.078,PI*.5);
    for(let i=0;i<10;i++)curtain(b,side,0,.629+i*3.323,-.065,39.677,2.265,18,0x8e9da8);
  }

  // Baikalskaya 107. Two views published 03 May 2025 show the shallow
  // bow to the right of the entrance, with a louvred joint and a low
  // display ribbon. Only the cladding above the existing lintel moves.
  function cinemaReturn(b,q,span,H,joint){
    const {base,end}=joint;
    const S=b.solid,M=b.metal,seal=0x252d35;
    const y0=4.121,head=H+.1,panels=13;
    // Approximate curvature inside the existing plaza, in local metres.
    // All courses use the same vertices at the vertical joints.
    const pt=(t,y)=>at(q,(t-.5)*span,y,-.556-3.68*t*(1-t));
    const back=(t,y,z)=>at(q,(t-.5)*span,y,z);
    const levels=[5.542,7.665,9.824,11.993,14.394];
    // Crop out the stock sash. The blue glass has only dark flush seals.
    const [u,v,U,V]=paneUV(1),uv=[u+.028,v+.027,U-.031,V-.048];
    const panes=[0x717e8b,0x77848f,0x6c7785,0x75808b];
    // Muted colour fields stand in for changing advertising.
    const ribbon=[0x955e53,0xb16c51,0xa76b53,0x9f604a,0x895d59,0x92605d,
      0x966675,0x996e77,0x9b777e,0xab8385,0xae8382,0xc09485,0xbd927e];
    for(let k=0;k<panels;k++){
      const i=k/panels,j=(k+1)/panels,r=j-.044/span;
      const strip=(s,t,low,high,c,batch=S,cut)=>{
        batch.quad(pt(s,low),pt(t,low),pt(t,high),pt(s,high),c,cut)
      };
      strip(i,j,y0,4.197,seal);
      strip(i,j,4.197,5.416,ribbon[k]);
      strip(i,j,5.416,levels[0],seal);
      for(let m=0;m<levels.length-1;m++){
        const y=levels[m],top=levels[m+1];
        strip(i,r,y,top-.04,panes[(k+m)%4],b.glass,uv);
        strip(r,j,y,top-.04,seal);
        strip(i,j,top-.04,top,seal);
      }
      strip(i,j,levels[4],head,0x788089,M);
      S.quad(pt(i,head),pt(j,head),back(j,head,-.253),back(i,head,-.253),roofTone(b,0x67727c));
      S.quad(pt(j,y0),pt(i,y0),back(i,y0,-.5415),back(j,y0,-.5415),0x404347);
    }
    M.quad(pt(1,y0),back(1,y0,0),back(1,head,0),pt(1,head),0x495159);
    // The deep louvres run down the short angled side of the gold portal.
    const a=end-1.733,z=-.328,front=-.427;
    const atJoint=(x,y,d)=>at(base,x,y,d);
    wall(b,base,(a+end)/2,y0,z,end-a,head-y0,seal);
    const blade=(head-y0)/32;
    for(let i=0;i<32;i++){
      const y=y0+i*blade;
      M.quad(atJoint(a,y,front),atJoint(end,y,front),
        atJoint(end,y+blade*.81,z-.009),atJoint(a,y+blade*.81,z-.009),i%2?0x999d9d:0x909697);
    }
    M.quad(atJoint(end,y0,front),pt(0,y0),pt(0,head),atJoint(end,head,front),0x505961);
    S.quad(atJoint(a,head,front),atJoint(end,head,front),atJoint(end,head,-.253),atJoint(a,head,-.253),roofTone(b,0x868887));
    S.tri(atJoint(end,head,front),pt(0,head),atJoint(end,head+.017,-.031),roofTone(b,0x747c83));
  }

  function cinema(w,b){
    // Baikalskaya 107. The entrance cuts diagonally across the curved end.
    // OSM 857120838, 139491167, 9133250202. All lettering and posters drawn here.
    const p=plot(w,4876,-28,-.022),S=b.solid,M=b.metal,touch=S.contact;
    const honey=0xe5ad6e,copper=0xa25f38,slate=0x3b424a,pale=0xbac0bf,H=14.465;
    const ring=[[-43.02,3.94],[-5.95,3.52],[8.47,-.53],[13.84,.07],[20.93,3.58],[25.38,10.11],[25.95,36.15],[-43.53,35.53]];
    const mid=at(p,-10.514,H,19.351);
    const outline=ring.map(([x,z])=>{const [u,,v]=at(p,x,0,z);return [u,v]});
    touch?.house(857120838,outline,p.y-3,H+3);
    let joint;
    for(let i=0;i<ring.length;i++){
      const [x0,z0]=ring[i],[x1,z1]=ring[(i+1)%ring.length],span=Math.hypot(x1-x0,z1-z0);
      const theta=-Math.atan2(z1-z0,x1-x0),q=face(p,(x0+x1)/2,0,(z0+z1)/2,theta);
      wall(b,q,0,-2.314,0,span,H+2.316,slate);
      S.tri(at(p,x0,H,z0),at(p,x1,H,z1),mid,roofTone(b,gunmetal));
      trim(b,q,0,H-.27,-.118,span+.08,.37,.27,roofTone(b,i===0?honey:pale));
      if(i===0){
        for(const sign of [-1,1]){
          const x=sign*10.527;
          for(let k=0;k<13;k++)trim(b,q,x,3.74+k*.741,-.18,13.97,.702,.386,k%2?0x495058:0x424b51);
          screen(b,q,x,7.036,-.474,12.59,4.932,sign<0?'premiere':'lake');
        }
        for(let j=0;j<4;j++)curtain(b,q,0,.645+j*3.213,-.145,7.105,3.08,4,0x798489);
        trim(b,q,0,-.74,-.35,35.61,3.706,.72,night);
        curtain(b,q,0,.516,-.758,34.786,2.315,24,0x94a29f);
        trim(b,q,0,2.879,-1.289,35.86,.221,2.61,roofTone(b,slate));
        trim(b,q,0,13.46,-.218,span,.737,.46,honey);
        touch?.box(...at(q,0,-.74,-.376),q.h,35.61,.772,3.706,'cinema-wing');
      }else if(i<6){
        const N=Math.ceil(span/2.38);
        if(i===4)joint={base:q,end:span/2};
        if(i===5)cinemaReturn(b,q,span,H,joint);
        for(let j=0;j<(i===5?1:4);j++){
          const y=.596+j*3.318;
          curtain(b,q,0,y,-.08,span,3.276,N,j===0?0x657d89:0x748b98);
        }
        // Keep the original transom below the second course.
        if(i===5)trim(b,q,0,.596+3.318-.11,-.08,span,.135,.163,0x879397);
        for(let k=0;k<=N;k++)trim(b,q,span*(k/N-.5),.33,-.13,.065,H-.437,.096,0x31393e);
        // The operator's own night exterior at Baikalskaya 107 shows a
        // broad recessed two-level ribbon with dark spandrels above and
        // below, rather than equal uninterrupted glass on every floor.
        if(i<=3){
          const steel=0x323d46;
          wall(b,q,0,4.087,-.28,span-.056,.71,steel);
          wall(b,q,0,11.538,-.249,span-.055,1.97,steel);
          for(let j=0;j<N;j++){
            const u=span*((j+.5)/N-.5),W=span/N;
            // Unequal transoms and deep bronze piers. Original procedural
            // glass remains visible through the gaps; no photo or new draw.
            wall(b,q,u,8.781,-.263,W-.08,.102,0x485763);
            wall(b,q,u-W*.397,4.82,-.258,.077,6.69,0x42565f);
            if(!w.mobile&&j%2===0)wall(b,q,u,10.956,-.239,W-.179,.094,0x8e9da8)
          }
        }
        trim(b,q,0,.013,-.184,span,.464,.42,0x746e67);
        trim(b,q,0,3.878,-.263,span,.243,.557,pale);
        for(let j=0;j<N;j++)pillar(M,q,span*((j+.5)/N-.5),-.284,-.21,4.12,.082,aluminium);
      }else{
        for(let j=1;j<11;j++)wall(b,q,0,H*j/11,-.031,span,.04,gunmetal);
      }
    }
    for(const x of [-28,-17,-2,11]){
      trim(b,p,x,H,18,3.85,1.41,3.1,0x8b9192);
      trim(b,p,x,H+1.412,18,4.01,.15,3.28,roofTone(b,salt));
    }
    const q=face(p,19.78,0,3.91,-.646);
    // A deep, radiused gold frame. Both rolled edges return to the curtain wall.
    const loop=(w,h,r,z)=>{
      const a=[];
      for(let j=0;j<4;j++)for(let k=0;k<7;k++){
        const t=(j+k/6)*PI/2;
        a.push(at(q,(j===0||j===3?1:-1)*(w*.5-r)+r*Math.cos(t),10.34+(j<2?1:-1)*(h*.5-r)+r*Math.sin(t),z));
      }
      return a
    };
    const outside=loop(14.725,13.55,1.479,-3.393),inside=loop(12.481,11.354,.569,-3.393);
    const lip=loop(14.725,13.55,1.479,3.452),well=loop(12.481,11.354,.569,-1.52);
    for(let i=0;i<outside.length;i++){
      const j=(i+1)%outside.length;
      S.quad(outside[i],outside[j],inside[j],inside[i],honey);
      S.quad(lip[i],lip[j],outside[j],outside[i],w.winter&&i>=5&&i<=7?salt:0xbd7c47);
      S.quad(inside[i],inside[j],well[j],well[i],copper);
      S.tri(well[i],well[j],at(q,0,10.34,-1.519),slate,undefined,[-q.fx,0,-q.fz]);
      S.tri(lip[j],lip[i],at(q,0,10.34,3.452),copper,undefined,[q.fx,0,q.fz]);
    }
    for(let j=-8;j<=8;j++)trim(b,q,j*.692,4.774,-1.674,.449,11.14,.30,j%2?0x83817d:0x747570);
    screen(b,q,0,6.434,-1.996,10.202,4.71,'lake');
    label(b,q,0,12.73,-2.711,11.48,2.275,'film');
    cinemaFrame(w,b,q);
    // Glazed double doors under the suspended frame, handrails outside their sweep.
    trim(b,q,0,-.722,-.777,11.732,4.293,.68,slate);
    touch?.box(...at(q,0,-.722,-.777),q.h,11.732,.68,4.293,'cinema-doors');
    curtain(b,q,0,1.178,-1.151,10.395,2.362,10,0x52656b);
    for(let i=-5;i<=5;i++){
      trim(b,q,i*1.035,1.135,-1.226,.092,2.436,.095,pale);
      if(i%2)for(const sign of [-1,1])trim(b,q,i*1.035+sign*.156,2.096,-1.296,.044,.53,.056,aluminium);
    }
    for(let j=0;j<9;j++){
      const z=-5.94+j*.39,y=.108+j*.131;
      S.box(q,0,-.264,z,12.11+2.17*(1-j/8),y+.264,.394,w.winter?0xe1e3e4:j%2?0x989a97:0xa2a39f);
      touch?.stepTop(S);
      trim(b,q,0,y-.037,z-.197,12.11+2.17*(1-j/8),.039,.036,pale);
    }
    S.box(q,0,-.264,-1.914,12.114,1.42,1.462,roofTone(b,0xa6a8a5));touch?.stepTop(S);
    for(const x of [-5.918,-3.465,3.465,5.918]){
      for(let j=0;j<=4;j++)pillar(M,q,x,-5.945+j*.816,.047+j*.263,1.025,.035,aluminium);
      for(const y of [.472,1.013])beam(M,q,x,y,-5.993,x,y+1.075,-2.616,.039,aluminium);
    }
    // Open paving wraps the entrance and connects the OSM footway to the stop.
    frontWalk(w,b,p,-11.52,-5.867,65.357,19.673);
    frontWalk(w,b,p,31.98,7.94,21.64,47.30);
    // Diagonal link from the theatre forecourt to the Baikalskaya crossing.
    frontWalk(w,b,face(p,48.4,0,-10.94,.759),0,0,23.32,3.34);
    frontWalk(w,b,p,11.491,-13.22,20.64,4.61);
    const x=-16347.66,z=-12944.27,y=w.contactGround(x,z,w.route.past(x,z))+.163;
    const a=axis(x,y,z,p.h-.52),c=0x554d3e;
    // Bronze figure with a lowered head, one wrist turned up and flowers behind.
    pillar(S,a,0,0,-.16,.234,.533,0x716d64);
    touch?.circle(x,y-.155,z,.36,2.225,'cinema-sculpture');
    for(const f of [-1,1]){
      trim(b,a,.166*f,.079,-.064,.138,.099,.298,c);
      pillar(M,a,.166*f,0,.124,.894,.069,c,.107);
      beam(M,a,.167*f,1.468,0,.317*f,1.195,-.058,.079,c);
    }
    pillar(M,a,0,0,.926,.643,.233,c,.195);
    pillar(M,a,0,-.061,1.536,.287,.116,c,.143);
    pillar(M,a,0,-.063,1.821,.089,.144,0x443b33,.072);
    beam(M,a,.317,1.195,-.058,.019,1.369,-.373,.065,c);
    beam(M,a,-.317,1.195,-.058,-.195,1.044,.235,.061,c);
    for(let j=-1;j<2;j++){
      beam(M,a,-.195,1.044,.235,-.45+.076*j,1.457-.068*j*j,.32,.017,c);
      pillar(M,a,-.45+.076*j,.32,1.44-.068*j*j,.089,.05,c,.068);
    }
  }
  function catering(w,b){
    const p=plot(w,4964,11.914,.005);
    const turquoise=0x26636b,base=0x135663;
    trim(b,p,-.836,-1.137,6.933,13.915,4.916,9.857,turquoise);
    trim(b,p,0,-1.152,1.189,8.82,4.812,2.378,base);
    for(let [x,z,span,theta]of[[0,0,8.82,0],[6.176,4.938,5.849,-PI*.5],[-7.763,5.083,5.719,PI*.5]]){
      const q=face(p,x,0,z,theta);
      curtain(b,q,0,.471,-.095,span,2.314,Math.round(span/1.315),0x86babc);
      trim(b,q,0,2.879,-.188,span+.167,.643,.528,0xcfdbd3);
    }
    frontWalk(w,b,p,0,-1.456,13.478,4.798);
    for(let k of [-1,1])pillar(b.metal,p,k*4.156,-2.976,-.429,3.405,.063,base);
    for(let i=0;i<12;i++){
      const pt=(j,k)=>at(p,-.681+k*7.385,3.638+1.625*Math.sin(j*PI/12),-.095+j*.787);
      b.metal.quad(pt(i,-1),pt(i,1),pt(i+1,1),pt(i+1,-1),roofTone(b,base));
      for(let k of [-1,1])b.solid.tri(at(p,-.681+k*7.385,3.629,4.337),pt(i,k),pt(i+1,k),night,undefined,[k*p.rx,0,k*p.rz]);
    }
    b.metal.quad(at(p,-4.455,2.887,-3.136),at(p,4.455,2.887,-3.136),at(p,4.455,3.641,-.096),at(p,-4.455,3.641,-.096),roofTone(b,base));
    trim(b,p,0,2.675,-3.16,8.965,.236,.156,turquoise);
    trim(b,p,-.52,.04,-.191,1.798,2.726,.129,0xa0a4a2);
    frame(b,p,-.52,.104,-.282,1.517,2.416,1,0x8db4bc);
    trim(b,p,-.52,.028,-.343,.083,2.535,.067,aluminium);
    for(let k of [-1,1])trim(b,p,-.52+k*.187,.799,-.397,.033,.479,.054,cream);
    for(let k of [-1,1])pillar(b.metal,p,k*1.512,-.093,3.52,1.183,.036,aluminium);
    label(b,p,0,3.664,-.193,5.816,1.291,'catering');
  }

  // Baikalskaya 121, four-storey block 101150629. The taller extension
  // behind it is a separate building. May 2026 published winter view.
  function courtFront(b,p,W,h){
    const cx=3.344,pitch=3.096,half=4.5*pitch,left=cx-half,right=cx+half;
    const ivory=0xe5e3dc,ash=0xb0aca5,stone=0xd0b996,slate=0x364f55;
    const S=b.solid,front=(x,y,d,w,t,c)=>wall(b,p,x,y,-d,w,t,c);
    // Shallow cladding in the existing solid batch. Returns close the
    // recesses without registering a new row of columns on the walkway.
    function pier(x,y,w,t,d,c){
      front(x,y,d,w,t,c);
      const a=x-w/2,u=x+w/2;
      for(const s of [-1,1]){
        const edge=s<0?a:u,z=s<0?0:-d,v=s<0?-d:0;
        S.quad(at(p,edge,y,z),at(p,edge,y,v),at(p,edge,y+t,v),at(p,edge,y+t,z),ash);
      }
      S.quad(at(p,a,y+t,-d),at(p,u,y+t,-d),at(p,u,y+t,0),at(p,a,y+t,0),roofTone(b,c));
      S.quad(at(p,a,y,0),at(p,u,y,0),at(p,u,y,-d),at(p,a,y,-d),0x858889);
    }
    // Cell 1 has no baked mullion. Add the white T only once.
    const glassUV=paneUV(1),tones=[0xaeb8b8,0x99a9ae,0xbbc0b7,0x879aa2];
    function sash(x,row,i){
      const y=1.923+row*3.887,w=1.819,t=2.024;
      front(x,y-.068,.119,w+.143,t+.121,ash);
      rect(b.glass,p,x,y,-.139,w,t,tones[(i+row*3)%4],glassUV);
      for(const s of [-1,1])front(x+s*(w/2-.041),y,.159,.083,t,ivory);
      for(const dy of [0,t-.085,t-.506])front(x,y+dy,.16,w,.084,ivory);
      front(x,y,.163,.082,t-.477,ivory);
    }
    // Five warm panels framed by two pairs of graphite bands.
    front(cx,.294,.084,2*half,4.826,slate);
    front(cx,5.12,.084,2*half,h-5.12,ivory);
    for(let i=-4;i<=4;i++){
      const x=cx+i*pitch,pair=Math.abs(i)>2;
      if(Math.abs(i)>1)sash(x,0,i+4);
      front(x,5.12,.096,pair?pitch:2.092,10.674,pair?slate:stone);
      for(let k=1;k<4;k++)sash(x,k,i+4);
      if(!pair)for(const y of [8.771,12.658])front(x,y,.107,2.092,.031,0x947e68);
    }
    for(let i=-5;i<=4;i++){
      const x=cx+(i+.5)*pitch;
      if(Math.abs(i+.5)===3.5){
        for(let k=1;k<4;k++)pier(x,1.858+k*3.887,.833,2.209,.249,ivory);
      }else pier(x,4.991,.989,10.813,.283,ivory);
    }
    pier(cx,15.69,2*half+.989,h-15.69+.211,.295,ivory);
    for(let i=-8;i<=8;i++)front(cx+i*pitch/2,15.696,.309,.019,h-15.501,ash);
    for(const y of [16.434,17.163])front(cx,y,.311,2*half+.98,.022,ash);
    // Simplified bronze crest in relief below the flagstaff.
    const pt=(x,y)=>at(p,cx+x,16.732+y,-.362);
    const tri=(a,c,d,col)=>b.metal.tri(pt(...a),pt(...c),pt(...d),col,undefined,[-p.fx,0,-p.fz]);
    for(const s of [-1,1]){
      for(let k=0;k<4;k++){
        const y=.193-k*.154;
        const a=[s*.062,y-.216],u=[s*(.702-k*.062),y+.497],v=[s*.097,y+.147];
        tri(s<0?v:a,u,s<0?a:v,0x917144)
      }
    }
    tri([0,-.741],[.321,.33],[-.321,.33],0x745939);
    // The original left glazed end stops at -W/2+8.4645.
    for(const s of [-1,1]){
      const a=s<0?-W/2+8.465:right+.4945,u=s<0?left-.4945:W/2;
      const span=u-a,n=s<0?5:6,x=(a+u)/2;
      front(x,.407,.091,span,4.169,slate);
      for(let i=0;i<n;i++){
        const pos=a+span*(i+.5)/n;
        for(let row=0;row<4;row++)sash(pos,row,i);
      }
      for(let i=1;i<2*n;i++)front(a+span*i/(2*n),4.581,.033,.021,11.726,0xa99479);
      for(let j=0;j<9;j++)front(x,4.656+1.297*j,.034,span,.019,0xa89173);
      pier(x,16.322,span,1.348,.456,ivory);
      const pipe=s<0?u-span/n:a+span/n;
      pier(pipe,.239,.133,16.085,.262,0xd7d4c7);
    }
  }

  function court(w,b){
    const p=plot(w,5156.394,-46.458,.289),W=71.921,D=18.962,H=17.945;
    const green=0x465b61,sand=0xcab58c;
    for(let [q,W,D,levels,rear]of[[p,71.921,18.962,4,false],[plot(w,5095.54,-39.512,-.056),9.089,32.888,5,true]]){
      const h=levels*3.891+2.104;
      trim(b,q,0,-2.651,D*.5,W,h+2.643,D,sand);
      trim(b,q,0,-1.759,D*.5,W+.163,3.185,D+.147,green);
      trim(b,q,0,h-.51,D*.5,W+.456,.618,D+.392,roofTone(b,0xbec5bf));
      for(let [x,z,span,theta]of[[0,0,W,0],[-W*.5,D*.5,D,PI/2],[W*.5,D*.5,D,-PI/2]]){
        const base=face(q,x,0,z,theta),n=Math.floor(span/3.545);
        if(!rear&&theta>0)continue;
        if(!rear&&theta===0){
          courtFront(b,base,W,h);
          continue;
        }
        for(let j=0;j<n;j++){
          const a=span*((j+.5)/n-.5);
          for(let k=0;k<levels;k++){
            const wide=!rear&&(j===2||j===n-3||j%5===3);
            if(wide)wall(b,base,a,.427+k*3.887,-.045,span/n,3.851,green);
            frame(b,base,a,1.923+3.887*k,-.094,1.979,1.766,6+(j*3+k)%9);
          }
        }
        for(let j=1;j<Math.round(span/1.451);j++)wall(b,base,j*1.451-span*.5,0,-.026,.018,h,0xa79674);
        for(let j=0;j<levels*3;j++)wall(b,base,0,.672+j*1.295,-.031,span,.018,0xa39277);
      }
    }
    trim(b,p,-W/2+4.169,0,D*.5,8.591,H+1.672,D+.938,green);
    for(let i=0;i<4;i++)curtain(b,p,-W/2+4.16,1.388+3.973*i,-.542,6.159,2.851,3);
    const side=face(p,-W*.5-.158,0,D*.5,PI*.5);
    for(let j=0;j<4;j++)curtain(b,side,1.613,1.938+j*3.881,-.066,8.229,2.516,4);
    frontWalk(w,b,p,3.38,-4.346,13.532,9.942);
    frontWalk(w,b,p,3.38,-15.733,4.718,13.773);
    for(let k of [-1,1])entry(w,b,p,3.344+k*1.729,.784,-.268,3.139);
    trim(b,p,3.364,4.033,-1.261,9.242,1.561,3.116,0xe2e0d9);
    for(let i=-3;i<=3;i++)wall(b,p,3.364+i*1.155,4.04,-2.828,.019,1.535,0xb4afa3);
    wall(b,p,3.364,5.505,-2.833,9.242,.089,roofTone(b,0xbabcb6));
    label(b,p,3.342,4.285,-2.847,8.677,1.097,'court');
    flag(b,p,3.36,H-.093,.641);
    for(let k of [-1,1]){
      const x=3.317+19.731*k;
      trim(b,p,x,-1.855,-14.051,29.153,2.092,.231,0x655f59);
      rails(b,p,x,-14.117,.221,29.127,115,1.865,night);
      for(let j=0;j<9;j++)trim(b,p,x-14.521+j*3.638,-.021,-14.053,.168,2.353,.174,gunmetal);
    }
  }

  return [
    [14,(w,b)=>mark(b,'aistenok',()=>theatre(w,b))],
    [15,(w,b)=>{novy(w,b);europe(w,b);waterTower(w,b);lamps(w,b)}],
    [16,(w,b)=>{archive(w,b);library(w,b)}],
    [18,flats],
    [19,(w,b)=>{wooden(w,b);offices(w,b);mark(b,'barguzin',()=>cinema(w,b));catering(w,b)}],
    [20,court]
  ];
}
