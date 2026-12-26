import * as THREE from 'three'
import { target } from './targets'

// Dimensions in metres. The hub is at the origin and +Z points outboard.
const TAU = Math.PI * 2
type Section = [radius: number, z: number, light: number, texY?: number]
type Point = [x: number, y: number, z: number, light: number, u?: number, v?: number]

// Batch a whole machined part in one indexed mesh. Profiles run in the
// positive axial direction on the outside, and back along the inner wall.
class Part {
  private positions: number[] = []
  private colors: number[] = []
  private uvs: number[] = []
  private indices: number[] = []
  private joins: [number, number][] = []

  vertex([x, y, z, light, u = 0, v = 0]: Point) {
    this.positions.push(x, y, z)
    this.colors.push(light, light, light)
    this.uvs.push(u, v)
    return this.positions.length / 3 - 1
  }

  face(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, d, b, c, d)
  }

  strip(profile: Section[], segments: number, start = 0, end = TAU, cx = 0, cy = 0) {
    let first = 0
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const angle = start + (end - start) * t
      profile.forEach(([r, z, l, y], j) => {
        const n = this.vertex([cx + Math.sin(angle) * r, cy + Math.cos(angle) * r, z, l, t, 1 - (y ?? 0)])
        if (i === 0 && j === 0) first = n
        if (i && j) this.face(n - profile.length - 1, n - profile.length, n, n - 1)
        if (i === segments && end - start === TAU) this.joins.push([first + j, n])
      })
    }
    return this
  }

  // Sweep each shoulder around 64 pitches. The pitch changes direction
  // across the contact patch, cutting real transverse drainage slots.
  tread(profile: Section[]) {
    const pitch = [-0.5, -0.157, -0.094, -0.059, 0.059, 0.094, 0.157]
    const depth = [0, 0, 0.00055, 0.0056, 0.0056, 0.00055, 0]
    const { smoothstep } = THREE.MathUtils
    const count = pitch.length * 64
    for (let i = 0; i <= count; i++) {
      const k = i % pitch.length
      profile.forEach(([r, z, light, v = 0], j) => {
        const y = Math.max(v, 1 - v)
        const shoulder = smoothstep(y, 0.658, 0.683) * (1 - smoothstep(y, 0.784, 0.825))
        const sweep = 0.077 + 0.304 * (1 - smoothstep(y, 0.594, 0.843))
        const shift = (z < 0 ? 0.625 - sweep : sweep) * smoothstep(y, 0.52, 0.685)
        const u = (Math.floor(i / pitch.length) + pitch[k] + shift) / 64
        const cut = depth[k] * shoulder
        const radius = r - cut
        const n = this.vertex([
          radius * Math.sin(u * TAU),
          radius * Math.cos(u * TAU),
          z,
          light * (1 - cut * 167),
          u,
          1 - v,
        ])
        if (i && j) this.face(n - profile.length - 1, n - profile.length, n, n - 1)
        if (i === count) this.joins.push([j, n])
      })
    }
    return this
  }

  geometry() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    const normal = geo.getAttribute('normal')
    const a = new THREE.Vector3(),
      b = new THREE.Vector3()
    for (const [i, j] of this.joins) {
      a.fromBufferAttribute(normal, i).add(b.fromBufferAttribute(normal, j)).normalize()
      normal.setXYZ(i, a.x, a.y, a.z)
      normal.setXYZ(j, a.x, a.y, a.z)
    }
    geo.computeBoundingSphere()
    return geo
  }
}

function texture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  const c = surface.getContext('2d')!
  draw(c)
  const map = new THREE.CanvasTexture(surface)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.anisotropy = 4
  return map
}

function tireMap() {
  const width = window.innerWidth > 820 ? 4096 : 2048
  return texture(width, width / 4, (c) => {
    c.scale(width / 4096, width / 4096)
    c.fillStyle = '#19191a'
    c.fillRect(0, 0, 4096, 1024)
    c.fillStyle = '#222223'
    c.fillRect(0, 200, 4096, 624)
    // Bake the four channels into the far LOD as well as the recessed mesh.
    for (const z of [-0.082, -0.031, 0.031, 0.082]) {
      const y = 1024 * (0.5 + z * 2)
      c.fillStyle = '#111112'
      c.fillRect(0, y - 11, 4096, 22)
      c.fillStyle = '#030303'
      c.fillRect(0, y - 8, 4096, 16)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const letter = (text: string, center: number, y: number, step: number, size: number) => {
      c.font = 'italic 900 ' + size + 'px Arial, sans-serif'
      for (let i = 0; i < text.length; i++) {
        const x = center + step * (i - (text.length - 1) / 2)
        c.fillStyle = '#080809'
        c.fillText(text[i], x + 2, y + 2)
        c.fillStyle = '#393939'
        c.fillText(text[i], x, y)
      }
    }
    // Both sidewalls and asymmetric water channels share one cylindrical UV.
    for (let side = 0; side < 2; side++) {
      if (side) {
        c.translate(4096, 1024)
        c.rotate(Math.PI)
      }
      for (let i = -1; i < 66; i++) {
        c.save()
        c.translate(64 * i + side * 24, 0)
        c.beginPath()
        c.moveTo(0, 814)
        c.bezierCurveTo(9, 770, 14, 734, 17, 700)
        c.lineTo(37, 620)
        c.lineTo(32, 676)
        c.lineTo(27, 700)
        c.lineTo(16, 774)
        c.lineTo(8, 814)
        c.closePath()
        c.fillStyle = '#030303'
        c.fill()
        c.beginPath()
        c.moveTo(-4, 676)
        c.quadraticCurveTo(9, 633, 42, 557)
        c.lineTo(36, 560)
        c.lineTo(-10, 676)
        c.fill()
        c.strokeStyle = '#343433'
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(9, 812)
        c.lineTo(26, 711)
        c.stroke()
        c.strokeStyle = '#0c0c0d'
        c.beginPath()
        c.moveTo(22, 571)
        c.lineTo(31, 546)
        c.lineTo(36, 529)
        c.stroke()
        c.fillStyle = '#2a2a2a'
        for (let j = 0; j < 8; j++) c.fillRect(j * 8, 814, 3, 16)
        c.restore()
      }
      for (const y of [830, 838, 963, 976]) {
        c.fillStyle = '#303031'
        c.fillRect(0, y, 4096, 3)
        c.fillStyle = '#0e0e0f'
        c.fillRect(0, y + 3, 4096, 3)
      }
      letter('VÉLORA', 510, 900, 102, 75)
      letter('TIRE', 2590, 900, 102, 75)
      letter('285/25 ZR 22', 1480, 901, 33, 39)
      letter('RADIAL  •  EXTRA LOAD', 3560, 901, 24, 28)
      for (const start of [78, 875, 2910, 3120, 1930, 2180]) {
        c.fillStyle = '#252525'
        for (let i = 0; i < 16; i++) c.fillRect(start + i * 7, 850, 3, 99)
      }
    }
    // Small-scale grain on the worn rubber, deterministically tiled.
    const tile = document.createElement('canvas')
    tile.width = tile.height = 256
    const context = tile.getContext('2d')!
    const noise = context.createImageData(256, 256)
    let seed = 765
    for (let i = 0; i < noise.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = seed >>> 25
      noise.data[i + 3] = 27
    }
    context.putImageData(noise, 0, 0)
    c.fillStyle = c.createPattern(tile, 'repeat')!
    c.fillRect(0, 0, 4096, 1024)
  })
}

function rotorMap() {
  return texture(2048, 192, (c) => {
    c.fillStyle = '#858483'
    c.fillRect(0, 0, 2048, 192)
    for (let y = 0; y < 192; y++) {
      c.fillStyle = 'rgba(32,32,32,' + (0.14 + Math.sin(73 * y) * 0.12) + ')'
      c.fillRect(0, y, 2048, 1)
    }
    for (const y of [0, 6, 12, 178, 182, 190]) {
      c.fillStyle = '#505052'
      c.fillRect(0, y, 2048, 3)
      c.fillStyle = '#a8a7a4'
      c.fillRect(0, y + 2, 2048, 1)
    }
    c.fillStyle = 'rgba(32,30,29,.36)'
    let seed = 17
    for (let i = 0; i < 9200; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      c.fillRect(seed >>> 21, (seed >>> 8) % 192, 1 + (seed & 1), 1)
    }
    for (let y = 0; y < 5; y++) {
      for (let i = -2; i < 36; i++) {
        c.save()
        c.translate((2048 / 36) * (i + 0.5 + y * 0.15 + y * y * 0.038), 20 + y * 38)
        c.scale(0.8 + y * 0.12, 1)
        c.fillStyle = '#c3c4c6'
        c.beginPath()
        c.arc(0, 0, 6.5, 0, TAU)
        c.fill()
        c.fillStyle = '#1c1b1c'
        c.beginPath()
        c.arc(0, -0.75, 6, 0, TAU)
        c.fill()
        c.globalCompositeOperation = 'destination-out'
        c.beginPath()
        c.arc(0, 0, 4.6, 0, TAU)
        c.fill()
        c.restore()
      }
    }
  })
}

function tire(near: boolean) {
  const side: Section[] = [
    [0.284, 0.122, 0.4, 1],
    [0.291, 0.137, 0.45, 0.985],
    [0.296, 0.139, 0.7, 0.968],
    [0.3, 0.142, 0.87, 0.948],
    [0.312, 0.1445, 1, 0.902],
    [0.325, 0.145, 0.96, 0.85],
    [0.334, 0.143, 0.88, 0.818],
    [0.343, 0.137, 1, 0.788],
    [0.352, 0.126, 0.89, 0.761],
    [0.357, 0.115, 0.94, 0.732],
    [0.359, 0.098, 1, 0.696],
  ]
  if (near) {
    for (const z of [0.082, 0.031]) {
      const y = 0.5 + 2 * z
      side.push(
        [0.3595, z + 0.006, 1, y + 0.012],
        [0.358, z + 0.004, 0.8, y + 0.008],
        [0.352, z + 0.003, 0.25, y + 0.006],
        [0.352, z - 0.003, 0.25, y - 0.006],
        [0.358, z - 0.004, 0.8, y - 0.008],
        [0.36, z - 0.006, 1, y - 0.012],
      )
    }
  }
  const half = near ? side : side.filter((_, i) => i % 2 === 0)
  const back: Section[] = half.map(([r, z, l, y]) => [r, -z, l, 1 - y!])
  const profile: Section[] = [...back, [0.36, 0, 1, 0.5], ...half.slice().reverse()]
  const casing = new Part()
  return (near ? casing.tread(profile) : casing.strip(profile, 64)).geometry()
}

// Each spoke is a swept section. Its rear edge is undercut to clear the
// caliper. Diamond-cut bevels are part of the mesh, not reflection decals.
function spokes(near: boolean, turbine: boolean) {
  const part = new Part()
  const count = turbine ? 7 : 5
  const n = near ? 12 : 6
  const profile = turbine
    ? [
        [1, -0.028, 0.075],
        [1, -0.008, 0.18],
        [0.83, 0, 0.92],
        [0.61, 0.001, 0.84],
        [0.37, -0.005, 0.028],
        [0.22, -0.006, 0.02],
        [0.05, -0.004, 0.18],
        [-0.8, -0.003, 0.42],
        [-1, -0.008, 0.58],
        [-1, -0.029, 0.065],
      ]
    : [
        [1, -0.024, 0.01],
        [1, -0.005, 0.018],
        [0.83, -0.001, 0.218],
        [0.71, 0, 0.053],
        [-0.36, 0.0008, 0.034],
        [-0.77, 0, 0.026],
        [-0.91, -0.001, 0.19],
        [-1, -0.004, 0.02],
        [-1, -0.024, 0.012],
      ]
  for (let i = 0; i < count; i++) {
    for (const branch of turbine ? [1] : [-1, 1]) {
      for (let j = 0; j <= n; j++) {
        const t = j / n
        const r = 0.038 + 0.24 * t
        const split = Math.atan2(0.104 * Math.max(0, t - 0.27), r)
        const a = (i * TAU) / count + (turbine ? -0.12 + 0.4 * t * t : 0.028 * t + branch * split)
        const w = turbine ? 0.015 + 0.02 * t + 0.011 * t * t : 0.0086 + 0.01 * (1 - t) ** 5 + 0.004 * t ** 9
        const depth = 0.09 + 0.046 * (1 - (1 - t) ** 2) - 0.01 * t ** 9
        const offset = turbine ? 0 : branch * 0.0087 * Math.max(0, 1 - 2 * t)
        let start = 0
        profile.forEach(([f, z, l], k) => {
          const d = offset + w * f
          const id = part.vertex([
            Math.sin(a) * r + Math.cos(a) * d,
            Math.cos(a) * r - Math.sin(a) * d,
            depth + z,
            l,
          ])
          if (k === 0) start = id
          if (j && k) part.face(id - profile.length - 1, id - 1, id, id - profile.length)
          if (j && k === profile.length - 1) part.face(id - profile.length, id, start, start - profile.length)
        })
      }
    }
  }
  return part
}

function forged(near: boolean, turbine: boolean) {
  const part = spokes(near, turbine)
  const n = near ? 108 : 60
  part.strip(
    [
      [0.276, -0.132, 0.024],
      [0.29, -0.134, 0.068],
      [0.29, 0.125, 0.087],
      [0.291, 0.133, 0.071],
      [0.29, 0.137, 0.36],
      [0.288, 0.138, 0.172],
      [0.285, 0.137, 0.031],
      [0.28, 0.135, 0.026],
      [0.278, 0.132, 0.09],
      [0.276, 0.129, 0.024],
      [0.273, 0.127, 0.042],
      [0.27, 0.123, 0.18],
      [0.269, 0.12, 0.045],
      [0.27, 0.113, 0.012],
      [0.268, 0.073, 0.009],
      [0.262, 0.065, 0.008],
      [0.262, -0.11, 0.007],
      [0.27, -0.13, 0.01],
      [0.276, -0.132, 0.03],
    ],
    n,
  )
  part.strip(
    [
      [0.056, 0.057, 0.055],
      [0.057, 0.083, 0.046],
      [0.053, 0.094, 0.112],
      [0.044, 0.098, 0.15],
      [0.042, 0.101, 0.39],
      [0.04, 0.102, 0.7],
      [0.038, 0.102, 0.03],
      [0.035, 0.103, 0.051],
      [0.032, 0.106, 0.13],
      [0.03, 0.106, 0.46],
      [0.029, 0.106, 0.048],
      [0.026, 0.107, 0.033],
      [0.0001, 0.108, 0.033],
    ],
    near ? 64 : 28,
  )
  for (const s of [-1, 1]) {
    const a = part.vertex([s * 0.022, 0.012, 0.109, 1.0])
    const b = part.vertex([s * 0.001, -0.005, 0.109, 0.84])
    const c = part.vertex([s * 0.001, -0.012, 0.109, 1.0])
    const d = part.vertex([s * 0.006, -0.008, 0.109, 0.83])
    if (s === 1) part.face(a, b, c, d)
    else part.face(d, c, b, a)
  }
  if (near) {
    for (let i = 0; i < 10; i++) {
      const angle = (TAU * (i + 0.5)) / 10
      part.strip(
        [
          [0.0023, 0.102, 0.049],
          [0.0017, 0.1035, 0.32],
          [0.0001, 0.1035, 0.02],
        ],
        6,
        0,
        TAU,
        0.036 * Math.sin(angle),
        0.036 * Math.cos(angle),
      )
    }
    part.strip(
      [
        [0.004, 0.133, 0.06],
        [0.0034, 0.138, 0.26],
        [0.0028, 0.141, 0.07],
        [0.0001, 0.141, 0.12],
      ],
      10,
      0,
      TAU,
      0.09,
      0.267,
    )
  }
  return part.geometry()
}

function disc(near: boolean) {
  const part = new Part()
  for (const z of [0.007, 0.037]) {
    part.strip(
      [
        [0.114, z - 0.008, 0.55, 1],
        [0.218, z - 0.008, 0.74, 0],
        [0.219, z - 0.007, 0.54, 0],
        [0.219, z - 0.001, 0.6, 0],
        [0.217, z, 1, 0],
        [0.118, z, 0.94, 1],
        [0.114, z, 0.58, 1],
      ],
      near ? 96 : 56,
    )
  }
  return part.geometry()
}

function bell(near: boolean) {
  const part = new Part()
  part.strip(
    [
      [0.119, -0.018, 0.09],
      [0.121, 0.033, 0.067],
      [0.118, 0.04, 0.12],
      [0.113, 0.042, 0.31],
      [0.111, 0.042, 0.08],
      [0.094, 0.042, 0.091],
      [0.089, 0.055, 0.11],
      [0.085, 0.06, 0.19],
      [0.071, 0.06, 0.083],
      [0.067, 0.053, 0.04],
      [0.056, 0.053, 0.046],
      [0.054, 0.057, 0.21],
      [0.028, 0.058, 0.17],
      [0.026, 0.06, 0.51],
      [0.0001, 0.06, 0.049],
    ],
    near ? 72 : 36,
  )
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    part.strip(
      [
        [0.007, 0.042, 0.02],
        [0.0063, 0.045, 0.26],
        [0.004, 0.046, 0.47],
        [0.003, 0.046, 0.07],
        [0.0001, 0.045, 0.02],
      ],
      6,
      0,
      TAU,
      0.103 * Math.sin(a),
      0.103 * Math.cos(a),
    )
  }
  if (near) {
    for (let i = 0; i < 60; i++) {
      const a = (TAU * i) / 60
      part.strip(
        [
          [0.13, 0.007, 0.03],
          [0.215, 0.007, 0.066],
          [0.215, 0.029, 0.1],
          [0.13, 0.029, 0.03],
        ],
        1,
        a,
        a + 0.055,
      )
    }
  }
  return part.geometry()
}

// The wheel studs remain with the brake bell while the five cap nuts
// separate into their own plane between the rotor and the forged wheel.
function fittings(nuts: boolean) {
  const part = new Part()
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const x = 0.043 * Math.sin(a),
      y = 0.043 * Math.cos(a)
    if (nuts) {
      part.strip(
        [
          [0.006, 0, 0.016],
          [0.012, 0, 0.074],
          [0.013, 0.003, 0.183],
          [0.012, 0.005, 0.46],
          [0.01, 0.005, 0.109],
        ],
        18,
        0,
        TAU,
        x,
        y,
      )
      part.strip(
        [
          [0.011, 0.004, 0.067],
          [0.011, 0.024, 0.133],
          [0.009, 0.026, 0.46],
          [0.006, 0.026, 0.28],
          [0.005, 0.025, 0.044],
          [0.004, 0.022, 0.014],
          [0.0001, 0.022, 0.005],
        ],
        6,
        0,
        TAU,
        x,
        y,
      )
    } else {
      const profile: Section[] = [
        [0.009, 0.057, 0.065],
        [0.008, 0.06, 0.265],
        [0.006, 0.061, 0.085],
        [0.006, 0.079, 0.21],
        [0.005, 0.08, 0.127],
      ]
      for (let k = 0; k < 9; k++) {
        const z = 0.081 + 0.0023 * k
        profile.push([0.006, z, 0.413], [0.005, z + 0.001, 0.059])
      }
      profile.push([0.004, 0.103, 0.29], [0.0001, 0.103, 0.15])
      part.strip(profile, 12, 0, TAU, x, y)
    }
  }
  return part.geometry()
}

// Steering knuckle, sealed bearing, split wishbones and CV bellows. Hidden
// inside the wheel well until the engineering view separates the assembly.
function hubAssembly() {
  const hub = new Part(),
    boot = new Part()
  const profile: Section[] = [
    [0.106, -0.39, 0.48],
    [0.107, -0.34, 0.8],
  ]
  for (let i = 0; i < 6; i++) {
    const z = -0.34 + i * 0.028
    const peak = 0.115 + i * 0.0016
    profile.push([0.106, z, 0.3], [peak, z + 0.009, 0.95], [peak, z + 0.014, 1], [0.106, z + 0.023, 0.36])
  }
  profile.push([0.106, -0.146, 0.7])
  boot.strip(profile, 56)
  for (const z of [-0.353, -0.164]) {
    hub.strip(
      [
        [0.105, z, 0.016],
        [0.109, z, 0.155],
        [0.11, z + 0.002, 0.39],
        [0.11, z + 0.009, 0.116],
        [0.108, z + 0.01, 0.263],
        [0.105, z + 0.01, 0.032],
      ],
      64,
    )
  }
  hub.strip(
    [
      [0.108, -0.152, 0.043],
      [0.112, -0.149, 0.176],
      [0.112, -0.138, 0.101],
      [0.108, -0.135, 0.034],
      [0.108, -0.123, 0.068],
      [0.118, -0.119, 0.128],
      [0.119, -0.113, 0.066],
      [0.119, -0.096, 0.086],
      [0.117, -0.093, 0.157],
      [0.109, -0.09, 0.043],
      [0.109, -0.072, 0.026],
      [0.128, -0.069, 0.08],
      [0.131, -0.064, 0.135],
      [0.131, -0.029, 0.103],
      [0.128, -0.024, 0.197],
      [0.115, -0.023, 0.074],
      [0.108, -0.02, 0.136],
      [0.108, -0.012, 0.057],
      [0.108, 0.031, 0.038],
      [0.094, 0.036, 0.083],
      [0.085, 0.038, 0.209],
      [0.077, 0.038, 0.27],
      [0.071, 0.035, 0.031],
      [0.067, 0.033, 0.018],
      [0.065, 0.036, 0.39],
      [0.054, 0.037, 0.14],
      [0.053, 0.057, 0.167],
      [0.047, 0.06, 0.31],
      [0.023, 0.06, 0.147],
      [0.021, 0.057, 0.018],
      [0.0001, 0.057, 0.056],
    ],
    72,
  )
  for (let i = 0; i < 10; i++) {
    const angle = (TAU * i) / 10
    hub.strip(
      [
        [0.01, 0.034, 0.017],
        [0.009, 0.039, 0.31],
        [0.007, 0.044, 0.1],
        [0.006, 0.045, 0.46],
        [0.004, 0.045, 0.085],
        [0.003, 0.043, 0.015],
        [0.0001, 0.043, 0.012],
      ],
      6,
      0,
      TAU,
      0.09 * Math.sin(angle),
      0.09 * Math.cos(angle),
    )
  }
  for (const s of [-1, 1]) {
    hub.strip(
      [
        [0.031, -0.107, 0.04],
        [0.037, -0.1, 0.16],
        [0.037, -0.048, 0.088],
        [0.033, -0.042, 0.16],
        [0.022, -0.042, 0.07],
        [0.019, -0.041, 0.021],
        [0.014, -0.04, 0.09],
      ],
      36,
      0,
      TAU,
      0.014,
      0.146 * s,
    )
    hub.strip(
      [
        [0.016, -0.042, 0.08],
        [0.016, -0.035, 0.16],
        [0.014, -0.032, 0.41],
        [0.009, -0.032, 0.144],
        [0.008, -0.037, 0.033],
        [0.0001, -0.037, 0.017],
      ],
      6,
      0,
      TAU,
      0.014,
      0.146 * s,
    )
    for (const branch of [-1, 1]) {
      const path = [
        [-0.392, 0.206, 0.176, 0.027, 0.027],
        [-0.362, 0.19, 0.174, 0.028, 0.235],
        [-0.346, 0.181, 0.172, 0.024, 0.106],
        [-0.105, 0.024, 0.146, 0.02, 0.098],
        [-0.081, 0.006, 0.145, 0.025, 0.199],
        [-0.066, 0, 0.099, 0.034, 0.074],
      ]
      path.forEach(([z, x, y, size, shade], i) => {
        for (let j = 0; j <= 12; j++) {
          const angle = (j * TAU) / 12
          const id = hub.vertex([
            0.014 + x * branch + size * Math.sin(angle),
            s * y + size * 0.72 * Math.cos(angle),
            z,
            shade,
          ])
          if (i && j) hub.face(id - 14, id - 1, id, id - 13)
        }
      })
    }
  }
  return { carrier: hub.geometry(), boot: boot.geometry() }
}

const brakeAngle = Math.PI / 2
function brake(near: boolean) {
  const casting = new Part()
  const fasteners = new Part()
  const n = near ? 36 : 16
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1
    const angle = brakeAngle + 0.605 * t
    const edge = Math.abs(t) ** 6
    const throat = 0.14 + edge * 0.019 + Math.cos(t * Math.PI * 3) * 0.004
    const back = 0.237 - edge * 0.009
    const top = 0.077 - edge * 0.016
    // C section straddles the ventilated rotor, leaving room for the pads.
    const profile: Section[] = [
      [throat, -0.039, 0.42],
      [back - 0.013, -0.039, 0.54],
      [back, -0.025, 0.65],
      [back, 0.045, 0.76],
      [back - 0.006, top - 0.013, 0.95],
      [back - 0.013, top - 0.004, 1.0],
      [back - 0.024, top, 1],
      [0.171, top, 0.98],
      [throat + 0.007, top - 0.01, 0.74],
      [throat, top - 0.019, 0.58],
      [throat, 0.042, 0.31],
      [0.223, 0.042, 0.38],
      [0.223, -0.006, 0.34],
      [throat, -0.006, 0.42],
      [throat, -0.039, 0.42],
    ]
    const row = profile.map(([r, z, l], k) => {
      const idx = casting.vertex([r * Math.sin(angle), r * Math.cos(angle), z, l])
      if (i && k) casting.face(idx - profile.length - 1, idx - profile.length, idx, idx - 1)
      return idx
    })
    if (i === 0 || i === n) {
      const cap = (a: number, b: number, c: number, d: number) => {
        if (i === n) casting.face(a, b, c, d)
        else casting.face(d, c, b, a)
      }
      const [a, b, c, d, e, f, g, h, j, k, m, o, p, q] = row
      cap(a, b, p, q)
      cap(b, c, d, p)
      cap(p, d, e, o)
      cap(o, e, f, g)
      cap(o, g, h, j)
      cap(o, j, k, m)
    }
  }
  if (near) {
    for (const side of [-1, 1]) {
      for (const r of [0.174, 0.21]) {
        const a = brakeAngle + side * 0.455
        fasteners.strip(
          [
            [0.008, 0.064, 0.014],
            [0.007, 0.075, 0.056],
            [0.005, 0.076, 0.57],
            [0.0038, 0.076, 0.15],
            [0.003, 0.076, 0.07],
            [0.0001, 0.074, 0.022],
          ],
          8,
          0,
          TAU,
          Math.sin(a) * r,
          Math.cos(a) * r,
        )
      }
      for (let k = 0; k < 2; k++) {
        const a = brakeAngle + side * (0.31 + k * 0.15)
        casting.strip(
          [
            [0.221, -0.025, 0.6],
            [0.241, -0.025, 0.85],
            [0.241, 0.049, 0.96],
            [0.231, 0.063, 1],
            [0.221, 0.069, 0.8],
          ],
          3,
          a - 0.034,
          a + 0.034,
        )
      }
    }
  }
  return { shell: casting.geometry(), pins: near ? fasteners.geometry() : null }
}

function parts(near: boolean) {
  return {
    tire: tire(near),
    rims: [forged(near, false), forged(near, true)],
    disc: disc(near),
    bell: bell(near),
    brake: brake(near),
  }
}

function buildWheelKit() {
  const rubber = tireMap()
  const ceramic = rotorMap()
  const wordmark = texture(512, 96, (c) => {
    c.font = 'bold 78px Arial, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#181516'
    Array.from('VÉLORA').forEach((letter, i) => c.fillText(letter, 56 + i * 80, 52))
  })
  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.975,
    roughness: 0.284,
    side: THREE.DoubleSide,
  })
  const rubberMaterial = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map: rubber,
    roughness: 0.726,
    bumpMap: rubber,
    bumpScale: 0.062,
    ior: 1.43,
    specularIntensity: 0.48,
  })
  const discMaterial = new THREE.MeshStandardMaterial({
    map: ceramic,
    vertexColors: true,
    metalness: 0.73,
    roughness: 0.46,
    color: 0xe1dedb,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    bumpMap: ceramic,
    bumpScale: 0.0038,
  })
  const markMaterial = new THREE.MeshStandardMaterial({
    map: wordmark,
    alphaTest: 0.33,
    alphaToCoverage: true,
    roughness: 0.52,
    side: THREE.DoubleSide,
  })
  const mark = new Part()
    .strip(
      [
        [0.202, 0.0774, 1, 0],
        [0.179, 0.0774, 1, 1],
      ],
      24,
      brakeAngle - 0.322,
      brakeAngle + 0.322,
    )
    .geometry()
  const bootMaterial = new THREE.MeshStandardMaterial({
    color: 0x222123,
    roughness: 0.53,
    vertexColors: true,
  })
  return {
    near: parts(true),
    far: parts(false),
    metal,
    discMaterial,
    rubberMaterial,
    markMaterial,
    mark,
    ...hubAssembly(),
    bootMaterial,
    studs: fittings(false),
    nuts: fittings(true),
  }
}

let kit: ReturnType<typeof buildWheelKit> | undefined

export function createWheel() {
  const shared = (kit ??= buildWheelKit())
  const root = new THREE.Group(),
    spin = new THREE.Group(),
    caliper = new THREE.Group()
  const outer = new THREE.Group(),
    rotor = new THREE.Group()
  const enamel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xff7308,
    roughness: 0.31,
    metalness: 0.31,
    side: THREE.DoubleSide,
  })
  root.name = 'Wheel assembly'
  spin.name = 'Rotating mass'
  caliper.name = 'Monobloc caliper'
  rotor.name = 'Carbon ceramic disc'
  outer.name = 'Forged wheel'
  const axle = new THREE.Group().add(
    new THREE.Mesh(shared.carrier, shared.metal),
    new THREE.Mesh(shared.boot, shared.bootMaterial),
  )
  const studs = new THREE.Mesh(shared.studs, shared.metal)
  const nuts = new THREE.Mesh(shared.nuts, shared.metal)
  axle.visible = studs.visible = nuts.visible = false
  root.add(spin, caliper, axle)
  rotor.add(studs)
  spin.add(outer, rotor, nuts)
  const rims: THREE.Mesh[] = []
  const levels = [new THREE.LOD(), new THREE.LOD(), new THREE.LOD()]
  outer.add(levels[0])
  rotor.add(levels[1])
  caliper.add(levels[2])
  for (const tier of [shared.near, shared.far]) {
    const rim = new THREE.Mesh(tier.rims[0], shared.metal)
    rims.push(rim)
    const tireGroup = new THREE.Group().add(rim, new THREE.Mesh(tier.tire, shared.rubberMaterial))
    const discGroup = new THREE.Group().add(
      new THREE.Mesh(tier.disc, shared.discMaterial),
      new THREE.Mesh(tier.bell, shared.metal),
    )
    const caliperGroup = new THREE.Group().add(
      new THREE.Mesh(tier.brake.shell, enamel),
      new THREE.Mesh(shared.mark, shared.markMaterial),
    )
    if (tier.brake.pins) caliperGroup.add(new THREE.Mesh(tier.brake.pins, shared.metal))
    const distance = tier === shared.near ? 0 : 3.25
    levels[0].addLevel(tireGroup, distance, 0.12)
    levels[1].addLevel(discGroup, distance, 0.12)
    levels[2].addLevel(caliperGroup, distance, 0.12)
  }
  return {
    root,
    spin,
    caliper,
    targets: [
      target(outer, 0, 0.284, 0.023, 1.036),
      target(outer, 0, -0.028, 0.118, 1.058),
      target(rotor, -0.069, 0.08, 0.025, 1.037),
      target(caliper, 0.202, 0, 0.078, 0.733),
      target(axle, -0.054, 0.032, 0.033, 0.716),
    ],
    explode(v: number, clearDisc = 0, clearHub = 0) {
      const expanded = v > 0.001
      axle.visible = studs.visible = nuts.visible = expanded
      for (const lod of levels) lod.levels[1].distance = expanded ? 12 : 3.25
      // During a macro shot slide the nearer assemblies beyond the lens,
      // keeping the same bolt axis and leaving the selected face unobstructed.
      nuts.position.z = 0.063 + (0.645 + 1.62 * clearDisc) * v
      outer.position.z = (1.08 + 1.62 * clearDisc) * v
      rotor.position.z = (0.407 + 1.49 * clearHub) * v
      caliper.position.z = (0.456 + 1.49 * clearHub) * v
      caliper.position.x = (0.162 + 0.25 * clearHub) * v
    },
    setRim(v: number) {
      const design = v === 1 ? 1 : 0
      rims[0].geometry = shared.near.rims[design]
      rims[1].geometry = shared.far.rims[design]
    },
    setBrake(color: THREE.Color) {
      enamel.color.copy(color)
    },
  }
}
