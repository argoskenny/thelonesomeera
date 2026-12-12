import * as THREE from 'three';
import { bounds, expansionBlocks, grid, landmarks, marketAlleys, nearestRoad, nodes, roads, rows, stops } from './world.js';
import { assembleBuilding, buildingAssembly, buildingKits, streetKit } from './building-kit.js';
import { addStreetPlanting } from './vegetation.js';
import { roadFurniture, pointOnFixture, medianShrubCount } from './road-furniture.js';
import { addRoadFurniture } from './road-furniture-art.js';
import { addTrafficFixtures } from './traffic-fixtures.js';
import { createCityStreaming } from './city-streaming.js';
import { approaches, scooterBox } from './traffic-simulation.js';
import { kitWall, makeAtlas, random, shopNames } from './city-atlas.js';
import { createFacades } from './real/facades.js';
import { createPlants } from './real/plants.js';
import { createRoad, weatherStreetPaint } from './real/road.js';
import { createStreetMaterial, createParking, pavedApron, addShopLighting } from './real/street.js';

const PALETTE = ['#b7a695', '#c6ac99', '#bea997', '#acaea2', '#c4b39f', '#af9686', '#9a958e', '#c5bfac'];
const GLASS = ['#58787e', '#5b8588', '#6a858a', '#79888d', '#677e88', '#60858d'];
const FOLIAGE = ['#34714f', '#518150', '#648b51', '#769657', '#487b55', '#76975e'];
const pick = (set, r) => set[Math.floor(r() * set.length)];
const TAU = Math.PI * 2;
export function buildCity(scene, { realistic = false } = {}) {
  const atlas = makeAtlas(),
    colliders = [],
    buildingLots = [];
  const group = new THREE.Group();
  group.name = '信義街廓';
  scene.add(group);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const facades = realistic ? createFacades() : null;
  const plants = realistic ? createPlants(group) : null;
  const parking = realistic ? createParking(group) : null;
  const streetMaterial = realistic ? createStreetMaterial() : null;
  if (streetMaterial) weatherStreetPaint(streetMaterial);
  const streaming = createCityStreaming(group, boxGeo, atlas, drawStorefront, facades, streetMaterial);
  addRoadFurniture(streaming, realistic);
  addTrafficFixtures(streaming);
  const originalTrees = [], originalShrubs = [];
  for (const site of roadFurniture.filter(s => s.type === 'planting')) {
    for (let i=0;i<medianShrubCount;i++)
      originalShrubs.push({...pointOnFixture(site,0,(i-3)*1.22), radius:.7});
  }
  const dummy = new THREE.Object3D();
  function box(x, y, z, w, h, d, c, angle = 0, pitch = 0, roll = 0) {
    if (w > 0 && h > 0 && d > 0) streaming.box([x, y, z, w, h, d, c, angle, pitch, roll]);
  }
  function panel(x, y, z, w, h, a, id, backdrop = false) {
    streaming.panel([x, y, z, w, h, a, id], backdrop);
  }
  function obstacle(x, z, w, d, label, height = 3) {
    colliders.push({ x, z, w, d, h: height, name: label });
  }
  // A local facade points along +Z. Angles used on lots are multiples of ninety degrees.
  function local(x, z, a) {
    const cs = Math.cos(a),
      sn = Math.sin(a);
    function pt(lx, lz) {
      return [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    }
    return {
      b(lx, y, lz, w, h, d, c, ang = 0) {
        const [px, pz] = pt(lx, lz);
        box(px, y, pz, w, h, d, c, a + ang);
      },
      r(lx, y, lz, w, h, d, c, pitch = 0, roll = 0) {
        const [px, pz] = pt(lx, lz);
        box(px, y, pz, w, h, d, c, a, pitch, roll);
      },
      f(lx, y, lz, w, h, ang, id) {
        const [px, pz] = pt(lx, lz);
        panel(px, y, pz, w, h, a + ang, id);
      },
      c(lx, lz, w, d, label, h) {
        const [px, pz] = pt(lx, lz);
        obstacle(px, pz, Math.abs(w * cs) + Math.abs(d * sn), Math.abs(w * sn) + Math.abs(d * cs), label, h);
      },
      pt,
    };
  }
  // Paved ground is exposed between parcels; arterial asphalt and markings are generated from the graph.
  const groundSpan = 6 * Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);
  const ground = realistic
    ? pavedApron(groundSpan)
    : new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: '#9d9984' }));
  ground.position.set((bounds.minX + bounds.maxX) / 2, realistic ? -0.04 : -0.29, (bounds.minZ + bounds.maxZ) / 2);
  if (!realistic) ground.scale.set(groundSpan, 0.5, groundSpan);
  ground.receiveShadow = true;
  group.add(ground);
  const floorP = [],
    floorC = [],
    floorI = [],
    asphaltP = [],
    asphaltUV = [],
    asphaltI = [];
  function asphalt(points, y) {
    const offset = asphaltP.length / 3;
    for (const [x, z] of points) {
      asphaltP.push(x, y, z);
      asphaltUV.push(x / 6.2, z / 6.2);
    }
    for (let i = 1; i < points.length - 1; i++) asphaltI.push(offset, offset + i + 1, offset + i);
  }
  function floorPoly(points, y, hex) {
    const base = floorP.length / 3,
      c = new THREE.Color(hex);
    points.forEach(([x, z]) => {
      floorP.push(x, y, z);
      floorC.push(c.r, c.g, c.b);
    });
    for (let i = 1; i < points.length - 1; i++) floorI.push(base, base + i + 1, base + i);
  }
  const junctionWidths = new Float32Array(nodes.length);
  for (const road of roads) {
    junctionWidths[road.a] = Math.max(junctionWidths[road.a], road.width);
    junctionWidths[road.b] = Math.max(junctionWidths[road.b], road.width);
  }
  for (const road of roads) {
    const A = nodes[road.a],
      B = nodes[road.b],
      dx = B.x - A.x,
      dz = B.z - A.z,
      len = road.length;
    const ux = dx / len,
      uz = dz / len,
      nx = uz,
      nz = -ux,
      rot = Math.atan2(ux, uz);
    const pt = (s, v) => [A.x + s * ux + v * nx, A.z + s * uz + v * nz];
    const strip = (s, v, w, l, y, h, c) => {
      const [x, z] = pt(s, v);
      box(x, y, z, w, h, l, c, rot);
    };
    const clearA = junctionWidths[road.a] / 2 + 0.8,
      clearB = junctionWidths[road.b] / 2 + 0.8;
    const end = len - clearB,
      usable = end - clearA;
    strip(len / 2, 0, road.width + 0.1, len + 0.2, 0.005, 0.09, '#535c61');
    const half = road.width / 2;
    asphalt([pt(0, -half), pt(0, half), pt(len, half), pt(len, -half)], 0.052);
    for (const sgn of [-1, 1]) {
      strip((clearA + end) / 2, sgn * (road.width / 2 + 1.2), 2.4, usable, 0.076, 0.16, '#baa997');
      strip(
        (clearA + end) / 2,
        sgn * (road.width / 2 + 0.09),
        0.19,
        usable,
        0.146,
        0.08,
        road.width > 10 ? '#b85c54' : '#c3b99d',
      );
      for (let s = clearA + 2; s < end - 1; s += 4.5)
        strip(s, sgn * (road.width / 2 + 1.2), 2.23, 0.055, 0.166, 0.015, '#9c9587');
    }
    if (usable <= 2) continue;
    const joint = road.width >= 10,
      margin = Math.min(5.7, usable / 4);
    if (joint) {
      for (const sg of [-1, 1]) strip((end + clearA) / 2, sg * 0.19, 0.13, usable, 0.064, 0.012, '#dfb15b');
      for (const [s, dir] of [
        [clearA, 1],
        [end, -1],
      ]) {
        for (let v = -road.width / 2 + 1; v < road.width / 2 - 0.5; v += 1.15)
          strip(s + dir * 1.05, v, 0.5, 2, 0.072, 0.012, '#e0deda');
        const incoming = approaches[dir === 1 ? road.a : road.b].find((edge) => edge.road === road);
        if (incoming && !scooterBox(incoming))
          strip(
            s + dir * (margin - 0.6),
            (dir * road.width) / 4,
            road.width * 0.43,
            0.2,
            0.074,
            0.012,
            '#d4d5ce',
          );
      }
    } else {
      strip((end + clearA) / 2, road.width * 0.43, 0.22, usable, 0.066, 0.012, '#90a98b');
    }
    if (road.width >= 15)
      for (let s = clearA + 9; s < end - 5; s += 6.4)
        for (const sg of [-1, 1]) strip(s, sg * road.width * 0.25, 0.13, 2.9, 0.069, 0.012, '#c9ceca');
    if (!joint || road.width >= 15) {
      const sg = road.oneWay ? 1 : road.id % 2 ? 1 : -1;
      const localS = len * 0.51;
      strip(localS, -sg * road.width * 0.28, 0.27, 1.9, 0.073, 0.012, '#d2d4c9');
      for (const side of [-1, 1]) {
        const [x, z] = pt(localS + sg * 0.56, -sg * road.width * 0.28 + side * 0.24);
        box(x, 0.073, z, 0.22, 0.012, 0.94, '#d2d4c9', rot + sg * side * 0.65);
      }
    }
    // Drain covers and parallel scooter bay paint live on the outer edge.
    for (let s = clearA + 8; s < end - 2; s += 20) {
      strip(s, road.width / 2 - 0.48, 0.55, 1.05, 0.069, 0.015, '#414c4c');
      for (let k = 0; k < 3; k++)
        strip(s - 0.31 + k * 0.3, road.width / 2 - 0.48, 0.47, 0.055, 0.083, 0.012, '#78817b');
    }
    if (road.width >= 12 && usable > 32 && road.id % 3 === 0)
      for (let k = 0; k < 5; k++)
        strip(clearA + 10 + k * 1.05, road.width / 2 - 0.7, 1.31, 0.08, 0.074, 0.014, '#c5c4b6');
  }
  for (const n of nodes) {
    const r = junctionWidths[n.id] / 2;
    const points = Array.from({ length: 12 }, (_, i) => [
      n.x + Math.cos((i * TAU) / 12) * r,
      n.z + Math.sin((i * TAU) / 12) * r,
    ]);
    floorPoly(points, 0.055, '#535c61');
    asphalt(points, 0.059);
  }
  function tree(x, z, scale = 1, seed = 1, solid = true) {
    originalTrees.push({x,z,radius:1.65*scale});
    const r = random(seed + 6601),
      s = scale,
      h = (3.4 + r() * 1.6) * s,
      green = pick(FOLIAGE, r);
    if (plants) {
      plants.tree(x, z, s, h, seed);
      if (solid) obstacle(x, z, 0.45 * s, 0.45 * s, '路樹', h * 0.7);
      return;
    }
    box(x, 0.16, z, s * 1.6, 0.22, s * 1.6, '#858975');
    box(x, h * 0.41, z, 0.38 * s, h * 0.82, 0.38 * s, '#7b674f');
    box(x, h * 0.82, z, 2.35 * s, 1.65 * s, 2.05 * s, green, 0.12);
    box(x - 0.51 * s, h * 0.89, z + 0.25 * s, 1.85 * s, 1.28 * s, 1.92 * s, pick(FOLIAGE, r), 0.18);
    box(x + 0.47 * s, h * 0.86, z - 0.32 * s, 1.84 * s, 1.44 * s, 1.75 * s, green, -0.25);
    box(x - 0.12 * s, h * 1.05, z - 0.08 * s, 1.59 * s, 0.76 * s, 1.49 * s, '#82a263', 0.1);
    for (let j = 0; j < 5; j++) {
      const a = r() * TAU,
        v = (0.63 + r() * 0.34) * s;
      box(
        x + Math.sin(a) * v,
        h * (0.79 + r() * 0.21),
        z + Math.cos(a) * v,
        (0.54 + r() * 0.33) * s,
        (0.52 + r() * 0.27) * s,
        (0.53 + r() * 0.24) * s,
        pick(FOLIAGE, r),
        a * 0.21,
      );
    }
    if (solid) obstacle(x, z, 0.45 * s, 0.45 * s, '路樹', h * 0.7);
  }
  function streetLight(x, z, theta) {
    const q = local(x, z, theta);
    q.b(0, 0.28, 0, 0.55, 0.55, 0.55, '#7b8780');
    q.b(0, 3.5, 0, 0.16, 6.5, 0.16, '#64767a');
    q.b(0, 6.68, 0.68, 0.17, 0.14, 1.48, '#677779');
    q.b(0, 6.64, 1.45, 0.39, 0.21, 0.75, '#5c6867');
    q.b(0, 6.49, 1.47, 0.32, 0.06, 0.63, '#f6de9c');
    obstacle(x, z, 0.32, 0.32, '路燈', 6.6);
  }
  function streetSign(x, z, a, name) {
    const q = local(x, z, a);
    q.b(0, 1.91, 0, 0.105, 3.8, 0.105, '#687a72');
    q.b(0.48, 3.58, 0, 2.75, 0.7, 0.12, '#376257');
    q.f(0.48, 3.58, 0.07, 2.65, 0.63, 0, 'road' + name);
    q.f(0.48, 3.58, -0.07, 2.65, 0.63, Math.PI, 'road' + name);
  }
  function scooter(x, z, a, seed) {
    const q = local(x, z, a),
      r = random(seed);
    if (parking) {
      parking.add(x, z, a, seed);
      q.c(0, 0, 0.56, 1.46, '路邊機車', 1);
      return;
    }
    const c = pick(['#e9c8a0', '#d97968', '#405665', '#d8dbca', '#467e89', '#966e80'], r);
    for (const v of [-0.48, 0.49]) q.b(0, 0.26, v, 0.24, 0.5, 0.46, '#303a3b');
    q.b(0, 0.46, -0.24, 0.53, 0.42, 0.75, c);
    q.b(0, 0.76, -0.28, 0.47, 0.17, 0.66, '#3d4140');
    q.b(0, 0.65, 0.38, 0.49, 0.51, 0.28, c);
    q.b(0, 0.91, 0.42, 0.54, 0.21, 0.25, c);
    q.b(0, 0.92, 0.56, 0.34, 0.11, 0.06, '#eed9ae');
    q.b(0, 0.99, 0.35, 0.68, 0.08, 0.08, '#454940');
    q.c(0, 0, 0.56, 1.46, '路邊機車', 1);
  }
  function hasPlanter(lot) {
    return !lot.office && lot.w > 9 && lot.seed % 2 === 0;
  }
  function planter(x, z, s = 1) {
    box(x, 0.37 * s, z, 1.08 * s, 0.74 * s, 1.06 * s, '#a37458');
    box(x, 0.81 * s, z, 1.31 * s, 0.43 * s, 1.11 * s, '#5a8155');
    box(x - 0.18 * s, 1.07 * s, z, 0.76 * s, 0.46 * s, 0.76 * s, '#77965e');
  }
  function storefront(x, z, w, d, h, a, seed, name, office = false, kit, district = 'xinyi') {
    if (w < 4.2 || d < 4) return;
    const eatery = stops.some((s) => s.kind === 'restaurant' && s.name === name);
    if (kit === undefined) {
      // Department stores have their own sculpted wings and plant. Keep a sample of
      // both original street types amongst the independently assembled frontages.
      if (name === '丹青百貨' || name === '松高廣場' || (!name && seed % 8 === 0)) kit = null;
      else if (eatery) kit = ['brick', 'herb', 'cafe', 'house'][seed % 4];
      else kit = streetKit(office ? 'tower' : 'central', seed);
    }
    const recipe = buildingKits[kit];
    const fixedKit =
      name === '阿桂排骨飯' || landmarks.some((l) => l.name === name && l.x === x && l.z === z);
    const modules = recipe ? buildingAssembly(kit, fixedKit ? null : seed, district) : [];
    const sign = name || recipe?.[1] || shopNames[seed % shopNames.length];
    const lot = {
      x,
      z,
      w,
      d,
      h,
      a,
      modules,
      kit: kit || (office ? 'legacy-office' : 'legacy-house'),
      district,
      name: sign,
      seed,
      eatery,
      office,
      originalName: name,
    };
    if (hasPlanter(lot)) {
      const [px,pz] = local(x,z,a).pt(w*.34,d/2+1.12);
      originalShrubs.push({x:px,z:pz,radius:.52});
    }
    buildingLots.push(lot);
    const wall = recipe?.[2] || pick(office ? GLASS : PALETTE, random(seed));
    streaming.addLot(lot, wall);

    // Physics and survey clearance are available before any facade meshes are resident.
    let top = Math.max(h + 0.235, !office || seed % 3 === 0 ? 6.29 : 4.105);
    if (recipe) {
      assembleBuilding(kit, {
        b(_x, y, _z, _w, bh) { top = Math.max(top, y + bh / 2); },
        r(_x, y, _z, bw, bh, bd, _color, pitch = 0, roll = 0) {
          const extent = Math.abs(Math.cos(pitch) * Math.sin(roll)) * bw +
            Math.abs(Math.cos(pitch) * Math.cos(roll)) * bh + Math.abs(Math.sin(pitch)) * bd;
          top = Math.max(top, y + extent / 2);
        },
        f() {},
      }, w, d, h, modules);
    } else top = Math.max(top, h + (office ? 2.095 : 1.435));
    local(x, z, a).c(0, -0.45, w, d - 0.9, name || recipe?.[0] || '街屋', top);
  }
  function drawStorefront(lot, full) {
    if (facades) return facades.draw(lot, full, local, box, panel);
    const { x, z, w, d, h, a, seed, eatery, office, kit, modules, originalName: name, name: sign } = lot;
    const recipe = buildingKits[kit];
    const r = random(seed),
      q = local(x, z, a),
      front = d / 2,
      wall = recipe?.[2] || pick(office ? GLASS : PALETTE, r);
    const wallKey = kitWall[kit] || 'wall' + (office ? 12 + Math.floor(r() * 6) : Math.floor(r() * 12));
    const ledge = office ? '#98a39a' : '#ccbeab';
    const glassHeight = h - 3.3;
    if (!full) {
      q.b(0, h / 2, 0, w, h, d, wall);
      q.b(0, h + 0.12, 0, w + 0.32, 0.23, d + 0.22, ledge);
      const y = 3.3 + glassHeight / 2;
      for (const side of [-1, 1]) {
        q.f(0, y, side * (front + 0.022), w, glassHeight, side > 0 ? 0 : Math.PI, wallKey);
        q.f(side * (w / 2 + 0.022), y, 0, d, glassHeight, side * Math.PI / 2, wallKey);
      }
      q.b(0, 3.02, front + 0.55, w * 0.99, 0.2, 1.7, eatery ? '#b7503c' : ledge);
      q.f(0, 3.61, front + 0.04, w * 0.8, 0.88, 0, 'sign' + sign);
      // Keep each kit's changing roof profile without its small balcony rails or shutters.
      if (recipe) {
        const roof = {
          b(xx, yy, zz, bw, bh, bd, ...rest) {
            if (yy + bh / 2 >= h + 0.22 && bw * bd >= 1.5) q.b(xx, yy, zz, bw, bh, bd, ...rest);
          },
          r(xx, yy, zz, bw, bh, bd, ...rest) {
            if (yy >= h && bw * bd >= 1.5) q.r(xx, yy, zz, bw, bh, bd, ...rest);
          },
          f() {},
        };
        assembleBuilding(kit, roof, w, d, h, modules);
      } else q.b(0, h + 0.67, 0, w * 0.36, 1.35, d * 0.43, wall);
      return;
    }
    // Footprint shadow and recessed shopfront give a readable ground floor even with soft lighting.
    q.b(0.34, 0.157, 0.35, w + 0.68, 0.075, d + 0.82, '#918b7c');
    if (eatery) {
      q.b(0, 1.7, -front + 0.37, w, 3.02, 0.7, '#855b47');
      q.b(0, 0.24, 0, w, 0.22, d, '#b8a184');
      for (const side of [-1, 1]) q.b(side * (w / 2 - 0.21), 1.64, -0.5, 0.42, 2.98, d - 1, '#a58b69');
      q.b(0, 1.5, -front + 0.77, w * 0.6, 0.26, 0.7, '#d2c19d');
      q.b(0, 2.64, -front + 0.87, w * 0.46, 0.16, 0.42, '#f5ca76');
      q.f(0, 1.99, -front + 0.75, w * 0.41, 0.68, 0, 'visit');
    } else q.b(0, 1.69, -0.6, w, 3.02, d - 1.2, office ? '#526464' : '#8a7a6a');
    q.b(0, 3.3 + glassHeight / 2, 0, w, glassHeight, d, wall);
    const wallFaces = (y, height, key) => {
      q.f(0, y, front + 0.022, w - 0.12, height, 0, key);
      q.f(0, y, -front - 0.022, w - 0.12, height, Math.PI, key);
      q.f(w / 2 + 0.022, y, 0, d - 0.12, height, Math.PI / 2, key);
      q.f(-w / 2 - 0.022, y, 0, d - 0.12, height, -Math.PI / 2, key);
    };
    const sections = Math.max(1, Math.ceil(glassHeight / (office ? 17 : 9.5)));
    for (let i = 0; i < sections; i++) {
      const span = glassHeight / sections;
      wallFaces(3.3 + (i + 0.5) * span, span - 0.14, wallKey);
    }
    const shutter = 'store' + Math.floor(r() * 8);
    if (!eatery) q.f(0, 1.64, front - 1.19, w - 0.3, 2.65, 0, shutter);
    q.b(0, h + 0.12, 0, w + 0.32, 0.23, d + 0.22, ledge);
    if (recipe) assembleBuilding(kit, q, w, d, h, modules);
    else if (office) {
      for (const sg of [-1, 1]) {
        q.b(sg * w * 0.47, (h + 3) / 2, front + 0.09, 0.22, h - 3, 0.31, ledge);
        q.b(sg * w * 0.47, (h + 3) / 2, -front - 0.09, 0.22, h - 3, 0.31, ledge);
      }
      q.b(w * 0.06, h + 0.78, -d * 0.05, w * 0.57, 1.35, d * 0.51, '#839391');
      q.b(-w * 0.13, h + 1.72, -d * 0.04, w * 0.19, 0.75, d * 0.28, '#8d9995');
    } else {
      // Stairhead, corrugated rooftop addition, stainless water tank and pipes.
      const addon = pick(['#81a69b', '#939ca3', '#c37e6c', '#8198a3'], r);
      q.b(-w * 0.21, h + 0.67, -d * 0.13, w * 0.33, 1.27, d * 0.44, wall);
      q.b(-w * 0.21, h + 1.35, -d * 0.13, w * 0.38, 0.17, d * 0.49, addon);
      q.b(w * 0.25, h + 0.52, -d * 0.2, 1.25, 0.98, 1.25, '#81908c');
      q.b(w * 0.25, h + 1.11, -d * 0.2, 1.36, 0.13, 1.36, '#bdc3b3');
      for (const v of [-1, 1]) q.b(v * w * 0.44, h + 0.33, 0, 0.11, 0.44, d * 0.9, '#acaa98');
    }
    for (const sg of [-1, 1]) q.b(sg * (w / 2 - 0.42), 1.65, front - 0.12, 0.42, 3.03, 0.46, ledge);
    const awningTone = pick(['#b95248', '#d5ad62', '#629c8b', '#ca8674', '#59838c'], r);
    const color = eatery ? '#b7503c' : awningTone;
    if (!['brick', 'works', 'post', 'market', 'cinema'].includes(kit)) {
      q.b(0, 3.02, front + 0.55, w * 0.99, 0.2, 1.7, color);
      q.b(0, 2.8, front + 1.34, w * 0.99, 0.32, 0.16, color);
      if (eatery || (!office && seed % 3 === 0))
        for (let i = 0; i < 8; i++)
          q.b(-w * 0.43 + i * w * 0.121, 3.14, front + 0.55, w * 0.059, 0.022, 1.68, '#ead1a3');
    }
    q.b(0, 3.61, front + 0.15, w * 0.82, 0.99, 0.32, '#5d655d');
    q.f(0, 3.61, front + 0.33, w * 0.8, 0.88, 0, 'sign' + sign);
    if (!office || seed % 3 === 0) {
      const j = seed % 16,
        blade = eatery ? 'foodBlade' + name : recipe ? 'kitBlade' + kit : 'blade' + j;
      q.b(-w * 0.39, 4.89, front + 0.97, 0.17, 2.8, 1.38, '#7f786c');
      q.f(-w * 0.39 + 0.096, 4.89, front + 0.97, 1.33, 2.72, Math.PI / 2, blade);
      q.f(-w * 0.39 - 0.096, 4.89, front + 0.97, 1.33, 2.72, -Math.PI / 2, blade);
    }
    if (eatery) {
      // Stainless hot buffet, serving trays, takeaway cartons and red hanging lanterns.
      q.b(-w * 0.12, 0.79, front - 0.41, w * 0.57, 1.14, 1.32, '#8eaaa0');
      q.b(-w * 0.12, 1.39, front - 0.42, w * 0.6, 0.16, 1.51, '#c4d2c0');
      q.f(-w * 0.12, 0.89, front + 0.265, w * 0.47, 0.53, 0, 'visit');
      for (let k = 0; k < 5; k++) {
        const xx = -w * 0.35 + k * w * 0.112;
        q.b(xx, 1.52, front - 0.47, w * 0.087, 0.11, 0.73, '#62766e');
        q.b(
          xx,
          1.6,
          front - 0.48,
          w * 0.069,
          0.12,
          0.48,
          ['#a46749', '#b99148', '#638355', '#b67745', '#877651'][k],
        );
      }
      for (const k of [-1, 1]) q.b(-w * 0.12 + k * w * 0.28, 1.91, front - 0.83, 0.1, 1.05, 0.1, '#a1b2a3');
      q.b(-w * 0.12, 2.4, front - 0.61, w * 0.59, 0.15, 1.47, '#b5bead');
      q.b(-w * 0.12, 2.32, front + 0.11, w * 0.56, 0.07, 0.1, '#f5d984');
      for (const k of [-1, 1]) {
        const v = k * w * 0.34;
        q.b(v, 2.62, front + 0.72, 0.045, 0.35, 0.045, '#4d5043');
        q.b(v, 2.33, front + 0.72, 0.5, 0.49, 0.5, '#ba4836');
        q.b(v, 2.33, front + 0.72, 0.56, 0.26, 0.55, '#dc6141');
        q.b(v, 2.035, front + 0.72, 0.23, 0.1, 0.21, '#e4ae63');
      }
      for (let k = 0; k < 3; k++) q.b(w * 0.125, 1.57 + k * 0.085, front + 0.02, 0.56, 0.08, 0.39, '#e5d8b6');
      q.b(w * 0.35, 0.83, front + 0.65, 1.13, 1.48, 0.15, '#785c40');
      q.f(w * 0.35, 0.88, front + 0.74, 1.01, 1.22, 0, 'menu');
    }
    if (hasPlanter(lot)) {
      const [px, pz] = q.pt(w * 0.34, front + 1.12);
      planter(px, pz, 0.62);
    }
  }
  function grassPatch(x, z, w, d) {
    box(x, 0.15, z, w, 0.22, d, '#a3a184');
    box(x, 0.275, z, w - 0.85, 0.13, d - 0.85, '#83915e');
  }
  function fanUnit(q, x, z, y, scale = 1) {
    q.b(x, y + 0.53 * scale, z, 2.28 * scale, 1.06 * scale, 2.3 * scale, '#8c9691');
    q.b(x, y + 1.09 * scale, z, 2.36 * scale, 0.13 * scale, 2.36 * scale, '#aeb5a5');
    q.b(x, y + 1.18 * scale, z, 1.72 * scale, 0.08 * scale, 1.72 * scale, '#657773', Math.PI / 4);
    for (let i = -1; i <= 1; i++)
      q.b(x + i * 0.36 * scale, y + 1.25 * scale, z, 0.09 * scale, 0.07 * scale, 1.28 * scale, '#a3aba0');
  }
  function glassRoof(q, x, z, y, w, d) {
    q.b(x, y + 0.22, z, w + 0.24, 0.43, d + 0.22, '#83968d');
    q.b(x, y + 0.47, z, w, 0.12, d, '#9db6ad');
    for (let i = 0; i <= 4; i++)
      q.b(x - w * 0.48 + i * w * 0.24, y + 0.55, z, 0.13, 0.08, d + 0.12, '#d1c8ad');
    q.b(x, y + 0.55, z, w, 0.08, 0.12, '#c6c6b2');
  }
  function mall(x, z, w, d, h, seed) {
    const q = local(x, z, 0);
    storefront(x, z, w, d, h, 0, seed, seed % 2 ? '松高廣場' : '丹青百貨', true);
    // Several receding, differently glazed masses make the department stores distinct from offices.
    const wing = w * 0.49;
    q.b(w * 0.14, h + 2, -d * 0.05, wing, 4, d * 0.8, '#8e9a9c');
    q.b(w * 0.14, h + 4.18, -d * 0.05, wing + 1, 0.34, d * 0.83, '#cfbea6');
    q.f(w * 0.14, h + 2, d * 0.35 + 0.03, wing - 0.15, 3.7, 0, 'wall14');
    q.b(-w * 0.2, h * 0.61, d / 2 + 0.33, w * 0.32, h * 0.51, 0.6, '#b99482');
    q.f(-w * 0.2, h * 0.61, d / 2 + 0.65, w * 0.28, h * 0.45, 0, 'blade' + (seed % 16));
    for (let j = 0; j < 3; j++) fanUnit(q, w * 0.08 + j * 2.9, -d * 0.18, h + 4.35, 0.93);
    glassRoof(q, -w * 0.29, 0, h + 0.245, w * 0.24, d * 0.57);
    q.b(w * 0.21, h + 4.83, d * 0.15, w * 0.24, 0.86, d * 0.15, '#a3a599');
  }
  function tower101() {
    const x = -15,
      z = 37;
    const q = local(x, z, 0);
    q.b(0, 0.3, -9, 63, 0.48, 52, '#baad95');
    // Mall entrance and long, low shopping podium north of the tower.
    q.b(0, 3.55, -13, 53, 6.5, 32, '#929f96');
    q.c(0, -13, 53, 32, '台北 101 商場', 7);
    q.b(0, 7.04, -13, 54, 0.42, 33, '#c6b792');
    glassRoof(q, -12, -20.4, 7.27, 18, 7.3);
    glassRoof(q, 11, -20.4, 7.27, 13, 7.3);
    q.b(-0.6, 7.46, -28, 52, 0.43, 0.38, '#c7bda9');
    q.b(-0.6, 7.46, 2.8, 52, 0.43, 0.38, '#c7bda9');
    q.b(18.3, 8.18, -5.5, 8.3, 1.8, 9.6, '#a6a896');
    q.b(18.3, 9.17, -5.5, 8.65, 0.2, 9.95, '#bdbaaa');
    for (let j = 0; j < 3; j++) fanUnit(q, -19.9 + j * 3.1, -7.1, 7.27, 0.94);
    q.b(-16.7, 7.68, -4.43, 8.8, 0.53, 0.67, '#989f91');
    for (const sg of [-1, 1]) {
      q.f(sg * 26.53, 3.53, -13, 31.7, 5.7, (sg * Math.PI) / 2, 'wall16');
      q.f(0, 3.53, -13 + sg * 16.03, 52.6, 5.7, sg > 0 ? 0 : Math.PI, 'wall16');
    }
    function skin(level, width, depth, height, base, glass = '#438d87') {
      q.b(0, level + height / 2, 0, width, height, depth, glass);
      for (const sg of [-1, 1]) {
        q.f(
          0,
          level + height * 0.5,
          sg * (depth / 2 + 0.018),
          width * 0.9,
          height * 0.9,
          sg > 0 ? 0 : Math.PI,
          base,
        );
        q.f(
          sg * (width / 2 + 0.018),
          level + height * 0.5,
          0,
          depth * 0.9,
          height * 0.9,
          (sg * Math.PI) / 2,
          base,
        );
      }
    }
    for (let i = 0; i < 4; i++) skin(i * 3.5, 23 - i * 1.1, 23 - i * 1.1, 3.5, 'wall12', '#4f8d84');
    q.c(0, 0, 23, 23, '台北 101', 108);
    const start = 14,
      module = 8.95;
    for (let tier = 0; tier < 8; tier++) {
      const y = start + tier * module;
      const scale = 1 - tier * 0.014;
      for (let step = 0; step < 4; step++) {
        const width = (13.8 + step * 1.2) * scale,
          height = module / 4;
        q.b(
          0,
          y + (step + 0.5) * height,
          0,
          width,
          height + 0.03,
          width,
          ['#397b77', '#3e8983', '#46948a', '#539e8d'][step],
        );
        for (const sg of [-1, 1]) {
          q.f(
            0,
            y + (step + 0.5) * height,
            sg * (width / 2 + 0.011),
            width - 0.5,
            height - 0.17,
            sg > 0 ? 0 : Math.PI,
            'towerglass',
          );
          q.f(
            sg * (width / 2 + 0.011),
            y + (step + 0.5) * height,
            0,
            width - 0.5,
            height - 0.17,
            (sg * Math.PI) / 2,
            'towerglass',
          );
          q.b(0, y + (step + 0.53) * height, sg * (width / 2 + 0.017), width * 0.87, 0.11, 0.05, '#a0bc9e');
          q.b(sg * (width / 2 + 0.017), y + (step + 0.53) * height, 0, 0.05, 0.11, width * 0.87, '#a0bc9e');
          for (const sg2 of [-1, 1]) {
            q.b(
              sg * (width / 2 - 0.18),
              y + (step + 0.5) * height,
              sg2 * (width / 2 - 0.18),
              0.41,
              height + 0.04,
              0.41,
              '#8ab59a',
            );
          }
        }
      }
      const w = 17.75 * scale;
      q.b(0, y + module - 0.29, 0, w + 0.39, 0.48, w + 0.39, '#aed0ae');
      q.b(0, y + module - 0.67, 0, w + 0.09, 0.33, w + 0.09, '#4d9080');
      // Distinctive decorative corner scrolls and projecting lip.
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          q.b(sx * (w / 2 - 0.18), y + module - 0.15, sz * (w / 2 + 0.18), 1.12, 0.5, 0.8, '#7eac8f');
        }
    }
    const crown = start + 8 * module;
    skin(crown, 11.8, 11.8, 3.8, 'wall12');
    skin(crown + 3.8, 8.8, 8.8, 3.7, 'wall12');
    q.b(0, crown + 9, 0, 6, 3.6, 6, '#88a993');
    q.b(0, crown + 12, 0, 2.35, 3.9, 2.35, '#a7b69e');
    q.b(0, crown + 16.4, 0, 0.67, 6, 0.67, '#d6cab0');
    q.b(0, crown + 20.2, 0, 0.2, 2.2, 0.2, '#dcbf8e');
    for (const sg of [-1, 1]) {
      q.f(0, 11.45, sg * 10.07, 5.3, 2.6, sg > 0 ? 0 : Math.PI, '101');
      if (!realistic) q.b(sg * 10.2, 13, 0, 0.9, 2.35, 2.35, '#d6aa67', Math.PI * 0.25);
      if (!realistic) q.b(0, 13, sg * 10.2, 2.35, 2.35, 0.9, '#d6aa67', Math.PI * 0.25);
    }
    for (let i = 0; i < 4; i++) tree(-43, -0.4 + i * 13, 0.96, 182 + i);
    for (let i = 0; i < 4; i++) tree(11, 5 + i * 13, 0.91, 192 + i);
  }
  function cityHall() {
    const x = -18,
      z = -56,
      q = local(x, z, 0);
    q.b(0, 0.22, 0, 61, 0.32, 52, '#bdab92');
    for (const xo of [-17, 17]) {
      q.b(xo, 7.75, 0, 10, 15, 42, '#b2a290');
      q.c(xo, 0, 10, 42, '市政大樓', 15.25);
      for (const sx of [-1, 1]) q.f(xo + sx * 5.02, 8, 0, 41, 12.8, (sx * Math.PI) / 2, 'wall14');
      q.b(xo, 15.4, 0, 10.6, 0.45, 42.5, '#c4b7a3');
      q.b(xo, 16.47, -6, 5.4, 1.65, 11, '#aaa494');
      q.b(xo, 17.38, -6, 5.6, 0.21, 11.3, '#bcb5a5');
      for (let k = 0; k < 3; k++) fanUnit(q, xo + 0.15, 5 + k * 3.1, 15.65, 0.83);
      glassRoof(q, xo, -15.9, 15.65, 5.3, 4.2);
    }
    q.b(0, 6.3, 0, 56, 12.2, 12, '#ac9f91');
    q.c(0, 0, 56, 12, '市政大樓', 12.6);
    q.f(0, 7.8, 6.02, 55.6, 8, 0, 'wall14');
    q.f(0, 7.8, -6.02, 55.6, 8, Math.PI, 'wall14');
    q.b(0, 4.7, 9, 27, 0.65, 8, '#baa995');
    for (let i = -2; i <= 2; i++) q.b(i * 5.3, 2.35, 11.9, 0.75, 4.7, 0.75, '#c3b5a2');
    q.f(0, 5.6, 6.04, 10, 1.7, 0, 'sign臺北市政府');
    for (let i = 0; i < 4; i++) tree(-47 + i * 18, -24, 1.15, i + 57);
  }
  function historicHouse(x, z, w, d, seed) {
    const q = local(x, z, 0),
      r = random(seed);
    q.b(0, 1.68, 0, w, 3, d, '#b8aa8a');
    q.c(0, 0, w, d, '眷村街屋', 4.7);
    if (facades) return facades.villageHouse(q, w, d, seed);
    q.f(0, 1.7, d / 2 + 0.04, w - 0.3, 2.7, 0, 'store' + (seed % 8));
    for (let j = 0; j < 5; j++) {
      const width = d * (1 - j * 0.18);
      q.b(0, 3.3 + j * 0.27, 0, w + 0.53, 0.34, width + 0.44, j % 2 ? '#9d7760' : '#a88369');
    }
    for (let j = 0; j < 4; j++)
      q.b(-w * 0.36 + j * w * 0.24, 3.49, Math.sign(r() - 0.5) * d * 0.36, 0.12, 0.14, d * 0.21, '#baa083');
  }
  function village() {
    grassPatch(-113, 107, 61, 44);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 3; i++) historicHouse(-138 + i * 20, 109 + j * 15, 15, 7, 11 + j * 3 + i);
    for (let i = 0; i < 5; i++) tree(-155 + i * 13, 127, 0.87, 101 + i);
    // First pickup is a small, independent bento shop fronting Xinyi Road.
    storefront(-112, 85.5, 12, 7, 6, Math.PI, 27, '阿桂排骨飯', false, 'brick');
    storefront(-126.2, 86.1, 12.4, 7.4, 7.35, Math.PI, 26, undefined, false, 'herb');
    storefront(-92.9, 93.2, 14.2, 8.2, 8.2, Math.PI, 30, undefined, false, 'cafe');
    storefront(-77.8, 91.6, 12.7, 7.5, 10.7, Math.PI, 31, undefined, false, 'walkup');
    for (let i = 0; i < 3; i++) market(-93 + i * 7.2, 84, Math.PI, i);
    for (let i = 0; i < 3; i++) scooter(-101.6 + i * 1.37, 81.45, Math.PI * 0.88, 32 + i);
    for (let i = 0; i < 2; i++) scooter(-131 + i * 1.6, 81.4, Math.PI * 0.82, 42 + i);
    const flag = local(-105, 80.65, Math.PI * 0.51);
    flag.b(0, 0.19, 0, 0.56, 0.33, 0.57, '#a2947c');
    flag.b(0, 1.62, 0, 0.065, 3.1, 0.065, '#81745c');
    flag.b(0.48, 2.32, 0, 0.92, 1.61, 0.065, '#bc4733');
    flag.f(0.48, 2.32, 0.041, 0.87, 1.55, 0, 'flag');
    flag.f(0.48, 2.32, -0.041, 0.87, 1.55, Math.PI, 'flag');
    const lanternWalk = local(-91, 83, 0);
    for (let i = 0; i < 5; i++) {
      const xx = i * 2.0 - 4;
      lanternWalk.b(xx, 2.59, 0, 0.43, 0.43, 0.43, '#be5547');
      lanternWalk.b(xx, 2.85, 0, 0.05, 0.13, 0.05, '#beb394');
    }
    lanternWalk.b(0, 2.97, 0, 10, 0.045, 0.045, '#676655');
    streetSign(-148, 80.1, Math.PI, '信義路五段');
    for (const s of [-1, 1]) tree(-144 + s * 11, 95, 1.15, 61 + s);
  }
  function market(x, z, a, seed) {
    const q = local(x, z, a),
      r = random(seed);
    if (facades) {
      q.c(0, 0, 3.5, 2.4, '市集攤車', 2.95);
      return facades.market(q, seed);
    }
    q.b(0, 0.7, 0, 3.5, 1.2, 2.4, seed % 2 ? '#ae7860' : '#618a85');
    q.c(0, 0, 3.5, 2.4, '市集攤車', 2.95);
    const c = pick(['#c98368', '#bb594d', '#4e9091', '#d8ae5d'], r);
    for (const v of [-1, 1])
      for (const s of [-1, 1]) q.b(v * 1.64, 1.89, s * 1.05, 0.1, 1.84, 0.1, '#8a8975');
    q.b(0, 2.87, 0, 3.94, 0.23, 2.91, c);
    for (let k = 0; k < 4; k++) q.b(-1.58 + k * 0.92, 3.01, 0, 0.43, 0.045, 2.9, '#e6d2a5');
    q.b(0, 1.35, 0, 3.68, 0.18, 2.45, '#d2c5a4');
    for (let k = 0; k < 6; k++)
      q.b(
        -1.45 + k * 0.55,
        1.61,
        0.15,
        0.43,
        0.33,
        0.59,
        pick(['#e4b05d', '#b77b4e', '#be8c60', '#96a23f'], r),
      );
  }
  function exhibition() {
    const q = local(-110, 32, 0);
    const w = 53,
      d = 45;
    q.b(0, 4.5, 0, w, 8.5, d, '#b78673');
    q.c(0, 0, w, d, '世貿一館', 11);
    q.b(0, 9, 0, w + 1, 0.7, d + 1, '#bd9d83');
    for (let i = 0; i < 6; i++) {
      const xx = -w * 0.4 + i * w * 0.16;
      if (!realistic) q.b(xx, 5.6, d / 2 + 0.2, 2, 6.4, 0.9, '#c9ae91');
      q.b(xx, 10, 0, 3.8, 1.6, d * 0.9, '#b4a692');
    }
    if (!realistic) q.f(0, 5.8, d / 2 + 0.15, 42, 3.2, 0, 'sign台北世界貿易中心');
    for (let i = 0; i < 5; i++) tree(-144 + i * 14, 59, 1.03, 120 + i);
  }
  function park() {
    grassPatch(-18, 103, 66, 42);
    box(-17, 0.38, 103, 60, 0.08, 3.2, '#c1ac87');
    box(-17, 0.39, 103, 3, 0.08, 39, '#c1ac87');
    for (let i = 0; i < 16; i++) {
      const r = random(i + 8381);
      tree(-45 + (i % 5) * 13 + r() * 3, 86 + Math.floor(i / 5) * 10 + r() * 3, 0.76 + r() * 0.48, i + 156);
    }
    for (let i = 0; i < 5; i++) {
      const x = -40 + i * 10;
      box(x, 0.58, 109, 2.6, 0.21, 0.7, '#947354');
      box(x, 1.02, 109.29, 2.6, 0.48, 0.13, '#a88056');
    }
    const q = local(-8, 85, Math.PI);
    q.b(0, 0.85, 0, 5.2, 1.4, 0.6, '#7c8b7b');
    q.f(0, 0.87, 0.32, 5.1, 1.24, 0, 'sign信義廣場');
  }
  function mrt(x, z, a) {
    const q = local(x, z, a);
    q.b(0, 1.6, 0, 6.8, 2.8, 3.5, '#738984');
    q.c(0, 0, 6.8, 3.5, '捷運入口', 3.4);
    q.b(0, 3.14, 0, 7.1, 0.36, 4.1, '#90b9ad');
    q.b(0, 0.48, 1.83, 6.4, 0.42, 0.6, '#afb2a1');
    q.f(0, 1.65, 1.77, 5.9, 2.5, 0, 'store6');
    q.b(0, 3.63, 1.7, 6.5, 0.83, 0.28, '#436e73');
    q.f(0, 3.64, 1.86, 6.4, 0.77, 0, 'sign臺北捷運');
  }
  facades?.landmarks(local);
  tower101();
  cityHall();
  village();
  exhibition();
  park();
  mrt(-47, 55, 0);
  mrt(118, 81, Math.PI);
  function boundaryX(col, j, z) {
    const a = nodes[grid[j][col]],
      b = nodes[grid[j + 1][col]];
    return a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
  }
  // Building silhouettes are designed block by block. Local variation is seeded, never
  // used to choose road or landmark positions. Side alleys split the buildable parcel.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      if ((i === 1 && j >= 1) || (i === 0 && j >= 2)) continue;
      const r = random(918 + i * 77 + j * 183);
      const z0 = rows[j] + [10, 8, 9, 11][j] + 3,
        z1 = rows[j + 1] - [8, 9, 11, 7][j] - 3;
      const commercial = (i === 1 || i === 2) && j < 3;
      const mallBlock = i === 2 && (j === 1 || j === 2);
      const roadMargin = [11, 9, 8.5, 10, 8.5];
      const alleyCross = i === 3 && (j === 0 || j === 3);
      const middleZ = alleyCross ? (j === 0 ? -128.72 : 106.4) : (z0 + z1) / 2;
      for (let side = 0; side < 2; side++) {
        const zFace = side === 0 ? z0 : z1;
        const depth = Math.min(commercial ? 23 : 17, Math.abs(middleZ - zFace) - (alleyCross ? 6 : 2));
        if (depth < 4) continue;
        const cz = zFace + (side === 0 ? 0.5 : -0.5) * depth;
        const x0 = Math.max(boundaryX(i, j, zFace), boundaryX(i, j, cz)) + roadMargin[i] + 0.8;
        const x1 = Math.min(boundaryX(i + 1, j, zFace), boundaryX(i + 1, j, cz)) - roadMargin[i + 1] - 0.8;
        const divideAt = j === 3 && i === 2 ? 63.36 : null;
        const pieces = divideAt
          ? [
              [x0, divideAt - 5.4],
              [divideAt + 5.4, x1],
            ]
          : [[x0, x1]];
        for (const [left, right] of pieces) {
          const total = right - left;
          const count = mallBlock ? 1 : Math.max(1, Math.round(total / (commercial ? 24 : 15)));
          for (let k = 0; k < count; k++) {
            const w = total / count - 1.15,
              cx = left + ((k + 0.5) * total) / count;
            const isOffice = commercial || (i === 0 && j === 1 && k === 0) || (i === 3 && j === 2 && k === 0);
            const height = mallBlock ? 13 + r() * 12 : isOffice ? 16 + r() * 23 : 6 + r() * 9;
            const seed = 21 + i * 271 + j * 91 + side * 37 + k * 14;
            if (mallBlock && side === 1) {
              mall(cx, cz, w, depth, height, seed);
              continue;
            }
            let name;
            if (i === 3 && j === 1 && side === 1 && k === count - 1) name = '金禾飯糰';
            if (i === 2 && j === 3 && side === 1 && left > 64 && k === 0) name = '松勤牛肉麵';
            if (i === 0 && j === 0 && side === 1 && k === count - 1) name = '灶腳刈包';
            storefront(cx, cz, w, depth, height, side === 0 ? Math.PI : 0, seed, name, isOffice);
          }
        }
      }
      if (!alleyCross && !(j === 3 && i === 2)) {
        const mid = (boundaryX(i, j, middleZ) + boundaryX(i + 1, j, middleZ)) / 2;
        if (commercial) {
          tree(mid - 4, middleZ, 1.37, 95 + j * 6 + i);
          tree(mid + 6, middleZ, 1.18, 132 + j * 4 + i);
        } else {
          for (let k = -1; k <= 1; k++) tree(mid + k * 4, middleZ, 0.74, 322 + j * 4 + i + k);
        }
      }
      if (alleyCross) {
        const x = 145,
          z = middleZ;
        for (let k = -1; k <= 1; k++) {
          const n = j === 0 && k === 1 ? '永春豆漿' : undefined;
          storefront(
            x + k * 13,
            z + (j === 0 ? 1 : -1) * 8,
            11,
            6,
            5.1 + (k + 1) * 0.4,
            j === 0 ? Math.PI : 0,
            317 + j * 5 + k,
            n,
          );
        }
      }
    }
  // A small neighbourhood temple occupies the open mid-block courtyard, facing Songde Road.
  const shrine = local(157, -51.5, Math.PI / 2);
  shrine.b(0, 0.3, 0, 19, 0.42, 14, '#a39c8e');
  shrine.b(0, 2.02, -1.4, 14, 3.28, 7.8, '#a55a46');
  shrine.c(0, -1.4, 14, 7.8, '福安宮', 6.9);
  for (const sx of [-1, 1]) {
    shrine.b(sx * 4.65, 2.08, 3.55, 0.56, 3.6, 0.56, '#b54b38');
    shrine.b(sx * 4.65, 0.63, 3.55, 0.77, 0.45, 0.77, '#a5a49a');
    shrine.b(sx * 4.65, 3.83, 3.55, 1.15, 0.32, 1.12, '#c88a4b');
    shrine.b(sx * 2.85, 2.52, 2.71, 0.68, 0.7, 0.64, '#d06343');
    shrine.b(sx * 2.85, 2.91, 2.71, 0.28, 0.19, 0.27, '#c59b4e');
  }
  shrine.b(0, 1.98, 2.53, 3.4, 2.75, 0.12, '#673b31');
  shrine.f(0, 3.37, 2.59, 4.87, 0.85, 0, 'sign福安宮');
  for (let j = 0; j < 5; j++) {
    const w = 17.4 - j * 1.44,
      d = 11.9 - j * 1.76;
    shrine.b(0, 4.12 + j * 0.42, -0.16, w, 0.49, d, j % 2 ? '#658b7c' : '#537c71');
    for (const sg of [-1, 1]) {
      shrine.b(sg * (w / 2 - 0.26), 4.42 + j * 0.42, -0.16, 0.77, 0.48, d + 0.21, '#6b9480');
      shrine.b((sg * w) / 2, 4.72 + j * 0.42, -0.16, 0.49, 0.25, d + 0.3, '#b29566');
    }
  }
  shrine.b(0, 6.57, -0.16, 11.4, 0.32, 0.58, '#c49e6d');
  for (let i = 0; i < 3; i++) shrine.b(0, 0.36 - i * 0.085, 5.1 + i * 0.53, 8.4, 0.36, 1.3, '#b3ad97');
  // A neighbourhood bike-share rack with visible wheels, orange frames and blue docking columns.
  function bikeStation(x, z, a, count) {
    const q = local(x, z, a);
    q.b(0, 0.21, 0, count * 1.22 + 0.8, 0.18, 2.6, '#a5aa99');
    for (let i = 0; i < count; i++) {
      const px = (i - (count - 1) / 2) * 1.22;
      q.b(px, 0.55, -0.72, 0.39, 0.75, 0.49, '#56969a');
      if (i === 1 || i === count - 2) continue;
      if (parking) {
        const [bx, bz] = q.pt(px, .16);
        parking.add(bx, bz, a, 0, true);
        continue;
      }
      for (const wheelZ of [-0.59, 0.67]) {
        q.b(px, 0.44, wheelZ, 0.13, 0.7, 0.49, '#404746');
        q.b(px, 0.44, wheelZ, 0.15, 0.47, 0.73, '#414b4c');
        q.b(px, 0.43, wheelZ, 0.165, 0.3, 0.37, '#a3aba0');
      }
      q.b(px, 0.68, 0.1, 0.19, 0.13, 0.98, '#dea347');
      q.b(px, 0.82, -0.36, 0.19, 0.44, 0.14, '#dba249');
      q.b(px, 0.83, 0.16, 0.22, 0.16, 0.29, '#af7546');
      q.b(px, 0.93, 0.06, 0.16, 0.35, 0.13, '#c58a48');
      q.b(px, 1.16, 0.09, 0.33, 0.13, 0.37, '#52524b');
      q.b(px, 1.13, -0.52, 0.49, 0.08, 0.1, '#717a72');
      q.b(px, 1, -0.73, 0.49, 0.27, 0.39, '#8a9990');
    }
    q.c(0, 0, count * 1.22, 0.99, '公共自行車站', 1.16);
    q.b(count * 0.68, 1.35, -0.6, 0.62, 2.32, 0.47, '#508895');
    q.f(count * 0.68, 1.96, -0.35, 0.61, 0.58, 0, 'sign單車租借');
  }
  bikeStation(3, 81.8, 0, 6);
  bikeStation(85, -80.2, 0, 5);
  function utility(x, z, a, seed) {
    const q = local(x, z, a);
    if (seed % 3 === 0) {
      q.b(0, 0.76, 0, 0.97, 1.19, 0.66, '#78947d');
      q.b(0, 1.42, 0, 1.05, 0.17, 0.74, '#9ba88b');
      for (let i = 0; i < 3; i++) q.b(-0.24 + i * 0.22, 0.84, 0.345, 0.12, 0.53, 0.034, '#a5ad91');
      q.c(0, 0, 1, 0.72, '變電箱', 1.51);
    } else if (seed % 3 === 1) {
      q.b(0, 0.46, 0, 0.28, 0.62, 0.29, '#bf4f3e');
      q.b(0, 0.74, 0, 0.35, 0.15, 0.35, '#de7b50');
      q.b(0, 0.46, 0, 0.52, 0.18, 0.18, '#bc604a');
      q.b(0, 0.13, 0, 0.41, 0.13, 0.39, '#937364');
      q.c(0, 0, 0.39, 0.35, '消防栓', 0.82);
    } else {
      q.b(0, 0.62, 0, 0.74, 0.92, 0.65, '#577774');
      q.b(0, 1.14, 0, 0.81, 0.18, 0.71, '#798a78');
      q.b(0, 0.98, 0.333, 0.47, 0.17, 0.032, '#3d514e');
      q.c(0, 0, 0.78, 0.69, '垃圾桶', 1.23);
    }
  }
  for (const [x, z, a, id] of [
    [-88, 80.8, Math.PI, 1],
    [-76, 80.8, Math.PI, 0],
    [-49, 80.9, Math.PI, 2],
    [18, 57, Math.PI / 2, 0],
    [97, -46, Math.PI / 2, 2],
    [136, -83.4, Math.PI, 1],
    [-68, -21, 0, 1],
    [166, 131.8, 0, 0],
    [38, -149.7, Math.PI, 2],
  ])
    utility(x, z, a, id);
  // Side-facing mid-block shops serve the western and eastern curb of Songren Road.
  storefront(117, 115, 8, 5, 5.2, -Math.PI / 2, 381, '松仁青草茶');
  // Residential street furniture uses the same world coordinates as the road geometry.
  const signedAlleys = new Set(Object.values(marketAlleys));
  for (const road of roads) {
    if (road.length < 30) continue;
    const A = nodes[road.a],
      B = nodes[road.b],
      ux = (B.x - A.x) / road.length,
      uz = (B.z - A.z) / road.length;
    for (let k = 0; k < (road.length > 70 ? 2 : 1); k++) {
      const side = (road.id + k) % 2 ? 1 : -1,
        offset = side * (road.width / 2 + 1.34);
      const t = k === 0 ? 0.26 : 0.72,
        x = A.x + ux * t * road.length + uz * offset,
        z = A.z + uz * t * road.length - ux * offset;
      const yaw = Math.atan2(-uz * side, ux * side);
      if (stops.some((s) => Math.hypot(s.x - x, s.z - z) < 3.6)) continue;
      if (k === 0 && road.width >= 12) streetLight(x, z, yaw);
      else if (k === 1 && road.width >= 14) tree(x, z, 0.86, 424 + road.id);
      if (k === 0 && (road.width >= 10 || signedAlleys.has(road.id))) {
        const v = side * (road.width / 2 + 1);
        const p = 13;
        streetSign(A.x + ux * p + uz * v, A.z + uz * p - ux * v, yaw, road.name);
      }
      if (road.id % 7 === 1 && road.width >= 12) {
        for (let n = 0; n < 3; n++) {
          const px = x + ux * (3 + n * 1.28),
            pz = z + uz * (3 + n * 1.28);
          if (stops.every((s) => Math.hypot(s.x - px, s.z - pz) > 4))
            scooter(px, pz, yaw + 0.3, n + road.id * 22);
        }
      }
    }
  }
  const school = local(-32, -194, 0);
  school.b(0, 4, 0, 40, 7.4, 15, '#b58e7d');
  school.c(0, 0, 40, 15, '信義學苑', 7.8);
  for (let level = 0; level < 3; level++) {
    school.f(0, 1.6 + level * 2.3, 7.52, 38, 1.63, 0, 'wall3');
    school.b(0, 2.6 + level * 2.3, 7.59, 40, 0.21, 0.49, '#d1bea2');
  }
  school.f(0, 6.64, 7.91, 6.7, 1.04, 0, 'sign信義學苑');
  for (let j = 0; j < 14; j++) {
    const z = -152 + j * 21,
      r = random(4800 + j);
    const west = z < 140 ? -104 - (z + 160) * 0.345 - 19 : -226;
    storefront(west, z, 13 + r() * 4, 10, 7 + r() * 10, Math.PI / 2, 1380 + j);
  }
  for (let j = 0; j < 3; j++) {
    const x = -50 + j * 15.5,
      z = -205.2;
    for (let k = 0; k < 3; k++) {
      box(x + k * 5.2, 1.12, z, 4.9, 1.9, 0.35, '#75918d');
      box(x + k * 5.2, 2.12, z, 5, 0.14, 0.38, '#b4bd9e');
    }
    obstacle(x + 5.2, z, 15, 0.38, '工地圍籬', 2.2);
  }
  const districts = new Set(expansionBlocks.map((b) => b.district));
  const blockAt = (x, z) =>
    expansionBlocks.find(({ corners: [nw, ne, se, sw] }) => {
      if (z < nw.z || z > sw.z) return false;
      const t = (z - nw.z) / (sw.z - nw.z);
      return x >= nw.x + (sw.x - nw.x) * t && x <= ne.x + (se.x - ne.x) * t;
    });
  function clearSite(x, z, w, d, margin = 1) {
    return !colliders.some(
      (other) =>
        Math.abs(x - other.x) < (w + other.w) / 2 + margin &&
        Math.abs(z - other.z) < (d + other.d) / 2 + margin,
    );
  }
  // Anchor the named shop to the actual curb and turn the facade toward the
  // rider. Market gates and residential lobbies reserve their sites first too.
  const destinationKits = {
    'yongji-rice': 'brick',
    'songlong-soup': 'herb',
    'yongchun-ice': 'cafe',
    'hulin-noodle': 'house',
    'wuxing-rice': 'house',
    'zhuangjing-dumpling': 'brick',
    'songlong-flat': 'flats',
    'yongji-court': 'brick',
    'yongchun-market': 'market',
    'hulin-flat': 'walkup',
    'wuxing-market': 'hall',
    'school-gate': 'gallery',
  };
  for (const [i, stop] of stops.entries()) {
    const kit = destinationKits[stop.id];
    if (!kit) continue;
    const curb = nearestRoad(stop.x, stop.z);
    let nx = stop.x - curb.x,
      nz = stop.z - curb.z;
    // All named stops on the expanded grid use cardinal approaches.
    if (Math.abs(nx) > Math.abs(nz)) {
      nx = Math.sign(nx);
      nz = 0;
    } else {
      nz = Math.sign(nz);
      nx = 0;
    }
    const d = 9.2,
      w = stop.kind === 'restaurant' ? 12.6 : 13.4;
    const offset = curb.road.width / 2 + 3.2 + d / 2;
    const x = curb.x + nx * offset,
      z = curb.z + nz * offset;
    const district = blockAt(x, z)?.district;
    if (!district) continue;
    const h = kit === 'flats' ? 17.3 : kit === 'walkup' ? 13.2 : 7.2;
    storefront(x, z, w, d, h, Math.atan2(-nx, -nz), 1900 + i, stop.name, kit === 'flats', kit, district);
  }
  // Separate market halls retain a covered central space and small stalls on
  // their forecourt. Their roof profiles are visible above surrounding shops.
  for (const l of landmarks.filter((l) => districts.has(l.id))) {
    const kit = { yongji: 'brick', yongchun: 'market', wuxing: 'hall' }[l.id];
    storefront(l.x, l.z, 25, 13, 7.8, 0, 1957, l.name, false, kit, l.id);
    const q = local(l.x, l.z, 0);
    q.b(0, 0.125, 9.9, 25, 0.2, 5.6, '#bca489');
    for (const [i, dx] of [-8, 0, 8].entries()) market(l.x + dx, l.z + 9.9, 0, i + 2);
  }
  // Frontages follow both cross streets of every new block. Setbacks sample
  // both ends of each building so the sloping Keelung Road remains unobstructed.
  const midriseKits = new Set(['flats', 'office', 'terraceOffice', 'liftFlats', 'terraces', 'dorm']);
  for (const [i, block] of expansionBlocks.entries()) {
    const [nw, ne, se, sw] = block.corners;
    const leftAt = (z) => nw.x + ((sw.x - nw.x) * (z - nw.z)) / (sw.z - nw.z);
    const rightAt = (z) => ne.x + ((se.x - ne.x) * (z - ne.z)) / (se.z - ne.z);
    for (const side of [0, 1]) {
      const dir = side === 0 ? 1 : -1,
        edge = side === 0 ? nw.z : sw.z;
      const width = nearestRoad((nw.x + ne.x + sw.x + se.x) / 4, edge).road.width;
      const face = edge + dir * (width / 2 + 3.1);
      const depth = 12 + ((i + side) % 4),
        z = face + (dir * depth) / 2;
      const x0 = Math.max(leftAt(face), leftAt(face + dir * depth)) + 11.7,
        x1 = Math.min(rightAt(face), rightAt(face + dir * depth)) - 11.7;
      // The outer neighbourhoods have narrower individual shophouse parcels.
      const frontage = block.id.startsWith('outer-') ? 11 : 20;
      const count = Math.max(1, Math.ceil((x1 - x0) / frontage)),
        span = (x1 - x0) / count;
      if (span < 6.4) continue;
      for (let k = 0; k < count; k++) {
        const x = x0 + (k + 0.5) * span,
          w = span - 1.6;
        if (!clearSite(x, z, w, depth, 0.64)) continue;
        const seed = 2003 + i * 73 + side * 23 + k * 17,
          kit = streetKit(block.district, seed);
        const midrise = midriseKits.has(kit);
        const h = midrise ? 16.8 + (seed % 8) : 6.8 + (seed % 6);
        storefront(
          x,
          z,
          w,
          depth,
          h,
          side === 0 ? Math.PI : 0,
          seed,
          undefined,
          midrise,
          kit,
          block.district,
        );
      }
    }
    // A side facade closes the gap mid-block and frames turns into north/south streets.
    const z = (nw.z + sw.z) / 2,
      d = 10,
      w = 12.7,
      side = i % 2 ? 1 : -1;
    const x =
      side > 0
        ? Math.min(rightAt(z - w / 2), rightAt(z + w / 2)) - 11 - d / 2
        : Math.max(leftAt(z - w / 2), leftAt(z + w / 2)) + 11 + d / 2;
    if (clearSite(x, z, d, w, 1.5)) {
      const seed = 5093 + i * 41,
        kit = streetKit(block.district, seed);
      storefront(
        x,
        z,
        w,
        d,
        9.4 + (seed % 7),
        (side * Math.PI) / 2,
        seed,
        undefined,
        false,
        kit,
        block.district,
      );
    }
  }
  if (realistic) addShopLighting(group, buildingLots, streetMaterial, bounds);
  const streetPlanting = addStreetPlanting(streaming, colliders, originalTrees, originalShrubs, plants);
  // Low-contrast urban fabric continues beyond the shift boundary. This backdrop has
  // its own batches, no graph edges, and no dynamically simulated traffic.
  const basinRng = random(7684);
  // Keep backdrop silhouettes and hills beyond the new playable road envelope.
  const westBlocks = expansionBlocks
    .concat(
      grid.slice(0, -1).map((row, i) => ({ corners: [nodes[row[0]], null, null, nodes[grid[i + 1][0]]] })),
    )
    .filter((b) => b.corners[0].x < -90)
    .sort((a, b) => a.corners[0].z - b.corners[0].z);
  function beyondStreets(x, z, margin) {
    const block = westBlocks.find((b) => z >= b.corners[0].z && z <= b.corners[3].z);
    let west = bounds.minX;
    if (block) {
      const [nw, , , sw] = block.corners;
      west = nw.x + ((sw.x - nw.x) * (z - nw.z)) / (sw.z - nw.z) - 25;
    }
    return (
      x > bounds.maxX + 8 + margin ||
      x < west - margin ||
      z < bounds.minZ - 6 - margin ||
      z > bounds.maxZ + 6 + margin
    );
  }
  const roofTones = ['#bab6a8', '#a9b0a1', '#b2aea0', '#b8b7a5'];
  const wallTones = ['#a5a397', '#ada89c', '#a19c90', '#889d9c'];
  function distantBox(x, y, z, w, h, d, c, silhouette = false) {
    streaming.box([x, y, z, w, h, d, c], true, silhouette);
  }
  function backgroundBuilding(x, z, w, d, h, office) {
    const material = office ? 3 : Math.floor(basinRng() * 3),
      skin = 'basin' + material;
    distantBox(x, h * 0.5, z, w, h, d, wallTones[material], true);
    for (const sg of [-1, 1]) {
      panel(
        x,
        h * 0.5,
        z + sg * (d * 0.5 + 0.02),
        w - 0.12,
        h - 0.2,
        sg > 0 ? 0 : Math.PI,
        skin,
        true,
      );
      panel(
        x + sg * (w * 0.5 + 0.02),
        h * 0.5,
        z,
        d - 0.12,
        h - 0.2,
        (sg * Math.PI) / 2,
        skin,
        true,
      );
    }
    distantBox(x, h + 0.15, z, w + 0.32, 0.3, d + 0.25, pick(roofTones, basinRng));
    distantBox(
      x + w * 0.16,
      h + 0.91,
      z - d * 0.12,
      w * (office ? 0.54 : 0.37),
      1.55,
      d * 0.46,
      office ? '#a2aca5' : '#a3ab9d',
    );
    if (basinRng() < 0.52) distantBox(x - w * 0.2, h + 0.63, z + d * 0.16, 1.3, 1.06, 1.37, '#a0aaa1');
    if (
      x + w / 2 >= bounds.minX &&
      x - w / 2 <= bounds.maxX &&
      z + d / 2 >= bounds.minZ &&
      z - d / 2 <= bounds.maxZ
    )
      obstacle(x, z, w, d, '街區外住宅', h);
  }
  const xMin = bounds.minX - 245, zMin = bounds.minZ - 140;
  for (let cz = zMin; cz <= bounds.maxZ + 180; cz += 40)
    for (let cx = xMin; cx <= bounds.maxX + 120; cx += 39) {
      const nearSlope = cx > bounds.maxX + 60 || cz < bounds.minZ - 55 || cz > bounds.maxZ + 55;
      if (!beyondStreets(cx, cz, -18)) continue;

      const district = basinRng(),
        commercial = !nearSlope && district > 0.79;
      // Gaps between parcels read as a network at long distance. Its muted pavement stops
      // behind the first row of façades that closes the playable district.
      if (beyondStreets(cx, cz, 23)) {
        distantBox(cx, 0.001, cz, 38.9, 0.06, 39.8, '#959c96');
        distantBox(cx, 0.045, cz, 33.8, 0.08, 34.8, '#acae9e');
      }
      if (district < 0.09 && beyondStreets(cx, cz, 18)) {
        distantBox(cx, 0.14, cz, 31, 0.15, 33, '#97aa8c');
        for (let k = 0; k < 7; k++)
          distantBox(
            cx + (basinRng() - 0.5) * 25,
            1.8,
            cz + (basinRng() - 0.5) * 25,
            3.8,
            3.4,
            4.3,
            '#8b9e85',
          );
        continue;
      }
      for (let q = 0; q < 4; q++) {
        const x = cx + ((q % 2) - 0.5) * 16 + basinRng() * 1.6,
          z = cz + (Math.floor(q / 2) - 0.5) * 16.4 + basinRng() * 1.9;
        const w = (commercial ? 12 : 8) + basinRng() * 4,
          d = 9 + basinRng() * 5;
        if (!beyondStreets(x, z, Math.max(w, d) * 0.52)) continue;
        const step = nearSlope ? 1 : commercial ? 3 : 1.6,
          h = 5 + step * (2 + Math.floor(basinRng() * 8));
        backgroundBuilding(x, z, w, d, h, commercial);
      }
    }
  // Connected ridgelines reproduce the low, forested horizon of the Taipei basin.
  // Adjacent foothills share their crest vertices, avoiding a row of isolated cone peaks.
  function ridgeline(angle, centre, height, span, seed, tone) {
    const r = random(seed),
      vertices = [],
      colors = [],
      indices = [],
      base = new THREE.Color(tone);
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const centerAlong = ((bounds.minX + bounds.maxX) * cos - (bounds.minZ + bounds.maxZ) * sin) / 2;
    const profile = [
      [0, 0],
      [37, 0.3],
      [68, 0.69],
      [96, 1],
      [126, 0.78],
      [160, 0.38],
      [179, 0.09],
    ];
    const phases = Array.from({ length: 3 }, () => r() * TAU);
    for (let i = 0; i <= 112; i++) {
      const t = (i * 48) / 112,
        u = centerAlong + (i / 112 - 0.5) * span;
      const taper = THREE.MathUtils.smoothstep(Math.min(i, 112 - i), 0, 14);
      const crest =
        height * taper *
        (0.81 +
          0.19 * Math.sin(t * 0.38 + phases[0]) +
          0.12 * Math.sin(t * 0.86 + phases[1]) +
          0.035 * Math.sin(t * 2.4 + phases[2]) +
          0.019 * Math.sin(i * 2.04));
      const bend = 21 * Math.sin(t * 0.33 + phases[2]);
      for (let j = 0; j < profile.length; j++) {
        const [d, f] = profile[j],
          b = centre + d + bend + (j ? 4 * (r() - 0.5) : 0);
        vertices.push(u * cos + b * sin, crest * f - 2 + (j ? 2.4 * (r() - 0.5) : 0), -u * sin + b * cos);
        const v = base.clone().multiplyScalar(0.83 + f * 0.14 + r() * 0.08);
        colors.push(v.r, v.g, v.b);
        if (i > 0 && j > 0) {
          const k = i * profile.length + j,
            L = profile.length;
          indices.push(k - L - 1, k - L, k, k - L - 1, k, k - 1);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const hillMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // Compress atmospheric distance with the gameplay scale of the district. This keeps
    // the green foothills distinguishable from the sunlit sky behind the commercial area.
    hillMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <fog_vertex>',
        '#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth *= 0.61;\n#endif',
      );
    };
    group.add(new THREE.Mesh(g, hillMat));
  }
  const ridgeSpan = Math.max(1130, bounds.maxX - bounds.minX + 540, bounds.maxZ - bounds.minZ + 540);
  for (const [angle, near, far, seed] of [
    [Math.PI / 2, bounds.maxX + 28, bounds.maxX + 139, 16],
    [Math.PI, -bounds.minZ + 29, -bounds.minZ + 143, 22],
    [0, bounds.maxZ + 33, bounds.maxZ + 144, 61],
  ]) {
    ridgeline(angle, far, 84, ridgeSpan, seed, '#849a91');
    ridgeline(angle, near, 44, ridgeSpan, seed + 85, '#66896f');
  }
  const pavement = new THREE.BufferGeometry();
  pavement.setAttribute('position', new THREE.Float32BufferAttribute(floorP, 3));
  pavement.setAttribute('color', new THREE.Float32BufferAttribute(floorC, 3));
  pavement.setIndex(floorI);
  pavement.computeVertexNormals();
  group.add(
    new THREE.Mesh(pavement, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
  );
  // Repeating world-space grain makes speed and braking distance readable at low camera angles.
  function classicAsphalt() {
    const grain = document.createElement('canvas');
    grain.width = grain.height = 128;
    const ink = grain.getContext('2d'),
      noise = random(721);
    ink.fillStyle = '#525b63';
    ink.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 3200; i++) {
      ink.fillStyle = pick(['#465157', '#596369', '#606a70', '#49525a', '#51575e', '#647078'], noise);
      ink.fillRect(noise() * 128, noise() * 128, noise() > 0.9 ? 2 : 1, 1);
    }
    const tex = new THREE.CanvasTexture(grain);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute('position', new THREE.Float32BufferAttribute(asphaltP, 3));
  surface.setAttribute('uv', new THREE.Float32BufferAttribute(asphaltUV, 2));
  surface.setIndex(asphaltI);
  surface.computeVertexNormals();
  const roadSkin = realistic ? createRoad(surface) : new THREE.Mesh(
    surface,
    new THREE.MeshLambertMaterial({ map: classicAsphalt(), side: THREE.DoubleSide }),
  );
  roadSkin.receiveShadow = true;
  group.add(roadSkin);
  const steam = new THREE.InstancedMesh(
    realistic ? new THREE.SphereGeometry(1, 12, 8) : boxGeo,
    new THREE.MeshBasicMaterial({ color: '#f6e7cd', opacity: realistic ? 0.064 : 0.42, transparent: true, depthWrite: false }),
    6,
  );
  steam.position.set(-111.9, 1.64, 82.39);
  steam.frustumCulled = false;
  group.add(steam);
  function update(_dt, time, focus, options) {
    const changedClose = streaming.update(focus, options);
    plants?.update(focus, options);
    parking?.update(focus, options?.overview);
    steam.visible = Math.hypot(focus.x - steam.position.x, focus.z - steam.position.z) < 85;
    if (!steam.visible) return changedClose;
    for (let i = 0; i < steam.count; i++) {
      const t = (time * 0.45 + i / steam.count) % 1,
        size = 0.08 * (1 + Math.sin(t * Math.PI) * 1.12) * (1 - t * 0.4);
      dummy.position.set(
        Math.sin(t * 7 + i) * 0.13 + ((i % 2) - 0.5) * 0.24,
        t * 1.1,
        Math.cos(t * 3 + i) * 0.06,
      );
      dummy.rotation.set(0, t * 1.2, 0);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      steam.setMatrixAt(i, dummy.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;
    return changedClose;
  }
  return { colliders, group, landmarks, buildingLots, streetPlanting, streaming, update, roadSkin, parking };
}
