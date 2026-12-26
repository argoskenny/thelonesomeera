import * as T from 'three'

const { sin, cos, abs } = Math
const ease = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
const band = (a, b, s, width = 130) => ease(a - width, a + width, s) * (1 - ease(b - width, b + width, s))

// Coordinates are fixed in the world, including the cuts in the hills where
// each bridge leaves the floodplain. Trees use the same elevation as the mesh.
export function landscape(scene, maps, crossings) {
  const gap = z => {
    let distance = 120
    for (const c of crossings) distance = Math.min(distance, abs(c.z - z))
    return distance
  }
  function elevation(x, z) {
    if (x < 13 || z > -2370) return 0
    const d = -z, forest = band(7910, 9990, d), town = ease(9950, 10280, d)
    const upland = band(2495, 4570, d)
    const gate = ease(14, 69, gap(z))
    const fold = .5 + .21 * cos(z * .041 + x * .087) + .21 * sin(z * .013 + x * .026)
    const wrinkle = sin(z * .11 - x * .11) + cos(z * .23 + x * .32)
    const ridge = forest * ease(13, 74 + 29 * fold, x) * (26 + 65 * fold + 1.7 * wrinkle)
    const field = upland * ease(39, 64, x) * (3 + fold * 5 + .22 * wrinkle)
    const woods = ease(100, 226, x) * (18 + 90 * fold + 2.2 * wrinkle) * ease(4430, 5200, d)
    const meadow = band(4940, 7650, d) * ease(19, 48, x) * (2 + 2 * fold + .3 * wrinkle)
    const bluff = town * ease(69, 142, x) * (8 + 29 * fold)
    return (ridge + field + woods + meadow + bluff) * gate
  }

  const mat = new T.MeshLambertMaterial({ map: maps.grass, vertexColors: true })
  mat.onBeforeCompile = shader => {
    shader.uniforms.litter = { value: maps.litter }
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.y *= 1. - smoothstep(480.,725.,length(position.xz-cameraPosition.xz));
    `)
    shader.fragmentShader = 'uniform sampler2D litter;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 uvBank = vMapUv;
        vec2 p = uvBank * 5.2;
        vec3 turf = texture2D(map, uvBank).rgb;
        vec3 soil = texture2D(litter, uvBank*.83 + .17).rgb;
        float mottling = texture2D(litter, uvBank*.116).g;
        float flecks = smoothstep(.105, .26, mottling + (soil.g - .1)*.4);
        float wild = smoothstep(4500.,5000.,-p.y) * (1.-smoothstep(9780.,10210.,-p.y));
        float worn = (1.-smoothstep(4.8, 5.9 + mottling*2.,abs(p.x))) * .71;
        float dry = clamp(worn + (.26 + wild*.41)*flecks, .0, .92);
        diffuseColor.rgb = mix(turf * vec3(1.69,1.48,1.67), soil*vec3(.9,.91,.94), dry);
      `)
  }

  // More samples near the rider, progressively wider spacing inland.
  const cuts = [-34, -30, -26, -20, -13, -6, 0, 6, 13, 18, 22, 26, 30,
    34, 38, 43, 49, 55, 61, 68, 75, 82, 91, 102, 115, 131, 149, 170,
    195, 222, 250, 279, 310, 349, 410, 480]
  const chunks = []
  for (let start = -1024; start < 13568; start += 256) {
    const positions = [], colors = [], uv = [], indices = []
    const stride = cuts.length
    for (let i = 0; i <= 32; i++) {
      const d = start + i * 8
      const openings = gap(-d)
      const forest = band(7790, 10100, d)
      const marsh = band(4760, 7820, d)
      for (let j = 0; j < stride; j++) {
        const x = cuts[j], y = elevation(x, -d)
        const canopy = ease(9, 38, x) * forest
        const roughness = .12 * sin(d * .066 + x * .32) + .08 * cos(d * .28 - x * .67)
        const shade = (1 + roughness) * (1 - .53 * canopy) * (.59 + .41 * ease(6, 16, openings))
        const dune = .24 * marsh * (.67 + .53 * sin(.38 * x + d * .068))
        positions.push(x, y, -d)
        colors.push((1 + dune - .24 * canopy) * shade, (1 - .32 * dune) * shade, (.96 - dune) * shade)
        uv.push(x / 5.2, -d / 5.2)
        const k = i * stride + j
        if (i && j) indices.push(k - stride - 1, k - stride, k, k - stride - 1, k, k - 1)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    mesh.receiveShadow = true
    scene.add(mesh)
    chunks.push({ mesh, start })
  }
  function cull(center) {
    for (const { mesh, start } of chunks) mesh.visible = Math.abs(start + 128 - center) < 912
  }
  return { elevation, cull }
}
