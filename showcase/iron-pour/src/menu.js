// Scuffed, screen-printed title. Keep the actual text selectable by assistive tech.
export function decorateMenu(canvas) {
  const plate = document.createElement('canvas')
  plate.width = 940
  plate.height = 480
  const mask = plate.getContext('2d')
  mask.fillRect(0, 0, 940, 480)
  mask.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 33000; i++) {
    const x = Math.random() * 940,
      y = Math.random() * 480
    mask.fillStyle = `rgba(0,0,0,${Math.random() * 0.75})`
    const s = 0.3 + Math.random() ** 5 * 2.8
    mask.fillRect(x, y, s, s * 0.68)
    if (i % 94 === 0) {
      mask.save()
      mask.translate(x, y)
      mask.rotate(-0.8 + Math.random())
      mask.fillRect(0, 0, Math.random() * 35, 0.6)
      mask.restore()
      for (let j = 0; j < 29; j++)
        mask.fillRect(x + Math.random() * 18, y + Math.random() * 7, Math.random() * 3, 1.4)
    }
  }
  document.querySelector('h1').style.setProperty('--wear', `url(${plate.toDataURL()})`)
  const ctx = canvas.getContext('2d')
  const motes = Array.from({ length: 74 }, () => ({}))
  const rand = Math.random
  function reset(p, age = 0) {
    p.life = rand() * 2 + 1.1
    p.age = age * p.life
    p.size = 0.55 + rand() ** 2 * 2.45
    p.x = 0.43 + rand() * 0.26
    p.y = 0.81 + rand() * 0.11
    p.dx = -0.34 + rand() * 0.48
    p.dy = -0.08 - rand() * 0.52
  }
  motes.forEach((p) => reset(p, rand()))
  function draw(dt) {
    if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const w = innerWidth,
      h = innerHeight
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    ctx.clearRect(0, 0, w, h)
    ctx.shadowColor = 'rgb(255,76,10)'
    ctx.shadowBlur = 7
    for (const p of motes) {
      p.age += Math.min(dt, 0.06)
      if (p.age > p.life) reset(p)
      const t = p.age / p.life
      const x = (p.x + t * p.dx) * w,
        y = (p.y + t * p.dy) * h
      ctx.globalAlpha = (0.42 + rand() * 0.49) * Math.sin(t * Math.PI)
      ctx.fillStyle = p.size > 1.6 ? '#ff8526' : '#ffb95a'
      ctx.fillRect(x, y, p.size, p.size * 0.82)
    }
  }
  return draw
}
