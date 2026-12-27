import * as THREE from 'three'
import { createStreet } from './street.js'
import { cinema } from './cinema.js'
import { createPeople } from './people.js'
import { createProps } from './props.js'
import { Show, clamp, evaluation, acts, gates, wardrobe, grades } from './show.js'
import { Sound } from './audio.js'
import { copy, lines, icons } from './words.js'

const $ = (selector) => document.querySelector(selector)
const each = (selector, fn) => document.querySelectorAll(selector).forEach(fn)
const svg = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[name] +
  '"/></svg>'
const query = new URLSearchParams(location.search)
let lang =
  window.tleLanguage?.current ||
  (/^(en|zh)$/.test(query.get('lang'))
    ? query.get('lang')
    : document.cookie.match(/(?:^|; )tle-lang=(en|zh)/)?.[1] || (/^zh/i.test(navigator.language) ? 'zh' : 'en'))
const t = (k) => copy[k][lang === 'zh' ? 0 : 1]
const num = (n) => Math.round(n).toLocaleString('en-US')
const outfits = ['red', 'green', 'white', 'gold']
const difficulties = ['casual', 'hard', 'extreme']
const qualityNames = ['lowQ', 'midQ', 'highQ']
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const keys = {
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'high',
  KeyS: 'low',
  ShiftLeft: 'trick',
  ShiftRight: 'trick',
  Space: 'save',
  ArrowLeft: 'balanceL',
  ArrowRight: 'balanceR',
}
const layouts = {
  keyboard: ['A', 'D', 'W', 'S', 'Shift', 'Space', '←', '→', 'Enter'],
  xbox: ['LB', 'RB', 'Y', 'B', 'RT', 'A', '←', '→', 'A'],
  ps: ['L1', 'R1', '△', '○', 'R2', '×', '←', '→', '×'],
}
const actions = ['left', 'right', 'high', 'low', 'trick', 'save', 'balanceL', 'balanceR']
let control = 'keyboard',
  gamepad,
  lastButtons = [],
  panel = '',
  paused = false,
  initialized = false,
  worldTime = 0
let renderer,
  pipeline,
  street,
  people,
  props,
  show,
  lens = 0,
  cut = Infinity,
  menuBlend = 1,
  cutGag = ''
const savedKey = 'ximen-busker-1'
const prefs = {
  act: 0,
  outfit: 0,
  difficulty: 0,
  input: 0,
  quality: innerWidth <= 820 ? 1 : 2,
  sound: true,
  fame: 0,
  record: 0,
}
try {
  const storage = JSON.parse(localStorage.getItem(savedKey))
  for (const k in prefs) if (typeof storage?.[k] === typeof prefs[k]) prefs[k] = storage[k]
} catch {}
const save = () => {
  try {
    localStorage.setItem(savedKey, JSON.stringify(prefs))
  } catch {}
}
const audio = new Sound()
audio.enabled = prefs.sound
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(37, 1, 0.035, 85)
const vector = new THREE.Vector3()
const dialog = $('#panel')
const hud = $('#hud')
const bindings = (action) => layouts[control][actions.indexOf(action)]
const explain = (key) => t(key).replace(/{(\w+)}/g, (_, k) => bindings(k))
const explainAct = (act, assisted) => explain(assisted && copy[act + 'Easy'] ? act + 'Easy' : act + 'Info')
const playMode = () => show.mode === 'learn' || show.mode === 'play'
const label = (selector, text) => {
  const el = $(selector)
  el.setAttribute('aria-label', text)
  el.title = text
}
const set = (selector, text) => {
  const el = $(selector)
  if (el.textContent !== String(text)) el.textContent = text
}
function redraw() {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en'
  document.title = t('title')
  $('h1 img').alt = t('title')
  each('[data-copy]', (el) => (el.textContent = t(el.dataset.copy)))
  $('#audio i').dataset.icon = prefs.sound ? 'audio' : 'mute'
  each('[data-icon]', (el) => (el.innerHTML = svg(el.dataset.icon)))
  label('.brand', t('home') + ' · The Lonesome Era')
  label('#audio', t(prefs.sound ? 'mute' : 'audio'))
  label('#full', t('full'))
  label('#pause', t('pause') + ' (Esc)')
  label('#close', t('close'))
  label('#balance', t('balance'))
  set('#language', lang === 'zh' ? 'EN' : '繁中')
  label('#language', t('language'))
  set('#start kbd', layouts[control][8])
  drawKeys()
}
function drawKeys() {
  const simple = prefs.input === 0
  hud.classList.toggle('assisted', simple)
  const list = simple
    ? ['left', 'right']
    : show?.act === 'cycle'
      ? ['balanceL', 'left', 'high', 'trick', 'save', 'low', 'right', 'balanceR']
      : ['left', 'high', 'trick', 'save', 'low', 'right']
  $('#keys').innerHTML = list
    .map((key) => '<button data-key="' + key + '"><kbd>' + bindings(key) + '</kbd>' + t(key) + '</button>')
    .join('')
}
function changeInput(next) {
  if (control === next) return
  control = next
  redraw()
  if (panel === 'paused') openPanel(panel)
}
function openAudio() {
  if (prefs.sound) audio.open()
}
const timers = new Map()
function pop(id, html, ms = 980) {
  const el = $(id)
  el.innerHTML = html
  if (!reduced) {
    el.classList.remove('pop')
    void el.offsetWidth
    el.classList.add('pop')
  }
  timers.set(id, worldTime + ms / 1000)
}
function clearToasts() {
  for (const id of timers.keys()) $(id).textContent = ''
  timers.clear()
  $('#lesson').textContent = ''
}
let lastLine
function crowdLine(type) {
  const pool = lines[type].filter(
    (line) => (line !== lastLine || lines[type].length === 1) && (line !== lines.hit[2] || show.act === 'torches'),
  )
  const line = pool[Math.floor(Math.random() * pool.length)]
  lastLine = line
  pop('#speech', line[lang === 'zh' ? 0 : 1], 1850)
}
function rumble(amount, ms) {
  const motor = gamepad?.vibrationActuator
  motor
    ?.playEffect?.('dual-rumble', { duration: ms, weakMagnitude: amount, strongMagnitude: amount * 0.62 })
    ?.catch(() => {})
}
function event(e) {
  if (e.type === 'curtain') {
    const pratfall = { ...e, type: 'miss' }
    people.react(pratfall)
    props.react(pratfall)
    audio.event(pratfall, show)
    crowdLine('comic')
    cut = 0
    cutGag = e.gag
    return
  }
  if (['hit', 'miss', 'rescue', 'reset', 'tip'].includes(e.type)) people?.react(e)
  props?.react(e)
  if (!show || show.mode === 'menu') return
  audio.event(e, show)
  if (e.type === 'reset') clearToasts()
  if (e.type === 'act') {
    drawKeys()
    if (show.mode === 'play') pop('#cue', t(e.act), 1300)
  }
  if (['armed', 'miss', 'rescue', 'hit'].includes(e.type) && $('#cue').dataset.warning) {
    timers.delete('#cue')
    $('#cue').textContent = ''
    delete $('#cue').dataset.warning
  }
  if (e.type === 'danger' || e.type === 'wait') $('#cue').dataset.warning = '1'
  if (e.type === 'danger')
    pop(
      '#cue',
      show.assisted
        ? explain(e.side < 0 ? 'correctLeft' : 'correctRight')
        : t(e.reason) + ' · ' + bindings('save') + ' ' + t('help'),
      540,
    )
  if (e.type === 'wait' || e.type === 'cooldown') pop('#cue', t(e.type), 450)
  if (e.type === 'armed' && !show.assisted) pop('#cue', t('armed'), 420)
  if (e.type === 'miss' || e.type === 'hit' || e.type === 'rescue') {
    const miss = e.type === 'miss'
    const el = $('#judge')
    el.style.color = miss
      ? '#ff8382'
      : e.type === 'rescue'
        ? '#65ffe5'
        : e.grade === 'Perfect'
          ? '#ffdb59'
          : '#fff7da'
    const tags = [e.trick && 'trick', e.high && 'high', e.low && 'low', e.behind && 'behind'].filter(Boolean).map(t)
    const precision =
      Math.abs(e.delta) > 40 && e.type !== 'rescue' ? (e.delta > 0 ? '+' : '') + e.delta + ' ms' : ''
    const text = miss ? t(e.reason) : tags.length ? tags.join(' · ') : precision || '+' + num(e.points)
    pop('#judge', (e.type === 'rescue' ? t('armed') : e.grade) + '<small>' + text + '</small>', miss ? 1240 : 450)
    rumble(miss ? 0.89 : e.type === 'rescue' ? 0.56 : 0.18, miss ? 240 : 55)
    if (miss) {
      cut = 0
      cutGag = e.gag
      if (e.comedy) pop('#cue', t('comedy'), 1080)
      const joke = e.kind === 'ball' && e.gag === 'bonk' ? 'bonk' : e.kind
      crowdLine(!e.comedy ? 'miss' : lines[joke] ? joke : 'comic')
    } else if (show.combo && show.combo % 9 === 0) crowdLine('hit')
  }
  if (e.type === 'requestDone') pop('#speech', t('requestDone'), 1500)
  if (e.type === 'tip') pop('#money', '+ NT$ ' + e.amount, 1050)
  if (e.type === 'lesson' && e.complete) openPanel('ready')
  if (e.type === 'bow') clearToasts()
  if (e.type === 'done') {
    prefs.fame += show.fame
    prefs.record = Math.max(prefs.record, show.score)
    save()
    openPanel('done')
  }
}

function begin(mode) {
  if (!initialized) return
  pipeline.reset()
  openAudio()
  closePanel()
  audio.reset()
  cut = Infinity
  clearToasts()
  document.body.dataset.mode = mode
  hud.hidden = mode === 'menu'
  $('#menu').hidden = !hud.hidden
  show.start(
    mode,
    mode === 'play' ? acts[prefs.act] : 'tour',
    mode === 'play' ? prefs.difficulty : 0,
    prefs.input === 0,
  )
  $('#board').hidden = mode === 'learn'
  $('#pause').hidden = false
  last = performance.now()
  $('#start').blur()
  if (mode === 'menu') redraw()
}

function field(id, items, current, unlock = []) {
  return (
    '<label class="field"><span>' +
    t(id) +
    '</span><select id="opt-' +
    id +
    '">' +
    items
      .map((key, i) => {
        const locked = unlock[i] > prefs.fame
        return (
          '<option value="' +
          i +
          '" ' +
          (locked ? 'disabled ' : '') +
          (current === i ? 'selected' : '') +
          '>' +
          t(key) +
          (locked ? ' · ' + t('need') + ' ' + unlock[i] : '') +
          '</option>'
        )
      })
      .join('') +
    '</select></label>'
  )
}
const stat = (key, value) => '<div class="stat"><span>' + t(key) + '</span><b>' + value + '</b></div>'
function results() {
  const newItems = [
    ...acts.filter((_, i) => gates[i] <= prefs.fame && gates[i] > prefs.fame - show.fame),
    ...outfits.filter((_, i) => wardrobe[i] <= prefs.fame && wardrobe[i] > prefs.fame - show.fame),
  ]
  const stats =
    stat('score', num(show.score)) +
    stat('streak', show.best) +
    stat('peak', show.peak) +
    stat('laughs', show.laughs) +
    stat('rescues', show.saves) +
    stat('tips', 'NT$ ' + num(show.tips))
  return (
    '<h3>' +
    t(evaluation(show)) +
    '</h3><strong>' +
    t(show.laughs * 4 > show.hits ? 'comic' : 'master') +
    ' · ' +
    t('fame') +
    ' +' +
    show.fame +
    '  /  ' +
    prefs.fame +
    '</strong><div class="stats">' +
    stats +
    '</div><p>' +
    grades.map((k, i) => k + ' ' + show.count[i]).join('　') +
    '</p>' +
    (newItems.length ? '<strong>' + t('unlocked') + '　' + newItems.map(t).join(' · ') + '</strong>' : '')
  )
}
function openPanel(kind) {
  if (!initialized) return
  panel = kind
  paused = kind === 'paused' || kind === 'ready' || kind === 'done'
  show.controls = {}
  each('#keys .on', (el) => el.classList.remove('on'))
  $('#close').hidden = kind === 'done' || kind === 'ready'
  $('#back').hidden = false
  let body = ''
  if (kind === 'setup') {
    body =
      stat('fame', prefs.fame) +
      stat('record', num(prefs.record)) +
      field('act', acts, prefs.act, gates) +
      '<p id="info">' +
      explainAct(acts[prefs.act], !prefs.input) +
      '</p>' +
      field('input', ['simple', 'manual'], prefs.input) +
      '<p id="controlsInfo">' +
      explain(!prefs.input ? 'simpleInfo' : 'actHint') +
      '</p>' +
      field('outfit', outfits, prefs.outfit, wardrobe) +
      field('level', difficulties, prefs.difficulty) +
      field('quality', qualityNames, prefs.quality)
  } else if (kind === 'paused') {
    body =
      '<p>' +
      explainAct(show.act, show.assisted) +
      '</p><p>' +
      (show.assisted ? explain('simpleInfo') : t('basics')) +
      ' ' +
      (show.assisted ? t('correct') : t('actHint')) +
      '</p><p>' +
      actions
        .slice(0, show.assisted ? 2 : show.act === 'cycle' ? 8 : 6)
        .map((a) => bindings(a) + ' ' + t(a))
        .join('　') +
      '</p>' +
      field('quality', qualityNames, prefs.quality) +
      '<p>' +
      t('lost') +
      '</p>'
  } else if (kind === 'ready') body = '<p>' + explain(show.assisted ? 'easyDone' : 'doneHint') + '</p>'
  else body = results()
  set('h2', t({ setup: 'setup', paused: 'paused', ready: 'learnDone', done: 'result' }[kind]))
  $('#content').innerHTML = body
  set('#back', t(kind === 'setup' ? 'back' : 'menu'))
  set(
    '#ok',
    t(
      { setup: 'ok', paused: show.mode === 'learn' ? 'resumeLearn' : 'resume', ready: 'start', done: 'retry' }[
        kind
      ],
    ),
  )
  if (kind === 'setup')
    $('#opt-act').onchange = $('#opt-input').onchange = () => {
      const assisted = +$('#opt-input').value === 0
      set('#info', explainAct(acts[+$('#opt-act').value], assisted))
      set('#controlsInfo', explain(assisted ? 'simpleInfo' : 'actHint'))
    }
  if (!dialog.open) dialog.showModal()
  $('#ok').focus({ preventScroll: true })
  dialog.scrollTop = 0
}
function closePanel() {
  if (panel === 'paused' && $('#opt-quality')) {
    if (prefs.quality !== +$('#opt-quality').value) {
      prefs.quality = +$('#opt-quality').value
      resize()
      save()
    }
  }
  panel = ''
  paused = false
  dialog.close()
  last = performance.now()
}
function confirm() {
  if (panel === 'ready' || panel === 'done') begin('play')
  else {
    if (panel === 'setup') {
      Object.assign(prefs, {
        act: +$('#opt-act').value,
        input: +$('#opt-input').value,
        outfit: +$('#opt-outfit').value,
        difficulty: +$('#opt-level').value,
        quality: +$('#opt-quality').value,
      })
      resize()
      save()
    }
    closePanel()
  }
}
function pause() {
  if (panel === 'paused' || panel === 'setup') closePanel()
  else if (!panel && playMode()) openPanel('paused')
}
function swapSound() {
  prefs.sound = !prefs.sound
  audio.enabled = prefs.sound
  openAudio()
  redraw()
  save()
}
$('#start').onclick = () => begin('play')
$('#learn').onclick = () => begin('learn')
$('#setup').onclick = () => openPanel('setup')
$('#pause').onclick = pause
$('#close').onclick = closePanel
$('#back').onclick = () => (panel === 'setup' ? closePanel() : begin('menu'))
$('#ok').onclick = confirm
dialog.oncancel = (e) => {
  e.preventDefault()
  if (panel === 'setup' || panel === 'paused') closePanel()
}
$('#audio').onclick = swapSound
$('#full').onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.().catch(() => {})
$('#full').hidden = !document.fullscreenEnabled
$('#language').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh'
  if (window.tleLanguage) window.tleLanguage.save(lang)
  else {
    document.cookie = 'tle-lang=' + lang + '; Max-Age=31536000; Path=/; SameSite=Lax'
    const address = new URL(location.href)
    address.searchParams.set('lang', lang)
    history.replaceState(null, '', address)
  }
  redraw()
}
function press(a, down = true) {
  if (!playMode() || paused) return
  show.key(a, down)
  $('[data-key="' + a + '"]')?.classList.toggle('on', down)
}
const pointers = new Map()
hud.addEventListener('pointerdown', (e) => {
  if (!show?.assisted || !e.isPrimary || e.button !== 0 || e.target.closest('button,#keys')) return
  e.preventDefault()
  const action = e.clientX < innerWidth / 2 ? 'left' : 'right'
  press(action)
  press(action, false)
})
$('#keys').onpointerdown = (e) => {
  const button = e.target.closest('[data-key]')
  if (!button) return
  e.preventDefault()
  button.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, button.dataset.key)
  press(button.dataset.key)
}
$('#keys').onlostpointercapture = (e) => {
  const action = pointers.get(e.pointerId)
  if (action) press(action, false)
  pointers.delete(e.pointerId)
}
$('#keys').onclick = (e) => {
  const a = e.target.closest('[data-key]')?.dataset.key
  if (a && e.detail === 0) {
    press(a)
    press(a, false)
  }
}
function keyAction(code) {
  if (show?.assisted && code === 'ArrowLeft') return 'left'
  if (show?.assisted && code === 'ArrowRight') return 'right'
  return keys[code]
}
window.addEventListener('keydown', (e) => {
  if (!initialized || e.altKey || e.metaKey || e.ctrlKey || panel) return
  if (e.code === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (e.repeat) return
  if (e.code === 'KeyM') {
    swapSound()
    return
  }
  changeInput('keyboard')
  if (show.mode === 'menu') {
    if (e.code === 'Enter' && !document.activeElement.matches('button,a')) {
      e.preventDefault()
      begin('play')
    }
    if (e.code === 'KeyT') begin('learn')
    return
  }
  if (keys[e.code]) {
    e.preventDefault()
    press(keyAction(e.code))
  }
})
window.addEventListener('keyup', (e) => {
  if (initialized && keys[e.code]) press(keyAction(e.code), false)
})
function blur() {
  if (!initialized) return
  if (!panel && playMode()) openPanel('paused')
  show.controls = {}
  each('#keys .on', (el) => el.classList.remove('on'))
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    blur()
    audio.update(show, true)
  }
})
window.addEventListener('blur', blur)

function gamepads() {
  const pad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.connected)
  if (!pad) {
    if (gamepad) {
      lastButtons = []
      changeInput('keyboard')
      blur()
    }
    gamepad = null
    return
  }
  gamepad = pad
  const buttons = pad.buttons.map((b) => b.pressed)
  buttons[14] ||= pad.axes[0] < -0.45
  buttons[15] ||= pad.axes[0] > 0.45
  const mapped = {
    4: 'left',
    5: 'right',
    3: 'high',
    1: 'low',
    7: 'trick',
    0: 'save',
    14: 'balanceL',
    15: 'balanceR',
  }
  if (!lastButtons.length || buttons.some((b, i) => b && !lastButtons[i])) {
    const sony = /sony|054c|dualsense|dualshock|playstation|^wireless controller/i.test(pad.id)
    changeInput(sony && !/xbox|045e/i.test(pad.id) ? 'ps' : 'xbox')
  }
  // Poll modifiers first so simultaneous shoulder + trigger presses count.
  const order = [1, 3, 7, 0, 4, 5, 9, 12, 13, 14, 15]
  order.forEach((i) => {
    const b = !!buttons[i]
    if (!!lastButtons[i] === b) return
    if (!panel && playMode() && mapped[i]) return press(mapped[i], b)
    if (!b) return
    if (i === 9) return panel ? confirm() : show.mode === 'menu' ? begin('play') : pause()
    if (panel || show.mode === 'menu') {
      const scope = panel ? dialog : $('#menu')
      const list = Array.from(scope.querySelectorAll('button,select')).filter((e) => !e.hidden)
      const el = document.activeElement
      const index = list.indexOf(el)
      if (i === 0) {
        if (index < 0) begin('play')
        else if (el.tagName === 'BUTTON') el.click()
      }
      if (i === 1 && panel) panel === 'paused' || panel === 'setup' ? closePanel() : begin('menu')
      if (i === 12 || i === 13) list[(index + (i === 12 ? -1 : 1) + list.length) % list.length].focus()
      if (i === 14 || i === 15) {
        if (el.tagName === 'SELECT') {
          const enabled = Array.from(el.options).filter((o) => !o.disabled)
          el.value =
            enabled[
              (enabled.indexOf(el.selectedOptions[0]) + (i === 14 ? -1 : 1) + enabled.length) % enabled.length
            ].value
          el.dispatchEvent(new Event('change'))
        } else list[(index + (i === 14 ? -1 : 1) + list.length) % list.length].focus()
      }
    }
  })
  lastButtons = buttons
}
function screen(el, p, dx = 0, dy = 0, pad = 0) {
  vector.set(p.x, p.y, p.z).project(camera)
  el.style.left = clamp((vector.x * 0.5 + 0.5) * innerWidth + dx, pad, innerWidth - pad) + 'px'
  el.style.top = (0.5 - vector.y * 0.5) * innerHeight + dy + 'px'
}
function drawHud() {
  set('#act', t(show.act))
  const left = Math.max(0, Math.ceil(show.duration - show.elapsed))
  set('time', String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'))
  set('#combo', show.combo ? '×' + show.combo : '')
  set('#income', 'NT$ ' + num(show.tips))
  set('#points', num(show.score))
  set('#crowd', show.crowd)
  const task = show.request
  const call = $('#request')
  call.hidden = !task
  if (task) {
    const waiting =
      task.how === 'perfect'
        ? 'Perfect'
        : show.assisted
          ? t(task.how + 'Run')
          : bindings(task.how) + ' ' + t(task.how)
    set('#request b', waiting + '  ' + task.count + '/' + task.goal)
    set('#request span', t('request') + ' · NT$ ' + task.prize)
    call.style.setProperty('--left', clamp((task.end - show.elapsed) / 9) * 100 + '%')
  }
  $('#mood').value = show.mood
  $('#shame').value = show.shame
  $('#balance').hidden = show.act !== 'cycle' || show.assisted || !show.next
  $('#balance i').style.left = 50 + 49 * show.lean + '%'
  const saveButton = $('[data-key=save]')
  saveButton?.classList.toggle('waiting', !show.canSave)
  saveButton?.style.setProperty('--recharge', clamp(1 - (show.rescueAt - show.time) / 5) * 100 + '%')
  for (const [id, until] of timers)
    if (worldTime >= until) {
      $(id).textContent = ''
      timers.delete(id)
    }
  for (const [side, key] of [
    [-1, 'left'],
    [1, 'right'],
  ]) {
    const slot = show.slots.find((n) => n.side === side)
    const el = $('#' + key)
    const button = $('[data-key="' + key + '"]')
    if (!slot || slot.due - show.time > 1.22 || !playMode() || (show.assisted && slot !== show.next)) {
      el.hidden = true
      button.classList.remove('lit', 'queued')
      continue
    }
    const lead = slot.due - show.time
    el.hidden = false
    const main = slot === show.next
    const armed = slot.saved || slot.tap !== undefined
    const hit = main && show.cueOpen
    const danger = !armed && (slot.error || lead < (show.assisted ? -show.window : -0.105))
    el.classList.toggle('now', hit && (!danger || show.assisted))
    el.classList.toggle('danger', !!danger)
    el.classList.toggle('queued', show.assisted && armed)
    button.classList.toggle('lit', show.assisted && hit && !armed)
    button.classList.toggle('queued', show.assisted && armed)
    el.style.opacity = main ? '1' : '.46'
    const k = show.assisted
      ? armed
        ? '✓'
        : bindings(key)
      : danger && show.canSave
        ? bindings('save')
        : (slot.low ? (innerWidth < 550 ? '↓' + bindings('low') + '·' : '↓ ' + bindings('low') + ' + ') : '') +
          bindings(key)
    set('#' + key + ' span', k)
    const label = el.lastElementChild
    const pace = armed || !slot.pace ? '' : t(slot.pace)
    if (label.dataset.pace !== pace) label.dataset.pace = pace
    el.firstElementChild.style.transform =
      'scale(' + (1 + clamp(lead / (show.assisted ? slot.gap : 0.72)) * 0.94) + ')'
    screen(el, { ...slot.target, y: slot.target.y + slot.offset })
  }
  const reacting = cut < 1.6
  if (reacting) {
    $('#money').style.left = '81%'
    $('#money').style.top = '69%'
  } else screen($('#money'), { x: 1.13, y: 0.41, z: 0.55 }, 0, 0, 65)
  // Portrait crops the empty margin beside the toss. Keep feedback by
  // the performer's knee, clear of both the flight arc and the landing ring.
  if (innerHeight > innerWidth) {
    $('#judge').style.left = Math.max(66, innerWidth * 0.17) + 'px'
    $('#judge').style.top = '71%'
  } else if (reacting) {
    $('#judge').style.left = '23%'
    $('#judge').style.top = '44%'
  } else {
    screen($('#judge'), { x: -1.08, y: 1.91 + show.lift * 0.62, z: 0.5 }, 0, -7, innerWidth < 650 ? 70 : 100)
  }
  const lesson = $('#lesson')
  let text = ''
  if (show.mode === 'learn' && show.assisted) {
    text = '<b>' + (show.step + 1) + ' / 2</b>' + explain('easyLearn' + show.step) + '　' + show.drills + '/2'
  } else if (show.mode === 'learn' && show.step < 5) {
    text =
      '<b>' +
      (show.step + 1) +
      ' / 5</b>' +
      t('learn' + show.step).replace(/{(\w+)}/g, (_, k) => '<span class="hintkey">' + bindings(k) + '</span>') +
      (show.step === 0 ? '　' + show.drills + '/3' : '')
  } else if (show.mode === 'play') {
    if (!show.next && Number.isFinite(show.restart)) text = show.time - show.gagAt > 1.16 ? t('restart') : ''
    else if (show.elapsed < 5)
      text = show.assisted ? explain('easyLearn0') : t(show.act === 'balls' ? 'hint' : show.act + 'Info')
    else if (show.assisted && show.elapsed < 8 && show.next) text = t('swingHint')
    else if (show.choice === 'tour' && show.elapsed < 120 && show.elapsed % 60 > 54)
      text = t('nextAct') + ' · ' + t(show.elapsed < 60 ? 'torches' : 'taiwan')
    else if (show.act === 'torches' && show.elapsed % 60 < 6) text = explainAct(show.act, show.assisted)
    else if (show.act === 'cycle' && !show.assisted) text = t('balance') + '　← / →'
  }
  if (lesson.innerHTML !== text) lesson.innerHTML = text
  $('#pause').hidden = !playMode()
}
let scale = 1,
  slow = 0,
  total = 0,
  span = 0
function resize() {
  scale = 1
  slow = total = span = 0
  setResolution()
}
// Only back off after sustained missed frames. Do not chase isolated GC
// spikes or change simulation speed, timing windows, camera or HUD layout.
function budget(dt) {
  if (dt <= 0 || dt > 0.1 || document.hidden || scale <= 0.7) return
  span += dt
  total++
  if (dt > 0.022) slow++
  if (span < 2) return
  if (slow > total * 0.28) {
    scale = Math.max(0.7, scale - 0.15)
    setResolution()
  }
  slow = total = span = 0
}
function setResolution() {
  if (!renderer) return
  renderer.setPixelRatio(
    scale *
      Math.min(
        devicePixelRatio,
        [0.85, 1.54, 1.66][prefs.quality],
        Math.sqrt(3200000 / (innerWidth * innerHeight)),
      ),
  )
  renderer.setSize(innerWidth, innerHeight, false)
  renderer.shadowMap.enabled = prefs.quality > 0
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
function frameShot(dt, simDt) {
  const menu = show.mode === 'menu'
  const portrait = innerWidth <= innerHeight
  const shooting = show.slots.some((s) => s.high && show.time > s.launch - 0.33 && show.time < s.due - 0.17)
  const target = (shooting ? 0.52 : 0) + (show.act === 'cycle' ? 0.64 : 0)
  lens += (target - lens) * (1 - Math.exp(-dt * (shooting ? 4.5 : 2.35)))
  // Follow the same slowed clock as the impact. Show the feet for a spill
  // and the hat for a bonk. Ease back out before the next launch.
  cut += simDt
  const fullBody = cutGag === 'slip' || cutGag === 'trip' || cutGag === 'burn'
  const end = show.mode === 'learn' ? 1.18 : show.mode === 'ending' ? 1.12 : 1.54
  const zoom =
    reduced || menu
      ? 0
      : THREE.MathUtils.smoothstep(cut, 0.09, 0.56) * (1 - THREE.MathUtils.smoothstep(cut, end - 0.48, end))
  menuBlend = reduced ? Number(menu) : clamp(menuBlend + (menu ? 1 : -1) * dt * 1.6)
  const blend = THREE.MathUtils.smoothstep(menuBlend, 0, 1)
  const sway = reduced ? 0 : Math.sin(worldTime * 0.55) * (0.021 + 0.047 * blend)
  const wide = portrait ? 0 : blend
  camera.position.set(0.34 + sway, 1.4 - 0.1 * wide, 5.1 - 0.18 * wide)
  const centre = 1.35 - 0.07 * wide + lens * 0.28
  const duck = cutGag === 'dodge' ? 1 - THREE.MathUtils.smoothstep(cut, 0.65, 1.03) : 0
  const focus = fullBody ? 1.02 : 1.405 + show.lift - 0.219 * duck
  // The unicycle goes to the right as the performer lands in the case
  // on the left. Follow the fall on narrow screens, then follow him back.
  const falling = cutGag === 'trip' && portrait
  const pivot = falling
    ? THREE.MathUtils.smoothstep(cut, 0.238, 0.55) * (1 - THREE.MathUtils.smoothstep(cut, 0.836, 1.29))
    : 0
  const focusX = falling ? -1.06 * pivot : cutGag === 'trip' ? -0.51 : -(show.lastEvent?.side || 0) * duck * 0.155
  const staticWide = reduced && portrait && show.act === 'cycle' && !show.assisted
  camera.lookAt(staticWide ? -0.25 : focusX * zoom, THREE.MathUtils.lerp(centre, focus, zoom), 0)
  const normalFov = staticWide ? 61 : portrait ? 45 + 10 * blend + lens * 4.6 : 37.8 - 2 * wide + lens * 6.5
  const closeFov = falling
    ? 43
    : fullBody
      ? portrait
        ? 36
        : 28
      : portrait
        ? clamp(13.5 / camera.aspect, 22, 34)
        : 16.5
  camera.fov = THREE.MathUtils.lerp(normalFov, closeFov, zoom)
  if (blend > 0)
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      -innerWidth * 0.158 * wide,
      portrait ? -innerHeight * 0.023 * blend : 0,
      innerWidth,
      innerHeight,
    )
  else if (camera.view?.enabled) camera.clearViewOffset()
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
let last = performance.now()
function frame(stamp) {
  const dt = clamp((stamp - last) / 1000, 0, 0.15)
  last = stamp
  gamepads()
  audio.update(show, paused || document.hidden)
  if (paused) return
  budget(dt)
  let remain = dt
  const before = show.time
  while (remain > 0) {
    const step = Math.min(1 / 120, remain)
    show.tick(step)
    remain -= step
  }
  const simDt = show.time - before
  worldTime += simDt
  show.quality = prefs.quality
  show.outfit = panel === 'setup' ? +$('#opt-outfit').value : prefs.outfit
  const night = show.mode === 'menu' ? 0.24 : show.elapsed / 180
  show.night = THREE.MathUtils.damp(show.night ?? night, night, 3, dt)
  frameShot(dt, simDt)
  street.update(simDt, worldTime, show)
  people.update(simDt, worldTime, show)
  for (const o of show.objects)
    if (o.hand !== undefined) {
      const p = people.hands[o.hand]
      o.x = p.x
      o.y = p.y + o.offset
      o.z = p.z
    }
  props.update(simDt, worldTime, show, people.hip)
  pipeline.render(camera, dt, show)
  if (!hud.hidden) drawHud()
}
async function boot() {
  redraw()
  renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  resize()
  window.addEventListener('resize', resize)
  props = createProps(scene, (e) => {
    if (show?.mode !== 'menu') audio.impact(e)
  })
  ;[street, people] = await Promise.all([createStreet(scene, renderer), createPeople(scene)])
  pipeline = cinema(renderer, scene, street.ground, reduced)
  show = new Show(event)
  initialized = true
  begin('menu')
  show.tick(0.03)
  frame(last + 16)
  await pipeline.warmup(camera)
  last = performance.now()
  $('#loading').hidden = true
  renderer.setAnimationLoop(frame)
  if (import.meta.env.DEV) window.busker = { show, scene, renderer, audio, people, begin }
}
boot().catch((e) => {
  console.error(e)
  $('#loading').innerHTML = '<p>' + t('error') + '</p><button>' + t('retryLoad') + '</button>'
  $('#loading button').onclick = () => location.reload()
})
