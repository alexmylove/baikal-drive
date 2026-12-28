import * as T from 'three';

// Short tufts attached to stones rather than cones scattered over ground.
// Filamentous growth is documented in shallow water by Listvyanka.
// Presence, density and colour here are illustrative, not a habitat survey.
// Four double-sided triangles per instance, no texture or new light source.
export function makeTufts(limit){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([
  -.21,0,0, .35,.54,.07, .14,0,0,
  -.21,0,0, .14,.48,.12, .35,.54,.07,
  .14,.48,.12, .33,1,.44, .35,.54,.07,
  0,.01,-.19, -.32,.71,.24, 0,.01,.18
 ],3));
 geometry.computeVertexNormals();
 const material=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
 const tuft=new T.InstancedMesh(geometry,material,limit);
 tuft.count=0;tuft.name='Литораль · нитчатые водоросли';
 return tuft
}

export function growTuft(tuft,p,x,y,z,r,seed){
 // Keep the holdfast below the surface and favour the first few metres.
 // The plants are part of the underwater tile and leave with it.
 if(y>-.4||y< -6.5||tuft.count>=tuft.instanceMatrix.count)return;
 const shade=.5+.24*Math.cos(x*.68+z*.37)+.19*Math.sin(x*.31-z*.79);
 if(seed>shade*(y< -5?.32:.89))return;
 const length=Math.min(-y*.42,.16+seed*.41),i=tuft.count++;
 p.position.set(x,y+Math.min(.22,r*.41),z);
 p.scale.set(.2+seed*.23,length,.27+seed*.13);
 p.rotation.set(0,x*2.7+z*1.16,0);
 p.updateMatrix();tuft.setMatrixAt(i,p.matrix);
 tuft.setColorAt(i,new T.Color().setHSL(.198+shade*.059,.28+seed*.21,.201+shade*.111))
}
