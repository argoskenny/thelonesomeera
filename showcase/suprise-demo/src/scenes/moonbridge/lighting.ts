import * as THREE from 'three';

// A night-specific reflection map retains the narrow glints along the brushed handrail.
export function lightBridge(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const width = 384, height = 192;
  const radiance = new Float32Array(width * height * 4);
  const lamps = [
    [-2.6, .09, 1.0, .65, .29], [-1.75, .14, .73, .62, 1.1],
    [-.82, .08, 1.65, 1.36, .85], [.28, .15, .99, .96, 1.5],
    [1.15, .10, .95, .72, .32], [1.64, .19, .82, .61, 1.34],
    [2.35, .12, .70, .84, 1.1], [3.0, .16, .94, .75, .52],
  ];
  for (let y = 0; y < height; y++) {
    const elevation = Math.PI * ((y + .5) / height - .5);
    const horizon = Math.exp(-Math.abs(elevation) * 8);
    for (let x = 0; x < width; x++) {
      const azimuth = 2 * Math.PI * ((x + .5) / width - .5);
      const index = (y * width + x) * 4;
      radiance[index] = .023 + horizon * .08;
      radiance[index + 1] = .032 + horizon * .095;
      radiance[index + 2] = .069 + horizon * .127;
      for (const [bearing, angle, red, green, blue] of lamps) {
        const delta = Math.atan2(Math.sin(azimuth - bearing), Math.cos(azimuth - bearing));
        const strength = 12 * Math.exp(-Math.pow(delta / .047, 2) - Math.pow((elevation - angle) / .068, 2));
        radiance[index] += strength * red;
        radiance[index + 1] += strength * green;
        radiance[index + 2] += strength * blue;
      }
      radiance[index + 3] = 1;
    }
  }
  const source = new THREE.DataTexture(radiance, width, height, THREE.RGBAFormat, THREE.FloatType);
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const reflection = generator.fromEquirectangular(source);
  scene.environment = reflection.texture;
  scene.environmentIntensity = .75;
  generator.dispose();
  source.dispose();

  scene.add(new THREE.HemisphereLight(0xb7c8ee, 0x665870, .84));
  const key = new THREE.DirectionalLight(0xe5d7c4, 1.06);
  key.position.set(22, 33, 26);
  scene.add(key);

  const approachLamp = new THREE.SpotLight(0xffdeb1, 112, 19, .86, .8, 2);
  approachLamp.position.set(4.85, 3.6, 11.6);
  approachLamp.target.position.set(-1.7, .05, 14.3);
  approachLamp.castShadow = true;
  approachLamp.shadow.mapSize.setScalar(512);
  approachLamp.shadow.normalBias = .016;
  approachLamp.shadow.bias = -.00025;
  scene.add(approachLamp, approachLamp.target);

  // Local spill from the approach fixtures models people and moving surfaces in the same light as the deck.
  for (const [x, y, z, color, candela, reach] of [
    [-4.9, 1.05, 13.3, 0xffce85, 31, 12], [4.8, 2.95, 2.8, 0xc5a1ff, 53, 19],
    [-4.8, 3.1, -13, 0xd7c1ff, 37, 19], [4.8, 2.9, -41, 0xffdfb0, 36, 18],
    [0, 2.4, -66, 0xff8c55, 48, 20],
  ]) {
    const pool = new THREE.PointLight(color, candela, reach, 2);
    pool.position.set(x, y, z);
    scene.add(pool);
  }
}
