import * as T from 'three'
import { vec, seedRng, tau, type V } from './batch'
import type { Obstacle } from '../terrain'

// Linear transmittance in XZ, 8.8 cm per texel at native resolution.
// The broad static shadow field extends well beyond the live PCF frustum.
const sheet = document.createElement('canvas')
sheet.width = sheet.height = 2048
export const parkShade = new T.CanvasTexture(sheet)
parkShade.flipY = false
parkShade.anisotropy = 2

function stamp(n: number, leafy: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const ctx = c.getContext('2d')!,
    rng = seedRng(808 + n)
  ctx.scale(2, 2)
  if (leafy) {
    // Break the outline into sprays. Leave bright gaps within each spray,
    // otherwise stacked translucent circles read as solid, round smudges.
    for (let i = 0; i < 32; i++) {
      const a = rng() * tau,
        r = Math.sqrt(rng()) * 31
      const x = 48 + Math.cos(a) * r,
        y = 48 + Math.sin(a) * r
      ctx.fillStyle = 'rgba(0,0,0,' + (0.21 + rng() * 0.46) + ')'
      for (let j = 0; j < 18; j++) {
        const angle = a + rng() * 2.5 - 1.25
        const d = 13 * rng()
        ctx.beginPath()
        ctx.ellipse(
          x + Math.cos(angle) * d,
          y + Math.sin(angle) * d,
          1.7 + rng() * 4.4,
          1 + rng() * 2.6,
          angle,
          0,
          tau,
        )
        ctx.fill()
      }
    }
  } else {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(0.44, 'rgba(0,0,0,.66)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 96, 96)
  }
  return c
}
const spots = [stamp(0, false), stamp(1, true), stamp(2, true), stamp(3, true), stamp(4, true)]
const ctx = sheet.getContext('2d', { willReadFrequently: true })!
const rr = seedRng(719)
function dark(x: number, z: number, r: number, a: number, index = 0) {
  ctx.globalAlpha = a
  ctx.drawImage(spots[index], x - r, z - r, 2 * r, 2 * r)
}
export function initShade(obs: Obstacle[]) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, 2048, 2048)
  ctx.setTransform(2048 / 180, 0, 0, 2048 / 180, 1024, 1024)
  for (const { kind, x, z, r, top, bottom } of obs) {
    if (kind === 'tree') continue
    dark(x, z, 0.21 + r * 1.79, 0.68)
    limbShade(vec(x, bottom, z), vec(x, top, z), Math.max(0.037, r * 0.7))
    if (r > 3 && top > 3) dark(x + 2, z + 2.6, 4, 0.68)
  }
}
export function limbShade(p: V, q: V, r: number) {
  ctx.globalAlpha = 0.64
  ctx.lineWidth = Math.max(0.12, r * 2)
  ctx.beginPath()
  ctx.moveTo(p.x + p.y * 0.571, p.z + p.y * 0.762)
  ctx.lineTo(q.x + q.y * 0.571, q.z + q.y * 0.762)
  ctx.stroke()
}
export function baseShade(p: V, r: number, w: number) {
  dark(p.x, p.z, w * 1.34, 0.38)
  dark(p.x, p.z, r * 6.2, 0.68)
  dark(p.x, p.z, r * 2.3, 0.85)
}
export function bushShade(p: V, r: number) {
  dark(p.x, p.z, r * 1.55, 0.72)
  dark(p.x + r * 0.47, p.z + r * 0.66, r * 1.42, 0.62, 2)
}
export function canopyShade(p: V, r: number) {
  const x = p.x + p.y * 0.571,
    z = p.z + p.y * 0.762
  dark(x, z, r * 1.31, 0.54, 1 + Math.floor(rr() * 4))
  dark(x + 0.38 * r, z + 0.49 * r, r * 1.09, 0.37, 1 + Math.floor(rr() * 4))
}
// Palms are represented by a single crown instead of dozens of broadleaf
// branch clusters. Trace their long, fine shadows beyond the live PCF range.
export function palmShade(p: V, radius: number) {
  const x = p.x + p.y * 0.571,
    z = p.z + p.y * 0.762
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + p.x
    const len = radius * (0.8 + 0.66 * rr())
    const dx = Math.sin(a),
      dz = Math.cos(a)
    ctx.globalAlpha = 0.46
    ctx.lineWidth = 0.11
    ctx.beginPath()
    ctx.moveTo(x, z)
    ctx.lineTo(x + dx * len, z + dz * len)
    ctx.stroke()
    for (const side of [-1, 1]) {
      ctx.globalAlpha = 0.33 + rr() * 0.33
      ctx.lineWidth = 0.07
      ctx.beginPath()
      for (let j = 1; j < 24; j++) {
        const s = j / 24
        const t = len * (0.18 + rr() * 0.17) * Math.sqrt(1 - s)
        ctx.moveTo(x + dx * len * s, z + dz * len * s)
        ctx.lineTo(
          x + dx * (len * s + t * 0.67) + side * dz * t,
          z + dz * (len * s + t * 0.67) - side * dx * t,
        )
      }
      ctx.stroke()
    }
  }
  dark(x, z, radius * 1.72, 0.37)
}
export function applyShade() {
  parkShade.needsUpdate = true
}
