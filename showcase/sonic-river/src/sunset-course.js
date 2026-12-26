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
  function vertical(offset, radius, rise, taper, lean = 0, lights = 0xffaf39) {
    warn('loop', 212, 180)
    boost(-80, 0, 7.8)
    const s = add('loop', tau * rise, t => {
      const a = tau * t
      const height = 1 - cos(a)
      return [offset * ease(t) + lean * height, rise * height,
        radius * sin(a) * (1 - taper * arch(t)), -Math.atan2(lean, rise) * arch(t)]
    })
    s.guideLights = lights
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
  zone('riverLoop', 'race')
  vertical(-25, 59, 59, 0)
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
  zone('skyLoop', 'race')
  vertical(32, 65, 78, .27)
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
  shift(150, 0, 21)
  express(465, -1, 94, 36, 46, .62)
  cells(63, -2.55, 0, 5)
  shift(185, 0, 10)
  helix('radar', 76, 48, -1)
  shift(75, 0, 3).freeStart = 55
  zone('downhill', 'race')
  warn('bends', 66)
  cells(43, -2.5, 2.5)
  cells(201, 2.5, -2.5, 9)
  boost(384, -2.45)
  cyclist(440, .61, 9.4, 584, '76')
  cells(531, -2.5, 2.55, 9)
  cyclist(639, -1.2, 10.7, 850, '55')
  chicane(770, 89, 12, 4, .66, -153)
  cruise(80)

  zone('cape', 'pier')
  sign('cape')
  cells(53, 0, 2.55)
  shift(310, -37, 20, -.3).freeEnd = 55
  helix('beacon', 63, -44, 1)
  shift(63, 0, -2)
  cells(48, 2.55, -2.55)
  cyclist(239, 1.72, 10.2, 431, '26')
  cells(436, -2.55, 2.5, 7)
  chicane(557, 43, 10, 3, .47)
  shift(210, 37, 6, .2)
  zone('cove', 'offshore')
  const bay = takeoff(78, 155, .233, 216, 'cove')
  cells(3, 0, -2.55)
  boost(134, -2.55)
  shift(240, -66, -8 - bay, -.39)
  zone('fishing', 'pier')
  cyclist(29, 1.86, 9.8, 230, '62')
  cells(47, -2.55, 0)
  cruise(230)
  shift(211, 66, 14, .4)

  zone('openSea', 'offshore')
  const ocean = takeoff(118, 261, .367, 286, 'openSea')
  shift(95, 0, 8)
  zone('seaRoll', 'offshore')
  warn('roll', 179, 195)
  boost(-67, 0, 7.8)
  cells(59, 0, -2.45)
  cells(200, -2.45, 0, 6)
  add('roll', 460, t => [-35 * arch(t), 17 * arch(t) - (17 + ocean) * ease(t), 270 * t, tau * ease(t)])
    .guideLights = 0x3ceaff
  zone('islets', 'pier')
  sign('islets')
  cyclist(59, .85, 8.9, 194, '64')
  cells(55, -1.25, -2.5, 9)
  posts(228, 0, 2.35)
  cells(251, -2.5, 2.5, 5)
  boost(360, 2.5)
  add('ramp', 460, t => [0, 15 * arch(t) + 4 * arch(2 * t) + 7 * ease(t), 460 * t])
  zone('islandJump', 'race')
  takeoff(74, 140, .207, 184, 'islandJump')

  // The long cosine climb has a continuous tangent through the injector.
  // Mark its precise distance on the integrated curve, not on the Z axis.
  zone('skyward', 'ion')
  const ascent = add('ascent', 1400, t => [0, 865 * (1 - cos(PI * t)) / 2, 730 * t])
  const coil = ascent.start + ascent.main.size * .36
  ascent.ignition = coil
  event('warning', coil - 365, 0, { label: 'coil', until: coil })
  event('ignition', coil)
  line(ascent.start + 43, 0, 6, 14, -2.48)
  pad(ascent.start + 148, -2.48)
  line(ascent.start + 175, -2.5, 6, 14, 0)
  line(ascent.start + 308, 0, 5, 14, 0)
  pad(coil - 149, 0, 7.8)

  zone('orbit', 'orbital')
  cells(73, 0, 2.55)
  boost(216, 2.55)
  add('orbit', 365, t => [59 * arch(t), -47 * arch(t), 295 * t, .79 * arch(t) * cos(tau * t)])
  zone('centrifuge', 'ion')
  warn('roll', 185, 195)
  boost(-68, 0, 7.8)
  cells(81, 0, 0, 9)
  cells(323, 0, -2.5, 8)
  // Spiral around a longitudinal habitat, ending back on the outside rim.
  add('roll', 630, t => {
    const a = tau * ease(t)
    return [57 * sin(a), 57 * (1 - cos(a)), 437 * t, -a]
  })
  zone('arrays', 'orbital')
  cruise(97)
  express(459, 1, 104, 52, 34, .75)
  zone('zeroG', 'ion')
  warn('zeroG', 7)
  // Blue strips indicate takeoff. The suspended cells sit at apogee at
  // cruising speed and allow an early or late jump at boost speed.
  for (const [i, x] of [0, 2.45, -2.45].entries()) {
    const at = road.total + 121 + i * 229
    event('uplink', at, x)
    cells(10 + i * 229, i === 0 ? 0 : i === 1 ? 0 : 2.45, x, 5)
  }
  cruise(692)

  zone('lunarLoop', 'ion')
  cells(18, -2.45, 0, 6)
  shift(148, -16, 0, -.17)
  vertical(32, 70, 74, .13, 0, 0x81eeff)
  cells(36, 0, -2.4, 7)
  boost(172, -2.4)
  add('orbit', 355, t => [36 * arch(t), -30 * arch(t), 321 * t, .52 * arch(t) * cos(tau * t)])

  // Two climbing half-turns, separated by a level straight looking back
  // along +Z at Earth. The upper deck flies over the approach on exit.
  zone('earthrise', 'orbital')
  warn('spiral', 190)
  const radius = 86, half = PI * radius, back = 291
  const span = 2 * half + back
  const flyby = add('spiral', span, t => {
    const d = span * t
    const straight = Math.max(0, Math.min(back, d - half))
    const turn = (d - straight) / half
    const a = PI * turn
    const y = 48 * (ease(Math.min(turn, 1)) + ease(Math.max(turn - 1, 0)))
    return [-radius * (1 - cos(a)), y, radius * sin(a) - straight, -.82 * arch(turn)]
  })
  flyby.guideLights = 0xffca68
  line(flyby.start + 45, -2.4, 11, 18, 0)
  line(flyby.start + flyby.main.size / 2 - 106, 0, 12, 18, 2.4)
  pad(flyby.end - 287, 2.4)
  line(flyby.end - 199, 2.4, 9, 18, 0)
  cells(17, 0, 2.45, 7)
  boost(141, 2.45)
  cruise(282)

  // Opposed oblique loops, each with a clear run-up for recovery.
  zone('twinArcs', 'ion')
  cells(16, 2.45, 0, 7)
  shift(200, 0, -96)
  vertical(-32, 66, 66, .06, -25, 0xffb047)
  cells(39, 0, 0, 6)
  cruise(189)
  vertical(32, 72, 82, .23, 32, 0x55ecff)
  shift(149, -16, 0, -.16)

  zone('docking', 'orbital')
  cells(55, -2.5, 2.5, 8)
  boost(193, 2.52)
  chicane(351, -48, -17, 2, -.67)
  zone('terminal', 'orbital')
  cells(22, 2.5, 0)
  boost(167, 0, 8)
  // Close the measured racing line at 25 km after integrating the banked curves.
  cruise(25000 - road.total)
}
