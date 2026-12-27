import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quiet, readSpeech, greeting, eyelids, facialPerformance } from '../src/performance.js'
import { inBetween } from '../src/motion.js'
import { Sound } from '../src/sound.js'

// Short, isolated test signals for the analysis bands. Nothing is played.
function band(sampleRate, frequency) {
  const samples = Float32Array.from({ length: sampleRate * 0.48 }, (_, n) =>
    n / sampleRate < 0.2 || n / sampleRate > 0.39 ? 0 : 0.16 * Math.sin((2 * Math.PI * frequency * n) / sampleRate),
  )
  return {
    sampleRate,
    getChannelData(i) {
      assert.equal(i, 0)
      return samples
    },
  }
}

test('jaw anticipation, articulation and silence across playback sample rates', () => {
  for (const rate of [44100, 48000, 96000]) {
    const body = band(rate, 780)
    const low = readSpeech(band(rate, 210), 0.27)
    const vowel = readSpeech(body, 0.27)
    const hiss = readSpeech(band(rate, 6800), 0.27)
    assert.ok(vowel.open > 0.84 && low.round > 0.8 && hiss.spread > 0.8)
    assert.ok(vowel.open > hiss.open * 3 && vowel.round < low.round)
    assert.equal(readSpeech(body, 0.108), quiet)
    assert.ok(readSpeech(body, 0.179).open > 0.52)
    assert.equal(readSpeech(body, 0.425), quiet)
    assert.equal(readSpeech(body, 0.772), quiet)
  }
})

test('voice offset follows the playback clock and the speaking role', () => {
  const uncle = band(48000, 780)
  const sound = Object.assign(Object.create(Sound.prototype), {
    buffers: { uncle },
    ctx: { currentTime: 1.0 },
    mixes: [1, 1, 1],
    voice: { name: 'uncle', actor: 0, rate: 1, start: 1, offset: 0.09, duration: 0.23 },
  })
  assert.equal(sound.mouth(0), quiet)
  sound.ctx.currentTime = 1.14
  assert.ok(sound.mouth(0).open > 0.8)
  assert.equal(sound.mouth(1), null)
  assert.equal(sound.mouth(2), null)
  sound.ctx.currentTime = 1.24
  assert.equal(sound.mouth(0), quiet)
  sound.voice = null
  assert.equal(sound.mouth(0), null)
  sound.pending = { name: 'aunt', actor: 1 }
  assert.equal(sound.mouth(1), quiet)
})

test('Uncle Ho shares a recording with Uncle but drives only the opponent at his own rate', () => {
  const uncle = band(48000, 780)
  const rate = 0.884
  const sound = Object.assign(Object.create(Sound.prototype), {
    buffers: { uncle },
    ctx: { currentTime: 1.39 },
    mixes: [1, 1, 1],
    voice: { actor: 1, name: 'uncle', rate, offset: 0, start: 1, duration: 1 },
  })
  assert.equal(sound.mouth(0), null)
  assert.deepEqual(sound.mouth(1), readSpeech(uncle, (sound.ctx.currentTime - 1) * rate))
  assert.ok(sound.mouth(1).open > 0.5)
  assert.equal(readSpeech(uncle, 0.39), quiet)
})

test('the replay interpolates lip motions without borrowing the next voice', () => {
  const a = { p: [], props: [], t: 1, clock: 1, slow: 0, mouth: quiet, voice: 0 }
  const b = { ...a, t: 2, mouth: { open: 0.84, round: 0.56, level: 0.9, spread: 0.1 } }
  assert.deepEqual(inBetween(a, b, 1.5).mouth, { open: 0.42, round: 0.28, level: 0.45, spread: 0.05 })
  b.voice = 1
  assert.equal(inBetween(a, b, 1.9).mouth, quiet)
  assert.equal(inBetween(a, b, 2).mouth, b.mouth)
})

test('slow-motion combat leaves the recorded dialogue clock intact', () => {
  function pose(dt) {
    const rig = () => ({ morphTargetInfluences: [] })
    const lipMesh = rig()
    const express = facialPerformance({
      eye: rig(),
      complexion: rig(),
      lipMesh,
      irisMap: { offset: { set() {} }, userData: { convergence: {} } },
    })
    express({ reset: true, phonation: quiet })
    const phrase = band(48000, 780)
    for (let n = 0; n < 20; n++) express({ dt, speechDt: 1 / 60, phonation: readSpeech(phrase, n / 60) })
    return lipMesh.morphTargetInfluences[1]
  }
  assert.ok(pose(1 / 60) > 0.8)
  assert.equal(pose(0.3 / 60), pose(1 / 60))
})

test('blink timing, distinct eye rhythms and turn-taking in the title scene', () => {
  assert.equal(eyelids(1.88, false), 1)
  assert.equal(eyelids(1.88, true), 0)
  assert.ok(eyelids(1.82, false) > eyelids(1.968, false))
  const samples = Array.from({ length: 478 }, (_, i) => [greeting(i * 0.01, false), greeting(i * 0.01, true)])
  assert.ok(samples.every(([a, b]) => !(a.level && b.level)))
  assert.ok(samples.some(([a, b]) => a.level === 0 && b.level === 0))
  for (const i of [0, 1]) assert.ok(samples.some((row) => row[i].open > 0.8))
})
