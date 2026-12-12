import * as THREE from 'three';

export const CITY_DETAIL_RADIUS = 500;
const FULL_RADIUS = 150;
const CELL_SIZE = 85;
const FRAME_BUDGET_MS = 3;
const MAX_CHUNKS_PER_FRAME = 4;
const FAR_RADIUS = 800;

function visibleAtMidrange(record) {
  const [, y, , w, h, d] = record;
  return (
    (Math.max(w, d) >= 2.5 && Math.min(w, d) >= 0.25) ||
    (h >= 2 && Math.max(w, d) >= 0.1) ||
    (h >= 1 && Math.min(w, d) >= 1.6) ||
    y > 85
  );
}

function distanceSquared(cell, x, z) {
  const dx = Math.max(cell.left - x, 0, x - cell.right);
  const dz = Math.max(cell.top - z, 0, z - cell.bottom);
  return dx * dx + dz * dz;
}

export function createCityStreaming(group, geometry, atlas, drawLot, facades = null, streetMaterial = null) {
  const cells = new Map();
  const boxMaterial = streetMaterial ?? new THREE.MeshLambertMaterial({ color: 0xffffff });
  const panelMaterial = new THREE.MeshLambertMaterial({ map: atlas.texture, side: THREE.DoubleSide });
  const matrix = new THREE.Object3D(),
    colors = new Map();
  let collecting = null;
  function cellAt(x, z) {
    const cx = Math.floor(x / CELL_SIZE),
      cz = Math.floor(z / CELL_SIZE);
    const id = cx + ',' + cz;
    if (!cells.has(id)) {
      cells.set(id, {
        id,
        left: cx * CELL_SIZE,
        right: (cx + 1) * CELL_SIZE,
        top: cz * CELL_SIZE,
        bottom: (cz + 1) * CELL_SIZE,
        boxes: [],
        panels: [],
        midBoxes: [],
        midPanels: [],
        lots: [],
        detailBuilders: [],
        silhouettes: [],
        detail: null,
        proxy: null,
        shadows: false,
      });
    }
    return cells.get(id);
  }
  function extend(cell, x, z, rx, rz) {
    cell.left = Math.min(cell.left, x - rx);
    cell.right = Math.max(cell.right, x + rx);
    cell.top = Math.min(cell.top, z - rz);
    cell.bottom = Math.max(cell.bottom, z + rz);
  }
  function box(record, backdrop = false, silhouette = false, keepAtMidrange = false) {
    if (collecting) {
      if (!collecting.reduceProps || keepAtMidrange || visibleAtMidrange(record)) collecting.boxes.push(record);
      return;
    }
    const [x, y, z, w, h, d, , angle = 0] = record;
    const cell = cellAt(x, z);
    const cs = Math.abs(Math.cos(angle)),
      sn = Math.abs(Math.sin(angle));
    extend(cell, x, z, (w * cs + d * sn) / 2, (w * sn + d * cs) / 2);
    cell.boxes.push(record);
    if (backdrop ? silhouette : keepAtMidrange || visibleAtMidrange(record)) cell.midBoxes.push(record);
    cell.shadows ||= !backdrop;
    // Keep the major fixed landmark masses, including the 101 spire, in the skyline.
    if (silhouette || (!backdrop && ((w >= 4 && d >= 4 && h >= 0.3) || (y > 85 && h >= 2))))
      cell.silhouettes.push(record);
  }
  function panel(record, backdrop = false) {
    const id = facades && !record[6]?.photo ? facades.idFor(record[6]) : record[6];
    const tile = id?.photo ? facades.uv(id) : atlas.uv(id);
    if (!tile) return;
    record[6] = tile;
    record[7] = !!id?.photo;
    const cell = collecting || cellAt(record[0], record[2]);
    cell.panels.push(record);
    if (!collecting && !backdrop && record[3] >= 2 && record[4] >= 1) cell.midPanels.push(record);
  }
  function addLot(lot, wall) {
    const { x, z, w, h, d, a } = lot;
    const cell = cellAt(x, z);
    const cs = Math.abs(Math.cos(a)),
      sn = Math.abs(Math.sin(a));
    extend(cell, x, z, (w * cs + d * sn) / 2 + 2, (w * sn + d * cs) / 2 + 2);
    stats.totalLots++;
    cell.lots.push(lot);
    cell.shadows = true;
    cell.silhouettes.push([x, h / 2, z, w, h, d, wall, a]);
  }
  function boxMesh(boxes, shadows) {
    const mesh = new THREE.InstancedMesh(geometry, boxMaterial, boxes.length);
    const bounds = new THREE.Box3(),
      point = new THREE.Vector3();
    for (let i = 0; i < boxes.length; i++) {
      const [x, y, z, w, h, d, c, a = 0, pitch = 0, roll = 0] = boxes[i];
      matrix.position.set(x, y, z);
      matrix.rotation.set(pitch, a, roll, 'YXZ');
      matrix.scale.set(w, h, d);
      matrix.updateMatrix();
      mesh.setMatrixAt(i, matrix.matrix);
      if (!colors.has(c)) colors.set(c, new THREE.Color(c));
      mesh.setColorAt(i, colors.get(c));
      const e = matrix.matrix.elements;
      const rx = (Math.abs(e[0]) + Math.abs(e[4]) + Math.abs(e[8])) / 2;
      const ry = (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) / 2;
      const rz = (Math.abs(e[2]) + Math.abs(e[6]) + Math.abs(e[10])) / 2;
      bounds.expandByPoint(point.set(x - rx, y - ry, z - rz));
      bounds.expandByPoint(point.set(x + rx, y + ry, z + rz));
    }
    mesh.boundingBox = bounds;
    mesh.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
    mesh.castShadow = mesh.receiveShadow = shadows;
    return mesh;
  }
  function panelMesh(panels, material = panelMaterial) {
    const positions = new Float32Array(panels.length * 12);
    const normals = new Float32Array(positions.length);
    const uvs = new Float32Array(panels.length * 8);
    const IndexArray = panels.length * 4 > 65535 ? Uint32Array : Uint16Array;
    const indices = new IndexArray(panels.length * 6);
    for (let i = 0; i < panels.length; i++) {
      const [x, y, z, w, h, a, tile] = panels[i];
      const nx = Math.sin(a),
        nz = Math.cos(a);
      const dx = (nz * w) / 2,
        dz = (-nx * w) / 2,
        dy = h / 2;
      positions.set(
        [x - dx, y - dy, z - dz, x + dx, y - dy, z + dz, x + dx, y + dy, z + dz, x - dx, y + dy, z - dz],
        i * 12,
      );
      normals.set([nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], i * 12);
      uvs.set([tile[0], tile[1], tile[2], tile[1], tile[2], tile[3], tile[0], tile[3]], i * 8);
      const k = i * 4;
      indices.set([k, k + 1, k + 2, k, k + 2, k + 3], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  const stats = {
    detailRadius: CITY_DETAIL_RADIUS,
    fullRadius: FULL_RADIUS,
    fullCells: 0,
    midCells: 0,
    totalCells: 0,
    totalLots: 0,
    detailCells: 0,
    proxyCells: 0,
    pendingNear: 0,
    pendingFar: 0,
    residentLots: 0,
    residentDetailBoxes: 0,
    residentDetailPanels: 0,
    totalBuilds: 0,
  };
  let focusX = Infinity,
    focusZ = Infinity,
    overview = false,
    replanDistance = 2;
  let near = [],
    far = [],
    nearIndex = 0,
    farIndex = 0;
  function setProxy(cell, visible) {
    if (!cell.silhouettes.length) return;
    if (!cell.proxy && visible) {
      cell.proxy = boxMesh(cell.silhouettes, false);
      cell.proxy.name = 'city-silhouette-' + cell.id;
      cell.proxy.visible = false;
      group.add(cell.proxy);
    }
    if (cell.proxy && cell.proxy.visible !== visible) {
      cell.proxy.visible = visible;
      stats.proxyCells += visible ? 1 : -1;
    }
  }
  function load(cell) {
    const full = cell.distance <= FULL_RADIUS ** 2;
    const batch = {
      boxes: (full ? cell.boxes : cell.midBoxes).slice(),
      panels: (full ? cell.panels : cell.midPanels).slice(),
    };
    collecting = batch;
    try {
      for (const lot of cell.lots) drawLot(lot, full);
      batch.reduceProps = !full;
      for (const build of cell.detailBuilders) build();
    } finally {
      collecting = null;
    }
    const meshes = [];
    if (batch.boxes.length) meshes.push(boxMesh(batch.boxes, full && cell.shadows));
    if (facades) {
      const photo = [], labels = [];
      for (const panel of batch.panels) (panel[7] ? photo : labels).push(panel);
      if (photo.length) meshes.push(panelMesh(photo, facades.material));
      if (labels.length) meshes.push(panelMesh(labels));
    } else if (batch.panels.length) meshes.push(panelMesh(batch.panels));
    if (cell.detail) unload(cell);
    for (const mesh of meshes) {
      mesh.name = 'city-detail-' + cell.id;
      group.add(mesh);
    }
    cell.detail = { full, meshes, boxes: batch.boxes.length, panels: batch.panels.length };
    setProxy(cell, false);
    stats.detailCells++;
    stats[full ? 'fullCells' : 'midCells']++;
    stats.totalBuilds++;
    stats.residentLots += cell.lots.length;
    stats.residentDetailBoxes += batch.boxes.length;
    stats.residentDetailPanels += batch.panels.length;
  }
  function unload(cell) {
    const { full, meshes, boxes, panels } = cell.detail;
    for (const mesh of meshes) {
      group.remove(mesh);
      // Instanced meshes share the cube geometry. Each panel owns its buffers.
      if (mesh.isInstancedMesh) mesh.dispose();
      else mesh.geometry.dispose();
    }
    cell.detail = null;
    stats.detailCells--;
    stats[full ? 'fullCells' : 'midCells']--;
    stats.residentLots -= cell.lots.length;
    stats.residentDetailBoxes -= boxes;
    stats.residentDetailPanels -= panels;
  }
  function plan(x, z, showHorizon) {
    focusX = x;
    focusZ = z;
    overview = showHorizon;
    near = [];
    far = [];
    nearIndex = farIndex = 0;
    stats.totalCells = cells.size;
    replanDistance = 2;
    for (const cell of cells.values()) {
      cell.distance = distanceSquared(cell, x, z);
      // A sub-two-metre move can still cross a tier boundary.
      const distance = Math.sqrt(cell.distance);
      replanDistance = Math.min(
        replanDistance,
        Math.abs(distance - FULL_RADIUS),
        Math.abs(distance - CITY_DETAIL_RADIUS),
        Math.abs(distance - FAR_RADIUS),
      );
      if (cell.distance <= CITY_DETAIL_RADIUS ** 2) {
        const needsFullDetail = cell.distance <= FULL_RADIUS ** 2;
        if (cell.detail?.full !== needsFullDetail) near.push(cell);
      } else {
        if (cell.detail) unload(cell);
        if (cell.distance > FAR_RADIUS ** 2 && !overview) setProxy(cell, false);
        else if (!cell.proxy?.visible && cell.silhouettes.length) far.push(cell);
      }
    }
    near.sort((a, b) => a.distance - b.distance);
    far.sort((a, b) => a.distance - b.distance);
  }
  function update(position, { immediate = false, overview: showHorizon = false } = {}) {
    const { x, z } = position;
    const movement = Math.hypot(x - focusX, z - focusZ);
    if ((movement > 0 && movement >= replanDistance) || showHorizon !== overview) plan(x, z, showHorizon);
    let changedClose = false;
    const until = performance.now() + FRAME_BUDGET_MS;
    let built = 0;
    while (nearIndex < near.length) {
      const cell = near[nearIndex++];
      load(cell);
      changedClose ||= cell.distance < 105 ** 2 || overview;
      built++;
      const needsForeground = movement >= CELL_SIZE && near[nearIndex]?.distance <= 24 ** 2;
      if (!immediate && !needsForeground && (built >= MAX_CHUNKS_PER_FRAME || performance.now() >= until))
        break;
    }
    // Far silhouettes get the remaining frames only after near geometry is ready.
    if (nearIndex === near.length) {
      while (
        farIndex < far.length &&
        (immediate || (built < MAX_CHUNKS_PER_FRAME && performance.now() < until))
      ) {
        setProxy(far[farIndex++], true);
        built++;
      }
    }
    stats.pendingNear = near.length - nearIndex;
    stats.pendingFar = far.length - farIndex;
    return changedClose;
  }
  return {
    box,
    panel,
    addLot,
    addDetail(x, z, radius, build) {
      const cell = cellAt(x, z);
      extend(cell, x, z, radius, radius);
      cell.detailBuilders.push(build);
    },
    update,
    stats,
  };
}
