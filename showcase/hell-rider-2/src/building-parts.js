import { atlasTile as t } from './scenery-art.js';
import { buildingSignTile, finishes } from './building-catalog.js';

const shadeCache = new Map();
function nightTone(hex) {
  if (!shadeCache.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    const rgb = [((n >> 16) & 255) * 0.53 + 10, ((n >> 8) & 255) * 0.49 + 10, (n & 255) * 0.59 + 17];
    shadeCache.set(
      hex,
      '#' + rgb.map((v) => Math.min(255, Math.round(v)).toString(16).padStart(2, '0')).join(''),
    );
  }
  return shadeCache.get(hex);
}

function massing(c, form) {
  const { box, w, h, depth, wall, trim, texture } = c;
  // Local x starts at the arcade line and grows into the parcel.
  const shell = (from, to, base, top, offset = 0, span = w) =>
    box((from + to) / 2, (base + top) / 2, offset, to - from, top - base, span, wall, texture);
  const pier = (x, y, z, wide, height) => box(x, y, z, wide, height, wide, trim);
  if (form === 'court' || form === 'temple') {
    shell(1.9, depth, 0.18, h);
    for (const sign of [-1, 1]) {
      shell(0.2, 2.1, 0.18, h * 0.73, sign * w * 0.39, w * 0.21);
      box(0.1, 0.58, sign * w * 0.32, 0.22, 0.79, w * 0.29, wall, texture);
    }
    box(1.15, 0.19, 0, 2.5, 0.12, w * 0.85, trim);
    if (form === 'temple')
      for (const sign of [-1, 1]) {
        pier(0.42, 1.52, sign * w * 0.23, 0.29, 2.8);
        box(0.43, 2.95, sign * w * 0.23, 0.76, 0.22, 0.78, trim);
      }
    return 1.9;
  }
  if (form === 'tower' || form === 'terrace') {
    const lobby = form === 'tower' ? 3.9 : 3.55;
    shell(0.2, depth, 0.18, lobby);
    shell(form === 'tower' ? 0.79 : 1.1, depth, lobby, h, w * 0.065, w * 0.84);
    box(0.4, lobby, 0, 0.9, 0.22, w + 0.04, trim);
    if (form === 'tower') shell(depth * 0.58, depth, h, h + 1.45, -w * 0.13, w * 0.53);
    return 0.2;
  }
  if (form === 'split') {
    shell(0.16, depth, 0.18, h, -w * 0.22, w * 0.55);
    shell(1.05, depth, 0.18, h * 0.75, w * 0.27, w * 0.43);
    box(0.45, 2.92, 0, 0.63, 0.15, w * 0.47, trim);
    return 0.16;
  }
  if (form === 'deck') {
    shell(depth * 0.67, depth, 0, h);
    const decks = Math.max(2, Math.round(h / 2.5));
    for (let i = 0; i <= decks; i++) box(depth / 2, (i * h) / decks + 0.14, 0, depth, 0.2, w, trim);
    for (const z of [-w * 0.43, 0, w * 0.43]) pier(0.22, h / 2, z, 0.36, h);
    return depth * 0.67;
  }
  if (form === 'arcade' || form === 'corner' || form === 'civic') {
    const lobby = 2.9;
    shell(1.45, depth, 0.18, lobby);
    shell(0.04, depth, lobby, h);
    for (const sign of [-1, 1]) pier(0.24, 1.52, sign * w * 0.43, form === 'civic' ? 0.55 : 0.32, lobby);
    box(0.13, lobby, 0, 0.58, 0.24, w + 0.1, trim);
    if (form === 'corner') box(0.41, h * 0.67, -w * 0.46, 0.94, h * 0.53, 0.65, trim);
    return 1.45;
  }
  if (form === 'pavilion') {
    // Freestanding kiosk with a covered walkway on three sides.
    shell(2.15, depth - 0.38, 0.18, h, 0, w * 0.68);
    for (const z of [-w * 0.44, w * 0.44]) {
      pier(0.14, h / 2, z, 0.22, h);
      pier(depth * 0.58, h / 2, z, 0.22, h);
      box(depth / 2, h - 0.17, z, depth, 0.27, 0.26, trim);
    }
    return 2.15;
  }
  if (form === 'hall' || form === 'garage') {
    shell(2.3, depth, 0.18, h);
    for (const z of [-w * 0.45, w * 0.45]) {
      shell(0.22, 2.5, 0.18, h, z, 0.34);
      pier(0.14, h / 2, z, 0.31, h);
    }
    box(0.78, h, 0, 1.77, 0.27, w, trim);
    if (form === 'garage') box(0.12, h * 0.89, 0, 0.18, h * 0.19, w * 0.87, wall, t.shutter);
    return 2.3;
  }
  shell(0.15, depth, 0.18, h);
  if (form === 'slab') {
    // Projecting common stairwell on the party-wall end.
    box(depth * 0.42, h * 0.52, -w * 0.49, 1.26, h, 0.34, trim);
    box(depth * 0.42, h + 0.49, -w * 0.34, 1.42, 1.03, w * 0.29, wall, texture);
  } else if (form === 'deep') {
    for (const end of [-1, 1]) {
      box(depth * 0.5, h + 0.18, end * w * 0.48, depth, 0.43, 0.19, trim);
      box(0.12, h * 0.5, end * w * 0.46, 0.32, h, 0.25, wall);
    }
  } else if (form === 'shed') {
    for (const end of [-1, 1])
      box(depth * 0.55, h * 0.75, end * w * 0.5, depth * 0.48, 0.51, 0.11, trim, t.shutter);
  }
  return 0.15;
}

function windows(c, facade, form, entrance) {
  const { box, face, w, h, wall, trim, glass, accent } = c;
  const glazing = facade === 'glass' || facade === 'ribbon';
  const upperWall =
    form === 'tower'
      ? 0.78
      : form === 'terrace'
        ? 1.09
        : ['court', 'temple', 'hall', 'garage', 'pavilion'].includes(form)
          ? entrance
          : 0.04;
  const side = upperWall - 0.03;
  const zShift = form === 'tower' || form === 'terrace' ? w * 0.065 : form === 'split' ? -w * 0.22 : 0;
  const width = ['tower', 'terrace'].includes(form) ? w * 0.78 : form === 'split' ? w * 0.5 : w * 0.9;
  const stories = Math.min(6, Math.max(0, Math.round((h - 3.1) / 2.25)));
  const bays = Math.max(1, Math.min(4, Math.floor(width / 1.95)));
  for (let f = 0; f < stories; f++) {
    const y = 3.1 + ((f + 0.5) * (h - 3.1)) / stories;
    if (glazing || facade === 'louver') {
      face(side - 0.01, y, zShift, width, 1.3, glass, glazing ? t.glazing : t.shutter);
      if (facade === 'ribbon') box(side - 0.12, y - 0.63, zShift, 0.26, 0.14, width, trim);
    } else if (facade === 'open') {
      box(0.08, y - 0.42, 0, 0.18, 0.37, width, wall);
      box(-0.05, y - 0.18, 0, 0.12, 0.08, width, accent);
    } else
      for (let j = 0; j < bays; j++) {
        const z = zShift + ((j + 0.5) / bays - 0.5) * width,
          bay = (width / bays) * 0.75;
        face(side - 0.02, y, z, bay, 1.2, glass, facade === 'screen' ? t.screen : t.window);
        if (facade === 'arch' || facade === 'round') {
          box(side - 0.11, y + 0.54, z, 0.21, 0.19, bay + 0.11, trim);
          box(side - 0.1, y + 0.73, z, 0.19, 0.2, bay * 0.73, trim);
          box(side - 0.1, y + 0.88, z, 0.19, 0.13, bay * 0.42, trim);
        } else if (facade === 'grille' || facade === 'lattice') {
          for (const k of [-1, 0, 1]) box(side - 0.14, y, z + k * bay * 0.28, 0.12, 1.11, 0.06, trim);
          box(side - 0.15, y - 0.22, z, 0.14, 0.073, bay, trim);
        } else if (facade === 'balcony' || facade === 'folding') {
          box(side - 0.29, y - 0.55, z, 0.59, 0.12, bay + 0.14, trim);
          box(side - 0.55, y - 0.3, z, 0.12, 0.43, bay + 0.15, wall);
        } else if (facade === 'timber' || facade === 'metal') {
          box(side - 0.11, y + 0.06, z - bay * 0.43, 0.17, 1.32, 0.1, trim);
        }
      }
  }
  if (['vertical', 'fins', 'columns'].includes(facade)) {
    for (let i = 0; i <= bays; i++)
      box(
        side - (facade === 'fins' ? 0.26 : 0.14),
        (h + 2.95) / 2,
        zShift + (i / bays - 0.5) * width,
        facade === 'fins' ? 0.56 : 0.32,
        Math.max(0.45, h - 2.77),
        facade === 'columns' ? 0.32 : 0.14,
        trim,
      );
  }
  // Entrances have their own recess skins; open market halls stay visibly open.
  if (facade !== 'open') {
    const skin =
      facade === 'shutter' || facade === 'metal' ? t.shutter : facade === 'timber' ? t.timber : t.glass;
    face(entrance - 0.024, 1.41, 0, w * 0.74, 2.14, glass, skin);
    box(entrance - 0.07, 1.39, w * 0.13, 0.1, 2.22, 0.09, trim);
  }
  if (facade === 'striped' || facade === 'folding') {
    const spans = 7;
    for (let i = 0; i < spans; i++)
      box(
        -0.44,
        2.59,
        (i + 0.5 - spans / 2) * (w / spans),
        1.21,
        0.17,
        w / spans + 0.01,
        i % 2 ? accent : '#ecddbd',
      );
  }
}
function roof(c, kind) {
  const { box, w, h, depth, wall, trim, accent, night, form } = c;
  const red = night ? '#926766' : '#be785c',
    tin = night ? '#676677' : '#9cafa9';
  // Cap the upper volume, respecting setbacks so roof panels do not hover beyond the parapet.
  const front =
    form === 'tower' ? 0.8 : form === 'terrace' ? 1.1 : form === 'court' || form === 'temple' ? 1.9 : 0;
  const setback = form === 'tower' || form === 'terrace';
  const width = setback ? w * 0.85 : form === 'split' ? w * 0.55 : w;
  const span = depth - front,
    cx = front + span / 2,
    cz = setback ? w * 0.065 : form === 'split' ? -w * 0.22 : 0;
  if (form === 'split')
    box(depth * 0.5 + 0.525, h * 0.75 + 0.08, w * 0.27, depth - 1.05, 0.16, w * 0.44, trim);
  const cap = (y, z, dx, dy, dz, col, tex) => box(cx, y, cz + z, dx, dy, dz, col, tex);
  if (['gable', 'hip', 'swallow', 'vault'].includes(kind)) {
    const levels = kind === 'vault' ? 5 : 4;
    for (let i = 0; i < levels; i++) {
      const dx =
        kind === 'vault'
          ? (span + 0.64) * Math.sqrt(1 - ((i + 0.12) / levels) ** 2)
          : span + 0.64 - (i * span) / (levels + 1);
      const dz = width + 0.32 - (kind === 'hip' ? i * 0.57 : 0);
      cap(
        h + 0.14 + i * 0.24,
        0,
        dx,
        0.31,
        dz,
        kind === 'vault' ? tin : red,
        kind === 'vault' ? t.metal : t.brick,
      );
    }
    cap(h + levels * 0.24 + 0.15, 0, 0.36, 0.23, width * (kind === 'hip' ? 0.68 : 1), trim);
    if (kind === 'swallow') {
      for (const end of [-1, 1])
        for (let j = 0; j < 3; j++)
          box(cx, h + 1.06 + j * 0.23, cz + end * (width * 0.37 + j * 0.23), 0.31, 0.23, 0.51, accent);
      for (const end of [-1, 1])
        box(cx - span * 0.48, h + 0.34, cz + end * width * 0.44, 0.47, 0.39, 0.58, accent);
    }
  } else if (kind === 'step' || kind === 'pediment') {
    for (let i = 0; i < 4; i++)
      box(
        front + 0.15,
        h + 0.21 + i * 0.31,
        cz,
        0.46,
        0.33,
        width * (1 - i * 0.18),
        i % 2 ? wall : trim,
      );
    if (kind === 'pediment') {
      box(front - 0.12, h + 0.66, cz, 0.12, 0.68, 0.84, accent);
      box(front - 0.2, h + 0.66, cz, 0.1, 0.35, 0.4, trim);
    }
  } else if (kind === 'canopy') {
    cap(h + 0.22, 0, span + 2, 0.34, width + 0.35, trim);
    box(front - 0.96, h + 0.2, cz, 0.13, 0.26, width + 0.37, accent);
  } else if (kind === 'saw' || kind === 'light') {
    const n = kind === 'saw' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const z = cz + ((i + 0.5 - n / 2) * width) / n;
      box(cx, h + 0.31, z, span * 0.86, 0.56, (width / n) * 0.76, tin, t.metal);
      box(
        cx,
        h + 0.71,
        z - (width / n) * 0.13,
        span * 0.84,
        0.32,
        (width / n) * 0.48,
        kind === 'light' ? '#9dc8c2' : trim,
        t.glazing,
      );
      box(cx, h + 0.92, z - (width / n) * 0.18, span * 0.9, 0.13, (width / n) * 0.36, tin);
    }
  } else if (kind === 'addition' || kind === 'shed') {
    cap(h + 0.42, width * 0.08, span * 0.66, 0.82, width * 0.57, trim, t.metal);
    cap(h + 0.92, width * 0.08, span * 0.78, 0.17, width * 0.7, tin, t.metal);
  } else if (kind === 'tank' || kind === 'mechanical') {
    const tank = kind === 'tank';
    const color = tank ? '#adbbb8' : '#84949b';
    for (const j of [-1, 1]) {
      const z = cz + j * width * 0.2,
        d = tank ? 0.99 : 1.6;
      box(cx, h + 0.28, z, d * 0.7, 0.53, 0.76, trim);
      box(cx, h + 0.94, z, d, 1.02, 1.02, color, tank ? t.white : t.shutter);
      box(cx, h + 1.46, z, d + 0.05, 0.12, 1.05, trim);
      if (tank) box(cx, h + 0.93, z, d + 0.03, 0.08, 1.06, '#e1ddcb');
    }
  } else if (kind === 'garden' || kind === 'solar') {
    for (let j = 0; j < 3; j++) {
      const z = cz + (j - 1) * width * 0.28;
      box(cx, h + 0.28, z, span * 0.62, 0.46, width * 0.2, trim);
      box(
        cx,
        h + 0.61,
        z,
        span * 0.58,
        0.33,
        width * 0.18,
        kind === 'solar' ? '#46637c' : '#658765',
        kind === 'solar' ? t.glazing : t.white,
      );
    }
  } else if (kind === 'crown' || kind === 'towerlet') {
    for (let j = 0; j < 3; j++)
      cap(
        h + 0.56 + j * 0.7,
        0,
        span * (0.66 - 0.15 * j),
        0.87,
        width * (0.56 - 0.11 * j),
        j === 1 ? accent : trim,
      );
    box(cx, h + 3.19, cz, 0.085, 2.8, 0.085, trim);
  } else if (kind === 'sign') {
    for (const s of [-1, 1]) box(front + 0.23, h + 0.53, cz + s * width * 0.28, 0.22, 1.03, 0.16, trim);
    box(front + 0.2, h + 1.47, cz, 0.28, 1.22, width * 0.77, trim);
    c.face(front + 0.048, h + 1.47, cz, width * 0.73, 1.1, '#ffffff', c.tile);
  } else {
    for (const s of [-1, 1]) box(cx, h + 0.22, cz + s * width * 0.47, span, 0.43, 0.16, trim);
    box(front + 0.1, h + 0.22, cz, 0.18, 0.43, width, trim);
  }
}

function equipment(c, part) {
  const { box, face, w, accent, trim, wall } = c;
  const steel = '#a8b8b4',
    wood = '#ac815c',
    dark = '#4a525b';
  const recessed = [
    'arcade',
    'corner',
    'civic',
    'court',
    'temple',
    'deck',
    'hall',
    'garage',
    'pavilion',
  ].includes(c.form);
  const x = recessed ? 0.27 : -0.56;
  const block = (y, z, dx, dy, dz, col, tex) => box(x, y, z, dx, dy, dz, col, tex);
  const counter = () => {
    block(0.71, 0, 0.91, 0.95, w * 0.52, wood);
    block(1.24, 0, 1.04, 0.14, w * 0.56, '#e2d9be');
  };
  const rack = () => {
    for (const k of [-1, 1]) block(0.99, k * w * 0.24, 0.48, 1.67, 0.13, trim);
    for (const y of [0.36, 0.91, 1.45]) block(y, 0, 0.71, 0.1, w * 0.52, wood);
  };
  if (
    [
      'steamer',
      'noodles',
      'jars',
      'fish',
      'roast',
      'produce',
      'bottles',
      'fabric',
      'books',
      'electronics',
    ].includes(part)
  ) {
    if (['books', 'bottles', 'fabric', 'electronics'].includes(part)) rack();
    else counter();
    const color = ['#d98b62', '#85ac91', '#dfc578', '#9c95b7'];
    if (part === 'roast') {
      block(2.36, 0, 0.25, 0.12, w * 0.53, trim);
      for (let i = 0; i < 4; i++) {
        const z = (i - 1.5) * 0.46;
        block(2.12, z, 0.04, 0.42, 0.045, steel);
        block(1.76, z, 0.27, 0.47, 0.3, '#a45537');
      }
    } else if (part === 'steamer' || part === 'noodles') {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < (part === 'steamer' ? j + 1 : 1); i++)
          block(1.4 + i * 0.17, (j - 1) * 0.53, 0.45, 0.15, 0.42, part === 'steamer' ? wood : steel);
      block(1.78, w * 0.2, 0.26, 0.78, 0.28, steel);
    } else if (part === 'fish' || part === 'produce') {
      for (let j = 0; j < 4; j++) {
        block(1.36, (j - 1.5) * w * 0.12, 0.77, 0.19, w * 0.105, wood);
        block(1.52, (j - 1.5) * w * 0.12, 0.57, 0.16, w * 0.078, part === 'fish' ? '#98bdc7' : color[j]);
      }
    } else if (part === 'electronics') {
      for (let j = 0; j < 3; j++) {
        const z = (j - 1) * w * 0.14;
        block(1.13, z, 0.34, 0.4, 0.65, dark);
        face(x - 0.176, 1.15, z, 0.53, 0.24, '#87b7c6');
      }
    } else {
      const shelf = part === 'jars' ? 1.32 : 0.97;
      for (let j = 0; j < 6; j++) {
        const z = (j - 2.5) * w * 0.075;
        const dy = part === 'fabric' ? 0.2 : part === 'books' ? 0.43 : 0.31;
        block(shelf + dy / 2, z, part === 'fabric' ? 0.7 : 0.3, dy, w * 0.06, color[j % 4]);
        if (part === 'jars' || part === 'bottles')
          block(shelf + dy + 0.045, z, 0.22, 0.09, w * 0.047, steel);
      }
    }
  } else if (part === 'garden' || part === 'seedlings' || part === 'urns') {
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * w * 0.24;
      block(0.46, z, 0.54, 0.57, 0.57, part === 'urns' ? '#8c6b51' : wood);
      block(0.78, z, 0.63, 0.12, 0.65, trim);
      if (part === 'urns') {
        block(1.03, z, 0.39, 0.4, 0.39, '#a78963');
      } else {
        block(1.04, z, 0.2, 0.53, 0.22, wood);
        block(1.39, z, part === 'garden' ? 0.8 : 0.53, 0.66, 0.77, '#6a966c');
        block(1.8, z + 0.11, 0.47, 0.31, 0.4, '#8fa967');
      }
    }
  } else if (part === 'wheels') {
    for (const j of [-1, 1]) {
      const z = j * w * 0.18;
      for (let row = 0; row < (j === 1 ? 3 : 2); row++) {
        block(0.37 + row * 0.21, z, 0.74, 0.17, 0.46, dark);
        block(0.37 + row * 0.21, z, 0.49, 0.17, 0.72, dark);
      }
      block(j === 1 ? 0.89 : 0.68, z, 0.31, 0.06, 0.31, steel);
    }
  } else if (['washers', 'tanks', 'games', 'atm', 'ticket', 'compressor', 'fuel'].includes(part)) {
    for (const j of [-1, 1]) {
      const z = j * w * 0.19;
      block(0.8, z, 0.76, 1.24, 0.88, part === 'tanks' ? '#7ba9ae' : part === 'fuel' ? accent : steel);
      const fy = part === 'games' ? 1.47 : 0.93;
      block(fy, z, 0.82, part === 'games' ? 0.64 : 0.53, 0.65, dark);
      face(x - 0.42, fy, z, 0.49, 0.34, part === 'washers' ? '#839195' : '#8ecdc6');
      if (part === 'tanks') block(1.53, z, 0.8, 0.11, 0.98, steel);
      else if (part === 'fuel') {
        block(1.89, z, 0.61, 0.83, 0.72, wall);
        box(x + 0.03, 1.05, z + 0.53, 0.09, 0.96, 0.09, dark);
      } else if (part === 'games') {
        block(1.02, z, 1.06, 0.12, 0.79, accent);
        block(1.86, z, 0.82, 0.13, 0.78, accent);
      } else if (part === 'compressor') face(x - 0.43, 0.89, z, 0.54, 0.55, '#86948e', t.shutter);
      else if (part === 'ticket') {
        block(1.62, z, 0.15, 0.67, 0.75, '#81aeb3');
        block(1.16, z, 1.05, 0.12, 1.04, wood);
      } else if (part === 'atm') {
        block(1.61, z, 0.75, 0.24, 0.94, accent);
        box(x - 0.45, 0.67, z, 0.23, 0.1, 0.42, trim);
      }
    }
  } else if (['sacks', 'bales', 'tiles', 'steel', 'dock', 'chairs', 'service'].includes(part)) {
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * w * 0.17;
      if (part === 'chairs') {
        block(0.57, z, 0.59, 0.13, 0.5, wood);
        box(x + 0.23, 0.87, z, 0.13, 0.57, 0.5, wood);
        for (const s of [-1, 1]) block(0.36, z + s * 0.18, 0.48, 0.35, 0.08, trim);
      } else {
        const layers = part === 'tiles' ? 6 : part === 'steel' ? 4 : 2 + (j % 2);
        for (let i = 0; i < layers; i++) {
          const dy = part === 'tiles' ? 0.09 : part === 'steel' ? 0.16 : 0.28;
          block(
            0.3 + i * (dy + 0.025),
            z,
            part === 'steel' ? 1.35 : 0.7,
            dy,
            w * 0.13,
            part === 'bales' ? '#81977e' : part === 'sacks' ? wood : part === 'dock' ? '#bd9672' : steel,
          );
        }
        if (part === 'bales')
          for (const d of [-1, 1])
            block(0.22 + layers * 0.145, z + d * w * 0.036, 0.72, layers * 0.28, 0.06, trim);
        if (part === 'dock')
          for (const d of [-1, 1]) block(0.2, z + d * w * 0.05, 0.88, 0.1, 0.13, wood);
      }
    }
  } else if (part === 'pipes' || part === 'coils') {
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * w * 0.11;
      block(0.72 + i * 0.11, z, 0.24, 0.97 + i * 0.22, 0.24, steel);
      block(1.25 + i * 0.22, z, 0.45, 0.19, 0.34, part === 'coils' ? '#916d58' : trim);
      if (part === 'coils')
        for (let j = 0; j < 3; j++) block(0.57 + j * 0.22, z, 0.34, 0.09, 0.35, wood);
    }
  } else if (part === 'incense' || part === 'lanterns' || part === 'stage') {
    for (const j of [-1, 1]) {
      const z = j * w * 0.3;
      box(0.12, 2.21, z, 0.43, 0.6, 0.43, '#da664b');
      box(0.12, 1.82, z, 0.08, 0.23, 0.08, accent);
      box(0.12, 2.6, z, 0.1, 0.23, 0.1, accent);
    }
    if (part === 'incense') {
      block(0.46, 0, 0.66, 0.48, 0.73, trim);
      block(0.83, 0, 0.91, 0.3, 0.97, '#a98853');
      for (const j of [-1, 0, 1]) block(1.18, j * 0.18, 0.04, 0.42, 0.04, '#b65e4b');
    }
    if (part === 'stage') {
      block(0.53, 0, 1.53, 0.69, w * 0.67, wood);
      for (const j of [-1, 1]) block(1.8, j * w * 0.29, 0.32, 1.96, 0.35, '#a44954');
    }
  } else if (part === 'cross') {
    box(-0.32, 2.42, -w * 0.31, 0.2, 0.75, 0.26, '#56ae8c');
    box(-0.32, 2.42, -w * 0.31, 0.2, 0.26, 0.75, '#56ae8c');
    block(0.57, w * 0.17, 0.52, 0.21, 1.67, wood);
  } else if (part === 'barber') {
    const z = -w * 0.26;
    for (let i = 0; i < 7; i++)
      block(0.72 + i * 0.17, z, 0.27, 0.17, 0.27, ['#df695a', '#f3d8ab', '#63a1b7'][i % 3]);
    block(1.89, z, 0.3, 0.18, 0.3, '#f7e6ca');
  } else if (part === 'play') {
    for (const j of [-1, 1]) block(0.86, j * w * 0.18, 0.18, 1.45, 0.18, accent);
    block(1.56, 0, 0.18, 0.16, w * 0.39, trim);
    block(0.58, 0, 0.46, 0.1, 0.68, '#cd7466');
  } else if (part === 'barrier' || part === 'cones' || part === 'lift') {
    for (const j of [-1, 1]) {
      block(0.67, j * w * 0.24, 0.31, 1, 0.31, part === 'cones' ? '#e9884f' : '#d6b66d');
      block(1.19, j * w * 0.24, 0.37, 0.09, 0.37, steel);
    }
    block(
      part === 'lift' ? 1.44 : 0.96,
      0,
      part === 'lift' ? 1.5 : 0.12,
      0.14,
      w * 0.5,
      part === 'lift' ? steel : accent,
    );
  } else if (part === 'laundry') {
    for (const j of [-1, 1]) block(2.07, j * w * 0.25, 0.09, 1.8, 0.09, steel);
    block(2.92, 0, 0.085, 0.085, w * 0.54, steel);
    for (let i = 0; i < 4; i++)
      block(2.6, (i - 1.5) * 0.48, 0.075, 0.61, 0.42, ['#c7b6a4', '#dfa29b', '#95aeb9', '#e4d0a6'][i]);
  } else if (part === 'cinema' || part === 'board' || part === 'valet') {
    block(1.03, w * 0.23, 0.26, 1.61, 0.83, trim);
    face(x - 0.145, 1.09, w * 0.23, 0.66, 1.23, part === 'cinema' ? '#d18b7d' : accent, t.screen);
    if (part === 'cinema')
      for (const j of [-1, 0, 1]) block(2.54, j * 0.62, 0.28, 0.22, 0.23, '#ffca87');
  } else if (part === 'metro') {
    for (const j of [-1, 1]) block(0.72, j * w * 0.27, 1.8, 1.05, 0.15, steel);
    for (let i = 0; i < 4; i++)
      box(-0.5 + i * 0.29, 0.24 + i * 0.12, 0, 0.31, 0.14, w * 0.48, '#a1aaa9');
  } else if (part === 'post') {
    for (let i = 0; i < 2; i++) {
      const z = (i - 0.5) * 0.55;
      block(0.6, z, 0.14, 0.88, 0.14, dark);
      block(1.16, z, 0.43, 0.65, 0.42, i ? '#ae5b55' : '#4a846b');
      block(1.3, z, 0.46, 0.06, 0.3, dark);
    }
  } else {
    // A broad public entrance with a bench and tiled tread.
    block(0.23, 0, 0.95, 0.16, w * 0.52, trim);
    block(0.58, -w * 0.25, 0.47, 0.19, 1.31, wood);
  }
}

export function assembleBuilding(b, glow, plan, { side, z, width, edge, theme, rng, corner = false }) {
  const night = ['night', 'menu', 'gridlock'].includes(theme);
  const [base, detail, accent] = finishes[plan.finish];
  const wall = night ? nightTone(base) : base,
    trim = night ? nightTone(detail) : detail;
  const front = edge + 2.6 + rng() * 0.3;
  const w = Math.max(3.4, width - 0.23),
    depth = 6.1 + rng() * 1.8;
  const h = plan.floors === 1 ? 3.65 : 3.22 + 2.14 * (plan.floors - 1) + rng() * 0.29;
  const box = (x, y, d, dx, dy, dz, color, tile) =>
    b.box(side * (front + x), y, z + d, dx, dy, dz, color, tile);
  const face = (x, y, d, ww, hh, color, tile) =>
    b.side(side, side * (front + x), y, z + d, ww, hh, color, tile);
  const tile = buildingSignTile(plan),
    texture =
      plan.finish === 'brick'
        ? t.brick
        : plan.form === 'shed' || plan.facade === 'metal'
          ? t.metal
          : plan.facade === 'timber'
            ? t.timber
            : t.tiles;
  const c = {
    box,
    face,
    w,
    h,
    depth,
    wall,
    trim,
    accent,
    texture,
    tile,
    night,
    form: plan.form,
    glass: night ? '#e6c8a1' : '#9cbabc',
  };
  const entrance = massing(c, plan.form);
  windows(c, plan.facade, plan.form, entrance);
  roof(c, plan.roof);
  equipment(c, plan.equipment);
  const sz = Math.min(w * 0.72, 3.75),
    y = 2.95;
  if (entrance > 1.5) {
    for (const end of [-1, 1]) box(0.72, y + 0.19, end * sz * 0.43, 1.72, 0.1, 0.11, trim);
  }
  if (corner) {
    // The exposed end of a corner building has real window openings and external AC boxes.
    const minY = ['hall', 'garage', 'pavilion', 'temple', 'court'].includes(plan.form) ? 1.35 : 3.95;
    for (let wy = minY; wy < h - 0.55; wy += 2.2)
      for (const off of [depth * 0.56, depth * 0.83]) {
        const sx = side * (front + off);
        const setback = plan.form === 'tower' || plan.form === 'terrace';
        const end = z - w * (setback ? 0.355 : plan.form === 'pavilion' ? 0.34 : 0.5) - 0.012;
        b.front(sx, wy, end, 1.18, 1.06, c.glass, t.window);
        b.box(sx, wy - 0.57, end - 0.08, 1.3, 0.1, 0.23, trim);
        if (wy === minY)
          b.box(
            sx + 0.31,
            wy - 0.83,
            end - 0.14,
            0.46,
            0.34,
            0.27,
            night ? '#988f9e' : '#c4bfb4',
            t.shutter,
          );
      }
  }
  if (!night && side > 0) {
    const cast = Math.min(3.85, 1.1 + h * 0.18),
      verge = edge - 0.1,
      len = w - 0.14;
    b.quad(
      [verge - cast, -0.024, z - len / 2 - 1.22],
      [verge, -0.024, z - len / 2],
      [verge, -0.024, z + len / 2],
      [verge - cast, -0.024, z + len / 2 - 1.22],
      theme === 'rain'
        ? '#424e5c'
        : theme === 'hell'
          ? '#524953'
          : theme === 'rush'
            ? '#535b65'
            : '#636070',
      t.asphalt,
    );
  }
  // Face labels remain visible across the street. Blade signs on commercial lots face the player.
  box(-0.08, y, 0, 0.25, 0.79, sz + 0.1, trim);
  face(-0.213, y, 0, sz, 0.71, '#fffbed', tile);
  const blade = ['arcade', 'deep', 'corner', 'terrace', 'tower'].includes(plan.form);
  if (blade) {
    const sx = side * (front - 0.84),
      d = z - w * 0.37;
    box(-0.43, 4.32, -w * 0.37, 1.13, 0.1, 0.14, trim);
    b.box(sx, 4.03, d, 1.53, 0.78, 0.16, trim);
    b.front(sx, 4.04, d - 0.09, 1.46, 0.67, '#fff8ea', tile);
    if (night) glow.front(sx, 4.04, d - 0.11, 1.93, 1.01, accent, 56);
  }
  if (night) glow.side(side, side * (front - 0.22), y, z, sz * 1.08, 0.86, accent, 56);
}
