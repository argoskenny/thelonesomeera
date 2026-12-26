import * as T from 'three'
import { Assembly, metalwork, polar, repeat, tau } from './machining'
import { target } from './targets'

export function createDamper() {
  const { gunmetal, cast, silver, insulation, rubber, brass, screws } = metalwork()
  const can = new Assembly()
  // Forged eye with a concentric steel sleeve and elastomer bush. The bolt
  // through the eye is perpendicular to the piston travel.
  const eye = (mat: T.Material, r: number, inner: number, length: number) => {
    const ring = new T.Shape()
    ring.absarc(0, 0, r, 0, tau, false)
    const hole = new T.Path()
    hole.absarc(0, 0, inner, 0, tau, true)
    ring.holes.push(hole)
    const geo = new T.ExtrudeGeometry(ring, {
      depth: length,
      bevelSize: 0.6,
      bevelThickness: 0.6,
      bevelSegments: 2,
    })
    can.add(mat, geo.translate(-206, 0, -length / 2))
  }
  eye(cast, 25, 19, 24)
  eye(rubber, 18, 12, 27)
  eye(silver, 11, 7.3, 34)
  can.turn(gunmetal, [
    [-188, 1],
    [-188, 15],
    [-178, 18],
    [-168, 18],
    [-153, 28],
    [-136, 28],
    [-133, 31],
    [-125, 31],
    [-121, 28],
    [18, 28],
    [22, 25],
    [22, 22],
    [-161, 22],
    [-161, 1],
  ])
  can.band(brass, -160, -154, 23, 27)
  can.band(silver, -131, -127, 29, 32)
  can.band(brass, 13, 20, 26, 29)
  for (let i = 0; i < 39; i++) {
    const u = -115 + i * 2.6
    can.turn(
      silver,
      [
        [u, 27.8, 0.17],
        [u + 0.6, 29.35],
        [u + 1.5, 29.35],
        [u + 2.35, 27.8, 0.19],
      ],
      40,
    )
  }
  const perch = new Assembly()
  perch.turn(brass, [
    [-84, 29],
    [-84, 40],
    [-82, 44],
    [-75, 44],
    [-74, 41],
    [-73, 41],
    [-72, 44],
    [-64, 44],
    [-60, 59],
    [-54, 59],
    [-53, 57],
    [-53, 43],
    [-44, 43],
    [-44, 29],
  ])
  perch.band(rubber, -74, -72, 40, 45)
  perch.band(gunmetal, -53, -50, 43, 59)
  repeat(18, (a) => {
    perch.rib(gunmetal, a, [
      [43, -82, -64, 0, 0.079],
      [46, -82, -64, 0, 0.068],
    ])
  })

  const coils = new Assembly()
  const helix: T.Vector3[] = []
  for (let i = 0; i <= 240; i++) {
    // Close the end turns against the two seats.
    const u = i / 240
    const x = -42 + 193 * (u - Math.sin(tau * u) * 0.089)
    helix.push(polar(x, 51, 6.8 * tau * u))
  }
  coils.tube(insulation, 7.7, helix, 256, 14)
  const piston = new Assembly()
  piston.turn(silver, [
    [-19, 0.1],
    [-19, 9],
    [-14, 12],
    [153, 12],
    [157, 9],
    [208, 9],
    [208, 1],
  ])
  piston.band(brass, -23, -21, 6, 17)
  piston.band(gunmetal, -21, -6, 8, 21)
  for (const x of [-19, -16, -10, -7]) piston.band(silver, x, x + 1, 14, 21.5)
  piston.band(rubber, -15, -11, 16, 21.8)
  piston.band(cast, 23, 31, 12, 28)
  piston.band(rubber, 30, 36, 12, 24)
  for (let i = 0; i < 4; i++) {
    const x = 109 + i * 11
    piston.turn(rubber, [
      [x, 12],
      [x, 17],
      [x + 3, 21],
      [x + 7, 21],
      [x + 11, 17],
      [x + 11, 12],
    ])
  }

  const plate = new Assembly()
  plate.turn(cast, [
    [144, 25],
    [144, 39],
    [156, 42],
    [159, 60],
    [163, 61],
    [168, 58],
    [174, 36],
    [179, 36],
    [179, 22],
    [167, 22],
    [167, 13],
    [158, 13],
  ])
  plate.band(rubber, 156, 159, 41, 60)
  plate.band(rubber, 172, 192, 9, 27)
  plate.band(gunmetal, 187, 196, 19, 59)
  plate.band(brass, 192, 201, 9, 24)
  plate.band(silver, 201, 211, 2, 16, 6)
  screws(plate, 196, 45, 6, 5)

  const root = new T.Group()
  const tube = can.finish('Threaded damper body')
  const collar = perch.finish('Preload collar')
  const spring = coils.finish('Coil spring')
  const stem = piston.finish('Rod and valve stack')
  const mount = plate.finish('Upper seat and mount')
  root.add(tube, collar, spring, stem, mount)
  return {
    root,
    targets: [
      target(tube, -0.117, 0, 0.028, 0.355),
      target(collar, -0.065, -0.024, 0.037, 0.24),
      target(spring, 0.05, 0.024, 0.038, 0.395),
      target(stem, -0.009, 0, 0.019, 0.305),
      target(mount, 0.18, 0, 0.046, 0.237),
    ],
    update(v: number) {
      tube.position.x = -0.223 * v
      collar.position.x = -0.062 * v
      spring.position.x = -0.045 * v
      stem.position.x = 0.213 * v
      mount.position.x = 0.338 * v
    },
  }
}
