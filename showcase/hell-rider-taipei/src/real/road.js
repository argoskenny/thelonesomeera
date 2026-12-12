import * as THREE from 'three';
import { roads, nodes } from '../world.js';

// The asphalt and cast-iron sheet are local copies of the project's Hell Rider 3 artwork.
function photo(name) {
  const map = new THREE.TextureLoader().load('./real/' + name + '.webp');
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

let aggregate;
function asphalt() {
  if (!aggregate) {
    aggregate = photo('asphalt');
    aggregate.wrapS = aggregate.wrapT = THREE.RepeatWrapping;
  }
  return aggregate;
}

// Tileable low-frequency height variation. Its low spots hold water even when the
// sun is out. Generate it once per scene so it never moves with the chase camera.
function surfaceHeights() {
  const size = 256, sum = new Float32Array(size * size);
  let seed = 139;
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let n = 8, weight = 0.5; n <= size; n *= 2, weight *= 0.59) {
    const grid = Float32Array.from({ length: n * n }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed / 4294967296 - 0.5) * weight;
    });
    for (let y = 0; y < size; y++) {
      const v = (y * n) / size, j = Math.floor(v), t = smooth(v - j);
      const a = j * n, b = ((j + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const u = (x * n) / size, i = Math.floor(u), s = smooth(u - i), k = (i + 1) % n;
        sum[y * size + x] += (1 - t) * ((1 - s) * grid[a + i] + s * grid[a + k]) +
          t * ((1 - s) * grid[b + i] + s * grid[b + k]);
      }
    }
  }
  const pixels = new Uint8ClampedArray(sum.length);
  for (let i = 0; i < sum.length; i++) pixels[i] = 255 * (0.5 + sum[i]);
  const map = new THREE.DataTexture(new Uint8Array(pixels.buffer), size, size, THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

// city.js emits one quad per road followed by the junction fans. Keep tyre marks
// parallel to each road, including the slanted sections of Keelung Road.
function laneCoordinates(geometry) {
  const data = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 4), 4);
  for (const { id, width, length } of roads) {
    const i = id * 4, w = width * 0.5;
    data.setXYZW(i, -w, w, 0, length);
    data.setXYZW(i + 1, w, w, 0, length);
    data.setXYZW(i + 2, w, w, length, 0);
    data.setXYZW(i + 3, -w, w, length, 0);
  }
  geometry.setAttribute('streetCoord', data);
}

function wetSurface(uniforms) {
  const material = new THREE.MeshLambertMaterial({ map: asphalt(), side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `
      attribute vec4 streetCoord;
      varying vec4 vLane;
      varying vec4 vReflection;
      uniform mat4 reflectionView;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vLane = streetCoord;
      vReflection = reflectionView * vec4(position, 1.);
    `);
    shader.fragmentShader = `
      varying vec4 vLane;
      varying vec4 vReflection;
      uniform sampler2D mirrorMap, heights;
      uniform bool hasMirror;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 stone = texture2D(map, vMapUv).rgb;
      float grit = texture2D(map, vec2(-vMapUv.y, vMapUv.x) * 2.4).r;
      float depth = texture2D(heights, vMapUv * .27).r;
      float patina = texture2D(heights, vec2(-vMapUv.y, vMapUv.x) * 1.9).r;
      depth += .29 * (patina - .5);
      float nearEnd = min(vLane.z, vLane.w);
      float roadWeight = smoothstep(6., 11., nearEnd);
      float curb = (1. - smoothstep(.05, 1.15, vLane.y - abs(vLane.x))) * roadWeight;
      float lane = max(3., vLane.y * (vLane.y > 7.3 ? .5 : 1.));
      float offsetX = abs(vLane.x) + .17 * (depth - .5);
      float wheelDistance = abs(abs(mod(offsetX, lane) - .5 * lane) - .79);
      float rubber = roadWeight * (1. - smoothstep(.01, .43, wheelDistance));
      float puddle = smoothstep(.555, .65, depth + .04 * rubber + curb * .09 - .6 * (stone.g - .09));
      float wet = .11 + .76 * puddle + .13 * rubber;
      vec3 dry = mix(stone, vec3(grit), .23) * vec3(.95, .99, 1.08);
      dry *= 1.05 - .22 * rubber - .34 * curb - .4 * wet - .24 * (depth - .5);
      diffuseColor.rgb *= dry;
    `).replace('#include <opaque_fragment>', `
      float facing = clamp(dot(normal, normalize(vViewPosition)), 0., 1.);
      float grazing = pow(1. - facing, 3.);
      if (hasMirror && vReflection.w > .001) {
        vec2 uv = vReflection.xy * (.5 / vReflection.w) + .5;
        vec2 jitter = clamp(vec2(grit, stone.g) - .09, vec2(-.12), vec2(.12));
        float spread = 1. - .82 * wet;
        vec2 p = uv + spread * (jitter * vec2(.1, .34) + (patina - .5) * vec2(.013, .026));
        vec2 dy = spread * vec2(.0015, .012);
        vec3 bounce = texture2D(mirrorMap, p).rgb * .5;
        bounce += .25 * (texture2D(mirrorMap, p + dy).rgb + texture2D(mirrorMap, p - dy).rgb);
        vec2 edge = min(uv, 1. - uv);
        float valid = smoothstep(0., .04, min(edge.x, edge.y));
        float weight = (.023 + grazing * .09) + (.18 + .42 * grazing) * wet;
        outgoingLight = mix(outgoingLight, bounce, valid * weight);
      }
      #if NUM_DIR_LIGHTS > 0
        vec3 halfWay = normalize(normalize(vViewPosition) + directionalLights[0].direction);
        float spec = pow(max(0., dot(normal, halfWay)), 38. + 160. * wet);
        outgoingLight += reflectedLight.directDiffuse * (spec * (1. + 9. * wet));
      #endif
      #include <opaque_fragment>
    `);
  };
  return material;
}

// Weather paint in the existing city batch without another pass or one mesh per
// stripe. Only shallow layers of paint on the road receive the chipped finish.
export function weatherStreetPaint(material) {
  const previous = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/street-paint';
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.paintGrain = { value: asphalt() };
    shader.vertexShader = 'varying vec3 vPaintPosition;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        vPaintPosition = (instanceMatrix * vec4(transformed, 1.)).xyz;
      `);
    shader.fragmentShader = 'uniform sampler2D paintGrain; varying vec3 vPaintPosition;\n' +
      shader.fragmentShader.replace('#include <alphatest_fragment>', `
        #include <alphatest_fragment>
        if (vPaintPosition.y > .065 && vPaintPosition.y < .099 && diffuseColor.r > .25) {
          float wear = texture2D(paintGrain, vPaintPosition.xz / 7.1).r;
          float grit = texture2D(paintGrain, vPaintPosition.zx / 2.5).g;
          float fleck = smoothstep(.04, .09, wear * .72 + grit * .28);
          diffuseColor.rgb *= (.4 + .49 * fleck) * (.86 + 1.24 * grit);
        }
      `);
  };
}

// A single indexed draw call for recessed ironwork on all streets. Use the
// original coordinates for storm drains so they cover the simpler first edition.
function ironwork() {
  const p = [], uv = [], index = [];
  const limit = new Float32Array(nodes.length);
  for (const r of roads) {
    limit[r.a] = Math.max(limit[r.a], r.width * .5 + .8);
    limit[r.b] = Math.max(limit[r.b], r.width * .5 + .8);
  }
  for (const r of roads) {
    const a = nodes[r.a], b = nodes[r.b], dx = (b.x - a.x) / r.length, dz = (b.z - a.z) / r.length;
    const end = r.length - limit[r.b];
    function plate(s, side, w, d, y, u, v) {
      const i = p.length / 3;
      for (let j = 0; j < 4; j++) {
        const right = j === 1 || j === 2, far = j >= 2;
        const t = s + (far ? .5 : -.5) * d, x = side + (right ? .5 : -.5) * w;
        p.push(a.x + dx * t + dz * x, y, a.z + dz * t - dx * x);
        uv.push(u + (right ? .494 : .006), v + (far ? .494 : .006));
      }
      index.push(i, i + 2, i + 1, i, i + 3, i + 2);
    }
    for (let s = limit[r.a] + 8; s < end - 2; s += 20)
      plate(s, r.width * .5 - .48, .58, 1.08, .091, .5, 0);
    const pos = limit[r.a] + 13 + r.id % 13;
    if (pos < end - 8) {
      plate(pos, -r.width * .17, .86, .86, .06, .5, .5);
      plate(pos + 2.1, -r.width * .5 + .68, .64, .64, .06, 0, 0);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
    map: photo('road-iron'), alphaTest: .5, color: 0xb9bfc6,
  }));
  mesh.receiveShadow = true;
  return mesh;
}

const reflections = new WeakMap();

export function createRoad(geometry) {
  laneCoordinates(geometry);
  const uniforms = {
    heights: { value: surfaceHeights() },
    mirrorMap: { value: null },
    hasMirror: { value: false },
    reflectionView: { value: new THREE.Matrix4() },
  };
  const mesh = new THREE.Mesh(geometry, wetSurface(uniforms));
  mesh.receiveShadow = true;
  mesh.add(ironwork());
  const state = {
    uniforms,
    camera: new THREE.PerspectiveCamera(),
    direction: new THREE.Vector3(),
    plane: new THREE.Plane(),
    corner: new THREE.Vector4(),
    size: new THREE.Vector2(),
    target: null,
    sourceCamera: null,
    last: -Infinity,
  };
  reflections.set(mesh, state);
  return mesh;
}

// Only the shader's extra resources live outside the usual scene traversal.
export function disposeRoad(mesh) {
  const state = reflections.get(mesh);
  if (!state) return;
  state.target?.dispose();
  state.uniforms.heights.value.dispose();
  if (aggregate === mesh.material.map) aggregate = null;
  reflections.delete(mesh);
}

// Oblique near-plane clipping, as in Three.js Reflector (MIT). The mirrored eye
// is below the road. Discard underground geometry and horizontal HUD markings
// before shading the reflection, otherwise the underside of the map fills it.
function mirrorCamera(state, camera) {
  const { camera: eye, plane, corner, direction } = state;
  eye.position.copy(camera.position);
  eye.position.y = 2 * .052 - eye.position.y;
  eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
  eye.up.y *= -1;
  direction.set(0, 0, -1).applyQuaternion(camera.quaternion);
  direction.y *= -1;
  eye.lookAt(direction.add(eye.position));
  eye.updateMatrixWorld();
  const projection = eye.projectionMatrix.copy(camera.projectionMatrix), m = projection.elements;
  // Discard the upper third of the screen and leave a small margin for corners.
  m[0] *= .92;
  m[5] *= 1.31;
  m[9] -= .41;
  plane.setComponents(0, 1, 0, -.14).applyMatrix4(eye.matrixWorldInverse);
  const n = plane.normal;
  corner.set(Math.sign(n.x), Math.sign(n.y), 1, 1)
    .applyMatrix4(eye.projectionMatrixInverse.copy(projection).invert());
  const scale = 2 / (n.dot(corner) + plane.constant * corner.w);
  m[2] = n.x * scale;
  m[6] = n.y * scale;
  m[10] = n.z * scale + 1;
  m[14] = plane.constant * scale;
  eye.projectionMatrixInverse.copy(projection).invert();
  state.uniforms.reflectionView.value.multiplyMatrices(projection, eye.matrixWorldInverse);
}

// Reproject the last reflection in world space between updates. This lets the
// main camera keep moving smoothly while limiting the cost of the extra pass.
export function updateRoad(mesh, { renderer, scene, camera, high, survey, time, instant }) {
  const state = reflections.get(mesh);
  if (!state) return;
  const { uniforms } = state;
  if (!high || survey || camera.position.y < .2) {
    uniforms.hasMirror.value = false;
    return;
  }
  renderer.getDrawingBufferSize(state.size);
  const { x, y } = state.size;
  if (!x || !y) return;
  const scale = Math.min(.5, 608 / x, 512 / y);
  const w = Math.ceil(x * scale), h = Math.ceil(y * scale * .74);
  if (!state.target) {
    state.target = new THREE.WebGLRenderTarget(w, h);
    uniforms.mirrorMap.value = state.target.texture;
  } else if (state.target.width !== w || state.target.height !== h) {
    state.target.setSize(w, h);
    instant = true;
  }
  if (!instant && uniforms.hasMirror.value && camera === state.sourceCamera &&
      time >= state.last && time - state.last < 1 / 24 &&
      !renderer.shadowMap.needsUpdate) return;
  state.sourceCamera = camera;
  state.last = time;
  mirrorCamera(state, camera);
  const previous = renderer.getRenderTarget(), visible = mesh.visible;
  try {
    mesh.visible = false;
    renderer.setRenderTarget(state.target);
    renderer.render(scene, state.camera);
    uniforms.hasMirror.value = true;
  } finally {
    renderer.setRenderTarget(previous);
    mesh.visible = visible;
  }
}
