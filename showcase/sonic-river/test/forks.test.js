import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { createCourse, frame } from '../src/course.js'
import { buildRoadMeshes } from '../src/track.js'

const forks = ['day', 'night', 'sunset'].flatMap(stage => createCourse(stage).sections.filter(s => s.alt))

// The original fork had valid centre lines, but the upper deck and its piers
// passed through riders on the low branch. Probe the actual rendered triangles.
for (const fork of forks) {
  test('clear riding surface and chase camera on both paths at ' + Math.round(fork.start) + ' m', () => {
    const scene = new Scene()
    const paving = new MeshBasicMaterial({ side: DoubleSide })
    buildRoadMeshes(scene, [fork], { [fork.surface]: paving })
    scene.updateMatrixWorld()
    const ray = new Raycaster()
    const f = frame(), eye = new Vector3(), tyre = new Vector3()
    const surfaces = [], solids = []
    scene.traverse(mesh => {
      if (!mesh.isMesh) return
      solids.push(mesh)
      if (mesh.material === paving) surfaces.push(mesh)
    })
    for (const path of [fork.main, fork.alt]) {
      for (let d = .25; d < path.size; d += 1) {
        path.sample(d, f)
        for (const x of [-4.05, 0, 4.05]) {
          const where = (path === fork.alt ? 'shortcut' : 'main') + ' d=' + d + ' x=' + x
          tyre.copy(f.p).addScaledVector(f.right, x)
          ray.ray.origin.copy(tyre).addScaledVector(f.up, .1)
          ray.ray.direction.copy(f.up).negate()
          ray.far = .2
          const ground = ray.intersectObjects(surfaces, false)
          assert.ok(ground.length && ground.every(hit => Math.abs(hit.distance - .1) < .025),
            'missing or overlapping deck on ' + where)
          ray.ray.direction.copy(f.up)
          ray.far = 4
          assert.equal(ray.intersectObjects(solids, false).length, 0, 'rider obstructed on ' + where)
          if (d < 4) continue
          eye.copy(tyre).addScaledVector(f.f, -4).addScaledVector(f.up, 2)
          ray.ray.origin.copy(tyre).addScaledVector(f.up, 1)
          ray.ray.direction.subVectors(eye, ray.ray.origin).normalize()
          ray.far = eye.distanceTo(ray.ray.origin)
          assert.equal(ray.intersectObjects(solids, false).length, 0, 'camera obstructed on ' + where)
        }
      }
    }
  })
}
