import * as T from 'three'

// A billowing signal at the church steps guides the approach even when the
// marker lies outside the player's field of view.
function plume(glow){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')
  function puff(x,y,r,a){
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'rgba(255,255,255,'+a+')')
    g.addColorStop(1,'rgba(255,255,255,0)')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  }
  if(glow)puff(64,64,64,1)
  else for(let i=0;i<180;i++){
    const t=i*2.4,d=Math.random()*44
    puff(64+Math.sin(t)*d,64+Math.cos(t)*d,6+Math.random()*14,.17)
  }
  return new T.CanvasTexture(canvas)
}
export function signal(scene,where){
  const group=new T.Group()
  group.position.copy(where);scene.add(group)
  const foot=new T.Mesh(new T.CylinderGeometry(.064,.064,.22,18),new T.MeshStandardMaterial({color:0x343733}))
  foot.position.y=.11
  const glow=new T.Sprite(new T.SpriteMaterial({map:plume(true),color:0x57ffca,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.y=.25
  const light=new T.PointLight(0x43ffc1,2.1,3.8)
  light.position.y=.41
  // Keep the light count constant so the renderer never recompiles mid-battle.
  scene.add(light);light.position.add(where)
  group.add(foot,glow)
  const map=plume(false)
  const smoke=Array.from({length:16},(_,i)=>{
    const s=new T.Sprite(new T.SpriteMaterial({map,color:i%2?0x4bd6a7:0x83dfbb,transparent:true,depthWrite:false}))
    group.add(s)
    return s
  })
  return (time,enabled)=>{
    group.visible=enabled
    light.intensity=enabled?2.5+.28*Math.sin(time*19):0
    if(!enabled)return
    glow.scale.setScalar(.82+Math.sin(time*17)*.07)
    smoke.forEach((s,i)=>{
      const f=(time*.24+i/smoke.length)%1
      s.position.set(f*(1.75*f+.35*Math.sin(i+time*1.2)),.24+f*5.2,f*(-.38+.43*Math.cos(i+time)))
      s.scale.setScalar(.56+f*3.24)
      s.material.opacity=(1-f)**2*.65
      s.material.rotation=i+time*.32
    })
  }
}
