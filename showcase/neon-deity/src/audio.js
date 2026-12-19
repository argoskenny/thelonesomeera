// NEON DEITY • "A throat of glass"
// 108 BPM, F# minor. The clock follows the camera, even if audio is enabled midway.
const beat = 60 / 108
const hz = n => 440 * 2 ** ((n - 69) / 12)
const chords = [
  [30, 49, 57, 61, 68, 73], // F#m(add9)
  [26, 50, 57, 61, 66, 76], // Dmaj9
  [28, 47, 56, 59, 66, 71], // Eadd9
  [25, 49, 56, 59, 64, 71], // C#m7
]
const motif = [1, 0, 4, 2, 0, 3, 2, 5, 1, 3, 4, 0, 3, 2, 5, 3]
const level = x => Math.min(1, Math.max(0, x || 0))
// Neighboring voices share a weight at the turn of each phrase. Nothing
// restarts when the scroll direction changes, even mid-measure.
function ease(v) {
  const u = level(v)
  return u * u * (3 - 2 * u)
}
const intervals = [42, 49, 54, 45, 37, 49, 66]

export function createAudio() {
  let ac, master, analyser, meter, noise, room, echoes, direct, distant
  let air, drops, turbine, core, field, fieldTone, fieldPan, fieldCut, fieldLFO
  let horizon, aurora, crossing, wind, movingTone, orbit
  let active = false, hidden = false, muteTimer, next = -1, last = -1
  let lastHit = -1
  let twin = 0, gravity = 0, chorus = 0, crown = 0
  let s = { t: 0, overload: 0, awake: 0, transcend: 0, fade: 0, charge: 0, mx: 0, my: 0 }
  const voices = new Map()
  let seed = 2189
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const gain = (amount, out) => {
    const g = ac.createGain()
    g.gain.value = amount
    if (out) g.connect(out)
    return g
  }
  const filter = (type, frequency, q, out) => {
    const f = ac.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = q
    f.connect(out)
    return f
  }
  const pan = (x, out) => {
    const p = ac.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, x))
    p.connect(out)
    return p
  }
  function oscillator(type, frequency, out, start, stop) {
    const o = ac.createOscillator()
    if (typeof type === 'string') o.type = type
    else o.setPeriodicWave(type)
    o.frequency.value = frequency
    o.connect(out)
    o.start(start)
    if (stop) o.stop(stop)
    return o
  }
  function noiseSource(out, start, length) {
    const n = ac.createBufferSource()
    n.buffer = noise
    n.loop = true
    n.connect(out)
    n.start(start, random() * noise.duration)
    if (length) n.stop(start + length + 0.02)
    return n
  }
  function envelope(out, time, duration, peak, attack, hold = 0) {
    const g = gain(0, out)
    g.gain.setValueAtTime(0, time)
    g.gain.linearRampToValueAtTime(peak, time + attack)
    if (hold) g.gain.setValueAtTime(peak, time + attack + hold)
    g.gain.exponentialRampToValueAtTime(0.00001, time + duration)
    g.gain.linearRampToValueAtTime(0, time + duration + 0.01)
    return g
  }
  function glide(type, time, from, to, duration, amp, out, attack = .003, sweep = .55, hold = 0) {
    if (amp < .0002) return
    const osc = oscillator(type, from, envelope(out, time, duration, amp, attack, hold), time, time + duration + .015)
    if (from !== to) {
      osc.frequency.setValueAtTime(from, time)
      osc.frequency.exponentialRampToValueAtTime(to, time + duration * sweep)
    }
    return osc
  }
  function hiss(time, duration, high, low, amp, out, attack = .002, q = 1.3) {
    if (amp < .0002) return
    const f = filter('bandpass', high, q, envelope(out, time, duration, amp, attack))
    f.frequency.setValueAtTime(high, time)
    f.frequency.exponentialRampToValueAtTime(low, time + duration)
    noiseSource(f, time, duration)
  }

  // A synthetic stereo diffusion field. Sparse early reflections lead into a
  // damped tail, with independent delays on the left and right chapel walls.
  function synthesize(rate) {
    const channels = [new Float32Array(Math.round(4.3*rate)),new Float32Array(Math.round(4.3*rate))]
    for (let ch = 0; ch < 2; ch++) {
      const d = channels[ch]
      let a = 0
      for (let i = Math.round(.033 * rate); i < d.length; i++) {
        const t = i / rate
        a += (random() * 2 - 1 - a) * (.38 / (1 + t * 2))
        d[i] = a * Math.exp(-1.75 * t) * Math.min(1, (t - .033) * 16)
      }
      for (const tap of [.047, .073, .102, .153]) d[Math.floor((tap + ch * .009) * rate)] = 1
    }
    const rainfall = new Float32Array(Math.round(rate * 3.717))
    for(let i=0;i<rainfall.length;i++)rainfall[i]=random()*2-1
    return {rate,channels,rainfall}
  }
  // Prepare the diffusion kernel during initial load, keeping the first
  // gesture free for audio-device activation.
  let impulse=synthesize(48000)
  function space() {
    if(ac.sampleRate!==impulse.rate)impulse=synthesize(ac.sampleRate)
    const ir=ac.createBuffer(2,impulse.channels[0].length,ac.sampleRate)
    for(let i=0;i<2;i++)ir.getChannelData(i).set(impulse.channels[i])
    room = ac.createConvolver()
    room.buffer = ir
    room.connect(filter('highpass', 140, .7, gain(.84, master)))
    echoes = gain(1)
    for (const side of [-1, 1]) {
      const delay = ac.createDelay(1)
      delay.delayTime.value = beat * (side === -1 ? .75 : 1)
      const damp = filter('lowpass', 3100, 0, delay)
      echoes.connect(filter('highpass', 280, 0, damp))
      delay.connect(gain(.35, damp))
      delay.connect(pan(side * .78, gain(.26, master)))
      delay.connect(gain(.19, room))
    }
    direct = gain(1, master)
    direct.connect(gain(.18, room))
    distant = gain(1, gain(.58, master))
    distant.connect(gain(1.18, room))
    distant.connect(gain(.55, echoes))
  }
  // Device negotiation on macOS can block a frame. Open it while assets
  // decode. No nodes are connected and playback still needs a gesture.
  const Context=window.AudioContext || window.webkitAudioContext
  if(Context){
    try {
      ac=new Context({latencyHint:'interactive'})
      ac.suspend().catch(()=>{})
    }catch{ac=null}
  }
  function init() {
    ac ??= new Context({ latencyHint: 'interactive' })
    analyser = ac.createAnalyser()
    analyser.fftSize = 2048
    meter = new Float32Array(analyser.fftSize)
    analyser.connect(ac.destination)
    const compressor = ac.createDynamicsCompressor()
    compressor.threshold.value = -13
    compressor.knee.value = 8
    compressor.ratio.value = 4
    compressor.attack.value = .004
    compressor.release.value = .24
    // Smooth protection against many overlapping user-triggered impulses.
    const guard = ac.createWaveShaper()
    guard.curve = Float32Array.from({ length: 4097 }, (_, i) => .94 * Math.tanh(1.26 * (i / 2048 - 1)))
    compressor.connect(guard).connect(analyser)
    master = gain(0, filter('highpass', 26, 0, compressor))
    space()
    noise = ac.createBuffer(1, Math.round(ac.sampleRate * 3.717), ac.sampleRate)
    const data = noise.getChannelData(0)
    data.set(impulse.rainfall)
    impulse=null
    air = gain(0, master)
    drops = gain(0, master)
    turbine = gain(0, direct)
    core = gain(0, direct)
    for (const side of [-1, 1]) {
      noiseSource(filter('bandpass', 480 + 61 * side, .59, pan(side * .85, air)), 0)
      noiseSource(filter('bandpass', 3500 + 720 * side, 1.14, pan(side * .95, drops)), 0)
      const motor = filter('lowpass', 132, 2, pan(side * .72, turbine))
      oscillator('sawtooth', 46.25 + side * .23, motor, 0)
      oscillator('sine', .067 + side * .01, gain(63, motor.frequency), 0)
    }
    oscillator('sine', hz(30), core, 0)
    oscillator('triangle', hz(42), gain(.39, core), 0)
    // A distant moving source stretches through the event horizon.
    // Opposing detune offsets on the upper voices return to unison.
    orbit = pan(0, distant)
    horizon = gain(0, orbit)
    aurora = gain(0, distant)
    for (const side of [-1, 1]) {
      const low = oscillator('triangle', hz(37) + .31 * side, pan(.53 * side, horizon), 0)
      oscillator('sine', .147, gain(side * 16, low.detune), 0)
      const high = oscillator('sine', hz(side < 0 ? 61 : 66), pan(.79 * side, aurora), 0)
      oscillator('sine', .31, gain(side * 4, high.detune), 0)
    }
    // One continuous ribbon of pitched noise binds all six crossings.
    crossing = gain(0, distant)
    wind = filter('bandpass', 620, 1.54, crossing)
    noiseSource(wind, 0)
    movingTone = oscillator('sine', hz(42), gain(.38, crossing), 0)
    fieldPan = pan(0, distant)
    field = gain(0, fieldPan)
    fieldCut = filter('lowpass', 570, 2.1, field)
    fieldTone = oscillator('sawtooth', 92.5, fieldCut, 0)
    fieldLFO = oscillator('sine', 4, gain(44, fieldTone.detune), 0)
    noiseSource(filter('bandpass', 2600, 2.4, gain(.69, fieldCut)), 0)
    globalThis.document?.addEventListener('visibilitychange', () => {
      hidden = document.hidden
      if (active) setTransport()
    })
  }

  // Harmonics of a soft glottal pulse, weighted around three sung vowel formants.
  function vowel(note, open) {
    const key = note * 2 + Number(open)
    if (voices.has(key)) return voices.get(key)
    const a = new Float32Array(40), b = new Float32Array(40)
    for (let i = 1; i < b.length; i++) {
      const f = i * hz(note)
      const formant = (c, w) => Math.exp(-(((f - c) / w) ** 2))
      b[i] = (.42 + 2.4 * formant(open ? 790 : 405, 145) + 2 * formant(open ? 1250 : 960, 170) +
        1.18 * formant(2720, 260)) / i ** 1.38
    }
    const wave = ac.createPeriodicWave(a, b)
    voices.set(key, wave)
    return wave
  }
  function sing(note, time, length, power, open) {
    if (power < .0002) return
    for (const side of [-1, 1]) {
      const t = time + random() * .09
      const f = hz(note)
      const voice = glide(vowel(note, open), t, f * .979, f * (1 + side * .003), length, power,
        pan(side * .55, distant), length * .28, .16, length * .18)
      oscillator('sine', 4.9 + .21 * side, gain(9, voice.detune), t, t + length + .016)
    }
  }
  function chord(notes, t) {
    const { awake, transcend } = s
    for (let i = 1; i < 5; i++) {
      const side = (i % 2 ? 1 : -1) * (.25 + .12 * i)
      const l = (8.4 + i * .37) * beat
      const f = hz(notes[i])
      const pad = filter('lowpass', 340 + awake * 400 - gravity * 375 + chorus * 720 + crown * 1740,
        1.3, pan(side, distant))
      const g = envelope(pad, t, l, (.049 + .032 * awake + .018 * transcend - gravity * .042)
        * (1 - .06 * i), 1.3, 1.7)
      oscillator('triangle', f, g, t, t + l + .016)
      oscillator('sawtooth', f * 1.003, gain(.43, g), t, t + l + .016)
    }
  }
  function bell(t, note, power, out) {
    const f = hz(note)
    glide('sine', t, f * 1.008, f, 2.7, power, out, .012, .04)
    glide('sine', t, f * 2.014, f * 2, 1.21, power * .27, out, .006)
    glide('sine', t, f * 3.85, f * 3.8, .39, power * .125, out)
  }
  function kick(t, power) {
    glide('sine', t, 154, 44, .62, .58 * power, master, .002, .14)
    glide('triangle', t, 226, 48, .23, .23 * power, direct, .002, .31)
    hiss(t, .077, 3610, 275, .16 * power, direct)
  }
  // Resonant frequency modulation for the metallic answer to the kick.
  // Its three-three-two figure cuts across the binary subdivisions.
  function hammer(t, n, power) {
    const place = pan(n % 2 ? .39 : -.39, direct)
    const f = n === 6 ? hz(42) : hz(49)
    const carrier = glide('sine', t, 1.9 * f, f, .59, .207 * power, place, .003, .039)
    glide('sine', t, f * 3.701, f * 2.04, .47, f * 16, carrier.frequency, .002, .19)
    hiss(t, .31, 1470, 240, .43 * power, place, .001, 1.36)
    hiss(t, .49, 4420, 3400, .117 * power, place, .005, 2.3)
  }
  function step(n, t) {
    const { awake: a, overload: o, transcend: x } = s
    // Once the core opens, let the percussion fall behind the continuous
    // low voices. All envelopes are reversible, without a one-shot cue.
    const rhythm = 1 - ease(x * 1.58)
    const heat = o * rhythm
    const gate = rhythm * (.46 * a + .19 * twin + .54 * o)
    const notes = chords[Math.floor(n / 32) % 4]
    const i = n % 16
    if (n % 32 === 0) chord(notes, t)
    if (i === 0) {
      sing(n % 32 ? notes[5] : notes[4], t, 5.8 * beat,
        .021 + .016 * a - .025 * gravity + .049 * chorus + .038 * crown, n % 32 === 0)
      // Stagger the entries so the plasma choir grows from a single overtone.
      sing(notes[2], t + .24 * beat, 6.6 * beat, .066 * chorus + .049 * crown, false)
      sing(notes[3], t + 1.14 * beat, 5.9 * beat, .043 * chorus + .057 * crown, true)
      if (n % 32 === 0) hiss(t, 3.7, 147, 3100, .094 + .056 * chorus + .102 * crown, distant, .88, .85)
      if (gravity > .02) {
        glide('sine', t, hz(30), hz(25), 4.1 * beat, .18 * gravity, master, .81, .96)
        hiss(t, 4.6 * beat, 860, 120, .26 * gravity, orbit, 1.2, 2.2)
      }
    }
    if (i % 4 === 0) {
      kick(t, gate + (i === 0 ? .23 * (1 - a) + .16 * chorus + .39 * crown : 0))
    }
    // The two halves of Schism swap their melody every other bar.
    if (twin > .01 && (i % 4 === 1 || i % 4 === 3)) {
      const left = (n % 32 < 16) === (i % 4 === 1)
      const index = Math.floor(i / 4)
      const key = notes[(left ? [1, 2, 4, 3] : [4, 3, 2, 1])[index]] + 12
      const out = pan(left ? -.84 : .84, distant)
      const f = hz(key)
      bell(t, key, .072 * twin, out)
      glide('sine', t + .026, f * (left ? .95 : 1.05), f, .93, .059 * twin, out, .11, .28)
    }
    if (heat > .08 && [0, 3, 6, 8, 11, 14].includes(i)) {
      hammer(t, i % 8, heat * (i % 8 ? .75 : 1))
    }
    if (i === 4 || i === 12) {
      hiss(t, .49, 2710, 1030, .31 * gate, direct)
      hiss(t + .019, .23, 830, 1500, .38 * gate, direct)
      glide('triangle', t, 283, 148, .26, .17 * gate, direct, .003, .23)
    }
    if ((i % 4 === 2 && gate > .04) || (i % 2 && heat > .22)) {
      const open = i % 4 === 2
      hiss(t + (open ? 0 : .014), open ? .29 : .091, 8700, 4300,
        open ? .093 * gate + .046 * heat : .057 * heat, pan(open ? .36 : -.48, direct), .001, 1.5)
    }
    if (gate > .01 && [2, 6, 9, 10, 14].includes(i)) {
      const f = hz(notes[0] + (notes[0] < 27 ? 12 : 0) + (i === 9 ? 12 : 0))
      const bass = filter('lowpass', 330 + heat * 400, 2.7, master)
      bass.frequency.exponentialRampToValueAtTime(129, t + .2)
      glide('sawtooth', t, f * 1.05, f, .52, .17 * gate, bass, .008, .099)
      glide('sine', t, f, f, .56, .21 * gate, master, .008)
    }
    const idx = motif[i]
    if (idx) {
      const where = pan(Math.sin(n * 1.717) * .74, distant)
      const note = notes[idx] + 12
      const pulse = i % 8 === 0 ? 1 : i % 2 === 0 ? a : heat * .56
      const amp = (.017 + .026 * a) * pulse * (1 - x)
      if (i % 8 === 0) bell(t, note, amp, where)
      else glide('triangle', t, hz(note), hz(note), .57, amp * 1.7, where, .007)
      const halo = .051 * chorus + .088 * crown
      bell(t, note + (i % 2 ? 12 : 0), halo * (i % 2 ? .46 : 1), where)
    }
    if ((chorus + crown) > .01 && i % 4 === 1) {
      const shimmer = hz(notes[2 + (i + 1) % 3] + 24)
      glide('sine', t, shimmer, shimmer * 1.002, 2.85, .024 * chorus + .038 * crown,
        pan(Math.cos(n) * .89, distant), .14)
    }
    if (crown > .01 && i % 8 === 0) {
      const note = i ? notes[3] : 66
      bell(t, note + 12, .083 * crown, distant)
      sing(note + 12, t, 4.2 * beat, .042 * crown, true)
    }
    if (heat > .35 && [3, 7, 13, 15].includes(i)) {
      for (let j = 0; j < 3; j++) {
        const chop = pan(i === 3 ? -.81 : .7, direct)
        hiss(t + j * .035, .061, 740 * (1 + j) + random() * 900, 540, heat * .38, chop, .001, 4)
        if (i === 15) glide('square', t + j * .035, 3100 / (j + 1), 925, .032, .023 * heat, chop, .001)
      }
    } else if (random() > .55 && x < .8) {
      const f = 1350 + random() * 3600
      const position = pan(random() * 2 - 1, direct), at = t + random() * .09
      hiss(at, .089, f, f * 1.56, (1 - x) * .235, position, .002, 8)
      glide('sine', at, f * .63, f * 1.08, .061, .022 * (1 - a), position, .001, .29)
    }
  }

  function setEnabled(enabled) {
    if (enabled && !master) init()
    if (active && enabled && ac.state === 'running') return
    active = !!enabled
    if (!ac || !master) return
    setTransport()
  }
  function setTransport() {
    clearTimeout(muteTimer)
    next = -1
    if (active && !hidden) {
      ac.resume().catch(() => {})
      last = -1
      update(s)
    } else {
      master.gain.setTargetAtTime(0, ac.currentTime, .045)
      muteTimer = setTimeout(() => { if (!active || hidden) ac.suspend().catch(() => {}) }, 410)
    }
  }
  function update(state) {
    s = state
    if (!active || hidden || !ac) return
    const now = ac.currentTime
    const ticks = s.t * 4 / beat
    const { awake: a, overload: o, transcend: x } = s
    const c = level(s.charge)
    const p = Math.max(0, Math.min(6, s.progress || 0))
    twin = ease(p - 1) - ease(p - 2)
    gravity = ease(p - 3) - ease(p - 4)
    chorus = ease(p - 4) - ease(p - 5)
    crown = ease(p - 5)
    if (next < 0 || next < ticks - 1.1 || next > ticks + 2.8) {
      next = Math.ceil(ticks)
      if (next % 32 > 2 && next % 32 < 28) chord(chords[Math.floor(next / 32) % 4], now)
    }
    while (next < ticks + .88) {
      step(next, now + Math.max(.004, (next - ticks) * beat * .25))
      next++
    }
    if (now - last < .028) return
    last = now
    const target = (param, val, tau = .13) => param.setTargetAtTime(val, now, tau)
    target(master.gain, (.62 + .17 * a + .085 * o - .095 * gravity) * (1 - level(s.fade)) ** 2, .061)
    target(air.gain, (.098 - .038 * a) * (1 - x))
    target(drops.gain, (.034 - .016 * a) * (1 - x))
    target(core.gain, .097 - .043 * a + .034 * x + .021 * crown)
    target(turbine.gain, (.038 + .021 * o) * (1 - x))
    target(field.gain, .185 * c ** .6, .034)
    target(fieldTone.frequency, hz(42) * 2 ** (3 * c), .045)
    target(fieldLFO.frequency, 4 + c * 30, .04)
    target(fieldCut.frequency, 230 + c * 5700, .07)
    target(fieldPan.pan, .72 * s.mx)
    const part = Math.min(5, Math.floor(p))
    const arc = ease(p - part)
    const pitch = intervals[part] + (intervals[part + 1] - intervals[part]) * arc
    const plunge=ease((p-3.1)/.38)*(1-ease((p-3.48)/.42))
    target(crossing.gain, .165 * Math.sin(Math.PI * arc) ** 2 + .06 * plunge, .11)
    target(wind.frequency, hz(pitch) * (7 + 14 * plunge * (1-x)), .072)
    target(movingTone.frequency, hz(pitch - 12 * plunge), .069)
    target(horizon.gain, .108 * gravity + .041 * plunge, .31)
    target(orbit.pan, .61 * Math.sin(s.t * .89) + .19 * s.mx, .11)
    target(aurora.gain, .017 * chorus + .032 * crown, .32)
  }
  function hit(x = 0, strength = 1) {
    if (!active || !ac || ac.currentTime - lastHit < .057) return
    const t = lastHit = ac.currentTime
    const out = pan(x * .86, distant)
    const vol = .4 + .6 * level(strength)
    const notes = chords[Math.floor(s.t / beat / 8) % 4]
    const note = notes[Math.round(1 + 4 * level((x + 1) / 2))]
    bell(t, note + 12, .19 * vol, out)
    hiss(t, .27, 5710, 430, .33 * vol, out)
    glide('triangle', t, 830, 67, .39, .16 * vol, out, .002, .29)
  }
  function release(strength = 1) {
    if (!active || !ac) return
    const t = ac.currentTime
    const vol = .29 + .71 * level(strength)
    kick(t, .97 * vol)
    glide('sine', t, 88, 33, 2.47, .41 * vol, master, .027, .52)
    glide('sawtooth', t, 189, 31, 1.69, .21 * vol, filter('lowpass', 430, 1.2, direct), .01, .56)
    for (const side of [-1, 1]) {
      const wave = pan(side * .92, distant)
      hiss(t, 2.63, 4600, 91, .64 * vol, wave, .032, .6)
      hiss(t + .066, 2.71, 202, 3400, .28 * vol, wave, .5, 1.5)
      bell(t + (side + 1) * .07, side < 0 ? 78 : 85, .179 * vol, wave)
    }
  }
  function getLevel() {
    if (!analyser || ac.state === 'suspended') return 0
    analyser.getFloatTimeDomainData(meter)
    let square = 0
    for (const value of meter) square += value * value
    return Math.sqrt(square / meter.length)
  }
  return { setEnabled, update, hit, release, getLevel }
}
