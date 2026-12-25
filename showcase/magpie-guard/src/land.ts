import { loadHDR } from '../../_shared/hdr.mjs'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Water } from 'three/addons/objects/Water.js'
import { clamp, deck, height, pond, path, rng, smooth, waterY, type Obstacle } from './terrain'
import { parkShade } from './grove/shade'
import { Batch, vec, dir, up } from './grove/batch'
const V = T.Vector3,
  pi = Math.PI
export const sunDir = new V(-12, 21, -16).normalize()
const rd = rng(582)
function prepare(t: T.Texture, color = false) {
  if (color) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}
export async function light(scene: T.Scene, renderer: T.WebGLRenderer) {
  const hdr = await loadHDR(new HDRLoader(), './maps/sky.hdr')
  hdr.mapping = T.EquirectangularReflectionMapping
  scene.background = hdr
  scene.backgroundRotation.y = 1.617
  scene.backgroundIntensity = 1.28
  scene.environment = hdr
  scene.environmentRotation.copy(scene.backgroundRotation)
  scene.environmentIntensity = 0.31
  const fog = new T.FogExp2(0xcddfe9, 0.0051)
  scene.fog = fog
  const sun = new T.DirectionalLight(0xffe1af, 5.6)
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.35, far: 70 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00018
  sun.shadow.normalBias = 0.009
  sun.shadow.radius = 2.05
  sun.castShadow = true
  const bounce = new T.DirectionalLight(0xffe4bc, 0.48)
  bounce.position.set(-3, 1.1, 2.5)
  scene.add(bounce, sun, sun.target, new T.HemisphereLight(0xcce7ff, 0xd4b67b, 0.85))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  let last = 0
  return (p: T.Vector3, time: number, low: boolean, mobileLow: boolean) => {
    fog.density = 0.0051 - 0.0021 * smooth(14, 70, p.y)
    // The baked canopy shade and the birds' contact shadows stay visible.
    const shadows = !mobileLow
    if (
      renderer.shadowMap.enabled !== shadows ||
      time < last ||
      time - last > (low ? 0.115 : 0.044) ||
      Math.abs(p.x - sun.target.position.x) > 0.8 ||
      Math.abs(p.z - sun.target.position.z) > 0.8 ||
      last === 0
    ) {
      const focus = sun.target.position.set(
        Math.round(p.x * 2) * 0.5,
        clamp(p.y, 0, 3),
        Math.round(p.z * 2) * 0.5,
      )
      sun.position.copy(focus).addScaledVector(sunDir, 36)
      sun.castShadow = renderer.shadowMap.enabled = shadows
      renderer.shadowMap.needsUpdate = shadows
      last = time
    }
  }
}
function ground(scene: T.Scene, m: T.Texture[], windTime: { value: number }, mobileLow: boolean) {
  const [grass, grassN, soil, soilN, brick, brickN] = m
  const mat = new T.MeshStandardMaterial({ map: grass, normalMap: grassN, roughness: 0.86 })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      parkShade: { value: parkShade },
      windTime,
      soil: { value: soil },
      soilN: { value: soilN },
      brick: { value: brick },
      brickN: { value: brickN },
    })
    s.vertexShader =
      'attribute vec3 terrainMask; varying vec3 field; uniform float windTime; varying vec2 shadowUv;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        field=terrainMask;
        float phase=dot(position.xz, vec2(.93,.54))-windTime*2.13;
        vec2 wind=vec2(sin(phase),sin(phase*1.72+position.y*1.43+windTime*.45));
        shadowUv=(position.xz-vec2(.064,.043)*(wind.x+.58*wind.y))/180.+.5;`,
      )
    s.fragmentShader =
      `varying vec3 field; varying vec2 shadowUv; uniform sampler2D parkShade,soil,soilN,brick,brickN;
    ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      vec2 coord=vMapUv;
      vec3 base=texture2D(map,coord*.415).rgb;
      vec3 details=texture2D(soil,coord*.43).rgb;
      vec2 broad=mat2(.102,-.061,.061,.102)*coord;
      vec3 herb=texture2D(map,broad).rgb;
      float litter=min(.35,details.r);
      float grain=herb.g*1.35+base.g*.56;
      float worn=smoothstep(.28,.83,field.x+.46*litter+.19-grain);
      float paved=1.-smoothstep(-.009,.015+min(.16,fwidth(field.y)*.61),field.y+litter*.1+herb.g*.06);
      vec2 br=vec2(.64*coord.x-.22*coord.y,.64*coord.y+.22*coord.x);
      float exposed=smoothstep(.22,.76,field.z+.38*field.x-.15*grain);
      vec3 turf=base*mix(vec3(.33,.54,1.03),vec3(1.12,1.19,.98),exposed);
      turf*=clamp(.39+4.2*herb.g,.49,1.54);
      vec3 clay=texture2D(brick,br).rgb*vec3(1.09,.77,.59)*(.8+.29*field.z);
      vec3 earth=details*vec3(1.13,1.17,1.21);
      diffuseColor.rgb*=mix(mix(turf,earth,worn),clay,paved);
      float light=texture2D(parkShade,shadowUv).r;
      vec3 shade=mix(vec3(.285,.365,.5),vec3(1.),smoothstep(.0,.97,light));
      vec3 soilData=texture2D(soilN,coord*.43).rgb;
      vec3 sodData=texture2D(normalMap,coord*.415).rgb;
      vec2 disturbance=mix(mix(sodData.xy,soilData.xy,worn),texture2D(brickN,br).xy,paved)*2.-1.;
    `,
        )
        .replace(
          '#include <shadowmap_pars_fragment>',
          T.ShaderChunk.shadowmap_pars_fragment.replace(
            'return mix( 1.0, shadow, shadowIntensity );',
            'vec2 edge=abs(shadowCoord.xy-.5); return mix(1.,shadow,shadowIntensity*(1.-smoothstep(.39,.495,max(edge.x,edge.y))));',
          ),
        )
        .replace(
          '#include <opaque_fragment>',
          `
          // A ground model is a rough mixture of many blades facing different
          // directions, so suppress the flat dielectric highlight at grazing angles.
          outgoingLight=(totalDiffuse+totalSpecular*mix(.29,.92,paved))*shade;
          #include <opaque_fragment>
        `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(mix(.55+.45*sodData.z,.87,worn),.62,.99);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          'normal=normalize(tbn*vec3(disturbance*.95,sqrt(1.-min(.9,dot(disturbance,disturbance)))));',
        )
  }
  const turf = new T.Mesh(groundGeometry(mobileLow), mat)
  turf.receiveShadow = true
  scene.add(turf)
  return turf
}
function groundGeometry(mobileLow: boolean) {
  const segments = mobileLow ? 248 : 496
  const g = new T.PlaneGeometry(174, 174, segments, segments).rotateX(-pi / 2),
    p = g.attributes.position
  const mask = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    // Concentrate vertices near the lawn and pond.
    const warp = (n: number) => n * (0.42 + (0.58 * Math.abs(n)) / 87)
    const x = warp(p.getX(i)),
      z = warp(p.getZ(i)),
      y = height(x, z)
    p.setXYZ(i, x, y, z)
    g.attributes.uv.setXY(i, x, -z)
    mask[i * 3] = dirt(x, z)
    mask[i * 3 + 1] = path(x, z)
    mask[i * 3 + 2] = exposure(x, z)
  }
  g.setAttribute('terrainMask', new T.BufferAttribute(mask, 3))
  g.computeVertexNormals()
  return g
}
// Interpolated patches of dry and damp ground shared by the sod and blade roots.
// A separate seed keeps the planting, path and landmark generation unaltered.
const soilRandom = rng(17837)
const cells = Float32Array.from({ length: 256 * 256 }, () => soilRandom())
function variance(x: number, z: number) {
  const a = Math.floor(x),
    b = Math.floor(z)
  const u = smooth(0, 1, x - a),
    v = smooth(0, 1, z - b)
  const i = a & 255,
    j = (a + 1) & 255,
    k = (b & 255) << 8,
    l = ((b + 1) & 255) << 8
  return (
    (1 - v) * (cells[k + i] * (1 - u) + cells[k + j] * u) +
    v * (cells[l + i] * (1 - u) + cells[l + j] * u)
  )
}
function exposure(x: number, z: number) {
  return (
    0.57 * variance(0.18 * x - 1.17, 0.16 * z + 6) +
    0.32 * variance(0.42 * x - 0.27 * z, 0.51 * z + 0.15 * x) +
    0.11 * variance(1.8 * x, 1.6 * z)
  )
}
function dirt(x: number, z: number) {
  const patches = variance(x * 0.56 - z * 0.43, z * 0.47 + x * 0.34)
  const flecks = variance(x * 2.62, z * 2.39)
  const wear = variance(x * 0.175 + 0.54 * patches + 12, z * 0.215 + 0.2 * flecks - 3)
  return Math.max(
    1 - smooth(0.32, 1.5, pond(x, z)),
    (1 - smooth(0.02, 0.16 + 0.47 * patches, path(x, z))) * (0.61 + 0.39 * flecks),
    clamp(0.61 * wear + 0.46 * patches + 0.32 * flecks - 0.47),
  )
}
// Use world-aligned height samples. A snapped toroidal patch follows the bird,
// so the vegetation neither slides underfoot nor needs CPU uploads per step.
function blades(scene: T.Scene) {
  const res = 1024,
    data = new Float32Array(res * res * 4)
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const x = ((i + 0.5) / res - 0.5) * 128,
        z = ((j + 0.5) / res - 0.5) * 128,
        k = (j * res + i) * 4
      data[k] = height(x, z)
      data[k + 1] =
        smooth(0.02, 0.17, path(x, z)) *
        smooth(0.03, 0.36, pond(x, z)) *
        (1 - smooth(0.16, 0.65, dirt(x, z)))
      data[k + 2] = 0.67 * variance(1.37 * x + 0.35 * z, 0.81 * z) + 0.63 * variance(3.9 * x, 3.47 * z)
      data[k + 3] = exposure(x, z)
    }
  const field = new T.DataTexture(data, res, res, T.RGBAFormat, T.FloatType)
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  const g = new T.InstancedBufferGeometry()
  const count = 132000
  const arr = new Float32Array(count * 4)
  for (let i = 0; i < count; i += 4) {
    const x = rd() * 15,
      z = rd() * 15,
      r = rd()
    for (let j = i; j < i + 4; j++)
      arr.set([x + rd() * 0.03, z + rd() * 0.03, rd() * 6.28, r * 0.5 + rd() * 0.5], j * 4)
  }
  g.setAttribute('tuft', new T.InstancedBufferAttribute(arr, 4))
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.61, 0.53, 0, 0.61, 0.53, 0, 0, 1, 0], 3),
  )
  g.setAttribute('normal', new T.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3))
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4])
  g.instanceCount = count
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide })
  const state = {
    parkShade: { value: parkShade },
    clock: { value: 0 },
    fieldTex: { value: field },
    birdP: { value: new V() },
    wake: {
      value: [new T.Vector4(0, -10, 0, 0), new T.Vector4(0, -10, 0, 0), new T.Vector4(0, -10, 0, 0)],
    },
  }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, state)
    s.vertexShader =
      `attribute vec4 tuft; uniform float clock;uniform sampler2D parkShade,fieldTex;uniform vec3 birdP;uniform vec4 wake[3];varying vec3 tint;varying vec2 vein;
    ` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      float box=(gl_InstanceID % 8 < 4)?4.2:19.;
      vec2 p=mod(tuft.xy*(box/15.)-birdP.xz+box*.5,box)-box*.5+birdP.xz;
      vec4 f=texture2D(fieldTex,p/128.+.5);
      vec2 d=p-birdP.xz;
      float edge=1.-smoothstep(.29,.495,length(d)/box);
      float h=(.024+.064*tuft.w+.173*max(0.,f.z-.63))*edge*f.y;
      h*=smoothstep(.095,.30,length(d)+abs(birdP.y-f.x)*1.8)*(.63+f.z*.44);
      float sway=sin(3.3*p.x+2.6*clock+sin(p.y*6.))+sin(p.x-1.7*clock+3.*p.y);
      float t=position.y, a=tuft.z;
      vec2 dir=vec2(cos(a),sin(a));
      vec2 wind=vec2(0.);
      for(int i=0;i<3;i++){
        vec2 v=p-wake[i].xz;float u=1.-smoothstep(.02,.56,length(vec3(v,wake[i].y-f.x)));
        wind+=v/max(.06,length(v))*u*wake[i].w;
      }
      float push=min(1.,length(wind));
      vec2 bend=t*t*h*(dir*(.32+.68*tuft.w)+vec2(.17*sway,.07)+wind*.89);
      float width=edge*f.y*position.x*(.0011+.0027*tuft.w)*mix(1.,1.58,smoothstep(1.,4.,length(d)));
      vec3 transformed=vec3(p.x,f.x-.003+t*h*(1.-.87*push),p.y);
      transformed.xz+=vec2(-dir.y,dir.x)*width+bend;
      vec3 fresh=mix(vec3(.026,.065,.017),vec3(.144,.209,.037),tuft.w*.52+f.a*.46);
      fresh=mix(fresh,vec3(.29,.22,.058),smoothstep(.87,1.,tuft.w+.13*(f.a-.5)));
      vein=vec2(position.x,t);tint=fresh*(.13+.99*t)*(.85+.24*dir.x+.06*sway)*mix(.24,1.,texture2D(parkShade,p/180.+.5).r);
    `,
      )
    s.fragmentShader =
      'varying vec3 tint;varying vec2 vein;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          'float u=vein.x/max(.1,1.-vein.y*.69);float ridge=pow(1.-min(1.,abs(u)),9.);diffuseColor.rgb*=tint*(.9+.21*u+.28*ridge+.075*sin(27.*u+vein.y*5.));',
        )
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nnormal*=faceDirection;',
        )
  }
  const mesh = new T.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  scene.add(mesh)
  return { mesh, state }
}
function scatter(scene: T.Object3D) {
  const obj = new T.Object3D(),
    c = new T.Color()
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0.055, -1, -0.42, 0.14, -0.46, 0.42, 0.2, -0.46, -0.4, 0.04, 0.42, 0.38, 0.15, 0.42, 0, 0.26,
        1, 0, 0.15, 1.25, 0.023, 0.15, 1.25, 0, 0.006, 0,
      ],
      3,
    ),
  )
  geom.setIndex([0, 1, 8, 0, 8, 2, 8, 1, 3, 8, 3, 5, 8, 5, 4, 8, 4, 2, 5, 6, 7])
  geom.computeVertexNormals()
  for (const isLeaf of [true, false]) {
    const mesh = new T.InstancedMesh(
      isLeaf ? geom : new T.IcosahedronGeometry(1, 1),
      new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.92 }),
      isLeaf ? 4500 : 2200,
    )
    mesh.material.onBeforeCompile = (s) => {
      s.uniforms.parkShade = { value: parkShade }
      s.vertexShader =
        'uniform sampler2D parkShade;\n' +
        s.vertexShader.replace(
          '#include <color_vertex>',
          `#include <color_vertex>
         float sky=texture2D(parkShade,instanceMatrix[3].xz/180.+.5).r;
         vColor.rgb*=mix(vec3(.21,.3,.46),vec3(.85),sky);`,
        )
    }
    for (let i = 0; i < mesh.count; i++) {
      const a = rd() * 6.28,
        r = rd() ** 0.89 * 48,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r + 2
      const s = isLeaf ? 0.014 + rd() * 0.032 : 0.005 + rd() ** 2 * 0.027
      obj.position.set(x, height(x, z) + 0.002, z)
      obj.rotation.set(rd() * 0.08, a + rd() * 6.28, rd() * 0.14)
      obj.scale.set(s, 0.46 * s, s * (0.67 + rd() * 0.49))
      obj.updateMatrix()
      c.setHSL(
        isLeaf ? 0.055 + rd() * 0.087 : 0.087,
        isLeaf ? 0.43 + rd() * 0.25 : 0.09,
        0.04 + rd() * 0.22,
      )
      mesh.setMatrixAt(i, obj.matrix)
      mesh.setColorAt(i, c)
    }
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}

// Creeping wood sorrel forms low, irregular colonies along the edge of the
// grassy field. Each plant shares the same mesh and is under 14 cm tall.
function sorrel(scene: T.Object3D) {
  const plant = new Batch(),
    random = rng(5577),
    green = new T.Color(0x648532)
  for (let j = 0; j < 3; j++) {
    const a = j * 2.4
    const head = dir(a, 0.024 + j * 0.014, 0.081 - j * 0.021)
    const stem = dir(a + 1.57, 0.00165)
    const k = plant.wind.length
    plant.vert(stem, up, green)
    plant.vert(stem.clone().negate(), up, green)
    plant.vert(head.clone().sub(stem), up, green)
    plant.vert(head.clone().add(stem), up, green)
    plant.quad(k, k + 1, k + 2, k + 3)
    if (j === 0) {
      const center = head.clone().addScaledVector(up, 0.006)
      const amber = new T.Color(0xe5a129),
        yellow = new T.Color(0xf6d34b)
      for (let i = 0; i < 5; i++) {
        const az = (i * 2 * pi) / 5,
          off = plant.wind.length
        plant.vert(head, up, amber, 1)
        plant.vert(center.clone().add(dir(az - 0.46, 0.011)), up, yellow, 1)
        plant.vert(center.clone().add(dir(az, 0.014, 0.001)), up, yellow, 1)
        plant.vert(center.clone().add(dir(az + 0.46, 0.011)), up, yellow, 1)
        plant.quad(off, off + 1, off + 2, off + 3)
      }
    }
    for (let leaf = 0; leaf < 3; leaf++) {
      const az = a + leaf * 2.094
      const center = head.clone().add(dir(az, 0.014, 0.004))
      const n = dir(az, -0.21, 1).normalize()
      const base = plant.wind.length
      plant.vert(center, n, green.clone().multiplyScalar(0.62))
      const points = [
        [0, 0],
        [0.019, -0.014],
        [0.032, -0.008],
        [0.028, 0],
        [0.032, 0.008],
        [0.019, 0.014],
      ]
      for (let i = 0; i < points.length; i++) {
        const [x, z] = points[i]
        const tip = head
          .clone()
          .add(dir(az, x, x * 0.27 + Math.abs(z) * 0.28))
          .add(dir(az + 1.571, z))
        plant.vert(tip, n, green.clone().multiplyScalar(i === 0 ? 0.25 : 1.25 - 0.17 * j))
        plant.hi.push(base, base + 1 + i, base + 1 + ((i + 1) % points.length))
      }
    }
  }
  const g = plant.geom()
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  material.onBeforeCompile = (s) => {
    s.uniforms.parkShade = { value: parkShade }
    s.vertexShader =
      'uniform sampler2D parkShade;\n' +
      s.vertexShader
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nif(uv.x>.5 && instanceColor.r<1.12)transformed=vec3(0.);',
        )
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
       float through=texture2D(parkShade,instanceMatrix[3].xz/180.+.5).r;
       vColor.xyz*=mix(vec3(.28,.39,.54),vec3(1.),through);`,
        )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;',
    )
  }
  const mesh = new T.InstancedMesh(g, material, 1890)
  mesh.name = '草坪 · 酢漿草'
  mesh.receiveShadow = true
  const root = new T.Object3D(),
    tint = new T.Color()
  let count = 0
  for (let cluster = 0; cluster < 139; cluster++) {
    const az = random() * 2 * pi
    const d = cluster < 50 ? 12.9 + random() * 2.1 : 2 + random() * 12
    const cx = Math.cos(az) * d,
      cz = Math.sin(az) * d
    const size = 0.51 + random() * 0.99
    const spread = 0.18 + random() * 0.62
    const n = 5 + random() * 18
    for (let i = 0; i < n && count < 1890; i++) {
      const a = random() * 2 * pi,
        distance = spread * random()
      const x = cx + Math.cos(a) * distance,
        z = cz + Math.sin(a) * distance
      if (path(x, z) < 0.09 || pond(x, z) < 0.23 || dirt(x, z) > 0.57) continue
      root.position.set(x, height(x, z) - 0.002, z)
      root.rotation.set(random() * 0.21, random() * 2 * pi, random() * 0.17)
      root.scale.setScalar(size * (0.61 + 0.52 * random()))
      root.updateMatrix()
      mesh.setMatrixAt(count, root.matrix)
      mesh.setColorAt(
        count++,
        tint.setRGB(0.68 + random() * 0.58, 0.79 + random() * 0.38, 0.83 + random() * 0.29),
      )
    }
  }
  mesh.count = count
  scene.add(mesh)
}
async function wetland(scene: T.Scene, obs: Obstacle[], wood: T.Texture, woodN: T.Texture) {
  const stones = (await new GLTFLoader().loadAsync('./maps/boulders.glb')).scene.children as T.Mesh[]
  const p = new T.Object3D()
  for (const model of stones) {
    const geo = model.geometry
    geo.center()
    geo.computeBoundingBox()
    const size = geo.boundingBox!.getSize(new V())
    const set = new T.InstancedMesh(geo, model.material, 9)
    for (let i = 0; i < set.count; i++) {
      const a = rd() * pi * 2,
        dx = Math.sin(a) / 0.787,
        dz = Math.cos(a) / 1.15
      let r = 8.75
      for (let j = 0; j < 4; j++) r -= pond(20 + dx * r, -14 + dz * r)
      const x = 20 + dx * r,
        z = -14 + dz * r,
        s = 0.35 + rd() * 0.95
      p.position.set(x, waterY - 0.04, z)
      p.rotation.set(0.12 * rd(), a + rd(), rd() * 0.14)
      p.scale.setScalar(deck(x, z) ? 0 : s / Math.max(size.x, size.z))
      p.updateMatrix()
      set.setMatrixAt(i, p.matrix)
      if (p.scale.x)
        obs.push({
          x,
          z,
          bottom: -1,
          top: p.position.y + size.y * p.scale.y * 0.44,
          r: s * 0.38,
          kind: 'rock',
        })
    }
    set.receiveShadow = true
    scene.add(set)
  }
  const planks = new T.InstancedMesh(
    new T.BoxGeometry(2.06, 0.114, 0.18),
    new T.MeshStandardMaterial({ map: wood, normalMap: woodN, roughness: 0.72, color: 0xdebb9f }),
    84,
  )
  for (let i = 0; i < 84; i++) {
    p.position.set(13.5, 0.067, -6.19 - i * 0.186)
    p.rotation.set(0, 0, 0)
    p.scale.set(1, 1, 1)
    p.updateMatrix()
    planks.setMatrixAt(i, p.matrix)
    planks.setColorAt(i, new T.Color().setScalar(0.67 + rd() * 0.33))
  }
  planks.receiveShadow = true
  planks.castShadow = true
  scene.add(planks)
  const posts = new T.InstancedMesh(new T.CylinderGeometry(0.053, 0.064, 1.35, 10), planks.material, 22)
  for (let i = 0; i < 22; i++) {
    const x = 13.5 + (i % 2 ? 0.94 : -0.94),
      z = -6.24 - 1.52 * Math.floor(i / 2)
    p.position.set(x, -0.21, z)
    p.updateMatrix()
    posts.setMatrixAt(i, p.matrix)
    obs.push({ x, z, bottom: -0.7, top: 0.46, r: 0.06, kind: 'prop' })
  }
  posts.castShadow = true
  posts.receiveShadow = true
  scene.add(posts)
  const pad = new T.CircleGeometry(1, 43, 0.18, pi * 1.9).rotateX(-pi / 2)
  const rim = pad.attributes.position
  rim.setY(0, -0.089)
  for (let i = 1; i < rim.count; i++) {
    const theta = Math.atan2(rim.getZ(i), rim.getX(i))
    const edge = 0.975 + 0.02 * Math.cos(7 * theta) + 0.012 * Math.sin(12 * theta)
    rim.setXYZ(
      i,
      edge * rim.getX(i),
      0.059 * Math.cos(4 * theta) + 0.03 * Math.sin(9 * theta),
      edge * rim.getZ(i),
    )
  }
  pad.computeVertexNormals()
  const lily = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.66 })
  lily.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 blade;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nblade=position.xz;')
    s.fragmentShader =
      'varying vec2 blade;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float r = length(blade);
      float a = atan(blade.y,blade.x)+.04*sin(blade.y*7.)*r;
      float veins = pow(max(0.,cos(19.*a)),28.) + .47*pow(max(0.,cos(57.*a+8.*r)),8.);
      float mask = (1.-smoothstep(.03,.18,fwidth(blade.x)))*smoothstep(.02,.15,r);
      diffuseColor.rgb *= .79+.18*r+.06*sin(a*7.)+.09*sin(r*18.+sin(12.*a))+.57*veins*mask;
      diffuseColor.rgb += vec3(.062,.072,.018)*smoothstep(.925,1.,r);
    `,
      )
  }
  const pads = new T.InstancedMesh(pad, lily, 360)
  pads.receiveShadow = true
  const petals = new T.InstancedMesh(
    new T.SphereGeometry(0.018, 6, 5).scale(0.62, 0.45, 1.66),
    new T.MeshStandardMaterial({ roughness: 0.64 }),
    600,
  )
  let blooms = 0,
    n = 0
  for (let i = 0; i < 36; i++) {
    const a = rd() * pi * 2,
      r = 4 + rd() * 3,
      x = 20 + Math.sin(a) * r * 1.25,
      z = -14 + Math.cos(a) * r * 0.86
    for (let j = 0; j < 10; j++) {
      const xx = x + rd() * 1.5 - 0.75,
        zz = z + rd() * 1.5 - 0.75
      if (pond(xx, zz) > -0.42 || deck(xx, zz)) continue
      p.position.set(xx, waterY + 0.013 + rd() * 0.014, zz)
      p.rotation.set(rd() * 0.064, rd() * 6.28, rd() * 0.045)
      const s = rd() * 0.117 + 0.063
      p.scale.set(s, 0.28 * s, s * 0.95)
      p.updateMatrix()
      pads.setMatrixAt(n, p.matrix)
      pads.setColorAt(n++, new T.Color().setHSL(0.226 + rd() * 0.081, 0.56, 0.055 + rd() * 0.08))
      if (j === 0)
        for (let k = 0; k < 16; k++) {
          const yaw = k * 2.399,
            t = k / 16
          p.position.set(
            xx + 0.029 * Math.sin(yaw) * (1 - t),
            waterY + 0.044 + t * 0.01,
            zz + 0.029 * Math.cos(yaw) * (1 - t),
          )
          p.rotation.set(-0.27 - t, yaw, 0, 'YXZ')
          p.scale.setScalar(1.28)
          p.updateMatrix()
          petals.setMatrixAt(blooms, p.matrix)
          petals.setColorAt(
            blooms++,
            new T.Color().lerpColors(new T.Color(0xffdcea), new T.Color(0xef568e), t),
          )
        }
    }
  }
  pads.count = n
  petals.count = blooms
  scene.add(pads, petals)
  const normal = new Uint8Array(256 * 256 * 4)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const i = (x + 256 * y) * 4,
        u = (2 * pi * x) / 256,
        v = (2 * pi * y) / 256
      normal[i] =
        128 + 17 * Math.cos(5 * u + 6 * v) + 5 * Math.sin(17 * u + 23 * v) + 8 * Math.sin(9 * u - v)
      normal[i + 1] =
        128 +
        21 * Math.cos(6 * v + Math.sin(2 * u)) +
        12 * Math.sin(8 * u - 18 * v) +
        5 * Math.cos(16 * u + 25 * v)
      normal[i + 2] = 250
      normal[i + 3] = 255
    }
  const tex = prepare(new T.DataTexture(normal, 256, 256))
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  const lake = new Water(new T.PlaneGeometry(25.9, 20), {
    textureWidth: 512,
    textureHeight: 384,
    waterNormals: tex,
    sunDirection: sunDir,
    sunColor: 0xffeac9,
    waterColor: 0x164746,
    distortionScale: 0.62,
    fog: true,
  })
  lake.rotation.x = -pi / 2
  lake.position.set(20, waterY, -14)
  scene.add(lake)
  const shader = lake.material as T.ShaderMaterial
  shader.uniforms.size.value = 23
  shader.uniforms.drop = { value: new T.Vector3(0, 0, -50) }
  shader.uniforms.mobileLow = { value: false }
  shader.fragmentShader =
    'uniform vec3 drop; uniform bool mobileLow;\n' +
    shader.fragmentShader
      .replace('vec3 reflectionSample =', 'vec3 reflectionSample = mobileLow ? vec3(.32,.49,.61) :')
      .replace(
        'vec3 diffuseLight =',
        'float age=time-drop.z;vec2 delta=worldPosition.xz-drop.xy;float len=length(delta); surfaceNormal.xz+=delta/(len+.01)*sin(54.*len-age*25.)*.21*exp(-abs(len-age*4.)*8.-max(0.,age)*7.);surfaceNormal=normalize(surfaceNormal);vec3 diffuseLight =',
      )
      .replace('0.02 + 0.98', '0.27 + 0.73')
      .replace('diffuseLight * 0.3', 'diffuseLight * 0.095')
  const reflect = lake.onBeforeRender.bind(lake)
  let next = 0,
    clock = 0,
    interval = 0.06
  lake.onBeforeRender = (...args) => {
    // Avoid rendering the whole park a second time for the reflection.
    if (shader.uniforms.mobileLow.value) return
    if (clock >= next) {
      next = clock + interval
      reflect(...args)
    }
  }
  return {
    update(time: number, c: T.PerspectiveCamera, low: boolean, mobileLow: boolean) {
      shader.uniforms.mobileLow.value = mobileLow
      if (mobileLow) {
        shader.uniforms.eye.value.copy(c.position)
        next = 0
      }
      clock = time
      interval = c.position.distanceTo(lake.position) < 15 ? (low ? 0.065 : 0.029) : low ? 0.32 : 0.14
      shader.uniforms.time.value = time * 0.28
    },
    ripple(pos: T.Vector3) {
      shader.uniforms.drop.value.set(pos.x, pos.z, clock * 0.28)
    },
  }
}
export async function createLand(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  obs: Obstacle[],
  mobileLow: boolean,
) {
  const basis = new KTX2Loader().setTranscoderPath('./basis/').detectSupport(renderer)
  const jpg = new T.TextureLoader()
  const m = await Promise.all(
    [
      'grass.webp',
      'grass-n.webp',
      'earth.jpg',
      'earth-n.jpg',
      'brickc.ktx2',
      'brickn.ktx2',
      'woodc.ktx2',
      'woodn.ktx2',
    ].map(async (name, i) =>
      prepare(await (name.endsWith('ktx2') ? basis : jpg).loadAsync('./maps/' + name), !(i % 2)),
    ),
  )
  basis.dispose()
  const wet = wetland(scene, obs, m[6], m[7])
  const grass = blades(scene)
  const turf = ground(scene, m, grass.state.clock, mobileLow)
  const details = new T.Group()
  scatter(details)
  sorrel(details)
  details.visible = !mobileLow
  scene.add(details)
  const water = await wet
  const u = grass.state
  let w = 0
  return {
    ripple: water.ripple,
    setMobileLow(on: boolean) {
      mobileLow = on
      details.visible = !on
      turf.geometry.dispose()
      turf.geometry = groundGeometry(on)
    },
    wake(p: T.Vector3) {
      u.wake.value[w++ % 3].set(p.x, p.y, p.z, 1)
    },
    update(dt: number, time: number, c: T.PerspectiveCamera, player: T.Vector3, low: boolean) {
      u.clock.value = time
      u.birdP.value.copy(player)
      for (const sample of u.wake.value) sample.w = Math.max(0, sample.w - dt * 2.6)
      grass.mesh.visible = player.y < 12
      grass.mesh.geometry.instanceCount = mobileLow ? 20000 : low ? 82000 : 132000
      water.update(time, c, low, mobileLow)
    },
  }
}
