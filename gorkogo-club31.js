// Original scene geometry. 2026 oblique street views and the existing OSM
// polygons supply the silhouettes, not photographic textures or logo artwork.
import {at} from './mesh.js';
import {band,sign,steps} from './city-parts.js';
import {survey,footprint} from './city-parcels.js';

const trim=0x59433c,cream=0xe0c993,stone=0x83786c,frame=0xe9e6d9,glass=0x5c6e73;
const pane=(B,p,x,y,z,w,h,n=2)=>{
 band(B,p,x,y,z,w,h,frame);band(B,p,x,y+.095,z-.018,w-.18,h-.19,glass);
 for(let i=1;i<n;i++)band(B,p,x+w*(i/n-.5),y+.08,z-.031,.055,h-.16,frame);
 band(B,p,x,y,z-.037,w+.09,.07,0xabaaa1)
};
const rect=(B,p,l,r,f,t,y,c)=>B.quad(at(p,l,y,f),at(p,r,y,f),at(p,r,y,t),at(p,l,y,t),c,undefined,[0,1,0]);
function wallBase(b,p,l,H,wall){
 band(b.concrete,p,0,-1.2,0,l,1.81,stone,[0,0,l/2,.7]);
 band(b.solid,p,0,.60,0,l,H-.60,wall)
}
function club(b,g,o){
 const B=b.solid,{p,l}=o.main,H=5.68,mould=0x594d45,wall=0x897c70;
 footprint(null,b,o,4.64,o.snow?0xe2e6e9:0x575250);
 for(const e of o.edges){
  wallBase(b,e.p,e.l,e===o.main?H:4.71,wall);
  if(e!==o.main){
   const first=o.outline[e.j],last=o.outline[(e.j+1)%o.edges.length];
   const cap=pt=>H-.06-.94*Math.max(0,Math.min(1,((pt.x-p.x)*p.fx+(pt.y-p.z)*p.fz)/22.82));
   B.quad(at(e.p,-e.l/2,4.69),at(e.p,e.l/2,4.69),at(e.p,e.l/2,cap(last)),at(e.p,-e.l/2,cap(first)),wall);
   band(B,e.p,0,4.59,-.025,e.l+.02,.13,mould);
   if(Math.abs(e.alignment)<.5)for(let k=0;k<4;k++)pane(B,e.p,(k-1.5)*e.l*.19,1.29,-.042,1.42,1.54);
   continue
  }
  for(let y=.78;y<H-.06;y+=.22)band(B,p,0,y,-.012,l-.05,.019,0x776b61);
  band(B,p,0,H-.15,-.06,l+.12,.14,mould);
  band(B,p,0,3.55,-.075,l*.86,1.59,frame);band(B,p,0,3.61,-.09,l*.85,1.47,0x4d4843);
  sign(g,p,0,4.4,-.115,l*.79,1.15,'Listvyanka Club','#e8e4d8','','italic 90px Georgia',1);
  for(let i=0;i<5;i++){const x=(i-2)*2.46;pane(B,p,x,1.04,-.076,2.38,2.24,2)}
  const w=l*.88;
  B.box(p,0,-.22,-1.14,w,1.12,2.42,stone);b.solid.contact?.stepTop(B);
  rect(B,p,-w/2,w/2,-2.36,.06,.915,o.snow?0xe1e7eb:0x897969);
  for(let side of [-1,1]){
   const x0=side<0?-w/2:1.04,x1=side<0?-1.04:w/2,L=x1-x0;
   B.contact?.edge(at(p,x0,.92,-2.30),at(p,x1,.92,-2.30),.058,.93,'club-terrace-rail');
   for(let h of [1.01,1.77])band(B,p,(x0+x1)/2,h,-2.34,L,.094,frame);
   for(let j=0;j<=4;j++){
    const x=x0+j*L/4;B.box(p,x,.92,-2.30,.10,.95,.11,frame);
    if(j===4)continue;const a=x+L/4-.045;
    B.rod(at(p,x+.045,1.11,-2.31),at(p,a,1.71,-2.31),.041,frame,4);
    B.rod(at(p,a,1.11,-2.31),at(p,x+.045,1.71,-2.31),.041,frame,4)
   }
  }
  steps(b,p,0,-.09,-3.98,1.95,1.64,.99,6,o.snow)
 }
 // Sheltered one-storey frontage; shallow roof behind the square sign fascia.
 const e=o.main,p0=e.p,roof=o.snow?0xe3e9ed:0x68594e;
 B.quad(at(p0,-7.76,H-.08,.12),at(p0,7.74,H-.08,.12),at(p0,7.61,4.74,22.72),at(p0,-7.84,4.74,22.72),roof);
 return H
}
function cafe(b,g,o){
 const B=b.solid,{p}=o.main,H=4.96;
 footprint(null,b,o,3.96,o.snow?0xe6e9e9:0x796c59);
 for(const e of o.edges){
  let P=e.p,j=e.j,h=j===1||j===0||j===2||j===7?4.04:H;
  wallBase(b,P,e.l,h,cream);
  if(j===3||j===1){
   band(B,P,0,.73,-.032,e.l,.12,trim);band(B,P,0,h-.23,-.032,e.l,.09,trim);
   for(let x of [-1,1])band(B,P,x*(e.l/2-.095),.61,-.027,.15,h-.61,trim);
   if(j===1){
    pane(B,P,-.63,1.27,-.071,3.80,1.56,3);band(B,P,-.62,3.04,-.05,5.5,.51,0xd7bd88);
    band(B,P,2.34,.51,-.034,1.18,2.38,trim);pane(B,P,2.34,1.33,-.055,.88,1.02,1)
   }else{
    pane(B,P,1.47,1.32,-.051,4.01,1.65,3);band(B,P,1.28,3.40,-.046,5.05,1.03,0xeee7d5);
    sign(g,P,1.28,3.93,-.079,4.43,.78,'КАФЕ','#4c4a43','','600 95px Georgia',5);
    band(B,P,-3.7,.58,-.052,1.32,2.53,trim);pane(B,P,-3.70,1.66,-.075,1.02,1.09,1);
    band(B,P,-2.26,1.6,-.06,.9,1.28,0xd5ccaf)
   }
  }else if(j===4||j===0){
   for(let k=0;k<(j===4?4:2);k++)pane(B,P,(k-(j===4?1.5:.5))*e.l*.21,1.33,-.038,1.54,1.37)
  }
 }
 const cover=o.snow?0xe3e7e8:0x75524b,metal=o.snow?0xd4dcdf:0x786159;
 // Existing jagged ground plan: two adjacent lengths, each gets its own
 // roof. Vertices follow the survey within 0.25 m, not a roof over the notch.
 function gable(l,r,f,t,h,rise){
  const m=(l+r)/2,pt=(x,y,z)=>at(p,x,y,z);
  B.quad(pt(l,h,f),pt(m,h+rise,f),pt(m,h+rise,t),pt(l,h,t),cover);
  B.quad(pt(m,h+rise,f),pt(r,h,f),pt(r,h,t),pt(m,h+rise,t),cover);
  B.tri(pt(l,h,f+.11),pt(r,h,f+.11),pt(m,h+rise,f+.11),cream);
  B.tri(pt(l,h,t-.11),pt(m,h+rise,t-.11),pt(r,h,t-.11),cream);
  B.rod(pt(l,h+.035,f),pt(m,h+rise+.035,f),.063,trim,5);
  B.rod(pt(m,h+rise+.035,f),pt(r,h+.035,f),.063,trim,5);
  B.rod(pt(m,h+rise+.045,f),pt(m,h+rise+.045,t),.055,metal,5)
 }
 // The short room has an eave facing the street, not another front gable.
 const L=-12.84,R=-5.34,F=-3.78,T=9.10;
 B.quad(at(p,L,4.08,F),at(p,R,4.08,F),at(p,R,5.49,T),at(p,L,5.49,T),cover);
 for(const a of [L+.10,R-.10])B.tri(at(p,a,4.04,F+.10),at(p,a,4.04,T-.10),at(p,a,5.46,T-.10),cream);
 B.quad(at(p,L+.1,4.03,T-.13),at(p,R-.1,4.03,T-.13),at(p,R-.1,5.47,T-.13),at(p,L+.1,5.47,T-.13),cream);
 B.rod(at(p,L,4.08,F),at(p,R,4.08,F),.06,trim,5);
 gable(-5.60,5.64,-.18,22.92,H,1.55);
 // Three tall dark flues stand at the joint of the two warm plaster volumes.
 for(let i=0;i<3;i++){const x=-5.92+i*.26;B.rod(at(p,x,3.98,1.21),at(p,x,6.12+i*.20,1.21),.074,trim,7)}
 // The short light terrace rail is independent of the building, not a fence across the open lot.
 const P=o.edges[1].p;
 for(let h of [.31,.97])band(B,P,-.8,h,-2.20,4.9,.09,frame);
 for(let j=0;j<10;j++){let x=-3.2+j*.54;B.rod(at(P,x,.34,-2.18),at(P,x+.47,.94,-2.18),.037,frame,4);B.rod(at(P,x+.47,.34,-2.18),at(P,x,.94,-2.18),.037,frame,4)}
 return H
}
// Only the photographed clear strip immediately in front of the cafe windows: no vegetation cut behind the building or at the club.
export function clearCafeDoor(x,z){
 if(x<21448||x>21467||z<32838||z>32857)return false;
 const a=x-21458.75,b=z-32846.60,u=a*.7205+b*.6935,v=a*.6935-b*.7205;
 return u> -5.3&&u<5.4&&v> -4.8&&v<-.3
}
export function frontage31(world,b,g,id,point,poly){
 if(id!==793644856&&id!==907753041)return false;
 let area=poly.reduce((n,[x,z],i)=>{const [u,v]=poly[(i+1)%poly.length];return n+x*v-z*u},0);
 const path=(area>0?poly.slice().reverse():poly.slice()).flat();
 const o=survey(world,[id,point.s,point.d,'',path]);const H=id===793644856?club(b,g,o):cafe(b,g,o);
 // The existing footprints remain solid from terrain level (two-metre high
 // background colliders where the native far plan selects that optimisation).
 b.solid.contact?.house(id,poly,o.y-3,H+3);
 return true
}