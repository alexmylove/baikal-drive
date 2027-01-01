import {retainingEnd,retainingSection} from './quay-retaining.js';
import {solidAt,padAt} from './landmarks-square.js';
// Pedestrian crossing of Nizhnyaya Naberezhnaya and the Eternal Flame axis.
// OSM 44123742, 80927131, 80927125. The crossing is lifted, not the road.
import {PI,TAU,sides,glass,sheet,metal,glow,bronze,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const dark=sheet(0x29302f),trim=sheet(0x485152),soffit=0x5e625f,curb=0xadaca6;
const grey=0xc9c9c4,polished=sheet(0x655753),balcony=0xb3a099,copper=bronze(0x625746);

function rail(b,x,y,z,w,fall=0){
  // Circular cast-iron grille with doubled upper rails and square piers.
  const n=Math.max(1,Math.round(w/2.29)),step=w/n;
  for(let i=0;i<n;i++){
    const u=x-w/2+(i+.5)*step,h=y+fall*((i+.5)/n-.5);
    for(const [dy,t] of [[.126,.054],[.942,.048],[1.104,.065]]){
      const a=h+dy-fall/(2*n),c=h+dy+fall/(2*n);
      b.strip(u-step/2,a,u+step/2,c,z-.029,t,.059,trim);
    }
    const a=step/3,radius=Math.min(.387,a*.47);
    for(let j=0;j<3;j++){
      const c=u+(j-1)*a;
      const yy=h+fall*(j-1)/(3*n);
      for(let k=0;k<12;k++){
        const t=k*TAU/12,s=(k+1)*TAU/12;
        b.strip(c+Math.cos(t)*radius,yy+.532+radius*Math.sin(t),
          c+Math.cos(s)*radius,yy+.532+radius*Math.sin(s),z+.009,.034,0,dark);
      }
      b.panel(c,yy+.101,z-.013,.054,.46-radius,.039,dark);
      b.panel(c,yy+.496+radius,z-.013,.054,.468-radius,.039,dark);
      b.panel(c,yy+.954,z-.024,.187,.134,.037,dark);
    }
    b.box(u-step*.5,h-fall/(2*n),z,.101,1.173,.094,dark);
    b.box(u-step*.5,h-fall/(2*n)+1.159,z,.142,.069,.123,trim);
  }
  b.box(x+w/2,y+fall/2,z,.111,1.17,.094,dark);
}

function span(b,x,width){
  const n=14,y=t=>5.144+2.641*t*(1-t),l=-x/2;
  for(let i=0;i<n;i++){
    const c=i/n,d=(i+1)/n,u=x*(c-.5),v=x*(d-.5),ya=y(c),yb=y(d),w=width/2;
    const a=[-w,ya,u],q=[-w,yb,v],r=[w,yb,v],s=[w,ya,u];
    b.face(a,q,r,s,b.winter?snow:0xc2b7aa);
    b.face([-w,ya-.573,u],[w,ya-.573,u],[w,yb-.573,v],[-w,yb-.573,v],0x929697);
    for(const t of sides){
      const m=(u+v)/2,high=(ya+yb)/2;
      b.at(t*w,high,m,t*PI/2,()=>{
        const len=v-u,delta=(ya-yb)*t;
        for(const [h,thick,z,material] of [[-.313,.571,0,0x818688],[-.054,.253,.061,0x969b9b],[.071,.078,.09,curb]]){
          b.strip(-len/2,h-delta/2,len/2,h+delta/2,z,thick,.069,material);
        }
        rail(b,0,.098,.058,len,delta);
      });
    }
    if(i>0)b.box(0,ya-.684,u,width-.231,.197,.183,0x434a4b);
    // Dark transverse girders below the lighter arched soffit.
    for(const dx of [-.377,0,.377]){
      const x0=width*dx;
      b.at(x0,(ya+yb)/2,(u+v)/2,PI/2,()=>{
        b.strip((u-v)/2,-.788+(yb-ya)/2,(v-u)/2,-.788+(ya-yb)/2,0,.264,.098,dark);
        b.strip((u-v)/2,-.91+(yb-ya)/2,(v-u)/2,-.91+(ya-yb)/2,0,.062,.293,trim)
      })
    }
  }
  for(const s of sides){
    b.box(0,-1.273,s*(x/2+.781),width+1.246,6.392,2.52,grey);
    b.box(0,4.914,s*(x/2+.569),width+1.316,.239,2.689,curb);
    b.box(0,4.574,s*(x/2+.879),width+.963,.247,3.376,soffit);
  }
}

function stairs(b,start,length,s){
  const n=34,rise=5.019/n,tread=(length-3.68)/n;
  // Three flights with landings. Lower sections disappear into the allée.
  for(let j=0;j<n;j++){
    const landing=j===11||j===22,offset=(j>=11?1.84:0)+(j>=22?1.84:0);
    const y=5.143-(j+1)*rise,z=start+s*((j+.5)*tread+offset);
    b.box(0,-.415,z,4.322,y+.406,tread+.012,b.winter?snow:curb);
    padAt(b,4.322,tread+.012,0,y-.009,z,'tread');
    b.box(0,y-.042,z+s*tread*.474,4.324,.052,.054,b.winter?snow:grey);
    if(landing)b.box(0,-.31,z-s*(.92+tread/2),4.336,y+.448,1.875,b.winter?snow:curb);
    if(landing)padAt(b,4.336,1.875,0,y+.138,z-s*(.92+tread/2),'tread');
  }
  for(let j=0;j<3;j++){
    const first=j*11,last=j===2?34:first+11;
    const z0=start+s*(first*tread+j*1.84),z1=start+s*(last*tread+j*1.84);
    const y0=5.157-first*rise,y1=5.157-last*rise;
    for(const k of sides)b.at(k*2.166,0,0,k*PI/2,()=>{
      b.strip(-k*z0,y0,-k*z1,y1,0,.406,.266,0xb1a397);
      b.strip(-k*z0,y0+.986,-k*z1,y1+.986,.092,.063,.074,dark);
      b.strip(-k*z0,y0+.316,-k*z1,y1+.316,.102,.056,.06,dark);
      for(let n=0;n<6;n++){
        const u=(n+.5)/6;
        solidAt(b,'quay-rail',Math.abs(z1-z0)/6,1.397,.159,-k*(z0+(z1-z0)*u),y0+u*(y1-y0)-.215,.086);
        b.panel(-k*(z0+(z1-z0)*u),y0+u*(y1-y0)+.161,.118,.053,.844,0,dark);
      }
      if(j<2){
        b.panel(-k*(z1+s*.92),y1-.136,0,1.84,.32,.249,balcony);
        solidAt(b,'quay-rail',1.84,1.215,.249,-k*(z1+s*.92),y1-.136,.125);
        b.panel(-k*(z1+s*.92),y1+.975,.074,1.841,.057,.058,dark);
      }
    });
  }
}

function abutments(b){
  const lo=397;
  for(const side of sides){
    const hi=retainingEnd(side);
    const high=s=>retainingSection(s,side).h;
    const offset=s=>retainingSection(s,side).d-7.916;
    const top=(s,d,h=0)=>b.point(s,side*(d+offset(s)),high(s)+h);
    for(let i=lo;i<hi;i+=3){
      const a=i,c=Math.min(hi,i+3);
      if(a>=c)break;
      const l=b.point(a,(7.61+offset(a))*side,-.413),m=b.point(c,(7.61+offset(c))*side,-.413);
      const q=top(c,7.916),p=top(a,7.916);
      const inside=side>0?[m,l,p,q]:[l,m,q,p];
      b.face(...inside,grey,.847+.112*b.random());
      b.rod(l,p,.018,0xa5aaa7,4);
      if(a>=400&&a<520){
        const toe=(s,d,y)=>b.point(s,side*d,y);
        const lower=toe(a,7.563,.122),upper=toe(a,7.61,.327);
        const lowEnd=toe(c,7.563,.122),highEnd=toe(c,7.61,.327);
        b.face(...(side>0?[lowEnd,lower,upper,highEnd]:[lower,lowEnd,highEnd,upper]),0x929694,.917+(i%11)*.006);
        b.rod(upper,highEnd,.017,0x868986,4)
      }
      const t=top(a,8.314),u=top(c,8.314);
      b.face(...(side>0?[q,p,t,u]:[p,q,u,t]),b.winter?snow:curb);
      b.rod(p,q,.076,b.winter?snow:0x939996,5);
      const depth=side>0?14.731:22.847;
      const low0=b.point(a,side*depth,-.155),low1=b.point(c,side*depth,-.155);
      const back=side>0?[u,t,low0,low1]:[t,u,low1,low0];
      if(c===hi)b.face(m,q,u,low1,grey);
      if(b.mats?.turf)b.lawn.quad(...back,b.winter?0xebf0ed:0xb8ccac,[a/6,0,c/6,1]);
      else b.face(...back,b.winter?snow:0x6e8644);
      // Preserve the wall colour sequence. The former conical crowns
      // now share the main foliage batch and its trunk registration.
      if(side===1&&(i<499||i>512)&&i>418&&i<521&&i%2){b.random();b.random()}
    }
  }
}

function axis(b,start,end,f){
  const [x,z]=start,[x1,z1]=end;
  const ox=(x+x1)/2-b.base.x,oz=(z+z1)/2-b.base.z;
  b.at(ox,b.r.at(506).y-b.base.y+.102,oz,Math.atan2(x1-x,z1-z),()=>f(Math.hypot(x1-x,z1-z)));
}

export function crossing(b){
  abutments(b);
  axis(b,[-18386.86,-15800.28],[-18392.38,-15831.82],len=>{
    span(b,len,4.122);
    stairs(b,len/2,29.011,1);
    stairs(b,-len/2,25.389,-1);
  });
}

import {mark} from './history-tags.js';
export function flame(b){
  const y=b.r.at(763).y-b.base.y+.641;
  mark(b,'flame',()=>b.at(-18366.41-b.base.x,y,-15684.898-b.base.z,.17,()=>{
    b.pad(0,0,0,33.449,42.995,0xc6b7b0);
    for(const s of sides){
      b.box(s*5.746,.024,0,.413,.041,41.562,0x91786e);
      b.box(0,.026,s*4.391,32.542,.033,.396,0x91786e);
      for(const q of sides){
        b.box(s*12.018,.034,q*9.826,.899,.866,10.664,balcony);
        b.box(s*12.018,.901,q*9.826,.979,.074,10.768,b.winter?snow:0xc4b3ad);
        b.box(s*8.371,.055,q*14.835,6.895,.882,.921,balcony);
        b.box(s*8.371,.921,q*14.835,6.895,.072,.946,b.winter?snow:0xc4b3ad);
      }
    }
    b.box(0,.061,0,6.716,.278,6.641,deep);
    b.box(0,.281,0,7.106,.544,7.051,polished);
    b.box(0,.823,0,7.149,.074,7.084,sheet(0x392f2d));
    for(let k=0;k<5;k++){
      const a=k*TAU/5,c=(k+1)*TAU/5;
      const v=(t,r,y)=>[Math.sin(t)*r,y,Math.cos(t)*r];
      const p=v(a,1.439,.913),q=v(c,1.439,.913),u=v((a+c)/2,.614,.917);
      b.face(p,u,[0,1.121,0],null,zinc);
      b.face(u,q,[0,1.121,0],null,alloy);
    }
    b.turn(0,1.096,0,glow(0xff9a25),[[0,.079],[.153,.125],[.463,0]],6);
  }));
  // Granite bust on the central landing at the south end of the crossing.
  mark(b,'beloborodov',()=>b.place(508.92,-48.76,0,()=>{
    b.box(0,-.393,0,2.218,.784,1.599,0x756660);
    b.box(0,.319,0,1.217,2.184,.901,0x9e7660);
    b.box(0,2.411,0,1.334,.158,.969,polished);
    b.turn(0,2.564,0,copper,[[0,.476],[.472,.704],[.673,.547],[.858,.206]],9,true,.523);
    b.turn(0,3.343,0,copper,[[0,.169],[.297,.257],[.504,.239],[.599,.143]],9,true,.87);
    b.turn(0,3.851,0,copper,[[0,.309],[.184,.323],[.218,.042]],10,true,.871);
    b.sign(0,1.834,.466,1.082,.217,'А. П. БЕЛОБОРОДОВ','#f2d694');
  }));
}
