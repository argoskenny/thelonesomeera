import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Mesh, Texture, Vector3 } from 'three'
import { collection, finish } from '../src/catalogue'
import { daylight, Library, Palette } from '../src/studio/finishes'
import { sella } from '../src/studio/sella'
import { lume, nodo, onda, piana, riva } from '../src/studio/objects'
import { batch } from '../src/studio/props'
import { score } from '../src/score'

function dimensions(object: Group) {
  const bounds = new Box3()
  object.updateMatrixWorld(true)
  let triangles = 0
  let calls = 0
  object.traverse((o) => {
    if (!(o instanceof Mesh) || o.material.transparent || o.isInstancedMesh) return
    bounds.expandByObject(o, true)
    for (const name of ['position', 'normal', 'uv']) {
      const a = o.geometry.getAttribute(name)
      assert.ok(a && a.array.every(Number.isFinite), name)
    }
    triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
    calls++
  })
  const size = bounds.getSize(new Vector3()).multiplyScalar(100)
  return { size: [size.x, size.z, size.y], feet: bounds.min.y, triangles, calls }
}

const makers = [
  (p: Palette, f: boolean) => sella(p, f).root,
  riva,
  piana,
  (p: Palette, f: boolean) => lume(p, f).root,
  nodo,
  onda,
]
const lib = new Library()
const maps = new Map<string, Texture>()
lib.get = (key: string) => {
  if (!maps.has(key)) maps.set(key, new Texture())
  return maps.get(key)!
}
for (const [i, make] of makers.entries()) {
  const item = collection[i]
  test(item.name + ' matches the catalogue before and after batching, including lower LOD', () => {
    const p = new Palette(lib, finish(i, item.initial))
    let full = 0
    for (const fine of [true, false]) {
      const root = make(p, fine)
      const before = dimensions(root)
      assert.ok(Math.abs(before.feet) < 0.0041)
      for (const [axis, d] of before.size.entries())
        assert.ok(Math.abs(d - item.dimensions[axis]) < 1.2, `${d} cm on axis ${axis}`)
      batch(root)
      const after = dimensions(root)
      assert.equal(after.triangles, before.triangles)
      assert.ok(after.calls <= before.calls)
      for (let a = 0; a < 3; a++) assert.ok(Math.abs(before.size[a] - after.size[a]) < 0.001)
      if (fine) full = before.triangles
      else assert.ok(full > before.triangles)
    }
  })
}

test('all five screen anchors follow the actual pieces and completely reassemble', () => {
  const chair = sella(new Palette(lib, finish(0, 1)))
  function positions(t: number) {
    chair.explode(score(t).spread)
    chair.root.updateMatrixWorld(true)
    return Array.from({ length: 5 }, (_, i) => chair.locate(i, new Vector3()).toArray())
  }
  const assembled = positions(0)
  const separated = positions(2.3)
  for (let i = 1; i < 5; i++) assert.ok(separated[i - 1][1] > separated[i][1])
  assert.deepEqual(positions(3.74), assembled)
  for (let i = 0; i < 70; i++) positions(i / 19)
  assert.deepEqual(positions(2.3), separated)
  assert.deepEqual(positions(0), assembled)
})

test('brushed aluminium and leather replace the two PBR texture maps after blending', () => {
  const p = new Palette(lib, finish(0, 1))
  p.update(finish(0, 4), 1, false)
  assert.equal(p.wood.mat.map, lib.get('timber'))
  p.update(finish(0, 4), 1.7, false)
  assert.equal(p.wood.mat.map, lib.get('brushed'))
  assert.equal(p.soft.mat.map, lib.get('hide'))
  p.update(finish(0, 3), 2, true)
  assert.equal(p.soft.mat.map, lib.get('fleece'))
})

test('linear HDR panorama contains radiance above display white', () => {
  const hdr = daylight()
  assert.equal(hdr.image.width, 2 * hdr.image.height)
  assert.ok(hdr.image.data.some((n) => n > 0x3c00))
  hdr.dispose()
})
