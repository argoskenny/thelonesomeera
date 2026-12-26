import {
  BufferGeometry, CubicBezierCurve3, CurvePath, DataTexture, Float32BufferAttribute,
  Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshStandardMaterial,
  RepeatWrapping, TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

type Ring = [radius: number, height: number, fluteDepth?: number]
const tau = Math.PI * 2

// A turned part, traced from the inside of the bottom lip up to the crown.
// The flutes change the actual surface, including its outline at grazing angles.
function turn(profile: Ring[], flutes = 0, segments = flutes ? flutes * 10 : 96) {
  const positions = [], normals = [], uvs = [], indices = []
  const count = profile.length
  const arc = [0]
  for (let j = 1; j < count; j++) {
    arc.push(arc[j - 1] + Math.hypot(
      profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1],
    ))
  }
  for (let i = 0; i <= segments; i++) {
    const phi = i / segments * tau
    const sin = Math.sin(phi), cos = Math.cos(phi)
    const phase = phi * flutes
    const trough = (1 - Math.cos(phase)) * 0.5
    const radius = (j: number) => profile[j][0] - (profile[j][2] ?? 0) * trough
    for (let j = 0; j < count; j++) {
      const [, y, depth = 0] = profile[j]
      const r = radius(j)
      const slope = -depth * Math.sin(phase) * flutes * 0.5 / Math.max(r, 1e-5)
      // Bisect the incoming and outgoing meridians. This keeps the tiny
      // rolled bevels smooth next to long cylindrical walls.
      const before = Math.max(0, j - 1), after = Math.min(count - 1, j + 1)
      const tangent = new Vector2(r - radius(before), y - profile[before][1]).normalize()
        .add(new Vector2(radius(after) - r, profile[after][1] - y).normalize())
      const n = new Vector3(
        tangent.y * (sin - slope * cos), -tangent.x, tangent.y * (cos + slope * sin),
      ).normalize()
      positions.push(r * sin, y, r * cos)
      normals.push(n.x, n.y, n.z)
      uvs.push(2 * i / segments, arc[j] * 1.5)
      if (i < segments && j < count - 1) {
        const a = i * count + j, b = a + count
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return geometry
}

// A single linear texture gives the plating both normal and roughness variation.
// Green carries the concentric turning marks and sparse longer scratches.
function grain() {
  const width = 512, height = 256
  const data = new Uint8Array(width * height * 4)
  let seed = 411
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) - 0.5
  for (let y = 0; y < height; y++) {
    const mark = noise() * 68
    const center = (noise() + 0.5) * width
    const scratch = noise() > 0.37 ? noise() * 146 : 0
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4
      const fade = Math.max(0, 1 - Math.abs(x - center) / 78)
      data[offset] = 128 + noise() * 22
      data[offset + 1] = 128 + mark + noise() * 28 + scratch * fade
      data[offset + 2] = 253
      data[offset + 3] = 255
    }
  }
  const texture = new DataTexture(data, width, height)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

function lip(r: number, y: number, h: number) {
  const d = Math.min(0.005, h * 0.27)
  return turn([
    [r - 0.012, y], [r - d, y], [r, y + d],
    [r, y + h - d], [r - d, y + h], [r - 0.012, y + h],
  ])
}

// Two intertwined script Ls in raised wire on the lacquered medallion.
function monogram(x: number) {
  const point = (u: number, v: number) => new Vector3(x + u, 1.142, v)
  const path = new CurvePath<Vector3>()
  let last = point(0.152, -0.094)
  function stroke(a: number, b: number, c: number, d: number, e: number, f: number) {
    path.add(new CubicBezierCurve3(last, point(a, b), point(c, d), point(e, f)))
    last = point(e, f)
  }
  stroke(0.02, -0.18, -0.14, -0.01, 0.012, -0.015)
  stroke(0.16, -0.018, 0.236, -0.22, 0.134, -0.19)
  stroke(0.022, -0.16, 0.012, 0.158, -0.146, 0.158)
  stroke(-0.26, 0.158, -0.212, 0.008, -0.072, 0.074)
  stroke(0.088, 0.148, 0.196, 0.232, 0.26, 0.068)
  return new TubeGeometry(path, 104, 0.003, 6)
}

// Nickel, glass enamel and brass colors for each edition.
const finishes = [
  [0xffd48b, 0x0b0909], [0xffbca3, 0x691e32],
  [0xe0f5ff, 0x103448], [0xffb759, 0x54200b],
]

export function createHardware() {
  const root = new Group(), cap = new Group(), pump = new Group()
  root.add(cap, pump)
  const brush = grain()
  const metal = new MeshStandardMaterial({
    metalness: 0.96, roughness: 0.295, roughnessMap: brush, envMapIntensity: .66,
    normalMap: brush, normalScale: new Vector2(0.04, 0.033),
  })
  // Studio flags wrapped around the turned metal. Evaluate on the radial
  // envelope so the black flags stay broad across fine fluting.
  metal.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 meridian;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nmeridian = normalMatrix * vec3(position.x,0.,position.z);',
    )
    shader.fragmentShader = 'varying vec3 meridian;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float axis = normalize(meridian).x;
        float key = exp(-pow(abs((axis+.55)/.33),2.));
        float rim = exp(-pow(abs((axis-.69)/.17),2.));
        outgoingLight *= .104 + 1.36*key + .82*rim + .31*exp(-abs(axis+.094)*19.);
        #include <opaque_fragment>
      `,
    )
  }
  const lacquer = new MeshStandardMaterial({ metalness: 0.1, roughness: 0.125 })
  const gasket = new MeshStandardMaterial({ color: 0x090706, roughness: 0.52 })

  // One draw per finish on each independently moving assembly.
  function attach(parent: Group, material: MeshStandardMaterial, ...pieces: BufferGeometry[]) {
    const mesh = new Mesh(mergeGeometries(pieces), material)
    parent.add(mesh)
    return mesh
  }

  attach(root, metal,
    turn([
      [0.29, 0.016], [0.389, 0.016], [0.405, 0.02], [0.41, 0.026], [0.41, 0.036],
      [0.405, 0.041], [0.405, 0.046], [0.405, 0.147], [0.405, 0.153],
      [0.409, 0.163], [0.428, 0.168], [0.435, 0.178],
      [0.435, 0.192], [0.429, 0.201], [0.405, 0.207], [0.403, 0.236], [0.393, 0.248],
      [0.313, 0.248], [0.307, 0.253], [0.307, 0.259], [0.307, 0.376],
      [0.307, 0.383], [0.305, 0.39], [0.299, 0.395],
      [0.254, 0.395], [0.248, 0.39], [0.248, 0.347],
    ]),
    lip(0.314, 0.35, 0.018),
  )
  attach(root, gasket,
    turn([[0, 0], [0.365, 0], [0.365, 0.018]]),
    turn([[0.25, 0.36], [0.244, 0.372], [0.151, 0.372], [0.151, 0.52]]),
  )

  // The insert is turned along +Z, with a recessed jet rather than a painted dot.
  const nozzle = (profile: Ring[]) => turn(profile, 0, 48).rotateX(Math.PI / 2).translate(0, 0.62, 0)
  attach(pump, metal,
    turn([
      [0.143, 0.449], [0.206, 0.449], [0.216, 0.455], [0.219, 0.462],
      [0.219, 0.476], [0.215, 0.481], [0.219, 0.486], [0.219, 0.491],
      [0.219, 0.722], [0.219, 0.729],
      [0.215, 0.742], [0.207, 0.75], [0.193, 0.754], [0.173, 0.754],
      [0.161, 0.749], [0.155, 0.749], [0, 0.749],
    ]),
    nozzle([
      [0.056, 0.202], [0.056, 0.221], [0.052, 0.226], [0.047, 0.226], [0.044, 0.223],
    ]),
    nozzle([[0.036, 0.22], [0.036, 0.232], [0.032, 0.236], [0.018, 0.236], [0.012, 0.229]]),
  )
  attach(pump, gasket,
    nozzle([[0.048, 0.22], [0.044, 0.23], [0.035, 0.23]]),
    nozzle([[0.013, 0.231], [0.011, 0.226], [0, 0.226]]),
  )

  // Retain an open cup under the cap so the raised position can be filmed
  // from below. The actuator and collar clear the cup throughout the lift.
  attach(cap, gasket, turn([
    [0, 0.848], [0.36, 0.848], [0.386, 0.819], [0.386, 0.288],
    [0.415, 0.276], [0.418, 0.233], [0.433, 0.233],
  ]))
  attach(cap, metal,
    turn([[0.424, 0.233], [0.432, 0.228], [0.55, 0.228], [0.563, 0.235], [0.563, 0.262]]),
    lip(0.481, 1.119, 0.022), monogram(-0.106), monogram(0.069),
  )
  attach(cap, lacquer, turn([
    [0.476, 1.114], [0.476, 1.133], [0.471, 1.1395], [0.463, 1.1395], [0, 1.1395],
  ]))

  const editions = finishes.map(() => new Group())
  cap.add(...editions)
  const [noir, rose, azur, ambre] = editions

  // NOIR — fine straight fluting between two black enamel rails.
  attach(noir, metal,
    turn([
      [0.643, 0.306], [0.654, 0.306], [0.665, 0.318, 0.0095],
      [0.665, 0.325, 0.0095], [0.665, 0.944, 0.0095],
      [0.665, 0.951, 0.0095], [0.654, 0.963], [0.643, 0.963],
    ], 88, 704),
    lip(0.647, 0.231, 0.012), lip(0.638, 1.092, 0.013),
  )
  attach(noir, lacquer,
    turn([
      [0.551, 0.235], [0.641, 0.235], [0.653, 0.249], [0.653, 0.298],
      [0.649, 0.307], [0.632, 0.31],
    ]),
    turn([
      [0.639, 0.955], [0.656, 0.972], [0.656, 1.009], [0.652, 1.015],
      [0.635, 1.015], [0.63, 1.022], [0.63, 1.091], [0.618, 1.109],
      [0.596, 1.122], [0.478, 1.126],
    ]),
  )

  // ROSE — two gently scalloped whorls around a narrow girdle.
  attach(rose, metal,
    turn([
      [0.548, 0.241], [0.593, 0.269, 0.012], [0.651, 0.344, 0.025],
      [0.695, 0.492, 0.042], [0.696, 0.56, 0.042], [0.664, 0.611, 0.014],
      [0.646, 0.623], [0.646, 0.642], [0.671, 0.659, 0.014],
      [0.696, 0.716, 0.042], [0.68, 0.843, 0.039], [0.62, 0.974, 0.024],
      [0.557, 1.023], [0.534, 1.024],
    ], 18),
    lip(0.662, 0.621, 0.024),
  )
  attach(rose, lacquer, turn([
    [0.536, 0.986], [0.565, 1.021], [0.563, 1.065],
    [0.546, 1.094], [0.513, 1.116], [0.475, 1.125],
  ]))

  // AZUR — stepped platinum collars frame a tall sapphire barrel.
  attach(azur, metal,
    turn([
      [0.552, 0.233], [0.642, 0.252], [0.653, 0.265], [0.653, 0.315],
      [0.631, 0.34], [0.611, 0.34], [0.611, 0.394], [0.594, 0.411], [0.57, 0.411],
    ]),
    lip(0.601, 0.468, 0.009), lip(0.601, 0.816, 0.009),
    turn([
      [0.57, 0.878], [0.605, 0.878], [0.62, 0.899], [0.62, 0.951],
      [0.654, 0.963], [0.661, 0.98], [0.661, 1.028], [0.652, 1.048],
      [0.567, 1.112], [0.541, 1.125], [0.478, 1.125],
    ]),
  )
  attach(azur, lacquer, turn([
    [0.577, 0.4], [0.596, 0.415], [0.596, 0.424], [0.596, 0.861],
    [0.596, 0.87], [0.573, 0.89],
  ]))

  // AMBRE — broad ribs of amber lacquer under a sunburst crown.
  attach(ambre, metal,
    turn([
      [0.552, 0.233], [0.615, 0.247], [0.633, 0.262], [0.633, 0.317],
      [0.618, 0.34], [0.582, 0.34],
    ]),
    turn([
      [0.62, 0.901], [0.669, 0.901], [0.681, 0.917, 0.013], [0.681, 1.023, 0.013],
      [0.661, 1.055, 0.01], [0.522, 1.121, 0.005], [0.479, 1.128],
    ], 48, 288),
  )
  attach(ambre, lacquer, turn([
    [0.593, 0.326], [0.616, 0.353, 0.013], [0.635, 0.452, 0.032],
    [0.667, 0.785, 0.032], [0.667, 0.888, 0.011], [0.653, 0.912],
  ], 28))

  function select(index: number) {
    const [plate, enamel] = finishes[index]
    metal.color.setHex(plate)
    lacquer.color.setHex(enamel)
    editions.forEach((edition, i) => { edition.visible = i === index })
  }
  select(0)
  return { root, cap, pump, select }
}
