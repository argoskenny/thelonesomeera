import { gsap } from 'gsap'
import { MathUtils } from 'three'
import { finishes, local } from './copy'
import type { createFilm } from './film'

type Film = Awaited<ReturnType<typeof createFilm>>
export function atelier(film: Film, click: () => void, reduce: boolean) {
  const { settings, orbit } = film
  const tabs = document.querySelector<HTMLElement>('#categories')!
  const items = document.querySelector<HTMLElement>('#options')!
  const label = document.querySelector<HTMLElement>('#finishName')!
  const stage = document.querySelector('canvas')!
  let active = 0
  const selected = [0, 0, 0, 2, 0]
  function change(index: number) {
    click()
    selected[active] = index
    if (active === 0) settings.paint.set(finishes[0].colors![index])
    if (active === 1 && settings.rim !== index) {
      settings.rim = index
      gsap.fromTo(items, { opacity: 0.5 }, { opacity: 1, duration: reduce ? 0 : 0.42 })
    }
    if (active === 2) settings.brake.set(finishes[2].colors![index])
    if (active === 3)
      gsap.to(settings, { light: [0, 0.46, 1][index], duration: reduce ? 0 : 0.53, overwrite: true })
    if (active === 4) settings.surface = index
    mark()
  }
  function mark() {
    Array.from(items.children).forEach((b, i) =>
      b.setAttribute('aria-pressed', String(selected[active] === i)),
    )
    const tab = finishes[active]
    label.textContent = tab.colors ? local(tab.options[selected[active]]) : ''
  }
  function draw() {
    tabs.replaceChildren()
    items.replaceChildren()
    for (const [i, tab] of finishes.entries()) {
      const b = tabs.appendChild(document.createElement('button'))
      b.textContent = local(tab.name)
      b.setAttribute('aria-pressed', String(i === active))
      b.onclick = () => {
        active = i
        click()
        draw()
        ;(tabs.children[i] as HTMLElement).focus({ preventScroll: true })
      }
    }
    const tab = finishes[active]
    tab.options.forEach((option, i) => {
      const b = items.appendChild(document.createElement('button'))
      b.title = local(option)
      b.setAttribute('aria-label', b.title)
      if (tab.colors) {
        b.className = 'chip'
        b.style.setProperty('--paint', tab.colors[i])
      } else b.textContent = b.title
      b.onclick = () => change(i)
    })
    mark()
    if (!reduce)
      gsap.fromTo(items, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, overwrite: true })
  }
  function zoom(by: number) {
    orbit.zoom = MathUtils.clamp(orbit.zoom * by, 0.43, 1.37)
  }
  function reset() {
    orbit.x = orbit.y = 0
    orbit.zoom = 1
  }
  document.getElementById('plus')!.onclick = () => zoom(0.838)
  document.getElementById('minus')!.onclick = () => zoom(1.19)
  document.getElementById('reset')!.onclick = reset
  let distance = 0
  const points = new Map<number, PointerEvent>()
  const span = () => {
    const [a, b] = points.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  stage.addEventListener('pointerdown', (e) => {
    if (!stage.classList.contains('orbit')) return
    stage.setPointerCapture(e.pointerId)
    points.set(e.pointerId, e)
    if (points.size === 2) distance = span()
  })
  stage.addEventListener('pointermove', (e) => {
    const last = points.get(e.pointerId)
    if (!last) return
    points.set(e.pointerId, e)
    if (points.size >= 2) {
      const current = Math.max(1, span())
      zoom(distance / current)
      distance = current
    } else {
      orbit.x -= ((e.clientX - last.clientX) * 258) / innerWidth
      orbit.y = MathUtils.clamp(orbit.y + ((e.clientY - last.clientY) * 123) / innerHeight, -9, 71)
    }
  })
  stage.addEventListener('lostpointercapture', (e) => points.delete(e.pointerId))
  stage.addEventListener(
    'wheel',
    (e) => {
      if (!stage.classList.contains('orbit') || !(e.ctrlKey || e.altKey)) return
      e.preventDefault()
      zoom(Math.exp(e.deltaY * 0.004))
    },
    { passive: false },
  )
  return {
    draw,
    reset,
    zoom,
    summary: () => finishes.map((tab, i) => local(tab.options[selected[i]])).join(' · '),
  }
}
