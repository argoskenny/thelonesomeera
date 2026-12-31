import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { collection, finish, joinery, parts, samples } from '../src/catalogue'
import { stills } from '../src/studio/finishes'

test('Sella’s annotations follow the chosen frame and upholstery on reverse scroll', () => {
  const unchanged = parts.map((x) => ({ ...x }))
  for (let i = 0; i < samples.length; i++) {
    const [frame, seat] = finish(0, i)
    const labels = joinery(i)
    const rail = frame === 'oak' ? /oak/ : frame === 'metal' ? /Aluminum/ : /walnut/
    const seatLabel = seat === 'boucle' ? /bouclé/ : seat === 'leather' ? /Black Leather/ : /Aniline/
    assert.match(labels[0].en, rail)
    assert.match(labels[1].en, seatLabel)
    assert.equal(labels[3].zh.includes('合金'), frame === 'metal')
    assert.deepEqual(labels[2], parts[2])
    for (const label of labels) assert.match(label.zh, /\p{Script=Han}/u)
  }
  assert.deepEqual(parts, unchanged)
})

test('the still edition and the 3D experience have all their local photographs', () => {
  const prints = [
    'sella',
    'portrait',
    'joinery',
    'house',
    ...collection.map((p) => 'piece-' + p.name.toLowerCase()),
    'room-dawn',
    'room-noon',
    'room-gold',
    'room-night',
  ]
  const assets = [...stills, 'atelier', 'timber', 'oak-grain', 'hide', 'fleece', 'stone']
  for (const folder of ['images', 'prints']) {
    for (const id of folder === 'images' ? assets : prints) {
      const bytes = readFileSync(new URL(`../public/${folder}/${id}.webp`, import.meta.url))
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id)
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', id)
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, id)
    }
  }
})
