// Style tapered clumps on the actual head surface. A small angular depth
// grid is shared by all strands of a haircut, generated once per near LOD.
import {Vector3, MathUtils} from 'three'
import {landmarks} from './portrait.js'

export function groom(t,mesh,id) {
  const [cx,cy,eye,,,z]=landmarks[id]
  const grey=id===2||id===5, bob=id===0||id===4
  const x=cx*.001,y=cy*.001+.019,depth=z*.001-.112
  const points=mesh.geometry.getAttribute('position')
  const head=[]
  for(let i=0;i<points.count;i++) {
    const p=new Vector3().fromBufferAttribute(points,i)
    if(p.y>y-.1 && Math.abs(p.x-x)<.154) head.push(p.sub(new Vector3(x,y,depth)))
  }
  const {sin,cos,PI}=Math, lookup=new Map()
  const dir=(a,h)=>new Vector3(sin(h)*sin(a),cos(h),sin(h)*cos(a))
  function distance(i,j) {
    const key=10000*(i+100)+j
    if(lookup.has(key)) return lookup.get(key)
    const d=dir(i*.085,j*.085)
    let height=0
    for(const p of head) {
      const k=p.dot(d)
      if(k>height) height=Math.max(height,k-30*Math.max(0,p.lengthSq()-k*k))
    }
    lookup.set(key,height)
    return height
  }
  function skin(a,h) {
    const u=a/.085,v=h/.085,i=Math.floor(u),j=Math.floor(v)
    const lerp=MathUtils.lerp
    return lerp(lerp(distance(i,j),distance(i+1,j),u-i),
      lerp(distance(i,j+1),distance(i+1,j+1),u-i),v-j)
  }
  const shades=grey?[0x84807b,0xbcb4ab,0x5b5654,0xcdc5bf,0x736f70]:
    [0x120f10,0x2d2422,0x19171a,0x403031,0x211919,0x161418]
  let state=id*311+987
  const random=()=>((state=state*16807%2147483647)/2147483647)
  t.bind('Head')
  for(const side of [-1,1]) {
    for(let i=0;i<132;i++) {
      const rows=[]
      const start=i*.019+random()*.027
      const part=id===1?-.39:id===4?.38:-.11
      const fly=i%8===0, size=(fly?.00022:.00052)+random()**3*.00139
      const fringe=1-MathUtils.smoothstep(start,0,.85)
      const length=(bob?1.82:1.59)-.63*fringe+.22*random()
      const crown=.11+.33*random()
      for(let j=0;j<=12;j++) {
        const u=j/12
        const h=crown+u*(length-crown)
        const a=part*(1-u)+side*(start*(.44+.61*u)+.36*sin(PI*u)+.15*u+.045*sin(5*u+i))+.06*sin(2*u)
        const arc=sin(PI*u)
        // Let the fine ends turn back into the hairline. Floating
        // subpixel tips against bright skin sparkle when the head moves.
        const inward=fringe*MathUtils.smoothstep(u,.66,.94)
        const p=dir(a,h).multiplyScalar(skin(a,h)-.002+arc*((fly?.01:.005)+.0017*sin(i*.69+u*6))-.013*inward)
        const r=size*(.11+arc*.97)
        rows.push([x+p.x,y+p.y,depth+p.z,r*cos(a),.18*r,-r*sin(a)])
      }
      t.sheet(rows,shades[i%shades.length],.424)
    }
  }
}

// Refine the volume around the eyelids, nose wings, philtrum and lower lip.
// Use bind coordinates on both sides of every UV seam.
export function sculpt(data,id) {
  const [x,y,spacing,nose,mouth,z]=landmarks[id]
  const {pos,normals}=data
  const gauss=k=>Math.exp(-k*k)
  function profile(a,b) {
    const eye=(a-spacing)/16, u=b-.12*(a-spacing)
    return gauss(eye)*(2.65*gauss(u/6)-1.22*gauss((u-8)/4)+1.12*gauss((u-15)/7))
      +gauss((a-11)/5)*gauss((b+nose+1)/5)*1.8
      +gauss(a/8)*gauss((b+nose-9)/9)*1.85
      +gauss(a/18)*(1.29*gauss((b+mouth-4)/4)+1.84*gauss((b+mouth+5)/5)-.9*gauss((b+mouth)/2))
  }
  const normal=new Vector3()
  for(let i=0;i<pos.length;i+=3) {
    const a=pos[i]*1000-x,b=pos[i+1]*1000-y
    if(Math.abs(a)>61||b>38||b<-mouth-24||pos[i+2]*1000<z-34) continue
    const d=profile(Math.abs(a),b)
    pos[i+2]+=.001*d
    normal.fromArray(normals,i)
    normal.x-=(profile(Math.abs(a+1),b)-d)*.63
    normal.y-=(profile(Math.abs(a),b+1)-d)*.63
    normal.normalize().toArray(normals,i)
  }
}
