import * as T from 'three'

const ink=new T.Color()
const c1=new T.Vector3(),c2=new T.Vector3(),dir=new T.Vector3()
const eps=1e-5
export function ring(x,y,z,w,d,angle=0,bevel=0){
  const s=Math.sin(angle),c=Math.cos(angle)
  const a=w/2,b=d/2,t=Math.min(a,b,bevel)
  const corners=t ? [[-a+t,b],[a-t,b],[a,b-t],[a,-b+t],[a-t,-b],[-a+t,-b],[-a,-b+t],[-a,b-t]] :
    [[-a,b],[a,b],[a,-b],[-a,-b]]
  return corners.map(([i,j])=>[x+i*c+j*s,y,z-i*s+j*c])
}

// Each opaque category uses one indexed mesh. Edges stay sharp while
// the stepped ambient occlusion is interpolated within each surface.
export class Batch {
  constructor(){
    this.p=[]; this.uv=[]; this.c=[]; this.i=[]
  }
  quad(a,b,c,d,color=0xffffff,u=1,v=1,du=0,dv=0,ao=1) {
    const n=this.p.length/3
    this.p.push(...a,...b,...c,...d)
    this.i.push(n,n+1,n+2,n,n+2,n+3)
    this.uv.push(du,dv,du+u,dv,du+u,dv+v,du,dv+v)
    if(Array.isArray(color))ink.fromArray(color)
    else ink.set(color)
    const {r,g,b:B}=ink
    this.c.push(r*ao,g*ao,B*ao,r*ao,g*ao,B*ao,r,g,B,r,g,B)
  }
  span(lo,hi,col,tilesX=1,tilesY=1,ao=.84,offset=0){
    for(let i=0;i<lo.length;i++){
      const j=(i+1)%lo.length,p=lo[i],q=lo[j]
      const u=Math.max(1,Math.round(Math.hypot(...p.map((x,k)=>q[k]-x))*tilesX*32))/32
      this.quad(p,q,hi[j],hi[i],col,u,tilesY,offset+i*.15625,offset,ao)
    }
  }
  cap(r,col) {
    if(r.length===4){ this.quad(...r,col); return }
    for(let i=1;i<r.length-1;i+=2){
      this.quad(r[0],r[i],r[i+1],r[i+2],col)
    }
  }
  box(x,y,z,w,h,d,color,angle=0,bevel=0,under=false) {
    const lo=ring(x,y-h/2,z,w,d,angle,bevel),hi=ring(x,y+h/2,z,w,d,angle,bevel)
    this.span(lo,hi,color)
    this.cap(hi,color)
    if(under)this.cap(lo.reverse(),color)
  }
  rod(a,b,w,col,t=w) {
    dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    if(dir.lengthSq()<eps*eps)return
    dir.normalize()
    if(Math.abs(dir.y)>.98)c1.set(1,0,0)
    else c1.set(0,1,0)
    c1.cross(dir).normalize()
    c2.crossVectors(c1,dir).multiplyScalar(t*.5)
    c1.multiplyScalar(w*.5)
    const ring=(p)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>
      [p[0]+c1.x*i+c2.x*j,p[1]+c1.y*i+c2.y*j,p[2]+c1.z*i+c2.z*j])
    const bot=ring(a),top=ring(b)
    this.span(bot,top,col)
    this.cap(top,col)
  }
  label(id,x,y,z,w,h,angle=0) {
    const l=w*.5*Math.cos(angle),dz=w*.5*Math.sin(angle)
    this.quad([x-l,y-h/2,z+dz],[x+l,y-h/2,z-dz],[x+l,y+h/2,z-dz],
      [x-l,y+h/2,z+dz],0xffffff,.247,.119,(id%4)*.25+.0015,1-(1+Math.floor(id/4))*.125+.003)
  }
  geometry() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    this.p=this.uv=this.c=this.i=null
    return g
  }
  add(root,mat,name,shadow=false) {
    if(!this.p.length)return
    const mesh=new T.Mesh(this.geometry(),mat)
    mesh.name=name; mesh.castShadow=mesh.receiveShadow=shadow
    root.add(mesh)
    return mesh
  }
}
