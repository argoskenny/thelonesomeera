import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { createEquipment } from '../src/equipment.js'

const rig = createEquipment(new T.Scene(), new T.PerspectiveCamera())

for (const tool of [2, 3]) {
  test((tool === 2 ? 'excavator' : 'wrecking ball') + ' follows a continuous stroke at different ranges', () => {
    for (const z of [3.2, 6, 9.3, 11.8]) {
      for (const x of [-6, 0, 5.4]) {
        for (const y of [1.2, 3.3, 5.4, 9]) {
          const target = new T.Vector3(x * .5, y, 0)
          const position = new T.Vector3(x, 0, z)
          const yaw = Math.atan2(x / 2, z)
          let previous, start
          for (let frame = 0; frame <= 100; frame++) {
            const pose = rig.update({ tool, third: true, phase: frame / 100, position, target, yaw, time: 10, dt: 0 })
            if (tool === 2) {
              for (const [index, [a, b]] of pose.segments.entries()) {
                assert.ok(Math.abs(a.distanceTo(b) - [5.81, 5.17][index]) < 1e-6)
              }
            } else if (frame === 62) {
              assert.ok(pose.centre.distanceTo(target) < 1e-6)
            }
            if (!previous) start = pose.centre.clone()
            else assert.ok(pose.centre.distanceTo(previous) < .6)
            previous = pose.centre.clone()
          }
          assert.ok(previous.distanceTo(start) < 1e-6)
        }
      }
    }
  })
}
