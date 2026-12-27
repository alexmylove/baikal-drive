// Original two-tone engravings inspired by the documented subjects of the
// nine bronze panels. No archived photographs are loaded into the renderer.
import * as T from 'three';
import {rng} from './route.js';
import {Batch,boardTexture} from './mesh.js';

const dark='#332f29',grey='#857863',mid='#655846',light='#beb4a2',white='#e5ded2';
function panel(c,i,rand){
  const poly=(a,fill=dark,stroke=grey,w=.55)=>{
    c.beginPath();
    for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke();}
  };
  const oval=(x,y,w,h,fill=light,m=grey,t=.48)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);
    if(fill){c.fillStyle=fill;c.fill();}
    if(m){c.strokeStyle=m;c.lineWidth=t;c.stroke();}
  };
  const patch=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  const line=(a,m=light,w=.47)=>poly(a,null,m,w);
  const local=(x,y,k,f,flip=1)=>{
    c.save();c.translate(x,y);c.scale(k*flip,k);f();c.restore();
  };
  const face=(x,y,k,mode,flip=1)=>local(x,y,k,()=>{
    poly([-20,42,-19,26,-16,18,-8,14,-4,12,4,12,8,14,17,18,21,29,23,42],dark,light,.76);
    poly([-6,12,5,12,4,18,0,23,-4,17],mid,grey);
    poly([-9,14,-5,12,0,23,5,12,9,14,6,22,3,21,0,25,-6,19,-7,22],light,dark);
    line([-9,15,-9,24,-3,27,0,39],grey,.862);
    line([7,15,12,21,3,31,-1,42],grey,.56);
    poly([-7,1,-7,-5,-4,-9,3,-9,7,-4,7,5,5,10,1,13,-3,11,-6,8],light,dark,.72);
    poly([-6,-5,-3,-8,4,-8,7,-4,6,8,3,11,1,11,3,8,5,3,4,0,-1,-3,-6,-2],grey,null);
    poly([-4,2,-1,2,-2,5,-4,6,-3,9,-6,7],white,null);
    line([-5,-1,-3,-2,-1,-1],dark,.64);line([1,-.8,3,-1,5,0],dark,.67);
    oval(-3.2,.7,.876,.47,dark,null);oval(2.42,.61,.961,.46,dark,null);
    line([.1,1,-1,4,1,4.52],dark,.54);
    line([-2.3,7,0,6.6,2.65,7],dark,.604);line([-1,8.12,1,8.14],white,.568);
    if(mode===0){
      poly([-8,-4,-10,-6,-5,-10,5,-11,11,-8,8,-4,-1,-4,-9,-3],mid,light);
      poly([-9,-3,-4,-5,4,-4,0,-2],dark,grey);
    }else if(mode===1){
      poly([-10,16,-11,3,-8,-7,-2,-12,6,-9,9,-4,11,15,5,12,6,3,4,-6,-3,-7,-7,1,-6,11],light,grey);
      line([-7,-5,-9,4,-9,13],mid,.824);line([4,-7,7,-3,8,9],mid,.819);
    }else{
      poly([-8,-3,-8,-9,-3,-13,7,-11,8,-7,7,-2,3,-7,-2,-5],dark,grey);
      line([-7,-8,-4,-11,4,-10],light,.64);
    }
    for(let j=0;j<12;j++){
      const x=-16+rand()*31;
      line([x,21+rand()*7,x+rand()*4-2,33+rand()*8],mid,.344);
    }
    for(let j=0;j<3;j++)oval(1,28+j*5,.57,.566,grey,null);
  },flip);
  function truck(x,y,k){
    local(x,y,k,()=>{
      poly([-31,7,-30,-7,-22,-9,-13,-18,8,-18,9,-6,29,-5,32,8],grey,light,.933);
      poly([-21,-9,-13,-16,-4,-16,-4,-9],dark);
      poly([-2,-16,6,-16,7,-9,-1,-9],dark);
      patch(-29,-4,59,12,mid);
      line([-32,7,-31,10,32,10,30,7],light,.937);
      for(const u of [-19,18]){
        oval(u,8,6.2,6.33,dark,white,.813);
        oval(u,8,4.6,4.6,null,grey,.71);
        oval(u,8,2.288,2.288,light);
      }
      for(let j=0;j<10;j++)line([10+j*1.989,-3,10+j*1.989,3],grey,.62);
    });
  }
  function factory(){
    poly([-2,47,-2,16,19,7,19,19,42,8,42,19,69,7,69,19,103,4,103,47],mid,light);
    for(let j=0;j<10;j++)for(let row=0;row<2;row++){
      const x=1+j*10,y=21+row*11;
      patch(x,y,7,8,grey);patch(x+.84,y+.797,5.32,6.4,dark);
      line([x+3.45,y,x+3.45,y+8],grey);
    }
  }
  patch(0,0,100,120,dark);
  for(let n=0;n<230;n++){
    const x=rand()*112-6,y=rand()*123;
    line([x,y,x+rand()*8,y+5],n%2?mid:grey,.132);
  }
  if(i===0){
    factory();
    for(let j=0;j<6;j++)face(6+17*j,48,.428,j%3);
    truck(31,83,.837);face(78,74,1.272,2,-1);
  }else if(i===1){
    for(let j=0;j<3;j++){
      const y=4+j*18;
      poly([0,y,64,y+2,91,y+11,101,y+12,101,y+19,10,y+13],mid,grey);
      for(let k=0;k<8;k++)patch(4+k*10,y+6+k*.25,6,3.98,grey);
    }
    face(21,73,1.379,0);face(55,69,1.427,0);face(86,75,1.313,2);
  }else if(i===2){
    poly([0,47,19,17,48,25,82,6,101,32,99,51,2,63],grey,light);
    poly([-4,36,13,39,39,31,76,45,103,38,100,64,2,57],mid,dark);
    for(let j=0;j<8;j++)face(6+13*j,34-rand()*12,.316,j%2);
    for(let j=0;j<115;j++){
      const x=rand()*108,y=51+rand()*66;
      line([x,y,x+4,y-2,x+10,y-2,x+4,y+1,x,y],rand()>.5?grey:light,.581);
    }
    face(32,70,1.612,1);
  }else if(i===3){
    for(let k=0;k<5;k++)line([-3,6+10*k,92,76+10*k],grey,.88);
    poly([15,-7,13,39,21,44,74,55,85,18,74,22,51,18,24,10],mid,light,.93);
    for(let j=0;j<6;j++)face(7+j*17,54+rand()*11,.696,j%2);
    face(31,86,1.127,0);face(72,73,1.241,1);
  }else if(i===4){
    factory();face(17,62,1.176,2);face(70,49,1.841,0);
    for(const x of [37,65,84]){
      oval(x,105,19.01,17.267,mid,light,1.27);
      for(let j=0;j<3;j++)oval(x,105,13-j*3,11-j*3,dark,grey,.968);
    }
  }else if(i===5){
    poly([-7,42,8,37,35,39,41,9,49,8,54,38,85,34,98,19,101,45,51,48,46,74,38,73,34,48,0,47],grey,light);
    oval(9,43,2.552,12.614,dark,light);
    face(19,81,1.476,0);face(48,76,.833,0);face(79,70,1.966,2,-1);
  }else if(i===6){
    factory();
    face(32,47,1.101,1,-1);face(73,51,1.383,1);
    poly([-6,95,13,87,42,86,79,91,101,106,100,116,7,111],light,grey);
    face(19,84,.58,2);
    for(let k=0;k<8;k++)line([36+k*7,88+k*.51,46+k*7,112],mid,.46);
  }else if(i===7){
    factory();
    face(21,46,1.391,2);face(63,57,2.794,1,-1);
    for(let k=0;k<8;k++)line([7+k*3,84,29+k*3,115],grey,1.263);
  }else{
    for(let j=0;j<7;j++){
      face(8+13.3*j,36+j*.662,.938,0);
      line([j*14+5,4,j*14+9,104],light,.727);
    }
    poly([-3,86,8,79,18,79,18,69,34,69,34,81,62,81,62,70,94,70,94,101,0,101],mid,light);
    line([14,69,38,69,36,64,16,64,14,69],light,1.31);
    patch(67,74,9,10,dark);patch(80,74,9,10,dark);
    oval(8,89,6,9,grey,white);
    for(let j=0;j<5;j++){
      oval(19+j*16,102,7.218,7.317,dark,white,.813);
      oval(19+j*16,102,4.981,4.981,null,grey,.71);
    }
    line([15,104,75,99,81,101],light,1.996);
  }
  for(let j=0;j<36;j++)line([j*3,0,j*3-18,120],mid,.113);
}
function artwork(){
  const rand=rng(1945),width=288,height=344;
  return boardTexture(width*3,height*3,c=>{
    for(let i=0;i<9;i++){
      c.save();c.translate(i%3*width,Math.floor(i/3)*height);c.scale(width/100,height/120);
      c.beginPath();c.rect(0,0,100,120);c.clip();panel(c,i,rand);c.restore();
    }
    const a=c.getImageData(0,0,width*3,height*3),p=a.data;
    for(let i=0;i<p.length;i+=4){
      const noise=(rand()-.5)*23;
      const v=.53*p[i]+.37*p[i+1]+.1*p[i+2]+noise;
      p[i]=v*1.024;p[i+1]=v*.99;p[i+2]=v*.941;
    }
    c.putImageData(a,0,0);
  });
}
export function attachPanels(root,corners){
  if(typeof document==='undefined')return;
  const batch=new Batch();
  corners.forEach((v,i)=>{
    const u=i%3/3,t=1-Math.floor(i/3)/3;
    batch.quad(...v,0xffffff,[u+.001,t-1/3+.001,u+1/3-.001,t-.001]);
  });
  const mat=new T.MeshStandardMaterial({map:artwork(),roughness:.629,metalness:.409});
  mat.userData.local=true;
  const mesh=batch.emit(root,mat,false,true);
  mesh.name='Девять панно · графическая реконструкция';
}
