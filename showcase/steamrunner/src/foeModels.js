// Clockwork garrison. Forge combines the different finishes on a moving part
// in one indexed mesh. Local +Z faces back along the escape route.
import * as T from 'three'
import {Forge,TAU,finish,iron,black,ebony,steel,gold,brass,copper,bronze,crimson,amber,cyan} from './actorForge.js'
import {clamp} from './course.js'

const red=finish(0xff2210,.26,.15,4.5),hot=finish(0xffad4e,.14,.18,5)
const enamel=finish(0xe09616,.54,.29),blood=finish(0x9c1a22,.49,.29)
const optic=finish(0x087889,.46,.18,1.1),indigo=finish(0x243245,.52,.27)
const sides=[-1,1]
function part(f,name){
  const m=f.mesh()
  m.name=name
  m.castShadow=m.receiveShadow=true
  return m
}
function ring(f,m,x,y,z,r,gauge,n=24){
  const path=[]
  for(let j=0;j<=n;j++){
    const a=TAU*j/n
    path.push([x+r*Math.cos(a),y+r*Math.sin(a),z])
  }
  f.pipe(m,gauge,path)
}
function bolts(f,x,y,z,r,count,rivet=.025,m=gold){
  for(let i=0;i<count;i++){
    const a=TAU*i/count
    f.pin(m,x+Math.cos(a)*r,y+Math.sin(a)*r,z,rivet,rivet,rivet*.62,6)
  }
}
function vertical(f,m,x,y,z,r,length,n=12){
  f.pipe(m,r,[[x,y-length*.5,z],[x,y+length*.5,z]],n)
}
function insulator(f,x,y,z,hot,r=1){
  vertical(f,ebony,x,y,z,.102*r,.7*r)
  for(let i=-3;i<=3;i++)vertical(f,i%2?brass:hot,x,y+i*r*.07,z,(i%2?.16:.128)*r,.048*r)
  f.pin(gold,x,y+.31*r,z,.134*r,.1*r,.134*r)
  f.pin(hot,x,y-.33*r,z,.125*r,.16*r,.125*r)
}
// The grounded end of the discharge is a small free-flying induction bobbin.
export function bobbin(color){
  const f=new Forge()
  insulator(f,0,0,0,color,1.14)
  f.loft(copper,[[0,-.64,0,.038],[0,-.45,0,.206],[0,-.43,0,.188]])
  f.loft(iron,[[0,.34,0,.24],[0,.43,0,.3],[0,.52,0,.19],[0,.55,0,.11]])
  vertical(f,color,0,.411,0,.302,.039)
  for(const sign of sides)f.pipe(brass,.028,[[0,.48,0],[sign*.25,.22,0],[sign*.24,-.32,0],[0,-.48,0]])
  return part(f,'Induction pin')
}

function wings(){
  const f=new Forge(),vertices=[],indices=[],colors=[]
  // Champlevé copper veins divide two amber membranes on each side.
  const spans=[
    [[0,0],[.38,.32],[1.4,.72],[1.71,.61],[1.59,.37],[.9,.025],[.4,-.02]],
    [[0,-.08],[.44,-.06],[1.18,-.16],[1.41,-.41],[1.36,-.59],[.88,-.69],[.33,-.39]]
  ]
  for(const span of spans){
    const base=vertices.length/3
    const path=span.map(([x,z],i)=>{
      const point=[x,.09*Math.sin(2*x),z]
      vertices.push(...point);colors.push(.9+x*.87,.35+x*.31,.045+x*.22,.46-.16*x)
      if(i>=2)indices.push(base,base+i-1,base+i)
      return point
    })
    f.pipe(brass,.024,[...path,path[0]],6)
    f.pipe(enamel,.039,path.slice(0,3),6)
    for(let k=3;k<=5;k++){
      f.pipe(gold,.009,[path[0],path[k]],5)
      f.pin(brass,...path[k],.032,.032,.032,6)
    }
    f.pipe(amber,.013,path.slice(2,5),6)
  }
  f.pin(bronze,0,0,0,.114,.114,.114)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geo.setIndex(indices)
  const m=part(f,'Amber-veined double wing')
  const skin=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false}))
  skin.renderOrder=6
  m.add(skin)
  return m
}

export function wasp(){
  const f=new Forge()
  // Narrow waist, striped boiler abdomen, hooked emitters and antennae.
  f.pin(ebony,0,.02,-.12,.51,.45,.73,16)
  f.pin(enamel,0,.12,-.12,.478,.41,.69,16)
  f.pipe(iron,.21,[[0,.01,-.52],[0,.18,-.94]],12)
  for(let j=0;j<7;j++){
    const u=j/6,r=.18+.32*Math.sin(Math.PI*(u*.91+.03))
    const z=-.71-.163*j,y=.13+j*.049
    f.sweep(j%2?ebony:enamel,[[0,y-.04,z+.1,r*.91,r*.85],[0,y,z,r*1.04,r],[0,y+.04,z-.115,r,r*.92]],14)
    f.band(brass,z-.09,r+.014,.022,y+.035,0,.94)
  }
  f.sweep(steel,[[0,.42,-1.7,.145],[0,.47,-1.93,.092],[0,.43,-2.31,.004]])
  f.pin(iron,0,-.035,.434,.542,.45,.52,18,.86)
  f.loft(brass,[[0,-.24,.86,.045,.076],[0,.164,.87,.086,.12],[0,.345,.696,.13,.119],[0,.466,.311,.092,.12]],10,.6)
  for(const s of sides){
    const x=.274*s
    f.pin(bronze,x,.034,.79,.289,.293,.21,14)
    f.pin(black,x,.034,.819,.269,.27,.21,14)
    f.pin(optic,x,.034,.843,.241,.24,.208,14)
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      const dx=i*.085+(j%2)*.035,dy=j*.071
      const d=dx*dx+dy*dy
      if(d>.041)continue
      f.pin(cyan,x+dx,.032+dy,.831+Math.sqrt(.048-d),.036,.035,.031,6)
    }
    f.sweep(steel,[[s*.331,-.222,.704,.113],[s*.322,-.366,.844,.104],[s*.161,-.521,1.054,.069],[s*.023,-.482,1.15,.008]],8,.55)
    f.pipe(brass,.032,[[s*.146,.317,.534],[s*.224,.645,.66],[s*.521,.864,.713]],7)
    f.pin(cyan,s*.521,.864,.713,.049,.057,.048,8)
    for(let i=0;i<3;i++){
      const z=.41-i*.4,k=s*(.81+.12*Math.sin(i*2))
      f.pipe(brass,.053,[[s*.26,-.106,z],[k,-.32,z-.16],[k,-.54,z]],8)
      f.pin(iron,k,-.54,z,.086,.092,.086,9)
      f.sweep(copper,[[k,-.54,z,.067],[k*.91,-.679,z+.13,.068],[k*.58,-.921,z+.24,.036],[s*.31,-.96,z+.346,.004]],8)
      f.pin(gold,k,-.54,z+.067,.044,.043,.045,6)
    }
    f.pipe(iron,.09,[[0,.1,0],[s*.43,.283,0]])
    f.band(brass,-.01,.133,.13,.282,s*.451)
    f.band(gold,.092,.079,.116,.28,s*.451,1,8)
  }
  // The sting of this model fires from its ventral Tesla coil.
  f.loft(iron,[[0,-.753,0,.216],[0,-.493,0,.319],[0,-.323,0,.305]])
  insulator(f,0,-.916,0,cyan)
  const shell=part(f,'Vespid • Tiger boiler')
  const wing=wings(),pair=[wing.clone(),wing]
  for(let j=0;j<2;j++){
    const w=pair[j],s=sides[j]
    shell.add(w)
    w.position.set(s*.445,.296,0)
    w.scale.x=s
  }
  return {shell,update(f,t){
    const k=1-f.load
    shell.rotation.set(-.09*k+.024*Math.sin(t*5),-f.side*(.41+k*.24),.036*Math.sin(t*3)+k*.119*f.side)
    shell.position.set(f.side*(f.w/2+.79+.21*k),1.943+.33*k+.029*Math.sin(t*4.6)+.88*f.decay,.04)
    for(let j=0;j<2;j++){
      const s=sides[j],w=pair[j]
      w.rotation.set(.18*Math.sin(t*31),s*(.32+.13*Math.cos(49*t)),s*(.28+.59*Math.sin(49*t+.17)))
    }
  }}
}

// The sentinel is a watchful, levitating eye in two spinning cardan rings.
function gimbal(radius,n,inner){
  const f=new Forge()
  ring(f,inner?gold:brass,0,0,0,radius,.049,36)
  ring(f,inner?red:copper,0,0,.041,radius,.017,36)
  for(let i=0;i<n;i++){
    const a=i*TAU/n,x=Math.cos(a),y=Math.sin(a)
    f.band(iron,0,.099,.119,radius*y,radius*x,1,8)
    f.band(i%2?gold:red,.065,.053,.019,radius*y,radius*x,1,7)
    if(i%2===0&&!inner)f.sweep(brass,[[radius*x,radius*y,0,.078],[(radius+.21)*x,(radius+.21)*y,0,.01]],6)
  }
  return part(f,'Regulator ring')
}
export function sentry(){
  const f=new Forge()
  f.loft(indigo,[[0,-.68,-.303,.29,.18],[0,-.293,-.32,.448,.31],[0,.32,-.28,.468,.34],[0,.55,-.24,.31,.29]],14,.67)
  // A quartet of curved bronze fins and small nozzles suspend the regulator.
  for(const s of sides){
    for(let j=0;j<2;j++){
      const x=(.45+j*.41)*s,z=-.43+j*.23
      f.sweep(indigo,[[s*.17,.07,z,.148],[s*.34,-.42,z-.07,.233],[x,-.828,z,.117],[x,-1.218+j*.18,z+.25,.015]],10,.47)
      f.pipe(brass,.036,[[s*.38,-.23,z+.04],[x*1.16,-.779,z+.12],[x,-1.203+j*.18,z+.249]])
      f.pipe(red,.023,[[s*.38,-.412,z+.123],[x,-.807,z+.17],[x,-1.11+j*.18,z+.244]])
    }
    f.pipe(copper,.088,[[s*.21,-.46,-.32],[s*.78,-.289,-.34],[s*.986,0,-.138],[s*.996,0,0]])
    f.pin(brass,s*.981,0,0,.129,.129,.139)
    insulator(f,s*.372,.749,-.288,red,.86)
  }
  f.loft(gold,[[0,.42,-.21,.21],[0,.631,-.218,.248],[0,.829,-.187,.092],[0,1.297,-.163,.009]],10)
  f.pin(ebony,0,0,0,.611,.611,.54,20)
  for(const [mat,z,r,d] of [[brass,.218,.602,.175],[blood,.317,.555,.142],[iron,.411,.54,.097],[gold,.47,.483,.073],[black,.513,.436,.064],[red,.548,.381,.024],[ebony,.573,.337,.046]]){
    f.band(mat,z,r,d,0,0,1,28)
  }
  bolts(f,0,0,.46,.508,16)
  f.pin(crimson,0,0,.596,.316,.316,.197,20)
  f.pin(red,0,0,.692,.177,.267,.132,18)
  f.pin(black,0,0,.79,.052,.245,.042,14)
  f.pin(hot,0,0,.819,.014,.175,.018,12)
  for(const s of sides){
    f.sweep(iron,[[s*.48,.268,.518,.107],[s*.32,.289,.672,.066],[s*.079,.151,.833,.024]],7,.6)
    f.pipe(gold,.017,[[s*.452,.227,.612],[s*.259,.218,.747],[s*.099,.133,.827]],6)
  }
  const shell=part(f,'Arc sentry • Cyclops')
  const inner=gimbal(.73,10,true),outer=gimbal(.957,12,false)
  shell.add(inner,outer)
  return {shell,update(f,t){
    const a=f.load*(1-f.decay),k=1-a
    shell.rotation.y=-f.side*(.35+.37*a+.18*Math.sin(t*2)*k)
    shell.position.set(f.side*(f.w/2+1.13),1.715+.17*k*Math.sin(t*2.5)+.92*f.decay,0)
    inner.rotation.set(.36+.42*Math.sin(t*2),.35*Math.cos(t*3),t*2.51)
    outer.rotation.set(.24*Math.cos(t*3),.15+.33*Math.sin(t*4),-t*1.67)
  }}
}

function bullHead(){
  const f=new Forge()
  f.sweep(iron,[[0,.093,-.31,.491,.49],[0,.123,-.061,.617,.539],[0,.093,.153,.586,.493],[0,-.093,.409,.437,.41],[0,-.227,.589,.397,.318]],14,.69)
  f.loft(blood,[[0,-.091,.507,.134,.08],[0,.145,.452,.173,.144],[0,.398,.227,.277,.177],[0,.559,.1,.208,.168]],9,.51)
  f.pipe(gold,.044,[[0,-.117,.591],[0,.246,.551],[0,.535,.243],[0,.659,-.023]])
  for(const s of sides){
    f.pipe(gold,.021,[[s*.029,.251,.561],[s*.224,.362,.454],[s*.346,.443,.249],[s*.263,.557,.011]],7)
    f.pin(brass,s*.155,.375,.454,.036,.038,.041,8)
    // Ribbed, upswept horns. The curled tips frame the masked face.
    f.sweep(gold,[[s*.433,.24,.047,.226],[s*.798,.237,.098,.183],[s*1.086,.285,.189,.15],[s*1.346,.503,.274,.104],[s*1.441,.731,.319,.07],[s*1.424,.989,.215,.009]],13)
    for(let i=0;i<4;i++){
      const x=.594+.115*i
      f.pipe(i%2?iron:bronze,.236-.018*i,[[x*s,.243,.069+.028*i],[(x+.079)*s,.25,.082+.028*i]],12)
    }
    f.sweep(ebony,[[s*.11,.018,.551,.128],[s*.327,.121,.454,.149],[s*.59,.24,.191,.125]],9,.62)
    f.pipe(amber,.047,[[s*.194,.031,.653],[s*.338,.126,.583],[s*.482,.212,.41]])
    f.pin(hot,s*.264,.071,.622,.058,.071,.057,10)
    f.sweep(brass,[[s*.106,.141,.61,.047],[s*.312,.234,.562,.076],[s*.603,.358,.282,.092],[s*.684,.351,.021,.043]],9,.49)
    f.pipe(bronze,.088,[[s*.57,.171,.092],[s*.511,-.256,.329],[s*.317,-.379,.591]],8)
    for(let i=0;i<3;i++)f.pin(gold,s*(.537-.045*i),-.028-.107*i,.337+.093*i,.037,.039,.039,7)
    f.band(brass,.61,.172,.27,-.217,s*.208)
    f.band(ebony,.751,.145,.028,-.217,s*.208)
    f.band(crimson,.765,.117,.03,-.217,s*.208)
    f.band(black,.785,.092,.023,-.217,s*.208)
    for(let j=-1;j<=1;j++)f.pipe(steel,.014,[[s*.208+j*.054,-.291,.801],[s*.208+j*.054,-.143,.801]],6)
  }
  ring(f,gold,0,-.349,.802,.164,.032,20)
  f.loft(ebony,[[0,-.594,.339,.193,.132],[0,-.511,.437,.383,.257],[0,-.418,.363,.398,.278]],10,.59)
  return part(f,'Breaker • Mask and horns')
}

function boiler(){
  const f=new Forge()
  f.sweep(ebony,[[0,-.121,-1.326,.398,.317],[0,-.024,-1.087,.676,.509],[0,-.044,-.257,.74,.606],[0,.059,.384,.811,.646],[0,.091,.67,.641,.502]],14,.81)
  for(let j=0;j<5;j++){
    const z=.245-j*.308,r=.833-j*.024
    f.sweep(j%2?iron:bronze,[[0,.013,z+.216,r*.88,r*.741],[0,.009,z+.121,r,r*.789],[0,0,z-.107,r,r*.778]],12,.78)
    f.band(j%2?copper:brass,z-.084,r*1.043,.067,0,0,.827)
  }
  for(const s of sides){
    const x=.482*s
    f.loft(iron,[[x,.32,-.51,.261],[x,.574,-.51,.244],[x,.859,-.539,.136],[x,1.06,-.63,.143],[x,1.141,-.675,.233],[x,1.213,-.69,.233]],14)
    for(let i=0;i<4;i++)vertical(f,i===3?amber:brass,x,.528+i*.126,-.51-.021*i,.263-i*.027,.059)
    vertical(f,gold,x,1.192,-.69,.25,.049)
    vertical(f,black,x,1.217,-.69,.206,.024)
    vertical(f,amber,x,1.233,-.69,.134,.016)
    f.pipe(copper,.069,[[x,.107,-1.186],[s*.782,.287,-.853],[s*.894,.258,.341],[s*.594,.457,.665]])
    f.sweep(iron,[[s*.24,.029,.295,.282],[s*.669,.136,.299,.392],[s*.848,.113,.36,.271]],12)
    for(let i=0;i<4;i++){
      const y=.072*i-.072
      f.pipe(i%2?hot:brass,.023,[[s*.558,y,.684],[s*.776,y+.107,.635],[s*.904,y+.129,.517]],6)
    }
  }
  return part(f,'Breaker • Twin furnaces')
}
function legParts(){
  const f=new Forge()
  f.loft(iron,[[0,-.713,0,.167,.148],[0,-.467,0,.184,.19],[0,-.184,.031,.249,.283],[0,.084,0,.22,.214],[0,.194,0,.133,.122]],10,.67)
  vertical(f,brass,0,-.336,0,.245,.078)
  f.pipe(bronze,.201,[[.122,0,0],[.262,0,0]],12)
  f.pipe(gold,.119,[[.254,0,0],[.309,0,0]],8)
  f.pipe(ebony,.143,[[.116,-.692,0],[.201,-.692,0]],10)
  f.pipe(steel,.073,[[.19,-.692,0],[.239,-.692,0]],8)
  const shin=new Forge()
  vertical(shin,iron,0,-.329,0,.117,.691)
  for(const s of sides){
    vertical(shin,copper,0,-.207,s*.123,.064,.314)
    vertical(shin,steel,0,-.471,s*.123,.043,.314)
  }
  for(const y of [-.093,-.28,-.624])vertical(shin,brass,0,y,0,.174,.069)
  const shoe=new Forge()
  shoe.loft(ebony,[[0,-.166,.071,.214,.243],[0,-.11,.063,.235,.264],[0,-.011,0,.212,.22],[0,.086,0,.127,.15]],10,.51)
  for(const s of sides)shoe.pin(brass,s*.107,-.067,.193,.102,.091,.145,8,.5)
  return [part(f,'Shoulder'),part(shin,'Piston'),part(shoe,'Sabatons')]
}

export function ram(){
  const shell=new T.Group(),body=boiler(),head=bullHead()
  body.add(head)
  shell.add(body)
  const parts=legParts(),legs=[]
  for(const s of sides)for(const front of sides){
    const [upper,lower,foot]=parts.map(m=>m.clone())
    upper.scale.x=s
    shell.add(upper);upper.add(lower);lower.add(foot)
    lower.position.y=foot.position.y=-.69
    legs.push({s,front,upper,lower,foot})
  }
  return {shell,body,update(f,t){
    const charge=Math.max(0,f.age-.64)
    const run=f.armed?1-f.retreat:0,phase=charge*TAU*3.51
    const kneel=f.armed?Math.max(0,1-6*charge):f.load
    const base=1.303-.235*kneel+.069*run*Math.sin(phase*2)+.017*Math.sin(t*4.3)
    body.position.set(0,base,-.04)
    body.rotation.set(.095*kneel+.048*Math.sin(phase*2)*run,0,.061*Math.cos(phase)*run)
    head.position.set(0,.018+.042*Math.sin(phase*2)-.107*kneel,.736)
    head.rotation.set(.185*kneel+.088*run+.046*Math.sin(t*7),.061*Math.sin(t*3),.033*Math.cos(t*3.7))
    // Two equal-length links per piston leg. The swing phase lifts each
    // shoe, the support phase plants it until the next contact.
    for(const {s,front,upper,lower,foot} of legs){
      const a=phase+(front<0?3.03:0)+(s<0?1.34:0)
      const lift=.32*run*Math.max(Math.sin(a),0)
      const dz=.427*run*Math.cos(a)+.136*front-.12*kneel
      const dy=base-.166-lift
      const knee=-front*Math.acos(clamp((dy*dy+dz*dz)/(.69*.69*2)-1,-1,1))
      const angle=Math.atan2(-dz,dy)-knee*.5
      upper.position.set(s*.651,base,front*.773-.286)
      upper.rotation.x=angle
      lower.rotation.x=knee
      foot.rotation.x=-angle-knee
    }
  }}
}
