import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { Vector3 } from 'three'
import { collection } from './catalogue'
import {
  clamp,
  ease,
  END,
  GALLERY,
  HOME,
  nearestAngle,
  periodOfDay,
  score,
  settle,
  STOPS,
  timeOfDay,
  type Score,
} from './score'
import { Experience } from './studio/experience'

gsap.registerPlugin(ScrollTrigger)
export interface View {
  chapter: number
  index: number
  period: number
}
export const initialView: View = { chapter: 0, index: 0, period: 0 }
export class Director {
  private readonly wheel: Lenis
  private readonly scroll: ScrollTrigger
  private readonly world: Experience
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly abort = new AbortController()
  private readonly target = new Vector3()
  private view = initialView
  private t = 0
  private clock = 0
  private started = false
  private snap = 0
  private gesture?: number
  private restore = 0
  private previous = ''
  private readonly root = document.documentElement
  constructor(
    canvas: HTMLCanvasElement,
    private change: (next: View) => void,
  ) {
    this.world = new Experience(canvas)
    this.wheel = new Lenis({
      smoothWheel: !this.motion.matches,
      lerp: 0.113,
      autoRaf: false,
      anchors: false,
      overscroll: false,
      virtualScroll: (delta) => {
        if (this.view.chapter === 3 && Math.abs(delta.deltaX) > Math.abs(delta.deltaY))
          delta.deltaY = delta.deltaX
        return true
      },
    })
    this.wheel.on('scroll', ScrollTrigger.update)
    this.scroll = ScrollTrigger.create({
      trigger: '#journey',
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (trigger) => {
        this.t = trigger.progress * END
      },
      onRefresh: (trigger) => {
        this.t = trigger.progress * END
      },
    })
    const signal = this.abort.signal
    window.addEventListener('resize', this.resize, { signal })
    window.addEventListener('pointermove', this.pointer, { passive: true, signal })
    window.addEventListener('wheel', this.snapAfterInput, { passive: true, signal })
    window.addEventListener('touchstart', this.touchStart, { passive: true, signal })
    window.addEventListener('touchend', this.snapAfterInput, { passive: true, signal })
    window.addEventListener('keydown', this.keyboard, { signal })
    this.motion.addEventListener('change', this.setMotion, { signal })
    this.wheel.stop()
  }
  async start(progress: (ratio: number) => void) {
    await this.world.start(progress)
    if (this.abort.signal.aborted) return
    this.started = true
    ScrollTrigger.refresh()
    this.wheel.start()
    gsap.ticker.add(this.tick)
  }
  private setMotion = () => {
    this.wheel.options.smoothWheel = !this.motion.matches
    this.previous = ''
  }
  private resize = () => {
    const beat = this.t
    this.world.resize()
    this.wheel.resize()
    cancelAnimationFrame(this.restore)
    this.restore = requestAnimationFrame(() => {
      if (!this.started) return
      ScrollTrigger.refresh()
      this.seek(beat, 0, true)
    })
    this.previous = ''
  }
  private pointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    this.world.point((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
  }
  private touchStart = () => {
    clearTimeout(this.snap)
    this.gesture = this.t
  }
  private snapAfterInput = (event: WheelEvent | TouchEvent) => {
    if (this.wheel.isStopped || this.motion.matches) return
    if (
      event.target instanceof Element &&
      event.target.closest('button,input,a,dialog') &&
      event.type === 'touchend'
    )
      return
    clearTimeout(this.snap)
    this.gesture ??= this.t
    this.snap = window.setTimeout(
      () => {
        if (this.wheel.isStopped || this.motion.matches || this.gesture === undefined) return
        const nearest = settle(this.gesture, this.t)
        this.gesture = undefined
        if (nearest !== undefined) this.seek(nearest, 0.62)
      },
      event.type === 'touchend' ? 590 : 330,
    )
  }
  private keyboard = (e: KeyboardEvent) => {
    if (
      this.wheel.isStopped ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target instanceof HTMLInputElement
    )
      return
    const { chapter, index, period } = this.view
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (delta) {
      if (chapter === 3 && index + delta >= 0 && index + delta <= 5) this.stepProduct(index + delta)
      else if (chapter === 4 && period + delta >= 0 && period + delta <= 3) this.setPeriod(period + delta)
      else if (chapter === 2) {
        const group = document.querySelectorAll<HTMLButtonElement>('.materials .sample')
        const current = Array.from(group).findIndex((el) => el.getAttribute('aria-pressed') === 'true')
        group[(current + delta + group.length) % group.length]?.click()
      } else this.go(clamp(chapter + delta, 0, 5))
    } else if (e.key === 'PageDown') this.go(clamp(chapter + 1, 0, 5))
    else if (e.key === 'PageUp') this.go(clamp(chapter - 1, 0, 5))
    else if (e.key === 'Home') this.go(0)
    else if (e.key === 'End') this.go(5)
    else return
    e.preventDefault()
  }
  seek(beat: number, duration = 0.94, instant = false) {
    clearTimeout(this.snap)
    this.gesture = undefined
    const y = clamp(beat / END) * this.wheel.limit
    this.wheel.scrollTo(y, {
      immediate: instant || this.motion.matches,
      duration,
      force: true,
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
    })
  }
  go(index: number) {
    const stop = STOPS[index],
      distance = Math.abs(stop - this.t)
    if (distance > 3.9 && !this.motion.matches && document.startViewTransition) {
      document.startViewTransition(() => {
        if (!this.started) return
        this.seek(stop, 0, true)
        this.t = stop
        this.tick(0, 1)
      })
    } else this.seek(stop, Math.min(1.86, 0.77 + distance * 0.183))
  }
  private get viewer() {
    return this.world.viewer
  }
  setMaterial(index: number, product = 0) {
    this.viewer.finishes[product] = index
  }
  hover(on: boolean) {
    gsap.to(this.viewer, { hover: on ? 1 : 0, duration: 0.64, ease: 'power3.out', overwrite: 'auto' })
  }
  stepProduct(i: number, instant = false) {
    this.seek(GALLERY + clamp(i, 0, 5), 0.88, instant)
  }
  inspect(i: number) {
    this.pause(true)
    gsap.killTweensOf(this.viewer, 'dimensions,zoom,pitch,yaw')
    this.viewer.product = i
    this.viewer.yaw = this.viewer.pitch = 0
    this.viewer.dimensions = 0
    this.viewer.zoom = 1
    gsap.to(this.viewer, {
      amount: 1,
      duration: this.motion.matches ? 0 : 0.87,
      ease: 'power3.inOut',
      overwrite: 'auto',
    })
  }
  close() {
    this.pause(false)
    // Hold the inspected orientation, even halfway through a ruler animation.
    // The gallery interpolates just once from that pose to the source object.
    this.world.drawing = null
    gsap.killTweensOf(this.viewer, 'dimensions,yaw')
    gsap.to(this.viewer, {
      amount: 0,
      zoom: 1,
      pitch: 0,
      duration: this.motion.matches ? 0 : 0.77,
      ease: 'power3.inOut',
      overwrite: 'auto',
      onComplete: () => {
        this.viewer.yaw = 0
        this.viewer.dimensions = 0
      },
    })
  }
  diagram(node: SVGSVGElement | null) {
    if (node === this.world.drawing) return
    if (node) {
      const angle = collection[this.viewer.product].angle + this.viewer.yaw
      this.viewer.rulerAngle = nearestAngle(angle, -0.55)
    }
    this.world.drawing = node
    gsap.to(this.viewer, {
      dimensions: node ? 1 : 0,
      overwrite: 'auto',
      duration: this.motion.matches ? 0 : 0.62,
      ease: 'power3.inOut',
    })
  }
  rotate(x: number, y: number) {
    gsap.killTweensOf(this.viewer, 'yaw,pitch')
    this.viewer.yaw += x
    this.viewer.pitch = clamp(this.viewer.pitch + y, -0.15, 1.27)
  }
  zoom(scale: number) {
    gsap.killTweensOf(this.viewer, 'zoom')
    this.viewer.zoom = clamp(this.viewer.zoom * scale, 0.57, 2.55)
  }
  resetView() {
    gsap.to(this.viewer, {
      zoom: 1,
      pitch: 0,
      yaw: nearestAngle(this.viewer.yaw, 0),
      duration: this.motion.matches ? 0 : 0.54,
      ease: 'power3.out',
      overwrite: 'auto',
    })
  }
  get position() {
    return this.t
  }
  pause(freeze: boolean) {
    clearTimeout(this.snap)
    this.gesture = undefined
    if (freeze) this.wheel.stop()
    else this.wheel.start()
  }
  setPeriod(i: number, instant = false) {
    this.seek(HOME + i, 0.72, instant)
  }
  private tick = (_time: number, dt: number) => {
    if (!this.started || document.hidden) return
    this.clock += Math.min(dt, 52) * 0.001
    this.wheel.raf(this.clock * 1000)
    const s = score(this.t, this.motion.matches)
    this.world.stage.adapt(this.clock, dt)
    this.world.draw(s, this.clock, dt)
    this.overlay(s)
  }
  private overlay(s: Score) {
    const { chapter, index, day, t } = s,
      period = periodOfDay(day)
    if (chapter !== this.view.chapter || index !== this.view.index || period !== this.view.period) {
      this.view = { chapter, index, period }
      this.change(this.view)
    }
    const stamp = this.t.toFixed(4)
    if (stamp !== this.previous) {
      this.previous = stamp
      const style = this.root.style
      this.root.toggleAttribute('data-tunnel', t > 12.085 && t < 12.405)
      this.root.toggleAttribute('data-closeup', (t > 4.01 && t < 4.64) || (t > 5.72 && t < 6.26))
      const values = {
        intro: ease(0.7, 0.03, t),
        anatomy: s.anatomy,
        surface: ease(4.33, 4.85, t) * ease(6, 5.53, t),
        gallery: ease(5.98, 6.4, t) * ease(12.19, 11.57, t),
        living: ease(12.46, 13, t) * ease(16.4, 16, t),
        end: s.end,
        progress: this.t / END,
        daylight: day / 3,
      }
      for (const [id, value] of Object.entries(values)) style.setProperty('--' + id, value.toFixed(5))
      const opacity = [values.intro, 1, values.surface, values.gallery, values.living, values.end][chapter]
      this.root.toggleAttribute('data-transition', opacity < 0.23 || (chapter === 5 && opacity < 0.6))
      if (chapter === 4) {
        const time = document.getElementById('solar-time')
        if (time) time.textContent = timeOfDay(day)
        const slider = document.querySelector<HTMLInputElement>('#sun')
        if (slider) {
          slider.value = String(day)
          slider.setAttribute('aria-valuetext', timeOfDay(day))
        }
      }
    }
    if (chapter === 4 && this.viewer.amount === 0) {
      document.querySelectorAll<HTMLElement>('.spot').forEach((el, i) => {
        const p = this.world.hotspot(i, this.target)
        el.style.transform = `translate3d(${(1 + p.x) * 50}vw,${(1 - p.y) * 50}dvh,0)`
      })
    }
    if (chapter === 1 && s.anatomy > 0.001) {
      document.querySelectorAll<HTMLElement>('.pin').forEach((el, i) => {
        const pos = this.world.locate(i, this.target)
        const x = (pos.x + 1) * 50,
          y = (1 - pos.y) * 50
        const end = this.world.stage.camera.aspect < 0.8 ? 72 : 81
        el.style.transform = `translate3d(${x}vw,${y}dvh,0)`
        el.style.setProperty('--length', Math.max(1, end - x) + 'vw')
      })
    }
  }
  dispose() {
    this.started = false
    for (const attr of ['data-tunnel', 'data-closeup', 'data-transition']) this.root.removeAttribute(attr)
    clearTimeout(this.snap)
    cancelAnimationFrame(this.restore)
    this.abort.abort()
    gsap.killTweensOf(this.viewer)
    gsap.ticker.remove(this.tick)
    this.scroll.kill()
    this.wheel.destroy()
    this.world.dispose()
  }
}
