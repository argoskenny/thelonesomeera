import * as T from 'three'
import { frame } from './course.js'
import { Surface, tau, vec } from './bank-geometry.js'

const blueSteel = 0x395880, shell = 0xaaccdf, carbon = 0x172b48, silver = 0x91a4bf
const ice = new T.Color(.12, 2.8, 4.9), amber = new T.Color(4.8, 1.71, .27)
const violet = new T.Color(1.72, .36, 4.45), white = new T.Color(2.38, 3.56, 4.5)
const local = (f, x, y, forward = 0) => f.p.clone().addScaledVector(f.right, x)
  .addScaledVector(f.up, y).addScaledVector(f.f, forward)
const smooth = T.MathUtils.smoothstep

// One repeating luminance curve drives both the rails and the ring sequences.
// The coordinates are in metres along the guide, irrespective of its grade.
function chaseLight() {
  const data = new Uint8Array(128 * 4)
  for (let i = 0; i < 128; i++) {
    const t = i / 127
    const light = 36 + Math.round(219 * smooth(t, .38, .96) * (1 - smooth(t, .975, 1)))
    data.set([light, light, light, 255], i * 4)
  }
  const map = new T.DataTexture(data, 1, 128)
  map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function stripe(mesh, a, b, c, d, colour, from, to) {
  mesh.quad(a, b, c, d, colour)
  mesh.uvs.splice(-8, 8, 0, from, 1, from, 1, to, 0, to)
}

// A continuous triangular space frame can be seen up the inside of the climb.
// Vary its depth so that it fits under the lead-in and the low exit deck.
function trestle({ metal, lamps }, path) {
  const nodes = Math.ceil(path.size / 5.8), spine = [], beams = [[], []]
  for (let i = 0; i <= nodes; i++) {
    const f = path.sample(i * path.size / nodes, frame())
    const depth = Math.min(3.65, .81 + f.p.y * .21)
    const bottom = local(f, 0, -depth)
    spine.push(bottom)
    for (const side of [-1, 1]) {
      const anchor = local(f, side * 3.72, -.64)
      beams[side < 0 ? 0 : 1].push(anchor)
      if (i && depth > 1.05) {
        metal.tube([anchor, bottom], .22, blueSteel)
        metal.tube([anchor, spine[i - 1]], .13, silver)
      }
    }
  }
  metal.tube(spine, .53, blueSteel, 10)
  for (const beam of beams) metal.tube(beam, .32, silver, 8)

  // The main pylons splay outwards from the deck. All diagonals connect
  // below the bearings so the crown and the rider's line of sight stay open.
  for (const station of [47, 92, 164, 239, 314, 377, 416, 499, 559, 601, 647, 694, 738]) {
    if (station > path.size) break
    const f = path.sample(station, frame())
    const tall = f.p.y > 36
    const feet = [], knees = []
    for (const side of [-1, 1]) {
      const bearing = local(f, side * 3.72, -.86)
      const foot = vec(bearing.x + side * (tall ? 7.9 : 1.84), .2, bearing.z)
      const knee = foot.clone().lerp(bearing, .72)
      feet.push(foot)
      knees.push(knee)
      const base = dy => foot.clone().setY(dy)
      metal.block(foot.x, .37, foot.z, 4.9, .76, 5.2, carbon, true)
      metal.tube([base(.66), base(1.15), base(1.24)], [2.2, 1.73, .92], silver, 12)
      lamps.tube([base(.81), base(.92)], [2.08, 2], ice, 12)
      metal.tube([foot, knee, bearing], [1.52, 1.12, .55], blueSteel, 10)
      metal.tube([bearing, bearing.clone().lerp(knee, .07)], .72, shell, 10)
      if (tall) {
        const rear = foot.clone().add(vec(side * 1.65, 0, 12))
        metal.block(rear.x, .62, rear.z, 3.9, 1.27, 4.21, blueSteel, true)
        metal.tube([rear, knee], [1.17, .74], silver, 8)
        const point = u => foot.clone().lerp(knee, u)
        for (let j = 1; j < 4; j++) {
          metal.tube([point(j / 4 - .012), point(j / 4 + .012)], 1.52, carbon, 8)
          lamps.tube([point(j / 4), point(j / 4 + .004)], 1.56, ice, 8)
        }
      }
    }
    if (!tall) continue
    const bays = Math.ceil(knees[0].y / 21)
    for (let j = 1; j <= bays; j++) {
      const a = j % 2, b = 1 - a
      const mount = (side, k) => feet[side].clone().lerp(knees[side], k / bays)
      metal.tube([mount(a, j - 1), mount(b, j)], .35, silver, 8)
      metal.tube([mount(a, j), mount(b, j)], .45, carbon, 8)
    }
  }
}

function magneticRails({ metal, lamps, chasers }, path) {
  for (const side of [-1, 1]) {
    const start = 6, finish = 586
    let rail = null
    for (let d = start; d <= finish; d += 2) {
      const f = path.sample(d, frame())
      // Lower the guide below the sight line over the city at the summit.
      const lift = (1 - smooth(d, 192, 284) + smooth(d, 365, 430) * .54)
        * smooth(d, start, 34) * (1 - smooth(d, 537, finish))
      const x = 5.37 + lift * 1.24
      const y = .02 + lift * 1.64 - .32 * smooth(d, 220, 284) * (1 - smooth(d, 365, 416))
      const pt = (dx, dy) => local(f, side * (x + dx), y + dy)
      const next = [pt(-.38, -.17), pt(-.28, .17), pt(.22, .32), pt(.46, .13),
        pt(.48, -.29), pt(-.14, -.48), pt(-.38, -.17)]
      const accent = d < 328 ? ice : violet
      if (rail) {
        for (let j = 0; j < 6; j++) {
          const points = [rail[j], rail[j + 1], next[j + 1], next[j]]
          if (j === 0) stripe(chasers, ...points, accent, (d - 2) / 35, d / 35)
          else if (j === 2) lamps.quad(...points, accent)
          else metal.quad(...points, [null, shell, null, carbon, blueSteel, silver][j])
        }
      }
      rail = next
      if ((d - start) % 8 === 0 || d === finish) {
        const mount = local(f, side * 4.77, -.37)
        metal.tube([mount, pt(.07, -.21)], .18, silver, 8)
        metal.tube([pt(-.09, -.11), local(f, side * 4.64, -.43, -1.85)], .102, blueSteel)
      }
    }
    // Swept, cantilevered vanes lift off the rails, then peel back before
    // the crest. Their luminous leading edges point up the slope.
    for (let d = 23; d < 246; d += 14) {
      const f = path.sample(d, frame())
      const height = .48 + .52 * smooth(d, 10, 69) * (1 - smooth(d, 180, 246))
      const base = local(f, side * 4.8, -.38)
      const elbow = local(f, side * (5.5 + 1.1 * height), .24, .74)
      const wing = local(f, side * (6.7 + 1.82 * height), 4.38 * height, 3.42)
      const tip = local(f, side * (6.27 + 1.48 * height), 5.13 * height, 4.99)
      metal.tube([base, elbow, wing, tip], [.3, .41, .28, .076], shell, 8)
      const heel = local(f, side * (6.7 + 1.82 * height), 3.81 * height, 1.68)
      metal.quad(elbow, heel, tip, wing, blueSteel)
      lamps.tube([elbow, heel, tip], [.075, .14, .05], d % 28 === 23 ? amber : ice)
      lamps.tube([wing, tip], [.32, .13], white)
    }
  }
}

// Four decreasing apertures sit normal to the plunge. Each is a continuous
// inner stator surrounded by twelve independent, bevelled outer housings.
function portal({ metal, lamps, chasers }, f, radius, index) {
  const colour = [ice, violet, ice, amber][index]
  const centre = 2.24
  const radial = (a, r = 0, z = 0) => local(f, (radius + r) * Math.cos(a), centre + (radius + r) * Math.sin(a), z)
  const arc = (r, z) => Array.from({ length: 73 }, (_, i) => radial(tau * i / 72, r, z))
  metal.tube(arc(.12, 0), .48, blueSteel, 8)
  lamps.tube(arc(-.32, -.21), .134, colour, 6)
  for (const sign of [-1, 1]) {
    const hub = local(f, sign * radius, centre)
    const anchor = local(f, sign * 4.4, -.43)
    const knuckle = local(f, sign * (radius - 2), -.64)
    metal.tube([anchor, knuckle, hub], [.29, .61, .48], silver, 8)
    metal.tube([local(f, sign * 5.79, .86), hub], .22, blueSteel, 8)
    lamps.tube([knuckle, hub], .11, white)
  }
  for (let j = 0; j < 12; j++) {
    const broad = j % 3 === 0
    const h = broad ? 1.7 : 1.04
    const size = tau / 12, start = size * (j - .5 + .064)
    const outline = a => [
      radial(a, .23, -.43), radial(a, .53, -.69), radial(a, h - .28, -.69),
      radial(a, h, -.34), radial(a, h, .28), radial(a, .23, .28)
    ]
    let prev = outline(start)
    for (let i = 1; i <= 5; i++) {
      const a = start + size * .872 * i / 5, next = outline(a)
      for (let k = 0; k < 5; k++) {
        const panel = [prev[k], prev[k + 1], next[k + 1], next[k]]
        if (k === 1) stripe(chasers, ...panel, colour, (j + (i - 1) / 5) / 3, (j + i / 5) / 3)
        else metal.quad(...panel, k % 2 === 0 ? shell : carbon)
      }
      if (i === 1 || i === 5) {
        const cap = i === 1 ? prev : next
        metal.quad(cap[0], cap[1], cap[2], cap[3], silver)
        metal.quad(cap[0], cap[3], cap[4], cap[5], blueSteel)
      }
      prev = next
    }
    for (const angle of [-.17, 0, .17]) {
      const a = (j + angle) * size
      lamps.tube([radial(a, h - .04), radial(a, h + (broad ? .65 : .27))],
        [.16, .07], broad ? white : colour)
    }
  }
}

export function createNightDive(scene, course) {
  const section = course.sections.find(s => s.kind === 'dive')
  if (!section) return () => {}
  const path = section.main
  const layers = { metal: new Surface(), lamps: new Surface(), chasers: new Surface() }
  trestle(layers, path)
  magneticRails(layers, path)
  for (let i = 0; i < 4; i++) portal(layers, path.sample(438 + i * 32, frame()), 13.1 - .86 * i, i)
  const group = new T.Group()
  const pulse = chaseLight()
  const common = { vertexColors: true, side: T.DoubleSide }
  group.add(
    new T.Mesh(layers.metal.geometry(), new T.MeshStandardMaterial({ ...common, roughness: .37, metalness: .52 })),
    new T.Mesh(layers.lamps.geometry(), new T.MeshBasicMaterial(common)),
    new T.Mesh(layers.chasers.geometry(), new T.MeshBasicMaterial({ ...common, map: pulse }))
  )
  scene.add(group)
  return (pose, race) => {
    const s = -pose.p.z
    group.visible = s < -path.end.z + 320
    if (group.visible) pulse.offset.y = -((race.time * 1.19 + race.d / 35) % 1)
  }
}
