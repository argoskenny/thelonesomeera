import { Color, Group, MeshBasicMaterial, PointLight, Scene, Vector2, Vector3 } from 'three'
import { finish, furnished } from '../catalogue'
import { ease, mix, sequence, type Score } from '../score'
import { Library, Palette } from './finishes'
import { box, child, mesh, turn, V } from './geometry'
import { aim, blendPose, frame, type Studio } from './lens'
import { lume, nodo, riva } from './objects'
import { sella } from './sella'
import { batch, ceramic, stillLife, throwBlanket } from './props'
import { architecture } from './architecture'

const markers = [V(0.12, 0.368, 0.128), V(0.085, 0.572, 0.013), V(0, 1.38, 0.15), V(0.086, 0.349, 0.104)]
const skylight = ['#ffeedc', '#ffddae', '#ffaf55', '#bbe1ff'].map((c) => new Color(c))
const sky = ['#cfe3ff', '#ffebd6', '#ffe0c7', '#aac3e9'].map((c) => new Color(c))
export function resetLight(stage: Studio) {
  stage.sun.color.set('#ffdfbb')
  stage.fill.color.set('#ffefe3')
  stage.bounce.color.set('#fff2e8')
  stage.scene.environmentRotation.y = 0
  stage.ground.visible = true
  stage.sun.shadow.normalBias = 0.0016
  stage.sun.shadow.bias = -0.00016
}

export class House {
  group = new Group()
  private glazing = child(this.group, 'Window shadows')
  private interior = child(this.group, 'Salon')
  private palettes: Palette[]
  private sets: Group[]
  private lamp: ReturnType<typeof lume>
  private table: Group
  private bulb = new PointLight('#ffad56', 0, 4.8, 1.7)
  private downlight = new PointLight('#ffb367', 0, 4.8, 1.74)
  private model?: ReturnType<typeof architecture>
  private palette: Palette
  private warm = new Color('#ffcb91')
  cut = 0
  constructor(private lib: Library) {
    this.palettes = furnished.map((id, i) => new Palette(lib, finish(id, [1, 3, 4, 1][i])))
    this.palette = new Palette(lib, ['walnut', 'stone'])
    const chair = sella(this.palettes[0], false)
    chair.explode([0, 0, 0, 0, 0])
    this.lamp = lume(this.palettes[2], false)
    this.sets = [
      chair.root,
      riva(this.palettes[1], false, true),
      this.lamp.root,
      nodo(this.palettes[3], false),
    ]
    throwBlanket(this.sets[1], this.palette)
    const cup = turn(
      [
        [0, 0.004, 0.004],
        [0, 0.029, 0.029],
        [0.013, 0.045, 0.045],
        [0.065, 0.06, 0.06],
        [0.067, 0.058, 0.058],
        [0.064, 0.054, 0.054],
        [0.016, 0.039, 0.039],
        [0.014, 0.001, 0.001],
      ],
      48,
    )
    mesh(this.sets[3], cup, ceramic('#c69a6d'), 0, 0.488, 0)
    this.table = stillLife(this.palette)
    this.sets.forEach((o) => batch(o))
    this.interior.add(...this.sets, this.table, this.bulb, this.downlight)
    this.downlight.position.set(-0.44, 2.25, 1.92)
    this.group.visible = false
    const caster = new MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    for (let i = -2; i <= 4; i++) {
      const bar = box(this.glazing, caster, [0.06, 5, 0.074], [-3.17, 2.47, i * 1.13 + 0.29], 0.004, 1)
      bar.receiveShadow = false
    }
  }
  build() {
    if (this.model) return
    this.model = architecture(this.lib, this.palette)
    this.model.group.visible = false
    this.group.add(this.model.group)
  }
  compile(stage: Studio) {
    const environment = new Scene()
    environment.environment = stage.scene.environment
    environment.add(stage.sun.clone(), stage.fill.clone(), stage.bounce.clone())
    const visible = this.group.visible
    const shell = this.model?.group.visible
    this.group.visible = true
    if (this.model) this.model.group.visible = true
    const ready = stage.gl.compileAsync(this.group, stage.camera, environment)
    this.group.visible = visible
    if (this.model) this.model.group.visible = shell ?? false
    return ready
  }
  hotspot(i: number, target: Vector3) {
    return target.copy(markers[i]).applyMatrix4(this.sets[i].matrixWorld)
  }
  separate(shell: boolean) {
    if (this.model) this.model.group.visible = shell
    for (const item of this.sets) item.visible = !shell
    this.table.visible = !shell
  }
  draw(stage: Studio, s: Score, pointer: Vector2, clock: number, finishes: number[], selected = -1) {
    const { day, pull, quiet } = s
    const { camera, ground, sun, fill, bounce, scene } = stage
    const aspect = camera.aspect
    const cut = (this.cut = quiet ? Number(pull > 0.5) : ease(0.001, 0.206, pull))
    const portrait = ease(1.31, 0.66, aspect) * (1 - cut)
    const shift = ease(1.72, 1.21, aspect) * (1 - cut)
    const [chair, sofa, lamp, side] = this.sets
    chair.position.set(-1.396 + 0.476 * shift + 0.207 * portrait, 0, 1.221 + 0.864 * portrait)
    chair.rotation.y = 0.948 + 0.09 * portrait
    sofa.position.set(0.644 + 0.065 * portrait, 0, -0.056)
    sofa.rotation.y = -0.086 - 0.1 * portrait
    lamp.position.set(2.428 - 0.479 * shift - 0.59 * portrait, 0, -0.298 - 0.605 * shift)
    side.position.set(-1.187 + 0.084 * shift + 0.375 * portrait, 0, 0.025 + 0.476 * portrait)
    this.table.position.set(0.211 + 0.267 * portrait, 0, 1.183 + 0.589 * portrait)
    this.table.rotation.y = -0.065 - 0.105 * portrait
    this.table.scale.setScalar(0.958 - 0.116 * portrait)
    for (let i = 0; i < this.sets.length; i++) {
      const id = furnished[i]
      this.sets[i].visible = selected !== id
      this.palettes[i].update(finish(id, finishes[id]), clock, quiet)
    }
    const point = ease(1.25, 2.96, day)
    this.lamp.light.emissiveIntensity = 0.045 + point * 0.9
    this.lamp.light.emissive.set('#ffb453')
    this.bulb.position.copy(lamp.position)
    this.bulb.position.y = 1.32
    this.bulb.intensity = 0.044 + point * 4.75
    this.downlight.intensity = 0.13 + point * 3.24
    this.glazing.visible = day > 0.16 && day < 2.76 && pull < 0.005
    this.glazing.position.z = -0.982 + day * 0.41
    const part = Math.min(Math.floor(day), 2)
    sun.color
      .copy(skylight[part])
      .lerp(skylight[part + 1], day - part)
      .lerp(this.warm, cut)
    fill.color
      .copy(sky[part])
      .lerp(sky[part + 1], day - part)
      .lerp(this.warm, cut)
    bounce.color.copy(this.warm)
    const shade = (...values: number[]) => sequence(day, ...values)
    sun.position.set(
      -6,
      shade(3.32, 3.86, 1.49, 3.62) + cut * 3.1,
      shade(-0.5, -1.24, -2.8, -0.9) + cut * 5.2,
    )
    sun.intensity = shade(1.41, 3.6, 7.83, 0.28) + 0.694 * cut
    fill.intensity = shade(0.47, 0.26, 0.185, 0.075) + cut * 0.07
    bounce.intensity = shade(0.224, 0.25, 0.31, 0.134) + cut * 0.11
    scene.environmentRotation.y = shade(0.295, 0.106, -0.16, -0.45) + pointer.x * 0.085
    scene.environmentIntensity = shade(0.347, 0.286, 0.199, 0.108) + cut * 0.017
    sun.shadow.radius = shade(16, 9, 4, 15)
    sun.shadow.normalBias = 0.0038
    sun.shadow.bias = -0.00019
    stage.setFrustum(pull > 0.001 ? 7 : 3.36)
    ground.position.y = 0.0001
    ground.visible = cut < 0.98
    ground.material.opacity = shade(0.27, 0.47, 0.7, 0.35) * (1 - cut)
    const track = quiet ? 0 : 1 - s.enter
    const lensHeight = Math.max(3.41, (5.87 - 1.17 * shift - 1.192 * portrait) / aspect)
    const travel = quiet ? 0 : day / 3
    const home = frame(
      lensHeight * (1 - 0.395 * track),
      0.185 + 0.102 * portrait + 0.003 * pointer.y - 0.06 * track,
      0.504 - pointer.x * 0.0026,
      0.644 - 0.119 * portrait - 0.124 * track,
      V(0.054 * portrait, 0.0, 0.0),
      0.011 * pointer.x - 0.18 * track - 0.008 * travel,
      35 + portrait * 7,
    )
    const sway = quiet ? 0 : Math.sin(clock * 0.148) * 0.149
    const miniature = frame(
      Math.max(9.23, 14.16 / aspect),
      0.229 + Math.sin(clock * 0.098) * 0.008 * (quiet ? 0 : 1),
      0.5,
      aspect < 0.91 ? 0.39 : 0.337,
      V(1.06, 1.039, -0.224),
      -0.663 + sway + 0.034 * pointer.x,
      16,
    )
    const k = quiet ? Number(pull > 0.5) : pull
    const pose = blendPose(home, miniature, k)
    pose.height = mix(home.height, miniature.height, k * (1.35 - 0.35 * k))
    pose.azimuth = mix(home.azimuth, miniature.azimuth, ease(0.08, 0.926, k))
    aim(camera, pose)
    if (pull > 0) this.build()
    if (this.model) {
      this.model.group.visible = cut > 0
    }
    const index = furnished.indexOf(selected)
    if (index < 0) return
    const item = this.sets[index]
    return { pose, position: item.position, angle: item.rotation.y }
  }
}
