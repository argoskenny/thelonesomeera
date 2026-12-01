import * as THREE from 'three';

// A loose twelve-exposure leader floats off the city only in the globe view.
// Build both emulsions into one batch, with genuine cut-out sprocket holes.
export function orbitFilm(radius) {
  const group = new THREE.Group();
  const positions = [],
    colors = [];
  const color = new THREE.Color();
  const center = new THREE.Vector3();
  const axis = new THREE.Vector3(-0.29, 0.83, 0.64).normalize();
  const first = new THREE.Vector3(1, 0, 0).addScaledVector(axis, axis.x * -1).normalize();
  const next = new THREE.Vector3().crossVectors(axis, first).normalize();
  function position(t, v) {
    const a = (t * Math.PI) / 180;
    const rad = radius + 6.2 + 0.82 * Math.sin(a * 2 - 0.8);
    const y = 0.63 * Math.sin(a * 3 + 0.3);
    center
      .copy(first)
      .multiplyScalar(Math.cos(a) * rad)
      .addScaledVector(next, Math.sin(a) * rad);
    return center.clone().addScaledVector(axis, y + v * (1.55 + 0.11 * Math.sin(a * 4)));
  }
  function band(a, b, v0, v1, tint) {
    const p = position(a, v0),
      q = position(b, v0),
      r = position(b, v1),
      s = position(a, v1);
    color.set(tint);
    for (const point of [p, q, r, p, r, s]) {
      positions.push(point.x, point.y, point.z);
      colors.push(color.r, color.g, color.b);
    }
  }
  // The open leader curls around the lower hemisphere, leaving the city
  // skyline clear. Its two loose ends can be discovered by orbiting.
  for (let i = 0; i < 98; i++) {
    const a = -154 + i * 3.22,
      b = a + 3.22;
    const warm = i % 9 === 0 ? '#f4bc70' : '#db995d';
    band(a, b, -0.47, -0.435, warm);
    band(a, b, 0.435, 0.47, '#f7ca82');
    band(a, b, -0.34, 0.34, i % 5 === 0 ? '#b17a4a' : '#c38d55');
    band(a + 0.11, a + 1.02, -0.338, 0.338, '#8d6750');
    band(a + 1.08, a + 2.98, -0.31, 0.31, i % 2 ? '#aa7852' : '#b78b5d');
    for (const off of [0, 1.65]) {
      band(a + off, a + off + 0.8, -0.435, -0.34, warm);
      band(a + off, a + off + 0.8, 0.34, 0.435, '#e9b875');
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  group.add(mesh);
  return group;
}
