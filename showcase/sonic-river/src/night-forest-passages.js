import * as T from 'three'
import { paint, PI, rng, vec, Surface, tau } from './bank-geometry.js'

const { sin, cos, abs, max, floor } = Math
const rgb = (r, g, b) => new T.Color(r, g, b)
const normal = vec(0, 0, 1)
const blend = T.MathUtils.lerp

function mesh(group, surface, map = null, options = {}) {
  const material = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, ...options })
  const obj = new T.Mesh(surface.geometry(), material)
  group.add(obj)
  return obj
}

// Indexed patch for rock faces, silk and tile courses. The light falloff is
// baked at the vertices, so hundreds of lanterns need no individual lights.
function patch(surface, cols, rows, sample) {
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const ix = surface.positions.length / 3
      const [p, color, u = i / cols, v = j / rows] = sample(i / cols, j / rows, i, j)
      surface.vertex(p, normal, color, u, v)
      if (!i || !j) continue
      const prev = ix - cols - 1
      surface.faces.push(prev - 1, prev, ix, prev - 1, ix, ix - 1)
    }
  }
}

// Periodic noise, with a raking light from above to bring out rock strata.
function limestone() {
  const rand = rng(1653), n = 256
  const elevation = new Float32Array(n * n)
  const index = (x, y) => (x & 255) + (y & 255) * n
  for (let size = 4; size <= n; size *= 2) {
    const grain = Float32Array.from({ length: size * size }, rand)
    const at = (x, y) => grain[x % size + y % size * size]
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const x = i * size / n, y = j * size / n, u = floor(x), v = floor(y)
        const a = blend(at(u, v), at(u + 1, v), x - u)
        const b = blend(at(u, v + 1), at(u + 1, v + 1), x - u)
        elevation[index(i, j)] += abs(blend(a, b, y - v) - .5) / size
      }
    }
  }
  const data = new Uint8ClampedArray(n * n * 4)
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const k = index(i, j)
      const slope = elevation[index(i + 1, j + 1)] - elevation[index(i - 1, j - 1)]
      const value = 120 + elevation[k] * 430 + slope * 5250
      data.set([value, value, value, 255], k * 4)
    }
  }
  const map = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function halo() {
  return paint(96, 96, (ctx, w, h) => {
    const fade = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(.16, '#ffffff78')
    fade.addColorStop(.43, '#ffffff24')
    fade.addColorStop(1, '#ffffff00')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, w, h)
  })
}

function glow(batch, x, y, z, w, h, color) {
  batch.quad(vec(x - w, y - h, z), vec(x + w, y - h, z), vec(x + w, y + h, z), vec(x - w, y + h, z), color)
}

function vault(group, length, warm, rock) {
  const shell = new Surface()
  const arch = (u, d) => {
    const a = u * PI
    const layers = 2.6 * sin(a * 5 + d * .09) + 1.5 * sin(a * 10 - d * .32) + .7 * cos(a * 34 + d * .47)
    const r = warm ? 14.8 : 21.7 + 2.6 * cos(d * .055) + layers
    return vec(cos(a) * r, -6 + (r + 8) * sin(a), -d)
  }
  patch(shell, 56, Math.ceil(length / 1.8), (u, v) => {
    const d = length * v, p = arch(u, d)
    const edge = Math.exp(-max(0, p.y) * .22)
    const light = .7 + .3 * cos(tau * d / 12.5)
    const wet = .68 + .24 * sin(41 * u - .36 * d) + .11 * cos(66 * u + .095 * d)
    const c = warm ? rgb(.14, .037, .025).multiplyScalar(light * wet)
      : rgb(.017 + .018 * edge, .055 + .39 * edge, .128 + .61 * edge).multiplyScalar(wet)
    return [p, c, u * 6, d / 13 + u * .54]
  })

  // Join both portals to a single outer ridgeline. The inmost ring shares
  // the exact positions of the vault to avoid cracks at grazing angles.
  for (const end of [0, length]) {
    patch(shell, 56, 36, (u, v) => {
      const p = arch(u, end), a = u * PI
      const t = v * (2 - v), d = blend(end, length / 2, v * v)
      const fold = sin(d * .081 + a * 8) * 6 + cos(d * .27 - a * 21) * 3 + sin(a * 61 - d * .46)
      p.x += cos(a) * (85 + fold) * t
      p.y += sin(a) * (61 + fold) * t - (1 - sin(a)) * 14 * t
      p.z = -d + sin(v * PI) * fold
      const c = rgb(.082, .147, .237).multiplyScalar((.85 + fold * .05) * (.39 + .61 * sin(a)))
      return [p, c, (6 + 14 * t) * (u - .5), d / 15 + t * 5]
    })
  }
  mesh(group, shell, rock)
}

function cavern(group, length, rock, flares) {
  const rand = rng(6583)
  const deposits = new Surface()
  for (let i = 0; i < 104; i++) {
    const x = (i % 2 ? -1 : 1) * (10 + 5 * rand())
    const z = -5 - rand() * (length - 10), h = 2 + rand() ** 2 * 11
    const shade = rand()
    const cold = rgb(.028, .22 + shade * .33, .9)
    glow(flares, x, .46, z + 1.45, 5, 6, cold)
    for (let j = 0; j < 5; j++) {
      const a = rand() * tau, r = j ? .42 + rand() * .58 : 1.64
      const px = x + (j ? cos(a) * 1.74 : 0), pz = z + (j ? sin(a) * 1.86 : 0)
      const height = h * (j ? .28 + rand() * .52 : 1)
      const drift = (rand() - .5) * 1.3
      patch(deposits, 8, 5, (u, v) => {
        const radius = r * (.04 + (1 - v) ** 1.76) * (1 + .24 * sin(3 * tau * u + v * 2))
        const p = vec(px + drift * v + radius * cos(tau * u), -2 + height * v, pz + radius * sin(tau * u))
        const c = cold.clone().multiplyScalar((.26 + .14 * sin(u * tau * 3)) * (1 - v) + .045)
        return [p, c, u, v]
      })
      if (j > 1) continue
      deposits.tube([vec(px, 31, pz), vec(px, 16, pz), vec(px, 13, pz - .4), vec(px - drift, 5 + rand() * 7, pz)],
        [r * 4, r * 1.6, r * .74, .065], rgb(.032, .086, .21), 9)
    }
    for (let j = 0; j < 22; j++) {
      const y = rand() ** 3 * 8, r = .095 + rand() ** 3 * .28
      glow(flares, x + 5 * rand() - 2.5, y, z + 6 * rand() - 3, r, r, cold.clone().multiplyScalar(4))
    }
  }
  mesh(group, deposits, rock)

  // Side pools use an elongated moving reflection pattern. The road slab
  // covers the centre of the pool, even when the camera looks down on it.
  const pool = new Surface()
  patch(pool, 32, Math.ceil(length / 2.5), (u, v) => {
    const x = (u * 2 - 1) * 32, d = v * length
    const t = .52 + .22 * sin(.24 * d + x * .86) + .21 * sin(.38 * d - x * .32)
    return [vec(x, -1.2, -d), rgb(.014, .38, .58).multiplyScalar(t), x * .077, d * .43]
  })
  const reflection = rock.clone()
  reflection.needsUpdate = true
  mesh(group, pool, reflection)
  return time => { reflection.offset.y = time * .23 }
}

function templeGate(group, timber, flares) {
  const ink = 0x2d171c, jade = 0x164b53, gold = 0xffb844
  for (const side of [-1, 1]) {
    for (const r of [8.8, 14.5]) {
      const x = side * r
      timber.tube([vec(x, -6, 4), vec(x, .68, 4), vec(x, .7, 4), vec(x, 13, 4)],
        [1, 1, .57, .57], 0x943029, 18)
      for (const h of [.79, 1.18, 9.5, 10.08]) {
        timber.tube([vec(x, h, 4), vec(x, h + .18, 4)], .69, gold, 18)
      }
      for (let j = 0; j < 4; j++) {
        timber.block(x, 10.6 + j * .51, 4, 1.3 + j * .88, .43, 2 + j * .6, j % 2 ? jade : 0x90261d)
      }
      glow(flares, x, 10, 4.7, 3, 6, rgb(.51, .091, .023))
    }
  }
  for (const [h, thick, color] of [[10.58, .66, 0xba361e], [11.06, .15, gold], [11.68, 1.08, jade], [12.32, .18, gold]]) {
    timber.block(0, h, 4, 32, thick, 1.28, color)
  }
  for (let i = -15; i <= 15; i++) {
    timber.block(i, 11.72, 4.68, .12, .92, .14, 0xba5b22)
  }

  // Concave tiled slopes terminate in the raised, forked swallowtail ridge.
  const eave = (u, v, side) => vec((u - .5) * (29 + v * 6),
    12.72 + (1 - v) ** 2 * 3.98 + abs(2 * u - 1) ** 7 * (2.9 - v * 1.1),
    4 + side * v * 4.5)
  for (const side of [-1, 1]) {
    patch(timber, 72, 8, (u, v, i) => [eave(u, v, side),
      rgb(.018, .19, .21).multiplyScalar((i % 2 ? .5 : 1) * (1 - v * .47))])
    for (let i = 0; i <= 72; i++) {
      timber.tube(Array.from({ length: 9 }, (_, j) => eave(i / 72, j / 8, side)), .105, 0x45746c, 5)
    }
    const edge = Array.from({ length: 73 }, (_, i) => eave(i / 72, 1, side))
    timber.tube(edge, .174, gold, 7)
    for (const dir of [-1, 1]) {
      timber.tube([vec(side * 11, 17, 4), vec(side * 14.5, 19.2, 4), vec(side * 16, 20, 4 + dir),
        vec(side * 16.96, 22.05, 4 + dir * 2)], [.27, .34, .23, .03], gold, 9)
    }
  }
  timber.tube(Array.from({ length: 73 }, (_, i) => eave(i / 72, 0, 1)), .32, 0xce6423, 9)
  timber.block(0, 11.92, 5.04, 8.27, 2.92, .46, ink)
  const plaque = paint(768, 256, (ctx, w, h) => {
    ctx.fillStyle = '#351016'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#ffb541'
    ctx.lineWidth = 8
    ctx.strokeRect(11, 11, w - 22, h - 22)
    ctx.font = '900 169px "Kaiti TC", "Noto Serif TC", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffcf69'
    ctx.fillText('行旅平安', w / 2, h * .54)
  })
  const sign = new T.Mesh(new T.PlaneGeometry(8, 2.72), new T.MeshBasicMaterial({ map: plaque, color: rgb(1.8, 1.5, 1) }))
  sign.position.set(0, 11.92, 5.29)
  group.add(sign)
}

function lanternGallery(group, length, flares) {
  const timber = new Surface(), silk = new Surface()
  templeGate(group, timber, flares)
  timber.block(0, -1.42, -length / 2, 35, 1, length, 0x34242c)
  const brass = 0xffaa36, cord = 0x4a2822
  const spacing = 12.5
  for (let z = 0; z >= -length; z -= spacing) {
    for (const side of [-1, 1]) {
      const x = 10.7 * side
      timber.tube([vec(x, -1, z), vec(x, .4, z), vec(x, .41, z), vec(x, 12, z)],
        [.92, .92, .51, .51], 0x95281f, 14)
      for (const y of [.61, 1.02, 9, 10.2]) {
        timber.tube([vec(x, y, z), vec(x, y + .17, z)], .578, brass, 14)
      }
      for (let i = 0; i < 3; i++) {
        timber.block(x, 9.63 + .58 * i, z, 1.74 + i * 1.28, .49, 1.45 + i * .68, i === 1 ? brass : 0x7f2414)
      }
      if (z <= -length) continue
      for (let j = 0; j < 6; j++) {
        timber.block(x, 1.92, z - .8 - j * 2.12, .23, 5.92, .23, 0x5f1a1a)
      }
    }
    timber.block(0, 11.26, z, 24, .46, 1.33, 0xa2301c)
    timber.block(0, 11.66, z, 24, .21, 1.28, 0xff9d33)
  }
  for (const side of [-1, 1]) {
    for (const [y, w, h, color] of [[.26, .55, .4, 0x671e17], [3.1, .42, .2, 0x932a1e],
      [4.7, .56, .24, brass], [9.8, 1.55, .38, 0x7a2515]]) {
      timber.block(10.7 * side, y, -length / 2, w, h, length, color)
    }
    timber.block(8.39 * side, -.53, -length / 2, 1.3, .81, length, 0x53282a)
    timber.block(8.39 * side, -.09, -length / 2, .4, .092, length, 0xff7932)
  }

  // One pleated silk model is instanced along the beams. Each row dips at
  // a different height, with the centre row kept clear above race signage.
  patch(silk, 24, 8, (u, v, i) => {
    const r = (.77 + .066 * (i % 2)) * sin(PI * (.09 + .82 * v)) ** .64
    const heat = (1.03 + .29 * (i % 2)) * sin(PI * v) ** .7
    return [vec(r * cos(tau * u), (v - .5) * 1.94, r * sin(tau * u)), rgb(.33 + 2.44 * heat, .01 + .105 * heat ** 2, .006)]
  })
  for (const y of [-1, .96]) {
    silk.tube([vec(0, y - .08, 0), vec(0, y + .09, 0)], .427, brass, 16)
  }
  silk.tube([vec(0, -1.08, 0), vec(0, -1.27, 0), vec(0, -1.86, 0)], [.038, .055, .11], 0xe46f1f, 8)
  const transforms = []
  for (let j = 0; j < length / spacing; j++) {
    const z = -j * spacing - .25
    for (const side of [-1, 1]) {
      const x = side * 8.42, y = 6 + 1.4 * cos(j * PI * .34)
      timber.tube([vec(x, 11.2, z), vec(x, y + 1, z)], .045, cord)
      transforms.push(new T.Matrix4().makeTranslation(x, y, z))
      glow(flares, x, y, z + .9, 4.45, 5, rgb(1, .159, .032))
      glow(flares, x, y, z + .95, 1.53, 1.53, rgb(.77, .27, .031))
    }
    if (j % 3 === 1) {
      for (let k = -4; k <= 4; k++) {
        const h = 12.39 + .08 * k * k
        const p = vec(1.98 * k, h, z - 6)
        timber.tube([p, vec(p.x, h + 9, p.z)], .034, cord)
        transforms.push(new T.Matrix4().makeScale(.69, .69, .69).setPosition(p))
        glow(flares, p.x, h, p.z + .67, 2.4, 2.4, rgb(.76, .074, .004))
      }
    }
  }
  const lamps = new T.InstancedMesh(silk.geometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), transforms.length)
  transforms.forEach((m, i) => lamps.setMatrixAt(i, m))
  group.add(lamps)
  // Lanterns shine from inside the colonnade. Give the relief a warm
  // inner edge and leave the backs of the beams in shadow.
  for (let i = 0; i < timber.colors.length; i += 3) {
    const facing = -Math.sign(timber.positions[i]) * timber.normals[i]
    const front = timber.normals[i + 2]
    const shine = .51 + .24 * facing + .3 * front
    timber.colors[i] *= shine
    timber.colors[i + 1] *= shine * .83
    timber.colors[i + 2] *= shine * .77
  }
  mesh(group, timber)
}

export function createPassage(scene, { x, y, begin, stop, warm }) {
  const group = new T.Group(), flares = new Surface()
  const length = stop - begin, rock = limestone()
  group.position.set(x, y, -begin)
  group.name = warm ? 'Mountain lantern gallery' : 'Luminous grotto'
  vault(group, length, warm, rock)
  const interior = new T.Group()
  group.add(interior)
  if (warm) lanternGallery(interior, length, flares)
  const animate = warm ? null : cavern(interior, length, rock, flares)
  mesh(interior, flares, halo(), { transparent: true, depthWrite: false, blending: T.AdditiveBlending, forceSinglePass: true })
  scene.add(group)
  return (d, seconds) => {
    group.visible = d > begin - 915 && d < stop + 105
    interior.visible = d > begin - 560 && d < stop + 18
    if (interior.visible) animate?.(seconds)
  }
}
