import {point,roads} from './route.js'

// Coordinates in metres. Main traffic keeps its original simulation limits.
// Extend the asphalt from those limits to the next real street centreline.
export const corner=16.65
export const sideStreetEnd=127.4
export const halfRoad=10.51
export const perimeter=[]
export const streets=[]
export const links=[]
const crossNames={
  市府路:'Shifu Rd.', 松智路:'Songzhi Rd.', 松高路:'Songgao Rd.',
  松壽路:'Songshou Rd.', 基隆路:'Keelung Rd.'
}
const inner=sideStreetEnd+corner
const west=roads[1].min-49-corner,east=roads[1].max+42+corner
const north=point(0,roads[0].max+48+corner).z,south=point(0,roads[0].min-41-corner).z
const inside=roads[1].z+inner
const far=roads[2].x-inner

function straight(a,b,kind,name,road) {
  const horizontal=Math.abs(b.x-a.x)>.01
  const length=Math.hypot(b.x-a.x,b.z-a.z)
  const dx=Math.round((b.x-a.x)/length),dz=Math.round((b.z-a.z)/length)
  const at=(s,offset=0)=>({x:a.x+dx*s-dz*offset,z:a.z+dz*s+dx*offset})
  const track={...name,...a,dx,dz,length,horizontal,yaw:Math.atan2(-dx,-dz),kind,road,at,
    half:kind==='lane'?5.6:halfRoad,front:kind==='lane'?9.4:corner,
    along:(x,z)=>(x-a.x)*dx+(z-a.z)*dz,
    across:(x,z)=>-(x-a.x)*dz+(z-a.z)*dx,
    nodes:[]}
  streets.push(track)
  if(kind==='ring'||kind==='lane')links.push(track)
  return track
}

function outlet(origin,yaw,axis,road,avenue) {
  const dx=-Math.round(Math.sin(yaw)),dz=-Math.round(Math.cos(yaw))
  const junction=dx ? (axis-origin.x)*dx : (axis-origin.z)*dz
  const at=(s,u=0)=>({x:origin.x+dx*s-dz*u,z:origin.z+dz*s+dx*u})
  perimeter.push({...origin,yaw,at,junction,across:junction+corner,run:junction-corner<.001?0:junction-corner,road,avenue})
  return at(junction)
}

for(const [i,r] of roads.entries()) {
  const start=outlet(point(i,r.min),r.yaw+Math.PI,[south,west,north][i],i,true)
  const end=outlet(point(i,r.max),r.yaw,[north,east,south][i],i,true)
  straight(start,end,'avenue',{zh:r.zh,en:r.en},i)
  for(const [j,s] of r.cross.entries()) {
    if(s===0 || (i<2 && s===r.end))continue
    const ends=[-1,1].map(side=>{
      const axis=side<0?[west,north,east][i]:[inner,inside,far][i]
      return outlet(point(i,s,side*sideStreetEnd),r.yaw-side*Math.PI/2,axis,i,false)
    })
    const zh=r.signs[j]
    straight(...ends,'branch',{zh,en:crossNames[zh]},i)
  }
}

// Both arms of each T continue around the block. The narrower lanes have
// their own kerbs and join the inner loop without crossing a shop footprint.
const ring={zh:'外環道',en:'Outer loop'},local={zh:'街區聯絡道',en:'Local road'}
const ew=(x,to,z,name=ring,kind='ring')=>straight({x,z},{x:to,z},kind,name)
const ns=(z,to,x,name=ring,kind='ring')=>straight({x,z},{x,z:to},kind,name)
ew(west,east,north)
ew(west,east,south)
ns(north,south,west)
ns(north,south,east)
ns(inside,south,inner,local)
ns(inside,south,far,local)
ew(inner,far,inside,local)
for(const [i,z] of [-180,22,195].entries()) {
  const n=[12,36,58][i]
  ew(inner,far,z,{zh:'聯絡道 '+n+' 巷',en:'Lane '+n+', Local Rd.'},'lane')
}
ns(inside,south,300,{zh:'聯絡道 28 巷',en:'Lane 28, Local Rd.'},'lane')

const eps=.001
// Which side actually opens at a T matters for both curb collisions and
// street furniture. The far side retains a continuous sidewalk and shops.
for(const a of streets) {
  for(const b of streets) {
    if(a.horizontal===b.horizontal)continue
    const x=a.horizontal?b.x:a.x,z=a.horizontal?a.z:b.z
    const d=a.along(x,z),u=b.along(x,z)
    if(d < -eps || d>a.length+eps || u < -eps || u>b.length+eps)continue
    const sign=a.dx*b.dz-a.dz*b.dx
    a.nodes.push({d,half:b.half,front:b.front,
      left:sign>0?u>eps:u<b.length-eps,right:sign>0?u<b.length-eps:u>eps})
  }
  a.nodes.sort((p,q)=>p.d-q.d)
}

export function runs(track,side,edge='half') {
  const spans=[]
  let start=0
  for(const n of track.nodes) {
    const open=side<0?n.left:side>0?n.right:true
    const w=n[edge]
    if(n.d<eps)start=open?w:-w
    else if(n.d>track.length-eps)spans.push([start,n.d+(open?-w:w)])
    else if(open) {
      spans.push([start,n.d-w])
      start=n.d+w
    }
  }
  return spans.filter(([a,b])=>b>a+eps)
}

export function nearStreet(x,z,radius=0) {
  for(const t of streets) {
    const s=t.along(x,z),margin=t.front+radius
    if(s>=-margin && s<=t.length+margin && Math.abs(t.across(x,z))<margin)return true
  }
  return false
}

// Keep the HUD and probe on the street being travelled, even when turning
// against the direction used for the timetable or driving in reverse.
export function streetAt(b) {
  let best,score=Infinity
  const dx=Math.sin(b.yaw),dz=Math.cos(b.yaw)
  for(const t of streets) {
    const s=t.along(b.x,b.z),offset=Math.abs(t.across(b.x,b.z))
    if(s < -t.half || s>t.length+t.half || offset>t.half+.1)continue
    const dist=offset/t.half-1.45*Math.abs(dx*t.dx+dz*t.dz)
    if(dist<score) { score=dist; best=t }
  }
  return best
}

// Test the whole oriented 12 m body against exposed kerb segments. There
// is deliberately no end-cap at a junction, including a narrow lane mouth.
const kerbs=[],returns=[]
for(const track of streets)for(const side of [-1,1]) {
  for(const [from,to] of runs(track,side)) {
    // The body may swing over the rounded return at the inside of a turn.
    const radius=Math.min(3.46,(to-from)/2)
    const a=from>0 ? from+radius:from
    const b=to<track.length ? to-radius:to
    const {x,z}=track.at((a+b)/2,side*track.half)
    kerbs.push({x,z,nx:-track.dz*side,nz:track.dx*side,w:track.horizontal?(b-a)/2:0,d:track.horizontal?0:(b-a)/2})
    const offset=side*(track.half+radius)
    if(a>from)returns.push({...track.at(a,offset),radius})
    if(b<to)returns.push({...track.at(b,offset),radius})
  }
}
// The front and rear of the body can sweep over a low curb. Test the
// tyre envelope at road level and the long overhangs with a little extra
// clearance. The overhang allowance stays inside the streetlight setback.
const sweep=.38
function crosses(edge,x,z,c,s,ac,as,width,length) {
  return Math.abs(x)<edge.w+width*ac+length*as &&
    Math.abs(z)<edge.d+length*ac+width*as &&
    Math.abs(x*c-z*s)<width+edge.w*ac+edge.d*as &&
    Math.abs(x*s+z*c)<length+edge.w*as+edge.d*ac
}
function clips(u,v,width,length,r) {
  const x=Math.max(0,u-width),z=Math.max(0,v-length)
  return x*x+z*z<r*r
}
export function onPavement(b) {
  if(!streetAt(b))return false
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),ac=Math.abs(c),as=Math.abs(s)
  for(const edge of kerbs) {
    const x=b.x-edge.x,z=b.z-edge.z
    if(Math.abs(x)>edge.w+6.5 || Math.abs(z)>edge.d+6.5)continue
    if(crosses(edge,x,z,c,s,ac,as,1.16,3.42) ||
       crosses(edge,x-sweep*edge.nx,z-sweep*edge.nz,c,s,ac,as,1.19,5.87))return false
  }
  for(const arc of returns) {
    const x=b.x-arc.x,z=b.z-arc.z
    if(Math.abs(x)>10 || Math.abs(z)>10)continue
    const u=Math.abs(x*c-z*s),v=Math.abs(x*s+z*c)
    if(clips(u,v,1.16,3.42,arc.radius) || clips(u,v,1.19,5.87,arc.radius-sweep))return false
  }
  return true
}

export const belt=[
  {x:(west+east)/2,z:north-73,yaw:0,width:east-west+146},
  {x:(west+east)/2,z:south+73,yaw:Math.PI,width:east-west+146},
  {x:west-73,z:(north+south)/2,yaw:Math.PI/2,width:south-north+146},
  {x:east+73,z:(north+south)/2,yaw:-Math.PI/2,width:south-north+146}
]
