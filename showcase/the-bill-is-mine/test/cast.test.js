import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Euler, Matrix4, Quaternion, Texture, TextureLoader, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadCast, createPerson } from '../src/cast.js'
import { Clash, desk, roles } from '../src/game.js'
import { fightPose } from '../src/combat-pose.js'
import { advanceFlight, launch } from '../src/knockback.js'

// Preserve every GLB's actual skin, geometry and joint axes. Skip texture
// decoding in Node. The WebGL playtest exercises the real texture path.
async function parseRig(path) {
  const file = await readFile(new URL('../public/' + path, import.meta.url))
  const size = file.readUInt32LE(12)
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + size))
  const material = gltf.materials[0].pbrMetallicRoughness
  assert.ok(material.baseColorTexture)
  delete material.baseColorTexture
  const data = Buffer.from(file)
  data.fill(32, 20, 20 + size)
  data.write(JSON.stringify(gltf), 20)
  const loaded = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.length),
    '',
  )
  loaded.scene.traverse((o) => {
    if (o.isSkinnedMesh) o.material.map = new Texture()
  })
  return loaded
}

test('all seven original rigs accept the dinner poses and keep the payment hand attached', async (context) => {
  context.mock.method(GLTFLoader.prototype, 'loadAsync', parseRig)
  context.mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture())
  await loadCast()
  const position = (obj) => obj.getWorldPosition(new Vector3())
  for (const role of [...roles, 'waiter', 'cashier', 'child']) {
    const actor = createPerson(role)
    const { root, face, handR } = actor
    root.position.set(-1, 0, 4)
    root.rotation.y = Math.PI
    function pose(state) {
      for (let i = 0; i < 16; i++) actor.update(0.05, i * 0.05, state)
      root.updateMatrixWorld(true)
      root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), role + ' ' + o.name))
      const right = root.children.find((o) => o.isSkinnedMesh && o.skeleton.bones[1].name === 'RightIndex1')
      assert.ok(
        position(right).distanceTo(position(root.getObjectByName('RightHand'))) < 0.001,
        role + ' wrist',
      )
    }
    pose({ seated: true, action: 'eat', phase: 0.53 })
    const sitting = position(face).y
    assert.ok(position(handR).distanceTo(position(face)) < 0.25, role + ' chopsticks')
    for (const action of ['tea', 'watch', 'chat', 'wallet', 'bag', 'sing', 'turn', 'photo']) {
      pose({ seated: true, action, phase: 0.43 })
    }
    pose({ action: 'phone' })
    assert.ok(position(face).y > sitting + (role === 'child' ? 0.05 : 0.12), role + ' standing height')
    assert.ok(position(handR).distanceTo(position(face)) < 0.2)
    pose({ speed: 1.4, crouch: true })
    pose({ speed: 4.1, action: 'stumble' })
    if (role !== 'child') {
      const target = new Vector3(-1, 1.13, 3.34)
      pose({ action: 'card', target })
      assert.ok(position(handR).distanceTo(target) < 0.01, role + ' card')
    }
  }
})

// Transform the actual skinned geometry into the card frame. The index
// finger must touch the back and the thumb the face in every pose.
test('six payment grips keep the printed face clear in the cover, fight and tap poses', async (context) => {
  context.mock.method(GLTFLoader.prototype, 'loadAsync', parseRig)
  context.mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture())
  await loadCast()
  for (const p of new Clash().cast) {
    const actor = createPerson(p.id)
    actor.cardFrame = new Quaternion().setFromEuler(new Euler(0.23, 0.14, -0.19))
    actor.cardAngles = new Euler(0, 0, 0, 'YXZ')
    const left = p.id === 'dad'
    const grip = left ? actor.handL : actor.handR
    const side = left ? 'Left' : 'Right'
    const hand = actor.root.children.find(
      (o) => o.isSkinnedMesh && o.skeleton.bones[1].name === side + 'Index1',
    )
    const point = new Vector3()
    const size = hand.scale.x
    function check(label) {
      actor.root.updateMatrixWorld(true)
      hand.skeleton.update()
      const card = new Matrix4().copy(grip.matrixWorld).invert().multiply(hand.matrixWorld)
      const attrs = hand.geometry.attributes
      let thumb = Infinity,
        index = -Infinity
      for (let i = 0; i < attrs.position.count; i++) {
        hand.getVertexPosition(i, point).applyMatrix4(card).divideScalar(size)
        if (Math.abs(point.x) > 0.0614 || Math.abs(point.y) > 0.039) continue
        const name = hand.skeleton.bones[attrs.skinIndex.getX(i)].name
        if (name.includes('Thumb')) thumb = Math.min(thumb, point.z)
        else if (name.includes('Index')) index = Math.max(index, point.z)
        else assert.ok(Math.abs(point.z) > 0.001, p.id + ' ' + label + ' unexpected digit at face')
      }
      assert.ok(thumb >= 0 && thumb < 0.0022, p.id + ' ' + label + ' thumb ' + thumb)
      assert.ok(index <= 0.00025 && index > -0.0022, p.id + ' ' + label + ' index ' + index)
    }
    actor.update(1 / 60, 0, {
      presenting: true,
      cardFrame: actor.cardFrame,
      [left ? 'leftTarget' : 'target']: new Vector3(0, 1.33, 0.52),
    })
    check('title')
    const animate = fightPose(actor, p.id)
    Object.assign(p, desk, { yaw: Math.PI })
    for (let i = 0; i <= 100; i++) {
      p.swing = i < 27 ? (i + 1) / 28 : 0
      p.dash = i >= 27 && i < 40 ? 0.17 : 0
      p.spin = i >= 40 && i < 74 ? 0.56 - (i - 40) / 60 : 0
      p.reach = i >= 74 ? 1 : 0
      animate(p, 1 / 60, i / 60, {}, i === 0)
      if ([3, 13, 35, 47, 57, 69, 76, 100].includes(i)) check('frame ' + i)
    }
    const distance = grip.getWorldPosition(point).distanceTo(new Vector3(0, 1.161, -8.115))
    assert.ok(distance < 0.015, p.id + ' misses the reader by ' + distance)
    p.reach = 0
    const up = new Vector3(0, 1, 0)
    for (const kind of ['dash', 'spin']) {
      launch(p, kind, left ? -1 : 1, 0, true, false)
      let highest = 0,
        inverted = false
      for (let i = 0; i < 72; i++) {
        p.stun = Math.max(0, p.stun - 1 / 60)
        advanceFlight(p, 1 / 60, () => {})
        animate(p, 1 / 60, i / 60, { opts: { reduced: false } }, false)
        highest = Math.max(highest, actor.root.getObjectByName('Hips').getWorldPosition(point).y)
        if (up.set(0, 1, 0).applyQuaternion(actor.root.quaternion).y < -0.9) inverted = true
        if ([6, 15, 28, 39, 47, 55, 71].includes(i)) check(kind + ' frame ' + i)
      }
      assert.ok(highest > 1.6, p.id + ' ' + kind + ' apex ' + highest)
      assert.equal(inverted, kind === 'spin')
      assert.equal(actor.root.position.y, 0)
      assert.equal(actor.root.rotation.x, 0)
      assert.equal(actor.root.rotation.z, 0)
    }
  }
})
