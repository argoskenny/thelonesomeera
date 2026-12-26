import * as T from 'three'
import { point, yaw, stations, tunnels, bridges, crossings, signals, limits, random } from './route.js'
import { Works, halo, materials, recycle, sign } from './rail-parts.js'
import { station, crossing } from './rail-stations.js'
import { tunnel, bridge } from './rail-structures.js'

const tracks = [-4.2, 0]
const railOffset = .568
const hardware = 0x454746
const pitch = 36
const cell = pitch * 4
const switches = stations.flatMap(({ s }, i) => [
  ...(i === 0 ? [] : [s - 226]),
  s + 55,
])
export const turnouts = switches.flatMap(s => [s, s + 52])
const inTunnel = s => tunnels.some(([a, b]) => s > a - 1 && s < b + 1)
const onBridge = s => bridges.some(([a, b]) => s > a && s < b)
const atStation = s => stations.some(stop => s > stop.s - 140 && s < stop.s + 26)
const byRoad = s => crossings.some(c => Math.abs(c - s) < 8)

function equipmentPlate(m) {
  return sign(m, 'mast-number-atlas', 1024, 2048, (ctx, text) => {
    for (let i = 0; i < 256; i++) {
      const x = (i % 16) * 64, y = Math.floor(i / 16) * 128
      const distance = Math.max(0, (i - 5) * pitch)
      const km = Math.floor(distance / 1000)
      ctx.fillStyle = '#ecece3'
      ctx.fillRect(x,y,64,128)
      ctx.fillStyle = '#24465f'
      ctx.fillRect(x + 5, y + 57, 54, 4)
      text(String(60 + km), x + 32, y + 34, 41, '#183950')
      text(String(1 + Math.floor((distance % 1000) / pitch)), x + 32, y + 91, 42, '#183950')
    }
  })
}

function lineSigns(b, start, end) {
  const m = b.m
  for (let i = 1; i < limits.length; i++) {
    const [at, speed] = limits[i]
    const falling = speed < limits[i - 1][1]
    for (const warning of falling ? [false, true] : [false]) {
      const s = at - (warning ? 380 : 0)
      if (s < start || s >= end) continue
      const x = 2.204
      b.post(s, x, .967, .098, 2.644, 0x8d918d)
      b.at(s, x, 2.176, .732, .676, .087, 0x283232)
      b.at(s, x, -.03, .303, .655, .323, 0xe2ded4, m.cast)
      const limit = sign(m, 'limit' + speed + warning, 256, 232, (ctx, text) => {
        ctx.fillStyle = warning ? '#f4b540' : '#f1f0e1'
        ctx.fillRect(0, 0, 256, 232)
        ctx.lineWidth = 8
        ctx.strokeStyle = '#20211f'
        ctx.strokeRect(12, 12, 232, 208)
        text(String(speed), 128, warning ? 99 : 126, speed >= 100 ? 123 : 148, '#1b1e1a')
        if (warning) text('預  告', 128, 187, 46, '#1b1e1a')
      })
      b.board(s - .052, x, 2.176, .72, .656, limit)
    }
  }
  for (let km = Math.ceil(start / 1000); km < end / 1000; km++) {
    const s = km * 1000
    if (atStation(s) || byRoad(s)) continue
    const x = 2.046
    b.at(s, x, .628, .367, 1.839, .187, 0xe5e1d6, m.cast)
    const post = sign(m, 'km' + km, 128, 256, (ctx, text) => {
      ctx.fillStyle = '#e6e7d9'
      ctx.fillRect(0, 0, 128, 256)
      ctx.fillStyle = '#2c534c'
      ctx.fillRect(0, 0, 128, 49)
      text('公里', 64, 26, 34, '#eff0e1')
      text(String(60 + km), 64, 109, 92)
      text('K', 64, 207, 84)
    })
    b.board(s - .102, x, 1.139, .357, .729, post)
  }
}

function sideDrain(b, detail, start, end) {
  const m = b.m
  for (let s = start; s < end; s += 6) {
    const p = s + 3
    if (inTunnel(p) || onBridge(p) || byRoad(p)) continue
    b.strip(s, s + 6, -7.96,-.48,-7.96,-.23,0xbaafa0, m.slab)
    b.strip(s, s + 6, -7.96,-.23,-7.66,-.23,0xf1ecdd, m.slab)
    b.strip(s, s + 6, -7.66,-.23,-7.66,-.488,0x9a9487, m.slab)
    b.strip(s, s + 6, -7.66,-.488,-7.27,-.488,0x393732)
    b.strip(s, s + 6, -7.27,-.488,-7.27,-.23,0x978f89, m.slab)
    b.strip(s, s + 6, -7.27,-.23,-6.49,-.23,0xe1e0d4, m.slab)
    b.strip(s, s + 6, -6.49,-.23,-6.49,-.553,0xada99e, m.slab)
    for (let k = 0; k < 4; k++) {
      detail.at(s + k * 1.5, -6.881, -.225, .77, .021, .032, 0x625c51)
      detail.at(s + k * 1.5 + .34, -6.764, -.218, .139, .017, .047, 0x474a45)
    }
    if (s % 108 !== 0 || atStation(p)) continue
    b.at(p, -8.08, -.167, 1.16, .678, 1.57, 0xd3ccc3, m.cast)
    b.at(p, -8.08, .693, .912, 1.07, 1.361, 0x9da79e)
    b.at(p, -8.08, 1.258, .998, .086, 1.46, 0xc4c6ba)
    b.at(p, -7.611, .703, .033, .98, .022, 0x394342)
    for (const side of [-1,1]) {
      for (let j = 0; j < 6; j++)
        detail.at(p + side * .348, -7.612, .339 + .041 * j, .035, .023, .398, 0x56584f)
      b.at(p + side * .071, -7.607, .786, .071, .161, .047, 0x3f4240)
    }
  }
}

function rail(b, a, end, x, x2 = x, switchBlade = false) {
  // Weathered web and foot, wide polished head. Centre spacing accounts for head width.
  const face = (dx, y, dx2, y2, color) =>
    b.face(b.m.web, point(a, x + dx, y), point(a, x + dx2, y2),
      point(end, x2 + dx2, y2), point(end, x2 + dx, y), color)
  const top = switchBlade ? -.006 : 0
  const pad = .32
  b.face(b.m.coldSteel, point(a, x - pad, top), point(a, x + pad, top),
    point(end, x2 + pad, top), point(end, x2 - pad, top), null, 2*pad, 1, 0, null, -pad)
  for (const side of [-1, 1]) {
    const profile = [[.035, top], [.035, -.041], [.013, -.052], [.013, -.122], [.073, -.136], [.073, -.156]]
    for (let k = 0; k < profile.length - 1; k++) {
      const [aX, aY] = profile[k + (side < 0 ? 1 : 0)]
      const [bX, bY] = profile[k + (side < 0 ? 0 : 1)]
      face(side * aX, aY, side * bX, bY, [0x856353, 0x443129, 0x694836, 0x795239, 0x483630][k])
    }
  }
}

function roadbed(b, start, end) {
  for (let s = start; s < end; s += 3) {
    const shade = ((Math.sin(s * 2.19) + 1) * 5) | 0
    const gravel = 0xeee8df + shade * 0x010101
    const bed = (x1, h1, x2, h2, color, edge) => {
      // Keep shoulder texture coordinates outside the two sleeper strips.
      b.strip(s, s + 3, x1,h1,x2,h2, color, b.m.bed, 1.94, edge, h1 === h2 ? 0 : 2)
    }
    bed(-6.54,-.59,-5.67,-.26,0x999282,gravel)
    bed(-5.67,-.26,-2.73,-.26,gravel)
    bed(-2.73,-.26,-2.1,-.385,gravel,0xb4ab9f)
    bed(-2.1,-.385,-1.47,-.26,0xb4ab9f,gravel)
    bed(-1.47,-.26,1.47,-.26,gravel)
    bed(1.47,-.26,2.34,-.59,gravel,0x999282)
    for (const track of tracks) {
      for (const dx of [-railOffset, railOffset]) rail(b, s, s + 3, track + dx)
    }
  }
  for (const s of switches) {
    if (s < start || s >= end) continue
    // Tangentially enter and exit a compact crossover; add check rails either side of the frog.
    const reversed = stations.some(stop => stop.s > s && stop.s - s < 300)
    const center = t => (reversed ? -4.2 : 0) + (reversed ? 4.2 : -4.2) * t * t * (3 - 2 * t)
    for (let j = 0; j < 26; j++) {
      for (const dx of [-railOffset, railOffset]) {
        rail(b, s + j * 2, s + j * 2 + 2, center(j / 26) + dx, center((j + 1) / 26) + dx, true)
      }
    }
    for (const t of [0, 1]) {
      const x = center(t)
      const pos = s + 52 * t
      const lead = t ? -1 : 1
      for (const dx of [-.464,.464]) rail(b, pos + lead * 17 - 2, pos + lead * 17 + 2, x + dx, x + dx, true)
      b.at(pos + 4 * lead, x + 1.21, -.108, .51, .16, .67, 0x656760)
      b.at(pos + 4 * lead, x + 1.21, -.02, .46, .024, .6, 0xbebcb1)
      for (const d of [3.87, 4.13])
        b.at(pos + d * lead, x + .53, -.126, .94, .032, .06, hardware)
    }
    for (let d = 14; d < 39; d += .6)
      b.at(s + d, -2.1, -.229, 1.9, .147, .25, 0x897567, b.m.sleeper, 0, 0, 0, tie, false)
  }
}

// Tapering the precast form leaves a small chamfer on each exposed end.
const tie = new T.BoxGeometry()
const tiePoints = tie.getAttribute('position')
for (let i = 0; i < tiePoints.count; i++) {
  if (tiePoints.getY(i) < 0) continue
  tiePoints.setX(i, tiePoints.getX(i) * .947)
  tiePoints.setZ(i, tiePoints.getZ(i) * .826)
}
tie.computeVertexNormals()
const chip = new T.OctahedronGeometry(.5)
function sleepers(m, start, end, clips = false) {
  const b = new Works(m, clips ? 'Rail fastenings' : 'Prestressed sleepers')
  const rand = random(37 + start)
  for (let index = 0; index < Math.round((end - start) / .6); index++) {
    const s = start + index * .6 + .3
    for (const x of tracks) {
      if (!clips) {
        const value = (Math.sin(s * 138.42 + x) * 12) | 0
        b.at(s, x, -.232, 2.12, .15, .244, 0xcac7c3 + 0x010101 * value, m.sleeper, 0, 0, 0, tie, false)
        continue
      }
      for (const side of [-1, 1]) {
        const railX = x + side * railOffset
        b.at(s, railX, -.154, .354, .029, .21, 0x41362e, m.fastening, 0, 0, 0, undefined, false)
        for (const offset of [-.115, .115])
          b.at(s, railX + offset, -.117, .062, .067, .1, 0x74523e, m.fastening, 0, 0, 0, undefined, false)
        for (let j = 0; j < 3; j++) {
          const size = .054 + rand() * .068
          const color = 0x605d58 + Math.floor(rand() * 68) * 0x010101
          const offset = j ? 1.038 + rand() * .311 : rand()
          b.at(s + .148 + rand() * .254, x + side * offset, -.256, size, size * .74, size * 1.17,
            color, m.fastening, rand(), rand(), rand(), chip, false)
        }
      }
    }
  }
  return b.finish()
}

function electrification(b, detail, start, end) {
  const m = b.m
  for (let j = start; j < end; j += pitch) {
    const shift = crossings.some(s => Math.abs(s - j) < 5) ? 6 : 0
    const s = j + shift
    const station = atStation(s)
    const indoor = inTunnel(s)
    const span = onBridge(s)
    const truss = bridges.some(([a, z, style]) => style === 'river' && s > a && s < z)
    const stripe = Math.abs(j / pitch) % 2 ? .17 : -.17
    if (!indoor && !truss && station) {
      const left = -7.12, right = 2.92
      for (const y of [7.12, 7.66]) b.at(s, -2.1, y, 10.38, .082, .19, 0x7c8381)
      for (let k = 0; k < 18; k++) {
        const to = left + (right - left) * (k + 1) / 18
        const from = left + (right - left) * k / 18
        b.beam(point(s, from, k % 2 ? 7.12 : 7.66), point(s, to, k % 2 ? 7.66 : 7.12), .057, .064, 0x757b76)
      }
    }
    for (const track of tracks) {
      const side = track === 0 ? 1 : -1
      const post = track + side * (span ? 2.56 : 2.92)
      const contact = track + stripe
      const jaw = contact - side * .49
      const brackets = (x, y) => point(s, x, y)
      if (!indoor && !truss) {
        b.post(s, post, 3.86, .35, 8.72, 0xf1f0ed, true, m.cast)
        b.at(s, post, -.1, .54, .83, .55, 0xa9a8a0, m.cast)
        for (const y of [4.68, 6.26, 7.95]) detail.post(s, post, y, .321, .13, 0x545756)
        if (!span && !station) {
          for (let i = 0; i < 6; i++)
            detail.post(s, post, .387 + i * .189, .365, .191, i % 2 ? 0x282623 : 0xe6ac36)
          detail.at(s - .195, post, 2.2, .29, .48, .031, 0xeae7d9)
          const id = Math.max(0, Math.min(255, j / pitch + 5))
          const u = (id % 16) / 16, v = 1 - Math.floor(id / 16) / 16
          detail.board(s - .218, post, 2.2, .287, .475, equipmentPlate(m), 0,
            [u + .001, v - 1/16 + .001, u + 1/16 - .001, v - .001])
        }
        b.at(s, post + side * .41, 7.96, 1.24, .091, .099, hardware)
        for (let k = 0; k < 4; k++) detail.post(s, post + side * .92, 8.05 + k * .069, .15, .045, 0x778676)
        // Parallel feeder lines on the outer arms, kept outside the running envelope.
        if (!inTunnel(j + pitch) && !onBridge(j + pitch)) {
          const far = track + side * 3.84
          b.cable(point(s, post + side * .92, 8.3), point(j + 18, far, 7.82), .036)
          b.cable(point(j + 18, far, 7.82), point(j + pitch, far, 8.3), .036)
        }
      }
      if (indoor || truss || station) {
        const drop = truss ? 7.84 : station ? 7.14 : 7.03
        b.beam(brackets(jaw, drop), brackets(jaw, 5.56), .066, .066, 0x626359)
        b.beam(brackets(jaw, 6.28), brackets(contact, 6.28), .058, .058, hardware)
        if (truss && side > 0) b.at(s, -2.1, 7.84, 9.65, .15, .23, 0x625753)
      } else {
        b.beam(brackets(post, 6.26), brackets(jaw, 6.26), .077, .077, 0x727672)
        b.beam(brackets(post, 4.68), brackets(jaw, 6.26), .066, .066, 0x676b67)
        b.beam(brackets(jaw, 6.26), brackets(jaw, 5.56), .052, .052, hardware)
        // Ribbed ceramic insulators isolate both cantilever rods.
        for (let k = 0; k < 5; k++) {
          const x = post - side * (.41 + .064 * k)
          detail.at(s, x, 6.26, .034, .164, .164, 0xa7b8aa)
          detail.at(s, x, 4.68 + 1.58 * (x - post) / (jaw - post), .036, .153, .153, 0x809781)
        }
      }
      b.beam(brackets(jaw, 5.56), brackets(contact, 5.2), .034, .034, 0x3c4143)
      detail.post(s, contact, 6.28, .105, .123, 0x39423d)
      // Wire zigzags to distribute pantograph wear. Messenger droop on each span.
      const next = j + pitch + (crossings.some(c => Math.abs(c - j - pitch) < 5) ? 6 : 0)
      const wire = (t, high) => point(s + (next - s) * t, track + stripe * (1 - 2 * t),
        high ? 6.28 - 2.06 * t * (1 - t) : 5.2)
      for (let k = 0; k < 6; k++) {
        for (const high of [true, false]) b.cable(wire(k / 6, high), wire((k + 1) / 6, high), .021)
        if (k) b.cable(wire(k / 6, false), wire(k / 6, true), .014)
      }
    }
  }
}

function signal(m, s) {
  const b = new Works(m, 'Block signal')
  const x = 2.17
  b.at(s, x, .01, .59, 1, .61, 0x9f9b8c, m.cast)
  b.post(s, x, 2, .17, 3.78, 0x818382)
  b.at(s, x, 3.51, .57, 1.31, .225, 0x1c2021)
  b.at(s - .121, x, 3.51, .513, 1.255, .023, 0x131516)
  for (const dx of [-.18, .18]) b.at(s + .39, x + dx, 1.89, .04, 4.38, .05, 0x666967)
  for (let i = 0; i < 15; i++) b.at(s + .39, x, i * .27, .39, .032, .04, 0x72736e)
  b.at(s - .104, x, 2.51, .391, .32, .036, 0xfffef5)
  const number = sign(m, 'signal' + s, 156, 126, (ctx, text) => {
    ctx.fillStyle = '#eceadf'
    ctx.fillRect(0, 0, 156, 126)
    text(String(20 + signals.indexOf(s) * 2) + 'A', 78, 64, 76)
  })
  b.board(s - .136, x, 2.51, .385, .316, number)
  const lens = new T.Mesh(new T.CircleGeometry(.126, 20), new T.MeshBasicMaterial({ toneMapped: false }))
  lens.rotation.y = yaw(s)
  b.group.add(lens)
  const bloom = halo(m, b.group, point(s, x, 3.51), 0x00ff99, 1.29, .92)
  const colors = { green: 0x26ff91, yellow: 0xffca35, red: 0xff2619 }
  const pos = { green: 3.91, yellow: 3.51, red: 3.11 }
  for (const y of Object.values(pos)) {
    b.at(s - .31, x, y + .154, .369, .034, .36, 0x171b1a)
    b.at(s - .18, x, y, .298, .298, .09, 0x2b3031)
  }
  const group = b.finish()
  let last
  return { group, update(time, player, opposing, signalAt) {
    const state = signalAt(s)
    if (last === state) return
    lens.material.color.set(colors[state])
    lens.position.copy(point(s - .234, x, pos[state]))
    bloom.position.copy(point(s - .4, x, pos[state]))
    bloom.material.color.copy(lens.material.color)
    last = state
  } }
}

export function createRail(scene) {
  const m = materials()
  const sectors = new Map()
  const features = []
  function add(start, end, item) {
    scene.add(item.group)
    item.group.visible = false
    features.push({ start, end, ...item })
  }
  stations.forEach((stop, i) => add(stop.s - 137, stop.s + 24, station(m, stop, i)))
  crossings.forEach(s => add(s - 10, s + 10, crossing(m, s)))
  signals.forEach(s => add(s, s, signal(m, s)))
  tunnels.forEach(([a, z], i) => add(a, z, tunnel(m, a, z, i)))
  bridges.forEach(([a, z, kind]) => add(a, z, bridge(m, a, z, kind)))

  function update(s, time, opposingS, signalAt, quality = 1) {
    const range = [400, 610, 850][quality]
    for (const feature of features) {
      feature.group.visible = s > feature.start - range && s < feature.end + range * .75
      if (feature.group.visible && feature.update) feature.update(time, s, opposingS, signalAt)
    }
    const home = Math.floor(s / cell)
    const first = home - Math.ceil(range * .68 / cell)
    const last = home + Math.ceil(range / cell)
    const tieRange = [140, 215, 275][quality]
    const clipRange = [0, 34, 64][quality]
    for (let i = first; i <= last; i++) {
      if (!sectors.has(i)) {
        const b = new Works(m, 'Running line ' + i)
        const detail = new Works(m, 'Line fittings ' + i)
        roadbed(b, i * cell, (i + 1) * cell)
        electrification(b, detail, i * cell, (i + 1) * cell)
        lineSigns(b, i * cell, (i + 1) * cell)
        sideDrain(b, detail, i * cell, (i + 1) * cell)
        const track = b.finish()
        const fittings = detail.finish()
        track.userData.streamsChildren = true
        track.add(fittings)
        scene.add(track)
        sectors.set(i, { track, fittings, clips: [] })
      }
      const section = sectors.get(i)
      const depth = Math.abs(s - (i + .5) * cell) - cell / 2
      section.fittings.visible = depth < tieRange * .75
      if (depth < tieRange && !section.ties) {
        section.ties = sleepers(m, cell * i, cell * (i + 1))
        section.track.add(section.ties)
      }
      if (section.ties) section.ties.visible = depth < tieRange
      // Clip heads resolve at much shorter distances than the sleepers.
      // Chunk them by individual overhead spans to avoid drawing hidden hardware.
      for (let k = 0; k < cell / pitch; k++) {
        const start = cell * i + pitch * k
        const show = clipRange > 0 && s > start - clipRange && s < start + pitch + clipRange
        if (show && !section.clips[k]) {
          section.clips[k] = sleepers(m, start, start + pitch, true)
          section.track.add(section.clips[k])
        }
        if (section.clips[k]) section.clips[k].visible = show
      }
    }
    for (const [i, section] of sectors) {
      if (i < first || i > last) {
        recycle(section.track)
        sectors.delete(i)
      }
    }
  }
  return { update, materials: m }
}
