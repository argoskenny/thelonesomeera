// Melody cells are eighth notes. Digits index the scale across octaves, '-' ties and '.' rests.
// The rhythm section uses sixteenths. Bass digits select root, fifth or octave.
export const routeMusic = {
  1: {
    title: '巷口豆漿香', bpm: 148, tonic: 62, scale: [0, 2, 4, 7, 9], voice: 'pick',
    bars: ['0.235-32', '1-31.210', '2.345-63', '4-32.1-3',
           '0.235-65', '3-43.210', '1.213453', '5--.3.12'],
    roots: [0, -5, -3, -5, 0, 5, -5, 0],
    bass: '0.0.5..80.5.8.5.', rhythm: [0, 3, 6, 10, 14],
    kick: [0, 6, 8, 11], snare: [4, 12], wood: [3, 10],
  },
  2: {
    title: '紅綠燈的拍子', bpm: 154, tonic: 60, scale: [0, 2, 3, 7, 10], voice: 'pulse',
    bars: ['.33.5-43', '1.31.0-1', '.44.6-54', '3-213.1.',
           '.55.7-65', '4.54.321', '1.324.65', '3-1.0.12'],
    roots: [0, -2, -5, -2, 0, 3, -5, -2],
    bass: '..0...8...5..80.', rhythm: [2, 6, 9, 14],
    kick: [0, 4, 8, 12], snare: [4, 12], wood: [],
  },
  3: {
    title: '廟埕燈火', bpm: 160, tonic: 65, scale: [0, 2, 5, 7, 9], voice: 'reed',
    bars: ['3.35-43.', '2.230-12', '4.46-54.', '3.341-23',
           '5-656.43', '2.352-12', '3.431210', '0--.123.'],
    roots: [0, 0, -5, -2, -5, 0, -2, 0],
    bass: '0..5..8.0..5..8.', rhythm: [0, 3, 6, 8, 11, 14],
    kick: [0, 3, 6, 8, 14], snare: [4, 12], wood: [2, 5, 10, 13, 15],
  },
  4: {
    title: '雨落台灣大道', bpm: 172, tonic: 62, scale: [0, 3, 5, 7, 10], voice: 'glass',
    bars: ['5--.4.32', '.3-2.10.', '4--.3.21', '.2.43-..',
           '6--.5.43', '.4-3.210', '3.21.432', '0---.123'],
    roots: [0, -2, -4, -5, 3, -4, -2, 0],
    bass: '0...0.8...5..0.5', rhythm: [2, 7, 10, 15],
    kick: [0, 7, 10], snare: [4, 12], wood: [],
  },
  5: {
    title: '陣鼓過街', bpm: 168, tonic: 57, scale: [0, 3, 5, 7, 10], voice: 'guitar',
    bars: ['0.330343', '1.441421', '2.552565', '43.2.123',
           '5.775765', '4.664643', '3.432121', '0--.333.'],
    roots: [0, -2, 5, 7, 0, 3, 5, 7],
    bass: '0.00..5.0.00.58.', rhythm: [0, 2, 3, 6, 8, 10, 11, 14],
    kick: [0, 2, 3, 8, 10, 14], snare: [4, 12], wood: [],
  },
  6: {
    title: '城門催陣', bpm: 176, tonic: 62, scale: [0, 2, 3, 5, 7, 8, 10], voice: 'anthem',
    bars: ['0.004-32', '0.025-42', '2.224-67', '6-434.21',
           '0.004-32', '3.335-67', '7-65.432', '4--.1.34',
           '7---6-54', '5--42---', '4-67--64', '3---4-21',
           '7-67-654', '5-45-432', '3-245-64', '7---4.21'],
    roots: [0, -4, 3, -2, 0, -4, 5, 7, 0, -4, 3, -2, 0, -4, 5, 7],
    bass: '0.000.5.0.000.8.', rhythm: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14],
    kick: [0, 2, 3, 6, 8, 10, 11, 14], snare: [4, 12], wood: [],
    // Concert MIDI pitches for the answering brass line over the open guitar chords.
    horns: [[62, 69], [65, 62], [60, 65], [67, 64], [69, 74], [70, 65], [67, 70], [69, 61]],
  },
};

const instruments = {
  pick:   { lead: 'picked', rhythm: 'picked', gate: .84 },
  pulse:  { lead: 'pulseKey', rhythm: 'pulseKey', gate: .71 },
  reed:   { lead: 'festivalReed', rhythm: 'picked', gate: .9 },
  glass:  { lead: 'glassKey', rhythm: 'pulseKey', gate: .89 },
  guitar: { lead: 'overdrive', rhythm: 'overdrive', gate: .77 },
  anthem: { lead: 'overdrive', rhythm: 'overdrive', gate: .94 },
};

export function playRouteStep(track, step, when, bus, note, pitch, hiss) {
  const bar = Math.floor(step / 16) % track.bars.length;
  const slot = step % 16;
  const unit = 60 / track.bpm / 4;
  const root = track.tonic - 24 + track.roots[bar];
  const instrument = instruments[track.voice];
  const horns = track.horns?.[bar - 8];
  const phraseEnd = bar % 4 === 3;
  const tone = (midi, length, volume, options) =>
    note(bus, when, pitch(midi), length * unit, volume, options);

  if (track.kick.includes(slot)) {
    note(bus, when, 148, .14, .31, { wave: 'sine', endHz: 46, attack: .002 });
    hiss(bus, when, .023, .11, 1900);
  }
  const backbeat = track.snare.includes(slot);
  if (backbeat || (phraseEnd && (slot === 14 || slot === 15))) {
    const accent = backbeat ? 1 : .53;
    note(bus, when, 205, .106, .17 * accent, { endHz: 123, attack: .002 });
    hiss(bus, when, .135, .34 * accent, 2450);
  }
  if (slot % 2 === 0 || (track.voice === 'glass' && slot % 4 === 3)) {
    const open = slot === 14 && bar % 2 === 0;
    hiss(bus, when, open ? .13 : .044, slot % 4 === 2 ? .14 : .085, 6800, 'highpass');
  }
  if (slot === 0 && bar % 4 === 0) {
    hiss(bus, when, .48, .21, 4800, 'highpass');
    if (track.voice === 'reed') {
      for (const [hz, volume] of [[274, .12], [412, .07], [723, .04]]) {
        note(bus, when, hz, .54, volume, { wave: 'sine', endHz: hz * .97 });
      }
    }
  }
  if (track.wood.includes(slot)) {
    note(bus, when, 1100, .047, .09, { wave: 'triangle', endHz: 690, attack: .002 });
  }

  const bass = track.bass[slot];
  if (bass !== '.') {
    tone(root + ({ 0: 0, 5: 7, 8: 12 }[bass]), 1.75, .20, { wave: 'driveBass', hold: .48 });
  }
  const strum = horns ? slot === 0 || slot === 8 : track.rhythm.includes(slot);
  if (strum) {
    const length = horns ? 7.5 : 1.32;
    tone(root + 12, length, .105, { wave: instrument.rhythm, hold: .45 });
    tone(root + 19, length * .96, .077, { wave: instrument.rhythm, hold: .43 });
  }
  if (horns && (slot === 0 || slot === 8)) {
    tone(horns[slot / 8], 7.2, .115, { wave: 'brass', attack: .043, hold: .70 });
    tone(root, 4, .12, { wave: 'sine', endHz: pitch(root) * .76 });
  }

  if (slot % 2) return;
  const phrase = track.bars[bar], cell = slot / 2, degree = Number(phrase[cell]);
  if (!Number.isInteger(degree)) return;
  let cells = 1;
  while (phrase[cell + cells] === '-') cells++;
  const scale = track.scale;
  const midi = track.tonic + scale[degree % scale.length] + 12 * Math.floor(degree / scale.length);
  tone(midi + (horns ? 12 : 0), cells * 2 * instrument.gate, .15,
    { wave: instrument.lead, attack: .006, hold: .42 });
}
