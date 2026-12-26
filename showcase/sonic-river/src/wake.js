// One transparent layer in the cover's 1200 × 675 coordinate space.
// The existing game loop drives it. No WebGL, device-pixel scaling or second timer.
export function createWake(canvas, mobile) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const ctx = canvas.getContext('2d')
  const spark = document.createElement('canvas')
  spark.width = spark.height = 96
  const light = spark.getContext('2d')
  if (!ctx || !light) return { frame() {}, release() {} }
  const glow = light.createRadialGradient(48, 48, 0, 48, 48, 48)
  glow.addColorStop(0, '#f3ffff')
  glow.addColorStop(.08, '#7fffffdb')
  glow.addColorStop(.32, '#05bfff66')
  glow.addColorStop(.65, '#006aff28')
  glow.addColorStop(1, '#005aff00')
  light.fillStyle = glow
  light.fillRect(0, 0, 96, 96)

  // Follow the three jets, front rim and the pressure wave behind the helmet.
  const jets = [
    [1010, 369, 1100, 282, 1270, 220],
    [1019, 400, 1130, 353, 1270, 320],
    [1033, 296, 1110, 238, 1270, 155],
    [894, 297, 989, 334, 1103, 734],
    [516, 360, 501, 160, 753, -14],
    [1008, -14, 1150, 45, 1230, 178]
  ]
  const particles = Array.from({ length: 88 }, (_, i) => {
    // Rays diverge from the vanishing point. Keep the face and type clear.
    const angle = i % 3 === 0 ? -.84 + Math.random() * 1.16 : .26 + Math.random() * 2.86
    return {
      x: Math.cos(angle), y: Math.sin(angle), seed: Math.random(),
      rate: .45 + Math.random() * .71, warm: angle > .26 && i % 2 === 1,
      size: .45 + Math.random() ** 3 * 2.35
    }
  })
  let last = 0

  function flare(x, y, w, h, alpha) {
    ctx.globalAlpha = alpha
    ctx.drawImage(spark, x - w, y - h, 2 * w, 2 * h)
  }
  function release() {
    if (canvas.width !== 1) canvas.width = canvas.height = 1
    last = 0
  }

  function frame(now, lite) {
    if (motion.matches) return release()
    if (document.hidden) return
    const low = mobile || lite
    const interval = 1000 / (low ? 24 : 60)
    const elapsed = now - last
    if (elapsed < interval - .5 || document.querySelector('dialog[open]')) return
    last = now - (elapsed > 2 * interval ? 0 : Math.max(0, elapsed - interval))
    const time = now / 1000
    const width = low ? 768 : 1200
    if (canvas.width !== width) {
      canvas.width = width
      canvas.height = width * 9 / 16
      ctx.scale(width / 1200, width / 1200)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
    }
    ctx.clearRect(0, 0, 1200, 675)
    const pulse = (.5 + .5 * Math.sin(time * 2.6)) ** 4
    const power = .5 + .49 * pulse

    // Sample quadratic curves and orient a pair of tapered lights to the tangent.
    for (let i = 0; i < jets.length; i++) {
      const [ax, ay, bx, by, cx, cy] = jets[i]
      const wave = i > 3, rim = i === 3
      const u = (time * (wave ? .42 : rim ? 1.27 : 1.83 + i * .27) + i * .39) % 1
      const v = 1 - u
      const x = v * v * ax + 2 * v * u * bx + u * u * cx
      const y = v * v * ay + 2 * v * u * by + u * u * cy
      const angle = Math.atan2(v * (by - ay) + u * (cy - by), v * (bx - ax) + u * (cx - bx))
      const alpha = Math.min(1, 6 * u, 6 * v) * power
      const radius = wave ? 79 : rim ? 97 : 161
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      flare(0, 0, radius, wave ? 12 : 25, alpha)
      flare(0, 0, radius, 5, alpha)
      if (!wave) flare(-22, 0, radius, 3, alpha)
      ctx.restore()
    }
    flare(1020, 392, 126, 126, power)
    flare(1020, 392, 187, 7, power)
    flare(725, 457, 110, 71, power)
    flare(725, 457, 148, 5, power)
    flare(577, 326, 70, 4, .65 * pulse)
    const glint = (time * .32) % 1
    if (glint < .32) {
      const x = glint / .32
      flare(716 + 78 * x, 149 - 13 * x, 38, 9, Math.sin(Math.PI * x) * .86)
    }
    for (let i = 0; i < (low ? 28 : particles.length); i++) {
      const p = particles[i]
      const phase = (p.seed + time * p.rate) % 1
      const d = (p.y < .26 ? 342 : 94) + phase * phase * (p.y > .5 || p.x > 0 ? 405 : 720)
      const x = 724 + p.x * d, y = 454 + p.y * d
      if (y > 720 || x > 1320 || x < -90) continue
      const length = (9 + 43 * phase) * p.size * (1 + pulse)
      const alpha = Math.min(1, phase * 3) * (p.warm ? .85 : .74)
      ctx.globalAlpha = alpha * .56
      ctx.lineWidth = p.size
      ctx.strokeStyle = p.warm ? '#ff9139' : '#44d7ff'
      ctx.beginPath()
      ctx.moveTo(x - p.x * length, y - p.y * length)
      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.warm ? '#ffedac' : '#e4ffff'
      ctx.fillRect(x, y, p.size, p.size)
    }
  }
  return { frame, release }
}
