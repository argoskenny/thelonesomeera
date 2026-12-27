// Original 120 BPM recording, outdoor walla and the three audience cues are
// decoded once. A low-pass bus opens up with the combo and ducks on a spill.
export class Sound {
  constructor() {
    this.clips = {}
    this.voices = []
    this.enabled = true
  }
  open() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    if (!window.AudioContext) return
    const c = (this.ctx = new AudioContext())
    const main = (this.main = c.createGain())
    main.gain.value = this.enabled ? 0.82 : 0
    const limiter = c.createDynamicsCompressor()
    main.connect(limiter).connect(c.destination)
    this.filter = c.createBiquadFilter()
    this.filter.frequency.value = 1900
    this.filter.connect(main)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const values = this.noise.getChannelData(0)
    for (let i = 0; i < values.length; i++) values[i] = Math.random() * 2 - 1
    for (const name of ['beat', 'city', 'crowd', 'reactions', 'boo']) {
      fetch('./sound/' + name + '.m4a')
        .then((r) => r.arrayBuffer())
        .then((x) => c.decodeAudioData(x))
        .then((buf) => {
          this.clips[name] = buf
          if (name === 'city') this.play(name, 0, buf.duration, 2.5, 0, true)
        })
        .catch(() => {})
    }
  }
  play(name, start, duration, volume, pan = 0, loop = false, rate = 1, delay = 0) {
    const c = this.ctx
    if (!c || !this.clips[name]) return
    const src = c.createBufferSource(),
      gain = c.createGain(),
      loc = c.createStereoPanner()
    src.buffer = this.clips[name]
    src.playbackRate.value = rate
    gain.gain.value = volume
    loc.pan.value = pan
    src
      .connect(gain)
      .connect(loc)
      .connect(name === 'beat' ? this.filter : this.main)
    const when = c.currentTime + delay
    if (loop) {
      src.loop = true
      src.loopEnd = Math.min(src.buffer.duration, duration)
      src.start(when, start)
    } else {
      gain.gain.setValueAtTime(volume, when + (duration * 0.72) / rate)
      gain.gain.linearRampToValueAtTime(0, when + duration / rate)
      src.start(when, start, duration)
      this.voices.push(src)
      src.onended = () => (this.voices = this.voices.filter((x) => x !== src))
    }
    return { src, gain }
  }
  reset() {
    this.track?.src.stop()
    this.track = null
    for (const src of this.voices) src.stop()
    this.voices = []
    this.lastCrowd = -5
    this.lastFire = 0
  }
  update(s, paused) {
    const c = this.ctx
    if (!c) return
    const now = c.currentTime
    const muted = !this.enabled || paused
    this.main.gain.setTargetAtTime(muted ? 0 : 0.84, now, 0.04)
    const active = s.mode === 'play' || s.mode === 'learn'
    if (active && !this.track && this.clips.beat && s.next) {
      const phase = (((s.time - s.epoch) / s.beat) * 0.5 - 0.025 + 320) % 32
      this.track = this.play('beat', phase, 32, 0.24, 0, true, 0.5 / s.beat)
    }
    if (this.track) {
      const target =
        active && s.time - s.gagAt > 0.88 ? 0.25 + Math.min(0.24, s.combo * 0.014) + 0.035 * s.difficulty : 0.025
      this.track.gain.gain.setTargetAtTime(target, now, 0.1)
      this.filter.frequency.setTargetAtTime(1600 + Math.min(14500, s.combo * 800) + s.mood * 26, now, 0.15)
      this.track.src.playbackRate.setTargetAtTime(paused ? 0 : (0.5 / s.beat) * s.speed, now, 0.025)
    }
    // A panned stick sound just as an off-beat ring turns green. Use the
    // same event boundary as the HUD, including on slower displays.
    if (active && !muted && s.next?.pace && s.cueOpen && this.lastCue !== s.next) {
      this.lastCue = s.next
      const quick = s.next.pace === 'quickBeat'
      this.fx(quick ? 1770 : 960, 435, 0.059, 0.115, s.next.side * 0.5, 'triangle')
    }
    if (active && !muted && s.act === 'torches' && now > this.lastFire + 0.11) {
      this.lastFire = now
      this.fx(1150 + Math.random() * 600, 460, 0.21, 0.034, Math.random() - 0.5, 'noise')
      if (Math.random() < 0.25) this.fx(2300, 415, 0.028, 0.055, 0.3, 'noise')
    }
  }
  fx(start, end, duration, volume, pan = 0, mode = 'sine', delay = 0) {
    const c = this.ctx
    if (!c || !this.enabled) return
    const t = c.currentTime + delay,
      gain = c.createGain(),
      loc = c.createStereoPanner()
    const noise = mode === 'noise'
    const src = noise ? c.createBufferSource() : c.createOscillator()
    const f = noise ? c.createBiquadFilter() : src
    if (noise) {
      src.buffer = this.noise
      f.type = 'bandpass'
      f.Q.value = 0.82
      src.connect(f)
    } else src.type = mode
    f.frequency.setValueAtTime(start, t)
    f.frequency.exponentialRampToValueAtTime(end, t + duration)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    loc.pan.value = Math.max(-1, Math.min(1, pan))
    f.connect(gain).connect(loc).connect(this.main)
    src.start(t)
    src.stop(t + duration + 0.01)
  }
  impact({ kind, x, gag }) {
    const pan = x * 0.42
    this.fx(113, 35, 0.21, 0.33, pan)
    if (kind === 'tea' || kind === 'melon') {
      this.fx(1050, 3700, 0.6, 0.54, pan, 'noise')
      for (let i = 0; i < 13; i++)
        this.fx(270 + Math.random() * 300, 950, 0.051, 0.085, Math.random() * 2 - 1, 'sine', Math.random() * 0.42)
    } else if (kind === 'lid' || kind === 'rice') {
      for (const f of [431, 779, 1323, 2737]) this.fx(f, f * 0.93, 0.65, 0.09, pan)
    } else {
      this.fx(2500, 440, 0.15, 0.39, pan, 'noise')
      if (gag === 'bonk') this.fx(475, 95, 0.31, 0.22, pan, 'triangle')
    }
  }
  event(e, s) {
    if (!this.ctx) return
    const p = (e.side || 1) * 0.35
    if (e.type === 'reset') this.reset()
    if (e.type === 'sync' || e.type === 'act') {
      this.track?.src.stop()
      this.track = null
    }
    if (e.type === 'hit' || e.type === 'rescue') {
      this.fx(e.kind === 'ball' ? 251 : e.kind === 'rice' ? 93 : 173, 70, 0.104, 0.26, p)
      this.fx(e.kind === 'club' ? 1640 : 3200, 450, 0.088, 0.24, p, 'noise')
      if (e.grade === 'Perfect' || e.type === 'rescue')
        this.fx(e.type === 'rescue' ? 580 : 1040, 1560, 0.091, 0.062, p, 'sine', 0.016)
      if (e.high || e.trick) this.fx(384, 3100, 0.36, 0.15, p, 'noise', 0.08)
      if (s.combo >= 5 && s.time - this.lastCrowd > 4.5) {
        this.play(
          'crowd',
          s.combo > 12 ? 2.11 : 5.22,
          s.combo > 12 ? 4.4 : 2,
          1.15,
          -p,
          false,
          0.95 + Math.random() * 0.14,
          0.09,
        )
        this.lastCrowd = s.time
      }
    }
    if (e.type === 'miss') {
      this.fx(660, 80, 0.43, 0.13, -p, 'triangle')
      if (e.comedy) {
        this.play('crowd', 8.18, 1.67, 3.4, -p, false, 0.9 + Math.random() * 0.23, 0.59)
        this.play('reactions', 5.56, 0.94, 2.6, 0, false, 1.02, 0.91)
      } else this.play('boo', 0.28, 2.25, 1.1, -p, false, 0.95 + Math.random() * 0.15, 0.34)
      if (e.gag === 'burn' || e.gag === 'bonk')
        this.play('reactions', e.gag === 'burn' ? 1.14 : 2.53, 0.59, 1, 0, false, 1.09, 0.3)
      else if (e.gag === 'slip' || e.gag === 'trip') this.play('reactions', 3.8, 1.62, 15, p, false, 1.03, 0.42)
      this.lastCrowd = s.time
    }
    if (e.type === 'tip') {
      this.fx(2012, 1960, 0.25, 0.07, 0.42, 'sine', 0.515)
      this.fx(2512, 2420, 0.31, 0.06, 0.42, 'sine', 0.601)
    }
    if (e.type === 'bow') this.play('crowd', 2.17, 5.45, 1.92)
  }
}
