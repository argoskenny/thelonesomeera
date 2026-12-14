import {center,east,SOUTH,MID,NORTH,WEST,TEE,EAST,frontages} from './layout.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const reach=2.702, radius=.272

// Shared walkable surface. Project onto the *union* of corridors, never onto
// whichever one the player happens to be facing. This also permits a diagonal
// approach to a corner or a shop without catching on an invisible wall.
export function navigation(ctx){
  let px,ps,best
  function clip(x,s){
    best=Infinity
    function candidate(a,b){
      const d=(x-a)**2+(s-b)**2
      if(d<best){best=d;px=a;ps=b}
    }
    const v=clamp(s,SOUTH-reach,NORTH+reach)
    for(const axis of [center,east]){
      const mid=axis(v)
      candidate(clamp(x,mid-reach,mid+reach),v)
    }
    const u=clamp(x,WEST,EAST)
    candidate(u,clamp(s,SOUTH-reach,SOUTH+reach))
    candidate(u,clamp(s,NORTH-reach,NORTH+reach))
    candidate(Math.max(u,TEE),clamp(s,MID-reach,MID+reach))
    for(const f of frontages)candidate(clamp(x,f.x0+radius,f.x1-radius),clamp(s,f.s0+radius,f.s1-radius))
  }
  const bins=new Map()
  const key=(x,z)=>Math.floor(x/4)+128*Math.floor(z/4)
  // Do not let the camera squeeze behind a parked two-wheeler into
  // the sliver between the drain and the nearest wall.
  const blocks=[...ctx.obstacles]
  for(const o of ctx.obstacles){
    if(!o.parked)continue
    const alongZ=Math.abs(o.c)>.7
    const cx=o.x<20?center(-o.z):east(-o.z)
    const cz=-o.z<0?-SOUTH:-o.z<60?-MID:-NORTH
    const dx=alongZ?Math.sign(o.x-cx)*.62:0,dz=alongZ?0:Math.sign(o.z-cz)*.62
    blocks.push({x:o.x+dx,z:o.z+dz,c:1,s:0,rx:alongZ?.68:o.rz,rz:alongZ?o.rz:.68})
  }
  for(const o of blocks){
    const r=Math.hypot(o.rx,o.rz)+.45
    for(let i=Math.floor((o.x-r)/4);i<=Math.floor((o.x+r)/4);i++)
      for(let j=Math.floor((o.z-r)/4);j<=Math.floor((o.z+r)/4);j++){
        const k=i+j*128
        if(!bins.has(k))bins.set(k,[])
        bins.get(k).push(o)
      }
  }
  function step(x,z){
    clip(x,-z)
    x=px;z=-ps
    const near=bins.get(key(x,z))
    if(!near)return [x,z]
    for(let pass=0;pass<3;pass++){
      let hit=false
      for(const o of near){
        const dx=x-o.x,dz=z-o.z
        const a=o.c*dx-o.s*dz,b=o.s*dx+o.c*dz
        let ax=a-clamp(a,-o.rx,o.rx),az=b-clamp(b,-o.rz,o.rz)
        const d=Math.hypot(ax,az)
        if(d>=radius)continue
        if(d>.00001){
          const f=(radius-d)/d;ax*=f;az*=f
        }else if(o.rx-Math.abs(a)<o.rz-Math.abs(b)){
          ax=(a<0?-1:1)*(o.rx+radius)-a
        }else az=(b<0?-1:1)*(o.rz+radius)-b
        x+=o.c*ax+o.s*az;z+=-o.s*ax+o.c*az
        hit=true
      }
      if(!hit)break
      clip(x,-z);x=px;z=-ps
    }
    return [x,z]
  }
  function height(x,z){
    const s=-z
    const d=Math.min(Math.abs(x-center(s)),Math.abs(x-east(s)),
      Math.abs(s-SOUTH),Math.abs(s-NORTH),Math.abs(s-MID))
    if(x>11&&x<33&&(s>NORTH+2.85||s<SOUTH-2.85))return .095
    return d>2.58?.066:0
  }
  return {step,height}
}

// A figure-eight circuit uses the shared alley in both loops. Keep the west
// approach a metre off the centre line beside the parked sedan.
export function circuit(){
  const route=[]
  const west=(s)=>center(s)+.14*Math.sin(s*.43)-1.14*Math.exp(-(((s-32)/5.2)**4))
  const right=(s)=>east(s)+.18*Math.sin(.41*s)
  const nodes=[[WEST,SOUTH],[TEE,MID],[EAST,MID],[EAST,NORTH],[WEST,NORTH],[TEE,MID],[EAST,MID],[EAST,SOUTH]]
  const lerp=(a,b,t)=>a+(b-a)*t
  function add(x,s){route.push({x,z:-s})}
  function corner(x,s,ex,es,nx,ns){
    for(let i=0;i<12;i++){
      const t=i/12
      add(x+ex*(1-t)**2+nx*t*t,s+es*(1-t)**2+ns*t*t)
    }
  }
  // Trim each right-angle corner and fit a quadratic between its tangents.
  for(let i=0;i<nodes.length;i++){
    const [x,s]=nodes[i],[u,v]=nodes[(i+1)%nodes.length],[a,b]=nodes[(i+nodes.length-1)%nodes.length]
    const vertical=v!==s
    const axis=x===EAST?right:west
    const dx=vertical?0:Math.sign(u-x),ds=vertical?Math.sign(v-s):0
    const ax=s===b?Math.sign(a-x):0,as=s===b?0:Math.sign(b-s)
    const trim=2.1
    const c=x===TEE&&as===-1?west(s-trim):x
    corner(c,s,ax*trim,as*trim,dx*trim,ds*trim)
    const count=Math.ceil((Math.abs(v-s||u-x)-trim*2)*4)
    for(let k=0;k<count;k++){
      const t=k/count
      const pos=lerp(s+ds*trim,v-ds*trim,t)
      const distance=lerp(c+dx*trim,u-dx*trim,t)
      const smooth=t=>t*t*(3-2*t)
      const w=smooth(Math.min(1,Math.min(t,1-t)*count/14))
      if(vertical){
        const base=lerp(x,u,t)
        const w2=x!==EAST&&Math.abs(pos-32)<4?1:w
        add(lerp(base,axis(pos),w2),pos)
      }else add(distance,s+w*(.12*Math.sin(distance*.28)+(s===SOUTH?.42:s===NORTH?-.52:0)))
    }
  }
  return route
}

const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
const angle=d=>Math.atan2(Math.sin(d),Math.cos(d))

// Manual exploration may end on the other side of a post or a row of bikes.
// Find a short collision-free connection to the route only when needed.
function join(nav,from,to){
  function clear(a,b){
    const n=Math.ceil(distance(a,b)/.115)
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
      const [u,v]=nav.step(x,z)
      if(Math.hypot(u-x,v-z)>.012)return false
    }
    return true
  }
  if(clear(from,to))return []
  const queue=[{...from,i:0,j:0}],seen=new Set([0])
  for(let k=0;k<queue.length&&k<4500;k++){
    const p=queue[k]
    if(clear(p,to)){
      const points=[to]
      for(let q=p;q;q=q.prev)points.push(q)
      const path=[]
      for(let i=points.length-1;i>0;){
        let j=0
        while(j<i-1&&!clear(points[i],points[j]))j++
        if(j>0)path.push(points[j])
        i=j
      }
      return path
    }
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const i=p.i+dx,j=p.j+dz,key=256*i+j
      if(seen.has(key))continue
      const q={i,j,x:from.x+i*.22,z:from.z+j*.22,prev:p}
      if(!clear(p,q))continue
      seen.add(key);queue.push(q)
    }
  }
  return []
}

export function makeGuide(nav){
  const points=circuit(),N=points.length
  let index=0,dir=1,destinations=[],time=0
  const at=i=>points[(index+i*dir+N)%N]
  function start(x,z,yaw){
    const here={x,z}
    let best=Infinity
    for(let i=0;i<N;i++){
      const a=points[i],b=points[(i+1)%N]
      const cos=Math.cos(heading(a,b)-yaw)
      const score=distance(here,a)+.37*(1-Math.abs(cos))
      if(score<best){best=score;index=i;dir=cos<0?-1:1}
    }
    destinations=join(nav,here,at(0))
    time=0
  }
  function advance(x,z,look,dt){
    const here={x,z}
    time+=dt
    if(destinations.length&&distance(here,destinations[0])<.132)destinations.shift()
    if(!destinations.length){
      for(let k=0;k<10&&distance(here,at(0))<.52;k++)index=(index+dir+N)%N
    }
    const goal=destinations[0]||at(0),d=distance(here,goal)
    const joining=destinations.length||d>1.2
    const aim=joining?goal:at(14)
    let yaw=heading(here,aim)
    const nearNorth=z<-77,nearSouth=z>22
    const interest=(nearNorth||nearSouth)?Math.exp(-(((x-22)/6)**2)):0
    if(!joining){
      const landmark={x:22,z:nearNorth?-90:32}
      yaw+=angle(heading(here,landmark)-yaw)*.8*interest
    }
    yaw+=.055*Math.sin(time*.43)+.041*Math.sin(time*.88)
    const tilt=.04+.044*Math.sin(time*.3)+.028*Math.sin(time*.58)+(nearNorth?.108:.016)*interest
    const speed=Math.min(d*4,1.45-.42*interest)*clamp(2.55-Math.abs(angle(yaw-look))*1.26,0,1)
    return {vx:(goal.x-x)*speed/Math.max(d,.001),vz:(goal.z-z)*speed/Math.max(d,.001),yaw,tilt}
  }
  return {start,advance,get progress(){return {index,dir,joining:destinations.length}}}
}
