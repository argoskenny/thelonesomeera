import test from 'node:test'
import assert from 'node:assert/strict'
import { departureHint, keys, keyMap, quickControls, shortcut } from '../src/controls.js'
import { command, newTrip, tick } from '../src/simulation.js'
import { dict } from '../src/ui.js'

test('displayed keys match the events and both languages have captions',()=>{
  const codes={'↑':'ArrowUp','↓':'ArrowDown',Esc:'Escape'}
  for(const [action,label] of [...quickControls,...Object.keys(keys).map(key=>[key,key])]){
    const key=shortcut(action)
    assert.equal(keyMap[codes[key] || (key.length===1?'Key'+key:key)],action)
    assert.equal(dict[label].filter(Boolean).length,2)
  }
  assert.equal(keyMap.ArrowDown,'brake')
  assert.equal(keyMap.F1,'guide')
})

test('departure prompts promise automatic power only when the door command will queue it',()=>{
  for(const options of [{},{touch:true},{assist:false},{direction:-1},{notch:-8}]){
    const {touch,...settings}=options
    const t={...newTrip(),...settings}
    const hint=departureHint(t,touch)
    assert.equal(hint.key,touch?'door':'confirm')
    command(t,hint.key)
    for(let i=0;i<160;i++)tick(t,1/90)
    assert.equal(t.doors,0)
    assert.equal(hint.message==='launch',t.notch>0)
  }
})
