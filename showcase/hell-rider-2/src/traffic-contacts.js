import { doorPose, doorLength, doorThickness } from './car-door.js';
// All NPC poses are proposed first. Contact resolution only commits mutually clear motions.
// Rechecking affected pairs propagates a stopped lead car through a moving queue.
const abs = Math.abs;
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function pose(actor, t, door) {
  const yaw = actor.prevHeading + t * angleDelta(actor.prevHeading, actor.heading);
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  let x = actor.prevX + t * (actor.x - actor.prevX),
    z = actor.prevZ + t * (actor.z - actor.prevZ);
  let width = actor.width,
    length = actor.length;
  if (door) {
    const opening = actor.prevDoor + t * (actor.door - actor.prevDoor);
    if (opening <= 0.001) return null;
    const panel = doorPose(x, z, yaw, width, length, opening);
    return { x: panel.x, z: panel.z, s: Math.sin(panel.angle), c: Math.cos(panel.angle),
      w: doorThickness / 2, l: doorLength / 2 };

  }
  return { x, z, s, c, w: width / 2, l: length / 2 };
}
function radius(body, nx, nz) {
  return body.w * abs(body.c * nx - body.s * nz) + body.l * abs(body.s * nx + body.c * nz);
}
// Linear sweep along the four separating axes; the short rotation segments also test
// both endpoint orientations. The minimum starting clearance is restored on impact.
function swept(a0, a1, b0, b1) {
  if (!a1 || !b1) return false;
  a0 ||= a1;
  b0 ||= b1;
  let enter = 0,
    leave = 1;
  const dx = a0.x - b0.x,
    dz = a0.z - b0.z,
    vx = a1.x - b1.x - dx,
    vz = a1.z - b1.z - dz;
  for (const [nx, nz] of [
    [a1.c, -a1.s],
    [a1.s, a1.c],
    [b1.c, -b1.s],
    [b1.s, b1.c],
  ]) {
    const extent = radius(a1, nx, nz) + radius(b1, nx, nz) - 0.00001;
    const d = dx * nx + dz * nz,
      v = vx * nx + vz * nz;
    if (abs(v) < 1e-9) {
      if (abs(d) > extent) return false;
      continue;
    }
    const first = (-extent - d) / v,
      last = (extent - d) / v;
    enter = Math.max(enter, Math.min(first, last));
    leave = Math.min(leave, Math.max(first, last));
    if (enter > leave) return false;
  }
  return true;
}
function touch(a, b) {
  const turns = Math.max(
    abs(angleDelta(a.prevHeading, a.heading)),
    abs(angleDelta(b.prevHeading, b.heading)),
  );
  const slices = Math.max(1, Math.ceil(turns / 0.1));
  for (let i = 1; i <= slices; i++) {
    const from = (i - 1) / slices,
      to = i / slices;
    const a0 = pose(a, from, false),
      a1 = pose(a, to, false),
      b0 = pose(b, from, false),
      b1 = pose(b, to, false);
    if (swept(a0, a1, b0, b1)) return true;
    if ((a.door || a.prevDoor) && swept(pose(a, from, true), pose(a, to, true), b0, b1)) return true;
    if ((b.door || b.prevDoor) && swept(a0, a1, pose(b, from, true), pose(b, to, true))) return true;
    if (
      (a.door || a.prevDoor) &&
      (b.door || b.prevDoor) &&
      swept(pose(a, from, true), pose(a, to, true), pose(b, from, true), pose(b, to, true))
    )
      return true;
  }
  return false;
}
function moved(a) {
  return a.x !== a.prevX || a.z !== a.prevZ || a.heading !== a.prevHeading || a.door !== a.prevDoor;
}
export function restorePose(a) {
  a.x = a.prevX;
  a.z = a.prevZ;
  a.heading = a.prevHeading;
  a.door = a.prevDoor;
}
export function resolveTrafficContacts(actors, onContact) {
  const bodies = [];
  for (const a of actors) {
    if (a.type === 'pothole') continue;
    const radius = Math.hypot(a.width, a.length) / 2 + (a.prevDoor || a.door ? 1 : 0);
    bodies.push({
      a,
      minZ: Math.min(a.prevZ, a.z) - radius,
      maxZ: Math.max(a.prevZ, a.z) + radius,
      minX: Math.min(a.prevX, a.x) - radius,
      maxX: Math.max(a.prevX, a.x) + radius,
    });
  }
  bodies.sort((a, b) => a.minZ - b.minZ);
  const pairs = [];
  for (let i = 0; i < bodies.length; i++) {
    const first = bodies[i];
    for (let j = i + 1; j < bodies.length && bodies[j].minZ <= first.maxZ; j++) {
      const second = bodies[j];
      if (first.maxX >= second.minX && second.maxX >= first.minX && (moved(first.a) || moved(second.a)))
        pairs.push([first.a, second.a]);
    }
  }
  const contacts = [];
  let changed;
  do {
    changed = false;
    for (const [a, b] of pairs) {
      if ((!moved(a) && !moved(b)) || !touch(a, b)) continue;
      for (const actor of [a, b]) {
        if (moved(actor)) {
          restorePose(actor);
          changed = true;
        }
      }
      contacts.push([a, b]);
    }
  } while (changed);
  for (const [a, b] of contacts) onContact(a, b);
}

// Pedestrians watch moving traffic on the approach to their predicted path.
// A stopped queue can be crossed once an actual gap is available.
export function pedestrianThreat(ped, other, dt) {
  if (other === ped || other.type === 'pedestrian' || other.fixed || other.speed < 0.9) return false;
  const dx = other.x - ped.prevX,
    dz = other.z - ped.prevZ;
  if (abs(dx) > 12 || abs(dz) > 30) return false;
  const s = Math.sin(other.heading),
    c = Math.cos(other.heading);
  // A reversing vehicle's velocity points away from its front bumper.
  const backing = (other.x - other.prevX) * s + (other.z - other.prevZ) * c < 0;
  const speed = backing ? -other.speed : other.speed;
  const vx = speed * s - (ped.x - ped.prevX) / dt,
    vz = speed * c - (ped.z - ped.prevZ) / dt;
  let begin = 0,
    end = 1.15;
  const motion = [
    [dx * c - dz * s, vx * c - vz * s, (other.width + ped.width) / 2 + 0.28],
    [dx * s + dz * c, vx * s + vz * c, (other.length + ped.length) / 2 + 0.48],
  ];
  for (const [offset, rate, limit] of motion) {
    if (abs(rate) < 0.00001) {
      if (abs(offset) > limit) return false;
      continue;
    }
    const a = (-limit - offset) / rate,
      b = (limit - offset) / rate;
    begin = Math.max(begin, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
    if (begin > end) return false;
  }
  return true;
}
