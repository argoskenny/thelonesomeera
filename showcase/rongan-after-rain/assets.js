import * as THREE from 'three';

const materialFiles = [
  ['masonry', 'masonry'],
  ['food', 'food'],
  ['fixtures', 'fixtures'],
  ['menuA', 'menu-a'],
  ['menuB', 'menu-b'],
  ['menuC', 'menu-c'],
  ['steel', 'steel'],
  ['wood', 'wood'],
  ['asphalt', 'asphalt'],
  ['asphaltNormal', 'asphalt-normal'],
  ['asphaltRoughness', 'asphalt-roughness'],
];

export async function loadAssets(onProgress = () => {}) {
  const loader = new THREE.TextureLoader();
  const base = import.meta.env.BASE_URL + 'materials/';
  let loaded = 0;
  onProgress(0);
  const entries = await Promise.all(materialFiles.map(async ([key, filename]) => {
    const texture = await loader.loadAsync(base + filename + '.webp');
    texture.name = filename;
    texture.colorSpace = key === 'asphaltNormal' || key === 'asphaltRoughness'
      ? THREE.NoColorSpace
      : THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    if (key.startsWith('asphalt') || key === 'steel' || key === 'wood') {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
    }
    onProgress(++loaded / materialFiles.length);
    return [key, texture];
  }));
  return Object.fromEntries(entries);
}
