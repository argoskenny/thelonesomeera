import { MathUtils } from 'three'

// Screen offsets in fractions of picture height, angles in radians. Each
// curve starts and finishes at the same resting camera as manual inspection.
type Key = [time: number, dolly: number, x: number, y: number, orbit: number, elevation: number, bank: number]
const rest: Key = [0, 1, 0, 0, 0, 0, 0]
const end: Key = [1, 1, 0, 0, 0, 0, 0]
export const durations = [2.32, 2.68, 2.24, 2.56]
const paths: Key[][] = [
  // Noir: lean past a dark edge, track low behind the vine, rise into the light.
  [
    rest,
    [0.21, 1.09, 0.058, -0.011, 0.19, -0.074, -0.031],
    [0.44, 1.38, 0.176, -0.111, 0.83, -0.36, -0.105],
    [0.62, 1.32, -0.115, -0.051, 0.66, -0.255, -0.074],
    [0.805, 1.115, -0.062, 0.018, 0.225, -0.096, -0.017],
    end,
  ],
  // Rose: rise over the shoulder and drift down through a rolling corolla.
  [
    rest,
    [0.22, 1.14, -0.047, 0.072, -0.07, 0.177, 0.128],
    [0.455, 1.58, -0.085, 0.204, -0.36, 0.574, 0.395],
    [0.62, 1.43, 0.069, 0.151, -0.265, 0.346, 0.281],
    [0.8, 1.16, 0.034, 0.043, -0.088, 0.105, 0.082],
    end,
  ],
  // Azur: a quick lateral move over the waterline, then a wide, floating reveal.
  [
    rest,
    [0.18, 0.915, -0.045, -0.036, -0.082, 0.051, -0.054],
    [0.395, 1.16, -0.243, -0.116, -0.62, 0.095, -0.18],
    [0.538, 1.39, 0.043, -0.142, -0.86, -0.106, -0.076],
    [0.705, 0.922, 0.125, -0.028, -0.42, -0.065, 0.059],
    [0.855, 0.946, 0.038, 0.009, -0.111, 0.02, 0.023],
    end,
  ],
  // Ambre: descend along the pods, then crane up through backlit orchid silk.
  [
    rest,
    [0.235, 1.064, 0.057, -0.09, 0.092, -0.147, -0.068],
    [0.448, 1.455, 0.111, -0.197, 0.227, -0.28, -0.252],
    [0.63, 1.36, 0.038, 0.154, 0.472, 0.31, -0.149],
    [0.812, 1.145, -0.014, 0.062, 0.178, 0.168, -0.039],
    end,
  ],
]

// Cubic Hermite interpolation in real shot time. Stop at changes in direction
// without stopping on every mark, including during rapid changes of selection.
function tangent(keys: Key[], i: number, axis: number) {
  if (!i || i === keys.length - 1) return 0
  const a = keys[i - 1],
    b = keys[i],
    c = keys[i + 1]
  const l = (b[axis] - a[axis]) / (b[0] - a[0]),
    r = (c[axis] - b[axis]) / (c[0] - b[0])
  return l * r <= 0 ? 0 : (2 * l * r) / (l + r)
}

export function shot(id: number, t: number, strength: number, portrait: boolean) {
  const keys = paths[id]
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const a = keys[i],
    b = keys[i + 1]
  const dt = b[0] - a[0],
    u = (t - a[0]) / dt
  const value = (axis: number) =>
    MathUtils.lerp(a[axis], b[axis], u * u * (3 - 2 * u)) +
    u * (1 - u) * dt * ((1 - u) * tangent(keys, i, axis) - u * tangent(keys, i + 1, axis))
  const { smoothstep } = MathUtils
  const pull =
    smoothstep(t, [0.15, 0.135, 0.14, 0.165][id], [0.41, 0.37, 0.39, 0.41][id]) *
    (1 - smoothstep(t, [0.516, 0.492, 0.5, 0.508][id], [0.875, 0.932, 0.814, 0.91][id]))
  const travel = strength * (portrait ? 0.45 : 1)
  return {
    dolly: 1 + (value(1) - 1) * strength * (portrait ? 0.7 : 1),
    x: value(2) * travel,
    y: value(3) * travel,
    orbit: value(4) * strength,
    elevation: value(5) * strength,
    bank: value(6) * strength,
    rack: pull * strength,
    near: smoothstep(t, 0.137, 0.27) * (1 - smoothstep(t, 0.555, 0.672)) * strength,
  }
}
export type Shot = ReturnType<typeof shot>
