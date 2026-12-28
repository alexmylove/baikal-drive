// Irkutsk, December 2026. A quarter turn of the garland unwound onto
// a 500 × 1300 grid. Original paths traced by eye from the supplied views.
import {boardTexture} from './mesh.js';

const warm='#ffc25c',white='#fffcf2',ice='#f4ecff';
function pen(c){
 c.lineCap=c.lineJoin='round';
 return (path,w=4,color=warm,fill=false)=>{
  const shape=typeof path==='string'?new Path2D(path):path;
  if(fill){c.fillStyle=color;c.fill(shape)}
  c.lineWidth=w;c.strokeStyle=color;c.stroke(shape);
 };
}
function dot(c,x,y,r,color=white){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function flake(c,x,y,r,n=8){
 c.save();c.translate(x,y);c.scale(r/32,r/32);const line=pen(c);
 for(let i=0;i<n;i++){
  c.rotate(Math.PI*2/n);
  line('M0 0 L0 33 M-8 15 L0 24 L8 15 M-7 8 L0 14 L7 8',3,ice);
  dot(c,0,33,2.4);
 }
 c.restore();
}
function scroll(c,x,y,scale,flip=1,angle=0){
 c.save();c.translate(x,y);c.scale(scale*flip,scale);c.rotate(angle);
 const line=pen(c);
 line('M-42 32 C-4 30 39 19 40 -17 C41 -46 7 -45 8 -23 C9 -9 29 -15 20 -25 M-33 25 C0 17 20 9 10 -6 C3 -18 -9 -12 -6 -3 C-4 6 6 0 2 -4',5);
 line('M-41 31 Q-18 17 -16 -3 Q-19 -31 -39 -16 C-52 -3 -29 6 -29 -6 M-35 33 Q-4 40 14 29 Q36 16 42 21 Q52 25 43 31',3.3,white);
 line('M-40 24 C-52 21 -58 2 -49 1 C-39 1 -47 16 -40 24',3);
 c.restore();
}
function babr(c){
 const line=pen(c);
 // Swept, striped tail, weight-bearing haunch and forward raised paw.
 const body='M117 1086 C72 1056 104 1005 53 990 C65 972 104 980 110 1010 C125 1052 125 1060 145 1061 Q178 1040 222 1035 L246 988 L244 965 Q248 949 263 967 L286 965 L300 968 Q310 950 314 966 L314 982 L321 991 L319 1006 L306 1012 Q345 1038 327 1084 L354 1076 Q379 1074 392 1094 L401 1114 Q405 1124 392 1118 L372 1103 L332 1111 Q307 1115 295 1105 L241 1111 Q219 1106 202 1117 L180 1158 L216 1182 Q244 1183 242 1203 L207 1205 L150 1176 Q135 1167 144 1140 Q131 1167 95 1175 L99 1202 L121 1202 Q137 1206 134 1222 L77 1225 L61 1165 L78 1154 Q79 1104 117 1086 Z';
 line(body,10,'#905d27');line(body,7.6,white);
 c.setLineDash([.68,3.8]);line(body,8.3,'#ffdea2');c.setLineDash([]);
 line(body,2.1,'#b16e2a');
 line('M117 1086 Q128 1070 145 1061 M271 1000 L298 1003 L315 997 M251 978 Q283 983 292 990 M264 994 L276 987 M302 986 L311 989 M252 997 C262 1020 298 1031 312 1066 M268 1010 Q290 1056 303 1072 M270 1016 L263 1081 L255 1072 M298 1106 L279 1080 M224 1111 Q217 1081 204 1070 M203 1113 Q198 1094 182 1083 M183 1111 Q162 1097 152 1086 M177 1114 Q162 1114 145 1101 M144 1142 Q174 1121 157 1106 M153 1176 L165 1188 L183 1187 M68 1175 L88 1190 M76 1211 L87 1222 M85 986 L98 1007 L83 1001 M105 1025 L89 1017 M115 1046 L94 1036 M124 1061 L101 1053',4.4);
 line('M304 1007 Q330 1006 335 1023 L350 1066 M284 1006 Q316 1032 313 1080 M279 1035 Q286 1064 289 1076 M120 1152 Q133 1110 124 1102',3,white);
 dot(c,300,992,4);dot(c,272,987,3);
 // Sable below the raised paw.
 line('M293 1148 L304 1154 L305 1143 L319 1154 Q342 1137 365 1156 Q387 1165 399 1196 Q413 1245 394 1253 Q376 1256 365 1231 L376 1232 Q390 1242 386 1221 L364 1193 Q351 1201 345 1189 L339 1214 L309 1214 Q303 1207 315 1203 L324 1195 L311 1186 L290 1199 L279 1196 L293 1180 L304 1175 L285 1165 Z',5,white);
 line('M328 1158 Q328 1181 341 1187 M355 1163 L373 1178 M363 1194 L374 1184',3);
}
function town(c){
 const line=pen(c);
 line('M188 853 L188 788 L202 788 L202 764 L213 786 L227 786 L250 754 L273 786 L286 786 L298 764 L298 789 L312 789 L312 853 Z M184 850 H316 M189 798 H311 M193 807 H307 M193 837 H307 M221 786 H279 M250 751 V742',4,ice);
 for(let x=199;x<311;x+=13)line(new Path2D('M'+x+' 816v14'),5,white);
 dot(c,250,775,4.7);
 for(let k=-2;k<=2;k++)scroll(c,250+k*43,892,.54,k<0?-1:1,1.1);
}
export function garland(small){
 return boardTexture(small?512:1024,small?1024:2048,(c,w,h)=>{
  c.scale(w/500,h/1300);
  const line=pen(c);
  for(let i=0;i<38;i++){
   const x=(i+.5)*500/38;
   for(let j=14+(i*37%13);j<1296;j+=10){
    const t=.76+Math.cos(j*11+i*17)*.24;
    c.globalAlpha=t;dot(c,x+Math.sin(j*.026+i)*1.6,j,(small?1.86:1.27)+t*.53,'#ffbe49');
   }
  }
  c.globalAlpha=1;
  c.save();c.translate(250,0);c.scale(1.148,1);c.translate(-250,0);
  for(const s of [-1,1]){
   c.save();c.translate(250,0);c.scale(s,1);
   c.setLineDash([2,7]);
   line('M12 0 C19 258 26 403 250 423 M36 0 C37 240 48 376 250 408 M0 420 Q116 528 250 462 M0 652 Q94 780 250 675 M0 663 Q144 802 250 685 M0 912 Q184 940 250 785',4.5);
   c.setLineDash([]);
   for(let j=0;j<11;j++){
    c.save();c.translate(75+1.19*j*j,45+32*j);
    c.scale(3.2-j*.156,1);dot(c,0,0,10.4+j*.22);c.restore();
   }
   for(let j=1;j<=6;j++)dot(c,j*38,644+65*Math.sin(j/6*Math.PI),9.2);
   for(let j=1;j<5;j++)dot(c,j*44,364+56*Math.sin(j*.42),9.2);
   scroll(c,83,502,1.02,-1,.86);scroll(c,160,770,1.12,-1,.76);
   scroll(c,94,827,.51,-1,1.2);scroll(c,223,1052,.69,-1,.92);
   flake(c,178,623,39);
   c.restore();
  }
  // Three rows of warm lozenges between the falling strings and
  // the middle garland in the supplied front view. No new lights.
  for(const k of [-1,1]){
   c.save();c.translate(250,0);c.scale(k,1);
   for(const [x,y,a,b] of [[85,431,37,44],[141,538,32,49],[61,604,24,36]]){
    c.save();c.translate(x,y);
    const diamond=new Path2D();
    diamond.moveTo(0,-b);diamond.lineTo(a,0);diamond.lineTo(0,b);diamond.lineTo(-a,0);diamond.closePath();
    line(diamond,4,warm);c.scale(.66,.68);line(diamond,3.8,white);flake(c,0,0,20,6);c.restore()
   }
   c.restore()
  }
  for(const j of [345,373,400])dot(c,250,j,9.3);
  line('M250 408 l43 35 -43 34 -43 -34 Z M250 419 l28 24 -28 24 -28 -24 Z',4,ice);
  flake(c,250,443,23);
  line('M250 478 L242 510 L227 522 L222 553 H278 L273 522 L258 510 Z M220 563 H280 V589 H220 Z M216 600 H284 M235 548 V526 H265 V548 M250 600 V648 M230 611 L250 635 L270 611',4.6,white);
  flake(c,250,650,22);flake(c,250,740,45);
  town(c);c.restore();
  for(const s of [-1,1]){
    scroll(c,250+208*s,1147,.72,s,.56);
    scroll(c,250+216*s,978,.84,-s,1.34);
    scroll(c,250+121*s,963,.58,-s,.52);
  }
  c.save();c.translate(250,1088);c.scale(1.13,.91);c.translate(-250,-1100);babr(c);c.restore();
  // Optical spill within each strand. The glow remains on the surface
  // so its cost is independent of viewport resolution and fragment count.
  const img=document.createElement('canvas');img.width=w;img.height=h;
  const g=img.getContext('2d');g.drawImage(c.canvas,0,0);
  g.globalCompositeOperation='source-in';g.fillStyle='#ffae20';g.fillRect(0,0,w,h);
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-over';
  c.filter='blur('+(small?2:4)+'px)';c.globalAlpha=small?.59:.39;c.drawImage(img,0,0);
  c.filter='blur('+(small?6:12)+'px)';c.globalAlpha=.23;c.drawImage(img,0,0);
  c.filter='none';c.globalAlpha=1;c.globalCompositeOperation='source-over';
 });
}
export function skyline(small){
 return boardTexture(small?512:1024,small?256:512,(c,w,h)=>{
  c.scale(w/600,h/300);const line=pen(c);
  const trim=p=>{line(p,12,'#171219',true);line(p,2.3,white)};
  trim('M5 300 V189 H24 V145 H36 V105 L43 97 L53 47 L63 97 L70 105 V145 H82 V189 H98 V300 Z');
  line('M17 220 H82 M28 194 H79 M26 165 H82 M40 130 H66 M53 86 V22 M47 30 H59 M49 185 V172 H57 V185 M42 270 V241 Q53 214 64 241 V270',3,white);
  trim('M108 300 V220 H119 V131 L124 107 L129 125 Q220 104 303 125 L310 103 L316 132 V224 L326 300 H305 V171 Q218 151 130 171 V300 Z');
  line('M124 217 V132 Q219 110 310 132 V219 M128 166 Q219 146 310 166 M124 235 V285 M314 235 V285',2.4,white);
  c.fillStyle=white;c.font='bold 25px Georgia';c.textAlign='center';
  [...'ИРКУТСК'].forEach((ch,j)=>{c.fillText(ch,150+j*22,150+7*Math.pow((j-3)/3,2))});
  for(const k of [119,311]){
   line('M'+k+' 118 v-30 m-5 7 h10 m-5 -12 v-9',2.2,ice);
   dot(c,k,81,3.5,warm)
  }
  for(let j=0;j<7;j++)dot(c,141+24*j,121+8*((j-3)/3)**2,2.1,warm);
  trim('M340 300 V247 H354 V188 H381 V165 H426 V188 H454 V245 H468 V300 Z');
  line('M351 202 H457 M350 236 H460 M348 256 H459 M402 167 V109 L399 90 L411 75 L419 94 L414 115 V167 M385 294 V271 Q402 244 421 271 V294',3);
  for(let i=0;i<6;i++)line('M'+(369+i*14)+' 207 V231',3);
  trim('M476 300 V230 H484 V205 L504 184 L527 204 L547 184 L570 204 V236 H592 V300 Z');
  line('M482 218 H574 M486 243 H585 M497 232 V221 M515 232 V221 M533 232 V221 M551 232 V221 M495 290 V254 H510 V290 M542 290 V254 H557 V290',3,white);
 });
}
