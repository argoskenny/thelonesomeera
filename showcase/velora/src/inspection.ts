import { gsap } from 'gsap'
import { local, tr } from './copy'
import { parts } from './parts'
import { cue, mechanisms, systemAt } from './sections'
import type { createFilm } from './film'
import './inspection.css'

type Film = Awaited<ReturnType<typeof createFilm>>
const two = (n: number) => String(n).padStart(2, '0')
const clamp = gsap.utils.clamp
const directions = [
  [-125, 146, -102, 44, -58],
  [115, -121, 66, -85, 22],
  [-122, -21, 177, 26, 145],
  [130, -93, 107, -81, 55],
  [-136, 120, -96, 82, -39],
  [60, -64, -145, -50, -85],
]

export function inspect(film: Film, go: (p: number) => void, click: () => void, reduce: boolean) {
  const get = (id: string) => document.getElementById(id)!
  const stage = get('stage')
  const overlay = get('cutaway'),
    pins = get('pins'),
    notes = get('notes')
  const detail = get('detail'),
    index = get('partIndex')
  const rail = get('engineering')
  const slider = get('spread') as HTMLInputElement
  const state = film.inspection
  const stacked = matchMedia('(max-aspect-ratio:1/1)')
  const labels = mechanisms.map((_, i) => {
    const button = rail.appendChild(document.createElement('button'))
    button.onclick = () => go(cue(i))
    return button
  })
  const group = () => parts[mechanisms[state.system]]
  const markers = group().parts.map((_, i) => {
    const button = pins.appendChild(document.createElement('button'))
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    pins.querySelector('svg')!.appendChild(line)
    button.textContent = two(i + 1)
    button.onclick = () => choose(i)
    return { button, line, previous: '' }
  })
  let enabled = false,
    zoomed = false,
    ready = false
  let prevPercent = -1

  function showPart(animate = true) {
    const section = group()
    const item = section.parts[state.part]
    get('mechanism').textContent = local(section.title)
    get('part').textContent = local(item.name)
    get('function').textContent = local(item.body)
    index.textContent = two(state.part + 1) + '  /  ' + two(section.parts.length)
    labels.forEach((b, i) => b.setAttribute('aria-pressed', String(state.system === i)))
    markers.forEach(({ button, line }, i) => {
      const selected = i === state.part
      button.setAttribute('aria-label', two(i + 1) + ' · ' + local(section.parts[i].name))
      button.title = local(section.parts[i].name)
      button.setAttribute('aria-pressed', String(selected))
      line.classList.toggle('selected', selected)
    })
    if (animate && !reduce) {
      gsap.fromTo(
        get('part').parentElement,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out', overwrite: true },
      )
    }
  }
  function describeZoom() {
    detail.setAttribute('aria-pressed', String(zoomed))
    detail.querySelector('span')!.textContent = tr(zoomed ? 'returnView' : 'detail')
  }
  function setZoom(on: boolean) {
    zoomed = on
    describeZoom()
    gsap.to(state, {
      focus: on ? 1 : 0,
      yaw: 0,
      pitch: 0,
      duration: reduce ? 0 : 0.67,
      ease: 'power2.inOut',
      overwrite: 'auto',
    })
  }
  function setSpread(v: number) {
    if (state.spread === null) state.spread = 1
    gsap.to(state, { spread: v, duration: reduce ? 0 : 0.93, ease: 'power2.inOut', overwrite: 'auto' })
  }
  function choose(i: number) {
    const count = group().parts.length
    state.part = (i + count) % count
    if ((state.spread ?? 1) < 0.9) setSpread(1)
    showPart()
    click()
  }
  get('previousPart').onclick = () => choose(state.part - 1)
  get('nextPart').onclick = () => choose(state.part + 1)
  detail.onclick = () => {
    if (!zoomed && (state.spread ?? 1) < 0.9) setSpread(1)
    setZoom(!zoomed)
    click()
  }
  get('assemble').onclick = () => {
    setZoom(false)
    setSpread(0)
    click()
  }
  get('separate').onclick = () => {
    setZoom(false)
    setSpread(1)
    click()
  }
  slider.oninput = () => {
    if (zoomed) setZoom(false)
    gsap.killTweensOf(state, 'spread')
    state.spread = slider.valueAsNumber / 100
  }
  let drag: PointerEvent | undefined
  stage.addEventListener('pointerdown', (e) => {
    if (!ready || !e.isPrimary) return
    gsap.killTweensOf(state, 'yaw,pitch')
    stage.setPointerCapture(e.pointerId)
    drag = e
  })
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.pointerId !== e.pointerId || !ready) return
    state.yaw = clamp(-48, 48, state.yaw - ((e.clientX - drag.clientX) * 152) / innerWidth)
    state.pitch = clamp(-14, 37, state.pitch + ((e.clientY - drag.clientY) * 88) / innerHeight)
    drag = e
  })
  stage.addEventListener('lostpointercapture', () => {
    drag = undefined
  })
  document.addEventListener('keydown', (e) => {
    if (
      !ready ||
      e.target === slider ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      document.querySelector('dialog[open]')
    )
      return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      choose(state.part + (e.key === 'ArrowLeft' ? -1 : 1))
    }
    if (e.key === 'Escape') setZoom(false)
  })

  function translate() {
    labels.forEach((b, i) => {
      b.textContent = local(parts[mechanisms[i]].title)
    })
    showPart(false)
    describeZoom()
  }
  function prepare(p: number, active: boolean) {
    const system = systemAt(p)
    if (system === state.system && enabled === active) return
    enabled = active
    overlay.hidden = !enabled
    rail.hidden = !enabled
    gsap.killTweensOf(state)
    state.system = system
    state.part = state.focus = state.yaw = state.pitch = 0
    state.spread = null
    zoomed = false
    describeZoom()
    if (enabled) showPart()
  }

  // Leaders are projected from the current part transforms. Reserve minimum
  // touch spacing even when a pair of endpoints lines up with the camera.
  function projectPins() {
    const w = innerWidth,
      h = innerHeight
    const compact = stacked.matches
    const r = clamp(43, 122, Math.min(w, h) * (compact ? 0.118 : 0.103))
    const left = compact ? 24 : w * 0.348
    const right = w - (compact ? 39 : 60)
    const top = Math.max(73, h * 0.132)
    const bottom = compact ? h * 0.465 : h * 0.798
    const placed: number[][] = []
    markers.forEach(({ button, line }, i) => {
      const [x, y, dx, dy] = film.project(i)
      const a = (directions[state.system][i] * Math.PI) / 180
      let bx = x,
        by = y
      for (const turn of [0, 0.63, -0.63, 1.21, -1.21, 1.92, -1.92, Math.PI]) {
        bx = clamp(left, right, dx + r * Math.cos(a + turn))
        by = clamp(top, bottom, dy + r * Math.sin(a + turn))
        if (!placed.some(([cx, cy]) => Math.hypot(cx - bx, cy - by) < 45)) break
      }
      placed.push([bx, by])
      const path = 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + bx.toFixed(1) + ' ' + by.toFixed(1)
      if (markers[i].previous === path) return
      markers[i].previous = path
      button.style.transform = 'translate3d(' + (bx - 22) + 'px,' + (by - 22) + 'px,0)'
      line.setAttribute('d', path)
    })
  }
  function draw(steady: number) {
    const visible = enabled && steady > 0.5
    if (ready !== visible) {
      ready = visible
      stage.classList.toggle('inspecting', ready)
      if (!ready) drag = undefined
    }
    if (!enabled) return
    notes.style.opacity = String(steady)
    get('turn').style.opacity = String(steady)
    notes.inert = !ready
    const percent = Math.round(100 * (state.spread ?? 1))
    if (percent !== prevPercent) {
      slider.value = String(percent)
      slider.style.setProperty('--value', percent + '%')
      slider.setAttribute('aria-valuetext', percent + '%')
      prevPercent = percent
    }
    pins.hidden = !ready || state.focus > 0.14 || percent < 64
    if (!pins.hidden) {
      pins.style.opacity = String(steady)
      projectPins()
    }
  }
  return { translate, prepare, draw }
}
