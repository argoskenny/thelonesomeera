import { setup } from './scene.js'
import { Clash, limit, atReader, cooldown, roles } from './game.js'
import { names, lastWord } from './script.js'
import { statuses, statusOf } from './roster.js'
import { curtainAt, lineAt, revealAt, settleAt } from './finale.js'
import { Sound } from './audio.js'

const $ = (s) => document.querySelector('#' + s)
const put = (id, html) => {
  if ($(id).innerHTML !== html) $(id).innerHTML = html
}
const show = (id, on) => ($(id).hidden = !on)
const storage = {
  read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('bill-' + key)) ?? fallback
    } catch {
      return fallback
    }
  },
  save(key, value) {
    try {
      localStorage.setItem('bill-' + key, JSON.stringify(value))
    } catch {}
  },
}
const dev = import.meta.env.DEV
const query = new URLSearchParams(location.search)
const lang = query.get('lang')
let en =
  (window.tleLanguage?.current ||
    (['zh', 'en'].includes(lang)
      ? lang
      : document.cookie.match(/(?:^|; )tle-lang=(en|zh)/)?.[1] ||
        (/^zh/i.test(navigator.language) ? 'zh' : 'en'))) === 'en'
const touch = matchMedia('(pointer:coarse)')
const l = (zh, eng) => (en ? eng : zh)
const t = (a) => a[+en],
  name = (id) => (id ? t(names[id]) : '—')
const money = (n) => 'NT$ ' + n.toLocaleString('en-US')
const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0')
const icon = (path) =>
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="' +
  path +
  '"/></svg>'
const button = (action, label, key = '', cls = '') =>
  '<button data-act="' +
  action +
  '" class="' +
  cls +
  '">' +
  (key ? '<kbd>' + key + '</kbd>' : '') +
  label +
  '</button>'
const row = (a, b) => '<div class="row">' + a + '<span>' + b + '</span></div>'
const sound = new Sound()
let opts = storage.read('settings', {
  quality: 1,
  rumble: true,
  shake: true,
  voice: true,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
})
sound.voice = opts.voice
const state = { title: true, titleTime: 0, opts, speaker: null, endTime: 0, receipt: null }
let game,
  world,
  panel = '',
  time = 0,
  fps = 0,
  prev = 0,
  bench = 0,
  frames = 0
let gamepad,
  pressed = [],
  sayTime = 0,
  callTime = 0,
  lastImpact = -1,
  lastCrash = -1,
  lastLanding = -1,
  hitStop = 0,
  best = storage.read('best-rush', 0)
const holds = new Set(),
  keys = new Set()
let stickPointer = null,
  stickX = 0,
  stickZ = 0,
  dash = false,
  spin = false,
  tap = false,
  atDesk = false
function release() {
  holds.clear()
  keys.clear()
  stickPointer = null
  stickX = stickZ = 0
  dash = spin = tap = false
  $('stick').firstChild.style.transform = ''
}

const inPlay = () => !state.title && !panel && !game.ended
const simSpeed = dev ? Math.min(4, Math.max(1, Number(query.get('pace')) || 1)) : 1
// Keep the rows in cast order even when the lead changes.
const roster = {}
for (const role of roles) {
  const item = document.createElement('li')
  item.dataset.role = role
  item.innerHTML =
    '<div class="portrait"><img alt="" /><span class="crown" role="img" hidden>' +
    icon('M3 6l5 4 4-7 4 7 5-4-2 11H5zM6 20h12') +
    '</span></div><strong></strong><span class="status"></span><b></b><div class="meter"><span></span></div>'
  const image = item.querySelector('img')
  image.src = './portraits/' + role + '.webp'
  roster[role] = {
    item,
    image,
    crown: item.querySelector('.crown'),
    title: item.querySelector('strong'),
    status: item.querySelector('.status'),
    percent: item.querySelector('b'),
    fill: item.querySelector('.meter span'),
  }
  $('roster').append(item)
}
const primary = (id, a, b) => button(id, l(a, b), '', 'gold')
const label = (el, text) => {
  el.ariaLabel = text
  el.title = text
}
function localize() {
  state.en = en
  document.documentElement.lang = en ? 'en' : 'zh-Hant'
  document.title = l('這攤我請！', 'The Bill Is Mine!') + ' ｜ The Lonesome Era'
  put('venue', l('金滿樓海鮮餐廳　·　除夕夜', 'JIN MAN LOU　·　TAIPEI'))
  put('rule', l('撞開親戚，搶到櫃檯刷卡！', 'Dash, shove and beat the family to the bill!'))
  put(
    'start',
    icon('M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M7 15h3') +
      '<span>' +
      l('開始搶付', 'Start showdown') +
      '</span>' +
      icon('m6 6 6 6-6 6m7-12 6 6-6 6'),
  )
  put(
    'misc',
    button('help', icon('M7 4H4v16h16V4h-3M9 4h6v4H9z M8 12h8M8 16h6') + l('操作說明', 'Controls')) +
      button(
        'settings',
        icon('M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 4v4h4V4ZM13 10v4h4v-4ZM9 16v4h4v-4Z') +
          l('遊戲設定', 'Settings'),
      ),
  )
  put('lang', l('EN', '繁中'))
  put(
    'sound',
    icon('M3 9h4l5-4v14l-5-4H3Z' + (sound.on ? 'M15 8q4 4 0 8m3-11q7 7 0 14' : 'M16 9l6 6m0-6-6 6')),
  )
  label($('sound'), sound.on ? l('靜音', 'Mute') : l('開啟音效', 'Unmute'))
  label($('lang'), l('English', '繁體中文'))
  label($('home'), l('回作者首頁', 'Author homepage'))
  label($('pause'), l('暫停', 'Pause'))
  document.body.classList.toggle('reduced', opts.reduced)
  $('timer').ariaLabel = l('剩餘秒數', 'Seconds remaining')
  $('game').ariaLabel = l('金滿樓櫃檯大亂鬥', 'Counter clash at Jin Man Lou')
  $('score').ariaLabel = l('搶付進度', 'Payment progress')
  for (const role of roles) {
    const row = roster[role]
    row.title.textContent = name(role)
    label(row.crown, l('目前領先', 'In the lead'))
  }
  if (game) updateRoster()
  if (best)
    put(
      'rule',
      $('rule').innerHTML + '<small>' + l('最快紀錄 ', 'Best time ') + best.toFixed(2) + ' s</small>',
    )
  actionLabels()
}
const artwork = {
  attack: 'M5 7l14-4 3.4 11-14 4zM6 10l14-4M10 14l3-1M2 12h1m-2 4h3m-1 4h3',
  guard: 'M4 3.5h6l6 8.5-10 8.5H1l10-8.5zM15 4l6 8-10 8M2 8h3m-4 4h5',
  spin: 'M20 5c-1-2-5-3-10-1C5 6 2 10 2 13s4 4 9 3c5-1 10-5 11-8l-1 5M4 19c4 4 14 1 17-4M8 10l7-3 1.8 4-7 3z',
  pay: 'M3 11q2 2 0 4m4-7q4 5 0 10m4-13q6 8 0 16M16 2q8 11 0 21',
}
function actionLabels() {
  const keys = gamepad
    ? ['RT', 'A', 'Y']
    : touch.matches
      ? []
      : [l('J / 左鍵', 'J / LMB'), l('空白鍵', 'Space'), 'Q']
  const descriptors = [
    ['attack', atDesk ? 'pay' : 'attack', atDesk ? l('按住刷卡', 'Hold to pay') : l('揮卡', 'Swipe')],
    ['guard', 'guard', l('衝撞', 'Dash')],
    ['spin', 'spin', l('迴旋', 'Spin')],
  ]
  descriptors.forEach(([id, art, text], i) => {
    // A touch belongs to its original DOM node until the finger lifts.
    // Keep that node mounted when a shove changes Swipe to Hold to pay.
    const control = $(id)
    if (!control.firstElementChild) {
      put(
        id,
        '<span class="medal" aria-hidden="true">' +
          icon(artwork[art]) +
          '<span class="seconds"></span></span><span class="legend"><kbd></kbd><span></span></span>',
      )
    }
    control.querySelector('path').setAttribute('d', artwork[art])
    const key = control.querySelector('kbd')
    key.hidden = !keys[i]
    key.textContent = keys[i] || ''
    control.querySelector('.legend span').textContent = text
  })
  $('attack').classList.toggle('tap', atDesk)
  $('attack').ariaLabel = atDesk ? l('按住刷卡', 'Hold to pay') : l('揮卡', 'Swipe')
  put('move', '<kbd>' + (gamepad ? 'L' : 'WASD') + '</kbd> ' + l('移動', 'Move'))
  $('spin').ariaLabel = l('這攤我請！迴旋揮卡', 'Spin the crowd away')
  $('guard').ariaLabel = l('借過一下！衝撞', 'Dash through')
  $('stick').ariaLabel = l('移動搖桿', 'Movement stick')
}
function reset(title) {
  modal('')
  release()
  window.speechSynthesis?.cancel()
  game = new Clash(emit)
  state.title = title
  state.titleTime = sayTime = callTime = state.endTime = 0
  state.receipt = null
  lastImpact = lastCrash = lastLanding = -1
  hitStop = 0
  state.speaker = null
  document.body.classList.toggle('menu', title)
  atDesk = false
  actionLabels()
  delete document.body.dataset.winner
  show('title', title)
  show('shortcuts', title)
  show('hud', !title)
  show('finish', false)
  show('fx', false)
  put('subtitle', '')
  put('call', '')
  if (title) localize()
  if (!title) {
    updateRoster()
    $('game').focus({ preventScroll: true })
    sound.silent = 0
    sound.start()
    emit('say', { id: 'cashier', line: ['十八桌，一萬六千八百八十元！', 'Table 18. That’s NT$16,880!'] })
  }
}
function summary() {
  const s = game.stats
  return [
    [l('付款者', 'Paid by'), name(game.winner)],
    [l('帳單金額', 'Bill'), money(game.bill)],
    [l('耗時', 'Time'), clock(game.time)],
    [l('揮卡命中', 'Card hits'), s.hits],
    [l('撞開親戚', 'Body checks'), s.bumps],
    [l('搶下刷卡位', 'Takeovers'), s.displaced],
    s.tables
      ? [l('撞翻桌數', 'Tables flipped'), s.tables]
      : [l('移動距離', 'Distance'), s.meters.toFixed(1) + ' m'],
    [l('存款變化', 'Bank balance'), money(game.winner === 'player' ? -game.bill : 0)],
  ]
}
function resultTitle() {
  return game.winner === 'player'
    ? l('這攤我請！', 'The bill is mine!')
    : l('下次換你請', 'Better luck next time!')
}
function saveResult() {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 900
  const g = c.getContext('2d')
  try {
    world.souvenir(g)
  } finally {
    world.draw(game, 0, time, state)
  }
  const wash = g.createLinearGradient(0, 258, 0, 480)
  wash.addColorStop(0, '#1d060800')
  wash.addColorStop(1, '#310605')
  g.fillStyle = '#310605'
  g.fillRect(0, 480, 1200, 420)
  g.fillStyle = wash
  g.fillRect(0, 258, 1200, 222)

  // Print the winner’s line above a torn-edge copy of the till receipt.
  g.fillStyle = '#39100de8'
  g.fillRect(0, 26, 267, 51)
  g.fillStyle = '#ffce71'
  g.fillRect(267, 26, 5, 51)
  g.font = '24px poster'
  g.fillText('THE BILL IS MINE   /   18', 37, 62)
  g.font = '64px poster, brush, serif'
  g.fillText(resultTitle(), 58, 420, 900)
  g.fillStyle = '#fff7da'
  g.font = 'bold 26px system-ui'
  const quote = t(lastWord[game.winner])
  g.fillText(name(game.winner) + (en ? '   “' + quote + '”' : ' 「' + quote + '」'), 60, 468, 1065)

  const paper = g.createLinearGradient(30, 510, 1170, 900)
  paper.addColorStop(0, '#ffe5b4')
  paper.addColorStop(0.56, '#fff4dc')
  paper.addColorStop(1, '#ffedc9')
  g.fillStyle = paper
  g.beginPath()
  g.moveTo(40, 508)
  for (let x = 40; x < 1160; x += 20) {
    g.lineTo(x + 10, 498)
    g.lineTo(x + 20, 508)
  }
  g.lineTo(1160, 852)
  for (let x = 1160; x > 40; x -= 20) {
    g.lineTo(x - 10, 862)
    g.lineTo(x - 20, 852)
  }
  g.fill()
  g.strokeStyle = '#86573466'
  g.setLineDash([7, 6])
  g.lineWidth = 2
  g.beginPath()
  for (const y of [603, 682, 761]) {
    g.moveTo(74, y)
    g.lineTo(1126, y)
  }
  g.moveTo(600, 538)
  g.lineTo(600, 824)
  g.stroke()
  summary().forEach(([k, v], i) => {
    const x = 77 + (i % 2) * 564,
      y = 575 + Math.floor(i / 2) * 79
    g.fillStyle = '#42130b'
    g.textAlign = 'left'
    g.font = 'bold 27px system-ui'
    g.fillText(k, x, y, 228)
    g.fillStyle = '#961c0e'
    g.textAlign = 'right'
    g.font = '800 29px system-ui'
    g.fillText(v, x + 482, y, 246)
  })
  g.translate(1056, 423)
  g.rotate(-0.13)
  g.fillStyle = '#911c12e0'
  g.fillRect(-86, -39, 172, 78)
  g.setLineDash([])
  g.lineWidth = 3
  g.strokeStyle = g.fillStyle = '#ffdf9f'
  g.strokeRect(-82, -35, 164, 70)
  g.strokeRect(-75, -28, 150, 56)
  g.textAlign = 'center'
  g.font = 'bold 35px serif'
  g.fillText(l('已結清', 'PAID'), 0, 12)
  const a = document.createElement('a')
  a.download = 'table-18.png'
  a.href = c.toDataURL()
  a.click()
}
function modal(id) {
  release()
  panel = id
  show('overlay', !!id)
  for (const key of ['title', 'hud', 'shortcuts']) $(key).inert = !!id
  if (!id) {
    $('panel').replaceChildren()
    return
  }
  window.speechSynthesis?.cancel()
  populatePanel(id)
  $('panel').querySelector('button,select')?.focus({ preventScroll: true })
}
function populatePanel(id) {
  let heading, body
  if (id === 'settings') {
    heading = l('遊戲設定', 'Settings')
    body =
      '<label class="row">' +
      l('畫質', 'Graphics') +
      '<select data-pref="quality">' +
      [l('流暢', 'Low'), l('標準', 'Normal'), l('高', 'High')]
        .map(
          (text, i) =>
            '<option value="' + i + '" ' + (i === opts.quality ? 'selected' : '') + '>' + text + '</option>',
        )
        .join('') +
      '</select></label>' +
      [
        ['voice', l('台灣華語（需本機語音）', 'Speech (local zh-TW voice)')],
        ['rumble', l('手把震動', 'Controller rumble')],
        ['shake', l('鏡頭晃動', 'Camera shake')],
        ['reduced', l('減少動態效果', 'Reduce motion')],
      ]
        .map(
          ([k, text]) =>
            '<label class="row">' +
            text +
            '<input data-pref="' +
            k +
            '" type="checkbox" ' +
            (opts[k] ? 'checked' : '') +
            '></label>',
        )
        .join('') +
      '<div class="flex">' +
      button('sound', sound.on ? l('靜音', 'Mute') : l('開啟音效', 'Unmute')) +
      button('lang', l('English', '繁體中文')) +
      '</div>'
  } else if (id === 'help') {
    heading = l('操作說明', 'Controls')
    body =
      '<p>' +
      l(
        '你是金圈的 1P。往上跑到刷卡機，按住揮卡就能付款。被擠開時保留進度，再搶回來！',
        'Follow the gold 1P ring. Run up to the reader and hold Swipe to pay. If you get shoved away, take the spot back. Your progress stays.',
      ) +
      '</p>' +
      row(l('跑動、推擠', 'Run & push'), l('WASD / 方向鍵 / 左搖桿', 'WASD / Arrows / L stick')) +
      row(l('揮卡、按住刷卡', 'Swipe / hold to pay'), l('左鍵 / J / RT', 'LMB / J / RT')) +
      row(l('借過一下！衝撞', 'Dash through'), l('右鍵 / 空白鍵 / A', 'RMB / Space / A')) +
      row(l('這攤我請！迴旋揮卡', 'Spin the crowd away'), 'Q / Y') +
      row(l('暫停', 'Pause'), 'Esc / Menu') +
      '<p>' +
      l(
        '朝圓桌衝撞，掀翻整桌年菜！被包圍就用迴旋。列表顯示每個人的刷卡進度，綠色代表刷卡中，皇冠代表領先。先刷滿或 30 秒到時領先就贏。',
        'Dash into the tables or spin when surrounded. The list tracks each card. Green shows who’s paying. The crown marks the leader. Reach 100% first or lead after 30 seconds.',
      ) +
      '</p>' +
      primary(
        state.title ? 'start' : 'close',
        state.title ? '開始搶付' : '返回',
        state.title ? 'Start showdown' : 'Back',
      )
  } else if (id === 'pause') {
    heading = l('先喘口氣', 'Time out')
    body =
      primary('close', '繼續搶付', 'Resume') +
      '<div class="flex">' +
      button('help', l('操作說明', 'Controls')) +
      button('settings', l('設定', 'Settings')) +
      button('restart', l('重來', 'Restart')) +
      button('menu', l('主畫面', 'Title screen')) +
      '</div>'
  } else if (id === 'result') {
    heading = resultTitle()
    const won = game.winner === 'player'
    const timed = game.payer?.pay !== 1
    body =
      '<p class="verdict">' +
      (timed
        ? l(
            '時間到，' + name(game.winner) + '以刷卡進度領先！',
            (won ? 'You' : name(game.winner)) + ' led when time ran out!',
          )
        : won
          ? l('成功花掉 NT$16,880，保住面子！', 'You spent NT$16,880 and saved face!')
          : name(game.winner) + l('搶先買單了！', ' beat you to the bill!')) +
      '</p>' +
      '<div class="receipt"><div class="stub"><img src="' +
      roster[game.winner].image.src +
      '" alt=""><span>' +
      l('金滿樓  ·  十八桌', 'JIN MAN LOU  ·  TABLE 18') +
      '</span><i>' +
      l('已結清', 'PAID') +
      '</i></div><div class="result">' +
      summary()
        .map(([k, v]) => row(k, v))
        .join('') +
      '</div></div>' +
      primary('restart', '再戰一場', 'Rematch') +
      '<div class="flex">' +
      (opts.reduced ? '' : button('replay', l('重播特寫', 'Replay'))) +
      button('share', l('下載戰績', 'Save result')) +
      button('menu', l('主畫面', 'Title screen')) +
      '</div>'
  }
  put(
    'panel',
    '<h2 id="heading">' +
      heading +
      '</h2>' +
      body +
      (id === 'result' || id === 'pause'
        ? ''
        : '<button aria-label="' + l('關閉', 'Close') + '" class="close" data-act="close">×</button>'),
  )
  $('panel').dataset.panel = id
  $('panel').scrollTop = 0
}
function act(id) {
  if (id === 'sound' || id === 'lang') {
    if (id === 'sound') {
      sound.on = !sound.on
      if (!sound.on) {
        sound.play()
        window.speechSynthesis?.cancel()
      } else sound.start()
    } else {
      en = !en
      const next = l('zh', 'en')
      if (window.tleLanguage) window.tleLanguage.save(next)
      else document.cookie = 'tle-lang=' + next + '; Max-Age=31536000; Path=/; SameSite=Lax'
      const url = new URL(location.href)
      url.searchParams.set('lang', next)
      history.replaceState(null, '', url)
    }
    localize()
    if (panel) modal(panel)
  } else if (id === 'start' || id === 'restart') reset(false)
  else if (id === 'menu') reset(true)
  else if (id === 'replay' && panel === 'result') {
    modal('')
    startClosing()
    $('game').focus({ preventScroll: true })
  } else if (id === 'share') saveResult()
  else if (id === 'skip' && game.ended && !panel) result()
  else if (id === 'close') {
    if (panel === 'result') return
    modal(!state.title && panel !== 'pause' ? 'pause' : '')
    if (!panel) (state.title ? $('start') : $('game')).focus({ preventScroll: true })
  } else if (id === 'pause' && inPlay()) modal('pause')
  else if (id === 'settings' || id === 'help') modal(id)
}

function impact(n) {
  if (opts.shake && !opts.reduced) world.shake(n)
  if (opts.rumble)
    gamepad?.vibrationActuator
      ?.playEffect('dual-rumble', { duration: 110, strongMagnitude: 0.6, weakMagnitude: 0.44 })
      ?.catch(() => {})
}
function emit(event, data) {
  if (event === 'say') {
    state.speaker = data.id
    sayTime = 1.62
    sound.speak(data.id, data.line)
    put('subtitle', '<b>' + name(data.id) + '</b>' + t(data.line))
  } else if (event === 'fx') {
    // Group simultaneous hits into one sound and rumble, but count each
    // contact and keep a separate burst on every person knocked back.
    const simultaneous = ['bump', 'sweep', 'strike'].includes(data) && time - lastImpact < 0.061
    if (!simultaneous) sound.fx(data)
    if (['scuffle', 'swish'].includes(data)) return
    if (!simultaneous) {
      const heavy = data === 'bump' || data === 'sweep' || (data === 'hit' && game.p.flight?.heavy)
      impact(heavy ? 0.17 : data === 'hit' || data === 'strike' ? 0.079 : 0.025)
      if (!opts.reduced && (heavy || data === 'strike')) hitStop = heavy ? 0.067 : 0.026
      if (['bump', 'sweep', 'strike'].includes(data)) lastImpact = time
    }
    const caption = {
      hit: game.p.flight?.heavy ? l('我還沒刷啊！', 'I was next!') : l('被擠開了！', 'Shoved!'),
      strike: l('刷我的！', 'My card!'),
      dash: l('借過一下！', 'Coming through!'),
      bump: l('起飛啦！', 'Liftoff!'),
      spin: l('這攤我請！', 'This one’s on me!'),
      sweep: l('這攤我請！', 'This one’s on me!'),
    }
    const count = game.p.contacted.size
    callTime = ['spin', 'sweep', 'dash', 'bump'].includes(data) ? 0.71 : 0.44
    $('call').className = 'shout ' + data
    put(
      'call',
      caption[data] +
        (['bump', 'sweep', 'strike'].includes(data) && count > 1 ? '<em>×' + count + '</em>' : ''),
    )
    if (!opts.reduced && !simultaneous) {
      show('fx', false)
      $('fx').className = data
      $('fx').offsetWidth
      show('fx', true)
    }
  } else if (event === 'contact') {
    if (!opts.reduced) world.impact(data)
  } else if (event === 'crash') {
    world.rigid.crash(data, opts.reduced)
    const involved = data.mine || data.actor === game.p
    if (!opts.reduced)
      world.impact({ kind: 'crash', x: data.actor.x + data.x * 0.57, z: data.actor.z + data.z * 0.57 })
    if (time - lastCrash > 0.17) {
      sound.fx('crash')
      if (involved) impact(0.135)
    }
    if (involved) {
      callTime = 0.91
      $('call').className = 'shout sweep'
      put(
        'call',
        time - lastCrash < 0.28 ? l('兩桌全翻！', 'Double spill!') : l('整桌打包！', 'Table to go!'),
      )
    }
    lastCrash = time
  } else if (event === 'land') {
    if (!opts.reduced) world.landing(data)
    if ((data === game.p || data.flight.fromPlayer) && time - lastLanding > 0.12) {
      sound.fx('land')
      impact(0.064)
      lastLanding = time
    }
  } else if (event === 'toss') world.rigid.toss(data)
  else if (event === 'end') {
    holds.clear()
    const won = data === 'player'
    if (won && game.p.pay >= 1 && (!best || best > game.time)) {
      best = game.time
      storage.save('best-rush', best)
    }
    document.body.dataset.winner = data
    startClosing()
  }
}

function startClosing() {
  const data = game.winner
  const won = data === 'player'
  state.receipt = null
  state.speaker = null
  state.endTime = 0
  const tapped = game.payer?.pay === 1
  sound.fx(tapped ? 'beep' : 'bell')
  show('hud', false)
  show('fx', false)
  if (opts.reduced) return
  $('finish').classList.remove('revealed', 'spoken', 'settling')
  put(
    'endingCue',
    tapped
      ? l('十八桌　感應付款', 'TABLE 18　 /　 TAP TO PAY')
      : l('時間到　進度結算', 'TIME UP　 /　 HIGHEST PROGRESS'),
  )
  put('payer', won ? l('這攤我請！', 'My treat!') : name(data) + l('買單！', ' pays!'))
  put('quote', t(lastWord[data]))
  put('skip', l('跳過', 'Skip') + icon('M6 5l10 7-10 7zM19 5v14'))
  show('finish', true)
}

// Frame the winning portrait in the actual space left by the localized receipt.
function receiptFrame() {
  // Force layout without presenting or focusing the dialog before the cut.
  const hidden = $('overlay').hidden
  show('overlay', true)
  const bounds = $('panel').getBoundingClientRect()
  show('overlay', !hidden)
  if (matchMedia('(min-aspect-ratio: 11/10)').matches) {
    const w = 1 - bounds.right / innerWidth
    return { x: 1 - w / 2, y: 0.5, w, h: 1 }
  }
  const h = Math.max(0.25, bounds.top / innerHeight)
  return { x: 0.5, y: h / 2, w: 1, h }
}
function result() {
  show('finish', false)
  state.endTime = curtainAt
  modal('result')
  state.receipt = receiptFrame()
  world.draw(game, 0, time, state)
  if (!opts.reduced) sound.fx('print')
}
function closing(dt) {
  const previous = state.endTime
  state.endTime += dt
  if (opts.reduced || state.endTime >= curtainAt) return result()
  if (previous < revealAt && state.endTime >= revealAt) {
    $('finish').classList.add('revealed')
    sound.fx('swish')
  }
  if (previous < lineAt && state.endTime >= lineAt) {
    $('finish').classList.add('spoken')
    sound.speak(game.winner, lastWord[game.winner])
  }
  if (previous < settleAt && state.endTime >= settleAt) {
    $('finish').classList.add('settling')
    populatePanel('result')
    state.receipt = receiptFrame()
  }
}
function marker(el, actor) {
  const pos = world.screen(actor)
  el.style.left = Math.min(94, Math.max(6, pos.x * 100)) + '%'
  el.style.top = Math.min(86, Math.max(13, pos.y * 100)) + '%'
}
function updateRoster() {
  const leader = game.leader
  for (const person of game.cast) {
    const row = roster[person.id]
    const status = statusOf(person, game.payer)
    if (row.item.dataset.state !== status) row.item.dataset.state = status
    const word = t(statuses[status])
    if (row.status.textContent !== word) row.status.textContent = word
    const percent = Math.floor(person.pay * 100)
    if (row.percent.textContent !== percent + '%') {
      row.percent.textContent = percent + '%'
      row.fill.style.transform = 'scaleX(' + percent / 100 + ')'
    }
    const hideCrown = person !== leader || percent === 0
    if (row.crown.hidden !== hideCrown) row.crown.hidden = hideCrown
  }
  const payer = game.payer
  put(
    'alert',
    payer === game.p
      ? l('我正在刷卡', 'You are paying')
      : payer
        ? name(payer.id) + l('刷卡中', ' is paying')
        : '',
  )
}
function hud(attack) {
  const p = game.p
  updateRoster()
  $('timer').style.setProperty('--remaining', Math.ceil(360 * (1 - game.time / limit)) + 'deg')
  put('timer', String(Math.max(0, Math.ceil(limit - game.time))).padStart(2, '0'))
  $('timer').classList.toggle('low', game.time >= limit - 5)
  if (atDesk !== atReader(p)) {
    atDesk = !atDesk
    actionLabels()
  }
  $('attack').classList.toggle('down', attack)
  for (const [id, left, key] of [
    ['guard', p.charge, 'dash'],
    ['spin', p.spinCD, 'spin'],
  ]) {
    const cooling = left > 0 && !p[key]
    $(id).classList.toggle('cool', cooling)
    const counter = $(id).querySelector('.seconds')
    const seconds = cooling ? (Math.ceil(left * 10) / 10).toFixed(1) : ''
    if (counter.textContent !== seconds) counter.textContent = seconds
    $(id).style.setProperty('--cool', Math.round((left / cooldown[key]) * 100) + '%')
    $(id).classList.toggle('down', p[key] > 0)
  }
  marker($('mark'), p)
  const mine = game.payer === p
  $('mark').classList.toggle('paying', mine || (atDesk && !attack))
  put(
    'mark',
    mine
      ? l('刷卡中 ', 'Paying ') + Math.floor(p.pay * 100) + '%'
      : atDesk && !attack
        ? l('按住刷卡', 'Hold to pay')
        : '1P',
  )
  if (!callTime) {
    $('call').className = 'prompt'
    put('call', p.z > -3 && game.time < 6 ? l('往上跑，搶刷卡機！', 'Run up to the reader!') : '')
  }
  Object.assign(document.body.dataset, {
    playerX: p.x.toFixed(2),
    playerZ: p.z.toFixed(2),
    swings: game.stats.swings,
    dashes: game.stats.dashes,
    bumps: game.stats.bumps,
    hits: game.stats.hits,
    spins: game.stats.spins,
    tables: game.stats.tables,
  })
}
function getInput() {
  const axis = (i) => (Math.abs(gamepad?.axes?.[i] || 0) > 0.17 ? gamepad.axes[i] : 0)
  const dir = (a, b) => +(keys.has(a) || keys.has(b))
  const pad = padInput()
  const input = {
    x: dir('KeyD', 'ArrowRight') - dir('KeyA', 'ArrowLeft') + stickX + axis(0),
    z: dir('KeyS', 'ArrowDown') - dir('KeyW', 'ArrowUp') + stickZ + axis(1),
    attack: pad || tap || holds.size > 0,
    dash,
    spin,
  }
  tap = dash = spin = false
  return input
}
function stickMove(e) {
  const rect = $('stick').getBoundingClientRect()
  let x = (e.clientX - rect.x - rect.width / 2) / (rect.width * 0.33)
  let y = (e.clientY - rect.y - rect.height / 2) / (rect.height * 0.33)
  const norm = Math.max(1, Math.hypot(x, y))
  stickX = x / norm
  stickZ = y / norm
  $('stick').firstChild.style.transform = 'translate(' + stickX * 77 + '%,' + stickZ * 77 + '%)'
}
function pressButton(id, key) {
  if (id === 'guard') dash = true
  else if (id === 'spin') spin = true
  else {
    tap = true
    holds.add(key)
  }
}
function bind() {
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (game.ended && !panel && ['Enter', 'Space', 'Escape'].includes(e.code)) {
      e.preventDefault()
      act('skip')
      return
    }
    if (e.code === 'Escape') {
      e.preventDefault()
      act(panel ? 'close' : 'pause')
      return
    }
    if (panel || state.title) {
      if (!panel && ['Enter', 'Space', 'KeyJ'].includes(e.code) && !e.target.closest('button,a')) {
        e.preventDefault()
        act('start')
      }
      return
    }
    if (!inPlay()) return
    if (
      ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
    ) {
      e.preventDefault()
      keys.add(e.code)
    } else if (['KeyJ', 'KeyE', 'Space', 'KeyK', 'KeyQ'].includes(e.code)) {
      if (e.code === 'Space' && e.target.closest('button')) return
      e.preventDefault()
      pressButton(
        e.code === 'KeyQ' ? 'spin' : e.code === 'KeyJ' || e.code === 'KeyE' ? 'attack' : 'guard',
        e.code,
      )
    }
  })
  window.addEventListener('keyup', (e) => {
    holds.delete(e.code)
    keys.delete(e.code)
  })
  window.addEventListener('blur', release)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && inPlay()) modal('pause')
  })
  window.addEventListener('resize', () => {
    world.resize(opts.quality)
    if (state.receipt) state.receipt = receiptFrame()
    if (panel) world.draw(game, 0, time, state)
  })
  document.addEventListener('contextmenu', (e) => e.preventDefault())
  // Mouse chords dispatch mousedown even when another button is already held.
  document.addEventListener('mousedown', (e) => {
    if (!inPlay() || e.target === $('pause') || e.sourceCapabilities?.firesTouchEvents) return
    e.preventDefault()
    if (e.button === 2) dash = true
    else if (e.button === 0) pressButton(e.target.closest('button')?.dataset.act, 'mouse')
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) holds.delete('mouse')
  })
  document.addEventListener('pointerdown', (e) => {
    if (!inPlay() || e.pointerType === 'mouse' || e.target === $('pause')) return
    e.preventDefault()
    const btn = e.target.closest('button')
    const stick = e.target.closest('#stick')
    const el = btn || stick || e.target
    el.setPointerCapture(e.pointerId)
    if (stick || (!btn && e.clientX < innerWidth * 0.45)) {
      stickPointer = e.pointerId
      stickMove(e)
    } else pressButton(btn?.dataset.act, e.pointerId)
  })
  window.addEventListener('pointermove', (e) => {
    if (stickPointer === e.pointerId) stickMove(e)
  })
  for (const event of ['pointercancel', 'pointerup', 'lostpointercapture'])
    window.addEventListener(event, (e) => {
      holds.delete(e.pointerId)
      if (e.pointerId === stickPointer) {
        stickPointer = null
        stickX = stickZ = 0
        $('stick').firstChild.style.transform = ''
      }
    })
  document.addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.act
    if (!id) {
      if (e.target === $('overlay') && panel !== 'result') act('close')
      return
    }
    if (['guard', 'attack', 'spin'].includes(id)) {
      if (e.detail === 0 && inPlay()) {
        if (id === 'guard') dash = true
        else if (id === 'spin') spin = true
        else if (holds.has('accessible')) holds.delete('accessible')
        else holds.add('accessible')
      }
      return
    }
    if (id !== 'sound' && !sound.ctx) sound.start()
    sound.fx('click')
    act(id)
  })
  document.addEventListener('input', (e) => {
    const k = e.target.dataset.pref
    if (!k) return
    opts[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
    document.body.classList.toggle('reduced', opts.reduced)
    sound.voice = opts.voice
    storage.save('settings', opts)
  })
}
function padInput() {
  const connected = !!gamepad
  gamepad = Array.from(navigator.getGamepads?.() || []).find((p) => p?.connected)
  if (connected !== !!gamepad) actionLabels()
  if (!gamepad) {
    pressed = []
    return false
  }
  const down = (i) => !!gamepad.buttons[i]?.pressed
  for (const i of [0, 1, 3, 6, 9, 12, 13, 14, 15]) {
    if (down(i) && !pressed[i]) {
      if (state.title || panel) {
        const items = [...(panel ? $('panel') : $('title')).querySelectorAll('button,input,select')]
        let j = items.indexOf(document.activeElement)
        if (i === 0) {
          const el = items[j] || items[0]
          if (el?.tagName === 'SELECT') {
            el.selectedIndex = (el.selectedIndex + 1) % el.length
            el.dispatchEvent(new Event('input', { bubbles: true }))
          } else el?.click()
        }
        if (i === 1 || i === 9) act('close')
        if (i >= 12) items[(j + (i === 12 || i === 14 ? -1 : 1) + items.length) % items.length]?.focus()
      } else if (game.ended) {
        if (i === 0 || i === 9) act('skip')
      } else if (inPlay()) {
        if (i === 6 || i === 0) dash = true
        if (i === 3) spin = true
        if (i === 9) modal('pause')
      }
    }
    pressed[i] = down(i)
  }
  return down(7) || down(2)
}
function render(now) {
  const elapsed = Math.max(0.001, Math.min((now - prev) / 1000, 0.1))
  // Hold the contact for a few frames. Keep sampling and consuming input
  // so a quick second button press cannot disappear during the freeze.
  const hold = inPlay() && !opts.reduced ? Math.min(hitStop, elapsed) : 0
  const dt = elapsed - hold * 0.93
  hitStop -= hold
  prev = now
  const input = getInput()
  if (!panel) {
    if (state.title) state.titleTime += dt
    else if (game.ended) closing(dt)
    else {
      let left = dt * simSpeed
      while (left > 0 && !game.ended) {
        const d = Math.min(left, 1 / 60)
        game.update(d, input)
        input.dash = input.spin = false
        left -= d
      }
      if ((sayTime -= dt) < 0) {
        state.speaker = null
        put('subtitle', '')
      }
      callTime = Math.max(0, callTime - dt)
      if (game.ended && opts.reduced) result()
    }
    if (!panel) {
      time += dt
      world.draw(game, dt, time, state)
      if (inPlay()) hud(input.attack)
    }
    if (++frames > 20 && now - bench > 1100) {
      fps = (1000 * frames) / (now - bench)
      if (bench && !game.ended) world.adapt(fps)
      frames = 0
      bench = now
    }
  } else if (bench) {
    bench = frames = 0
  }
  sound.music(panel || game.ended ? -1 : state.title ? 0 : 3)
  document.body.dataset.scene = panel || (state.title ? 'menu' : 'checkout')
  requestAnimationFrame(render)
}
async function boot() {
  localize()
  world = await setup($('game'))
  reset(true)
  bind()
  if (dev)
    window.observeClash = () => ({
      time: game.time,
      panel,
      winner: game.winner,
      stats: { ...game.stats },
      fps,
      active: game.payer?.id,
      progress: game.p.pay,
      family: Math.max(...game.agents.map((person) => person.pay)),
      tables: world.room.settings.map(({ loose }) => ({
        down: loose.visible,
        tilt: Math.acos(Math.min(1, Math.max(-1, loose.children[0].matrix.elements[5]))),
        chairs: loose.children.filter((m) => m.name === 'chair' && Math.abs(m.matrix.elements[5]) < 0.55)
          .length,
      })),
      players: game.cast.map(({ id, x, z, pay, swing, stun, spin, dash, charge, spinCD, flight }) => ({
        id,
        x,
        z,
        pay,
        swing,
        stun,
        height: flight?.height || 0,
        airborne: flight?.heavy && !flight.landed,
        spin,
        dash,
        charge,
        spinCD,
      })),
      calls: world.renderer.info.render.calls,
      triangles: world.renderer.info.render.triangles,
    })
  render(performance.now())
  show('boot', false)
}
boot().catch((e) => {
  console.error(e)
  $('boot').innerHTML =
    '<p>' +
    l('無法載入餐廳，請確認瀏覽器支援 WebGL 2。', 'Could not load the restaurant. Check WebGL 2 support.') +
    '</p>'
})
