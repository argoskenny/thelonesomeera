import {
  IcosahedronGeometry,
  DoubleSide,
  Group,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  type Material,
  type Texture,
} from 'three'
import type { Library, Palette } from './finishes'
import { box, child, contact, grid, mesh, rod, turn, V, type Point } from './geometry'
import { piana } from './objects'
import { batch, ceramic, olive, vessel } from './props'
import { sella } from './sella'
import { Palette as Materials } from './finishes'

// Baked-in architectural lighting in model coordinates. It remains continuous
// across panel seams as the camera moves past the mullions.
function lining(texture: Texture, tint: string, repeats: number, vertical = false, roughness = 0.79) {
  const mat = new MeshStandardMaterial({ map: texture, color: tint, roughness })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { density: { value: repeats }, vertical: { value: vertical ? 1 : 0 } })
    shader.vertexShader =
      'varying vec3 point; varying vec3 axis;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      point=(modelMatrix*vec4(position,1.)).xyz;
      axis=abs(mat3(modelMatrix)*normal);
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 point; varying vec3 axis;
      uniform float density,vertical;
      float halo(vec3 p, vec3 center,vec3 size) {
        vec3 q=(p-center)/size;
        return 1./pow(1.+dot(q,q),2.);
      }
      ` +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 plane=axis.y>.66?point.xz:(axis.z>.63?point.xy:point.zy);
        vec3 texel=texture2D(map,mix(plane.xy,plane.yx,vertical)*density).rgb;
        float gray=dot(texel,vec3(.24,.67,.09));
        diffuseColor.rgb*=mix(texel,vec3(gray),.37*vertical);
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        vec3 p=point;
        float cove=halo(p,vec3(-1.1,1.69,-.91),vec3(1.16,.67,.29));
        cove+=halo(p,vec3(1.35,2.,-.78),vec3(.62,.98,.35));
        cove+=halo(p,vec3(-2.96,.87,-1.98),vec3(1.53,1.18,1.48));
        cove+=halo(p,vec3(4.62,.96,.56),vec3(1.43,1.49,1.4));
        cove+=halo(p,vec3(5.86,1.2,-1.43),vec3(.77,1.41,1.04));
        cove+=halo(p,vec3(-3.17,.015,1.33),vec3(.7,1.8,.74))*2.16;
        cove+=halo(p,vec3(.4,.22,1.36),vec3(2.6,.4,1.68))*.97;
        float floorShadow=.83+.17*smoothstep(0.,.24,abs(p.y));
        float base=min(abs(p.z+.96),min(abs(p.z+2.98),abs(p.x-6.06)));
        float corner=.64+.36*smoothstep(0.,.42,base);
        float led=halo(p,vec3(4.42,1.64,-.84),vec3(1.7,.46,.32));
        float shelf=(1.-smoothstep(-.873,-.545,p.z))*smoothstep(-1.34,-.99,p.z)
          *smoothstep(.0,.47,p.y)*(1.-smoothstep(2.14,2.28,p.y))
          *((1.-smoothstep(.7,.92,abs(p.x+.886)))+(1.-smoothstep(1.21,1.38,abs(p.x-4.613))));
        led+=shelf*exp(-9.*mod(.631-p.y,.495))*37.;
        outgoingLight*=mix(floorShadow,corner,step(.67,axis.y));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.52,.187)*(1.61*cove+led);
        #include <opaque_fragment>
      `,
        )
  }
  return mat
}

function glass(lib: Library) {
  return new ShaderMaterial({
    uniforms: { rays: { value: lib.env } },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader: `
      varying vec3 eye,worldNormal,where;
      void main() {
        vec4 p=modelMatrix*vec4(position,1.);
        where=p.xyz;
        eye=p.xyz-cameraPosition;
        worldNormal=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader: `
      varying vec3 eye,worldNormal,where;
      uniform sampler2D rays;
      vec2 pano(vec3 direction){
        return vec2(atan(direction.z,direction.x)*.159155+.5,asin(clamp(direction.y,-1.,1.))*.31831+.5);
      }
      void main(){
        vec3 N=normalize(worldNormal);
        vec3 I=normalize(eye);
        N=faceforward(N,I,N);
        vec3 R=reflect(I,N), T=refract(I,N,.6579);
        float f=.041+.959*pow(1.-abs(dot(I,N)),5.);
        vec3 light=texture2D(rays,pano(R)).rgb;
        light+=texture2D(rays,pano(T)).rgb*.074;
        float seam=pow(max(0.,1.-abs(.26-where.x*.6+where.y*.27-where.z)*.49),2.);
        vec3 l=mix(vec3(.054,.036,.028),light,clamp(.38+f,0.,1.));
        gl_FragColor=vec4(l,.044+.18*seam+.25*f);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

function curtain(root: Group, x: number, z: number, width: number, mat: Material, angle = 0) {
  const pleats = grid(
    15,
    130,
    (s, t) => {
      const bend = t * 51.6 + s * 0.46
      const wave = Math.sin(bend)
      const h = 0.012 + 2.35 * s
      return [
        V(
          width * (t - 0.5) * (1.09 - 0.19 * s),
          h + 0.023 * (1 - s) * Math.cos(t * 17),
          wave * 0.048 + 0.02 * Math.sin(bend * 2.04) + 0.081 * (1 - s) ** 2,
        ),
        t,
        s,
        0.74 + 0.21 * wave,
      ]
    },
    false,
  )
  mesh(root, pleats, mat, x, 0, z).rotation.y = angle
}

// River stones with a flattened, water-worn profile. The blades all share a
// single material and are batched with their neighbours before the first draw.
function garden(shell: Group, rock: Material, gravel: Material) {
  const x = -3.46,
    z = 1.343
  const soil = mesh(
    shell,
    turn(
      [
        [-0.011, 0.001, 0.001],
        [-0.011, 1.158, 1.082],
        [0.014, 1.164, 1.084],
        [0.054, 0.658, 0.64],
        [0.067, 0.001, 0.001],
      ],
      75,
    ),
    gravel,
    x,
    0,
    z,
  )
  soil.scale.z = 0.96
  for (let i = 0; i < 93; i++) {
    const a = 2.39996 * i
    const r = i < 4 ? [0.73, 0.52, 0.79, 0.88][i] : 1.029 * Math.sqrt((i - 3) / 90)
    const profile = new IcosahedronGeometry(1, i < 4 ? 3 : 1)
    const points = profile.attributes.position
    for (let j = 0; j < points.count; j++) {
      const u = points.getX(j),
        v = points.getY(j),
        w = points.getZ(j)
      const d =
        1 + 0.11 * Math.sin(4 * u + 3 * w + i) * Math.cos(v * 3 + 1.07 * i) + 0.033 * Math.sin(7 * v + 4 * w)
      points.setXYZ(j, u * d, v * d, w * d)
    }
    const boulder = mesh(
      shell,
      profile,
      i % 3 ? rock : gravel,
      x + Math.sin(a) * r,
      0.046,
      z + Math.cos(a) * r * 0.91,
    )
    const size = i < 4 ? 0.213 + 0.048 * Math.cos(i * 5.2) : 0.026 + 0.071 * Math.sin(i * 0.72) ** 2
    boulder.scale.set(size * 1.46, size * 0.76, size * 1.09)
    boulder.rotation.set(0.26 * Math.sin(i), i * 0.42, 0.2 * Math.cos(a))
  }
  const sedge = new MeshStandardMaterial({
    color: '#777549',
    side: DoubleSide,
    roughness: 0.92,
    vertexColors: true,
  })
  for (let i = 0; i < 22; i++) {
    const angle = i * 0.46,
      r = 0.59 + Math.sin(i * 8.55) * 0.26
    const rootX = x + Math.sin(angle) * r,
      rootZ = z + Math.cos(angle) * r
    for (let k = 0; k < 13; k++) {
      const phase = k * 2.4 + 0.12 * i,
        growth = 0.137 + 0.187 * Math.cos(i * 2.71 + k) ** 2
      const blade = grid(
        4,
        1,
        (s, t) => {
          const tilt = 0.035 + s * s * 0.126,
            edge = (t - 0.5) * 0.027 * (1 - 0.98 * s * s)
          const dx = Math.sin(phase),
            dz = Math.cos(phase)
          return [
            V(dx * tilt + dz * edge, growth * (s - 0.34 * s * s), dz * tilt - dx * edge),
            t,
            s,
            0.36 + 0.6 * s,
          ]
        },
        false,
      )
      mesh(shell, blade, sedge, rootX, 0.035, rootZ)
    }
  }
}

export function architecture(lib: Library, p: Palette) {
  const group = new Group()
  group.name = 'Casa sul lago'
  const shell = child(group, 'Shell')
  const plaster = lining(lib.get('stone')!, '#80797a', 0.83)
  const floor = lining(lib.get('stone')!, '#baaca1', 0.86)
  const wood = lining(lib.get('timber')!, '#a2a6a5', 0.95, true, 0.58)
  const grey = lining(lib.get('fleece')!, '#766859', 4.7)
  const canvas = lining(lib.get('fleece')!, '#ffeddd', 5.3)
  const marsh = lining(lib.get('fleece')!, '#7a734d', 5.7)
  const metal = new MeshStandardMaterial({ color: '#3e2b1c', metalness: 0.7, roughness: 0.31 })
  const light = new MeshStandardMaterial({ color: '#ffbf75', emissive: '#ffa34d', emissiveIntensity: 3.9 })
  const bronze = new MeshStandardMaterial({ color: '#bc8865', metalness: 0.78, roughness: 0.43 })
  const white = ceramic('#ddc5a6')
  const clay = ceramic('#73422c')
  const black = ceramic('#27180e')
  const pane = glass(lib)
  const gauze = new MeshStandardMaterial({
    color: '#f6e1ba',
    roughness: 0.82,
    side: DoubleSide,
    vertexColors: true,
  })
  const block = (material: Material, size: Point, at: Point, bevel = 0.003) =>
    box(shell, material, size, at, bevel, 1)
  const height = 2.42
  const panel = (x: number, z: number, w: number, depth: number, mat: Material = wood) =>
    block(mat, [w, height, depth], [x, height * 0.5, z], 0.005)
  const window = (x: number, z: number, w: number, angle = 0, bars = 1) => {
    const frame = child(shell, 'Glazing')
    frame.position.set(x, 0, z)
    frame.rotation.y = angle
    const glass = mesh(frame, new PlaneGeometry(w, height), pane, 0, height * 0.5, 0)
    glass.castShadow = false
    for (let i = 0; i <= bars; i++)
      box(frame, metal, [0.032, height, 0.051], [w * (i / bars - 0.5), height * 0.5, 0], 0.004, 1)
    for (const y of [0.014, height - 0.014]) box(frame, metal, [w, 0.028, 0.046], [0, y, 0], 0.004, 1)
  }

  // A cut travertine plinth. The negative joint under the floor is 9 mm deep.
  block(plaster, [11.44, 0.255, 6.16], [0.959, -0.191, -0.227], 0.018)
  block(black, [11.407, 0.01, 6.122], [0.959, -0.059, -0.227])
  block(floor, [11.44, 0.042, 6.16], [0.959, -0.033, -0.227])
  block(marsh, [5.02, 0.012, 2.83], [0.203, -0.006, 0.878], 0.006)
  for (let i = 0; i < 3; i++) {
    for (const z of [-0.507, 2.267]) block(grey, [5.018, 0.0016, 0.009], [0.203, 0.0003, z + (i - 1) * 0.013])
  }
  panel(0.98, -3.057, 10.633, 0.224, plaster)
  panel(-3.98, -2.878, 0.16, 0.344, plaster)
  panel(-3.98, -0.968, 0.16, 0.321, plaster)
  panel(-0.968, -2.043, 0.119, 1.991, plaster)
  panel(6.172, -0.376, 0.25, 5.4, plaster)
  panel(1.92, -1.014, 8.34, 0.16, wood)
  panel(3.111, 0.716, 0.187, 3.42, plaster)
  panel(-2.026, -0.912, 0.498, 0.083, plaster)
  panel(6.03, 2.23, 0.204, 0.207, wood)
  panel(0.548, -2.461, 0.092, 1.136)
  panel(3.326, -2.182, 0.102, 1.752)
  panel(4.632, -1.826, 1.22, 0.138)
  panel(-1.361, -0.94, 0.132, 0.286)
  window(-3.984, -1.956, 1.581, Math.PI / 2, 1)
  window(-3.125, -0.84, 1.527, 0, 1)
  window(-2.304, 0.692, 3.194, Math.PI / 2, 2)
  window(-1.697, 2.31, 1.203, 0, 1)
  window(4.659, 2.289, 2.86, 0, 2)
  for (const [x, w] of [
    [0.379, 5.655],
    [4.677, 3.044],
  ]) {
    block(plaster, [w, 0.091, 0.168], [x, 2.383, 2.301])
    block(metal, [w, 0.016, 0.169], [x, 2.333, 2.299])
  }
  block(plaster, [0.197, 0.091, 3.454], [-2.302, 2.383, 0.718])
  block(plaster, [0.178, 0.161, 1.981], [-3.98, 2.354, -1.9])
  block(plaster, [1.723, 0.158, 0.154], [-3.116, 2.351, -0.826])
  block(wood, [2.58, 0.095, 1.933], [4.562, 2.396, -1.998])
  curtain(shell, -2.18, -0.38, 0.91, gauze, Math.PI / 2)
  curtain(shell, -3.827, -2.512, 0.594, gauze, Math.PI / 2)
  curtain(shell, -3.809, -1.288, 0.35, gauze, Math.PI / 2)

  // The woven artwork on the plaster wall is a crop of the same room.
  const image = lib.get('villa')
  if (image) {
    const tapestry = image.clone()
    tapestry.colorSpace = SRGBColorSpace
    tapestry.offset.set(0.576, 0.591)
    tapestry.repeat.set(0.218, 0.322)
    tapestry.needsUpdate = true
    block(plaster, [2.316, 2.312, 0.059], [1.203, 1.166, -0.899])
    block(bronze, [1.539, 1.207, 0.066], [1.223, 1.723, -0.827])
    const canvasArt = mesh(
      shell,
      new PlaneGeometry(1.509, 1.182),
      new MeshBasicMaterial({
        map: tapestry,
        color: '#ffcf94',
        toneMapped: false,
      }),
      1.223,
      1.723,
      -0.784,
    )
    canvasArt.castShadow = false
    canvasArt.userData.disposeMaps = [tapestry]
  }
  const bookColors = [grey, white, black, clay, wood, canvas]
  for (const [cx, w] of [
    [-0.886, 1.787],
    [4.613, 2.667],
  ]) {
    block(wood, [w, 0.26, 0.39], [cx, 0.141, -0.735])
    for (let i = 0; i < 4; i++) {
      const y = 0.641 + i * 0.495
      block(wood, [w, 0.039, 0.275], [cx, y, -0.793])
      block(light, [w - 0.084, 0.006, 0.013], [cx, y - 0.022, -0.73])
      for (let j = 0; j < 7; j++) {
        const height = 0.183 + 0.138 * Math.abs(Math.sin(j * 3 + i))
        const x = cx + w * (i % 2 ? 0.069 : -0.425) + j * 0.061
        const book = block(
          bookColors[(i * 3 + j) % 6],
          [0.056, height, 0.142],
          [x, y + 0.021 + height / 2, -0.781],
        )
        if (j === 6) {
          book.position.x += 0.057
          book.rotation.z = 0.258
        }
      }
      if (i < 3)
        vessel(
          shell,
          i === 1 ? clay : white,
          cx + (i % 2 ? -0.42 : 0.547),
          y + 0.02,
          -0.758,
          0.75 + i * 0.138,
        )
    }
  }
  // Sleeping alcove with bedside light and an edge-stitched coverlet.
  block(wood, [1.747, 0.215, 1.828], [-2.449, 0.158, -1.985], 0.042)
  block(canvas, [1.817, 0.269, 1.825], [-2.449, 0.394, -1.986], 0.083)
  block(grey, [1.91, 0.222, 0.987], [-2.449, 0.499, -1.634], 0.085)
  for (const x of [-2.885, -2.031])
    block(white, [0.732, 0.23, 0.432], [x, 0.612, -2.538], 0.098).rotation.x = -0.198
  block(wood, [0.536, 0.345, 0.469], [-3.621, 0.193, -2.415])
  rod(shell, bronze, [-3.589, 0.389, -2.375], [-3.589, 0.767, -2.375], 0.019)
  mesh(
    shell,
    turn(
      [
        [0, 0.01, 0.01],
        [0.015, 0.158, 0.158],
        [0.074, 0.139, 0.139],
        [0.114, 0.046, 0.046],
        [0.12, 0.004, 0.004],
      ],
      48,
    ),
    light,
    -3.589,
    0.704,
    -2.375,
  )
  // The terrace and dining room share the same joinery vocabulary.
  const dining = piana(new Materials(lib, ['oak', 'oak']), false)
  dining.position.set(4.679, 0, 0.824)
  dining.rotation.y = -0.14
  dining.scale.setScalar(0.91)
  group.add(dining)
  for (const [x, z, a] of [
    [4.21, 0.018, 0.16],
    [5.031, 0.143, -0.126],
    [4.087, 1.452, 3.56],
    [5.064, 1.59, 2.95],
  ]) {
    const chair = sella(p, false).root
    chair.position.set(x, 0, z)
    chair.scale.setScalar(0.771)
    chair.rotation.y = a
    batch(chair)
    group.add(chair)
  }
  vessel(shell, clay, 4.722, 0.671, 0.797, 0.88)
  olive(group, [4.722, 0.855, 0.797], 0.818)
  for (const x of [4.026, 5.194]) rod(shell, metal, [x, 1.646, 0.84], [x, 2.421, 0.84], 0.005, 0.005, 6)
  block(metal, [1.895, 0.06, 0.071], [4.637, 1.643, 0.84])
  block(light, [1.838, 0.018, 0.047], [4.637, 1.611, 0.84])
  contact(group, 4.619, 0.8, 3.72, 2.97, 0.52, 0.77)

  // Dry garden. The foliage shares one leaf buffer and one branch buffer.
  garden(shell, plaster, grey)
  olive(group, [-3.46, 0.02, 1.337], 1.918, true)
  contact(group, -3.36, 1.321, 3.16, 2.879, 0.71)
  for (const [x, y, z, brightness] of [
    [-3, 1.296, -1.81, 4.41],
    [4.615, 1.434, 0.781, 3.64],
    [-3.409, 0.336, 1.826, 1.63],
  ]) {
    const glow = new PointLight('#ffb258', brightness, 3.38, 1.87)
    glow.position.set(x, y, z)
    shell.add(glow)
  }
  batch(shell)
  batch(dining)
  return { group }
}
