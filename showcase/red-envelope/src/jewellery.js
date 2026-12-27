import * as T from 'three'

const { sin, cos, PI, abs } = Math
const tau = 2 * PI
const gilt = new T.MeshStandardMaterial({
  name: 'Polished gold',
  vertexColors: true,
  side: T.DoubleSide,
  metalness: 0.79,
  roughness: 0.226,
  envMapIntensity: 1.4,
})
const enamel = new T.MeshStandardMaterial({
  name: 'Glazed enamel',
  vertexColors: true,
  side: T.DoubleSide,
  metalness: 0.13,
  roughness: 0.233,
})

// Model each piece around the forearm bone in centimetres. The jewels
// stay rigid even when the vertices across the wrist are twisting.
export function wristwear(Parts, arm, style, upper) {
  const mount = new T.Group()
  mount.position.y = upper - 52
  arm.add(mount)
  const gold = new Parts(true),
    inlay = new Parts(true)
  if (style.role === 'lin') {
    // Woven sports band with red knotted cord and a tiny lucky coin.
    mount.rotation.y = 1.68
    const circle = (a, r, y) => [r * sin(a), y, r * cos(a)]
    inlay.patch(52, 6, (u, v) => circle(tau * u, 3.97 + 0.38 * v, 3.16 * (v - 0.5)), 0x21344a, true)
    for (const s of [-1, 1]) {
      inlay.stroke(0xf29837, 0.156, (t) => circle(tau * t, 4.17 + 0.19 * s, 1.46 * s), 50, 6)
      inlay.stroke(
        s > 0 ? 0x9c201c : 0xd53a2b,
        0.146,
        (t) => circle(tau * t, 3.768 + 0.121 * cos(tau * t * 14) * s, -2.51 + 0.126 * sin(tau * t * 14) * s),
        111,
        6,
      )
    }
    for (let i = 0; i < 36; i++)
      inlay.stroke(0x426077, 0.076, (t) => circle((tau * i) / 36, 4.01 + 0.38 * t, 2.46 * (t - 0.5)), 2, 4)
    gold.egg(0xf0b754, 0, -2.47, 3.94, 0.89, 0.91, 0.295, 0, 19)
    inlay.egg(0x9c411a, 0, -2.47, 4.23, 0.27, 0.28, 0.05)
  } else if (style.role === 'matriarch') {
    // Polished, cloudy jade bangle and a strand of small pearls.
    mount.rotation.y = 1.68
    inlay.patch(
      88,
      18,
      (u, v) => {
        const a = tau * u,
          b = tau * v
        const r = 4.8 + 0.723 * cos(b),
          cloud = 0.43 + 0.24 * sin(6 * a + 0.38 * cos(5 * b)) + 0.23 * cos(17 * a + b)
        const paint = new T.Color(0x104f3e).lerp(new T.Color(0x87d9ae), cloud)
        return [r * sin(a), 1.06 * sin(b) + 0.13 * cos(a), r * cos(a), paint]
      },
      0x177454,
      true,
    )
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24
      const beads = i % 6 === 0 ? gold : inlay
      beads.egg(i % 6 === 0 ? 0xdf9c3b : 0xffe9c4, 3.94 * sin(a), -2.46, 3.94 * cos(a), 0.534, 0.53, 0.532, 0, 12)
    }
  } else if (style.woman) {
    mount.rotation.y = 1.69
    const hoop = (r, y, a) => [r * sin(a), y + 0.13 * cos(a), r * cos(a)]
    const rim = (r, y, w, c) => gold.stroke(c, w, (t) => hoop(r, y, t * tau), 52, 6)
    // Reeded edges either side of a repeating diamond-cut floral band.
    gold.patch(
      156,
      13,
      (u, v) => {
        const a = tau * u,
          b = tau * v
        const engraving = Math.max(0, cos(26 * a + 1.65 * sin(b)) * cos(26 * a - 1.65 * sin(b)))
        const r = 4.27 + 0.37 * cos(b) + 0.051 * engraving
        const c = new T.Color(0xffbd52).lerp(new T.Color(0xba6a14), engraving * 0.65)
        return [...hoop(r, 0.25 + 0.673 * sin(b), a), c]
      },
      0xffbc42,
      true,
    )
    for (const side of [-1, 1]) {
      rim(4.466, 0.249 + 0.522 * side, 0.132, 0xffdf7e)
      rim(4.508, 0.246 + 0.355 * side, 0.048, 0xbd752c)
    }
    // A second pair of interlacing twisted wires.
    for (const k of [-1, 1]) {
      gold.stroke(
        k === 1 ? 0xe1a040 : 0xffdc80,
        0.154,
        (t) => {
          const a = tau * t
          return hoop(3.97 + k * 0.156 * cos(14 * a), -1.2 + k * 0.156 * sin(14 * a), a)
        },
        172,
        6,
      )
    }
    rim(3.69, -2.775, 0.102, 0x995223)
    for (let j = 0; j < 17; j++) {
      const a = (tau * j) / 17
      const [x, y, z] = hoop(3.74, -2.775, a)
      const jade = j % 4 === 0 && j !== 16
      const bead = jade ? inlay : gold
      bead.egg(jade ? 0x39937a : j % 2 ? 0xffce72 : 0xe49431, x, y, z, 0.658, 0.681, 0.658, 0, 14)
      const [a1, b1, c1] = hoop(3.74, -2.775, a + PI / 17)
      gold.egg(0xffdd71, a1, b1, c1, 0.229, 0.222, 0.233, 0, 9)
      if (jade) {
        // A narrow gold collar at each drill hole.
        for (const sign of [-1, 1])
          gold.stroke(
            0xffcc69,
            0.068,
            (t) => {
              const u = t * tau
              return [
                x + 0.472 * sign * cos(a) + 0.46 * sin(a) * cos(u),
                y + 0.46 * sin(u),
                z - 0.472 * sign * sin(a) + 0.46 * cos(a) * cos(u),
              ]
            },
            15,
            5,
          )
      }
    }
  } else {
    // Brushed, two-tone link watch with stepped lugs, raised indices,
    // minute track, crown and hands set to the afternoon.
    mount.rotation.y = -1.57
    gold.patch(
      44,
      4,
      (u, v) => {
        const a = u * tau,
          h = (v - 0.5) * 2.42
        return [(4.36 + h * 0.113) * sin(a), h, (3.97 + h * 0.13) * cos(a), 0x685a46]
      },
      0x685a46,
      true,
    )
    for (let i = 2; i <= 26; i++) {
      const pitch = tau / 28
      for (let j = -1; j <= 1; j++) {
        gold.patch(6, 10, (u, v) => {
          const a = (i + 0.95 * (u - 0.5) + (j === 0 ? 0.43 : 0)) * pitch
          const h = j * 0.82 + (v - 0.5) * 0.806
          const lift = 0.14 + 0.21 * sin(PI * u) ** 0.38 * sin(PI * v) ** 0.43
          const tone = new T.Color(j === 0 ? 0xf6bb5e : 0xc1c1bd).multiplyScalar(0.53 + 0.58 * sin(PI * u) ** 0.42)
          return [(4.35 + lift + h * 0.113) * sin(a), h, (3.94 + lift + h * 0.13) * cos(a), tone]
        })
      }
    }
    // The watch face follows the taper of the wrist.
    const dial = new T.Group()
    dial.position.z = 4.061
    dial.rotation.x = 0.113
    mount.add(dial)
    const bezel = new Parts(true),
      face = new Parts(true)
    const ring = (r, z, w, hue) => bezel.stroke(hue, w, (t) => [r * cos(t * tau), r * sin(t * tau), z], 58, 8)
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        bezel.stroke(
          0xebe2c5,
          0.237,
          [
            [s * 1.38, k * 1.22, 0.246],
            [s * 1.967, k * 1.139, -0.126],
            [s * 2.46, k * 1.101, -0.407],
          ],
          9,
        )
    bezel.patch(
      52,
      5,
      (u, t) => {
        const a = u * tau,
          r = 2.12 + 0.085 * sin(t * PI)
        return [r * cos(a), r * sin(a), -0.39 + 0.986 * t]
      },
      0xb8b3a0,
      true,
    )
    ring(2.061, 0.539, 0.192, 0xe2a245)
    ring(1.966, 0.663, 0.058, 0xffde88)
    for (let k = 0; k < 72; k++) {
      const a = (k * tau) / 72
      bezel.stroke(
        0xffce6e,
        0.052,
        (t) => [(1.947 + 0.277 * t) * cos(a), (1.947 + 0.277 * t) * sin(a), 0.691 - 0.141 * t],
        2,
        4,
      )
    }
    face.patch(60, 4, (u, t) => [1.979 * t * cos(tau * u), 1.979 * t * sin(tau * u), 0.645], 0xf5e4bc, true)
    for (let i = 0; i < 60; i++) {
      const a = (i * tau) / 60,
        big = i % 5 === 0
      face.stroke(
        0x302624,
        big ? 0.074 : 0.026,
        (t) => {
          const length = 1.824 - (big ? 0.356 : 0.134) * t
          return [length * cos(a), length * sin(a), 0.679]
        },
        2,
        5,
      )
      if (big)
        bezel.stroke(
          0xe7b354,
          0.035,
          (t) => [(1.81 - 0.296 * t) * cos(a), (1.81 - 0.296 * t) * sin(a), 0.748],
          2,
          4,
        )
    }
    for (const [t, hue, length, w] of [
      [3.61 / 12, 0x171f2a, 1.126, 0.096],
      [37 / 60, 0x2b3545, 1.54, 0.061],
      [46 / 60, 0xb42116, 1.51, 0.032],
    ]) {
      const a = t * tau
      face.stroke(
        hue,
        (v) => w * (1 - 0.47 * v),
        (v) => [sin(a) * (length * v - 0.192), cos(a) * (length * v - 0.192), 0.806],
        4,
        6,
      )
    }
    bezel.egg(0xf7b454, 0, 0, 0.858, 0.171, 0.171, 0.082)
    bezel.egg(0xda9c3d, 0.064, -2.293, 0.094, 0.354, 0.212, 0.333)
    bezel.attach(dial, gilt, false)
    face.attach(dial, enamel, false)
  }
  gold.attach(mount, gilt, false)
  if (inlay.idx.length) inlay.attach(mount, enamel, false)
}
