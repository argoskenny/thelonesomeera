import * as T from 'three'
import { group, vec, cyl, box, rod, panel, mesh, lit, flat, contact, paper, glow, egg, pi, loft, bake } from './kit.js'
import { smooth, clamp, truckPose, STOPS } from './chase.js'
import { pedestrian } from './pedestrian.js'
import { label } from './traffic.js'

const yellow=lit(0xffbb0b,.38,.29)
const steel=lit(0xb9bfc7,.32,.71)
const black=lit(0x272528,.73,.06)
const amber=flat(0xff8d0d,4.4)
const brake=flat(0xff1705,4)


export function truck(scene,a) {
  const root=group(scene)
  const shell=group(root), rigid=group(shell)
  contact(root,0,-2.26,3.71,8.29)
  const beacon=[], wheels=[]
  const loader=lit(0xfffcf0,.51,.2,a.truck)
  loader.emissiveMap=a.truck
  loader.emissive.setScalar(.37)
  loader.bumpMap=a.truck
  loader.bumpScale=.006
  const turnSignals=[],markers=[]
  box(rigid,black,0,.64,-2.96,2.29,.58,5.83,true)
  box(rigid,yellow,0,1.83,-2.52,2.53,2.23,3.89,true)
  box(rigid,yellow,0,1.66,-5.43,2.36,1.98,1.69,true)
  box(rigid,0x17263b,0,2.04,-5.49,2.39,.85,1.42,true)
  box(rigid,yellow,0,2.55,-5.49,2.42,.192,1.72,true)
  box(rigid,black,0,.54,-6.21,2.35,.31,.22,true)
  const municipal=label('環 境 清 潔 隊','#25563e','#ffc42b')
  for(const side of [-1,1]){
    for(const dz of [-.89,-1.94,-5.39]) {
      const hub=group(root,1.09*side,.484,dz)
      cyl(hub,black,0,0,0,.478,.39,pi/2)
      cyl(hub,steel,.21*side,0,0,.318,.048,pi/2)
      cyl(hub,0x37363a,.24*side,0,0,.192,.042,pi/2)
      for(let j=0;j<8;j++)cyl(hub,steel,side*.274,.142*Math.sin(j*pi/4),.142*Math.cos(j*pi/4),.023,.028,pi/2)
      bake(hub,lit(0xffffff,.52,.26))
      wheels.push(hub)
    }
    for(let j=0;j<7;j++)box(rigid,yellow,side*1.271,1.97,-.35-j*.62,.12,1.87,.1,true)
    panel(shell,municipal,side*1.339,1.99,-2.44,2.41,.49,side*pi/2)
    box(rigid,steel,side*1.28,.99,-2.71,.09,.093,3.3)
    box(rigid,black,side*1.35,1.97,-6.05,.15,.42,.15,true)
    rod(rigid,black,[side*1.35,1.82,-6.04],[side*1.15,1.51,-5.88],.037)
    rod(rigid,black,[side*1.19,1.03,-1.53],[side*1.21,2.85,-.14],.097)
    rod(rigid,steel,[side*1.29,1.15,-1.45],[side*1.29,2.77,-.21],.046)
    const x=side*1.169
    for(let i=0;i<2;i++){
      const y=i?.787:2.564
      const cx=i?x:side*1.203
      const ring=cyl(rigid,black,cx,y,.194,i?.071:.087,.043)
      ring.rotation.x=pi/2
      const lens=cyl(shell,brake,cx,y,.22,i?.057:.069,.029)
      lens.rotation.x=pi/2
      markers.push(glow(shell,0xff3010,cx,y,.254,.74,.89,1))
    }
    for(let j=0;j<3;j++)rod(rigid,steel,[side*1.257,1.13+j*.26,.085],[side*1.257,1.23+j*.26,.31],.024)
    rod(rigid,yellow,[side*1.257,1.12,.327],[side*1.257,1.94,.327],.032)
    cyl(rigid,black,side*.98,3.099,-.07,.153,.086)
    mesh(shell,loft([[0,.108,.108],[.117,.104,.104],[.15,.093,.093],[.171,.05,.05],[.174,.001,.001]],28),amber,side*.98,3.13,-.07)
    cyl(rigid,steel,side*.98,3.14,-.07,.118,.021)
    const signal=flat(0xff800a,1)
    const lamp=cyl(shell,signal,side*1.2,2.788,.192,.068,.041)
    lamp.rotation.x=pi/2
    turnSignals.push({side,signal})
    box(rigid,black,side*1.05,.34,-.296,.479,.494,.072)
    for(let j=0;j<6;j++)box(rigid,0x161922,side*(.88+j*.068),.325,-.246,.027,.407,.025)
    box(rigid,steel,side*1.048,.463,-.244,.466,.037,.042)
    for(const y of [1.245,1.82,2.286]){
      const bolt=cyl(rigid,steel,side*1.24,y,.219,.024,.036)
      bolt.rotation.x=pi/2
    }
    box(rigid,0x333238,side*.914,2.828,.197,.218,.161,.067,true)
    box(shell,flat(0xffedd6,1.94),side*.914,2.824,.242,.176,.115,.03)
    for(let j=0;j<5;j++)box(rigid,steel,side*(.848+j*.033),2.823,.263,.008,.114,.012)
    const pipe=new T.CatmullRomCurve3([vec(side*1.034,1.667,.224),vec(side*.996,2.027,.226),
      vec(side*.972,2.398,.167),vec(side*.918,2.564,.132),vec(side*.636,2.83,.097),vec(side*.654,2.955,-.062)])
    mesh(rigid,new T.TubeGeometry(pipe,24,.032,9),0x151519)
    for(let j=1;j<5;j++){
      const band=pipe.getPoint(j*.165)
      cyl(rigid,steel,...band.toArray(),.04,.036).quaternion.setFromUnitVectors(vec(0,1,0),pipe.getTangent(j*.165))
    }
    beacon.push(glow(shell,0xff9e14,side*.98,3.263,.064,1.58,1.13))
    for(let j=0;j<4;j++)box(shell,amber,side*1.33,1.08,-.44-j*.93,.041,.079,.164)
  }
  // Recess the hopper and the press behind the yellow frame rather than
  // drawing the rear decal on a closed box.
  const rear=new T.PlaneGeometry(2.61,2.54,94,92)
  const p=rear.attributes.position
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i)
    const recess=smooth((1.117-x)/.165)*smooth((.97-y)/.2)*smooth((y+.811)/.26)
    p.setZ(i,-recess*(y>.15?.24:.58))
  }
  rear.computeVertexNormals()
  panel(shell,loader,0,1.805,.175,1,1).geometry=rear
  box(rigid,black,0,.58,.244,2.62,.138,.38,true)
  box(rigid,steel,0,.659,.353,2.498,.045,.541)
  box(rigid,black,0,.61,.617,2.59,.075,.081)
  for(let j=-18;j<=18;j++) {
    box(rigid,0x353332,j*.067,.683,.419,.043,.011,.326)
    box(rigid,j%4<2?yellow:black,j*.067,.611,.66,.065,.058,.014).rotation.z=-.35
  }
  for(const side of [-1,1]){
    const loop=mesh(rigid,new T.TorusGeometry(.048,.014,8,20),0x493c35,side*.532,.792,.239)
    loop.scale.y=1.31
    box(rigid,steel,side*.532,.846,.238,.117,.04,.045)
    for(const sign of [-1,1])box(rigid,steel,side*.776+sign*.069,.992,.234,.09,.087,.089,true)
  }
  box(rigid,yellow,0,3.029,-.14,2.62,.138,.59,true)
  box(rigid,0x9e7d46,0,1.002,.138,2.232,.051,.129,true)
  box(rigid,0x222227,0,.793,.188,.465,.215,.044,true)
  panel(shell,label('KEQ-7365','#24202a','#ecebdd'),0,.79,.217,.414,.166)
  // A telescoping press with chromed rams and hinged pins.
  const press=group(shell,0,2.144,-.016)
  const pistons=[]
  const blade=a.truck.clone()
  blade.offset.set(.16,.566)
  blade.repeat.set(.68,.151)
  const edge=lit(0xebe2d7,.49,.37,blade)
  edge.emissiveMap=blade
  edge.emissive.setScalar(.19)
  box(press,edge,0,0,0,1.84,.355,.169,true)
  box(press,0x443932,0,-.171,.016,1.892,.044,.157)
  for(let i=-1;i<=1;i++){
    const x=i*.736
    cyl(rigid,0x51402b,x,2.741,.1,.083,.253)
    cyl(rigid,0xdec18c,x,2.619,.1,.088,.046)
    const shaft=cyl(shell,steel,x,2.465,.1,.045,.33)
    pistons.push(shaft)
    box(press,0x76542b,x,.105,.123,.128,.204,.133,true)
    cyl(press,black,x,.091,.201,.057,.046).rotation.x=pi/2
    cyl(press,steel,x,.091,.234,.032,.038).rotation.x=pi/2
  }
  bake(rigid,lit(0xffffff,.42,.24))
  const crew=attendant(shell,a)
  root.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return g=>{
    const path=truckPose(g.truck,g.route)
    root.position.set(path.x,0,path.z)
    root.rotation.y=path.yaw
    shell.position.y=.019*Math.sin(g.truck*3.23)
    shell.rotation.z=.013*Math.sin(g.truck*.65)
    crew(g)
    const steer=truckPose(g.truck+5,g.route).yaw-path.yaw
    shell.rotation.z+=clamp(steer,-.28,.28)*.076
    shell.rotation.x=.006*Math.sin(g.truck*1.66)+.013*clamp((g.truckSpeed-7)/4,-1,1)
    for(const {side,signal} of turnSignals){
      const alert=g.hold || steer*side<-.04
      signal.color.set(0xff7907).multiplyScalar(alert && Math.sin(g.time*10)>0?6:.42)
    }
    for(const m of markers)m.material.opacity=g.hold||g.truckSpeed<6?1.77:.64
    for(const wheel of wheels)wheel.rotation.x=-g.truck/.477
    for(let i=0;i<2;i++)beacon[i].material.opacity=.36+Math.pow((Math.cos(g.time*10+i*pi)+1)*.5,4)*3.12
    brake.color.set(0xff1705).multiplyScalar(g.hold?9:3)
    const release=g.truck-(STOPS[g.stop-1]??-50)
    const travel=.642*Math.sin(pi*clamp(release/13))
    press.position.y=2.144-travel
    press.rotation.x=-travel*.28
    for(const ram of pistons){
      ram.position.y=2.465-travel*.5
      ram.scale.y=.33+travel
    }
  }
}

function attendant(shell,a){
  const worker=group(shell,.917,.693,.467)
  worker.scale.setScalar(.946)
  const crew=pedestrian(worker,a.man)
  crew.actor.rotation.y=pi
  crew.actor.traverse(part=>{
    if(part.isMesh && /outsole|midsole|woven upper|overlays|laces|socks/i.test(part.material.name))part.visible=false
  })
  const vest=lit(0xfff5d7,.69,0,paper(768,512,(ctx,w,h)=>{
    ctx.fillStyle='#e4590b'
    ctx.fillRect(0,0,w,h)
    for(let k=0;k<=w;k+=6) {
      ctx.fillStyle='#c63f00'
      ctx.fillRect(k,0,1,h)
    }
    for(const [color,pad] of [['#ffc125',5],['#e3efb7',0]]) {
      ctx.fillStyle=color
      for(const j of [-1,1]){
        for(const x of [0,384,768])ctx.fillRect(x+68*j-14-pad,0,28+2*pad,349)
        ctx.fillRect(0,356+j*37-pad,w,32+2*pad)
      }
    }
    ctx.save()
    ctx.translate(0,247)
    ctx.fillStyle='#411b14'
    ctx.font='900 38px sans-serif'
    ctx.textAlign='center'
    ctx.fillText('清潔隊',0,0,108)
    ctx.fillText('清潔隊',768,0,108)
    ctx.restore()
    ctx.fillStyle='#19324a'
    ctx.fillRect(0,h-13,w,13)
  }))
  const jacket=mesh(worker,loft([
    [.848,.209,.163,.001],[.864,.216,.166],[.904,.201,.164],[.939,.21,.166],
    [1,.208,.163],[1.045,.201,.153],[1.083,.189,.151],[1.12,.196,.151],
    [1.183,.198,.147],[1.24,.216,.147],[1.308,.219,.144],[1.353,.219,.137],
    [1.395,.178,.116],[1.43,.098,.089]
  ],52,(p,t,v)=>{
    p.z+=.009*Math.sin(9*t+v*6)
    p.y+=.012*Math.sin(5*t+v*8)
  }),vest)
  const cap=group(worker,0,1.684,-.039)
  mesh(cap,loft([[0,.114,.121],[.017,.115,.125],[.058,.103,.117],[.09,.068,.083],[.102,.001,.001]]),0xd96112)
  egg(cap,0x522a1b,0,.103,0,.011)
  egg(cap,0xc45212,0,.015,-.119,.098,.012,.092)
  const boots=group(worker)
  for(const side of [-1,1]){
    const x=side*.137
    mesh(boots,loft([[.038,.061,.069],[.137,.05,.057],[.307,.066,.069],[.323,.069,.067]]),0x202833,x,0,-.052)
    cyl(boots,0xeff88f,x,.274,-.052,.068,.023)
    egg(boots,0x182029,x,.054,-.118,.065,.061,.157)
  }
  bake(boots,lit(0xffffff,.71))
  const arm=crew.sides[0].arm.bone
  const forearm=crew.sides[0].elbow.bone
  return g=>{
    crew.move(0,g.time,'crew')
    jacket.rotation.z=.014*Math.sin(g.time*4)
    cap.rotation.y=.18*Math.sin(g.time*.96)
    const lift=g.mode==='won'?smooth((g.time-g.finishTime)*3):smooth(g.hold*2.5)
    arm.rotateX(-lift*.97)
    arm.rotateZ(lift*.78)
    forearm.rotateX(lift*(.79+.43*Math.sin(g.time*10)))
  }
}
