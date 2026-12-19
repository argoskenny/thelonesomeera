// Audio is created only in a user gesture. All times below use the audio clock.
export class FoundryAudio {
  constructor() {
    this.muted = false
    this.last = new WeakMap()
    this.nextClank = 0
    this.nextSpark = 0
    this.pouring = false
  }

  unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    if (!this.ctx) {
      this.ctx = new Audio()
      this.setup()
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.ctx.suspend().catch(() => {})
        else if (!this.muted) this.ctx.resume().catch(() => {})
      })
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
  }

  setMuted(muted) {
    this.muted = muted
    if (!this.ctx) return
    if (!muted && !document.hidden && this.ctx.state !== 'running') this.unlock()
    this.smooth(this.master.gain, muted ? 0 : 0.8, 0.015)
  }

  smooth(param, value, duration) {
    if (this.last.get(param) === value) return
    this.last.set(param, value)
    param.setTargetAtTime(value, this.ctx.currentTime, duration)
  }

  gain(level, output) {
    const node = this.ctx.createGain()
    node.gain.value = level
    node.connect(output)
    return node
  }

  setup() {
    const c = this.ctx
    const limiter = c.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.knee.value = 5
    limiter.ratio.value = 6
    limiter.connect(c.destination)
    this.master = this.gain(this.muted ? 0 : 0.8, limiter)
    this.room = this.gain(1, this.master)
    this.ambient = this.gain(0, this.room)
    this.stream = this.gain(0, this.room)
    this.spark = this.gain(0, this.room)

    // A short, dark reflection from the opposite wall of the shop.
    const wall = c.createDelay()
    wall.delayTime.value = 0.093
    const damp = c.createBiquadFilter()
    damp.frequency.value = 2400
    this.room.connect(wall)
    wall.connect(damp)
    damp.connect(this.gain(0.14, this.master))
    damp.connect(this.gain(0.29, wall))

    this.noise = c.createBuffer(2, Math.floor(c.sampleRate * 3.7), c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = this.noise.getChannelData(ch)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }

    // Air extraction and the slightly beating harmonics of the line motor.
    this.band(185, 0.7, this.gain(0.21, this.ambient))
    this.band(1340, 0.8, this.gain(0.036, this.ambient))
    for (const [hz, level] of [
      [59.8, 0.022],
      [119.6, 0.016],
      [120.3, 0.006],
      [359.2, 0.004],
    ]) {
      const motor = c.createOscillator()
      motor.frequency.value = hz
      motor.connect(this.gain(level, this.ambient))
      motor.start()
    }
    this.band(330, 0.67, this.gain(0.31, this.stream))
    this.resonance = this.band(700, 2, this.gain(0.2, this.stream))
    this.band(3550, 0.9, this.spark)
  }

  // Filtered noise, either a sustained bed or a short, independently offset impact.
  band(hz, q, output, time = this.ctx.currentTime, duration = 0) {
    const source = this.ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const band = this.ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = hz
    band.Q.value = q
    source.connect(band)
    band.connect(output)
    source.start(time, Math.random() * this.noise.duration)
    if (duration) source.stop(time + duration)
    return band.frequency
  }

  strike(time, hz, level, duration, output = this.room, noise = false) {
    const env = this.gain(0, output)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(level, time + 0.003)
    env.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    if (noise) {
      this.band(hz, 0.8, env, time, duration)
    } else {
      const tone = this.ctx.createOscillator()
      tone.frequency.value = hz
      tone.connect(env)
      tone.start(time)
      tone.stop(time + duration)
    }
  }

  clank(time, hz, strength) {
    this.strike(time, 1800, strength * 3, 0.09, this.ambient, true)
    this.strike(time, hz, strength, 0.58, this.ambient)
    this.strike(time, hz * 2.73, strength * 0.53, 0.37, this.ambient)
    this.strike(time, hz * 5.16, strength * 0.24, 0.23, this.ambient)
  }

  update({ playing, flow = 0, hit, fill = 0, paused }) {
    if (!this.ctx || this.ctx.state !== 'running') return
    const t = this.ctx.currentTime
    const power = playing && !paused && !this.muted ? Math.sqrt(flow) : 0
    this.smooth(this.ambient.gain, paused ? 0.08 : playing ? 1 : 0.32, 0.13)
    this.smooth(this.stream.gain, power, 0.045)
    this.smooth(this.spark.gain, power * (hit ? 0.086 : 0.15), power ? 0.04 : 0.12)
    this.smooth(this.resonance, hit ? 560 + Math.round(fill * 540) : 390, 0.085)

    if (!playing || paused || this.muted) {
      this.pouring = false
      this.nextClank = t + 1.6
      return
    }
    if (power > 0.08 !== this.pouring) {
      this.pouring = !this.pouring
      this.clank(t, this.pouring ? 232 : 169, 0.023)
    }
    if (t >= this.nextClank) {
      const base = 110 + Math.random() * 60
      this.clank(t, base, 0.028)
      this.clank(t + 0.17, base * 1.29, 0.014)
      this.nextClank = t + 3.3 + Math.random() * 2.7
    }
    if (power && t >= this.nextSpark) {
      this.strike(
        t,
        1500 + Math.random() * 4400,
        power * (hit ? 0.11 : 0.2),
        0.025 + Math.random() * 0.08,
        this.room,
        true,
      )
      this.nextSpark = t + 0.045 + Math.random() * (hit ? 0.14 : 0.055)
    }
  }

  cue(name) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime
    if (name === 'spill') {
      this.strike(t, 420, 0.52, 0.36, this.room, true)
      this.strike(t, 3000, 0.24, 0.55, this.room, true)
      return
    }
    const notes = {
      start: [294, 440],
      ready: [988],
      success: [587, 880],
      end: [587, 587],
      tick: [831],
      click: [440],
    }[name]
    const short = name === 'click' || name === 'tick'
    notes?.forEach((hz, index) => {
      const at = t + index * (name === 'success' ? 0.075 : 0.14)
      this.strike(at, hz, short ? 0.048 : 0.071, short ? 0.085 : 0.49, this.master)
      this.strike(at, hz * 2.01, 0.018, short ? 0.045 : 0.2, this.master)
    })
  }
}
