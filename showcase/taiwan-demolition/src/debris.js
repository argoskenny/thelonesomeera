import { cells, fragmentLimit } from './fracture.js'
import { relief, texture } from './finishes.js'
import * as T from 'three'
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js'

const tint = new T.Color()
const shrink = new T.Vector3()
const one = new T.Vector3(1, 1, 1)
const mat = new T.Matrix4(), offset = new T.Matrix4()
const rand = Math.random
const signed = () => rand() * 2 - 1

// Dither rather than blend: rubble can share a draw call with an intact
// wall, and overlapping fragments must still write depth during the fade.
const fadingMaterials = new WeakSet()
function dissolve(material) {
  if (fadingMaterials.has(material)) return
  fadingMaterials.add(material)
  const compile = material.onBeforeCompile
  const cacheKey = material.customProgramCacheKey()
  material.customProgramCacheKey = () => cacheKey + '-dissolve'
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this,shader,renderer)
    shader.vertexShader = 'attribute float clearing; varying float vClearing;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvClearing = clearing;')
    shader.fragmentShader = 'varying float vClearing;\n' + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        if (vClearing > 0.) {
          float grain = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if (grain < vClearing) discard;
        }`)
  }
}

function batch(scene, geo, material, size, solid = true) {
  if (solid || fadingMaterials.has(material)) {
    dissolve(material)
    geo.setAttribute('clearing',new T.InstancedBufferAttribute(new Float32Array(size),1))
  }
  const mesh = new T.InstancedMesh(geo, material, size)
  mesh.castShadow = solid
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}

// Keep the GPU instance arrays dense. A distant window grille or an intact
// scooter's spare wheels should not cost a complete vertex/shadow pass.
export function buildings(scene, parts, shadowReach) {
  const groups = new Map()
  for (const p of parts) {
    p.graphics = []
    p.detailSize = 0
    p.trim = false
    p.model.updateMatrixWorld()
    p.model.traverse(mesh => {
      if (!mesh.isMesh) return
      const key = mesh.material.id + '/' + mesh.geometry.id
      if (!groups.has(key)) groups.set(key, { geometry:mesh.geometry, material:mesh.material, count:0, slots:[] })
      const group = groups.get(key)
      const extent = Math.max(mesh.scale.x,mesh.scale.y,mesh.scale.z)
      const detail = extent < .4
      // Only thin fittings such as railings and pipes use the extra LOD.
      const { x,y,z } = mesh.scale
      const trim = x+y+z-extent < .21
      if (trim) p.trim = true
      if (detail) p.detailSize = Math.max(p.detailSize,extent)
      const { tint:color, crop } = mesh.userData
      p.graphics.push({ group, slot:-1, phase:group.count++, local:mesh.matrixWorld, detail, trim, color, crop })
    })
  }
  for (const g of groups.values()) {
    // Geometry prototypes may be shared by several independent batches.
    const geometry = new T.BufferGeometry()
    geometry.setIndex(g.geometry.index)
    for (const [name,attr] of Object.entries(g.geometry.attributes)) geometry.setAttribute(name,attr)
    g.geometry = geometry
    if (g.material.userData.erodible) {
      g.wounds = new T.InstancedBufferAttribute(new Float32Array(g.count*4),4)
      g.variant = new T.InstancedBufferAttribute(new Float32Array(g.count),1)
      g.geometry.setAttribute('wound',g.wounds)
      g.geometry.setAttribute('variant',g.variant)
    }
    if (g.material.userData.atlas) {
      g.crop = new T.InstancedBufferAttribute(new Float32Array(g.count*4),4)
      g.geometry.setAttribute('crop',g.crop)
    }
    g.mesh = batch(scene, g.geometry, g.material, g.count)
    g.fade = g.geometry.getAttribute('clearing')
    g.mesh.count = 0
  }
  function insert(item) {
    const g = item.group
    const i = item.slot = g.mesh.count++
    g.slots.push(item)
    if (item.color != null) {
      g.mesh.setColorAt(i,tint.set(item.color))
      g.mesh.instanceColor.needsUpdate = true
    }
    if (g.crop) {
      g.crop.setXYZW(i,...item.crop)
      g.crop.needsUpdate = true
    }
    if (g.variant) {
      g.variant.setX(i,item.phase)
      g.variant.needsUpdate = true
    }
  }
  function hide(item) {
    const g = item.group
    const i = item.slot
    if (i<0) return
    const last = --g.mesh.count
    const moved = g.slots.pop()
    item.slot = -1
    if (i===last) return
    g.slots[i] = moved
    moved.slot = i
    for (const attr of [g.mesh.instanceMatrix,g.mesh.instanceColor,g.crop,g.wounds,g.variant,g.fade]) {
      if (!attr) continue
      attr.copyAt(i,attr,last)
      attr.needsUpdate = true
    }
  }
  const distort = new T.Matrix4().makeShear(.065,.14,-.2,.07,.03,-.09)
  const view = new T.Frustum(), bounds = new T.Sphere()
  return (camera,force=false,height=900,lowQuality=false) => {
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
      camera.coordinateSystem,camera.reversedDepth)
    // Retain offscreen casters along the sun ray, including those beside
    // a distant road or behind the player. Rebuild from the camera each frame.
    if (shadowReach && !lowQuality) for (const plane of view.planes) {
      plane.constant += Math.max(0,-plane.normal.dot(shadowReach))
    }
    // A single distance cutoff made entire balconies lose all their
    // plants at once. Only omit detail when the largest piece is tiny.
    const focal = height*camera.projectionMatrix.elements[5]/(lowQuality ? 4 : 2)
    const viewMatrix = camera.matrixWorldInverse.elements
    for (const p of parts) {
      // Allow for trim overhang, rotating pieces and fixtures such as lamp arms.
      bounds.center.copy(p.pos)
      bounds.radius = p.half.length()+3
      const culled = (p.hidden && !p.fade) || !view.intersectsSphere(bounds)
      // Separate thresholds prevent tiny fittings from switching each time
      // dynamic resolution or a small camera shake crosses the cutoff.
      const depth = -(viewMatrix[2]*p.pos.x+viewMatrix[6]*p.pos.y+viewMatrix[10]*p.pos.z+viewMatrix[14])
      const far = p.detailSize*focal < depth*(p.far ? 1.85 : 1.35)
      const omitTrim = lowQuality && p.trim && depth > (p.omitTrim ? 24 : 30)
      if (!force && p.culled===culled && (culled ||
          (omitTrim===p.omitTrim && far===p.far && p.hp===p.drawnHp && (!p.loose || (!p.fade && p.body.isSleeping()))))) continue
      p.culled = culled
      p.drawnHp = p.hp
      p.far = far
      p.omitTrim = omitTrim
      mat.compose(p.pos,p.quat,one)
      if (p.bent) mat.multiply(distort)
      if (p.fade) mat.scale(shrink.setScalar(1-p.fade**4))
      for (const item of p.graphics) {
        if (culled || (far && item.detail) || (omitTrim && item.trim)) {
          hide(item)
          continue
        }
        if (item.slot<0) insert(item)
        const {group,slot,local} = item
        if (p.fade || group.fade.getX(slot)) {
          group.fade.setX(slot,p.fade || 0)
          group.fade.needsUpdate = true
        }
        if (group.wounds) {
          const q = p.scar
          group.wounds.setXYZW(slot,q?.x || 0,q?.y || 0,q?.z || 0,q ? 1-p.hp/p.max : 0)
          group.wounds.needsUpdate = true
        }
        group.mesh.setMatrixAt(slot,offset.multiplyMatrices(mat,local))
        group.mesh.instanceMatrix.needsUpdate = true
      }
    }
  }
}

function brokenStone() {
  const points = []
  for (let i=0; i<13; i++) {
    const a = 2.39996*i
    const h = 1-(i+.5)*2/13
    const r = Math.sqrt(1-h*h)
    points.push(new T.Vector3(r*Math.cos(a),h,r*Math.sin(a)).multiplyScalar(.6+rand()*.61))
  }
  return new ConvexGeometry(points)
}

export function smudge() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')
  for (let i = 0; i < 90; i++) {
    const a = rand() * Math.PI * 2, r = rand() * 41
    const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r
    const g = c.createRadialGradient(x, y, 0, x, y, 13 + 13 * rand())
    g.addColorStop(0, '#fff7')
    g.addColorStop(1, '#fff0')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }
  return new T.CanvasTexture(canvas)
}

export function debris(scene, lowQuality = false) {
  const concrete = new T.MeshStandardMaterial({
    map: texture('aggregate'), roughness: .96, color: 0xd7ccbb
  })
  concrete.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 sizeM = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 p = position * sizeM;
      vec3 face = abs(normal / sizeM);
      vMapUv = (face.z>max(face.x,face.y)?p.xy:face.y>face.x?p.xz:p.zy)*1.27;
    `)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        float height = .018*diffuseColor.g;
        diffuseColor.rgb *= .86 + .4*texture2D(map,vMapUv*.24).r;
      `)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+relief)
  }
  const glass = new T.MeshStandardMaterial({ color: 0xb8e4ea, roughness: 0.08, metalness: 0.76 })
  const chunks = new Map(cells.map(c => [c, batch(scene,new ConvexGeometry(c.hull),concrete,fragmentLimit)]))
  const shards = batch(scene, new T.TetrahedronGeometry(1), glass, fragmentLimit)
  const path = new T.CatmullRomCurve3([
    new T.Vector3(-.5,-.057,.02),new T.Vector3(-.33,0,0),new T.Vector3(.25,0,0),
    new T.Vector3(.41,.018,0),new T.Vector3(.5,.144,-.067)
  ])
  const bars = batch(scene, new T.TubeGeometry(path, 9, .013, 5),
    new T.MeshStandardMaterial({ color: 0x743f23, metalness: .61, roughness: .56 }), fragmentLimit*2)
  const bar = new T.Matrix4()
  const fractured = [...chunks.values(), shards, bars]
  function place(mesh, transform, p) {
    if (p.fade) transform.scale(shrink.setScalar(1-p.fade**4))
    mesh.geometry.attributes.clearing.setX(mesh.count,p.fade || 0)
    mesh.setMatrixAt(mesh.count++,transform)
  }
  function updateFractures(parts) {
    for (const mesh of fractured) mesh.count = 0
    for (const p of parts) {
      if (p.hidden && !p.fade) continue
      if (p.kind === 'glass') {
        place(shards,mat.compose(p.pos,p.quat,p.half),p)
        continue
      }
      const piece = chunks.get(p.cell)
      place(piece,mat.compose(p.pos,p.quat,p.scale),p)
      if (lowQuality || p.kind === 'wall' || p.mass < 62) continue
      mat.compose(p.pos, p.quat, one)
      for (const side of [-1, 1]) {
        bar.makeRotationX(side * (p.half.y*14+1))
        bar.multiply(offset.makeRotationZ(side*(p.kind === 'slab' ? .18 : .06)))
        bar.scale(one.set(p.half.x*1.86 + .45 + .13*side, 1, 1))
        one.set(1, 1, 1)
        bar.setPosition(side*.07, p.half.y*.35*side, .038*side)
        place(bars,offset.multiplyMatrices(mat,bar),p)
      }
    }
    for (const mesh of fractured) if (mesh.count) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.geometry.attributes.clearing.needsUpdate = true
    }
  }

  const grit = batch(scene, brokenStone(), concrete, 1450, false)
  const sparks = batch(scene, new T.BoxGeometry(), new T.MeshBasicMaterial({
    color: 0xffcd56, toneMapped: false
  }), 230, false)
  const chip = batch(scene, new T.BoxGeometry(), glass, 430, false)
  const dust = batch(scene, new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({
    transparent: true, depthWrite: false, map: smudge(), opacity: .47,
    color: 0xe2cfb3, emissive: 0x847260, side: T.FrontSide
  }), 176, false)
  const fade = new T.InstancedBufferAttribute(new Float32Array(176), 1)
  dust.geometry.setAttribute('fade', fade)
  dust.material.onBeforeCompile = s => {
    s.vertexShader = 'attribute float fade; varying float opacityV;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nopacityV=fade;')
    s.fragmentShader = 'varying float opacityV;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= opacityV;')
  }
  const colors = [0x74665a, 0xbeb6a9, 0xa19a8c, 0xe1d1ba, 0x706860, 0x9b6653].map(c => new T.Color(c))
  const pools = [dust, grit, sparks, chip]
  for (const mesh of pools) {
    mesh.pool = Array.from({ length: mesh.count }, () => ({
      pos: new T.Vector3(), v: new T.Vector3(), life: 0
    }))
    mesh.next = 0
  }
  function emit(mesh, n, point, power) {
    for (let j = 0; j < n; j++) {
      const item = mesh.pool[mesh.next++ % mesh.limit]
      item.pos.copy(point)
      item.v.set(signed(), rand() * 1.28, signed())
      item.angle = rand() * 6
      if (mesh === dust) {
        item.color = colors[Math.floor(rand()*5)]
        item.v.multiplyScalar(0.85 + power * 0.83)
        item.pos.addScaledVector(item.v, 0.16)
        item.v.x += .74
        item.v.y *= .84
        item.size = (1.3 + rand() * 2.3) * power
        item.life = item.lifetime = 2.2 + rand() * 2.1
      } else {
        item.v.multiplyScalar((2.4 + rand() * 4.3) * Math.min(power, 1.5))
        item.size = mesh === sparks ? 0.014 : (0.017 + rand() ** 2 * 0.098) * power
        item.life = item.lifetime = mesh === sparks ? rand() * 0.45 : 1.5 + rand() * 2.8
        item.color = colors[Math.floor(rand() * colors.length)]
      }
    }
  }
  let budget, clouds
  function replenish() {
    budget = lowQuality ? 46 : 130
    clouds = lowQuality ? 3 : 10
  }
  function setQuality(enabled) {
    lowQuality = enabled
    for (const mesh of pools) {
      mesh.limit = enabled ? Math.ceil(mesh.pool.length / 3) : mesh.pool.length
      for (let i = mesh.limit; i < mesh.pool.length; i++) mesh.pool[i].life = 0
    }
    replenish()
  }
  setQuality(lowQuality)
  function burst(kind, p, point, energy) {
    if (budget <= 0) return
    const size = kind === 'hit' ? Math.min(1.8, 0.65 + energy / 260) :
      kind === 'land' ? Math.min(1.9, energy / 4300) : 0.71
    const n = Math.min(budget, Math.round((kind === 'hit' ? 66 : 17) * size))
    budget -= n
    const brittle = p.kind === 'glass'
    emit(brittle ? chip : grit, n, point, size)
    if (!brittle) {
      if (p.kind === 'metal' || kind === 'hit') emit(sparks, 17, point, 1.55)
      if (p.kind === 'column' || p.kind === 'wall') emit(chip, 8, point, 0.75)
      const count = Math.min(clouds, kind === 'hit' ? 7 : 2)
      emit(dust, count, point, size)
      clouds -= count
    }
  }

  const dummy = new T.Object3D()
  function update(dt, camera, parts) {
    updateFractures(parts)
    for (const mesh of pools) {
      let n = 0
      for (let i = 0; i < mesh.limit; i++) {
        const item = mesh.pool[i]
        if (item.life <= 0) continue
        item.life -= dt
        const t = Math.max(0, item.life / item.lifetime)
        const { pos, v, size, angle } = item
        pos.addScaledVector(v, dt)
        if (mesh === dust) {
          v.multiplyScalar(Math.exp(-dt * 0.92))
          const r = size * (0.32 + 2.27 * (1 - t))
          dummy.scale.set(r * 1.32, r, 1)
          dummy.quaternion.copy(camera.quaternion)
          dummy.rotateZ(angle + t * 0.6)
          fade.setX(n, t ** 1.45 * Math.min(1,item.pos.distanceTo(camera.position)/3))
          mesh.setColorAt(n, item.color)
        } else {
          v.y -= dt * 11
          if (pos.y < 0.05) {
            pos.y = 0.05
            v.y *= -0.32
            v.multiplyScalar(0.7)
          }
          const r = size * Math.min(1, t * 4)
          dummy.rotation.set(angle + t * 23, t * 17, angle)
          dummy.scale.set(r, r * 0.64, r * 1.24)
          if (mesh === sparks) {
            dummy.scale.set(r, r, r * 13)
            dummy.quaternion.setFromUnitVectors(zAxis, velocity.copy(v).normalize())
          } else if (mesh === chip) {
            dummy.scale.set(r * 1.8, r * 2, r * 0.18)
          } else mesh.setColorAt(n, item.color)
        }
        dummy.position.copy(pos)
        dummy.updateMatrix()
        mesh.setMatrixAt(n++, dummy.matrix)
      }
      mesh.count = n
      if (n) {
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      }
    }
    fade.needsUpdate = true
    replenish()
  }
  const zAxis = new T.Vector3(0, 0, 1), velocity = new T.Vector3()
  function reset() {
    for (const mesh of pools) for (const item of mesh.pool) item.life = 0
    for (const mesh of [...pools, ...fractured]) mesh.count = 0
  }
  reset()
  function clearDebris() {
    for (const mesh of pools) for (const item of mesh.pool) {
      if (item.life > 0) item.life = Math.min(item.life,.85)
    }
  }
  return { update, reset, burst, setQuality, clearDebris }
}
