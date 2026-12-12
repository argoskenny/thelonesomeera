import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import { centreline, height } from './bridge';
import type { Palette } from './materials';

export function buildRamparts(scene:T.Scene,m:Palette) {
  const b=new GeometryBatch(true), path=centreline();
  const normals=path.map((p,i)=>{
    const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(i-1,0)]).normalize();
    return vec(-d.z,0,d.x);
  });
  const glow=new T.MeshStandardMaterial({color:0xffdfa1, emissive:0xffad4a,emissiveIntensity:1.7});
  // A continuous sweep keeps the parapet and paving joints closed on tight bends.
  function sweep(section:number[][],mat:T.Material){
    const positions:number[]=[],uv:number[]=[],inds:number[]=[];
    for(let i=0;i<path.length;i++){
      section.forEach(([x,y],j)=>{
        const p=path[i].clone().addScaledVector(normals[i],x);
        positions.push(p.x,p.y+y,p.z);
        uv.push(i*.31,j*.44);
        if(i>0&&j>0){
          const k=positions.length/3-1, a=k-section.length;
          inds.push(a-1,a,k,k,a-1+section.length,a-1);
        }
      });
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(inds);geo.computeVertexNormals();
    b.add(geo,mat);
  }
  function strip(x:number,y:number,w:number,h:number,mat:T.Material){
    sweep([[x-w/2,y],[x+w/2,y],[x+w/2,y-h],[x-w/2,y-h],[x-w/2,y]],mat);
  }
  strip(0,-.17,4.58,2.8,m.wall);
  strip(0,-.05,4.99,.52,m.trim);
  strip(0,0,4.68,.23,m.stone);
  strip(0,.014,2.8,.026,m.light);
  for(const s of [-1,1]){
    strip(s*1.49,.018,.074,.025,m.bronze);
    strip(s*2.18,.30,.58,.34,m.trim);
    strip(s*2.18,.96,.32,.16,m.light);
    strip(s*2.18,1,.27,.05,m.gold);
    strip(s*2.32,-.86,.29,.15,m.dark);
    strip(s*2.27,-1.05,.29,.15,m.trim);
    strip(s*2.24,-2.55,.31,.26,m.trim);
    path.forEach((p,i)=>{
      const n=normals[i], x=p.x+s*2.18*n.x,z=p.z+s*2.18*n.z;
      b.at(x,z,Math.atan2(n.x,n.z),()=>{
        b.box(.23,.6,.24,0,.54,0,m.stone);
        b.cylinder(.25,.14,.22,0,.49,0,m.trim,4);
        b.box(.31,.12,.31,0,.74,0,m.trim);
        if (i%3===0){
          b.box(.52,1.07,.53,0,.51,0,m.stone);
          b.box(.62,.18,.59,0,1.12,0,m.light);
          b.cylinder(.095,.35,.38,0,1.4,0,m.trim,4);
          b.cylinder(.15,.062,.22,0,1.69,0,m.gold,5);
          b.cylinder(.01,.15,.35,0,1.94,0,m.gold,5);
        }
        if(i%18===9) {
          b.cylinder(.051,.101,1.5,0,2.06,0,m.bronze,8);
          b.cylinder(.24,.094,.26,0,2.74,0,m.gold,6);
          b.cylinder(.235,.18,.55,0,3.09,0,glow,6);
          for(let a=0;a<6;a++)b.cylinder(.023,.023,.6,Math.sin(a*Math.PI/3)*.21,3.11,Math.cos(a*Math.PI/3)*.21,m.bronze,4);
          b.cylinder(.041,.32,.32,0,3.52,0,m.roof,6);
          b.cylinder(0,.07,.3,0,3.78,0,m.gold,6);
        }
      },height);
    });
  }
  for(let i=0;i<path.length;i+=14){
    const p=path[i], n=normals[i],y=height-2.87;
    b.at(p.x,p.z,Math.atan2(n.x,n.z),()=>{
      b.box(3.7,y+5,4.54,0,(y-5)/2,0,m.wall);
      for(const z of [-2.43,2.43]){
        b.box(1.42,y+5,.71,0,(y-5)/2,z,m.stone);
        b.box(.76,y+2,.65,0,(y-6)/2,z*1.14,m.trim);
      }
      for(const h of [15,32,49,y-.8]){
        b.box(4.25,.56,6.23,0,h,0,m.trim);
        b.box(4.48,.26,6.39,0,h+.32,0,m.light);
      }
    });
    if(!i)continue;
    const q=path[i-14],len=p.distanceTo(q),mid=p.clone().lerp(q,.5);
    b.at(mid.x,mid.z,Math.atan2(q.z-p.z,p.x-q.x),()=>{
      // Full-depth soffit, voussoirs and projecting keystone.
      const r=len/2-1.76;
      const contour=[new T.Vector2(-len/2,-7.6),new T.Vector2(-len/2,0),new T.Vector2(len/2,0),new T.Vector2(len/2,-7.6)];
      for(let j=0;j<=18;j++){
        const a=j*Math.PI/18;
        contour.push(new T.Vector2(Math.cos(a)*r,-7.6+Math.sin(a)*6.58));
      }
      b.add(new T.ExtrudeGeometry(new T.Shape(contour),{depth:4.14,bevelEnabled:false}),m.stone,0,0,-2.07);
      for(const s of [-1,1]){
        for(let j=0;j<17;j++){
          const a=j*Math.PI/17+.003,c=(j+1)*Math.PI/17-.003;
          const edge=(angle:number,k:number)=>new T.Vector2((r+k)*Math.cos(angle),-7.6+(6.58+k)*Math.sin(angle));
          b.add(new T.ExtrudeGeometry(new T.Shape([edge(a,0),edge(c,0),edge(c,.72),edge(a,.72)]),
            {depth:.32,bevelEnabled:false}),j===8?m.gold:m.trim,0,0,s*2.13-.16);
        }
      }
    },height-2.74);
  }
  // The lower precinct and the outer edge of the water-filled moat.
  b.box(1340,5,1340,0,-3,0,m.dark);
  const water=new T.MeshStandardMaterial({color:0x304c5c,roughness:.35,metalness:.66,normalMap:m.roof.normalMap,normalScale:new T.Vector2(.39,.39)});
  b.box(150,.3,222,0,-.18,37,water);
  const rng=seededRandom(117);
  function enclosure(x:number,z:number,angle:number,length:number,y:number) {
    b.at(x,z,angle,()=>{
      b.box(length,y+5,9.6,0,(y-5)*.5,0,m.wall);
      b.box(length,.54,10.54,0,y,0,m.trim);
      b.box(length,.22,10.7,0,y-.55,0,m.dark);
      b.box(length,.23,10.16,0,y+.35,0,m.light);
      const count=Math.floor(length/5);
      for(let j=0;j<count;j++){
        const u=(j+.5)*length/count-length/2;
        b.box(1.01,y+.3,1.4,u,y/2,5.01,m.stone);
        b.box(1.34,.56,1.65,u,y-.9,5,m.trim);
        b.box(1.04,1.75,1.4,u,y+.9,4.67,m.stone);
        b.cylinder(.03,.71,1.47,u,y+2.42,4.67,m.slate,4);
        b.cylinder(.75,.85,4,u,y+2,-1,m.dark,8);
        const rise=2+rng()*2;
        b.cylinder(0,1.22,rise,u,y+4+rise/2,-1,m.roof,8);
      }
    });
  }
  enclosure(-63,39,Math.PI/2,211,30);
  enclosure(63,39,-Math.PI/2,211,38);
  enclosure(0,138,Math.PI,118,44);
  enclosure(-17,108,0,82,32);
  enclosure(34,-68,0,46,27);
  enclosure(-49,-68,0,17,25);
  // Lower cloisters cluster around the bell-tower shafts, with openings
  // onto the water and a gallery of narrow lights beneath the parapet.
  for(const [x,z,w,d,y] of [[-27,97,45,17,34],[23,101,34,21,24],
    [-41,57,31,31,26],[22,11,18,37,22],[36,-38,42,23,34],[3,58,23,15,30],
    [-25,124,37,17,31],[44,115,23,26,36],[43,73,20,34,31]]){
    b.box(w,y+5,d,x,(y-5)*.5,z,m.wall);
    for(const v of [y,y-.7,y-9,2,12]){
      b.box(w+.78,.41,d+.78,x,v,z,m.trim);
      b.box(w+.47,.24,d+.47,x,v-.33,z,m.dark);
    }
    for(let side=0;side<4;side++){
      const length=side%2?w:d;
      const depth=side%2?d:w;
      b.at(x,z,(side+1)*Math.PI/2,()=>{
        const n=Math.floor(length/3.25);
        for(let i=0;i<n;i++){
          const u=length*((i+.5)/n-.5), front=depth/2;
          b.box(1.48,5,.16,u,y-4.89,front,m.glass);
          b.box(.113,5.07,.22,u,y-4.89,front+.08,m.trim);
          b.box(1.71,.21,.4,u,y-7.43,front+.1,m.light);
          b.box(1.71,.24,.36,u,y-2.3,front+.11,m.trim);
          b.box(.43,y-.6,.6,u-length/n*.5,y/2-.7,front+.1,m.stone);
          b.box(1.15,1.35,.73,u-length/n*.5,y+.62,front-.15,m.stone);
          b.cylinder(.035,.78,1.08,u-length/n*.5,y+1.79,front-.15,m.slate,4);
        }
      });
    }
  }
  b.box(.42,1.28,4.76,-58.95,height+.61,78,m.stone);
  b.box(.55,.21,4.98,-58.95,height+1.31,78,m.trim);
  b.flush(scene);
}
