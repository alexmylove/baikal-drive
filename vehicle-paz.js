// Irkutsk public transport fleet. Measurements and reference links are in
// qa/vehicle/paz.md. All panels, route cards and lenses are drawn locally.
// The curbside doors are morph targets of the trim mesh. Their poses and
// the four instanced wheels belong to the individual bus.
import * as T from 'three';
import { Batch,PI,TAU,clamp,smooth,mix,mat,unlit,canvasMap,group } from './vehicle-mesh.js';

import {enamel,finishPaint,hardware,finishTrim,glazing,wheelGeometry,projector,occupant,lodControl} from './vehicle-coachwork.js';

const black=0x14191c,seal=0x25292e,chrome=0xbbc5c6,dark=0x484b50,white=0xf5f3e8;
const memo=new Map(),plates={
  plate:[8,8,684,143],route:[8,170,731,230],badge:[758,170,252,238],
  banner:[8,427,1008,159],number:[8,601,221,222],side:[249,602,757,221],
  logo:[8,836,337,88],small:[357,836,538,78],air:[8,934,1001,83]
};
function cardMap(number){
  const vector=number===524,green=number===65;
  const map=canvasMap(1024,1024,(ctx,w,h)=>{
    const ink='#141923',paper='#ebeae3',cream='#fee359',navy='#13567c';
    const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const text=(s,x,y,sz,width,col,font='Arial')=>{
      ctx.font='900 '+sz+'px '+font;ctx.fillStyle=col;
      ctx.fillText(s,x,y,width);
    };
    const draw=(name,fn)=>{
      const [x,y,a,b]=plates[name];ctx.save();ctx.translate(x,y);
      ctx.beginPath();ctx.rect(0,0,a,b);ctx.clip();ctx.textBaseline='middle';ctx.textAlign='center';
      box(0,0,a,b,ink);fn(a,b);ctx.restore();
    };
    draw('plate',(w,h)=>{
      box(5,5,w-10,h-10,paper);box(492,0,6,h,ink);
      text(vector?'У 762 ХЕ':green?'Н 751 МВ':'М 258 СТ',249,82,127,461,ink);
      text('138',591,52,84,159,ink);text('RUS',554,114,26,79,ink);
      for(let i=0;i<3;i++)box(604,93+i*12,56,12,['white','#084f98','#d12b30'][i]);
    });
    draw('route',(w,h)=>{
      if(vector){
        box(0,0,w,h,paper);box(0,0,257,h,'#216894');
        text('524',128,122,134,231,paper);
        text('Иркутск',493,63,94,411,navy,'Georgia');
        text('Листвянка',493,165,94,421,navy,'Georgia');
      }else{
        box(6,5,217,222,cream);text(String(number),115,132,221,204,ink);
        text(green?'7-Й МИКРОРАЙОН':'НОВО-ЛЕНИНО',476,47,63,447,cream);
        text('СКВЕР КИРОВА',476,118,61,443,paper);
        text('ЦЕНТР',477,185,59,441,cream);
      }
    });
    draw('number',(w,h)=>{box(0,0,w,h,vector?navy:cream);text(String(number),w/2,126,207,w-17,vector?paper:ink)});
    draw('side',(w,h)=>{
      box(0,0,w,h,vector?paper:'#22467b');
      box(5,5,222,h-10,vector?navy:cream);
      text(String(number),117,130,194,203,vector?paper:ink);
      text(vector?'АВТОВОКЗАЛ':'УЛ. ЛЕНИНА',491,48,59,463,vector?navy:paper);
      text(vector?'БАЙКАЛЬСКИЙ ТРАКТ':'ЦЕНТРАЛЬНЫЙ РЫНОК',491,116,53,457,vector?ink:cream);
      text(vector?'ЛИСТВЯНКА':'СКВЕР КИРОВА',491,178,58,458,vector?navy:paper);
    });
    draw('banner',(w,h)=>{
      const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1b436b');g.addColorStop(.51,'#2fb6db');g.addColorStop(1,'#214557');
      box(0,0,w,h,g);ctx.fillStyle='#aae0ed';ctx.beginPath();ctx.moveTo(0,135);
      for(let x=0;x<w;x+=11)ctx.lineTo(x,111+19*Math.sin(x*.038)+9*Math.sin(x*.079));
      ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
      for(let i of [-1,1]){
        const content=i===-1?'БАЙКАЛ':'СИБИРЬ';
        text(content,w/2+259*i,88,111,443,paper,'Georgia');
        text(content,w/2+259*i,88,103,431,'#db4974','Georgia');
      }
    });
    draw('badge',(w,h)=>{
      box(0,0,w,h,'#1c2125');ctx.translate(126,119);ctx.strokeStyle='#e3e1d7';ctx.lineWidth=15;
      ctx.beginPath();if(vector){
        ctx.moveTo(-92,-94);ctx.lineTo(92,-94);ctx.lineTo(64,68);ctx.lineTo(0,103);ctx.lineTo(-64,68);ctx.closePath();
      }else ctx.arc(0,0,97,0,TAU);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-61,55);ctx.lineTo(-22,-29);ctx.lineTo(28,-21);
      ctx.lineTo(48,-56);ctx.lineTo(58,-31);ctx.lineTo(6,1);ctx.lineTo(-26,18);ctx.lineTo(20,54);ctx.stroke();
    });
    draw('logo',(w,h)=>text('П А З',w/2,h*.581,89,w*.91,paper));
    draw('small',(w,h)=>{
      box(0,0,w,h,paper);text('АВТОКОЛОННА 1880',w/2,h*.57,58,w*.96,'#a47131')
    });
    draw('air',(w,h)=>{
      box(0,0,w,h,'#15191c');for(let x=5;x<w;x+=22)box(x,0,4,h,'#6e7170');
      for(let y=4;y<h;y+=17)box(0,y,w,4,'#777978');
    });
  });
  return unlit(0xe4e5e3,{map});
}
function card(b,m,id,x,y,width,height,loc,normal,n=1){
  const [u0,v0,w,h]=plates[id];
  b.panel(m,n,1,(u,v)=>[...loc(x+(u-.5)*width,y+(v-.5)*height),1,
    (u0+mix(1,w-1,u))/1024,1-(v0+mix(h-1,1,v))/1024],normal);
}
const sidePoint=(side,x)=>(z,y)=>[side*x,y,-side*z];
// A curved gasket and a true glass opening. The controls are sampled on
// the underlying body surface so the return lip remains flush in oblique views.
function pane(b,trim,glass,point,normal,left,right,bottom,top,r,border,detail){
  const n=detail?5:2,rows=n*2+1;
  const edge=(u,v,k=0,pad=0)=>{
    const row=Math.round(v*rows);
    const a=PI*.5*(row<=n?row/n:(rows-row)/n);
    const radius=r-pad;
    const inset=pad+radius*(1-Math.sin(a));
    const dy=pad+radius*(1-Math.cos(a));
    return point(mix(left+inset,right-inset,u),row<=n?bottom+dy:top-dy,k);
  };
  const borderStrip=(c,d,h1,h2,tint)=>{
    for(let i of [0,1]){
      b.panel(trim,1,rows,(u,v)=>edge(i,v,mix(h1,h2,u),mix(c,d,u)),normal,tint);
      b.panel(trim,1,1,(u,v)=>edge(u,i,mix(h1,h2,v),mix(c,d,v)),normal,tint);
    }
  };
  borderStrip(0,border,.006,.003,0x15191e);
  if(detail)borderStrip(.004,.012,.008,.01,0x3e4548);
  b.panel(glass,detail?6:3,rows,(u,v)=>edge(u,v,.003+.009*Math.sin(PI*u)*Math.sin(PI*v),border),normal);
  // Fill the small pieces of rubber behind the rounded corners.
  for(let i of [0,1])for(let j of [0,1]){
    const center=point(i?right:left,j?top:bottom,.002);
    const edgeAt=t=>edge(i,j?1-t:t,.005);
    for(let k=0;k<n;k++)b.face(trim,[center,edgeAt(k/rows),edgeAt((k+1)/rows)],normal,0x1e2228);
  }
}

function makeTemplate(number,contactShadow,level=2){
  const detail=level>0;
  const vector=number===524,green=number===65;
  const length=vector?7.64:7.0,L=length/2,W=vector?1.2225:1.25,bodyHeight=vector?3.005:2.934;
  const wheelRadius=vector?.401:.415,base=vector?3.80:3.60;
  const axles=vector?[-2.323,1.477]:[-1.88,1.72];
  const doors=vector?[[-1.223,.794],[2.931,.744]]:[[-2.83,.819],[2.797,.88]];
  const y0=vector?.298:.395,sill=vector?1.299:1.59,lintel=vector?2.728:2.646;
  const endZ=L-(vector?.287:.226);
  const b=new Batch(),g=group(null,'Traffic · ПАЗ '+(vector?'Вектор NEXT':'32054')+' · '+number);
  const paint=enamel(),trim=hardware(),glass=glazing(vector?.762:.687);
  const light=mat(0xddd8be,.204,.148,{emissive:0xffe6bc,emissiveIntensity:.3});
  const brake=mat(0xb1131b,.213,.162,{emissive:0xf8070a,emissiveIntensity:.22});
  const left=mat(0xbb6512,.22,.21,{emissive:0xff6205,emissiveIntensity:.04}),right=left.clone();
  const labels=cardMap(number);
  const box=(m,x,y,z,w,h,d,c=0xffffff,r=0)=>b.box(m,[x,y,z],[w,h,d],r,null,c,detail&&r>.037?2:1);
  const body=(x,y,z,w,h,d,r=0)=>box(paint,x,y,z,w,h,d,0xffffff,r);
  const trimBox=(x,y,z,w,h,d,col=black,r=0)=>box(trim,x,y,z,w,h,d,col,r);
  const sideX=y=>{
    const top=clamp((y-lintel)/(bodyHeight-lintel));
    return W-.046*smooth(y0+.193,y0,y)-(vector?.036:.021)*smooth(1.686,lintel,y)
      -.206*(1-Math.sqrt(Math.max(0,1-top*top)))+.006*Math.sin(PI*clamp((y-y0)/1.07));
  };
  const capZ=(f,x,y)=>{
    const fade=1-Math.sqrt(Math.max(0,1-Math.min(1,Math.abs(x)/sideX(y))**8));
    const near=f<0;
    const inset=near?(vector?.184:.065)*smooth(1.408,2.973,y):.049*smooth(1.574,bodyHeight,y);
    const roll=.071*smooth(lintel+.014,bodyHeight,y);
    const skirt=.044*smooth(y0+.174,y0,y);
    return f*mix(L-.014-inset-roll-skirt,endZ,fade);
  };
  const end=(f,x,y,k=0)=>[x,y,capZ(f,x,y)+k*f];
  function capPanel(f,material,u0,u1,low,high,k=0,tint=0xffffff,n=12){
    b.panel(material,n,2,(u,v)=>{
      const y=mix(low,high,v);
      return [...end(f,sideX(y)*mix(u0,u1,u),y,k),.86+.14*v];
    },[0,0,f],tint);
  }
  function strip(side,material,z0,z1,low,high,k=0,tint=0xffffff){
    b.panel(material,1,detail?4:2,(u,v)=>{
      const y=mix(low,high,v);
      return [side*(sideX(y)+k),y,mix(z0,z1,u),.914+.086*v];
    },[side,0,0],tint)
  }
  // Passenger seats, a floor over a dark ladder chassis, two roof vents.
  trimBox(0,.622,0,1.457,.522,2*endZ-.064,black);
  const floorEnd=endZ-.046;
  trimBox(-.224,.938,0,2*W-.736,.087,2*floorEnd,0x444444);
  let cut=-floorEnd;
  for(const [d,span] of [...doors,[floorEnd,0]]){
    const end=d-span/2;
    if(end>cut)trimBox(W-.361,.938,(cut+end)/2,.436,.087,end-cut,0x444444);
    cut=d+span/2;
  }
  trimBox(0,2.765,0,2.153,.086,2*endZ-.267,0x74746b);
  for(let side of [-1,1]){
    for(let i=0;i<7;i++){
      const z=2.796-i*.824;
      if(side>0&&doors.some(([d])=>Math.abs(d-z)<.605))continue;
      const x=side*.776;
      trimBox(x,1.547,z,.703,.503,.163,i%3?0x2f434a:0x544842);
      trimBox(x,1.782,z,.617,.098,.161,0x5c6363);
      trimBox(x,1.298,z-.144,.696,.144,.423,0x222836);
      if(i<6&&((number+i+(side<0?2:0))%3===0||(i===2&&side>0))){
        const tint=(i+number)%4;
        occupant(b,trim,x+side*.041,z-.198,1.802+tint*.024,[0x342532,0x222f3a,0x787263,0x392937][tint],i%2?0x392720:0x19191c,false,level);
      }
    }
    const a=side*.707;
    b.tube(trim,[[a,2.631,-2.628],[a,2.427,-2.572],[a,2.427,2.898]],.019,5,0xb7a04d);
    for(let z of [-1.829,-.128,1.782])b.tube(trim,[[a,1.066,z],[a,2.461,z]],.022,5,0xaa8942);
  }
  trimBox(-.31,1.308,-endZ+.19,1.47,.247,.473,0x26282a);
  trimBox(-.592,1.648,-endZ+.762,.523,.577,.155,0x383c3e,.045);
  occupant(b,trim,-.583,-endZ+.578,1.843,0x28353c,0x191d20,true,level);
  b.ring(trim,[-.583,1.512,-endZ+.481],'y',.217,.019,16,5,black);
  for(const z of [-1.257,1.075]){
    trimBox(0,bodyHeight+.021,z,1.117,.067,.71,black,.023);
    body(0,bodyHeight+.071,z,1.122,.048,.719,.023);
  }
  if(vector){
    body(0,bodyHeight+.093,.472,1.625,.139,2.745,.078);
    for(let i=0;i<7;i++)trimBox(0,bodyHeight+.169,.33+.091*i,1.104,.013,.046,0x666569);
  }
  // Inboard arches, outer arch lips, smooth roof shoulders and gasketed windows.
  for(const side of [-1,1]){
    const target=[side,0,0];
    const breaks=side>0?[[-endZ,doors[0][0]-doors[0][1]/2],
      [doors[0][0]+doors[0][1]/2,doors[1][0]-doors[1][1]/2],[doors[1][0]+doors[1][1]/2,endZ]]:[[-endZ,endZ]];
    const R=wheelRadius+.094;
    for(const [a,d] of breaks){
      if(d<a+.005)continue;
      const points=[[a,y0]];
      for(const z of axles){
        if(z<a||z>d)continue;
        points.push([z-R,y0]);
        for(let i=0;i<=16;i++)points.push([z-R*Math.cos(PI*i/16),wheelRadius+R*Math.sin(PI*i/16)]);
        points.push([z+R,y0]);
      }
      points.push([d,y0]);
      b.panel(paint,points.length-1,detail?10:4,(u,v)=>{
        const [z,low]=points[Math.round(u*(points.length-1))],y=mix(low,sill,v);
        return [side*sideX(y),y,z,.616+.384*smooth(.28,.976,y)];
      },target);
      if(!vector&&d-a>.9){
        strip(side,trim,a,d,1.008,1.056,.017,black);
        strip(side,trim,a+.033,d-.043,1.078,1.144,.009,green?0x078a70:0xea5218);
      }
      if(vector)strip(side,trim,a,d,1.024,1.042,.006,0x77777b);
      if(d-a>.733){
        for(let z=a+.379;z<d-.125;z+=1.633){
          if(axles.some(j=>Math.abs(z-j)<R+.113))continue;
          trimBox(side*(W+.008),.693,z,.031,.031,.162,0x56595c);
          box(side<0?left:right,side*(W+.019),.61,z,.029,.064,.125,0xc17b35);
        }
      }
    }
    for(const z of axles){
      const arc=(u,t=0)=>[Math.cos(PI*u)*(R+t)+z,wheelRadius+Math.sin(PI*u)*(R+t)];
      b.panel(trim,16,1,(u,v)=>{const [q,y]=arc(u);return [side*(W-.27),mix(.333,y,v),q]},target,0x15181b);
      b.panel(trim,16,1,(u,v)=>{const [q,y]=arc(u);return [side*(W-.276*v),y,q]},[0,-1,0],0x18191a);
      b.panel(vector?paint:trim,16,3,(u,v)=>{
        const [q,y]=arc(u,v*.064);return [side*(W+.016+.019*Math.sin(v*PI)),y,q];
      },target,vector?0xfefefe:0x393e3f);
      trimBox(side*(W-.133),.325,z+R+.033,.265,.293,.051,0x242326);
    }
    if(!vector&&green)for(let i=0;i<3;i++){
      const h=i===1?.342:.271,z=axles[1]-.272+.178*i;
      b.face(trim,[[side*(W+.009),1.133,z],[side*(W+.009),1.133,z+.145],
        [side*(W+.009),1.133+h,z+.313],[side*(W+.009),1.133+h,z+.168]],target,[0x09adbe,0x1196dc,0x254887][i]);
    }
    // Pressed lower access flaps with hinges, recessed latches and a
    // continuous black rubber rubbing strip below the colour band.
    if(detail){
      const offset=(z,y,h=.011)=>[side*(sideX(y)+h),y,z];
      const edge=(z0,y0,z1,y1,d=.004,c=0x32353a)=>b.tube(trim,[offset(z0,y0),offset(z1,y1)],d,5,c);
      const access=(z0,z1,yTop)=>{
        const bottom=y0+.092;
        for(const z of [z0,z1]){
          b.curve(trim,7,u=>offset(z,mix(bottom,yTop,u)),.0052,4,0x444446);
          trimBox(side*(W+.008),yTop-.054,z+(z===z0?.106:-.106),.023,.024,.117,0x8a8882,.006);
        }
        edge(z0,bottom,z1,bottom);edge(z0,yTop,z1,yTop);
        const middle=.5*(z0+z1);
        trimBox(side*(W+.017),yTop-.126,middle,.036,.056,.127,black,.012);
        trimBox(side*(W+.037),yTop-.123,middle,.013,.013,.093,0x808689);
        for(let z of [z0+.026,z1-.026]){
          b.disc(trim,offset(z,bottom+.041,.014),'x',.008,side,6,0x9ca5a7);
        }
      };
      for(let [lo,hi] of breaks){
        const span=hi-lo;
        if(span<.17)continue;
        let start=lo+.018;
        for(const zc of [...axles,hi+R]){
          const end=Math.min(hi-.018,zc-R-.008);
          if(end>start)strip(side,trim,start,end,y0+.018,y0+.044,.013,0x3e4144);
          start=Math.max(start,zc+R+.008);
        }
        strip(side,trim,lo+.014,hi-.012,sill-.067,sill-.046,.011,0x7d7e82);
        if(!vector)strip(side,trim,lo+.014,hi-.012,1.173,1.187,.012,green?0x07503f:0x9e3524);
        for(let v=lo+.212;v<hi-.039;v+=.542)b.disc(trim,offset(v,sill-.086,.014),'x',.0053,side,5,0xa9a397);
      }
      const c0=side>0&&vector?-.698:axles[0]+R+.147,c1=axles[1]-R-.13;
      const mid=(c0+c1)*.5;
      access(c0,mid-.018,.963);access(mid+.018,c1,.963);
      const datum=axles[1]+R+.173;
      if(side<0&&endZ-datum>.701){
        access(datum,endZ-.147,vector?1.194:.964);
        for(let j=0;j<5;j++){
          strip(side,trim,datum+.097,endZ-.241,y0+.15+j*.041,y0+.164+j*.041,.019,0x545451);
        }
      }
      if(side<0){
        const fuel=c0+.194;
        b.disc(trim,offset(fuel,.734,.017),'x',.091,side,20,0x4f5355);
        b.disc(trim,offset(fuel,.734,.019),'x',.072,side,20,0x979994);
        b.disc(trim,offset(fuel,.734,.023),'x',.053,side,16,0x1e2022);
        trimBox(side*(W+.035),.734,fuel,.019,.018,.083,0x888883,.005);
      }
      // High corner markers, roof rails and a ribbed luggage shelf.
      for(let v=-endZ+.243;v<endZ-.142;v+=.598){
        trimBox(side*(W-.027),lintel+.017,v,.024,.041,.018,0x919597);
      }
      for(let y of [2.414,2.528]){
        b.tube(trim,[[side*.886,y,-1.827],[side*.886,y,2.841]],.013,5,0x9a9181);
      }
      for(let z of [-endZ+.502,endZ-.46]){
        const v=sideX(lintel+.076);
        trimBox(side*(v+.012),lintel+.076,z,.028,.075,.176,0x393e3d,.011);
        box(z<0?(side<0?left:right):brake,side*(v+.026),lintel+.077,z,.024,.053,.138,z<0?0xf9a938:0xac1513,.01);
      }
    }
    const cabin=(a,d,sections,driver=false)=>{
      if(d<=a+.051)return;
      const l=(d-a)/sections;
      for(let j=0;j<sections;j++){
        const lo=a+j*l,hi=lo+l,edge=vector?.016:.024;
        const surface=(z,y,k)=>[side*(sideX(y)+k),y,z];
        pane(b,trim,glass,surface,target,lo+edge,hi-edge,sill+.006,lintel-.003,
          vector?.073:.105,vector?.027:.034,detail);
        strip(side,trim,lo,lo+edge+.001,sill,lintel,.003,seal);
        strip(side,trim,hi-edge-.001,hi,sill,lintel,.003,seal);
        if(detail&&j&& !vector){
          strip(side,paint,lo-.019,lo+.019,sill+.021,lintel-.018,.008);
        }
        if(!vector&&!driver){
          strip(side,trim,lo,hi,2.271,2.306,.011,black);
          strip(side,trim,mix(lo,hi,.57),mix(lo,hi,.57)+.03,2.293,lintel,.017,black);
          if(detail){
            strip(side,trim,lo+.084,hi-.11,2.296,2.309,.019,0x70777a);
            trimBox(side*(sideX(2.343)+.02),2.343,mix(lo,hi,.618),.03,.026,.067,black);
          }
        }
      }
      strip(side,trim,a,d,sill-.022,sill+.027,.004,seal);
      strip(side,trim,a,d,lintel-.025,lintel+.022,.004,seal);
    };
    if(side<0){
      const edge=vector?-2.279:-2.318;
      cabin(-endZ,edge,1,true);cabin(edge,endZ,5);
      if(!vector){
        for(let z of [-endZ+.039,edge])strip(side,trim,z,z+.012,y0+.135,sill,.011,0x626568);
        trimBox(side*(W+.018),1.5,edge-.146,.043,.046,.183,chrome);
      }
    }else{
      for(const [a,d] of breaks)cabin(a,d,d-a<2?1:vector?3:4,d-a<2);
    }
    b.panel(paint,1,detail?14:7,(u,v)=>{
      const y=mix(lintel,bodyHeight,Math.sin(v*PI*.5));
      return [side*sideX(y),y,mix(-endZ,endZ,u),.85+.15*v];
    },target);
    if(!vector)strip(side,trim,-endZ,endZ,lintel+.053,lintel+.076,.011,dark);
    if(!vector){
      const z=side<0?.161:-.486;
      card(b,labels,'side',-side*z,1.858,1.022,.371,sidePoint(side,W+.014),target);
    }else{
      card(b,labels,'small',-side*.018,1.168,1.336,.168,sidePoint(side,W+.016),target);
    }
    const xx=side*(W+.101),zz=-endZ-.053,mirrorY=vector?2.365:2.111;
    const xArm=xx+.118*side;
    b.tube(trim,[[side*(W-.072),mirrorY+.235,zz+.154],[side*(W+.128),mirrorY+.333,zz+.021],
      [xArm,mirrorY+.289,zz-.102],[xArm,mirrorY+.19,zz-.126]],.026,detail?9:5,black);
    box(vector?paint:trim,xArm,mirrorY,zz-.12,.217,.483,.125,vector?white:black,.061);
    trimBox(xArm,mirrorY,zz-.061,.206,.465,.038,0x1c1e22,.018);
    trimBox(xArm,mirrorY+.049,zz-.041,.175,.332,.021,0x667587,.01);
    trimBox(xArm,mirrorY-.166,zz-.041,.173,.085,.021,0x4c5a6c,.01);
    if(detail){
      trimBox(side*(W+.01),mirrorY+.256,zz+.152,.067,.137,.129,0x404249,.016);
      trimBox(xArm,mirrorY+.256,zz-.135,.089,.073,.102,black,.027);
      b.cylinder(trim,[xArm,mirrorY+.246,zz-.121],'y',.037,.203,13,0x3c4041);
      b.tube(trim,[[xArm-side*.091,mirrorY+.042,zz-.181],[xArm+side*.091,mirrorY+.042,zz-.181]],.006,5,0x626568);
      trimBox(xArm,mirrorY-.121,zz-.026,.175,.014,.017,black);
      // Rounded weatherstrip follows the junction between roof and sidewall.
      b.tube(trim,[[side*(W-.042),lintel+.079,-endZ],[side*(W-.042),lintel+.079,endZ]],.015,6,0x52575d);
    }
  }
  if(detail){
    for(let s of [-1,1]){
      const x=s*(W-.27);
      for(let j=0;j<3;j++){
        const d=(.156*j)*s;
        trimBox(x-d,bodyHeight+.021,-.131,.026,.018,2*endZ-.582,0xaaa9a1,.006);
      }
    }
    for(let z of [-1.257,1.075]){
      for(let j=0;j<7;j++)trimBox(0,bodyHeight+.097,z+(j-3)*.068,.874,.013,.024,0x909392);
    }
    trimBox(-.465,1.47,-endZ+.319,.641,.116,.319,0x3f454a,.047);
    trimBox(.507,1.453,-endZ+.387,.337,.067,.342,0x23252b,.028);
    for(let k of [-1,1])trimBox(k*.658,2.367,-endZ+.194,.582,.242,.062,0x41494b,.024);
    trimBox(0,2.294,-endZ+.217,.339,.108,.063,0x22252c,.026);
    trimBox(0,2.294,-endZ+.25,.291,.083,.012,0x808793);
  }
  b.panel(paint,detail?18:8,2,(u,v)=>[sideX(bodyHeight)*(u*2-1),bodyHeight+.028*Math.sin(PI*u),mix(-endZ,endZ,v)],[0,1,0]);
  for(let f of [-1,1]){
    const target=[0,0,f],front=f<0;
    const low=front?(vector?1.445:1.425):sill;
    const top=front&&vector?2.798:lintel;
    // The glass is a true aperture. The window surround shares its edge with
    // both side panels and the rolled upper roof. The windshield is curved.
    const wrap=(mat,lo,hi,y0,y1,k=0,c=0xffffff)=>{
      b.panel(mat,detail?46:20,detail?13:6,(u,v)=>{
        const y=mix(y0,y1,y1===bodyHeight?Math.sin(v*PI*.5):v),x=sideX(y)*mix(lo,hi,Math.sin((u-.5)*PI)*.5+.5);
        return [...end(f,x,y,k),.72+.28*v];
      },target,c);
    };
    wrap(paint,-1,1,y0,low);
    wrap(paint,-1,1,top,bodyHeight);
    b.panel(paint,10,1,(u,v)=>{
      const x=sideX(bodyHeight)*(2*u-1);
      return [x,bodyHeight, mix(capZ(f,x,bodyHeight),f*endZ,v)];
    },[0,1,0]);
    const edge=front?.928:.826;
    const finish=front&&vector?trim:paint;
    for(let s of [-1,1]){
      capPanel(f,finish,s*edge,s*1,low,top,0,finish===paint?0xffffff:black,7);
      capPanel(f,trim,s*(edge-.027),s*edge,low,top,.008,black,1);
    }
    const paneFace=(u,y,k)=>end(f,u*sideX(y),y,k);
    if(!vector)for(let s of [-1,1]){
      pane(b,trim,glass,paneFace,target,s<0?-edge:-.003,s>0?edge:.003,low,top,.09,.028,detail);
    }else pane(b,trim,glass,paneFace,target,-edge,edge,low,top,.074,.036,detail);
    if(!vector)capPanel(f,trim,-.019,.019,low,top,.018,black,1);
    capPanel(f,trim,-edge,edge,low-.027,low+.031,.015,black);
    capPanel(f,trim,-edge,edge,top-.036,top+.018,.015,black);
    function plate(id,x,y,w,h,k=.023){
      card(b,labels,id,x,y,w,h,(u,v)=>end(f,f*u,v,k),target,6)
    }
    if(front){
      for(const s of [-1,1]){
        const hinge=vector?s*.951:s*.858;
        const tip=vector?s*.291:hinge+s*.201;
        b.tube(trim,[end(f,hinge,low-.068,.035),end(f,tip,low+.332,.051)],.018,5,black);
        const a=vector?tip-.385:tip+s*.048,d=vector?tip+.37:tip-s*.307;
        b.tube(trim,[end(f,a,low+.296,.063),end(f,d,low+(vector?.317:.631),.063)],.017,5,seal);
      }
      plate('route',-.592,low+(vector?.505:.235),.708,.239,.032);
      if(green)plate('banner',0,top-.159,2.095,.252,.029);
      if(vector){
        capPanel(f,trim,-.967,.967,.989,1.457,.007,0x151a21,18);
        capPanel(f,trim,-.607,.607,.757,1.039,.014,seal,16);
        capPanel(f,trim,-.63,.63,1.003,1.055,.019,chrome,16);
        capPanel(f,trim,-.449,.449,.432,.617,.019,black,12);
        for(let i=0;i<2;i++)capPanel(f,trim,-.594,.594,.814+i*.069,.839+i*.069,.028,dark);
        for(let s of [-1,1]){
          const shape=(mat,factor,k,col)=>{
            const a=[[.627,.792],[.748,.747],[1.127,.918],[1.155,1.239],[.766,1.085]];
            b.face(mat,a.map(([x,y])=>end(f,s*mix(.892,x,factor),mix(1.002,y,factor),k)),target,col);
          };
          shape(trim,1,.038,black);shape(trim,.934,.049,chrome);shape(trim,.873,.063,0x40444b);
          const x=s*.819;
          projector(b,trim,light,(dx,dy,k)=>end(f,x+dx,.963+dy,.082+k),target,.106,level);
          if(detail){
            const x2=s*.992;
            projector(b,trim,trim,(dx,dy,k)=>end(f,x2+dx,1.013+dy,.084+k),target,.065,level,0xe3e6e9);
            b.tube(light,[end(f,s*.794,.842,.074),end(f,s*.871,.878,.074),end(f,s*1.017,.942,.084)],.009,6);
            b.tube(trim,[end(f,s*.618,.757,.036),end(f,s*.977,.822,.032),end(f,s*1.139,.895,.032)],.012,5,0x333438);
          }
          b.disc(s<0?left:right,end(f,s*1.006,1.132,.077),'z',.037,-1,detail?17:8);
          b.face(trim,[[.799,.639],[1.067,.724],[.995,.374],[.859,.369]].map(([x,y])=>end(f,s*x,y,.024)),target,seal);
          const fog=end(f,s*.931,.525,.047);
          projector(b,trim,trim,(dx,dy,k)=>[fog[0]+dx,fog[1]+dy,fog[2]-k],target,.068,level,0xb9c2c6);
          if(detail){
            b.curve(trim,16,u=>end(f,s*mix(.104,.986,u),.382+.023*u,.028),.008,5,0x434448);
            b.curve(trim,16,u=>end(f,s*mix(.037,.734,u),.741+.012*u,.017),.006,5,0x8e9296);
          }
        }
        for(let i=0;i<5;i++)capPanel(f,trim,-.438,.438,.451+.036*i,.46+.036*i,.024,0x44454a,10);
        plate('badge',0,.981,.157,.157,.049);
        plate('plate',0,.693,.542,.119,.039);
      }else{
        capPanel(f,trim,-.971,.971,.96,1.227,.017,0x989893);
        plate('air',0,1.096,2.255,.227,.029);
        for(let x of [-.526,.526])trimBox(x,1.091,-L-.017,.022,.241,.035,0x9d9890);
        plate('badge',0,1.101,.191,.179,.047);
        plate('logo',0,.827,.343,.066,.053);
        trimBox(0,.719,-L-.004,.699,.061,.022,0x292c2e);
        for(let j=0;j<7;j++)trimBox(.617+.063*j,1.327,-L+.019,.039,.127,.046,black);
        for(let x of [-.316,.316])trimBox(x,1.319,-L+.004,.102,.049,.043,dark);
        // Recessed main lamps live in a ribbed pressed-steel brow. The
        // indicator and running lamp each get a separate glass and gasket.
        for(let s of [-1,1]){
          const signal=s<0?left:right;
          trimBox(s*.843,.788,-L+.014,.548,.349,.091,0x6a6b6d,.038);
          const cx=s*.769;
          projector(b,trim,light,(x,y,k)=>[cx+x,.796+y,-L-.051-k],[0,0,-1],.142,level);
          if(detail){
            b.ring(trim,[cx,.796,-L-.057],'z',.126,.013,32,5,0xa6a7a5);
            // Fine fluting on the round lens.
            for(let j=-5;j<=5;j++){
              const x=cx+j*.017,h=Math.sqrt(.103**2-(j*.017)**2);
              b.tube(trim,[[x,.796-h,-L-.067],[x,.796+h,-L-.067]],.00124,4,0x94979c);
            }
          }
          for(let j of [0,1]){
            const yy=j?.864:.721;
            trimBox(s*1.013,yy,-L-.042,.165,.135,.035,0x1d1e20,.012);
            box(j?signal:trim,s*1.013,yy,-L-.062,.143,.111,.025,j?0xeb9f5e:0xb7c2cf,.01);
            if(detail)for(let k=-2;k<=2;k++)
              trimBox(s*1.013+k*.022,yy,-L-.076,.003,.088,.004,j?0xce6728:0xe4e0da);
          }
          trimBox(s*.437,.487,-L-.011,.174,.098,.113,black,.017);
          if(detail){
            trimBox(s*.442,.488,-L-.071,.104,.025,.012,0x5d5e60);
            b.cylinder(trim,[s*.617,.579,-L-.047],'z',.014,.033,10,0x585e60);
            b.cylinder(trim,[s*1.067,.578,-L-.047],'z',.014,.033,10,0x585e60);
            trimBox(s*1.153,.527,-L+.086,.151,.208,.256,0x36393c,.036);
            const hood=(u,y)=>end(-1,s*mix(.189,1.116,u),y,.029);
            for(const y of [.943,1.234,1.418])b.curve(trim,17,u=>hood(u,y),.0052,4,0x373a3a);
          }
        }
        if(detail){
          // A shallow radiator matrix behind three chrome-edged cells.
          for(let r=0;r<4;r++){
            const y=.991+r*.063;
            b.curve(trim,26,u=>end(-1,2.214*(u-.5),y,.039),.0064,5,0x858987);
          }
          for(const x of [-1.113,-.568,.568,1.113])
            b.tube(trim,[end(-1,x,.97,.042),end(-1,x,1.219,.042)],.014,6,0xb0b2b4);
          trimBox(0,1.399,-L+.002,1.274,.019,.027,0x5c5f60);
          trimBox(0,.712,-L-.021,.662,.017,.007,0x80817f);
          trimBox(0,.382,-L+.033,2.274,.035,.148,0x292d30,.009);
        }
        trimBox(0,.507,-L+.052,2.408,.263,.173,0x878783,.048);
        trimBox(0,.499,-L-.042,.567,.134,.025,0x252529,.009);
        card(b,labels,'plate',0,.499,.542,.118,(x,y)=>[-x,y,-L-.057],target);
        trimBox(0,2.746,-L+.073,1.89,.108,.056,chrome);
        for(let j=0;j<3;j++)trimBox(0,2.699+.036*j,-L+.042,1.547,.016,.047,0x4d5153);
      }
    }else{
      const y=vector?.828:1.145;
      trimBox(0,y,L-.038,1.621,.841,.033,vector?0xe2e1dc:0xf2f1e8);
      capPanel(f,trim,-.638,.638,y+.416,y+.434,.021,0x8e8d88);
      for(const s of [-1,1]){
        trimBox(s*.815,y,L-.011,.011,.833,.022,0x797977);
        const x=s*(vector?1.024:1.009),z=capZ(f,x,y);
        const bottom=vector?y+.092:y;
        trimBox(x,bottom,z+.019,.204,.676,.091,black,.042);
        for(let j=0;j<3;j++){
          const cy=bottom-.196+.196*j,col=j===1?0xa4131b:j===2?0xe48114:0xcdcfd1;
          const material=j===1?brake:j===2?(s>0?right:left):trim;
          const face=z+.079;
          b.disc(trim,[x,cy,face],'z',.092,1,detail?28:12,0x8b8b8e);
          b.disc(trim,[x,cy,face+.003],'z',.084,1,detail?28:12,0x212324);
          b.disc(material,[x,cy,face+.006],'z',.076,1,detail?28:12,j?0xeb9f95:0xaeafb5);
          if(detail){
            b.ring(trim,[x,cy,face+.009],'z',.062,.0036,20,4,col);
            b.ring(trim,[x,cy,face+.009],'z',.047,.0026,20,4,col);
            b.disc(trim,[x,cy,face+.011],'z',.033,1,18,col);
            for(let k=0;k<8;k++){
              const a=TAU*k/8,dx=.052*Math.sin(a),dy=.052*Math.cos(a);
              b.disc(material,[x+dx,cy+dy,face+.014],'z',.0059,1,6,j?0xffbe94:0xf2f1e9);
            }
            b.disc(material,[x,cy,face+.017],'z',.016,1,12,j?0xf7a28b:0xecefe9);
          }
        }
        if(detail){
          // The rain gutters continue down the rear corners.
          const rail=t=>{const h=mix(.644,low-.036,t);return end(f,s*.845,h,.019)};
          b.curve(trim,9,rail,.009,5,0x4b4e52);
          trimBox(s*.689,low-.12,L+.017,.149,.038,.033,0x777a7b,.012);
          trimBox(s*.689,low-.12,L+.039,.088,.021,.022,0xd3cfc6);
        }
        const marker=s*.985;
        trimBox(marker,lintel+.081,capZ(f,marker,lintel+.081)+.016,.158,.075,.05,0x262727,.019);
        box(brake,marker,lintel+.081,capZ(f,marker,lintel+.081)+.042,.131,.054,.024,0x9b2622,.012);
        trimBox(.507*s,.559,L-.027,.148,.087,.134,dark);
      }
      trimBox(0,.501,L-.046,2.374,.199,.178,vector?0x46474a:0x858782,.049);
      trimBox(0,.891,L+.004,.642,.19,.021,0x929498);
      plate('plate',0,.891,.546,.116,.044);
      plate('number',-.761,top-.265,.348,.362,.036);
      if(vector)plate('small',0,1.207,1.093,.138,.039);
      else{
        plate('logo',0,1.408,.329,.082,.032);
        plate('air',0,1.24,1.152,.113,.034);
        if(detail){
          // Hinges, louvres and a pair of licence-plate lamps.
          for(let s of [-1,1]){
            trimBox(s*.492,1.481,L+.008,.186,.033,.031,0x747775,.01);
            trimBox(s*.194,1.021,L+.021,.094,.032,.073,0x2d3034,.014);
            trimBox(s*.194,1.009,L+.039,.061,.009,.041,0xe5e1d6);
            trimBox(s*.904,.523,L+.042,.169,.058,.024,0x43191b,.01);
            box(brake,s*.904,.523,L+.054,.131,.034,.021,0xca3026);
            for(let j=0;j<3;j++)
              b.disc(trim,[s*.767,.81+j*.28,L+.017],'z',.007,1,8,0x666667);
          }
          for(let j=0;j<4;j++)trimBox(0,1.188+j*.033,L+.026,1.148,.009,.022,0x8d8a85);
        }

      }
      b.cylinder(trim,[-.697,.33,L-.089],'z',.057,.221,12,0x3c3934);
    }
  }
  // Passenger doors articulate into real stairwells. Two relative morph
  // channels implement a hinge with sin(theta) and 1-cos(theta), avoiding
  // linear crossfades through the rubber seals or one draw per moving leaf.
  const ranges=[],glassRanges=[];
  for(const [d,span] of doors){
    const floor=vector?.343:.421,top=lintel+.003;
    for(let step=0;step<3;step++){
      const left=W-.125-step*.21,level=floor+.17*step;
      trimBox(left,level,d,.256,.139,span,0x4c4947);
      trimBox(left+.102,level+.07,d,.054,.03,span,0xe7be55);
    }
    for(let k of [-1,1]){
      const z=d+k*span*.5;
      trimBox(W-.283,1.471,z,.532,2.178,.047,0x37373b);
      trimBox(W-.229,1.479,d+k*.311,.04,1.68,.04,0xcdaa4d);
      const hinge=W+.007,centre=d+k*(span*.25);
      // Build the leaves around actual window openings. Rubber seals and
      // glass share exactly the same hinge in their separate material batches.
      const start=b.get(trim).p.length,clear=b.get(glass).p.length;
      const col=vector?black:0xe1e0d9;
      const leaves=vector?[[.901,top-.119]]:[[.727,1.311],[1.414,top-.105]];
      const w=span*.25;
      let height=floor;
      for(const [lo,hi] of leaves){
        trimBox(hinge,(lo+height)*.5,centre,.052,lo-height,2*w,col);
        for(let l of [-1,1])trimBox(hinge,(lo+hi)*.5,centre+l*(w-.027),.052,hi-lo,.055,col);
        const point=(v,y,off)=>[hinge+.024+off,y,v];
        pane(b,trim,glass,point,[1,0,0],centre-w+.041,centre+w-.041,lo,hi,.047,.021,detail);
        if(detail&&hi>1.635){
          trimBox(hinge-.006,1.738,centre,.035,.075,.147,0xffdb63,.006);
          trimBox(hinge+.008,1.742,centre,.016,.018,.112,0xa21f1d);
        }
        height=hi;
      }
      trimBox(hinge,.5*(top+height),centre,.055,top-height,2*w,col);
      trimBox(hinge+.024,(top+floor)*.5,z-.014*k,.019,top-floor,.032,black);
      trimBox(hinge+.022,(top+floor)*.5,d+.012*k,.019,top-floor,.029,black);
      trimBox(hinge+.027,floor+.038,centre,.037,.077,2*w-.052,0x535961);
      if(detail){
        for(let y of [floor+.217,1.416,2.411]){
          b.cylinder(trim,[hinge+.028,y,z-.012*k],'y',.021,.096,9,0x696b6d);
          b.cylinder(trim,[hinge+.028,y,z-.012*k],'y',.026,.028,9,chrome);
        }
        for(const y of [floor+.098,top-.054]){
          for(let offset of [-.132,.132])
            b.disc(trim,[hinge+.031,y,centre+offset],'x',.006,1,7,0x6b6b6a);
        }
      }
      ranges.push([start,b.get(trim).p.length,hinge,z,k]);
      glassRanges.push([clear,b.get(glass).p.length,hinge,z,k]);
    }
  }
  const staticMeshes=b.finish(g,'Road vehicle');
  for(const mesh of staticMeshes){
    mesh.castShadow=mesh.material===paint||mesh.material===trim;
    if(mesh.material===paint)finishPaint(mesh.geometry,true);
    if(mesh.material===trim)finishTrim(mesh.geometry);
  }
  const fold=(material,name,parts)=>{
    const boarding=staticMeshes.find(m=>m.material===material);
    boarding.name=name;
    const geom=boarding.geometry,rest=geom.attributes.position.array;
    const a=new Float32Array(rest.length),c=new Float32Array(rest.length);
    for(const [lo,hi,x,z,k] of parts)for(let i=lo;i<hi;i+=3){
      const dx=rest[i]-x,dz=rest[i+2]-z;
      a[i]=-dx;a[i+2]=-dz;c[i]=k*dz;c[i+2]=-k*dx;
    }
    geom.morphTargetsRelative=true;
    geom.morphAttributes.position=[new T.BufferAttribute(a,3),new T.BufferAttribute(c,3)];
    boarding.updateMorphTargets();
  };
  fold(trim,'Folding doors',ranges);
  fold(glass,'Door windows',glassRanges);
  const roles=[paint,trim,glass,light,brake,left,right,labels];
  g.children.sort((a,b)=>roles.indexOf(a.material)-roles.indexOf(b.material));
  const wheels=new T.InstancedMesh(wheelGeometry(wheelRadius,vector?'pazVector':'paz',trim,level),trim,4);
  wheels.name='Moving wheels';wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wheels.boundingSphere=new T.Sphere(new T.Vector3(0,wheelRadius,0),Math.hypot(W,base*.7)+wheelRadius);g.add(wheels);
  contactShadow(g,length,2*W);
  return {g,paint,light,brake,left,right,W,axles,wheelRadius,length};
}

export function minibus(kind,color,contactShadow){
  const number=kind==='pazVector'?524:(color>>16&255)-(color&255)>5?65:30;
  if(!memo.has(number)){
    const mobile=!!globalThis.document?.documentElement?.hasAttribute?.('data-mobile');
    const near=makeTemplate(number,contactShadow,mobile?0:2);
    const templates=mobile?[near]:[near,makeTemplate(number,contactShadow,0)];
    near.buffers=templates.map(t=>t.g.children.map(o=>o.geometry));
    memo.set(number,near);
  }
  const {g,paint,light,brake,left,right,W,axles,wheelRadius,length}=memo.get(number);
  const bus=g.clone();
  const m=new Map([paint,light,brake,left,right].map(v=>[v,v.clone()]));
  for(let mesh of bus.children)if(m.has(mesh.material))mesh.material=m.get(mesh.material);
  m.get(paint).color.set(color);
  const wheels=bus.getObjectByName('Moving wheels'),door=bus.getObjectByName('Folding doors');
  const panes=bus.getObjectByName('Door windows');
  const matrix=new T.Matrix4(),spin=new T.Matrix4();
  bus.userData={kind,length,width:W*2,number,
    setTravel(distance){
      spin.makeRotationX(-distance/wheelRadius);
      for(let i=0;i<4;i++){
        const side=i%2?1:-1;
        matrix.makeRotationY(side>0?0:PI).premultiply(spin);
        matrix.setPosition(side*(W-.162),wheelRadius,axles[i>>1]);wheels.setMatrixAt(i,matrix);
      }
      wheels.instanceMatrix.needsUpdate=true;
    },
    setLights(stopping=false,on=true,turn=0,running=false){
      m.get(brake).emissiveIntensity=stopping?2.42:on?.38:running?.22:.094;
      m.get(light).emissiveIntensity=on?1.372:running?.92:.063;
      m.get(left).emissiveIntensity=turn<0?2.61:.043;
      m.get(right).emissiveIntensity=turn>0?2.61:.043;
    },
    setDoor(fraction=0){
      const theta=1.383*clamp(fraction);
      panes.morphTargetInfluences[0]=door.morphTargetInfluences[0]=1-Math.cos(theta);
      panes.morphTargetInfluences[1]=door.morphTargetInfluences[1]=Math.sin(theta);
    }
  };
  lodControl(bus,memo.get(number).buffers,[75]);
  bus.userData.setTravel(0);bus.userData.setLights();bus.userData.setDoor(0);
  return bus;
}
