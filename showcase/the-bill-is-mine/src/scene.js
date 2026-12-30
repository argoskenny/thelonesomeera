import * as T from 'three'
import { finale } from './finale.js'
import { lens } from './lens.js'
import { createPerson, loadCast } from './cast.js'
import { buildRestaurant } from './restaurant.js'
import { terminal, card, physics, ready } from './props.js'
import { fighters } from './fighters.js'

const v = (...a) => new T.Vector3(...a)
const { sin, cos, PI } = Math
const { clamp, lerp, smoothstep } = T.MathUtils

// From the till, left on screen is +X. Leave a gap in the first row
// for the shorter grandmother, with two taller heads behind her.
const lineup = {
  // X, Z, yaw offset, raised card height, stripe colour, grip X offset, roll, swivel
  player: [0, -7.64, 0, 1.39, '#007184', 0.092, -0.18, -0.23],
  uncle: [-0.39, -7.16, -0.14, 1.427, '#c41e25', 0.044, 0.18, -0.11],
  aunt: [0.463, -7.57, 0.187, 1.29, '#bc285b', 0.065, 0.15, 0.16],
  glasses: [-1.034, -7.35, -0.45, 1.35, '#1b3f90', 0.21, -0.08, 0.32],
  dad: [0.94, -7.29, 0.28, 1.369, '#d29026', -0.147, -0.11, -0.23],
  granny: [-0.62, -7.65, -0.36, 1.253, '#803897', 0.215, -0.24, 0.14],
}

function bankCard(id, stripe) {
  const item = card()
  const face = item.children.find((m) => m.material.map)
  const map = face.material.map
  const canvas = map.image
  const c = canvas.getContext('2d')
  const bg = c.createLinearGradient(12, 6, 510, 314)
  bg.addColorStop(0, '#111d30')
  bg.addColorStop(0.51, stripe)
  bg.addColorStop(1, '#141125')
  c.fillStyle = bg
  c.fillRect(0, 0, 512, canvas.height)
  c.strokeStyle = '#f9c87585'
  c.lineWidth = 2
  c.beginPath()
  c.roundRect(7, 7, 498, canvas.height - 14, 13)
  c.stroke()
  c.lineWidth = 1.6
  c.strokeStyle = '#ffde934d'
  for (let i = 0; i < 34; i++) {
    c.beginPath()
    c.ellipse(409, 5, 138 + i * 2.4, 80 + i * 5, i * 0.062, 0, PI * 2)
    c.stroke()
  }
  c.fillStyle = '#fff2c3'
  c.font = 'bold 36px serif'
  c.fillText('金滿樓', 29, 54)
  c.font = 'bold italic 42px serif'
  c.fillText('GOLD', 349, 70)
  c.strokeStyle = '#ffedbf'
  c.lineWidth = 6
  for (let i = 0; i < 4; i++) {
    c.beginPath()
    c.arc(118, 131, 13 + 12 * i, -0.55, 0.55)
    c.stroke()
  }
  c.shadowColor = '#19111a'
  c.shadowOffsetY = 2
  c.shadowBlur = 3
  c.font = 'bold 32px monospace'
  c.fillText('8888 1688 8888 00' + (18 + Object.keys(lineup).indexOf(id)), 32, 227)
  c.font = '22px monospace'
  c.fillText('THE BILL IS MINE', 84, 291)
  c.shadowColor = 'transparent'
  c.fillStyle = '#ee412d'
  c.beginPath()
  c.arc(414, 271, 26, 0, PI * 2)
  c.fill()
  c.fillStyle = '#ffc642df'
  c.beginPath()
  c.arc(443, 271, 26, 0, PI * 2)
  c.fill()
  const shadow = c.createRadialGradient(id === 'dad' ? 409 : 103, 274, 5, id === 'dad' ? 409 : 103, 274, 77)
  shadow.addColorStop(0, '#100404ab')
  shadow.addColorStop(1, '#10040400')
  c.fillStyle = shadow
  c.fillRect(0, 0, 512, canvas.height)
  map.needsUpdate = true
  // The stripe side faces the overhead camera when a card goes down to tap.
  const back = face.clone()
  back.material = face.material.clone()
  const reverse = document.createElement('canvas')
  reverse.width = canvas.width
  reverse.height = canvas.height
  const b = reverse.getContext('2d')
  b.fillStyle = bg
  b.fillRect(0, 0, 512, reverse.height)
  b.fillStyle = '#090812'
  b.fillRect(0, 38, 512, 68)
  b.fillStyle = '#ffe7b0'
  b.fillRect(24, 141, 307, 49)
  b.font = 'bold 31px serif'
  b.fillText('金  滿  樓', 34, 274)
  b.fillText('GOLD', 360, 184)
  b.strokeStyle = '#b46a2b'
  b.lineWidth = 5
  b.beginPath()
  b.moveTo(45, 176)
  b.bezierCurveTo(230, 88, 4, 202, 266, 159)
  b.stroke()
  const shade = b.createRadialGradient(id === 'dad' ? 386 : 126, 185, 3, id === 'dad' ? 386 : 126, 185, 129)
  shade.addColorStop(0, '#10040cdc')
  shade.addColorStop(1, '#10040c00')
  b.fillStyle = shade
  b.fillRect(0, 0, reverse.width, reverse.height)
  back.material.map = new T.CanvasTexture(reverse)
  back.material.map.colorSpace = T.SRGBColorSpace
  back.rotation.x = PI / 2
  back.position.y = -face.position.y
  item.add(back)
  // A brushed foil reflection travels across the print as the wrist rotates.
  for (const surface of [face, back]) {
    surface.material.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float vSweep;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec3 localEye = normalize(-mvPosition.xyz);
          vec3 across = normalize(normalMatrix * vec3(1.,0.,0.));
          vSweep = dot(across, localEye);`,
        )
      shader.fragmentShader =
        'varying float vSweep;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float s = vMapUv.x-.32*vMapUv.y-.4-1.4*vSweep;
          float gloss = .17*exp(-s*s*31.)+.26*exp(-s*s*2250.);
          outgoingLight += gloss * (vec3(.74,.66,.47) + .14*sin(vMapUv.x*76.+vec3(.0,2.,4.)));
          #include <opaque_fragment>`,
        )
    }
  }
  const size = ['aunt', 'granny'].includes(id) ? 0.91 : 1
  item.scale.set(1.28 * size, 1, 1.28 * size)
  item.rotation.x = PI / 2
  item.position.y = 0.036 * item.scale.z
  return item
}

export async function setup(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.25, 60)
  scene.background = new T.Color(0x12090a)
  const load = Promise.all([loadCast(), ready()])
  const room = buildRestaurant(scene, renderer)
  const terminalArt = terminal(scene)
  const reader = terminalArt.screen
  const confirmed = document.createElement('canvas')
  confirmed.width = 512
  confirmed.height = 384
  const ink = confirmed.getContext('2d')
  const lcd = ink.createLinearGradient(0, 0, 265, 384)
  lcd.addColorStop(0, '#168572')
  lcd.addColorStop(0.48, '#005243')
  lcd.addColorStop(1, '#002d2c')
  ink.fillStyle = lcd
  ink.fillRect(0, 0, 512, 384)
  ink.shadowColor = '#45ffa5'
  ink.shadowBlur = 13
  ink.strokeStyle = '#b0ffbc'
  ink.lineWidth = 18
  ink.lineCap = 'round'
  ink.beginPath()
  ink.arc(256, 134, 96, 0, 2 * PI)
  ink.stroke()
  ink.beginPath()
  ink.moveTo(204, 132)
  ink.lineTo(245, 173)
  ink.lineTo(309, 94)
  ink.stroke()
  ink.textAlign = 'center'
  ink.fillStyle = '#efffcd'
  ink.font = 'bold 64px monospace'
  ink.fillText('NT$ 16,880', 256, 330)
  ink.shadowBlur = 0
  ink.fillStyle = '#06182229'
  for (let i = 0; i < 384; i += 4) ink.fillRect(0, i, 512, 1)
  const approved = new T.CanvasTexture(confirmed)
  approved.colorSpace = T.SRGBColorSpace
  // The extra phone and cash docks aren't used in a card-only round.
  for (const dock of reader.parent.children.slice(-3)) dock.visible = false
  reader.parent.scale.set(1.33, 1.18, 1.33)
  reader.parent.rotation.y = PI
  reader.parent.position.z = -8.19
  const signal = new T.MeshBasicMaterial({ color: 0x84fff2, toneMapped: false })
  const leds = new T.Group()
  const bar = new T.BoxGeometry(0.006, 0.003, 0.181)
  for (const x of [-0.087, 0.087]) {
    const led = new T.Mesh(bar, signal)
    led.position.set(x, 0.084, -0.006)
    leds.add(led)
  }
  reader.parent.add(leds)
  const indicator = new T.PointLight(0x74ffee, 0, 0.71)
  indicator.position.set(0, 1.189, -8.251)
  scene.add(indicator)
  const softbox = new T.PointLight(0xffebde, 2.65, 4.1)
  softbox.position.set(0.87, 2.09, -9.28)
  scene.add(softbox)
  const rim = new T.PointLight(0xffb765, 8.8, 3.6)
  rim.position.set(-1.13, 2.52, -6.39)
  scene.add(rim)
  renderer.info.autoReset = false
  const photograph = lens(renderer, camera)
  await load
  const rigid = physics(scene, room.settings)
  const people = {}
  for (const [id, params] of Object.entries(lineup)) {
    const actor = createPerson(id)
    people[id] = actor
    scene.add(actor.root)
    actor.item = bankCard(id, params[4])
    const hand = id === 'dad' ? actor.handL : actor.handR
    hand.add(actor.item)
    actor.cardFrame = new T.Quaternion()
    actor.cardAngles = new T.Euler(0, 0, 0, 'YXZ')
  }
  const fight = fighters(scene, people)
  const pad = new T.Mesh(
    new T.RingGeometry(0.385, 0.418, 52),
    new T.MeshBasicMaterial({ color: 0xffc958, transparent: true, opacity: 0.92, toneMapped: false }),
  )
  pad.rotation.x = -PI / 2
  pad.position.set(0, 1.046, -8.19)
  scene.add(pad)
  const cameraTarget = v(),
    aim = v(),
    destination = v()
  let scale = 1,
    quality = -1,
    lastShot = '',
    shake = 0,
    spread = 0,
    pan = 0,
    wreck = 0,
    wreckX = 0,
    lastGame = null
  const ending = finale(scene, people)

  function resize(q) {
    const max = q === 0 ? 0.68 : q === 1 ? 1 : 1.55
    renderer.shadowMap.enabled = q >= 1
    if (q !== quality) {
      scale = Math.min(max, devicePixelRatio)
      quality = q
    }
    camera.aspect = innerWidth / innerHeight
    renderer.setPixelRatio(scale)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.updateProjectionMatrix()
  }
  function adapt(fps) {
    const next = clamp(
      scale + (fps < 42 ? -0.12 : fps > 57 ? 0.05 : 0),
      quality === 2 ? 0.75 : 0.53,
      [0.68, 1, 1.55][quality],
    )
    if (next !== scale) {
      scale = next
      resize(quality)
    }
  }

  function view(game, dt, t, state) {
    const aspect = camera.aspect
    const title = state.title,
      p = game.p
    const shot = title ? 'title' : game.ended ? 'finish' : 'arena'
    camera.near = game.ended ? 0.045 : 0.25
    const snap = shot !== lastShot || lastGame !== game
    if (snap) spread = pan = wreck = shake = 0
    lastShot = shot
    lastGame = game
    const drift = state.opts.reduced ? 0 : 0.056 * sin(t * 0.42)
    if (title) {
      const width = aspect > 1.06 ? 3.375 : lerp(1.685, 2.205, smoothstep(aspect, 0.54, 1.25))
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(1.39, width / aspect) / 3.74))
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        aspect > 1.06 ? -innerWidth * 0.198 : 0,
        0,
        innerWidth,
        innerHeight,
      )
      camera.position.set(drift, 1.729 + drift * 0.26, -9.56)
      cameraTarget.set(0, 1.326, -7.69)
    } else if (game.ended) {
      return ending.frame(camera, state.receipt)
    } else {
      // A fixed heading keeps W pointing toward the register even while
      // the camera moves laterally with the player.
      if (camera.view?.enabled) camera.clearViewOffset()
      const narrow = clamp((1.26 - aspect) / 0.8, 0, 1)
      const far = smoothstep(p.z, -6.8, -0.2)
      const follow = state.opts.reduced ? 1 : 1 - Math.exp(-dt * 9)
      // Open the frame just long enough to keep the flight, the chairs and
      // 1P together. A symmetric hit widens the lens without drifting sideways.
      let left = 0,
        right = 0,
        launch = 0
      if (!state.opts.reduced) {
        for (const other of game.cast) {
          const f = other.flight
          if (!f?.heavy || (!f.fromPlayer && other !== p)) continue
          const pulse = 1 - smoothstep(f.age, f.duration * 0.88, f.duration + f.recovery)
          launch = Math.max(launch, pulse)
          const side = clamp(other.x - p.x + other.kx * 0.24, -4.3, 4.3) * pulse
          left = Math.min(left, side)
          right = Math.max(right, side)
        }
        if (wreck > 0) {
          const strength = smoothstep(wreck, 0, 0.61)
          const side = (wreckX - p.x) * strength
          left = Math.min(left, side)
          right = Math.max(right, side)
          launch = Math.max(launch, strength)
        }
      }
      wreck = Math.max(0, wreck - dt)
      spread = lerp(spread, launch, 1 - Math.exp(-dt * (launch > spread ? 12 : 4.2)))
      pan = lerp(pan, clamp((left + right) * (0.19 + narrow * 0.13), -1.43, 1.43), 1 - Math.exp(-dt * 7))
      const pull = state.opts.reduced ? 0 : (p.dash ? 0.27 : 0) + spread * (1.27 + 1.06 * narrow)
      const z = Math.max(-6.69, p.z - 1.27)
      const center = p.x * lerp(0.74, 0.9, narrow) + pan
      aim.set(center, 0.77 + spread * 0.24, z)
      destination.set(center, 5.04 + far * 1.78 + narrow * 1.28 + pull, z + 4.6 + far * 1.34 + pull)
      const fov = Math.max(44 + far * 12, T.MathUtils.radToDeg(2 * Math.atan(2.62 / (7.3 * aspect))))
      camera.position.lerp(destination, snap ? 1 : follow)
      cameraTarget.lerp(aim, snap ? 1 : follow)
      camera.fov = fov + spread * (4 + 6 * narrow)
      camera.updateProjectionMatrix()
    }
    camera.lookAt(cameraTarget)
    if (shake > 0 && !title && !state.opts.reduced && state.opts.shake) {
      camera.rotateX(shake * sin(88 * t) * 0.094)
      camera.rotateZ(shake * cos(69 * t) * 0.11)
      camera.rotateY(shake * cos(104 * t) * 0.065)
    }
    shake = Math.max(0, shake - dt * 0.95)
    return title ? 2.3 : camera.position.distanceTo(cameraTarget)
  }

  function titlePose(game, dt, t) {
    fight.hide()
    const packing = camera.aspect > 1.06 ? 0.973 : lerp(0.78, 1, smoothstep(camera.aspect, 0.54, 1.25))
    for (const p of game.cast) {
      const actor = people[p.id]
      const [x, z, yaw, high, , offset, roll, swivel] = lineup[p.id]
      const wave = sin(t * 2.5 + p.index * 1.72)
      const offer = smoothstep(cos(t * 1.12 - p.index * 2.39), 0.66, 1)
      const bounce = 0.009 * wave + (p === game.p ? 0.069 : p.id === 'uncle' ? 0.054 : 0)
      actor.root.position.set(x * packing, bounce, z)
      actor.root.rotation.set(0, PI + yaw, 0)
      const aim = v(
        (x + offset) * packing,
        high - 0.036 + 0.012 * wave + 0.046 * offer,
        z - 0.515 + 0.022 * cos(t * 3 + p.index) - 0.105 * offer,
      )
      const anim = {
        action: 'idle',
        look: yaw * 0.3 + 0.125 * sin(t * 1.8 + p.index),
        talk: offer > 0.55 && p !== game.p,
        presenting: true,
        smile: 0.4 + 0.13 * offer,
      }
      if (p.id === 'dad') anim.leftTarget = aim
      else anim.target = aim
      anim.cardFrame = actor.cardFrame.setFromEuler(
        actor.cardAngles.set(0.22 + 0.065 * wave, swivel - yaw * 0.69, 0.074 * wave + roll + offer * 0.1),
      )
      actor.update(dt, t, anim)
    }
  }
  function draw(game, dt, t, state) {
    const title = state.title
    const closeUp = game.ended
    const confirmedTap = closeUp && game.payer?.pay === 1 && state.endTime >= 0.16
    if (quality !== state.opts.quality) resize(state.opts.quality)
    room.setArena(!title && !closeUp)
    room.update(dt, t)
    if (lastGame !== game) rigid.clear()
    if (dt > 0) rigid.step(dt, title || game.ended ? null : game.cast)
    reader.parent.rotation.y = title || closeUp ? PI : 0
    reader.material.map = confirmedTap ? approved : state.en ? terminalArt.en : terminalArt.zh
    const paying = !!game.payer,
      me = game.payer === game.p
    const pulse = state.opts.reduced ? 0.5 : 0.5 + 0.5 * sin(t * (paying ? 13 : 4))
    signal.color.set(
      confirmedTap ? 0x66ffb0 : closeUp ? 0x99e3fd : me ? 0x8dff80 : paying ? 0xff573d : 0xffb13b,
    )
    indicator.color.copy(signal.color)
    indicator.intensity = closeUp ? (confirmedTap ? 0.012 : 0.004) : 0.02 + 0.06 * pulse
    reader.material.color.set(me && !closeUp ? 0x96ffaa : 0xffffff)
    pad.visible = !title && !closeUp
    pad.material.color.copy(signal.color)
    pad.scale.setScalar(0.92 + pulse * 0.13)
    if (!closeUp) ending.hide()
    if (title) titlePose(game, dt, state.opts.reduced ? 0 : t)
    else if (closeUp) {
      fight.hide()
      ending.pose(game, dt, state)
    } else fight(game, dt, t, state)
    const focus = view(game, dt, t, state)
    photograph(scene, quality, focus, closeUp)
  }
  function souvenir(context) {
    const shot = camera.clone()
    shot.clearViewOffset()
    shot.aspect = 1200 / 480
    const focus = ending.frame(shot)
    const ratio = renderer.getPixelRatio()
    try {
      renderer.setSize(1200 / ratio, 480 / ratio, false)
      photograph(scene, quality, focus, true, shot)
      context.drawImage(renderer.domElement, 0, 0, 1200, 480)
    } finally {
      resize(quality)
    }
  }
  function screen(p, y) {
    const actor = people[p.id]
    const d = actor ? actor.face.getWorldPosition(v()) : v(p.x, 1.5, p.z)
    if (p.flight?.heavy) {
      d.x = p.x
      d.z = p.z
      d.y = Math.max(d.y, 1.2 + p.flight.height)
    }
    d.y = y ?? d.y + 0.155
    d.project(camera)
    return { x: (d.x + 1) * 0.5, y: (1 - d.y) * 0.5, behind: d.z > 1 }
  }
  return {
    draw,
    souvenir,
    rigid,
    impact(data) {
      if (data.kind === 'crash') {
        wreckX = wreck > 0.87 ? (wreckX + data.x) * 0.5 : data.x
        wreck = 1.13
      }
      fight.impact(data)
    },
    landing: fight.landing,
    renderer,
    scene,
    camera,
    people,
    room,
    screen,
    resize,
    adapt,
    shake(n) {
      shake = Math.max(shake, n)
    },
    get scale() {
      return scale
    },
    get shot() {
      return lastShot
    },
  }
}
