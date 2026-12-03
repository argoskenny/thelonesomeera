// Eight-bar original melodies. Each cell lasts an eighth note; '-' sustains and '.' rests.
// Digits index the pentatonic scale across two octaves. Roots are semitones above the tonic.
export const routeMusic = {
  1: {
    title: '巷口豆漿香', bpm: 92, tonic: 62, scale: [0, 2, 4, 7, 9], voice: 'lute',
    bars: ['0-123-2.', '1-0-1-..', '2-345-43', '2--.1-..',
           '0-123-54', '3-2-1-0.', '1-2-3101', '0---..1.'],
    roots: [0, 7, 5, 7, 0, 5, 7, 0], bass: [0, 8], plucks: [4, 12, 15], drum: [0, 8], wood: [6, 12],
  },
  2: {
    title: '紅綠燈的拍子', bpm: 112, tonic: 60, scale: [0, 2, 4, 7, 9], voice: 'keys',
    bars: ['.223-2.1', '0-.12.3-', '.445-43.', '2-.310..',
           '.553-5.6', '4-.32.1-', '.123.421', '0--.1.2.'],
    roots: [0, 9, 5, 7, 0, 5, 2, 7], bass: [0, 6, 10, 14], plucks: [2, 7, 10, 15], drum: [0, 7, 10], wood: [4, 12],
  },
  3: {
    title: '廟埕燈火', bpm: 124, tonic: 65, scale: [0, 2, 5, 7, 9], voice: 'reed',
    bars: ['3-35-43.', '21230-..', '4-46-54.', '32341-..',
           '5-65643.', '2-3.1-2.', '3.431210', '0---..12'],
    roots: [0, 0, 5, 7, 5, 0, 7, 0], bass: [0, 8], plucks: [4, 11], drum: [0, 6, 8, 14], wood: [3, 10, 12],
  },
  4: {
    title: '雨落台灣大道', bpm: 74, tonic: 62, scale: [0, 3, 5, 7, 10], voice: 'bow',
    bars: ['3---21', '0--.1-', '2-34--', '3---..',
           '5---43', '2--.1-', '3-210-', '0---..'],
    roots: [0, 10, 5, 0, 3, 5, 10, 0], bass: [0], plucks: [3, 6, 9], drum: [0], wood: [],
  },
  5: {
    title: '陣鼓過街', bpm: 136, tonic: 57, scale: [0, 3, 5, 7, 10], voice: 'strings',
    bars: ['0.330343', '1.441421', '2.552565', '43.2.1..',
           '5.775765', '4.664643', '3.432121', '0--.333.'],
    roots: [0, 10, 5, 7, 0, 3, 5, 7], bass: [0, 3, 8, 11], plucks: [2, 6, 10, 14], drum: [0, 3, 8, 11, 14], wood: [4, 7, 12],
  },
  6: {
    title: '城門催陣', bpm: 148, tonic: 62, scale: [0, 2, 5, 7, 10], voice: 'reed',
    bars: ['0.3.5453', '2-132.1.', '303.5654', '3-20.12.',
           '5.675653', '4-323.2.', '3.545321', '0---..12'],
    roots: [0, 10, 0, 7, 5, 10, 7, 0], bass: [0, 6, 10], plucks: [3, 7, 11, 15], drum: [0, 6, 9, 12, 14], wood: [2, 5, 10, 13],
  },
};

const voices = {
  // Relative harmonics, attack, and note length. Short upper partials give the lute its picked edge.
  lute:    { partials: [1, .44, .23, .12], attack: .005, gate: .95 },
  keys:    { partials: [1, .30, .08, .19], attack: .012, gate: .83 },
  reed:    { partials: [1, .33, .36, .19], attack: .035, gate: .91 },
  bow:     { partials: [1, .48, .24, .15], attack: .09, gate: .98 },
  strings: { partials: [1, .52, .24, .13], attack: .007, gate: .77 },
};

export function playRouteStep(track, step, when, bus, note, pitch) {
  const barSteps = track.bars[0].length * 2;
  const bar = Math.floor(step / barSteps) % track.bars.length;
  const slot = step % barSteps;
  const unit = 60 / track.bpm / 4;
  const root = track.tonic - 24 + track.roots[bar];
  const tone = (midi, duration, volume, options) => note(bus, when, pitch(midi), duration, volume, options);
  if (track.bass.includes(slot)) tone(root + (slot >= 8 ? 7 : 0), unit * 3.4, .095);
  if (track.plucks.includes(slot)) {
    tone(root + 19, unit * 2.8, .042);
    tone(root + 24, unit * 2, .023, { wave: 'sine' });
  }
  if (track.drum.includes(slot)) note(bus, when, bar % 2 ? 118 : 96, .15, .115, { wave: 'sine', endHz: 45 });
  if (track.wood.includes(slot)) {
    note(bus, when, 850, .045, .046, { wave: 'triangle', endHz: 620 });
    note(bus, when, 1430, .026, .023, { wave: 'sine' });
  }
  if ((track.voice === 'reed' || track.voice === 'strings') && slot === 0 && bar % 4 === 0) {
    for (const [hz, vol] of [[280,.045],[417,.022],[731,.013]]) {
      note(bus, when, hz, .72, vol, { wave: 'sine', endHz: hz * .97 });
    }
  }
  if (slot % 2) return;
  const phrase = track.bars[bar], cell = slot / 2, degree = Number(phrase[cell]);
  if (!Number.isInteger(degree)) return;
  let cells = 1;
  while (phrase[cell + cells] === '-') cells++;
  const hz = pitch(track.tonic + track.scale[degree % 5] + 12 * Math.floor(degree / 5));
  const voice = voices[track.voice], duration = cells * unit * 2 * voice.gate;
  voice.partials.forEach((volume, i) => {
    const length = track.voice === 'lute' ? duration / (1 + .24 * i) : duration;
    note(bus, when, hz * (i + 1), length, .095 * volume, { wave: 'sine', attack: voice.attack });
  });
}
