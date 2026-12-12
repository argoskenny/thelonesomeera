import { modelGeometry } from './vehicles.js';

// Distance down the boom to an oriented vehicle footprint. An NPC ahead of the
// rider, or alongside the camera ray, must stay fully visible without moving the lens.
function limitAt(actor, dx, dz, fx, fz, boom, eye, rightX, rightZ, roof) {
  const side = dx * rightX + dz * rightZ,
    along = dx * rightZ - dz * rightX;
  const raySide = -fx * rightX - fz * rightZ,
    rayAlong = -fx * rightZ + fz * rightX;
  const halfW = actor.width * 0.5 + 0.38,
    halfL = actor.length * 0.5 + 0.38;
  let enter = 0,
    exit = boom;
  if (Math.abs(raySide) < 1e-6) {
    if (Math.abs(side) > halfW) return boom;
  } else {
    const t1 = (-halfW - side) / raySide,
      t2 = (halfW - side) / raySide;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
  }
  if (Math.abs(rayAlong) < 1e-6) {
    if (Math.abs(along) > halfL) return boom;
  } else {
    const t1 = (-halfL - along) / rayAlong,
      t2 = (halfL - along) / rayAlong;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
  }
  // The lower sight line protects the rider's torso and delivery box as well as the lens.
  if (enter > exit || exit < 0.18 || 0.78 + ((eye - 0.78) * enter) / boom > roof + 0.27) return boom;
  return Math.max(0.14, enter - 0.25);
}
export function trafficBoomLimits(actors, player, fx, fz, boom, eye, geometryFor = modelGeometry) {
  let clear = boom,
    approaching = boom,
    pivotRoof = 0;
  const lead = 0.22,
    riderVX = Math.sin(player.heading) * player.speed,
    riderVZ = -Math.cos(player.heading) * player.speed;
  for (const a of actors) {
    const dx = player.x - a.x,
      dz = player.z - a.z;
    const reach =
      boom + a.length * 0.5 + 2 + Math.abs(a.speed || 0) * lead + Math.abs(player.speed || 0) * lead;
    if (dx * dx + dz * dz > reach * reach) continue;
    const g = geometryFor(a.kind, a.variant);
    if (!g.boundingBox) g.computeBoundingBox();
    const roof = g.boundingBox.max.y + 0.16;
    const rx = Math.cos(a.heading),
      rz = Math.sin(a.heading);
    const current = limitAt(a, dx, dz, fx, fz, boom, eye, rx, rz, roof);
    clear = Math.min(clear, current);
    // If an ongoing collision already encloses the pivot, lift the lens above its roof.
    if (current <= 0.15) pivotRoof = Math.max(pivotRoof, roof + 0.34);
    const pdx = dx + (riderVX - rz * a.speed) * lead,
      pdz = dz + (riderVZ + rx * a.speed) * lead;
    approaching = Math.min(approaching, limitAt(a, pdx, pdz, fx, fz, boom, eye, rx, rz, roof));
  }
  return { clear, approaching, pivotRoof };
}
