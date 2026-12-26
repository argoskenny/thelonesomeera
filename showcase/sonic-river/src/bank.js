import * as T from 'three'
import { createFlora } from './bank-flora.js'
import { PI, tau, rng, paint } from './bank-geometry.js'
import { createPark } from './bank-park.js'
import { landscape } from './bank-terrain.js'

// Pool writes are linear. A new batch is uploaded once per sector change,
// rather than updating or deleting the meshes for every tree at 60 Hz.
function batches(scene) {
  const meshes = []
  const transform = new T.Object3D()
  function pool(geo, mat, size, casts = false) {
    const mesh = new T.InstancedMesh(geo, mat, size)
    mesh.count = 0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.castShadow = casts
    mesh.receiveShadow = !mat.isMeshBasicMaterial
    scene.add(mesh)
    meshes.push(mesh)
    return (x, y, z, angle = 0, sx = 1, sy = sx, sz = sx) => {
      if (mesh.count === size) return
      transform.position.set(x, y, z)
      transform.rotation.y = angle
      transform.scale.set(sx, sy, sz)
      transform.updateMatrix()
      mesh.setMatrixAt(mesh.count++, transform.matrix)
    }
  }
  return {
    pool,
    begin() { for (const m of meshes) m.count = 0 },
    finish() {
      for (const m of meshes) {
        m.visible = m.count > 0
        if (!m.visible) continue
        m.instanceMatrix.clearUpdateRanges()
        m.instanceMatrix.addUpdateRange(0, m.count * 16)
        m.instanceMatrix.needsUpdate = true
        m.computeBoundingSphere()
      }
    }
  }
}

function shadowSpots(pool) {
  const map = paint(128, 128, g => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, '#101d18ca')
    grad.addColorStop(.28, '#0c191287')
    grad.addColorStop(.71, '#06170b34')
    grad.addColorStop(1, '#07201400')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })
  return pool(new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 620)
}

function textures() {
  const pending = []
  const loader = new T.TextureLoader()
  function load(file, tiled = false) {
    let map
    pending.push(new Promise((resolve, reject) => {
      map = loader.load(import.meta.env.BASE_URL + 'bank/' + file, resolve, undefined, reject)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      if (tiled) map.wrapS = map.wrapT = T.RepeatWrapping
    }))
    return map
  }
  const grass = load('grass.webp', true), litter = load('litter.jpg', true)
  const bark = load('camphor-diff.webp', true), crown = load('crown.webp')
  const leaf = load('leaf.webp')
  return { grass, litter, bark, crown, leaf, ready: Promise.all(pending) }
}

export function createBank(scene, clearance, crossings = [], lite = false) {
  const time = { value: 0 }
  const maps = textures()
  const { cull, elevation } = landscape(scene, maps, crossings)
  const { begin, finish, pool } = batches(scene)
  const { trees, grass, reeds, palm, scrub, forest } = createFlora(pool, time, maps)
  const spot = shadowSpots(pool)
  const park = createPark(pool, spot)
  const tiles = new Map()
  const span = 64

  function open(x, z, radius, height) {
    if (height > 3 && crossings.some(c => Math.abs(c.z - z) < 9 + radius)) return false
    if (Math.abs(x) < 7.48 + radius && ((z < -3985 && z > -4235) || (z < -8550 && z > -8840))) return false
    return clearance(x, z, radius, height)
  }

  // Immutable placement recipes make restarts and both directions through
  // the helix deterministic. Discard all but the nearby recipes on travel.
  function tile(index) {
    const data = []
    const r = rng(78325 + index * 27991)
    const start = index * span
    const city = start < 2300
    const parkland = !city && start < 4800
    const wet = start >= 4800 && start < 7800
    const woods = start >= 7800 && start < 10000
    const town = start >= 10000
    const stamp = (visible, draw, ...args) => data.push({ visible, draw, args })
    const reserve = park.place(index, span, r, open, stamp)
    const clear = (x, z, radius, h) => !reserve(x, z, radius) && open(x, z, radius, h)
    const shadow = (x, z, w, d = w) => {
      if (elevation(x, z) < .05) stamp(280, spot, x, .033, z, .63, w, 1, d)
    }

    function tree(x, z, size, kind) {
      const sy = size * (.89 + r() * .31)
      const h = sy * (kind === 1 ? 15 : 12)
      const y = elevation(x, z)
      const canopy = size * (kind === 2 ? 4.1 : 8.6)
      const edge = size >= .85 ? Math.max(2.96, 2.65 * size) : canopy
      if (!clear(x, z, edge, h + y) || !clearance(x, z, canopy, h + y, .11)) return
      if (Math.abs(x) < 7 + canopy && ((z < -3975 && z > -4245) || (z < -8540 && z > -8850))) return
      const angle = r() * tau
      if (kind === 2) {
        for (const part of palm) stamp(348, part, x, y, z, angle, size, sy, size)
      } else stamp(555, kind, x, y - .066, z, angle, size, sy, size)
      shadow(x, z, 5.4 * size, 4.6 * size)
      shadow(x - 3 * sy, z + 2.1 * sy, canopy * 1.86, canopy * 1.36)
    }

    const density = woods ? 14 : wet ? 4 : city ? 10 : town ? 6 : 7
    for (let i = 0; i < density; i++) {
      const z = -(start + (i + .16 + .69 * r()) * span / density)
      const left = i % 3 === 1 && index !== 0
      const close = i % 2 === 0
      const kind = town && r() > .29 || city && index > 5 && r() < .18 ? 2 : r() < (woods ? .73 : .38) ? 1 : 0
      let x = close ? 8.61 + 3.15 * r() : 15.3 + 15 * r()
      if (index === 0 && i < 3) x += 5
      if (left) x = -(9.44 + r() * 17)
      if (wet) x = 12 + r() * 20
      tree(x, z, (wet ? .52 : .93) + .47 * r(), kind)
    }

    // Soft belts of scrub replace the straight avenue as the river opens up.
    for (let j = 0; j < (wet || woods ? 22 : 7); j++) {
      const z = -(start + r() * span)
      const x = (r() < .38 ? -1 : 1) * (7.28 + 18 * r())
      const size = (.44 + .82 * r()) * (wet || woods ? 1.54 : .83)
      const count = 1 + Math.floor(r() * 5)
      for (let k = 0; k < count; k++) {
        const px = x + (r() - .5) * 2.8
        const pz = z + (r() - .5) * 4.9
        const s = size * (.43 + .71 * r())
        if (!clear(px, pz, 1.96 * s, s * 2.25)) continue
        stamp(104, scrub, px, elevation(px, pz) - .09, pz, r() * tau, s, s * (.54 + r() * .79), s)
        shadow(px - .28 * s, pz + .19 * s, 4.8 * s, 3.4 * s)
      }
    }

    if (!city) {
      const count = woods ? 44 : wet ? 29 : town ? 27 : 19
      for (let j = 0; j < count; j++) {
        const x = woods ? 23 + r() ** 1.9 * 144 : wet ? 36 + 139 * r() : town ? 73 + 121 * r() : 73 + 78 * r()
        const z = -(start + r() * span)
        const size = (x > 70 ? 1.68 : .87) * (.76 + r() * 1.37)
        if (!open(x, z, size * 7.8, 21 * size)) continue
        stamp(615, forest, x, elevation(x, z) - .6, z, r() * tau, size, size * (.7 + .54 * r()), size)
      }
    }

    if (city || town || index === 44 || index === 47) {
      for (let j = 0; j < 2; j++) {
        const x = j ? -6.5 : 6.5, z = -(start + 24 + j * 26)
        if (!clear(x, z, 1.13, 7.8) || clearance(x, z, 2.6, 1.1)) continue
        stamp(280, park.lamp, x, 0, z, x < 0 ? PI : 0)
        shadow(x, z, 1.52, 1.41)
        stamp(158, spot, x - 2.61, .026, z + 1.8, .605, 8.78, 1, .47)
      }
    }

    // Reeds follow the wet bank, growing in tall uneven swales around the
    // marsh. The open lawns and brick waterfront stay relatively low.
    const clusters = wet ? 18 : parkland ? 10 : 5
    const bank = wet ? 8 : 4
    for (let i = 0; i < clusters; i++) {
      const center = -(start + (i < bank ? (i + .5) * span / bank : 8 + r() * 48))
      const edge = i < bank ? -31 + r() * 2 : (r() < .55 ? -1 : 1) * (9.5 + 14 * r())
      const height = (wet ? 1.03 : .49) + .52 * r()
      const reach = 4 + r() * 4
      for (let j = 0; j < 14; j++) {
        const offset = 2 * r() - 1
        const x = edge + Math.sin(offset * 2) * .8 + (r() - .5) * 3
        const z = center + offset * reach
        if (!clear(x, z, 1.65, 3.68)) continue
        const h = height * (1 - .46 * offset ** 2) * (.74 + .48 * r())
        stamp(161, reeds, x, elevation(x, z), z, r() * tau, .91 + r() * .34, h, .93)
      }
    }
    for (let i = 0; i < 325; i++) {
      const z = -(start + r() * span)
      const x = (i % 2 ? 1 : -1) * (5.76 + r() ** 2 * 12)
      if (!clear(x, z, .91, .73)) continue
      const height = .44 + .2 * Math.sin(z * .35 + x) + .14 * Math.cos(x * 1.3 - z * .76)
      stamp(80, grass, x, elevation(x, z), z, r() * tau, .81 + .28 * r(), height + .3 * r(), .92)
    }
    return data
  }

  let previous = Infinity, previousFacing = 0
  function updateBank(z, seconds, dirZ = -1) {
    time.value = seconds
    const sector = Math.floor(-z / 18)
    const facing = Math.round(dirZ * 4)
    if (sector === previous && facing === previousFacing) return
    previous = sector
    previousFacing = facing
    const center = (sector + .5) * 18
    const first = Math.floor((center - 476 - 71 * facing) / span)
    const last = Math.floor((center + 476 - 71 * facing) / span)
    cull(center)
    begin()
    for (const i of tiles.keys()) if (i < first || i > last) tiles.delete(i)
    for (let i = first; i <= last; i++) {
      if (!tiles.has(i)) tiles.set(i, tile(i))
      for (const { visible, draw, args } of tiles.get(i)) {
        const d = Math.abs(center + args[2])
        if (d >= visible) continue
        if (lite) {
          // Cull whole instances. Never swap a tree's mesh as the rider approaches.
          if (d > 360 || (d > 105 && (center + args[2]) * facing < -d * 2)) continue
          if ((draw === grass || draw === reeds) && d > 52) continue
        }
        if (typeof draw === 'number') {
          const tree = trees[draw]
          for (const part of d < 80 ? tree.local : tree.distant) part(...args)
        } else draw(...args)
      }
    }
    finish()
  }
  updateBank.ready = maps.ready
  return updateBank
}
