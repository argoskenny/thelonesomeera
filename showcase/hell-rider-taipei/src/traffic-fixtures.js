import { edges, roadPoint, signalNodes, scooterBox, workZone } from './traffic-simulation.js';

// Register the housings, waiting boxes and bus shelters with the street geometry.
// Traffic updates only the illuminated lenses.
export function addTrafficFixtures(streaming) {
  const stationSet = edges.filter((edge) => edge.station);
  function part(x, y, z, w, h, d, color, yaw = 0) {
    streaming.box([x, y, z, w, h, d, color, yaw]);
  }
  for (const e of edges) {
    const angle = -e.angle,
      side = e.road.width * 0.5 + 0.57;
    const add = (offset, y, along, w, h, d, c) => {
      const p = roadPoint(e, e.length + along, offset);
      part(p.x, y, p.z, w, h, d, c, angle);
      return p;
    };
    if (signalNodes.has(e.to)) {
      const waiting = scooterBox(e);
      if (waiting) {
        const {left, right, back, front} = waiting, mid = (left + right) / 2;
        const mark = (offset, along, width, length) => add(offset, 0.087, along - e.length, width, 0.018, length, 0xf1efdd);
        mark(mid, front, right - left, 0.22);
        mark(mid, back, right - left, 0.29);
        for (const side of [left, right]) mark(side, (back + front) / 2, 0.12, front - back);
        // A painted scooter in plan: tyres, tapered footboard, saddle and bars.
        const center = (back + front) / 2;
        for (const end of [-0.95, 0.95]) mark(mid, center + end, 0.24, 0.55);
        mark(mid, center - 0.22, 0.63, 1.02);
        mark(mid, center + 0.43, 0.26, 0.58);
        mark(mid, center + 0.69, 1.05, 0.17);
      }
      add(side, 2.76, 0.15, 0.135, 5.46, 0.147, 0x77898a);
      add(side, 1.03, 0.15, 0.192, 1.93, 0.194, 0x627775);
      add(side - 1.28, 5.425, 0.15, 2.64, 0.136, 0.14, 0x7b9090);
      add(side - 2.6, 5.15, 0.15, 1.43, 0.53, 0.41, 0x35433f);
      add(side - 2.6, 5.46, -0.04, 1.49, 0.084, 0.62, 0x475650);
      // Black-and-yellow striped lower sleeve common on local street poles.
      for (let k = 0; k < 3; k++) add(side, 0.26 + k * 0.23, 0.15, 0.198, 0.079, 0.2, 0xdbac45);
    }
    if (e.station) {
      const p = roadPoint(e, e.length * 0.53, side + 0.54),
        yaw = -e.angle;
      const stationBox = (across, y, along, w, h, d, c) => {
        part(p.x + e.rx * across + e.dx * along, y, p.z + e.rz * across + e.dz * along, w, h, d, c, yaw);
      };
      stationBox(0, 1.35, 0, 0.095, 2.68, 0.095, 0x788d87);
      stationBox(0, 2.35, 0, 0.126, 0.67, 0.66, 0x398273);
      stationBox(0, 1.64, 0, 0.13, 0.61, 0.46, 0xf4e5bc);
      for (let i = 0; i < 4; i++)
        stationBox(-0.075, 1.81 - i * 0.09, 0.015, 0.014, 0.026, 0.27, i % 2 ? 0x509382 : 0x6f8279);
      if (e.length > 54 && stationSet.indexOf(e) % 2 === 0) {
        stationBox(0.4, 2.67, -2.5, 1.76, 0.18, 3.88, 0x559b94);
        stationBox(0.04, 2.57, -2.5, 1.77, 0.064, 3.9, 0xd0cabe);
        for (const i of [-1, 1]) stationBox(0.97, 1.35, -2.5 + i * 1.55, 0.12, 2.58, 0.13, 0x78918c);
        stationBox(0.62, 0.48, -2.5, 0.58, 0.13, 2.82, 0xc69867);
        for (const k of [-1, 1]) stationBox(0.61, 0.23, -2.5 + k * 1.12, 0.33, 0.45, 0.12, 0x6b807e);
      }
    }
  }
  for (const p of workZone.cones) {
    part(p.x, 0.066, p.z, 0.54, 0.1, 0.54, 0x403940);
    part(p.x, 0.23, p.z, 0.34, 0.26, 0.34, 0xef7333);
    part(p.x, 0.385, p.z, 0.237, 0.1, 0.237, 0xffe3ab);
    part(p.x, 0.482, p.z, 0.16, 0.14, 0.16, 0xe55c30);
  }
}
