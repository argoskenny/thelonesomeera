import * as T from 'three'
import { Assembly, metalwork, repeat, tau } from './machining'
import { target } from './targets'

export function createLift() {
  const { brass, copper, gunmetal, cast, silver, rubber, screws } = metalwork()
  const electric = new Assembly(),
    tube = new Assembly(),
    gear = new Assembly()
  const thread = new Assembly(),
    clevis = new Assembly()
  electric.turn(gunmetal, [
    [-183, 7],
    [-183, 31],
    [-168, 50],
    [38, 50],
    [46, 58],
    [99, 58],
    [105, 52],
    [105, 6],
  ])
  electric.band(silver, -155, -144, 49, 55)
  electric.band(copper, 32, 39, 49, 56)
  electric.band(cast, 100, 114, 16, 48)
  screws(electric, 114, 37, 8, 4)
  repeat(20, (a) =>
    electric.rib(cast, a, [
      [49, -135, 23, 0, 0.07],
      [57, -131, 18, 0, 0.05],
    ]),
  )
  electric.tube(copper, 6, [
    new T.Vector3(31, -36, -26),
    new T.Vector3(-14, -61, -33),
    new T.Vector3(-136, -61, -39),
    new T.Vector3(-174, -38, -13),
  ])
  for (const s of [-1, 1]) {
    const low = s > 0 ? 113 : -564,
      high = s > 0 ? 564 : -183
    tube.band(silver, low, high, 5, 14)
    tube.band(gunmetal, low + 46, high - 46, 13, 21)
    for (const x of [low + 27, high - 40]) {
      tube.band(brass, x, x + 14, 12, 24)
      tube.band(rubber, x + 4, x + 8, 22, 25)
    }
  }
  gear.turn(cast, [
    [-44, 8],
    [-44, 24],
    [-39, 41],
    [23, 41],
    [42, 32],
    [42, 12],
  ])
  gear.band(gunmetal, 32, 62, 10, 28)
  gear.band(brass, 58, 66, 13, 29)
  gear.band(rubber, 65, 69, 13, 24)
  screws(gear, -44, 21, 6, 4)
  thread.band(gunmetal, -65, 65, 1, 13)
  const spiral = Array.from({ length: 211 }, (_, i) => {
    const a = (i * tau) / 14
    return new T.Vector3(-61 + i * 0.58, 13 * Math.sin(a), 13 * Math.cos(a))
  })
  thread.tube(silver, 2.8, spiral, 226, 6)
  thread.band(brass, 42, 52, 8, 21)
  clevis.band(silver, -46, 38, 15, 22)
  clevis.band(gunmetal, -48, -22, 16, 27)
  clevis.band(copper, -39, -34, 25, 28)
  clevis.band(cast, 30, 49, 1, 32)
  for (const s of [-1, 1]) clevis.plate(gunmetal, 59, 11, 45, 64, s * 20, 0, 5)
  clevis.add(silver, new T.CylinderGeometry(9, 9, 57, 18).translate(78, 0, 0))
  const root = new T.Group()
  const motor = electric.finish('Wing lift motor')
  const shaft = tube.finish('Synchronising shaft')
  root.add(motor, shaft)
  const jack = gear.finish('Right-angle drive')
  const screw = thread.finish('Lead screw')
  const head = clevis.finish('Sliding collar and clevis')
  const towers = [1, -1].map((side) => {
    const post = new T.Group()
    post.position.x = side * 0.567
    post.rotation.z = Math.PI / 2
    post.add(jack.clone(), screw.clone(), head.clone())
    root.add(post)
    return post
  })
  root.position.z = -1.96
  return {
    root,
    targets: [
      target(motor, -0.054, 0.027, -0.043, 0.67),
      target(shaft, -0.392, 0.01, -0.01, 0.75),
      target(towers[0].children[1], 0, 0, -0.012, 0.43),
      target(towers[1].children[2], 0.072, 0, -0.02, 0.45),
      target(root, 0.15, 0.63, -0.22, 1.45),
    ],
    update(v: number) {
      root.position.y = 0.4 + 0.391 * v
      motor.position.z = -0.19 * v
      for (const post of towers) {
        const [, lead, link] = post.children
        lead.position.x = 0.045 + 0.131 * v
        lead.rotation.x = tau * 3 * v
        link.position.x = 0.091 + 0.242 * v
      }
    },
  }
}
