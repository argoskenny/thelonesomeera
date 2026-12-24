import * as T from 'three'
import { bake, box, contact, cyl, egg, flat, group, lit, loft, mesh, pi, rod, vec } from './kit.js'
import { character, grippingHands, socket } from './pedestrian.js'
import { curbWidth, smooth } from './chase.js'

// Dimensions in metres, +Z towards the front wheel. Both the chain and
// the crank use the same 32:16 gearing as the child's pedalling motion.
const radius=.252, wheelbase=.874, crank=.108, axle=.242, spindle=-.038
const grips=[.204,.872,.205], scale=.724
const rubber=0x202127,chrome=0xc2cac7,graphite=0x3d4346,paint=0x169b9c,cream=0xffecd3

function line(parent,color,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  return mesh(parent,new T.TubeGeometry(path,points.length*4,r,7),color)
}
function ring(parent,color,r,width,x,y=0,z=0){
  const hoop=mesh(parent,new T.TorusGeometry(r,width,8,52),color,x,y,z)
  hoop.rotation.y=pi/2
  return hoop
}

function wheel(parent,z){
  const hub=group(parent,0,radius,z)
  hub.name=z>0?'FrontWheel':'RearWheel'
  const rim=group(hub),tread=group(hub)
  ring(tread,0x191c20,.231,.021,0)
  ring(rim,0x505759,.208,.011,0)
  cyl(rim,chrome,0,0,0,.017,.084,pi/2)
  for(const s of [-1,1]){
    ring(tread,0x966541,.224,.006,.016*s)
    ring(tread,0xe0d8be,.218,.002,.016*s)
    ring(rim,chrome,.211,.003,.01*s)
    cyl(rim,graphite,s*.036,0,0,.027,.004,pi/2)
  }
  for(let j=0;j<24;j++){
    const t=j*pi/12,u=t+(j%4<2?.69:-.69)
    const s=j%2?1:-1
    rod(rim,chrome,[s*.034,.023*Math.cos(u),.023*Math.sin(u)],
      [0,.202*Math.cos(t),.202*Math.sin(t)],.00136)
    if(j%12===1){
      box(rim,0xf5a723,0,.152*Math.cos(t),.152*Math.sin(t),.009,.028,.064,true).rotation.x=t
    }
  }
  cyl(rim,rubber,0,-.183,0,.003,.029)
  bake(tread,lit(0xffffff,.83))
  bake(rim,lit(0xffffff,.36,.54))
  return hub
}

function bicycle(parent){
  const frame=group(parent),hardware=group(parent),drive=group(parent,0,axle,spindle)
  const wheels=[wheel(parent,wheelbase/2),wheel(parent,-wheelbase/2)]
  const centre=[0,axle,spindle],seat=[0,.559,-.136],head=[0,.638,.286]
  const crown=[0,.528,.322]
  rod(frame,paint,centre,seat,.018)
  rod(frame,paint,centre,[0,.546,.316],.024)
  rod(frame,paint,[0,.46,-.106],[0,.609,.297],.017)
  rod(frame,paint,crown,head,.026)
  rod(frame,cream,[0,.382,.123],[0,.443,.196],.025)
  rod(frame,0xffb029,[0,.443,.196],[0,.456,.211],.025)
  rod(hardware,chrome,seat,[0,.65,-.163],.012)
  cyl(hardware,rubber,0,.558,-.136,.021,.017)
  // Padded saddle, rear reflector and handlebar stem.
  const saddle=loft([[-.105,.017,.007],[-.094,.062,.015],[-.058,.072,.021],
    [-.022,.061,.023],[.038,.028,.016],[.102,.018,.014],[.114,.002,.002]],24)
  mesh(hardware,saddle,rubber,0,.655,-.157).rotation.x=pi/2
  box(hardware,graphite,0,.592,-.176,.064,.042,.029,true)
  box(parent,flat(0xe72e14,1.35),0,.592,-.193,.056,.029,.006,true)
  rod(hardware,chrome,head,[0,.785,.241],.015)
  rod(hardware,graphite,[0,.782,.241],[0,.80,.296],.018)
  const pedals=[]
  for(const s of [1,-1]){
    const rear=[s*.051,radius,-wheelbase/2],front=[s*.044,radius,wheelbase/2]
    rod(frame,paint,centre,rear,.012)
    rod(frame,paint,rear,[s*.012,.534,-.128],.011)
    line(frame,paint,[front,[s*.045,.303,.404],[s*.042,.488,.339],[s*.012,.535,.321]],.014)
    for(const [x,y,z] of [rear,front]){
      cyl(hardware,chrome,x,y,z,.015,.034,pi/2)
      cyl(hardware,graphite,x*1.29,y,z,.01,.011,pi/2)
    }
    line(hardware,graphite,[[0,.80,.296],[s*.089,.803,.292],[s*.132,.86,.252],
      [s*.169,.872,.219],[s*.246,.872,.19]],.011)
    rod(hardware,rubber,[s*.16,.872,.222],[s*.248,.872,.189],.018)
    rod(hardware,chrome,[s*.144,.86,.251],[s*.215,.854,.25],.005)
    line(hardware,rubber,[[s*.144,.86,.255],[s*.099,.804,.39],[-s*.02,.721,.394],
      [-s*.02,.627,.322],[-s*.038,.506,.346]],.003)
    for(const z of [.384,-.369]){
      rod(hardware,graphite,[s*.036,.438,z],[s*.032,.504,z-.015],.008)
      box(hardware,rubber,s*.021,.453,z,.016,.014,.041,true)
      cyl(hardware,chrome,s*.039,.448,z,.009,.01,pi/2)
    }
    // Opposed crank arms. Each pedal can rotate independently on its pin.
    rod(drive,chrome,[s*.063,0,0],[s*.076,s*crank,0],.011)
    cyl(drive,graphite,s*.09,s*crank,0,.008,.038,pi/2)
    const pad=group(drive,s*.111,s*crank,0)
    pad.name=s>0?'LeftPedal':'RightPedal'
    box(pad,rubber,0,0,0,.083,.019,.072,true)
    box(pad,0xff9d21,s*.042,0,0,.003,.012,.05)
    pedals.push(pad)
  }
  line(hardware,rubber,[[.13,.864,.26],[.085,.76,.183],[.023,.612,.281],
    [.022,.503,-.048],[.022,.49,-.218],[.013,.504,-.384]],.003)
  // Chain case above the loaded run, with a raised lip over the sprocket.
  ring(frame,paint,.072,.007,-.064,axle,spindle)
  rod(frame,paint,[-.064,axle+.072,spindle],[-.064,radius+.041,-wheelbase/2],.009)
  cyl(hardware,graphite,0,axle,spindle,.034,.143,pi/2)
  ring(hardware,graphite,.065,.007,-.052,axle,spindle)
  ring(hardware,chrome,.0325,.004,-.052,radius,-wheelbase/2)
  for(const s of [-1,1]){
    rod(hardware,0x443e37,[-.052,axle+s*.065,spindle],[-.052,radius+s*.0325,-wheelbase/2],.0045)
    rod(drive,graphite,[-.052,.061*s,0],[-.052,-.061*s,0],.008).rotation.x=s*pi/4
  }
  cyl(hardware,chrome,.118,.877,.255,.025,.024)
  egg(hardware,graphite,.118,.89,.255,.025,.013,.025)
  box(hardware,graphite,0,.773,.294,.046,.035,.078,true)
  box(parent,flat(0xfff0bf,2),0,.773,.335,.038,.024,.006,true)
  bake(frame,lit(0xffffff,.29,.35))
  bake(hardware,lit(0xffffff,.39,.48))
  return {wheels,drive,pedals}
}

function cycleHelmet(skull){
  const cap=socket(skull)
  // Low at the back, trimmed away over the eyebrows.
  const shell=loft([[0,.12,.154],[.012,.13,.157],[.03,.134,.16],
    [.068,.124,.151],[.103,.099,.126],[.13,.061,.077],[.14,.002,.002]],40,
    (p,t,u)=>{p.y+=.035*Math.cos(t)*(1-u)})
  mesh(cap,shell,0xffbf19,0,.131,.036)
  mesh(cap,shell,0x24313c,0,.119,.036).scale.set(.983,.95,.986)
  egg(cap,0x263442,0,.161,.171,.098,.009,.056).rotation.x=.104
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const vent=egg(cap,0x2b3238,s*(.042+.036*j),.264-.014*j-.01*j*j,.039,
        .013,.006,.064-j*.005)
      vent.rotation.z=-s*(.27+j*.336)
      vent.rotation.x=-.033
    }
    egg(cap,0xffefca,s*.125,.177,.043,.009,.008,.053).rotation.x=-.242
    line(cap,0x242c36,[[s*.101,.145,-.031],[s*.103,.073,.016],[s*.092,.035,.056],[s*.105,.136,.09]],.006)
    line(cap,0x242c36,[[s*.092,.035,.056],[s*.068,.015,.084],[0,.018,.096]],.006)
    box(cap,0x283d45,s*.095,.04,.049,.014,.019,.02,true)
  }
  bake(cap,lit(0xffffff,.4,.14))
}

function schoolBag(spine){
  const pack=socket(spine)
  const navy=0x192c52,red=0xca3024
  // Canvas satchel and a smaller zip pocket on the back.
  mesh(pack,loft([[-.041,.139,.071],[-.03,.175,.091],[.034,.184,.097],
    [.306,.167,.086],[.369,.148,.071],[.408,.092,.052],[.422,.012,.009]],32),
    red,0,0,-.206)
  box(pack,navy,0,.078,-.291,.291,.196,.077,true)
  box(pack,0xd1dae0,0,.065,-.332,.267,.024,.006,true)
  box(pack,0xf6be26,0,.11,-.332,.073,.043,.006,true)
  line(pack,navy,[[-.065,.381,-.197],[-.045,.452,-.203],[.045,.452,-.203],[.065,.381,-.197]],.012)
  for(const s of [-1,1]){
    line(pack,navy,[[s*.115,.297,-.204],[s*.128,.366,-.098],[s*.117,.396,.04],
      [s*.114,.323,.111],[s*.13,.171,.113],[s*.168,.06,-.042],[s*.144,.017,-.17]],.023)
    line(pack,navy,[[s*.173,.016,-.213],[s*.167,.281,-.21],[s*.126,.384,-.208],[0,.419,-.202]],.006)
    box(pack,0xe1e7d2,s*.113,.285,.135,.045,.024,.006,true)
    box(pack,0x192640,s*.168,.094,-.193,.051,.177,.134,true)
    box(pack,0xcbd4cd,s*.192,.077,-.193,.01,.02,.109)
  }
  cyl(pack,0x4392ac,-.166,.207,-.19,.042,.104)
  cyl(pack,cream,-.166,.267,-.19,.041,.024)
  cyl(pack,navy,-.166,.285,-.19,.022,.015)
  bake(pack,lit(0xffffff,.79))
  return pack
}

function uniform(rig){
  // Keep the woven shirt's original folds. Shorten the jaw and broaden
  // the cheek line before skinning, without altering the shared adult mesh.
  rig.skull.bone.position.multiplyScalar(.51)
  rig.skull.bone.scale.multiplyScalar(1.29)
  rig.actor.traverse(o=>{
    if(!o.isSkinnedMesh||!o.material.map)return
    const g=o.geometry.clone(),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      if(y<1.447)continue
      const face=smooth((y-1.447)/.061)*(1-smooth((y-1.51)/.112))
      p.setY(i,y+.026*face)
      p.setX(i,p.getX(i)*(1+.145*face))
    }
    g.computeVertexNormals()
    o.geometry=g
    o.material=o.material.clone()
    o.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 schoolWear;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        schoolWear=position;
      `)
      shader.fragmentShader='varying vec3 schoolWear;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float y=schoolWear.y;
        if(y>.977 && y<1.449 && (y>1.184 || abs(schoolWear.x)<.207)){
          float fold=diffuseColor.r;
          vec3 cotton=vec3(.88,1.15,1.38);
          if(y<1.23 || y>1.395)cotton=vec3(.025,.14,.43);
          if(y>1.244 && y<1.29)cotton=vec3(.012,.32,.65);
          diffuseColor.rgb=fold*cotton;
        }
      `)
    }
  })
}

export function cyclist(root,a){
  const bike=group(root)
  const {wheels,drive,pedals}=bicycle(bike)
  const rig=character(bike,a.man)
  const {actor,spine,skull,sides}=rig
  const hands=grippingHands(rig,[1,-1])
  for(const [i,hand] of hands.entries()){
    const wrist=group(hand,0,.02,-.062)
    wrist.rotation.x=-.22
    egg(wrist,0xddaa8b,0,0,-.023,.036,.034,.058)
    cyl(wrist,i?0x224f70:0xfbb131,0,0,-.08,.041,.034).rotation.x=pi/2
  }
  uniform(rig)
  cycleHelmet(skull)
  const pack=schoolBag(spine)
  actor.scale.setScalar(scale)
  actor.position.set(0,.765-.943*scale,-.164-.064*scale)
  const local=(n,key)=>(n-actor.position[key])/scale
  contact(root,0,0,.84,1.975)
  for(const s of [-1,1])contact(root,0,s*wheelbase/2,.263,.49)

  return (t,d,o,gap,p)=>{
    const metres=curbWidth(o.s)-.81-o.dir*p.x
    const moving=smooth(metres/.5)
    const spin=metres/radius
    const phase=spin/2+.63
    const sway=Math.sin(phase)*moving
    for(const w of wheels)w.rotation.x=spin
    drive.rotation.x=phase
    const waiting=1-moving
    bike.rotation.z=.119*waiting+.022*sway
    pack.rotation.z=.027*Math.sin(phase-.38)*moving
    rig.pose(.011*sway-.038*waiting,.006*Math.sin(2*phase)*moving-.017*waiting,0,0,-sway*.042,
      .33+.012*Math.sin(phase*2)*moving,.046*sway,.013*Math.cos(3*t),
      .43*o.dir*waiting+.051*Math.sin(t*2.7))
    for(const [i,side] of sides.entries()){
      const s=side.sign
      const hand=hands[i]
      hand.position.set(s*grips[0]/scale,local(grips[1],'y'),local(grips[2],'z'))
      hand.rotation.y=.35*s
      rig.grasp(side,hand.position.x-s*.019,hand.position.y+.024,hand.position.z-.07,.56)
      // The sole pitches a little at the bottom of the power stroke.
      // Solve back from the pedal to the ankle, not the other way round.
      const pitch=.072-.134*s*Math.cos(phase)
      pedals[i].rotation.x=pitch-phase
      const y=axle+s*crank*Math.cos(phase)+.01
      const z=spindle+s*crank*Math.sin(phase)
      const height=.123*scale,ball=.101*scale
      const footY=y+height*Math.cos(pitch)+ball*Math.sin(pitch)
      const footZ=z+height*Math.sin(pitch)-ball*Math.cos(pitch)
      // At the kerb the bike tips towards the supporting foot. Push
      // off, lift the toe past the crank and settle onto the pedal.
      const rest=s<0?waiting:0
      const lift=4*rest*(1-rest)
      rig.leg(side,(s*.099-.072*rest-.068*lift)/scale,
        local(footY+(.186-footY)*rest+.061*lift,'y'),
        local(footZ+(-.171-footZ)*rest,'z'),pitch+(.881-pitch)*rest,.09)
    }
  }
}
