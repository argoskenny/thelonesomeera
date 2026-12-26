import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { createFilm } from './film'
import { word } from './stage'
import { Acoustics } from './sound'
import { invitation } from './invitation'
import { atelier } from './atelier'
import { cockpit } from './cockpit'
import { inspect } from './inspection'
import { engineeringTime, filmTime, scrollFraction, systemAt } from './sections'
import { language, local, sections, setLanguage, tr } from './copy'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const loader = $('#loader'),
  stage = $<HTMLCanvasElement>('#stage')
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches
const audio = new Acoustics()
setLanguage(language, new URLSearchParams(location.search).has('lang'))
loader.querySelector('path')!.setAttribute('d', word)
function loading(n: number) {
  $<HTMLProgressElement>('progress').value = n
  $('#loader span').textContent = Math.round(n) + '%'
}
function failure(error: unknown) {
  console.error(error)
  loader.style.cssText = ''
  loader.replaceChildren()
  loader.appendChild(document.createElement('p')).textContent = tr('error')
  const retry = loader.appendChild(document.createElement('button'))
  retry.textContent = tr('retry')
  retry.onclick = () => location.reload()
}
stage.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  failure(new Error('WebGL context lost'))
})

async function start() {
  const film = await createFilm(stage, loading)
  const studio = atelier(film, () => audio.click(), reduce)
  invitation(studio.summary)
  const contents = $<HTMLDialogElement>('#contents')
  const chapterButtons: HTMLElement[] = []
  const engineering = inspect(film, go, () => audio.click(), reduce)
  const state = { entry: reduce ? 1 : 0, progress: 0 }
  let sound = false,
    chapter = -1
  let target = 0,
    last = 0,
    elapsed = 0
  const current = $('#current'),
    next = $('#next'),
    configure = $('#configure')
  const cursor = $('#cursor'),
    custom = $('#custom'),
    eng = $('#engineering'),
    final = $('#final')
  let outsidePosition = 0
  const interior = cockpit(
    film,
    () => audio.click(),
    (active) => {
      jump?.kill()
      if (active) {
        outsidePosition = scrollY / length()
        if (contents.open) contents.close()
        engineering.draw(0)
      } else {
        // Reframe the same shot if the phone rotated inside the cabin.
        window.scrollTo(0, outsidePosition * length())
        target = filmTime(outsidePosition)
      }
      stage.classList.toggle('orbit', !active && chapter === 4)
    },
    reduce,
  )
  const shots = [$('#aero'), $('#run')]
  const length = () => document.documentElement.scrollHeight - innerHeight
  const chapterAt = (p: number) =>
    p < 0.61 ? 0 : p < 1.68 ? 1 : p < 2.738 ? 2 : p < 3.72 ? 3 : p < 4.49 ? 4 : 5
  function go(index: number) {
    if (contents.open) contents.close()
    const start = scrollY
    const goal = scrollFraction(index) * length()
    const cursor = { y: start }
    const duration = reduce ? 0 : Math.min(1.8, 0.54 + Math.abs(state.progress - index) * 0.31)
    jump?.kill()
    audio.click()
    // A direct jump across multiple assemblies would otherwise race through
    // several extreme close-ups in a few frames. Manual scroll stays continuous.
    if (!reduce && Math.abs(systemAt(state.progress) - systemAt(index)) > 1) {
      const layers = [stage, $('#cutaway')]
      const fadeIn = () => gsap.to(layers, { opacity: 1, duration: 0.39, overwrite: true })
      jump = gsap.to(layers, {
        opacity: 0,
        duration: 0.24,
        overwrite: true,
        onInterrupt: fadeIn,
        onComplete() {
          window.scrollTo(0, goal)
          state.progress = target = index
          if (index > 0) state.entry = 1
          fadeIn()
        },
      })
      return
    }
    jump = gsap.to(cursor, {
      y: goal,
      ease: 'power2.inOut',
      duration,
      onUpdate: () => window.scrollTo(0, cursor.y),
    })
  }
  let jump: gsap.core.Tween | undefined
  for (const type of ['touchstart', 'wheel', 'pointerdown'])
    window.addEventListener(type, () => jump?.kill(), { passive: true })
  function drawChapter(force = false) {
    const p = state.progress,
      i = chapterAt(p)
    // Clear the caption as the nose enters the upper left of the overhead shot.
    for (const [j, e] of shots.entries()) {
      const visible = j === 0 ? i === 1 && p < 1.19 : i === 3
      if (!force && e.classList.contains('show') === visible) continue
      e.classList.toggle('show', visible)
      e.setAttribute('aria-hidden', String(!visible))
    }
    if (i === chapter && !force) return
    chapter = i
    current.querySelector('b')!.textContent = '0' + (i + 1)
    current.querySelector('span')!.textContent = local(sections[i])
    if (!reduce)
      gsap.fromTo(
        current.querySelector('span'),
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0% 0 0)', duration: 0.49, overwrite: true },
      )
    chapterButtons.forEach((b, j) =>
      j % 6 === chapter ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'),
    )
    next.hidden = i === 2 || i === 4
    next.classList.toggle('up', i === 5)
    next.setAttribute('aria-label', tr(i === 5 ? 'reset' : 'next'))
    next.querySelector('span')!.textContent = tr(i === 5 ? 'reset' : 'next')
    configure.querySelector('span')!.textContent = tr(i === 4 ? 'finish' : 'configure')
    stage.classList.toggle('orbit', !interior.active && i === 4)
    custom.hidden = i !== 4
    final.hidden = i !== 5
    if (!reduce) {
      const block = [null, shots[0], eng, shots[1], custom, final][i]
      if (block && !block.classList.contains('copy'))
        gsap.fromTo(block, { opacity: 0 }, { opacity: 1, duration: 0.42, overwrite: true })
      const title = block?.querySelector('h2')
      if (title)
        gsap.fromTo(
          title,
          { clipPath: 'inset(100% 0 0)', letterSpacing: '.06em' },
          {
            clipPath: 'inset(0% 0 0)',
            letterSpacing: '-.035em',
            duration: 0.88,
            ease: 'power3.out',
            overwrite: true,
          },
        )
    }
  }
  for (const where of ['nav', '#chapters'])
    sections.forEach((_, i) => {
      const button = $(where).appendChild(document.createElement('button'))
      button.onclick = () => go(i)
      chapterButtons.push(button)
    })
  function translate() {
    chapterButtons.forEach((b, i) => {
      const title = local(sections[i % 6])
      b.setAttribute('aria-label', title)
      if (i >= 6) b.textContent = title
      else b.title = title
    })
    $('#language').textContent = language === 'en' ? 'EN' : '繁中'
    $('#audio span').textContent = tr(sound ? 'on' : 'sound')
    $('#audio').setAttribute('aria-label', tr(sound ? 'on' : 'sound'))
    studio.draw()
    engineering.translate()
    interior.translate()
    drawChapter(true)
  }
  $('#language').onclick = () => {
    setLanguage(language === 'en' ? 'zh' : 'en', true)
    translate()
  }
  $('#audio').onclick = async () => {
    sound = await audio.toggle()
    $('#audio span').textContent = tr(sound ? 'on' : 'sound')
    $('#audio').setAttribute('aria-label', tr(sound ? 'on' : 'sound'))
    $('#audio').setAttribute('aria-pressed', String(sound))
  }
  $('#menu').onclick = current.onclick = () => contents.showModal()
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector<HTMLElement>('.close')!.onclick = () => dialog.close()
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close()
    })
  }
  configure.onclick = () => go(chapter === 4 ? 5 : 4)
  next.onclick = () => {
    if (chapter === 5) {
      studio.reset()
      window.scrollTo(0, 0)
      state.progress = target = 0
      if (!reduce)
        gsap.fromTo(state, { entry: 0 }, { entry: 1, duration: 2.76, ease: 'power1.inOut', overwrite: true })
    } else go(chapter + 1)
  }
  window.addEventListener('keydown', (e) => {
    if (
      interior.active ||
      e.target instanceof HTMLInputElement ||
      document.querySelector('dialog[open]') ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey
    )
      return
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      go(e.key === 'Home' ? 0 : 5)
    }
    if (chapter !== 4) return
    if (e.key.startsWith('Arrow')) e.preventDefault()
    if (e.key === 'ArrowLeft') film.orbit.x -= 16
    if (e.key === 'ArrowRight') film.orbit.x += 16
    if (e.key === 'ArrowUp') film.orbit.y = Math.min(71, film.orbit.y + 9)
    if (e.key === 'ArrowDown') film.orbit.y = Math.max(-9, film.orbit.y - 9)
    if (e.key === '+' || e.key === '=') studio.zoom(0.85)
    if (e.key === '-') studio.zoom(1.18)
    if (e.key === '0') studio.reset()
  })
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    window.addEventListener('pointermove', (e) => {
      if (interior.active) return
      film.pointer.set((2 * e.clientX) / innerWidth - 1, (2 * e.clientY) / innerHeight - 1)
      cursor.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)'
      cursor.classList.toggle('visible', e.target === stage)
    })
    document.documentElement.addEventListener('pointerleave', () => cursor.classList.remove('visible'))
    for (const button of document.querySelectorAll<HTMLElement>('#audio,#menu,#book,#configure,.close')) {
      button.onpointermove = (e) => {
        const b = button.getBoundingClientRect()
        gsap.to(button, {
          x: (e.clientX - b.left - b.width / 2) * 0.17,
          y: (e.clientY - b.top - b.height / 2) * 0.29,
          duration: 0.31,
          overwrite: true,
        })
      }
      button.onpointerleave = () =>
        gsap.to(button, { x: 0, y: 0, duration: 0.53, ease: 'elastic.out(1,.55)', overwrite: true })
    }
  }
  gsap.registerPlugin(ScrollTrigger)
  ScrollTrigger.config({ ignoreMobileResize: true })
  const read = () => {
    target = filmTime(scrollY / length())
  }
  ScrollTrigger.create({ start: 0, end: 'max', invalidateOnRefresh: true, onUpdate: read, onRefresh: read })
  const startTime = engineeringTime(location.hash)
  if (startTime !== null) window.scrollTo(0, length() * scrollFraction(startTime))
  window.addEventListener('hashchange', () => {
    interior.route()
    const time = engineeringTime(location.hash)
    if (time !== null) go(time)
  })
  read()
  state.progress = target
  if (target > 0.03) state.entry = 1
  translate()
  interior.route()
  loading(100)
  gsap.to(loader, { autoAlpha: 0, duration: reduce ? 0 : 0.37 })
  if (!reduce && target <= 0.03) gsap.to(state, { entry: 1, duration: 2.72, ease: 'power1.inOut' })
  function tick(time: number) {
    const dt = last ? Math.max(0.001, Math.min(0.084, (time - last) / 1000)) : 0.016
    last = time
    if (document.hidden) {
      requestAnimationFrame(tick)
      return
    }
    if (interior.active) {
      interior.draw(dt)
      audio.update(state.progress, 0, true)
      requestAnimationFrame(tick)
      return
    }
    if (!reduce) elapsed += dt
    const prev = state.progress
    state.progress = reduce ? target : prev + (target - prev) * (1 - Math.exp(-dt * 10.4))
    if (Math.abs(state.progress - target) < 0.0002) state.progress = target
    if (target > 0.0001 && state.entry < 1) {
      gsap.killTweensOf(state)
      state.entry = Math.min(1, state.entry + dt * 3.8)
    }
    const p = state.progress
    engineering.prepare(p, chapterAt(p) === 2)
    const steady = film.render(dt, elapsed, p, state.entry)
    audio.update(p, (p - prev) / dt)
    drawChapter()
    engineering.draw(steady)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
start().catch(failure)
