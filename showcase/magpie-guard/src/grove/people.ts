import * as T from 'three'
import { height } from '../terrain'
import { Frame } from './kit'
import { Batch, vec, dir, rgb, type C, type Section } from './batch'

function person(
  b: Batch,
  f: Frame,
  shirt: C,
  shorts: C,
  cap: C | undefined,
  running = false,
  rest = false,
) {
  const skin = rgb(rest ? 0xb88867 : 0xba8563),
    hair = rgb(rest ? 0xaaa9a0 : 0x322b25)
  const shoe = rgb(rest ? 0x40362a : 0xf0eee8),
    sock = rgb(0xcdc7b9),
    trim = rgb(0x503b32)
  let limb = 0
  const at = (x: number, y: number, z: number) =>
    f.at(x, y - (rest ? 0.36 : 0), z + (running ? (y - 0.9) * 0.116 : rest ? -(y - 0.8) * 0.12 : 0))
  function tube(nodes: Section[], c: C, n = 7, ratio = 1) {
    const start = b.wind.length
    b.sweep(nodes, n, c)
    for (let i = start; i < b.wind.length; i++) {
      b.wind[i] = limb
      if (ratio !== 1) {
        const k = i * 3,
          j = Math.floor((i - start) / (n + 1)),
          p = nodes[j][0]
        const delta = (b.pos[k] - p.x) * f.x.x + (b.pos[k + 2] - p.z) * f.x.z
        b.pos[k] += f.x.x * delta * (ratio - 1)
        b.pos[k + 2] += f.x.z * delta * (ratio - 1)
      }
    }
  }
  tube(
    [
      [at(0, 0.735, 0), 0.086],
      [at(0, 0.811, 0), 0.127],
      [at(0, 0.936, 0), 0.116],
      [at(0, 0.985, 0), 0.099],
    ],
    shorts,
    10,
    1.27,
  )
  tube(
    [
      [at(0, 0.881, 0), 0.132],
      [at(0, 0.926, 0.005), 0.135],
      [at(0, 1, 0.011), 0.127],
      [at(0, 1.142, 0.012), 0.136],
      [at(0, 1.223, 0), 0.133],
      [at(0, 1.321, 0), 0.117],
      [at(0, 1.368, 0), 0.066],
    ],
    shirt,
    12,
    1.41,
  )
  tube(
    [
      [at(0, 1.29, 0), 0.064],
      [at(0, 1.458, 0.013), 0.057],
    ],
    skin,
    8,
  )
  tube(
    [
      [at(0, 1.404, 0.065), 0.028],
      [at(0, 1.466, 0.038), 0.084],
      [at(0, 1.516, 0.02), 0.107],
      [at(0, 1.596, 0.017), 0.092],
      [at(0, 1.63, 0.011), 0.02],
    ],
    skin,
    10,
    0.82,
  )
  tube(
    [
      [at(0, 1.466, -0.043), 0.064],
      [at(0, 1.543, -0.018), 0.095],
      [at(0, 1.599, 0.012), 0.102],
      [at(0, 1.636, 0.006), 0.075],
      [at(0, 1.651, 0.006), 0.013],
    ],
    hair,
    9,
    0.89,
  )
  // Profile, ears, brow, collar and the silver wire frame on older visitors.
  tube(
    [
      [at(0, 1.523, 0.112), 0.009],
      [at(0, 1.486, 0.143), 0.015],
      [at(0, 1.481, 0.113), 0.011],
    ],
    skin,
    6,
  )
  tube(
    [
      [at(-0.02, 1.452, 0.116), 0.003],
      [at(0, 1.45, 0.122), 0.004],
      [at(0.02, 1.452, 0.116), 0.003],
    ],
    rgb(0x854134),
    5,
  )
  tube(
    [
      [at(0, 1.346, 0), 0.085],
      [at(0, 1.362, 0), 0.077],
      [at(0, 1.37, 0), 0.07],
    ],
    shirt.clone().multiplyScalar(0.61),
    10,
    1.19,
  )
  const band = shirt.clone().multiplyScalar(1.16)
  for (const s of [-1, 1]) {
    tube(
      [
        [at(s * 0.08, 1.485, 0.008), 0.006],
        [at(s * 0.086, 1.511, 0.011), 0.018],
        [at(s * 0.083, 1.531, 0.008), 0.007],
      ],
      skin,
      6,
    )
    tube(
      [
        [at(s * 0.022, 1.514, 0.124), 0.003],
        [at(s * 0.037, 1.516, 0.121), 0.006],
        [at(s * 0.05, 1.516, 0.112), 0.002],
      ],
      trim,
      5,
    )
    tube(
      [
        [at(s * 0.017, 1.533, 0.122), 0.003],
        [at(s * 0.045, 1.535, 0.113), 0.004],
        [at(s * 0.062, 1.532, 0.1), 0.003],
      ],
      hair,
      5,
    )
    if (rest) {
      const frame: Section[] = Array.from({ length: 10 }, (_, i) => {
        const a = (6.283185 * i) / 9
        return [
          at(
            s * (0.038 + 0.03 * Math.cos(a)),
            1.518 + 0.021 * Math.sin(a),
            0.136 - 0.01 * Math.cos(a),
          ),
          0.0026,
        ]
      })
      tube(frame, rgb(0x534f43), 4)
      tube(
        [
          [at(s * 0.066, 1.53, 0.126), 0.003],
          [at(s * 0.093, 1.527, 0.012), 0.003],
        ],
        trim,
        4,
      )
    }
    if (running) {
      tube(
        [
          [at(0.116 * s, 1.344, -0.031), 0.013],
          [at(0.161 * s, 1.315, -0.036), 0.016],
          [at(0.194 * s, 1.268, -0.031), 0.018],
        ],
        band,
        5,
      )
      tube(
        [
          [at(0.176 * s, 1.311, 0.003), 0.012],
          [at(0.14 * s, 1.216, 0.053), 0.008],
          [at(0.108 * s, 0.917, 0.072), 0.01],
        ],
        band,
        5,
      )
    }
  }
  if (!running && !rest) {
    const bag = rgb(0x56483a)
    tube(
      [
        [at(0.141, 1.302, -0.078), 0.017],
        [at(0.126, 1.359, 0), 0.019],
        [at(0.063, 1.257, 0.133), 0.017],
        [at(-0.133, 0.957, 0.103), 0.015],
      ],
      bag,
      6,
    )
    tube(
      [
        [at(-0.151, 0.867, 0.078), 0.056],
        [at(-0.177, 0.907, 0.079), 0.088],
        [at(-0.149, 0.974, 0.071), 0.071],
      ],
      bag,
      8,
    )
    tube(
      [
        [at(-0.146, 0.952, 0.071), 0.091],
        [at(-0.148, 0.965, 0.071), 0.083],
      ],
      rgb(0xad956b),
      8,
    )
  }
  if (cap) {
    tube(
      [
        [at(0, 1.556, 0.005), 0.122],
        [at(0, 1.626, 0.005), 0.115],
        [at(0, 1.658, 0.005), 0.068],
        [at(0, 1.672, 0.005), 0.012],
      ],
      cap,
      10,
      0.91,
    )
    f.box(b, 0, 1.556, 0.127, 0.158, 0.013, 0.111, cap, 0.089)
  }
  for (const s of [-1, 1]) {
    limb = rest ? 0 : s
    const hip = at(0.09 * s, 0.842, 0)
    const knee = rest ? f.at(0.134 * s, 0.442, 0.45) : at(0.11 * s, 0.44, 0.031)
    const ankle = rest ? f.at(0.134 * s, 0.1, 0.474) : at(0.091 * s, 0.101, -0.01)
    if (running) {
      tube(
        [
          [hip, 0.091],
          [hip.clone().lerp(knee, 0.71), 0.082],
        ],
        shorts,
      )
      tube(
        [
          [hip.clone().lerp(knee, 0.68), 0.064],
          [knee, 0.058],
          [knee.clone().lerp(ankle, 0.43), 0.054],
          [ankle, 0.031],
        ],
        skin,
      )
      tube(
        [
          [ankle.clone().lerp(knee, 0.33), 0.044],
          [ankle, 0.045],
        ],
        sock,
      )
    } else
      tube(
        [
          [hip, 0.091],
          [hip.clone().lerp(knee, 0.36), 0.089],
          [knee, 0.071],
          [knee.clone().lerp(ankle, 0.32), 0.068],
          [ankle, 0.056],
        ],
        shorts,
      )
    tube(
      [
        [ankle.clone().addScaledVector(f.z, -0.057), 0.043],
        [ankle.clone().add(vec(0, -0.032, 0)), 0.065],
        [
          ankle
            .clone()
            .addScaledVector(f.z, 0.13)
            .add(vec(0, -0.054, 0)),
          0.048,
        ],
        [
          ankle
            .clone()
            .addScaledVector(f.z, 0.164)
            .add(vec(0, -0.059, 0)),
          0.01,
        ],
      ],
      shoe,
    )
    tube(
      [
        [
          ankle
            .clone()
            .addScaledVector(f.z, -0.05)
            .add(vec(0, -0.077, 0)),
          0.016,
        ],
        [ankle.clone().add(vec(0, -0.08, 0)), 0.02],
        [
          ankle
            .clone()
            .addScaledVector(f.z, 0.131)
            .add(vec(0, -0.08, 0)),
          0.017,
        ],
      ],
      rgb(0x494843),
      6,
      2.6,
    )
    limb = rest ? 0 : s * 2
    const shoulder = at(0.178 * s, 1.286, 0)
    const elbow = at(0.208 * s, 1.049, running ? -0.09 : rest ? 0.02 : -0.021)
    const hand = at(
      0.194 * s,
      running ? 1.074 : rest ? 0.924 : 0.809,
      running ? 0.18 : rest ? 0.269 : 0.058,
    )
    tube(
      [
        [shoulder.clone().add(vec(0, 0.057, 0)), 0.004],
        [shoulder.clone().add(vec(0, 0.032, 0)), 0.061],
        [shoulder, 0.078],
        [shoulder.clone().lerp(elbow, 0.59), 0.067],
      ],
      shirt,
    )
    tube(
      [
        [shoulder.clone().lerp(elbow, 0.55), 0.05],
        [elbow, 0.042],
        [hand, 0.032],
        [
          hand
            .clone()
            .addScaledVector(f.z, 0.043)
            .add(vec(0, -0.018, 0)),
          0.038,
        ],
        [
          hand
            .clone()
            .addScaledVector(f.z, 0.052)
            .add(vec(0, -0.064, 0)),
          0.017,
        ],
      ],
      skin,
    )
  }
}
export function seated(b: Batch, f: Frame) {
  person(b, f, rgb(0xc0d1bf), rgb(0x4c4c43), undefined, false, true)
}
export function walkers(scene: T.Scene) {
  const colors = [0x837968, 0x605e63, 0xe3e1ce, 0xc86e54, 0x41596d, 0x81acaf, 0xa38eb7, 0xb99969]
  const walkers: T.Mesh[] = []
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  const clock = { value: 0 }
  for (const m of [mat, depth]) {
    m.onBeforeCompile = (s) => {
      s.uniforms.wtime = clock
      s.vertexShader =
        'uniform float wtime; attribute float flutter; attribute vec2 gait;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        float phase=wtime*gait.x+gait.y;
        float jog=step(8.,gait.x);
        float wave=sin(phase)*(.32+.25*jog);
        float front=sign(flutter);
        float pivot=abs(flutter)>1.5?1.286:.84;
        if(abs(flutter)>.5){
          if(abs(flutter)<1.5&&position.y<.443) {
            float flex=max(0.,front*cos(phase))*(.29+.82*jog);
            transformed.yz=vec2(.44,.031)+mat2(cos(flex),sin(flex),-sin(flex),cos(flex))*(transformed.yz-vec2(.44,.031));
          }
          float a=front*wave*(abs(flutter)>1.5?-1.12:1.);
          transformed.yz=vec2(pivot,0.)+mat2(cos(a),sin(a),-sin(a),cos(a))*(transformed.yz-vec2(pivot,0.));
        }
        transformed.y+=cos(phase*2.)*(.017+.021*jog)-.016;
      `,
        )
    }
  }
  for (let i = 0; i < 8; i++) {
    const b = new Batch(),
      run = i % 3 === 1
    person(
      b,
      new Frame(),
      rgb(colors[i]),
      rgb(run ? 0x36596a : 0x48464b),
      i % 3 !== 0 ? rgb(i === 1 ? 0x903b26 : 0xe6e4d2) : undefined,
      run,
    )
    const geo = b.geom(true)
    const gait = new Float32Array(b.wind.length * 2)
    for (let k = 0; k < b.wind.length; k++) {
      gait[2 * k] = run ? 9.1 : 5.46
      gait[2 * k + 1] = i * 2.44
    }
    geo.setAttribute('gait', new T.BufferAttribute(gait, 2))
    const mesh = new T.Mesh(geo, mat)
    mesh.customDepthMaterial = depth
    mesh.scale.setScalar(0.94 + (i % 4) * 0.041)
    mesh.receiveShadow = true
    mesh.name = run ? '環園慢跑' : '午後散步'
    scene.add(mesh)
    walkers.push(mesh)
  }
  return (time: number, camera: T.PerspectiveCamera, low: boolean) => {
    clock.value = time
    walkers.forEach((mesh, i) => {
      const radius = (i % 3 === 0 ? 16.43 : 40.96) + (i % 2 === 0 ? 0.45 : -0.45)
      const rate = (i % 3 === 1 ? 2.86 : 1.18) / radius
      // Inner-ring pedestrians turn around before the eastern pond edge.
      const a =
        i % 3 === 0
          ? 2.24 + 2.36 * Math.sin((time * rate) / 2.36 + i * 0.715)
          : time * rate + i * 2.92
      const facing = i % 3 === 0 && Math.cos((time * rate) / 2.36 + i * 0.715) < 0 ? -1 : 1
      const p = dir(a, radius)
      mesh.position.set(p.x, height(p.x, p.z) + 0.012, p.z)
      mesh.rotation.y = (facing < 0 ? Math.PI : 0) - a
      const d = mesh.position.distanceToSquared(camera.position)
      mesh.castShadow = d < 26 ** 2
      // These eight walkers stay on their paths even when quality changes.
      mesh.visible = true
    })
  }
}
