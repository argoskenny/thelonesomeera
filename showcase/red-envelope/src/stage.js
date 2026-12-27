import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { createRoom } from './room.js'
import { createActor } from './actors.js'
import { Post } from './post.js'
import { envelope } from './envelope.js'
import { initPhysics, Props } from './props.js'
import { clamp, distance, specials } from './fight.js'

import { Follow, Turn } from './motion.js'
import { opponents, validLevel } from './roster.js'
import { greeting } from './performance.js'

const V = T.Vector3
const up = new V(0, 1, 0)
const across = new V(1, 0, 0)
const vec = (a, y = 0) => new V(a.x, y, a.z)
const dir = (a) => new V(a.fx, 0, a.fz)
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const mix = T.MathUtils.lerp
const ease = (dt, r = 11) => 1 - Math.exp(-dt * r)
const shadowMap = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#170805c8')
  grad.addColorStop(0.45, '#200b0475')
  grad.addColorStop(1, '#25130800')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export class Stage {
  async init(canvas, quality, difficulty = 0) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.91
    this.post = new Post(renderer)
    renderer.info.autoReset = false
    renderer.shadowMap.type = T.PCFShadowMap
    this.camera = new T.PerspectiveCamera(38, 1, 0.035, 38)
    this.focus = new V()
    this.camPos = new V()
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color('#ffdfa8')
    scene.fog = new T.FogExp2('#fff2d9', 0.026)
    scene.environmentIntensity = 0.33
    const loader = new HDRLoader()
    const hdr = loader.loadAsync('./sunset.hdr').then((t) => {
      t.mapping = T.EquirectangularReflectionMapping
      scene.environment = t
    })
    const wasm = initPhysics()
    this.sun = new T.DirectionalLight(0xffdfac, 3.5)
    this.sun.position.set(-4.5, 3.7, -5)
    Object.assign(this.sun.shadow.camera, { left: -5, right: 5, bottom: -3.4, top: 3.6, near: 0.1, far: 16 })
    this.sun.castShadow = true
    this.sun.shadow.normalBias = 0.009
    this.sun.shadow.bias = -0.00019
    const fill = new T.DirectionalLight(0xffedde, 2.1)
    fill.position.set(-3, 3, 4)
    scene.add(this.sun, fill, new T.HemisphereLight(0xfff6e9, 0xffba99, 0.56))
    this.quality(quality)
    await Promise.all([wasm, hdr, document.fonts.load('60px Brush')])
    this.room = createRoom(scene)
    this.packet = envelope()
    this.light = new T.PointLight(0xff9543, 0.092, 1.05)
    scene.add(this.packet, this.light)
    const contact = new T.MeshBasicMaterial({ map: shadowMap(), transparent: true, depthWrite: false })
    const plane = new T.PlaneGeometry(1.13, 0.83).rotateX(-Math.PI / 2)
    this.opponent = opponents[validLevel(difficulty)]
    this.cast = ['uncle', this.opponent.role, 'grandma', 'brother', 'cousin', 'kid'].map((name, i) => {
      const actor = createActor(name)
      actor.travel = new Follow()
      actor.turn = new Turn()
      scene.add(actor.root)
      actor.shadow = new T.Mesh(plane, contact)
      actor.shadow.position.y = 0.007
      if (i === 5) actor.shadow.scale.setScalar(0.61)
      actor.root.add(actor.shadow)
      return actor
    })
    this.props = new Props(scene, this.room, this.cast.slice(0, 2))
    this.ring = new T.Mesh(
      new T.TorusGeometry(0.29, 0.007, 6, 64),
      new T.MeshBasicMaterial({ color: 0xffcc48, transparent: true, opacity: 0.87, depthWrite: false }),
    )
    this.ring.rotation.x = -Math.PI / 2
    scene.add(this.ring)
    this.portraits()
    this.reset()
  }
  setOpponent(level) {
    const opponent = opponents[validLevel(level)]
    if (this.opponent === opponent) return
    const old = this.cast[1]
    const next = createActor(opponent.role)
    next.travel = new Follow()
    next.turn = new Turn()
    next.shadow = old.shadow
    next.root.add(next.shadow)
    this.scene.remove(old.root)
    this.scene.add(next.root)
    this.cast[1] = next
    this.opponent = opponent
    this.props.fitSlipper(1, next)
    // Only one opponent resides on the GPU, including the bone textures
    // and morph maps. The shared cloth, skin grain and hair maps stay live.
    const shared = new Set(),
      released = new Set()
    this.scene.traverse((o) => {
      if (o.isMesh) for (const m of [o.material].flat()) shared.add(m)
    })
    old.root.traverse((o) => {
      if (!o.isMesh) return
      o.geometry.dispose()
      if (o.skeleton && !released.has(o.skeleton)) {
        o.skeleton.dispose()
        released.add(o.skeleton)
      }
      for (const m of [o.material].flat())
        if (!shared.has(m) && !released.has(m)) {
          m.dispose()
          if (m.map?.userData.convergence) m.map.dispose()
          released.add(m)
        }
    })
    this.portraits(1)
    this.reset()
  }
  portraits(first = 0) {
    const { scene, cast, renderer } = this
    const subset = new Set(cast.map((x) => x.root))
    const hidden = scene.children.filter((o) => o.visible && !o.isLight && !subset.has(o))
    hidden.forEach((o) => (o.visible = false))
    const view = new T.PerspectiveCamera(28, 1, 0.01, 5)
    const bg = scene.background
    renderer.setSize(192, 192, false)
    for (let i = first; i < 2; i++) {
      cast.forEach((c, j) => {
        c.root.visible = j === i
      })
      const c = cast[i]
      scene.background = new T.Color(i ? this.opponent.color : 0xa8230d)
      c.root.rotation.y = i ? -0.32 : 0.32
      c.pose({
        time: 0.21,
        action: 'idle',
        reset: true,
        talk: true,
        phonation: { level: 0.3, open: 0.33, spread: 0.34, round: 0 },
      })
      const target = c.headPoint.clone()
      target.y -= 0.025
      view.position.copy(target).add(new V(0, 0.015, 0.878))
      view.lookAt(target)
      renderer.render(scene, view)
      document.getElementById('face' + i).src = renderer.domElement.toDataURL()
    }
    scene.background = bg
    hidden.forEach((o) => (o.visible = true))
    cast.forEach((c) => {
      c.root.visible = true
    })
    this.resize()
  }
  quality(level) {
    this.level = level
    const s = this.sun.shadow
    const res = [512, 1024, 2048][level]
    if (s.map) {
      s.map.dispose()
      s.map = null
    }
    s.mapSize.set(res, res)
    this.renderer.shadowMap.enabled = level !== 0
    this.scene.traverse((o) => {
      if (o.material) o.material.needsUpdate = true
    })
    this.resize()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    this.camera.aspect = w / h
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        [0.78, 1.4, 2][this.level],
        Math.sqrt([780000, 1800000, 2900000][this.level] / (w * h)),
      ),
    )
    this.renderer.setSize(w, h, false)
    this.portrait = w / h < 0.94
    this.camera.updateProjectionMatrix()
    this.snap = true
  }
  reset() {
    this.snap = true
    this.props.reset()
    this.shake = 0
    this.owner = -1
    this.packetTurn = new Turn()
    this.reaction = -10
    this.center = new V()
    this.support = [0, 0, 0]
    this.childPos = new V(1.7, 0, -1.5)
    this.kidSidestep = 0
  }
  event(e, f) {
    this.props.event(e.type, f.p[e.id])
    if (['hit', 'parry', 'push', 'table', 'chair', 'tugWin', 'sofa', 'block'].includes(e.type)) {
      this.shake = e.type === 'parry' ? 0.044 : e.type === 'block' ? 0.012 : 0.024
      this.reaction = f.t
    }
  }
  extras(f, time, dt, title, special) {
    const { cast } = this
    const grandma = cast[2]
    grandma.root.position.set(0, 0, -2.74)
    grandma.pose({ reset: this.owner < 0 || this.snap, action: 'eat', time, dt, seed: 2 })
    const kid = special?.action === 'kid'
    const family = special?.action === 'family'
    const react = f.t - this.reaction
    for (let j = 0; j < 3; j++) {
      const actor = cast[3 + j],
        side = j === 0 ? -1 : 1
      const jump = family || (j === 2 && kid)
      const u = (this.support[j] = mix(this.support[j], jump ? 1 : 0, ease(dt, jump ? 6.8 : 4)))
      let x = j === 2 ? 1.73 : 0.83 * side,
        z = j === 2 ? -1.49 : -2.74
      if (j === 2) {
        const collision = f.p.some((p) => Math.hypot(p.x - 1.73, p.z + 1.49) < 0.88)
        this.kidSidestep = mix(this.kidSidestep, collision ? 1 : 0, ease(dt, 8))
        x += this.kidSidestep * 0.66
        z -= this.kidSidestep * 0.54
      }
      const focus = this.center
      const turn = title ? 0 : clamp((focus.x - x) * 0.3, -1, 1)
      let action = j === 2 ? 'idle' : j === 1 ? 'film' : 'sit'
      let seated = j !== 2
      let yaw = j === 2 ? -0.91 : turn
      if (!title && (f.phase > 0 || react < 1.07)) {
        if (j === 0) action = react < 0.72 ? 'clap' : 'film'
        if (j === 1) action = react < 1.28 ? 'cheer' : react < 3.34 ? 'clap' : 'film'
        if (j === 2) action = react < 0.57 ? 'dodge' : react < 1.82 ? 'cheer' : 'idle'
        if (f.phase >= 2 && j === 1) {
          seated = false
          x = 1.26
          z = -2.15
        }
      }
      if (u > 0.006) {
        const approach = j === 2 && kid
        const goal = approach
          ? vec(special).addScaledVector(dir(special), Math.min(0.78, 0.5 * distance(...f.p) + 0.138))
          : new V(focus.x + (j === 2 ? 0 : side * 1.13), 0, focus.z - (j === 2 ? 0.97 : 0.46))
        if (approach) {
          goal.x += special.fz * 0.34 * (special.id ? 1 : -1)
          goal.z -= special.fx * 0.34 * (special.id ? 1 : -1)
        }
        const path = (actor.goal ??= goal.clone())
        if (jump) path.lerp(goal, ease(dt, 15))
        x = mix(x, path.x, u)
        z = mix(z, path.z, u)
        if (j !== 2 && z > -2.22 && z < -0.87 && Math.abs(x) < 1.12) x = side * 1.12
        yaw = approach ? Math.atan2(x - special.x, z - special.z) : Math.atan2(focus.x - x, focus.z - z)
        action = u < 0.83 ? 'run' : approach ? 'idle' : 'cheer'
        seated = false
      }
      this.moveRoot(actor, new V(x, 0, z), yaw, dt)
      actor.pose({
        reset: this.owner < 0 || this.snap,
        action,
        progress: clamp(react / 0.57),
        seated,
        glance: clamp(turn - yaw, -0.52, 0.52),
        seed: j * 1.715,
        time,
        dt,
        speed: action === 'run' ? 2 : 0,
        talk: react < 1.2,
      })
      if (j === 2) this.childPos.copy(actor.bagPoint)
    }
  }
  moveRoot(actor, target, yaw, dt, hero = false) {
    const reset = this.snap || this.owner < 0
    actor.travel.step(actor.root.position, target, dt, reset, hero ? 54 : 22, hero ? 4.9 : 4.5)
    const direction = new T.Quaternion().setFromAxisAngle(up, yaw)
    actor.root.quaternion.copy(actor.turn.step(direction, dt, reset, hero ? 21 : 15, hero ? 6.4 : 5))
  }
  place(f, time, dt, title, special, voice, mouth) {
    const [a, b] = f.p
    const { cast, packet } = this
    const reset = this.snap || this.owner < 0
    // The match clock follows the voice during hit stop. Replay samples
    // that same clock at its own speed, while limbs use the action clock.
    const speechDt = !reset && f.t > this.speechTime ? Math.min(0.15, f.t - this.speechTime) : dt
    this.speechTime = f.t
    const both = title || !!f.tug
    // A short shove, then a longer pull back. Keep the printed envelope
    // and both torsos in phase even when the game is playing in slow motion.
    const rhythm = time * (title ? 3.88 : 7.67)
    const pressure = both
      ? Math.sin(rhythm + 0.29 * Math.cos(rhythm * 1.59)) * 0.78 + 0.22 * Math.sin(rhythm * 2.23)
      : 0
    const handoff =
      f.p.find((p) => p.action === 'parry') ||
      f.p.find((p) => ['attack', 'heavy', 'shake', 'family'].includes(p.action) && (p.id === f.owner || p.used))
    const parry = handoff?.action === 'parry'
    const near = smooth((1.56 - distance(a, b)) / 0.39)
    // Arrive at the handoff a few frames before the contact frame so the
    // arm can decelerate. Retreat independently once the two bodies part.
    const preparation = handoff?.action === 'attack' ? 0.12 : handoff?.action === 'heavy' ? 0.19 : 0
    const reach = handoff
      ? near *
        (parry ? 1 : smooth((handoff.age / handoff.contact - preparation) / (0.87 - preparation))) *
        smooth(
          (handoff.duration - handoff.age) / (parry ? 0.21 : Math.min(0.36, handoff.duration - handoff.contact)),
        )
      : 0
    const arms = []
    for (let i = 0; i < 2; i++) {
      const p = f.p[i]
      const yaw = Math.atan2(p.fx, p.fz) + (p.leaving && p.action === 'walk' ? 2.25 : 0)
      this.moveRoot(cast[i], vec(p), yaw, dt, true)
      const facing = new V(0, 0, 1).applyQuaternion(cast[i].root.quaternion)
      const normal = new V(-facing.z, 0, facing.x).multiplyScalar(i ? -1 : 1)
      const partner = cast[1 - i]
      const eyes = reset ? vec(f.p[1 - i], i ? 1.59 : 1.47) : partner.headPoint.clone()
      arms.push({ facing, normal, eyes })
    }
    const { normal } = arms[f.owner]
    const yaw = Math.atan2(normal.x, normal.z)
    const scale = title ? 1.21 : 1
    const carrier = f.p[f.owner]
    const tension = carrier.action === 'charge' ? smooth(carrier.age / 0.54) : 0
    const roll = mix((f.owner ? 1 : -1) * (0.135 + tension * 0.16), -0.057 + pressure * 0.053, both ? 1 : reach)
    const packetQ = new T.Quaternion().setFromEuler(
      new T.Euler(
        -0.13 + 0.048 * Math.sin(time * 4.11) + tension * 0.22,
        yaw + (both ? 0.096 * Math.sin(time * 2.8) : 0.11 * Math.cos(time * 1.61) * (1 - reach)),
        roll + Math.sin(time * (both ? 24 : 4.6)) * (both ? 0.043 : 0.033),
        'YXZ',
      ),
    )
    packet.quaternion.copy(this.packetTurn.step(packetQ, dt, reset, 35, 6.4))
    packet.scale.setScalar(scale)

    const mid = new V().lerpVectors(cast[0].root.position, cast[1].root.position, 0.5)
    const sway = pressure * (title ? 0.049 : 0.063) + Math.sin(time * 31) * 0.004
    mid.y = both ? 1.207 + 0.022 * Math.cos(rhythm + 1.2) : 1.136 + 0.012 * Math.sin(time * 4.5)
    mid.addScaledVector(normal, both ? 0.15 : 0.185)
    if (both) mid.addScaledVector(arms[0].facing, sway)
    // At the start of a tug both sets of fingers already have the edge.
    // Carry their shared contact point into the higher pulling position.
    if (f.tug && !title && !reset) mid.lerp(packet.position, 1 - smooth((a.age + 0.026) / 0.158))
    if (parry) {
      const pocket = cast[f.owner].root.position
        .clone()
        .addScaledVector(normal, 0.16)
        .addScaledVector(arms[f.owner].facing, 0.211)
      pocket.y = 0.92
      mid.lerp(pocket, smooth(handoff.age / 0.145) * smooth((0.46 - handoff.age) / 0.19))
    }

    // A single rigid frame for both palm sockets, including the opposed
    // thumbs. Express the 2.26 cm pinch plane in each actor's own hand scale.
    const anchors = []
    for (let i = 0; i < 2; i++) {
      const actor = cast[i],
        p = f.p[i],
        isHolder = i === f.owner
      const { facing, normal: side } = arms[i]
      const sign = i ? 1 : -1
      const progress = p.duration ? clamp(p.age / p.duration) : p.action === 'charge' ? clamp(p.age / 0.54) : 0
      const speed = title ? 0 : Math.hypot(p.vx, p.vz)
      const action = title ? 'title' : speed > 1.95 && p.action === 'walk' ? 'run' : p.action
      const h = actor.handScale
      // Tip the fingers up in the plane of the paper to follow the
      // forearm. Pivot at the pinch, not at the centre of the wrist.
      const pitch = (i ? 0.189 : 0.347) + 0.032 * pressure + 0.02 * Math.sin(time * 2.94 + i)
      const otherPitch = (i ? 0.418 : 0.107) - 0.037 * pressure
      const offset = (back) =>
        new V(
          sign * (0.0715 * scale + (0.033 - 0.028 * Math.sin(back ? otherPitch : pitch)) * h),
          sign * (back ? 0.063 : -0.046) - 0.06 * h * Math.sin(back ? otherPitch : pitch),
          (back ? -1 : 1) * 0.0226 * h,
        ).applyQuaternion(packet.quaternion)
      const primary = offset(false)
      const gripRotation = actor.root.quaternion
        .clone()
        .invert()
        .multiply(packet.quaternion)
        .multiply(new T.Quaternion().setFromAxisAngle(up, (-sign * Math.PI) / 2))
      const otherRotation = gripRotation.clone().multiply(new T.Quaternion().setFromAxisAngle(across, -otherPitch))
      gripRotation.multiply(new T.Quaternion().setFromAxisAngle(across, -pitch))
      const glance = Math.atan2(p.fx * facing.z - p.fz * facing.x, p.fx * facing.x + p.fz * facing.z)
      const wind = action === 'charge' ? smooth(progress) : action === 'heavy' ? 1 - smooth(progress / 0.31) : 0
      const lower = Math.sin(progress * Math.PI)
      const hand = actor.root.position.clone()
      const bob = Math.min(1, speed * 0.46)
      const offer = 0.5 + 0.5 * Math.sin(time * 2.73 + i + Math.sin(time * 1.16))
      const takeBack = action === 'attack' ? Math.sin(Math.PI * clamp(progress / 0.265)) : 0
      hand.y = 1.056 + 0.042 * offer - 0.035 * i - wind * 0.102 - 0.033 * takeBack
      if (action === 'family') {
        const gather = smooth(progress / 0.26) * smooth((0.61 - progress) / 0.23)
        hand.y += 0.145 * gather
        hand.addScaledVector(facing, -0.128 * gather)
      }
      hand.addScaledVector(facing, 0.292 + 0.039 * offer - wind * 0.149 - 0.051 * takeBack)
      hand.addScaledVector(
        side,
        0.205 + 0.024 * Math.cos(time * 2.52 + i) + 0.085 * wind + 0.033 * takeBack + 0.033 * bob,
      )
      if (action === 'dodge') hand.y -= 0.22 * lower
      if (action === 'feint') {
        hand.y -= 0.27 * lower
        hand.addScaledVector(facing, -0.1 * lower)
      }
      if (action === 'threat') {
        hand.y -= 0.19 * lower
        hand.addScaledVector(facing, -0.12 * lower)
      }
      if (action === 'stun') hand.addScaledVector(facing, -0.065 * (1 - progress))
      const contact = both ? 1 : action === 'dodge' ? 0 : reach
      const intercept = !both && !parry && action !== 'guard'
      const settle = both ? 1 : intercept ? smooth((contact - 0.051) / 0.679) : 0
      if (contact > 0) {
        hand.lerp(mid.clone().add(primary), contact)
        // Let the elbow lead in an arc; the wrist only straightens at
        // contact. A defending palm reaches the edge, not the printed face.
        const sweep = Math.sin(contact * Math.PI)
        hand.y += 0.049 * sweep
        hand.addScaledVector(side, 0.042 * sweep)
        if (action === 'guard') hand.addScaledVector(facing, -0.034 * contact)
      }
      let grip =
        isHolder || both ? 1 : action === 'guard' ? 0 : smooth((contact + 0.036) / 0.585) * smooth(contact / 0.133)
      let insert = 0
      if (special?.action === 'kid' && !['dodge', 'guard', 'parry'].includes(action)) {
        const age = special.age
        insert =
          p === special
            ? smooth((age - 0.31) / 0.45) * smooth((1.21 - age) / 0.22)
            : smooth((age - 0.53) / 0.31) * smooth((1.38 - age) / 0.34)
        hand.lerp(this.childPos.clone().add(primary), insert)
        grip = Math.max(grip, insert)
      }
      let otherHand = both ? mid.clone().add(offset(true)) : null
      let handshake = 0
      if (special?.action === 'shake' && !['dodge', 'guard'].includes(action)) {
        handshake = near * smooth(special.age / 0.3) * smooth((1.06 - special.age) / 0.23)
        const greet = this.center.clone().addScaledVector(normal, -0.095).addScaledVector(facing, -0.045)
        greet.y = 1.115 + 0.038 * Math.sin(special.age * 19)
        otherHand = actor.root.position.clone().addScaledVector(facing, 0.3).addScaledVector(side, -0.19)
        otherHand.y = 1.04
        otherHand.lerp(greet, handshake)
      }
      const phonation = title ? greeting(time, i === 1) : voice === i ? mouth : null
      actor.pose({
        action,
        progress,
        speed,
        time,
        dt,
        reset,
        carrying: isHolder,
        partner: arms[i].eyes,
        parcel: reset ? mid : this.packet.position,
        pressure: pressure * (i ? -1 : 1),
        receive: handoff && handoff !== p ? contact : 0,
        stoop: insert,
        fixedGrip: title ? 1 : f.tug ? smooth(p.age / 0.23) : 0,
        primaryBind: settle,
        support: settle && !title ? mid.clone().add(primary) : null,
        planeNormal: settle && !title ? new V(0, 0, 1).applyQuaternion(packet.quaternion) : null,
        edgeAxis: settle && !both ? across.clone().applyQuaternion(packet.quaternion) : null,
        // Roll the paper between the fingers during a withdrawal, but
        // maintain the opposed thumb and index grip on the owner's side.
        release:
          !isHolder && handoff === p && p.used
            ? clamp((p.age - p.contact) / 0.071) * smooth((p.duration - p.age) / 0.185)
            : 0,
        glance: clamp(glance, -0.62, 0.62),
        grip,
        gripRotation,
        otherRotation,
        handshake,
        otherHand,
        otherGrip: both ? 1 : 0,
        hand: isHolder || contact > 0 || insert > 0 ? hand : null,
        approach: isHolder ? 1 : Math.max(contact, insert),
        serious: p.mood === 'angry' && p.action === 'walk',
        slipper: p.slipper,
        seed: i * 0.87,
        talk: title ? phonation.level > 0.08 : voice === i,
        phonation,
        speechDt,
        listening: title ? greeting(time, i === 0).level : +(voice === 1 - i),
      })
      anchors.push(actor.primary.clone().sub(primary))
    }
    // Blend out the residual distance at the instant the packet changes
    // hands. Following the outgoing wrist throughout its recoil would pull
    // the paper back out from under the receiving thumb in slow motion.
    if (reset) this.blend = 0
    else if (this.owner !== f.owner) {
      this.blend = 0.094
      this.transferOffset = anchors[this.owner].clone().sub(anchors[f.owner])
    }
    this.owner = f.owner
    this.blend = Math.max(0, this.blend - dt)
    packet.position.copy(anchors[f.owner])
    if (this.blend) packet.position.addScaledVector(this.transferOffset, smooth(this.blend / 0.094))
    packet.bend(time, both ? 0.83 : reach * 0.6 + 0.15)
    this.light.position.copy(packet.position).z += 0.217
    this.ring.visible = !title
    this.ring.position.copy(cast[f.owner].root.position).y = 0.017
    this.ring.scale.setScalar(1 + 0.09 * Math.sin(time * 6))
  }
  cameraMove(f, time, dt, title, special, replay) {
    const { camera, center, portrait } = this
    const [a, b] = f.p
    const aspect = camera.aspect
    const span = Math.abs(b.x - a.x),
      depth = Math.abs(b.z - a.z)
    const angle = 0.06 * Math.sin(time * 0.63)
    const frustum = Math.tan((camera.fov * Math.PI) / 360)
    const focus = center.clone(),
      cam = center.clone()
    if (title) {
      const height = portrait ? Math.max(1.54, 1.91 / aspect) : Math.max(1.78, 3.04 / aspect)
      const z = height / (2 * frustum)
      const pan = portrait ? 0 : -height * aspect * 0.173
      cam.add(
        new V(pan + 0.13 * Math.sin(time * 0.35), 1.36 + 0.031 * Math.sin(time * 0.63), z + 0.03 * Math.cos(time)),
      )
      focus.add(new V(pan, portrait ? 0.41 : 1.04 + 0.07 * smooth((aspect - 1.63) / 0.55), 0))
    } else {
      const dist = distance(a, b)
      const zoom = !!special || f.tug || replay || f.slow > 0.12
      const close = zoom && dist < 2.75
      const h = Math.max(close ? 2.19 : 2.94, (span + 1.65) / aspect) + depth * 0.27
      const z = h / (2 * frustum)
      const orbit = angle + Math.sign(b.z - a.z) * 0.42 * smooth((depth - span * 0.31) / (0.54 + span * 0.58))
      const tilt = portrait ? 1.38 : 1.05
      focus.y = portrait ? 0.75 : 1
      cam.add(new V(orbit * z, focus.y + tilt + depth * 0.35, z))
      if (special && special.age < special.contact) {
        const progress = special.age / special.contact
        const push = smooth(progress / 0.3) * smooth((1 - progress) / 0.31)
        const target = vec(special, 1.28)
        switch (special.action) {
          case 'threat':
            focus.lerp(vec(special, 1.435), push)
            cam.lerp(target.addScaledVector(dir(special), 0.93).add(new V(0, 0.09, 0.88)), push)
            break
          case 'shake':
            focus.y += push * 0.13
            cam.z -= push * 0.85
            cam.x += push * 0.36
            break
          case 'kid':
            focus.lerp(this.childPos, push * 0.61)
            cam.y += push * 1.19
            cam.x -= 0.84 * push
            break
          case 'palm':
            cam.y -= push * 1.08
            cam.x += push * 0.94
            break
          case 'family':
            cam.z += push * 1.1
            cam.y += push * 1.5
            break
        }
      } else if (f.phase === 3) {
        cam.y -= 0.53
        if (!portrait) cam.z -= 0.44 * smooth((2.35 - span) / 0.86)
      }
      if (replay) cam.x += Math.sin(time * 1.28) * 0.72
    }
    const k = this.snap ? 1 : ease(dt, title ? 3 : special ? 16 : 8.7)
    this.camPos.lerp(cam, k)
    this.focus.lerp(focus, k)
    camera.position.copy(this.camPos)
    const amp = this.shake * (this.reducedMotion ? 0.1 : 1)
    camera.position.x += Math.sin(time * 103) * amp
    camera.position.y += Math.sin(time * 79) * amp
    this.shake *= Math.exp(-dt * 13)
    camera.lookAt(this.focus)
    camera.updateMatrixWorld()
    this.room.setCamera?.(camera)
    this.snap = false
  }
  draw(f, time, dt, title = false, replay = false, voice = -1, mouth = f.mouth) {
    const special = f.p.find((p) => specials.includes(p.action))
    this.center.lerpVectors(vec(f.p[0]), vec(f.p[1]), 0.5)
    this.room.update(time, dt)
    this.extras(f, time, dt, title, special)
    this.place(f, time, dt, title, special, voice, mouth)
    this.cameraMove(f, time, dt, title, special, replay)
    this.renderer.info.reset()
    if (this.level === 2)
      this.post.draw(this.scene, this.camera, this.camera.position.distanceTo(this.focus), title)
    else this.renderer.render(this.scene, this.camera)
  }
  screen(pos) {
    const v = pos.clone().project(this.camera)
    return [(v.x + 1) * innerWidth * 0.5, (1 - v.y) * innerHeight * 0.5]
  }
}
