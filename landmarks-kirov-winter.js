// Irkutsk 2027, December 2026. Main tree is built separately in kirov-tree.
import {PI,TAU,sides,glass,sheet,glow,snow} from './landmarks-masonry.js';
import {solidAt,postAt} from './landmarks-square.js';
import {place} from './landmarks-kirov-garden.js';
const light=glow(0xffefd0),base=sheet(0x444040);
function slide(b){
  const pine=0x85482a,orange=0xb76633,ice=0xdcecf2;
  for(const s of sides){
    for(const z of [-5.4,-3.11])b.box(s*1.95,3.04,z,.156,2.77,.16,pine);
    b.box(0,5.51,s<0?-5.4:-3.11,4.24,.15,.16,pine);
    b.rod([s*2.35,5.37,-3],[0,6.83,-3],.125,pine,5);
    b.rod([s*2.35,5.37,-5.7],[0,6.83,-5.7],.125,pine,5);
    const roof=[[s*2.4,5.45,-2.79],[s*2.4,5.45,-5.77],[0,6.91,-5.77],[0,6.91,-2.79]];
    if(s<0)roof.reverse();
    b.face(...roof,snow);
  }
  solidAt(b,'park-slide-board',4.3,.96,.08,-4.37,.15,8.11);
  solidAt(b,'park-slide-steps',4.17,3.54,5.405,0,-.39,-8.2);
  // Keep the open space below the high part. Only posts and the actual
  // slope make contact, each span at its own elevation.
  for(let j=0;j<22;j++){
    const z=-2.75+j*.5;
    solidAt(b,'park-slide-deck',4.25,.67,.503,0,(8-z)*.285-.15,z)
  }
  b.panel(-4.37,.15,8.11,4.3,.96,.08,0x522d23);
  b.sign(-4.37,.29,8.21,4.11,.65,'Иркутск 2027','#fff2c0','#522d23','Georgia');
  for(const z of [-3,-1,1,3,5,7]){
    const h=(8-z)*.285;
    for(const x of sides)solidAt(b,'park-slide-post',.19,h+.35,.18,x*1.93,-.3,z);
    for(const x of sides)b.box(x*1.93,-.7,z,.19,h+.75,.18,pine);
    b.box(0,h-.19,z,4.27,.17,.22,pine);
  }
  for(const x of [-2.08,0,2.08]){
    b.box(x,2.93,-4.29,.135,1.03,2.59,orange);
    for(let j=0;j<22;j++){
      const z=-3+j*.5,y=(8-z)*.285;
      b.box(x,y-.22,z+.25,.13,.73,.507,orange);
    }
    b.rod([x,3.75,-3],[x,.615,8],.094,pine,6);
  }
  for(const x of [-1.04,1.04]){
    b.face([x-1,3.15,-3],[x-1,.015,8],[x+1,.015,8],[x+1,3.15,-3],ice);
    b.box(x,2.945,-4.25,2,.21,2.5,snow);
  }
  for(let j=0;j<18;j++)b.box(0,-.47,-10.75+j*.3,4.17,.47+(j+1)*.175,.305,pine);
  for(const x of sides)b.rod([x*2.09,1,-10.9],[x*2.09,4,-5.51],.089,orange,6);
}
function booth(b,large=false){
  const timber=0x875441,wall=0x914726,pitch=large?2.54:1.415,h=large?3.261:2.581,w=large?7.884:3.282,d=large?6.292:2.437;
  solidAt(b,'park-booth',w,h+.21,d,0,-.21);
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
    postAt(b,'park-star',.065,2.49);
    b.rod([0,-.251,0],[0,2.49,0],.065,base,5);
  });
}
export function holidays(b){
  place(b,-18340.12,-15398.5,.08,()=>slide(b),.23);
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
