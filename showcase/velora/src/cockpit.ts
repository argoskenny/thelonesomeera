import * as T from 'three'
import { gsap } from 'gsap'
import { tr, local } from './copy'
import type { createFilm } from './film'
import { guides } from './cockpit-copy'
import { cockpitHash, cockpitIndex, nearestYaw, seatView } from './seat'
import './cockpit.css'

type Film = Awaited<ReturnType<typeof createFilm>>
const { clamp, degToRad } = T.MathUtils

export function cockpit(film: Film, click: () => void, onChange: (active: boolean) => void, reduce: boolean) {
  const get = (id: string) => document.getElementById(id)!
  const seat = get('seat'),
    stage = get('stage'),
    section = get('interior'),
    guide = get('seatGuide')
  const options = get('seatOptions')
  const dots = get('seatPins')
  const pointers = new Map<number, PointerEvent>()
  const caster = new T.Raycaster(),
    pointer = new T.Vector2(),
    projected = new T.Vector3()
  const anchors = [new T.Vector3(-150, 26, 22), new T.Vector3(-203, 11, 5), new T.Vector3(-83, 122, 12)]
  let active = false,
    part = -1,
    previousHash = ''
  let destination = seatView(-1, innerWidth, innerHeight)
  const pose = { ...destination }
  const axes = Object.keys(pose) as (keyof typeof pose)[]
  let dirty = 0,
    zoom = 1,
    dragging = false,
    flight = false
  const controls = guides.map((_, i) => {
    const button = get('stations').appendChild(document.createElement('button'))
    const pin = dots.appendChild(document.createElement('button'))
    pin.appendChild(document.createElement('span'))
    pin.tabIndex = -1
    button.onclick = () => select(part === i ? -1 : i)
    pin.onclick = () => select(i)
    return { button, pin }
  })

  function describe() {
    const model = film.cabin(),
      item = guides[part]
    guide.querySelector('h2')!.textContent = local(item.title)
    guide.querySelector('p')!.textContent = local(item.intro)
    get('seatSetting').textContent = local(item.control)
    options.replaceChildren()
    item.options.forEach((label, i) => {
      const b = options.appendChild(document.createElement('button'))
      b.textContent = local(label)
      b.onclick = () => setting(i)
    })
    feedback(model.settings[part])
    guide.scrollTop = 0
  }
  function feedback(selected: number) {
    Array.from(options.children).forEach((b, i) => b.setAttribute('aria-pressed', String(selected === i)))
    get('seatFeedback').textContent = local(guides[part].notes[selected])
  }
  function setting(index: number) {
    const model = film.cabin()
    if (index === model.settings[part]) return
    click()
    model.settings[part] = index
    model.refresh()
    feedback(index)
    dirty = 0.9
  }
  function translate(opening = false) {
    const label = tr(active ? 'outside' : 'cockpit')
    seat.querySelector('span')!.textContent = label
    seat.setAttribute('aria-label', label)
    stage.setAttribute('aria-label', tr(active ? 'inside' : 'story'))
    get('forward').title = tr('front')
    get('seatIn').title = tr('zoomIn')
    get('seatOut').title = tr('zoomOut')
    controls.forEach(({ button, pin }, i) => {
      const title = local(guides[i].name)
      button.textContent = pin.firstElementChild!.textContent = title
      pin.setAttribute('aria-label', title)
    })
    if (!active) return
    if (!opening && part >= 0) describe()
    film.cabin().refresh()
    dirty = Math.max(dirty, 0.2)
  }
  function mark() {
    stage.classList.remove('over-control')
    guide.hidden = part < 0
    dots.hidden = part >= 0
    section.classList.toggle('reading', part >= 0)
    controls.forEach(({ button }, i) => button.setAttribute('aria-pressed', String(part === i)))
    if (part >= 0) {
      describe()
      if (!reduce)
        gsap.fromTo(
          guide,
          { opacity: 0 },
          { opacity: 1, duration: 0.42, ease: 'power2.out', overwrite: true },
        )
    }
    const hash = cockpitHash(part)
    if (location.hash !== hash) history.replaceState(history.state, '', hash)
  }
  function frame() {
    destination = seatView(part, innerWidth, innerHeight)
    destination.yaw = nearestYaw(pose.yaw, destination.yaw)
    zoom = 1
    flight = true
    dirty = Math.max(dirty, 0.15)
  }
  function select(next: number) {
    part = next
    click()
    mark()
    frame()
    if (guide.hidden && guide.contains(document.activeElement)) stage.focus({ preventScroll: true })
  }
  function enter(index: number) {
    if (active) {
      select(index)
      return
    }
    previousHash = cockpitIndex(location.hash) === null ? location.hash : ''
    active = true
    part = index
    onChange(true)
    document.documentElement.classList.add('in-cockpit')
    section.hidden = false
    seat.setAttribute('aria-expanded', 'true')
    stage.tabIndex = 0
    translate(true)
    mark()
    frame()
    Object.assign(pose, destination)
    if (!reduce) {
      dirty = 0.86
      film.cabin().wake()
      pose.fov += 5
      pose.pitch -= 4
      gsap.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.56, overwrite: true })
    }
  }
  function leave() {
    active = false
    part = -1
    pointers.clear()
    stage.removeAttribute('tabindex')
    stage.classList.remove('over-control')
    document.documentElement.classList.remove('in-cockpit')
    section.hidden = true
    seat.setAttribute('aria-expanded', 'false')
    if (cockpitIndex(location.hash) !== null)
      history.replaceState(history.state, '', location.pathname + location.search + previousHash)
    translate()
    onChange(false)
    seat.focus({ preventScroll: true })
    if (!reduce) gsap.fromTo(stage, { opacity: 0 }, { opacity: 1, duration: 0.4, overwrite: true })
  }
  function route() {
    const index = cockpitIndex(location.hash)
    if (index !== null) enter(index)
    else if (active) leave()
  }
  seat.onclick = () => {
    click()
    if (active) leave()
    else enter(-1)
  }
  get('panorama').onclick = get('forward').onclick = () => select(-1)
  function magnify(factor: number) {
    zoom = clamp(zoom * factor, 19 / destination.fov, 105 / destination.fov)
    dirty = Math.max(dirty, 0.16)
  }
  get('seatOut').onclick = () => magnify(1.17)
  get('seatIn').onclick = () => magnify(0.85)
  function look(x: number, y: number) {
    if (part >= 0) {
      part = -1
      mark()
      const current = seatView(-1, innerWidth, innerHeight)
      destination = { ...current, yaw: pose.yaw, pitch: pose.pitch }
      zoom = Math.min(1, pose.fov / current.fov)
    }
    flight = false
    destination.yaw += x
    destination.pitch = clamp(destination.pitch + y, -88, 88)
    dirty = Math.max(dirty, 0.1)
  }

  function hit(e: PointerEvent) {
    const model = film.cabin()
    pointer.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight)
    caster.setFromCamera(pointer, model.camera)
    const first = caster.intersectObjects(model.parts)[0]
    if (!first) return
    const i = model.parts.findIndex((group) => first.object.parent === group)
    if (i < 0) return
    return { i, point: model.parts[i].worldToLocal(first.point) }
  }
  function clickable(target: ReturnType<typeof hit>) {
    if (!target) return false
    const { i, point } = target
    if (i !== part || i === 1) return true
    if (i === 0) return Math.hypot(point.x - 88, point.y + 25) < 23
    return (Math.abs(point.y - 15) < 17 && Math.abs(point.x) < 51) || Math.hypot(point.x, point.y + 132) < 35
  }
  function pick(e: PointerEvent) {
    const target = hit(e)
    if (!target || !clickable(target)) return
    const { i, point } = target
    if (part !== i) {
      select(i)
      return
    }
    const current = film.cabin().settings[part]
    if (i === 2) {
      // In the console's own coordinate system these are the three
      // swatches painted on the tilted touch display and the rotary dial.
      if (point.y > -10) setting(clamp(1 + Math.round(point.x / 32), 0, 2))
      else setting((current + 1) % 3)
    } else setting((current + 1) % guides[i].options.length)
  }
  const span = () => {
    const [a, b] = pointers.values()
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!active || e.button !== 0) return
    stage.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    dragging = pointers.size > 1
  })
  stage.addEventListener('pointermove', (e) => {
    if (!active) return
    const last = pointers.get(e.pointerId)
    if (!last) {
      if (e.pointerType === 'mouse') stage.classList.toggle('over-control', clickable(hit(e)))
      return
    }
    const dx = e.clientX - last.clientX,
      dy = e.clientY - last.clientY
    if (!dragging && Math.hypot(dx, dy) < 5) return
    dragging = true
    const distance = pointers.size > 1 ? span() : 0
    pointers.set(e.pointerId, e)
    if (distance) magnify(distance / span())
    else {
      const rate = clamp(180 / innerWidth, 0.125, 0.39) * Math.min(1, pose.fov / 58)
      look(dx * rate, dy * rate)
    }
  })
  stage.addEventListener('pointerup', (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.delete(e.pointerId)
    if (!dragging) pick(e)
  })
  for (const type of ['pointercancel', 'lostpointercapture'] as const)
    stage.addEventListener(type, (e) => pointers.delete(e.pointerId))
  stage.addEventListener(
    'wheel',
    (e) => {
      if (!active) return
      e.preventDefault()
      magnify(Math.exp(e.deltaY * (e.deltaMode ? 0.03 : e.ctrlKey ? 0.01 : 0.0015)))
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (!active || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
    switch (e.key) {
      case 'Escape':
        if (part < 0) leave()
        else select(-1)
        break
      case 'Home':
      case '0':
        select(-1)
        break
      case 'ArrowLeft':
        look(13, 0)
        break
      case 'ArrowRight':
        look(-13, 0)
        break
      case 'ArrowUp':
        look(0, 10)
        break
      case 'ArrowDown':
        look(0, -10)
        break
      case '+':
      case '=':
        magnify(0.86)
        break
      case '-':
        magnify(1.16)
        break
      default:
        return
    }
    e.preventDefault()
  })
  window.addEventListener('resize', () => {
    if (!active) return
    const next = seatView(part, innerWidth, innerHeight)
    destination = { ...next, yaw: destination.yaw, pitch: destination.pitch }
    magnify(1)
  })

  function draw(dt: number) {
    const k = reduce ? 1 : 1 - Math.exp(-(flight ? 7.9 : 20) * dt)
    let moving = false
    for (const key of axes) {
      const v = key === 'fov' ? destination.fov * zoom : destination[key]
      const delta = v - pose[key]
      if (Math.abs(delta) < 0.00035) pose[key] = v
      else {
        pose[key] += k * delta
        moving = true
      }
    }
    // The room is stationary. Retain the frame once the camera and LED
    // colours settle instead of submitting the same geometry while reading.
    if (!moving && dirty <= 0) return
    dirty -= dt
    const model = film.cabin(),
      camera = model.camera
    const w = innerWidth,
      h = innerHeight
    camera.aspect = w / h
    camera.fov = pose.fov
    // Lean away from the central headrest during an over-the-shoulder
    // glance. A periodic path keeps the view continuous over a full turn.
    const yaw = degToRad(pose.yaw)
    const turn = T.MathUtils.smoothstep(-Math.cos(yaw), -0.12, 0.92)
    camera.position.set(-0.265 * Math.sin(yaw) * turn, pose.eye + 0.039 * turn, -pose.z - 0.25 * turn)
    camera.rotation.set(degToRad(pose.pitch), yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8] = 1 - 2 * pose.cx
    camera.projectionMatrix.elements[9] = 2 * pose.cy - 1
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    film.renderCabin(dt, reduce ? 1 : 1 - Math.exp(-dt * 9))
    if (part >= 0) return
    controls.forEach(({ pin }, i) => {
      projected.copy(anchors[i]).applyMatrix4(model.parts[i].matrixWorld).project(camera)
      const x = ((projected.x + 1) * w) / 2,
        y = ((1 - projected.y) * h) / 2
      pin.hidden = projected.z > 1 || projected.z < 0 || x < 21 || x > w - 21 || y < 65 || y > h - 84
      pin.classList.toggle('label-right', x < 205)
      if (!pin.hidden) pin.style.transform = 'translate3d(' + (x - 22) + 'px,' + (y - 22) + 'px,0)'
    })
  }
  return {
    get active() {
      return active
    },
    draw,
    route,
    translate,
  }
}
