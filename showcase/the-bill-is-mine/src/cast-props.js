import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI } = Math
const v = (...a) => new T.Vector3(...a)
const props = new Map()
const gold = 0xe2b25f
const cream = 0xf3e7cf
function build(name) {
  const parts = []
  const color = new T.Color()
  function add(geo, ink, x = 0, y = 0, z = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo
    g.deleteAttribute('uv')
    color.setHex(ink)
    const data = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let k = 0; k < data.count; k++) data.setXYZ(k, color.r, color.g, color.b)
    g.setAttribute('color', data)
    parts.push(g.translate(x, y, z))
  }
  const box = (x, y, z, w, h, d, col, r = 0.002) => {
    add(r > 0 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), col, x, y, z)
  }
  const disk = (x, y, z, r, d, col) => add(new T.CylinderGeometry(r, r, d, 24).rotateX(PI / 2), col, x, y, z)
  const cord = (points, r, col, steps = 21) => {
    const path = new T.CatmullRomCurve3(points.map((p) => v(...p)))
    add(new T.TubeGeometry(path, steps, r, 6), col)
  }
  let metalness = 0.05,
    roughness = 0.38
  if (name === 'phone' || name === 'photo') {
    box(0, 0, 0, 0.078, 0.161, 0.012, 0x292930, 0.006)
    box(0, 0, -0.006, 0.071, 0.153, 0.001, 0x94c8e2, 0.001)
    box(0, 0.071, -0.0066, 0.019, 0.004, 0.001, 0x23232a)
    box(-0.015, 0.053, 0.007, 0.038, 0.04, 0.004, 0x444a53)
    for (const y of [0.045, 0.062]) {
      disk(-0.023, y, 0.01, 0.0078, 0.003, 0x808896)
      disk(-0.023, y, 0.011, 0.006, 0.003, 0x17181e)
    }
    disk(-0.006, 0.05, 0.01, 0.0045, 0.002, cream)
    box(0.039, 0.019, 0, 0.002, 0.032, 0.004, 0xb0aba2)
    metalness = 0.42
  } else if (name === 'wallet') {
    box(0, 0, 0, 0.126, 0.097, 0.038, 0x3c2018, 0.007)
    box(0.004, 0.002, -0.001, 0.119, 0.095, 0.024, 0x180f0c)
    for (let j = 0; j < 5; j++) {
      box(
        -0.008,
        0.019,
        -0.009 + j * 0.004,
        0.086,
        0.068 + 0.003 * cos(j),
        0.002,
        [0xf2d6ce, 0x96443d, 0x292b33, 0xc7b798, 0xd59590][j],
      )
    }
    box(0, 0, 0.021, 0.115, 0.085, 0.003, 0x4e2a1c)
    box(0.046, 0, 0.025, 0.036, 0.021, 0.005, 0x6a3920)
    disk(0.034, 0, 0.03, 0.005, 0.002, gold)
    for (let j = 0; j < 17; j++) box(-0.052 + 0.0065 * j, -0.039, 0.023, 0.004, 0.0009, 0.001, 0xc4925a, 0)
  } else if (name === 'sing') {
    add(new T.CylinderGeometry(0.017, 0.013, 0.166, 22), 0x322b30, 0, -0.006, 0)
    add(new T.CylinderGeometry(0.018, 0.018, 0.005, 24), gold, 0, 0.074, 0)
    add(new T.CylinderGeometry(0.0145, 0.0145, 0.011, 20), 0x18161c, 0, -0.092, 0)
    add(new T.SphereGeometry(0.032, 22, 14), 0x6e7278, 0, 0.107, 0)
    for (let j = 0; j < 9; j++) {
      const a = (j - 4) * 0.243
      add(new T.TorusGeometry(0.032 * cos(a), 0.00064, 4, 22).rotateX(PI / 2), 0xd5d0c9, 0, 0.107 + 0.032 * sin(a), 0)
    }
    box(0, 0.026, 0.018, 0.009, 0.025, 0.003, 0x09080a)
    box(0, 0.032, 0.02, 0.006, 0.008, 0.002, 0x98bb53)
    metalness = 0.58
  } else if (name === 'juice') {
    const profile = [
      [0, 0],
      [0.032, 0],
      [0.036, 0.006],
      [0.036, 0.138],
      [0.032, 0.151],
      [0.017, 0.167],
      [0.016, 0.19],
      [0, 0.19],
    ]
    add(
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        26,
      ),
      0xe0dfb9,
      0,
      -0.09,
      0,
    )
    add(new T.CylinderGeometry(0.037, 0.037, 0.104, 26), 0x389035, 0, -0.019, 0)
    add(new T.CylinderGeometry(0.018, 0.018, 0.017, 26), 0x268239, 0, 0.099, 0)
    add(new T.CylinderGeometry(0.0375, 0.0375, 0.034, 26), 0xe2eea7, 0, 0.007, 0)
    for (const x of [-0.008, 0.008]) disk(x, -0.036, 0.035, 0.012, 0.003, 0xefe8ad)
  } else if (name === 'tea') {
    const profile = [
      [0, 0],
      [0.021, 0],
      [0.024, 0.004],
      [0.024, 0.008],
      [0.03, 0.013],
      [0.039, 0.032],
      [0.043, 0.058],
      [0.042, 0.059],
      [0.039, 0.059],
      [0.038, 0.05],
      [0.033, 0.029],
      [0.027, 0.017],
      [0.02, 0.011],
      [0, 0.011],
    ]
    add(
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        32,
      ),
      0xfaf2e5,
      0,
      -0.03,
      0,
    )
    add(new T.CylinderGeometry(0.038, 0.038, 0.001, 32), 0x873706, 0, 0.018, 0)
    for (const [r, y] of [
      [0.0425, 0.027],
      [0.041, 0.017],
      [0.026, -0.019],
    ]) {
      add(new T.TorusGeometry(r, 0.0013, 6, 32).rotateX(PI / 2), gold, 0, y, 0)
    }
  } else if (name === 'eat') {
    for (const s of [-1, 1]) {
      const rod = (top, bottom, length, y, ink) =>
        add(
          new T.CylinderGeometry(top, bottom, length, 9).translate(0, y, 0).rotateZ(-0.043 * s),
          ink,
          s * 0.005,
          0,
          0,
        )
      rod(0.0035, 0.0022, 0.245, 0.008, 0x321410)
      rod(0.0037, 0.0037, 0.005, 0.083, gold)
      rod(0.0037, 0.0037, 0.032, 0.102, 0x9a1917)
      rod(0.0037, 0.0037, 0.003, 0.121, gold)
    }
  } else if (name === 'watch') {
    for (let j = 0; j < 18; j++) {
      const a = (2 * PI * j) / 18
      const x = 0.043 * sin(a),
        y = 0.041 * cos(a)
      add(new T.BoxGeometry(0.014, 0.006, 0.021).rotateZ(-a), j % 2 === 0 ? gold : 0x9a6b33, x, y, 0)
      add(new T.BoxGeometry(0.013, 0.007, 0.008).rotateZ(-a), 0xf3cd7c, x, y, 0)
    }
    const band = (r, y, h, ink) => add(new T.CylinderGeometry(r, r, h, 28), ink, 0, y, 0)
    band(0.024, 0.044, 0.01, gold)
    band(0.021, 0.049, 0.002, 0x321918)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      add(new T.BoxGeometry(0.001, 0.002, 0.004).rotateY(a), cream, 0.018 * sin(a), 0.051, 0.018 * cos(a))
    }
    add(new T.BoxGeometry(0.0012, 0.002, 0.021).rotateY(0.6), gold, 0.003, 0.052, 0.004)
    add(new T.BoxGeometry(0.0012, 0.002, 0.018).rotateY(-1.1), gold, -0.004, 0.052, 0.002)
    metalness = 0.72
    roughness = 0.23
  } else if (name === 'purse') {
    box(0, -0.167, 0, 0.226, 0.143, 0.097, 0x42191a, 0.017)
    box(0, -0.146, 0.047, 0.22, 0.091, 0.019, 0x802f24, 0.009)
    for (const s of [-1, 1]) {
      cord(
        [
          [-0.078, -0.111, s * 0.04],
          [-0.048, -0.024, s * 0.017],
          [0, 0, s * 0.012],
          [0.048, -0.024, s * 0.017],
          [0.078, -0.111, s * 0.04],
        ],
        0.006,
        0x592219,
      )
      disk(s * 0.078, -0.111, 0.06, 0.009, 0.006, gold)
    }
    box(0, -0.192, 0.058, 0.043, 0.028, 0.007, gold)
    box(0, -0.192, 0.062, 0.028, 0.014, 0.005, 0x3c1f17)
  } else if (name === 'bag') {
    // Pinch pleats at both handles, weighted folds around the banknotes.
    const g = new T.CylinderGeometry(0.106, 0.122, 0.204, 40, 13, true)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const theta = Math.atan2(p.getX(i), p.getZ(i))
      const f = (p.getY(i) + 0.102) / 0.204
      const pleat = 1 + 0.075 * sin(13 * theta + 3 * f) + 0.085 * sin(6 * theta + 6 * f)
      const w = pleat * (1 - 0.35 * f * f)
      p.setXYZ(i, p.getX(i) * w, p.getY(i) + 0.014 * sin(5 * theta) * f, p.getZ(i) * 0.57 * w)
    }
    g.computeVertexNormals()
    add(g, 0xd81918, 0, -0.215, 0)
    box(0, -0.304, 0, 0.185, 0.037, 0.102, 0xb81114, 0.015)
    for (const s of [-1, 1]) {
      cord(
        [
          [s * 0.061, -0.13, -0.025],
          [s * 0.046, -0.061, -0.04],
          [s * 0.012, 0, 0],
          [s * 0.031, -0.06, 0.04],
          [s * 0.061, -0.13, 0.025],
        ],
        0.011,
        0xe82721,
      )
      for (let j = 0; j < 3; j++)
        box(0.004 * j, -0.154 - 0.004 * j, s * (0.014 + 0.004 * j), 0.14, 0.087, 0.003, 0xd98475)
      box(0, -0.151, s * 0.02, 0.033, 0.093, 0.013, cream)
    }
    roughness = 0.27
  }
  const geometry = mergeGeometries(parts)
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
    side: name === 'bag' ? T.DoubleSide : T.FrontSide,
  })
  return new T.Mesh(geometry, material)
}

export function prop(name) {
  if (!props.has(name)) props.set(name, build(name))
  const item = props.get(name).clone()
  item.name = name
  return item
}

let shadow
export function contactShadow() {
  if (!shadow) {
    const pixels = new Uint8Array(64 * 64 * 4)
    for (let i = 0; i < 64 * 64; i++) {
      const u = ((i % 64) - 31.5) / 32,
        v = (Math.floor(i / 64) - 31.5) / 32
      pixels.set([22, 7, 5, Math.round(159 * Math.max(0, 1 - u * u - v * v) ** 2)], i * 4)
    }
    const map = new T.DataTexture(pixels, 64, 64)
    map.magFilter = T.LinearFilter
    map.needsUpdate = true
    shadow = new T.Mesh(
      new T.PlaneGeometry(1.05, 0.82).rotateX(-PI / 2),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    )
    shadow.position.y = 0.009
  }
  return shadow.clone()
}
