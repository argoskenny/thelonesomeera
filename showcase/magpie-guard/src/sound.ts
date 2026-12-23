import { DefaultLoadingManager, Vector3, PerspectiveCamera } from 'three'
import { reactions, type Visitor } from './guard'
import { style } from './grove/pedestrianForms'
import type { Bird } from './flock'
import { clamp } from './terrain'
// Crossfade the loop tails once, so loop boundaries are sample accurate.
function seam(ctx: BaseAudioContext, b: AudioBuffer, duration: number) {
  const n = Math.floor(b.sampleRate * duration),
    l = b.length - n
  const out = ctx.createBuffer(b.numberOfChannels, l, b.sampleRate)
  for (let c = 0; c < b.numberOfChannels; c++) {
    const src = b.getChannelData(c),
      dest = out.getChannelData(c)
    dest.set(src.subarray(0, l))
    for (let i = 0; i < n; i++) {
      const a = ((i / n) * Math.PI) / 2
      dest[i] = src[i] * Math.sin(a) + src[l + i] * Math.cos(a)
    }
  }
  return out
}
export class AudioWorld {
  ac?: AudioContext
  private mix!: GainNode
  private bg!: GainNode
  private wind!: GainNode
  private noise!: AudioBuffer
  private samples: Record<string, AudioBuffer> = {}
  private nextCall = 0
  private nextWing = 0
  private nextFlurry = 0
  private nextChick = 0
  private dir = new Vector3()
  private listener = new Vector3()
  muted = false
  ready = false
  // Construct the device while loading so the first frame doesn't wait for Core Audio.
  // No nodes are started or connected to the output until a user gesture.
  private device?: AudioContext
  private data = this.prepare()
  private prepare() {
    try {
      this.device = new AudioContext()
      void this.device.suspend()
    } catch {
      // Retry on the start gesture if the browser disallows an early context.
    }
    const decoder = this.device ?? new OfflineAudioContext(2, 1, 48000)
    return ['summer', 'burst', 'reactions'].map(async (name) => {
      const bytes = await (
        await fetch(DefaultLoadingManager.resolveURL('./sound/' + name + '.mp3'))
      ).arrayBuffer()
      const clip = await decoder.decodeAudioData(bytes)
      return [name, name === 'summer' ? seam(decoder, clip, 2.4) : clip] as const
    })
  }
  async start() {
    if (this.ac) {
      await this.ac.resume()
      return
    }
    const ac = (this.ac = this.device ?? new AudioContext())
    const opening = ac.resume()
    this.mix = ac.createGain()
    this.mix.gain.value = this.muted ? 0 : 0.82
    const limiter = ac.createDynamicsCompressor()
    limiter.threshold.value = -13
    limiter.knee.value = 9
    limiter.ratio.value = 4
    limiter.attack.value = 0.004
    limiter.release.value = 0.24
    this.mix.connect(limiter).connect(ac.destination)
    if (new URLSearchParams(location.search).has('verify')) {
      const rec = ac.createMediaStreamDestination()
      limiter.connect(rec)
      ;(window as any).__soundStream = rec.stream
    }
    this.noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate)
    const samples = this.noise.getChannelData(0)
    let red = 0
    for (let i = 0; i < samples.length; i++) {
      const w = Math.random() * 2 - 1
      red = (red + 0.12 * w) * 0.94
      samples[i] = w * 0.55 + red
    }
    const wind = ac.createBufferSource(),
      eq = ac.createBiquadFilter()
    wind.buffer = this.noise
    wind.loop = true
    eq.type = 'lowpass'
    eq.frequency.value = 970
    this.wind = ac.createGain()
    this.wind.gain.value = 0
    wind.connect(eq).connect(this.wind).connect(this.mix)
    wind.start()
    await opening
    await Promise.all(
      this.data.map(async (item) => {
        const [name, buffer] = await item
        if (name !== 'summer') {
          this.samples[name] = buffer
          return
        }
        const src = ac.createBufferSource(),
          g = ac.createGain()
        this.bg = g
        g.gain.value = 11
        src.buffer = buffer
        src.loop = true
        src.connect(g).connect(this.mix)
        src.start()
      }),
    )
    this.ready = true
  }
  mute() {
    this.muted = !this.muted
    if (this.ac) this.mix.gain.setTargetAtTime(this.muted ? 0 : 0.82, this.ac.currentTime, 0.03)
  }
  pause() {
    this.ac?.suspend()
  }
  private bus(p?: Vector3) {
    const ac = this.ac!
    if (!p) return this.mix
    const spatial = ac.createPanner()
    spatial.refDistance = 3
    spatial.rolloffFactor = 0.65
    spatial.panningModel = 'equalpower'
    spatial.positionX.value = p.x
    spatial.positionY.value = p.y
    spatial.positionZ.value = p.z
    spatial.connect(this.mix)
    return spatial
  }
  private tone(
    f: number,
    end: number,
    len: number,
    vol: number,
    p?: Vector3,
    delay = 0,
    type: OscillatorType = 'sine',
  ) {
    const ac = this.ac
    if (!ac || !this.noise || this.muted) return
    const n = ac.createOscillator(),
      g = ac.createGain(),
      t = ac.currentTime + delay
    n.type = type
    n.frequency.setValueAtTime(f, t)
    n.frequency.exponentialRampToValueAtTime(end, t + len * 0.82)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.013, len * 0.16))
    g.gain.exponentialRampToValueAtTime(0.00003, t + len)
    n.connect(g).connect(this.bus(p))
    n.start(t)
    n.stop(t + len + 0.01)
  }
  private air(f: number, end: number, len: number, vol: number, p?: Vector3, delay = 0) {
    const ac = this.ac
    if (!ac || !this.noise || this.muted) return
    const src = ac.createBufferSource(),
      g = ac.createGain(),
      eq = ac.createBiquadFilter(),
      t = ac.currentTime + delay
    eq.type = 'bandpass'
    eq.Q.value = 0.82
    src.buffer = this.noise
    eq.frequency.setValueAtTime(f, t)
    eq.frequency.exponentialRampToValueAtTime(end, t + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(vol, t + len * 0.16)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(eq).connect(g).connect(this.bus(p))
    src.start(t, Math.random())
    src.stop(t + len)
  }
  private follow = new Set<{ node: PannerNode; position: Vector3; src: AudioBufferSourceNode }>()
  private duckUntil = 0
  reset() {
    this.duckUntil = 0
    for (const a of this.follow) a.src.stop()
    this.follow.clear()
  }
  private sample(slot: number, rate: number, level: number, delay: number, position?: Vector3) {
    const ac = this.ac!,
      buf = this.samples.reactions
    if (!buf || this.muted) return
    const src = ac.createBufferSource(),
      g = ac.createGain(),
      start = ac.currentTime + delay
    const playTime = (slot === 11 ? 3.08 : 0.657) / rate
    src.buffer = buf
    src.playbackRate.value = rate
    src.connect(g)
    const dest = this.bus(position)
    if (position) {
      const node = dest as PannerNode
      node.rolloffFactor = 1.25
      const handle = { node, position, src }
      this.follow.add(handle)
      src.onended = () => {
        this.follow.delete(handle)
        node.disconnect()
        src.disconnect()
        g.disconnect()
      }
    }
    g.connect(dest)
    g.gain.setValueAtTime(level, start)
    if (slot === 11) {
      g.gain.setValueAtTime(level, start + 0.31)
      g.gain.exponentialRampToValueAtTime(0.002, start + playTime)
    }
    src.start(start, slot * 0.7)
    src.stop(start + playTime)
  }
  private startle(h: Visitor) {
    const act = reactions[h.reaction]
    const high = style(h.id, h.type).longHair
    const pitch = 0.917 + ((h.id * 3 + h.serial * 5) % 11) * 0.016
    const clip = high ? [0, 3, 1, 2][h.reaction] : [4, 5, 6, 4][h.reaction]
    this.sample(clip, pitch, 0.76, 0.068, h.head)
    if (h.reaction === 2 || h.reaction === 3) {
      this.sample(high ? 3 : 5, pitch * 1.13, 0.57, h.reaction === 2 ? 0.347 : 0.401, h.head)
    }
    this.sample(11, h.reaction === 3 ? 1.31 : 1 + 0.05 * (h.id % 3), 0.39, act.wait + 0.078, h.pos)
    this.duckUntil = this.ac!.currentTime + 0.45
  }
  event(kind: string, p?: Vector3, visitor?: Visitor) {
    const ac = this.ac
    if (!ac || !this.noise || this.muted) return
    const chirp = (freq: number, delay: number, vol = 0.08) => {
      this.tone(freq, freq * 0.73, 0.123, vol, p, delay, 'triangle')
      this.tone(freq * 1.9, freq * 1.54, 0.108, vol * 0.45, p, delay + 0.008)
      this.air(2200, 1550, 0.102, vol * 1.88, p, delay)
    }
    switch (kind) {
      case 'approach':
        chirp(1625, 0, 0.087)
        chirp(1490, 0.144, 0.071)
        break
      case 'warn':
      case 'disturb':
        for (let i = 0; i < 3; i++) chirp(1390 + i * 82, i * 0.133, 0.148)
        if (kind === 'disturb') this.tone(330, 146, 0.57, 0.19)
        break
      case 'wing':
      case 'return':
        this.air(680, 109, 0.225, 0.39)
        this.air(1320, 519, 0.163, 0.21, undefined, 0.074)
        break
      case 'dive':
        this.air(250, 2010, 0.29, 0.32)
        this.air(3110, 378, 0.36, 0.21, undefined, 0.19)
        chirp(1414, 0.14, 0.064)
        break
      case 'slap':
        this.sample(visitor?.reaction === 1 ? 10 : 9, 0.93 + Math.random() * 0.15, 0.92, 0, p)
        if (visitor) this.startle(visitor)
        this.air(4520, 761, 0.065, 0.58)
        this.air(1010, 213, 0.128, 0.38, undefined, 0.01)
        this.tone(244, 78, 0.085, 0.32, undefined, 0, 'triangle')
        this.tone(117, 49, 0.151, 0.39)
        this.air(2350, 572, 0.115, 0.34, undefined, 0.072)

        if (this.samples.burst) {
          const src = ac.createBufferSource(),
            g = ac.createGain(),
            t = ac.currentTime
          src.buffer = this.samples.burst
          src.playbackRate.value = 1.12 + Math.random() * 0.15
          src.connect(g).connect(this.mix)
          g.gain.setValueAtTime(0.085, t)
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.08)
          src.start(t + 0.082)
          src.stop(t + 1.09)
        }
        break
      case 'canopy':
        this.sample(7, 0.72, 0.93, 0, p)
        this.sample(8, 1.25, 0.43, 0.092, p)
        this.tone(192, 148, 0.38, 0.48, undefined, 0, 'triangle')
        this.tone(360, 238, 0.23, 0.2, undefined, 0.021)
        this.air(1042, 495, 0.121, 0.4)
        this.tone(207, 152, 0.19, 0.21, undefined, 0.135)
        break
      case 'land':
        this.air(1030, 520, 0.085, 0.26)
        this.tone(430, 132, 0.07, 0.099)
        break
      case 'water':
        this.air(2030, 990, 0.21, 0.19, p)
        break
      case 'win':
      case 'fail':
      case 'start': {
        const notes =
          kind === 'win'
            ? [587, 740, 880, 1175, 1319, 1760]
            : kind === 'fail'
              ? [659, 554, 440, 330]
              : [659, 988, 1319]
        notes.forEach((f, i) => {
          this.tone(f, f, 0.41, 0.108, undefined, i * 0.127)
          this.tone(f * 2, f * 2, 0.18, 0.031, undefined, i * 0.127)
        })
        break
      }
    }
  }
  private call(b: Bird) {
    const p = b.pos,
      scale = 0.89 + Math.random() * 0.2
    const lines = [
      [
        [1470, 2320, 0.134],
        [2620, 1130, 0.2],
        [1420, 1690, 0.12],
      ],
      [
        [1820, 1180, 0.19],
        [1390, 2570, 0.099],
      ],
      [
        [3800, 5870, 0.076],
        [5140, 3200, 0.071],
      ],
      [
        [409, 247, 0.27],
        [320, 375, 0.25],
        [321, 247, 0.36],
      ],
      [
        [501, 613, 0.22],
        [538, 476, 0.35],
        [420, 434, 0.38],
      ],
      [
        [3223, 2160, 0.11],
        [2600, 3700, 0.09],
        [3560, 2230, 0.14],
        [2300, 2750, 0.13],
      ],
    ][b.species]
    let t = 0
    for (const [a, z, d] of lines) {
      const volume = a > 2000 ? 0.031 : a < 630 ? 0.11 : 0.043
      this.tone(a * scale, z * scale, d, volume, p, t)
      this.tone(a * 2 * scale, z * 2 * scale, d * 0.69, volume * 0.22, p, t + 0.008)
      this.air(a * 1.4, z, d, volume * 0.34, p, t)
      t += d + 0.012 + Math.random() * 0.052
    }
  }
  update(
    cam: PerspectiveCamera,
    birds: Bird[],
    speed: number,
    flap: number,
    nest: Vector3 | null,
    danger: number,
  ) {
    const ac = this.ac
    if (!ac || !this.noise) return
    const t = ac.currentTime,
      l = ac.listener
    cam.getWorldDirection(this.dir)
    this.listener.copy(cam.position)
    if (l.positionX) {
      l.positionX.value = cam.position.x
      l.positionY.value = cam.position.y
      l.positionZ.value = cam.position.z
      l.forwardX.value = this.dir.x
      l.forwardY.value = this.dir.y
      l.forwardZ.value = this.dir.z
    }
    this.wind.gain.setTargetAtTime(0.013 + Math.pow(speed / 18, 2) * 0.34, t, 0.1)
    if (nest && t > this.nextChick && this.listener.distanceTo(nest) < 5.4) {
      this.tone(3180, 3910, 0.109, 0.034, nest)
      this.tone(3730, 2910, 0.133, 0.03, nest, 0.133)
      this.tone(3340, 3840, 0.093, 0.026, nest, 0.35)
      this.nextChick = t + 1.4 + Math.random() * 2.6
    }
    for (const a of this.follow) {
      const { node, position } = a
      node.positionX.value = position.x
      node.positionY.value = position.y
      node.positionZ.value = position.z
    }
    this.bg?.gain.setTargetAtTime(
      t < this.duckUntil ? 4.2 : 12 - 2 * clamp(danger),
      t,
      t < this.duckUntil ? 0.028 : 0.36,
    )
    if (t >= this.nextCall) {
      const start = Math.floor(Math.random() * birds.length)
      for (let i = 0; i < birds.length; i++) {
        const b = birds[(i + start) % birds.length]
        if (b.active && b.pos.distanceToSquared(this.listener) < 240) {
          this.call(b)
          break
        }
      }
      this.nextCall = t + 0.41 + Math.random() * 0.74
    }
    if (t > this.nextWing && flap > 0.28) {
      this.air(850, 196, 0.151, 0.29 * flap)
      this.air(671, 1711, 0.075, 0.093 * flap, undefined, 0.08)
      this.nextWing = t + 0.166
    }
    if (t > this.nextFlurry) {
      for (const b of birds)
        if (b.active && b.flying && b.pos.distanceToSquared(this.listener) < 18) {
          this.air(627, 168, 0.16, 0.18, b.pos)
          this.air(2010, 667, 0.144, 0.12, b.pos, 0.067)
          this.nextFlurry = t + 0.09 + Math.random() * 0.093
          break
        }
    }
  }
}
