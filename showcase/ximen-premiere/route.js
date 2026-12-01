import { Vector3 } from 'three';

// A lazily sampled spherical grid. Edges as well as nodes must clear the
// building footprint; nearest-neighbour links alone can cut through corners.
export function makeNavigator(radius, canWalk, roadDistance) {
  const columns = 144,
    rows = 72;
  const nodes = new Map();
  const checks = new Map();
  const weights = new Map();
  const sample = new Vector3();
  const idAt = (col, row) => row * columns + ((col + columns) % columns);
  const distance = (a, b) => a.angleTo(b) * radius;

  function position(id) {
    if (!nodes.has(id)) {
      const longitude = ((id % columns) * Math.PI * 2) / columns;
      const latitude = (Math.floor(id / columns) / rows - 0.5) * Math.PI;
      nodes.set(
        id,
        new Vector3(
          Math.cos(latitude) * Math.sin(longitude),
          Math.sin(latitude),
          Math.cos(latitude) * Math.cos(longitude)
        )
      );
    }
    return nodes.get(id);
  }

  function clear(a, b, stayOnRoad = false) {
    const length = distance(a, b);
    // Chord interpolation projects to the minor great-circle arc.
    if (length > radius * 2.8) return false;
    const steps = Math.max(1, Math.ceil(length / 0.15));
    for (let i = 1; i <= steps; i++) {
      sample.lerpVectors(a, b, i / steps).normalize();
      if (!canWalk(sample) || (stayOnRoad && roadDistance && roadDistance(sample) > 1.3)) return false;
    }
    return true;
  }

  function accessible(id) {
    if (!checks.has(id)) checks.set(id, canWalk(position(id)));
    return checks.get(id);
  }

  function weight(id) {
    if (!roadDistance) return 1;
    if (!weights.has(id))
      weights.set(id, 1 + Math.min(5, Math.max(0, roadDistance(position(id)) - 0.65)) * 1.45);
    return weights.get(id);
  }

  function nearby(point) {
    const col = Math.round((Math.atan2(point.x, point.z) / (Math.PI * 2)) * columns);
    const row = Math.round((Math.asin(point.y) / Math.PI + 0.5) * rows);
    const candidates = [];
    for (let y = Math.max(1, row - 2); y <= Math.min(rows - 1, row + 2); y++) {
      for (let x = col - 2; x <= col + 2; x++) {
        const id = idAt(x, y);
        if (accessible(id) && clear(point, position(id))) candidates.push(id);
      }
    }
    return candidates;
  }

  return function findRoute(start, goal) {
    if (clear(start, goal, true)) return [goal.clone()];
    const goals = new Set(nearby(goal));
    const previous = new Map(),
      costs = new Map(),
      open = [];
    const insert = (id, cost) => {
      const score = cost + distance(position(id), goal);
      let index = open.length;
      open.push({ id, score, cost });
      while (index > 0) {
        const parent = (index - 1) >> 1;
        if (open[parent].score <= score) break;
        [open[parent], open[index]] = [open[index], open[parent]];
        index = parent;
      }
    };
    for (const id of nearby(start)) {
      const cost = distance(start, position(id));
      costs.set(id, cost);
      insert(id, cost);
    }
    while (open.length && goals.size) {
      const head = open[0],
        tail = open.pop();
      if (open.length) {
        open[0] = tail;
        let i = 0;
        while (2 * i + 1 < open.length) {
          let child = 2 * i + 1;
          if (child + 1 < open.length && open[child + 1].score < open[child].score) child++;
          if (open[i].score <= open[child].score) break;
          [open[child], open[i]] = [open[i], open[child]];
          i = child;
        }
      }
      if (costs.get(head.id) !== head.cost) continue;
      if (goals.has(head.id)) {
        const raw = [goal.clone()];
        let id = head.id;
        while (id !== undefined) {
          raw.push(position(id));
          id = previous.get(id);
        }
        raw.push(start);
        raw.reverse();
        const smooth = [];
        for (let i = 0; i < raw.length - 1; ) {
          let end = i + 1;
          while (end + 1 < raw.length && clear(raw[i], raw[end + 1], true)) end++;
          smooth.push(raw[end].clone());
          i = end;
        }
        return smooth;
      }
      const row = Math.floor(head.id / columns),
        col = head.id % columns;
      for (let dy = -1; dy <= 1; dy++) {
        const nextRow = row + dy;
        if (nextRow < 1 || nextRow >= rows) continue;
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const next = idAt(col + dx, nextRow);
          if (!accessible(next)) continue;
          const p = position(head.id),
            q = position(next);
          const cost = head.cost + (distance(p, q) * (weight(head.id) + weight(next))) / 2;
          if (cost >= (costs.get(next) ?? Infinity) || !clear(p, q)) continue;
          costs.set(next, cost);
          previous.set(next, head.id);
          insert(next, cost);
        }
      }
    }
    return [];
  };
}
