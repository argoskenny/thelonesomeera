import { clamp, seeded } from './fight.js'
const PI = Math.PI
// Offscreen dry-brush masks for the vermilion title stroke, sumi-e panels and gilded button.
export function brushes() {
  const r = seeded(19)
  const c = document.createElement('canvas')
  c.width = 960
  c.height = 212
  const g = c.getContext('2d')
  for (let i = 0; i < 2500; i++) {
    const y = 11 + r() * 178,
      x = 96 - 77 * r() ** 2
    g.beginPath()
    g.moveTo(x + 22 - y * 0.12, y)
    g.quadraticCurveTo(378, y - 11 - r() * 5, 966 - r() ** 3 * 193 - Math.abs(100 - y) * 1.42, y + 10 + r() * 11)
    g.strokeStyle = 'rgba(255,255,255,' + (0.08 + r() * 0.74) + ')'
    g.lineWidth = r() * 2.8
    g.stroke()
  }
  for (let i = 0; i < 172; i++) {
    g.beginPath()
    g.arc(r() * 960, r() * 212, r() ** 4 * 5 + 0.54, 0, 2 * PI)
    g.fill()
  }
  document.documentElement.style.setProperty('--brush', 'url(' + c.toDataURL() + ')')
  c.width = c.height = 200
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = r() < 0.5 ? '#ffc85b19' : '#230d0b24'
    g.fillRect(r() * 200, r() * 200, r() * 1.7, r() * 1.7)
  }
  document.documentElement.style.setProperty('--paper', 'url(' + c.toDataURL() + ')')
}
export class FX {
  constructor(canvas) {
    this.c = canvas
    this.g = canvas.getContext('2d')
    const r = seeded(416)
    this.gold = Array.from({ length: 90 }, () => [r(), r(), r(), r(), r()])
    this.reset()
    this.resize()
  }
  resize() {
    this.c.width = innerWidth
    this.c.height = innerHeight
  }
  reset() {
    this.bursts = []
    this.flare = 0
    this.palms = []
  }
  burst(x, y, amount = 1, blue = false) {
    this.flare = amount * 0.11
    const sparks = Array.from({ length: Math.ceil(47 * amount) }, () => {
      const a = Math.random() * PI * 2,
        v = Math.random() * 355 + 95
      return [Math.cos(a) * v * amount, Math.sin(a) * v * amount, Math.random() * 3 + 1, Math.random()]
    })
    this.bursts.push({ x, y, amount, sparks, t: 0, blue })
  }
  draw(stage, f, mode, time, dt) {
    const g = this.g,
      w = this.c.width,
      h = this.c.height
    g.clearRect(0, 0, w, h)
    const title = mode === 'title' || mode === 'result'
    const power = f.p.find((a) => a.action === 'palm')
    const intense = !!power || !!f.tug || (!title && f.phase === 3)
    if (title || intense) {
      for (const [x, y, s, k, v] of this.gold) {
        g.save()
        g.translate(
          (x + 0.033 * Math.sin(time * 0.42 + y * 9)) * w,
          ((((10 + y - time * 0.047 * (0.5 + k)) % 1) + 1) % 1) * h,
        )
        g.rotate(time * (v * 4 - 2))
        g.globalAlpha = (0.44 + 0.34 * Math.sin(time * 3 + y * 36)) * (title ? 1 : 0.65)
        g.fillStyle = v > 0.32 ? '#ffcb61' : '#ff3d0c'
        g.fillRect(-s, -s, s * 4 + 1, s * 6 + 0.2)
        g.restore()
      }
    }
    if (intense && !stage.reducedMotion) {
      for (let j = 0; j < 65; j++) {
        const a = (j * PI * 2) / 65,
          dx = Math.cos(a) * w * 0.8,
          dy = Math.sin(a) * h * 0.8
        const t = 0.46 + 0.42 * Math.abs(Math.sin(time * 8 + j * 13))
        g.beginPath()
        g.moveTo(w * 0.5 + dx, h * 0.5 + dy)
        g.lineTo(w * 0.5 + dx * t, h * 0.5 + dy * t)
        g.lineTo(w * 0.5 + dx + 6, h * 0.5 + dy - 4)
        g.fillStyle = j % 5 === 0 ? '#f739154a' : '#ffddb334'
        g.fill()
      }
    }
    if (power && power.age < 0.73) {
      const actor = stage.cast[power.id]
      for (const point of [actor.primary, actor.secondary]) {
        const [x, y] = stage.screen(point)
        this.palms.push({ x, y, t: 0, dx: power.fx || 0.8 })
      }
    }
    for (const p of this.palms) {
      p.t += dt
      g.save()
      g.globalAlpha = 0.46 * clamp(1 - p.t / 0.18)
      g.translate(p.x, p.y)
      g.scale(((p.dx > 0 ? 1 : -1) * h) / 730, h / 730)
      g.fillStyle = '#ffe6a8'
      g.beginPath()
      g.ellipse(0, 0, 11, 16, -0.25, 0, PI * 2)
      g.fill()
      for (let i = 0; i < 4; i++) {
        g.beginPath()
        g.ellipse((i - 1.5) * 5, -18, 2.4, 12 - i, 0, 0, PI * 2)
        g.fill()
      }
      g.fillStyle = '#ffd06190'
      g.beginPath()
      g.moveTo(-11, -7)
      g.lineTo(-147, 21)
      g.lineTo(1, 11)
      g.fill()
      g.restore()
    }
    this.palms = this.palms.filter((p) => p.t < 0.18)
    if (this.flare > 0.01 && !stage.reducedMotion) {
      g.fillStyle = 'rgba(255,230,174,' + this.flare + ')'
      g.fillRect(0, 0, w, h)
      this.flare *= Math.exp(-dt * 15)
    }
    for (const b of this.bursts) {
      const { x, y, sparks, blue, amount } = b
      b.t += dt
      const t = b.t
      g.save()
      g.translate(x, y)
      const size = Math.min(h, w) / 750
      g.scale(size, size)
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = clamp(1 - t * 2.6)
      g.strokeStyle = blue ? '#99d8fa' : '#ffce71'
      g.lineWidth = clamp(1 - t * 3) * 6
      g.beginPath()
      g.ellipse(0, 0, amount * t * 493, amount * t * 278, -0.25, 0, PI * 2)
      g.stroke()
      for (const [vx, vy, r, k] of sparks) {
        const q = 1 - Math.exp(-t * 3.9)
        g.globalAlpha = clamp(1.2 - t * (1.6 + k))
        g.beginPath()
        g.moveTo(vx * q * 0.46, vy * q * 0.46 + t * t * 85)
        g.lineTo(vx * q * (0.49 + k * 0.18), vy * q * (0.49 + k * 0.18) + t * t * 85)
        g.lineWidth = r
        g.strokeStyle = blue ? '#6ddafe' : k < 0.65 ? '#ffa32a' : '#fa2905'
        g.stroke()
      }
      g.restore()
    }
    this.bursts = this.bursts.filter((b) => b.t < 0.78)
  }
}
