import {
  Vector3, Quaternion, Color, BufferGeometry, BufferAttribute, DynamicDrawUsage,
  MeshBasicMaterial, Mesh, DoubleSide, NormalBlending, AdditiveBlending,
  DataTexture, LinearFilter, LinearMipmapLinearFilter
} from 'three'

const { sqrt, sin, cos, abs, max, min, exp, floor, PI, random } = Math
const TAU = PI * 2
const rand = (a, b) => a + (b - a) * random()
const clamp = x => min(1, max(0, x))
const puff = 0, smoke = 1, grit = 2, scar = 3, streak = 4, flash = 5, fire = 6, glare = 7
const size = 128

// One linear RGBA atlas for the whole pool, with soft borders between tiles.
function makeAtlas() {
  const bytes = new Uint8Array(4 * size * 2 * size * 4)
  let seed = 82037
  const field = Float32Array.from({length:65536}, () =>
    ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296))
  const smooth = t => t*t*(3-2*t)
  const lerp = (a,b,t) => a + (b-a)*t
  function noise(x,y) {
    const i = floor(x), j = floor(y)
    const u = smooth(x-i), v = smooth(y-j)
    const a = (j&255)*256, b = ((j+1)&255)*256
    const l = i&255, r = (i+1)&255
    return lerp(lerp(field[a+l],field[a+r],u),lerp(field[b+l],field[b+r],u),v)
  }
  function turbulence(x,y) {
    return .43*noise(x,y)+.27*noise(x*2.2,y*2.2)+.17*noise(x*4.6,y*4.6)
      +.09*noise(x*9.1,y*9.1)+.04*noise(x*21,y*21)
  }
  for (let tile=0;tile<8;tile++) for (let y=2;y<size-2;y++) for (let x=2;x<size-2;x++) {
    const u = (x+.5)/size*2-1, v = (y+.5)/size*2-1
    const r = sqrt(u*u+v*v)
    const n = turbulence(u*3.2+tile*12,v*3.2+17)
    const f = noise(x*.68,y*.68)
    const d = r + (n-.5)*.56 + (f-.5)*.052
    let a = 0, c = 1
    switch (tile) {
      case puff: case smoke:
        a = clamp((.88-d)*2.15)*clamp((1-r)*4)*(.37+n*.89)
        c = clamp(.64+(n-.5)*1.3+v*.16)
        break
      case grit:
        a = clamp((.74-r-(n-.5)*.71)*44)
        c = clamp(.53+(n-.5)*2+v*.3+f*.15)
        break
      case scar: {
        const angle = Math.atan2(v,u)
        const crack = abs(sin(angle*13+.42*sin(7*angle)+n*2.5))
        const chipped = r*(.82+.46*n)+(n-.5)*.48+(f-.5)*.13
        if (chipped<.14) { c = .009; a = .99 }
        else if (chipped<.29) { c = .033 + .052*f; a = .94 }
        else if (chipped<.52) { c = .21+.51*f-v*.3; a = .87 }
        else { c = .052; a = clamp((.92-r)*2.5)*(.22+(crack<.10 ? .67 : 0)) }
        break
      }
      case streak: {
        const width = .21+.79*(u+1)*.5
        const w = v/width
        a = (exp(-w*w*92)+.28*exp(-w*w*8))*clamp(10*(1-u))*clamp((u+1)*.6)
        break
      }
      case flash: {
        const rays = max(0,cos(7*Math.atan2(v,u)+n*2))**13
        a = exp(-15*r*r)+rays*exp(-3*r)*1.42
        break
      }
      case fire:
        a = clamp((.84-d)*2.15)*clamp((.96-r)*6)*(.37+n*.96)
        c = clamp(.91-.62*r+(n-.5)*1.9)
        break
      case glare:
        a = .66*exp(-28*r*r)+.34*exp(-5*r*r)
    }
    const offset = (((tile>>2)*size+y)*size*4+(tile%4)*size+x)*4
    bytes[offset] = bytes[offset+1] = bytes[offset+2] = 255*clamp(c)
    bytes[offset+3] = 255*clamp(a)
  }
  const texture = new DataTexture(bytes,size*4,size*2)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// Keep particle orientation in world space. A tracer is a ribbon along the shot,
// while a scar lies flush with its surface and smoke always faces the viewer.
function batch(scene,texture,count,kind) {
  const light = kind==='light', mark = kind==='mark'
  const geometry = new BufferGeometry()
  const attribute = (name,n) => {
    const attr = new BufferAttribute(new Float32Array(count*4*n),n)
    attr.setUsage(DynamicDrawUsage)
    geometry.setAttribute(name,attr)
    return attr
  }
  const pos = attribute('position',3), uv = attribute('uv',2), color = attribute('color',4)
  const indices = new Uint16Array(count*6)
  for (let i=0;i<count;i++) {
    const j = 4*i
    indices.set([j,j+1,j+2,j,j+2,j+3],6*i)
  }
  geometry.setIndex(new BufferAttribute(indices,1))
  geometry.setDrawRange(0,0)
  const material = new MeshBasicMaterial({
    map:texture, side:DoubleSide, vertexColors:true, depthWrite:false,
    transparent:true, blending:light ? AdditiveBlending : NormalBlending,
    fog:!light, polygonOffset:mark, polygonOffsetFactor:-1, polygonOffsetUnits:-1
  })
  material.forceSinglePass = true
  const mesh = new Mesh(geometry,material)
  mesh.name = 'FX / '+kind
  mesh.raycast = () => {}
  mesh.frustumCulled = mesh.visible = false
  mesh.renderOrder = mark ? -2 : light ? 4 : 2
  scene.add(mesh)
  const slots = Array.from({length:count},()=>({
    p:new Vector3(), v:new Vector3(), color:new Color(), age:0, life:0
  }))
  let next = 0, used = 0
  function emit(tile,position,velocity,life,width,tint,alpha=1) {
    const a = slots[next]
    next = (next+1)%count
    a.tile = tile
    a.p.copy(position)
    a.v.copy(velocity)
    a.color.setHex(tint)
    a.age = a.gravity = a.drag = a.delay = 0
    a.life = life
    a.width = width
    a.alpha = alpha
    a.angle = random()*TAU
    a.spin = rand(-1.6,1.6)
    a.tracer = false
    return a
  }
  function quad(a,p,u,v,alpha) {
    const i = used++*4
    const x = a.tile%4, y = a.tile>>2
    const l = (x+.022)*.25, r = (x+.978)*.25, b = (y+.022)*.5, t = (y+.978)*.5
    pos.setXYZ(i,p.x-u.x-v.x,p.y-u.y-v.y,p.z-u.z-v.z)
    pos.setXYZ(i+1,p.x+u.x-v.x,p.y+u.y-v.y,p.z+u.z-v.z)
    pos.setXYZ(i+2,p.x+u.x+v.x,p.y+u.y+v.y,p.z+u.z+v.z)
    pos.setXYZ(i+3,p.x-u.x+v.x,p.y-u.y+v.y,p.z-u.z+v.z)
    uv.setXY(i,l,b); uv.setXY(i+1,r,b); uv.setXY(i+2,r,t); uv.setXY(i+3,l,t)
    for (let k=0;k<4;k++) color.setXYZW(i+k,a.color.r,a.color.g,a.color.b,alpha)
  }
  function finish() {
    mesh.visible = used>0
    geometry.setDrawRange(0,used*6)
    if (used) for (const attr of [pos,uv,color]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,4*used*attr.itemSize)
      attr.needsUpdate = true
    }
    used = 0
  }
  function reset() {
    for (const a of slots) a.life = 0
    next = used = 0
    finish()
  }
  return {slots,emit,quad,finish,reset}
}

export function effects(scene) {
  const atlas = makeAtlas()
  const marks = batch(scene,atlas,112,'mark')
  const dust = batch(scene,atlas,224,'dust')
  const lights = batch(scene,atlas,176,'light')
  const batches = [marks,dust,lights]
  const up = new Vector3(0,1,0), right = new Vector3(1,0,0)
  const eye = new Vector3(), orientation = new Quaternion()
  const cx = new Vector3(), cy = new Vector3()
  const p = new Vector3(), v = new Vector3(), n = new Vector3()
  const U = new Vector3(), V = new Vector3(), toEye = new Vector3()
  function scatter(speed,forward) {
    v.set(rand(-1,1),rand(-1,1),rand(-1,1))
    v.addScaledVector(n,forward-v.dot(n)).normalize().multiplyScalar(speed)
    return v
  }
  function chip(position,big) {
    const a = dust.emit(grit,position,v,big ? rand(.53,1.42) : rand(.14,.53),
      big ? rand(.028,.14) : rand(.012,.054), random()<.54 ? 0x857666 : 0x413932)
    a.spin = rand(-12,12)
    a.gravity = 11
    a.drag = big ? 1.24 : 3.5
  }
  function spark(position,big) {
    const a = lights.emit(streak,position,v,big ? rand(.29,1.37) : rand(.085,.24),
      big ? rand(.018,.071) : rand(.021,.054),random()<.44 ? 0xffaa44 : 0xffd482)
    a.color.multiplyScalar(2.8)
    a.gravity = 8.7
    a.drag = big ? 2.5 : 4
  }
  function impact(point,normal,actorHit=false) {
    n.copy(normal || up).normalize()
    if (n.lengthSq()<.01) n.copy(up)
    p.copy(point).addScaledVector(n,.004)
    if (!actorHit) marks.emit(scar,p,n,rand(36,50),rand(.135,.216),0xafa597)
    p.addScaledVector(n,.048)
    const a = lights.emit(flash,p,v.setScalar(0),.076,actorHit ? .19 : .42,0xffc07d,actorHit ? .65 : .95)
    a.color.multiplyScalar(2)
    const count = actorHit ? 3 : 6
    for (let i=0;i<count;i++) {
      scatter(rand(.42,2.23),rand(.07,1.25))
      const cloud = dust.emit(puff,p,v,actorHit ? rand(.16,.32) : rand(.34,.88),
        actorHit ? rand(.18,.38) : rand(.26,.68),actorHit ? 0xa09b8c : 0xd1bda0,.64)
      cloud.drag = 4.8
      cloud.gravity = -.51
    }
    for (let i=0;i<count*2;i++) {
      scatter(rand(.91,5),rand(.22,1.25))
      chip(p,false)
    }
    if (!actorHit) for (let i=0;i<5;i++) {
      scatter(rand(2,7.5),rand(.11,.75))
      spark(p,false)
    }
  }
  function tracer(start,end,enemy=false) {
    if (start.distanceToSquared(end)<.01) return
    const a = lights.emit(streak,start,end,enemy ? .117 : .078,enemy ? .068 : .043,
      enemy ? 0xff963a : 0xffd698,enemy ? .91 : .74)
    a.tracer = true
    a.color.multiplyScalar(2.5)
  }
  function blast(point) {
    p.copy(point)
    n.copy(up)
    const burst = lights.emit(glare,p,v.setScalar(0),.239,8.7,0xffc07b,.8)
    burst.color.multiplyScalar(4)
    for (let i=0;i<17;i++) {
      scatter(rand(1.4,5.5),rand(.06,1.52))
      const a = lights.emit(fire,p,v,rand(.29,.65),rand(1.21,3.05),0xffaa47,.9)
      a.color.multiplyScalar(2.6)
      a.delay = rand(0,.105)
      a.drag = 3.85
      a.gravity = -3.6
    }
    for (let i=0;i<21;i++) {
      scatter(rand(1.1,5.9),rand(.12,2.1))
      const cloud = dust.emit(smoke,p,v,rand(1.8,4.7),rand(1.62,3.45),
        random()<.4 ? 0x8b7b6b : 0x48413a,.92)
      cloud.drag = 2.55
      cloud.gravity = -1.78
      cloud.delay = rand(.049,.34)
    }
    for (let i=0;i<12;i++) {
      const a = i*TAU/12, s = rand(5,8.5)
      v.set(cos(a)*s,.4,sin(a)*s)
      const trail = dust.emit(puff,p,v,rand(.72,1.52),rand(.98,2.2),0xb4a08b,.55)
      trail.drag = 2.52
    }
    for (let i=0;i<24;i++) {
      scatter(rand(3,11.5),rand(.17,1.77))
      chip(p,true)
    }
    for (let i=0;i<62;i++) {
      scatter(rand(2.7,17),rand(.05,1.75))
      spark(p,true)
    }
  }

  function update(dt,camera) {
    camera.getWorldPosition(eye)
    camera.getWorldQuaternion(orientation)
    cx.copy(right).applyQuaternion(orientation)
    cy.copy(up).applyQuaternion(orientation)
    for (const group of batches) {
      for (const a of group.slots) {
        if (a.age>=a.life) continue
        if (a.delay>0 && (a.delay-=dt)>0) continue
        const t = a.age/a.life
        let radius = a.width*.5, alpha = a.alpha
        const step = min(dt,a.life-a.age)
        a.age += step
        p.copy(a.p)
        if (a.tile===scar) {
          U.crossVectors(a.v,abs(a.v.y)>.88 ? right : up).normalize().applyAxisAngle(a.v,a.angle).multiplyScalar(radius)
          V.crossVectors(a.v,U)
          group.quad(a,p,U,V,alpha*clamp((1-t)*8))
          continue
        }
        if (!a.tracer) {
          a.p.addScaledVector(a.v,step)
          a.v.multiplyScalar(exp(-step*a.drag))
          a.v.y -= a.gravity*step
          if (a.p.y<.014 && a.v.y<0) {
            a.p.y = .014
            a.v.y *= -.29
            a.v.multiplyScalar(.64)
          }
        }
        if (a.tile===streak) {
          if (a.tracer) {
            const tip = min(1,.41+t)
            const tail = min(.995,t*.93)
            p.lerp(a.v,(tip+tail)*.5)
            U.subVectors(a.v,a.p).multiplyScalar((tip-tail)*.5)
          } else {
            U.copy(a.v).multiplyScalar(.019*(1-t))
            p.sub(U)
          }
          toEye.subVectors(eye,p)
          V.crossVectors(U,toEye)
          if (V.lengthSq()<1e-9) V.copy(cx)
          V.setLength(radius * min(1,toEye.length()*.84))
          group.quad(a,p,U,V,alpha*(1-t))
          continue
        }
        const theta = a.angle+a.age*a.spin
        if (a.tile===smoke || a.tile===puff) {
          radius *= .31+.91*sqrt(t)
          alpha *= (1-t)**1.47 * (a.tile===smoke ? min(1,12*t) : 1)
          if (a.tile===smoke) p.x += .21*a.age
        } else if (a.tile===fire) {
          radius *= .36+sqrt(t)
          alpha *= 1-t*t
          a.color.g *= exp(-step*4.61)
          a.color.b *= exp(-step*6.19)
        } else if (a.tile===grit) {
          alpha *= clamp((1-t)*5)
        } else {
          alpha *= (1-t)**2
        }
        alpha *= clamp((p.distanceTo(eye)-.19)*1.36)
        if (alpha<.005) continue
        U.copy(cx).multiplyScalar(cos(theta)).addScaledVector(cy,sin(theta)).multiplyScalar(radius)
        V.copy(cy).multiplyScalar(cos(theta)).addScaledVector(cx,-sin(theta)).multiplyScalar(radius)
        group.quad(a,p,U,V,alpha)
      }
      group.finish()
    }
  }
  function reset() { for (const group of batches) group.reset() }
  return { update, impact, tracer, blast, reset }
}
