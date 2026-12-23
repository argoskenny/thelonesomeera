/** Node 24+. Optional first path records local poses for check.py. The second
 * path stores continuous real-time animation for the Blender source file.
 * node tools/bird/pose-check.mjs ../poses.json ../motion.json
 */
import { createHero } from '../../src/hero.ts'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const glb = readFileSync(new URL('../../public/birds/magpie.glb', import.meta.url))
// Isolate deformation and aim in Node without a browser or WebGL context.
// Strip image bindings only. Keep binary accessors and rest pose untouched.
const bytes = glb.readUInt32LE(12)
const meta = JSON.parse(glb.subarray(20, 20 + bytes))
for (const mat of meta.materials) {
  delete mat.normalTexture
  delete mat.pbrMetallicRoughness.baseColorTexture
}
glb.fill(32, 20, 20 + bytes)
glb.write(JSON.stringify(meta), 20, bytes)
GLTFLoader.prototype.loadAsync = function () {
  return this.parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '')
}
const h = await createHero()
let tris = 0
h.root.traverse((o) => {
  if (!o.isSkinnedMesh) return
  const g = o.geometry
  tris += g.index.count / 3
  for (const k of Object.values(g.attributes)) assert(k.array.every(Number.isFinite))
  for (const arr of Object.values(g.morphAttributes))
    for (const k of arr) assert(k.array.every(Number.isFinite))
  for (let i = 0; i < g.attributes.skinWeight.count; i++) {
    let w = 0
    for (let j = 0; j < 4; j++) w += g.attributes.skinWeight.getComponent(i, j)
    assert(Math.abs(w - 1) < 0.0001)
  }
})
console.log('Triangles', tris)
const out = {}
const v = new Vector3()
// The longest central front claw is found geographically in the rest
// geometry, then read from the skinned mesh, including the live Curl weight.
const feet = h.root.getObjectByName('Keratin')
const position = feet.geometry.attributes.position
const target = new Vector3(.01784, .00025, -.0552)
let nearest = Infinity
let tip = -1
for (let i = 0; i < position.count; i++) {
  const d = v.fromBufferAttribute(position, i).distanceToSquared(target)
  if (d < nearest) { nearest = d; tip = i }
}
assert(nearest < .001 ** 2)
let t = 0
const land = {
  grounded: true,
  speed: 0,
  climb: 0,
  flap: 0,
  dive: 0,
  bank: 0,
  look: 0,
  strike: 0,
}
const fly = { ...land, grounded: false, speed: 8 }
function collect() {
  const snapshot = {}
  h.root.traverse((o) => {
    if (o.isBone) {
      const rot = o.rotation.toArray().slice(0, 3)
      if (o.name === 'Body') {
        rot[0] += Math.PI / 2
        snapshot.height = o.position.y - 0.1218
      }
      snapshot[o.name] = [...rot, o.rotation.order]
    }
    if (o.morphTargetInfluences) snapshot[o.name] = o.morphTargetInfluences.slice()
  })
  return snapshot
}
function frame(key, pose, n = 45) {
  for (let i = 0; i < n; i++) {
    t += 1 / 60
    h.update(1 / 60, { ...pose, time: t })
  }
  h.root.updateMatrixWorld(true)
  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = new Vector3(-Infinity, -Infinity, -Infinity)
  out[key] = collect()
  h.root.traverse((o) => {
    if (!o.isSkinnedMesh) return
    o.skeleton.update()
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      o.getVertexPosition(i, v)
      v.applyMatrix4(o.matrixWorld)
      min.min(v)
      max.max(v)
    }
  })
  h.beak.getWorldPosition(v)
  const mm = (v) => v.toArray().map((k) => +(k * 1000).toFixed(1))
  console.log(key, 'muzzle', mm(v), 'min', mm(min), 'max', mm(max))
  assert(min.length() < 0.75 && max.length() < 0.8)
  if(key==='strike'||key==='idle'||key==='perch') {
    const toe=h.root.getObjectByName('ToesR')
    const pad = toe.getWorldPosition(new Vector3())
    const point = feet.getVertexPosition(tip, new Vector3()).applyMatrix4(feet.matrixWorld)
    console.log(key, 'right ankle', mm(pad), 'claw tip', mm(point))
    if (key==='strike') assert(point.distanceTo(new Vector3(.028,-.051,-.075)) < .004)
    if (key==='perch') assert(point.y < -.006 && point.z > -.045)
    if (key==='idle') assert(Math.abs(point.y) < .001)
  }
  if (key === 'glide') assert(max.x - min.x > 0.588)
  if (key === 'idle') assert(max.x - min.x < 0.164)
  if (['idle', 'landing', 'walk', 'run', 'amble'].includes(key)) assert(min.y > -0.002 && min.y < 0.004)
  if (key === 'dive') assert(max.x - min.x < 0.391)
  if (key === 'strike') assert(min.y < -.04 && min.y > -.058)
  if (key === 'perch') assert(min.y < -.035)
  if (key === 'glide') assert(max.z > .472 && min.z < -.164)
}
frame('idle', land)
frame('perch', { ...land, perched: true }, 90)
frame('look', { ...land, look: -1 })
frame('amble', { ...land, amble: 1, speed: .334 })
frame('walk', { ...land, speed: 0.71 })
frame('run', { ...land, speed: 2.5 })
frame('launch', { ...fly, flap: 1, climb: 5 }, 5)
frame('flap', { ...fly, flap: 1 }, 15)
frame('down', { ...fly, flap: 1 }, 5)
frame('glide', fly)
frame('dive', { ...fly, dive: 1 })
frame('steer', { ...fly, bank: 0.95, flap: 0.72 })
frame('strike', { ...fly, strike: 1 })
frame('release', { ...fly, strike: .47 }, 3)
frame('landing', land, 6)
frame('watch', { ...land, look: .51 })
frame('rest', land)
frame('skim', { ...fly, clearance: 0, flap: 1 })
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out))
if (process.argv[3]) {
  const frames = [],
    markers = {}
  function take(name, count, sample) {
    markers[frames.length + 1] = name
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1)
      const pose = sample(u)
      h.update(1 / 60, { ...pose, time: frames.length / 60 })
      frames.push({ ...collect(), attitude: [pose.pitch || 0, -pose.bank, 0] })
    }
  }
  const wave = (u) => Math.sin(Math.PI * u)
  take('棲枝 Perch', 90, () => ({ ...land, perched: true }))
  take('觀察 Look', 100, (u) => ({ ...land, look: 1.05 * Math.sin(2 * Math.PI * u) }))
  take('踱步 Amble', 70, (u) => ({ ...land, amble: wave(u), speed: .41 * u }))
  take('步行 Walk', 90, (u) => ({ ...land, speed: 0.55 + 0.18 * u }))
  take('奔跑 Run', 72, (u) => ({ ...land, speed: 0.85 + 1.65 * u }))
  take('起飛 Launch', 32, (u) => ({ ...fly, climb: 5, clearance: u, flap: 1, pitch: wave(u) * 0.52 }))
  take('振翅 Wingbeat', 84, () => ({ ...fly, flap: 0.93 }))
  take('滑翔 Glide', 84, () => fly)
  take('俯衝 Dive', 74, (u) => ({
    ...fly,
    dive: wave(u) ** 0.65,
    climb: -7 * wave(u),
    pitch: -0.9 * wave(u),
  }))
  take('急轉 Turn', 66, (u) => ({ ...fly, bank: -wave(u), flap: 0.42 * wave(u), look: 0.57 * wave(u) }))
  take('接近 Approach', 78, (u) => ({ ...fly, climb: -1.4*u, flap: .51*wave(u) }))
  take('點擊 Strike', 34, (u) => ({ ...fly, strike: wave(u)**2 }))
  take('回升 Recover', 41, (u) => ({ ...fly, climb: 5 * wave(u), flap: wave(u), bank: .37 * wave(u) }))
  take('降落 Land', 52, (u) =>
    u < 0.46
      ? { ...fly, climb: -2.5, flap: 0.44, clearance: 0.46 - u, pitch: 0.19 * wave(u * 2) }
      : land,
  )
  take('待機 Rest', 52, () => land)
  writeFileSync(process.argv[3], JSON.stringify({ frames, markers }))
}
