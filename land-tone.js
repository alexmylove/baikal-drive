import {meadowTone} from './shore-meadow.js';
// Linear vertex colours shared by the road ribbon, 4 m terrain and the
// perimeter of its 20 m LOD. All three sample the same metric UV field.
export function landTone(x,z,winter=false,city=0){
 if(x>22583&&x<22834&&z>34142&&z<34406)
  return meadowTone(baseTone(x,z,winter,city),x,z,winter);
 const c=baseTone(x,z,winter,city);
 // Two exposed stone cuts in the 2026 shore-entry sequence. Use the
 // original continuous terrain vertex colour on both detail and LOD;
 // no duplicated face, photograph, additional texture or shadow pass.
 if(x>19692&&x<19853&&z>31508&&z<31596)cutTone(c,x,z,winter);
 return c
}
const cutMask=(v,a,b)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
function cutTone(c,x,z,winter){
 let blend=0,grain=0;
 for(const [X,Z,F,C,run,half] of [[19716.368,31527.668,.9449,.32735,17,5.6],[19823.109,31571.591,.90211,.43151,24,5.5]]){
  const u=(x-X)*F+(z-Z)*C,v=-(x-X)*C+(z-Z)*F;
  const edge=1-cutMask(Math.abs(u),run*.62,run),cross=1-cutMask(Math.abs(v+.1),half*.55,half);
  const ledges=.62+.17*Math.sin(u*.39+v*.93)+.12*Math.cos(v*1.52-u*.22);
  const k=edge*cross*ledges;
  if(k>blend){blend=k;grain=.88+.16*Math.sin(u*.47-v*.81)+.08*Math.cos(v*.39+u*.14)}
 }
 if(blend<.001)return;
 const k=blend*(winter?.41:.92),tone=winter?[.58,.565,.545]:[.67,.61,.535];
 c.r+=(tone[0]*grain-c.r)*k;c.g+=(tone[1]*grain-c.g)*k;c.b+=(tone[2]*grain-c.b)*k
}
function baseTone(x,z,winter,city){
 const small=Math.sin(x*.341+z*.233)*Math.cos(.336*z-.163*x);
 const edge=Math.sin(x*.038+z*.094)*Math.cos(z*.13);
 if(winter){
  const l=.92+.15*edge;
  return {r:.86*l,g:.94*l,b:l}
 }
 const dry=.5+.274*Math.sin(z*.049-x*.088)+.146*small+.08*edge;
 const v=.85+.14*edge+.055*small+.065*Math.sin(x*.025+z*.054);
 return {r:(.648+.154*dry)*v+city*.091,
         g:(1.16-.24*dry)*v-city*.064,
         b:(.813-.19*dry)*v+city*.081}
}
