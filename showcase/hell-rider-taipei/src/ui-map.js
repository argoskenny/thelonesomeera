import * as classicWorld from './world.js';
import { furnitureTypes, roadFurniture } from './road-furniture.js';

const localize = text => globalThis.tleLanguage?.text(text) ?? text;
const cache = new WeakMap();
const cellSize = 128;
function indexBounds(index, value, x1, z1, x2, z2) {
  for (let x = Math.floor(x1 / cellSize); x <= Math.floor(x2 / cellSize); x++) {
    for (let z = Math.floor(z1 / cellSize); z <= Math.floor(z2 / cellSize); z++) {
      const key = x + ',' + z;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(value);
    }
  }
}
function visible(index, x1, z1, x2, z2) {
  const result = new Set();
  for (let x = Math.floor(x1 / cellSize); x <= Math.floor(x2 / cellSize); x++)
    for (let z = Math.floor(z1 / cellSize); z <= Math.floor(z2 / cellSize); z++)
      for (const item of index.get(x + ',' + z) ?? []) result.add(item);
  return result;
}
function mapData(world) {
  if (cache.has(world)) return cache.get(world);
  const { nodes, roads } = world;
  const places = new Map(nodes.map((node) => [node.id, node]));
  const streets = roads
    .map((road) => ({ ...road, from: places.get(road.a), to: places.get(road.b) }))
    .filter((road) => road.from && road.to);

  const names = new Map();
  for (const road of streets) {
    const length = Math.hypot(road.from.x - road.to.x, road.from.z - road.to.z);
    if (!names.has(road.name) || names.get(road.name).length < length) {
      names.set(road.name, { road, length });
    }
  }
  const streetLabels = [...names.values()].sort((a, b) => b.length - a.length);
  const index = new Map();
  for (const r of streets)
    indexBounds(
      index,
      r,
      Math.min(r.from.x, r.to.x),
      Math.min(r.from.z, r.to.z),
      Math.max(r.from.x, r.to.x),
      Math.max(r.from.z, r.to.z),
    );
  const data = { streets, index, streetLabels };
  cache.set(world, data);
  return data;
}

const mapFootprints = new WeakMap();
function buildingFootprints(solids) {
  if (!solids?.grid) return [];
  if (!mapFootprints.has(solids)) {
    const unique = new Set();
    for (const group of solids.grid.values()) {
      for (const box of group) if (Math.min(box.w, box.d) >= 4) unique.add(box);
    }
    mapFootprints.set(solids, [...unique]);
  }
  return mapFootprints.get(solids);
}

export function paintMap(canvas, state, expanded) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bw = Math.round(w * dpr),
    bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#20292a';
  c.fillRect(0, 0, w, h);
  const world = state.world ?? classicWorld;
  const { bounds, landmarks, stops } = world;
  const { streetLabels, index, streets: allStreets } = mapData(world);
  const fullWidth = bounds.maxX - bounds.minX,
    fullDepth = bounds.maxZ - bounds.minZ;
  const scale = expanded ? Math.min((w - 48) / fullWidth, (h - 45) / fullDepth) : Math.min(w / 210, h / 110);
  const cx = expanded ? (bounds.minX + bounds.maxX) / 2 : state.player.x;
  const cz = expanded ? (bounds.minZ + bounds.maxZ) / 2 : state.player.z;
  const viewW = w / (2 * scale) + 18,
    viewH = h / (2 * scale) + 18;
  const streets = expanded ? allStreets : visible(index, cx - viewW, cz - viewH, cx + viewW, cz + viewH);
  const px = (x) => w / 2 + (x - cx) * scale;
  const pz = (z) => h / 2 + (z - cz) * scale;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let x = Math.floor((cx - w / (2 * scale)) / 50) * 50; px(x) < w; x += 50) {
    c.moveTo(px(x), 0);
    c.lineTo(px(x), h);
  }
  for (let z = Math.floor((cz - h / (2 * scale)) / 50) * 50; pz(z) < h; z += 50) {
    c.moveTo(0, pz(z));
    c.lineTo(w, pz(z));
  }
  c.lineWidth = 0.6;
  c.strokeStyle = '#323c3c';
  c.stroke();

  c.fillStyle = '#33403c';
  if (world !== classicWorld) {
    const boxes = expanded
      ? buildingFootprints(state.solids)
      : state.solids.around(cx, cz, Math.max(viewW, viewH));
    c.beginPath();
    for (const { building } of boxes) {
      if (!building || building.part) continue;
      for (const ring of building.rings) {
        c.moveTo(px(ring[0]), pz(ring[1]));
        for (let i = 2; i < ring.length; i += 2) c.lineTo(px(ring[i]), pz(ring[i + 1]));
        c.closePath();
      }
    }
    c.fill('evenodd');
  }
  for (const box of world === classicWorld ? buildingFootprints(state.solids) : []) {
    const x = px(box.x - box.w / 2),
      z = pz(box.z - box.d / 2),
      bw = box.w * scale,
      bd = box.d * scale;
    if (x > w || z > h || x + bw < 0 || z + bd < 0) continue;
    c.fillRect(x, z, bw, bd);
  }
  for (const road of streets) {
    const { from, to } = road;
    const x1 = px(from.x),
      x2 = px(to.x),
      z1 = pz(from.z),
      z2 = pz(to.z);
    if (
      Math.max(x1, x2) < -9 ||
      Math.min(x1, x2) > w + 9 ||
      Math.max(z1, z2) < -9 ||
      Math.min(z1, z2) > h + 9
    )
      continue;
    c.strokeStyle = road.width >= 13 ? '#798681' : '#4f605e';
    c.lineWidth = Math.max(1.3, Math.min(expanded ? 9 : 12, road.width * scale * 0.61));
    c.beginPath();
    c.moveTo(x1, z1);
    c.lineTo(x2, z2);
    c.stroke();
  }
  if (expanded) {
    // Fixtures sit on their actual lane edge or median and below any active route.
    if (world === classicWorld && scale >= 0.47) {
      for (const site of roadFurniture) {
        const median = furnitureTypes[site.type].median || site.type === 'platform';
        const x = px(site.x),
          y = pz(site.z);
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(site.dz, site.dx));
        if (median) {
          c.strokeStyle = '#a7c9a0';
          c.lineWidth = Math.max(1.6, site.width * scale);
          const half = Math.max(2, (site.length * scale) / 2);
          c.beginPath();
          c.moveTo(-half, 0);
          c.lineTo(half, 0);
          c.stroke();
        } else {
          c.fillStyle = '#eda16f';
          c.beginPath();
          c.moveTo(-2.6, 1.8);
          c.lineTo(0, -2.3);
          c.lineTo(2.6, 1.8);
          c.closePath();
          c.fill();
        }
        c.restore();
      }
    }
    // Each landmark uses the same anchor as its in-world model.
    const placed =
      state.order && !state.offline
        ? [state.order.restaurant, state.order.customer].map((s) => ({ x: px(s.x), y: pz(s.z), half: 12 }))
        : [];
    for (const place of landmarks) {
      const x = px(place.x),
        y = pz(place.z);
      c.fillStyle = '#9db9aa';
      c.beginPath();
      c.moveTo(x, y - 4);
      c.lineTo(x + 4, y);
      c.lineTo(x, y + 4);
      c.lineTo(x - 4, y);
      c.closePath();
      c.fill();
      c.font = 'bold 11px system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const half = c.measureText(localize(place.name)).width / 2 + 3;
      const labelY = y + 11;
      if (
        placed.some((label) => Math.abs(label.x - x) < label.half + half && Math.abs(label.y - labelY) < 14)
      )
        continue;
      placed.push({ x, y: labelY, half });
      c.strokeStyle = '#20292a';
      c.lineWidth = 3;
      c.strokeText(place.name, x, labelY);
      c.fillStyle = '#b5cdbc';
      c.fillText(localize(place.name), x, labelY);
    }
    for (const road of streets) {
      if (!road.oneWay || road.length * scale < 22) continue;
      const dx = road.to.x - road.from.x,
        dz = road.to.z - road.from.z;
      const x = px(road.from.x + dx * 0.7),
        y = pz(road.from.z + dz * 0.7);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(dz, dx));
      c.strokeStyle = '#b5c5b6';
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(-2, -2);
      c.lineTo(1, 0);
      c.lineTo(-2, 2);
      c.stroke();
      c.restore();
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 10px system-ui';
    c.lineWidth = 3;
    let streetCount = 0;
    const labelLimit = Math.max(3, Math.min(14, Math.floor((w * h) / 20500)));
    for (const { road } of streetLabels) {
      if (streetCount >= labelLimit) break;
      if (road.width < 11) continue;
      const x = px((road.from.x + road.to.x) / 2),
        y = pz((road.from.z + road.to.z) / 2) - 8;
      const half = c.measureText(localize(road.name)).width / 2 + 4;
      if (
        x < half ||
        x > w - half ||
        placed.some((label) => Math.abs(label.x - x) < label.half + half && Math.abs(label.y - y) < 16)
      )
        continue;
      placed.push({ x, y, half });
      streetCount++;
      c.strokeStyle = '#20292a';
      c.strokeText(road.name, x, y);
      c.fillStyle = '#ced6cb';
      c.fillText(localize(road.name), x, y);
    }
    for (const stop of stops) {
      c.fillStyle = stop.kind === 'restaurant' ? '#fcc197' : '#97cfc4';
      c.fillRect(px(stop.x) - 1.7, pz(stop.z) - 1.7, 3.4, 3.4);
    }
  }

  for (const market of state.traffic?.marketState ?? []) {
    if (!market.blocked) continue;
    const x = px(market.x),
      y = pz(market.z);
    c.fillStyle = '#e65c4c';
    c.strokeStyle = '#ffcab2';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(x, y, expanded ? 5 : 4, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  if (expanded && state.marketOptions?.detour && !state.offline) {
    c.save();
    c.strokeStyle = '#87d7ce';
    c.lineWidth = 2.5;
    c.setLineDash([5, 4]);
    for (const [choice, option] of Object.entries(state.marketOptions)) {
      if (choice === state.guidance) continue;
      c.beginPath();
      c.moveTo(px(state.player.x), pz(state.player.z));
      for (const p of option.route) c.lineTo(px(p.x), pz(p.z));
      c.stroke();
    }
    c.restore();
  }
  const active = state.order && state.order.stage !== 'offer';
  if (active && state.route?.length) {
    c.beginPath();
    c.moveTo(px(state.player.x), pz(state.player.z));
    for (const p of state.route) c.lineTo(px(p.x), pz(p.z));
    c.strokeStyle = '#442a22';
    c.lineWidth = expanded ? 6 : 5;
    c.stroke();
    c.strokeStyle = '#ff8751';
    c.lineWidth = expanded ? 3.5 : 3;
    c.stroke();
  }
  const order = state.offline ? null : state.order;
  if (order) {
    const targets =
      order.stage === 'offer' && expanded
        ? [
            [order.restaurant, 'A'],
            [order.customer, 'B'],
          ]
        : order.stage === 'drop'
          ? [[order.customer, 'B']]
          : [[order.restaurant, 'A']];
    for (const [stop, label] of targets) {
      if (!stop) continue;
      const x = px(stop.x),
        y = pz(stop.z);
      c.fillStyle = '#f5743d';
      c.strokeStyle = '#192122';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x, y, expanded ? 9 : 6, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      if (expanded) {
        c.font = 'bold 11px monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#171e1e';
        c.fillText(localize(label), x, y + 0.5);
      }
    }
  }
  c.save();
  c.translate(px(state.player.x), pz(state.player.z));
  c.rotate(state.player.heading);
  c.beginPath();
  c.moveTo(0, -9);
  c.lineTo(6.8, 7);
  c.lineTo(0, 4);
  c.lineTo(-6.8, 7);
  c.closePath();
  c.fillStyle = '#f8f4dc';
  c.strokeStyle = '#152124';
  c.lineWidth = 2;
  c.stroke();
  c.fill();
  c.restore();
}
