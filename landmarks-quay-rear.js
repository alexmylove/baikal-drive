// Courtyard side of the institute and the Polish Rebels Street block.
// These elevations are seen mostly in the gap between no. 2 and the cathedral.
import {PI,TAU,sides,glass,sheet,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const ochre=0xe0c091,cream=0xefe3d1,brick=0xb47c6d,base=0x784c43;
const bronze=sheet(0x736358),blue=glass(0x628293),tint=glass(0x3e606d);

function simpleRow(b,w,y,n,pitch,width,h,frame=chalk){
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*pitch;
    b.panel(x,y,.066,width,h,0,frame);
    b.panel(x,y+.086,.108,width-.162,h-.153,0,b.random()<.54?blue:tint);
    b.panel(x,y+.074,.166,.064,h-.105,0,frame);
  }
}

export function additional(b,id){
  b.shell(id,7.708,0xe4ddca,{skirt:.878,stone:0x9a7267},(i,w,h)=>{
    const n=Math.round(w/3.276);
    b.panel(0,h-.134,-.027,w+.123,.174,.179,b.winter?snow:iron);
    for(let k=0;k<2;k++)simpleRow(b,w,1.346+3.287*k,n,w/n,1.407,1.715);
  });
}

export function empire(b,id){
  b.shell(id,15.474,ochre,{skirt:1.04,stone:base,roof:bronze},(i,w,h)=>{
    b.panel(0,h-.623,-.044,w+.122,.613,.316,cream);
    b.panel(0,h-.036,-.006,w+.207,.153,.47,b.winter?snow:iron);
    if(i===6){
      // Staircase tower at the northeast corner faces the hotel driveway.
      const x=w/2-3.553;
      b.box(x,-.282,-1.882,7.465,21.04,6.311,ochre);
      b.box(x,20.722,-1.882,7.722,.165,6.566,b.winter?snow:bronze);
      b.panel(x,1.321,1.301,5.403,15.627,.093,bronze);
      for(let j=0;j<3;j++)for(let f=0;f<10;f++)
        b.panel(x+(j-1)*1.736,1.46+1.528*f,1.435,1.674,1.466,0,f>4?blue:tint);
      b.sign(x,20.899,.391,6.671,1.068,'ИМПЕРИЯ','#b52f25','','Arial',.961);
      b.rod([x-3.114,20.93,.266],[x+3.114,20.93,.266],.057,iron,4);
      b.at(x+3.758,0,-1.951,PI/2,()=>{
        b.panel(0,1.438,0,1.64,15.391,.087,bronze);
        for(let f=0;f<10;f++)b.panel(0,1.544+f*1.516,.109,1.481,1.451,0,blue);
        b.sign(0,20.923,.066,5.745,1.18,'ОТЕЛЬ','#ae2921','','Arial',.945);
      });
      for(let j=0;j<4;j++){
        const u=-w*.5+2.331+j*4.086;
        b.panel(u,.189,.026,2.788,13.964,.112,brick);
        for(let f=0;f<5;f++){
          if(!f&&(j===1||j===2))continue;
          b.pane(u,.819+2.847*f,.193,1.581,1.71,{frame:bronze,sill:false,detail:false,lintel:0});
        }
      }
      b.panel(-3.886,.259,.163,7.279,2.521,.234,0x51413c);
      b.panel(-3.886,2.696,.086,8.723,.781,2.143,cream);
      b.sign(-3.886,2.761,2.253,5.333,.688,'ИМПЕРИЯ','#8c3424');
      b.steps(-3.886,0,.264,6.233,.288,2);
      b.pad(-3.886,.026,2.031,9.418,4.783,0xb5aa9b);
      return;
    }
    const n=Math.max(2,Math.round(w/4.516));
    for(let f=0;f<5;f++){
      if(i===5)simpleRow(b,w,1.051+f*2.731,n-1,(w-5.167)/(n-1),1.602,1.551,bronze);
      else simpleRow(b,w,1.051+f*2.731,n,w/n,1.621,1.568,bronze);
    }
    if(i===5)b.pipe(-w/2+.299,h,.246,iron);
  });
}

export function bakery(b,id){
  const office=id===121410046,h=office?14.521:8.558;
  b.shell(id,h,office?0xe9dfc5:0xe9d2aa,{skirt:office?3.929:.844,stone:office?0x9a543d:base,roof:bronze},(i,w)=>{
    b.panel(0,h-.224,-.06,w+.215,.296,.369,b.winter?snow:iron);
    if(w<6.982)return;
    const n=Math.max(2,Math.round(w/(office?3.757:4.584)));
    if(office){
      if(i===0||i===1||i===6||i===5){
        b.grid(w,.236,h-.504,.015,.778,.777,0x968876,.026);
        for(const s of sides)b.pipe(s*(w/2-.383),h,.194,zinc);
      }
      for(let f=0;f<4;f++)simpleRow(b,w,1.376+f*3.284,n,w/n,1.571,1.831);
      if(i===1||i===6){
        b.condenser(-w*.206,3.407,.161);
        b.condenser(-w*.114,3.407,.161);
        b.condenser(w*.214,3.407,.161);
      }
    }else{
      for(let f=0;f<2;f++)simpleRow(b,w,1.489+3.815*f,n,w/n,2.339,1.963);
      if(i===4){
        b.roof(0,h,-12.576,w+.123,1.494,25.441,b.winter?snow:sheet(0x67716c),w-14.314);
        for(const t of [-.32,-.13,.052,.214]){
          b.box(w*t,h+.341,-5.431,1.404,1.804,1.294,0xdac6af);
          b.box(w*t,h+2.073,-5.431,1.685,.231,1.58,b.winter?snow:iron);
        }
      }
    }
  });
}

export function parish(b,id){
  b.shell(id,5.48,0xe8c69f,{skirt:.761,stone:0x916a57},(i,w,h)=>{
    b.panel(0,h-.234,-.048,w+.211,.283,.381,chalk);
    const n=Math.max(2,Math.round(w/3.032));
    simpleRow(b,w,1.544,n,w/n,1.213,2.021);
    if(i===1)b.roof(0,h,-5.516,w+.857,2.174,11.798,b.winter?snow:sheet(0x556861),w-7.718);
  });
}
