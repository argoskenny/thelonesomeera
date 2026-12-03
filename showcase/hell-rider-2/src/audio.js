import { routeMusic, playRouteStep } from './route-music.js';
// Original score and sound design. All audio sources are synthesized locally.
const keys = ['music', 'ambient', 'sfx'];
const defaultMix = { music: 0.55, ambient: 0.7, sfx: 0.8, muted: false };
const chords = [
  [50, 57, 60, 65],
  [46, 53, 57, 62],
  [53, 60, 65, 69],
  [48, 55, 60, 64],
];
const melody = [0, null, null, 2, null, 3, null, null, 1, null, 2, null, null, 1, null, null];
const motorTypes = new Set([
  'car',
  'sedan',
  'suv',
  'van',
  'taxi',
  'bus',
  'truck',
  'lorry',
  'scooter',
  'delivery',
  'minitruck',
]);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const pitch = (note) => 440 * 2 ** ((note - 69) / 12);
// Relative harmonic amplitudes for the score. Web Audio band-limits the tables per pitch.
const harmonics = {
  picked: [1, .59, .28, .17, .26, .12, .08, .04],
  pulseKey: [1, .34, .57, .12, .26, .09, .13],
  festivalReed: [.82, .46, 1, .52, .69, .27, .31, .11, .08],
  glassKey: [1, .1, .21, .04, .42, .02, .18, .09],
  driveBass: [1, .62, .38, .22, .11, .06],
  overdrive: [.91, .36, .84, .24, .61, .19, .39, .12, .23, .08, .10],
  brass: [.68, 1, .76, .52, .36, .2, .12, .07],
};

export function createAudio() {
  let ctx;
  let documentRef;
  let disposed = false;
  let master, musicBed;
  let buses, engine, engineBody, road, rain, passing, city, noiseBuffer;
  let nextStep = 0,
    beat = 0,
    nextMix = 0;
  let lastMode,
    lastSim,
    wasBraking = false,
    nextBrake = 0,
    nextHorn = 0,
    nextPass = 0;
  const priorDistances = new Map();
  const longSources = [];
  const scoreWaves = new Map();
  const settings = { ...defaultMix };

  function gain(value, output) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function filter(type, frequency, q, output) {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(output);
    return node;
  }

  function glide(param, value, duration = 0.055) {
    param.setTargetAtTime(value, ctx.currentTime, duration);
  }

  function loop(type, frequency, output, { wave = 'sine', cutoff = 900, q = 0.62, pan = false } = {}) {
    const panner = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) panner.connect(output);
    const amp = gain(0, panner || output);
    const eq = filter(type, cutoff, q, amp);
    const source = frequency ? ctx.createOscillator() : ctx.createBufferSource();
    if (frequency) {
      source.type = wave;
      source.frequency.value = frequency;
    } else {
      source.buffer = noiseBuffer;
      source.loop = true;
    }
    source.connect(eq);
    source.start();
    longSources.push(source);
    return { source, amp, eq, panner };
  }

  function applyMix() {
    if (!ctx) return;
    const audible = !settings.muted && !documentRef?.hidden;
    glide(master.gain, audible ? 0.82 : 0, 0.012);
    for (const key of keys) glide(buses[key].gain, settings[key], 0.016);
  }

  function setSettings(values = {}) {
    for (const key of keys) {
      if (typeof values[key] === 'number' && Number.isFinite(values[key])) {
        settings[key] = clamp(values[key], 0, 1);
      }
    }
    if (typeof values.muted === 'boolean') settings.muted = values.muted;
    applyMix();
  }

  function unlock() {
    if (disposed) return Promise.resolve(false);
    if (!ctx) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return Promise.resolve(false);
      try {
        ctx = new Audio({ latencyHint: 'interactive' });
      } catch {
        return Promise.resolve(false);
      }
      documentRef = globalThis.document;
      for (const [name, partials] of Object.entries(harmonics)) {
        const imag = Float32Array.of(0, ...partials);
        scoreWaves.set(name, ctx.createPeriodicWave(new Float32Array(imag.length), imag));
      }
      noiseBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.5), ctx.sampleRate);
      const channel = noiseBuffer.getChannelData(0);
      let state = 12453;
      for (let i = 0; i < channel.length; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        channel[i] = state / 0x80000000 - 1;
      }
      master = gain(0, ctx.destination);
      buses = Object.fromEntries(keys.map((key) => [key, gain(settings[key], master)]));
      musicBed = gain(1, buses.music);
      engine = loop('lowpass', 44, buses.sfx, { wave: 'sawtooth', cutoff: 390 });
      engineBody = loop('lowpass', 88, buses.sfx, { wave: 'triangle', cutoff: 310 });
      road = loop('bandpass', 0, buses.ambient, { cutoff: 970, q: 0.4 });
      city = loop('lowpass', 0, buses.ambient, { cutoff: 420 });
      rain = loop('highpass', 0, buses.ambient, { cutoff: 2100 });
      passing = loop('lowpass', 50, buses.ambient, { wave: 'sawtooth', cutoff: 480, pan: true });
      documentRef?.addEventListener('visibilitychange', applyMix);
      applyMix();
    }
    return ctx.state === 'running'
      ? Promise.resolve(true)
      : ctx.resume().then(
          () => true,
          () => false,
        );
  }

  function note(destination, when, hz, duration, volume, options = {}) {
    const osc = ctx.createOscillator();
    const wave = scoreWaves.get(options.wave);
    if (wave) osc.setPeriodicWave(wave);
    else osc.type = options.wave || 'triangle';
    osc.frequency.setValueAtTime(hz, when);
    if (options.endHz) osc.frequency.exponentialRampToValueAtTime(options.endHz, when + duration);
    const amp = gain(0, destination);
    const attack = Math.min(options.attack ?? 0.009, duration * 0.35);
    amp.gain.setValueAtTime(0, when);
    amp.gain.linearRampToValueAtTime(volume, when + attack);
    if (options.hold) {
      amp.gain.linearRampToValueAtTime(volume * .76, when + Math.max(attack, duration * options.hold));
    }
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(amp);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
    osc.start(when);
    osc.stop(when + duration + 0.015);
  }

  function hiss(destination, when, duration, volume, hz, type = 'bandpass', pan = 0, attack = .04) {
    const panner = pan && ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = clamp(pan, -1, 1);
      panner.connect(destination);
    }
    const amp = gain(0, panner || destination);
    const eq = filter(type, hz, 0.72, amp);
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    amp.gain.setValueAtTime(0, when);
    amp.gain.linearRampToValueAtTime(volume, when + Math.min(attack, duration / 4));
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(eq);
    source.onended = () => {
      source.disconnect();
      eq.disconnect();
      amp.disconnect();
      panner?.disconnect();
    };
    source.start(when, (when * 0.57) % 0.5);
    source.stop(when + duration + 0.015);
  }

  function percussionNoise(destination, when, duration, volume, hz, type) {
    hiss(destination, when, duration, volume, hz, type, 0, .002);
  }

  function menuScore(when, step) {
    const bar = Math.floor(step / 16), slot = step % 16, chord = chords[bar % 4];
    if (slot === 0) note(musicBed, when, pitch(chord[0] - 12), 0.8, 0.13);
    if (slot === 0 || slot === 8) {
      for (const tone of chord.slice(1))
        note(musicBed, when, pitch(tone), 0.72, 0.033, { wave: 'sine', attack: 0.12 });
    }
    if (melody[slot] !== null && slot % 2 === 0) {
      const hz = pitch(chord[(melody[slot] + bar % 2) % 4] + 12);
      note(musicBed, when, hz, 0.29, 0.056);
      note(musicBed, when + 0.15, hz, 0.21, 0.011, { wave: 'sine' });
    }
  }

  function cue(name) {
    if (!ctx || disposed || settings.muted || documentRef?.hidden || !settings.sfx) return;
    const bus = buses.sfx,
      now = ctx.currentTime + 0.003;
    switch (name) {
      case 'tick':
        note(bus, now, 520, 0.09, 0.15);
        break;
      case 'start':
        note(bus, now, 1038, 0.27, 0.17);
        break;
      case 'select':
        note(bus, now, 470, 0.065, 0.1, { endHz: 690 });
        break;
      case 'heal':
        [74, 78, 81].forEach((m, i) =>
          note(bus, now + i * 0.075, pitch(m), i === 2 ? 0.24 : 0.09, 0.12),
        );
        break;
      case 'warning':
        musicBed.gain.cancelScheduledValues(now);
        musicBed.gain.setTargetAtTime(.55, now, .02);
        musicBed.gain.setTargetAtTime(1, now + .28, .12);
        note(bus, now, 740, 0.09, 0.1);
        note(bus, now + 0.135, 740, 0.09, 0.085);
        break;
      case 'hit':
        hiss(bus, now, 0.31, 0.46, 1080);
        note(bus, now, 157, 0.28, 0.26, { wave: 'triangle', endHz: 46 });
        break;
      case 'horn':
        if (now < nextHorn) return;
        nextHorn = now + 0.38;
        [343, 433].forEach((hz) =>
          note(bus, now, hz, 0.24, 0.1, { wave: 'sawtooth', attack: 0.025, endHz: hz * 0.983 }),
        );
        break;
      case 'win':
        [62, 65, 69, 74, 77].forEach((m, i) =>
          note(bus, now + i * 0.105, pitch(m), i === 4 ? 0.78 : 0.27, 0.15),
        );
        break;
      case 'lose':
        [65, 62, 58, 50].forEach((m, i) =>
          note(bus, now + i * 0.16, pitch(m), i === 3 ? 0.65 : 0.31, 0.14),
        );
        break;
    }
  }

  function trafficMix(sim, now) {
    const player = sim.player;
    let bestRange = 38,
      nearest,
      strongestPass,
      loudestPass = 0;
    for (const entity of sim.entities || []) {
      if (!motorTypes.has(entity.type)) continue;
      const dz = entity.z - player.z,
        dx = entity.x - player.x;
      if (Math.abs(dz) > 40) continue;
      const range = Math.hypot(dz, dx * 1.6);
      if (range < bestRange && Math.abs(entity.speed) > 0.8) {
        bestRange = range;
        nearest = entity;
      }
      const prior = priorDistances.get(entity.id);
      if (prior !== undefined && prior > 0 && dz <= 0 && dx * dx < 34) {
        const force = clamp((prior - dz) / 1.2, 0.12, 1) / (1 + Math.abs(dx) * 0.26);
        if (force > loudestPass) {
          strongestPass = dx;
          loudestPass = force;
        }
      }
      priorDistances.set(entity.id, dz);
    }
    if (strongestPass !== undefined && now > nextPass) {
      hiss(buses.ambient, now, 0.29, 0.27 * loudestPass, 1380, 'bandpass', strongestPass * 0.23);
      nextPass = now + 0.28;
    }
    if (priorDistances.size > 96) priorDistances.clear();
    const nearby = 1 - bestRange / 38;
    glide(passing.amp.gain, nearby * nearby * 0.105);
    if (nearest) {
      const heavy = nearest.type === 'bus' || nearest.type === 'truck' || nearest.type === 'lorry';
      const approaching = nearest.z > player.z;
      glide(
        passing.source.frequency,
        (heavy ? 36 : 57) + Math.abs(nearest.speed) * 1.6 + (approaching ? 8 : -6),
      );
      glide(passing.eq.frequency, 200 + nearby * 380);
      if (passing.panner) glide(passing.panner.pan, clamp((nearest.x - player.x) / 7, -0.9, 0.9));
    }
  }

  function update(sim, { mode = 'menu', braking = false } = {}) {
    if (!ctx || ctx.state !== 'running' || documentRef?.hidden || disposed) return;
    const now = ctx.currentTime;
    const changingMode = mode !== lastMode || sim !== lastSim;
    const driving = mode === 'playing' && Boolean(sim?.player);
    const level = Number(sim?.level?.id || 1);
    if (changingMode) {
      if (lastMode !== 'paused' && mode !== 'paused') beat = 0;
      lastMode = mode;
      lastSim = sim;
      nextStep = now + 0.03;
      nextMix = 0;
      wasBraking = false;
      priorDistances.clear();
    }
    if (now >= nextMix) {
      nextMix = now + 0.065;
      const speed = driving ? clamp(sim.player.speed, 0, 36) : 0;
      const resting = mode === 'paused' || mode === 'result';
      const rev = 39 + speed * 2.9;
      glide(engine.source.frequency, rev, 0.11);
      glide(engineBody.source.frequency, rev * 2.01, 0.11);
      glide(engine.eq.frequency, 230 + speed * 14);
      glide(engine.amp.gain, driving ? 0.055 + speed * 0.0013 : 0);
      glide(engineBody.amp.gain, driving ? 0.04 : 0);
      glide(road.amp.gain, driving ? 0.025 + speed * 0.0028 : 0);
      glide(road.eq.frequency, 700 + speed * 35);
      glide(city.amp.gain, resting ? 0 : 0.1);
      glide(rain.amp.gain, driving && level === 4 ? 0.074 : 0);
      if (driving) {
        trafficMix(sim, now);
        if (braking && !wasBraking && speed > 6 && now >= nextBrake) {
          hiss(buses.sfx, now, 0.24, 0.16, 2100);
          nextBrake = now + 0.85;
        }
      } else glide(passing.amp.gain, 0);
      wasBraking = driving && braking;
    }
    if (
      mode === 'paused' ||
      mode === 'countdown' ||
      mode === 'result' ||
      settings.muted ||
      !settings.music
    ) {
      nextStep = now + 0.04;
      return;
    }
    const track = driving && routeMusic[level];
    const interval = 60 / (track ? track.bpm : 76) / 4;
    if (nextStep < now) nextStep = now + 0.008;
    while (nextStep <= now + 0.09) {
      if (track) playRouteStep(track, beat, nextStep, musicBed, note, pitch, percussionNoise);
      else menuScore(nextStep, beat);
      beat++;
      nextStep += interval;
    }
  }

  function dispose() {
    disposed = true;
    if (!ctx) return;
    documentRef?.removeEventListener('visibilitychange', applyMix);
    for (const source of longSources) {
      source.stop();
      source.disconnect();
    }
    priorDistances.clear();
    if (ctx.state !== 'closed') void ctx.close().catch(() => {});
    ctx = null;
  }

  return { unlock, setSettings, cue, update, dispose };
}
