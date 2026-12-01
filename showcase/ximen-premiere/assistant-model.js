import * as THREE from 'three';

export function projectionAssistant() {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const materials = new Map();
  const round = new THREE.SphereGeometry(1, 12, 9);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 12);
  function part(parent, geometry, color, x, y, z, sx, sy, sz) {
    if (!materials.has(color))
      materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }

  // The character faces local +Z. A cap, silk kerchief and an actual film
  // canister on the satchel make the player legible even from behind.
  const navy = '#284751',
    plum = '#764643',
    gold = '#f0b155',
    skin = '#e5a881';
  const joint = (parent, x, y, z) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    return pivot;
  };
  const legs = [],
    arms = [];
  for (const side of [-1, 1]) {
    const leg = joint(body, side * 0.13, 0.63, 0);
    part(leg, cylinder, navy, 0, -0.23, 0, 0.097, 0.45, 0.1);
    part(leg, round, '#493933', 0, -0.47, 0.055, 0.115, 0.115, 0.18);
    legs.push(leg);
    const arm = joint(body, side * 0.255, 0.98, 0);
    arm.rotation.z = side * 0.09;
    part(arm, round, plum, 0, -0.15, 0, 0.102, 0.21, 0.108);
    part(arm, round, skin, 0, -0.33, 0.01, 0.078, 0.1, 0.076);
    arms.push(arm);
  }
  part(body, round, plum, 0, 0.83, 0, 0.285, 0.36, 0.19);
  part(body, round, '#d78b66', 0, 1.14, 0, 0.1, 0.1, 0.09);
  part(body, round, skin, 0, 1.32, 0.015, 0.24, 0.26, 0.205);
  part(body, round, '#453a3a', 0, 1.36, -0.045, 0.244, 0.24, 0.187);
  part(body, round, '#e7ac7e', 0, 1.3, 0.207, 0.044, 0.048, 0.042);
  for (const s of [-1, 1]) {
    part(body, round, skin, s * 0.228, 1.3, 0.018, 0.05, 0.07, 0.045);
    part(body, round, '#342f35', s * 0.088, 1.348, 0.202, 0.018, 0.025, 0.011);
  }
  const hat = part(body, round, gold, -0.017, 1.527, -0.012, 0.267, 0.14, 0.227);
  hat.rotation.z = -0.1;
  part(body, round, '#bf793d', 0.007, 1.489, 0.165, 0.2, 0.031, 0.15);
  part(body, round, '#56a99d', 0, 1.1, 0, 0.167, 0.066, 0.156);
  const scarf = part(body, box, '#76c0ac', 0.157, 0.996, -0.19, 0.082, 0.246, 0.036);
  scarf.rotation.z = 0.3;
  for (const side of [-1, 1]) {
    const strap = part(body, box, '#d4a879', 0, 0.87, side * 0.182, 0.065, 0.58, 0.03);
    strap.rotation.z = -0.66;
  }
  part(body, box, '#a9774f', -0.205, 0.655, -0.17, 0.235, 0.235, 0.125);
  const can = part(body, cylinder, '#d5cab1', -0.205, 0.66, -0.249, 0.088, 0.035, 0.088);
  can.rotation.x = Math.PI / 2;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.43, 24),
    new THREE.MeshBasicMaterial({ color: 0x363141, transparent: true, opacity: 0.3, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  let phase = 0;
  return {
    group,
    animate(dt, speed, steady) {
      phase += dt * Math.min(13, speed * 2.2);
      const stride = Math.min(speed / 4, 1);
      const swing = Math.sin(phase) * stride * 0.63;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing * 0.68;
      arms[1].rotation.x = swing * 0.68;
      body.position.y = steady ? 0 : Math.abs(Math.cos(phase)) * stride * 0.037;
      scarf.rotation.x = -stride * (0.45 + 0.1 * Math.cos(phase));
    },
  };
}
