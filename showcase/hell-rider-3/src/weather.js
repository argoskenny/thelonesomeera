import * as THREE from 'three';
import { loadPhoto } from './photos.js';

// Colours are sRGB. Intensities, reflectance and all lighting calculations are linear.
//                                      Fog,         sky tint, sunlight,   key, fill, wet, reflected light
const light = {
  morning: [0xe6ceaf, 0xffffff, 0xffdda6, 2.6, 1.62, 0.17, 1.05],
  rush: [0xc3d2dc, 0xe7f5ff, 0xffefdb, 2.2, 1.91, 0.09, 1.12],
  night: [0x25334a, 0xc0d2fd, 0x9eceff, 0.64, 0.87, 0.55, 0.62],
  rain: [0x92a4ac, 0x91a8ba, 0xb8d7f1, 0.64, 1.6, 0.78, 0.76],
  hell: [0xeda785, 0xffb47e, 0xffaa66, 2.42, 1.28, 0.28, 0.89],
  gridlock: [0x55414a, 0xffc0a3, 0xffb784, 1.36, 0.91, 0.48, 0.71],
};
const asphalt = {
  morning: 0xfff8eb,
  rush: 0xfbffff,
  night: 0x676983,
  rain: 0x84929d,
  hell: 0xe6cdc2,
  gridlock: 0x837982,
};

// Project the road mirror from the same eye as the chase camera, with a small
// roughness-dependent spread. Texture coordinates are fixed to the asphalt.
function asphaltMaterial(uniforms, map) {
  const material = new THREE.MeshBasicMaterial({ map });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader =
      `
      uniform sampler2D reflected;
      uniform vec2 screen;
      uniform float wet, useMirror, edge, chainage;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 m = vMapUv * vec2(128.0,264.0);
      m.y += chainage;
      float x = m.x - 64.;
      vec3 coarse = texture2D(map, m / 5.5).rgb;
      float patina = texture2D(map, m * vec2(.032, .021)).g;
      float grit = texture2D(map, m * vec2(.17,.53)).r;
      float laneWear = smoothstep(.52,.95,abs(sin(x*1.9))) * .13;
      float lightness = .94 + clamp((patina-.078)*3.,-.16,.19) - laneWear;
      lightness *= 1. - .31 * smoothstep(edge-1.9,edge,abs(x));
      vec3 base = mix(coarse,vec3(.076,.078,.082),.24);
      diffuseColor.rgb *= lightness * base;
      if(useMirror > .5) {
        vec2 uv = gl_FragCoord.xy / screen;
        uv.x=1.-uv.x;
        float pool = smoothstep(.022,.113,patina);
        vec2 jitter = (vec2(grit,coarse.g)-.078) * vec2(.094,.29) * (1.2-pool*.6);
        vec2 dx = vec2(.0017,.0065)*(1.2-.7*wet);
        vec3 reflectedLight = texture2D(reflected, uv+jitter).rgb * .5;
        reflectedLight += texture2D(reflected, uv+jitter*.59+dx).rgb * .25;
        reflectedLight += texture2D(reflected, uv+jitter*1.35-dx).rgb * .25;
        float grazing = pow(1.-clamp(3.05/max(3.05,1. / gl_FragCoord.w),0.,1.),2.);
        float weight = wet * (pool*.48+.35) * (.46+grazing*.74);
        diffuseColor.rgb = mix(diffuseColor.rgb, reflectedLight, weight);
      }
    `,
      );
  };
  return material;
}

export function createWeather(renderer, scene) {
  const skyDay = loadPhoto('taipei'),
    skyNight = loadPhoto('taipei-night');
  const env = loadPhoto('cover');
  env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env;
  const sun = new THREE.DirectionalLight(),
    fill = new THREE.HemisphereLight(0xe0eeff, 0xc5a690);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, bottom: -29, top: 29, near: 1, far: 110 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00028;
  sun.shadow.radius = 2;
  sun.target.position.set(0, 0, -14);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(730, 304),
    new THREE.MeshBasicMaterial({
      map: skyDay,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sky.renderOrder = -5;
  sky.position.set(0, 95, -308);
  sky.scale.set(0.69, 0.69, 1);
  // Blend the distant rooftops into the same humidity as the last visible block.
  const haze = { value: new THREE.Color() };
  const clarity = { value: 1 };
  sky.material.onBeforeCompile = (shader) => {
    shader.uniforms.haze = haze;
    shader.uniforms.clarity = clarity;
    shader.fragmentShader =
      'uniform vec3 haze; uniform float clarity;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb = mix(haze, diffuseColor.rgb, clarity * smoothstep(.035,.26,vMapUv.y));',
      );
  };
  const map = loadPhoto('asphalt');
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const target = new THREE.WebGLRenderTarget(512, 288);
  const mirrored = new THREE.PerspectiveCamera();
  const u = {
    reflected: { value: target.texture },
    screen: { value: new THREE.Vector2() },
    wet: { value: 0 },
    useMirror: { value: 1 },
    edge: { value: 7 },
    chainage: { value: 0 },
  };
  const tarmac = new THREE.Mesh(new THREE.PlaneGeometry(128, 264), asphaltMaterial(u, map));
  tarmac.rotation.x = -Math.PI / 2;
  tarmac.position.set(0, -0.008, -124);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 67),
    new THREE.ShadowMaterial({
      color: 0x0e1927,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  shade.position.set(0, 0.049, -24);
  shade.rotation.x = -Math.PI / 2;
  shade.receiveShadow = true;
  shade.renderOrder = 1;
  scene.add(sky, sun, sun.target, fill, tarmac, shade);
  const aim = new THREE.Vector3();
  let theme = '';
  function setLevel(level) {
    theme = level.theme;
    const [fog, tint, color, key, indirect, wet, intensity] = light[theme];
    scene.fog = new THREE.Fog(fog, theme === 'rain' ? 12 : 32, theme === 'rain' ? 111 : 169);
    scene.background = new THREE.Color(fog);
    scene.environmentIntensity = intensity;
    sky.material.color.set(tint);
    haze.value.set(fog);
    clarity.value = theme === 'rain' ? 0.38 : theme === 'morning' ? 0.89 : 0.92;
    // The Taichung route looks onto the mountain ridge, away from Taipei 101.
    sky.position.x = theme === 'rain' ? 94 : theme === 'rush' ? -4 : 0;
    sky.material.map = theme === 'night' || theme === 'gridlock' ? skyNight : skyDay;
    sun.position.set(25, theme === 'rush' ? 48 : 32, -32);
    sun.color.set(color);
    sun.intensity = key;
    fill.intensity = indirect;
    tarmac.material.color.set(asphalt[theme]);
    u.edge.value = level.roadHalfWidth;
    u.wet.value = wet;
  }
  function draw(camera, lens, z, quality) {
    const low = quality === 'low';
    const night = theme === 'night' || theme === 'gridlock';
    const cast = !low && !night && theme !== 'rain';
    renderer.shadowMap.enabled = sun.castShadow = shade.visible = cast;
    const mirror = !low && (quality === 'high' || u.wet.value > 0.18);
    u.chainage.value = z;
    u.useMirror.value = mirror ? 1 : 0;
    renderer.getDrawingBufferSize(u.screen.value);
    if (mirror) {
      const ratio = Math.min(0.5, (quality === 'high' ? 760 : 530) / u.screen.value.x);
      target.setSize(
        Math.max(1, Math.floor(u.screen.value.x * ratio)),
        Math.max(1, Math.floor(u.screen.value.y * ratio)),
      );
      mirrored.projectionMatrix.copy(camera.projectionMatrix);
      mirrored.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      mirrored.position.copy(camera.position);
      mirrored.position.y *= -1;
      mirrored.up.set(0, -1, 0);
      aim.copy(lens);
      aim.y *= -1;
      mirrored.lookAt(aim);
      mirrored.layers.set(1);
      renderer.setRenderTarget(target);
      renderer.shadowMap.autoUpdate = false;
      renderer.render(scene, mirrored);
      renderer.shadowMap.autoUpdate = true;
      renderer.setRenderTarget(null);
    }
    renderer.render(scene, camera);
  }
  sky.layers.enable(1);
  fill.layers.enable(1);
  sun.layers.enable(1);
  function dispose() {
    for (const m of [sky, shade, tarmac]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    for (const asset of [env, map, skyDay, skyNight, target, sun.shadow]) asset.dispose();
  }
  return { setLevel, draw, dispose };
}
