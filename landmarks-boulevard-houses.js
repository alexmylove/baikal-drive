// The avenue west of Lenina. The residential blocks follow the kinks of
// the real footprints instead of sharing the street's average heading.
import {PI,TAU,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {zinc,iron,chalk,alloy,deep,putty} from './landmarks-quay-tools.js';

const cream=0xece7da,stone=0xc8c1ad,plum=0x774038,sand=0xc4ac85;
const mint=0xadd4be,lead=sheet(0x646560),charcoal=0x3e4242,oak=0x784c35;
const white=0xeaeae5,grey=0x90908a;

function casing(b,x,y,w,h,balcony=false,detail=true){
  if(!balcony){
    b.pane(x,y,.031,w,h,{panes:w>1.91?3:2,frame:white,sill:detail,detail:false,lintel:0});
    return;
  }
  b.panel(x,y-.344,.023,w+.369,.201,1.128,grey);
  b.panel(x,y-.166,1.076,w+.411,.953,.117,0xcac0a4,.79+b.random()*.195);
  b.pane(x,y+.775,1.095,w+.375,1.858,{panes:4,frame:white,sill:false,detail:false,lintel:.744});
  for(const s of sides)b.box(x+s*(w+.216)/2,y-.262,.633,.124,2.964,1.134,stone);
  b.panel(x,y+2.617,.019,w+.472,.153,1.241,b.winter?snow:lead);
}

function vents(b,w,h){
  for(let j=0;j<Math.ceil(w/8.32);j++){
    const x=(j+.5)*w/Math.ceil(w/8.32)-w/2;
    b.box(x,h+.528,-7.143,1.192,1.737,.895,grey);
    b.box(x,h+2.241,-7.143,1.354,.144,1.063,b.winter?snow:lead);
  }
}

export function mintBlock(b,id){
  b.shell(id,12.841,mint,{stone:plum,skirt:1.074,roof:lead,lift:-.21},(i,w,h)=>{
    const main=i===2,face=main||i===1;
    const n=w>40?22:3;
    b.panel(0,h-.541,.034,w,.281,.209,0xcde1cf);
    b.panel(0,h-.168,.003,w,.158,.393,b.winter?snow:lead);
    for(let k=0;k<4;k++)b.panel(0,.098+k*.238,.014,w,.136,.047,0x6a3832);
    if(w<21){
      for(let f=0;f<3;f++)casing(b,4.234,1.553+f*3.67,1.737,1.863,false,true);
      if(i===3)b.address(6.32,2.674,.067,'ЛЕНИНА','40');
      return;
    }
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5),entry=j%6===2;
      for(let f=0;f<3;f++){
        if(f===0&&entry){
          b.panel(x,.256,.039,1.713,2.547,.114,0x779784);
          b.panel(x,.302,.163,1.414,2.416,.074,0x4d6358);
          b.panel(x,2.899,.019,2.734,.166,1.304,b.winter?snow:lead);
          b.steps(x,-.256,.079,2.254,.602,4);
        }else casing(b,x,1.582+3.696*f,entry?1.108:j%3===0?2.151:1.51,1.832,false,face);
      }
      if(face&&(j%5===1||j===17))b.condenser(x+1.23,4.36+(j%3)*1.47,.096);
    }
    if(main){
      b.roof(0,h,-7.983,w+.45,1.548,16.299,b.winter?snow:lead,w-13.243);
      vents(b,w,h);
      for(const x of [-35.872,-15.862,15.816,35.889])b.pipe(x,h-.16,.216,zinc,.136);
      b.address(35.168,2.893,.18,'ЛЕНИНА','40');
    }
  });
}

function retail(b,x,w,entry){
  b.panel(x,.316,.044,w-.136,3.319,.093,charcoal);
  b.pane(x,entry?.39:.795,.174,w-.288,entry?3.062:2.556,
    {panes:entry?2:3,frame:lead,lintel:.782,sill:false,detail:false});
  if(entry){
    b.steps(x,-.138,.244,w,.533,3);
    b.panel(x,3.594,.149,w+.509,.224,1.298,b.winter?snow:lead);
  }
}
export function curve(b,id){
  const plaster=0xbcb9a9;
  b.shell(id,16.908,plaster,{skirt:.41,stone:0x716966,roof:lead,lift:-.083},(i,w,h)=>{
    const front=i===1||i===2||i===3;
    b.panel(0,h-.427,.11,w,.352,.125,0xd1cdc0);
    b.panel(0,h-.114,.061,w,.119,.272,b.winter?snow:lead);
    b.panel(0,.393,.012,w,3.791,.034,0x837467);
    b.panel(0,4.022,.022,w,.224,.183,0xd6cfc3);
    if(i===0||i===4){
      for(let j=0;j<4;j++)casing(b,-3.334,5.024+j*2.961,1.43,1.623);
      if(i===0)b.address(-5.291,3.102,.132,'КАРЛА МАРКСА','20');
      return;
    }
    const n=Math.max(2,Math.round(w/3.614));
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5),width=w/n;
      for(let f=0;f<4;f++){
        const loggia=front&&j%5===1;
        casing(b,x,5.047+f*2.949,loggia?2.716:j%3?.5+1.163:2.192,1.641,loggia,front);
      }
      if(front)retail(b,x,width,j%4===2);
      else casing(b,x,1.38,1.535,1.829,false,false);
    }
    if(i===3){
      b.sign(-9.784,3.665,.264,4.012,.649,'АНТЕЙ','#f1e2c9','#453e33','Georgia',.75);
      vents(b,w,h);
    }
    if(i===1){
      for(const [x,name] of [[-11.069,'П. Ф. МОСКОВСКИХ'],[-8.909,'П. Я. СЕМЁНОВУ'],[-4.021,'Л. М. ШАФИРОВУ']]){
        b.panel(x,1.638,.228,.744,.64,.097,0x393631);
        b.sign(x,1.758,.334,.68,.362,name,'#cab994');
      }
    }
  });
}

export function oldAlmaz(b,id){
  // Former Almaz restaurant by Trud. The rebuilt hall behind the glass
  // ribbon is taller than the lower, projecting banquet-hall volume.
  b.shell(id,12.89,0x948f82,{stone:0x65625a,skirt:.711,roof:lead,lift:-.249},(i,w,h)=>{
    b.panel(0,h-.931,.021,w,1.013,.126,0xe5e3d8);
    b.panel(0,h-2.924,.028,w,1.94,.09,0x797870);
    if(w<6.013)return;
    const n=Math.round(w/2.39);
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      b.pane(x,7.722,.096,w/n-.018,1.781,{frame:zinc,lintel:0,panes:2,sill:false,detail:false});
      if(j%3!==2)b.pane(x,2.391,.056,1.989,3.406,
        {frame:putty,lintel:.708,panes:2,sill:false,detail:false});
    }
  });
}

export function almazWing(b,id){
  b.shell(id,7.539,grey,{stone:0x696969,skirt:.851,roof:lead,lift:-.241},(i,w,h)=>{
    if(i>2)return;
    const n=Math.round(w/2.046);
    for(let j=0;j<n;j++){
      const x=w*((j+.5)/n-.5);
      b.pane(x,5.172,.04,w/n-.03,1.639,{panes:1,lintel:0,sill:false,frame:white,detail:false});
      if(i===1||j%9<5)b.pane(x,1.238,.066,w/n-.059,3.142,
        {panes:1,lintel:.718,sill:false,frame:white,detail:false});
    }
    b.panel(0,4.926,.023,w,.197,.183,0x76736c);
    b.panel(0,7.16,.025,w,.308,.158,0xa7a49d);
    if(i===1){
      b.panel(0,1.146,.092,6.972,3.318,.181,shadowDoor);
      b.pane(0,1.159,.289,5.688,3.047,{panes:4,frame:white,sill:false,detail:false});
      b.steps(0,-.061,.094,6.241,1.189,7);
    }
  });
}
const shadowDoor=0x36393a;

