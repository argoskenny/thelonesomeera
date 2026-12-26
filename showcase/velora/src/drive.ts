import * as THREE from 'three'
import { Assembly, metalwork, polar, repeat } from './machining'
import { target } from './targets'

// The assembled axle is 980 mm long, from the reduction gear to the outboard shaft.
export function createDrive() {
  const { cast, silver, gunmetal, rubber, copper, insulation, screws } = metalwork()
  const housing = new Assembly()
  // Reduction bell, input seal, half-shaft and cast reinforcing webs.
  housing.turn(cast, [
    [-421, 34],
    [-421, 62],
    [-408, 67],
    [-362, 67],
    [-341, 96],
    [-312, 135],
    [-290, 141],
    [-217, 141],
    [-177, 180],
    [-135, 181],
    [-135, 34],
  ])
  housing.turn(
    silver,
    [
      [-490, 16, 0.3],
      [-490, 31],
      [-487, 34],
      [-396, 34],
      [-396, 16, 0.3],
    ],
    36,
  )
  housing.band(rubber, -425, -419, 34, 51)
  housing.band(silver, -399, -388, 64, 72)
  housing.band(gunmetal, -301, -285, 136, 147)
  housing.band(silver, -293, -290, 145, 149)
  repeat(14, (a) => {
    housing.rib(cast, a, [
      [63, -389, -323, 0, 0.14],
      [101, -362, -289, 0.02, 0.075],
      [139, -317, -280, 0.03, 0.04],
    ])
    housing.rib(cast, a, [
      [135, -266, -158, 0, 0.08],
      [178, -214, -155, 0.055, 0.038],
    ])
    housing.rib(gunmetal, a, [
      [33, -483, -436, 0, 0.23],
      [37, -480, -439, 0, 0.17],
    ])
  })
  // Dark recesses under the polished concentric cooling fins.
  housing.turn(gunmetal, [
    [-167, 41],
    [-167, 184],
    [-150, 191],
    [126, 191],
    [128, 177],
    [128, 168, 0.5],
    [-143, 168, 0.28],
    [-143, 41, 0.25],
  ])
  for (let i = 0; i < 18; i++) {
    const x = -140 + i * 14
    housing.turn(
      cast,
      [
        [x, 190, 0.24],
        [x + 1.5, 202, 0.86],
        [x + 2.5, 204],
        [x + 6, 204],
        [x + 7.5, 202, 0.86],
        [x + 9, 190, 0.24],
      ],
      64,
    )
  }
  for (const x of [-164, 111]) {
    housing.turn(silver, [
      [x, 168],
      [x, 197],
      [x + 3, 201],
      [x + 19, 201],
      [x + 22, 198],
      [x + 22, 168],
    ])
    housing.band(gunmetal, x + 5, x + 10, 199, 202)
  }
  housing.band(rubber, 133, 137, 171, 198)
  screws(housing, 133, 184, 12)
  repeat(6, (a) => {
    housing.rib(gunmetal, a, [
      [189, -145, 112, 0, 0.075],
      [205, -145, 112, 0, 0.057],
    ])
    housing.rib(silver, a, [
      [204, -145, 112, 0, 0.03],
      [207, -145, 112, 0, 0.021],
    ])
  })

  // Three high-voltage leads, crimped boots and the return harness.
  for (let i = 0; i < 4; i++) {
    const a = 0.63 + 0.166 * i
    const path = [
      polar(-346, 91, a - 0.37),
      polar(-301, 158, a - 0.31),
      polar(-251, 184, a - 0.22),
      polar(-203, 191, a - 0.09),
      polar(-169, 193, a),
    ]
    housing.tube(i === 3 ? rubber : insulation, i === 3 ? 10 : 8, path, 20, 10)
    housing.tube(rubber, 12, [path[0], polar(-327, 125, a - 0.35), path[1]])
    housing.tube(gunmetal, 13, [polar(-313, 145, a - 0.33), path[1]], 3, 10)
    const { y, z } = path[4]
    housing.turn(
      rubber,
      [
        [-198, 9],
        [-195, 12],
        [-181, 12],
        [-177, 14],
        [-161, 14],
        [-161, 8],
      ],
      14,
      y,
      z,
    )
    housing.turn(
      silver,
      [
        [-188, 11],
        [-188, 13],
        [-184, 13],
        [-184, 11],
      ],
      14,
      y,
      z,
    )
  }

  const stator = new Assembly()
  stator.turn(gunmetal, [
    [-133, 97],
    [-133, 162],
    [-129, 167],
    [117, 167],
    [120, 163],
    [120, 97],
  ])
  stator.band(silver, 107, 122, 159, 168)
  stator.band(silver, -130, -118, 160, 168)
  for (let i = 0; i < 8; i++) stator.band(cast, -110 + i * 28, -107 + i * 28, 166, 167.6)
  // Hairpin crowns are individually wound around the insulated teeth,
  // leaving an air gap between the lamination stack and the rotor.
  repeat(30, (angle) => {
    stator.rib(cast, angle, [
      [95, -125, 127, 0, 0.185],
      [102, -125, 127, 0, 0.18],
      [105, -125, 124, 0, 0.076],
      [156, -125, 123, 0, 0.049],
    ])
    for (let j = 0; j < 5; j++) {
      const r = 107 + j * 9.6
      const x = 149 + j * 3.5
      stator.tube(
        copper,
        4.05,
        [
          polar(116, r, angle - 0.066),
          polar(x - 12, r, angle - 0.066),
          polar(x - 3, r + 1, angle - 0.043),
          polar(x, r + 3.2, angle),
          polar(x - 2, r + 5, angle + 0.055),
          polar(x - 10, r + 5, angle + 0.092),
          polar(116, r + 5, angle + 0.093),
        ],
        12,
        7,
      )
    }
  })

  const rotor = new Assembly()
  rotor.turn(
    silver,
    [
      [-139, 14, 0.25],
      [-139, 32],
      [-135, 35],
      [132, 35],
      [149, 29],
      [318, 29],
      [324, 31],
      [379, 31],
      [385, 27],
      [486, 27],
      [490, 23],
      [490, 16],
      [486, 14, 0.23],
    ],
    48,
  )
  rotor.band(gunmetal, -117, 96, 34, 90)
  rotor.band(silver, -119, -108, 36, 92)
  rotor.band(silver, 87, 101, 34, 92)
  rotor.band(copper, 72, 77, 89, 91)
  rotor.band(copper, -102, -97, 89, 91)
  for (let i = 0; i < 5; i++) {
    rotor.band(cast, -95 + i * 33, -66 + i * 33, 89, 91.5)
  }
  // Helical flux slots, splined output and swept internal impeller.
  repeat(20, (a) => {
    rotor.rib(gunmetal, a, [
      [90, -108, 87, 0, 0.052],
      [92, -108, 87, 0.018, 0.035],
    ])
    rotor.rib(silver, a, [
      [26, 392, 480, 0, 0.18],
      [30, 396, 476, 0, 0.114],
    ])
    rotor.rib(cast, a, [
      [38, 100, 135, 0, 0.123],
      [51, 100, 134, 0.057, 0.075],
      [68, 100, 127, 0.165, 0.045],
      [79, 100, 119, 0.275, 0.037],
      [90, 100, 112, 0.435, 0.036],
    ])
  })
  rotor.band(gunmetal, 100.5, 103, 34, 89)
  rotor.band(silver, 101, 115, 86, 91)
  rotor.band(silver, 105, 137, 34, 42, 40)
  rotor.band(gunmetal, 174, 179, 28, 30, 36)
  rotor.band(gunmetal, 292, 297, 28, 30, 36)
  rotor.band(copper, 309, 314, 28, 31, 36)

  const cap = new Assembly()
  cap.turn(cast, [
    [140, 172, 0.52],
    [140, 196],
    [144, 201],
    [157, 201],
    [160, 198],
    [160, 175],
    [184, 166],
    [190, 151],
    [201, 91],
    [214, 78],
    [214, 49],
    [194, 49, 0.6],
    [179, 86, 0.37],
    [173, 152, 0.36],
    [162, 172, 0.48],
  ])
  cap.band(gunmetal, 146, 150, 197, 202)
  cap.band(gunmetal, 188, 193, 148, 158)
  cap.band(silver, 190, 194, 151, 154)
  cap.turn(gunmetal, [
    [201, 36],
    [201, 59],
    [217, 64],
    [224, 61],
    [224, 36],
  ])
  cap.turn(silver, [
    [209, 32],
    [209, 40],
    [222, 43],
    [229, 46],
    [233, 43],
    [233, 32],
  ])
  cap.band(rubber, 224, 227, 45, 57)
  repeat(12, (a) => {
    cap.rib(cast, a, [
      [61, 211, 222, -0.18, 0.107],
      [84, 201, 217, -0.125, 0.08],
      [149, 188, 204, -0.036, 0.059],
      [168, 161, 190, 0, 0.047],
    ])
    cap.rib(gunmetal, a + 0.26, [
      [92, 198, 202, -0.1, 0.135],
      [131, 192, 196, -0.048, 0.2],
      [142, 191, 194, -0.03, 0.165],
    ])
  })
  screws(cap, 160, 186, 12, 8)
  screws(cap, 214, 70, 6, 5)

  const root = new THREE.Group()
  root.name = 'AERA e-drive'
  const casing = housing.finish('Reduction gear and cooling jacket')
  const armature = stator.finish('Copper hairpin stator')
  const spindle = rotor.finish('Rotor and impeller')
  const cover = cap.finish('Outboard bearing carrier')
  root.add(casing, armature, spindle, cover)

  return {
    root,
    targets: [
      target(casing, -0.084, 0.134, 0.154, 0.71),
      target(armature, 0.149, 0.059, 0.124, 0.48),
      target(spindle, -0.015, 0, 0, 0.51),
      target(spindle, 0.121, 0, 0, 0.38),
      target(cover, 0.226, 0.028, 0.01, 0.62),
    ],
    update(amount: number, time: number) {
      const slide = (delay: number) => THREE.MathUtils.smoothstep(amount, delay, 1)
      casing.position.x = -0.276 * slide(0.32)
      armature.position.x = 0.063 * slide(0.24)
      spindle.position.x = 0.498 * slide(0.1)
      cover.position.x = 0.93 * slide(0)
      spindle.rotation.x = time * 0.62
    },
  }
}
