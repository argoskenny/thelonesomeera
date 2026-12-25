import { contracts } from './street-layout.js'
import { texture, relief } from './finishes.js'
import * as THREE from 'three'

// A bay is the span between two post axes. Every emitted part is modelled about
// its own collider centre, so even the small fittings move with the right body.
const span = 3.6
const depth = 4.5
const storey = 3.2
const slab = 0.25
const clear = storey - slab
const post = 0.44
const lintel = 0.37
const open = clear - lintel
const width = span - post - 0.02
const cube = new THREE.BoxGeometry()
const plane = new THREE.PlaneGeometry()
const drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 20)
const tube = new THREE.CylinderGeometry(0.5, 0.5, 1, 8)
const leaf = new THREE.OctahedronGeometry(0.5)
const turn = Math.PI / 2
const browser = typeof document !== 'undefined'

function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function surface(color, roughness = 0.75, metalness = 0, map = null) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, map })
}

// Weather data from qingtian-lane: red = fine grain, green = runoff, blue =
// large stains. Use scaled local coordinates, so the tile grid and corrosion
// turn with the piece after it tears away, including across a rotating beam.
function masonry(weather, color, pitch, corrugated = false) {
  const mat = surface(color, corrugated ? 0.51 : pitch ? 0.48 : 0.91, corrugated ? 0.34 : 0, weather)
  if (!weather) return mat
  mat.userData.erodible = true
  mat.customProgramCacheKey = () => 'cladding-' + (pitch || (corrugated ? 'zinc' : 'cement'))
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.core = { value: texture('aggregate') }
    shader.uniforms.fissures = { value: cracks() }
    shader.uniforms.mineral = { value: texture(pitch ? 'ceramic' : 'aggregate') }
    shader.vertexShader = 'attribute vec4 wound; attribute float variant; varying vec4 impact; varying vec2 stoneUv; varying float distanceToEdge;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      mat4 part = modelMatrix;
      float phase = 0.;
      #ifdef USE_INSTANCING
        part = part * instanceMatrix;
        phase = variant;
      #endif
      vec3 sizeM = vec3(length(part[0].xyz), length(part[1].xyz), length(part[2].xyz));
      impact = vec4(position*sizeM-wound.xyz,wound.w);
      vec2 metre = abs(normal.x) > .5 ? sizeM.zy : abs(normal.y) > .5 ? sizeM.xz : sizeM.xy;
      vec2 local = (uv - vec2(.5, 1.)) * metre;
      vec2 offset = fract(phase * vec2(.75488,.56984));
      vMapUv = local + offset*12.;
      stoneUv = local / vec2(${pitch || '.10'}, .106)/24. + vec2(offset.x, 1.-offset.y*.58);
      distanceToEdge = -local.y;
    `)
    shader.fragmentShader = 'uniform sampler2D fissures; uniform sampler2D core; varying vec4 impact; uniform sampler2D mineral; varying vec2 stoneUv; varying float distanceToEdge;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 st = vMapUv;
      vec3 coarse = texture2D(map, st * .242).rgb;
      vec3 fine = texture2D(map, st * vec2(.88,.57)).rgb;
      float streak = smoothstep(.15,.89,coarse.g*.85+fine.g*.32);
      float pits = 1.-smoothstep(0.,.36,fine.r);
      float cloud = coarse.b*.62+fine.b*.38;
      float height = .0028*(coarse.r+fine.r-.6*streak-.5*pits);
      float edge = exp(-7.*distanceToEdge);
      float dirt = clamp(streak*.73+cloud*.26+pits*.12+edge*.24,0.,1.);
      vec3 base = diffuseColor.rgb;
      ${pitch ? `
        vec3 patina = texture2D(mineral,stoneUv).rgb;
        float crust = 1.-smoothstep(.02,.39,patina.g);
        base *= (.135 + patina * vec3(1.22,1.32,1.55));
        height += .0043*(patina.g-crust*.48);
        // Failed grout lets neighbouring tiles come off in clusters.
        // Evaluate the damage once per tile, leaving a ragged mortar edge.
        vec2 grid = stoneUv*24.;
        vec2 tiling = vec2(${pitch}, .106);
        // The snapped tile centre has discontinuous derivatives. Sample
        // with the continuous wall footprint, then merge subpixel tiles.
        vec2 coverage = fwidth(grid);
        float resolved = 1.-smoothstep(.24,1.,max(coverage.x,coverage.y));
        vec2 at = st+(vec2(.5)-fract(grid))*tiling*resolved;
        vec2 dx = dFdx(st), dy = dFdy(st);
        vec3 failure = textureGrad(map,at*.32,dx*.32,dy*.32).rgb;
        float chipNoise = textureGrad(map,at*1.12,dx*1.12,dy*1.12).r;
        float chipped = smoothstep(.63+.065*resolved,.825-.065*resolved,
          failure.b*.81+failure.g*.27+chipNoise*.16+fine.r*.09);
        vec3 mortar = texture2D(core,st*1.23).rgb;
        vec2 joint = abs(fract(grid)-.5);
        float bevel = mix(.17,smoothstep(.41,.495,max(joint.x,joint.y)),resolved);
        base = mix(base,mortar*vec3(.7,.64,.56)*(.86-bevel*.32),chipped);
        height -= chipped*(.015-.012*mortar.g+.004*bevel);
        dirt = clamp(dirt + crust*.24+chipped*.09,0.,1.);
      ` : `
        vec3 stone = texture2D(mineral,st*.73).rgb;
        base *= .58+stone*1.05;
        height += .006*stone.g;
      `}
      ${corrugated ? `
        float ridge = cos(st.x*70.)*(1.-smoothstep(1.,3.14,fwidth(st.x)*70.));
        float rust = smoothstep(.38,.65,dirt + .16*fine.r);
        base = mix(base,vec3(.216,.075,.029),rust);
        base *= .91 + .09*ridge;
        height += .009*ridge;
      ` : ''}
      // Rain seeps out below ledges, with oxide trails from corroded fittings.
      float runoff = texture2D(map,st*vec2(.84,.095)).g;
      float wet = exp(-distanceToEdge*1.58)*smoothstep(.08,.66,runoff+fine.b*.34);
      float oxide = smoothstep(.38,.77,runoff+fine.r*.12)*exp(-distanceToEdge*.81);
      base *= mix(vec3(1.),vec3(.38,.43,.28),wet);
      base = mix(base,vec3(.22,.078,.027)*(.48+coarse.r),oxide*.72);
      float crack = texture2D(fissures,st*.22).r;
      base *= 1.-crack*.94;
      height -= crack*.009;
      // Chip away glaze at the actual impact position. A torn, dark rim,
      // fractured core and patch of newly exposed cement share the hit centre.
      if (impact.w > .01) {
        vec3 grit = texture2D(core,st*1.71).rgb;
        float wear = length(impact.xyz) - sqrt(impact.w)*(.24 + .52*coarse.b) + .17*(grit.g-.4);
        float chip = 1.-smoothstep(-.035,.018,wear);
        float rim = 1.-smoothstep(0.,.085,abs(wear));
        base = mix(base,grit*vec3(.84,.81,.75),chip);
        base *= 1.-.76*rim;
        height += chip*(.017*grit.g-.022)-rim*.005;
      }
      diffuseColor.rgb = base * max(.22,1.02 - dirt*.89 + (fine.r+coarse.r-1.)*.42);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      ${relief}
      roughnessFactor = clamp(roughnessFactor + dirt * .26, .19, 1.);
    `)
  }
  return mat
}

function painted(w, h, draw) {
  if (!browser) return surface(0xffffff)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 4
  texture.colorSpace = THREE.SRGBColorSpace
  return surface(0xffffff, 0.68, 0.05, texture)
}

// The same branching pattern is used for hairline cracks and split panes.
function fractureLine(ctx, rand, x, y, angle, length, thickness) {
  ctx.beginPath()
  ctx.moveTo(x,y)
  for (let i=0; i<length; i++) {
    const a = angle+(rand()-.5)*1.85
    x += Math.cos(a)*9
    y += Math.sin(a)*9
    ctx.lineTo(x,y)
    angle += (rand()-.5)*.35
  }
  ctx.lineWidth = thickness
  ctx.stroke()
  if (length > 9) {
    fractureLine(ctx,rand,x,y,angle+.48,length*.52,thickness*.64)
    fractureLine(ctx,rand,x,y,angle-.69,length*.84,thickness*.83)
  }
}

let crackMap
function cracks() {
  if (crackMap) return crackMap
  const rand = randomSequence(991)
  crackMap = painted(1024,1024,(ctx,w,h) => {
    ctx.fillStyle = 'black'
    ctx.fillRect(0,0,w,h)
    ctx.strokeStyle = '#fff'
    ctx.shadowColor = '#fff9'
    ctx.shadowBlur = 4
    for (let i=0; i<12; i++) {
      fractureLine(ctx,rand,rand()*w,rand()*h,rand()*Math.PI*2,13+rand()*32,2+rand()*2)
    }
  }).map
  crackMap.colorSpace = THREE.NoColorSpace
  crackMap.wrapS = crackMap.wrapT = THREE.RepeatWrapping
  return crackMap
}

function brokenPane(index) {
  const rand = randomSequence(344+index*321)
  const pane = painted(512,512,(ctx,w,h) => {
    const sky = ctx.createLinearGradient(0,0,w*.3,h)
    sky.addColorStop(0,'#697373')
    sky.addColorStop(.45,'#434e4e')
    sky.addColorStop(1,'#151e1e')
    ctx.fillStyle = sky
    ctx.fillRect(0,0,w,h)
    wear(ctx,w,h)
    const x = w*(.22+rand()*.56), y = h*(.24+rand()*.52)
    ctx.strokeStyle = '#d9e1cf99'
    for (let i=0; i<9; i++) fractureLine(ctx,rand,x,y,i*.698,27+rand()*22,1+rand()*1.6)
    ctx.beginPath()
    for (let i=0; i<25; i++) {
      const a = i*Math.PI*2/25, r = 82+rand()*148
      ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*1.08)
    }
    ctx.closePath()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#dde4d5e0'
    ctx.stroke()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'black'
    ctx.fill()
  })
  pane.alphaTest = .5
  pane.alphaToCoverage = true
  pane.roughness = .36
  pane.metalness = .24
  return pane
}

function wornTimber(index) {
  const rand = randomSequence(138+index*24)
  return painted(1024,96,(ctx,w,h) => {
    ctx.fillStyle = ['#886747','#ad8962','#70543e'][index]
    ctx.fillRect(0,0,w,h)
    for (let i=0; i<490; i++) {
      ctx.fillStyle = i%3 ? '#29190935' : '#f6db9c50'
      ctx.fillRect(rand()*w,rand()*h,rand()*350,.4+rand())
    }
    for (const x of [38,w-38]) for (const y of [18,h-18]) {
      ctx.fillStyle = '#291710'
      ctx.beginPath()
      ctx.arc(x,y,5,0,Math.PI*2)
      ctx.fill()
    }
    wear(ctx,w,h)
  })
}

function wear(ctx, w, h) {
  const rand = randomSequence(w + 134)
  // Peeling enamel and narrow rust trails, clustered at seams and screws.
  for (let i=0; i<w*h/12000; i++) {
    const x = rand()*w, y = (i%3 ? rand()**4 : 1-rand()**5)*h
    const r = 3+rand()*Math.min(28,h*.06)
    ctx.fillStyle = '#55250e56'
    ctx.fillRect(x,y,r*.5,rand()*h*.51)
    for (let j=0; j<56; j++) {
      const size = rand()**3*r*.52+1
      ctx.fillStyle = ['#6a3119ac','#c6a37698','#332822b3'][j%3]
      ctx.fillRect(x+(rand()-.5)*r*3, y+(rand()-.5)*r*2,size,size*.67)
    }
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(59,27,6,${rand() * 0.125})`
    ctx.fillRect(rand()*w, 0, 2+rand()*5, h*rand()**3)
  }
  for (let i = 0; i < w*h/45; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(29,18,12,.2)' : 'rgba(248,224,188,.31)'
    ctx.fillRect(rand()*w, rand()*h, 0.6+rand()**4*6, 0.5+rand()*2)
  }
  const shade = ctx.createLinearGradient(0, 0, 0, h)
  shade.addColorStop(0, 'rgba(31,14,2,.48)')
  shade.addColorStop(0.1, 'rgba(31,14,2,.03)')
  shade.addColorStop(0.82, 'rgba(232,203,154,.09)')
  shade.addColorStop(1, 'rgba(31,14,2,.36)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, w, h)
}

function label(ctx, text, x, y, size, color, calligraphy = false) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = calligraphy
    ? `900 ${size}px "BiauKai","Kaiti TC","DFKai-SB","Noto Serif TC",serif`
    : `900 ${size}px "PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif`
  ctx.fillStyle = color
  ctx.strokeStyle = color
  ctx.lineWidth = size / 65
  ctx.strokeText(text, x, y)
  ctx.fillText(text, x, y)
}

const shops = [
  ['阿蓮早餐店', '#ffd071', '#a32310', '#b5210d', '現磨豆漿', '手工蛋餅'],
  ['永安大飯店', '#aa2019', '#ffedbe', '#ffcd6c', '冷氣套房', '歡迎光臨'],
  ['金泰五金行', '#115854', '#fff8d6', '#ffd459', '家庭五金', '水電材料'],
  ['華南戲院', '#722525', '#ffe9b4', '#ed9c33', '冷氣開放', '每日輪映'],
  ['美光照相館', '#233f51', '#f9e8c0', '#64bcc2', '證件快照', '彩色沖印'],
  ['長春中藥房', '#81602d', '#fff5cf', '#321a13', '祖傳配方', '青草藥材'],
  ['榮昌布莊', '#4b5243', '#e9eaa9', '#f1b840', '南北綢緞', '訂製西服'],
  ['萬福大旅社', '#8f3825', '#fff4c8', '#f3cc62', '冷暖空調', '日夜服務'],
  ['益華電器行', '#153d68', '#fff1d3', '#d14b2d', '電視音響', '到府維修'],
]

function enamel(id, vertical) {
  const [letters, paint, ink, rim, left, right] = shops[id]
  return painted(vertical ? 320 : 2048, vertical ? 1536 : 256, (ctx, w, h) => {
    ctx.fillStyle = paint
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = rim
    for (const edge of [9, 18]) {
      ctx.lineWidth = edge === 9 ? 6 : 2
      ctx.strokeRect(edge, edge, w - 2*edge, h - 2*edge)
    }
    if (!vertical) {
      for (const dir of [-1, 1]) {
        const x = w/2 + dir*824
        label(ctx, dir < 0 ? left : right, x, h/2, 60, ink)
        for (const y of [56, 196]) {
          ctx.fillStyle = rim
          ctx.fillRect(x - 124, y, 248, 4)
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(Math.PI/4)
          ctx.fillRect(-9, -9, 18, 18)
          ctx.restore()
        }
      }
    }
    for (const [i, ch] of [...letters].entries()) {
      const slot = i - (letters.length - 1) / 2
      const x = vertical ? w/2 : w/2 + slot * 246
      const y = vertical ? h/2 + slot * 285 : h/2 + 5
      const size = vertical ? 233 : 174
      label(ctx, ch, x + 6, y + 7, size, '#521c16', id === 1)
      label(ctx, ch, x, y, size, ink, id === 1)
    }
    ctx.fillStyle = 'rgba(202,183,149,.23)'
    ctx.fillRect(0,0,w,h)
    wear(ctx, w, h)
  })
}

function fanCover() {
  return painted(512, 336, (ctx, w, h) => {
    ctx.fillStyle = '#d6d2bf'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#20272a'
    ctx.beginPath()
    ctx.arc(174, 168, 144, 0, 2*Math.PI)
    ctx.fill()
    ctx.strokeStyle = '#adaea5'
    ctx.lineWidth = 3
    for (let r = 27; r < 145; r += 8) {
      ctx.beginPath()
      ctx.arc(174, 168, r, 0, 2*Math.PI)
      ctx.stroke()
    }
    for (let a = 0; a < Math.PI; a += Math.PI/8) {
      const x = Math.cos(a)*144, y = Math.sin(a)*144
      ctx.beginPath()
      ctx.moveTo(174-x, 168-y)
      ctx.lineTo(174+x, 168+y)
      ctx.stroke()
    }
    ctx.strokeRect(340, 8, 160, 320)
    ctx.fillStyle = '#9b3a21'
    ctx.fillRect(360, 40, 116, 48)
    label(ctx, '清涼牌', 418, 65, 29, '#ece9d5')
    for (let j = 0; j < 7; j++) {
      ctx.fillStyle = '#656962'
      ctx.fillRect(364, 134+8*j, 100, 4)
    }
    wear(ctx, w, h)
  })
}

function palette() {
  const loader = browser ? new THREE.TextureLoader() : null
  const load = (name, done) => loader?.load(`${import.meta.env.BASE_URL}architecture/${name}`, done)
  const stains = load('weather.jpg')
  if (stains) stains.wrapS = stains.wrapT = THREE.RepeatWrapping

  // Two photographic atlases from rongan-after-rain. Each frame has a single
  // small region of the atlas behind it; the bars and projecting bays are 3D.
  function sheet(name, rects, glazing) {
    const regions = []
    load(name, (atlas) => {
      for (const tex of regions) {
        tex.source = atlas.source
        tex.needsUpdate = true
      }
    })
    return rects.map(([x, y, w, h]) => {
      const tex = browser ? new THREE.Texture() : null
      if (tex) {
        regions.push(tex)
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = 4
        tex.repeat.set(w/1536, h/1024)
        tex.offset.set(x/1536, 1 - (y+h)/1024)
      }
      return surface(glazing ? 0xadb8ba : 0xe6dcce, glazing ? 0.22 : 0.73, glazing ? 0.31 : 0.03, tex)
    })
  }
  return {
    window: sheet('facades.webp', [
      [217, 216, 138, 110], [806, 561, 144, 90], [1368, 418, 147, 118],
      [800, 735, 150, 88], [984, 729, 139, 98], [1391, 236, 109, 104],
    ], true),
    broken: [0,1,2,3].map(brokenPane),
    boards: [0,1,2].map(wornTimber),
    recess: surface(0x161816,.93),
    oxide: surface(0x74432b,.85,.22),
    shop: sheet('shops.webp', [[390, 6, 370, 490], [776, 6, 368, 485], [394, 519, 364, 480]], false),
    tile: [masonry(stains, 0xb4cabe, '.10'), masonry(stains, 0xf9f2e3, '.108'), masonry(stains, 0xd99d7c, '.20'),
      masonry(stains, 0x9caeb6, '.108'), masonry(stains, 0xd5b474, '.10')],
    accent: masonry(stains, 0x8a4336, '.10'),
    concrete: masonry(stains, 0xbbb1a3),
    tin: masonry(stains, 0x407e70, null, true),
    rust: masonry(stains, 0xa24c31, null, true),
    zinc: surface(0x928c79, 0.62, 0.52),
    steel: surface(0xced4d3, 0.27, 0.83),
    dark: surface(0x443a30, 0.72, 0.32),
    enamel: surface(0xd3cdbd, 0.58, 0.19),
    bronze: surface(0x816448, 0.47, 0.46),
    green: surface(0x3c5025),
    olive: surface(0x8b7e42),
    pot: surface(0xae6546),
    fascia: shops.map((_, i) => enamel(i, false)),
    blade: shops.map((_, i) => enamel(i, true)),
    ac: fanCover(),
    shutter: painted(512, 512, (ctx, w, h) => {
      const band = ctx.createLinearGradient(0, 0, 0, 16)
      for (const [t, c] of [[0, '#414138'], [.15, '#9d9d8c'], [.28, '#bcb399'], [1, '#92958a']]) band.addColorStop(t, c)
      for (let y = 0; y < h; y += 16) {
        ctx.save()
        ctx.translate(0, y)
        ctx.fillStyle = band
        ctx.fillRect(0, 0, w, 16)
        ctx.restore()
      }
      const rand = randomSequence(17)
      for (let i=0; i<360; i++) {
        const x = rand()*w, y = rand()*h
        const run = ctx.createLinearGradient(0,y,0,y+160)
        run.addColorStop(0,'#66290977')
        run.addColorStop(1,'#8b421400')
        ctx.fillStyle = run
        ctx.fillRect(x,y,rand()**3*13,160)
      }
      wear(ctx, w, h)
    }),
    notice: painted(256, 360, (ctx, w, h) => {
      ctx.fillStyle = '#eae4ce'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#c43118'
      ctx.fillRect(8, 8, 240, 91)
      label(ctx, '公告', 128, 56, 63, '#fff4e3')
      label(ctx, '拆除工程', 128, 148, 51, '#312826')
      label(ctx, '請勿靠近', 128, 212, 51, '#312826')
      label(ctx, '造成不便敬請見諒', 128, 286, 24, '#87321e')
      label(ctx, '永安營造 敬啟', 128, 328, 21, '#312826')
      wear(ctx, w, h)
    }),
    hazard: painted(256, 512, (ctx, w, h) => {
      ctx.fillStyle = '#edb82e'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#232320'
      for (let y = 0; y < h+200; y += 110) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(256, y-157)
        ctx.lineTo(256, y-97)
        ctx.lineTo(0, y+60)
        ctx.fill()
      }
      wear(ctx, w, h)
    }),
  }
}

let materials
export function design(add) {
  const m = materials ??= palette()
  const random = randomSequence(178)
  const grow = randomSequence(364)
  const decay = randomSequence(752)
  const sides = [-1, 1]
  const parts = []
  let address, building, level, tile, model, spec

  function mesh(geo, mat, x, y, z, w, h, d) {
    const piece = new THREE.Mesh(geo, mat)
    piece.position.set(x, y, z)
    piece.scale.set(w, h, d)
    model.add(piece)
    return piece
  }

  const box = (mat, ...size) => mesh(cube, mat, ...size)
  const face = (mat, x, y, z, w, h, angle = 0) => {
    mesh(plane, mat, x, y, z, w, h, 1).rotation.y = angle
  }
  function part(kind, x, y, z, w, h, d, mat) {
    model = new THREE.Group()
    parts.push({ building:address, level, kind, x:spec.x+spec.facing*x, y:level*storey+y,
      z:spec.z+spec.facing*z, yaw:spec.facing<0 ? Math.PI : 0, facadeOffset:z, w, h, d, model })
    if (mat) box(mat, 0, 0, 0, w, h, d)
  }

  function frame() {
    for (let row = 0; row < 3; row++) {
      const z = -row*depth
      for (let col = 0; col < 4; col++) {
        const x = (col - 1.5)*span
        const outer = row !== 1 || col === 0 || col === 3
        part('column', x, clear/2, z, post, clear-0.012, post, outer ? tile : m.concrete)
        if (!row && !level) {
          box(m.concrete, 0, -1.4, 0, 0.49, 0.15, 0.49)
          if (col === 0 || col === 3) {
            for (const dir of [0, -turn, turn]) {
              face(m.hazard, Math.sin(dir)*0.222, -0.93, Math.cos(dir)*0.222, post, 0.79, dir)
            }
          } else if (col === 1+building%2) {
            face(m.notice,0,.035+random()*.13,.222,.29,.41)
          }
        }
        if (row === 0 && spec.row !== 1 && col === (building === 1 ? 3 : 0)) {
          const dir = row ? -1 : 1
          const dx = col ? 0.145 : -0.145
          mesh(tube, m.enamel, dx, 0.125, 0.31*dir, 0.106, storey, 0.106)
          for (const y of [-0.89, 1.27]) {
            box(m.zinc, dx, y, 0.293*dir, 0.13, 0.048, 0.187)
          }
        }
        if (row < 2) {
          part('beam', x, clear-lintel/2, z-depth/2, 0.35, lintel-0.01, depth-post-0.02, outer ? tile : m.concrete)
        }
        if (col < 3) {
          part('beam', x+span/2, clear-lintel/2, z, width, lintel-0.01, 0.36, row === 1 ? m.concrete : tile)
          if (!row) box(m.accent, 0, -0.104, 0.186, width, 0.068, 0.023)
        }
        if (row < 2 && col < 3) {
          part('slab', x+span/2, storey-slab/2, z-depth/2, span-0.016, slab-0.008, depth-0.016, m.concrete)
          if (!row) {
            box(tile, 0, 0, 2.37, span, slab, 0.26)
            box(m.accent, 0, 0.07, 2.506, span, 0.09, 0.018)
          }
          if (col !== 1) box(tile, (col-1)*1.925, 0, 0, 0.26, slab, depth)
          if (row) box(tile, 0, 0, -2.37, span, slab, 0.26)
        }
      }
    }
    for (const dir of sides) {
      for (const z of [-2.25, -6.75]) {
        part('wall', dir*5.4, open/2, z, 0.19, open-0.016, depth-post-0.02, level ? tile : m.concrete)
        box(m.concrete, dir*0.13, -1.165, 0, 0.09, 0.23, 4.04)
        if (z < -4 && spec.facing*dir === building-1) {
          mesh(tube, m.enamel, dir*0.22, 0.31, -1.71, 0.13, storey, 0.13)
          box(m.dark, dir*0.185, -0.2, -1.71, 0.22, 0.05, 0.15)
        }
      }
    }
  }

  function condenser(x, y, z) {
    part('prop', x, y, z, 0.91, 0.6, 0.36, m.enamel)
    face(m.ac, 0, 0, 0.183, 0.91, 0.6)
    for (const dx of [-0.34, 0.34]) {
      box(m.dark, dx, -0.32, -0.01, 0.045, 0.045, 0.48)
      box(m.dark, dx, -0.455, -0.073, 0.026, 0.03, 0.4).rotation.x = -0.7
    }
    box(m.enamel, 0.55, 0.1, -0.04, 0.27, 0.058, 0.063)
    box(m.enamel, 0.67, 0.34, -0.04, 0.056, 0.5, 0.063)
    box(m.enamel, 0.67, 0.58, -0.17, 0.056, 0.063, 0.31)
  }

  function plank(x, y, z, length, angle, thickness = .17) {
    const board = m.boards[Math.floor(decay()*m.boards.length)]
    const nailed = box(board,x,y,z,length,thickness,.044)
    nailed.rotation.z = angle
    const pane = parts.at(-1)
    const plank = new THREE.Mesh(cube,board)
    plank.scale.copy(nailed.scale)
    pane.pieces ??= []
    pane.pieces.push({
      kind: 'prop', building:address, fragment: true, loose: true, hidden: true,
      offset: nailed.position.clone(), localRotation: nailed.quaternion.clone(),
      pos: new THREE.Vector3(), quat: new THREE.Quaternion(), half: plank.scale.clone().multiplyScalar(.5),
      model: new THREE.Group().add(plank), mass: length*thickness*.044*410
    })
  }

  function windowFrame(w, h, front, variant) {
    const dir = front ? 1 : -1
    const trim = variant % 2 ? m.zinc : m.bronze
    const left = (level+building+variant) % 6
    const right = (level*2+building+variant+2) % 6
    const damage = (level*7 + variant*3 + building*5 + (front ? 0 : 4)) % 11
    const broken = damage < 5
    for (const side of sides) {
      const pane = side < 0 ? left : right
      if (broken && (damage === 0 || side === (damage%2 ? -1 : 1))) {
        face(m.broken[(pane+level)%4],side*w/4,0,dir*.028,w/2,h,front ? 0 : Math.PI)
      } else {
        box(m.window[pane],side*w/4,0,0,w/2,h,.058)
      }
    }
    if (damage === 1 || damage === 4) {
      const side = damage === 1 ? -1 : 1
      plank(side*w/4,-h*.14,dir*.093,w*.53,.23*side)
      plank(side*w/4,h*.13,dir*.142,w*.55,-.34*side,.22)
    }
    for (const side of sides) {
      box(trim, 0, side*(h/2-0.037), 0, w, 0.074, 0.135)
      box(trim, side*(w/2-0.041), 0, 0, 0.082, h, 0.13)
    }
    if (front) {
      for (const dx of [-w/4, w/4]) {
        box(trim, dx, -0.08, 0.041, 0.04, h-0.22, 0.047)
      }
      box(trim, 0, h/2-0.26, 0.042, w, 0.045, 0.05)
    }
    box(trim, 0, 0, dir*0.012, 0.089, h, 0.14)
  }

  function pottedPlant(dx, dy, dz) {
    const size = 0.18+0.14*random()
    mesh(tube, m.pot, dx, dy+size*0.46, dz, size, size*0.92, size)
    for (let i = 0; i < 9; i++) {
      const angle = i*2.4
      const radius = size*(0.24+random()*0.45)
      const len = size*(1.1+random())
      const sprig = mesh(leaf, i%3 ? m.green : m.olive,
        dx+Math.cos(angle)*radius, dy+size*1.36, dz+Math.sin(angle)*radius,
        size*0.42, len, size*0.14)
      sprig.rotation.set(0, -angle, random()*1.12-1.35, 'YXZ')
    }
  }

  // Pots and cascading vines remain attached to the balcony kickboard.
  function vine(dx, y, z, n) {
    let x = dx
    for (let i=0; i<n; i++) {
      const shift = (grow()-.5)*.13
      mesh(tube, m.green, x+shift/2, y-.05, z, .013,.112,.013).rotation.z = shift*9
      x += shift
      for (const side of sides) {
        const len = .065+.17*grow()
        const offset = grow()*.045
        mesh(leaf, grow()>.62 ? m.olive : m.green,
          x+side*len*.32, y-.04, z+offset, len*.61, len, .047)
          .rotation.set(-.32-grow()*.6, side*grow()*.9, side*(.36+grow()))
      }
      y -= .091
    }
  }

  function balcony(x, covered, color) {
    const w = width + 0.18
    // Include the solid tiled kickboard, leaving the open rails hittable through.
    part('metal', x, 0.365, 0.74, w, 0.50, 0.99)
    box(m.concrete, 0, 0, 0, w, 0.18, 0.99)
    box(tile, 0, 0.125, 0.495, w, 0.41, 0.15)
    const top = covered ? 2.295 : 1.012
    for (const end of sides) {
      box(color, end*(w/2-0.035), top/2, 0.45, 0.056, top, 0.056)
      box(color, end*(w/2-0.035), top, 0, 0.049, 0.042, 0.94)
      for (const at of [-0.27, 0, 0.27]) {
        box(color, end*(w/2-0.035), top/2, at, 0.024, top, 0.024)
      }
    }
    for (const h of [0.4, 0.83, top]) {
      box(color, 0, h, 0.455, w, 0.042, 0.051)
    }
    const count = covered ? 20 : 14
    for (let i = 1; i < count; i++) {
      box(color, w*(i/count-0.5), (top+0.32)/2, 0.45, 0.022, top-0.32, 0.022)
    }
    if (covered) {
      box(color, 0, top-0.37, 0.458, w, 0.029, 0.039)
      for (let i = 0; i < 10; i++) {
        box(color, w*(i/10-0.45), top-0.19, 0.46, 0.016, 0.49, 0.02).rotation.z = i%2 ? 0.74 : -0.74
      }
    }
    if (random() > 0.22) {
      pottedPlant(-1.19, 0.09, 0.14)
      pottedPlant(-0.81, 0.09, 0.19)
      pottedPlant(0.88, 0.09, 0.13)
    }
    if ((level + building)%2) {
      const side = level%2 ? -1 : 1
      box(m.pot, side*.89,.43,.56,.86,.22,.25)
      box(m.bronze, side*.89,.544,.56,.92,.054,.29)
      for (let i=-3; i<=3; i++) {
        const x = side*.9+i*.126
        vine(x,.65,.714,3+Math.floor(grow()*10))
        mesh(leaf, m.olive, x,.65+grow()*.16,.6,.16,.4,.07).rotation.z = grow()-.5
      }
    }
    for (const child of model.children) child.position.y -= 0.16
  }

  function residentialBay(j) {
    const x = j*span
    const variant = level+2*address+j+1
    const balconyHere = spec.row !== 1 && ((j === -1 && building !== 1) || (j === 1 && building === 1) || (building === 0 && !j && level === 3))
    const low = balconyHere ? 0.39 : 0.84
    part('wall', x, low/2, -0.012, width, low-0.014, 0.28, tile)
    box(m.concrete, 0, low/2-0.05, 0.12, width, 0.093, 0.19)
    part('glass', x, (open+low)/2, -0.048, width, open-low-0.016, 0.13)
    windowFrame(width, open-low-0.016, true, variant)

    if (spec.row === 1) return
    if (balconyHere) {
      balcony(x, variant%3 !== 1, building === 2 ? m.dark : m.zinc)
    } else if (variant%4 !== 1) {
      // A bar cage is a lightweight sheet in the contact solver. It can
      // shear free independently and land intact even if all panes break.
      part('metal', x, (open+low)/2, 0.195, width, 1.598, 0.092)
      const bent = (variant+building+level)%3 === 0
      const gap = (level*3+variant)%9-4
      for (let bar = -8; bar <= 8; bar++) {
        if (bent && Math.abs(bar-gap) < 2) continue
        const twist = bent && Math.abs(bar-gap) === 2
        const rod = box(decay()<.36 ? m.oxide : m.dark,bar*.177,0,.022,.029,1.68,.029)
        if (twist) rod.rotation.set(.11,.04,(bar-gap)*.065)
      }
      for (const dy of [-0.81, -0.54, 0.52, 0.81]) {
        box(m.dark, 0, dy, 0.02, width, 0.032, 0.034)
      }
      for (const dir of sides) {
        box(m.dark, dir*1.514, 0, -0.108, 0.033, 1.68, 0.31)
      }
    }
    if (balconyHere || variant%4 === 0 || (building === 1 && j <= 0 && level%2)) {
      const reach = balconyHere ? 1.21 : 0.62
      const finish = (level+building)%3 ? m.tin : m.rust
      part('metal', x, 2.558, reach/2+0.247, 3.43, 0.076, reach)
      const sag = (variant+level)%3 ? 0 : (decay()-.5)*.21
      box(finish,0,0,0,3.43,.06,reach).rotation.set(.103,0,sag)
      box(finish,0,-reach*.065,reach/2-.015,3.45,.096,.031).rotation.z = sag
      for (const dir of sides) {
        box(m.zinc, dir*1.44, -0.103, -0.097, 0.036, 0.034, reach*0.95).rotation.x = -0.19
      }
    }
    if (!balconyHere && variant%3 !== 0) condenser(x+0.71, 0.493, 0.376)
  }

  function rear(j) {
    const x = j*span
    if (!level) {
      part('wall', x, open/2, -9, width, open-0.016, 0.19, m.concrete)
      if (j === 0) {
        box(m.dark, 0, -0.17, -0.108, 1.32, 2.225, 0.06)
        face(m.shutter, 0, -0.17, -0.141, 1.21, 2.14, Math.PI)
      }
      return
    }
    part('wall', x, 0.577, -9, width, 1.14, 0.24, tile)
    part('glass', x, 1.866, -9, width, 1.404, 0.132)
    windowFrame(width, 1.404, false, j+1)
  }

  function storefront(j) {
    const x = j*span
    const entrance = j === 0
    const closed = building === 1 ? !entrance : j === (building ? -1 : 1)
    part(closed ? 'metal' : 'glass', x, open/2, -2.025, entrance ? span-0.02 : span-0.205, open-0.014, 0.175, m.dark)
    if (closed) {
      const lift = (building+j+2)%3 ? .12 : .34
      face(m.shutter,0,-.035+lift*.5,.089,3.41,2.45-lift)
      box(m.oxide,0,-1.21+lift,.094,3.47,.082,.043)
      if (building !== 1) face(m.notice,j*.62,.035,.105,.43,.605)
    } else {
      const pane = building === 1 ? m.window[3] : m.shop[building || (j+1)]
      const otherPane = building === 1 ? m.window[1] : m.shop[building ? 2 : 0]
      box(m.recess,0,-.05,.088,3.41,2.374,.003)
      face(entrance ? m.broken[building] : pane,-.863,-.05,.094,1.71,2.374)
      face(entrance && building !== 0 ? m.broken[building+1] : otherPane,.863,-.05,.094,1.71,2.374)
      box(m.bronze, 0, 0, 0.109, 0.073, open, 0.077)
      box(m.bronze, 0, 0.835, 0.109, span-0.08, 0.081, 0.077)
      box(m.zinc, 0, -1.18, 0.121, span-0.12, 0.175, 0.067)
      if (entrance) {
        plank(0,-.41,.254,3.48,.044+.043*building,.22)
        plank(0,.19,.258,3.47,-.029-.03*building,.2)
        plank(0,-.06,.32,3.65,building%2 ? .39 : -.35,.19)
        if (building === 1) face(m.notice,.77,.18,.35,.53,.75)
        for (const dir of sides) {
          box(m.steel, dir*0.17, -0.09, 0.212, 0.042, 0.53, 0.047)
          for (const dy of [-0.21, 0.21]) box(m.steel, dir*0.17, -0.09+dy, 0.16, 0.04, 0.037, 0.142)
        }
      }
    }
    for (const dir of sides) {
      box(m.zinc, dir*1.725, 0, 0.085, 0.108, open, 0.152)
    }
    box(m.zinc, 0, 1.185, 0.132, 3.57, 0.164, 0.226)
    if (building === 0 && j === -1) {
      part('prop', x, 0.462, -1.421, 2.81, 0.896, 0.758, m.zinc)
      box(m.steel, 0, 0.465, 0, 2.93, 0.054, 0.833)
      for (let i = -1; i <= 1; i++) {
        mesh(drum, m.steel, i*0.69, 0.62, 0, 0.47, 0.28, 0.47)
        mesh(drum, m.dark, i*0.69, 0.777, 0, 0.49, 0.031, 0.49)
      }
    }
  }

  function shopSign() {
    part('sign', 0, 2.71, 0.476, 10.78, 1.146, 0.345, m.dark)
    face(m.fascia[address], 0, 0, 0.176, 10.76, 1.125)
    for (const dir of sides) {
      box(m.bronze, 0, dir*0.574, 0.02, 10.8, 0.035, 0.403)
    }
    for (const dx of [-4.8, -2.4, 0, 2.4, 4.8]) {
      if (dx === 2.4*(building-1)) continue
      box(m.zinc, dx, 0.539, 0.293, 0.035, 0.046, 0.616)
      box(m.dark, dx, 0.456, 0.549, 0.305, 0.147, 0.163).rotation.x = -0.5
      box(m.enamel, dx, 0.399, 0.527, 0.257, 0.041, 0.161).rotation.x = -0.5
    }
  }

  function bladeSign() {
    const hotel = building === 1
    const high = hotel ? 7.8 : 5.9
    const wide = hotel ? 1.51 : 1.31
    const thick = 0.363
    const offset = hotel ? 1.605 : 0.596+wide/2
    const x = hotel ? -4.83 : (building-1)*spec.facing*5.54
    part('sign', x, 1.42+high/2, offset, hotel ? wide : thick, high, hotel ? thick : wide)
    const panel = box(m.bronze, 0, 0, 0, wide, high, thick)
    panel.rotation.y = hotel ? 0 : turn
    for (const dir of sides) {
      const front = dir*(thick/2+0.002)
      face(m.blade[address], hotel ? 0 : front, 0, hotel ? front : 0, wide-0.041, high-0.04,
        hotel ? (dir < 0 ? Math.PI : 0) : dir*turn)
      const y = dir*(high/2-0.44)
      box(m.dark, 0, y, -offset/2, 0.13, 0.119, offset)
      box(m.dark, 0, y-0.317, -offset/2, 0.07, 0.074, offset).rotation.x = -0.45
    }
    if (hotel) {
      for (const dir of sides) {
        box(m.bronze, dir*0.741, 0, 0.19, 0.061, high, 0.09)
        for (let i = 0; i < 24; i++) {
          box(m.enamel, dir*0.741, i*0.32-3.68, 0.244, 0.044, 0.057, 0.035)
        }
      }
    }
  }

  function waterTank(x, z, small) {
    const d = small ? 1.15 : 1.56
    const height = small ? 1.47 : 2.02
    part('prop', x, height/2+0.39, z, d, height, d)
    mesh(drum, m.steel, 0, 0, 0, d, height, d)
    for (let i = -4; i <= 4; i++) {
      mesh(drum, m.steel, 0, i*height/8.17, 0, d+0.059, 0.057, d+0.059)
    }
    mesh(drum, m.zinc, 0, height/2+0.031, 0, d*0.51, 0.137, d*0.51)
    mesh(drum, m.steel, 0, height/2+0.115, 0, d*0.56, 0.034, d*0.56)
    for (const a of sides) {
      for (const b of sides) {
        box(m.dark, a*d*0.31, -height/2-0.196, b*d*0.31, 0.062, 0.392, 0.062)
      }
      box(m.dark, a*d*0.31, -height/2, 0, 0.082, 0.106, d*0.9)
    }
    mesh(tube, m.enamel, d*0.595, 0, 0, 0.08, height+0.27, 0.08)
    box(m.enamel, d*0.55, height*0.427, 0, 0.233, 0.08, 0.08)
  }

  function rooftop() {
    const dx = building === 2 ? 1.64 : -1.64
    const cladding = (building+Math.floor(address/3))%3 === 0 ? m.rust : m.tin
    for (let j = -1; j <= 1; j++) {
      part('metal', j*span, 0.198, 0, span-0.02, 0.38, 0.176, tile)
      box(m.concrete, 0, 0.192, 0, span, 0.046, 0.236)
      if (j === building-1 || j === 1) {
        for (let i=0;i<11;i++) {
          const x = (grow()-.5)*2.98
          mesh(tube, m.pot, x,.31,-.26,.38,.4,.38)
          for (let l=0; l<8; l++) {
            mesh(leaf, l%3 ? m.green : m.olive, x+.24*(grow()-.5),.62+grow()*.28,-.27,
              .26, grow()*.49+.48,.16).rotation.set(grow(),grow()*3,grow()*2-1)
          }
          if (i%2) vine(x,.38,.18,4+Math.floor(grow()*8))
        }
      }
    }
    for (const side of sides) {
      part('metal', dx+side*3.192, 1.074, -4.91, 0.123, 2.128, 5.39, cladding)
      part('metal', dx, 1.074, -4.91+side*2.66, 6.239, 2.128, 0.103, cladding)
      if (side === 1) {
        box(m.zinc, -1.82, -0.034, 0.072, 1.112, 2.02, 0.065)
        box(m.dark, -1.82, 0.36, 0.111, 0.87, 0.76, 0.035)
        for (let i = 0; i < 6; i++) box(m.zinc, -1.82, 0.063+i*0.115, 0.131, 0.87, 0.044, 0.04)
        box(m.dark, 1.019, 0.186, 0.074, 2.375, 0.95, 0.092)
        box(m.window[2], 1.019, 0.186, 0.12, 2.206, 0.8, 0.033)
      }
      part('metal', dx+side*1.745, 2.237, -4.91, 3.47, 0.139, 5.855)
      box(cladding, 0, 0, 0, 3.495, 0.107, 5.87).rotation.x = 0.027
      box(m.dark, 0, -0.146, 2.855, 3.47, 0.127, 0.081)
    }
    waterTank(dx > 0 ? -4.022 : 4.022, -1.601, false)
    if (building !== 0) waterTank(dx > 0 ? -3.91 : 4.11, -3.3, true)
    const mast = dx > 0 ? -1.54 : 1.54
    part('prop', mast, 1.915, -1.89, 0.062, 3.8, 0.062, m.zinc)
    box(m.zinc, 0, 1.631, 0, 1.64, 0.039, 0.042)
    for (let i = 0; i < 6; i++) {
      box(m.zinc, -0.619+i*0.236, 1.652, 0, 0.024, 0.026, 0.87-i*0.095)
    }
  }

  for (address = 0; address < contracts.length; address++) {
    spec = contracts[address]
    building = spec.bay
    tile = m.tile[spec.tile]
    const floors = spec.levels
    for (level = 0; level < floors; level++) {
      frame()
      for (let j = -1; j <= 1; j++) {
        rear(j)
        if (level) residentialBay(j)
        else storefront(j)
      }
      if (spec.row !== 1) {
        if (!level) shopSign()
        if (level === 1) bladeSign()
      } else if (building !== 1 && level === 1) {
        // Mount the middle row's signs on the exposed ends of the block.
        const side = building-1
        part('sign',side*5.79,1.22,-4.5,.3,1.08,8.35,m.dark)
        face(m.fascia[address],side*.154,0,0,8.32,1.06,side*turn)
      }
    }
    rooftop()
  }

  for (const item of parts) add(item)
}
