// Each voice breathes at a different rate, so a chapter keeps evolving while the flight is still.
function voice(context, output, frequency, amplitude, period, pan, waveform) {
  const oscillator = context.createOscillator();
  oscillator.frequency.value = frequency;
  if (waveform) oscillator.setPeriodicWave(waveform);

  const envelope = context.createGain();
  envelope.gain.value = amplitude * 0.72;
  const breath = context.createOscillator();
  const depth = context.createGain();
  breath.frequency.value = 1 / period;
  depth.gain.value = amplitude * 0.28;
  breath.connect(depth).connect(envelope.gain);

  const stereo = context.createStereoPanner();
  stereo.pan.value = pan;
  oscillator.connect(envelope).connect(stereo).connect(output);
  breath.start();
  oscillator.start();
}

function makeScore(context, master) {
  const beds = Array.from({ length: 3 }, () => {
    const bed = context.createGain();
    bed.gain.value = 0;
    bed.connect(master);
    return bed;
  });
  const warm = context.createPeriodicWave(new Float32Array(5), Float32Array.of(0, 1, 0.24, 0.09, 0.035));
  const glass = context.createPeriodicWave(new Float32Array(8), Float32Array.of(0, 1, 0, 0.22, 0, 0.08, 0, 0.04));

  // A low fifth and two nearly coincident radio carriers above the horizon.
  voice(context, beds[0], 73.42, 0.22, 13, -0.16, warm);
  voice(context, beds[0], 110, 0.13, 17, 0.22, warm);
  voice(context, beds[0], 440, 0.013, 8, -0.38);
  voice(context, beds[0], 441.1, 0.012, 11, 0.38);
  // Quiet, widely spaced glass tones in the stellar nursery.
  voice(context, beds[1], 110, 0.16, 19, 0.06);
  voice(context, beds[1], 220, 0.078, 14, -0.36, glass);
  voice(context, beds[1], 329.63, 0.06, 10, 0.42, glass);
  // The earlier fifth opens into a broad D-major chord as the galaxy comes into view.
  voice(context, beds[2], 73.42, 0.15, 23, 0, warm);
  voice(context, beds[2], 146.83, 0.095, 18, -0.22);
  voice(context, beds[2], 185, 0.08, 13, 0.35);
  voice(context, beds[2], 220, 0.07, 21, -0.42);
  return beds;
}

function transition(start, end, progress) {
  const t = Math.max(0, Math.min(1, (progress - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function createSound() {
  let context = null;
  let master = null;
  let beds = [];
  let progress = 0;
  let enabled = false;
  let destroyed = false;
  let sleepTimer;
  const levels = [-1, -1, -1];

  function mix() {
    const nursery = transition(0.28, 0.35, progress);
    const galaxy = transition(0.57, 0.66, progress);
    const home = transition(0.85, 0.96, progress);
    const weights = [1 - nursery + home, nursery - galaxy, galaxy - home];
    beds.forEach((bed, index) => {
      const gain = Math.sqrt(weights[index]);
      if (gain === levels[index]) return;
      bed.gain.setTargetAtTime(gain, context.currentTime, 0.18);
      levels[index] = gain;
    });
  }

  function updatePlayback() {
    if (!context) return;
    clearTimeout(sleepTimer);
    const audible = enabled && !document.hidden;
    master.gain.setTargetAtTime(audible ? 0.56 : 0, context.currentTime, audible ? 0.22 : 0.035);
    if (audible) {
      context.resume().catch(() => {});
    } else {
      sleepTimer = setTimeout(() => {
        if (context && (!enabled || document.hidden)) context.suspend().catch(() => {});
      }, 220);
    }
  }

  document.addEventListener('visibilitychange', updatePlayback);
  return {
    setEnabled(value) {
      if (destroyed) return false;
      enabled = Boolean(value);
      if (enabled && !context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        try {
          context = new Audio();
          master = context.createGain();
          master.gain.value = 0;
          master.connect(context.destination);
          beds = makeScore(context, master);
          mix();
        } catch {
          context?.close().catch(() => {});
          context = null;
          enabled = false;
          return false;
        }
      }
      updatePlayback();
      return enabled;
    },
    setProgress(value) {
      if (!Number.isFinite(value)) return;
      const next = Math.min(1, Math.max(0, value));
      if (next === progress) return;
      progress = next;
      if (context) mix();
    },
    destroy() {
      destroyed = true;
      clearTimeout(sleepTimer);
      document.removeEventListener('visibilitychange', updatePlayback);
      context?.close().catch(() => {});
      context = null;
      master = null;
      beds = [];
    },
  };
}
