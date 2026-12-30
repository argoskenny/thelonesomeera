import * as T from 'three';
import { group, pi, tau, sin, cos, seeded, paint } from './restaurant-kit.js';

// Tapered grouper body in local +X, with a sculpted caudal fin. Vertex position
// drives a small lateral wave so its snout leads and its tail beats behind it.
function grouper(k) {
  const { piece, batch, orb, bar } = k;
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .18, side: T.DoubleSide });
  const rnd = seeded(15);
  const fish = new T.Group();
  const shape = [
    [-.5, .009, .086], [-.392, .017, .03], [-.32, .026, .041], [-.236, .062, .083],
    [-.116, .081, .122], [0, .092, .143], [.11, .091, .149], [.249, .085, .129],
    [.345, .058, .095], [.424, .042, .062], [.47, .028, .026], [.485, .004, .005],
  ];
  const pos = [], uv = [], color = [], ix = [];
  for (let j = 0; j < shape.length; j++) {
    const [x, w, h] = shape[j];
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * tau;
      const y = h * cos(a);
      pos.push(x - (j === 0 ? .068 * Math.abs(cos(a)) : 0), y - (j >= 9 ? .018 : 0), w * sin(a));
      const t = (.61 - cos(a) * .354) * (.8 + rnd() * .28) * (j < 2 ? .54 : 1);
      color.push(t * .82, t * .96, t);
      uv.push(j / shape.length, i / 12);
      if (i < 12 && j < shape.length - 1) {
        const v = j * 13 + i;
        ix.push(v, v + 1, v + 13, v + 1, v + 14, v + 13);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  piece(fish, geo, 0, 0, 0, 1, 1, 1, paint(mat, 0xffffff));
  const fin = paint(mat, 0x49514d);
  orb(fish, -.012, .136, 0, .169, .039, .008, fin, 7, 0, 0, .105);
  for (const s of [-1, 1]) {
    orb(fish, .342, .025, s * .061, .024, .026, .014, paint(mat, 0xfccc65), 7);
    orb(fish, .342, .025, s * .073, .015, .015, .006, paint(mat, 0x10110c), 6);
    orb(fish, .059, -.059, s * .086, .1, .033, .011, fin, 7, s * .186, 0, .248);
    bar(fish, [.375, -.035, .049 * s], [.469, -.019, .025 * s], .005, fin, 4);
  }
  batch(fish);
  const time = { value: 0 };
  mat.onBeforeCompile = shader => {
    shader.uniforms.tankTime = time;
    shader.vertexShader = 'uniform float tankTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float bend = max(0., .18 - position.x);
      transformed.z += sin(tankTime * 5.6 + instanceMatrix[3].x * 2. + position.x * 6.) * bend * bend * .32;
    `);
  };
  return { geo: fish.children[0].geometry, mat, time };
}

export function tanks(p, k) {
  const { box, orb, bar, cyl, sign, steel, shine, glass, poster, print, coat, metal } = k;
  const rnd = seeded(484);
  const fish = grouper(k);
  const schools = [];
  const rear = print('reef', 512, 224, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#93fff3');
    gradient.addColorStop(.08, '#1d9dab');
    gradient.addColorStop(.54, '#006477');
    gradient.addColorStop(1, '#043745');
    c.fillStyle = gradient;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 29; i++) {
      c.beginPath();
      const x = rnd() * w;
      c.moveTo(x, 0);
      c.lineTo(x + rnd() * 37, 0);
      c.lineTo(x + 101, h);
      c.fillStyle = '#96f8ee0b';
      c.fill();
    }
    for (let i = 0; i < 101; i++) {
      c.beginPath();
      c.ellipse(rnd() * w, rnd() * 17, rnd() * 48, rnd() * 2, rnd() * .07, 0, tau);
      c.fillStyle = '#b6ffff4e';
      c.fill();
    }
  });
  function lobster(g, x, z, a) {
    const m = group(g, x, .714, z, a);
    const body = paint(coat, 0x7b361e);
    const joint = paint(coat, 0xcd7742);
    for (let i = 0; i < 6; i++) {
      const r = .043 - i * .0036;
      orb(m, 0, 0, -.032 * i, r, r, .035, body, 6);
    }
    orb(m, 0, 0, .042, .054, .055, .087, body, 8);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = .061 - i * .032;
        bar(m, [0, 0, z], [s * .071, .013, z - .02], .006, joint, 4);
        bar(m, [s * .071, .013, z - .02], [s * .115, -.044, z + .031], .005, body, 4);
      }
      orb(m, s * .017, -.009, -.196, .025, .013, .05, joint, 6, -s * .48);
      orb(m, s * .026, .031, .119, .01, .012, .01, 0x040404, 5);
      bar(m, [s * .022, .032, .101], [.138 * s, .214, .374], .0035, joint, 4);
    }
  }
  function tank(x, z, yaw, width, depth, height, count) {
    const g = group(p, x, 0, z, yaw);
    const frame = paint(metal, 0x667b77);
    const blue = shine(0x6af7ff, 3.1);
    box(g, 0, .313, 0, width, .626, depth, 0x142828);
    for (const y of [.11, .605, height]) box(g, 0, y, 0, width + .06, .077, depth + .069, frame);
    box(g, 0, height - .06, 0, width, .034, depth, blue);
    box(g, 0, .665, 0, width - .044, .062, depth - .025, 0x425d57);
    poster(g, rear, 0, (height + .622) / 2, -depth / 2 + .012, width, height - .622, 0, 1.1);
    for (const s of [-1, 1]) {
      poster(g, rear, (width / 2 - .015) * s, (height + .622) / 2, 0, depth, height - .622, -s * pi / 2, .68);
      box(g, width / 2 * s, (height + .622) / 2, 0, .018, height - .622, depth, glass);
      for (const t of [-1, 1]) box(g, width / 2 * s, (height + .622) / 2, t * depth / 2, .049, height - .622, .059, steel);
      cyl(g, s * width * .371, (height + .622) / 2, -.32 * depth, .03, height - .611, frame, 8);
      for (let i = 0; i < 9; i++) box(g, s * width * .314, .229 + .026 * i, depth / 2 + .012, .57, .012, .016, steel);
    }
    for (let i = 0; i < width * 52; i++) orb(g, (rnd() - .5) * (width - .17), .693, (rnd() - .5) * (depth - .118), .025 + rnd() * .055, .016 + rnd() * .034, .04,
      [0x898a69, 0x565a52, 0x323c35][i % 3], 5);
    for (let i = -2; i <= 2; i++) lobster(g, i * width / 5.5, .134 * depth, rnd() * 2.2 - 1.1);
    const water = paint(new T.MeshStandardMaterial({ vertexColors: true, roughness:.09, metalness: .21, transparent:true, depthWrite:false, opacity:.21, emissive:0x006579 }), 0x37a9bf);
    box(g, 0, (height + .63) / 2, depth / 2, width, height - .63, .018, water);
    box(g, 0, height - .136, depth / 2, width, .012, .033, shine(0x8df0f1, 1.16));
    const labels = ['龍蝦', '石斑', '紅蟳', '活蝦'];
    for (let i = 0; i < labels.length; i++) {
      sign(g, labels[i], width * ((i + .5) / labels.length - .5), .72, depth / 2 + .032, .39, .18, 0, '#ffe777', '#690e09', 1.14, false, 42);
    }
    sign(g, '每日現撈', 0, .336, depth / 2 + .03, 1.19, .287, 0, '#102f38', '#acf9ff', 1.82);
    const school = new T.InstancedMesh(fish.geo, fish.mat, count);
    school.frustumCulled = false;
    const anchor = new T.Group();
    anchor.position.copy(g.position);
    anchor.rotation.y = yaw;
    anchor.add(school);
    const swimming = [];
    for (let i = 0; i < count; i++) {
      const size = .263 + rnd() * .323;
      swimming.push({ speed: (.17 + rnd() * .144) * (i % 2 ? -1 : 1), size,
        y: .951 + (height - 1.228) * (i + .5) / count, a: tau * rnd(), r: (width / 2 - size * .57) * (.59 + .41 * rnd()) });
      school.setColorAt(i, new T.Color([0xeafffd, 0xff9e64, 0x739b9e, 0xb1d5d3][i % 4]));
    }
    const bubbles = new T.BufferGeometry();
    const pos = new Float32Array(3 * 170);
    for (let j = 0; j < pos.length; j += 3) {
      pos[j] = (rnd() - .5) * .132 + (j % 2 ? -.36 : .36) * width;
      pos[j + 1] = .697 + rnd() * (height - .78);
      pos[j + 2] = (rnd() - .5) * .22 - .253 * depth;
    }
    bubbles.setAttribute('position', new T.BufferAttribute(pos, 3));
    anchor.add(new T.Points(bubbles, new T.PointsMaterial({ color: 0xb4f9ff, size: .014, opacity: .72, transparent: true, depthWrite: false })));
    const pivot = new T.Object3D();
    function update(dt, time) {
      fish.time.value = time;
      for (let i = 0; i < count; i++) {
        const f = swimming[i];
        const a = f.a + f.speed * time;
        const vz = .268 * depth * cos(a), vx = -f.r * sin(a);
        pivot.position.set(f.r * cos(a), f.y + .053 * sin(a * 2), sin(a) * .268 * depth);
        pivot.rotation.set(0, Math.atan2(-vz * f.speed, vx * f.speed), .075 * cos(a * 2), 'YXZ');
        pivot.scale.setScalar(f.size);
        pivot.updateMatrix();
        school.setMatrixAt(i, pivot.matrix);
      }
      school.instanceMatrix.needsUpdate = true;
      for (let j = 1; j < pos.length; j += 3) {
        pos[j] += dt * (.353 + .081 * (j % 5));
        if (pos[j] > height - .074) pos[j] = .691;
      }
      bubbles.attributes.position.needsUpdate = true;
    }
    schools.push({ anchor, update });
  }
  tank(-6, 0, pi / 2, 4.25, 1.35, 2.12, 13);
  tank(-6.11, -11.941, pi, 4.39, 1.137, 1.989, 9);
  return schools;
}
