import * as T from 'three'
import { point, spanCount } from './route.js'
import { Works, sign } from './rail-parts.js'

const axis = -2.1
const haunch = 2.3
const radius = 5.2
const segments = 32

function mouth(b, s, dir, name, length) {
  const m = b.m
  const face = (distance, a, z, c, d, shade, u = 1, v = 1, offset = 0) => {
    const p = ([x, y]) => point(s - dir * distance, axis + x, y)
    const ends = dir > 0 ? [p(a),p(z),p(c),p(d)] : [p(z),p(a),p(d),p(c)]
    b.face(m.slab, ...ends, shade, u, v, offset)
  }
  const curve = (i, r) => [r * Math.cos(i / segments * Math.PI), haunch + r * Math.sin(i / segments * Math.PI)]
  for (let i = 0; i < segments; i++) {
    const [x1, y1] = curve(i, 5.89)
    const [x2, y2] = curve(i + 1, 5.89)
    face(.024, [x1, y1], [x1, 11.5], [x2, 11.5], [x2, y2], 0xc0beba, (11.5 - y1) / 3.4, (x1 - x2) / 3.4, -x1 / 3.4)
    for (const [r, z, offset, color] of [
      [radius, 5.31, .065, 0x6b655d], [5.31, 5.39, .072, 0xb79d67],
      [5.39, 5.79, .08, i % 2 ? 0xe4e0d5 : 0xf2f0e5], [5.79, 5.89, .069, 0x66635f]
    ]) face(offset, curve(i, r), curve(i, z), curve(i + 1, z), curve(i + 1, r), color, .24, .34)
  }
  b.at(s + .85 * dir, axis, 11.47, 19.25, .39, 2.31, 0xf8f6ee, m.cast)
  b.at(s + .85 * dir, axis, 11.19, 18.96, .148, 1.83, 0x79756f)
  for (const side of [-1, 1]) {
    const outerEdge = axis + side * 7.645
    b.at(s + dir * 1.12, outerEdge, 5.12, 3.51, 12.75, 2.24, 0xc5c3bb, m.cast)
    b.at(s + dir * 1.05, axis + side * 5.545, .65, .69, 3.31, 2.1, 0xeae7df, m.cast)
    for (let i = 0; i < 7; i++) {
      const dx = 5.66 + .495 * i
      b.at(s + dir * .61, axis + side * dx, 10.08 + .14 * (i % 2), .36, 2.35, 1.23, 0xb6b4a7, m.cast)
    }
    for (let i = 0; i < 2; i++) {
      const x = axis + side * (6.12 + i * 2.78)
      b.at(s - dir * .19, x, 5.23, .49, 11.88, .52, 0xe9e4d9, m.cast)
      b.at(s - dir * .24, x, 10.8, .79, .36, .53, 0xd8d6cd, m.cast)
    }
    for (let i = 0; i < 6; i++) {
      const x = axis + side * (8.98 + i * .44)
      const y = 9.4 - 1.48 * i
      b.at(s - dir * (.68 + i * 1.12), x, (y - 1) / 2, 1, y + 1, 1.18, 0xc1beb1, m.cast)
      b.at(s - dir * (.68 + i * 1.12), x, y, 1.09, .18, 1.31, 0xe2dfd9, m.cast)
    }
    for (let j = 0; j < 10; j++)
      b.at(s - dir * .108, axis + side * 5.533, .205 + j * .192, .54, .196, .031, j % 2 ? 0xf0bc3b : 0x2c2d2c)
  }
  const plaque = sign(m, name, 1024, 288, (ctx, text) => {
    ctx.fillStyle = '#233735'
    ctx.fillRect(0, 0, 1024, 288)
    ctx.strokeStyle = '#c4ab76'
    ctx.lineWidth = 5
    ctx.strokeRect(12, 12, 1000, 264)
    text(name.split('').join('  '), 512, 112, 131, '#f7e6bb', 600)
    text('全長  ' + length + '  公尺', 512, 224, 43, '#ded3b7')
  })
  b.at(s - dir * .205, axis, 9.52, 4.59, 1.37, .41, 0xcac6b8, m.cast)
  b.board(s - dir * .43, axis, 9.52, 4.41, 1.241, plaque, dir > 0 ? 0 : Math.PI)
}

export function tunnel(m, a, z, i) {
  const b = new Works(m, 'Lined tunnel ' + (i + 1))
  const name = ['石屏隧道','清溪隧道','白石嶺隧道','南岬隧道'][i]
  mouth(b, a, 1, name, z - a)
  mouth(b, z, -1, name, z - a)
  const lampPool = new T.MeshBasicMaterial({
    map: m.glow, color: 0xffc577, transparent: true, opacity: .31, side: T.DoubleSide,
    depthWrite: false, blending: T.AdditiveBlending, toneMapped: false,
  })
  const arrows = [-1, 1].map(dir => sign(m, 'escape' + dir, 512, 176, (ctx, text) => {
    ctx.fillStyle = '#0e6b49'
    ctx.fillRect(0, 0, 512, 176)
    text(dir === 1 ? '緊急出口 →' : '← 緊急出口', 256, 65, 77, '#e5f5e6')
    text('EMERGENCY EXIT', 256, 136, 42, '#deebe2')
  }))
  // Horseshoe lining. Vertex tones define soot accumulation at the crown and
  // lamp spill on the curved walls even in low settings without local lights.
  const arc = Array.from({ length: segments + 1 }, (_, index) => {
    const theta = index * Math.PI / segments
    return [axis + radius * Math.cos(theta), haunch + radius * Math.sin(theta)]
  })
  for (let s = a; s < z; s += 4) {
    const next = Math.min(s + 4, z)
    b.strip(s, next, axis - radius, -.54, axis + radius, -.54, 0x4a453f, m.slab)
    const lamp = ((s - a) % 24) / 24
    const daylight = Math.max(0, 1 - Math.min(s - a, z - next) / 13)
    const wash = Math.pow(Math.cos(Math.PI * (lamp - .5)), 12)
    const tone = height => {
      const c = new T.Color(0x686665).multiplyScalar(.46 + (7.5 - height) * .06 + daylight * 2.1)
      const fill = wash * Math.max(0, 1 - Math.abs(height - 3.12) / 3.8)
      c.r += fill * .22
      c.g += fill * .169
      c.b += fill * .115
      return c
    }
    for (let k = 0; k < segments; k++) {
      const [x1,y1] = arc[k]
      const [x2,y2] = arc[k + 1]
      b.strip(s, next, x1, y1, x2, y2, tone(y1), m.slab, 5, tone(y2))
    }
    for (const side of [-1, 1]) {
      const x = axis + side * radius
      const y1 = side > 0 ? -.64 : haunch
      const y2 = side > 0 ? haunch : -.64
      b.strip(s, next, x, y1, x, y2, tone(y1), m.slab, 5, tone(y2))
      const pos = (s + next) / 2
      b.at(pos, x - side * .406, -.21, .821, .774, next - s + .04, 0xa39883, m.cast)
      for (const y of [.53, .69, 1.49, 1.54, 1.59, 2.71])
        b.cable(point(s, x - side * .16, y), point(next, x - side * .16, y), y > 1 ? .037 : .086)
      b.at(pos, x - side * .1, 1.25, .15, 1.83, .065, 0x515455)
      b.at(pos, x - side * .82, .112, .049, .081, next - s, 0xa38d4f)
      if ((s - a) % 24 !== 12) continue
      b.at(pos, x - side * .16, 3.15, .26, .28, 1.47, 0x5b6564)
      b.at(pos, x - side * .31, 3.14, .105, .15, 1.28, 0xffe3ad, m.bulb)
      const wall = (d, h) => point(pos + d, x - side * (.21 + .195 * (h - 1.6)), h)
      b.face(lampPool, wall(-4.8, 1.6), wall(4.8, 1.6), wall(4.8, 4.68), wall(-4.8, 4.68), 0xffffff)
      const ground = (d, dx) => point(pos + d, x - side * dx, .183)
      b.face(lampPool, ground(-3.62, 0), ground(3.62, 0), ground(3.62, .827), ground(-3.62, .827), 0xffffff)
      b.at(pos, x - side * .19, 1.02, .12, .47, .79, 0x683933)
      b.at(pos, x - side * .27, 1.036, .072, .057, .34, 0x9dcf9b, m.bulb)
      if ((s - a) % 96 === 12) {
        b.at(pos, x - side * .184, 2.084, .091, .489, 1.369, 0x446959)
        const towardExit = (a + z) / 2 < pos ? 1 : -1
        const forward = side > 0 ? 0 : 1
        b.board(pos, x - side * .248, 2.084, 1.316, .449, arrows[towardExit > 0 ? forward : 1 - forward],
          -side * Math.PI / 2)
      }
    }
  }
  return { group: b.finish() }
}

export function bridge(m, a, z, kind) {
  const b = new Works(m, kind === 'river' ? 'Through truss' : 'Coastal viaduct')
  const truss = kind === 'river'
  const spans = spanCount(a, z, kind)
  const bay = (z - a) / spans
  const steel = 0x8b4c40
  const lightSteel = 0xb06550
  const darkSteel = 0x653f35
  for (let n = 0; n <= spans; n++) {
    const s = a + n * bay
    // Flared capitals, bearings and circular concrete bridge piers.
    b.at(s, axis, -2.67, 8.22, 1.23, 2.89, 0xd8d6cb, m.cast)
    b.at(s, axis, -2.04, 8.47, .27, 3.08, 0xe2e1d8, m.cast)
    b.at(s, axis, -3.24, 5.92, .98, 2.57, 0xccc6b5, m.cast)
    for (const side of [-1, 1]) {
      b.at(s, axis + side * 2.45, -1.8, 1.53, .37, 1.79, 0x4d5553)
      b.post(s, axis + side * 1.51, -16.126, 2.39, 25.5, 0xfeffff, false, m.cast)
      b.at(s, axis + side * 1.51, -3.78, 2.67, .85, 2.64, 0xc0bdb4, m.cast)
    }
    if (n === spans) break
    const divisions = truss ? 6 : 4
    const step = bay / divisions
    for (let k = 0; k < divisions; k++) {
      const p = s + k * step
      const q = p + step
      const mid = (p + q) / 2
      const beam = (x1, y1, x2, y2, size, color) =>
        b.beam(point(p, axis + x1, y1), point(q, axis + x2, y2), size, size, color, m.coating)
      b.at(mid, axis, -.69, 9.41, .473, step + .14, 0xc9c5bd, m.cast)
      b.at(mid, axis, -1.25, 7.77, .82, step + .14, truss ? darkSteel : 0xcac8bf, truss ? m.coating : m.cast)
      b.at(mid, axis, -1.647, 8.04, .17, step + .15, truss ? steel : 0xbdbbb0, truss ? m.coating : m.cast)
      for (const side of [-1, 1]) {
        const wall = side * 4.475
        b.at(mid, axis + wall, -.35, .374, .48, step + .11, 0xd9d6cd, m.cast)
        for (let j = 0; j < 4; j++)
          b.at(p + j * step / 4, axis + wall, .451, .067, 1.17, .083, 0x788588)
        for (const y of [.141, .551, 1.03]) beam(wall, y, wall, y, y > 1 ? .081 : .047, 0x7c8c8e)
        if (!truss) continue
        const x = side * 4.85
        const v = axis + x
        const bottom = -.61
        const top = 7.84
        beam(x, top, x, top, .447, steel)
        beam(x, bottom, x, bottom, .433, steel)
        b.at(p, v, 3.6, .365, 8.66, .328, steel, m.coating)
        b.at(p, v - side * .181, 3.6, .057, 8.64, .445, lightSteel, m.coating)
        beam(x, k % 2 ? bottom : top, x, k % 2 ? top : bottom, .327, steel)
        beam(x, top, -x, top, .147, darkSteel)
        for (const y of [bottom, top]) {
          b.at(p, v - side * .217, y, .114, .997, 1.077, lightSteel)
          for (const dz of [-.319, .319])
            b.at(p + dz, v - side * .287, y, .067, .136, .145, darkSteel)
        }
        b.beam(point(p, v, 6.25), point(p, axis + x * .64, 7.84), .219, .219, steel, m.coating)
      }
      if (truss) {
        b.at(p, axis, 7.84, 9.72, .425, .355, steel, m.coating)
        b.at(p, axis, 7.621, 9.72, .044, .481, lightSteel)
      }
    }
  }
  if (truss) {
    for (const side of [-1, 1]) {
      b.at(z, axis + side * 4.85, 3.6, .365, 8.66, .328, steel)
      b.at(z, axis + side * 4.85, 7.84, .578, .8, 1.21, lightSteel)
    }
    b.at(z, axis, 7.84, 9.72, .425, .355, steel)
  }
  return { group: b.finish() }
}
