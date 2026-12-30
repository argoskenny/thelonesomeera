import { dist } from './navigation.js'

// The chair backs are 1.54 m from the centre of each setting. Both the
// restaurant and the simulation use the same coordinates and table indices.
export const diningSpots = [
  { x: -4.25, z: -6.04 },
  { x: 4.25, z: -6.04 },
  { x: -3.73, z: -0.6 },
  { x: 3.73, z: -0.6 },
]
export const seatRadius = 1.29
const reach = seatRadius + 0.25 + 0.33

export function launch(p, kind, x, z, fromPlayer, isPlayer) {
  const heavy = kind !== 'strike'
  const spin = kind === 'spin'
  const scale = (fromPlayer ? 1 : isPlayer ? 0.78 : 0.85) / Math.sqrt(p.mass)
  const speed = ((spin ? 10.5 : heavy ? 9.75 : 7.2) * scale) / Math.max(0.001, Math.hypot(x, z))
  p.kx = speed * x
  p.kz = speed * z
  const duration = (spin ? 0.68 : heavy ? 0.59 : 0.29) * Math.sqrt(scale)
  const recovery = heavy ? (isPlayer ? 0.24 : 0.34) : 0.14
  p.stun = duration + recovery
  p.immune = p.stun + (isPlayer ? 0.76 : 0.21)
  p.flight = {
    x,
    z,
    kind,
    heavy,
    fromPlayer,
    duration,
    recovery,
    peak: (spin ? 1.35 : heavy ? 1.09 : 0.31) * scale,
    age: 0,
    height: 0,
    landed: false,
    bounced: false,
  }
}

export function advanceFlight(p, dt, emit) {
  const f = p.flight
  if (!f) return
  if (!p.stun) {
    p.flight = null
    p.kx = p.kz = 0
    return
  }
  f.age += dt
  const a = Math.min(1, f.age / f.duration)
  f.height = 4 * f.peak * a * (1 - a)
  if (a === 1 && !f.landed) {
    f.landed = true
    p.kx *= 0.45
    p.kz *= 0.45
    if (f.heavy) emit('land', p)
  }
}

// Resolve the nearest edge of an upright setting. A body flies into the
// chairs, gives up some momentum to the table, then slides off to one side.
// Keep wreckage outside the blocking geometry so a fallen guest can get up.
export function tableContact(game, p) {
  const { flight: f } = p
  const drive = p.dash || (f && !f.landed && (f.heavy || f.fromPlayer))
  for (const table of game.tables) {
    if (table.down) continue
    const d = dist(p, table)
    if (d >= reach) continue
    const x = d ? (table.x - p.x) / d : Math.sign(table.x),
      z = d ? (table.z - p.z) / d : 0
    p.x -= x * (reach - d)
    p.z -= z * (reach - d)
    if (!drive) continue
    const vx = p.dash ? 9.7 * Math.sin(p.yaw) : p.kx
    const vz = p.dash ? 9.7 * Math.cos(p.yaw) : p.kz
    const speed = vx * x + vz * z
    if (speed < 1.6) continue
    table.down = true
    const mine = f ? f.fromPlayer : p === game.p
    if (mine) {
      game.stats.tables++
      if (game.stats.tables === 1) {
        game.reactionAt = Math.max(game.nextLine, game.time + 0.67)
        game.nextLine = game.reactionAt
      }
    }
    game.emit('crash', { index: table.index, x, z, speed, mine, actor: p })
    if (f) {
      p.kx = (vx - 0.52 * speed * x) * 0.69
      p.kz = (vz - 0.52 * speed * z) * 0.69
      f.bounced = true
    } else {
      p.dash = 0
      p.vx = -x
      p.vz = -z
    }
  }
}
