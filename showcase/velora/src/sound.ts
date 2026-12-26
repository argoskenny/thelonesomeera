const clamp = (v: number) => Math.min(1, Math.max(0, v))
const focus = (progress: number, center: number, radius: number) => {
  const x = clamp(1 - Math.abs(progress - center) / radius)
  return x * x * (3 - 2 * x)
}

function makeGraph(ctx: AudioContext) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // Independent channels with a gentle high-frequency roll-off. Warm up the
  // filter with the end of the loop so that its state matches at the join.
  const noise = ctx.createBuffer(2, Math.round(ctx.sampleRate * 3.7), ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = noise.getChannelData(channel)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    let low = 0
    for (let i = -128; i < samples.length; i++) {
      const white = samples[i < 0 ? samples.length + i : i]
      low += (white - low) * 0.12
      if (i >= 0) samples[i] = low * 1.7 + white * 0.08
    }
  }
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  source.start()

  function band(q: number) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    const amp = ctx.createGain()
    amp.gain.value = 0
    source.connect(filter).connect(amp).connect(master)
    return { frequency: filter.frequency, gain: amp.gain }
  }
  const air = band(0.73)
  const turbine = band(13)

  // Offset rotors produce a slow beat at idle, tightening under acceleration.
  const motor = ctx.createGain()
  motor.gain.value = 0
  motor.connect(master)
  const harmonics = new Float32Array([0, 1, 0.53, 0.21, 0.045, 0, 0.08, 0, 0.045])
  const wave = ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics)
  const rotors = [0, 21].map((cents) => {
    const rotor = ctx.createOscillator()
    rotor.setPeriodicWave(wave)
    rotor.frequency.value = 42
    rotor.detune.value = cents
    rotor.connect(motor)
    rotor.start()
    return rotor.frequency
  })

  // A struck latch has a short, high initial contact and a lower body resonance.
  function strike(time: number, from: number, to: number, duration: number, level: number) {
    const impulse = ctx.createBufferSource()
    impulse.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 2.4
    filter.frequency.setValueAtTime(from, time)
    filter.frequency.exponentialRampToValueAtTime(to, time + duration)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(level, time + 0.003)
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    impulse.connect(filter).connect(env).connect(master)
    impulse.start(time, Math.random() * 3, duration)
  }
  return { master: master.gain, air, turbine, rotors, motor: motor.gain, strike }
}

export class Acoustics {
  private context?: AudioContext
  private graph?: ReturnType<typeof makeGraph>
  private enabled = false
  private suspendTimer = 0
  private previous = 0
  private lastStrike = -1
  private lastUpdate = -1

  async toggle(): Promise<boolean> {
    if (!this.context) {
      try {
        this.context = new AudioContext()
        this.graph = makeGraph(this.context)
        document.addEventListener('visibilitychange', this.sync)
      } catch {
        void this.context?.close()
        this.context = undefined
        return false
      }
    }
    this.enabled = !this.enabled
    await this.sync()
    return this.enabled
  }

  private sync = async () => {
    const ctx = this.context
    const master = this.graph?.master
    if (!ctx || !master) return
    window.clearTimeout(this.suspendTimer)
    if (!this.enabled || document.hidden) {
      master.setTargetAtTime(0, ctx.currentTime, 0.022)
      this.suspendTimer = window.setTimeout(() => {
        void ctx.suspend().catch(() => {})
      }, 160)
      return
    }
    try {
      await ctx.resume()
      if (this.enabled && !document.hidden) {
        this.lastUpdate = -1
        master.setTargetAtTime(0.7, ctx.currentTime, 0.075)
      }
    } catch {
      this.enabled = false
    }
  }

  update(progress: number, velocity: number, parked = false): void {
    const prev = this.previous
    this.previous = progress
    const g = this.graph
    const ctx = this.context
    if (!g || !ctx || !this.enabled || document.hidden || ctx.state !== 'running') return
    const t = ctx.currentTime
    const direction = Math.sign(progress - prev)
    const crossing = [1.66, 1.89, 2.12, 2.36].some((point) => prev < point !== progress < point)
    if (crossing && t - this.lastStrike > 0.14) {
      this.lastStrike = t
      const opening = direction > 0
      g.strike(t, opening ? 390 : 1620, opening ? 1950 : 280, 0.24, 0.55)
      g.strike(t + 0.072, 2300, 1300, 0.048, 0.9)
      g.strike(t + 0.084, 245, 100, 0.17, 0.85)
    }

    // Smooth at audio rate instead of scheduling a new event on every frame.
    if (t - this.lastUpdate < 1 / 30) return
    this.lastUpdate = t
    const aero = parked ? 0 : focus(progress, 1, 0.74)
    const chase = parked ? 0 : focus(progress, 3.05, 0.64)
    const motion = clamp(Math.abs(velocity) * 0.56)
    const load = chase * (0.78 + 0.13 * Math.sin(t * 0.92) + 0.09 * motion)
    const wind = 0.67 * aero + 0.86 * chase + 0.23 * motion
    const rpm = 42 + 55 * load + 8 * motion + 1.4 * Math.sin(t * 0.63)
    g.air.frequency.setTargetAtTime(165 + 540 * wind, t, 0.14)
    g.air.gain.setTargetAtTime(0.065 + 0.42 * wind, t, 0.12)
    g.turbine.frequency.setTargetAtTime(310 + 1070 * load + 90 * motion, t, 0.22)
    g.turbine.gain.setTargetAtTime(0.68 * chase + 0.13 * motion, t, 0.18)
    g.rotors[0].setTargetAtTime(rpm, t, 0.095)
    g.rotors[1].setTargetAtTime(rpm, t, 0.19)
    g.motor.setTargetAtTime(0.028 + 0.113 * chase + 0.025 * motion, t, 0.12)
  }

  click(): void {
    const ctx = this.context
    if (!this.enabled || document.hidden || ctx?.state !== 'running') return
    this.graph?.strike(ctx.currentTime, 2400, 1100, 0.043, 0.76)
    this.graph?.strike(ctx.currentTime + 0.011, 360, 145, 0.086, 0.58)
  }
}
