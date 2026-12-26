import { Vector3, Quaternion, Matrix4, MathUtils } from 'three'
import { nightRoute } from './night-course.js'
import { sunsetRoute } from './sunset-course.js'

const { sin, cos, PI } = Math
const tau = 2 * PI
export const clamp = MathUtils.clamp
const ease = t => t * t * (3 - 2 * t)
const up = new Vector3(0, 1, 0)
const east = new Vector3(1, 0, 0)
const v = (x, y, z) => new Vector3(x, y, z)
const grade = .065
// A fork is sampled once per longitudinal metre. Keep both tyre paths on
// one level deck until even the inner crash barriers are clear of each other.
const junctionDepth = 52
const branchOffset = 5.2

// Sample by arc length, including on the inside of the spiral and both forks.
// Track local axes are right, road normal, back. The loop needs an independent
// lateral reference because gravity and the tangent become parallel twice.
function makeCurve(origin, kind, length, shape) {
  const points = [], angles = [], arc = [0]
  const n = Math.ceil(length)
  const junction = kind === 'fork' ? junctionDepth : 0
  for (let i = 0; i <= n; i++) {
    const [x, y, z, roll = 0] = shape(i / n)
    const p = v(x, y, -z).add(origin)
    if (i) arc.push(arc[i - 1] + p.distanceTo(points[i - 1]))
    points.push(p)
    angles.push(roll)
  }
  const rotations = [], matrix = new Matrix4()
  for (let i = 0; i <= n; i++) {
    const straight = i === 0 || i === n || i === junction || i === n - junction
    const f = straight ? v(0, 0, -1)
      : points[i + 1].clone().sub(points[i - 1]).normalize()
    const right = kind === 'loop' ? east.clone().addScaledVector(f, -f.x) : f.clone().cross(up)
    right.normalize().applyAxisAngle(f, angles[i])
    const normal = right.clone().cross(f)
    rotations.push(new Quaternion().setFromRotationMatrix(matrix.makeBasis(right, normal, f.negate())))
  }
  const size = arc[n]
  function sample(distance, out) {
    const s = clamp(distance, 0, size)
    let i = Math.min(n - 1, Math.floor(s * n / size))
    while (arc[i] > s) i--
    while (arc[i + 1] < s) i++
    const a = (s - arc[i]) / (arc[i + 1] - arc[i])
    out.p.lerpVectors(points[i], points[i + 1], a)
    out.q.slerpQuaternions(rotations[i], rotations[i + 1], a)
    out.right.set(1, 0, 0).applyQuaternion(out.q)
    out.up.set(0, 1, 0).applyQuaternion(out.q)
    out.f.set(0, 0, -1).applyQuaternion(out.q)
    out.p.addScaledVector(out.f, distance - s)
    return out
  }
  return { size, sample, end: points[n], join: arc[junction] }
}

export const frame = () => ({
  p: new Vector3(), q: new Quaternion(), right: new Vector3(), up: new Vector3(), f: new Vector3()
})

const localZ = v(0, 0, 1)
// Spread a normal 9 m wide road into a circular magnetic running surface.
// The first and last 95 metres have actual transition meshes. This same
// mapping positions the tyres, camera, collectibles and their hit windows.
export const tubeMouth = 95
export function tubePosition(s, d, x, pose) {
  const edge = Math.min(d - s.start, s.end - d)
  const bend = MathUtils.smoothstep(edge, 0, tubeMouth)
  const reach = MathUtils.smoothstep(edge, tubeMouth, 223)
  const span = x * (.125 + .51 * reach)
  const angle = span * bend
  const radius = 8 + .08 * MathUtils.smoothstep(edge, 55, tubeMouth)
  const lateral = (1 - bend) * x + bend * radius * sin(span)
  const height = bend * (8 - radius * cos(span))
  pose.p.addScaledVector(pose.right, lateral).addScaledVector(pose.up, height)
  pose.q.multiply(tubeTwist.setFromAxisAngle(localZ, angle))
  pose.right.set(1, 0, 0).applyQuaternion(pose.q)
  pose.up.set(0, 1, 0).applyQuaternion(pose.q)
  // The standard rider, contact shadow and lights add the lane offset later.
  pose.p.addScaledVector(pose.right, -x)
  return pose
}
const tubeTwist = new Quaternion()

export function createCourse(stage = 'day') {
  const sections = [], crossings = [], events = [], traffic = [], chapters = []
  let origin = v(0, grade, 0), total = 0
  function add(kind, span, shape, shortcut) {
    const main = makeCurve(origin, kind, span, shape)
    const alt = shortcut && makeCurve(origin, kind, span, shortcut)
    const s = { kind, surface, start: total, end: total + main.size, main, alt }
    sections.push(s)
    total = s.end
    origin = main.end
    return s
  }
  function fork(span, side, main, shortcut) {
    const route = (direction, shape) => t => {
      const z = span * t
      const u = clamp((z - junctionDepth) / (span - 2 * junctionDepth), 0, 1)
      const [offset, height, roll] = shape(u)
      const spread = MathUtils.smootherstep(Math.min(z, span - z), 8, junctionDepth)
      return [direction * (branchOffset * spread + offset), height, z, roll]
    }
    const section = add('fork', span, route(-side, main), route(side, shortcut))
    section.side = side
    return section
  }
  function event(kind, d, x = 0, detail = {}) {
    events.push({ kind, d, x, ...detail })
  }
  // Side is the pedestrian's direction of travel. Keep both approaches
  // unobstructed, including the grass just beyond the paved shoulders.
  const walks = []
  function crossing(offset, side, pace, style) {
    walks.push(origin.z - offset)
    traffic.push({ kind: 'walker', style, d: total + offset, x: -6 * side, vx: side * pace, speed: 0 })
    event('crosswalk', total + offset)
  }
  function cyclist(offset, x, speed, end, bib) {
    traffic.push({ kind: 'cyclist', bib, d: total + offset, x, vx: 0, speed, end: total + end })
  }
  function chapter(name) {
    chapters.push({ d: total, name })
  }
  function cruise(span, bridges = []) {
    for (const [dist, type] of bridges) crossings.push({ x: origin.x, z: origin.z - dist, type })
    return add('straight', span, t => [0, 0, span * t])
  }
  // The route moves continuously downstream. Each change of district owns
  // its road surface, lines of cells, sight lines and obstacle choreography.
  let surface = 'cycle'
  function zone(name, pavement) {
    surface = pavement
    chapter(name)
  }
  const arch = t => sin(PI * t) ** 2
  const shift = (span, dx, dy, bank = 0) => add('ramp', span, t => [
    dx * ease(t), dy * ease(t), span * t, bank * sin(tau * t) * arch(t)
  ])
  function line(d, x, count, spacing, endX = x, alt = false) {
    for (let j = 0; j < count; j++) {
      event('charge', d + j * spacing, x + (endX - x) * ease(j / (count - 1)), { alt })
    }
  }
  function warn(label, distance, speed, side = 0) {
    event('warning', total - distance, side, { label, speed, until: total })
  }
  const pad = (d, x, width = 3.4, alt = false) => event('pad', d, x, { width, alt })
  function sign(name, distance = 26) {
    event('sign', total + distance, 0, { name })
  }
  // Bleed the last fifth of the launch gradient into the ballistic velocity
  // so the road axes are level for flight. Different runouts allow a boosted
  // landing on a flat deck even at the speed limit.
  function takeoff(length, gap, impulse, runout, label) {
    const height = length * impulse / 2
    const takeoffSpeed = Math.ceil(Math.sqrt(9 * gap / impulse) * 3.6 / 5) * 5
    warn(label, 197, takeoffSpeed)
    line(total - 154, 0, 4, 14)
    pad(total - 63, 0, 7.8)
    const lip = add('lip', length, t => [0, height * (t < .8 ? t * t / .8 : 1 - (1 - t) ** 2 / .2), length * t])
    const air = add('gap', gap, t => [0, 0, gap * t])
    air.lip = lip.main
    air.impulse = impulse
    air.label = label
    cruise(runout).landing = label
    return height
  }

  const road = {
    add, fork, event, crossing, cyclist, cruise, zone, arch, shift, line, warn, pad, sign, takeoff, ease,
    get total() { return total }
  }
  if (stage === 'sunset') sunsetRoute(road)
  else if (stage === 'night') nightRoute(road)
  else riverside()

  function riverside() {
    zone('wharf', 'cycle')
    sign('wharf')
    line(total + 36, 0, 4, 13)
    pad(total + 104, 0)
    cyclist(129, 1.65, 8.4, 275, '26')
    line(total + 186, 0, 5, 15, -2.5)
    event('post', total + 302, 0)
    event('post', total + 302, 2.1)
    crossing(391, 1, 1.55, 'backpacker')
    cruise(456, [[330, 'cable']])

    zone('park', 'cycle')
    warn('bends', 119)
    line(total + 43, -2.4, 7, 16, 2.3)
    pad(total + 167, 2.3)
    cyclist(213, -1.58, 9.3, 385, '53')
    line(total + 282, 2, 6, 14, -.4)
    add('bends', 394, t => {
      const a = arch(t)
      return [a * (26 * sin(tau * t + .55) - 19), a * (3 + 4 * arch(2 * t)), 394 * t,
        -.32 * a * sin(tau * t + .55)]
    })

    zone('inlet', 'pier')
    shift(212, -64, 2.5, -.15)
    const first = takeoff(60, 88, .20, 222, 'inlet')
    line(total - 22, 0, 5, 11)
    shift(214, 64, -first - 2.5, .21)

    zone('loop', 'race')
    sign('yanping')
    event('gate', total + 122)
    cruise(358, [[64, 'road']])
    warn('loop', 227, 180)
    pad(total - 86, 0, 7.6)
    line(total + 61, 0, 7, 21)
    add('loop', tau * 53, t => [-19 * ease(t), 53 * (1 - cos(t * tau)), 53 * sin(t * tau)])

    zone('dike', 'stone')
    shift(212, 0, 5)
    warn('fork', 190, null, -1)
    line(total - 155, 0, 7, 16, -2.45)
    // A low, direct slip lane on the left bypasses two steep levee crests.
    const floodwall = fork(425, -1,
      t => [26 * arch(t), 30 * arch(2 * t), -.22 * arch(t) * sin(2 * tau * t)],
      t => [31 * arch(t), 6 * arch(t), .1 * arch(t) * sin(tau * t)])
    pad(floodwall.start + 127, 0, 7, true)
    line(floodwall.start + 201, -2.5, 7, 16, .5, true)
    line(floodwall.start + 90, 0, 6, 20, 2)
    line(total - 142, -2, 5, 17, 0)
    shift(146, 19, -5)

    zone('metro', 'cycle')
    sign('shezi', 48)
    crossing(171, -1, 1.75, 'runner')
    line(total + 246, 2.6, 5, 15, 0)
    cruise(367, [[128, 'mrt'], [328, 'road']])
    zone('wall', 'race')
    shift(214, -36, 14, -.26)
    warn('wall', 200, 160)
    pad(total - 69, 0, 7.4)
    line(total + 142, 0, 8, 22, -2)
    add('wall', 432, t => {
      const a = ease(Math.min(1, 3.7 * t, 3.7 * (1 - t)))
      return [-63 * arch(t), 12 * arch(t), 432 * t, a * PI / 2]
    })
    shift(174, 36, -14, .17)

    zone('iron', 'stone')
    sign('port')
    cyclist(48, -1.35, 7.9, 161, '18')
    line(total + 45, 0, 5, 16, 2.6)
    event('gate', total + 188)
    pad(total + 240, 2.75, 2.6)
    cruise(287).structure = 'truss'
    zone('channel', 'offshore')
    add('ramp', 372, t => [-155 * ease(t), 8 * ease(t) + 10 * arch(t), 323 * t, -.33 * sin(tau * t) * sin(PI * t)])
    const second = takeoff(82, 146, .265, 265, 'channel')
    line(total - 10, 0, 6, 18, -2.6)
    shift(304, 155, -8 - second, .36)

    zone('marsh', 'ochre')
    sign('wetland')
    event('post', total + 99, 2.3)
    event('post', total + 99, -2.3)
    cruise(184)
    line(total + 56, 0, 5, 14)
    pad(total + 177, -1.85)
    line(total + 313, -2.4, 8, 15, 2.7)
    cyclist(548, -.45, 10.3, 702, '41')
    add('bends', 721, t => {
      const a = arch(t)
      return [a * (63 * cos(3 * PI * t + .4) - 81), a * (3 + 8 * arch(3 * t)), 652 * t,
        -.41 * a * cos(3 * PI * t + .4)]
    })
    zone('spiral', 'pier')
    shift(218, -22, 10)
    warn('spiral', 188)
    pad(total - 46, 0, 4.8)
    line(total + 62, 0, 8, 18, -2.6)
    line(total + 345, -2.6, 6, 16, 0)
    add('spiral', tau * 77, t => [-77 * (1 - cos(tau * t)), 38 * ease(t), 77 * sin(tau * t),
      -.5 * ease(Math.min(1, 9 * t, 9 - 9 * t))]).freeEnd = 58
    shift(318, 22, -48).freeStart = 120

    zone('reserve', 'ochre')
    sign('reserve')
    crossing(60, 1, 1.38, 'hiker')
    line(total + 101, -1.4, 6, 12, 2.5)
    cruise(269)
    warn('fork', 172, null, 1)
    // In the wetlands the faster path climbs on the right. The main road
    // traces the outer edge of a horseshoe-shaped bay over the reeds.
    const bay = fork(453, 1,
      t => [157 * arch(t), 8 * arch(t), -.33 * arch(t) * cos(tau * t)],
      t => [4 * arch(t), 32 * arch(t), -.11 * arch(t)])
    line(bay.start + 85, 2, 6, 16, 0, true)
    pad(bay.start + 250, 0, 6.8, true)
    pad(bay.start + 134, -2.26)
    line(bay.start + 265, 0, 6, 13, 2.7)
    line(total - 136, 2.7, 5, 13, 0)

    zone('hills', 'forest')
    sign('guandu')
    event('gate', total + 161)
    cruise(276, [[97, 'road']])
    warn('bends', 105)
    line(total + 62, 0, 7, 22, -2)
    line(total + 298, 1, 5, 16, -2.6)
    pad(total + 395, -2.6)
    line(total + 537, 2.2, 8, 20, 0)
    add('bends', 895, t => {
      // A tightening switchback and a crest, then a faster, shallower descent.
      const k = t * (1.45 - .45 * t)
      return [arch(t) * (51 * sin(5 * PI * k) - 41), 39 * arch(t) + 16 * arch(3 * t),
        782 * t, -.47 * arch(t) * sin(5 * PI * k)]
    })
    zone('gallery', 'forest')
    cyclist(103, 1.15, 8.9, 292, '62')
    line(total + 211, -2.6, 5, 16, 0)
    cruise(314).structure = 'gallery'

    zone('roll', 'race')
    shift(274, -93, 31, -.33)
    warn('roll', 218, 195)
    pad(total - 73, 0, 7.8)
    line(total + 136, 0, 7, 19)
    add('roll', 492, t => [-36 * arch(t), 16 * arch(t), 410 * t, -tau * ease(t)])
    shift(231, 93, -31, .31)

    zone('estuary', 'pier')
    sign('estuary')
    cyclist(48, 1.2, 8.1, 172, '35')
    line(total + 29, 0, 7, 14, -2.6)
    event('post', total + 198, 1.9)
    event('post', total + 198, -.12)
    cruise(302)
    // A broad turn out into open water and a high, long final transfer.
    add('ramp', 496, t => [-217 * ease(t), 18 * ease(t) + 12 * arch(2 * t),
      416 * t, -.39 * sin(tau * t) * sin(PI * t)])
    zone('mouth', 'offshore')
    const third = takeoff(105, 205, .318, 305, 'mouth')
    line(total - 14, 0, 7, 15, 2.6)
    add('ramp', 552, t => [217 * ease(t), -(third + 18) * ease(t), 402 * t,
      .42 * sin(tau * t) * sin(PI * t)])

    zone('town', 'cycle')
    sign('town', 39)
    crossing(145, -1, 1.47, 'commuter')
    line(total + 178, -2.5, 6, 15, 2.3)
    pad(total + 310, 2.3)
    cruise(343)
    cyclist(112, 1.85, 9.6, 213, '89')
    add('bends', 399, t => [arch(t) * (-25 + 19 * sin(tau * t)), 7 * arch(t), 317 * t,
      -.24 * arch(t) * sin(tau * t)])
    zone('sprint', 'cycle')
    sign('pier')
    event('gate', total + 125)
    cyclist(235, -1.42, 10.7, 419, '12')
    line(total + 193, 0, 6, 14)
    pad(total + 313, 0, 8)
    cruise(455)
  }

  const length = total
  cruise(175)
  const find = d => sections.find(s => d < s.end) ?? sections.at(-1)
  function at(d, alt = false, out = frame()) {
    const s = find(d)
    const curve = alt && s.alt ? s.alt : s.main
    return curve.sample((d - s.start) * curve.size / s.main.size, out)
  }
  const pipe = sections.find(s => s.kind === 'tube')
  function ridingFrame(d, alt, x, out) {
    const pose = at(d, alt, out)
    return pipe && d >= pipe.start && d < pipe.end ? tubePosition(pipe, d, x, pose) : pose
  }
  // A spatial hash keeps park generation independent of the track length.
  const grid = new Map()
  for (const s of sections) {
    for (const route of [s.main, s.alt]) {
      if (!route) continue
      for (let i = 0; i < route.size; i += 3) {
        const p = route.sample(i, frame()).p
        const key = Math.floor(p.z / 20)
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(p)
      }
    }
  }
  function clearance(x, z, radius, height, minY = -Infinity) {
    if (Math.abs(x) < 7 + radius && walks.some(w => Math.abs(w - z) < radius + 2)) return false
    const reach = 5.2 + radius
    for (let k = Math.floor((z - reach) / 20); k <= Math.floor((z + reach) / 20); k++) {
      const group = grid.get(k)
      if (group?.some(p => p.y > minY && p.y < height + 2 && (p.x - x) ** 2 + (p.z - z) ** 2 < reach ** 2)) return false
    }
    return true
  }
  events.sort((a, b) => a.d - b.d)
  return { stage, at, ridingFrame, find, length, crossings, events, traffic, sections, clearance, chapters }
}
