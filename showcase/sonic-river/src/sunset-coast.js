import * as T from 'three'
import { frame } from './course.js'
import { Surface, vec, paint, rng, tau } from './bank-geometry.js'
import { createSea, tide } from './sunset-coast-sea.js'
import { createCoastalVillages } from './sunset-coast-port.js'

const { sin, cos } = Math
const { smoothstep: ease, lerp } = T.MathUtils
const ridge = (x, c, r) => Math.exp(-(((x - c) / r) ** 2))
const band = (x, a, b, span) => ease(x, a - span, a) * (1 - ease(x, b, b + span))

// Trace the through road for the cliff cuts. The lighthouse helix doubles
// back twice, so a single sample per metre of coastline cannot describe it.
function roadProfile(course) {
  const samples = [], f = frame()
  for (const section of course.sections) {
    const path = section.main
    if (path.end.z > -11690 || path.end.z < -19002 || section.kind === 'spiral') continue
    for (let i = 0; i <= path.size; i++) {
      const p = path.sample(i, f).p
      samples[Math.round(-p.z)] = { x: p.x, y: p.y }
    }
  }
  return s => samples[Math.round(s)] ?? { x: 0, y: 0 }
}

function shoreline(road) {
  return s => {
    const shape = road(s)
    const fringe = 13 + 13 * sin(.031 * s) + 6 * cos(.047 * s) + 2.6 * sin(.163 * s)
    let x = shape.x + fringe + 88 * ridge(s, 11700, 161)
    x += 51 * ridge(s, 12100, 60) + 50 * ridge(s, 13136, 95)
    x -= 191 * ridge(s, 13492, 93)
    x += 74 * ridge(s, 13769, 137) - 58 * ridge(s, 13950, 78)
    x = lerp(x, -46, band(s, 14215, 14536, 82))
    return x - 600 * ease(s, 14624, 14808)
  }
}

function mainland(road, coast, course) {
  const turns = []
  for (const { main, kind } of course.sections) {
    if (kind !== 'spiral' || main.end.z > -11690) continue
    for (let i = 0; i <= main.size; i += 3) turns.push(main.sample(i, frame()).p)
  }
  return (x, s) => {
    const center = road(s), depth = coast(s) - x, inland = center.x - x
    const mountain = 49 + 29 * cos(s * .013 + x * .034) + 16 * sin(s * .028 - x * .047) + 8 * cos(s * .088)
    const strata = 1.25 * sin(x * .57 + .074 * s) + .68 * sin(x * .89 - .91 * s)
    const back = ease(inland, 12, 146) * mountain * .89 + ease(inland, 92, 510) * (124 + .67 * mountain)
    const plateau = 7.5 + 11 * ridge(s, 11850, 158) + 6 * sin(s * .022) + 5.5 * ridge(s, 13754, 142)
    let h = Math.max(1.4, plateau + back + strata)
    h = Math.min(h, center.y - 3.6 + 180 * ease(Math.abs(inland), 15, 127))
    // Cut below the lower edge of the banked deck across the full bend,
    // leaving a margin for the coastline mesh interpolating between rows.
    for (const p of turns) {
      if (p.y >= h + 5 || Math.abs(p.z + s) > 48 || Math.abs(p.x - x) > 48) continue
      h = Math.min(h, p.y - 5 + 100 * ease(Math.hypot(p.x - x, p.z + s), 13, 48))
    }
    const port = band(s, 14215, 14536, 80)
    h = lerp(h, 1.05 + ease(-x, 96, 182) * 21 + ease(-x, 158, 290) * 49, port)
    return lerp(-3.4, h * ease(s, 11700, 11776), ease(depth, -4, 13 + 4 * sin(s * .136)))
  }
}

// The central island has a saddle under the cycle path. Smaller stacks stay
// clear of the bridge approaches and continue offshore below the climb.
function islands(course) {
  const items = [{ x: 0, s: 16560, rx: 141, rz: 580, height: 71, saddle: true }]
  const random = rng(3329)
  for (const [x, s, rx, rz, height] of [
    [186, 12125, 77, 92, 45], [118, 12877, 31, 40, 28], [216, 13382, 113, 102, 67],
    [76, 13551, 36, 48, 22], [370, 13925, 137, 173, 65], [-237, 15098, 111, 94, 92],
    [156, 15195, 104, 129, 50], [-97, 15410, 65, 70, 38], [266, 15755, 112, 164, 74],
    [-212, 15977, 99, 138, 68], [264, 16420, 89, 148, 44], [-279, 17045, 114, 160, 57],
    [128, 17375, 81, 124, 45], [-275, 17512, 93, 149, 87], [305, 17788, 245, 155, 76],
    [-231, 18136, 132, 235, 68], [161, 18494, 152, 140, 94]
  ]) items.push({ x, s, rx, rz, height })
  for (let i = 0; i < 41; i++) {
    const s = 11950 + random() * 5930
    const x = (s > 14800 && random() > .55 ? -1 : 1) * (68 + random() * 350)
    const r = 12 + random() * 26
    if ((s > 14130 && s < 14620 && x < 210) || !course.clearance(x, -s, r + 12, 62)) continue
    items.push({ x, s, rx: r, rz: r * 1.28, height: r * (.34 + random() * .63) })
  }
  return items
}

function islandHeight(island, x, s) {
  const u = (x - island.x) / island.rx, v = (s - island.s) / island.rz
  const radius = Math.hypot(u, v) + .054 * sin(17 * u - 5 * v) + .036 * cos(12 * v + 3 * u)
  const shore = 1 - ease(radius, .8, 1.04)
  const peak = .53 + .21 * sin(u * 4.5 + v * 7) + .14 * sin(9 * u - 6 * v) + .06 * cos(x * .19 - s * .21)
  let height = island.height * peak * (1 - .62 * radius)
  if (island.saddle) {
    height += 24 * ridge(s, 16320, 96) + 12 * ridge(s, 16785, 86)
    height = lerp(3.1 + 1.38 * sin(s * .028), height, ease(Math.abs(x), 10, 61))
    height = lerp(height, -4.3, band(s, 16867, 16958, 36))
  }
  return lerp(-4.3, height, shore)
}

function landMaterial() {
  const random = rng(1634)
  const map = paint(256, 256, g => {
    g.fillStyle = '#e0dcc8'
    g.fillRect(0, 0, 256, 256)
    for (let n = 0; n < 20000; n++) {
      g.fillStyle = random() < .46 ? '#5e5c5150' : '#ffffff82'
      g.fillRect(random() * 256, random() * 256, 1 + random() * 4, random() * 2)
    }
  }, true)
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .24, roughness: .93, vertexColors: true })
}

function grid(parent, material, nx, nz, sample) {
  const surface = new Surface()
  const normal = vec(0, 1, 0), grass = new T.Color(0x778f42)
  const stone = new T.Color(0xa77e59), sand = new T.Color(0xe1bf85), damp = new T.Color(0x594939)
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = (nx + 1) * j + i, p = sample(i / nx, j / nz)
    const patch = .77 + .13 * sin(p.x * .38 + p.z * .23) + .15 * cos(p.x * .06 - p.z * .14)
    const tint = damp.clone().lerp(sand, ease(p.y, tide, 1.2)).lerp(stone, ease(p.y, 1.2, 4.1))
      .lerp(grass, ease(p.y, 3.8, 9.8)).multiplyScalar(patch)
    surface.vertex(p, normal, tint, (p.x + p.y * .54) / 11, (p.z + p.y * .33) / 11)
    if (i && j) surface.faces.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1)
  }
  const geometry = surface.geometry()
  geometry.computeVertexNormals()
  const { color, normal: normals } = geometry.attributes
  for (let i = 0; i < color.count; i++) {
    const steep = 1 - ease(normals.getY(i), .48, .93)
    if (steep <= .01) continue
    const tint = new T.Color().fromBufferAttribute(color, i).lerp(stone, .77 * steep)
    color.setXYZ(i, tint.r, tint.g, tint.b)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  parent.add(mesh)
}

// Wave-cut rock profile, wider above the eroded neck. The same geometry
// works for small shoals and larger volcanic stacks via instance transforms.
function outcrop() {
  const geo = new Surface(), rand = rng(1001)
  const radii = [1, .81, .98, .84, .66, .31, .001]
  const heights = [-.53, .17, .27, .67, .84, .974, 1]
  const columns = 11, normal = vec(0, 1, 0)
  for (let j = 0; j < radii.length; j++) for (let i = 0; i < columns; i++) {
    const a = i * tau / columns
    const radius = radii[j] * (.96 + .14 * sin(3 * a) + rand() * .19)
    const h = heights[j] + (j === 6 ? 0 : rand() * .083)
    const tint = new T.Color([0x574436, 0x6f5848, 0xa3896a, 0x9c8160, 0xaf9265, 0x947754, 0xb59772][j])
    geo.vertex(vec(radius * cos(a) + .21 * h, h, radius * sin(a)), normal, tint, i * .21, h * 2)
    if (j) {
      const k = j * columns + i, n = j * columns + (i + 1) % columns
      geo.faces.push(k - columns, k, n, k - columns, n, n - columns)
    }
  }
  const geometry = geo.geometry()
  geometry.computeVertexNormals()
  return geometry
}

function shoal(parent, rocks, material, sites, random) {
  if (!sites.length) return
  const mesh = new T.InstancedMesh(rocks, material, sites.length)
  const m = new T.Object3D()
  for (let i = 0; i < sites.length; i++) {
    const { x, s, size, y = tide } = sites[i]
    m.position.set(x, y, -s)
    m.scale.set(size, size * (.56 + random() * 1.85), size * (.7 + random()))
    m.rotation.set(.3 * random() - .15, tau * random(), random() * .46 - .23)
    m.updateMatrix()
    mesh.setMatrixAt(i, m.matrix)
    mesh.setColorAt(i, new T.Color([0xa19884, 0xc8b99a, 0x8d8377, 0xe9cbab][i % 4]))
  }
  mesh.receiveShadow = true
  parent.add(mesh)
}

export function createSunsetCoast(scene, course) {
  const road = roadProfile(course), coast = shoreline(road), land = mainland(road, coast, course)
  const offshore = islands(course)
  const groups = []
  const section = (s, half, range = 1250) => {
    const group = new T.Group()
    groups.push({ s, half, range, group })
    scene.add(group)
    return group
  }
  const material = landMaterial(), rocks = outcrop(), rand = rng(6828)
  for (let s = 11700; s < 14820; s += 260) {
    const group = section(s + 130, 130)
    grid(group, material, 47, 65, (u, v) => {
      const d = s + v * 260, x = coast(d) + 5 - 695 * (1 - u) ** 2.23
      return vec(x, land(x, d), -d)
    })
    const sites = []
    for (let i = 0; i < 33; i++) {
      const d = s + rand() * 260, x = coast(d) + rand() * 38 - 9
      const size = 1.15 + rand() ** 2 * 7.4
      if (d > 14150 && d < 14565 || !course.clearance(x, -d, size * 2 + 2, 23)) continue
      sites.push({ x, s: d, size })
    }
    shoal(group, rocks, material, sites, rand)
  }
  const stacks = new Map()
  for (const island of offshore) {
    const { x, s, rx, rz, height } = island
    const id = Math.floor(s / 380)
    if (!stacks.has(id)) stacks.set(id, { group: section(id * 380 + 190, 190), sites: [] })
    const { sites } = stacks.get(id)
    const size = Math.min(rx, rz)
    const group = island.saddle ? section(s, rz) : stacks.get(id).group
    if (size < 43 && !island.saddle) {
      sites.push({ x, s, size: size * .53 })
    } else {
      const nx = island.saddle ? 82 : Math.max(24, Math.ceil(rx / 4))
      const nz = island.saddle ? 316 : Math.max(24, Math.ceil(rz / 4))
      grid(group, material, nx, nz, (u, v) => {
        const a = x + (u - .5) * rx * 2.24, b = s + (v - .5) * rz * 2.24
        return vec(a, islandHeight(island, a, b), -b)
      })
    }
    const count = Math.floor(height / 8) + 4
    for (let i = 0; i < count; i++) {
      const a = tau * rand(), radius = .86 + .34 * rand()
      const X = x + rx * radius * cos(a), d = s + rz * radius * sin(a), r = 1.6 + rand() * 7.5
      if (course.clearance(X, -d, 2 * r + 1, 26)) sites.push({ x: X, s: d, size: r })
    }
  }
  for (const { group, sites } of stacks.values()) shoal(group, rocks, material, sites, rand)
  const sea = createSea(scene, groups)
  const villages = createCoastalVillages(section, course, land, islandHeight.bind(null, offshore[0]))
  return (pose, race) => {
    const s = -pose.p.z
    sea(s, race.time)
    for (const item of groups) item.group.visible = s >= item.s - item.half - item.range && s <= item.s + item.half + 195
    villages(race.time, s)
  }
}
