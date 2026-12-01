import { Vector3 } from 'three';
const citizenScale = new Vector3(1.28, 1.28, 1.28);
const roofColors = ['#538d83', '#bc7159', '#bca47d', '#668989', '#cf926c', '#859b8a'];
const colors = ['#ce9f7c', '#dfc199', '#93aaa0', '#d79a7d', '#dea876', '#bcbba0', '#7da69c', '#c6856c'];
const shops = ['milk', 'radio', 'book', 'tea', 'tailor', 'film', 'ice', 'noodle'];

export function shophouse(k, f, n, w, d, h) {
  const { box, part, print, pole } = k;
  const cream = '#e4cfaa',
    gray = '#526968',
    ink = '#38525a';
  const z = d / 2;
  const col = colors[n % colors.length];
  const ac = n % 4 === 0;
  const roof = roofColors[n % roofColors.length];
  box(f, '#7d8171', 0, 0.08, 0, w + 0.13, 0.27, d + 0.19);
  box(f, col, 0, h * 0.5, 0, w, h, d);
  box(f, '#a88d72', 0, h - 0.09, 0, w + 0.12, 0.14, d + 0.14);
  box(f, roof, 0, h + 0.05, 0, w + 0.25, 0.14, d + 0.22);
  const trim = n % 2 ? cream : roof;
  const front = z + 0.035;
  const floors = Math.max(1, Math.round((h - 1.09) / 0.75));
  const columns = w > 2.9 ? 3 : 2;
  const cell = (w * 0.82) / columns;
  const pitch = (h - 1.25) / floors;
  for (let l = 0; l < floors; l++) {
    const y = 1.3 + (l + 0.49) * pitch;
    for (let j = 0; j < columns; j++) {
      const x = (j - (columns - 1) / 2) * cell;
      const winH = Math.max(0.29, pitch * 0.58);
      box(f, trim, x, y, front, cell * 0.77, winH + 0.1, 0.085);
      const lampOn = (n + j + l) % 4 === 0;
      part(
        f,
        'box',
        lampOn ? '#ffcb7e' : ink,
        x,
        y + 0.005,
        front + 0.05,
        cell * 0.66,
        winH,
        0.042,
        0,
        0,
        0,
        lampOn
      );
      box(f, gray, x, y, front + 0.08, 0.038, winH, 0.035);
      // Iron window guards and plant ledges on alternate tiers.
      if ((n + l) % 3 === 0) box(f, trim, x, y - winH * 0.49, front + 0.1, cell * 0.84, 0.075, 0.19);
    }
  }
  for (const side of [-1, 1]) {
    const sx = side * (w * 0.5 + 0.029);
    for (let j = 0; j < 2; j++) {
      box(f, ink, sx, h * 0.67, (j - 0.5) * d * 0.43, 0.052, 0.37, d * 0.27);
      if (n % 2 === 0)
        box(f, cream, sx + side * 0.035, h * 0.67 - 0.2, (j - 0.5) * d * 0.43, 0.12, 0.06, d * 0.32);
    }
  }
  // Back lanes have sash windows and narrow balconies above the kitchen.
  for (let j = -1; j <= 1; j++) {
    box(f, ink, j * w * 0.27, h * 0.68, -z - 0.027, w * 0.2, 0.39, 0.061);
    if (n % 3 === 1) box(f, trim, j * w * 0.27, h * 0.68 - 0.215, -z - 0.11, w * 0.26, 0.081, 0.24);
  }
  if (n % 2 === 0) {
    box(f, '#869b86', -w * 0.19, h + 0.17, d * 0.08, w * 0.47, 0.15, d * 0.38);
    for (let i = 0; i < 5; i++)
      box(f, '#afbb9e', (-0.36 + i * 0.092) * w, h + 0.255, d * 0.08, 0.033, 0.029, d * 0.38);
  } else {
    for (const x of [-1, 1]) box(f, roof, x * w * 0.478, h + 0.15, 0, 0.07, 0.18, d);
    box(f, roof, 0, h + 0.15, -z, w, 0.18, 0.08);
  }
  print(f, 'facade', 0, 0.6, front + 0.02, w * 0.86, 0.97);
  for (const x of [-w * 0.47, w * 0.47]) box(f, cream, x, 0.62, front + 0.15, 0.11, 1.22, 0.23);
  if (n % 5 === 1) {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const awningColor = i % 2 ? '#f3d6a1' : roof;
      const x = ((i - (count - 1) / 2) * w) / count;
      box(f, awningColor, x, 1.18, front + 0.31, w / count + 0.004, 0.075, 0.58, 0, 0.2);
      box(f, awningColor, x, 1.076, front + 0.6, w / count + 0.008, 0.16, 0.09);
    }
  } else {
    box(f, roof, 0, 1.2, front + 0.22, w + 0.28, 0.105, 0.58);
  }
  if (n % 2 === 0 || h > 3.4) {
    box(f, gray, 0, 1.42, front + 0.09, w * 0.97, 0.43, 0.14);
    print(f, shops[n % shops.length], 0, 1.42, front + 0.171, w * 0.93, 0.385);
  }
  if (ac) {
    box(f, '#d4cbb0', w * 0.49, h * 0.73, z * 0.42, 0.32, 0.34, 0.51);
    for (let v = -1; v < 2; v++)
      box(f, gray, w * 0.49 + 0.17, h * 0.73 + v * 0.066, z * 0.42, 0.024, 0.032, 0.33);
  }
  if (n % 4 === 0) {
    // Corrugated rooftop shed and stainless water tank.
    box(f, '#899b89', w * 0.15, h + 0.33, -d * 0.16, w * 0.48, 0.63, d * 0.47);
    box(f, roof, w * 0.15, h + 0.68, -d * 0.16, w * 0.55, 0.095, d * 0.53, 0, 0.075);
  } else if (n % 4 === 1 || n % 7 === 0) {
    const tx = -w * 0.21;
    part(f, 'round', '#929f93', tx, h + 0.52, -d * 0.16, 0.66, 0.83, 0.66);
    for (const y of [0.2, 0.53, 0.84]) part(f, 'round', cream, tx, h + y, -d * 0.16, 0.685, 0.036, 0.685);
    part(f, 'dome', '#b4b9a5', tx, h + 0.94, -d * 0.16, 0.68, 0.31, 0.68);
  } else if (n % 3 === 0) {
    box(f, gray, -w * 0.18, h + 0.23, -d * 0.24, 0.51, 0.33, 0.47);
    pole(f, gray, [w * 0.1, h + 0.08, -d * 0.19], [w * 0.1, h + 0.91, -d * 0.19], 0.04);
    for (let i = 0; i < 3; i++)
      box(f, gray, w * 0.1, h + 0.64 + i * 0.11, -d * 0.19, 0.56 - i * 0.1, 0.022, 0.03);
  }
  if (n % 5 === 2 && h > 2.4) {
    box(f, '#446a65', -w * 0.48, h * 0.58, front + 0.43, 0.27, h * 0.56, 0.71);
    print(f, shops[(n + 2) % 8], -w * 0.47, h * 0.58, front + 0.797, 0.25, h * 0.49);
    box(f, '#eaba76', -w * 0.49, h * 0.86, front + 0.44, 0.33, 0.065, 0.77);
  }
}

export function tree(k, f, size, n) {
  const { part, pole } = k;
  pole(f, '#836e51', [0, 0, 0], [0.035, size * 0.64, 0], size * 0.1);
  const pale = ['#84a579', '#8ab59b', '#96b681', '#a9b276'][n % 4];
  const dark = ['#577e68', '#577f77', '#6b956f', '#638769'][n % 4];
  if (n % 4 === 0) {
    // The rounded topiary silhouette contrasts with palm-like acacias.
    part(f, 'orb', dark, 0, size * 0.76, 0, size * 0.75, size * 0.74, size * 0.72);
    part(f, 'orb', pale, -size * 0.11, size * 0.9, size * 0.08, size * 0.49, size * 0.46, size * 0.51);
    return;
  }
  for (let i = 0; i < 3; i++) {
    const a = n + i * 2.18,
      x = Math.sin(a) * size * 0.2,
      z = Math.cos(a) * size * 0.2;
    pole(f, '#81765a', [0, size * 0.37, 0], [x, size * (0.57 + i * 0.07), z], size * 0.062);
    part(
      f,
      'orb',
      i === 2 ? pale : dark,
      x,
      size * (0.63 + i * 0.105),
      z,
      size * (0.55 + i * 0.018),
      size * 0.54,
      size * 0.55,
      n * 0.7 + i
    );
  }
}

export function streetLamp(k, f) {
  const { box, part, pole } = k;
  box(f, '#899386', 0, 0.09, 0, 0.31, 0.19, 0.31);
  pole(f, '#527074', [0, 0.1, 0], [0, 1.9, 0], 0.083);
  pole(f, '#527074', [0, 1.9, 0], [0, 2.18, 0.22], 0.082);
  box(f, '#526f6e', 0, 2.17, 0.33, 0.27, 0.11, 0.42);
  part(f, 'box', '#ffce7e', 0, 2.095, 0.35, 0.21, 0.038, 0.31, 0, 0, 0, true);
}

export function scooter(k, f, n) {
  const { box, part, pole } = k;
  const c = ['#b85e51', '#78a39a', '#cc9e59', '#8997ae'][n % 4];
  for (const z of [-0.36, 0.37])
    part(f, 'round', '#39464a', 0, 0.19, z, 0.34, 0.145, 0.34, 0, 0, Math.PI * 0.5);
  box(f, c, 0, 0.35, -0.18, 0.38, 0.24, 0.5);
  box(f, '#4c5654', 0, 0.53, -0.23, 0.34, 0.11, 0.42);
  box(f, c, 0, 0.44, 0.29, 0.34, 0.58, 0.14, 0, -0.17);
  pole(f, '#797e75', [-0.25, 0.75, 0.39], [0.25, 0.75, 0.39], 0.06);
  box(f, '#f0d29e', 0, 0.68, 0.398, 0.18, 0.13, 0.07);
}

export function citizen(k, frame, variant) {
  const f = frame.clone().scale(citizenScale);
  const { box, part } = k;
  const trousers = ['#475459', '#575c67', '#735848', '#414e52'][variant % 4];
  const clothes = ['#b85744', '#568785', '#c99655', '#6d8190'][variant % 4];
  for (const x of [-0.085, 0.085]) {
    box(f, '#343f43', x, 0.068, 0.042, 0.119, 0.096, 0.198);
    box(f, trousers, x, 0.225, 0, 0.119, 0.3, 0.125);
  }
  box(f, clothes, 0, 0.49, 0, 0.342, 0.331, 0.19);
  for (const x of [-0.202, 0.202]) {
    part(f, 'box', clothes, x, 0.468, 0, 0.092, 0.239, 0.119, 0, 0, x > 0 ? 0.13 : -0.09);
    part(f, 'ball', '#d69f79', x, 0.352, 0, 0.103, 0.12, 0.105);
  }
  part(f, 'ball', '#d8a77d', 0, 0.785, 0.008, 0.292, 0.317, 0.257);
  part(f, 'dome', '#54483c', 0, 0.82, -0.014, 0.318, 0.285, 0.283);
  if (variant % 3 === 0) {
    part(f, 'round', '#c4a772', 0, 0.912, 0, 0.332, 0.094, 0.332);
    box(f, '#c4a772', 0, 0.878, 0.14, 0.241, 0.042, 0.13);
  }
  box(f, '#4a4a46', 0.07, 0.47, 0.116, 0.056, 0.31, 0.025, 0, 0, -0.45);
  box(f, '#8c694e', 0.114, 0.368, 0.12, 0.136, 0.11, 0.056);
}

export function filmLab(k, f) {
  const { box, part, print, pole, transform: T } = k;
  box(f, '#93775e', 0, 0.14, 0, 3.71, 0.4, 2.59);
  box(f, '#ad6250', 0, 1.48, 0, 3.53, 2.82, 2.45);
  for (const x of [-1.78, 1.78]) box(f, '#e8b88b', x, 1.47, 1.22, 0.18, 2.92, 0.19);
  box(f, '#3e6766', 0, 0.89, 1.24, 3.19, 1.5, 0.11);
  for (let j = -1; j <= 1; j++) {
    box(f, '#bc9472', j * 0.96, 0.85, 1.32, 0.078, 1.58, 0.085);
    box(f, '#e5b984', j * 0.96 - 0.33, 0.94, 1.34, 0.11, 0.08, 0.092);
  }
  box(f, '#e8c295', 0, 2.0, 1.54, 3.89, 0.14, 0.83);
  box(f, '#275c63', 0, 2.32, 1.52, 3.89, 0.48, 0.38);
  print(f, 'film', 0, 2.32, 1.72, 3.7, 0.44);
  box(f, '#dfa17a', 0, 2.91, 0, 3.85, 0.18, 2.7);
  box(f, '#508881', 0, 3.02, 0, 3.77, 0.11, 2.61);
  // A roof-mounted optical printer with two oversized metal film spools.
  const machine = T(f, 0, 3.06, 0, -0.48);
  box(machine, '#345d60', 0, 0.62, 0, 2.1, 0.99, 0.71);
  part(machine, 'round', '#d3a06a', 1.18, 0.66, 0, 0.47, 0.42, 0.47, 0, 0, Math.PI / 2);
  part(machine, 'round', '#3c5554', 1.42, 0.66, 0, 0.49, 0.09, 0.49, 0, 0, Math.PI / 2);
  for (const [x, y, r] of [
    [-0.63, 1.62, 0.74],
    [0.79, 1.55, 0.64],
  ]) {
    part(machine, 'round', '#6b6454', x, y, 0, r * 2, 0.32, r * 2, 0, Math.PI / 2);
    for (const face of [-1, 1]) {
      const z = 0.182 * face;
      part(machine, 'round', '#d9b87f', x, y, z, r * 2, 0.07, r * 2, 0, Math.PI / 2);
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        part(
          machine,
          'round',
          '#514e43',
          x + Math.sin(a) * r * 0.6,
          y + Math.cos(a) * r * 0.6,
          z + 0.051 * face,
          r * 0.48,
          0.041,
          r * 0.48,
          0,
          Math.PI / 2
        );
      }
      part(machine, 'round', '#d8a569', x, y, z + 0.072 * face, r * 0.24, 0.075, r * 0.24, 0, Math.PI / 2);
    }
    pole(machine, '#5c645b', [x, 1.09, 0], [x, y, 0], 0.14);
  }
}

export function marketCart(k, f, index) {
  const { box, part, pole } = k;
  const shade = ['#e49155', '#c55f52', '#569d91', '#cfad69'][index % 4];
  for (const x of [-0.5, 0.5]) {
    for (const z of [-0.31, 0.31])
      part(f, 'round', '#545954', x, 0.15, z, 0.22, 0.08, 0.22, 0, 0, Math.PI / 2);
  }
  box(f, '#528b84', 0, 0.43, 0, 1.16, 0.43, 0.76);
  box(f, '#e7cc9d', 0, 0.7, 0, 1.23, 0.1, 0.83);
  pole(f, '#ad916a', [0, 0.72, 0], [0, 1.64, 0], 0.056);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = ((i + 1) * Math.PI) / 4;
    const top = new Vector3(0, 1.83, 0).applyMatrix4(f);
    const p = new Vector3(Math.sin(a) * 0.92, 1.54, Math.cos(a) * 0.92).applyMatrix4(f);
    const q = new Vector3(Math.sin(b) * 0.92, 1.54, Math.cos(b) * 0.92).applyMatrix4(f);
    k.quad(top, p, q, top, i % 2 ? shade : '#e7d3a7');
  }
  for (let i = 0; i < 3; i++) {
    part(f, 'round', ['#cd7953', '#b4705e', '#dab77d'][i], -0.36 + i * 0.34, 0.83, 0.15, 0.21, 0.16, 0.21);
  }
}
