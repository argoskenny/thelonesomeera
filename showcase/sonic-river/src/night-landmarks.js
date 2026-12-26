import * as T from 'three'
import { Surface, paint, rng, vec, tau } from './bank-geometry.js'

const { cos, sin, PI } = Math
const ice = 0x8eeaff, sky = 0x329aff, pearl = 0xf1fbff, gold = 0xffbc60
const steel = 0x526683, deep = 0x10152c, navy = 0x202944
const up = vec(0, 1, 0)

function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Batch by emission and atlas. Colour is linear and can exceed 1 before
// the common tone mapping pass, particularly on floodlights and signage.
function batch(parent, surface, gain = 1, map = null, fog = true) {
  const mat = new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, color: new T.Color().setScalar(gain), fog, map
  })
  const mesh = new T.Mesh(surface.geometry(), mat)
  parent.add(mesh)
  return mesh
}

function sign(parent, position, w, h, map, yaw = 0) {
  const board = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({
    color: new T.Color().setScalar(2.4), map
  }))
  board.position.copy(position)
  board.rotation.y = yaw
  parent.add(board)
}

function label(top, bottom, colour) {
  return paint(1024, 192, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0)
    grad.addColorStop(0, '#0e1934')
    grad.addColorStop(.5, '#172955')
    grad.addColorStop(1, '#0e1934')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.textAlign = 'center'
    g.fillStyle = colour
    g.shadowColor = colour
    g.shadowBlur = 14
    g.font = '900 103px system-ui'
    g.fillText(top, 512, 111, 950)
    g.shadowBlur = 0
    g.fillStyle = '#f2faff'
    g.font = 'bold 37px Arial'
    g.fillText(bottom, 512, 167, 924)
  })
}

function createGlare() {
  const map = paint(128, 128, g => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [k, a] of [[0, 1], [.12, .56], [.46, .105], [1, 0]]) {
      grad.addColorStop(k, 'rgba(255,255,255,' + a + ')')
    }
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })
  return (parent, halos) => {
    const mesh = batch(parent, halos, .76, map)
    Object.assign(mesh.material, {
      blending: T.AdditiveBlending, transparent: true, depthWrite: false, forceSinglePass: true
    })
    return mesh
  }
}

function halo(mesh, x, y, z, w, h, colour) {
  mesh.quad(vec(x - w, y - h, z), vec(x + w, y - h, z),
    vec(x + w, y + h, z), vec(x - w, y + h, z), colour)
}

function curtainWall() {
  const rand = rng(9127)
  return paint(1024, 1024, g => {
    g.fillStyle = '#0a1626'
    g.fillRect(0, 0, 1024, 1024)
    for (let y = 0; y < 1024; y += 32) {
      const chance = .24 + rand() * .51
      let lit = false
      for (let x = 0; x < 1024; x += 16) {
        if (rand() < .38) lit = rand() < chance
        g.fillStyle = '#173145'
        g.fillRect(x + 1, y + 3, 15, 26)
        g.fillStyle = lit ? ['#fdd7a1', '#79d4e3', '#8aadc9', '#cae5ed'][Math.floor(rand() * 4)] : '#132336'
        g.fillRect(x + 2, y + 6, 13, 18)
        if (lit) {
          g.fillStyle = '#cffaff'
          g.fillRect(x + 2, y + 6, 13, 3)
          g.fillStyle = '#182d4288'
          g.fillRect(x + 2, y + 18, 7, 6)
        }
      }
    }
  }, true)
}

// Eight flared, eight-storey modules. Vertical ribs flank the recessed
// curtain wall and rise into upswept fins at each of the cornices.
function tower(parent, windows, glare) {
  const root = group(parent, 128, 0, -1050)
  root.rotation.y = -.42
  const shell = new Surface(), glass = new Surface(), led = new Surface()
  function tier(y, h, lo, hi, floors) {
    for (let face = 0; face < 4; face++) {
      const p = (x, f, out = 0) => {
        const r = lo + (hi - lo) * f
        return vec(x * r, y + h * f, r + out).applyAxisAngle(up, face * PI / 2)
      }
      const points = [p(-1, 0), p(1, 0), p(1, 1), p(-1, 1)]
      if (floors) {
        glass.quad(...points, face === 0 ? 0x96ebff : 0x70b9da, .58, floors / 32)
        const offset = (face * 7 + Math.floor(y / 3)) / 32
        for (let i = glass.uvs.length - 7; i < glass.uvs.length; i += 2) glass.uvs[i] += offset
        for (let j = -4; j <= 4; j++) {
          const x = j * .224
          shell.tube([p(x, 0, .11), p(x, 1, .11)], .27, 0x227584, 5)
        }
        for (const side of [-1, 1]) {
          shell.tube([p(side, 0), p(side, 1)], .85, 0x38768c, 6)
          led.tube([p(.94 * side, 0, .15), p(.94 * side, 1, .15)], .33, ice, 5)
          if (floors === 8) {
            led.tube([p(side, .92), p(side * 1.064, 1.12, 1.3)], [.57, .23], ice, 5)
          }
        }
      } else shell.quad(...points, face ? 0x1c465e : 0x388192)
      led.quad(p(-1, 1, .4), p(1, 1, .4), p(1, 1, .4).addScaledVector(up, -.55),
        p(-1, 1, .4).addScaledVector(up, -.55), y > 264 ? gold : 0x21e0e2)
    }
  }
  tier(0, 81, 34, 18, 26)
  tier(81, 3, 18, 17)
  for (let i = 0; i < 8; i++) {
    const y = 84 + i * 22
    tier(y, 20.15, 16.2, 20.65, 8)
    tier(y + 20.15, 1.85, 21.1, 16.2)
  }
  tier(260, 11, 12, 12, 4)
  tier(271, 2, 13, 12)
  tier(273, 13, 8, 7.6, 4)
  shell.tube([vec(0, 286, 0), vec(0, 292, 0), vec(0, 307, 0), vec(0, 318, 0)],
    [7.6, 5.7, 2.5, .48], 0x78abbd, 20)
  led.tube([vec(0, 285, 0), vec(0, 298, 0), vec(0, 320, 0)], [4.9, 4.8, .32], gold, 12)
  for (let i = 0; i < 7; i++) {
    const y = 287 + i * 3
    const radius = 8 - i * .84
    led.tube([vec(0, y, 0), vec(0, y + .64, 0)], radius, pearl, 16)
  }
  for (let face = 0; face < 4; face++) {
    const p = (x, y, z) => vec(x, y, z).applyAxisAngle(up, face * PI / 2)
    const medallion = Array.from({ length: 25 }, (_, j) => p(4.7 * cos(j * tau / 24), 78 + 4.7 * sin(j * tau / 24), 20.7))
    led.tube(medallion, .51, gold)
    shell.tube([p(0, 78, 17), p(0, 78, 20.5)], 4.85, 0x896738, 24)
    led.quad(p(-1.45, 76.55, 20.65), p(1.45, 76.55, 20.65),
      p(1.45, 79.45, 20.65), p(-1.45, 79.45, 20.65), gold)
  }
  tier(0, 17, 58, 58, 5)
  tier(17, 3, 59, 53)
  tier(20, 7, 46, 46, 2)
  shell.block(0, 19.8, 0, 106, .5, 106, navy)
  shell.block(0, 27, 0, 92.8, .35, 92.8, steel)
  const light = new Surface()
  halo(light, 0, 319, 1, 9, 9, 0xff4e52)
  for (let i = 0; i < 8; i++) halo(light, 0, 104 + i * 22, 22, 34, 6, 0x237eaa)
  batch(root, shell, .75, null, false)
  batch(root, glass, 1.45, windows, false)
  batch(root, led, 3.8, null, false)
  const beacon = glare(root, light)
  beacon.material.fog = false
  return (z, time) => {
    root.visible = z > -1820
    beacon.material.opacity = .76 + .24 * cos(time * 4)
  }
}

function scoreboard() {
  return paint(1536, 384, (g, w, h) => {
    g.fillStyle = '#080f28'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#3d7397'
    g.lineWidth = 5
    g.strokeRect(9, 9, w - 18, h - 18)
    g.fillStyle = '#163c68'
    g.fillRect(15, 16, w - 30, 94)
    g.textAlign = 'center'
    g.font = '900 64px system-ui'
    g.fillStyle = '#fff9c8'
    g.fillText('臺 北 大 巨 蛋    /    T A I P E I    D O M E', 768, 88)
    for (const [y, row] of [[174, '123456789RHE'], [257, '00201000–350'], [339, '03100200–681']]) {
      g.font = 'bold 55px monospace'
      g.fillStyle = y === 174 ? '#91d4ff' : '#fff5be'
      for (let i = 0; i < row.length; i++) g.fillText(row[i], 306 + 97 * i, y)
      g.font = '900 51px system-ui'
      g.fillText(y === 174 ? 'TEAM' : y === 257 ? '大   直' : '信   義', 138, y)
      g.fillStyle = '#2c4060'
      g.fillRect(16, y + 16, w - 32, 3)
    }
    g.fillStyle = '#bbdefb'
    for (let i = 0; i < h; i += 5) {
      g.fillStyle = '#02061740'
      g.fillRect(0, i, w, 1.3)
    }
  })
}

function stands() {
  const rand = rng(8721)
  return paint(1024, 256, g => {
    g.fillStyle = '#142440'
    g.fillRect(0, 0, 1024, 256)
    for (let y = 0; y < 256; y += 16) {
      for (let x = 0; x < 1024; x += 12) {
        if (x % 256 < 25) {
          g.fillStyle = '#6c7d96'
          g.fillRect(x, y, 12, 13)
          continue
        }
        g.fillStyle = '#235483'
        g.fillRect(x, y + 3, 10, 12)
        if (rand() < .18) continue
        g.fillStyle = ['#2c6f9e', '#eee2c5', '#262938', '#b9433a', '#4c4283', '#78789b'][Math.floor(rand() * 6)]
        g.fillRect(x, y + 6, 10, 9)
        g.fillStyle = rand() < .65 ? '#f7b683' : '#cea483'
        g.fillRect(x + 2, y + 1, 6, 6)
        g.fillStyle = rand() < .07 ? '#c3ffff' : '#1e2533'
        g.fillRect(x + 2, y, 6, 3)
      }
    }
  }, true)
}

function infield(parent) {
  const rand = rng(589)
  const map = paint(1024, 1024, g => {
    for (let j = 0; j < 32; j++) {
      g.fillStyle = j % 2 ? '#38734e' : '#2a6340'
      g.fillRect(j * 32, 0, 32, 1024)
    }
    g.fillStyle = '#aa6043'
    g.beginPath()
    g.arc(309, 714, 248, -PI * .75, -PI * .25)
    g.lineTo(309, 714)
    g.fill()
    g.fillStyle = '#42805a'
    g.beginPath()
    g.moveTo(309, 688)
    g.lineTo(382, 615)
    g.lineTo(309, 542)
    g.lineTo(236, 615)
    g.closePath()
    g.fill()
    g.fillStyle = '#c47654'
    for (const [x, y] of [[309, 615], [309, 714], [210, 615], [408, 615], [309, 516]]) {
      g.beginPath()
      g.arc(x, y, 18, 0, tau)
      g.fill()
      g.fillStyle = '#efe8d0'
      g.fillRect(x - 3, y - 3, 6, 6)
      g.fillStyle = '#c47654'
    }
    g.lineWidth = 2
    g.strokeStyle = '#fff5d1'
    g.beginPath()
    g.moveTo(-20, 385)
    g.lineTo(309, 714)
    g.lineTo(638, 385)
    g.stroke()
    g.fillStyle = '#ffffff13'
    for (let i = 0; i < 49000; i++) g.fillRect(rand() * 1024, rand() * 1024, 2, 1)
  })
  const turf = new Surface()
  for (const side of [-1, 1]) {
    const x = side < 0 ? -98 : 4.8, end = x + 93.2
    turf.quad(vec(x, .03, 98), vec(end, .03, 98), vec(end, .03, -98), vec(x, .03, -98),
      0xffffff, 93.2 / 196)
    if (side > 0) for (let i = turf.uvs.length - 8; i < turf.uvs.length; i += 2) turf.uvs[i] += 102.8 / 196
  }
  batch(parent, turf, 1.05, map)
}

function dome(parent, windows, glare) {
  const root = group(parent, 0, 0, -2320)
  const inside = group(root)
  const shell = new Surface(), glass = new Surface(), led = new Surface()
  const seats = new Surface(), bowl = new Surface(), strip = new Surface(), halos = new Surface()
  const rand = rng(941)
  const count = 128
  const point = (j, r, y) => vec(r * sin(j * tau / count), y, r * .89 * cos(j * tau / count))
  const courseBand = (mesh, j, r, h, R, H, tint, u, v) =>
    mesh.quad(point(j, r, h), point(j + 1, r, h), point(j + 1, R, H), point(j, R, H), tint, u, v)
  function belt(mesh, radius, y, width, tint) {
    for (let j = 0; j < count; j++) courseBand(mesh, j, radius, y, radius, y + width, tint)
  }

  // The oval skin swells over the glass concourse. Folded panels catch
  // alternating strips of cool skylight and amber architectural lighting.
  const rib = (j, k, inset = 0) => {
    const t = k / 17 * PI / 2
    return point(j, 175 * cos(t) - inset, 21 + 68 * sin(t))
  }
  for (let j = 0; j < count; j++) {
    for (let k = 0; k < 17; k++) {
      const a = rib(j, k), b = rib(j + 1, k), c = rib(j + 1, k + 1), d = rib(j, k + 1)
      const fold = a.clone().lerp(c, .5).addScaledVector(up, .45)
      const colour = new T.Color(0x859bbe).multiplyScalar(
        (.44 + .24 * sin(j * .3 + k * .21) + rand() * .11) * (1 + .33 * cos(j * .93)))
      shell.quad(a, b, fold, d, colour)
      shell.quad(c, d, fold, b, colour.multiplyScalar(.64))
      if (k < 14 && j % 2 === 0) shell.tube([a, d], .18, steel, 4)
    }
    // Leave actual openings through the wall and all three seating tiers.
    const open = (radius) => Math.abs(point(j + .5, radius, 0).x) < 16
    if (!open(161)) {
      courseBand(glass, j, 161, 0, 167, 20, 0xc7dcff, .1, .1875)
      shell.tube([point(j, 162, 0), point(j, 168, 21)], .41, steel)
      if (j % 2 === 0) led.tube([point(j, 162.5, 0), point(j, 168.5, 21)], .11, gold)
    }
    courseBand(shell, j, 166, 18, 175, 21, 0x72839c)
    if (j % 4 === 0) {
      const path = Array.from({ length: 17 }, (_, k) => rib(j, k, 1.4).addScaledVector(up, -2))
      bowl.tube(path, .72, 0x344364, 5)
      for (let k = 1; k <= 14; k++) {
        const low = path[k].clone().addScaledVector(up, -2.8)
        bowl.tube([path[k - 1], low, path[k + 1]], .18, 0x677595, 4)
        bowl.tube([path[k - 1].clone().addScaledVector(up, -2.8), low], .28, 0x536284, 4)
      }
    }

    for (let n = 0; n < 3; n++) {
      const r = 86 + n * 23, y = 2.2 + n * 13.7
      if (open(r)) continue
      courseBand(seats, j, r, y, r + 20, y + 11, n === 1 ? 0xffdfd0 : 0xbbdbff, 1 / 16, 1)
      // Continue the seat texture across adjacent sectors.
      for (let q = seats.uvs.length - 8; q < seats.uvs.length; q += 2) seats.uvs[q] += j / 16
      courseBand(bowl, j, r, y - (n === 0 ? 2.2 : 4), r, y, navy)
      courseBand(bowl, j, r + 20, y + 11, r + 23, y + 11, steel)
      courseBand(strip, j, r - .12, y - 1.64, r - .12, y - .25, j % 8 < 4 ? 0x1656b8 : 0x771273)
      courseBand(strip, j, r - .2, y - .34, r - .2, y - .25, pearl)
      if (j % 4 === 0) {
        bowl.tube([point(j, r, y + .7), point(j, r + 20, y + 11.7)], .17, 0xa9bad2)
      }
    }
  }
  belt(led, 175.2, 21, .7, ice)
  belt(led, 173.6, 30, .38, gold)
  belt(led, 168.2, 40, .51, sky)
  belt(shell, 166.2, 16, 2, navy)
  for (const [r, y] of [[152, 48], [117, 66], [65, 77], [19, 81]]) {
    belt(bowl, r, y, 1.8, navy)
    belt(strip, r - .5, y, .31, ice)
  }
  // A luminous marquee crowns the entry, unobstructed down the race line.
  shell.block(0, 23, 156, 78, 14, 9, deep)
  sign(root, vec(0, 23, 160.6), 73, 13.4, label('臺 北 大 巨 蛋', 'T A I P E I     D O M E', '#f4e5be'))
  for (const y of [15.8, 30]) led.block(0, y, 160.6, 79, .3, .7, gold)
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        const x = side * 14.2, z = end * (86 + j * 8.5)
        bowl.block(x, 8.1, z, 1.1, 16.2, 1.15, steel)
        strip.block(x - side * .61, 8, z, .22, 15.8, .51, j % 2 === 0 ? gold : ice)
        if (side > 0) {
          bowl.block(0, 15.6, z, 29, .87, 1.2, steel)
          strip.block(0, 15.12, z, 27.9, .14, .74, j % 2 === 0 ? ice : gold)
        }
      }
      bowl.block(14.85 * side, 7.7, end * 114, .28, 15.4, 56, navy)
      for (const h of [1.2, 13.8]) strip.block(14.66 * side, h, end * 114, .12, .15, 56, sky)
      bowl.block(14.2 * side, 1, end * 42.5, .57, 2, 85, navy)
      strip.block(13.88 * side, 1.94, end * 42.5, .11, .12, 85, ice)
      for (let j = 0; j < 12; j++) {
        const x = side * 13.87, z = end * (3 + j * 7.3)
        for (const dy of [-.48, .48]) {
          strip.tube([vec(x, .94 + dy, z + .75), vec(x, .94, z - .75)], .105, gold)
        }
      }
    }
  }

  // Truss-mounted light banks: the individual luminaires still read as a
  // bank at a distance, with a single additive draw for the spill.
  for (let i = 0; i < 24; i++) {
    const j = (i + .5) * count / 24
    const a = point(j - 1.4, 96, 40), b = point(j + 1.4, 96, 40)
    for (const tip of [a, b]) bowl.tube([tip, tip.clone().addScaledVector(up, 38)], .18, steel)
    const lamp = (t, y) => a.clone().lerp(b, t).addScaledVector(up, y)
    bowl.quad(lamp(0, 0), lamp(1, 0), lamp(1, 4), lamp(0, 4), navy)
    for (let row = 0; row < 3; row++) for (let col = 0; col < 12; col++) {
      const t = (col + .5) / 12, y = .68 + row * 1.28
      const offset = vec(-sin(tau * j / count), 0, -cos(tau * j / count)).multiplyScalar(.14)
      strip.quad(...[lamp(t - .031, y - .46), lamp(t + .031, y - .46),
        lamp(t + .031, y + .46), lamp(t - .031, y + .46)].map(p => p.add(offset)), pearl)
    }
    const p = lamp(.5, 1.8)
    halo(halos, p.x, p.y, p.z + .45, 20, 12, 0x9ad7ff)
  }
  bowl.block(0, 26, -87, 64, 17, 4, 0x080f1e)
  for (const side of [-1, 1]) bowl.block(side * 28, 9, -87, 2, 18, 3, steel)
  sign(inside, vec(0, 26, -84.9), 62, 15.5, scoreboard())
  infield(inside)
  batch(root, shell)
  batch(root, glass, .84, windows)
  batch(root, led, 3.6)
  batch(inside, seats, 1.15, stands())
  batch(inside, bowl)
  batch(inside, strip, 3.3)
  glare(inside, halos)
  return z => {
    root.visible = Math.abs(z + 2320) < 1260
    inside.visible = Math.abs(z + 2320) < 590
  }
}

// Miramar. The two rim trusses rotate as a unit. Each suspended car has
// a world-up basis so that the cabins hang level around the full orbit.
function miramar(parent, windows, glare) {
  const root = group(parent, -120, 0, -9570)
  const shell = new Surface(), glass = new Surface(), trim = new Surface()
  const title = label('美 麗 華 百 樂 園', 'M I R A M A R', '#fbbe70')
  for (let tier = 0; tier < 3; tier++) {
    const y = tier * 14, radius = 70 - tier * 7
    shell.block(0, y + 7, 0, radius * 2, 14, radius * 2, tier ? 0x332f46 : navy)
    for (let face = 0; face < 4; face++) {
      const p = (x, h, out = 0) => vec(x, y + h, radius + .1 + out).applyAxisAngle(up, face * PI / 2)
      glass.quad(p(-radius, .5), p(radius, .5), p(radius, 11), p(-radius, 11), 0xffdaba, .95, 3 / 32)
      for (let i = -6; i <= 6; i++) {
        const x = radius * i / 7
        shell.tube([p(x, 0), p(x, 13)], .62, steel)
        if (!(i % 2)) trim.tube([p(x, 1, .58), p(x, 11, .58)], .14, gold)
      }
      for (const h of [11.5, 13.75]) {
        trim.quad(p(-radius, h), p(radius, h), p(radius, h + .21), p(-radius, h + .21), tier === 1 ? 0xff8669 : ice)
      }
      if (tier === 2 && face < 2) sign(root, p(0, 7, .98), 62, 11.6, title, face * PI / 2)
    }
  }
  batch(root, shell)
  batch(root, glass, 1.25, windows)
  batch(root, trim, 3)
  const axle = group(root, 0, 104)
  axle.rotation.y = .56
  const supports = new Surface(), pylons = new Surface(), lamps = new Surface()
  for (const side of [-1, 1]) {
    for (const foot of [-1, 1]) {
      const a = vec(foot * 30, -62, side * 17), b = vec(0, 0, side * 7)
      supports.tube([a, b], [2.5, 1.35], 0x757da2, 10)
      supports.block(a.x, a.y + 1, a.z, 8, 3.2, 7, navy)
      const offset = vec(0, 0, side * 2)
      pylons.tube([a.clone().add(offset), b.clone().add(offset)], .41, ice)
    }
  }
  supports.tube([vec(0, 0, -10), vec(0, 0, 10)], 5.2, steel, 32)
  const rotor = group(axle)
  const spokes = new Surface(), light = new Surface()
  const count = 48
  const rim = (i, radius, z) => vec(radius * cos(i * tau / count), radius * sin(i * tau / count), z)
  for (const s of [-1, 1]) {
    for (const r of [43, 47.8]) {
      const path = Array.from({ length: count * 2 + 1 }, (_, i) => rim(i / 2, r, s * 2.8))
      spokes.tube(path, .45, 0x737da5)
    }
    for (let i = 0; i < count; i++) {
      const c = new T.Color().setHSL((.48 + .49 * (.5 + .5 * sin(tau * i / count))) % 1, .96, .58)
      const p = (j, r) => rim(i + j, r, s * 3.2)
      spokes.tube([p(0, 1.5), p(0, 47.8)], .22, steel)
      light.tube([p(0, 5), p(0, 43)], i % 3 ? .16 : .43, c, 5)
      light.tube([p(0, 47.8), p(.5, 43), p(1, 47.8)], .3, i % 2 ? ice : c, 5)
      light.tube([p(0, 47.8), p(1, 47.8)], .49, c, 5)
      if (s === 1) {
        spokes.tube([rim(i, 47.8, -3.8), rim(i, 47.8, 3.8)], .29, steel)
        const bulb = p(0, 46)
        halo(lamps, bulb.x, bulb.y, 4, 7, 7, c)
      }
    }
  }
  for (const r of [3, 5, 8]) {
    const path = Array.from({ length: count + 1 }, (_, i) => rim(i, r, 10.2))
    pylons.tube(path, .38, r === 8 ? ice : 0xffc085)
  }
  for (let i = 0; i < count; i++) {
    pylons.quad(rim(i, 3, 10), rim(i + 1, 3, 10), rim(i + 1, .01, 10), rim(i, .01, 10), pearl)
  }
  halo(lamps, 0, 0, 11, 17, 17, gold)
  batch(axle, supports)
  batch(axle, pylons, 3)
  batch(rotor, spokes)
  batch(rotor, light, 4.25)
  glare(rotor, lamps)

  const cab = new Surface()
  cab.tube([vec(0, 0, 0), vec(0, -1.15, 0)], .17, steel)
  cab.tube([vec(0, -1, 0), vec(0, -1.5, 0), vec(0, -3.35, 0), vec(0, -4, 0)],
    [.82, 1.65, 1.65, .8], 0x963066, 10)
  cab.tube([vec(0, -1.55, 0), vec(0, -3, 0)], 1.68, 0x253e5f, 10)
  for (const y of [-1.5, -3]) cab.tube([vec(0, y, 0), vec(0, y - .15, 0)], 1.71, gold, 10)
  for (let i = 0; i < 6; i++) {
    const x = 1.64 * sin(i * PI / 3), z = 1.64 * cos(i * PI / 3)
    cab.tube([vec(x, -1.5, z), vec(x, -3, z)], .1, steel, 4)
  }
  const cars = new T.InstancedMesh(cab.geometry(), new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide
  }), count)
  cars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cars.boundingSphere = new T.Sphere(vec(0, 0, 0), 54)
  axle.add(cars)
  const transform = new T.Matrix4()
  return (z, time) => {
    root.visible = Math.abs(z + 9570) < 1180
    if (!root.visible) return
    rotor.rotation.z = time * .055
    for (let i = 0; i < count; i++) {
      const theta = i * tau / count + rotor.rotation.z
      cars.setMatrixAt(i, transform.setPosition(47.8 * cos(theta), 47.8 * sin(theta), 0))
    }
    cars.instanceMatrix.needsUpdate = true
  }
}

export function createNightLandmarks(scene, course) {
  const windows = curtainWall(), glare = createGlare()
  const xinyi = tower(scene, windows, glare)
  const stadium = dome(scene, windows, glare)
  const wheel = miramar(scene, windows, glare)
  return (pose, race) => {
    const z = pose.p.z
    xinyi(z, race.time)
    stadium(z)
    wheel(z, race.time)
  }
}
