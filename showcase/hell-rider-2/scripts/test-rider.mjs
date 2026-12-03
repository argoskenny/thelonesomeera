// A test rider uses only steer/throttle. Look ahead at traffic and compare reachable paths.
export function driveInput(sim) {
  const p = sim.player,
    edge = sim.level.roadHalfWidth - 0.49;
  // Allow short evasions, then prefer returning before a citation. In six-lane
  // gridlock keep the reference path further inside the first forward lane.
  const upcoming = sim.entities.find(a => a.type === 'island' && a.z > p.z - a.length && a.z < p.z + 44);
  const pickup = sim.healthPickups[0];
  const forwardPath = p.lives < 3 && pickup && pickup.z >= p.z - 1 && pickup.z < p.z + 24
    ? pickup.x : sim.level.gridlock ? 1.7 : upcoming ? upcoming.width / 2 + 0.95 : 0.3;
  const returnCost = 0.16 + 90 * Math.max(0, sim.wrongWayTime - 1.7);
  const ahead = sim.entities.filter(a => a.z >= p.z - 12 && a.z <= p.z + 60 && !a.hitPlayer);
  let best = Infinity,
    result;
  for (const throttle of [0, -0.8, 0.8]) {
    for (let target = -edge; target <= edge + 0.001; target += 0.42) {
      let x = p.x,
        z = p.z,
        v = p.speed,
        vx = p.vx;
      let cost =
        0.3 * Math.abs(target - forwardPath) +
        0.12 * Math.abs(target - p.x) +
        (target < 0 ? returnCost : 0) -
        throttle * (sim.level.gridlock ? 0.55 : 0.12);
      for (let k = 1; k <= 19; k++) {
        const dt = 0.13,
          t = k * dt;
        const desired = Math.max(-5.1, Math.min(5.1, (target - x) * 3.2));
        vx += Math.max(-1.5, Math.min(1.5, desired - vx));
        x += vx * dt;
        v += Math.max(-0.6, Math.min(0.22, 11.6 + throttle * 6.4 - v));
        z += v * dt;
        for (const a of ahead) {
          const c = Math.cos(a.heading),
            s = Math.sin(a.heading);
          const dx = x - a.x - s * a.speed * t,
            dz = z - a.z - c * a.speed * t;
          if (Math.abs(dz) > 9 || Math.abs(dx) > 8) continue;
          const gapX =
            Math.abs(dx * c - dz * s) - (a.width + 0.69 * Math.abs(c) + 1.66 * Math.abs(s)) / 2;
          const gapZ =
            Math.abs(dx * s + dz * c) - (a.length + 0.69 * Math.abs(s) + 1.66 * Math.abs(c)) / 2;
          const gap = Math.max(gapX, gapZ);
          if (gap < 0.6) cost += ((0.61 - gap) * (gap < 0.08 ? 24 : 1.6)) / (1 + t);
        }
        if (cost >= best) break;
      }
      if (cost < best) {
        best = cost;
        result = { steer: Math.max(-1, Math.min(1, (target - p.x) * 0.66)), throttle };
      }
    }
  }
  return result;
}
