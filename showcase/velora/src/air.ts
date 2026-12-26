import * as THREE from 'three'

// Cross-sections of the AERA, nose to wing. Each station specifies Z, a
// centreline and a shoulder flow height, the half-span and layer separation.
// Air compresses over the crown and rises off the trailing edge of the wing.
const stations = [
  [5.6, 0.35, 0.42, 0.63, 1.42],
  [3.8, 0.37, 0.43, 0.65, 1.39],
  [3.12, 0.4, 0.48, 0.69, 1.33],
  [2.7, 0.48, 0.569, 0.74, 1.24],
  [2.42, 0.578, 0.671, 0.797, 1.14],
  [2.03, 0.687, 0.81, 0.874, 1.02],
  [1.57, 0.814, 0.91, 0.931, 0.89],
  [0.79, 0.975, 0.99, 0.962, 0.82],
  [0.17, 1.085, 1.026, 0.951, 0.78],
  [-0.39, 1.117, 1.04, 0.931, 0.77],
  [-0.92, 1.075, 1.034, 0.943, 0.82],
  [-1.54, 0.948, 0.953, 0.979, 0.86],
  [-1.99, 0.891, 0.917, 1.003, 0.77],
  [-2.28, 0.915, 0.947, 1.014, 0.8],
  [-2.88, 0.994, 1.065, 1.051, 0.91],
  [-3.78, 1.027, 1.093, 1.083, 1.02],
  [-5.8, 1.016, 1.054, 1.115, 1.18],
]

const vertexShader = /* glsl */ `
  uniform vec2 viewport;
  uniform float clock;
  attribute vec3 direction;
  attribute vec4 lane;
  attribute vec2 edge;
  varying vec4 vTrace;
  varying vec3 vFinish;

  vec3 flow(vec3 p) {
    float wake = smoothstep(2.18, 4.9, -p.z);
    float phase = 3.9 * p.z + 7.6 * clock + 6.28 * lane.x;
    p.y += wake * (.048 * sin(phase) + .009 * sin(1.8 * phase));
    p.x += wake * .033 * cos(phase);
    return p;
  }
  void main() {
    vec3 p = flow(position);
    vec3 t = flow(position + .02 * direction) - p;
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    vec4 clip = projectionMatrix * eye;
    vec4 delta = projectionMatrix * modelViewMatrix * vec4(t, 0.);

    // Differentiate the perspective divide before extrusion. This remains
    // stable when a long path crosses the camera's near plane during an orbit.
    vec2 tangent = (delta.xy * clip.w - clip.xy * delta.w) * viewport;
    vec2 across = vec2(-tangent.y, tangent.x) / max(1e-5, length(tangent));
    float scale = clamp(viewport.y / 860., .95, 2.6);
    float width = edge.x * 5. * scale;
    clip.xy += 2. * across * width * clip.w / viewport;
    gl_Position = clip;

    float endFade = smoothstep(0., .145, uv.y) * smoothstep(0., edge.y, 1. - uv.y);
    float facing = length(cross(normalize(mat3(modelViewMatrix) * t), normalize(eye.xyz)));
    float intensity = endFade * smoothstep(.35, 1.65, -eye.z) * smoothstep(.05, .42, facing);
    vTrace = vec4(width, scale, uv.x, intensity * lane.z);
    vFinish = vec3(lane.x, lane.y, lane.w);
  }
`

const fragmentShader = /* glsl */ `
  uniform float clock;
  uniform float opacity;
  varying vec4 vTrace;
  varying vec3 vFinish;

  // Asymmetric light packet with a feathered head and a long thinning tail.
  float pulse(float phase, float lengthScale) {
    float d = (fract(phase + .16) - .16) * lengthScale;
    float head = smoothstep(-.044, .005, d);
    return head * exp2(-8.5 * max(d, 0.)) * (1. - smoothstep(.44, .79, d));
  }
  void main() {
    float phase = (clock - vTrace.z) * vFinish.y + vFinish.x;
    float wave = pulse(phase, 1.) + .63 * pulse(phase + .48, 1.86);
    float veil = .5 + .5 * cos(6.2831853 * phase);
    float strength = opacity * vTrace.w * (.105 + .095 * veil + .80 * wave);

    // Integrate subpixel strands with a pixel-width filter and a wider
    // scattering lobe. No full-screen bloom pass is required for the halo.
    float width = (.35 + .22 * wave) * vTrace.y;
    float sigma = sqrt(width * width + .095);
    float distancePx = vTrace.x;
    float thread = width / sigma * exp(-.5 * distancePx * distancePx / (sigma * sigma));
    float mist = exp(-.245 * pow(abs(distancePx) / vTrace.y, 2.));
    vec3 silver = mix(vec3(.67, .745, .84), vec3(1., .997, .952), vFinish.x);
    vec3 ember = mix(vec3(1., .188, .037), vec3(1., .49, .135), wave);
    vec3 tint = mix(silver, ember, vFinish.z);
    gl_FragColor = vec4(tint, strength * (thread + .117 * mist));
    #include <colorspace_fragment>
  }
`

export function createAir() {
  const root = new THREE.Group()
  root.name = 'AERA · Flow field'
  root.visible = false

  const positions: number[] = [],
    directions: number[] = [],
    edges: number[] = []
  const indices: number[] = [],
    lanes: number[] = [],
    uv: number[] = []
  const samples = 160
  let ordinal = 0

  function trail(points: THREE.Vector3[], power: number, copper = false, fadeOut = 0.14) {
    const curve = new THREE.CatmullRomCurve3(points)
    const phase = (++ordinal * 0.61803399) % 1
    const rate = 0.49 + 0.09 * Math.sin(ordinal * 3.71)
    const path = curve.getSpacedPoints(samples)
    let travel = 0
    path.forEach((p, i) => {
      const prev = path[Math.max(i - 1, 0)],
        next = path[Math.min(samples, i + 1)]
      const tangent = new THREE.Vector3().subVectors(next, prev).normalize()
      // Accumulate travel time along the curved path, speeding up where
      // the streamlines converge at the windscreen and wing.
      const crown = Math.exp(-((p.z / 1.44) ** 2))
      const wing = Math.exp(-(((p.z + 2.1) / 0.51) ** 2))
      const speed = 1.95 + 0.21 * phase + 0.63 * crown + 0.41 * wing
      travel += p.distanceTo(prev) / speed
      const n = edges.length / 2
      for (const side of [-1, 1]) {
        positions.push(p.x, p.y, p.z)
        directions.push(tangent.x, tangent.y, tangent.z)
        edges.push(side, fadeOut)
        lanes.push(phase, rate, power, copper ? 1 : 0)
        uv.push(travel, i / samples)
      }
      if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    })
  }

  for (const [lateral, lift, strength] of [
    [-0.968, 0.055, 0.74],
    [-0.731, 0.223, 0.46],
    [-0.49, 0.094, 0.65],
    [-0.141, 0.302, 0.59],
    [0.165, 0.031, 0.84],
    [0.41, 0.17, 0.78],
    [0.697, 0.074, 0.79],
    [0.936, 0.232, 0.61],
  ]) {
    trail(
      stations.map(
        ([z, center, shoulder, span, gap]) =>
          new THREE.Vector3(
            lateral * span,
            THREE.MathUtils.lerp(center, shoulder, lateral ** 2) + lift * gap,
            z,
          ),
      ),
      strength,
      lateral === 0.697,
    )
  }

  for (const sign of [-1, 1]) {
    const flank = (path: number[][]) => path.map(([x, y, z]) => new THREE.Vector3(x * sign, y, z))
    trail(
      flank([
        [0.69, 0.29, 5.4],
        [0.757, 0.3, 3.21],
        [0.875, 0.34, 2.59],
        [1.08, 0.409, 2.13],
        [1.152, 0.46, 1.59],
        [1.136, 0.487, 0.99],
        [1.059, 0.48, 0.31],
        [1.036, 0.469, -0.21],
        [1.022, 0.463, -0.434],
        [0.997, 0.46, -0.558],
      ]),
      0.94,
      true,
      0.045,
    )
    trail(
      flank([
        [0.91, 0.44, 5.4],
        [0.966, 0.45, 3.29],
        [1.083, 0.535, 2.4],
        [1.174, 0.641, 1.72],
        [1.136, 0.741, 0.74],
        [1.093, 0.763, -0.1],
        [1.155, 0.734, -0.97],
        [1.176, 0.724, -1.66],
        [1.139, 0.741, -2.24],
        [1.087, 0.815, -2.97],
        [1.052, 0.838, -5.52],
      ]),
      0.76,
    )
    trail(
      flank([
        [0.825, 0.166, 5.4],
        [0.871, 0.169, 3.16],
        [1.008, 0.205, 2.47],
        [1.16, 0.213, 1.88],
        [1.205, 0.204, 1.18],
        [1.111, 0.19, 0.26],
        [1.138, 0.226, -0.59],
        [1.216, 0.247, -1.3],
        [1.187, 0.285, -2.13],
        [1.11, 0.319, -2.88],
        [0.981, 0.444, -5.44],
      ]),
      0.65,
    )
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('direction', new THREE.Float32BufferAttribute(directions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('edge', new THREE.Float32BufferAttribute(edges, 2))
  geometry.setAttribute('lane', new THREE.Float32BufferAttribute(lanes, 4))
  geometry.setIndex(indices)
  const viewport = new THREE.Vector4()
  const uniforms = {
    viewport: { value: new THREE.Vector2(1, 1) },
    clock: { value: 0 },
    opacity: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
  })
  const ribbons = new THREE.Mesh(geometry, material)
  ribbons.renderOrder = 4
  ribbons.onBeforeRender = (renderer) => {
    renderer.getCurrentViewport(viewport)
    uniforms.viewport.value.set(viewport.z, viewport.w)
  }
  root.add(ribbons)
  return {
    root,
    update(opacity: number, time: number) {
      root.visible = opacity > 0.001
      uniforms.opacity.value = opacity
      uniforms.clock.value = time
    },
  }
}
