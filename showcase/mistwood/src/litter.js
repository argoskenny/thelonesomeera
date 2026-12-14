import * as T from 'three'
import { path, width, rng, noise, water } from './world.js'
const {sin,cos,floor,abs,PI}=Math

// Scatter follows the tessellated triangles rather than the analytical
// height function. Even thin fallen leaves make contact after displacement.
export function trailDebris(ctx,sample,register){
  const random=rng(14389)
  const canopy=ctx.scene.children.find(o=>o.name==='Forest · canopy'&&o.material?.map)
  if(!canopy)return
  const leaf=new T.MeshStandardMaterial({
    map:canopy.material.map, vertexColors:true, alphaTest:.37, roughness:.36,
    side:T.DoubleSide
  })
  const wood=new T.MeshStandardMaterial({vertexColors:true,roughness:.72})
  const rects=[
    [7,295,130,182],[7,295,130,182],[32,37,77,116],[32,37,77,116],
    [107,207,146,205],[348,201,135,193],[227,1,130,209],[296,358,52,99]
  ]
  function geometry(){return {p:[],uv:[],i:[],c:[]}}
  function flush(b,m){
    if(!b.i.length)return
    const g=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    g.setIndex(b.i);g.computeVertexNormals()
    const piece=new T.Mesh(g,m)
    piece.name=m===leaf?'Rain-soaked leaves':'Broken twigs'
    piece.receiveShadow=true
    register(piece,25)
  }
  function lay(b,x,z){
    const pick=floor(random()*rects.length)
    const [u,v,w,h]=rects[pick]
    const sz=.069+random()**1.6*.124,a=random()*2*PI
    const dx=cos(a),dz=sin(a),bend=.02+random()**1.9*.12
    const tint=.46+random()*.62
    const cr=(pick<4? .96:1.59)*tint,cg=(.32+random()*.48)*tint,cb=.46*tint
    for(let j=0;j<=3;j++){
      const f=j/3, t=(f-.5)*sz
      for(let i=0;i<=2;i++){
        const k=b.p.length/3
        const s=(i-1)*.50*sz*(w/h)
        const px=x+t*dx-s*dz,pz=z+t*dz+s*dx
        const lift=sz*bend*(.34*(i-1)**2+(f-.48)**2)
        b.p.push(px,sample(px,pz)+.0024+lift,pz)
        b.c.push(cr,cg,cb)
        b.uv.push((1020+u+i*.5*w)/2048,1-(1024+v+(1-f)*h)/2048)
        if(i>0&&j>0)b.i.push(k-4,k-3,k-1, k-1,k-3,k)
      }
    }
  }
  function twig(b,x,z,a,L,radius){
    const dx=cos(a),dz=sin(a),d=.04*L*(random()-.5)
    const tint=.47+random()*.73
    for(let j=0;j<=4;j++){
      const t=j*.25,l=L*t,r=radius*(1-.46*t)
      const offset=j===2?d:0,px=x+l*dx-offset*dz,pz=z+l*dz+offset*dx
      const y=sample(px,pz)+r*.38,k=b.p.length/3
      for(let i=0;i<5;i++){
        const phi=i*.4*PI,c=cos(phi),s=sin(phi),variation=.69+random()*.66
        const val=tint*variation
        b.p.push(px-r*dz*c,y+r*s,pz+r*dx*c)
        b.c.push(.10*val,.057*val,.023*val);b.uv.push(0,0)
        if(j){
          const right=k+(i+1)%5
          b.i.push(k+i-5,k+i,right-5,k+i,right,right-5)
        }
      }
    }
  }
  for(let slice=-80;slice<80;slice+=16){
    const leaves=geometry(),twigs=geometry()
    for(let i=0;i<163;i++){
      const z=slice+16*random()
      const x=path(z)+(random()<.5?1:-1)*width(z)*(.09+1.57*random())
      if(abs(x)>8.8||water(x,z)>-10||noise(x*2.13,z*2.13)+random()<.69)continue
      const n=1+floor(8*random()**1.8)
      for(let j=0;j<n;j++)lay(leaves,x+.51*(random()-.5),z+.48*(random()-.5))
      if(random()<.23){
        const a=random()*PI*2,L=.14+.43*random(),r=.004+.009*random()
        twig(twigs,x,z,a,L,r)
        if(random()>.32)twig(twigs,x+cos(a)*.5*L,z+sin(a)*.5*L,a+.72,L*.36,r*.63)
      }
    }
    flush(leaves,leaf); flush(twigs,wood)
  }
}
