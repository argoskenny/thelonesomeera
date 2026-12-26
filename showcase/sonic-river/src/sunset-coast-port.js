import * as T from 'three'
import { Surface, paint, vec, rng, tau } from './bank-geometry.js'
import { tide } from './sunset-coast-sea.js'

const ivory = 0xffebc2, white = 0xf8f3df, blue = 0x176f95, navy = 0x193c4a
const red = 0xc13e24, steel = 0x939288, dark = 0x403d36, ochre = 0xffb22f, wood = 0x794128
const colour = [0x994c42, 0xd4a975, 0xe8c473, 0x629b91, 0x7094a1, 0xb66e4e, 0x9d9f6c, 0xbd847a]

function mesh(parent, geometry, material) {
  const model = new T.Mesh(geometry, material)
  model.receiveShadow = true
  parent.add(model)
  return model
}

function annulus(out, x, y, z, radius, thickness, tint) {
  const points = Array.from({ length: 29 }, (_, i) => {
    const angle = i * tau / 28
    return vec(x + radius * Math.cos(angle), y, z + radius * Math.sin(angle))
  })
  out.tube(points, thickness, tint, 6)
}

// Octagonal masonry tower, iron gallery, glazed lantern and fluted roof.
// The keeper's cottage and a stepped stone apron follow the same foundation.
function lighthouse(out, x, y, s) {
  const z = -s
  const lift = (h, a, depth, r, tint, sides = 12) =>
    out.tube([vec(x, y + h, z), vec(x, y + h + depth, z)], [a, r], tint, sides)
  out.block(x, y / 2 - 1.8, z, 22, y + 3.8, 24, 0x998875)
  for (let j = 0; j < 3; j++) out.block(x, y + .27 + j * .44, z, 18 - j, .54, 20 - j, ivory)
  for (let j = 0; j < 6; j++) {
    const radius = 5.2 - j * .33
    lift(1.5 + j * 4.4, radius, 4.4, radius - .33, j === 1 || j === 3 ? 0x22282a : white, 8)
    lift(1.5 + j * 4.4, radius + .08, .2, radius + .08, steel, 8)
    out.block(x, y + 3.7 + j * 4.4, z + radius - .2, .78, 1.46, .39, navy)
  }
  lift(27.4, 3.2, 1.6, 4.28, white)
  lift(29, 4.35, .4, 4.35, dark, 24)
  lift(29.4, 4.35, .1, .01, dark, 24)
  for (const h of [29.92, 30.61]) annulus(out, x, y + h, z, 4.18, .073, steel)
  for (let j = 0; j < 20; j++) {
    const a = j * tau / 20, X = x + Math.cos(a) * 4.18, Z = z + Math.sin(a) * 4.18
    out.tube([vec(X, y + 29.38, Z), vec(X, y + 30.62, Z)], .073, steel)
  }
  lift(29.4, 2.79, 1.82, 2.79, white, 16)
  lift(31.22, 2.57, 3.71, 2.57, new T.Color(2.65, 1.51, .45), 16)
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12, X = x + Math.cos(a) * 2.56, Z = z + Math.sin(a) * 2.56
    out.tube([vec(X, y + 31.2, Z), vec(X, y + 35, Z)], .108, dark)
  }
  lift(34.93, 3.12, .46, 3.12, dark, 20)
  lift(35.39, 3.12, 1.76, .73, 0x475558, 20)
  lift(37.15, .73, .84, .46, dark)
  lift(37.99, .23, 2.21, .06, dark)
  house(out, x + (x > 0 ? 1 : -1) * 12, y, z + 2, 7, 7, 1, white, false)
}

function house(out, x, y, z, width, depth, floors, tint, detail) {
  const h = 3.33 * floors, top = y + h
  out.block(x, y - 3.35, z, width + .24, 6.7, depth + .24, 0x86725e)
  out.block(x, y + h / 2, z, width, h, depth, tint, true)
  out.block(x, top - .14, z, width + .51, .33, depth + .44, ivory)
  const peak = top + 1.36
  for (const side of [-1, 1]) {
    const eave = z + side * (depth / 2 + .48)
    out.quad(vec(x - width / 2 - .35, top, eave), vec(x + width / 2 + .35, top, eave),
      vec(x + width / 2 + .35, peak, z), vec(x - width / 2 - .35, peak, z), side < 0 ? 0x8d4923 : 0xbe572e)
    const edge = x + side * width / 2
    out.quad(vec(edge, top, z - depth / 2), vec(edge, top, z + depth / 2),
      vec(edge, peak, z + .01), vec(edge, peak, z - .01), tint)
    if (detail) {
      const X = x + side * (width / 2 + .2)
      out.tube([vec(X, top, eave), vec(X, peak, z), vec(X, top, z - side * (depth / 2 + .48))], .15, red)
    }
  }
  const columns = Math.max(2, Math.round(width / 3.3))
  for (let i = 0; i < floors; i++) {
    const Y = y + i * 3.33 + 1.86, front = z + depth / 2
    for (let j = 0; j < columns; j++) {
      const X = x - width / 2 + width * (j + .5) / columns
      const sash = i === 0 && j === 0
      out.block(X, Y - (sash ? .42 : 0), front + .055, 1.68, sash ? 2.8 : 1.77, .14, sash ? wood : navy)
      if (detail) {
        out.block(X, Y + .97, front + .16, 2.12, .15, .63, ivory)
        out.block(X, Y, front + .14, .08, 1.72, .09, ivory)
      }
    }
    for (let j = 0; j < 2; j++) {
      const Z = z + (j - .5) * depth * .5
      out.block(x + width / 2 + .06, Y, Z, .14, 1.74, 1.92, navy)
      if (detail) {
        out.block(x + width / 2 + .17, Y + .96, Z, .55, .19, 2.1, ivory)
        out.block(x + width / 2 + .15, Y, Z, .07, 1.73, .09, ivory)
      }
    }
  }
  if (detail) {
    const X = x + width * .27
    out.tube([vec(X, top + .35, z + .18), vec(X, peak + 1.73, z + .18),
      vec(X, peak + 1.96, z + .18)], [.84, .84, .015], steel, 10)
    out.tube([vec(x - width * .3, top, z), vec(x - width * .3, top + 4, z)], .053, dark, 4)
    out.block(x - width * .3, top + 3.81, z, 2.81, .056, .08, dark)
  }
}

function trawler() {
  const out = new Surface()
  const shape = [[-11, .12, 2.94], [-8, 2.43, 2.37], [-5, 2.87, 1.87],
    [1, 2.97, 1.64], [8, 2.72, 1.66], [9, 2.41, 1.73]]
  const chine = (i, t, sign) => {
    const [z, width, h] = shape[i]
    return vec(width * (.74 + t * .26) * sign, (h + 1.24) * t - 1.24, z)
  }
  for (let i = 1; i < shape.length; i++) {
    for (const side of [-1, 1]) {
      for (const [a, b, tint] of [[0, .61, 0x1f3f56], [.61, .91, 0x2095ac], [.91, 1, red]]) {
        out.quad(chine(i - 1, a, side), chine(i, a, side), chine(i, b, side), chine(i - 1, b, side), tint)
      }
    }
    out.quad(chine(i - 1, 1, 1), chine(i, 1, 1), chine(i, 1, -1), chine(i - 1, 1, -1), wood)
  }
  for (const j of [0, 5]) out.quad(chine(j, 0, -1), chine(j, 1, -1), chine(j, 1, 1), chine(j, 0, 1), blue)
  out.block(0, 2.63, -.72, 4.09, 2.33, 5.27, white)
  out.block(0, 4.52, -1.02, 3.62, 1.66, 4.38, white)
  out.block(0, 5.44, -1.02, 4.32, .23, 4.82, blue)
  for (const side of [-1, 1]) {
    out.block(side * 1.83, 4.58, -.72, .12, 1.14, 3.76, navy)
    out.block(side * .82, 4.58, -3.22, 1.38, 1.16, .14, navy)
    out.block(side * .82, 4.58, 1.21, 1.38, 1.16, .14, navy)
    const pivot = vec(side * 2, 2.2, 5), tip = vec(side * 4.8, 9, 7)
    out.tube([pivot, tip], [.19, .093], blue)
    out.tube([tip, vec(0, 10.1, .23), vec(side * 2, 1.96, -6)], .033, dark, 4)
    out.tube([vec(side * 2.74, 2.68, -5.1), vec(side * 2.74, 2.43, 8)], .084, white)
    for (let j = 0; j < 6; j++) out.block(side * 2.74, 2.14, -5 + j * 2.55, .09, .99, .09, white)
    for (let j = 0; j < 3; j++) out.block(side * 1.32, 2.1, 3 + j * 1.36, 1.12, 1.12, 1.13, j % 2 ? blue : ochre)
  }
  out.tube([vec(0, 5, 0), vec(0, 11, 0)], [.16, .097], steel)
  out.block(0, 8.21, 0, 3.45, .18, .16, white)
  out.quad(vec(0, 9.46, 0), vec(2.3, 9.14, .33), vec(2.21, 10.5, .44), vec(0, 10.78, 0), red)
  return out.geometry()
}

function turbine() {
  const blade = new Surface()
  blade.tube([vec(0, 0, -1.7), vec(0, 0, 1.42), vec(0, 0, 2.44)], [1.8, 1.83, .14], white, 14)
  for (let j = 0; j < 3; j++) {
    const axis = vec(0, 0, 1)
    const p = (r, w, h) => vec(w, r, h).applyAxisAngle(axis, j * tau / 3)
    const foil = [[1, -.59, .59, .6], [6, -1.9, .88, .39], [20, -.56, 1, .13], [24, .07, 1.13, .08], [27, .85, 1.26, .04]]
    for (let i = 1; i < foil.length; i++) {
      const [a, l, r, h] = foil[i - 1], [b, L, R, H] = foil[i]
      for (const sign of [-1, 1]) {
        const tint = i === 4 ? red : white
        blade.quad(p(a, l, -h), p(a, r * .3, h * sign), p(b, R * .3, H * sign), p(b, L, -H), tint)
        blade.quad(p(a, r * .3, h * sign), p(a, r, h), p(b, R, H), p(b, R * .3, H * sign), tint)
      }
    }
  }
  return blade.geometry()
}

// Model the street at the level of the elevated cycleway: shade canopies,
// exposed drains, window cages, condensers and shop signs facing arrivals.
function waterfront(group, out, lite) {
  const names = ['海產', '小卷', '冰品', '漁具', '魚丸', '鮮魚']
  const signs = paint(768, 256, g => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '900 98px system-ui'
    for (const [i, name] of names.entries()) {
      const x = i*128
      g.fillStyle = ['#a63220', '#12646d', '#254c76'][i%3]
      g.fillRect(x, 0, 128, 256)
      g.strokeStyle = '#fff6d3'
      g.lineWidth = 4
      g.strokeRect(x+9, 8, 110, 240)
      g.fillStyle = '#fff0bd'
      for (let j = 0; j < 2; j++) g.fillText(name[j], x+64, 76 + 113*j)
    }
  })
  const boards = new Surface()
  for (const i of names.keys()) {
    const z = -12741 - 11.26*i*4
    const x = -80.93, y = 7.2 + (i%2)*1.32
    out.block(x, y, z, 2.43, 4.55, .51, dark)
    for (const h of [-1.74, 1.74]) out.block(x-2.65, y+h, z, 3.46, .12, .2, steel)
    const k = boards.positions.length/3
    for (const v of [0, 1]) for (const u of [0, 1]) {
      const p = vec(x - 1.16 + 2.32*u, y - 2.22 + v*4.44, z+.267)
      boards.vertex(p, vec(0,0,1), new T.Color(white), (i + .008 + .984*u)/6, v)
    }
    boards.faces.push(k,k+1,k+2, k+2,k+1,k+3)
  }
  mesh(group, boards.geometry(), new T.MeshBasicMaterial({ map: signs, side: T.DoubleSide }))
  // The crossarms carry two spans, with sag between poles.
  for (let i = 0; i < 10; i++) {
    const x = -77.6, z = -12732 - 27*i
    out.tube([vec(x,.4,z),vec(x,14,z)], [.24,.14], 0x827e71, 8)
    out.block(x,13.5,z,2.42,.15,.18,dark)
    out.tube([vec(x,10,z),vec(x+1.7,11,z),vec(x+2.24,11,z)], .076, steel, 5)
    out.block(x+2.27,10.91,z,.93,.19,.4,ivory)
    for (const offset of [-1, 1]) {
      out.block(x+offset,13.76,z,.14,.43,.14,white)
      if (i === 9) continue
      const wire = Array.from({ length: 9 }, (_, k) =>
        vec(x+offset, 13.88 - k*(8-k)*.089, z - 27*k/8))
      out.tube(wire, .035, 0x262629, 3)
    }
    if (!lite) {
      for (let j = 0; j < 6; j++) out.tube([vec(x,1.2+j*.4,z),vec(x,1.6+j*.4,z)], .25, j%2 ? dark : ochre, 7)
    }
  }
  for (let j = 0; j < 27; j++) {
    const s = 12711 + 11.25*j
    out.block(-53.8, 2.22, -s, .42, 2.31, .42, j%3 ? ivory : ochre)
    out.block(-53.8, 3.4, -s, .6, .17, .6, dark)
    if (j > 0) out.block(-53.8, 2.93, -s + 5.625, .14, .14, 11.25, steel)
  }
}

function shopfront(out, x, z, width, floors, index, lite) {
  const wall = x + width*.5, shade = [0x275a64,0x9f4227,0x405247,0x76423d][index%4]
  out.block(wall+.12, 2.6, z, .25, 2.98, 7.1, 0x303439)
  for (const side of [-1, 1]) out.block(wall+.16, 2.6, z+side*3.59, .42, 3.27, .33, ivory)
  out.quad(vec(wall,4.54,z-4.43),vec(wall+2.65,3.93,z-4.43),
    vec(wall+2.65,3.93,z+4.43),vec(wall,4.54,z+4.43),shade)
  out.block(wall+2.61,3.75,z,.11,.42,8.93,shade)
  out.block(wall+.14, 1.1 + 1.64*floors, z-4.24, .19, 3.27*floors, .18, steel)
  for (let i = 1; i < floors; i++) {
    const h = 1.1 + 3.33*i
    if ((i+index)%3 === 0) {
      out.block(wall+.38,h+1,z,.81,1.04,1.36,0xd9d3bc)
      out.block(wall+.82,h+1,z,.09,.73,.96,0x515859)
      continue
    }
    out.block(wall+.61,h+.21,z,1.4,.23,8.86,white)
    out.block(wall+1.25,h+1.27,z,.094,.12,8.76,dark)
    const posts = lite ? 4 : 11
    for (let k = 0; k <= posts; k++) {
      out.block(wall+1.25,h+.78,z-4.34+k*8.68/posts,.072,.98,.075,steel)
    }
  }
}

function quay(group, out) {
  out.block(-58, -.7, -12859, 27, 3.6, 328, 0x998a72)
  out.block(-45.3, 1.2, -12859, 1.71, .34, 328, ivory)
  for (const s of [12731, 12822, 12913]) {
    out.block(-18, -.36, -s, 53, 3.15, 5.86, stoneColour(s))
    for (let j = 0; j < 7; j++) {
      const x = -38 + j * 7.1
      out.tube([vec(x, 1.08, -s), vec(x, 1.97, -s)], .27, ochre)
      out.block(x, 2, -s, .84, .18, .43, dark)
    }
  }
  for (const s of [12704, 13013]) {
    out.block(15, -.67, -s, 120, 4.45, 8, steel)
    out.block(15, 1.74, -s, 120, .73, 6, ivory)
    out.block(74, -.41, -s, 10, 4.62, 13, steel)
    out.tube([vec(74, 1.91, -s), vec(74, 8.5, -s)], [2.36, 1.66], s === 12704 ? red : blue, 12)
    out.tube([vec(74, 8.5, -s), vec(74, 9.5, -s)], 1.08, ivory)
  }
  const map = paint(1024, 256, g => {
    g.fillStyle = '#144750'
    g.fillRect(0, 0, 1024, 256)
    g.strokeStyle = '#ffecbc'
    g.lineWidth = 7
    g.strokeRect(11, 11, 1002, 234)
    g.textAlign = 'center'
    g.fillStyle = '#fff6c7'
    g.font = '900 143px system-ui'
    g.fillText('北 海 岸 漁 港', 512, 147)
    g.font = 'bold 49px Arial'
    g.fillText('NORTH COAST  /  FISHING HARBOR', 512, 218, 966)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(12.8, 3.2), new T.MeshBasicMaterial({ map }))
  sign.position.set(-83, 9, -12728)
  sign.rotation.y = .48
  group.add(sign)
  for (const side of [-1, 1]) {
    out.block(-83 + side * 4.53, 4.72, -12728 - side * 2.25, .26, 9.25, .26, dark)
  }
}

function stoneColour(s) {
  return s % 2 ? 0x817965 : 0x9c8a75
}

export function createCoastalVillages(section, course, land, island, islandBeacons, lite) {
  const random = rng(8721)
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: .76, metalness: .09, side: T.DoubleSide })
  const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .43, metalness: .21, side: T.DoubleSide })
  const rotors = [], boats = []
  const propeller = turbine(), hull = trawler()
  const blades = (out, root, x, s, y) => {
    out.tube([vec(x, y - 10, -s), vec(x, y + 49, -s)], [2.15, 1.16], white, 12)
    out.block(x, y + 49, -s, 3.9, 3.2, 7.5, white)
    out.block(x, y + 50.8, -s - 2, .43, .42, .43, red)
    const rotor = mesh(root, propeller, enamel)
    rotor.position.set(x, y + 49, -s + 4.36)
    rotors.push({ rotor, offset: random() * tau, speed: .67 + random() * .19 })
  }
  const fleet = (parent, positions) => {
    const fleet = new T.InstancedMesh(hull, enamel, positions.length)
    fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for (let i = 0; i < positions.length; i++) {
      fleet.setColorAt(i, new T.Color([white,0xffc486,0xaacddb,0xddd5bd,0x8bc5b7][i%5]))
    }
    parent.add(fleet)
    boats.push({ parent, fleet, positions })
  }
  for (const [s, x] of [[11230, 12], [12365, 54]]) {
    const group = section(s, 71)
    const build = new Surface(), y = land(x, s)
    lighthouse(build, x, y + 2.42, s)
    mesh(group, build.geometry(), solid)
  }
  for (const s of [11341, 12560]) {
    const group = section(s, 234)
    const build = new Surface()
    for (let i = 0; i < 5; i++) {
      const d = s - 170 + i * 85, x = -135 - random() * 54
      if (course.clearance(x, -d, 31, 198)) blades(build, group, x, d, land(x, d))
    }
    mesh(group, build.geometry(), solid)
  }
  const port = section(12861, 253)
  const town = new Surface()
  quay(port, town)
  waterfront(port, town, lite)
  for (let j = 0; j < 23; j++) for (let i = 0; i < (lite ? 2 : 3); i++) {
    if (i > 0 && random() < .16) continue
    const x = -90 - 16 * i - random() * 2, s = 12733 + 11.26 * j
    const y = land(x, s) + .05
    const width = 9.4 + random()*2, floors = 2 + Math.floor(random()*3)
    house(town, x, y, -s, width, 8.95, floors, colour[Math.floor(random()*colour.length)], i === 0)
    if (!i) shopfront(town, x, -s, width, floors, j, lite)
  }
  mesh(port, town.geometry(), solid)
  const moored = []
  for (const s of [12731, 12822, 12913]) for (const side of [-1, 1]) {
    for (let j = 0; j < 4; j++) moored.push([-32 + j * 10, s + side * (15.4 + random() * 4), (side > 0 ? Math.PI : 0) + (random() - .5)*.22, .76 + random() * .36])
  }
  fleet(port, moored)
  fleet(section(11713, 187), [[39, 11597, 1.33, 1], [88, 11683, .74, .9], [68, 11845, -.37, 1.22]])
  fleet(section(13630, 310), [[74, 13542, -1.41, 1], [-88, 13460, .42, 1.25], [53, 13747, -.89, 1.35]])
  const islandVillage = section(14535, 557)
  const buildings = new Surface()
  for (const { x, s, y } of islandBeacons) {
    lighthouse(buildings, x, y + 1.32, s)
  }
  for (let i = 0; i < 15; i++) {
    const s = 14415 + 12 * i, x = -22 - random() * 4
    house(buildings, x, island(x, s), -s, 8.2, 7.6, 1 + i % 2, i % 3 ? ivory : shade(i), false)
  }
  for (let i = 0; i < 4; i++) {
    const x = 52 + random() * 15, s = 14611 + i * 67
    blades(buildings, islandVillage, x, s, island(x, s))
  }
  mesh(islandVillage, buildings.geometry(), solid)
  const transform = new T.Object3D()
  return time => {
    for (const { rotor, offset, speed } of rotors) {
      if (rotor.parent.visible) rotor.rotation.z = time * speed + offset
    }
    for (const { fleet, positions, parent } of boats) {
      if (!parent.visible) continue
      for (let i = 0; i < positions.length; i++) {
        const [x, s, yaw, size] = positions[i]
        transform.position.set(x, tide + Math.sin(time * 1.8 + s) * .13, -s)
        transform.rotation.set(.02 * Math.sin(time * 1.6 + s), yaw, .055 * Math.sin(time * 1.77 + x))
        transform.scale.setScalar(size)
        transform.updateMatrix()
        fleet.setMatrixAt(i, transform.matrix)
      }
      fleet.instanceMatrix.needsUpdate = true
    }
  }
}

function shade(i) {
  return colour[i % colour.length]
}
