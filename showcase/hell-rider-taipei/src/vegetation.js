// Low-poly street planting uses the city's shared, instanced box geometry.
import { random } from './city-atlas.js';
import { nearestRoad, nodes, roads, spawn, stops } from './world.js';
import { roadsideObstacles } from './traffic-simulation.js';

function whorl(box, count, radius, height, width, thickness, length, color, pitch = 0) {
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    box(Math.sin(a) * radius, height, Math.cos(a) * radius, width, thickness, length, color, a, pitch);
  }
}

const trees = [
  {
    name: '榕樹',
    radius: 2.35,
    height: 3.3,
    draw(b) {
      b(0, 1.6, 0, 0.56, 3.2, 0.55, '#796652');
      b(0, 3.5, 0, 3.2, 1.4, 2.9, '#406d45');
      whorl(b, 5, 1.2, 3.25, 1.65, 0.92, 1.6, '#50814c');
      for (const x of [-0.9, 0.93]) b(x, 2.03, 0.45, 0.1, 1.85, 0.09, '#867750');
    },
  },
  {
    name: '黑板樹',
    radius: 1.95,
    height: 4.5,
    draw(b) {
      b(0, 2.3, 0, 0.33, 4.6, 0.34, '#897965');
      for (let i = 0; i < 3; i++) {
        const width = 2.65 - i * 0.55;
        b(0, 2.9 + i * 0.92, 0, width, 0.65, width, '#42765b', i * 0.4);
      }
    },
  },
  {
    name: '臺灣欒樹',
    radius: 2,
    height: 3.7,
    draw(b) {
      b(0, 1.65, 0, 0.36, 3.3, 0.38, '#81684c');
      b(0, 3.7, 0, 2.35, 1.5, 2.2, '#668752');
      whorl(b, 5, 0.92, 3.4, 1.26, 1.05, 1.3, '#8b994c');
      whorl(b, 7, 1.14, 3.96, 0.47, 0.32, 0.52, '#cf9963');
    },
  },
  {
    name: '落羽松',
    radius: 1.55,
    height: 4.1,
    draw(b) {
      b(0, 2.1, 0, 0.33, 4.2, 0.35, '#80644f');
      for (let i = 0; i < 5; i++) {
        const width = 2.1 - i * 0.39;
        b(0, 2.1 + i * 0.64, 0, width, 0.97, width, '#a27349', i * 0.27);
      }
    },
  },
  {
    name: '蒲葵',
    radius: 2.25,
    height: 4.2,
    draw(b) {
      b(0, 2, 0, 0.39, 4, 0.38, '#927959');
      for (const y of [1.1, 2.1, 3.1]) b(0, y, 0, 0.44, 0.14, 0.44, '#b09a75');
      whorl(b, 8, 1.02, 3.95, 0.66, 0.18, 1.95, '#4d865b', 0.27);
      whorl(b, 5, 0.48, 4.3, 0.52, 0.17, 1.26, '#76a15d', -0.5);
    },
  },
];

const shrubs = [
  {
    name: '七里香',
    radius: 0.96,
    height: 1.15,
    draw(b) {
      b(0, 0.3, 0, 0.34, 0.6, 0.32, '#836f54');
      b(0, 0.73, 0, 1.42, 0.68, 1.08, '#42754a');
      b(0, 1.04, 0, 1.11, 0.31, 0.88, '#679154');
      whorl(b, 5, 0.51, 0.99, 0.12, 0.1, 0.13, '#ebe6bc');
    },
  },
  {
    name: '杜鵑',
    radius: 1.15,
    height: 0.78,
    draw(b) {
      b(0, 0.33, 0, 1.55, 0.66, 1.09, '#51794d');
      whorl(b, 5, 0.55, 0.59, 0.63, 0.36, 0.64, '#789758');
      whorl(b, 7, 0.56, 0.79, 0.29, 0.14, 0.27, '#cf7892');
    },
  },
  {
    name: '金露花',
    radius: 1.1,
    height: 0.93,
    draw(b) {
      b(0, 0.43, 0, 1.52, 0.86, 0.85, '#a3ad48');
      b(0, 0.87, 0, 1.32, 0.28, 0.67, '#bbbf60');
      for (const x of [-0.55, -0.1, 0.41]) b(x, 0.67, 0.45, 0.16, 0.26, 0.19, '#9a81b5');
    },
  },
  {
    name: '朱槿',
    radius: 1.15,
    height: 1.32,
    draw(b) {
      b(0, 0.55, 0, 0.29, 1.1, 0.28, '#856d51');
      whorl(b, 4, 0.37, 0.84, 0.76, 0.79, 0.82, '#518155');
      b(0, 1.26, 0, 0.68, 0.43, 0.61, '#689157');
      whorl(b, 3, 0.72, 1.02, 0.36, 0.29, 0.22, '#c85543');
    },
  },
  {
    name: '月桃',
    radius: 1,
    height: 1.13,
    draw(b) {
      whorl(b, 7, 0.38, 0.59, 0.34, 0.15, 1.34, '#477951', -0.91);
      whorl(b, 4, 0.22, 0.83, 0.28, 0.15, 1.23, '#7fa264', -1.09);
    },
  },
];

export function addStreetPlanting(streaming, colliders, existingTrees, existingShrubs, plants = null) {
  const rng = random(68031);
  const candidates = [];
  for (const road of roads) {
    if (road.width < 7) continue;
    const a = nodes[road.a],
      b = nodes[road.b];
    const dx = (b.x - a.x) / road.length,
      dz = (b.z - a.z) / road.length;
    for (let t = 15 + rng() * 4; t < road.length - 15; t += 5.4) {
      for (const side of [-1, 1]) {
        const offset = side * (road.width / 2 + 2.7 + rng() * 3.8);
        candidates.push({ x: a.x + dx * t - dz * offset, z: a.z + dz * t + dx * offset });
      }
    }
  }
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const planted = [];
  const occupied = [...existingTrees, ...existingShrubs];
  const endpoints = [spawn, ...stops];
  for (const [models, original, isTree] of [
    [trees, existingTrees, true],
    [shrubs, existingShrubs, false],
  ]) {
    let count = 0;
    for (const { x, z } of candidates) {
      if (count === original.length * 2) break;
      const model = models[count % models.length],
        scale = 0.78 + rng() * 0.2,
        radius = model.radius * scale;
      const curb = nearestRoad(x, z);
      if (
        curb.distance < curb.road.width / 2 + radius + 1.5 ||
        endpoints.some((p) => Math.hypot(x - p.x, z - p.z) < radius + 4) ||
        occupied.some((p) => Math.hypot(x - p.x, z - p.z) < radius + p.radius + 0.45) ||
        roadsideObstacles.some((p) => Math.hypot(x - p.x, z - p.z) < radius + p.r + 1.8) ||
        colliders.some(
          (p) => Math.abs(x - p.x) < radius + p.w / 2 + 0.28 && Math.abs(z - p.z) < radius + p.d / 2 + 0.28,
        )
      )
        continue;
      const yaw = rng() * 2 * Math.PI,
        cos = Math.cos(yaw),
        sin = Math.sin(yaw);
      if (plants) plants.street(x, z, yaw, model, scale, isTree);
      else model.draw((u, y, v, w, h, d, color, angle = 0, pitch = 0) => {
        // Palm fronds and slim conifer tiers define the silhouette even when
        // their individual boxes fall below the normal prop-size threshold.
        const keepFoliage = isTree ? Math.max(w, d) >= 1 : w * d >= 0.8 || Math.abs(pitch) > 0.7;
        streaming.box(
          [
            x + scale * (u * cos + v * sin),
            0.12 + y * scale,
            z + scale * (v * cos - u * sin),
            w * scale,
            h * scale,
            d * scale,
            color,
            yaw + angle,
            pitch,
            0,
          ],
          false,
          false,
          keepFoliage,
        );
      });
      const size = isTree ? 0.4 * scale : radius * 1.5;
      colliders.push({ x, z, w: size, d: size, h: model.height * scale, name: model.name });
      const plant = { x, z, radius, name: model.name, kind: isTree ? 'tree' : 'shrub' };
      planted.push(plant);
      occupied.push(plant);
      count++;
    }
  }
  plants?.finish(existingShrubs);
  return planted;
}
