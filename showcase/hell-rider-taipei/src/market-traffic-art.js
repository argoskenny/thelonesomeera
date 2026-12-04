import * as THREE from 'three';
import { VoxelMesh, vehicleMaterial } from './vehicles.js';

function crate(model, type, x, y, z, size = 1) {
  const box = (dx, dy, dz, w, h, d, color) =>
    model.box(x + dx * size, y + dy * size, z + dz * size, w * size, h * size, d * size, color);
  if (type === 'yongji') {
    box(0, 0.15, 0, 0.58, 0.28, 0.51, 0x436b50);
    for (const sign of [-1, 1]) {
      box(0, 0.3, sign * 0.24, 0.61, 0.085, 0.065, 0x75974f);
      for (let i = -1; i <= 1; i++) box(i * 0.21, 0.2, sign * 0.25, 0.044, 0.18, 0.032, 0xa9b55c);
      box(sign * 0.28, 0.3, 0, 0.055, 0.08, 0.53, 0x79994e);
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        box(i * 0.17, 0.345, j * 0.135, 0.135, 0.13, 0.13, j % 2 ? 0xce944b : 0xb4b650);
  } else if (type === 'yongchun') {
    box(0, 0.17, 0, 0.65, 0.32, 0.47, 0xd2dacb);
    box(0, 0.346, 0, 0.69, 0.08, 0.51, 0xe8e8d6);
    for (const sign of [-1, 1]) box(sign * 0.21, 0.351, 0, 0.048, 0.09, 0.52, 0x4785a0);
  } else {
    box(0, 0.18, 0, 0.59, 0.35, 0.48, 0xbd8a56);
    box(0, 0.365, 0, 0.09, 0.032, 0.49, 0xe4c798);
    box(-0.14, 0.21, 0.245, 0.15, 0.09, 0.012, 0xf0dab0);
  }
}
function mesh(parent, name, build) {
  const recipe = new VoxelMesh();
  build(recipe);
  const obj = new THREE.Mesh(recipe.geometry(), vehicleMaterial);
  obj.name = name;
  obj.castShadow = true;
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}
export function createMarketArt(parent, plots) {
  const pieces = plots.map((p) => {
    const s = p.site,
      root = new THREE.Group();
    root.name = s.name + '裝卸口';
    parent.add(root);
    const pile = mesh(root, s.cargo + '棧板', (m) => {
      for (const side of [-1, 1]) m.box(side * 0.29, 0.1, 0, 0.16, 0.12, 0.94, 0x795e47);
      for (let i = -1; i <= 1; i++) m.box(0, 0.19, i * 0.29, 0.85, 0.095, 0.18, 0xb69565);
      crate(m, s.id, 0, 0.25, -0.19);
      crate(m, s.id, 0.03, 0.25, 0.25, 0.78);
      crate(m, s.id, -0.04, 0.63, -0.18, 0.8);
    });
    pile.position.set(p.stack.x, 0.09, p.stack.z);
    pile.rotation.y = -p.stack.heading;
    const cart = mesh(root, s.name + '手推車', (m) => {
      m.box(0, 0.21, 0, 0.64, 0.12, 0.88, 0x6c9088);
      for (const side of [-1, 1]) {
        for (const z of [-0.3, 0.29]) m.wheel(side * 0.255, z, 0.1, 0.068, false, 0.11);
        m.box(side * 0.26, 0.55, 0.34, 0.045, 0.69, 0.045, 0x9faea6);
      }
      m.box(0, 0.91, 0.34, 0.56, 0.065, 0.065, 0x526760);
    });
    const load = mesh(cart, s.cargo + '推車載貨', (m) => {
      crate(m, s.id, 0, 0.283, -0.06, 0.88);
      crate(m, s.id, 0, 0.61, -0.08, 0.67);
    });
    return { cart, load };
  });
  return (updated) => {
    for (const [i, p] of updated.entries()) {
      const art = pieces[i];
      art.cart.position.set(p.cart.x, 0.065, p.cart.z);
      art.cart.rotation.y = -p.cart.heading;
      art.load.visible = p.cart.loaded;
    }
  };
}
