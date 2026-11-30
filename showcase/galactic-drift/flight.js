// Three photographic focal planes and a continuous volume of foreground stars.
const screenVertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = corner;
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`;

const sceneFragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float progress;
uniform float motion;
uniform vec3 ratios;
uniform sampler2D earth;
uniform sampler2D nebula;
uniform sampler2D galaxy;
out vec4 frag;

mat2 turn(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}

vec2 frame(float ratio, vec2 subject, float zoom, float roll, vec2 offset) {
  float aspect = resolution.x / resolution.y;
  vec2 crop = min(vec2(1.0), vec2(aspect / ratio, ratio / aspect));
  vec2 plane = (uv - 0.5) * vec2(aspect, 1.);
  plane = turn(roll * motion) * plane / vec2(aspect, 1.);
  float scale = mix(1.0, zoom, motion);
  vec2 windowSize = crop / scale;
  vec2 camera = subject + (offset + pointer * vec2(0.024, 0.016)) * motion;
  return 0.5 + (camera - 0.5) * (1. - windowSize) + plane * windowSize;
}

vec3 earthView() {
  float flight = progress < 0.60 ? smoothstep(0., .37, progress) : 1. - smoothstep(.88, 1., progress);
  vec2 coords = frame(ratios.x, vec2(.65,.54), 1.026 + flight * .55,
    .026 * flight, vec2(.085, .015) * flight);
  return texture(earth, coords).rgb;
}
vec3 cloudView() {
  float drift = smoothstep(.255, .68, progress);
  vec2 coords = frame(ratios.y, vec2(.58,.51), 1.055 + drift * .38,
    mix(-.012, .035, drift), vec2(.15, -.12) * (drift - .5));
  return texture(nebula, coords).rgb;
}
vec3 galaxyView() {
  float pullback = smoothstep(.565, .92, progress);
  vec2 coords = frame(ratios.z, vec2(.605,.51), mix(1.38, 1.025, pullback),
    mix(-.042, .008, pullback), vec2(.13, -.04) * (1. - pullback));
  return texture(galaxy, coords).rgb;
}

// The next image develops first around the flight's vanishing point. Both
// endpoints are unmixed, so reverse scrolling traverses exactly the same view.
vec3 passage(vec3 a, vec3 b, float phase) {
  float pulse = sin(phase * 3.14159265);
  vec2 ray = (uv - vec2(.59, .51)) * vec2(resolution.x / resolution.y, 1.);
  float ripple = .24 * sin(ray.x * 7. + ray.y * 5.) + .14 * cos(ray.y * 9. - ray.x * 3.);
  float depth = clamp(length(ray) * 1.37 + ripple, 0., 1.6);
  float blend = smoothstep(0., 1., clamp(phase + (.69 - depth) * .44 * pulse * motion, 0., 1.));
  return sqrt(max(vec3(0.), mix(a * a, b * b, blend)));
}

void main() {
  vec3 color;
  if (progress < .268) color = earthView();
  else if (progress < .357) color = passage(earthView(), cloudView(), (progress - .268) / .089);
  else if (progress < .567) color = cloudView();
  else if (progress < .662) color = passage(cloudView(), galaxyView(), (progress - .567) / .095);
  else if (progress < .873) color = galaxyView();
  else if (progress < .994) color = passage(galaxyView(), earthView(), (progress - .873) / .121);
  else color = earthView();

  float departure = 1. - smoothstep(.025, .176, progress);
  float home = smoothstep(.91, 1., progress);
  float station = max(departure, home);
  // Catchlight on the very edge of the cupola; the sill slides below the
  // camera as it leaves the observation bay.
  float side = abs(uv.x * 2. - 1.);
  float sill = .006 + .09 * pow(side, 5.) - (1. - station) * .13 * motion;
  float line = (uv.y - sill) * resolution.y;
  color = mix(color, vec3(.016,.023,.034), (1. - smoothstep(-1., 1., line)) * .8 * station);
  color += vec3(.115,.158,.183) * exp(-abs(line) * .95) * station;
  vec2 lens = uv * (1. - uv);
  float vignette = pow(clamp(16. * lens.x * lens.y, 0., 1.), .053);
  color *= mix(.84, 1., vignette);
  frag = vec4(color, 1.);
}`;

const starVertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 star;
uniform vec2 resolution;
uniform vec2 pointer;
uniform float progress;
uniform float motion;
uniform float clock;
uniform float density;
out vec2 local;
out vec3 radiance;

float gate(float p, float start, float end) {
  float x = clamp((p - start) / (end - start), 0., 1.);
  return sin(3.14159265 * x);
}

void main() {
  float trip = progress * motion;
  float arc = sin(trip * 6.2831853);
  float halfWave = sin(trip * 3.14159265);
  float swell = halfWave * halfWave;
  float thrust = max(max(gate(trip,.23,.385),gate(trip,.53,.692)),gate(trip,.84,1.));
  float depth = .5 + mod(star.z - trip * 96., 96.);
  vec2 offset = vec2(4.8 * arc, 2.7 * swell) + pointer * vec2(.34,.24) * motion;
  vec2 eye = (star.xy - offset) / depth;
  vec2 screen = eye * .90 * resolution.y + resolution * (.5 + vec2(.036,-.018) * arc);
  vec2 radial = normalize(eye + vec2(.00001));
  vec2 normal = vec2(-radial.y, radial.x);
  vec2 corner = vec2(float(gl_VertexID & 1),float(gl_VertexID >> 1)) * 2. - 1.;
  local = corner;
  float bright = pow(star.w,3.);
  float size = (.77 + 1.1 * bright + 1.25 * exp(-depth * .042)) * density;
  float trail = thrust * thrust * (.5 + length(eye)) * (9. + 14. * bright);
  vec2 sprite = normal * corner.x * size + radial * (corner.y * (size + trail) - trail);
  gl_Position = vec4((screen + sprite) / resolution * 2. - 1., 0., 1.);
  float fade = smoothstep(.8, 8., depth) * (1. - smoothstep(77.,96.5,depth));
  // At the station the glass is almost clear. Out in space, near particles
  // appear brighter and acquire a short radial streak during each transfer.
  float visible = .12 + .38 * smoothstep(.06, .245, trip) * (1. - smoothstep(.88,1.,trip)) + .42 * thrust;
  float flicker = 1. + .12 * sin(clock * (.52 + star.w) + star.z) * swell;
  vec3 tint = mix(vec3(.38,.63,1.),vec3(1.,.83,.65),star.w);
  radiance = tint * (bright * .8 + .23) * fade * visible * flicker;
}`;

const starFragment = `#version 300 es
precision mediump float;
in vec2 local;
in vec3 radiance;
out vec4 frag;
void main() {
  float r = dot(local,local);
  float intensity = exp(-3.3 * r) * (1. - smoothstep(.72,1.,r));
  frag = vec4(radiance * intensity, 0.);
}`;

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  const shaders = [];
  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

function uniformLocations(gl, program, names) {
  return Object.fromEntries(names.map(name => [name, gl.getUniformLocation(program, name)]));
}

function starCloud(count) {
  let state = 917311;
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const points = new Float32Array(count * 4);
  for (let i = 0; i < points.length; i += 4) {
    points[i] = (random() - .5) * 182;
    points[i + 1] = (random() - .5) * 110;
    points[i + 2] = random() * 96;
    points[i + 3] = random();
  }
  return points;
}

export function createFlight(canvas, artwork, reducedMotion = false) {
  const gl = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance'
  });
  if (!gl || artwork.length !== 3) return null;

  let scene, stars, backdrop, particles, vertices;
  let sceneUniforms, starUniforms;
  let textures = [];
  let bounds;
  let lost = false;
  const starCount = 2200;

  function dispose() {
    for (const texture of textures) gl.deleteTexture(texture);
    textures = [];
    gl.deleteBuffer(vertices);
    gl.deleteVertexArray(backdrop);
    gl.deleteVertexArray(particles);
    gl.deleteProgram(stars);
    gl.deleteProgram(scene);
  }

  function setup() {
    scene = createProgram(gl, screenVertex, sceneFragment);
    stars = createProgram(gl, starVertex, starFragment);
    bounds = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    sceneUniforms = uniformLocations(gl, scene, ['progress', 'motion', 'resolution', 'pointer', 'ratios']);
    starUniforms = uniformLocations(gl, stars, ['progress', 'motion', 'resolution', 'pointer', 'clock', 'density']);

    backdrop = gl.createVertexArray();
    particles = gl.createVertexArray();
    vertices = gl.createBuffer();
    gl.bindVertexArray(particles);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, starCloud(starCount), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);

    gl.useProgram(scene);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    for (const [i, name] of ['earth', 'nebula', 'galaxy'].entries()) {
      const texture = gl.createTexture();
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, artwork[i]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(scene, name), i);
    }
    gl.uniform3fv(sceneUniforms.ratios, artwork.map(image => image.naturalWidth / image.naturalHeight));
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE);
  }

  const onLost = event => {
    event.preventDefault();
    lost = true;
    canvas.style.visibility = 'hidden';
  };
  function onRestored() {
    textures = [];
    try {
      setup();
      lost = false;
      canvas.style.visibility = '';
    } catch {
      dispose();
    }
  }
  try {
    setup();
  } catch {
    dispose();
    return null;
  }
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);

  return {
    render(progress, time = 0, pointerX = 0, pointerY = 0) {
      if (lost) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(2500000 / (w * h)), bounds[0] / w, bounds[1] / h);
      const width = Math.max(1, Math.round(w * pixelRatio));
      const height = Math.max(1, Math.round(h * pixelRatio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      const position = Math.max(0, Math.min(progress, 1));
      const motion = reducedMotion === true || reducedMotion.matches ? 0 : 1;
      gl.disable(gl.BLEND);
      gl.useProgram(scene);
      gl.uniform1f(sceneUniforms.progress, position);
      gl.uniform1f(sceneUniforms.motion, motion);
      gl.uniform2f(sceneUniforms.pointer, pointerX, pointerY);
      gl.uniform2f(sceneUniforms.resolution, width, height);
      gl.bindVertexArray(backdrop);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.useProgram(stars);
      gl.uniform1f(starUniforms.progress, position);
      gl.uniform1f(starUniforms.motion, motion);
      gl.uniform1f(starUniforms.clock, time % 60000);
      gl.uniform1f(starUniforms.density, Math.min(1.65, pixelRatio));
      gl.uniform2f(starUniforms.pointer, pointerX, pointerY);
      gl.uniform2f(starUniforms.resolution, width, height);
      gl.bindVertexArray(particles);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w < 700 ? 1300 : starCount);
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      if (!lost) dispose();
      lost = true;
    }
  };
}
