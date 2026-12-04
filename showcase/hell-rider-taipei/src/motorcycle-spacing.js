// All distances are metres in the coordinate system of a directed road edge.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export function ridingStyle(seed, index) {
  let n = Math.imul(seed ^ (index + 1), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function limits(a, e) {
  const half = e.road.width / 2;
  const kerbDistance = a.width / 2 + 0.36;
  return [e.road.oneWay ? -half + kerbDistance : kerbDistance, half - kerbDistance];
}

export function cruisingOffset(a, e) {
  const [left, right] = limits(a, e);
  // Each person carries a preferred position onto the next block. A narrower
  // two-way alley naturally brings the riders back towards the usable centre.
  const u = e.road.width < 9 && !e.road.oneWay ? 0.3 + 0.4 * a.ridingStyle : 0.04 + 0.92 * a.ridingStyle;
  return left + (right - left) * u;
}

export function stopInset(a, box) {
  const lateral = Math.abs((2 * (a.offset - box.left)) / (box.right - box.left) - 1);
  return 0.12 + 0.53 * lateral + 0.27 * a.ridingStyle;
}

// Read the mouth of a narrow filtering channel before entering it. A single
// slow leader is passable; two close riders in the same strip call for room
// to change sides or let a car pull out between small groups.
export function fileTailAhead(a, traffic, offset = a.offset) {
  let first, second;
  for (const b of traffic) {
    if (b === a || b.turn || b.width >= 1 || b.kind === 'bike' || b.d <= a.d ||
        b.d > a.d+34 || Math.abs(b.offset-offset) > 0.86) continue;
    if (!first || b.d < first.d) { second = first; first = b; }
    else if (!second || b.d < second.d) second = b;
  }
  return first && second && second.d-first.d-(first.length+second.length)/2 < 7.4 ? first : null;
}

// Once the shoulder is occupied by a slow file, riders arriving from upstream
// can tuck behind a car's rear quarter and wait for the next opening. Check
// that a real, unoccupied longitudinal pocket exists before targeting it.
export function waitingPocket(a, traffic, safeLane) {
  const ahead = traffic.filter((b) => b !== a && !b.turn && b.d > a.d && b.d < a.d + 30 && b.speed < 2.1);
  if (ahead.filter((b) => b.width < 1 && Math.abs(b.offset - a.offset) < 0.88).length < 2) return null;
  const cars = ahead.filter((b) => b.width >= 1).sort((b, c) => b.d - c.d);
  for (const car of cars) {
    const d = car.d - (car.length + a.length) / 2 - 0.74 - 0.55 * a.ridingStyle;
    if (d < a.d - 0.08 || d - a.d > 22) continue;
    const side = a.offset < car.offset ? -1 : 1;
    const offset = car.offset + side * (0.18 + a.ridingStyle * 0.5);
    if (
      !safeLane(a, offset, 0.5) ||
      traffic.some(
        (b) =>
          b !== a &&
          b !== car &&
          !b.turn &&
          (b.waitingCar === car ||
            (Math.abs(b.d - d) < (a.length + b.length) / 2 + 0.45 &&
              Math.abs(b.offset - offset) < (a.width + b.width) / 2 + 0.28)),
      )
    )
      continue;
    return { car, offset };
  }
  return null;
}

export function pickMotorcycleGap(a, traffic, box, safeLane) {
  const e = a.edge,
    [left, right] = limits(a, e);
  const ordinary = cruisingOffset(a, e);
  const near = traffic.filter(
    (b) => b !== a && !b.turn && b.d + a.length + b.length + 3 > a.d && b.d < a.d + 33,
  );
  const frontCars = box && near.some((b) => b.width >= 1 && b.d > a.d && b.d < box.front);
  const atBox = box && (a.d > box.back - 1.0 || !frontCars);
  const preferredClearance = 0.4 + 0.2 * a.ridingStyle;
  const choices = [ordinary, a.targetOffset, a.offset];
  // Look for a pocket across the whole carriageway as well as beside the
  // nearest vehicle. Stopping behind a car can be preferable to extending an
  // existing file of scooters along the kerb.
  for (let i = 0; i < 5; i++) choices.push(left + ((right - left) * (i + 0.15 + 0.7 * a.ridingStyle)) / 5);
  if (box) {
    const channels = atBox ? box.ranks : box.channels;
    for (const channel of channels) choices.push(channel + (a.ridingStyle - 0.5) * (atBox ? 0.65 : 0.28));
  }
  choices.push(left + 0.22 * a.ridingStyle, right - 0.22 * (1 - a.ridingStyle));
  for (const b of near) {
    if (b.d < a.d - 1 || b.d > a.d + 23) continue;
    const shoulder = (b.width + a.width) / 2 + preferredClearance;
    choices.push(b.offset - shoulder, b.offset + shoulder);
  }

  let pick = a.offset,
    best = -Infinity;
  for (const raw of choices) {
    const offset = clamp(raw, left, right);
    if (!safeLane(a, offset, atBox || a.speed < 0.65 ? 0.32 : 1.05)) continue;
    if (Math.abs(offset-a.offset) > 0.45) {
      const tail = fileTailAhead(a,near,offset);
      if (tail && Math.abs(a.offset-tail.offset) > 0.86 && tail.d-a.d-(tail.length+a.length)/2 < 7.5) continue;
    }
    if (
      near.some(
        (b) =>
          Math.abs(b.d - a.d) < (a.length + b.length) / 2 + 0.45 &&
          (b.offset - a.offset) * (b.offset - offset) < 0,
      )
    )
      continue;

    let score = -1.7 * Math.abs(a.offset - offset) - (box ? 0.27 : 0.85) * Math.abs(ordinary - offset);
    if (Math.abs(offset - a.targetOffset) < 0.15) score += 1.5;
    let obstruction = 0,
      aligned = 0;
    for (const b of near) {
      const side = Math.abs(b.offset - offset);
      if (b.width < 1 && side < 0.8 && Math.abs(b.d - a.d) < 18) aligned++;
      if (b.d < a.d - 0.45) continue;
      const gap = Math.max(0, b.d - a.d - (a.length + b.length) / 2);
      const width = (a.width + b.width) / 2;
      if (side < width + 0.23) {
        const lookahead = box ? 29 : 16 + Math.max(0, a.speed - b.speed);
        const penalty = Math.max(0, lookahead - gap) * (b.speed < 1.8 ? 2.05 : 1.08);
        obstruction = Math.max(obstruction, penalty + (atBox && b.d > box.back - 2 ? 7 : 0));
      }
      if (b.width < 1 && side < 1.12 && gap < 14) score -= (1.12 - side) * (14 - gap) * 0.75;
    }
    score -= obstruction + (aligned >= 2 ? 42 * (aligned - 1) : aligned);
    if (score > best) {
      best = score;
      pick = offset;
    }
  }
  return pick;
}
