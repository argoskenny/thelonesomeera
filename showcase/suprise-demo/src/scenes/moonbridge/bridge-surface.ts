import * as T from 'three';

export const nearEdge = 32;
export const farEdge = -118;
export const deckWidth = 10.7;
export const lampStations = [-5, -20, -35, -50, -65, -80, -95, -110];

export function surfaceTexture(loader: T.TextureLoader, path: string, color = true) {
  const tex = loader.load(new URL('../assets/' + path, document.baseURI).href);
  if (color) tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Irradiance atlas in deck coordinates. Warm downlights and violet flood spill
 * are kept separate from the close-range, tiled asphalt aggregate and normals. */
function pavementLight() {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 1536;
  const ctx = c.getContext('2d')!;
  const frame = ctx.createImageData(c.width, c.height);
  for (let row = 0; row < c.height; row++) {
    const z = farEdge + (nearEdge - farEdge) * row / (c.height - 1);
    for (let col = 0; col < c.width; col++) {
      const x = deckWidth * (col / (c.width - 1) - .5);
      const i = (row * c.width + col) * 4;
      let r = .015, g = .013, b = .029;
      for (const side of [-1, 1]) {
        const distance = 5.12 - side * x;
        // The low fixtures alternate along opposite sides of the walkway.
        const stagger = side > 0 ? 0 : 8.2;
        const along = ((z - 14.3 - stagger + 160) % 16 + 24) % 16 - 8;
        const warm = Math.exp(-((distance - .98) ** 2) / 9.5 - along ** 2 / 3.2);
        const sideCast = (Math.cos((z + distance * .33) * 34) * .5 + .5) ** 8;
        const shadow = 1 - sideCast * .30 * Math.exp(-distance / 1.8);
        const white = Math.exp(-((distance - 1.35) ** 2) / 7.5 - (along - 6.2) ** 2 / 10);
        const lavender = Math.exp(-((distance - 1.7) ** 2) / 13 - (along + 5.1) ** 2 / 10);
        r += 1.14 * warm * shadow + .24 * white + .15 * lavender;
        g += .62 * warm * shadow + .22 * white + .062 * lavender;
        b += .145 * warm * shadow + .16 * white + .34 * lavender;
      }
      frame.data[i] = Math.min(255, r * 255);
      frame.data[i + 1] = Math.min(255, g * 255);
      frame.data[i + 2] = Math.min(255, b * 255);
      frame.data[i + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.channel = 1;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

export function buildPavement(root: T.Object3D, loader: T.TextureLoader) {
  const map = surfaceTexture(loader, 'moonbridge/deck-surface.webp');
  const light = pavementLight();
  const road = new T.MeshStandardMaterial({
    color: 0x989098, map, bumpMap: map, bumpScale: .014,
    roughness: .82, lightMap: light, lightMapIntensity: 18
  });
  // Map z directly to atlas rows so that the pools coincide with each fixture.
  const coords = [-deckWidth/2,0,farEdge, deckWidth/2,0,farEdge,
    -deckWidth/2,0,nearEdge, deckWidth/2,0,nearEdge];
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute([0,0, 3.6,0, 0,50, 3.6,50], 2));
  geom.setAttribute('uv1', new T.Float32BufferAttribute([0,0, 1,0, 0,1, 1,1], 2));
  geom.setIndex([0,2,1,1,2,3]);
  geom.computeVertexNormals();
  const mesh = new T.Mesh(geom, road);
  mesh.receiveShadow = true;
  root.add(mesh);

  const paint = new T.MeshStandardMaterial({
    color: 0xdbd6c9, roughness: .93, map, lightMap: light, lightMapIntensity: 11.5
  });
  const positions: number[] = [], uvs: number[] = [], atlas: number[] = [], idx: number[] = [];
  function line(x1: number, z1: number, x2: number, z2: number, width: number) {
    const d = Math.hypot(x2 - x1, z2 - z1), ox = (z2 - z1) * width / (2*d), oz = (x1 - x2) * width / (2*d);
    const start = positions.length / 3;
    for (const [x, z] of [[x1-ox,z1-oz],[x1+ox,z1+oz],[x2-ox,z2-oz],[x2+ox,z2+oz]]) {
      positions.push(x, .007, z);
      uvs.push(x / 2, z / 2);
      atlas.push(x / deckWidth + .5, (z - farEdge)/(nearEdge - farEdge));
    }
    idx.push(start,start+2,start+1,start+1,start+2,start+3);
  }
  // The divider splits around the anchorage island beneath the suspended span.
  line(0, nearEdge, 0, 1.8, .085);
  for (const sign of [-1,1]) {
    line(0, 1.8, sign*1.18, -8.5, .083);
    line(sign*1.18, -8.5, sign*1.18, -16, .083);
    line(sign*1.18, -16, 0, -27.5, .083);
  }
  line(0, -27.5, 0, farEdge, .082);
  // Winding can differ when lines run the other way.
  paint.side = T.DoubleSide;
  const marks = new T.BufferGeometry();
  marks.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  marks.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  marks.setAttribute('uv1', new T.Float32BufferAttribute(atlas, 2));
  marks.setIndex(idx);
  marks.computeVertexNormals();
  root.add(new T.Mesh(marks, paint));
}
