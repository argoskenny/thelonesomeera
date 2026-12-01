const phrases = {
  exit: [62, 69, 74, 71],
  red: [67, 70, 74, 77],
  cinema: [60, 67, 69, 72],
  ink: [65, 72, 75, 70],
  sound: [62, 65, 69, 72],
  park: [58, 65, 67, 70],
};
export function ambience() {
  let ctx = null,
    timer = 0,
    beat = 0,
    place = 'exit',
    active = false;
  const voices = new Set();
  function chord() {
    if (!ctx || ctx.state !== 'running' || !active) return;
    const line = phrases[place] || phrases.exit,
      note = line[beat % 4] - (beat % 4 === 0 ? 12 : 0);
    const now = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = beat % 4 === 0 ? 'triangle' : 'sine';
    osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.037, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    osc.connect(gain).connect(ctx.destination);
    voices.add(osc);
    osc.onended = () => {
      voices.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };
    osc.start();
    osc.stop(now + 1.3);
    beat++;
  }
  return {
    region(id) {
      place = id;
    },
    play(on) {
      clearInterval(timer);
      active = on;
      if (!on) {
        for (const voice of voices) {
          try {
            voice.stop();
          } catch {}
        }
        return;
      }
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        ctx
          .resume()
          .then(chord)
          .catch(() => {});
        timer = setInterval(chord, 790);
      } catch {
        /* Sound is optional. All cues have a visual equivalent. */
      }
    },
  };
}
