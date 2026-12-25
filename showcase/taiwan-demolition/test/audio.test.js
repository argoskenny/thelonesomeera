import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { SiteAudio } from '../src/audio.js'

function capture() {
  const audio = new SiteAudio()
  const events = []
  audio.play = (key, point) => events.push({ key, point: point.clone() })
  return { audio, events, keys: () => events.map(e => e.key) }
}

test('only a burst of failed floors at one address produces a collapse', () => {
  const { audio, keys } = capture()
  const fail = (kind, building, time) => audio.event('break', { kind, building }, new Vector3(), 120, 2, time)
  for (let i = 0; i < 40; i++) fail('wall', 1, .1)
  fail('slab', 1, .2)
  fail('slab', 2, .3)
  fail('slab', 2, .4)
  fail('column', 1, .85)
  fail('beam', 1, .9)
  assert.ok(keys().includes('strain'))
  fail('slab', 1, .96)
  fail('slab', 1, 1.1)
  assert.ok(!keys().includes('collapse'))
  for (let i = 0; i < 10; i++) fail('slab', 1, 1.2 + .02*i)
  assert.equal(keys().filter(k => k === 'collapse').length, 1)
  assert.equal(keys().filter(k => k === 'fall').length, 1)
  audio.reset()
  fail('slab', 2, .5)
  assert.equal(keys().filter(k => k === 'collapse').length, 1)
})

test('a frame keeps the strongest contact and its location, small debris lacks a heavy thump', () => {
  const { audio, keys, events } = capture()
  const point = new Vector3(4, 0, -7)
  audio.event('land', {kind:'metal'}, point, 12000)
  point.x = 7
  audio.event('land', {kind:'slab'}, point, 6000)
  audio.land()
  audio.land()
  assert.deepEqual(keys(), ['metal'])
  assert.equal(events[0].point.x, 4)
  audio.event('land', {kind:'wall'}, point, 1600)
  audio.land()
  assert.deepEqual(keys(), ['metal','rubble'])
  audio.event('land', {kind:'slab'}, point, 16000)
  audio.land()
  assert.deepEqual(keys().slice(-2), ['slam','rubble'])
})

test('tool motion and contact are separate and change with the surface', () => {
  const { audio, keys } = capture()
  const point = new Vector3()
  for (let tool = 0; tool < 4; tool++) audio.swing(tool, point)
  assert.deepEqual(keys(), ['swish','ram','chain'])
  audio.event('hit', {kind:'column', mass:300}, point, 24, 1)
  audio.event('hit', {kind:'sign', mass:20}, point, 255, 2)
  audio.event('hit', {kind:'slab', mass:400}, point, 430, 3)
  assert.deepEqual(keys().slice(3), ['jack','stone','metal','stone','slam','chain'])
})

test('sound loses level and treble with distance, panning follows camera orientation', () => {
  const audio = new SiteAudio()
  const voice = {
    point: new Vector3(2,0,0), volume: 1,
    filter:{frequency:{}}, level:{gain:{}}, stereo:{pan:{}}
  }
  audio.spatial(voice, 0, true)
  const near = voice.level.gain.value
  const cutoff = voice.filter.frequency.value
  assert.ok(voice.stereo.pan.value > 0)
  voice.point.x = 42
  audio.right.negate()
  audio.spatial(voice, 1, true)
  assert.ok(voice.stereo.pan.value < 0)
  assert.ok(voice.level.gain.value < near)
  assert.ok(voice.filter.frequency.value < cutoff)
})
