import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Group, Mesh, Vector3, Vector4 } from 'three'
import { dressSpine } from '../src/spine.js'

for (const [name, primary, width] of [
  ['uncle', -1, 21.8],
  ['aunt', 1, 19.4],
]) {
  test(name + ' keeps the shirt anchored at the belt, shoulders and neckline during a handoff', () => {
    const torso = new Group()
    const head = new Group()
    head.position.y = 53
    // Sample the two sleeve attachment points, neckline, belt, and fabric between them.
    const points = [new Vector3(-width, 50, 0), new Vector3(width, 50, 0), head.position.clone(), new Vector3(8, 2, 3)]
    for (let y = 0; y < 51; y++) points.push(new Vector3(0.8 * width, y, 4))
    torso.add(new Mesh(new BufferGeometry().setFromPoints(points)), head)
    const spine = dressSpine(torso, head, width)
    const shirt = torso.children.find((o) => o.isSkinnedMesh)
    const weights = shirt.geometry.getAttribute('skinWeight')
    for (let i = 0; i < weights.count; i++) {
      const channels = new Vector4().fromBufferAttribute(weights, i).toArray()
      assert.ok(channels.every((w) => w >= 0))
      assert.ok(Math.abs(channels.reduce((a, b) => a + b) - 1) < 1e-6)
    }
    const vertex = (i) => shirt.localToWorld(shirt.getVertexPosition(i, new Vector3()))
    const forward = []
    for (let frame = 0; frame < 60; frame++) {
      const stroke = Number(frame >= 20 && frame < 40)
      const load = Number(frame < 20)
      torso.position.set(1, 86 - 3 * load, -2 + 5 * stroke)
      torso.rotation.y = primary * (0.068 * load - 0.055 * stroke)
      torso.updateMatrix()
      spine.move({
        lean: 0.17 * stroke,
        tilt: -0.04 * primary * stroke,
        twist: primary * (0.17 * load - 0.14 * stroke),
        breath: Math.sin(frame / 11),
        dt: 1 / 60,
        reset: frame === 0,
        primary,
        stroke,
        load,
        guard: 0,
        receive: 0,
        cheer: 0,
        effort: 0,
        beckon: 0,
        step: 0,
        flurry: 0,
        brace: 0,
        pressure: 0,
      })
      torso.updateMatrixWorld(true)
      for (const side of [-1, 1]) {
        const socket = spine.socket(side, new Vector3())
        assert.ok(vertex(side < 0 ? 0 : 1).distanceTo(socket) < 1e-4)
        if (side === primary) forward.push(socket.z)
      }
      assert.ok(vertex(2).distanceTo(head.getWorldPosition(new Vector3())) < 1e-4)
      assert.ok(vertex(3).distanceTo(torso.localToWorld(points[3].clone())) < 1e-4)
    }
    assert.ok(forward[39] > forward[19] + 10, 'the offering shoulder must advance with the envelope')
    assert.ok(forward[59] < forward[39] && forward[59] > forward[19], 'recover to a relaxed stance')
  })
}
