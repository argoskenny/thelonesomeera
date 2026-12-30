// Rebuild the HUD art from the same heads, costumes and eyes as the match.
// This module is served only by the development server.
import * as T from 'three'
import { createPerson, loadCast } from '../src/cast.js'
import { roles } from '../src/game.js'

export async function makePortraits() {
  await loadCast()
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(448, 448)
  renderer.toneMapping = T.ACESFilmicToneMapping
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 168
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const scene = new T.Scene()
  const lamp = (color, power, x, y, z) => {
    const source = new T.DirectionalLight(color, power)
    source.position.set(x, y, z)
    scene.add(source)
  }
  scene.add(new T.HemisphereLight(0xfff1e8, 0xffc098, 1.45))
  lamp(0xfff3db, 2.3, 3, 4, 4)
  lamp(0xffba67, 4.5, -1.5, 2, -2)
  lamp(0xacfaff, 1, -2, 0.2, 2)
  const camera = new T.PerspectiveCamera(21, 1, 0.05, 4)
  const photos = {}
  for (const role of roles) {
    const actor = createPerson(role)
    const sign = role === 'player' ? 1 : -1
    scene.add(actor.root)
    actor.root.rotation.y = sign * 0.34
    actor.update(0.05, 0.7, { look: -sign * 0.06, talk: ['uncle', 'granny'].includes(role) })
    const center = actor.face.getWorldPosition(new T.Vector3())
    center.y -= 0.037
    center.x -= sign * 0.019
    camera.position.copy(center).add(new T.Vector3(0, 0.028, 1.04))
    camera.lookAt(center)
    renderer.render(scene, camera)
    ctx.clearRect(0, 0, 168, 168)
    ctx.drawImage(renderer.domElement, 0, 0, 168, 168)
    photos[role] = canvas.toDataURL('image/webp', 0.95).split(',')[1]
    scene.remove(actor.root)
  }
  renderer.dispose()
  return photos
}
