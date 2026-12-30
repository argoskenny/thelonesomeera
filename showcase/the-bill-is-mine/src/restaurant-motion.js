import * as T from 'three';
import { group } from './restaurant-kit.js';

// Low-amplitude constrained joints around fixed navigation footprints. A
// spring absorbs impact and recentres the trolley without tunnelling into a
// screen. Seat translation is separate from standing up / sliding out.
export function fittings(chairs, screens, cart) {
  const targets = [];
  function track(root, type, radius, i = -1) {
    const pieces = [...root.children];
    const pivot = group(root);
    pivot.add(...pieces);
    targets.push({ root, pivot, inverse: root.quaternion.clone().invert(), type, radius, i, x: 0, speed: 0, age: 0, turn: 1 });
  }
  chairs.forEach((c, i) => track(c, 'chair', .567, i));
  screens.forEach(s => track(s, 'screen', .488));
  track(cart, 'cart', 1.06);
  const v = new T.Vector3();
  return function update(dt, cast) {
    if (!cast || dt <= 0) return;
    const step = Math.min(dt, .044);
    for (const j of targets) {
      const { root, pivot, type, radius, i } = j;
      j.age = Math.max(0, j.age - dt);
      const seat = type === 'chair';
      const divider = type === 'screen';
      const empty = !seat || !cast.some(a => a.index === i && a.seated);
      if (empty && j.age === 0) {
        for (const a of cast) {
          if (a.seated || a.speed < .74) continue;
          // Local z always points perpendicularly out from a screen.
          v.set(a.x - root.position.x, 0, a.z - root.position.z);
          v.applyQuaternion(j.inverse);
          const d = divider ? Math.hypot(Math.max(0, Math.abs(v.x) - (root.rotation.y ? 1.69 : 1.38)), v.z) : v.length();
          if (d > radius) continue;
          if (seat && a.index === i && v.z > .21 && Math.abs(v.x) < .11) continue;
          j.turn = (divider ? v.z : v.x) > 0 ? -1 : 1;
          j.speed = Math.min(4.8, a.speed) * j.turn;
          j.age = .62;
          break;
        }
      }
      if (j.x === 0 && j.speed === 0) continue;
      j.speed -= (j.x * (seat ? 26 : 128) + j.speed * (seat ? 6.74 : 4.63)) * step;
      j.x += j.speed * step;
      if (Math.abs(j.x) < .001 && Math.abs(j.speed) < .003) j.x = j.speed = 0;
      if (seat) {
        pivot.rotation.z = -j.x * .284;
        pivot.rotation.y = j.x * .866;
        pivot.position.set(j.x * .543, Math.abs(j.x) * .043, -.25 * Math.abs(j.x));
      } else if (divider) {
        pivot.rotation.x = j.x * .15;
      } else {
        pivot.rotation.z = -j.x * .351;
        pivot.position.set(j.x * .218, Math.abs(j.x) * .062, j.x * .326);
      }
    }
  };
}
