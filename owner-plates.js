import * as T from 'three';

// Artwork follows the two plates in the owner's Jetta reference, preserving
// the original model and its separate number surrounds.
function numberPlate(){
 const canvas=document.createElement('canvas');canvas.width=1560;canvas.height=336;
 const c=canvas.getContext('2d');c.scale(3,3);
 function rect(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 rect(0,0,520,112,7,'#191a1d');rect(3,3,514,106,5,'#ecece7');
 rect(365,2,3.8,108,0,'#1c1c1e');
 c.fillStyle='#111216';c.font='bold 66px Arial';c.fillText('БАЙКАЛ',31,84,310);c.font='bold 53px Arial';c.fillText('38',398,62);
 c.fillStyle='#111216';c.font='600 25px Arial';c.fillText('RUS',384,97);
 for(const [k,col] of ['#fffefa','#1859ae','#cb303b'].entries())rect(454,78+6.6*k,44,6.7,0,col);
 c.strokeStyle='#65676a';c.lineWidth=.6;c.strokeRect(454,78,44,19.8);
 for(const x of [15,505]){rect(x-3.5,53,7,7,3.5,'#5d6164');rect(x-1.6,54,3.4,3.4,1.7,'#c7c6c2')}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return map
}
let tex;
export function installPlates(space){
 tex??=numberPlate();
 for(let side of [-1,1]){
  const front=side<0;
  const plate=new T.Mesh(new T.PlaneGeometry(.518,.1105,24,6),
    new T.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.48,metalness:.08,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.072}));
  plate.name=front?'OwnerPlate_F':'OwnerPlate_R';
  plate.position.set(front?-2.3226:2.18985,front?.4757:.79882,0);
  plate.rotation.set(front?0:-.0624,side*Math.PI/2,0,'YXZ');
  plate.receiveShadow=true;space.add(plate)
 }
}
