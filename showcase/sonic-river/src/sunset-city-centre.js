import * as T from 'three'
import { paint, rng, Surface, vec } from './bank-geometry.js'

function windowMap(office) {
  const random = rng(office ? 4560 : 319)
  return paint(1024, 1024, g => {
    for (let j = 0; j < 16; j++) {
      for (let i = 0; i < 16; i++) {
        const x = i * 64, y = j * 64
        g.fillStyle = office ? '#9f9897' : '#e9dfcb'
        g.fillRect(x, y, 64, 64)
        g.fillStyle = '#564d4b'
        g.fillRect(x, y, 64, 5)
        const panes = office ? ['#657482', '#717d89', '#a89a90', '#827f81', '#566173']
          : ['#405061', '#eae2d7', '#eab276', '#4e575d', '#888888']
        const margin = office ? 0 : 5, h = office ? 49 : 33
        const glaze = g.createLinearGradient(x, y, x, y + 53)
        glaze.addColorStop(0, '#303c4e')
        glaze.addColorStop(.47, panes[Math.floor(random() * 5)])
        glaze.addColorStop(1, random() < .36 ? '#ecac77' : '#656875')
        g.fillStyle = glaze
        g.fillRect(x + margin, y + 6, 62 - margin * 2, h)
        g.fillStyle = office ? '#424c5a' : '#b1adab'
        for (const k of [1, 2]) g.fillRect(x + k * 21, y + 6, 2, h)
        g.fillStyle = '#eee6db'
        g.fillRect(x + 1, y + 6, 1, 48)
        if (!office) {
          g.fillStyle = '#aaaa9f'
          g.fillRect(x, y + 40, 64, 18)
          g.fillStyle = '#635a53'
          for (let c = 0; c < 12; c++) g.fillRect(x + c * 5 + 3, y + 36, 1.5, 16)
          g.fillRect(x, y + 36, 64, 2.5)
          g.fillRect(x, y + 51, 64, 3)
          if (random() < .75) {
            g.fillStyle = '#ede5d4'
            g.fillRect(x + 36, y + 37, 22, 14)
            g.fillStyle = '#8a8784'
            g.beginPath()
            g.arc(x + 43, y + 44, 6, 0, Math.PI * 2)
            g.fill()
          }
        } else if (random() < .44) {
          g.fillStyle = '#ffe4bce4'
          g.fillRect(x + 8, y + 14, 20, 1.7)
          g.fillRect(x + 36, y + 14, 20, 1.7)
        }
      }
    }
  }, true)
}

export function asphalt() {
  const random = rng(65476)
  return paint(1024, 1024, g => {
    g.fillStyle = '#756e69'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 2; i++) {
      const x = i * 512
      g.fillStyle = '#c4b8a6'
      g.fillRect(x + 81, 68, 350, 888)
      g.fillStyle = '#b03628'
      g.fillRect(x + 80, 68, 2, 888)
      g.fillRect(x + 429, 68, 2, 888)
      g.fillStyle = '#d3ccc0'
      for (let j = 140; j < 927; j += 46) {
        g.fillRect(x + 43, j, 1.6, 19)
        g.fillRect(x + 468, j, 1.6, 19)
      }
      for (let j = 0; j < 8; j++) {
        g.fillRect(x + 4 + 9 * j, 61, 5, 41)
        g.fillRect(x + 4 + 9 * j, 922, 5, 41)
        g.fillRect(x + 440 + 9 * j, 61, 5, 41)
        g.fillRect(x + 440 + 9 * j, 922, 5, 41)
      }
      g.fillStyle = '#ebaa5a'
      g.fillRect(x, 115, 2.3, 794)
    }
    for (let i = 0; i < 58000; i++) {
      g.fillStyle = random() < .5 ? '#ffeed336' : '#2d273027'
      g.fillRect(random() * 1024, random() * 1024, 1.58, 1.58)
    }
  }, true)
}

function building(block, x, z, w, d, floors, office, random) {
  const material = office ? block.curtain : block.balcony
  const frame = block.frame, h = floors * (office ? 3.96 : 3.3)
  const tint = [0xfbf5e4, 0xe8ded4, 0xbec3c0, 0xe9c29d, 0xeadbd4][Math.floor(random() * 5)]
  const trim = office ? 0x929396 : tint
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => vec(x + a * w / 2, 0, z + b * d / 2))
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    material.quad(a, b, vec(b.x, h, b.z), vec(a.x, h, a.z), tint,
      Math.round((i % 2 ? d : w) / (office ? 2.77 : 3.51)) / 16, floors / 16)
    const u = Math.floor(random() * 16) / 16, v = Math.floor(random() * 16) / 16
    for (let j = material.uvs.length - 8; j < material.uvs.length; j += 2) {
      material.uvs[j] += u
      material.uvs[j + 1] += v
    }
  }
  frame.block(x, h + .24, z, w + .5, .58, d + .5, trim, true)
  if (Math.abs(x) > 246) return
  for (const v of corners) frame.block(v.x, h * .5, v.z, .52, h, .53, trim, true)
  frame.block(x, h + 1.94, z, w * .42, 3.35, d * .47, 0xaea69e, true)
  if (office) {
    for (let j = 4; j < floors; j += 6) frame.block(x, j * 3.96, z, w + .55, .45, d + .55, 0xa0a4a6)
    if (floors > 20) {
      frame.block(x, h + 3.61, z, w * .76, 6.28, d * .73, 0x6e777e, true)
      frame.block(x, h + 6.74, z, w * .79, .48, d * .76, 0xbaa99c, true)
      frame.block(x, h + 11, z, .43, 8.4, .43, 0x8c837a, true)
      frame.block(x, h + 15.27, z, .64, .46, .64, 0xd13612)
    }
  } else {
    if (Math.abs(x) < 130) {
      for (let j = 1; j < floors; j++) {
        frame.block(x, j * 3.3, z + d * .5 + .2, w * .92, .19, 1.12, trim)
        frame.block(x - Math.sign(x) * (w * .5 + .22), j * 3.3, z, 1.25, .22, d * .9, trim)
      }
    }
    const tank = level => vec(x + w * .31, h + level, z + d * .35)
    frame.tube([tank(.4), tank(.86), tank(3.3), tank(3.6), tank(3.74)], [.9, 1.17, 1.17, .91, .12], 0xadaca8, 12)
    for (const y of [1.3, 2.82]) frame.tube([tank(y), tank(y + .1)], 1.21, 0x72767b, 12)
  }
}

export function skyline(place, materials, course) {
  const random = rng(46623)
  const facade = map => new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .59, metalness: .16 })
  const curtain = facade(windowMap(true)), balcony = facade(windowMap(false))
  for (const [begin, end] of [[-350, 1250], [5320, 7200]]) {
    for (let row = begin; row < end; row += 280) {
      const block = { curtain: new Surface(), balcony: new Surface(), frame: new Surface() }
      for (let s = row + 20; s < Math.min(row + 280, end - 17); s += 40) {
        if (Math.abs(s - 5555) < 27) continue
        for (let i = -11; i < 11; i++) {
          const x = (i + .5) * 47 + (random() - .5) * 3
          if (x < 0 && x > -210 && s > -30 && s < 326) continue
          if ((s < 396 || s >= 5320 && s < 5890) && Math.abs(x) < 46) continue
          if (random() < .12) continue
          const w = 19 + random() * 17, d = 22 + random() * 12
          if (!course.clearance(x, -s, Math.hypot(w, d) / 2 + 3.46, Infinity)) continue
          const office = random() < (s < 5400 ? .49 : .62)
          let floors = Math.floor(office ? 8 + random() ** 2 * 26 : 4 + random() * 9)
          if (s < 420 && x < 0 && x > -255) floors = Math.min(floors, 8)
          building(block, x, -s, w, d, floors, office, random)
        }
      }
      const group = new T.Group()
      for (const [layer, material] of [[block.frame, materials.stone], [block.curtain, curtain], [block.balcony, balcony]]) {
        if (layer.faces.length) group.add(new T.Mesh(layer.geometry(), material))
      }
      place(group, row - 1110, row + 562)
    }
  }
  const hillside = { curtain: new Surface(), balcony: new Surface(), frame: new Surface() }
  for (let s = 3450; s < 4560; s += 42) {
    for (const side of [-1, 1]) {
      if (side > 0 && s > 3790 && s < 4230) continue
      const x = side * 153
      if (course.clearance(x, -s, 25, Infinity)) {
        building(hillside, x, -s, 23 + random() * 8, 28, 3 + Math.floor(random() * 7), false, random)
      }
    }
  }
  const homes = new T.Group()
  homes.add(new T.Mesh(hillside.frame.geometry(), materials.stone), new T.Mesh(hillside.balcony.geometry(), balcony))
  place(homes, 2640, 4830)
}

export function metro(place, materials) {
  const structure = new Surface(), train = new Surface(), glass = new Surface()
  const z = -5555, y = 15.3
  structure.block(0, y - 1.36, z, 1140, 1.54, 5.65, 0x807771)
  structure.block(0, y - .53, z, 1140, .72, 9.22, 0xb5b2aa)
  for (const side of [-1, 1]) {
    structure.block(0, y + .12, z + side * 4.57, 1140, .76, .42, 0xbfbaae)
    structure.block(0, y - .73, z + side * 4.62, 1140, .19, .18, 0x235797)
    for (const k of [1.32, 2.68]) structure.block(0, y - .12, z + side * k, 1140, .24, .13, 0x686461)
  }
  for (let x = -556; x <= 560; x += 41) {
    const column = level => vec(x, level, z)
    structure.tube([column(0), column(y - 4.32), column(y - 2.7)], [1.54, 1.28, 1.92], 0xb0a89c, 12)
    structure.block(x, y - 2.56, z, 4.64, 1.11, 7.28, 0x9a948b)
    structure.block(x, y - 1.97, z, 5.43, .42, 7.96, 0xb9b3aa)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 20, c = z + 1.98
    train.block(x, y + .56, c, 19.97, .71, 2.51, 0x28282a)
    train.block(x, y + 2.28, c, 19.64, 3.11, 3.09, 0xd2d5d2)
    train.block(x, y + 3.94, c, 18.78, .34, 2.62, 0xa4a5a3)
    for (const side of [-1, 1]) {
      train.block(x, y + 1.5, c + side * 1.57, 19.64, .39, .08, 0x1553a1)
      glass.block(x, y + 2.64, c + side * 1.57, 19.57, 1.46, .06, 0x1e3343)
      for (let j = 0; j < 4; j++) {
        const door = x + j * 4.81 - 8.92
        train.block(door, y + 2.19, c + side * 1.61, 1.42, 2.53, .12, 0x8e9293)
        for (const offset of [-1, 1]) {
          glass.block(door + offset * .325, y + 2.57, c + side * 1.69, .47, 1.04, .065, 0x2e414f)
          glass.block(door + 2.42 + offset * .76, y + 2.56, c + side * 1.62, 1.37, 1.13, .06, 0x6a717a)
        }
      }
    }
  }
  const bridge = new T.Mesh(structure.geometry(), materials.stone), cars = new T.Group()
  cars.add(new T.Mesh(train.geometry(), materials.metal), new T.Mesh(glass.geometry(), materials.glass))
  place(bridge, 4550, 5810)
  place(cars, 4750, 5810)
  return time => { cars.position.x = 520 - ((time - 59) * 22 + 2600) % 1040 }
}

// Roadside arcades give the station and the elevated metro a human scale.
export function shoppingStreet(place, materials, atlas) {
  const signs = new T.MeshStandardMaterial({ map: atlas, side: T.DoubleSide, roughness: .6 })
  const random = rng(4465), ids = [1, 2, 3, 4, 5, 8, 9, 11, 12, 14, 15]
  for (const [begin, end, sides] of [[53, 361, [1]], [5334, 5860, [-1, 1]]]) {
    const structure = new Surface(), glass = new Surface(), shops = new Surface()
    for (const side of sides) {
      for (let s = begin; s < end; s += 24) {
        if (Math.abs(s - 5555) < 20 || random() < .21) continue
        const x = side * 35, z = -s, h = 9.24 + Math.floor(random() * 4) * 3.4
        const paint = [0xe6d4bd, 0xaa7864, 0xc6b4a5, 0xe0ccb0][Math.floor(random() * 4)]
        structure.block(x, h / 2, z, 18, h, 23.7, paint, true)
        structure.block(x, h + .21, z, 18.9, .43, 24, 0x827d71)
        structure.block(x - side * 10.7, 4.22, z, 3.9, .43, 23.91, 0xd3c2a8)
        structure.block(x - side * 10.7, 4.79, z, 3.6, .76, 23.66, 0x645048)
        for (let floor = 6.9; floor < h; floor += 3.4) {
          glass.block(x, floor, z, 18.34, 2.4, 23.78, 0x49525e)
          for (let u = -11; u <= 11; u += 2.75) {
            structure.block(x - side * 9.29, floor, z + u, .35, 2.51, .46, paint)
          }
          structure.block(x - side * 9.7, floor - 1.19, z, 1.62, .22, 23.94, 0xeee0c9)
          structure.block(x - side * 10.3, floor - .24, z, .15, .13, 23.8, 0x756153)
        }
        for (let j = -1; j <= 1; j++) {
          const mid = z + j * 7.84, id = ids[Math.floor(random() * ids.length)]
          structure.block(x - side * 11.88, 2.06, mid + 3.72, .54, 4.15, .47, 0xb6ab9e)
          for (const [offset, y, height, top, source] of [[9.07, .08, 3.91, 110, 304], [12.6, 3.96, 1.34, 0, 106]]) {
            const point = (a, b) => vec(x - side * offset, y + height * b, mid + side * 3.84 * a)
            shops.quad(point(-1, 0), point(1, 0), point(1, 1), point(-1, 1), 0xffffff)
            const u = id % 4 * 512 + 2, v = 2048 - ((id >> 2) * 512 + top + 2)
            shops.uvs.splice(-8, 8, ...[u, v - source + 4, u + 408, v - source + 4, u + 408, v, u, v].map(n => n / 2048))
          }
        }
      }
    }
    const block = new T.Group()
    block.add(new T.Mesh(structure.geometry(), materials.stone), new T.Mesh(glass.geometry(), materials.glass),
      new T.Mesh(shops.geometry(), signs))
    place(block, begin - 560, end + 240)
  }
}
