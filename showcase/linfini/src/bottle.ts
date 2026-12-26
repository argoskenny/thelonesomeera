import * as T from 'three'
import { createHardware } from './hardware'
import { cutCrystal, foil } from './crystal'
import { createLiquid, minRise } from './liquid'
import vertexShader from './vessel.vert?raw'
import fragmentShader from './vessel.frag?raw'

export const scents = [
  { name: 'Noir', bounce: 4.3, dye: 0xff8509, metal: 0xffd897, absorb: [5.5, 9, 15] },
  { name: 'Rose', bounce: 2.65, dye: 0xff517f, metal: 0xffd4b9, absorb: [0.45, 3.8, 2.25] },
  { name: 'Azur', bounce: 0.62, dye: 0x4ebdf9, metal: 0xe4f6ff, absorb: [3.3, 1.6, 0.56] },
  { name: 'Ambre', bounce: 0.91, dye: 0xff930c, metal: 0xffdc8d, absorb: [0.72, 2.54, 8] },
]

export function dipTube() {
  const stem = new T.CatmullRomCurve3([
    new T.Vector3(0, 0.015, 0),
    new T.Vector3(0, -0.45, 0),
    new T.Vector3(0.056, -1.31, 0),
    new T.Vector3(0.19, -1.99, 0.08),
  ])
  return new T.TubeGeometry(stem, 36, 0.014, 12)
}

export function createBottle(env: T.DataTexture, fine: boolean, halfFloat: boolean) {
  const target = new T.WebGLRenderTarget(1, 1, { type: halfFloat ? T.HalfFloatType : T.UnsignedByteType })
  const core = new T.Scene(),
    root = new T.Group(),
    body = new T.Group()
  const print = foil()
  const fluid = cutCrystal('juice', fine)
  const liquid = createLiquid(fluid)
  const uniforms = {
    letters: { value: print.texture },
    inside: { value: target.texture },
    lightMap: { value: env },
    foreground: { value: null as T.Texture | null },
    foregroundZ: { value: null as T.DepthTexture | null },
    background: { value: null as T.Texture | null },
    backgroundZ: { value: null as T.DepthTexture | null },
    toFront: { value: new T.Matrix4() },
    toBack: { value: new T.Matrix4() },
    mirrored: { value: 0 },
    bounce: { value: 1 },
    satin: { value: null as T.Texture | null },
    decoration: { value: 0 },
    botanicalExposure: { value: new T.Vector2() },
    clockTime: { value: 0 },
    studioAngle: { value: 0 },
    absorb: { value: new T.Vector3() },
    dye: { value: new T.Color() },
    noir: { value: 1 },
    metal: { value: new T.Color() },
    sweep: { value: -3 },
    slope: { value: liquid.slope },
    modes: { value: liquid.modes },
  }
  function optic(name: string) {
    const { inside, ...common } = uniforms
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: name === 'OUTER' ? uniforms : common,
      defines: { [name]: 1, MIN_RISE: minRise, HIGH_SAMPLES: fine },
      side: name === 'BACK' ? T.BackSide : T.FrontSide,
    })
  }
  const hull = cutCrystal('shell', fine)
  const cavity = new T.Mesh(cutCrystal('well', fine), optic('WELL'))
  cavity.material.side = T.BackSide
  core.add(new T.Mesh(hull, optic('BACK')), cavity)
  const juice = new T.Mesh(fluid, optic('LIQUID'))
  core.add(juice)
  const straw = new T.Mesh(
    dipTube(),
    new T.MeshStandardMaterial({
      color: 0xfff4dc,
      metalness: 0.58,
      roughness: 0.19,
      transparent: true,
      depthTest: false,
    }),
  )
  core.environment = env
  core.add(straw)
  body.add(new T.Mesh(hull, optic('OUTER')))
  const hardware = createHardware()
  body.add(hardware.root)
  body.position.y = 0.6475
  root.add(body)
  core.matrixAutoUpdate = false

  function select(id: number, ml: number) {
    const scent = scents[id]
    uniforms.absorb.value.fromArray(scent.absorb)
    uniforms.noir.value = id === 0 ? 1 : 0
    uniforms.dye.value.setHex(scent.dye)
    uniforms.metal.value.setHex(scent.metal)
    straw.material.opacity = id === 0 ? 0.002 : 0.058
    hardware.select(id)
    print.write(scent.name, ml)
  }
  function interior(renderer: T.WebGLRenderer, camera: T.Camera) {
    body.updateWorldMatrix(true, false)
    core.matrix.copy(body.matrixWorld)
    core.matrixWorldNeedsUpdate = true
    renderer.setRenderTarget(target)
    renderer.clear()
    renderer.render(core, camera)
  }
  select(0, 100)
  return { root, select, hardware, target, uniforms, interior, liquid }
}
