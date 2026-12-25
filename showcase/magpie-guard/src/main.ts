import { useSharedMaterials } from '../../_shared/materials.mjs'
import * as T from 'three'
import { Lens } from './optics'
import { createGrove } from './grove'
import { light, createLand } from './land'
import { type Obstacle, clamp, smooth } from './terrain'
import { createHero } from './hero'
import { bodyHeight, Flight, Chase, Controls, wrap } from './flight'
import { Flock } from './flock'
import { AudioWorld } from './sound'
import { Guard, nest, perch, type Type } from './guard'
import { createNest, shadow } from './nest'
import { createPedestrian } from './grove/pedestrian'
import { bindTouch, touch } from './touch'
import { el, Hud } from './hud'
type Mode = 'load' | 'menu' | 'play' | 'pause' | 'over'
const verify = new URLSearchParams(location.search).has('verify')
const asset = (window as any).magpieAsset as ((s: string) => string) | undefined
useSharedMaterials(T.DefaultLoadingManager)
if (asset) T.DefaultLoadingManager.setURLModifier(asset)
function fail(message: unknown) {
  console.error(message)
  el('error').hidden = false
  el('error').textContent =
    '無法啟動公園，請確認瀏覽器支援 WebGL 2，並重新整理頁面。\n' + String(message)
}
const key = 'blueMagpie.guard.1'
const qualityKey = 'blueMagpie.mobileLow'
async function run() {
  // Keep the mobile preference separate from the automatic slow-frame fallback.
  let mobileLow = touch
  try {
    if (touch) mobileLow = localStorage.getItem(qualityKey) !== 'off'
  } catch {}
  const scene = new T.Scene(),
    canvas = el('world') as HTMLCanvasElement
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    // The full-quality lens has its own multisampled target. The default
    // framebuffer's sample count cannot be changed by the mobile switch.
    antialias: !touch,
    alpha: false,
  })
  renderer.toneMapping = T.AgXToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.info.autoReset = false
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    fail('WebGL 繪圖中斷')
  })
  const audio = new AudioWorld(),
    hud = new Hud(),
    input = new Controls(),
    chase = new Chase(),
    cam = chase.cam
  const obs: Obstacle[] = [],
    lens = new Lens(renderer, cam),
    pivot = new T.Vector3(),
    bird = new Flight(obs)
  const play = el('play') as HTMLButtonElement,
    practice = el('practice') as HTMLButtonElement,
    guide = el('manual') as HTMLDialogElement
  const loadbar = el('loadbar').firstElementChild as HTMLElement
  let round = 0
  let closeup = false,
    near = 0
  const focusPoint = nest.clone().add(new T.Vector3(0, 0.044, 0.006)),
    eye = new T.Vector3(),
    eyeRot = new T.Quaternion(),
    eyeTransform = new T.Matrix4()
  const watch = el('birds')
  function watchNest(on: boolean) {
    closeup = on
    document.body.toggleAttribute('data-closeup', on)
    el('watchLabel').textContent = on ? '← 回主畫面' : '巢邊特寫'
    watch.setAttribute('aria-pressed', String(on))
    if (on) audio.start().catch(console.warn)
    else audio.pause()
  }
  watch.onclick = () => watchNest(!closeup)
  let mode: Mode = 'load',
    low = mobileLow,
    scale = 1,
    time = 0,
    previous = 0,
    frames = 0,
    fps = 60,
    calls = 0,
    slow = 0,
    partial = 0,
    totalCalls = 0,
    totalFrames = 0,
    best = 0
  try {
    best = Number(localStorage.getItem(key)) || 0
  } catch {}
  const resize = () => {
    const w = innerWidth,
      h = innerHeight,
      pixels = mobileLow ? 460800 : touch ? 1200000 : 2250000
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.sqrt(pixels / (w * h))) * scale)
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
    hud.resize()
  }
  const supportsLens = lens.enabled
  if (mobileLow) lens.enabled = false
  resize()
  window.addEventListener('resize', resize)
  T.DefaultLoadingManager.onProgress = (_, n, total) =>
    (loadbar.style.width = Math.max(9, Math.round((n / total) * 85)) + '%')
  const [sun, land, grove, hero, brood] = await Promise.all([
    light(scene, renderer),
    createLand(scene, renderer, obs, mobileLow),
    createGrove(scene, obs, bird.wood),
    createHero(),
    createNest(scene, bird.wood),
  ])
  const flock = new Flock(scene, obs),
    contact = shadow(scene)
  const vertical = new T.Vector3(0, 1, 0)
  function createPerson(id: number, kind: Type) {
    const model = createPedestrian(id, kind)
    scene.add(model.root)
    let elapsed = 0
    return {
      show(on: boolean) {
        model.root.visible = on
        elapsed = 0
      },
      move(
        p: T.Vector3,
        yaw: number,
        dt: number,
        speed: number,
        fright: number,
        shield: number,
        head: T.Vector3,
        reaction: number,
      ) {
        model.root.position.copy(p)
        model.root.rotation.y = yaw
        const d2 = p.distanceToSquared(bird.pos)
        // Keep the path and gait phase continuous, even beyond the visible park.
        // Nearby targets always use the exact head pose for contact tests.
        model.root.visible = d2 < 78 ** 2
        model.skin.castShadow = d2 < 32 ** 2
        if (model.shade) model.shade.castShadow = model.skin.castShadow
        elapsed += dt
        if (!dt || d2 < 26 ** 2 || elapsed >= (d2 < 49 ** 2 ? 1 / 30 : 1 / 16)) {
          model.update(elapsed, speed, fright, shield, reaction)
          elapsed = 0
        }
        head.copy(model.head).applyAxisAngle(vertical, yaw).add(p)
      },
    }
  }
  const guard = new Guard(
    bird,
    input,
    (kind, pos, who) => {
      audio.event(kind, pos, who)
      if (kind === 'slap' || kind === 'canopy') {
        chase.shake = kind === 'slap' ? 2.62 : 1.49
        chase.punch = kind === 'slap' ? -3.25 : 1.72
        flock.scare(pos!, 4.6)
      }
      if (kind === 'dive') chase.punch = 1.36
      if (kind === 'water') {
        land.ripple(bird.pos)
      }
    },
    createPerson,
  )
  scene.add(hero.root)
  function welcome() {
    guard.reset()
    for (const v of guard.visitors) v.model?.show(false)
  }
  welcome()
  loadbar.style.width = '98%'
  function state(next: Mode) {
    mode = next
    document.body.dataset.mode = next
    input.clear()
    el('playlabel').textContent =
      next === 'over' ? '再玩一次' : next === 'pause' ? '繼續巡邏' : '開始護巢'
    el('maximum').innerHTML =
      best > 0 && mode === 'menu' ? '護巢紀錄　<b>' + best.toLocaleString() + '</b> 分' : ''
  }
  const times: number[] = [],
    draws: number[] = [],
    tri: number[] = []
  function start(free = false) {
    if (guide.open || mode === 'load' || mode === 'play') return
    if (closeup) {
      watchNest(false)
      near = 0
    }
    const resume = mode === 'pause'
    if (!resume) {
      audio.reset()
      guard.reset(free, round++ % 16)
      flock.reset()
      slow = partial = totalCalls = totalFrames = time = chase.air = chase.punch = chase.shake = 0
      times.length = draws.length = tri.length = 0
      chase.update(0.016, 0, bird, input, false, cam.aspect < 1, true)
      hud.hide = false
    }
    state('play')
    previous = performance.now()
    audio
      .start()
      .then(() => {
        if (!resume) audio.event('start')
      })
      .catch(console.warn)
    if (!touch)
      try {
        canvas.requestPointerLock()?.catch(() => {})
      } catch {}
  }
  function pause() {
    if (mode !== 'play') return
    state('pause')
    audio.pause()
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function over() {
    state('over')
    if (document.pointerLockElement) document.exitPointerLock()
    const record = guard.score > best
    best = Math.max(guard.score, best)
    try {
      localStorage.setItem(key, String(best))
    } catch {}
    el('record').textContent = record ? '新護巢紀錄' : '本次護巢成績'
    el('outcome').textContent = guard.result === 'win' ? '護巢成功！' : '雛鳥受驚了'
    el('count').textContent = String(guard.taps)
    el('combo').textContent = '× ' + guard.best
    el('duration').textContent = guard.score.toLocaleString()
    el('best').textContent = best.toLocaleString()
    audio.update(cam, [], 0, 0, null, 0)
  }
  const quality = el('quality')
  if (touch) {
    bindTouch(canvas, input, pause)
    quality.hidden = false
    function showQuality() {
      quality.setAttribute('aria-checked', String(mobileLow))
      document.body.toggleAttribute('data-mobile-low', mobileLow)
    }
    showQuality()
    quality.onclick = () => {
      mobileLow = !mobileLow
      showQuality()
      try {
        localStorage.setItem(qualityKey, mobileLow ? 'on' : 'off')
      } catch {}
      low = mobileLow
      slow = 0
      scale = 1
      lens.enabled = supportsLens && !mobileLow
      land.setMobileLow(mobileLow)
      resize()
    }
  }
  play.onclick = () => start()
  practice.onclick = () => start(true)
  el('homeMenu').onclick = () => {
    audio.reset()
    welcome()
    flock.reset()
    audio.pause()
    state('menu')
    time = 0
    chase.air = chase.shake = chase.punch = 0
    chase.update(0.016, 0, bird, input, true, cam.aspect < 1, true)
  }
  const notes = el('fieldNotes') as HTMLDialogElement
  el('ecology').onclick = () => {
    notes.showModal()
    notes.scrollTop = 0
  }
  el('guide').onclick = () => guide.showModal()
  el('ok').onclick = el('back').onclick = () => guide.close()
  el('sound').onclick = () => {
    audio.mute()
    el('sound').classList.toggle('off', audio.muted)
  }
  el('fullscreen').onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
    else await document.documentElement.requestFullscreen().catch(() => {})
  }
  window.addEventListener('keydown', (e) => {
    if (guide.open || notes.open || e.metaKey || e.altKey) return
    const k = e.code
    if (
      !e.repeat &&
      mode === 'menu' &&
      (k === 'KeyV' || (closeup && (k === 'Escape' || k === 'Enter')))
    ) {
      e.preventDefault()
      watchNest(!closeup)
      return
    }
    if (!e.repeat) {
      if (k === 'KeyM') {
        el('sound').click()
        return
      }
      if (k === 'KeyF') {
        el('fullscreen').click()
        return
      }
      if (k === 'KeyH') hud.hide = !hud.hide
      if (k === 'F3') {
        e.preventDefault()
        hud.stats = !hud.stats
      }
      if (k === 'Enter' && (e.target === el('ecology') || e.target === quality)) return
      if (
        mode !== 'play' &&
        (k === 'Enter' || (mode === 'over' && k === 'KeyR') || (mode === 'pause' && k === 'KeyP'))
      ) {
        e.preventDefault()
        start()
        return
      }
    }
    if (mode !== 'play') return
    if (k === 'KeyP' || k === 'Escape') {
      if (!e.repeat) pause()
      return
    }
    if (
      [
        'Tab',
        'Space',
        'KeyJ',
        'KeyE',
        'KeyQ',
        'ControlLeft',
        'ControlRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyC',
        'ShiftLeft',
        'ShiftRight',
      ].includes(k)
    ) {
      e.preventDefault()
      if (!e.repeat) input.press(k)
    }
  })
  window.addEventListener('keyup', (e) => input.lift(e.code))
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause()
      if (closeup) audio.pause()
    } else if (closeup) audio.start().catch(console.warn)
  })
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) pause()
  })
  document.addEventListener('mousemove', (e) => {
    if (mode === 'play' && !touch) input.turn(e.movementX, e.movementY)
  })
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'play' || touch) return
    if (!document.pointerLockElement)
      try {
        canvas.requestPointerLock()?.catch(() => {})
      } catch {}
    input.press('Mouse' + e.button)
    e.preventDefault()
  })
  window.addEventListener('mouseup', (e) => input.lift('Mouse' + e.button))
  document.addEventListener('contextmenu', (e) => e.preventDefault())
  if (verify) {
    const gl = renderer.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info')
    ;(window as any).__park = {
      read: () => ({
        mode,
        closeup,
        action: guard.action,
        free: guard.practice,
        time: guard.time,
        result: guard.result,
        best,
        score: guard.score,
        taps: guard.taps,
        combo: guard.best,
        miss: guard.fled,
        quiet: guard.saves,
        blocked: guard.blocked,
        position: bird.pos.toArray(),
        velocity: bird.vel.toArray(),
        air: bird.airborne,
        roll: bird.roll,
        height: bird.alt,
        yaw: input.yaw,
        heading: bird.heading,
        bank: bird.bank,
        solid: bird.wood.count,
        contact: bird.contact,
        camera: cam.position.toArray(),
        peopleOnSite: guard.visitors
          .filter((h) => h.active)
          .map((h) => ({ id: h.serial, pos: h.pos.toArray(), phase: h.phase, marked: h.marked })),
        pitch: input.pitch,
        target: guard.target?.serial ?? -1,
        diving: guard.victim?.serial ?? -1,
        clear: guard.clear,
        distance: guard.reach,
        phase: guard.cool,
        notice: guard.hint,
        feedback: guard.feedback,
        reactions: guard.visitors
          .filter((v) => v.active && v.phase === 'flee')
          .map((h) => ({
            id: h.serial,
            actor: h.id,
            type: h.type,
            pose: h.reaction,
            age: h.ztime,
            head: h.head.toArray(),
            speed: h.speed,
            pos: h.pos.toArray(),
            yaw: h.yaw,
          })),
        hit: guard.point.toArray(),
        strike: guard.strike,
        visitors: guard.active.map((h) => ({
          id: h.serial,
          type: h.type,
          shield: h.shield,
          phase: h.phase,
          urgent: h.urgent,
          head: h.head.toArray(),
        })),
        people: guard.positions.length,
        visible: flock.view.visible,
        flock: flock.birds.length,
        airborne: flock.birds.filter((b) => b.flying).length,
        locked: document.pointerLockElement === canvas,
        audio: audio.ready,
        low,
        scale,
        fps,
        calls,
        lens: lens.enabled,
        render: [canvas.width, canvas.height],
        memory: renderer.info.memory,
      }),
      metrics: () => ({
        times,
        draws,
        tri,
        gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '',
      }),
    }
  }
  function animate(now: number) {
    const raw = Math.max(0.0001, (now - previous) * 0.001),
      dt = clamp(raw, 0.0001, 0.06)
    previous = now
    const playing = mode === 'play',
      attract = mode === 'menu' || mode === 'load'
    if (playing || attract) {
      time += dt
      if (playing) {
        guard.update(dt)
        flock.warnWalkers(guard.positions)
        if (bird.alt < 0.4 && bird.speed > 1) land.wake(bird.pos)
      }
      chase.update(
        dt,
        time,
        bird,
        input,
        attract,
        cam.aspect < 1,
        !frames,
        guard.strike,
        guard.reacting,
        guard.encounterYaw,
      )
      near = attract ? clamp(near + (closeup ? 1 : -1) * dt * 1.66) : 0
      const inspect = smooth(0, 1, near)
      if (inspect > 0) {
        const h = Math.max(0.46, 0.655 / cam.aspect)
        const az = 0.255 + 0.16 * Math.sin(time * 0.36)
        const d = eye
          .set(h * Math.sin(az), 0.097 + h * 0.11 + 0.02 * Math.sin(time * 0.69), h * Math.cos(az))
          .add(focusPoint)
        const quat = eyeRot.setFromRotationMatrix(eyeTransform.lookAt(d, focusPoint, vertical))
        cam.position.lerp(d, inspect)
        cam.quaternion.slerp(quat, inspect)
        cam.fov += (30.8 - cam.fov) * inspect
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
        if (closeup) audio.update(cam, flock.birds, 0, 0, nest, 0)
      }
      const perchPose = guard.action === 'perch'
      const tilt = bird.airborne ? smooth(0, 0.39, bird.alt) : 0
      const angle = attract ? 1.867 : -bird.heading
      hero.root.rotation.set(bird.pitch * tilt, angle, bird.bank * tilt + bird.spin, 'YXZ')
      hero.root.position
        .copy(bird.pos)
        .sub(pivot.set(0, bodyHeight, 0).applyQuaternion(hero.root.quaternion))
      hero.update(dt, {
        time,
        grounded: !bird.airborne,
        perched: perchPose,
        speed: bird.speed,
        climb: bird.vel.y,
        flap: bird.flap,
        dive: bird.dive,
        bank: bird.bank,
        look: attract ? -0.175 + 0.12 * Math.sin(time * 1.38) : wrap(bird.heading - input.yaw),
        strike: guard.strike,
        clearance: bird.alt,
      })
      brood(time, guard.homeBlink)
      contact(bird.pos, bird.airborne)
      flock.update(dt, time, bird.pos, bird.vel, cam, attract)
      if (playing) {
        audio.update(cam, flock.birds, bird.vel.length(), bird.flap, nest, guard.danger)
        hud.draw(guard, chase, fps, calls, flock.view.visible)
      }
      grove.update(time, cam, low)
      land.update(dt, time, cam, bird.pos, low)
      sun(bird.pos, time, low, mobileLow)
      renderer.info.reset()
      lens.render(
        renderer,
        scene,
        cam,
        attract
          ? chase.distance -
              0.036 +
              inspect *
                (Math.hypot(Math.max(0.46, 0.655 / cam.aspect), 0.14) - chase.distance + 0.024)
          : chase.framing > 0.01
            ? Math.max(0.24, chase.boom - 0.056)
            : 0,
        bird.vel.length(),
        attract ? 1 : chase.framing,
        guard.flash * (playing ? 1 : 0),
      )
      frames++
      if (playing) {
        const info = renderer.info.render
        if (verify) {
          times.push(raw * 1000)
          draws.push(info.calls)
          tri.push(info.triangles)
        }
        totalFrames++
        totalCalls += info.calls
        partial += raw
        if (partial > 1) {
          fps = Math.round(totalFrames / partial)
          calls = Math.round(totalCalls / totalFrames)
          totalCalls = totalFrames = partial = 0
          slow = fps < 39 ? slow + 1 : Math.max(0, slow - 0.5)
          if (slow > 2 && !low) {
            low = true
            slow = 0
          } else if (slow > 2 && lens.enabled) {
            lens.enabled = false
            slow = 0
          } else if (slow > 3 && low && scale > 0.7) {
            scale -= 0.125
            resize()
            slow = 0
          }
        }
        if (guard.result) over()
      } else if (mode === 'load' && frames >= 3) {
        state('menu')
        play.disabled = practice.disabled = false
      }
    }
    requestAnimationFrame(animate)
  }
  requestAnimationFrame(animate)
}
run().catch(fail)
