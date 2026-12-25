import * as T from 'three'

const v = (...xyz) => new T.Vector3(...xyz)
const up = v(0,1,0)
const tau = Math.PI*2
const radial = (a,r,y=0) => v(r*Math.cos(a),y,r*Math.sin(a))

// Geometry is built in tree space, then rebased on each limb's centre of
// mass. There is only one set of branches, both standing and on the ground.
class Surface {
  constructor() {
    this.positions = []
    this.normals = []
    this.colors = []
    this.uv = []
    this.faces = []
  }
  vertex(p, n, u, w, tint) {
    this.positions.push(p.x,p.y,p.z)
    this.normals.push(n.x,n.y,n.z)
    this.colors.push(tint.r,tint.g,tint.b)
    this.uv.push(u,w)
    return this.positions.length/3-1
  }
  quad(a,b,c,d) { this.faces.push(a,b,c,c,b,d) }
  geometry(pivot) {
    if (!this.faces.length) return null
    const g = new T.BufferGeometry()
    for (const [name,array] of [['position',this.positions],['normal',this.normals],['color',this.colors],['uv',this.uv]]) {
      g.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv' ? 2 : 3))
    }
    g.setIndex(this.faces)
    g.translate(-pivot.x,-pivot.y,-pivot.z)
    return g
  }
}

// Sweep an uneven, tapering cross-section along a bent centreline. Longitudinal
// UVs measure the actual length of the limb, so bark follows the growth.
function limb(skin, path, sides, seed, trunk=false) {
  let distance = 0, first, last
  let right = v(1,0,0)
  const tint = new T.Color()
  for (let j=0; j<path.length; j++) {
    const [centre,r,tear] = path[j]
    if (j) distance += centre.distanceTo(path[j-1][0])
    const axis = trunk ? up : v().subVectors(path[Math.min(path.length-1,j+1)][0],path[Math.max(0,j-1)][0]).normalize()
    if (Math.abs(right.dot(axis))>.98) right = v(0,0,1)
    right.addScaledVector(axis,-right.dot(axis)).normalize()
    const forward = v().crossVectors(axis,right)
    const ring = []
    for (let i=0; i<=sides; i++) {
      const a = i*tau/sides
      const rib = Math.sin(a*5+seed)*.066+Math.cos(a*3+seed)*.088+Math.sin(a*9-seed)*.033
      const n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(forward,Math.sin(a))
      const p = centre.clone().addScaledVector(n,r*(1+rib))
      if (tear) p.addScaledVector(axis,tear[i%sides])
      const shade = (.69+rib*.88)*(.76+.2*n.y+.1*n.z)
      tint.setRGB(shade*.93,shade,shade*.95)
      const k = skin.vertex(p,n,i/sides*Math.min(1,path[0][1]*4)+seed,
        (trunk ? p.y : distance)/1.9+seed,tint)
      if (i<sides) ring.push(p)
      if (i && j) skin.quad(k-sides-2,k-sides-1,k-1,k)
    }
    if (!j) first = ring
    last = ring
  }
  return [first,last]
}

// End grain follows the jagged edge of each bark ring. Radial bands of pale
// sapwood surround the darker core, with long fibres ripped out at the rim.
function wound(surface, ring, centre, axis, r, rand) {
  const core = new T.Color(0x854824)
  const pale = new T.Color(0xf1ca8d)
  const n = ring.length
  const fibres = ring.map(() => .69+rand()*.46)
  const point = surface.vertex(centre,axis,0,0,core)
  let previous
  for (const width of [.22,.34,.45,.48,.62,.68,.8,.94,1]) {
    const tint = core.clone().lerp(pale,width>.96 ? .08 : width===.48 || width===.68 ? .32 : .25+.72*width)
    const row = ring.map((p,i) => surface.vertex(centre.clone().lerp(p,width),axis,0,0,
      tint.clone().multiplyScalar(fibres[i])))
    for (let i=0; i<n; i++) {
      const next = (i+1)%n
      if (previous) surface.quad(previous[i],row[i],previous[next],row[next])
      else surface.faces.push(point,row[i],row[next])
      if (width !== 1 || rand()>.64) continue
      const tip = centre.clone().lerp(ring[i],.88).addScaledVector(axis,r*(.17+rand()*.86))
      const k = surface.vertex(tip,axis,0,0,pale)
      surface.faces.push(previous[i],row[i],k,row[i],row[next],k,row[next],previous[i],k)
    }
    previous = row
  }
}

// Curved sprays grow outwards from the twig. Each spray samples one of
// two varieties of small-leaved twigs with darker foliage at the interior of the crown.
function spray(surface, origin, azimuth, length, rise, rand) {
  const tile = rand() < .66 ? 7 : 690
  const axis = radial(azimuth,length,rise)
  const side = radial(azimuth+Math.PI/2,1).applyAxisAngle(axis.clone().normalize(),rand()*2.5-1.25)
  const width = axis.length()*(.74+.36*rand())
  const hue = new T.Color().setRGB(.81+rand()*.49,.87+rand()*.24,.62+rand()*.36)
  const outward = radial(azimuth,.54,.84)
  for (let row=0; row<=3; row++) {
    const t = row/3
    for (let col=0; col<3; col++) {
      const s = (col-1)*.5
      const p = origin.clone().addScaledVector(axis,t).addScaledVector(side,width*s)
      p.y += width*(.76*t*(1-t)-.47*s*s)
      const normal = outward.clone().addScaledVector(side,s*1.34).normalize()
      const color = hue.clone().multiplyScalar(.38+.77*t+.12*s)
      const k = surface.vertex(p,normal,(tile+332*col)/2048,
        1-(8+1009*(1-t))/2048,color)
      if (col && row) surface.quad(k-4,k-3,k-1,k)
    }
  }
}

export function growTree(tree, section) {
  const {x,z,h} = tree
  let seed = (Math.round(x*12713+z*4517+h*713))>>>0
  const rand = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const twist = rand()*tau
  const radius = tree.w/2
  const trunk = t => v(Math.sin(t*6.9+twist)*t*.34, h*(t-.5), Math.cos(t*7.8+twist)*t*.27)
  const heights = [0,.056+.018*rand(),.235+rand()*.034,.413+rand()*.035,.59+rand()*.047,.817]
  tree.trunkHeight = h*heights.at(-1)
  const radii = [1.75,1,.88,.65,.44,.125].map(r => r*radius)
  const tears = radii.map(r => Array.from({length:20},()=>r*(rand()-.5)*1.43))
  const texturePhase = rand()*3
  function make(a,b,r,mass,branch=false) {
    const length = a.distanceTo(b)
    const q = section(tree,a.clone().lerp(b,.5),2*r,length,2*r,mass)
    q.axis = v().subVectors(b,a).normalize()
    q.start = a
    q.end = b
    q.branch = branch
    return q
  }
  const skin = () => ({ bark:new Surface(), grain:new Surface(), leaves:new Surface(), tips:new Surface() })
  function finish(q,s) {
    q.surfaces = {}
    for (const [name,buffer] of Object.entries(s)) {
      const geo = buffer.geometry(q.offset)
      if (geo) q.surfaces[name] = geo
    }
  }
  for (let i=0; i<heights.length-1; i++) {
    const a = heights[i], b = heights[i+1], r = radii[i], top = radii[i+1]
    const low = trunk(a), high = trunk(b), mid = trunk((a+b)*.5)
    const q = make(low,high,(r+top)*.48,Math.PI*((r+top)*.5)**2*(b-a)*h*580)
    q.base = i===1
    const s = skin()
    const [bottom,cap] = limb(s.bark,[[low,r,i ? tears[i] : null],[mid,r*.46+top*.54],[high,top,tears[i+1]]],
      20,texturePhase,true)
    if (i) wound(s.grain,bottom,low,v(0,-1,0),r,rand)
    else {
      // The underside is normally buried, but a second hit can uproot the stump.
      const soil = new T.Color(0x583922)
      const down = v(0,-1,0)
      const centre = s.grain.vertex(low,down,0,0,soil)
      for (const p of bottom) s.grain.vertex(p,down,0,0,soil)
      for (let j=0; j<bottom.length; j++) s.grain.faces.push(centre,centre+j+1,centre+1+(j+1)%bottom.length)
    }
    wound(s.grain,cap,high,up,top,rand)
    if (!i) {
      tree.stump = tree.pieces.pop()
      tree.stump.root = true
      tree.cutHeight = b*h
      for (let j=0; j<8; j++) {
        const angle = twist+j*tau/8
        const root = (2.4+rand()*1.95)*radius
        limb(s.bark,[[low.clone().add(radial(angle,r*.23,tree.cutHeight*.9)),radius*.21],
          [low.clone().add(radial(angle,r*.51,tree.cutHeight*.52)),radius*.49],
          [low.clone().add(radial(angle+.09,r*.92,.127)),radius*.56],
          [low.clone().add(radial(angle-.1,root,-.025)),.031]],8,rand())
      }
    } else if (i===heights.length-2) {
      for (let j=0; j<9; j++) spray(s.leaves,high,twist+j*2.4,h*(.06+.08*rand()),h*(.09+.09*rand()),rand)
    }
    finish(q,s)
  }
  // The first few forks lean over the pavement. Shorter, more upright
  // branches fill the upper crown without growing through the shop fronts.
  for (let j=0; j<10; j++) {
    const t = j/9
    const a = twist+j*2.4+rand()*.42
    const start = trunk(.216+t*.467+rand()*.026)
    const reach = h*(.203-.094*t+rand()*.047)
    const rise = h*(.25-.07*t+rand()*.05)
    const out = (angle,len,y) => {
      const p = radial(angle,len,y)
      if (p.z*(z>8 ? 1 : -1)>0) p.z *= .61
      return start.clone().add(p)
    }
    const elbow = out(a-.27,reach*.35,rise*.54)
    const fork = out(a+.12,reach*.73,rise*.72)
    const end = out(a,reach,rise)
    const r = radius*(.49-.21*t)
    const q = make(start,end,r,(end.distanceTo(start)*r*r*740+6),true)
    const s = skin()
    q.sprays = []
    const [base] = limb(s.bark,[[start,r*1.25],[elbow,r],[fork,r*.63],[end,r*.17]],10,rand())
    wound(s.grain,base,start,q.axis.clone().negate(),r,rand)
    for (let k=0; k<8; k++) {
      const angle = a+(k%2 ? 1 : -1)*(.39+rand()*.97)
      const root = k<2 ? elbow : k<5 ? fork : end.clone().lerp(fork,.32)
      const len = h*(.048+rand()*.064)
      const knee = root.clone().add(radial(angle-.33,len*.52,len*(rand()-.21)))
      const tip = knee.clone().add(radial(angle,len*.54,len*(rand()*.72+.14)))
      limb(s.bark,[[root,r*.39],[knee,r*.21],[tip,.012]],6,rand())
      for (let m=0; m<5; m++) {
        const az = angle+(m-2)*1.25+rand()*.34
        const twig = tip.clone().add(radial(az,len*.33,len*(rand()*.54-.13)))
        limb(s.bark,[[tip,.014],[twig,.005]],4,rand())
        const shed = (m+k)%3 === 0
        if (shed) q.sprays.push(twig.clone().sub(q.offset))
        spray(shed ? s.tips : s.leaves,twig,az,h*(.068+.061*rand()),h*(rand()*.143-.051),rand)
      }
    }
    for (let k=0; k<5; k++) spray(s.leaves,end,a+(k-2)*1.37,h*.112,h*(rand()*.16-.02),rand)
    finish(q,s)
  }
  return tree
}

// Batch by material. An attached limb follows its parent's transform, then
// changes to its own rigid body without swapping geometry when it snaps.
export function treeRenderer(scene, trees) {
  const loader = new T.TextureLoader().setPath('./street/')
  function map(name, color=false) {
    const texture = loader.load(name+'.webp')
    if (color) texture.colorSpace = T.SRGBColorSpace
    if (name !== 'leaf') texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
    return texture
  }
  const moss = map('moss',true)
  const bark = new T.MeshStandardMaterial({map:map('camphor-diff',true), normalMap:map('camphor-nor_gl'),
    normalScale:new T.Vector2(1.2,1.2), roughnessMap:map('camphor-arm'), vertexColors:true})
  bark.onBeforeCompile = shader => {
    shader.uniforms.lichen = {value:moss}
    // Store the strike in the section's own coordinates. The gouge remains
    // at the point of contact even when the log rolls over after a fracture.
    shader.vertexShader = 'varying vec4 vScar;\n'+shader.vertexShader.replace(
      '#include <color_vertex>', `vColor = vec4(color,1.);
        vec4 mark = getBatchingColor(getIndirectIndex(gl_DrawID));
        vScar = vec4(position-mark.xyz,mark.w);`)
    shader.fragmentShader = 'uniform sampler2D lichen; varying vec4 vScar;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
        vec3 growth = texture2D(lichen,vMapUv*.72).rgb;
        float cavity = texture2D(roughnessMap,vRoughnessMapUv).r;
        diffuseColor.rgb = mix(diffuseColor.rgb,growth,.42*smoothstep(.08,.38,growth.g))*mix(.48,1.,cavity);
        float tear = length(vScar.xyz*vec3(1.,.68,1.)) + .14*(cavity-.8)
                   + .032*sin(vMapUv.x*218.);
        vec3 flesh = mix(vec3(.18,.066,.021),vec3(.92,.58,.24),cavity*cavity);
        diffuseColor.rgb = mix(diffuseColor.rgb,flesh,1.-smoothstep(vScar.w-.034,vScar.w,tear));`)
  }
  const leaves = new T.MeshStandardMaterial({map:map('leaf',true), alphaTest:.32, alphaToCoverage:true, side:T.DoubleSide,
    vertexColors:true, roughness:.89})
  const breeze = {value:0}
  leaves.onBeforeCompile = shader => {
    shader.uniforms.breeze = breeze
    shader.vertexShader = 'uniform float breeze;\n'+shader.vertexShader.replace(
      '#include <project_vertex>', `float tip = smoothstep(.5,1.,uv.y);
        vec3 centre = batchingMatrix[3].xyz;
        float gust = breeze*1.76+dot(centre.xz,vec2(.53,.69));
        transformed.xz += tip * vec2(.037*sin(gust+position.x),.016*cos(gust*1.66+position.z));
        transformed.y += tip*.022*sin(3.3*gust+position.z*2.);
        #include <project_vertex>`)

    // Smooth crown normals represent the exposed side of a cluster even
    // when looking up through the thin blades from the pavement.
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb*.24;')
  }
  const grain = new T.MeshStandardMaterial({vertexColors:true, side:T.DoubleSide, roughness:.92})
  const pieces = trees.flatMap(t => [t.stump,...t.pieces])
  for (const q of pieces) q.draw = []
  for (const [name,material] of Object.entries({bark,leaves,grain})) {
    const names = name === 'leaves' ? ['leaves','tips'] : [name]
    const entries = []
    for (const q of pieces) {
      for (const key of names) {
        const geo = q.surfaces[key]
        if (geo) entries.push({q,geo,key})
      }
    }
    const vertices = entries.reduce((n,e) => n+e.geo.attributes.position.count,0)
    const indices = entries.reduce((n,e) => n+e.geo.index.count,0)
    const batch = new T.BatchedMesh(entries.length,vertices,indices,material)
    batch.sortObjects = batch.frustumCulled = false
    batch.castShadow = batch.receiveShadow = true
    scene.add(batch)
    for (const {q,geo,key} of entries) {
      const id = batch.addInstance(batch.addGeometry(geo))
      q.draw.push({batch,id,key})
      delete q.surfaces[key]
    }
  }
  const mark = new T.Vector4()
  const position = v(), matrix = new T.Matrix4(), scale = v(1,1,1), turn = new T.Quaternion()
  function sync(q, tree, reset) {
    // A removed limb must not become an attached branch again. Batched
    // tree geometry is shared, so fade each section by shrinking its pose.
    const removed = q.cleared ? q : tree.cleared ? tree : null
    if (removed) {
      if (!q.gone) {
        for (const {batch,id} of q.draw) {
          if (!removed.fade) batch.setVisibleAt(id,false)
          else {
            batch.getMatrixAt(id,matrix)
            matrix.decompose(position,turn,scale)
            scale.setScalar(1-removed.fade)
            batch.setMatrixAt(id,matrix.compose(position,turn,scale))
          }
        }
        q.gone = !removed.fade
      }
      return
    }
    if (reset) {
      q.gone = false
      for (const {batch,id} of q.draw) batch.setVisibleAt(id,true)
    }
    const attached = q.hidden
    const repaint = reset || q.mark !== tree.scar
    if (!repaint && attached === q.attached && (attached ? !tree.loose : q.body.isSleeping() || q.body.isFixed())) return
    q.attached = attached
    scale.setScalar(1)
    if (attached) {
      position.copy(q.offset).applyQuaternion(tree.quat).add(tree.pos)
      matrix.compose(position,tree.quat,scale)
    } else matrix.compose(q.pos,q.quat,scale)
    q.mark = tree.scar
    for (const {batch,id,key} of q.draw) {
      if (key === 'grain') batch.setVisibleAt(id,!attached || (q.base && tree.loose))
      if (key === 'tips') batch.setVisibleAt(id,attached)
      if (key === 'bark' && repaint) {
        if (q.mark && !q.branch) {
          position.copy(q.mark).sub(q.offset)
          mark.set(position.x,position.y,position.z,.165)
        } else mark.set(0,0,0,-1)
        batch.setColorAt(id,mark)
      }
      batch.setMatrixAt(id,matrix)
    }
  }
  return (reset,time=0) => {
    breeze.value = time
    for (const tree of trees) {
      sync(tree.stump,tree,reset)
      for (const q of tree.pieces) sync(q,tree,reset)
    }
  }
}
