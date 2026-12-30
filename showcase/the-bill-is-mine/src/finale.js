import * as T from 'three'

const { sin, cos, PI } = Math
const { smoothstep, lerp, radToDeg } = T.MathUtils
const v = (...values) => new T.Vector3(...values)

export const revealAt = 0.98
export const lineAt = 1.52
export const curtainAt = 3.92
export const settleAt = curtainAt - 0.43

// An anamorphic highlight anchored to the moving gold edge of the card.
function edgeLight(scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.translate(128, 128)
  ctx.globalCompositeOperation = 'lighter'
  for (const [w, h, alpha] of [
    [116, 5, 0.83],
    [5, 75, 0.89],
    [49, 49, 0.46],
    [16, 16, 1],
  ]) {
    ctx.save()
    ctx.scale(w, h)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.26, '#ffe891ac')
    glow.addColorStop(1, '#ff821400')
    ctx.globalAlpha = alpha
    ctx.fillStyle = glow
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: new T.CanvasTexture(c),
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  sprite.visible = false
  scene.add(sprite)
  return (item, side, age) => {
    sprite.visible = age > 0 && age < 0.47
    if (!sprite.visible) return
    const flash = sin((PI * age) / 0.47)
    item.localToWorld(sprite.position.set(side * 0.046, 0.005, 0.007))
    sprite.scale.setScalar(0.155 * flash)
    sprite.material.rotation = age * 1.1 - 0.16
    sprite.material.opacity = flash
  }
}

// Let the light catch each scrap on its own axis. Keep the central strip clear
// so the confetti never passes between the camera and the winning hand.
function confetti(scene) {
  const count = 168
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(0.012, 0.028),
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.29, metalness: 0.53 }),
    count,
  )
  const scrap = new T.Object3D()
  const colors = [0xffc34e, 0xff3119, 0xffeeb2, 0xe51414, 0xffcb60]
  for (let i = 0; i < count; i++) mesh.setColorAt(i, new T.Color(colors[i % colors.length]))
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  scene.add(mesh)
  return (t) => {
    mesh.visible = t > 0
    if (!mesh.visible) return
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996
      const age = t - (i % 19) * 0.088
      const side = i % 2 ? 1 : -1
      const drift = Math.exp(-age * 2.7)
      const x = 0.63 + drift * 0.27 + sin(5 * a) * 0.319 + 0.041 * sin(age * 4 + a)
      const y = 1.04 + (1 - drift) * (1.57 + 0.53 * cos(a)) - age * (0.53 + 0.089 * sin(a))
      scrap.position.set(side * x, y, -7.54 + 0.68 * sin(3 * a))
      scrap.scale.setScalar(age < 0 ? 0 : 0.73 + 0.37 * cos(a))
      scrap.rotation.set(5.2 * age + a, 8 * age - a, a + sin(age * 3.1 + a))
      scrap.updateMatrix()
      mesh.setMatrixAt(i, scrap.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

const positions = [
  [0.49, -7.26],
  [-0.51, -7.22],
  [1.02, -7.14],
  [-1.02, -7.18],
  [0.31, -6.63],
]

// The cashier's reverse shot has its own blocking. Only pose the visual rigs.
// A time-limit winner can be across the room, or even mid-flight, on the last tick.
export function finale(scene, people) {
  const paper = confetti(scene)
  const glint = edgeLight(scene)
  const eyes = v(),
    card = v(),
    mark = v(),
    target = v()
  const tap = v(0, 1.159, -8.127)
  const up = new T.Quaternion()
  let tapped = false
  let side = 1
  let time = 0
  let cast
  function pose(game, dt, state) {
    const cut = cast !== game.cast || state.endTime < time || state.endTime - time > 0.11
    cast = game.cast
    const winner = people[game.winner]
    side = game.winner === 'dad' ? -1 : 1
    tapped = game.payer?.pay === 1
    time = state.endTime
    const beat = time - revealAt
    const lift = tapped ? smoothstep(time, 0.36, 1.26) : 1
    const flourish = smoothstep(beat, 0.03, 0.62) * (1 - smoothstep(beat, 0.62, 1.32))
    const raise = smoothstep(beat, -0.04, 0.78)
    const nod = smoothstep(beat, 0.66, 0.88) * (1 - smoothstep(beat, 0.88, 1.28))
    const y = game.winner === 'granny' ? 1.217 : game.winner === 'aunt' ? 1.32 : 1.417
    const step = cut ? 0.16 : dt
    // Turn the actual card in the actor's fingers from stripe up to chip out.
    winner.root.rotation.set(0, PI, 0)
    winner.root.position.set(0, 0.016 * flourish, -7.68)
    mark
      .set(
        side * (0.115 + 0.061 * raise),
        y + 0.028 * flourish + 0.011 * raise + 0.006 * sin(beat * 4),
        -8.138 - 0.064 * flourish + 0.075 * raise,
      )
      .lerp(tap, 1 - lift)
    up.setFromEuler(
      winner.cardAngles.set(
        0.105 + 0.071 * sin(time * 3.8),
        side * (0.13 + 0.18 * sin(beat * 3)),
        side * (-0.14 + 0.11 * sin(beat * 3.7)),
      ),
    )
    winner.cardFrame.setFromEuler(winner.cardAngles.set(PI / 2, 0, 0)).slerp(up, lift)
    winner.update(step, time, {
      [side === 1 ? 'target' : 'leftTarget']: mark,
      cardFrame: winner.cardFrame,
      presenting: true,
      smile: 0.15 + 0.49 * raise,
      look: side * (0.04 + 0.27 * (1 - raise)),
      acting: {
        pitch: 0.11 * nod - 0.058 * raise,
        tilt: -0.086 * side * raise,
        brow: 0.5 * flourish,
        blink: 1 - smoothstep(Math.abs(beat - 1.06), 0.01, 0.086),
      },
      talk: time >= lineAt && time < 3.18 && (time < 2.04 || time > 2.21),
    })
    winner.face.getWorldPosition(eyes)
    winner.item.localToWorld(card.set(0, 0, 0.036))
    glint(winner.item, side, !tapped && beat < 0 ? time - 0.21 : beat - 0.59)

    let index = 0
    for (const p of game.cast) {
      const actor = people[p.id]
      if (actor === winner) continue
      const [x, z] = positions[index]
      const s = Math.sign(x)
      const start = beat - index * 0.09
      const peek = smoothstep(start, -0.18, 0.48)
      const recoil = smoothstep(start, 0.43, 0.67) * (1 - smoothstep(start, 0.67, 1.24))
      const sink = smoothstep(start, 0.92, 1.9)
      const yaw = s * (0.42 + 0.16 * peek)
      actor.root.rotation.set(0, PI + yaw, 0)
      actor.root.position.set(x + s * (0.12 * (1 - peek) + 0.05 * recoil), 0.024 * recoil, z - 0.08 * peek)
      const left = p.id === 'dad'
      mark
        .set(left ? 0.16 : -0.16, 1.21 + 0.11 * peek + 0.096 * recoil - 0.24 * sink, 0.33)
        .applyQuaternion(actor.root.quaternion)
        .add(actor.root.position)
      actor.cardFrame.setFromEuler(actor.cardAngles.set(0.33 + 0.6 * sink, -s * 0.16, s * 0.25))
      actor.update(step, time + p.index, {
        [left ? 'leftTarget' : 'target']: mark,
        cardFrame: actor.cardFrame,
        talk: start > 0.51 && start < 1.26,
        smile: -0.38,
        look: s * 0.36,
        acting: {
          pitch: 0.14 * sink - 0.23 * recoil,
          tilt: s * 0.14 * peek,
          brow: 0.88 * peek - 0.34 * sink,
          protest: smoothstep(start, 0.44, 0.84) * (1 - 0.75 * sink),
          blink: 1 - smoothstep(Math.abs(start - 1.39), 0.005, 0.09),
        },
      })
      index++
    }
    paper(beat)
  }

  // A matched cut on the rising card, then a dolly back from the eyes to the family.
  // Ease into the free space beside or above the receipt before it appears.
  function frame(camera, receipt) {
    const a = camera.aspect
    const beat = time - revealAt
    let height
    let focus
    if (camera.view?.enabled) camera.clearViewOffset()
    if (beat < 0 && tapped) {
      const drift = smoothstep(time, 0, revealAt)
      const lift = smoothstep(time, 0.42, 1)
      target.set(0, 1.154, -8.169).lerp(card, lift * 0.88)
      camera.position.set(-side * (0.175 - 0.125 * drift), 1.51 + 0.065 * drift, -8.535 - drift * 0.125)
      height = Math.max(0.265, 0.365 / a)
      focus = camera.position.distanceTo(target)
    } else if (beat < 0) {
      // Time ran out. Show the leading card, without showing a fictitious reader approval.
      target.copy(card)
      camera.position.set(card.x - side * 0.062, card.y + 0.028, card.z - 0.38 - time * 0.054)
      height = Math.max(0.136 + time * 0.055, 0.204 / a)
      focus = camera.position.distanceTo(card)
    } else {
      const pull = smoothstep(beat, -0.1, 1.43)
      const settle = smoothstep(beat, 1.65, 2.94)
      const distance = 1.06 + 0.73 * pull - 0.12 * settle
      camera.position.set(
        side * (-0.177 + 0.248 * pull + 0.085 * settle),
        eyes.y + 0.032 - 0.135 * pull,
        eyes.z - distance,
      )
      target.set(eyes.x + side * (0.05 - 0.002 * pull), eyes.y - 0.044 - 0.045 * pull, eyes.z)
      const tight = Math.max(0.416, 0.57 / a)
      const wide = Math.max(0.86, 0.78 / a)
      height = lerp(tight, wide, pull) - 0.054 * settle
      if (receipt) {
        const { x, y, w, h } = receipt
        const slide = smoothstep(time, settleAt, curtainAt)
        height = lerp(height, Math.max(0.742 / h, 0.86 / (w * a)), slide)
        camera.setViewOffset(1, 1 / a, (0.5 - x) * slide, ((0.5 - y) * slide) / a, 1, 1 / a)
      }
      focus = camera.position.distanceTo(eyes) - 0.035
    }
    camera.fov = radToDeg(2 * Math.atan(height / (2 * camera.position.distanceTo(target))))
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    return focus
  }
  return {
    pose,
    frame,
    hide() {
      paper(0)
      glint(null, 0, 0)
    },
  }
}
