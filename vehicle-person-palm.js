// Rest pose is measured about the centreline of the steering-wheel rim.
// +x is outward, +y is toward the index finger and +z faces the driver.
// Distances inside Sculpt are millimetres. Left and right use the same
// topology, not independent meshes per finger or separate nail joints.
import * as T from 'three';
import {clamp,smooth} from './vehicle-mesh.js';
import {Sculpt} from './vehicle-skin.js';

export const wrist=new T.Vector3(.025,-.027,.092);
const fingers=[
  // MCP position, pad radius, angular sweep around rim, splay.
  [31.4,9.69,2.731, .65],
  [10.3,10.22,2.963,-.97],
  [-10.9,9.4,2.771,-1.7],
  [-30.2,8.51,2.36,-.75],
];

function handShape(){
  const skin=new Sculpt('wheel',1.31);
  // Dorsum, thenar pad and palmar arch. The wrist section is oval across
  // the radius and ulna and tapers into the knitted cuff.
  skin.lobe([30,-23,10,14],[30.4,22,10,13.8],7,.889,1.023,1.275)
    .lobe([28,-23,26,16.3],[27,21,26,15.2],8,1.04,1.018,1.229)
    .lobe([25.9,-22,43,16.8],[23,14,41,16.3],7,1.041,1.134,1.03)
    .lobe([25,-32,41,13.6],[18,-35,27,11.4],6,1.063,.813,1.043)
    .lobe([23,-23,55,18.3],[16,5,50,16.2],7,.942,1.211,1.064)
    .lobe([24.2,-17,58,18.1],[24,-25,77,18.8],8,1.054,1.543,.97)
    .lobe([24.7,-23,73,19.5],[25,-28,95,20.93],9,1.129,1.617,.943)
    .lobe([33,-38,75,9.23],[31,-41,91,9.6],6,.975,1.25,1.158)
    .lobe([13.5,-1,43,16],[.73,15,32,12.7],6,.957,1.229,.921);
  for(let i=0;i<4;i++){
    const [y,r,len,splay]=fingers[i],little=i===3;
    const R=r+17.54;
    const beyond=little?8.6:i===0?2.54:i===2?2.9:0;
    const nodes=[[31,y*.914,26+beyond*.68,r+1.49],
      [31.04+(i===1?.92:0),y,11+beyond,r+.541],[R+.67,y,1+beyond*.43,r-.055]];
    for(let n=1;n<=7;n++){
      const a=len*n/7,k=n/7;
      const dip=k>.759;
      const joint=n===3||n===6;
      const f=R+(joint?.39:0)+(dip?.053:.25);
      nodes.push([f*Math.cos(a),y+k*splay+.54*Math.sin(a),-f*Math.sin(a),
        r*(joint?1.011:.976)-k*(little?.603:.762)]);
    }
    skin.finger(nodes,[-1,.02,-.631],5.9,.951);
    // The metacarpal heads and the extensor tendons diverge toward the
    // knuckles, then disappear under the cuff at different depths.
    skin.lobe([38.73,y*.942,14+beyond,4.87],[41.51-i*.36,y*.719-3,36,3.75],5.1)
      .lobe([42.03-i*.37,y*.752-3,32,3.016],[41.41,y*.362-13.37,63,2.01],4.84);
  }
  // Opposed thumb. Its distal pad lies over the leather, with the web
  // between thumb and index angled away from the face of the rim.
  skin.finger([
      [14.3,-4.3,51.74,13.55],[4.12,8.67,39.6,13.77],[-4.67,20.4,32.1,12.41],
      [-8.9,27.56,29.53,11.72],[-12.65,33.62,27.7,11.09],
      [-14.2,38.86,26.49,10.51],[-15.04,43.32,23.87,9.82]
    ],[-.419,.28,1],6.34,1.028);
  skin.lobe([20,1,29,6.83],[6.91,22,26.8,8.37],5.41)
    .lobe([28.1,7.44,57.7,4.26],[19.3,11.2,47.41,6.26],4.7);
  return skin;
}

// Roll the individual digits out along a curve whose length remains
// constant while its curvature falls. This retains the phalanx thickness
// and keeps the nails on the same side of each finger throughout the lift.
function extend(x,y,z,t){
  const thumb=smooth(.018,.031,y)*smooth(.016,-.009,x)*smooth(.002,.021,z);
  const a=clamp(Math.atan2(-z,x)+(x<0&&z>0?Math.PI*2:0),0,3.25);
  const k=smooth(.017,-.001,z)*(1-thumb);
  const splay=smooth(.021,.038,Math.abs(y));
  const beta=1-(.766-.051*splay)*t;
  const rho=Math.hypot(x,z);
  const R=.0276/beta;
  const d=R+rho-.0276;
  const X=.0276-R+d*Math.cos(a*beta);
  const Z=-d*Math.sin(a*beta);
  const swing=-.492*t*smooth(.018,-.003,z);
  const c=Math.cos(swing),s=Math.sin(swing);
  const spread=a*.038*y*t;
  return [x+k*(.028+(X-.028)*c+(Z-.008)*s-x)-.0089*t*thumb,
    y+k*spread+.0043*t*thumb,z+k*(.008+(Z-.008)*c-(X-.028)*s-z)+.0171*t*thumb];
}

function sculptKeys(mesh){
  const g=mesh.geometry,p=g.attributes.position;
  const attributes=Array.from({length:5},()=>new T.BufferAttribute(new Float32Array(p.count*3),3));
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const bend=-y*y/.345*smooth(.043,.013,z);
    p.setX(i,x+bend);
    // Morph 0 is the completed open pose. The two intermediate shapes
    // stop the skin from taking a chord through the steering wheel.
    for(let j=0;j<3;j++){
      const [a,b,c]=extend(x,y,z,[1,1/3,2/3][j]);
      attributes[j].setXYZ(i,a+bend*(1-[1,1/3,2/3][j]),b,c);
    }
    const behind=smooth(.011,-.014,x)*smooth(.008,-.011,z);
    const thumb=smooth(.016,-.021,x)*smooth(.008,.025,y)*smooth(.009,.02,z);
    attributes[3].setXYZ(i,x+bend+.0055*behind,y+.0021*thumb,z-.026*behind+.009*thumb);
    // Ulnar/radial deviation changes the direction of the metacarpals
    // without disturbing the four contact pads or the thumb.
    const influence=smooth(.013,.072,z)*smooth(.002,.016,x);
    const a=.483*influence;
    const h=Math.sin(a),s=Math.cos(a);
    attributes[4].setXYZ(i,x+bend,y*s-(z-.011)*h,(z-.011)*s+y*h+.011);
  }
  g.computeVertexNormals();
  const baseNormal=g.attributes.normal;
  const normals=[];
  const tmp=new T.BufferGeometry();
  tmp.setIndex(g.index);
  for(const key of attributes){
    tmp.setAttribute('position',key);
    tmp.computeVertexNormals();
    const normal=tmp.attributes.normal.clone();
    for(let i=0;i<key.array.length;i++){
      normal.array[i]-=baseNormal.array[i];
      key.array[i]-=p.array[i];
    }
    normals.push(normal);
  }
  tmp.dispose();
  g.morphTargetsRelative=true;
  g.morphAttributes.position=attributes;
  g.morphAttributes.normal=normals;
  mesh.updateMorphTargets();
  mesh.frustumCulled=false;
}

export function palm(m){
  const hand=handShape().finish(null,m,'Bare hand');
  for(const child of hand.children)sculptKeys(child);
  return hand;
}

export function fingersAt(hand,open,clearance,deviation){
  const u=3*open;
  for(const child of hand.children){
    const w=child.morphTargetInfluences;
    w[0]=clamp(u-2);
    w[1]=Math.max(0,1-Math.abs(u-1));
    w[2]=Math.max(0,1-Math.abs(u-2));
    w[3]=clearance*(1-open);
    w[4]=deviation;
  }
}
