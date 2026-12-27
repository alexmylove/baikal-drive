// Offices at 10 Nizhnyaya Naberezhnaya. Two splayed wings, a concave
// granite entrance and a bowed glass tower over the eastern footprint.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const porcelain=0xf5f2e9,edge=sheet(0xdcdedd),jamb=sheet(0x697771);
const graphite=0x5b575a,granite=0x49464a,grout=0x343338;
const mall=sheet(0x1d3e40),steel=sheet(0x475f5c),green=glass(0x395b5e);
const bright=metal(0xd5d9d4),lead=sheet(0x5c6366),obsidian=sheet(0x243b3d);
const ivy=[0x3c696c,0x354e5c,0x537a76,0x406465,0x3f6063,0x627779,0x648384];
const height=8.985,roofline=36.16,band=25.96;
const tint=b=>glass(ivy[Math.floor(b.random()*ivy.length)]);

function curtain(b,x,y,z,w,h,n,v,m=obsidian){
  const pitch=w/n,rise=h/v;
  b.panel(x,y,z,w,h,.051,m);
  for(let i=0;i<n;i++)for(let j=0;j<v;j++){
    const u=x-w/2+(i+.5)*pitch,l=y+j*rise;
    b.panel(u,l+.039,z+.068,pitch-.069,rise-.078,0,tint(b),.66+b.random()*.32);
    if(b.random()<.205)b.panel(u,l+.066,z+.088,pitch-.129,(rise-.096)*(.39+.48*b.random()),0,glass(0x8e9a94),.62);
  }
  for(const a of sides)b.panel(x+a*w/2,y,z+.016,.098,h,.078,m);
}

function bow(b){
  // Four vertical pairs on a shallow cylindrical end face.
  const length=17.72,tilt=.302,r=length/(2*Math.sin(tilt));
  for(let j=0;j<8;j++){
    const a=tilt*(2*j/8-1),c=a+tilt/4;
    const angle=(a+c)*.5;
    const point=t=>[r*Math.sin(t),r*(Math.cos(t)-Math.cos(tilt))];
    const [xa,za]=point(a),[xc,zc]=point(c);
    const w=Math.hypot(xc-xa,zc-za);
    b.at((xa+xc)/2,0,(za+zc)/2,angle,()=>{
      b.panel(0,height-.32,0,w+.011,band-height+.32,0,porcelain);
      b.grid(w,height,band-height,.018,1.08,1.13,0xcacbc5,.029);
      for(let f=0;f<5;f++){
        const x=(j%2?-1:1)*(w/2-.667);
        b.panel(x,10.01+f*3.4,.046,1.319,1.527,.036,jamb);
        b.panel(x,10.074+f*3.4,.094,1.205,1.401,0,tint(b));
      }
      b.panel(0,band,.005,w+.037,roofline-band,.012,mall);
      for(let k=0;k<2;k++){
        b.panel((k-.5)*w/2,band,.025,.048,roofline-band,.038,obsidian);
        for(let f=0;f<3;f++){
          const x=(k-.5)*w/2;
          b.panel(x,band+1.014+f*3.34,.097,w/2-.066,1.45,0,
            (j===0||j===7)?mall:tint(b),.85);
        }
      }
      b.panel(0,band-.067,.011,w+.045,.183,.22,edge);
      b.panel(0,roofline-.126,-.035,w+.052,.158,.379,bright);
      b.rod([-w/2,roofline+.48,.191],[w/2,roofline+.48,.191],.046,lead,5);
      b.rod([0,roofline,.131],[0,roofline+.477,.192],.038,lead,5);
      b.face([-w/2,roofline,0],[w/2,roofline,0],[w/2,roofline,-2.16],[-w/2,roofline,-2.16],b.winter?snow:steel);
    });
  }
}

function officeElevation(b){
  const width=56.14,half=width/2;
  b.panel(half,height-.24,0,width,band-height+.25,0,porcelain);
  b.at(half,0,0,0,()=>b.grid(width,height,band-height,.016,1.154,1.133,0xc9c9c4,.03));
  b.panel(half,band,-.03,width,roofline-band,.064,mall);
  b.at(half,0,0,0,()=>b.grid(width,band,roofline-band,.052,1.138,1.133,obsidian,.041));
  b.panel(half,band-.118,0,width,.264,.217,porcelain);
  b.panel(half,roofline-.16,0,width,.199,.291,edge);
  const axis=27.962,margin=3.64;
  for(const s of sides){
    const u=axis+s*9.67;
    b.panel(u,band-.055,.092,11.953,6.795,.071,porcelain);
    b.at(u,0,.179,0,()=>b.grid(11.9,band,6.69,0,1.127,1.125,0xc5c7c3,.029));
    b.panel(u,band+6.621,.19,11.97,.121,.137,edge);
    for(let k=0;k<6;k++){
      const x=axis+s*(margin+2.091+k*4.006);
      const n=k%3===0?2:3;
      for(let f=0;f<8;f++){
        const white=f<5||k<3&&f<7;
        if(!white){
          const w=3.857;
          for(let j=0;j<3;j++)
            b.panel(x+w*(j-1)/3,10.026+f*3.4,.093,w/3-.058,1.434,0,tint(b),.71);
        }else b.pane(x,10.027+f*3.4,f>=5?.206:.045,n*.864,1.538,
          {frame:edge,panes:n,lintel:0,sill:false,detail:false,trim:.063,color:tint(b)});
      }
    }
    b.panel(axis+s*(margin+.063),height-.26,.026,.267,roofline-height+.345,.479,porcelain);
  }
  // Projecting stair bay with two uninterrupted white mullions.
  b.panel(axis,height-.244,0,7.423,roofline-height+2.52,1.219,porcelain);
  curtain(b,axis,height,1.23,5.795,roofline-height-1.6,6,9,steel);
  for(const a of [-1,1])b.panel(axis+a*.963,height,1.28,.13,roofline-height-1.597,.139,edge);
  b.panel(axis,roofline+2.311,.008,7.54,.244,1.455,b.winter?snow:edge);
  b.at(axis,0,1.226,0,()=>b.grid(7.368,roofline-1.54,3.825,.011,1.112,1.142,0xd3d3cc,.025));
  for(let k=0;k<19;k++){
    const x=(k+.5)*width/19;
    b.rod([x,roofline-.04,.126],[x,roofline+.478,.219],.038,lead,4);
  }
  b.rod([.021,roofline+.478,.215],[width-.021,roofline+.478,.215],.047,lead,5);
}

function tower(b){
  const w=56.14,d=17.72;
  b.at(0,0,-1.02,0,()=>{
    officeElevation(b);
    b.at(0,0,-d/2,-PI/2,()=>bow(b));
    b.at(w,0,-d,PI,()=>{
      b.panel(w/2,height-.212,0,w,band-height+.232,0,porcelain);
      b.panel(w/2,band,.026,w,roofline-band,.036,mall);
      for(let j=0;j<12;j++)for(let f=0;f<8;f++)
        b.pane(w*(j+.5)/12,10+f*3.4,.087,2.52,1.53,{color:tint(b),detail:false,panes:2,sill:false,lintel:0});
    });
    b.at(w,0,-d/2,PI/2,()=>{
      b.panel(0,height-.124,0,d,band-height+.127,0,porcelain);
      b.panel(0,band,.027,d,roofline-band,.036,mall);
      for(let j=0;j<4;j++)for(let f=0;f<8;f++)
        b.pane(d*((j+.5)/4-.5),10+f*3.399,.098,2.244,1.592,
          {color:tint(b),detail:false,panes:2,sill:false,lintel:0});
    });
    b.box(w/2,roofline-.146,-d/2,w,.202,d,b.winter?snow:steel);
    b.box(27.96,roofline-.219,-3.52,7.44,2.561,7.31,porcelain);
    b.box(27.96,roofline+2.285,-3.59,7.773,.24,7.74,b.winter?snow:steel);
    b.box(18.214,roofline-.14,-8.889,13.21,1.174,8.35,iron);
    b.rod([23.55,roofline,-1.11],[23.55,roofline+3.379,-1.11],.042,bright,6);
  });
}

// Granite public hall. Curved relative to the line of the entrance,
// with the glazing set back below the higher band of stone.
function entrance(b){
  const n=15,w=25.66;
  const point=t=>[w*t,.394-1.42*t+1.558*t*t-2.056*Math.exp(-((t-.665)**2)/.085)];
  for(let k=0;k<n;k++){
    const [xa,za]=point(k/n),[xc,zc]=point((k+1)/n),x=(xa+xc)/2;
    const length=Math.hypot(xc-xa,zc-za);
    b.at(x,0,(za+zc)/2,Math.atan2(za-zc,xc-xa),()=>{
      b.panel(0,-.76,-.044,length+.044,height+.872,.285,graphite,.95+.044*b.random());
      b.grid(length,.433,height-.417,.256,2,.52,0x443f42,.02);
      b.panel(0,height+.071,-.032,length+.055,.125,.441,b.winter?snow:lead);
      b.face([-length/2,height+.08,.125],[length/2,height+.08,.125],
        [length/2+.065,height+.08,-9.6],[-length/2-.065,height+.08,-9.6],b.winter?snow:steel);
      if(k<4) return;
      curtain(b,0,.853,.297,length+.016,3.349,2,1);
      b.panel(0,3.427,.409,length,.051,.041,iron);
      b.panel(0,4.244,.263,length+.01,.513,.085,grout);
      b.box(0,4.798,1.688,length+.15,.073,2.788,b.winter?snow:sheet(0x889c9e));
      b.rod([0,5.357,.245],[0,4.86,3.075],.035,bright,5);
      b.rod([0,4.715,.243],[0,4.731,3.077],.051,iron,5);
      b.rod([-length/2,4.794,3.05],[length/2,4.794,3.05],.053,bright,5);
      b.rod([-length/2,4.72,1.348],[length/2,4.72,1.348],.037,lead,5);
    });
  }
  // The actual side gap between the OSM wings is spanned by the vestibule.
  b.box(18.871,-.757,-4.254,13.43,height+.754,3.51,granite);
  b.box(15.827,-.636,.312,20.632,1.431,3.654,granite);
  b.steps(15.829,.022,2.115,20.631,.778,5,0x675e5d,.374);
  b.box(16.294,.112,3.959,21.38,.078,.147,0x817774);
  for(const x of [6.041,10.624,13.622,18.733,25.499]){
    b.rod([x,.088,3.882],[x,1.167,3.882],.048,bright,6);
    b.rod([x,.831,1.925],[x,1.926,1.925],.048,bright,6);
    b.rod([x,1.926,1.912],[x,1.108,4.084],.049,bright,7);
    b.rod([x,1.925,-.392],[x,1.925,1.928],.049,bright,7);
  }
  b.at(13.71,.783,-.637,.168,()=>{
    b.panel(0,0,.013,3.39,2.976,.085,obsidian);
    for(const s of sides){
      b.panel(s*.762,.088,.138,1.484,2.785,.028,glass(0x385454));
      b.panel(s*.103,.77,.189,.044,.752,.056,bright);
      b.panel(s*1.564,0,.033,.072,2.983,.146,steel);
    }
    b.panel(0,2.935,.107,1.682,.336,.066,0x164933);
    b.sign(0,2.966,.177,1.546,.284,'ВХОД','#f4f3df','#185735');
  });
  // Silver street lettering and open circle at the centre of the concave fascia.
  b.at(17.372,0,-1.333,.007,()=>{
    b.sign(1.134,6.298,.15,4.522,1.542,'СБЕР','#b6bbb9','','Arial',.956);
    for(let i=0;i<17;i++){
      const a=.755+i*TAU*.938/17,c=.755+(i+1)*TAU*.938/17;
      b.strip(-2.234+.743*Math.cos(a),7.112+.743*Math.sin(a),-2.234+.743*Math.cos(c),7.112+.743*Math.sin(c),.093,.113,.139,bright);
    }
    b.strip(-2.684,7.236,-2.27,6.981,.152,.117,.123,bright);
    b.strip(-2.27,6.981,-1.351,7.673,.152,.136,.123,bright);
  });
  b.pad(13.05,.043,5.294,32.12,12.58,0xb7b4af);
  for(const x of [5.016,25.816]){
    b.rod([x,-.28,5.815],[x,4.209,5.815],.073,iron,7);
    b.turn(x,4.136,5.815,0xf6f1dc,[[0,.087],[.133,.239],[.285,.231],[.422,.144],[.47,0]],8,true);
  }
}

function bankCorner(b,w){
  b.grid(w,.138,height-.167,.013,1.963,.532,grout,.025);
  b.panel(0,-.123,.013,w,.933,.073,0x625e61);
  const x=-1.482;
  b.panel(x,.245,.088,4.246,3.068,.163,iron);
  for(const s of sides){
    b.panel(x+s*.986,.323,.269,1.895,2.909,.01,green);
    b.panel(x+s*.129,1.204,.293,.051,.804,.048,bright);
    b.rod([x+s*1.985,3.113,.438],[x+s*1.985,3.38,1.943],.036,bright,6);
  }
  b.panel(x,3.417,.156,4.835,.128,1.97,b.winter?snow:steel);
  b.steps(x,.01,.115,4.982,.356,3);
  b.arch(x,5.365,.174,0,.703,.069,green,15);
  b.arch(x,5.365,.211,.704,.783,.078,iron,15);
  b.at(x,5.365,.157,0,()=>{
    for(let k=0;k<11;k++){
      const a=PI+k*PI/11,c=a+PI/11;
      b.face([0,0,0],[.709*Math.cos(a),.709*Math.sin(a),0],[.709*Math.cos(c),.709*Math.sin(c),0],null,green);
      b.strip(.741*Math.cos(a),.741*Math.sin(a),.741*Math.cos(c),.741*Math.sin(c),0,.072,.054,iron);
    }
  });
  b.address(w/2-1.42,5.079,.024,'НИЖНЯЯ НАБЕРЕЖНАЯ','10');
  b.pad(.648,.057,4.011,w+2.86,10.576,0xbbb7ad);
  // Three masts, including the tricolour on the central pole.
  for(let i=0;i<3;i++){
    const u=3.14+2.266*i,d=3.827;
    b.rod([u,-.28,d],[u,7.061,d],.037,bright,7);
    b.turn(u,.039,d,bright,[[0,.173],[.236,.134],[.396,.061]],8);
    const colors=i===1?[0xf5f2e7,0x284e8c,0xaf3642]:[0xe9ebe5,0xe4e6e1,0xe9ebe5];
    const p=(j,k)=>[u+j*.247,6.897-k*.321-j*.059+.072*Math.sin(j),d+.107*Math.sin(1.425*j+.66*i)];
    for(let j=0;j<6;j++)for(let k=0;k<3;k++){
      const a=p(j,k+1),c=p(j+1,k+1),e=p(j+1,k),f=p(j,k);
      b.face(a,c,e,f,colors[k]);b.face(f,e,c,a,colors[k]);
    }
  }
}

function westHall(b,w){
  const d=18.371;
  b.box(w/2,height-.084,-d/2,w+.091,.175,d+.174,steel);
  b.roof(w/2,height+.076,-d/2,w+.275,2.764,d+.294,b.winter?snow:steel,w-14.871);
  b.panel(w/2,7.885,.019,w,.211,.075,0x6c6567);
  for(let j=0;j<11;j++){
    const x=5.766+j*7.178;
    if(j===4||j===5){
      b.panel(x,.103,-.026,7.229,6.835,1.631,granite);
      curtain(b,x,.349,1.63,6.415,3.253,5,1);
      b.panel(x,3.68,1.561,7.21,.244,1.122,b.winter?snow:steel);
    }else{
      curtain(b,x,.719,.048,6.746,6.859,5,3);
      b.panel(x,3.784,.14,6.807,.099,.098,edge);
      b.panel(x-3.48,.29,.007,.297,7.587,.323,graphite);
    }
  }
  b.panel(w/2,height-.084,.063,w,.145,.427,lead);
  b.panel(38.06,5.388,1.671,15.651,.607,.071,granite);
  b.sign(38.061,4.209,1.756,4.863,1.461,'СБЕР','#e6e3d8','','Arial',.866);
  b.panel(38.049,3.669,1.58,15.134,.145,1.445,b.winter?snow:edge);
  for(const s of sides)b.panel(38.042+5.73*s,1.109,1.786,2.911,1.783,.046,glass(0x839995));
  b.steps(38.016,.016,1.674,4.657,.366,3);
  for(let k=0;k<60;k++){
    const x=w*.089+(w*.822)*k/59;
    b.rod([x,height+.069,.065],[x,height+2.812,-d/2],.039,lead,4);
  }
  b.rod([7.391,height+3.095,-d/2],[w-7.391,height+3.095,-d/2],.037,iron,4);
  for(let k=0;k<16;k++){
    const x=7.391+(w-14.712)*k/15;
    b.rod([x,height+2.769,-d/2],[x,height+3.113,-d/2],.04,iron,4);
  }
  b.pad(w/2,.016,2.822,w+.46,6.234,0xb8b3a5);
}

export function bank(b,id){
  b.shell(id,height,graphite,{skirt:.621,stone:granite},(i,w)=>{
    if(i===1)b.at(-w/2,0,0,0,()=>westHall(b,w));
    if(i===11)b.at(-w/2,0,0,0,()=>entrance(b));
    if(i===13)b.at(-w/2,0,0,0,()=>tower(b));
    if(i===0)bankCorner(b,w);
    if(i===10||i===9||i===4||i===2){
      const n=Math.max(2,Math.round(w/6.13));
      for(let j=0;j<n;j++)
        curtain(b,w*((j+.5)/n-.5),.838,.053,w/n-.537,6.656,4,2);
    }
  });
}
