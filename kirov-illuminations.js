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
 // One strip, same texel budget as the four repeated panels. Silhouettes
 // are drawn only when the winter sector loads. Order beyond the gate is approximate.
 return boardTexture(small?1024:2048,small?128:256,(c,w,h)=>{
  c.scale(w/2400,h/300);const line=pen(c);
  // Organ hall, Moscow Gate, Alexander III and House of Europe.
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
  // A 150-unit bay for each of the other twelve subjects. Keep generous
  // dark gaps between lights for the phone mip levels.
  const panel=(shell,detail,glass)=>{
   c.translate(150,0);trim(shell);line(detail,3.8,white);if(glass)line(glass,3.5,warm)
  };
  c.translate(450,0);
  // Okhlopkov theatre, domed centre and paired side pavilions.
  panel('M8 300V198H23V181H38V157Q42 117 75 114Q108 117 112 157V181H127V198H142V300Z',
   'M39 158H111M31 200L75 166L119 200ZM26 209H124M39 218V276M56 218V276M94 218V276M111 218V276M22 284H128M75 114V96',
   'M16 220V263M134 220V263M66 276V242Q75 230 84 242V276M59 150Q63 122 75 115Q87 122 91 150');
  // Zagursky theatre, fly tower and low glass foyer.
  panel('M8 300V219H25V175H57V133H111V204H140V238H132V300Z',
   'M59 146H109M24 205H114M11 231H139M19 240V278M54 240V278M89 240V278M124 240V278M9 286H140',
   'M68 158V185M82 158V185M96 158V185M32 247V271M42 247V271M66 247V271M77 247V271M101 247V271M112 247V271');
  // Aviation plant, aircraft above sawtooth assembly halls.
  panel('M8 300V223L47 198V223L86 198V223L125 198V224H142V300Z',
   'M11 234H138M19 276H132M73 109Q76 97 80 109L83 134L134 161V168L82 153L80 177L94 188H59L73 177L71 153L17 168V161L70 134Z',
   'M24 245V264M40 245V264M56 245V264M72 245V264M88 245V264M104 245V264M120 245V264');
  // Church of the Exaltation of the Cross.
  panel('M9 300V213H25V141H34L46 79L58 141H66V204H79V168Q63 151 100 124Q137 151 121 168V204H139V300Z',
   'M46 81V55M36 66H56M100 124V102M91 110H109M25 150H65M25 197H65M81 168H119M13 222H138M12 235H137M36 300V270Q45 243 55 270V300',
   'M39 184V166Q46 151 53 166V184M93 177V199M107 177V199M83 250V277M104 250V277M125 250V277');
  // Circum-Baikal railway tunnel.
  panel('M7 300V223H19V198H34V184H117V198H132V223H143V300H111V256A36 36 0 0 0 39 256V300Z',
   'M13 233H30M120 233H138M28 293V255A47 47 0 0 1 122 255V293M32 195H118M55 300L70 268M95 300L80 268',
   'M75 205V220M44 214L53 227M106 214L97 227M13 257H28M123 257H138M60 289H90M66 278H84');
  // Epiphany cathedral with a belfry and five cupolas.
  panel('M8 300V196H16V138L32 80L48 138V201H56V158Q39 144 66 124Q89 145 77 158V178H86V121Q64 103 99 76Q134 103 112 121V178H119V158Q104 144 129 124Q154 144 139 158V300Z',
   'M99 77V50M89 61H109M32 80V58M24 67H40M16 140H48M84 121H114M57 180H140M12 210H139M10 222H139M77 300V262Q96 218 115 262V300',
   'M26 181V159Q32 148 38 159V181M95 136V164M107 136V164M30 245V277M54 245V277M127 245V277');
  // Babr with the sable, on the granite pedestal.
  panel('M8 300V275L24 258H118L140 275V300Z',
   'M19 258L33 239L48 210L42 189L25 180L12 169L25 159L27 142L45 152L57 146L60 161Q75 186 112 183Q144 193 126 222L114 254H102L108 223L92 210L68 214L64 253H51L53 224L31 258M124 192Q143 182 140 163Q136 148 121 169M16 277H135',
   'M28 170L34 168M22 181L14 197L22 200L33 191L40 203M63 181L56 190M79 188L73 198M98 191L93 201');
  // Power station and dam.
  panel('M8 300V215H26V165H86V201H139V300Z',
   'M28 177H85M9 217H140M16 254V228H35V254M49 254V228H68V254M82 254V228H101V254M115 254V228H134V254M12 270Q27 261 42 270T72 270T102 270T132 270',
   'M36 189V206M49 189V206M62 189V206M75 189V206M106 201L120 136L135 201M100 157H140M105 172H135M12 286Q27 277 42 286T72 286T102 286T132 286');
  // Glazkovsky bridge.
  panel('M7 300V194H143V300Z',
   'M8 207H142M11 260Q39 168 67 260M83 260Q111 168 139 260M64 258H86L81 217H69ZM18 196V159H35M132 196V159H115M9 275H141',
   'M20 211V235M36 211V218M56 211V236M93 211V235M112 211V218M130 211V235M25 287H60M92 287H128');
  // Volkonsky house.
  panel('M9 300V196L37 166H54L75 144L96 166H113L141 196V300Z',
   'M10 197H140M34 195L75 167L115 195M12 210H139M45 219V289M106 219V289M53 236H98M55 289V248H96V289M11 288H140',
   'M22 229H33V266H22ZM118 229H129V266H118ZM69 221V236M83 221V236M75 250V286');
  // Russo-Asiatic Bank.
  panel('M8 300V173H23Q28 127 52 140L63 165H104V149H127V173H142V300Z',
   'M11 181H139M9 199H141M13 242H136M23 294V267Q38 246 53 267V294M72 294V267Q84 246 96 267V294M110 294V267Q122 246 134 267V294M60 173V299',
   'M30 173Q38 143 49 173M24 211V229M42 211V229M77 211V229M97 211V229M118 211V229');
  // Monument to the wives of the Decembrists.
  panel('M19 300V278H32V256H119V278H132V300Z',
   'M49 255Q59 225 54 192L43 175Q44 158 63 148L64 135Q50 122 64 105Q81 92 90 108L91 126L83 139L87 149Q112 160 102 188L88 192Q85 223 108 255ZM29 279H122M64 150L79 167L88 151M53 169L75 192L98 173',
   'M59 190L86 191M71 199L64 241M81 204L90 243M56 115L90 113');
 });
}
