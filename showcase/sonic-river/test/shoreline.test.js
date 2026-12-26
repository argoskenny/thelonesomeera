import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, InstancedMesh, Matrix4, Mesh } from 'three'
import { Surface, vec } from '../src/bank-geometry.js'
import { chartStart, shorelineChart } from '../src/sunset-shore.js'

test('surf follows both banks of a cut channel and the transformed rock, leaving open water clear', () => {
  const group = new Group(), banks = new Surface(), rock = new Surface()
  for (const side of [-1, 1]) {
    banks.quad(vec(40 * side, 3, -15800), vec(24 * side, -3, -15800),
      vec(24 * side, -3, -16200), vec(40 * side, 3, -16200))
  }
  rock.block(0, 0, 0, 4, 6, 4, 0xffffff)
  const reef = new InstancedMesh(rock.geometry(), undefined, 1)
  reef.setMatrixAt(0, new Matrix4().makeScale(3, 2, 2).setPosition(8, 0, -16100))
  group.add(new Mesh(banks.geometry()), reef)
  const { map, extent } = shorelineChart([{ group }], 0)
  const { data, width, height } = map.image
  function distance(x, s) {
    const row = Math.floor((s - chartStart) / extent.y * height)
    const column = Math.floor((x / extent.x + .5) * width)
    return data[row * width + column] / 4
  }
  for (const x of [32, -32]) assert.ok(distance(x, 16000) < 2)
  assert.ok(distance(0, 16000) > 30)
  assert.ok(distance(14, 16100) < 2)
  assert.ok(distance(8, 16104) < 2)
  assert.ok(distance(100, 16000) > 60)
  assert.ok(map.generateMipmaps)
})
