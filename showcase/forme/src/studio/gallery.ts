import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import { collection, finish } from '../catalogue'
import { clamp, ease, mix, nearestAngle, sequence, type Score } from '../score'
import { Library, Palette } from './finishes'
import { V } from './geometry'
import { aim, blendPose, frame, type Pose, type Studio } from './lens'
import { batch } from './props'
import { lume, nodo, onda, piana, riva } from './objects'
import { sella } from './sella'

const makers = [
  (p: Palette, f: boolean) => sella(p, f).root,
  riva,
  piana,
  (p: Palette, f: boolean) => lume(p, f).root,
  nodo,
  onda,
]
const screenColor = (hex: string) => {
  const value = parseInt(hex.slice(1), 16)
  return V(value >> 16, (value >> 8) & 255, value & 255).multiplyScalar(1 / 255)
}
const papers = collection.map((item) => screenColor(item.paper))
const objectOffsets = [-0.014, -0.005, -0.027, 0.083, 0.063, -0.013]
const textOffsets = [0.008, 0.012, 0.038, -0.057, -0.064, 0.017]
const neutral = screenColor('#ede3d8')
const inspectPaper = screenColor('#e0d6cd')

// Give each glyph an independent patch of the type atlas. Compute positions
// from accumulated advances, so kerning survives even as letters move apart.
function lettering(name: string, small: boolean) {
  const cvs = document.createElement('canvas')
  const ctx = cvs.getContext('2d')!
  const px = small ? 284 : 448
  const font = `400 ${px}px "Cormorant Garamond"`
  const configure = () => {
    ctx.font = font
    ctx.letterSpacing = -px * 0.045 + 'px'
    ctx.fillStyle = '#fff'
  }
  configure()
  const pad = Math.ceil(px * 0.13)
  const width = ctx.measureText(name).width + 0.18 * px
  let column = 0
  const glyphs = [...name].map((letter, i) => {
    const advance = ctx.measureText(letter).width
    const start = ctx.measureText(name.slice(0, i + 1)).width - advance
    const span = Math.ceil(advance + 2 * pad)
    const slot = { start, span, column, letter }
    column += span
    return slot
  })
  cvs.width = column
  cvs.height = px
  configure()
  const geometry = new BufferGeometry()
  const points: number[] = [],
    texels: number[] = [],
    sequence: number[] = [],
    faces: number[] = []
  glyphs.forEach(({ start, span, column, letter }, i) => {
    ctx.fillText(letter, column + pad, 0.82 * px)
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      points.push((0.057 * px + start - pad + span * x) / width - 0.5, y - 0.5, 0)
      texels.push((column + 2 + (span - 4) * x) / cvs.width, y)
      sequence.push(i / glyphs.length)
    }
    const a = i * 4
    faces.push(a, a + 1, a + 2, a, a + 2, a + 3)
  })
  geometry.setIndex(faces)
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(texels, 2))
  geometry.setAttribute('order', new Float32BufferAttribute(sequence, 1))
  const texture = new CanvasTexture(cvs)
  const material = new ShaderMaterial({
    uniforms: {
      type: { value: texture },
      extent: { value: new Vector2() },
      center: { value: new Vector2() },
      reveal: { value: 0 },
      opacity: { value: 0 },
      hover: { value: 0 },
    },
    depthWrite: false,
    depthTest: true,
    transparent: true,
    vertexShader: `
      attribute float order;
      uniform vec2 extent,center;
      uniform float reveal,hover;
      varying vec2 tex;
      varying float show;
      void main(){
        tex=uv;
        vec2 p=position.xy;
        show=smoothstep(order*.36,.61+order*.36,reveal);
        float lift=smoothstep(order*.41,.58+order*.41,hover);
        p.y+=.05*lift+.018*sin(lift*3.141593)-.139*(1.-show);
        gl_Position=vec4(2.*(center-.5)+p*2.*extent,.999999,1.);
      }`,
    fragmentShader: `
      uniform sampler2D type;
      uniform float opacity,hover;
      varying vec2 tex;
      varying float show;
      void main(){
        float a=texture2D(type,tex).a;
        gl_FragColor=vec4(mix(vec3(.19,.13,.093),vec3(.32,.215,.153),hover),a*show*opacity);
      }`,
  })
  const obj = new Mesh(geometry, material)
  obj.frustumCulled = false
  obj.renderOrder = -10
  return { obj, ratio: width / cvs.height, texture }
}

type ObjectModel = { root: Group; palette: Palette; letters: ReturnType<typeof lettering> }
export interface Inspection {
  product: number
  amount: number
  yaw: number
  pitch: number
  zoom: number
  dimensions: number
  rulerAngle: number
  hover: number
  finishes: number[]
}
export function controls(): Inspection {
  return {
    product: 0,
    amount: 0,
    yaw: 0,
    pitch: 0,
    zoom: 1,
    dimensions: 0,
    rulerAngle: 0,
    hover: 0,
    finishes: collection.map((p) => p.initial),
  }
}

export class Gallery {
  readonly group = new Group()
  readonly pieces: ObjectModel[] = []
  constructor(
    private lib: Library,
    private small: boolean,
  ) {
    this.group.name = 'Collection'
  }
  prepare(i: number) {
    if (this.pieces[i]) return this.pieces[i]
    const item = collection[i]
    const palette = new Palette(this.lib, finish(i, item.initial))
    const root = makers[i](palette, !this.small)
    batch(root)
    const letters = lettering(item.name, this.small)
    this.group.add(root, letters.obj)
    this.pieces[i] = { root, palette, letters }
    return this.pieces[i]
  }
  draw(
    stage: Studio,
    s: Score,
    viewer: Inspection,
    pointer: Vector2,
    paper: Vector3,
    time: number,
    origin?: { pose: Pose; position: Vector3; angle: number },
  ) {
    const { camera, scene, sun, bounce, ground, fill } = stage
    const { amount, product, zoom, yaw, pitch } = viewer
    const aspect = camera.aspect,
      portrait = aspect < 0.8
    const compact = portrait && stage.height < 665
    const pos = amount > 0 && s.chapter !== 3 ? product : s.position
    const active = amount > 0 ? product : s.index
    const hover = s.quiet ? 0 : viewer.hover * (1 - amount)
    const s1 = Math.floor(pos),
      s2 = Math.min(s1 + 1, 5)
    const entry = !s.quiet && s.t >= 5.55 ? 1 - s.gallery : 0
    const exit = s.chapter === 3 && !s.quiet ? s.enter : 0
    const height = 2
    const tilt =
      0.147 + 0.018 * pointer.y + (portrait ? sequence(pos, 0.014, 0.16, 0.182, 0.005, 0.006, 0.14) : 0)
    const baseline = portrait ? sequence(pos, 0.647, 0.586, 0.602, 0.664, 0.658, 0.601) : 0.731
    const pitchG = frame(height, tilt, 0.5, baseline, V(0, 0, 0), 0, 13)
    const paperScene = papers[s1].clone().lerp(papers[s2], ease(0.05, 0.95, pos - s1))
    paper
      .copy(paperScene)
      .lerp(neutral, 0.15 - hover * 0.18)
      .lerp(inspectPaper, amount)
    scene.environmentIntensity = 0.59 + 0.06 * amount
    stage.setFrustum(clamp(1.45 * aspect, 1.52, 3.8))
    sun.position.set(-4.5, 6.6, 3.6)
    sun.intensity = 2.84
    sun.shadow.radius = 14
    fill.intensity = 0.48
    bounce.intensity = 0.45
    ground.material.opacity = 0.22
    ground.position.y = 0
    let lens = pitchG
    for (let i = 0; i < collection.length; i++) {
      const distance = i - pos
      const visible = Math.abs(distance) < 1.22 && ((amount < 0.996 && s.chapter === 3) || i === active)
      const piece = this.pieces[i]
      if (!visible) {
        if (piece) {
          piece.root.visible = false
          piece.letters.obj.visible = false
        }
        continue
      }
      const { root, palette, letters } = this.prepare(i)
      root.visible = true
      const item = collection[i]
      const [w, d, h] = item.dimensions.map((v) => v / 100)
      const angle = item.angle
      const shouldFocus = i === active
      const factor = shouldFocus ? amount : 0
      const dim = shouldFocus ? viewer.dimensions : 0
      const off = clamp(Math.abs(distance))
      const glint = shouldFocus ? hover : 0
      const screenWidth = Math.abs(Math.cos(angle)) * w + Math.abs(Math.sin(angle)) * d * 0.77
      const boxHeight = h + tilt * (d + 0.48 * w * Math.abs(Math.sin(angle)))
      const widthLimit = portrait
        ? [0.846, 0.956, 0.959, 0.866, 0.788, 0.942][i]
        : i === 1
          ? 0.77
          : i === 2
            ? 0.723
            : 0.657
      const heightLimit = portrait
        ? i === 3 || i === 4
          ? 0.379
          : 0.406
        : i === 3
          ? 0.595
          : i === 4
            ? 0.471
            : 0.524
      const scale = Math.min((widthLimit * aspect) / screenWidth, heightLimit / boxHeight)
      const zoomScale = Math.min(
        ((portrait ? 0.873 : 0.538) * aspect) / screenWidth,
        (compact ? 0.27 : portrait ? 0.304 : 0.669) / boxHeight,
      )
      const drawingScale = Math.min(
        ((portrait ? 0.661 : 0.462) * aspect) / (w * 0.854 + d * 0.522),
        (portrait ? 0.218 : 0.472) / (h * 0.948 + 0.318 * (d * 0.854 + w * 0.522)),
      )
      const focusScale = mix(zoomScale * zoom, drawingScale, dim)
      const heroScale = scale * (1 + glint * 0.063 + entry * 0.44 + exit * exit * 18)
      const hoverAngle = glint * 0.134
      const spacing = portrait ? 1.015 : i === 2 ? 0.739 : i === 3 ? 0.909 : 0.809
      const layout = portrait ? 0 : objectOffsets[i] * (1 - exit)
      const offset =
        height *
        aspect *
        (distance * spacing + layout + (shouldFocus ? 0 : Math.sign(distance) * amount * 0.8))
      root.scale.setScalar(height * mix(heroScale, focusScale, factor))
      root.position.set(offset * (1 - factor), 0.001, 0)
      const startAngle =
        origin?.angle ?? angle - distance * 0.2 + hoverAngle + pointer.x * 0.021 + entry * 0.31 - exit * 0.5
      const inspectionAngle = mix(angle + yaw, viewer.rulerAngle, dim)
      root.rotation.y = factor
        ? mix(startAngle, nearestAngle(startAngle, inspectionAngle), factor)
        : startAngle
      if (origin) {
        root.position.lerp(origin.position, 1 - factor)
        root.scale.setScalar(mix(1, height * focusScale, factor))
      }
      if (shouldFocus) {
        const raise = portrait && w > 1.5 ? 0.197 : 0
        const focus = frame(
          height,
          mix(0.188 + raise + pitch, 0.324, dim),
          portrait ? 0.5 : 0.338,
          compact ? 0.25 : portrait ? 0.262 : 0.465,
          V(0, h * height * focusScale * 0.5, 0),
          0,
          16,
        )
        lens = blendPose(origin?.pose ?? pitchG, focus, factor)
        if (exit > 0)
          lens = blendPose(
            lens,
            frame(height, 0.134, 0.54, 0.48, V(0, h * heroScale * 0.89, 0), 0, 18),
            ease(0, 0.69, exit),
          )
      }
      palette.update(finish(i, viewer.finishes[i]), time, s.quiet)
      const fade = s.chapter === 3 ? (1 - amount) * (1 - entry) * (1 - ease(0.01, 0.35, exit)) : 0
      const show = (1 - ease(0.319, 0.761, off)) * fade
      letters.obj.visible = show > 0.002
      if (!letters.obj.visible) continue
      const type = letters.obj.material.uniforms
      const textWidth = Math.min(
        portrait ? 0.922 : 0.667,
        ((portrait ? 0.256 : 0.493) * letters.ratio) / aspect,
      )
      const textHeight = (aspect * textWidth) / letters.ratio
      type.extent.value.set(textWidth, textHeight)
      const titleY = portrait ? [0.718, 0.66, 0.661, 0.752, 0.758, 0.681][i] : 0.679
      type.center.value.set(
        0.5 + distance * 0.687 - pointer.x * 0.014 + (portrait ? 0 : textOffsets[i]),
        titleY + pointer.y * 0.008,
      )
      type.reveal.value = s.quiet ? 1 : 1 - ease(0.274, 0.765, off)
      type.opacity.value = show
      type.hover.value = glint
    }
    aim(camera, lens)
  }
  dispose() {
    for (const p of this.pieces) p?.letters.texture.dispose()
  }
}
