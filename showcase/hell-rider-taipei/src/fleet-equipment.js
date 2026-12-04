// Family-sized accessories are attached to the same local frame as the animated wheels and rider.
const dark = 0x35434a,
  alloy = 0xb5bdb5,
  lamp = 0xf3dc9d,
  glass = 0x92bbc0,
  leather = 0xa27352;
const sides = [-1, 1];

export function motorcycleEquipment(b, style) {
  const { equipment: e, color: c } = style;
  const topCase = (w, h, d, col, z = 0.64) => {
    b.box(0, 0.89 + h / 2, z, w, h, d, col);
    b.box(0, 0.9 + h, z, w + 0.018, 0.044, d + 0.018, dark);
  };
  const bagPair = (col, w = 0.14, h = 0.33, depth = 0.52) => {
    for (const s of sides) {
      b.box(s * 0.275, 0.72, 0.45, w, h, depth, col);
      b.box(s * 0.275, 0.72 + h / 2, 0.45, w + 0.013, 0.045, depth + 0.025, dark);
    }
  };
  switch (e) {
    case 'standard':
      return;
    case 'screen':
      b.box(0, 1.22, -0.54, 0.43, 0.43, 0.047, glass, -0.17);
      for (const s of sides) b.box(s * 0.15, 1.05, -0.51, 0.035, 0.25, 0.043, alloy, -0.17);
      break;
    case 'shortSeat':
      b.box(0, 0.86, 0.16, 0.37, 0.12, 0.33, leather);
      b.box(0, 0.77, 0.56, 0.36, 0.052, 0.33, alloy);
      break;
    case 'basket':
      b.box(0, 0.86, -0.68, 0.42, 0.05, 0.29, leather);
      for (const s of sides) b.box(s * 0.197, 0.96, -0.68, 0.038, 0.24, 0.29, 0xc59565);
      for (const z of [-0.815, -0.55]) b.box(0, 0.96, z, 0.4, 0.22, 0.031, 0xc4a477);
      b.box(0.01, 1.05, -0.69, 0.22, 0.13, 0.2, 0x718c60);
      break;
    case 'childSeat':
      b.box(0, 0.89, 0.53, 0.31, 0.14, 0.36, 0xc29c72);
      b.box(0, 1.06, 0.67, 0.335, 0.42, 0.09, dark, -0.12);
      for (const s of sides) {
        b.box(s * 0.16, 0.94, 0.52, 0.062, 0.18, 0.27, dark);
        b.box(s * 0.16, 1.03, 0.51, 0.08, 0.04, 0.29, c);
      }
      break;
    case 'pannier':
    case 'batteryCases':
    case 'mailbags':
    case 'leather':
      bagPair(e === 'mailbags' ? 0x3e7659 : e === 'leather' ? leather : e === 'batteryCases' ? 0x58665e : c);
      if (e === 'batteryCases') {
        b.box(0, 0.61, -0.03, 0.35, 0.28, 0.3, 0x829c88);
        b.box(0, 0.75, -0.03, 0.16, 0.032, 0.22, alloy);
      }
      if (e === 'mailbags') {
        b.box(0, 0.88, 0.67, 0.43, 0.19, 0.34, 0xddd4ad);
        b.box(0, 0.98, 0.67, 0.09, 0.025, 0.35, leather);
      }
      break;
    case 'twinLamp':
      for (const s of sides) {
        b.box(s * 0.145, 1.015, -0.6, 0.16, 0.156, 0.17, dark);
        b.box(s * 0.145, 1.014, -0.692, 0.129, 0.115, 0.023, lamp);
      }
      b.box(0, 0.86, -0.49, 0.45, 0.15, 0.25, c);
      break;
    case 'rods':
      for (const s of sides) b.box(0.17 + s * 0.045, 1.28, 0.57, 0.057, 1.04, 0.065, 0x64665b, -0.17);
      b.box(0.17, 1.14, 0.6, 0.17, 0.06, 0.14, leather);
      break;
    case 'toolRoll':
      b.box(0, 0.95, 0.58, 0.62, 0.24, 0.31, leather);
      for (const s of sides) b.box(s * 0.2, 0.95, 0.58, 0.052, 0.255, 0.32, dark);
      break;
    case 'poncho':
      b.box(0, 1.1, 0.12, 0.56, 0.32, 0.34, 0xe0ae51);
      for (const s of sides) b.box(s * 0.18, 0.88, 0.14, 0.19, 0.25, 0.43, 0xd6a54d, 0, 0, s * 0.12);
      b.box(0, 1.33, 0.18, 0.31, 0.19, 0.23, 0xecc268);
      break;
    case 'crashBars':
      for (const s of sides) {
        b.box(s * 0.285, 0.54, -0.31, 0.055, 0.37, 0.05, alloy, -0.16);
        b.box(s * 0.263, 0.37, -0.04, 0.055, 0.055, 0.55, alloy);
      }
      break;
    case 'topBox':
      topCase(0.48, 0.32, 0.35, c);
      break;
    case 'frontRack':
      for (const s of sides) b.box(s * 0.16, 0.79, -0.67, 0.035, 0.35, 0.034, alloy, -0.18);
      for (const z of [-0.69, -0.77, -0.85]) b.box(0, 0.64, z, 0.37, 0.035, 0.035, alloy);
      break;
    case 'cafeTail':
      b.box(0, 0.88, 0.55, 0.36, 0.17, 0.35, c, 0.1);
      b.box(0, 0.99, 0.53, 0.31, 0.075, 0.24, c, 0.1);
      break;
    case 'whitewall':
      for (const z of [-0.68, 0.663])
        for (const s of sides) {
          b.box(s * 0.084, 0.4, z, 0.035, 0.056, 0.26, 0xe8dfbc);
          b.box(s * 0.084, 0.2, z, 0.035, 0.052, 0.25, 0xe8dfbc);
        }
      b.box(0, 0.91, 0.61, 0.32, 0.16, 0.12, leather);
      break;
    case 'spareWheel':
      b.wheel(0.25, 0.49, 0.24, 0.1, false, 0.72);
      b.box(0.21, 0.72, 0.43, 0.12, 0.13, 0.29, alloy);
      break;
    case 'share':
      b.box(0, 1.02, -0.51, 0.41, 0.12, 0.16, 0x364e52);
      b.box(0, 1.08, -0.5, 0.24, 0.03, 0.11, glass);
      b.box(0, 0.89, 0.64, 0.42, 0.23, 0.35, 0x719b76);
      break;
    case 'deck':
      b.box(0, 0.83, 0.62, 0.57, 0.084, 0.53, dark);
      for (const s of sides) b.box(s * 0.27, 0.905, 0.61, 0.035, 0.14, 0.51, alloy);
      break;
    case 'mealBox':
      break; // The full insulated box is shared with the player's scooter.
    case 'pizza':
      topCase(0.64, 0.31, 0.61, 0xc65c48);
      for (const y of [0.99, 1.09]) b.box(0, y, 0.95, 0.61, 0.027, 0.018, 0xf3d597);
      break;
    case 'drinks':
      topCase(0.49, 0.32, 0.45, 0x529f91);
      for (const s of sides) {
        b.box(s * 0.18, 1.26, 0.62, 0.13, 0.23, 0.13, 0xe5cea1);
        b.box(s * 0.18, 1.39, 0.62, 0.14, 0.03, 0.14, 0xf8e8c3);
      }
      break;
    case 'flowers':
      topCase(0.4, 0.34, 0.31, 0x926856);
      for (const [x, y, col] of [
        [-0.135, 1.34, 0xe8a999],
        [0, 1.47, 0xe0ae5d],
        [0.14, 1.31, 0xc68094],
      ]) {
        b.box(x, y - 0.11, 0.65, 0.038, 0.35, 0.04, 0x678457);
        b.box(x, y + 0.06, 0.65, 0.17, 0.14, 0.17, col);
      }
      break;
    case 'coldBox':
      topCase(0.57, 0.52, 0.51, 0xc9d8d4);
      b.box(0, 1.41, 0.65, 0.37, 0.12, 0.3, 0x6e9ca3);
      for (const s of sides) b.box(s * 0.237, 1.12, 0.909, 0.043, 0.39, 0.031, alloy);
      break;
    case 'bread':
      topCase(0.54, 0.34, 0.47, leather);
      for (const s of sides) b.box(s * 0.135, 1.3, 0.63, 0.11, 0.35, 0.14, 0xe6b573, 0, 0, s * 0.1);
      break;
    case 'dispatchTube':
      b.box(0.19, 1.21, 0.53, 0.14, 0.73, 0.14, 0x657b89, -0.19);
      b.box(0, 0.94, 0.59, 0.44, 0.18, 0.37, 0x92735b);
      break;
    case 'fairing':
      for (const s of sides) b.box(s * 0.202, 0.66, -0.22, 0.12, 0.41, 0.6, c, -0.12);
      b.box(0, 0.998, -0.59, 0.42, 0.19, 0.3, c, -0.12);
      break;
    case 'touring':
      bagPair(0x56616a, 0.18, 0.34, 0.48);
      topCase(0.45, 0.3, 0.38, dark, 0.73);
      break;
    case 'highMudguard':
      b.box(0, 0.72, -0.69, 0.24, 0.074, 0.51, c, -0.1);
      b.box(0.24, 0.76, 0.46, 0.1, 0.13, 0.63, alloy, -0.16);
      break;
    case 'sissybar':
      for (const s of sides) b.box(s * 0.145, 1.03, 0.6, 0.035, 0.53, 0.045, alloy, -0.12);
      b.box(0, 1.19, 0.61, 0.32, 0.19, 0.09, leather);
      break;
  }
}

export function cycleEquipment(b, style) {
  const { equipment: e, color: c } = style;
  if (e === 'basket') {
    b.box(0, 0.936, -0.67, 0.38, 0.04, 0.28, 0xe9d9b1);
    for (const s of sides) b.box(s * 0.175, 1.003, -0.67, 0.028, 0.15, 0.28, 0xe9d9b1);
    b.box(0, 1.003, -0.789, 0.36, 0.15, 0.035, 0xe9d9b1);
  } else if (e === 'drops') {
    for (const s of sides) {
      b.box(s * 0.205, 0.914, -0.53, 0.043, 0.105, 0.048, dark);
      b.box(s * 0.205, 0.871, -0.46, 0.044, 0.043, 0.16, dark);
    }
  } else if (e === 'pannier') {
    for (const s of sides) b.box(s * 0.145, 0.63, 0.49, 0.14, 0.34, 0.34, leather);
    b.box(0, 0.81, 0.49, 0.38, 0.049, 0.39, alloy);
  } else if (e === 'hinge') {
    b.box(0, 0.57, -0.01, 0.112, 0.13, 0.12, dark);
    b.box(0.062, 0.57, -0.01, 0.023, 0.047, 0.11, alloy);
    b.box(0, 0.61, 0.38, 0.068, 0.46, 0.064, alloy, -0.1);
  } else if (e === 'rearCrate') {
    b.box(0, 0.83, 0.54, 0.4, 0.08, 0.33, leather);
    for (const s of sides) b.box(s * 0.18, 0.945, 0.54, 0.037, 0.23, 0.33, leather);
    for (const z of [0.39, 0.69]) b.box(0, 0.945, z, 0.37, 0.22, 0.035, leather);
    b.box(0.03, 1.04, 0.52, 0.24, 0.13, 0.18, 0x8b9b5d);
  } else if (e === 'suspension') {
    for (const s of sides) b.box(s * 0.066, 0.51, -0.57, 0.046, 0.34, 0.05, alloy, -0.12);
    b.box(0, 0.69, -0.55, 0.21, 0.055, 0.32, c);
    b.box(0, 0.49, 0.17, 0.085, 0.22, 0.08, dark, 0.39);
  }
}

export function carEquipment(b, style, w, l, y, roofL) {
  const { equipment: e, color: c } = style;
  const rail = () => {
    for (const s of sides) b.box(s * w * 0.33, y + 0.11, 0, 0.068, 0.09, roofL * 0.83, dark);
  };
  switch (e) {
    case 'spoiler':
      for (const s of sides) b.box(s * w * 0.26, 1.04, l * 0.395, 0.07, 0.19, 0.08, dark);
      b.box(0, 1.16, l * 0.395, w * 0.88, 0.071, 0.25, c);
      break;
    case 'rails':
      rail();
      break;
    case 'roofbox':
    case 'roofTent':
      rail();
      b.box(0, y + 0.26, 0, w * 0.67, 0.26, roofL * 0.89, e === 'roofTent' ? 0x9e9977 : dark);
      b.box(0, y + 0.41, 0.04, w * 0.61, 0.07, roofL * 0.76, e === 'roofTent' ? 0xb0ad8d : 0x6e7a7d);
      break;
    case 'learner':
    case 'adPanel':
      b.box(
        0,
        y + 0.28,
        0,
        e === 'learner' ? 0.52 : 0.21,
        0.39,
        e === 'learner' ? 0.32 : 1.07,
        e === 'learner' ? 0xead38c : 0xf1ddaa,
      );
      b.box(0, y + 0.48, 0, e === 'learner' ? 0.3 : 0.22, 0.066, e === 'learner' ? 0.25 : 1.07, c);
      if (e === 'adPanel') b.box(0.112, y + 0.26, 0, 0.015, 0.17, 0.77, 0xb15b51);
      break;
    case 'chrome':
      b.box(0, 0.68, -l * 0.492, w * 0.59, 0.2, 0.059, alloy);
      for (const s of sides) b.box(s * w * 0.506, 0.8, 0, 0.019, 0.046, l * 0.75, alloy);
      break;
    case 'rearBike':
      for (const s of sides) {
        b.box(s * 0.43, 1.08, l * 0.465, 0.32, 0.3, 0.1, dark);
        b.box(s * 0.43, 1.08, l * 0.483, 0.2, 0.19, 0.07, alloy);
      }
      b.box(0, 1.11, l * 0.478, 0.7, 0.055, 0.06, 0xb87556, 0, 0, 0.12);
      b.box(0.16, 1.29, l * 0.471, 0.064, 0.3, 0.06, 0xb87556);
      break;
    case 'spare':
      b.box(0, 1.17, l * 0.448, 0.64, 0.66, 0.34, dark);
      b.box(0, 1.17, l * 0.486, 0.43, 0.44, 0.055, alloy);
      b.box(0, 1.17, l * 0.497, 0.23, 0.25, 0.045, c);
      break;
    case 'glassRoof':
      b.box(0, y + 0.067, 0, w * 0.75, 0.025, roofL * 0.77, glass);
      b.box(0, y + 0.084, 0, w * 0.754, 0.019, 0.056, dark);
      break;
    case 'visor':
      b.box(0, y, -roofL * 0.54, w * 0.95, 0.073, 0.3, c);
      for (const s of sides) b.box(s * w * 0.45, y - 0.1, 0, 0.08, 0.04, roofL * 0.92, dark);
      break;
    case 'roofBasket':
      rail();
      b.box(0, y + 0.2, 0, w * 0.66, 0.05, roofL * 0.68, leather);
      for (const s of sides) b.box(s * w * 0.31, y + 0.28, 0, 0.048, 0.17, roofL * 0.68, alloy);
      for (const s of sides) b.box(0, y + 0.28, s * roofL * 0.32, w * 0.65, 0.15, 0.046, alloy);
      break;
    case 'surf':
      rail();
      b.box(0, y + 0.225, 0.07, 0.45, 0.08, roofL * 1.28, 0x81bab5);
      b.box(0, y + 0.26, 0, 0.08, 0.02, roofL * 1.02, 0xe3c68b);
      break;
    case 'accessible':
      b.box(0, 0.84, l * 0.492, w * 0.71, 0.49, 0.09, alloy);
      b.box(0, 0.78, l * 0.505, w * 0.58, 0.032, 0.02, 0xe5bd58);
      b.box(w * 0.493, 1.08, 0.4, 0.028, 0.28, 0.28, 0x759eb3);
      break;
    case 'hire':
      for (const s of sides) b.box(s * w * 0.504, 0.73, 0.08, 0.018, 0.115, 0.64, 0xe9cf8b);
      rail();
      break;
    case 'step':
      b.box(w * 0.46, 0.43, 0.18, 0.18, 0.1, l * 0.44, alloy);
      b.box(w * 0.488, 1.07, 0.19, 0.045, 0.28, 0.041, alloy);
      break;
  }
}

export function workBody(b, style, w, l) {
  const { body, equipment: e, color: c } = style;
  const back = l * 0.157,
    depth = l * 0.65,
    front = back - depth / 2,
    end = back + depth / 2;
  const bed = (wall = 0.31) => {
    b.box(0, 0.9, back, w * 0.98, 0.19, depth, 0x758794);
    for (const s of sides) b.box(s * w * 0.469, 1 + wall / 2, back, 0.098, wall, depth, c);
    b.box(0, 1 + wall / 2, end - 0.043, w * 0.94, wall, 0.081, c);
  };
  const boxVan = ['panelVan', 'highVan', 'passengerVan', 'boxTruck'].includes(body);
  if (boxVan) {
    const h = body === 'boxTruck' ? 1.98 : body === 'highVan' ? 1.84 : 1.52;
    const paint = body === 'boxTruck' ? 0xd6e1dc : c;
    b.box(0, 0.85 + h / 2, back, w * 0.98, h, depth, paint);
    for (const s of sides) {
      b.box(s * w * 0.493, 1.26, back, 0.028, 0.104, depth * 0.94, e === 'postal' ? 0xdfce87 : alloy);
      if (e === 'windows' || e === 'accessible') {
        for (const q of [-0.23, 0, 0.23])
          b.box(s * w * 0.5, 1.89, back + depth * q, 0.023, 0.55, depth * 0.205, glass);
      } else if (e === 'postal') {
        b.box(s * w * 0.5, 1.64, back, 0.019, 0.34, 0.6, 0xe5d7a1);
        b.box(s * w * 0.511, 1.64, back, 0.014, 0.036, 0.57, 0x578665);
      } else
        for (const f of [-0.37, 0.37]) b.box(s * w * 0.498, 1.5, back + depth * f, 0.031, 1.05, 0.039, alloy);
    }
    b.box(0, 1.55, end, 0.04, 1.3, 0.04, alloy);
    if (e === 'chiller') {
      b.box(0, 0.98 + h, front + 0.42, w * 0.65, 0.31, 0.76, 0xe1e3d8);
      for (const s of sides) b.box(s * 0.23, 1.15 + h, front + 0.42, 0.27, 0.02, 0.37, dark);
    } else if (e === 'ladders') {
      for (const s of sides) b.box(s * 0.24, 1.05 + h, back, 0.07, 0.09, depth * 0.94, alloy);
      for (const q of [-0.39, -0.23, -0.07, 0.09, 0.25, 0.41])
        b.box(0, 1.05 + h, back + depth * q, 0.48, 0.068, 0.058, alloy);
    } else if (e === 'mast') {
      b.box(0, 1.04 + h, back, 0.83, 0.37, 0.72, alloy);
      b.box(0.03, 1.46 + h, back, 0.09, 0.53, 0.09, dark);
      b.box(0.03, 1.7 + h, back, 0.59, 0.14, 0.39, 0xb9c7bf, 0.36);
    } else if (e === 'accessible') {
      b.box(0, 1.32, end + 0.018, w * 0.72, 0.76, 0.047, alloy);
      b.box(0, 1.17, end + 0.045, w * 0.69, 0.063, 0.04, 0xe4bb50);
    }
    return;
  }
  if (body === 'compactor') {
    b.box(0, 1.55, back, w * 0.97, 1.47, depth * 0.87, c);
    b.box(0, 2.34, back, w * 0.82, 0.16, depth * 0.77, 0xd3a049);
    b.box(0, 1.48, end - 0.22, w * 0.86, 0.83, 0.42, dark);
    b.box(0, 1.08, end - 0.06, w * 0.88, 0.18, 0.14, 0xe1c15e);
    for (const s of sides) b.box(s * w * 0.397, 1.57, end - 0.15, 0.14, 1.06, 0.39, c, -0.14);
    return;
  }
  if (body === 'sweeper') {
    bed(0.29);
    b.box(0, 1.64, back, w * 0.83, 1.18, depth * 0.76, 0xd5c285);
    b.box(0, 2.3, back, w * 0.64, 0.14, depth * 0.62, dark);
    for (const s of sides) {
      b.box(s * w * 0.39, 0.38, front + 0.18, 0.4, 0.21, 0.46, dark);
      b.box(s * w * 0.4, 0.26, front + 0.16, 0.43, 0.075, 0.54, 0x8d8678);
    }
    return;
  }
  bed(body === 'bins' ? 0.43 : 0.27);
  if (body === 'cage' || body === 'canopy') {
    const h = body === 'cage' ? 1.23 : 1.6;
    for (const s of sides) {
      for (const f of [-0.46, -0.16, 0.16, 0.46])
        b.box(s * w * 0.447, 1.15 + h / 2, back + depth * f, 0.059, h, 0.064, alloy);
      for (const t of [0.37, 0.7, 1])
        b.box(s * w * 0.448, 1.14 + h * t, back, 0.07, 0.055, depth * 0.94, alloy);
    }
    if (body === 'canopy') {
      b.box(0, 1.98, back, w * 0.92, 1.4, depth * 0.94, c);
      b.box(0, 2.71, back, w * 0.78, 0.16, depth * 0.92, 0x69866e);
      for (const s of sides) b.box(s * w * 0.46, 2.09, back, 0.035, 0.04, depth * 0.91, 0xb9b69b);
    } else
      for (const q of [-0.27, 0.05, 0.34])
        b.box(0.04, 1.44, back + depth * q, w * 0.69, 0.57, depth * 0.24, 0xb6aa7a);
  } else if (body === 'bins' || e === 'barrels' || e === 'produce') {
    for (const s of sides)
      for (const [i, q] of [-0.3, 0, 0.3].entries()) {
        const x = s * w * 0.208,
          z = back + depth * q,
          ww = w * 0.37,
          dd = depth * 0.25;
        if (e === 'barrels') {
          b.box(x, 1.38, z, ww * 0.82, 0.73, dd * 0.83, 0x769a89);
          b.box(x, 1.77, z, ww * 0.92, 0.093, dd * 0.94, 0x536c69);
        } else if (e === 'produce') {
          b.box(x, 1.29, z, ww, 0.47, dd, leather);
          b.box(x, 1.53, z, ww * 0.81, 0.15, dd * 0.72, [0x8c9d58, 0xcc9255, 0x788c58][i]);
        } else {
          b.box(x, 1.51, z, ww, 0.94, dd, [0x6e9292, 0x9d9d65, 0xa88168][i]);
          b.box(x, 2.01, z, ww + 0.03, 0.08, dd + 0.03, 0xb9b9a1);
        }
      }
  } else if (e === 'branches') {
    for (const [i, q] of [-0.33, -0.13, 0.07, 0.27].entries()) {
      b.box(q, 1.5 + i * 0.06, back, 0.14, 0.14, depth * 0.83, leather, -0.12 + i * 0.06, i * 0.1);
      b.box(q, 1.63 + i * 0.07, back + 0.44, 0.43, 0.36, 0.6, 0x66845d);
    }
  } else if (e === 'boom' || e === 'crane') {
    b.box(0, 1.2, front + 0.43, w * 0.78, 0.31, 0.63, dark);
    b.box(0, 1.68, front + 0.35, 0.36, 1.14, 0.34, 0xe4b54b, -0.17);
    b.box(0, 2.05, back, 0.25, 0.29, depth * 0.76, 0xd39b3b, 0.14);
    b.box(0, 1.76, end - 0.44, 0.048, 0.42, 0.045, dark);
    if (e === 'boom') b.box(0, 1.01, back + 0.23, w * 0.78, 0.08, depth * 0.72, alloy);
  }
}
export function busRoof(b, style, w, l, y) {
  const e = style.equipment;
  if (e === 'batteries') {
    for (const q of [-0.25, 0.23]) b.box(0, y + 0.2, l * q, w * 0.77, 0.38, l * 0.37, 0xa2aaa0);
  } else if (e === 'school') {
    b.box(0, y + 0.12, -l * 0.39, w * 0.62, 0.21, 0.32, 0xddb54f);
    for (const s of sides) b.box(s * w * 0.27, y + 0.15, -l * 0.414, 0.17, 0.12, 0.04, 0xa95b48);
  } else if (e === 'panorama') {
    for (const q of [-0.29, 0, 0.29]) b.box(0, y + 0.061, l * q, w * 0.71, 0.072, l * 0.22, glass);
  } else {
    b.box(
      0,
      y + 0.15,
      e === 'compactAC' ? -l * 0.2 : l * 0.04,
      w * (e === 'compactAC' ? 0.51 : 0.71),
      0.22,
      l * (e === 'compactAC' ? 0.22 : 0.41),
      0xacbdba,
    );
  }
  if (e === 'accessible') {
    b.box(w * 0.506, 1.05, l * 0.2, 0.044, 0.63, l * 0.15, alloy);
    b.box(w * 0.517, 1.02, l * 0.2, 0.032, 0.062, l * 0.14, 0xe0be60);
  } else if (e === 'luggage') {
    for (const s of sides)
      for (const f of [-0.22, 0.02, 0.26]) b.box(s * w * 0.504, 1.25, f * l, 0.028, 0.58, l * 0.205, 0x66899a);
  }
}

export function pedestrianWear(b, style, h) {
  const { body, equipment: e, color: c } = style;
  const chest = (y, z, w, height, d, col, rx = 0, rz = 0) => b.box(0, y + h, z, w, height, d, col, rx, 0, rz);
  const cap = (col, brim = true) => {
    chest(1.64, 0, 0.32, 0.12, 0.29, col);
    if (brim) chest(1.61, -0.14, 0.31, 0.034, 0.15, col);
  };
  const pack = (width, height, depth, col) => {
    chest(1.02, 0.15 + depth / 2, width, height, depth, col);
    chest(1.04, 0.16 + depth, width * 0.8, 0.025, 0.021, leather);
  };
  if (body === 'coat' || body === 'cardigan') chest(0.75, 0.02, 0.42, 0.26, 0.28, c);
  if (body === 'poncho') {
    chest(1.14, 0.02, 0.53, 0.3, 0.32, c);
    chest(0.88, 0.02, 0.47, 0.27, 0.31, c);
  }
  if (body === 'apron' || body === 'smock')
    chest(0.85, -0.13, 0.32, 0.54, 0.045, body === 'apron' ? 0x667b65 : c);
  if (body === 'vest')
    for (const s of sides)
      b.box(s * 0.13, 1.04 + h, -0.13, 0.036, 0.39, 0.035, e === 'hardhat' || e === 'baton' ? lamp : leather);
  if (body === 'runner') {
    for (const s of sides) b.box(s * 0.11, 0.68 + h, 0, 0.155, 0.17, 0.17, dark);
  }
  switch (e) {
    case 'tie':
      chest(1.1, -0.14, 0.054, 0.28, 0.032, 0x6a5459);
      break;
    case 'briefcase':
      b.box(0.24, 0.64 + h, 0.03, 0.1, 0.25, 0.34, 0x7b624e);
      b.box(0.24, 0.78 + h, 0.01, 0.06, 0.06, 0.15, dark);
      break;
    case 'schoolbag':
      pack(0.32, 0.33, 0.16, 0x586c8c);
      chest(1.4, -0.09, 0.22, 0.065, 0.1, 0xece2c6);
      break;
    case 'headband':
      chest(1.53, -0.005, 0.306, 0.047, 0.28, 0xe6d79d);
      b.box(-0.13, 1.48 + h, 0.13, 0.06, 0.18, 0.055, c);
      break;
    case 'orderPad':
      b.box(0.16, 0.91 + h, -0.13, 0.19, 0.055, 0.18, leather, -0.18);
      break;
    case 'toque':
      chest(1.64, 0, 0.29, 0.13, 0.27, 0xe8dec7);
      chest(1.76, 0.01, 0.36, 0.18, 0.31, 0xf3e9d3);
      break;
    case 'hardhat':
      cap(0xedd064);
      chest(1.72, 0, 0.075, 0.052, 0.24, 0xf1d979);
      chest(0.99, -0.14, 0.36, 0.052, 0.04, lamp);
      break;
    case 'baton':
      cap(0x6d7d62);
      b.box(0.2, 0.9 + h, -0.13, 0.048, 0.3, 0.051, 0xe29056, -0.45);
      break;
    case 'mailbag':
      b.box(0.16, 0.86 + h, 0.09, 0.19, 0.27, 0.22, 0x786951);
      chest(1.14, -0.135, 0.049, 0.38, 0.033, leather, 0, -0.52);
      break;
    case 'parcel':
      chest(0.95, -0.18, 0.4, 0.28, 0.22, 0xb79869);
      chest(0.95, -0.292, 0.06, 0.28, 0.009, 0xe4ccb0);
      break;
    case 'cap':
      cap(0x548477);
      chest(1.15, -0.14, 0.16, 0.095, 0.027, 0xdfc895);
      break;
    case 'bouquet':
    case 'greens':
      b.box(-0.16, 0.89 + h, -0.11, 0.14, 0.26, 0.13, leather, 0, 0, 0.14);
      b.box(-0.17, 1.055 + h, -0.12, 0.2, 0.14, 0.18, e === 'bouquet' ? 0xc8869b : 0x6a915f);
      b.box(-0.21, 1.135 + h, -0.12, 0.11, 0.095, 0.12, e === 'bouquet' ? 0xe1b161 : 0x8fa66a);
      break;
    case 'camera':
      chest(1.05, -0.17, 0.22, 0.14, 0.1, dark);
      chest(1.04, -0.24, 0.083, 0.09, 0.07, alloy);
      cap(leather);
      break;
    case 'hikingPack':
      pack(0.34, 0.51, 0.19, 0x7b8b5c);
      chest(1.35, 0.24, 0.34, 0.12, 0.19, 0xb6a276);
      break;
    case 'tote':
      b.box(-0.22, 0.64 + h, 0.01, 0.15, 0.3, 0.2, 0xc0a275);
      b.box(-0.22, 0.81 + h, 0.01, 0.06, 0.07, 0.11, leather);
      break;
    case 'cane':
      b.box(0.244, 0.39, 0.08, 0.035, 0.75, 0.039, leather, -0.15);
      b.box(0.237, 0.77, 0.018, 0.054, 0.041, 0.11, dark);
      chest(1.58, 0.08, 0.3, 0.092, 0.17, 0xb8b5a5);
      break;
    case 'boba':
      b.box(0.18, 0.87 + h, -0.13, 0.085, 0.13, 0.087, 0xc8a773);
      b.box(0.18, 0.95 + h, -0.13, 0.093, 0.021, 0.093, 0xe1d4b2);
      b.box(0.17, 0.99 + h, -0.13, 0.013, 0.082, 0.015, 0xb07d6c);
      break;
    case 'headphones':
      for (const s of sides) b.box(s * 0.157, 1.47 + h, 0, 0.051, 0.12, 0.1, dark);
      chest(1.66, 0, 0.32, 0.031, 0.06, dark);
      break;
    case 'hood':
      chest(1.55, 0.04, 0.33, 0.3, 0.26, c);
      chest(1.68, -0.04, 0.32, 0.064, 0.19, c);
      break;
    case 'umbrella':
      b.box(0.14, 1.46 + h, 0, 0.026, 0.87, 0.025, alloy);
      chest(1.86, 0, 0.7, 0.06, 0.62, 0x8a7c9c);
      chest(1.916, 0, 0.58, 0.068, 0.51, 0x9a8caa);
      chest(1.963, 0, 0.33, 0.037, 0.29, 0xac9bab);
      break;
    case 'takeout':
      b.box(0.21, 0.71 + h, 0.01, 0.16, 0.28, 0.22, 0xe0cda8);
      b.box(0.21, 0.87 + h, 0.01, 0.08, 0.07, 0.1, 0xbb9a77);
      break;
    case 'violin':
      chest(1.03, 0.19, 0.2, 0.48, 0.16, 0x66564c, 0, -0.1);
      chest(1.35, 0.19, 0.1, 0.25, 0.13, dark, 0, -0.1);
      break;
    case 'mat':
      b.box(-0.15, 1.16 + h, 0.16, 0.12, 0.64, 0.13, 0x7d9690, 0, 0, -0.23);
      b.box(-0.15, 1.16 + h, 0.16, 0.128, 0.045, 0.14, leather);
      break;
  }
}
