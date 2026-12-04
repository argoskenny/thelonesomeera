import { marketAlleys, nearestRoad, nodes, roads, routeBetween, stops } from './world.js';
import { nextManeuver, ridingDirections } from './navigation.js';
import { marketSites } from './market-sites.js';

const length = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const gates = marketSites.map((site) => {
  const stop = stops.find((s) => s.id === site.gate);
  const district = site.id,
    road = roads[site.roadId],
    alley = roads[marketAlleys[district]];
  const from = nodes[site.from],
    to = nodes[site.to];
  const ux = (to.x - from.x) / road.length,
    uz = (to.z - from.z) / road.length;
  const gateAt = (stop.x - from.x) * ux + (stop.z - from.z) * uz;
  const exit = nodes[alley.b];
  const rejoin = routeBetween(exit.x, exit.z, to.x, to.z, (r) => r !== road);
  return { district, stop, road, alley, from, to, ux, uz, gateAt, rejoin };
});
const direct = (p, q, allow) => routeBetween(p.x, p.z, q.x, q.z, allow);
const merge = (...paths) =>
  paths
    .flat()
    .filter((p, i, all) => !i || length(p, all[i - 1]) > 0.05)
    .map(({ x, z }) => ({ x, z }));
const along = (g, p) => (p.x - g.from.x) * g.ux + (p.z - g.from.z) * g.uz;
const across = (g, p) => (p.x - g.from.x) * g.uz - (p.z - g.from.z) * g.ux;

function gateFor(market) {
  if (!market) return null;
  const id = typeof market === 'string' ? market : market.id;
  return gates.find((g) => g.road.id === market.roadId || g.district === id || g.stop.id === id);
}
function atEntrance(g, p) {
  return Math.abs(across(g, p)) <= g.road.width / 2 + 1 && along(g, p) >= 0 && along(g, p) <= g.road.length;
}
function crossesQueue(g, raw) {
  const hold = g.gateAt - 10;
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1],
      b = raw[i];
    if (Math.abs(across(g, a)) > g.road.width / 2 + 0.3 || Math.abs(across(g, b)) > g.road.width / 2 + 0.3)
      continue;
    if (along(g, a) <= hold + 0.05 && along(g, b) > hold + 0.05) return true;
  }
  return false;
}
function avoidQueue(g) {
  // The unloading vehicle stops on the approach, eight metres before the gate.
  // Leave the market's opposite lane and the short stretch after the vehicle usable.
  const at = (g.gateAt - 8) / g.road.length;
  return (road, a, b) => {
    if (road !== g.road) return true;
    const start = g.from.id === road.a ? a : 1 - a;
    const end = g.from.id === road.a ? b : 1 - b;
    return end < start || start > at + 0.00001 || end < at - 0.00001;
  };
}
function reachApproach(player, node, gate, avoid) {
  const approach = direct(player, node, (road) => road !== gate.road);
  return approach.length ? approach : direct(player, node, avoid);
}
function details(player, target, raw, approach, gate) {
  const route = ridingDirections(player.x, player.z, target, raw);
  return {
    raw,
    route,
    approach,
    alleyName: gate?.alley.name ?? '',
    distance: route.reduce((sum, point, i) => sum + (i ? length(point, route[i - 1]) : 0), 0),
    maneuver: nextManeuver(player, target, raw),
  };
}
function finishFrom(start, target, curb, avoid) {
  if (curb) {
    const goal = nearestRoad(target.x, target.z);
    return merge([start, { x: goal.x, z: goal.z }, target]);
  }
  return direct(start, target, avoid);
}
function remainingFrom(p, route) {
  let match = null,
    closest = Infinity;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i],
      dx = b.x - a.x,
      dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const middle = nearestRoad((a.x + b.x) / 2, (a.z + b.z) / 2);
    if (len < 1 || middle.distance > 0.15) continue;
    const fraction = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (len * len)));
    const projection = { x: a.x + fraction * dx, z: a.z + fraction * dz },
      gap = length(p, projection);
    if (gap < closest && gap <= middle.road.width / 2 + 0.6) {
      closest = gap;
      match = { projection, i };
    }
  }
  return match ? merge([p, match.projection], route.slice(match.i)) : null;
}
function committed(g, p) {
  // Once past the junction, never send a rider back up the approach for a new choice.
  return atEntrance(g, p) && along(g, p) > 3.2 && along(g, p) < g.road.length - 3.2;
}
function passedAlleyTurn(g, p) {
  const street = nearestRoad(p.x, p.z);
  if (street.road === g.alley && street.t * g.alley.length > 3.5 && (1 - street.t) * g.alley.length > 2)
    return true;
  for (let i = 1; i < g.rejoin.length; i++) {
    const a = g.rejoin[i - 1],
      b = g.rejoin[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      span = Math.hypot(dx, dz);
    if (span < 1 || nearestRoad((a.x + b.x) / 2, (a.z + b.z) / 2).road !== street.road) continue;
    const advance = ((p.x - a.x) * dx + (p.z - a.z) * dz) / span;
    if (
      advance > 3.5 &&
      advance < span - 2 &&
      (!Number.isFinite(p.heading) || Math.sin(p.heading) * dx - Math.cos(p.heading) * dz > 0.45 * span)
    )
      return true;
  }
  const fork = nodes[g.alley.a],
    dx = g.from.x - fork.x,
    dz = g.from.z - fork.z;
  const span = Math.hypot(dx, dz);
  if (span < 1) return false;
  const progress = ((p.x - fork.x) * dx + (p.z - fork.z) * dz) / span;
  const side = Math.abs((p.x - fork.x) * dz - (p.z - fork.z) * dx) / span;
  if (progress < 4 || progress > span - 2 || side > 5.8) return false;
  return !Number.isFinite(p.heading) || Math.sin(p.heading) * dx - Math.cos(p.heading) * dz > 0.45 * span;
}

// Select the first affected market in travel order. A destination on an unaffected
// street can still be reached via a blocked entrance en route.
export function relevantMarket(player, target, raw, markets) {
  const ranked = [];
  for (const market of markets ?? []) {
    const g = gateFor(market);
    if (!g || committed(g, player) || passedAlleyTurn(g, player) || length(player, g.stop) < 10) continue;
    let cost = 0,
      encountered = false;
    for (let i = 1; i < raw.length; i++) {
      if (crossesQueue(g, [raw[i - 1], raw[i]])) {
        ranked.push({ market, cost: cost + Math.max(0, g.gateAt - 10 - along(g, raw[i - 1])) });
        encountered = true;
        break;
      }
      cost += length(raw[i - 1], raw[i]);
    }
    if (!encountered && target.id === g.stop.id) ranked.push({ market, cost });
  }
  return ranked.sort((a, b) => a.cost - b.cost)[0]?.market ?? null;
}

// 'normal' preserves the game's usual shortest route. An explicit choice persists
// through route refreshes while the rider moves along the alley and its return leg.
export function marketRoute(player, target, market, choice = 'normal') {
  const g = gateFor(market),
    normal = direct(player, target);
  if (!g || choice === 'normal') return details(player, target, normal, 'normal', g);
  const curb = nearestRoad(target.x, target.z).road === g.road;
  if (curb && length(player, target) < 11) return details(player, target, normal, 'curb', g);
  const avoid = avoidQueue(g);
  if (choice === 'wait') {
    if (curb) {
      const remaining = remainingFrom(player, finishFrom(g.from, target, true));
      if (remaining) return details(player, target, remaining, 'main', g);
    }
    if (!curb || crossesQueue(g, normal) || committed(g, player))
      return details(player, target, normal, 'main', g);
    const approach = reachApproach(player, g.from, g, avoid);
    const continuation = finishFrom(g.from, target, true);
    return details(player, target, merge(approach, continuation), 'main', g);
  }
  const entry = nodes[g.alley.a],
    exit = nodes[g.alley.b];
  const returnLeg = merge(g.rejoin, finishFrom(g.to, target, curb, avoid));
  const remaining = remainingFrom(player, returnLeg);
  if (remaining) return details(player, target, remaining, 'alley', g);
  if (committed(g, player)) return details(player, target, direct(player, target, avoid), 'alley', g);
  const street = nearestRoad(player.x, player.z);
  if (street.road === g.alley)
    return details(player, target, merge(direct(player, exit, avoid), returnLeg), 'alley', g);
  const approach = reachApproach(player, entry, g, avoid);
  return details(player, target, merge(approach, [entry, exit], returnLeg), 'alley', g);
}

export function marketRouteOptions(player, target, market) {
  const g = gateFor(market);
  const wait = marketRoute(player, target, market, 'wait');
  if (
    !g ||
    committed(g, player) ||
    passedAlleyTurn(g, player) ||
    length(player, g.stop) < 10 ||
    (target.id !== g.stop.id && !crossesQueue(g, wait.raw))
  )
    return { wait, detour: null };
  const detour = marketRoute(player, target, market, 'detour');
  if (detour.raw.length === wait.raw.length && detour.raw.every((p, i) => length(p, wait.raw[i]) < 0.1))
    return { wait, detour: null };
  return { wait, detour };
}
