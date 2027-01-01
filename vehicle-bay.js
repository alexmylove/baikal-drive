// Local silhouettes on Baikalskaya. Coordinates measured against the OSM
// footprints in data/city.json. Visual notes for the frontage, roof shapes
// and colours are in qa/vehicle/baikal.md. No map tiles or panorama images.
import * as T from 'three';
import {mark} from './history-tags.js';
import {retailWindows} from './city-ring.js';
import {westFrontages,westIds,westLetters} from './vehicle-bay-west.js';
import {axis,at,Batch,boardTexture} from './mesh.js';
import {clamp,mix,rng} from './route.js';

export const bayIds=[...westIds,
  128489317,128489319,80579622,410255567,265156856,649408402,
  410265668,656403283,410265655,410265667,354728686
];

const PI=Math.PI,TAU=2*PI;
const salt=0xefece6,aluminium=0xbcbfc0,gunmetal=0x444a50,night=0x1d262e;
const cobalt=0x116bb3,azure=0x347fb7,brick=0xc37447,concrete=0xa79d91;
const up=[0,1,0];

// Local X runs left-to-right as seen from across the carriageway, Z away
// from the viewer, Y up. The facade is on the line z=0.
function place(w,s,d,skew=0,lift=.19){
  // Station labels in the field notes predate the reroute via Sovietskaya.
  const q=w.route.at(s+489,d);
  const y=w.paving?.(q.x,q.z)??w.ground(q.x,q.z)+.147;
  const h=q.h+Math.sign(d)*PI/2+skew;
  return axis(q.x,y+lift,q.z,h);
}
function face(p,x,y,z,phi=0){return axis(...at(p,x,y,z),p.h+phi)}
const roofTone=(b,col)=>b.winter?0xe1e6e9:col;
const trim=(b,p,x,y,z,width,height,depth,col)=>b.solid.box(p,x,y,z,width,height,depth,col);


// Reusable material sheets. Reflected skylight is supplied by the same
// scene.environment as the car. Curtains and unlit rooms vary per pane.
let finishCache;
const signPaths={
  lis:[8,8,1050,157],led:[8,175,1050,96],park:[1068,8,964,277],
  sber:[8,285,652,121],cafe:[668,285,391,121],colour:[1068,300,719,503],directory:[1794,300,244,503],
  fabric:[8,423,656,104],appt:[667,422,390,104],
  flowers147:[8,934,309,81],pickup149:[327,934,246,81],hearing149:[583,934,474,81],
  canopy:[8,537,1049,123],shop:[8,677,1049,246],entry:[1068,813,964,197]
};
function signs(c){
  const rnd=rng(206);
  function draw(name,fn){
    const [x,y,w,h]=signPaths[name];c.save();c.translate(x,y);
    c.beginPath();c.rect(0,0,w,h);c.clip();c.textAlign='center';c.textBaseline='middle';
    fn(w,h);c.restore();
  }
  function text(s,x,y,t,col,w){
    c.fillStyle=col;c.font='900 '+t+'px Arial';c.fillText(s,x,y,w);
  }
  function plane(col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
  draw('lis',(w,h)=>{
    for(let i=0;i<6;i++)text('ЛИСИХА'[i],226+146*i,92,175,'#12569d',144);
    c.translate(88,93);c.scale(1.34,.66);
    for(let i=0;i<2;i++){
      c.beginPath();c.moveTo(-26,-6);c.lineTo(32,-92);c.lineTo(3,-4);c.lineTo(-45,58);c.closePath();
      c.fillStyle=i?'#cf2b27':'#145c95';c.fill();c.rotate(PI);
    }
  });
  draw('led',(w,h)=>{
    plane('#ffe862',0,0,w,h);
    text('ПОЛИГРАФИЯ • НАРУЖНАЯ РЕКЛАМА',w/2,40,52,'#172a38',w*.924);
    text('ИЗГОТОВЛЕНИЕ  ·  ПЕЧАТЬ  ·  МОНТАЖ',w/2,76,23,'#324027',w*.81);
  });
  draw('park',(w,h)=>{
    const colours=['#279f4e','#458f35','#94b439','#d4c32d','#f69e23','#e36752','#9f458d','#384a9e'];
    for(let n=0;n<8;n++){
      c.save();c.translate(w/2,157);c.rotate(-1.16+.33*n);
      c.fillStyle=colours[n];c.beginPath();c.ellipse(0,-95,18,59,0,0,TAU);c.fill();c.restore();
    }
    plane('#fff2df',4,165,w-8,108);
    text('ЦВЕТНОЙ ПАРК',w/2,218,104,'#792c28',w*.966);
  });
  draw('sber',(w,h)=>{
    plane('#d4dbd9',0,0,w,h);text('СБЕР',w/2+57,69,106,'#318657',436);
    c.strokeStyle='#288957';c.lineWidth=12;c.beginPath();c.arc(103,59,41,.03,TAU-.714);c.stroke();
    c.beginPath();c.moveTo(67,36);c.lineTo(101,63);c.lineTo(150,21);c.stroke();
  });
  draw('cafe',(w,h)=>{plane('#30272b',0,0,w,h);text('КОФЕ',w/2,62,81,'#ffeac9',w*.78)});
  draw('appt',(w,h)=>{plane('#186397',0,0,w,h);text('149',w/2,59,95,'#f3ede4',w*.83)});
  // Plain lettering in the spare bottom row of the existing sign sheet.
  draw('flowers147',(w,h)=>{plane('#44584d',0,0,w,h);text('ЦВЕТЫ',w/2,45,57,'#fff1d2',w*.87)});
  draw('pickup149',(w,h)=>{plane('#235faa',0,0,w,h);text('Ozon',w/2,45,67,'#ffffff',w*.82)});
  draw('hearing149',(w,h)=>{plane('#f4f1e7',0,0,w,h);text('СЛУХОВЫЕ АППАРАТЫ',w/2,45,51,'#334d5c',w*.93)});
  draw('fabric',(w,h)=>{plane('#354d83',0,0,w,h);text('БАЙКАЛЬСКАЯ   160',w/2,56,52,'#f5f4ed',w*.94)});
  draw('canopy',(w,h)=>{plane('#192c3d',0,0,w,h);text('ЛИСИХА',w/2,67,92,'#ffdea6',w*.69)});
  draw('colour',(w,h)=>{
    const names=['СПОРТВЕК','КАРС','БАНТИК','FIX PRICE','М.ВИДЕО','ЛистОк','МТС','DecorDome'];
    const tones=['#b3392c','#205491','#e7e5df','#2b865b','#ae2535','#305762','#cd3034','#27343e'];
    plane('#e3dab9',0,0,w,h);
    text('Слата',w*.5,82,142,'#145d39',w*.75);
    text('С У П Е Р М А Р К Е Т',w*.5,157,27,'#297447',w*.72);
    for(let i=0;i<8;i++){
      const x=6+i%2*354,y=191+Math.floor(i*.5)*77;
      plane(tones[i],x,y,348,71);text(names[i],x+174,y+38,47,i===2?'#962e2b':'#e9e9e5',302);
    }
  });
  draw('directory',(w,h)=>{
    plane('#dcd7c9',0,0,w,h);
    for(const [j,[word,col]] of [['М.ВИДЕО','#b62336'],['ПЕГАС','#2271a5'],['МТС','#c93439'],['КАРС','#eb8d37'],['FIX PRICE','#256342']].entries()){
      plane(col,3,4+j*100,w-6,94);text(word,w/2,j*100+53,44,'white',w-19)
    }
  });
  draw('shop',(w,h)=>{
    plane('#1a2227',0,0,w,h);plane('#edf1d8',0,6,w,7);
    for(let i=0;i<4;i++)for(let j=0;j<68;j++){
      const f=3+18*rnd();
      plane(['#796a46','#b8a363','#734332','#bd9e75','#759396','#694a3e','#845c4a'][Math.floor(rnd()*7)],
        j*15.46,64+53*i-f,10+rnd()*3,f);
    }
    const g=c.createLinearGradient(0,0,36,h);g.addColorStop(0,'rgba(134,177,188,.52)');g.addColorStop(1,'rgba(43,75,92,.5)');
    plane(g,0,0,w,h);
    for(let i=0;i<=6;i++)plane('#1a2c39',i*w/6,0,5,h);
  });
  draw('entry',(w,h)=>{
    plane('#1c3749',0,0,w,h);text('БИЗНЕС-ЦЕНТР',w/2,112,96,'#dddfe2',w*.86)
  });
}
function brickwork(c,w,h){
  const rnd=rng(206020);c.fillStyle='#aa9e91';c.fillRect(0,0,w,h);
  for(let i=0;i<48;i++){
    const dx=w/16,dy=h/48;
    for(let j=-1;j<16;j++){
      const shade=Math.round(212+43*rnd());
      c.fillStyle='rgb('+shade+','+(shade-4)+','+(shade-6)+')';
      c.fillRect((j+i%2*.5)*dx,i*dy+1.35,dx-1.6,dy-1.95);
    }
  }
  for(let i=0;i<24000;i++){
    c.fillStyle='rgba(53,37,22,'+rnd()*.127+')';
    c.fillRect(rnd()*w,rnd()*h,2.4*rnd()+1,rnd()*2.2+1);
  }
}
function panes(c,w,h){
  const rnd=rng(647);const side=w/4;
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    c.save();c.translate(col*side,row*side);
    c.beginPath();c.rect(0,0,side,side);c.clip();
    const tone=c.createLinearGradient(0,0,0,side);
    tone.addColorStop(0,row===0?'#99aebb':'#395263');
    tone.addColorStop(.14,row===0?'#8799a6':'#495d69');tone.addColorStop(.64,'#294151');tone.addColorStop(1,'#243444');
    c.fillStyle=tone;c.fillRect(0,0,side,side);
    if(row===0){
      c.fillStyle='rgba(27,44,55,.52)';c.fillRect(0,11,side,11);
      if(col%2){c.fillStyle='rgba(236,245,222,.43)';c.fillRect(23,39,125,4)}
      if(col===2){c.fillStyle='rgba(214,221,214,.34)';for(let i=0;i<35;i++)c.fillRect(0,27+i*5,side,3.8)}
    }else{
      const tones=['#dfd1ca','#91a3a1','#bfbcb7','#ccb49d','#766361','#8e8d92'];
      const fabric=tones[Math.floor(tones.length*rnd())];
      const width=row===1?238:col%2?54:112;
      c.globalAlpha=row===3?.23:.58;
      c.fillStyle=fabric;c.fillRect(side-width,0,width,side);c.fillRect(0,0,27,side);
      c.fillStyle='#3c4550';c.globalAlpha=.13;
      for(let j=0;j<width;j+=9)c.fillRect(side-j-4,0,2+rnd()*6,side);
      c.globalAlpha=.89;c.fillStyle='#192532';c.fillRect(0,0,side,11);
      c.globalAlpha=.74;c.fillStyle='#94a5a9';c.fillRect(0,side-8,side,8);
      if(col===3){c.fillStyle='#3d573d';for(let k=0;k<8;k++){c.beginPath();c.ellipse(103+24*rnd(),214+18*rnd(),4,14,rnd()-.5,0,TAU);c.fill()}}
    }
    c.globalAlpha=1;
    const frame=row===0?'#98acb5':'#cccac2';
    c.fillStyle=frame;c.fillRect(0,0,side,7);c.fillRect(0,side-7,side,7);c.fillRect(0,0,6,side);c.fillRect(side-6,0,6,side);
    if(row>0){
      c.fillRect(153,0,9,side);if(col%2)c.fillRect(159,92,94,8);
    }else if(col!==1)c.fillRect(4,77,side-8,5);
    c.restore();
  }
}
function finishes(){
  if(!finishCache){
    const make=opts=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...opts});
    const brickMap=boardTexture(768,768,brickwork);
    brickMap.wrapS=brickMap.wrapT=T.RepeatWrapping;
    const signsMap=boardTexture(2048,1024,signs);
    finishCache={
      masonry:make({map:brickMap,roughness:.82}),
      glass:make({map:boardTexture(1024,1024,panes),roughness:.167,metalness:.27,envMapIntensity:.97}),
      letter:make({map:signsMap,alphaTest:.42,emissiveMap:signsMap,emissive:0x575958,roughness:.552})
    };
  }
  return finishCache
}
function uv(name,a=0,b=1){
  const [x,y,w,h]=signPaths[name];
  return [(x+mix(2,w-2,a))/2048,1-(y+h-2)/1024,(x+mix(2,w-2,b))/2048,1-(y+2)/1024];
}
const paneUV=i=>[.003+i%4*.25,1-(Math.floor(i/4)+1)*.25+.003,.247+i%4*.25,1-Math.floor(i/4)*.25-.003];

function rect(batch,p,x,y,z,w,h,color,tex,shade=1){
  batch.quad(at(p,x-w*.5,y,z),at(p,x+w*.5,y,z),at(p,x+w*.5,y+h,z),at(p,x-w*.5,y+h,z),color,tex,null,shade);
}
function panel(b,p,x,y,z,w,h,name,col=0xffffff){
  rect(b.letter,p,x,y,z,w,h,col,uv(name))
}
function frame(b,p,x,y,z,w,h,index=0,tint=0xffffff){
  rect(b.solid,p,x,y-.095,z,w+.21,h+.205,0x353942);
  rect(b.glass,p,x,y,z-.033,w,h,tint,paneUV(index));
}
function window(b,p,x,y,w,h,index=4,ledge=true,z=-.047){
  frame(b,p,x,y,z,w,h,index);
  if(ledge)trim(b,p,x,y-.129,z-.041,w+.266,.096,.264,0xd4cfbf);
}
function curtain(b,p,x,y,z,w,h,n,tint=0xf6fbff){
  const step=w/n;
  for(let j=0;j<n;j++){
    const u=x-w/2+(j+.5)*step;
    rect(b.glass,p,u,y,z,step,h,tint,paneUV((j+Math.floor(y*23))%4),.84);
  }
  trim(b,p,x,y-.11,z,w,.135,.163,0x879397);
}
function frontWalk(w,b,p,x,z,width,depth){
  const n=Math.ceil(width/3.6),d=Math.ceil(depth/3.75),point=(u,v)=>{
    const a=at(p,x+width*(u-.5),0,z+depth*(v-.5));
    a[1]=(w.paving?.(a[0],a[2])??w.ground(a[0],a[2])+.127)+.131;
    return a;
  };
  for(let i=0;i<n;i++)for(let j=0;j<d;j++){
    b.sidewalk.quad(point(i/n,j/d),point((i+1)/n,j/d),point((i+1)/n,(j+1)/d),
      point(i/n,(j+1)/d),w.winter?0xebeeec:0xc2bdb5,[0,0,width/n/3.2,depth/d/3.2],up);
  }
}
function entry(w,b,p,x,y,z,width,sign=null,color=gunmetal){
  const h=3.12;
  trim(b,p,x,y-1.11,z,width+.943,1.126,1.27,0x736f6a);
  trim(b,p,x,y,z-.118,width,h,.28,color);
  rect(b.glass,p,x,y+.05,z-.273,width-.282,h-.413,0x93a4a8,paneUV(1));
  for(let j of [-1,0,1])trim(b,p,x+j*.807,y+.082,z-.311,.059,h-.147,.102,aluminium);
  trim(b,p,x,y+h-.715,z-.311,width-.155,.083,.087,aluminium);
  for(let j of [-1,1])trim(b,p,x+j*.119,y+.843,z-.371,.05,.51,.112,salt);
  trim(b,p,x,y+h-.087,z-.651,width+.621,.134,1.759,concrete);
  trim(b,p,x,y+h,z-1.49,width+.723,.462,.153,color);
  if(sign)panel(b,p,x,y+h+.013,z-1.582,width+.354,.411,sign);
  if(w.winter)trim(b,p,x,y+h+.041,z-.641,width+.622,.106,1.677,0xe9eeef);
  for(let j=0;j<4;j++)trim(b,p,x,y-.167*(j+1),z-.748-.312*j,width+.474,.174,.391,roofTone(b,0xaaa79c));
}
function boxWall(b,p,x,z,width,depth,h,color=brick,y=-2.2){
  const body=b.masonry;
  for(const [u,v,t,a]of [[x,z,width,0],[x+width/2,z+depth/2,depth,-PI/2],[x-width/2,z+depth/2,depth,PI/2],[x,z+depth,width,PI]]){
    const wall=face(p,u,y,v,a);
    rect(body,wall,0,0,0,t,h-y,color,[0,0,t/5.24,(h-y)/5.24],.67);
  }
  trim(b,p,x,h-.1,z+depth*.5,width+.154,.293,depth+.154,roofTone(b,0x746e66));
}
// Framed glass on the projecting, faceted balconies.
function balcony(b,p,x,z,y,w,depth,h,levels,edge,open=false){
  const sections=[[-.5,0],[-.424,-depth],[.424,-depth],[.5,0]].map(([u,v])=>[x+u*w,z+v]);
  for(let i=0;i<3;i++){
    const [xa,za]=sections[i],[xb,zb]=sections[i+1];
    const pt=(t,s)=>at(p,mix(xa,xb,t),s,mix(za,zb,t));
    const cols=i===1?Math.max(3,Math.floor(w/1.53)):1;
    for(let k=0;k<levels;k++){
      const y0=y+k*h,y1=y0+h-.166;
      for(let j=0;j<cols;j++){
        const a=j/cols,c=(j+1)/cols;
        if(!open||k%7!==2){
          b.glass.quad(pt(a,y0),pt(c,y0),pt(c,y1),pt(a,y1),0xc7d7df,paneUV((j+3*k+6)%12),null,.76);
        }else{
          b.solid.quad(pt(a,y0),pt(c,y0),pt(c,y0+.987),pt(a,y0+.987),gunmetal);
        }
      }
      b.solid.quad(pt(0,y1),pt(1,y1),pt(1,y1+.166),pt(0,y1+.166),edge);
    }
    const ya=y+h*levels;
    b.metal.rod(pt(0,y),pt(0,ya),.059,edge,5);
    b.solid.quad(pt(0,ya),pt(1,ya),at(p,xb,ya,z+.027),at(p,xa,ya,z+.027),roofTone(b,gunmetal),undefined,up);
    b.solid.quad(pt(0,y),pt(1,y),at(p,xb,y,z+.027),at(p,xa,y,z+.027),gunmetal,undefined,[0,-1,0]);
  }
}

function volzhskaya(w,b){
  for(const [s,d,width,depth,angle,col,roof] of [
    [4947.6,21.687,24.752,17.114,.004,0xe9aa88,0x803e32],
    [4980.9,24.05,25.994,16.527,-.032,0xf2dda4,0x805047]
  ]){
    const p=place(w,s,d,angle,.271);
    const H=6.911,rnd=rng(s);
    frontWalk(w,b,p,0,-1.365,width+1.384,4.341);
    trim(b,p,0,-1.764,depth*.5,width,H+1.811,depth,col);
    trim(b,p,0,-1.271,depth*.5,width+.113,1.882,depth+.135,0x8c8176);
    trim(b,p,0,3.407,depth*.5,width+.138,.167,depth+.147,salt);
    trim(b,p,0,6.664,depth*.5,width+.266,.364,depth+.245,0xe8dbc4);
    trim(b,p,0,H+.101,depth*.5,width+.883,.251,depth+.889,roofTone(b,0x6a483f));
    for(let i=0;i<8;i++){
      const x=(i-3.5)*width/8;
      if(i===3||i===6)entry(w,b,p,x,.097,0,2.214,null,0x4c4946);
      else window(b,p,x,.913,1.821,1.932,5+Math.floor(rnd()*11));
      window(b,p,x,4.283,1.619,1.714,5+Math.floor(rnd()*11));
      trim(b,p,x,6.02,-.058,1.938,.125,.23,0xf1d6b8);
      if(i%3===0){
        trim(b,p,x+.647,3.651,-.184,.807,.452,.352,0xb7b5af);
        rect(b.solid,p,x+.606,3.713,-.371,.513,.301,0x767671);
      }
    }
    for(const k of [-1,1]){
      const q=face(p,width/2*k,0,depth/2,-k*PI/2);
      for(let j=0;j<4;j++)for(let m=0;m<2;m++)
        window(b,q,(j-1.5)*depth*.212,.91+m*3.35,1.46,1.766,5+Math.floor(rnd()*11));
      trim(b,p,k*(width/2-.138),.58,-.057,.288,6.101,.161,salt);
      b.metal.rod(at(p,k*(width/2-.438),.345,-.15),at(p,k*(width/2-.438),6.898,-.15),.066,aluminium);
    }
    const a=width*.5+.52,c=depth+.51,H0=H+.312,H1=H+3.711;
    const ring=[[-a,-.51],[a,-.51],[a,c],[-a,c]].map(([x,z])=>at(p,x,H0,z));
    const ridge=[-1,1].map(k=>at(p,k*(a-5.957),H1,depth*.5));
    const tone=roofTone(b,roof);
    b.solid.quad(ring[0],ring[1],ridge[1],ridge[0],tone);
    b.solid.quad(ring[2],ring[3],ridge[0],ridge[1],tone);
    b.solid.tri(ring[1],ring[2],ridge[1],tone);
    b.solid.tri(ring[3],ring[0],ridge[0],tone);
    b.metal.rod(...ridge,.081,roofTone(b,0x65443e));
    for(let j of [-1,1]){
      trim(b,p,j*7.404,7.994,depth*.69,.729,2.492,.87,0x9a7962);
      trim(b,p,j*7.404,10.451,depth*.69,.982,.184,1.031,roofTone(b,gunmetal));
    }
    if(s<4950){
      trim(b,p,0,7.656,3.337,2.131,1.988,2.63,0xe9d8c6);
      trim(b,p,0,9.573,3.3,2.367,.16,2.947,roofTone(b,roof));
      frame(b,p,0,8.314,1.991,1.408,.898,5);
      panel(b,p,10.485,3.051,-.194,2.764,.453,'fabric');
    }
  }
}

function tsimlyanskaya(w,b){
  const p=place(w,5358.1,-27.253,.011,.233);
  const W=55.437,D=12.666,H=13.787;
  const ochre=0xe6bf8e,peach=0xc47a60,ivory=0xf5dfb6;
  const rnd=rng(149);
  frontWalk(w,b,p,0,-2.116,W+1.4,6.344);
  trim(b,p,0,-2.016,D*.5,W,H+2.012,D,ochre);
  trim(b,p,0,-1.655,D*.5,W+.092,2.451,D+.127,0x926956);
  for(const x of [-15.688,1.735,19.263])trim(b,p,x,.616,-.043,8.592,12.814,.162,peach);
  for(let i=0;i<19;i++){
    const x=(i-9)*2.89;
    for(let j=0;j<4;j++){
      const y=1.106+3.208*j;
      const porch=j>0&&[1,4,6,9,12,15,17].includes(i);
      if(!j&&(i===1||i===8||i===15)){
        // OSM 10734715006 projects onto this existing doorway at x=-23.34.
        entry(w,b,p,x,.034,-.163,2.364,i===1?'pickup149':null,0x437397);continue
      }
      window(b,p,x,y,1.531,1.744,5+Math.floor(11*rnd()),!porch,-.171);
      if(porch){
        trim(b,p,x,y-.589,-.687,2.653,.144,1.228,0x92867c);
        if(rnd()<.575){
          trim(b,p,x,y-.475,-1.218,2.664,.862,.169,[0xa19a87,0x878a87,0xb8b6a7][j-1]);
          rect(b.glass,p,x,y+.392,-1.308,2.635,1.554,0xd3dad4,paneUV(i%4+4));
          trim(b,p,x,y+1.951,-.699,2.697,.147,1.266,0x756e66);
        }else{
          trim(b,p,x,y+.446,-1.231,2.608,.052,.054,gunmetal);
          for(let l=-6;l<=6;l++)rect(b.solid,p,x+.21*l,y-.465,-1.229,.029,.911,gunmetal);
        }
      }
      if(j===3)trim(b,p,x,y+1.851,-.141,1.89,.187,.219,ivory);
    }
  }
  for(const k of [-1,1]){
    const q=face(p,k*W*.5,0,D*.5,-k*PI/2);
    trim(b,q,0,.971,-.041,2.861,12.361,.116,peach);
    for(let i=0;i<4;i++)for(let x of [-3.881,3.881])window(b,q,x,1.132+i*3.214,1.408,1.699,5+i);
    for(let j of [-1,1])trim(b,q,j*4.141,H-.121,.301,1.824,.968,1.291,ochre);
  }
  for(let i=0;i<3;i++)trim(b,p,0,H-.616+i*.159,D*.5,W+.206*i,.217,D+.206*i,ivory);
  trim(b,p,0,H-.084,D*.5,W+.841,.288,D+.843,roofTone(b,0x696b69));
  for(let j of [-1,1])trim(b,p,j*12.614,H+.09,6.051,2.367,.74,1.489,ochre);
  panel(b,p,-25.687,4.051,-.222,1.245,.533,'appt');
  // OSM 7259906697 and the adjoining pickup point at no.149.
  // Mount in the clear strip above the shop windows, below the balconies.
  rect(b.solid,p,-11.196,2.989,-.273,6.12,.658,gunmetal);
  panel(b,p,-11.196,3.019,-.289,6.06,.598,'hearing149');
  // No.147, way 100803386. Florist 11925675945 projects to bay 2 of 9.
  // Match bayApartments' road-facing edge and ground datum, no extra shell.
  const shop=axis(-15763.1,w.ground(-15744.4,-12385.35),-12388.5,Math.atan2(17.6,30.9));
  const centre=Math.hypot(30.9,17.6)*2.5/9;
  panel(b,shop,centre,2.702,-.114,3.79,.402,'flowers147');
}

// The rounded west end of 206 follows the actual 17.3 m corner. A dark
// recessed transfer floor separates two stacks of curved facade glazing.
function office(w,b){
  const p=place(w,6015.7,30.5,-.009,.231);
  const height=29.816,R=17.33,start=-.948,end=PI/2,n=29;
  const pt=(a,y,k=0)=>at(p,(R+k)*Math.sin(a),y,R-(R+k)*Math.cos(a));
  const ang=i=>mix(start,end,i/n);
  const band=(batch,t0,t1,y0,y1,k,col,tex,shade=1)=>{
    batch.quad(pt(t0,y0,k),pt(t1,y0,k),pt(t1,y1,k),pt(t0,y1,k),col,tex,null,shade);
  };
  const arc=(y,h,k,col)=>{
    for(let i=0;i<n;i++)band(b.solid,ang(i),ang(i+1),y,y+h,k,col,undefined,.79);
  };
  const curtainBands=(y,floors,k)=>{
    for(let j=0;j<floors;j++){
      const lo=y+j*3.176,hi=lo+2.852;
      for(let i=0;i<n;i++){
        const a=ang(i),c=ang(i+1);
        band(b.glass,a,c,lo,hi,k,0xedf6fc,paneUV((i+3*j)%4),.84);
        b.metal.rod(pt(a,lo,k+.026),pt(a,hi,k+.026),.043,0xc0c7ca,5);
      }
      arc(hi,.324,k+.029,0xd3d7d6);
    }
  };
  function wrap(name,y,h,t0,t1,k,sub){
    for(let i=0;i<sub;i++){
      const a=i/sub,c=(i+1)/sub;
      band(b.letter,mix(t0,t1,a),mix(t0,t1,c),y,y+h,k,0xffffff,uv(name,a,c));
    }
  }
  frontWalk(w,b,p,-4,-1.839,53,5.92);
  trim(b,p,-5.644,-2.62,22.72,51.426,height+2.55,10.76,0xb8c0c5);
  trim(b,p,-21.578,-2.62,12.284,19.564,height+2.55,9.813,0xadb5bc);
  trim(b,p,0,-2.62,11.842,24.5,height+2.4,11.234,night);
  // Lift tower and rear core, visible around the tangent of the glazed end.
  trim(b,p,18.729,-2.41,22.758,2.994,height+2.678,10.929,cobalt);
  const tower=face(p,20.225,0,22.757,-PI/2);
  for(let i=0;i<8;i++){
    const y=1.727+3.362*i;
    frame(b,tower,-1.56,y,-.027,1.043,1.552,(i%3)+4);
  }
  trim(b,p,18.72,height+.251,22.758,3.151,.227,11.039,roofTone(b,0x2366a6));
  const gain=-21.935;
  for(let i=0;i<8;i++){
    const y=4.501+i*3.134,vc=i<3?0xc2c9c9:cobalt;
    trim(b,p,gain,y,7.286,18.93,3.135,.423,vc);
    curtain(b,p,gain,y+.681,7.043,17.92,1.812,14,0xebeff2);
    trim(b,p,gain,y+.549,6.99,18.12,.092,.183,0xd7d8d1);
  }
  for(const x of [-30.072,-26.097,-22.121,-18.111,-14.214]){
    entry(w,b,p,x,.166,7.21,3.718,null,night);
  }
  trim(b,p,-21.94,28.754,7.23,18.94,.974,.536,cobalt);
  trim(b,p,-21.673,height-.06,17.677,19.6,.184,20.715,roofTone(b,0x747976));
  trim(b,p,-5.644,height-.06,22.72,51.565,.186,10.816,roofTone(b,0x747976));
  // Hide the dark atrium behind a continuous broken reflection of the sky.
  for(let i=0;i<n;i++){
    const a=ang(i),q=ang(i+1);
    band(b.glass,a,q,-.18,3.874,-1.272,0x9ca9ad,paneUV(i%4));
    band(b.glass,a,q,12.468,15.479,-1.022,0x6a7579,paneUV(i%4));
    for(const [h,k,d,col] of [[4.06,.298,-1.252,gunmetal],[12.271,.073,-1.032,aluminium],[15.247,.287,-1.016,0x585f67]]){
      b.solid.quad(pt(a,h,k),pt(q,h,k),pt(q,h,d),pt(a,h,d),col);
    }
    b.solid.tri(pt(a,height),pt(q,height),at(p,0,height,R),roofTone(b,gunmetal));
    b.solid.quad(pt(a,0,.413),pt(q,0,.413),pt(q,0,-1.339),pt(a,0,-1.339),0xb9b8b2,undefined,up);
    if(i%3===0){
      b.solid.rod(pt(a,-1.39,-.426),pt(a,3.892,-.426),.262,salt,9);
      b.solid.rod(pt(a,12.21,-.371),pt(a,15.484,-.371),.238,salt,9);
    }
  }
  arc(-1.927,1.933,.412,0x71706e);
  arc(3.816,2.101,.179,0xc3c7c8);
  curtainBands(5.917,2,0);
  arc(12.269,.367,.11,salt);
  arc(12.637,.241,.077,0x6c7278);
  arc(15.241,.316,.281,0xbec5ce);
  curtainBands(15.557,4,.245);
  arc(28.26,.162,.369,0x4c5662);
  arc(28.422,1.405,.291,salt);
  arc(29.827,.123,.305,roofTone(b,gunmetal));
  wrap('led',3.879,1.924,.215,1.184,.273,14);
  wrap('sber',4.162,1.066,1.205,1.55,.29,5);
  wrap('entry',4.13,1.22,-.395,.037,.264,8);
  for(let j=0;j<7;j++){
    const a=.123+j*.114;
    b.metal.rod(pt(a,29.744,-.177),pt(a,31.431,-.177),.057,gunmetal,4);
  }
  wrap('lis',29.873,2.474,.031,.961,.38,16);
  // Small rooftop ventilation blocks.
  trim(b,p,-14.534,height,18.284,4.671,1.951,8.865,aluminium);
  trim(b,p,-14.534,height+1.958,18.284,4.844,.131,9.002,roofTone(b,gunmetal));
}

function lisikha(w,b){
  const p=place(w,6090.5,39.53,-.01,.227);
  const W=79.37,D=23.963,H=55.62,start=6.881,story=3.022;
  const rnd=rng(208);
  frontWalk(w,b,p,0,-1.826,W+1.5,9.3);
  trim(b,p,0,-3.178,D/2,W,H+3.208,D,0xeeeae0);
  trim(b,p,0,-2.576,D/2-1.153,W+.416,9.665,D+2.945,cobalt);
  trim(b,p,0,6.826,D/2-1.223,W+1.036,.368,D+3.23,aluminium);
  trim(b,p,0,7.198,D/2-1.276,W+1.06,.153,D+3.27,roofTone(b,0x918b7d));
  for(let k=0;k<8;k++){
    const x=(k-3.5)*W/8;
    const floor=-.034*x+.101;
    panel(b,p,x,floor+.178,-2.672,9.272,2.875,'shop');
    curtain(b,p,x,4.247,-2.681,8.827,1.826,7);
    if(k%2===1){
      entry(w,b,p,x,floor,-2.701,3.456,k===7?'canopy':null);
    }
    trim(b,p,x,start-.318,-.064,8.49,47.41,.138,k%2?0xd4d7d4:salt);
  }
  for(const x of [-34.14,-14.285,5.562,25.389]){
    trim(b,p,x,start-.612,-.115,7.965,49.066,.764,cobalt);
    trim(b,p,x+2.064,6.612,-.307,4.044,49.256,1.452,0x2a4662);
    trim(b,p,x+4.239,6.754,-.476,.44,49.342,1.638,azure);
    trim(b,p,x-.037,6.754,-.437,.351,49.251,1.573,azure);
    trim(b,p,x-4.067,6.643,-.553,.372,49.434,1.603,azure);
    for(let i=0;i<16;i++){
      const y=start+i*story;
      frame(b,p,x-2.041,y+.685,-.534,1.852,1.57,5+Math.floor(rnd()*10));
      rect(b.glass,p,x+2.103,y+.12,-1.048,3.91,2.734,0xa9bbc9,paneUV(i%4));
      trim(b,p,x+2.103,y,-1.283,4.022,.177,.797,0xbdc1c4);
      rect(b.glass,p,x+2.103,y+.22,-1.677,3.901,.901,0x71899a,paneUV(1));
      trim(b,p,x+2.103,y+1.088,-1.66,4.03,.055,.086,salt);
      for(const u of [6.302,9.263]){
        const col=i<4?azure:salt;
        frame(b,p,x+u,y+.674,-.195,1.751,1.534,5+Math.floor(rnd()*11));
        if(i<4)rect(b.solid,p,x+u,y-.34,-.161,2.916,.857,col);
      }
    }
    balcony(b,p,x+12.638,-.199,start,4.227,1.132,story,16,aluminium);
  }
  for(let side of [-1,1]){
    const q=face(p,side*W*.5,0,D*.5,-side*PI/2);
    trim(b,q,1.11,6.951,-.037,4.26,48.923,.296,cobalt);
    balcony(b,q,-8.664,-.017,start,5.393,1.601,story,16,aluminium);
    for(let j=0;j<16;j++){
      const y=start+j*story+.685;
      for(let x of [-4.35,1.13,7.244])frame(b,q,x,y,-.217,1.38,1.56,6+Math.floor(rnd()*10));
    }
    trim(b,p,side*W*.5,2.052,D/2,.661,3.925,D+.477,cobalt);
  }
  trim(b,p,0,H,D/2,W+.54,.257,D+.39,roofTone(b,0x777e81));
  for(const x of [-33.327,-11.976,8.263,27.343]){
    trim(b,p,x,H+.077,D*.561,6.305,2.481,8.77,0xced3d7);
    trim(b,p,x,H+2.573,D*.561,6.581,.119,8.9,roofTone(b,0x7e8184));
  }
}

function birchEstate(w,b){
  const rnd=rng(244),p=place(w,6304.2,45.05,.014,.196);
  const blocks=[[38.14,20.36,28.991,11,0xc17a56],[15.672,24.304,14.078,11,0xcc7748],
    [-11.429,29.784,14.663,16,0xba673e],[-36.904,20.963,26.721,11,0xc4794d]];
  frontWalk(w,b,p,0,-3.188,99.177,10.224);
  const story=3.104,y0=3.342;
  for(let k=0;k<blocks.length;k++){
    const [x,width,D,levels,col]=blocks[k],q=face(p,x,0,0);
    const H=y0+story*(levels-1);
    boxWall(b,q,0,0,width,D,H,col,-3.813);
    trim(b,q,0,-3.544,.047,width-.03,4.048,.195,0x826957);
    trim(b,q,0,H-1.628,-.219,width+.18,1.603,.596,col);
    trim(b,q,0,H-.046,D/2-.157,width+.351,.285,D+.688,roofTone(b,0x59535a));
    const centre=k===1||k===2;
    const cx=k===2?2.387:.44;
    if(centre){
      boxWall(b,q,cx,-5.15,8.765,5.225,H,col,-3.881);
      const project=face(q,cx,0,-5.152);
      balcony(b,project,-1.396,-.066,y0,5.263,1.133,story,levels-1,0xc4c1b6);
      trim(b,project,-1.396,.022,-.34,5.329,3.244,.877,0x8c6550);
      curtain(b,project,-1.396,1.153,-.794,4.776,1.768,4);
      for(let j=1;j<levels;j++)frame(b,project,2.67,y0+story*(j-1)+.876,-.081,1.104,1.203,5+(j*3+k)%11);
      trim(b,project,0,H-.451,-.688,8.884,.617,1.216,col);
      trim(b,project,0,H+.166,-.431,9.132,.123,1.974,roofTone(b,gunmetal));
      for(let x of [-width*.39,width*.401]){
        const y=-.03*(x+blocks[k][0]);
        for(let j=1;j<levels;j++)frame(b,q,x,y0+story*(j-1)+.746,-.06,1.887,1.538,4+Math.floor(rnd()*12));
        entry(w,b,q,x,y+.041,0,2.94,null,0x453731);
      }
    }else{
      const flip=k===0?-1:1;
      balcony(b,q,flip*4.477,-.051,y0,5.984,1.328,story,levels-1,0xc4c1b6);
      for(let j=0;j<levels;j++){
        const y=story*j+.86;
        frame(b,q,-flip*7.664,y,-.068,1.126,1.564,4+Math.floor(rnd()*12));
        frame(b,q,-flip*2.675,y,-.066,1.223,1.304,4+Math.floor(rnd()*12));
      }
      const d=face(q,-flip*width/2,0,D/2,flip*PI/2);
      for(let j=0;j<levels;j++)for(let t of [6.063,10.21]){
        frame(b,d,t,y0+story*(j-1)+.811,-.063,1.131,1.387,4+Math.floor(rnd()*12));
      }
      balcony(b,d,-8.451,-.057,y0,4.731,1.112,story,levels-1,0xc4c1b6);
      trim(b,q,flip*4.477,-2.75,-.421,6.114,6.06,1.338,0x83533d);
      curtain(b,q,flip*4.477,.946,-1.108,5.702,1.931,5);
    }
    trim(b,q,0,H+.158,D/2,6.323,1.95,6.702,0xac6848);
    trim(b,q,0,H+2.108,D/2,6.571,.164,6.915,roofTone(b,gunmetal));
  }
}

// The white rotunda and the smaller western porch are largely screened
// by birches from the road. Only the golden dome rises above the leaves.
function chapel(w,b){
  const p=place(w,6066.55,-72.461,.906,.022),gold=0xffc252,wall=0xf6f0dc,cream=0xedcd88;
  const dome=(q,profile,material,tint,sides=32)=>{
    for(let i=1;i<profile.length;i++){
      const [y0,r0]=profile[i-1],[y1,r1]=profile[i];
      material.rod(at(q,0,y0),at(q,0,y1),r0,tint,sides,r1);
    }
  };
  dome(p,[[-5,6.42],[.653,6.42],[.782,6.674],[.994,6.674],[1.109,6.403],[7.914,6.403],[8.042,6.605],[8.296,6.695],[8.544,6.752]],b.solid,wall);
  // Baikalskaya 165v, three elevations photographed 28 Feb 2025.
  // Keep the lower rotunda and cross. The broad roof carries four
  // arched hoods around a much narrower lantern and a shallow gold cap.
  const brass=0xcbb687,soffit=0x977742;
  // Two short upper courses separate the roof and lantern in ContactSector.
  dome(p,[[8.544,6.752],[8.579,6.851],[8.802,6.851],[9.591,6.528],
    [10.647,5.769],[11.682,4.502],[12.091,3.743],[12.411,2.921],[12.712,1.738]],b.metal,brass);
  dome(p,[[12.712,1.738],[16.743,1.738],[16.847,1.822],[16.946,1.822],
    [17.138,1.925],[17.219,1.925]],b.solid,wall,24);
  dome(p,[[17.219,1.925],[17.306,2.067],[17.541,2.067],[18.286,1.861],
    [18.941,1.359],[19.371,.663],[19.461,.158],[19.724,.126],
    [19.984,.277],[20.171,.277],[20.389,.122],[20.525,.096]],b.metal,gold,24);
  for(let i=0;i<4;i++){
    const q=face(p,0,0,0,i*PI/2);
    const pt=(x,y,r)=>at(q,x,y,-r);
    // Shallow arched window heads on the white drum.
    const sash=(x,y,w,h,tint,r)=>rect(b.solid,q,x,y,-r,w,h,tint);
    sash(0,13.394,.872,2.462,0xc2b7a2,1.754);
    rect(b.glass,q,0,13.467,-1.769,.737,2.389,0xb9ccda,paneUV(1));
    sash(0,13.467,.032,2.389,wall,1.786);
    for(let k=1;k<5;k++)sash(0,13.467+.46*k,.737,.029,wall,1.788);
    const head=(angle,r)=>pt(Math.cos(angle)*r,15.856+.132*Math.sin(angle)*r/.506,1.801);
    const normal=[-q.fx,0,-q.fz];
    for(let k=0;k<6;k++){
      const u=k*PI/6,t=(k+1)*PI/6;
      b.solid.quad(head(u,.506),head(t,.506),head(t,.389),head(u,.389),0xd6c9ae);
      b.solid.tri(pt(0,15.856,1.79),head(u,.389),head(t,.389),0x727f86,undefined,normal);
    }
    // Recessed opening under each hood. Front and rear share the
    // same arch profile, with the rear of the shell buried in the roof.
    const spring=10.184,foot=9.568,lip=6.682,back=5.993;
    const arc=(t,r,z)=>pt(r*Math.cos(t),spring+r*Math.sin(t),z);
    let a=pt(1.434,foot,lip),c=pt(.864,foot,lip);
    let d=pt(1.434,foot,4.398),e=pt(.864,foot,back);
    for(let k=0;k<=11;k++){
      const t=Math.min(k,10)*PI/10,last=k===11;
      const v=(r,z)=>last?pt(-r,foot,z):arc(t,r,z);
      const A=v(1.434,lip),C=v(.864,lip),D=v(1.434,4.398),E=v(.864,back);
      b.metal.quad(a,A,C,c,brass);
      b.metal.quad(a,d,D,A,brass);
      b.metal.quad(c,C,E,e,soffit);
      if(k>0&&!last)b.solid.tri(pt(0,spring,back),e,E,0xb8a579,undefined,normal);
      a=A;c=C;d=D;e=E;
    }
    b.solid.quad(pt(-.864,foot,back),pt(.864,foot,back),pt(.864,spring,back),pt(-.864,spring,back),0xb8a579);
    b.metal.quad(pt(-1.434,foot,lip),pt(1.434,foot,lip),pt(1.434,foot,back),pt(-1.434,foot,back),soffit);
  }
  for(let n=0;n<16;n++){
    const t=n*TAU/16;
    const radial=(r,y)=>at(p,r*Math.sin(t),y,-r*Math.cos(t));
    const q=axis(...radial(6.383,0),p.h-t);
    trim(b,q,0,1.083,-.065,.468,6.981,.231,cream);
    if(n%2!==0){
      const a=axis(...radial(6.556,0),p.h-t);
      frame(b,a,0,3.136,-.022,1.079,2.142,8+n%4);
    }
  }
  trim(b,p,0,-1.409,-8.805,4.832,6.863,6.901,wall);
  const porch=face(p,0,0,-13.091);
  dome(porch,[[-2,4.1],[.31,4.1],[.52,3.839],[5.273,3.839],[5.57,4.019]],b.solid,wall);
  dome(porch,[[5.57,4.217],[7.267,1.719],[7.61,.131]],b.metal,roofTone(b,0x807d70));
  entry(w,b,porch,0,.235,-3.76,2.51,null,0x7d4924);
  const bar=(x,y,u,v,r)=>b.metal.rod(at(p,x,y,0),at(p,u,v,0),r,gold,6);
  bar(0,20.433,0,24.066,.099);bar(-.968,22.764,.968,22.764,.084);
  bar(-.524,23.531,.524,23.531,.068);bar(-.598,21.967,.598,21.531,.063);
}

function mall(w,b){
  const p=place(w,6734.52,33.032,.012,.19);
  const W=58.876,D=29.972,H=13.487;
  const green=0x20982e,dark=0x333634,light=0xddcfaf;
  frontWalk(w,b,p,-.716,-2.974,W+3.611,7.038);
  trim(b,p,0,-3.591,D*.5,W,H+3.591,D,light);
  trim(b,p,0,H-.035,D*.5,W+.227,.222,D+.139,roofTone(b,gunmetal));
  trim(b,p,0,-2.988,-.028,W,3.682,.176,0x737576);
  trim(b,p,0,3.333,-.426,W,.831,.947,dark);
  trim(b,p,0,11.027,-.058,W,.594,.288,dark);
  const lines=(q,x,width,y,dy,z,colour)=>{
    const nx=Math.round(width/1.125),ny=Math.round(dy/1.093);
    for(let i=1;i<nx;i++)rect(b.solid,q,x+width*(i/nx-.5),y,z,.023,dy,colour);
    for(let j=1;j<ny;j++)rect(b.solid,q,x,y+dy*j/ny,z-.007,width,.023,colour);
  };
  lines(p,0,W,.686,H-.69,-.017,0x999c99);
  retailWindows(w,b,p);
  for(const x of [-21.628,1.552,20.241]){
    const width=x<0?9.846:10.624;
    trim(b,p,x,3.831,-.36,width,10.931,.744,green);
    trim(b,p,x,11.028,-.742,width,.585,.132,dark);
    lines(p,x,width,4.173,10.588,-.766,0x477d28);
    trim(b,p,x,14.751,-.169,width+.113,.122,1.362,roofTone(b,gunmetal));
    curtain(b,p,x,3.725,-.794,4.544,8.764,4,0x7ca698);
    for(let j=-1;j<=1;j++)trim(b,p,x+j*1.134,3.715,-.853,.076,8.762,.101,0x1a6037);
    for(let j=0;j<4;j++)trim(b,p,x,3.747+j*2.158,-.86,4.556,.086,.091,0x1c5631);
    trim(b,p,x,3.52,-1.308,width+.111,.531,2.856,roofTone(b,0x333630));
    b.solid.contact?.box(...at(p,x,-.57,-.39),p.h,3.55,.87,2.44,'mall-door');
    entry(w,b,p,x,-x*.017,-.29,3.479,null,0x21633a);
  }
  for(const x of [-10.042,10.912]){
    curtain(b,p,x,10.952,-.151,8.39,.58,7,0x5f8f70);
    curtain(b,p,x,3.86,-.145,8.52,.537,6,0x5f8f70);
    trim(b,p,x,4.509,-.159,8.65,6.264,.244,0x635f57);
    if(x>0)panel(b,p,x,4.576,-.305,8.477,6.096,'colour');
    else{
      curtain(b,p,x,4.508,-.318,8.402,6.143,5,0x518075);
      panel(b,p,x,4.576,-.429,4.113,6.096,'directory');
    }
  }
  for(const x of [-21.628,20.241]){
    trim(b,p,x,H+.22,3.944,10.852,.124,.208,gunmetal);
    for(let j=0;j<6;j++){
      const n=-4.485+j*1.783;
      b.metal.rod(at(p,x+n,H,3.996),at(p,x+n,H+2.031,3.996),.047,gunmetal);
      b.metal.rod(at(p,x+n,H,5.35),at(p,x+n,H+1.281,3.996),.053,gunmetal);
    }
    panel(b,p,x,H+1.404,3.818,11.367,4.335,'park');
  }
  const corner=face(p,W*.5,0,D*.5,-PI/2);
  trim(b,corner,-1.415,3.004,-.36,9.811,11.742,.723,green);
  lines(corner,-1.415,9.796,3.041,11.677,-.754,0x477d28);
  trim(b,corner,0,10.929,-.681,D,.666,.203,dark);
  for(let x of [-11.047,8.19])curtain(b,corner,x,3.184,-.742,6.055,7.531,4);
  panel(b,corner,-1.433,4.32,-.842,4.34,6.218,'directory');
  // Clipped corner of 250/1 faces the access road to the filling station.
  const a=at(p,-W*.5,-3.525,0),d=at(p,-W*.5,-3.525,D);
  const e=at(p,-W*.5-7.25,-3.525,16.321),f=at(p,-W*.5-6.976,-3.525,D);
  const ring=[a,e,f,d],top=ring.map(([x,y,z])=>[x,y+H+3.531,z]);
  for(let i=0;i<3;i++)b.solid.quad(ring[i],ring[i+1],top[i+1],top[i],light);
  b.solid.quad(...top,roofTone(b,gunmetal),undefined,up);
  for(let x of [-9.212,9.211]){
    trim(b,p,x,H+.081,D/2,5.163,1.74,7.822,concrete);
    trim(b,p,x,H+1.823,D/2,5.32,.161,7.914,roofTone(b,gunmetal));
  }
}

const builders=new Map([
  ...westFrontages({face,trim,rect,window,frame,curtain,entry,frontWalk,boxWall,roofTone,paneUV}),
  [21,volzhskaya],[23,tsimlyanskaya],[26,(w,b)=>{office(w,b);lisikha(w,b);mark(b,'sofia',()=>chapel(w,b))}],
  [27,birchEstate],[28,mall]
]);

// Lisikha, 30-y Divizii. Stair endpoints from OSM 657268532 and
// 265156859/61/62. The link 265156858 goes UNDER the side street.
// Approximate above-ground hoods only. No hole in the streamed ground.
function divisionEntrances(w,b){
  const S=b.solid,M=b.metal,snow=w.winter,steel=0x46525b,edge=0x909a9d,railRed=0xa23e38;
  const stone=snow?0xb7b9b8:0x938a7f,walk=snow?0xe0e7eb:0xbab5ae;
  const midAngle=Math.atan2(32.139,-18.393);
  function shelter(start,end,join,split){
    const len=Math.hypot(end[0]-start[0],end[1]-start[1]);
    const yaw=Math.atan2(end[0]-start[0],start[1]-end[1]);
    const frame=u=>{
      const x=mix(start[0],end[0],u/len),z=mix(start[1],end[1],u/len);
      // Both halves share the same centre section across the slight bend.
      const angle=join&&u===len?midAngle+(split?0:PI):yaw;
      return axis(x,w.route.past(x,z,6449).y+.15,z,angle)
    };
    const apron=(p,q)=>{
      // Only the raised landing itself supports feet. Register the top
      // as a tread so its bounding rectangle cannot flag adjacent asphalt.
      const strip=(x,y,v,h)=>{
        S.quad(at(p,x,y),at(p,v,h),at(q,v,h),at(q,x,y),walk);
        S.contact?.stepTop(S,S.idx.length-6)
      };
      strip(-2.31,0,2.31,0);
      for(const side of [-1,1]){
        const a=side>0?p:q,c=side>0?q:p,x=side*2.76;
        S.quad(at(a,x,-.51),at(c,x,-.51),at(c,x,-.105),at(a,x,-.105),stone)
      }
      strip(-2.76,-.105,-2.31,0);
      strip(2.31,0,2.76,-.105)
    };
    const cap=(p,i,r=0,d=0)=>{
      const a=i*PI/8;
      return at(p,-(1.86+r)*Math.cos(a),2.02+(.99+r)*Math.sin(a),d)
    };
    const n=6,pts=Array.from({length:n+1},(_,i)=>frame(i===n?len:mix(.79,len,i/n)));
    const first=pts[0],last=pts[n];
    const outside=frame(-1.26),back=frame(len+1.23);
    apron(outside,first);
    if(!join)apron(last,back);
    for(const [p,sign] of [[outside,-1],[back,1]]){
      if(join&&sign===1)continue;
      const ramp=frame(sign<0?-2.17:len+2.14);
      ramp.y-=.151;
      apron(sign<0?ramp:p,sign<0?p:ramp);
      const x=sign*2.76;
      S.quad(at(ramp,x,-.51),at(ramp,-x,-.51),at(ramp,-x,-.105),at(ramp,x,-.105),stone);
      S.quad(at(ramp,x,-.105),at(ramp,-x,-.105),at(ramp,-sign*2.31),at(ramp,sign*2.31),stone)
    }
    for(let i=0;i<=n;i++){
      const p=pts[i],q=pts[i+1],border=!i||!q;
      if(q)apron(p,q);
      for(let j=0;j<8;j++){
        const a=cap(p,j),c=cap(p,j+1);
        if(q){
          const d=cap(q,j+1),e=cap(q,j),white=snow&&j>=2&&j<6;
          (white?b.snow:M).quad(a,c,d,e,white?0xe5eaed:j%2?0x526372:0x586977);
          M.quad(cap(q,j,-.061),cap(q,j+1,-.061),cap(p,j+1,-.061),cap(p,j,-.061),0x35404a);
          if(!j||j===7){
            const k=j?8:0;
            M.quad(cap(p,k,-.061),cap(q,k,-.061),cap(q,k),cap(p,k),steel)
          }
        }
        if(join&&!q&&!split)continue;
        const t=border?.085:.035;
        M.quad(cap(p,j,.033,-t),cap(p,j+1,.033,-t),cap(p,j+1,.033,t),cap(p,j,.033,t),border?edge:steel);
        if(border&&(!join||q)){
          const f=i?1:-1,k=f>0?j+1:j,l=f>0?j:j+1;
          M.quad(cap(p,k,-.105,f*t),cap(p,l,-.105,f*t),cap(p,l,.033,f*t),cap(p,k,.033,f*t),edge)
        }
      }
      for(const side of [-1,1]){
        if(join&&!q&&!split)continue;
        const x=side*1.72;
        if(!i||(!q&&!join)){
          const u=side*1.57,v=side*1.83;
          S.quad(at(p,u),at(p,v),at(p,v,.68),at(p,u,.68),stone)
        }
        // The entire post line shares the parapet contact below.
        const post=(u,v)=>at(p,x+side*u,.68,v);
        const ring=[post(-.058,-.064),post(.058,-.064),post(.058,.064),post(-.058,.064)];
        for(let k=0;k<4;k++){
          const a=ring[k],c=ring[(k+1)%4],up=([x,y,z])=>[x,y+1.68,z];
          if(side>0)M.quad(a,c,up(c),up(a),steel);
          else M.quad(c,a,up(a),up(c),steel)
        }
        if(!q)continue;
        const a=side>0?p:q,c=side>0?q:p,X=side*1.83,Y=side*1.57;
        S.quad(at(a,X,-.02),at(c,X,-.02),at(c,X,.68),at(a,X,.68),stone);
        S.quad(at(a,X,.68),at(c,X,.68),at(c,Y,.68),at(a,Y,.68),snow?0xd4dce1:0x726f6c);
        S.quad(at(a,Y,.68),at(c,Y,.68),at(c,Y),at(a,Y),0x6a6863);
        S.contact?.edge(at(p,x),at(q,x),.137,2.19,'division-wall');
        // Rails stay inside the wall envelope. No extra pole contacts.
        for(const y of [1.035,1.98]){
          const h=y>1.5?.104:.051;
          M.quad(at(a,x+.057*side,y),at(c,x+.057*side,y),at(c,x+.057*side,y+h),at(a,x+.057*side,y+h),y<1.5?railRed:edge);
          M.quad(at(c,x-.057*side,y),at(a,x-.057*side,y),at(a,x-.057*side,y+h),at(c,x-.057*side,y+h),y<1.5?railRed:steel)
        }
      }
    }
    // Raised entrance landing and descending treads meet the same solid
    // floor. Only the visible horizontal faces support feet and wheels.
    for(let j=0;j<7;j++){
      const p=frame(.89+.344*j),q=frame(.89+.344*(j+1)),h=.083*(4-Math.abs(j-3)),x=1.575;
      S.quad(at(p,-x,h),at(p,x,h),at(q,x,h),at(q,-x,h),j<4?0xada99f:0x787777);
      S.contact?.stepTop(S,S.idx.length-6);
      if(j===3)S.quad(at(q,x,h-.085),at(q,-x,h-.085),at(q,-x,h),at(q,x,h),0x55585a);
      const a=j<4?p:q,k=j<4?x:-x;
      S.quad(at(a,-k,h-.085),at(a,k,h-.085),at(a,k,h),at(a,-k,h),0x55585a)
    }
    // The entrance rails rise over the short landing, inside the posts.
    for(const side of [-1,1]){
      const x=side*1.56;
      const rail=[[.8,1.01],[2.1,1.34],[3.4,1.01],[4.3,1.01]];
      for(let j=1;j<rail.length;j++){
        const [u,h]=rail[j-1],[v,t]=rail[j],p=frame(u),q=frame(v);
        const a=at(p,x,h),c=at(q,x,t),d=at(q,x,t+.054),e=at(p,x,h+.054);
        M.quad(a,c,d,e,railRed);

        if(j===1||j===3){
          const post=j===1?p:q;
          M.box(post,x,.62,0,.053,.41,.057,railRed)
        }
      }
    }
    if(!join||split){
      const p=last;
      S.box(p,0,-.015,0,3.54,.87,.19,stone);
      S.contact?.edge(at(p,-1.7),at(p,1.7),.095,.86,'division-end')
    }
  }
  shelter([-15228.976,-12040.349],[-15213.61,-12031.703],false,false);
  shelter([-15184.088,-12015.068],[-15198.25,-12023.046],false,false);
  const mid=[-15180.561,-12056.472];
  shelter([-15196.075,-12065.596],mid,true,true);
  shelter([-15163.936,-12047.203],mid,true,false)
}

export function bayStreet(world,b,g,i){
  if(i===25){divisionEntrances(world,b);return}
  const segment=builders.get(i);
  if(!segment)return;
  const all={...b,winter:world.winter};
  const materials=i<21?{...finishes(),letter:westLetters()}:finishes();
  for(const name in materials)all[name]=new Batch();
  segment(world,all);
  for(const [name,material] of Object.entries(materials)){
    const m=all[name].emit(g,material,name!=='letter');
    if(m)m.name='Байкальская · '+name;
  }
}
