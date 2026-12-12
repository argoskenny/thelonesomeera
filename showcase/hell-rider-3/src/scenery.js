import { Batch, rngFrom, atlasTile } from './scenery-art.js';
import { roadFeatureAt } from './levels.js';
function markings(b, s, edge, base, paint) {
  const d = base - s * 10;
  const left = 0.32,
    right = edge - 0.68;
  const cx = (s * (left + right)) / 2;
  for (const x of [left, right]) b.top(x * s, 0.036, d, 0.12, 4, paint);
  for (const offset of [-2, 2]) b.top(cx, 0.039, d + offset, right - left, 0.2, paint);
  b.top(cx, 0.044, d, s * 1.5, s * 1.65, paint, atlasTile.scooter);
  for (let x = -edge + 0.6; x < edge - 0.3; x += 0.98) b.top(x, 0.042, base - s * 5.25, 0.4, 2.8, paint);
  const tx = s * (edge - 1.3),
    tz = base + s * 8.4;
  for (const dx of [-0.94, 0.94]) b.top(tx + dx, 0.044, tz, 0.1, 1.7, paint);
  for (const dz of [-0.8, 0.8]) b.top(tx, 0.045, tz + dz, 1.98, 0.1, paint);
  // Rotate the marking into the cross street, in the direction of a two-stage left turn.
  const dx = s * 0.66,
    dz = s * 0.36;
  b.quad(
    [tx + dx, 0.046, tz - dz],
    [tx + dx, 0.046, tz + dz],
    [tx - dx, 0.046, tz + dz],
    [tx - dx, 0.046, tz - dz],
    paint,
    atlasTile.direction,
  );
}
function shelter(b, s, edge, z) {
  const x = s * (edge + 1.15);
  b.box(x, 0.68, z, 0.61, 0.14, 2.4, '#91a4a2');
  for (const d of [-1.15, 1.15]) b.box(x, 1.3, z + d, 0.1, 2.61, 0.1, '#798797');
  b.box(x, 2.66, z, 1.55, 0.19, 3.4, '#55a19e');
  b.box(x, 1.75, z - 1.1, 0.62, 0.73, 0.16, '#e7ce99');
  b.box(s * (edge + 0.47), 1.4, z - 2.3, 0.1, 2.8, 0.1, '#878d96');
  b.box(s * (edge + 0.47), 2.68, z - 2.3, 0.54, 0.62, 0.12, '#68beaf');
}

function crossStreet(b, side, edge, intersection, p) {
  const half = intersection ? 6.9 : 2.45;
  const reach = 46;
  for (const flank of [-1, 1]) {
    b.box(side * (edge + reach / 2), 0.055, flank * (half + 0.72), reach, 0.2, 1.44, p.walk);
    b.box(side * (edge + reach / 2), 0.075, flank * (half + 0.1), reach, 0.21, 0.2, p.kerb);
    b.top(side * (edge + reach / 2), 0.017, flank * (half - 0.28), reach, 0.085, p.kerb);
    if (intersection) {
      b.top(side * (edge + reach / 2), 0.025, flank * 0.12, reach, 0.08, p.line);
      for (let d = 8; d < reach; d += 6.8) {
        b.top(side * (edge + d), 0.021, flank * half * 0.51, 2.8, 0.09, p.kerb);
      }
    }
  }
}
export function buildSegment(index, level, theme = level.theme) {
  const b = new Batch();
  const night = theme === 'night' || theme === 'gridlock',
    wet = theme === 'rain';
  const p = {
    walk: night ? '#585158' : wet ? '#868a8b' : '#a79f95',
    kerb: night ? '#665f59' : '#8e8a7c',
    line: night ? '#d09232' : '#faba38',
  };
  const edge = level.roadHalfWidth,
    base = index * 48;
  const feature = roadFeatureAt(base, level);
  const intersection = feature === 'intersection',
    opening = intersection || feature === 'alley';
  if (theme === 'gridlock' && (index % 8 === 1 || index % 8 === 5)) {
    // A transverse elevated road frames the queue. Its piers stand beyond the sidewalk.
    const z = 0;
    b.box(0, 7.15, z, 76, 0.55, 6.3, '#686675');
    for (const flank of [-1, 1]) {
      b.box(0, 7.72, z + flank * 3.04, 76, 0.7, 0.28, '#8a828d');
      b.box(0, 6.58, z + flank * 2.0, 76, 0.76, 0.48, '#534c60');
      const x = flank * (edge + 3.3);
      // At a junction the pier belongs further along the cross street, beside its footway.
      const pierZ = opening ? z + 9.7 : z;
      b.box(x, 3.18, pierZ, 1.12, 6.36, 1.02, '#7d747c');
      if (opening) b.box(x, 6.54, z + 4.5, 1.38, 0.75, 11.4, '#716a76');
    }
    // Ribbed parapet, expansion joints, edge conduit and soffit lighting.
    for (let k = -6; k <= 6; k++) {
      const x = k * 3.7;
      b.front(x, 7.715, -3.19, 3.7, 0.69, '#958f95', atlasTile.concrete);
      b.front(x, 7.15, -3.161, 3.7, 0.55, '#6e6771', atlasTile.concrete);
      b.box(x, 6.95, -3.25, 0.071, 0.28, 0.22, '#504e57');
      b.box(x, 6.31, -2.27, 1.14, 0.094, 0.19, '#ffc483');
      b.box(x, 8.28, -3.04, 0.084, 0.5, 0.072, '#555966');
    }
    b.box(0, 8.52, -3.04, 48, 0.073, 0.081, '#73757b');
    b.box(0, 7.03, -3.29, 48, 0.1, 0.1, '#363643');
    b.box(0, 6.85, -3.26, 48, 0.065, 0.065, '#46444d');
    b.box(edge * 0.4, 6.2, z - 3.2, 5.3, 1.25, 0.36, '#343440');
    b.front(edge * 0.4, 6.2, z - 3.39, 5.1, 1.1, '#ffffff', atlasTile.congestion);
  }

  const paint = night ? '#a19889' : wet ? '#b6bab8' : '#dfdacf';
  const roadW = edge * 2 + 3;
  const surfaceRandom = rngFrom(index * 1753 + (level?.id || 0) * 51 + 42);
  const metal = night ? '#aaa1aa' : theme === 'rain' ? '#ccd4d6' : '#e1d7cc';
  if (intersection && ['rush', 'hell', 'gridlock'].includes(theme))
    b.top(0, 0.023, 0, Math.min(13, roadW - 4), 7.1, p.line, atlasTile.boxJunction);
  const dividers = theme === 'gridlock' ? [0.405, 0.715] : [0.49];
  for (const s of [-1, 1]) {
    if (opening) {
      crossStreet(b, s, edge, intersection, p);
    }
    const gap = intersection ? 7.4 : feature === 'alley' ? 2.65 : 0;
    const lengths = gap
      ? [
          [-24, -gap],
          [gap, 24],
        ]
      : [[-24, 24]];
    const busBay = feature === 'stop' && s === 1;
    const parking = !opening && feature === 'street' && (index + s) % 3 !== 0;
    for (const [u, v] of lengths) {
      b.box(s * (edge + 2.25), 0.06, (u + v) / 2, 4.5, 0.22, v - u, p.walk);
      for (let a = u; a < v; a += 5) {
        const l = Math.min(5, v - a);
        b.top(s * (edge + 2), 0.174, a + l / 2, s * 3.92, l, p.walk, atlasTile.tile);
      }
      b.box(s * (edge + 0.095), 0.075, (u + v) / 2, 0.2, 0.24, v - u, p.kerb);
      if (!parking && !busBay) {
        const curbPaint = feature === 'works' ? '#d2a14a' : night ? '#a64650' : '#c24f4b';
        b.box(s * (edge + 0.082), 0.15, (u + v) / 2, 0.21, 0.1, v - u, curbPaint);
      }
      b.top(s * (edge - 0.26), 0.006, (u + v) / 2, 0.53, v - u, night ? '#544f59' : '#837f79');
      for (let d = u + 2.3 + surfaceRandom() * 2; d < v - 0.8; d += 8 + surfaceRandom() * 5) {
        b.top(s * (edge - 0.28), 0.015, d, 0.5, 0.83, metal, atlasTile.stormGrate);
      }
      b.top(s * (edge - 0.54), 0.017, (u + v) / 2, 0.09, v - u, paint);
    }
    // Utility lids follow a service alignment in the carriageway; inlets follow the curb.
    for (const end of [-1, 1]) {
      const z = end * (15.2 + surfaceRandom() * 5.6);
      const round = surfaceRandom() < 0.58;
      const x = s * edge * (end === 1 ? 0.64 : 0.37);

      b.top(
        x,
        0.015,
        z,
        round ? 0.96 : 0.78,
        round ? 0.96 : 1.06,
        metal,
        round ? atlasTile.roundCover : atlasTile.squareCover,
      );
    }
    if (busBay) {
      shelter(b, s, edge, 0);
      const outer = edge - 0.54,
        inner = outer - 2.45;
      b.top(inner, 0.023, 0, 0.12, 18.1, paint);
      for (const z of [-9, 9]) b.top((inner + outer) / 2, 0.024, z, outer - inner, 0.12, paint);
      b.top((inner + outer) / 2, 0.025, 0, 0.94, 6.5, paint, atlasTile.busBay);
    }
    if (intersection) {
      const signalZ = s * 8;
      b.box(s * (edge + 0.32), 2.62, signalZ, 0.15, 5.25, 0.15, '#72838a');
      b.box(s * (edge - 1.66), 5.2, signalZ, 4.08, 0.14, 0.16, '#84909a');
      b.box(s * (edge - 3.05), 4.95, signalZ, 1.5, 0.57, 0.37, '#28313c');
      for (const k of [-1, 0, 1])
        b.box(s * (edge - 3.05) + k * 0.45, 5.095, signalZ - 0.235, 0.31, 0.035, 0.16, '#141b20');
      b.box(s * (edge - 1.13), 4.91, signalZ, 2.0, 0.8, 0.1, '#344844');
      b.front(
        s * (edge - 1.13),
        4.91,
        signalZ - 0.067,
        1.98,
        0.77,
        '#ffffff',
        10 + ((index + level.id + (s > 0 ? 2 : 0)) % 6),
      );
      markings(b, s, edge, 0, paint);
    }
    utilities(b, s, edge, index, night);
    for (let d = -22; d < 24; d += 6.25) {
      if (opening && Math.abs(d) < (intersection ? 14 : 5)) continue;
      for (const divider of dividers) b.top(s * edge * divider, 0.02, d, 0.1, 2.65, paint);
      if (parking && Math.abs(d) > 11) {
        b.top(s * (edge - 1.48), 0.018, d, 1.86, 0.07, paint);
        b.top(s * (edge - 2.41), 0.018, d - 0.4, 0.07, 0.86, paint);
      }
    }
    if (feature === 'alley' || feature === 'works' || (theme === 'morning' && index === 0))
      b.top(s * edge * 0.72, 0.03, -s * (opening ? 13 : 8), s * 1.32, s * 2.85, paint, atlasTile.slow);
    if (intersection || feature === 'street')
      b.top(s * edge * 0.25, 0.029, -19 * s, s * 0.88, s * 3.2, paint, atlasTile.direction);
  }
  for (const s of [-1, 1]) {
    if (intersection) {
      for (const k of [-1, 1]) b.top(s * 0.14, 0.021, 16.4 * k, 0.095, 15.2, p.line);
    } else b.top(s * 0.14, 0.021, 0, 0.095, 48, p.line);
  }

  return b.geometry();
}

function utilities(b, side, edge, index, night) {
  const x = (edge + 0.48) * side;
  for (const z of [-12, 12]) {
    const lamp = z === side * 12;
    const tint = night ? '#39414c' : '#70787a';
    b.box(x, 3.88, z, 0.16, 7.76, 0.16, tint);
    b.box(x, 0.72, z, 0.21, 1.44, 0.2, '#202527');
    for (let i = 0; i < 5; i++) {
      const y = 0.07 + 0.28 * i;
      b.quad(
        [x - 0.108, y, z - 0.104],
        [x + 0.108, y + 0.12, z - 0.104],
        [x + 0.108, y + 0.24, z - 0.104],
        [x - 0.108, y + 0.12, z - 0.104],
        '#f4be2d',
      );
      const sx = x - 0.108 * side;
      b.quad(
        [sx, y + 0.12, z - 0.101],
        [sx, y, z + 0.101],
        [sx, y + 0.12, z + 0.101],
        [sx, y + 0.24, z - 0.101],
        '#e3a51b',
      );
    }
    b.box(x, 6.58, z, 1.1, 0.09, 0.12, tint);
    for (const k of [-1, 0, 1]) b.box(x + 0.42 * k, 6.7, z, 0.065, 0.24, 0.08, '#566059');
    if (lamp) {
      b.box(x - 0.92 * side, 7.62, z, 2.1, 0.073, 0.075, tint);
      b.box(x - 2 * side, 7.64, z, 0.84, 0.14, 0.34, '#59616b');
      b.box(x - 2 * side, 7.56, z, 0.76, 0.035, 0.265, night ? '#fff7d5' : '#c4c2b9');
    } else if (index % 2 === 0) {
      b.box(x + 0.24 * side, 4.9, z, 0.49, 1.04, 0.58, '#7c8280');
      for (const y of [4.48, 4.91, 5.32]) b.box(x + 0.24 * side, y, z, 0.52, 0.031, 0.6, '#4f5555');
    }
  }
  // The lines meet the neighbouring module at the lowest point of the span.
  for (let k = -1; k <= 1; k++) {
    const xx = x + 0.42 * k;
    const ht = (z) => 6.8 - (0.67 + 0.14 * k) * Math.cos((z * Math.PI) / 24) ** 2;
    for (let z = -24; z < 24; z += 2) {
      const y = ht(z),
        y1 = ht(z + 2);
      b.quad([xx, y, z], [xx, y1, z + 2], [xx, y1 + 0.022, z + 2], [xx, y + 0.022, z], '#202126');
      b.quad([xx, y, z], [xx, y1, z + 2], [xx + 0.023, y1, z + 2], [xx + 0.023, y, z], '#202126');
    }
  }
}
