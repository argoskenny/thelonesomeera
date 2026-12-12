// Render once at print resolution so the letter distress stays sharp at any size.
export async function paintMenu() {
  const logo = document.querySelector('#wordmark'), g = logo.getContext('2d')
  const grain = document.createElement('canvas')
  grain.width = grain.height = 384
  const pen = grain.getContext('2d'), data = pen.createImageData(384,384)
  for(let i=0; i<data.data.length;i+=4) {
    const v = Math.random()*255
    data.data.set([v,v,v,255],i)
  }
  pen.putImageData(data,0,0)
  document.documentElement.style.setProperty('--grain','url('+grain.toDataURL()+')')
  await document.fonts.load('400 360px Anton')
  g.font='400 360px Anton'
  g.fillStyle='#f0efe9'
  g.letterSpacing='6px'
  const m=g.measureText('ASHFALL')
  g.save()
  g.scale(1646/(m.actualBoundingBoxRight + m.actualBoundingBoxLeft),432/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
  g.fillText('ASHFALL',m.actualBoundingBoxLeft+1,m.actualBoundingBoxAscent+1)
  g.restore()
  g.globalCompositeOperation='source-atop'
  g.globalAlpha=.115
  g.fillStyle=g.createPattern(grain,'repeat')
  g.fillRect(0,0,1650,436)
  g.globalCompositeOperation='destination-out'
  for(let i=0;i<5900;i++){
    const x=Math.random()*1650,y=Math.random()*436,r=Math.random()**5*3+.35
    g.globalAlpha=Math.random()*.84
    for(let n=0;n<4;n++)g.fillRect(x+Math.random()*r*2,y+Math.random()*r*1.5,Math.random()*r,Math.random()*r)
    if(i%100===0){
      g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*90,y-Math.random()*48);g.stroke()
    }
  }
}
export function sparks(){
  const c=document.querySelector('#dust'),g=c.getContext('2d')
  const pieces=Array.from({length:78},()=>({x:Math.random(),y:Math.random(),r:Math.random()**2+.35,t:Math.random()*10}))
  let last=0
  function draw(t){
    requestAnimationFrame(draw)
    if(document.body.dataset.state!=='menu'||t-last<32)return
    const dt=Math.min(.08,(t-last)*.001)
    last=t
    if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
    g.clearRect(0,0,c.width,c.height)
    g.globalCompositeOperation='lighter'
    g.shadowColor='#ff6118'
    g.shadowBlur=6
    for(const p of pieces){
      p.y-=dt*(.013+p.r*.023)
      p.x+=dt*(.007+Math.sin(t*.001+p.t)*.013)
      if(p.y<.16||p.x>1){p.y=1.04;p.x=Math.random()}
      g.globalAlpha=Math.min(1,p.y**1.6)*(.57+.42*Math.sin(t*.002+p.t))
      g.strokeStyle=p.r>.87?'#ff8d3e':'#ffddae'
      g.lineWidth=p.r*1.25
      g.beginPath()
      g.moveTo(p.x*c.width,p.y*c.height)
      g.lineTo(p.x*c.width-p.r*2,p.y*c.height+p.r*3)
      g.stroke()
    }
  }
  requestAnimationFrame(draw)
}
