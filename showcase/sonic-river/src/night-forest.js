import * as T from 'three'
import { frame } from './course.js'
import { rng, vec, polar, Surface, tau } from './bank-geometry.js'
import { createPassage } from './night-forest-passages.js'

const start = 4350, end = 8300
const { sin, cos, abs, max, min } = Math
const smooth = T.MathUtils.smoothstep

// The approach road can double back on itself. Cut the valley below the
// lowest nearby deck, including the two independent paths through a fork.
function topography(course, tunnels) {
  const samples = new Map()
  const out = frame()
  for (const s of course.sections) {
    for (const route of [s.main, s.alt]) {
      if (!route) continue
      for (let t = 0; t < route.size; t += 4) {
        const { p } = route.sample(t, out)
        if (-p.z < start - 70 || -p.z > end + 70) continue
        const cell = Math.floor(-p.z / 16)
        if (!samples.has(cell)) samples.set(cell, [])
        samples.get(cell).push(p.clone())
      }
    }
  }
  return (x, d) => {
    let limit = 500, nearest = 60
    const row = Math.floor(d / 16)
    for (let i = row - 4; i <= row + 4; i++) {
      const path = samples.get(i)
      if (!path) continue
      for (const p of path) {
        if (abs(x - p.x) > 60) continue
        const r2 = (p.x - x) ** 2 + (p.z + d) ** 2
        if (r2 > 3600) continue
        const r = Math.sqrt(r2)
        nearest = min(r, nearest)
        limit = min(limit, p.y - 5 + max(0, r - 14) ** 2 * .069 + 225 * smooth(r, 44, 60))
      }
    }

    const shoulder = smooth(abs(x), 90, 430)
    const fold = 20 * sin(.023 * x + .015 * d) + 11 * sin(.07 * x - .021 * d)
    const ridge = 1 + .31 * sin(.015 * x + .009 * d) + .23 * cos(.022 * x - .013 * d)
    const strata = 4 * cos(.148 * x - .093 * d) + 1.6 * sin(x * .35 + d * .31)
    const envelope = smooth(d, start, start + 270) * (1 - smooth(d, end - 580, end))
    let hill = envelope * (ridge * (52 + shoulder * 111) + fold + strata)
    for (const tunnel of tunnels) {
      const margin = min(d - tunnel.begin, tunnel.stop - d)
      if (margin < -70) continue
      // The portal includes its own vaulted rock cap. Lower the centre of
      // the terrain beneath its floor and join it to the flanking ridges.
      const reach = abs(x - tunnel.x)
      const into = smooth(margin, -70, 0)
      const bank = tunnel.y - 5 + smooth(reach, 28, 116) * (83 + fold + strata)
      hill = T.MathUtils.lerp(hill, bank, into * (1 - smooth(reach, 100, 162)))
    }
    const y = max(0, min(limit, hill))
    return { y, nearest }
  }
}

// Each frond uses a quadrant of the real branch atlas. Height and light
// taper from the central leader towards a feathery, uneven crown.
function cedar(distant = false) {
  const leaves = new Surface(), trunk = new Surface(), rand = rng(7826)
  if (!distant) {
    trunk.tube([vec(0, -1.4, 0), vec(0, .22, 0), vec(.13, 2, .15), vec(.3, 6, .18), vec(.4, 14, .27)],
      [.63, .48, .28, .19, .05], 0x918d9e, 9)
  }
  const count = distant ? 10 : 28
  for (let i = 0; i < count; i++) {
    const t = i / count, a = i * 2.4 + rand() * .4
    const p = vec(t * .4, distant ? -4 + 7 * t : 3.7 + 10.2 * t, t * .27)
    const len = distant ? 6 - t * 4 : (4.35 - t * 3) * (.75 + .4 * rand())
    const axis = polar(a, len, distant ? 10 + 4 * rand() : 2 * t - 1.3 + rand())
    if (!distant && i < 12) {
      trunk.tube([p, p.clone().addScaledVector(axis, .64)], [.098 - t * .064, .019], 0x768594, 5)
    }
    const size = distant ? 5.1 : len * .53
    const sprays = distant ? 1 : 3
    for (let j = 0; j < sprays; j++) {
      const tile = Math.floor(rand() * 4)
      const radial = axis.clone().applyAxisAngle(vec(0, 1, 0), (j - (sprays - 1) * .5) * .6)
      const cross = polar(a + Math.PI / 2, size, 0).applyAxisAngle(radial.clone().normalize(), (rand() - .5) * 1.8)
      const index = leaves.positions.length / 3
      for (const v of [0, 1]) {
        for (const u of [-1, 1]) {
          const pt = p.clone().addScaledVector(radial, v).addScaledVector(cross, u)
          if (!distant) pt.y += v * (rand() * 1.65 - .38)
          const tint = new T.Color(.2, .44, 1.11).multiplyScalar((.5 + t) * (v ? 1.34 : .4))
          leaves.vertex(pt, vec(0, 1, 0), tint, (tile % 2 + (1 + u) * .5) / 2, ((tile >> 1) + v) / 2)
        }
      }
      leaves.faces.push(index, index + 1, index + 2, index + 2, index + 1, index + 3)
    }
  }
  return { trunk: trunk.geometry(), crown: leaves.geometry() }
}

function trees(group, positions, geometry, material) {
  if (!positions.length) return
  const batch = new T.InstancedMesh(geometry, material, positions.length)
  positions.forEach(({ matrix, tint }, i) => {
    batch.setMatrixAt(i, matrix)
    batch.setColorAt(i, tint)
  })
  group.add(batch)
  return batch
}

function mountain(scene, course, tunnels) {
  const loader = new T.TextureLoader()
  function load(file) {
    const map = loader.load(import.meta.env.BASE_URL + 'bank/' + file)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  const forest = new T.MeshBasicMaterial({ map: load('skyline-canopy.jpg'), vertexColors: true })
  const bark = new T.MeshLambertMaterial({ map: load('camphor-diff.webp'), vertexColors: true })
  const foliage = new T.MeshBasicMaterial({
    map: load('crown.webp'), vertexColors: true, alphaTest: .31, side: T.DoubleSide
  })
  const tall = cedar(), thicket = cedar(true)
  const height = topography(course, tunnels)
  const rand = rng(7328203)
  const chunks = []
  const transform = new T.Object3D()
  const cols = [0]
  for (let i = 1; i < 63; i++) {
    const x = i < 34 ? i * 6 : 204 + (i - 34) * (7 + (i - 34) * .78)
    cols.unshift(-x)
    cols.push(x)
  }
  const n = Math.ceil((end - start) / 280)
  for (let k = 0; k < n; k++) {
    const ground = new Surface(), group = new T.Group()
    const nearby = [], distant = []
    const begin = start + (end - start) * k / n
    const stop = start + (end - start) * (k + 1) / n
    const rows = Math.ceil((stop - begin) / 5)
    for (let j = 0; j <= rows; j++) {
      const d = T.MathUtils.lerp(begin, stop, j / rows)
      for (let i = 0; i < cols.length; i++) {
        const x = cols[i]
        const { y, nearest } = height(x, d)
        const shadow = .4 + smooth(nearest, 5, 32) * .6
        const tint = new T.Color(.11, .44, 1.36).multiplyScalar(shadow * (.82 + .24 * sin(x * .14 + d * .23)))
        const ix = j * cols.length + i
        ground.vertex(vec(x, y, -d), vec(0, 1, 0), tint, x / 67, (d + .3 * y) / 67)
        if (i && j) {
          const prev = ix - cols.length
          ground.faces.push(prev - 1, prev, ix, prev - 1, ix, ix - 1)
        }

        if (!j || !y || abs(x) > 430 || nearest < 10) continue
        if (tunnels.some(t => abs(x - t.x) < 32 && d > t.begin - 10 && d < t.stop + 10)) continue
        const close = nearest < 26
        if (rand() > (close ? .37 : abs(x) < 164 ? .23 : .091)) continue
        const scale = (close ? .89 : 1.28) * (.78 + rand() * .85)
        // Jitter on the actual terrain triangle. Re-evaluating the noise at
        // a displaced point can leave the trunk floating on steep slopes.
        const a = rand() * .44, b = rand() * .44
        const px = x + (cols[i - 1] - x) * (a + b)
        const pz = -d + b * (stop - begin) / rows
        const base = y + a * (ground.positions[3 * (ix - 1) + 1] - y)
          + b * (ground.positions[3 * (ix - cols.length - 1) + 1] - y)
        if (close && !course.clearance(px, pz, scale * 7.4 + 1.8, base + 24 * scale)) continue
        transform.position.set(px, base - .55, pz)
        transform.rotation.y = rand() * tau
        transform.scale.set(scale, scale * (.81 + rand() * .62), scale)
        transform.updateMatrix()
        const batch = close ? nearby : distant
        batch.push({
          matrix: transform.matrix.clone(),
          tint: new T.Color(.77 + rand() * .41, .73 + rand() * .54, .68 + rand() * .55)
        })
      }
    }
    group.add(new T.Mesh(ground.geometry(), forest))
    const trunks = trees(group, nearby, tall.trunk, bark)
    const crowns = trees(group, nearby, tall.crown, foliage)
    trees(group, distant, thicket.crown, foliage)
    scene.add(group)
    chunks.push({ begin, stop, group, trunks, crowns })
  }
  return d => {
    for (const chunk of chunks) {
      chunk.group.visible = d > chunk.begin - 925 && d < chunk.stop + 135
      if (!chunk.group.visible || !chunk.trunks) continue
      chunk.trunks.visible = d > chunk.begin - 645
      chunk.crowns.visible = d > chunk.begin - 645
    }
  }
}

export function createNightForest(scene, course) {
  const tunnels = []
  for (const s of course.sections) {
    if (s.structure !== 'cave' && s.structure !== 'lanterns') continue
    const { x, y, z } = s.main.end
    tunnels.push({ x, y, begin: -z - s.main.size, stop: -z, warm: s.structure === 'lanterns' })
  }
  const update = mountain(scene, course, tunnels)
  const passages = tunnels.map(t => createPassage(scene, t))
  return (pose, r) => {
    const d = -pose.p.z
    update(d)
    for (const passage of passages) passage(d, r.time)
  }
}
