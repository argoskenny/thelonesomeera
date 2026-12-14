import * as THREE from 'three'
import { height, path, river, level, water, rng, ramp } from './world.js'
const {sin,cos,PI,min,max,abs,atan2,hypot}=Math

// Local -Z is forward. Body, feather groups, antennae and articulated pairs of
// wings are built in one mesh per animal. Coordinates below are in millimetres.
function flier(bird, material, morph) {
  const p=[], colors=[], side=[], indices=[]
  const color=new THREE.Color()
  function v(x,y,z,c,wing=0) {
    p.push(x*.001,y*.001,z*.001)
    color.set(c)
    colors.push(color.r,color.g,color.b)
    side.push(wing)
    return side.length-1
  }
  function body(profile) {
    const base=side.length
    for(let i=0;i<profile.length;i++) {
      const [z,y,rx,ry,back,belly]=profile[i]
      for(let j=0;j<12;j++) {
        const a=PI*j/6, k=base+i*12+j, next=k+(j===11?-11:1)
        v(rx*sin(a),y+ry*cos(a),z,cos(a)<-.18?belly:back)
        if(i)indices.push(k-12,next-12,k,k,next-12,next)
      }
    }
  }
  function fan(sign,hub,edge,c,tip,wing=0) {
    const h=v(sign*hub[0],hub[1],hub[2],c,sign*wing)
    let last
    for(let i=0;i<edge.length;i++) {
      const point=edge[i], k=v(sign*point[0],point[1],point[2],point[3]||tip,sign*wing)
      if(i) indices.push(h,last,k)
      last=k
    }
    indices.push(h,last,h+1)
  }
  if(bird) {
    const back=0x283039, front=0x785347, throat=0xb0a69a
    body([[-86,10,.4,.55,0x151518,0x161618],[-69,12,8,5,back,front],[-56,15,19,15,back,front],
      [-44,12,23,18,back,front],[-20,1,27,22,back,throat],[10,0,25,17,back,throat],
      [48,4,11,8,back,0x918476],[62,5,5,2,back,back]])
    for(const s of [-1,1]) {
      fan(s,[10,4,66],[[0,4,28],[16,3,41],[25,2,117],[18,2,104],[9,2,85],[0,3,81]],back,0x22232b)
      fan(s,[71,7,-4],[[7,0,-33],[45,6,-49],[78,7,-55],[124,4,-43],
        [157,1,-21],[195,0,19],[162,1,5],[184,0,26],[148,1,9],[165,1,29],
        [125,1,12],[140,1,30],[105,1,16],[102,2,23],[83,2,17],[75,2,24],
        [58,1,21],[39,1,25],[8,0,25]],0x383d43,0x1e2229,1)
    }
  } else {
    const ink=0x1f201f, dot=morph?0xa8dedc:0xe6c895
    body([[-12,1,.5,.4,ink,ink],[-10,1,1.6,1.4,ink,ink],[-6,.3,2,1.9,ink,ink],
      [5,0,1.3,1.2,ink,ink],[15,-1,.3,.2,ink,ink]])
    for(const s of [-1,1]) {
      const a=v(s*.6,1,-10,ink)
      v(s*1.2,1,-10,ink); v(s*5,3,-18,ink); v(s*6,3,-21,ink)
      indices.push(a,a+1,a+2,a+1,a+2,a+3)
      // Each cell is a tapered, pale patch edged by near-black wing veins.
      const fore=[[1,0,-7],[10,1,-13],[22,2,-19],[32,2,-22],[40,1,-22],
        [44,1,-19],[42.5,1,-14],[40,1,-10],[38,1,-5],[35,1,-1],[32,1,2],
        [28,1,5],[23,1,7],[10,.5,6],[1,.1,2]]
      const rear=[[1,0,0],[19,1,-1],[30,1,2],[32,1,7],[30,1,11],[27,1,14],
        [23,1,18],[18,1,21],[12,1,22],[8,1,20],[5,1,17],[1,0,7]]
      for(let j=0;j<2;j++) {
        const rim=j?rear:fore
        const hub=j?[6,.7,4]:[7,.7,-5]
        for(let i=1;i<rim.length;i++) {
          const a=rim[i-1], b=rim[i]
          const inner= .16+.1*sin(4*i)
          const start=v(hub[0]*s,hub[1],hub[2],ink,s)
          function point(f,u,c) {
            const x=(a[0]+(b[0]-a[0])*u)*f+hub[0]*(1-f)
            const z=(a[2]+(b[2]-a[2])*u)*f+hub[2]*(1-f)
            return v(s*x,(j?-.3:.3)+x*.023,z,c,s)
          }
          let left=start,right=start
          for(const [f,c] of [[inner,ink],[inner+.063,dot],[.65,dot],[.74,ink],[.8,ink],[.861,dot],[.92,ink],[1,ink]]) {
            const l=point(f,.064,c),r=point(f,.936,c)
            indices.push(left,l,r)
            if(left!==right)indices.push(left,r,right)
            left=l;right=r
          }
        }
      }
    }
  }
  const geom=new THREE.BufferGeometry()
  const pos=new THREE.Float32BufferAttribute(p,3)
  pos.setUsage(THREE.DynamicDrawUsage)
  geom.setAttribute('position',pos)
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  geom.boundingSphere=new THREE.Sphere(new THREE.Vector3(),bird?.3:.09)
  const mesh=new THREE.Mesh(geom,material)
  mesh.name=bird?'River swift':'Canopy butterfly'
  mesh.receiveShadow=true
  // Proximal stroke precedes flexible wing tips, which trail during recovery.
  function beat(t,flying=1) {
    const cycle=bird?t*38.2+1.7*sin(t*2):t*41+1.9*sin(t*4.2)
    const stroke=bird?ramp(-.5,.23,sin(t*2.2)+.27):.88+.12*sin(t*1.47)
    const rest=(1-flying)*(1.28+.137*sin(t*1.87))
    const a=bird?.083+stroke*.72*sin(cycle):rest+flying*(.42+stroke*.91*sin(cycle))
    const b=bird?.087+stroke*.88*sin(cycle-.71):rest+flying*(.39+stroke*.97*sin(cycle-.24))
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b)
    const hinge=bird?.074:.018
    for(let i=0;i<side.length;i++) if(side[i]) {
      const x=abs(p[i*3]), y=p[i*3+1], root=min(hinge,x), tip=x-root
      pos.setX(i,(root*ca+tip*cb-y*sa)*side[i])
      pos.setY(i,root*sa+tip*sb+y*ca)
    }
    pos.needsUpdate=true
    geom.computeVertexNormals()
  }
  return {mesh,beat}
}

export function wildlife(ctx,dewAnchor) {
  const rand=rng(3405)
  const organic=new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.86,side:THREE.DoubleSide
  })
  const pair=[], butterflies=[]
  for(let i=0;i<2;i++) {
    const f=flier(true,organic)
    f.mesh.visible=false
    pair.push(f); ctx.scene.add(f.mesh)
  }
  for(let i=0;i<9;i++) {
    const f=flier(false,organic,i%2===0)
    f.z=[18,11,-9,-33,-54,39,50,-16,2][i]
    f.stream=i%2===1
    f.phase=rand()*57; f.rate=.65+rand()*.4
    // Settle onto a real moving leaf as the air cools.
    const perchX=f.stream?river(f.z):path(f.z)
    let best=5.4*5.4
    for(const p of ctx.dew||[]) {
      const d=(p.x-perchX)**2+(p.z-f.z)**2
      if(p.leaf && d<best && p.y>max(height(p.x,p.z),water(p.x,p.z))+.31) {
        f.perch=p
        best=d
      }
    }
    f.mesh.scale.setScalar(.82+.34*rand())
    f.mesh.visible=false
    butterflies.push(f); ctx.scene.add(f.mesh)
  }

  const last=new THREE.Vector3(), leaf=new THREE.Vector3()
  let departure=9, direction=-1, startZ, number=1
  return (dt,t)=>{
    const view=ctx.camera.position
    for(const f of butterflies) {
      const mesh=f.mesh
      if(abs(f.z-view.z)>23 || abs(view.x)>26) {
        mesh.visible=false
        continue
      }
      const u=t*f.rate+f.phase
      let z=f.z+2.4*sin(.41*u)+.43*sin(u*1.3)
      let x=(f.stream?river(z):path(z))+.83*cos(.94*u)+.21*sin(3.32*u)
      let y=max(height(x,z),water(x,z))+.97+.27*sin(u*1.75)+.12*sin(u*3.76)
      const flying=f.perch?ramp(-.5,.11,sin(.21*u)+.18-ctx.dusk.value**2*1.7):1
      if(flying<1) {
        dewAnchor(f.perch,t,leaf)
        x=leaf.x+(x-leaf.x)*flying
        z=leaf.z+(z-leaf.z)*flying
        y=max(height(x,z)+.15,water(x,z)+.15,
          leaf.y+.005+(y-leaf.y)*flying+.35*sin(PI*flying))
      }
      if(!mesh.visible) mesh.position.set(x,y,z)
      last.copy(mesh.position)
      mesh.position.x=x; mesh.position.z=z
      mesh.position.y+=(y-mesh.position.y)*(1-flying*Math.exp(-dt*4.5))
      mesh.position.y+=.004*cos(t*41)*ramp(0,.018,dt)*flying
      const dx=x-last.x,dz=z-last.z
      mesh.rotation.set((.12+.21*sin(4*u))*flying,
        flying>.08 && hypot(dx,dz)>.00001?atan2(-dx,-dz):mesh.rotation.y,
        sin(u*2.15)*.46*flying,'YXZ')
      mesh.visible=mesh.position.distanceToSquared(view)<400
      if(mesh.visible)f.beat(t+f.phase,flying)
    }
    // Follow the open creek corridor to keep the flight path clear of trunks.
    if(t>departure && startZ===undefined) {
      if(abs(view.x-river(view.z))>26) departure=t+6
      else {
        direction=rand()>.5?1:-1
        number=rand()<.48?2:1
        startZ=view.z-direction*43
      }
    }
    if(startZ===undefined)return
    for(let i=0;i<pair.length;i++) {
      const {mesh,beat}=pair[i]
      const a=t-departure-.29*i
      mesh.visible=a>=0 && a<10.6 && i<number
      if(!mesh.visible)continue
      const z=startZ+a*8.2*direction
      const x=river(z)+.52*sin(a*2)+.76*i
      const y=level(z)+4.25+.73*sin(a*1.56)+.63*i+.1*cos(38*a)
      const gradient=river(z+.5)-river(z-.5)
      mesh.position.set(x,y,z)
      mesh.rotation.set(.108*cos(1.56*a),atan2(-direction*gradient,-direction),
        .24*sin(2.2*a),'YXZ')
      beat(a)
    }
    if(t-departure>11) {
      startZ=undefined
      departure=t+22+rand()*53
    }
  }
}
