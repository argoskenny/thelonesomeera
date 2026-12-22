// Static geometry baker for the district. All brick courses, ribs, metal
// fittings and trim within a streaming cell share a single indexed draw call.
import * as T from 'three'
import {IRON, BAYS, MILL, ABBEY, MASONRY, BOILER, SLATE, DIAL, BELFRY, LIGHT, BANNER} from './cityMaterials.js'
export const paint = (tint, tile=IRON, metal=.62, glow=0) => {
  const c=new T.Color(tint)
  return [Math.round(c.r*255), Math.round(c.g*255), Math.round(c.b*255), tile, Math.round(metal*255), Math.round(glow*16)]
}
export const ink=paint(0x242631), girder=paint(0x425057), steel=paint(0x718083),
  copper=paint(0xba7139), bronze=paint(0x885633), brass=paint(0xe3a454), gold=paint(0xffcc71),
  stone=paint(0x908379,IRON,.09), ash=paint(0x595558,IRON,.15),
  roof=paint(0xc4d0d1,SLATE,.53), masonry=paint(0xece8df,MASONRY,.13),
  ironClad=paint(0x748080,BOILER,.61), mahogany=paint(0xb14e34,BOILER,.52),
  tank=paint(0xd2925f,BOILER,.64), patina=paint(0x478681,BOILER,.62),
  clock=paint(0xffddac,DIAL,.12,3.8), lantern=paint(0xffd784,LIGHT,.01,6),
  hot=paint(0xff731c,LIGHT,.02,4), red=paint(0xff3d13,LIGHT,.01,4),
  cloth=paint(0xffffff,BANNER,.12), belfry=paint(0xddd7c4,BELFRY,.1,2.65)
export const residences=[paint(0xddd3c8,BAYS,.08,4.4),paint(0xf4e8dc,BAYS,.07,2.2),
  paint(0xc4ced1,ABBEY,.12,1.7),paint(0xf6ebdf,ABBEY,.1,3.6),
  paint(0xf7ede7,MILL,.12,2.45),paint(0xe1e4e6,MILL,.15,4.4)]
const TAU=2*Math.PI
const circles = new Map()
function circle(n) {
  if(!circles.has(n)) circles.set(n,Array.from({length:n+1},(_,i)=>[Math.cos(i*TAU/n),Math.sin(i*TAU/n)]))
  return circles.get(n)
}

export class Bricklayer {
  constructor() {
    this.n=0
    this.m=0
    this.extent=1024
    this.matrix=new T.Matrix4()
    this.allocate()
  }
  allocate(){
    const n=this.extent
    for(const [key,Type,size] of [['p',Float32Array,3],['normal',Int8Array,3],
        ['color',Uint8Array,3],['uv',Float32Array,2],['patina',Uint8Array,3],['f',Uint32Array,6]]){
      const arr=new Type(n*size)
      if(this[key]) arr.set(this[key])
      this[key]=arr
    }
  }
  at(x,y,z,yaw,draw,pitch=0,roll=0) {
    const original=this.matrix
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
    this.matrix=matrix.setPosition(x,y,z).premultiply(original)
    draw()
    this.matrix=original
  }
  vertex(x,y,z,nx,ny,nz,u,v,col){
    if(this.n>=this.extent) { this.extent*=2; this.allocate() }
    const j=this.n, i=j*3, m=this.matrix.elements
    this.p[i]=m[0]*x+m[4]*y+m[8]*z+m[12]
    this.p[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
    this.p[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14]
    this.normal[i]=Math.round(127*(m[0]*nx+m[4]*ny+m[8]*nz))
    this.normal[i+1]=Math.round(127*(m[1]*nx+m[5]*ny+m[9]*nz))
    this.normal[i+2]=Math.round(127*(m[2]*nx+m[6]*ny+m[10]*nz))
    this.color[i]=col[0]; this.color[i+1]=col[1]; this.color[i+2]=col[2]
    this.uv[j*2]=u; this.uv[j*2+1]=v
    this.patina[i]=col[3]; this.patina[i+1]=col[4]; this.patina[i+2]=col[5]
    this.n++
    return j
  }
  tri(a,b,c) {
    this.f[this.m++]=a;this.f[this.m++]=b;this.f[this.m++]=c
  }
  // Vertices run counter-clockwise starting from the bottom-left corner.
  quad(a,b,c,d,col,u=1,v=1) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
    const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const len=Math.sqrt(nx*nx+ny*ny+nz*nz)||1
    nx/=len;ny/=len;nz/=len
    const i=this.vertex(a[0],a[1],a[2],nx,ny,nz,0,0,col)
    this.vertex(b[0],b[1],b[2],nx,ny,nz,u,0,col)
    this.vertex(c[0],c[1],c[2],nx,ny,nz,u,v,col)
    this.vertex(d[0],d[1],d[2],nx,ny,nz,0,v,col)
    this.tri(i,i+1,i+2); this.tri(i,i+2,i+3)
  }
  plate(x,y,z,w,h,col,u=1,v=1) {
    this.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],col,u,v)
  }
  // Square and mansard roofs share the same profile. The last argument
  // leaves above/below faces open on deep walls or intersecting belt courses.
  taper(x,y,z,w,h,d,tw,td,col,u=1,v=1,q=u,caps=true) {
    const a=y-h/2,b=y+h/2
    const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2
    const L=x-tw/2,R=x+tw/2,F=z+td/2,K=z-td/2
    const A=[l,a,f],B=[r,a,f],C=[r,a,k],D=[l,a,k]
    const E=[L,b,F],G=[R,b,F],H=[R,b,K],I=[L,b,K]
    this.quad(A,B,G,E,col,u,v)
    this.quad(B,C,H,G,col,q,v)
    this.quad(C,D,I,H,col,u,v)
    this.quad(D,A,E,I,col,q,v)
    if(caps){this.quad(E,G,H,I,col,u,q);this.quad(A,D,C,B,col,u,q)}
  }
  box(x,y,z,w,h,d,col,u=1,v=1,q=u,caps=true) {
    this.taper(x,y,z,w,h,d,w,d,col,u,v,q,caps)
  }
  // Revolve a radius profile about the local Y axis. Sides share vertices,
  // while end caps are split to prevent smoothing over hard bevels.
  drum(x,y,z,r,h,col,n=12,rt=r,caps=true,u=1,v=1) {
    const A=y-h*.5,B=y+h*.5
    const slope=(r-rt)/h,d=1/Math.sqrt(1+slope*slope)
    const ring=circle(n)
    for(let i=0;i<=n;i++){
      const [a,b]=ring[i]
      const j=this.vertex(x+a*r,A,z+b*r,a*d,slope*d,b*d,u*i/n,0,col)
      this.vertex(x+a*rt,B,z+b*rt,a*d,slope*d,b*d,u*i/n,v,col)
      if(i){ this.tri(j-2,j-1,j); if(rt>0) this.tri(j,j-1,j+1) }
    }
    if(caps) {
      if(rt>0)this.disc(x,B,z,rt,col,n)
      this.disc(x,A,z,r,col,n,true)
    }
  }
  disc(x,y,z,r,col,n=16,flip=false) {
    const ring=circle(n),j=this.n
    for(let i=0;i<n;i++){
      const [a,b]=ring[i]
      this.vertex(x+a*r,y,z+b*r,0,flip?-1:1,0,.5+.5*a,.5+(flip?.5:-.5)*b,col)
      if(i>1) flip?this.tri(j,j+i-1,j+i):this.tri(j,j+i,j+i-1)
    }
  }
  // Rectangular steel ties can be open-ended when welded into beams.
  tie(x,y,z,tx,ty,tz,w,col,d=w) {
    let dx=tx-x,dy=ty-y,dz=tz-z
    const l=Math.hypot(dx,dy,dz)||1
    dx/=l;dy/=l;dz/=l
    const inv=1/(Math.hypot(dx,dy)||1)
    const ax=dy*inv,ay=-dx*inv
    const bx=-dz*ay,by=dz*ax,bz=dx*ay-dy*ax
    if(!ax&&!ay){ this.box(x,y,(z+tz)*.5,w,d,l,col); return }
    const corners=[]
    for(let i=0;i<4;i++){
      const u=(i<2?-1:1)*w*.5,v=(i===1||i===2?1:-1)*d*.5
      const X=ax*u+bx*v,Y=ay*u+by*v,Z=bz*v
      corners.push([x+X,y+Y,z+Z],[tx+X,ty+Y,tz+Z])
    }
    for(let i=0;i<8;i+=2)this.quad(corners[i],corners[i+1],corners[(i+3)%8],corners[(i+2)%8],col)
  }
  build(material,name){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(this.p.slice(0,this.n*3),3))
    g.setAttribute('normal',new T.BufferAttribute(this.normal.slice(0,this.n*3),3,true))
    g.setAttribute('color',new T.BufferAttribute(this.color.slice(0,this.n*3),3,true))
    g.setAttribute('uv',new T.BufferAttribute(this.uv.slice(0,this.n*2),2))
    g.setAttribute('patina',new T.BufferAttribute(this.patina.slice(0,this.n*3),3))
    const indices=this.f.subarray(0,this.m)
    g.setIndex(new T.BufferAttribute(this.n<65536?new Uint16Array(indices):indices.slice(),1))
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    this.n=this.m=0
    return mesh
  }
}
