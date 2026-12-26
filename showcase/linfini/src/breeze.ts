import * as T from 'three'
import bend from './bend.glsl?raw'

// All draws, including the shadow map and the two optical views, must use
// exactly the same deformed position. The lit passes also need the normal.
export function attachBreeze(material: T.Material, gust: T.Vector4, time: { value: number }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = { value: gust }
    shader.uniforms.windTime = time
    shader.vertexShader =
      bend +
      shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += flutter(position);')
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n objectNormal = tiltBlade(position, objectNormal);',
        )
  }
}

// The stems and the flower heads have different resonance and drag. The
// driving signal is velocity in the bottle's frame, including touch rotation.
class Branch {
  x = 0
  y = 0
  private dx = 0
  private dy = 0

  constructor(
    private frequency: number,
    private drag: number,
  ) {}

  update(dt: number, x: number, y: number) {
    if (dt === 0) {
      this.x = this.dx = this.y = this.dy = 0
      return
    }
    const steps = Math.ceil(dt * 120)
    const h = dt / steps
    for (let i = 0; i < steps; i++) {
      this.dx += h * (this.frequency ** 2 * (x - this.x) - this.drag * this.dx)
      this.dy += h * (this.frequency ** 2 * (y - this.y) - this.drag * this.dy)
      this.x += h * this.dx
      this.y += h * this.dy
    }
  }
}

export function breeze() {
  const near = new Branch(10.4, 7.8)
  const far = new Branch(7.2, 5.8)
  const tips = new Branch(14.2, 8.3)
  const gust = new T.Vector4()
  const time = { value: 0 }
  const lastPointer = new T.Vector2()
  let lastYaw = 0,
    lastTilt = 0,
    last = -1

  function advance(t: number, pointer: T.Vector2, yaw: number, tilt: number, reset: boolean) {
    const dt = reset || t - last > 0.15 || t <= last ? 0 : t - last
    const angle = yaw - lastYaw
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle))
    const driveX = dt ? Math.tanh((0.26 * (pointer.x - lastPointer.x) + 0.112 * turn) / dt) : 0
    const driveY = dt ? Math.tanh((-0.24 * (pointer.y - lastPointer.y) - 0.19 * (tilt - lastTilt)) / dt) : 0
    near.update(dt, driveX, driveY)
    far.update(dt, driveX, driveY)
    tips.update(dt, driveX, driveY)
    lastPointer.copy(pointer)
    lastYaw = yaw
    lastTilt = tilt
    last = t
    time.value = t
    gust.set(tips.x, tips.y, far.x, far.y)
  }
  return { near, far, gust, advance, time }
}
