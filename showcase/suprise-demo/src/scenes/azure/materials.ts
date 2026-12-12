import * as T from 'three';
import { assetUrl } from '../../shared/assets';

export async function loadPalette() {
  const loader = new T.TextureLoader();
  async function texture(scope: Parameters<typeof assetUrl>[0], name: string, linear = false) {
    const t = await loader.loadAsync(assetUrl(scope, name));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    if (!linear) t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  const [blocks, normal, worn, sky, water, cliff] = await Promise.all([
    texture('aerie', 'limestone.jpg'), texture('shared', 'concrete-normal.jpg', true),
    texture('shared', 'concrete-roughness.jpg', true), texture('aurelia', 'sky.jpg'),
    texture('shared', 'water-normal.jpg',true),texture('aurelia','cliff.jpg'),
  ]);
  const stone = (color: number, strength = .24) => new T.MeshStandardMaterial({
    color, map: blocks, roughness: .87, normalMap: normal, normalScale: new T.Vector2(strength,strength),
  });
  const alloy = (color: number, metalness: number, roughness: number, grain = .11) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, normalMap: normal,
      normalScale: new T.Vector2(grain,grain), roughnessMap: worn });
  return {
    sky, water, cliff,
    stone: stone(0xe8e1d8), light: stone(0xfff8ed,.19), trim: stone(0xf1d8c1,.15),
    wall: stone(0xaeaaa5), dark: stone(0x665e57), shadow: new T.MeshStandardMaterial({color:0x19191d}),
    roof: alloy(0x345865,.64,.88,.18), slate: alloy(0x446a77,.59,.88),
    gold: alloy(0xf7ba63,.79,.67), bronze: alloy(0x886248,.76,.72),
    glass: alloy(0x172438,.45,.51,.022),
  };
}
export type Palette = Awaited<ReturnType<typeof loadPalette>>;
