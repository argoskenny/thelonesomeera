import * as THREE from 'three'
import {height,baseHeight,path,width,river,bank,water,noise,rng,ramp} from './world.js'
import {v,dir,add,tau,Batch,plantMaterials,woodyStrip,leaf,atlas} from './botany.js'
const {abs,min,max,cos,sin,hypot,floor,sqrt}=Math
const radius=96, cell=24
const cells=2*radius/cell
const pick=(a,random)=>a[floor(a.length*random())]
const ground=(x,z)=>v(x,height(x,z),z)
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const isWet=(x,z)=>abs(x-river(z))<bank(z)+.06||water(x,z)>-100
const nearPath=(x,z)=>abs(path(z)-x)-width(z)

function planting(ctx){
  const tiles=Array.from({length:cells*cells},()=>[])
  const random=rng(92741)
  const rocks=ctx.colliders.slice()
  // Place the elders first, then fill only the available light gaps with young trees.
  function place(x,z,r,h,style,hero=false){
    if(isWet(x,z)||nearPath(x,z)<r+.24||abs(x-river(z))<bank(z)+r*.78)return
    if(hypot(x,z-24)<1.52)return
    const pos=ground(x,z)
    const h0=baseHeight(x,z)
    const slope=Math.max(abs(baseHeight(x+1,z)-h0),abs(baseHeight(x,z+1)-h0))
    if(slope>1.55)return
    const tile=floor((x+radius)/cell)+cells*floor((z+radius)/cell)
    const clearance=r*2.55+(hero?.2:.56)
    for(const i of [-cells,0,cells])for(const j of [-1,0,1]){
      const adjacent=tiles[tile+i+j]
      if(adjacent)for(const t of adjacent)if(dist(t.pos,pos)<clearance+t.r*2.65) return
    }
    if(!hero)for(const rock of rocks)if(abs(rock.x-x)<r+rock.r&&dist(rock,pos)<r+rock.r*.88)return
    const seed=floor(random()*1e9)
    // Retain the seed and competition footprint at the wind-exposed ridge,
    // even where the overstory thins out, so the rest of the valley is stable.
    const gap=z>=1&&z<=19&&abs(x+47-.36*(17-z))<6
    tiles[tile].push({pos,r,h,style,seed,hero,gap})
    if(!gap)ctx.colliders.push({x,z,r:r*1.10+.03})
  }
  for(const [x,z,r,h,type] of [
    [-.85,20.16,.91,28,0],[4.42,21.55,.49,20,1],[6.8,17.5,.48,25,1],
    [-3,15.3,.39,16,0],[-6.31,9.79,1.26,32,1],[3.96,10.7,.72,23,0],
    [1.82,-10.3,.88,25,0],[-7.9,-5,.69,19,1],[-4.3,28,.66,25,1]
  ])place(x,z,r,h,type,true)

  for(let i=0;i<4250;i++){
    const x=(random()*2-1)*radius, z=(random()*2-1)*radius
    const humidity=noise(.096*x,.096*z), cover=noise(.061*x+33,.054*z+66)
    // Keep a broken, sun-facing gap above the upper run of the stream.
    const clearing=ramp(4,1,abs(x-.38*(24-z)))*ramp(14,4,z)*ramp(-30,-12,z)
    if(random()<(.74-cover)*.92+clearing*.88)continue
    const style=random()<.21+.51*humidity?1:0
    const age=i<280?.85+.52*random():i<1600?.47+.55*random():.22+.38*random()
    const r=age*(.26+random()*.25)*(i<125?1.47:1)
    const h=(style?29:21)*age*(.77+.4*random())
    place(x,z,r,h,style)
  }
  return tiles.map(tile=>tile.filter(tree=>!tree.gap))
}

function nestFronds(leafBatch,random,pos,size,n,epiphyte=false){
  for(let i=0;i<n;i++){
    const a=i*2.4+random()*.58,h=size*(.34+random()*.53),l=size*(.32+.66*random())
    const ax=dir(a,l,h*(epiphyte?1.01:.85))
    const rect=pick(atlas.fern,random), width=(.127+.141*random())*size
    leaf(leafBatch,pos,ax,a,(random()-.5)*.67,width,rect,[.84,.99,.82],.011,7,size*(.95+random()*1.08))
  }
}

function grow(ctx,tree,bark,crowns,details,epiphytes,spores,strands){
  const {pos,r,h,style:cedar,seed,hero}=tree,random=rng(seed)
  const phi=random()*tau,phase=random()*tau,kind=cedar?0:1
  const lean=dir(phi,h*(cedar?.021+.073*random():.047+.166*random()))
  const amount=cedar?.021:.041,turn=phi+1.17
  const tints=.91+random()*.57
  const trunk=[]
  const stem=t=>{
    if(trunk.length===bends+3){
      const u=min(bends-.0001,max(0,(t-collar)/(1-collar)*bends)),j=floor(u)
      if(t<collar)return trunk[1][0].clone().lerp(trunk[2][0],t/collar)
      return trunk[2+j][0].clone().lerp(trunk[3+j][0],u-j)
    }
    const scale=max(0,t)
    return pos.clone().addScaledVector(lean,scale*(.37+.63*scale))
      .add(dir(turn+scale*4.8,amount*h*scale*sin(scale*6+phase),h*t))
  }
  const girth=t=>r*(1.07-.96*max(0,t)+.46*Math.exp(-max(0,t)*h/max(.28,r)))
  const age=h>22||r>.47, thick=r>.65
  const sides=thick?22:age?14:r>.21?10:7
  const bends=thick?13:age?10:7
  const start=-max(.68,.84*r)/h,collar=min(.27,.84/h)
  for(let i=-2;i<=bends;i++){
    const t=i===-2?start:i===-1?0:collar+(1-collar)*i/bends
    const point=stem(t)
    const rootTint=i<0?.61:i===0?.98:1
    trunk.push([point,i===bends?.014:girth(t),tints*rootTint,i<0?1.18:(.21+random()*.48)+.51*Math.exp(-t*h*.24),max(0,t*t*.091)])
  }
  woodyStrip(bark,trunk,sides,kind,phase,thick?.147:.114)

  // Buttresses follow the actual slope. Each tip dives below the soil.
  const roots=thick?10:age?7:r>.17?4:2
  for(let i=0;i<roots;i++){
    const a=i*tau/roots+random()*.74,run=r*(2.6+random()*2.47)*(nearPath(pos.x,pos.z)<r*3.1?.68:1),curve=(random()-.5)*.96
    const root=[], k=r*(.19+.18*random())
    const steps=thick?8:4
    for(let j=0;j<=steps;j++){
      const t=j/steps
      const p=add(pos,a+curve*t,r*.53+run*t,0)
      p.y=height(p.x,p.z)+(1-t)**4*r*(1.02+random()*.29)-.043-.06*t
      if(!j)p.y=max(p.y,pos.y+r*.65)
      const radius=k*(1.07-.94*t)
      // A worn crossing over shallow roots should never block the footpath.
      if(j>0&&nearPath(p.x,p.z)<radius+.36){
        const exposed=.115+ramp(.08,radius+.36,nearPath(p.x,p.z))*.113
        p.y=min(p.y,height(p.x,p.z)+exposed-radius)
      }
      root.push([p,radius,.64+.34*random(),1.06-.4*t])
      if(j>0&&radius>.15)ctx.colliders.push({x:p.x,z:p.z,r:radius,top:p.y+radius})
    }
    woodyStrip(details,root,thick?8:5,kind,phase+i,.153)
  }

  const first=cedar?.35+random()*.23:.26+random()*.21
  const crownSize=(cedar?.138:.227)*h*(.72+.45*random())
  const middle=stem((first+1)*.5)
  ctx.crowns.push({x:middle.x,y:middle.y,z:middle.z,r:crownSize*.91,ry:(1-first)*h*.55})
  const species=cedar?2:random()<.55?1:0
  const shade=(.69+random()*.54)*(species===1?.85:1)
  const tint=[shade*(cedar?.67:.94),shade*(cedar?.87:1),shade*(cedar?.97:.81)]
  const limbs=(cedar?16:8)+(age?4:0)+floor(random()*5)
  const stiff=cedar?.65:1
  for(let j=0;j<limbs;j++){
    const t=first+(1-first)*(j+random()*.84)/limbs
    const a=phi+j*2.39996+random()*.92
    const startPoint=stem(t)
    const branch=crownSize*(cedar?.17+1.09*(1-t)/(1-first):.43+.65*sin((1-t)/(1-first)*2.42))*(.61+random()*.45)
    const rise=branch*(cedar?random()*.23-.16:.31+random()*.78)
    const angle=a+(random()-.5)*.64
    const f=t*t*.091, rad=girth(t)*(cedar?.3:.51)
    const crook=add(startPoint,a,branch*.32,rise*.35+branch*(random()-.43)*.22)
    const fork=add(crook,angle,branch*.32,rise*.28)
    const end=add(fork,a,branch*.36,rise*.37)
    woodyStrip(bark,[[startPoint,rad,.66,.36,f],[crook,rad*.59,.79,.38,f+.008],
      [fork,rad*.33,.82,.27,f+.015],[end,.007,.87,.21,f+.022]],cedar?3:5,kind,phase+j)
    for(let m=0;m<(cedar?4:6);m++){
      const side=m%2===0?-1:1
      const from=m<2?crook:m<4?fork:end
      const yaw=a+side*(m<4?.58+random()*.58:random()*.32)
      const size=max(.55,branch*(cedar?.81:.88))*(.78+.34*random())+h*.014
      const dy=cedar?.11+.41*random():-.28+random()*.94
      const stemLen=size*(.84+random()*.27)
      const roll=(random()-.5)*1.62+side*.31
      leaf(crowns,from,dir(yaw,stemLen,size*dy),yaw,roll,size*(cedar?.69:.91),atlas.crown[species],tint,f+.066*stiff,1,0,f+.012)
    }
    // The exposed western ridge brings the crown profile into close view.
    // Alternate pendant sprays along the arms without re-seeding the grove.
    if(cedar&&pos.x < -18){
      const spray=rng(seed+j*4363+142)
      const lobes=5+floor(spray()*3)
      for(let m=0;m<lobes;m++){
        const sign=m%2?1:-1
        const u=(m+spray())/lobes
        const root=u<.46?crook.clone().lerp(fork,u/.46):fork.clone().lerp(end,(u-.46)/.54)
        const direction=angle+sign*(.31+spray()*1.04)
        const len=(branch*(.27+spray()*.54)+h*.011)*(1.16-u*.37)
        const pendant=dir(direction,len,len*(-.91+spray()*1.06))
        const curl=sign*(.14+spray()*.96)
        leaf(crowns,root,pendant,direction,curl,len*(.72+spray()*.46),atlas.crown[2],tint,f+.061,1,0,f+.016)
      }
    }
    // Hanging stems are attached to real branch joints. Their subtending
    // shoots share the same wind response, so neither end seems detached.
    if(!cedar&&j<4&&r>.34&&(hero||sin(seed+j*4.37)>.39)){
      const randomVine=rng(seed+j+621)
      const vine=[],length=min(fork.y-height(fork.x,fork.z)-.83,2.2+randomVine()*4.8)
      for(let k=0;k<13;k++){
        const s=k/12
        const p=add(fork,angle,.31*sin(s*5+phase)*s,-length*s)
        p.x+=.19*sin(16*s)*s
        vine.push([p,.024-.016*s,.72,.61,f+.015+.071*s])
        if(k>1&&randomVine()>.24){
          const b=angle+(k%2?1:-1)*1.49
          leaf(epiphytes,p,dir(b,.21+randomVine()*.15,-.21),b,randomVine()-.5,.23,pick(atlas.shrub,random),[.61,.79,.64],f+.031+.071*s,2,.21,f+.015+.071*s)
        }
      }
      woodyStrip(details,vine,4,0,phase)
    }
    // Secondary forks interrupt the smooth outer silhouette on older broadleaves.
    if(!cedar&&age&&j%2===0){
      const yaw=a+1.01, length=branch*.48
      const split=add(crook,yaw,length*.61,rise*.45)
      const tip=add(split,yaw+.31,length*.42,rise*.24)
      woodyStrip(bark,[[crook,rad*.41,.71,.41,f],[split,rad*.25,.72,.33,f+.01],[tip,.012,.85,.22,f+.02]],4,kind,phase)
      for(let m=0;m<3;m++){
        const b=yaw+(m-1)*.91
        leaf(crowns,tip,dir(b,length,.38*length),b,random()*1.72-.86,length,atlas.crown[species],tint,f+.063,1,0,f+.021)
      }
    }
  }
  for(let k=0;k<5;k++){
    const yaw=phi+k*2.39, size=h*(.055+random()*.055)
    leaf(crowns,stem(.939),dir(yaw,.56*size,size),yaw,random()-.5,size*.84,atlas.crown[species],tint,.114,1,0,.08)
  }

  // Dead, splintered limb stubs and older shoots beneath the crown.
  const broken=floor((cedar?7:2)*random())+2
  for(let i=0;i<broken;i++){
    const t=.16+random()*max(.15,first-.17),a=phi+i*2.35+random()
    const base=stem(t), len=(.46+random()*2.36)*r+.13
    const joint=add(base,a,r*.9+len*.55,len*(random()-.22))
    const end=add(joint,a-.33,len*.44,len*(random()-.48))
    woodyStrip(details,[[base,r*.18,.72,.62],[joint,r*.091,.67,.48],[end,r*.018,.85,.35]],5,kind,phase)
    if(!cedar&&random()>.29){
      for(let j=0;j<4;j++){
        const angle=a+random()*2.7-1.35
        leaf(epiphytes,end,dir(angle,.42+random()*.59,.58*random()),angle,random()*2-1,.88,atlas.sprig[0],tint,.025)
      }
    }
  }

  if(r>.2&&(random()>.34||hero)){
    const n=hero?5:1+floor(random()*4)
    for(let i=0;i<n;i++){
      const t=(1.68+random()*min(h*.41,7))/h,a=phi+i*2.4+random()
      const anchor=add(stem(t),a,girth(t)*.79,0)
      nestFronds(epiphytes,random,anchor,.38+random()*.93,9,true)
    }
  }
  // Hanging lianas with leaves and woody climbers wrapped round the trunk.
  if(r>.23&&(random()>.72||hero)){
    for(let j=0;j<(hero?2:1);j++){
      const a=phi+tau*random(), bend=(random()-.5)*6.81
      const liana=[],baseRadius=.021+.039*random(),high=min(first*h+1,6)
      for(let k=0;k<=32;k++){
        const t=k/32,angle=a+bend*t+sin(t*12+phase)*.125
        const point=add(stem(t*high/h),angle,girth(t*high/h)*(.98+.05*cos(t*20+phase)),0)
        if(!k)point.y=height(point.x,point.z)-.15
        liana.push([point,baseRadius*(1.36-.91*t),.83,.94])
        if(random()>.15){
          for(let m=-1;m<=1;m+=2){
            const ax=angle+m*(.26+random()*1.21),size=.14+random()*.28
            leaf(epiphytes,point,dir(ax,size,size*(random()-.43)),ax,random()*1.56-.78,size*.81,pick(atlas.shrub,random),[.39,.54,.42],.004,2,.11)
          }
        }
      }
      woodyStrip(details,liana,4,kind,phase)
    }
  }
  // Pale, scalloped bracket fungi grow in staggered flights.
  if(r>.29&&random()>.88){
    const a=hero?1.14:phi+1.41
    for(let i=0;i<4;i++){
      const t=(.43+i*.083+random()*.047)/h,angle=a+(random()-.5)*.33
      const p=add(stem(t),angle,girth(t)*.92,0)
      shelf(spores,p,angle,.073+r*(.071+random()*.126),random)
    }
  }
  if(r>.32&&random()>.964&&!hero){
    const a=hero?1.82:phi
    const point=add(stem(1.32/h),a,r*1.06,0)
    web(ctx,strands,point,a,.115+.196*random(),random)
  }
}

function shelf(batch,p,a,r,rand){
  const shade=.62+rand()*.32
  for(let i=0;i<=9;i++){
    const angle=a-1.44+i*.32,k=batch.flex.length
    const offset=.84+.14*rand()+.097*sin(2*angle+rand())
    for(let j=0;j<5;j++){
      const ax=dir(angle,[0,.69,1,.79,0][j]*r*offset,[.19,.18,0,-.15,-.33][j]*r)
      const normal=dir(angle,[.03,.2,.74,.2,.03][j],[1,.98,.48,-.98,-1][j]).normalize()
      const tint=[.048,.143,.42,.216,.154][j]*shade
      batch.vertex(ax.add(p),normal,i/9,j/4,tint,tint*(j>=2?.57:.41),tint*(j>=2?.31:.16))
      if(i&&j)batch.quad(k+j-6,k+j-1,k+j-5,k+j)
    }
  }
}
function web(ctx,batch,anchor,a,r,rand){
  const center=add(anchor,a,r*.91,0)
  const nodes=[]
  const radial=16
  function thread(p,q){ batch.push(p.x,p.y,p.z,q.x,q.y,q.z) }
  for(let i=0;i<radial;i++){
    const s=(i+rand()*.33)*tau/radial
    const edge=add(center,a,cos(s)*r*(1+rand()*.17),sin(s)*r*1.11)
    nodes.push(edge);thread(center,edge)
    if(i%4===0)thread(edge,add(center,a,cos(s)*r*1.72,sin(s)*r*1.83))
  }
  let prev
  for(let i=0;i<=radial*9;i++){
    const point=center.clone().lerp(nodes[i%radial],.11+.088*i/radial)
    point.y-=.009*rand()
    if(prev)thread(prev,point)
    if(rand()>.91)ctx.dew.push(point)
    prev=point
  }
}

// Fallen trees are supported by two high points along the topography.
// Discard logs that would seal off the track or bridge a large ravine.
function driftwood(ctx,zones){
  const random=rng(6732), m=()=>random()-.5
  for(let j=0;j<230;j++){
    const x=j?m()*154:-2.74,z=j?m()*154:18.1
    const a=j?random()*tau:3.67,r=j?.13+random()*.31:.32
    const length=j?1.61+random()*5:4.27
    const points=[]
    let blocked=false,support=-99
    for(let i=0;i<=10;i++){
      const p=add(v(x,0,z),a,length*i*.1,0)
      if(nearPath(p.x,p.z)<r+.26||water(p.x,p.z)>-99){blocked=true;break}
      p.y=height(p.x,p.z); points.push(p)
    }
    if(blocked)continue
    const base=points[0].y,end=points[10].y
    for(const [i,p] of points.entries()){
      const ideal=base+(end-base)*i*.1
      support=max(support,p.y-ideal)
      if(abs(p.y-ideal)>.51)blocked=true
      if(i%2===0&&ctx.colliders.some(c=>!c.top&&abs(c.x-p.x)<r+c.r&&dist(p,c)<c.r+r))blocked=true
    }
    if(blocked)continue
    const region=floor(x/36)+8*floor(z/36)
    const [wood,herbs,spores]=zones[region]??=[new Batch(),new Batch(),new Batch()]
    const rings=[]
    for(let i=0;i<points.length;i++){
      const p=points[i],rad=r*(1.03-.51*i*.1)
      p.y=base+(end-base)*i*.1+support*.56+rad*.48+sin(i*.38)*.1
      rings.push([p,rad,.85,.81+random()*.31])
      ctx.colliders.push({x:p.x,z:p.z,r:rad,top:p.y+rad})
      if(i>1&&random()<.21){
        const cut=add(p,a+1.41,rad*.61+random()*.25,rad+random()*.41)
        woodyStrip(wood,[[p,r*.39,.66,.71],[cut,r*.16,.84,.51]],6,0,random())
      }
      if(i>0&&random()<.31)nestFronds(herbs,random,add(p,a+.79,.12,rad*.81),.24+random()*.24,6)
      if(i>1&&random()<.14)shelf(spores,add(p,a+1.57,rad*.74,.04),a+1.58,.108,random)
    }
    woodyStrip(wood,rings,11,0,j*.16,.084)
    for(const [p,rad] of [rings[0],rings[10]]){
      for(let i=0;i<=11;i++){
        const angle=tau*i/11,k=spores.flex.length
        for(let m=0;m<3;m++){
          const q=add(p,a+Math.PI/2,sin(angle)*rad*m*.51,cos(angle)*rad*m*.51)
          const n=dir(a,points[0]===p?-1:1)
          q.addScaledVector(n,m<2?.025:.006)
          const shade=(m===0?.067:m===1?.13:.029)*(.77+.54*random())
          spores.vertex(q,n,0,0,shade,shade*.52,shade*.24)
        }
        if(i){spores.quad(k-3,k-2,k,k+1);spores.quad(k-2,k-1,k+1,k+2)}
      }
    }
  }
}

function seedling(type,id){
  const random=rng(914307+id*997+type*37),batch=new Batch()
  batch.far=[]
  if(type===0){
    // Rosettes under the canopy. The first leaf tip also carries a dew point.
    const n=9+id*2
    for(let i=0;i<n;i++){
      const a=tau*i/n+random()*.68
      const size=.75+random()*.56,axis=dir(a,(.43+random()*.73)*size,(.13+random()*.54)*size)
      const sag=(1.04+random()*1.04)*size
      const shade=.81+random()*.49
      const color=[shade*(.68+random()*.39),shade,shade*(.69+.21*random())]
      leaf(batch,v(),axis,a,(random()-.5)*.89,size*(.18+random()*.15),pick(atlas.fern,random),color,.019,8,sag)
      if(!i){batch.dew=axis.multiplyScalar(.5).add(v(0,sag*.25+.002,0));batch.dew.flex=.019*.5}
    }
  }else if(type===1){
    // Off-axis ramets, thin-stemmed pioneer shrubs and broad-leaf shoots.
    const n=7+id*2
    for(let i=0;i<n;i++){
      const a=i*2.39996+random()*.58
      const h=.28+.93*random(),l=.21+.66*random()
      const color=[.61+.33*random(),.79+random()*.31,.68+random()*.26]
      const ax=dir(a,l,h)
      leaf(batch,v(),ax,a,random()*1.91-.97,.6+random()*.41,atlas.sprig[id%2],color,.036,2,.31)
      if(i<5)leaf(batch,v(),dir(a+.31,l*.82,h*.81),a+.31,random()-.5,.39,pick(atlas.shrub,random),color,.022,2,.7)
    }
  }else if(type===2){
    for(let i=0;i<4;i++){
      const a=i*2.39996+random(),h=.65+random()*.49
      const axis=dir(a,.05+random()*.21,h)
      leaf(batch,v(),axis,a,random()*.32,1.86,pick(atlas.grass,random),[2.51,3.17,2.43],.036)
      if(!i){batch.dew=axis.multiplyScalar(.35);batch.dew.flex=.036*.35}
    }
  }else{
    const n=5+id*2
    for(let i=0;i<n;i++){
      const a=i*2.39996+random()*.58
      const cyan=.51+.28*random()
      const axis=dir(a,.41+random()*.56,.14+random()*.71)
      leaf(batch,v(),axis,a,random()*1.45-.725,.31+.26*random(),pick(atlas.shrub,random),[.53,cyan,.61],.027,3,1.23)
      if(!i){batch.dew=axis.multiplyScalar(2/3).add(v(0,1.23*2/9+.002,0));batch.dew.flex=.027*2/3}
    }
  }
  const geometry=batch.geometry()
  geometry.userData.dew=batch.dew
  const coarse=new THREE.BufferGeometry()
  for(const key of Object.keys(geometry.attributes))coarse.setAttribute(key,geometry.attributes[key])
  coarse.setIndex(batch.far)
  geometry.userData.coarse=coarse
  return geometry
}
function populate(ctx,addMesh,materials,tiles){
  const random=rng(8294111)
  const variants=Array.from({length:4},(_,type)=>Array.from({length:3},(_,id)=>seedling(type,id)))
  const obj=new THREE.Object3D(),color=new THREE.Color()
  for(let j=0;j<tiles.length;j++){
    const midX=-radius+cell*(j%cells+.5),midZ=-radius+cell*(floor(j/cells)+.5)
    if(abs(midX)>84||abs(midZ)>84)continue
    const beds=Array.from({length:12},()=>[])
    const addPlant=(type,x,z,size)=>{
      const value=.61+noise(x*.54,z*.54)*.78
      const id=floor(random()*3)
      beds[type*3+id].push({x,z,size,value})
    }
    for(let p=0;p<3620;p++){
      const x=midX+cell*(random()-.5),z=midZ+cell*(random()-.5)
      const trail=nearPath(x,z),rim=abs(x-river(z))-bank(z)
      if(trail<-.23||rim<-.03||isWet(x,z)||abs(x)>81||abs(z)>81)continue
      const field=noise(x*.33,z*.33)
      const light=noise(x*.13+17,z*.13-8)
      const wet=.79*noise(x*.31+6,z*.31)+.36*ramp(4,.2,rim)
      const cover=.27+.74*field+light*.32+.16*ramp(1.41,0,trail)+.14*wet
      if(cover<random()*.98+.09)continue
      const t=random(),small=trail<.19
      let type=2,size=.134+random()**1.62*(small?.194:.35)
      if(!small){
        if(t<.166&&trail>.61){type=1;size=.56+random()**1.79*(.65+light*1.36)}
        else if(t<.25+.21*wet){type=0;size=(.41+random()*.89)*(.75+wet*.71)}
        else if(t<.61){type=3;size=.21+random()*.54}
      }
      if(type!==2&&trail>-.06&&size>trail+.34)size=trail+.26
      if(tiles[j].some(tree=>abs(tree.pos.x-x)<tree.r&&hypot(tree.pos.x-x,tree.pos.z-z)<tree.r*.97))continue
      addPlant(type,x,z,size)
      if(type===2&&field>.55&&trail>.28){
        const a=random()*tau,d=.08+random()*.43
        const nx=x+cos(a)*d,nz=z+sin(a)*d
        if(nearPath(nx,nz)>-.21&&!isWet(nx,nz))addPlant(type,nx,nz,size*(.49+random()*.61))
      }
    }
    if(midX===12&&midZ===12){
      for(const [x,z,s] of [[.21,21.2,1.32],[3.36,21.65,.91],[2.9,22.55,.87],[3.86,19.82,1.12],[.1,18.23,1.14]])addPlant(0,x,z,s)
    }
    for(let k=0;k<beds.length;k++){
      const points=beds[k],type=floor(k/3),geo=variants[type][k%3]
      if(!points.length)continue
      const mesh=new THREE.InstancedMesh(geo,materials.foliage,points.length)
      mesh.name=['Forest · fern rosettes','Forest · pioneers','Forest · sedge','Forest · broadleaf herbs'][type]
      for(const [i,{x,z,size,value}] of points.entries()){
        obj.rotation.y=random()*tau
        obj.scale.set(size*(.81+.36*random()),size*(.71+.46*random()),size)
        obj.position.set(x,height(x,z)-min(.075,.094*size),z)
        obj.updateMatrix()
        mesh.setMatrixAt(i,obj.matrix)
        mesh.setColorAt(i,color.setRGB(value*(.71+.41*random()),value,value*(.81+.33*random())))
        if(geo.userData.dew&&(type!==2||i%4===0)){
          const p=geo.userData.dew.clone().applyMatrix4(obj.matrix)
          p.leaf=obj.matrix.elements.slice(0,11)
          p.flex=geo.userData.dew.flex
          ctx.dew.push(p)
        }
      }
      mesh.computeBoundingSphere()
      mesh.userData.crop={
        matrix:mesh.instanceMatrix.array.slice(),color:mesh.instanceColor.array.slice(),
        full:geo,coarse:geo.userData.coarse
      }
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
      addMesh(mesh,[33,43,20,27][type],type!==2)
    }
  }
}


// Bank-side tree ferns. A bent central rachis carries successively shorter
// pairs of pinnae. Old fronds point down the stem while new ones uncurl.
function treeFerns(ctx,zones){
  const random=rng(20541)
  for(let i=0;i<93;i++){
    const z=i?random()*146-73:16.24
    const x=i?river(z)+(random()>.5?-1:1)*(bank(z)+.34+random()**1.64*9):6.51
    if(nearPath(x,z)<.77||isWet(x,z))continue
    const pos=ground(x,z),a=random()*tau
    if(ctx.colliders.some(c=>abs(x-c.x)<c.r+.45&&dist(pos,c)<c.r+.42))continue
    const region=floor(z/21)
    const [wood,leaves]=zones[region]??=[new Batch(),new Batch()]
    const h=i?1.48+random()**.64*4.11:3.42
    const r=.071+.052*random(),offset=dir(a,h*(.014+random()*.124)),rings=[]
    for(let j=-1;j<=8;j++){
      const t=j/8,center=pos.clone().addScaledVector(offset,max(0,t)**1.7)
      center.y+=h*t
      rings.push([center,r*(1.34-.59*t+.28*cos(4.2*t+1.76)),.63+.14*random(),.59-.47*t,.01*t*t])
    }
    woodyStrip(wood,rings,8,0,a,.093)
    const top=rings[9][0],span=.96+h*.17+random()*.23
    ctx.crowns.push({x:top.x,y:top.y+.38,z:top.z,r:span*.91,ry:.77})
    ctx.colliders.push({x,z,r:r+.032})
    for(let n=0;n<16;n++){
      const salt=rng(i*197+n*313+75)
      const old=n<3,angle=a+n*2.39996+random()*.31+(old?(salt()-.5)*.91:0)
      const size=span*(.79+random()*.45)
      const reach=old?size*(.19+salt()*.28):size*(1-.63*(n/16)**4)
      const rise=old?-size*(.43+salt()*.54):size*(-.29+.089*n+random()*.22)
      const arch=size*(old?.59+salt()*.31:1.25+random()*.54)
      const bend=old?(salt()-.5)*.81:0, pinnaeDroop=old?.12+salt()*.41:0
      const midrib=[],shade=.83+random()*.41
      const tone=old?[.61,.21,.071]:[shade*.86,shade,shade*.92]
      const curve=t=>add(top,angle+.12*sin(t*2.9+a)+bend*t,reach*t*(1-t*abs(bend)),rise*t+arch*t*(1-t))
      for(let j=0;j<=6;j++)midrib.push([curve(j/6),(.018-.015*j/6)*size*.62,1.12,.67,.01+j*.006])
      woodyStrip(wood,midrib,3,0,a)
      const count=old?9:18
      for(let j=0;j<=count;j++){
        const t=.083+.91*j/count,anchor=curve(t)
        const length=size*(.104+.169*sin(t*2.71))*(1-.64*t**4)
        for(let s=-1;s<=1;s+=2){
          const b=angle+s*(1.18-.66*t**3)+random()*.14
          const pitch=(rise+arch*(1-2*t))*length*.27+random()*.046-length*pinnaeDroop
          const axis=dir(b,length*(.89+.23*random()),pitch)
          if(old&&salt()>.91)axis.multiplyScalar(.36)
          leaf(leaves,anchor,axis,b,s*(old?.42+salt()*.53:.29),axis.length()*.36,pick(atlas.fern,random),tone,.014+t*.044,1,0,.01+t*.036)
        }
      }
    }
  }
}

// Compact only the edge tiles of each visible ecosystem. Fade the size
// before dropping distant plants, preserving the same seeds when returning.
function cropBed(mesh,x,z,reach,distance,quality){
  const {matrix,color,full,coarse}=mesh.userData.crop
  const cutoff=10*quality+(mesh.geometry===full?1.2:-1.2)
  mesh.geometry=distance>cutoff?coarse:full
  const dst=mesh.instanceMatrix.array,tint=mesh.instanceColor.array
  const limit=reach*reach,fade=.59*limit
  let n=0
  for(let j=0,i=0;j<matrix.length;j+=16,i+=3){
    const dx=matrix[j+12]-x,dz=matrix[j+14]-z,d=dx*dx+dz*dz
    if(d>=limit)continue
    const s=d>fade?ramp(limit,fade,d):1,a=n*16,b=n*3
    for(let k=0;k<12;k++)dst[a+k]=matrix[j+k]*s
    dst[a+12]=matrix[j+12]
    dst[a+13]=matrix[j+13]
    dst[a+14]=matrix[j+14]
    dst[a+15]=1
    tint[b]=color[i];tint[b+1]=color[i+1];tint[b+2]=color[i+2]
    n++
  }
  mesh.count=n
  if(!n){mesh.visible=false;return}
  for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,n*attr.itemSize)
    attr.needsUpdate=true
  }
}

export async function forest(ctx){
  ctx.dew??=[]
  ctx.crowns??=[]
  const materials=await plantMaterials(ctx)
  const tiles=planting(ctx),items=[]
  const {wood,foliage,woodDepth,leafDepth}=materials
  const chitin=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75,side:THREE.DoubleSide})
  const silk=new THREE.LineBasicMaterial({color:0xd2dde2,transparent:true,opacity:.031,depthWrite:false})
  function addMesh(mesh,range,cast=true){
    mesh.receiveShadow=true
    mesh.castShadow=cast
    if(mesh.material===wood)mesh.customDepthMaterial=woodDepth
    if(mesh.material===foliage)mesh.customDepthMaterial=leafDepth
    if(!mesh.geometry.boundingSphere&&!mesh.isInstancedMesh)mesh.geometry.computeBoundingSphere()
    const bounds=mesh.isInstancedMesh?mesh.boundingSphere:mesh.geometry.boundingSphere
    items.push({mesh,range,x:bounds.center.x,z:bounds.center.z,r:bounds.radius})
    ctx.scene.add(mesh)
  }
  function flush(batch,mat,name,range,cast=true){
    if(!batch.index.length)return
    const full=batch.geometry(),mesh=new THREE.Mesh(full,mat)
    if(name==='boughs'){
      const coarser=new THREE.BufferGeometry()
      for(const key of Object.keys(full.attributes))coarser.setAttribute(key,full.attributes[key])
      coarser.setIndex(batch.lod)
      full.computeBoundingSphere()
      coarser.boundingSphere=full.boundingSphere
      mesh.userData.treeLod={full,coarser}
    }
    mesh.name='Forest · '+name
    addMesh(mesh,range,cast)
  }
  const strands=[]
  for(const trees of tiles){
    const spores=new Batch(),bark=new Batch(),crowns=new Batch(),details=new Batch(),epiphytes=new Batch()
    bark.lod=[]
    for(const tree of trees)grow(ctx,tree,bark,crowns,details,epiphytes,spores,strands)
    flush(bark,wood,'boughs',102)
    flush(crowns,foliage,'canopy',102)
    flush(details,wood,'buttresses and lianas',42)
    flush(epiphytes,foliage,'nest ferns',38)
    flush(spores,chitin,'fungi',22,false)
  }
  const alongRiver={},fallen={}
  treeFerns(ctx,alongRiver)
  for(const [rachis,pinnae] of Object.values(alongRiver)){
    flush(rachis,wood,'tree fern rachis',51)
    flush(pinnae,foliage,'tree fern pinnae',51)
  }
  driftwood(ctx,fallen)
  for(const [logs,bracken,spores] of Object.values(fallen)){
    flush(logs,wood,'windfall',49)
    flush(bracken,foliage,'log ferns',35)
    flush(spores,chitin,'windfall heartwood',27,false)
  }
  const webGeometry=new THREE.BufferGeometry()
  webGeometry.setAttribute('position',new THREE.Float32BufferAttribute(strands,3))
  const webs=new THREE.LineSegments(webGeometry,silk)
  webs.name='Forest · silk'
  ctx.scene.add(webs)
  populate(ctx,addMesh,materials,tiles)
  let lastX=Infinity,lastZ=Infinity,lastQuality=-1
  return {
    count:ctx.crowns.length,
    update(){
      const {x,z}=ctx.camera.position,quality=ctx.quality
      const range=[.57,.76,1,1.21,1.38][quality]
      if(lastQuality===quality&&(x-lastX)**2+(z-lastZ)**2<.087)return
      lastX=x;lastZ=z;lastQuality=quality
      for(let j=0;j<items.length;j++){
        const item=items[j],dx=item.x-x,dz=item.z-z
        const reach=item.range*(item.range>80?max(.74,range):max(.68,range))+item.r
        item.mesh.visible=dx*dx+dz*dz<reach*reach
        if(item.mesh.visible&&item.mesh.userData.crop){
          const reach=item.range*max(.68,range)
          cropBed(item.mesh,x,z,reach,sqrt(dx*dx+dz*dz)-item.r,range)
        }
        const lod=item.mesh.userData.treeLod
        if(lod){
          const threshold=24*range+item.r+(item.mesh.geometry===lod.full?3:-3)
          item.mesh.geometry=dx*dx+dz*dz<threshold*threshold?lod.full:lod.coarser
        }
      }
    }
  }
}
