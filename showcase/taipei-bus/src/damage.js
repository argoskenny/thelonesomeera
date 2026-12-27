import * as T from 'three'

// The player's bus keeps its last four contact patches. Refit only the
// exterior buffers on impact so lights, grille, paint and shadow agree.
// Re-evaluate from the undamaged shell whenever a panel is hit again.
export const marks={value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))}
export function bodyShop(bus) {
  let old=''
  const shell=bus.children.filter(o=>o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position && o.position.lengthSq()===0)
  const originals=new WeakMap()
  const glazing=fractures(bus)
  return function update(damage=[]) {
    if(!damage.length && !old) return
    const key=damage.map(d=>[d.x,d.z,d.amount,d.angle].join()).join('|')
    if(key===old) return
    old=key
    glazing(damage)
    marks.value.forEach((mark,i)=>{
      const d=damage[i]
      if(d) mark.set(d.x,d.z,d.angle,d.amount)
      else mark.setScalar(0)
    })
    for(const o of shell) {
      const g=o.geometry
      const p=g.attributes.position
      if(!originals.has(o)) originals.set(o,{p:p.array.slice(),n:g.attributes.normal?.array.slice()})
      const saved=originals.get(o)
      p.array.set(saved.p)
      if(saved.n) g.attributes.normal.array.set(saved.n)
      let bent=false
      for(let j=0; j<p.count && damage.length; j++) {
        const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
        if(y>1.34 || y<.18 || (Math.abs(x)<1.07 && Math.abs(z)<5.64)) continue
        for(const d of damage) {
          const dx=x-d.x,dz=z-d.z,dy=y-.683
          const radius=(dx*dx+dz*dz+dy*dy*2.58)/(.29+d.amount*.73)
          if(radius>1) continue
          const depth=d.amount*(1-radius)**2
          const u=dx*Math.cos(d.angle)-dz*Math.sin(d.angle)
          const crease=dy+.13*Math.abs(u)+.031*Math.sin(8*u)
          const buckle=Math.exp(-460*crease*crease)
          const ridge=Math.exp(-250*(crease-.097)**2)
          const folds=Math.sin(15*u-9*dy)+.31*Math.sin(32*u+36*dy)
          const compression=depth*(.174+.059*buckle-.053*ridge+.019*folds)
          const slide=(.016*folds-.068*u)*depth
          p.setXYZ(j,x-compression*Math.sin(d.angle)+slide*Math.cos(d.angle),
            y+depth*(.028*folds+.063*ridge-.032*buckle),
            z-compression*Math.cos(d.angle)-slide*Math.sin(d.angle))
          bent=true
          break
        }
      }
      if(bent) g.computeVertexNormals()
      if(saved.n) g.attributes.normal.needsUpdate=true
      p.needsUpdate=true
    }
  }
}

// Rolled paint edges and irregular, directionally streaked bare metal. The
// same metric footprint is used on bus and traffic, independent of LOD.
export const abrasionGLSL=`
  float grit(vec2 p) {
    vec3 v=fract(p.xyx*vec3(.1361,.0191,.0577));
    v+=dot(v,v.yzx+19.19);
    return fract((v.x+v.z)*v.y);
  }
  vec3 scrape(vec3 col,vec3 p,vec4 contact) {
    if(contact.w<=0.) return col;
    vec2 delta=p.xz-contact.xy;
    vec2 st=vec2(dot(delta,vec2(cos(contact.z),-sin(contact.z))),p.y-.664);
    float a=contact.w;
    float depth=length(vec3(delta,st.y*1.61));
    if(depth>.49+.75*a) return col;
    float grind=grit(floor(st*vec2(328.,467.)));
    float y=st.y+.044*sin(5.2*st.x)+.018*sin(17.*st.x)+grind*.013;
    float scratch=grit(floor(vec2(st.x*2.1,y*207.)));
    float chip=grit(floor(st*vec2(89.,128.)));
    float mask=1.-smoothstep(.06,.36+.83*a,depth+.11*chip);
    float slice=sin(y*122.+.047*grind+.18*chip);
    float cuts=smoothstep(.68,.92,grind*.065+scratch*.74+.22*chip)
      +smoothstep(.88,.991,slice)*smoothstep(.27,.68,scratch+.28*chip);
    float steel=smoothstep(.46,.86,chip*.43+scratch*.41+.13*grind);
    vec3 raw=mix(vec3(.024,.025,.03),vec3(.29,.28,.26),steel);
    float seam=abs(st.y+.031*sin(8.*st.x)+.13*abs(st.x));
    float cavity=(1.-smoothstep(0.,.058,seam+.009*chip));
    vec3 shadow=col*(1.-mask*a*(.25+.53*cavity));
    float tear=(1.-smoothstep(.001,.022,seam+.014*grind))*smoothstep(.35,.84,chip+a*.36);
    return mix(shadow,raw,clamp(mask*a*(cuts+.72*tear+.026*grind),0.,1.));
  }
`

// Laminated glass stays in the frame. Follow the curved windscreen rather
// than drawing a fixed screen overlay. Both views see the same fractures.
function fractures(bus) {
  let lines
  return damage=>{
    if(lines) lines.visible=false
    const hit=damage.find(d=>d.z<-5.78 && d.amount>.63)
    if(!hit)return
    let seed=4571+Math.round(Math.abs(hit.x)*610)
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const vertices=[],colors=[]
    const add=(x,y,value)=>{
      const h=y-1.882
      vertices.push(x,y,-5.957+.024*x*x+.021*h*h+.017*h)
      colors.push(.91*value,.97*value,value)
    }
    const centerX=T.MathUtils.clamp(hit.x,-.956,.956),centerY=1.32
    const energy=(hit.amount-.63)/.37
    const count=13
    const strands=[]
    function segment(a,b,intensity) {
      if(Math.abs(b.x)>1.138 || b.y<1.191 || b.y>2.595) return false
      add(a.x,a.y,intensity)
      add(b.x,b.y,intensity*.78)
      return true
    }
    for(let i=0;i<count;i++) {
      let angle=2*Math.PI*(i+rand()*.58)/count
      let p={x:centerX,y:centerY}
      const path=[]
      strands.push(path)
      const limit=Math.ceil(6+energy*(i%4===0?40:18)*(.5+.5*rand()))
      for(let j=0;j<limit;j++) {
        const step=.008+.00055*j+.009*rand()
        angle+=.38*(rand()-.5)
        const next={x:p.x+step*Math.cos(angle),y:p.y+step*Math.sin(angle)}
        if(!segment(p,next,(.71+.64*rand())*(1-j/limit))) break
        p=next
        path.push(p)
        if(j>3 && rand()<.11) {
          let tip=p
          const fork=angle+(rand()>.5?-.71:.66)
          for(let n=0;n<4;n++) {
            const twig={x:tip.x+.018*Math.cos(fork)+.008*(rand()-.5),y:tip.y+.021*Math.sin(fork)}
            if(!segment(tip,twig,.61-n*.13))break
            tip=twig
          }
        }
      }
    }
    for(let i=0;i<count;i++) {
      const a=strands[i],b=strands[(i+1)%count]
      for(let j=1;j<Math.min(a.length,b.length,12);j+=1+Math.floor(rand()*4)) {
        if(rand()<.79)segment(a[j],b[j],rand()*.48+.36)
      }
    }
    if(!lines) {
      lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
        transparent:true,vertexColors:true,opacity:.76,depthWrite:false
      }))
      lines.renderOrder=6
      bus.add(lines)
    }
    lines.geometry.dispose()
    lines.geometry=new T.BufferGeometry()
    lines.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    lines.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    lines.visible=true
  }
}

// Contact-local trim fragments. A ballistic trajectory with two damped
// bounces is sampled analytically, so replay and live driving agree.
export function fragments(scene) {
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({roughness:.31,metalness:.54}),96)
  const pose=new T.Object3D()
  const colors=[0x23333a,0x1a191d,0xbec7c9,0xaab6b2,0x7b2019,0x434540].map(c=>new T.Color(c))
  mesh.visible=false
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  return state=>{
    mesh.count=0
    for(let i=state.tickets.length-1;i>=0 && mesh.count<96;i--) {
      const hit=state.tickets[i],age=state.time-hit.time
      if(age>6) break
      if(!hit.strike || hit.type==='pedestrian' || hit.strength<.28)continue
      const {x,z,nx,nz,vx,vz}=hit.strike
      let seed=1009+hit.ticket*119
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
      const amount=hit.strength*(hit.ejected?.56:1)
      for(let j=0;j<amount*39 && mesh.count<96;j++) {
        const width=(j%7===0?.087:.036)*(.38+rand())*amount
        const height=.44+rand()*.53
        const vy=(rand()*4.2-1.39)*amount,drop=Math.sqrt(vy*vy+19.62*height)
        const first=(vy+drop)/9.81
        const bounce=drop*(.16+rand()*.26)
        const skip=2*bounce/9.81
        const dt=Math.max(0,age-first),u=Math.max(0,dt-skip)
        const h=age<first?height+age*(vy-4.905*age):
          dt<skip?dt*(bounce-4.905*dt):Math.max(0,u*(bounce*.27-4.905*u))
        const t=Math.min(age,first)+.6*Math.min(skip,dt)+.071*(1-Math.exp(-5.4*u))
        const out=(rand()-.28)*2.7,side=(rand()-.5)*(.93+t*9.6)
        pose.position.set(x+nz*side+t*(vx*.49+nx*out),.026+h,z-nx*side+t*(vz*.49+nz*out))
        pose.rotation.set(h>.001?t*rand()*35:0,rand()*6.28+t*8,h>.001?t*16:0)
        pose.scale.set(width,width*.164,width*.64).multiplyScalar(Math.min(1,6-age))
        pose.updateMatrix()
        mesh.setColorAt(mesh.count,colors[j%colors.length])
        mesh.setMatrixAt(mesh.count++,pose.matrix)
      }
    }
    if((mesh.visible=mesh.count>0)) {
      mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
      mesh.computeBoundingSphere()
    }
  }
}
