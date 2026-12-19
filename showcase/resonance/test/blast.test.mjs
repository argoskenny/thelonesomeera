import test from 'node:test'
import assert from 'node:assert/strict'
import { Blast } from '../src/blast.js'

// Record the WebGL commands without a browser. Check the data the integrator
// receives across frames, including the frame after the last wave expires.
test('each click adds momentum once and particles keep integrating between clicks', () => {
  const draws = [],
    inputs = [],
    passes = [],
    sampled = []
  const gl = {
    POINTS: 0,
    uniform1i() {},
    uniform2f() {},
    uniform3f() {},
    uniform4f() {},
    uniform4fv() {},
    uniform3fv() {},
    disable() {},
    enable() {},
    clear() {},
    blendFunc() {},
    drawArrays: (...args) => draws.push(args),
  }
  const blast = new Blast(gl, () => () => ({ positions: 'positions', speeds: 'speeds' }))
  const a = (blast.read = { w: 1024, h: 384, velocity: {} })
  const b = (blast.write = { w: 1024, h: 384, velocity: {} })
  const state = {
    x: 0.5,
    y: 0.5,
    charge: 0,
    dt: 1 / 60,
    time: 1,
    shocks: [{ x: 0.25, y: 0.75, time: 1, seed: 0.5, power: 1.18, ignition: true, fresh: true }],
  }
  const bind = (slot, tex) => {
    if (slot === 'speeds') inputs.push(tex)
  }
  const frame = () =>
    blast.draw(
      { w: 1200, h: 600 },
      state,
      {},
      { listen: (atlas) => sampled.push(atlas) },
      {},
      bind,
      () => {},
      () => passes.push(state.shocks.length),
    )
  frame()
  assert.deepEqual([...blast.fuse.slice(0, 3)], [0.5, 1, 1])
  assert.deepEqual([...blast.shock.slice(0, 3)], [-1, -0.5, 0])
  state.time += 0.25
  state.shocks.unshift({ x: 0.75, y: 0.25, time: 1.25, seed: 0.125, power: 1, fresh: true })
  frame()
  assert.deepEqual([...blast.fuse.slice(0, 6)], [0.125, 1, 0, 0.5, 0, 1])
  assert.deepEqual([...blast.shock.slice(0, 7)], [1, 0.5, 0, 1, -1, -0.5, 0.25])
  state.shocks.length = 0
  frame()
  assert.deepEqual(passes, [1, 2, 0])
  assert.deepEqual(draws, Array(3).fill([gl.POINTS, 0, 393216]))
  for (const [i, atlas] of [b, a, b].entries()) {
    assert.equal(sampled[i], atlas)
    assert.equal(inputs[i * 2], atlas === a ? b.velocity : a.velocity)
    assert.equal(inputs[i * 2 + 1], atlas.velocity)
  }
})
