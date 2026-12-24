import * as T from 'three'
import { group, mesh, box, cyl, rod, loft, bake, paper, panel, contact, flat, lit, rng, glow, pi } from './kit.js'

const orange=0xa93d1c,rubber=0x232323,metal=0x898b85
let stripe,marking
function scuff(c,w,h,r){
  for(let i=0;i<4500;i++){
    const x=w*r(),y=h*r()
    const size=1+3*r()**4
    c.fillStyle=r()>.3?'#32170936':'#fbdcaa56'
    c.fillRect(x,y,size*r()*3,size)
  }
  for(let i=0;i<140;i++){
    const x=w*r(),y=h*r()
    c.strokeStyle=r()>.36?'#2719176e':'#ffefd758'
    c.lineWidth=r()*2+.3
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(x+70*r(),y+r()*8-4)
    c.stroke()
  }
}

function reflectiveStrip(){
  return paper(1536,256,(c,w,h)=>{
    const r=rng(789)
    c.fillStyle='#e6dfd0'
    c.fillRect(0,0,w,h)
    for(let i=-1;i<10;i++){
      const x=i*178
      c.fillStyle='#bd3018'
      c.beginPath()
      c.moveTo(x,h);c.lineTo(x+93,h);c.lineTo(x+251,0);c.lineTo(x+158,0);c.fill()
    }
    const shade=c.createLinearGradient(0,0,0,h)
    for(const [t,color] of [[0,'#30180399'],[.065,'#fffac73a'],[.46,'#dfc59209'],[.94,'#2e16082c'],[1,'#321709b9']])shade.addColorStop(t,color)
    c.fillStyle=shade
    c.fillRect(0,0,w,h)
    for(let i=0;i<80;i++){
      c.fillStyle='#41241022'
      c.fillRect(r()*w,0,1+r()*7,h*r()*.72)
    }
    scuff(c,w,h,r)
  })
}

function placard(){
  return paper(768,256,(c,w,h)=>{
    const r=rng(808)
    c.fillStyle='#e2b342'
    c.fillRect(0,0,w,h)
    c.fillStyle=c.strokeStyle='#291e17'
    c.lineWidth=6
    c.strokeRect(10,10,w-20,h-20)
    c.textAlign='center'
    c.font='900 157px sans-serif'
    c.fillText('道路施工',w/2,166,w-42)
    c.font='bold 44px sans-serif'
    c.fillText('路 面 養 護　　減 速 慢 行',w/2,225,w-56)
    scuff(c,w,h,r)
  })
}

export function barricade(root,a){
  const frame=group(root),joints=group(root),supports=group(root)
  const r=rng(332)
  stripe??=reflectiveStrip()
  marking??=placard()
  const reflector=lit(0xffffff,.47,.16,stripe)
  reflector.emissiveMap=stripe
  reflector.emissive.setHex(0xffe0c2)
  reflector.emissiveIntensity=.44
  reflector.roughnessMap=a.brushed
  // Galvanised folding A-frames. Each side carries its hinge, limiting
  // chain and rubber pads, with the two sign boards bolted to the rails.
  for(const k of [-1,1]){
    box(joints,0x6e6456,0,.296,k*.139,1.188,.038,.03)
    box(joints,0x524932,0,.503,k*.074,1.188,.059,.032)
  }
  for(const s of [-1,1]){
    const x=.574*s
    for(const k of [-1,1]){
      const z=k*.224,u=x+k*.019
      const foot=box(supports,rubber,u,.032,z,.11,.051,.086,true)
      foot.rotation.y=k*.041
      const tube=box(frame,orange,u,.365,.117*k,.045,.709,.043)
      tube.rotation.x=-k*.307
      box(frame,0x7a3118,u,.08,z*.948,.057,.059,.054).rotation.x=-k*.307
      box(joints,metal,u,.546,k*.056,.049,.151,.049).rotation.x=-k*.307
      cyl(joints,metal,u,.229,k*.159,.017,.059,pi/2)
      rod(joints,0x706254,[u,.06,z],[s*.364,.296,k*.14],.009)
    }
    cyl(joints,0x35312c,x,.681,.012,.041,.099,pi/2)
    cyl(joints,metal,x,.681,.012,.021,.118,pi/2)
    for(let i=0;i<15;i++){
      const t=i/14
      const link=mesh(joints,new T.TorusGeometry(.009,.0024,5,10),0x554d3b,x,.23-.042*Math.sin(pi*t),.156-t*.312)
      link.rotation.order='XYZ'
      link.rotation.y=pi/2
      link.rotation.x=i%2?pi/2:0
      link.scale.x=1.62
    }
    // A separate lens and reflector stay visible between flashes.
    const z=-.003
    box(frame,0x5c3021,x,.715,z,.104,.069,.082)
    cyl(joints,rubber,x,.766,z,.066,.046)
    for(let i=0;i<5;i++)cyl(joints,0xe89c43,x,.78+i*.011,z,.064,.002)
    cyl(joints,rubber,x,.829,z,.066,.018)
    box(joints,0x242f36,x,.843,z,.082,.01,.077)
  }
  const lights=[-1,1].map(s=>{
    const lens=flat(0xff790c,1.2)
    const light=cyl(root,lens,s*.574,.796,0,.062,.053)
    const halo=glow(root,0xff8d10,light.position.x,.794,.061,.362,.352)
    return {lens,halo}
  })
  for(const [y,z,h,w] of [[.526,.107,.239,1.485],[.284,.179,.078,1.34]]){
    box(frame,0x963420,0,y,z,w,h,.043)
    for(const side of [-1,1]){
      panel(root,reflector,0,y,z+side*.022,w-.014,h-.009,side===1?0:pi)
      box(joints,metal,0,y+side*h*.5,z,w+.008,.009,.057)
      for(const k of [-1,1]){
        const x=side*.583
        cyl(joints,0x473730,x,y+k*h*.28,z+.025,.012,.007).rotation.x=pi/2
        cyl(joints,metal,x,y+k*h*.28,z+.031,.006,.009).rotation.x=pi/2
      }
    }
  }
  box(frame,0x483630,0,.525,.142,.69,.253,.015)
  const print=lit(0xffffff,.73,.03,marking)
  print.emissiveMap=marking
  print.emissive.setHex(0xae8e62)
  print.emissiveIntensity=.37
  panel(root,print,0,.525,.151,.676,.241)
  for(const x of [-.321,.321])for(const y of [.42,.63]){
    cyl(joints,metal,x,y,.154,.006,.006).rotation.x=pi/2
  }
  // Tied ballast bag slumped over the base.
  const sack=group(root,-.435,.064,.166)
  const canvas=lit(0x96724c,.87,0,a.weave)
  canvas.bumpMap=a.weave
  canvas.bumpScale=.003
  mesh(sack,loft([[-.064,.146,.062],[-.054,.184,.094],[-.01,.187,.091],
    [.041,.157,.079],[.071,.096,.056,0,-.023],[.096,.027,.022,.002,-.074],
    [.122,.042,.03,.005,-.091]],36,(p,t)=>{p.y+=Math.cos(5*t)*.006+r()*.005;p.z+=.008*Math.sin(9*t)}),canvas)
  cyl(sack,0x48453c,-.075,.096,.002,.03,.008)
  const painted=lit(0xffffff,.63,.28)
  painted.roughnessMap=painted.bumpMap=a.brushed
  painted.bumpScale=.002
  bake(frame,painted)
  bake(joints,lit(0xffffff,.43,.64))
  bake(supports,lit(0xffffff,.84))
  contact(root,0,.02,2.29,1.19)
  for(const s of [-1,1])contact(root,s*.574,0,.48,1.06)
  return (time,d,o)=>{
    for(const {lens,halo} of lights){
      const pulse=Math.max(0,Math.cos(5.7*time+o.s))**4
      lens.color.setHex(0xff851a).multiplyScalar(1.16+3.9*pulse)
      halo.material.opacity=.19+1.11*pulse
    }
  }
}
