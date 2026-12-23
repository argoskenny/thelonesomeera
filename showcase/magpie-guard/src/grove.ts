import type { Wood } from './wood'
import type { Scene, PerspectiveCamera } from 'three'
import type { Obstacle } from './terrain'
import { plant } from './grove/forest'
import { city } from './grove/city'
import { amenities } from './grove/park'

/** The entire grove is generated in world metres. Placement of furniture is
 * reserved before planting, so trunks cannot grow through the pavilion. */
export async function createGrove(scene: Scene, obs: Obstacle[], solid: Wood) {
  const grove = plant(scene, obs, solid)
  city(scene)
  const visitors = amenities(scene, obs)
  const wind = await grove
  return {
    update(time: number, camera: PerspectiveCamera, low: boolean) {
      wind(time, camera, low)
      visitors(time, camera, low)
    },
  }
}
