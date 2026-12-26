import * as T from 'three'
import { createFlora } from './bank-flora.js'
import { rng, vec, tau, Surface } from './bank-geometry.js'
import { frame } from './course.js'
import { portalHeight, ziqiangTunnel } from './sunset-mountain-tunnel.js'
import { geothermalPark, clearings } from './sunset-mountain-park.js'

const { sin, cos, min, max, abs, floor } = Math
const smooth = T.MathUtils.smoothstep
const blend = T.MathUtils.lerp

// A seamless mineral texture provides relief at grazing angles. Its colour
// comes from the local ecology and the exposed layers of the cut rock.
function volcanicRock() {
  const n = 256, rand = rng(625)
  const pixels = new Uint8ClampedArray(n * n * 4)
  const field = new Float32Array(n * n)
  for (let size = 4; size <= n; size *= 2) {
    const grain = Float32Array.from({ length: size * size }, rand)
    const at = (x, y) => grain[(x % size) + (y % size) * size]
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = i * size / n, y = j * size / n, u = floor(x), v = floor(y)
        const a = blend(at(u, v), at(u + 1, v), x - u)
        const b = blend(at(u, v + 1), at(u + 1, v + 1), x - u)
        field[i + j * n] += abs(blend(a, b, y - v) - .5) / Math.sqrt(size)
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    const value = 98 + 288 * field[i] + 31 * rand()
    pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = value
    pixels[i * 4 + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(pixels.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return new T.MeshStandardMaterial({
    vertexColors: true, map, bumpMap: map, bumpScale: .23, roughness: .94, side: T.DoubleSide
  })
}

// Sample both roads by their own arc length. When the switchbacks approach
// one another the lowest deck always wins, regardless of the chosen fork.
function survey(course) {
  const rows = new Map()
  const pose = frame()
  for (const section of course.sections) {
    if (-section.main.end.z < 8240 || -section.main.end.z > 12200) continue
    for (const road of [section.main, section.alt]) {
      if (!road) continue
      for (let i = 0; i <= road.size; i += 3) {
        const p = road.sample(i, pose).p
        const row = floor(-p.z / 32)
        if (!rows.has(row)) rows.set(row, [])
        rows.get(row).push(p.clone())
      }
    }
  }
  return (x, s) => {
    let range = 64, ceiling = 600, deck = 0
    const row = floor(s / 32)
    if (abs(x) < 215) {
      for (let i = row - 2; i <= row + 2; i++) {
        const path = rows.get(i)
        if (!path) continue
        for (const p of path) {
          const delta = (p.x - x) ** 2 + (p.z + s) ** 2
          if (delta > 4096) continue
          const r = Math.sqrt(delta)
          ceiling = min(ceiling, p.y - 4.8 + .026 * max(0, r - 13) ** 2 + 430 * smooth(r, 43, 64))
          if (r < range) {
            range = r
            deck = p.y
          }
        }
      }
    }
    return { range, ceiling, deck }
  }
}

// Several overlapping shoulders leave a saddle between the two summits
// and a long sightline to the coast from the hairpins on the descent.
function landscape(x, s, road) {
  const crest = .49 * cos(x * .028 - s * .015) + .36 * sin(x * .047 + s * .038) + .15 * cos(x * .074 - s * .09)
  const rocks = 2.1 * sin(.34 * x - .14 * s) + 3.7 * sin(.132 * x - .162 * s)
  if (s < 5400) {
    // At the two ends, match the coping of the portals and flanking cuts.
    // The wooded ridge spans both bores instead of leaving a trench overhead.
    const edge = min(s - 4600, 5320 - s)
    const ridge = 62 + 24 * crest + rocks + 34 * smooth(abs(x), 32, 140)
    const y = blend(portalHeight(x), ridge, smooth(edge, 0, 83))
    return { y, range: 40, woodland: .96, mineral: 0, empty: edge < 9 && abs(x + 9) < 24 }
  }
  const { range, deck, ceiling } = road(x, s)
  const edge = smooth(s, 8320, 8500) * (1 - smooth(s, 11440, 11700))
  const summit = (cx, cs, w, depth, h) => h / (1 + (((x - cx) / w) ** 2 + ((s - cs) / depth) ** 2) ** 2)
  const foothills = 94 * smooth(s, 8300, 9150) + 37 * smooth(s, 9380, 10150) - 112 * smooth(s, 10490, 11350)
  const ridge = summit(-314, 9130, 184, 218, 198) + summit(344, 9520, 208, 318, 176)
    + summit(-276, 9980, 163, 290, 265) + summit(284, 10540, 155, 216, 179)
    + summit(-350, 11142, 170, 252, 142)
  const flank = smooth(abs(x), 146, 550)
  const hill = foothills + ridge + flank * (84 + 45 * sin(.009 * x + .005 * s))
  const folds = sin(.013 * s + .021 * x) * 19 + (28 + 46 * flank) * crest + rocks
  let y = min(ceiling, blend(deck - 4.8, hill + folds, smooth(range, 8, 48)) * edge)
  // The flight guide through the gap has no pavement. Cut across the
  // ridge below it so the upper trail ends at a real rocky ravine.
  const valley = smooth(s, 8822, 8876) * (1 - smooth(s, 8939, 8993))
  y -= 57 * valley * (1 - smooth(abs(x), 48, 208))
  let mineral = 0, empty = false
  for (const site of clearings) {
    const r = Math.hypot(x - site.x, s - site.s)
    if (r > site.radius * 3.7) continue
    const cut = 1 - smooth(r, site.radius, site.radius * 2.35)
    y = blend(y, site.y, cut * smooth(range, 13, 16))
    if (r < site.radius + 5) empty = true
    if (site.vent) mineral = max(mineral, 1 - smooth(r, site.radius, site.radius * 3.7))
  }
  const woodland = smooth(.63 * sin(.03 * x + .017 * s) - .29 * crest + .53, -.14, 1.06)
  return { y: max(0, y), range, mineral, empty, woodland }
}

function plants(clock) {
  const loader = new T.TextureLoader()
  const load = file => {
    const map = loader.load(import.meta.env.BASE_URL + 'bank/' + file)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  // Reuse the park's branch atlas and wind animation. Here the instance
  // transforms are immutable per mountain sector, including the fork.
  const pool = (geometry, material) => ({ geometry, material })
  const flora = createFlora(pool, clock, {
    bark: load('camphor-diff.webp'), leaf: load('leaf.webp'), crown: load('crown.webp')
  })
  return flora
}

function vegetation(flora, course, random) {
  const batches = new Map(), pose = new T.Object3D()
  function place(model, x, y, z, size, stretch, color) {
    pose.position.set(x, y, z)
    pose.rotation.y = tau * random()
    pose.scale.set(size, size * stretch, size)
    pose.updateMatrix()
    for (const part of Array.isArray(model) ? model : [model]) {
      if (!batches.has(part)) batches.set(part, [])
      batches.get(part).push([pose.matrix.clone(), color])
    }
  }
  function scatter(p, site) {
    const { x, y, z } = p
    if (site.empty || abs(x) > 440 || site.range < 8 || y < .13) return
    const woods = site.woodland * (1 - site.mineral)
    const tint = new T.Color(1.03 + random() * .32, .86 + random() * .3, .72 + random() * .28)
    if (site.range > 27) {
      if (random() < woods * (abs(x) > 205 ? .25 : .61)) {
        const scale = .93 + random() * .95
        if (site.range > 37 || course.clearance(x, z, 2 + scale * 8.4, y + scale * 19)) {
          place(flora.forest, x, y, z, scale, .91 + random() * .45, tint)
        }
      }
      return
    }
    if (random() < woods * .068) {
      const scale = .63 + random() * .55
      if (course.clearance(x, z, 2 + scale * 8.7, y + scale * 18)) {
        place(flora.trees[1].distant, x, y - .21, z, scale, 1.04 + random() * .29, tint)
        return
      }
    }
    if (site.mineral > .64 || !course.clearance(x, z, 5.45, y + 6.7)) return
    if (random() < woods * .39) {
      place(flora.scrub, x, y - .29, z, 1.24 + random() * .29, .98, tint)
    } else {
      place(flora.reeds, x, y - .43, z, 1.32 + random() * .83, .86 + random() * .53,
        new T.Color(1.43 + random() * .28, 1.19 + random() * .19, .96))
    }
  }
  function finish(group) {
    const nearby = []
    for (const [part, list] of batches) {
      const mesh = new T.InstancedMesh(part.geometry, part.material, list.length)
      list.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      nearby.push({ mesh, range: part === flora.forest ? 645 : 345 })
      group.add(mesh)
    }
    return nearby
  }
  return { scatter, finish }
}

function ridges(scene, course, stone, flora) {
  const road = survey(course), rand = rng(1038)
  const cols = [0]
  const chunks = []
  for (let i = 1; i <= 64; i++) {
    const x = i * 6 + max(0, i - 34) ** 2 * .91
    cols.unshift(-x)
    cols.push(x)
  }
  const up = vec(0, 1, 0)
  function sector(begin, stop) {
    const group = new T.Group(), ground = new Surface()
    const trees = vegetation(flora, course, rand)
    const rows = Math.ceil((stop - begin) / 5)
    for (let j = 0; j <= rows; j++) {
      const s = blend(begin, stop, j / rows)
      for (let i = 0; i < cols.length; i++) {
        const x = cols[i]
        const site = landscape(x, s, road)
        const { y, mineral, woodland } = site
        const value = .88 + .11 * sin(.128 * x + .39 * s) + .072 * cos(.27 * x - s * .14)
        const turf = new T.Color(0xb0a65d).lerp(new T.Color(0x506339), woodland)
        turf.lerp(new T.Color(0xd6ba8a), mineral).multiplyScalar(value)
        const ix = j * cols.length + i
        const p = vec(x, y, -s)
        ground.vertex(p, up, turf, x / 17, (s + y * .55) / 17)
        if (!i || !j) continue
        const prev = ix - cols.length
        ground.faces.push(prev - 1, prev, ix, prev - 1, ix, ix - 1)
        if (site.empty || site.range < 8 || abs(x) > 440) continue
        // Sample the same triangles that are sent to the GPU. Unrelated
        // height samples would let shrubs float above the steep cut faces.
        const count = site.range < 27 ? 3 : 1
        for (let k = 0; k < count; k++) {
          const a = rand(), b = rand()
          const adjacent = a > b ? prev : ix - 1
          const q = vec().fromArray(ground.positions, (prev - 1) * 3).multiplyScalar(1 - max(a,b))
          q.addScaledVector(p, min(a,b)).addScaledVector(vec().fromArray(ground.positions, adjacent * 3), abs(a - b))
          trees.scatter(q, site)
        }
      }
    }
    const geometry = ground.geometry()
    geometry.computeVertexNormals()
    // Match the tangent plane across independently culled terrain sectors.
    const previous = chunks.at(-1)
    if (previous?.stop === begin) {
      const before = previous.normals, after = geometry.attributes.normal
      for (let i = 0; i < cols.length; i++) {
        const j = before.count - cols.length + i
        const avg = vec().fromBufferAttribute(before, j).add(vec().fromBufferAttribute(after, i)).normalize()
        before.setXYZ(j, avg.x, avg.y, avg.z)
        after.setXYZ(i, avg.x, avg.y, avg.z)
      }
    }
    const mesh = new T.Mesh(geometry, stone)
    mesh.receiveShadow = true
    group.add(mesh)
    const detail = trees.finish(group)
    scene.add(group)
    chunks.push({ begin, stop, group, detail, normals: geometry.attributes.normal })
  }
  for (const [a, b, n] of [[4600, 5320, 3], [8320, 11700, 13]]) {
    for (let i = 0; i < n; i++) sector(blend(a, b, i / n), blend(a, b, (i + 1) / n))
  }
  return d => {
    for (const { begin, stop, group, detail } of chunks) {
      group.visible = d > begin - 1240 && d < stop + 250
      if (group.visible) for (const { mesh, range } of detail) mesh.visible = d > begin - range && d < stop + 105
    }
  }
}

export function createSunsetMountain(scene, course) {
  const rock = volcanicRock(), time = { value: 0 }
  const flora = plants(time)
  const terrain = ridges(scene, course, rock, flora)
  const tunnel = ziqiangTunnel(scene, rock, flora)
  const park = geothermalPark(scene, course, rock, time)
  return (pose, race) => {
    const d = -pose.p.z
    time.value = race.time
    terrain(d)
    tunnel(d)
    park(d)
  }
}
