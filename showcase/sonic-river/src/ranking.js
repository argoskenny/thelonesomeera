import { createCourse } from './course.js'
import { newRace, step, tick } from './race.js'

export const courses = ['day', 'night', 'sunset']
// Archive the previous layouts in their own slots. Only 25 km runs count for this board.
export const recordSlot = stage => stage === 'sunset' ? 'sunset-v4' : stage
export const guest = '無名車手'
export function riderName(value) {
  if (typeof value !== 'string') return ''
  const clean = value.normalize('NFKC').replace(/[\p{Cc}\p{Cf}<>]/gu, '').trim().replace(/\s+/gu, ' ')
  return Array.from(clean).slice(0, 16).join('').trim() || guest
}

// A run stores the five held buttons in the low bits, and the number of
// identical 120 Hz ticks above them. No render timings or positions are sent.
export const maxTicks = 30 * 60 / step
export function record(trace, input) {
  const mask = +input.left | input.right << 1 | input.brake << 2 | input.boost << 3 | input.jump << 4
  const i = trace.length - 1
  if (i >= 0 && (trace[i] & 31) === mask) trace[i] += 32
  else trace.push(32 + mask)
}

const tracks = new Map()
export function replay(stage, trace) {
  if (!courses.includes(stage) || !Array.isArray(trace) || !trace.length || trace.length > maxTicks) return null
  let ticks = 0
  for (const run of trace) {
    if (!Number.isInteger(run) || run < 32 || run > maxTicks * 32 + 31) return null
    ticks += run >> 5
    if (ticks > maxTicks) return null
  }
  if (ticks < 60 / step) return null
  if (!tracks.has(stage)) tracks.set(stage, createCourse(stage))
  const course = tracks.get(stage)
  const race = newRace()
  for (const run of trace) {
    const input = { left: !!(run & 1), right: !!(run & 2), brake: !!(run & 4), boost: !!(run & 8), jump: false }
    for (let i = run >> 5; i; i--) {
      if (race.finished) return null
      input.jump = !!(run & 16)
      tick(race, input, course)
    }
  }
  // Store exactly the hundredths shown by the in-game stopwatch.
  return race.finished ? Math.floor(race.time * 100) : null
}
