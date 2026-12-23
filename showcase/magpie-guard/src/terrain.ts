/** XZ is horizontal. All dimensions are in metres, Y points up. */
export type Obstacle = {
  x: number
  z: number
  r: number
  bottom: number
  top: number
  kind: string
  profiled?: boolean
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export const waterY = -0.16
export function pond(x: number, z: number) {
  if (x < 4 || x > 36 || z < -27 || z > 0) return 12
  const u = x - 20,
    v = z + 14
  return (
    Math.sqrt(u * u * 0.62 + v * v * 1.32) -
    8.75 +
    Math.sin(0.48 * v + 0.17 * u) * 0.81 +
    Math.sin(0.77 * u - 0.31 * v) * 0.34
  )
}
export function path(x: number, z: number) {
  const d = Math.sqrt(x * x + z * z)
  return Math.min(
    Math.abs(d - 16.5) - 1.35,
    Math.abs(d - 41) - 1.55,
    Math.max(16 - d, Math.min(Math.abs(x), Math.abs(z)) - 1.46),
  )
}
export function height(x: number, z: number) {
  const p = pond(x, z)
  const d2 = x * x + z * z
  const rolling =
    (0.24 * Math.sin(x * 0.163 + z * 0.025) * Math.cos(z * 0.24) +
      0.32 * Math.sin(z * 0.107 + x * 0.086) +
      0.12 * Math.cos(x * 0.35 - z * 0.18)) *
    smooth(95, 1150, d2)
  const turf =
    0.022 * Math.sin(0.59 * x + 0.76 * z) +
    0.013 * Math.sin(x * 1.6 - z * 0.83) * Math.sin(0.72 * x + z * 1.2)
  return (
    (turf + rolling) * smooth(0, 4, p) +
    0.018 * smooth(0.24, 0, path(x, z)) * smooth(0.1, 0.7, p) +
    (waterY - 0.47) * (1 - smooth(-1.3, 0.68, p))
  )
}
export function deck(x: number, z: number) {
  return Math.abs(x - 13.5) < 1.03 && z > -21.7 && z < -6.1
}
export function floorAt(x: number, z: number) {
  return deck(x, z) ? Math.max(0.124, height(x, z)) : Math.max(waterY, height(x, z))
}
