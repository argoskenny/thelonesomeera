// The six mechanisms have more screen time than a single camera movement.
// Coordinate pairs are [scroll distance, film time]. Equal times hold a shot
// while scrolling, leaving room to select small parts without trapping input.
export const mechanisms = ['brakes', 'suspension', 'battery', 'motor', 'reduction', 'wing'] as const
export type Mechanism = (typeof mechanisms)[number]
export const cue = (i: number) => 2 + i / 8
const stops = [
  [0, 0],
  [1.78, 1.78],
  ...mechanisms.flatMap((_, i) => [
    [2.08 + i * 0.68, cue(i)],
    [2.36 + i * 0.68, cue(i)],
  ]),
  [6.04, 2.78],
  [6.85, 3.59],
  [7.07, 4],
  [7.52, 4],
  [7.75, 4.49],
  [8.26, 5],
]
const total = stops[stops.length - 1][0]

// Direct links into the film stay on the unlisted demo's own URL.
export function engineeringTime(hash: string) {
  if (hash === '#engineering') return cue(0)
  const index = mechanisms.findIndex((key) => hash === '#engineering/' + key)
  return index < 0 ? null : cue(index)
}

export function filmTime(fraction: number) {
  const x = Math.min(1, Math.max(0, fraction)) * total
  const i = stops.findIndex(([s]) => s >= x)
  if (i <= 0) return 0
  const [start, a] = stops[i - 1]
  const [end, b] = stops[i]
  return a + ((x - start) * (b - a)) / (end - start)
}

export function scrollFraction(time: number) {
  const i = stops.findIndex(([, p]) => p >= time)
  if (i <= 0) return i === 0 ? 0 : 1
  const [start, a] = stops[i - 1]
  const [end, b] = stops[i]
  if (time === b && stops[i + 1]?.[1] === b) return (end + stops[i + 1][0]) / (2 * total)
  return (start + ((time - a) * (end - start)) / (b - a)) / total
}

export const systemAt = (p: number) => Math.max(0, Math.min(mechanisms.length - 1, Math.round((p - 2) * 8)))

export function createInspection() {
  return {
    system: 0,
    part: 0,
    focus: 0,
    yaw: 0,
    pitch: 0,
    // A null value hands the explosion back to the scroll choreography.
    spread: null as number | null,
  }
}
export type Inspection = ReturnType<typeof createInspection>
