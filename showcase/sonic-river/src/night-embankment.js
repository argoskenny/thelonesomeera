import * as T from 'three'
import { Surface, paint, rng, vec } from './bank-geometry.js'

const ink = 0x192541, stone = 0x444e64, metal = 0x728ca7, alloy = 0x93a5bd
const glow = (tint, power = 3) => new T.Color(tint).multiplyScalar(power)
const amber = glow(0xffbc63), ice = glow(0x4bceff), ivory = glow(0xfff3d1)
const red = glow(0xff4533, 2.5), grass = 0x285551
const smooth = T.MathUtils.smoothstep
const point = (x, y, s) => vec(x, y, -s)

function mesh(parent, surface, map = null) {
  const material = new T.MeshBasicMaterial({ vertexColors: true, map, side: T.DoubleSide })
  const object = new T.Mesh(surface.geometry(), material)
  parent.add(object)
  return object
}

export function createNightEmbankment(scene, course, material, boats) {
  const root = new T.Group()
  scene.add(root)
  const surface = new T.Mesh(new T.PlaneGeometry(322, 1640).rotateX(-Math.PI / 2), material)
  surface.position.set(154, -1.5, -11600)
  root.add(surface)
  const structure = new Surface()
  waterfront(structure)
  mesh(root, structure)
  const arch = new Surface()
  rainbowBridge(arch)
  const crossing = mesh(root, arch)
  const sail = ferries(root, boats)
  const banks = towpath(root, course)
  return ({ p }, race) => {
    const s = -p.z
    root.visible = s > 9540 && s < 12690
    if (!root.visible) return
    crossing.visible = s > 10900 && s < 12380
    sail(race.time)
    banks(s)
  }
}

// The opposite floodwall and a lit promenade follow the outer bank.
// The far end turns back towards the night market, masking the water edge.
function waterfront(out) {
  out.block(315.5, -.24, -11600, 1.2, 3.7, 1640, ink)
  out.block(163, -.14, -12420, 304, 4, 1, ink)
  out.block(163, 1.9, -12419.45, 304, .16, .12, amber)
  for (let x = 16; x < 315; x += 12) {
    out.block(x, .2, -12419.3, .64, 4.3, 1, stone)
    if ((x - 16) % 24) continue
    out.block(x, 3.58, -12419.36, .15, 3.1, .18, metal)
    out.block(x, 5.22, -12419.36, .46, .61, .46, ivory)
  }
  for (let s = 10780; s < 12420; s += 20) {
    const ramp = s >= 10800 && s < 10820
    const h = ramp ? .04 : 1.58
    const band = (x, y, X, Y, tint) => out.quad(point(x, y, s), point(x, y, s + 20),
      point(X, Y, s + 20), point(X, Y, s), tint)
    band(315, h, 324, h, stone)
    band(324, h, 332, h + (ramp ? 0 : 2), grass)
    band(332, h + (ramp ? 0 : 2), 353, .04, 0x183f42)
    band(353, .04, 370, .04, ink)
    if (ramp) continue
    out.block(314.8, 1.48, -s - 10, .18, .16, 20, s % 160 < 80 ? amber : ice)
    out.block(315, .16, -s, 1.15, 3.7, 1.8, stone)
    out.tube([point(319, h, s + 10), point(319, 7, s + 10), point(317.6, 7.5, s + 10)], .12, metal)
    out.block(317.6, 7.42, -s - 10, 1.2, .31, .62, ivory)
  }
}

// S-curved steel footbridge and an inclined vermilion arch. The upper
// walkway crosses the cycleway with no columns in the sight line.
function rainbowBridge(out) {
  const x0 = 20, x1 = 284
  const axis = x => 12190 - .29 * x + 9 * Math.sin((x - x0) * Math.PI / 132)
  const elevation = x => 18.6 + 3.5 * Math.sin(x * Math.PI / 320) - 17.29 * smooth(x, 285, 355)
  const deck = (x, y = 0, z = 0) => point(x, elevation(x) + y, axis(x) + z)
  for (let x = -40; x < 356; x += 4) {
    const band = (a, y, b, h, tint) => out.quad(deck(x, y, a), deck(x + 4, y, a),
      deck(x + 4, h, b), deck(x, h, b), tint)
    band(-3.5, 0, 3.5, 0, stone)
    band(-2.5, -1.44, 2.5, -1.44, ink)
    for (const side of [-1, 1]) {
      band(3.5 * side, 0, 2.5 * side, -1.44, 0x8e2630)
      band(3.52 * side, -.02, 3.38 * side, -.38, amber)
      band(3.06 * side, .98, 3.06 * side, 1.1, ivory)
      out.tube([deck(x, 0, 3 * side), deck(x, 1.1, 3 * side)], .082, alloy, 4)
    }
    if (x % 16) continue
    out.tube([deck(x, 0, 2.9), deck(x, 4.7, 2.9), deck(x, 5.35, 1.4)], .11, metal)
    out.tube([deck(x, 5.24, 1.55), deck(x, 5.24, .53)], .145, amber)
  }
  // Elevator pavilion above the floodwall, with illuminated landings.
  const entry = -35, z = -axis(entry), height = elevation(entry) + 4
  out.block(entry, height / 2, z, 9, height, 10, 0x243952)
  for (const side of [-1, 1]) {
    out.block(entry + side * 4.51, height / 2, z, .14, height, .21, ice)
    out.block(entry + side * 4.45, height / 2, z + 4.96, .45, height, .53, alloy)
  }
  for (let i = 0; i < 5; i++) {
    out.block(entry, 2.48 + 4 * i, z + 5.06, 8, 2.5, .16, 0xb68965)
    out.block(entry, 4 + 4 * i, z, 9.8, .34, 10.8, alloy)
  }
  out.block(entry, height, z, 10, .42, 11, amber)
  for (const x of [-28, 20, 284, 312, 332]) {
    const foot = point(x, -2, axis(x))
    out.tube([foot, deck(x, -4), deck(x, -1)], [2.65, 1.68, 3.34], stone, 12)
    out.block(x, -.6, foot.z, 8.5, 3.1, 10.6, ink)
    out.block(x, .98, foot.z, 8.3, .14, 10.3, ice)
    for (const side of [-1, 1]) out.tube([deck(x, -1, side * 3.6), deck(x, -7), foot], .48, metal)
  }
  const bow = (t, dx = 0, dy = 0) => {
    const u = Math.sin(t), x = x0 + (x1 - x0) * (.5 - .5 * Math.cos(t))
    return point(x + dx, elevation(x) + 54 * u + dy, axis(x) - 3.1 - 8 * u)
  }
  for (const [dx, dy, radius, colour] of [[0, 0, 1.74, 0xad2829], [0, 1.56, .42, red], [0, -1.61, .25, amber]]) {
    const path = Array.from({ length: 81 }, (_, i) => bow(Math.PI * i / 80, dx, dy))
    out.tube(path, radius, colour, 12)
  }
  for (let i = 1; i < 40; i++) {
    const x = x0 + i * (x1 - x0) / 40
    const cord = bow(Math.acos(1 - i / 20))
    out.tube([deck(x, 0, -3.28), cord], .107, alloy, 5)
    if (i % 2 === 0) {
      out.tube([deck(x, 0, 3.28), cord], .125, 0xc79379, 5)
      out.tube([cord, cord.clone().lerp(deck(x), .16)], .145, ivory, 5)
    }
  }
}

function ferries(parent, boats) {
  const boat = new Surface()
  // Sweep a pinched waterline and a flared upper chine around the bow.
  const stations = [[-13, .12, 2.2], [-10, 2.35, 1.98], [-7, 3.3, 1.72],
    [5.4, 3.3, 1.66], [9.8, 2.95, 1.66], [11, 2.45, 1.62]]
  const section = (i, edge, h) => {
    const [z, width, y] = stations[i]
    return vec(width * edge * (.87 + h * .13), -1.35 + h * (y + 1.35), z)
  }
  for (let i = 0; i < stations.length - 1; i++) {
    for (const [y, top, tint] of [[0, .62, ink], [.62, .83, 0x2674ac], [.83, 1, 0xf5ddc9]]) {
      for (const side of [-1, 1]) {
        boat.quad(section(i, side, y), section(i + 1, side, y),
          section(i + 1, side, top), section(i, side, top), tint)
      }
    }
    boat.quad(section(i, -1, 1), section(i, 1, 1), section(i + 1, 1, 1), section(i + 1, -1, 1), alloy)
  }
  for (const index of [0, stations.length - 1]) {
    boat.quad(section(index, -1, 0), section(index, 1, 0), section(index, 1, 1), section(index, -1, 1), 0x347ca0)
  }
  boat.block(0, 3.36, 1.4, 5.4, 3.4, 14.2, ink)
  boat.block(0, 5.14, 1.25, 6.1, .24, 14.9, alloy)
  boat.block(0, 6.12, -2.45, 4.24, 1.95, 5.6, 0x25638d)
  boat.block(0, 7.2, -2.6, 4.7, .24, 6.15, ivory)
  boat.tube([vec(0, 5, 1.3), vec(0, 10, 1.3)], .105, alloy)
  boat.block(0, 10, 1.3, .35, .35, .35, red)
  for (let j = -1; j <= 1; j++) boat.block(j * 1.3, 6.2, -5.3, 1.12, 1, .18, amber)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const z = -4.58 + j * 1.7
      boat.block(side * 2.74, 3.69, z, .14, 1.56, 1.42, (j % 4 === 0) ? 0x567ab2 : amber)
      boat.block(side * 3.02, 2.06, z, .08, .98, .08, alloy)
    }
    boat.block(side * 3.02, 2.52, 1.4, .1, .1, 14.5, ivory)
    boat.block(side * 2.73, 4.88, 1.4, .12, .08, 14.5, ice)
    boat.block(side * 2.1, 3.58, -5.76, .7, .6, .32, ivory)
    boat.block(side * 1.09, 3.58, 8.54, 1.8, 1.4, .18, amber)
  }
  const ferry = new T.InstancedMesh(boat.geometry(), new T.MeshBasicMaterial({
    side: T.DoubleSide, vertexColors: true
  }), boats.length)
  ferry.instanceMatrix.setUsage(T.DynamicDrawUsage)
  ferry.boundingSphere = new T.Sphere(point(160, 0, 11600), 775)
  parent.add(ferry)
  const hull = new T.Object3D()
  const routes = [[61, 11185, 1, .96], [107, 11785, -1, 1.18], [202, 12185, 1, .8]]
  return time => {
    for (const [i, [x, s, direction, scale]] of routes.entries()) {
      const phase = (time * .045 + i) * direction
      hull.position.set(x + 16 * Math.cos(phase), -1.53 + .07 * Math.sin(2.1 * time + i), -s - 84 * Math.sin(phase))
      const heading = Math.atan2(16 * direction * Math.sin(phase), 84 * direction * Math.cos(phase))
      hull.rotation.set(.012 * Math.sin(time + i), heading,
        .026 * Math.cos(1.8 * time + i))
      hull.scale.setScalar(scale)
      hull.updateMatrix()
      ferry.setMatrixAt(i, hull.matrix)
      boats[i].set(hull.position.x, hull.position.z + 10450)
    }
    ferry.instanceMatrix.needsUpdate = true
  }
}

function towpath(root, course) {
  const groups = []
  const section = course.sections.find(s => s.kind === 'pontoon')
  const end = -section.main.end.z, start = end - 440
  const gap = s => smooth(s, start - 32, start - 8) * (1 - smooth(s, end + 8, end + 32))
  const rise = s => .018 + 2.69 * smooth(s, 10808, 10964) * (1 - smooth(s, 12300, 12600))
  const slope = s => smooth(s, 10808, 10904) * (1 - smooth(s, 12504, 12600))
  const rand = rng(4137)
  const signs = wayfinding()
  const stations = [11104, 11368, 11536, 12092, 12356]
  const grassMap = meadow()
  for (let origin = 10808; origin < 12600; origin += 256) {
    const group = new T.Group()
    groups.push({ group, origin })
    root.add(group)
    const walls = new Surface(), verges = new Surface(), boards = new Surface()
    for (let s = origin; s < origin + 256 && s < 12600; s += 4) {
      const h = rise(s), H = rise(s + 4)
      const x = 11 - 17.5 * gap(s), X = 11 - 17.5 * gap(s + 4)
      const wall = (x, y) => point(x, h + y * slope(s), s)
      const levee = (a, b, c, d, tint, target = walls) => target.quad(wall(a, b), wall(c, d),
        point(c, H + d * slope(s + 4), s + 4), point(a, H + b * slope(s + 4), s + 4), tint)
      // The path retreats behind the floating boardwalk's two joins.
      walls.quad(point(-8, h, s), point(x, h, s), point(X, H, s + 4), point(-8, H, s + 4),
        s % 8 ? 0x4d5264 : 0x515469)
      walls.quad(point(x, h, s), point(x, -2, s), point(X, -2, s + 4), point(X, H, s + 4), stone)
      levee(-8, 0, -15, 1.7, grass, verges)
      levee(-15, 1.7, -19, 6.35, s % 12 ? stone : 0x515d70)
      levee(-19, 6.35, -23, 6.35, ink)
      levee(-23, 6.35, -34, -.27, 0x183b3c, verges)
      levee(-19, 6.34, -19, 6.77, alloy)
      levee(-19, 6.76, -19.5, 6.76, metal)
      levee(-8.02, .01, -7.92, .01, 0xaaa699)
      const p = (dx, y, d = 0) => point(dx, rise(s + d) + y, s + d)
      walls.tube([wall(-15, 1.7), wall(-19, 6.35)], .055, ink, 4)
      if (s % 32 === 0 && slope(s) === 1) {
        walls.tube([p(-18.76, 6.8), p(-18.76, 10.2), p(-17.3, 10.7)], .085, alloy, 5)
        walls.block(-17.29, h + 10.64, -s, .92, .19, .45, amber)
        walls.block(-15.4, h + 2.27, -s, .32, .17, 1.17, ivory)
        if (s > 11168 && s < 12300 && x === 11 && X === 11) {
          walls.block(-7.41, h + .48, -s, .22, .96, .24, ink)
          walls.block(-7.41, h + .86, -s, .23, .13, .25, amber)
          walls.block(-7.41, h + .97, -s, .31, .11, .31, metal)
          // Fan of pre-lit paving triangles under each bollard. Stops at
          // the cycleway edge so no transparent overdraw reaches the rider.
          const centre = p(-7.34, .011)
          const edge = a => p(-7.34 + 2.13 * Math.cos(a), .011, 3.7 * Math.sin(a))
          for (let n = -4; n < 4; n++) {
            const index = walls.positions.length / 3
            const normal = vec(0, 1, 0)
            walls.vertex(centre, normal, new T.Color(0xd48b4c), 0, 0)
            for (const j of [n, n + 1]) walls.vertex(edge(j * Math.PI / 9), normal, new T.Color(0x505368), 0, 0)
            walls.faces.push(index, index + 1, index + 2)
          }
        }
      }
      if (s % 256 === 0 && s > 11160 && s < 12300) towpathSteps(walls, s, h)
      if (s % 12 === 0 && slope(s) === 1) grassTuft(verges, rand, s, h)
      if (x === 11 && X === 11 && s < 12420) {
        walls.tube([p(9.2, 0), p(9.2, 1.04)], .079, metal, 6)
        for (const y of [.36, 1.04]) walls.tube([p(9.2, y), p(9.2, y, 4)], .055, alloy, 5)
        walls.block(9.2, h + .09, -s, .45, .18, .45, stone)
        walls.block(9.2, h + .96, -s, .16, .2, .16, s % 12 === 0 ? ice : 0x7c979e)
        walls.block(10.68, h + .05, -s - 2, .6, .23, 3.96, 0x8893a1)
        if (s % 20 === 0) {
          walls.block(10.7, h + .27, -s, .45, .57, .45, ink)
          walls.block(10.7, h + .62, -s, .34, .17, .34, amber)
        }
      }
      const i = stations.indexOf(s)
      if (i >= 0) {
        const x = -10.6
        walls.block(x, h + 3.6, -s, 5.7, 1.8, .18, ink)
        for (const t of [-1, 1]) walls.tube([p(x + 1.6 * t, .08), p(x + 1.6 * t, 3.25)], .1, metal)
        boards.quad(p(x - 2.8, 2.76, -.104), p(x + 2.8, 2.76, -.104),
          p(x + 2.8, 4.44, -.104), p(x - 2.8, 4.44, -.104), ivory, 1, .2)
        for (let j = boards.uvs.length - 7; j < boards.uvs.length; j += 2) boards.uvs[j] += (4 - i) / 5
      }
    }
    mesh(group, walls)
    mesh(group, verges, grassMap)
    if (boards.faces.length) mesh(group, boards, signs)
  }
  return s => {
    for (const { group, origin } of groups) group.visible = s > origin - 990 && s < origin + 332
  }
}

function towpathSteps(out, s, h) {
  for (let j = 0; j < 26; j++) {
    const x = -14.85 - j * .158, y = h + 1.73 + j * .185
    out.block(x, y, -s, .38, .31, 3.45, j % 2 ? stone : 0x626976)
    if (j % 4 === 0) out.block(x + .18, y + .09, -s, .064, .04, 3.37, ivory)
  }
  for (const edge of [-1.7, 1.7]) {
    const a = point(-14.83, h + 2.76, s + edge), b = point(-18.92, h + 7.55, s + edge)
    out.tube([a, b], .063, metal)
    for (const k of [0, .5, 1]) {
      const pole = a.clone().lerp(b, k)
      out.tube([pole, pole.clone().setY(pole.y - 1.27)], .058, alloy)
    }
  }
}

function wayfinding() {
  const places = [['基隆河自行車道', 'KEELUNG RIVER'], ['河濱公園', 'RIVERSIDE PARK'],
    ['親水浮橋', 'FLOATING PATH'], ['彩虹橋', 'RAINBOW BRIDGE'], ['饒河街夜市', 'RAOHE NIGHT MARKET']]
  return paint(640, 960, g => {
    for (let i = 0; i < places.length; i++) {
      const y = i * 192
      g.fillStyle = '#093943'
      g.fillRect(0, y, 640, 192)
      g.strokeStyle = '#d4fff4'
      g.lineWidth = 4
      g.strokeRect(9, y + 9, 622, 174)
      g.textAlign = 'center'
      g.fillStyle = '#fffedf'
      g.font = '800 66px system-ui'
      g.fillText(places[i][0], 357, y + 93, 481)
      g.font = 'bold 32px Arial'
      g.fillText(places[i][1], 357, y + 145, 477)
      g.font = '800 80px Arial'
      g.fillText('↑', 65, y + 120)
    }
  })
}

function meadow() {
  const random = rng(81)
  return paint(256, 256, g => {
    g.fillStyle = '#c8cfba'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 19500; i++) {
      g.fillStyle = random() > .35 ? '#18214154' : '#e4ffefad'
      g.fillRect(random() * 256, random() * 256, 1.2, 1 + random() * 4)
    }
  }, true)
}

function grassTuft(out, random, s, h) {
  for (let i = 0; i < 42; i++) {
    const x = -8.4 - 2.8 * random()
    const y = h - (x + 8) * .241
    const d = s + random() * 3.2, length = .48 + random() * .89
    const tip = point(x - .6 + random(), y + length, d + .29)
    const mid = point(x - .1, y + length * .6, d + .17)
    out.quad(point(x - .046, y - .04, d), point(x + .046, y - .04, d),
      mid, tip, i % 2 ? 0x5f875b : 0x498077)
    if (i % 4 === 0) out.tube([mid, tip], [.037, .014], 0xcacf94, 3)
  }
}
