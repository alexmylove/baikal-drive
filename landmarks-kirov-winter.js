// Seasonal interpretation of the December 2026 scheme, including the tree
// at the north end of the long bed, facing the regional administration.
import {PI,TAU,sides,glass,sheet,glow,gold,snow} from './landmarks-masonry.js';
import {place} from './landmarks-kirov-garden.js';

const light=glow(0xffefd0),amber=glow(0xffb04a),base=sheet(0x444040);
const foliage=[0x213c33,0x214431,0x32493a,0x284032,0x233d35];
function tree(b){
  const radius=y=>Math.max(0,6.491-y*.231);
  b.turn(0,-1.147,0,base,[[0,6.567],[1.618,6.618],[1.627,0]],28);
  for(let j=0;j<26;j++){
    const y=.274+j*1.028,r=radius(y);
    const n=28;
    const point=(k,h,u)=>[Math.sin(TAU*(k+.5*j)/n)*u,y+h,Math.cos(TAU*(k+.5*j)/n)*u];
    for(let i=0;i<n;i++){
      const a=point(i,0,r),c=point(i+1,0,r);
      const d=point(i+1,1.481,r-.31),e=point(i,1.481,r-.31);
      b.face(a,c,d,e,foliage[(i+j*3)%5]);
      b.face(c,a,point(i+.5,-.33-b.random()*.22,r+.047),null,foliage[(i*3+j)%5]);
    }
  }
  b.turn(0,26.017,0,foliage[0],[[0,.579],[2.114,.012]],12);
  b.turn(0,27.481,0,light,[[0,.051],[1.39,.451],[2.563,0]],8);
  for(let i=0;i<8;i++)b.at(0,0,0,i*PI/4,()=>{
    const r=radius;
    const p=(a,y)=>[Math.sin(a)*r(y)*1.038,y,Math.cos(a)*r(y)*1.038];
    for(const y of [5.08,13.43,20.56]){
      const m=y>19?5.628:y>12?7.139:8.362;
      for(const s of sides){
        b.rod(p(0,y),p(.356*s,y+m*.507),.066,light,4);
        b.rod(p(.356*s,y+m*.507),p(0,y+m),.062,light,4);
      }
      const mid=y+m/2,z=r(mid)+.074,w=.068*m;
      for(let k=0;k<4;k++){
        const a=k*PI/4;
        b.strip(-w*Math.cos(a),mid-w*Math.sin(a),w*Math.cos(a),mid+w*Math.sin(a),z,.108,0,light);
      }
      b.turn(0,y-.311,r(y)*1.038,amber,[[0,0],[.361,.267],[.785,.021]],6);
    }
  });
  // Architectural motifs in warm white outline on the base.
  for(let i=0;i<16;i++)b.at(0,0,0,i*TAU/16,()=>{
    const h=2.443+(i%3)*.463;
    b.panel(0,.271,6.773,2.626,h,.036,0x415055);
    b.panel(0,.574,6.814,2.631,.121,.023,light);
    b.panel(0,h+.313,6.813,2.688,.118,.023,light);
    for(const s of sides){
      b.panel(s*1.222,.265,6.817,.132,h+.064,.019,light);
      b.strip(s*1.284,h+.398,0,h+1.106,6.813,.115,.019,light);
    }
    for(const x of [-.701,0,.701])b.panel(x,.936,6.828,.306,1.138,0,light);
    b.turn(0,h+1.123,6.851,amber,[[0,.082],[.192,.214],[.783,0]],6);
  });
}
function booth(b,large=false){
  const timber=0x875441,wall=0x914726,pitch=large?2.54:1.415,h=large?3.261:2.581,w=large?7.884:3.282,d=large?6.292:2.437;
  b.box(0,-.394,0,w,h+.394,d,timber);
  for(const s of sides){
    const z=s*d/2;
    b.at(0,0,z,s<0?PI:0,()=>{
      b.face([-w/2,h,0],[w/2,h,0],[0,h+pitch,0],null,wall);
      b.panel(0,h,.02,w+.178,.122,.084,light);
      for(const q of sides){
        b.strip(q*(w/2+.319),h-.132,0,h+pitch+.09,.009,.148,.269,snow);
        b.panel(q*(w/2-.117),.084,.022,.171,h,.149,0xefd7a7);
      }
      b.panel(0,large?.397:.883,.025,w*.768,large?2.133:1.024,.093,glass(0x4f6970));
      for(const q of sides)b.panel(q*w*.187,.479,.13,.087,large?2.103:1.447,.05,0xf4ddc3);
      if(!large)b.panel(0,.833,.091,w*.861,.129,.333,0xeccba1);
      else b.sign(0,2.683,.045,5.51,.583,'РЕЗИДЕНЦИЯ ДЕДА МОРОЗА','#ffefc3','#783121');
    });
    const a=s*(w/2+.323),e=d/2+.356;
    const q=[[a,h-.047,e],[a,h-.047,-e],[0,h+pitch+.24,-e],[0,h+pitch+.24,e]];
    if(s<0)q.reverse();
    b.face(...q,snow);
  }
}
function stars(b,x,z){
  place(b,x,z,.08,()=>{
    const p=i=>{
      const a=TAU*i/10,r=i%2?.873:1.891;
      return [Math.sin(a)*r,3.257+Math.cos(a)*r,0];
    };
    for(let j=0;j<10;j++)b.rod(p(j),p(j+1),.072,light,4);
    b.rod([0,-.251,0],[0,2.49,0],.065,base,5);
  });
}
export function holidays(b){
  place(b,-18344.01,-15444.88,.085,()=>tree(b));
  for(let k=0;k<7;k++){
    stars(b,-18377.47+k*1.008,-15425.02+11.15*k);
    stars(b,-18306.75+k*.619,-15430.53+11.15*k);
  }
  for(const [x,z,a] of [[-18349.5,-15313.017,2.34],[-18343.15,-15308.532,2.784],
    [-18322.968,-15310.822,-2.61],[-18313.48,-15323.72,-1.874],
    [-18314.613,-15335.81,-1.314],[-18297.41,-15252.71,.283],[-18303.49,-15254.46,.288]])
    place(b,x,z,a,()=>booth(b));
  place(b,-18322.117,-15246.416,-2.869,()=>booth(b,true));
}
