import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { loadHDR } from '../../_shared/hdr.mjs'
import { paint, rng, vec, Surface } from './bank-geometry.js'
import { createValley, length, start, dwellings } from './skyline-valley.js'
import { bridgeProfile } from './bridges.js'

const { PI } = Math
const up = vec(0, 1, 0)

function facade(canopy, crown) {
  const rand = rng(120)
  const leaves = paint(512, 512, g => g.drawImage(crown.image, 0, 0, 512, 512))
  const map = paint(512, 512, (g, w, h) => {
    g.fillStyle = '#eee9de'
    g.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 64) {
      const balcony = x % 192 === 0
      for (let y = 0; y < h; y += 64) {
        g.fillStyle = '#777c7d'
        g.fillRect(x, y, 64, 4)
        g.fillStyle = '#303a42'
        g.fillRect(x + 6, y + 6, 50, 42)
        for (let i = 0; i < 3; i++) {
          g.fillStyle = ['#697683', '#889daf', '#3d5161', '#515e6d', '#d3d4cb'][Math.floor(rand() * 5)]
          g.fillRect(x + 8 + 16 * i, y + 12, 14, 34)
        }
        if (balcony) {
          g.fillStyle = '#98998e'
          g.fillRect(x + 2, y + 34, 60, 18)
          g.fillStyle = '#cee1df'
          for (let j = 0; j < 7; j++) g.fillRect(x + 5 + j * 8, y + 34, 2, 14)
          g.fillStyle = '#fffffb'
          g.fillRect(x + 2, y + 49, 60, 7)
        } else if (rand() > .42) {
          g.fillStyle = '#737e82'
          g.fillRect(x + 30, y + 44, 23, 17)
          g.fillStyle = '#efefe9'
          g.fillRect(x + 32, y + 41, 22, 16)
          g.fillStyle = '#999e9e'
          g.fillRect(x + 36, y + 43, 13, 12)
        }
      }
    }
  }, true)
  return new T.ShaderMaterial({
    uniforms: { windows: { value: map }, canopy: { value: canopy }, leaves: { value: leaves } },
    vertexColors: true,
    vertexShader: `
      varying vec2 panel;
      varying vec3 world;
      varying vec3 surface;
      varying float haze;
      void main() {
        vec4 point = modelMatrix * vec4(position, 1.);
        panel = uv;
        world = point.xyz;
        vec3 tint = vec3(.47,.52,.61) + vec3(.68,.61,.47) * max(dot(normal, normalize(vec3(55.,62.,-38.))), 0.);
        surface = tint * color * smoothstep(-53., 34., position.y);
        haze = .035 + .82 * smoothstep(125., 1660., distance(point.xyz, cameraPosition));
        gl_Position = projectionMatrix * viewMatrix * point;
      }
    `,
    fragmentShader: `
      varying vec2 panel;
      varying vec3 surface;
      varying float haze;
      uniform sampler2D windows, canopy, leaves;
      varying vec3 world;
      void main() {
        vec3 color = surface;
        if (panel.x >= 2.) color *= texture2D(windows, panel).rgb;
        if (panel.x < -5.5) {
          vec2 path = panel + vec2(7.,0.);
          float row = .5+.5*cos(path.y*125.);
          float bund = smoothstep(.0,.044,min(min(path.x,1.-path.x),min(path.y,1.-path.y)));
          color *= (.46+texture2D(canopy,world.xz*.021).g*1.76)*mix(.5,.87+.29*row,bund);
        } else if (panel.x < -3.) {
          vec4 leaf = texture2D(leaves,panel + vec2(5.,0.));
          if (leaf.a < .23) discard;
          color *= leaf.rgb * 2.4;
        } else if (panel.x < -1.) {
          vec2 canopyUv = (world.zy + vec2(.31,.77) * world.x) * .061;
          color *= .21 + 3.12 * texture2D(canopy, canopyUv).g;
        }
        float dissolve = smoothstep(1020.,1450.,distance(world,cameraPosition));
        if (dissolve > fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))) discard;
        gl_FragColor = vec4(mix(color, vec3(.331,.444,.523), haze), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}

function building(mesh, { x, z, w, h, d, tint, village }, near) {
  const l = x - w / 2, r = x + w / 2, a = z - d / 2, b = z + d / 2
  function wall(x1, z1, x2, z2, length) {
    mesh.quad(vec(x1, -2, z1), vec(x2, -2, z2), vec(x2, h, z2), vec(x1, h, z1),
      tint, Math.max(.5, Math.round(length / 4) / 8), Math.round((h + 2) / 3.38) / 8)
    // Distinguish textured walls from the roof trim within the same draw.
    for (let i = mesh.uvs.length - 8; i < mesh.uvs.length; i += 2) mesh.uvs[i] += 2
  }
  wall(l, b, r, b, w)
  wall(r, a, l, a, w)
  wall(l, a, l, b, d)
  wall(r, b, r, a, d)
  mesh.quad(vec(l, h, b), vec(r, h, b), vec(r, h, a), vec(l, h, a), 0x959890)
  if (village) {
    mesh.block(x, 2.41, z, w + 2.46, 1.21, d + 2.5, 0x817770, true)
    mesh.block(x, h - .21, z, w + .56, .59, d + .56, 0xccc6af, true)
    return
  }
  mesh.block(x + w * .14, h + 1.72, z, w * .46, 3.44, d * .49, 0xadb2ac, true)
  if (!near) return
  mesh.block(x, h - .47, z, w + .92, 1.01, d + .92, 0xd1cabe, true)
  mesh.block(x - w * .24, h + 1.33, z + d * .26, 3.18, 2.72, 3.1, 0xced1cd, true)
  for (let y = 12; y < h - 1; y += 16) {
    mesh.block(r + .32, y, z, .93, .86, d, tint, true)
  }
}

function taipei101() {
  const tower = new Surface()
  // Flared sections are separated by deep shadow reveals. The east face
  // catches the summer sun and a narrow glass fin continues up each corner.
  function tier(y, height, bottom, top, bright, dark) {
    for (let j = 0; j < 4; j++) {
      const p = (x, u, z) => vec(x, u, z).applyAxisAngle(up, j * PI / 2)
      tower.quad(p(-bottom, y, bottom), p(bottom, y, bottom), p(top, y + height, top),
        p(-top, y + height, top), j === 1 || j === 2 ? bright : dark)
    }
  }
  tier(0, 65, 20, 11, 0x6898a5, 0x345d73)
  for (let i = 1; i < 28; i++) {
    const y = i * 2.3, w = 20.16 - 9 * y / 65
    tier(y, .46, w, w - .06, 0xadc3c9, 0x547883)
  }
  for (let j = 0; j < 8; j++) {
    const y = 65 + j * 16
    tier(y, 14.6, 10.2, 12.92, 0x568b97, 0x2b5369)
    tier(y + 14.6, 1, 13.5, 13.8, 0xa3cacc, 0x709ba6)
    tier(y + 15.6, .4, 13.6, 10.2, 0x406c7d, 0x233d50)
    for (let i = 1; i < 8; i++) {
      const b = 10.28 + i * .34
      tier(y + i * 1.83, .27, b, b + .05, 0x8fb0b5, 0x577c88)
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      tower.tube([vec(10.2 * x, y, 10.2 * z), vec(13.25 * x, y + 15.65, 13.25 * z)],
        .59, x > 0 ? 0xb4cdd0 : 0x6795a5)
      tower.tube([vec(13.21 * x, y + 14, 13.21 * z), vec(14.36 * x, y + 16.7, 14.36 * z)],
        [.68, .35], 0xa3c1c9)
    }
  }
  tier(193, 9, 7.45, 7.45, 0x7498a2, 0x3f6076)
  tier(202, 1.6, 8.15, 8.15, 0x9fc2c5, 0x6d959f)
  tier(203.6, 8.6, 5.26, 4.93, 0x638c96, 0x506d82)
  tower.tube([vec(0, 212, 0), vec(0, 216, 0), vec(0, 223, 0), vec(0, 236, 0), vec(0, 248, 0)],
    [4.95, 4.7, 2.85, 1.6, .41], 0x698996, 12)
  // A fixed plaza and annex on the city side of the dyke. Keep the tower
  // in the world even during the first 360, so it passes behind the rider.
  tower.block(0, 6.6, 0, 68, 14, 63, 0x99a5a9)
  tower.block(0, 14.3, 0, 70, 1.5, 65, 0xced1cb)
  tower.block(0, 18.8, 0, 56, 7.5, 48, 0x597587)
  const material = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float range = gl_FragCoord.z/gl_FragCoord.w;
      outgoingLight = mix(outgoingLight,vec3(.38,.527,.642),smoothstep(90.,2320.,range) * .89);
      #include <opaque_fragment>
    `)
  }
  const landmark = new T.Mesh(tower.geometry(), material)
  landmark.position.set(225, 0, -735)
  landmark.rotation.y = -.58
  return landmark
}

function city(scene, canopy, crown, settlement, crossings) {
  const landmark = taipei101()
  scene.add(landmark)
  const valley = createValley(scene, facade(canopy, crown), building, canopy, settlement, crossings)
  return (z, direction) => {
    landmark.visible = Math.abs(z - landmark.position.z) < 2540
    valley(z, direction)
  }
}

// A filtered, periodic slope field avoids the subpixel flashing that a
// white-noise normal produces at a low camera angle.
function waveMap() {
  const size = 256, rand = rng(3789)
  const heights = new Float32Array(size * size)
  for (const n of [8, 16, 32, 64, 128]) {
    const cells = Float32Array.from({ length: n * n }, () => rand() - .5)
    const sample = (x, y) => cells[(y % n) * n + x % n]
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const u = i * n / size, v = j * n / size, x = Math.floor(u), y = Math.floor(v)
      const a = (u - x) ** 2 * (3 - 2 * (u - x)), b = (v - y) ** 2 * (3 - 2 * (v - y))
      const low = sample(x, y) * (1 - a) + sample(x + 1, y) * a
      const high = sample(x, y + 1) * (1 - a) + sample(x + 1, y + 1) * a
      heights[j * size + i] += ((1 - b) * low + b * high) * 8 / n
    }
  }
  const field = new Uint8ClampedArray(size * size * 4)
  const height = (x, y) => heights[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4
    field[i] = 127.5 + 640 * (height(x + 1, y) - height(x - 1, y))
    field[i + 1] = 127.5 + 640 * (height(x, y + 1) - height(x, y - 1))
    field[i + 2] = 127.5 + 125 * height(x, y)
    field[i + 3] = 255
  }
  const texture = new T.DataTexture(new Uint8Array(field.buffer), size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function reflectedBank(settlement) {
  const rand = rng(114)
  const map = paint(4096, 256, (g, w, h) => {
    for (const { z, d, h: height, tint } of settlement) {
      const x = (-z - start - d / 2) / length * w, width = d / length * w, y = h - 2 * height
      g.fillStyle = '#' + tint.toString(16)
      g.fillRect(x, y, width, h - y)
      g.fillRect(x + width * .24, y - 7, width * .52, 7)
      for (let j = y + 1; j < h; j += 6.75) {
        g.fillStyle = rand() < .6 ? '#253a4d' : '#536276'
        g.fillRect(x + 1, j, width - 2, 4)
      }
    }
    g.fillStyle = '#405b42'
    for (let i = 0; i < w; i++) {
      const d = start + i * length / w
      const height = 10 + 12 * rand() + 159 * Math.exp(-(((d - 8890) / 809) ** 2))
      g.fillRect(i, h - height, 1, height)
    }
  })
  return map
}

function river(scene, sky, settlement, crossings) {
  const decks = [new T.Vector4(), new T.Vector4()]
  const mat = new T.ShaderMaterial({
    uniforms: {
      t: { value: 0 }, ripples: { value: waveMap() }, env: { value: sky },
      skyline: { value: reflectedBank(settlement) }, span: { value: length }, origin: { value: start },
      decks: { value: decks }
    },
    vertexShader: `
      varying vec3 point;
      void main() {
        point = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(point,1.);
      }
    `,
    fragmentShader: `
      varying vec3 point;
      uniform sampler2D ripples, env, skyline;
      uniform float t, span, origin;
      uniform vec4 decks[2];
      void main() {
        vec3 look = normalize(point - cameraPosition);
        float distanceToEye = length(point - cameraPosition);
        vec2 p = point.xz;
        vec2 swivel = mat2(.91,.41,-.41,.91) * p;
        vec3 a = texture2D(ripples, p * vec2(.038,.082) + vec2(.006,-.038) * t).rgb - .5;
        vec3 b = texture2D(ripples, swivel * vec2(.021,.043) - vec2(.013,.017) * t).rgb - .5;
        vec3 c = texture2D(ripples, p.yx * vec2(.006,.015) + vec2(.002,.014) * t).rgb - .5;
        vec2 slope = a.xy * .33 + b.xy * .24 + c.yx * .12;
        vec3 n = normalize(vec3(slope.x,1.,slope.y));
        vec3 ray = reflect(look,n);
        // Match the environment rotation and keep the reflected horizon
        // above the clouds' lower edge even when looking across the river.
        float u = fract(atan(ray.z,ray.x) * .159155 + .5 + .222817);
        float v = .5 + asin(clamp(.21 + .76 * abs(ray.y),0.,1.)) * .31831;
        vec3 sky = texture2D(env,vec2(u,v)).rgb;
        sky = mix(sky * vec3(.69,.88,1.), vec3(.27,.49,.71),.37);
        float bank = ray.x < 0. ? -378. : 70.;
        float path = min(765.,abs(bank - point.x) / max(.02,abs(ray.x)));
        vec2 projected = vec2((-point.z - path * ray.z - origin) / span, (path * abs(ray.y) + point.y) / 128.);
        vec4 city = texture2D(skyline,projected);
        vec3 reflection = mix(sky,city.rgb * .42 + vec3(.037,.092,.145),city.a * .82);
        float g = clamp(dot(n,-look),0.,1.);
        float fresnel = .19 + .81 * pow(1.-g,3.);
        vec3 water = vec3(.014,.117,.157) * (1.08 + c.z * .28 + b.z * .19);
        vec3 color = mix(water,reflection,fresnel);
        float highlight = max(0.,dot(ray,normalize(vec3(-.56,.30,-.78))));
        color += vec3(4.1,3.79,3.25) * pow(highlight,420.) + vec3(.18,.15,.11) * pow(highlight,31.);
        color += vec3(.66,.77,.82) * smoothstep(.17,.29,slope.y - slope.x * .3);
        // Project the bridge deck directly onto the wave-normal field, and
        // cast a broad solar shadow below it without another scene render.
        for (int i = 0; i < 2; i++) {
          vec4 deck = decks[i];
          if (deck.z < .1) continue;
          float delta = deck.x - point.z;
          float bounce = delta / (ray.z + .00001);
          if (bounce > 0. && bounce < 660.) {
            float line = abs(point.y + bounce * ray.y - deck.y + .7);
            vec3 tint = mix(vec3(.114,.129,.147),vec3(.45,.057,.033),deck.w);
            float width = 1.6 + abs(ray.y) * deck.z;
            color = mix(color, tint, (1.-smoothstep(width,width+1.5,line))*.69);
          }
          color *= .56 + .44 * smoothstep(deck.z-.5,deck.z+1.5,abs(delta + .613*(deck.y+.86)));
        }
        color *= .78 + .22 * smoothstep(.3,9.,-34.-point.x);
        color = mix(color,vec3(.407,.554,.694),smoothstep(165.,1320.,distanceToEye));
        if (distanceToEye > 1710.) {
          vec2 horizon = vec2(fract(.722817+atan(look.z,look.x)*.159155),.5+asin(look.y)*.31831);
          color = mix(color, texture2D(env,horizon).rgb*.88, smoothstep(1710.,3840.,distanceToEye));
        }
        gl_FragColor = vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const water = new T.Mesh(new T.PlaneGeometry(610, 25344).rotateX(-PI / 2), mat)
  const coast = new Surface()
  coast.block(-34, -1, 0, 1.1, 2.03, 25344, 0x9b9684)
  const wall = new T.Mesh(coast.geometry(), new T.MeshLambertMaterial({ vertexColors: true }))
  water.position.set(-339, -.86, -6528)
  wall.position.z = -6528
  scene.add(water, wall)
  return (z, t) => {
    mat.uniforms.t.value = t
    let count = 0
    for (const { z: plane, h, edge, type } of crossings) {
      if (z - plane > 935 || z - plane < -300) continue
      decks[count++].set(plane, h, edge, Number(type === 'guandu'))
      if (count === decks.length) break
    }
    while (count < decks.length) decks[count++].set(0, 0, 0, 0)
  }
}

export async function createLight(scene, renderer, crossings = []) {
  const [sky, canopy, crown] = await Promise.all([
    loadHDR(new HDRLoader(), import.meta.env.BASE_URL + 'summer.hdr'),
    new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'bank/skyline-canopy.jpg'),
    new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'bank/crown.webp')
  ])
  sky.mapping = T.EquirectangularReflectionMapping
  scene.environment = scene.background = sky
  scene.backgroundRotation.y = scene.environmentRotation.y = 1.4
  scene.environmentIntensity = .26
  scene.backgroundIntensity = .88
  scene.fog = new T.FogExp2(0xbedcec, .00242)
  const sun = new T.DirectionalLight(0xfff1d5, 4.42)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(2048)
  Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 210 })
  sun.shadow.normalBias = .026
  sun.shadow.bias = -.00018
  sun.shadow.radius = 1.65
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  scene.add(sun, sun.target, new T.HemisphereLight(0xccedff, 0xffd2a9, .56))
  const bridges = crossings.map(bridgeProfile)
  const settlement = dwellings(bridges)
  const skyline = city(scene, canopy, crown, settlement, bridges)
  const water = river(scene, sky, settlement, bridges)
  return (p, f, t) => {
    sun.target.position.copy(p).addScaledVector(f, 9)
    sun.position.copy(sun.target.position).add(vec(55, 62, -38))
    skyline(p.z, f.z)
    water(p.z, t)
  }
}
