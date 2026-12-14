import * as THREE from 'three'
import { height, water, river, bank, ponds, rng, ramp } from './world.js'
import { soundscape } from './soundscape.js'
import { wildlife } from './wildlife.js'

const {sin,cos,PI,min,max,floor,sqrt,abs} = Math
const TAU=PI*2, rand=rng(48916)

// One transparent pass. A quad camera-aligned in view space can resolve the
// projected length of a falling drop independently of its subpixel diameter.
function motes(ctx) {
  const cap=2048, g=new THREE.InstancedBufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  const centers=new THREE.InstancedBufferAttribute(new Float32Array(3*cap),3)
  const params=new THREE.InstancedBufferAttribute(new Float32Array(4*cap),4)
  centers.setUsage(THREE.DynamicDrawUsage)
  params.setUsage(THREE.DynamicDrawUsage)
  g.setAttribute('centerLife',centers)
  g.setAttribute('stateLife',params)
  const resolution={value:1000}
  const material=new THREE.ShaderMaterial({
    uniforms:{uDusk:ctx.dusk,uSun:ctx.sun,uResolution:resolution},
    vertexShader:`
      uniform vec3 uSun;
      uniform float uResolution, uDusk;
      attribute vec3 centerLife;
      attribute vec4 stateLife;
      varying vec4 lightLife;
      varying vec2 corner;
      void main() {
        vec4 a=viewMatrix*vec4(centerLife,1.);
        float d=length(a.xyz);
        float facing=max(0.,dot(normalize(centerLife-cameraPosition),uSun));
        float forwardLight=pow(facing,12.)*(1.-uDusk);
        float k=stateLife.z;
        float pixel=max(.00001,-a.z/(uResolution*projectionMatrix[1][1]));
        float rad=max(pixel*1.31,stateLife.x);
        vec3 c=vec3(.64,.79,.83)*(1.-.52*uDusk);
        float gain=stateLife.y*min(1.,stateLife.x/(pixel*1.2));
        if(k<.5) { // condensed moisture, strongest against low sun
          c+=vec3(1.75,1.03,.54)*forwardLight;
          gain*=.18+.82*forwardLight;
        } else if(k<1.5) { // gnat
          c=mix(vec3(.034,.027,.015),vec3(.93,.63,.29),forwardLight);
        } else if(k<2.5) { // firefly, including a small soft halo
          c=vec3(2.8,3.2,.42);
          rad=max(pixel*5.8,stateLife.x);
        } else if(k<4.5) { // falling/splashing water
          c+=vec3(.87,.64,.28)*forwardLight;
        } else { // attached dew
          c+=vec3(2.2,1.52,.81)*forwardLight;
          gain*=.47+.53*forwardLight;
        }
        a.xy+=position.xy*rad;
        if(k>2.5 && k<3.5) a.xyz+=viewMatrix[1].xyz*position.y*stateLife.w;
        gl_Position=projectionMatrix*a;
        lightLife=vec4(c,gain*smoothstep(.1,.53,d)*(1.-smoothstep(10.,24.,d)));
        corner=position.xy;
      }`,
    fragmentShader:`
      varying vec4 lightLife;
      varying vec2 corner;
      void main() {
        float r=dot(corner,corner);
        if(r>1.) discard;
        float alpha=lightLife.a*(1.-smoothstep(.04,1.,r));
        if(lightLife.g>3.) alpha=lightLife.a*(.91*exp(-16.*r)+.09*exp(-3.8*r));
        gl_FragColor=vec4(lightLife.rgb,alpha);
      }`,
    transparent:true,depthWrite:false,side:THREE.DoubleSide
  })
  material.forceSinglePass=true
  const mesh=new THREE.Mesh(g,material), size=new THREE.Vector2()
  mesh.name='Canopy drops · dew · insects'
  mesh.frustumCulled=false
  mesh.renderOrder=8
  mesh.onBeforeRender=(renderer)=>{
    resolution.value=renderer.getRenderTarget()?.height || renderer.getDrawingBufferSize(size).y
  }
  ctx.scene.add(mesh)
  let count=0
  function emit(x,y,z,r,a,k,l=0) {
    if(a<.008 || count>=cap) return
    centers.setXYZ(count,x,y,z)
    params.setXYZW(count++,r,a,k,l)
  }
  function flush() {
    g.instanceCount=count
    centers.clearUpdateRanges()
    params.clearUpdateRanges()
    centers.addUpdateRange(0,3*count); params.addUpdateRange(0,4*count)
    centers.needsUpdate=true; params.needsUpdate=true
    count=0
  }
  return {emit,flush}
}

// Mirror the local-space wind displacement of the plant under a dew drop.
// Silk strands do not bend with the understorey.
function dewAnchor(p,t,out) {
  const m=p.leaf
  out.set(p.x,p.y,p.z)
  if(!m)return out
  const flow=.49*p.x+.26*p.z
  const gust=sin(flow+t*1.64)+.46*sin(1.9*flow+t*.86)
  const flick=.19*sin(flow*4.9+t*3.3+p.y*2.14)
  const u=(gust+flick)*p.flex,v=(.29*flick+gust*.08)*p.flex,w=(.38*gust-.72*flick)*p.flex
  out.x+=m[0]*u+m[4]*v+m[8]*w
  out.y+=m[1]*u+m[5]*v+m[9]*w
  out.z+=m[2]*u+m[6]*v+m[10]*w
  return out
}
function spatialBins(points) {
  const cells=new Map()
  for(const p of points) {
    const key=floor(p.x/8)+128*floor(p.z/8)
    if(!cells.has(key)) cells.set(key,[])
    cells.get(key).push(p)
  }
  return cells
}
function insects(ctx,emit,cells) {
  const flies=[], dust=[], gnats=[], anchor=new THREE.Vector3()
  for(let i=0;i<176;i++) {
    const z=rand()*164-82
    const x=i<135?river(z)+(bank(z)+.7+rand()**2*11)*(rand()>.5?1:-1):rand()*142-71
    flies.push({x,z,y:height(x,z)+.54+1.2*rand(), seed:rand()*71, freq:.64+rand()*.91})
  }
  for(let i=0;i<408;i++) {
    dust.push({x:rand()*22,y:rand()*13,z:rand()*22,r:rand()*.0037+.001,seed:i*3.99})
  }
  for(let i=0;i<84;i++) {
    const x=rand()*150-75,z=rand()*150-75
    gnats.push({x,y:max(water(x,z),height(x,z))+.65+1.4*rand(),z})
  }
  const wrap=(a,b,d)=>a-d*floor((a-b)/d+.5)
  return t=>{
    const {x,y,z}=ctx.camera.position, twilight=ramp(.37,.95,ctx.dusk.value)
    for(let j=floor(z/8)-1;j<=floor(z/8)+1;j++) {
      for(let i=floor(x/8)-1;i<=floor(x/8)+1;i++) {
        const pool=cells.get(i+j*128)
        if(!pool) continue
        for(const p of pool) {
          const dx=x-p.x,dz=z-p.z,dy=y-p.y, r2=dx*dx+dy*dy+dz*dz
          if(r2>55)continue
          const cosine=(dx-.3*dz)/sqrt(.001+r2)
          const glint=sin(31*cosine+.65*t+43*p.x-7*p.y)
          dewAnchor(p,t,anchor)
          const replenished=ramp(.01,4.5,t-(p.drainedAt??-10))
          emit(anchor.x,anchor.y,anchor.z,.0023*replenished,(.28+.58*glint**8)*(1-r2/55),5)
        }
      }
    }
    const count=ctx.quality===0?160:ctx.quality===1?260:dust.length
    for(let i=0;i<count;i++) {
      const p=dust[i]
      const a=p.seed,s=t*.35+a
      const xx=wrap(p.x+t*.049+.31*sin(s),x,22)
      const yy=wrap(p.y+sin(.76*s)*.24-.019*t,y,13)
      const zz=wrap(p.z+.34*sin(s*.9+a),z,22)
      const edge=max(abs(xx-x),abs(zz-z),abs(yy-y)*1.69)
      emit(xx,yy,zz,p.r,.41*ramp(10.98,6.5,edge),0)
    }
    for(const p of gnats) {
      if(abs(p.x-x)>15||abs(p.z-z)>15)continue
      for(let j=0;j<13;j++) {
        const phase=p.x+3*j+t*(1.21+j*.061)
        emit(p.x+.51*sin(phase)+.14*sin(t*7.7+j),
          p.y+.32*cos(phase*1.76)+.05*sin(j*4+t*14),
          p.z+.52*sin(phase*.99+j)+.12*sin(t*9.4+j),
          .0021,.67,.99)
      }
    }
    if(twilight>0) for(const p of flies) {
      if(abs(p.x-x)>24 || abs(p.z-z)>24) continue
      const a=p.seed+t*p.freq
      const blink=max(0,cos(a+.43*sin(a*.75)))**5*twilight
      emit(p.x+.48*cos(a*.71),p.y+.22*sin(a*1.65),p.z+.4*sin(a*.93),.023,blink,2)
    }
  }
}

export function life(ctx) {
  const cells=spatialBins(ctx.dew || []), anchor=new THREE.Vector3()
  const {emit,flush}=motes(ctx), fauna=wildlife(ctx,dewAnchor), haze=insects(ctx,emit,cells)
  const sound=soundscape(ctx), entries=ctx.ripples.value
  const drops=Array.from({length:28},()=>({end:-40}))
  const sprays=Array.from({length:20},()=>({at:-40}))
  let iRipple=0,iDrop=0,iSpray=0, next=.11, clock=0
  function splash(x,y,z,t,amp) {
    entries[iRipple].set(x,z,t,amp)
    iRipple=(iRipple+1)%entries.length
    const s=sprays[iSpray]
    s.x=x; s.y=y; s.z=z; s.at=t; s.amp=amp; s.theta=rand()*TAU
    iSpray=(iSpray+1)%sprays.length
  }
  function step(x,z,speed) {
    const w=water(x,z), h=height(x,z)
    let onRock=false
    for(const c of ctx.colliders) {
      if(!c.top || c.top>h+.31 || abs(c.x-x)>c.r || abs(c.z-z)>c.r)continue
      const d=Math.hypot(c.x-x,c.z-z)/c.r
      if(h+(c.top-h)*(1-ramp(.32,1.15,d))>max(h+.04,w)) {
        onRock=true
        break
      }
    }
    if(!onRock && w>-500) splash(x,w,z,clock,min(2,1.24+.155*speed))
    sound.step(x,z,speed,onRock)
  }
  function seedDrop(camera,t) {
    const r=1+rand()*11, a=rand()*TAU
    let x=camera.x+cos(a)*r,z=camera.z+sin(a)*r
    const kind=rand()
    let source, release
    if(kind<.185) {
      let p,nearest=100
      for(const q of ponds) {
        const r2=(q.x-camera.x)**2+(q.z-camera.z)**2
        if(r2<nearest) {nearest=r2;p=q}
      }
      if(p) {
        x=p.x+.61*cos(a)*p.rx
        z=p.z+.62*sin(a)*p.rz
      } else if(abs(camera.x-river(z))<11) {
        x=river(z)+.77*bank(z)*sin(a*4)
      }
    } else if(kind<.31 && abs(camera.x-river(z))<12) {
      z=camera.z+rand()*12-6
      x=river(z)+.72*bank(z)*sin(a*4)
    } else if(kind<.56) {
      const near=cells.get(floor(x/8)+128*floor(z/8))
      if(near) {
        const p=near[floor(rand()*near.length)]
        if(p.y-height(p.x,p.z)>.26 && (!p.drainedAt||p.drainedAt<t-5)) {
          source=p
          dewAnchor(p,t,anchor)
          x=anchor.x; z=anchor.z; release=anchor.y
        }
      }
    }
    const surface=water(x,z)
    let h=max(surface,height(x,z))
    for(const c of ctx.colliders) {
      if(abs(c.x-x)>c.r || abs(c.z-z)>c.r)continue
      if((c.x-x)**2+(c.z-z)**2>c.r*c.r)continue
      if(c.top==null)return
      h=max(h,c.top)
    }
    if(source) {
      if(release-h<.14)return
      source.drainedAt=t
    }
    const d=drops[iDrop]
    d.x=x; d.z=z; d.y=h; d.wet=surface===h
    d.start=t; d.end=t+sqrt((source?release-h:4.3+rand()*6)/4.905)
    d.amp=.57+rand()*.47; d.wind=.025*rand()+.028
    if(source) d.x+=d.wind*(d.end-t)
    iDrop=(iDrop+1)%drops.length
  }
  function update(dt,t) {
    clock=t
    const cam=ctx.camera.position
    if(t>=next) {
      seedDrop(cam,t)
      if(rand()>.83) seedDrop(cam,t+.012)
      next=t+.073+rand()**2*.59
    }
    for(const d of drops) {
      if(d.end<0 || t<d.start)continue
      if(t>=d.end) {
        if(d.wet) splash(d.x,d.y,d.z,t,d.amp)
        if(rand()<(d.wet?.81:.31)) sound.droplet(d.x,d.y,d.z,d.wet,d.amp)
        d.end=-1
        continue
      }
      const f=t-d.start,s=d.end-d.start,y=d.y+4.905*(s*s-f*f)
      emit(d.x-d.wind*(d.end-t),y,d.z,.0032*d.amp,
        .42*ramp(0,.12,f),3,min(.047,.048*f))
    }
    for(const s of sprays) {
      const u=t-s.at
      if(u>.46)continue
      for(let i=0;i<(s.amp>1.18?13:5);i++) {
        const a=i*2.4+s.theta
        const rise=u*((.74+.32*cos(a*1.45))*s.amp-4.905*u)
        if(rise<0)continue
        const r=(.47+.23*cos(i*3.7))*s.amp*u
        emit(s.x+r*sin(a),s.y+rise,s.z+r*cos(a),.0035*s.amp,.58,4)
      }
    }
    haze(t)
    flush()
    fauna(dt,t)
    sound.update(t)
  }
  return {update,setAudio:sound.setAudio,step}
}
