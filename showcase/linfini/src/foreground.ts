import * as T from 'three'
import { Spray, V, silk, type Skin } from './plant-surface'
import { blade, blossom, spike } from './botanicals'
import dewShader from './dew.frag?raw'

// In the coastal tracking shot, suspended beads act as moving ball lenses.
// Read the actual, undisturbed flacon pass, before the rack focus is applied.
function droplets(image: T.Texture, studio: T.Texture) {
  const plane = { value: 0 }
  const shader = new T.ShaderMaterial({
    uniforms: { image: { value: image }, studio: { value: studio }, plane },
    vertexShader: `
      varying vec3 entry, axis;
      varying float radius;
      void main(){
        entry=(modelViewMatrix*vec4(position,1.)).xyz;
        axis=normalMatrix*normal;
        radius=length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*vec4(entry,1.);
      }`,
    fragmentShader: dewShader,
  })
  const geometry = new T.SphereGeometry(1, 52, 32)
  const drops = new T.Group()
  const arcs = [
    // offset, depth, radius, lateral speed
    [0.04, 0.085, 0.0, 0.119, 4.17],
    [-0.32, 0.25, 0.57, 0.034, 4.01],
    [0.385, 0.009, -0.17, 0.047, 5.18],
    [-0.191, -0.13, 0.43, 0.028, 4.52],
    [0.263, 0.23, 0.56, 0.021, 4.66],
    [0.14, 0.368, -0.23, 0.038, 5.71],
    [0.454, -0.21, 0.305, 0.022, 4.8],
    [-0.23, 0.29, 0.0, 0.017, 3.78],
  ]
  for (const _ of arcs) drops.add(new T.Mesh(geometry, shader))
  function update(camera: T.Camera, t: number) {
    plane.value = camera.position.length() - 0.62
    const q = t - 0.479
    drops.children.forEach((drop, i) => {
      const [x, y, d, r, v] = arcs[i]
      drop.position.set(x - v * q, y + 0.78 * q - 5 * q * q, -2.41 + d + 8.91 * q)
      drop.scale.set(r, r * (1 + 0.071 * Math.sin(i * 6.75 + t * 12)), r)
      drop.rotation.z = 0.7 * Math.sin(t * 7 + i)
    })
  }
  return { drops, update }
}

// A loose outer petal, including the turned lip, central notch and the
// water clinging to the cupped face. The reverse is visible as it tumbles.
function petal(s: Spray, phase: number) {
  const shape = (u: number, v: number) => {
    const x = 2 * u - 1
    const width = 0.51 * (0.41 + 0.86 * v) * Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.45)
    const notch = 0.074 * Math.exp(-x * x * 32) * v ** 4
    const ripple = 0.013 * Math.sin(13 * x + phase + 2 * v) * v ** 3
    return V(
      x * width + 0.062 * Math.sin(4 * v + phase),
      v - 0.52 - notch + ripple + 0.037 * x * v,
      0.31 * x * x * width + 0.174 * Math.sin(3.92 * v) + x * (v - 0.3) * 0.24 + ripple - 0.083 * v ** 7,
    )
  }
  s.grid(s.skin.cuts.petal, silk, 48, 42, (u, v, uv, c) => {
    uv.x = 0.5 + (u - 0.5) * (0.46 + 0.54 * Math.sin(Math.PI * v))
    const tip = T.MathUtils.smoothstep(v, 0.78, 1)
    c.setRGB(0.82, 0.21 + tip * 2, 0.68 + tip * 3).multiplyScalar(0.19 + 0.72 * v + 0.21 * tip)
    return shape(u, v)
  })
  s.droplets(shape, 15, 0.026)
}

function group(s: Spray, id: number, layer: number) {
  if (id === 0) {
    blade(s, V(-0.82, -0.31, -0.24), V(1.69, 0.64, -0.05), 0.376, -0.37, 'vine', 17)
    if (!layer)
      spike(
        s,
        [V(-0.7, -0.27, -0.126), V(-0.26, 0.096, 0.18), V(0.23, 0.053, 0.21), V(0.55, -0.184, 0.189)],
        0.69,
      )
  } else if (id === 1) {
    petal(s, layer * 2.17)
  } else if (id === 2) {
    blade(s, V(-0.94, 0.15, 0), V(1.93, -0.29, 0.03), 0.284, 0.28, 'citrus', 23)
    if (layer) blossom(s, V(-0.16, -0.13, 0.25), 0.277, false)
  } else {
    if (!layer) blossom(s, V(), 0.727, true)
    else blade(s, V(-0.28, -0.86, 0), V(0.47, 1.71, 0.04), 0.244, -0.46, 'vanilla', 24)
  }
  const object = s.group('Passing ' + ['pepper vine', 'rose petal', 'citrus branch', 'vanilla orchid'][id])
  object.traverse((m) => {
    m.castShadow = m.receiveShadow = false
  })
  return object
}

export function foreground(skin: Skin, env: T.DataTexture, mobile: boolean, image: T.Texture) {
  const scene = new T.Scene()
  scene.environment = env
  const track = new T.Group()
  scene.add(track)
  const water = droplets(image, env)
  track.add(water.drops)
  const main = new T.DirectionalLight(0xffead1, 3.7)
  const rim = new T.DirectionalLight(0xffdda4, 8.6)
  const fill = new T.DirectionalLight(0xffdcc5, 1.12)
  main.position.set(-3, 4, 3)
  rim.position.set(2, 1, -2)
  fill.position.set(1, -2, 2)
  track.add(main, main.target, rim, rim.target, fill, fill.target)
  const sets = [0, 1, 2, 3].map((id) => {
    const s = new Spray(skin, !mobile, 184 + id)
    const parts = Array.from({ length: id === 1 ? 3 : 2 }, (_, i) => group(s, id, i))
    track.add(...parts)
    return parts
  })

  function pose(camera: T.PerspectiveCamera, id: number, t: number, scale: number, setback: number) {
    // Offsets are relative to the principal ray of the moving camera.
    // Separate paths at different depths open a gap for the reveal, then
    // carry the near edges past the eye without intersecting the near plane.
    track.quaternion.copy(camera.quaternion)
    track.position.copy(camera.position)
    track.translateZ(-setback * scale)
    track.scale.setScalar(scale)
    rim.color.setHex([0xffc169, 0xff929c, 0xc2f4ff, 0xffb455][id])
    main.intensity = [3.91, 2.65, 3.05, 1.65][id]
    main.color.setHex([0xffd59e, 0xffddd3, 0xabecff, 0xffca7c][id])
    water.drops.visible = id === 2
    if (id === 2) water.update(camera, t)
    for (const [j, parts] of sets.entries()) {
      parts.forEach((piece, i) => {
        piece.visible = id === j
        if (!piece.visible) return
        const q = t - 0.475 + (i === 1 ? (id === 0 ? 0.166 : 0.082) : i === 2 ? -0.064 : 0)
        const z = 2.67 - 10.1 * q
        piece.visible = z + setback > 0.48
        if (!piece.visible) return
        if (id === 0) {
          piece.position.set(5.4 * q + 0.015, (i ? -0.77 : -0.075) + q * 1.86, -z)
          piece.rotation.set(0.13 + 0.93 * q, -0.34 + 1.42 * q, (i ? -0.96 : 0.71) + q * 0.77)
          piece.scale.setScalar(i ? 0.89 : 1.25)
        } else if (id === 1) {
          piece.position.set(
            [0.12, -0.46, 0.54][i] - q * (i === 2 ? -2.4 : 2.86),
            [0.047, 0.19, -0.46][i] - 4.13 * q,
            -z,
          )
          piece.rotation.set(-0.16 + q * 3.7, 0.18 + i * 0.47 - 4.9 * q, [0.65, -1.19, 2.58][i] + 3.39 * q)
          piece.scale.setScalar([1.135, 0.86, 0.765][i])
        } else if (id === 2) {
          piece.position.set(0.045 - 5.75 * q, (i ? -0.59 : -0.283) + 0.144 * Math.sin(q * 10), -z - 0.56)
          piece.rotation.set(-0.26 + q * 1.82, 0.18 - q * 2.92, (i ? 0.68 : -0.21) - q * 0.92)
          piece.scale.setScalar(i ? 0.77 : 0.98)
        } else {
          piece.position.set((i ? 0.53 : -0.02) - 1.8 * q, 0.04 - 5.96 * q, -z)
          piece.rotation.set(-0.37 + q * 2.1, 0.01 - q * 2.1, (i ? -0.86 : 0.2) - 2.26 * q)
          piece.scale.setScalar(i ? 1.04 : 1.035)
        }
      })
    }
  }
  return { scene, pose }
}
