import * as T from 'three'
import { stationHall } from './sunset-station.js'
import { paint, rng, Surface, vec } from './bank-geometry.js'

const ochre = 0xdb8032, red = 0x9a241b, darkRed = 0x59252a, gold = 0xe2b364
const stone = 0xdec9ac, pale = 0xf5e7c9, shadow = 0x79695b, jade = 0x297d71, green = 0x155552
const glass = 0x263749

// One sheet of barrel tiles, repeated at a fixed pitch across the roof hips.
export function architectureMaterials() {
  const random = rng(2341)
  const map = paint(512, 512, g => {
    for (let i = 0; i < 16; i++) {
      const x = i * 32
      const curve = g.createLinearGradient(x, 0, x + 32, 0)
      for (const [at, value] of [[0, '#bcbcbc'], [.16, '#fff'], [.35, '#aaa'], [.45, '#838383'], [.7, '#dfdfdf'], [1, '#eee']]) {
        curve.addColorStop(at, value)
      }
      g.fillStyle = curve
      g.fillRect(x, 0, 32, 512)
      for (let y = 0; y < 512; y += 32) {
        g.fillStyle = random() < .45 ? '#c5c5c51f' : '#88888819'
        g.fillRect(x, y, 32, 32)
        g.fillStyle = '#18181865'
        g.fillRect(x, y, 32, 3)
        g.fillStyle = '#ffffff69'
        g.fillRect(x, y + 3, 32, 2)
      }
    }
  }, true)
  const surface = (roughness, metalness, params = {}) => new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness, metalness, ...params
  })
  return {
    stone: surface(.84, .04), metal: surface(.39, .48), glass: surface(.23, .44),
    tile: surface(.4, .21, { map, bumpMap: map, bumpScale: .08 })
  }
}

function model() {
  return { group: new T.Group(), tile: new Surface(), stone: new Surface(), metal: new Surface(), glass: new Surface() }
}

function finish(m, materials) {
  for (const layer of ['tile', 'stone', 'glass', 'metal']) {
    if (!m[layer].faces.length) continue
    const object = new T.Mesh(m[layer].geometry(), materials[layer])
    object.receiveShadow = true
    m.group.add(object)
  }
  return m.group
}

function plaque(m, label, subtitle, x, y, z, w, h) {
  const map = paint(1536, 384, (g, width, height) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const text = [...label].join(' ')
    g.fillStyle = '#1d0e08'
    g.font = '900 242px "Noto Serif TC", "Songti TC", serif'
    g.fillText(text, width / 2 + 5, 155, width - 86)
    g.fillStyle = '#ffdf8a'
    g.fillText(text, width / 2, 149, width - 86)
    g.fillStyle = '#ffe8b9'
    g.font = '700 62px Georgia, serif'
    g.fillText(subtitle, width / 2, 323, width - 168)
  })
  const lettering = new T.Mesh(new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  lettering.position.set(x, y, z + .06)
  m.group.add(lettering)
  m.stone.block(x, y, z - .19, w + .8, h + .72, .38, 0x273839)
  const trim = gold
  for (const side of [-1, 1]) {
    m.metal.block(x, y + side * (h / 2 + .28), z, w + 1, .16, .14, trim)
    m.metal.block(x + side * (w / 2 + .34), y, z, .15, h + .7, .15, trim)
  }
}

// A swept hipped roof. Courses flare at the eave and roll up along each
// corner ridge, with separately modelled fascia, ridge caps and end ornaments.
function roof(m, x, y, z, w, d, h, colour, flare = .22, ridge = .59) {
  const glaze = new T.Color(colour).multiplyScalar(2.2)
  const cap = .09 + Math.min(.55, w * .0061)
  const span = w / 2, depth = d / 2
  m.stone.block(x, y - .91 * cap, z, w - 2 * cap, 1.83 * cap, d - 2 * cap, darkRed)
  function point(face, u, t) {
    const side = face % 2, dir = face < 2 ? 1 : -1
    const width = span * (1 - t * (1 - ridge)), length = depth * (1 - t)
    const lift = flare * h * Math.pow(Math.abs(u), 4) * (1 - t) ** 2
    const level = y + h * (.57 * t + .43 * t * t) + lift
    return vec(x + dir * width * (side ? 1 : u), level, z + dir * length * (side ? -u : 1))
  }
  for (let face = 0; face < 4; face++) {
    const length = face % 2 ? d : w, count = Math.max(8, Math.min(36, Math.ceil(length / 2)))
    const edge = []
    for (let j = 0; j <= count; j++) {
      const u = j * 2 / count - 1
      const r = point(face, u, 0)
      edge.push(r)
      if (!j) continue
      const prev = edge[j - 1]
      m.stone.quad(prev, r, r.clone().setY(r.y - 2.3 * cap), prev.clone().setY(prev.y - 2.3 * cap), darkRed)
      for (let k = 0; k < 5; k++) {
        const a = k / 5, b = (k + 1) / 5, v = u - 2 / count
        const top = point(face, v, b)
        m.tile.quad(point(face, v, a), point(face, u, a), point(face, u, b), top, glaze,
          length / count / 5.4, Math.hypot(depth, h) / 26)
        const uv = m.tile.uvs
        for (let i = uv.length - 8; i < uv.length; i += 2) {
          uv[i] += (j - 1) * length / count / 5.4
          uv[i + 1] += k * Math.hypot(depth, h) / 26
        }
      }
    }
    m.metal.tube(edge, cap * .7, glaze, 7)
    m.stone.tube(edge.map(p => p.clone().add(vec(0, -2.17 * cap, 0))), cap * .52, gold, 6)
    const hip = Array.from({ length: 8 }, (_, i) => point(face, 1, i / 7))
    const tip = hip[0].clone()
    tip.x += Math.sign(tip.x - x) * cap * 2
    tip.z += Math.sign(tip.z - z) * cap * 2
    tip.y += 2.9 * cap
    m.metal.tube([tip, ...hip], [cap * .33, ...hip.map(() => cap * 1.06)], glaze, 8)
  }
  const crest = y + h
  m.stone.block(x, crest, z, w * ridge + cap * 3, cap * 1.86, cap * 2.55, colour)
  m.metal.tube([vec(x - span * ridge - 2 * cap, crest + cap, z),
    vec(x + span * ridge + 2 * cap, crest + cap, z)], cap * .7, colour, 10)
  for (const sign of [-1, 1]) {
    const toe = vec(x + sign * (span * ridge + cap), crest, z)
    m.metal.tube([toe, toe.clone().add(vec(sign * cap, cap * 3.4, 0)),
      toe.clone().add(vec(-sign * cap * .61, cap * 4.03, 0))], [cap * 1.36, cap * .98, cap * .27], colour, 9)
  }
}

function pillar(m, x, y, z, h, r, tint = red) {
  const pt = dy => vec(x, y + dy, z)
  m.stone.tube([pt(0), pt(.8 * r), pt(1.26 * r)], [r * 1.6, r * 1.55, r], stone, 10)
  m.stone.tube([pt(r), pt(h * .69), pt(h)], [r, r * .95, r * .81], tint, 12)
  m.metal.tube([pt(h - r * 1.3), pt(h - r * 1.03)], r * 1.03, gold, 10)
  m.stone.block(x, y + h - .24 * r, z, 2.48 * r, .69 * r, 2.48 * r, green)
}

function stairs(m, x, y, z, w, run, rise, count) {
  const depth = run / count
  for (let i = 0; i < count; i++) {
    const h = rise * (i + 1) / count
    m.stone.block(x, y + h / 2, z - (i + .5) * depth, w, h, depth, i % 2 ? stone : 0xead8ba, true)
  }
  for (const side of [-1, 1]) {
    const a = vec(x + side * w / 2, y + .33, z)
    const b = vec(a.x, y + .33 + rise, z - run)
    m.stone.tube([a, b], .42, pale, 8)
    for (let j = 0; j <= 10; j++) {
      const p = a.clone().lerp(b, j / 10)
      m.stone.block(p.x, p.y + .47, p.z, .41, 1.57, .41, pale)
      m.stone.block(p.x, p.y + 1.26, p.z, .53, .21, .53, pale)
    }
    m.stone.tube([a.add(vec(0, 1.06, 0)), b.add(vec(0, 1.06, 0))], .145, pale, 6)
  }
}

export function station(materials) {
  const m = model()
  stationHall(m)
  roof(m, 0, 31.85, 0, 154.4, 90, 12.7, 0x932e1e, .145, .56)
  stairs(m, 0, .01, 46, 145, 4.8, .85, 5)
  const group = finish(m, materials)
  group.rotation.y = .49
  group.position.set(-102, 0, -186)
  return group
}

// Repeating painted brackets between the column heads and eaves.
function brackets(m, x, y, z, w, n, primary, accent) {
  m.stone.block(x, y, z, w, 1.03, 1.73, primary)
  m.stone.block(x, y + .69, z, w + 1.2, .36, 2.11, accent)
  for (let i = 0; i <= n; i++) {
    const px = x - w / 2 + w * i / n
    m.stone.block(px, y - .55, z + .34, 1.37, .63, 1.71, accent)
    m.stone.block(px, y - .17, z + .39, 2.28, .19, 2.06, primary)
    m.metal.block(px, y + .18, z + 1, .69, .54, .32, gold)
  }
}

export function grandHotel(materials) {
  const m = model(), wall = m.stone
  wall.block(0, 1, 0, 131, 2, 62, shadow, true)
  wall.block(0, 2.21, 0, 129.8, .51, 60.72, pale)
  m.glass.block(0, 30.3, 0, 105, 56, 43.25, 0x392922, true)
  // Deep balconies wrap around four sides of the guest room floors.
  for (let i = 0; i < 11; i++) {
    const y = 7.53 + i * 4.64
    wall.block(0, y - .27, 0, 111, .59, 49.5, darkRed)
    wall.block(0, y, 0, 111.67, .24, 49.93, 0xd67034)
    for (const sign of [-1, 1]) {
      for (const h of [.67, 1.49]) {
        wall.block(0, y + h, sign * 24.45, 109.7, .24, .29, red)
        wall.block(sign * 54.41, y + h, 0, .32, .24, 48.71, red)
      }
      wall.block(0, y + .41, sign * 24.47, 110, .63, .23, red)
      wall.block(sign * 54.51, y + .46, 0, .29, .8, 48.9, red)
    }
    for (let j = -19; j <= 19; j++) {
      const x = j * 2.7
      wall.block(x, y + 2.25, 21.91, .2, 4.55, .6, 0xc69b63)
      wall.block(x, y + 1.03, 24.41, .18, 1.04, .35, red)
    }
    m.metal.block(0, y + 3.39, 22, 105.1, .13, .42, gold)
    m.metal.block(0, y + 1.61, 24.41, 109, .09, .37, gold)
  }
  for (const sign of [-1, 1]) {
    for (let j = -10; j <= 10; j++) pillar(m, j * 5.4, 2.43, sign * 24.51, 56.95, .77)
    for (let j = -4; j <= 4; j++) pillar(m, sign * 54, 2.43, j * 4.9, 56.95, .74)
  }
  wall.block(0, 58.68, 0, 113, 1.81, 51, darkRed)
  wall.block(0, 59.94, 0, 115, 1.14, 52.2, red)
  brackets(m, 0, 59.84, 25.82, 112, 20, red, green)
  roof(m, 0, 61.4, 0, 128, 62, 16.6, 0xe18929, .2)
  for (const side of [-1, 1]) {
    wall.block(side * 49, 5.08, 28.39, 34, 5.33, 9, darkRed)
    roof(m, side * 49, 8.23, 28.4, 39, 13, 4.4, ochre)
    for (let i = -3; i <= 3; i++) pillar(m, side * 49 + i * 5, 2.32, 33.03, 5.86, .56)
  }
  stairs(m, 0, 0, 49, 49, 17.2, 2.52, 10)
  for (let i = -4; i <= 4; i++) pillar(m, i * 6.2, 2.36, 33.32, 13.81, .83)
  wall.block(0, 15.82, 30.57, 53, 1.53, 10.42, darkRed)
  brackets(m, 0, 15.61, 34.21, 50, 8, red, green)
  roof(m, 0, 16.75, 30.52, 57, 15.6, 7.33, ochre)
  plaque(m, '圓山大飯店', 'T H E    G R A N D    H O T E L', 0, 12.87, 36, 22.6, 5.76)
  return finish(m, materials)
}

function palaceWing(m, x, y, z, w, d, h, count, primary) {
  const wall = m.stone
  wall.block(x, y + h * .5, z, w - 2.14, h, d - 2, pale, true)
  wall.block(x, y + .44, z, w, .93, d, stone)
  const front = z + d / 2
  for (let i = 0; i < count; i++) {
    const width = (w - 5) / count
    const mid = x - (w - 5) / 2 + (i + .5) * width
    m.glass.block(mid, y + h * .53, front - .95, width * .79, h * .71, .41, primary ? glass : 0x3a4941)
    m.metal.block(mid, y + h * .53, front - .68, .18, h * .71, .18, gold)
    m.metal.block(mid, y + h * .69, front - .68, width * .81, .17, .18, green)
  }
  for (let i = 0; i <= count; i++) {
    pillar(m, x - (w - 5) / 2 + (w - 5) * i / count, y, front + .29, h, primary ? .72 : .5, primary ? red : stone)
  }
  brackets(m, x, y + h - .2, front + .18, w - 4, count, green, jade)
  for (const side of [-1, 1]) {
    wall.block(x + side * w / 2, y + h / 2, z, 1.4, h, d + .63, stone)
    for (let i = -2; i <= 2; i++) {
      m.glass.block(x + side * (w / 2 + .74), y + h * .53, z + i * d / 5.9, .14, h * .59, d / 9, 0x324d48)
    }
  }
  wall.block(x, y + h + .32, z, w + 2.17, .92, d + 2.48, green)
  roof(m, x, y + h + .96, z, w + 8.12, d + 7.44, primary ? 9.2 : 6.22, jade, .23)
}

export function palace(materials) {
  const m = model(), wall = m.stone
  wall.block(0, 3.6, 0, 212, 7.2, 71, shadow, true)
  wall.block(0, 7.34, 0, 214, .5, 72.2, pale)
  for (const side of [-1, 1]) {
    palaceWing(m, side * 76, 7.6, .6, 49, 39, 14.6, 9, false)
    palaceWing(m, side * 51, 7.6, 2, 14, 28, 10, 3, false)
    wall.block(side * 77, 25.92, -2.42, 22.8, 5.33, 17.78, green)
    palaceWing(m, side * 77, 28.49, -2.42, 23, 18, 6.45, 4, false)
    stairs(m, side * 74, 0, 68, 26, 33.5, 7.63, 28)
    m.stone.block(side * 74, 7.92, 34.2, 61.6, .58, 2.57, stone)
  }
  palaceWing(m, 0, 7.6, 0, 84, 49, 18.43, 14, true)
  wall.block(0, 29.9, -1.59, 50.8, 5.4, 31.88, green)
  palaceWing(m, 0, 32.47, -1.59, 51, 32, 10.16, 10, true)
  wall.block(0, 45.4, -2.26, 22.8, 5.91, 17.67, green)
  palaceWing(m, 0, 48.22, -2.26, 23, 18, 5.86, 4, false)
  plaque(m, '國立故宮博物院', 'N A T I O N A L    P A L A C E    M U S E U M', 0, 22.71, 26.43, 31, 5.9)
  for (let i = -1; i <= 1; i++) stairs(m, 19.8 * i, 0, 78, 18.6, 43.2, 7.65, 34)
  return finish(m, materials)
}

export function gateway(materials, museum) {
  const m = model(), stonework = museum ? pale : red, tile = museum ? jade : ochre
  for (const side of [-1, 1]) {
    for (const j of [0, 1, 2]) {
      const upper = 15.4 - j * 3.2, x = side * (10 + j * 8.6)
      for (const z of [-1.51, 1.51]) pillar(m, x, 0, z, upper, .87, stonework)
      m.stone.block(x, 1.53, 0, 2.52, 3, 5.63, stone)
      m.stone.block(x, upper - .18, 0, 3.54, .67, 5.42, green)
      if (j) {
        const mid = x - 4.3 * side
        brackets(m, mid, upper - .68, .49, 8.66, 3, green, stonework)
        roof(m, mid, upper + .43, 0, 10.79, 6.05, 2.27, tile, .27)
        m.stone.block(mid, upper - 2.63, .09, 8.67, .56, 1.27, stonework)
      }
    }
  }
  brackets(m, 0, 14.82, .61, 20.8, 7, green, stonework)
  m.stone.block(0, 12.65, 0, 20.1, 1.84, 1.07, stonework)
  roof(m, 0, 15.97, 0, 25.9, 8.76, 4.61, tile, .23)
  plaque(m, museum ? '天下為公' : '圓山大飯店', museum ? 'NATIONAL PALACE MUSEUM' : 'THE GRAND HOTEL', 0, 13.15, 1.41, 9.46, 2.66)
  return finish(m, materials)
}
