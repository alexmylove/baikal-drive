// The last built-up part of Baykalskaya. Ground plans in local XZ metres
// from data/strip.json, © OpenStreetMap contributors (ODbL 1.0).
// Architectural details are reconstructed. See qa/physics/outer.md.
import * as T from 'three';
import {axis, at, Batch, boardTexture, roadSign, normal} from './mesh.js';
import {rng, mix, smooth} from './route.js';
import {parkingRows} from './vehicle-park.js';
import {tractEntrance} from './lake-fixtures.js';

const plans={
  449516097: [[-10937.57,-11445.55],[-10938.49,-11419.21],[-10924.79,-11419.17],[-10923.68,-11445.18]],
  449516099: [[-10744.45,-11484.37],[-10710.22,-11476.44],[-10715.36,-11455.1],[-10749.41,-11463.32]],
  449516100: [[-10650.82,-11416.09],[-10678.52,-11423.88],[-10673.12,-11442.9],[-10661.59,-11439.66],[-10660.36,-11444.01],[-10654.27,-11442.31],[-10653.55,-11444.84],[-10643.46,-11441.99]],
  449516101: [[-10679.08,-11478.87],[-10660.2,-11473.98],[-10662.36,-11465.71],[-10681.23,-11470.59]],
  449516102: [[-10795,-11492.77],[-10758.48,-11486.47],[-10761.46,-11471.78],[-10797.13,-11478.91]],
  769565344: [[-9194.53,-11095.19],[-9191.13,-11089.74],[-9194.72,-11065.15],[-9186.34,-11064.03],[-9187.1,-11058.69],[-9174.16,-11056.8],[-9173.33,-11062.81],[-9158.88,-11060.69],[-9156.05,-11079.72],[-9171.32,-11081.95],[-9169.87,-11092.07],[-9184.51,-11094.19],[-9187.85,-11098.97]],
  769565347: [[-9476.4,-11171.85],[-9385.74,-11146.15],[-9393.9,-11116.89],[-9484.84,-11141.92]],
  769565357: [[-9614.35,-11172.69],[-9596.59,-11167.37],[-9594.3,-11173.7],[-9570.73,-11166.28],[-9574.64,-11154.77],[-9557.15,-11149.04],[-9547.87,-11182.87],[-9605.12,-11200.26]],
  769565379: [[-9613.11,-11198.5],[-9610.57,-11206.29],[-9674.07,-11226.15],[-9676.67,-11217.81],[-9620.76,-11200.45],[-9625.9,-11183.76],[-9633.19,-11186.1],[-9635.38,-11178.97],[-9620.89,-11174.63],[-9613.15,-11198.56]],
  769565385: [[-9272.32,-11097.67],[-9233.39,-11086.18],[-9229.76,-11100.64],[-9268.04,-11112.46]],
  769565392: [[-8742.96,-10936.63],[-8659.78,-10917.16],[-8656.76,-10929.95],[-8739.94,-10949.42]],
  769565418: [[-8577.91,-10888.89],[-8555.63,-10879.88],[-8553.03,-10885.33],[-8548.68,-10883.55],[-8544.23,-10893.68],[-8556.28,-10899.02],[-8558.47,-10893.68],[-8573.12,-10899.58]],
  769565419: [[-8555.24,-10870.98],[-8562.57,-10851.28],[-8552.01,-10847.06],[-8546.12,-10863.19],[-8538.08,-10860.19],[-8539.59,-10856.63],[-8535.16,-10854.84],[-8536.67,-10850.73],[-8524.61,-10846.5],[-8519.41,-10860.85],[-8535.48,-10866.75],[-8530.35,-10880.55],[-8510.66,-10873.32],[-8506.96,-10883.55],[-8529.65,-10891.9],[-8530.33,-10889.45],[-8539.53,-10893.01],[-8542.06,-10885.33],[-8543.9,-10885.89],[-8549.79,-10869.2]],
  769565421: [[-8600.55,-10879.88],[-8587.81,-10874.54],[-8576.79,-10901.36],[-8594.71,-10908.59],[-8599.84,-10894.79],[-8595.41,-10893.01]],
  769565448: [[-9348.8,-11146.93],[-9330.83,-11133.13],[-9338.62,-11123.01],[-9356.59,-11136.91]],
  769574773: [[-10995.89,-11413.34],[-10973.61,-11413.78],[-10973.96,-11433.47],[-10996.24,-11432.93]],
  1344335382: [[-10089.39,-11308.93],[-10083.83,-11311.82],[-10045.25,-11304.35],[-10042.01,-11299.29],[-10074.12,-11281.81]],
  1366226416: [[-8514.68,-10908.3],[-8517.26,-10899.15],[-8496.88,-10892.4],[-8494.13,-10902.17]],
  1453024498: [[-10868.37,-11449.04],[-10868.51,-11416.78],[-10823.07,-11415.53],[-10823.49,-11448.97]],
  1484958306: [[-10651.84,-11472.64],[-10639.41,-11470.26],[-10641.9,-11457.39],[-10654.33,-11459.78]],
  666804236: [[-12660.56,-11479.28],[-12655.48,-11479.97],[-12656.28,-11485.99],[-12661.37,-11485.3]],
  666804237: [[-12655.48,-11479.97],[-12650.38,-11480.68],[-12651.2,-11486.68],[-12656.28,-11485.99]],
  666804238: [[-12647.15,-11481.61],[-12641.13,-11482.16],[-12641.55,-11486.81],[-12647.56,-11486.26]],
  666804239: [[-12641.13,-11482.16],[-12635.34,-11482.71],[-12635.77,-11487.35],[-12641.55,-11486.81]],
  666804240: [[-12635.34,-11482.71],[-12629.32,-11483.23],[-12629.71,-11487.94],[-12635.74,-11487.43]],
  666804241: [[-12629.32,-11483.23],[-12621.69,-11483.88],[-12622.09,-11488.62],[-12629.71,-11487.94]],
  666804242: [[-12608.79,-11480.3],[-12603.04,-11478.45],[-12601.58,-11482.94],[-12607.33,-11484.8]],
  666804243: [[-12614.33,-11482.05],[-12608.79,-11480.3],[-12607.38,-11484.76],[-12612.91,-11486.5]],
  666804244: [[-12620.09,-11483.87],[-12614.33,-11482.05],[-12612.91,-11486.5],[-12618.66,-11488.33]],
  666804245: [[-12660.5,-11475.26],[-12659.24,-11469.58],[-12658.61,-11469.72],[-12654.77,-11470.58],[-12656.03,-11476.27]],
  666804246: [[-12658.61,-11469.72],[-12657.53,-11465.14],[-12653.74,-11466.07],[-12654.77,-11470.58]],
  666804247: [[-12657.53,-11465.14],[-12656.65,-11461.49],[-12652.85,-11462.41],[-12653.74,-11466.07]],
  36905173: [[-13108.76,-11526.44],[-13108.7,-11514.23],[-13161.34,-11513.83],[-13161.4,-11526.04],[-13143.88,-11526.17]],
  134505278: [[-12613.32,-11430.79],[-12613.81,-11415.87],[-12593.15,-11415.8],[-12573.78,-11415.45],[-12574.08,-11428.63],[-12531.43,-11383.7],[-12517.68,-11397.58],[-12563.37,-11446.47],[-12572.46,-11447.15],[-12572.27,-11453.49],[-12589.46,-11453.58],[-12600.46,-11443.07],[-12604.99,-11438.75]],
  262232927: [[-12764.68,-11769.32],[-12692.59,-11769.97],[-12691.84,-11655.33],[-12696.91,-11655.29],[-12696.68,-11619.4],[-12757.73,-11618.87],[-12757.96,-11654.13],[-12763.93,-11654.07]],
  384528537: [[-12613.81,-11415.87],[-12615.03,-11343.99],[-12612.4,-11344.02],[-12597,-11343.6],[-12595.28,-11343.65],[-12593.15,-11415.8]],
  410426462: [[-13144.02,-11555.33],[-13032.91,-11556.17],[-13032.76,-11527],[-13108.76,-11526.44],[-13143.88,-11526.17]],
  468613405: [[-12295.21,-11446.73],[-12368.61,-11446.58],[-12368.61,-11464.68],[-12295.21,-11464.84]],
  649431012: [[-12295.21,-11464.84],[-12226.41,-11464.98],[-12226.41,-11446.88],[-12295.21,-11446.73]],
  649431030: [[-12411.16,-11434.82],[-12411.14,-11438.83],[-12415.7,-11444.62],[-12481.05,-11442.38],[-12481.62,-11460.34],[-12408.66,-11460.9],[-12396.65,-11450.97],[-12396.78,-11434.63]],
  679561526: [[-12715.64,-11438.67],[-12715.87,-11446.91],[-12719.05,-11446.81],[-12719.34,-11457.1],[-12721.32,-11458.86],[-12721.65,-11473.82],[-12735.88,-11480.56],[-12759.17,-11475.8],[-12756.44,-11443.95]],
  1087524796: [[-11598.69,-11464.79],[-11560.12,-11447.32],[-11564.89,-11436.82],[-11588.31,-11447.42],[-11593.37,-11436.31],[-11608.53,-11443.18]],
  1087524797: [[-11532.55,-11474.83],[-11489.71,-11456.08],[-11495.39,-11443.17],[-11525.49,-11456.34],[-11539.01,-11425.59],[-11564.89,-11436.82],[-11560.12,-11447.32],[-11547.24,-11441.45]],
  1087524798: [[-11467.66,-11486.98],[-11419.66,-11465.87],[-11425.81,-11451.96],[-11459.33,-11466.69],[-11473.65,-11434.27],[-11495.39,-11443.17],[-11489.71,-11456.08],[-11482.91,-11452.46]],
};
export const outerIds=Object.keys(plans).map(Number);
const cream=0xe6dfcd,white=0xe1e7eb,night=0x293746,steel=0x858f99;
const azure=0x2067a3,navy=0x154675,aluminium=0xabb4b9;
const PI=Math.PI;
const level=(w,x,z)=>w.paving?.(x,z)??w.ground(x,z)+.12;
const box=(b,p,x,y,z,width,height,depth,col)=>b.box(p,x,y,-z,width,height,depth,col);
const top=(b,c)=>b.winter?0xe3e9ee:c;
// Facade coordinates are left to right with positive depth toward the street.
function rect(b,p,x,y,z,w,h,col,uv,shade=1){
  const u=x-w/2,v=x+w/2;
  b.quad(at(p,u,y,-z),at(p,v,y,-z),at(p,v,y+h,-z),at(p,u,y+h,-z),col,uv,null,shade);
}
function label(b,p,x,y,z,w,h,str,tone='#f7f8f6',size=1024){
  const tex=boardTexture(size,128,(c,W,H)=>{
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 107px Arial, sans-serif';
    c.fillStyle='#192832';c.fillText(str,W/2+2,H*.555+3,W*.984);
    c.fillStyle=tone;c.fillText(str,W/2,H*.555,W*.984);
  });
  roadSign(b.group,p,x,y,-z,w,h,tex);
}

// A reusable atlas gives each flat its own blind, curtain folds and
// reflection colour, while the actual reflection follows the scene sky.
let windowMat;
function panes(){
  if(windowMat)return windowMat;
  const atlas=boardTexture(1024,1024,c=>{
    const random=rng(1135);
    for(let i=0;i<16;i++){
      const row=i>>2,home=row>0,dark=row===2;
      c.save();c.translate((i%4)*256,row*256);
      c.beginPath();c.rect(0,0,256,256);c.clip();
      const f=c.createLinearGradient(0,0,0,256);
      const shades=['#89adbf','#82a4b8','#8396a5','#a2b9c9'];
      f.addColorStop(0,shades[i%4]);f.addColorStop(.52,home?'#34424e':'#425d72');
      f.addColorStop(1,'#21303d');
      c.fillStyle=f;c.fillRect(0,0,256,256);
      c.fillStyle='rgba(16,26,38,.17)';
      c.fillRect(0,164+25*random(),256,123);
      c.fillStyle='rgba(182,201,217,.06)';
      c.beginPath();c.moveTo(0,40);c.lineTo(256,126);c.lineTo(256,198);c.lineTo(0,112);c.fill();
      if(home&&i%4!==1){
        c.globalAlpha=.35+random()*.29;
        c.fillStyle=['#a99b97','#ddc49d','#d5d1c8','#a7b3b0'][i%4];
        const fold=13+random()*84;
        c.fillRect(0,0,fold,256);c.fillRect(256-fold,0,fold,256);
        c.fillStyle='rgba(32,43,47,.24)';
        for(let x=0;x<fold;x+=9){c.fillRect(x,0,5,256);c.fillRect(251-x,0,5,256)}
        c.globalAlpha=1;
      }
      if(home&&i%4===0){
        c.fillStyle='rgba(229,219,202,.52)';
        const n=9+random()*23;
        for(let j=0;j<n;j++)c.fillRect(0,5+j*6,256,5);
      }
      if(!home&&i%2===1){
        c.fillStyle='rgba(240,239,210,.46)';c.fillRect(33,24,142,4);
      }
      c.fillStyle='rgba(12,21,31,.45)';c.fillRect(0,0,256,18);
      const frame=dark?'#47494b':!home?'#99afbc':'#c6c7bf';
      c.strokeStyle=frame;c.lineWidth=home?12:8;c.strokeRect(0,0,256,256);
      c.fillStyle=frame;
      if(row===3){
        c.fillRect(83,0,5,256);c.fillRect(167,0,5,256);c.fillRect(0,156,256,5);
        c.fillStyle='rgba(19,31,43,.36)';c.fillRect(3,163,250,86);
      }else if(home){
        c.fillRect(150,0,8,256);if(i%2)c.fillRect(153,89,101,7);
      }else if(i%4!==1)c.fillRect(0,65,256,5);
      c.restore();
    }
  });
  windowMat=new T.MeshStandardMaterial({map:atlas,roughness:.228,metalness:.235,
    vertexColors:true,side:T.DoubleSide,envMapIntensity:1.04});
  return windowMat
}
function pane(b,p,x,y,z,w,h,key=0,col=0xffffff){
  const u=(key%4)*.25,v=.75-(key>>2)*.25;
  rect(b.panes,p,x,y,z,w,h,col,[u+.001,v+.001,u+.249,v+.249],.85)
}
function ribbon(b,p,x,y,z,w,h,n,col=0xffffff){
  for(let i=0;i<n;i++)pane(b,p,x+w*((i+.5)/n-.5),y,z,w/n,h,i%4,col)
}

function shell(b,plan,height,tone,decorate){
  const pts=plan.map(([x,z])=>new T.Vector2(x,z));
  if(!T.ShapeUtils.isClockWise(pts))pts.reverse();
  const levels=pts.map(p=>level(b.world,p.x,p.y)).sort((a,b)=>a-b);
  const y=levels[Math.floor(levels.length*.5)]+.11;
  if(plan===plans[666804247])b.solid.contact?.house(666804247,plan,y-8,height+8);
  const roof=pts.map(p=>[p.x,y+height,p.y]);
  for(const [a,i,j] of T.ShapeUtils.triangulateShape(pts,[]))
    b.solid.tri(roof[a],roof[j],roof[i],top(b,0x646e77));
  for(let i=0;i<pts.length;i++){
    const a=pts[i],c=pts[(i+1)%pts.length],w=a.distanceTo(c);
    if(w<.2)continue;
    const p=axis((a.x+c.x)/2,y,(a.y+c.y)/2,Math.atan2(c.y-a.y,c.x-a.x));
    rect(b.concrete,p,0,-8,0,w,8.48,0x948e87,[0,0,w/4,2]);
    rect(b.solid,p,0,.48,0,w,height-.48,tone,undefined,.8);
    box(b.metal,p,0,height-.1,0,w+.08,.18,.34,top(b,steel));
    if(w>1.3)decorate(p,w,height);
  }
  return y
}

// 265B. The western projection ends at the setback of the long wing.
// Estimate the upper storey and exposed steelwork from the city approach.
// Keep the original walls, roof below and street-level contacts intact.
function factoryCrown(b,a,roofY){
  const yaw=Math.atan2(a[1][1]-a[2][1],a[1][0]-a[2][0]);
  const corner=axis(a[2][0],roofY,a[2][1],yaw);
  const W=(a[4][0]-a[3][0])*corner.rx+(a[4][1]-a[3][1])*corner.rz;
  const D=(a[3][0]-a[2][0])*corner.fx+(a[3][1]-a[2][1])*corner.fz;
  const [x,y,z]=at(corner,W/2,0,D/2),p=axis(x,y,z,yaw);
  const u=W/2-.24,v=D/2-.24,H=3.68,M=b.metal;
  const dark=0x354651,trim=0x96a6af,light=0xbfc6ca;
  // Continue the projecting volume in the existing glazing atlas.
  box(b.solid,p,0,-.015,0,2*u-.05,H-.065,2*v-.05,dark);
  for(let i=0;i<4;i++){
    const span=i%2?v:u,depth=i%2?u:v;
    const face=axis(x,y,z,yaw+i*PI/2);
    ribbon(b,face,0,.245,depth,span*2,H-.53,Math.round(span*2/1.49),0xd2e5ec);
    rect(M,face,0,-.015,depth+.012,span*2,.26,trim);
    rect(M,face,0,H-.29,depth+.012,span*2,.21,steel);
    for(const k of [-1,1])rect(M,face,k*(span-.045),.245,depth+.012,.09,H-.535,trim)
  }
  box(M,p,0,H-.08,0,2*u+.12,.14,2*v+.12,trim);
  // Only the base of the open frame catches snow. No sheet over the top.
  if(b.winter)M.quad(at(p,-u,H+.07,-v),at(p,u,H+.07,-v),
    at(p,u,H+.07,v),at(p,-u,H+.07,v),top(b,light));

  const U=u-.28,V=v-.28,base=H+.06,rise=5.16;
  // Four-sided steel sections go into the existing metal draw batch.
  // These roof members must not generate roadside pole or rail contacts.
  const member=(lo,hi,r,tone)=>{
    const section=([d,h,s])=>[at(p,d-r,h,s-r),at(p,d+r,h,s-r),
      at(p,d+r,h,s+r),at(p,d-r,h,s+r)];
    const a=section(lo),c=section(hi);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      M.quad(a[i],a[j],c[j],c[i],i%2?tone:light)
    }
  };
  for(let i=0;i<4;i++){
    const h=base+i*rise/3;
    for(const k of [-1,1]){
      box(M,p,0,h,-k*V,U*2+.21,.174,.21,light);
      box(M,p,k*U,h,0,.21,.174,V*2-.21,light)
    }
  }
  for(const k of [-1,1]){
    for(let j=0;j<=4;j++){
      const d=(j/2-1)*U;
      member([d,base,k*V],[d,base+rise,k*V],.087,trim)
    }
    for(const j of [-1,1]){
      member([k*U,base,j*V/3],[k*U,base+rise,j*V/3],.087,trim);
      member([j*U,base,k*V],[j*U/2,base+rise,k*V],.062,steel);
      member([k*U,base,j*V],[k*U,base+rise,j*V/3],.062,steel)
    }
  }
}

function factory(b){
  // The short frontage and the long setback wing touch on the OSM map.
  // Joining them omits the shared wall and its windows.
  const a=plans[36905173],c=plans[410426462];
  const footprint=[a[0],a[1],a[2],a[3],a[4],c[0],c[1],c[2]];
  const red=0xb53424,gold=0xeeb83a,slate=0x42484e,blue=0x226bac;
  const factoryY=shell(b,footprint,19.5,slate,(p,w,H)=>{
    if(Math.cos(p.h)<-.38||w<5)return;
    const bright=p.x< -13112&&p.z> -11530;
    const n=Math.max(2,Math.round(w/3.08)),step=w/n;
    for(let i=0;i<n;i++){
      const x=-w/2+(i+.5)*step;
      for(let j=0;j<5;j++){
        const y=.53+3.68*j;
        if(!bright){
          const key=(Math.floor((i+j*3)/4)+j*2)%7;
          const stripe=[0xb48c44,0x3e454b,0x384555,blue,0x57595a,0xd66d2e,0x454c50][key];
          rect(b.solid,p,x,y,.048,step-.04,3.639,i%3===0?0x565b5e:0x555859);
          rect(b.solid,p,x,y+.34,.073,step-.025,.78,stripe);
          if((i+j)%6!==0)ribbon(b,p,x,y+1.3,.092,step-.18,1.72,2,0xaecbdc);
        }else{
          rect(b.solid,p,x,y,.045,step-.023,3.638,i%4===0?0xd89a2d:gold);
          ribbon(b,p,x,y+.56,.095,step-.35,2.31,2,0xd5e1e6)
        }
      }
      if(bright&&i%3===0)box(b.solid,p,x-step*.5+.2,.06,.24,.46,H-.12,.77,red);
    }
    if(bright){
      for(const y of [3.91,7.58,11.26,14.95,18.64])
        box(b.solid,p,0,y,.27,w+.25,.53,.9,red);
      box(b.solid,p,0,3.55,.91,w-.1,.34,1.93,blue);
      box(b.metal,p,0,3.9,.97,w-.1,.085,1.73,top(b,azure));
      for(let i=1;i<n;i+=3)b.metal.rod(at(p,i*step-w/2,3.5,-1.7),at(p,i*step-w/2,4.59,-.1),.065,steel);
    }
    box(b.solid,p,0,H-.85,.09,w+.08,.61,.26,bright?red:slate);
  });
  factoryCrown(b,a,factoryY+19.5);
  // Freestanding corrugated enclosure beside the pavement.
  for(let s=8718;s<8848;s+=3){
    if(s>=8775&&s<8787)continue;
    const p=b.world.route.at(s,-9.17);
    box(b.solid,p,0,-.07,0,.082,2.25,2.988,0x763631);
    box(b.metal,p,0,-.08,-1.47,.125,2.38,.128,0x504449);
    for(let j=0;j<9;j++)box(b.metal,p,.05,.04,1.35-j*.332,.033,2.13,.027,0x643333);
    box(b.metal,p,0,2.16,0,.12,.08,3.02,top(b,0x80504a));
  }
}

function arena(b){
  const y=shell(b,plans[262232927],15.6,0xc0c8ce,(p,w,H)=>{
    if(Math.cos(p.h)<-.68||w<12)return;
    const n=Math.round(w/2.1);
    ribbon(b,p,0,.51,.09,w-.16,H-.94,n,0x88c8fa);
    for(const dy of [3.95,7.63,11.3])box(b.metal,p,0,dy,.124,w,.195,.32,white);
    for(let i=0;i<=n;i++)box(b.metal,p,w*(i/n-.5),.44,.14,.12,H-.52,.29,aluminium);
    if(w>55&&w<70){
      for(const d of [-1,1]){
        box(b.solid,p,d*(w/2-3),0,.46,5.75,H+.62,1.56,0xc3cdd5);
        box(b.solid,p,d*(w/2-6.2),0,.56,.7,H+1.25,1.63,0x23568a);
      }
      box(b.solid,p,0,H-3.1,.24,w-11.4,3.54,.6,navy);
      label(b,p,0,H-1.42,.61,33,3.02,'БАЙКАЛ-АРЕНА');
      box(b.solid,p,0,3.7,2.52,31,.45,5.28,top(b,white));
      for(let x=-13.5;x<=14;x+=4.5)box(b.solid,p,x,0,4,.34,4,.34,cream);
    }
  });
  const p=axis(-12727.97,y,-11712,-.008);
  const point=(i,dz)=>at(p,-36.8+i*4.6,15.6+3.47*Math.sin(PI*i/16),dz);
  for(let i=0;i<16;i++){
    b.metal.quad(point(i,-58),point(i+1,-58),point(i+1,58),point(i,58),top(b,aluminium));
    b.metal.rod(point(i,-58),point(i,58),.12,steel);
    for(const d of [-58,58])b.solid.tri(point(i,d),point(i+1,d),at(p,0,15.6,d),0x92a6b0,
      undefined,[0,0,-Math.sign(d)]);
  }
}

function hotel(b){
  // West corner of Rzhanova. Leave the opposite corner clear for the
  // trading house with its characteristic blue arch.
  shell(b,plans[679561526],17.8,0xcab9a0,(p,w,H)=>{
    if(w<6)return;
    const front=Math.cos(p.h)<-.58;
    const n=Math.round(w/3.25);
    for(let i=0;i<n;i++){
      const x=w*((i+.5)/n-.5);
      if(front)ribbon(b,p,x,.41,.109,w/n-.21,2.86,2);
      for(let j=0;j<4;j++){
        const dy=4.98+j*3.06;
        rect(b.solid,p,x,dy-.11,.048,1.76,1.94,cream);
        pane(b,p,x,dy,.076,1.54,1.68,4+i%4);
      }
    }
    for(const dy of [3.74,16.98])box(b.solid,p,0,dy,.17,w+.28,.38,.48,0xb7a58d);
    box(b.metal,p,0,H-.72,.11,w+.49,.68,.39,top(b,0x753f38));
    if(front&&w>18){
      box(b.solid,p,0,3.09,.94,9.82,.54,1.98,0x723e31);
      label(b,p,0,3.4,1.97,6.12,.64,'У ИСТОКА','#fae3b2',512)
    }
  });
}

function stalls(b){
  // The small footprints in front of the shopping centre form a row of
  // retail pavilions, not detached houses. Keep the low parapet continuous.
  const paints=[0x435f72,0x844635,0x576451,0x46525b,0x76604d,0x395b64];
  for(let id=666804236;id<=666804247;id++){
    const trim=paints[id%paints.length],random=rng(id);
    shell(b,plans[id],2.96,0xab9f8c,(p,w)=>{
      if((id<=666804244?Math.cos(p.h):Math.sin(p.h))>-.26&&
        !(id>=666804245&&Math.sin(p.h)>.75))return;
      if(w<2.8)return;
      const n=Math.max(2,Math.floor(w/1.32));
      box(b.solid,p,0,.18,.01,w,.2,.17,0x736c60);
      box(b.metal,p,0,2.38,.118,w,.46,.32,trim);
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5),door=j===(id%2?n-1:0);
        const W=w/n-.102;
        const y=door?.24:.57;
        rect(b.solid,p,x,y-.045,.062,W+.08,2.41-y,night);
        pane(b,p,x,y,.095,W,2.31-y,(j+id)%4,0xc0cfdf);
        if(door){
          box(b.metal,p,x+W*.36,.97,.14,.037,.39,.07,aluminium);
          box(b.concrete,p,x,.004,.26,W+.17,.144,.51,0xbfb9a9);
        }else if(j===1||id%2){
          // A strip of coloured products and small price labels behind glass.
          for(let k=0;k<2;k++){
            rect(b.metal,p,x,.67+k*.37,.121,W-.04,.055,0x808183);
            for(let u=0;u<6;u++)rect(b.solid,p,x+W*((u+.5)/6-.5),.72+k*.37,.125,
              W*.125,.122+random()*.148,paints[Math.floor(random()*paints.length)]);
          }
        }
      }
      box(b.metal,p,0,2.35,.39,w,.07,.87,top(b,trim));
      box(b.solid,p,0,2.29,.819,w,.114,.064,trim);
      for(const x of [-.47,.47])box(b.metal,p,w*x,.21,.107,.079,2.12,.249,steel);
    });
  }
}

function tradingHouse(b){
  const a=plans[134505278],c=plans[384528537];
  // Three collinear OSM facade edges make a single diagonal entrance bay.
  const plan=[a[0],...c.slice(0,5),...a.slice(2,11)];
  const blue=0x165ca2,stone=0xe0d0b1;
  shell(b,plan,14.4,stone,(p,w,H)=>{
    if(w<3)return;
    const n=Math.max(2,Math.round(w/2.65));
    if(Math.cos(p.h)>.15&&Math.sin(p.h)<.1)return;
    ribbon(b,p,0,.32,.115,w-.22,3.37,n*2);
    ribbon(b,p,0,5.51,.153,w-.33,2.71,n*2,0xb8cfe6);
    box(b.solid,p,0,3.78,.42,w+.14,1.64,.95,blue);
    box(b.metal,p,0,5.36,.52,w+.18,.19,1.05,top(b,0x4487c3));
    for(let i=0;i<=n;i++){
      const x=w*(i/n-.5);
      if(i<n)ribbon(b,p,x+w/(2*n),9.44,.094,w/n-.34,2.27,2);
      if(i%2===0)box(b.solid,p,x,.01,.163,.34,3.81,.42,0xb9a78d);
    }
    for(const dy of [8.44,12.41,13.89])box(b.solid,p,0,dy,.145,w+.17,.24,.34,cream);
    if(w>32&&w<35&&p.x<-12582){
      const r=6.9;
      box(b.solid,p,0,0,.96,2*r,10.05,2.1,navy);
      ribbon(b,p,0,.58,2.049,r*1.72,10.45,8,0x83aacc);
      for(let i=0;i<=8;i++)box(b.metal,p,(i-4)*r*.215,.41,2.11,.091,10.66,.14,white);
      for(let j=0;j<5;j++)box(b.metal,p,0,j*2.15+.62,2.115,11.94,.085,.14,white);
      box(b.solid,p,0,3.82,2.64,14.52,.62,5.38,blue);
      box(b.solid,p,0,4.43,2.66,14.49,.12,5.32,top(b,steel));
      for(const d of [-1,1]){
        box(b.solid,p,d*(r-.48),.05,1.29,1.14,10.49,2.78,blue);
        box(b.solid,p,d*6.14,0,4.58,.53,4,.53,white);
      }
      const pt=(j,rad,z)=>at(p,rad*Math.cos(j*PI/24),10.39+rad*.895*Math.sin(j*PI/24),-z);
      for(let i=0;i<24;i++){
        b.glass.tri(pt(i,5.96,2.18),pt(i+1,5.96,2.18),at(p,0,10.39,-2.18),
          0x426986,undefined,[-p.fx,0,-p.fz]);
        b.solid.quad(pt(i,5.84,2.72),pt(i,7,2.72),pt(i+1,7,2.72),pt(i+1,5.84,2.72),blue);
        b.solid.quad(pt(i,7,2.72),pt(i,7,-.05),pt(i+1,7,-.05),pt(i+1,7,2.72),top(b,azure));
        b.metal.rod(pt(i,6.97,2.79),pt(i+1,6.97,2.79),.088,white);
      }
      label(b,p,0,12.83,2.83,10.55,1.67,'БАЙКАЛЬСКИЙ');
      label(b,p,0,11.27,2.83,11.62,1.26,'ТОРГОВЫЙ ДОМ');
    }else if(w>19&&Math.cos(p.h)<-.48){
      label(b,p,0,4.64,.956,Math.min(w-2,24),1.25,'БАЙКАЛЬСКИЙ ТОРГОВЫЙ ДОМ');
    }
  });
}

function flats(b,id,symbol){
  const random=rng(id);
  const brick=symbol?0x5a443b:0x59423b;
  const floors=symbol?10:9,H=floors*3.1+.8;
  shell(b,plans[id],H,brick,(p,w)=>{
    if(w<3.2)return;
    const front=Math.cos(p.h)<-.12||Math.sin(p.h)>.75;
    const n=Math.max(1,Math.round(w/3.45)),step=w/n;
    const number=id===1087524797&&w>36&&w<37;
    if(!symbol)rect(b.solid,p,0,H-6.69,.048,w,6.69,0xbca789);
    for(let i=0;i<n;i++){
      const x=(i+.5)*step-w/2;
      const bay=front&&w>10&&(symbol?[0,1,5].includes(i%7):i%6===1);
      const bright=symbol&&((i+1)%7<3);
      if(bright)rect(b.solid,p,x,.49,.064,step,H-.49,(i+1)%7===2?0xc2b7a4:cream);
      if(bay){
        const bw=Math.min(3.12,step-.12);
        box(b.solid,p,x,.41,.482,bw,H-.42,1.067,symbol?0xdfd7c6:0x7d6859);
        b.solid.contact?.box(...at(p,x,.41,-.482),p.h,bw,1.067,Math.min(2,H-.42),'bay-window');
        for(let j=0;j<floors;j++){
          pane(b,p,x,.58+3.1*j,1.041,bw-.186,2.89,12+Math.floor(random()*4));
          rect(b.metal,p,x,.55+3.1*j,1.066,bw-.07,.122,symbol?white:night);
        }
        box(b.metal,p,x,H-.21,.73,bw+.12,.26,.92,top(b,steel));
      }else{
        const narrow=(i+1)%4===0;
        const ww=Math.min(narrow?1.26:1.88,step-.45);
        for(let j=0;j<floors;j++){
          if(number&&i===0&&j>=floors-2)continue;
          const dy=1.28+3.10*j;
          rect(b.solid,p,x,dy-.1,.108,ww+.2,1.956,bright?0xb7ad9e:0x403939);
          pane(b,p,x,dy,.145,ww,1.788,(symbol?4:8)+Math.floor(random()*4));
          if(front)rect(b.metal,p,x,dy-.07,.165,ww+.178,.12,bright?white:aluminium);
        }
      }
    }
    if(!front)return;
    box(b.metal,p,0,H-.53,.139,w+.14,.226,.337,top(b,steel));
    if(number){
      const x=-w/2+step*.5;
      box(b.solid,p,x,H-4.81,.152,2.94,1.79,.16,brick);
      label(b,p,x,H-3.917,.27,2.61,1.297,'422','#f6e5c7',256)
    }
  });
}

let translucent;
function crossing(b){
  // OSM 1443699511. Both flights descend toward Listvyanka. Shift the
  // right stair 2.3 m inland so it clears the existing bus-stop canopy.
  const p=b.world.route.at(10516.63),left=-24.49,right=12.4,L=right-left;
  const mid=(left+right)/2,deck=6.48,steelBlue=0x6a808b,rust=0x89593c;
  const shell=new Batch(),span=1.34,Y=deck+2.35;
  // 30 m clear module, 2.25 m walkable width between railings.
  box(b.solid,p,mid,deck-.66,0,L+2.97,.56,2.72,0xcacdd0);
  box(b.solid,p,mid,deck-.13,0,L+2.97,.14,2.58,0x70757a);
  for(const d of [-23.55,6.45,right]){
    box(b.concrete,p,d,-1.34,0,1.56,1.85,2.52,0xc7c8c1);
    b.solid.contact?.box(...at(p,d,-1.34,0),p.h,1.56,2.52,1.85,'passage-plinth');
    for(const z of [-.79,.79]){
      box(b.solid,p,d,.51,z,.73,deck-1.6,.72,0xe6e1d8);
      box(b.solid,p,d,4.75,z,1.03,1.01,1.04,0xd7d8d1);
    }
    box(b.solid,p,d,deck-1.04,0,2.38,.47,2.74,white);
    box(b.metal,p,d,deck-1.11,0,2.38,.13,2.7,steelBlue);
  }
  for(const a of [-1,1]){
    const z=a*1.211;
    const start=left-1.41,end=right+1.41;
    for(const h of [deck-.58,deck-.14,deck+1.1,Y-.16])
      box(b.metal,p,mid,h,z,end-start,.131,.173,steelBlue);
    const count=26;
    for(let i=0;i<=count;i++){
      const x=mix(start,end,i/count),next=mix(start,end,(i+1)/count);
      if(a<0&&(x>right-1.49||x<left+1.49))continue;
      box(b.metal,p,x,deck,-z,.074,2.38,.115,aluminium);
      if(i===count||a<0&&next>right-1.49)continue;
      shell.quad(at(p,x,deck,-z),at(p,next,deck,-z),at(p,next,Y,-z),at(p,x,Y,-z),0x51d4dd);
      b.metal.rod(at(p,x,deck+.11,-z),at(p,next,deck+1.16,-z),.043,steelBlue,5);
      b.metal.rod(at(p,x,deck+1.16,-z),at(p,next,deck+.11,-z),.043,steelBlue,5);
    }
  }
  const cap=(u,x)=>at(p,x,Y-.12+Math.sin(u*PI/16)*.79,span*Math.cos(u*PI/16));
  for(let i=0;i<8;i++){
    const d=mix(left,right,(i+.5)/8);
    box(b.metal,p,d,Y+.15,0,1.34,.14,.23,steelBlue);
    box(b.solid,p,d,Y+.12,0,1.14,.051,.172,0xe4f0e2);
  }
  for(let i=0;i<16;i++){
    const a=left-1.61,d=right+1.61;
    b.metal.quad(cap(i,a),cap(i+1,a),cap(i+1,d),cap(i,d),top(b,0x899aa6));
    for(let j=0;j<=18;j++){
      const x=mix(a,d,j/18);
      b.metal.rod(cap(i,x),cap(i+1,x),.047,steel,4)
    }
  }
  for(const d of [left,right]){
    const t=at(p,d,0,15.46),floor=level(b.world,t[0],t[2])-p.y+.13;
    const steps=38,fall=(deck-floor)/steps,run=.334;
    const step=i=>1.21+i*run+(i>=19?1.54:0);
    const a0=step(0),a1=a0+19*run,a2=a1+1.54,a3=a2+19*run,landing=deck-19*fall;
    const flights=[[a0,a1,deck,landing],[a1,a2,landing,landing],[a2,a3,landing,floor]];
    for(const [s0,s1,y0,y1] of flights){
      const arc=(s,y,i)=>at(p,d+1.336*Math.cos(i*PI/12),y+2.23+.6*Math.sin(i*PI/12),s);
      const frame=(k,i)=>arc(mix(s0,s1,k),mix(y0,y1,k),i);
      for(let i=0;i<12;i++){
        b.metal.quad(frame(0,i),frame(1,i),frame(1,i+1),frame(0,i+1),top(b,0x8e9ba3));
        const n=Math.ceil((s1-s0)/2.23);
        for(let j=0;j<n;j++)
          b.metal.rod(frame(j/n,i),frame(j/n,i+1),.049,steelBlue,4);
      }
    }
    for(let i=0;i<steps;i++){
      const x=step(i),y=deck-(i+1)*fall;
      box(b.solid,p,d,y-.245,-x-run/2,2.32,.24,run+.009,0x9d8c78);
      b.solid.contact?.stepTop(b.solid);
      box(b.metal,p,d,y-.056,-x-.047,2.32,.054,.094,0xd8c6a9);
      if(i===18)box(b.solid,p,d,y-.245,-(x+run+.77),2.32,.24,1.54,0x957457);
      if(i===18)b.solid.contact?.stepTop(b.solid);
    }
    box(b.concrete,p,d,floor-.825,-15.8,2.9,.8,1.82,0xbeb9b1);
    b.solid.contact?.stepTop(b.concrete);
    for(const a of [-1,1]){
      const x=d+a*1.174;
      const flight=(s0,s1,y0,y1)=>{
        const wall=(dy0,dy1,depth,col)=>b.metal.quad(at(p,x+depth,y0+dy0,s0),
          at(p,x+depth,y1+dy0,s1),at(p,x+depth,y1+dy1,s1),at(p,x+depth,y0+dy1,s0),col);
        wall(-.53,.1,0,rust);wall(.23,.88,0,0x825239);
        shell.quad(at(p,x,y0+.95,s0),at(p,x,y1+.95,s1),
          at(p,x,y1+2.36,s1),at(p,x,y0+2.36,s0),0x6da9ab);
        const n=Math.max(1,Math.ceil((s1-s0)/.79));
        for(let i=0;i<=n;i++){
          const s=mix(s0,s1,i/n),y=mix(y0,y1,i/n);
          box(b.metal,p,x,y-.48,-s,.083,i%3===0||i===n?2.96:1.64,.083,0x653c2d);
        }
        for(const y of [.09,.93,1.13])b.metal.rod(at(p,x,y0+y,s0),at(p,x,y1+y,s1),.061,0x684d41);
      };
      for(const path of flights)flight(...path);
      box(b.metal,p,x,floor-.48,-(a1+.77),.28,landing-floor+.21,.32,rust);
      box(b.metal,p,x,deck,-1.21,.13,2.29,.13,steelBlue);
      if(Math.sign(d)===a){
        box(b.metal,p,x,deck+2.17,-.01,.13,.13,2.61,steelBlue);
        box(b.solid,p,x,deck,-.01,.17,.89,2.62,0x9ba7ae);
        shell.quad(at(p,x,deck+.9,-1.21),at(p,x,deck+.9,1.21),at(p,x,Y,1.21),at(p,x,Y,-1.21),0x70c2cb)
      }
    }
  }
  if(!translucent)translucent=new T.MeshStandardMaterial({vertexColors:true,transparent:true,
    opacity:.53,metalness:.23,roughness:.27,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
  shell.emit(b.group,translucent,false,false)
}

// Sector, footprint, storeys, street type, wall tint, fascia and optional
// place name. Most roadside shops have service doors and exposed panel joints.
const tract=[
  [43,769574773,2,'showroom',0x454c50,0x9f542a,'МОТОСАЛОН'],
  [43,449516097,1,'service',0x9ea5a8,0x206288,'АВТОРОБОТ'],
  [44,1453024498,2,'showroom',0xa2a9ab,0x4a565f],
  [44,449516102,2,'office',0xe8e2d5,0x67564d],
  [44,449516099,3,'hotel',0xd1bb97,0x723e2a],
  [44,449516100,3,'shop',0xe4dbcd,0x4e798a,'СВЕТЛЫЙ УГОЛ'],
  [44,449516101,1,'store',0xc6b798,0x496a46],
  [44,1484958306,1,'store',0xc49772,0x883b32],
  [47,1344335382,3,'aura',0x4b565f,0x282f38,'AURA'],
  [49,769565379,1,'service',0x939b9e,0x345665],
  [49,769565357,5,'peking',0xa4372b,0x813126,'ПЕКИН'],
  [49,769565347,3,'centre',0xe8d8b8,0x90372b,'ТЦ БАЙКАЛ'],
  [50,769565448,2,'store',0xc9d2d3,0x5d635f],
  [50,769565385,2,'office',0xb7af9e,0x494647],
  [51,769565344,2,'shop',0x929697,0x7d4230],
  [53,769565392,1,'market',0xb8b8b2,0x426151,'РЫНОК БАЙКАЛ'],
  [53,769565421,2,'shop',0xe6d7c6,0x7f453c],
  [53,769565418,1,'market',0xc3b7a3,0x543a32],
  [53,769565419,1,'service',0xb9c0c4,0x495767],
  [53,1366226416,2,'office',0xdbd8d1,0x677983]
];

// Kuznetsovoy 14. The road sees shops and one tall row of arches.
// Keep the original overall wall height and the ground-level contacts.
function marketArch(b,p,x,step,i){
  const w=step-.93,h=5.28,y=5.41,spring=y+h-w*.5;
  rect(b.solid,p,x,y-.16,.062,w+.32,h+.32,cream);
  pane(b,p,x,y,.088,w,h,i%4,0xc0d0dc);
  rect(b.metal,p,x,y,.106,.08,h,aluminium);
  rect(b.metal,p,x,spring,.106,w,.083,aluminium);
  // Clip the two corners of the shared glass atlas with a masonry reveal.
  const cap=t=>at(p,x+w*.5*Math.sin(t),spring+w*.5*Math.cos(t),-.132);
  for(let k=-4;k<4;k++){
    const a=cap(k*Math.PI/8),c=cap((k+1)*Math.PI/8);
    b.solid.quad(a,c,[c[0],p.y+y+h+.17,c[2]],[a[0],p.y+y+h+.17,a[2]],cream)
  }
  rect(b.solid,p,x,y-.24,.135,w+.5,.18,cream)
}

function marketRoof(b,plan,y,wall){
  const [a,c,e,d]=plan,tile=top(b,0xa3372a);
  const point=(u,v,h)=>[
    mix(mix(a[0],c[0],u),mix(d[0],e[0],u),v),y+h,
    mix(mix(a[1],c[1],u),mix(d[1],e[1],u),v)
  ];
  // Two long gabled wings and a steeper central cap. All eaves stay on plan.
  const slopes=(u,v,h)=>{
    const l=point(u,0,0),r=point(v,0,0),L=point(u,1,0),R=point(v,1,0);
    const m=point(u,.5,h),n=point(v,.5,h);
    b.metal.quad(l,m,n,r,tile);
    b.metal.quad(R,n,m,L,tile);
    return [[l,m,L],[r,n,R]]
  };
  const [west,left]=slopes(0,.41,4.35),[right,east]=slopes(.59,1,4.35);
  const [peakL,peakR]=slopes(.485,.515,12.6);
  const face=(l,m,r,color)=>{
    const n=T.Triangle.getNormal(new T.Vector3(...l),new T.Vector3(...m),new T.Vector3(...r),new T.Vector3());
    b.solid.tri(l,m,r,color,undefined,n.toArray())
  };
  for(const [w,t] of [[left,peakL],[peakR,right]]){
    face(w[0],w[1],t[1],tile);face(w[0],t[1],t[0],tile);
    face(t[2],t[1],w[1],tile);face(t[2],w[1],w[2],tile)
  }
  face(west[2],west[1],west[0],wall);
  face(east[0],east[1],east[2],wall)
}

function storefront(b,p,x,w,y,shade){
  const n=Math.max(2,Math.ceil(w/1.53));
  rect(b.solid,p,x,y-.045,.062,w+.12,2.973,night);
  ribbon(b,p,x,y,.113,w,2.835,n,shade);
  for(let i=0;i<n;i++)box(b.metal,p,x+(i/n-.5)*w,y,.142,.054,2.85,.109,aluminium);
}

function portal(b,p,x,width,tint,h){
  tractEntrance(b.solid,p,x,width);
  box(b.metal,p,x,h,.99,width+.49,.18,2.12,tint);
  box(b.solid,p,x,h+.19,.99,width+.49,.06,2.14,top(b,steel));
  for(const a of [-1,1]){
    box(b.metal,p,x+a*(width/2-.16),0,1.7,.139,h,.139,tint);
    box(b.metal,p,x+a*.127,1.1,.221,.042,.5,.116,aluminium);
  }
}

// Kuznetsovoy 11. Four estimated window rows over the existing storefront.
// The deck joint keeps the original ground-level walls and column contacts.
function peking(b,plan,floors,wall,trim,sign){
  const joint=9.995,storey=3.08,H=4.04+(floors-1)*storey+1.54;
  const band=0xebd2a7,gold=0xe0b05f,ivory=0xfff8ea;
  const base=shell(b,plan,joint,wall,(p,w)=>{
    const front=Math.cos(p.h)<-.68,side=Math.sin(p.h)>.68;
    const n=Math.max(1,Math.round(w/3.81)),step=w/n;
    rect(b.solid,p,0,joint,0,w,H-joint,wall,undefined,.8);
    // Keep the original display bays, entrance, and parking-side piers.
    if(front||side){
      for(let i=0;i<n;i++){
        const x=(i+.5)*step-w/2;
        storefront(b,p,x,step-.263,.42,i%3===1?0xb7cdce:0xe9eff1);
        box(b.solid,p,x-step*.5,0,.235,.268,joint-1.49,.47,trim)
      }
    }
    const main=front&&w>27;
    if(main){
      const w0=Math.min(9.35,w*.6);
      box(b.solid,p,0,.04,.32,w0,3.16,.671,trim);
      b.solid.contact?.box(...at(p,0,.04,-.32),p.h,w0,.671,2,'shop-door');
      ribbon(b,p,0,.21,.671,w0-.35,2.743,Math.round(w0/1.25));
      portal(b,p,0,w0+.34,band,3.26);
      // Shallow arch above the existing canopy, inside its outer edge.
      const radius=w0*.5+.14;
      const lip=t=>at(p,t*radius,3.56+.66*(1-t*t),-2.045);
      for(let i=0;i<10;i++){
        const a=i/5-1,c=(i+1)/5-1;
        b.solid.quad(at(p,a*radius,3.46,-2.045),at(p,c*radius,3.46,-2.045),lip(c),lip(a),band)
      }
    }
    for(let j=0;j<floors-1;j++){
      const y=4.04+j*storey;
      box(b.solid,p,0,y-.33,.088,w+.04,.337,.27,band);
      if(!front&&!side)continue;
      for(let i=0;i<n;i++){
        const x=step*(i+.5)-w*.5,span=Math.min(2.04,step-.6);
        rect(b.solid,p,x,y+.367,.056,span,1.97,ivory);
        pane(b,p,x,y+.475,.086,span-.218,1.745,4+(i+j)%4,0xc3d3de);
        rect(b.metal,p,x,y+.475,.111,.063,1.745,ivory);
        rect(b.solid,p,x,y+.31,.122,span+.11,.104,band)
      }
    }
    box(b.solid,p,0,H-1.64,.106,w+.06,.273,.342,band);
    rect(b.solid,p,0,H-1.36,.063,w,1.23,trim);
    for(const dy of [-1.29,-.267])rect(b.metal,p,0,H+dy,.108,w,.083,gold);
    if(front||side){
      // A simple original stepped border, leaving the central name clear.
      for(let i=0;i<n;i++){
        const x=step*(i+.5)-w*.5;
        if(main&&Math.abs(x)<6.2)continue;
        rect(b.metal,p,x,H-.914,.119,step*.73,.135,gold);
        rect(b.metal,p,x,H-.779,.119,step*.32,.252,gold)
      }
    }
    if(main)label(b,p,0,H-.746,.31,8.6,1.27,sign,'#f1c265',768);
    box(b.metal,p,0,H-.121,.106,w+.09,.167,.41,top(b,trim))
  });
  // The rear is recessed. Stop both hips inside their respective wings.
  const e=plan.map(([x,z])=>[x,base+H,z]);
  const ridge=t=>[mix(e[7][0],e[6][0],t)-1.977,base+H+3.46,mix(e[7][2],e[6][2],t)+6.506];
  const l=ridge(.18),r=ridge(.82),tile=top(b,0xa93429);
  const slope=(a,c,d)=>{
    const n=normal(a,c,d);
    b.metal.tri(a,c,d,tile,undefined,n[1]<0?n.map(v=>-v):n)
  };
  slope(e[7],e[0],l);slope(e[0],e[1],l);slope(e[1],e[2],l);
  slope(e[2],e[3],r);slope(e[2],r,l);slope(e[3],e[4],r);
  slope(e[4],e[5],r);slope(e[5],e[6],r);
  slope(e[6],e[7],l);slope(e[6],l,r)
}

function commercial(b,row){
  const [,id,floors,kind,wall,trim,sign]=row,plan=plans[id];
  if(id===769565357)return peking(b,plan,floors,wall,trim,sign);
  const service=kind==='service',aura=kind==='aura',market=kind==='market';
  const big=kind==='centre'||kind==='restaurant'||aura;
  const baikal=id===769565347;
  const hotel=kind==='hotel',office=kind==='office',glass=aura||kind==='showroom';
  const storey=service?4.42:hotel?3.13:market?3.25:big?4.24:3.58;
  const H=floors*storey+(sign?1.515:.69);
  if(id===769565344)return knightsCourt(b,plan,H);
  const height=shell(b,plan,H,wall,(p,w)=>{
    if(w<2.78)return;
    const facing=Math.cos(p.h)<-.68;
    const side=Math.sin(p.h)>.68;
    const main=facing&&w>(id===449516100?11:big?27:market?36:service?13:14);
    const n=Math.max(1,Math.round(w/(service?5.3:market?4.65:3.81)));
    const step=w/n;
    box(b.solid,p,0,H-(sign?1.62:.69),.096,w+.07,sign?1.487:.54,.26,trim);
    if(!facing&&!side){
      for(let j=1;j<floors;j++)rect(b.solid,p,0,j*storey,.04,w,.14,steel);
      return;
    }
    const ledge=market||kind==='restaurant';
    for(let i=0;i<n;i++){
      const x=(i+.5)*step-w/2;
      if(service){
        if(!facing||i%5===4){
          ribbon(b,p,x,2.39,.074,step*.78,1.073,3,0xb7d2e3);
        }else{
          rect(b.solid,p,x,.104,.074,step-.35,3.892,0x535f64);
          rect(b.solid,p,x,.152,.106,step-.57,3.67,i%3===0?0x777e82:0x9ca3a7);
          for(let k=1;k<11;k++)rect(b.metal,p,x,.17+k*.33,.132,step-.64,.037,0x525d65);
          ribbon(b,p,x,1.63,.163,step-.67,.62,4,0xa0b8c5);
        }
      }else if(hotel||office){
        for(let j=0;j<floors;j++){
          const y=.95+j*storey;
          rect(b.solid,p,x,y-.1,.059,step*.65,2.02,cream);
          pane(b,p,x,y,.106,step*.59,1.83,(office?8:4)+i%4);
          rect(b.metal,p,x,y-.12,.155,step*.7,.115,aluminium);
        }
      }else if(glass){
        for(let j=0;j<floors;j++){
          ribbon(b,p,x,.19+j*storey,.095,step,storey-.32,3,aura?0xa9d2db:0xb1c3d7);
          rect(b.metal,p,x,j*storey,.147,step,.2,trim);
        }
        box(b.metal,p,x-step*.5,0,.187,.241,H-1.42,.315,trim);
      }else{
        storefront(b,p,x,step-.263,.42,i%3===1?0xb7cdce:0xe9eff1);
        if(baikal)marketArch(b,p,x,step,i);
        else for(let j=1;j<floors;j++){
          const y=j*storey+.53;
          if(i%5!==4||big)ribbon(b,p,x,y,.087,step-.282,storey-1.22,2);
          box(b.metal,p,x,y-.39,.152,step,.25,.35,trim);
        }
      }
      if(ledge||big&&i%3===0)
        box(b.solid,p,x-step*.5,0,.235,.268,H-1.49,.47,trim);
      if(market){
        const color=[trim,0x8c5636,0x9f774b,0x8e463a,0x396581][i%5];
        box(b.solid,p,x,2.84,.22,step-.086,.47,.29,color);
        box(b.metal,p,x,2.79,1.08,step,.079,2.26,top(b,trim));
        box(b.metal,p,x-step*.5,.04,2.11,.119,2.79,.119,trim);
      }
    }
    if(main){
      if(!service&&!market){
        const w0=Math.min(big?9.35:5.07,w*.6);
        box(b.solid,p,0,.04,.32,w0,3.16,.671,trim);
        b.solid.contact?.box(...at(p,0,.04,-.32),p.h,w0,.671,2,'shop-door');
        ribbon(b,p,0,.21,.671,w0-.35,2.743,Math.round(w0/1.25));
        portal(b,p,0,w0+.34,trim,3.26);
      }
      if(sign){
        const width=Math.min(w-.9,Math.max(7.7,sign.length*1.72));
        if(kind==='centre'||aura){
          box(b.solid,p,0,H-1.85,.36,width+2.53,2.41,.664,trim);
          label(b,p,0,H-.66,.735,width,1.99,sign,'#f8f6f1',512);
        }else label(b,p,0,H-.836,.31,width,1.391,sign,kind==='restaurant'?'#f5d485':'#f3f6f0',768);
      }
    }
    if(kind==='restaurant'){
      const y=H-.28;
      b.metal.quad(at(p,-w*.5,y,-1.16),at(p,w*.5,y,-1.16),at(p,w*.5,y+1.23,1.24),
        at(p,-w*.5,y+1.23,1.24),top(b,trim));
    }
  });
 if(id===769565448){
  // Melnik, 11B. Estimated rooftop silhouette inside the mapped shell.
  // Emit faces only: the existing house owns its complete ground contact.
  const [a,v]=plan.map(([x,z])=>[x,height+H,z]),dx=v[0]-a[0],dz=v[2]-a[2],len=Math.hypot(dx,dz);
  const cx=a[0]+(9*dx-3.65*dz)/len,cz=a[2]+(9*dz+3.65*dx)/len;
  const u=Math.cos(-.54),w=Math.sin(-.54);
  const P=(x,y,z)=>[cx+u*x-w*z,a[1]+y,cz+w*x+u*z];
  const drum=(i,y,r)=>P(r*Math.cos(i*Math.PI/6),y,r*Math.sin(i*Math.PI/6));
  for(let i=0;i<12;i++){
   b.solid.quad(drum(i,-.12,2.1),drum(i,4.7,1.98),drum(i+1,4.7,1.98),drum(i+1,-.12,2.1),0xf3efe4);
   b.solid.quad(drum(i,4.7,1.98),drum(i,4.84,2.04),drum(i+1,4.84,2.04),drum(i+1,4.7,1.98),0xe0dcd2)
  }
  const cap=[[-2.15,-2.15],[-2.15,2.15],[2.15,2.15],[2.15,-2.15]].map(([x,z])=>P(x,4.84,z));
  b.solid.quad(...cap.slice().reverse(),0x733727);
  const peak=P(0,6.65,0);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   b.solid.tri(cap[i],cap[j],peak,0xa53325,undefined,[[-u*.644,.765,-w*.644],[-w*.644,.765,u*.644],[u*.644,.765,w*.644],[w*.644,.765,-u*.644]][i]);
   const angle=Math.PI*(.25+i*.5),c=Math.cos(angle),s=Math.sin(angle);
   const vane=(r,t,z)=>P(r*c-t*s,2.72+r*s+t*c,z);
   const edge=z=>[[0,-.074],[3.3,-.155],[3.3,.155],[0,.074]].map(([r,t])=>vane(r,t,z));
   const f=edge(-2.39),back=edge(-2.26),ink=0x221f1c;
   b.solid.quad(...f.slice().reverse(),ink);
   b.solid.quad(...back,ink);
   for(let k=0;k<3;k++){
    b.solid.quad(f[k],f[k+1],back[k+1],back[k],ink)
   }
  }
  const hub=(i,z)=>P(.23*Math.cos(i*Math.PI/4),2.72+.23*Math.sin(i*Math.PI/4),z);
  for(let i=0;i<8;i++){
   b.solid.quad(hub(i,-2.46),hub(i+1,-2.46),hub(i+1,-1.89),hub(i,-1.89),0x302a25);
   b.solid.tri(hub(i+1,-2.46),hub(i,-2.46),P(0,2.72,-2.46),0x302a25,undefined,[w,0,-u])
  }
 }
  if(hotel){
    const [a,c,e,d]=plan;
    const point=(u,v)=>{
      const x=mix(mix(a[0],c[0],u),mix(d[0],e[0],u),v);
      const z=mix(mix(a[1],c[1],u),mix(d[1],e[1],u),v);
      return [x,height+H+.12,z];
    };
    const p0=point(-.019,-.029),p1=point(1.019,-.029),p2=point(1.019,1.029),p3=point(-.019,1.029);
    const r0=point(.21,.5),r1=point(.79,.5);r0[1]+=2.14;r1[1]+=2.14;
    const roof=top(b,trim);
    b.metal.quad(p0,r0,r1,p1,roof);b.metal.quad(p2,r1,r0,p3,roof);
    b.metal.tri(p0,p3,r0,roof);b.metal.tri(p1,r1,p2,roof);
  }
  if(baikal)return marketRoof(b,plan,height+H,wall);
  // Small rooftop cabinets and vent caps break up an otherwise flat skyline.
  if(floors>1&&!hotel){
    const x=plan.reduce((s,v)=>s+v[0],0)/plan.length;
    const z=plan.reduce((s,v)=>s+v[1],0)/plan.length;
    const p=axis(x,height+H,z,.246);
    for(const d of [-1,1]){
      box(b.metal,p,d*1.96,0,0,2.51,.882,1.57,0x929a9e);
      box(b.solid,p,d*1.96,.882,0,2.631,.114,1.71,top(b,0x53585a));
      rect(b.metal,p,d*1.96,.112,.802,2.12,.568,night);
    }
  }
}

// [road station, signed offset, bays, perpendicular, OSM id, show sign].
// The first rows use existing OSM lots. The second group adds short
// forecourts next to shops whose individual bays have not been mapped.
// Earthworks level a developed plot. Preserve the underlying DEM slope,
// removing just the short-wavelength noise that breaks up open grass.
const aprons=[
  [10847,11281,7,96],[11810,11892,37,96],
  [12255,12799,7,91],[13214,13491,18,89]
];
export function forecourtNoise(s,d){
  if(d<3||d>112||s<10827||s>13511)return 1;
  for(const [a,b,l,h] of aprons){
    if(s<a-20||s>b+20)continue;
    return 1-.982*smooth(s,a-20,a)*(1-smooth(s,b,b+20))*
      smooth(d,l-4,l)*(1-smooth(d,h,h+16));
  }
  return 1
}
export const outerParking=[
  [9087,-39.5,6,1,262232925],
  [9115,-36.5,5,1,262232925,false],
  [9169,-43.5,5,1,262232926,false],
  [9241,38.5,4,1,377481029,false],
  [9273,35.5,6,1,377481029,false],
  [9289,48.5,5,1,377481029,false],
  [12434,13.5,5,1,769565356],
  [12458,13.5,5,1,769565356,false],
  [12486,13.5,7,1,769565356,false],
  [12514,13.5,4,1,769565356,false],
  [12542,12.4,3,0,769565356,false]
];
export const shopParking=[
  [11097,13.5,4,1,449516102],
  [11156,13.6,5,1,449516099,false],
  [11221,35,5,1,449516100,false],
  [11843,54,7,1,1344335382],
  [12346,33,6,1,769565357],
  [12687,22,6,1,769565385],
  [12755,13.5,4,1,769565344,false],
  [13248,32,3,0,769565392,false],
  [13385,30,3,0,769565421,false]
];
// Paved aisles join the small forecourts to the existing service roads
// at 11194, 11881, 12318, 12718 and 13344. Keep clear of the main verge.
const aisles=[
  [11084,11194,6.65,10.36,6.65,10.36],
  [11086,11129,10.36,20.78,10.36,21.64],
  [11142,11178,10.36,22.26,10.36,22.79],
  [11194,11246,27.17,34.21,30.29,36.57],
  [11211,11247,34.25,44.88,36.56,44.71],
  [11826,11868,47.02,61.93,45.13,61.28],
  [12324,12380,18.64,41.23,19.74,42.59],
  [12662,12724,14.58,20.21,14.76,20.5],
  [12673,12708,20.18,30.33,20.15,31.04],
  [12721,12773,7.21,11.06,7.24,11.05],
  [12745,12770,11.06,20.88,11.04,21.61],
  [13225,13308,25.09,36.51,25.12,31.62],
  [13375,13396,24.15,33.6,25.65,33.67]
];
function aisle(part,row){
  const [s0,s1,l0,r0,l1,r1]=row;
  const {world}=part;
  const n=Math.ceil((s1-s0)/2.75);
  const m=Math.ceil(Math.max(r0-l0,r1-l1)/2.8);
  const pt=(i,j)=>{
    const u=i/n,v=j/m;
    const s=mix(s0,s1,u),d=mix(mix(l0,l1,u),mix(r0,r1,u),v);
    const {x,z}=world.route.at(s,d);
    return [x,level(world,x,z)+.02,z]
  };
  const rim=(a,b)=>{
    const lower=([x,y,z])=>[x,y-.68,z];
    part.concrete.quad(lower(a),lower(b),b,a,0x737573);
  };
  const sx=(r0-l0)/(m*6.4),sy=(s1-s0)/(n*6.4);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const a=pt(i,j),b=pt(i,j+1),c=pt(i+1,j+1),d=pt(i+1,j);
    part.road.quad(a,b,c,d,part.winter?0xf6f7fa:0xbcbebc,
      [j*sx,i*sy,(j+1)*sx,(i+1)*sy],[0,1,0]);
    if(!j)rim(a,d);
    if(j===m-1)rim(c,b);
    if(!i)rim(b,a);
    if(i===n-1)rim(d,c);
  }
}
// 11V, Rytsarskiy Dvor. Reuse the two mapped shop thresholds and stairs.
// Tower proportions and the plain shield are approximations, not a copied crest.
function knightsCourt(b,plan,H){
  const stone=0xc9a677,light=0xe0c598,shade=0x9f7952,iron=0x322c27;
  shell(b,plan,H,stone,(p,w)=>{
    // The short recessed return is not an entrance. The two long road faces
    // are plan[8..9] and plan[10..11], in the shell's clockwise iteration.
    const facing=Math.cos(p.h)<-.68,side=Math.sin(p.h)>.68;
    const n=Math.max(1,Math.round(w/3.81)),step=w/n;
    const door=facing&&w>14;
    const front=door&&p.z<(plan[9][1]+plan[10][1])/2;
    rect(b.solid,p,0,H-.42,.035,w,.27,shade);
    rect(b.solid,p,0,.49,.086,w,.26,light);
    // Keep the original ground-floor panels as stone facing. These faces
    // also define the narrow contact strip in terrain-contact.js.
    if(facing||side){
      for(let i=0;i<n;i++)rect(b.solid,p,(i+.5)*step-w/2,.42-.045,.062,step-.263+.12,2.973,i%2?stone:0xc2a070)
    }
    if(!front){
      if(facing||side){
        for(let i=0;i<n;i++){
          const x=(i+.5)*step-w/2;
          for(let j=0;j<2;j++){
            if(!j&&door&&Math.abs(x)<3.15)continue;
            const y=1.04+j*3.58;
            rect(b.metal,p,x,y-.11,.082,step*.53,2.13,light);
            pane(b,p,x,y,.095,step*.47,1.91,(i+4*j)%12)
          }
        }
      }
      if(!door)return
    }
    const width=5.07;
    box(b.solid,p,0,.04,.32,width,3.16,.671,shade);
    b.solid.contact?.box(...at(p,0,.04,-.32),p.h,width,.671,2,'shop-door');
    if(!front){
      ribbon(b,p,0,.21,.671,width-.35,2.743,4);
      portal(b,p,0,width+.34,shade,3.26);
      return
    }
    tractEntrance(b.solid,p,0,width+.34);
    const spring=3.26,span=2.32,outer=2.78;
    for(const s of [-1,1]){
      box(b.metal,p,s*((width+.34)/2-.16),0,1.7,.139,spring,.139,shade);
      rect(b.solid,p,s*2.52,.38,.68,.39,spring-.38,light)
    }
    // Closed portcullis. Keep the existing door collider and landing clear.
    rect(b.metal,p,0,.16,.68,2*span,spring-.16,iron);
    const arc=(t,r,z)=>at(p,r*Math.cos(t),spring+r*Math.sin(t),-z);
    for(let i=0;i<13;i++){
      const a=i*PI/13,c=(i+1)*PI/13;
      b.solid.tri(at(p,0,spring,-.68),arc(a,span,.68),arc(c,span,.68),iron,undefined,[-p.fx,0,-p.fz]);
      b.solid.quad(arc(a,span,1.8),arc(a,outer,1.8),arc(c,outer,1.8),arc(c,span,1.8),i%2?stone:light);
      b.solid.quad(arc(a,span,.03),arc(a,span,1.8),arc(c,span,1.8),arc(c,span,.03),shade);
      b.solid.quad(arc(a,outer,1.8),arc(a,outer,.03),arc(c,outer,.03),arc(c,outer,1.8),stone)
    }
    for(let i=-5;i<=5;i++){
      const x=i*.422;
      rect(b.metal,p,x,.23,.704,.083,spring-.23+Math.sqrt(span*span-x*x)-.1,0x806951)
    }
    for(let y=.74;y<spring+span;y+=.74){
      const half=Math.sqrt(span*span-Math.max(0,y-spring)**2);
      rect(b.metal,p,0,y,.728,2*half-.09,.084,0x917456)
    }
    rect(b.solid,p,0,6.17,.12,8.52,1.37,0x633827);
    b.solid.tri(at(p,-1,6.17,-.12),at(p,0,5.75,-.12),at(p,1,6.17,-.12),0x633827,undefined,[-p.fx,0,-p.fz]);
    label(b,p,0,6.86,.165,8.16,1.09,'РЫЦАРСКИЙ ДВОР','#ffe3aa',512);
    for(const s of [-1,1]){
      const x=s*(w/2-2.27),z=2.31;
      const ring=(i,y,r)=>at(p,x+r*Math.cos(i*PI/6),H+y,z-r*Math.sin(i*PI/6));
      const peak=at(p,x,H+6.34,z);
      for(let i=0;i<12;i++){
        const a=i*PI/6+PI/12,dx=Math.cos(a),dz=Math.sin(a);
        for(let j=0;j<4;j++){
          const low=-.08+j*.6925,high=low+.6925;
          b.solid.quad(ring(i,low,1.89),ring(i,high,1.89),ring(i+1,high,1.89),ring(i+1,low,1.89),
            (i+j)%3?stone:0xc2a070,undefined,null,.94)
        }
        b.solid.quad(ring(i,2.69,1.89),ring(i,3,2.15),ring(i+1,3,2.15),ring(i+1,2.69,1.89),light);
        b.solid.tri(ring(i,3,2.15),peak,ring(i+1,3,2.15),0x564744,undefined,
          [.85*(p.rx*dx-p.fx*dz),.528,.85*(p.rz*dx-p.fz*dz)])
      }
    }
  })
}

function parking(part,i){
  const {world,group,winter}=part,r=world.route;
  const inSection=row=>Math.floor(row[0]/250)===i;
  for(const row of aisles)if(inSection(row))aisle(part,row);
  const rows=outerParking.filter(inSection).concat(shopParking.filter(inSection));
  if(rows.length)parkingRows(group,r,rows,winter,part,{paving:(x,z)=>level(world,x,z)+.031});
}

export function outerStreet(world,b,g,i){
  if(i<35||i>53)return;
  const part={...b,group:g,world,winter:world.winter,panes:new Batch()};
  if(i===35)factory(part);
  if(i===36){arena(part);hotel(part);stalls(part)}
  if(i===37){tradingHouse(part);flats(part,649431030,true)}
  if(i===38){flats(part,468613405,true);flats(part,649431012,true)}
  if(i===41)for(const id of [1087524796,1087524797,1087524798])flats(part,id,false);
  if(i===42)crossing(part);
  if(i>42)for(const row of tract)if(row[0]===i)commercial(part,row);
  parking(part,i);
  if(part.panes.idx.length)part.panes.emit(g,panes(),false,true)
}
