import * as T from 'three'
import { fixture, section } from './roadside.js'

const v = (...xyz) => new T.Vector3(...xyz)
const cube = new T.BoxGeometry()
const tube = new T.CylinderGeometry(.5, .5, 1, 16)
const pot = new T.CylinderGeometry(.5, .36, 1, 18)
const shell = new T.CylinderGeometry(.5, .36, 1, 4, 1, true, -Math.PI/6, Math.PI/3)
const cone = new T.CylinderGeometry(.08, .5, 1, 16)
const band = new T.CylinderGeometry(.25, .32, 1, 16, 1, true)
const plane = new T.PlaneGeometry()
const dirt = new T.DodecahedronGeometry(.5)
const rubber = new T.MeshStandardMaterial({ roughness: .86 })
const ceramic = new T.MeshStandardMaterial({ roughness: .68, side: T.DoubleSide })
const leaf = new T.MeshStandardMaterial({ roughness: .75, side: T.DoubleSide })
const metal = new T.MeshStandardMaterial({ roughness: .52, metalness: .37 })

function mesh(p, geo, mat, tint, position, w,h,d) {
  const m = new T.Mesh(geo,mat)
  m.position.copy(position)
  m.scale.set(w,h,d)
  m.userData.tint = tint
  p.model.add(m)
  return m
}

function decal(p, mat, at, w, h, yaw, crop) {
  const panel = mesh(p,plane,mat,0xffffff,at,w,h,1)
  panel.rotation.y = yaw
  panel.userData.crop = crop
}

export function planter(x,z,size,rand) {
  const pick = values => values[Math.floor(rand()*values.length)]
  const tint = pick([0x934c32,0x90563d,0xffefdb,0x23443c,0x5b4941])
  const p = fixture('planter',x,.05+size*.43,z,size,size*.86,size)
  p.tint = tint
  mesh(p,pot,ceramic,tint,v(0,-size*.04,0),size,size*.78,size)
  mesh(p,tube,ceramic,tint,v(0,size*.33,0),size*1.06,size*.11,size*1.06)
  mesh(p,tube,rubber,0x392615,v(0,size*.39,0),size*.89,size*.03,size*.89)
  // The ceramic separates from the root ball. Each arc has a local pivot
  // near its own centre, so fragments rotate independently after impact.
  for (let i=0; i<6; i++) {
    const angle = i*Math.PI/3
    const at = v(Math.sin(angle),0,Math.cos(angle)).multiplyScalar(.43*size)
    const shard = section(p,at,size*.42,size*.73,size*.08,.48)
    shard.angle = angle
    mesh(shard,shell,ceramic,tint,v(0,-size*.04,-size*.43),size,size*.78,size)
    mesh(shard,cube,ceramic,tint,v(0,size*.33,size*.045),size*.49,size*.11,size*.09)
  }
  const root = section(p,v(),size*.59,size*.63,size*.59,size*13)
  mesh(root,dirt,rubber,0x392615,v(),size*.81,size*.77,size*.81)
  for (let i=0; i<24; i++) {
    const a = i*2.399, length = (.54+rand()*.92)*size, extent = (.14+rand()*.52)*size
    const color = pick([0x263f12,0x365b23,0x708333,0x557229,0x46641d])
    const at = v(Math.sin(a)*extent,size*.38+length*.38-.05,Math.cos(a)*extent)
    const blade = mesh(p,plane,leaf,color,at,size*.27,length,1)
    blade.rotation.set(.28+rand()*1.14,a,.46,'YXZ')
    if (i%3) root.model.add(blade.clone())
  }
  return p
}

export function trafficCone(x,z) {
  const p = fixture('cone',x,.415,z,.45,.83,.45)
  mesh(p,cube,rubber,0x222325,v(0,-.369,0),.45,.086,.45)
  mesh(p,cone,rubber,0xec5416,v(0,.045,0),.37,.74,.37)
  for (const dy of [.015,.19]) {
    const scale = .37*(.29-.42*(dy-.045)/.74)/.285
    mesh(p,band,rubber,0xfff8e9,v(0,dy,0),scale,.105,scale)
  }
  return p
}

export function barricade(x,z,sign,crop) {
  const p = fixture('barrier',x,.59,z,.81,1.18,3.57)
  for (const dz of [-1.4,1.4]) {
    const leg = section(p,v(0,-.01,dz),.16,1.14,.24,5)
    mesh(leg,cube,metal,0x827c69,v(),.092,1.12,.092)
    mesh(leg,cube,rubber,0x202321,v(0,-.527,0),.81,.083,.27)
  }
  const board = section(p,v(0,.28,0),.11,.59,3.57,9)
  mesh(board,cube,metal,0xc94f19,v(),.11,.59,3.57)
  for (const side of [-1,1]) decal(board,sign,v(side*.062,0,0),3.47,.47,side*Math.PI/2,crop)
  for (const q of p.pieces) for (const m of q.model.children) {
    const copy = m.clone()
    copy.position.add(q.offset)
    p.model.add(copy)
  }
  return p
}

export function streetSign(post, sign, crop) {
  const p = fixture('sign',post.x,3.8,post.z+.24,2.23,.47,.072)
  post.marker = p
  mesh(p,cube,metal,0x0f412c,v(),2.23,.47,.072)
  for (const side of [-1,1]) decal(p,sign,v(0,0,side*.04),2.21,.44,side>0 ? 0 : Math.PI,crop)
  return p
}

export function cover(x, y, z, w, d, iron, crop, tint, round) {
  const p = fixture('cover',x,y-.018,z,w,.047,d)
  p.round = round
  mesh(p,round ? tube : cube,metal,0x3c3a34,v(),w*.95,.044,d*.95)
  const top = mesh(p,plane,iron,tint,v(0,.024,0),w,d,1)
  top.rotation.x = -Math.PI/2
  top.userData.crop = crop
  return p
}

// A two-sided horizontal signal hangs from the lamp pole. The hood,
// backplates and lenses share a rigid mount which can be knocked off.
const lens = new T.MeshStandardMaterial({emissive:0x00e27b,emissiveIntensity:1.35,roughness:.35})
const visor = new T.CylinderGeometry(.145,.16,.2,14,1,true,Math.PI*.5,Math.PI)
export function crossingSignal(post,side) {
  const p = fixture('sign',post.x,5.02,post.z+side*2.65,.46,.56,1.57)
  post.marker = p
  mesh(p,cube,metal,0x323633,v(),.34,.54,1.54)
  mesh(p,tube,metal,0x525253,v(0,.39,-side*1.31),.093,2.68,.093).rotation.x = Math.PI/2
  mesh(p,tube,metal,0x343832,v(0,.3,0),.081,.23,.081)
  for (const s of [-1,1]) {
    mesh(p,cube,rubber,0x101615,v(s*.18,0,0),.027,.46,1.48)
    for (let i=-1; i<=1; i++) {
      const z = s*i*.49
      mesh(p,tube,i===1 ? lens : rubber,[0x541d16,0x674016,0x1b9360][i+1],
        v(s*.206,0,z),.265,.046,.265).rotation.z = Math.PI/2
      mesh(p,visor,metal,0x1a2120,v(s*.297,0,z),1,1,1).rotation.z = -Math.PI/2
    }
  }
  return p
}
