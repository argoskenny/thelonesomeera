// Synthesized locally. The mixer is unlocked only by a player gesture.
export class StreetAudio {
  constructor() {
    this.enabled = true;
    this.engine = null;
    this.lastHorn = -5;
  }
  unlock() {
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        this.mix = ctx.createGain();
        this.mix.gain.value = 0.4;
        this.mix.connect(ctx.destination);
        this.engine = ctx.createOscillator();
        this.engine.type = 'sawtooth';
        this.filter = ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.filter.frequency.value = 180;
        this.engineGain = ctx.createGain();
        this.engineGain.gain.value = 0;
        this.engine.connect(this.filter).connect(this.engineGain).connect(this.mix);
        this.engine.start();
        const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const channel = noise.getChannelData(0);
        let last = 0;
        for (let i = 0; i < channel.length; i++) {
          last = last * 0.84 + (Math.random() - 0.5) * 0.16;
          channel[i] = last;
        }
        this.pass = ctx.createOscillator();
        this.pass.type = 'triangle';
        this.passGain = ctx.createGain();
        this.passGain.gain.value = 0;
        this.pan = ctx.createStereoPanner();
        this.pass.connect(this.passGain).connect(this.pan).connect(this.mix);
        this.pass.start();
        // Two distant engine beds follow the mass and speed of real scooters on each side.
        this.scooters = [-0.7, 0.7].map((side) => {
          const engine = ctx.createOscillator(),
            filter = ctx.createBiquadFilter();
          const gain = ctx.createGain(),
            pan = ctx.createStereoPanner();
          engine.type = 'sawtooth';
          engine.detune.value = side * 11;
          filter.type = 'lowpass';
          filter.frequency.value = 125;
          gain.gain.value = 0;
          pan.pan.value = side;
          engine.connect(filter).connect(gain).connect(pan).connect(this.mix);
          engine.start();
          return { engine, filter, gain };
        });
        this.noise = noise;
        const wind = ctx.createBufferSource();
        wind.buffer = noise;
        wind.loop = true;
        this.wind = ctx.createGain();
        this.wind.gain.value = 0;
        wind.connect(this.wind).connect(this.mix);
        wind.start();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      /* Gameplay continues when the device has no audio output. */
    }
  }
  update(speed, throttle, active, time) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime,
      s = Math.abs(speed);
    this.mix.gain.setTargetAtTime(this.enabled ? 0.43 : 0, t, 0.06);
    this.engine.frequency.setTargetAtTime(
      33 + s * 2.65 + (throttle ? 8 : 0) + Math.sin(time * 19) * 1.1,
      t,
      0.08,
    );
    this.filter.frequency.setTargetAtTime(130 + s * 13, t, 0.1);
    this.engineGain.gain.setTargetAtTime(active ? 0.038 + s * 0.002 : 0, t, 0.07);
    this.wind.gain.setTargetAtTime(active ? 0.018 + s * 0.006 : 0, t, 0.08);
  }
  traffic(actors, player, active) {
    if (!this.ctx || !this.pass) return;
    const t = this.ctx.currentTime;
    let nearest = null,
      range = 18;
    const mass = [0, 0],
      rolling = [0, 0];
    const rightX = Math.cos(player.heading),
      rightZ = Math.sin(player.heading);
    if (active) {
      for (const actor of actors) {
        if (actor.kind === 'bike' || actor.kind === 'pedestrian') continue;
        const dx = actor.x - player.x,
          dz = actor.z - player.z;
        if (Math.abs(dx) > 26 || Math.abs(dz) > 26) continue;
        const d = Math.hypot(dx, dz);
        if (d < 26 && actor.width < 1) {
          const side = dx * rightX + dz * rightZ < 0 ? 0 : 1;
          const weight = 1 - d / 26;
          mass[side] += weight;
          rolling[side] += weight * Math.min(actor.speed, 12);
        }
        if (d < range) {
          range = d;
          nearest = actor;
        }
      }
    }
    this.passGain.gain.setTargetAtTime(nearest ? 0.11 * (1 - range / 18) : 0, t, 0.18);
    this.scooters?.forEach(({ engine, filter, gain }, side) => {
      const pace = mass[side] > 0 ? rolling[side] / mass[side] : 0;
      engine.frequency.setTargetAtTime(43 + pace * 5, t, 0.18);
      filter.frequency.setTargetAtTime(115 + pace * 26, t, 0.16);
      gain.gain.setTargetAtTime(Math.min(0.045, mass[side] * (0.004 + pace * 0.0006)), t, 0.19);
    });
    if (nearest) {
      const lateral =
        (nearest.x - player.x) * Math.cos(player.heading) + (nearest.z - player.z) * Math.sin(player.heading);
      this.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, lateral / 8)), t, 0.15);
      this.pass.frequency.setTargetAtTime(
        (nearest.kind === 'bus' || nearest.kind === 'truck' ? 43 : 67) + Math.abs(nearest.speed || 0) * 3,
        t,
        0.18,
      );
    }
  }
  tone(f, start, length, type = 'triangle', volume = 0.2, end = f) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx,
      osc = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(g).connect(this.mix);
    osc.start(t);
    osc.stop(t + length + 0.02);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }
  event(kind) {
    const phrases = {
      accept: [392, 523.25],
      pickup: [440, 554.4, 659.25],
      delivery: [523.25, 659.25, 784, 1046.5],
      timeout: [329.6, 246.9],
      over: [196, 164.8, 146.8, 98],
    };
    if (kind === 'impact') {
      this.tone(170, 0, 0.28, 'sawtooth', 0.46, 34);
      this.tone(730, 0, 0.11, 'square', 0.08, 75);
    }
    if (kind === 'horn' && this.ctx && this.ctx.currentTime - this.lastHorn > 0.25) {
      this.lastHorn = this.ctx.currentTime;
      this.tone(467, 0, 0.2, 'sawtooth', 0.13);
      this.tone(585, 0, 0.18, 'triangle', 0.25);
    }
    if (phrases[kind]) phrases[kind].forEach((f, i) => this.tone(f, i * 0.105, 0.23, 'triangle', 0.26));
  }
}
