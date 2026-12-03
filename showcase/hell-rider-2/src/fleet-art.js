import { sidewalkById } from './sidewalk.js';
// Each recipe combines a chassis, cab/frame and a functional body or carried object.
// Draw operations append static triangles to the same batched geometry as the base models.
import { vehicleLabelTile } from './scenery-art.js';

const rubber = '#29323e',
  steel = '#a9b8b8',
  glass = '#81b1bc',
  amber = '#f1bd58',
  ivory = '#eee4cc',
  red = '#e5505b';
export const paints = ['#c7d9cb', '#65a8ad', '#c28574', '#b6bacc', '#aaa7a0', '#628db0', '#d9b875', '#958aa5'];
function bar(b, x, y, z, dx, dy, dz, gauge, col) {
  const count = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.14));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    b.box(
      x + t * dx,
      y + t * dy,
      z + t * dz,
      Math.abs(dx) / count + gauge,
      Math.abs(dy) / count + gauge,
      Math.abs(dz) / count + gauge,
      col,
    );
  }
}
function basket(b, x, y, z, w, h, l, col) {
  b.box(x, y + 0.025, z, w, 0.05, l, col);
  for (const s of [-1, 1]) {
    b.box(x + s * w * 0.46, y + h, z, 0.035, 0.045, l, col);
    b.box(x, y + h, z + s * l * 0.46, w, 0.045, 0.035, col);
    b.box(x, y + h * 0.44, z + s * l * 0.46, w, 0.034, 0.035, col);
    for (const d of [-1, 0, 1])
      b.box(x + s * w * 0.46, y + h * 0.5, z + d * l * 0.46, 0.04, h, 0.04, col);
  }
}
function trunk(b, x, y, z, w, h, l, c) {
  b.box(x, y + h * 0.5, z, w, h, l, c);
  b.box(x, y + h, z, w * 1.035, 0.045, l * 1.03, ivory);
  b.box(x, y + h * 0.76, z - l * 0.51, w * 0.23, 0.072, 0.023, steel);
}
function windows(b, w, bottom, z, length, height, n, col, body) {
  for (const s of [-1, 1]) {
    b.box(s * w * 0.5, bottom + height / 2, z, 0.025, height, length, rubber);
    for (let k = 0; k < n; k++) {
      const pos = z - length / 2 + ((k + 0.5) * length) / n;
      b.box(
        s * w * 0.514,
        bottom + height * 0.51,
        pos,
        0.026,
        height * 0.85,
        length / n - 0.06,
        k % 3 ? glass : col,
      );
    }
    b.box(s * w * 0.515, bottom - 0.04, z, 0.024, 0.06, length, body);
  }
}
const profiles = {
  hatch: [0.61, 0.82, 0.69, -0.1, 0.02],
  estate: [0.74, 0.84, 0.71, -0.09, 0.04],
  fastback: [0.68, 0.8, 0.57, -0.05, 0.14],
  notch: [0.51, 0.84, 0.58, -0.04, 0.04],
  micro: [0.7, 0.85, 0.85, -0.03, 0.06],
  mpv: [0.79, 0.89, 0.96, -0.055, 0.02],
  utility: [0.7, 0.9, 0.88, -0.07, 0.025],
  lift: [0.65, 0.83, 0.68, -0.06, 0.09],
  panel: [0.81, 0.93, 1.03, -0.045, 0.04],
};
function carCab(b, m, body) {
  const w = m.width,
    l = m.length,
    [span, top, high, offset, rake] = profiles[m.frame];
  const z = l * offset,
    roofY = 0.86 + high;
  b.box(0, 0.86, 0, w * 0.96, 0.18, l * 0.97, body);
  const bottomY = 0.95,
    glassTop = roofY - 0.055,
    cowlZ = z + l * span * 0.52,
    trunkZ = z - l * span * 0.52;
  const frontInset = {
    fastback: 0.28,
    lift: 0.26,
    micro: 0.17,
    estate: 0.17,
    notch: 0.18,
    utility: 0.1,
    mpv: 0.09,
    panel: 0.08,
    hatch: 0.19,
  }[m.frame];
  const rearInset = {
    fastback: 0.27,
    lift: 0.22,
    micro: 0.1,
    estate: 0.04,
    notch: 0.19,
    utility: 0.04,
    mpv: 0.04,
    panel: 0.035,
    hatch: 0.07,
  }[m.frame];
  const roofFront = cowlZ - l * span * frontInset,
    roofRear = trunkZ + l * span * rearInset;
  const sillW = w * 0.463,
    roofW = w * top * 0.5;
  b.quad(
    [-sillW, bottomY, cowlZ],
    [sillW, bottomY, cowlZ],
    [roofW, glassTop, roofFront],
    [-roofW, glassTop, roofFront],
    glass,
    0,
    0.91,
  );
  b.quad(
    [sillW, bottomY, trunkZ],
    [-sillW, bottomY, trunkZ],
    [-roofW, glassTop, roofRear],
    [roofW, glassTop, roofRear],
    '#678e9b',
  );
  b.box(
    0,
    roofY,
    (roofFront + roofRear) / 2,
    roofW * 2 + 0.035,
    0.12,
    roofFront - roofRear + 0.06,
    body,
  );
  for (const side of [-1, 1]) {
    b.quad(
      [side * sillW, bottomY, trunkZ],
      [side * sillW, bottomY, cowlZ],
      [side * roofW, glassTop, roofFront],
      [side * roofW, glassTop, roofRear],
      m.frame === 'panel' ? body : '#6797a4',
      0,
      0.88,
    );
    for (const [sill, roof] of [
      [trunkZ, roofRear],
      [cowlZ, roofFront],
      [(trunkZ + cowlZ) / 2, (roofRear + roofFront) / 2],
    ]) {
      b.quad(
        [side * (sillW + 0.012), bottomY, sill - 0.028],
        [side * (sillW + 0.012), bottomY, sill + 0.028],
        [side * (roofW + 0.012), glassTop, roof + 0.032],
        [side * (roofW + 0.012), glassTop, roof - 0.032],
        body,
      );
    }
    if (m.frame === 'estate' || m.frame === 'mpv' || m.frame === 'utility') {
      const edge = trunkZ + l * span * 0.24;
      b.box(side * sillW * 0.977, 1.19, edge, 0.04, 0.41, 0.061, rubber);
    }
    b.box(side * w * 0.482, 1.08, z + l * span * 0.34, 0.16, 0.1, 0.15, body);
    b.box(side * w * 0.486, 0.9, z - 0.14, 0.03, 0.034, l * 0.33, steel);
  }
  b.box(0, 0.918, cowlZ + 0.07, w * 0.81, 0.06, Math.max(0.12, l * 0.5 - cowlZ - 0.09), body);
  b.box(0, 0.923, trunkZ - 0.04, w * 0.79, 0.04, Math.max(0.12, l * 0.49 + trunkZ - 0.09), body);
  return roofY;
}
function passengerKit(b, m, y, body) {
  const w = m.width,
    l = m.length;
  if (m.type === 'taxi') {
    b.box(0, y + 0.09, -0.03, 0.53, 0.16, 0.26, ivory);
    b.front(0, y + 0.1, -0.168, 0.36, 0.12, amber);
    for (const s of [-1, 1]) b.box(s * w * 0.505, 0.73, 0, 0.014, 0.09, l * 0.46, '#865d46');
  }
  switch (m.kit) {
    case 'short':
      b.box(0, y + 0.01, -l * 0.34, w * 0.75, 0.12, 0.22, body);
      break;
    case 'rails':
    case 'roofbox':
      for (const s of [-1, 1]) b.box(s * w * 0.32, y + 0.07, -l * 0.07, 0.055, 0.095, l * 0.51, steel);
      if (m.kit === 'roofbox') {
        b.box(0, y + 0.2, -0.18, w * 0.52, 0.23, l * 0.46, rubber);
        b.box(0, y + 0.34, -0.18, w * 0.46, 0.09, l * 0.39, ivory);
      }
      break;
    case 'spoiler':
    case 'steps':
      for (const s of [-1, 1]) b.box(s * w * 0.29, 1, -l * 0.4, 0.055, 0.22, 0.08, rubber);
      b.box(0, 1.11, -l * 0.4, w * 0.87, 0.065, 0.2, body);
      if (m.kit === 'steps')
        for (const s of [-1, 1]) b.box(s * w * 0.51, 0.45, -0.12, 0.11, 0.09, l * 0.59, steel);
      break;
    case 'chrome':
      b.box(0, 0.81, l * 0.503, w * 0.52, 0.19, 0.045, steel);
      for (let i = -2; i <= 2; i++) b.box(i * 0.12, 0.81, l * 0.515, 0.037, 0.15, 0.025, rubber);
      break;
    case 'charge':
      b.box(0, 0.77, l * 0.506, w * 0.64, 0.095, 0.035, '#a0ede4');
      b.box(-w * 0.48, 1.02, -0.38, 0.06, 0.19, 0.18, steel);
      break;
    case 'sliding':
    case 'bakery':
    case 'ladder':
      for (const s of [-1, 1]) {
        b.box(s * w * 0.49, 1.14, -l * 0.1, 0.04, 0.047, l * 0.38, steel);
        if (m.frame === 'panel') b.box(s * w * 0.46, 1.34, -l * 0.16, 0.12, 0.46, l * 0.48, body);
      }
      if (m.kit === 'ladder') {
        for (const s of [-1, 1]) b.box(s * 0.26, y + 0.13, -0.12, 0.053, 0.073, l * 0.75, steel);
        for (let i = 0; i < 9; i++) b.box(0, y + 0.12, (i - 4) * l * 0.077, 0.55, 0.045, 0.053, steel);
      } else if (m.kit === 'bakery') {
        for (const s of [-1, 1])
          b.side(-s, s * w * 0.53, 1.34, -l * 0.18, l * 0.26, 0.3, ivory, vehicleLabelTile(0, 1));
      }
      break;
    case 'spare':
      b.box(0, 1.13, -l * 0.49, 0.6, 0.58, 0.23, rubber);
      b.box(0, 1.13, -l * 0.53, 0.43, 0.39, 0.1, steel);
      break;
    case 'taximeter':
      b.box(0, y + 0.06, -l * 0.23, w * 0.71, 0.075, 0.37, rubber);
      break;
    case 'ramp':
      b.box(0, 0.52, -l * 0.485, w * 0.76, 0.53, 0.12, '#849396');
      for (let i = 0; i < 3; i++) b.box(0, 0.37 + i * 0.105, -l * 0.506, w * 0.69, 0.021, 0.02, ivory);
      break;
    case 'fin':
      b.box(0, y + 0.09, -l * 0.25, 0.06, 0.15, 0.2, body);
      break;
  }
}
function busBody(b, m, body) {
  const w = m.width,
    l = m.length,
    coach = m.frame === 'coach',
    shuttle = m.frame === 'shuttle',
    base = coach ? 1.29 : 0.99,
    top = coach ? 2.81 : shuttle ? 2.23 : 2.51;
  b.box(0, (0.76 + top) * 0.5, 0, w * 0.96, top - 0.76, l * 0.96, body);
  windows(
    b,
    w * 0.96,
    base,
    -l * 0.035,
    l * 0.86,
    top - base - 0.3,
    shuttle ? 5 : coach ? 7 : 8,
    '#577f91',
    ivory,
  );
  for (const end of [-1, 1]) b.box(0, base + 0.44, end * l * 0.48, w * 0.83, 0.79, 0.035, glass);
  b.box(0, top - 0.14, l * 0.482, w * 0.74, 0.19, 0.039, rubber);
  b.front(0, top - 0.14, -l * 0.485, w * 0.64, 0.16, amber, vehicleLabelTile(m.paint % 6, 1));
  b.box(0, top, 0, w * 0.92, 0.12, l * 0.95, ivory);
  for (const d of shuttle ? [0.32] : [0.35, -0.16]) {
    b.box(w * 0.49, 1.39, d * l, 0.032, 1.24, 0.7, rubber);
    for (const k of [-1, 1]) b.box(w * 0.5, 1.51, d * l + k * 0.17, 0.025, 0.83, 0.26, glass);
  }
  switch (m.kit) {
    case 'lowfloor':
      b.box(0, top + 0.13, -l * 0.22, w * 0.61, 0.19, l * 0.22, steel);
      b.box(w * 0.48, 0.5, l * 0.34, 0.06, 0.14, 0.67, amber);
      break;
    case 'battery':
      for (const z of [-0.28, 0, 0.26]) b.box(0, top + 0.18, l * z, w * 0.69, 0.3, l * 0.21, '#b1bbb2');
      break;
    case 'shuttle':
      b.box(0, 1.98, l * 0.385, w * 0.88, 0.17, l * 0.14, body);
      break;
    case 'luggage':
      for (let i = -1; i <= 2; i++)
        for (const s of [-1, 1])
          b.box(s * w * 0.49, 0.94, l * i * 0.16 - l * 0.08, 0.035, 0.34, l * 0.145, '#a3b3bd');
      break;
  }
}
function truckBody(b, m, body) {
  const w = m.width,
    l = m.length,
    z = -l * 0.14,
    span = l * 0.66,
    y = 0.89;
  b.box(0, y + 0.48, l * 0.328, w * 0.95, 0.97, l * 0.29, body);
  b.box(0, y + 0.78, l * 0.339, w * 0.88, 0.54, l * 0.24, glass);
  b.box(0, y + 1.1, l * 0.327, w * 0.94, 0.12, l * 0.285, body);
  b.box(0, y + 0.752, l * 0.476, w * 0.83, 0.4, 0.03, glass);
  b.box(0, y + 0.54, l * 0.483, w * 0.58, 0.032, 0.035, rubber);
  for (const side of [-1, 1]) {
    b.box(side * w * 0.48, y + 0.76, l * 0.342, 0.025, 0.36, l * 0.21, glass);
    b.box(side * w * 0.485, y + 0.52, l * 0.277, 0.025, 0.036, 0.15, steel);
  }
  b.box(0, y + 0.23, l * 0.48, w * 0.45, 0.14, 0.052, rubber);
  b.box(0, y, z, w * 0.97, 0.13, span, steel);
  for (const s of [-1, 1]) b.box(s * w * 0.51, 1.58, l * 0.371, 0.12, 0.19, 0.1, rubber);
  const rails = (h, color) => {
    for (const s of [-1, 1]) b.box(s * w * 0.459, y + h * 0.5, z, 0.08, h, span, color);
    for (const d of [-1, 1]) b.box(0, y + h * 0.5, z + d * span * 0.48, w * 0.94, h, 0.08, color);
  };
  switch (m.kit) {
    case 'dropside':
      rails(0.42, body);
      for (let i = -2; i <= 2; i++)
        for (const s of [-1, 1])
          b.box(s * w * 0.484, y + 0.22, z + i * span * 0.18, 0.04, 0.39, 0.045, steel);
      break;
    case 'produce':
      rails(0.24, body);
      for (let i = 0; i < 3; i++)
        for (const side of [-1, 1]) {
          const zz = z + (i - 1) * span * 0.27,
            xx = side * w * 0.21;
          basket(b, xx, y + 0.07, zz, w * 0.39, 0.38, span * 0.24, '#6e9f77');
          b.box(xx, y + 0.43, zz, w * 0.31, 0.16, span * 0.18, i % 2 ? '#91b16a' : '#dc9c50');
        }
      break;
    case 'bottles':
      rails(0.27, body);
      for (let i = -1; i <= 1; i++)
        for (const side of [-1, 1]) {
          const x = side * w * 0.21,
            zz = z + i * span * 0.28;
          b.box(x, y + 0.42, zz, 0.41, 0.75, 0.39, '#b2b5ac');
          b.box(x, y + 0.84, zz, 0.3, 0.12, 0.27, steel);
          b.box(x, y + 0.95, zz, 0.17, 0.11, 0.15, rubber);
        }
      break;
    case 'cooler':
    case 'freezer':
    case 'liftgate':
      trunk(b, 0, y, z, w * 0.95, m.type === 'truck' ? 1.65 : 1.28, span, ivory);
      if (m.kit === 'liftgate') {
        b.box(0, y + 0.56, z - span * 0.51, w * 0.85, 1.19, 0.1, '#9ba7a7');
        for (const s of [-1, 1])
          b.box(s * w * 0.41, y + 0.58, z - span * 0.53, 0.083, 1.29, 0.05, rubber);
      } else {
        b.box(0, y + (m.type === 'truck' ? 1.79 : 1.4), z + span * 0.34, w * 0.66, 0.24, 0.38, steel);
        for (let i = -2; i <= 2; i++)
          b.box(
            i * 0.14,
            y + (m.type === 'truck' ? 1.8 : 1.41),
            z + span * 0.34 + 0.2,
            0.055,
            0.15,
            0.024,
            rubber,
          );
      }
      for (const s of [-1, 1]) {
        b.box(
          s * w * 0.482,
          y + 0.76,
          z,
          0.025,
          0.13,
          span * 0.9,
          m.kit === 'liftgate' ? '#bf7956' : '#74adb1',
        );
        b.box(s * w * 0.484, y + 0.28, z, 0.026, 0.043, span * 0.96, amber);
      }
      break;
    case 'canvas':
      rails(0.32, body);
      for (const s of [-1, 1])
        for (const d of [-1, 0, 1])
          b.box(s * w * 0.43, y + 0.58, z + d * span * 0.43, 0.042, 1.12, 0.042, steel);
      b.box(0, y + 1.13, z, w * 0.93, 0.12, span * 0.93, '#638577');
      b.box(0, y + 1.2, z, w * 0.64, 0.07, span * 0.93, '#8d9d81');
      break;
    case 'tipper':
      rails(0.77, '#ba9350');
      for (const s of [-1, 1])
        for (const k of [-2, -1, 0, 1, 2])
          b.box(s * w * 0.485, y + 0.42, z + k * span * 0.18, 0.06, 0.73, 0.09, '#855f43');
      b.box(0, y + 0.86, z + span * 0.44, w * 0.93, 0.3, 0.24, amber);
      break;
    case 'tank':
    case 'mixer': {
      const mixer = m.kit === 'mixer';
      for (let k = 0; k < 6; k++) {
        const f = k / 5,
          r = mixer ? 1 - Math.abs(f - 0.53) * 0.83 : 0.98;
        const zz = z + (f - 0.5) * span * 0.8,
          cy = y + (mixer ? 0.7 + f * 0.27 : 0.73);
        b.box(0, cy, zz, w * 0.86 * r, 0.8 * r, span * 0.18, mixer && k % 3 === 0 ? amber : ivory);
        b.box(0, cy, zz, w * 0.65 * r, 1.26 * r, span * 0.18, mixer && k % 3 === 0 ? amber : ivory);
      }
      if (mixer) b.box(0.28, y + 0.24, z - span * 0.48, 0.34, 0.19, 0.61, steel);
      else b.box(0, y + 1.52, z, 0.43, 0.1, 0.44, rubber);
      break;
    }
    case 'cage':
      rails(0.31, body);
      for (const s of [-1, 1]) {
        for (let i = -3; i <= 3; i++)
          b.box(s * w * 0.45, y + 0.78, z + i * span * 0.15, 0.057, 1.54, 0.057, steel);
        for (let i = 1; i <= 3; i++)
          b.box(s * w * 0.45, y + i * 0.49, z, 0.06, 0.048, span * 0.94, steel);
      }
      b.box(0, y + 0.4, z, w * 0.68, 0.75, span * 0.62, '#b89769');
      break;
    case 'sweeper':
      trunk(b, 0, y, z + span * 0.09, w * 0.89, 1.21, span * 0.7, '#a1b99e');
      for (const side of [-1, 1]) {
        b.box(side * w * 0.42, 0.29, z + span * 0.36, 0.52, 0.13, 0.52, rubber);
        b.box(side * w * 0.42, 0.4, z + span * 0.36, 0.34, 0.095, 0.35, amber);
      }
      break;
  }
}
export function drawMotorVehicle(b, m, wheel) {
  const w = m.width,
    l = m.length,
    body = m.type === 'taxi' ? '#efb044' : m.kit === 'dropside' ? '#4d81b6' : paints[m.paint],
    heavy = ['truck', 'bus'].includes(m.type),
    r = heavy ? 0.395 : m.type === 'van' ? 0.32 : 0.29;
  for (const side of [-1, 1])
    for (const d of [-1, 1]) wheel(b, side * (w * 0.5 - 0.12), d * l * 0.31, r, 0.22);
  if (heavy && l > 7)
    for (const s of [-1, 1]) wheel(b, s * (w * 0.5 - 0.12), -l * 0.31 + r * 2.1, r, 0.22);
  b.box(0, 0.4, 0, w * 0.84, 0.22, l * 0.94, rubber);
  b.box(0, 0.66, 0, w, 0.34, l, body);
  for (const s of [-1, 1]) b.box(s * w * 0.47, 0.476, 0, w * 0.065, 0.17, l * 0.45, body);
  for (const d of [-1, 1]) b.box(0, 0.475, d * l * 0.455, w * 0.94, 0.16, l * 0.092, steel);
  b.box(0, 0.62, l * 0.501, w * 0.34, 0.12, 0.036, rubber);
  if (m.frame === 'cabover') truckBody(b, m, body);
  else if (m.type === 'bus') busBody(b, m, body);
  else passengerKit(b, m, carCab(b, m, body), body);
  for (const side of [-1, 1])
    for (const d of [-1, 1])
      b.box(side * w * 0.36, 0.75, d * l * 0.502, w * 0.175, 0.14, 0.033, d > 0 ? '#ffebbd' : red);
  b.box(0, 0.5, -l * 0.504, 0.37, 0.135, 0.034, ivory);
}

const motoFrames = {
  // wheel radius, front axle fraction, rear axle fraction, body style
  retro: [0.245, 0.33, -0.32, 'step'],
  compact: [0.235, 0.33, -0.33, 'step'],
  electric: [0.245, 0.32, -0.33, 'cell'],
  maxi: [0.3, 0.34, -0.33, 'shield'],
  tour: [0.275, 0.33, -0.32, 'shield'],
  cub: [0.3, 0.33, -0.33, 'underbone'],
  standard: [0.302, 0.34, -0.31, 'tank'],
  trail: [0.338, 0.34, -0.32, 'high'],
  sport: [0.3, 0.34, -0.32, 'sports'],
  cruiser: [0.3, 0.35, -0.32, 'low'],
};
function seatedRider(b, x, y, z, lean, i, motor, helmet) {
  const jacket = ['#497f82', '#bd705e', '#7089a4', '#aa8094', '#829163', '#d0aa6e'][i % 6];
  const skin = ['#d09b79', '#b68467', '#c79677', '#dcac85'][i % 4],
    pants = '#425065';
  b.box(x, y, z, 0.31, 0.17, 0.24, pants);
  b.box(x, y + 0.26, z + lean * 0.45, 0.36, 0.43, 0.255, jacket);
  b.box(x, y + 0.44, z + lean, 0.415, 0.19, 0.26, jacket);
  for (const s of [-1, 1]) {
    const xx = x + s * 0.16;
    b.box(xx, y - 0.09, z + 0.085, 0.13, 0.16, 0.32, pants);
    b.box(xx, y - 0.24, z + 0.205, 0.12, 0.24, 0.135, pants);
    b.box(xx, y - 0.39, z + 0.225, 0.132, 0.093, 0.22, rubber);
    b.box(x + s * 0.204, y + 0.34, z + 0.1 + lean, 0.108, 0.21, 0.2, jacket);
    b.box(x + s * 0.205, y + 0.24, z + 0.23 + lean, 0.09, 0.1, 0.2, skin);
    b.box(x + s * 0.207, y + 0.23, z + 0.345 + lean, 0.096, 0.082, 0.1, motor ? rubber : skin);
  }
  if (motor) {
    helmet(b, x, y + 0.738, z + lean * 0.98, false, paints[(i + 2) % 8]);
    b.box(x, y + 0.89, z + lean * 0.98 - 0.045, 0.06, 0.047, 0.33, ivory);
    b.box(x, y + 0.76, z + lean * 0.98 - 0.218, 0.2, 0.035, 0.013, ivory);
  } else {
    b.box(x, y + 0.64, z + lean, 0.23, 0.253, 0.204, skin);
    b.box(x, y + 0.766, z + lean, 0.275, 0.113, 0.25, jacket);
    b.box(x, y + 0.825, z + lean, 0.23, 0.04, 0.2, ivory);
  }
}
export function drawMotorcycle(b, m, wheel, helmet) {
  const l = m.length,
    w = m.width,
    [r, axle, tail, shape] = motoFrames[m.frame],
    front = l * axle,
    rear = l * tail;
  const body = paints[m.paint],
    heavy = ['shield', 'sports', 'tank', 'high', 'low'].includes(shape),
    seat = shape === 'high' ? 0.88 : shape === 'low' ? 0.68 : 0.78;
  const stem = front - 0.14,
    handle = shape === 'low' ? 1.1 : 1.0;
  wheel(b, 0, rear, r, heavy ? 0.19 : 0.15);
  wheel(b, 0, front, r, heavy ? 0.157 : 0.13);
  b.box(0, 0.31, -0.03, 0.195, 0.16, l * 0.66, rubber);
  b.box(0, 0.46, rear + 0.16, w * 0.53, 0.31, l * 0.36, body);
  b.box(0, seat - 0.05, rear + 0.22, w * 0.53, 0.12, l * 0.34, rubber);
  bar(b, 0, r, front, 0, handle - r, -0.16, 0.07, steel);
  b.box(0, handle, stem, w * 0.87, 0.062, 0.065, rubber);
  for (const s of [-1, 1]) {
    bar(b, s * w * 0.33, handle + 0.02, stem, s * 0.045, 0.18, 0.035, 0.029, steel);
    b.box(s * w * 0.41, handle + 0.21, stem + 0.038, 0.118, 0.085, 0.061, rubber);
  }
  if (heavy) {
    b.box(0, 0.51, 0.035, w * 0.44, 0.3, 0.4, '#57636a');
    for (let i = 0; i < 4; i++) b.box(0, 0.423 + i * 0.061, 0.035, w * 0.51, 0.025, 0.35, steel);
    b.box(0, seat - 0.03, 0.12, w * 0.54, 0.27, 0.39, body);
    b.box(0, seat + 0.12, 0.12, w * 0.42, 0.08, 0.31, body);
    b.box(w * 0.27, 0.36, rear + 0.11, 0.114, 0.114, 0.54, steel);
  } else {
    b.box(0, 0.37, 0.09, w * 0.56, 0.068, 0.59, '#505967');
    b.box(0, 0.65, stem - 0.025, w * 0.49, 0.44, 0.176, body);
    if (shape === 'cell') b.box(0, 0.49, -0.165, w * 0.59, 0.28, 0.39, '#526778');
    if (shape === 'underbone') bar(b, 0, 0.49, -0.19, 0, 0.29, 0.48, 0.105, ivory);
  }
  if (shape === 'shield' || shape === 'sports') {
    b.box(0, 0.82, stem - 0.03, w * 0.6, 0.32, 0.27, body);
    b.box(0, 0.99, stem - 0.09, w * 0.5, 0.16, 0.19, body);
    b.box(0, 1.1, stem - 0.1, w * 0.4, 0.12, 0.092, glass);
  }
  b.box(0, handle + 0.026, stem + 0.056, w * 0.34, 0.135, 0.15, body);
  b.box(0, handle + 0.031, stem + 0.132, w * 0.24, 0.085, 0.024, ivory);
  b.box(0, shape === 'high' ? 0.76 : r * 1.72, front, 0.22, 0.1, 0.47, body);
  b.box(0, 0.65, rear - 0.15, w * 0.4, 0.091, 0.052, red);
  b.box(0, 0.48, rear - 0.17, 0.2, 0.12, 0.033, ivory);
  b.box(0, 0.65, rear - 0.187, w * 0.22, 0.045, 0.019, '#ffa695');
  b.box(0, 0.45, rear - 0.19, 0.16, 0.024, 0.02, steel);
  for (const s of [-1, 1]) {
    b.box(s * w * 0.23, 0.65, rear - 0.151, 0.066, 0.069, 0.083, amber);
    b.box(s * w * 0.256, 0.56, rear + 0.17, 0.018, 0.049, l * 0.2, ivory);
  }
  if (shape === 'step' || shape === 'cell') {
    b.box(0, 0.65, stem + 0.031, w * 0.52, 0.21, 0.16, body);
    b.box(0, 0.56, stem + 0.13, 0.19, 0.051, 0.071, steel);
  }
  const y = seat + 0.09,
    z = -l * 0.1,
    back = -l * 0.4;
  seatedRider(
    b,
    0,
    y,
    z,
    shape === 'sports' ? 0.21 : shape === 'high' ? 0.11 : 0.052,
    m.paint,
    true,
    helmet,
  );
  switch (m.kit) {
    case 'round':
      b.box(0, 1.07, stem + 0.122, 0.21, 0.15, 0.08, steel);
      b.box(0, 1.07, stem + 0.17, 0.15, 0.142, 0.034, ivory);
      break;
    case 'square':
      b.box(0, 1.045, stem + 0.129, 0.34, 0.157, 0.075, body);
      b.box(0, 1.05, stem + 0.171, 0.275, 0.103, 0.018, ivory);
      break;
    case 'smallwheel':
      b.box(0, 0.59, stem - 0.03, 0.47, 0.22, 0.11, '#bbcfc5');
      break;
    case 'battery':
      for (const s of [-1, 1]) b.box(s * 0.19, 0.6, -0.16, 0.11, 0.26, 0.38, steel);
      break;
    case 'screen':
      b.box(0, 1.29, stem - 0.09, 0.46, 0.34, 0.044, '#9bbdc2');
      b.box(0, 1.49, stem - 0.1, 0.38, 0.075, 0.043, glass);
      break;
    case 'panniers':
      for (const s of [-1, 1]) trunk(b, s * 0.27, 0.53, back + 0.09, 0.24, 0.31, 0.43, rubber);
      break;
    case 'tank':
      b.box(0, 0.89, 0.13, 0.39, 0.13, 0.34, body);
      b.box(0, 0.964, 0.12, 0.075, 0.021, 0.07, steel);
      break;
    case 'guard':
      for (const s of [-1, 1]) b.box(s * 0.28, 1.05, stem + 0.036, 0.17, 0.095, 0.07, body);
      b.box(0, 0.77, front + 0.093, 0.19, 0.075, 0.36, ivory);
      break;
    case 'rack':
      b.box(0, 0.76, back, 0.36, 0.044, 0.31, steel);
      for (const s of [-1, 1]) bar(b, s * 0.14, 0.44, rear, s * 0.01, 0.28, -0.09, 0.031, steel);
      break;
    case 'fairing':
      for (const s of [-1, 1]) {
        b.box(s * 0.22, 0.63, 0.21, 0.1, 0.36, 0.4, body);
        b.box(s * 0.23, 0.54, 0.21, 0.105, 0.057, 0.25, ivory);
      }
      break;
    case 'basket':
      basket(b, 0, 0.71, front + 0.02, 0.4, 0.25, 0.28, steel);
      break;
    case 'apron':
      b.box(0, 0.76, 0.19, 0.55, 0.46, 0.12, '#87937a');
      b.box(0, 0.57, 0.04, 0.48, 0.13, 0.3, '#87937a');
      break;
    case 'metalbox':
      trunk(b, 0, 0.79, back, 0.47, 0.34, 0.38, '#a5a8a3');
      break;
    case 'backrest':
      b.box(0, 0.84, back, 0.26, 0.35, 0.08, rubber);
      b.box(0, 0.96, back - 0.045, 0.3, 0.13, 0.05, steel);
      break;
    case 'stackbox':
      for (let i = 0; i < 2; i++) trunk(b, 0, 0.8 + i * 0.27, back, 0.58, 0.24, 0.41, '#a36558');
      break;
    case 'drinkbox':
      trunk(b, 0, 0.79, back, 0.54, 0.44, 0.43, '#4b8e86');
      b.front(0, 1, back - 0.222, 0.31, 0.19, ivory, vehicleLabelTile(2, 2));
      break;
    case 'milkcrate':
      basket(b, 0, 0.78, back, 0.54, 0.34, 0.4, steel);
      for (const s of [-1, 1])
        for (const d of [-1, 1]) {
          b.box(s * 0.11, 1.03, back + d * 0.08, 0.14, 0.3, 0.135, ivory);
          b.box(s * 0.11, 1.21, back + d * 0.08, 0.09, 0.06, 0.095, glass);
        }
      break;
    case 'mailbags':
      for (const s of [-1, 1]) {
        b.box(s * 0.29, 0.69, back + 0.08, 0.17, 0.43, 0.39, '#467d67');
        b.box(s * 0.29, 0.9, back + 0.08, 0.18, 0.065, 0.42, '#719679');
      }
      break;
    case 'doublecrate':
      basket(b, 0, 0.78, back, 0.48, 0.34, 0.38, '#727f63');
      basket(b, 0, 0.73, front + 0.04, 0.38, 0.22, 0.26, steel);
      break;
    case 'rollbag':
      b.box(0, 0.94, back, 0.49, 0.26, 0.34, '#8f9cbd');
      for (const s of [-1, 1]) b.box(s * 0.15, 0.94, back, 0.038, 0.28, 0.35, rubber);
      break;
  }
  return { radius: r, front, rear };
}
function cycleWheel(b, z, r, w, fat) {
  // Open twelve-sided rim: sky and road remain visible through the spokes.
  const segments = 12;
  for (let i = 0; i < segments; i++) {
    const a = (i * 2 * Math.PI) / segments,
      c = ((i + 1) * 2 * Math.PI) / segments;
    const ya = r + r * Math.sin(a),
      za = z + r * Math.cos(a),
      yb = r + r * Math.sin(c),
      zb = z + r * Math.cos(c);
    const ir = r * (fat ? 0.72 : 0.88);
    for (const side of [-1, 1]) {
      const x = w * 0.5 * side;
      b.quad(
        [x, ya, za],
        [x, yb, zb],
        [x, r + ir * Math.sin(c), z + ir * Math.cos(c)],
        [x, r + ir * Math.sin(a), z + ir * Math.cos(a)],
        rubber,
      );
      if (i % 2 === 0)
        b.quad(
          [x * 0.5, r, z],
          [x * 0.5, ya, za],
          [x * 0.5, ya + 0.014, za + 0.017],
          [x * 0.5, r + 0.011, z + 0.01],
          steel,
        );
    }
    b.quad([-w * 0.5, ya, za], [w * 0.5, ya, za], [w * 0.5, yb, zb], [-w * 0.5, yb, zb], rubber);
  }
  b.box(0, r, z, w + 0.025, 0.076, 0.076, steel);
}
export function drawCycle(b, m, helmet) {
  const l = m.length,
    w = m.width,
    body = paints[m.paint],
    fold = m.frame === 'fold' || m.frame === 'bmx',
    long = m.frame === 'longtail',
    cargo = m.frame === 'longjohn',
    drop = m.frame === 'road' || m.frame === 'tour',
    step = ['step', 'mixte', 'fold', 'longjohn'].includes(m.frame),
    r = fold ? 0.234 : cargo ? 0.28 : 0.315,
    rear = -l * 0.5 + r,
    front = l * 0.5 - r,
    post = long ? -0.045 : cargo ? -0.31 : -0.15,
    seat = fold && m.frame === 'bmx' ? 0.7 : 0.815,
    head = cargo ? -0.02 : front - 0.088,
    handleY = drop ? 0.87 : fold ? 1.0 : 0.955;
  const fat = m.kit === 'fatrim';
  for (const axle of [rear, front]) cycleWheel(b, axle, r, fat ? 0.13 : drop ? 0.045 : 0.063, fat);
  const g = fold ? 0.061 : 0.048;
  bar(b, 0, r, rear, 0, 0.02, post + 0.1 - rear, g, body);
  bar(b, 0, r, rear, 0, seat - r - 0.1, post - rear, g, body);
  bar(b, 0, 0.34, post + 0.1, 0, seat - 0.4, -0.1, g, body);
  bar(b, 0, 0.34, post + 0.1, 0, handleY - 0.49, head - post - 0.1, g * 1.2, body);
  if (m.frame === 'mixte')
    for (const s of [-1, 1])
      bar(b, s * 0.044, r + 0.11, rear, 0, handleY - r - 0.27, head - rear, 0.025, body);
  else if (!cargo)
    bar(
      b,
      0,
      step ? 0.45 : seat - 0.095,
      post,
      0,
      handleY - 0.17 - (step ? 0.45 : seat - 0.095),
      head - post,
      g,
      body,
    );
  bar(b, 0, r, front, 0, handleY - r - 0.065, head - front, 0.049, steel);
  b.box(0, seat, post, 0.19, 0.066, 0.22, rubber);
  b.box(0, handleY, head, w * 0.87, 0.035, 0.052, steel);
  b.box(0, 0.33, post + 0.1, 0.18, 0.14, 0.16, steel);
  if (m.type === 'ebike') bar(b, 0, 0.4, post + 0.13, 0, 0.15, 0.24, 0.118, '#465967');
  seatedRider(b, 0, seat + 0.068, post, drop ? 0.16 : 0.055, m.paint, false, helmet);
  const rack = (length = 0.42) => {
    b.box(0, 0.71, rear + 0.04, 0.28, 0.042, length, steel);
    for (const s of [-1, 1]) bar(b, s * 0.075, r, rear, s * 0.05, 0.71 - r, -0.04, 0.025, steel);
  };
  switch (m.kit) {
    case 'basket':
      basket(b, 0, 0.74, front + 0.035, 0.36, 0.26, 0.3, '#ae9878');
      break;
    case 'rack':
      rack();
      b.box(0, r + 0.25, rear, 0.092, 0.044, 0.43, steel);
      break;
    case 'drops':
      for (const s of [-1, 1]) {
        b.box(s * 0.22, 0.85, head + 0.09, 0.04, 0.07, 0.2, rubber);
        b.box(s * 0.22, 0.78, head + 0.15, 0.044, 0.11, 0.045, steel);
      }
      break;
    case 'tourbags':
      rack();
      for (const s of [-1, 1]) trunk(b, s * 0.17, 0.38, rear + 0.04, 0.19, 0.31, 0.32, '#bd8653');
      break;
    case 'hinge':
      b.box(0, 0.53, 0.03, 0.14, 0.14, 0.14, '#e9c075');
      b.box(0, 0.89, head, 0.1, 0.063, 0.075, steel);
      break;
    case 'suspension':
      for (const s of [-1, 1]) bar(b, s * 0.055, r, front, 0, 0.24, -0.044, 0.057, amber);
      break;
    case 'rearcrate':
      rack(0.61);
      basket(b, 0, 0.73, rear + 0.09, 0.41, 0.27, 0.49, '#739472');
      break;
    case 'cargo':
      basket(b, 0, 0.42, (head + front) / 2, 0.53, 0.27, (front - head) * 0.9, '#ac906e');
      break;
    case 'chainguard':
      b.box(-0.065, 0.37, (rear + post + 0.1) / 2, 0.05, 0.092, post + 0.1 - rear, rubber);
      break;
    case 'pegs':
      for (const axle of [front, rear]) b.box(0, r, axle, 0.33, 0.052, 0.052, steel);
      break;
    case 'dock':
    case 'frontdock':
      basket(b, 0, 0.76, front + 0.047, 0.43, 0.24, 0.36, amber);
      b.box(0, 0.68, front + 0.12, 0.12, 0.14, 0.17, rubber);
      if (m.kit === 'frontdock') {
        rack();
        trunk(b, 0, 0.73, rear, 0.23, 0.15, 0.38, '#799c8e');
      }
      break;
    case 'framebag':
      b.box(0, 0.6, post + 0.14, 0.135, 0.18, 0.31, '#817d6b');
      b.box(0, handleY + 0.018, head + 0.076, 0.3, 0.13, 0.13, '#67766c');
      break;
    case 'childseat':
      rack();
      b.box(0, 0.78, rear, 0.31, 0.085, 0.32, '#769d9a');
      b.box(0, 1.01, rear - 0.13, 0.32, 0.43, 0.074, '#769d9a');
      for (const s of [-1, 1]) b.box(s * 0.142, 0.87, rear, 0.054, 0.14, 0.27, ivory);
      break;
    case 'fronttray':
      basket(b, 0, 0.69, front + 0.048, 0.56, 0.085, 0.46, steel);
      break;
    case 'midmotor':
      b.box(0, 0.38, post + 0.12, 0.22, 0.18, 0.23, rubber);
      rack();
      break;
    case 'rearcell':
      rack(0.34);
      trunk(b, 0, 0.71, rear, 0.22, 0.13, 0.33, '#5d7082');
      break;
    case 'hardbags':
      rack(0.53);
      for (const s of [-1, 1]) trunk(b, s * 0.2, 0.36, rear + 0.05, 0.21, 0.35, 0.4, '#587e87');
      break;
    case 'fatrim':
      b.box(0, 0.73, front, 0.16, 0.055, 0.35, body);
      break;
    case 'deliverybox':
      rack();
      trunk(b, 0, 0.73, rear, 0.44, 0.42, 0.4, '#a77d5c');
      break;
  }
  return { radius: r, front, rear };
}

export function dressWalker(b, m) {
  const coat = paints[m.paint],
    face = ['#bd8068', '#d89e7c', '#aa755e', '#e6b497'][m.paint % 4];
  for (const s of [-1, 1]) b.box(s * 0.061, 1.55, 0.132, 0.026, 0.029, 0.018, rubber);
  b.box(0, 1.489, 0.132, 0.036, 0.042, 0.042, face);
  const streetwear = sidewalkById.get(m.kit);
  if (streetwear) {
    for (const box of streetwear.boxes) b.box(...box);
    return;
  }
  switch (m.kit) {
    case 'tote':
      b.box(0.254, 0.62, 0.045, 0.16, 0.345, 0.24, '#ceb892');
      basket(b, 0.254, 0.78, 0.045, 0.13, 0.095, 0.2, '#a18a6d');
      break;
    case 'schoolpack':
      b.box(0, 1.06, -0.19, 0.31, 0.37, 0.2, '#48667e');
      b.box(0, 0.96, -0.302, 0.22, 0.13, 0.055, amber);
      for (const s of [-1, 1]) b.box(s * 0.105, 1.12, 0.123, 0.049, 0.31, 0.04, '#51647d');
      break;
    case 'cart':
      basket(b, 0, 0.32, 0.45, 0.39, 0.38, 0.34, '#879a92');
      for (const s of [-1, 1]) {
        bar(b, s * 0.154, 0.24, 0.55, 0, 0.65, -0.34, 0.031, steel);
        b.box(s * 0.148, 0.13, 0.53, 0.066, 0.19, 0.18, rubber);
      }
      b.box(0, 0.88, 0.22, 0.36, 0.043, 0.048, rubber);
      b.box(0, 0.69, 0.42, 0.24, 0.13, 0.18, '#648653');
      break;
    case 'umbrella':
      b.box(0.173, 1.36, 0.09, 0.035, 1.03, 0.035, steel);
      b.box(0.07, 1.87, 0.06, 0.88, 0.089, 0.57, coat);
      b.box(0.07, 1.87, 0.06, 0.64, 0.089, 0.78, coat);
      b.box(0.07, 1.935, 0.06, 0.68, 0.085, 0.56, coat);
      b.box(0.07, 2.0, 0.06, 0.42, 0.07, 0.37, coat);
      b.box(0.07, 2.045, 0.06, 0.12, 0.04, 0.12, amber);
      break;
    case 'poncho':
      b.box(0, 1.53, -0.055, 0.34, 0.34, 0.225, '#cad185');
      b.box(0, 1.69, 0.017, 0.33, 0.05, 0.25, '#cad185');
      b.box(0, 1.23, -0.011, 0.465, 0.31, 0.3, '#b7bc71');
      b.box(0, 0.96, -0.011, 0.53, 0.34, 0.32, '#b7bc71');
      b.box(0, 0.79, -0.011, 0.52, 0.045, 0.31, ivory);
      break;
    case 'apron':
      b.box(0, 1.055, 0.129, 0.25, 0.34, 0.041, '#5c8b85');
      b.box(0, 0.83, 0.137, 0.36, 0.24, 0.034, '#5c8b85');
      b.box(0.067, 0.934, 0.161, 0.121, 0.08, 0.022, ivory);
      b.box(0, 1.7, -0.016, 0.26, 0.089, 0.26, ivory);
      break;
    case 'camera':
      bar(b, -0.13, 1.31, 0.128, 0.26, -0.37, 0.045, 0.035, rubber);
      b.box(0.097, 0.982, 0.173, 0.19, 0.14, 0.1, rubber);
      b.box(0.115, 0.985, 0.239, 0.092, 0.079, 0.058, steel);
      trunk(b, -0.2, 0.72, -0.035, 0.13, 0.24, 0.25, '#99886f');
      break;
    case 'suitcase':
      b.box(-0.224, 0.43, -0.226, 0.26, 0.48, 0.21, '#657e96');
      for (const s of [-1, 1]) {
        b.box(-0.224 + s * 0.079, 0.712, -0.226, 0.026, 0.24, 0.026, steel);
        b.box(-0.224 + s * 0.084, 0.159, -0.227, 0.052, 0.075, 0.065, rubber);
      }
      b.box(-0.224, 0.844, -0.225, 0.19, 0.039, 0.033, rubber);
      for (let i = -1; i <= 1; i++) b.box(-0.224 + i * 0.056, 0.44, -0.338, 0.025, 0.37, 0.014, steel);
      break;
    case 'visor':
      b.box(0, 1.635, 0.08, 0.29, 0.067, 0.3, coat);
      b.box(0, 1.618, 0.194, 0.24, 0.034, 0.13, coat);
      b.box(0, 0.881, 0.04, 0.36, 0.105, 0.25, rubber);
      b.box(0.07, 0.88, 0.173, 0.145, 0.082, 0.062, amber);
      break;
    case 'parcel':
      b.box(0, 0.99, 0.231, 0.49, 0.32, 0.34, '#be986b');
      b.box(0, 1.158, 0.231, 0.068, 0.015, 0.35, ivory);
      b.box(-0.12, 1.055, 0.409, 0.105, 0.076, 0.014, ivory);
      for (const s of [-1, 1]) bar(b, s * 0.21, 0.9, 0.15, s * 0.014, 0.023, 0.14, 0.073, '#c68e70');
      break;
  }
}
