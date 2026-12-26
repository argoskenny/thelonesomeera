const { PI, cos, sin } = Math
const tau = PI * 2

// The scenery is surveyed in forward metres (-Z). All challenges use the
// integrated length of the path, so a bank, a climb or a roll costs time.
export function sunsetRoute(road) {
  const { add, fork, event, crossing, cyclist, cruise, zone, arch, shift, line, warn, pad, sign, takeoff, ease } = road
  const cells = (offset, x, to = x, n = 7) => line(road.total + offset, x, n, 17, to)
  const boost = (offset, x = 0, w = 3.6) => pad(road.total + offset, x, w)
  const posts = (offset, ...xs) => xs.forEach(x => event('post', road.total + offset, x))
  const chicane = (span, width, rise, waves, bank, climb = 0, crown = 0) =>
    add('bends', span * 1.3, t => {
      const bend = arch(t) * sin(PI * waves * t)
      return [width * bend, climb * ease(t) + rise * arch(t * 2) + crown * arch(t), span * t, -bank * bend]
    })
  function express(span, side, width, height, short, bank) {
    warn('fork', 186, null, side)
    cells(-150, 0, side * 2.5, 8)
    const s = fork(span, side,
      t => [width * arch(t), height * arch(t), -side * bank * arch(t) * cos(tau * t)],
      t => [short * arch(t), .36 * height * arch(2 * t), side * .25 * arch(t) * cos(tau * t)])
    line(s.start + 92, 0, 9, 18, -side * 2.5)
    pad(s.start + 262, -side * 2.5)
    line(s.start + 97, side * 2.45, 8, 18, 0, true)
    pad(s.start + 245, 0, 6.6, true)
    line(s.end - 219, -side * 2.5, 8, 18, 0)
    return s
  }

  // Cross the same world station twice, with different lanes at the foot.
  // In Shilin the taller loop narrows towards the crown between buildings.
  function vertical(name, offset, radius, rise, taper) {
    zone(name, 'race')
    warn('loop', 212, 180)
    boost(-80, 0, 7.8)
    const s = add('loop', tau * rise, t => {
      const a = tau * t
      return [offset * ease(t), rise * (1 - cos(a)), radius * sin(a) * (1 - taper * arch(t))]
    })
    s.guideLights = 0xffaf39
    line(s.start + 43, 0, 8, 17, Math.sign(offset) * 2.25)
    line(s.end - 157, Math.sign(offset) * 2.25, 7, 17, 0)
  }

  // A left-hand climb circles the radar station. A right-hand descent
  // wraps the lighthouse, with a lower deck just above the waves.
  function helix(name, radius, height, side) {
    zone(name, 'pier')
    warn('spiral', 198)
    boost(-61, 0, 7.6)
    const s = add('spiral', tau * radius, t => {
      const a = t * tau
      return [side * radius * (1 - cos(a)), height * ease(t), radius * sin(a),
        side * .56 * ease(Math.min(1, t * 9, (1 - t) * 9))]
    })
    s.guideLights = height < 0 ? 0x35ebff : 0xffc964
    line(s.start + 47, 0, 8, 17, 2.55 * side)
    pad(s.start + s.main.size * .52, 2.55 * side)
    line(s.end - 134, 2.55 * side, 7, 17, 0)
    // The upper deck and its approach bridge the lower road without piers.
    if (height < 0) s.freeStart = 58
    else s.freeEnd = 58
  }

  zone('station', 'stone')
  sign('station', 53)
  cells(42, 0, 0, 5)
  boost(125)
  cyclist(147, -1.68, 9.8, 300, '18')
  cells(183, 0, 2.45)
  posts(302, -2.3, 0)
  crossing(389, 1, 1.45, 'commuter')
  cruise(420)
  cells(21, 2.45, -2.5)
  boost(158, -2.5)
  cyclist(212, 1.26, 10.7, 373, '35')
  cells(266, -2.45, .5, 10)
  chicane(570, 55, 15, 3, .36, 0, 3)
  cells(30, 0, 2.6)
  event('gate', road.total + 194)
  cruise(260)

  // 1250–3400. Run along the top of the flood wall and vault the marina.
  zone('quay', 'cycle')
  sign('quay')
  boost(63, 2.5)
  cells(116, 2.5, -2.6)
  shift(255, 0, 4)
  cyclist(9, 1.83, 10.5, 121, '41')
  cells(38, -2.5, 0)
  cruise(344)
  vertical('riverLoop', -25, 59, 59, 0)
  shift(353, -34, 7, -.33)
  zone('marina', 'pier')
  const wharf = takeoff(85, 161, .27, 304, 'marina')
  cells(7, 0, 2.45)
  boost(146, 2.45)
  cyclist(131, -.65, 9.5, 286, '68')
  shift(386, 59, -11 - wharf, .41)
  crossing(134, -1, 1.56, 'runner')
  cruise(262)

  zone('grand', 'ochre')
  sign('grand')
  cells(59, 0, -2.6)
  posts(202, 0, 2.3)
  boost(257, -2.5)
  cruise(350)
  cyclist(52, -1.48, 9.6, 201, '89')
  cells(86, 0, 2.5, 9)
  cells(296, 2.5, 0, 6)
  // A short urban hop lines up exactly with the raised tunnel portal.
  add('bends', 630, t => [-120 * arch(t), 29 * arch(t) + (13 - 60 * .183 / 2) * ease(t),
    510 * t, -.58 * arch(t) * cos(tau * t)])
  zone('portalJump', 'stone')
  takeoff(60, 89, .183, 191, 'portalJump')
  zone('ziqiang', 'race')
  cells(50, 0, -2.5)
  event('gate', road.total + 237)
  cells(259, -1.5, 2.56, 9)
  cyclist(326, -.79, 9.3, 436, '14')
  boost(427, 2.55)
  cyclist(448, .62, 10.2, 668, '24')
  cells(530, -2.55, -1)
  cruise(720).structure = 'ziqiang'

  zone('shilin', 'stone')
  cyclist(101, 2.2, 10.7, 228, '73')
  shift(258, 0, -13)
  sign('metro')
  crossing(143, 1, 1.6, 'backpacker')
  cells(189, .2, -2.55)
  cruise(309)
  cells(39, -2.55, 0)
  shift(278, 0, 16)
  express(648, 1, 119, 33, 48, .54)
  cells(59, 2.5, 0, 5)
  shift(227, 0, 13)
  vertical('skyLoop', 32, 65, 78, .27)
  shift(160, -32, -29, -.31)

  zone('palace', 'ochre')
  sign('palace')
  cyclist(63, -1.6, 8.4, 211, '12')
  cells(81, 0, 2.5)
  posts(253, 0, -2.2)
  crossing(364, -1, 1.49, 'hiker')
  cruise(410)
  boost(36, 2.5)
  cells(123, 2.56, -2.56, 9)
  cyclist(254, 1.48, 8.5, 443, '32')
  cells(367, -2.56, 0)
  add('bends', 600, t => [100 * arch(t), 12 * arch(t), 540 * t, .48 * arch(t) * cos(tau * t)])
  cruise(170)

  zone('yangming', 'forest')
  sign('yangming')
  cells(39, 0, -2.55)
  cyclist(98, 1.34, 8.3, 217, '53')
  boost(173, -2.5)
  cells(206, -2.56, 0, 6)
  chicane(443, -63, 10, 2, -.54, 103 - 74 * .232 / 2)
  zone('valleyJump', 'forest')
  takeoff(74, 141, .232, 217, 'valleyJump')
  zone('sulfur', 'forest')
  boost(31)
  shift(269, 0, 21)
  express(680, -1, 137, 41, 63, .68)
  cells(63, -2.55, 0, 5)
  shift(236, 0, 10)
  helix('radar', 76, 48, -1)
  shift(75, 0, 3).freeStart = 55
  zone('downhill', 'race')
  warn('bends', 66)
  cells(43, -2.5, 2.5)
  cells(331, 2.5, -2.5, 10)
  boost(541, -2.45)
  cyclist(655, .61, 9.4, 799, '76')
  cells(746, -2.5, 2.55, 9)
  cyclist(854, -1.2, 10.7, 1065, '55')
  chicane(959, 119, 12, 5, .72, -153)
  cruise(286)

  zone('cape', 'pier')
  sign('cape')
  cells(53, 0, 2.55)
  shift(375, -37, 20, -.3).freeEnd = 55
  helix('beacon', 63, -44, 1)
  shift(63, 0, -2)
  cells(48, 2.55, -2.55)
  cyclist(239, 1.72, 10.2, 431, '26')
  cells(446, -2.55, 2.5, 9)
  chicane(777, 50, 11, 4, .44)
  shift(385, 37, 6, .2)
  zone('cove', 'offshore')
  const bay = takeoff(96, 195, .303, 339, 'cove')
  cells(3, 0, -2.55)
  boost(134, -2.55)
  shift(340, -66, -8 - bay, -.39)
  zone('fishing', 'pier')
  cyclist(29, 1.86, 9.8, 230, '62')
  cells(47, -2.55, 0)
  cruise(230)
  shift(300, 66, 14, .4)

  zone('openSea', 'offshore')
  const ocean = takeoff(118, 261, .367, 381, 'openSea')
  shift(130, 0, 8)
  zone('seaRoll', 'offshore')
  warn('roll', 179, 195)
  boost(-67, 0, 7.8)
  cells(59, 0, -2.45)
  cells(200, -2.45, 0, 6)
  add('roll', 460, t => [-35 * arch(t), 17 * arch(t) - (17 + ocean) * ease(t), 310 * t, tau * ease(t)])
    .guideLights = 0x3ceaff
  zone('islets', 'pier')
  sign('islets')
  cyclist(59, .85, 8.9, 194, '64')
  cells(55, -1.25, -2.5, 9)
  posts(228, 0, 2.35)
  cells(258, -2.5, 2.5, 8)
  boost(411, 2.5)
  add('ramp', 740, t => [0, 20 * arch(t) + 6 * arch(3 * t) + 7 * ease(t), 740 * t])
  zone('islandJump', 'race')
  takeoff(88, 170, .25, 202, 'islandJump')

  // The long cosine climb has a continuous tangent through the injector.
  // Mark its precise distance on the integrated curve, not on the Z axis.
  zone('skyward', 'ion')
  const ascent = add('ascent', 3000, t => [0, 2050 * (1 - cos(PI * t)) / 2, 1800 * t])
  const coil = ascent.start + ascent.main.size * .36
  ascent.ignition = coil
  event('warning', coil - 365, 0, { label: 'coil', until: coil })
  event('ignition', coil)
  line(ascent.start + 72, 0, 9, 16, -2.48)
  pad(ascent.start + 243, -2.48)
  line(ascent.start + 312, -2.5, 10, 16, 2.5)
  line(ascent.start + 510, 2.5, 10, 16, 0)
  pad(coil - 187, 0, 7.8)

  zone('orbit', 'orbital')
  cells(73, 0, 2.55)
  boost(216, 2.55)
  add('orbit', 620, t => [113 * arch(t), -87 * arch(t), 510 * t, .91 * arch(t) * cos(tau * t)])
  zone('centrifuge', 'ion')
  warn('roll', 185, 195)
  boost(-68, 0, 7.8)
  cells(81, 0, 0, 9)
  cells(488, 0, -2.5, 9)
  // Spiral around a longitudinal habitat, ending back on the outside rim.
  add('roll', 950, t => {
    const a = tau * ease(t)
    return [72 * sin(a), 72 * (1 - cos(a)), 685 * t, -a]
  })
  zone('arrays', 'orbital')
  cruise(249)
  express(690, 1, 151, 83, 43, .84)
  zone('zeroG', 'ion')
  warn('zeroG', 7)
  // Blue strips indicate takeoff. The suspended cells sit at apogee at
  // cruising speed and allow an early or late jump at boost speed.
  for (const [i, x] of [0, 2.45, -2.45].entries()) {
    const at = road.total + 127 + i * 252
    event('uplink', at, x)
    cells(14 + i * 252, i === 0 ? 0 : i === 1 ? 0 : 2.45, x, 5)
  }
  cruise(827)
  zone('docking', 'orbital')
  cells(55, -2.5, 2.5, 8)
  boost(193, 2.52)
  chicane(482, -72, -25, 2, -.72)
  cells(22, 2.5, 0)
  boost(167, 0, 8)
  cruise(317)
}
