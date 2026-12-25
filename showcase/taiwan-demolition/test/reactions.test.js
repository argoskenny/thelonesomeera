import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sticker } from '../src/reactions.js'

test('each mishap, complaint and result has a unique portrait in the sheet', () => {
  const objects = ['planter','cone','barrier','fence','roadSign','sign','cover','tree','pole','wire','scooter']
  const events = [...objects.map(key=>key+'Complaint'),'wrong','soup','bill','gone',
    'noiseHigh','almost','furious','finish','debts']
  const icon = {dataset:{},style:{}}
  const positions = new Set()
  for (const name of events) {
    sticker(icon,name)
    assert.equal(icon.hidden,false,name)
    positions.add(icon.style.backgroundPosition)
  }
  assert.equal(positions.size,20)
  sticker(icon,'planterComplaint')
  assert.equal(icon.style.backgroundPosition,'25% 0%')
  sticker(icon,'furious')
  assert.equal(icon.style.backgroundPosition,'0% 0%')
  sticker(icon,'')
  assert.equal(icon.hidden,true)
})
