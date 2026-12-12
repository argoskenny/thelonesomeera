import * as T from 'three'

// The whole figure is one indexed, rigidly skinned mesh. Each section is
// authored in its joint's own coordinates so the bind matrices are identities.
const parts = {
  hips: null, chest: 'hips', head: 'chest', prop: 'chest',
  lSleeve: 'chest', lCuff: 'chest', rSleeve: 'chest', rCuff: 'chest',
  lThigh: null, lShin: null, lBoot: null, rThigh: null, rShin: null, rBoot: null
}
const keys = Object.keys(parts)
const up = new T.Vector3(0, 1, 0)
const down = new T.Vector3(0, -1, 0)
const v = (x, y, z) => new T.Vector3(x, y, z)
const tau = Math.PI * 2
const { sin, cos, max, min, abs, sqrt } = Math
const { lerp, damp, clamp, smoothstep } = T.MathUtils

// Printed cotton, canvas webbing, hard surfaces, skin and faded sash.
// Roughness and metalness share the G and B channels of the surface atlas.
const swatches = 5
function weave() {
  const size = 256
  const albedo = new Uint8Array(size * size * 4 * swatches)
  const orm = new Uint8Array(albedo.length)
  const normals = new Uint8Array(albedo.length)
  let state = 714
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
  const noise = new Float32Array(65536).map(random)
  const sample = (i, j) => noise[(j & 255) * size + (i & 255)]
  function field(x, y, f) {
    const u = x / f, w = y / f
    const a = Math.floor(u), b = Math.floor(w)
    return lerp(lerp(sample(a, b), sample(a+1, b), u-a),
      lerp(sample(a, b+1), sample(a+1, b+1), u-a), w-b) - .5
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dirt = field(x, y, 13) + field(x, y, 7) * .8 + field(x, y, 3) * .65
    const fleck = field(x, y, 2)
    const n = field(x + 19, y, 36) + dirt * .62 + fleck * .31
    const weave = ((x+y)%3 ? -6 : 8) + ((x-y)%4 ? -2 : 9)
    const patch = n < -.35 ? .42 : n < -.09 ? .7 : n < .32 ? .9 : 1.16
    const i = (y * size + x) * 4
    const warp = sin(.32*x + .079*y + dirt)
    const seam = min(abs(y-10), abs(y-74))
    const stain = field(x*.7,y,10)*.55 + dirt*.49 + fleck*.19
    const dust = clamp(1.3*(stain - .15),0,.66)
    for (let material = 0; material < swatches; material++) {
      const offset = i + size * size * material * 4
      const grain = (material===4 ? fleck : random()-.5) * 48
      const value = material === 0 ? (216 + grain*1.23 + weave*2 + 51*dirt + 10*warp) * patch :
        material === 1 ? 207 + grain*1.24 + weave*2 + 49*dirt :
        material === 2 ? 225 + grain + 16 * dirt :
        material === 3 ? 218 + .79*grain + 34*dirt - 67*max(0,-stain-.12) :
        193 + grain*1.63 + weave*1.77 + 17*warp + 70*stain -
          (seam<1.1 && (x%5)<4 ? 72 : 0)
      albedo[offset] = clamp(value + (material === 0 && n > .25 ? 13 : 0), 0, 255)
      albedo[offset+1] = clamp(value, 0, 255)
      albedo[offset+2] = clamp(value * (material === 0 && n > .25 ? .77 : 1), 0, 255)
      if(material===4){
        albedo[offset+1]=clamp(value+122*dust,0,255)
        albedo[offset+2]=clamp(value+118*dust,0,255)
      }
      const strength = material===2 ? 0 : material===3 ? .042 : material===4 ? .36 : .235
      const nx = strength*(grain/42+sin((x+y)*2.09)*.73+warp*.28)
      const ny = strength*(fleck*.91+cos((x-y)*1.57)*.67+weave/35)
      normals[offset] = 128+nx*127
      normals[offset+1] = 128+ny*127
      normals[offset+2] = 128+sqrt(max(0,1-nx*nx-ny*ny))*127
      normals[offset+3] = 255
      albedo[offset+3] = 255
      orm[offset+1] = clamp((material === 2 ? 110 : material === 3 ? 165 : 225) + dirt*45 + grain, 64, 255)
      orm[offset+2] = material === 2 ? 108 : 0
      orm[offset+3] = 255
    }
  }
  function atlas(data) {
    const t = new T.DataTexture(data, size, size * swatches)
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    return t
  }
  const surface = atlas(orm)
  return new T.MeshStandardMaterial({
    map: atlas(albedo), normalMap: atlas(normals), vertexColors: true,
    roughnessMap: surface, metalnessMap: surface, metalness: 1
  })
}

const cuts = [
  // Fatigues, straps, plate carrier, helmet, neckerchief, exposed skin, stubble.
  [0x83856d, 0x756c56, 0x53594d, 0x686758, 0xaa5142, 0xbd8466, 0x403129],
  [0x8d8066, 0x76644d, 0x564d42, 0x77684e, 0xac5646, 0xca9170, 0x543f31],
  [0x626d72, 0x655c49, 0x404747, 0x60665e, 0xb55a48, 0xd9a17f, 0x584f43],
  [0x72765f, 0x5a594c, 0x424a46, 0x4b5045, 0xa54939, 0x925f49, 0x302722]
]

function sculpt(style) {
  const [field, webbing, olive, shell, red, skin, beard] = cuts[style]
  const grey = 0x575c56, dark = 0x343635, black = 0x222424, trim = 0x848071
  const points = [], uv = [], tint = [], joint = [], weight = [], faces = []
  const seams = []
  const skull = keys.indexOf('head')
  const local = new T.Vector3()
  let origin, rotation, part, surface = 1
  const attach = name => {
    part = keys.indexOf(name)
    origin = rotation = null
    surface = 1
  }
  function vertex(x, y, z, color, ao, tile, u, w) {
    local.set(x, y, z)
    if (rotation) local.applyQuaternion(rotation)
    if (origin) local.add(origin)
    points.push(local.x, local.y, local.z)
    uv.push(u, (tile + w) / swatches)
    tint.push(color.r * ao, color.g * ao, color.b * ao)
    joint.push(part, 0, 0, 0)
    weight.push(1, 0, 0, 0)
    return points.length / 3 - 1
  }

  // A cylindrical unwrap follows each sleeve or leg around the body instead
  // of stretching the textile print flat across the front and side.
  function loft(color, rings, count = 12, exponent = 1, cloth = false) {
    const c = new T.Color(color)
    const start = points.length / 3, stride = count + 1
    const shape = x => Math.sign(x) * abs(x) ** exponent
    const tile = color === red ? 4 : cloth && color === field ? 0 : surface
    const baseY = rings[0][0], height = rings.at(-1)[0] - baseY
    const offset = .02 + ((style * 7 + part * 3) % 7) * .024
    const seed = style * 1.91 + part * 4.7
    const fabric = cloth && part !== skull
    for (let j = 0; j < rings.length; ++j) {
      const [y, a, b, x = 0, z = 0, ao = 1] = rings[j]
      const w = tile===4 ? .025+.275*(y-baseY)/max(height,.001) :
        offset + (y-baseY)*min(2.7,.78/max(.001,height))
      const fade = fabric ? min(1, j*.67, (rings.length-1-j)*.67) : 0
      for (let i = 0; i <= count; ++i) {
        const t = tau * ((i % count) + .5) / count - Math.PI
        const bias = sin(3*t + 37*y + seed)
        const ridge = sin(6*t - 59*y + seed * .47)
        const wave = fade * (bias*.04 + ridge*.03 + .028 * sin(7*t + 43*y))
        const gather = tile===4 ? .025*sin(t*9+seed+y*10) + .02*cos(t*7-y*48) : 0
        const radius = 1 + wave + gather
        const fold = fade * (.009 * sin(2*t + seed + 14*y) + .003 * ridge)
        const shade = (1 + wave*2) * (cloth ? 1 + .044*sin(11*t + seed + 32*y) : 1)
        vertex(x+a*shape(sin(t))*radius,y+fold+gather*.11,z+b*shape(cos(t))*radius,
          c, ao*shade*(1+gather*3.1), tile, .04+.92*i/count, w)
        if (j && i < count) {
          const a0 = start + (j - 1) * stride + i, a1 = a0 + 1
          faces.push(a0, a1, a0 + stride, a1, a1 + stride, a0 + stride)
        }
      }
      const edge=start+j*stride
      seams.push([edge,edge+count])
    }
    for (const top of [false, true]) {
      const j = top ? rings.length - 1 : 0
      const [y, , , x = 0, z = 0, ao = 1] = rings[j]
      const mid = vertex(x, y, z, c, ao, tile, .5, offset + height*.5)
      const m = start+j*stride
      for (let i = 0; i < count; ++i) {
        const a = m + i, b = a + 1
        if (top) faces.push(mid, a, b)
        else faces.push(mid, b, a)
      }
    }
  }
  function pad(color, x, y, z, w, h, d, bevel = .004) {
    const a = w * .515, b = d * .515, u = y - h / 2, t = y + h / 2
    const r = min(bevel, h * .25, a * .3, b * .3)
    loft(color, [
      [u, a - r, b - r, x, z, .52], [u + r, a, b, x, z, .8],
      [t - r, a, b, x, z], [t, a - r, b - r, x, z, 1.24]
    ], 8, .27)
  }
  function band(color, a, b, width, depth) {
    rotation = new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())
    origin = a
    if (width < .02) {
      loft(color, [[0,width*.5,depth*.5],[a.distanceTo(b),width*.5,depth*.5]], 6)
    } else {
      pad(color, 0, a.distanceTo(b) / 2, 0, width, a.distanceTo(b), depth)
    }
    rotation = origin = null
  }
  function cord(color, width, pts) {
    for (let i=1;i<pts.length;i++) band(color, v(...pts[i-1]), v(...pts[i]), width, width)
  }
  attach('hips')
  loft(olive, [
    [-.091, .153, .077, 0, -.015, .4], [-.05, .196, .127, 0, -.012, .7],
    [.04, .196, .143, 0, -.018], [.153, .176, .127, 0, -.014, .69]
  ], 16, .78, true)
  loft(field, [
    [-.011,.201,.141,0,-.017,.58],[.003,.207,.157,0,-.015],
    [.019,.203,.152,0,-.016,.67],[.042,.213,.158,0,-.014],
    [.062,.194,.154,0,-.008,.77]
  ],20,.71,true)
  loft(dark, [[.047, .20, .154], [.1, .197, .148]], 16, .8)
  pad(trim, 0, .075, .151, .082, .046, .018)
  pad(black, 0, .075, .161, .052, .025, .008)
  for (const s of [-1, 1]) {
    // Belt pouches sag under their closures and vary slightly left/right.
    const sag = (.3*s+sin(style*2.5))*.009
    loft(olive,[[-.052+sag,.028,.043,s*.19,.024,.6],[-.039+sag,.04,.061,s*.193,.028],
      [.032,.039,.06,s*.196,.026],[.072,.036,.052,s*.191,.024]],12,.55,true)
    loft(webbing,[[.043,.041,.06,s*.195,.024,.63],[.054,.045,.064,s*.196,.026],
      [.103,.044,.058,s*.194,.025],[.11,.034,.051,s*.192,.024]],12,.49,true)
    loft(webbing,[[-.031+sag,.029,.032,s*.103,.123,.45],[-.019+sag,.042,.042,s*.103,.129],
      [.04,.043,.041,s*.102,.126],[.085,.038,.039,s*.103,.123]],12,.47,true)
    pad(olive, s * .103, .079, .16, .083, .051, .026,.01)
    pad(dark, s * .103, .05, .175, .021, .064, .012)
    pad(trim, s*.103,.031,.183,.01,.009,.004)
    pad(dark, s * .08, .051, -.144, .14, .12, .082, .015)
  }
  attach('chest')
  loft(field, [
    [.036, .165, .127, 0, 0, .45], [.073, .192, .145], [.096, .181, .134, 0, 0, .58],
    [.118, .19, .141], [.135,.188,.149,0,0,.66],[.147,.205,.151],[.21, .185, .126], [.338, .222, .134], [.438, .24, .145],
    [.457,.244,.14],[.481, .229, .132], [.504,.194,.113], [.516,.127,.105]
  ], 16, .77, true)
  loft(olive, [
    [.115, .176, .145, 0, 0, .5], [.13, .199, .164], [.305, .199, .169],
    [.422, .17, .164], [.454, .135, .134]
  ], 16, .64, true)
  pad(webbing, 0, .32, .156, .286, .169, .041, .01)
  for (const s of [-1, 1]) {
    band(olive, v(s * .108, .347, .171), v(s * .145, .501, .077), .078, .039)
    band(dark, v(s * .135, .395, .153), v(s * .15, .435, .122), .083, .052)
    pad(webbing, s * .157, .397, -.104, .065, .174, .103, .012)
  }
  for (let i = -2; i <= 2; ++i) {
    const x = i * .069, z = .203 - i * i * .009
    pad(dark, x, .224, z, .064, .167, .064)
    pad(olive, x, .204, z + .009, .068, .134, .069, .009)
    pad(webbing, x, .242, z + .039, .07, .056, .021)
    pad(dark, x, .223, z + .053, .018, .04, .011)
  }
  pad(dark, 0, .347, .183, .14, .05, .008)
  for (let i = -1; i <= 1; ++i) pad(trim, .028 * i, .347, .188, .015, .027, .005)
  loft(olive, [
    [.072,.114,.046,0,-.209,.47],[.104,.159,.082,0,-.214],
    [.15,.176,.087,0,-.216],[.174,.173,.084,0,-.213,.61],
    [.237,.178,.089,0,-.221],[.29,.174,.086,0,-.221,.76],
    [.358,.172,.086,0,-.219],[.432,.16,.079,0,-.217],[.472,.131,.057,0,-.214]
  ],16,.52,true)
  pad(webbing, 0, .251, -.293, .304, .19, .069, .018)
  pad(dark, 0, .403, -.278, .324, .085, .049, .015)
  for (const s of [-1, 1]) {
    pad(dark, s * .097, .28, -.32, .034, .332, .026)
    pad(trim, s * .097, .321, -.334, .042, .044, .014)
    pad(grey, s * .164, .279, -.201, .058, .181, .123, .014)
    pad(webbing, s * .165, .295, -.201, .069, .028, .128)
    pad(webbing, s * .165, .231, -.201, .069, .028, .128)
  }
  pad(dark, .143, .428, -.209, .079, .156, .089, .009)
  band(black, v(.147, .474, -.212), v(.174, .778, -.25), .009, .009)
  pad(olive, .143, .419, -.209, .087, .092, .098)
  for (let i = 0; i < 3; ++i) pad(trim, .143, .394 + i * .019, -.259, .058, .006, .006)
  loft(dark, [[.457, .086, .079, 0, .05], [.632, .082, .082, 0, .084]], 12)
  // Loose fabric gathers around the throat, with a tucked fold at the collar.
  loft(olive, [
    [.438,.146,.135,0,.029,.62],[.452,.154,.15,0,.023],
    [.501,.13,.128,0,.052],[.54,.142,.139,0,.051,.68],
    [.575,.123,.119,0,.061],[.60,.097,.103,0,.058,.5]
  ], 18,.9,true)
  loft(red, [
    [.449,.111,.131,0,.049,.52],[.468,.151,.146,0,.04],
    [.49,.152,.143,.004,.04,.71],[.498,.158,.153,.002,.032],
    [.52,.141,.139,-.004,.039,.82],[.531,.143,.141,-.001,.038],
    [.547,.129,.123,0,.048,.66]
  ], 20,.87,true)
  for (const s of [-1,1]) {
    const z = s>0 ? .001 : .009
    band(0x963022,v(s*.118,.505,.119+z),v(s*.046,.436,.184+z),.047,.026)
    band(red,v(s*.126,.528,.118+z),v(s*.037,.45,.175+z),.033,.027)
  }
  // Front webbing, folded side straps, shoulder buckles, pack roll and cable.
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      pad(olive,s*.167,.323+j*.026,.127,.085,.017,.024)
      pad(webbing,s*.168,.323+j*.026,.145,.019,.018,.012)
    }
    pad(black,s*.134,.392,.173,.062,.03,.018)
    pad(trim,s*.134,.392,.185,.028,.012,.008)
    band(webbing,v(s*.155,.443,-.109),v(s*.153,.491,.076),.061,.035)
    const r = s === 1 ? .182 : .178
    for (let j=0;j<4;j++) pad(olive,s*r,.168+.036*j,-.028,.053,.025,.194)
    pad(webbing,s*.178,.206,-.052,.065,.139,.04)
    band(black,v(s*.127,.11,-.276),v(s*.169,.194,-.258),.023,.028)
  }
  if (style===0 || style===2){
    const pos=style===2 ? .366 : .442
    rotation = new T.Quaternion().setFromAxisAngle(v(0,0,1), Math.PI/2)
    origin=v(0,pos,-.236)
    loft(field,[[-.183,.056,.057],[-.162,.076,.078],[-.097,.072,.067],[-.063,.089,.08],[.06,.089,.08],[.098,.069,.069],[.17,.078,.077],[.18,.064,.069]],12,1,true)
    for(const s of [-1,1])loft(dark,[[s*.098-.015,.081,.08],[s*.098+.015,.081,.08]],12)
    origin=rotation=null
  }
  cord(black,.012,[[.16,.421,-.239],[.19,.475,-.182],[.201,.492,-.08],[.193,.482,.059],[.175,.429,.126],[.146,.394,.166]])

  attach('head')
  const masked = style===0 || style===2
  const goggles = style===2
  surface=3
  // Sculpt jaw, cheekbones, brow and temples in concentric profiles.
  const profile = [
    [-.123,.029,.031,0,.063,.5],[-.113,.046,.048,0,.056,.8],
    [-.094,.066,.074,0,.031],[-.077,.076,.082,0,.022],
    [-.056,.082,.092,0,.013,.84],[-.029,.087,.101,0,.006],
    [-.013,.088,.106,0,.002],[.003,.085,.101,0,-.001,.75],
    [.014,.084,.098,0,-.002,.56],[.03,.085,.105,0,-.001,.87],
    [.057,.084,.104,0,-.006,.93],[.083,.077,.094,0,-.008,.8],
    [.115,.062,.079,0,-.011,.64],[.131,.035,.059,0,-.013,.4]
  ]
  const first = points.length/3
  const faceRings = []
  for(let i=0;i<profile.length-1;i++){
    const a=profile[i], b=profile[i+1]
    const steps=masked ? 2 : 3
    for(let j=0;j<steps;j++) faceRings.push(Array.from({length:6},(_,k)=>
      lerp(a[k] ?? 1,b[k] ?? 1,j/steps)))
  }
  faceRings.push(profile.at(-1))
  loft(skin,faceRings,masked ? 24 : 36,.81)
  // Tint the existing facial surface continuously along the hairline, jaw,
  // lips, and orbital rim, avoiding a second hard edge against the cheek.
  const hair = new T.Color(masked ? dark : beard)
  const shade = new T.Color()
  for(let i=first*3;i<points.length;i+=3){
    const x = abs(points[i]), y = points[i+1], z = points[i+2]
    const grain = sin(i*3.7)*.0027
    const temples = 1-smoothstep(z+grain,.044,.065)
    const jaw = 1-smoothstep(y+grain,-.084+x*.68,-.067+x*.68)
    const stubble = (1-smoothstep(y+grain,-.057,-.046)) *
      smoothstep(y+grain,-.067,-.06) * (1-smoothstep(x,.026,.044))
    const hairline = max(temples, jaw,stubble)
    const orbital = Math.exp(-((y-.006)**2/.00038+(x-.035)**2/.0008)) * smoothstep(z,.02,.07)
    shade.fromArray(tint,i).lerp(hair,hairline)
    const grime = max(0, sin(points[i]*63 + y*29+style)*sin(y*118+z*80)) * smoothstep(z,.01,.07)
    shade.multiplyScalar((1-.48*orbital)*(1+grain*68*hairline)*(1-.31*grime))
    shade.toArray(tint,i)
    if(!masked && z>.024){
      const cheeks = Math.exp(-((y+.027)**2/.0003+(x-.046)**2/.00028))
      points[i+2] += .004*cheeks - .002*orbital + .005*jaw
      points[i+1] -= max(0,-y-.075)*.14
    }
  }
  if(masked && !goggles){
    loft(skin,[[-.02,.011,.013,0,.104],[-.011,.012,.013,0,.104],
      [.013,.009,.009,0,.098],[.023,.008,.006,0,.095]],10)
  }
  if(!masked)loft(skin, [
    [-.043,.009,.008,0,.112,.4],[-.037,.019,.015,0,.111,.73],
    [-.03,.015,.02,0,.111,1.13],[-.012,.012,.016,0,.106],
    [.012,.011,.01,0,.098,.96],[.028,.009,.008,0,.092,.74]
  ],12,.78)
  for (const s of [-1,1]) {
    loft(skin,[[-.051,.009,.009,s*.082,-.004,.51],[-.041,.014,.016,s*.088,-.004],
      [-.024,.015,.02,s*.089,-.009],[.007,.015,.021,s*.09,-.011],[.015,.01,.012,s*.088,-.015]],10)
    pad(0x71412e,s*.097,-.018,-.005,.009,.031,.026)
    if(!masked)pad(0x694638,s*.013,-.037,.117,.011,.004,.012)
    if(!goggles){
      // Shallow sockets with curved upper/lower lids, shadowed corner,
      // dark limbal ring and a tiny off-axis catchlight.
      const a=s*.033
      rotation=new T.Quaternion().setFromEuler(new T.Euler(.02,s*.19,s*.07))
      origin=v(a,.004,.095)
      loft(skin,[
        [-.012,.011,.005,0,0,.66],[-.008,.018,.007,0,0,.7],
        [-.004,.022,.009,0,0,.44],[.002,.023,.009,0,0,.25],
        [.007,.022,.009,0,0,.31],[.013,.023,.008,0,0,.57],[.019,.013,.005,0,0,.75]
      ],16,.84)
      loft(0x8a796b,[[-.0034,.007,.002,0,.008],[-.001,.013,.003,0,.0081],
        [.002,.013,.003,0,.008,.66],[.003,.008,.002,0,.008,.5]],14)
      const shift=-s*.001
      loft(style===0?0x433c30:0x443227,[[-.0033,.0029,.001,shift,.0101],
        [-.001,.0051,.0018,shift,.0102],[.002,.0052,.0017,shift,.0102],
        [.003,.003,.001,shift,.0101]],12)
      loft(0x181715,[[-.002,.001,.0006,shift,.0118],[.001,.0028,.0008,shift,.0118],
        [.0023,.001,.0005,shift,.0118]],10)
      pad(0xbbb8af,shift+.0015,.001,.0126,.0017,.0015,.001)
      rotation=origin=null
      cord(0x462d20,.0021,[[s*.019,.006,.105],[s*.028,.007,.107],[s*.036,.008,.106],[s*.045,.006,.102]])
      cord(beard,.006,[[s*.012,.014,.104],[s*.02,.017,.105],[s*.029,.02,.103],[s*.041,.021,.1],[s*.053,.02,.091],[s*.061,.017,.081]])
      cord(0x825a48,.0017,[[s*.021,-.002,.104],[s*.032,-.005,.105],[s*.045,-.004,.1],[s*.053,-.003,.095]])
    }
  }
  if(masked){
    surface=1
    loft(0x373936,[
      [-.143,.064,.068,0,.039,.6],[-.125,.079,.082,0,.043],
      [-.112,.077,.081,0,.044,.73],[-.094,.083,.09,0,.038],
      [-.07,.085,.094,0,.035,.75],[-.053,.088,.105,0,.028],
      [-.04,.088,.113,0,.027],[-.028,.09,.112,0,.022,.8],
      [-.014,.089,.103,0,.018]
    ],20,.87,true)
    for(const s of [-1,1]){
      cord(grey,.005,[[0,-.015,.121],[s*.036,-.025,.118],[s*.07,-.019,.094],[s*.088,-.01,.058]])
      cord(black,.006,[[s*.009,-.086,.128],[s*.038,-.076,.119],[s*.061,-.053,.108],[s*.076,-.035,.085]])
    }
    if(goggles){
      surface=2
      for(const s of [-1,1]){
        rotation=new T.Quaternion().setFromAxisAngle(up,s*.355)
        origin=v(s*.045,.005,.108)
        pad(black,0,0,0,.104,.06,.049,.014)
        loft(0x384442,[[-.022,.034,.008,0,.025,.4],[-.014,.045,.01,0,.025],
          [.002,.047,.012,0,.025],[.013,.047,.011,0,.024,1.8],[.021,.04,.008,0,.025,1.28]],14,.59)
        pad(0xa6976c,0,.012,.036,.065,.003,.004)
        rotation=origin=null
      }
      pad(black,0,.013,.129,.021,.028,.017)
    }
  }else{
    loft(0x855849,[[-.075,.009,.003,0,.108,.55],[-.071,.019,.003,0,.108],
      [-.068,.024,.003,0,.108,.64],[-.065,.019,.003,0,.108,.72],[-.062,.009,.002,0,.108]],12)
    for(const s of [-1,1]){
      cord(0x442d27,.002,[[0,-.068,.112],[s*.013,-.068,.111],[s*.024,-.069,.108]])
      cord(beard,.008,[[0,-.055,.106],[s*.014,-.057,.106],[s*.022,-.059,.105],[s*.03,-.063,.104],[s*.036,-.074,.101]])
    }
  }
  surface=1
  // Variants use different silhouettes even at long range.
  if(style===1){
    loft(shell,[
      [.034,.093,.116,0,-.009,.62],[.045,.102,.13,0,-.009],
      [.109,.098,.116,0,-.011],[.13,.086,.101,0,-.013],
      [.144,.039,.043,0,-.013]
    ],20,.86,true)
    loft(olive,[[.037,.096,.079,0,.098],[.048,.091,.079,0,.097]],18,.75)
    pad(dark,0,.079,.115,.089,.052,.015)
    for(let i=-1;i<=1;i++)pad(webbing,i*.019,.079,.123,.01,.023,.005)
  }else if(style===3){
    loft(dark,[[.035,.091,.114,0,-.009,.58],[.054,.097,.118,0,-.008]],20)
    loft(shell,[[.048,.095,.115,0,-.007,.54],[.056,.117,.128,.015,-.014],
      [.068,.124,.129,.019,-.016],[.097,.123,.125,.011,-.013],
      [.128,.109,.115,-.006,-.012],[.144,.082,.085,-.028,-.01],
      [.151,.04,.047,-.031,-.014]],24,1,true)
    pad(olive,-.044,.091,.106,.046,.058,.012)
    pad(trim,-.044,.093,.115,.023,.031,.005)
  }else{
    const high=style===2
    loft(shell, [
      [.028,.108,.128,0,-.018,.44],[.044,.122,.146,0,-.011,.83],
      [.073,.122,.139,0,-.01],[.106,.11,.124,0,-.009],
      [.14,.089,.094,0,-.011],[.154,.064,.068,0,-.01],
      [.163,.036,.043,0,-.009],[.165,.019,.021,0,-.009]
    ],24,.9,true)
    loft(dark,[[.032,.113,.136,0,-.01],[.043,.124,.148,0,-.009],[.054,.124,.146,0,-.009]],24,.88)
    loft(olive,[[.068,.126,.147,0,-.009],[.084,.122,.139,0,-.009]],24,.89)
    for(const s of [-1,1]){
      pad(black,s*.115,.042,-.015,.021,.048,.151)
      pad(shell,s*.124,.045,-.015,.017,.028,.142)
      for(let n=-2;n<3;n++) pad(dark,s*.134,.044,n*.024-.015,.005,.013,.013)
      cord(webbing,.006,[[s*.101,.056,.081],[s*.087,.106,.082],[s*.051,.144,.061],[s*.04,.162,.008],[s*.046,.149,-.076],[s*.074,.091,-.118]])
      band(olive,v(s*.092,.04,.054),v(s*.081,-.08,.049),.018,.014)
      cord(olive,.014,[[s*.081,-.078,.048],[s*.054,-.116,.083],[0,-.126,.109]])
    }
    if(high){
      pad(webbing,0,.054,.131,.154,.021,.028)
      pad(olive,0,.088,.126,.092,.047,.022)
      for(let i=-2;i<=2;i++)pad(dark,i*.016,.089,.137,.007,.018,.007)
    }else{
      surface=2
      pad(black,0,.078,.13,.058,.061,.02)
      pad(grey,0,.083,.141,.044,.041,.009)
      pad(black,0,.077,.149,.025,.016,.01)
    }
  }
  surface=1
  for (const s of [-1,1]) {
    if(style===3 && s===1)continue
    loft(black,[[-.064,.018,.021,s*.108,-.014],[-.045,.022,.045,s*.106,-.012],
      [.019,.023,.041,s*.106,-.012],[.035,.021,.031,s*.106,-.015]],12,.65)
    pad(shell,s*.124,-.017,-.012,.035,.074,.067,.013)
    pad(olive,s*.142,-.017,-.012,.01,.047,.039,.006)
    cord(black,.008,[[s*.13,.004,-.036],[s*.118,.037,-.046],[s*.076,.082,-.036]])
  }
  cord(black,.006,[[-.129,-.036,.003],[-.126,-.049,.063],[-.095,-.061,.113],[-.062,-.064,.132]])
  pad(dark,-.05,-.064,.135,.037,.02,.018)

  for (const s of ['l', 'r']) {
    const side = s === 'l' ? 1 : -1
    attach(s + 'Sleeve')
    loft(field, [
      [-.351,.045,.048,0,0,.56],[-.323,.066,.069],[-.302,.07,.076],
      [-.29,.066,.065,0,0,.52],[-.268,.078,.078],[-.246,.073,.072,0,0,.73],
      [-.231,.081,.082],[-.22,.075,.077,0,0,.68],[-.206,.082,.084],
      [-.17,.075,.082],[-.124,.085,.086],[-.107,.082,.082,0,0,.72],
      [-.081,.09,.095],[-.059,.088,.094],[-.033,.096,.099],
      [-.002,.093,.099],[.028,.079,.082],[.058,.051,.054],[.071,.022,.024]
    ],16,.95,true)
    loft(red, [
      [-.205,.08,.084,0,0,.44],[-.2,.087,.09],[-.195,.086,.089,0,0,.73],
      [-.188,.086,.091],[-.176,.086,.087,0,0,.63],[-.166,.088,.092],
      [-.157,.087,.091,0,0,.76],[-.149,.09,.093],[-.139,.09,.094,0,0,.81],
      [-.134,.092,.095]
    ],22,.92,true)
    pad(olive,side*.076,-.066,0,.045,.116,.127,.014)
    pad(dark,side*.096,-.06,0,.013,.071,.086)
    for(const edge of [-1,1]){
      cord(webbing,.003,[[side*.094,-.113,edge*.049],[side*.098,-.073,edge*.049],
        [side*.096,-.022,edge*.049]])
    }
    pad(webbing,side*.104,-.05,0,.006,.012,.061)
    pad(webbing,side*.104,-.071,0,.006,.011,.061)
    if(side>0){
      const edge=.098
      band(red,v(edge,-.168,.007),v(edge,-.243,-.035),.022,.024)
      band(red,v(edge,-.165,.004),v(edge,-.223,.028),.027,.016)
    }
    attach(s + 'Cuff')
    loft(field, [
      [-.3,.045,.049],[-.281,.061,.061],[-.261,.056,.055,0,0,.63],
      [-.242,.067,.067],[-.228,.063,.057,0,0,.65],[-.202,.066,.065],
      [-.178,.063,.064,0,0,.72],[-.15,.068,.072],[-.123,.067,.073],
      [-.092,.076,.08],[-.073,.071,.073,0,0,.65],[-.052,.079,.078],
      [-.037,.068,.063,0,0,.6],[-.014,.071,.073],[.012,.065,.069],[.038,.046,.052]
    ],16,.9,true)
    loft(dark, [[-.331,.044,.047],[-.303,.05,.051],[-.288,.057,.057],[-.261,.059,.06]],14)
    pad(olive,side*.048,-.28,.004,.026,.032,.081)
    loft(olive, [
      [-.416,.031,.034],[-.402,.044,.046],[-.383,.051,.052],
      [-.34,.049,.05],[-.318,.042,.047],[-.303,.045,.049]
    ],12,.79)
    for(let j=0;j<4;j++){
      const y=-.332-j*.0225
      pad(dark,side*.039,y,.008,.033,.021,.084,.006)
      band(black,v(side*.042,y,.041),v(-side*.026,y-.004,.051),.018,.022)
      pad(grey,side*.05,y,.011,.014,.016,.043)
    }
    band(olive,v(-side*.043,-.322,.004),v(-side*.046,-.367,.038),.029,.038)
    pad(dark,-side*.043,-.372,.043,.04,.044,.029,.01)
    attach(s + 'Thigh')
    loft(field, [
      [-.441, .065, .071], [-.404, .084, .089], [-.368, .086, .088, 0, 0, .6],
      [-.344, .094, .1], [-.299, .096, .107], [-.273, .088, .098, 0, 0, .59],
      [-.253,.1,.105],[-.239,.095,.109,0,0,.75],[-.224,.103,.117],
      [-.191,.102,.113],[-.166,.108,.119],[-.146,.1,.117,0,0,.74],[-.12,.105,.122,0,0,.69],
      [-.083, .106, .126], [-.016, .108, .123, 0, -.01, .64], [.05, .08, .083]
    ],16,.92,true)
    loft(olive, [[-.277,.025,.049,side*.096,-.013,.53],
      [-.259,.038,.074,side*.098,-.011],[-.212,.039,.078,side*.098,-.009],
      [-.196,.034,.073,side*.099,-.011,.69],[-.149,.038,.074,side*.098,-.013],
      [-.111,.029,.072,side*.096,-.011]],12,.67,true)
    pad(webbing, side * .125, -.149, -.014, .035, .073, .158)
    pad(dark, side * .144, -.168, -.014, .021, .079, .033)
    loft(olive, [[-.37,.09,.095],[-.353,.095,.101],[-.329,.101,.105]],14)
    pad(dark,side*.095,-.352,-.01,.015,.027,.041)
    pad(trim,side*.103,-.352,-.01,.006,.016,.019)
    attach(s + 'Shin')
    loft(field, [
      [-.343,.057,.061],[-.303,.073,.073],[-.292,.071,.067,0,0,.68],
      [-.278,.084,.081],[-.262,.071,.067,0,0,.65],[-.237,.081,.077],[-.221,.068,.073,0,0,.71],
      [-.206, .074, .082], [-.184, .076, .089, 0, -.01], [-.136, .078, .089, 0, -.012],
      [-.084, .073, .078, 0, 0, .81], [-.041, .084, .086], [.015, .081, .08], [.058, .069, .069]
    ], 12, .85, true)
    loft(olive,[[-.108,.046,.016,0,.06],[-.092,.059,.028,0,.068],
      [-.053,.067,.03,0,.077],[.009,.073,.032,0,.078],[.058,.061,.028,0,.071],[.072,.04,.016,0,.068]],12,.69)
    loft(dark,[[-.072,.042,.012,0,.088],[-.057,.056,.018,0,.095],
      [-.026,.062,.02,0,.098],[.027,.055,.02,0,.094],[.043,.042,.011,0,.091]],12,.72)
    for (let j=0;j<3;j++)pad(grey,0,-.049+j*.026,.116,.067,.007,.004)
    loft(dark,[[-.414,.061,.068],[-.354,.065,.076],[-.322,.07,.077],[-.294,.071,.078]],14)
    attach(s + 'Boot')
    loft(dark, [
      [-.076, .079, .154, 0, .056], [-.046, .082, .155, 0, .058],
      [-.008, .077, .147, 0, .054], [.019, .069, .124, 0, .04],
      [.052, .071, .083], [.093, .071, .079]
    ], 12, .68)
    loft(black, [[-.101, .078, .155, 0, .06], [-.069, .083, .16, 0, .06]], 12, .63)
    for(let i=0;i<4;i++){
      const y=.005+i*.024,z=.144-i*.021
      for(const side of [-1,1]){
        cord(olive,.008,[[side*.047,y,z-.012],[0,y+.009,z+.005],[-side*.047,y+.024,z-.029]])
        pad(dark,side*.047,y,z-.018,.016,.023,.022)
      }
    }
    for(let i=0;i<7;i++)pad(0x433f36,0,-.088,-.064+i*.04,.145,.024,.023)
  }

  attach('prop')
  surface=2
  // A compact, fictional silhouette for the character animation.
  pad(black, 0, .006, -.13, .091, .132, .283, .016)
  pad(0x393b3a, 0, 0, .105, .089, .134, .27, .011)
  pad(black, 0, -.114, .134, .067, .181, .087)
  pad(dark, 0, .008, .369, .081, .089, .292)
  pad(black, 0, .014, .55, .044, .044, .126)
  pad(black, 0, .093, .161, .059, .069, .098)
  pad(0xb74726, 0, .093, .212, .026, .026, .005)
  pad(black, 0, .062, .288, .054, .025, .413)
  for (let i = 0; i < 5; ++i) pad(grey, 0, .009, .32 + i * .034, .086, .098, .012)

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joint, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
  g.setIndex(faces)
  g.computeVertexNormals()
  const normal=g.attributes.normal
  const adjacent=new T.Vector3()
  for(const [a,b] of seams){
    local.fromBufferAttribute(normal,a)
    adjacent.fromBufferAttribute(normal,b)
    local.add(adjacent).normalize()
    normal.setXYZ(a,local.x,local.y,local.z)
    normal.setXYZ(b,local.x,local.y,local.z)
  }
  return g
}

function spriteTexture(flash) {
  const size = 64
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; ++j) for (let i = 0; i < size; ++i) {
    const x = (i + .5) / size * 2 - 1, y = (j + .5) / size * 2 - 1
    const r = sqrt(x * x + y * y)
    const star = abs(sin(Math.atan2(y, x) * 3)) ** 26
    const a = flash
      ? Math.max(0, 1 - r) ** 4 * 1.95 + star * max(0, 1 - r) ** 2
      : Math.max(0, 1 - r * r) ** 3
    const k = (i + j * size) * 4
    data[k] = 255
    data[k + 1] = flash ? 116 + 139 * max(0, 1 - 4 * r) : 255
    data[k + 2] = flash ? 24 + 210 * max(0, 1 - 7 * r) : 255
    data[k + 3] = min(a, 1) * 255
  }
  const t = new T.DataTexture(data, size, size)
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}

let flareTexture, shadowGeometry, shadowMaterial
const models = []
export function variant(index = 0) {
  if (!models.length) loadActors()
  return models[index % models.length]
}
export async function loadActors() {
  if (models.length) return
  const uniform = weave()
  for (let style=0;style<cuts.length;style++) {
    models.push({geometry: sculpt(style),uniform})
  }
  flareTexture = spriteTexture(true)
  shadowGeometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  shadowMaterial = new T.MeshBasicMaterial({
    color: 0x080706, transparent: true, opacity: .66, map: spriteTexture(false), depthWrite: false
  })
}

export function createActor(index = 0) {
  const { geometry, uniform } = variant(index)
  const root = new T.Group()
  const mesh = new T.SkinnedMesh(geometry, uniform)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.boundingSphere = new T.Sphere(v(0, .81, 0), 1.95)
  root.add(mesh)
  const bones = {}
  for (const name of keys) {
    const b = bones[name] = new T.Bone()
    b.name = name
    const parent = bones[parts[name]] ?? mesh
    parent.add(b)
  }
  mesh.bind(new T.Skeleton(Object.values(bones)), new T.Matrix4())
  const { hips, chest, head, prop } = bones
  const flash = new T.Sprite(new T.SpriteMaterial({
    map: flareTexture, blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false
  }))
  flash.position.set(0, .014, .652)
  prop.add(flash)
  const contact = new T.Mesh(shadowGeometry, shadowMaterial)
  root.add(contact)

  // Feet store their support points in world space. A stationary foot does
  // not move with the character's pelvis, even when the character turns.
  const legs = ['l', 'r'].map((side, i) => ({
    s: i ? -1 : 1, upper: bones[side + 'Thigh'], lower: bones[side + 'Shin'], boot: bones[side + 'Boot'],
    shoulder: bones[side + 'Sleeve'], forearm: bones[side + 'Cuff'],
    planted: v(), takeoff: v(), target: v(), rest: v(), toe: 0, oldToe: 0, restToe: 0
  }))
  const zones = [v(), v(), v(), v()]
  const temp = v(), pole = v(), hand = v(), direction = v(), shoulderWorld = v()
  const quat = new T.Quaternion(), chestRotation = new T.Quaternion(), inverseChest = new T.Quaternion()
  const euler = new T.Euler()
  const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a))
  function orient(bone, end, length, twist) {
    temp.subVectors(end, bone.position)
    bone.scale.y = temp.length() / length
    bone.quaternion.setFromUnitVectors(down, temp.normalize())
    if (twist) bone.quaternion.multiply(quat.setFromAxisAngle(up, twist))
  }
  // Place the middle joint on the intersection circle of two spheres.
  // The bend pole picks the anatomically natural side of the limb.
  function bend(start, mid, end, a, b) {
    direction.subVectors(end, start)
    const reach = max(.018, direction.length())
    direction.divideScalar(reach)
    const along = clamp((a*a - b*b + reach*reach) / (2*reach), -a, a)
    pole.addScaledVector(direction, -pole.dot(direction)).normalize()
    mid.copy(start).addScaledVector(direction, along)
      .addScaledVector(pole, sqrt(max(.00001, a*a - along*along)))
  }

  const seed = 1.37 + index * 2.39996
  const side = index % 2 ? -1 : 1
  const build = sin(seed) * .013
  const forwardFall = index % 3 === 2
  const pitchSign = forwardFall ? 1 : -1
  const fallYaw = sin(seed * 3.7) * .42
  const roll = side * (forwardFall ? .39 : index % 3 ? 1.22 : .31)
  const fallRotation = new T.Quaternion().setFromEuler(
    new T.Euler(pitchSign * (Math.PI / 2 + .063), fallYaw, 0, 'YXZ')
  ).multiply(new T.Quaternion().setFromAxisAngle(up, roll))
  const dropRotation = new T.Quaternion().setFromEuler(
    new T.Euler(.025, Math.PI + side * .26, side * 1.53, 'YXZ')
  )

  let time = seed, moving = 0, ready = 0, alert = 0, death = 0, bendKnees = 0
  let landed = false
  let swing = null, phase = 0, duration = 0, nextSide = side, transfer = 0, rise = 0
  let travelX = 0, travelZ = 0, pelvisTurn = 0, turnLag = 0, lastYaw = 0
  let lastX = 0, lastZ = 0, lastSpeed = 0

  function stepFeet(dt, yaw, speed, vx, vz, crouch) {
    const origin = root.position
    const lateral = abs(travelX)
    const width = .151 + .044 * crouch + build + (.077 + .04 * moving) * lateral
    const stagger = lerp(.116 + .101 * crouch + build, .012, moving) - .092 * travelX
    const advance = smoothstep(speed, .12, .5)
    const cadence = clamp(.424 - speed * .072 - .126 * lateral, .164, .36) * (1 + crouch * .08)
    const stride = min(.32, speed * cadence * .5)
    const cosY = cos(yaw), sinY = sin(yaw)
    let candidate = null, priority = 0
    for (const leg of legs) {
      const s = leg.s
      leg.rest.set(origin.x + s * (width * cosY + stagger * sinY), 0,
        origin.z + s * (stagger * cosY - width * sinY))
      leg.restToe = yaw + pelvisTurn + s * (.148 + .18 * crouch)
      if (!dt) {
        leg.planted.copy(leg.rest)
        leg.toe = leg.restToe
      }
      if (swing) continue
      const gap = leg.rest.distanceTo(leg.planted)
      const yawError = abs(delta(leg.toe, leg.restToe))
      const behind = ((leg.rest.x - leg.planted.x) * vx + (leg.rest.z - leg.planted.z) * vz) / max(.1, speed)
      const drift = max(gap / .112, yawError / .52)
      const lateralSpeed = vx * cosY - vz * sinY
      const leadSide = lastSpeed < .22 && abs(lateralSpeed) > .7 * speed ? Math.sign(lateralSpeed) : nextSide
      const score = advance > .17 ? (leg.s === leadSide ? 1 : 0) + behind + drift * .27 : drift - 1
      if (score > priority) {
        candidate = leg
        priority = score
      }
    }
    if (candidate) {
      swing = candidate
      const support = legs[swing.s > 0 ? 1 : 0]
      const lead = (support.planted.x - support.rest.x) * vx + (support.planted.z - support.rest.z) * vz
      // On starting or reversing, shorten the first step so the support
      // leg cannot be left stretched behind the body.
      duration = lerp(.212, cadence * clamp(.59 + lead / max(.01, speed*speed*cadence), .54, 1), advance)
      phase = 0
      swing.takeoff.copy(swing.planted)
      swing.oldToe = swing.toe
    }

    let sway = 0, lift = 0
    if (swing) {
      const first = phase === 0
      phase = min(1, phase + dt / duration)
      const arc = sin(Math.PI * phase)
      const distance = (1 - phase) * duration + stride / max(.01, speed)
      temp.copy(swing.rest)
      temp.x += vx * distance
      temp.z += vz * distance
      // During lateral shuffles the trailing foot stops short of the
      // supporting leg rather than crossing through it.
      const support = legs[swing.s > 0 ? 1 : 0].planted
      const gap = swing.s * ((temp.x - support.x) * cosY - (temp.z - support.z) * sinY)
      if (gap < .2) {
        temp.x += swing.s * (.2 - gap) * cosY
        temp.z -= swing.s * (.2 - gap) * sinY
      }
      // Anticipate the landing early, then commit to the ground contact.
      swing.target.lerp(temp, first ? 1 : clamp(dt * 29 * (1 - smoothstep(phase, .68, .96)), 0, 1))
      const u = smoothstep(phase, 0, 1)
      swing.planted.lerpVectors(swing.takeoff, swing.target, u)
      swing.toe = swing.oldToe + delta(swing.oldToe, swing.restToe) * u
      sway = -swing.s * arc
      lift = arc * arc
    }

    for (const leg of legs) {
      const foot = leg.boot
      const x = leg.planted.x - origin.x, z = leg.planted.z - origin.z
      const toePitch = leg === swing ? sin(phase * tau) * (.13 + .28 * moving) * travelZ : 0
      const height = leg === swing ? lift * (.043 + .083 * moving) * (1 - .32 * crouch) : 0
      const sole = .101 * cos(toePitch) + max(.211 * sin(toePitch), -.092 * sin(toePitch))
      foot.position.set(x*cosY - z*sinY, sole + height, x*sinY + z*cosY)
      foot.rotation.set(toePitch, delta(yaw, leg.toe), 0, 'YXZ')
    }
    if (swing && phase >= 1) {
      landed = true
      nextSide = -swing.s
      swing = null
    }
    transfer = damp(transfer, sway, 22, dt)
    rise = damp(rise, lift, 25, dt)
    lastSpeed = speed
  }

  function update(dt, state = {}) {
    const { speed = 0, firing = 0, hit = 0, dead = false, aimPitch = 0, active = false, aiming = active } = state
    landed = false
    const yaw = root.rotation.y
    const reset = !dt || (!dead && death > 0) || Math.hypot(root.position.x - lastX, root.position.z - lastZ) > 1.4
    if (dead && death > 1.28 && !reset) return
    if (reset) {
      swing = null
      moving = transfer = rise = travelX = travelZ = pelvisTurn = turnLag = death = lastSpeed = 0
      nextSide = side
      lastYaw = yaw
      ready = +aiming
      alert = +active
      bendKnees = state.crouch ?? 0
    }
    time += dt
    death = dead ? death + dt : 0
    const vx = reset ? 0 : state.vx ?? (root.position.x - lastX) / dt
    const vz = reset ? 0 : state.vz ?? (root.position.z - lastZ) / dt
    const actualSpeed = min(4.6, Math.hypot(vx, vz))
    const activity = min(4.6, max(speed, actualSpeed))
    const turnSpeed = dt ? clamp(delta(lastYaw, yaw) / dt, -5, 5) : 0
    lastX = root.position.x
    lastZ = root.position.z
    lastYaw = yaw
    if (!dead || reset) {
      bendKnees = clamp(state.crouch ?? 0, 0, 1)
      travelX = damp(travelX, (vx * cos(yaw) - vz * sin(yaw)) / max(1, actualSpeed), 11, dt)
      travelZ = damp(travelZ, (vx * sin(yaw) + vz * cos(yaw)) / max(1, actualSpeed), 11, dt)
      moving = damp(moving, clamp(activity / 2.6, 0, 1), 11, dt)
      turnLag = damp(turnLag, turnSpeed * .06, 8, dt)
      pelvisTurn = damp(pelvisTurn, travelX * .57 - turnLag, 9, dt)
      alert = damp(alert, +active, 7, dt)
      ready = damp(ready, firing ? 1 : +aiming, firing ? 38 : 11, dt)
      stepFeet(reset ? 0 : dt, yaw, actualSpeed, vx, vz, bendKnees)
    }

    const crouch = bendKnees
    const fall = death * (forwardFall ? .91 : 1.07 + build * 4)
    const drop = smoothstep(fall, .11, .71)
    const slump = smoothstep(fall, forwardFall ? .24 : .09, .81)
    const release = smoothstep(fall, .24, .76)
    const bounce = sin(smoothstep(fall, .71, .98) * Math.PI)
    const breath = sin(time * (2.05 + .46 * alert) + seed) * (1 - slump)
    const flinch = dead ? 1 - smoothstep(fall, .035, .25) : sin(hit * Math.PI)
    const pitch = clamp(aimPitch, -.55, .55) * ready
    const kick = dead ? 0 : sin(firing * Math.PI) * firing
    const scan = (1 - alert) * (.24 * sin(time * .83) + .12 * sin(time * 1.93))
    const idle = (1 - moving) * (1 - alert)
    const weight = idle * Math.tanh(2.5 * sin(time * .71))
    const sway = .028 * transfer + .008 * sin(time * 1.31) * (1 - moving) + .034 * weight
    const tilt = .105 + .084 * alert + .12 * moving + .27 * crouch - .31 * pitch
    const pelvisYaw = pelvisTurn - transfer * .086
    const pelvisX = sway + travelX * .024 + .048 * transfer * abs(travelX)
    const pelvisZ = -.043 * alert - .133 * crouch - .029 * moving
    let height = .891 + build - .026 * alert - .34 * crouch - .057 * moving +
      (.012 + .029 * moving) * rise + .003 * breath - .045 * flinch
    // Constrain the pelvis to the shorter of the two available reaches.
    for (const { s, boot } of legs) {
      const dx = boot.position.x - pelvisX - .105 * s * cos(pelvisYaw)
      const dz = boot.position.z - pelvisZ + .105 * s * sin(pelvisYaw)
      height = min(height, boot.position.y + sqrt(max(.22, .817 ** 2 - dx*dx - dz*dz)))
    }
    hips.position.set(lerp(pelvisX, side * .051, drop), lerp(height, .177, drop) + bounce * .026,
      lerp(pelvisZ, pitchSign * .26, drop))
    hips.rotation.set(lerp(.042 + crouch * .072, pitchSign * 1.04, drop),
      lerp(pelvisYaw, fallYaw * .68, drop), lerp(transfer * .042 + weight * .036, roll * .32, drop), 'YXZ')

    // Counter-rotate the chest against the travelling hips. The head leads
    // a turn, the shoulders follow, and the weight shifts between the legs.
    chest.position.set(0, lerp(.064, .096, drop), -pitchSign * (forwardFall ? .066 : .125) * drop)
    const twist = -.125 + .09 * transfer + .32 * scan - .016 * turnSpeed
    quat.setFromEuler(euler.set(tilt - kick * .059 - flinch * .25 + breath * .007,
      twist, -.046 * transfer + .10 * flinch * side - travelX * .071 + weight * .026, 'YXZ'))
    quat.slerp(fallRotation, slump)
    chest.quaternion.copy(hips.quaternion).invert().multiply(quat)
    head.position.set(-.036 * ready, .681 + .003 * breath - .024 * crouch,
      lerp(.072 + .018 * ready, .031, slump))
    head.rotation.set(lerp(-tilt - pitch * .76 + flinch * .153 + .024 * sin(time * 1.63), .211, slump),
      lerp(-twist + scan + turnLag * .42, side * .94, slump), lerp(.09 * ready + .026 * breath, -.1, slump), 'YXZ')
    prop.position.set(-.095 + .018 * transfer, .435 + .096 * ready + .004 * breath + .013 * rise,
      .263 - kick * .049 + .017 * moving)
    prop.rotation.set(-tilt - pitch + .55 * (1 - ready) - .079 * kick + .14 * flinch + .039 * rise,
      -twist + .24 * (1 - ready) - .026 * transfer - .044 * turnLag + scan * .51,
      -.04 - .099 * transfer - .14 * (1 - ready), 'YXZ')

    chestRotation.multiplyQuaternions(hips.quaternion, chest.quaternion)
    inverseChest.copy(chestRotation).invert()
    shoulderWorld.copy(chest.position).applyQuaternion(hips.quaternion).add(hips.position)
    if (release) {
      temp.set(-.62, .106 + bounce * .061, pitchSign * .405)
        .sub(shoulderWorld).applyQuaternion(inverseChest)
      prop.position.lerp(temp, release)
      prop.quaternion.slerp(quat.multiplyQuaternions(inverseChest, dropRotation), release)
    }

    for (const leg of legs) {
      const { s, upper, lower, boot, shoulder, forearm } = leg
      upper.position.set(s * .105, 0, 0).applyQuaternion(hips.quaternion).add(hips.position)
      if (dead) {
        // Resolve the last planted step into a staggered slide, then roll
        // the boots as the knees fold to the ground.
        const duration = smoothstep(fall, .19, .93 + s * .065)
        const x = leg.planted.x - root.position.x, z = leg.planted.z - root.position.z
        boot.position.set(lerp(x*cos(yaw) - z*sin(yaw), s * (.292 + side * s * .087), duration),
          .101 + bounce * .049, lerp(x*sin(yaw) + z*cos(yaw), -pitchSign * (.38 + side * s * .067), duration))
        temp.subVectors(boot.position, upper.position)
        if (temp.lengthSq() > .818 ** 2) boot.position.copy(upper.position).add(temp.setLength(.818))
        const angle = -1.16 * duration
        boot.rotation.set(angle, s * (.107 + .7 * duration), .24 * duration * s, 'YXZ')
        boot.position.y += .016 * duration
      }
      temp.set(0, 0, 1).applyQuaternion(boot.quaternion)
      pole.set(s * (.19 + .163 * crouch) + .44 * temp.x, drop * .94, 1 - drop)
      bend(upper.position, lower.position, boot.position, .409, .409)
      orient(upper, lower.position, .409, pelvisYaw * (1 - slump))
      orient(lower, boot.position, .409, delta(yaw, leg.toe) * (1 - slump))

      shoulder.position.set(s * .222, .426, 0)
      hand.set(s > 0 ? .029 : -.01, -.072, s > 0 ? .297 : .014)
        .applyQuaternion(prop.quaternion).add(prop.position)
      if (release) {
        temp.set(s * (.45 + .07 * side * s), .083, pitchSign * (.553 + s * .114))
          .sub(shoulderWorld).applyQuaternion(inverseChest)
        hand.lerp(temp, release)
        temp.subVectors(hand, shoulder.position)
        if (temp.lengthSq() > .681 ** 2) hand.copy(shoulder.position).add(temp.setLength(.681))
      }
      pole.set(s * (s > 0 ? .66 : .91), -1, -.23)
      if (release) pole.lerp(temp.set(s * .84, .28, -.1).applyQuaternion(inverseChest), release)
      bend(shoulder.position, forearm.position, hand, .319, .363)
      orient(shoulder, forearm.position, .319)
      orient(forearm, hand, .363)
    }
    flash.visible = firing > .39 && !dead
    if (flash.visible) {
      flash.material.opacity = min(1, (firing - .39) * 2.4)
      flash.material.rotation = time * 35
      flash.scale.setScalar(.8 + .21 * cos(time * 65))
    }
    contact.position.set(hips.position.x, .017, hips.position.z + pitchSign * .095 * drop)
    contact.scale.set(1.18 + .49 * drop, 1, 1.07 + 1.82 * drop)

    // Place the gameplay volumes on the posed rig, including the head's
    // forward shift during a crouch. No matrix-world traversal per joint.
    zones[0].copy(head.position).applyQuaternion(chestRotation).add(shoulderWorld)
    zones[1].set(0, .296, .015).applyQuaternion(chestRotation).add(shoulderWorld)
    zones[2].copy(hips.position)
    zones[3].lerpVectors(legs[0].lower.position, legs[1].lower.position, .5)
      .lerp(temp.lerpVectors(legs[0].boot.position, legs[1].boot.position, .5), .24)
    for (const center of zones) center.applyQuaternion(root.quaternion).add(root.position)
    return landed
  }
  update(0)
  return { root, update, zones }
}
