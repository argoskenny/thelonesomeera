import { Batch, vehicleLabelTile } from './scenery-art.js';
import { ISLAND_SIZE } from './levels.js';
import { fleetModel } from './fleet.js';
import { paints, drawMotorVehicle, drawMotorcycle, drawCycle, dressWalker } from './fleet-art.js';

const paint = ['#e6bd93', '#e46c69', '#67afb0', '#879ccd', '#b5b6a6', '#c4a1ad', '#e7ddc8', '#5e7897'];
export function doorPaint(color, modelId) {
  const model = fleetModel(modelId);
  return model ? paints[model.paint] : paint[color % paint.length];
}
const jackets = ['#407f81', '#df8162', '#626987', '#9280a2', '#7a9065', '#d3ad73'];
const skin = ['#bd8068', '#d89e7c', '#aa755e', '#e6b497'];
const dark = '#273044',
  rubber = '#222634',
  steel = '#a8b0b1',
  glass = '#73a9b3';
export const sizes = {
  player: [0.78, 1.87],
  scooter: [0.78, 1.87],
  delivery: [0.84, 1.98],
  car: [1.74, 3.96],
  suv: [1.86, 4.28],
  taxi: [1.78, 4.12],
  bus: [2.34, 8.35],
  truck: [2.27, 6.9],
  van: [1.86, 4.75],
  bicycle: [0.62, 1.72],
  ebike: [0.68, 1.82],
  pedestrian: [0.5, 0.47],
  cones: [0.5, 0.5],
  barrier: [1.96, 0.55],
  island: [ISLAND_SIZE.width, ISLAND_SIZE.length],
  debris: [1.08, 0.9],
  pothole: [1.35, 1],
};

function wheel(b, x, z, r, w, bicycle = false) {
  for (const s of [-1, 1]) {
    b.box(x, r + s * r * 0.77, z, w, 0.34 * r, 1.16 * r, rubber);
    b.box(x, r + s * r * 0.53, z, w, 0.29 * r, 1.67 * r, rubber);
  }
  b.box(x, r, z, w, 1.0 * r, 2 * r, rubber);
  for (const s of [-1, 1]) {
    const xx = x + s * (w * 0.5 + 0.004);
    b.box(xx, r, z, 0.015, r * (bicycle ? 1.25 : 0.99), r * 1.24, bicycle ? '#879394' : '#465362');
    b.box(xx + s * 0.012, r, z, 0.025, r * 0.62, r * 0.7, steel);
  }
}
function helmet(b, x, y, z, hero, c) {
  const shell = hero ? '#ffe1a7' : c;
  b.box(x, y, z, 0.47, 0.33, 0.43, shell);
  b.box(x, y + 0.17, z, 0.37, 0.08, 0.35, shell);
  b.box(x, y - 0.13, z + 0.02, 0.5, 0.104, 0.44, hero ? '#3d3643' : '#394a58');
  b.box(x, y - 0.064, z + 0.207, 0.42, 0.13, 0.07, '#345165');
  b.box(x, y - 0.145, z + 0.18, 0.32, 0.095, 0.15, '#b47d67');
  if (hero) {
    for (let j = 0; j < 4; j++) {
      b.box(x + 0.032 + j * 0.03, y + 0.121 - j * 0.049, z - 0.222, 0.08, 0.062, 0.014, '#d95a5a');
      b.box(x + 0.041 + j * 0.03, y + 0.135 - j * 0.049, z - 0.229, 0.04, 0.016, 0.009, '#ed8670');
    }
    b.box(x + 0.028, y + 0.214, z, 0.083, 0.012, 0.31, '#d65c55');
    b.box(x + 0.086, y + 0.214, z, 0.02, 0.012, 0.31, '#ec8566');
    b.box(x, y - 0.13, z - 0.223, 0.17, 0.06, 0.013, '#e2d4ad');
  }
}
function scooter(b, type, i) {
  const hero = type === 'player',
    delivery = type === 'delivery',
    body = hero ? '#b84353' : paint[i % paint.length],
    fairing = hero ? '#e96962' : body,
    jacket = hero ? '#d94f70' : jackets[i % jackets.length];
  wheel(b, 0, -0.61, 0.263, 0.164);
  wheel(b, 0, 0.63, 0.271, 0.157);
  b.box(0, 0.32, -0.04, 0.23, 0.18, 1.28, dark);
  b.box(0, 0.4, 0.04, 0.42, 0.1, 0.92, '#72838b');
  b.box(0, 0.52, -0.47, 0.43, 0.24, 0.72, body);
  b.box(0, 0.67, -0.43, 0.47, 0.15, 0.66, fairing);
  b.box(0, 0.78, -0.44, 0.42, 0.11, 0.6, '#3a3744');
  b.box(0, 0.36, 0.08, 0.44, 0.08, 0.51, '#444956');
  b.box(0, 0.6, 0.46, 0.37, 0.49, 0.2, body);
  b.box(0, 0.8, 0.51, 0.4, 0.3, 0.16, fairing);
  b.box(0, 1.01, 0.48, 0.28, 0.17, 0.21, body);
  b.box(0, 0.55, 0.66, 0.28, 0.11, 0.48, body);
  b.box(-0.12, 0.43, 0.64, 0.055, 0.34, 0.08, steel);
  b.box(0, 1.0, 0.604, 0.21, 0.09, 0.04, '#fff1c8');
  b.box(0, 0.84, 0.41, 0.13, 0.22, 0.07, '#52626b');
  b.box(0, 0.72, -0.795, 0.29, 0.105, 0.044, '#ff435d');
  b.box(0, 0.73, -0.82, 0.18, 0.038, 0.012, '#ff9c91');
  b.box(0, 0.47, -0.86, 0.21, 0.15, 0.035, '#eee4cc');
  b.box(0, 0.51, -0.88, 0.15, 0.022, 0.008, '#698c8a');
  for (let j = 0; j < 4; j++) b.box((j - 1.5) * 0.034, 0.455, -0.883, 0.014, 0.047, 0.008, '#545263');
  b.box(0.21, 0.32, -0.41, 0.14, 0.115, 0.53, '#525966');
  b.box(0.22, 0.34, -0.49, 0.16, 0.08, 0.28, steel);
  for (const s of [-1, 1]) {
    b.box(s * 0.218, 0.65, -0.4, 0.022, 0.037, 0.32, hero ? '#f2d4ac' : steel);
    b.box(s * 0.173, 0.715, -0.79, 0.065, 0.048, 0.035, '#f1a957');
    b.box(s * 0.24, 1.04, 0.42, 0.17, 0.055, 0.07, dark);
    b.box(s * 0.267, 1.115, 0.46, 0.043, 0.18, 0.044, steel);
    b.box(s * 0.3, 1.21, 0.46, 0.098, 0.042, 0.044, steel);
    b.box(s * 0.353, 1.258, 0.46, 0.153, 0.108, 0.068, dark);
    b.box(s * 0.353, 1.258, 0.422, 0.108, 0.065, 0.015, '#b4c5d0');
  }
  // Seated rider silhouette: jacket tails, bent knees, cuffs, gloves and a striped helmet.
  b.box(0, 0.85, -0.245, 0.36, 0.21, 0.39, '#344954');
  for (const s of [-1, 1]) {
    b.box(s * 0.161, 0.746, -0.036, 0.13, 0.15, 0.4, '#344c5b');
    b.box(s * 0.164, 0.59, 0.12, 0.13, 0.28, 0.15, '#405866');
    b.box(s * 0.166, 0.438, 0.17, 0.145, 0.09, 0.26, '#574653');
    b.box(s * 0.166, 0.404, 0.2, 0.155, 0.034, 0.22, '#d5c4ac');
  }
  b.box(0, 1.095, -0.235, 0.4, 0.46, 0.29, jacket);
  b.box(0, 1.22, -0.19, 0.46, 0.23, 0.29, jacket);
  b.box(0, 0.905, -0.25, 0.405, 0.055, 0.3, hero ? '#753a53' : dark);
  for (const s of [-1, 1]) {
    b.box(s * 0.222, 1.14, -0.102, 0.14, 0.235, 0.24, jacket);
    b.box(s * 0.225, 1.06, 0.079, 0.11, 0.12, 0.24, hero ? '#d56c7c' : jacket);
    b.box(s * 0.226, 1.052, 0.21, 0.11, 0.105, 0.1, hero ? '#353848' : skin[i % 4]);
    b.box(s * 0.221, 1.057, 0.312, 0.1, 0.085, 0.135, '#434459');
  }
  b.box(0, 1.354, -0.16, 0.19, 0.15, 0.17, skin[i % skin.length]);
  helmet(b, 0, 1.571, -0.14, hero, hero ? '#ffecd4' : paint[(i + 3) % 8]);
  if (hero) {
    b.box(0, 1.166, -0.392, 0.36, 0.29, 0.026, '#e46180');
    b.box(0, 1.16, -0.411, 0.371, 0.043, 0.012, '#ffe1bc');
    for (const side of [-1, 1]) {
      b.box(side * 0.131, 1.244, -0.409, 0.047, 0.146, 0.014, '#ffe9ca');
      b.box(side * 0.238, 1.158, -0.152, 0.12, 0.043, 0.21, '#e4c3b3');
    }
    b.box(0, 1.372, -0.251, 0.235, 0.083, 0.15, '#80374d');
    b.box(0, 0.966, -0.404, 0.3, 0.027, 0.016, '#913954');
    for (const side of [-1, 1]) {
      b.box(side * 0.145, 0.76, -0.793, 0.12, 0.09, 0.072, '#ff726b');
      b.box(side * 0.181, 0.835, -0.66, 0.055, 0.048, 0.26, steel);
    }
    b.box(0, 0.835, -0.789, 0.39, 0.049, 0.061, steel);
  }
  if (delivery) {
    b.box(0, 1.04, -0.72, 0.54, 0.52, 0.43, '#2d888c');
    b.box(0, 1.31, -0.72, 0.58, 0.067, 0.47, '#6ec9bd');
    b.front(0, 1.07, -0.941, 0.3, 0.21, '#f7edcd', vehicleLabelTile(9, 2));
  }
}
function bicycle(b, electric, i) {
  const c = paint[i % 8],
    j = jackets[i % 6];
  wheel(b, 0, -0.55, 0.31, 0.071, true);
  wheel(b, 0, 0.55, 0.31, 0.071, true);
  b.box(0, 0.41, -0.23, 0.07, 0.06, 0.63, c);
  b.box(0, 0.6, 0.01, 0.07, 0.12, 0.74, c);
  for (let k = 0; k < 5; k++) {
    b.box(0, 0.37 + k * 0.07, -0.5 + k * 0.1, 0.082, 0.1, 0.14, c);
    b.box(0, 0.36 + k * 0.12, 0.54 - k * 0.022, 0.07, 0.16, 0.08, steel);
  }
  if (electric) b.box(0, 0.47, 0.06, 0.2, 0.19, 0.36, '#6d8390');
  b.box(0, 0.79, -0.15, 0.18, 0.074, 0.22, rubber);
  b.box(0, 0.64, -0.12, 0.055, 0.24, 0.065, steel);
  b.box(0, 0.9, 0.43, 0.48, 0.052, 0.055, steel);
  b.box(0, 0.87, -0.15, 0.26, 0.18, 0.27, '#425566');
  b.box(0, 1.12, -0.085, 0.32, 0.43, 0.25, j);
  for (const s of [-1, 1]) {
    b.box(s * 0.095, 0.69, 0.005, 0.1, 0.25, 0.16, '#43566b');
    b.box(s * 0.09, 0.526, 0.051, 0.092, 0.25, 0.11, skin[i % 4]);
    b.box(s * 0.095, 0.398, 0.09, 0.11, 0.085, 0.18, dark);
    b.box(s * 0.168, 1.12, 0.024, 0.098, 0.17, 0.16, j);
    b.box(s * 0.18, 1.011, 0.15, 0.09, 0.14, 0.22, skin[i % 4]);
    b.box(s * 0.188, 0.947, 0.28, 0.077, 0.083, 0.15, skin[i % 4]);
  }
  b.box(0, 1.49, -0.035, 0.25, 0.26, 0.23, skin[i % 4]);
  b.box(0, 1.63, -0.04, 0.285, 0.12, 0.27, electric ? '#cfb477' : j);
}
function vehicle(b, type, i) {
  const [w, l] = sizes[type],
    bus = type === 'bus',
    truck = type === 'truck',
    van = type === 'van',
    suv = type === 'suv',
    taxi = type === 'taxi';
  const body = taxi ? '#f5ad46' : bus ? '#83c7bd' : paint[i % 8],
    front = l / 2,
    back = -front;
  const r = bus || truck ? 0.4 : van ? 0.32 : 0.295;
  for (const side of [-1, 1])
    for (const d of [-1, 1]) wheel(b, side * (w * 0.5 - 0.093), d * l * (bus ? 0.32 : 0.31), r, 0.24);
  b.box(0, 0.38, 0, w * 0.92, 0.3, l * 0.96, dark);
  b.box(0, 0.62, 0, w, 0.4, l * 0.98, body);
  b.box(0, 0.8, 0, w * 0.96, 0.2, l, body);
  if (bus) {
    b.box(0, 1.4, 0, w * 0.97, 1.15, l * 0.99, '#37777e');
    b.box(0, 2.15, 0, w * 0.96, 0.46, l * 0.98, '#dbe2cd');
    b.box(0, 2.41, -0.08, w * 0.9, 0.13, l * 0.92, '#bbd2c7');
    b.front(0, 1.56, back - 0.001, w * 0.83, 0.67, '#7398a9');
    b.front(0, 2.102, back - 0.002, w * 0.68, 0.27, '#ffdfa0', vehicleLabelTile(2, 1));
    b.quad(
      [w * 0.42, 1.0, front],
      [-w * 0.42, 1.0, front],
      [-w * 0.42, 1.96, front],
      [w * 0.42, 1.96, front],
      glass,
      4,
    );
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++)
        b.side(
          side === 1 ? -1 : 1,
          side * (w * 0.491),
          1.58,
          back + 0.7 + (k * (l - 1.3)) / 7,
          (l - 1.38) / 7 - 0.09,
          0.68,
          k % 3 ? '#92bec6' : '#648d9e',
          5,
        );
      b.box(side * w * 0.49, 0.85, 0, 0.018, 0.109, l * 0.93, '#f4cc79');
    }
  } else if (truck || van) {
    const boxW = w * (truck ? 0.99 : 0.96),
      boxH = truck ? 1.77 : 1.18;
    b.box(0, 0.84 + boxH / 2, -l * 0.14, boxW, boxH, l * 0.67, truck ? '#a8b6b9' : '#cad0c1', 3);
    b.box(0, 0.88 + boxH, -l * 0.14, boxW + 0.03, 0.09, l * 0.67, '#dae1d8');
    b.box(0, 1.32, l * 0.324, w * 0.93, 0.87, l * 0.28, truck ? '#77abaf' : body);
    b.box(0, 1.64, l * 0.322, w * 0.88, 0.49, l * 0.22, glass);
    b.box(0, 1.92, l * 0.323, w * 0.95, 0.12, l * 0.26, body);
    b.box(0, 1.05, back + 0.03, 0.055, boxH * 0.91, 0.062, '#606f7a');
    for (const side of [-1, 1])
      b.box(side * w * 0.31, 1.35, back + 0.033, 0.034, boxH * 0.69, 0.054, '#65767a');
  } else {
    const roof = suv ? 1.53 : 1.4,
      cabin = suv ? l * 0.72 : l * 0.56;
    b.box(0, 0.91, 0, w * 0.94, 0.12, l * 0.94, body);
    b.box(0, 1.03, -0.05, w * 0.87, 0.28, cabin + 0.12, '#496371');
    b.box(0, 1.2, -0.09, w * 0.79, suv ? 0.43 : 0.36, cabin - 0.18, glass);
    b.box(0, roof, -0.09, w * 0.81, 0.12, cabin - 0.28, body);
    for (const side of [-1, 1]) {
      for (const d of [-1, 1])
        b.box(side * w * 0.392, 1.2, -0.09 + (d * (cabin - 0.19)) / 2, 0.06, 0.35, 0.095, body);
      b.box(side * w * 0.406, 1.2, -0.13, 0.045, 0.35, 0.1, dark);
      b.box(side * w * 0.5, 1.02, l * 0.195, 0.17, 0.1, 0.17, body);
      b.box(side * w * 0.497, 0.755, 0, 0.025, 0.11, l * 0.7, body);
      for (const d of [-0.21, 0.23]) b.box(side * w * 0.505, 0.843, l * d, 0.025, 0.035, 0.16, steel);
    }
    if (taxi) {
      b.box(0, roof + 0.122, -0.06, 0.56, 0.14, 0.29, '#ffeab2');
      b.front(0, roof + 0.122, -0.211, 0.32, 0.061, '#796647');
    }
    if (suv) {
      for (const s of [-1, 1])
        b.box(s * w * 0.31, roof + 0.09, -0.15, 0.063, 0.093, cabin * 0.78, steel);
    }
  }
  for (const s of [-1, 1]) {
    b.box(s * w * 0.36, 0.75, back - 0.014, w * 0.18, 0.14, 0.05, '#eb5863');
    b.box(s * w * 0.36, 0.75, front + 0.006, w * 0.2, 0.14, 0.055, '#fff1c0');
  }
  b.box(0, 0.41, back - 0.014, w * 0.92, 0.14, 0.074, '#697276');
  b.box(0, 0.56, back - 0.052, 0.38, 0.12, 0.03, '#ddddd1');
  b.box(0, 0.71, front + 0.025, w * 0.35, 0.09, 0.04, '#586370');
}
function person(b, i) {
  const s = skin[i % 4],
    j = jackets[i % 6];
  b.box(0, 1.02, 0, 0.33, 0.49, 0.23, j);
  b.box(0, 0.765, 0, 0.31, 0.14, 0.22, '#435568');
  b.box(0, 1.37, 0.012, 0.12, 0.12, 0.13, s);
  b.box(0, 1.52, 0, 0.252, 0.25, 0.23, s);
  b.box(0, 1.65, -0.016, 0.265, 0.103, 0.25, '#554651');
  b.box(0, 1.55, -0.095, 0.26, 0.17, 0.075, '#554651');
  for (const side of [-1, 1]) {
    b.box(side * 0.204, 1.065, 0, 0.094, 0.22, 0.15, j);
    b.box(side * 0.205, 0.87, side * 0.037, 0.08, 0.22, 0.107, s);
  }
}
export function buildLimb(i) {
  const b = new Batch();
  b.box(0, -0.17, 0, 0.126, 0.34, 0.151, '#40505d');
  b.box(0, -0.46, 0, 0.1, 0.29, 0.108, i % 2 ? '#455764' : skin[i % 4]);
  b.box(0, -0.64, 0.042, 0.133, 0.112, 0.213, '#555365');
  return b.geometry();
}
function refugeIsland(b) {
  const { width, length, taper } = ISLAND_SIZE;
  const amber = '#f4bc52',
    ivory = '#fff1bd',
    steel = '#526172';
  const straight = length - 2 * taper;
  b.box(0, 0.098, 0, width, 0.196, straight, '#a29886');
  b.top(0, 0.198, 0, width - 0.1, straight, '#d8cbb1');
  // A strip of tactile paving spans the pedestrian landing between the two marker assemblies.
  b.top(0, 0.202, 0, width - 0.24, 1.18, '#ddb15d');
  for (let row = -2; row <= 2; row++)
    for (let col = -2; col <= 2; col++) {
      b.box(col * 0.17, 0.216, row * 0.19, 0.074, 0.025, 0.082, '#f3ce78');
    }
  const half = length / 2;
  for (const dir of [-1, 1]) {
    const shoulder = dir * (half - taper),
      tip = dir * half;
    const nose = dir * (half - 0.82);
    b.quad(
      [-width / 2, 0.196, shoulder],
      [0, 0.196, tip],
      [0, 0.196, tip],
      [width / 2, 0.196, shoulder],
      '#d8cbb1',
    );
    for (const side of [-1, 1]) {
      // Matching the collision taper keeps the usable approach beside each pointed nose visible.
      for (let i = 0; i < 3; i++) {
        const a = i / 3,
          c = (i + 1) / 3;
        const xa = ((side * width) / 2) * a,
          xb = ((side * width) / 2) * c;
        const za = tip - dir * taper * a,
          zb = tip - dir * taper * c;
        b.quad([xa, 0, za], [xb, 0, zb], [xb, 0.196, zb], [xa, 0.196, za], i % 2 ? '#53565d' : amber);
      }
      for (let i = 0; i < 3; i++) {
        const stripeLength = straight / 6;
        b.box(
          side * (width / 2 - 0.023),
          0.104,
          dir * (i + 0.5) * stripeLength,
          0.05,
          0.153,
          stripeLength * 0.96,
          i % 2 ? '#53565d' : amber,
        );
      }
    }
    b.box(0, 0.28, nose, 0.41, 0.16, 0.41, '#6b7277');
    b.box(0, 0.76, nose, 0.125, 0.94, 0.105, steel);
    b.box(0, 0.62, nose, 0.148, 0.132, 0.14, ivory);
    // Stepped corners preserve the blue disc at the same scale as other voxel signs.
    b.box(0, 1.3, nose, 0.6, 0.38, 0.094, ivory);
    b.box(0, 1.3, nose, 0.44, 0.55, 0.094, ivory);
    b.box(0, 1.3, nose + dir * 0.041, 0.53, 0.31, 0.042, '#3d80b7');
    b.box(0, 1.3, nose + dir * 0.041, 0.38, 0.48, 0.042, '#3d80b7');
    const faceZ = nose + dir * 0.071;
    for (let i = 0; i < 4; i++)
      b.box(dir * (0.1 - i * 0.055), 1.39 - i * 0.05, faceZ, 0.085, 0.075, 0.012, '#fff7d4');
    b.box(-dir * 0.078, 1.233, faceZ, 0.174, 0.044, 0.016, '#fff7d4');
    b.box(-dir * 0.141, 1.287, faceZ, 0.046, 0.146, 0.016, '#fff7d4');
    const bollardZ = dir * (half - 1.22);
    b.box(0, 0.4, bollardZ, 0.18, 0.44, 0.18, amber);
    b.box(0, 0.46, bollardZ, 0.186, 0.082, 0.186, ivory);
    b.box(0, 0.62, bollardZ, 0.112, 0.039, 0.112, steel);
    // Paint is flat, outside the solid footprint, and points approaching traffic away from the nose.
    for (let i = 0; i < 5; i++) {
      const z = dir * (half + 1.1 + i * 1.51),
        spread = width * 0.46 * (1 - i * 0.14);
      for (const side of [-1, 1]) {
        const x = side * spread;
        b.quad(
          [0, 0.048, z + dir * 0.43],
          [x, 0.048, z - dir * 0.22],
          [x, 0.048, z - dir * 0.44],
          [0, 0.048, z + dir * 0.21],
          amber,
        );
      }
    }
  }
}
function buildFleetVehicle(model) {
  const batch = new Batch();
  let axles;
  if (model.group === 'vehicle') drawMotorVehicle(batch, model, wheel);
  if (model.group === 'motorcycle') axles = drawMotorcycle(batch, model, wheel, helmet);
  if (model.group === 'cycle') axles = drawCycle(batch, model, helmet);
  if (model.group === 'person') {
    person(batch, model.paint);
    dressWalker(batch, model);
  }
  const geometry = batch.geometry();
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  // Accessory envelopes count toward the width/length used by simulation. Recenter
  // asymmetric loads together with the limb anchors, so wheels and feet remain attached.
  const sx = model.width / (max.x - min.x),
    sz = model.length / (max.z - min.z);
  const cx = (min.x + max.x) / 2,
    cz = (min.z + max.z) / 2;
  const sy =
    model.frame === 'short' && model.group === 'person'
      ? 0.86
      : model.frame === 'tall' && model.group === 'person'
        ? 1.08
        : 1;
  geometry.translate(-cx, 0, -cz);
  geometry.scale(sx, sy, sz);
  geometry.userData.bodyTransform = { sx, sy, sz, cx, cz };
  if (axles)
    geometry.userData.axles = {
      radius: axles.radius,
      front: (axles.front + cz) * sz,
      rear: (axles.rear + cz) * sz,
    };
  return geometry;
}
export function buildHealthPickup() {
  const b = new Batch();
  b.box(0, 0.37, 0, 0.99, 0.7, 0.54, '#176454');
  b.box(0, 0.40, 0, 1.05, 0.56, 0.59, '#24bf95');
  b.box(0, 0.72, 0, 0.94, 0.085, 0.5, '#8df3ce');
  for (const side of [-1, 1]) {
    b.box(side * 0.19, 0.82, 0, 0.085, 0.15, 0.11, '#e5ffe1');
    b.box(side * 0.37, 0.66, -0.282, 0.11, 0.13, 0.06, '#ffcf76');
  }
  b.box(0, 0.90, 0, 0.46, 0.085, 0.11, '#e5ffe1');
  // Raised pixel heart on both faces of the case.
  for (const face of [-0.3, 0.3]) {
    for (const side of [-1, 1]) b.box(side * 0.12, 0.54, face, 0.15, 0.075, 0.034, '#fff4de');
    b.box(0, 0.46, face, 0.49, 0.12, 0.034, '#fff4de');
    b.box(0, 0.36, face, 0.34, 0.085, 0.034, '#fff4de');
    b.box(0, 0.28, face, 0.18, 0.085, 0.034, '#fff4de');
    b.box(0, 0.21, face, 0.075, 0.07, 0.034, '#fff4de');
  }
  return b.geometry();
}
export function buildVehicle(type, i = 0, modelId = null) {
  const model = fleetModel(modelId);
  if (model && model.type === type) return buildFleetVehicle(model);
  const b = new Batch();
  i = Math.abs(i | 0);
  if (type === 'island') refugeIsland(b);
  else if (['scooter', 'player', 'delivery'].includes(type)) scooter(b, type, i);
  else if (type === 'bicycle' || type === 'ebike') bicycle(b, type === 'ebike', i);
  else if (type === 'pedestrian') person(b, i);
  else if (type === 'cones') {
    b.box(0, 0.055, 0, 0.48, 0.11, 0.48, '#394552');
    for (let k = 0; k < 6; k++)
      b.box(
        0,
        0.15 + k * 0.091,
        0,
        0.34 - k * 0.046,
        0.1,
        0.34 - k * 0.046,
        k === 2 || k === 4 ? '#fff2cd' : '#f58f47',
      );
  } else if (type === 'barrier') {
    for (const s of [-1, 1]) {
      b.box(s * 0.72, 0.39, 0, 0.13, 0.78, 0.13, '#798790');
      b.box(s * 0.72, 0.065, 0, 0.33, 0.13, 0.54, dark);
    }
    b.box(0, 0.54, 0, 1.96, 0.44, 0.18, '#f4a450');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        b.box(-0.82 + i * 0.35 + j * 0.059, 0.4 + j * 0.12, -0.093, 0.15, 0.125, 0.024, '#443a45');
    for (const s of [-1, 1]) b.box(s * 0.77, 0.84, 0, 0.14, 0.11, 0.14, '#ffdf83');
  } else if (type === 'debris') {
    b.box(0, 0.24, 0, 1.04, 0.47, 0.74, '#b68465');
    b.box(0, 0.482, 0, 0.18, 0.013, 0.76, '#e6c899');
    b.box(0, 0.24, -0.374, 0.18, 0.46, 0.011, '#d9b688');
    b.front(0.28, 0.25, -0.38, 0.18, 0.14, '#f6d3a7');
  } else if (type === 'pothole') {
    for (const [x, z, w, l, col] of [
      [0, 0, 1.26, 0.61, '#3c4050'],
      [-0.09, 0, 0.98, 0.92, '#444b58'],
      [0.09, -0.03, 0.76, 0.65, '#323848'],
      [0.09, 0.1, 0.52, 0.25, '#727e88'],
    ])
      b.top(x, 0.024 + (1.3 - w) * 0.012, z, w, l, col);
  } else vehicle(b, sizes[type] ? type : 'car', i);
  return b.geometry();
}
