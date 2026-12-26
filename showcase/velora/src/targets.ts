import { Object3D, Vector3 } from 'three'

// The camera and the HTML leader lines use the very same moving reference.
// Positions are relative to the part, in metres. Width is the macro shot's
// horizontal field, chosen to keep nearby mating surfaces in the picture.
export function target(parent: Object3D, x: number, y: number, z: number, width: number, dock?: Object3D) {
  const local = new Vector3(x, y, z)
  const position = new Vector3()
  return {
    width,
    position,
    dock,
    update() {
      position.copy(local).applyMatrix4(parent.matrixWorld)
    },
  }
}
export type Target = ReturnType<typeof target>
