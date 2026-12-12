import * as THREE from 'three';
import { Builder } from './traffic-actors.js';

// The portrait is from the same series' Hell Rider 3. Cut the helmet, sleeves,
// denim, tail lamp and plate into separate UV regions on closed 3D surfaces.
// The same rig is used when the camera moves above, alongside, or in front.
const matte = [0.83, 0, 0],
  enamel = [0.24, 0.25, 0],
  steel = [0.3, 0.71, 0],
  lamp = [0.23, 0, 1.4];
const black = 0x191b20,
  rubber = 0x111317,
  chrome = 0xb3b9c1,
  paint = 0x23242a;
const sides = [-1, 1];

function courierMaterial(brake) {
  const map = typeof document === 'undefined' ? null : new THREE.TextureLoader().load('./real/rider.webp');
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map });
  material.name = 'HR · 外送員';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBrake = brake;
    shader.vertexShader =
      'attribute vec3 surface; varying vec3 vFinish;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = surface;');
    shader.fragmentShader =
      'uniform float uBrake; varying vec3 vFinish;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <metalnessmap_fragment>',
        `
        float metalnessFactor = vFinish.y;
        roughnessFactor = vFinish.x;
        #ifdef USE_MAP
          // Only the authored panels have UVs inside the portrait.
          vec4 decal = texture2D(map, vMapUv);
          diffuseColor.rgb = mix(diffuseColor.rgb, decal.rgb * 1.3, smoothstep(.25,.98,decal.a));
        #endif
        float light = max(vFinish.z, 0.);
        if (vFinish.z < 0.) light = (.8 + 3.8*uBrake)*smoothstep(.15,.8,diffuseColor.r);
        totalEmissiveRadiance += diffuseColor.rgb * light;
      `,
      );
  };
  return material;
}

// Rows: height, half width/depth, centre z/x, photograph x/y, crop half-width.
// The other parts keep the shared builder’s neutral UV, here in transparent padding.
function tailored(b, rows, color, finish = matte, shape = 1) {
  const crop = new Map(rows.map(([y, w, , , , x, v, r]) => [y, [x, v, r / w]]));
  b.loft(
    rows.map((row) => row.slice(0, 5)),
    color,
    finish,
    24,
    (dx, y) => {
      const [x, py, k] = crop.get(y);
      // Continue the fabric around the far side instead of stretching across a seam.
      return [x + dx * k, py / 1.5];
    },
    shape,
  );
}

function sleeve(b, start, end, r1, r2, color, u, v) {
  const first = b.positions.length / 3;
  b.link(start, end, r1, color, r2, matte, true);
  // Project a small uninterrupted fabric sample along the forearm or thigh.
  const a = new THREE.Vector3(...start),
    axis = new THREE.Vector3(...end).sub(a);
  const point = new THREE.Vector3(),
    width = new THREE.Vector3(0, 1, 0).cross(axis).normalize();
  for (let i = first; i < b.positions.length / 3; i++) {
    point.fromArray(b.positions, i * 3).sub(a);
    const along = THREE.MathUtils.clamp(point.dot(axis) / axis.lengthSq(), 0, 1);
    b.uv[2 * i] = (512 + u + (29 * point.dot(width)) / r1) / 1024;
    b.uv[2 * i + 1] = 1 - (v + along * 120) / 1536;
  }
}

function jacket(b) {
  const rust = 0xc55526;
  tailored(
    b,
    [
      [0.88, 0.157, 0.13, 0.12, 0, 512, 614, 144],
      [0.92, 0.167, 0.135, 0.116, 0, 512, 591, 155],
      [0.94, 0.191, 0.153, 0.11, 0, 512, 578, 184],
      [0.968, 0.193, 0.155, 0.1, 0, 512, 548, 187],
      [1.015, 0.178, 0.143, 0.09, 0, 512, 495, 148],
      [1.04, 0.184, 0.151, 0.075, 0, 512, 475, 146],
      [1.06, 0.177, 0.14, 0.065, 0, 512, 451, 142],
      [1.11, 0.184, 0.145, 0.042, 0, 512, 412, 141],
      [1.21, 0.206, 0.137, 0.003, 0, 512, 333, 173],
      [1.277, 0.218, 0.129, -0.017, 0, 512, 283, 170],
      [1.312, 0.165, 0.114, -0.03, 0, 512, 254, 126],
      [1.338, 0.085, 0.088, -0.044, 0, 512, 231, 82],
      [1.374, 0.081, 0.085, -0.049, 0, 512, 205, 74],
    ],
    rust,
    matte,
    0.8,
  );
  for (const s of sides) {
    tailored(
      b,
      [
        [1.016, 0.043, 0.066, -0.122, s * 0.278, 512 + s * 256, 495, 26],
        [1.046, 0.065, 0.08, -0.105, s * 0.278, 512 + s * 246, 464, 39],
        [1.101, 0.067, 0.077, -0.087, s * 0.26, 512 + s * 230, 418, 45],
        [1.13, 0.073, 0.078, -0.07, s * 0.255, 512 + s * 219, 401, 45],
        [1.154, 0.066, 0.077, -0.061, s * 0.242, 512 + s * 205, 379, 41],
        [1.216, 0.075, 0.082, -0.039, s * 0.219, 512 + s * 185, 334, 34],
        [1.267, 0.073, 0.079, -0.029, s * 0.19, 512 + s * 165, 304, 28],
        [1.299, 0.038, 0.054, -0.021, s * 0.173, 512 + s * 143, 290, 22],
      ],
      rust,
    );
    sleeve(b, [s * 0.277, 1.075, -0.106], [s * 0.325, 1.081, -0.391], 0.063, 0.044, rust, s * 199, 325);
    b.link([s * 0.321, 1.081, -0.36], [s * 0.327, 1.08, -0.405], 0.046, 0x773a28);
    b.oval(s * 0.329, 1.075, -0.446, 0.049, 0.049, 0.063, black, matte, 16);
    sleeve(b, [s * 0.123, 0.823, 0.114], [s * 0.223, 0.697, -0.246], 0.108, 0.088, 0x353437, s * 236, 713);
    tailored(
      b,
      [
        [0.315, 0.059, 0.069, -0.188, s * 0.241, 512 + s * 246, 944, 39],
        [0.359, 0.064, 0.074, -0.181, s * 0.24, 512 + s * 245, 909, 39],
        [0.38, 0.053, 0.068, -0.182, s * 0.239, 512 + s * 244, 875, 42],
        [0.536, 0.069, 0.088, -0.206, s * 0.233, 512 + s * 232, 777, 42],
        [0.649, 0.076, 0.085, -0.239, s * 0.224, 512 + s * 222, 686, 44],
        [0.709, 0.081, 0.084, -0.242, s * 0.217, 512 + s * 203, 618, 38],
        [0.751, 0.051, 0.046, -0.235, s * 0.199, 512 + s * 180, 603, 29],
      ],
      0x353437,
    );
    b.loft(
      [
        [0.245, 0.064, 0.146, -0.242, s * 0.231],
        [0.272, 0.067, 0.15, -0.242, s * 0.231],
      ],
      0xe3dfd7,
      matte,
      16,
      null,
      0.63,
    );
    b.loft(
      [
        [0.27, 0.067, 0.151, -0.24, s * 0.231],
        [0.31, 0.064, 0.14, -0.24, s * 0.231],
        [0.35, 0.058, 0.081, -0.18, s * 0.231],
      ],
      black,
      matte,
      16,
      null,
      0.58,
    );
  }
  b.oval(0, 0.843, 0.133, 0.187, 0.132, 0.174, 0x2a292f, matte, 24);
}

function helmet(b) {
  tailored(
    b,
    [
      [1.356, 0.09, 0.11, -0.079, 0, 512, 211, 83],
      [1.379, 0.114, 0.141, -0.085, 0, 512, 194, 94],
      [1.458, 0.13, 0.151, -0.094, 0, 512, 149, 105],
      [1.501, 0.132, 0.155, -0.098, 0, 512, 113, 104],
      [1.537, 0.126, 0.149, -0.101, 0, 512, 89, 97],
      [1.583, 0.106, 0.128, -0.106, 0, 512, 64, 80],
      [1.617, 0.076, 0.094, -0.107, 0, 512, 45, 54],
      [1.632, 0.044, 0.059, -0.109, 0, 512, 33, 30],
      [1.638, 0.016, 0.018, -0.109, 0, 512, 30, 13],
    ],
    0x171820,
    [0.21, 0.28, 0],
  );
  b.oval(0, 1.47, -0.173, 0.135, 0.095, 0.119, 0x263644, [0.1, 0.63, 0], 24);
  b.oval(0, 1.383, -0.188, 0.114, 0.048, 0.088, paint, enamel, 20);
  for (const s of sides) b.oval(0.131 * s, 1.47, -0.12, 0.008, 0.023, 0.019, chrome, steel);
}

function wheel() {
  const b = new Builder();
  // Build around Y, then rotate the completed axle onto X.
  const profile = [
    [-0.071, 0.154],
    [-0.069, 0.201],
    [-0.059, 0.229],
    [-0.038, 0.246],
    [-0.012, 0.254],
    [-0.004, 0.252],
    [0, 0.249],
    [0.004, 0.252],
    [0.012, 0.254],
    [0.038, 0.246],
    [0.059, 0.229],
    [0.069, 0.201],
    [0.071, 0.154],
  ];
  b.loft(
    profile.map(([y, r]) => [y, r, r]),
    0x17181b,
    matte,
    48,
  );
  for (const s of sides) {
    b.loft(
      [
        [s * 0.069 - 0.009, 0.154, 0.154],
        [s * 0.069 + 0.009, 0.154, 0.154],
      ],
      0x393e45,
      steel,
      36,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      b.link([0, s * 0.084, 0], [0.14 * Math.cos(a), s * 0.074, 0.14 * Math.sin(a)], 0.018, chrome, 0.01, steel);
    }
  }
  b.link([0, -0.098, 0], [0, 0.098, 0], 0.038, black, 0.038, steel);
  // Alternating chevron tread stands proud of the rubber just enough to catch highlights.
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    for (const s of sides) {
      const edge = (angle, y, d) => [d * Math.cos(angle), s * y, d * Math.sin(angle)];
      b.link(edge(a, 0.009, 0.252), edge(a + 0.106, 0.04, 0.244), 0.0035, 0x090b0c);
    }
  }
  return b.geometry().rotateZ(Math.PI / 2);
}

function frame(b) {
  // Lower floor, front fairing, instrument nacelle, seat and rear fender.
  b.box(0, 0.215, -0.061, 0.554, 0.069, 0.706, black);
  b.loft(
    [
      [0.18, 0.196, 0.061, -0.315],
      [0.348, 0.24, 0.072, -0.346],
      [0.504, 0.242, 0.154, -0.497],
      [0.603, 0.238, 0.213, -0.618],
      [0.822, 0.198, 0.155, -0.598],
      [1.013, 0.083, 0.083, -0.488],
    ],
    paint,
    enamel,
    24,
    null,
    0.69,
  );
  b.loft(
    [
      [0.441, 0.097, 0.169, -0.692],
      [0.478, 0.117, 0.227, -0.676],
      [0.542, 0.102, 0.126, -0.621],
    ],
    paint,
    enamel,
    20,
  );
  b.oval(0, 0.826, -0.714, 0.176, 0.094, 0.065, chrome, steel, 20);
  b.oval(0, 0.826, -0.726, 0.155, 0.082, 0.061, 0xe0f6ff, lamp, 20);
  b.oval(0, 1.053, -0.498, 0.21, 0.093, 0.125, paint, enamel, 20);
  b.link([-0.398, 1.068, -0.45], [0.398, 1.068, -0.45], 0.024, black);
  b.loft(
    [
      [0.198, 0.146, 0.159, 0.177],
      [0.446, 0.176, 0.275, 0.21],
      [0.594, 0.218, 0.395, 0.321],
      [0.738, 0.234, 0.405, 0.353],
      [0.789, 0.203, 0.368, 0.335],
    ],
    paint,
    enamel,
    24,
    null,
    0.69,
  );
  b.loft(
    [
      [0.735, 0.181, 0.37, 0.322],
      [0.79, 0.188, 0.395, 0.327],
      [0.815, 0.172, 0.34, 0.346],
    ],
    black,
    matte,
    24,
    null,
    0.72,
  );
  b.loft(
    [
      [0.343, 0.085, 0.03, 0.884],
      [0.395, 0.105, 0.029, 0.871],
      [0.69, 0.114, 0.084, 0.747],
    ],
    black,
    matte,
    18,
    null,
    0.61,
  );

  for (const s of sides) {
    b.link([s * 0.098, 0.25, -0.633], [s * 0.098, 0.666, -0.58], 0.029, chrome, 0.025, steel);
    b.link([s * 0.286, 1.069, -0.471], [s * 0.411, 1.244, -0.489], 0.011, chrome, 0.009, steel);
    b.oval(s * 0.413, 1.256, -0.488, 0.076, 0.049, 0.022, rubber, enamel, 16);
    tailored(
      b,
      [
        [1.22, 0.031, 0.006, -0.469, s * 0.405, 512 + s * 297, 338, 22],
        [1.243, 0.064, 0.008, -0.469, s * 0.412, 512 + s * 304, 320, 44],
        [1.273, 0.064, 0.007, -0.469, s * 0.416, 512 + s * 311, 294, 48],
        [1.291, 0.031, 0.004, -0.469, s * 0.421, 512 + s * 318, 277, 22],
      ],
      0x97adbc,
      [0.21, 0.48, 0],
      0.83,
    );
    b.link([s * 0.236, 0.614, -0.615], [s * 0.177, 0.85, -0.616], 0.016, 0xff8634, 0.011, enamel);
    b.link([s * 0.233, 0.745, 0.286], [s * 0.222, 0.674, 0.436], 0.008, chrome, 0.005, steel);
    b.link([s * 0.199, 0.797, 0.385], [s * 0.194, 0.786, 0.743], 0.014, chrome, 0.014, steel);
    const axleX = s * 0.118;
    b.link([axleX, 0.26, 0.614], [axleX, 0.662, 0.621], 0.027, chrome, 0.024, steel);
    b.link([axleX, 0.26, 0.614], [axleX, 0.297, 0.21], 0.052, black, 0.055, steel);
    const coil = (i) => [
      axleX + 0.032 * Math.sin((i * Math.PI) / 3),
      0.376 + i * 0.0047,
      0.62 + 0.032 * Math.cos((i * Math.PI) / 3),
    ];
    for (let i = 0; i < 48; i++) b.link(coil(i), coil(i + 1), 0.005, 0xc42320, 0.005, enamel);
  }
  b.oval(-0.17, 0.313, 0.467, 0.078, 0.105, 0.267, 0x35363c, steel, 18);
  b.link([0.172, 0.261, 0.151], [0.205, 0.373, 0.758], 0.052, black, 0.072, steel);
  b.link([0.205, 0.373, 0.758], [0.206, 0.379, 0.788], 0.047, chrome, 0.042, steel);
  b.link([0.206, 0.379, 0.788], [0.207, 0.38, 0.793], 0.035, rubber);
  // These separate UV regions preserve legibility without a floating decal.
  tailored(
    b,
    [
      [0.63, 0.163, 0.088, 0.707, 0, 512, 955, 151],
      [0.686, 0.214, 0.094, 0.727, 0, 512, 908, 184],
      [0.755, 0.185, 0.097, 0.718, 0, 512, 838, 165],
      [0.773, 0.164, 0.087, 0.698, 0, 512, 822, 153],
      [0.788, 0.138, 0.041, 0.662, 0, 512, 807, 121],
    ],
    0x462121,
    [0.27, 0.1, -1],
    0.58,
  );
  tailored(
    b,
    [
      [0.458, 0.119, 0.011, 0.916, 0, 512, 1167, 108],
      [0.596, 0.119, 0.011, 0.884, 0, 512, 1036, 108],
    ],
    0xf0eee1,
    matte,
    0.11,
  );
}

// The lid, webbing, reflective piping and screen print are all part of the
// sprung assembly. The logo stays legible at the small chase-camera size.
function carrier(b) {
  const green = 0x12534f,
    piping = 0x172629,
    reflective = [0.37, 0.08, 0.37];
  const ring = (y, w, h, d, color, finish = matte) =>
    b.loft(
      [
        [y - h / 2, w - 0.006, d - 0.006, 0.586],
        [y - h / 2 + 0.005, w, d, 0.586],
        [y + h / 2 - 0.005, w, d, 0.586],
        [y + h / 2, w - 0.006, d - 0.006, 0.586],
      ],
      color,
      finish,
      32,
      null,
      0.22,
    );
  ring(0.829, 0.24, 0.046, 0.208, black, steel);
  ring(0.995, 0.241, 0.306, 0.208, green);
  ring(0.874, 0.246, 0.042, 0.211, piping);
  ring(0.909, 0.246, 0.022, 0.211, 0xd3dcd6, reflective);
  ring(1.122, 0.248, 0.024, 0.214, piping);
  ring(1.151, 0.248, 0.04, 0.215, 0x196960);
  ring(1.174, 0.248, 0.013, 0.214, piping);
  ring(1.18, 0.233, 0.016, 0.197, green);
  for (const s of sides) {
    b.box(s * 0.183, 1.013, 0.795, 0.026, 0.23, 0.017, black);
    b.box(s * 0.183, 1.068, 0.808, 0.037, 0.052, 0.019, 0x383637);
    b.box(s * 0.183, 1.079, 0.821, 0.026, 0.012, 0.009, chrome, steel);
    b.box(s * 0.184, 1.19, 0.582, 0.027, 0.011, 0.366, black);
    b.link([s * 0.109, 1.202, 0.59], [s * 0.168, 1.186, 0.59], 0.011, black);
  }
  b.link([-0.11, 1.202, 0.59], [0.11, 1.202, 0.59], 0.013, black);
  // Slanted HR stencil, three orange slashes.
  function stripe(x, y, w, h, color = 0xffffff) {
    const base = b.positions.length / 3;
    for (const [u, v] of [
      [0, 0],
      [w, 0],
      [w, h],
      [0, h],
    ])
      b.vertex((x + u - 6 + (y + v - 2) * 0.22) * 0.024, 0.966 + (y + v) * 0.025, 0.798, color, reflective);
    b.indices.push(base, base + 1, base + 2, base + 2, base + 3, base);
  }
  for (let i = 0; i < 3; i++) stripe(i * 1.37, 0, 0.9, 4, 0xff6525);
  for (const x of [4.46, 6.84, 8.55]) stripe(x, 0, 1, 4);
  stripe(5.4, 1.62, 1.6, 0.83);
  stripe(9.4, 3.18, 2.12, 0.82);
  stripe(10.81, 1.79, 0.96, 1.82);
  stripe(9.46, 1.56, 1.74, 0.8);
  stripe(10.21, 0.72, 0.99, 1.05);
  stripe(10.8, 0, 1.01, 0.93);
}

export function makePlayer() {
  const group = new THREE.Group(),
    rig = new THREE.Group(),
    brake = { value: 0 };
  const material = courierMaterial(brake);
  const scooter = new Builder(),
    courier = new Builder();
  frame(scooter);
  carrier(scooter);
  jacket(courier);
  helmet(courier);
  const chassis = new THREE.Mesh(scooter.geometry(), material);
  const rider = new THREE.Mesh(courier.geometry(), material);
  const tyre = wheel(),
    front = new THREE.Mesh(tyre, material),
    rear = new THREE.Mesh(tyre, material);
  front.position.set(0, 0.254, -0.633);
  rear.position.set(0, 0.254, 0.614);
  front.rotation.order = 'YXZ';
  group.name = 'HR · 外送速克達';
  rig.add(chassis, rider, front, rear);
  group.add(rig);
  Object.assign(group.userData, { rig, chassis, rider, front, rear, brake, lastTime: 0, lastSpeed: 0 });
  return group;
}

export function animatePlayer(group, { speed = 0, steer = 0, time = 0, lean = 0, braking = false }) {
  const data = group.userData;
  const { rig, chassis, rider, front, rear, brake, lastTime, lastSpeed } = data;
  const dt = Math.max(0, time - lastTime);
  if (time < lastTime) {
    brake.value = 0;
    front.rotation.x = rear.rotation.x = 0;
  }
  if (dt > 0) {
    const slowing = braking || (lastSpeed - speed) / dt > 3;
    brake.value = THREE.MathUtils.damp(brake.value, slowing ? 1 : 0, slowing ? 24 : 10, dt);
    front.rotation.x = rear.rotation.x =
      (rear.rotation.x - ((speed + lastSpeed) * dt) / (2 * 0.254)) % (2 * Math.PI);
  }
  data.lastTime = time;
  data.lastSpeed = speed;
  // Lean about the tyre contact, with limited steering lock at speed.
  rig.rotation.z = lean;
  rig.position.y = 0.035 - 0.014 * Math.abs(lean);
  front.rotation.y = -steer * (0.35 / (1 + Math.abs(speed) * 0.17));
  const moving = Math.min(1, Math.abs(speed) / 5);
  chassis.position.y = 0.004 * Math.sin(13 * time) * moving - 0.009 * brake.value;
  rider.position.y = chassis.position.y + 0.003 * Math.sin(9 * time) * moving;
  rider.rotation.x = -0.025 * moving - 0.03 * brake.value;
  rider.rotation.z = -steer * 0.019;
}
