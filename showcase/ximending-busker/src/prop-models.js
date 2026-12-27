import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const tau = 2 * Math.PI
const { sin, cos, sqrt } = Math
export const ballColors = [0xff3144, 0xffbf19, 0x04e6ce]
const chrome = 0xd2d6df,
  ebony = 0x191724,
  ivory = 0xfff3d7,
  gold = 0xf9ac3c
const mesh = (geo, options) => new T.Mesh(geo, new T.MeshStandardMaterial(options))
const oval = (x, y, z, n = 16) => new T.SphereGeometry(1, n, n / 2).scale(x, y, z)
const rim = (r, t, y = 0) => new T.TorusGeometry(r, t, 8, 36).rotateX(Math.PI / 2).translate(0, y, 0)
const body = (points, n = 40) =>
  new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
const tube = (points, r) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))), 12, r, 8)
const round = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 2, r)

// Merge static detail by surface finish. Clones and falling bodies share buffers and maps.
function kit() {
  const root = new T.Group()
  const parts = [[], [], []]
  function add(geometry, color, finish = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (g !== geometry) geometry.dispose()
    const rgb = new T.Color(color)
    const buffer = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < buffer.length; i += 3) rgb.toArray(buffer, i)
    g.setAttribute('color', new T.BufferAttribute(buffer, 3))
    parts[finish].push(g)
  }
  function build() {
    for (let i = 0; i < parts.length; i++) {
      if (!parts[i].length) continue
      const geometry = mergeGeometries(parts[i])
      for (const g of parts[i]) g.dispose()
      root.add(
        mesh(geometry, {
          vertexColors: true,
          metalness: [0.06, 0.78, 0][i],
          roughness: [0.32, 0.21, 0.68][i],
        }),
      )
    }
    return root
  }
  return { root, add, build }
}

function paint(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  let seed = 176
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  draw(ctx, random)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

// The piping follows the same two crescents as the leather colour map.
// A narrow rounded ridge catches the key light as the panels rotate.
let piping
function leather() {
  const relief = new Float32Array(512 * 256)
  const normal = new Uint8Array(relief.length * 4)
  const finish = new Uint8Array(normal.length)
  const at = (x, y) => (x & 511) + (y & 255) * 512
  let seed = 373
  for (let x = 0; x < 512; x++) {
    const offset = 49 - 33 * sin((x * tau) / 512)
    for (let y = 0; y < 256; y++) {
      const index = at(x, y)
      const dist = Math.abs(Math.abs(y - 128) - offset)
      const grain = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const welt = 1 - T.MathUtils.smoothstep(dist, 1, 8)
      relief[index] = welt * 1.55 + grain * 0.28
      finish[index * 4 + 1] = Math.round(174 + 68 * grain + welt * 12)
      finish[index * 4 + 3] = 255
    }
  }
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const dx = relief[at(x - 1, y)] - relief[at(x + 1, y)]
      const dy = relief[at(x, y - 1)] - relief[at(x, y + 1)]
      const k = 127 / Math.hypot(dx, dy, 1)
      normal.set([128 + dx * k, 128 + dy * k, 128 + k, 255], 4 * at(x, y))
    }
  function tile(data) {
    const texture = new T.DataTexture(data, 512, 256)
    texture.flipY = true
    texture.wrapS = T.RepeatWrapping
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.magFilter = T.LinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    return texture
  }
  return { normalMap: tile(normal), roughnessMap: tile(finish) }
}

function ball(id) {
  const base = ballColors[id]
  const color = new T.Color(base)
  const map = paint(512, 256, (ctx, random) => {
    ctx.fillStyle = '#' + color.getHexString()
    ctx.fillRect(0, 0, 512, 256)
    // Two crescent panels with stitched welt and a specular ridge.
    for (const phase of [0, Math.PI]) {
      for (const [width, ink] of [
        [16, '#22032463'],
        [11, '#ffebac'],
        [6, '#fffbf2'],
        [2, '#8c502f'],
      ]) {
        ctx.beginPath()
        ctx.lineWidth = width
        ctx.strokeStyle = ink
        ctx.setLineDash(width === 2 ? [4, 4] : [])
        for (let i = 0; i <= 512; i++) {
          const x = (i / 512) * tau + phase
          ctx.lineTo(i, 128 + 33 * sin(x) + (phase ? 49 : -49))
        }
        ctx.stroke()
      }
    }
    for (let i = 0; i < 20000; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff20' : '#00000020'
      ctx.fillRect(random() * 512, random() * 256, 1.5, 1.5)
    }
  })
  return mesh(oval(0.082, 0.082, 0.082, 40), {
    map,
    ...(piping ??= leather()),
    normalScale: new T.Vector2(0.52, 0.52),
    roughness: 0.35,
    metalness: 0.07,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.25,
  })
}

function baton(isClub) {
  const { add, build } = kit()
  add(
    body([
      [0, -0.102],
      [0.021, -0.102],
      [0.026, -0.091],
      [0.024, -0.079],
      [0.017, -0.075],
      [0.015, 0.018],
      [0.017, 0.095],
      [0, 0.095],
    ]),
    ebony,
    2,
  )
  for (let j = 0; j < 8; j++) add(rim(0.016, 0.001, -0.07 + j * 0.02), 0x643935)
  add(rim(0.023, 0.003, -0.092), gold, 1)
  add(rim(0.018, 0.0035, 0.08), gold, 1)
  if (isClub) {
    add(
      body([
        [0, 0.076],
        [0.019, 0.076],
        [0.025, 0.101],
        [0.046, 0.143],
        [0.059, 0.187],
        [0.061, 0.206],
        [0.059, 0.23],
        [0.051, 0.26],
        [0.032, 0.305],
        [0.024, 0.325],
        [0.025, 0.339],
        [0.034, 0.358],
        [0.032, 0.37],
        [0.025, 0.379],
        [0.012, 0.384],
        [0, 0.385],
      ]),
      ivory,
    )
    for (const y of [0.312, 0.326]) add(rim(y === 0.312 ? 0.028 : 0.024, 0.004, y), 0xe10e22)
    add(
      body([
        [0.055, 0.163],
        [0.061, 0.185],
        [0.062, 0.207],
        [0.061, 0.217],
      ]),
      0xdd1532,
    )
    add(rim(0.059, 0.002, 0.23), gold, 1)
  } else {
    add(
      body([
        [0, 0.082],
        [0.019, 0.082],
        [0.014, 0.116],
        [0.012, 0.278],
        [0.039, 0.29],
        [0.042, 0.307],
        [0, 0.31],
      ]),
      chrome,
      1,
    )
    add(
      body([
        [0.007, 0.238],
        [0.042, 0.24],
        [0.043, 0.245],
        [0.033, 0.25],
        [0.012, 0.25],
      ]),
      gold,
      1,
    )
    add(
      body([
        [0, 0.291],
        [0.041, 0.291],
        [0.041, 0.376],
        [0.037, 0.382],
        [0, 0.382],
      ]),
      0x512722,
      2,
    )
    for (let i = 0; i < 9; i++) add(rim(0.039, 0.005, 0.3 + i * 0.0094), i % 4 ? 0x86411c : ebony)
    add(rim(0.041, 0.003, 0.292), chrome, 1)
  }
  return build()
}

function snackWrap(chicken) {
  return paint(512, 256, (c, rand) => {
    const latte = c.createLinearGradient(0, 0, 0, 256)
    latte.addColorStop(0, '#fff4cd')
    latte.addColorStop(0.29, '#f9cd8b')
    latte.addColorStop(0.82, '#d98a38')
    latte.addColorStop(1, '#863f20')
    c.fillStyle = chicken ? '#ffeccc' : latte
    c.fillRect(0, 0, 512, 256)
    if (!chicken) {
      for (let i = 0; i < 72; i++) {
        const x = rand() * 512,
          y = 246 - Math.pow(rand(), 1.45) * 53
        const pearl = c.createRadialGradient(x - 4, y - 3, 1, x, y, 12)
        pearl.addColorStop(0, '#96694f')
        pearl.addColorStop(0.25, '#401d12')
        pearl.addColorStop(1, '#1d0804')
        c.fillStyle = pearl
        c.beginPath()
        c.arc(x, y, 11, 0, tau)
        c.fill()
      }
    } else {
      for (let i = -4; i < 16; i++) {
        c.fillStyle = '#e13219'
        c.save()
        c.translate(40 * i, 155)
        c.rotate(0.4)
        c.fillRect(0, -30, 18, 150)
        c.restore()
      }
    }
    for (const x of [0, 256, 512]) {
      c.fillStyle = chicken ? '#b10b0b' : '#005448'
      c.beginPath()
      c.arc(x, 101, 65, 0, tau)
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = '#ffe6ab'
      c.stroke()
      c.fillStyle = '#fff4c4'
      c.font = "900 80px 'PingFang TC', sans-serif"
      c.textAlign = 'center'
      c.fillText(chicken ? '雞' : '茶', x, 129)
    }
  })
}

function tea() {
  const { root, add, build } = kit()
  root.add(
    mesh(new T.CylinderGeometry(0.068, 0.051, 0.185, 40, 1, true).translate(0, 0.044, 0), {
      map: snackWrap(false),
      roughness: 0.19,
    }),
  )
  add(new T.CylinderGeometry(0.051, 0.051, 0.003, 40).translate(0, -0.047, 0), 0x87472d)
  add(rim(0.05, 0.003, -0.046), ivory)
  add(
    body([
      [0, 0.135],
      [0.071, 0.135],
      [0.073, 0.138],
      [0.073, 0.146],
      [0.066, 0.15],
      [0.061, 0.158],
      [0, 0.159],
    ]),
    ivory,
  )
  add(rim(0.07, 0.002, 0.15), 0xc11623)
  add(new T.CylinderGeometry(0.008, 0.008, 0.114, 16).rotateZ(-0.2).translate(0.028, 0.196, 0), 0xe51b2e)
  add(new T.CylinderGeometry(0.006, 0.006, 0.002, 16).rotateZ(-0.2).translate(0.039, 0.252, 0), ebony)
  return build()
}

function chicken() {
  const { root, add, build } = kit()
  const paper = new T.CylinderGeometry(0.107, 0.085, 0.16, 32, 1, true).scale(1, 1, 0.41).translate(0, 0.03, 0)
  root.add(mesh(paper, { map: snackWrap(true), roughness: 0.72 }))
  add(new T.CylinderGeometry(0.085, 0.085, 0.005, 32).scale(1, 1, 0.41).translate(0, -0.048, 0), ivory, 2)
  add(new T.CylinderGeometry(0.107, 0.107, 0.002, 32).scale(1, 1, 0.41).translate(0, 0.109, 0), 0x9c591f, 2)
  const fried = oval(0.099, 0.102, 0.029, 36)
  const p = fried.attributes.position
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = new T.Vector3().fromBufferAttribute(p, i)
    const wobble = 1 + 0.06 * sin(183 * x) * cos(92 * y) * sin(47 * y + 4) + 0.025 * sin(504 * z + 2)
    p.setXYZ(i, x * wobble, y * wobble, z * wobble)
  }
  fried.computeVertexNormals()
  const crust = paint(256, 256, (ctx, rand) => {
    ctx.fillStyle = '#d7832d'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 6400; i++) {
      const x = rand() * 256,
        y = rand() * 256,
        r = 1 + rand() ** 3 * 3
      ctx.fillStyle = ['#ffb947', '#cd6815', '#9c3a11', '#ffd474'][i % 4]
      ctx.beginPath()
      ctx.ellipse(x, y, r * 0.64, r, rand() * tau, 0, tau)
      ctx.fill()
    }
  })
  root.add(
    mesh(fried.rotateZ(-0.4).translate(0.009, 0.135, 0), {
      map: crust,
      bumpMap: crust,
      bumpScale: 0.0035,
      roughness: 0.72,
    }),
  )
  return build()
}

function melon() {
  const map = paint(512, 256, (c, rand) => {
    c.fillStyle = '#91cb3d'
    c.fillRect(0, 0, 512, 256)
    for (let x = 0; x <= 512; x += 32) {
      for (let y = 0; y < 256; y++) {
        const edge = x + sin(0.105 * y + x) * 2 + sin(0.44 * y + x) * 2 - 2
        const width = 8 + 4 * sin(y * 0.28 + x) + rand() * 7
        c.fillStyle = '#4c8c18'
        c.fillRect(edge - width * 0.7, y, width * 1.4, 1)
        c.fillStyle = '#135f22'
        c.fillRect(edge - width * 0.5, y, width, 1)
      }
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = i % 2 ? '#c8ff7659' : '#00351144'
      c.fillRect(rand() * 512, rand() * 256, 2, 1)
    }
  })
  return mesh(oval(0.143, 0.161, 0.143, 40), { map, roughness: 0.28, bumpMap: map, bumpScale: 0.0005 })
}

function slice() {
  const { add, build } = kit()
  function wedge(radius, depth, color, inner = 0) {
    const shape = new T.Shape()
    shape.moveTo(inner * cos(-2.32), 0.058 + inner * sin(-2.32))
    shape.lineTo(radius * cos(-2.32), 0.058 + radius * sin(-2.32))
    shape.absarc(0, 0.058, radius, -2.32, -0.82)
    if (inner) shape.absarc(0, 0.058, inner, -0.82, -2.32, true)
    shape.closePath()
    add(
      new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -depth * 0.5),
      color,
    )
  }
  wedge(0.128, 0.045, 0x247420, 0.121)
  wedge(0.121, 0.046, 0xf9f4a7, 0.11)
  wedge(0.11, 0.048, 0xf71434)
  for (let i = 0; i < 6; i++) {
    for (const z of [-0.024, 0.024]) {
      const a = (i - 2.5) * 0.203
      const r = 0.075 + 0.014 * sin(i * 3.5)
      add(
        oval(0.003, 0.005, 0.0018, 6)
          .rotateZ(a)
          .translate(r * sin(a), 0.058 - r * cos(a), z),
        0x270c05,
      )
    }
  }
  return build()
}

function pineapple() {
  const { root, add, build } = kit()
  const scales = paint(512, 256, (c, rand) => {
    c.fillStyle = '#8e490d'
    c.fillRect(0, 0, 512, 256)
    for (let j = 0; j <= 16; j++) {
      for (let i = -1; i <= 16; i++) {
        const x = (i + (j % 2) * 0.5) * 32,
          y = j * 16
        c.beginPath()
        c.moveTo(x - 15, y)
        c.lineTo(x, y - 15)
        c.lineTo(x + 15, y)
        c.lineTo(x, y + 15)
        c.closePath()
        c.fillStyle = j < 4 ? '#9c901c' : rand() > 0.45 ? '#ffb523' : '#f5990f'
        c.fill()
        c.fillStyle = '#704701'
        c.fillRect(x - 4, y - 3, 8, 5)
        c.fillStyle = '#ffea84'
        c.fillRect(x - 5, y + 4, 10, 4)
      }
    }
  })
  root.add(
    mesh(oval(0.091, 0.127, 0.091, 32).translate(0, 0.077, 0), {
      map: scales,
      bumpMap: scales,
      bumpScale: 0.005,
      roughness: 0.55,
    }),
  )
  for (let i = 0; i < 20; i++) {
    const l = 0.17 - 0.004 * i
    add(
      new T.ConeGeometry(0.017, l, 5)
        .scale(1, 1, 0.36)
        .translate(0, l * 0.5, 0)
        .rotateX(0.14 + 0.061 * i)
        .translate(0, 0.164, 0.011)
        .rotateY(i * 2.4),
      [0x3f852c, 0x245423, 0x618921][i % 3],
      2,
    )
  }
  return build()
}

function sandal() {
  const { add, build } = kit()
  const outline = new T.Shape()
  outline.moveTo(-0.043, -0.098)
  outline.bezierCurveTo(-0.049, -0.163, 0.042, -0.157, 0.043, -0.1)
  outline.bezierCurveTo(0.041, -0.041, 0.063, 0.014, 0.062, 0.104)
  outline.bezierCurveTo(0.055, 0.173, -0.068, 0.154, -0.067, 0.08)
  outline.bezierCurveTo(-0.069, 0.026, -0.041, -0.014, -0.043, -0.098)
  for (const [depth, z, color] of [
    [0.017, -0.012, 0x0c2c97],
    [0.009, 0.005, 0xf9fbf9],
  ]) {
    add(
      new T.ExtrudeGeometry(outline, {
        depth,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2,
        curveSegments: 10,
      }).translate(0, 0, z),
      color,
      2,
    )
  }
  for (let i = 0; i < 15; i++)
    add(round(0.079, 0.004, 0.003, 0.001).translate(0, -0.107 + i * 0.015, -0.014), 0x163ba2, 2)
  for (const side of [-1, 1]) {
    add(
      tube(
        [
          [0.046 * side, -0.042, 0.011],
          [0.041 * side, 0.006, 0.054],
          [0.011 * side, 0.058, 0.062],
          [-0.009, 0.081, 0.054],
          [-0.009, 0.084, 0.014],
        ],
        0.012,
      ),
      0x064ed9,
    )
  }
  return build()
}

function cooker() {
  const { add, build } = kit()
  add(
    body([
      [0, -0.05],
      [0.092, -0.05],
      [0.104, -0.036],
      [0.107, 0.081],
      [0.112, 0.09],
      [0.112, 0.096],
      [0.099, 0.096],
      [0.098, 0.081],
      [0, 0.081],
    ]),
    0x04bc84,
  )
  add(rim(0.109, 0.005, 0.096), chrome, 1)
  add(rim(0.098, 0.004, -0.043), ebony)
  add(oval(0.099, 0.013, 0.099).translate(0, 0.083, 0), ivory, 2)
  add(round(0.076, 0.067, 0.024, 0.009).translate(0, 0.012, 0.103), ivory)
  add(round(0.05, 0.017, 0.013, 0.005).translate(0, 0, 0.119), ebony)
  add(oval(0.007, 0.005, 0.004).translate(0, 0.026, 0.116), 0xff1500)
  for (const s of [-1, 1]) {
    add(
      tube(
        [
          [0.096 * s, 0.041, 0.02],
          [0.139 * s, 0.055, 0.02],
          [0.142 * s, 0.068, -0.02],
          [0.097 * s, 0.065, -0.02],
        ],
        0.013,
      ),
      ebony,
    )
  }
  return build()
}

function lid() {
  const { add, build } = kit()
  add(
    body([
      [0, 0.092],
      [0.116, 0.092],
      [0.118, 0.098],
      [0.11, 0.103],
      [0.092, 0.121],
      [0.061, 0.131],
      [0.018, 0.136],
      [0, 0.136],
    ]),
    chrome,
    1,
  )
  add(rim(0.096, 0.002, 0.119), chrome, 1)
  add(
    body([
      [0, 0.136],
      [0.014, 0.136],
      [0.021, 0.151],
      [0.02, 0.16],
      [0, 0.16],
    ]),
    ebony,
  )
  return build()
}

export function createUnicycle() {
  const frame = kit(),
    crank = kit(),
    pedal = kit(),
    wheel = kit()
  const r = 0.344
  wheel.add(new T.TorusGeometry(r, 0.036, 12, 64), 0x161518, 2)
  wheel.add(new T.TorusGeometry(r - 0.025, 0.007, 8, 64), ivory)
  wheel.add(new T.TorusGeometry(r - 0.039, 0.012, 8, 64), chrome, 1)
  wheel.add(new T.CylinderGeometry(0.047, 0.047, 0.112, 24).rotateX(Math.PI / 2), ebony)
  for (let i = 0; i < 36; i++) {
    const a = (i * tau) / 36
    wheel.add(
      new T.CylinderGeometry(0.0018, 0.0018, 0.292, 5)
        .translate(0, 0.16, 0)
        .rotateX(0.13 * (i % 2 ? 1 : -1))
        .translate(0, 0, i % 2 ? -0.04 : 0.04)
        .rotateZ(a),
      chrome,
      1,
    )
  }
  for (const side of [-1, 1]) {
    frame.add(
      tube(
        [
          [0.069 * side, 0, 0],
          [0.068 * side, 0.312, 0],
          [0.053 * side, 0.438, 0],
          [0, 0.463, 0],
        ],
        0.019,
      ),
      0xcd162c,
    )
    crank.add(
      new T.CylinderGeometry(0.011, 0.011, 0.135, 16).rotateX(Math.PI / 2).translate(0.084 * side, 0, 0.058 * side),
      chrome,
      1,
    )
    crank.add(
      new T.CylinderGeometry(0.012, 0.012, 0.12, 16).rotateZ(Math.PI / 2).translate(0.133 * side, 0, 0.116 * side),
      chrome,
      1,
    )
  }
  pedal.add(round(0.102, 0.035, 0.121, 0.007).translate(0, -0.018, 0.005), ebony)
  pedal.add(round(0.082, 0.014, 0.004, 0.003).translate(0, -0.018, 0.066), gold)
  frame.add(new T.CylinderGeometry(0.021, 0.024, 0.31, 20).translate(0, 0.59, 0), chrome, 1)
  frame.add(rim(0.025, 0.005, 0.507), ebony)
  frame.add(oval(0.081, 0.042, 0.148).translate(0, 0.746, 0), ebony, 2)
  frame.add(oval(0.083, 0.026, 0.145).translate(0, 0.728, 0), 0xde2834)
  const rig = frame.build()
  const tire = wheel.build()
  tire.rotation.y = Math.PI / 2 - 0.17
  const axle = crank.build()
  const first = pedal.build()
  const pedals = [first, first.clone()]
  rig.add(tire, axle, ...pedals)
  return { rig, tire, axle, pedals }
}

export const createModel = {
  ball,
  club: () => baton(true),
  torch: () => baton(false),
  tea,
  chicken,
  melon,
  pineapple,
  sandal,
  rice: cooker,
  lid,
  slice,
}
