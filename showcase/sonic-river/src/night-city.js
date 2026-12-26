import * as T from 'three'
import { Surface, vec, rng } from './bank-geometry.js'
import { aura, cityBlock, signColour, storeAtlas, windows } from './night-city-atlas.js'

const land = [[-300, 4350], [8300, 10120], [10780, 13800]]
const districts = [[-65, 540], [9290, 9840], [12610, 13340]]
const leds = [0xffb765, 0x5adaff, 0x4e91ff, 0xae85ff, 0xff698c, 0xffc496]
const light = (hex, power = 1) => new T.Color(hex).multiplyScalar(power)

function pool(surface, x, y, z, w, d, color) {
  surface.quad(vec(x - w, y, z + d), vec(x + w, y, z + d),
    vec(x + w, y, z - d), vec(x - w, y, z - d), color)
}

function front(surface, x, y, z, w, h, color) {
  surface.quad(vec(x - w / 2, y, z), vec(x + w / 2, y, z),
    vec(x + w / 2, y + h, z), vec(x - w / 2, y + h, z), color)
}

// The street axis is shared with the riding course, but distant buildings
// stay in their own city grid even when the cycleway turns above their roofs.
function tower(batch, rand, x, z, w, d, floors, office, base = 0) {
  const glass = office ? batch.office : batch.flat
  const frame = batch.solid
  const h = floors * (office ? 3.95 : 3.1), top = base + h
  const paint = light(office ? 0xceeaff : 0xffe5d0, .65 + rand() * .85)
  const trim = [0x35405e, 0x262e4b, 0x1c304b, 0x534455][Math.floor(rand() * 4)]
  const accent = light(leds[Math.floor(rand() * leds.length)], 1.85)
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([u, v]) => vec(x + u * w / 2, base, z + v * d / 2))
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    const spans = Math.round((i % 2 ? d : w) / (office ? 2.55 : 3.25))
    const tint = paint.clone().multiplyScalar(i % 2 ? .72 : 1)
    glass.quad(a, b, vec(b.x, top, b.z), vec(a.x, top, a.z), tint, spans / 16, floors / 16)
    const u = Math.floor(rand() * 16) / 16, v = Math.floor(rand() * 16) / 16
    for (let j = glass.uvs.length - 8; j < glass.uvs.length; j += 2) {
      glass.uvs[j] += u
      glass.uvs[j + 1] += v
    }
  }
  pool(frame, x, top, z, w / 2, d / 2, trim)
  const close = Math.abs(x) < 170
  const ornate = office && floors > 16
  if (close || ornate) {
    frame.block(x, top + .5, z, w + .55, 1, d + .55, trim, true)
    frame.block(x, top + 1.05, z, w + .35, .13, d + .35, ornate ? accent : 0x566081, true)
    if (ornate) {
      const plant = 3 + 6 * rand()
      frame.block(x, top + plant / 2 + 1, z, w * .72, plant, d * .75, 0x222d4a, true)
      frame.block(x, top + plant + 1, z, w * .73, .4, d * .76, accent, true)
      if (rand() < .6) {
        frame.block(x, top + plant + 6, z, .38, 10, .38, 0x496589, true)
        frame.block(x, top + plant + 11, z, .52, .68, .52, light(0xff1533, 3))
      }
    } else {
      frame.block(x - w * .2, top + 2, z, w * .38, 2.8, d * .35, 0x2b3654, true)
    }
  }
  if (close) {
    for (const p of corners) frame.block(p.x, base + h / 2, p.z, .43, h, .44, trim, true)
    if (office) {
      const skip = 4 + Math.floor(rand() * 5)
      for (let i = skip; i < floors; i += skip) {
        frame.block(x, base + i * 3.95, z, w + .55, .52, d + .55, trim)
      }
      if (ornate && rand() < .4) {
        for (const u of [-1, 1]) {
          front(frame, x + u * w * .42, top - h * .6, z + d / 2 + .04, .17, h * .6, accent)
        }
      }
    } else {
      const side = Math.sign(x)
      for (let i = 1; i < floors; i++) {
        frame.block(x - side * (w / 2 + .32), base + i * 3.1, z, .85, .17, d * .86, trim)
      }
      if (rand() < .7) {
        const point = y => vec(x + w * .22, top + y, z + d * .28)
        frame.tube([point(.95), point(1.28), point(3.5), point(3.78), point(3.82)], [.86, 1, 1, .7, .02], 0x69728c, 12)
        for (const a of [1.55, 3.1]) frame.tube([point(a), point(a + .09)], 1.02, 0x303957, 12)
      }
    }
  }
}

function skyline(course, batch, begin, end) {
  const random = rng(11987 + begin)
  for (let s = begin + 24; s < end - 22; s += 48) {
    if (Math.abs(s - 3450) < 31 || Math.abs(s - 1734) < 31 || Math.abs(s - 551) < 26) continue
    if (s > 10070 && s < 10830) continue
    for (let column = 0; column < 12; column++) {
      for (const sign of [-1, 1]) {
        const x = (57 + column * 43 + random() * 5) * sign
        const z = -s + random() * 6 - 3
        // Sightlines to Taipei 101, the Dome plaza and the Ferris wheel.
        if (s >= -25 && s < 1170 && x > 0 && x < 228) continue
        if (s > 1815 && s < 2825 && Math.abs(x) < 225) continue
        if (s > 8960 && s < 9700 && x < 0 && x > -226) continue
        if (s >= 10780 && s < 12470 && x > -42 && x < 370) continue
        if (random() < .12) continue
        const w = 21 + random() * 16, d = 25 + 14 * random()
        if (!course.clearance(x, z, Math.hypot(w, d) / 2 + 3.2, Infinity)) continue
        const highRise = s < 1760 || s > 8360 && s < 9980 || s > 10780 && s < 12490
        const office = random() < (highRise ? .62 : .19)
        let floors = Math.floor(office ? 8 + random() ** 1.65 * (highRise ? 39 : 19) : 4 + random() * 10)
        if (s < 540 && x > -110) floors = Math.min(floors, 12)
        tower(batch(s), random, x, z, w, d, floors, office)
      }
    }
  }
}

export function createNightCity(scene, course) {
  const map = cityBlock()
  const materials = {
    solid: new T.MeshBasicMaterial({ vertexColors: true }),
    flat: new T.MeshBasicMaterial({ map: windows(false), vertexColors: true }),
    office: new T.MeshBasicMaterial({ map: windows(true), vertexColors: true }),
    shops: new T.MeshBasicMaterial({ map: storeAtlas(), vertexColors: true }),
    glow: new T.MeshBasicMaterial({
      map: aura(), vertexColors: true, transparent: true, blending: T.AdditiveBlending,
      depthWrite: false, side: T.DoubleSide, forceSinglePass: true
    })
  }
  const groups = []
  const add = (layers, s, range) => {
    const group = new T.Group()
    for (const name in layers) {
      if (!layers[name].faces.length) continue
      const geometry = layers[name].geometry()
      if (name === 'solid') {
        const { normal, color } = geometry.attributes
        // Bake the moonlit and shadowed sides of the roof trim and street furniture.
        for (let i = 0; i < normal.count; i++) {
          const gain = .75 + .28 * normal.getY(i) - .17 * normal.getX(i) + .12 * normal.getZ(i)
          color.setXYZ(i, color.getX(i) * gain, color.getY(i) * gain, color.getZ(i) * (gain + .06))
        }
      }
      group.add(new T.Mesh(geometry, materials[name]))
    }
    scene.add(group)
    groups.push({ s, range, group })
    return group
  }
  const blocks = new Map()
  function batch(s) {
    const centre = Math.floor(s / 288) * 288 + 144
    if (!blocks.has(centre)) blocks.set(centre, { solid: new Surface(), flat: new Surface(), office: new Surface() })
    return blocks.get(centre)
  }
  function groundTile(begin, end, left, right) {
    const width = right - left, depth = end - begin
    const road = map.clone()
    road.repeat.set(width / 96, depth / 96)
    road.offset.set(.5 + left / 96, .5 - end / 96)
    const ground = new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: road }))
    ground.position.set((left + right) / 2, 0, -(begin + end) / 2)
    scene.add(ground)
  }
  for (const [begin, end] of land) {
    if (begin === 10780) {
      // Let the river reach underneath both ends of the floating detour.
      groundTile(begin, 10808, -912, 11)
      groundTile(10808, 12420, -912, -7)
      groundTile(begin, 12420, 315, 912)
      groundTile(12420, end, -912, 912)
    } else groundTile(begin, end, -912, 912)
    skyline(course, batch, begin, end)
  }
  for (const [begin, end] of districts) highStreet(course, batch, add, begin, end)
  promenade(add, 440, 530, true, [1])
  promenade(add, 1900, 2080, false)
  promenade(add, 2540, 2740, false)
  promenade(add, 9290, 9670, true)
  const express = metro(add, course, 1734, 22, 24)
  const local = metro(add, course, 3450, 12, 45)
  const cab = taxi()
  const traffic = [[1, 51], [-1, 119], [1, 321], [-1, 451]].map(([side, offset]) => ({
    side, offset, car: add(cab, 255, 575)
  }))
  for (const [s, layers] of blocks) add(layers, s, 1220)
  blocks.clear()
  return (pose, race) => {
    const progress = -pose.p.z
    for (const { s, range, group } of groups) group.visible = Math.abs(progress - s) < range
    express(race.time)
    local(race.time)
    for (const { side, offset, car } of traffic) {
      if (!car.visible) continue
      const s = ((offset + side * race.time * 12 + 90) % 770 + 770) % 770 - 90
      const turn = Math.max(0, s - 542)
      const angle = Math.min(Math.PI / 2, turn / 9)
      const x = 10 + 9 * (1 - Math.cos(angle)) + turn - angle * 9
      car.position.set(x * side, 0, -Math.min(s, 542) - 9 * Math.sin(angle))
      car.rotation.y = side > 0 ? Math.PI - angle : angle
    }
  }
}

// Use the same atlas tile for the window, the fascia and the projecting sign.
function artwork(surface, index, [left, top, width, height]) {
  const x = index % 4 * 512 + left, y = (index >> 2) * 512 + top
  const u = (x + 2) / 2048, v = 1 - (y + height - 2) / 2048
  const U = (x + width - 2) / 2048, V = 1 - (y + 2) / 2048
  surface.uvs.splice(-8, 8, u, v, U, v, U, V, u, V)
}

function storefront({ solid, shops, glow }, side, z, depth, index, blade, random) {
  const market = index >= 8, closed = random() < .12
  const output = closed ? .35 : (.74 + random() * .38) * (market ? .82 : 1.17)
  const warm = light(index % 3 ? 0xffdbaf : 0x9adbff, 1.42 * output)
  const colour = light(signColour(index), 1.43 * output)
  const fascia = (x, y, w, h, tint) => {
    const corner = (a, b) => vec(side * x, y + b * h, z + side * a * w / 2)
    shops.quad(corner(-1, 0), corner(1, 0), corner(1, 1), corner(-1, 1), tint)
  }
  // Recessed storefronts, illuminated arcade soffits and stone piers.
  solid.block(side * 17, 1.65, z, .53, 3.25, depth, 0x252235, true)
  fascia(16.72, .21, depth - .42, 2.92, light(0xffece0, output * .76))
  artwork(shops, index, closed ? [98, 416, 314, 96] : [0, 110, 412, 304])
  solid.block(side * 14.76, 3.37, z, 4.48, .43, depth, 0x453653)
  solid.block(side * 14.3, 3.12, z, .22, .09, depth - .7, warm)
  solid.block(side * 12.91, 3.99, z, .82, 1.4, depth - .08, 0x1c1934)
  fascia(12.47, 3.37, depth - .35, 1.19, light(0xffffff, output))
  artwork(shops, index, [0, 0, 412, 106])
  solid.block(side * 12.42, 3.24, z, .14, .12, depth, warm)
  solid.block(side * 13.17, 1.63, z + depth / 2 - .24, .58, 3.1, .46, 0x6b6982)
  solid.block(side * 13.17, .57, z + depth / 2 - .24, .64, .86, .55, 0x363756)
  pool(glow, side * 14.19, .20, z, 2.02, depth * .63, light(0xffbf71, output * .21))
  pool(glow, side * 11.73, .026, z, 4.55, depth * .86, light(signColour(index), .39))
  if (!blade || closed) return
  const signZ = z + depth * (random() * .72 - .36)
  const h = 4.75 + 2.89 * random()
  for (const y of [5.34, h + 4.5]) {
    solid.block(side * 14.33, y, signZ, 4.5, .18, .22, 0x65637b)
  }
  solid.block(side * 11.68, 4.94 + h / 2, signZ, 1.68, h + .12, .53, 0x262037)
  solid.block(side * 11.68, 4.94 + h / 2, signZ, 1.75, h - .09, .26, colour)
  front(shops, side * 11.68, 4.94, signZ + .29, 1.59, h, light(0xffffff, output * 1.42))
  artwork(shops, index, [420, 0, 92, 482])
  front(glow, side * 11.68, 3.14, signZ + .34, 4.9, h + 3.6, light(signColour(index), .13))
}

function nightStall({ solid, glow, shops }, side, z, index) {
  const enamel = light(signColour(index), .7)
  const point = (x, y, d) => vec(side * x, y, z + side * d)
  const middle = 10.79 * side
  // Castors, enamel panels, vendor medallions and a rolled steel worktop.
  solid.block(middle, .6, z, 1.42, .75, 4.27, enamel)
  solid.block(middle, 1.05, z, 1.58, .11, 4.4, 0xa8abbd)
  solid.block(middle, .24, z, 1.5, .09, 4.34, 0x4a405d)
  solid.block(middle, 2.29, z, .14, .08, 4.09, light(0xffde9c, 1.6))
  front(shops, middle, .32, z + 2.16, .61, .61, 0xffecdb)
  artwork(shops, index, [0, 416, 96, 96])
  shops.quad(point(10.04, .36, -1.86), point(10.04, .36, 1.86), point(10.04, .91, 1.86), point(10.04, .91, -1.86), 0xead6cb)
  artwork(shops, index, [0, 0, 412, 106])
  for (const d of [-2, 2]) {
    for (const x of [10.09, 11.49]) {
      solid.block(x * side, 1.36, z + d, .059, 2.21, .059, 0xac9c94)
      solid.tube([point(x - .066, .15, d), point(x + .076, .15, d), point(x + .078, .15, d)],
        [.15, .15, .016], 0x161429, 7)
    }
  }
  // Bamboo steamers alternate with trays and illuminated display cases.
  if (index % 2) {
    const pot = y => point(10.55, y, .94)
    solid.tube([pot(1.1), pot(1.64), pot(1.72), pot(1.75)], [.42, .42, .35, .015], 0xab6a36, 12)
    for (const y of [1.26, 1.44, 1.61]) solid.tube([pot(y), pot(y + .04)], .43, 0xffb55f, 12)
  } else {
    solid.block(middle, 1.39, z, .88, .56, 1.57, 0x344355)
    for (const y of [1.21, 1.49]) solid.block(middle, y, z, .97, .13, 1.62, 0xffb85a)
    solid.block(middle, 1.72, z, 1.04, .09, 1.7, 0xb1b7ba)
  }
  // Both sides of the canvas are visible from the low follow camera.
  for (let j = 0; j < 9; j++) {
    const a = j * .5 - 2.25
    const A = point(9.66, 2.3, a), B = point(9.66, 2.3, a + .5)
    const C = point(11.83, 2.89, a + .5), D = point(11.83, 2.89, a)
    solid.quad(A, B, C, D, j % 2 ? enamel : 0xffdaa4)
    solid.quad(D, C, B, A, j % 2 ? enamel : 0xffdaa4)
  }
  const corner = (x, y) => vec(x * side, y, z + 2.25)
  solid.quad(corner(10.79 - 1.085 * side, 2.25), corner(10.79 + 1.085 * side, 2.25),
    corner(10.79 + 1.085 * side, 2.6 + .295 * side), corner(10.79 - 1.085 * side, 2.6 - .295 * side), enamel)
  front(shops, middle, 1.96, z + 2.26, 2.17, .44, 0xffdec5)
  artwork(shops, index, [0, 0, 412, 106])
  shops.quad(point(9.63, 1.87, -2.25), point(9.63, 1.87, 2.25), point(9.63, 2.39, 2.25), point(9.63, 2.39, -2.25), 0xffd3bc)
  artwork(shops, index, [0, 0, 412, 106])
  const lamp = y => point(9.9, y, 1.84)
  solid.tube([lamp(1.27), lamp(1.4), lamp(1.64), lamp(1.9), lamp(2.02)],
    [.11, .24, .28, .24, .11], light(0xff4318, 1.72), 10)
  solid.tube([lamp(1.2), lamp(1.31)], .12, 0xffbe64, 8)
  front(glow, 9.9 * side, .57, lamp(1).z + .24, 2.24, 2.25, light(0xff5017, .35))
  pool(glow, 9.92 * side, .04, z, 3.54, 4.48, light(0xff8228, .3))
}

function highStreet(course, batch, add, begin, end) {
  const random = rng(11443 + begin)
  const market = begin > 11000, dazhi = begin > 9000 && !market
  const span = market ? 18 : 25.5
  for (let start = begin; start < end; start += span * 6) {
    const stop = Math.min(end, start + span * 6)
    const details = { solid: new Surface(), shops: new Surface(), glow: new Surface() }
    const { solid } = details
    for (const side of [-1, 1]) {
      const sightline = side > 0 && begin < 0
      let lot = start
      for (let block = 0; block < 6; block++) {
        const edge = start + span * (block + 1) + (block === 5 ? 0 : (random() - .5) * span * .22)
        const s = (lot + edge) / 2, z = -s, depth = edge - lot - .66
        lot = edge
        if (s > stop || block === 4 || dazhi && side < 0 && s < 9680 || sightline && s > 420) continue
        if (!course.clearance(side * 10.1, z, 3.5, Infinity)) continue
        const facade = batch(s)
        const floors = sightline ? (s > 240 ? 2 : 3) : Math.floor(3 + random() * (market ? 3 : 10))
        tower(facade, random, side * 25.6, z, 18, depth, floors, !market && random() < .61, 4.7)
        facade.solid.block(side * 26, 2.32, z, 18, 4.69, depth, 0x211e37, true)
        solid.block(side * 23.64, .08, z, 22.95, .2, depth + .66, 0x3d3c56, true)
        solid.block(side * 12.15, .14, z, .22, .11, depth + .66, 0xa84a4d)
        const entries = market ? 2 : 3, each = depth / entries
        let idx = Math.floor(8 * random())
        if (block === 5 || block === 0) {
          for (let j = 0; j < 3; j++) {
            front(details.shops, side * (20.16 + j * 5.8), .22, z + depth / 2 + .01, 5.7, 3.56, 0x87a8d0)
            artwork(details.shops, idx, [0, 110, 412, 304])
          }
        }
        for (let j = 0; j < entries; j++) {
          idx = (idx + Math.floor(random() * 7) + 1) % 8
          const mid = z - depth / 2 + each * (j + .5)
          const blade = sightline && s > 220 ? false : random() < (market ? .58 : .44)
          storefront(details, side, mid, each, idx + (market ? 8 : 0), blade, random)
          if (market && random() < .86) nightStall(details, side, mid + random() * 1.6 - .8, idx + 8)
        }
      }
    }
    add(details, (start + stop) / 2, 505)
  }
}

function promenade(add, begin, end, park, sides = park ? [-1] : [-1, 1]) {
  const solid = new Surface(), glow = new Surface()
  for (const side of sides) {
    const centre = -(begin + end) / 2
    solid.block(19 * side, .08, centre, 16, .18, end - begin, 0x394362, true)
    solid.block(11 * side, .135, centre, .16, .15, end - begin, 0x986073)
    for (let s = begin + 5; s < end - 5; s += 15) {
      const x = 13.2 * side, z = -s
      const flag = Math.floor(s / 15) % 2 ? 0x9c2843 : 0x2f6fad
      solid.block(x, 4, z, .14, 8, .14, 0x546489)
      solid.block(x, 7.86, z, .29, .33, .29, light(0xffebbf, 2))
      front(glow, x, 6.45, z + .16, 2.85, 2.85, light(0xffbd7b, .49))
      if (park) {
        // Lit seating at the open edge of the wheel forecourt.
        solid.block(x, 1.05, z - 4.6, .75, .12, 3.5, 0x80534d)
        solid.block(x, .7, z - 4.6, .45, .88, 3.2, 0x30263a, true)
        solid.block(x - side * .37, .93, z - 4.6, .07, .05, 3.1, light(0xffd785, 2))
      } else {
        const tab = x - .9 * side
        solid.block(tab, 7.59, z, 2.03, .065, .09, 0x8b8fa3)
        front(solid, tab, 2.7, z, 1.68, 4.86, flag)
        for (let j = 0; j < 4; j++) {
          const a = tab - .72 + j * .39
          solid.quad(vec(a, 3.57, z + .025), vec(a + .17, 3.57, z + .025),
            vec(a + .42, 4.71, z + .025), vec(a + .25, 4.71, z + .025), 0xf7ede0)
        }
        for (const y of [6.4, 6.64]) front(solid, tab, y, z + .025, 1.32, .13, 0xffbf7c)
      }
      pool(glow, x, .19, z, 4, 7, light(park ? 0x96ccff : flag, .36))
    }
  }
  add({ solid, glow }, (begin + end) / 2, 700)
}

// Elevated blue-striped rolling stock passes over the approach to the Dome
// and under the rooftop jump. Keep all supports outside the racing corridor.
function metro(add, course, s, y, phase) {
  const solid = new Surface(), deck = new Surface()
  const z = -s
  deck.block(0, y - 1.95, z, 1140, 1.7, 5.1, 0x232c46)
  deck.block(0, y - .71, z, 1140, .98, 8.95, 0x424c6a)
  for (const sign of [-1, 1]) {
    deck.block(0, y - .12, z + sign * 4.4, 1140, .61, .32, 0x586889)
    deck.block(0, y - .75, z + sign * 4.54, 1140, .075, .1, light(0x58b9ff, 1.85))
    for (const dz of [1.28, 2.64]) deck.block(0, y - .11, z + sign * dz, 1140, .23, .18, 0x637c9b)
  }
  for (let x = -552; x < 570; x += 48) {
    if (!course.clearance(x, z, 5, Infinity)) continue
    deck.block(x, (y - 3) * .5, z, 2.38, y - 3, 3.34, 0x343e60, true)
    deck.block(x, y - 3.3, z, 4.26, 1.33, 6.22, 0x475576)
    deck.block(x, y - 2.4, z, 5.28, .66, 7.19, 0x2d3b5f)
    deck.block(x, y - 1.5, z + 2.62, 2.85, .16, .2, light(0xffb870, 2.5))
  }
  add({ solid: deck }, s, 1020)
  for (let car = 0; car < 6; car++) {
    const x = (car - 2.5) * 20, c = z + 1.95
    solid.block(x, y + .54, c, 19.8, .63, 2.53, 0x11162e)
    solid.block(x, y + 2.22, c, 19.55, 3.03, 3.02, 0x919bb3)
    solid.block(x, y + 3.82, c, 18.55, .35, 2.64, 0x565d79)
    solid.block(x, y + 1.46, c, 19.58, .47, 3.08, 0x1a529a)
    solid.block(x, y + 2.46, c, 19.59, 1.44, 3.1, 0x132540)
    for (const dir of [-1, 1]) {
      for (let door = 0; door < 4; door++) {
        const p = x + door * 4.83 - 8.93
        solid.block(p, y + 2.12, c + dir * 1.55, 1.32, 2.36, .074, 0x6b768f)
        for (const half of [-1, 1]) {
          solid.block(p + half * .32, y + 2.44, c + dir * 1.61, .44, .89, .06, 0xffe0b5)
          solid.block(p + 2.41 + half * .73, y + 2.44, c + dir * 1.58, 1.3, 1.01, .055, light(0xffefd3, 1.5))
        }
      }
    }
  }
  const train = add({ solid }, s, 783)
  return time => { train.position.x = ((time - phase) * 19 + 2600) % 1040 - 520 }
}

function taxi() {
  const solid = new Surface(), glow = new Surface()
  // Cross-sections from the rocker panel up through the bonnet and roof.
  const shell = (w, y, nose, tail) => [
    [-w + .17, nose], [w - .17, nose], [w, nose - .22], [w, tail + .21],
    [w - .17, tail], [-w + .17, tail], [-w, tail + .21], [-w, nose - .22]
  ].map(([x, z]) => vec(x, y, z))
  const yellow = 0xffad15
  let rim = shell(.81, .19, 2.04, -2.02)
  function wrap(row, colour) {
    for (let i = 0; i < 8; i++) {
      const next = (i + 1) % 8
      solid.quad(rim[i], rim[next], row[next], row[i], light(colour, i % 2 ? .67 : 1))
    }
    rim = row
  }
  wrap(shell(.91, .36, 2.23, -2.19), 0x211c34)
  wrap(shell(.93, .72, 2.18, -2.13), 0xb97010)
  wrap(shell(.84, .88, 1.89, -1.98), yellow)
  wrap(shell(.83, .94, 1.19, -1.73), 0xffc944)
  wrap(shell(.69, 1.49, .49, -1.08), 0x19314f)
  wrap(shell(.55, 1.55, .34, -.91), yellow)
  pool(solid, 0, 1.55, -.29, .55, .63, yellow)
  solid.block(0, 1.66, -.34, .66, .22, .27, 0xffe9a8)
  front(solid, 0, .41, 2.24, .93, .24, 0x131321)
  front(solid, 0, .41, 2.25, .38, .16, 0xe4dacf)
  for (const sign of [-1, 1]) {
    const x = .64 * sign
    solid.block(x, .61, 2.18, .38, .14, .11, light(0xd0f6ff, 4))
    solid.block(x, .7, -2.16, .42, .16, .1, light(0xff1126, 2.4))
    front(glow, x, -.03, 2.27, 1.6, 1.32, light(0xc5f1ff, .85))
    pool(glow, x, .033, 3, .86, 3, light(0xbbdfff, .46))
    pool(glow, x, .033, -2.5, .73, 1.75, light(0xff1f11, .56))
    for (const z of [-1.37, 1.41]) {
      const hub = p => vec(p * sign, .33, z)
      solid.tube([hub(.74), hub(.94), hub(.96), hub(.962)], [.31, .33, .32, .08], 0x0b0d1a, 12)
      solid.tube([hub(.96), hub(.97), hub(.98)], [.21, .19, .001], 0x657189, 12)
    }
  }
  return { solid, glow }
}
