import * as T from 'three'
import { smudge } from './debris.js'

const random = Math.random
const signed = () => 2*random()-1
const v = () => new T.Vector3()
const up = v().set(0,1,0)

// Each pool has a fixed draw budget, including when a pole takes out an
// entire bundle of lines or a row of scooters detonates in quick succession.
export function streetEffects(scene) {
  const clouds = smudge()
  const transform = new T.Object3D(), direction = v()
  const pools = []
  function pool(geo, material, capacity, layer) {
    const mesh = new T.InstancedMesh(geo,material,capacity)
    const fade = new T.InstancedBufferAttribute(new Float32Array(capacity),1)
    geo.setAttribute('fade',fade)
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float fade; varying float vFade;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;')
      shader.fragmentShader = 'varying float vFade;\n' + shader.fragmentShader.replace(
        '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;')
    }
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.renderOrder = layer
    scene.add(mesh)
    const slots = Array.from({ length:capacity }, () => ({
      age: 0, life: 0, pos: v(), velocity: v(), color: new T.Color(), size: 0
    }))
    const group = { slots, mesh, fade }
    pools.push(group)
    let next = 0
    return (at, life, size, color, speed, rise) => {
      const p = slots[next++ % capacity]
      p.pos.copy(at)
      p.age = 0
      p.life = life
      p.size = size
      p.color.set(color)
      p.velocity.set(signed(),signed(),signed()).normalize().multiplyScalar(speed)
      p.velocity.y += rise
      return p
    }
  }
  const basic = (map, additive) => new T.MeshBasicMaterial({
    transparent:true, depthWrite:false, map, blending:additive ? T.AdditiveBlending : T.NormalBlending
  })
  const smoke = pool(new T.PlaneGeometry(),basic(clouds,false),96,3)
  const flame = pool(new T.PlaneGeometry(),basic(clouds,true),96,4)
  const sparks = pool(new T.BoxGeometry(),basic(null,true),520,5)
  const chips = pool(new T.BoxGeometry(),new T.MeshStandardMaterial({ roughness:.96, transparent:true }),260,1)
  const fibre = pool(new T.ConeGeometry(.5,1,5),new T.MeshStandardMaterial({ roughness:.94, transparent:true }),190,1)
  // Fold the blade down each side of its midrib. The leaf lies in XZ
  // when it settles, but catches the light on both faces during its fall.
  const blade = new T.BufferGeometry()
  blade.setAttribute('position',new T.Float32BufferAttribute([
    0,.03,-.5, -.21,0,-.1, 0,.1,-.1, .21,0,-.1, -.14,0,.2, 0,.07,.2, .14,0,.2, 0,-.03,.5
  ],3))
  blade.setIndex([0,1,2, 0,2,3, 1,4,2, 4,5,2, 2,5,3, 5,6,3, 4,7,5, 5,7,6])
  blade.computeVertexNormals()
  const leaf = pool(blade,new T.MeshStandardMaterial({roughness:.72,transparent:true,side:T.DoubleSide}),520,2)
  const [soot,heat,hot,,wood,foliage] = pools
  const light = new T.PointLight(0xffa33d,0,11)
  scene.add(light)
  const bolt = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(3*2*240),3)
  bolt.setAttribute('position',positions)
  const arcs = new T.LineSegments(bolt, new T.LineBasicMaterial({color:new T.Color(3,7,14)}))
  arcs.frustumCulled = false
  scene.add(arcs)
  let vertices = 0, flash = 0
  function electric(at, strength) {
    flame(at,.16,1.05*strength,0x62bcff,0,0).color.multiplyScalar(9)
    for (let j=0; j<3 && vertices+16<=positions.count; j++) {
      const a = at.clone()
      direction.set(signed(),signed(),signed()).normalize().multiplyScalar(.136*strength)
      for (let i=0; i<8; i++) {
        positions.setXYZ(vertices++,a.x,a.y,a.z)
        a.add(direction).addScaledVector(transform.position.set(signed(),signed(),signed()),.09)
        positions.setXYZ(vertices++,a.x,a.y,a.z)
      }
    }
    flash = .085
    positions.needsUpdate = true
    for (let i=0;i<36*strength;i++) {
      sparks(at,.18+random()*.59,.026+random()*.024,i%3 ? 0x82dfff : 0xffac42,
        2+random()*6,1).color.multiplyScalar(7)
    }
    if (light.intensity < 36) {
      light.color.set(0x7ecfff)
      light.position.copy(at)
      light.intensity = 55
    }
  }

  function burst(kind, part, at, force) {
    if (kind === 'scatter' && part.kind === 'planter') {
      for (let i=0; i<56; i++) {
        const tint = [part.tint,0x392619,0x64922e,0x533321][i%4]
        chips(at,.67+random()*1.8,.035+random()*.12,tint,1+random()*3,2)
      }
      for (let j=0; j<5; j++) smoke(at,1.1,.96,0x66432c,1,.6)
    }
    if (kind === 'break' && part.kind === 'cone') {
      for (let i=0; i<6; i++) smoke(at,.46,.69,0x948573,1.4,.21)
    }
    if (kind === 'break' && ['cover','barrier','fence','sign'].includes(part.kind)) {
      for (let i=0; i<26; i++) {
        const p = sparks(at,.18+random()*.46,.02,0xffae48,1+random()*5,1.35)
        p.color.multiplyScalar(5)
        p.pos.x += signed()*part.w*.4
        p.pos.z += signed()*part.d*.4
      }
      if (part.kind === 'sign' || part.kind === 'barrier' || part.kind === 'fence') {
        for (let j=0; j<18; j++) chips(at,1.8,.07+random()*.12,j%2 ? 0xb9b2a5 : 0x444345,random()*4,1)
      }
    }
    if (kind === 'arc') electric(at,force ?? 1)
    if (kind === 'blast') {
      light.position.copy(at)
      light.color.set(0xff7e26)
      light.intensity = 470
      for (let j=0; j<25; j++) {
        const p = smoke(at,2.6+random()*2.8,1.8+random()*2.3,j%3 ? 0x2d2825 : 0x514842,random()*3,2)
        p.velocity.y = Math.max(.85,p.velocity.y)
        p.age = -random()*.47
        const fire = flame(at,.36+random()*.78,1.5+random()*2.4,j%3 ? 0xff630d : 0xffc534,random()*4,1.9)
        fire.color.multiplyScalar(2.7)
        fire.age = -random()*.17
      }
      flame(at,.2,4,0xffde8d,0,0).color.multiplyScalar(8)
      for (let j=0; j<118; j++) {
        sparks(at,.38+random(),.023+random()*.028,0xff8725,3+random()*11,3).color.multiplyScalar(6)
      }
    }
    if (part.kind !== 'tree') return
    if (kind === 'hit') shavings(at,Math.min(23,8+Math.floor(force*.05)))
    if (kind === 'timber') {
      shavings(part.stump.pos.clone().setY(part.cutHeight),38)
      for (const q of part.pieces) {
        if (q.branch && q.hidden && !q.cleared) scatterLeaves(q.end.clone().add(part.pos),6,1.4)
      }
    }
    if (kind === 'branch' || kind === 'brush') {
      if (kind === 'branch') shavings(at,15)
      shedTwigs(part,kind === 'branch' ? 3.6 : 2)
    }
    if (kind === 'splinter') {
      for (const q of part.pieces) {
        if (q.released !== part.splitTime) continue
        if (q.branch) {
          shedTwigs(q,4.4)
        } else {
          const crack = q.axis.clone().applyQuaternion(q.quat).multiplyScalar(-q.half.y).add(q.pos)
          shavings(crack,24)
        }
      }
    }
  }
  function shavings(at,count) {
    for (let i=0; i<count; i++) {
      const wide = i%3 === 0
      const tint = wide ? 0x6f4c30 : i%2 ? 0xedc080 : 0xbc7f42
      const p = (wide ? chips : fibre)(at,1.7+random()*2.35,.055+random()*(wide ? .11 : .27),
        tint,1.25+random()*4.3,1.55)
      p.pos.y += signed()*.14
    }
    for (let j=0; j<count/8; j++) {
      const p = smoke(at,.48+random()*.48,.43+random()*.55,0xcfad7b,random()*1.45,.53)
      p.pos.y += signed()*.18
    }
  }
  function shedTwigs(q,speed) {
    for (const point of q.sprays) {
      const at = direction.copy(point).applyQuaternion(q.quat).add(q.pos)
      scatterLeaves(at,speed > 2 ? 2 : 1,speed)
    }
  }
  function scatterLeaves(at,count,speed) {
    const palette = [0x537020,0x789b26,0x495f18,0x25541f,0x96712a,0x84a445]
    for (let i=0; i<count; i++) {
      const p = leaf(at,5.6+random()*3.8,.085+random()*.112,palette[i%palette.length],
        (.42+random())*speed,1.4)
      p.phase = random()*Math.PI*2
      p.pos.x += signed()*.32
      p.pos.z += signed()*.32
      p.pos.y = Math.max(.14,p.pos.y+signed()*.31)
    }
  }
  function reset() {
    for (const {mesh,slots} of pools) {
      for (const p of slots) p.life = 0
      mesh.count = 0
    }
    light.intensity = vertices = flash = 0
    bolt.setDrawRange(0,0)
  }
  function update(dt,camera) {
    flash -= dt
    if (flash<=0) vertices = 0
    bolt.setDrawRange(0,vertices)
    light.intensity *= Math.exp(-dt*7)
    for (const group of pools) {
      const {slots,mesh,fade} = group
      let n = 0
      for (const p of slots) {
        if (p.age>=p.life) continue
        p.age += dt
        if (p.age<0 || p.age>=p.life) continue
        const t = p.age/p.life
        const {velocity,pos,size} = p
        pos.addScaledVector(velocity,dt)
        let alpha = Math.min(1,(1-t)*3)
        if (group === soot || group === heat) {
          const fire = group === heat
          velocity.multiplyScalar(Math.exp(-dt*(fire ? 2 : 1)))
          velocity.y += dt*(fire ? 4 : 1.8)
          if (!fire) velocity.x += dt*.82
          transform.quaternion.copy(camera.quaternion)
          transform.rotateZ(size*5+t)
          transform.scale.setScalar(size*(fire ? .34+Math.sin(t*Math.PI)*.74 : .45+t*1.65))
          alpha = fire ? (1-t)**2 : .67*Math.min(1,t*14)*(1-t)**1.5
        } else if (group === foliage) {
          const phase = p.phase+p.age*(4.2+size*23)
          if (pos.y > .025) {
            velocity.multiplyScalar(Math.exp(-dt*1.82))
            velocity.y -= dt*(2.14+size*7)
            velocity.x += dt*(1.21+3.3*Math.sin(phase))
            velocity.z += dt*3.7*Math.cos(phase*.77)
            transform.rotation.set(.84*Math.sin(phase),phase*.61,1.34*Math.cos(phase*.83))
          } else {
            pos.y = .025
            velocity.set(0,0,0)
            transform.rotation.set(0,p.phase,0)
          }
          transform.scale.setScalar(size)
        } else {
          velocity.y -= dt*10
          if (pos.y < .04) {
            pos.y = .04
            velocity.y = Math.abs(velocity.y)*.31
            velocity.x *= .8
            velocity.z *= .8
          }
          if (group === hot) {
            transform.quaternion.setFromUnitVectors(up,direction.copy(velocity).normalize())
            transform.scale.set(size,Math.max(size,velocity.length()*.043),size)
          } else {
            if (pos.y <= .04 && velocity.y < .31) transform.rotation.set(Math.PI*.5,size*570,0)
            else transform.rotation.set(size*26+t*16,t*13,size*13+t*8)
            transform.scale.set(size*(group === wood ? .157 : .34),size,size*.14)
          }
        }
        transform.position.copy(pos)
        transform.updateMatrix()
        mesh.setMatrixAt(n,transform.matrix)
        mesh.setColorAt(n,p.color)
        fade.setX(n++,alpha)
      }
      mesh.count = n
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = fade.needsUpdate = true
    }
  }
  reset()
  function clearDebris() {
    for (const {slots} of pools) for (const p of slots) {
      if (p.age < p.life) p.age = Math.max(p.age,p.life-.85)
    }
  }
  return { reset, burst, update, clearDebris }
}
