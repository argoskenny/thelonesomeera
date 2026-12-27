import { Stage } from './stage.js'
import { inBetween } from './motion.js'
import { Fight, distance, seeded } from './fight.js'
import { Sound } from './sound.js'
import { Input } from './input.js'
import { FX, brushes } from './fx.js'
import { UI, $ } from './ui.js'
import { tr, phases, lang } from './text.js'

const qa = new URLSearchParams(location.search).has('qa')
const stage = new Stage(),
  sound = new Sound()
let mode = 'title',
  f,
  stamp,
  acc = 0,
  time = 0,
  stepAt,
  chatAt,
  number
let freeze, reel, replayTime, replayIndex, replayClock, frames, lastHighlight, impact
const input = new Input($('game'), () => mode, pause, accept)
brushes()
const fx = new FX($('effects'))
const ui = new UI(stage, input, sound)
const counts = {}
const setMode = (value) => {
  mode = value
  ui.mode(value)
  input.reset()
}
const h = 1 / 120
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function scene() {
  setMode('title')
  f = new Fight(ui.options.difficulty)
  f.p[0].x = -0.53
  f.p[1].x = 0.53
  stage.reset()
  ui.clear()
  fx.reset()
  sound.stop()
  time = 0
}
function start() {
  if (!ui.ready) return
  document.activeElement?.blur()
  sound.reset()
  f = new Fight(
    ui.options.difficulty,
    qa ? seeded(Number(new URLSearchParams(location.search).get('seed') || 34)) : Math.random,
  )
  setMode('fight')
  stage.reset()
  fx.reset()
  ui.clear()
  stage.snap = false
  for (const k in counts) delete counts[k]
  stepAt = [0, 0]
  chatAt = 4
  number = 60
  time = acc = 0
  frames = []
  lastHighlight = null
  impact = null
  sound.play('start', 0)
  ui.say('start', 0)
  ui.call(tr('新年快樂！', 'HAPPY NEW YEAR!'), 1.18)
  stamp = performance.now()
}
function pause() {
  if ($('dialog').open) {
    ui.close()
    return
  }
  if (mode !== 'fight') return
  setMode('pause')
  sound.pause(true)
  ui.panel('pause')
}
function resume() {
  setMode('fight')
  sound.pause(false)
  stamp = performance.now()
}
function accept() {
  if ($('dialog').open) {
    ui.close()
    return
  }
  if (['title', 'result'].includes(mode)) start()
  else if (mode === 'replay') finish()
}
ui.resume = resume
ui.exit = scene
ui.start = start
$('start').onclick = start
$('pause').onclick = pause
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'fight') pause()
})
const snapshot = () => ({
  p: f.p.map((a) => ({ ...a })),
  t: f.t,
  phase: f.phase,
  owner: f.owner,
  tug: !!f.tug,
  slow: f.slow,
  clock: time,
  props: stage.props.capture(),
  voice: ui.voice,
  mouth: f.mouth,
  react: stage.reaction,
  impact,
})
function remember() {
  if (frames.length && f.t - frames.at(-1).t < 1 / 48 && !impact && !f.done) return
  frames.push(snapshot())
  impact = null
  // Keep the most recent exchange, even when both relatives spend the final seconds running away.
  if (frames.length > 210) frames.shift()
  if (f.hitTime > 0 && f.hitTime >= f.t - 0.68) {
    lastHighlight = frames.filter((v) => v.t >= f.hitTime - 1.36)
  }
}
function freezeMatch() {
  sound.stop()
  setMode('freeze')
  ui.clear()
  freeze = 0.62
  ui.call(tr('時間到！', 'TIME!'), 0.62)
  reel = lastHighlight?.length > 14 ? lastHighlight : frames.slice(-74)
}
function replay(dt) {
  replayTime += dt * 0.61
  if (replayTime > reel.at(-1).t) {
    finish()
    return
  }
  let cue
  while (reel[replayIndex + 1]?.t <= replayTime) {
    const key = reel[++replayIndex]
    if (key.impact) cue = key.impact
  }
  const frame = inBetween(reel[replayIndex], reel[replayIndex + 1], replayTime)
  const motionDt = frame.clock - replayClock
  replayClock = frame.clock
  stage.props.restore(frame.props)
  stage.reaction = frame.react
  stage.draw(frame, frame.clock, motionDt, false, true, frame.voice)
  if (cue) {
    sound.play(cue.type, cue.id)
    fx.burst(...stage.screen(stage.packet.position), 1.35, cue.type === 'parry')
  }
  fx.draw(stage, frame, mode, frame.clock, dt * 0.61)
}
function finish() {
  setMode('result')
  fx.reset()
  ui.clear()
  stage.props.restore(frames.at(-1).props)
  stage.snap = true
  f.p.forEach((a, i) => {
    a.action = f.owner !== i ? 'win' : 'lose'
    a.vx = a.vz = 0
  })
  f.tug = null
  f.slow = 0
  const result = f.owner ? 'win' : 'lose'
  sound.play(result, 0)
  ui.say(result, 0)
  ui.result(f)
}
function event(e) {
  counts[e.type] = (counts[e.type] || 0) + 1
  stage.event(e, f)
  if (e.type === 'phase') {
    ui.call(phases()[e.id] + tr('階段', '!'), 1.14)
    ui.say('crowd', 2)
    return
  }
  ui.event(e)
  if (['hit', 'block', 'parry', 'push', 'evade', 'tugWin', 'pull', 'awkward'].includes(e.type)) {
    impact = e
    const point = stage.packet.position
    fx.burst(
      ...stage.screen(point),
      e.type === 'parry' ? 1.62 : e.type === 'hit' || e.type === 'tugWin' ? 1.12 : 0.65,
      ['parry', 'block'].includes(e.type),
    )
  }
}
function battle(dt) {
  acc += dt
  while (acc >= h && !f.done) {
    f.step(h, input.read())
    acc -= h
    const step = f.slow > 0 ? h * 0.3 : h
    time += step
    if (stage.props.step(step, f.p)) f.emit('chair', 0)
    for (const e of f.events) event(e)
    f.events.length = 0
  }
  f.p.forEach((p, i) => {
    if (Math.hypot(p.vx, p.vz) > 0.9 && f.t >= stepAt[i]) {
      sound.play('step', i)
      stepAt[i] = f.t + 0.29 - f.phase * 0.032
    }
  })
  if (f.t >= chatAt) {
    const chase = distance(...f.p) > 2
    ui.say(chase ? 'chase' : 'crowd', chase ? f.owner : 2)
    chatAt = f.t + 5 + Math.random() * 3
  }
  const remain = Math.ceil(60 - f.t)
  if (remain !== number && remain <= 5 && remain > 0) {
    sound.play('tick', 0)
    ui.call(String(remain), 0.57)
  }
  number = remain
  sound.update(f.t)
  ui.hud(f, dt)
  f.mouth = sound.mouth(ui.voice)
  stage.draw(f, time, f.slow ? dt * 0.3 : dt, false, false, ui.voice)
  fx.draw(stage, f, mode, time, dt)
  remember()
  if (f.done) freezeMatch()
}
function run(now) {
  const dt = Math.max(0, Math.min(0.15, (now - stamp) / 1000))
  stamp = now
  input.poll()
  stage.reducedMotion = reduced.matches
  if (mode === 'fight') battle(dt)
  else if (mode === 'freeze') {
    freeze -= dt
    if (freeze <= 0) {
      setMode('replay')
      ui.clear()
      fx.reset()
      replayTime = reel[0].t
      replayIndex = -1
      replayClock = reel[0].clock
      stage.snap = true
      impact = null
    }
  } else if (mode === 'replay') replay(dt)
  else if (mode === 'title' || mode === 'result') {
    time += dt
    f.mouth = mode === 'title' ? null : sound.mouth(ui.voice)
    stage.draw(f, time, dt, mode === 'title', false, ui.voice)
    fx.draw(stage, f, mode, time, dt)
    if (mode === 'result' && (ui.captionTime -= dt) < 0) {
      ui.voice = -1
      $('caption').textContent = ''
    }
  }
  requestAnimationFrame(run)
}
async function boot() {
  await stage.init($('game'), ui.options.quality, ui.options.difficulty)
  window.addEventListener('resize', () => {
    stage.resize()
    fx.resize()
  })
  scene()
  stage.draw(f, 0, 0, true)
  ui.ready = true
  ui.localize()
  $('start').disabled = $('level').disabled = $('rival').disabled = false
  if (qa)
    window.redQA = {
      state: () => ({
        mode,
        lang,
        device: input.device,
        t: f.t,
        phase: f.phase,
        p: f.p,
        owner: f.owner,
        stats: counts,
        tug: f.tug,
        draw: stage.renderer.info.render,
        props: stage.props.list.filter((o) => o.flying).length,
        packet: stage.packet.position.toArray(),
        palms: stage.cast.slice(0, 2).map((a) => a.primary.toArray()),
        grade: ui.options.quality,
        opponent: stage.cast[1].root.name,
        difficulty: mode === 'title' ? ui.options.difficulty : f.level,
        voiceProfile: sound.rivalVoice,
        speaking: sound.voice?.actor,
        mouth: f.mouth,
        sound: Object.keys(sound.buffers || {}),
        audio: sound.ctx?.state,
        size: [stage.renderer.domElement.width, stage.renderer.domElement.height],
      }),
    }
  stamp = performance.now()
  requestAnimationFrame(run)
}
boot().catch((err) => {
  console.error(err)
  $('start').querySelector('span').textContent = tr('重試', 'Retry')
  $('start').disabled = false
  $('start').onclick = () => location.reload()
  $('rule').textContent = tr(
    '無法載入場景。請確認 WebGL 2 和硬體加速已開啟。',
    'Could not load the scene. Check WebGL 2 and hardware acceleration.',
  )
})
