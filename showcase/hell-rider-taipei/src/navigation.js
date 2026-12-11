import { nearestRoad, routeBetween } from './world.js';

const length = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });

// Keep the directed street sequence from Dijkstra, then move the paint to the right-hand lane.
export function ridingDirections(x, z, destination, raw = routeBetween(x, z, destination.x, destination.z), findRoad = nearestRoad) {
  if (raw.length < 2) return raw;
  const start = findRoad(x, z),
    end = findRoad(destination.x, destination.z);
  if (
    start.road.id === end.road.id &&
    (!start.road.oneWay || start.t <= end.t) &&
    raw.length <= 4 &&
    length({ x, z }, destination) < 18
  )
    return [
      { x, z },
      { x: destination.x, z: destination.z },
    ];
  // A turn inside a junction can be closer to a different street than the one
  // in the selected route. Retain its supplied projection when rejoining mid-turn.
  const first =
    start.distance > 0.1 &&
    raw.length > 2 &&
    length({ x, z }, raw[1]) < 11 &&
    findRoad(raw[1].x, raw[1].z).distance < 0.05
      ? raw[1]
      : start;
  const center = [{ x: first.x, z: first.z }, ...raw.slice(1, -1), { x: end.x, z: end.z }].filter(
    (p, i, all) => !i || length(p, all[i - 1]) > 0.08,
  );
  const result = [{ x, z }];
  let prior = null;
  for (let i = 1; i < center.length; i++) {
    const a = center[i - 1],
      b = center[i],
      d = length(a, b);
    if (d < 0.01) continue;
    const unit = { x: (b.x - a.x) / d, z: (b.z - a.z) / d },
      mid = between(a, b, 0.5);
    const road = findRoad(mid.x, mid.z).road,
      offset = road.oneWay ? 0 : road.laneOffsets?.[unit.x * road.dx + unit.z * road.dz >= 0 ? 0 : 1] ?? road.width * 0.28;
    const laneA = { x: a.x - unit.z * offset, z: a.z + unit.x * offset };
    const laneB = { x: b.x - unit.z * offset, z: b.z + unit.x * offset };
    const cut = Math.min(4.8, d * 0.2);
    const enter = i === 1 ? laneA : between(laneA, laneB, cut / d);
    if (prior) {
      const from = result[result.length - 1],
        bend = between(prior, laneA, 0.5);
      for (const t of [0.33, 0.67]) result.push(between(between(from, bend, t), between(bend, enter, t), t));
    }
    result.push(enter);
    result.push(i === center.length - 1 ? laneB : between(laneA, laneB, 1 - cut / d));
    prior = laneB;
  }
  result.push({ x: destination.x, z: destination.z });
  return result.filter((p, i, all) => !i || length(p, all[i - 1]) > 0.08);
}

// Use the unsmoothed centreline to name the upcoming junction. Painted curves contain
// several vertices per turn, which would split one instruction into several small bends.
export function nextManeuver(player, stop, raw, findRoad = nearestRoad) {
  const curb = Math.hypot(player.x - stop.x, player.z - stop.z);
  if (curb < 15) {
    const lateral =
      (stop.x - player.x) * Math.cos(player.heading) + (stop.z - player.z) * Math.sin(player.heading);
    return curb < 4.5
      ? '靠邊煞停後交接'
      : lateral > 1.2
        ? '目的地在右側'
        : lateral < -1.2
          ? '目的地在左側'
          : '目的地就在前方';
  }
  const onStreet = raw.filter((p) => findRoad(p.x, p.z).distance < 0.1);
  let meters = 0;
  for (let i = 1; i < onStreet.length; i++) {
    const a = onStreet[i - 1],
      b = onStreet[i],
      c = onStreet[i + 1];
    meters += length(a, b);
    if (!c || length(a, b) < 0.25 || length(b, c) < 0.25) continue;
    const before = Math.atan2(b.x - a.x, a.z - b.z),
      after = Math.atan2(c.x - b.x, b.z - c.z);
    const delta = Math.atan2(Math.sin(after - before), Math.cos(after - before));
    if (Math.abs(delta) < 0.55) continue;
    const mid = between(b, c, 0.5),
      name = findRoad(mid.x, mid.z).road.name;
    return (
      Math.round(meters) +
      ' m 後' +
      (Math.abs(delta) > 2.6 ? '迴轉' : delta > 0 ? '右轉' : '左轉') +
      '進入' +
      name
    );
  }
  return '沿' + findRoad(stop.x, stop.z).road.name + '前往目的地';
}
