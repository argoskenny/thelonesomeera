import { CatmullRomCurve3, Vector3 } from 'three'

// Eight gaps in the benches, signs and palms around the inner path.
// X, Z, lawn steering bias, cardinal exit (clockwise quarter turns from +Z).
export const paths: [number, number, number, number][] = [
  [1, -16, -0.75, 2],
  [11.1, 11.8, 0.45, 1],
  [1.95, 16.45, -0.36, 0],
  [6.65, -14.98, 0.5, 2],
  [-2.55, -15.9, -0.41, -2],
  [15.98, 0.7, -0.5, 1],
  [5.4, 15.3, 0.55, 0],
  [-8.74, -14.16, 0.48, -1],
]

const polar = (angle: number, r: number, shift = 0) =>
  new Vector3(
    r * Math.sin(angle) + shift * Math.cos(angle),
    0,
    r * Math.cos(angle) - shift * Math.sin(angle),
  )
const end = 78,
  bend = 4

// Walk along the brick ring and take one of the four straight avenues.
// Distances are measured outward from the gap, so arrivals can follow the
// same route in reverse on the other side of the path.
export class Walkway {
  private angle: number
  private shift: number
  private line: CatmullRomCurve3
  readonly length: number
  constructor(lane: number, shift: number) {
    const [x, z, , gate] = paths[lane]
    const a = Math.atan2(x, z),
      b = (this.angle = gate * Math.PI * 0.5)
    this.shift = shift
    const points = [new Vector3(x, 0, z)]
    const n = Math.ceil((Math.abs(b - a) * 16.5) / 2)
    for (let i = 1; i < n; i++) {
      const turn = a + ((b - a) * i) / n
      points.push(polar(turn, 16.5 + Math.sign(b - a) * shift * 0.73))
    }
    for (const r of [17.55, 20, 28, 41, 55, 68, end]) points.push(polar(b, r, shift))
    this.line = new CatmullRomCurve3(points)
    this.length = this.line.getLength()
  }
  at(d: number, side: number, out: Vector3) {
    if (d <= this.length) return this.line.getPointAt(Math.max(0, d) / this.length, out)
    // If followed to the edge, turn through a 4 m fillet, then keep
    // walking around the far perimeter. Even a full lap stays on land.
    const s = d - this.length,
      u = Math.min(s / bend, Math.PI * 0.5)
    const x = this.shift + side * bend * (1 - Math.cos(u)),
      z = end + bend * Math.sin(u)
    const angle = this.angle + (side * (s - u * bend)) / Math.hypot(x, z)
    const sin = Math.sin(angle),
      cos = Math.cos(angle)
    return out.set(z * sin + x * cos, 0, z * cos - x * sin)
  }
}
const roads = paths.map((_, i) =>
  [-0.83, -0.25, 0.25, 0.83].map((offset) => new Walkway(i, offset)),
)
export function walkway(lane: number, serial: number, outbound = false) {
  return roads[lane][(outbound ? 2 : 0) + (Math.floor(serial / 3) % 2)]
}
