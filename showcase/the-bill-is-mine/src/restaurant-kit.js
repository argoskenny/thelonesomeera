import * as T from 'three';

export const pi = Math.PI;
export const tau = 2 * pi;
export const { cos, sin } = Math;
export function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
}
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
export function texture(ctx, repeat = 1) {
  const t = new T.CanvasTexture(ctx.canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat !== 1) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  }
  return t;
}
export function group(root, x = 0, y = 0, z = 0, yaw = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  root.add(g);
  return g;
}

function surface(type, params = {}) {
  return new type({ vertexColors: true, ...params });
}
export function paint(mat, tint) {
  return { mat, tint };
}
function walnutMap() {
  const ctx = canvas(512, 512);
  const rnd = seeded(874);
  ctx.fillStyle = '#d9cebd';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1900; i++) {
    const y = rnd() * 528 - 8;
    ctx.beginPath();
    ctx.strokeStyle = rnd() < .42 ? 'rgba(86,25,1,.12)' : 'rgba(255,248,220,.16)';
    ctx.lineWidth = rnd() ** 4 * 5 + .25;
    for (let x = 0; x <= 512; x += 8) {
      ctx.lineTo(x, y + sin(x / 81 + y / 90) * 3 + cos(x / 42) * 5 * cos(y / 24) + rnd());
    }
    ctx.stroke();
  }
  return texture(ctx);
}

// Collect one indexed mesh per finish per architectural area. Color tints remain
// per vertex, so a table setting or a lattice panel does not add hundreds of draws.
export function makeKit() {
  const std = (roughness, metalness, props) => surface(T.MeshStandardMaterial, { roughness, metalness, ...props });
  const base = std(.7, .02);
  const wood = std(.38, .04, { map: walnutMap() });
  const metal = std(.28, .77);
  const coat = std(.22, .06);
  const lamp = surface(T.MeshBasicMaterial);
  const clear = std(.15, .29, { transparent: true, opacity: .19, depthWrite: false });
  const brass = paint(metal, 0xeeba66);
  const steel = paint(metal, 0xd7d6d1);
  const dark = paint(wood, 0x713024);
  const gold = paint(coat, 0xe5ad50);
  const cream = paint(coat, 0xfff5df);
  const glass = paint(clear, 0xacd8dc);
  const colors = new Map();
  function cachedColor(hex) {
    if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
    return colors.get(hex);
  }
  const unitBox = new T.BoxGeometry();
  const unitPlane = new T.PlaneGeometry();
  const primitives = new Map();
  function cache(key, fn) {
    if (!primitives.has(key)) primitives.set(key, fn());
    return primitives.get(key);
  }
  function piece(p, geom, x, y, z, w, h, d, finish, ry = 0, rx = 0, rz = 0) {
    const m = new T.Mesh(geom, finish?.mat || base);
    m.userData.color = cachedColor(finish?.tint ?? finish);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz, 'YXZ');
    m.scale.set(w, h, d);
    p.add(m);
    return m;
  }
  function box(p, x, y, z, w, h, d, color, ry, rx, rz) {
    return piece(p, unitBox, x, y, z, w, h, d, color, ry, rx, rz);
  }
  function plane(p, x, y, z, w, h, color, ry, rx, rz) {
    return piece(p, unitPlane, x, y, z, w, h, 1, color, ry, rx, rz);
  }
  function orb(p, x, y, z, w, h, d, color, n = 10, ry, rx, rz) {
    return piece(p, cache('s' + n, () => new T.SphereGeometry(1, n, Math.floor(n * .66))),
      x, y, z, w, h, d, color, ry, rx, rz);
  }
  function cyl(p, x, y, z, r, h, color, n = 12, ratio = 1, rx = 0, rz = 0) {
    return piece(p, cache('c' + n + '-' + ratio, () => new T.CylinderGeometry(1, ratio, 1, n)),
      x, y, z, r, h, r, color, 0, rx, rz);
  }
  function bar(p, a, b, r, color, n = 6) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const t = cyl(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, dir.length(), color, n);
    t.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return t;
  }
  function pipe(p, points, r, color, steps = 18, sides = 5, closed = false) {
    const curve = new T.CatmullRomCurve3(points.map(a => new T.Vector3(...a)), closed);
    return piece(p, new T.TubeGeometry(curve, steps, r, sides, closed), 0, 0, 0, 1, 1, 1, color);
  }
  function lathe(p, x, y, z, profile, color, n = 16) {
    const geo = new T.LatheGeometry(profile.map(a => new T.Vector2(...a)), n);
    return piece(p, geo, x, y, z, 1, 1, 1, color);
  }
  function shine(hex, power = 1) {
    return paint(lamp, new T.Color(hex).multiplyScalar(power));
  }
  const sorter = new Map();
  function batch(root, shadows = false) {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    root.traverse(m => {
      if (!m.isMesh) return;
      const key = m.material;
      if (!sorter.has(key)) sorter.set(key, { list: [], vertices: 0, indices: 0 });
      const category = sorter.get(key);
      category.list.push(m);
      category.vertices += m.geometry.attributes.position.count;
      category.indices += m.geometry.index.count;
    });
    root.clear();
    const xform = new T.Matrix4(), normalXform = new T.Matrix3(), vec = new T.Vector3();
    sorter.forEach(({ list, vertices, indices }, mat) => {
      const geo = new T.BufferGeometry();
      const xyz = new Float32Array(vertices * 3), normals = new Float32Array(vertices * 3);
      const uv = new Float32Array(vertices * 2), color = new Float32Array(vertices * 3);
      const idx = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
      let v = 0, k = 0;
      for (const m of list) {
        xform.multiplyMatrices(inverse, m.matrixWorld);
        normalXform.getNormalMatrix(xform);
        const a = m.geometry.attributes;
        const c = m.userData.color;
        const tint = a.color;
        const i = m.geometry.index.array;
        for (let j = 0; j < i.length; j++) idx[k++] = v + i[j];
        for (let j = 0; j < a.position.count; j++, v++) {
          vec.fromBufferAttribute(a.position, j).applyMatrix4(xform).toArray(xyz, v * 3);
          vec.fromBufferAttribute(a.normal, j).applyNormalMatrix(normalXform).toArray(normals, v * 3);
          uv[v * 2] = a.uv.getX(j);
          uv[v * 2 + 1] = a.uv.getY(j);
          color[v * 3] = c.r * (tint ? tint.getX(j) : 1);
          color[v * 3 + 1] = c.g * (tint ? tint.getY(j) : 1);
          color[v * 3 + 2] = c.b * (tint ? tint.getZ(j) : 1);
        }
      }
      geo.setAttribute('position', new T.BufferAttribute(xyz, 3));
      geo.setAttribute('normal', new T.BufferAttribute(normals, 3));
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
      geo.setAttribute('color', new T.BufferAttribute(color, 3));
      geo.setIndex(new T.BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      const merged = new T.Mesh(geo, mat);
      merged.receiveShadow = shadows;
      root.add(merged);
    });
    sorter.clear();
    return root;
  }

  // Shopfronts, hand-painted scrolls, menu tags and neon all share a single atlas.
  const atlas = canvas(2048, 2048);
  const printMat = surface(T.MeshBasicMaterial, { map: texture(atlas), side: T.DoubleSide });
  const prints = new Map();
  let u = 4, v = 4, row = 0;
  function print(id, w, h, draw) {
    if (!prints.has(id)) {
      if (u + w + 4 > 2048) { u = 4; v += row + 8; row = 0; }
      if (v + h + 4 > 2048) throw new Error('Sign atlas overflow: ' + id);
      atlas.save();
      atlas.translate(u, v);
      atlas.beginPath();
      atlas.rect(0, 0, w, h);
      atlas.clip();
      draw(atlas, w, h);
      atlas.restore();
      const geo = unitPlane.clone();
      const attr = geo.attributes.uv;
      for (let i = 0; i < 4; i++) {
        attr.setXY(i, (u + 1 + attr.getX(i) * (w - 2)) / 2048, 1 - (v + 1 + (1 - attr.getY(i)) * (h - 2)) / 2048);
      }
      prints.set(id, geo);
      u += w + 8;
      row = Math.max(row, h);
    }
    return prints.get(id);
  }
  function poster(p, geom, x, y, z, w, h, ry = 0, power = 1, rx = 0) {
    return piece(p, geom, x, y, z, w, h, 1, paint(printMat, new T.Color(power, power, power)), ry, rx);
  }
  function sign(p, text, x, y, z, w, h, ry = 0, bg = '#891208', fg = '#ffda87', power = 1.05, ornate = true, size = 66) {
    const vertical = h > w * 1.3;
    const key = text + bg + fg + vertical;
    const geom = print(key, vertical ? size : size * text.length, vertical ? text.length * size : size, (c, W, H) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
      const vignette = c.createLinearGradient(0, 0, 0, H);
      vignette.addColorStop(0, '#17000052');
      vignette.addColorStop(.5, '#faab5112');
      vignette.addColorStop(1, '#10000046');
      c.fillStyle = vignette;
      c.fillRect(0, 0, W, H);
      if (ornate) {
        c.strokeStyle = fg;
        c.lineWidth = size * .012;
        for (const edge of [size * .042, size * .072]) c.strokeRect(edge, edge, W - edge * 2, H - edge * 2);
      }
      c.font = '900 ' + Math.round(size * .69) + 'px "BiauKai","Kaiti TC","Songti TC","Noto Serif TC",serif';
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.fillStyle = fg;
      c.shadowColor = '#170300';
      c.shadowOffsetY = size * .031;
      c.shadowBlur = size * .03;
      Array.from(text).forEach((ch, i) => c.fillText(ch, vertical ? W / 2 : (i + .5) * size, vertical ? (i + .53) * size : H * .53));
    });
    return poster(p, geom, x, y, z, w, h, ry, power);
  }
  return { base, wood, coat, metal, dark, brass, gold, steel, cream, glass, lamp, box, plane,
    orb, cyl, lathe, bar, pipe, sign, piece, batch, shine, print, poster };
}
