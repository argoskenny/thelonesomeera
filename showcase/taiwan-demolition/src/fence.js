import * as T from 'three'
import { fixture } from './roadside.js'
import { perimeter } from './street-layout.js'

const box = new T.BoxGeometry()
const plane = new T.PlaneGeometry()
const metal = new T.MeshStandardMaterial({roughness:.5, metalness:.34})
const amber = new T.MeshStandardMaterial({emissive:0xff5806, emissiveIntensity:1.9})
const beacon = new T.CylinderGeometry(.084,.106,.19,12)

// One repeated sheet, a notice, and the two mirrored gate signs share the
// same ribbing, grime and reflective bands. Lettering faces both directions.
export function fencePaint(canvasMap) {
  return [null,'施工中','入口 →','← 入口'].map((title,index) => {
    const map = canvasMap(1024,512,c => {
      c.fillStyle = '#167469'
      c.fillRect(0,0,1024,512)
      c.fillStyle = '#e2e7d8'
      c.fillRect(0,28,1024,328)
      c.fillStyle = '#f4bd22'
      c.fillRect(0,370,1024,12)
      c.fillRect(0,444,1024,68)
      c.fillStyle = '#211f19'
      for (let x=-128; x<1024; x+=128) {
        c.beginPath()
        c.moveTo(x,512)
        c.lineTo(x+68,444)
        c.lineTo(x+132,444)
        c.lineTo(x+64,512)
        c.fill()
      }
      for (let x=0; x<1024; x+=32) {
        c.fillStyle = '#15271f35'
        c.fillRect(x,0,5,512)
        c.fillStyle = '#ffffff57'
        c.fillRect(x+5,0,4,512)
        c.fillStyle = '#3041351a'
        c.fillRect(x+9,0,6,512)
      }
      for (let i=0; i<360; i++) {
        c.fillStyle = i%3 ? '#52321309' : '#22221409'
        c.fillRect((i*439)%1024,512,1+i%9,-(i*73)%136)
      }
      for (const y of [43,334]) for (let x=16; x<1024; x+=128) {
        c.fillStyle = '#56615d'
        c.fillRect(x,y,5,6)
      }
      if (!title) return
      const gate = index>1
      c.fillStyle = '#29342f'
      c.fillRect(142,51,740,272)
      c.fillStyle = '#ffffef'
      c.fillRect(148,57,728,260)
      c.fillStyle = gate ? '#f8ba12' : '#c12e17'
      c.fillRect(154,63,716,155)
      c.fillStyle = gate ? '#141a15' : '#fff9de'
      c.textAlign = 'center'
      c.font = '900 124px "PingFang TC",sans-serif'
      c.fillText(title,512,183)
      c.font = '900 56px "PingFang TC",sans-serif'
      c.fillStyle = '#182c28'
      c.fillText(gate ? '工程車輛出入　請慢行' : '拆除工程　禁止進入',512,286)
    })
    return new T.MeshStandardMaterial({map,roughness:.66,metalness:.12})
  })
}

export function siteFence(register,paint) {
  for (const [i,{x,z,cross,span,entry}] of perimeter.entries()) {
    const length = span-.035
    const p = fixture('fence',x,1.09,z,cross ? .32 : span,2.18,cross ? span : .32)
    // Rotate the artwork only. Collider axes already follow the street.
    if (cross) p.model.rotation.y = -Math.PI/2
    function part(geometry,material,color,dx,dy,dz,w,h,d) {
      const mesh = new T.Mesh(geometry,material)
      mesh.userData.tint = color
      mesh.position.set(dx,dy,dz)
      mesh.scale.set(w,h,d)
      p.model.add(mesh)
      return mesh
    }
    part(box,metal,0x316258,0,.04,0,length,2,.115)
    for (const side of [-1,1]) {
      const post = side*(length/2-.044)
      part(box,metal,entry===side ? 0xff9c13 : 0x9da6a3,post,0,0,.097,2.18,.18)
      part(box,metal,0x454643,post,-.982,0,.16,.21,.32)
      part(box,metal,0xa0a49c,0,.04+side*1.01,0,length,.058,.166)
      const variant = entry ? (entry*side>0 ? 2 : 3) : Number(i%3===0)
      const face = part(plane,paint[variant],0xffffff,0,.04,side*.061,length-.13,2,1)
      if (side<0) face.rotation.y = Math.PI
      if (side===entry) {
        part(box,metal,0x382d22,post,1.12,0,.23,.12,.23)
        part(beacon,amber,0xff9800,post,1.27,0,1,1,1)
      }
    }
    register(p)
  }
}
