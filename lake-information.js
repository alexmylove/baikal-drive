// Geographic anchors in lake.json (OSM contributors). Graphic map symbol
// and stand design are schematic. No map textures or extra draw calls.
import {axis,at} from './mesh.js';

// Slatted seat with narrow bent metal supports. Local +forward faces
// the water. The collision box ends at the boards, outside the aisle.
export function lakeBench(b,p,ice,label){
 const S=b.solid,M=b.metal,steel=0x364343,wood=0x946337;
 S.contact?.box(...at(p,0,-.026,0),p.h,1.861,.596,1.021,label);
 for(const k of [-1,1]){
  const x=k*.706;
  M.box(p,x,-.041,0,.106,.129,.584,steel);
  for(const a of [-1,1])M.box(p,x,.049,a*.18,.076,.372,.077,steel);
  M.box(p,x,.36,0,.081,.078,.557,steel);
  M.rod(at(p,x,.384,-.19),at(p,x,.984,-.293),.035,steel,5);
  M.rod(at(p,x,.466,.148),at(p,x,.665,.134),.031,steel,5);
  M.rod(at(p,x,.665,.134),at(p,x,.683,-.24),.035,steel,5)
 }
 for(let j=-2;j<=2;j++)S.box(p,0,.419,j*.112,1.851,.062,.103,ice?0xe7eced:j%2?wood:0xa37147);
 for(let j=0;j<3;j++)S.box(p,0,.567+j*.143,-.183-j*.023,1.851,.121,.067,j%2?wood:0x835335);
 if(ice)S.box(p,0,.972,-.231,1.862,.039,.074,0xe2e6ec)
}

export function lakeInformation(b,x,y,z,h,ice,id){
 const p=axis(x,y,z,h+Math.PI/2),S=b.solid,wood=0x6a4837,cream=0xede2bd;
 const panel=(u,v,w,t,tint,a=-.08)=>{
  S.quad(at(p,u-w/2,v,a),at(p,u+w/2,v,a),at(p,u+w/2,v+t,a),at(p,u-w/2,v+t,a),tint)
 };
 for(const k of [-1,1])S.box(p,k*.72,-.36,0,.105,2.47,.108,wood);
 S.box(p,0,.89,0,1.436,1.17,.127,wood);
 S.contact?.box(x,y+.89,z,p.h,1.436,.127,1.17,'lake-info-'+id);
 S.box(p,0,2.045,0,1.77,.09,.36,ice?0xe8edf2:0x425054);
 panel(0,.964,1.317,1.01,cream);
 panel(-.407,1.309,.397,.562,0x206284,-.09);
 panel(-.407,1.395,.069,.221,cream,-.098);
 panel(-.407,1.675,.079,.079,cream,-.098);
 for(let i=0;i<3;i++)panel(-.412,1.057+i*.073,.36-i*.038,.033,wood,-.093);
 panel(.209,1.038,.784,.84,0x679baa,-.09);
 const shore=(x,t)=>at(p,x,t,-.099);
 S.quad(shore(-.183,1.576),shore(.296,1.583),shore(.598,1.875),shore(-.183,1.875),0x799063);
 S.tri(shore(-.183,1.194),shore(.296,1.583),shore(-.183,1.576),0x93a379,undefined,[-p.fx,0,-p.fz]);
 panel(.063,1.593,.072,.087,0xc9402b,-.106)
}
