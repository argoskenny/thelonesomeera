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
