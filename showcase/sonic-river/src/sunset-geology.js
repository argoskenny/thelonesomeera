import * as T from 'three'
import { Surface, polar, rng, tau, vec } from './bank-geometry.js'

// Keep the grain of the bedrock in metres even on scaled instances. Exposed
// slopes use upright projections, so the strata continue across cliff seams.
function strata(cliff, leaves, moss, lite) {
  const options = { map: cliff, vertexColors: true, side: T.DoubleSide }
  const mat = lite ? new T.MeshLambertMaterial(options)
    : new T.MeshStandardMaterial({ ...options, roughness: .87 })
  // The stage switcher's disposer walks texture properties on each material.
  mat.cover = leaves
  mat.schist = moss
  mat.customProgramCacheKey = () => 'sunset-strata-' + lite
  mat.onBeforeCompile = shader => {
    shader.uniforms.cover = { value: leaves }
    shader.uniforms.schist = { value: moss }
    const varyings = 'varying vec3 rockPoint; varying float exposure;\n'
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 rockLocal = vec4(position,1.);
      #ifdef USE_INSTANCING
        rockLocal = instanceMatrix * rockLocal;
      #endif
      rockPoint = (modelMatrix * rockLocal).xyz;
      exposure = max(uv.x, 1.-smoothstep(.52,.87,normal.y));
    `)
    shader.fragmentShader = varyings + 'uniform sampler2D cover, schist;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 p = rockPoint;
        float grade = p.y + .115*p.z - .055*p.x + 1.32*sin(p.z*.064 + p.x*.17);
        vec2 wall = vec2(p.z + .32*p.x, grade);
        vec3 stone = texture2D(map, wall*.042).rgb;
        vec3 plant = texture2D(cover, p.xz*.029 + p.y*.006).rgb;
        float humus = dot(plant, vec3(.21,.71,.08));
        float slope = smoothstep(.31,.94,exposure + .46*(stone.g-.21) - .5*humus);
        vec3 grass = diffuseColor.rgb * (.56 + 2.9*humus);
        #ifndef SIMPLE_SLOPE
          vec3 front = texture2D(map, vec2(p.x-.18*p.z,grade)*.057).rgb;
          vec3 face = normalize(cross(dFdx(p),dFdy(p)));
          stone = mix(stone,front,smoothstep(.34,.88,abs(face.z)));
          vec3 lichen = texture2D(schist, vec2(p.x+.7*p.z, p.y-.3*p.z)*.115).rgb;
          float wet = smoothstep(.1,.26,humus) * smoothstep(6.,36.,p.y);
          stone = mix(stone, lichen*1.39, .66*wet);
          grass *= .74 + .97*texture2D(cover,p.xz*.116).g;
        #endif
        vec3 layer = mix(vec3(.39,.51,.62), vec3(.85,1.04,1.17), smoothstep(-.9,3.1,p.y));
        float shelf = .84 + .16*smoothstep(.09,.34,fract(grade*.49+stone.r*.34));
        float forest = smoothstep(25.,100.,p.y);
        vec3 rock = stone * (layer + .42*diffuseColor.rgb) * shelf;
        rock = mix(rock,vec3(.65,.93,.81)*dot(rock,vec3(.26,.65,.09)), .52*forest);
        rock *= mix(vec3(1.),vec3(.56,1.17,.68),smoothstep(.045,.19,humus)*.75);
        diffuseColor.rgb = mix(grass,rock,slope);
      `)
  }
  if (lite) mat.defines = { SIMPLE_SLOPE: 1 }
  return mat
}

// Jointed sandstone. Split the cap into tilted beds with short scarps,
// recesses at the waterline and deep vertical fractures between plates.
function headland(lite, seed) {
  const random = rng(seed), surface = new Surface(), n = lite ? 8 : 13
  const slices = lite
    ? [[-.77,1],[.15,.84],[.34,1],[.78,.76],[1,0]]
    : [[-.71,1],[.04,.9],[.2,.79],[.26,1],[.51,.91],[.6,.68],[.67,.78],[.87,.56],[1,0]]
  const tilt = random() * .24 - .21
  const cuts = Array.from({ length: n }, (_, i) => {
    const a = (i+.34*random())*tau/n
    const corner = v => Math.sign(v)*Math.abs(v)**.69
    const r = .76 + .22*random() - (i%5 === 0 ? .19 : 0)
    return { x: r*corner(Math.cos(a)), z: r*corner(Math.sin(a)), offset: .14*random() }
  })
  const normal = vec(0,1,0)
  for (let j = 0; j < slices.length; j++) {
    const [h, r] = slices[j]
    for (const [i, c] of cuts.entries()) {
      const x = c.x*r, z = c.z*r
      const y = h + (r ? c.offset + .04*random() : 0) + x*tilt + .14*z
      const tint = new T.Color(h < .18 ? 0x565354 : h < .78 ? 0x928d82 : 0xb8b29e)
      surface.vertex(vec(x+h*.24, y, z+.14*h),normal,tint,1,0)
      if (!j) continue
      const k = j*n+i, next = j*n+(i+1)%n
      surface.faces.push(k-n,k,next, k-n,next,next-n)
    }
  }
  const geometry = surface.geometry()
  geometry.computeVertexNormals()
  return geometry
}

// A shallow, asymmetric group of leafy sprays for the distant canopy.
// Geometry, colour and yaw stay fixed for the lifetime of the course.
function copses(crown, lite) {
  const canopy = new Surface(), random = rng(11217), layers = lite ? 4 : 7
  for (let i = 0; i < layers; i++) {
    const a = 2.4*i, radius = 3.8*(1-i/layers)
    const tile = i%4, center = polar(a,radius), edge = polar(a+Math.PI/2,5.47+random())
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 2; k++) {
        const p = center.clone().multiplyScalar(j ? .72 : 1.3).addScaledVector(edge,k*2-1)
        p.y = j ? 5.1 + 3.5*i/layers + 2*random() : -3.7
        const n = polar(a+k-.5, .64, 1.42).normalize()
        canopy.vertex(p,n,new T.Color(j ? 0xe6e2ba : 0x536656), (tile%2+.01+.98*k)*.5, ((tile>>1)+.01+.98*j)*.5)
      }
    }
    const k = 4*i
    canopy.faces.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  const material = new T.MeshLambertMaterial({ vertexColors:true, map:crown, side:T.DoubleSide, alphaTest:.31 })
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  return { geometry: canopy.geometry(), material }
}

export async function createGeology(lite) {
  const loader = new T.TextureLoader()
  async function texture(name) {
    const map = await loader.loadAsync(import.meta.env.BASE_URL + 'bank/' + name)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = lite ? 2 : 4
    return map
  }
  const [cliff, leaves, moss, crown] = await Promise.all([
    texture('cliff.jpg'), texture('skyline-canopy.jpg'), lite ? null : texture('mossy-schist.webp'), texture('crown.webp')
  ])
  const terrain = strata(cliff, leaves, moss, lite)
  const ledge = { geometry: headland(lite, 3821), material: terrain }
  return { terrain, ledge, forest: copses(crown,lite), crown, lite }
}

// Static transforms, one instance buffer per mesh per sector.
export function landscapeBatch(parent, asset, sites) {
  if (!sites.length) return
  const mesh = new T.InstancedMesh(asset.geometry,asset.material,sites.length)
  const pose = new T.Object3D()
  for (const [i,site] of sites.entries()) {
    const { x, y, s, size, height, depth, yaw, tint } = site
    pose.position.set(x,y,-s)
    pose.scale.set(size,height,depth)
    pose.rotation.set(site.pitch || 0, yaw, site.roll || 0, 'YXZ')
    pose.updateMatrix()
    mesh.setMatrixAt(i,pose.matrix)
    mesh.setColorAt(i,tint)
  }
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
