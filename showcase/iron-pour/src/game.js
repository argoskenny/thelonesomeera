// All distances are in metres. A mold retains its contents as the line advances.
export const PITCH = 0.84
export const RADIUS = 0.121
export const MIN_KG = 4.5
export const CAPACITY = 5.3
export const REWARD = 100
export const PENALTY = 50
const FAST_RATE = 1.59
const FINISH_RATE = 0.42
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

// Keep a reading just outside the tolerance from rounding into the passing band.
export function displayKg(kg) {
  if (kg < MIN_KG) return Math.min(kg, MIN_KG - 0.01).toFixed(2)
  if (kg > CAPACITY) return Math.max(kg, CAPACITY + 0.01).toFixed(2)
  return kg.toFixed(2)
}

// A fully aligned pour reaches 4.5 kg in ~3.1 s, including the initial tilt.
// Leave progressively less time to release, change molds and correct drift.
const levels = [
  { seconds: 30, interval: 6 },
  { seconds: 40, interval: 5.5 },
  { seconds: 50, interval: 5 },
  { seconds: 60, interval: 4.5 },
  { seconds: 70, interval: 4.3 },
]
export const LEVEL_COUNT = levels.length

export function levelConfig(index) {
  const { seconds, interval } = levels[index - 1]
  return { index, seconds, interval, speed: PITCH / interval, sway: 0.041 + (index - 1) * 0.012 }
}

function mold(id, x, index) {
  const variation = [0, -0.65, 0.55, 0.17, -0.4, 0.82, -0.81]
  const z = variation[Math.abs(id) % variation.length] * Math.min(0.16, 0.064 + 0.02 * index)
  return { id, x, z, kg: 0, status: 'open', heat: 0 }
}

export class Game {
  constructor(index = 1) {
    this.level = levelConfig(index)
    this.state = 'playing'
    this.remaining = this.level.seconds
    this.elapsed = this.completed = this.spoiled = this.underweight = this.waste = 0
    this.pressed = false
    this.flow = this.tilt = 0
    this.x = this.z = this.baseX = this.baseZ = 0
    this.active = null
    this.molds = Array.from({ length: 11 }, (_, i) => mold(i - 5, (5 - i) * PITCH, index))
    this.target = this.molds[5]
    this.events = []
  }

  get failed() {
    return this.underweight + this.spoiled
  }

  get score() {
    return this.completed * REWARD - this.failed * PENALTY
  }

  get ready() {
    return this.active?.status === 'full'
  }

  aim(x, z) {
    this.baseX = clamp(x, -2.25, 2.25)
    this.baseZ = clamp(z, -0.4, 0.38)
  }

  pause() {
    if (this.state === 'playing') {
      this.state = 'paused'
      this.pressed = false
      this.flow = 0
    }
  }

  resume() {
    if (this.state === 'paused') this.state = 'playing'
  }

  pour(on) {
    if (this.state !== 'playing' || this.pressed === on) return
    this.pressed = on
    if (on) return
    this.flow = 0
    this.finishMold()
    this.active = null
  }

  finishMold() {
    const m = this.active
    if (!m || (m.status !== 'open' && m.status !== 'full')) return
    if (m.kg > CAPACITY) {
      m.status = 'spoiled'
      this.spoiled++
      this.events.push('spill')
    } else if (m.kg < MIN_KG) {
      m.status = 'short'
      this.underweight++
      this.events.push('short')
    } else {
      m.status = 'done'
      this.completed++
      this.events.push('success')
    }
    this.lastResult = m
  }

  step(dt) {
    if (this.state !== 'playing' || !(dt > 0)) return
    // Integrate through missed frames so neither the timer nor a pour depends on FPS.
    let left = Math.min(dt, this.remaining)
    while (left > 1e-9) {
      const slice = Math.min(1 / 90, left)
      this.advance(slice)
      left -= slice
    }
    this.remaining = Math.max(0, this.level.seconds - this.elapsed)
    if (this.remaining < 1e-8) {
      this.remaining = 0
      // The timer cuts off the last pour just like releasing the control.
      this.finishMold()
      this.active = null
      this.state = 'finished'
      this.pressed = false
      this.flow = 0
    }
  }

  advance(dt) {
    const { speed, sway, index } = this.level
    this.elapsed += dt
    const t = this.elapsed * Math.min(1.35, 1 + 0.04 * (index - 1))
    const amp = sway * (0.77 + 0.23 * this.tilt)
    this.x = this.baseX + amp * (0.71 * Math.sin(t * 2.8) + 0.29 * Math.sin(t * 5.2))
    this.z = this.baseZ + amp * (0.56 * Math.sin(t * 2.15) + 0.27 * Math.sin(t * 4.7))
    this.tilt = clamp(this.tilt + dt * (this.pressed ? 3.6 : -4.4), 0, 1)
    const valve = this.pressed ? clamp((this.tilt - 0.8) * 5, 0, 1) : 0
    this.target = null
    for (const m of this.molds) {
      m.x += dt * speed
      if (m.status !== 'open' && m.status !== 'full') m.heat = Math.max(0.38, m.heat - dt * 0.055)
      if ((this.x - m.x) ** 2 + (this.z - m.z) ** 2 <= RADIUS ** 2) this.target = m
    }
    if (this.molds[0].x > PITCH * 5.5) {
      this.molds.shift()
      const last = this.molds.at(-1)
      this.molds.push(mold(last.id + 1, last.x - PITCH, index))
    }
    this.flow = valve * (this.ready ? FINISH_RATE / FAST_RATE : 1)
    if (!valve) return
    const m = this.target
    // One press follows one mold, even if the stream drifts outside briefly.
    if (!this.active && m?.status === 'open') this.active = m
    if (!m || m !== this.active || m.status === 'spoiled') {
      this.waste += this.flow * FAST_RATE * dt
      return
    }
    // Apply the slower finishing rate only to the part of this step in the passing band.
    const duration = dt * valve
    const fast = Math.min(duration, Math.max(0, MIN_KG - m.kg) / FAST_RATE)
    m.kg += fast * FAST_RATE + (duration - fast) * FINISH_RATE
    for (const limit of [MIN_KG, CAPACITY]) {
      if (Math.abs(m.kg - limit) < 1e-10) m.kg = limit
    }
    m.heat = 1
    if (m.kg > CAPACITY) {
      this.finishMold()
    } else if (!this.ready && m.kg >= MIN_KG) {
      m.status = 'full'
      this.events.push('ready')
    }
  }
}
