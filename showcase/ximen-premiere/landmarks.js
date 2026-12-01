const cream = '#f7dfaf';
const iron = '#2d4c53';
const black = '#213942';
const brick = '#ac5140';
const pool = '#64b1a8';
const red = '#d3624d';
const bulb = '#ffce80';
const honey = '#deb768';

export function buildLandmark(k, id, f) {
  const { part, box, transform: T, pole, print } = k;
  const disc = (fr, c, x, y, z, d, h) => part(fr, 'round', c, x, y, z, d, h, d);
  const lamp = (fr, x, y, z, s = 0.13) => part(fr, 'ball', bulb, x, y, z, s, s, s, 0, 0, 0, true);

  if (id === 'red') {
    const width = 6.45;
    // The hall's axial cross continues behind the octagonal market rotunda.
    for (const [x, z, w, d] of [
      [0, -3.7, 2.85, 4.2],
      [0, -4.5, 5.2, 1.95],
    ]) {
      box(f, brick, x, 1.08, z, w, 2.28, d);
      box(f, '#8b4e43', x, 2.24, z, w + 0.3, 0.19, d + 0.28);
      part(f, 'wedge', '#306e68', x, 2.67, z, (w + 0.36) * 1.414, 0.81, (d + 0.36) * 1.414);
    }
    part(f, 'oct', '#726454', 0, 0.12, 0, width + 0.52, 0.33, width + 0.52);
    part(f, 'oct', brick, 0, 1.49, 0, width, 2.64, width);
    const flatRadius = width * 0.5 * Math.cos(Math.PI / 8);
    const side = width * Math.sin(Math.PI / 8);
    for (let a = 0; a < 8; a++) {
      const face = T(f, 0, 0, 0, (a * Math.PI) / 4);
      print(face, 'redwall', 0, 1.52, flatRadius + 0.016, side - 0.06, 2.43);
      box(face, '#d8aa79', -side * 0.5 + 0.05, 1.52, flatRadius, 0.12, 2.87, 0.13);
      box(face, '#c98963', side * 0.5 - 0.03, 1.52, flatRadius, 0.12, 2.87, 0.13);
      box(face, '#e2bf8c', 0, 2.67, flatRadius + 0.015, side, 0.095, 0.2);
      for (let i = -2; i <= 2; i++)
        box(face, '#d39e76', (i * side) / 5, 2.77, flatRadius + 0.06, 0.13, 0.17, 0.16);
    }
    part(f, 'oct', '#edc897', 0, 2.89, 0, width + 0.2, 0.15, width + 0.2);
    part(f, 'oct', '#35574f', 0, 3.02, 0, width + 0.62, 0.19, width + 0.62);
    part(f, 'cone', '#477e75', 0, 3.99, 0, width + 0.72, 1.94, width + 0.72);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4,
        radius = (width + 0.72) * 0.5;
      pole(f, '#76a292', [Math.sin(a) * radius, 3.06, Math.cos(a) * radius], [0, 4.96, 0], 0.12);
    }
    part(f, 'oct', '#b06c45', 0, 4.73, 0, 0.96, 0.43, 0.96);
    part(f, 'cone', '#416e64', 0, 5.06, 0, 1.29, 0.48, 1.29);
    disc(f, '#d9ae64', 0, 5.38, 0, 0.1, 0.27);
    part(f, 'orb', bulb, 0, 5.54, 0, 0.21, 0.21, 0.21);
    // Carved entrance plaque and a little tiled porte-cochère.
    box(f, '#b5734f', 0, 2.22, flatRadius + 0.14, 1.95, 0.46, 0.2);
    print(f, 'red', 0, 2.23, flatRadius + 0.249, 1.89, 0.4);
    for (const x of [-0.96, 0.96]) {
      box(f, '#d1986b', x, 0.94, flatRadius + 0.51, 0.19, 1.84, 0.2);
      box(f, '#e6be8a', x, 0.15, flatRadius + 0.51, 0.32, 0.29, 0.31);
    }
    box(f, '#46736b', 0, 1.89, flatRadius + 0.39, 2.21, 0.16, 0.89);
    for (let i = 0; i < 3; i++)
      box(f, '#baa98b', 0, 0.045 + i * 0.055, flatRadius + 0.76 - i * 0.15, 2.1, 0.11, 0.42);
    return;
  }

  if (id === 'exit') {
    box(f, '#9eafa0', 0, 0.09, 0, 5.6, 0.28, 3.08);
    box(f, '#35544f', 0, 0.2, 0, 4.4, 0.055, 2.31);
    for (let i = 0; i < 7; i++) box(f, '#8d9c91', 0, 0.24 + i * 0.045, 0.83 - i * 0.22, 3.83, 0.075, 0.22);
    for (const x of [-2.55, 2.55]) {
      for (const z of [-1.22, 1.19]) {
        box(f, pool, x, 1.19, z, 0.17, 2.45, 0.18);
        box(f, cream, x, 0.18, z, 0.31, 0.32, 0.36);
      }
      box(f, '#72aab0', x, 0.62, 0, 0.12, 0.46, 2.55);
      box(f, iron, x, 0.91, 0, 0.14, 0.1, 2.61);
      box(f, cream, x, 2.38, 0, 0.18, 0.13, 2.8);
    }
    for (let i = 0; i < 8; i++) {
      const x = -2.46 + i * 0.71;
      box(f, i % 2 ? '#77b5b1' : '#9dcdc0', x, 2.59, 0, 0.67, 0.13, 3.17, 0, -0.09);
      box(f, cream, x - 0.33, 2.69, 0, 0.06, 0.12, 3.21, 0, -0.09);
    }
    box(f, iron, 0, 2.36, 1.64, 5.98, 0.76, 0.19);
    print(f, 'exit', -0.59, 2.36, 1.75, 4.57, 0.72);
    print(f, 'six', 2.25, 2.36, 1.75, 0.99, 0.72);
    return;
  }

  if (id === 'cinema') {
    box(f, '#425957', 0, 0.13, 0, 6.48, 0.35, 3.62);
    box(f, '#d6ae7e', 0, 1.65, 0, 5.95, 3.15, 3.18);
    box(f, '#42908a', 0, 3.19, 0, 6.12, 0.33, 3.29);
    for (const x of [-2.39, -0.8, 0.8, 2.39]) {
      box(f, '#2e5857', x, 1.05, 1.61, 1.2, 1.77, 0.12);
      box(f, '#d5a873', x, 1.05, 1.7, 0.06, 1.81, 0.08);
      box(f, '#84a99b', x, 1.63, 1.68, 1.13, 0.07, 0.06);
      box(f, '#e4b479', x + 0.48, 1.04, 1.7, 0.07, 0.23, 0.1);
    }
    for (const x of [-3.02, 3.02]) box(f, '#488e83', x, 1.58, 1.55, 0.24, 3.03, 0.39);
    box(f, '#bb5244', 0, 2.35, 2.13, 6.85, 0.17, 1.44);
    box(f, '#efc983', 0, 2.7, 2.15, 6.87, 0.57, 1.4);
    box(f, red, 0, 3.04, 2.15, 7.02, 0.17, 1.54);
    print(f, 'marquee', 0, 2.7, 2.863, 6.61, 0.51);
    for (let i = 0; i < 21; i++) lamp(f, -3.2 + i * 0.32, 3.057, 2.944, 0.105);
    // Rooftop billboard in a riveted steel frame and an exposed rear catwalk.
    for (const x of [-2.54, 2.54]) {
      box(f, iron, x, 4.22, 0.33, 0.15, 2.45, 0.19);
      pole(f, iron, [x, 3.24, -1.31], [x, 5.75, 0.46], 0.1);
    }
    box(f, iron, 0, 5.16, 0.48, 6.22, 3.02, 0.28);
    box(f, cream, 0, 5.16, 0.66, 6.14, 2.97, 0.1);
    print(f, 'poster0', 0, 5.16, 0.73, 5.93, 2.75);
    for (let i = 0; i < 4; i++) {
      const x = -2.57 + i * 1.7;
      pole(f, iron, [x, 6.56, 0.49], [x, 6.76, 1.18], 0.066);
      box(f, '#496d69', x, 6.73, 1.21, 0.3, 0.1, 0.24);
      box(f, bulb, x, 6.658, 1.2, 0.24, 0.047, 0.17);
    }
    // Pylon: stepped streamlining, speed stripes and illuminated stars.
    const blade = T(f, -3.08, 0, 1.09, -0.36);
    box(blade, '#216063', 0, 4.0, 0, 0.85, 6.36, 0.47);
    box(blade, '#e69b60', 0, 4.08, 0.27, 0.64, 6.16, 0.09);
    box(blade, red, 0, 4.0, 0.33, 0.49, 5.94, 0.07);
    for (let i = 0; i < 4; i++) {
      part(blade, 'pyramid', cream, 0, 4.24 + i * 0.57, 0.41, 0.31, 0.32, 0.09, 0, Math.PI * 0.5);
    }
    for (let i = 0; i < 3; i++) box(blade, cream, -0.3 + i * 0.3, 7.05 - i * 0.16, 0, 0.09, 0.92, 0.14);
    return;
  }

  if (id === 'ink') {
    box(f, '#bb7151', 0, 1.4, 0, 4.8, 2.85, 2.7);
    box(f, '#c79871', 0, 2.88, 0, 5.08, 0.2, 2.88);
    print(f, 'mural', -0.79, 1.47, 1.358, 3.12, 2.55);
    box(f, black, 1.61, 1.02, 1.38, 1.05, 1.98, 0.09);
    for (const x of [-1.92, -0.8, 0.32, 1.44]) box(f, black, x, 3.35, 0.2, 0.1, 1.05, 0.13);
    box(f, iron, 0, 3.8, 0.22, 4.73, 1.27, 0.19);
    print(f, 'ink', 0, 3.8, 0.335, 4.63, 1.18);
    // A stack of drying prints at the entrance.
    for (let i = 0; i < 3; i++) {
      const panel = T(f, -1.95 + i * 1.42, 0, 1.85 + (i % 2) * 0.22, (i - 1) * 0.15);
      box(panel, cream, 0, 0.68, 0, 1.19, 1.28, 0.1, 0, -0.15);
      print(panel, 'poster' + ((1 + i) % 3), 0, 0.72, 0.078, 1.07, 1.04, 0, -0.15);
    }
    return;
  }

  if (id === 'sound') {
    box(f, '#82a39c', 0, 1.63, 0, 4.15, 3.32, 2.85);
    box(f, cream, 0, 3.36, 0, 4.36, 0.18, 3.02);
    box(f, black, 0, 1.33, 1.48, 3.51, 2.21, 0.12);
    print(f, 'facade', 0, 1.33, 1.55, 3.43, 2.02);
    box(f, honey, 0, 2.66, 1.6, 4.68, 0.63, 0.45);
    print(f, 'sound', 0, 2.66, 1.841, 4.54, 0.56);
    const record = T(f, 0, 0, 0.72);
    part(record, 'round', black, -0.8, 4.11, 0, 2.55, 0.15, 2.55, 0, Math.PI / 2);
    part(record, 'round', '#78948a', -0.8, 4.11, 0.09, 1.94, 0.04, 1.94, 0, Math.PI / 2);
    part(record, 'round', black, -0.8, 4.11, 0.12, 1.84, 0.05, 1.84, 0, Math.PI / 2);
    part(record, 'round', red, -0.8, 4.11, 0.16, 0.78, 0.04, 0.78, 0, Math.PI / 2);
    for (const x of [-1.67, 1.67]) {
      box(f, iron, x, 0.72, 2.07, 0.64, 1.38, 0.57);
      for (const y of [0.41, 0.94]) part(f, 'round', black, x, y, 2.39, 0.42, 0.09, 0.42, 0, Math.PI / 2);
    }
    return;
  }

  if (id === 'park') {
    // A brick flue and gas-holder steelwork frame the outdoor screen. The
    // same flue's profile reappears on the collector's ticket reverse.
    const factory = T(f, -4.76, 0, -1.83);
    box(factory, '#9d624b', 0, 0.38, 0, 1.04, 0.84, 1.03);
    part(factory, 'oct', '#ae7353', 0, 2.55, 0, 0.64, 4.36, 0.64);
    for (let j = 0; j < 13; j++)
      part(factory, 'oct', j % 4 === 0 ? '#c59264' : '#985e49', 0, 0.64 + j * 0.325, 0, 0.677, 0.055, 0.677);
    part(factory, 'oct', '#825344', 0, 4.78, 0, 0.77, 0.24, 0.77);
    for (const x of [-0.94, 0.94]) {
      pole(factory, '#5b6e68', [x, 0.07, -1.1], [x, 2.6, -1.1], 0.072);
      pole(factory, '#778277', [x, 0.07, -1.1], [-x, 2.6, -1.1], 0.052);
    }
    pole(factory, '#65786e', [-0.94, 2.59, -1.1], [0.94, 2.59, -1.1], 0.092);
    for (const x of [-3.5, 3.5]) {
      box(f, iron, x, 2.62, 0, 0.22, 5.32, 0.22);
      pole(f, '#778780', [x, 4.45, 0], [x, 0.03, -1.51], 0.17);
    }
    box(f, '#273e45', 0, 3.31, 0, 7.55, 3.92, 0.28);
    box(f, cream, 0, 3.31, 0.156, 7.22, 3.6, 0.035);
    print(f, 'poster2', 0, 3.31, 0.19, 7.14, 3.5);
    for (const x of [-3.69, 3.69]) {
      box(f, '#bb714d', x, 0.66, 0.2, 0.43, 1.3, 0.45);
      part(f, 'ball', bulb, x, 1.41, 0.2, 0.34, 0.34, 0.34, 0, 0, 0, true);
    }
    for (let row = 0; row < 2; row++) {
      for (const x of [-2.3, 2.3]) {
        box(f, '#ba8654', x, 0.41, 2.21 + row * 0.9, 2.14, 0.14, 0.41);
        for (const off of [-0.74, 0.74]) box(f, iron, x + off, 0.21, 2.21 + row * 0.9, 0.12, 0.38, 0.25);
      }
    }
    box(f, iron, 0, 0.84, 3.15, 0.56, 0.48, 0.43);
    for (const x of [-0.18, 0.18]) part(f, 'round', black, x, 1.21, 3.15, 0.4, 0.15, 0.4, 0, Math.PI / 2);
    pole(f, iron, [0, 0.64, 3.15], [-0.33, 0.02, 3.4], 0.08);
    pole(f, iron, [0, 0.64, 3.15], [0.33, 0.02, 3.4], 0.08);
    pole(f, iron, [0, 0.64, 3.15], [0, 0.02, 2.85], 0.08);
    return;
  }
}
