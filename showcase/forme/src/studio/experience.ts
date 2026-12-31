import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector2, Vector3 } from 'three'
import { clamp, ease, mix, score, type Score } from '../score'
import { finish } from '../catalogue'
import { Library, Palette } from './finishes'
import { Screen } from './screen'
import { V } from './geometry'
import { aim, blendPose, frame, Studio } from './lens'
import { sella } from './sella'
import { controls, Gallery } from './gallery'
import { House, resetLight } from './house'
import { Focus } from './focus'
import { measure } from './measures'

function motes() {
  const geo = new BufferGeometry()
  const points = []
  let seed = 6814
  const r = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  for (let i = 0; i < 490; i++) points.push((r() - 0.5) * 4, r() * 2 - 0.23, (r() - 0.5) * 4)
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, opacity: { value: 1 } },
    vertexShader: `
      uniform float time;
      varying float strength;
      void main(){
        vec3 pos=position;
        pos.x+=.063*sin(time*.24+pos.z*7.);
        pos.y+=.055*sin(time*.18+pos.x*29.);
        vec4 m=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*m;
        gl_PointSize=clamp(6./(-m.z),1.,5.);
        strength=(.6+.33*sin(pos.z*7.+time*.4))*(1.-smoothstep(-1.,.8,pos.x));
      }`,
    fragmentShader: `
      varying float strength;
      uniform float opacity;
      void main(){gl_FragColor=vec4(1.,.88,.66,opacity*strength*(1.-smoothstep(.05,.5,distance(gl_PointCoord,vec2(.5)))));}`,
  })
  return new Points(geo, mat)
}

export class Experience {
  readonly stage: Studio
  readonly library = new Library()
  private screen = new Screen(this.library)
  private focus = new Focus()
  private armrest = V(0, 0, 0)
  private palette!: Palette
  private chair!: ReturnType<typeof sella>
  private dust = motes()
  private pointer = new Vector2()
  private pointerTarget = new Vector2()
  private paper = V(0.932, 0.891, 0.849)
  private stopped = false
  readonly viewer = controls()
  drawing: SVGSVGElement | null = null
  private gallery = new Gallery(this.library, matchMedia('(pointer:coarse)').matches)
  private house?: House
  private wake = 0
  constructor(canvas: HTMLCanvasElement) {
    this.stage = new Studio(canvas, matchMedia('(pointer:coarse)').matches)
  }
  async start(report: (ratio: number) => void) {
    const stage = this.stage
    const villa = stage.small ? undefined : this.library.load('villa').catch(() => undefined)
    await this.library.prepare(stage.camera.aspect < 0.8, (k) => report(k * 0.63))
    if (this.stopped) return
    this.palette = new Palette(this.library, ['walnut', 'cocoa'])
    this.chair = sella(this.palette, !stage.small)
    stage.scene.add(this.chair.root, this.dust, this.gallery.group)
    stage.scene.environment = this.library.env
    report(0.71)
    await Promise.all([stage.gl.compileAsync(stage.scene, stage.camera), villa])
    if (this.stopped) return
    report(0.8)
    // Run costly first-use work behind the loader on the desktop. The mobile
    // path starts with just the low-detail chair and builds subsequent sets
    // in small steps, while the first scene is already interactive.
    if (!stage.small) {
      const house = this.furnish()
      await house.compile(stage)
      if (this.stopped) return
      this.prime(house, 14)
      report(0.89)
      await new Promise(requestAnimationFrame)
      if (this.stopped) return
      house.build()
      await house.compile(stage)
      if (this.stopped) return
      this.prime(house, 17.8)
      report(0.96)
    }
    this.draw(score(0), 0, 0)
    report(1)
    void this.preload()
  }
  private async preload() {
    await Promise.allSettled([this.library.warm(), document.fonts.load('400 100px "Cormorant Garamond"')])
    let i = 0
    const next = () => {
      if (this.stopped) return
      if (i < 6) this.gallery.prepare(i)
      else if (i === 6) void this.furnish().compile(this.stage)
      else if (i === 7) this.house?.build()
      else void this.house?.compile(this.stage)
      if (++i < (this.stage.small ? 9 : 6)) this.wake = window.setTimeout(next, 112)
    }
    next()
  }
  private furnish() {
    if (!this.house) {
      this.house = new House(this.library)
      this.stage.scene.add(this.house.group)
    }
    return this.house
  }
  point(x: number, y: number) {
    this.pointerTarget.set(x, y)
  }
  resize() {
    this.stage.resize()
  }
  // compileAsync links programs but doesn't upload vertex buffers or prepare
  // the renderer's separate shadow and normal passes. Draw a tiny viewport
  // once per lighting setup, before clearing and painting the current frame.
  private prime(house: House, beat: number) {
    const { gl, scene, camera, width, height } = this.stage
    this.gallery.group.visible = this.dust.visible = this.chair.root.visible = false
    house.group.visible = true
    house.draw(this.stage, score(beat), this.pointer, 0, this.viewer.finishes)
    gl.setViewport(0, 0, 2, 2)
    gl.render(scene, camera)
    gl.setViewport(0, 0, width, height)
    this.focus.prime(this.stage)
  }
  private introduction(s: Score, clock: number) {
    const { scene, camera, sun, fill, bounce, ground } = this.stage
    const aspect = camera.aspect,
      tall = aspect < 0.8
    const { studio, macro, t, quiet } = s
    const open = s.spread[0],
      turn = quiet ? 0 : ease(0.03, 1.94, t)
    const x = this.pointer.x,
      y = this.pointer.y
    const drift = quiet ? 0 : Math.sin(clock * 0.48) * s.anatomy
    const obj = this.chair.root
    this.palette.update(finish(0, this.viewer.finishes[0]), clock, quiet)
    this.chair.explode(s.spread)
    obj.rotation.y = -0.565 + turn * 0.56 + ease(2.29, 4.51, t) * 1.13 + drift * 0.033
    obj.position.y = studio * 0.092 + drift * 0.012
    const zoom = quiet ? 0 : Math.sin(ease(0, 1.67, t) * Math.PI)
    const hero = frame(
      Math.max(1.46, 1.187 / aspect) * (1 - 0.204 * zoom),
      0.11 - y * 0.012,
      0.506 - x * 0.003,
      tall ? 0.54 : 0.587 - y * 0.002,
      V(0, 0.32, 0),
      x * 0.044 + turn * 0.32,
      14,
    )
    const smallPortrait = tall && this.stage.height < 665
    const exploded = frame(
      Math.max(1.48 + open * (this.stage.height < 540 ? 0.564 : 0.412), (tall ? 1.672 : 2.09) / aspect),
      0.18 - 0.026 * open,
      tall ? 0.404 : 0.562,
      smallPortrait ? 0.565 : tall ? 0.547 : 0.491,
      V(0, 0.443 + 0.031 * open, 0),
      0.35 + open * 0.057 + x * 0.067 + 0.14 * ease(1.8, 3.22, t),
      14,
    )
    const posed = blendPose(hero, exploded, studio)
    this.armrest.set(-0.344, 0.485, 0.128).applyQuaternion(obj.quaternion).add(obj.position)
    const close = frame(tall ? 0.227 : 0.163, 0.18, 0.6, 0.492, this.armrest, 0.113, 13)
    const p = blendPose(posed, close, quiet ? 0 : 1 - (1 - macro) ** 1.43)
    aim(camera, p)
    const daylight = 1 - studio
    scene.environmentIntensity = mix(0.31, 0.72, studio)
    sun.position.set(-4.48, mix(2.26, 6.2, studio), mix(1.42, 3.44, studio))
    sun.intensity = mix(5.63, 2.34, studio)
    sun.shadow.radius = mix(5, 13, studio)
    fill.intensity = mix(0.16, 0.48, studio)
    bounce.intensity = mix(0.29, 0.49, studio)
    ground.material.opacity = mix(0.72, 0.145, studio) * (1 - 0.73 * open)
    ground.position.y = -0.48 * open + 0.092 * studio * (1 - open)
    this.dust.visible = daylight > 0 && !quiet
    this.dust.material.uniforms.time.value = clock
    this.dust.material.uniforms.opacity.value = 0.66 * daylight
  }
  draw(s: Score, clock: number, dt: number) {
    const { gl, scene, camera } = this.stage
    if (!this.chair || this.stopped) return
    this.library.buffer(gl, s.t, camera.aspect < 0.8, clock)
    this.pointer.lerp(this.pointerTarget, 1 - Math.exp(-0.005 * clamp(dt, 0, 90)))
    if (s.quiet) this.pointer.set(0, 0)
    const { amount } = this.viewer
    const home = s.chapter >= 4
    const gallery = (s.t > 5.27 && !home) || amount > 0
    this.gallery.group.visible = gallery && !home
    this.chair.root.visible = this.dust.visible = !gallery && !home
    if (this.house) this.house.group.visible = home
    gl.clear()
    let origin
    if (home) {
      const house = this.furnish()
      house.group.visible = true
      origin = house.draw(
        this.stage,
        s,
        this.pointer,
        clock,
        this.viewer.finishes,
        amount > 0 ? this.viewer.product : -1,
      )
      if (amount < 1) {
        const { cut } = house
        if (cut > 0 && cut < 1) {
          house.separate(true)
          this.stage.ground.visible = false
          this.screen.paint(gl, s, camera.aspect, this.pointer, clock, this.paper, 0, 1, 1)
          gl.render(scene, camera)
          gl.clearDepth()
          house.separate(false)
          this.stage.ground.visible = true
          this.screen.paint(gl, s, camera.aspect, this.pointer, clock, this.paper, 0, 1 - cut, 0)
        } else this.screen.paint(gl, s, camera.aspect, this.pointer, clock, this.paper, 0, 1, cut)
        gl.render(scene, camera)
      }
    }
    if (gallery) {
      resetLight(this.stage)
      if (this.house) this.house.group.visible = false
      this.gallery.group.visible = true
      this.gallery.draw(this.stage, s, this.viewer, this.pointer, this.paper, clock, origin)
    } else if (!home) {
      resetLight(this.stage)
      this.paper.set(0.932, 0.891, 0.849)
      this.stage.setFrustum(1.45)
      this.introduction(s, clock)
    }
    if (!home || gallery) {
      if (home) gl.clearDepth()
      this.screen.paint(
        gl,
        s,
        camera.aspect,
        this.pointer,
        clock,
        this.paper,
        home ? 1 : amount,
        home ? amount : 1,
      )
      gl.render(scene, camera)
    }
    const focusDistance = gallery
      ? camera.position.length() * 0.76
      : camera.position.distanceTo(this.armrest) - 0.036
    this.focus.draw(this.stage, s, focusDistance, amount)
    if (this.drawing && amount > 0) {
      const product = this.viewer.product
      measure(this.drawing, this.gallery.pieces[product].root, camera, product)
    }
    this.screen.finish(gl, s, camera.aspect, this.pointer, clock, this.viewer.finishes[0], amount)
  }
  locate(i: number, q: Vector3) {
    return this.chair.locate(i, q).project(this.stage.camera)
  }
  hotspot(i: number, q: Vector3) {
    return this.furnish().hotspot(i, q).project(this.stage.camera)
  }
  dispose() {
    this.stopped = true
    clearTimeout(this.wake)
    this.gallery.dispose()
    this.focus.dispose()
    this.screen.dispose()
    this.library.dispose()
    this.stage.dispose()
  }
}
