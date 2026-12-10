// A compressed street plan of the Xinyi commercial district. X is east, +Z is south.
// The official City Hall access diagram and street choices are documented in docs/city.md.
export const nodes = [];
export const roads = [];
const adjacency = [];
function node(x, z) {
  const id = nodes.length;
  nodes.push({ id, x, z });
  adjacency.push([]);
  return id;
}
function connect(a, b, name, width, oneWay = false) {
  const A = nodes[a],
    B = nodes[b];
  const length = Math.hypot(A.x - B.x, A.z - B.z);
  const road = { id: roads.length, a, b, name, width, length, oneWay };
  roads.push(road);
  adjacency[a].push({ to: b, length, road });
  if (!oneWay) adjacency[b].push({ to: a, length, road });
  return road.id;
}
export const rows = [-160, -92, -12, 70, 140];
const columns = [
  [-104, -127, -155, -184, -208],
  [-63, -63, -63, -63, -63],
  [24, 24, 24, 24, 24],
  [106, 106, 106, 106, 106],
  [182, 182, 182, 182, 182],
];
export const grid = rows.map((z, j) => columns.map((col) => node(col[j], z)));
const horizontal = ['忠孝東路五段', '松高路', '松壽路', '信義路五段', '松勤街'];
const horizontalWidth = [17, 13, 15, 18, 10];
const vertical = ['基隆路一段', '市府路', '松智路', '松仁路', '松德路'];
const verticalWidth = [16, 13, 12, 15, 12];
const eastWest = [],
  northSouth = [];
for (let j = 0; j < 5; j++) {
  eastWest[j] = [];
  for (let i = 0; i < 4; i++)
    eastWest[j].push(connect(grid[j][i], grid[j][i + 1], horizontal[j], horizontalWidth[j]));
}
for (let i = 0; i < 5; i++) {
  northSouth[i] = [];
  for (let j = 0; j < 4; j++) {
    const name = i === 1 && j === 3 ? '莊敬路支街' : vertical[i];
    northSouth[i].push(connect(grid[j][i], grid[j + 1][i], name, verticalWidth[i]));
  }
}
// Split the arterial edges, so an alley junction is a navigable junction for NPCs too.
function divide(id, t) {
  const r = roads[id],
    a = nodes[r.a],
    b = nodes[r.b];
  const m = node(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
  const originalB = r.b;
  adjacency[r.a] = adjacency[r.a].filter((e) => e.to !== originalB);
  adjacency[originalB] = adjacency[originalB].filter((e) => e.to !== r.a);
  r.b = m;
  r.length = Math.hypot(nodes[m].x - a.x, nodes[m].z - a.z);
  adjacency[r.a].push({ to: m, length: r.length, road: r });
  adjacency[m].push({ to: r.a, length: r.length, road: r });
  connect(m, originalB, r.name, r.width);
  return m;
}
const alleyA = divide(northSouth[3][3], 0.52);
const alleyB = divide(northSouth[4][3], 0.52);
connect(alleyA, alleyB, '松仁路住宅巷', 7, true);
const alleyC = divide(northSouth[3][0], 0.46);
const alleyD = divide(northSouth[4][0], 0.46);
connect(alleyD, alleyC, '忠孝東路支巷', 7, true);
const alleyE = divide(eastWest[3][2], 0.48);
const alleyF = divide(eastWest[4][2], 0.48);
connect(alleyE, alleyF, '信義路街坊巷', 6.8, true);

// Keep the original intersections and split alleys intact when extending their streets.
// District corners are in clockwise order on the street map, starting in the northwest.
const districtRows = [-240, ...rows, 215, 291];
const westernEdge = [-95, ...columns[0], -235, -253];
const districtGrid = districtRows.map((z, j) =>
  [westernEdge[j], -63, 24, 106, 182, 264, 350].map((x, i) =>
    j >= 1 && j <= 5 && i < 5 ? grid[j - 1][i] : node(x, z),
  ),
);
const outerCrossStreets = [
  ['松隆路', 13, '永吉路', 15],
  ['忠孝東路五段', 17, '忠孝東路五段', 17],
  ['松高路', 13, '永春市場街', 9],
  ['松壽路', 15, '松德公園街', 12],
  ['信義路五段', 18, '信義路六段', 16],
  ['松勤街', 10, '虎林南巷', 8],
  ['莊敬路', 14, '福德街', 13],
  ['吳興街', 13, '松山家商支街', 10],
];
const southernStreets = ['基隆路二段', '莊敬西街', '松智南街', '松仁路', '松德南街', '虎林街', '林口街'];
const northernStreets = [...vertical, '虎林街', '林口街'];
const outerWidths = [16, 11, 11, 15, 12, 13, 11];
export const expansionBlocks = [];
for (let j = 0; j < districtRows.length; j++) {
  const line = districtGrid[j],
    next = districtGrid[j + 1];
  for (let i = 0; i < line.length; i++) {
    if (i < line.length - 1 && (j === 0 || j > 5 || i >= 4)) {
      const [west, westWidth, east, eastWidth] = outerCrossStreets[j];
      const split = j === 0 ? 3 : 4;
      const name = i < split ? west : east,
        width = i < split ? westWidth : eastWidth;
      const marketLane = j === 2 && i === 5;
      const southLane = j === 5 && i === 5;
      if (marketLane) connect(line[i + 1], line[i], name, width, true);
      else connect(line[i], line[i + 1], name, width, southLane);
    }
    if (!next) continue;
    if (j === 0 || j >= 5 || i >= 5) {
      const names = j >= 5 ? southernStreets : northernStreets;
      connect(line[i], next[i], names[i], outerWidths[i]);
    }
    if (i < line.length - 1 && (j === 0 || j >= 5 || i >= 4)) {
      const district = j === 0 ? 'yongji' : j >= 5 ? 'wuxing' : 'yongchun';
      expansionBlocks.push({
        id: district + '-' + j + '-' + i,
        district,
        corners: [line[i], line[i + 1], next[i + 1], next[i]].map((id) => nodes[id]),
      });
    }
  }
}

// The north and south market alleys occupy existing gaps between two rows of homes.
// Their split junctions connect the same one-way streets to riders, traffic and signs.
export const marketAlleys = {
  yongji: connect(divide(54, 26 / 80), divide(56, 26 / 80), '松隆街市後巷', 6.4, true),
  yongchun: 67,
  wuxing: connect(divide(80, 25 / 75), divide(81, 25 / 75), '莊敬街坊巷', 6.6, true),
};

// Grow around the existing grid. Importantly, the market alleys and all earlier
// streets retain their IDs for traffic, storefronts and fixed road furniture.
const northRows = [-380, -309], southRows = [359, 430];
const cityRows = [...northRows, ...districtRows, ...southRows];
const lastDistrictRow = northRows.length + districtRows.length - 1;
const lastDistrictColumn = districtGrid[0].length - 1;
const cityGrid = cityRows.map((z, row) => {
  const existing = districtGrid[row - northRows.length];
  const west = row < northRows.length ? westernEdge[0] : westernEdge.at(-1);
  const line = existing ?? [west, -63, 24, 106, 182, 264, 350].map((x) => node(x, z));
  return [...line, ...[420, 491, 561].map((x) => node(x, z))];
});
const rimCrossStreets = [
  ['市民大道', 17], ['永吉北街', 12],
  ...outerCrossStreets.map(([, , name, width]) => [name, width]),
  ['信安街', 13], ['吳興南街', 12],
];
const eastStreets = ['松山路', '大道路', '中坡南路'];
const cityWidths = [...outerWidths, 14, 12, 14];
export const outerRingFirstRoad = roads.length;
for (const [row, line] of cityGrid.entries()) {
  const next = cityGrid[row + 1];
  const northern = row < northRows.length;
  const southern = row >= lastDistrictRow;
  for (const [col, current] of line.entries()) {
    const right = line[col + 1];
    if (right !== undefined && (northern || row > lastDistrictRow || col >= lastDistrictColumn)) {
      const [name, width] = rimCrossStreets[row];
      connect(current, right, name, width);
    }
    if (!next) continue;
    if (northern || southern || col > lastDistrictColumn) {
      const name = col > lastDistrictColumn
        ? eastStreets[col - lastDistrictColumn - 1]
        : (northern ? northernStreets : southernStreets)[col];
      connect(current, next[col], name, cityWidths[col]);
    }
    if (right !== undefined && (northern || southern || col >= lastDistrictColumn)) {
      expansionBlocks.push({
        id: 'outer-' + row + '-' + col,
        district: northern ? 'yongji' : southern ? 'wuxing' : 'yongchun',
        corners: [current, right, next[col + 1], next[col]].map((id) => nodes[id]),
      });
    }
  }
}

export const spawn = { x: -121, z: 75.8, heading: Math.PI / 2 };
export const landmarks = [
  { id: '101', name: '台北 101', x: -15, z: 37 },
  { id: 'hall', name: '臺北市政府', x: -18, z: -56 },
  { id: 'village', name: '四四南村', x: -117, z: 109 },
  { id: 'expo', name: '世貿一館', x: -109, z: 35 },
  { id: 'park', name: '信義廣場', x: -16, z: 101 },
  { id: 'malls', name: '信義商圈', x: 65, z: -47 },
  { id: 'yongji', name: '永吉街市', x: 65, z: -202 },
  { id: 'yongchun', name: '永春市場', x: 306, z: -50 },
  { id: 'wuxing', name: '吳興街市', x: 59, z: 254 },
];
export const bounds = { minX: -267, maxX: 575, minZ: cityRows[0] - 13, maxZ: cityRows.at(-1) + 13 };

const segments = roads.map((road) => {
  const a = nodes[road.a],
    b = nodes[road.b];
  return { road, a, dx: b.x - a.x, dz: b.z - a.z, lengthSq: road.length ** 2 };
});
// Index centerlines once for the frequent street lookups during a ride. A
// segment more than one cell diagonal farther than the closest at the center
// cannot be closest anywhere inside that cell (triangle inequality).
const cellSize = 40;
const cellColumns = Math.ceil((bounds.maxX - bounds.minX) / cellSize);
const cellRows = Math.ceil((bounds.maxZ - bounds.minZ) / cellSize);
const cellDiagonal = Math.SQRT2 * cellSize;
function projectedFraction(x, z, { a, dx, dz, lengthSq }) {
  return Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lengthSq));
}
const localSegments = Array.from({ length: cellRows * cellColumns }, (_, index) => {
  const x = bounds.minX + ((index % cellColumns) + 0.5) * cellSize;
  const z = bounds.minZ + (Math.floor(index / cellColumns) + 0.5) * cellSize;
  const distances = segments.map((s) => {
    const t = projectedFraction(x, z, s);
    return (x - (s.a.x + t * s.dx)) ** 2 + (z - (s.a.z + t * s.dz)) ** 2;
  });
  const limit = (Math.sqrt(Math.min(...distances)) + cellDiagonal) ** 2;
  return segments.filter((_, i) => distances[i] <= limit);
});
const junctionRadii = nodes.map(() => 0);
for (const r of roads) {
  for (const id of [r.a, r.b]) junctionRadii[id] = Math.max(junctionRadii[id], r.width / 2 - 0.7);
}
export function nearestRoad(x, z) {
  const col = Math.floor((x - bounds.minX) / cellSize);
  const row = Math.floor((z - bounds.minZ) / cellSize);
  const nearby = col >= 0 && row >= 0 && col < cellColumns && row < cellRows
    ? localSegments[row * cellColumns + col]
    : segments;
  let closest,
    bestT = 0,
    bestX = 0,
    bestZ = 0,
    bestSq = Infinity;
  for (const segment of nearby) {
    const { a, dx, dz } = segment;
    const t = projectedFraction(x, z, segment);
    const px = a.x + t * dx,
      pz = a.z + t * dz;
    const d = (x - px) ** 2 + (z - pz) ** 2;
    if (d < bestSq) {
      closest = segment.road;
      bestT = t;
      bestX = px;
      bestZ = pz;
      bestSq = d;
    }
  }
  return { road: closest, x: bestX, z: bestZ, t: bestT, distance: Math.sqrt(bestSq) };
}
const stopsSpec = [
  ['bento', '阿桂排骨飯', 'restaurant', -112, 76.8],
  ['tea', '松仁青草茶', 'restaurant', 112, 117],
  ['soy', '永春豆漿', 'restaurant', 158, -124.6],
  ['noodle', '松勤牛肉麵', 'restaurant', 78, 136.2],
  ['bao', '灶腳刈包', 'restaurant', -84, -97.2],
  ['rice', '金禾飯糰', 'restaurant', 173, -18.5],
  ['office', '松仁商辦大廳', 'drop', 101, 20],
  ['village', '四四南村入口', 'drop', -116, 136.2],
  ['tower', '台北 101 西門', 'drop', -58, 31],
  ['mall', '松高百貨南門', 'drop', 65, -86.5],
  ['hall', '市政大樓東門', 'drop', 19, -53],
  ['flat', '永春公寓', 'drop', 177, 111],
  ['station', '象山站街口', 'drop', 103, 77.3],
  ['plaza', '信義廣場', 'drop', 1, 77.5],
  ['yongji-rice', '永吉油飯', 'restaurant', 70, -234.4],
  ['songlong-soup', '松隆四神湯', 'restaurant', -31, -234.3],
  ['yongchun-ice', '永春市場粉圓冰', 'restaurant', 308, -88.6],
  ['hulin-noodle', '虎林麵線', 'restaurant', 269.3, 31],
  ['wuxing-rice', '吳興鹹粥', 'restaurant', 64, 285.5],
  ['zhuangjing-dumpling', '莊敬水餃館', 'restaurant', -131, 209.1],
  ['songlong-flat', '松隆國宅門廳', 'drop', -57.9, -204],
  ['yongji-court', '永吉街市北口', 'drop', 48, -234.7],
  ['yongchun-market', '永春市場東口', 'drop', 345.4, -54],
  ['hulin-flat', '虎林公寓門廳', 'drop', 258.4, 107],
  ['wuxing-market', '吳興街市北口', 'drop', 56, 220.8],
  ['school-gate', '家商側門', 'drop', 306, 286.9],
];
export const stops = stopsSpec.map(([id, name, kind, x, z]) => ({
  id,
  name,
  kind,
  x,
  z,
  roadId: nearestRoad(x, z).road.id,
}));

// Directed multi-source Dijkstra with road-interior endpoints. Both ends on the same
// segment can still need a trip around the block if it is one-way.
export function routeBetween(x, z, targetX, targetZ, allowTravel) {
  const s = nearestRoad(x, z),
    g = nearestRoad(targetX, targetZ);
  if (Math.hypot(x - targetX, z - targetZ) < 0.05) return [{ x, z }];
  // A closure applies to the actual portion traversed, including partial streets
  // at both ends. A rider beyond the obstruction can always finish the last metres.
  const permitted = (road, a, b) => !allowTravel || Math.abs(b - a) < 1e-7 || allowTravel(road, a, b);
  const sameStreet = s.road === g.road && (!s.road.oneWay || g.t >= s.t) && permitted(s.road, s.t, g.t);
  if (sameStreet) {
    const a = nodes[s.road.a],
      b = nodes[s.road.b],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const side = (px, pz) => dx * (pz - a.z) - dz * (px - a.x);
    if (side(x, z) * side(targetX, targetZ) >= 0 && Math.max(s.distance, g.distance) <= s.road.width / 2 + 0.25)
      return [
        { x, z },
        { x: targetX, z: targetZ },
      ];
  }
  const dist = Array(nodes.length).fill(Infinity),
    prev = Array(nodes.length).fill(-1),
    seen = new Set();
  const origin = s.road,
    goal = g.road;
  if (permitted(origin, s.t, 1)) dist[origin.b] = (1 - s.t) * origin.length;
  // During a turn the nearest centreline can be the first metres of a one-way
  // side street. The paved intersection still permits taking its other exits.
  const inOriginJunction = Math.hypot(x - nodes[origin.a].x, z - nodes[origin.a].z) < junctionRadii[origin.a];
  if ((!origin.oneWay || inOriginJunction || s.t < 1e-6) && permitted(origin, s.t, 0))
    dist[origin.a] = s.t * origin.length;
  for (;;) {
    let current = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!seen.has(i) && Number.isFinite(dist[i]) && (current < 0 || dist[i] < dist[current])) current = i;
    if (current < 0) break;
    seen.add(current);
    for (const e of adjacency[current]) {
      const forward = e.road.a === current;
      if (!permitted(e.road, forward ? 0 : 1, forward ? 1 : 0)) continue;
      const d = dist[current] + e.length;
      if (d < dist[e.to]) {
        dist[e.to] = d;
        prev[e.to] = current;
      }
    }
  }
  let best = Infinity,
    last = -1;
  if (sameStreet) best = Math.abs(g.t - s.t) * goal.length;
  for (const [id, d] of [
    [goal.a, permitted(goal, 0, g.t) ? g.t * goal.length : Infinity],
    [goal.b, (!goal.oneWay || g.t > 1 - 1e-6) && permitted(goal, 1, g.t) ? (1 - g.t) * goal.length : Infinity],
  ]) {
    if (dist[id] + d < best - 1e-6) {
      best = dist[id] + d;
      last = id;
    }
  }
  if (!Number.isFinite(best)) return [];
  const via = [];
  for (let i = last; i >= 0; i = prev[i]) via.push(nodes[i]);
  const points = [{ x, z }, s, ...via.reverse(), g, { x: targetX, z: targetZ }];
  return points
    .filter((p, i) => !i || Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) > 0.05)
    .map((p) => ({ x: p.x, z: p.z }));
}
