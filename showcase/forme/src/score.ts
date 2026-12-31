// One reversible coordinate for DOM, lens position, joinery and daylight.
// A beat is roughly one viewport of vertical travel.
export const END = 17.8
export const GALLERY = 6.4
export const HOME = 13
export const STOPS = [0, 2.3, 5.05, GALLERY, HOME, END]
export const HOURS = [6.25, 14, 18.5, 21.75]
export const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(n, hi))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
// Keep the user's accumulated turns while dragging. Pick the equivalent
// angle nearest the current pose when sliding into a fixed view.
export function nearestAngle(from: number, target: number) {
  const d = target - from
  return from + Math.atan2(Math.sin(d), Math.cos(d))
}
export const ramp = (a: number, b: number, n: number) => clamp((n - a) / (b - a))
export function ease(a: number, b: number, n: number) {
  const t = ramp(a, b, n)
  return t * t * (3 - 2 * t)
}
export function sequence(t: number, ...samples: number[]) {
  const i = Math.floor(clamp(t, 0, samples.length - 2))
  return mix(samples[i], samples[i + 1], clamp(t - i))
}
const minutesOfDay = (day: number) => Math.round(sequence(day, ...HOURS) * 60)
export function periodOfDay(day: number) {
  const minutes = minutesOfDay(day)
  return minutes < 12 * 60 ? 0 : minutes < 17 * 60 ? 1 : minutes < 19.5 * 60 ? 2 : 3
}
export function timeOfDay(day: number) {
  const minutes = minutesOfDay(day)
  return digits(Math.floor(minutes / 60)) + ':' + digits(minutes % 60)
}
export function digits(n: number) {
  return String(n).padStart(2, '0')
}
// After a short gesture, complete the next step instead of snapping back to
// the same item. Keep both ends open so a wheel can always leave the gallery.
export function settle(start: number, current: number) {
  const from = start - GALLERY,
    end = current - GALLERY
  if (Math.abs(end - Math.round(end)) < 0.014 || end < -0.28 || end > 5.28) return
  const delta = end - from
  if ((end < 0 && delta < 0) || (end > 5 && delta > 0)) return
  let nearest = Math.round(end)
  if (Math.abs(delta) > 0.05 && Math.abs(from - nearest) < 0.12) nearest += Math.sign(delta)
  return GALLERY + clamp(nearest, 0, 5)
}
export function score(t: number, quiet = false) {
  const chapter = t < 0.9 ? 0 : t < 4.25 ? 1 : t < 5.97 ? 2 : t < 12.39 ? 3 : t < 16.5 ? 4 : 5
  if (quiet) {
    if (chapter === 3) t = GALLERY + clamp(Math.round(t - GALLERY), 0, 5)
    else if (chapter === 4) t = clamp(t, HOME, HOME + 3)
    else t = STOPS[chapter]
  }
  const position = clamp(t - GALLERY, 0, 5)
  const index = Math.round(position)
  const day = clamp(t - HOME, 0, 3)
  const spread = (i: number) =>
    ease(1.03 + i * 0.096, 1.8 + i * 0.084, t) * (1 - ease(2.65 + (4 - i) * 0.07, 3.38 + (4 - i) * 0.07, t))
  return {
    t,
    chapter,
    position,
    index,
    day,
    quiet,
    spread: [spread(0), spread(1), spread(2), spread(3), spread(4)],
    title: ease(0.04, 0.8, t),
    studio: ease(0.44, 1.25, t),
    anatomy: ease(1.33, 2.07, t) * ease(3.37, 2.64, t),
    macro: ease(3.58, 4.51, t),
    surface: ease(4.23, 4.71, t) * ease(6.31, 5.58, t),
    gallery: ease(5.57, 6.38, t),
    enter: ease(11.57, 12.99, t),
    portal: ease(12.025, 12.36, t) * ease(12.91, 12.425, t),
    room: ease(12.12, 12.68, t),
    pull: ease(16, 17.58, t),
    end: ease(16.96, 17.72, t),
  }
}
export type Score = ReturnType<typeof score>
