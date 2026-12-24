import { Game } from './game.js'

export function operatorName(value) {
  if (typeof value !== 'string') return ''
  const name = value.normalize('NFKC').trim().replace(/ +/g, ' ')
  return /^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,11}$/u.test(name) ? name : ''
}

// Record inputs, not scores. Use the same microseconds and micrometres in both
// simulations so the replay stays compact even on high refresh rate screens.
const scale = 1e6
export class RankedGame extends Game {
  trace = []

  pour(on) {
    if (this.state === 'playing' && on !== this.pressed) this.trace.push(on)
    super.pour(on)
  }

  pause() {
    if (this.state === 'playing') this.trace.push(null)
    super.pause()
  }

  step(dt) {
    if (this.state !== 'playing' || dt <= 0) return
    const time = Math.round(dt * scale)
    if (!time) return
    if (this.pressed) {
      const x = Math.round(this.baseX * scale)
      const z = Math.round(this.baseZ * scale)
      this.aim(x / scale, z / scale)
      this.trace.push([time, x, z])
    } else {
      this.trace.push(time)
    }
    super.step(time / scale)
  }
}

export function replay(level, trace) {
  if (!Array.isArray(trace) || trace.length > 40000) return null
  const game = new Game(level)
  for (const input of trace) {
    if (game.state !== 'playing') return null
    if (typeof input === 'boolean') {
      game.pour(input)
    } else if (input === null) {
      game.pause()
      game.resume()
    } else {
      let time = input
      if (game.pressed) {
        if (!Array.isArray(input) || input.length !== 3 || !input.every(Number.isSafeInteger)) return null
        time = input[0]
        game.aim(input[1] / scale, input[2] / scale)
      }
      if (!Number.isSafeInteger(time) || time <= 0) return null
      game.step(time / scale)
    }
  }
  return game.state === 'finished' && game.completed + game.failed > 0 ? game.score : null
}
