import * as T from 'three'
import { vendor } from './vendor.js'
import { group, vec, box, cyl, rod, panel, mesh, lit, flat, loft, bake, paper, contact, patch, pi, rng } from './kit.js'

const rubber=0x17181b,edge=0x575b5e,steel=0xb5b7b2
const cache=new Map()
function print(name,draw){
  if(!cache.has(name))cache.set(name,paper(1024,256,(c,w,h)=>{
    draw(c,w,h)
    // Scuffed, sun-faded vinyl.
    const random=rng(247)
    for(let i=0;i<7200;i++){
      c.fillStyle=i%2?'#1c0b0328':'#fffada32'
      c.fillRect(w*random(),h*random(),random()*6,random()*2)
    }
  }))
  return cache.get(name)
}

function wheels(root,frame){
  const pairs=[]
  for(const front of [true,false]){
    const radius=front?.203:.095,z=front?.23:-.337
    const pair=group(root,0,radius,z)
    for(const side of [-1,1]){
      const x=side*(front?.529:.442)
      mesh(pair,new T.TorusGeometry(radius-.023,.023,10,40),rubber,x,0,0).rotation.y=pi/2
      mesh(pair,new T.TorusGeometry(radius-.044,.009,7,42),0x979692,x,0,0).rotation.y=pi/2
      cyl(pair,steel,x,0,0,.037,.065,pi/2)
      cyl(pair,edge,x,0,0,.019,.078,pi/2)
      cyl(pair,steel,x,0,0,.012,.087,pi/2)
      for(let i=0;i<(front?20:7);i++){
        const a=i*2*pi/(front?20:7)
        rod(pair,0x898a8b,[x+(i%2?.012:-.012),0,0],[x,Math.cos(a)*(radius-.04),Math.sin(a)*(radius-.04)],front?.003:.007)
      }
      if(!front){
        for(const k of [-1,1])box(frame,edge,x+k*.036,.158,z,.009,.15,.071).rotation.x=.2
        box(frame,steel,x,.226,z,.099,.027,.122)
        cyl(frame,edge,x,.246,z,.024,.052)
      }
    }
    bake(pair,lit(0xffffff,.48,.33))
    pairs.push({pair,radius})
  }
  return distance=>{for(const {pair,radius} of pairs)pair.rotation.x=distance/radius}
}

function awning(root,frame,a,mobile){
  const canopy=lit(mobile?0xa12c1e:0x1b4a4c,.82,0,a.weave)
  canopy.side=T.DoubleSide
  canopy.bumpMap=a.weave
  canopy.bumpScale=.002
  const piping=mobile?0xf5bd80:0xe2d7b6
  const edgeY=(u,v)=>2.153-.159*Math.abs(v)**1.28-.029*(1-u*u)+.004*Math.cos(u*28+v)
  const cloth=new T.PlaneGeometry(1,1,38,16),p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=p.getY(i)*2
    p.setXYZ(i,.634*u,edgeY(u,v),.551*v)
  }
  cloth.computeVertexNormals()
  mesh(root,cloth,canopy)
  for(const s of [-1,1]){
    // Folding support arms with bolted hinge plates, guy lines and seams.
    for(const x of [-.51,.51]){
      rod(frame,steel,[x,.924,s*.395],[x,2.029,s*.395],.014)
      rod(frame,edge,[x,1.722,s*.395],[x,2.052,s*.268],.008)
      box(frame,edge,x,1.735,s*.395,.038,.076,.039)
      cyl(frame,steel,x,1.735,s*.395,.013,.047,pi/2)
      rod(frame,steel,[x,1.964,s*.533],[x,2.122,0],.014)
    }
    rod(frame,edge,[-.611,1.957,s*.516],[.611,1.957,s*.516],.012)
    for(const x of [-.635,-.325,0,.325,.635]){
      for(let i=0;i<6;i++){
        const point=j=>[x,edgeY(x/.635,j/6)+.002,s*.552*j/6]
        rod(frame,x===0?0x674632:piping,point(i),point(i+1),.003)
      }
    }
    for(const side of [false,true]){
      const valance=new T.PlaneGeometry(1,1,64,5),attr=valance.attributes.position
      const hem=[]
      for(let i=0;i<attr.count;i++){
        const u=attr.getX(i)*2,v=.5-attr.getY(i)
        const ripple=.553+.003*Math.sin(41*u)+v*(.01+.004*Math.sin(29*u))
        const x=side?s*(.081+ripple):u*.634,z=side?u*.551:s*ripple
        const y=edgeY(x/.634,z/.551)+.006-v*(.115+.021*Math.cos(u*8*pi))
        attr.setXYZ(i,x,y,z)
        if(v===1)hem.push([x,y,z])
      }
      valance.computeVertexNormals()
      mesh(root,valance,canopy)
      for(let i=1;i<hem.length;i++)rod(frame,piping,hem[i-1],hem[i],.0034)
    }
  }
  // Suspended fluorescent tube and wiring.
  box(frame,edge,0,1.944,.333,.877,.043,.062)
  const lamp=flat(0xffe3aa,3.3)
  rod(root,lamp,[-.405,1.913,.333],[.405,1.913,.333],.017)
  const cable=new T.CatmullRomCurve3([vec(.5,1.41,.398),vec(.49,1.77,.374),vec(.432,1.838,.328),vec(.408,1.933,.334)])
  mesh(frame,new T.TubeGeometry(cable,14,.005,6),rubber)
}

function cabinet(root,frame,a,mobile){
  const sheet=lit(0xa6a29b,.64,.67)
  sheet.roughnessMap=sheet.bumpMap=a.brushed
  sheet.bumpScale=.0014
  const patina=lit(0xadaeab,.52,.51,patch(a.counter,4,4,2))
  box(frame,rubber,0,.277,0,1.014,.069,.87)
  box(root,sheet,0,.58,0,.972,.595,.851)
  box(frame,edge,0,.857,0,1.124,.043,.958)
  box(root,sheet,0,.895,0,1.139,.058,.963,true)
  box(frame,steel,0,.924,.473,1.13,.023,.022)
  rod(frame,edge,[-.535,.204,.23],[.535,.204,.23],.024)
  for(const s of [-1,1]){
    box(frame,steel,s*.489,.565,0,.029,.592,.887)
    box(root,patina,s*.507,.612,0,.012,.434,.792)
    for(const z of [-.407,.407])box(frame,steel,s*.505,.579,z,.019,.534,.034)
    for(const z of [-.182,.182]){
      box(frame,edge,s*.516,.613,z,.014,.361,.353)
      box(root,sheet,s*.523,.614,z,.009,.35,.344)
      box(frame,rubber,s*.529,.75,z,.012,.022,.114)
      for(let i=0;i<5;i++)box(frame,0x4a4e50,s*.53,.49+i*.029,z,.015,.012,.223)
      for(const h of [.493,.713])box(frame,steel,s*.534,h,z*1.84,.016,.056,.022)
    }
    for(const z of [-.412,.412]){
      rod(frame,steel,[s*.536,.27,z],[s*.536,.866,z],.012)
      rod(frame,edge,[s*.536,.267,z],[s*.396,.267,z],.013)
    }
    for(const z of [-.431,.431]){
      box(frame,edge,s*.466,.573,z,.041,.553,.029)
      for(let i=0;i<4;i++)cyl(frame,steel,s*.462,.347+i*.151,z,.009,.05).rotation.x=pi/2
    }
  }
  const sign=mobile?patch(a.boards,4,6,6):print('oden',(c,w,h)=>{
    c.fillStyle='#f8dfad';c.fillRect(0,0,w,h)
    c.fillStyle='#3c3129';c.font='900 224px serif'
    c.textAlign='center';c.fillText('關 東 煮',512,208,w-70)
  })
  const bulb=lit(0xffddb2,.43,.09,sign)
  bulb.emissiveMap=sign
  bulb.emissive.setHex(0xffc077)
  bulb.emissiveIntensity=.94
  box(frame,0x3f3028,0,.614,.445,.927,.39,.05)
  panel(root,bulb,0,.624,.473,.893,.294)
  const strip=print(mobile?'fried':'soup',(c,w,h)=>{
    c.fillStyle=mobile?'#842209':'#163940';c.fillRect(0,0,w,h)
    c.fillStyle='#ffdfac';c.font='bold 152px sans-serif';c.textAlign='center'
    c.fillText(mobile?'現炸・外酥內Ｑ':'昆布高湯・每日熬煮',w/2,177,w-55)
  })
  const band=flat(0xffffff,1.18,strip)
  panel(root,band,0,.408,.475,.891,.095)
  for(const s of [-1,1]){
    panel(root,band,s*.523,1.096,0,.708,.106,s*pi/2)
    for(const y of [.351,.461,.787])box(frame,steel,0,y,.472,.936,.01,.012)
    box(frame,edge,s*.462,.567,.481,.012,.459,.018)
  }
}

function counter(root,frame,a,mobile){
  const r=rng(mobile?41:61),food=group(root),utensils=group(root)
  const glass=new T.MeshPhysicalMaterial({color:0xc3edf5,roughness:.16,metalness:.18,
    side:T.DoubleSide,transparent:true,opacity:.135,depthWrite:false,roughnessMap:a.brushed})
  panel(root,glass,0,1.087,.421,1.027,.332)
  for(const s of [-1,1]){
    panel(root,glass,s*.512,1.086,0,.813,.331,s*pi/2)
    rod(frame,steel,[s*.516,1.256,-.4],[s*.516,1.256,.424],.012)
  }
  for(const y of [.951,1.247])box(frame,steel,0,y,.424,1.06,.026,.021)
  // Steel food wells, handles and reflective rims.
  for(const s of [-1,1]){
    const x=s*.232
    box(frame,edge,x,.972,.112,.448,.103,.526)
    box(frame,rubber,x,1.015,.112,.421,.035,.51)
    for(const z of [-.146,.37])box(frame,steel,x,1.04,z,.45,.024,.016)
    for(const k of [-1,1])box(frame,steel,x+k*.216,1.04,.113,.018,.024,.523)
    if(!mobile){
      const well=lit(0xffffff,.29,.07,patch(a.food,4,2,s>0?1:0))
      panel(root,well,x,1.037,.11,.413,.498).rotation.x=-pi/2
      for(let j=0;j<9;j++){
        const z=.27-r()*.32,u=x+(r()-.5)*.289
        rod(utensils,0xdfb679,[u,1.03,z],[u+.041,1.228+r()*.047,z-.058],.003)
        cyl(food,j%2?0xce8a41:0xfbdd9d,u,1.067,z,.028,.061,.19)
      }
    }
  }
  if(mobile){
    // A blackened wok, small fryer bubbles, wire skimmer and heaped basket.
    const wok=mesh(frame,loft([[.963,.177,.177],[1.051,.215,.215],[1.067,.215,.215]],44),0x353231,-.233,0,.101)
    wok.material.side=T.DoubleSide
    cyl(frame,0x673813,-.233,1.056,.101,.211,.007)
    mesh(frame,new T.TorusGeometry(.214,.006,6,42),steel,-.233,1.066,.101).rotation.x=pi/2
    const ball=new T.SphereGeometry(1,11,8)
    const p=ball.attributes.position
    for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)*(.948+.109*r()),p.getY(i)*(.938+.12*r()),p.getZ(i)*(.945+.117*r()))
    ball.computeVertexNormals()
    for(let i=0;i<16;i++)rod(frame,0x989997,[.036+i*.026,1.031,-.13],[.036+i*.026,1.031,.35],.0035)
    for(let layer=0;layer<4;layer++)for(let i=0;i<7-layer;i++)for(let k=0;k<7-layer;k++){
      const x=.232+(i-3+layer*.5)*.055,z=.116+(k-3+layer*.5)*.066
      if(i===0&&k===0&&layer>1)continue
      const m=mesh(food,ball,[0xe5a341,0xab5216,0xe28621,0xe09a36,0xf0b456][Math.floor(r()*5)],
        x+r()*.009,1.063+layer*.046+r()*.017,z+.008*r())
      m.scale.setScalar(.027+r()*.006)
    }
    for(let i=0;i<24;i++){
      const angle=r()*pi*2,d=.182*Math.sqrt(r())
      mesh(food,ball,0xd7841c,-.23+d*Math.sin(angle),1.05,.105+d*Math.cos(angle)).scale.setScalar(.023+.007*r())
    }
    const strainer=group(utensils,-.202,1.076,.041)
    strainer.rotation.x=.215
    strainer.rotation.z=.142
    for(let i=1;i<=8;i++)mesh(strainer,new T.TorusGeometry(i*.013,.0018,5,22),steel,0,i*.005,0).rotation.x=pi/2
    for(let i=-3;i<=3;i++)rod(strainer,steel,[i*.021,.021,-.079],[i*.021,.021,.079],.0016)
    rod(strainer,steel,[0,.036,-.082],[0,.04,-.265],.006)
    rod(strainer,0x64311d,[0,.04,-.224],[0,.045,-.437],.014)
  }
  // Squeeze bottles, spice shakers, stacked paper cups, serving tongs.
  for(let i=0;i<3;i++){
    const x=.456-.079*i
    mesh(utensils,loft([[0,.032,.032],[.119,.034,.034],[.142,.026,.026],[.153,.016,.016]],16),
      [0xb22d14,0xe5cb8d,0x97501c][i],x,.93,-.279)
    cyl(utensils,0xbf2710,x,1.085,-.279,.021,.021)
    mesh(utensils,new T.ConeGeometry(.013,.05,12),0xee401e,x,1.12,-.279)
  }
  for(let i=0;i<2;i++){
    const x=-.435+i*.096
    cyl(utensils,steel,x,1.005,-.25,.038,.161)
    cyl(utensils,edge,x,1.092,-.25,.041,.016)
    for(let k=0;k<8;k++)rod(utensils,0xd4afa0,[x,1.025,-.25],[x+(r()-.5)*.117,1.241+.048*r(),-.25+r()*.08],.003)
    rod(utensils,steel,[.304+i*.023,1.205,-.052],[.472,1.247,.219],.009)
  }
  for(let i=0;i<10;i++)cyl(utensils,0xf6dcb1,.181,1.013+.011*i,-.261,.057,.009)
  cyl(utensils,0xe9dfc4,.181,1.009,-.261,.052,.143)
  bake(food,lit(0xffffff,.41))
  bake(utensils,lit(0xffffff,.38,.33))
  for(const s of [-1,1]){
    const price=print(mobile?'price':'broth',(c,w,h)=>{
      c.fillStyle='#ffedb9';c.fillRect(0,0,w,h)
      c.fillStyle='#991913';c.font='bold 174px sans-serif';c.textAlign='center'
      c.fillText(mobile?'小份 35　大份 50':'任選三串 50 元',w/2,186,w-60)
    })
    const x=s*.315
    if(s===1){
      box(frame,0x67442b,x,1.203,.448,.351,.116,.009)
      panel(root,flat(0xffffff,1.46,price),x,1.203,.455,.337,.102)
    }else{
      for(let j=0;j<2;j++)box(frame,edge,-.462+j*.054,1.197,.429,.012,.084,.016)
    }
  }
}

export function cart(root,a,mobile){
  const frame=group(root)
  const roll=wheels(root,frame)
  cabinet(root,frame,a,mobile)
  awning(root,frame,a,mobile)
  counter(root,frame,a,mobile)
  const metal=lit(0xffffff,.56,.56)
  metal.roughnessMap=a.brushed
  metal.side=T.DoubleSide
  bake(frame,metal)
  const push=mobile?vendor(root,a):null
  contact(root,0,0,2.27,2.78)
  return (t,d,o,gap,p)=>{
    if(!mobile)return
    const distance=o.s-p.s
    push(distance,t)
    roll(distance)
  }
}
