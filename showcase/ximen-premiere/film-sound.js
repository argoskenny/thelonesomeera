import { tracks } from './film-art.js';

let context;
function audio() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio)
      try {
        context = new Audio();
      } catch {
        return null;
      }
  }
  if (context?.state === 'suspended') context.resume().catch(() => {});
  return context;
}
export function createSound(muted) {
  let master, tape;
  function bus() {
    if (document.hidden || muted()) return;
    const ctx = audio();
    if (!ctx) return;
    if (!master) {
      master = ctx.createGain();
      master.gain.value = 0.42;
      master.connect(ctx.destination);
    }
    return ctx;
  }
  function tone(ctx, at, start, end, duration, gain, wave) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(start, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(gain, at + 0.007);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(env);
    env.connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.01);
  }
  function thud(ctx, at) {
    tone(ctx, at, 156, 48, 0.18, 0.48, 'sine');
    tone(ctx, at, 810, 230, 0.065, 0.065, 'triangle');
  }
  function scrape(ctx, at, duration = 0.27) {
    if (!tape) {
      tape = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.6), ctx.sampleRate);
      const arr = tape.getChannelData(0);
      let last = 12345;
      for (let i = 0; i < arr.length; i++) {
        last = (Math.imul(1664525, last) + 1013904223) >>> 0;
        arr[i] = last / 2147483648 - 1;
      }
    }
    const noise = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      env = ctx.createGain();
    noise.buffer = tape;
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(2700, at);
    filter.frequency.exponentialRampToValueAtTime(818, at + duration);
    env.gain.setValueAtTime(0.001, at);
    env.gain.linearRampToValueAtTime(0.29, at + 0.033);
    env.gain.exponentialRampToValueAtTime(0.001, at + duration);
    noise.connect(filter);
    filter.connect(env);
    env.connect(master);
    noise.start(at);
    noise.stop(at + duration + 0.01);
  }
  function sample(which) {
    const ctx = bus();
    if (!ctx) return;
    const at = ctx.currentTime + 0.015;
    if (which === 'steps') {
      thud(ctx, at);
      thud(ctx, at + 0.22);
    } else {
      scrape(ctx, at);
      tone(ctx, at + 0.18, 935, 920, 0.21, 0.1, 'sine');
    }
  }
  function beat(which, index) {
    const ctx = bus();
    if (!ctx) return;
    const now = ctx.currentTime + 0.012,
      fast = which === 'shutter';
    const notes = fast ? [246.94, 329.63, 293.66, 369.99] : [220, 261.63, 329.63, 293.66];
    if (index % 2 === 0 || !fast) thud(ctx, now);
    if (index % 2 || fast) scrape(ctx, now + 0.06, fast ? 0.14 : 0.22);
    tone(ctx, now + 0.08, notes[index % 4], notes[index % 4], fast ? 0.3 : 0.54, 0.12, 'triangle');
    if (index % 4 === 3)
      tone(
        ctx,
        now + 60 / tracks[which][1] / 2,
        notes[index % 4] * 1.5,
        notes[index % 4] * 1.5,
        0.21,
        0.08,
        'sine'
      );
  }
  function stop() {
    if (master) {
      master.disconnect();
      master = null;
    }
  }
  return { sample, beat, stop, wake: bus };
}
