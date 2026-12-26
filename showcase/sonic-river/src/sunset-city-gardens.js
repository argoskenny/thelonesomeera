import * as T from 'three'
import { paint, polar, rng, Surface, tau, vec } from './bank-geometry.js'
import { frame } from './course.js'

const limestone = 0xe8d6b6, white = 0xfbf0d7, bronze = 0x75563a

function camphor() {
  const r = rng(4257), trunk = new Surface(), crown = new Surface()
  const fork = vec(.19, 2.54, -.15)
  trunk.tube([vec(0, -.34, 0), vec(0, .24, 0), vec(.16, 1.23, -.07), fork, vec(-.33, 5.23, .36)],
    [.71, .49, .32, .43, .08], 0x80634e, 7)
  for (let j = 0; j < 10; j++) {
    const heading = j * 2.399, radius = 2.94 - j * .19
    const end = polar(heading, radius, 3.15 + j * .35)
    if (j < 5) trunk.tube([fork, polar(heading, radius * .56, 2.61 + j * .21), end], [.21, .145, .045], 0x66523f, 4)
    for (let k = 0; k < 5; k++) {
      const a = heading + k * 1.32, base = end.clone().add(polar(a, .32, -.67 + r()))
      const tip = base.clone().add(polar(a, .68 + r(), 2.06 + 1.19 * r()))
      const spread = polar(a + Math.PI / 2, 1.62 + r() * .54)
      const tone = new T.Color(k % 2 ? 0xf3eab4 : 0xb6cf98).multiplyScalar(1.07 + r() * .95)
      crown.quad(base.clone().sub(spread), base.clone().add(spread), tip.clone().add(spread), tip.clone().sub(spread), tone, .5, .5)
      const tile = Math.floor(r() * 4)
      for (let i = crown.uvs.length - 8; i < crown.uvs.length; i += 2) {
        crown.uvs[i] += (tile % 2) * .5
        crown.uvs[i + 1] += (tile >> 1) * .5
      }
    }
  }
  return [trunk.geometry(), crown.geometry()]
}

function shadowMap() {
  return paint(128, 128, g => {
    const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#341c1aaa')
    gradient.addColorStop(.54, '#32261954')
    gradient.addColorStop(1, '#52391e00')
    g.fillStyle = gradient
    g.fillRect(0, 0, 128, 128)
  })
}

export function gardens(place, materials, load, course, terrain, districts) {
  const [wood, leaves] = camphor()
  const canopy = new T.MeshLambertMaterial({ map: load('crown.webp'), vertexColors: true, side: T.DoubleSide, alphaTest: .34 })
  const shade = new T.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false })
  const random = rng(38344)
  const transform = new T.Object3D()
  for (const [begin, end] of districts) {
    const rows = new Map(), rural = begin === 3400 || begin === 7200
    function tree(x, s, scale, box = false) {
      if (s < begin + 7 || s > end - 7) return
      if (s < 230 && x < 0) return
      if (s > 4380 && s < 5510 && x < 0 && x > -66) return
      if (s > 4560 && s < 5355 && Math.abs(x) < 34) return
      if (Math.abs(s - 3620) < 13 || Math.abs(s - 7460) < 13 || Math.abs(s - 5555) < 8) return
      if (s > 7529 && s < 7600 && Math.abs(x) < 94) return
      if (s > 7791 && s < 7929 && x > -184 && x < 47) return
      if (s > 3966 && s < 4066 && x > -26 && x < 128) return
      if (begin === 3400 && Math.abs(x) > 130 && Math.abs(x) < 177 &&
        (x < 0 || s < 3810 || s > 4210)) return
      const y = terrain(x, s)
      if (!course.clearance(x, -s, 5.9 * scale + 2.61, y + 10.1 * scale)) return
      const key = Math.floor(s / 240)
      if (!rows.has(key)) rows.set(key, { trees: [], planters: new Surface(), shadow: new Surface() })
      const { trees, planters, shadow } = rows.get(key)
      transform.position.set(x, y - .06, -s)
      transform.rotation.y = random() * tau
      transform.scale.set(scale, scale * (.83 + random() * .38), scale)
      transform.updateMatrix()
      trees.push(transform.matrix.clone())
      if (box && y === 0) {
        planters.block(x, .28, -s, 3.72, .54, 4.2, 0x917a61, true)
        planters.block(x, .55, -s, 3.96, .18, 4.45, limestone)
        planters.block(x, .69, -s, 3.37, .14, 3.84, 0x607542)
      }
      if (!y) {
        const w = scale * 6.7, d = scale * 4.3
        shadow.quad(vec(x - w, .021, -s + d), vec(x + w, .021, -s + d),
          vec(x + w, .021, -s - d), vec(x - w, .021, -s - d), 0xffffff)
      }
    }
    if (rural) {
      for (let s = begin + 14; s < end; s += 14) {
        for (const side of [-1, 1]) {
          const view = side < 0 && s >= 7200 && s < 7970 || side > 0 && s >= 3780 && s < 3950
          const offset = view ? 96 + random() * 15 : 17.8 + random() * .64
          tree(side * offset, s, .77 + .42 * random(), !view && (s < 3790 || s > 7200))
          tree(side * (112 + 65 * random()), s + random() * 6, 1.6 + random() * .7)
          if (random() < .7) tree(side * (208 + 89 * random()), s, 1.7 + random())
        }
      }
    } else {
      for (let s = 32; s <= 420 && begin < 0; s += 22) {
        tree(15.6, s, .97, true)
        if (s > 240) tree(-15.6, s, .95, true)
      }
      for (const section of course.sections) {
        for (const route of [section.main, section.alt]) {
          if (!route || -route.end.z < begin || -route.end.z > end) continue
          for (let i = 11; i < route.size; i += 29) {
            const f = route.sample(i, frame())
            const s = -f.p.z
            if (s < 420) continue
            for (const side of [-1, 1]) {
              tree(f.p.x + side * 14.91, s, .78 + random() * .31, true)
            }
          }
        }
      }
    }
    if (begin === 3400) {
      for (let s = 4375; s < 4580; s += 13) {
        for (const x of [36, 54, 77, -81, -98]) {
          tree(x + random() * 9, s + 12 * random(), .87 + random() * 1.28)
        }
      }
      for (let s = 3847; s < 3966; s += 12) {
        for (const side of [-1, 1]) tree(50 + side * 26, s, .87)
      }
    }
    if (begin === 7200) {
      // A low stone and grass border keeps the Palace inscription visible
      // through the centre of the ceremonial arch.
      for (let s = 7318; s < 7787; s += 24) {
        if (Math.abs(s - 7460) < 20 || Math.abs(s - 7564) < 42) continue
        const row = rows.get(Math.floor(s / 240))
        if (!row) continue
        row.planters.block(-18, .33, -s, 6.25, .68, 18.4, limestone, true)
        row.planters.block(-18, .72, -s, 5.87, .28, 18.02, 0x586337)
        for (let i = -2; i <= 2; i++) {
          const mid = vec(-18, .77, -s + i * 3.28)
          row.planters.tube([mid, mid.clone().setY(1.44), mid.clone().setY(1.79), mid.clone().setY(1.93)],
            [1.49, 1.67, 1.21, .02], i % 2 ? 0x667a39 : 0x868a46, 9)
        }
      }
    }
    for (const [key, { trees, planters, shadow }] of rows) {
      const batch = new T.Group()
      for (const [geometry, material] of [[wood, materials.stone], [leaves, canopy]]) {
        const mesh = new T.InstancedMesh(geometry, material, trees.length)
        trees.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
        batch.add(mesh)
      }
      if (planters.faces.length) batch.add(new T.Mesh(planters.geometry(), materials.stone))
      if (shadow.faces.length) batch.add(new T.Mesh(shadow.geometry(), shade))
      place(batch, key * 240 - 697, key * 240 + 425)
    }
  }
}

function lamp(s, x, z, y) {
  const p = h => vec(x, y + h, z)
  s.tube([p(0), p(.37), p(.64), p(3.76)], [.36, .33, .13, .089], bronze, 8)
  s.tube([p(3.53), p(3.78), p(4.41)], [.19, .34, .38], 0xfbe2a7, 8)
  s.tube([p(4.38), p(4.5), p(4.76), p(4.93)], [.47, .41, .094, .037], 0x28645b, 8)
}

function railing(mesh, stations, x) {
  const top = []
  for (const [s, y] of stations) {
    mesh.block(x, y + .66, -s, .49, 1.53, .49, limestone)
    mesh.block(x, y + 1.45, -s, .6, .21, .6, white)
    mesh.tube([vec(x, y + 1.54, -s), vec(x, y + 1.78, -s), vec(x, y + 1.97, -s)], [.16, .25, .06], white, 8)
    top.push(vec(x, y + 1.2, -s))
  }
  for (const drop of [0, .51, .88]) mesh.tube(top.map(v => v.clone().add(vec(0, -drop, 0))), .11, white)
}

export function terraces(place, materials, terrain) {
  const steps = new Surface()
  const stations = []
  for (let i = 0; i < 106; i++) {
    const s = 3870 + i, y = terrain(50, s + 1)
    if (i % 3 === 0) stations.push([s, y])
    steps.block(50, y - .18, -s - .5, 32, .87, 1, i % 2 ? limestone : white, true)
  }
  for (const side of [-1, 1]) {
    railing(steps, stations, 50 + side * 15.5)
    for (let s = 3876; s < 3966; s += 15) lamp(steps, 50 + side * 18, -s, terrain(50, s))
  }
  place(new T.Mesh(steps.geometry(), materials.stone), 3170, 4300)
}

export function museumPond(place, materials) {
  const bridges = new Surface(), pool = new T.Group()
  for (const x of [-90, 86]) bridges.block(x, -1.9, -7564, .52, 4.22, 56, limestone)
  for (const s of [7536, 7592]) bridges.block(-2, -1.9, -s, 176, 3.81, .63, limestone)
  for (const mid of [-32, 0, 32]) {
    const half = mid ? 3.8 : 8.65
    const arch = u => mid ? 5.36 * Math.sin(u * Math.PI) ** 2 : 0
    const stations = []
    for (let i = 0; i <= 28; i++) {
      const s = 7536 + i * 2, h = arch(i / 28)
      stations.push([s, h])
      if (i % 7 === 0) {
        for (const side of [-1, 1]) lamp(bridges, mid + side * half, -s, h)
      }
      if (i === 0) continue
      const p = (sign, j, down = 0) => vec(mid + sign * half, arch(j / 28) - down, -7536 - 2 * j)
      bridges.quad(p(-1, i - 1), p(1, i - 1), p(1, i), p(-1, i), 0xb7a58c)
      for (const side of [-1, 1]) {
        const vault = j => 1.26 + Math.cos(j / 28 * Math.PI) ** 6 * 7
        bridges.quad(p(side, i - 1), p(side, i), p(side, i, vault(i)), p(side, i - 1, vault(i - 1)), limestone)
      }
    }
    for (const side of [-1, 1]) railing(bridges, stations, mid + side * half)
  }
  const surface = new T.Mesh(new T.PlaneGeometry(176, 56).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ roughness: .18, metalness: .37, color: 0x356e6a }))
  surface.position.set(-2, -1.55, -7564)
  pool.add(new T.Mesh(bridges.geometry(), materials.stone), surface)
  place(pool, 6820, 7900)
}

export function plazaDetails(place, materials) {
  const fittings = new Surface()
  for (const side of [-1, 1]) {
    const x = 11.42 * side
    for (let s = 9; s < 276; s += 25) {
      if (side > 0 || s > 9) lamp(fittings, x, -s, 0)
      for (let i = 0; i < 3; i++) {
        const z = -s - 4.2 - i * 3.5
        fittings.tube([vec(x, 0, z), vec(x, .65, z), vec(x, .82, z)], [.19, .17, .061], bronze, 8)
        fittings.tube([vec(x, .54, z), vec(x, .64, z)], .175, 0xfbd491, 8)
      }
      if (side < 0 && s > 75 && s < 211) continue
      for (const dz of [-.83, .83]) fittings.block(x + side * 2, .28, -s + dz - 3.4, .51, .54, .14, bronze)
      for (let j = 0; j < 5; j++) {
        fittings.block(x + side * (1.73 + .14 * j), .58, -s - 3.4, .12, .08, 2.45, 0x865337)
      }
      for (const y of [.74, .94]) fittings.block(x + side * 2.28, y, -s - 3.4, .09, .16, 2.44, 0x774733)
    }
  }
  place(new T.Mesh(fittings.geometry(), materials.stone), -285, 510)
}
