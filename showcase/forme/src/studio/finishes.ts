import {
  Color,
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector4,
  type WebGLRenderer,
} from 'three'
import { clamp, ease } from '../score'

export const stills = [
  'gallery',
  'atrium',
  'walnut',
  'oak',
  'leather',
  'boucle',
  'metal',
  'dawn',
  'villa',
  'gold',
  'night',
] as const
const maps = ['timber', 'oak-grain', 'hide', 'fleece', 'stone'] as const
export type Still = (typeof stills)[number]
type MapName = (typeof maps)[number] | 'brushed'
const isMap = (k: string) => (maps as readonly string[]).includes(k)

function aluminium() {
  const w = 512,
    h = 512
  const bytes = new Uint8Array(w * h * 4)
  let seed = 41
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  for (let j = 0; j < h; j++) {
    const shade = 184 + random() * 45
    for (let i = 0; i < w; i++) {
      const value = shade + 22 * random()
      bytes.set([value, value, value, 255], 4 * (j * w + i))
    }
  }
  const tex = new DataTexture(bytes, w, h)
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Linear HDR panorama of the studio. Distant bronze walls, stone bounce,
// a clerestory, two tall side windows and a narrow reflector behind the lens.
export function daylight() {
  const w = 512,
    h = 256,
    px = new Uint16Array(w * h * 4)
  const half = DataUtils.toHalfFloat
  for (let j = 0; j < h; j++) {
    const v = (j / h - 0.5) * Math.PI
    for (let i = 0; i < w; i++) {
      const a = (i / w - 0.5) * 2 * Math.PI
      const x = Math.cos(a) * Math.cos(v),
        y = Math.sin(v),
        z = Math.sin(a) * Math.cos(v)
      const pane = (d: number, edge: number) => ease(edge + 0.025, edge - 0.025, Math.abs(d))
      const window =
        x < 0
          ? pane(z / x + 0.18, 1.08) *
            pane(y / x + 0.4, 1.02) *
            (1 - 0.98 * pane(z / x + 0.22, 0.038)) *
            (1 - 0.96 * pane(z / x - 0.49, 0.026))
          : 0
      const strip = z < 0 ? pane(x / z - 0.43, 0.23) * pane(y / z + 0.5, 0.73) : 0
      const returnLight = x > 0 ? pane(z / x - 0.65, 0.12) * pane(y / x - 0.54, 0.8) : 0
      const ceiling = y > 0 ? pane(x / y + 0.4, 0.48) * pane(z / y + 0.03, 0.32) : 0
      const glow = 0.095 + 0.075 * y + 0.085 * Math.abs(x)
      const light = 4.7 * window + 5 * strip + 2 * returnLight + 2.9 * ceiling
      const floor = clamp(-y) * 0.44
      const k = (j * w + i) * 4
      px[k] = half(glow + light + floor)
      px[k + 1] = half(0.84 * glow + 0.97 * light + 0.75 * floor)
      px[k + 2] = half(0.68 * glow + 0.9 * light + 0.54 * floor)
      px[k + 3] = half(1)
    }
  }
  const tex = new DataTexture(px, w, h, RGBAFormat, HalfFloatType)
  tex.mapping = EquirectangularReflectionMapping
  tex.needsUpdate = true
  return tex
}

export class Library {
  private textures = new Map<string, Texture>()
  private jobs = new Map<string, Promise<Texture>>()
  private loader = new TextureLoader()
  private disposed = false
  private buffered = new Set<Still>()
  private head = 0
  readonly env = daylight()
  constructor() {
    const metal = aluminium()
    metal.wrapS = metal.wrapT = MirroredRepeatWrapping
    metal.colorSpace = SRGBColorSpace
    this.textures.set('brushed', metal)
  }
  load(key: MapName | Still) {
    const existing = this.jobs.get(key)
    if (existing) return existing
    const job = this.loader
      .loadAsync(`${import.meta.env.BASE_URL}images/${key}.webp`)
      .then(async (map: Texture) => {
        if (isMap(key)) {
          map.wrapS = map.wrapT = MirroredRepeatWrapping
          map.colorSpace = SRGBColorSpace
          map.anisotropy = 4
        } else if (typeof createImageBitmap === 'function') {
          try {
            // The browser can decode and flip photographic plates off the render thread.
            map.image = await createImageBitmap(map.image as HTMLImageElement, { imageOrientation: 'flipY' })
            map.flipY = false
          } catch {
            /* Some web views only support HTMLImageElement as a texture. */
          }
        }
        if (this.disposed) this.release(map)
        else this.textures.set(key, map)
        return map
      })
      .catch((err) => {
        this.jobs.delete(key)
        throw err
      })
    this.jobs.set(key, job)
    return job
  }
  get(key: MapName | Still) {
    return this.textures.get(key)
  }
  async prepare(portrait: boolean, notify: (progress: number) => void) {
    const needs = [...maps, portrait ? ('atrium' as const) : ('gallery' as const)]
    let ready = 0
    await Promise.all(
      needs.map(async (key) => {
        await this.load(key)
        notify(++ready / needs.length)
      }),
    )
  }
  async warm() {
    const queue: Still[] = [
      'walnut',
      'villa',
      'dawn',
      'gold',
      'night',
      'leather',
      'oak',
      'boucle',
      'metal',
      'atrium',
      'gallery',
    ]
    const next = async () => {
      while (queue.length && !this.disposed) {
        const id = queue.shift()!
        try {
          await this.load(id)
        } catch {
          if (!this.disposed) await this.load(id).catch(() => {})
        }
      }
    }
    await Promise.all([next(), next(), next()])
  }
  // Keep only nearby full-screen plates resident. Stagger transfers when
  // looking ahead, in either scroll direction.
  buffer(gl: WebGLRenderer, t: number, portrait: boolean, clock: number) {
    if (clock < this.head) return
    const keep: Still[] = []
    if (t < 2.8) keep.push(portrait ? 'atrium' : 'gallery')
    if (t > 1.46 && t < 7.7) keep.push('walnut', 'oak', 'leather', 'boucle', 'metal')
    if (t > 10.05 && t < 13.51) keep.push('leather')
    if (t > 10.57 && t < 15.41) keep.push('dawn', 'villa')
    if (t > 12.15) keep.push('gold', 'night')
    for (const id of stills) {
      if (!keep.includes(id) && this.buffered.delete(id)) this.get(id)?.dispose()
    }
    const id = keep.find((key) => !this.buffered.has(key) && this.get(key))
    if (id) {
      gl.initTexture(this.get(id)!)
      this.buffered.add(id)
      this.head = clock + 0.11
    } else this.head = clock + 0.052
  }
  private release(t: Texture) {
    t.dispose()
    if (typeof ImageBitmap !== 'undefined' && t.image instanceof ImageBitmap) t.image.close()
  }
  dispose() {
    this.disposed = true
    for (const t of this.textures.values()) this.release(t)
    this.env.dispose()
    this.textures.clear()
    this.jobs.clear()
  }
}

// Map, tint, microsurface roughness, metalness, relief, repeats per metre.
type FinishSpec = [MapName, string, number, number, number, number]
const specs = {
  walnut: ['timber', '#e2f2f9', 0.465, 0, 0.34, 1],
  oak: ['oak-grain', '#fff5e7', 0.49, 0, 0.105, 1.32],
  cocoa: ['hide', '#edbb9b', 0.545, 0, 1.14, 5.4],
  leather: ['hide', '#78797b', 0.38, 0, 1.5, 5.4],
  boucle: ['fleece', '#eef1f4', 0.91, 0, 0.91, 9.8],
  olive: ['fleece', '#868466', 0.86, 0, 1.13, 9.8],
  clay: ['fleece', '#b1774e', 0.87, 0, 0.91, 6],
  metal: ['brushed', '#fefaf6', 0.275, 0.91, 0.21, 2],
  bronze: ['brushed', '#c09266', 0.3, 0.88, 0.3, 2],
  carbon: ['timber', '#534c4e', 0.43, 0, 0.17, 1],
  stone: ['stone', '#f6f4ef', 0.47, 0, 0.15, 1.65],
} satisfies Record<string, FinishSpec>
export type Finish = keyof typeof specs
export type Pair = [Finish, Finish]

const varying = `varying vec3 restPos;
varying vec3 restNormal;
`
const noise = `
uniform sampler2D secondMap;
uniform vec3 tintA, tintB;
uniform vec4 aFinish,bFinish;
uniform float ratio;
vec3 fibre(sampler2D skin, float repeats){
  if(repeats<4.)return texture2D(skin,vMapUv*repeats).rgb;
  vec3 w=pow(abs(restNormal),vec3(6.));
  w/=max(.00001,w.x+w.y+w.z);
  vec3 q=restPos*repeats;
  if(repeats>6.) q+=.056*sin(q.zxy*11.+sin(q.yzx*7.))+.116*sin(q.yzx*3.);
  return texture2D(skin,q.xy).rgb*w.z + texture2D(skin,q.zy).rgb*w.x + texture2D(skin,q.xz).rgb*w.y;
}
`

// Blend both BSDF parameters and height, so reflections move with the finish.
export class Surface {
  readonly mat: MeshStandardMaterial
  private readonly uniforms
  private from: Finish
  private to: Finish
  private start = -10
  private readonly lib: Library
  constructor(lib: Library, initial: Finish) {
    this.lib = lib
    this.from = this.to = initial
    const [key, tint, rough, metal, height, repeats] = specs[initial]
    this.mat = new MeshStandardMaterial({ map: lib.get(key) ?? null, vertexColors: true })
    const u = (this.uniforms = {
      secondMap: { value: lib.get(key)! },
      tintA: { value: new Color(tint) },
      tintB: { value: new Color(tint) },
      aFinish: { value: new Vector4(rough, metal, height, repeats) },
      bFinish: { value: new Vector4(rough, metal, height, repeats) },
      ratio: { value: 1 },
    })
    this.mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u)
      shader.vertexShader =
        varying +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
         restPos = position; restNormal = normal;`,
        )
      shader.fragmentShader =
        varying +
        shader.fragmentShader
          .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + noise)
          .replace(
            '#include <map_fragment>',
            `
          vec3 s1=ratio<1.?fibre(map,aFinish.w):vec3(0.);
          vec3 s2=ratio>0.?fibre(secondMap,bFinish.w):s1;
          vec3 detail=mix(s1,s2,ratio);
          vec4 params=mix(aFinish,bFinish,ratio);
          vec3 albedo=mix(s1*tintA,s2*tintB,ratio);
          diffuseColor.rgb*=albedo+vec3(.0026,.002,.0017);
          float lum=dot(detail,vec3(.25,.62,.13));
        `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            'float roughnessFactor=clamp(params.x-.09*lum,.16,1.);',
          )
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=params.y;')
          .replace(
            '#include <normal_fragment_maps>',
            `
          vec3 dx=normalize(dFdx(-vViewPosition)),dy=normalize(dFdy(-vViewPosition));
          vec3 tangentX=cross(dy,normal),tangentY=cross(normal,dx);
          float det=dot(dx,tangentX);
          vec2 dh=vec2(dFdx(lum),dFdy(lum))*params.z;
          normal=normalize((abs(det)+.03)*normal-sign(det)*(dh.x*tangentX+dh.y*tangentY));
        `,
          )
          .replace(
            '#include <lights_physical_fragment>',
            `
          #include <lights_physical_fragment>
          material.specularColor*=mix(vec3(.49,.405,.33),vec3(1.),params.y);
        `,
          )
    }
  }
  set(next: Finish, time: number, instant = false) {
    const u = this.uniforms
    if (next !== this.to) {
      if (u.ratio.value > 0.5) this.from = this.to
      this.to = next
      const [a, ca, ...pa] = specs[this.from],
        [b, cb, ...pb] = specs[this.to]
      this.mat.map = this.lib.get(a)!
      u.secondMap.value = this.lib.get(b)!
      u.tintA.value.set(ca)
      u.tintB.value.set(cb)
      u.aFinish.value.set(...pa)
      u.bFinish.value.set(...pb)
      this.start = time
    }
    u.ratio.value = instant ? 1 : ease(0, 0.58, time - this.start)
    if (u.ratio.value === 1 && this.from !== this.to) {
      this.from = this.to
      this.mat.map = u.secondMap.value
      u.tintA.value.copy(u.tintB.value)
      u.aFinish.value.copy(u.bFinish.value)
    }
  }
}

export class Palette {
  readonly wood: Surface
  readonly soft: Surface
  readonly ink = new MeshStandardMaterial({ color: '#24170e', roughness: 0.6 })
  readonly thread = new MeshStandardMaterial({ color: '#946142', roughness: 0.83 })
  readonly metal = new MeshStandardMaterial({ color: '#f3ddc3', metalness: 0.95, roughness: 0.26 })
  private readonly extras = new Map<Finish, Surface>()
  constructor(
    readonly lib: Library,
    pair: Pair,
  ) {
    this.wood = new Surface(lib, pair[0])
    this.soft = new Surface(lib, pair[1])
  }
  fixed(key: Finish) {
    if (!this.extras.has(key)) this.extras.set(key, new Surface(this.lib, key))
    return this.extras.get(key)!.mat
  }
  update(pair: Pair, clock: number, quiet: boolean) {
    this.wood.set(pair[0], clock, quiet)
    this.soft.set(pair[1], clock, quiet)
    this.thread.color.lerp(
      new Color(pair[1] === 'boucle' ? '#d6c9b6' : pair[1] === 'leather' ? '#5d5652' : '#916750'),
      quiet ? 1 : 0.15,
    )
  }
}
