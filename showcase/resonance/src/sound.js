// RESONANCE · 78 BPM. One transport for the score, the hand and the surface.
const BEAT = 60 / 78
const STEP = BEAT / 4
const clamp = (n) => Math.max(0, Math.min(1, n))
const hz = (note) => 440 * 2 ** ((note - 69) / 12)
const chance = (i, salt = 0) => {
  const v = Math.sin(31.781 * i + 17.319 * salt + 1.101) * 19371.414
  return v - Math.floor(v)
}

// D minor. The open fifths and ninths leave the centre free for a soloist.
// Sub, four slowly moving inner voices, colour, keyboard.
const CHORDS = [
  [38, 45, 53, 60, 64, 0.08, [0, 3, 5, 7, 10]], // Dm9
  [34, 41, 53, 57, 60, 0.51, [0, 3, 5, 7, 10]], // Bbmaj9
  [29, 48, 55, 57, 64, 0.74, [0, 2, 3, 7, 10]], // Fmaj9
  [36, 43, 52, 57, 62, 0.33, [0, 2, 5, 7, 10]], // C6/9
  [31, 41, 50, 58, 65, 0.91, [0, 3, 5, 8, 10]], // Gm7
  [33, 40, 55, 60, 64, 0.61, [0, 2, 5, 7, 10]], // Am7
  [38, 45, 55, 60, 65, 0.23, [0, 3, 5, 7, 10]], // Dm11
  [36, 43, 53, 58, 62, 0.82, [0, 3, 5, 8, 10]], // C9sus
]
const VERSE = [0, 1, 2, 3, 6, 4, 1, 5, 0, 3, 4, 7, 2, 1, 6, 5]
const key = (chord, x) => {
  const i = Math.round(clamp(x) * 13)
  return 50 + 12 * Math.floor(i / 5) + chord[6][i % 5]
}

function gain(c, dest, value = 1) {
  const g = c.createGain()
  g.gain.value = value
  g.connect(dest)
  return g
}

function filter(c, dest, type, freq, q = 0.68) {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  f.connect(dest)
  return f
}

function pan(c, dest, x) {
  const p = c.createStereoPanner()
  p.pan.value = (x - 0.5) * 1.72
  p.connect(dest)
  return p
}

const targets = new WeakMap()
function gliss(param, value, t, tau) {
  const previous = targets.get(param)
  if (previous !== undefined && Math.abs(previous - value) < 0.00004) return
  targets.set(param, value)
  param.setTargetAtTime(value, t, tau)
}

// Shared samples are synthesized once in memory. A decaying noise field with
// sparse early reflections defines the room. The grains come from a single
// virtual vibrating tine, sampled at different offsets and playback rates.
function materials(c) {
  const sr = c.sampleRate
  const ir = c.createBuffer(2, Math.floor(sr * 4.8), sr)
  const metal = c.createBuffer(1, sr * 2, sr)
  const air = c.createBuffer(1, sr, sr)
  const a = air.getChannelData(0),
    b = metal.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  for (let i = 0; i < b.length; i++) {
    const t = i / sr,
      p = 2 * Math.PI * 220 * t
    b[i] =
      0.48 * Math.sin(p + Math.sin(p * 2.003) * (0.7 + 0.5 * Math.sin(23 * t))) +
      0.25 * Math.sin(3.003 * p) +
      0.16 * Math.sin(5.017 * p + Math.sin(t * 15))
  }
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch)
    for (let i = 0; i < data.length; i++) {
      const age = i / sr - 0.026
      if (age < 0) continue
      data[i] = (Math.random() * 2 - 1) * Math.min(1, age * 18) * Math.exp(-age * 1.48) * Math.sqrt(11 / sr)
    }
    for (let k = 0; k < 7; k++) data[Math.floor((0.017 + chance(k, ch) * 0.089) * sr)] += 0.095 * (-1) ** k
  }
  return { ir, metal, air }
}

export class Sound {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent
    this.muted = true
    this.reset()
  }

  start() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }))
      const resumed = c.resume()
      this.buffers = materials(c)
      this.setup()
      this.mute(false)
      return resumed
    }
    this.mute(false)
    return this.ctx.resume()
  }

  mute(value) {
    this.muted = value
    if (this.ctx) {
      gliss(this.out.gain, value ? 0 : 1, this.ctx.currentTime, 0.022)
      if (!value && this.ctx.state === 'suspended') this.ctx.resume()
    }
  }

  reset() {
    this.score = { time: 0, energy: 0.2, speed: 0, charge: 0, x: 0.5, y: 0.5, curvature: 0.4, seed: 0, form: 0 }
    this.pending = []
    this.motif = []
    this.offset = 0
    this.next = null
    this.lastHit = -10
    this.lastImpact = -10
    this.lastMove = -10
    this.pulse = this.low = this.mid = this.high = 0
    this.harmony = CHORDS[0][5]
    this.space = 0.5
    if (this.ctx) {
      const c = this.ctx,
        t = c.currentTime
      const { out, loop, room } = this
      gliss(out.gain, 0, t, 0.012)
      for (const osc of this.sustained) osc.stop(t + 0.09)
      setTimeout(() => {
        out.disconnect()
        loop.disconnect()
        room.disconnect()
      }, 140)
      this.setup()
      this.mute(this.muted)
    }
  }

  setup() {
    const c = this.ctx
    this.out = gain(c, c.destination, 0)
    const meter = (this.meter = c.createAnalyser())
    meter.fftSize = 2048
    meter.smoothingTimeConstant = 0.44
    this.bins = new Float32Array(meter.frequencyBinCount)
    meter.connect(this.out)

    // The compressor shapes the envelope. The final smooth transfer curve
    // also bounds a worst-case stack of notes to less than -3 dBFS.
    const limit = c.createWaveShaper()
    limit.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.64 * Math.tanh((i / 2048 - 1) * 1.92))
    limit.connect(meter)
    const comp = c.createDynamicsCompressor()
    comp.threshold.value = -15
    comp.knee.value = 9
    comp.ratio.value = 3
    comp.attack.value = 0.008
    comp.release.value = 0.21
    comp.connect(limit)
    const master = filter(c, filter(c, comp, 'lowpass', 9900), 'highpass', 27, 0.7)
    this.world = gain(c, master)
    this.scene = filter(c, this.world, 'lowpass', 8700)
    this.dry = gain(c, this.scene)
    const room = (this.room = c.createConvolver())
    room.normalize = false
    room.buffer = this.buffers.ir
    room.connect(this.scene)
    this.send = gain(c, filter(c, filter(c, room, 'lowpass', 4850), 'highpass', 205), 0.46)
    this.dry.connect(this.send)
    const delay = c.createDelay(1)
    delay.delayTime.value = BEAT * 0.75
    this.dry.connect(filter(c, filter(c, delay, 'lowpass', 2860), 'highpass', 265))
    this.loop = gain(c, delay, 0.32)
    delay.connect(this.loop)
    const repeat = gain(c, this.scene, 0.195)
    delay.connect(repeat)
    repeat.connect(this.send)

    this.sustained = []
    const bowed = (dest, freq) => {
      const osc = c.createOscillator()
      osc.frequency.value = freq
      osc.connect(dest)
      osc.start()
      this.sustained.push(osc)
      return osc.frequency
    }
    this.handPan = pan(c, this.dry, 0.5)
    this.hand = gain(c, this.handPan, 0)
    this.strings = [1, 1.004, 2.003].map((ratio, i) =>
      bowed(gain(c, this.hand, [0.56, 0.33, 0.18][i]), 220 * ratio),
    )
    this.well = gain(c, master, 0)
    this.tension = gain(c, this.well, 0)
    this.sub = bowed(this.well, 42)
    bowed(gain(c, this.well, 0.36), 73.42)
    this.rise = [1, 1.009, 2.007].map(() => bowed(this.tension, 110))
  }

  chord(step) {
    return CHORDS[VERSE[(Math.max(0, Math.floor(step / 32)) + this.offset) % VERSE.length]]
  }

  // All one-shot sources self-terminate. Keep envelopes off zero during
  // exponential segments, then fade the last 4ms linearly.
  tone(dest, at, freq, volume, attack, length, endFreq = 0) {
    const c = this.ctx,
      o = c.createOscillator(),
      g = gain(c, dest, 0)
    o.frequency.setValueAtTime(freq, at)
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, at + length * 0.25)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(volume, at + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, at + length)
    g.gain.linearRampToValueAtTime(0, at + length + 0.004)
    o.connect(g)
    o.start(at)
    o.stop(at + length + 0.008)
  }

  grain(dest, at, rate, amp, length, noise = false) {
    const c = this.ctx,
      src = c.createBufferSource(),
      g = gain(c, dest, 0)
    src.buffer = noise ? this.buffers.air : this.buffers.metal
    src.playbackRate.value = rate
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(amp, at + length * (noise ? 0.055 : 0.43))
    g.gain.linearRampToValueAtTime(0, at + length)
    src.connect(g)
    src.start(at, Math.random() * Math.max(0, src.buffer.duration - rate * length))
    src.stop(at + length + 0.003)
  }

  // Hammer, felt and slightly stretched inharmonic tines.
  note(at, midi, x, y, loudness) {
    const f = hz(midi),
      light = 1 - y
    const volume = loudness * Math.min(1, (330 / f) ** 0.53)
    const out = pan(this.ctx, this.dry, x)
    const d = 2.4 + y * 1.8
    this.tone(out, at, f, volume, 0.008 + 0.014 * y, d)
    this.tone(out, at, f * 2.002, volume * (0.16 + 0.22 * light), 0.005, 0.74 * d)
    this.tone(out, at, f * 3.011, volume * (0.06 + 0.12 * light), 0.004, 0.35 * d)
    this.tone(out, at, f * 4.16, volume * (0.011 + 0.072 * light), 0.002, 0.15 * d)
    const tap = filter(this.ctx, out, 'bandpass', Math.min(4800, 6 * f), 1)
    this.grain(tap, at, 1, volume * 0.28, 0.035, true)
  }

  // The four voices breathe independently. Adjacent chords overlap their tails.
  pad(at, chord, intensity, duration = 32 * STEP, birth = false) {
    const c = this.ctx
    const amp = 0.57 + 0.45 * intensity
    for (let i = 0; i <= 4; i++) {
      const bass = i === 0
      const out = pan(c, this.dry, bass ? 0.5 : [0.18, 0.73, 0.34, 0.9][i - 1])
      const f = hz(chord[i])
      const amount = (bass ? 0.102 : 0.036 - i * 0.002) * amp
      const begin = at + i * (birth ? 0.054 : 0.081)
      const len = duration * (bass ? 1 : 1.15)
      const attack = Math.min(len * 0.42, birth ? 0.14 : 0.62 + i * 0.27)
      const env = gain(c, out, 0)
      env.gain.setValueAtTime(0, begin)
      env.gain.linearRampToValueAtTime(amount, begin + attack)
      env.gain.linearRampToValueAtTime(amount * 0.72, begin + 0.78 * len)
      env.gain.linearRampToValueAtTime(0, begin + len + 1.42)
      for (const [ratio, balance] of bass
        ? [
            [0.5, 0.62],
            [1, 0.92],
            [2, 0.27],
          ]
        : [
            [1, 1],
            [0.997, 0.58],
            [2.002, 0.28],
          ]) {
        const osc = c.createOscillator()
        osc.frequency.value = f * ratio
        osc.connect(gain(c, env, balance))
        osc.start(begin)
        osc.stop(begin + len + 1.44)
      }
    }
  }

  kick(at, power) {
    this.tone(this.dry, at, 125, 0.255 * power, 0.006, 0.69, 46)
    this.tone(this.dry, at, 92, 0.107 * power, 0.008, 1.16, 44)
  }

  remember(x, y, weight) {
    const step = Math.round(this.score.time / STEP)
    const entry = { step, x, y, weight }
    if (this.motif.at(-1)?.step === step) this.motif.pop()
    this.motif.push(entry)
    if (this.motif.length > 24) this.motif.shift()
  }

  strike(x, y, velocity = 1) {
    this.remember(x, y, velocity)
    this.pulse = 1
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime + 0.002
    const note = key(this.chord(this.score.time / STEP), x)
    const v = (0.143 + 0.094 * velocity) * (0.36 + 0.64 * clamp((t - this.lastHit) * 3.4))
    this.note(t, note, x, y, v)
    this.tone(this.dry, t, hz(note - 12), v * 0.32, 0.02, 2.5)
    this.lastHit = t
  }

  // Falling sub, filtered air, delayed specks of pitched debris. The same
  // master compressor and soft ceiling as the rest of the instrument apply.
  impact(x, y, power) {
    this.pulse = 1
    if (!this.ctx || this.muted) return
    const c = this.ctx,
      at = c.currentTime + 0.002
    const weight = (0.34 + 0.66 * clamp((at - this.lastImpact) * 3.1)) * Math.min(1.1, power)
    this.lastImpact = at
    const dry = pan(c, this.dry, 0.5 + (x - 0.5) * 0.62)
    this.tone(this.dry, at, 144 - 42 * y, 0.31 * weight, 0.004, 1.26, 36.71)
    this.tone(dry, at, 277 - 82 * y, 0.084 * weight, 0.002, 0.28, 69)
    const rush = filter(c, dry, 'lowpass', 2200, 0.83)
    rush.frequency.setValueAtTime(2400 - 920 * y, at)
    rush.frequency.exponentialRampToValueAtTime(135, at + 0.61)
    this.grain(rush, at, 0.72, 0.24 * weight, 0.21, true)
    this.grain(rush, at + 0.019, 0.54, 0.17 * weight, 0.82, true)
    for (let i = 0; i < 6; i++) {
      const t = at + 0.016 * i * (1 + 0.6 * i)
      this.grain(
        pan(c, this.dry, 0.14 + 0.72 * chance(i, at)),
        t,
        [1, 1.5, 2, 3][i % 4],
        0.038 * weight,
        0.085 + i * 0.027,
      )
    }
  }

  release(x, y, strength, seed) {
    const step = this.score.time / STEP,
      previous = this.chord(step)
    this.offset = (this.offset + 1 + Math.floor(clamp(seed) * 13)) % VERSE.length
    if (this.chord(step) === previous) this.offset = (this.offset + 1) % VERSE.length
    this.pulse = 1
    this.remember(x, y, 1)
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime + 0.003
    const chord = this.chord(step)
    const power = 0.32 + 0.68 * strength
    gliss(this.world.gain, 1, t, 0.012)
    gliss(this.scene.frequency, 9400, t, 0.015)
    gliss(this.well.gain, 0, t, 0.11)
    this.kick(t, power * 1.26)
    const remaining = (32 - (step % 32)) * STEP
    if (remaining > 0.64) this.pad(t, chord, power, remaining, true)
    for (let j = 0; j < 8; j++) {
      const tone = chord[1 + (j % 4)] + (j >= 4 ? 12 : 0)
      const pos = j === 0 ? x : chance(j, seed)
      const onset = t + j * STEP * 0.5
      this.note(onset, tone, pos, y * 0.64 + 0.16, (0.151 - j * 0.011) * power)
      for (let i = 0; i < 3; i++) {
        this.grain(pan(this.ctx, this.dry, 1 - pos), onset + i * 0.054, hz(tone) / 220, 0.052 * power, 0.19)
      }
    }
  }

  event(at, x, y, power, kind) {
    this.pending.push({ at, x, y, power, kind })
  }

  tick(n, t, s) {
    const chord = this.chord(n)
    const step = n % 16
    const e = clamp(s.energy * 0.86 + s.speed * 0.23 + s.drag * 0.22)
    const r = (i) => chance(n + 127 * this.offset, i + s.form * 0.13)
    const active = this.running && !this.muted
    if (n % 32 === 0 && active) this.pad(t, chord, e)
    if (s.charge > 0.58) return

    // A displaced heartbeat gradually acquires a four-to-the-floor skeleton.
    if (
      !step ||
      (step === 8 && e > 0.3) ||
      (!(step % 4) && e > 0.65) ||
      (step === 14 && e > 0.6 && r(3) > 0.56)
    ) {
      const power = (0.3 + e * 0.7) * (step === 14 ? 0.58 : 1)
      if (active) this.kick(t, power)
      this.event(t, 0.5, 0.5, power, 'pulse')
    }
    if (active && e > 0.31 && (step % 4 === 2 || r(7) < (e - 0.46) * 0.45)) {
      const at = t + (step % 2 ? 0.016 : 0)
      const hat = filter(
        this.ctx,
        pan(this.ctx, this.dry, 0.25 + r(2) * 0.5),
        'bandpass',
        3900 + 2500 * r(4),
        1.6,
      )
      this.grain(hat, at, 1, 0.035 * e, 0.038 + r(5) * 0.061, true)
      if (e > 0.7 && r(8) < 0.34) this.grain(hat, at + STEP / 2, 1, 0.025, 0.037, true)
    }

    // Recall old touches in another register and in the new harmony.
    const memory = this.motif.findLast((m) => n - m.step >= 16 && n - m.step <= 256 && (n - m.step) % 16 === 0)
    const hand = s.drag > 0.08 || (s.speed > 0.24 && n - this.lastMove > 1)
    if (hand) {
      const x = s.x,
        y = s.y
      const p = 0.37 + 0.55 * s.speed
      if (active) this.note(t, key(chord, x), x, y, 0.146 * p)
      this.event(t, x, y, p * 0.6, 'string')
      this.remember(x, y, p)
      this.lastMove = n
    } else if (memory && (n - memory.step === 16 || r(11) < 0.52 * (1 - (n - memory.step) / 272))) {
      const x = (n - memory.step) % 48 === 0 ? 1 - memory.x : memory.x
      if (active) this.note(t, key(chord, x) - (x > 0.54 ? 12 : 0), x, 1 - memory.y, 0.071 * memory.weight)
      this.event(t, x, memory.y, 0.36 * memory.weight, 'echo')
    } else if (
      (step === 0 || step === 6 || step === 11 || (e > 0.57 && step % 2 === 0)) &&
      r(6) < 0.54 + 0.4 * e
    ) {
      const i = 1 + Math.floor(4 * r(2))
      const x = 0.14 + r(1) * 0.72
      const y = 0.22 + r(3) * 0.48
      const pitch = chord[i] + (r(9) > 0.74 ? 24 : 12)
      if (active) this.note(t, pitch, x, y, 0.056 + e * 0.056)
      this.event(t, x, y, 0.22 + e * 0.3, 'tine')
    }
    if (active && r(13) < 0.028 + s.curvature * 0.29 + e * 0.15) {
      const pitch = chord[2 + Math.floor(r(1) * 3)]
      for (let i = 0; i < 4; i++) {
        this.grain(
          pan(this.ctx, this.dry, chance(n, i)),
          t + i * 0.052,
          hz(pitch + (i % 2) * 12) / 220,
          0.029,
          0.131,
        )
      }
    }
  }

  bow(t, s, chord) {
    const q = s.charge,
      f = hz(key(chord, s.x)) / 2
    gliss(this.handPan.pan, (s.x - 0.5) * 1.58, t, 0.035)
    gliss(
      this.hand.gain,
      (0.05 * Math.sqrt(s.speed) + 0.038 * s.drag) * (1 - q),
      t,
      s.speed > 0.1 ? 0.045 : 0.21,
    )
    this.strings.forEach((p, i) => gliss(p, f * [1, 1.004, 2.003][i], t, 0.077))
    gliss(this.world.gain, 1 - clamp((q - 0.3) / 0.61) ** 1.3, t, 0.038)
    gliss(this.scene.frequency, (3650 + s.curvature * 2100 + (1 - s.y) * 4400) * (1 - q ** 2) + 240, t, 0.056)
    gliss(this.send.gain, 0.18 + 0.53 * this.space, t, 0.12)
    gliss(this.well.gain, 0.104 * clamp(q * 2.1), t, 0.059)
    gliss(this.sub, 36.71 + 13 * (1 - q), t, 0.07)
    gliss(this.tension.gain, 0.2 * Math.sin(Math.PI * q) ** 2, t, 0.047)
    this.rise.forEach((p, i) => gliss(p, 110 * 2 ** (q * 1.97) * [1, 1.01 + 0.013 * q, 2.007][i], t, 0.043))
  }

  band(from, to, scale) {
    const a = this.bins,
      ratio = this.meter.fftSize / this.ctx.sampleRate
    let power = 0
    for (let i = Math.round(from * ratio); i < Math.round(to * ratio); i++) power += 10 ** (a[i] * 0.1)
    return clamp((power * scale * scale) ** 0.32)
  }

  update(s) {
    const audio = this.ctx && this.ctx.state === 'running'
    const t = audio ? this.ctx.currentTime : s.time
    const dt = Math.min(0.1, Math.max(0, s.dt))
    const step = s.time / STEP
    const chord = this.chord(step)
    if (
      this.next === null ||
      Math.abs(step - this.next) > 2 ||
      audio !== this.running ||
      this.wasMuted !== this.muted
    ) {
      this.running = audio
      this.wasMuted = this.muted
      this.next = Math.ceil(step)
      this.pending = []
      if (audio && !this.muted && this.next % 32) this.pad(t, chord, s.energy, (32 - (step % 32)) * STEP)
    }
    this.score = s
    this.space +=
      (clamp(0.13 + s.y * 0.48 + s.curvature * 0.18 + (s.spread ?? 0.5) * 0.36 - s.charge * 0.38) -
        this.space) *
      (1 - Math.exp(-dt * 3))
    this.pulse *= Math.exp(-dt * 5.8)
    while (this.next * STEP <= s.time + 0.083) {
      this.tick(this.next, t + Math.max(0, this.next * STEP - s.time), s)
      this.next++
    }
    while (this.pending.length && this.pending[0].at <= t + 0.002) {
      const event = this.pending.shift()
      this.pulse = Math.max(this.pulse, event.power)
      if (t - event.at < 0.2 && s.charge < 0.62) this.onEvent(event)
    }

    const audible = audio && !this.muted
    if (audio) this.bow(t, s, chord)
    if (audible) this.meter.getFloatFrequencyData(this.bins)
    const low = audible ? this.band(25, 167, 11) : 0.14 + 0.48 * this.pulse
    const mid = audible ? this.band(167, 1800, 16) : 0.15 + 0.43 * s.energy
    const high = audible ? this.band(1800, 8800, 137) : 0.1 + 0.34 * this.pulse + 0.25 * s.speed
    const smooth = (v, target) => v + (target - v) * (1 - Math.exp(-dt * (target > v ? 23 : 6)))
    this.low = smooth(this.low, low)
    this.mid = smooth(this.mid, mid)
    this.high = smooth(this.high, high)
    this.harmony += (chord[5] - this.harmony) * (1 - Math.exp(-dt * 1.34))
    return {
      low: this.low,
      mid: this.mid,
      high: this.high,
      beat: this.pulse,
      harmony: this.harmony,
      space: this.space,
    }
  }
}
