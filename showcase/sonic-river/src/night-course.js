const { sin, cos, PI } = Math
const tau = 2 * PI

// World stations below use -Z. Items and times use the actual curved riding
// distance, including the steep descent and the floating boardwalk.
// Cubic spans are in (forward, height) metres. A broad crown lets the
// rider see the city before the fall. The near-vertical exit tangent carries
// through the lower arc instead of snapping directly back to horizontal.
const diveProfile = [
  [[0, 0], [82, 0], [91, 88], [149, 152]],
  [[149, 152], [207, 216], [288, 202], [302, 124]],
  [[302, 124], [316, 46], [344, 10], [430, 10]],
  [[430, 10], [480, 10], [530, 10], [580, 10]]
]
function dive(t) {
  const i = Math.min(3, Math.floor(t * 4))
  const u = t * 4 - i, v = 1 - u
  const [a, b, c, d] = diveProfile[i]
  const lerp = k => v ** 3 * a[k] + 3 * v * v * u * b[k] + 3 * v * u * u * c[k] + u ** 3 * d[k]
  return [0, lerp(1), lerp(0)]
}

export function nightRoute(road) {
  const { add, fork, event, crossing, cyclist, cruise, zone, arch, shift, line, warn, pad, sign, takeoff, ease } = road
  const posts = (offset, ...positions) => {
    for (const x of positions) event('post', road.total + offset, x)
  }
  const bank = t => ease(Math.min(1, 4 * t, 4 * (1 - t)))
  zone('xinyi', 'cycle')
  sign('xinyi')
  line(40, 0, 5, 14)
  pad(119, 0)
  cyclist(158, 1.7, 10.2, 329, '41')
  line(176, 0, 6, 15, -2.45)
  posts(275, 0, 2.2)
  crossing(417, -1, 1.65, 'runner')
  line(438, -2.45, 6, 16, 1.9)
  cruise(550)

  zone('dive', 'race')
  warn('dive', 163, 215)
  pad(road.total - 39, 0, 7.8)
  line(road.total + 57, 0, 7, 17)
  line(road.total + 309, 0, 6, 17)
  add('dive', 980, dive)
  zone('flyover', 'stone')
  warn('fork', 146, null, 1)
  line(road.total - 135, 0, 7, 16, 2.55)
  const viaduct = fork(510, 1,
    t => [115 * arch(t), 32 * arch(2 * t), -.37 * arch(t) * cos(tau * t)],
    t => [40 * arch(t), 9 * arch(t), .17 * arch(t) * cos(tau * t)])
  pad(viaduct.start + 132, 0, 6.8, true)
  line(viaduct.start + 220, 2.55, 8, 18, -2.4, true)
  line(viaduct.start + 76, 0, 8, 17, -2.15)
  pad(viaduct.start + 242, -2.2)
  line(road.total - 214, -2, 7, 19, 1.9)
  shift(260, 0, -10)

  zone('dome', 'race')
  sign('dome')
  cyclist(81, -1.66, 9.8, 259, '89')
  line(road.total + 101, 1, 6, 15, 2.25)
  // The four gates trace a slalom through the field. They are light
  // curtains, so missing one breaks the streak but never stops a ride.
  for (const [index, x] of [2.25, -2.25, 2.25, -2.25].entries()) {
    const d = road.total + 239 + 144 * index
    event('relay', d, x, { index })
    if (index < 3) line(d + 22, x, 7, 16, -x)
  }
  line(road.total + 715, -2.25, 6, 16, 0)
  cruise(870).arena = true

  zone('vertical', 'race')
  shift(155, 0, 30)
  warn('wall', 191, 160)
  pad(road.total - 75, 0, 7.6)
  line(road.total + 86, 0, 8, 16, 2.5)
  add('wall', 395, t => [-90 * arch(t), 13 * arch(t), 395 * t, -bank(t) * PI / 2])
  zone('rooftop', 'offshore')
  const first = takeoff(83, 140, .25, 265, 'rooftop')
  line(road.total - 25, 0, 6, 15, -2.5)
  pad(road.total + 115, -2.45)
  add('bends', 610, t => [78 * arch(t) * sin(tau * t), -(30 + first) * ease(t), 542 * t,
    -.43 * arch(t) * sin(tau * t)])

  // A long climb, then a brighter lantern-lined descent below the ridge.
  zone('ridge', 'forest')
  sign('ridge')
  warn('bends', 138)
  line(road.total + 61, 0, 6, 16, 2.5)
  cyclist(198, -.85, 8.1, 365, '12')
  line(road.total + 417, 2.6, 9, 14, -2.6)
  pad(road.total + 602, -2.5)
  add('bends', 1020, t => [80 * arch(t) * sin(4 * PI * t), 45 * ease(t) + 13 * arch(2 * t),
    770 * t, -.48 * arch(t) * sin(4 * PI * t)])
  zone('cavern', 'stone')
  line(road.total + 28, -2.4, 5, 16, 0)
  posts(124, -2.5, 2.5)
  line(road.total + 159, 0, 6, 17, 2.6)
  event('gate', road.total + 302)
  pad(road.total + 371, 2.65, 2.85)
  cruise(480).structure = 'cave'
  shift(270, 0, 18)
  zone('pass', 'forest')
  warn('fork', 217, null, -1)
  line(road.total - 160, 0, 8, 16, -2.65)
  const ridge = fork(530, -1,
    t => [130 * arch(t), 26 * arch(t), .43 * arch(t) * cos(tau * t)],
    t => [70 * arch(t), 5 * arch(t), -.28 * arch(t) * cos(tau * t)])
  line(ridge.start + 83, -2.5, 7, 17, 0, true)
  pad(ridge.start + 244, 0, 6.6, true)
  line(ridge.start + 117, 0, 6, 16, 2.5)
  pad(ridge.start + 245, 2.5)
  line(road.total - 216, 2.6, 7, 16, 0)
  warn('bends', 148)
  add('bends', 860, t => [73 * arch(t) * sin(3 * PI * t), -41 * ease(t) + 14 * arch(3 * t),
    670 * t, -.49 * arch(t) * sin(3 * PI * t)])
  zone('lanterns', 'ochre')
  cyclist(38, 1.9, 9.6, 231, '35')
  line(road.total + 45, -.5, 7, 14, -2.6)
  posts(173, 0, 2.15)
  line(road.total + 196, -2.6, 7, 15, 2.6)
  posts(349, -2.15, 0)
  cruise(400).structure = 'lanterns'
  zone('ravine', 'pier')
  shift(218, 0, 38 - 92 * .29 / 2)
  takeoff(92, 175, .29, 345, 'ravine')

  zone('tube', 'race')
  warn('tube', 64)
  pad(road.total - 26, 0, 7.8)
  // Lateral positions fan out radially in this section. Both senses of
  // rotation have their own chain so a rider can choose either wall.
  for (const side of [-1, 1]) {
    line(road.total + 96, side * .65, 10, 17, side * 3.85)
    line(road.total + 281, side * 3.85, 8, 17)
    line(road.total + 436, side * 3.85, 12, 17, side * .45)
  }
  add('tube', 750, t => [0, 0, 750 * t])
  shift(260, 0, -60)
  zone('dazhi', 'cycle')
  sign('dazhi')
  crossing(101, 1, 1.42, 'commuter')
  line(road.total + 150, 0, 6, 16, -2.6)
  event('gate', road.total + 280)
  cyclist(311, 1.45, 8.6, 449, '53')
  cruise(490)

  zone('keelung', 'offshore')
  shift(399, 0, 20)
  takeoff(106, 225, .33, 340, 'keelung')
  zone('levee', 'cycle')
  shift(290, 0, 2.8 - (20 + 106 * .33 / 2))
  sign('levee', 36)
  line(road.total + 42, 0, 8, 17, -2.1)
  cyclist(102, 1.76, 9.3, 267, '26')
  pad(road.total + 208, -2.1)
  line(road.total + 257, -2.1, 8, 17, 0)
  cruise(440).structure = 'levee'
  zone('pontoon', 'pier')
  warn('pontoon', 142)
  line(road.total + 22, 0, 7, 16, 2.4)
  line(road.total + 159, 2.4, 9, 17, -2.4)
  line(road.total + 326, -2.4, 7, 16, 0)
  const floating = add('pontoon', 545, t => [
    55 * arch(t), -bank(t) * (1.22 + 1.06 * arch(4 * t)), 440 * t,
    -.1 * arch(t) * cos(tau * t)
  ])
  // These windows end on the three wave crests. With a 114 m/s top
  // speed there is still time to land before the next jump window.
  for (const t of [.25, .5, .75]) {
    event('crest', floating.start + floating.main.size * t)
  }
  zone('rainbow', 'cycle')
  pad(road.total + 43, 0, 4)
  line(road.total + 97, 0, 7, 18, 2.5)
  cruise(260).structure = 'levee'
  shift(300, 0, -2.8)
  zone('market', 'cycle')
  sign('market')
  cyclist(55, -1.8, 10.5, 225, '62')
  line(road.total + 57, 0, 6, 15, 2.6)
  posts(174, -2.3, 0)
  line(road.total + 203, 2.6, 7, 15, -2.6)
  event('gate', road.total + 342)
  pad(road.total + 410, 0, 8)
  line(road.total + 448, 0, 7, 18)
  cruise(600)
}
