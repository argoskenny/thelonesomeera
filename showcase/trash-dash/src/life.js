import * as T from 'three'
import { pedestrian } from './pedestrian.js'
import { box, cyl, flat, group, paper, place, point, rng, glow, contact, pi } from './kit.js'
import { district, curbWidth, needsClearCurb, smooth } from './chase.js'

// Distant city silhouette in the gap between the roof lines, including a
// tiered tower. Its low parallax keeps it behind the moving neighbourhood.
function skyline(scene){
  const g=group(scene)
  const lit=flat(0x547798), edge=flat(0xa2cde8,1.4), r=rng(507)
  const tex=paper(256,512,(c,w,h)=>{
    c.fillStyle='#33547a'
    c.fillRect(0,0,w,h)
    for(let i=0;i<32;i++)for(let j=0;j<10;j++){
      c.fillStyle=r()>.81?'#b4b5a1':'#2a4d76'
      c.fillRect(4+25*j,3+16*i,21,9)
    }
  })
  const panes=flat(0xffffff,.72,tex)
  for(let i=-12;i<13;i++){
    const height=4+r()**3*9
    box(g,panes,i*4,height/2,-84-r()*9,3.6+r()*3,height,3.9)
  }
  const tower=group(g,-6.75,0,-81)
  box(tower,panes,0,5.85,0,3.48,11.7,3)
  for(let j=0;j<8;j++){
    const base=11.7+j*1.53
    for(let k=0;k<4;k++)box(tower,k===3?lit:panes,0,base+.18+k*.373,0,2.32+k*.141,.397,2.55+k*.126)
    box(tower,edge,0,base+1.47,0,2.85,.052,3)
  }
  box(tower,lit,0,24.5,0,1.56,1.4,1.56)
  cyl(tower,edge,0,25.5,0,.25,1.28)
  cyl(tower,lit,0,27.15,0,.065,3.43)
  const red=glow(tower,0xff3612,0,28.89,0,1,1,1)
  g.traverse(o=>{if(o.material)o.material.fog=false})
  return (s,time)=>{
    g.position.copy(point(s))
    red.material.opacity=1+Math.sin(time*3.24)
  }
}

function vaporTexture() {
  return paper(128,128,c=>{
    const r=rng(446)
    for(let i=0;i<36;i++){
      const x=40+r()*48,y=29+r()*68,radius=11+18*r()
      const grad=c.createRadialGradient(x,y,0,x,y,radius)
      grad.addColorStop(0,'#ffefda55')
      grad.addColorStop(1,'#ffefda00')
      c.fillStyle=grad
      c.fillRect(0,0,128,128)
    }
  })
}

export function neighbourhood(scene,a,stalls) {
  const horizon=skyline(scene), r=rng(504)
  const walkers=[],clouds=[], v=vaporTexture()
  for (let i=0;i<12;i++){
    const source=i%2?a.woman:a.man
    const g=group(scene), {actor,move}=pedestrian(g,source)
    actor.scale.setScalar(.934+r()*.121)
    const tint=[0x8ab3ea,0x87c6c4,0xfff4dc,0x858bd4,0xabb8bb,0x64a4c2][i%6]
    actor.traverse(o=>{
      if(!o.isMesh||!o.material.map)return
      const material=o.material=o.material.clone()
      // Tint only clothing. Filtering in rest space keeps hair and skin
      // unchanged as arms swing through the shirt's range of heights.
      material.onBeforeCompile=shader=>{
        shader.uniforms.shirtColor={value:new T.Color(tint)}
        shader.vertexShader='varying vec3 vRest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vRest=position;
        `)
        shader.fragmentShader='varying vec3 vRest; uniform vec3 shirtColor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float body=step(.731,vRest.y)*(1.-step(1.37,vRest.y));
          diffuseColor.rgb*=mix(vec3(1.),shirtColor,body);
          if(vRest.y<.901 && vRest.y>.159 && abs(vRest.x)<.234)
            diffuseColor.rgb*=vec3(.134,.21,.304);
        `)
      }
    })
    contact(g,0,0,1.18,1.08)
    walkers.push({g,move})
  }
  for(let j=0;j<15;j++) {
    const sprite = new T.Sprite(new T.SpriteMaterial({map:v,transparent:true,opacity:.18,depthWrite:false,blending:T.AdditiveBlending}))
    scene.add(sprite)
    clouds.push(sprite)
  }
  const events=[]
  for(let i=0;i<66;i++) {
    const s=10+i*13.4,zone=district(s),side=r()<.5?-1:1
    if(zone===2&&i%3!==1)continue
    events.push({s,side,dir:r()<.5?-1:1,index:i,speed:.97+.44*r(),phase:r()*6})
  }
  let last=Infinity
  return ({s,time})=>{
    if(time<last)for(const e of events)e.start=undefined
    last=time
    horizon(s,time)
    let k=0
    for(const e of events) {
      if(e.s<s-16 || e.s>s+55)continue
      // Keep a stable rig assigned while an actor is in view.
      const person=walkers[e.index%walkers.length]
      e.start??=time-(s-e.s)/7.7
      const metres=(time-e.start)*e.speed
      const distance=e.s+e.dir*metres
      const width=curbWidth(distance)
      const pole=27*Math.round(distance/27)
      const drift=needsClearCurb(pole)?.46*(1-smooth(Math.abs(distance-pole)/1.67)):0
      const line=width+.477+.046*Math.sin(metres*.84+e.phase)+drift
      place(person.g,distance,e.side*line,.196,e.dir===1?pi:0)
      person.g.visible=true
      person.g.userData.frame=time
      person.move(metres+e.phase,time+e.phase)
    }
    for(const {g} of walkers)if(g.userData.frame!==time)g.visible=false
    for(const stall of stalls){
      if(stall.s<s-7 || stall.s>s+28 || k>=clouds.length)continue
      for(let i=0;i<3;i++){
        const sprite=clouds[k++]
        const life=(time*.68+i/3+stall.s)%1
        const width=.28+life*1.24
        sprite.visible=true
        sprite.position.copy(stall.outlet)
        sprite.position.y+=.76*life
        sprite.position.x+=Math.sin(time*1.49+i)*.083
        sprite.scale.set(width,width*1.7,1)
        sprite.material.opacity=Math.sin(life*pi)*.25
      }
    }
    while(k<clouds.length)clouds[k++].visible=false
  }
}
