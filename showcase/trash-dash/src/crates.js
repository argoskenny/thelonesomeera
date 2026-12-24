import * as T from 'three'
import { bake, box, contact, flat, group, lit, mesh, panel, paper, rng } from './kit.js'

let stamp
// Ventilated fruit cases stacked outside the market. Keep the open handles,
// ribbing and fruit in one draw call, with the co-op stamp on the front.
export function crates(root){
  const stack=group(root),r=rng(87)
  if(!stamp)stamp=flat(0xffffff,1.12,paper(256,64,(c,w,h)=>{
    c.fillStyle='#ffdc85'
    c.fillRect(0,0,w,h)
    c.fillStyle='#70180a'
    c.font='900 45px sans-serif'
    c.textAlign='center'
    c.fillText('青果合作社',128,47)
  }))
  const orange=new T.SphereGeometry(1,10,8)
  for(const [x,y,z,yaw,color] of [
    [-.334,0,.018,-.046,0x006f85],[.323,0,-.03,.06,0x1c7361],[-.289,.235,-.036,.14,0xd69723]
  ]){
    const tray=group(stack,x,y,z)
    tray.rotation.y=yaw
    box(tray,0x362314,0,.104,0,.568,.185,.416)
    for(const s of [-1,1]){
      for(const h of [.025,.149,.222]){
        box(tray,color,0,h,s*.222,.633,.03,.026)
        box(tray,color,s*.307,h,0,.025,.03,.464)
      }
      for(let i=-7;i<=7;i++){
        const height=Math.abs(i)<2?.124:.19
        box(tray,color,i*.042,.039+height*.5,s*.223,.018,height,.02)
      }
      for(let i=-4;i<=4;i++)box(tray,color,s*.307,.121,i*.051,.019,.193,.017)
    }
    if(x<0&&y===0)continue
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const fruit=mesh(tray,orange,[0xe18104,0xeb9b0f,0xe77702,0xcc5602][Math.floor(r()*4)],
        -.233+.092*i,.222+r()*.018,j*.1-.15)
      fruit.scale.set(.048,.045,.049)
    }
    const label=panel(root,stamp,x,y+.101,z+.249,.231,.069)
    label.rotation.y=yaw
  }
  bake(stack,lit(0xffffff,.56))
  contact(root,0,0,2.02,1.07)
}
