// Irkutsk 2027, December 2026. Main tree is built separately in kirov-tree.
import {PI,TAU,sides,glass,sheet,glow,snow} from './landmarks-masonry.js';
import {solidAt,postAt} from './landmarks-square.js';
import {desktopTier} from './desktop-quality.js';
import {place} from './landmarks-kirov-garden.js';
const light=glow(0xffefd0),base=sheet(0x444040);
// IRK.ru, 26 Dec 2026. Seen from the runout (+Z), the open left
// lane starts lower. Only the higher right platform carries a roof.
// Fit the two flights inside the existing plot. Absolute rises estimated.
function iceStairs(b,s,rise,steps,pine,orange){
  const tread=5.4/steps,dh=rise/steps,x=s*1.04,edge=s*1.936;
  solidAt(b,'park-slide-steps',2.085,rise+.39,5.405,s*1.0425,-.39,-8.2);
  for(let i=0;i<steps;i++){
    const z=-10.9+(i+.5)*tread,h=(i+1)*dh;
    b.box(x,-.47,z,2.08,.47+h,tread+.003,i%2?0xa46639:0xb67542);
    b.face([x-1,h+.009,z+tread/2],[x+1,h+.009,z+tread/2],
      [x+1,h+.009,z-tread/2],[x-1,h+.009,z-tread/2],snow);
  }
  // The two inside handrails follow the respective flights.
  for(const u of [s*1.72,s*.087]){
    for(const h of [.53,1.05])b.rod([u,h,-10.9],[u,h+rise,-5.5],h>.6?.067:.041,pine,4);
    for(let i=0;i<=6;i++){
      const z=-10.87+i*.889,h=1.05+(z+10.9)*rise/5.4;
      b.box(u,h-1.11,z,.091,1.16,.093,i%2?orange:pine)
    }
  }
  for(let i=0;i<9;i++){
    const z=-10.61+i*.6,h=.45+(i+.5)*rise/9;
    b.box(edge,-.33,z,.322,h+.33,.599,i%2?0xaac7ce:0xd4e7e9);
    b.box(edge,h,z,.333,.054,.603,snow);
    b.at(s*2.104,0,z,s*PI/2,()=>b.panel(0,.016,0,.578,.198,0,light));
  }
}
function slideRoof(b,h,pine,orange){
  const x=1.04,eaves=h+2.24,top=eaves+1.13;
  for(const z of [-5.39,-3.11]){
    b.box(x,eaves-.086,z,2.246,.158,.143,pine);
    b.box(x,eaves,z,.115,top-eaves,.112,orange);
    for(const s of sides){
      b.box(x+s*.962,h-.063,z,.141,eaves-h,.141,orange);
      b.rod([x+s*1.236,eaves-.036,z],[x,top,z],.095,pine,5);
      b.strip(x+s*.582,eaves+.516,x+s*.052,eaves,z-.055,.091,.111,orange);
    }
  }
  for(const s of sides){
    const edge=x+s*1.26;
    const roof=[[edge,eaves,-2.79],[edge,eaves,-5.77],[x,top+.102,-5.77],[x,top+.102,-2.79]];
    if(s<0)roof.reverse();
    b.face(...roof,snow);
    b.face(...roof.slice().reverse(),pine);
  }
}
function slide(b){
  const pine=0x85482a,orange=0xb76633,ice=0xdcecf2;
  solidAt(b,'park-slide-board',4.3,.96,.08,-4.37,.15,8.11);
  b.panel(-4.37,.15,8.11,4.3,.96,.08,0x522d23);
  b.sign(-4.37,.29,8.21,4.11,.65,'Иркутск 2027','#fff2c0','#522d23','Georgia');
  const high=3.15,low=2.1;
  const level=(h,z)=>.015+(h-.015)*(8-z)/11;
  for(const s of sides){
    const x=s*1.04,h=s>0?high:low,edge=s*2.08;
    iceStairs(b,s,h,s>0?18:12,pine,orange);
    b.box(x,h-.205,-4.25,2.08,.205,2.5,snow);
    solidAt(b,'park-slide-deck',2.08,.205,2.5,x,h-.205,-4.25);
    for(let j=0;j<4;j++)b.box(edge,h-.095+j*.248,-4.29,.132,.178,2.59,pine);
    for(const z of [-5.5,-4.29,-3.08])b.box(edge,h-.21,z,.145,1.26,.115,orange);
    const ramp=[[x-1.04,h,-3],[x-1.04,.015,8],[x+1.04,.015,8],[x+1.04,h,-3]];
    b.face(...ramp,ice);
    b.face(...ramp.slice().reverse(),0x98aeb8);
    // A metre of each deck per contact. Both extend across
    // the thin centre rib, without widening the slide.
    for(let j=0;j<11;j++){
      const z=j-2.5,y=level(h,z);
      solidAt(b,'park-slide-deck',2.145,.76,1.003,x-s*.0325,y-.19,z);
    }
    for(let j=0;j<22;j++){
      const z=-2.75+j*.5,y=level(h,z);
      b.box(edge,y-.195,z,.13,.76,.502,orange);
    }
    for(const z of [-3,-1,1,3,5,7]){
      const y=level(h,z),leg=s*1.93;
      solidAt(b,'park-slide-post',.19,y+.35,.18,leg,-.3,z);
      b.box(leg,-.7,z,.19,y+.75,.18,pine);
      // Even at the downhill corner the beam must stay under the ice.
      b.box(x,y-.224,z,2.08,.17,.22,pine);
    }
    // White ice cheeks face the runout on the December opening views.
    b.rod([edge,h+.6,-3],[edge,.615,8],.094,snow,6);
    const rim=(v,off,up)=>[edge+off,level(h,v)+up,v];
    const front=[rim(-3,-.094,.561),rim(-3,.094,.561),rim(8,.094,.561),rim(8,-.094,.561)];
    b.face(...front.slice().reverse(),ice);
    const cap=[rim(8,-.094,-.119),rim(8,.094,-.119),rim(8,.094,.561),rim(8,-.094,.561)];
    b.face(...cap,snow);
    // Split the cheeks at the deck joints so a tall diagonal never
    // registers as a separate flat wall across the whole slope.
    for(let i=0;i<11;i++){
      const a=i-3,d=-s*.081;
      const face=[rim(a,d,-.102),rim(a+1,d,-.102),rim(a+1,d,.561),rim(a,d,.561)];
      if(s<0)face.reverse();
      b.face(...face,ice)
    }
    b.at(s*2.039,0,0,s*PI/2,()=>{
      for(let i=0;i<11;i++){
        const z=i-3,a=level(h,z)+.205,c=level(h,z+1)+.205;
        b.strip(-s*z,a,-s*(z+1),c,.033,.738,.089,i%2?0xc0d9df:0xc9dfe4);
        b.strip(-s*z,a+.37,-s*(z+1),c+.37,.032,.104,.11,snow);
      }
    });
  }
  // Join the offset decks at the middle with a solid stepped divider.
  b.box(0,low-.19,-4.25,.13,high-low+1.182,2.5,pine);
  solidAt(b,'park-slide-divider',.13,high-low+1.182,2.5,0,low-.19,-4.25);
  for(let i=0;i<22;i++){
    const z=-2.75+i*.5,y=level(low,z)-.19,t=level(high,z)+.567-y;
    b.box(0,y,z,.13,t,.502,i%2?0xc6e0e7:0xd4e7e9);
  }
  // Only fill the vertical gap where the two slabs do not yet meet.
  for(let i=0;i<11;i++){
    const z=i-2.5,y=level(low,z)+.57,gap=level(high,z)-.19-y;
    if(gap>0)solidAt(b,'park-slide-divider',.13,gap,1.003,0,y,z);
  }
  b.rod([0,high+.6,-3],[0,.615,8],.094,ice,6);
  slideRoof(b,high,pine,orange);
}
// Municipal photograph, December 2026. The log gable faces the
// fountain. Keep the old footprint and place all trim on its surface.
function residence(b,w,h,pitch){
 const compact=b.world?.mobile||desktopTier===2;
 const pine=0x184337,shade=0x102e28,dark=glass(0x36271e);
 const silver=glass(0xc9cfcd),oak=0x946545,trim=0x604229;
 const pane=glass(0x76634b),amber=glow(0xffdfa0);
 const flat=(x,y,z,a,c,m)=>b.panel(x,y,z,a,c,0,m);
 const band=(x,y,u,v,z,t,m)=>b.strip(x,y,u,v,z,t,0,m);
 // Alternating log seams stop at the jambs. The return walls are
 // deliberately simpler, since only the gable fronts the central walk.
 for(let side of sides){
  const edge=side*(w/4+1.15);
  for(let i=0;i<11;i++){
   const y=.108+i*.282;
   flat(edge,y,.012,w/2-2.29,.067,0x392821);
   if(!compact)flat(edge,y+.068,.014,w/2-2.29,.039,0xa07a5d);
  }
 }
 // Door backing and curtains are behind the glazing. Keep them in
 // the glass batch: the existing timber footprint already owns contact.
 flat(0,.157,.02,4.74,2.98,dark);
 for(let side of sides){
  flat(1.437*side,.244,.036,1.48,2.736,pane);
  flat(1.437*side,2.023,.043,1.429,.026,oak);
  flat(side*2.258,.156,.054,.148,2.91,silver);
  const corner=[side*2.155,2.96,.047],a=[side*.721,2.96,.047],c=[side*2.155,.875,.047];
  b.face(side>0?c:a,corner,side>0?a:c,null,glass(side>0?0x59423d:0x2e4145));
  const x=side*1.393;
  for(let k=0;k<3;k++){
   const y=.39+k*.307,a=.434-k*.097;
   band(x-a,y,x,y+.483,.073,.035,amber);
   band(x,y+.483,x+a,y,.073,.035,amber);
  }
  if(!compact)for(let i=0;i<11;i++){
   const y=.203+i*.245,x=side*2.257;
   band(x-.07,y,x+.07,y+.116,.079,.046,trim);
   band(x+.07,y+.116,x-.07,y+.232,.079,.046,trim);
  }
 }
 flat(0,.244,.053,1.196,2.718,oak);
 flat(0,.345,.058,1.042,.914,glass(0x907860));
 flat(0,1.382,.058,1.042,1.491,glass(0xb29870));
 flat(-.523,1.158,.081,.067,.422,silver);
 flat(0,3.016,.038,4.697,.129,silver);
 flat(0,.063,.061,4.843,.111,trim);
 // Bright gable crosspieces and the small metallic hood over the door.
 for(const s of sides){
  band(0,3.117,1.205*s,3.117,.05,.114,trim);
  band(0,4.06,1.205*s,3.117,.062,.185,silver);
  band(0,3.898,1.026*s,3.095,.08,.067,dark);
  band(0,5.288,2.794*s,3.337,.02,.114,oak);
 }
 flat(0,3.491,.091,.247,.376,silver);
 // The two bands share the existing wall and lighting batches.
 for(const s of sides){
  const outer=s*(w/2+.127),peak=h+pitch-.016;
  band(outer,h-.126,0,peak,.289,.499,shade);
  band(outer,h-.158,0,peak-.11,.298,.288,pine);
  band(s*3.359,.059,s*3.382,h+.301,.082,.423,pine);
  const n=compact?9:19;
  for(let j=0;j<n;j++){
   const f=(j+.48)/n,x=outer*f,y=peak-(pitch+.126)*f;
   const drop=.166+.427*((j*7+3)%11)/10;
   b.face([x-.047,y-.192,.313],[x,y-.192-drop,.313],[x+.047,y-.192,.313],null,light);
   if(!compact)flat(x,y-.121,.326,.086,.079,j%3?light:amber);
  }
  for(let j=0;j<7;j++){
   const y=.247+.437*j,x=s*(3.357+.061*Math.sin(j*3.8));
   flat(x,y,.093,.09,.09,light)
  }
 }
}
// Trading stalls seen across the square at the December 2026 opening.
// The wide snowy gable and pale window frame face the central walk.
function stallFront(b,w,h,pitch){
  const white=0xf1ebda,pine=0x465338,red=0xac523d;
  // Paint courses stop at the window. No duplicate wall over the booth contact.
  b.panel(0,.01,.008,w,.81,0,red);
  b.panel(0,2.211,.008,w,.364,0,red);
  for(const s of sides)b.panel(s*1.445,.819,.008,.392,1.395,0,red);
  for(let i=1;i<12;i++){
    const y=i*.213;
    if(y<.83||y>2.16)b.panel(0,y,.016,w,.019,0,0x854235);
    else for(const s of sides)b.panel(s*1.41,y,.016,.42,.019,0,0x854235);
  }
  b.panel(0,.818,.019,2.499,1.396,.061,white);
  for(let i=-1;i<=1;i++){
    b.panel(i*.786,.925,.084,.703,1.183,0,glass(i?0x343b40:0x465059));
    b.panel(i*.786,2.038,.09,.703,.069,0,0x263236);
  }
  b.panel(0,.797,.075,2.696,.127,.326,white);
  b.panel(0,.545,.064,2.551,.245,.093,0xddd8c5);
  for(const s of sides){
    b.panel(s*(w/2-.117),.084,.022,.171,h,.149,white);
    b.strip(s*1.931,h-.114,0,h+pitch+.107,.292,.168,.051,white);
    b.strip(s*1.638,h-.065,0,h+pitch-.124,.022,.081,.043,white);
    b.panel(s*1.14,.383,.119,.133,.411,.109,white);
  }
  b.panel(0,2.289,.022,w+.123,.117,.146,white);
  b.panel(0,2.416,.028,w+.114,.122,.133,pine);
  for(let j=0;j<13;j++){
    const x=(j-6)*.254;
    b.face([x-.123,2.482,.168],[x,2.305+.067*(j%3),.168],[x+.123,2.482,.168],null,pine);
  }
}
function booth(b,large=false){
  const timber=0x875441,wall=0x914726,pitch=large?2.54:1.415,h=large?3.261:2.581,w=large?7.884:3.282,d=large?6.292:2.437;
  solidAt(b,'park-booth',w,h+.21,d,0,-.21);
  b.box(0,-.394,0,w,h+.394,d,timber);
  for(const s of sides){
    const z=s*d/2;
    b.at(0,0,z,s<0?PI:0,()=>{
      b.face([-w/2,h,0],[w/2,h,0],[0,h+pitch,0],null,wall);
      if(large){
        if(s>0)residence(b,w,h,pitch);
        else{
          b.panel(0,.69,.018,4.752,1.97,.032,glass(0x495657));
          for(let j of sides)b.panel(j*.753,.69,.058,.105,1.97,0,0x553f32);
        }
        return
      }
      if(s>0){stallFront(b,w,h,pitch);return}
      b.panel(0,h,.02,w+.178,.122,.084,light);
      for(const q of sides){
        b.strip(q*(w/2+.319),h-.132,0,h+pitch+.09,.009,.148,.269,snow);
        b.panel(q*(w/2-.117),.084,.022,.171,h,.149,0xefd7a7);
      }
      b.panel(0,.883,.025,w*.768,1.024,.093,glass(0x4f6970));
      for(const q of sides)b.panel(q*w*.187,.479,.13,.087,1.447,.05,0xf4ddc3);
      b.panel(0,.833,.091,w*.861,.129,.333,0xeccba1);
    });
    const a=s*(w/2+.323),e=d/2+.356;
    const q=[[a,h-.047,e],[a,h-.047,-e],[0,h+pitch+.24,-e],[0,h+pitch+.24,e]];
    if(s<0)q.reverse();
    b.face(...q,snow);
    if(!large)b.face(...q.slice().reverse(),0x735242);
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
