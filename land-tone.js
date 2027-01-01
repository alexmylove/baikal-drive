import {meadowTone} from './shore-meadow.js';
// Linear vertex colours shared by the road ribbon, 4 m terrain and the
// perimeter of its 20 m LOD. All three sample the same metric UV field.
export function landTone(x,z,winter=false,city=0){
 if(x>22583&&x<22834&&z>34142&&z<34406)
  return meadowTone(baseTone(x,z,winter,city),x,z,winter);
 return baseTone(x,z,winter,city)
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
