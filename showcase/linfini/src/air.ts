import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedBufferGeometry, MathUtils, Mesh, OrthographicCamera,
  PlaneGeometry, Points, Scene, ShaderMaterial, SphereGeometry, Vector2,
} from 'three'

// All trajectories use the scroll position as their clock. Elapsed time only
// adds the small eddies still visible when the camera has stopped.
const shared = /* glsl */ `
  uniform float travel, clock, ratio, pixel, jet, bloom, dew, smoke, petals, shop;
  uniform vec2 source;
  uniform vec3 hue;
  const float tau = 6.2831853;
  mat2 roll(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, s, -s, c);
  }
  // Leave the typography and upper/lower controls in negative space.
  float clearType(vec2 p) {
    float edge = max(abs(p.x), 1.48 * abs(p.y));
    return smoothstep(.57, .8, edge) * (1. - smoothstep(.85, 1.12, abs(p.y)));
  }
`

const finish = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

// Suspended motes, soft backlit vapour and the denser atomizer jet share a
// draw. The spray cone expands in perspective as the lens passes through.
const dustVertex = /* glsl */ `
  varying float opacity, blur;
  varying vec3 light;
  void main() {
    vec3 r = position;
    float angle = tau * r.y;
    float t = .25 * clock + angle;
    vec2 p;
    if (gl_VertexID < 80) {
      p = vec2(2.1 * (r.x - .5) + .046 * sin(t),
        2.16 * fract(r.y + .008 * clock * (.5 + r.z) + travel * (.2 + r.z)) - 1.08);
      p += .05 * r.z * vec2(sin(p.y * 4. + t), cos(p.x * 3. + t));
      opacity = (.34 + .22 * sin(t * 1.3)) * (1. - smoothstep(.8, 1.09, abs(p.y)));
      opacity *= mix(.16, 1., smoothstep(.16, .33, abs(p.x)));
      blur = smoothstep(.88, 1., r.z);
      gl_PointSize = pixel * (1.35 + 1.8 * r.z + 5. * blur);
      light = hue * (1.2 + 2. * r.x);
    } else {
      bool fog = gl_VertexID < 116;
      float advance = smoothstep(.299, .364, travel);
      float age = fract(r.z + .32 * clock);
      float reach = advance * (.03 + age) * (1.45 + ratio);
      float cone = sin(angle) * sqrt(r.x);
      float z = 1. / max(.21, 1. - advance * age * (1. + .36 * cos(angle)));
      vec2 flow = vec2(-reach / ratio, reach * (.1 + cone * (.245 + .12 * advance)));
      flow.y += .06 * sin(3.8 * reach + t) * reach;
      p = (source + flow) * z;
      float soft = smoothstep(1.35, 4., z);
      blur = fog ? 1. : soft;
      opacity = jet * smoothstep(.01, .18, age) * (1. - smoothstep(.78, 1., age));
      opacity *= fog ? .068 : (.15 + .42 * r.y) * (1. - .75 * soft);
      gl_PointSize = pixel * (fog ? 32. + reach * 84. : (1.15 + 1.5 * r.y + 3. * soft) * z);
      light = mix(vec3(1.), vec3(1., .62, .3), r.x);
    }
    gl_Position = vec4(p, 0., 1.);
  }
`

const dustFragment = /* glsl */ `
  varying float opacity, blur;
  varying vec3 light;
  void main() {
    vec2 q = gl_PointCoord * 2. - 1.;
    float d = dot(q, q);
    float alpha = mix(1. - smoothstep(.03, .94, d), exp(-4.8 * d) * .58, blur);
    gl_FragColor = vec4(light, alpha * opacity);
    ${finish}
  }
`

const dropVertex = /* glsl */ `
  attribute vec4 seed;
  varying vec3 N;
  varying float opacity, shift;
  void main() {
    float phase = seed.y * tau;
    float depth = seed.z;
    float t = clock * .34 + phase;
    float size = .008 + .037 * pow(seed.w, 3.);
    vec2 p;
    if (gl_InstanceID % 2 == 0) {
      float flight = smoothstep(.308, .386, travel);
      float z = 1. / max(.075, 1. - flight * (.87 + .56 * depth));
      p = source + flight * vec2(-(.28 + seed.x) * (1. + .65 / ratio),
        sin(phase) * (.45 + .47 * depth) + .06 * sin(t));
      p *= z;
      size *= .58 * z;
      opacity = jet * smoothstep(.06, .39, flight) * (1. - smoothstep(6., 12., z));
    } else {
      float passage = (travel - .456) * 4.;
      float z = 1. + passage * (.21 + .21 * depth);
      p = vec2((seed.x - .5) * 2.07, 1.79 * (seed.y - .5));
      p += .06 * vec2(cos(t), sin(t * .9)) + vec2(0., passage * (.06 + .12 * depth));
      p *= z;
      size *= z;
      opacity = dew * clearType(p);
    }
    shift = .27 * sin(t + p.x * 4.);
    N = normal;
    gl_Position = opacity < .001 ? vec4(2., 2., 0., 1.) :
      vec4(p + position.xy * size / vec2(ratio, 1.), -position.z * .07, 1.);
  }
`

// Trace both water interfaces analytically. The virtual studio lies beyond
// the camera frame, so even a drop at a screen edge can reflect a softbox.
const dropFragment = /* glsl */ `
  varying vec3 N;
  varying float opacity, shift;
  float lightBox(vec3 ray, vec3 axis, vec2 size) {
    vec3 x = normalize(cross(axis, vec3(0., 1., 0.)));
    vec3 y = cross(x, axis);
    vec2 q = vec2(dot(ray, x), dot(ray, y)) / size;
    return smoothstep(.25, .68, dot(ray, axis)) * (1. - smoothstep(.58, 1., dot(q, q)));
  }
  void main() {
    vec3 n = normalize(N);
    vec3 eye = vec3(0., 0., -1.);
    vec3 through = refract(eye, n, 1. / 1.355);
    vec3 exitPoint = n - 2. * dot(through, n) * through;
    vec3 ray = refract(through, -exitPoint, 1.355);
    vec3 mirror = reflect(eye, n);
    mirror.xy = roll(shift) * mirror.xy;
    ray.xy = roll(-shift) * ray.xy;
    float rim = pow(1. - max(0., n.z), 3.);
    float front = lightBox(mirror, normalize(vec3(.56, .95, .2)), vec2(.48, .22));
    float side = lightBox(mirror, normalize(vec3(-1., .1, -.66)), vec2(.22, .84));
    float caustic = lightBox(ray, normalize(vec3(.26, 1., -.36)), vec2(.57, .24));
    float band = smoothstep(.41, .87, abs(ray.x + .35 * sin(5. * ray.y)));
    vec3 edge = mix(vec3(.98, .51, .08), vec3(.83, .008, .025), bloom);
    vec3 color = edge * (band * .46 + .036 + .6 * rim);
    color += vec3(1., .91, .85) * (2.7 * front + .58 * side + .36 * rim + 1.6 * caustic);
    float alpha = opacity * min(1., .32 + .5 * rim + .24 * band + front + caustic + side);
    gl_FragColor = vec4(color, alpha);
    ${finish}
  }
`

// A tapered, cupped lamina with scalloped edges. Differentiate the deformed
// surface for the normals, including its twist and the wind at this instant.
const petalVertex = /* glsl */ `
  attribute vec4 seed;
  varying vec2 v;
  varying vec3 N;
  varying float opacity, phase;
  vec3 leaf(vec2 st, float flutter) {
    float x = 2. * st.x - 1.;
    float y = st.y;
    float width = .72 * (.05 + pow(max(0., sin(3.14159 * y)), .56)) * (.45 + y);
    float ruffle = .055 * sin(10. * x + phase) * y * y;
    float curl = .54 * x * x * width + .13 * sin(4.8 * y + phase) - .31 * pow(y, 4.);
    return vec3(width * x, 1.75 * (y - .5) + ruffle,
      curl + .44 * x * y * flutter + .04 * sin(12. * x + y) * width);
  }
  vec3 spin(vec3 a, float t) {
    a.yz = roll(.47 + .53 * sin(t * .79)) * a.yz;
    a.xz = roll(1.18 * sin(t + 3. * seed.x)) * a.xz;
    a.xy = roll(phase + .52 * sin(.75 * t)) * a.xy;
    return a;
  }
  void main() {
    phase = seed.z * tau;
    float t = .43 * clock + phase + travel * 14.;
    float flutter = .8 * sin(t);
    vec3 q = leaf(uv, flutter);
    vec3 du = leaf(uv + vec2(.003, 0.), flutter) - q;
    vec3 dv = leaf(uv + vec2(0., .003), flutter) - q;
    N = normalize(spin(cross(du, dv), t));
    v = uv;
    float drift = fract(seed.y + .021 * clock * (.64 + seed.z) + travel * 2.6);
    vec2 p = vec2((seed.x - .5) * 1.9 + .122 * sin(t), 1.25 - drift * 2.5);
    opacity = petals * clearType(p) * mix(1., .56, shop);
    float size = (.062 + .10 * seed.w) * mix(1., .54, shop);
    vec3 model = spin(q, t) * min(ratio, 1.) * size;
    gl_Position = opacity < .001 ? vec4(2., 2., 0., 1.) :
      projectionMatrix * modelViewMatrix * vec4(vec3(p * vec2(ratio, 1.), 0.) + model, 1.);
  }
`

const petalFragment = /* glsl */ `
  varying vec2 v;
  varying vec3 N;
  varying float opacity, phase;
  void main() {
    vec3 n = normalize(gl_FrontFacing ? N : -N);
    float x = v.x - .5;
    float ribs = sin(91. * x + 4. * sin(v.y * 4. + phase) + 1.6 * sin(38. * x));
    float veins = .91 + .067 * ribs + .022 * sin(294. * x + 5. * ribs + v.y);
    float velvet = pow(1. - abs(n.z), 3.);
    float light = max(0., dot(n, normalize(vec3(.5, .88, .27))));
    float edge = smoothstep(.81, .997, max(abs(2. * x), v.y));
    vec3 red = mix(vec3(.10, .0007, .003), vec3(.58, .016, .023), v.y * v.y);
    vec3 color = red * veins * (.27 + .64 * light + .8 * velvet);
    color += vec3(.51, .08, .065) * (.43 * edge + velvet) * (.25 + .75 * light);
    gl_FragColor = vec4(color, opacity);
    ${finish}
  }
`

const incenseVertex = /* glsl */ `
  varying vec2 v;
  void main() {
    v = uv;
    gl_Position = vec4(mix(.35, 1., uv.x), position.y, 0., 1.);
  }
`

const incenseFragment = /* glsl */ `
  varying vec2 v;
  void main() {
    float y = v.y * 7. - .19 * clock - 23. * travel;
    float x = v.x - .61 + .144 * sin(y) + .07 * sin(2.7 * y + 4. * v.x);
    float fold = x + .05 * sin(13. * x - y * 1.7);
    float strand = exp(-100. * fold * fold) + .32 * exp(-25. * x * x);
    float alpha = .11 * smoke * strand * sin(3.14159 * v.y);
    gl_FragColor = vec4(.76, .42, .15, alpha);
    ${finish}
  }
`

export function createAir() {
  const scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, .01, 6)
  camera.position.z = 2
  const gold = new Color(0xffb960)
  const uniforms = {
    travel: { value: 0 }, clock: { value: 0 }, ratio: { value: 1 }, pixel: { value: 1 },
    jet: { value: 0 }, bloom: { value: 0 }, dew: { value: 0 }, smoke: { value: 0 },
    petals: { value: 0 }, shop: { value: 0 }, source: { value: new Vector2() },
    hue: { value: gold.clone() },
  }
  function program(vertex: string, fragment: string) {
    return new ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, depthTest: false,
      vertexShader: shared + vertex, fragmentShader: shared + fragment,
    })
  }

  // Fixed sequences keep the positions stable on resize and when rewinding.
  let randomState = 215
  const random = () => ((randomState = (1664525 * randomState + 1013904223) >>> 0) / 4294967296)
  function instances(base: BufferGeometry, count: number) {
    const geometry = new InstancedBufferGeometry()
    geometry.setIndex(base.index)
    geometry.attributes = base.attributes
    const samples = Array.from({ length: count * 4 }, random)
    geometry.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(samples), 4))
    geometry.instanceCount = count
    return geometry
  }
  const seeds = new BufferGeometry()
  seeds.setAttribute('position', new Float32BufferAttribute(Array.from({ length: 3316 * 3 }, random), 3))
  const dust = new Points(seeds, program(dustVertex, dustFragment))
  dust.material.blending = AdditiveBlending
  const drops = new Mesh(instances(new SphereGeometry(1, 24, 16), 54), program(dropVertex, dropFragment))
  const petals = new Mesh(instances(new PlaneGeometry(1, 1, 26, 19), 13), program(petalVertex, petalFragment))
  petals.material.side = DoubleSide
  petals.material.forceSinglePass = true
  const incense = new Mesh(new PlaneGeometry(2, 2), program(incenseVertex, incenseFragment))
  incense.material.blending = AdditiveBlending
  const layers = [incense, dust, petals, drops]
  layers.forEach((layer, i) => {
    layer.frustumCulled = false
    layer.renderOrder = i
    scene.add(layer)
  })

  function update(p: number, time: number, aspect: number, mobile: boolean, nozzle: Vector2,
    tint: Color, rose: number, dpr: number) {
    scene.visible = p < .94
    if (!scene.visible) return
    if (camera.right !== aspect) {
      camera.left = -aspect
      camera.right = aspect
      camera.updateProjectionMatrix()
    }
    const fade = (a: number, b: number) => MathUtils.smoothstep(p, a, b)
    const u = uniforms
    u.travel.value = p
    u.clock.value = time
    u.ratio.value = aspect
    u.pixel.value = dpr
    u.source.value.copy(nozzle)
    u.jet.value = fade(.299, .323) * (1 - fade(.34, .383))
    u.bloom.value = fade(.43, .47) * (1 - fade(.53, .57))
    u.dew.value = fade(.338, .383) * (1 - fade(.53, .57))
    u.smoke.value = fade(.53, .57) * (1 - fade(.62, .66))
    u.shop.value = fade(.626, .67) * (1 - fade(.886, .94))
    u.petals.value = u.bloom.value + rose * u.shop.value
    u.hue.value.copy(gold).lerp(tint, u.shop.value).multiplyScalar(1 - fade(.89, .94))
    incense.visible = u.smoke.value > .001
    drops.visible = u.dew.value + u.jet.value > .001
    petals.visible = u.petals.value > .001
    seeds.setDrawRange(0, u.jet.value > .001 ? (mobile ? 1400 : 3316) : (mobile ? 40 : 80))
    drops.geometry.instanceCount = mobile ? 32 : 54
    petals.geometry.instanceCount = mobile ? 8 : 13
  }
  return { scene, camera, update }
}
