// Each street address has an independent load path. Floor panels, shop fronts
// and air conditioners travel with their own bodies, including across alleys.
import * as T from 'three'

const box = new T.BoxGeometry()
const round = new T.CylinderGeometry(.5, .5, 1, 16)
const white = 0xffffff

// Keep a single instanced draw per atlas. Give each piece its own UV crop so
// adjacent wall sections can share the original photograph even after a break.
export function facadeMaterial(base) {
  const mat = base.clone()
  mat.vertexColors = false
  if (mat.map) {
    mat.userData.atlas = true
    mat.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec4 crop;\n' + s.vertexShader.replace(
        '#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = mix(crop.xy, crop.zw, uv);')
    }
  }
  return mat
}

export function neighbor(add, palette, spec) {
  // Rotate both the trim and the collision dimensions at the ends of the streets.
  if (spec.cross) {
    const row = []
    neighbor(p => row.push(p),palette,{...spec,cross:false})
    for (const p of row) {
      const along = p.x
      p.x = -p.z
      p.z = along
      const width = p.w
      p.w = p.d
      p.d = width
      p.model.rotation.y = -Math.PI/2
      add(p)
    }
    return
  }
  const { building, x, front, side, w, storeys, shell, house, shop, board } = spec
  const { wall, steel, sign, homes, photo } = palette
  const z = u => front + side * u
  const span = w / 2
  const yaw = side === 1 ? 0 : Math.PI
  const depth = 6.8
  let level, owner
  function part(kind, px, y, u, width, height, d, color, material = wall) {
    const model = new T.Group()
    owner = { building, level, kind, x: x + px, y, z: z(u), w: width, h: height, d, model, offsite: true }
    add(owner)
    if (color) trim(0, 0, 0, width, height, d, color, material)
  }
  function trim(dx, dy, du, width, height, d, tint, material = wall, geo = box, crop, angle = 0) {
    const piece = new T.Mesh(geo, material)
    piece.scale.set(width, height, d)
    piece.position.set(dx, dy, side * du)
    piece.userData.tint = tint
    piece.userData.crop = crop
    piece.rotation.y = angle
    owner.model.add(piece)
    return piece
  }
  function panel(mat, dx, dy, u, width, height, rect, angle = yaw, tint = white) {
    trim(dx, dy, u, width, height, 1, tint, mat, palette.face, rect, angle)
  }
  const mix = (arr, t, i = 0) => arr[i] + (arr[i + 2] - arr[i]) * t
  const split = mix(shop, .72, 1)
  const roof = 3.72 + storeys * 3.03
  const trimColor = [0x1e6656, 0x8f4135, 0x235469, 0x904427][building % 4]
  for (level = 0; level <= storeys; level++) {
    const y = level ? 3.72 + (level - 1) * 3.03 : 0
    const h = (level ? 3.03 : 3.72) - .24
    for (const dx of [-span + .21, 0, span - .21]) {
      for (const u of [0, -depth]) {
        part('column', dx, y + h/2, u, .39, h, .39, shell)
        if (dx < 0 && !u) trim(.06, 0, .24, .08, h, .08, 0x938775, steel, round)
      }
      if (dx) {
        const dir = Math.sign(dx)
        part('wall', dx, y+h/2, -depth/2, .22, h-.03, depth-.41, shell)
        const r = ((level || 1)-1) % 3
        panel(homes, dir * .117, 0, 0, depth-.43, h-.04,
            [house[0], mix(house, r/3, 1), house[2], mix(house, (r+1)/3, 1)], dir*Math.PI/2, 0xd3cabb)
      }
    }
    for (const s of [-1, 1]) {
      const px = s * span/2
      const column = (1 + s * side)/2
      const crop = (rect, a, b) => [mix(rect, column/2), a, mix(rect, (column+1)/2), b]
      part('slab', px, y+h+.12, -depth/2, span-.016, .235, depth+.38, shell)
      trim(0, -.01, depth/2+.225, span, .19, .40, shell)
      part('beam', px, y+h-.165, 0, span-.62, .32, .36, shell)
      part('wall', px, y+h/2, -depth, span-.62, h-.02, .22, shell)
      if (!spec.outer) {
        // The service streets expose a second face of each building.
        const row = (level+building)%3
        const rear = [mix(house,(1-column)/2),mix(house,row/3,1),
          mix(house,(2-column)/2),mix(house,(row+1)/3,1)]
        if (level) {
          panel(homes,0,0,-.117,span-.38,h-.01,rear,yaw+Math.PI,0xc9c3b6)
          trim(0,-h*.43,-.25,span-.45,.09,.41,0x706c62)
          if ((building+level+s)%3 === 0) {
            trim(.51,-.66,-.4,.88,.55,.5,0xb3b3a2,steel)
            trim(.45,-.66,-.66,.56,.41,.025,0x474b45)
          }
        } else {
          panel(photo,0,-.15,-.119,span-.37,3.08,crop(shop,shop[1],split),yaw+Math.PI,0xb5aca0)
          trim(0,1.4,-.46,span-.24,.12,.9,trimColor,steel)
        }
        trim(s*(span/2-.23),0,-.21,.1,h+.24,.1,0x777169,steel,round)
      }
      if (level) {
        const row = (level-1) % 3
        part('wall', px, y+(h-.34)/2, -.07, span-.62, h-.35, .20, shell)
        panel(homes, 0, .13, .285, span-.03, h, crop(house, mix(house,row/3,1), mix(house,(row+1)/3,1)), yaw, 0xfff8ed)
        if (spec.outer) {
          trim(0,-h*.46,.39,span-.13,.15,.51,0x615951)
        } else if (s === (level%2 ? 1 : -1)) {
          part('prop', px + s*.74, y+.65, .49, .96, .61, .47, 0xd0ccb9)
          trim(-.16, 0, .24, .48, .49, .04, 0x474a42)
          for (let k=-2; k<=2; k++) trim(-.16, k*.09, .27, .5, .024, .03, 0xadb2a5, steel)
        } else {
          for (let k=-6; k<=6; k++) trim(k*.2, -.41, .51, .029, 1.1, .038, 0x49433b, steel)
          trim(0, .15, .51, 2.54, .05, .059, 0x49433b, steel)
        }
      } else {
        part('glass', px, 1.5, -.11, span-.63, 2.96, .15, 0x3b3533, steel)
        panel(photo, 0, .02, .114, span-.38, 2.96, crop(shop, shop[1], split))
        part('metal', px, 3.34, .79, span-.04, .93, 1.54, shell, steel)
        const backing = owner
        part('sign', px, 3.34, 1.61, span-.04, .93, .079, trimColor, steel)
        owner.mount = backing
        panel(photo, 0, 0, .043, span-.065, .91, crop(shop, split, shop[3]))
        if (building%3) {
          part('metal', px, 2.64, 1.38, span-.02, .12, 1.59)
          trim(0, .02, 0, span-.02, .07, 1.6, trimColor, steel).rotation.x = .21 * side
          trim(0, -.21, .78, span-.02, .26, .052, trimColor)
        }
      }
    }
    if (level === 1) {
      part('sign', side*w*.33, 5.83, 1.48, .23, 3.82, 1.05, 0x726f69, steel)
      for (const s of [-1,1]) {
        trim(0, s*1.51, -.71, .07, .08, 1.54, 0x493e33, steel)
        panel(sign, s*.121, 0, 0, 1, 3.74, board, s*Math.PI/2)
      }
    }
  }
  if (building%5) {
    for (const s of [-1,1]) {
      part('metal', s*w*.155, roof+1.12, -4.38, w*.31-.01, 2.22, 4.45, 0x899798, steel)
      trim(0, 1.15, 0, w*.344, .12, 4.76, trimColor, steel).rotation.x = side*.044
    }
  }
  part('prop', w*.26, roof+1.18, -1.02, 1.43, 2.35, 1.43)
  trim(0, -.99, 0, 1.36, .32, 1.36, 0x857a69)
  trim(0, .09, 0, 1.42, 1.95, 1.42, 0xc9c8c0, steel, round)
  for (let k=0; k<6; k++) trim(0, -.76+k*.34, 0, 1.49, .066, 1.49, 0xaea797, steel, round)
  trim(0, 1.13, 0, .52, .15, .52, 0x919693, steel, round)
}

// The lighter stalls use a directed chain of mountings. Their metalwork
// can fail independently without creating a phantom concrete foundation.
export function stall(add, palette, spec, pick) {
  const { building, x, z, side, label, rect } = spec
  const { steel, wall, sign, face } = palette
  const body = [0x397066,0xc49737,null,null,0xa03b2c,0x31677c,0x95451e,0x43664d][label]
  let owner
  function part(y, u, w, h, d, mount) {
    owner = { building, level:0, offsite:true, stall:true, mount, kind:'metal', x, y, z:z+u*side,
      w, h, d, model:new T.Group() }
    add(owner)
    return owner
  }
  function detail(dx, y, u, w, h, d, color, mat = steel) {
    const panel = mat === sign
    const mesh = new T.Mesh(panel ? face : box, mat)
    mesh.position.set(dx,y-owner.y,z+u*side-owner.z)
    mesh.scale.set(w,h,d)
    mesh.userData.tint = color
    if (panel) {
      mesh.userData.crop = rect
      mesh.rotation.y = side === 1 ? 0 : Math.PI
    }
    owner.model.add(mesh)
  }
  const counter = part(.61,0,3.4,1.11,1.38)
  detail(0,.58,0,3.31,1.05,1.32,body)
  detail(0,1.12,0,3.44,.095,1.48,0xb4b9b0)
  part(.62,.713,3.13,.47,.055,counter).kind = 'sign'
  detail(0,.62,.713,3.13,.47,.055,body)
  detail(0,.62,.745,3.13,.47,1,white,sign)
  const shelving = part(1.6,-.35,3.28,.85,.6,counter)
  detail(0,1.62,-.59,3.25,.9,.12,0x3a3830,wall)
  for (let i=0; i<3; i++) {
    detail(0,1.26+i*.28,-.32,3.28,.042,.45,0xc3bfaa)
    for (let n=0; n<20; n++) {
      const color = pick(label ? [0xd0a46a, 0xe7ddc3, 0x874732] : [0x3e904d, 0xefc131, 0x8c201d, 0xf9e4cc])
      detail(-1.46+n*.15,1.39+i*.28,-.34,.13,.21,.2,color,wall)
    }
  }
  const uprights = part(1.6,.58,3.15,.86,.085,counter)
  for (const dx of [-1.56,0,1.56]) detail(dx,1.6,.58,.065,.91,.065,0x9b9e93)
  const hood = part(2.29,0,3.72,.47,1.77,shelving)
  hood.bracket = uprights
  detail(0,2.26,0,3.72,.45,1.77,body,wall)
  for (let i=-13; i<=13; i++) detail(i*.135,2.51,0,.068,.065,1.72,body)
  part(2.27,.929,3.64,.42,.069,hood).kind = 'sign'
  detail(0,2.27,.929,3.64,.42,.069,body)
  detail(0,2.27,.966,3.64,.42,1,white,sign)
}
