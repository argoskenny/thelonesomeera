import * as T from 'three';
import { GeometryBatch, seededRandom, vec } from '../../shared/geometry';
import type { Palette } from './materials';

const tau=Math.PI*2;
const {sin,cos}=Math;

// The horizon is a chain of ridges interrupted by the estuary and its island.
export function highlands(scene:T.Scene,m:Palette){
  const rand=seededRandom(257);
  const rock=m.wall.clone();
  rock.vertexColors=true;rock.normalScale.set(.52,.52);rock.map=m.cliff;rock.bumpMap=m.cliff;rock.bumpScale=1.9;
  rock.color.setHex(0xeee9ea);rock.side=T.DoubleSide;
  const xyz:number[]=[],uv:number[]=[],colors:number[]=[],inds:number[]=[];
  const noise=Float32Array.from({length:65536},()=>rand());
  const lattice=(i:number,j:number)=>noise[((i&255)<<8)+(j&255)];
  function terrain(x:number,y:number) {
    const i=Math.floor(x),j=Math.floor(y);
    const u=T.MathUtils.smoothstep(x-i,0,1),v=T.MathUtils.smoothstep(y-j,0,1);
    return ((1-u)*lattice(i,j)+u*lattice(i+1,j))*(1-v)+((1-u)*lattice(i,j+1)+u*lattice(i+1,j+1))*v;
  }
  // Sample the mountain flanks on an elliptical grid around the entire city.
  // A ridged noise spectrum breaks up both the crest and its tree line.
  const width=880,rings=65;
  for(let r=0;r<=rings;r++)for(let i=0;i<=width;i++){
    const angle=tau*i/width,s=sin(angle),c=cos(angle);
    const extent=Math.min(312/Math.abs(s), (c<0?378:292)/Math.abs(c));
    const t=r/rings;
    const d=extent-22+310*t;
    const x=d*s,z=d*c;
    const neck=c<0?T.MathUtils.smoothstep(Math.abs(s),.125,.53):1;
    const ridge=(scale:number)=>1-Math.abs(terrain(x*scale,z*scale)*2-1);
    const rough=.55*ridge(.009)+.23*ridge(.022)+.115*ridge(.049)+.068*ridge(.095)+.037*ridge(.22);
    const peak=64+84*terrain(.005*x,.005*z)+48*rough;
    const y=neck*(peak*(.26+.84*rough)*Math.min(1,t*3.32)+18*sin(6*t+sin(angle*9))) -17;
    const n=xyz.length/3;
    xyz.push(x,y,z);uv.push(x*.021+z*.017,y*.019);
    const color=new T.Color().lerpColors(new T.Color(0x36715a),new T.Color(0x9aa7b4),T.MathUtils.smoothstep(y+rough*23,60,152));
    color.multiplyScalar((.55+.58*rand())*(.32+rough));
    colors.push(...color.toArray());
    if(i&&r)inds.push(n-width-2,n-width-1,n,n-width-2,n,n-1);
  }
  for(const [x,z,w,h] of [[-167,-316,96,132],[-125,-348,84,72],[107,-378,68,76],[66,-371,48,47]]){
    const n=77;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const u=i*2/n-1,v=j*2/n-1;
      const x0=x+w*u,z0=z+w*v;
      const rough=.60*terrain(x0*.045,z0*.045)+.26*terrain(x0*.105,z0*.105)+.14*terrain(x0*.24,z0*.24);
      const tip=h*Math.max(0,1-Math.hypot(u,v)*.98)**.63*(.66+rough*.68)-10;
      const a=xyz.length/3;
      xyz.push(x0,tip,z0);
      uv.push(x0*.023,z0*.019+tip*.015);
      const k=rough*.51+.41*rand();
      colors.push(.041*k,.088*k,.079*k);
      if(i&&j)inds.push(a-n-2,a-1,a,a-n-2,a,a-n-1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,arr,n] of [['position',xyz,3],['uv',uv,2],['color',colors,3]] as const){
    g.setAttribute(name,new T.Float32BufferAttribute(arr,n));
  }
  g.setIndex(inds);g.computeVertexNormals();
  const mass=new T.Mesh(g,rock);scene.add(mass);
  const b=new GeometryBatch(true);
  const lamp=new T.MeshBasicMaterial({color:0xffcb67,fog:false});
  for(const [x,z,h,base,size] of [[56,-368,93,22,.69],[-142,-313,89,43,.82],[167,-335,110,23,1.25],[-147,184,106,35,.94]]){
    for(let k=0;k<12;k++){
      const t=k*tau/11,r=k?size*(13+rand()*22):0;
      const w=k?3+rand()*5:10;
      const top=k?h-(12+rand()*26):h;
      b.at(x+cos(t)*r,z+sin(t)*r,t,()=>{
        b.cylinder(w,w*1.27,top+3,0,(top-3)/2,0,m.wall,10);
        for(const y of [top,top-7,base])b.cylinder(w*1.23,w*1.18,1.42,0,y,0,m.trim,10);
        b.cylinder(.13,w*1.23,w*2.1,0,top+w*1.05,0,m.roof,10);
        b.cylinder(0,.47,w,0,top+w*2.5,0,m.gold,7);
        for(let j=0;j<5;j++)b.at(0,0,tau*j/5,()=>b.box(w*.21,3.8,1,0,top-3.9,w*.98,lamp));
      });
    }
  }
  b.flush(scene);
  gardens(scene,m);
}

// Form each windswept tree from tapering crooked branches. The leaves are
// double-sided, folded blades grouped around the terminal twigs.
function gardens(scene:T.Scene,m:Palette){
  const rng=seededRandom(93974);
  const bark=m.dark.clone();bark.color.setHex(0x5c4939);
  const batch=new GeometryBatch(true);
  const foliage:number[]=[],tones:number[]=[],normals:number[]=[];
  function stem(points:T.Vector3[],r:number,segments:number){
    const path=new T.CatmullRomCurve3(points);
    const g=new T.TubeGeometry(path,segments,r,7,false);
    const verts=g.attributes.position;
    for(let i=0;i<=segments;i++){
      const p=path.getPointAt(i/segments);
      for(let j=0;j<=7;j++){
        const n=i*8+j;
        const v=vec(verts.getX(n),verts.getY(n),verts.getZ(n));
        v.sub(p).multiplyScalar((1-.88*i/segments)*(1+.16*cos(j*3.59))).add(p);
        verts.setXYZ(n,...v.toArray());
      }
    }
    g.computeVertexNormals();batch.add(g,bark);
  }
  const color=new T.Color();
  function spray(center:T.Vector3,r:number,tint:number,level:number) {
    const count=level?102:42;
    for(let i=0;i<count;i++){
      const a=tau*rng(),d=Math.sqrt(rng()),u=d*cos(a),v=d*sin(a);
      const p=vec(u*r,(.49-d*d*.38+rng()*.34)*r,v*r).add(center);
      const dir=a+1.7*(rng()-.5),length=r*(.22+.34*rng());
      const dx=cos(dir)*length,dz=sin(dir)*length,w=.23+rng()*.15;
      const dy=length*(.46-d*.9+.55*(rng()-.5));
      const l=vec(p.x+dx*.4-w*dz,p.y+dy*.4+length*.1,p.z+dz*.4+w*dx);
      const h=vec(p.x+dx*.4+w*dz,p.y+dy*.4,p.z+dz*.4-w*dx);
      const tip=vec(p.x+dx,p.y+dy,p.z+dz);
      const shade=(.36+rng()*.75)*(1.3-d*.37);
      color.setHex(rng()<.09?0xb5c54c:tint).multiplyScalar(shade);
      for(const leaf of [p,l,tip,p,tip,h]){
        foliage.push(leaf.x,leaf.y,leaf.z);tones.push(color.r,color.g,color.b);
        normals.push(u*.71,.77,v*.71);
      }
    }
  }
  function tree(x:number,y:number,z:number,s:number,lean:number,level:number){
    const origin=vec(x,y,z);
    const p=(u:number,v:number,w:number)=>vec(u*s,v*s,w*s).add(origin);
    const crown=p(lean,5.88,0);
    stem([p(0,-.34,0),p(-lean*.05,1,.24),p(lean*.41,2,-.16),p(lean*.5,3.4,.12),p(lean*.87,4.6,-.1),crown],.42*s,16);
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      stem([p(.02,.85,0),p(.45*cos(a),.22,.45*sin(a)),p(1.02*cos(a),-.12,1.02*sin(a))],.155*s,4);
    }
    for(let i=0;i<15;i++){
      const a=i*2.4,dx=cos(a),dz=sin(a),d=(1-i/17)*4.3+rng()*.63;
      const start=p(lean*(.41+i*.04),2.38+i*.232,0), end=p(lean+dx*d,4.33+i*.145+1.09*rng(),dz*d*.84);
      const elbow=start.clone().lerp(end,.48).add(vec(.12,-.36,.29).multiplyScalar(s));
      stem([start,elbow,end],(.20-i*.009)*s,6);
      const tint=[0x527535,0x728d38,0x388155,0x49742c,0x749742][i%5];
      for(let k=0;k<5;k++){
        const angle=a+k*tau/5;
        const finish=end.clone().addScaledVector(vec(cos(angle),.41+rng()*.65,sin(angle)),s*(.48+rng()*.79));
        stem([elbow.clone().lerp(end,.64),end,finish],.053*s,4);
        spray(finish,s*(.56+.58*rng()),tint,level);
      }
    }
  }
  tree(12.65,72.7,97.3,.92,2.94,1);
  tree(14.08,76.12,61.5,1.26,-2.1,1);
  tree(-19.3,66,76.8,1.48,3.23,1);
  tree(-28,52,65,1.89,2,0);
  tree(35,68,30,1.37,-2.1,0);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(foliage,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  const leaves=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide}));
  leaves.castShadow=leaves.receiveShadow=true;scene.add(leaves);
  batch.flush(scene);
}
