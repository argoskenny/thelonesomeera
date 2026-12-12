import * as T from 'three';
import { GeometryBatch, vec } from '../../shared/geometry';
import type { Palette } from './materials';

const circle = Math.PI*2;
const point = (x:number,y:number) => new T.Vector2(x,y);
type Site = [x:number,z:number,radius:number,eave:number];

// Each crown is modelled at a five metre radius, then cast in several sizes.
// Heights are measured at the spring of the dome, not the top of the lantern.
export const west: Site[] = [
  [-17.1,69.5,5.1,75.8], [-18.6,86,4.45,76.2],
];
export const east: Site[] = [
  [19.9,81,5.31,75.4], [-34,39,5.1,85.5],
];
const district:Site[] = [
  [35,-37,7.8,74], [21,4,8.8,54],[-51,-29,7.2,60],[-46,-108,5.35,54],
  [24,-123,6.9,60], [83,-169,10,70], [-16,-211,7.4,62],[-96,-198,8.5,69],
  [125,-106,10,61],[-90,21,11.4,68],[104,4,11.3,73],
  [49,131,9,68],[-40,114,8,64],[0,139,6.6,83],[-58,65,8.6,57],[58,68,7.6,68],
];

// Sharply cut archivolts. Inner and outer curves share their spring point.
function arch(radius:number, y:number, apex:number, bottom:number, n=6) {
  const path = [point(radius,bottom)];
  for(let i=0;i<=2*n;i++){
    const u = (i-n)/n, a = (1-Math.abs(u))*1.18;
    path.push(point(-Math.sign(u)*radius*(Math.cos(a)-Math.cos(1.18))/(1-Math.cos(1.18)),y+apex*Math.sin(a)/Math.sin(1.18)));
  }
  path.push(point(-radius,bottom));
  return path;
}

function prototype(m:Palette, kind:'lantern'|'spire'|'district'|'chapel'){
  const b = new GeometryBatch();
  const chapel=kind==='chapel', simple = kind==='district'||chapel, tall = kind==='spire';
  const roof = simple&&!chapel?m.slate:m.roof, stone = simple?m.light:m.stone;
  function drum(top:number,base:number,bottom:number,y:number,material:T.Material,n=32){
    const g=new T.CylinderGeometry(top,base,y-bottom,n);
    const uv=g.attributes.uv;
    for(let i=0;i<(n+1)*2;i++)uv.setXY(i,uv.getX(i)*Math.ceil(Math.PI*(top+base)/4),uv.getY(i)*(y-bottom)/4);
    b.add(g,material,0,(y+bottom)/2,0);
  }
  function profile(knots:number[][], material:T.Material, n=simple?24:48){
    const g=new T.LatheGeometry(knots.map(([x,y])=>point(x,y)),n);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*5,uv.getY(i)*1.4);
    b.add(g,material);
  }
  function radial(n:number,build:()=>void) {
    for(let i=0;i<n;i++)b.at(0,0,i*circle/n,build);
  }
  function rim(y:number,r:number){
    drum(r+.13,r,y-.47,y-.32,m.dark);
    drum(r+.27,r+.08,y-.32,y-.14,m.trim);
    drum(r+.26,r+.26,y-.14,y,m.light);
    if(!simple)drum(r+.29,r+.29,y,y+.042,m.gold);
  }
  function bay(width:number,bottom:number,spring:number,z:number){
    const a=width*.6, r=width/2;
    function fill(points:T.Vector2[],front:number,depth:number,material:T.Material){
      const shape=new T.Shape(points);
      const g=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape);
      b.add(g,material,0,0,front);
    }
    const outer=arch(r+.155,spring,a+.24,bottom-.05), inside=arch(r,spring,a,bottom);
    fill([...outer,...inside.slice().reverse()],z,.215, m.trim);
    fill(inside,z+.018,0,m.shadow);
    fill(arch(r*.86,spring,a*.85,bottom+.1),z+.025,0,m.glass);
    b.box(.085,spring-bottom+a*.84,.098,0,(spring+bottom+a*.84)/2,z+.09,m.trim);
    b.box(width+.54,.17,.46,0,bottom-.08,z+.105,m.light);
    if(!simple){
      b.box(width,.08,.104,0,spring-.2,z+.071,m.bronze);
      b.box(width,.06,.083,0,(spring+bottom)/2,z+.053,m.bronze);
      fill([...arch(r+.235,spring,a+.33,spring-.09),...arch(r+.151,spring,a+.23,spring-.09).reverse()],z+.12,.195,stone);
      b.torus(width*.151,.044,0,spring+a*.39,z+.111,m.gold,new T.Euler(),10);
      for(const s of [-1,1]){
        b.box(.20,.18,.38,s*(r+.108),spring,z+.12,m.light);
        b.box(.052,spring-bottom,.063,s*width*.262,(spring+bottom)/2,z+.09,m.bronze);
      }
    }
  }
  drum(5,5,-21,0,stone,12);
  // Alternate courses break the long shaft into a belfry and two galleries.
  for(const y of [-20.6,-13.6,-5.85,-.16])rim(y,5);
  radial(12,()=>{
    b.box(.34,20,.36,0,-10.55,4.97,m.trim);
    if(!simple){
      b.box(.17,19.85,.33,0,-10.58,5.2,stone);
      for(const y of [-13.8,-6.3,-.67]) b.box(.59,.23,.59,0,y,5,m.light);
    }
    b.at(0,0,Math.PI/12,()=>{
      bay(1.56,-12.97,-8.06,4.84);
      bay(1.31,-5.41,-2.47,4.84);
      if(!simple)bay(1.48,-19.82,-15.94,4.84);
    });
  });
  drum(4.98,5.11,-.19,.09,m.bronze);
  const height=tall?5.75:chapel?3.6:4.35, rings=simple?9:16;
  const curve = Array.from({length:rings+1},(_,i)=>{
    const a=i/rings*Math.PI*.46;
    return [5*Math.cos(a),height*Math.sin(a)];
  });
  profile(curve,roof);
  if(chapel){
    radial(12,()=>b.tube(curve.map(([r,h])=>vec(0,h,r+.005)),.037,m.gold,9));
    drum(.49,.73,height-.06,height+.57,m.trim,12);
    drum(.38,.44,height+.57,height+1.93,m.glass,12);
    radial(8,()=>b.cylinder(.044,.064,1.42,0,height+1.22,.458,m.trim,6));
    drum(.59,.64,height+1.89,height+2.13,m.gold,12);
    b.sphere(.58,0,height+2.18,0,roof);
    drum(.016,.107,height+2.73,height+3.67,m.gold,8);
    const group=new T.Group();
    b.flush(group);
    return group;
  }
  radial(tall?8:12,()=>{
    b.tube(curve.map(([r,h])=>vec(0,h,r+.011)),simple?.052:.071,simple?m.gold:m.trim,simple?7:13);
    if(!simple) {
      b.box(.48,.27,.50,0,.23,4.98,m.trim);
      b.cylinder(0,.18,.87,0,.79,5.03,m.gold,6);
    }
  });
  if(!simple)radial(4,()=>b.at(0,0,Math.PI/(tall?8:12),()=>{
    const radius=.46;
    b.box(1.34,.46,1.1,0,.31,4.68,m.stone);
    const arc=arch(radius,1,.46,.35), edging=arch(radius+.156,1,.661,.34);
    b.add(new T.ExtrudeGeometry(new T.Shape([...edging,...arc.slice().reverse()]),{depth:1.11,bevelEnabled:false}),m.trim,0,0,4.07);
    b.add(new T.ShapeGeometry(new T.Shape(arc)),m.glass,0,0,5.09);
    b.box(.06,1.06,.07,0,.879,5.122,m.bronze);
  }));
  const r=tall?2.31:1.48, bottom=height-(tall?.61:.16), top=bottom+(tall?4.25:2.12);
  drum(r+.13,r+.28,bottom-.19,bottom+.16,m.dark);
  drum(r+.31,r+.31,bottom+.16,bottom+.34,m.trim);
  drum(r+.10,r+.10,bottom+.34,bottom+.44,m.gold);
  const arches=tall?8:10;
  radial(arches,()=>{
    const h=top-bottom-.44;
    b.cylinder(tall?.18:.116,tall?.24:.123,h,0,top-h/2,r,stone,8);
    if(!simple) {
      b.box(.37,.23,.37,0,bottom+.5,r,m.light);
      b.box(.39,.22,.39,0,top-.18,r,m.trim);
    }
    if(tall) b.at(0,0,Math.PI/arches,()=>{
      const opening=arch(.7,top-1.3,1.12,top-1.45);
      const shape=new T.Shape([...opening, point(-.98,top-1.45),point(-.98,top),point(.98,top),point(.98,top-1.45)]);
      b.add(new T.ExtrudeGeometry(shape,{depth:.38,bevelEnabled:false}),stone,0,0,r-.34);
    });
  });
  // Suspended bell inside the open loggia.
  profile([[r*.55,top-(top-bottom)*.68],[r*.39,top-(top-bottom)*.62],[r*.30,top-.51],[.22,top-.38],[.13,top]],m.bronze,12);
  b.sphere(r*.116,0,top-(top-bottom)*.71,0,m.gold);
  rim(top+.27,r);
  const peak=top+r+.2;
  profile(Array.from({length:9},(_,i)=>[r*Math.cos(i*Math.PI/16),top+.22+r*Math.sin(i*Math.PI/16)]),roof,simple?16:32);
  drum(.18,.34,peak-.13,peak+.24,m.trim,8);
  b.sphere(.19,0,peak+.33,0,m.gold);
  drum(.012,.124,peak+.42,peak+(tall?2.3:1.68),m.gold,8);
  const group=new T.Group();
  b.flush(group);
  return group;
}

export function buildCupolas(scene:T.Scene,m:Palette){
  const foot=new GeometryBatch();
  // Octagonal watch spires break up the round silhouettes at the two western bays.
  for (const [x,z,y,r,h] of [[-18.6,86,79.4,1.48,7.2],[-42,50,66,1.55,19],[-46,9,54,2.01,21],[45,-35,52,2.66,16],[49,7,51,2.39,16],[-55,-51,55,2.74,18],[53,-48,56,3.05,24],[-36,136,63,3.42,24]]){
    const full=y<80;
    if(full)foot.cylinder(r,r*1.11,y+5,x,(y-5)/2,z,m.wall,8);
    const step=h/3;
    for(let i=0;i<3;i++){
      const base=y+step*i;
      foot.cylinder(r*.84,r*.86,step,x,base+step/2,z,m.glass,8);
      foot.cylinder(r*1.01,r*1.08,.12*r,x,base+.21*r,z,m.dark,8);
      foot.cylinder(r*1.04,r*1.01,.15*r,x,base,z,m.trim,8);
      foot.cylinder(r*.97,r*1.04,.089*r,x,base+.119*r,z,m.gold,8);
      for(let j=0;j<8;j++){
        const a=j*circle/8,px=x+Math.sin(a)*r*.9,pz=z+Math.cos(a)*r*.9;
        foot.cylinder(r*.18,r*.179,step,px,base+step/2,pz,m.stone,5);
        foot.cylinder(.276*r,r*.168,step*.23,px,base+step*.885,pz,m.stone,6);
        const angle=a+Math.PI/8;
        foot.at(x,z,angle,()=>{
          const top=step-r*.65;
          const reveal=arch(.224*r,top,r*.395,.292*r);
          const body=new T.Shape([...reveal,...arch(.301*r,top,r*.57,.292*r).reverse()]);
          foot.add(new T.ExtrudeGeometry(body,{depth:r*.175,bevelEnabled:false}),m.trim,0,base,r*.783);
          foot.box(.05*r,top,.12*r,0,base+top/2+.21*r,.86*r,m.trim);
          foot.torus(.093*r,.025*r,0,base+top+.092*r,.925*r,m.gold,new T.Euler(),10);
        });
      }
    }
    foot.cylinder(r*1.1,r,.18*r,x,y+h,z,m.trim,8);
    if(full){
      foot.cylinder(r*.61,r*1.12,h*.22,x,y+h*1.11,z,m.roof,8);
      foot.cylinder(r*.064,r*.61,h*.57,x,y+h*1.505,z,m.roof,8);
      foot.cylinder(r*.68,r*.7,.12*r,x,y+h*1.22,z,m.trim,8);
      for(let j=0;j<8;j++){
        foot.at(x,z,j*circle/8,()=>{
          foot.beam(vec(0,y+h,r*1.12),vec(0,y+h*1.22,r*.61),.054,.067,m.bronze);
          foot.beam(vec(0,y+h*1.22,r*.61),vec(0,y+h*1.79,r*.064),.05,.052,m.bronze);
        });
      }
    }
    else foot.sphere(r,x,y+h,z,m.roof);
    foot.cylinder(.012,r*.053,h*.24,x,y+h*(full?1.90:1.26),z,m.gold,6);
  }
  for(const [kind,sites] of [['lantern',west],['spire',east],['chapel',[[4.6,59,4.3,62.6], [27.9,30,5.3,48],...district.filter((_,i)=>i%3===1)] as Site[]],['district',district.filter((_,i)=>i%3!==1)]] as const){
    const model=prototype(m,kind);
    for(const part of model.children as T.Mesh[]){
      const mesh=new T.InstancedMesh(part.geometry,part.material,sites.length);
      sites.forEach(([x,z,r,h],i)=>{
        mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(i*1.31).scale(vec(r/5,r/5,r/5)).setPosition(x,h,z));
      });
      mesh.castShadow=true;
      mesh.receiveShadow=true;
      scene.add(mesh);
    }
    for(const [x,z,r,h] of sites){
      const y=h-4.15*r;
      foot.cylinder(r*.97,r*1.08,y+6,x,(y-6)/2,z,m.wall,24);
      for(const f of [1,.61,.22]){
        foot.cylinder(r*1.06,r*1.025,.58,x,y*f,z,m.trim,24);
        foot.cylinder(r*1.03,r*1.05,.27,x,y*f-.35,z,m.dark,24);
      }
    }
  }
  foot.flush(scene);
}
