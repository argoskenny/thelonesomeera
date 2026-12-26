import * as T from 'three'
import { Surface, paint, rng, vec } from './bank-geometry.js'
import { buildSupports } from './track-supports.js'
import { frame } from './course.js'

// The aggregate uses the same physical scale on every road. Lane paint and
// scuff patterns have their own, longer periods, independent of the stone.
const finishes = {
  ion: ['#1f3856', '#3489bf', '#d9fcff', 0x40e6ff],
  orbital: ['#546581', '#d06525', '#fff1be', 0xff923f],
  cycle: ['#bb5548', '#eee9d9', '#f5eee0', 0xb4b8ac],
  pier: ['#696869', '#d45536', '#fff6e3', 0xf8ba55],
  race: ['#b04836', '#2a323a', '#fff8eb', 0x7eecff],
  stone: ['#86847e', '#544e48', '#fff2d9', 0xc6c0a4],
  offshore: ['#455668', '#187e9b', '#ebfaff', 0x73e1ff],
  ochre: ['#b0774b', '#6b422d', '#faf0dd', 0xddad71],
  forest: ['#555452', '#d8d7cd', '#f3cf62', 0xf5deaa]
}

const nightFinishes = {
  cycle: ['#505676', '#ff7284', '#fff8e7', 0x55dafa],
  race: ['#593956', '#197393', '#acf7ff', 0xf05697],
  pier: ['#414c61', '#fb9b39', '#fff5de', 0x94acff],
  offshore: ['#363f67', '#1783a7', '#ebfaff', 0x73e1ff],
  ochre: ['#744338', '#963921', '#ffebc5', 0xff8a35],
  stone: ['#44485e', '#2477a3', '#e6ffff', 0x48dbff],
  forest: ['#49444e', '#d8d7cd', '#f3cf62', 0xffba67]
}

function paving(night, sunset) {
  const loader = new T.TextureLoader()
  const pending = []
  const texture = name => {
    let map
    pending.push(new Promise((resolve, reject) => {
      map = loader.load(import.meta.env.BASE_URL + 'asphalt-' + name + '.jpg', resolve, undefined, reject)
    }))
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(2, 4)
    map.anisotropy = 4
    return map
  }
  const grain = texture('color'), normal = texture('normal'), rough = texture('roughness')
  const materials = {}
  for (const [kind, [base, trim, lines]] of Object.entries(night ? nightFinishes : finishes)) {
    const space = kind === 'ion' || kind === 'orbital'
    if (space && !sunset) continue
    const rand = rng(770 + kind.charCodeAt(0))
    const map = paint(512, 1024, (g, w, h) => {
      g.fillStyle = base
      g.fillRect(0, 0, w, h)
      const wash = g.createLinearGradient(0, 0, w, 0)
      for (let i = 0; i <= 80; i++) {
        const stripes = Math.sin(i * .156) ** 8
        const shadow = .047 * rand() + .044 * stripes + .46 * (Math.abs(i - 40) / 40) ** 14
        wash.addColorStop(i / 80, 'rgba(31,20,21,' + shadow + ')')
      }
      g.fillStyle = wash
      g.fillRect(0, 0, w, h)
      for (const mirror of [false, true]) {
        g.save()
        if (mirror) { g.translate(w, 0); g.scale(-1, 1) }
        const plain = kind === 'cycle' || kind === 'forest'
        g.fillStyle = trim
        g.fillRect(plain ? 20 : 0, 0, plain ? 8 : 32, h)
        if (!plain) {
          g.fillStyle = lines
          g.fillRect(32, 0, 6, h)
        }
        if (['race', 'offshore', 'pier'].includes(kind)) {
          for (let y = 0; y < h; y += kind === 'race' ? 128 : 256) {
            g.beginPath()
            g.moveTo(2, y + 45)
            g.lineTo(30, y + 22)
            g.lineTo(30, y + 48)
            g.lineTo(2, y + 71)
            g.fill()
          }
        }
        g.restore()
      }
      g.fillStyle = lines
      if (space) {
        // Titanium tiles, recessed fasteners and a pair of induction rails.
        for (let y = 0; y < h; y += 256) {
          g.fillStyle = '#0c1629'
          g.fillRect(0, y, w, 5)
          g.fillStyle = '#cbd9f566'
          g.fillRect(0, y + 5, w, 2)
          for (const x of [46, 139, 373, 466]) {
            g.fillStyle = '#111d36'
            g.fillRect(x - 1, y, 3, 256)
            for (const dy of [15, 245]) {
              g.beginPath()
              g.arc(x + (x > 256 ? -8 : 8), y + dy, 2.8, 0, Math.PI * 2)
              g.fill()
            }
          }
          g.fillStyle = lines
          for (const x of [0, 486]) {
            for (let j = 0; j < 5; j++) g.fillRect(x, y + 26 + j * 25, 26, 12)
          }
        }
      }
      if (kind === 'forest') {
        for (const x of [248, 259]) g.fillRect(x, 0, 5, h)
      } else if (kind === 'cycle' || kind === 'ochre' || kind === 'stone') {
        for (let i = 0; i < 3; i++) g.fillRect(253, i * h / 3, 6, kind === 'stone' ? 89 : 158)
      }
      for (let i = 0; i < 2200; i++) {
        g.fillStyle = rand() < .5 ? '#fff7da0d' : '#290f1011'
        g.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 42)
      }
      for (let i = 0; i < 3900; i++) {
        g.fillStyle = base + '70'
        g.fillRect(rand() * w, rand() * h, rand() * 3, 1 + rand() * 5)
      }
    }, true)
    map.anisotropy = 8
    if (space) {
      materials[kind] = new T.MeshStandardMaterial({ map, metalness: .46, roughness: .35,
        emissiveMap: map, emissive: 0x9ab9ec, emissiveIntensity: .3 })
      continue
    }
    const m = new T.MeshStandardMaterial({ map, roughnessMap: rough, roughness: night ? .69 : 1,
      normalMap: normal, normalScale: new T.Vector2(.54, .54) })
    m.userData.night = night
    m.customProgramCacheKey = () => night ? 'wet' : 'dry'
    m.onBeforeCompile = shader => {
      shader.uniforms.aggregate = { value: grain }
      shader.fragmentShader = 'uniform sampler2D aggregate;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `#include <map_fragment>
        float stone = texture2D(aggregate, vNormalMapUv).g;
        float mottling = texture2D(aggregate, vMapUv * vec2(.4, .8)).r;
        diffuseColor.rgb *= clamp(.08 + stone * 1.94 + mottling * .58, .31, 1.76);`)
      if (!night) return
      // Break up the long reflected strips and pools of light with the
      // aggregate and normal-map detail. UV distance follows the deck
      // through banked turns, so the glints never slide across the road.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float lateral=(vMapUv.x-.5)*2.;
        float s=vMapUv.y;
        float grain=(stone-.32)*.24 + (mottling-.32)*.16;
        float edge=abs(lateral)+grain;
        float pole=cos(3.14159*(s-.8));
        float band=pow(max(0.,.5+.5*pole),4.);
        float glint=pow(clamp(1.-abs(edge-.75)*3.,0.,1.),4.);
        float pool=pow(clamp(1.-abs(edge-.53),0.,1.),3.);
        vec3 tint=mix(vec3(.04,.45,.94),vec3(1.,.17,.22),smoothstep(-.9,.8,lateral));
        float wet=clamp(.66+grain*6.,.13,1.8);
        totalEmissiveRadiance+=wet*(tint*(.022+.135*glint)*(.65+.34*pole)
          +vec3(1.,.63,.29)*band*(.04+.109*pool))*smoothstep(.02,.65,abs(lateral));
        totalEmissiveRadiance+=.09*max(diffuseColor.rgb-.28,vec3(0.));`)
    }
    materials[kind] = m
  }
  return { materials, ready: Promise.all(pending), dispose: () => grain.dispose() }
}

function stencil() {
  const map = paint(512, 256, g => {
    for (const x of [128, 384]) {
      g.save()
      g.translate(x, 166)
      g.scale(.64, .68)
      g.lineWidth = 10
      g.lineCap = g.lineJoin = 'round'
      g.strokeStyle = g.fillStyle = '#eee9dc'
      for (const dx of [-63, 63]) {
        g.beginPath()
        g.arc(dx, 30, 36, 0, 2 * Math.PI)
        g.stroke()
      }
      g.stroke(new Path2D('M-63 30 L-23 -29 L13 30 Z L-23 -29 L45 -30 L13 30 L-30 -46 M-44 -46 h28 M63 30 L38 -55 H59'))
      g.fill(new Path2D('M-10 -94 v-66 l-45 26 v-20 l55 -55 l55 55 v20 l-45 -26 v66Z'))
      g.restore()
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, opacity: .91, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 })
}

// Generate indexed strips along the local road frame. Keep chunks small so
// elevated roads, undersides and guard rails can be culled together.
function extrude(frames, left, right, data, tint, startV = 0, length = 0) {
  const color = new T.Color(tint)
  const normal = vec(), point = vec()
  for (let i = 0; i < frames.length; i++) {
    const a = frames[i]
    normal.copy(a.up).multiplyScalar(right[0] - left[0]).addScaledVector(a.right, left[1] - right[1]).normalize()
    const idx = data.positions.length / 3
    for (const [x, h, u] of [left, right]) {
      // On a widening junction, move the shoulder but keep painted lines
      // at their original widths. Only the unmarked pavement stretches.
      const lateral = a.extra && Math.abs(x) > 2 ? x + Math.sign(x) * a.extra : x
      point.copy(a.p).addScaledVector(a.right, lateral).addScaledVector(a.up, h)
      data.vertex(point, normal, color, u || 0, (startV + i * length / (frames.length - 1)) / 18)
    }
    if (i) data.faces.push(idx - 2, idx - 1, idx, idx, idx - 1, idx + 1)
  }
}

// Keep the Y junction in its own mesh chunk. Its two tyre paths mirror
// each other here, so one strip between the outside curbs covers both lanes.
function junctionDeck(frames, centerX, side) {
  return frames.map(f => {
    const curb = f.p.clone().addScaledVector(f.right, side * 4.5)
    return {
      p: vec(centerX, curb.y, curb.z),
      up: f.up,
      right: vec(1, 0, 0),
      extra: Math.abs(curb.x - centerX) - 4.5
    }
  })
}

const standardProfile = [-4.5, 4.5]
// A single diagonal across a twisting deck can rise above the wheels. Keep
// the triangulation close to the moving road frame through inverted turns.
const twistProfile = Array.from({ length: 13 }, (_, i) => (i - 6) * .75)
const junctionProfile = [-4.5, -3.5, -.32, .32, 3.5, 4.5]

function* spans(path, first) {
  const { size, join } = path
  if (join) yield [0, join, true]
  const end = size - join
  for (let a = first ? -35 : join; a < end; a += 112) {
    yield [a, Math.min(end, a + 112), false]
  }
  if (join) yield [end, size, true]
}

function median(walls, center, direction) {
  const { x, y, z } = center
  walls.block(x, y - .16, z, 1.4, .42, .46, 0x666865)
  walls.block(x, y + .32, z, .71, .65, .54, 0x393e42)
  for (let i = 0; i < 5; i++) {
    walls.block(x, y + .3 + i * .19, z, .6, .19, .58, i % 2 ? 0x2f3032 : 0xffb31f)
  }
  walls.block(x, y + 1.13, z + direction * .302, .48, .11, .036, 0xfff5d2)
}

export function createTrack(scene, course) {
  const { materials, ready, dispose } = paving(course.stage === 'night', course.stage === 'sunset')
  const chunks = buildRoadMeshes(scene, course.sections, materials, stencil())
  const finish = materials[course.sections.at(-1).surface]
  const maps = [finish.map, finish.normalMap, finish.roughnessMap].filter(Boolean)
  const markers = chunks.flatMap(({ group }) => group.children.filter(m => m.userData.runout))
  let scrolling = false
  const update = (p, scroll = 0) => {
    for (const { group, center } of chunks) group.visible = center.distanceToSquared(p) < 790 ** 2
    if (scroll || scrolling) {
      // Road paint repeats every 18 m, wet reflections every two tiles.
      for (const map of maps) map.offset.y = (scroll % 36) / 18 * map.repeat.y
      for (const mark of markers) {
        const { z, length, distance } = mark.userData.runout
        mark.position.z = z + scroll - length * Math.ceil((scroll - distance) / length)
      }
      scrolling = scroll > 0
    }
  }
  update.ready = ready
  update.dispose = dispose
  return update
}

export function buildRoadMeshes(scene, sections, materials, roadMark) {
  const stamp = new T.PlaneGeometry(9, 6.6).rotateX(-Math.PI / 2)
  const structure = new T.MeshStandardMaterial({ vertexColors: true, roughness: .65,
    side: T.DoubleSide, metalness: .3 })
  const beam = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const chunks = []
  for (const s of sections) {
    const space = s.surface === 'ion' || s.surface === 'orbital'
    if (!space) buildSupports(scene, s, chunks, structure)
    if (s.kind === 'gap' || s.kind === 'tube') continue
    const surface = materials[s.surface]
    for (const path of [s.main, s.alt]) {
      if (!path) continue
      const outer = s.alt && (path === s.alt ? s.side : -s.side)
      for (const [a, b, shared] of spans(path, !s.start)) {
        const n = Math.ceil((b - a) / (s.kind === 'straight' ? 8 : 1.45))
        const frames = Array.from({ length: n + 1 }, (_, i) => path.sample(a + (b - a) * i / n, frame()))
        const top = new Surface(), walls = new Surface(), edge = new Surface()
        const group = new T.Group()
        if (s.surface === 'cycle' && s.kind === 'straight') {
          for (let distance = 29; distance < path.size - 10; distance += 94) {
            if (distance < a || distance >= b) continue
            const mark = new T.Mesh(stamp, roadMark)
            mark.receiveShadow = true
            mark.position.copy(path.sample(distance, frame()).p)
            mark.position.y += .009
            if (s === sections.at(-1)) {
              mark.userData.runout = { z: mark.position.z, length: path.size, distance }
            }
            group.add(mark)
          }
        }
        const elevated = s.kind !== 'straight' || frames[0].p.y > 1
        const palette = surface?.userData.night ? nightFinishes : finishes
        const accent = path === s.alt ? 0xe2ff53 : palette[s.surface][3]
        if (!shared || path === s.main) {
          const deck = shared ? junctionDeck(frames, s.main.end.x, outer) : frames
          const twisted = s.kind === 'roll' || s.kind === 'spiral' || s.kind === 'loop'
          const profile = shared ? junctionProfile : twisted ? twistProfile : standardProfile
          for (let i = 1; i < profile.length; i++) {
            const l = profile[i - 1], r = profile[i]
            extrude(deck, [l, 0, .5 + l / 9], [r, 0, .5 + r / 9], top, 0xffffff, s.start + a, b - a)
          }
          if (elevated) {
            extrude(deck, [4.5, -.37], [-4.5, -.37], walls, 0x414e58)
            extrude(deck, [3.8, -.39], [-3.8, -.39], walls, 0x9eaeb9)
          }
          if (shared) {
            const tip = a === 0 ? deck[n] : deck[0]
            median(walls, tip.p, a === 0 ? 1 : -1)
          }
        }
        for (const side of [-1, 1]) {
          function rail(x1, y1, x2, y2, color, mesh = walls) {
            extrude(frames, [x1 * side, y1], [x2 * side, y2], mesh, color)
          }
          if (shared && side !== outer) continue
          rail(4.5, 0, 4.8, .05, 0xb7ada0)
          rail(4.8, .05, 4.8, -.4, 0xbec5ce)
          if (surface?.userData.night || space || s.guideLights) {
            const led = new T.Color(s.guideLights ?? accent).multiplyScalar(2.25)
            if (space) rail(2.34, .014, 2.41, .014, led, edge)
            rail(4.488, .012, 4.575, .047, led, edge)
            if (elevated) rail(4.625, .75, 4.625, .793, led, edge)
          }
          if (!elevated) continue
          rail(4.82, -.16, 4.82, -.27, accent, edge)
          rail(4.55, .02, 4.55, .23, 0x414957)
          rail(4.55, .23, 4.81, .24, 0xc1d3d8)
          rail(4.81, .24, 4.81, .05, 0x536676)
          rail(4.535, .135, 4.535, .211, accent, edge)
          for (const h of [.51, .74]) {
            rail(4.63, h, 4.63, h + .077, 0x768b9b)
            rail(4.63, h + .077, 4.73, h + .077, 0xe5f1ef)
          }
          for (let t = a; t < b; t += 4) {
            const f = path.sample(t, frame())
            const base = f.p.clone().addScaledVector(f.right, 4.7 * side)
            walls.tube([base, base.clone().addScaledVector(f.up, .795)], .069, 0x8496a4)
            if ((t - a) % 12 === 0) {
              edge.tube([base.clone().addScaledVector(f.up, .64), base.clone().addScaledVector(f.up, .78)], .096, 0xfff0a7)
            }
          }
        }
        // Bring supports down to the floodplain, but keep the inside of the
        // loops and the return crossing of the helix clear.
        if (elevated && !space && s.structure !== 'levee' && !['loop', 'lip', 'wall', 'roll', 'dive', 'pontoon'].includes(s.kind)) {
          for (let t = a + 18; t < b; t += 37) {
            const f = path.sample(t, frame())
            if (f.p.y < 2 || f.up.y < .69 || t < (s.freeStart ?? 0) || path.size - t < (s.freeEnd ?? 0)) continue
            if (shared && path === s.alt) continue
            if (shared) {
              f.p.x = s.main.end.x
              f.right.set(1, 0, 0)
              f.f.set(0, 0, -1)
            }
            // Finish the vertical shaft below the lowest edge of its bearing.
            // A flat cylinder top would otherwise break through banked turns.
            const bearing = f.p.clone().addScaledVector(f.up, -1.35)
            const bottom = bearing.clone().setY(-2)
            walls.tube([bottom, bearing], [1.37, 1.04], 0xa9a8a2, 12)
            const cap = (x, y, z) => f.p.clone().addScaledVector(f.right, x)
              .addScaledVector(f.up, y).addScaledVector(f.f, z)
            for (const sign of [-1, 1]) {
              const a = cap(-3.85, -.4, sign), b = cap(3.85, -.4, sign)
              const c = cap(1.3, -1.85, sign), d = cap(-1.3, -1.85, sign)
              walls.quad(a, b, c, d, 0x9c9a91)
              walls.quad(cap(sign * 3.85, -.4, -1), cap(sign * 3.85, -.4, 1),
                cap(sign * 1.3, -1.85, 1), cap(sign * 1.3, -1.85, -1), 0x898c90)
            }
          }
        }
        for (const [data, mat] of [[top, surface], [walls, structure], [edge, beam]]) {
          if (!data.faces.length) continue
          const mesh = new T.Mesh(data.geometry(), mat)
          mesh.receiveShadow = mat !== beam
          mesh.castShadow = elevated && mat === structure
          group.add(mesh)
        }
        const center = frames[n >> 1].p
        chunks.push({ group, center })
        scene.add(group)
      }
    }
  }
  return chunks
}
