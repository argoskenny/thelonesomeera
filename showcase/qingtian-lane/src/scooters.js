import * as T from 'three'
import {chassis} from './scooterChassis.js'
import {helmet} from './scooterHelmet.js'

// Each station describes one section of a moulded panel. Interpolate along the
// long axis, leaving the short axis under direct control for sharp folds.
function curve(data,steps=3){
  const out=[]
  for(let i=0;i<data.length-1;i++){
    const a=data[Math.max(i-1,0)],b=data[i],c=data[i+1],d=data[Math.min(i+2,data.length-1)]
    for(let j=0;j<steps;j++){
      const t=j/steps
      out.push(b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k])))))
    }
  }
  return [...out,data.at(-1)]
}
const pi=Math.PI,sides=[-1,1],mix=(a,b,t)=>a+(b-a)*t
export function buildScooters(ctx,lib,loft){
  const {group,mesh,box,quad,ring,egg,cyl,rod,tube,paint,atlas,clearGate}=lib
  // Street, station, curb offset, yaw, paint, plate, wheels/equipment, basket.
  const parking=[
    ['main',-4.32,2.148,-.227,0x8e292a,'PYH-562',0],
    ['main',2.84,-2.13,pi-.212,0x647b83,'KDW-328',1],
    ['main',9.52,2.11,-.284,0xc8c9bf,'QMV-795',0,true],
    ['main',11.61,2.173,pi+.195,0x444f62,'KTT-103',2],
    ['main',17.21,-2.143,.186,0x7b2831,'MHW-265',0],
    ['main',23.19,2.105,pi+.28,0x33383c,'BDF-088',1],
    ['main',43.19,-2.153,.232,0x62726c,'VFW-621',0],
    ['main',45.57,2.159,-.196,0xe4d7c2,'DJS-386',2],
    ['main',51.08,-2.1,pi-.221,0x87302b,'RHQ-170',0,true],
    ['east',-15.86,2.127,pi+.251,0x434e56,'KVP-562',2],
    ['east',-4.21,-2.13,pi-.305,0x8f585a,'DPT-230',0],
    ['east',15.66,-2.15,.185,0x363b5a,'VJB-006',1],
    ['east',24.74,2.14,-.17,0xb7bab7,'LNA-561',0,true],
    ['east',49.17,-2.148,.243,0x862321,'THS-791',1],
    ['east',64.08,-2.129,pi-.176,0x596564,'HQS-917',0],
    ['south',8.88,2.16,-.212,0x466d79,'YVU-389',0,true],
    ['south',31.96,-2.127,.267,0xb19581,'MCS-372',1],
    ['mid',12.97,-2.128,.175,0x853736,'PHS-285',0],
    ['mid',22.21,2.145,pi+.195,0x32454d,'LMS-450',2],
    ['north',8.68,2.161,pi+.203,0xdad6c6,'UWD-267',1],
    ['north',36.45,2.153,-.228,0x374667,'JSA-189',0]
  ]
  const rng=ctx.rng(3829)
  function finish(color,roughness,metalness,reflection=0,map=null){
    const m=new T.MeshStandardMaterial({color,roughness,metalness,map})
    if(reflection)m.userData.scooterReflect=reflection
    return m
  }
  const trim=finish(0x212329,.41,.08),hard=finish(0x414449,.51,.08),gap=finish(0x0b0c11,.74,.02),
        metal=finish(0x898e92,.29,.65,1.7),chrome=finish(0xe7ebeb,.125,.89,2.4),
        alloy=finish(0x585b5e,.302,.45,1.55),mirror=finish(0xe6f2ff,.051,.95,1.53),
        red=finish(0xa60d0a,.206,.22,1.4),amber=finish(0xe99219,.25,.19,1.25)
  const grain=paint(384,384,(c,w,h)=>{
    const im=c.createImageData(w,h)
    for(let i=0;i<im.data.length;i+=4){
      im.data[i]=im.data[i+1]=im.data[i+2]=rng()*192+32;im.data[i+3]=255
    }
    c.putImageData(im,0,0)
  })
  grain.colorSpace=T.NoColorSpace;grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.repeat.set(2,2)
  const leather=finish(0x303136,.438,.01)
  leather.bumpMap=grain;leather.bumpScale=.087
  const thread=finish(0x767872,.62,.01)
  // Fine, uneven chalking on the unpainted ABS. Pigment, gloss and
  // embossing have independent amplitudes so the scuffs stay matte.
  const patina=paint(512,512,(c,w,h)=>{
    c.fillStyle='#e1e0de';c.fillRect(0,0,w,h)
    for(let i=0;i<29000;i++){
      const x=rng()*w,y=rng()*h
      c.fillStyle=i%2?'#fffaf477':'#443c313d'
      c.fillRect(x,y,1+3*rng(),rng()*3)
    }
    for(let i=0;i<240;i++){
      const x=rng()*w,y=rng()*h
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+10,y-1,x+28*rng(),y-6*rng())
      c.strokeStyle=i%5?'#91857846':'#fffdf6ac';c.lineWidth=rng()*1.35;c.stroke()
    }
  })
  for(const material of [trim,hard]){
    material.color.multiplyScalar(1.76)
    material.map=patina;material.bumpMap=grain;material.bumpScale=.055
    material.roughnessMap=patina;material.roughness*=1.13
  }
  const drops=paint(512,512,(c,w,h)=>{
    c.fillStyle='#252525';c.fillRect(0,0,w,h)
    for(let j=0;j<2400;j++){
      let x=rng()*w,y=rng()*h,r=.8+3.3*rng()**5
      let radial=c.createRadialGradient(x,y,0,x,y,r)
      radial.addColorStop(0,'#eee');radial.addColorStop(.64,'#999');radial.addColorStop(1,'#252525')
      c.fillStyle=radial;c.fillRect(x-r,y-r,r*2,r*2)
    }
  })
  drops.colorSpace=T.NoColorSpace;drops.wrapS=drops.wrapT=T.RepeatWrapping

  function sheet(g,m,rows,profile,out=1,tex=null){
    const positions=[],uv=[],ix=[]
    rows.forEach((row,i)=>{
      const section=profile(row,i)
      const n=section.length
      section.forEach((p,j)=>{
        const k=positions.length/3
        positions.push(...p)
        uv.push(...(tex?tex(p,j,i):[j/(n-1),i/(rows.length-1)]))
        if(i&&j)ix.push(k-n-1,k-n,k,k-n-1,k,k-1)
      })
    })
    if(out<0)ix.reverse()
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(ix);geo.computeVertexNormals()
    return mesh(g,geo,m)
  }
  // A separate optical pattern for each unlit reflector: Fresnel steps,
  // segmented backing, silvered edges and an inset amber bulb.
  function lens(tint,turn=false){
    const map=paint(512,320,(c,w,h)=>{
      const im=c.createImageData(w,h)
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const u=x/w*2-1,v=y/h*2-1
        const a=Math.atan2(v,u),r=Math.hypot(u*1.64,v)
        const head=tint===0xf3f9ff
        const line=head?(v>.43?11*v+u*u:4*v+u*u*1.7):11*v+u*u*3
        const band=Math.floor(line)
        const cell= Math.floor(9*a+Math.sin(r*3))
        const rib=line-band
        const slice= Math.sin(cell*13.37+band*.53)
        let l=.665+.168*slice+.14*Math.sin(6.3*rib+.5*cell)+rng()*.06
        if(rib<.08)l*=.69
        if(rib>.9)l+=.21
        if(head&&v<.43){
          const slot=(u+.012*Math.sin(v*6))*10
          const spec=slot-Math.floor(slot)
          l=.61+.23*slice+.26*spec+.075*Math.cos(24*r)
          if(spec<.055||rib>.93)l=.96
          if(spec>.95||rib<.03)l=.27
        }
        if(r<.245)l=.47+.31*Math.cos(v*14+u*8)+.1*Math.sin(2*a)
        if(Math.abs(r-.255)<.012)l=.92
        if(y<10||x<12||y>310||x>500)l*=.53
        const p=(y*w+x)*4
        const bulb=turn?Math.max(0,1-r*1.56):0
        im.data[p]=l*242+98*bulb;im.data[p+1]=l*248-65*bulb
        im.data[p+2]=l*252*(1-Math.min(1,bulb*2.1));im.data[p+3]=255
      }
      c.putImageData(im,0,0)
    })
    const m=finish(tint,.118,.17,2.4,map)
    m.bumpMap=drops;m.bumpScale=.083
    // The optical segments behind the clear cover catch different
    // highlights as the observer walks around the parked bike.
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 d=vMapUv*2.-1.;
        vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        float cell=floor(d.y*11.+d.x*d.x*3.);
        float stepAngle=floor(atan(d.y,d.x)*9.+sin(length(d)*3.));
        float facet=sin(stepAngle*2.36+cell*.42+eye.x*7.+eye.y*6.+length(d)*2.);
        vec3 shine=vec3(.87,.91,1.)*pow(max(facet,0.),14.)*.24;
        outgoingLight+=diffuseColor.rgb*(.011+shine*.61);
        #include <opaque_fragment>
      `)
    }
    return m
  }
  const optic=lens(0xf3f9ff),signal=lens(0xdcd9d2,true),ruby=lens(0xcc0809)
  const badge=finish(0xffffff,.25,.24,1.5,paint(512,110,(c,w,h)=>{
    c.transform(1,0,-.25,1,24,0)
    c.fillStyle='#18191d';c.font='italic 900 84px Arial';c.fillText('GT',8,91)
    c.fillStyle='#e1e3df';c.fillText('GT',5,85)
    c.font='bold 53px Arial';c.fillText('125',122,80)
    c.fillStyle='#b7311c';c.fillRect(56,91,147,6);c.fillRect(215,91,18,6)
  }))
  badge.alphaTest=.34
  function saddle(g){
    const sections=curve([[-.726,.002,.704,.71],[-.705,.081,.698,.769],[-.65,.146,.687,.804],[-.527,.18,.66,.811],[-.404,.177,.641,.793],[-.26,.151,.625,.759],[-.14,.134,.621,.751],[-.047,.109,.622,.76],[.009,.064,.625,.751],[.027,.003,.645,.687]])
    for(const f of sides){
      const pt=([z,w,b,t],[x,y])=>[w*x*f,mix(b,t,y),z]
      const pattern=[[0,0],[.82,0],[.95,.04],[.997,.14],[1,.38],[.97,.61],[.90,.78],[.79,.89],[.62,.95],[.39,.985],[.18,.997],[0,1]]
      sheet(g,leather,sections,row=>pattern.map(p=>pt(row,p)),f)
      for(const [pos,radius,m] of [[[.95,.04],.004,gap],[[.905,.78],.0019,trim]]){
        tube(g,m,sections.map(row=>pt(row,pos)),radius,30)
      }
      for(let j=3;j<sections.length-3;j++){
        const a=pt(sections[j],[.899,.795]),b=pt(sections[j+1],[.899,.795])
        const len=Math.hypot(...a.map((v,k)=>v-b[k])),count=Math.ceil(len/.009)
        for(let i=0;i<count;i++){
          const at=t=>a.map((v,k)=>mix(v,b[k],(i+t)/count))
          rod(g,thread,at(0),at(.63),.00066,4)
        }
      }
    }
  }

  function flank(g,body){
    // Passenger section tapers up over the suspension. The painted cheek
    // wraps over the black engine cowl with a scooped lower crease.
    const sections=curve([[-.784,.082,.603,.69],[-.735,.152,.534,.7],[-.635,.188,.474,.688],[-.505,.206,.432,.665],[-.36,.209,.36,.645],[-.237,.198,.284,.63],[-.127,.168,.258,.616],[-.066,.141,.247,.585],[-.027,.118,.239,.465],[.006,.075,.225,.293],[.018,.002,.214,.23]])
    for(const f of sides){
      const pt=([z,w,b,t],x,y)=>[w*x*f,mix(b,t,y),z]
      sheet(g,trim,sections,row=>[[0,.025],[.68,.01],[.85,.02],[.94,.11],[.96,.22],[.92,.36],[.93,.74],[.9,.97],[.8,1.04],[0,1.04]].map(p=>pt(row,...p)),f)
      const side=sections.slice(0,22).map(([z,w,b,t],i)=>{
        const rise=Math.max(0,(z+.33)/.257)
        return [z,w,b+.058+rise*.064,t-rise**2*.197]
      })
      const edge=(r,x,y)=>pt(r,x,y)
      sheet(g,body,side,r=>[[.81,.02],[.97,0],[.994,.048],[1.021,.34],[1.023,.38],[1.005,.46],[.955,.86],[.92,.97],[.89,1],[.65,1],[.59,.68]].map(p=>edge(r,...p)),f)
      tube(g,gap,side.map(r=>edge(r,.966,.002)),.003,23)
      // A tapered return conceals the front edge of the side cover.
      const end=side.at(-1)
      const seam=[[.81,.02],[.97,0],[.994,.048],[1.021,.34],[1.023,.38],[1.005,.46],[.955,.86],[.92,.97],[.89,1],[.65,1]]
      sheet(g,body,[[0],[1]],([u])=>seam.map(([x,y])=>{
        const [sx,sy,sz]=edge(end,x,y)
        return [sx*(1-.24*u),sy,sz+.003*u]
      }),f)
      const intake=sections.slice(9,17)
      sheet(g,gap,intake,(r,i)=>{
        const h=.048*Math.sin(i*pi/7)
        return [pt(r,.967,.149-h),pt(r,.968,.149+h)]
      },f)
      const garnish=side.slice(5,18)
      sheet(g,alloy,garnish,(r,i)=>{
        const h=Math.sin(pi*i/(garnish.length-1))*.086
        return [edge(r,1.025,.38-h),edge(r,1.026,.38),edge(r,1.023,.38+h)]
      },f)
      const emblem=side.slice(5,10)
      sheet(g,badge,emblem,r=>[edge(r,.999,.552),edge(r,.966,.846)],f,
        (p,j,i)=>[f<0?i/8:(4-i)/8,j])
      const foot=group(g,.187*f,.287,-.228)
      foot.rotation.x=.366
      box(foot,trim,0,0,0,.056,.042,.181)
      box(foot,alloy,.017*f,.013,0,.035,.021,.167)
      for(let i=-4;i<=4;i++)box(foot,trim,.018*f,.024,i*.016,.032,.005,.008)
      for(const z of [-.064,.064])cyl(foot,metal,.036*f,.012,z,.006,.005,1,6).rotation.z=pi/2
    }
    loft(g,hard,[[.212,.125,-.303,.003],[.27,.153,-.274,.006],[.434,.142,-.26,-.047],[.612,.126,-.28,.003],[.641,.12,-.261,.01]],.57,26)
    saddle(g)
  }
  // A bowed lens between two three-dimensional edge curves. The rubber
  // seal and chrome bezel share its exact contour, even around the corners.
  function windowPanel(g,m,control,sign,bulge,seal=.004){
    const rows=curve(control,3),loop=[]
    sheet(g,m,rows,([x,y,z,u,v,w])=>Array.from({length:9},(_,i)=>{
      const t=i/8
      return [mix(x,u,t),mix(y,v,t),mix(z,w,t)+Math.sin(pi*t)*bulge]
    }),sign,m===ruby?([x,y])=>[.5+1.85*x,.5+(y-.626)*4.86]:null)
    for(const r of rows)loop.push(r.slice(0,3))
    for(const r of rows.reverse())loop.push(r.slice(3))
    loop.push(loop[0])
    if(seal)tube(g,trim,loop,seal,loop.length+5,6)
  }
  const plates=atlas(parking,5,408,200,(c,w,h,item)=>{
    c.scale(w/620,h/304)
    const grad=c.createLinearGradient(0,0,0,304)
    grad.addColorStop(0,'#9b998b');grad.addColorStop(.21,'#f4f3e8');grad.addColorStop(1,'#d6d2c6')
    c.fillStyle=grad;c.fillRect(0,0,620,304)
    c.beginPath();c.roundRect(8,8,604,288,16)
    c.strokeStyle='#797a73';c.lineWidth=5;c.stroke()
    c.textAlign='center';c.font='bold 196px Arial'
    c.fillStyle='#a8a49b';c.fillText(item[5],313,237,570)
    c.fillStyle='#131619';c.fillText(item[5],310,232,570)
    for(let j=0;j<1150;j++){
      c.fillStyle='#593b1d33';c.fillRect(rng()*620,304*(1-rng()**3),rng()*4,1+rng()*4)
    }
  })
  const plate=finish(0xffffff,.387,.17,0,plates.map)
  function rear(g){
    const rail=group(g);rail.scale.y=.71
    tube(rail,alloy,[[-.164,.941,-.555],[-.186,1.027,-.662],[-.176,1.056,-.755],[-.135,1.068,-.812],[0,1.074,-.841],[.135,1.068,-.812],[.176,1.056,-.755],[.186,1.027,-.662],[.164,.941,-.555]],.023,38,10)
    for(const s of sides){
      rod(g,alloy,[.158*s,.678,-.687],[.173*s,.744,-.744],.025,10,.7)
      cyl(g,gap,.163*s,.695,-.665,.015,.015)
      cyl(g,metal,.163*s,.704,-.665,.008,.004,1,6)
    }
    loft(g,trim,[[.236,.064,-.844,-.825],[.263,.083,-.852,-.815],[.423,.104,-.825,-.763],[.515,.134,-.813,-.634],[.577,.157,-.826,-.61],[.632,.144,-.814,-.686],[.694,.108,-.791,-.72]],.49,28)
    loft(g,gap,[[.546,.043,-.828,-.692],[.58,.132,-.823,-.635],[.643,.156,-.811,-.619],[.694,.123,-.791,-.657],[.712,.068,-.78,-.718]],.65,32)
    const half=[[0,.549,-.849,0,.709,-.819],[.053,.558,-.846,.053,.706,-.815],[.077,.577,-.841,.085,.696,-.811],[.091,.588,-.838,.102,.689,-.807]]
    const flip=(row,s)=>row.map((v,k)=>k%3===0?v*s:v)
    windowPanel(g,ruby,[...half.slice(1).reverse().map(r=>flip(r,-1)),...half],1,-.014,.004)
    egg(g,metal,0,.561,-.856,.005,.005,.003)
    const turn=[[.091,.588,-.838,.102,.689,-.807],[.137,.576,-.821,.147,.671,-.783],[.181,.566,-.776,.18,.652,-.734],[.197,.554,-.705,.197,.622,-.691],[.205,.566,-.642,.204,.6,-.64],[.208,.576,-.606,.208,.582,-.605]]
    for(const f of sides){
      windowPanel(g,signal,turn.map(r=>flip(r,f)),f,-.007)
      tube(g,alloy,turn.map(r=>flip(r,f).slice(3)),.002,12)
      egg(g,metal,.203*f,.586,-.666,.005,.005,.005)
    }
    box(g,trim,0,.535,-.833,.16,.03,.044)
    box(g,optic,0,.52,-.837,.11,.005,.027)
    const holder=group(g,0,.441,-.853,pi);holder.rotation.order='YXZ';holder.rotation.x=-.166
    box(holder,trim,0,0,-.015,.265,.137,.029)
    plates.face(holder,plate,0,0,0,.001,.26,.13)
    for(const f of sides){
      ring(holder,alloy,f*.078,.047,.003,.008,.002,12)
      cyl(holder,metal,.078*f,.047,.005,.006,.008,1,6).rotation.x=pi/2
    }
    box(g,gap,0,.319,-.851,.123,.046,.022)
    box(g,ruby,0,.32,-.864,.102,.032,.009)
  }

  const caution=finish(0xffffff,.58,.02,0,paint(256,92,(c,w,h)=>{
    c.fillStyle='#a9aaa6';c.fillRect(0,0,w,h)
    c.fillStyle='#232426';c.fillRect(4,4,248,26);c.textAlign='center'
    c.font='bold 19px sans-serif';c.fillStyle='#e8e5d9';c.fillText('注 意 事 項',128,24)
    c.fillStyle='#242827';c.font='16px sans-serif'
    c.fillText('騎乘時請配戴安全帽',128,54);c.fillText('行駛前請檢查胎壓與煞車',128,78)
  }))
  function apron(g,body){
    loft(g,trim,[[.119,.132,-.356,.383],[.152,.164,-.367,.406],[.219,.187,-.319,.4],[.235,.181,-.309,.365]],.4,26)
    loft(g,hard,[[.15,.162,-.335,.402],[.177,.184,-.327,.405],[.22,.19,-.308,.396],[.225,.188,-.304,.366]],.4,28)
    for(let i=-4;i<=4;i++){
      const x=i*.037
      tube(g,hard,[[x,.235,-.092],[x,.236,.03],[x,.236,.175],[x,.236,.302]],.0045,5)
    }
    // Curved inner leg guard and the rising floorboard returns.
    loft(g,hard,[[.163,.158,.314,.403],[.232,.183,.266,.396],[.258,.183,.29,.404],[.371,.185,.357,.45],[.508,.199,.366,.525],[.616,.214,.322,.491],[.737,.198,.291,.459],[.796,.164,.287,.402],[.814,.108,.304,.391]],.56,30)
    loft(g,trim,[[.361,.133,.333,.451],[.499,.165,.246,.409],[.551,.169,.229,.37],[.564,.17,.225,.37]],.55,30)
    loft(g,gap,[[.564,.155,.238,.372],[.565,.155,.238,.372]],.52,24)
    const lip=curve([[-.169,.348],[-.159,.271],[-.137,.244],[-.083,.231],[.083,.231],[.137,.244],[.159,.271],[.169,.348]])
    const rim=lip.map(([x,z])=>[x,.596,z])
    for(const f of sides)sheet(g,trim,lip,([x,z])=>[[x,.546,z],[x,.586,z],[x,.596,z]],f)
    tube(g,hard,rim,.005,26,7)
    loft(g,trim,[[.575,.136,.32,.406],[.62,.137,.311,.383],[.66,.12,.306,.384],[.7,.114,.307,.36]],.6,22)
    const inner=group(g,0,.509,.24,pi);inner.rotation.order='YXZ';inner.rotation.x=-.258
    quad(inner,caution,0,0,.004,.082,.029)
    const surround=group(g,.107,0,0)
    loft(surround,hard,[[.561,.056,.25,.392],[.599,.058,.254,.387],[.637,.057,.283,.391],[.684,.054,.324,.396],[.703,.043,.351,.384]],.58,20)
    const cap=group(g,.106,.636,.288,pi);cap.rotation.order='YXZ';cap.rotation.x=-.92
    cyl(cap,trim,0,0,0,.043,.036,1,22).rotation.x=pi/2
    cyl(cap,alloy,0,0,.018,.035,.004,1,20).rotation.x=pi/2
    ring(cap,metal,0,0,.021,.032,.002,20)
    box(cap,trim,0,0,.021,.019,.004,.002)
    const lock=group(g,-.098,.708,.303,pi)
    lock.rotation.order='YXZ';lock.rotation.x=-.47
    cyl(lock,trim,0,0,0,.043,.03,1,20).rotation.x=pi/2
    ring(lock,alloy,0,0,.016,.032,.003,20)
    cyl(lock,metal,0,0,.018,.016,.007,1,18).rotation.x=pi/2
    for(let i=-3;i<=3;i++){
      const a=i*.62
      box(lock,i===3?amber:thread,.025*Math.sin(a),.025*Math.cos(a),.016,.002,.004,.001).rotation.z=-a
    }
    box(lock,gap,0,0,.022,.019,.004,.003).rotation.z=-.75
    tube(g,trim,[[0,.669,.322],[0,.654,.253],[0,.691,.239],[0,.731,.255]],.011)
    // Ridged nose and swept indicators under the shoulders.
    const face=curve([[.487,.086,.48,.721],[.506,.161,.439,.735],[.549,.2,.401,.704],[.624,.223,.365,.646],[.706,.221,.337,.563],[.774,.204,.323,.488],[.806,.181,.317,.441],[.82,.128,.322,.403],[.824,.071,.336,.374]])
    for(const f of sides){
      const p=([y,w,b,t],k,d)=>[f*w*k,y,mix(b,t,d)]
      sheet(g,body,face,r=>[[0,1],[.16,.991],[.35,.953],[.44,.931],[.47,.913],[.66,.798],[.82,.656],[.943,.451],[.99,.26],[1,.103],[.97,0],[.47,.05],[0,.078]].map(a=>p(r,...a)),f)
      const turn=[]
      for(let i=3;i<=16;i++){
        const t=(i-3)/13,w=Math.sin(t*pi)**.75
        const l=.469+.488*t-.081*w,r=l+.227*w+.008
        const point=k=>{
          const shape=[[.44,.931],[.47,.913],[.66,.798],[.82,.656],[.943,.451],[.99,.26],[1,.103]]
          k=Math.min(1,k)
          const j=shape.findIndex(a=>a[0]>=k),[a,b]=shape[j-1],[c,d]=shape[j]
          const v=p(face[i],k,mix(b,d,(k-a)/(c-a)))
          v[0]+=.005*f;v[2]+=.005
          return v
        }
        turn.push([...point(l),...point(r)])
      }
      windowPanel(g,signal,turn,f,.005,.005)
      tube(g,metal,turn.map(r=>r.slice(0,3)),.0018,16)
      // Lower cut line where the indicator recess meets the side return.
      const blade=face.slice(3,11)
      sheet(g,trim,blade,(r,i)=>{
        const k=.53+i*.058
        const h=Math.sin(i*pi/7)*.051
        const depth=k=>k<.66?.913-(k-.47)*.605:k<.82?.798-(k-.66)*.8875:.656-(k-.82)*1.667
        return [p(r,k,depth(k)+.036),p(r,k+h,depth(k+h)+.034)]
      },f)
      const edge=face.slice(3,18).map(r=>p(r,1,.115))
      tube(g,trim,edge,.0035,17)
      cyl(g,trim,.202*f,.513,.45,.028,.013,1,18).rotation.z=pi/2
      cyl(g,amber,.21*f,.513,.45,.023,.006,1,18).rotation.z=pi/2
    }
    sheet(g,trim,face.slice(11),([y,w,b,t],i)=>{
      const k=.015+.54*Math.min(i/7,1)
      return [-1,-.61,0,.61,1].map(v=>[v*w*k,y,t+.011-(t-b)*.48*Math.abs(v*k)**1.6])
    })
    for(const f of sides){
      sheet(g,body.color.r>body.color.b?chrome:alloy,face.slice(13,21),([y,w,b,t],i)=>{
        const k=.006+i*.061
        return [Math.max(.002,k-.158*Math.sin(i*pi/7)),k].map(k=>[k*w*f,y,t+.019-(t-b)*.48*k**1.6])
      },f)
    }
    egg(g,chrome,0,.782,.498,.024,.012,.01,18,8).rotation.x=-.79
    egg(g,trim,0,.786,.502,.02,.009,.009,18,8).rotation.x=-.79
    // Short mudguard following the tire arc.
    const guard=curve([[.385,.039,.216],[.416,.076,.369],[.47,.079,.434],[.557,.083,.473],[.677,.083,.488],[.763,.072,.475],[.82,.048,.449],[.842,.003,.432]])
    sheet(g,trim,guard,([z,w,y])=>Array.from({length:17},(_,i)=>{
      const a=(8-i)*.189
      return [Math.sin(a)*w,y-(1-Math.cos(a))*.83*w,z]
    }))
  }
  const gauge=finish(0xffffff,.179,.14,1.25,paint(640,320,(c,w,h)=>{
    c.fillStyle='#182334';c.fillRect(0,0,w,h);c.translate(w/2,242)
    c.textAlign='center'
    for(let i=-28;i<=28;i++){
      c.save();c.rotate(i*.051);c.fillStyle=i>19?'#e85d38':'#effdff'
      c.fillRect(-1.5,-216,3,i%4===0?24:9)
      if(i%4===0){c.font='bold 20px Arial';c.fillText((i+28)*2.5,0,-168)}
      c.restore()
    }
    c.strokeStyle='#b7c9d0';c.lineWidth=6;c.beginPath();c.arc(0,0,221,3.27,6.15);c.stroke()
    c.fillStyle='#d5cec0';c.font='bold 18px Arial';c.fillText('km/h',0,-133)
    c.fillStyle='#829694';c.fillRect(-75,-108,150,48)
    c.font='bold 38px monospace';c.fillStyle='#192631';c.fillText('32718',0,-71)
    c.save();c.rotate(-1.42);c.fillStyle='#ed4721';c.fillRect(-4,-177,8,208);c.restore()
    c.fillStyle='#85898e';c.beginPath();c.arc(0,0,19,0,pi*2);c.fill()
    for(const sign of sides){
      c.fillStyle='#35443e';c.beginPath();c.arc(213*sign,-40,22,0,pi*2);c.fill()
      c.fillStyle='#7e9188';c.font='30px Arial';c.fillText(sign===1?'→':'←',213*sign,-31)
    }
  }))
  function steering(g,body,turn){
    const bar=group(g,0,.948,.368,turn)
    cyl(bar,trim,0,-.104,0,.072,.143,1.28,24)
    loft(bar,trim,[[-.097,.076,-.076,.105],[-.075,.114,-.088,.159],[-.055,.172,-.098,.129],[-.038,.214,-.104,.072],[.037,.221,-.11,.043],[.059,.188,-.128,.019],[.081,.139,-.116,-.005],[.096,.094,-.089,-.033]],.68,36)
    const rows=curve([[-.085,.052,.123,.154],[-.072,.102,.098,.183],[-.047,.177,.022,.18],[-.028,.217,-.066,.173],[.012,.228,-.077,.152],[.052,.219,-.091,.119],[.065,.164,-.095,.106],[.086,.102,-.073,.081],[.096,.061,-.05,.054],[.099,.012,-.022,.021]])
    for(const f of sides){
      sheet(bar,body,rows,([y,w,b,t])=>[[0,1],[.22,.98],[.45,.923],[.63,.833],[.803,.67],[.95,.44],[1,.24],[.99,.184],[.95,.173],[.62,.235],[0,.295]].map(([x,z])=>[x*f*w,y,mix(b,t,z)]),f)
    }
    const aperture=curve([[-.063,.014,.187],[-.054,.051,.186],[-.017,.079,.174],[.036,.123,.137],[.051,.117,.122],[.057,.077,.12],[.062,.016,.124]])
    const lensPt=([y,w,z],x)=>{
      const brow=Math.max(0,(y-.028)/.035)**2
      return [w*x,y-.014*brow*(1-Math.abs(x*w)/.12),z-.036*x*x*w/.12+.013*(1-x*x)+.006+.011*brow]
    }
    sheet(bar,optic,aperture,r=>Array.from({length:19},(_,i)=>lensPt(r,i/9-1)),1,([x,y])=>[x/.25+.5,y/.146+.51])
    const bulb=group(bar,0,-.002,.186)
    bulb.rotation.x=.52
    ring(bulb,chrome,0,0,.001,.018,.0015,24)
    egg(bulb,metal,0,0,.004,.013,.013,.005,18,10)
    egg(bulb,chrome,0,.001,.008,.008,.008,.0035,18,10)
    const rim=aperture.map(r=>lensPt(r,-1)).concat([...aperture].reverse().map(r=>lensPt(r,1)))
    rim.push(rim[0])
    tube(bar,trim,rim,.007,52,7)
    tube(bar,chrome,rim.map(([x,y,z])=>[x,y,z+.0048]),.003,52,6)
    for(const f of sides){
      tube(bar,trim,rows.slice(8,22).map(([y,w,b,t])=>[w*.994*f,y,b+(t-b)*.185]),.0028,12)
    }
    const dash=group(bar,0,.092,-.099,pi)
    dash.rotation.order='YXZ';dash.rotation.x=-1.007
    for(const [radius,z,m] of [[.117,0,trim],[.105,.009,metal],[.102,.011,gauge]]){
      mesh(dash,new T.CircleGeometry(1,36),m,0,0,z,radius,radius*.521,1)
      if(m===trim){
        const c=cyl(dash,trim,0,0,-.021,radius,.043,1,36)
        c.rotation.x=pi/2;c.scale.z*=.521
      }
    }
    for(const f of sides){
      const bolt=group(dash,f*.113,0,-.003)
      cyl(bolt,gap,0,0,0,.006,.004,1,12).rotation.x=pi/2
      box(bolt,alloy,0,0,.002,.008,.001,.001).rotation.z=.6
      const grip=group(bar,.218*f,.002,-.026,.225*f)
      const pod=group(grip,-.014*f,-.004,-.021)
      loft(pod,trim,[[-.039,.016,-.032,.026],[-.033,.023,-.047,.044],[.018,.026,-.047,.052],[.036,.02,-.028,.032]],.47,16)
      for(let i=-1;i<=1;i++){
        const key=group(pod,0,i*.021,i===1?-.044:-.049)
        key.rotation.x=i===1?.51:0
        loft(key,i===1&&f===1?red:hard,[[-.008,.012,-.005,.009],[-.005,.016,-.009,.011],[.005,.016,-.009,.011],[.008,.013,-.005,.009]],.5,12)
        box(key,metal,0,0,-.009,.01,.002,.001)
      }
      const gripPart=(m,x,r,w,n=16)=>{cyl(grip,m,x*f,0,0,r,w,1,n).rotation.z=pi/2}
      gripPart(trim,.067,.016,.136)
      gripPart(hard,.012,.023,.009)
      for(let j=0;j<14;j++)gripPart(trim,.024+.0073*j,.0168,.002,12)
      gripPart(hard,.128,.017,.003)
      gripPart(alloy,.132,.018,.019)
      gripPart(gap,.142,.009,.003,8)
      tube(grip,alloy,[[0,0,.022],[.02*f,-.005,.061],[.082*f,-.013,.064],[.145*f,-.021,.051]],.0062,10,6)
      egg(grip,alloy,.145*f,-.021,.051,.009,.009,.009)
      cyl(bar,trim,.185*f,.056,-.025,.017,.058,.52)
      tube(bar,alloy,[[.185*f,.076,-.025],[.19*f,.127,-.025],[.208*f,.149,-.025],[.278*f,.187,-.019]],.007,10,8)
      rod(bar,trim,[.201*f,.144,-.025],[.268*f,.184,-.019],.012,10,1.46)
      const m=group(bar,.312*f,.208,-.018,-.33*f)
      m.rotation.x=.09
      m.rotation.z=.313*f
      const sh=curve([[-.055,.027,-.013,.014],[-.046,.056,-.02,.023],[-.019,.085,-.024,.033],[.018,.085,-.024,.032],[.046,.066,-.019,.023],[.055,.035,-.015,.009],[.056,.008,-.014,-.009]],2)
      loft(m,trim,sh,.705,24)
      const pane=curve([[-.046,.014],[-.036,.051],[-.013,.074],[.018,.074],[.037,.053],[.045,.021]])
      sheet(m,mirror,pane,([y,w])=>Array.from({length:9},(_,i)=>[w*(i/4-1),y,-.027+.003*(y/.045)**2]),-1)
      const edge=pane.map(([y,w])=>[w,y,-.026]).concat([...pane].reverse().map(([y,w])=>[-w,y,-.026]))
      tube(m,trim,[...edge,edge[0]],.004,36)
    }
  }

  function scooter(g,body,kind,basket){
    chassis(g,lib,kind)
    flank(g,body)
    rear(g)
    apron(g,body)
    steering(g,body,kind%2?.134:-.089)
    if(kind===1)helmet(g,lib,kind)
    if(basket){
      // A wire shopping basket bolted to the apron of the grocery scooters.
      const frame=group(g,0,.542,.813);
      for(const f of sides){
        rod(frame,metal,[.103*f,.05,-.13],[.103*f,.16,-.285],.011,6);
        box(frame,hard,.103*f,.076,-.123,.026,.134,.015);
      }
      box(frame,hard,0,0,0,.288,.011,.216);
      for(const f of sides)rod(frame,trim,[.088*f,.02,-.084],[.082*f,.039,-.177],.007,8);
      function rim(a,t){
        const x=Math.cos(a),z=Math.sin(a);
        return [( .149+.041*t)*Math.sign(x)*Math.abs(x)**.423, .224*t,
          (.109+.023*t)*Math.sign(z)*Math.abs(z)**.423];
      }
      for(let j=0;j<5;j++){
        const profile=Array.from({length:29},(_,k)=>rim(k*pi/14,j/4));
        tube(frame,trim,profile,j===4?.006:.0035,32,5);
      }
      for(let j=0;j<36;j++){
        const a=j*pi/18;
        rod(frame,trim,rim(a,0),rim(a,1),.003,4);
      }
      box(frame,hard,0,.167,.129,.088,.054,.012);
      box(frame,metal,0,.167,.137,.069,.029,.005);
    }
    if(kind===2){
      const k=group(g,0,.762,-.815);
      box(k,hard,0,0,0,.331,.045,.296);
      loft(k,hard,[[.032,.176,-.176,.122],[.127,.236,-.216,.168],[.193,.223,-.199,.157]],.485,24);
      loft(k,trim,[[.182,.239,-.213,.168],[.249,.225,-.196,.16],[.319,.156,-.168,.143]],.48,24);
      loft(k,gap,[[.169,.237,-.218,.168],[.181,.241,-.22,.17],[.19,.24,-.218,.17]],.49,30)
      windowPanel(k,ruby,[[-.208,.134,-.183,-.203,.159,-.187],[-.15,.123,-.21,-.151,.161,-.212],[0,.118,-.222,0,.16,-.223],[.15,.123,-.21,.151,.161,-.212],[.208,.134,-.183,.203,.159,-.187]],1,-.003)
      box(k,trim,0,.16,-.228,.091,.068,.019)
      cyl(k,metal,0,.147,-.24,.014,.008,1,16).rotation.x=pi/2
      box(k,gap,0,.147,-.245,.013,.003,.003)
    }
  }
  // Only four distinct assemblies need to be built. Clones share the fine
  // chassis meshes, hardware, lenses and upholstery until static batching.
  const models=new Map()
  parking.forEach(([id,target,x,yaw,color,,kind,basket=false],index)=>{
    const street=ctx.streets[id]
    const s=id==='main'?target:clearGate(street,Math.sign(x),target,.946,1.22)
    const body=finish(color,kind===2?.265:kind===1?.153:.183,.32,2.48)
    body.userData.parkingS=s;body.userData.parkingStreet=id
    body.bumpMap=drops;body.bumpScale=.32
    const key=basket?3:kind
    if(!models.has(key)){
      const model=new T.Group()
      scooter(model,body,kind,basket)
      models.set(key,{model,body})
    }
    const template=models.get(key)
    const g=template.model.clone()
    g.traverse(o=>{
      if(o.material===template.body)o.material=body
      if(o.material===plate)o.geometry=plates.cells[index]
    })
    g.position.x=x;g.rotation.y=yaw
    street.frame(s).add(g)
    ctx.obstacle(g,0,0,.294,.87,true)
  })

  // Narrow step-through commuters. The stand, pedals and wheels are set
  // relative to the leaning frame while the contact shadows stay level.
  const {mat,contact}=lib
  function bicycle(coat,basket){
    const bike=new T.Group(),g=group(bike)
    g.rotation.z=.085
    for(const front of [false,true]){
      const z=front?.518:-.536
      const hub=group(g,0,.308,z)
      ring(hub,trim,0,0,0,.291,.018,44,9).rotation.y=pi/2
      ring(hub,metal,0,0,0,.272,.008,44,5).rotation.y=pi/2
      cyl(hub,alloy,0,0,0,.022,.104,1,10).rotation.z=pi/2
      for(let j=0;j<28;j++){
        const a=j*pi/14,f=j%2?1:-1,b=a+.58*f
        rod(hub,metal,[.037*f,.021*Math.cos(b),.021*Math.sin(b)],
          [0,.27*Math.cos(a),.27*Math.sin(a)],.00135,4)
      }
      for(const f of sides)cyl(hub,chrome,.055*f,0,0,.013,.009,1,6).rotation.z=pi/2
      // A thin stamped fender with a rolled edge, held by a wire stay.
      const arc=Array.from({length:23},(_,i)=>{
        const a=front?-1.91+i*.126:-1.66+i*.13
        return [0,.329*Math.cos(a),.329*Math.sin(a)]
      })
      for(const f of sides){
        tube(hub,metal,arc.map(([x,y,z])=>[.019*f,y,z]),.006,23,5)
        rod(hub,metal,[.052*f,0,0],[.02*f,arc[2][1],arc[2][2]],.0035,4)
      }
      tube(hub,metal,arc,.009,23,6).scale.x=2.46
      contact(bike,0,0,z,.156,.29)
    }
    // One-piece low step frame, headset, fork and rear triangle.
    tube(g,coat,[[0,.715,.391],[0,.55,.298],[0,.341,.128],[0,.285,-.105]],.023,12,8)
    tube(g,coat,[[0,.795,.371],[0,.534,.185],[0,.446,.022],[0,.446,-.154]],.014,13,7)
    rod(g,coat,[0,.282,-.104],[0,.741,-.229],.019,9)
    rod(g,chrome,[0,.711,-.221],[0,.849,-.255],.014,8)
    cyl(g,alloy,0,.733,-.226,.023,.021,1,9).rotation.x=-.266
    rod(g,coat,[0,.635,.417],[0,.857,.359],.023,10)
    rod(g,chrome,[0,.837,.364],[0,.968,.33],.015,9)
    for(const f of sides){
      const axle=[.049*f,.308,-.536]
      rod(g,coat,axle,[.026*f,.285,-.105],.011,7)
      rod(g,coat,axle,[.012*f,.703,-.218],.009,6)
      tube(g,coat,[[.049*f,.308,.518],[.039*f,.445,.465],[.035*f,.628,.413],[0,.651,.405]],.012,9,7)
      rod(g,chrome,[.052*f,.307,-.536],[.07*f,.699,-.651],.005,6)
      box(g,metal,.07*f,.702,-.542,.014,.014,.433)
      rod(g,metal,[.07*f,.702,-.336],[0,.682,-.217],.007)
      tube(g,chrome,[[0,.948,.336],[.14*f,.966,.376],[.208*f,1.011,.342],[.255*f,1.005,.204]],.011,11,7)
      rod(g,trim,[.232*f,1.01,.269],[.263*f,1.004,.169],.017,8)
      rod(g,alloy,[.226*f,1.005,.283],[.202*f,.974,.18],.005,5)
      tube(g,gap,[[.219*f,1.004,.287],[.126*f,.933,.441],[.034*f,.841,.406],[.031*f,.595,.43]],.0032,11,4)
    }
    for(let j=0;j<5;j++)box(g,metal,0,.701,-.748+j*.101,.14,.012,.013)
    box(g,trim,0,.677,-.75,.081,.045,.023)
    box(g,red,0,.678,-.763,.071,.034,.009)
    egg(g,chrome,-.186,1.027,.352,.026,.021,.026)
    egg(g,leather,0,.857,-.27,.104,.041,.093)
    egg(g,leather,0,.858,-.189,.05,.031,.099)
    const crank=group(g,0,.285,-.105)
    cyl(crank,metal,0,0,0,.033,.136,1,11).rotation.z=pi/2
    cyl(crank,alloy,-.058,0,0,.091,.019,1,22).rotation.z=pi/2
    ring(crank,metal,-.069,0,0,.083,.006,24).rotation.y=pi/2
    for(const f of sides){
      rod(g,alloy,[-.058,.308+.041*f,-.536],[-.058,.285+.087*f,-.108],.005,5)
      rod(crank,metal,[.078*f,0,0],[.079*f,.124*f,.105*f],.011,6)
      box(crank,trim,.13*f,.124*f,.105*f,.113,.024,.075)
      for(const v of sides)box(crank,amber,.132*f,.124*f,.105*f+v*.038,.073,.012,.004)
    }
    rod(g,hard,[-.038,.274,-.27],[-.182,.017,-.42],.009,7)
    box(g,trim,-.182,.022,-.42,.031,.013,.044)
    contact(bike,-.18,0,-.42,.097,.11)
    contact(bike,0,0,-.064,.565,1.87)
    if(basket){
      const c=group(g,0,.693,.547)
      box(c,hard,0,0,0,.259,.011,.207)
      for(const f of sides){
        rod(g,metal,[f*.051,.307,.516],[f*.078,.699,.603],.006)
        rod(g,metal,[f*.036,.795,.385],[f*.069,.779,.45],.006)
      }
      const edge=(a,t)=>{
        const rounded=x=>Math.sign(x)*Math.abs(x)**.54
        return [(.136+.048*t)*rounded(Math.cos(a)),t*.211,(.107+.021*t)*rounded(Math.sin(a))]
      }
      for(let j=0;j<32;j++)rod(c,trim,edge(pi*j/16,0),edge(pi*j/16,1),.0026,4)
      for(const t of [.016,.354,.693,1]){
        const path=Array.from({length:25},(_,j)=>edge(j*pi/12,t))
        tube(c,trim,path,t===1?.005:.0027,28,4)
      }
    }
    return bike
  }
  const cycles=[bicycle(mat(0x37766f,.326,.36),true),bicycle(mat(0x97443c,.38,.31),false)]
  for(const [id,target,x,yaw,k] of [['main',-19.52,-2.22,.074,0],['main',73.26,2.23,pi+.081,1],
      ['east',4.78,2.22,pi+.093,0],['east',74.59,2.24,-.088,1],['mid',33.16,-2.21,.082,0]]){
    const street=ctx.streets[id],s=clearGate(street,Math.sign(x),target,.92,1.52)
    const g=cycles[k].clone()
    g.position.x=x;g.rotation.y=yaw;street.frame(s).add(g)
    ctx.obstacle(g,0,0,.224,.854,true)
  }
}
