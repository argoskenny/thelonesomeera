import {
  Forms,
  blend,
  color,
  v,
  tau,
  sin,
  cos,
  abs,
  max,
  min,
  pow,
  mix,
  type Line,
  type Profile,
  type Outfit,
} from './pedestrianForms'

// Sculpt the brow, eye recesses, cheekbones and mandible directly into the
// face contours. Separate eyes sit under a tapered top lid, with a blink
// joint shared by sclera, irises and catchlights.
export function portrait(
  b: Forms,
  o: Outfit,
  skull: number,
  lids: number,
  jaw: number,
  brow: number,
  mouth: number,
  ponytail: number,
) {
  const { skin, hair, longHair, specs } = o
  const xscale = (longHair ? 0.967 : 1.02) + 0.026 * sin(o.index * 3.8)
  const cap = o.kind === 'runner',
    pony = longHair && (cap || o.kind === 'student')
  const dark = skin.clone().multiplyScalar(0.68)
  const lip = color(longHair ? 0xb46558 : 0xa36655)
  const brown = color(0x3d271f),
    black = color(0x141317),
    silver = color(0xb6b2a2)
  b.surface = 1
  b.skin = blend(jaw, skull, 1.47, 1.495)
  const rows: Profile[] = [
    [1.444, 0.009, 0.012, 0.072, 0, 0.64],
    [1.448, 0.024, 0.027, 0.065, 0, 0.83],
    [1.455, 0.038, 0.049, 0.048, 0, 0.97],
    [1.466, 0.052, 0.067, 0.033],
    [1.477, 0.061, 0.079, 0.025],
    [1.493, 0.067, 0.087, 0.019],
    [1.507, 0.073, 0.091, 0.016],
    [1.522, 0.077, 0.096, 0.013],
    [1.538, 0.079, 0.098, 0.011],
    [1.553, 0.078, 0.097, 0.01, 0, 0.93],
    [1.563, 0.078, 0.1, 0.009, 0, 0.95],
    [1.576, 0.078, 0.103, 0.008],
    [1.596, 0.079, 0.102, 0.005],
    [1.616, 0.076, 0.098, 0.001],
    [1.638, 0.068, 0.085, -0.004],
    [1.659, 0.046, 0.064, -0.008],
    [1.67, 0.009, 0.01, -0.008],
  ]
  const first = b.size
  b.rings(rows, skin, 48, (p, a) => {
    p.x *= xscale
    const x = abs(p.x),
      y = p.y
    if (cos(a) < 0) return 0.82
    const ocul = Math.exp(-(((x - 0.031) / 0.019) ** 2 + ((y - 1.551) / 0.012) ** 2))
    const cheek = Math.exp(-(((x - 0.048) / 0.022) ** 2 + ((y - 1.523) / 0.02) ** 2))
    p.z += 0.008 * sin(a * 2) ** 2 * cos(a) - 0.004 * ocul + 0.0034 * cheek
    return 1 - 0.225 * ocul + 0.049 * cheek
  })
  for (let i = first; i < b.size; i++) {
    const x = abs(b.pos[i * 3]),
      y = b.pos[i * 3 + 1],
      z = b.pos[i * 3 + 2]
    const blush =
      Math.exp(-(((x - 0.042) / 0.025) ** 2 + ((y - 1.52) / 0.021) ** 2)) * max(0, z * 9)
    const stubble =
      !longHair && o.index % 3 === 0 ? Math.min(1, Math.max(0, (1.496 - y) * 34)) * 0.18 : 0
    b.tint[i * 3] *= 1 + 0.088 * blush - stubble
    b.tint[i * 3 + 1] *= 1 - 0.164 * blush - 0.71 * stubble
    b.tint[i * 3 + 2] *= 1 - 0.124 * blush - 0.32 * stubble
  }
  b.skin = skull
  // Nose bridge, alae and nostrils.
  b.rings(
    [
      [1.505, 0.002, 0.002, 0.107],
      [1.51, 0.011, 0.008, 0.111, 0, 0.69],
      [1.515, 0.012, 0.012, 0.112],
      [1.519, 0.009, 0.014, 0.112],
      [1.526, 0.008, 0.011, 0.111],
      [1.547, 0.0065, 0.006, 0.107],
      [1.566, 0.007, 0.005, 0.104],
      [1.573, 0.009, 0.004, 0.099],
    ],
    skin,
    14,
  )
  for (const s of [-1, 1]) {
    b.surface = 1
    b.oval(s * 0.009, 1.513, 0.112, 0.0056, 0.0044, 0.0064, skin, 9, 5)
    b.oval(s * 0.008, 1.51, 0.116, 0.0031, 0.0013, 0.0029, brown, 8, 4)
    b.oval(s * 0.077 * xscale, 1.527, 0.002, 0.013, 0.022, 0.014, skin, 10, 8)
    b.oval(s * 0.086 * xscale, 1.529, 0.005, 0.004, 0.013, 0.008, dark, 9, 5)
    if (longHair) b.oval(s * 0.083, 1.509, 0.007, 0.0036, 0.004, 0.0033, color(0xebcd8f), 8, 5)
    // Lower eyelid fold and a fine warm tear line below the lashes.
    const dx = s * (0.031 + 0.0013 * cos(o.index * 2.2))
    const w = longHair ? 0.0166 : 0.0158
    b.surface = 4
    b.skin = lids
    const tilt = s * 0.172
    b.oval(dx, 1.55, 0.1015, w, 0.0067, 0.0061, color(0xe6dcd2), 18, 8, tilt)
    b.oval(dx, 1.55, 0.1068, 0.0055, 0.00555, 0.0021, brown, 11, 6, tilt)
    b.oval(dx, 1.55, 0.1082, 0.0037, 0.00398, 0.0013, black, 10, 6, tilt)
    b.oval(dx - 0.0011, 1.552, 0.1096, 0.0014, 0.00135, 0.0006, color(0xfff9e8, 1.61), 7, 4, tilt)
    b.pipe(
      [
        [0.014 * s, 1.548, 0.108, 0.0003],
        [0.022 * s, 1.554, 0.108, 0.0011],
        [0.031 * s, 1.5556, 0.107, 0.0013],
        [0.041 * s, 1.554, 0.104, 0.0011],
        [0.05 * s, 1.55, 0.097, 0.0003],
      ],
      0.0011,
      hair,
    )
    b.surface = 1
    b.pipe(
      [
        [0.016 * s, 1.548, 0.107, 0.0003],
        [0.025 * s, 1.545, 0.106, 0.00087],
        [0.034 * s, 1.544, 0.104, 0.00094],
        [0.044 * s, 1.546, 0.1, 0.00043],
      ],
      0.00087,
      dark,
      5,
    )
    b.surface = 3
    b.skin = brow
    b.pipe(
      [
        [0.013 * s, 1.563, 0.109, 0.0008],
        [0.025 * s, 1.566, 0.109, 0.0021],
        [0.037 * s, 1.568, 0.105, 0.0025],
        [0.049 * s, 1.566, 0.099, 0.0019],
        [0.057 * s, 1.563, 0.092, 0.0003],
      ],
      0.002,
      hair,
    )
    b.surface = 0
    b.skin = skull
    if (specs) {
      const wire: Line[] = []
      for (let j = 0; j <= 18; j++) {
        const a = (tau * j) / 18
        const x = 0.033 + 0.023 * cos(a)
        wire.push([s * x, 1.549 + 0.018 * sin(a), 0.1198 - 0.094 * x])
      }
      b.pipe(wire, 0.00186, black, 5)
      b.pipe(
        [
          [s * 0.054, 1.554, 0.115],
          [s * 0.069, 1.553, 0.105],
          [s * 0.0815, 1.548, 0.021],
          [s * 0.0815, 1.536, -0.012],
        ],
        0.0019,
        black,
        5,
      )
      b.oval(s * 0.058, 1.553, 0.114, 0.003, 0.0015, 0.0015, silver, 7, 4)
    }
  }
  if (specs)
    b.pipe(
      [
        [-0.012, 1.554, 0.118],
        [0, 1.557, 0.122],
        [0.012, 1.554, 0.118],
      ],
      0.00165,
      black,
      5,
    )
  const smile = longHair ? 0.0022 : 0.001
  b.pipe(
    [
      [-0.022, 1.486 + smile, 0.102, 0.0003],
      [-0.012, 1.487, 0.106],
      [0, 1.488, 0.108],
      [0.012, 1.487, 0.106],
      [0.022, 1.486 + smile, 0.102, 0.0003],
    ],
    0.0019,
    lip,
  )
  b.skin = mouth
  const rim: Line[] = []
  for (let j = 0; j <= 22; j++) {
    const a = (j * tau) / 22
    rim.push([sin(a) * 0.021, 1.4843 + cos(a) * 0.00171, 0.1084 - 0.004 * sin(a) ** 2, 0.00054])
  }
  b.pipe(rim, 0.00054, lip, 5)
  b.oval(0, 1.4843, 0.1046, 0.021, 0.00179, 0.0045, color(0x602e29), 22, 8)
  b.oval(0, 1.4844, 0.1065, 0.0198, 0.00168, 0.0029, color(0x140a0d), 22, 8)
  b.oval(0, 1.48538, 0.1082, 0.0143, 0.00034, 0.00168, color(0xf5e4c9), 16, 6)
  b.oval(0, 1.48331, 0.1081, 0.0127, 0.00049, 0.00144, color(0xb65858), 16, 6)
  b.skin = jaw
  b.pipe(
    [
      [-0.018, 1.484, 0.103, 0.0005],
      [-0.009, 1.482, 0.106],
      [0, 1.481, 0.107],
      [0.009, 1.482, 0.106],
      [0.018, 1.484, 0.103, 0.0005],
    ],
    0.002,
    lip,
  )
  b.skin = skull
  if (o.kind === 'walker' && !longHair && o.index % 3 === 2) {
    b.pipe(
      [
        [-0.0225, 1.488, 0.102, 0.0004],
        [-0.01, 1.494, 0.1075],
        [0, 1.495, 0.108],
        [0.01, 1.494, 0.1075],
        [0.0225, 1.488, 0.102, 0.0004],
      ],
      0.0032,
      hair,
    )
  }
  // A continuous shaped hairline with short temple sections. Fine overlapping
  // strips along the scalp give the haircut a part without hair cards.
  b.surface = 3
  const haircap = (a: number, q: number, bulge = 0) => {
    const front = cos(a),
      side = sin(a)
    const temple = Math.exp(-(((abs(side) - 0.889) / 0.059) ** 2)) * max(0, front)
    const edge =
      1.523 +
      front * 0.079 -
      0.064 * temple +
      0.005 * sin(a * 3 + o.index) +
      0.004 * sin(a * 11 + o.index)
    const k = mix(Math.asin(max(-0.92, min(0.73, (edge - 1.561) / 0.133))), Math.PI * 0.5, q)
    const width = (longHair ? 0.091 : 0.089) * xscale
    const m = cos(k) * (1 + 0.018 * sin(17 * a + q * 1.4))
    return v(
      (m * width + bulge) * side,
      1.561 + 0.127 * sin(k) + bulge * 0.6,
      (m * 0.119 + bulge) * front - 0.003,
    )
  }
  const n = 52
  for (let j = 0; j <= 12; j++) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        q = j / 12
      b.point(haircap(a, q), hair, (0.74 + 0.46 * q) * (0.93 + 0.115 * sin(i * 2.96)))
    }
    if (j) b.stitch(n)
  }
  for (let i = 0; i < 37; i++) {
    const a = (tau * i) / 37 + 0.024 * sin(73 * i),
      lock: Line[] = []
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        point = haircap(
          a + t * (0.47 + 0.14 * sin(i * 8.3)) + 0.03 * sin(t * 4 + i),
          t * 0.91,
          0.0015,
        )
      lock.push([
        point.x,
        point.y,
        point.z,
        (0.00045 + 0.0037 * sin(t * Math.PI)) * (1 + 0.24 * sin(i * 4)),
      ])
    }
    b.pipe(lock, 0.004, hair.clone().multiplyScalar(0.95 + 0.41 * sin(i * 7)), 5)
  }
  // Narrow flyaways follow the same part with varying arc lengths.
  if (!cap) {
    for (let i = 0; i < 57; i++) {
      const a = (i * tau) / 57 + 0.071 * sin(i * 17)
      const len = 0.45 + 0.42 * Math.abs(sin(i * 13.4))
      const lines: Line[] = []
      for (let j = 0; j < 6; j++) {
        const f = j / 5,
          q = len * f
        const p = haircap(
          a + q * 0.481 + 0.037 * sin(i + q * 3.1),
          q,
          0.004 + 0.002 * sin(f * 3.14),
        )
        lines.push([p.x, p.y - 0.009 * (1 - f) ** 3, p.z, 0.00031 + 0.00066 * sin(f * 3.14)])
      }
      b.pipe(lines, 0.0007, hair.clone().multiplyScalar(1.3 + 0.55 * sin(i * 17)), 4)
    }
  }
  const fringeStyle = (o.index * 7) % 3
  if (!cap && fringeStyle === 0) {
    // Short, combed-back fringe with a low side part.
    for (let i = 0; i < 20; i++) {
      const a = -1.27 + i * 0.134,
        p = haircap(a, 0.035, 0.002),
        q = haircap(a + 0.12, 0.33, 0.002),
        r = haircap(a + 0.23, 0.72, 0.002)
      b.pipe(
        [
          [p.x, p.y, p.z, 0.002],
          [q.x, q.y, q.z, 0.008],
          [r.x, r.y, r.z, 0.001],
        ],
        0.005,
        hair.clone().multiplyScalar(0.93 + 0.14 * cos(i * 1.8)),
        6,
      )
    }
  }
  if (!cap && fringeStyle !== 0) {
    // Overlapping curved sections, parted off centre. Split the very tips
    // into wisps, with a single connected, smooth volume at the crown.
    const sign = fringeStyle === 1 ? 1 : -1
    const count = 55,
      rows = 8,
      start = b.size
    for (let j = 0; j <= rows; j++) {
      const q = j / rows
      for (let i = 0; i <= count; i++) {
        const t = i / count
        const a = sign * (0.957 - 2.02 * t + q * 0.384)
        const fringe = sin(t * Math.PI)
        const offset = 0.5 + 0.24 * sin(i * 3.26) + 0.26 * cos(i * 1.27)
        const k = haircap(
          a,
          0.66 * q,
          0.0015 + fringe * (0.006 + 0.003 * sin(i * 1.27) + 0.005 * sin(q * 3.13)),
        )
        k.y -= fringe * (0.008 + 0.007 * offset) * Math.pow(1 - q, 2)
        b.point(k, hair, 0.79 + 0.212 * offset + 0.131 * q)
        if (j && i) {
          const h = start + j * (count + 1) + i,
            prev = h - count - 1
          if (sign === 1) b.faces.push(prev - 1, h - 1, h, prev - 1, h, prev)
          else b.faces.push(prev - 1, h, h - 1, prev - 1, prev, h)
        }
      }
    }
    for (let i = 0; i < 23; i++) {
      const t = (i + 0.5) / 23
      const a = sign * (0.957 - 2.02 * t)
      const part: Line[] = []
      for (let j = 0; j < 6; j++) {
        const q = j / 5
        const k = haircap(
          a + q * sign * 0.27 + 0.021 * cos(i * 11 + q * 2),
          0.59 * q,
          0.005 + sin(t * 3.14) * (0.007 + 0.003 * sin(i * 13)),
        )
        k.y -= (0.006 + 0.014 * abs(sin(i * 11.23))) * Math.pow(1 - q, 2) * sin(t * 3.14)
        part.push([k.x, k.y, k.z, 0.00021 + 0.00115 * sin(q * 3.14)])
      }
      b.pipe(part, 0.001, hair.clone().multiplyScalar(1.2 + 0.51 * sin(i * 8.1)), 4)
    }
  }
  if (pony) {
    b.oval(0, 1.592, -0.105, 0.039, 0.038, 0.046, hair, 10, 7)
    b.oval(0, 1.584, -0.134, 0.031, 0.029, 0.027, o.accent, 10, 6)
    b.skin = ponytail
    b.pipe(
      [
        [0, 1.593, -0.137, 0.024],
        [0, 1.57, -0.174, 0.033],
        [0.004, 1.497, -0.186, 0.036],
        [0.014, 1.404, -0.18, 0.024],
        [0.019, 1.367, -0.19, 0.006],
      ],
      0.03,
      hair,
      11,
    )
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      const x = 0.032 * sin(a),
        z = 0.031 * cos(a)
      b.pipe(
        [
          [x * 0.51, 1.583, -0.142 + z * 0.47, 0.002],
          [x, 1.552, -0.177 + z, 0.004],
          [x + 0.006, 1.488, -0.187 + z, 0.005],
          [0.018 + x * 0.67, 1.389, -0.175 + z * 0.67, 0.004],
          [0.023 + x * 0.38, 1.344 + 0.024 * sin(6.7 * i), -0.183 + z * 0.72, 0.0005],
        ],
        0.004,
        hair.clone().multiplyScalar(1.2 + 0.35 * sin(i * 7.92)),
        5,
      )
    }
  } else if (longHair) {
    for (let i = 0; i < 17; i++) {
      const a = 1.34 + (3.6 * i) / 16,
        sx = sin(a),
        cz = cos(a)
      b.pipe(
        [
          [0.077 * sx, 1.6, 0.099 * cz, 0.018],
          [0.081 * sx, 1.531, 0.099 * cz, 0.022],
          [0.081 * sx, 1.476, 0.098 * cz, 0.021],
          [0.069 * sx, 1.424 + 0.011 * sin(i), 0.088 * cz, 0.014],
          [0.06 * sx, 1.419 + 0.013 * sin(i), 0.08 * cz, 0.002],
        ],
        0.018,
        hair.clone().multiplyScalar(0.78 + 0.43 * cos(i * 1.2)),
        7,
      )
    }
  }
  b.skin = skull
  if (cap) {
    b.surface = 2
    b.rings(
      [
        [1.574, 0.096, 0.12, 0, 0, 0.72],
        [1.584, 0.097, 0.122],
        [1.61, 0.093, 0.116],
        [1.65, 0.082, 0.102],
        [1.68, 0.056, 0.067],
        [1.695, 0.003, 0.003],
      ],
      o.cap,
      26,
    )
    b.oval(0, 1.696, 0, 0.009, 0.006, 0.009, o.accent, 10, 4)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * tau) / 6
      b.pipe(
        [
          [0.097 * sin(a), 1.582, 0.122 * cos(a)],
          [0.094 * sin(a), 1.61, 0.117 * cos(a)],
          [0.083 * sin(a), 1.65, 0.102 * cos(a)],
          [0.056 * sin(a), 1.68, 0.068 * cos(a)],
          [0, 1.696, 0],
        ],
        0.0012,
        o.cap.clone().multiplyScalar(0.53),
        4,
      )
    }
    const start = b.size
    for (let i = 0; i <= 18; i++) {
      const a = i / 9 - 1
      for (let j = 0; j < 2; j++) {
        const q = 0.092 * a
        b.point(
          v(
            q,
            1.598 - 0.029 * pow(a, 2) - 0.006 * j,
            0.079 + j * 0.124 - (0.04 + 0.048 * j) * a * a,
          ),
          o.cap,
          0.92,
        )
      }
      if (i) {
        const k = start + i * 2
        b.faces.push(k - 2, k - 1, k, k, k - 1, k + 1)
      }
    }
    b.pipe(
      [
        [-0.022, 1.626, 0.116],
        [0, 1.614, 0.119],
        [0.023, 1.637, 0.113],
      ],
      0.003,
      o.accent,
    )
  }
}
