import assert from 'node:assert/strict'
import test from 'node:test'
import { cockpitHash, cockpitIndex, nearestYaw, seatView, stations } from '../src/seat'
import { guides, hues, profiles } from '../src/cockpit-copy'

test('cockpit links round-trip without claiming any of the film or engineering stops', () => {
  for (let i = -1; i < stations.length; i++) assert.equal(cockpitIndex(cockpitHash(i)), i)
  for (const hash of ['', '#engineering', '#engineering/motor', '#cockpit/unknown', '#cockpit-preview'])
    assert.equal(cockpitIndex(hash), null)
})

test('recentring takes the short path after multiple complete turns', () => {
  for (const start of [-4097, -718, -298, -3, 28, 310, 953, 1890]) {
    for (const end of [-40, -4, 0]) {
      const target = nearestYaw(start, end)
      assert.ok(Math.abs(start - target) <= 180)
      assert.ok(Number.isInteger((target - end) / 360))
    }
  }
})

test('the wheel, cluster and console stay in the visible area beside or above the notes', () => {
  const dimensions = [
    [0.364, 0.258, 0, 0.608, 0.885],
    [0.467, 0.149, 0, 0.795, 1.085],
    [0.23, 0.427, 0.317, 0.52, 0.73],
  ]
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 830],
    [1440, 900],
    [1920, 1080],
  ]) {
    for (const [part, [w, h, x, y, z]] of dimensions.entries()) {
      const view = seatView(part, width, height)
      const span = 2 * Math.hypot(view.eye - y, view.z - z, x) * Math.tan((view.fov * Math.PI) / 360)
      const vertical = h / span
      const horizontal = ((w / span) * height) / width
      assert.ok(view.cx - horizontal / 2 > (width > height ? 0.35 : 0))
      assert.ok(view.cx + horizontal / 2 < 1)
      assert.ok(view.cy - vertical / 2 > 0.075)
      assert.ok(view.cy + vertical / 2 < (height >= width ? 0.51 : 0.85))
    }
  }
})

test('every 3D cockpit setting has a bilingual description and feedback', () => {
  assert.equal(guides.length, stations.length)
  guides.forEach((entry, i) => {
    assert.equal(entry.options.length, [profiles.length, 2, hues.length][i])
    assert.equal(entry.notes.length, entry.options.length)
    for (const [en, zh] of [
      entry.name,
      entry.title,
      entry.intro,
      entry.control,
      ...entry.options,
      ...entry.notes,
    ]) {
      assert.ok(en.length && zh.length && en !== zh)
    }
  })
})
