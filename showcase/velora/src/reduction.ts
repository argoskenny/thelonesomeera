import * as T from 'three'
import { Assembly, metalwork, polar, repeat, tau } from './machining'
import { target } from './targets'

const sunTeeth = 24,
  planetTeeth = 18
const ringTeeth = sunTeeth + 2 * planetTeeth
const pitch = 4 // module in mm
const centre = (pitch * (sunTeeth + planetTeeth)) / 2
const ratio = 1 + ringTeeth / sunTeeth

// One pitch of a chamfered tooth, expressed as fractions of the angular
// pitch and radial distances from the pitch circle in modules.
const flank = [
  [-0.5, -1.22],
  [-0.386, -1.22],
  [-0.339, -1.1],
  [-0.31, -0.73],
  [-0.24, 0],
  [-0.173, 0.54],
  [-0.104, 1],
  [0.104, 1],
  [0.173, 0.54],
  [0.24, 0],
  [0.31, -0.73],
  [0.339, -1.1],
  [0.386, -1.22],
]
function wheel(teeth: number, radius: number, thickness: number, internal = false) {
  const edge = new T.Path()
  const circle = new T.Path()
  repeat(teeth, (_, i) => {
    for (const [fraction, h] of flank) {
      const a = (tau * (i + fraction)) / teeth
      const r = pitch * (teeth / 2 + (internal ? -h : h))
      if (!i && fraction === -0.5) edge.moveTo(-Math.sin(a) * r, Math.cos(a) * r)
      else edge.lineTo(-Math.sin(a) * r, Math.cos(a) * r)
    }
  })
  edge.closePath()
  circle.absarc(0, 0, radius, 0, tau, false)
  const shape = new T.Shape((internal ? circle : edge).getPoints(48))
  shape.holes.push(internal ? edge : circle)
  return new T.ExtrudeGeometry(shape, {
    depth: thickness - 1.2,
    bevelSegments: 1,
    bevelThickness: 0.6,
    bevelSize: 0.36,
    curveSegments: 24,
  })
    .rotateY(Math.PI / 2)
    .translate(-thickness / 2 + 0.6, 0, 0)
}

export function createReduction() {
  const { gunmetal, silver, cast, brass, copper, rubber, screws } = metalwork()
  const fixed = new Assembly()
  fixed.add(silver, wheel(ringTeeth, 135, 56, true))
  fixed.turn(gunmetal, [
    [-39, 133],
    [-39, 148],
    [-34, 153],
    [32, 153],
    [38, 146],
    [38, 133],
  ])
  for (const x of [-26, 21]) fixed.band(brass, x, x + 4, 150, 154, 96)
  screws(fixed, 38, 141, 18, 5)
  repeat(36, (a) =>
    fixed.rib(cast, a, [
      [151, -18, 18, 0, 0.08],
      [155, -15, 15, 0.02, 0.055],
    ]),
  )
  const input = new Assembly()
  input.add(brass, wheel(sunTeeth, 24, 44))
  input.turn(silver, [
    [-159, 9],
    [-159, 16],
    [-155, 20],
    [-64, 20],
    [-52, 24],
    [24, 24],
    [26, 21],
    [26, 9],
  ])
  input.band(gunmetal, -38, -22, 22, 32)
  input.band(copper, 22, 25, 25, 38)
  repeat(16, (a) =>
    input.rib(gunmetal, a, [
      [19, -152, -93, 0, 0.19],
      [23, -148, -96, 0, 0.121],
    ]),
  )
  const satellite = new Assembly()
  satellite.add(silver, wheel(planetTeeth, 19, 42))
  satellite.band(gunmetal, -22, 22, 12, 19)
  satellite.band(brass, 20, 23, 17, 22)
  satellite.band(cast, 19, 24, 12, 14)
  repeat(12, (a) => {
    const { y, z } = polar(0, 15.5, a)
    satellite.turn(
      silver,
      [
        [21, 0],
        [21, 1.35],
        [24, 1.35],
        [24, 0.1],
      ],
      8,
      y,
      z,
    )
  })
  const cage = new Assembly()
  cage.band(gunmetal, 35, 55, 15, 44)
  cage.band(brass, 54, 59, 15, 38)
  repeat(3, (a) => {
    cage.rib(cast, a, [
      [30, 36, 54, 0, 1.51],
      [58, 33, 55, 0, 0.66],
      [83, 31, 54, 0, 0.55],
      [98, 36, 49, 0, 0.27],
    ])
    cage.rib(gunmetal, a, [
      [36, 51, 61, 0, 0.48],
      [79, 51, 57, 0, 0.064],
    ])
    const { y, z } = polar(0, centre, a)
    cage.turn(
      silver,
      [
        [-21, 2],
        [-21, 11],
        [32, 11],
        [32, 19],
        [53, 19],
        [57, 15],
        [57, 2],
      ],
      36,
      y,
      z,
    )
    cage.turn(
      gunmetal,
      [
        [53, 2],
        [53, 13],
        [60, 13],
        [60, 5],
      ],
      6,
      y,
      z,
    )
  })
  const out = new Assembly()
  out.turn(silver, [
    [59, 9],
    [59, 61],
    [63, 68],
    [79, 68],
    [82, 66],
    [82, 38],
    [98, 31],
    [106, 26],
    [169, 26],
    [174, 21],
    [174, 12],
  ])
  out.band(gunmetal, 66, 73, 67, 70)
  out.band(rubber, 95, 101, 27, 34)
  out.band(brass, 105, 110, 25, 29)
  screws(out, 82, 52, 8, 6)
  repeat(24, (a) =>
    out.rib(gunmetal, a, [
      [24, 115, 168, 0, 0.136],
      [29, 118, 165, 0, 0.071],
    ]),
  )

  const root = new T.Group()
  const ring = fixed.finish('Fixed annulus')
  const sun = input.finish('Sun pinion')
  const planets = new T.Group()
  const gear = satellite.finish('Planet and bearing')
  repeat(3, (a) => {
    const planet = gear.clone()
    planet.position.copy(polar(0, centre / 1000, a))
    planets.add(planet)
  })
  const carrier = cage.finish('Three-arm carrier')
  const flange = out.finish('Output flange')
  // The leader follows one bearing. Keep its button above the orbit so the
  // target doesn't run away as the user tries to click or tap it.
  const dock = new T.Object3D()
  root.add(ring, sun, planets, carrier, flange, dock)
  return {
    root,
    targets: [
      target(ring, 0.03, 0.126, 0.062, 0.4),
      target(sun, 0, -0.025, 0.016, 0.254),
      target(planets.children[0], 0.012, 0, 0, 0.242, dock),
      target(carrier, 0.056, 0, 0, 0.356),
      target(flange, 0.098, -0.006, 0.036, 0.284),
    ],
    update(v: number, time: number) {
      // Fixed ring, sun input, carrier output. Spin is relative to the
      // moving carrier. Offset half a pitch so the planets mesh at rest.
      const angle = time * 0.83
      sun.rotation.x = angle
      carrier.rotation.x = flange.rotation.x = planets.rotation.x = angle / ratio
      for (const planet of planets.children)
        planet.rotation.x = Math.PI / planetTeeth - ((angle - angle / ratio) * sunTeeth) / planetTeeth
      ring.position.x = -0.283 * v
      sun.position.x = -0.058 * v
      planets.position.x = 0.076 * v
      dock.position.set(planets.position.x, centre / 1000, 0)
      carrier.position.x = 0.228 * v
      flange.position.x = 0.346 * v
    },
  }
}
