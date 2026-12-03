// The usable footprint drives both the curb mesh and traffic clearance.
// Keep tall furniture in the middle of the island, behind the low approach nose.
export const MEDIANS = {
  refuge: { width: 1.36, length: 7.2, taper: 1.45 },
  bollards: { width: 1.30, length: 8, taper: 1.5 },
  shrubs: { width: 1.6, length: 11, taper: 2 },
  flowers: { width: 1.66, length: 10, taper: 1.8 },
  tree: { width: 1.9, length: 14, taper: 2.1 },
  rail: { width: 1.45, length: 10.4, taper: 1.7 },
  beacon: { width: 1.5, length: 9, taper: 1.65 },
};
const routes = [
  ['refuge', 'flowers', 'shrubs'],
  ['bollards', 'tree', 'refuge', 'shrubs'],
  ['beacon', 'rail', 'refuge', 'flowers'],
  ['bollards', 'shrubs', 'beacon', 'tree'],
  ['tree', 'flowers', 'rail', 'shrubs', 'refuge'],
  ['beacon', 'rail', 'tree', 'bollards', 'shrubs', 'flowers'],
];
export function medianKind(levelId, index) {
  const kinds = routes[levelId - 1];
  return kinds[index % kinds.length];
}

// Straddle the seam between 48 m street modules: junction centres and
// pedestrian crossings remain clear even on the most densely divided route.
export function medianCenters(levelId, distance) {
  const stride = [240, 192, 132, 120, 96, 64][levelId - 1];
  const centers = [];
  for (let target = stride; target < distance - 32; target += stride) {
    const z = Math.floor(target / 48) * 48 + 24;
    if (z < distance - 24) centers.push(z);
  }
  return centers;
}

export function furnishMedian(b, kind, width, straight) {
  if (kind === 'refuge') {
    b.top(0, 0.202, 0, width - 0.24, 1.18, '#ddb15d');
    for (let row = -2; row <= 2; row++)
      for (let col = -2; col <= 2; col++)
        b.box(col * 0.17, 0.216, row * 0.19, 0.074, 0.025, 0.082, '#f3ce78');
  } else if (kind === 'bollards') {
    for (const z of [-1.5,0,1.5]) {
      b.box(0,.29,z,.26,.18,.26,'#615e62');
      b.box(0,.64,z,.14,.66,.14,'#e88948');
      b.box(0,.85,z,.15,.1,.15,'#fff0c6');
    }
  } else if (kind === 'rail') {
    for (const z of [-2.5,-1.25,0,1.25,2.5]) b.box(0,.66,z,.12,.92,.13,'#63787a');
    for (const y of [.55,1.04]) b.box(0,y,0,.13,.09,5.15,'#a1b1ac');
  } else if (kind === 'beacon') {
    b.box(0,.45,0,.58,.5,.55,'#787e85');
    b.box(0,1.25,0,.14,1.3,.15,'#525b67');
    b.box(0,1.98,0,.47,.55,.27,'#313844');
    for (const side of [-1,1]) {
      b.box(0,1.98,side*.15,.27,.27,.055,'#ffc45b');
      b.box(0,2.18,side*.19,.39,.065,.19,'#454955');
    }
  } else {
    b.box(0,.22,0,width-.3,.08,straight-.6,'#705b48');
    if (kind === 'tree') {
      b.box(0,1.56,0,.28,2.6,.32,'#7d634c');
      b.box(0,3.05,0,1.86,.95,2.2,'#537b59');
      b.box(-.13,3.73,.16,1.54,.75,1.68,'#75a169');
      b.box(.08,4.18,.1,1.02,.28,1.14,'#8bad70');
    } else {
      for (let z = -straight/2+.9; z < straight/2-.65; z+=1.12) {
        b.box(0,.39,z,width-.45,.29,1.07,'#557f57');
        if (kind === 'shrubs') b.box(.04,.59,z,.83,.21,.91,'#86a55b');
        else for (const side of [-1,1])
          b.box(side*.3,.56,z+side*.22,.29,.12,.31,side>0?'#d98983':'#e8bb65');
      }
    }
  }
}
