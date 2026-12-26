import * as T from 'three'
import { frame } from './course.js'
import { Surface, vec, rng, tau } from './bank-geometry.js'
import { landscapeBatch } from './sunset-geology.js'
import { createSea, tide } from './sunset-coast-sea.js'
import { createCoastalVillages } from './sunset-coast-port.js'

const { sin, cos } = Math
const islandBeacons = [{ x: 43, s: 14292, y: 23 }, { x: -46, s: 14623, y: 32 }]
const { smoothstep: ease, lerp } = T.MathUtils
const ridge = (x, c, r) => Math.exp(-(((x - c) / r) ** 2))
const band = (x, a, b, span) => ease(x, a - span, a) * (1 - ease(x, b, b + span))

// Trace the through road for the cliff cuts. The lighthouse helix doubles
// back twice, so a single sample per metre of coastline cannot describe it.
function roadProfile(course) {
  const samples = [], f = frame()
  for (const section of course.sections) {
    const path = section.main
    if (path.end.z > -10910 || path.end.z < -15100 || section.kind === 'spiral') continue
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
    let x = shape.x + fringe + 88 * ridge(s, 10920, 161)
    x += 51 * ridge(s, 11252, 60) + 50 * ridge(s, 11960, 95)
    x -= 191 * ridge(s, 12202, 93)
    x += 74 * ridge(s, 12398, 137) - 58 * ridge(s, 12551, 78)
    x = lerp(x, -46, band(s, 12694, 13015, 82))
    return x - 600 * ease(s, 13036, 13194)
  }
}

function mainland(road, coast, course) {
  const turns = []
  for (const { main, kind } of course.sections) {
    if (kind !== 'spiral' || main.end.z > -10910 || main.end.z < -12000) continue
    for (let i = 0; i <= main.size; i += 3) turns.push(main.sample(i, frame()).p)
  }
  return (x, s) => {
    const center = road(s), depth = coast(s) - x, inland = center.x - x
    const mountain = 49 + 29 * cos(s * .013 + x * .034) + 16 * sin(s * .028 - x * .047) + 8 * cos(s * .088)
    const strata = 1.25 * sin(x * .57 + .074 * s) + .68 * sin(x * .89 - .91 * s)
    const back = ease(inland, 12, 146) * mountain * .87 + ease(inland, 92, 510) * (124 + .67 * mountain)
    const plateau = 7.5 + 11 * ridge(s, 11054, 158) + 6 * sin(s * .022) + 5.5 * ridge(s, 12365, 142)
    // Terraces of harder sandstone rise above the wave-cut inlet.
    const scarp = ease(inland,15,41)*(1-ease(inland,77,142))
    const ledge = (16 + 14*sin(.025*s) + 24*ridge(s,11624,177)) * scarp
    const relief = 2.4*sin(x*.2+s*.06) + 1.3*sin(x*.48-s*.17) + .82*cos(s*.58)
    let h = Math.max(1.4, plateau + back + strata + ledge + relief)
    // Lower the headlands on both sides of the ravine towards the surf.
    h *= 1 - .73 * ridge(s, 12202, 104)
    h += (Math.round(h/6)*6 - h)*.45*ease(h,8,32)
    h = Math.min(h, center.y - 3.6 + 180 * ease(Math.abs(inland), 15, 127))
    // Cut below the lower edge of the banked deck across the full bend,
    // leaving a margin for the coastline mesh interpolating between rows.
    for (const p of turns) {
      if (p.y >= h + 5 || Math.abs(p.z + s) > 48 || Math.abs(p.x - x) > 48) continue
      h = Math.min(h, p.y - 5 + 100 * ease(Math.hypot(p.x - x, p.z + s), 13, 48))
    }
    const port = band(s, 12694, 13015, 80)
    h = lerp(h, 1.05 + ease(-x, 96, 182) * 21 + ease(-x, 158, 290) * 49, port)
    const terrace = Math.min(h, 2.7 + strata + .82*sin(.42*s))
    const lip = lerp(terrace, h, ease(depth, 6, 20 + 3*sin(.136*s) + 47*ridge(s,12202,149)))
    return lerp(-3.4, lip * ease(s, 10920, 10985), ease(depth, -4, 6))
  }
}

// The central island has a saddle under the cycle path. Smaller stacks stay
// clear of the bridge approaches and continue offshore below the climb.
function islands(course) {
  const items = [{ x: 0, s: 14554, rx: 141, rz: 415, height: 71, saddle: true }]
  const random = rng(3329)
  for (const [x, s, rx, rz, height] of [
    [186, 11288, 77, 92, 45], [118, 11854, 31, 40, 28], [216, 12102, 113, 102, 67],
    [370, 12543, 137, 173, 65], [-237, 13374, 111, 94, 92],
    [156, 13530, 104, 129, 50], [-97, 13668, 65, 70, 38], [266, 13981, 112, 164, 74],
    [-212, 14129, 99, 138, 68], [264, 14415, 89, 148, 44], [-279, 14905, 114, 160, 57],
    [128, 15132, 81, 124, 45], [-275, 15279, 93, 149, 87], [305, 15481, 245, 155, 76],
    [-231, 15627, 132, 235, 68], [161, 15846, 152, 140, 94]
  ]) items.push({ x, s, rx, rz, height })
  for (let i = 0; i < 41; i++) {
    const s = 11137 + random() * 4620
    const x = (s > 13190 && random() > .55 ? -1 : 1) * (68 + random() * 350)
    const r = 12 + random() * 26
    if ((s > 12124 && s < 12415 && x < 149) || (s > 12609 && s < 13099 && x < 210) || !course.clearance(x, -s, r + 12, 62)) continue
    items.push({ x, s, rx: r, rz: r * 1.28, height: r * (.34 + random() * .63) })
  }
  return items
}

function islandHeight(island, x, s) {
  const u = (x - island.x) / island.rx, v = (s - island.s) / island.rz
  const radius = Math.hypot(u,v) + .064*sin(17*u-5*v) + .042*cos(12*v+3*u) + .024*sin(37*u+11*v)
  const shore = 1 - ease(radius, .8, 1.04)
  const peak = .64 + .18*sin(u*4.5+v*7+island.x) + .17*sin(9*u-6*v) + .065*cos(x*.19-s*.21)
  let height = island.height * peak * (1 - .45*radius) + .9*sin(.8*x)
  height += (Math.round(height/4)*4-height)*.65
  if (island.saddle) {
    height += 24 * ridge(s, 14300, 96) + 12 * ridge(s, 14700, 86)
    height = lerp(3.1 + 1.38 * sin(s * .028), height, ease(Math.abs(x), 10, 61))
    height = lerp(height, -4.3, band(s, 14770, 14875, 36))
    for (const { x: cx, s: cs, y } of islandBeacons) {
      const dist = Math.hypot((x - cx)*.93, s - cs)
      height = lerp(y, height, ease(dist, 14, 32))
    }
    // A terrace for the fishermen's houses on the leeward side.
    height = lerp(height, 5.7, band(s, 14402, 14596, 34)*band(x, -33, -16, 12))
  }
  return lerp(-4.3, height, shore)
}

// Each grid line has a fixed easting. The inlet behind the ramp recedes
// almost 200 metres; following it with the grid would stretch whole faces.
function grid(parent, material, nx, nz, sample) {
  const surface = new Surface()
  const normal = vec(0, 1, 0), grass = new T.Color(0x768f42)
  const stone = new T.Color(0xb99775), sand = new T.Color(0xe1bf85), damp = new T.Color(0x594939)
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = (nx + 1) * j + i, p = sample(i / nx, j / nz)
    const patch = .85 + .21*sin(p.x*.38 + p.z*.23) + .19*cos(p.x*.06 - p.z*.14)
    const tint = damp.clone().lerp(sand, ease(p.y, tide, 1.2)).lerp(stone, ease(p.y, 1.2, 4.1))
      .lerp(grass, ease(p.y, 3.8, 9.8)).multiplyScalar(patch)
    surface.vertex(p, normal, tint, 1 - ease(p.y, 3.5, 10), 0)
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
  // Match planting heights to the rendered diagonals, including on mobile.
  const positions = geometry.attributes.position
  const columns = Array.from({ length: nx + 1 }, (_, i) => positions.getX(i))
  const z = positions.getZ(0), dz = (z - positions.getZ(positions.count - 1)) / nz
  return (x, s) => {
    let low = 0, high = nx
    while (high - low > 1) {
      const mid = (low + high) >> 1
      if (columns[mid] <= x) low = mid
      else high = mid
    }
    const row = Math.min(nz - 1, Math.max(0, Math.floor((s + z)/dz)))
    const i = row*(nx + 1) + low
    const u = (x - columns[low])/(columns[high] - columns[low]), v = (s + z)/dz - row
    return positions.getY(i)*(1 - Math.max(u,v)) + positions.getY(i + nx + 2)*Math.min(u,v)
      + positions.getY(i + (u > v ? 1 : nx + 1))*Math.abs(u - v)
  }
}

// At sea level group the rubble into dipping ledges rather than separate
// upright boulders. Dry caps have a second, smaller shoulder at the base.
function shoal(parent, geology, sites, random) {
  const plates = []
  for (const { x, s, size, y = tide } of sites) {
    const height = size * (.4 + random()**2*1.07)
    const tint = new T.Color([0xb89d87,0xd7c5ad,0x8e9091,0xf5dbc0][Math.floor(random()*4)])
    const yaw = .27+random()*.77, roll = -.33 - random()*.24
    plates.push({ x, s, y, size, height, depth: size*(.74 + .51*random()), yaw, roll, tint })
    if (size < 4 || geology.lite) continue
    plates.push({ x: x + .58*size, s: s + .33*size, y, size: size*.78, height: height*.47,
      depth: size*.91, yaw, roll: roll + .14, tint })
  }
  landscapeBatch(parent, geology.ledge, plates)
}

function slopes(group, geology, road, land, coast, start, random, course) {
  const crowns = [], ledges = []
  const { lite } = geology
  for (let i = 0; i < (lite ? 218 : 430); i++) {
    const s = start + 227*random()
    const center = road(s)
    const gap = (s > 12625 && s < 13067 ? 84 : 14) + random()**1.64*248
    const x = center.x - gap
    const y = land(x, s)
    if (y < 3 || coast(s) - x < 7) continue
    const cliff = land(x - 4, s) - land(x + 4, s) > 5
    const size = (lite ? 1.3 : 1)*(.52 + random()*.75)
    if (cliff && gap < 106 && i%8===0) {
      const w = Math.min(gap*.44, 4+random()*12)
      const h = w*(.6+random()*.88)
      if (!course.clearance(x, -s, w*1.6, y + h*1.2)) continue
      ledges.push({ x, s, y: y - h*.42, size: w, height: h, depth: w*1.48,
        yaw: random()*1.3, roll: -.36, tint: new T.Color(0xe5d7b8) })
    } else if ((!cliff || i%3!==0) && course.clearance(x,-s,9*size,y+size*12)) {
      const tint = new T.Color(.85+random()*.37,.94+random()*.42,.73+random()*.33)
      crowns.push({ x, s, y: y - 1.04, size, height: size*(.64 + random()*.49), depth: size, yaw: random()*tau, tint })
    }
  }
  landscapeBatch(group, geology.ledge, ledges)
  return () => landscapeBatch(group, geology.forest, crowns)
}

// Four tapered arms interlock along the outside of the harbour wall.
function breakwater(group, lite) {
  const mould = new Surface()
  const random = rng(736), points = [], n = lite ? 5 : 8
  const directions = [vec(0,1,0)]
  for (let i = 0; i < 3; i++) {
    const a = tau*i/3
    directions.push(vec(.943*cos(a), -1/3, .943*sin(a)))
  }
  for (const d of directions) {
    const tip = d.clone().multiplyScalar(2.44)
    mould.tube([vec(), tip, tip.clone().multiplyScalar(1.02)], [1.04, .57, .001], 0x998f7e, n)
  }
  for (const mouth of [-1,1]) {
    for (let j = 0; j < 45; j++) {
      const size = .79 + random()*.45
      points.push({ x: -41 + 2.63*j, y: tide + random()*.76, s: 12858.5 + mouth*(161 + random()*3.7),
        size, height: size, depth: size, yaw: random()*tau, roll: random()*2.1,
        tint: new T.Color(0xf4eee5).multiplyScalar(.53 + random()*.65) })
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  landscapeBatch(group, { geometry: mould.geometry(), material }, points)
}

// A continuous, wave-undercut sandstone arch. Sweep a fractured elliptical
// section around the opening so the camera sees through it from either side.
function seaArch(group, geology, random) {
  const surface = new Surface(), up = vec(0, 1, 0)
  const n = geology.lite ? 14 : 29, rings = geology.lite ? 29 : 55
  const rock = new T.Color(0xd4b793)
  const spine = new T.CatmullRomCurve3([
    vec(-25,-11,4), vec(-23,8,4), vec(-20,18,0), vec(-11,26,-3),
    vec(-1,27,-2), vec(12,25,-1), vec(21,18,2), vec(25,6,3), vec(31,-12,0)
  ])
  const project = (u, y, v) => vec(64 + .84*u - .54*v, y, -12261 + .54*u + .84*v)
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, p = spine.getPointAt(t), tangent = spine.getTangentAt(t)
    const w = 6.4 + 10*(1 - ease(p.y, 1, 26)) - 2*ridge(p.y,5,2.8) + 2.7*ridge(p.x,8,7)
    for (let j = 0; j < n; j++) {
      const a = tau*j/n
      const r = w*(.88 + .09*cos(j*4.5) + .075*sin(i*.71 + j*.4) + .14*random())
      const u = p.x - tangent.y*r*cos(a), v = p.z + 1.34*r*sin(a)
      const y = p.y + tangent.x*r*cos(a) + .53*sin(u*.65 - v*.11)
      const tint = rock.clone().multiplyScalar(.83 + .22*random() + .15*cos(a))
      surface.vertex(project(u, y, v), up, tint, 1, 0)
      if (i === 0) continue
      const k = i*n + j, next = i*n + (j+1)%n
      surface.faces.push(k-n, next-n, k, k, next-n, next)
    }
  }
  const geometry = surface.geometry()
  geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry, geology.terrain))
  const scrub = []
  for (let i = 0; i < 49; i++) {
    const p = spine.getPointAt(.38 + random()*.26), w = .35 + random()*.37
    const at = project(p.x, p.y + 5.2 + 2.4*ridge(p.x,8,7), p.z + (random() - .5)*7)
    scrub.push({ x: at.x, s: -at.z, y: at.y, size: w, height: w*.49, depth: w, yaw: i,
      tint: new T.Color(0xe0e897) })
  }
  return () => landscapeBatch(group, geology.forest, scrub)
}

export function createSunsetCoast(scene, course, geology) {
  const road = roadProfile(course), coast = shoreline(road), land = mainland(road, coast, course)
  const offshore = islands(course)
  const groups = []
  const section = (s, half, range = 1250) => {
    const group = new T.Group()
    groups.push({ s, half, range, group })
    scene.add(group)
    return group
  }
  const { terrain: material, lite } = geology
  const rand = rng(6828), decor = rng(5227), planting = []
  for (let s = 10920; s < 13190; s += 227) {
    const group = section(s + 113.5, 113.5)
    const surface = grid(group, material, lite ? 54 : 86, lite ? 45 : 77, (u, v) => {
      const d = s + v * 227, x = 120 - 298*(1 - u) - 515*Math.max(0, 1 - u/.26)**2
      return vec(x, land(x, d), -d)
    })
    const sites = []
    for (let i = 0; i < 33; i++) {
      const d = s + rand() * 227, x = coast(d) + rand() * 38 - 9
      const size = 1.15 + rand() ** 2 * 7.4
      if (d > 12629 && d < 13044 || !course.clearance(x, -d, size * 2 + 2, 23)) continue
      sites.push({ x, s: d, size })
    }
    shoal(group, geology, sites, rand)
    planting.push(slopes(group, geology, road, surface, coast, s, decor, course))
  }
  const stacks = new Map()
  for (const island of offshore) {
    const { x, s, rx, rz, height } = island
    const id = Math.floor(s / 380)
    if (!stacks.has(id)) stacks.set(id, { group: section(id * 380 + 190, 190), sites: [] })
    const { sites } = stacks.get(id)
    const size = Math.min(rx, rz)
    const group = island.saddle ? section(s, rz) : stacks.get(id).group
    if (size <= 42) {
      sites.push({ x, s, size: size * .53 })
      continue
    }
    const stride = lite ? 7 : 4
    const nx = island.saddle ? (lite ? 48 : 91) : Math.max(14, Math.ceil(rx/stride))
    const nz = island.saddle ? (lite ? 158 : 260) : Math.max(14, Math.ceil(rz/stride))
    const surface = grid(group, material, nx, nz, (u, v) => {
      const a = x + (u - .5) * rx * 2.24, b = s + (v - .5) * rz * 2.24
      return vec(a, islandHeight(island, a, b), -b)
    })
    const tops = []
    for (let i = 0; i < Math.min(1160, rx*rz/(lite ? 81 : 37)); i++) {
      const u = decor()*1.8-.9, v = decor()*1.8-.9
      if (u*u + v*v > .76) continue
      const X = x + u*rx, d = s + v*rz
      const y = surface(X,d)
      if (y < 5 || (island.saddle && X < 0 && X > -36 && d > 14400 && d < 14610)) continue
      if (island.saddle && islandBeacons.some(site => Math.hypot(X-site.x,d-site.s) < 15)) continue
      const w = (lite ? 1.2 : 1)*(.52 + decor()*.94)
      if (!course.clearance(X, -d, w*9, y + w*12)) continue
      tops.push({ x: X, s: d, y: y - 1.1, size: w, height: w*(.51 + decor()*.53),
        depth: w, yaw: decor()*tau, tint: new T.Color(0xd7dc94) })
    }
    planting.push(() => landscapeBatch(group, geology.forest, tops))
    const count = Math.floor(height / 8) + 4
    for (let i = 0; i < count; i++) {
      const a = tau * rand(), radius = .86 + .34 * rand()
      const X = x + rx * radius * cos(a), d = s + rz * radius * sin(a), r = 1.6 + rand() * 7.5
      if (course.clearance(X, -d, 2 * r + 1, 26)) sites.push({ x: X, s: d, size: r })
    }
  }
  for (const { group, sites } of stacks.values()) shoal(group, geology, sites, rand)
  breakwater(section(12858, 170, lite ? 510 : 790), lite)
  planting.push(seaArch(section(12261, 53), geology, decor))
  const sea = createSea(scene, groups, lite)
  // Only terrain and rocks belong in the waterline distance field.
  const canopy = planting.map(plant => plant()).filter(Boolean)
  const villages = createCoastalVillages(section, course, land, islandHeight.bind(null, offshore[0]), islandBeacons, lite)
  return (pose, race) => {
    const s = -pose.p.z
    sea(s, race.time)
    for (const item of groups) item.group.visible = s >= item.s - item.half - item.range && s <= item.s + item.half + 195
    for (const mesh of canopy) {
      if (!mesh.parent.visible) continue
      if (!mesh.boundingSphere) mesh.computeBoundingSphere()
      mesh.visible = mesh.boundingSphere.distanceToPoint(pose.p) < (lite ? 410 : 660)
    }
    villages(race.time, s)
  }
}
