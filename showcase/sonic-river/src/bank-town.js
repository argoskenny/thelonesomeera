import * as T from 'three'
import { PI, paint, rng, Surface, vec } from './bank-geometry.js'

const cream = 0xdbcdb1
const red = 0xb14f37
const brick = 0x914230
const timber = 0x684435

function shophouse(type) {
  const frame = new Surface()
  const store = new Surface()
  const roof = [red, 0x5c6d69, 0xb46445][type]
  const shade = [0xb4391e, 0x286855, 0xe3af52][type]
  const h = type === 1 ? 8.74 : 7.92
  const wall = [0xb78465, 0xd7c29a, 0x9e5642][type]
  const lintel = 3.49
  frame.block(0, h * .5, -1, 7.58, h, 8.72, wall, true)
  frame.block(0, (h + lintel) * .5, 4.14, 7.56, h - lintel, 1.56, wall)
  const face = (height, z, width, top, color) => frame.quad(
    vec(-width, height, z), vec(width, height, z), vec(width, top, z), vec(-width, top, z), color)
  face(.04, 3.38, 3.64, lintel, 0x5b524a)
  for (const x of [-3.4, 3.4]) {
    frame.block(x, 1.77, 4.83, .49, 3.54, .45, brick, true)
    frame.block(x, .43, 4.83, .57, .86, .51, 0x877967, true)
    frame.block(x, 3.23, 4.76, .78, .51, .73, cream)
  }
  for (const x of [-2.22, 0, 2.22]) {
    const pane = type === 1 ? 0x38635a : 0x375566
    frame.block(x, 5.88, 4.96, 1.64, 2.33, .13, cream)
    frame.block(x, 5.88, 5.04, 1.38, 2.09, .05, pane)
    frame.block(x, 5.88, 5.08, .082, 2.1, .04, timber)
    frame.block(x, 6.25, 5.08, 1.44, .082, .04, timber)
    frame.block(x, 7.14, 5.09, 1.79, .125, .34, cream)
  }
  frame.block(0, 4.4, 5, 7.48, .19, .38, cream)
  frame.block(0, h, 4.93, 7.83, .31, .55, cream)
  frame.block(0, h + .29, 4.9, 7.82, .16, .65, roof)
  const rise = type === 2 ? 1.94 : 1.53
  frame.block(0, h + .09, 0, 7.62, .42, 10.74, wall)
  for (const dir of [-1, 1]) {
    const eave = dir * 5.6
    const edge = dir * 3.82
    frame.quad(vec(edge, h, dir * 5.38), vec(edge, h, -dir * 5.38),
      vec(edge, h + rise, -.11 * dir), vec(edge, h + rise, .11 * dir), wall)
    for (const j of [-1, 1]) {
      frame.tube([vec(edge, h + .19, j * 5.58), vec(edge, h + rise, 0)], .14, brick)
    }
    frame.quad(vec(-dir * 3.96, h + .27, eave), vec(dir * 3.96, h + .27, eave),
      vec(dir * 3.96, h + rise, 0), vec(-dir * 3.96, h + rise, 0), roof)
    frame.block(0, h + .27, eave, 7.91, .22, .23, brick)
  }
  frame.tube([vec(-4.03, h + rise, 0), vec(4.03, h + rise, 0)], .17, brick)
  frame.quad(vec(-3.12, 2.53, 6.18), vec(3.12, 2.53, 6.18),
    vec(3.12, 3.31, 4.82), vec(-3.12, 3.31, 4.82), shade)
  frame.quad(vec(-3.12, 3.31, 4.82), vec(3.12, 3.31, 4.82),
    vec(3.12, 2.53, 6.18), vec(-3.12, 2.53, 6.18), shade)
  face(2.32, 6.18, 3.12, 2.53, shade)
  for (const x of [-2.63, 2.63]) {
    frame.tube([vec(x, 2.41, 5.87), vec(x, 2.36, 5.87),
      vec(x, 1.99, 5.87), vec(x, 1.91, 5.87)], [.14, .21, .21, .11], 0xec3826, 8)
    frame.block(x, 1.9, 5.87, .21, .094, .21, 0xd9a545)
  }
  const sign = paint(512, 384, (c, w) => {
    const random = rng(14584 + type)
    c.fillStyle = ['#852c1e', '#1e493e', '#283651'][type]
    c.fillRect(0, 0, w, 96)
    c.strokeStyle = '#efc787'
    c.lineWidth = 3
    c.strokeRect(6, 6, w - 12, 84)
    c.fillStyle = '#fff4c3'
    c.font = 'bold 62px "Noto Serif TC", serif'
    c.textAlign = 'center'
    c.fillText(['淡 水 魚 丸', '老 街 茶 行', '河 畔 冰 室'][type], w / 2, 69)
    c.fillStyle = '#584331'
    c.fillRect(0, 96, w, 288)
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k === 2 ? '#26262a' : '#40454a'
      c.fillRect(k * 128 + 6, 104, 116, 270)
      c.fillStyle = '#eeb767'
      c.fillRect(k * 128 + 14, 139, 100, 6)
      if (k === 2) continue
      for (let row = 0; row < 4; row++) {
        const base = 206 + 36 * row
        for (let i = 0; i < 7; i++) {
          const length = random() * 19 + 11
          c.fillStyle = ['#987d52', '#8d5045', '#b8a384', '#a9a992'][Math.floor(random() * 4)]
          c.fillRect(k * 128 + 12 + i * 14, base - length, 11, length)
        }
        c.fillStyle = '#443423'
        c.fillRect(k * 128 + 6, base, 116, 5)
      }
    }
  })
  store.quad(vec(-2.59, 3.37, 5.14), vec(2.59, 3.37, 5.14),
    vec(2.59, 4.34, 5.14), vec(-2.59, 4.34, 5.14), 0xffffff)
  store.quad(vec(-3.3, .09, 3.44), vec(3.3, .09, 3.44),
    vec(3.3, 3.25, 3.44), vec(-3.3, 3.25, 3.44), 0xffffff)
  store.uvs = [0, .75, 1, .75, 1, 1, 0, 1, 0, 0, 1, 0, 1, .746, 0, .746]
  return { frame: frame.geometry(), store: store.geometry(), sign }
}

function bench() {
  const s = new Surface()
  for (let j = 0; j < 5; j++) {
    s.block(0, .45, j * .106 - .21, 1.98, .068, .087, 0x916849)
  }
  for (const x of [-.73, .73]) {
    s.block(x, .19, 0, .12, .44, .47, 0x465459)
    s.tube([vec(x, .27, -.16), vec(x, .96, -.34)], .049, 0x39484d)
  }
  for (let j = 0; j < 3; j++) s.block(0, .65 + j * .12, -.21 - j * .039, 1.99, .104, .052, 0x956247)
  return s.geometry()
}

function path() {
  const s = new Surface()
  s.block(0, .061, 0, 3.68, .12, 64, 0xb4ac99, true)
  for (const side of [-1, 1]) s.block(side * 1.86, .073, 0, .18, .14, 64, 0xd2c7ad, true)
  for (let j = 0; j < 16; j++) {
    const z = j * 4 - 31.98
    s.block(0, .123, z, 3.58, .01, .049, 0x847b6f, true)
    s.block(-1.77, .6, z, .105, 1.16, .115, 0x5b655c)
  }
  for (const h of [.69, 1.14]) s.block(-1.77, h, 0, .09, .08, 64, 0x768177)
  return s.geometry()
}

function shelter() {
  const s = new Surface()
  const slate = 0x475f63
  s.block(0, .095, 0, 7.5, .19, 5.2, 0xb8ae9d, true)
  for (const x of [-3.16, 3.16]) for (const z of [-1.94, 1.94]) {
    s.tube([vec(x, .14, z), vec(x, 3.19, z)], .15, brick, 9)
    s.block(x, .44, z, .44, .61, .44, 0x888574, true)
    s.block(x, 2.96, z, .63, .29, .63, red)
  }
  for (const side of [-1, 1]) {
    s.block(0, 3.12, side * 1.94, 7.44, .22, .19, timber)
    s.block(3.16 * side, 3.12, 0, .24, .22, 4.87, timber)
    s.block(0, .55, side * 2, 6, .17, .53, 0x8b7061)
    s.block(0, .39, side * 2, 5.84, .39, .34, 0x715952)
    const a = vec(-side * 4.26, 3.26, 3.22 * side)
    const b = vec(side * 4.26, 3.26, 3.22 * side)
    const c = vec(1.71 * side, 4.72, 0)
    const d = vec(-1.71 * side, 4.72, 0)
    s.quad(a, b, c, d, slate)
    s.quad(d, c, b, a, timber)
    s.tube([a, b], .102, slate)
    s.tube([b, c], .11, slate)
    s.quad(b, vec(side * 4.26, 3.26, -3.22 * side), c, c, slate)
    s.tube([b, vec(side * 4.57, 3.39, side * 3.57), vec(side * 4.69, 3.83, side * 3.68)], [.16,.11,.04], slate)
  }
  s.block(0, 4.79, 0, 3.6, .178, .22, slate)
  return s.geometry()
}

export function village(pool, solid) {
  const shops = [0, 1, 2].map(i => {
    const { frame, store, sign } = shophouse(i)
    return [pool(frame, solid, 40, true), pool(store, new T.MeshBasicMaterial({ map: sign }), 40)]
  })
  const paving = new Surface()
  paving.block(0, .068, 0, 9.8, .136, 64, 0xa49e92, true)
  paving.block(-4.87, .083, 0, .16, .165, 64, 0xbdb9ac, true)
  for (let k = 0; k < 32; k++) paving.block(0, .138, k * 2 - 31.98, 9.6, .006, .036, 0x72716d, true)
  const arcade = pool(paving.geometry(), solid, 13)
  const walk = pool(path(), solid, 12, true)
  const seat = pool(bench(), solid, 12, true)
  const pavilion = pool(shelter(), solid, 10, true)
  return function place(index, z, open, stamp, spot) {
    const r = rng(index * 8191 + 7784)
    const promenade = (index >= -1 && index <= 6) || (index >= 26 && index <= 30)
      || (index >= 180 && index <= 184) || (index >= 191 && index <= 196)
    if (promenade) {
      stamp(322, walk, -18.5, 0, z)
      const zz = z + r() * 30 - 15
      if (open(-14.64, zz, 1.55, 2)) {
        stamp(133, seat, -14.64, 0, zz, -PI / 2)
        stamp(133, spot, -14.64, .03, zz, 0, 1.76, 1, 3.46)
      }
    }
    const gazebo = [6, 22, 43, 66, 99, 115].includes(index) && open(19, z, 6, 5.1)
    if (gazebo) {
      stamp(380, pavilion, 19, 0, z, -PI / 2)
      stamp(375, spot, 17.4, .036, z + 1.4, .32, 12, 1, 13)
    }
    // Gaps between the three old-street clusters open views of the foothills.
    const township = (index >= 160 && index < 166) || (index >= 171 && index < 181) ||
      (index >= 184 && index < 188) || (index >= 190 && index < 198)
    if (township) {
      const front = index < 181 ? 30 : 21
      stamp(329, arcade, front - 5, 0, z)
      for (let k = 0; k < 7; k++) {
        const zz = z + (k - 3) * 8.6
        const x = front + r() * 2.2
        if (r() < .16 || !open(x, zz, 6, 13)) continue
        const size = .83 + r() * .41
        for (const m of shops[Math.floor(r() * 3)]) stamp(321, m, x, 0, zz, -PI / 2, 1, size, 1)
        stamp(322, spot, x - 4.6, .148, zz + 1.9, .17, 23, 1, 15)
      }
    }
    return { gazebo, promenade, township }
  }
}
