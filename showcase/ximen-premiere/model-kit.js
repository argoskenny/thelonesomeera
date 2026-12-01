import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const unitScale = new THREE.Vector3(1, 1, 1);
const temp = new THREE.Object3D();

// Group repeated city parts by geometry and illumination, keeping the draw
// count independent of the number of windows, roof tiles and street lamps.
export function createModelKit(group, art) {
  const geometries = {
    box: new THREE.BoxGeometry(),
    round: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    oct: new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, Math.PI / 8),
    orb: new THREE.IcosahedronGeometry(0.5, 0),
    ball: new THREE.SphereGeometry(0.5, 8, 6),
    cone: new THREE.ConeGeometry(0.5, 1, 8, 1, false, Math.PI / 8),
    wedge: new THREE.ConeGeometry(0.5, 1, 4, 1, false, Math.PI / 4),
    pyramid: new THREE.ConeGeometry(0.5, 1, 4),
    dome: new THREE.SphereGeometry(0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const solids = new Map();
  const surface = { pos: [], uv: [] };
  const roads = { pos: [], col: [] };
  const pigment = new THREE.Color();
  const solidMat = new THREE.MeshLambertMaterial({ flatShading: true });
  const lightMat = new THREE.MeshBasicMaterial();
  const printedMat = new THREE.MeshLambertMaterial({
    map: art.map,
    emissiveMap: art.map,
    emissive: '#ffffff',
    emissiveIntensity: 0.13,
  });

  function transform(parent, x = 0, y = 0, z = 0, theta = 0) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, theta, 0);
    temp.scale.set(1, 1, 1);
    temp.updateMatrix();
    return new THREE.Matrix4().multiplyMatrices(parent, temp.matrix);
  }
  function part(frame, shape, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, lit = false) {
    const key = shape + (lit ? 'lit' : '');
    if (!solids.has(key)) solids.set(key, { shape, lit, matrices: [], colors: [] });
    temp.position.set(x, y, z);
    temp.rotation.set(rx, ry, rz, 'YXZ');
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    const bin = solids.get(key);
    bin.matrices.push(new THREE.Matrix4().multiplyMatrices(frame, temp.matrix));
    bin.colors.push(color);
  }
  function box(f, c, x, y, z, w, h, d, ...rot) {
    part(f, 'box', c, x, y, z, w, h, d, ...rot);
  }
  function pole(f, c, a, b, diameter) {
    const start = new THREE.Vector3(...a);
    const v = new THREE.Vector3(...b).sub(start);
    const len = v.length();
    if (len < 0.001) return;
    const q = new THREE.Quaternion().setFromUnitVectors(up, v.normalize());
    const segment = new THREE.Matrix4().compose(start.addScaledVector(v, len * 0.5), q, unitScale);
    part(new THREE.Matrix4().multiplyMatrices(f, segment), 'round', c, 0, 0, 0, diameter, len, diameter);
  }
  function print(f, name, x, y, z, w, h, ry = 0, rx = 0) {
    temp.rotation.set(rx, ry, 0, 'YXZ');
    temp.position.set(x, y, z);
    temp.scale.set(w, h, 1);
    temp.updateMatrix();
    const m = new THREE.Matrix4().multiplyMatrices(f, temp.matrix);
    const [u0, v0, u1, v1] = art.uv(name);
    for (const [px, py, u, v] of [
      [-0.5, -0.5, u0, v0],
      [0.5, -0.5, u1, v0],
      [0.5, 0.5, u1, v1],
      [-0.5, -0.5, u0, v0],
      [0.5, 0.5, u1, v1],
      [-0.5, 0.5, u0, v1],
    ]) {
      const point = new THREE.Vector3(px, py, 0).applyMatrix4(m);
      surface.pos.push(point.x, point.y, point.z);
      surface.uv.push(u, v);
    }
  }
  function quad(a, b, c, d, col) {
    pigment.set(col);
    for (const p of [a, b, c, a, c, d]) {
      roads.pos.push(p.x, p.y, p.z);
      roads.col.push(pigment.r, pigment.g, pigment.b);
    }
  }
  function seal() {
    for (const { shape, lit, matrices, colors } of solids.values()) {
      const mesh = new THREE.InstancedMesh(geometries[shape], lit ? lightMat : solidMat, matrices.length);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, pigment.set(colors[i]));
      });
      mesh.computeBoundingSphere();
      group.add(mesh);
    }
    function buffer(data, material, secondaryName, arr, size) {
      if (!data.pos.length) return;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
      geometry.setAttribute(secondaryName, new THREE.Float32BufferAttribute(arr, size));
      geometry.computeVertexNormals();
      group.add(new THREE.Mesh(geometry, material));
    }
    buffer(surface, printedMat, 'uv', surface.uv, 2);
    buffer(
      roads,
      new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      'color',
      roads.col,
      3
    );
  }
  function setTime(t) {
    printedMat.emissiveIntensity = t === 'night' ? 0.87 : t === 'dusk' ? 0.36 : 0.12;
    lightMat.color.setScalar(t === 'day' ? 0.62 : t === 'dusk' ? 0.83 : 1.12);
  }
  return { part, box, transform, pole, print, quad, seal, setTime };
}

export function worldFrame(normal, facingSouthAngle = 0) {
  const east = new THREE.Vector3(normal.z, 0, -normal.x).normalize();
  const south = new THREE.Vector3().crossVectors(east, normal).normalize();
  const m = new THREE.Matrix4().makeBasis(east, normal, south);
  m.multiply(new THREE.Matrix4().makeRotationY(facingSouthAngle));
  return m;
}
