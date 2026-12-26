import * as T from 'three'
import { PI, tau, rng, vec, paint, Surface } from './bank-geometry.js'
import { village } from './bank-town.js'
import { createCourts } from './bank-sports.js'

const metal = 0x8a9290
const concrete = 0xbbb7a9

function parkLamp() {
  const s = new Surface()
  s.block(0, .15, 0, .38, .3, .38, concrete, true)
  s.tube([vec(0, .25, 0), vec(0, .41, 0), vec(0, 1.09, 0), vec(0, 1.15, 0)],
    [.17, .114, .114, .087], 0x586465, 10)
  for (let i = 0; i < 3; i++) {
    s.tube([vec(0, .42 + i * .24, 0), vec(0, .53 + i * .24, 0)], .118, 0xfaa820, 10)
  }
  s.tube([vec(0, 1, 0), vec(0, 5.8, 0), vec(-.08, 6.28, 0), vec(-.39, 6.66, 0),
    vec(-.89, 6.86, 0), vec(-1.66, 6.95, 0)], [.09, .064, .061, .058, .049, .042], metal, 8)
  s.tube([vec(0, 6.06, 0), vec(-1.26, 6.91, 0)], .025, metal)
  s.block(-1.94, 6.93, 0, .65, .134, .27, 0x4e5555)
  s.block(-1.94, 6.86, 0, .58, .052, .23, 0xf9fcfe)
  return s.geometry()
}

function dikeSurface() {
  const r = rng(493)
  return paint(512, 512, ctx => {
    ctx.fillStyle = '#cecbbd'
    ctx.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 23000; i++) {
      ctx.fillStyle = r() < .5 ? '#2e2b1b28' : '#fffef342'
      ctx.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 6)
    }
    for (let i = 0; i < 168; i++) {
      const top = Math.floor(r() * 4) * 128
      const fade = ctx.createLinearGradient(0, top, 0, top + 25 + 128 * r())
      fade.addColorStop(0, '#47381e32')
      fade.addColorStop(1, '#53612800')
      ctx.fillStyle = fade
      ctx.fillRect(512 * r(), top, 19 * r(), 128)
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#666355'
      ctx.fillRect(0, i * 128, 512, 2)
      if (!(i % 2)) ctx.fillRect(i * 128, 0, 2, 512)
      ctx.fillStyle = '#e9e3cc'
      ctx.fillRect(0, i * 128 + 2, 512, 1)
      for (let j = 0; j < 8; j++) {
        ctx.fillStyle = '#615f51'
        ctx.beginPath()
        ctx.arc(32 + j * 64, i * 128 + 64, 2.8, 0, tau)
        ctx.fill()
      }
    }
    const stain = ctx.createLinearGradient(0, 428, 0, 512)
    stain.addColorStop(0, '#37261900')
    stain.addColorStop(1, '#292a11b5')
    ctx.fillStyle = stain
    ctx.fillRect(0, 428, 512, 84)
  }, true)
}

function floodwall() {
  const wall = new Surface(), coping = new Surface(), ramp = new Surface()
  wall.quad(vec(38, 0, -32), vec(38, 0, 32), vec(43, 6.6, 32), vec(43, 6.6, -32),
    0xd8d8d3, 8)
  wall.quad(vec(48, 0, 32), vec(48, 0, -32), vec(48, 6.6, -32), vec(48, 6.6, 32),
    0xc3c3bf, 8)
  wall.quad(vec(38, 0, 32), vec(48, 0, 32), vec(48, 6.6, 32), vec(43, 6.6, 32), 0xd8d8d3)
  wall.quad(vec(48, 0, -32), vec(38, 0, -32), vec(43, 6.6, -32), vec(48, 6.6, -32), 0xd8d8d3)
  coping.block(45.45, 6.54, 0, 5.1, .18, 64, concrete, true)
  coping.block(43.05, 6.78, 0, .36, .34, 64, 0xdad4c2, true)
  for (let j = 0; j < 2; j++) coping.block(43, 7.2 + .52 * j, 0, .092, .092, 64, metal)
  for (let j = 0; j < 16; j++) coping.block(43, 7.29, j * 4 - 31.9, .095, .87, .095, metal, true)
  // Parallel climb up the embankment with support ribs and safety rails.
  const deck = (x, t, dy = 0) => vec(34 + x + 7 * t * t, 6.68 * t + dy, 28 - 56 * t)
  for (let j = 0; j < 14; j++) {
    const a = j / 14, b = (j + 1) / 14
    ramp.quad(deck(0, a), deck(4, a), deck(4, b), deck(0, b), 0xb2a791)
    ramp.quad(deck(0, a, -.38), deck(0, a), deck(0, b), deck(0, b, -.38), concrete)
    for (const x of [.05, 3.95]) {
      ramp.tube([deck(x, a), deck(x, a, 1.08)], .041, metal)
      ramp.tube([deck(x, a, 1.08), deck(x, b, 1.08)], .046, metal)
      ramp.tube([deck(x, a, .5), deck(x, b, .5)], .036, metal)
    }
    if (j && j % 2) {
      const p = deck(1.71, a)
      ramp.block(p.x, p.y / 2, p.z, 1.41, p.y, 1.18, concrete)
    }
  }
  return [wall.geometry(), coping.geometry(), ramp.geometry()]
}

// Four bays by four storeys. Exterior compressors, sliding screens, laundry
// shades and railings break the repetition of the distant apartment blocks.
function facade() {
  const r = rng(85912)
  return paint(512, 512, g => {
    g.fillStyle = '#cec5b8'
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      g.save()
      g.translate(i * 128, j * 128)
      const balcony = i === 1 || i === 2
      g.fillStyle = '#b1a89c'
      g.fillRect(6, 5, 117, 122)
      g.fillStyle = '#655d53'
      g.fillRect(13, 12, 105, balcony ? 112 : 84)
      g.fillStyle = '#383c3d'
      g.fillRect(13, 17, 105, balcony ? 107 : 77)
      for (let k = 0; k < 3; k++) {
        const tint = ['#657886', '#3b525c', '#536677', '#adc2c6', '#bbb6a9'][Math.floor(r() * 5)]
        g.fillStyle = tint
        g.fillRect(16 + k * 34, 20, 31, balcony ? 96 : 70)
        g.fillStyle = '#1d1c1f4a'
        g.fillRect(16 + k * 34, 18, 31, 13)
      }
      if (balcony) {
        g.fillStyle = '#7b7264'
        g.fillRect(5, 108, 118, 18)
        g.fillStyle = '#cabfaa'
        g.fillRect(3, 75, 122, 5)
        g.fillRect(0, 118, 128, 9)
        for (let k = 0; k < 11; k++) g.fillRect(7 + k * 11, 80, 2, 29)
      } else if (r() > .25) {
        g.fillStyle = '#f4f1dd'
        g.fillRect(80, 79, 42, 31)
        g.fillStyle = '#988e84'
        g.beginPath()
        g.arc(97, 94, 12, 0, tau)
        g.fill()
      }
      g.restore()
    }
  }, true)
}

function housing(floors) {
  const h = 3.2 * floors, halfWidth = 9
  const shell = new Surface(), details = new Surface()
  shell.quad(vec(-halfWidth, 0, -10), vec(-halfWidth, 0, 10),
    vec(-halfWidth, h, 10), vec(-halfWidth, h, -10), 0xffffff, 1.5, floors / 4)
  shell.quad(vec(halfWidth, 0, 10), vec(halfWidth, 0, -10),
    vec(halfWidth, h, -10), vec(halfWidth, h, 10), 0xffffff, 1.5, floors / 4)
  shell.quad(vec(-9, 0, 10), vec(9, 0, 10), vec(9, h, 10), vec(-9, h, 10), 0xffffff, 1.25, floors / 4)
  shell.quad(vec(9, 0, -10), vec(-9, 0, -10), vec(-9, h, -10), vec(9, h, -10), 0xffffff, 1.25, floors / 4)
  const tint = [0xa39286, 0xbab1a7, 0x95827a][floors / 6 - 1]
  for (const x of [-8.84, 8.84]) {
    for (const z of [-9.75, 9.75]) details.block(x, h / 2, z, 1.25, h, 1.42, tint, true)
  }
  for (let i = 2; i < floors; i += 2) details.block(0, i * 3.2, 0, 18.7, .34, 20.7, tint)
  details.block(0, h + .24, 0, 19.4, .67, 21.4, 0xdbd3c7)
  details.block(3, h + 2.46, 1, 5, 4.5, 8, tint, true)
  details.block(3, h + 4.73, 1, 5.6, .49, 8.66, 0xddd4bf, true)
  for (const z of [-4, 3]) {
    details.tube([vec(-4, h + .57, z), vec(-4, h + 3.3, z), vec(-4, h + 3.68, z)],
      [1.31, 1.31, .07], 0xb1bbb9, 10)
  }
  return [shell.geometry(), details.geometry()]
}

export function createPark(pool, spot) {
  const solid = new T.MeshLambertMaterial({ vertexColors: true })
  const lamp = pool(parkLamp(), solid, 26, true)
  const [wall, coping, ramp] = floodwall()
  const dike = pool(wall, new T.MeshLambertMaterial({ map: dikeSurface(), vertexColors: true }), 20)
  const rail = pool(coping, solid, 20)
  const climb = pool(ramp, solid, 5)
  const windows = new T.MeshLambertMaterial({ map: facade(), vertexColors: true })
  const apartments = [6, 12, 18].map(floors => {
    const [faces, trim] = housing(floors)
    return [pool(faces, windows, 54), pool(trim, solid, 54)]
  })
  const courts = createCourts(pool, solid)
  const placeTown = village(pool, solid)
  return {
    lamp,
    place(index, span, r, open, stamp) {
      const z = -(index + .5) * span
      const { promenade, gazebo, township } = placeTown(index, z, open, stamp, spot)
      // Concrete only along the first section of the urban right bank.
      // Broad planted slopes replace the wall on the upstream stretches.
      const wallHere = index <= 10 || (index >= 23 && index < 36)
      if (wallHere) {
        stamp(710, dike, 0, 0, z)
        stamp(670, rail, 0, 0, z)
        if ([3, 8, 24, 32].includes(index) && open(37, z, 28, 8)) stamp(500, climb, 0, 0, z)
      }

      // Apartments are clustered around arterial roads, with open gardens
      // between blocks and a clear view of the financial district at the bend.
      const urban = -z < 2290
      if (urban || township) {
        const blocks = urban ? [79, 127, 167] : [54]
        for (const x of blocks) {
          const rotation = .18 * Math.sin(index * .25 + x)
          const density = x === 79 && z > -1260 && z < -385 ? .19 : .74
          for (const offset of [-15, 16]) {
            const zz = z + offset + (r() - .5) * 4
            const xx = x + (r() - .5) * 9
            if (r() > density || !open(xx, zz, 14, 63)) continue
            const kind = urban ? Math.floor(r() * (x === 79 ? 2 : 3)) : 0
            const height = urban ? .71 + .51 * r() : .57 + .36 * r()
            const width = .73 + .55 * r()
            for (const a of apartments[kind]) stamp(735, a, xx, -.21, zz, rotation, width, height, .94)
            stamp(510, spot, xx - 6, .023, zz + 2, rotation, 46, 1, 38)
          }
        }
      }
      const kind = index === 1 ? 'basketball' : index === 3 ? 'baseball' : ''
      const reserved = (x, zz, radius) => {
        if (promenade && Math.abs(x + 18.5) < radius + 2) return true
        if (gazebo && Math.hypot(x - 19, zz - z) < radius + 5) return true
        if (township && x > (index < 181 ? 20 : 11) - radius) return true
        if (wallHere && x > 35 - radius) return true
        return false
      }
      if (!kind) return reserved
      const x = kind === 'basketball' ? 17.5 : 22.1
      const w = kind === 'basketball' ? 9.4 : 15
      for (let j = -24; j <= 24; j += 8) if (!open(x, z + j, w, 12)) return reserved
      for (const a of courts[kind]) stamp(395, a, x, 0, z)
      return (px, pz, radius) => reserved(px, pz, radius) ||
        (Math.abs(pz - z) < 28 + radius && Math.abs(px - x) < w + radius)
    }
  }
}
