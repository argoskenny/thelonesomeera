import { Vector3, MathUtils } from 'three'
import { contracts, pitch, yard } from './street-layout.js'
import { initialQuality, saveQuality } from './quality.js'
import { createWorld } from './world.js'
import { tools, stepSize, compensation } from './physics.js'
import { SiteAudio } from './audio.js'
import { sticker } from './reactions.js'
import { language, t } from './language.js'

const $ = id => document.getElementById(id)
const canvas = $('view')
const audio = new SiteAudio()
const toolButtons = [...document.querySelectorAll('[data-tool]')]
const keys = new Set()
const touch = matchMedia('(pointer: coarse)').matches
let lowQuality = initialQuality(touch || navigator.userAgentData?.mobile === true ||
  (navigator.maxTouchPoints > 0 && Math.min(screen.width,screen.height) < 768))
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const cash = n => (n < 0 ? '−NT$ ' : 'NT$ ') + Math.round(Math.abs(n)).toLocaleString('en-US')
const timeLimit = 6 * 60
const pct = () => Math.floor(100 * world.site.count / world.site.goal)
const player = { position: new Vector3(), tool: 2, yaw: 0, pitch: 0, third: true, speed: 0, phase: 0 }
let mode = 'title', timed = false, world, prepared, muted = false, slow
let elapsed, total, chain, best, anger, warned, lastBreak, lastShake, bonus, completeAt
let losses, rage, complaint, directUntil, penaltyUntil, penaltyBatch, holdUntil
let implement, lastContact
let target, swing, low, accumulator, held, tap, looking, dx, dy, stickId, shake, message, until
let last = 0, sample = 0, frames = 0, fps = 0, requested = false

function show(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text
}

function prompt(key, duration = 2.2) {
  message = key
  until = elapsed + duration
}

function label(part) {
  return part.street && part.kind === 'sign' ? 'roadSign' : part.kind
}

function event(type, part, point, energy) {
  const time = world.site.time
  audio.event(type,part,point,energy,player.tool,time)
  if (type === 'hit') {
    if ((part.street || (part.kind === 'sign' && part.offsite)) && !part.loose) {
      directUntil = time + 2.25
      complaint = label(part) + 'Complaint'
    } else directUntil = 0
    if (['goal', 'hint', 'touchTip'].includes(message)) until = 0
    shake = Math.min(1.3, 0.2 + energy / 370)
    anger = Math.min(100, anger + 3 + energy / 45)
  }
  if (type === 'blast') shake = Math.max(shake, 1.2)
  if (type === 'land') {
    if (time - lastShake > 0.25) {
      lastShake = time
      shake = Math.max(shake, Math.min(0.42, energy / 14000))
    }
    return
  }
  if (part.offsite && (type === 'crack' || type === 'break')) {
    const price = compensation(part)
    if (!price) return
    total -= price
    losses += price
    penaltyBatch = (elapsed < penaltyUntil ? penaltyBatch : 0) + price
    penaltyUntil = elapsed + 3.4
    rage = Math.min(100, rage + 8 + price/900)
    anger = Math.min(100, anger + 4)
    // Keep the punchline readable through a shower of secondary impacts.
    // Direct strikes above always take precedence.
    if (time >= directUntil) {
      let next
      if (part.street || part.kind === 'sign') next = label(part) + 'Complaint'
      else {
        const gone = world.site.structures[part.building].every(f =>
          (f.slabs.length ? f.slabs : f.fittings).every(s => s.loose))
        next = gone ? 'gone' : penaltyBatch >= 180000 ? 'bill' : penaltyBatch >= 65000 ? 'soup' : 'wrong'
      }
      if (elapsed >= holdUntil || next === 'gone' || (next === 'bill' && complaint !== 'gone')) {
        if (next !== complaint) holdUntil = elapsed + 1.15
        complaint = next
      }
    }
    chain = 0
    return
  }
  if (type !== 'break' || part.offsite) return
  chain = time - lastBreak < 1.7 ? chain + 1 : 1
  bonus = Math.min(2, (chain - 1) * 0.04)
  total += part.value * (1 + bonus)
  best = Math.max(best, chain)
  lastBreak = time
  if (chain === 5 || chain % 32 === 0) {
    shake = Math.max(shake, 0.54)
  }
  anger = Math.min(100, anger + 0.34)
  if (anger > 80 && warned < 2) {
    prompt('noiseHigh')
    warned = 2
  } else if (anger > 42 && !warned) {
    prompt('almost')
    warned = 1
  }
  if (world.site.count === world.site.goal) completeAt = time + 4
}

function clearInput() {
  keys.clear()
  held = tap = false
  looking = stickId = null
  dx = dy = 0
  $('stick').firstElementChild.style.transform = ''
}

function setMode(next) {
  mode = next
  const dialog = ['pause', 'help', 'done', 'win', 'lost'].includes(mode)
  document.body.dataset.screen = dialog ? 'panel' : next
  $('hud').hidden = mode !== 'play'
  $('title').hidden = !['title', 'help', 'loading'].includes(next)
  $('panel').hidden = !dialog
  $('pause').hidden = mode !== 'play'
  if (mode !== 'play') {
    if (document.pointerLockElement) document.exitPointerLock()
    clearInput()
    audio.pause(true)
  } else {
    canvas.focus()
    audio.start()
    audio.pause(false)
    last = performance.now()
    sample = last
    frames = 0
  }
  if (dialog) {
    panel()
    $('resume').focus()
  }
}

function panel() {
  const guide = mode === 'help' || mode === 'pause'
  const help = mode === 'help'
  const lines = touch
    ? [['move', t('walk')], ['look', t('swipe')], ['attack', t('button')], ['use', t('select')], ['slow', t('tilt')]]
    : [['move', 'W A S D · Shift'], ['look', t('mouse')], ['attack', t('fire')], ['use', '1 – 4'],
      ['view', 'V'], ['slow', 'F'], ['cleanup', 'C'], ['pause', 'Esc / P']]
  show('heading', t(mode))
  const result = mode === 'lost' ? 'gone' : losses ? 'debts' : 'finish'
  sticker($('outcome'), guide ? '' : result)
  $('guide').innerHTML = guide ? lines.map(([key, name]) => '<div>' + t(key) + '<b>' + name + '</b></div>').join('') : ''
  $('pauseQuality').hidden = !guide
  $('menu').hidden = help
  $('restart').hidden = !['pause', 'done'].includes(mode)
  show('resume', t(help ? 'close' : guide ? 'resume' : mode === 'done' ? 'overtime' : 'restart'))
  if (guide) {
    show('report', t('rules') + '\n' + t('goal'))
  } else {
    const record = 'demolition-best-' + (timed ? 'trial' : 'free')
    let high = Math.round(total)
    try {
      high = Math.max(high, Number(localStorage.getItem(record)) || 0)
      localStorage.setItem(record, String(high))
    } catch { /* Private tabs can finish without saving. */ }
    show('report', [
      mode === 'done' ? t(losses ? 'debts' : 'finish') : t('goal'),
      t('demo') + '　' + pct() + '%',
      t('gross') + '　' + cash(total+losses),
      t('fine') + '　' + cash(-losses),
      t('cost') + '　' + cash(total),
      t('best') + '　×' + best,
      t('personal') + '　' + cash(high),
      timed ? t('left') + '　' + Math.max(0, timeLimit - elapsed).toFixed(1) + t('sec') : ''
    ].join('\n'))
  }
}
function translate(toggle) {
  language(toggle)
  const label = t(muted ? 'muted' : 'sound')
  $('sound').title = label
  $('sound').setAttribute('aria-label', label)
  if (!$('panel').hidden) panel()
}

function equip(i) {
  if (player.tool !== i) {
    if ((i >= 2) !== (player.tool >= 2)) player.third = i >= 2
    player.tool = i
    held = tap = false
    player.phase = 0
    swing = null
    if (i >= 2) world.board(player.position)
  }
  for (const [index, el] of toolButtons.entries()) {
    el.classList.toggle('selected', index === i)
    el.setAttribute('aria-pressed', index === i)
  }
}

function toggleSlow() {
  slow = !slow
  $('slow').classList.toggle('selected', slow)
  $('slow').setAttribute('aria-pressed', slow)
}
function perspective() {
  player.third = !player.third
  prompt(player.third ? 'follow' : 'front', 1.15)
}
function reset() {
  world.reset()
  audio.reset()
  nextPlan = 0
  clearInput()
  Object.assign(player, { tool: 2, third: true, speed: 0, phase: 0, yaw: 0.558, pitch: 0.21 })
  // Leave room for the third-person camera inside the south fence.
  player.position.set(7.21, 0, 7.73)
  equip(2)
  swing = implement = lastContact = null
  shake = accumulator = elapsed = total = chain = best = bonus = anger = warned = 0
  losses = rage = directUntil = penaltyUntil = penaltyBatch = holdUntil = 0
  complaint = ''
  $('message').hidden = true
  lastBreak = lastShake = -5
  completeAt = Infinity
  low = false
  slow = true
  toggleSlow()
  prompt(timed ? 'goal' : touch ? 'touchTip' : 'hint', timed ? 5 : 3)
}
async function start(trial) {
  if (requested) return
  requested = true
  timed = trial
  // The reaction sheet is used only by the in-game HUD.
  const sheet = new Image()
  sheet.src = import.meta.env.BASE_URL + 'reactions.webp'
  audio.start()
  if (!world) {
    setMode('loading')
    $(trial ? 'challenge' : 'free').querySelector('span').textContent = t('loading')
  }
  try {
    await prepared
    if (!world) throw new Error('WebGL unavailable')
    translate(false)
    reset()
    setMode('play')
  } catch (error) {
    console.error(error)
    setMode('title')
    show('help', t('error'))
  } finally {
    requested = false
  }
}

function move(dt) {
  const down = key => Number(keys.has('Key' + key))
  const x = down('D') - down('A') + dx
  const z = down('S') - down('W') + dy
  const speed = (player.tool >= 2 ? 3.7 : 4.8) * (keys.has('ShiftLeft') ? 1.64 : 1)
  const length = Math.hypot(x, z)
  const k = speed * dt / Math.max(1, length)
  const distance = length ? world.move(player, x*k, z*k) : 0
  player.speed = dt ? (z > 0 ? -distance : distance)/dt : 0
  player.yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.4
  player.pitch = MathUtils.clamp(player.pitch + (Number(keys.has('ArrowUp')) -
    Number(keys.has('ArrowDown'))) * dt, -1.23, 1.32)
}

function operate(dt) {
  target = world.aim(player)
  if ((held || tap || keys.has('Space')) && !swing) {
    tap = false
    swing = { ...target, struck: false }
    if (player.tool >= 2) audio.swing(player.tool,player.position)
    player.phase = 0
  }
  if (!swing) return
  const tool = player.tool
  player.phase += dt / tools[tool].duration
}
function contact() {
  if (!swing) return
  const tool = player.tool
  if (tool === 0 && player.phase >= .4 && !swing.swished) {
    audio.swing(tool,player.position)
    swing.swished = true
  }
  if (player.phase >= 0.62 && !swing.struck) {
    swing.struck = true
    const { hit, inRange, dir } = swing
    if (implement) {
      lastContact = hit?.part && inRange && !hit.part.hidden ? {
        kind: hit.part.kind, distance: hit.point.distanceTo(implement.centre),
        point: hit.point.toArray(), centre: implement.centre.toArray(), address: hit.part.building
      } : null
    }
    if (!hit || !inRange) prompt(hit?.part ? 'closer' : 'aim', 1)
    else if (!hit.part) {
      prompt('aim')
      if (hit.point.y > 0.1) anger = Math.min(100, anger + 12)
    } else if (!hit.part.hidden) {
      world.site.strike(tool, hit, dir)
    }
  }
  if (player.phase >= 1) {
    player.phase = 0
    swing = null
  }
}

// North stays up. Plot the actual fence panels so breaches and the eight
// entrances stay visible even from the opposite side of the block.
const plan = $('plan').getContext('2d')
let panels, nextPlan
function drawPlan(site) {
  panels ??= site.parts.filter(p=>p.kind==='fence')
  const middle = (yard.south+yard.north)/2
  const px = player.position.x, pz = player.position.z-middle
  const scale = Math.min(3,130/Math.abs(px),124/Math.abs(pz))
  plan.resetTransform()
  plan.clearRect(0,0,288,276)
  plan.translate(144,138)
  plan.scale(scale,scale)
  plan.translate(0,-middle)
  plan.fillStyle = '#26353a'
  plan.fillRect(yard.west,yard.north,yard.east-yard.west,yard.south-yard.north)
  plan.fillStyle = '#9cd5cd'
  for (const p of panels) {
    if (p.loose) continue
    const w = Math.max(1.55,p.w), d = Math.max(1.55,p.d)
    plan.fillRect(p.x-w/2,p.z-d/2,w,d)
  }
  for (const [i,b] of contracts.entries()) {
    const remaining = 1-site.fallen[i]/site.totals[i]
    const w = pitch.x-1, h = pitch.z-1
    plan.fillStyle = '#536169'
    plan.fillRect(b.x-w/2,b.centerZ-h/2,w,h)
    plan.fillStyle = '#ffc32f'
    plan.fillRect(b.x-w/2,b.centerZ+h/2,w,-h*remaining)
  }
  plan.translate(px,player.position.z)
  plan.rotate(-player.yaw)
  plan.scale(3/scale,3/scale)
  plan.beginPath()
  plan.moveTo(0,-5.6)
  plan.lineTo(4,4.2)
  plan.lineTo(0,2.6)
  plan.lineTo(-4,4.2)
  plan.closePath()
  plan.strokeStyle = '#071012'
  plan.lineWidth = 1.7
  plan.stroke()
  plan.fillStyle = '#fff'
  plan.fill()
}

const bearings = ['↑','↗','→','↘','↓','↙','←','↖']
function worksiteProgress(site) {
  let closest = Infinity, complete = 0, angle = 0
  for (const [address,building] of contracts.entries()) {
    if (site.fallen[address] === site.totals[address]) {
      complete++
      continue
    }
    const dx = building.x-player.position.x
    const dz = building.centerZ-player.position.z
    const distance = Math.hypot(dx,dz)
    if (distance < closest) {
      closest = distance
      angle = player.yaw + Math.atan2(dx,-dz)
    }
  }
  show('completed',t('completed').replace('#',complete+' / '+contracts.length))
  const direction = bearings[(Math.round(4*angle/Math.PI)%8+8)%8]
  show('bearing',complete<contracts.length && closest>23 ? direction+'　'+t('next')+' · '+Math.round(closest)+' m' : '')
}

function feedback() {
  const scold = penaltyUntil > elapsed
  const key = scold ? complaint : until > elapsed ? message : ''
  const box = $('message')
  box.hidden = !key
  if (!key) return
  const furious = scold && rage > 60
  const illustrated = scold || key === 'almost' || key === 'noiseHigh'
  box.classList.toggle('comic',illustrated)
  box.classList.toggle('risk',scold)
  box.classList.toggle('furious',furious)
  sticker($('portrait'),illustrated ? key : '')
  sticker($('outburst'),furious ? 'furious' : '')
  $('speaker').hidden = !illustrated
  show('voice',illustrated ? t(scold ? (furious ? 'furious' : 'boss') : 'protest') : '')
  show('charge',scold ? '−' + cash(penaltyBatch) : '')
  show('quip',t(key))
}

function hud() {
  const { site } = world
  const cleanup = $('cleanup')
  const disabled = !site.canClear
  if (cleanup.disabled !== disabled) cleanup.disabled = disabled
  if (site.clearing.length) {
    cleanup.classList.add('selected')
    cleanup.style.setProperty('--progress',site.cleanupProgress)
  } else if (cleanup.classList.contains('selected')) {
    cleanup.classList.remove('selected')
    cleanup.style.removeProperty('--progress')
  }
  worksiteProgress(site)
  if (!lowQuality || elapsed >= nextPlan) {
    drawPlan(site)
    nextPlan = elapsed + .1
  }
  show('mode', t(timed ? 'demo' : 'demolition'))
  show('percent', (site.count && !pct() ? (100 * site.count / site.goal).toFixed(1) : pct()) + '%')
  $('progress').style.width = pct() + '%'
  show('cost', cash(total))
  $('cost').classList.toggle('loss', total < 0)
  $('bill').hidden = !losses
  show('fine', '−' + cash(losses))
  $('meter').style.clipPath = 'inset(0 ' + (100 - Math.max(5, anger)) + '% 0 0)'
  const seconds = Math.ceil(Math.max(0, timeLimit - elapsed))
  show('clock', timed ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : '')
  const combo = site.time - lastBreak < 1.7 && chain >= 2
  show('combo', combo ? t('streak') + ' ×' + chain + '　+' + Math.round(bonus * 100) + '%' : '')
  const { hit, distance, inRange } = target
  const p = hit?.part
  $('reticle').classList.toggle('ready', !!p && inRange)
  const wrong = Boolean(p?.offsite && !p.loose)
  $('reticle').classList.toggle('risk', wrong)
  $('target').classList.toggle('risk', wrong)
  const rubble = p?.fragment || (p?.loose && !p.street && p.kind !== 'sign')
  const name = p?.kind === 'tree' ? (hit.limb || p.branch ? 'branch' : p.root ? 'stump' : p.fragment ? 'log' : 'tree') :
    rubble ? 'rubble' : p && label(p)
  show('target', p ? (wrong ? t(p.street ? 'streetRisk' : 'caution') + ' · ' : '') + t(name) + ' · ' + distance.toFixed(1) + ' m' +
    (!inRange ? ' · ' + t('closer') : !p.loose && p.hp < p.max ? ' · ' + Math.ceil(p.hp / p.max * 100) + '%' : '') : '')
  show('tip', t('tip'))
  feedback()
  $('combo').classList.toggle('cheer',combo && chain >= 5 && $('message').hidden)
  if (!low && pct() > 25 && site.time - lastBreak > 6) {
    low = true
    prompt('flank', 3)
  }
}

function frame(now) {
  requestAnimationFrame(frame)
  if (mode !== 'play') return
  const real = Math.max(0, (now - last) / 1000)
  last = now
  const dt = Math.min(real, 0.085) * (slow ? 0.22 : 1)
  elapsed += real
  rage = Math.max(0, rage - dt * 3)
  anger = Math.max(0, anger - dt * 1.9)
  shake *= Math.exp(-dt * 6)
  world.site.advanceCleanup(Math.min(real,.1))
  move(dt)
  operate(dt)
  implement = world.pose(player, swing?.target ?? target.target, dt, reduced ? 0 : shake)
  contact()
  accumulator += dt
  while (accumulator >= stepSize) {
    world.site.placeDriver(player.position, player.tool >= 2)
    const sweeping = player.phase > .16 && player.phase < .94
    world.site.sweep(player.tool, sweeping ? implement?.centre : null, swing?.hit?.part)
    world.lines.step(implement, world.site)
    world.site.step()
    accumulator -= stepSize
  }
  audio.update(world.camera,player,slow)
  world.draw(dt)
  hud()
  frames++
  if (now - sample >= 1400) {
    fps = Math.round(1000 * frames / (now - sample))
    sample = now
    frames = 0
    world.adjust(fps)
  }
  if (timed && (elapsed >= timeLimit || pct() >= 90)) setMode(pct() >= 90 ? 'win' : 'lost')
  else if (!timed && world.site.time >= completeAt) setMode('done')
}

function look(x, y) {
  const gain = touch ? 3.45 / Math.max(innerHeight, innerWidth) : 0.00255
  player.yaw -= x * gain
  player.pitch = MathUtils.clamp(player.pitch - y * gain, -1.23, 1.32)
}
canvas.onpointerdown = e => {
  if (mode !== 'play') return
  if (e.pointerType === 'mouse' && e.button === 0) {
    held = tap = true
    if (!document.pointerLockElement && canvas.requestPointerLock) {
      try { canvas.requestPointerLock()?.catch(() => {}) } catch { /* drag still works */ }
    }
  }
  looking = { x: e.clientX, y: e.clientY, id: e.pointerId }
  // Chrome can reject capture while a pointer-lock request is in flight.
  if (e.pointerType !== 'mouse' || (e.button !== 0 && !document.pointerLockElement)) {
    canvas.setPointerCapture(e.pointerId)
  }
}
canvas.onpointermove = e => {
  if (mode !== 'play' || document.pointerLockElement) return
  if (looking?.id === e.pointerId) {
    look(e.clientX - looking.x, e.clientY - looking.y)
    looking.x = e.clientX
    looking.y = e.clientY
  }
}
document.addEventListener('mousemove', e => {
  if (mode === 'play' && document.pointerLockElement === canvas) look(e.movementX, e.movementY)
})
document.addEventListener('pointerlockchange', () => {
  if (mode === 'play' && !document.pointerLockElement) setMode('pause')
})
canvas.oncontextmenu = e => e.preventDefault()
canvas.onwheel = e => {
  if (mode === 'play') equip((player.tool + (e.deltaY > 0 ? 1 : 3)) % 4)
}
$('attack').onpointerdown = e => {
  $('attack').setPointerCapture(e.pointerId)
  held = tap = true
}
$('stick').onpointerdown = e => {
  stickId = e.pointerId
  $('stick').setPointerCapture(stickId)
  steer(e)
}
function steer(e) {
  if (e.pointerId !== stickId) return
  const r = $('stick').getBoundingClientRect()
  const x = e.clientX - r.x - r.width / 2
  const y = e.clientY - r.y - r.height / 2
  const n = Math.max(30, Math.hypot(x, y))
  dx = x / n
  dy = y / n
  $('stick').firstElementChild.style.transform = 'translate(' + dx * 26 + 'px,' + dy * 26 + 'px)'
}
$('stick').onpointermove = steer
function release(e) {
  if (stickId === e.pointerId) {
    stickId = null
    dx = dy = 0
    $('stick').firstElementChild.style.transform = ''
  }
  if (looking?.id === e.pointerId) looking = null
  if (e.pointerType === 'mouse' || e.target === $('attack')) held = false
}
document.addEventListener('pointerup', release)
document.addEventListener('pointercancel', release)
document.addEventListener('mouseup', () => { held = false })
window.addEventListener('blur', () => { if (mode === 'play') setMode('pause') })
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') setMode('pause') })
window.addEventListener('keyup', e => keys.delete(e.code))
window.addEventListener('keydown', e => {
  if (e.repeat) {
    if (e.code === 'Space' && mode === 'play') e.preventDefault()
    return
  }
  if (mode !== 'play') {
    if (e.code === 'Escape' && ['help', 'pause'].includes(mode)) $('resume').click()
    return
  }
  keys.add(e.code)
  if (e.code === 'Space') { e.preventDefault(); tap = true }
  if (e.code === 'Escape' || e.code === 'KeyP') setMode('pause')
  if (/^Digit[1-4]$/.test(e.code)) equip(Number(e.code.slice(-1)) - 1)
  if (e.code === 'KeyV') perspective()
  if (e.code === 'KeyF') toggleSlow()
  if (e.code === 'KeyC') world.clearDebris()
})
for (const [i, button] of toolButtons.entries()) button.onclick = () => equip(i)
$('perspective').onclick = perspective
$('slow').onclick = toggleSlow
$('cleanup').onclick = () => { if (mode === 'play') world.clearDebris() }
$('pause').onclick = () => setMode('pause')
$('help').onclick = () => { if (!requested) setMode('help') }
$('free').onclick = () => start(false)
$('challenge').onclick = () => start(true)
$('restart').onclick = () => start(timed)
$('resume').onclick = () => {
  if (mode === 'help') setMode('title')
  else if (mode === 'pause' || mode === 'done') {
    if (mode === 'done') completeAt = Infinity
    setMode('play')
  }
  else start(timed)
}
$('menu').onclick = () => setMode('title')
$('lang').onclick = () => translate(true)
$('sound').onclick = () => {
  muted = !muted
  $('sound').classList.toggle('muted', muted)
  audio.mute(muted)
  translate(false)
}
if (!document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
const qualityButtons = [$('quality'), $('pauseQuality')]
function displayQuality() {
  document.body.dataset.lowQuality = lowQuality
  for (const button of qualityButtons) button.setAttribute('aria-pressed', lowQuality)
}
for (const button of qualityButtons) button.onclick = () => {
  lowQuality = !lowQuality
  saveQuality(lowQuality)
  displayQuality()
  world?.setQuality(lowQuality)
}
displayQuality()
translate(false)
prepared = createWorld(canvas, event, lowQuality).then(value => {
  // The title switch is usable while the assets are still loading.
  value.setQuality(lowQuality)
  world = value
  reset()
  target = world.aim(player)
  world.pose(player, target.target, 0, 0)
  world.draw(0)
  canvas.dataset.ready = 'true'
}).catch(e => {
  console.error(e)
  show('help', t('error'))
})
// Read-only observations for frame sampling and collision regression checks.
window.demolition = () => world && ({
  mode, timed, elapsed, timeLimit, slow, fps, lowQuality, tool: player.tool, third: player.third, phase: player.phase,
  position: player.position.toArray(), yaw: player.yaw, pitch: player.pitch, time: world.site.time,
  fallen: [...world.site.fallen], totals: [...world.site.totals], pieces: world.site.fragments.length,
  target: target.hit?.point.toArray(), kind: target.hit?.part?.kind, limb: !!target.hit?.limb, inRange: target.inRange,
  calls: world.renderer.info.render.calls, triangles: world.renderer.info.render.triangles,
  debris: world.site.moving.size, clearing: world.site.clearing.length,
  awake: [...world.site.moving].filter(p => !p.body.isSleeping()).length,
  destroyed: { ...world.site.destroyed },
  fractured: world.site.shattered, ties: world.site.ties.size, lastContact, head: implement?.centre.toArray(),
  offsite: target.hit?.part?.offsite, collateral: world.site.collateral, losses, rage,
  address: target.hit?.part?.building, neighbors: world.site.structures.slice(contracts.length).filter(f => f[0].slabs.length).length,
  stalls: world.site.structures.filter(f => !f[0].slabs.length).length,
  sounds: Object.keys(audio.buffers), total, best, anger
})
requestAnimationFrame(frame)
