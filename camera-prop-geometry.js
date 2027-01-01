// R107 original game scenery meshes; representative camera hardware, not
// a surveyed make/model or a new enforcement source. One colored draw per prop.
// Visual design references: RNCam/recognize.ru, SCAT-S/ITS-Sib and Kordon.Pro M.
// No copied photo, texture, asset, or maker logo.
import * as T from 'three';
const palette={mast:0x777e82,steel:0x989d9e,dark:0x30383b,white:0xd9dbd8,whiteCool:0xc2cacc,edge:0xaeb4b6,glass:0x1d292e,lens:0x49616d,black:0x11191c,bolt:0xd3d7d6};
function batch(){
 const p=[],n=[],c=[],color=new T.Color();
 function add(g,hex,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  if(g.index){const h=g.toNonIndexed();g.dispose();g=h}
  if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);
  g.translate(x,y,z);const a=g.attributes.position.array,b=g.attributes.normal.array; color.setHex(hex);
  for(let i=0;i<a.length;i+=3){p.push(a[i],a[i+1],a[i+2]);n.push(b[i],b[i+1],b[i+2]);c.push(color.r,color.g,color.b)}
  g.dispose()
 }
 const box=(x,y,z,w,h,d,hex,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d),hex,x,y,z,rx,ry,rz);
 const disk=(x,y,z,r,d,hex,segments=12)=>add(new T.CylinderGeometry(r,r,d,segments,1),hex,x,y,z,Math.PI*.5);
 const cylinder=(x,y,z,r0,r1,h,hex,segments=10,rx=0,rz=0)=>add(new T.CylinderGeometry(r0,r1,h,segments,1),hex,x,y,z,rx,0,rz);
 function polygon(coords,z,hex){
  const sh=new T.Shape();coords.forEach((v,i)=>i?sh.lineTo(...v):sh.moveTo(...v));sh.closePath();add(new T.ShapeGeometry(sh),hex,0,0,z)
 }
 function roundedPlate(x,y,z,w,h,corner,hex){
  const l=x-w*.5,r=x+w*.5,b=y-h*.5,t=y+h*.5,k=Math.min(corner,w*.25,h*.25);
  polygon([[l+k,b],[r-k,b],[r,b+k],[r,t-k],[r-k,t],[l+k,t],[l,t-k],[l,b+k]],z,hex)
 }
 function finish(roughness=.68,emissive=0x000000){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.computeBoundingBox();g.computeBoundingSphere();const m=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness:.15,emissive});m.userData.local=true;
  const mesh=new T.Mesh(g,m);mesh.userData.triangles=p.length/9;
  return mesh
 }
 return {box,disk,cylinder,polygon,roundedPlate,finish}
}
export const cameraMast={width:.115,height:5.4};
export function cameraHardware(site,sign){
 const b=batch(),{box,disk,cylinder}=b,cl=palette,{width,height}=cameraMast;
 // Keep the original measured IN-GAME shaft/offset and exact collision;
 // all ornament remains overhead. Square column instead of a larger collider.
 box(0,height*.5,0,width,height,width,cl.mast);
 box(0,.14,0,.104,.25,.118,cl.dark); // access cover stays on the shaft
 box(0,5.32,0,.126,.055,.126,cl.steel);
 box(sign*.39,5.22,0,.8,.10,.13,cl.steel);
 box(sign*.23,5.06,0,.34,.058,.068,cl.mast,0,0,sign*.55);
 const x=sign*.72,y=5.13,kind=(Number(site.id.split('-').at(-1))%3===0?'compact':'hooded');
 // Two representative nationally used silhouette families: traditional
 // thermohousing box with rain hood and a modern compact monoblock.
 if(kind==='hooded'){
  box(x,y,0,.36,.25,.49,cl.white);
  box(x,y+.141,0,.39,.038,.56,cl.whiteCool);
  box(x,y-.13,0,.31,.035,.43,cl.edge);
  for(const zsg of [1,-1]){
   const z=zsg*.251;box(x,y,z,.30,.191,.027,cl.dark);
   box(x,y+.102,zsg*.267,.352,.034,.064,cl.whiteCool);
   disk(x-.052,y,zsg*.266,.071,.025,cl.black);
   disk(x-.052,y,zsg*.282,.053,.014,cl.lens);
   disk(x-.052,y,zsg*.292,.033,.007,cl.glass);
   box(x+.078,y+.012,zsg*.270,.087,.109,.015,cl.black);
   for(const dx of [-.018,.018])for(const dy of [-.029,.029])disk(x+.078+dx,y+.012+dy,zsg*.282,.011,.008,cl.edge,8);
   for(const xx of [-.138,.138])for(const yy of [-.080,.080])disk(x+xx,y+yy,zsg*.269,.012,.008,cl.bolt,6)
  }
  for(const zz of [-.144,-.088,-.032])box(x-sign*.186,y-.027,zz,.008,.075,.018,cl.edge);
 }else{
  box(x,y,0,.34,.205,.425,cl.whiteCool);
  box(x,y+.107,0,.35,.027,.421,cl.white);
  box(x,y-.112,0,.304,.028,.37,cl.edge);
  for(const zsg of [1,-1]){
   box(x,y,zsg*.221,.322,.181,.019,cl.dark);
   box(x,y,zsg*.233,.275,.154,.009,cl.black);
   disk(x-.06,y+.007,zsg*.241,.063,.021,cl.edge);
   disk(x-.06,y+.007,zsg*.254,.052,.009,cl.black);
   disk(x-.06,y+.007,zsg*.262,.040,.006,cl.lens);
   disk(x-.06,y+.007,zsg*.267,.022,.005,cl.glass);
   disk(x+.074,y+.026,zsg*.244,.046,.017,cl.black);
   disk(x+.074,y+.026,zsg*.257,.028,.008,cl.lens);
   box(x+.071,y-.042,zsg*.245,.094,.030,.013,cl.edge);
   for(const xx of [-.148,.148])disk(x+xx,y+.075,zsg*.236,.009,.006,cl.bolt,6)
  }
 }
 box(x,4.965,0,.142,.077,.20,cl.steel);
 box(x-sign*.071,4.928,0,.024,.10,.027,cl.black);
 box(x-sign*.25,4.92,0,.37,.025,.025,cl.dark);
 box(sign*.06,5.07,0,.024,.30,.024,cl.dark);
 const m=b.finish(.65);m.userData.hardwareFamily=kind;return m
}
// Standard 6.22 is a square BLUE panel with a white camera, not obsolete 8.23.
// City props use a clearly distinct horizontal advisory panel (game cue only).
export const warningDimensions={official:{w:.70,h:.70,y:2.55,depth:.027,mastWidth:.078,boardZ:.054},advisory:{w:.66,h:.50,y:2.55,depth:.027,mastWidth:.078,boardZ:.054}};
export function warningHardware(mode){
 const b=batch(),{box,roundedPlate,disk,polygon}=b,dim=warningDimensions[mode],{w,h,y,depth,mastWidth}=dim,official=mode==='official';
 // The panel is one-sided, a plain galvanized reverse. Narrow collision
 // shaft and elevated plate match these dimensions; nothing across road.
 box(0,(y+.10)*.5,0,mastWidth,y+.10,mastWidth,0x959b9e);
 box(0,y,dim.boardZ,w,h,depth,0xaab0b1);
 box(0,y,.031,.17,.052,.034,0x737e83);
 const faceZ=dim.boardZ+.015;
 roundedPlate(0,y,faceZ,w-.008,h-.008,.025,0xf6f7f6);
 roundedPlate(0,y,faceZ+.002,official?w-.048:w-.038,official?h-.048:h-.038,.02,official?0x0d63ce:0x263e50);
 const blue=official?0x0d63ce:0x263e50,white=0xf5f6f5,scale=official?1:.79,z=faceZ+.005;
 // Original procedural pictogram, based on the public road-sign description,
 // no SVG asset copied. The arrow-facing panel is white-on-blue.
 roundedPlate(-.018*scale,y-.024*scale,z,.495*scale,.256*scale,.035*scale,white);
 roundedPlate(.072*scale,y+.117*scale,z,.154*scale,.060*scale,.013*scale,white);
 // Lens with three stepped colour bands (no translucent/depth-fighting decals).
 disk(.108*scale,y+.009*scale,z+.002,.151*scale,.003,white,28);
 disk(.108*scale,y+.009*scale,z+.005,.136*scale,.003,blue,28);
 disk(.108*scale,y+.009*scale,z+.008,.118*scale,.003,white,28);
 disk(.108*scale,y+.009*scale,z+.011,.094*scale,.003,blue,28);
 disk(.108*scale,y+.009*scale,z+.014,.078*scale,.003,white,28);
 disk(.108*scale,y+.009*scale,z+.017,.062*scale,.003,blue,28);
 roundedPlate(-.171*scale,y+.065*scale,z+.003,.078*scale,.038*scale,.012*scale,blue);
 if(official){
  const coords=[];for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?.033:.076;coords.push([.206+Math.cos(a)*r,y+.186+Math.sin(a)*r])};polygon(coords,z+.004,white)
 }else{
  // Small neutral guide bars distinguish the in-game advisory from 6.22.
  for(const xx of [-.13,0,.13])roundedPlate(xx,y-.19,z,.069,.015,.006,0xb3c7d2)
 }
 const m=b.finish(.51,0x111111);m.userData.warningKind=mode;return m
}
