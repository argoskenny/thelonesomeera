// Small forged parts, bezels, hoses and light guides for both vehicle builders.
// Write directly to the parent index / vertex stream so they follow the same
// instance transform, material channels, wheel pivots and velocity pass.
import * as T from 'three'
const tau=2*Math.PI
const {cos,sin,abs,sign}=Math
const curve=(x,p)=>sign(x)*abs(x)**p

export function tools(b) {
  const index=b.index||b.indices
  const rgb=new T.Color()
  const push=b.positions ?
    (p,c,f)=>b.vertex(p[0],p[1],p[2],c,f) :
    (p,c,f)=>b.point(p,rgb.setHex(c).toArray(),f)
  const start=()=>(b.position||b.positions).length/3
  function strips(rows,n,reverse=false) {
    for(let j=1;j<rows.length;j++) {
      const a=rows[j-1],d=rows[j]
      for(let k=0;k<n;k++) {
        const l=(k+1)%n
        if(reverse) index.push(a+k,d+k,d+l,a+k,d+l,a+l)
        else index.push(a+k,a+l,d+l,a+k,d+l,d+k)
      }
    }
  }
  // A section is [depth along Z, half width, half height, x, y, end rise].
  // Superellipses allow rounded rectangular pressings and round projectors.
  function form(rows,color,finish,n=18,power=1,slope=0) {
    const rings=[]
    for(const [z,w,h,x,y,rise=0] of rows) {
      rings.push(start())
      for(let k=0;k<n;k++) {
        const a=k*tau/n, u=curve(cos(a),power),v=curve(sin(a),power)
        push([x+w*u,y+h*v+u*rise,z+slope*u],color,finish)
      }
    }
    const reverse=rows.at(-1)[0]<rows[0][0]
    strips(rings,n,reverse)
    const base=rings.at(-1)
    for(let k=1;k<n-1;k++)
      if(reverse) index.push(base,base+k+1,base+k)
      else index.push(base,base+k,base+k+1)
  }
  function dome(x,y,z,w,h,d,c,f,n=16,pow=1) {
    form([[-1,.13],[-.88,.49],[-.55,.84],[0,1],[.56,.84],[.91,.44],[1,.14]]
      .map(([t,s])=>[z+d*t,w*s,h*s,x,y]),c,f,n,pow)
  }
  const axis=new T.Vector3(),temp=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  function rail(path,r,c,f,n=6,smooth=0) {
    const points=path.map(p=>new T.Vector3(...p))
    const chain=smooth ? new T.CatmullRomCurve3(points).getPoints(smooth) : points
    const rings=[]
    for(let j=0;j<chain.length;j++) {
      axis.subVectors(chain[Math.min(j+1,chain.length-1)],chain[Math.max(0,j-1)]).normalize()
      if(!j) up.set(0,abs(axis.y)>.9?0:1,abs(axis.y)>.9?1:0)
      right.crossVectors(up,axis).normalize()
      up.crossVectors(axis,right)
      rings.push(start())
      for(let k=0;k<n;k++) {
        const angle=k*tau/n
        temp.copy(chain[j]).addScaledVector(right,r*cos(angle)).addScaledVector(up,r*sin(angle))
        push([temp.x,temp.y,temp.z],c,f)
      }
    }
    strips(rings,n)
  }
  function ring(x,y,z,w,h,r,c,f,n=22) {
    const path=Array.from({length:n+1},(_,i)=>[x+w*cos(i*tau/n),y+h*sin(i*tau/n),z])
    rail(path,r,c,f)
  }
  return {rail,form,dome,ring}
}
