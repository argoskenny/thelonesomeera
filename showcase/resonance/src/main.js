import { Sound } from './sound.js?v=blast1'
import { Field } from './field.js?v=blast1'
import { nextMovement } from './orthogonal.js?v=ortho1'

const $ = (q) => document.querySelector(q)
const canvas = $('canvas'),
  ui = document.body,
  soundButton = $('#sound'),
  full = $('#full'),
  mode = $('#mode'),
  blast = $('#blast')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const beat = 60 / 78,
  bar = 4 * beat
const sat = (x) => Math.max(0, Math.min(1, x))
const ramp = (x) => ((x = sat(x)), x * x * (3 - 2 * x))
const mix = (a, b, f) => a + (b - a) * f
const forget = (a, dt, period) => a * Math.exp(-dt / period)
const ease = (a, b, dt, period) => b + forget(a - b, dt, period)
const fract = (x) => x - Math.floor(x)
const fresh = () => ({
  ortho: false,
  blast: false,
  shocks: [],
  reduced,
  time: 0,
  dt: 1 / 60,
  flow: 0,
  x: 0.5,
  y: 0.5,
  vx: 0,
  vy: 0,
  speed: 0,
  presence: 0,
  charge: 0,
  drag: 0,
  energy: 0.21,
  form: 0,
  from: 0,
  to: 1,
  blend: 0,
  seed: 0.31,
  curvature: 0.4,
  space: 0.5,
  symmetry: 0.08,
  chaos: 0,
  twist: 0,
  pitch: 0,
  bend: 0,
  memory: 0,
  nova: { time: -100, x: 0.5, y: 0.5, power: 0, flash: 0 },
  waves: [],
  strokes: [],
  hit: 0,
  echo: 0,
  phrase: 0,
  order: [0, 1, 2, 3, 4, 5, 6, 7],
  hand: 0,
  arc: 0,
})
let s = fresh(),
  field,
  hand,
  last,
  frameId,
  awakened = false
let lastMotion = -100,
  motionStamp = 0,
  mx = 0.5,
  my = 0.5,
  idleTimer
let pointerId = null
const sound = new Sound(({ x, y, power, kind }) => {
  const pulse = kind === 'pulse'
  const echo = kind === 'echo'
  if (echo) {
    s.echo = (x - 0.5) * power * 2
    s.pitch = mix(s.pitch, (0.5 - y) * 2, 0.19)
  }
  if (s.waves.length < 9) wave(x, y, power * (pulse ? 0.4 : 0.21), echo ? 0.26 : pulse ? 0.08 : 0.035)
})
function wave(x, y, power, ink) {
  s.waves.unshift({ time: s.time, x, y, power, ink })
  s.waves.length = Math.min(12, s.waves.length)
}
// A shock is consumed once as a velocity impulse. Its travelling pressure
// front remains in the score for the next second, even if another hit arrives.
function detonate(x, y, power, ignition = false) {
  const seed = fract(0.136 + s.time * 0.677 + s.hand + s.seed + s.shocks.length * 0.177)
  s.shocks.unshift({ x, y, time: s.time, seed, power, ignition, fresh: true })
  s.shocks.length = Math.min(s.shocks.length, 8)
  s.hit = 1
  sound.impact(x, y, power)
}
function showUI() {
  ui.classList.remove('idle')
  clearTimeout(idleTimer)
  idleTimer = setTimeout(
    () => {
      if (!hand && !document.querySelector('button:focus-visible')) ui.classList.add('idle')
    },
    awakened ? 3100 : 7800,
  )
}
function toggle(button, on, offText, onText) {
  button.setAttribute('aria-pressed', String(on))
  button.setAttribute('aria-label', (button.title = on ? onText : offText))
}
function startAudio() {
  try {
    const promise = sound.start()
    promise?.catch((e) => {
      sound.mute(true)
      toggle(soundButton, false, '開啟聲音', '靜音')
      console.warn(e)
    })
    ui.classList.add('played')
    awakened = true
    toggle(soundButton, true, '開啟聲音', '靜音')
  } catch (e) {
    console.warn(e)
  }
}
function touch(x, y, weight) {
  s.memory = Math.min(1, s.memory + 0.3 * weight)
  s.twist = mix(s.twist, (x - 0.5) * 2, weight * 0.55)
  s.pitch = mix(s.pitch, (0.5 - y) * 2, weight * 0.55)
  s.hand = fract(s.hand * 0.83 + x * 0.41 + y * 0.31 + fract(s.time / beat) * 0.22)
}
function move(e, initial = false) {
  showUI()
  const x = sat(e.clientX / innerWidth),
    y = sat(e.clientY / innerHeight)
  const dx = x - mx,
    dy = y - my,
    dt = Math.max(0.008, (e.timeStamp - motionStamp) / 1000)
  const distance = Math.hypot(dx, dy)
  if (!initial && dt < 0.5 && distance > 0) {
    const speed = sat(distance / (dt * 1.48))
    s.speed = Math.max(s.speed * 0.91, speed)
    s.vx = mix(s.vx, (speed * dx) / distance, 0.38)
    s.vy = mix(s.vy, (speed * dy) / distance, 0.38)
    s.memory = Math.min(1, s.memory + distance * 0.063)
    s.hand = fract(s.hand + distance * 0.028)
  }
  mx = x
  my = y
  motionStamp = e.timeStamp
  lastMotion = s.time
  s.x = x
  s.y = y
  if (hand && e.pointerId === pointerId) {
    const n = hand.stroke.length
    const p = hand.stroke[n - 1]
    const d = Math.hypot((x - p.x) * innerWidth, (y - p.y) * innerHeight)
    if (!hand.drag && d > 8 && s.charge < 0.17) {
      hand.drag = true
      s.strokes.push(hand.stroke)
      if (s.strokes.length > 6) s.strokes.shift()
    }
    if (hand.drag && d >= 2.1) {
      const steps = Math.min(24, Math.ceil(d / 6))
      for (let i = 1; i <= steps; i++)
        hand.stroke.push({
          x: mix(p.x, x, i / steps),
          y: mix(p.y, y, i / steps),
          time: s.time,
          arc: p.arc + (d * i) / steps / innerHeight,
        })
      if (hand.stroke.length > 1400) hand.stroke.splice(0, hand.stroke.length - 1400)
      touch(x, y, Math.min(0.18, d / 730))
    }
  }
}
function press(e) {
  if (hand || e.button !== 0 || !e.isPrimary) return
  move(e, true)
  if (!awakened || (!sound.muted && sound.ctx?.state === 'suspended')) startAudio()
  canvas.setPointerCapture((pointerId = e.pointerId))
  const { x, y, time } = s
  hand = { time, stroke: [{ x, y, time, arc: 0 }], drag: false }
  sound.strike(x, y, 0.82 + 0.18 * s.speed)
  if (s.blast) detonate(x, y, 1)
  else wave(x, y, 1, 0.91)
  s.hit = Math.min(1, s.hit + 0.39)
  touch(x, y, 0.83)
}
function end(e, cancel = false) {
  if (!hand || (e && e.pointerId !== pointerId)) return
  if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
  const { x, y, charge, time } = s
  if (!cancel && !hand.drag && charge > 0.16) {
    const power = ramp(charge / 0.91)
    s.seed = fract(time * 0.317 + s.hand * 1.714 + s.seed * 0.78 + 0.235)
    if (charge > 0.68) {
      const old = s.form
      const next = s.ortho ? nextMovement(old, s.seed) : (old + 1 + Math.floor(s.seed * 7)) % 8
      s.from = s.form = next
      s.to = (next + 1) % 8
      s.blend = 0
      s.phrase = time
      s.order = [next, ...s.order.filter((id) => id !== next)]
      s.to = s.order[1]
      s.flow += power * 2.6
    }
    s.nova = { x, y, time, power, flash: reduced ? 0 : ramp((charge - 0.64) / 0.36) * 0.94 }
    s.hit = 1
    sound.release(x, y, charge, s.seed)
    if (s.blast) detonate(x, y, 0.9 + 0.65 * power)
    else wave(x, y, power * 1.31, 1 + power)
    touch(x, y, 1)
  }
  s.charge = 0
  if (!cancel && hand.drag && hand.stroke.length > 12) {
    // Resample the drawing and let a later measure play its mirror image.
    const trace = hand.stroke
    s.refrain = Array.from({ length: 96 }, (_, i) => trace[Math.round(((trace.length - 1) * i) / 95)])
    s.returnAt = (Math.floor(s.time / bar) + 3) * bar
  }
  hand = null
  pointerId = null
  ui.classList.remove('absorbed')
  showUI()
}
canvas.addEventListener('pointerdown', press)
canvas.addEventListener('pointermove', (e) => {
  if (e.isPrimary) move(e)
})
canvas.addEventListener('pointerup', (e) => end(e))
for (const type of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (e) => end(e, true))
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener('pointerleave', () => {
  if (!hand) lastMotion = -100
})
window.addEventListener('blur', () => end(null, true))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    end(null, true)
    sound.ctx?.suspend()
  } else {
    last = undefined
    sound.ctx?.resume()
  }
})
document.addEventListener('focusin', showUI)
document.addEventListener('pointermove', (e) => {
  if (e.target !== canvas) showUI()
})
soundButton.onclick = () => {
  if (sound.muted) startAudio()
  else {
    sound.mute(true)
    toggle(soundButton, false, '開啟聲音', '靜音')
  }
  showUI()
}
// Change the visual alphabet without interrupting the transport or muting a sustained note.
function setMode(name, fromGesture = false) {
  const fromFluid = !s.blast && !s.ortho
  s.ortho = name === 'ortho'
  s.blast = name === 'blast'
  mode.setAttribute('aria-pressed', String(s.ortho))
  blast.setAttribute('aria-pressed', String(s.blast))
  ui.classList.toggle('orthogonal', s.ortho)
  s.shocks.length = 0
  s.nova.time = -100
  field?.reset()
  if (s.blast) {
    if (fromGesture && !awakened) startAudio()
    s.inherit = fromGesture && fromFluid
    detonate(0.5, 0.5, 1.18, true)
  }
  showUI()
}
setMode(new URL(location.href).searchParams.get('mode'))
function switchMode(name) {
  end(null, true)
  setMode(name, true)
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    const url = new URL(location.href)
    if (name) url.searchParams.set('mode', name)
    else url.searchParams.delete('mode')
    history.replaceState(history.state, '', url)
  }
}
mode.onclick = () => switchMode(s.ortho ? '' : 'ortho')
blast.onclick = () => switchMode(s.blast ? '' : 'blast')
$('#reset').onclick = () => {
  end(null, true)
  s = { ...fresh(), ortho: s.ortho, blast: s.blast }
  lastMotion = -100
  motionStamp = 0
  sound.reset()
  if (s.blast) detonate(0.5, 0.5, 1.18, true)
  field?.reset()
  showUI()
  if (s.ortho) return
  $('#reset .fluid').animate([{ transform: 'rotate(-320deg)' }, { transform: 'rotate(0deg)' }], {
    duration: 560,
    easing: 'ease-out',
  })
}
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) full.hidden = true
full.onclick = async () => {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement)
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
    else await (ui.requestFullscreen || ui.webkitRequestFullscreen).call(ui)
  } catch (e) {
    console.warn(e)
  }
  showUI()
}
for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
  document.addEventListener(type, () => {
    toggle(full, !!(document.fullscreenElement || document.webkitFullscreenElement), '全螢幕', '離開全螢幕')
    field?.resize()
  })

function advance(dt) {
  s.time += dt
  s.dt = dt
  const time = s.time
  const lapse = time - lastMotion
  s.speed = forget(s.speed, dt, 0.16)
  s.vx = forget(s.vx, dt, 0.14)
  s.vy = forget(s.vy, dt, 0.14)
  s.presence = ease(s.presence, hand || lapse < 0.35 ? 1 : 0, dt, hand ? 0.055 : lapse < 0.35 ? 0.12 : 0.9)
  s.drag = ease(s.drag, hand?.drag ? 1 : 0, dt, 0.09)
  s.charge = hand && !hand.drag ? ramp((time - hand.time - 0.33) / 2.72) : 0
  ui.classList.toggle('absorbed', s.charge > 0.45)
  s.hit = forget(s.hit, dt, 1.75)
  s.memory = forget(s.memory, dt, 42)
  s.echo = forget(s.echo, dt, 2.4)
  s.twist = forget(s.twist, dt, 27)
  s.pitch = forget(s.pitch, dt, 27)
  s.bend = ease(s.bend, s.twist + s.echo + s.presence * (s.x - 0.5), dt, 0.54)
  while (s.shocks.length && time - s.shocks.at(-1).time > 1.12) s.shocks.pop()
  s.waves = s.waves.filter((w) => time - w.time < 2.55)
  s.strokes = s.strokes.filter((p) => time - p[p.length - 1].time < 5.5 || p === hand?.stroke)
  if (s.refrain && time >= s.returnAt) {
    const line = s.refrain
    if (!hand) {
      const reverse = s.symmetry > 0.5
      const ghost = line.map(({ x, y, arc }, i) => ({
        x: 0.5 + (0.5 - x) * 0.74,
        y: 0.5 + (reverse ? 0.5 - y : y - 0.5) * 0.74,
        arc: arc * 0.74,
        time: time - 0.84 + (i / line.length) * 0.31,
      }))
      s.strokes.push(ghost)
      const note = ghost[Math.floor(s.symmetry * 90)]
      wave(note.x, note.y, 0.48, 0.34)
      s.bend += (note.x - 0.5) * 0.75
    }
    s.refrain = null
  }
  // Six-bar phrases. The final two bars are a continuous change of coordinates.
  const duration = 6 * bar * (reduced ? 1.36 : 1)
  const pos = (time - s.phrase) / duration
  if (pos >= 1) {
    s.phrase += duration
    s.order.push(s.order.shift())
    s.form = s.from = s.order[0]
    if (s.from === 0 || s.memory > 0.32) {
      const i = 1 + Math.floor((s.memory > 0.32 ? fract(s.hand + s.seed) : Math.random()) * 6)
      ;[s.order[1], s.order[i]] = [s.order[i], s.order[1]]
    }
    s.to = s.order[1]
  }
  s.blend = ramp(((time - s.phrase) / duration - 0.63) / 0.37)
  if (s.blend > 0.5) s.form = s.to
  const cycle = fract(time / (bar * 24) + 0.08)
  const rise = ramp(cycle / 0.62) * (1 - ramp((cycle - 0.64) / 0.25))
  const split = ramp((cycle - 0.588) / 0.08) * (1 - ramp((cycle - 0.675) / 0.093))
  s.energy = sat(
    0.11 + 0.77 * rise + 0.11 * Math.sin(0.41 * time) + 0.42 * s.speed + 0.26 * s.drag + 0.58 * s.hit,
  )
  s.chaos = split * (reduced ? 0.21 : 0.55) + 0.043 * s.speed + 0.084 * s.hit
  s.flow += dt * (0.63 + 0.53 * s.energy + 0.44 * s.speed + 0.21 * s.drag) * (reduced ? 0.51 : 1)
  s.curvature = field.pickup.tension
  s.spread = field.pickup.width
  const m = sound.update(s)
  s.space = m.space
  s.symmetry = ease(s.symmetry, m.harmony, dt, 0.72)
  field.draw(s, m)
}
function loop(now) {
  const dt = last === undefined ? 1 / 60 : Math.max(0.001, (now - last) / 1000)
  last = now
  if (!document.hidden) advance(Math.min(dt, 0.15))
  frameId = requestAnimationFrame(loop)
}
function boot() {
  try {
    field = new Field(canvas)
    $('output').textContent = ''
    last = undefined
    frameId = requestAnimationFrame(loop)
    showUI()
  } catch (e) {
    console.error(e)
    $('output').textContent = '請使用支援 WebGL 2 的瀏覽器並開啟硬體加速。'
  }
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  cancelAnimationFrame(frameId)
})
canvas.addEventListener('webglcontextrestored', boot)
window.addEventListener('resize', () => field?.resize())
boot()
