import {solidAt,padAt} from './landmarks-contact.js';
import * as T from 'three';
import {PI,sides,glass,sheet,metal,snow} from './landmarks-masonry.js';
import {Sculpture} from './landmarks-babr.js';
import {Batch,boardTexture} from './mesh.js';
import {rng} from './route.js';
import {footprints} from './landmarks-quay-paths.js';

export const iron=sheet(0x444646),zinc=sheet(0xa6a6a0),alloy=metal(0xbab9af);
export const chalk=0xefe9dc,deep=0x373d40,putty=0xc9c6be;
const shades=[0x65818c,0x597686,0x456372,0x4f6169,0x80939e,0x76838a,0x70858f,0x45596b,0x7d8c8f];

export class Quay extends Sculpture {
  constructor(route,winter,index,mats){
    super(winter);
    this.r=route;
    this.base=route.at(index*250);
    this.index=index;
    this.random=rng(4117+index*709);
    this.mats=mats;
    this.signs=[];
    this.paving=new Batch();
    this.lawn=new Batch();
  }
  point(s,d,h=0){
    const p=this.r.at(s,d),o=this.base;
    return [p.x-o.x,p.y-o.y+.118+h,p.z-o.z];
  }
  place(s,d,yaw,build){
    this.at(...this.point(s,d),PI/2-this.r.at(s).h+yaw,build);
  }
  // The original OSM edge number is retained no matter which direction
  // the source polygon was traced. In the callback +Z always points out.
  shell(id,h,wall,style,build){
    const {skirt=.55,stone=0x857a70,roof=sheet(0x736c66),lift=0}=style;
    const ring=footprints[id].map(([x,z])=>new T.Vector2(x-this.base.x,z-this.base.z));
    const area=T.ShapeUtils.area(ring),point=new T.Vector2();
    for(const a of ring)point.add(a);
    point.divideScalar(ring.length);
    const station=this.r.past(point.x+this.base.x,point.y+this.base.z);
    const y=this.r.at(station.s).y-this.base.y+.105+lift;
    const top=ring.map(p=>[p.x,y+h,p.y]);
    for(const [a,i,j] of T.ShapeUtils.triangulateShape(ring,[]))
      this.face(top[a],top[j],top[i],null,this.winter?snow:roof);
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      const a=ring[area<0?i:j],c=ring[area<0?j:i],len=a.distanceTo(c);
      if(len<.01)continue;
      this.at((a.x+c.x)/2,y,(a.y+c.y)/2,Math.atan2(a.y-c.y,c.x-a.x),()=>{
        this.panel(0,-5,0,len,5+skirt,0,stone);
        this.panel(0,skirt,0,len,h-skirt,0,wall);
        build?.(i,len,h);
      });
    }
  }
  transform(x,y,z){
    return [this.x+this.cos*x+this.sin*z,this.y+y,this.z+this.cos*z-this.sin*x];
  }
  sign(x,y,z,w,h,lines,ink='#fff',bg='',face='Arial',size=.74){
    lines=Array.isArray(lines)?lines:[lines];
    this.signs.push({p:[this.transform(x-w/2,y,z),this.transform(x+w/2,y,z),
      this.transform(x+w/2,y+h,z),this.transform(x-w/2,y+h,z)],
      w,h,lines,ink,bg,face,size});
  }
  address(x,y,z,street,n){
    this.panel(x,y,z,1.52,.374,.045,0xdddcd7);
    this.sign(x-.157,y+.024,z+.051,1.144,.326,street,'#f3f5ef','#215466','Arial',.57);
    this.sign(x+.57,y+.024,z+.051,.333,.326,n,'#f3f5ef','#215466','Arial',.77);
  }
  // Label atlas is generated once per block. No requests for external fonts,
  // maps, business logos or photographs are made in the game.
  addLabels(root){
    if(!this.signs.length || typeof document==='undefined')return;
    const batch=new Batch(),width=1024,tiles=new Map();
    let x=4,y=4,row=0;
    for(const label of this.signs){
      const {w,h,lines,ink,bg,face,size}=label;
      const key=JSON.stringify([lines,ink,bg,face,size]);
      let tile=tiles.get(key);
      if(!tile){
        const scale=Math.min(768/w,192/h,Math.max(58/h,111));
        const l=Math.round(scale*w),t=Math.round(scale*h);
        if(x+l>width-4){x=4;y+=row+7;row=0;}
        tile={x,y,l,t,lines,ink,bg,face,size};tiles.set(key,tile);
        x+=l+7;row=Math.max(row,t);
      }
      label.tile=tile;
    }
    const height=Math.ceil((y+row+4)/64)*64;
    const map=boardTexture(width,height,c=>{
      for(const {x,y,l,t,lines,ink,bg,face,size} of tiles.values()){
        c.save();c.translate(x,y);
        if(bg){c.fillStyle=bg;c.fillRect(0,0,l,t);}
        const spacing=t/lines.length;
        c.fillStyle=ink;c.font='bold '+Math.round(spacing*size)+'px '+face;
        c.textBaseline='middle';c.textAlign='center';
        lines.forEach((v,i)=>c.fillText(String(v),l/2,spacing*(i+.54),l*.955));
        c.restore();
      }
    });
    for(const {p,tile:{x,y,l,t}} of this.signs)batch.quad(...p,0xffffff,
      [(x+.6)/width,1-(y+t-.6)/height,(x+l-.6)/width,1-(y+.6)/height]);
    const m=new T.MeshStandardMaterial({map,roughness:.65,alphaTest:.37});
    batch.emit(root,m);
  }
  grid(w,y,h,z,dx,dy,m,line=.023,tint=1){
    const nx=Math.max(1,Math.round(w/dx)),ny=Math.max(1,Math.round(h/dy));
    for(let i=1;i<nx;i++)this.panel(w*(i/nx-.5),y,z,line,h,0,m,tint);
    for(let i=1;i<ny;i++)this.panel(0,y+h*i/ny,z+.0015,w,line,0,m,tint);
  }
  pane(x,y,z,w,h,opt={}){
    const {panes=2,lintel=.72,frame=chalk,color=glass(shades[Math.floor(this.random()*shades.length)]),
      sill=true,trim=.079,detail=true}=opt;
    const q=trim+.023;
    for(const s of sides){
      this.panel(x+s*(w-q)/2,y,z+.016,q,h,0,frame,.83);
      this.panel(x,y+(s===1?h-q:0),z+.016,w-2*q,q,0,frame,.94);
    }
    this.panel(x,y+q,z+.023,w-2*q,h-2*q,0,color,.88+this.random()*.23);
    for(let j=1;j<panes;j++)
      this.panel(x+w*(j/panes-.5),y+.066,z+.042,trim*.79,h-.132,0,frame);
    if(lintel)this.panel(x,y+lintel*h,z+.044,w-.098,trim*.79,0,frame);
    if(sill)this.panel(x,y-.054,z,w+.14,.077,.162,this.winter?snow:sheet(0xbab5ac));
    if(detail){
      this.panel(x,y+h-.108,z+.026,w-.16,.045,0,0x2d3030);
      if(this.random()<.54){
        const l=w*.5-trim-.027,side=this.random()<.5?1:-1;
        const t=h*(.12+this.random()*.45);
        this.panel(x,y+h-.11-t,z+.028,l*2,t,0,glass(0x9ca5a1),.47+this.random()*.25);
        this.panel(x+side*l*.86,y+.119,z+.032,l*.28,h-.239,0,glass(0x8c979b),.73);
      }
    }
  }
  condenser(x,y,z){
    this.panel(x,y,z,.89,.64,.41,zinc);
    this.panel(x,y+.025,z+.411,.84,.59,0,0xd4d7d1);
    this.panel(x-.116,y+.104,z+.418,.48,.448,0,0x6a6e6e);
    for(let k=0;k<6;k++)this.panel(x-.116,y+.135+k*.071,z+.423,.489,.025,0,0xb1b5b4);
    this.panel(x+.267,y+.485,z+.426,.187,.055,0,0x3f627f);
    for(let s of sides)this.panel(x+s*.29,y-.04,z,.044,.04,.45,iron);
  }
  pipe(x,h,z=.19,m=zinc,offset=.28,bottom=.22){
    this.rod([x,h+.075,z+offset],[x,h-.43,z],.086,m,7);
    this.rod([x,h-.43,z],[x,bottom+.32,z],.086,m,7);
    this.rod([x,bottom+.32,z],[x,bottom,z+.29],.092,m,7);
    for(let j=bottom+.41;j<h-.38;j+=2.97)this.turn(x,j,z,m,[[0,.106],[.075,.106]],7);
  }
  steps(x,y,z,w,top,n,m=0x938a7f,step=.326){
    for(let k=0;k<n;k++){
      const d=z+step*(n-k-.5),rise=top*(k+1)/n;
      this.box(x,y-.41,d,w,.41+rise,step+.003,m);
      padAt(this,w,step+.003,x,y+rise,d,'tread');
    }
  }
  // Slim pedestrian rail with the nesting semicircles visible on both sides
  // of Dekabrskikh Sobytiy at the embankment intersection.
  rail(x,y,z,w,style=iron){
    solidAt(this,'quay-fence',w,1.27,.07,x,y-.23,z);
    const n=Math.max(1,Math.round(w/2.39)),span=w/n,xx=x-w/2;
    this.box(x,y+.932,z,w,.054,.047,style);
    this.box(x,y+.19,z,w,.033,.036,style);
    for(let k=0;k<=n;k++){
      const l=xx+span*k,u=l+span/2;
      this.box(l,y-.23,z,.07,1.27,.07,style);
      if(k===n)continue;
      this.box(u,y+.19,z,.037,.748,.038,style);
      for(const s of sides){
        this.box(u+.104*s,y+.19,z,.027,.742,.025,style);
        this.box(l+span*(.5+s*.407),y+.19,z,.022,.74,.02,style);
      }
      for(const r of [.49,.67]){
        for(let j=0;j<9;j++){
          const a=j*PI/9,c=(j+1)*PI/9;
          this.strip(u+.498*span*r/.74*Math.cos(a),y+.19+r*Math.sin(a),
            u+.498*span*r/.74*Math.cos(c),y+.19+r*Math.sin(c),z-.013,.025,.026,style);
        }
      }
    }
  }
  // Forecourt with a thick curb so the facade meets the ground on the slope.
  pad(x,y,z,w,d,color=0xaaa49c,turf=false){
    const m=turf?this.mats?.turf:this.mats?.sidewalk;
    const c=this.winter?snow:color;
    this.box(x,y-1.6,z,w,1.592,d,c,.85);
    if(!m)return;
    const points=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([j,k])=>this.transform(x+j*w/2,y,z+k*d/2));
    (turf?this.lawn:this.paving).quad(...points,c,[0,0,w/6,d/6]);
  }
  complete(){
    const root=this.finish((this.index>=8?'Улица Ленина':this.index>=3?'Сквер Кирова':'Нижняя Набережная')+' · квартал '+this.index);
    if(this.fixtures)root.userData.fixtures=this.fixtures;
    this.addLabels(root);
    root.traverse(o=>{if(o.isMesh)o.material.userData.local=true;});
    if(this.mats?.sidewalk)this.paving.emit(root,this.mats.sidewalk);
    if(this.mats?.turf)this.lawn.emit(root,this.mats.turf);
    if(this.mats?.herb)this.herb?.emit(root,this.mats.herb);
    root.position.set(this.base.x,this.base.y,this.base.z);
    return root;
  }
}
