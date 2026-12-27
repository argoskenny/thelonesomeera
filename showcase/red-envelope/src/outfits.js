import * as T from 'three'
const { PI, sin, cos, abs } = Math
const tau = 2 * PI
const wardrobe = new Map()
export function fabric(role) {
  if (wardrobe.has(role)) return wardrobe.get(role)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  const vest = role === 'ho'
  ctx.fillStyle = vest ? '#183659' : '#611536'
  ctx.fillRect(0, 0, 512, 512)
  function curve(stroke, width, fn) {
    ctx.beginPath()
    fn()
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
  for (let row = -1; row <= 4; row++)
    for (let col = -1; col <= 2; col++) {
      ctx.save()
      ctx.translate(col * 256 + 128 * (row & 1), row * 128)
      if (vest) {
        ctx.beginPath()
        ctx.moveTo(0, -128)
        ctx.lineTo(128, 0)
        ctx.lineTo(0, 128)
        ctx.lineTo(-128, 0)
        ctx.closePath()
        ctx.fillStyle = ['#315e83', '#182c48', '#6592a8', '#182c48'][(row + 4) % 4]
        ctx.fill()
      } else {
        // Brocade with a cloud scroll, five-petal plum and stamens.
        ctx.rotate(0.21 + row * PI)
        curve('#9c4152', 3, () => {
          ctx.moveTo(-104, 18)
          ctx.bezierCurveTo(-159, -51, -36, -49, -76, -10)
          ctx.bezierCurveTo(-90, 3, -102, -26, -87, -20)
          ctx.moveTo(-104, 18)
          ctx.bezierCurveTo(-47, 74, 71, -69, 110, -6)
          ctx.bezierCurveTo(134, 32, 72, 34, 91, 3)
        })
        ctx.rotate(0.36)
        for (let j = 0; j < 5; j++) {
          ctx.rotate(tau / 5)
          ctx.beginPath()
          ctx.ellipse(0, -24, 13.7, 18.4, 0, 0, tau)
          ctx.fillStyle = j % 2 ? '#be6a68' : '#b9515b'
          ctx.fill()
          curve('#e7aa71', 1.7, () => ctx.ellipse(0, -24, 13.7, 18.4, 0, 0, tau))
          for (let k = -1; k <= 1; k++)
            curve('#eec17f', 1.4, () => {
              ctx.moveTo(0, 0)
              ctx.lineTo(k * 6, -24 + abs(k) * 6)
            })
        }
        ctx.fillStyle = '#e9b361'
        ctx.beginPath()
        ctx.arc(0, 0, 8, 0, tau)
        ctx.fill()
      }
      ctx.restore()
    }
  if (vest) {
    ctx.setLineDash([5, 2])
    for (let i = -2; i <= 3; i++)
      for (const s of [-1, 1])
        curve('#dbc5a3', 2.75, () => {
          ctx.moveTo(128 + i * 256, 0)
          ctx.lineTo(128 + i * 256 + s * 512, 512)
        })
  }
  for (let i = 0; i < 512; i += 4) {
    ctx.fillStyle = 'rgba(255,240,210,.052)'
    ctx.fillRect(0, i, 512, 1)
    ctx.fillStyle = 'rgba(12,7,28,.158)'
    ctx.fillRect(i, 0, 1, 512)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    roughness: vest ? 0.911 : 0.621,
  })
  wardrobe.set(role, mat)
  return mat
}

// Tailoring in the chest's bind pose. Every stitch and attachment follows
// the same drape function and the garment's existing spine weights.
export function finishOutfit(detail, style, front) {
  const { role, trim } = style
  const lin = role === 'lin',
    ho = role === 'ho'
  const cream = ho ? 0xe4e7db : 0xffebc5
  const pearl = 0xfff4d9,
    gold = 0xf1b454
  const point = (x, y, h = 0.6) => [x, y, front(x, y) + h]
  const seam = (ink, r, fn, n = 40, h = 0.55) => detail.stroke(ink, r, (t) => point(...fn(t), h), n, 6)
  function button(x, y, paint, rad = 0.61, h = 0.74) {
    detail.egg(paint, ...point(x, y, h), rad, rad, 0.34, 0, 13)
    detail.egg(0xffffff, ...point(x - 0.21 * rad, y + 0.32 * rad, h + 0.302), 0.176 * rad, 0.121 * rad, 0.046, 0, 7)
  }
  if (lin) {
    detail.loft(
      [
        [55.3, 13.31, 10.68, 2.28],
        [57, 11.74, 10.23, 2.16],
        [59.8, 9.83, 9.75, 2.49],
        [60, 8.71, 8.44, 2.49],
      ],
      trim,
      undefined,
      52,
    )
    detail.loft(
      [
        [59.74, 9.71, 9.5, 2.47],
        [60.19, 9.68, 9.52, 2.47],
        [60.21, 7.17, 7.23, 2.8],
      ],
      trim,
      undefined,
      55,
    )
    for (const [w, y, d] of [
      [10.72, 58.44, 10.09],
      [11.47, 57.51, 10.32],
    ])
      detail.stroke(cream, 0.209, (t) => [w * sin(t * tau), y, 2.42 + d * cos(t * tau)], 52, 6)
    for (const s of [-1, 1]) {
      seam(0xb35d15, 0.151, (t) => [s * 1.56, 4.43 + 51 * t], 56)
      seam(cream, 0.077, (t) => [s * 1.32, 4.38 + 51 * t], 56)
      for (let k = 0; k < 3; k++)
        seam(
          k === 1 ? trim : cream,
          k === 1 ? 0.28 : 0.42,
          (t) => [s * (9.9 + t * 10.46), 55.33 - 6.59 * t ** 1.42 - k * 0.69],
          24,
          0.69,
        )
    }
    for (let k = 0; k < 7; k++) button(0, 53.94 - 7.46 * k, cream, 0.724)
    // Chenille lucky eight, piped welt pockets, knitted waist.
    for (const s of [-1, 1])
      for (const [c, r, h] of [
        [trim, 1.04, 0.76],
        [cream, 0.739, 1.43],
      ])
        seam(c, r, (t) => [10.65 + (2.28 - 0.18 * s) * sin(t * tau), 39.24 + 2.54 * s + 2.4 * cos(t * tau)], 32, h)
    for (const s of [-1, 1]) {
      seam(trim, 0.64, (t) => [s * (9.4 + 7.3 * t), 10.6 + 10.07 * t])
      seam(cream, 0.184, (t) => [s * (9.4 + 7.3 * t), 10.6 + 10.07 * t], 32, 1.11)
    }
    detail.loft(
      [
        [-0.64, 20.68, 16.62, 1.02],
        [0.09, 21.59, 16.82, 1.08],
        [3.78, 21.72, 16.95, 1.2],
        [4.44, 20.13, 16.88, 1.32],
      ],
      trim,
      undefined,
      58,
    )
    for (const y of [0.69, 2.47])
      detail.stroke(cream, 0.32, (t) => [21.79 * sin(t * tau), y, 1.17 + 17.08 * cos(t * tau)], 56)
  } else if (ho) {
    detail.loft(
      [
        [53.84, 14.84, 11.3, 1.93],
        [56.74, 11.67, 10.61, 2.2],
        [60.54, 9.61, 9.62, 2.43],
      ],
      cream,
      undefined,
      60,
    )
    // Poplin shirt under a ribbed V-neck sweater.
    detail.patch(
      36,
      34,
      (u, v) => {
        const x = (u * 2 - 1) * 10.41 * v,
          y = 36.03 + 19.33 * v
        return point(x, y, 1.29)
      },
      cream,
    )
    for (const s of [-1, 1]) {
      const border = (t) => [s * 12.1 * t, 35.51 + 19.84 * t]
      for (const [c, r, h] of [
        [trim, 1.63, 1.04],
        [0x3c6181, 0.45, 2.39],
        [cream, 0.131, 2.83],
      ])
        seam(c, r, border, 34, h)
      detail.patch(
        18,
        22,
        (u, v) => {
          const x = s * ((2.08 + 8.73 * u) * (1 - v) + (8.8 + 1.22 * u) * v)
          const y = 57.54 - 1.59 * u - 10.2 * v
          return point(x, y, 3.02 + 1.31 * sin(PI * u) * (1 - v))
        },
        cream,
      )
      seam(0xc1c5c4, 0.137, (t) => [s * (2.11 + t * 6.69), 57.49 - 10.17 * t], 24, 3.14)
    }
    const tie = 0x8f2523
    detail.patch(
      12,
      22,
      (u, v) => point((2 * u - 1) * (1.29 + 0.96 * sin(PI * v)), 38.14 + 15.16 * v, 2.29 + 0.38 * sin(u * PI)),
      tie,
    )
    detail.loft(
      [
        [50.64, 0.95, 0.44],
        [51.22, 1.48, 0.93],
        [54.62, 2.66, 1.21],
        [55.14, 2.53, 0.86],
        [55.51, 1.77, 0.52],
      ],
      0x972b23,
      (x, y, z) => [x, y, front(x, y) + 2.74 + z],
      30,
      12,
    )
    detail.loft(
      [
        [60.48, 9.57, 9.54, 2.45],
        [60.62, 9.51, 9.54, 2.47],
        [60.63, 7.11, 7.31, 2.8],
      ],
      cream,
      undefined,
      52,
    )
    for (let i = 0; i < 2; i++) seam(gold, 0.138, (t) => [-1.79 + 3.56 * t, 43.92 + i * 1.21 + 2.75 * t], 12, 2.72)
    detail.egg(0xebc482, ...point(11.6, 42.6, 0.61), 1.92, 1.92, 0.24)
    detail.egg(0x223651, ...point(11.6, 42.6, 0.91), 1.48, 1.48, 0.2)
    seam(gold, 0.16, (t) => [11.6 + 1.01 * sin(3 * tau * t), 42.6 + 0.92 * cos(t * tau)], 32, 1.137)
  } else {
    detail.loft(
      [
        [54.24, 14.11, 11.33, 2.31],
        [56.27, 12.18, 10.72, 2.24],
        [60.25, 9.12, 9.32, 2.33],
      ],
      trim,
      undefined,
      60,
    )
    detail.loft(
      [
        [60.11, 9.31, 9.52, 2.47],
        [60.31, 9.04, 9.31, 2.46],
        [60.33, 7.07, 7.23, 2.8],
      ],
      trim,
      undefined,
      52,
    )
    for (const [w, y, d] of [
      [9.75, 59.76, 9.78],
      [12.97, 55.65, 11.31],
    ])
      detail.stroke(gold, 0.238, (t) => [w * sin(t * tau), y, 2.29 + d * cos(t * tau)], 60)
    seam(trim, 0.67, (t) => [0, 3 + 51.46 * t])
    for (const s of [-1, 1]) seam(gold, 0.106, (t) => [s * 0.64, 3 + 51.46 * t])
    for (let i = 0; i < 6; i++) {
      const y = 53.48 - 8.47 * i
      button(0, y, gold, 0.864, 1.22)
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          seam(
            gold,
            0.154,
            (t) => [s * (0.81 + 1.45 * (1 - cos(t * tau))), y + 0.48 * k + 0.55 * sin(t * tau)],
            20,
            1.07,
          )
    }
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 37 + k * 5; i++) {
        const a = (Math.PI * i) / (36 + k * 5)
        button((12.44 + k * 0.7) * cos(a), 55.79 - (15.15 + k * 3) * sin(a), pearl, 0.615 + 0.16 * sin(a), 1.54)
      }
    const x = 10.56,
      y = 45.57
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      button(x + 2.06 * cos(a), y + 2.12 * sin(a), gold, 0.89, 2.41)
    }
    detail.egg(0x198461, ...point(x, y, 2.47), 1.75, 2.08, 0.87)
    detail.egg(0xc1ffe6, ...point(x - 0.52, y + 0.63, 3.29), 0.23, 0.41, 0.068, -0.51)
  }
}
