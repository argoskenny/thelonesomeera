import { nodes, roads } from '../src/world.js';

export const streetSegments = roads.map((road) => {
  const a = nodes[road.a],
    b = nodes[road.b];
  return {
    x: a.x,
    z: a.z,
    ux: (b.x - a.x) / road.length,
    uz: (b.z - a.z) / road.length,
    length: road.length,
    halfWidth: road.width / 2,
  };
});

// Run on the same 60 Hz game loop as the physical gamepad. All world and actor data
// read by the driver is observational; only the three normalized pad axes are sent.
export function drive({
  path,
  streets,
  fixtures,
  stopAtEnd = false,
  curbParking = false,
  checkpoint = null,
}) {
  const qa = window.riderQA;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const range = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const round = (v) => Math.round(v * 100) / 100;
  const lengths = [0];
  for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + range(path[i], path[i - 1]));
  const stopRadius = curbParking ? 1.05 : 4.2;
  const total = lengths.at(-1),
    target = path.at(-1);
  let progress = 0,
    priorBias = 0,
    priorHearts = qa.snapshot().hearts,
    nearbyPeak = 0;
  const contacts = [];
  let checkpointDistance = Infinity;
  function at(along) {
    for (let i = 1; i < path.length; i++) {
      if (lengths[i] < along) continue;
      const f = (along - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
      return [
        path[i - 1][0] + (path[i][0] - path[i - 1][0]) * f,
        path[i - 1][1] + (path[i][1] - path[i - 1][1]) * f,
      ];
    }
    return target;
  }
  function pavedClearance(x, z, r) {
    const dx = x - r.x,
      dz = z - r.z;
    const t = clamp(dx * r.ux + dz * r.uz, 0, r.length);
    return r.halfWidth - Math.hypot(dx - t * r.ux, dz - t * r.uz);
  }
  function pad(p, angle, speed) {
    const correction = wrap(angle - p.heading) * 1.8 - p.steer * 0.18;
    return {
      gas: p.speed < speed - 0.16 ? 1 : 0,
      brake: p.speed > speed + 0.17 ? 1 : 0,
      left: clamp(-correction, 0, 1),
      right: clamp(correction, 0, 1),
    };
  }
  const maxSteps = Math.max(1500, Math.ceil((60 + total / 3) * 10));
  for (let step = 0; step < maxSteps; step++) {
    const s = qa.snapshot(),
      p = s.player;
    if (s.hearts < priorHearts) {
      contacts.push({ x: round(p.x), z: round(p.z), notice: s.notice });
      priorHearts = s.hearts;
    }
    if (checkpoint) checkpointDistance = Math.min(checkpointDistance, range([p.x, p.z], checkpoint));
    const result = {
      checkpointDistance: checkpoint ? round(checkpointDistance) : null,
      x: round(p.x),
      z: round(p.z),
      street: s.street,
      hearts: s.hearts,
      meters: round(s.meters),
      seconds: round(s.shiftTime),
      nearbyPeak,
      contacts,
    };
    if (s.mode !== 'ride') return { ...result, failure: 'shift ended' };
    const goalDistance = range([p.x, p.z], target);
    if (stopAtEnd ? goalDistance < stopRadius && Math.abs(p.speed) < 1.55 : goalDistance < 3.8) return result;
    if (stopAtEnd && goalDistance < stopRadius - 0.18) {
      // Use short brake pulses so that holding the brake never becomes reverse.
      qa.step(2, { brake: p.speed > 0.1 ? 1 : 0 });
      continue;
    }
    for (let i = 1; i < path.length; i++) {
      if (lengths[i] < progress || lengths[i - 1] > progress + 11) continue;
      const a = path[i - 1],
        dx = path[i][0] - a[0],
        dz = path[i][1] - a[1];
      const f = clamp(((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      if (Math.hypot(p.x - a[0] - dx * f, p.z - a[1] - dz * f) < 7.5)
        progress = Math.max(progress, lengths[i - 1] + f * (lengths[i] - lengths[i - 1]));
    }
    const aim = at(Math.min(total, progress + Math.max(12, p.speed * 1.8)));
    const base = Math.atan2(aim[0] - p.x, p.z - aim[1]),
      distance = range(aim, [p.x, p.z]);
    const actors = s.actors
      .filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 19 + a.length * 0.5)
      .map((a) => ({
        ...a,
        fx: Math.sin(a.heading),
        fz: -Math.cos(a.heading),
        half: a.width * 0.49,
        tail: Math.max(0, a.length * 0.5 - a.width * 0.49),
      }));
    nearbyPeak = Math.max(nearbyPeak, actors.length);
    const localStreets = streets.filter((r) => pavedClearance(p.x, p.z, r) > -16);
    const localFixtures = fixtures.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) < 18 + f.length * 0.5);
    const cruiseLimit = Math.abs(wrap(base - p.heading)) > 0.68 ? 4.1 : 8;
    const cruising = stopAtEnd
      ? Math.min(cruiseLimit, Math.sqrt(11 * Math.max(0.5, goalDistance - stopRadius + 1.5)))
      : cruiseLimit;
    let best;
    for (const bias of [0, -0.28, 0.28, -0.58, 0.58, -0.95, 0.95, -1.35, 1.35]) {
      const angle = base + bias;
      for (const speed of [cruising, Math.min(cruising, 2.8), 0]) {
        if (bias && !speed) continue;
        let x = p.x,
          z = p.z,
          v = p.speed,
          h = p.heading,
          steer = p.steer,
          cost = 0;
        const dt = 0.105;
        for (let j = 1; j <= 13; j++) {
          const t = j * dt;
          const error = clamp(wrap(angle - h) * 1.8 - steer * 0.18, -1, 1);
          steer += (error - steer) * (1 - Math.exp(-9 * dt));
          if (v < speed - 0.16) v += 7.8 * (1 - v / 23.5) * dt;
          else if (v > speed + 0.17) v = Math.max(0, v - 15 * dt);
          else v = Math.max(0, v - (0.72 + v * 0.115) * dt);
          h += steer * Math.min(1, v / 2.4) * (2.05 - 0.043 * v) * dt;
          x += Math.sin(h) * v * dt;
          z -= Math.cos(h) * v * dt;
          let gap = 10;
          for (const a of actors) {
            const mx = x - a.x - a.fx * a.speed * t,
              mz = z - a.z - a.fz * a.speed * t;
            const along = clamp(mx * a.fx + mz * a.fz, -a.tail, a.tail);
            gap = Math.min(gap, Math.hypot(mx - along * a.fx, mz - along * a.fz) - a.half - 0.64);
          }
          for (const f of localFixtures) {
            const dx = x - f.x,
              dz = z - f.z;
            const along = Math.max(0, Math.abs(dx * f.dx + dz * f.dz) - f.length / 2);
            const across = Math.max(0, Math.abs(-dx * f.dz + dz * f.dx) - f.width / 2);
            gap = Math.min(gap, Math.hypot(along, across) - 0.64);
          }
          let edge = -Infinity;
          for (const r of localStreets) edge = Math.max(edge, pavedClearance(x, z, r));
          cost +=
            (Math.max(0, 0.4 - gap) ** 2 * 22) / (0.5 + t) +
            (Math.max(0, 0.03 - gap) * 68) / (0.25 + t) +
            (curbParking && goalDistance < 9 ? 0 : Math.max(0, 0.65 - edge) * 16);
        }
        const value =
          (distance - range(aim, [x, z])) * 2.6 +
          v * 0.35 -
          cost -
          Math.abs(bias) * 0.4 -
          Math.abs(bias - priorBias) * 0.35;
        if (!best || value > best.value) best = { angle, bias, speed, value };
      }
    }
    priorBias = best.bias;
    qa.step(6, pad(p, best.angle, best.speed));
    if (step + 1 === maxSteps) return { ...result, failure: 'stalled', progress: round(progress), aim };
  }
}
