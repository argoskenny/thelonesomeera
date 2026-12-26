import * as T from 'three'
import {random,clamp} from './route.js'

// Water accumulates on the glass in cab coordinates. Remove individual drops
// only when the blade crosses them, preserving water outside the swept arc.
export function glass(group,scene) {
  const rand=random(916)
  const canvas=document.createElement('canvas')
  canvas.width=1400
  canvas.height=580
  const ctx=canvas.getContext('2d')
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=false
  tex.minFilter=T.LinearFilter
  // The optical pass projects this texture onto the actual cab plane.
  // Keep it out of the temporal buffers so it never inherits track velocity.
  const dropsOnGlass={map:tex,visible:false}
  const count=1900, drops=[]
  const geom=new T.BufferGeometry()
  const streaks=new Float32Array(count*6)
  const positions=new T.BufferAttribute(streaks,3)
  geom.setAttribute('position',positions)
  const rain=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xd0e2ed,transparent:true,opacity:.43,depthWrite:false}))
  rain.frustumCulled=false
  scene.add(rain)
  const pixels=document.createElement('canvas')
  pixels.width=pixels.height=24
  const brush=pixels.getContext('2d')
  const g=brush.createRadialGradient(12,12,0,12,12,11)
  for(const [offset,color] of [[0,'#b8c9d32d'],[.62,'#aecad235'],[.83,'#1a313e96'],[1,'#11253700']]) g.addColorStop(offset,color)
  brush.fillStyle=g
  brush.fillRect(0,0,24,24)
  brush.fillStyle='#f5fdffcf'
  brush.beginPath()
  brush.ellipse(9,17,4,1.7,.52,0,Math.PI*2)
  brush.fill()
  let last=0, phase=0, tick=-1, driftX=0, driftZ=0
  function update(t,camera,wet,tunnel,dt,wind){
    if(t.wipers || phase>0) {
      phase+=dt*.61
      if(phase>=1) phase=t.wipers ? phase%1 : 0
    }
    const sweep=(1-Math.cos(phase*Math.PI*2))*.5
    rain.visible=wet && tunnel<.5
    dropsOnGlass.visible=wet||drops.length>0
    if (rain.visible) {
      rain.position.copy(camera.position)
      const breeze=wind.flow.value
      const gust=.195*wind.climate.value.y
      const vx=gust*breeze.x,vz=gust*breeze.y+t.v*.023
      // Integrate the same horizontal velocity as the visible streak,
      // independent of the frame rate or a change in wind direction.
      driftX=(driftX+42+vx*dt*23/.74)%42
      driftZ=(driftZ+59+vz*dt*23/.74)%59
      for(let i=0;i<count;i++) {
        const x=(i*47.39+driftX)%42-21,y=18-((i*1.57+t.time*23)%24),z=(i*7.483+driftZ)%59-38
        streaks.set([x,y,z,x+vx,y-.74,z+vz],6*i)
      }
      positions.needsUpdate=true
    }
    if(group.visible && dropsOnGlass.visible && Math.floor(t.time*32)!==tick) {
      tick=Math.floor(t.time*32)
      ctx.clearRect(0,0,1400,580)
      if(rain.visible)for(let i=0;i<22+t.v*.5;i++) {
        if(drops.length>=2300)drops.shift()
        const w=1.9+rand()**2*8.7
        drops.push({x:1400*rand(),y:580*rand(),w,life:150+240*rand(),fall:w>9?rand()*1.67:.02})
      }
      for(let i=drops.length-1;i>=0;i--) {
        const d=drops[i]
        const a=(Math.atan2(d.x-700,596-d.y)/2.78)+.5
        const radius=Math.hypot(d.x-700,596-d.y)
        if(--d.life<0 || d.y>595 || (sweep!==last && radius>92 && radius<570 &&
          a>=Math.min(sweep,last)-.008 && a<=Math.max(sweep,last)+.008)) {
          drops.splice(i,1)
          continue
        }
        d.y+=d.fall
        d.x+=d.fall*.12
        ctx.globalAlpha=clamp(d.life/26)
        ctx.drawImage(pixels,d.x,d.y,d.w,d.w*(1.02+d.fall*.88))
      }
      last=sweep
      tex.needsUpdate=true
    }
    return sweep
  }
  return {update,dropsOnGlass}
}
