import { Vector3 } from 'three'

// Start just before each recorded transient. A drill cycle plays a short group
// of blows, alternating regions of the recording to avoid a repeated attack.
const cues = {
  arc: { offset: 0, duration: 1.5, gain: .8, cooldown: .36, max: 3 },
  blast: { offset: 0, duration: 2.6, gain: 1.25, cooldown: .12, max: 4 },
  timber: { offset: 0, duration: 2.2, gain: 1.2, cooldown: .3, max: 3 },
  impact: { offset: .392, duration: .55, gain: .78, cooldown: .082, max: 3 },
  glass: { offset: .039, duration: 1.19, gain: .46, cooldown: .24, max: 2 },
  jack: { offset: [.073, .321, .57, 1.131], duration: .177, gain: .93, cooldown: .105, max: 2 },
  collapse: { offset: .223, duration: 4.777, gain: .9, cooldown: 3.3, max: 1 },
  fall: { gain: 1, cooldown: 2.8, max: 1 },
  strain: { gain: .38, cooldown: 2, max: 1, pitch: .72 },
  stone: { offset: [0,.66], duration: .66, gain: 1, cooldown: .084, max: 4 },
  slam: { gain: .96, cooldown: .14, max: 3 },
  metal: { gain: .74, cooldown: .21, max: 2 },
  rubble: { offset: [0,.55,1.01], duration: 1.54, gain: .82, cooldown: .29, max: 3 },
  swish: { offset: [0,.28,.56], duration: .28, gain: .58, cooldown: .29, max: 2, pitch: .72 },
  ram: { gain: .58, cooldown: .66, max: 2 },
  chain: { offset: [0,.68,1.36], duration: .68, gain: .57, cooldown: .54, max: 2, pitch: .69 },
}
const loops = { lane:.68, motor:.42, tracks:.21 }
const failureWindow = .82
const concrete = new Set(['column','slab','wall','beam'])
const sheet = new Set(['metal','sign','barrier','fence','cover','scooter'])

// Crossfade the tail into the beginning of each continuous recording.
function loopBuffer(context, buffer, overlap) {
  const rate = buffer.sampleRate
  const blend = Math.round(rate * overlap)
  const length = buffer.length - blend
  const output = context.createBuffer(buffer.numberOfChannels, length, rate)
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const samples = buffer.getChannelData(i)
    const dest = output.getChannelData(i)
    dest.set(samples.subarray(0, length))
    for (let j = 0; j < blend; j++) {
      const theta = Math.PI * 0.5 * j / blend
      dest[j] = samples[length + j] * Math.cos(theta) + dest[j] * Math.sin(theta)
    }
  }
  return output
}

// A short fade on the actual samples follows playback-rate changes in slow motion.
function trim(context, buffer, offset, duration, fade) {
  const rate = buffer.sampleRate
  const start = Math.round(rate * offset)
  const length = Math.min(buffer.length - start, Math.round(duration * rate))
  const end = Math.round(rate * fade)
  const output = context.createBuffer(buffer.numberOfChannels, length, rate)
  for (let i = 0; i < buffer.numberOfChannels; i++) {
    const dest = output.getChannelData(i)
    dest.set(buffer.getChannelData(i).subarray(start, start + length))
    for (let j = 0; j < end; j++) dest[length - 1 - j] *= j / end
    for (let j = 0; j < Math.round(rate * 0.003); j++) dest[j] *= j / (rate * 0.003)
  }
  return output
}

function smooth(param, value, now, seconds = 0.043) {
  param.setTargetAtTime(value, now, seconds)
}

export class SiteAudio {
  constructor() {
    this.buffers = {}
    this.active = new Set()
    this.last = {}
    this.take = {}
    this.failures = new Map()
    this.landing = { energy:0, point:new Vector3() }
    this.listener = new Vector3()
    this.right = new Vector3(1, 0, 0)
    this.offset = new Vector3()
    this.muted = false
    this.paused = false
    this.rate = 1
    this.duckUntil = 0
  }

  start() {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    if (!this.ctx) {
      const ctx = this.ctx = new Context({ latencyHint: 'interactive' })
      this.master = ctx.createGain()
      this.master.gain.value = 0
      this.master.connect(ctx.destination)
      this.mix = ctx.createDynamicsCompressor()
      this.mix.threshold.value = -12
      this.mix.knee.value = 9
      this.mix.ratio.value = 14
      this.mix.attack.value = 0.002
      this.mix.release.value = 0.17
      this.mix.connect(this.master)
      // Short, darker reflections from opposite sides of the street.
      // Share the delay lines across all impacts, without feeding back.
      this.street = ctx.createBiquadFilter()
      this.street.frequency.value = 3300
      for (const [seconds,pan,gain] of [[.039,-.68,.138],[.074,.71,.091],[.128,-.25,.055]]) {
        const echo = ctx.createDelay(.15)
        echo.delayTime.value = seconds
        const side = ctx.createStereoPanner()
        side.pan.value = pan
        const level = ctx.createGain()
        level.gain.value = gain
        this.street.connect(echo).connect(side).connect(level).connect(this.mix)
      }
      for (const key of [...Object.keys(cues), ...Object.keys(loops)]) {
        this.load(key).catch(() => {
          // An unavailable sound must not prevent the other recordings loading.
          console.warn('Audio unavailable:', key)
        })
      }
    }
    this.ctx.resume().catch(() => {})
    this.level()
  }

  async load(key) {
    const ctx = this.ctx
    const response = await fetch(import.meta.env.BASE_URL + key + '.wav')
    if (!response.ok) throw new Error('Audio request failed')
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
    if (loops[key]) {
      const source = ctx.createBufferSource()
      source.buffer = loopBuffer(ctx, buffer, loops[key])
      source.loop = true
      const level = ctx.createGain()
      level.gain.value = 0
      source.connect(level).connect(this.mix)
      source.start()
      this[key] = { source, level }
      return
    }
    const { offset = 0, duration = buffer.duration } = cues[key]
    this.buffers[key] = [offset].flat().map(t => trim(ctx, buffer, t, duration, key === 'jack' ? 0.023 : 0.062))
  }

  level() {
    if (this.ctx) smooth(this.master.gain, this.muted || this.paused ? 0 : 0.8, this.ctx.currentTime, 0.018)
  }

  mute(value) {
    this.muted = value
    this.level()
  }

  pause(value) {
    this.paused = value
    this.level()
    if (!value || !this.ctx) return
    for (const voice of this.active) voice.source.stop(this.ctx.currentTime + 0.081)
    this.last = {}
    this.duckUntil = 0
    this.reset()
  }

  reset() {
    this.failures.clear()
    this.landing.energy = 0
  }

  // The machine moves before contact, even on a missed swing.
  swing(tool, position) {
    if (tool === 0) this.play('swish',position)
    if (tool === 2) this.play('ram',position)
    if (tool === 3) this.play('chain',position)
  }

  event(type, part, point, energy, tool, time) {
    const { kind } = part
    if (type === 'hit') {
      const power = Math.min(1.35,Math.sqrt(energy/185))
      if (tool === 1) this.play('jack',point)
      if (concrete.has(kind)) {
        this.play('stone',point,tool === 1 ? .28 : .48+.53*power,1.16-.32*power)
        if (tool === 0) this.play('impact',point,.78)
      } else if (sheet.has(kind)) this.play('metal',point,.44+.5*power)
      else if (!['glass','wire','planter'].includes(kind)) this.play('impact',point,.59)
      if (tool >= 2 && part.mass > 60) this.play('slam',point,power,tool === 3 ? .75 : .97)
      if (tool === 3) this.play('chain',point,.56)
    } else if (type === 'break') {
      if (kind === 'glass') this.play('glass',point)
      if (kind === 'planter') this.play('glass',point,.76,.68)
      if (kind === 'cone') this.play('impact',point,.32,.82)
      if (sheet.has(kind)) this.play('metal',point,.62)
      if (!concrete.has(kind)) return
      this.play('rubble',point,.67)
      if (kind === 'wall') return
      // Count failed load-bearing members per address in simulation time.
      // Sidewalk damage and combo scores must never sound like a falling floor.
      let wave = this.failures.get(part.building)
      if (!wave || time - wave.last > failureWindow) {
        wave = { members:[], slabs:[] }
        this.failures.set(part.building,wave)
      }
      wave.last = time
      if (this.failedTogether(wave.members,time)) this.play('strain',point)
      if (kind === 'slab' && this.failedTogether(wave.slabs,time)) {
        this.play('collapse',point)
        this.play('fall',point)
      }
    } else if (type === 'land') {
      // Rapier can report dozens of contacts in one frame.
      if (energy > this.landing.energy) {
        this.landing.energy = energy
        this.landing.kind = kind
        this.landing.point.copy(point)
      }
    } else if (type === 'blast') this.play('blast',point)
    else if (type === 'arc') this.play('arc',point,energy ?? 1)
    else if (type === 'branch') this.play('timber',point,.48)
    else if (type === 'timber' || type === 'splinter') this.play('timber',point)
  }

  // Count a rolling burst of three, just once per continuous collapse.
  failedTogether(times, time) {
    if (times.length === 3) return false
    while (times.length && time - times[0] > failureWindow) times.shift()
    times.push(time)
    return times.length === 3
  }

  land() {
    const {kind,point,energy} = this.landing
    if (!energy) return
    this.landing.energy = 0
    const weight = Math.min(1,Math.sqrt(energy/24000))
    if (sheet.has(kind)) this.play('metal',point,weight)
    else if (kind === 'tree') this.play('timber',point,weight)
    else {
      // Keep low thumps for heavy contacts and leave room for a direct hit.
      if (energy > 4800) this.play('slam',point,.76*weight,1.22-.54*weight)
      this.play('rubble',point,.18+.68*weight)
    }
  }

  spatial(voice, now, initial = false) {
    const relative = this.offset.subVectors(voice.point, this.listener)
    const distance = relative.length()
    const pan = distance > 0.01 ? 0.96 * relative.dot(this.right) / distance : 0
    const gain = voice.volume / (1 + Math.max(0, distance - 3) * 0.068)
    const cutoff = Math.max(1750,18000/(1+Math.max(0,distance-4)*.042))
    if (initial) {
      voice.filter.frequency.value = cutoff
      voice.level.gain.value = gain
      voice.stereo.pan.value = pan
    } else {
      smooth(voice.filter.frequency, cutoff, now)
      smooth(voice.level.gain, gain, now)
      smooth(voice.stereo.pan, pan, now)
    }
  }

  play(key, position, volume = 1, tone = 1) {
    if (!this.buffers[key] || this.paused || this.muted || volume <= 0) return
    const ctx = this.ctx
    const now = ctx.currentTime
    const cue = cues[key]
    if (now - (this.last[key] ?? -Infinity) < cue.cooldown / this.rate) return
    let count = 0
    for (const voice of this.active) if (voice.key === key) count++
    if (count >= cue.max) return
    this.last[key] = now
    const duck = key === 'collapse' ? 2.24 : key === 'blast' ? .65 : key === 'slam' ? .23 : 0
    if (duck) this.duckUntil = Math.max(this.duckUntil, now + duck / this.rate)
    const source = ctx.createBufferSource()
    const stereo = ctx.createStereoPanner()
    const level = ctx.createGain()
    const clips = this.buffers[key]
    const filter = ctx.createBiquadFilter()
    filter.Q.value = -3
    const spread = key === 'jack' || key === 'ram' ? .026 : .09
    const pitch = (cue.pitch ?? 1) * tone * (1 + (Math.random()*2-1)*spread)
    const index = this.take[key] ?? 0
    source.buffer = clips[index]
    this.take[key] = (index+1)%clips.length
    source.playbackRate.value = pitch * this.rate
    const voice = {
      key, source, filter, level, stereo, pitch, point: new Vector3().copy(position ?? this.listener),
      volume: cue.gain * Math.min(1.5, volume) * (0.92 + Math.random() * 0.08) / Math.sqrt(1 + count * 0.45),
    }
    this.active.add(voice)
    this.spatial(voice, now, true)
    source.connect(filter).connect(stereo).connect(level).connect(this.mix)
    level.connect(this.street)
    source.onended = () => {
      this.active.delete(voice)
      source.disconnect()
      filter.disconnect()
      stereo.disconnect()
      level.disconnect()
    }
    source.start(now + Math.min(.28,this.listener.distanceTo(voice.point)/343))
  }

  update(camera, player, slow) {
    if (!this.ctx || this.paused) return
    const now = this.ctx.currentTime
    this.listener.copy(camera.position)
    this.right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    const rate = slow ? 0.54 : 1
    for (const voice of this.active) {
      this.spatial(voice, now)
      if (rate !== this.rate) smooth(voice.source.playbackRate, rate * voice.pitch, now)
    }
    this.rate = rate
    this.land()
    const {tool,phase,speed} = player
    const duck = now < this.duckUntil ? .56 : 1
    if (this.lane) {
      smooth(this.lane.level.gain, 3.7 * duck, now, duck === 1 ? 0.37 : 0.045)
      smooth(this.lane.source.playbackRate, slow ? 0.76 : 1, now, 0.15)
    }
    const moving = tool >= 2 ? Math.min(1,Math.abs(speed)/4.6) : 0
    if (this.motor) {
      const load = Math.max(moving,phase ? .83*Math.sin(phase*Math.PI) : 0)
      const gain = tool >= 2 ? (.24+.2*load)*duck : 0
      smooth(this.motor.level.gain,gain,now,.105)
      smooth(this.motor.source.playbackRate,(.94+.36*load)*rate,now,.16)
    }
    if (this.tracks) {
      smooth(this.tracks.level.gain,.56*moving*duck,now,.062)
      smooth(this.tracks.source.playbackRate,(.51+.54*moving)*rate,now,.09)
    }
  }
}
