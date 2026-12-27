// The kerb segments already know which side of a T is open. Join them
// with the shop on the right, including the outside of the city perimeter.
import {streets,runs,links} from './road-grid.js'
import {roads,stops} from './route.js'

const key=(x,z)=>Math.round(x*100)+4096*100*Math.round(z*100)
const pointKey=p=>key(p.x,p.z)
const edges=new Map()
for(const t of streets)for(const side of [-1,1])for(const [a,b] of runs(t,side)){
  const start=t.at(side>0?a:b,t.half*side)
  const end=t.at(side>0?b:a,t.half*side)
  const dx=t.dx*side,dz=t.dz*side
  edges.set(pointKey(start),{...start,dx,dz,nx:-dz,nz:dx,end:pointKey(end),t,side})
}

// Two parallel paths, measured from the kerb. Round the corner on the
// pavement, rather than interpolating across the live traffic lane.
const radius=1.18
export const blocks=[]
for(const first of edges.values()){
  if(first.used)continue
  const loop=[]
  let edge=first
  do {
    edge.used=true
    loop.push(edge)
    edge=edges.get(edge.end)
  } while(edge!==first)
  for(const sign of [1,-1]){
    const points=loop.map((p,i)=>{
      const prev=loop.at(i-1)
      const width=q=>q.t.kind==='lane'?(sign>0?2.78:1.89):
        q.t.kind==='avenue'?(sign>0?2.39:1.05):(sign>0?2.26:1.33)
      return {...p,x:p.x+p.nx*width(p)+prev.nx*width(prev),
        z:p.z+p.nz*width(p)+prev.nz*width(prev)}
    })
    let length=0
    const paths=points.map((p,i)=>{
      const next=points[(i+1)%points.length]
      const segment=Math.hypot(next.x-p.x,next.z-p.z)
      const start=length
      length+=segment
      const stopsAlong=[]
      if(p.side>0 && p.t.kind==='avenue'){
        const road=roads[p.t.road]
        for(const stop of stops)if(stop.road===p.t.road){
          stopsAlong.push((road.x-p.x)*p.dx+(road.z-p.z)*p.dz+stop.s-3.7)
        }
      }
      return {p,next,start,end:length,stopsAlong,
        minX:Math.min(p.x,next.x),maxX:Math.max(p.x,next.x),
        minZ:Math.min(p.z,next.z),maxZ:Math.max(p.z,next.z)}
    })
    blocks.push({length,paths,sign})
  }
}

// A quadratic turn centred on the vertex. The last half of a curve is
// evaluated using the incoming corner of the next segment.
export function footPoint(v,paths,i,d,sign,drift) {
  const {p,next,start,end,stopsAlong}=paths[i]
  let fx=p.dx,fz=p.dz
  let x=p.x+fx*(d-start),z=p.z+fz*(d-start)
  if(d<start+radius || d>end-radius) {
    const corner=d<start+radius?p:next
    const a=corner===p?paths.at(i-1).p:p
    const t=.5+.5*(d-(corner===p?start:end))/radius
    const from=-radius*(1-t)**2,to=radius*t*t
    x=corner.x+a.dx*from+corner.dx*to
    z=corner.z+a.dz*from+corner.dz*to
    fx=a.dx*(1-t)+corner.dx*t
    fz=a.dz*(1-t)+corner.dz*t
  }
  // Follow the bypass behind the shelters, leaving the boarding queue free.
  for(const at of stopsAlong){
    const m=Math.min(1,Math.max(0,(11-Math.abs(d-start-at))/4))
    drift+=m*m*(3-2*m)*((sign>0?14.51:13.37)-p.t.across(x,z))
  }
  v.x=x-fz*drift
  v.z=z+fx*drift
  v.yaw=Math.atan2(-fx*sign,-fz*sign)
}

// Each junction has up to four zebra crossings. The far side of a T is
// an uninterrupted pavement, so pedestrians turn without stepping down.
const corners=new Map()
for(const t of links)for(const n of t.nodes) {
  const p=t.at(n.d),id=pointKey(p)
  if(corners.has(id))continue
  const before=n.d>.001,after=n.d<t.length-.001
  const arms=t.horizontal?[n.left,after,n.right,before]:[before,n.left,after,n.right]
  const hx=t.horizontal?n.half:t.half,hz=t.horizontal?t.half:n.half
  corners.set(id,{...p,hx,hz,arms})
}
export const junctions=[...corners.values()]
