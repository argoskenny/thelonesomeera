import * as T from 'three';

export type Point = [number, number, number];
export type UV = [number, number];
export type Ink = number | string;
type Buffer = { positions:number[]; normals:number[]; colors:number[]; uvs:number[]; indices:number[] };
type Frame = { x:number; y:number; z:number; c:number; s:number };

function photo(path:string, repeat = false, srgb = true) {
  const texture = new T.TextureLoader().load(new URL('../assets/' + path, document.baseURI).href);
  texture.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  texture.anisotropy = 6;
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  return texture;
}

export function villageMaterials() {
  const local = (name:string, repeat = false, srgb = true) => photo('hallstatt/village/' + name + '.webp', repeat, srgb);
  const standard = (params:T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({vertexColors:true,...params});
  const boards = local('boards',true);
  return {
    render:standard({map:local('limewash',true),roughness:.94}),
    wood:standard({map:boards,bumpMap:boards,bumpScale:.025,roughness:.82}),
    slate:standard({map:local('slate',true),bumpMap:local('slate-relief',true,false),bumpScale:.054,roughness:.65,side:T.DoubleSide}),
    shingles:standard({map:local('shingles',true),bumpMap:local('slate-relief',true,false),bumpScale:.049,roughness:.88,side:T.DoubleSide}),
    zinc:standard({map:local('zinc',true),roughness:.43,metalness:.16,side:T.DoubleSide}),
    masonry:standard({map:photo('hanami/promenade-masonry.webp',true),roughness:.94}),
    metal:standard({roughness:.52,metalness:.28}),
    paint:standard({roughness:.79}),
    print:standard({map:local('joinery'),roughness:.84}),
    glass:standard({map:local('glazing'),roughness:.28,metalness:.12}),
    plants:standard({map:local('window-boxes'),alphaTest:.45,roughness:1,side:T.DoubleSide})
  };
}
export type Materials = ReturnType<typeof villageMaterials>;

export function atlasUV(index:number,cols = 4,rows = 4):UV[] {
  const u = index % cols, v = Math.floor(index / cols);
  return [[(u+.006)/cols,1-(v+.994)/rows],[(u+.994)/cols,1-(v+.994)/rows],
    [(u+.994)/cols,1-(v+.006)/rows],[(u+.006)/cols,1-(v+.006)/rows]];
}

// Fixed architecture is emitted as indexed faces per material. All details, including
// balcony cut-outs and window jambs, share the same small set of GPU submissions.
export class VillageMesh {
  private frame:Frame = {x:0,y:0,z:0,c:1,s:0};
  private groups = new Map<T.Material,Buffer>();
  private palette = new Map<Ink,T.Color>();

  at(x:number,y:number,z:number,a:number,fn:()=>void) {
    const parent = this.frame, c = Math.cos(a), s = Math.sin(a);
    this.frame = {x:parent.x + parent.c*x + parent.s*z,y:parent.y+y,z:parent.z - parent.s*x + parent.c*z,
      c:parent.c*c-parent.s*s,s:parent.s*c+parent.c*s};
    fn();
    this.frame = parent;
  }

  face(points:Point[], mat:T.Material, color:Ink, uv?:UV[], illumination?:number[]) {
    let g = this.groups.get(mat);
    if (!g) this.groups.set(mat,g = {positions:[],normals:[],uvs:[],colors:[],indices:[]});
    const start = g.positions.length/3, a = points[0], b = points[1], c = points[2];
    const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2];
    let nx=aby*acz-abz*acy, ny=abz*acx-abx*acz, nz=abx*acy-aby*acx;
    const len = Math.hypot(nx,ny,nz);
    if (len < .000001) return;
    nx/=len; ny/=len; nz/=len;
    const f=this.frame;
    let tint=this.palette.get(color);
    if (!tint) this.palette.set(color,tint=new T.Color(color));
    points.forEach(([x,y,z],i)=>{
      g.positions.push(f.x+f.c*x+f.s*z,f.y+y,f.z-f.s*x+f.c*z);
      g.normals.push(f.c*nx+f.s*nz,ny,-f.s*nx+f.c*nz);
      const shade=illumination?.[i]??1;
      g.colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      if(uv)g.uvs.push(...uv[i]);
      else if(Math.abs(ny)>.7)g.uvs.push(x/2.4,z/2.4);
      else g.uvs.push((Math.abs(nx)>Math.abs(nz)?z:x)/2.4,y/2.4);
    });
    for(let i=1;i<points.length-1;i++)g.indices.push(start,start+i,start+i+1);
  }

  flat(x:number,y:number,z:number,w:number,h:number,mat:T.Material,color:Ink,options:{uv?:UV[]; shade?:number[]; vertical?:boolean}={}) {
    const l=x-w/2,r=x+w/2,d=y-h/2,u=y+h/2;
    if(w<=0 || h<=0)return;
    const uv:UV[]|undefined=options.uv ?? (options.vertical?[[d/2.4,l/2.4],[d/2.4,r/2.4],[u/2.4,r/2.4],[u/2.4,l/2.4]]:undefined);
    this.face([[l,d,z],[r,d,z],[r,u,z],[l,u,z]],mat,color,uv,options.shade);
  }

  box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,color:Ink) {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d/2,f=z+d/2;
    this.face([[l,b,f],[r,b,f],[r,t,f],[l,t,f]],mat,color);
    this.face([[r,b,k],[l,b,k],[l,t,k],[r,t,k]],mat,color);
    this.face([[r,b,f],[r,b,k],[r,t,k],[r,t,f]],mat,color);
    this.face([[l,b,k],[l,b,f],[l,t,f],[l,t,k]],mat,color);
    this.face([[l,t,f],[r,t,f],[r,t,k],[l,t,k]],mat,color);
    this.face([[l,b,k],[r,b,k],[r,b,f],[l,b,f]],mat,color);
  }

  // A rectangular-profile brace or fascia in the local XY plane.
  brace(x1:number,y1:number,x2:number,y2:number,z:number,w:number,d:number,mat:T.Material,tint:Ink) {
    const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy),ox=-dy*w/(length*2),oy=dx*w/(length*2);
    const p:Point[]=[[x1+ox,y1+oy,z+d/2],[x1-ox,y1-oy,z+d/2],[x2-ox,y2-oy,z+d/2],[x2+ox,y2+oy,z+d/2]];
    this.face(p,mat,tint);
    const back=p.map(([x,y])=>[x,y,z-d/2] as Point);
    for(let i=0;i<4;i++){const j=(i+1)%4;this.face([p[i],back[i],back[j],p[j]],mat,tint);}
  }

  finish(group:T.Object3D) {
    for(const [mat,data] of this.groups){
      const g=new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(data.positions,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));
      g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(data.uvs,2));
      g.setIndex(data.indices);
      g.computeBoundingSphere();
      const mesh=new T.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=true;
      group.add(mesh);
    }
  }
}
