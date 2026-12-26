import * as T from 'three'
import { surface, microFinish } from './surfaces.js'
import { crossings, point, yaw, grade, random, stations } from './route.js'
import { sign, Works } from './rail-parts.js'
import { streetMaterials, frontage, parkedScooters } from './village-life.js'

// Chainage ranges of the valley floors. Each line has a lane either side of
// the railway, with intermittent ribbon development rather than a city grid.
const sections = [[-250, 375], [3580, 4450], [7840, 8550]]
const directions = [-1, 1]
const cube = new T.BoxGeometry()
const cylinder = new T.CylinderGeometry(.5, .5, 1, 16)
const gableProfile = new T.Shape([new T.Vector2(-.5, 0), new T.Vector2(0, 1), new T.Vector2(.5, 0)])
const gable = new T.ExtrudeGeometry(gableProfile, {depth: 1, bevelEnabled: false}).translate(0, 0, -.5)
const steel = 0x828989
const coal = 0x373b38
const ivory = 0xeae5cf
const tile = [0xe0d8bf, 0xc9c1ad, 0xc5c1b8, 0xc0c1ae, 0xe1ddd2, 0xc9afa0, 0xb2b6ab]
const roofing = [0x326e7b, 0x67818b, 0x735044, 0x557d64, 0x954f41, 0x4d7182]
const awning = [0x96473d, 0x4e7355, 0x426a79, 0xc18749]
const pick = (list, r) => list[Math.floor(r() * list.length)]
const nearJunction = (s, width) => crossings.some(center => Math.abs(center - s) < width)
const street = 21
const asphalt = -.376
const shops = [
  ['山海便當', '#96271d', '#fff7e6'], ['清涼冰果室', '#ecdfbd', '#106764'],
  ['東岸機車行', '#275575', '#fff6dc'], ['豐田米行', '#214f40', '#f4db84'],
  ['早安早餐店', '#e4b044', '#792516'], ['海風民宿', '#295f76', '#f3eede'],
  ['阿春雜貨店', '#b2442b', '#fcf3d8'], ['順發五金行', '#dbdec8', '#67311b'],
  ['福 安 宮', '#651810', '#ffda6a'], ['鐵路街', '#266c58', '#fffef3'],
]

// Both long storefront fascia and vertical projecting lightboxes use one atlas.
function shopSigns(m) {
  return sign(m, 'storefronts', 1024, 2048, (ctx, text) => {
    const patina = random(9425)
    shops.forEach(([name, bg, fg], i) => {
      const y = i * 128
      ctx.fillStyle = bg
      ctx.fillRect(0, y, 1024, 128)
      ctx.strokeStyle = fg
      ctx.lineWidth = 4
      ctx.strokeRect(9, y + 7, 1006, 113)
      text(name.split('').join('   '), 512, y + 66, 104, fg, 800)
      ctx.fillStyle = bg
      ctx.fillRect(i * 102, 1280, 102, 768)
      ctx.strokeRect(i * 102 + 6, 1288, 90, 748)
      const letters = name.replaceAll(' ', '')
      for (let j = 0; j < letters.length; j++) text(letters[j], i * 102 + 51, 1666 + (j - (letters.length - 1) / 2) * 129, 81, fg)
      const shade = ctx.createLinearGradient(0, y, 0, y + 128)
      shade.addColorStop(0, '#21191480')
      shade.addColorStop(.23, '#efe0c515')
      shade.addColorStop(.73, '#c7ba9912')
      shade.addColorStop(1, '#463a2680')
      ctx.fillStyle = shade
      ctx.fillRect(0, y, 1024, 128)
      ctx.fillStyle = '#30211518'
      for (let j = 0; j < 110; j++) ctx.fillRect(patina() * 1024, y + 2, 1 + patina() * 3, patina() ** 2 * 120)
    })
  })
}

function board(b, index, a, c, h, vertical = false) {
  const map = b.m.boards
  const t = new T.Vector3(0, h, 0)
  const x = vertical ? index * 102 + 3 : 4, y = vertical ? 1283 : index * 128 + 3
  const u = x / 1024, v = (x + (vertical ? 96 : 1016)) / 1024
  const low = 1 - (y + (vertical ? 762 : 122)) / 2048, high = 1 - y / 2048
  b.face(map, a, c, c.clone().add(t), a.clone().add(t), 0xffffff, v - u, high - low, low, 0xffffff, u)
}

// Each house stands on its own level pad, even when the track is banking.
// x goes away from the tracks, z follows the local road tangent.
function lot(b, detail, s, side, setback) {
  const angle = yaw(s)
  const origin = point(s, side * setback, -.462)
  const across = new T.Vector3(Math.cos(angle) * side, 0, -Math.sin(angle) * side)
  const forward = new T.Vector3(-Math.sin(angle), 0, -Math.cos(angle))
  const at = (x, y, z) => origin.clone().addScaledVector(across, x).addScaledVector(forward, z).setY(origin.y + y)
  const size = new T.Vector3(), rotation = new T.Quaternion(), euler = new T.Euler(0, 0, 0, 'YXZ')
  const box = (x, y, z, w, h, d, color, mat = b.m.paint, fine = false, roll = 0, pitch = 0, mesh = cube) => {
    rotation.setFromEuler(euler.set(pitch, angle, roll * side))
    const layer = fine ? detail : b
    layer.instance(mesh, mat, color, at(x, y, z), rotation, size.set(w, h, d), !fine)
  }
  return {at, box}
}

function house(b, detail, s, side, width, floors, shop, r) {
  const m = b.m, {paint, cast} = m
  const {at, box} = lot(b, detail, s, side, 26.6 + r() * .8)
  const slab = pick(tile, r), trim = pick(tile, r), tin = pick(roofing, r)
  const depth = 5.2 + r() * 1.42, top = floors * 3.31
  const cap = r() < .45
  const balcony = !cap && r() < .82
  const window = pick([0x3f5151, 0x304448, 0x464f54, 0x455b61], r)
  const exposed = r() < .67
  const sideWindow = frontage(b, detail, at, box, s, side, width, floors, shop, balcony)
  const wall = Math.abs(s % 3) < 2.18 ? m.cladding : m.plaster
  const weather = random(Math.floor(71917 * s) + side * 9001)
  const addition = random(Math.round(s * 234124) ^ (side * 7179))
  const shutter = pick([0x9da090, 0x91867b, 0x768887, 0x8f9390, 0x767e87], weather)
  // Concrete frame, older render and darker plinth, with a recessed front arcade.
  box(depth / 2, top / 2 - .095, 0, depth, top + .19, width, slab, wall)
  box(depth / 2, .146, 0, depth + .075, .536, width + .09, 0x88877b, cast)
  box(-.763, .068, 0, 1.62, .199, width + .031, 0xc5c1b3, cast)
  for (const k of directions) {
    box(-.139, top / 2, k * (width / 2 - .097), .317, top, .294, trim, wall)
    if (shop >= 0) box(-1.331, 1.613, k * (width / 2 - .145), .249, 3.21, .259, trim, cast)
    for (let j = 0; j < floors; j++) {
      const y = 1.769 + j * 3.31
      for (const x of [1.51, depth - 1.482]) {
        box(x, y, k * (width / 2 + .029), 1.352, 1.42, .061, window)
        sideWindow(x, y, k)
        box(x, y + .793, k * (width / 2 + .155), 1.721, .129, .391, trim, cast, true)
        box(x, y, k * (width / 2 + .073), .052, 1.422, .047, steel, paint, true)
      }
    }
  }
  for (let j = 0; j < floors; j++) {
    const y = j * 3.31
    const overhang = !j && shop >= 0 ? 1.51 : balcony ? .96 : .411
    box(-overhang / 2, y + 3.2, 0, overhang + .056, .217, width + .306, trim, cast)
    box(-overhang * .52, y + 3.067, 0, overhang, .045, width + .121, 0x76736b, paint, true)
    if (j === 0) {
      const door = width * .593
      box(-.086, 1.417, -.126 * width, .226, 2.536, door, shop >= 0 ? 0x343733 : shutter, m.coating)
      box(-.087, 1.398, width * .303, .227, 2.434, width * .184, window)
      box(-.213, 1.453, width * .303, .044, 2.443, .052, steel, paint, true)
      for (let k = 0; k < (shop >= 0 ? 4 : 13); k++)
        box(-.203, 2.555 - k * .169, -.126 * width, .044, .12, door, k < 3 || k > 10 ? 0x5d635e : shutter, paint, true)
      if (shop < 0) {
        box(-.631, 2.797, 0, 1.378, .09, width - .28, tin, m.zinc, false, .177)
        if (weather() < .57) {
          box(-.266, 1.411, -.126 * width, .088, 2.433, .117, coal, paint, true)
          box(-.312, 1.111, -.126 * width, .064, .135, .277, steel, paint, true)
        }
        continue
      }
      const colour = pick(awning, r)
      box(-1.53, 3.096, 0, .232, .959, width - .101, 0x333d39)
      board(b, shop, at(-1.661, 2.676, side * (width / 2 - .104)), at(-1.661, 2.676, -side * (width / 2 - .104)), .84)
      box(-1.133, 2.325, 0, 1.91, .081, width - .257, colour, paint, false, .17)
      box(-2.057, 2.117, 0, .092, .184, width - .259, colour)
      const stripe = shop % 3 === 0 ? .063 : .139
      for (let z = .222 - width / 2; z < width / 2 - .23; z += shop % 2 ? .46 : .817) {
        box(-1.133, 2.369, z, 1.917, .014, stripe, ivory, paint, true, .17)
      }
      const edge = .499 * width
      box(-1.858, 4.466, -edge, .821, 3.482, .248, coal)
      for (const k of directions) {
        const p = t => at(-1.858 - t * side * k * .388, 2.758, -edge + .138 * k)
        board(b, shop, p(-1), p(1), 3.418, true)
      }
      // Corrugated side shutter, produce boxes and metal counter below the shade.
      if (shop !== 2 && shop !== 5) {
        box(-.912, .703, -.23 * width, .715, 1.09, width * .325, 0x82786a, cast, true)
        box(-.944, 1.243, -.23 * width, .812, .078, width * .336, 0xadb4ad, paint, true)
      }
      for (let k = 0; k < 3; k++) box(-.981, (shop === 2 || shop === 5 ? .314 : 1.341) + .162 * k, -.31 * width, .623, .141, .528, pick(awning, r), paint, true)
    } else {
      box(-.153, y + .592, 0, .319, .115, width - .434, trim, wall)
      if (balcony) {
        box(-.897, y + .474, 0, .153, .837, width, trim, m.cladding)
        box(-.901, y + 1.128, 0, .061, .061, width, steel, paint, true)
        for (let z = .15 - width / 2; z < width / 2; z += .472)
          box(-.901, y + 1.004, z, .036, .242, .036, steel, paint, true)
      } else if (exposed) {
        // A shallow, cantilevered flower shelf with raised end returns.
        box(-.337, y + .645, 0, .394, .096, width - .349, trim, cast, true)
        for (const k of directions)
          box(-.373, y + .789, k * (width / 2 - .206), .413, .25, .072, trim, cast, true)
      }
      const x = 2.92
      box(x, y + .795, -width * .5 - .226, .968, .754, .427, 0xb5b4a5)
      box(x, y + .37, -width * .5 - .211, 1.07, .072, .539, steel, paint, true)
      for (let n = 0; n < 5; n++) box(x, y + .569 + .106 * n, -width * .5 - .451, .768, .045, .018, coal, paint, true)
    }
  }
  // Roof slab and parapet, then either a pitched sheet metal addition or
  // an exposed stainless cistern with external reinforcing hoops.
  box(depth / 2, top + .076, 0, depth + .467, .272, width + .381, trim, cast)
  if (cap) {
    const slope = .139 + .172 * weather()
    const run = depth / 2 + .442, edge = top + .845 + .97 * weather()
    const ridge = edge + run * Math.tan(slope)
    const shell = depth - .082
    const plate = ridge - shell / 2 * Math.tan(slope)
    const siding = pick([trim, 0xa3a899, 0x89a5ae, 0x799589, 0xa97c62, 0xc2bdae], addition)
    box(depth / 2, (top + plate + .157) / 2, 0, shell, plate - top - .157, width - .14, siding, m.zinc)
    box(depth / 2, plate - .026, 0, shell, ridge - plate, width - .14, trim, m.plaster, false, 0, 0, gable)
    box(depth / 2, ridge + .072, 0, .238, .112, width + .846, tin, m.zinc)
    for (const k of directions) {
      const x = depth * .5 + k * run / 2
      box(x, (edge + ridge) / 2, 0, run / Math.cos(slope) + .016, .115, width + .787, tin, m.zinc, false, -slope * k)
      box(depth * .5 + k * run, edge - .044, 0, .157, .157, width + .877, steel, paint, true)
      for (let z = -width / 2 - .343; z < width / 2 + .364; z += .816)
        box(x, (edge + ridge) / 2 + .066, z, run / Math.cos(slope), .045, .043, tin, paint, true, -slope * k)
      for (let i = 0; i < 5; i++) box(depth / 2, plate + .084 * i, k * (width / 2 - .014), 1.288 - i * .214, .047, .121, coal, paint, true)
      const z = k * width * .259
      box(-.028, plate - .414, z, .151, .56, 1.583, window)
      for (let i = -2; i <= 2; i++) box(-.126, plate - .414, z + i * .381, .058, .571, .041, steel, paint, true)
    }
  } else {
    box(.101, top + .389, 0, .261, .571, width, trim, wall)
    for (const k of directions) {
      box(depth * .5, top + .435, k * width * .491, depth, .459, .154, slab, wall)
      box(depth * .5, top + .691, k * width * .491, depth + .124, .081, .201, trim, cast, true)
    }
    box(depth - .061, top + .435, 0, .142, .459, width, slab, wall)
    if (weather() < .61) {
      // Lightweight rooftop aerial with a boom and unequal reflector rods.
      const x = depth * .85
      box(x, top + 3.14, width * .311, .041, 2.39, .041, steel, paint, true)
      box(x, top + 4.17, width * .311, .056, .051, 2.084, steel, paint, true)
      for (let k = 0; k < 7; k++)
        box(x, top + 4.216, width * .311 + k * .31 - .928, 1.316 - k * .112, .026, .029, steel, paint, true)
    }
    box(depth * .681, top + 1.095, width * .219, 2.57, 1.964, width * .39, slab, cast)
    box(depth * .681, top + 2.073, width * .219, 2.816, .158, width * .42, tin, m.zinc)
    box(depth * .681 - 1.312, top + 1.248, width * .219, .114, .81, 1.426, window)
    for (const k of [-1, 0, 1])
      box(depth * .681 - 1.38, top + 1.242, width * .219 + .692 * k, .063, .853, .052, steel, paint, true)
    if (addition() < .54) {
      const span = width * .47
      const z = width * .223
      const pitch = .14
      box(1.384, top + 2.107, z, 3.065, .095, span, tin, m.zinc, false, pitch)
      for (const k of directions) {
        box(.178, top + 1.259, z + k * span * .461, .071, 1.239, .084, steel)
        box(1.384, top + 2.014, z + k * span * .461, 3.018, .112, .071, steel, paint, true, pitch)
      }
      box(.147, top + 1.836, z, .095, .092, span, steel)
    }
    const tank = (h, radius, thick, tint, fine = false) =>
      box(1.582, top + h, -width * .242, radius, thick, radius, tint, m.tank, fine, 0, 0, cylinder)
    box(1.582, top + .251, -width * .242, 1.604, .101, 1.608, 0x95958c, cast)
    tank(1.144, 1.44, 1.772, 0xb9bcba)
    tank(2.133, .627, .174, 0x858987)
    for (let k = 0; k < 6; k++) tank(.337 + .328 * k, 1.492, .054, steel, true)
    box(.667, top + 1.416, -width * .242, .055, 2.355, .055, steel, paint, true)
    box(1.139, top + 2.57, -width * .242, .982, .061, .062, steel, paint, true)
    box(1.58, top + 2.372, -width * .242, .063, .41, .062, steel, paint, true)
    if (width > 9.7 && addition() < .38) {
      box(1.469, top + .252, -.885, 1.27, .097, 1.26, 0x98968d, cast)
      box(1.469, top + 1.016, -.885, 1.139, 1.535, 1.139, 0x9da6a6, m.tank, false, 0, 0, cylinder)
      for (let i = 0; i < 4; i++)
        box(1.469, top + .427 + i * .407, -.885, 1.194, .057, 1.194, steel, m.tank, true, 0, 0, cylinder)
    }
  }
}

function shrine(b, detail, s, side) {
  const {at, box} = lot(b, detail, s, side, 25.984)
  const m = b.m
  const red = 0x932e20, gold = 0xd8a558, terracotta = 0xab4931
  box(3.639, .275, 0, 8.037, .786, 14.483, 0xaca895, m.cast)
  box(4.615, 2.695, 0, 5.308, 4.376, 12.77, 0xcd5740, m.cast)
  box(1.89, 2.442, 0, .247, 3.725, 10.462, 0x47251b)
  const altar = z => at(1.73, .696, side * z)
  const top = new T.Vector3(0, 3.264, 0)
  b.face(m.interiors, altar(1.735), altar(-1.735), altar(-1.735).add(top),
    altar(1.735).add(top), 0xb89e7c, .239, .484, .008, 0xb89e7c, .505)
  // Granite dado, inset lattice doors, projecting painted beams and plaque.
  for (const k of directions) {
    box(4.618, 1.034, 6.421 * k, 5.564, .987, .224, 0xc2b9a2, m.cast)
    box(4.645, 3.913, 6.41 * k, 5.518, .181, .286, 0x45635a)
    for (let i = 0; i < 3; i++) {
      const x = 2.753 + i * 1.816
      box(x, 2.65, 6.451 * k, 1.434, 1.917, .164, gold)
      box(x, 2.65, 6.554 * k, 1.274, 1.752, .099, 0x4b3128)
      for (let n = 0; n < 6; n++) box(x - .555 + n * .223, 2.65, k * 6.648, .078, 1.752, .122, 0xab6141, m.paint, true)
      for (const y of [1.958, 2.671, 3.349]) box(x, y, 6.72 * k, 1.388, .063, .122, 0xaa8863, m.paint, true)
    }
    for (let i = 0; i < 5; i++) {
      box(1.654, 2.366, (1.936 + i * .697) * k, .218, 3.276, .097, 0xab6141)
      box(1.614, 1.572, (2.219 + i * .697) * k, .181, 1.412, .467, 0x8e3c2d)
      box(1.474, 1.967, (2.219 + i * .697) * k, .124, .131, .133, gold)
    }
    for (const z of [2.59, 4.718]) {
      const lantern = (h, w, height, paint) => box(.165, h, z * k, w, height, w, paint, m.paint, false, 0, 0, cylinder)
      lantern(3.68, .575, .644, 0xb92a17)
      lantern(3.68, .615, .46, 0xcc3624)
      for (const h of [3.344, 4.021]) lantern(h, .384, .101, gold)
      lantern(3.176, .078, .316, 0xc17b2c)
      lantern(4.256, .047, .435, coal)
    }
  }
  for (const y of [1.063, 1.934, 3.413, 3.804]) {
    for (const k of directions) box(1.529, y, k * 3.546, .077, .075, 3.523, gold)
  }
  for (let i = 0; i < 3; i++) box(-.417 - .259 * i, .408 - .119 * i, 0, .328, .327, 3.266, 0xb7b3a1, m.cast)
  for (const z of [-6, -3.55, -1.69, 1.69, 3.55, 6]) {
    box(.65, 2.684, z, .47, 4.22, .47, red, m.paint, false, 0, 0, cylinder)
    box(.65, .92, z, .751, .672, .751, 0x80796a, m.cast)
    for (const y of [1.256, 3.965, 4.32]) box(.65, y, z, .523, .123, .523, gold, m.paint, true, 0, 0, cylinder)
  }
  box(.598, 4.609, 0, .794, .451, 13.142, 0x36675b)
  for (const [x, y, w, length] of [[3.8, 4.733, 4.46, 7.333], [3.8, 6.253, 3.15, 5.647]]) {
    const ridge = (u, v) => at(x + w * u, y + 1.701 * (1 - Math.abs(u)) ** 2 + 1.004 * v ** 6, v * (length - 1.29 * (1 - Math.abs(u))))
    for (let i = -8; i < 8; i++) {
      const v = i / 8, end = v + .125
      for (let j = -4; j < 4; j++) {
        const a = j / 4, c = a + .25
        b.face(m.tiles, ridge(a, v), ridge(c, v), ridge(c, end), ridge(a, end), terracotta, .294, .223, i * .223)
      }
      for (const d of [-1, 0, 1]) b.beam(ridge(d, v), ridge(d, end), d ? .154 : .324, .221, d ? gold : red)
      for (let j = -4; j < 4; j++) for (let n = 0; n < 4; n++) {
        const u = v + n / 32
        detail.beam(ridge(j / 4, u), ridge((j + 1) / 4, u), .055, .075, n ? 0xb76a3a : 0xc18647)
      }
    }
    for (const k of directions) {
      b.beam(ridge(0, k), at(x, y + 3.419, k * (length - .786)), .17, .184, gold)
      for (let j = -4; j < 4; j++) b.beam(ridge(j / 4, k), ridge((j + 1) / 4, k), .176, .209, gold)
    }
  }
  box(.172, 4.441, 0, .177, 1.13, 3.025, gold)
  board(b, 8, at(.067, 3.954, 1.39 * side), at(.067, 3.954, -1.39 * side), .973)
}

function paddies(b, detail, s, length, side, outer, r) {
  const start = s - length / 2, end = start + length
  const [left, right] = (outer ? [25.115, 32.587] : [11.968, 16.974]).map(x => x * side).sort((a, c) => a - c)
  const tint = pick([0x79923b, 0x899c40, 0xa89d54, 0x657e35], r)
  const water = r() < .35
  const seedlings = random(Math.round(s * 37193) + 933 * side)
  for (let p = start; p < end; p += 5) {
    const q = Math.min(p + 5, end)
    b.strip(p, q, left, -.453, right, -.453, water ? 0x708b7c : tint, water ? b.m.flood : b.m.surface)
    for (const x of [left, right]) b.beam(point(p, x, -.35), point(q, x, -.35), .193, .309, 0x7e7f5f, b.m.cast)
    for (let x = left + .19; x < right - .083; x += .318) {
      const y = water ? .274 : .446 + r() * .123
      const colour = new T.Color(tint).multiplyScalar(1.53 + .5 * r())
      // Keep the transplant rows visible through the water between tufts.
      const count = Math.ceil((q - p) / .421)
      for (let i = 0; i < count; i++) {
        const n = p + (i + .35 + seedlings() * .3) * (q - p) / count
        const w = (water ? .31 : .439) * (.88 + seedlings() * .26)
        detail.at(n, x + seedlings() * .062 - .031, -.464, w, y * (.81 + .31 * seedlings()), w,
          colour, b.m.plants.blade, 0, 0, seedlings() * 6.28, b.m.plants.ground.rice, false)
      }
    }
  }
  for (const p of [start, end]) b.at(p, (left + right) / 2, -.38, right - left, .26, .186, 0x818360, b.m.cast)
}

function road(b, fine, start, end, side) {
  const x = street * side
  const verge = random(2531 * start + side * 9229)
  const cuts = [start, end]
  for (let p = start; p < end; p += 7) cuts.push(p)
  for (const center of crossings) {
    for (const stop of [center - 4.04, center + 4.04]) if (stop > start && stop < end) cuts.push(stop)
    if (center < start || center > end) continue
    for (const dir of directions) {
      for (let i = 0; i < 8; i++) b.at(center + dir * 5.16, x + (i - 3.5) * .872, asphalt + .021, .415, .014, 1.472, ivory)
      b.at(center + dir * 6.795, x - dir * 1.819, asphalt + .021, 3.238, .019, .291, ivory)
    }
    b.post(center - 5, x - side * 4.22, 1.297, .09, 3.68, steel)
    const at = dx => point(center - 5, x - side * 4.22 + dx, 2.73)
    board(b, 9, at(-.79), at(.79), .414)
  }
  cuts.sort((a, c) => a - c)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], c = cuts[i]
    if (c === a) continue
    b.strip(a, c, x - 3.707, asphalt, x + 3.707, asphalt, 0xb3afa4, b.m.road)
    if (nearJunction((a + c) / 2, 4)) continue
    for (const k of directions) {
      const line = x + k * .116, edge = x + k * 3.48, edgeY = asphalt + .015
      b.strip(a, c, line - .052, edgeY, line + .052, edgeY, 0xdcb655, b.m.slab)
      b.strip(a, c, edge - .081, edgeY, edge + .081, edgeY, 0xfaf4e4, b.m.slab)
      const curb = x + k * 3.814
      b.beam(point(a, curb, asphalt - .023), point(c, curb, asphalt - .023), .211, .214, 0x898982)
      if (k === side) {
        const tint = side > 0 ? [0xcac4b9, 0x847c6a] : [0x847c6a, 0xcac4b9]
        b.strip(a, c, x + k * 4.72 - .847, -.274, x + k * 4.72 + .847, -.274, tint[0], b.m.slab, 2.62, tint[1])
      }
    }
    // Reflectors and short steel barriers protect the irrigation ditch between settlements.
    if (c - a < 6 || nearJunction(a, 17)) continue
    const inside = x - side * 4.004
    if (Math.sin((a + side * 34) * .092) > .13) {
      const d = fine(a)
      for (let i = 0; i < 3; i++) {
        const p = a + (c - a) * i / 3
        d.at(p, inside, -.114, .108, .743, .141, 0x888b84)
        if (i === 0) {
          d.at(p, inside, .297, .1, .229, .109, 0x484c48)
          d.at(p, inside, .377, .12, .094, .133, 0xe1a43f)
        }
      }
      for (const y of [.074, .193])
        d.beam(point(a, inside, y), point(c, inside, y), .126, .138, 0xb4b2a7, b.m.coating, false, false)
    } else if (verge() < .64) {
      const d = fine(a)
      d.at(a, inside, -.138, .242, .819, .233, 0xc1bcb5, b.m.cast)
      d.at(a, inside, .194, .249, .119, .247, 0xe0ab39)
    }
  }
  // Local power distribution. A low service line sags more than the upper conductors.
  const poles = []
  for (let i = start; i <= end; i += 32.627) poles.push(nearJunction(i, 5.65) ? i + 12.222 : i)
  for (const [i, p] of poles.entries()) {
    const detail = fine(p)
    const u = x - side * 4.429
    b.post(p, u, 4.115, .268, 9.349, 0x96938a, true)
    b.at(p, u, 8.157, 1.877, .119, .101, 0x63625b)
    for (let j = 0; j < 6; j++) detail.post(p, u, -.281 + .23 * j, .289, .231, j % 2 ? 0x292924 : 0xca9830)
    if (i % 3 === 2) {
      b.post(p, u - side * .41, 5.997, .653, .925, 0x808681)
      detail.post(p, u - side * .41, 6.495, .724, .091, steel)
      b.at(p, u - side * .263, 5.514, 1.01, .154, .67, coal)
    }
    if (i % 2 === 0) {
      b.beam(point(p, u, 6.878), point(p, u + side * 1.348, 7.398), .089, .089, steel)
      b.at(p, u + side * 1.569, 7.398, .738, .156, .384, steel)
      detail.at(p, u + side * 1.569, 7.301, .64, .056, .328, 0xffecbf, b.m.bulb)
    }
    for (const dx of [-.764, 0, .764, .143]) {
      const high = dx !== .143
      const y = high ? 8.402 : 5.25
      if (high) detail.post(p, u + dx, 8.311, .119, .288, coal)
      const next = poles[i + 1]
      if (!next) continue
      const wire = t => point(p + (next - p) * t, u + dx, y - t * (1 - t) * (high ? 1.842 : 3.902))
      for (let j = 0; j < 4; j++) b.cable(wire(j / 4), wire((j + 1) / 4), high ? .022 : .041)
    }
  }
}

function neighbourhood(m, index, start, end) {
  const b = new Works(m, stations[index].en + ' • street')
  const clusters = new Map()
  const plots = []
  function plot(center) {
    const batch = new Works(m, 'Rice plot')
    plots.push({center, batch})
    return batch
  }
  const fine = p => {
    const center = 120 * Math.round(p / 120)
    if (!clusters.has(center)) clusters.set(center, new Works(m, 'Window frames, cisterns, planting'))
    return clusters.get(center)
  }
  const r = random(78311 + index * 35783)
  const center = stations[index].s
  for (const side of directions) {
    road(b, fine, start, end, side)
    if (!index && side === -1) shrine(b, fine(29), 29, side)
    let s = start + 9
    let lastShop = Math.floor(r() * 8)
    const town = (p, dist) => Math.abs(p - center + 19) < (index === 1 ? dist * .73 : dist)
    while (s < end - 17) {
      const dense = town(s, 128) || nearJunction(s, 55)
      const width = 6.511 + r() * (dense ? 3.336 : 6.299)
      const mid = s + width / 2
      const reserved = !index && side < 0 && Math.abs(mid - 29) < 9 + width / 2
      if (reserved || nearJunction(mid, 7 + width / 2)) {
        s += 5
        continue
      }
      if (r() < (dense ? .941 : .264)) {
        const floors = dense ? 2 + Math.floor(r() * (index === 1 ? 1.407 : 2.44)) : 1 + Math.floor(r() * 1.747)
        const store = dense && r() < .603
        if (store) lastShop = (lastShop + 1 + Math.floor(r() * 5)) % 8
        house(b, fine(mid), mid, side, width, floors, store ? lastShop : -1, r)
        s += width + 1.17 + r() ** 2 * (dense ? 6 : 13)
      } else {
        const length = Math.min(31.65, width + (dense ? 1 : 19.417))
        if (!nearJunction(s + length / 2, length / 2 + 6) && !town(s, 64)) {
          paddies(b, plot(s + length / 2), s + length / 2, length, side, true, r)
          s += length + 1.446
        } else s += width * .741
      }
    }
    for (let p = start + 18; p < end - 19; p += 34.25) {
      if (nearJunction(p, 24) || town(p, 91) || r() < .391) continue
      paddies(b, plot(p), p, 21 + r() * 11, side, false, r)
    }
  }
  // Each plot has separate bounds, so paddies on the opposite side of
  // the camera are culled independently of a visible row of buildings.
  const detail = Array.from(clusters, ([center, batch]) => ({center, group: batch.finish()}))
  for (const {center, batch} of plots) detail.push({center, group: batch.finish(), plot: true})
  return {base: b.finish(), detail}
}

function automobile(m, colour, truck) {
  const b = new Works(m, truck ? 'Light truck' : 'Saloon')
  const wheel = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2)
  const pos = new T.Vector3(), size = new T.Vector3(), q = new T.Quaternion()
  const box = (x, y, z, w, h, d, tint, slope = 0) => {
    q.setFromAxisAngle(new T.Vector3(1, 0, 0), slope)
    b.instance(cube, m.paint, tint, pos.set(x,y,z), q, size.set(w,h,d))
  }
  box(0, .349, 0, 1.475, .186, 3.711, coal)
  box(0, .63, 0, 1.782, .559, 4.23, colour)
  const glazing = 0x23373c
  if (truck) {
    box(0, 1.089, -1.302, 1.746, .654, 1.644, colour)
    box(0, 1.571, -1.263, 1.677, .872, 1.549, glazing)
    box(0, 1.997, -1.245, 1.771, .128, 1.649, colour)
    box(0, .92, .845, 1.684, .058, 2.48, 0x535552)
    box(0, 1.078, 2.071, 1.78, .445, .116, colour)
    for (const k of directions) {
      box(k * .841, 1.115, .845, .11, .426, 2.487, colour)
      for (const z of [-2,-.559]) box(k * .799, 1.531, z, .084, .872, .08, colour)
    }
  } else {
    box(0, .921, 0, 1.722, .239, 3.895, colour)
    box(0, 1.194, .198, 1.622, .578, 2.129, glazing)
    for (const k of directions) box(0, 1.25, .189 + k * 1.128, 1.562, .667, .112, glazing, -.879 * k)
    box(0, 1.481, .164, 1.574, .112, 1.881, colour)
    for (const k of directions) {
      box(k * .814, 1.226, .281, .031, .47, .107, coal)
      box(k * .803, 1.243, -.837, .046, .642, .088, colour, .518)
    }
  }
  for (const k of directions) {
    box(k * .642, .742, -2.119, .398, .147, .04, 0xffecc1)
    box(k * .721, .713, 2.112, .311, .174, .062, 0xa62316)
    box(k * .939, 1.154, truck ? -1.859 : -.767, .196, .131, .16, coal)
    box(0, .516, 2.12 * k, .468, .165, .045, ivory)
    for (const z of [-1.332, 1.331]) {
      b.instance(cylinder, m.paint, 0x171a1b, pos.set(.784 * k, .334, z), wheel, size.set(.663, .246, .663))
      b.instance(cylinder, m.paint, 0xadafa9, pos.set(.897 * k, .334, z), wheel, size.set(.406, .055, .406))
    }
  }
  box(0, .731, -2.129, .815, .17, .023, coal)
  return b.finish()
}

export function createSettlements(scene, shared, plants) {
  const m = {
    ...shared,
    ...streetMaterials(shared.cast.map),
    plants,
    boards: shopSigns(shared),
    tank: new T.MeshStandardMaterial({metalness: .68, roughness: .43, ...surface('metal', .25)}),
    tiles: new T.MeshStandardMaterial({map: shared.cast.map, ...surface('concrete', .3), vertexColors: true, side: T.DoubleSide, roughness: .53}),
    flood: new T.MeshStandardMaterial({vertexColors: true, metalness: .44, roughness: .194, ...microFinish(.06)}),
  }
  const villages = sections.map(([start, end], index) => {
    const {base, detail} = neighbourhood(m, index, start, end)
    scene.add(base)
    for (const {group} of detail) scene.add(group)
    return {base, detail, start, end}
  })
  const scooters = parkedScooters(scene, m.parking)
  // Vehicles stay clear of the perpendicular lane occupied by the crossing queue.
  const lanes = [[-237, 296], [3664, 4366], [7924, 8539]]
  const cars = [0xe1ddd0, 0x27658b, 0x595d60, 0xd4a131, 0xa4acac, 0x275877, 0x975147, 0xefeae4]
    .map((colour, i) => {
      const car = automobile(m, colour, i === 1 || i === 5)
      car.userData.motionGroup = true
      scene.add(car)
      return {car, side: i % 2 ? 1 : -1, dir: i % 4 < 2 ? 1 : -1, phase: (.417 * i + .083) % 1}
    })
  function update(s, time, quality = 1) {
    scooters(s, quality)
    let active = -1
    villages.forEach(({base, detail, start, end}, i) => {
      const distance = Math.max(start - s, s - end)
      base.visible = distance < [420, 652, 825][quality]
      for (const {center, group, plot} of detail)
        group.visible = Math.abs(center - s) < (plot ? [68, 98, 128] : [91, 159, 208])[quality]
      if (distance < 317) active = i
    })
    const [start, end] = lanes[active] ?? lanes[0]
    for (const {car, side, dir, phase} of cars) {
      const speed = side === 1 ? 10.45 : 8.36
      const t = (time * speed + phase * (end - start)) % (end - start)
      const p = dir > 0 ? start + t : end - t
      car.visible = active >= 0 && Math.abs(p - s) < (quality === 0 ? 154 : 294)
      if (!car.visible) continue
      car.position.copy(point(p, side * street + dir * 1.79, asphalt + .014))
      car.rotation.set(dir * Math.atan(grade(p)), yaw(p) + (dir < 0 ? Math.PI : 0), 0, 'YXZ')
    }
  }
  return {update}
}
