import * as T from 'three'
import { Assembly, metalwork } from './machining'
import { target } from './targets'

export function createBattery() {
  const { gunmetal, silver, cast, insulation, copper, blue, rubber } = metalwork()
  const base = new Assembly(),
    cold = new Assembly(),
    stack = new Assembly()
  const links = new Assembly(),
    lid = new Assembly()
  const foot = (part: Assembly, x: number, y: number, z: number) => {
    part.add(gunmetal, new T.CylinderGeometry(12, 12, 3, 16).translate(x, y, z))
    part.add(silver, new T.CylinderGeometry(8, 9, 7, 6).translate(x, y + 4, z))
  }
  // Flanged lower tub. Keep each structural rail continuous across the pack.
  base.plate(gunmetal, 1336, 27, 1790, 0, -86, 0, 12)
  base.plate(cast, 1306, 8, 1760, 0, -71, 0, 4)
  for (let i = -6; i <= 6; i++) {
    base.plate(gunmetal, 24, 16, 1624, i * 93, -65, 0, 5)
    base.plate(rubber, 12, 6, 1610, i * 93, -58, 0)
  }
  for (const s of [-1, 1]) {
    base.plate(cast, 28, 75, 1720, s * 627, -37, 0, 6)
    base.plate(gunmetal, 1240, 75, 24, 0, -37, s * 851, 5)
    base.plate(silver, 7, 58, 1718, s * 642, -39, 0, 3)
    base.plate(rubber, 1294, 6, 17, 0, 0, s * 850)
    for (let j = -4; j <= 4; j++) foot(base, s * 653, -71, j * 193)
    for (let j = -3; j <= 3; j++) foot(base, j * 155, -71, s * 879)
  }
  // Brazed cold plate, parallel channels with U-bends and two hose unions.
  cold.plate(silver, 1218, 18, 1660, 0, -46, 0, 8)
  cold.plate(gunmetal, 1198, 4, 1644, 0, -36, 0)
  for (let i = 0; i < 6; i++) {
    const x = -500 + i * 200
    cold.tube(
      blue,
      10,
      [
        new T.Vector3(x - 51, -29, 755),
        new T.Vector3(x - 51, -29, 0),
        new T.Vector3(x - 51, -29, -693),
        new T.Vector3(x - 42, -29, -751),
        new T.Vector3(x, -29, -762),
        new T.Vector3(x + 42, -29, -751),
        new T.Vector3(x + 51, -29, -693),
        new T.Vector3(x + 51, -29, 0),
        new T.Vector3(x + 51, -29, 755),
      ],
      44,
      8,
    )
    for (const dx of [-98, 0]) cold.plate(cast, 23, 13, 1465, x + dx, -29, 0, 4)
  }
  cold.tube(silver, 14, [
    new T.Vector3(-573, -28, 756),
    new T.Vector3(0, -28, 756),
    new T.Vector3(573, -28, 756),
  ])
  for (const s of [-1, 1]) {
    cold.add(
      gunmetal,
      new T.CylinderGeometry(18, 18, 78, 16).rotateX(Math.PI / 2).translate(s * 550, -28, 791),
    )
    cold.add(blue, new T.CylinderGeometry(20, 20, 13, 16).rotateX(Math.PI / 2).translate(s * 550, -28, 816))
  }

  // Three banks, four modules deep. The exposed cell terminals alternate
  // polarity, so the small copper bridges zigzag along the series string.
  for (let col = -1; col <= 1; col++) {
    const x = 393 * col
    for (let row = 0; row < 4; row++) {
      const z = 407 * (row - 1.5)
      stack.plate(gunmetal, 378, 12, 392, x, -11, z, 5)
      for (const s of [-1, 1]) {
        stack.plate(cast, 11, 79, 386, x + s * 181, 27, z, 3)
        stack.plate(gunmetal, 373, 75, 10, x, 28, z + s * 187, 3)
      }
      for (let j = 0; j < 8; j++) {
        const cz = z + (j - 3.5) * 45
        stack.plate(silver, 344, 69, 42, x, 29, cz, 5)
        stack.plate(gunmetal, 326, 5, 37, x, 65, cz)
        stack.plate(cast, 70, 6, 11, x, 67, cz)
        for (const s of [-1, 1]) {
          const terminal = x + 131 * s
          stack.plate(s === (-1) ** j ? copper : silver, 30, 13, 22, terminal, 70, cz)
          stack.add(gunmetal, new T.CylinderGeometry(5, 6, 6, 6).translate(terminal, 79, cz))
          if (j < 7 && s === (-1) ** j) links.plate(copper, 24, 6, 70, terminal, 85, cz + 22.5, 3)
        }
      }
      links.plate(rubber, 19, 14, 373, x, 87, z, 5)
      links.plate(insulation, 7, 3, 355, x, 95, z)
      links.plate(copper, 54, 9, 22, x + 154, 85, z + 158, 3)
      links.plate(copper, 54, 9, 22, x + 154, 85, z - 158, 3)
      links.plate(copper, 17, 12, 91, x + 176, 87, z + 201, 3)
    }
  }
  for (const s of [-1, 1]) {
    links.tube(
      insulation,
      14,
      [
        new T.Vector3(0, 93, -758 + 34 * s),
        new T.Vector3(380, 96, -759 + 34 * s),
        new T.Vector3(563, 96, -761 + 34 * s),
        new T.Vector3(640, 93, -721 + 34 * s),
        new T.Vector3(695, 82, -627 + 34 * s),
        new T.Vector3(707, 73, -500 + 34 * s),
      ],
      22,
      10,
    )
    links.plate(gunmetal, 70, 53, 55, 708, 73, -499 + 34 * s, 6)
    links.plate(insulation, 52, 41, 16, 708, 73, -470 + 34 * s, 4)
  }

  lid.plate(rubber, 1292, 8, 1729, 0, 104, 0, 4)
  lid.plate(gunmetal, 1300, 24, 1735, 0, 117, 0, 11)
  lid.plate(cast, 1165, 13, 1600, 0, 133, 0, 6)
  for (const s of [-1, 1]) {
    lid.plate(gunmetal, 498, 12, 1540, 289 * s, 143, 0, 6)
    lid.plate(insulation, 8, 9, 1524, 38 * s, 145, 0, 3)
    for (let j = -5; j <= 5; j++) {
      lid.plate(cast, 420, 14, 18, 288 * s, 151, j * 132, 6)
      foot(lid, 617 * s, 130, j * 158)
    }
    for (let j = -3; j <= 3; j++) foot(lid, j * 162, 130, 833 * s)
  }

  const root = new T.Group()
  const tray = base.finish('Armoured lower tray')
  const plate = cold.finish('Liquid cooling channels')
  const modules = stack.finish('Prismatic cells')
  const bars = links.finish('Copper busbars and HV feed')
  const cover = lid.finish('Ribbed pack lid')
  root.add(tray, plate, modules, bars, cover)
  return {
    root,
    targets: [
      target(cover, -0.28, 0.15, -0.2, 1.8),
      target(bars, 0.53, 0.09, 0.55, 1.16),
      target(modules, -0.27, 0.04, 0.63, 1.42),
      target(plate, 0.35, -0.02, 0.71, 1.32),
      target(tray, -0.48, -0.05, 0.85, 1.63),
    ],
    update(v: number) {
      cover.position.set(0, 0.716 * v, -0.22 * v)
      bars.position.y = 0.35 * v
      modules.position.y = 0
      plate.position.y = -0.346 * v
      tray.position.set(0, -0.657 * v, 0.144 * v)
    },
  }
}
