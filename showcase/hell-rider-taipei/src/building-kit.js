// These are structural kits. Each part emits world-scale geometry in the local
// coordinate system of a street frontage; facade decoration shares the city atlas.
import { neighborhoodDesigns, neighborhoodParts } from './neighborhood-architecture.js';

const brick = '#af614e',
  pale = '#e3cea1',
  jade = '#538279',
  wood = '#77543e';
const iron = '#52676a',
  tin = '#9aafac',
  tile = '#528387',
  cream = '#d6c9ae';
const green = '#6b8b59',
  dark = '#415558',
  glass = '#88aeae',
  ochre = '#ca995f';
const red = '#ae4d41',
  sides = [-1, 1];

export const buildingParts = {
  ...neighborhoodParts,
  steppedCrest({ q, w, h, f }) {
    for (let i = 0; i < 3; i++) {
      const span = w * (0.82 - i * 0.22),
        y = h + 0.45 + i * 0.59;
      q.b(0, y, f - 0.13, span, 0.76, 0.7, brick);
      q.b(0, y + 0.41, f - 0.1, span + 0.35, 0.15, 0.81, pale);
    }
    q.f(0, h + 1.55, f + 0.25, w * 0.17, 0.59, 0, 'kit-flower');
  },
  arcadedHead({ q, w, f }) {
    const bay = w / 3;
    for (let i = -1; i <= 1; i++) {
      const x = i * bay;
      for (const side of sides) {
        q.b(x + side * bay * 0.43, 1.57, f + 0.47, Math.min(0.63, bay * 0.15), 2.72, 0.68, brick);
        q.r(x + side * bay * 0.31, 2.71, f + 0.48, bay * 0.32, 0.38, 0.7, pale, 0, -side * 0.46);
      }
      q.b(x, 2.93, f + 0.49, bay * 0.35, 0.36, 0.71, pale);
    }
  },
  pilaster({ q, w, h, f }) {
    for (const s of sides) {
      q.b(s * w * 0.46, (h + 4) / 2, f + 0.1, 0.39, h - 3.7, 0.4, brick);
      q.b(s * w * 0.46, h - 0.16, f + 0.18, 0.74, 0.49, 0.55, pale);
    }
  },
  swallowGable({ q, w, h, d, f }) {
    for (const s of sides) {
      q.r(s * w * 0.25, h + 0.79, 0, w * 0.52, 0.37, d + 0.35, '#626e65', 0, -s * 0.12);
      q.r(s * w * 0.4, h + 0.95, f - 0.3, w * 0.23, 0.28, 0.62, '#a55140', 0, s * 0.34);
      q.b(s * w * 0.49, h + 1.42, f - 0.3, 0.22, 0.56, 0.53, pale);
    }
  },
  latticeBay({ q, w, h, f }) {
    for (const s of sides) {
      const x = s * w * 0.28,
        y = (h + 4.3) / 2,
        hh = Math.min(4, h - 3.9);
      q.b(x, y, f + 0.29, w * 0.34, hh, 0.61, wood);
      q.f(x, y, f + 0.605, w * 0.32, hh * 0.9, 0, 'kit-lattice');
      q.b(x, y + hh * 0.5, f + 0.39, w * 0.38, 0.21, 0.92, pale);
    }
  },
  timberEaves({ q, w, h, f }) {
    q.r(0, h - 0.14, f + 0.53, w + 0.25, 0.22, 1.38, jade, 0.13);
    for (let i = -2; i <= 2; i++) q.b(i * w * 0.2, h - 0.42, f + 0.36, 0.32, 0.46, 0.97, wood);
  },
  cageBalcony({ q, w, h, f }) {
    const y = Math.min(h - 0.25, 6.5),
      width = w * 0.73;
    q.b(0, y - 1.05, f + 0.67, width, 0.26, 1.44, cream);
    q.b(0, y + 0.87, f + 0.67, width + 0.2, 0.18, 1.53, tin);
    for (let i = -3; i <= 3; i++) q.b((width * i) / 6.25, y - 0.01, f + 1.33, 0.084, 1.88, 0.11, iron);
    q.b(0, y - 0.32, f + 1.32, width, 0.12, 0.13, tin);
  },
  tiledStair({ q, w, h, f }) {
    const x = w * 0.31,
      y = (h + 4.1) / 2,
      hh = h - 3.9;
    q.b(x, y, f + 0.12, w * 0.22, hh, 0.45, jade);
    q.f(x, y, f + 0.355, w * 0.21, hh * 0.97, 0, 'kit-breeze');
  },
  laundryRail({ q, w, h, f }) {
    const y = h + 1.37;
    for (const s of sides) q.b(s * w * 0.29, y - 0.46, f - 0.32, 0.11, 1.21, 0.13, iron);
    q.b(0, y + 0.14, f - 0.32, w * 0.61, 0.08, 0.11, tin);
    for (let i = -1; i <= 1; i++)
      q.b(i * w * 0.19, y - 0.34, f - 0.29, w * 0.13, 0.93, 0.09, [jade, pale, '#c67d70'][i + 1]);
  },
  sawtoothRoof({ q, w, h, d }) {
    const bay = w / 3,
      lift = Math.min(bay * 0.27, 2.7);
    for (let i = -1; i <= 1; i++) {
      const x = i * bay;
      q.b(x + bay * 0.44, h + lift / 2, 0, bay * 0.11, lift, d * 0.95, glass);
      q.r(x, h + lift / 2 + 0.22, 0, Math.hypot(bay, lift), 0.28, d + 0.35, iron, 0, Math.atan2(lift, bay));
    }
  },
  rollerDoor({ q, w, f }) {
    q.b(0, 1.61, f - 0.83, w * 0.72, 2.55, 0.22, iron);
    q.f(0, 1.6, f - 0.705, w * 0.7, 2.46, 0, 'kit-shutter');
    q.b(0, 2.9, f - 0.76, w * 0.77, 0.37, 0.46, tin);
  },
  steelPortal({ q, w, h, f }) {
    for (const s of sides) {
      q.b(s * w * 0.43, h / 2, f + 0.1, 0.39, h, 0.41, '#997053');
      q.r(s * w * 0.34, h - 0.72, f + 0.18, Math.min(w * 0.23, 3), 0.18, 0.34, iron, 0, s * 0.48);
    }
    q.b(0, h - 0.25, f + 0.14, w * 0.89, 0.42, 0.43, iron);
  },
  monitorRoof({ q, w, h, d }) {
    q.b(0, h + 0.77, 0, w * 0.55, 1.47, d * 0.84, glass);
    q.b(0, h + 1.57, 0, w * 0.62, 0.21, d * 0.92, tin);
    for (let i = -1; i <= 1; i++) q.b(i * w * 0.17, h + 0.78, d * 0.422, 0.15, 1.49, 0.13, iron);
  },
  kilnStack({ q, w, h, d }) {
    q.b(-w * 0.34, h + 1.63, -d * 0.27, 0.87, 3.31, 0.96, brick);
    q.b(-w * 0.34, h + 3.39, -d * 0.27, 1.22, 0.31, 1.27, cream);
  },
  hoodVent({ q, w, h, f }) {
    for (const s of sides) {
      const x = s * w * 0.29,
        y = (h + 4) / 2;
      q.b(x, y, f + 0.16, w * 0.25, Math.min(2.8, h - 4), 0.4, dark);
      for (const i of [-1, 0, 1]) q.r(x, y + i * 0.34, f + 0.42, w * 0.26, 0.12, 0.55, tin, -0.42);
    }
  },
  cornerBay({ q, w, h, f }) {
    const bh = Math.min(4.2, h - 3.9),
      x = w * 0.28,
      y = h - bh * 0.5;
    for (const [s, t] of [
      [1, 0.33],
      [0.9, 0.65],
      [0.65, 0.94],
    ]) {
      q.b(x, y, f + t, w * 0.34 * s, bh, 0.68, glass);
      q.b(x, y + bh * 0.5, f + t, w * 0.35 * s, 0.2, 0.75, cream);
      q.b(x, y - bh * 0.5, f + t, w * 0.35 * s, 0.22, 0.75, cream);
    }
  },
  terrazzoFin({ q, w, h, f }) {
    const x = -w * 0.32;
    for (let i = 0; i < 3; i++)
      q.b(x + i * 0.33, (h + 3.5 + i * 0.45) / 2, f + 0.31, 0.2, h - 2.9 + i * 0.45, 0.58, pale);
  },
  ribbonBand({ q, w, h, f }) {
    const y = (h + 4.4) / 2;
    q.b(0, y, f + 0.12, w * 0.92, 1.42, 0.43, dark);
    q.f(0, y, f + 0.35, w * 0.91, 1.23, 0, 'kit-ribbon');
    q.b(0, y - 0.77, f + 0.42, w * 0.95, 0.17, 0.86, cream);
  },
  butterflyRoof({ q, w, h, d }) {
    const lift = Math.min(w * 0.09, 1.85),
      run = w / 2;
    for (const s of sides)
      q.r(
        (s * w) / 4,
        h + lift / 2 + 0.25,
        0,
        Math.hypot(run, lift),
        0.33,
        d + 0.47,
        jade,
        0,
        s * Math.atan2(lift, run),
      );
    q.b(0, h + 0.37, 0, 0.5, 0.31, d + 0.68, tin);
  },
  splayedSupports({ q, w, h, f }) {
    const len = Math.min(h - 0.5, 7),
      delta = Math.min(w * 0.08, 1.2);
    for (const s of sides)
      q.r(
        s * w * 0.39,
        0.3 + len / 2,
        f + 0.46,
        0.49,
        Math.hypot(len, delta),
        0.7,
        cream,
        0,
        -s * Math.atan2(delta, len),
      );
  },
  breezeScreen({ q, w, h, f }) {
    const hh = Math.min(h - 4, 4.5),
      x = -w * 0.21;
    q.b(x, h - hh / 2, f + 0.46, w * 0.45, hh, 0.35, ochre);
    q.f(x, h - hh / 2, f + 0.65, w * 0.43, hh * 0.94, 0, 'kit-breeze');
  },
  stairTower({ q, w, h, d, f }) {
    const x = w * 0.32;
    q.b(x, (h + 2.1) / 2, f - 0.74, w * 0.25, h + 2, 1.53, tile);
    q.b(x, h + 2.16, f - 0.75, w * 0.28, 0.23, 1.79, pale);
    q.f(x, (h + 5) / 2, f + 0.042, w * 0.17, h - 3, 0, 'kit-breeze');
  },
  clinicCross({ q, w, h, f }) {
    const x = w * 0.32,
      y = h + 0.72;
    q.b(x, y, f + 0.12, 1.28, 0.41, 0.24, cream);
    q.b(x, y, f + 0.13, 0.41, 1.27, 0.25, cream);
  },
  clockDrum({ q, w, h, f }) {
    q.b(0, h + 0.85, f - 0.26, 2.09, 1.82, 1.12, brick);
    q.f(0, h + 0.81, f + 0.313, 1.44, 1.44, 0, 'kit-clock');
    q.b(0, h + 1.83, f - 0.26, 2.35, 0.24, 1.32, pale);
  },
  foldedEave({ q, w, f }) {
    for (const s of sides) q.r(s * w * 0.22, 3.14, f + 0.55, w * 0.46, 0.21, 1.66, jade, 0, s * 0.075);
  },
  decoCrown({ q, w, h, f }) {
    for (let i = -2; i <= 2; i++) {
      const rise = 2.7 - Math.abs(i) * 0.69,
        x = i * w * 0.126;
      q.b(x, h + rise / 2, f - 0.18, w * 0.128, rise, 0.89, '#a96e60');
      q.b(x, h + rise / 2 + 0.15, f + 0.28, 0.17, rise, 0.15, pale);
    }
  },
  bulbMarquee({ q, w, f }) {
    q.b(0, 3.03, f + 0.66, w * 0.87, 0.62, 1.62, '#a74d43');
    q.b(0, 3.36, f + 0.67, w * 0.9, 0.12, 1.64, pale);
    for (let i = -3; i <= 3; i++) q.b(i * w * 0.12, 2.98, f + 1.49, 0.17, 0.17, 0.09, '#ffe5a4');
  },
  barrelRoof({ q, w, h, d }) {
    const half = w * 0.5,
      lift = Math.min(w * 0.16, 3.2);
    // Slopes meet at the same sampled vault profile, including on wide market halls.
    for (let i = 0; i < 6; i++) {
      const a = -1 + i / 3,
        b = a + 1 / 3;
      const l = lift * Math.sqrt(Math.max(0, 1 - a * a)),
        r = lift * Math.sqrt(Math.max(0, 1 - b * b));
      const run = half * (b - a),
        x = ((a + b) * half) / 2;
      q.r(
        x,
        h + 0.21 + (l + r) / 2,
        0,
        Math.hypot(run, r - l) + 0.15,
        0.27,
        d + 0.46,
        jade,
        0,
        Math.atan2(r - l, run),
      );
      if (l + r > 0.3) q.b(x, h + (l + r) / 4, d / 2 - 0.15, run + 0.04, (l + r) / 2, 0.23, '#89aaa1');
    }
  },
  marketBlinds({ q, w, f }) {
    for (let i = -1; i <= 1; i++) {
      const x = i * w * 0.29;
      q.r(x, 2.75, f + 0.81, w * 0.245, 0.16, 1.12, '#b77954', 0.27);
      q.b(x, 2.43, f + 1.38, w * 0.245, 0.53, 0.12, i === 0 ? jade : ochre);
    }
  },
  dryingPorch({ q, w, h, f }) {
    const y = h + 1.48;
    for (const s of sides) q.b(s * w * 0.4, y - 0.72, f - 0.55, 0.2, 1.52, 0.24, iron);
    q.r(0, y, f - 0.49, w * 0.88, 0.21, 2.17, tin, 0.13);
  },
  portholes({ q, w, h, f }) {
    for (const s of sides) {
      const x = s * w * 0.26,
        y = Math.min(h - 0.59, 5.8),
        sz = Math.min(1.62, w * 0.19);
      // Octagonal rims are an inset painted on a projecting porcelain tile surround.
      q.b(x, y, f + 0.19, sz * 1.09, sz * 1.09, 0.44, pale);
      q.f(x, y, f + 0.423, sz, sz, 0, 'kit-porthole');
    }
  },
  ridgeRoof({ q, w, h, d }) {
    const half = d / 2 + 0.31,
      lift = Math.min(d * 0.21, 2.5);
    for (const s of sides)
      q.r(
        0,
        h + lift / 2 + 0.2,
        (s * half) / 2,
        w + 0.38,
        0.29,
        Math.hypot(half, lift),
        '#ac684e',
        s * Math.atan2(lift, half),
      );
    q.b(0, h + lift + 0.27, 0, w + 0.55, 0.34, 0.48, '#774c3c');
  },
  flowerRail({ q, w, h, f }) {
    const y = Math.min(h - 0.5, 5.35);
    q.b(0, y - 0.55, f + 0.58, w * 0.76, 0.2, 1.27, cream);
    q.b(0, y - 0.08, f + 1.14, w * 0.72, 0.83, 0.19, jade);
    q.f(0, y - 0.08, f + 1.245, w * 0.7, 0.69, 0, 'kit-flower');
  },
  terraceSuite({ q, w, h, d }) {
    q.b(-w * 0.14, h + 1.2, -d * 0.11, w * 0.64, 2.31, d * 0.63, glass);
    q.b(-w * 0.14, h + 2.43, -d * 0.11, w * 0.67, 0.19, d * 0.68, cream);
    q.b(-w * 0.21, h + 3.05, -d * 0.17, w * 0.4, 1.2, d * 0.37, glass);
    q.b(-w * 0.21, h + 3.72, -d * 0.17, w * 0.43, 0.16, d * 0.4, cream);
  },
  concreteFins({ q, w, h, f }) {
    for (let i = -2; i <= 2; i++) q.b(i * w * 0.19, (h + 4.2) / 2, f + 0.43, 0.26, h - 3.8, 0.95, cream);
  },
  sailRoof({ q, w, h, d }) {
    const run = w * 0.97,
      lift = Math.min(w * 0.16, 3.6);
    q.r(
      0,
      h + lift / 2 + 0.23,
      0,
      Math.hypot(run, lift),
      0.38,
      d * 1.02,
      '#637e89',
      0,
      Math.atan2(lift, run),
    );
    for (const z of [-d * 0.43, d * 0.43]) q.b(w * 0.44, h + lift * 0.48, z, 0.33, lift, 0.39, cream);
  },
  muralFrame({ q, w, h, f }) {
    const hh = Math.min(h - 4, 5.8),
      x = w * 0.21,
      y = h - hh / 2;
    q.b(x, y, f + 0.18, w * 0.46, hh, 0.45, cream);
    q.f(x, y, f + 0.413, w * 0.43, hh * 0.94, 0, 'kit-mural');
  },
  plantedDeck({ q, w, h, f }) {
    const count = h > 13 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const y = 4.7 + ((i + 0.25) * (h - 5)) / count;
      q.b(0, y, f + 0.56, w * 0.89, 0.34, 1.31, cream);
      for (const s of sides) {
        q.b(s * w * 0.27, y + 0.31, f + 1.01, w * 0.29, 0.58, 0.43, '#a47c61');
        q.b(s * w * 0.27, y + 0.73, f + 1.01, w * 0.27, 0.43, 0.48, green);
      }
    }
  },
  doubleBay({ q, w, h, f }) {
    const hh = Math.max(1, h - 4.7);
    for (const s of sides) {
      const x = s * w * 0.3,
        y = 4.45 + hh / 2;
      q.b(x, y, f + 0.37, w * 0.23, hh, 0.87, tile);
      q.f(x, y, f + 0.817, w * 0.21, hh * 0.93, 0, 'kit-ribbon');
    }
  },
  condenserRack({ q, w, h, d }) {
    const x = -w / 2 - 0.28,
      y = Math.min(h - 0.8, 6.4);
    q.b(x, y - 0.53, d * 0.11, 0.73, 0.14, d * 0.45, iron);
    for (const s of sides) {
      const z = d * (0.11 + s * 0.12);
      q.b(x, y, z, 0.56, 0.89, d * 0.19, cream);
      for (let i = -1; i <= 1; i++) q.b(x - 0.29, y + i * 0.17, z, 0.06, 0.075, d * 0.14, iron);
    }
  },
  sideLouvres({ q, w, h, d }) {
    const x = -w / 2 - 0.26,
      hh = Math.min(3.2, h - 3.25),
      y = h - hh / 2;
    for (const s of sides) q.b(x + 0.13, y, s * d * 0.25, 0.23, hh, 0.18, iron);
    for (let i = 0; i < 4; i++) q.r(x, y + ((i - 1.5) * hh) / 4, 0, 0.74, 0.11, d * 0.62, tin, 0, -0.27);
  },
  steelStair({ q, w, h, d }) {
    const x = -w / 2 - 0.33,
      height = Math.min(h - 0.8, 4.4),
      run = d * 0.76;
    for (let i = 0; i < 9; i++)
      q.b(x, 0.3 + ((i + 1) * height) / 9, run * (i / 9 - 0.45), 0.77, 0.17, run / 9 + 0.12, iron);
    q.r(x - 0.35, 1.18 + height / 2, 0, 0.09, 0.09, Math.hypot(run, height), tin, -Math.atan2(height, run));
    q.b(x, height + 0.24, d * 0.42, 0.85, 0.18, d * 0.16, iron);
  },
  solarHeater({ q, w, h, d }) {
    const x = w * 0.24,
      z = -d * 0.28,
      width = Math.min(2.7, w * 0.31);
    for (const s of sides) q.b(x + s * width * 0.4, h + 0.47, z, 0.14, 0.81, 0.21, iron);
    q.b(x, h + 1.07, z - 0.29, width, 0.56, 0.61, tin);
    q.r(x, h + 0.63, z + 0.48, width, 0.14, 1.44, '#527984', 0.45);
    q.r(x, h + 0.695, z + 0.46, 0.07, 0.13, 1.45, cream, 0.45);
  },
  sideTrellis({ q, w, h, d }) {
    const x = -w / 2 - 0.22,
      hh = Math.min(h - 3.2, 4);
    for (const s of sides) q.b(x, h - hh / 2, d * (0.16 + s * 0.17), 0.12, hh, 0.13, wood);
    for (let i = 0; i < 4; i++) {
      const y = h - (hh * (i + 0.4)) / 4;
      q.b(x, y, d * 0.16, 0.13, 0.11, d * 0.41, wood);
      q.b(x - 0.12, y - 0.09, d * (i % 2 ? 0.09 : 0.25), 0.29, hh * 0.24, d * 0.19, green);
    }
  },
};

export const buildingKits = {
  brick: ['三開間紅磚街屋', '永安餅舖', brick, 'steppedCrest', 'arcadedHead', 'pilaster'],
  herb: ['燕尾山牆茶行', '山嵐茶行', '#a1866a', 'swallowGable', 'latticeBay', 'timberEaves'],
  walkup: ['鐵窗花老公寓', '巷仔口', '#a8a998', 'cageBalcony', 'tiledStair', 'laundryRail'],
  works: ['鋸齒頂鐵工廠', '東光五金', '#939d96', 'sawtoothRoof', 'rollerDoor', 'steelPortal'],
  mill: ['通風天窗碾米廠', '金穗米行', '#b49679', 'monitorRoof', 'kilnStack', 'hoodVent'],
  cafe: ['圓角磨石子冰室', '寶島冰室', '#c3b69d', 'cornerBay', 'terrazzoFin', 'ribbonBand'],
  hall: ['蝶翼頂活動中心', '里民活動中心', '#bda77f', 'butterflyRoof', 'splayedSupports', 'breezeScreen'],
  clinic: ['磁磚塔樓診所', '安和聯合診所', tile, 'stairTower', 'clinicCross', 'ribbonBand'],
  post: ['鐘樓郵務所', '信義郵務所', '#b8987c', 'clockDrum', 'foldedEave', 'pilaster'],
  cinema: ['階梯冠頂戲院', '光明戲院', '#b58874', 'decoCrown', 'bulbMarquee', 'terrazzoFin'],
  market: ['拱頂公有市場', '福德生鮮商場', '#b5a988', 'barrelRoof', 'marketBlinds', 'hoodVent'],
  laundry: ['曬衣棚洗衣店', '信義洗衣', '#92a7a2', 'dryingPorch', 'laundryRail', 'portholes'],
  house: ['紅瓦花磚透天厝', '日光商行', '#bda48d', 'ridgeRoof', 'flowerRail', 'latticeBay'],
  office: ['退台百葉商辦', '松高商務中心', '#749494', 'terraceSuite', 'concreteFins', 'ribbonBand'],
  gallery: ['斜頂馬賽克藝廊', '青田書屋', '#a69a88', 'sailRoof', 'muralFrame', 'concreteFins'],
  flats: ['花台雙凸窗國宅', '安居國宅', '#9fafa2', 'doubleBay', 'plantedDeck', 'breezeScreen'],
};
const facadeColors = {
  brick: '#b07963', timber: '#96775e', tile: '#a2b5a5', tin: '#929e99',
  terrazzo: '#c8b79c', porcelain: '#a4bfb5', concrete: '#b1a28f', glass: '#7b9c99',
};
for (const [id, type, sign, facade, roof, bays, entry] of neighborhoodDesigns) {
  buildingKits[id] = [type, sign, facadeColors[facade], roof, bays, entry];
}
export const buildingSigns = Object.values(buildingKits).map(([, name]) => name);
const districtKits = {
  central: [
    'walkup',
    'house',
    'cafe',
    'laundry',
    'brick',
    'herb',
    'post',
    'cinema',
    'works',
    'clinic',
    'hall',
    'mill',
  ],
  tower: ['office', 'flats', 'gallery', 'office', 'hall', 'clinic', 'cinema', 'terraceOffice', 'broadcast'],
  yongji: [
    'brick', 'herb', 'cafe', 'mill', 'house', 'post', 'cinema', 'gallery', 'walkup', 'office',
    'pickles', 'bakery', 'dryGoods', 'radio', 'printshop', 'tailor', 'incense', 'puppets', 'bindery',
    'florist', 'photo', 'watch', 'library', 'sweets', 'feedmill', 'carpenter', 'terraceOffice',
  ],
  yongchun: [
    'walkup', 'laundry', 'works', 'clinic', 'market', 'flats', 'herb', 'cafe', 'post',
    'produce', 'noodleWorks', 'pharmacy', 'feedmill', 'dryGoods', 'cycle', 'sweets', 'pickles',
    'water', 'broadcast', 'printshop', 'pottery', 'bakery', 'daycare', 'liftFlats', 'hostel',
  ],
  wuxing: [
    'house', 'flats', 'gallery', 'walkup', 'works', 'mill', 'laundry', 'hall', 'office', 'market',
    'terraces', 'hostel', 'dorm', 'dryingHouse', 'liftFlats', 'terraceOffice', 'dance', 'pottery',
    'nursery', 'daycare', 'library', 'incense', 'cycle', 'carpenter', 'water', 'radio',
  ],
};
export function streetKit(district, seed) {
  const kits = districtKits[district];
  return kits[Math.abs(seed) % kits.length];
}
// Each shell keeps its identifying structure. A switchable bay and an
// independently selected service attachment occupy separate physical zones.
const kitSockets = {
  brick: [2, ['flowerRail', 'tiledStair', 'latticeBay'], 'flat'],
  herb: [1, ['flowerRail', 'tiledStair', 'portholes'], 'home'],
  walkup: [2, ['dryingPorch', 'monitorRoof', 'terraceSuite'], 'home'],
  works: [2, ['hoodVent', 'pilaster', 'concreteFins'], 'works'],
  mill: [1, ['rollerDoor', 'steelPortal', 'pilaster'], 'works'],
  cafe: [1, ['portholes', 'pilaster', 'foldedEave'], 'flat'],
  hall: [2, ['muralFrame', 'flowerRail', 'ribbonBand'], 'civic'],
  clinic: [2, ['hoodVent', 'concreteFins', 'portholes'], 'flat'],
  post: [1, ['arcadedHead', 'marketBlinds', 'flowerRail'], 'flat'],
  cinema: [2, ['portholes', 'pilaster', 'ribbonBand'], 'civic'],
  market: [2, ['steelPortal', 'tiledStair', 'latticeBay'], 'works'],
  laundry: [2, ['rollerDoor', 'hoodVent', 'latticeBay'], 'flat'],
  house: [1, ['portholes', 'plantedDeck', 'cageBalcony'], 'home'],
  office: [1, ['doubleBay', 'muralFrame', 'splayedSupports'], 'civic'],
  gallery: [2, ['splayedSupports', 'flowerRail', 'foldedEave'], 'civic'],
  flats: [2, ['tiledStair', 'laundryRail', 'rollerDoor'], 'flat'],
};
// Front bays and roof shapes define the new shells. Their entrance can change
// independently of the equipment on the side wall.
for (const [id, , , facade, , , entry] of neighborhoodDesigns) {
  const span = entry.match(/^[a-z]+/)[0];
  const alternatives = ['Arcade', 'Sail', 'Portal', 'Steps', 'Lightbox', 'Grille']
    .map((style) => span + style).filter((part) => part !== entry);
  const group = facade === 'tin' ? 'works' : facade === 'timber' ? 'home' : 'flat';
  kitSockets[id] = [2, alternatives, group];
}
const attachments = {
  flat: [null, 'solarHeater', 'condenserRack', 'sideTrellis'],
  home: [null, 'sideTrellis', 'condenserRack', 'sideLouvres'],
  works: [null, 'steelStair', 'condenserRack', 'sideLouvres'],
  civic: [null, 'sideLouvres', 'sideTrellis', 'steelStair'],
};
const districtSalt = { xinyi: 29, yongji: 47, yongchun: 71, wuxing: 97 };
export function buildingAssembly(kit, seed = null, district = 'xinyi') {
  const modules = buildingKits[kit].slice(3);
  if (seed === null) return modules;
  const [socket, alternatives, group] = kitSockets[kit];
  const options = [modules[socket], ...alternatives];
  let bits = Math.imul(seed + districtSalt[district], 0x45d9f3b);
  bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
  bits = (bits ^ (bits >>> 16)) >>> 0;
  modules[socket] = options[bits % options.length];
  const attachment = attachments[group][(bits >>> 9) % attachments[group].length];
  if (attachment) modules.push(attachment);
  return modules;
}
export function assembleBuilding(kit, q, w, d, h, modules = buildingAssembly(kit)) {
  for (const part of modules) buildingParts[part]({ q, w, d, h, f: d / 2 });
}
