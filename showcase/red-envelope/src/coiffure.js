import * as T from 'three'
const { sin, cos, PI, abs, exp } = Math
const tau = PI * 2,
  bell = (x) => exp(-x * x),
  smooth = T.MathUtils.smoothstep
const xyz = (x, y, z) => new T.Vector3(x, y, z)
const ring = (t, scale) => Math.max(0, sin(PI * t)) ** scale
const tone = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k)

// The three swept cuts use the same cranial cross-sections as the face.
// Each lock transports its cross-section along a guide and owns its UVs.
// Model space is in centimetres. +Z points towards the nose.
export function sweptHair(parent, style, Parts, profile, rand, capMesh, ends) {
  const lin = style.role === 'lin',
    ho = style.role === 'ho',
    silver = style.role === 'matriarch'
  const accent = new Parts(true)
  const color = (k) => tone(style.hair, lin ? 0xa45636 : ho ? 0xd2cdc3 : 0xfffbf0, k)
  const root = (a, t, lift = 0) => {
    const side = abs(a)
    const front = (lin ? 19.47 : ho ? 21.13 : 20.88) + 0.56 * bell((a + 0.4) / 0.25) + 0.31 * sin(a * 5.7)
    const topEar = 14.45 + 1.11 * bell((side - 1.57) / 0.27)
    const h =
      T.MathUtils.lerp(front, topEar, smooth(side, 0.4, 1.28)) - (ho ? 9.61 : 8.22) * smooth(side, 1.71, 2.56)
    const base = h - (ho ? 3.6 : 2.62) * bell((side - 1.24) / 0.118)
    const y = base + (26.5 - base) * sin((t * PI) / 2)
    const [w, d, z] = profile(y)
    const amp = (lin ? 1.42 : ho ? 1.16 : 2.25) + 0.23 * sin(a * 12 + t * 4.7) + 0.097 * cos(a * 23 + t * 9)
    const r = amp * (0.143 + 0.857 * smooth(t, 0, 0.29)) + lift
    const out = r * cos((t * PI) / 2)
    return [(w + out) * sin(a), y + r * sin((t * PI) / 2), z + (d + out) * cos(a)]
  }
  capMesh.patch(
    132,
    46,
    (u, t) => {
      const a = tau * (u - 0.5)
      const gray = ho ? 0.071 + 0.57 * bell((abs(a) - 1.42) / 0.44) * bell(t / 0.37) : silver ? 0.56 : 0.064
      const c = color(gray).multiplyScalar(0.71 + 0.29 * smooth(t, 0.02, 0.33) + 0.105 * sin(63 * a + 5 * t))
      return [...root(a, t), c, 6 * u + 0.31 * t * sin(a), 1.47 * t]
    },
    style.hair,
    true,
  )
  for (let j = 0; j < 470; j++) {
    const a = (rand() - 0.5) * tau
    const n = rand(),
      end = 0.22 + rand() * 0.47,
      start = rand() * 0.148 - 0.013
    const drift = (ho ? -0.21 : 0.19 * Math.sign(a)) + 0.074 * (rand() - 0.5)
    const c = color(ho ? 0.045 + 0.78 * rand() ** 3 : silver ? 0.097 + 0.84 * rand() : 0.048 + 0.33 * rand() ** 3)
    ends.stroke(
      c,
      (t) => 0.002 + 0.025 * ring(t, 0.68),
      (t) => {
        const angle = a + drift * t + 0.023 * sin(PI * t)
        return root(angle, start + end * t, 0.091 * ring(t, 0.6) + 0.098 * n)
      },
      9,
      3,
    )
  }
  // Fine, tapered tufts fan out from the wider parent lock. An extra
  // layer of short strands breaks the outline when the head turns.
  function lock(guide, w, h, shade, count = 9) {
    const spline = new T.CatmullRomCurve3(guide.map((p) => xyz(...p)))
    const steps = 28
    const tangent = spline.computeFrenetFrames(steps, false)
    const seed = rand() * tau
    const rings = []
    let prev
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        p = spline.getPointAt(t),
        d = tangent.tangents[i]
      const radial = xyz(p.x, p.y - 14, p.z + 0.55).normalize()
      if (prev) radial.lerp(prev, 0.89)
      const left = xyz().crossVectors(radial, d).normalize()
      const up = xyz().crossVectors(d, left).normalize()
      prev = up
      const turn = 0.29 * sin(4 * t + seed)
      left.applyAxisAngle(d, turn)
      up.applyAxisAngle(d, turn)
      rings.push({ p, left, up })
    }
    function vertex(i, a, lift) {
      const t = i / steps
      const { p, left, up } = rings[i]
      const f = 0.016 + ring(t, 0.53) * (1 + 0.059 * cos(7 * a + seed + 6 * t) + 0.041 * sin(4 * a + t * 3.33))
      return p
        .clone()
        .addScaledVector(left, sin(a) * w * f)
        .addScaledVector(up, cos(a) * (h + lift) * f)
    }
    capMesh.patch(
      20,
      steps,
      (u, v) => {
        const a = (u - 0.5) * tau,
          i = Math.round(steps * v)
        const k = (0.63 + 0.47 * cos(a)) * (0.75 + 0.38 * sin(v * PI))
        return [
          ...vertex(i, a, 0).toArray(),
          color(shade + 0.056 * cos(a * 3 + seed)).multiplyScalar(k),
          u + 0.021 * sin(v * 8 + seed),
          v * 0.88 + seed,
        ]
      },
      style.hair,
      true,
    )
    for (let i = 0; i < count; i++) {
      const a = rand() * 3.64 - 1.82,
        tilt = rand() - 0.5,
        lift = 0.081 + rand() ** 3 * 0.39
      const c = color(Math.min(0.97, shade * 0.66 + rand() ** 2 * (lin ? 0.26 : 0.68)))
      ends.stroke(
        c,
        (t) => 0.001 + 0.032 * ring(t, 0.66),
        (t) => {
          const k = Math.min(steps - 1, Math.floor(t * steps))
          const theta = a + tilt * t + 0.084 * sin(t * tau + seed)
          return vertex(k, theta, lift)
            .lerp(vertex(k + 1, theta, lift), steps * t - k)
            .toArray()
        },
        19,
        3,
      )
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const n = i / 10,
        a = (0.71 + 1.87 * n) * s
      const path = [
        [a, 0.015, -0.47],
        [a + s * 0.103, 0.2, 0.35],
        [a + s * 0.23, 0.43, 0.39],
        [a + s * 0.38, 0.61, 0.29],
        [a + s * 0.51, 0.84, -0.49],
      ]
      lock(
        path.map((p) => root(...p)),
        lin ? 1.46 : 1.68,
        lin ? 0.5 : 0.74,
        silver ? 0.41 + rand() * 0.47 : ho ? 0.1 + rand() * 0.36 : 0.061 + rand() * 0.1,
      )
    }
  }
  if (lin) {
    // A high ponytail, wound elastic, soft curtain fringe and wispy temples.
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16,
        x = 4.09 * sin(a),
        z = 3.7 * cos(a),
        drop = rand() * 5
      lock(
        [
          [0, 22, -7],
          [x * 0.5, 25.6, -11.1 + z * 0.43],
          [x, 28.31, -15.8 + z * 0.39],
          [x + 2.31, 22.74, -20.46 + z],
          [x + 2.88, 12, -21.79 + z],
          [x * 0.76 + 0.65, 5, -23.56 + z],
          [x * 0.48 + 0.78, -3 + drop, -23.86 + z],
        ],
        1.69,
        1.31,
        0.055 + 0.124 * rand(),
        15,
      )
    }
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18
      accent.egg(
        i % 2 ? 0xba2418 : 0xfa5432,
        3.58 * sin(a),
        24.28 + 3.37 * cos(a),
        -11.69 + 0.52 * cos(a),
        0.93,
        1.14,
        1.63,
        a,
        12,
      )
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const n = i / 5
        const x = -3.75
        lock(
          [
            [x, 23.13, -0.21],
            [x + s * 2 * n, 25.57 + 1.32 * n, 5.46],
            [x + s * (1 + 1.89 * n), 22.11 + n * 2.2, 10.62],
            [x + s * (s > 0 ? 5.26 : 2.5), 17.56 + n * 3.91, 11.61 - (s < 0 ? 1.38 : 0)],
            [s * 8.4, 18.01 + n * 1.6, 7.87],
            [s * 10, 16.7, 3.4],
          ],
          1.26,
          0.73,
          0.073 + rand() * 0.111,
          16,
        )
      }
      lock(
        [
          [s * 8.4, 19.72, 5.6],
          [s * 9.63, 16.7, 5],
          [s * 9.42, 12.78, 5.7],
          [s * 10.27, 9.14, 5.56],
          [s * 9.44, 6.33, 5.28],
        ],
        0.62,
        0.38,
        0.093,
        14,
      )
    }
    // Tuck the flyaways back into the tie across the centre part.
    for (let i = -2; i <= 2; i++)
      lock(
        [
          [i * 1.7 - 1, 23.1, 6.5],
          [i * 1.63 - 0.52, 27.17, 3.64],
          [i * 1.42, 28.34 - i * i * 0.11, -1.1],
          [i * 1.13 + 0.66, 27.19, -6.32],
          [i * 0.82, 24.43, -11.6],
        ],
        1.21,
        0.62,
        0.076 + 0.028 * rand(),
        13,
      )
  } else if (ho) {
    // Silver at the temples, combed away from a low part.
    for (let j = 0; j < 14; j++) {
      const t = j / 13,
        x = 4.97 + t * 1.63
      lock(
        [
          [x, 19.65, 6.42],
          [x + 0.1, 21.57 + 2.9 * t, 9.53 - 4 * t],
          [1.38, 22.92 + 5.76 * t, 10.84 - 8.29 * t],
          [-4, 21.64 + 5.82 * t, 10.63 - 9.7 * t],
          [-8.44, 20.6 + 2.5 * t, 7 - 9.8 * t],
          [-10, 17.69, 1.34 - 6.6 * t],
        ],
        1.62,
        1.13,
        0.066 + 0.146 * rand(),
        19,
      )
    }
    for (let i = 0; i < 5; i++)
      lock(
        [
          [4.97, 21, 5.93],
          [6.24, 21.54, 8 - i],
          [8.76, 20.62 + i * 0.56, 6.8 - i],
          [10.18, 18.24, 4 - i],
          [10, 15, 1 - i],
        ],
        1.27,
        0.88,
        0.19 + 0.18 * rand(),
      )
  } else {
    // Folded silver bun with a jade and gilt hairpin.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const t = i / 7
        lock(
          [
            [-1.6, 21.84, 8.04],
            [s * 2.48 - 1, 22.27 + 4.61 * t, 10.82 - 4 * t],
            [s * 6.11, 21.82 + 4.51 * t, 9.02 - 6 * t],
            [s * 9.65, 19.47 + 2.89 * t, 5.34 - 7 * t],
            [s * 9.86, 17 + 3 * t, -3],
            [s * 4.6, 20.42, -10.57],
          ],
          2.13,
          1.46,
          0.39 + 0.52 * rand(),
          14,
        )
      }
    }
    for (let j = 0; j < 19; j++) {
      const points = []
      for (let k = 0; k <= 7; k++) {
        const a = (tau * j) / 19 + (0.84 * k) / 7,
          b = tau * (k / 7 - 0.5),
          r = 4.78 + 2.14 * cos(b)
        points.push([sin(a) * r, 23.8 + cos(a) * r, -11.79 - 3.29 * cos(b)])
      }
      lock(points, 1.91, 1.32, 0.36 + 0.57 * rand(), 10)
    }
    accent.egg(0xb4afa8, 0, 23.37, -11.41, 5.52, 5.64, 4.27, 0, 24)
    accent.stroke(
      0xd9a043,
      0.28,
      [
        [12.46, 26, -10.8],
        [0, 23.12, -11.3],
        [-9, 20.44, -10.58],
      ],
      22,
      7,
    )
    for (let k = 0; k < 6; k++) {
      const a = (tau * k) / 6
      accent.egg(
        k % 2 ? 0x217557 : 0x58b293,
        12.26 + 1.2 * sin(a),
        26 + 1.26 * cos(a),
        -10.54,
        0.86,
        0.87,
        0.72,
        a,
        14,
      )
    }
    accent.egg(0xffcd62, 12.19, 26, -9.88, 0.99, 0.99, 0.7)
  }
  if (accent.idx.length)
    accent.attach(
      parent,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.17 }),
      false,
    ).name = 'Hair ornaments'
}
