import * as THREE from 'three';
import { loadPhoto } from './photos.js';

// Camera-calibrated relief for the chase view. Each pair locates a landmark
// in the portrait (pixels from top) and behind the axle midpoint (metres).
const backProfile = [
  [0, -0.105],
  [117, 0.063],
  [224, 0.03], // helmet
  [386, 0.17],
  [596, 0.23],
  [684, 0.33], // jacket and hips
  [795, 0.72],
  [867, 0.81],
  [1160, 0.83],
  [1536, 0.68], // seat, lamp and fender
];
const { smoothstep, lerp } = THREE.MathUtils;
function riderGeometry() {
  const body = new THREE.PlaneGeometry(1, 1, 64, 96);
  const points = body.attributes.position;
  const pitch = 0.151;
  const sin = Math.sin(pitch),
    cos = Math.cos(pitch);
  const elevation = (y, z) => Math.tan(Math.atan2(y - 3.1, 5.4 - z) + pitch);
  const bottom = elevation(0.027, 0.6),
    top = elevation(1.625, -0.1);
  for (let i = 0; i < points.count; i++) {
    const u = (i % 65) * 16 - 512;
    const row = Math.floor(i / 65) * 16;
    const j = Math.max(
      1,
      backProfile.findIndex(([y]) => y >= row),
    );
    const [y0, z0] = backProfile[j - 1],
      [y1, z1] = backProfile[j];
    // Shoulders, handlebars and knees recede on either side of the seat.
    const shoulder = smoothstep(Math.abs(u), 65, 330);
    const reach = 0.2 + smoothstep(row, 560, 955) * 0.34;
    const z =
      lerp(z0, z1, (row - y0) / (y1 - y0)) - shoulder * reach * (1 - smoothstep(row, 1000, 1280));
    const dy = lerp(bottom, top, (1521 - row) / 1491);
    const depth = (5.4 - z) / (cos + dy * sin);
    points.setXYZ(i, (u * depth * (top - bottom)) / 1491, 3.1 + (cos * dy - sin) * depth, z);
  }
  // Leave the rear wheel well open for a separate rotating tyre.
  const indices = [];
  for (let i = 0; i < body.index.count; i += 6) {
    const col = (i / 6) % 64,
      row = Math.floor(i / 384);
    if (row >= 86 || (row >= 82 && col >= 27 && col < 37)) continue;
    for (let j = 0; j < 6; j++) indices.push(body.index.getX(i + j));
  }
  body.setIndex(indices);
  return body;
}

function tyreGeometry() {
  const rubber = new THREE.LatheGeometry(
    [
      [0.12, -0.067],
      [0.215, -0.083],
      [0.237, -0.074],
      [0.249, -0.045],
      [0.254, -0.004],
      [0.25, 0],
      [0.254, 0.004],
      [0.249, 0.045],
      [0.237, 0.074],
      [0.215, 0.083],
      [0.12, 0.067],
    ].map(([r, x]) => new THREE.Vector2(r, x)),
    64,
  );
  rubber.rotateZ(Math.PI / 2);
  const colors = [],
    tint = new THREE.Color();
  for (let i = 0; i < rubber.attributes.position.count; i++) {
    const x = Math.abs(rubber.attributes.position.getX(i));
    const phase = 2 * Math.PI * rubber.attributes.uv.getX(i);
    const wear = 0.98 + 0.055 * Math.cos(5 * phase + 16 * x);
    tint.set(x < 0.001 || x > 0.075 ? 0x0c0d0e : 0x292728).multiplyScalar(wear);
    colors.push(tint.r, tint.g, tint.b);
  }
  rubber.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return rubber;
}

const light = {
  morning: [1.04, 0.98, 0.91],
  rush: [0.97, 1.0, 1.04],
  night: [0.48, 0.51, 0.69],
  rain: [0.66, 0.75, 0.84],
  hell: [1.08, 0.79, 0.63],
  gridlock: [0.79, 0.69, 0.68],
};

export function createRider() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    riderGeometry(),
    new THREE.MeshBasicMaterial({
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    }),
  );
  const tyre = new THREE.Mesh(
    tyreGeometry(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  tyre.position.set(0, 0.27, 0.52);
  const brake = { value: 0 };
  body.material.onBeforeCompile = (shader) => {
    shader.uniforms.riderBrake = brake;
    shader.fragmentShader =
      'uniform float riderBrake;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
       vec2 d = (vMapUv - vec2(0.5, 0.435)) * vec2(7.0, 13.0);
       float lamp = (1.0 - smoothstep(0.6, 1.0, dot(d, d))) * smoothstep(0.12, 0.5, diffuseColor.r);
       diffuseColor.rgb += lamp * (vec3(0.2, 0.028, 0.01) + vec3(1.1, 0.36, 0.12) * riderBrake);`,
      );
  };
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.56),
    new THREE.ShaderMaterial({
      uniforms: { intensity: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader: `varying vec2 vUv;
      uniform float intensity;
      void main() {
        vec2 d = vUv - 0.5;
        float light = exp(-24.0 * dot(d, d));
        gl_FragColor = vec4(1.0, 0.105, 0.015, light * intensity);
      }`,
    }),
  );
  halo.position.set(0, 0.928, 0.84);
  halo.renderOrder = 4;
  body.add(halo);
  group.add(body, tyre);
  body.visible = tyre.visible = false;
  const texture = loadPhoto('rider', () => {
    body.visible = tyre.visible = true;
  });
  body.material.map = texture;

  let lastTime = -1,
    lastSpeed = 0,
    lastPlayer;
  function update(player, theme, time, camera, reducedMotion) {
    const { speed = 0, lean = 0, z = 0 } = player;
    const fresh = lastPlayer !== player || time < lastTime;
    const dt = fresh ? 0 : time - lastTime;
    if (fresh) brake.value = 0;
    if (dt > 0) {
      const slowing = player.brakeTime > 0 || (lastSpeed - speed) / dt > 2.6;
      brake.value = THREE.MathUtils.damp(brake.value, slowing ? 1 : 0, slowing ? 30 : 12, dt);
    }
    lastPlayer = player;
    lastSpeed = speed;
    lastTime = time;

    // Keep the tyre planted while the sprung body follows the road.
    const yaw = Math.atan2(camera.position.x - group.position.x, camera.position.z);
    const bank = reducedMotion ? 0.11 : camera.aspect < 0.95 ? 0.165 : 0.235;
    group.rotation.set(0, yaw * 0.72 - lean * 0.075, -lean * bank, 'YXZ');
    tyre.rotation.x = -z / 0.254;
    body.position.y = reducedMotion ? 0 : 0.004 * Math.sin(z * 2.2) + 0.003 * Math.sin(z * 4.1);
    body.rotation.x = reducedMotion ? 0 : -brake.value * 0.045;
    const dusk = theme === 'night' || theme === 'rain';
    const pool = reducedMotion ? 1 : 1 + (dusk ? 0.18 : 0.06) * Math.sin((z * Math.PI) / 12);
    body.material.color.setRGB(...(light[theme] || light.rush)).multiplyScalar(pool);
    halo.material.uniforms.intensity.value = (dusk ? 0.3 : 0.09) + 0.55 * brake.value;
  }
  function dispose() {
    for (const mesh of [body, tyre, halo]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    texture.dispose();
  }
  return { group, update, dispose };
}
