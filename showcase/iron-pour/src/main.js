import './style.css'
import {
  Game,
  levelConfig,
  LEVEL_COUNT,
  MIN_KG,
  CAPACITY,
  REWARD,
  PENALTY,
  displayKg,
  clamp,
} from './game.js'
import { RankedGame, operatorName } from './ranking.js'
import { FoundryAudio } from './audio.js'
import { icon } from './icons.js'
import { decorateMenu } from './menu.js'

const el = (id) => document.getElementById(id)
const limits = `${MIN_KG}～${CAPACITY}`
el('limits').textContent = limits
// Leave space above the cutoff so both failing zones stay visible even at rest.
const gaugeMax = Math.ceil(CAPACITY)
const gaugePercent = (kg) => (100 * kg) / gaugeMax + '%'
const gauge = document.querySelector('.gauge')
gauge.style.setProperty('--low', gaugePercent(MIN_KG))
gauge.style.setProperty('--high', gaugePercent(CAPACITY))
const app = el('app')
const canvas = el('game')
const audio = new FoundryAudio()
const emberFrame = decorateMenu(el('embers'))
const two = (n) => String(n).padStart(2, '0')
const clock = (s) => two(Math.floor(Math.ceil(s) / 60)) + ':' + two(Math.ceil(s) % 60)
const touchQuery = window.matchMedia('(pointer: coarse)')
const configKey = 'iron-pour.1'
let prefs = { level: 1, muted: false, name: '' }
try {
  const saved = JSON.parse(localStorage.getItem(configKey))
  if (saved && Number.isSafeInteger(saved.level)) {
    prefs = { level: clamp(saved.level, 1, LEVEL_COUNT), muted: !!saved.muted, name: operatorName(saved.name) }
  }
} catch {
  /* Private browsing can disable storage. */
}
function save() {
  try {
    localStorage.setItem(configKey, JSON.stringify(prefs))
  } catch {}
}

let game,
  stage,
  modal,
  trigger,
  startTask,
  lastTime = 0
let feedbackUntil = 0,
  lastTick = 0,
  touchAim = null,
  touchButton = null
let pressedMouse = false,
  pressedSpace = false
const keys = new Set()
const playing = () => game?.state === 'playing'
const isTouch = () => app.classList.contains('touch')
app.classList.toggle('touch', touchQuery.matches)
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)))
function setTool(id, name, label) {
  const button = el(id)
  button.innerHTML = icon(name)
  button.title = label
  button.setAttribute('aria-label', label)
}
function sound() {
  audio.setMuted(prefs.muted)
  setTool('sound', prefs.muted ? 'muted' : 'sound', prefs.muted ? '開啟音效' : '關閉音效')
}
sound()
el('sound').onclick = () => {
  prefs.muted = !prefs.muted
  save()
  sound()
}
if (!document.fullscreenEnabled) el('fullscreen').hidden = true
el('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    el('fullscreen').hidden = true
  }
}
document.addEventListener('fullscreenchange', () =>
  document.fullscreenElement
    ? setTool('fullscreen', 'shrink', '退出全螢幕')
    : setTool('fullscreen', 'expand', '全螢幕'),
)
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('button')) return
    audio.unlock()
    audio.cue('click')
  },
  true,
)

function showPlay(on) {
  app.dataset.screen = on ? 'play' : 'menu'
  for (const id of ['menu', 'cover']) el(id).hidden = on
  for (const id of ['hud', 'workshop', 'pause']) el(id).hidden = !on
}

function dialog(name, kicker, title, content, actions, closable = true) {
  if (!modal) trigger = document.activeElement
  modal = name
  el('shade').hidden = false
  el('menu').inert = el('hud').inert = document.querySelector('.controls').inert = true
  el('dialog').innerHTML = `
    <header><div><div class="kicker">${kicker}</div><h2 id="modalTitle">${title}</h2></div>
    ${closable ? `<button aria-label="關閉" class="tool" data-do="close">${icon('close')}</button>` : ''}</header>
    ${content}
    <footer>${actions.map(([id, symbol, text], i) => `<button class="${i ? 'secondary' : 'primary'}" data-do="${id}">${icon(symbol)}${text}</button>`).join('')}</footer>`
  el('dialog').scrollTop = 0
  el('dialog').querySelector('.primary, .levelRow:enabled')?.focus({ preventScroll: true })
}

function closeDialog() {
  el('shade').hidden = true
  el('menu').inert = el('hud').inert = document.querySelector('.controls').inert = false
  modal = null
  trigger?.focus({ preventScroll: true })
  trigger = null
}
function hideDialog() {
  if (modal === 'result') return
  if (modal === 'board' && game?.state === 'finished') return showResult()
  if (modal === 'pause') resume()
  else closeDialog()
}

function instructions() {
  const tips = [
    [
      'target',
      '跟著砂模向右移動',
      isTouch() ? '在畫面上拖曳，讓十字準星跟著圓形澆口。' : '移動滑鼠或用方向鍵，對準圓形澆口。',
    ],
    [
      'drop',
      '保持對準，按住澆注',
      isTouch()
        ? '另一隻手按住右下角的澆注鍵。偏離時不會增加重量。'
        : '按住滑鼠左鍵或空白鍵。準星會晃動，偏離時不會增加重量。',
    ],
    [
      'check',
      `白色指標進入綠區（${limits} 公斤）時放開`,
      `每模只計一次。合格加 ${REWARD} 分，過輕或過重扣 ${PENALTY} 分。放開後向左換模。時間到時按當下重量結算，空模不計。`,
    ],
  ]
  dialog(
    'guide',
    'HOW TO PLAY',
    '操作說明',
    tips
      .map(
        ([symbol, title, body]) =>
          `<div class="tip">${icon(symbol)}<div><b>${title}</b><p>${body}</p></div></div>`,
      )
      .join(''),
    [['close', 'check', '知道了']],
  )
}

function levels() {
  const list = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1)
  dialog(
    'levels',
    'LEVELS',
    '關卡選擇',
    `<div class="levelList">${list
      .map((n) => {
        const { interval, seconds } = levelConfig(n)
        return `<button data-do="level" data-level="${n}" class="levelRow">
      <b>${two(n)}</b><span>每 ${interval} 秒一模</span><span>${seconds} 秒</span>${icon('next')}
    </button>`
      })
      .join('')}</div>`,
    [],
  )
}

function register(index) {
  dialog(
    'operator',
    'LEVEL ' + two(index),
    '作業人員名稱',
    `<input id="operator" aria-labelledby="modalTitle" aria-describedby="nameHint nameError"
      placeholder="輸入暱稱" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
    <p id="nameHint">名稱和成績會公開在排行榜。留空可練習，不登榜。</p>
    <p id="nameError" role="alert"></p>`,
    [['begin', 'play', '開始遊戲']],
  )
  const input = el('operator')
  input.value = prefs.name
  input.focus()
  input.select()
  input.oninput = () => {
    el('nameError').textContent = ''
    input.removeAttribute('aria-invalid')
  }
  input.onkeydown = (event) => {
    if (event.key === 'Enter' && !event.isComposing && !event.repeat) begin()
  }
  function begin() {
    const name = operatorName(input.value)
    if (!name && input.value.trim()) {
      el('nameError').textContent = '限 1 至 12 字，以文字或數字開頭，可用空格、點、底線和連字號。'
      input.setAttribute('aria-invalid', 'true')
      input.focus()
      return
    }
    prefs.name = name
    start(index)
  }
  el('dialog').querySelector('[data-do="begin"]').onclick = begin
}

const endpoint = '/showcase/iron-pour/leaderboard'
async function requestBoard(level, submission) {
  const response = await fetch(endpoint + '?level=' + level, {
    signal: AbortSignal.timeout(12000),
    cache: 'no-store',
    ...(submission && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submission),
    }),
  })
  if (!response.ok) throw new Error('Leaderboard ' + response.status)
  return response.json()
}

function board() {
  const returning = game?.state === 'finished'
  dialog(
    'board',
    'TOP 10',
    '排行榜',
    `<div class="boardLevels" role="group" aria-label="關卡選擇">
      ${Array.from({ length: LEVEL_COUNT }, (_, i) =>
        `<button data-level="${i + 1}" aria-label="關卡 ${i + 1}">${two(i + 1)}</button>`,
      ).join('')}
    </div>
    <p class="boardHint">每關取同名最高分，同分先達成者優先。</p>
    <div id="rankings" aria-live="polite"></div>`,
    returning ? [['close', 'arrow', '返回成績']] : [['close', 'home', '回主選單']],
  )
  const tabs = el('dialog').querySelectorAll('[data-level]')
  async function load(level) {
    tabs.forEach(tab => tab.setAttribute('aria-pressed', String(+tab.dataset.level === level)))
    // A later selection or closed dialog detaches this request's target.
    const panel = document.createElement('div')
    el('rankings').replaceChildren(panel)
    panel.textContent = '讀取中…'
    try {
      const rows = await requestBoard(level)
      if (!rows.length) {
        panel.textContent = '本關尚無成績，來挑戰第一名！'
        return
      }
      panel.innerHTML = '<table><thead><tr><th>名次</th><th>作業人員名稱</th><th>分數</th></tr></thead><tbody></tbody></table>'
      const body = panel.querySelector('tbody')
      for (const [index, entry] of rows.entries()) {
        const row = body.insertRow()
        if (entry.name.toLowerCase() === prefs.name.toLowerCase()) row.className = 'mine'
        row.insertCell().textContent = two(index + 1)
        const name = row.insertCell()
        name.translate = false
        name.textContent = entry.name
        row.insertCell().textContent = String(entry.score)
      }
    } catch {
      panel.innerHTML = '<p>無法讀取排行榜。</p><button class="secondary">重新載入</button>'
      panel.querySelector('button').onclick = () => load(level)
    }
  }
  tabs.forEach(tab => tab.onclick = () => load(+tab.dataset.level))
  load(prefs.level)
}

function clearInputs() {
  keys.clear()
  touchAim = touchButton = null
  pressedMouse = pressedSpace = false
  el('touchPour').classList.remove('held')
}

async function start(index) {
  if (startTask) return
  startTask = true
  closeDialog()
  clearInputs()
  el('loading').hidden = false
  el('workshop').hidden = false
  try {
    if (!stage) {
      const { createScene } = await import('./scene.js')
      stage = await createScene(canvas)
    }
    const next = prefs.name ? new RankedGame(index) : new Game(index)
    stage.resize()
    stage.reset()
    stage.draw(next, 0)
    game = next
    prefs.level = index
    save()
    showPlay(true)
    el('stage').textContent = two(index)
    feedbackUntil = 0
    lastTick = game.remaining
    updateHUD()
    audio.cue('start')
    lastTime = performance.now()
    if (document.hidden) pause()
  } catch (error) {
    console.error(error)
    game = null
    showPlay(false)
    dialog(
      'error',
      'IRON POUR',
      '無法啟動澆注台',
      '<p>請確認瀏覽器支援 WebGL 2 且已啟用硬體加速，然後重新載入。</p>',
      [['close', 'home', '回主選單']],
    )
  } finally {
    el('loading').hidden = true
    startTask = false
  }
}

function pause() {
  if (!playing()) return
  game.pause()
  clearInputs()
  dialog('pause', 'PAUSED　 /　' + two(game.level.index), '遊戲暫停', stats(), [
    ['resume', 'play', '繼續澆注'],
    ['restart', 'reset', '重新挑戰'],
    ['home', 'home', '回主選單'],
  ])
}
function resume() {
  closeDialog()
  lastTime = performance.now()
  game.resume()
}

function stats() {
  return `<div class="stats">
    <div><small>成功模數</small><b>${game.completed}</b></div>
    <div><small>失敗模數</small><b>${game.failed}</b></div>
    <div class="scoreSummary"><small>本關分數</small><strong>${game.score}</strong></div>
  </div>`
}

let ranking
function result() {
  audio.cue('end')
  clearInputs()
  ranking = { message: prefs.name ? '本關未澆注，不列入排名。' : '練習模式，不列入排名。' }
  if (prefs.name && game.completed + game.failed > 0) submit(ranking)
  showResult()
}

async function submit(state) {
  const level = game.level.index
  const name = prefs.name
  state.message = '成績送出中…'
  state.pending = true
  state.failed = false
  try {
    const rows = await requestBoard(level, { name, level, score: game.score, trace: game.trace })
    const i = rows.findIndex(entry => entry.name.toLowerCase() === name.toLowerCase())
    state.message = i < 0 ? '本次未進入前十名。' : `最高分 ${rows[i].score} 分，排名第 ${i + 1} 名`
  } catch {
    state.failed = true
    state.message = '成績未確認，請重試。'
  }
  state.pending = false
  if (state === ranking && modal === 'result') updateRanking()
}

function updateRanking() {
  el('rankStatus').textContent = ranking.message
  el('retry').hidden = !ranking.failed
  el('viewBoard').disabled = !!ranking.pending
}

function showResult() {
  const level = game.level.index
  const actions = [
    level < LEVEL_COUNT ? ['next', 'arrow', '下一關'] : ['levels', 'layers', '關卡選擇'],
    ['restart', 'reset', '再玩一次'],
    ['home', 'home', '回主選單'],
  ]
  dialog('result', 'LEVEL ' + two(level), '本關成績', stats() + `
    <div class="rankResult">
      <b id="operatorResult" translate="no"></b>
      <p id="rankStatus" role="status"></p>
      <button id="retry" data-do="retry" hidden>重新送出</button>
      <button id="viewBoard" data-do="board">${icon('cup')}排行榜</button>
    </div>`, actions, false)
  el('operatorResult').textContent = prefs.name
  updateRanking()
}

el('dialog').onclick = (e) => {
  const button = e.target.closest('button')
  if (!button) return
  switch (button.dataset.do) {
    case 'level':
      register(+button.dataset.level)
      break
    case 'board':
      board()
      break
    case 'retry':
      submit(ranking)
      updateRanking()
      break
    case 'resume':
      resume()
      break
    case 'close':
      hideDialog()
      break
    case 'next':
      start(game.level.index + 1)
      break
    case 'restart':
      start(game.level.index)
      break
    case 'levels':
    case 'home':
      closeDialog()
      clearInputs()
      game = null
      showPlay(false)
      if (button.dataset.do === 'levels') levels()
      break
  }
}
el('shade').onclick = (e) => {
  if (e.target === el('shade')) hideDialog()
}
el('start').onclick = () => register(prefs.level)
el('leaderboard').onclick = board
el('select').onclick = levels
el('instructions').onclick = instructions
el('pause').onclick = pause

function aimPointer(e) {
  const pt = stage.toWorld(e.clientX, e.clientY)
  stage.constrain(game, pt.x, pt.z)
}
function syncPour() {
  if (playing()) game.pour(pressedMouse || pressedSpace || touchButton !== null)
}
canvas.onpointerdown = (e) => {
  if (!playing() || e.button !== 0) return
  e.preventDefault()
  app.classList.toggle('touch', e.pointerType !== 'mouse')
  if (isTouch()) {
    if (touchAim) return
    const p = stage.toScreen(game.baseX, game.baseZ)
    touchAim = { id: e.pointerId, x: p.x - e.clientX, y: p.y - e.clientY }
  } else {
    aimPointer(e)
    pressedMouse = true
    syncPour()
  }
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (!playing()) return
  if (e.pointerType === 'mouse') {
    aimPointer(e)
  } else if (touchAim?.id === e.pointerId) {
    aimPointer({ clientX: e.clientX + touchAim.x, clientY: e.clientY + touchAim.y })
  }
}
el('touchPour').onpointerdown = (e) => {
  if (!playing() || touchButton !== null) return
  e.preventDefault()
  touchButton = e.pointerId
  el('touchPour').setPointerCapture(e.pointerId)
  el('touchPour').classList.add('held')
  syncPour()
}
function release(e) {
  if (touchAim?.id === e.pointerId) touchAim = null
  if (e.pointerId === touchButton) {
    touchButton = null
    el('touchPour').classList.remove('held')
  }
  if (e.pointerType === 'mouse' && e.button <= 0) pressedMouse = false
  syncPour()
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('resize', () => {
  if (stage && game) {
    stage.resize()
    stage.draw(game, 0)
    updateHUD()
  }
})
const motion = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyW', 'KeyS']
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !e.repeat) {
    modal ? hideDialog() : pause()
    return
  }
  if (!playing()) return
  if (e.code === 'Space') {
    e.preventDefault()
    if (!e.repeat) {
      pressedSpace = true
      syncPour()
    }
  }
  if (motion.includes(e.code)) {
    e.preventDefault()
    keys.add(e.code)
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'Space') {
    pressedSpace = false
    syncPour()
  }
})

function move(dt) {
  if (!keys.size) return
  const down = (k, a) => Number(keys.has(k) || keys.has(a))
  const x = down('ArrowRight', 'KeyD') - down('ArrowLeft', 'KeyA')
  const z = down('ArrowDown', 'KeyS') - down('ArrowUp', 'KeyW')
  const speed = (game.pressed ? 0.39 : 0.95) * dt
  stage.constrain(game, game.baseX + x * speed, game.baseZ + z * speed)
}

function updateHUD() {
  const { x, z, active, target, completed, remaining, elapsed, pressed } = game
  const p = stage.toScreen(x, z)
  const cross = el('reticle')
  cross.style.left = p.x + 'px'
  cross.style.top = p.y + 'px'
  let label = '',
    style = ''
  const mold = active || target
  if (game.ready) {
    label = '合格，放開！'
    style = 'full'
  } else if (mold?.status === 'spoiled' || mold?.status === 'short') {
    label = mold.status === 'spoiled' ? '過重，換模' : '過輕，換模'
    style = 'miss'
  } else if (mold?.status === 'done') {
    label = '向左換模'
    style = ''
  } else if (target && target === mold) {
    label = pressed ? '澆注中' : target.kg ? '繼續澆注' : '按住澆注'
    style = 'hit'
  } else if (pressed) {
    label = '偏離澆口'
    style = 'miss'
  } else label = '對準澆口'
  const kg = mold?.kg || 0
  cross.className = el('meter').className = style
  el('progress').setAttribute(
    'stroke-dashoffset',
    100 - (game.ready ? 100 : mold?.status === 'open' ? (kg / MIN_KG) * 100 : 0),
  )
  el('hud').classList.toggle('danger', style === 'miss' && pressed)
  const band = kg < MIN_KG ? 'low' : kg > CAPACITY ? 'high' : 'pass'
  el('meter').dataset.band = band
  el('amount').style.setProperty('--position', gaugePercent(kg))
  const set = (id, v) => {
    const node = el(id)
    if (node.textContent !== v) node.textContent = v
  }
  set('prompt', label)
  set('weight', displayKg(kg))
  set('score', String(game.score))
  set('clock', clock(remaining))
  set('complete', String(completed))
  set('failed', String(game.failed))
  el('timer').classList.toggle('urgent', remaining <= 10)
  if (remaining > 0 && remaining <= 10 && Math.ceil(remaining) !== lastTick) audio.cue('tick')
  lastTick = Math.ceil(remaining)
  for (const event of game.events) {
    audio.cue(event === 'short' ? 'spill' : event)
    if (event === 'spill' || event === 'short' || event === 'success') {
      const success = event === 'success'
      const reason = success ? '合格' : event === 'spill' ? '過重' : '過輕'
      const delta = success ? '+' + REWARD : '−' + PENALTY
      el('feedback').classList.toggle('penalty', !success)
      set('feedback', `${reason}　${displayKg(game.lastResult.kg)} kg　${delta} 分`)
      feedbackUntil = elapsed + 1.6
    }
  }
  game.events.length = 0
  if (elapsed >= feedbackUntil) set('feedback', '')
}

function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 1800)
  lastTime = now
  if (!game) emberFrame(dt)
  else if (!modal) {
    move(Math.min(dt, 0.08))
    game.step(dt)
    stage.draw(game, Math.min(dt, 0.05))
    updateHUD()
    if (!playing()) result()
  }
  audio.update({
    playing: playing(),
    flow: game?.flow,
    hit: !!game?.target,
    fill: Math.min(1, (game?.target?.kg || 0) / CAPACITY),
    paused: game?.state === 'paused',
  })
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
