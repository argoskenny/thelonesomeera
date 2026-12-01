import * as THREE from 'three';
import { createModelKit, worldFrame } from './model-kit.js';
import { createStreetPrint } from './street-print.js';
import { buildLandmark } from './landmarks.js';
import { orbitFilm } from './orbit-film.js';
import { shophouse, tree, streetLamp, scooter, citizen, filmLab, marketCart } from './street-props.js';

export const RADIUS = 22;
const RAD = Math.PI / 180;
export function LL(lon, lat) {
  const y = lat * RAD,
    a = lon * RAD;
  return new THREE.Vector3(Math.cos(y) * Math.sin(a), Math.sin(y), Math.cos(y) * Math.cos(a));
}
const streets = [-52, -20, 12, 44, 69];
function roadLat(lon, row) {
  const a = lon * RAD;
  return streets[row] + 2.7 * Math.sin(a * 2 + row * 0.51) + 1.9 * Math.sin(a + row * 1.88);
}
const junctions = [-166, -127, -88, -51, -8, 34, 77, 124, 163];
function roadLon(base, lat) {
  return base + 3.5 * Math.sin(lat * RAD * 2 + 0.6 + base * RAD);
}
const stops = [
  ['exit', '西門站六號出口', 2, 1, 10.35],
  ['red', '西門紅樓', -30, 2, 14.6],
  ['cinema', '武昌街電影街', 13, 3, 11.9],
  ['ink', '美國街', 98, 2, 10.9],
  ['sound', '漢中／峨眉街', 54, 1, 10.2],
  ['park', '臺北市電影主題公園', 148, 3, 13.75],
];
export const SITES = stops.map(([id, name, lon, row, back]) => {
  const lat = roadLat(lon, row);
  return { id, name, lon, lat, point: LL(lon, lat), look: LL(lon, lat + back) };
});
function mount(n) {
  return worldFrame(n).setPosition(n.clone().multiplyScalar(RADIUS));
}
function rand(seed) {
  let a = seed | 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) | 0;
    return (a >>> 0) / 4294967296;
  };
}

// Station normals point to open pavement. The corresponding look normal
// points to the landmark. Movement and camera probes share canWalk's boxes.
export function createPlanet() {
  const group = new THREE.Group();
  const orbitArt = orbitFilm(RADIUS);
  group.add(orbitArt);
  const art = createStreetPrint(),
    k = createModelKit(group, art);
  const { box, part, transform: shift, pole, print, quad } = k;
  const random = rand(754);
  const solids = [];
  const areas = [];
  const grass = new THREE.IcosahedronGeometry(RADIUS - 0.026, 4);
  const groundColors = [];
  const c = new THREE.Color();
  const land = ['#92a696', '#99af9c', '#9dac99', '#9da993', '#9fad99', '#a1b19a', '#96ac9b'];
  const p = new THREE.Vector3();
  const pts = grass.getAttribute('position');
  for (let i = 0; i < pts.count; i += 3) {
    p.fromBufferAttribute(pts, i);
    const polar = Math.abs(p.y) / RADIUS;
    c.set(land[Math.floor(random() * land.length)]);
    if (polar > 0.83) c.lerp(new THREE.Color('#7d957f'), (polar - 0.83) * 2.5);
    for (let j = 0; j < 3; j++) groundColors.push(c.r, c.g, c.b);
  }
  grass.setAttribute('color', new THREE.Float32BufferAttribute(groundColors, 3));
  group.add(new THREE.Mesh(grass, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));

  // Project every road vertex and pavement tile back onto the sphere. Nothing
  // at the edge of a square hangs in mid-air when viewed from street level.
  const groundPoint = (f, x, z, h) =>
    new THREE.Vector3(x, 0, z)
      .applyMatrix4(f)
      .normalize()
      .multiplyScalar(RADIUS + h);
  function paving(f, w, d, col, y = 0.045, dx = 0, dz = 0) {
    const nx = Math.ceil(w / 0.72),
      nz = Math.ceil(d / 0.72);
    for (let a = 0; a < nx; a++)
      for (let b = 0; b < nz; b++) {
        const x = dx + w * (a / nx - 0.5),
          z = dz + d * (b / nz - 0.5);
        quad(
          groundPoint(f, x, z, y),
          groundPoint(f, x, z + d / nz, y),
          groundPoint(f, x + w / nx, z + d / nz, y),
          groundPoint(f, x + w / nx, z, y),
          col
        );
      }
  }
  function road(route, from, to, steps, layers) {
    const nodes = [];
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      const now = route(t);
      const tan = route(t + 0.02)
        .sub(route(t - 0.02))
        .normalize();
      nodes.push({ n: now, s: new THREE.Vector3().crossVectors(tan, now).normalize() });
    }
    function plot(node, offset, height) {
      return node.n
        .clone()
        .multiplyScalar(RADIUS)
        .addScaledVector(node.s, offset)
        .normalize()
        .multiplyScalar(RADIUS + height);
    }
    for (const [left, right, height, col, dashes] of layers) {
      for (let i = 0; i < steps; i++) {
        if (dashes && i % dashes > 1) continue;
        const bands = Math.max(1, Math.ceil((right - left) / 0.76));
        for (let b = 0; b < bands; b++) {
          const low = left + ((right - left) * b) / bands,
            high = left + ((right - left) * (b + 1)) / bands;
          quad(
            plot(nodes[i], low, height),
            plot(nodes[i + 1], low, height),
            plot(nodes[i + 1], high, height),
            plot(nodes[i], high, height),
            col
          );
        }
      }
    }
  }
  for (let r = 0; r < streets.length; r++) {
    const wide = r === 2;
    const sidewalk = wide ? 2.1 : r === 4 ? 1.1 : 1.71;
    const drive = wide ? 1.43 : r === 4 ? 0.64 : 1.16;
    road((t) => LL(t, roadLat(t, r)), -180, 180, 300, [
      [-sidewalk, sidewalk, 0.026, '#c5b69a'],
      [-drive - 0.048, drive + 0.048, 0.042, '#e9cd9b'],
      [-drive, drive, 0.05, r === 4 ? '#849088' : '#607375'],
      [-0.026, 0.026, 0.067, wide ? '#dfbc80' : '#d0b894', 7],
    ]);
  }
  for (const base of junctions) {
    road((t) => LL(roadLon(base, t), t), -65, 78, 140, [
      [-1.3, 1.3, 0.03, '#cbc0a4'],
      [-0.86, 0.86, 0.062, '#657675'],
    ]);
    for (let r = 0; r < 4; r++) {
      const lat = roadLat(base, r),
        lon = roadLon(base, lat);
      const f = mount(LL(lon, roadLat(lon, r)));
      for (const x of [-1.55, 1.55])
        for (let j = 0; j < 5; j++) paving(f, 0.53, 0.13, '#dbd4b9', 0.078, x, (j - 2) * 0.27);
    }
  }

  function addSolid(n, w, d, theta = 0, height = 3) {
    const axes = worldFrame(n, theta);
    solids.push({
      n,
      dx: new THREE.Vector3().setFromMatrixColumn(axes, 0),
      dz: new THREE.Vector3().setFromMatrixColumn(axes, 2),
      w: w * 0.5,
      d: d * 0.5,
      height,
    });
  }
  function claim(n, r) {
    areas.push({ n, r });
  }
  function free(n, r) {
    return areas.every((a) => n.dot(a.n) < Math.cos((r + a.r) / RADIUS));
  }
  function cameraClear(n, heightAboveSurface, padding = 0.25) {
    // Back-side solids are excluded before tangent-plane projection.
    for (const s of solids) {
      if (n.dot(s.n) < 0.88 || heightAboveSurface > s.height + padding) continue;
      if (Math.abs(n.dot(s.dx) * RADIUS) < s.w + padding && Math.abs(n.dot(s.dz) * RADIUS) < s.d + padding)
        return false;
    }
    return true;
  }
  const canWalk = (n, padding = 0.25) => cameraClear(n, 0, padding);
  function roadDistance(n) {
    const lat = Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) / RAD;
    const lon = Math.atan2(n.x, n.z) / RAD;
    let degrees = Infinity;
    for (let r = 0; r < streets.length; r++) degrees = Math.min(degrees, Math.abs(roadLat(lon, r) - lat));
    if (lat >= -65 && lat <= 78) {
      const ease = Math.cos(lat * RAD);
      for (const base of junctions) {
        const d = Math.abs(((lon - roadLon(base, lat) + 540) % 360) - 180) * ease;
        degrees = Math.min(degrees, d);
      }
    }
    return degrees * RAD * RADIUS;
  }
  let parkFrame;
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i],
      f = mount(s.look);
    const middle = s.look.clone().lerp(s.point, 0.45).normalize();
    const center = mount(middle);
    const sw = [6.65, 7.82, 8.19, 6.22, 5.55, 8.8][i];
    const sd = [3.2, 6.55, 4.17, 3.04, 3.05, 0.85][i];
    const front = s.point.angleTo(middle) * RADIUS - 1.36;
    const back = -5.8,
      depth = front - back,
      zMid = (front + back) * 0.5;
    paving(center, sw + 1.05, depth, '#d4bd9c', 0.085, 0, zMid);
    // Stone grid joints with a handful of brick-red inlays lead the eye in.
    for (let z = back + 0.65; z < front; z += 1.1) paving(center, sw + 0.99, 0.029, '#b8a588', 0.1, 0, z);
    for (let j = -3; j <= 3; j++) paving(center, 0.032, depth, '#b8a588', 0.099, j, zMid);
    if (s.id === 'exit') {
      const stripes = ['#d95e52', '#e99459', '#e4bc5f', '#65a578', '#598fab', '#8a739b'];
      stripes.forEach((color, stripe) => paving(f, 0.653, 2.47, color, 0.116, (stripe - 2.5) * 0.66, 2.94));
    }
    buildLandmark(k, s.id, f);
    addSolid(s.look, sw - 0.52, sd, 0, [3.0, 5.56, 7.55, 4.52, 5.46, 5.36][i]);
    if (s.id === 'red') {
      const rear = new THREE.Vector3(0, 0, -4.28).applyMatrix4(f).normalize();
      addSolid(rear, 4.6, 2.89, 0, 3.08);
      claim(rear, 2.8);
    }
    claim(s.look, sw * 0.56 + 0.2);
    claim(middle, sw * 0.52);
    const plaza = mount(s.point);
    // Each collaborator has their own clothes, position and street furniture.
    citizen(k, shift(plaza, sw * 0.39, 0, -0.75, -0.6 + i * 0.13), i);
    streetLamp(k, shift(plaza, -sw * 0.44, 0, -0.45, 0.4));
    const plinth = shift(plaza, -sw * 0.33, 0, -1.0, -0.25);
    box(plinth, '#626d60', 0, 0.5, 0, 0.07, 0.9, 0.08);
    box(plinth, '#6b5c4a', 0, 0.94, 0, 0.86, 0.32, 0.1);
    print(plinth, s.id, 0, 0.94, 0.061, 0.8, 0.28);
    if (s.id === 'park') {
      parkFrame = f;
      const chimney = new THREE.Vector3(-4.76, 0, -1.83).applyMatrix4(f).normalize();
      addSolid(chimney, 0.96, 1, 0, 4.9);
      claim(chimney, 1.15);
    }
  }

  const lab = LL(9, 30),
    labFrame = mount(lab);
  paving(labFrame, 4.6, 3.3, '#b4997e', 0.05);
  filmLab(k, labFrame);
  addSolid(lab, 3.65, 2.5, 0, 5.4);
  claim(lab, 2.43);
  let serial = 0;
  function offMeridian(lon, lat, w) {
    return junctions.every((b) => {
      const diff = Math.abs(((lon - roadLon(b, lat) + 540) % 360) - 180);
      return diff * RAD * RADIUS * Math.cos(lat * RAD) > w * 0.5 + 1.15;
    });
  }
  // Two distinct shop rows flank the four ring roads. Setbacks and the
  // gaps at cross streets are decided before adding any collision shape.
  for (const r of [2, 1, 3, 0, 4]) {
    for (const edge of r === 4 ? [1] : [-1, 1]) {
      const ring = streets[r];
      const n = Math.max(6, Math.round((2 * Math.PI * RADIUS * Math.cos(ring * RAD)) / 4.7));
      for (let j = 0; j < n; j++) {
        const lon = ((j + 0.18 + random() * 0.53) * 360) / n - 180;
        const lat = roadLat(lon, r) + edge * (8.75 + random() * 1.66);
        if (Math.abs(lat) > 78) continue;
        const point = LL(lon, lat);
        const w = 2.15 + random() * 1.34,
          d = 1.85 + random() * 0.53;
        if (!offMeridian(lon, lat, w) || !free(point, Math.hypot(w, d) * 0.48 + 0.12)) continue;
        const ry = edge === 1 ? 0 : Math.PI;
        const f = mount(point);
        const h = 1.78 + random() * 1.96 + (r === 2 && j % 6 === 3 ? 1.23 : 0);
        const house = shift(f, 0, 0, 0, ry);
        paving(house, w + 0.62, d + 1.12, '#c3b69d', 0.041);
        shophouse(k, house, serial, w, d, h);
        addSolid(point, w, d, ry, h);
        claim(point, Math.hypot(w, d) * 0.49);
        if (serial % 4 === 0) scooter(k, shift(house, w * 0.23, 0, d * 0.5 + 0.67, 1.1), serial);
        if (serial % 8 === 1) citizen(k, shift(house, -w * 0.28, 0, d * 0.5 + 0.51, -0.9), serial);
        if (serial % 5 === 1) streetLamp(k, shift(house, w * 0.55, 0, d * 0.57, 0.2));
        serial++;
      }
    }
  }

  // Pocket markets give the space between the main blocks a second scale:
  // little parasols, brick walls and roof gardens are legible in an orbit.
  let carts = 0;
  for (const r of [2, 1, 3, 0]) {
    for (let lon = -174; lon < 180; lon += 7.8) {
      const lat = roadLat(lon, r) + 8.7;
      const n = LL(lon, lat);
      if (!free(n, 1.15) || !offMeridian(lon, lat, 2.0)) continue;
      if (carts % 4 === 0) {
        const f = mount(n);
        paving(f, 2.44, 1.93, '#b8af92', 0.043);
        marketCart(k, f, carts);
        addSolid(n, 1.2, 0.79, 0, 1.85);
        if (carts % 8 === 0) citizen(k, shift(f, 0.86, 0, 0.19, -1.03), carts);
      } else {
        const f = mount(n);
        box(f, '#a88969', 0, 0.11, 0, 1.85, 0.26, 0.88);
        box(f, '#72947b', 0, 0.23, 0, 1.72, 0.12, 0.75);
        tree(k, shift(f, -0.45, 0.19, 0), 1.56 + random() * 0.32, carts);
        part(f, 'orb', '#83a278', 0.44, 0.43, 0, 0.74, 0.55, 0.67);
        addSolid(n, 1.77, 0.84, 0, 1.8);
      }
      claim(n, 0.91);
      carts++;
    }
  }
  // Densify the middle of the urban blocks with narrow attached townhouses.
  // Both rows of buildings still leave the arcade straight through each block.
  for (const r of [1, 2, 3, 0]) {
    for (let lon = -177; lon < 180; lon += 9.17) {
      const lat = (roadLat(lon, r) + roadLat(lon, r + 1)) * 0.5;
      const n = LL(lon, lat);
      if (!free(n, 1.23) || !offMeridian(lon, lat, 2.2)) continue;
      const f = shift(mount(n), 0, 0, 0, lon % 3 > 0.5 ? Math.PI : 0);
      const h = 1.75 + random() * 1.25;
      paving(f, 2.63, 2.55, '#adad91', 0.043);
      shophouse(k, f, serial, 2.22, 1.68, h);
      addSolid(n, 2.22, 1.68, 0, h + 0.6);
      claim(n, 1.37);
      serial++;
    }
  }
  // Small enclosed areas on the unbuilt slopes become hill gardens. Larger
  // trees are clustered away from the shop windows and the camera plazas.
  for (let i = 0; i < 315; i++) {
    // Use deterministic directions so old saves see the same neighbourhood.
    const lon = random() * 360 - 180,
      lat = Math.asin(random() * 2 - 1) / RAD;
    const n = LL(lon, lat);
    if (
      streets.some((_, r) => Math.abs(roadLat(lon, r) - lat) * RAD * RADIUS < 2.44) ||
      !offMeridian(lon, lat, 0.6) ||
      !free(n, 0.6)
    )
      continue;
    const size = 1.02 + random() * 1.6;
    tree(k, mount(n), size, i);
    claim(n, 0.38);
    addSolid(n, 0.17, 0.17, 0, size);
  }
  // Origami pennants and paper lanterns tie the pedestrian streets together.
  for (const lon of [-73, -11, 40, 64, 111, -153]) {
    const lat = roadLat(lon, 2),
      center = mount(LL(lon, lat));
    if (!free(LL(lon, lat), 0.82)) continue;
    for (const x of [-2.5, 2.5]) pole(center, '#617773', [x, -0.08, -1.6], [x, 2.38, -1.6], 0.075);
    for (let j = 0; j < 8; j++) {
      const x = -2.5 + j * 0.625,
        y = 2.38 - 0.25 * Math.sin((j * Math.PI) / 8);
      const yn = 2.38 - 0.25 * Math.sin(((j + 1) * Math.PI) / 8);
      pole(center, '#586863', [x, y, -1.6], [x + 0.625, yn, -1.6], 0.027);
      if (j % 2)
        part(center, 'ball', j % 4 === 1 ? '#e78a59' : '#f1be77', x, y - 0.16, -1.6, 0.23, 0.27, 0.23);
      else part(center, 'pyramid', '#719e92', x, y - 0.12, -1.6, 0.25, 0.26, 0.075, 0, Math.PI);
    }
  }
  k.seal();
  let live = null;
  function setScreenCanvas(canvas) {
    if (live) {
      group.remove(live);
      live.material.map.dispose();
      live.material.dispose();
      live.geometry.dispose();
      live = null;
    }
    if (!canvas) return;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    live = new THREE.Mesh(new THREE.PlaneGeometry(7.14, 3.5), material);
    live.applyMatrix4(shift(parkFrame, 0, 3.31, 0.205));
    group.add(live);
  }
  function update() {
    if (live) live.material.map.needsUpdate = true;
  }
  return {
    group,
    orbitArt,
    sites: SITES,
    canWalk,
    cameraClear,
    roadDistance,
    setTime: k.setTime,
    setArt: art.updateArt,
    setScreenCanvas,
    update,
  };
}
