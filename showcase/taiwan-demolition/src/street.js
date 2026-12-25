import { fencePaint, siteFence } from './fence.js'
import { relief } from './finishes.js'
import { overheadLines } from './cables.js'
import { neighbor, facadeMaterial, stall } from './neighborhood.js'

// Distant skyline and street furniture. All measurements are in metres.
// The local plates come from the Rongan, Trash Dash and Hell Rider Taipei showcases.
// The scooter is the site's NIGHTFALL mobile mesh of the owner's Blender model.
import * as T from 'three'
import { barricade, cover, crossingSignal, planter, streetSign, trafficCone } from './furniture.js'
import { arcades, contracts, limits, lanes, yard, gateWidth, shops as shopPositions, returnLane, parking, plants, posts, powerGrid, stands, trees } from './street-layout.js'
import { camphor, fixture, scooters } from './roadside.js'

const pi = Math.PI
const up = new T.Vector3(0, 1, 0)
const cube = new T.BoxGeometry()
const face = new T.PlaneGeometry()
const tube = new T.CylinderGeometry(.5, .5, 1, 8)
const wire = new T.CylinderGeometry(.5, .5, 1, 4, 1, true)
const drum = new T.CylinderGeometry(.5, .5, 1, 20)
const full = [0, 0, 1, 1]

function tile(index, cols, rows) {
  const col = index % cols, row = Math.floor(index / cols)
  return [(col + .01) / cols, 1 - (row + .99) / rows, (col + .99) / cols, 1 - (row + .01) / rows]
}

function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function shopSigns(rand) {
  const names = [
    '永和豆漿', '春美髮廊', '機車修理', '阿婆麵線', '新興水電', '藥燉排骨', '東昇銀樓', '古早味冰',
    '便利洗衣', '順興香舖', '瑞安中藥', '你家便利商店', '自助餐', '鎖印店', '車衣修改', '青草茶',
  ]
  const palettes = [
    ['#e9c048', '#982a15'], ['#135544', '#ffe7b8'], ['#184877', '#f7f2d0'], ['#a02516', '#fce29a'],
    ['#f5e9cb', '#152e48'], ['#652523', '#eeb34e'], ['#bf342b', '#ffeada'], ['#c3e5da', '#285686'],
  ]
  return canvasMap(1024, 2048, (c, w, h) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    names.forEach((name, i) => {
      const mart = name === '你家便利商店'
      const [bg, ink] = mart ? ['#f5f8f4', '#075f32'] : palettes[i % 8]
      c.save()
      c.translate((i % 8) * 128, Math.floor(i / 8) * 512)
      c.fillStyle = bg
      c.fillRect(0, 0, 128, 512)
      c.strokeStyle = ink
      c.lineWidth = 3
      c.strokeRect(7, 8, 114, 496)
      c.fillStyle = ink
      c.font = mart ? '900 78px "PingFang TC","Noto Sans TC",sans-serif' : '900 104px "Songti TC","Noto Serif TC",serif'
      Array.from(name).forEach((s, n) => c.fillText(s, 64, 21 + (n + .5) * 476 / name.length))
      c.restore()
    })
    const horizontal = ['榕樹下　檳榔', '美而香　早餐店', '道路施工　禁止通行', '民安街　３０巷',
      '林家　蚵仔煎', '南門　豆花', '脆皮　雞蛋糕', '清涼　青草茶']
    horizontal.forEach((name, i) => {
      const [bg, ink] = [palettes[1], palettes[0], ['#eb601d', '#241e1a'], palettes[1],
        palettes[3], palettes[2], palettes[0], palettes[1]][i]
      const y = 1024 + i * 128
      c.fillStyle = bg
      c.fillRect(0, y, 1024, 128)
      c.strokeStyle = ink
      c.strokeRect(8, y + 7, 1008, 114)
      c.font = '900 95px "PingFang TC","Noto Sans TC",sans-serif'
      c.fillStyle = ink
      c.fillText(name, 512, y + 67, 970)
    })
    for (let n = 0; n < 28000; n++) {
      c.fillStyle = n % 2 ? '#24190836' : '#ffe6b830'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 4)
    }
  })
}

// Store markings, resurfacing patches, tar seams and tyre paths in one linear-scale road atlas.
// It uses the same material as the road so the aggregate shows through paint at grazing angles.
function roadway(scene, asphalt, rand) {
  function threshold(c,x,z,angle) {
    c.save()
    c.translate(x,z)
    c.rotate(angle)
    c.fillStyle = '#f4b713e6'
    for (const side of [-1,1]) {
      c.fillRect(-gateWidth/2,side*1.37,gateWidth,.13)
      c.fillRect(side*gateWidth/2,-1.37,.14,2.87)
    }
    c.transform(1,0,-.64,1,0,0)
    for (let i=-3; i<=3; i++) c.fillRect(i*.94,-1.35,.25,2.73)
    c.restore()
  }
  const paint = canvasMap(4096, 1024, (c, w, h) => {
    c.scale(w / 216, h / 18)
    c.translate(108, 0)
    c.fillStyle = '#00000015'
    for (let n = 0; n < 84; n++) {
      c.fillRect(-108 + rand() * 208, rand() * 16, 1 + rand() * 4, .5 + rand() * 1.6)
    }
    for (const z of [2.3, 15.7, 4.6, 6.3, 11.7, 13.4]) {
      for (let n = 0; n < 102; n++) {
        const y = z + (rand() - .5) * .48
        c.fillStyle = '#251c1508'
        c.fillRect(-125 + rand() * 234, y, rand() * 22 + 6, rand() * .26)
      }
    }
    for (const z of [2.04, 15.91]) {
      c.fillStyle = '#b62d1de0'
      c.fillRect(-108, z, 216, .13)
    }
    c.fillStyle = '#e3a82bd4'
    for (const z of [8.81, 9.06]) {
      const end = returnLane-2
      c.fillRect(-end,z,2*end,.11)
      for (const s of [-1,1]) c.fillRect((returnLane+2)*s,z,(89-returnLane-2)*s,.11)
    }
    c.fillStyle = '#eee7d3bf'
    for (const x of [-91,-returnLane,returnLane,91]) {
      for (let z = 2.6; z < 15.5; z += .77) c.fillRect(x-1.4, z, 2.8, .42)
    }
    for (const z of [3.6, 14.4]) {
      for (let x = -54; x < 54; x += 5) c.fillRect(x, z, 2.45, .1)
    }
    for (const s of [-1, 1]) {
      c.save()
      c.translate(15 * s, 9 - 3 * s)
      c.rotate(s * pi / 2)
      c.scale(1, 1.6)
      c.font = '900 1.7px "PingFang TC",sans-serif'
      c.textAlign = 'center'
      c.fillText('慢', 0, .61)
      c.restore()
    }
    for (let n = 0; n < 288; n++) {
      let x = -108 + rand() * 216, y = 1.8 + rand() * 14
      c.strokeStyle = '#191a1780'
      c.beginPath()
      c.moveTo(x, y)
      const dx = rand() * .16 - .08, dy = rand() * .12 - .06
      for (let j = 0; j < 16; j++) c.lineTo(x += dx + (rand() - .5) * .18, y += dy + (rand() - .5) * .18)
      c.lineWidth = .01 + rand() * .024
      c.stroke()
    }
    for (const x of lanes.x) threshold(c,x,yard.south,0)
    for (const edge of [yard.west,yard.east]) {
      c.fillStyle = '#e4bb3cba'
      c.fillRect(edge-.08,0,.16,yard.south)
      for (const z of lanes.z) if (z>=0) threshold(c,edge,z,pi/2)
    }
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000000b0'
    for (let n = 0; n < 105000; n++) c.fillRect(rand() * 216 - 108, rand() * 18, rand() * .09, rand() * .04)
  })
  paint.wrapS = T.RepeatWrapping
  // Street paint shares the asphalt relief. Keep the side roads narrow,
  // and interrupt their markings wherever an intersecting lane opens.
  const district = canvasMap(4096,2048,(c,w,h) => {
    c.scale(w/216,h/160)
    c.translate(108,104)
    const sideRoads = [-91,-returnLane,returnLane,91]
    for (const [mid,half] of [[-83.45,5.58],[-62.1,5.8],[40.85,5.58]]) {
      for (const sign of [-1,1]) {
        c.fillStyle = '#ae312cc2'
        c.fillRect(-100,mid+sign*(half-.15),200,.13)
        c.fillStyle = '#f2ebd5b0'
        for (let x=-87; x<88; x+=3.1) {
          if (sideRoads.some(cross => Math.abs(x-cross)<6)) continue
          c.fillRect(x,mid+sign*3.6,2.2,.11)
          if (sign===1) c.fillRect(x,mid+3.6,.115,1.87)
        }
        c.fillStyle = '#dfa31ed9'
        for (let x=-99; x<99; x+=2) {
          if (!sideRoads.some(cross => Math.abs(x-cross)<4)) c.fillRect(x,mid+sign*.15,2.01,.12)
        }
      }
      c.fillStyle = '#f4edd6b8'
      for (const cross of sideRoads) {
        for (let z=mid-4.9; z<mid+5; z+=.8) c.fillRect(cross-1.45,z,2.9,.43)
        c.fillRect(cross-2.35,mid,.29,5.13)
        c.fillRect(cross+2.1,mid-5.15,.29,5.13)
      }
      for (let x=-75; x<=75; x+=30) {
        c.save()
        c.translate(x,mid-1.97)
        c.rotate(Math.PI/2)
        c.scale(1,1.5)
        c.font = '900 1.68px "PingFang TC",sans-serif'
        c.textAlign = 'center'
        c.fillText('慢',0,.56)
        c.restore()
      }
    }
    // Keep the yard clear except for gate thresholds.
    c.clearRect(yard.west, yard.north, yard.east-yard.west, -yard.north)
    // Kerb and dashed edge of the bypass between the south gate and shops.
    c.fillStyle = '#ae312cc2'
    c.fillRect(-56,23.25,112,.13)
    c.fillStyle = '#f2ebd5b0'
    for (let x=-55; x<55; x+=4) c.fillRect(x,21.9,2.4,.12)
    for (const x of lanes.x) threshold(c,x,yard.north,0)
    for (const edge of [yard.west,yard.east]) {
      c.fillStyle = '#e4bb3cba'
      c.fillRect(edge-.08,yard.north,.16,-yard.north)
      for (const z of lanes.z) if (z<0) threshold(c,edge,z,pi/2)
    }
    for (const x of sideRoads) {
      for (let z=-78; z<36; z+=3.2) {
        if (Math.abs(z+62)<8 || Math.abs(z-9)<9) continue
        c.fillStyle = '#d39d22db'
        c.fillRect(x,z,.16,1.93)
      }
    }
  })
  const mat = new T.MeshStandardMaterial({ map: asphalt, roughness: .84 })
  mat.onBeforeCompile = shader => {
    shader.uniforms.roadPaint = { value: paint }
    shader.uniforms.district = { value: district }
    shader.fragmentShader = 'uniform sampler2D roadPaint, district;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
      vec2 p = vMapUv;
      vec3 grit = texture2D(map, p * .22).rgb;
      float detail = texture2D(map, vec2(-p.y, p.x) * .84).r;
      vec4 paint = texture2D(roadPaint, vec2((p.x+72.)/216., 1. + p.y / 18.));
      if (p.y < -18. || p.y > 0.) {
        paint = texture2D(district, vec2((p.x+72.)/216.,(56.+p.y)/160.));
      }
      float dust = smoothstep(5., 7., abs(9. + p.y));
      float tar = texture2D(map, vec2(p.x*.056, p.y*.21)).r;
      float height = detail*.006 + grit.r*.004 + paint.a*.001;
      vec3 surface = grit * (.52 + detail * 2.5 + tar*2.) + vec3(.011 + dust * .023);
      diffuseColor.rgb *= mix(surface, paint.rgb * (.5 + 2.8 * detail), paint.a);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n'+relief+'roughnessFactor=clamp(.56+tar*2.1,.5,.89);')
  }
  const g = new T.PlaneGeometry(760, 720).rotateX(-pi / 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i) + 36, -p.getZ(i))
  const ground = new T.Mesh(g, mat)
  ground.name = '民安街'
  ground.receiveShadow = true
  scene.add(ground)
}

// Transform indexed prototypes directly into one buffer per material, including bolts, pipes,
// tanks and sign brackets. None of this geometry needs a matrix update during demolition.
function streetBatch(scene) {
  const buffers = new Map()
  const v = new T.Vector3(), n = new T.Vector3(), tint = new T.Color()
  const unit = new T.Quaternion(), q = new T.Quaternion(), e = new T.Euler()
  const add = (geo, mat, color, x, y, z, w, h, d, rot = 0, rect = full) => {
    if (!buffers.has(mat)) buffers.set(mat, { pos: [], normal: [], uv: [], rgb: [], index: [] })
    const { pos, normal, uv, rgb, index } = buffers.get(mat)
    const start = pos.length / 3
    const a = geo.attributes
    const r = !rot ? unit : rot.isQuaternion ? rot : Array.isArray(rot)
      ? q.setFromEuler(e.set(...rot, 'YXZ')) : q.setFromAxisAngle(up, rot)
    tint.set(color)
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i)
      v.set(v.x * w, v.y * h, v.z * d).applyQuaternion(r)
      n.fromBufferAttribute(a.normal, i)
      n.set(n.x / w, n.y / h, n.z / d).normalize().applyQuaternion(r)
      pos.push(x + v.x, y + v.y, z + v.z)
      normal.push(n.x, n.y, n.z)
      uv.push(rect[0] + a.uv.getX(i) * (rect[2] - rect[0]), rect[1] + a.uv.getY(i) * (rect[3] - rect[1]))
      rgb.push(tint.r, tint.g, tint.b)
    }
    for (const i of geo.index.array) index.push(i + start)
  }
  const finish = () => {
    for (const [mat, b] of buffers) {
      const geo = new T.BufferGeometry()
      geo.setIndex(b.index)
      for (const [attr, data, size] of [['position', b.pos, 3], ['normal', b.normal, 3], ['uv', b.uv, 2], ['color', b.rgb, 3]]) {
        geo.setAttribute(attr, new T.Float32BufferAttribute(data, size))
      }
      const mesh = new T.Mesh(geo, mat)
      mesh.name = mat.name
      mesh.receiveShadow = !mat.transparent
      mesh.castShadow = !mat.transparent && !mat.userData.flat
      scene.add(mesh)
    }
    buffers.clear()
  }
  return { add, finish }
}

// Continuous, overlapping city blocks beyond the last playable street.
// Setbacks and the second, taller course keep the horizon covered even
// through gaps left by demolishing multiple adjoining shop houses.
function skyline({box,panel,homes,steel,drum,add,paint,rand,pick,ids}) {
  for (const side of [-1,1]) {
    for (const cross of [false,true]) {
      const yaw = cross ? -side*pi/2 : side>0 ? pi : 0
      const point = (u,d) => cross ? [side*d,u] : [u,side*d]
      function solid(u,y,d,w,h,b,color,mat) {
        const [x,z] = point(u,d)
        box(x,y,z,cross ? b : w,h,cross ? w : b,color,mat)
      }
      for (let layer=0; layer<2; layer++) {
        const span = layer ? 15 : 10.5
        const n = Math.ceil((cross ? 118 : 132)/span)
        for (let i=-n; i<=n; i++) {
          const u = i*span
          const depth = (cross ? 119 : side<0 ? 111 : 70)+layer*25+rand()*6
          const levels = layer ? 3+Math.floor(rand()**1.5*6) : 2+Math.floor(rand()*3)
          const height = levels*8.8
          const facade = tile(pick(ids),4,2)
          const skin = pick(paint)
          solid(u,height/2,depth+6,span+.2,height,12,skin)
          for (let k=0; k<levels; k++) {
            const [x,z] = point(u,depth-.02)
            panel(homes,x,4.4+k*8.8,z,span-.25,8.76,yaw,facade,layer ? 0xb8baba : 0xd5cdbd)
            // Exposed returns are visible when looking diagonally down an avenue.
            for (const end of [-1,1]) {
              const [sx,sz] = point(u+end*(span*.5+.12),depth+6)
              panel(homes,sx,4.4+k*8.8,sz,11.93,8.73,cross ? (end>0 ? 0 : pi) : end*pi/2,facade,0xbfb8ad)
            }
            solid(u,k*8.8+.08,depth-.24,span,.18,.56,skin)
          }
          solid(u,height+.17,depth+5.5,span+.34,.34,12,0x777268)
          solid(u+span*.13,height+1.6,depth+5.3,span*.46,2.91,6.25,pick(paint))
          if (i%3) {
            const [x,z] = point(u-span*.27,depth+2.5)
            add(drum,steel,0xb4b4aa,x,height+1.6,z,1.9,2.6,1.9)
          } else {
            solid(u,height+4.85,depth+4,.13,6.15,.13,0x484b4b,steel)
            solid(u,height+7.4,depth+4,2.66,.095,.1,0x484b4b,steel)
          }
        }
      }
    }
  }
  // A raised commuter line passes behind the northern arcade.
  for (const h of [10.2,11.4]) box(0,h,-104.4,253,1.06,8.8,h>11 ? 0x938e80 : 0x686059)
  for (let i=-11; i<=11; i++) {
    box(i*11,5,-104.4,1.9,10,2.1,0x918675)
    box(i*11,9.3,-104.4,3.1,1.44,7.88,0x6b665d)
    box(i*11,13,-100.1,.115,2.67,.13,0x525553,steel)
  }
  for (const h of [12.55,13.3,14.1]) box(0,h,-100.1,249,.095,.11,0x505451,steel)
}

export function createStreet(scene, register) {
  const obstacles = []
  const { add: fixed, finish } = streetBatch(scene)
  let owner
  const finishes = new Map()
  function add(geo, mat, color, x, y, z, w, h, d, rot, rect) {
    if (!owner) return fixed(geo,mat,color,x,y,z,w,h,d,rot,rect)
    if (!finishes.has(mat)) {
      const finish = mat.clone()
      finish.vertexColors = false
      finishes.set(mat,finish)
    }
    const mesh = new T.Mesh(geo,finishes.get(mat))
    mesh.position.set(x-owner.x,y-owner.y,z-owner.z)
    mesh.scale.set(w,h,d)
    mesh.userData.tint = color
    if (rot?.isQuaternion) mesh.quaternion.copy(rot)
    owner.model.add(mesh)
  }
  const loader = new T.TextureLoader().setPath('./street/')
  let seed = 781
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const pick = values => values[Math.floor(rand() * values.length)]
  const texture = name => {
    const map = loader.load(name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  function surface(name, map = null, options = {}) {
    return new T.MeshStandardMaterial({ name, map, roughness: .85, vertexColors: true, ...options })
  }
  const asphalt = texture('asphalt')
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  roadway(scene, asphalt, rand)
  const stucco = surface('水泥與老磚')
  const steel = surface('舊鐵件', null, { roughness: .44, metalness: .53 })
  const homes = surface('老公寓', texture('../architecture/facades'))
  const shops = [surface('店面', texture('shops')), surface('街坊', texture('shops2'))]
  const sign = surface('街招', shopSigns(rand))
  const iron = surface('人孔與排水溝', texture('road-iron'), { alphaTest: .6, metalness: .16 })
  iron.userData.flat = true
  const stripe = surface('電桿防撞標誌', canvasMap(128, 256, c => {
    c.fillStyle = '#201d15'
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#db9e1a'
    for (let y = -64; y < 320; y += 64) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(128, y - 64)
      c.lineTo(128, y - 32)
      c.lineTo(0, y + 32)
      c.fill()
    }
  }))
  // A small repeated mineral grain breaks up the large concrete side walls without a second
  // full-resolution wall texture. Use geometric normals to select the projection plane.
  stucco.onBeforeCompile = shader => {
    shader.uniforms.grain = { value: asphalt }
    shader.vertexShader = 'varying vec2 wallUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
      wallUv = abs(normal.y) > .65 ? position.xz : abs(normal.x) > .65 ? position.zy : position.xy;`)
    shader.fragmentShader = 'varying vec2 wallUv; uniform sampler2D grain;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float grain1 = texture2D(grain, wallUv * .22).r;
      float grain2 = texture2D(grain, wallUv * vec2(.52, .062)).r;
      diffuseColor.rgb *= clamp(.48 + grain1 * 2.6 + grain2 * 3.3, .45, 1.45);`)
  }
  const paint = [0x9e998a, 0xac9e92, 0xbdaea1, 0xd2c9af, 0xa4b3ac, 0xafa99f, 0x8a7f72]
  const white = 0xffffff
  const box = (x, y, z, w, h, d, color, mat = stucco, rot = 0) => add(cube, mat, color, x, y, z, w, h, d, rot)
  const panel = (mat, x, y, z, w, h, yaw, rect, color = white) => add(face, mat, color, x, y, z, w, h, 1, yaw, rect)
  const horizontal = i => [.005, (7 - i) / 16 + .002, .995, (8 - i) / 16 - .002]
  const direction = new T.Vector3(), rotation = new T.Quaternion()
  function pipe(a, b, diameter, color, geometry = wire) {
    direction.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const length = direction.length()
    rotation.setFromUnitVectors(up, direction.normalize())
    add(geometry, steel, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      diameter, length + diameter * .15, diameter, rotation)
  }
  const lines = overheadLines(scene)
  function cables(a, b, sag, diameter, count = 12) {
    if (count === 12) {
      lines.add(a,b,sag,diameter)
      return
    }
    let prev = a
    for (let i = 1; i <= count; i++) {
      const t = i / count
      const p = a.map((value, k) => value * (1 - t) + b[k] * t)
      p[1] -= 4 * sag * t * (1 - t)
      pipe(prev, p, diameter, 0x171918)
      prev = p
    }
  }
  const block = {
    face, wall: facadeMaterial(stucco), steel: facadeMaterial(steel),
    homes: facadeMaterial(homes), sign: facadeMaterial(sign)
  }
  const shopMaterials = shops.map(facadeMaterial)
  let address = contracts.length
  function building(x, front, side, w, storeys, id, shop, outer=false, cross=false) {
    block.photo = shopMaterials[Number(shop >= 6)]
    const labels = [15, 11, 2, 3, 12, 14, 7, 8, 1, 5, 10, 9]
    neighbor(register, block, {
      building: address++, x, front, side, w, storeys, outer, cross,
      shell: pick(paint), house: tile(id, 4, 2), shop: tile(shop % 6, 2, 3),
      board: tile(labels[shop], 8, 4)
    })
  }

  // A broken cornice line along both sides of the road and the back alley.
  const ids = [2, 7, 1, 5, 3, 0, 4, 6]
  const shopsByBlock = [7, 0, 3, 9, 5, 10, 6, 2, 11, 4, 8, 1]
  let next = 0
  const nextShop = () => shopsByBlock[next++ % shopsByBlock.length]
  for (const s of [-1,1]) {
    for (const [i,x] of shopPositions.entries()) {
      building(s*x,-1.33,1,7.39,pick([3,4,4,5]),pick(ids),shopsByBlock[i+(s>0 ? shopPositions.length : 0)])
    }
    // Occupied houses across the perimeter road face the site. Their
    // rear walls leave a second passage along the outer shop rows.
    for (let n=0; n<5; n++) {
      building(-4.5-10*n,-s*50,s,9.99,pick([3,4,5]),pick(ids),nextShop(),false,true)
    }
    for (const z of [-21.33,-41.33]) {
      for (const x of shopPositions) building(s*x,z,1,7.39,pick([3,4,5]),pick(ids),nextShop())
    }
    for (const x of [...arcades].sort((a,b) => a-b)) {
      building(x,s>0 ? -68.8 : 25.85,s,7.39,pick([2,3,4,4,5]),pick(ids),nextShop())
    }
    // The last row on each side can be hit, charged and collapsed like
    // the rest of the neighbourhood. The skyline starts beyond tool reach.
    for (let n=-10; n<=10; n++) {
      building(n*9.4,s>0 ? -91.75 : 49.75,s,9.39,pick([2,2,3,4,5]),pick(ids),nextShop(),true)
    }
    for (let n=-9; n<=5; n++) {
      building(n*10.04,-s*100,s,10.03,pick([3,4,5]),pick(ids),nextShop(),true,true)
    }
  }

  skyline({box,panel,homes,steel,drum,add,paint,rand,pick,ids})

  // Curb blocks, storm drains, concrete utility covers and inspection chambers.
  const lid = facadeMaterial(iron)
  lid.side = T.DoubleSide
  function drain(x,y,z,w,d,index,tint=white) {
    // A recessed frame remains in the pavement when its lid is pried off.
    const shape = index===1 ? drum : cube
    fixed(shape,steel,0x49433c,x,y-.008,z,w,.018,d)
    fixed(shape,steel,0x191818,x,y-.006,z,w*.86,.018,d*.86)
    register(cover(x,y,z,w,d,lid,tile(index,2,2),tint,index===1))
  }
  for (let k = -1; k <= 1; k += 2) {
    // The outer streets have their own kerbs, rain grates and utility covers.
    const lane = k > 0 ? 40.85 : -83.45
    for (const side of [-1,1]) {
      const edge = lane+side*5.63
      box(0,-.02,edge+side*1.47,198,.13,2.94,0x918b80)
      for (let i=-49; i<=49; i++) {
        box(i*2,.014,edge,1.986,.082,.23,pick([0xada593,0x9e998c,0xaaa395]))
        if (i%5===0) drain(i*2+.47,.006,edge-side*.34,.57,.43,3,0xafa794)
      }
    }
    const z = 9 + k * 7.13
    if (k<0) box(0,-.022,z-2.43,198,.14,4.74,0x8b8578)
    else {
      box(0,-.022,25.06,198,.14,3.4,0x8b8578)
      for (const s of [-1,1]) box(s*78,-.022,19.7,42,.14,7.1,0x8b8578)
    }
    for (let i = -95; i <= 95; i++) {
      const curb = k>0 && Math.abs(i*1.03)<57 ? 23.42 : z
      box(i * 1.03, .013, curb, 1.024, .081, .25, pick([0xaaa292, 0xb3ad9f, 0xb1ab9d]))
    }
    for (let i = -16; i <= 16; i++) {
      const x = 5.8 * i + k * 1.6
      drain(x, .005, z - k * .39, .54, .49, 3, 0xa1a2a6)
      drain(x + 1.6, .053, z + k * .65, .58, .54, 2, 0xb1b2ac)
      if (i % 3 === 0) drain(x - 2.8, .007, z - k * 2.08, .78, .78, 1)
    }
  }
  for (let i = -12; i <= 12; i++) {
    for (const z of [-11.7,-31.7,-51.7]) {
      if (contracts.some(b=>Math.abs(i*7.3-b.x)<6.1 && Math.abs(z-b.centerZ)<5.2)) continue
      if (Math.abs(i)!==9 && Math.abs(i)!==10) drain(i*7.3,.008,z,.7,.7,1)
    }
  }
  for (const side of [-1,1]) {
    // A recessed planting bed and scooter apron on the back of each shop row.
    box(side*shopPositions[1],-.02,-9.41,22.2,.14,2.55,0x908c7f)
    for (const [x,z] of trees) {
      if (x*side<0 || z>-10 || z<-15) continue
      const end = z-1.13
      const depth = -10.68-end
      box(x,-.018,end+depth/2,2.72,.14,depth,0x928e80)
      box(x,.054,z,1.62,.014,1.57,0x494236)
      for (const dir of [-1,1]) box(x+1.32*dir,.062,end+depth/2,.12,.083,depth,0xafa595)
      box(x,.062,end,2.76,.083,.14,0xafa595)
    }
  }

  function pole(x, z, side, transformer) {
    owner = fixture('pole',x,5.5,z,.36,11,.36)
    register(owner)
    add(tube, stucco, 0x8d877a, x, 5.5, z, .29, 11, .29)
    add(tube, stripe, white, x, 1.06, z, .303, 1.98, .303)
    for (const y of [2.05, 3, 6.21, 6.89, 7.51, 8.22, 9.13, 10.78]) {
      add(tube, steel, 0x44423a, x, y, z, .33, .085, .33)
    }
    for (const y of [7.14, 10.18]) {
      box(x, y, z, .11, .1, 2.48, 0x6d695f, steel)
      for (const s of [-1, 1]) {
        pipe([x, y - .7, z], [x, y, z + .88 * s], .043, 0x4d4c45)
        for (const dz of [.45, 1.06]) {
          add(tube, steel, 0xd6cfb5, x, y + .125, z + s * dz, .11, .22, .11)
        }
      }
    }
    if (transformer) {
      for (const dx of [-.43, .43]) {
        add(drum, steel, 0x7e8174, x + dx, 8.41, z + side * .3, .63, .98, .63)
        add(drum, steel, 0x515750, x + dx, 8.91, z + side * .3, .68, .065, .68)
        cables([x + dx, 8.98, z + side * .32], [x, 10.45, z + side * .45], .56, .031, 5)
      }
      box(x, 7.85, z + side * .24, 1.69, .1, .96, 0x50594f, steel)
    }
    box(x + .19, 5.85, z, .29, .53, .31, 0x373935)
    pipe([x, 5.96, z], [x, 7.33, z + side * 1.93], .1, 0x848982, tube)
    pipe([x, 7.33, z + side * 1.93], [x, 7.48, z + side * 3.16], .088, 0x848982, tube)
    box(x, 7.49, z + side * 3.06, .41, .15, .96, 0x434a49, steel)
    box(x, 7.4, z + side * 3.06, .33, .031, .8, 0xe9e0c7)
    if (Math.abs(x) === posts[2] && side > 0) register(streetSign(owner,block.sign,horizontal(3)))
    if (Math.abs(x) === posts[3] || Math.abs(x)===22 || Math.abs(x)===88) register(crossingSignal(owner,side))
    owner = null
  }
  siteFence(register,fencePaint(canvasMap))
  powerGrid(pole,cables,rand)
  for (const [x,z,h] of trees) register(camphor(x,z,h))
  for (const [x,z] of plants) {
    for (let j=-1; j<=1; j++) register(planter(x+j*.59,z+rand()*.38,.38+rand()*.2,rand))
  }
  const vehicles = scooters(parking,register)
  for (const [x,z,side,label] of stands) {
    stall(register,block,{building:address++,x,z,side,label,rect:horizontal(label)},pick)
  }
  for (const s of [-1,1]) {
    // Leave the centre lanes open. Short work barriers flank the side streets.
    register(barricade(s*64.9,14.3,block.sign,horizontal(2)))
    for (const z of [2.65,4,12.2,14.95]) register(trafficCone(s*66.1,z))
    for (const z of [-82.6,-62.4,-36.6,-16.4,9,40.9]) {
      register(barricade((limits.x-.7)*s,z,block.sign,horizontal(2)))
      for (const side of [-1,1]) register(trafficCone((limits.x-.45)*s,z+side*2.13))
    }
  }

  finish()
  return { obstacles, lines, vehicles }
}
