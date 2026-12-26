import * as T from 'three'
import { PI, Surface, paint, rng, tau, vec } from './bank-geometry.js'

const white = 0xedece1, glass = 0x18384c, steel = 0x87979a, rubber = 0x1d262a
const red = 0xd34222, yellow = 0xf8ac21, blue = 0x106699, green = 0x148878
const twin = [-1, 1]
const datum = -.86
const line = (s, a, b, r, tint) => s.tube([a, b], r, tint, 5)

function lifeRing(s, x, y, z, radius, tire = false) {
  const point = i => vec(x, y + radius * Math.cos(tau * i / 16), z + radius * Math.sin(tau * i / 16))
  for (let i = 0; i < 16; i++) {
    line(s, point(i), point(i + 1), radius * (tire ? .39 : .29), tire ? rubber : i % 4 ? red : white)
  }
}

// The stem rises above the sheer line, rounding out toward the square
// transom. The stripes follow the same displaced sections as the freeboard.
function hull(s, length, beam, depth, color, trim) {
  const profile = [[0, .008], [.045, .29], [.135, .66], [.26, .91], [.39, 1], [.77, 1], [.95, .95], [1, .8]]
  const levels = [[-.65, .45, rubber], [.04, .84, color], [.47, .94, trim], [.62, .97, color],
    [.86, 1, rubber], [.955, 1.015, white], [1, 1, white]]
  function at(i, j, side) {
    const [t, radius] = profile[i], [h, flare] = levels[j]
    return vec(side * beam * .5 * radius * flare, depth * (h + .34 * (1 - t) ** 8),
      length * (t - .5 + .14 * (1 - flare) * (1 - t)))
  }
  const last = profile.length - 1, deck = levels.length - 1
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < deck; j++) {
      for (const side of twin) {
        s.quad(at(i, j, side), at(i, j + 1, side), at(i + 1, j + 1, side), at(i + 1, j, side), levels[j][2])
      }
      if (i === last - 1) {
        s.quad(at(last, j, -1), at(last, j, 1), at(last, j + 1, 1), at(last, j + 1, -1), levels[j][2])
      }
    }
    s.quad(at(i, deck, -1), at(i + 1, deck, -1), at(i + 1, deck, 1), at(i, deck, 1), 0xb9b5a3)
  }
}

function cabin(s, y, z, w, h, length, tint, cap) {
  const corners = (f, bevel) => {
    const x = w / 2, a = z - length / 2 + f * .55, b = z + length / 2
    return [[-x + bevel, a], [x - bevel, a], [x, a + bevel], [x, b - bevel],
      [x - bevel, b], [-x + bevel, b], [-x, b - bevel], [-x, a + bevel]].map(([u, v]) => vec(u, y + f * h, v))
  }
  const levels = [0, .37, .88, 1].map(f => corners(f, .43))
  for (let i = 0; i < 8; i++) {
    const next = (i + 1) % 8
    for (let j = 0; j < 3; j++) {
      const a = levels[j], b = levels[j + 1]
      s.quad(a[i], b[i], b[next], a[next], j === 1 ? glass : tint)
    }
    const count = Math.ceil(levels[1][i].distanceTo(levels[1][next]) / 1.32)
    for (let k = 0; k < count; k++) {
      const post = j => levels[j][i].clone().lerp(levels[j][next], k / count)
      line(s, post(1), post(2), .065, white)
    }
  }
  s.block(0, y + h, z + .21, w + .44, .24, length + .18, cap)
  s.block(0, y + h + .15, z + .21, w + .26, .082, length, white)
}

function rail(s, x, y, z, length) {
  const count = Math.ceil(length / 1.58)
  for (let i = 0; i <= count; i++) {
    const a = z + length * (i / count - .5)
    line(s, vec(x, y, a), vec(x, y + .98, a), .036, steel)
  }
  for (const h of [.48, .98]) {
    line(s, vec(x, y + h, z - length / 2), vec(x, y + h, z + length / 2), .039, white)
  }
}

function radar(s, y, z) {
  s.tube([vec(0, y, z), vec(0, y + 3.2, z), vec(0, y + 4.3, z)], [.15, .086, .031], white)
  for (const side of twin) {
    line(s, vec(side * 1.4, y, z), vec(0, y + 2.3, z), .058, steel)
    line(s, vec(side * 1.47, y, z), vec(side * 1.47, y + 2.2, z), .021, white)
    s.block(side * 1.47, y + 2.2, z, .19, .22, .23, side === 1 ? green : red)
  }
  s.block(0, y + 2.89, z, 2.18, .21, .32, white)
  s.quad(vec(0, y + 3.88, z), vec(0, y + 3.07, z), vec(-.42, y + 2.99, z + 1.24),
    vec(-.42, y + 3.79, z + 1.24), red)
  s.quad(vec(.01, y + 3.87, z), vec(.01, y + 3.46, z), vec(-.19, y + 3.41, z + .61),
    vec(-.19, y + 3.82, z + .61), blue)
}

function ferry(express) {
  const s = new Surface(), color = express ? red : blue
  hull(s, 27, 6.9, 1.91, white, color)
  cabin(s, 1.91, .7, 5.64, 2.78, 17.9, white, color)
  cabin(s, 4.88, -3.84, 4.96, 2.32, 5.79, white, color)
  radar(s, 7.35, -3.4)
  for (const side of twin) {
    rail(s, side * 3.19, 1.94, 1.91, 19.8)
    rail(s, side * 2.77, 4.88, 4.2, 9.92)
    for (let i = 0; i < 6; i++) {
      const z = .11 + i * 1.67
      line(s, vec(side * 2.73, 4.86, z), vec(side * 2.51, 7.1, z), .049, white)
      s.block(side * 1.47, 5.29, z, 1.76, .17, .69, blue)
      s.block(side * 1.47, 5.47, z + .27, 1.76, .59, .16, blue)
      lifeRing(s, side * 3.48, 1.27, z - 5, .32, true)
    }
    for (const z of [1, 6.7]) lifeRing(s, side * 2.89, 5.45, z, .34)
    s.quad(vec(0, 7.54, -.96), vec(side * 3.01, 7.05, -.96),
      vec(side * 3.01, 7.05, 9.36), vec(0, 7.54, 9.36), color)
    s.block(side * 2.98, 6.95, 4.2, .13, .24, 10.32, white)
    line(s, vec(side * 2.95, 1.94, -7.96), vec(side * .1, 2.6, -13.48), .077, white)
    s.tube([vec(side * 1.88, 1.9, 10.24), vec(side * 1.88, 3.33, 10.24),
      vec(side * 1.88, 3.85, 10.54)], [.26, .22, .22], rubber)
  }
  return s.geometry()
}

function tug() {
  const s = new Surface()
  hull(s, 19, 7.8, 2.34, rubber, red)
  cabin(s, 2.34, -.4, 5.38, 2.7, 8.29, yellow, white)
  cabin(s, 5.21, -1.9, 5.63, 2.36, 4.57, white, red)
  radar(s, 7.76, -2)
  for (const side of twin) {
    for (let z = -4.8; z < 8; z += 1.75) lifeRing(s, side * 3.83, 1.55, z, .62, true)
    rail(s, side * 3.45, 2.34, 1.44, 12.6)
    s.tube([vec(side * 1.84, 4.82, 2), vec(side * 1.84, 7.3, 2.61),
      vec(side * 1.84, 8.01, 3.38)], [.51, .47, .42], rubber, 10)
    s.tube([vec(side * 1.84, 5.16, 2.08), vec(side * 1.84, 6.95, 2.53)], .53, red, 10)
    lifeRing(s, side * 2.77, 4.06, 2.18, .39)
  }
  return s.geometry()
}

function freight() {
  const s = new Surface(), colors = [0xa54226, 0x266971, 0xa5b4b9, 0x32527a, 0xbf6630]
  const r = rng(211)
  hull(s, 53, 14, 2.76, 0x3e5154, 0x943920)
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    for (let k = 0; k < (i === 2 || j === 1 ? 1 : 2); k++) {
      const x = -3.84 + j * 2.56, y = 4.05 + k * 2.61, z = -6 + i * 6.22
      const c = colors[Math.floor(r() * colors.length)]
      s.block(x, y, z, 2.46, 2.59, 6.11, c, true)
      for (const sign of twin) {
        if ((sign === -1 && !j) || (sign === 1 && j === 3)) {
          for (let n = -8; n <= 8; n++) s.block(x + sign * 1.23, y, z + n * .341, .086, 2.45, .068, c, true)
        }
        for (const off of [-1.11, -.16, .16, 1.11]) {
          if (i === 4 || i === 0) s.block(x + off, y, z + sign * 3.08, .051, 2.5, .057, steel, true)
        }
      }
    }
  }
  // Lattice boom, hoist cable and counterweight on the foredeck.
  s.block(0, 3.75, -14, 5.6, 2, 6.8, yellow)
  s.block(0, 5.43, -12.7, 3.3, 2.22, 5.1, 0x5a5d59)
  for (const side of twin) {
    const at = (t, dz) => vec(side * (1.55 - t * .79), 4.75 + 19 * t, -14.4 - t * 13 + dz)
    for (const h of [-.81, .81]) line(s, at(0, h), at(1, h), .15, yellow)
    for (let j = 0; j < 14; j++) {
      const h = j % 2 ? -.81 : .81
      line(s, at(j / 14, h), at((j + 1) / 14, -h), .085, yellow)
    }
    line(s, at(1, 0), vec(side, 6.39, -10.66), .066, rubber)
    line(s, at(1, 0), vec(0, 11, -27.4), .049, rubber)
  }
  s.block(0, 10.56, -27.4, 1.5, 1.1, 1.49, yellow)
  return s.geometry()
}

function yacht(sail) {
  const s = new Surface()
  hull(s, 12.6, 3.8, 1.08, white, sail ? blue : green)
  cabin(s, .99, -.06, 2.68, 1.37, 5.52, white, sail ? white : green)
  for (const side of twin) {
    rail(s, side * 1.72, 1.08, .86, 7.95)
    lifeRing(s, side * 1.79, 1.57, 3.74, .259)
  }
  if (!sail) {
    for (const side of twin) {
      for (const z of [2.55, 4.66]) line(s, vec(side * 1.59, 1, z), vec(side * 1.51, 3.52, z), .059, white)
      s.block(side * .61, 1.29, 6.29, .73, 1.11, .66, rubber)
      line(s, vec(side * 1.44, 2.41, 1), vec(side * 2.35, 6.26, 4.2), .039, rubber)
    }
    s.block(0, 3.56, 3.6, 3.37, .16, 2.81, green)
    return s.geometry()
  }
  s.tube([vec(0, 2.42, -1.31), vec(0, 16.91, -1.31)], [.121, .066], steel)
  line(s, vec(0, 3.2, -1.31), vec(2.59, 3.2, 4.4), .09, steel)
  for (const side of twin) {
    const point = (i, j) => {
      const u = i / 6, v = j / 13
      const arc = Math.sin(PI * u) * 1.26
      return vec((arc + (side === 1 ? 2.59 * u : -.76 * u)) * (1 - v),
        (side === 1 ? 3.31 : 1.75) + v * (side === 1 ? 13.43 : 14.82),
        -1.31 + side * (.19 + (side === 1 ? 5.49 : 4.63) * u * (1 - v)))
    }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 13; j++) {
      s.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1),
        j === 1 || j === 9 ? red : j === 2 ? blue : i % 2 ? white : 0xfcfcf7)
    }
    line(s, vec(0, 16.85, -1.31), vec(side * 1.79, 1.07, .52), .022, steel)
  }
  return s.geometry()
}

function wharf() {
  const s = new Surface(), r = rng(737)
  s.block(0, .46, 0, 12, 1, 43, 0x656963)
  for (let j = 0; j < 116; j++) {
    const z = j * .37 - 21.28
    s.block(0, 1, z, 12, .095, .35, r() < .51 ? 0xaa8567 : 0xa8815d, true)
  }
  for (const side of twin) {
    for (let j = -3; j <= 3; j++) {
      const x = side * 5.71, z = j * 6.74
      line(s, vec(x, -.48, z), vec(x, 1.81, z), .27, rubber)
      s.tube([vec(x, 1.73, z), vec(x, 1.93, z), vec(x, 1.99, z)], [.29, .29, 0], yellow, 10)
      if (side === -1) lifeRing(s, -6.09, .57, z, .41, true)
    }
    for (const z of [-18.4, 18.4]) {
      line(s, vec(side * 3.85, 1, z), vec(side * 3.85, 6.82, z), .13, steel)
      line(s, vec(side * 3.85, 4.8, z), vec(side * 2.47, 5.92, z), .073, steel)
    }
    s.block(side * 5.36, 1.06, 0, .18, .021, 42, yellow, true)
    for (let i = -2; i <= 2; i++) {
      const z = i * 5.52
      line(s, vec(side * 2.93, 1, z), vec(side * 2.93, 4.72, z), .084, white)
      line(s, vec(side * 2.93, 3.66, z), vec(0, 5.69, z), .057, white)
    }
    // Tensioned fabric with five scalloped bays.
    for (let i = 0; i < 40; i++) {
      const at = (j, edge) => vec(edge * side * 3.28, edge ?
        4.72 - .57 * Math.abs(Math.sin(PI * j / 10)) : 5.82, (j - 20) * .552)
      s.quad(at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0), i % 10 === 0 ? blue : white)
    }
  }
  return s.geometry()
}

function markerLine() {
  const s = new Surface()
  for (let i = 0; i < 17; i++) {
    const x = Math.sin(i * PI / 16) * 3, z = (i - 8) * 5
    s.tube([vec(x, -.1, z), vec(x, .21, z), vec(x, .41, z), vec(x, .47, z)],
      [.35, .4, .32, .01], i % 2 ? yellow : red, 8)
    if (!(i % 8)) {
      s.tube([vec(x, .12, z), vec(x, .6, z), vec(x, 1.35, z), vec(x, 2.32, z)],
        [.77, .77, .34, .29], red, 8)
      line(s, vec(x, 1.37, z), vec(x, 1.81, z), .36, white)
    }
    if (i) line(s, vec(x, .07, z), vec(Math.sin((i - 1) * PI / 16) * 3, .07, z - 5), .036, steel)
  }
  return s.geometry()
}

function terminalSign(title, route) {
  const map = paint(768, 144, g => {
    g.fillStyle = '#144461'
    g.fillRect(0, 0, 768, 144)
    g.fillStyle = '#12a6ba'
    g.fillRect(0, 132, 768, 12)
    g.fillStyle = '#ffc441'
    g.fillRect(0, 0, 129, 132)
    g.fillStyle = '#143f52'
    g.font = 'bold 92px sans-serif'
    g.textAlign = 'center'
    g.fillText(route, 64, 99)
    g.fillStyle = 'white'
    g.font = 'bold 90px sans-serif'
    g.fillText(title, 447, 98)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(8.18, 1.54), new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  sign.position.set(0, 6.38, 18.56)
  return sign
}

export function createHarbor(scene, course) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .61, metalness: .07 })
  const shade = new T.MeshBasicMaterial({
    map: paint(128, 128, g => {
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      grad.addColorStop(0, '#062632eb')
      grad.addColorStop(.57, '#0b3642bf')
      grad.addColorStop(1, '#132c3b00')
      g.fillStyle = grad
      g.fillRect(0, 0, 128, 128)
    }), transparent: true, depthWrite: false
  })
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  const boats = [], dock = wharf(), buoy = markerLine(), fishing = yacht(false), sail = yacht(true)
  const cargo = freight(), tow = tug(), riverboat = ferry(false)
  function place(geometry, x, z, width, length, height, angle = 0, fixed = false, range = 0) {
    const radius = range + .5 * Math.hypot(width, length)
    if (!course.clearance(x, z, radius, height) ||
      course.crossings.some(c => Math.abs(c.z - z) < radius + 19)) return
    const group = new T.Group()
    const vessel = new T.Mesh(geometry, mat)
    group.add(vessel)
    if (geometry !== buoy) {
      const shadow = new T.Mesh(plane, shade)
      shadow.scale.set(width * 1.95, 1, length * 1.37)
      shadow.position.y = .041
      group.add(shadow)
    }
    group.position.set(x, datum, z)
    group.rotation.y = angle
    scene.add(group)
    boats.push({ group, vessel, fixed, phase: z * .81, reach: length > 15 ? 620 : 440 })
    return group
  }
  for (const [z, final] of [[-91, false], [-12116, true]]) {
    const stop = place(dock, -40, z, 12, 43, 7.3, 0, true)
    if (stop) stop.add(terminalSign(final ? '淡水渡船頭' : '大稻埕碼頭', final ? '02' : '01'))
    place(final ? ferry(true) : riverboat, -50.1, z - 2, 7.4, 27, 12, final ? PI : 0)
  }
  for (const [x, z] of [[-72, -2640], [-135, -3520], [-82, -4240]]) {
    place(cargo, x, z, 14, 56, 25)
    place(tow, x + 4, z - 48, 8, 19, 13)
  }
  for (const [x, z, angle] of [[-75, -51, .64], [-63, -252, -.18], [-92, -1182, .74], [-78, -1451, .43],
    [-81, -3015, .21], [-83, -5091, .66], [-142, -5376, 1.33], [-87, -5688, -.46],
    [-113, -6652, .55], [-63, -6792, -.82], [-88, -7612, .43], [-60, -8435, -.62],
    [-65, -9704, -.37], [-72, -11112, .73], [-58, -11943, -.49]]) {
    place(fishing, x, z, 3.8, 12.6, 7, angle)
    place(fishing, x - 17, z - 11, 3.8, 12.6, 7, angle + .26)
  }
  for (const [x, z] of [[-86, -269], [-120, -1973], [-164, -5552], [-88, -6128],
    [-169, -4846], [-120, -6451], [-156, -7508], [-128, -9400], [-242, -10840], [-128, -10407], [-156, -11296], [-92, -11915], [-104, -12295]]) {
    place(sail, x, z, 4.1, 12.6, 17, .67)
    place(sail, x - 33, z - 30, 4.1, 12.6, 17, -.93)
  }
  for (const [x, z] of [[-68, -103], [-131, -4776], [-124, -5418], [-77, -5725], [-43, -6636],
    [-154, -7672], [-68, -9180], [-201, -10884], [-85, -11173], [-132, -11426], [-66, -12116]]) {
    place(buoy, x, z, 7, 80, 2.5)
  }
  // The last leap crosses a ferry sailing an oval in the channel. The
  // entire swept envelope stays below the road or in the open-water gap.
  const crossing = place(riverboat, -217, -10684, 7.4, 27, 12, 0, false, 64)
  if (crossing) {
    const wake = paint(256, 512, g => {
      const random = rng(9432)
      for (let i = 0; i < 3800; i++) {
        const t = random(), s = random() > .5 ? 1 : -1
        const x = 128 + s * (random() > .45 ? 26 + 77 * t : random() * 43)
        const a = (.08 + .58 * random()) * (1 - t)
        g.fillStyle = 'rgba(210,250,249,' + a + ')'
        g.fillRect(x + (random() - .5) * 25, t * 512, 2 + random() * 6, 1 + random() * 9)
      }
    })
    const foam = new T.Mesh(plane, new T.MeshBasicMaterial({ map: wake, transparent: true, depthWrite: false }))
    foam.position.set(0, .054, 26)
    foam.scale.set(39, 1, 48)
    crossing.add(foam)
  }
  return function updateHarbor(z, time) {
    if (crossing) {
      const t = time * .113
      crossing.position.x = -217 + 64 * Math.sin(t)
      crossing.position.z = -10684 + 41 * Math.cos(t)
      crossing.rotation.y = Math.atan2(-64 * Math.cos(t), 41 * Math.sin(t))
    }
    for (const { group, vessel, fixed, phase, reach } of boats) {
      group.visible = Math.abs(z - group.position.z) < reach
      if (!group.visible || fixed) continue
      vessel.position.y = .046 * Math.sin(time * 1.64 + phase)
      vessel.rotation.z = .017 * Math.cos(time * 1.17 + phase)
    }
  }
}
