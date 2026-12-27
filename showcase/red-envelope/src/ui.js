import {
  tr,
  lang,
  language,
  phases,
  grades,
  levels,
  guide,
  verbs,
  short,
  moves,
  results,
  names,
  notices,
  promptFor,
} from './text.js'
import { distance, specials } from './fight.js'
import { opponents, validLevel } from './roster.js'
import { actions } from './input.js'
const paths = {
  home: 'M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10',
  full: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5',
  audio: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 4q7 8 0 16',
  video: 'M3 4h18v13H3ZM8 21h8M12 17v4M8 12l3-3 3 2 3-4',
  pad: 'M7 6h10q3 0 4 6l1 6q-1 4-4 1l-3-3H9l-3 3q-3 3-4-1l1-6Q4 6 7 6ZM6 11h4M8 9v4M16 12h.2M18 10h.2',
  level: 'M4 20v-5h3v5ZM11 20V9h3v11ZM18 20V4h3v16Z',
  packet: 'M5 2h14v20H5ZM5 6q7 7 14 0M9 14l3-3 3 3-3 3Z',
  arrow: 'M3 12h17M14 5l7 7-7 7',
  x: 'M5 5l14 14M19 5 5 19',
  pause: 'M8 5v14M16 5v14',
}
const icon = (name) =>
  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[name] +
  '"/></svg>'
export const $ = (id) => document.getElementById(id)
const txt = (id, t) => {
  if ($(id).textContent !== t) $(id).textContent = t
}
const label = (id, t) => {
  $(id).setAttribute('aria-label', t)
  $(id).title = t
}
const setMode = (m) => {
  document.body.dataset.mode = m
}
const prefs = 'red-envelope-options'
export class UI {
  constructor(stage, input, sound) {
    this.stage = stage
    this.input = input
    this.sound = sound
    this.options = { difficulty: 0, quality: input.touch ? 1 : 2, music: 0.65, fx: 0.87, voice: 1 }
    try {
      Object.assign(this.options, JSON.parse(localStorage.getItem(prefs)))
    } catch {}
    document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
    this.options.difficulty = validLevel(this.options.difficulty)
    this.sound.rivalVoice = opponents[this.options.difficulty].voice
    $('rival').onclick = () => this.panel('level')
    this.updateSound()
    $('lang').onclick = () => {
      language(tr('en', 'zh'))
      this.localize()
    }
    $('full').onclick = async () => {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }
    if (!document.fullscreenEnabled) $('full').hidden = true
    for (const id of ['quality', 'level', 'guide', 'audio']) $(id).onclick = () => this.panel(id)
    $('dialog').oncancel = (e) => {
      e.preventDefault()
      this.close()
    }
    $('close').onclick = () => this.close()
    $('dialog').onclick = (e) => {
      if (e.target === $('dialog')) this.close()
    }
    this.localize()
    this.clear()
  }
  save() {
    try {
      localStorage.setItem(prefs, JSON.stringify(this.options))
    } catch {}
  }
  updateSound() {
    const o = this.options
    this.sound.set(o.music, o.fx, o.voice)
  }
  localize() {
    document.documentElement.lang = tr('zh-Hant', 'en')
    const zh = lang === 'zh'
    document.title = tr('紅包攻防戰：真的不用啦！', 'RED ENVELOPE SHOWDOWN')
    label('game', document.title)
    label('home', tr('回作者首頁', 'Author homepage'))
    label('pause', tr('暫停', 'Pause'))
    label('close', tr('關閉', 'Close'))
    label('full', tr('切換全螢幕', 'Toggle fullscreen'))
    label('quality', tr('畫質設定', 'Graphics'))
    label('lang', tr('Switch to English', '切換至繁體中文'))
    txt('lang', tr('EN', '繁中'))
    txt('series', tr('RED ENVELOPE SHOWDOWN', 'LUNAR NEW YEAR  ·  TAIWAN'))
    $('logo').innerHTML = zh ? '<b>紅包</b><em>攻防戰</em>' : '<b>RED ENVELOPE</b><em>SHOWDOWN</em>'
    $('sub').innerHTML = '<span>' + tr('真的不用啦！', 'NO, REALLY, I INSIST!') + '</span>'
    $('seal').innerHTML = tr('初<br>二', '福')
    txt('rule', tr('60 秒，誰拿著紅包誰就輸！', '60 seconds. Whoever holds it last loses!'))
    $('start').querySelector('span').textContent = !this.ready
      ? tr('入座中…', 'Setting the table…')
      : tr('開始過年', 'Start showdown')
    $('guide').querySelector('span').textContent = tr('操作說明', 'Controls')
    $('level').querySelector('span').textContent = tr('難度設定', 'Difficulty')
    const level = this.options.difficulty
    const rival = $('rival')
    rival.querySelector('b').textContent = opponents[level][lang]
    rival.querySelector('small').textContent = levels()[level]
    label('rival', tr('更換對手', 'Change opponent') + ' · ' + opponents[level][lang] + ' · ' + levels()[level])
    document.body.dataset.opponent = opponents[level].role
    $('audio').querySelector('span').textContent = tr('音效設定', 'Audio')
    $('playback').querySelector('span').textContent = tr('精彩重播', 'REPLAY')
    for (let i = 0; i < 2; i++) {
      $('p' + i).querySelector('.bars').innerHTML =
        '<div class="name"><small>' +
        (i ? 'CPU' : '1P') +
        '</small><b>' +
        names(level)[i] +
        '</b><em>' +
        icon('packet') +
        tr('持有紅包', 'HOLDING') +
        '</em></div>' +
        '<div class="bar stamina"><b></b><small>' +
        tr('體力', 'STA') +
        '</small></div><div class="bar meter"><b></b><small>' +
        tr('禮貌', 'RESPECT') +
        '</small></div>'
    }
    $('keys').innerHTML = actions
      .map((a, i) => '<button data-action="' + a + '" aria-label="' + verbs()[i] + '">' + short()[i] + '</button>')
      .join('')
    this.input.bind()
    this.legend = null
  }
  panel(id) {
    const dialog = $('dialog'),
      body = $('panel')
    const o = this.options
    const title = {
      guide: tr('操作說明', 'Controls'),
      quality: tr('畫質設定', 'Graphics'),
      audio: tr('音效設定', 'Audio'),
      level: tr('選擇對手', 'Choose your rival'),
      pause: tr('喝杯茶先', 'Tea break'),
    }[id]
    dialog.dataset.panel = id
    dialog.setAttribute('aria-label', title)
    let html = '<h2>' + title + '</h2>'
    if (id === 'level') {
      html +=
        '<div class="roster">' +
        opponents
          .map(
            (o, i) =>
              '<button data-choice="' +
              i +
              '" aria-pressed="' +
              (i === this.options.difficulty) +
              '">' +
              '<img src="./portraits/' +
              o.role +
              '.jpg" alt="" width="640" height="640"/>' +
              '<div class="rank" aria-hidden="true">' +
              Array.from({ length: 4 }, (_, j) => (j <= i ? '<i class="lit"></i>' : '<i></i>')).join('') +
              '</div>' +
              '<div class="bio"><b>' +
              o[lang] +
              '</b><strong>' +
              tr(...o.level) +
              '</strong><small>' +
              tr(...o.tip) +
              '</small></div></button>',
          )
          .join('') +
        '</div>'
    } else if (id === 'guide') {
      const rival = opponents[o.difficulty][lang]
      html +=
        '<p>' +
        tr(
          '你是大舅。倒數歸零，讓' + rival + '拿著紅包！',
          'You play Uncle. Make sure ' + rival + ' holds the envelope at zero!',
        ) +
        '</p>'
      html += guide()
        .map(
          ([name, key, pad, t]) =>
            '<section><b>' + name + '</b><kbd>' + key + '</kbd><kbd>' + pad + '</kbd><p>' + t + '</p></section>',
        )
        .join('')
    } else if (id === 'audio') {
      html += ['music', 'fx', 'voice']
        .map(
          (key, i) =>
            '<label>' +
            tr(['配樂', '環境與音效', '角色語音'], ['Music', 'Effects', 'Voices'])[i] +
            '<input type="range" min="0" max="100" value="' +
            Math.round(o[key] * 100) +
            '" data-volume="' +
            key +
            '"><output>' +
            Math.round(o[key] * 100) +
            '</output></label>',
        )
        .join('')
      html += '<button data-test>' + tr('試聽', 'Preview') + '</button>'
    } else if (id === 'pause') {
      html += '<button data-resume class="resume">' + tr('繼續攻防', 'Resume') + '</button>'
      for (const [key, name] of [
        ['guide', tr('操作說明', 'Controls')],
        ['audio', tr('音效設定', 'Audio')],
        ['quality', tr('畫質設定', 'Graphics')],
      ])
        html += '<button data-sub="' + key + '">' + name + '</button>'
      html += '<button data-exit>' + tr('離開對局', 'Leave match') + '</button>'
    } else {
      const detail = tr(
        ['降低解析度，關閉即時陰影。', '平衡解析度與動態陰影。', '精細陰影、景深與環境遮蔽。'],
        [
          'Reduced resolution, no dynamic shadows.',
          'Balanced rendering and shadows.',
          'Fine shadows, depth of field and ambient occlusion.',
        ],
      )
      html += grades()
        .map(
          (name, i) =>
            '<button data-choice="' +
            i +
            '" aria-pressed="' +
            (i === o.quality) +
            '">' +
            name +
            '<small>' +
            detail[i] +
            '</small></button>',
        )
        .join('')
    }
    body.innerHTML = html
    body.scrollTop = 0
    if (!dialog.open) dialog.showModal()
    if (id === 'level') body.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
    body.querySelectorAll('input').forEach(
      (input) =>
        (input.oninput = () => {
          o[input.dataset.volume] = Number(input.value) / 100
          input.nextElementSibling.textContent = input.value
          this.updateSound()
          this.save()
        }),
    )
    body.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          const d = b.dataset
          if ('sub' in d) {
            this.panel(d.sub)
            return
          }
          if ('test' in d) {
            this.sound.preview()
            return
          }
          if ('exit' in d) {
            dialog.close()
            this.exit()
            return
          }
          if ('choice' in d) {
            if (id === 'level') {
              const level = Number(d.choice)
              this.stage.setOpponent(level)
              o.difficulty = level
              this.sound.rivalVoice = opponents[level].voice
              this.localize()
            } else {
              o.quality = Number(d.choice)
              this.stage.quality(o.quality)
            }
            this.save()
          }
          this.close()
        }),
    )
  }
  close() {
    this.sound.endPreview()
    if (this.input.mode() === 'pause' && $('dialog').dataset.panel !== 'pause') {
      this.panel('pause')
      return
    }
    $('dialog').close()
    if (this.input.mode() === 'pause') this.resume()
  }
  clear() {
    for (const key of ['caption', 'hint', 'charge', 'call', 'move', 'tug']) txt(key, '')
    this.lastMove = ''
    this.captionTime = this.callTime = 0
    this.voice = -1
    document.body.classList.remove('cut', 'final', 'urgent')
    $('cinema').classList.remove('on')
    $('tug').hidden = true
  }
  call(text, duration = 0.72) {
    txt('call', text)
    this.callTime = duration
    $('call')
      .getAnimations()
      .forEach((a) => a.cancel())
    $('call').animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.6) rotate(-9deg)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1) rotate(-5deg)', opacity: 1 },
      ],
      { duration: 160 },
    )
  }
  say(type, id) {
    const line = this.sound.speak(type, id, lang)
    if (!line) return
    this.voice = ['crowd', 'table'].includes(type) ? 2 : id
    this.captionTime = Math.max(1.5, (this.sound.duration || 1.75) + 0.19)
    txt('caption', names(this.options.difficulty)[this.voice] + tr('　', '   ') + line)
  }
  event(e) {
    let { type, id, combo } = e
    if (type === 'end' || type === 'phase') return
    this.sound.play(type, id)
    this.say(type, id)
    if (type === 'hit' && id === 1) type = 'take'
    let message = notices()[type]
    if (e.broken) message = notices().broken
    if (combo >= 2) message = (combo > 5 ? tr('極度客氣！', 'TOO POLITE!') : tr('客氣', 'POLITE')) + ' × ' + combo
    if (id === 1 && ['miss', 'tired'].includes(type)) return
    if (message) this.call(message, type === 'parry' ? 1 : 0.77)
  }
  hud(f, dt) {
    if ((this.captionTime -= dt) <= 0) {
      this.voice = -1
      txt('caption', '')
    }
    if ((this.callTime -= dt) <= 0) txt('call', '')
    const [a, b] = f.p
    const remain = Math.ceil(60 - f.t)
    txt('timer', String(remain).padStart(2, '0'))
    txt('phase', phases()[f.phase])
    document.body.classList.toggle('final', f.phase === 3)
    f.p.forEach((p, i) => {
      const el = $('p' + i)
      el.classList.toggle('has', f.owner === i)
      el.classList.toggle('full', p.meter === 100)
      el.style.setProperty('--sta', p.stamina + '%')
      el.style.setProperty('--meter', p.meter + '%')
    })
    const action = f.p.find((p) => specials.includes(p.action))
    const which = action?.action || ''
    $('cinema').classList.toggle('on', !!action)
    if (which !== this.lastMove) {
      this.lastMove = which
      txt('move', moves()[which] || '')
    }
    const charging = a.action === 'charge',
      pad = this.input.device === 'pad'
    const d = distance(a, b)
    let hint = ''
    const rival = f.opponent[lang]
    if (f.t < 3.15)
      hint = tr('你是大舅　・　把紅包塞給' + rival, 'YOU ARE UNCLE  ·  GIVE IT TO ' + rival.toUpperCase())
    else if (f.phase === 3) hint = f.owner === 1 ? tr('守住！', 'HOLD OUT!') : tr('快塞出去！', 'GIVE IT AWAY!')
    else if (d > 1.8 && f.owner === 0) hint = tr('靠近' + rival + '，再出手', 'Get closer to ' + rival)
    else if (b.action === 'charge' && b.age > 0.22)
      hint = tr(rival + '蓄力中，快閃！', rival + ' is charging. Dodge!')
    txt('hint', f.tug || action ? '' : hint)
    txt(
      'charge',
      !charging ? '' : a.age >= 0.42 && a.stamina >= 28 ? tr('放開破防！', 'RELEASE!') : tr('蓄力…', 'CHARGING…'),
    )
    $('tug').hidden = !f.tug
    if (f.tug) $('tug').innerHTML = promptFor(f.tug)
    document.body.classList.toggle('urgent', !!f.tug)
    const keys = pad
      ? ['X / □', 'LT', 'A / ×', 'B / ○', 'Y / △', 'RB']
      : tr(['左鍵', '右鍵', 'Space', 'Q', 'E', 'R'], ['LMB', 'RMB', 'Space', 'Q', 'E', 'R'])
    const legend = keys.join() + Math.ceil(a.cool) + Math.floor(a.meter) + this.input.touch
    if (legend !== this.legend) {
      this.legend = legend
      $('moves').innerHTML = verbs()
        .map(
          (name, i) =>
            '<span class="' +
            (i === 5 && a.meter === 100 ? 'ready' : '') +
            '"><kbd>' +
            keys[i] +
            '</kbd>' +
            name +
            (i === 4 && a.cool ? ' ' + Math.ceil(a.cool) + 's' : i === 5 ? ' ' + Math.floor(a.meter) + '%' : '') +
            '</span>',
        )
        .join('')
      const buttons = this.input.buttons
      buttons.special.textContent = a.cool ? Math.ceil(a.cool) : short()[4]
      buttons.ultimate.classList.toggle('lit', a.meter === 100)
    }
  }
  mode(value) {
    setMode(value)
  }
  result(f) {
    const a = f.p[0],
      won = f.owner === 1
    const stats = [a.passes, a.blocks, a.parries, a.combo]
    const labels = tr(['塞出', '格擋', '完美推辭', '最高連擊'], ['Gifts', 'Blocks', 'Parries', 'Best chain'])
    $('finish').innerHTML =
      '<div><small>' +
      f.opponent[lang] +
      ' · ' +
      levels()[f.level] +
      '　 /　' +
      (won ? 'VICTORY' : 'DEFEAT') +
      '</small><h2>' +
      results()[f.owner] +
      '</h2>' +
      '<p>' +
      tr(
        won ? '阿嬤說，明年不准再動她的茶几。' : '阿嬤說，沒關係，明年還有機會。',
        won ? 'Grandma says to leave the tea table alone next year.' : 'Grandma says there’s always next year.',
      ) +
      '</p>' +
      '<section>' +
      stats.map((n, i) => '<span><b>' + n + '</b>' + labels[i] + '</span>').join('') +
      '</section>' +
      '<button id="again" class="primary">' +
      tr('再來一包', 'Rematch') +
      '</button><button id="leave">' +
      tr('回主畫面', 'Title screen') +
      '</button></div>'
    $('again').onclick = this.start
    $('leave').onclick = this.exit
  }
}
