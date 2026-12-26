import './game.css'
import { createWake } from './wake.js'
import { createCourse } from './course.js'
import { createMotionSampler, newRace, step, tick, crestWindow } from './race.js'
import { trafficHint } from './traffic.js'
import { chooseText, clock } from './text.js'
import { maxTicks, record, recordSlot } from './ranking.js'
import { setupLeaderboard, saved, save } from './leaderboard.js'
import { createSound } from './sound.js'
import { createRollout } from './rollout.js'

const $ = id => document.getElementById(id)
const all = selector => document.querySelectorAll(selector)
const sound = createSound()
const menu = $('menu')
const manual = $('manual')
const stages = {
  day: { key: 'sonic-river-v2', targets: [143, 155, 180] },
  night: { key: 'sonic-river-night-v2', targets: [135, 149, 175] },
  sunset: { key: 'sonic-river-' + recordSlot('sunset'), targets: [232, 253, 295] }
}
const picker = $('courses')
const cards = [...all('[data-course]')]
const requested = new URL(location.href).searchParams.get('stage')
let stage = Object.hasOwn(stages, requested) ? requested : 'day'
let selected = stage
let course, loading = false, pending = false
const motion = createMotionSampler()
const settings = window.tleLanguage
const query = new URL(location.href).searchParams.get('lang')
let lang = settings?.current ?? (['zh', 'en'].includes(query) ? query : /^zh/i.test(navigator.language) ? 'zh' : 'en')
let text = chooseText(lang)
let draw, state = 'title', r = newRace(), countdown, last = 0, accumulated = 0
let muted = saved('sonic-river-muted') === 'yes', best = 0
if (muted) sound.toggle()
const qualityKey = 'sonic-river-quality'
const mobile = matchMedia('(pointer:coarse), (max-width:700px)').matches
let lite = (saved(qualityKey) || (mobile ? 'low' : 'high')) === 'low'
const wake = createWake($('wake'), mobile)
let trace, ticks, rollout
const board = setupLeaderboard(key => text(key), () => stage, updateProfile)
const recordKey = (key = stage) => stages[key].key + board.suffix()
function updateProfile() {
  $('displayName').textContent = board.displayName()
  best = Number(saved(recordKey())) || 0
  for (const card of cards) {
    const time = Number(saved(recordKey(card.dataset.course)))
    const label = card.querySelector('.best')
    label.textContent = time ? clock(time) : '––:––.––'
    label.title = text('record')
  }
}
const binding = [
  ['steer', 'A', 'D'], ['boost', 'Shift'], ['brake', 'S'], ['jump', 'Space'],
  ['pause', 'Esc'], ['restart', 'R']
]
const keys = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost', KeyS: 'brake', ArrowDown: 'brake',
  Space: 'jump'
}
const input = {}
const held = new Set()
function clearInput() {
  held.clear()
  for (const action of Object.values(keys)) input[action] = false
  for (const el of all('.held')) el.classList.remove('held')
}
clearInput()
function localize() {
  text = chooseText(lang)
  const night = stage === 'night'
  const sunset = stage === 'sunset'
  const title = text(sunset ? 'sunsetTitle' : night ? 'nightTitle' : 'title')
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'
  document.title = (state === 'title' ? text('title') : title) + ' | The Lonesome Era'
  $('cancelName').ariaLabel = text('cancelName')
  $('pauseHelp').ariaLabel = $('pauseHelp').title = text('guide')
  $('riderName').placeholder = text('guest')
  document.body.dataset.quality = lite ? 'low' : 'high'
  $('quality').textContent = text(document.body.dataset.quality)
  $('quality').ariaLabel = $('quality').title = text('switchQuality') + ' · ' + $('quality').textContent
  $('language').textContent = lang === 'zh' ? 'EN' : '繁中'
  $('language').ariaLabel = lang === 'zh' ? 'English' : '繁體中文'
  $('locale').textContent = lang === 'zh' ? '繁體中文' : 'English'
  $('sound').querySelector('use').setAttribute('href', muted ? '#muted' : '#volume')
  $('audio').textContent = text(muted ? 'off' : 'on')
  $('fullscreen').textContent = text(document.fullscreenElement ? 'on' : 'off')
  for (const el of all('.dismiss')) el.ariaLabel = text('close')
  $('nightTips').hidden = state !== 'title' && !night
  $('sunsetTips').hidden = state !== 'title' && !sunset
  $('targets').hidden = state === 'title'
  for (const el of all('[data-t]')) el.textContent = text(el.dataset.t)
  for (const el of all('[data-key]')) el.ariaLabel = text(el.dataset.key)
  for (const id of ['sound', 'fullscreen', 'pause']) {
    $(id).ariaLabel = $(id).title = text(id === 'sound' && muted ? 'muted' : id)
  }
  updateProfile()
  const markup = binding.map(([id, ...codes]) =>
    '<span>' + codes.map(k => '<kbd>' + k + '</kbd>').join('') + '<b>' + text(id) + '</b></span>')
  $('bindings').innerHTML = markup.slice(0, 4).join('')
  $('controls').innerHTML = markup.join('')
  $('targets').textContent = awards().map(([limit, rank]) => text(rank) + ' ' + clock(limit).slice(0, 5)).join('  /  ')
}
function awards() {
  return ['gold', 'silver', 'bronze'].map((rank, i) => [stages[stage].targets[i], rank])
}
function setBusy(busy) {
  loading = busy
  $('quality').disabled = busy
  $('ride').disabled = busy
  $('ride').firstElementChild.hidden = busy
  $('loading').hidden = !busy
  for (const card of cards) card.disabled = busy
}
function playSelected() {
  if (!picker.open || !pending) return
  pending = false
  picker.close()
  start()
}
async function ride(key) {
  if (loading || !picker.open) return
  pending = true
  sound.start()
  $('error').hidden = true
  if (stage === key && draw) return playSelected()
  stage = key
  const url = new URL(location.href)
  url.searchParams.set('stage', stage)
  history.replaceState(null, '', url)
  setBusy(true)
  try {
    // Give the selected artwork a frame to show loading before building the scene.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const { createWorld } = await import('./world.js')
    draw?.dispose()
    draw = null
    course = createCourse(stage)
    r = newRace()
    draw = await createWorld($('race'), course, lite)
    draw(r, 0)
  } catch (error) {
    draw?.dispose()
    draw = null
    pending = false
    console.error(error)
    $('error').hidden = false
  } finally {
    setBusy(false)
  }
  playSelected()
}
function selectCourse(key) {
  selected = key
  $('error').hidden = true
  for (const card of cards) {
    const checked = card.dataset.course === key
    card.setAttribute('aria-checked', String(checked))
    card.tabIndex = checked ? 0 : -1
  }
}
selectCourse(stage)
$('ride').onclick = () => ride(selected)
for (const card of cards) {
  const key = card.dataset.course
  card.querySelector('.length').textContent = (createCourse(key).length / 1000).toFixed(2)
  card.onclick = () => selectCourse(key)
}
picker.onclose = () => { pending = false }
picker.onkeydown = event => {
  const index = cards.indexOf(event.target)
  if (index < 0 || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
  event.preventDefault()
  const step = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1
  const next = cards[(index + step + cards.length) % cards.length]
  selectCourse(next.dataset.course)
  next.focus()
}
$('settings').onclick = () => {
  $('quality').disabled = loading
  $('options').showModal()
}
$('quality').onclick = () => {
  lite = !lite
  save(qualityKey, lite ? 'low' : 'high')
  draw?.dispose()
  draw = null
  localize()
}
$('locale').onclick = $('language').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh'
  if (settings) settings.save(lang)
  else {
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    history.replaceState(null, '', url)
  }
  localize()
}
$('audio').onclick = $('sound').onclick = () => {
  muted = sound.toggle()
  save('sonic-river-muted', muted ? 'yes' : 'no')
  localize()
  $('sound').blur()
}
$('fullscreen').parentElement.hidden = !document.fullscreenEnabled
document.addEventListener('fullscreenchange', localize)
$('fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
function mode(next) {
  if (state === 'title' && next !== state) wake.release()
  state = next
  document.body.dataset.state = next
  $('hud').hidden = next === 'title' || next === 'results'
  if (next !== 'results') rollout = null
  if (next !== 'run') {
    if (next !== 'results') sound.clear()
    clearInput()
    sound.update(r, false)
  }
}
function start() {
  if (!draw) return
  if (menu.open) menu.close()
  document.activeElement.blur()
  r = newRace()
  board.begin()
  trace = []
  ticks = 0
  sound.start()
  countdown = 2.35
  document.body.dataset.stage = stage
  mode('count')
  localize()
  sound.cue('tick')
  last = performance.now()
  accumulated = 0
  updateHUD()
}
function dialog(kind) {
  const paused = kind === 'paused'
  $('menuTitle').textContent = text(kind)
  $('result').hidden = $('submission').hidden = paused
  $('resume').hidden = $('pauseHelp').hidden = !paused
  $('restart').classList.toggle('primary', !paused)
  if (!menu.open) menu.showModal()
  menu.scrollTop = 0
  $(paused ? 'resume' : 'restart').focus({ preventScroll: true })
}
function pause() {
  if (state !== 'run' && state !== 'count') return
  mode('paused')
  dialog('paused')
}
function resume() {
  menu.close()
  if (state === 'paused') {
    last = performance.now()
    mode(countdown > 0 ? 'count' : 'run')
    sound.start()
  }
  document.activeElement.blur()
}
function finish() {
  mode('results')
  rollout = createRollout(r, course)
  const record = !best || r.time < best
  if (record) {
    best = r.time
    save(recordKey(), String(best))
  }
  board.finish(trace)
  $('result').innerHTML = [
    ['elapsed', clock(r.time)], ['record', clock(best)],
    ['rank', text(awards().find(([limit]) => r.time <= limit)?.[1] ?? 'results')],
    ['peak', Math.round(r.peak * 3.6) + ' km/h'],
    ['pickups', r.count],
    ...(course.stage === 'night' ? [['nightScore', r.bases + '/4  ·  ' + r.waves + '/3']] : []),
    ...(course.stage === 'sunset' ? [['links', r.links + ' / 3']] : []),
    ['paths', r.shortcuts + ' / ' + course.sections.filter(s => s.alt).length], ['hits', r.hits]
  ].map(([key, v]) => '<span>' + text(key) + '<b>' + v + '</b></span>').join('')
  dialog(record ? 'best' : 'results')
}
$('home').onclick = () => {
  menu.close()
  mode('title')
  localize()
  $('start').focus({ preventScroll: true })
}
$('help').onclick = $('pauseHelp').onclick = () => {
  manual.showModal()
  $('instructions').scrollTop = 0
}
$('start').onclick = () => {
  picker.showModal()
  if (!loading) cards.find(card => card.dataset.course === selected).focus({ preventScroll: true })
}
$('restart').onclick = start
$('pause').onclick = pause
$('resume').onclick = resume
menu.oncancel = e => {
  e.preventDefault()
  if (state !== 'results') resume()
  else $('home').click()
}

window.addEventListener('keydown', e => {
  if (e.metaKey || e.altKey || e.ctrlKey || $('board').open || $('nameDialog').open || manual.open) return
  const code = e.code
  if (code === 'KeyR' && state !== 'title' && !e.repeat) return start()
  if (menu.open || picker.open || $('options').open) return
  if (state === 'title') {
    if (code === 'Enter' && e.target === document.body && !e.repeat) $('start').click()
    return
  }
  if (code === 'Escape' || code === 'KeyP') {
    e.preventDefault()
    if (!e.repeat) pause()
    return
  }
  if (keys[code]) {
    e.preventDefault()
    if (!e.repeat) {
      held.add(code)
      input[keys[code]] = true
    }
  }
})
// Consume a jump on the next physics tick even if a short tap begins
// and ends between two rendered frames.
window.addEventListener('keyup', e => {
  const action = keys[e.code]
  held.delete(e.code)
  if (action && action !== 'jump') input[action] = [...held].some(code => keys[code] === action)
})
for (const el of all('[data-key]')) {
  el.onpointerdown = e => {
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    input[el.dataset.key] = true
    el.classList.add('held')
  }
  el.onlostpointercapture = () => {
    if (el.dataset.key !== 'jump') input[el.dataset.key] = false
    el.classList.remove('held')
  }
  el.oncontextmenu = e => e.preventDefault()
}
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
const hints = { post: 'posts', gate: 'hurdle' }

function notice() {
  if (r.launch) return r.ttl > 0 ? text(r.notice) : ''
  if (r.recovery > 0 || (r.flash && ['hit', 'avoid'].includes(r.notice))) return text(r.notice)
  if (course.stage === 'night' && r.ttl > 0 && ['baseHit', 'homeRun', 'missedBase', 'skim', 'land'].includes(r.notice)) {
    return text(r.notice) + (r.notice === 'baseHit' ? '  ' + r.bases + ' / 4' : '')
  }
  const section = course.find(r.d)
  if (r.warp) return r.ttl > 0 && r.notice === 'liftoff' ? text('liftoff') : ''
  if (r.ttl > 0 && r.notice === 'linked') return text('linked') + '  ' + r.links + ' / 3'
  if (section.kind === 'tube') {
    if (r.magnetic) return text('induction')
    if (r.d < section.start + 215) return text('climb')
    if (r.d < section.end - 215) return text('chargeWall')
  }
  for (let i = Math.max(0, r.next - 18); i < course.events.length; i++) {
    const e = course.events[i], d = e.d - r.d
    if (d > 167) break
    if (d > 0 && e.kind === 'uplink' && !r.air) {
      const message = text(d < 117 && d > 57 ? 'waveJump' : 'align')
      return e.x < r.x - 1.7 ? '←  ' + message : e.x > r.x + 1.7 ? message + '  →' : message
    }
    if (d > 132) continue
    if (d > 0 && e.kind === 'relay') {
      const hint = trafficHint(r, d)
      if (hint) return text(hint)
      const gate = text('relay') + '  ' + (e.index + 1) + ' / 4'
      return e.x < 0 ? '←  ' + gate : gate + '  →'
    }
    if (d > 0 && d < 93 && e.kind === 'crest' && !r.air) {
      return text(d <= crestWindow ? 'waveJump' : 'waveReady')
    }
    if (hints[e.kind] && d > 0 && d < 18 + r.speed * 1.24) return text(trafficHint(r, d) || hints[e.kind])
    if (e.kind !== 'warning' || d > 42 || r.d >= e.until) continue
    const approaching = trafficHint(r, e.until - r.d)
    if (approaching) return text(approaching)
    if (e.label === 'fork') return (e.x < 0 ? '↖  ' : '↗  ') + text('fork')
    const label = e.label === 'wall' && course.stage === 'night' ? 'vertical' : e.label
    return text(label) + (e.speed ? '  ·  ≥ ' + e.speed + ' km/h' : '')
  }
  const traffic = trafficHint(r)
  if (traffic) return text(traffic)
  return r.ttl > 0 ? text(r.notice) : ''
}
const position = $('position'), energy = document.querySelector('.energy i'), speedTicks = document.querySelector('.ticks')
let lastCell = 0
function updateHUD() {
  if (r.count > lastCell && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    energy.animate([{ background: '#fff' }, { background: 'var(--blue)' }], 185)
  }
  lastCell = r.count
  $('clock').textContent = clock(r.time)
  $('speed').textContent = Math.round(r.speed * 3.6)
  speedTicks.style.setProperty('--rate', Math.min(100, r.speed / 1.14) + '%')
  $('power').textContent = Math.round(r.power) + '%'
  energy.style.transform = 'scaleX(' + r.power / 100 + ')'
  position.style.transform = 'scaleX(' + r.d / course.length + ')'
  $('zone').textContent = text(r.warp ? 'transit' : course.chapters.findLast(c => c.d <= r.d).name)
  $('distance').textContent = (r.d / 1000).toFixed(2) + ' / ' + (course.length / 1000).toFixed(2) + ' km'
  const message = notice()
  $('notice').hidden = !message
  $('notice').textContent = message
  $('countdown').hidden = countdown <= 0 && r.time > .56
  $('countdown').textContent = countdown > 0 ? Math.ceil(countdown) : text('go')
}
function loop(now) {
  requestAnimationFrame(loop)
  const dt = Math.max(0, Math.min(.15, (now - last) / 1000))
  last = now
  if (state === 'title') {
    wake.frame(now, lite)
    return
  }
  if (state === 'results') {
    const view = rollout(dt)
    sound.update(view, true)
    draw(view, dt, 0, menu)
    return
  }
  if (state !== 'count' && state !== 'run') return
  if (state === 'count') {
    const n = Math.ceil(countdown)
    countdown -= dt
    if (countdown <= 0) {
      mode('run')
      sound.cue('go')
    } else if (Math.ceil(countdown) !== n) sound.cue('tick')
  } else {
    accumulated += dt
    while (accumulated >= step && !r.finished) {
      if (++ticks > maxTicks) trace = null
      if (trace) record(trace, input)
      if (accumulated < 2 * step) motion.capture(r)
      tick(r, input, course, sound.cue)
      accumulated -= step
    }
  }
  sound.update(r, true)
  updateHUD()
  draw(motion.sample(r, accumulated / step), dt, countdown)
  if (r.finished) finish()
}
localize()
if (!saved('sonic-river-name')) board.openName()
requestAnimationFrame(loop)
