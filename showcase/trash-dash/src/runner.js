import * as T from 'three'
import { vec, mesh, lit, group, box, egg, loft, contact, pi, point, place, rng, bake } from './kit.js'
import { smooth, clamp } from './chase.js'

import { footfall, solveLeg, loadMotion } from './motion.js'

const plastic=lit(0x1c2028,.295,.135)
plastic.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor+=.065*sin(vViewPosition.y*170.+vViewPosition.x*93.);
  `)
}
const skin=lit(0xbe7954,.56)
skin.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=vec3(.115,.031,.013)*rim;
    #include <opaque_fragment>
  `)
}
const indigo=lit(0x233049,.82)
indigo.onBeforeCompile=s=>{
  s.defines={...s.defines,USE_UV:1}
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float stripe=abs(abs(vUv.x-.5)-.25);
    float tape=1.-smoothstep(.008,.012,stripe);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.39,.46),tape*.7);
    if(vUv.y<.117) diffuseColor.rgb*=.58;
    if(abs(vUv.y-.118)<.007) diffuseColor.rgb+=.12;
  `)
}
const rubber=lit(0x18489b,.55)
const sole=lit(0xbcb5a5,.72)
const hair=lit(0x171315,.53)
const creases=(p,t,v)=>{
  const a=.006*Math.sin(11*t+v*3.25)*(.48+v)
  p.z+=a*Math.cos(t)
  p.x+=a*Math.sin(t)
  p.y+=.007*Math.sin(7*t+v*2.34)
}

const bagGeo=loft([
  [-.556,.005,.005],[-.542,.105,.116],[-.521,.164,.178],[-.49,.195,.195],
  [-.457,.215,.22],[-.43,.224,.227],[-.398,.221,.233],[-.365,.212,.229],
  [-.335,.215,.228],[-.294,.192,.212],[-.272,.181,.197],[-.245,.169,.179],
  [-.19,.128,.133],[-.111,.065,.073],[-.065,.023,.022],[-.013,.028,.021],
  [.017,.005,.004]
],72,(p,t,v)=>{
  const folds=.042*Math.sin(t*8+v)+.048*Math.cos(t*17-v*1.7)+.015*Math.cos(t*26)
  const lump=Math.sin(t*3+v*12)*.021+Math.sin(t*5-v*14)*.016
  const warp=folds*(.09+.14*v)+lump*Math.sin(v*pi)
  p.x+=warp*Math.sin(t)
  p.z+=warp*Math.cos(t)
  p.y+=.013*Math.cos(t*6+v*8)*Math.sin(v*pi)
})
export function bag(parent) {
  const g=group(parent)
  mesh(g,bagGeo,plastic)
  egg(g,plastic,0,-.061,0,.052,.035,.039)
  for (let i of [-1,1]){
    const knot=mesh(g,new T.TorusGeometry(.04,.013,6,16),plastic,i*.034,-.031,0)
    knot.scale.y=.62
    knot.rotation.z=i*.45
  }
  return g
}

function head(root,a) {
  // Reuse the textured PLATEAU head at bind pose. Keep the T-shirt and shoes
  // on background walkers only. The runner has a separate articulated suit.
  let face
  a.man.scene.traverse(o=>{ if(o.isMesh && o.material.map) face=o })
  const geom=face.geometry.clone(), index=geom.index, p=geom.attributes.position, kept=[]
  for (let i=0;i<index.count;i+=3) {
    const tri=[index.getX(i),index.getX(i+1),index.getX(i+2)]
    if(tri.every(j=>p.getY(j)>1.49&&Math.abs(p.getX(j))<.134))kept.push(...tri)
  }
  geom.setIndex(kept)
  geom.translate(0,-1.475,-.065)
  const h=mesh(root,geom,face.material.clone())
  h.rotation.y=pi
  h.scale.setScalar(1.035)
  for(const side of [-1,1]){
    egg(root,skin,side*.092,.116,.009,.014,.037,.021).rotation.z=-side*.16
    egg(root,0x914a36,side*.099,.118,.023,.008,.022,.009)
  }
  const r=rng(776)
  const locks=group(root)
  egg(locks,hair,0,.193,.014,.099,.094,.105)
  for(let j=0;j<276;j++) {
    const t=r()*pi*2,f=r()*1.57
    const length=.029+r()*.043
    const x=.088*Math.cos(t)*Math.cos(f),z=.102*Math.sin(t)*Math.cos(f)
    const y=.189+.086*Math.sin(f)
    const l=mesh(locks,new T.ConeGeometry(.006+r()*.008,length,5),j%3?hair:0x271e1b,x,y,z+.021)
    l.rotation.x=1.9-1.6*f+r()*.64
    l.rotation.z=-x*4+r()*.8
  }
  bake(locks,lit(0xffffff,.42))
}

// A continuous anatomical base under a ribbed, bound cotton singlet.
function shirt(parent,a) {
  const back=(v,t,h)=>{
    const rear=Math.max(0,Math.cos(t))
    const blade=Math.exp(-((v.y-.364)**2)/.006)
    v.z+=rear*(.017*blade*Math.sin(t*3)**2-.012*Math.exp(-v.x*v.x/.00075))
    v.z-=.026*smooth((v.y-.443)/.15)
    v.x+=.004*Math.sin(t*4)*Math.sin(h*pi)
  }
  mesh(parent,loft([
    [.101,.149,.094],[.205,.158,.101],[.264,.168,.102],[.309,.18,.111],
    [.358,.198,.114],[.396,.212,.106],[.421,.221,.093],[.449,.209,.08],
    [.464,.183,.077],[.476,.142,.076],[.487,.101,.069],[.509,.076,.066],
    [.535,.065,.065],[.592,.061,.067],[.629,.068,.065]
  ],72,back),skin)
  const fabric=lit(0xfff9ed,.81,0,a.jersey)
  a.jersey.repeat.set(1.5,1)
  fabric.bumpMap=a.jersey
  fabric.bumpScale=.0015
  const shape=[
    [-.081,.209,.151,.014],[-.074,.212,.153,.014],[-.063,.211,.151,.014],
    [-.028,.205,.145,.017],[.009,.191,.134,.016],[.022,.193,.135,.014],
    [.047,.187,.123,.017],[.072,.173,.119,.011],[.092,.18,.119,.01],
    [.116,.171,.114,.006],[.151,.166,.109],[.182,.17,.112],
    [.212,.167,.11],[.246,.176,.115],[.271,.182,.116],[.296,.188,.12],
    [.334,.203,.125],[.365,.213,.124],[.394,.221,.117],[.428,.228,.104],
    [.452,.22,.094],[.469,.199,.085],[.48,.159,.082],[.493,.12,.072],
    [.506,.089,.065],[.512,.074,.057]
  ]
  const geometry=loft(shape,104,(v,t,h,i)=>{
    if(i>12)back(v,t,h)
    const loose=1-smooth((v.y-.035)/.27)
    const f=(.0045*Math.sin(9*t-h*9)+.004*Math.sin(17*t+h*6)+.002*Math.sin(24*t-h*10))*loose
    v.x+=f*Math.sin(t)
    v.z+=f*Math.cos(t)
    v.y+=loose*(.011*Math.sin(3*t+h*11)+.01*Math.cos(t)+.004*Math.sin(11*t+h*3))
  })
  const p=geometry.attributes.position, attr=new Float32Array(p.count)
  const drift=p.clone()
  for(let j=0;j<p.count;j++){
    const x=Math.abs(p.getX(j)),y=p.getY(j),z=p.getZ(j)
    const opening=.188-.058*Math.sin(clamp((y-.249)*4.45)*pi)
    const neck=.511-(z>0?.155:.168)*Math.exp(-x*x/.0069)
    const edge=Math.min(y<.245?.09:opening-x, neck-y+smooth((x-.06)/.048)*.12)
    attr[j]=edge
    const loose=(1-smooth((y+.08)/.32))
    drift.setXYZ(j,p.getX(j)+.017*loose,y+.021*Math.sin(p.getX(j)*20+y*18)*loose,z+.022*loose)
  }
  geometry.setAttribute('edge',new T.BufferAttribute(attr,1))
  geometry.morphAttributes.position=[drift]
  fabric.onBeforeCompile=s=>{
    s.vertexShader='attribute float edge; varying float vEdge;\n'+s.vertexShader.replace('void main() {','void main() { vEdge=edge;')
    s.fragmentShader='varying float vEdge;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(vEdge<0.) discard;
      float rim=smoothstep(.001,.004,vEdge)*(1.-smoothstep(.011,.016,vEdge));
      float rib=sin(vMapUv.x*940.+sin(vMapUv.y*14.)*2.);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.945+.045*rib),vec3(.99,.965,.89),rim);
      diffuseColor.rgb*=1.-.22*exp(-abs(vEdge-.014)*460.);
      if(vMapUv.y<.066)diffuseColor.rgb*=.84;
    `)
  }
  const cloth=mesh(parent,geometry,fabric)
  cloth.castShadow=false
  return cloth
}

function sandal(parent,side) {
  const slipper=group(parent,0,-.083,-.063)
  const profile=[
    [-.151,.005,.004],[-.145,.046,.015],[-.124,.061,.019],
    [-.08,.066,.02],[-.008,.057,.021],[.053,.056,.023],
    [.116,.049,.022],[.139,.027,.018],[.144,.007,.006]
  ]
  const shoe=mesh(slipper,loft(profile),rubber)
  shoe.rotation.x=pi/2
  const trim=shoe.clone()
  trim.material=sole
  trim.position.y=-.011
  trim.scale.set(.978,1,.64)
  slipper.add(trim)
  for(let j=-6;j<=6;j++) {
    for(const sign of [-1,1])box(slipper,0x374564,.021*sign,-.024,j*.018,.039,.004,.004).rotation.y=.27*sign
  }
  egg(parent,skin,0,-.032,-.056,.049,.047,.122)
  egg(parent,skin,0,-.018,.026,.044,.052,.047)
  for(let j=0;j<5;j++)egg(parent,skin,(j-2)*side*.021,-.046,-.18+j*.005,.012,.016,.022)
  for (let j=0;j<3;j++) {
    const stripe=mesh(slipper,new T.CylinderGeometry(.063,.063,.029,20,1,true,-pi/2,pi),j===1?sole:rubber,0,.022,-.065+j*.028)
    stripe.rotation.x=-pi/2
    stripe.scale.z=1.036
  }
  return bake(slipper,lit(0xffffff,.54))
}

// Blend rings through the joint about one pivot. Interpolating the bend
// angle maintains the cross-section at deep knee and elbow flexion.
function continuousLimb(parent,joint,rows) {
  const geo=loft(rows,36)
  const p=geo.attributes.position,n=geo.attributes.normal
  const rest=p.array.slice(),normals=n.array.slice()
  const weights=rows.map(([y])=>smooth((joint+.076-y)/.152))
  p.setUsage(T.DynamicDrawUsage)
  n.setUsage(T.DynamicDrawUsage)
  const surface=mesh(parent,geo,skin)
  surface.frustumCulled=false
  return angle=>{
    for(let row=0;row<rows.length;row++){
      if(!weights[row])break
      const theta=angle*weights[row],c=Math.cos(theta),s=Math.sin(theta)
      for(let i=row*37;i<row*37+37;i++){
        const j=i*3+1
        const y=rest[j]-joint,z=rest[j+1]
        p.setY(i,joint+c*y-s*z).setZ(i,s*y+c*z)
        n.setY(i,c*normals[j]-s*normals[j+1]).setZ(i,s*normals[j]+c*normals[j+1])
      }
    }
    p.needsUpdate=n.needsUpdate=true
  }
}

function limb(body,torso,side) {
  const thigh=group(body,side*.095,0,0)
  mesh(thigh,loft([[-.292,.097,.103],[-.284,.105,.108],[-.267,.104,.107],[-.24,.099,.105],[-.216,.105,.108],
    [-.19,.1,.113,.009],[-.11,.099,.115,.014],[-.04,.09,.102,.014],[.016,.084,.094]],36,creases),indigo)
  const shin=group(thigh,0,-.416,0)
  const knee=continuousLimb(thigh,-.416,[
    [-.84,.028,.028],[-.81,.037,.043],[-.789,.036,.041],[-.752,.031,.04,.005],
    [-.721,.035,.041,.006],[-.686,.041,.051,.014],[-.66,.048,.058,.018],
    [-.606,.056,.069,.021,side*.004],[-.579,.061,.072,.023,side*.005],
    [-.536,.059,.063,.017],[-.504,.057,.059,.011],[-.476,.055,.052,.005],
    [-.454,.056,.056,-.003],[-.432,.059,.061,-.008],[-.416,.062,.067,-.008],
    [-.398,.063,.069,-.008],[-.38,.064,.07,-.004],[-.36,.068,.071],
    [-.326,.076,.08],[-.262,.084,.086],[-.21,.083,.084]
  ])
  const foot=group(shin,0,-.4,0)
  const shoe=sandal(foot,side)
  const upper=group(torso,side*.199,.418,0)
  const lower=group(upper,0,-.29,0)
  const elbow=continuousLimb(upper,-.29,[
    [-.59,.036,.032],[-.552,.032,.028],[-.527,.029,.028],[-.492,.032,.031],
    [-.434,.038,.042],[-.387,.049,.048,.002],[-.351,.051,.05,.002],
    [-.327,.049,.048],[-.31,.045,.045,.003],[-.29,.043,.046,.006],
    [-.271,.042,.046,.006],[-.246,.046,.052,.006],[-.218,.05,.058,.006],
    [-.192,.055,.065,.006],[-.147,.057,.071],[-.096,.054,.063],[-.068,.059,.068,.005],
    [-.028,.071,.077,.007],[.015,.067,.072,.005],[.043,.053,.057],[.056,.029,.032],[.059,.012,.013]
  ])
  const hand=group(lower,0,-.294,0)
  egg(hand,skin,0,0,0,.043,.064,.044)
  for(let j=0;j<4;j++)egg(hand,skin,-.015*side,-.037,(j-1.5)*.023,.026,.03,.013)
  egg(hand,skin,-side*.027,.003,-.029,.017,.036,.02).rotation.x=.61
  const sack=bag(hand)
  const wrapping=sack.children[0]
  // Stretch and dent the sack on impact while its handle stays in the fist.
  wrapping.geometry=bagGeo.clone()
  const pos=wrapping.geometry.attributes.position
  const squeezed=pos.clone(), ripped=pos.clone()
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
    const weight=clamp((-y-.055)*2.1)
    squeezed.setXYZ(i,x*(1-.09*weight),y+weight*.009,z+.064*weight**2)
    const lip=weight*smooth((z+.04)/.2)*Math.exp(-x*x*120)
    ripped.setXYZ(i,x+Math.sign(x)*lip*.08,y+lip*.19,z-lip*.19)
  }
  wrapping.geometry.morphAttributes.position=[squeezed,ripped]
  wrapping.updateMorphTargets()
  return {side,knee,elbow,thigh,shin,foot,shoe,upper,lower,hand,sack,flex:wrapping.morphTargetInfluences,motion:loadMotion(side)}
}

export function runner(scene,a) {
  const root=group(scene), shadow=contact(root,0,0,1.42,1.4), body=group(root)
  const torso=group(body),pants=group(body)
  const cloth=shirt(torso,a)
  mesh(pants,loft([[-.155,.157,.105,.018],[-.117,.184,.123,.026],
    [-.071,.194,.127,.023],[-.035,.193,.131,.017],[.045,.153,.114]],40,creases),lit(0x192743,.79))
  const neck=group(torso,0,.508,-.036)
  head(neck,a)
  const arms=[limb(body,torso,-1),limb(body,torso,1)]
  body.traverse(o=>{ if(o.isMesh)o.castShadow=true })
  cloth.castShadow=false
  const grip=vec(),orientation=new T.Quaternion(),relative=new T.Quaternion(),rotation=new T.Euler()
  const projectile=bag(scene)
  const debris=[], r=rng(7)
  const airborne=arms[0].shoe.clone()
  scene.add(airborne)
  airborne.visible=false
  for(let i=0;i<22;i++) {
    const o=mesh(scene,i%2?new T.CylinderGeometry(.038,.034,.117,10):new T.BoxGeometry(.098,.008,.122),
      [0xf9d46b,0xf63229,0xe7eeea,0x3cc384,0xcfd1d7][i%5])
    o.visible=false
    debris.push({o,v:vec()})
  }
  const spray=new T.BufferGeometry(), coords=new Float32Array(3*86)
  spray.setAttribute('position',new T.BufferAttribute(coords,3))
  const drops=new T.Points(spray,new T.PointsMaterial({size:.022,color:0xf4ebd8,transparent:true,opacity:.7,depthWrite:false}))
  root.add(drops)
  drops.frustumCulled=false
  let spill=-99, fall=-99, start=vec(), last=-1, flightOrigin=vec()
  function animate(g,dt) {
    const reset=g.time<last || dt===0
    const interval=reset?0:Math.min(.1,g.time-last)
    if(reset)spill=fall=-99
    last=g.time
    place(root,g.s,g.x)
    const f=g.phase, stride=clamp(g.speed/4), air=smooth(g.height/.82), skid=g.slide, hit=clamp((g.hit-.49)*1.25)
    const end=g.mode!=='run'?clamp((g.time-g.finishTime)*1.7):0, win=g.mode==='won'?end:0
    const drive=clamp((g.speed-7.2)/3.5)
    const lean=(-.168*stride-.122*drive-.51*hit)*(1-skid)+skid*.84-.62*(end-win)
    const launch=g.flight?Math.sin(clamp(g.flight.t/.58)*pi):0
    const walk=(1-air)*(1-skid)*stride
    const bounce=(.039-.039*Math.cos(2*f))*walk
    const tired=(1-g.stamina/100)
    const breath=Math.sin(g.time*(4.3+tired*1.5))
    const hips=.914-.086*walk+bounce+g.height-.67*skid-.098*hit+.006*breath*(1-walk)
    const turn=clamp(g.vx/10,-1,1)
    const pelvis=-.106*Math.sin(f-.23)*walk
    const weightShift=g.bags===1?-.035:0
    body.position.set(Math.cos(f)*.029*walk+weightShift,hips,0)
    torso.rotation.set(lean-.03*tired+.024*Math.sin(f*2-.3)*walk-.008*breath,
      .181*Math.sin(f-.27)*walk-.34*hit-.22*turn-.23*skid+launch*.38*(g.flight?.hand??0),
      .062*Math.cos(f-.31)*walk-.31*turn-.086*skid+hit*.235*Math.sin(g.time*18)+weightShift,'YXZ')
    pants.rotation.y=pelvis
    cloth.morphTargetInfluences[0]=.52*Math.sin(f+.36)*walk+.34*drive
    neck.rotation.set(-lean*.74-.031*Math.cos(2*f)*walk,-.144*Math.sin(f-.3)*walk-.11*turn,-torso.rotation.z*.61)
    for(const arm of arms) {
      const {side,thigh,shin,foot,upper,lower,hand,sack,shoe}=arm
      const t=f+(side===1?0:pi)
      const ankle=footfall(t,g.speed)
      thigh.position.z=-side*.095*Math.sin(pelvis)
      const reach=solveLeg(hips-ankle.y,ankle.z-thigh.position.z)
      const tucked=side===-1
      const slideLeg=solveLeg(.105,tucked?-.46:-.789)
      const hip=reach.hip*walk+air*(side>0?1.16:-.28)+skid*slideLeg.hip+hit*side*.26+.08*(1-stride)
      const bend=reach.knee*walk+.161*(1-stride)+air*(side>0?.94:1.47)+skid*slideLeg.knee
      thigh.rotation.set(hip,.034*side,side*(.043+.128*skid-.092*walk*Math.cos(t))-.11*turn,'ZXY')
      shin.rotation.x=-bend
      arm.knee(-bend)
      foot.rotation.set(-hip+bend+ankle.pitch*walk-.45*air+(tucked?.46:1.06)*skid,-side*.094,0)
      const flap=smooth((-ankle.pitch-.13)/1.2)*walk
      shoe.rotation.x=-flap*.25
      shoe.position.y=-.083-.023*flap
      const fling=launch*(g.flight?.hand===side?1:0)
      const loaded=side<0?g.bags>0:g.bags>1
      const pump=Math.sin(t-.22)*walk
      upper.rotation.set((loaded?.37:.65)*pump-(loaded?.32:.56)+hit*.61+fling*2.14+win*2.48-lean*.65,
        -.081*side*pump+skid*(tucked?-.37:.31),side*(.24+.072*walk+.045*drive+.49*air+.73*hit+skid*(tucked?1.069:1.32)+fling*.38+win*.46))
      lower.rotation.x=(loaded?.42:1.05)+.13*pump+.36*hit+.18*drive+skid*(tucked?1.42:.766)
      arm.elbow(lower.rotation.x)
      hand.rotation.set(-.16-.125*pump,side*.17,-side*.088)
      sack.visible=loaded && !(g.flight?.hand===side && g.flight.t>.105)
      if(sack.visible) {
        hand.getWorldPosition(grip)
        if(g.flight?.hand===side)flightOrigin.copy(grip)
        root.worldToLocal(grip)
        const flight=arm.motion({x:grip.x,y:grip.y,z:grip.z,lateral:g.vx,speed:g.speed},interval,reset||!arm.held)
        const angle=flight.x*(1-.72*skid)-.17*air-1.02*skid
        const swing=side*Math.max(.09,.245+side*flight.z+.42*skid)
        const local=hand.getWorldQuaternion(orientation).invert().multiply(root.quaternion)
        sack.quaternion.copy(local).multiply(relative.setFromEuler(rotation.set(angle,flight.twist+side*.16,swing)))
        arm.flex[0]=clamp(flight.twist*2.1+.4,-.8,1)
        arm.flex[1]=side<0?clamp(1-(g.time-spill)*.78):0
        // Keep the full, soft bottom clear of the road when leaning or
        // braking. A dragging load flattens and bulges at the sides.
        const up=Math.abs(Math.cos(angle)*Math.cos(swing))
        const maxLength=(grip.y-.035-.166*Math.sqrt(Math.max(0,1-up*up)))/(.558*Math.max(.31,up))
        const stretch=clamp(1.056+flight.elong,.56,Math.min(1.19,Math.max(.56,maxLength)))
        sack.scale.set(1.105/Math.sqrt(stretch),stretch,1.04/Math.sqrt(stretch))
      }
      arm.held=sack.visible
      if(side===-1)shoe.visible=g.time-fall>1.1
    }
    projectile.visible=!!g.flight && g.flight.t>.105
    if(projectile.visible) {
      const t=clamp((g.flight.t-.105)/.58)
      if(flightOrigin.lengthSq()===0)flightOrigin.copy(point(g.s,g.x,1.15))
      const dest=point(g.truck+.17,g.flight.aim,1.39)
      if(!g.flight.good){dest.y=.26;dest.addScaledVector(root.localToWorld(vec(Math.sign(g.flight.aim),0,0)).sub(root.position),.9)}
      projectile.position.lerpVectors(flightOrigin,dest,t)
      projectile.position.y+=5.5*t*(1-t)
      projectile.rotation.set(t*pi*2,t,0)
    }
    if(g.events.includes('stumble')||g.events.includes('split')) {
      fall=g.time
      start.copy(point(g.s,g.x-.24,.15))
    }
    const ft=g.time-fall
    airborne.visible=ft<1.08
    if(airborne.visible){
      airborne.position.copy(start).add(vec(-1.35*ft,Math.abs(Math.sin(ft*pi*1.35))*(1.4-ft),-ft*.48).applyQuaternion(root.quaternion))
      airborne.rotation.set(8*ft,5*ft,2*ft)
    }
    if(g.events.includes('split')||g.events.includes('won')){
      spill=g.time
      for(const {o,v} of debris) {
        o.position.copy(point(g.s,g.x+(g.mode==='won'?0:-.58),g.mode==='won'?2:.68))
        v.set((r()-.5)*4.1,1.3+r()*3.2,(r()-.5)*5)
      }
    }
    for (const {o,v} of debris) {
      o.visible=g.time-spill<1.98
      if(!o.visible)continue
      o.position.addScaledVector(v,dt)
      v.y-=10*dt
      if(o.position.y<.07){o.position.y=.07;v.y*=-.41;v.x*=.81;v.z*=.86}
      o.rotation.z+=v.x*dt*5
      o.rotation.x+=v.y*dt*4
    }
    drops.visible=g.height<.32&&stride>.36
    if(drops.visible) {
      for(let i=0;i<86;i++) {
        const step=f/pi+.036
        const t=clamp(((step%1)-.12*(i%13)/13)*1.3)
        const side=Math.floor(step)%2?-1:1
        coords[3*i]=Math.sin(i*56)*(.059+.285*t)+.097*side
        coords[3*i+1]=(.114+.097*Math.sin(i*78))*Math.sin(t*pi)-.009
        coords[3*i+2]=-.11+t*(1.29+.47*Math.cos(i*63))
      }
      spray.attributes.position.needsUpdate=true
    }
    shadow.scale.set(1.42+air,.98+air,1)
  }
  return animate
}
