import { nodes, stops } from './world.js';
import { VEHICLES } from './vehicles.js';
import { marketSites } from './market-sites.js';

const clamp = (x, l, h) => Math.max(l, Math.min(h, x));
function point(e, d, o) {
  const n = nodes[e.from],
    t = e.start + d;
  return { x: n.x + t * e.dx + o * e.rx, z: n.z + t * e.dz + o * e.rz };
}
function insideVehicle(p, a, margin) {
  const dx = p.x - a.x,
    dz = p.z - a.z;
  if (Math.abs(dx) + Math.abs(dz) > a.length + 3) return false;
  const sin = Math.sin(a.heading),
    cos = Math.cos(a.heading);
  return (
    Math.abs(dx * sin - dz * cos) < a.length / 2 + margin &&
    Math.abs(dx * cos + dz * sin) < a.width / 2 + margin
  );
}
// A freight or passenger run rejoins the road network and returns around a real
// legal block. It cannot U-turn through its own vehicle queue or reset position.
function deliveryCircuit(first, edges) {
  const parent = new Map([[first.to, null]]),
    todo = [first.to];
  for (let i = 0; i < todo.length && !parent.has(first.from); i++) {
    const n = todo[i];
    for (const e of edges) {
      if (e.from !== n || e.road === first.road || parent.has(e.to)) continue;
      parent.set(e.to, e);
      todo.push(e.to);
    }
  }
  if (!parent.has(first.from)) throw Error('No market return circuit for ' + first.road.name);
  const path = [];
  for (let n = first.from; n !== first.to; ) {
    const e = parent.get(n);
    path.unshift(e);
    n = e.from;
  }
  const loop = [first, ...path];
  return new Map(loop.map((e, i) => [e, loop[(i + 1) % loop.length]]));
}
const shopperStyles = [
  [23, 14, 2, 20],
  [14, 18, 11, 16, 15],
  [20, 2, 10],
];
export function createMarketTraffic(seed, edges) {
  const byRoad = new Map(),
    state = [],
    people = [],
    plots = [];
  const seedShift = (seed >>> 0) % 5;
  for (const [i, s] of marketSites.entries()) {
    const edge = edges.find((e) => e.from === s.from && e.to === s.to && e.road.id === s.roadId);
    if (!edge) throw Error('Missing market approach ' + s.id);
    const origin = nodes[edge.from],
      half = edge.road.width / 2;
    const gate = (s.x - origin.x) * edge.dx + (s.z - origin.z) * edge.dz - edge.start;
    const dock = gate - 8.1,
      cross = gate + 8.6,
      circuit = deliveryCircuit(edge, edges);
    const info = {
      id: s.id,
      name: s.name,
      roadId: s.roadId,
      from: edge.from,
      to: edge.to,
      x: s.x,
      z: s.z,
      phase: 'clear',
      blocked: false,
      delaySeconds: 0,
      queueCount: 0,
      crossers: 0,
      serviceKind: null,
      serviceLabel: null,
      rhythm: '',
    };
    const p = {
      site: s,
      edge,
      half,
      gate,
      dock,
      cross,
      circuit,
      info,
      wave: false,
      nextWave: s.firstWave + seedShift,
      nextPublic: 8 + i * 7,
      nextFreight: 0,
      neighbours: [],
      walkers: [],
      guest: null,
    };
    const curb = half + 1.12,
      cartAt = dock - VEHICLES[s.freight].l / 2 - 1.05;
    const home = point(edge, cartAt, curb);
    p.cart = {
      id: 'cart-' + s.id,
      ...home,
      along: cartAt,
      offset: curb,
      heading: edge.angle,
      loaded: false,
      r: 0.5,
      label: '市場手推車',
    };
    p.stack = {
      id: 'stack-' + s.id,
      ...point(edge, cartAt - 2.1, curb + 0.12),
      heading: edge.angle,
      r: 0.53,
      label: s.cargo,
    };
    const stand = {
      kind: 'pedestrian',
      profile: 'calm',
      edge,
      width: 0.52,
      length: 0.45,
      age: 0,
      speed: 0,
      walking: 1.4,
      crossing: false,
      market: true,
      yaw: 0,
      heading: edge.angle,
      hazard: '',
    };
    p.worker = {
      ...stand,
      id: 'p' + (8000 + i * 10),
      variant: s.worker,
      ...point(edge, cartAt - 0.72, curb),
    };
    people.push(p.worker);
    for (let j = 0; j < s.shoppers; j++) {
      const at = cross + (j - (s.shoppers - 1) / 2) * 0.89;
      const o = (i === 1 ? -1 : 1) * (half + 0.99 + (j % 2) * 0.22);
      const walker = {
        ...stand,
        id: 'p' + (8001 + i * 10 + j),
        variant: shopperStyles[i][j],
        at,
        slot: at - cross,
        offset: o,
        homeSide: Math.sign(o),
        walking: 1.36 + (j % 3) * 0.17,
        ...point(edge, at, o),
      };
      p.walkers.push(walker);
      people.push(walker);
    }
    plots.push(p);
    byRoad.set(s.roadId, p);
    state.push(info);
  }

  const driverSpecs = [];
  for (const [i, p] of plots.entries()) {
    const s = p.site,
      upstream = [...p.circuit.keys()].at(-1);
    for (const freight of [true, false]) {
      const kind = freight ? s.freight : s.passenger,
        e = freight ? p.edge : upstream,
        def = VEHICLES[kind];
      const d = freight ? Math.max(def.l / 2 + 0.3, p.dock - [0, 9.2, 8.4][i]) : e.length * 0.32;
      const offset = freight ? (i === 0 ? p.half - def.w / 2 - 0.8 : p.half * 0.54) : e.road.width * 0.24;
      driverSpecs.push({
        p,
        e,
        d,
        offset,
        kind,
        variant: freight ? s.freightStyle : s.passengerStyle,
        freight,
        ...point(e, d, offset),
        heading: e.angle,
        width: def.w,
        length: def.l,
      });
    }
  }
  function reserved(a) {
    return driverSpecs.some(
      (d) =>
        Math.abs(a.x - d.x) < 9 &&
        Math.abs(a.z - d.z) < 9 &&
        Math.abs((a.x - d.x) * d.e.dx + (a.z - d.z) * d.e.dz) < (d.length + a.length) / 2 + 1 &&
        Math.abs((a.x - d.x) * d.e.rx + (a.z - d.z) * d.e.rz) < (d.width + a.width) / 2 + 0.45,
    );
  }
  function schedule(p, a, freight) {
    a.service = {
      at: p.dock,
      curb: p.half - a.width / 2 - (freight ? 0.82 : 0.48),
      remaining: freight ? p.site.dwell + seedShift : 5.4 + seedShift * 0.38,
      arrived: a.d >= p.dock - 0.28,
      done: false,
      market: p.site.id,
      freight,
    };
    a.doubleTried = true;
    if (a.marketRun) a.marketVisited = true;
    p.guest = a;
  }
  function registerDrivers(cars, setSegment, pose, rng) {
    for (const spec of driverSpecs) {
      const { p, kind, e, d, offset, freight } = spec,
        def = VEHICLES[kind];
      const a = {
        id: 'v' + cars.length,
        kind,
        variant: spec.variant,
        width: def.w,
        length: def.l,
        profile: 'commuter',
        marketRun: p.site.id,
        commute: p.circuit,
        cruise: def.v * 0.88,
        outer: true,
        speed: 2.3,
        yaw: 0,
        heading: 0,
        state: 'drive',
        planIn: 8,
        braking: false,
        hazard: '',
        door: 0,
      };
      setSegment(a, e, rng, offset);
      a.d = d;
      a.service = null;
      a.marketLastEdge = e;
      if (freight) {
        p.freighter = a;
        schedule(p, a, true);
        if (a.service.arrived) {
          a.speed = 0;
          a.state = 'curb';
        }
      } else p.pickup = a;
      pose(a);
      cars.push(a);
    }
  }

  function laneBlocked(a, candidate, clearance = 0) {
    const p = byRoad.get(a.edge.road.id);
    if (!p || a.edge !== p.edge || !p.cart.busy || p.guest === a) return false;
    return (
      Math.abs(a.d - p.cart.along) < a.length / 2 + p.cart.r + Math.min(2, clearance) &&
      Math.abs(candidate - p.cart.offset) < a.width / 2 + p.cart.r + 0.15
    );
  }
  function yieldToActivity(a, safeLane, stopFor) {
    const p = byRoad.get(a.edge.road.id);
    if (!p) return;
    const e = a.edge;
    if (e === p.edge && p.guest?.service?.arrived && !p.guest.service.done && a !== p.guest) {
      const v = p.guest,
        offset = Math.min(v.offset - v.width / 2, p.cart.busy ? p.cart.offset - p.cart.r : Infinity);
      const rear = Math.min(v.d - v.length / 2, p.cart.busy ? p.cart.along - p.cart.r : Infinity);
      const gap = rear - a.d - a.length / 2;
      if (gap < 15 && a.d < v.d + v.length / 2 && a.offset + a.width / 2 > offset - 0.2) {
        const inner = Math.max(a.width / 2 + 0.22, offset - a.width / 2 - 0.5);
        if (inner + a.width / 2 < offset - 0.25 && safeLane(a, inner, 1.35)) {
          a.targetOffset = inner;
          a.outer = false;
        }
        if (a.offset + a.width / 2 > offset - 0.18 && a.d < v.d) stopFor(gap - 0.4, 'marketYield');
      }
    }
    if (!p.wave) return;
    // The far half may move as soon as the last shopper has passed it.
    const reverse = e !== p.edge,
      crossPoint = point(p.edge, p.waveAt, 0);
    const n = nodes[e.from],
      mid = (crossPoint.x - n.x) * e.dx + (crossPoint.z - n.z) * e.dz - e.start;
    const front = a.d + a.length / 2,
      start = mid - p.walkers.length * 0.45 - 0.55;
    if (front > start + 0.35 || start - front > 19) return;
    const side = reverse ? -a.offset : a.offset;
    const blocked = p.walkers.some((w) => {
      if (!w.go) return false;
      const end = w.destination;
      return (
        Math.min(w.offset, end) < side + a.width / 2 + 0.5 &&
        Math.max(w.offset, end) > side - a.width / 2 - 0.5
      );
    });
    if (blocked) stopFor(start - front, 'marketCrossing');
  }
  function trackWalkers(ambient) {
    for (const p of plots) {
      // Ordinary pavement routes are fixed. Index overlapping routes once,
      // including the sidewalks of adjoining intersections near the truck.
      p.neighbours = ambient.filter((person) =>
        person.points.some((at) => Math.abs(p.site.x - at.x) < 75 && Math.abs(p.site.z - at.z) < 75),
      );
    }
  }
  function propInPath(roadId, x, z) {
    const p = byRoad.get(roadId);
    if (!p) return false;
    return [p.cart, p.stack].some((prop) => (x - prop.x) ** 2 + (z - prop.z) ** 2 < (prop.r + 0.28) ** 2);
  }
  function nearPerson(p, point, self, margin = 0.56) {
    const close = (other) =>
      other !== self && (point.x - other.x) ** 2 + (point.z - other.z) ** 2 < margin ** 2;
    return p.neighbours.find(close) || p.walkers.find(close) || (close(p.worker) ? p.worker : null);
  }
  function dispatch(p, time, traffic, rush) {
    const s = p.site,
      e = p.edge;
    const old = p.guest;
    if (old && (old.edge !== e || !old.service || old.service.done)) {
      if (old.service?.freight) p.nextFreight = time + s.period * 0.62;
      p.guest = null;
      p.nextPublic = time + (rush ? 7 : 13) + (s.period % 8);
    }
    for (const a of [p.freighter, p.pickup]) {
      if (a.edge !== a.marketLastEdge) {
        a.marketLastEdge = a.edge;
        a.service = null;
        a.marketVisited = false;
      }
      if (a.edge === e && !a.turn && !a.marketVisited && a.d <= p.dock + 0.3 && !p.guest) {
        schedule(p, a, a === p.freighter);
        a.marketVisited = true;
      }
      if (a.service?.market) a.doubleTried = true;
    }
    if (!p.guest && time >= p.nextPublic) {
      const candidates = traffic.filter(
        (a) =>
          a.edge === e &&
          !a.turn &&
          !a.claim &&
          !a.marketRun &&
          !a.service?.arrived &&
          a.d < p.dock - 0.3 &&
          p.dock - a.d < 18,
      );
      const supply =
        time >= p.nextFreight &&
        candidates.find(
          (a) => a.kind === s.freight && (a.kind === 'van' ? [0, 2, 4] : [0, 1, 2, 3]).includes(a.variant),
        );
      const visitor = supply || candidates.find((a) => ['taxi', 'van', 'hatch', 'car'].includes(a.kind));
      if (visitor) {
        schedule(p, visitor, !!supply);
        p.nextPublic = time + s.period / 2;
      }
    }
  }
  function moveCart(p, dt, traffic, player) {
    const e = p.edge;
    const guest = p.guest,
      service = guest?.service,
      loading = !!service?.freight && service.arrived && !service.done;
    if (guest) guest.doubleTried = true;
    const cart = p.cart,
      curb = p.half + 1.12;
    const collecting = loading && service.remaining > 3.4 && !cart.loaded;
    const target = collecting ? guest.offset : curb;
    const nextOffset = cart.offset + clamp(target - cart.offset, -1.38 * dt, 1.38 * dt);
    const next = point(e, cart.along, nextOffset);
    const nextWorker = point(e, cart.along - 0.75, nextOffset);
    const clear =
      !traffic.some(
        (v) => v !== guest && (insideVehicle(next, v, 0.56) || insideVehicle(nextWorker, v, 0.38)),
      ) &&
      !nearPerson(p, nextWorker, p.worker) &&
      !nearPerson(p, next, p.worker, 0.8) &&
      (!player ||
        (Math.hypot(next.x - player.x, next.z - player.z) > 1.12 &&
          Math.hypot(nextWorker.x - player.x, nextWorker.z - player.z) > 0.92));
    const step = clear ? nextOffset - cart.offset : 0;
    cart.offset += step;
    Object.assign(cart, point(e, cart.along, cart.offset));
    cart.busy = cart.offset - cart.r < p.half;
    if (collecting && Math.abs(cart.offset - target) < 0.035) cart.loaded = true;
    if (!collecting && Math.abs(cart.offset - curb) < 0.035) cart.loaded = false;
    const worker = p.worker;
    worker.age += dt;
    worker.speed = dt ? Math.abs(step) / dt : 0;
    Object.assign(worker, point(e, cart.along - 0.75, cart.offset));
    worker.heading = step ? Math.atan2(e.rx * Math.sign(step), -e.rz * Math.sign(step)) : e.angle;
    worker.crossing = cart.busy;
    worker.hazard = worker.crossing ? '市場推車卸貨' : '';
  }
  function stageWave(p, time, traffic) {
    const s = p.site,
      e = p.edge;
    if (!p.wave && time >= p.nextWave) {
      // Select a common gap. Everybody stages on the sidewalk before the first
      // shopper steps off; a stopped vehicle must be able to clear the strip.
      let best = Infinity,
        chosen = p.cross;
      for (const at of [p.cross, p.cross + 4, p.cross + 8, p.cross + 11]) {
        if (at + p.walkers.length / 2 > e.length - 6) continue;
        const curbPoint = point(e, at, p.half - 0.4);
        if (
          stops.some(
            (stop) =>
              stop.roadId === s.roadId &&
              Math.hypot(stop.x - curbPoint.x, stop.z - curbPoint.z) < p.walkers.length / 2 + 3.3,
          )
        )
          continue;
        let penalty = Math.abs(at - p.cross) * 0.18;
        for (const v of traffic) {
          const n = nodes[e.from];
          const along = (v.x - n.x) * e.dx + (v.z - n.z) * e.dz - e.start;
          if (Math.abs(along - at) < v.length / 2 + p.walkers.length * 0.49 + 1)
            penalty += v.speed < 1 ? 42 : 5;
        }
        if (penalty < best) {
          best = penalty;
          chosen = at;
        }
      }
      p.waveAt = chosen;
      p.requested = time;
      p.openCross = false;
      p.wave = true;
      for (const [j, w] of p.walkers.entries()) {
        w.go = true;
        w.startAt = time + j * 0.47;
        w.destination = -w.homeSide * (p.half + 1.01 + (j % 2) * 0.22);
      }
    }
    if (p.wave && !p.openCross) {
      const staged = p.walkers.every((w) => Math.abs(w.at - (p.waveAt + w.slot)) < 0.03);
      const clear = traffic.every((v) => {
        const n = nodes[e.from],
          along = (v.x - n.x) * e.dx + (v.z - n.z) * e.dz - e.start;
        return Math.abs(along - p.waveAt) > v.length / 2 + p.walkers.length * 0.45 + 0.46;
      });
      if (staged && clear) p.openCross = true;
      else if (time - p.requested > 13) {
        for (const w of p.walkers) w.go = false;
        p.wave = false;
        p.nextWave = time + 7;
      }
    }
  }
  function walkShoppers(p, dt, time, traffic, player, rush) {
    const s = p.site,
      e = p.edge;
    for (const w of p.walkers) {
      w.speed = 0;
      w.age += dt;
      if (!w.go || time < w.startAt) continue;
      if (!p.openCross) {
        const diff = p.waveAt + w.slot - w.at,
          slide = clamp(diff, -w.walking * dt, w.walking * dt);
        const next = point(e, w.at + slide, w.offset);
        if (nearPerson(p, next, w) || (player && Math.hypot(next.x - player.x, next.z - player.z) < 0.89))
          continue;
        w.at += slide;
        Object.assign(w, next);
        w.speed = dt ? Math.abs(slide) / dt : 0;
        w.heading = e.angle + (slide < 0 ? Math.PI : 0);
        continue;
      }
      const diff = w.destination - w.offset,
        delta = clamp(diff, -w.walking * dt, w.walking * dt);
      const dest = point(e, w.at, w.offset + delta);
      const blocker = traffic.find((v) => insideVehicle(dest, v, 0.4));
      const riderInPath = player && Math.hypot(dest.x - player.x, dest.z - player.z) < 0.9;
      const neighbour = nearPerson(p, dest, w);
      if (blocker || riderInPath || neighbour) {
        // A rider may park inside a live crossing. Move alongside the body
        // before trying to cross its lane, without shifting through neighbours.
        const obstruction = riderInPath ? player : blocker || neighbour;
        const along = (w.x - obstruction.x) * e.dx + (w.z - obstruction.z) * e.dz;
        const side = Math.sign(along || 1),
          distance = w.walking * dt;
        for (const sign of [side, -side]) {
          const at = w.at + sign * distance;
          if (Math.abs(at - p.waveAt) > p.walkers.length * 0.5 + 2.4) continue;
          const sideStep = point(e, at, w.offset);
          if (
            traffic.some((v) => insideVehicle(sideStep, v, 0.38)) ||
            (player && Math.hypot(sideStep.x - player.x, sideStep.z - player.z) < 0.89) ||
            nearPerson(p, sideStep, w)
          )
            continue;
          w.at = at;
          Object.assign(w, sideStep);
          w.speed = w.walking;
          w.heading = e.angle + (sign < 0 ? Math.PI : 0);
          break;
        }
        continue;
      }
      w.offset += delta;
      Object.assign(w, dest);
      w.heading = Math.atan2(e.rx * Math.sign(delta), -e.rz * Math.sign(delta));
      w.crossing = Math.abs(w.offset) < p.half + 0.2;
      w.speed = w.walking;
      w.hazard = w.crossing ? '市場人潮穿越' : '';
      if (Math.abs(diff) <= w.walking * dt) {
        w.go = false;
        w.crossing = false;
        w.homeSide = Math.sign(w.destination);
        w.speed = 0;
        w.hazard = '';
      }
    }
    if (p.wave && !p.walkers.some((w) => w.go)) {
      p.wave = false;
      p.nextWave = time + s.period * (rush ? 0.52 : 0.83) + (Math.floor(time / s.period) % 3) * 3 + seedShift;
    }
  }
  function updateState(p, traffic) {
    const service = p.guest?.service,
      occupied = !!service?.arrived && !service.done;
    const crossing = p.walkers.filter((w) => w.crossing);
    const holding =
      p.wave && traffic.some((a) => a.edge === p.edge && a.state === 'marketCrossing' && a.speed < 1.2);
    const blocked = occupied || crossing.length > 0 || holding || p.cart.busy;
    const lead = crossing.length || holding ? p.waveAt : p.dock;
    const queueCount = blocked
      ? traffic.filter(
          (a) =>
            a !== p.guest &&
            a.edge === p.edge &&
            !a.turn &&
            a.d < lead - 0.5 &&
            a.d > lead - 28 &&
            a.speed < 1.2,
        ).length
      : 0;
    let phase = 'clear';
    if (occupied) phase = service.freight ? 'unloading' : 'curbStop';
    else if (crossing.length || holding) phase = 'crossing';
    else if (p.cart.busy) phase = 'clearing';
    else if (service) phase = 'arriving';
    const remainingCrossing = crossing.reduce(
      (seconds, w) => Math.max(seconds, Math.abs(w.destination - w.offset) / w.walking),
      0,
    );
    const delay = (occupied ? Math.min(21, service.remaining) : 0) + remainingCrossing + queueCount * 1.8;
    Object.assign(p.info, {
      phase,
      blocked,
      queueCount,
      crossers: crossing.length,
      delaySeconds: blocked ? Math.max(1, Math.round(Math.min(50, delay))) : 0,
      serviceKind: service ? p.guest.kind : null,
      serviceLabel: service ? (service.freight ? p.site.cargo + '卸貨' : '臨停接送') : null,
    });
  }
  function update(dt, time, roadTraffic, player) {
    for (const p of plots) {
      const s = p.site,
        traffic = roadTraffic[s.roadId];
      const rush = (time + s.firstWave + seedShift) % (s.period * 2) < s.period * 0.98;
      p.info.rhythm = rush ? s.rushLabel : '離峰補貨';
      dispatch(p, time, traffic, rush);
      moveCart(p, dt, traffic, player);
      stageWave(p, time, traffic);
      walkShoppers(p, dt, time, traffic, player, rush);
      updateState(p, traffic);
    }
  }
  function contacts(x, z) {
    const out = [];
    for (const p of plots)
      for (const prop of [p.cart, p.stack]) {
        if (Math.abs(prop.x - x) < 3 && Math.abs(prop.z - z) < 3)
          out.push({ id: prop.id, x: prop.x, z: prop.z, r: prop.r, kind: prop.label });
      }
    return out;
  }
  return {
    state,
    plots,
    people,
    registerDrivers,
    reserved,
    trackWalkers,
    propInPath,
    laneBlocked,
    yieldToActivity,
    update,
    contacts,
  };
}
