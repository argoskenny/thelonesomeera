import * as T from 'three'
import { bridges, point, random, spanCount } from './route.js'

// A dense local patch for the swell, with progressively longer cells out to
// the horizon. The near grid is snapped by the caller in whole cell steps.
export function waterGrid() {
  const grid = new T.PlaneGeometry(240, 240, 240, 240)
  function stretch(t) {
    const a = Math.abs(t)
    return Math.sign(t) * (a * 1.25 + Math.max(0, a - 72) ** 3 * .038)
  }
  const p = grid.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setXY(i, stretch(p.getX(i)), stretch(p.getY(i)))
  return grid
}

// Local bursts of spray on the windward side of submerged boulders. Use
// one draw for all impact sites. Flight time and the incoming swell share
// the water clock, so the plumes also stop when the driver pauses.
function spray(scene, uniforms) {
  const g = new T.BufferGeometry()
  const origin = new T.BufferAttribute(new Float32Array(4096 * 3), 3)
  const launch = new T.BufferAttribute(new Float32Array(4096 * 4), 4)
  g.setAttribute('position', origin)
  g.setAttribute('launch', launch)
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: uniforms.time, cloudCover: uniforms.cloudCover, evening: uniforms.evening },
    vertexShader: `
      uniform float time, cloudCover;
      attribute vec4 launch;
      varying float opacity;
      void main(){
        float crest = dot(position.xz,vec2(.176,.051)) + 1.34*time;
        float life = fract(crest*.159155 + launch.x*.056-.12)*4.35;
        float seconds = life*(.77+.33*launch.z);
        vec3 p = position;
        p.xz += (launch.xy-.25)*seconds*2.31;
        p.y = .11 + seconds*(3.35+launch.z*2.6+cloudCover-4.905*seconds);
        vec4 mv = viewMatrix*vec4(p,1.);
        float d = max(1.,length(mv.xyz));
        opacity = (1.-smoothstep(.12,1.,life)) * (1.-smoothstep(85.,202.,d));
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp((.28+launch.w*.84+life)*530./d,1.,32.);
        if (opacity<.002) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      uniform float cloudCover, evening;
      varying float opacity;
      void main(){
        vec2 q = gl_PointCoord-.5;
        float fade = max(0.,1.-dot(q,q)*4.);
        vec3 tint = mix(vec3(.81,.92,.97),vec3(.84,.61,.43),evening);
        gl_FragColor = vec4(tint*(1.-.46*cloudCover),opacity*fade*fade*.32);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mist = new T.Points(g, material)
  mist.frustumCulled = false
  scene.add(mist)
  let count = 0
  return {
    start() { count = 0 },
    add(x, z, radius) {
      const rnd = random((x * 32001 + z * 2391) | 0)
      for (let i = 0; i < 28 && count < origin.count; i++) {
        const a = (rnd() - .5) * 3.6
        origin.setXYZ(count, x + Math.cos(a) * radius, 0, z + Math.sin(a) * radius)
        launch.setXYZW(count++, rnd() * 2 - 1, rnd() * 2 - 1, rnd(), rnd())
      }
    },
    finish() {
      g.setDrawRange(0, count)
      origin.needsUpdate = launch.needsUpdate = true
    },
    visible(enabled) { mist.visible = enabled && count > 0 }
  }
}

// Build a distance field from actual triangle/sea-level intersections. The
// channels separate the long wash at a beach from spray at rocks and piles.
// This only runs as the terrain or the boulder instances change.
function waterline(scene, uniforms) {
  const plumes = spray(scene, uniforms)
  const width = 512, height = 896
  const bytes = new Uint8Array(width * height * 4)
  const field = new T.DataTexture(bytes, width, height)
  field.minFilter = field.magFilter = T.LinearFilter
  uniforms.contactMap = { value: field }
  const frame = new T.Vector4(0, 0, 1 / width, 1 / height)
  uniforms.contactFrame = { value: frame }
  const cached = new WeakMap()
  function coast(geometry) {
    if (cached.has(geometry)) return cached.get(geometry)
    const vertices = geometry.attributes.position.array
    const indices = geometry.index.array
    const intersections = []
    // Inspect shared edges once. The interior point spacing is smaller than
    // the wash width, even on very steep headlands.
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = 3 * indices[i + j], b = 3 * indices[i + (j + 1) % 3]
        const y = vertices[a + 1], y2 = vertices[b + 1]
        if (y <= 0 || y2 > 0) continue
        const t = y / (y - y2)
        intersections.push(vertices[a] + t * (vertices[b] - vertices[a]),
          vertices[a + 2] + t * (vertices[b + 2] - vertices[a + 2]))
      }
    }
    cached.set(geometry, intersections)
    return intersections
  }
  // Reuse the falloff kernel for the hundreds of shoreline samples. The
  // atlas grid is aligned to world metres, including when the train moves.
  const wash = new Uint8Array(43 * 43)
  for (let j = 0; j < 43; j++) {
    for (let i = 0; i < 43; i++) {
      const d = Math.hypot(i - 21, j - 21)
      wash[j * 43 + i] = Math.min(255, Math.max(0, (21.5 - d) * 255 / 21))
    }
  }
  function washAt(x, z) {
    const left = Math.floor(x - frame.x) - 21, top = Math.floor(z - frame.y) - 21
    const right = Math.min(width, left + 43), bottom = Math.min(height, top + 43)
    const start = Math.max(0, left)
    if (right <= start) return
    for (let y = Math.max(0, top); y < bottom; y++) {
      let pixel = (y * width + start) * 4
      let kernel = (y - top) * 43 + start - left
      for (let i = start; i < right; i++, pixel += 4, kernel++) {
        bytes[pixel] = Math.max(bytes[pixel], wash[kernel])
      }
    }
  }
  function stamp(x, z, radius, spread, channel) {
    const px = x - frame.x - .5, py = z - frame.y - .5
    const end = radius + spread
    const left = Math.max(Math.floor(px - end), 0), right = Math.min(Math.ceil(px + end), width - 1)
    const top = Math.max(Math.floor(py - end), 0), bottom = Math.min(Math.ceil(py + end), height - 1)
    const k = 255 / spread
    if (left > right || top > bottom) return
    for (let y = top; y <= bottom; y++) {
      const dy = (y - py) ** 2
      let off = (y * width + left) * 4 + channel
      for (let x = left; x <= right; x++, off += 4) {
        const d = (x - px) ** 2 + dy
        if (d >= end * end) continue
        const val = Math.min(255, (end - Math.sqrt(d)) * k)
        if (val > bytes[off]) bytes[off] = val
      }
    }
  }
  const piles = []
  for (const bridge of bridges) {
    const n = spanCount(...bridge)
    for (let i = 0; i <= n; i++) {
      const s = bridge[0] + (bridge[1] - bridge[0]) * i / n
      for (const side of [-1, 1]) piles.push(point(s, -2.1 + 1.51 * side))
    }
  }
  let lastTile = -1, lastVersion = -1
  return (s, quality, visible) => {
    plumes.visible(visible && quality > 0)
    if (!visible) return
    const tile = Math.floor(s / 120)
    let version = 0
    for (const o of scene.children) {
      if (o.name === 'Coastal talus') version += o.instanceMatrix.version + 1
    }
    if (lastTile === tile && version === lastVersion) return
    lastTile = tile
    lastVersion = version
    const center = point(tile * 120 + 60)
    frame.x = Math.floor(center.x) - width / 2 + 29
    frame.y = Math.floor(center.z) - height / 2
    bytes.fill(0)
    plumes.start()
    const nearby = (x,z) => Math.abs(z-center.z) < 265 && Math.abs(x-center.x) < 235
    for (const mesh of scene.children) {
      if (mesh.name === 'Coastal terrain') {
        const shore = coast(mesh.geometry)
        for (let j = 0; j < shore.length; j += 2) washAt(shore[j], shore[j + 1])
      } else if (mesh.name === 'Coastal talus') {
        const m = mesh.instanceMatrix.array
        for (let i = 0; i < mesh.count * 16; i += 16) {
          const y = Math.hypot(m[i + 4], m[i + 5], m[i + 6])
          const level = m[i + 13] / Math.max(y, .01)
          if (Math.abs(level) > 1) continue
          const r = Math.sqrt(1 - level ** 2) * Math.sqrt(
            Math.hypot(m[i], m[i + 1], m[i + 2]) * Math.hypot(m[i + 8], m[i + 9], m[i + 10]))
          stamp(m[i + 12], m[i + 14], r * .7, Math.min(8.5, 3.5 + r), 1)
          if (r > .88 && nearby(m[i + 12],m[i + 14])) plumes.add(m[i + 12],m[i + 14],r*.91)
        }
      }
    }
    for (const p of piles) {
      stamp(p.x, p.z, 1.15, 5.8, 2)
      if (nearby(p.x,p.z)) plumes.add(p.x,p.z,1.19)
    }
    plumes.finish()
    plumes.visible(quality > 0)
    field.needsUpdate = true
  }
}

// A seamless field of foam cells. Compute it once and use hardware mipmaps
// for fine bubbles instead of evaluating a cell search per water fragment.
function frothMap() {
  const w = 256, tiles = 27, r = random(332124)
  const seeds = Array.from({ length: tiles * tiles }, () => [r(), r()])
  const data = new Uint8Array(w * w * 4)
  for (let j = 0; j < w; j++) {
    for (let i = 0; i < w; i++) {
      const x = i * tiles / w, y = j * tiles / w
      const u = Math.floor(x), v = Math.floor(y)
      let first = 6, next = 6
      for (let a = u - 1; a <= u + 1; a++) {
        for (let b = v - 1; b <= v + 1; b++) {
          const id = (a + tiles) % tiles + tiles * ((b + tiles) % tiles)
          const d = (x - a - seeds[id][0]) ** 2 + (y - b - seeds[id][1]) ** 2
          if (d < first) {
            next = first
            first = d
          } else if (d < next) next = d
        }
      }
      const p = (j * w + i) * 4
      data[p] = Math.max(0, 255 - (Math.sqrt(next) - Math.sqrt(first)) * 600)
      data[p + 1] = Math.max(0, 255 - first * 344)
      data[p + 2] = r() * 255
      data[p + 3] = 255
    }
  }
  const texture = new T.DataTexture(data, w, w)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function breakers(water, scene, rockReach) {
  const m = water.material
  m.uniforms.cloudCover = { value: 0 }
  m.uniforms.evening = { value: 0 }
  m.uniforms.frothMap = { value: frothMap() }
  m.uniforms.rockReach = rockReach
  const update = waterline(scene, m.uniforms)
  m.vertexShader = 'varying vec2 swellSlope;\nuniform float cloudCover;\n' + m.vertexShader
    .replace('mirrorCoord = modelMatrix * vec4( position, 1.0 );', `
      mirrorCoord = modelMatrix * vec4(position,1.);
      vec2 at = mirrorCoord.xz;
      vec4 kx = vec4(.176, .285, .433, .685);
      vec4 kz = vec4(.051,-.133, .176,-.082);
      vec4 phase = kx*at.x + kz*at.y + time*vec4(1.34,1.76,2.14,2.61);
      vec4 amp = vec4(.28,.15,.083,.042)*(1.+.36*cloudCover);
      amp *= 1.-smoothstep(95.,310.,length(at-cameraPosition.xz));
      vec4 grad = cos(phase)*amp;
      // Horizontal orbital motion steepens the windward face of the swell.
      mirrorCoord.y += dot(sin(phase),amp);
      mirrorCoord.xz += .57*vec2(dot(grad, vec4(.96,.91,.94,.99)),
        dot(grad, vec4(.28,-.42,.38,-.12)));
      swellSlope = vec2(dot(grad,kx),dot(grad,kz));
    `)
    .replace('modelViewMatrix * vec4( position, 1.0 )', 'viewMatrix * worldPosition')
  // Retain Water's oblique planar reflection pass and fog pipeline, replacing
  // the colour model with wind ripples, swell, absorption and breaking crests.
  const shader = m.fragmentShader
  m.fragmentShader = shader.slice(0, shader.indexOf('void main() {')) + `
    varying vec2 swellSlope;
    uniform sampler2D contactMap;
    uniform vec2 rockReach;
    uniform sampler2D frothMap;
    uniform vec4 contactFrame;
    uniform float cloudCover;
    uniform float evening;

    void main() {
      #include <logdepthbuf_fragment>
      vec2 p = worldPosition.xz;
      vec3 viewRay = cameraPosition - worldPosition.xyz;
      float dist = length(viewRay);
      viewRay /= dist;
      vec2 uv = (p-contactFrame.xy)*contactFrame.zw;
      float coverage = smoothstep(0.,.17,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
      vec3 contact = texture2D(contactMap,uv).rgb*coverage;
      float coast = contact.r;
      // Only the green channel belongs to rocks. Keep the long wash
      // around bridges and beaches independent of the talus window.
      float rocks = 1.-smoothstep(.48,.83,dist/rockReach.y);
      float obstacles = max(contact.g*rocks,contact.b);
      float closeWater = 1.-smoothstep(100.,480.,dist);

      // Distinct ripple scales move at different speeds. Swell and small
      // ripples have separate directional spectra; the latter fade offshore.
      vec2 longWave = texture2D(normalSampler,p*vec2(.0031,.0017)+time*vec2(.005,-.001)).xy-.5;
      vec2 middle = texture2D(normalSampler,p*vec2(.011,.006)+time*vec2(.022,.006)).xy-.5;
      vec2 fine = texture2D(normalSampler,p*vec2(.036,.019)+time*vec2(.031,-.012)+middle*.011).xy-.5;
      vec2 ripple = texture2D(normalSampler,p.yx*.071+time*vec2(.007,.042)).yx-.5;
      float swell = worldPosition.y;
      vec2 slope = swellSlope + longWave*.56 + middle*.76 + fine*.83 + ripple*(.71+.48*cloudCover);
      slope *= (.94+.22*cloudCover) * (1.-.55*smoothstep(210.,1000.,dist));
      vec3 normalWater = normalize(vec3(-slope.x,1.,-slope.y));
      float nv = clamp(dot(normalWater,viewRay),0.,1.);
      // Unpolarized Fresnel reflectance for the air / water interface.
      float ct = sqrt(1.-(1.-nv*nv)/(1.333*1.333));
      float rs = (nv-1.333*ct)/(nv+1.333*ct);
      float rp = (ct-1.333*nv)/(ct+1.333*nv);
      float fresnel = .5*(rs*rs+rp*rp);
      vec2 proj = mirrorCoord.xy/mirrorCoord.w;
      vec2 bend = normalWater.xz*(.072 + 1.1/max(20.,dist));
      vec3 planar = texture2D(mirrorSampler,proj+bend).rgb*.52 +
        texture2D(mirrorSampler,proj+middle*.33+longWave*.24).rgb*.28 +
        texture2D(mirrorSampler,proj-fine*.37-ripple*.24).rgb*.20;
      vec3 reflected = mix(vec3(.185,.31,.43),vec3(.55,.345,.197),evening);
      reflected = mix(reflected,vec3(.23,.30,.361),cloudCover);
      vec2 edge=min(proj,1.-proj);
      float valid=smoothstep(.0,.117,min(edge.x,edge.y));
      reflected = mix(reflected,planar,valid*(.67+.31*closeWater));
      float mottle = clamp(.47 + longWave.y*2.1 + middle.y*.9 + .36*swell,0.,1.);
      float shallows = smoothstep(.02,1.,coast + .6*obstacles);
      vec3 deep = waterColor * vec3(.79,.96,.95);
      vec3 inshore = mix(vec3(.027,.205,.188),vec3(.047,.122,.136),cloudCover);
      inshore = mix(inshore,vec3(.071,.115,.124),evening*.85);
      vec3 sea = mix(deep,inshore,shallows*.79 + closeWater*.11);
      sea *= .72 + .53*mottle + .32*swell;
      // Exponential absorption in denser water, retaining more blue.
      sea*=exp(-vec3(.53,.109,.034)*(1.-shallows));
      sea = mix(sea,reflected,fresnel);
      sea *= 1. - .49*smoothstep(.43,.99,obstacles);

      // Forward scattering and the narrow, broken path of sun glitter.
      vec3 mirrored = reflect(-viewRay,normalWater);
      float alignSun = max(dot(mirrored,sunDirection),0.);
      float streak = pow(alignSun,790.)*5.4 + pow(alignSun,96.)*.31;
      sea += streak*sunColor*(1.-cloudCover*.97);
      sea += vec3(.015,.029,.029)*max(swell+.24,0.)*(1.-cloudCover*.59);
      vec3 bubbles = mix(vec3(.79,.90,.91),vec3(.38,.44,.48),cloudCover);
      bubbles = mix(bubbles,vec3(.79,.601,.44),evening*.82);
      float caps = smoothstep(.50,.76,swell + .79*longWave.x + middle.y*.51 + fine.y*.69);
      sea = mix(sea,bubbles,caps*(.22+.29*cloudCover)*closeWater);

      // Advection stretches and tears the surface foam, anchored by the
      // same contact field as the colour attenuation around submerged rocks.
      if (max(coast,obstacles)>.001) {
        vec2 warp = middle*7.6 + longWave*7.3 + fine*1.71;
        vec3 displaced = texture2D(contactMap, uv + warp*contactFrame.zw*1.42).rgb * coverage;
        vec2 flow = p+warp+vec2(time*.91,time*.14);
        vec3 f = texture2D(frothMap,flow*vec2(.034,.042)).rgb;
        vec3 g = texture2D(frothMap,flow.yx*.108+vec2(.003,-.015)*time).rgb;
        float churn = clamp(.51 + 1.62*middle.y + 1.69*longWave.x + .86*fine.y + .54*swell,0.,1.);
        float runup = mix(coast,displaced.r,.71) + .46*(churn-.56) + .13*(f.g-.6);
        float surge = smoothstep(.55,.97,runup) + .26*smoothstep(.36,.55,runup)*churn;
        float displacedContact = mix(obstacles,max(displaced.g*rocks,displaced.b),.69);
        float spray = smoothstep(.44,.98,displacedContact + .53*(churn-.52) + (f.g-.6)*.25);
        float lace = clamp(f.r*.65 + g.r*.39 + g.g*.19 + fine.x*1.61 + .13,0.,1.);
        float foam = clamp(max(surge*.79,spray*.82)*lace,0.,.89);
        foam *= 1. - .43*smoothstep(.81,.99,obstacles);
        sea = mix(sea,bubbles,foam);
      }
      float reach=1.-smoothstep(26.,46.,dist);
      if(reach>.0) {
        float shade=reach*(1.-getShadowMask())*(1.-cloudCover*.84);
        sea*=mix(vec3(1.),vec3(.48,.61,.72),shade);
      }
      gl_FragColor = vec4(sea,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
  return update
}
