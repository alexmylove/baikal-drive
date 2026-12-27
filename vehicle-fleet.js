// Metric shells shared between passing traffic and parked vehicles. The long
// section, silhouette, panels and cut-outs use the same equations at every LOD.
import * as T from 'three';
import {Batch,PI,TAU,clamp,smooth,mix,mat,unlit,canvasMap,group} from './vehicle-mesh.js';
import {localProfile,localFlank,localExtras,localMarkings,localEnd} from './fleet-local.js';
import {enamel,finishPaint,hardware,finishTrim,glazing,projector,occupant,wheelGeometry} from './vehicle-coachwork.js';

// Overall length, half-width, roof line, waist, rolling radius, wheelbase,
// ground clearance. The axle pair stays centred on the traffic controller.
export const TYPES={
  sedan:[4.52,.88,1.45,.924,.309,2.638,.158],
  suv:[4.76,.924,1.713,1.042,.349,2.75,.207],
  van:[5.37,.997,2.291,1.102,.362,3.456,.227],
  bus:[9.84,1.214,3.054,1.325,.461,5.344,.263]
};
const black=0x17181c,chrome=0xcdd1d6,seal=0x25272a,silver=0x9ca1aa,deep=0x101115;
const sides=[-1,1],up=[0,1,0];
const atlas=new Map();
function plates(kind,variant){
  const key=kind+variant;
  if(atlas.has(key))return atlas.get(key);
  const number=({sedan:['М362РУ','А647НК'],suv:['С419МА','Т239ХЕ'],van:['А928ВК','Е248УК'],bus:['Р051НЕ']})[kind][variant];
  const map=canvasMap(1024,512,(g,w,h)=>{
    g.fillStyle='#141417';g.fillRect(0,0,w,h);
    g.fillStyle='#e3e3df';g.fillRect(9,8,w-18,203);
    g.fillStyle='#141417';g.fillRect(752,0,7,213);
    g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<6;i++){
      const big=i!==0&&i<4;
      g.font='bold '+(big?187:144)+'px Arial';
      g.fillText(number[i],78+121*i,big?120:132,106);
    }
    for(const x of [25,999]){g.fillStyle='#313134';g.beginPath();g.arc(x,106,7.5,0,TAU);g.fill()}
    g.fillStyle='#17181c';g.font='bold 151px Arial';g.fillText('138',883,88,198);
    g.font='bold 37px Arial';g.fillText('RUS',837,180,111);
    for(let i=0;i<3;i++){g.fillStyle=['#ffffff','#2456b8','#d52c3b'][i];g.fillRect(897,158+i*14,94,15)}
    if(kind==='bus'){
      g.fillStyle='#ffcb6b';g.font='bold 151px Arial';g.fillText('ИРКУТСК  •  БАЙКАЛ',512,383,947);
      g.fillStyle='#16171b';
      for(let x=0;x<w;x+=11)g.fillRect(x,251,2,h);
      for(let y=252;y<h;y+=11)g.fillRect(0,y,w,2);
    }
  });
  const result=unlit(0xe0e0df,{map});
  atlas.set(key,result);
  return result;
}

export const inset=kind=>kind==='bus'?.165:kind==='suv'?.135:.123;
export function vehiclePattern(kind,level=2,variant=0,stationary=false,options=null){
  const spec=options&&localProfile(options),sharp=spec?.squared;
  const [length,w,h,sill,r,base,y0]=spec?.dims??TYPES[kind];
  const coach=kind==='bus',van=kind==='van',suv=kind==='suv',sedan=kind==='sedan';
  const car=sedan||suv,detail=level>0,full=level===2;
  const N=(high,mid,low)=>full?high:detail?mid:low;
  const b=new Batch(),g=group(null,'Traffic · '+(spec?.model||kind));
  const paint=enamel(),trim=hardware(),glass=glazing(coach?.604:van?.55:.579);
  const head=mat(0xe9e9e9,.196,.24,{emissive:variant?0xffdfa0:0xfff0d7,emissiveIntensity:.3});
  const red=mat(0xbf1020,.178,.243,{emissive:0xf8070a,emissiveIntensity:.23});
  const left=mat(0xce6a14,.182,.13,{emissive:0xff6205,emissiveIntensity:.09}),right=left.clone();
  const plate=stationary?null:spec?localMarkings(spec):plates(kind,variant);
  const L=length*.5;
  const frontZ=spec?.front??(-L+(coach?.28:van?.361:.437)),rearZ=spec?.rear??(L-(coach?.231:van?.281:.363));
  const belt=spec?spec.waist:z=>sill+(coach?0:.047*z/L)-(coach?0:van?.149:sedan?.151:.119)*smooth(.46,.867,-z/L)
    +(sedan&&variant?.054*smooth(.34,.746,z/L):0);
  const radius=r+(suv?.064:coach?.081:.046);
  const arch=(zc,t,k=0)=>[zc-(radius+k)*Math.cos(PI*t),r+(radius+k)*Math.sin(PI*t)];
  const sideX=(z,y)=>{
    const d=belt(z)-y;
    const mould=sharp?.011:coach?.018:car?.035:.024;
    const tuck=sharp?.02:coach?.016:car?.047:.031;
    const crown=sharp?.003:car?.012*(1-(z/L)**2):.002;
    const swell=sharp?.003:car?.013*smooth(radius+.167,radius+.017,Math.hypot(Math.abs(z)-base/2,y-r)):0;
    const taper=car?(spec?.taper??.041)*smooth(base/2-.117,L,Math.abs(z)):0;
    return w+crown+swell-taper-tuck*smooth(.273,0,y-y0)-mould*smooth(.114,0,d)
      -(car?.007*smooth(.314,.095,d)*smooth(.036,.103,d):0)
      -(car?.0023*smooth(.044,0,Math.abs(d-.142)):0);
  };
  const nArch=N(24,16,10),stations=[];
  const station=(z,lo=y0)=>stations.push([z,lo]);
  const segment=(lo,hi,num)=>{
    for(let j=0;j<num;j++)station(mix(lo,hi,j/num));
  };
  segment(frontZ,-base/2-radius,N(4,3,2));
  for(let zc of [-base/2,base/2]){
    station(zc-radius);
    for(let i=0;i<=nArch;i++)station(...arch(zc,i/nArch));
    const end=zc<0?base/2-radius:rearZ;
    segment(zc+radius,end,zc<0?N(14,8,4):N(4,3,2));
  }
  station(rearZ);
  const cuts=full?[0,.043,.124,.234,.363,.512,.627,.703,.773,.806,.83,.851,.904,.961,1]:
    detail?[0,.093,.239,.526,.742,.822,.895,.951,1]:[0,.201,.588,.844,1];
  for(let s of sides){
    const face=[s,0,0];
    const flank=(t,y,k=0)=>[s*(sideX(t,y)+k),y,t];
    b.panel(paint,stations.length-1,cuts.length-1,(u,v)=>{
      const [z,lo]=stations[Math.round(u*(stations.length-1))];
      const t=cuts[Math.round((cuts.length-1)*v)],top=belt(z);
      const measured=mix(lo,top,t),out=top-(1-t)*.607;
      const y=mix(measured,out,smooth(.51,.845,t)*smooth(.251,.544,top-lo));
      return [...flank(z,y),.451+.549*smooth(0,.29,y-y0)];
    },face);
    // Real wheel wells with a rolled outer lip, a dark lining and an
    // inner wall. No full-width block is allowed to intersect the tyre.
    for(const zc of [-base/2,base/2]){
      const ring=(u,k)=>{
        if(u<=0)return [zc-radius-k,mix(r,y0,-u)];
        if(u>=1)return [zc+radius+k,mix(r,y0,u-1)];
        return arch(zc,u,k);
      };
      const count=nArch+2;
      const at=u=>(Math.round(u*count)-1)/nArch;
      const sample=u=>u<0?-1:u>1?2:u;
      b.panel(trim,nArch,1,(u,v)=>{
        const [z,y]=arch(zc,u);
        return [s*(w-.296),mix(y0,y,v),z];
      },face,deep);
      b.panel(trim,count,1,(u,v)=>{
        const [z,y]=ring(sample(at(u)),0);
        return [s*mix(w-.304,sideX(z,y)+.003,v),y,z];
      },[0,-1,0],deep);
      const cladding=suv||van;
      b.panel(cladding?trim:paint,count,detail?3:1,(u,v)=>{
        const [z,y]=ring(sample(at(u)),v*(cladding?.052:.026));
        return [...flank(z,y,.003+.009*Math.sin(v*PI)),.44+.56*smooth(.03,.72,v)];
      },face,cladding?seal:0xffffff);
      if(full)b.curve(trim,nArch,t=>flank(...arch(zc,t,cladding?.051:.021),.004),.0025,4,cladding?black:0x848382);
      if(detail&&(!sedan||variant)){
        const zz=zc+radius;
        b.box(trim,[s*(w-.135),y0+.032,zz+.018],[.224,.156,.033],0,[.074,0,0],black);
      }
    }
    const rocker=(u,v,k=0)=>{
      const z=base*.5-radius-.018;
      return flank(mix(-z,z,u),y0+v*(car?(suv?.117:.057):.116),k);
    };
    b.panel(trim,4,2,(u,v)=>rocker(u,v,.009),face,car&&!suv?black:seal);
    if(detail)b.panel(sedan?paint:trim,6,2,(u,v)=>rocker(u,.426+v*.49,.016),face,sedan?0xffffff:suv?silver:black);
    b.box(trim,[s*(w-.144),y0+.092,0],[.191,.185,base-2*radius-.023],0,null,black);
  }
  b.box(trim,[0,y0+.11,0],[w*1.436,.214,length-.422],0,null,deep);
  // A-pillar base and top, rear screen base and top. All upper surfaces
  // meet exactly at these boundaries, including the curved glass corners.
  const a=spec?spec.a:coach?frontZ+.024:van?-L+.841:sedan?-1.104:-1.235;
  const z=spec?spec.z:coach?rearZ-.016:van?rearZ-.03:sedan?(variant?1.856:1.689):rearZ-.023;
  const p=spec?spec.p:coach?a+.203:van?a+.622:sedan?(variant?-.339:-.239):-.469;
  const q=spec?spec.q:coach?z-.129:van?z-.078:sedan?(variant?1.233:.933):z-(variant?.374:.261);
  const roofW=w*(spec?spec.rw:coach?.931:van?.876:sedan?.747:.787);
  const edge=coach?.092:van?.078:.057;
  const crown=sharp?.019:coach?.046:van?.05:.034;
  const bow=spec?.boxy?.023:spec?.classic?.064:coach?.11:van?.082:sedan?.139:.117;
  const cabin=(u,v)=>{
    const lo=mix(a,z,u),hi=mix(p,q,u);
    const railArch=spec&&!sharp?(spec.model==='cruiser'?.039:.09)*(Math.sin(u*PI)-.62)*v:0;
    const y=mix(belt(lo),h-edge,v)+railArch+(sharp?.008:car?.026:.033)*Math.sin(v*PI)*Math.sin(u*PI);
    const x=mix(sideX(lo,belt(lo)),roofW,v)+(sharp?.013:car?.037:.034)*Math.sin(v*PI);
    return [x,y,mix(lo,hi,v)];
  };
  const cabEnd=(f,u,v,k=0)=>{
    const [x,y,zz]=cabin(f<0?0:1,v);
    return [u*x,y+(1-u*u)*mix(crown,edge,v),zz+f*(bow*(1-u*u)*(1-.496*v)+k)];
  };
  const roof=(u,v,k=0)=>{
    const s=u*2-1;
    const A=cabEnd(-1,s,1),B=cabEnd(1,s,1);
    const round=spec&&!sharp?(spec.model==='cruiser'?.039:.09)*Math.sin(PI*v):0;
    return [A[0],A[1]+round+(coach?.029:.036)*Math.sin(PI*v)*(1-s*s)+k,mix(A[2],B[2],v)];
  };
  b.panel(paint,N(18,12,8),N(12,6,4),roof,up);
  // The roof is lined on its underside. Dark door cards and dashboard
  // stop background highlights shining straight through the lower shell.
  if(detail)b.panel(trim,8,3,(u,v)=>roof(u,v,-.033),[0,-1,0],0x38393a);
  if(suv&&!spec?.boxy&&spec?.model!=='c5'){
    for(let s of sides){
      const U=.5+s*.424;
      b.curve(trim,N(17,9,4),t=>roof(U,.076+.848*t,.024+(t*(1-t))*.093),.021,detail?8:4,silver);
      for(let v of [.076,.924])b.box(trim,roof(U,v,.012),[.067,.073,.169],detail?.025:0,null,seal,1);
    }
  }
  if(van&&detail){
    for(let n=-3;n<=3;n++){
      const U=.5+n*.104;
      b.panel(paint,4,6,(u,v)=>roof(U+(u-.5)*.045,.186+.717*v,.001+.012*Math.sin(PI*u)*Math.sin(PI*v)),up);
    }
  }
  if(coach){
    b.box(paint,[0,h+.062,1.051],[1.618,.132,2.768],detail?.062:0);
    for(let s of sides){
      b.box(trim,[s*.796,h+.088,1.097],[.037,.067,2.255],0,null,seal);
      if(full)for(let k=0;k<2;k++){
        const c=[s*.346,h+.133,k*1.02+.619];
        b.disc(trim,c,'y',.3,1,20,black);
        for(let t=0;t<3;t++)b.ring(trim,c,'y',.082*(t+1),.012,18,4,seal);
      }
    }
    for(let d of [-3.033,3.731])b.box(trim,[0,h+.031,d],[.796,.062,.627],detail?.026:0,null,silver,1);
  }

  if(spec)localExtras({spec,b,cabEnd,roof,h,w,trim,paint,plate,detail});
  const B=spec?spec.B:coach?-.011:van?-.466:sedan?.151:.087;
  const C=spec?spec.C:sedan?(variant?1.143:1.101):suv?1.235:1.271;
  const division=(lo,hi=lo)=>[(lo-a)/(z-a),(hi-p)/(q-p)];
  const areas=coach?[[0,0],...[-3.29,-1.917,-.564,.798,2.127,3.456].map(d=>division(d)),[1,1]]:
    van?[[0,0],division(B),division(1.072),[1,1]]:
    [[0,0],division(B,B+.024),division(C,spec?.classic?.718:spec?.boxy?1.165:sedan?(variant?.984:.836):1.144),[1,1]];
  // A rounded pane is modelled inside a rectangular patch, so all four
  // weather strips follow the sheet metal and close at the same corners.
  const window=(side,face,u0,u1,v0,v1,dx,dy,pillar,shade,vertical=1)=>{
    const ny=N(10,6,3),nx=N(7,4,2);
    const Vt=v=>(detail?.5-.5*Math.cos(v*PI):v);
    const atV=v=>mix(v0,v1,Vt(v));
    const fit=(u,v,k=0,rim=0)=>{
      const t=Vt(v),d=Math.min(t,1-t);
      const arc=detail?1-Math.sqrt(Math.max(0,1-(1-clamp(d/(.12*vertical)))**2)):0;
      const i=mix(u0,u1,u)+(dx+arc*dx*2-rim*dx*.51)*(1-2*u);
      return side(i,atV(v)+(dy-rim*dy*.61)*(1-2*t),k);
    };
    b.panel(glass,nx,ny,(u,v)=>[...fit(u,v,.0005),shade],face);
    for(let i=0;i<2;i++){
      const colour=pillar[i]===paint?0xffffff:black;
      b.panel(pillar[i],1,ny,(u,v)=>{
        const inner=fit(i,v,.005,.88),outer=side(i?u1:u0,atV(v),0);
        return outer.map((n,j)=>mix(n,inner[j],u));
      },face,colour);
      b.panel(trim,1,ny,(u,v)=>fit(i,v,.002+.003*u,u),face,black);
      b.panel(trim,nx,1,(u,v)=>fit(u,i,.002+.003*v,v),face,black);
      b.panel(trim,nx,1,(u,v)=>{
        const inner=fit(u,i,.005,1),outer=side(mix(u0,u1,u),i?v1:v0,.002);
        return outer.map((n,j)=>mix(n,inner[j],v));
      },face,black);
    }
  };
  const topGlass=coach?.856:van?.724:.908;
  for(let f of sides){
    const end=[0,0,f],front=f<0;
    const screen=(u,v,k=0)=>cabEnd(f,u*2-1,v,k);
    const vmax=coach?front?.865:.793:van?front?.794:.717:.933;
    window(screen,end,0,1,0,vmax,coach?.028:van?.041:front?.064:.081,coach?.029:.045,
      coach?[trim,trim]:[paint,paint],front?.972:.637,front?.723:1);
    b.panel(paint,N(18,10,6),3,(u,v)=>screen(u,mix(vmax,1,v)),end);
    if(front){
      if(coach){
        b.panel(trim,10,3,(u,v)=>screen(.019+u*.962,.694+.174*v,.009),end,black);
        if(plate)b.panel(plate,8,2,(u,v)=>[...screen(.846-u*.692,.713+.125*v,.014),1,u,v*.5],end);
      }
      if(detail)for(let k of [-1,1]){
        const mid=.5+(coach?.226:.202)*k;
        const path=(u,h=0)=>screen(mid+(u-.5)*.371,h+.088+.029*u,.013);
        b.curve(trim,6,path,coach?.013:.007,5,black);
        b.tube(trim,[screen(mid-.138,.033,.019),path(.391,.004),path(.565,.008)],coach?.014:.009,5,seal);
        if(full)b.tube(trim,[path(.551,.009),path(.679)],.005,4,silver);
      }
    }else{
      if(van){
        b.panel(trim,2,7,(u,v)=>screen(.476+.048*u,v,.013),end,black);
        b.panel(paint,2,7,(u,v)=>screen(.482+.036*u,v,.015),end);
        b.panel(trim,1,7,(u,v)=>screen(.498+.004*u,v,.016),end,black);
      }else if(!sedan&&detail){
        b.curve(trim,7,u=>screen(.431+.351*u,.079+.026*u,.021),.011,5,black);
        b.tube(trim,[screen(.5,.016,.018),screen(.581,.088,.025)],.016,6,seal);
      }
      if(full&&sedan)for(let j=0;j<10;j++){
        b.curve(trim,9,u=>screen(.126+.748*u,.178+.064*j,.0019),.00086,3,0x776a5d);
      }
      if(!sedan){
        const y=coach?.923:van?.864:.962;
        b.panel(trim,6,1,(u,v)=>screen(.405+.19*u,y+.032*v,.019),end,black);
        b.panel(red,6,1,(u,v)=>screen(.414+.172*u,y+.004+.024*v,.022),end);
      }else b.panel(red,6,1,(u,v)=>screen(.411+.178*u,.062+.037*v,.009),end);
    }
    const s=f,face=[s,0,0],indicator=s<0?left:right;
    const side=(u,v,k=0)=>{
      let [x,y,t]=cabin(u,v);
      return [s*(x+k),y,t];
    };
    const flank=(t,y,k=0)=>[s*(sideX(t,y)+k),y,t];
    const trimLine=(m,t0,t1,fn,dy,tint,k=.007)=>{
      b.panel(m,N(14,7,3),1,(u,v)=>{
        const t=mix(t0,t1,u);
        return flank(t,fn(t)+v*dy,k);
      },face,tint);
    };
    const joint=(d0,d1,lo,hi)=>{
      const num=N(18,9,5);
      b.panel(trim,1,num,(u,v)=>{
        const t=mix(d0,d1,v)+(u-.5)*(coach?.012:.0069);
        return flank(t,mix(lo,hi??belt(t),v),.0042);
      },face,black);
    };
    for(let i=0;i<areas.length-1;i++){
      const lo=areas[i],hi=areas[i+1],last=i===areas.length-2;
      const panel=(u,v,k=0)=>side(mix(mix(...lo,v),mix(...hi,v),u),v,k);
      if(van&&i>0&&(!variant||stationary)){
        b.panel(paint,6,9,panel,face);
        if(detail){
          // Recessed, rolled edge of the stamped cargo panel.
          b.panel(paint,8,6,(u,v)=>[...panel(.039+.912*u,.078+.615*v,.003+.009*Math.sin(u*PI)*Math.sin(v*PI)),.907+.084*v],face);
          for(let t of [0,1]){
            b.curve(trim,8,u=>panel(.036+.917*u,.075+.618*t,.005),.003,4,0x858685);
            b.curve(trim,6,v=>panel(.036+.917*t,.075+.618*v,.005),.003,4,0x909395);
          }
        }
        continue;
      }
      const border=van?.048:coach?.031:i===0?.049:last&&sedan?.118:.064;
      const supports=van?[paint,paint]:[!i&&!coach?paint:trim,last&&!coach?paint:trim];
      if(last&&sedan&&(!variant||spec?.classic)){
        b.panel(paint,5,8,panel,face);
      }else{
        const top=last&&car?topGlass-.048:topGlass;
        window(panel,face,0,1,0,top,border,coach?.027:van?.033:.057,supports,
          i===0?.988:i===1&&!coach?.786:.588);
        b.panel(paint,N(6,4,2),3,(u,v)=>panel(u,mix(top,1,v)),face);
        if(coach&&i>0)b.panel(trim,3,1,(u,v)=>panel(u,.733+.017*v,.009),face,black);
        if(full&&i===1&&sedan&&!spec?.classic){
          b.panel(trim,1,7,(u,v)=>panel(.801+.023*u,v*top,.011),face,seal);
        }
      }
      if(i&&car&&i<3){
        b.panel(trim,1,6,(u,v)=>panel(.005*u,v,.004),face,black);
      }
    }
    b.panel(trim,N(21,12,6),1,(u,v)=>side(u,.016*v,.012),face,seal);
    if(car)b.panel(trim,N(18,8,4),1,(u,v)=>side(u,.015+.023*v,.015),face,variant?silver:chrome);
    if(detail)b.curve(trim,13,v=>roof(.5+s*.451,v,.0012),.0025,4,seal);
    if(coach){
      // Luggage doors, engine grilles and paired glazed entrance doors.
      const stripe=(y,d,c)=>trimLine(trim,frontZ+.036,rearZ-.034,()=>y,d,c,.008);
      stripe(1.11,.087,0x32527c);stripe(1.058,.031,0x617da3);
      for(const [lo,hi] of [[frontZ,-base*.5-radius-.018],[-base*.5+radius+.018,base*.5-radius-.018],[base*.5+radius+.018,rearZ]])
        trimLine(trim,lo,hi,()=>.319,.051,seal,.009);
      for(let j=0;j<=4;j++){
        const d=-2.027+j*1.014;
        joint(d,d,.429,1.025);
        if(j<4&&detail)b.box(trim,[s*(w+.006),.983,d+.508],[.041,.039,.194],.011,null,seal,1);
      }
      trimLine(trim,-2.021,2.021,()=>.416,.013,seal);
      trimLine(trim,-2.021,2.021,()=>1.022,.013,seal);
      if(s<0)for(let j=0;j<7;j++)trimLine(trim,3.376,rearZ-.129,()=>.517+j*.061,.034,black);
      if(s>0)for(let mid of [a+.677,z-.683]){
        b.box(trim,[w-.032,.813,mid],[.079,.967,1.081],0,null,black);
        for(let d of [-1,1]){
          b.box(trim,[w+.012,.949,mid+d*.267],[.017,.631,.436],detail?.008:0,null,0x384551,1);
          const cut=(u,v,k=0)=>{
            const lo=mid+d*.267+.441*(u-.5);
            return side((lo-mix(a,p,v))/(mix(z,q,v)-mix(a,p,v)),v,k);
          };
          for(let u of [0,1])b.panel(trim,1,5,(t,v)=>cut(u+.091*(t-.5),v*.765,.024),face,black);
          if(full)b.box(trim,[w+.022,.437,mid+d*.267],[.023,.022,.394],0,null,chrome);
        }
      }
    }else{
      const sillY=y0+(suv||van?.118:.067);
      const lead=-base*.5+radius+.029;
      if(van){
        joint(lead,lead,sillY,r+.023);
        b.panel(trim,1,11,(u,v)=>{
          const [t,y]=arch(-base/2,mix(.989,.542,v),.028+(u-.5)*.009);
          return flank(t,y,.017);
        },face,seal);
        const [u,v]=arch(-base/2,.542,.028);
        joint(u,a+.064,v);
      }else joint(lead,a+.064,sillY);
      joint(B-.029,B,sillY);
      if(van){
        joint(C-.164,C-.164,sillY);
        joint(rearZ-.126,rearZ-.126,y0+.032);
        trimLine(trim,B+.056,rearZ-.191,t=>belt(t)-.185,.044,black);
        if(detail)trimLine(trim,B+.056,rearZ-.191,t=>belt(t)-.169,.007,silver,.009);
        for(let [lo,hi] of [[frontZ,-base*.5-radius-.035],[lead,base*.5-radius-.035],[base*.5+radius+.032,rearZ]]){
          trimLine(trim,lo,hi,()=>.433,.118,seal,.012);
        }
        for(let u of [B,C-.164])b.panel(trim,1,6,(i,j)=>side((u+(i-.5)*.01-mix(a,p,j))/(mix(z,q,j)-mix(a,p,j)),j,.014),face,seal);
      }else{
        const corner=base/2-radius-.027;
        joint(corner,corner,sillY,r+.018);
        b.panel(trim,1,12,(u,v)=>{
          const [t,y]=arch(base/2,mix(.011,.331,v),.028+(u-.5)*.007);
          return flank(t,y,.01);
        },face,seal);
        const [endZ,endY]=arch(base/2,.331,.028);
        joint(endZ,C,endY);
        if(detail){
          // Fuel door sits on the rear quarter rather than on the door seam.
          if(s===(variant?-1:1)){
            const t=base/2+.24,y=belt(t)-.145;
            b.curve(trim,18,u=>flank(t+.072*Math.cos(TAU*u),y+.066*Math.sin(TAU*u),.005),.003,4,seal);
          }
          trimLine(trim,lead,corner,()=>sillY,.005,seal);
        }
      }
      for(let d of [B-.179,van?B+.161:C-.176]){
        const yy=belt(d)-.118;
        const x=sideX(d,yy);
        if(detail){
          b.panel(trim,14,1,(u,v)=>{
            const k=TAU*u,t=d+.086*v*Math.cos(k),y=yy+.026*v*Math.sin(k);
            return [...flank(t,y,.004),.632+.171*Math.sin(k)];
          },face,van?black:0x5c5b5c);
        }
        b.box(van?trim:paint,[s*(x+.021),yy,d],[.039,.028,.171],detail?.013:0,null,van?black:0xffffff,1);
        if(full&&!van)b.box(trim,[s*(x+.041),yy+.003,d-.008],[.006,.008,.123],.003,null,chrome,1);
      }
    }
    if(spec)localFlank({spec,b,trim,paint,red,left,right,plate,s,flank,belt,face,side,trimLine,w,h,detail,cabin,a,z,p,q,base,roof,arch,full});
    if(spec?.model==='kopek')continue;
    // A real stalk and an inclined glass insert inside each mirror shell.
    const d=a+(coach?.05:van?.479:.346),yy=belt(d)+(coach?.651:van?.206:.104);
    const size=coach?[.241,.437,.193]:van?[.193,.284,.182]:[.202,.124,.152];
    const centre=[s*(w+(coach?.202:van?.117:.078)),yy,d];
    const tilt=-s*(coach?.416:.312);
    if(coach)b.tube(trim,[[s*(w-.036),yy+.506,d+.053],[s*(w+.161),yy+.524,d],[centre[0],yy+.198,d]],.031,6,black);
    else b.tube(trim,[flank(d-.038,belt(d)-.016),[s*w,yy-.042,d+.029],centre],.027,6,seal);
    b.box(trim,centre,size,detail?.047:.023,[0,tilt,0],black,full?2:1);
    if(car)b.box(paint,[centre[0],yy+.018,d-.014],[size[0]+.001,size[1]*.773,size[2]*.921],detail?.043:.014,[0,tilt,0],0xffffff,full?2:1);
    if(detail){
      const offset=size[2]*.501;
      b.box(trim,[centre[0]+Math.sin(tilt)*offset,yy,d+Math.cos(tilt)*offset],[size[0]-.042,size[1]-.023,.008],
        .004,[0,tilt,0],0x8c989e,1);
      const t=car?d-.053:d+.296;
      b.box(indicator,[s*(w+(car?.122:.005)),car?yy-.006:yy-.37,t],[.087,.012,.017],
        .005,[0,tilt,0],0xffdea6,1);
    }
  }

  const reg=[],covers=[];
  // Bumper skins use a rounded horizontal superellipse and a rolled lower
  // edge. Every lamp, grille vane and shut-line samples this very surface.
  for(const f of sides){
    const target=[0,0,f],front=f<0;
    const wall=front?frontZ:rearZ,to=front?a:z;
    const C=L-Math.abs(wall)-(front||!spec?0:spec.endBias),Y=belt(wall),lip=sharp?.02:car?.042:.036;
    const top=u=>Y+lip*(1-u*u);
    const relief=y=>sharp?.013+(spec?.classic?.081:.012)*smooth(y0+.198,y0,y):
      (spec?.model==='cruiser'?.112:spec?.066:0)*smooth(y0+.188,y0,y)+
      (spec?.model==='cruiser'?.042:spec?.021:0)*smooth(.12,0,Math.abs(y-(front?.599:.501)))+
      (spec?.019:.061)*smooth(y0+.111,y0,y)+
      (front?.056:.032)*smooth(Y-.222,Y+.04,y)+
      .013*smooth(.063,.008,Math.abs(y-y0-.216));
    const surface=(u,y,k=0)=>{
      const x=Math.abs(u),pow=x**(sharp?9.5:coach?9:van?7:variant?4.7:5.2);
      const c=Math.sqrt(Math.max(0,1-pow));
      const d=smooth(.671,1,x);
      const width=sideX(wall,y);
      const roll=(front?.019:.033)*x*x*(1-x**5);
      const round=(front?.028:.039)*smooth(top(u)-.042,top(u),y);
      return [u*width+Math.sign(u)*k*d,y,f*(Math.abs(wall)+(C-relief(y)-round)*c-roll+k*Math.sqrt(1-d*d))];
    };
    const station=u=>-Math.cos(u*PI);
    b.panel(paint,N(44,30,18),N(20,12,8),(u,v)=>{
      const t=station(u),y=mix(y0,top(t),v);
      return [...surface(t,y),.358+.642*smooth(y0,y0+.212,y)];
    },target);
    // Outer shoulder and feature lines of the bonnet and rear deck.
    const deck=(u,v,k=0)=>{
      const A=surface(u,top(u)),B=cabEnd(f,u,0);
      const t=mix(wall,to,v),arch=Math.sin(v*PI);
      const x=u*sideX(t,belt(t));
      const line=car?smooth(.144,.012,Math.abs(Math.abs(u)-(.632+.162*v))):0;
      const y=mix(top(u),B[1],v)+(1-u*u)*arch*(car?.025:.014)+line*.016*arch;
      const edgeY=belt(t)+(y-mix(Y,belt(to),v));
      return [x,edgeY+k,mix(A[2],B[2],v)];
    };
    b.panel(paint,N(44,24,16),N(12,6,3),(u,v)=>deck(station(u),v),up);
    if(detail){
      b.curve(trim,N(28,16,8),u=>deck(.896*station(u),0,.001),car?.003:.004,4,black);
      for(let d of sides){
        if(!coach)b.curve(trim,N(16,8,4),t=>deck(d*mix(.803,.912,t),t,.002),.003,4,black);
      }
    }
    const bar=(m,x1,x2,y1,y2,k,tint=0xffffff,raise=0,steps=N(16,10,6))=>{
      b.panel(m,steps,1,(u,v)=>surface(mix(x1,x2,u),mix(y1,y2,v)+u*raise,k),target,tint);
    };
    const skirt=y0+(suv||coach?.123:van?.108:.053);
    b.panel(trim,N(38,22,12),N(4,3,2),(u,v)=>surface(station(u),mix(y0+.002,skirt,v),.012),target,black);
    if(detail)b.curve(trim,24,u=>surface(station(u),skirt+.003,.013),.004,4,suv?silver:seal);
    if(spec){
      const flank=(s,z,y,k=0)=>[s*(sideX(z,y)+k),y,z];
      localEnd({spec,b,trim,paint,head,red,left,right,front,surface,w,detail,target,bar,Y,deck,wall,flank,plate});
      continue
    }
    const lampY=front?coach?.727:van?.777:Y-.103:coach?.764:van?.773:Y-.157;
    const plateY=front?coach?.517:van?.517:suv?.565:.449:coach?.549:van?.729:suv?.741:.656;
    const lampStart=front?(suv?.489:coach?.552:van?.496:variant?.434:.396):
      (van?.763:coach?.802:variant?.535:.452);
    const hard=front?lampY-(coach?.23:van?.197:suv?.192:.099):0;
    const high=front?lampY+(coach?.231:van?.109:suv?.086:.083):0;
    const mug=(m,d1,d2,k,tint,width=lampStart)=>{
      b.panel(m,N(20,14,8),N(6,4,2),(u,v)=>{
        const x=2*u-1;
        const w=width*(1-(suv?.098:coach?.223:.064)*(1-v));
        const rise=(suv?.019:.014)*x*x;
        return [...surface(x*w,mix(d1,d2,v)+rise,k),.512+.488*Math.abs(x)];
      },target,tint);
    };
    if(front){
      mug(trim,hard,high,.012,deep);
      const fins=coach?5:suv?4:van?4:3;
      for(let j=0;j<fins;j++){
        const w=lampStart*(.922+.062*j/fins);
        const yy=mix(hard,high,(j+.51)/fins);
        const d=coach?.018:suv?.015:.009;
        const hor=(m,tint,d1,d2,k)=>b.panel(m,N(17,11,7),1,(u,v)=>{
          const x=2*u-1;
          return surface(w*x,mix(d1,d2,v)+x*x*(suv?.019:.014),k);
        },target,tint);
        hor(trim,seal,yy-d,yy+d,.023);
        if(detail||j===fins-1)hor(trim,j===fins-1||suv?chrome:0x626971,yy+d*.51,yy+d,.029);
      }
      if(full){
        for(let i=0;i<17;i++){
          const x=.869*lampStart*(i/8-1);
          bar(trim,x,x+.005,hard+.024,high-.009,.018,0x353942,0,1);
        }
      }
      const lower=skirt+.024,upper=Math.min(lower+(coach?.163:suv?.146:.131),plateY-.049);
      const width=coach?.436:suv?.59:van?.618:variant?.581:.643;
      b.panel(trim,N(20,12,8),N(5,3,2),(u,v)=>{
        const x=u*2-1;
        return surface(x*(width-.091*v),mix(lower,upper,v)+x*x*.014,.017);
      },target,deep);
      if(detail){
        for(let j=0;j<3;j++){
          const y=mix(lower,upper,(j+.5)/3),w=width-.048*j;
          bar(trim,-w,w,y,y+.0091,.025,seal);
        }
        if(suv)bar(trim,-.611,.611,y0+.029,y0+.098,.016,silver);
      }
    }else{
      const threshold=coach?.42:van?.43:suv?.558:.527;
      b.curve(trim,N(24,16,10),u=>surface((2*u-1)*(van?.79:.697),threshold+.004*Math.cos(TAU*u),.005),.0038,4,black);
      for(let side of sides){
        const x=side*(van?.79:.697);
        b.curve(trim,N(12,7,4),u=>surface(x+side*(van?.009:.027)*Math.sin(PI*u),
          mix(threshold,top(x)-.006,u),.005),.0035,4,black);
        const y=y0+(suv?.182:.139);
        bar(trim,.684*side,.896*side,y,y+.048,.015,0x361a1c,.014,6);
        bar(red,.695*side,.887*side,y+.006,y+.034,.019,0x9c5e5e,.014,6);
      }
      if(van){
        b.panel(trim,1,17,(u,v)=>surface(.009*(2*u-1),mix(skirt+.034,Y,v),.012),target,seal);
        b.box(trim,surface(.199,plateY+.109,.036),[.183,.041,.039],detail?.013:0,null,black,1);
      }
      if(coach){
        for(let i=0;i<5;i++){
          const y=1.008+.053*i;
          bar(trim,-.65,.65,y,y+.029,.017,seal);
          if(detail)bar(trim,-.641,.641,y+.022,y+.032,.022,silver);
        }
      }else if(!van){
        bar(trim,-.451,.451,plateY+.074,plateY+.109,.015,black);
        bar(trim,-.446,.446,plateY+.088,plateY+.108,.022,chrome);
      }
      if(detail){
        for(let s of suv?sides:[-1]){
          const c=[s*w*.658,y0+.015,L-.057];
          b.lathe(trim,c,'z',16,[[-.156,.039],[.045,.039],[.047,.031],[-.086,.031]],false,silver);
          b.disc(trim,[c[0],c[1],c[2]+.033],'z',.031,1,16,deep);
        }
      }
    }
    // A round chrome bezel around the model-specific stamp. The stamp is
    // deliberately unbranded, unlike the owner's supplied Volkswagen.
    const logoY=front?mix(hard,high,.626):coach?.826:van?.921:plateY+.18;
    const logoR=coach?.087:suv?.061:.049;
    b.disc(trim,surface(0,logoY,.042),'z',logoR,f,N(24,16,9),silver);
    b.disc(trim,surface(0,logoY,.044),'z',logoR*.84,f,N(22,16,9),0x212830);
    if(detail){
      b.ring(trim,surface(0,logoY,.046),'z',logoR*.878,.003,N(22,14,10),5,chrome);
      const d=logoR*.678,t=surface(0,logoY,.051);
      for(let s of sides)b.tube(trim,[[s*d,t[1],t[2]],[0,t[1]+d*.58,t[2]],[-s*d,t[1],t[2]],[0,t[1]-d*.62,t[2]]],.004,5,chrome);
    }
    const plateX=!front&&van?-.331:0;
    const plateZ=surface(plateX/w,plateY,.047)[2];
    b.box(trim,[plateX,plateY,plateZ],[.541,.123,.032],detail?.008:0,null,black,1);
    reg.push([plateX,plateY,plateZ+f*.018,f]);
    if(plate)b.panel(plate,1,1,(u,v)=>[plateX+f*(u-.5)*.518,plateY+(v-.5)*.111,plateZ+f*.018,1,u,.569+.431*v],target);
    else b.box(trim,[plateX,plateY,plateZ+f*.017],[.516,.109,.002],0,null,0xcecfc8);
    for(let s of sides){
      const signal=s<0?left:right;
      const tall=!front&&!car;
      const height=tall?(coach?.721:.531):front?(coach?.235:van?.206:suv?.161:variant?.143:.132):suv?.166:.149;
      const start=lampStart,end=1;
      const curve=t=>tall?0:front?(coach?.031:van?.052:suv?.038:variant?.031:.039)*t+(car?.017:0)*Math.sin(PI*t*.84):(variant?.053:.045)*t;
      const profile=(u,v,level=0)=>{
        const rad=Math.min(1,Math.abs(2*v-1));
        const inset=(1-Math.sqrt(Math.max(0,1-rad*rad)))*(tall?.092:.062);
        const t=inset+(1-inset)*(1-Math.pow(1-u,1.176));
        const x=mix(start,end,t);
        const dy=height*(v-.5)*(1-(tall?0:front?.214:.169)*t);
        return surface(s*x,lampY+dy+curve(t),level);
      };
      const lens=(m,u1,u2,v1,v2,k,tint=0xffffff,n=N(14,9,6),ny=N(6,4,2))=>{
        b.panel(m,n,ny,(u,v)=>profile(mix(u1,u2,u),mix(v1,v2,v),k),target,tint);
      };
      lens(trim,0,1,0,1,.011,deep);
      lens(trim,.015,1,.05,.956,.015,front?0x9ca5ae:0x491117);
      lens(trim,.027,1,.089,.908,.018,front?0x353841:0x8c131e);
      if(front){
        const beamR=height*(van?.343:.391);
        for(let j=0;j<2;j++){
          const t=j?.656:.271,x=mix(start,end,t);
          const cy=lampY+curve(t)-.005;
          if(detail)b.panel(trim,19,4,(a,b)=>{
            const k=a*TAU;
            const d=beamR*mix(.719,1,b);
            const rimX=(j?.137:.151)*(start>.471?.857:1.021);
            return [...surface(s*(x+Math.cos(k)*mix(d/w,rimX,b)),cy+Math.sin(k)*d*.831,.02+.005*b),
              .514+.345*Math.cos(k*4)+.213*Math.sin(k*2)];
          },target,0xb6bec7);
          projector(b,trim,head,(a,b,c)=>surface(s*(x+a/w),cy+b,.025+c),target,
            beamR*(j?.84:1),level,j?0xffe6bb:0xf9fcff);
        }
        lens(head,.051,.906,.805,.881,.037,0xe6eaf2,N(17,10,6),1);
        lens(signal,.826,.963,.321,.708,.037,0xffdbad,5,2);
        if(full){
          for(let t=0;t<6;t++){
            const offset=.839+.018*t;
            lens(trim,offset,offset+.006,.328,.724,.042,0xd78c4a,1,1);
          }
          lens(trim,.043,.818,.119,.178,.028,0xbec5ce,13,1);
          for(let t=0;t<11;t++){
            const start=.064+t*.058;
            lens(head,start,start+.038,.179,.213,.03,0xfbfdff,2,1);
          }
        }
        const fogY=skirt+(van?.126:suv?.107:.095);
        const fogX=coach?.784:suv?.797:.805;
        const width=van?.161:suv?.132:.126;
        b.panel(trim,detail?14:7,1,(u,v)=>{
          const a=TAU*u;
          return surface(s*(fogX+width*v*Math.cos(a)),fogY+v*.071*Math.sin(a),.019);
        },target,black);
        if(detail){
          projector(b,trim,head,(a,b,c)=>surface(s*(fogX+a/w),fogY+b,.023+c),target,coach?.057:.039,1,0xd0bda6);
          b.curve(trim,12,t=>surface(s*(fogX+width*.91*Math.cos(PI*t)),fogY-.067*Math.sin(PI*t),.028),.005,4,silver);
        }
      }else{
        lens(red,.045,1,.16,.884,.026,0xd9a5a9);
        if(tall){
          lens(signal,.084,.945,.588,.734,.033,0xffd4bd,6,2);
          lens(trim,.086,.936,.341,.461,.032,0xd0d5d7,7,2);
          if(detail)for(let y of [.249,.539,.798]){
            const u=.5,x=mix(start,end,u);
            projector(b,trim,red,(a,b,c)=>surface(s*(x+a/w),lampY+height*(y-.5)+b,.037+c),target,height*.066,1,0xfce6df);
          }
        }else{
          lens(trim,.078,.833,.382,.546,.034,0xdbd6c9,11,2);
          lens(signal,.773,.947,.383,.632,.039,0xffd7b1,4,2);
          for(let v of [.19,.633,.773])lens(red,.063,.952,v,v+.086,.034,0xffeadb,10,1);
          if(detail){
            for(let j=0;j<14;j++){
              const t=.086+.057*j;
              lens(trim,t,t+.009,.425,.522,.04,0x838991,1,1);
              lens(red,t,t+.036,.683,.777,.042,0xffb3a5,1,1);
            }
            lens(trim,.511,.53,.024,.98,.046,black,1,7);
          }
        }
      }
      if(detail){
        const first=b.get(glass).p.length/3;
        b.panel(glass,15,7,(u,v)=>[...profile(u,v,.021+.024*Math.sin(PI*v)*Math.sin(PI*u)),1.71],target);
        covers.push([first,b.get(glass).p.length/3]);
      }
      // Wrap-around side repeater follows the quarter panel.
      if(car||van){
        const flank=[s,0,0],depth=front?.114:.257;
        const wrap=(m,v1,v2,k,tint)=>{
          b.panel(m,N(7,4,2),2,(u,v)=>{
            const z=wall-f*depth*u;
            const y=lampY+curve(1)+mix(v1,v2,v)*height*(1-u*(tall?.279:.637))+u*(tall?.006:.041);
            return [s*(sideX(z,y)+k),y,z];
          },flank,tint);
        };
        wrap(trim,tall?-.497:-.399,tall?.496:.387,.014,black);
        wrap(front?trim:red,-.299,.301,front?.02:.026,front?0x686b72:0xd08e8f);
        wrap(signal,-.087,.116,.029,0xe7be96);
      }
      if(full){
        for(let x of [.427,.826]){
          const y=plateY-.014;
          for(let i=0;i<2;i++)b.panel(i?paint:trim,12,1,(u,v)=>{
            const a=TAU*u,t=(i?.0115:.0145)*v;
            return surface(x*s+t*Math.cos(a)/w,y+t*Math.sin(a),i?.0054:.0047);
          },target,i?0xffffff:seal);
        }
      }
    }
  }

  // Deep interior, upholstery and glass are separate. A single clear draw
  // covers every aperture while the opaque details occlude the far windows.
  const inside=car?w-.086:w-.059;
  const floor=coach?1.088:van?.647:.372;
  b.box(trim,[0,floor-.067,(a+z)*.5],[inside*2,.124,z-a+.041],0,null,deep);
  for(const s of sides)b.box(trim,[s*(inside-.014),.5*(floor+sill)-.036,(a+z)*.5],[.043,sill-floor+.012,z-a+.041],0,null,black);
  const driverZ=coach?a+.74:van?a+.831:sedan?-.061:-.143;
  const driverX=coach?-.623:van?-.462:-.376;
  const shoulder=spec?.boxy?1.219:spec?.model==='cruiser'?1.214:coach?1.856:van?1.383:sedan?.953:1.101;
  const instrumentZ=driverZ-(coach?.418:.611);
  b.box(trim,[0,sill-.067,instrumentZ],[2*inside-.071,.211,.427],detail?.043:0,null,0x1e2022,1);
  if(detail){
    b.box(trim,[driverX,sill+.017,instrumentZ+.046],[.406,.113,.311],.041,null,black,1);
    const interiorMirror=coach?.19:van?.484:.691;
    b.box(trim,[0,h-(coach?.418:van?.384:.191),a+interiorMirror],
      [coach?.364:.237,coach?.139:.072,.054],.017,[0,-.116,0],seal,1);
    b.tube(trim,[[0,h-(coach?.412:van?.381:.191),a+interiorMirror],[0,h-.065,a+interiorMirror+.104]],.009,5,black);
  }
  if(coach){
    b.ring(trim,[driverX,1.507,driverZ-.093],'y',.221,.019,detail?24:12,6,black);
    b.cylinder(trim,[driverX,1.354,driverZ-.089],'y',.058,.294,9,seal);
  }else{
    b.ring(trim,[driverX,shoulder-.153,driverZ-.416],'z',.171,.016,detail?24:12,6,black);
    b.cylinder(trim,[driverX,shoulder-.153,driverZ-.421],'z',.061,.12,9,seal);
  }
  const seat=(x,t,y,col=seal,close=false)=>{
    const angle=-.116;
    b.box(trim,[x,y-.191,t+.143],[.471,.511,.117],close&&full?.043:0,[angle,0,0],col,1);
    if(coach||van)b.box(trim,[x,(y-.392+floor)*.5,t+.037],[.421,y-.392-floor,.284],0,null,black);
    b.box(trim,[x,y+.129,t+.157],[.228,.197,.119],close&&detail?.044:0,[angle,0,0],col,1);
    if(close&&detail){
      b.box(trim,[x,y-.384,t-.043],[.479,.127,.451],.041,null,col,1);
      for(let d of [-1,1]){
        b.box(trim,[x+.141*d,y-.21,t+.068],[.063,.35,.103],.024,[angle,0,0],0x383a40,1);
        b.cylinder(trim,[x+.074*d,y+.067,t+.154],'y',.007,.122,7,silver);
      }
    }
  };
  seat(driverX,driverZ,shoulder,seal,true);
  if(!stationary)occupant(b,trim,driverX,driverZ,shoulder,variant?0x2d3e51:0x414044,0x382a26,coach?true:'car',level);
  if(coach){
    for(let i=0;i<8;i++){
      const t=a+1.667+i*.891;
      for(let d of sides){
        if(!detail)continue;
        if(d>0&&i===7)continue;
        seat(d*.842,t,1.968,0x304257);
        if(full)seat(d*.341,t,1.968,0x2b4052);
        if((i+(d<0?2:0))%3===0)occupant(b,trim,d*.842,t,1.963,i%2?0x453132:0x183341,i%2?0x836048:0x453230,false,0);
      }
    }
    for(let s of sides){
      b.box(trim,[s*(w-.242),2.521,.084],[.344,.097,length-1.773],0,null,seal);
      if(detail)for(let j of [-3.34,-.846,1.819,3.519])
        b.cylinder(trim,[s*(w-.141),1.914,j],'y',.021,1.241,7,0xc0ad58);
    }
  }else{
    seat(-driverX,driverZ,shoulder,seal,true);
    if(!stationary&&variant)occupant(b,trim,-driverX,driverZ,shoulder-.025,0x5b483b,0x704232,false,level);
    if(car||variant){
      for(let s of sides)seat(s*.404,driverZ+.842,shoulder-.044,seal,detail&&car);
      b.box(trim,[0,shoulder-.17,driverZ+1.025],[1.359,.411,.124],0,null,black);
    }
    if(van&&!variant)b.box(trim,[0,1.322,driverZ+.289],[1.759,1.602,.047],0,null,seal);
    if(sedan)b.box(trim,[0,sill-.031,1.301],[1.345,.061,.55],0,null,seal);
  }
  const meshes=b.finish(g,'Road vehicle');
  for(const o of meshes){
    o.castShadow=o.material===paint||o.material===trim;
    if(o.material===paint)finishPaint(o.geometry,!car);
    if(o.material===trim)finishTrim(o.geometry);
    if(o.material===glass){
      const c=o.geometry.attributes.color,rgba=new T.BufferAttribute(new Float32Array(c.count*4),4);
      for(let i=0;i<c.count;i++)rgba.setXYZW(i,c.getX(i),c.getY(i),c.getZ(i),1);
      for(const [a,b] of covers)for(let i=a;i<b;i++)rgba.setW(i,.427);
      o.geometry.setAttribute('color',rgba);
    }
  }
  const role=[paint,trim,glass,head,red,left,right,plate];
  g.children.sort((a,b)=>role.indexOf(a.material)-role.indexOf(b.material));
  const wheels=new T.InstancedMesh(wheelGeometry(r,kind,trim,level,spec?.classic?2:variant),trim,4);
  wheels.name='Moving wheels';wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  wheels.boundingSphere=new T.Sphere(new T.Vector3(0,r,0),Math.hypot(w,base*.5)+r);g.add(wheels);
  return {g,paint,trim,glass,red,head,left,right,plate,wheels,reg};
}
