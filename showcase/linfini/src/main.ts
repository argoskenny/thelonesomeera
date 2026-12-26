import './style.css'
import { MathUtils, Vector2 } from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { stage, type Frame } from './stage'
import { durations } from './shots'
import { scents } from './bottle'
import { createBag, prices } from './bag'

gsap.registerPlugin(ScrollTrigger)
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const buttons = (s: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(s + ' button'))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const state: Frame = {
  progress: 0,
  time: 0,
  intro: reduced.matches ? 1 : 0,
  zoom: 0,
  turn: 0,
  pitch: 0,
  pointer: new Vector2(),
  change: 0,
  edition: 0,
  next: 0,
  from: 0,
  ml: 100,
  still: reduced.matches,
}
const lenis = new Lenis({ lerp: 0.105, smoothWheel: !state.still, autoRaf: false })
const track = ScrollTrigger.create({
  trigger: '#story',
  start: 'top top',
  end: 'bottom bottom',
  onUpdate: (self) => {
    state.progress = self.progress
  },
})
lenis.on('scroll', ScrollTrigger.update)
const stops = [0, 0.25, 0.5, 0.775, 1]
const notes = [0.404, 0.5, 0.589]
function go(progress: number) {
  lenis.scrollTo(progress * lenis.limit, {
    immediate: state.still,
    duration: 0.8 + Math.abs(progress - state.progress) * 1.25,
    easing: (u) => u * u * (3 - 2 * u),
  })
}

const shared = (
  window as Window & {
    tleLanguage?: { current: string; save: (value: string) => void }
  }
).tleLanguage
function locale() {
  const lang = new URL(location.href).searchParams.get('lang')
  if (lang === 'en' || lang === 'zh') return lang === 'en'
  if (shared) return shared.current === 'en'
  try {
    const saved = document.cookie.match(/(?:^|; )tle-lang=(en|zh)(?:;|$)/)?.[1]
    if (saved) return saved === 'en'
  } catch {
    /* Use browser language with restricted storage. */
  }
  return !/^zh(-|$)/i.test(navigator.languages?.[0] || navigator.language)
}
let en = locale()
const tr = (english: string, chinese: string) => (en ? english : chinese)
const chapters = () =>
  en
    ? ['The Reveal', 'The Object', 'The Essence', 'The Collection', 'The Finale']
    : ['初現', '瓶身工藝', '香氣層次', '香水系列', '餘韻']
const ingredients = () =>
  en ? ['Bergamot', 'Damask Rose', 'Oud Wood'] : ['佛手柑', '大馬士革玫瑰', '沉香木']
const poems = [
  [
    'Black pepper cuts through dark oud, leaving a trail of warm amber.',
    '黑胡椒劃開沉香的幽暗，\n琥珀的暖意留在肌膚上。',
  ],
  [
    'Damask rose unfolds over crushed pink pepper and a veil of musk.',
    '粉紅胡椒揉開大馬士革玫瑰，\n一層麝香輕覆花瓣。',
  ],
  [
    'A flash of bergamot, sea salt on skin and cool cedarwood.',
    '佛手柑的清香一閃而過，\n肌膚上留下海鹽與雪松。',
  ],
  [
    'Golden amber melts into sandalwood and the smoky sweetness of vanilla.',
    '金色琥珀緩緩融入檀香，\n香草的甜裡透出一絲煙燻。',
  ],
]
const menu = $<HTMLDialogElement>('#menu')
let paused = false
function lock(open: boolean) {
  paused = open
  if (open) lenis.stop()
  else lenis.start()
}
const bag = createBag(
  (count) => {
    $('#count').textContent = '(' + count + ')'
  },
  () => go(stops[3]),
  lock,
)
const label = (s: string, name: string) => $(s).setAttribute('aria-label', name)
const active = (s: string, idx: number) =>
  buttons(s).forEach((el, i) => el.setAttribute('aria-pressed', String(idx === i)))
const micro = (s: string, value: string) => {
  $(s).textContent = value
}
const nav = $('#menu nav')
for (const stop of stops) {
  const el = document.createElement('button')
  el.onclick = () => menu.close(String(stop))
  nav.append(el)
}
menu.addEventListener('close', () => {
  lock(false)
  if (menu.returnValue) go(+menu.returnValue)
})
function openMenu() {
  menu.returnValue = ''
  menu.showModal()
  lock(true)
}
menu.onclick = (event) => {
  if (event.target === menu && event.clientX > menu.getBoundingClientRect().right) menu.close()
}
$('#menu-open').onclick = $('#position').onclick = openMenu
$('#menu-close').onclick = () => menu.close()
$('#bag').onclick = bag.open
$('#home').onclick = () => go(0)
$('#scroll').onclick = () => go(stops[1])
$('#purchase').onclick = () => go(stops[3])
let chapter = -1,
  note = -1,
  wanted = 0
let zoom = 0,
  yaw = 0,
  pitch = 0
function resetView() {
  yaw = pitch = zoom = 0
  zoomLabel()
}
function zoomLabel() {
  $('#collection').classList.toggle('enlarged', !!zoom)
  $('#zoom').setAttribute('aria-pressed', String(zoom > 0))
  label('#zoom', zoom ? tr('Zoom out', '縮小') : tr('Zoom in', '放大'))
}
function narrate(i: number, j: number) {
  if (chapter !== i) {
    chapter = i
    micro('#num', '0' + (i + 1))
    micro('#chapter', chapters()[i])
    label('#position', chapters()[i] + ' · ' + tr('Chapters', '章節'))
    buttons('#menu nav').forEach((el, k) => el.setAttribute('aria-current', String(k === i)))
    micro(
      '#forward span',
      i < 3 ? tr('Collection', '香水系列') : i === 3 ? tr('Finale', '尾聲') : tr('Back to top', '回到開頭'),
    )
    $('#forward').classList.toggle('up', i === 4)
    if (i !== 3) resetView()
    label('#film', chapters()[i] + ' · L’INFINI ' + scents[i < 3 ? 0 : wanted].name)
  }
  if (note !== j) {
    note = j
    micro('#essence h2', ingredients()[j])
    micro('#essence p', (en ? ['Top notes', 'Heart notes', 'Base notes'] : ['前調', '中調', '後調'])[j])
    active('.stops', j)
  }
}
function price() {
  return prices[scents[wanted].name][state.ml === 50 ? 0 : 1]
}
function details() {
  const name = scents[wanted].name
  micro('#detail h2', name)
  micro('#copy', poems[wanted][en ? 0 : 1])
  micro('#price', '€ ' + price())
  micro('#purchase span', tr('Shop ', '選購 ') + name)
  active('#switch', wanted)
  active('#sizes', state.ml === 50 ? 0 : 1)
  if (chapter === 3) label('#film', chapters()[3] + ' · L’INFINI ' + name)
}
function language() {
  document.documentElement.lang = en ? 'en' : 'zh-Hant'
  document.title = tr('L’INFINI — A Fragrance Experience', 'L’INFINI｜香氛之旅')
  micro('#lang', tr('EN', '繁中'))
  label('#lang', tr('切換至繁體中文', 'Switch to English'))
  micro('#menu-open span:last-child', tr('Menu', '選單'))
  label('#menu-open', tr('Menu', '選單'))
  label('#menu-close', tr('Close menu', '關閉選單'))
  label('#menu', tr('Chapters', '章節導覽'))
  label('#bag', tr('Shopping bag', '購物袋'))
  label('#home', tr('L’INFINI · Back to top', 'L’INFINI · 回到開頭'))
  micro('#scroll', tr('Scroll to explore', '向下捲動探索'))
  $('#object h2').innerHTML = tr('The <em>Object</em>', '瓶身工藝')
  micro('#object p', tr('Gold   /   Crystal', '鎏金   /   水晶玻璃'))
  $('#finale h2').innerHTML = tr('A trace of<br><em>infinity.</em>', '一縷香氣<br>無盡餘韻')
  micro('#add span', tr('Add to bag', '加入購物袋'))
  micro('#concentration', tr('Eau de parfum', '淡香精'))
  label('#prev', tr('Previous fragrance', '上一款香水'))
  label('#next', tr('Next fragrance', '下一款香水'))
  const help = tr(
    'Drag or use arrow keys to rotate. Swipe to switch fragrances.',
    '拖曳或按方向鍵旋轉，快速滑動切換香水。',
  )
  label('#drag', help)
  $('#drag').title = help
  buttons('#menu nav').forEach((button, i) => {
    button.innerHTML = '<span>0' + (i + 1) + '</span>' + chapters()[i]
  })
  buttons('.stops').forEach((button, i) => button.setAttribute('aria-label', ingredients()[i]))
  chapter = note = -1
  bag.language(en)
  details()
  zoomLabel()
  compose()
}
$('#lang').onclick = () => {
  en = !en
  const value = en ? 'en' : 'zh'
  if (shared) shared.save(value)
  else {
    const url = new URL(location.href)
    url.searchParams.set('lang', value)
    history.replaceState(history.state, '', url)
    try {
      document.cookie = 'tle-lang=' + value + '; Max-Age=31536000; Path=/; SameSite=Lax'
    } catch {
      /* URL persists. */
    }
  }
  language()
}
$('#forward').onclick = () => go(chapter < 3 ? stops[3] : chapter === 3 ? 1 : 0)
buttons('.stops').forEach((b, i) => (b.onclick = () => go(notes[i])))
$('#add').onclick = () => bag.add(scents[wanted].name, state.ml, price())
buttons('#sizes').forEach(
  (b, i) =>
    (b.onclick = () => {
      state.ml = i ? 100 : 50
      details()
    }),
)
// A single linear clock drives the two botanical cuts, the camera and the
// flacon. Coalesce repeated taps before the first plant enters. Thereafter
// finish the current movement briskly and honour only the last request.
let exchange: gsap.core.Tween | undefined
function beginShot() {
  state.from = state.edition
  state.next = wanted
  exchange = gsap.fromTo(
    state,
    { change: 0 },
    {
      change: 1,
      duration: durations[wanted],
      ease: 'none',
      onUpdate: () => {
        if (state.change >= 0.5) state.edition = state.next
      },
      onComplete: () => {
        state.edition = state.next
        state.change = 0
        exchange = undefined
        if (wanted !== state.edition) beginShot()
      },
    },
  )
}
function select(index: number) {
  index = (index + 4) % 4
  if (wanted === index) return
  wanted = index
  resetView()
  if (state.still) {
    state.edition = wanted
    details()
    return
  }
  if (!exchange) beginShot()
  else if (state.change < 0.075) {
    if (state.from === wanted) {
      exchange.kill()
      state.change = 0
      exchange = undefined
    } else {
      state.next = wanted
      exchange.duration(durations[wanted])
    }
  } else exchange.timeScale(wanted === state.next ? 1 : 3.4)
  gsap.killTweensOf('#detail')
  gsap.fromTo(
    '#detail',
    { opacity: 0, y: 9 },
    { opacity: 1, y: 0, delay: 0.24, duration: 1.18, ease: 'power2.inOut', overwrite: true },
  )
  details()
}
buttons('#switch').forEach((b, i) => (b.onclick = () => select(i)))
$('#prev').onclick = () => select(wanted - 1)
$('#next').onclick = () => select(wanted + 1)
$('#zoom').onclick = () => {
  zoom = 1 - zoom
  zoomLabel()
}
const drag = $('#drag')
let start: { x: number; y: number; time: number; yaw: number; pitch: number } | undefined
drag.onpointerdown = (e) => {
  drag.setPointerCapture(e.pointerId)
  start = { x: e.clientX, y: e.clientY, time: e.timeStamp, yaw, pitch }
}
drag.onpointermove = (e) => {
  if (!start) return
  yaw = start.yaw + (e.clientX - start.x) * 0.013
  pitch = MathUtils.clamp(start.pitch + (e.clientY - start.y) * 0.008, -0.93, 1.14)
}
drag.onpointerup = (e) => {
  if (
    start &&
    e.timeStamp - start.time < 335 &&
    Math.abs(e.clientX - start.x) > 65 &&
    e.pointerType !== 'mouse'
  ) {
    select(wanted + (e.clientX < start.x ? 1 : -1))
  }
  start = undefined
}
drag.onlostpointercapture = () => {
  start = undefined
}
drag.onkeydown = (e) => {
  if (e.key.startsWith('Arrow')) e.preventDefault()
  if (e.key === 'ArrowLeft') yaw -= 0.38
  if (e.key === 'ArrowRight') yaw += 0.38
  if (e.key === 'ArrowDown') pitch = Math.min(pitch + 0.18, 1.14)
  if (e.key === 'ArrowUp') pitch = Math.max(pitch - 0.18, -0.93)
  if (e.key === 'Home') {
    e.preventDefault()
    resetView()
  }
}
const pointer = new Vector2()
window.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' && !paused)
    pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1)
})

// Magnetic displacement is limited to the glyphs, leaving the hit boxes fixed.
for (const control of buttons('header').concat(buttons('#inspect'))) {
  const glyph = control.querySelector('svg')
  if (!glyph || control.id === 'prev' || control.id === 'next') continue
  control.addEventListener('pointermove', (e) => {
    if (state.still || e.pointerType !== 'mouse') return
    const rect = control.getBoundingClientRect()
    gsap.to(glyph, {
      x: (e.clientX - rect.left - rect.width / 2) * 0.14,
      y: (e.clientY - rect.top - rect.height / 2) * 0.14,
      duration: 0.34,
      overwrite: true,
    })
  })
  control.addEventListener('pointerleave', () =>
    gsap.to(glyph, { x: 0, y: 0, duration: state.still ? 0 : 0.5, overwrite: true }),
  )
}
const scenes = ['#reveal', '#object', '#essence', '#collection', '#finale', '#scroll'].map((s) => $(s))
function compose() {
  const p = state.progress
  const f = (a: number, b: number) => MathUtils.smoothstep(p, a, b)
  narrate(p < 0.126 ? 0 : p < 0.354 ? 1 : p < 0.638 ? 2 : p < 0.895 ? 3 : 4, p < 0.45 ? 0 : p < 0.55 ? 1 : 2)
  const hero = (1 - f(0.012, 0.105)) * MathUtils.smoothstep(state.intro, 0.26, 1)
  const values = [
    hero,
    (innerWidth / innerHeight <= 0.92 ? f(0.206, 0.248) : f(0.118, 0.191)) * (1 - f(0.28, 0.319)),
    f(0.354, 0.396) *
      (1 - f(0.596, 0.634)) *
      (1 - 0.87 * Math.exp(-Math.pow((p - (p < 0.5 ? 0.45 : 0.55)) / 0.012, 2))),
    f(0.653, 0.716) * (1 - f(0.85, 0.902)),
    f(0.916, 0.989),
    hero,
  ]
  scenes.forEach((el, i) => {
    const alpha = values[i]
    el.style.opacity = alpha.toFixed(3)
    el.style.visibility = alpha < 0.005 ? 'hidden' : 'visible'
    el.inert = alpha < 0.4
  })
  const mask = state.still ? 0 : (1 - hero) * 90
  scenes[0].style.clipPath = 'inset(0 0 ' + mask + '% 0)'
}

async function run() {
  language()
  const canvas = $<HTMLCanvasElement>('#film')
  await Promise.all([
    document.fonts.load('173px "Bodoni Moda"'),
    document.fonts.load('500 44px Montserrat'),
    document.fonts.ready,
  ])
  const theatre = await stage(canvas)
  state.progress = track.progress
  theatre.render(state)
  $('#loading').remove()
  if (!state.still) gsap.to(state, { intro: 1, duration: 1.95, ease: 'power1.inOut' })
  reduced.onchange = (event) => {
    state.still = event.matches
    lenis.options.smoothWheel = !state.still
    if (state.still) {
      gsap.killTweensOf(state)
      gsap.killTweensOf('#detail')
      gsap.set('#detail', { clearProps: 'opacity,transform' })
      exchange = undefined
      state.intro = 1
      state.edition = wanted
      state.change = 0
      state.pointer.set(0, 0)
      lenis.scrollTo(window.scrollY, { immediate: true })
    }
    fingerprint = ''
  }
  let previous = 0,
    fingerprint = ''
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000)
    const dt = Math.min(0.1, time - previous)
    previous = time
    if (paused || document.hidden) return
    if (!state.still) {
      state.time += dt
      state.pointer.lerp(pointer, 1 - Math.exp(-dt * 4))
      theatre.quality(dt)
    }
    const mix = state.still ? 1 : 1 - Math.exp(-dt * (start ? 19 : 9))
    state.turn = MathUtils.lerp(state.turn, yaw, mix)
    state.pitch = MathUtils.lerp(state.pitch, pitch, mix)
    state.zoom = MathUtils.lerp(state.zoom, zoom, mix)
    const key = [state.progress, state.intro, en, innerWidth, innerHeight].join('/')
    if (!state.still && key !== fingerprint) compose()
    if (state.still) {
      const stamp = [key, state.ml, state.edition, yaw, pitch, zoom].join('/')
      if (fingerprint === stamp) return
      compose()
      fingerprint = stamp
    } else fingerprint = key
    theatre.render(state)
  })
}
run().catch((err) => {
  console.error(err)
  $('#loading').innerHTML =
    '<p>' +
    tr('Please enable WebGL 2 and reload to view L’INFINI.', '請啟用 WebGL 2 並重新載入，欣賞 L’INFINI。') +
    '</p>'
})
