import * as T from 'three';

// Artwork follows the two plates in the owner's Jetta reference, preserving
// the original model and its separate number surrounds.
function numberPlate(){
 const canvas=document.createElement('canvas');canvas.width=1560;canvas.height=336;
 const c=canvas.getContext('2d');c.scale(3,3);
 function rect(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 rect(0,0,520,112,7,'#191a1d');rect(3,3,514,106,5,'#ecece7');
 rect(365,2,3.8,108,0,'#1c1c1e');
 // Hand outlined block glyphs in a 42 x 72 cell, 9 mm stroke.
 const glyphs={
  'В':'M5 68V4H23C41 4 43 33 23 34H5 M22 34C43 34 44 68 23 68H5',
  'Р':'M5 72V4H23C43 4 43 36 23 36H5',
  6:'M33 1C19 14 4 35 4 50A17 18 0 1 0 38 50A17 18 0 1 0 4 50',
  2:'M4 20A17 16 0 0 1 38 20C38 28 31 34 4 64L4 68H42',
  0:'M4 21A17 17 0 0 1 38 21V51A17 17 0 0 1 4 51Z',
  1:'M5 19L23 4H26V72',
  3:'M2 4H37L18 31H24C46 31 44 68 21 68Q8 68 4 55',
  8:'M21 34A15 15 0 1 1 21.01 34M21 34A17 17 0 1 0 21.01 34'
 };
 function mark(letter,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w/42,h/72);c.strokeStyle='#101115';
  c.lineWidth=8.7;c.lineJoin='round';c.stroke(new Path2D(glyphs[letter]));c.restore()
 }
 mark('В',29,36,39,56);mark('6',83,18,44,74);mark('2',141,18,44,74);
 mark('0',200,18,44,74);mark('В',258,36,39,56);mark('Р',310,36,39,56);
 for(const [i,n] of [1,3,8].entries())mark(n,380+i*43,11,34,56);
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
