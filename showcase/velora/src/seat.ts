import { MathUtils } from 'three'

const { clamp, radToDeg } = MathUtils

export const stations = ['wheel', 'cluster', 'console'] as const
export const cockpitHash = (i: number) => (i < 0 ? '#cockpit' : '#cockpit/' + stations[i])
export const cockpitIndex = (hash: string) => {
  const i = stations.findIndex((key) => hash === '#cockpit/' + key)
  return hash === '#cockpit' ? -1 : i === -1 ? null : i
}

export function nearestYaw(start: number, end: number) {
  return end + 360 * Math.round((start - end) / 360)
}

// All angles are in degrees. Fit the actual projected extents of each
// control into the free area beside (or above) the editorial copy.
export function seatView(part: number, w: number, h: number) {
  const aspect = w / h,
    stacked = aspect <= 1
  const free = part < 0
  const eye = part === 0 ? 0.841 : 0.93
  const z = free && stacked ? 0.31 : 0.35
  const poses = [
    [0, 0.608, 0.885, 0.364, 0.258],
    [0, 0.795, 1.085, 0.467, 0.149],
    [0.317, 0.52, 0.73, 0.23, 0.427],
  ]
  const [x, y, depth, width, height] = poses[free ? 0 : part]
  const d = Math.hypot(x, depth - z)
  const vertical = stacked ? 0.405 : h < 500 ? 0.56 : 0.64
  const horizontal = stacked ? 0.885 : 0.55
  const span = Math.max(height / vertical, width / (horizontal * aspect))
  const fov = free
    ? clamp(radToDeg(2 * Math.atan(0.417 / aspect)), 59, 95)
    : radToDeg(2 * Math.atan(span / (2 * Math.hypot(d, y - eye))))
  return {
    eye,
    z,
    yaw: free ? (stacked ? 0 : -4.3) : -radToDeg(Math.atan2(x, depth - z)),
    pitch: free ? -24 : radToDeg(Math.atan2(y - eye, d)),
    fov: clamp(fov, 24, 99),
    cx: free || stacked ? 0.5 : 0.671,
    cy: free ? 0.5 : stacked ? 0.294 : 0.49,
  }
}
