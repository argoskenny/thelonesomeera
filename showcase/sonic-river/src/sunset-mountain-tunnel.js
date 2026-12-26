import * as T from 'three'
import { PI, paint, rng, vec, Surface } from './bank-geometry.js'

const { sin, cos, abs } = Math
const level = 13.065, length = 720, spring = 2.5, radius = 6.95, rise = 6
const concrete = 0xaaa9a0, pearl = 0xe2dfce, trim = 0xd1cabe, slate = 0x555955
const vermilion = 0x99412f, dark = 0x2e3436, ochre = 0xf9ac27
const lit = new T.Color(2.58, 1.94, 1.18)
const smooth = T.MathUtils.smoothstep

// Shared boundary with the mountain grid at either mouth of the tunnel.
export function portalHeight(x) {
  return (level + 12.32) * (1 - smooth(abs(x + 9), 21, 102))
}

const vault = (x, a, z, out = 0) => vec(x + (radius + out) * cos(a), spring + (rise + out) * sin(a), z)

function portal(wall, metal, lights, z, dir) {
  const face = z + dir * .8
  for (const x of [-18, 0]) {
    const outer = 7.78
    for (const side of [-1, 1]) {
      wall.block(x + side * (9 + outer) * .5, 6.02, z, 9 - outer, 12.86, 1.6, trim)
      wall.block(x + side * (radius + outer) * .5, 1.1, z, outer - radius, 2.8, 1.6, pearl)
      metal.block(x + side * (radius + .18), 1.2, face + dir * .11, .36, 2.61, .28, concrete)
    }
    for (let i = 0; i < 48; i++) {
      const a = PI * i / 48, b = PI * (i + 1) / 48
      const p = (u, out, depth = 0) => vault(x, u, face + dir * depth, out)
      const u = p(a, outer - radius), v = p(b, outer - radius)
      wall.quad(u, v, v.clone().setY(12.45), u.clone().setY(12.45), trim)
      wall.quad(p(a, 0), p(b, 0), v, u, i % 4 === 0 ? 0xd7d5c9 : pearl)
      metal.quad(p(a, 0, .22), p(b, 0, .22), p(b, .32, .22), p(a, .32, .22), concrete)
      metal.quad(p(a, 0, .22), p(b, 0, .22), p(b, 0, -1), p(a, 0, -1), slate)
      metal.quad(p(a, .32, .22), p(b, .32, .22), p(b, .32), p(a, .32), trim)
    }
    for (let i = -5; i <= 5; i++) {
      const h = spring + (rise + .81) * Math.sqrt(1 - (i * 1.46 / outer) ** 2)
      metal.block(x + i * 1.46, (h + 12.26) / 2, face + dir * .028, .068, 12.26 - h, .064, 0xaaa7a0)
    }
  }
  for (const side of [-1, 1]) {
    wall.block(-9 + side * 19.5, 6, z, 3, 13, 1.6, concrete)
    metal.block(-9 + side * 20.13, 6.13, face, .63, 12.5, .35, slate)
  }
  for (const [y, width, h, depth, tint] of [
    [12.45, 42.4, .28, 2.1, slate], [12.7, 43, .26, 2.7, concrete],
    [12.91, 43.7, .17, 3.25, vermilion], [13.02, 43.9, .08, 3.48, 0xa55a43]
  ]) metal.block(-9, y, z, width, h, depth, tint)
  // Central refuge, parapets and reflectors, well outside the playable lane.
  metal.block(-9, .12, z + dir * 9, 2.03, .44, 19, concrete)
  for (const side of [-1, 1]) {
    metal.block(-9 + side * .86, .38, z + dir * 9, .22, .27, 18.47, ochre)
    for (let j = 0; j < 5; j++) {
      lights.block(-9 + side * .88, .57, z + dir * (2 + j * 3.7), .16, .1, .14, 0xffc054)
    }
  }
}

function streetSigns(root, solid) {
  const label = paint(1024, 198, (g, w, h) => {
    g.fillStyle = '#d3d2c6'
    g.fillRect(0, 0, w, h)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '900 168px "Kaiti TC", "BiauKai", "Noto Serif TC", serif'
    for (const [i, ch] of [...'自強隧道'].entries()) {
      g.fillStyle = '#fff6e2'
      g.fillText(ch, 150 + i * 242, h * .55)
      g.fillStyle = '#272a27'
      g.fillText(ch, 148 + i * 242, h * .53)
    }
  })
  const panel = (map, x, y, z, width, height) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
    mesh.position.set(x, y, z)
    root.add(mesh)
  }
  solid.block(-9, 10.71, 1.08, 11.12, 2.38, .49, slate)
  solid.block(-9, 10.71, 1.31, 10.89, 2.15, .19, pearl)
  panel(label, -9, 10.71, 1.43, 10.6, 1.99)
  const stripes = paint(256, 384, (g, w, h) => {
    g.fillStyle = '#222522'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = '#ffb81c'
    g.lineWidth = 43
    for (let i = -1; i < 5; i++) {
      g.beginPath()
      g.moveTo(-10, i * 94 + 90)
      g.lineTo(w / 2, i * 94)
      g.lineTo(w + 10, i * 94 + 90)
      g.stroke()
    }
  })
  for (const x of [-26.17, -9, 8.17]) panel(stripes, x, 1.55, 1.11, 1.72, 3.08)
  // Mark the oncoming bore and the keep-right island.
  for (const keepRight of [true, false]) {
    const map = paint(256, 256, g => {
      g.fillStyle = '#f3f1de'
      g.beginPath()
      g.arc(128, 128, 127, 0, 2 * PI)
      g.fill()
      g.fillStyle = keepRight ? '#0e599d' : '#bd2618'
      g.beginPath()
      g.arc(128, 128, 117, 0, 2 * PI)
      g.fill()
      g.fillStyle = '#ffffff'
      if (keepRight) {
        g.translate(128, 128)
        g.rotate(PI / 4)
        g.fillRect(-89, -17, 121, 34)
        g.fill(new Path2D('M17 -64 L92 0 L17 64 Z'))
      } else g.fillRect(47, 106, 162, 44)
    })
    panel(map, keepRight ? -9 : -18, keepRight ? 2.4 : 10.64, keepRight ? 17.53 : 1.07, 1.56, 1.56)
  }
  solid.block(-9, 1.25, 17.44, .14, 2.15, .12, slate)
  // Vent grilles in the spandrel and a pair of small inspection cameras.
  for (const x of [-22.4, -15.8, -2.2, 4.4]) {
    solid.block(x, 10.82, .91, 2.17, .88, .19, dark)
    for (let j = 0; j < 5; j++) solid.block(x, 10.47 + j * .17, 1.04, 2.25, .065, .14, concrete)
  }
  for (const x of [-6, 6]) {
    solid.block(x, 7.89, 1.4, .12, .14, 1.39, slate)
    solid.block(x, 7.73, 2.1, .47, .33, .74, pearl)
    solid.block(x, 7.73, 2.5, .33, .23, .13, dark)
  }
}

// Two independent linings. Broad pools of amber reflection come from the
// lamp spacing, with softer grey tile at the portals and a dark barrel crown.
function lining(wall, metal, lights, x) {
  const lining = (u, d) => {
    const p = vault(x, u, -d)
    const shade = .45 + .22 * cos(u * 2) + .13 * Math.cos(d * PI / 6)
    const c = new T.Color(0x8a7f6e).multiplyScalar(shade)
    c.lerp(new T.Color(0xbdb7a3), 1 - smooth(Math.min(d, length - d), 0, 41))
    return { p, c }
  }
  const arched = new Surface()
  const count = 36, normal = vec(0, -1, 0)
  for (let d = 0; d <= length; d += 6) {
    for (let i = 0; i <= count; i++) {
      const { p, c } = lining(i * PI / count, d)
      const k = arched.positions.length / 3
      arched.vertex(p, normal, c, i / 8, d / 5)
      if (i && d) arched.faces.push(k - count - 2, k - 1, k, k, k - count - 1, k - count - 2)
    }
  }
  const shell = arched.geometry()
  shell.computeVertexNormals()
  for (const side of [-1, 1]) {
    const edge = x + side * radius
    wall.block(edge + side * .16, 1.1, -360, .32, 2.8, length, 0xb9b7a7)
    metal.block(edge - side * .045, 1.25, -360, .12, .23, length, 0x428087)
    metal.block(edge - side * .12, .21, -360, .32, .5, length, slate)
    metal.block(x + side * 5.96, .015, -360, 2.17, .2, length, concrete)
    metal.block(x + side * 4.98, .13, -360, .24, .09, length, trim)
    metal.block(edge - side * .12, 2.54, -360, .26, .18, length, dark)
    metal.block(x + side * 5.14, 5.99, -360, .46, .28, length, dark)
    for (let d = 0; d < length; d += 12) {
      const near = Math.min(d, length - d) < 63
      lights.block(x + side * 5.1, 5.85, -d - 4.6, .39, .17, near ? 8.6 : 5.7, lit)
      lights.block(x + side * 5.01, .21, -d - 1, .13, .1, .65, ochre)
      if (d % 84 === 0) {
        metal.block(edge - side * .17, 1.43, -d - 10, .4, 1.71, 1.13, vermilion)
        lights.block(edge - side * .32, 2.42, -d - 10, .25, .15, .37, 0xff5531)
      }
    }
  }
  for (let d = 12; d < length; d += 24) {
    const path = Array.from({ length: 33 }, (_, i) => vault(x, i * PI / 32, -d, -.04))
    metal.tube(path, .064, slate)
  }
  return shell
}

function cutting(slope, solid, z, dir) {
  // Use the same X samples as the ridge mesh so the retaining walls and
  // the planted crest meet without a seam. Batter the toe towards the road.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) {
      const x0 = -9 + side * (21 + i * 6), x1 = x0 + side * 6
      const h = x => portalHeight(x) - level
      const pt = (x, t) => vec(x, T.MathUtils.lerp(h(x), -level - .32, t), z + dir * t * 14)
      for (let row = 0; row < 8; row++) {
        const shade = (i + row) % 3 === 1 ? 0x827e6c : 0x777768
        const a = row / 8, b = (row + 1) / 8
        slope.quad(pt(x0, a), pt(x1, a), pt(x1, b), pt(x0, b), shade, 1.35, .76)
      }
      solid.tube([pt(x0, 0), pt(x1, 0)], .29, 0x596444)
      if (i < 12) solid.tube([pt(x0, 0), pt(x0, 1)], .13, slate)
    }
    const x = -9 + side * 21
    solid.quad(vec(x, 12.32, z), vec(x, 11.96, z + dir * .22), vec(x, -level - .32, z + dir * 14),
      vec(x, -level - .32, z), concrete)
  }
}

function approach(solid, z, dir) {
  // The opposite carriageway peels off into a street beside the viaduct.
  const road = (d, u, h) => {
    const t = smooth(d, 15, 183)
    const turn = dir > 0 ? -41 * t : 3.55 * smooth(d, 0, 56)
    return vec(-18 + u + turn, h + .02 - level * t, z + dir * d)
  }
  const count = 47
  for (let i = 0; i < count; i++) {
    const d = 4 * i
    function strip(x1, x2, h, color) {
      solid.quad(road(d, x1, h), road(d + 4, x1, h), road(d + 4, x2, h), road(d, x2, h), color)
    }
    strip(-5.6, 5.6, 0, 0x505257)
    if (i % 2) strip(-.08, .08, .03, pearl)
    for (const side of [-1, 1]) {
      strip(side * 4.55, side * 4.72, .035, pearl)
      strip(side * 4.99, side * 5.6, .7, concrete)
      for (const x of [4.99, 5.6]) {
        solid.quad(road(d, side * x, .7), road(d + 4, side * x, .7),
          road(d + 4, side * x, -level), road(d, side * x, -level), slate)
      }
    }
  }
  if (dir < 0) return
  // Taper the pedestrian paths into the shoulders of the race viaduct.
  for (const side of [-1, 1]) {
    const at = (d, w, h) => vec(side * (4.71 + w * (1 - d / 55)), h, d)
    solid.quad(at(0, 0, -.14), at(0, 2.34, -.14), at(50, 2.34, -.14), at(50, 0, -.14), concrete)
    solid.quad(at(0, 2.34, -.14), at(0, 2.34, -1.09), at(50, 2.34, -1.09), at(50, 2.34, -.14), slate)
    solid.tube([at(0, 2.34, .66), at(49, 2.34, .66)], .083, trim)
    for (let d = 1; d < 48; d += 3) solid.tube([at(d, 2.34, -.15), at(d, 2.34, .68)], .071, slate)
  }
}

// The two roads are supported by a single planted embankment. Its shoulders
// taper down to the street at the foot of the viaduct.
function apron(root, rock, { scrub, palm }) {
  const earth = new Surface(), random = rng(1358)
  const shrubs = new T.InstancedMesh(scrub.geometry, scrub.material, 240)
  const bush = new T.Object3D()
  let count = 0
  function plant(p, scale) {
    bush.position.copy(p)
    bush.position.y -= .32
    bush.rotation.y = random() * 2 * PI
    bush.scale.set(1.4 * scale, scale, scale)
    bush.updateMatrix()
    shrubs.setMatrixAt(count++, bush.matrix)
  }
  for (const [z, dir] of [[0, 1], [-length, -1]]) {
    const point = (x, d) => {
      const edge = smooth(abs(x + 9), 20, 37)
      const grade = smooth(d, 19, dir > 0 ? 95 : 67)
      return vec(x, -.23 - 13.38 * (edge + grade - edge * grade), z + dir * d)
    }
    for (let d = 0; d < 96; d += 4) for (let x = -47; x < 29; x += 4) {
      const shade = new T.Color(0x697147).multiplyScalar(.8 + random() * .24)
      earth.quad(point(x, d), point(x + 4, d), point(x + 4, d + 4), point(x, d + 4), shade)
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 33; i++) {
        const x = -9 + side * (19 + random() * 49)
        plant(vec(x, portalHeight(x) - level, z - dir * random() * 2), 1.3 + random() * 2.4)
      }
      for (let i = 0; i < 27; i++) {
        const d = 3 + random() * 47
        const x = -9 + side * (18 + random() * 9)
        if ((side < 0 && dir > 0 && d > 21) || (dir < 0 && x < -24)) continue
        plant(point(x, d), .76 + random() * 1.8)
      }
    }
  }
  shrubs.count = count
  root.add(shrubs, new T.Mesh(earth.geometry(), rock))
  const palms = palm.map(({ geometry, material }) => new T.InstancedMesh(geometry, material, 10))
  for (let i = 0; i < 10; i++) {
    const d = 7 + i % 5 * 11
    const x = i < 5 ? 10 : -28
    const y = -.23 - 13.38 * smooth(d, 19, 95)
    bush.position.set(x, y - .21, d)
    bush.rotation.y = random() * PI * 2
    bush.scale.setScalar(.78 + .19 * random())
    bush.updateMatrix()
    for (const mesh of palms) mesh.setMatrixAt(i, bush.matrix)
  }
  root.add(...palms)
}

function tiles(surface) {
  const random = rng(1972)
  const map = paint(256, 256, g => {
    g.fillStyle = '#958f84'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) {
      const light = 87 + random() * 10
      g.fillStyle = 'hsl(38, 8%,' + light + '%)'
      g.fillRect(i * 32, j * 256 / 12, 30.8, 20.1)
    }
  }, true)
  map.anisotropy = 4
  const geo = surface.geometry()
  const { position, normal, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = abs(normal.getX(i)) > .8 ? position.getZ(i) : position.getX(i)
    uv.setXY(i, u * .26, position.getY(i) * .26)
  }
  return new T.Mesh(geo, new T.MeshStandardMaterial({
    map, vertexColors: true, roughness: .76, side: T.DoubleSide
  }))
}

export function ziqiangTunnel(scene, rock, flora) {
  const group = new T.Group()
  group.name = '自強隧道'
  group.position.set(0, level, -4600)
  const wall = new Surface(), solid = new Surface(), lights = new Surface()
  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .78, metalness: .09, side: T.DoubleSide
  })
  for (const [z, dir] of [[0, 1], [-length, -1]]) {
    portal(wall, solid, lights, z, dir)
    cutting(wall, solid, z, dir)
    approach(solid, z, dir)
  }
  for (const x of [-18, 0]) group.add(new T.Mesh(lining(wall, solid, lights, x), material))
  streetSigns(group, solid)
  solid.block(-18, -.1, -360, 10, .22, length, 0x3c3d3e)
  for (let d = 4; d < length; d += 9) solid.block(-18, .03, -d, .19, .03, 4.4, pearl)
  apron(group, rock, flora)
  group.add(tiles(wall))
  group.add(new T.Mesh(solid.geometry(), material))
  group.add(new T.Mesh(lights.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  scene.add(group)
  return d => { group.visible = d > 3450 && d < 5420 }
}
