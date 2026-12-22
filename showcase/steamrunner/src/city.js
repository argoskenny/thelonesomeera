import * as T from 'three'
import { districtMaterial, randomStream } from './cityMaterials.js'
import { Bricklayer, ink, girder, steel, copper, bronze, brass, gold, stone, ash,
  roof, masonry, ironClad, mahogany, tank, patina, lantern, hot, red, cloth,
  belfry, residences } from './cityMasonry.js'
import { clockTower, makeClockwork, express, crown, chimney, reservoir, ironwork, derrick, flywheel, observatory, steelSpire } from './cityLandmarks.js'

const PI=Math.PI, R=PI/2, W=64
const pick=(r,a)=>a[Math.floor(r()*a.length)]
const facade=(r,act)=>residences[act===1?4+Math.floor(r()*2):Math.floor(r()*6)]

// The buildings closest to the course are assembled in local coordinates.
// Their street elevation faces +Z here and is rotated towards the canyon.
function townhouse(g,r,w,d,y,act,style) {
  const h=y+68,u=Math.max(1,Math.round(w/12)),v=Math.round(h/13),q=Math.round(d/14)||1
  const skin=facade(r,act)
  g.box(0,y-h/2,0,w,h,d,skin,u,v,q,false)
  g.box(0,y-.67,0,w+.75,1.4,d+.75,ash)
  g.box(0,y+.04,0,w+1.17,.28,d+1.17,bronze)
  g.box(0,y+.28,0,w+1.25,.18,d+1.25,steel)
  if(style===0||style===1) {
    const height=2.7+r()*3.1
    const skin=r()<.19?patina:roof
    const tw=style===0?w-3.6:w-.5,td=style===0?d-4:1.14
    g.taper(0,y+height*.5+.36,0,w+.86,height,d+.86,tw,td,skin,u+1,1,q+1)
    g.box(0,y+height+.52,0,tw+.47,.32,td+.47,bronze)
    for(let i=1;i<=u*2;i++) {
      const x=w*(i/(u*2+1)-.5)
      const z=d*.5-(style===0?.19:1.79)
      g.box(x,y+1.47,z-.6,2,2.2,1.96,belfry)
      g.taper(x,y+3,z-.6,2.53,1.31,2.36,.51,.76,roof)
    }
    for(const side of [-1,1]){
      const x=side*(w*.5-1.2)
      g.box(x,y+height*.5+1.6,-d*.19,1.49,height+2.9,2.8,masonry)
      g.box(x,y+height+2.9,-d*.19,1.86,.36,3.1,ash)
      for(const f of [-1,0,1]) g.drum(x,y+height+3.46,-d*.19+f*.94,.32,.92,bronze,6)
    }
  } else {
    g.box(0,y+.5,0,w-.62,.6,d-.62,ink)
    g.box(w*.13,y+1.82,-d*.14,w*.54,2.32,d*.46,skin)
    g.box(w*.13,y+3.14,-d*.14,w*.56,.33,d*.48,ironClad)
  }
  if(style===2) {
    const x=-w*.22
    g.box(x,y+4.2,0,w*.54,9,d*.68,residences[2])
    g.box(x,y+8.83,0,w*.59,.68,d*.72,stone)
    crown(g,x,y+9.1,0,w*.28,17+r()*11,r()>.66)
    for(const a of [-1,1])for(const b of [-1,1])crown(g,x+a*w*.227,y+8.98,b*d*.292,.85,7.6)
  }
}

function steamPipe(g,x,z,y,height,r,metal) {
  g.drum(x,y-height/2,z,r,height,metal,8,r,false,1,height/4)
  for(let h=1;h<height;h+=7.31) {
    g.drum(x,y-h,z,r*1.3,.21,girder,8)
    g.drum(x,y-h+.15,z,r*1.27,.09,copper,8)
  }
  // Two mitred elbows turn out over the cornice.
  let x0=x,y0=y,z0=z
  for(let i=1;i<=4;i++) {
    const a=i*PI/8
    let y1=y+Math.sin(a)*r*2.1,z1=z-(1-Math.cos(a))*r*2.1
    g.tie(x0,y0,z0,x,y1,z1,r*1.9,metal)
    y0=y1;z0=z1
  }
  g.box(x,y0,z0-1.44,r*1.9,r*1.9,2.89,metal)
}

function dress(g,r,w,d,y,act,style,engine) {
  const f=d*.5
  const bays=Math.ceil(w/5)
  const num=act===1?3:1
  const shade=act===0?ash:girder
  for(let j=0;j<=bays;j++) {
    const x=w*(j/bays-.5)
    g.box(x,y-22,f,.56,43,.8,shade)
    g.box(x,y-2.47,f,.93,3.9,1.07,shade)
    g.box(x,y-1.77,f+.41,1.3,.3,.76,bronze)
    g.tie(x,y-2.65,f+.52,x,y-.89,f+1.2,.27,shade)
    if(j===0||j===bays)g.box(x,y-17,-f,.57,32,.8,shade)
  }
  for(let j=0;j<num;j++) {
    const x=-w*.48+j*.92
    steamPipe(g,x,f+.99,y+.44,33,.48-j*.075,j%2?ironClad:tank)
  }
  if(r()<.79&&!engine){
    const floor=y-4-r()*9
    const l=w+1.33
    g.box(0,floor,f+1.67,l,.28,3.75,ironClad)
    g.box(0,floor-.37,f+3.41,l,.44,.32,bronze)
    g.box(0,floor-.29,f+3.6,l,.091,.14,brass)
    for(let k=0;k<=bays*3;k++) {
      const x=l*(k/(bays*3)-.5)
      g.box(x,floor+.77,f+3.48,.084,1.48,.084,girder)
      if(k%3===0) g.tie(x,floor-3.5,f,x,floor-.45,f+3.39,.21,bronze)
      if(k%6===0) {
        g.box(x,floor+1.69,f+3.48,.24,.42,.23,lantern)
        g.box(x,floor+1.96,f+3.48,.42,.14,.42,ink)
      }
    }
    for(let yy of [.69,1.41]) g.box(0,floor+yy,f+3.48,l,.064,.068,brass)
  }
  if(!engine&&(r()<.18||style===2)) {
    const x=w*.26,z=f+.64
    g.box(x,y-1.48,z,4.44,.16,.22,brass)
    g.plate(x,y-6.48,z,3.52,10,cloth)
    g.box(x,y-11.43,z,3.75,.14,.18,copper)
  }
  for(let n=0;n<3;n++) {
    const x=w*.5+.17
    g.box(x,y-7-n*8,0,.54,.27,d,girder)
    g.box(-x,y-7-n*8,0,.54,.27,d,girder)
  }
}

function wire(g,x,y,z,X,Y,Z,sag,r=.063,mat=ink) {
  let a=x,b=y,c=z
  for(let i=1;i<=9;i++) {
    const k=i/9, xx=x+(X-x)*k, yy=y+(Y-y)*k-sag*4*k*(1-k),zz=z+(Z-z)*k
    g.tie(a,b,c,xx,yy,zz,r,mat)
    a=xx;b=yy;c=zz
  }
}

// Massive silhouette layer, deliberately offset from the close roofs so
// smokestacks and pinnacles emerge between the buildings below them.
function skyline(g,r,side,index,act) {
  const s0=index*W
  for(let j=0;j<7;j++) {
    const w=17+r()*13
    const x=side*(52+j*27)
    let offset=-6+r()*11
    while(offset<W-8){
      const d=14+r()*17,s=s0+offset+d*.5
      offset+=d+r()*9
      let y=-5+r()*34+(j/6)*36
      const sunCorridor=act===0&&j<3&&side===1&&s<320&&s>0
      if(sunCorridor)y=Math.min(y*.31,9)
      const skyscraper=r()<.21
      if(skyscraper&&j>0)y+=r()*29
      if(act===3)y-=j<4?39:26
      const h=y+78
      g.box(x,y-h/2,-s,w,h,d,facade(r,act),2,Math.ceil(h/14),2,false)
      g.box(x,y,-s,w+1,.96,d+1,ash)
      const landmark= j===0 && offset>=24 && offset<52 && (index*side)%3!==1
      if(sunCorridor){
        g.taper(x,y+2.5,-s,w,5,d,w*.94,1.8,roof,2,1)
        for(let u of [-1,1]) {
          g.box(x+w*.34*u,y+4,-s,2.8,11,2.5,masonry)
          g.box(x+w*.34*u,y+9.42,-s,3.17,.42,2.79,bronze)
        }
      } else if(landmark && (act!==3||index%3===0) && !(index===1&&side>0)) {
        const y0=Math.max(y+3,(act===3?5:18)+r()*18), ht=y0-y
        g.box(x,y+ht*.5,-s,w*.84,ht,d*.91,residences[2],2,Math.ceil(ht/11))
        g.box(x,y0,-s,w*.91,1.23,d*.98,bronze)
        if(act===1||act===3)steelSpire(g,x,y0,-s,27+r()*23)
        else if(side*(index%3)<0||index===1)observatory(g,x,y0,-s,Math.min(w,d)*.47)
        else {
          crown(g,x,y0,-s,w*.42,26+r()*22,true)
          for(let i of [-1,1])for(let j of [-1,1])crown(g,x+w*.34*i,y0,-s+d*.38*j,1.6,14+r()*4)
        }
      } else if(skyscraper || r()<.34) {
        let ht=5+r()*18
        g.box(x,y+ht*.5,-s,w*.66,ht,d*.69,residences[2],1,Math.ceil(ht/12))
        g.box(x,y+ht,-s,w*.73,1.26,d*.78,bronze)
        if(act===0||r()>.55){
          let spire=7+r()*26
          if(j>=2&&r()>.52){
            g.drum(x,y+ht+.52*spire,-s,4.7,spire,ironClad,8,2.61)
            g.drum(x,y+ht+.97*spire,-s,3.61,1.67,bronze,8)
            g.drum(x,y+ht+1.17*spire,-s,1.1,.41*spire,girder,6,.21)
          } else if(j<2&&r()>.63) crown(g,x,y+ht,-s,Math.min(w,d)*.43,spire*1.4)
          else {
            g.taper(x,y+ht+.5*spire,-s,w*.75,spire,d*.8,1.9,2.84,roof,2,2)
            g.drum(x,y+ht+spire+2,-s,.48,7,bronze,5,.14)
            g.box(x,y+ht+spire+5.5,-s,.71,.71,.71,red)
          }
        }
      } else if(act===1||r()>.55){
        for(let k=-1;k<=1;k++) {
          const h=10+r()*17, xx=x+k*w*.217
          g.drum(xx,y+h/2,-s,1.9,h,masonry,6,1.46,false,1,h/6)
          g.drum(xx,y+h,-s,1.8,1.68,girder,6)
        }
      } else {
        g.taper(x,y+2.5,-s,w,5,d,w*.94,1.8,roof,2,1)
      }
    }
  }
}

// Old canals and lower-level workshops. Rooflines vary independently of
// the playable route, with an iron service bridge behind every few alleys.
function ravine(g,r,index) {
  const s=index*W
  g.box(0,-84,-s-32,125,8.1,64,ink)
  for(let side of [-1,1]) {
    const n=3+(r()*3|0)
    for(let i=0;i<n;i++) {
      const z=-s-(i+.5)*(64/n)
      const y=-33-r()*31,w=13+r()*12,d=64/n-2+r()
      const x=side*(10+w*.5+r()*5)
      const f=x-side*w*.5
      g.box(x,(y-82)*.5,z,w,82+y,d,facade(r,1),2,Math.round((82+y)/9),2,false)
      g.box(x,y,z,w+1,.55,d+.7,girder)
      g.box(f-side*.4,y-.38,z,.26,.19,d*.9,hot)
      const type=r()
      if(type>.73){
        const h=r()*4+3
        g.taper(x,y+h*.5,z,w*.97,h,d,w*.82,1.26,roof,3,1)
        g.box(x,y+h+.21,z,w*.9,.39,1.53,bronze)
        for(let k=-1;k<=1;k++){
          let xk=x+w*k*.29
          g.box(xk,y+h-.43,z+1.12,2,1.33,2,belfry)
          g.taper(xk,y+h+1.1,z+1.12,2.47,1.83,2.47,.66,1,roof)
        }
      } else if(type>.47){
        for(const k of [-1,1]){
          const xx=x+k*w*.225,R=Math.min(w*.206,d*.31)
          reservoir(g,xx,y,z,R,3+r()*6,pick(r,[tank,ironClad,mahogany]))
        }
      } else if(type>.25) {
        for(let i=0;i<3;i++) {
          const x0=x+(i-1)*w*.31
          g.taper(x0,y+1.8,z,w*.31,3.6,d-.61,1,d-.61,ironClad)
          g.box(x0,y+3.72,z,1.37,.3,d-.47,bronze)
          for(const sign of [-1,1]) {
            const X=x0+w*.153*sign
            g.box(X,y+.34,z,.45,.43,d-.65,lantern)
          }
        }
      }else{
        const h=3+r()*4
        g.box(x,y+h*.5,z,w*.73,h,d*.86,pick(r,[masonry,residences[2],mahogany]))
        g.box(x,y+h,z,w*.77,.48,d*.89,bronze)
        for(let i=-1;i<=1;i++){
          let x0=x+i*w*.22
          g.drum(x0,y+h+2,z,1.41,4,masonry,8,1.33)
          g.drum(x0,y+h+4,z,1.61,.41,copper,8)
          g.disc(x0,y+h+4.25,z,1.21,hot,8)
        }
      }
      // Exposed furnace outlets dropping into the chasm.
      if(i%2===0){
        const height=y+79
        for(let k=-2;k<=2;k++) {
          const x=f-side*.72,Z=z+k*1.8
          g.drum(x,y-height*.5,Z,.69,height,k%2?ironClad:tank,7,.69,false,1,5)
          g.drum(x,y-.61,Z,.91,.23,brass,7)
          g.drum(x,y-.21,Z,.77,.17,k===0?hot:bronze,7)
          g.box(x+side*1.73,y+.19,Z,3.65,1.32,1.29,k%2?ironClad:tank)
        }
      }
    }
    for(let k=0;k<2;k++)g.box(side*(8.7+k*.66),-63+k,-s-32,.47,.31,64,k===0?hot:bronze)
  }
  const y=-19-r()*15
  g.at(0,y,-s-r()*48,0,()=>{
    ironwork(g,0,0,0,74,3.13,3.71,17)
    g.box(0,2.4,1.61,74,.17,.17,brass)
    for(let i=-5;i<=5;i++) {
      g.box(i*5,1.93,1.61,.19,1.6,.19,girder)
      g.box(i*5,2.7,1.61,.32,.4,.32,lantern)
    }
    for(let k=0;k<3;k++) g.box(0,-1.87,k*.9-1,74,.59,.61,k===2?copper:steel)
  },(r()-.5)*.66)
  // Canal locks interrupt the vanishing point, including at extreme distances.
  g.at(0,-59-r()*6,-s-32,.42-r()*.9,()=>{
    g.box(0,-7,0,72,30,7,masonry,6,3)
    g.box(0,8,0,72,.58,7.7,steel)
    g.box(0,7.2,3.7,71,.27,.46,hot)
    for(let k=-2;k<=2;k++) {
      g.box(7*k,9.66,0,5.44,3.1,6.1,residences[4])
      g.taper(7*k,12.6,0,6.71,2.8,6.81,.84,5.81,roof)
    }
  })
}

function factory(g,r,w,d,y,side,x,s,chimneys,rotors) {
  const t=r()
  if(t<.48) {
    const h=19+r()*22
    for(let i=0;i<2;i++) {
      const h2=h+i*1.8
      chimney(g,(i-.5)*5.3,y,0,1.84,h2,i===1)
      chimneys.push({x,y:y+h2+.34,s:s+side*(.5-i)*5.3})
    }
  } else {
    const extent=Math.min(w,d)
    reservoir(g,0,y+1,0,extent*.43,7+r()*15,pick(r,[tank,patina,mahogany]),true)
  }
  const radius=Math.min(6.5,w*.35)
  const y0=y-radius-1,z=d*.5+1.5
  g.box(0,y0,d*.5+.16,w*.93,radius*2.54,.78,ironClad)
  g.box(0,y0,d*.5+.65,w*.9,.98,1.09,brass)
  // Guides and jackets beneath each connecting rod.
  g.drum(0,y0-3.2*radius,z+.44*radius,radius*.25,radius*1.45,mahogany,12)
  for(let f of [2.5,2.61,3.29,3.89]){
    g.drum(0,y0-f*radius,z+.44*radius,radius*.27,.25,f===2.61?hot:copper,12)
    g.box(0,y0-f*radius,z*.93,radius*1.14,.32,7,girder)
  }
  for(let k of [-1,1]) {
    g.drum(k*radius*.39,y0-2.53*radius,z+.44*radius,.18,radius*3.44,brass,6)
    g.box(k*radius*.39,y0-1.07*radius,z*.96,.39,.31,6,girder)
  }
  rotors.push({x:x-side*z,y:y0,s,side,radius})
}
function railway(g,r,side,s) {
  // A second railway soaring above the canyon, its arches lit from below.
  g.at(side*29.25,0,-s-32,-side*R,()=>{
    const y=18.5
    ironwork(g,0,y,0,W,3.6,5,16)
    g.box(0,y+2.08,0,W,.18,5.3,bronze)
    g.box(0,y+1.34,2.61,W,.13,.12,lantern)
    if(s===14*W||s===21*W){
      for(let face of [-1,1]){
        g.box(0,y+5.48,face*2.64,W,6.95,.43,masonry,7,1)
        g.box(0,y+8.83,face*2.64,W,.37,.61,brass)
        for(let k=-4;k<=4;k++) {
          const x=k*7.79
          g.box(x,y+5.42,face*2.8,.46,7,.37,girder)
          if(k<4)g.box(x+3.88,y+5.45,face*2.87,6.47,3.56,.18,belfry)
        }
      }
      g.taper(0,y+9.92,0,W,2.21,5.87,W,1.26,roof,7,1)
    }
    for(let i=-1;i<=1;i++) {
      const x=21.33*i
      g.taper(x,y-26,0,4.22,49,5.41,2.23,4.28,masonry,1,6)
      for(let side of [-1,1])g.tie(x,y-10,2.28,x+side*9.4,y-1.84,2.28,.64,girder)
      g.box(x,y-4.8,0,3.64,.47,5.7,bronze)
      g.box(x,y+4.46,2.27,.17,4.7,.17,girder)
      g.box(x,y+6.72,2.27,.42,.66,.43,lantern)
      if(i<1||s<21*W) wire(g,x,y+6.4,2.31,x+21.33,y+6.4,2.31,1.7)
      for(let h of [-3.33,-12.5,-24]){
        g.box(x,y+h,0,4.47,.68,5.92,girder)
        g.box(x,y+h+.4,0,4.51,.14,6.04,brass)
      }
      for(let j of [-1,1]) {
        g.drum(x+j*1.21,y-15,2.68,.23,27,tank,7,.23,false,1,6)
        for(let h of [-4.1,-7.36,-12.82,-16.1,-20.3,-24.41])g.drum(x+j*1.21,y+h,2.68,.36,.3,copper,7)
      }
      g.plate(x,y-8,2.73,1.81,7.34,cloth)
    }
  })
}

function district(g,r,side,index,act,chimneys,rotors,detail) {
  const firstClock=side===1&&index===1
  const secondClock=side===-1&&index===5
  const n=3
  for(let i=0;i<n;i++) {
    if((firstClock||secondClock)&&i===0) continue
    let s=index*W+(i+.5)*W/n+(r()-.5)*2
    const d=11+r()*7,w=13+r()*6
    let x=side*(27.13+d*.5+r()*3.6)
    let y=-6+r()*24
    if(act===1)y-=3
    if(act===2)y-=14
    if(act===3)y=y*1.38-24
    let style=act===0?pick(r,[0,1,2,3]):act===2?pick(r,[0,1,3,3]):3
    let landmark=r()<.47
    // Compose the approach rather than leave the opening vista to chance.
    if(index===0) {
      y=(side===1?[4,9,-8]:[12,18,6])[i]
      style=(side===1?[1,0,3]:[0,2,1])[i]
      landmark=false
    }
    if(side===1&&index===1){ y=i===1?3:9;style=0 }
    if(side===1&&index===2){y=i===0?1:7;style=i===2?2:0; landmark=false}
    if(side===-1&&index===1){y=[14,5,13][i];style=[3,0,1][i]; landmark=i===0}
    if(firstClock&&i===1) s+=2
    if(act===3)landmark=(i===1&&index%3!==side)||(i===0&&index%3===side)
    if(act===1) landmark=landmark&&index%2===0
    if(act===2) landmark=false
    const engine=act===1&&(i===1||landmark)
    if(engine)x+=side*4.73
    if(y>4)x+=side*2.64
    const houseSeed=Math.abs(index*137+side*482+i*9379+9131)
    const a=randomStream(houseSeed)
    g.at(x,0,-s,-side*R,()=>{
      if(detail) {
        dress(g,a,w,d,y,act,style,engine)
        if(i===1) {
          g.box(0,y+2.6,d*.44,.18,5.6,.18,girder)
          for(let j=0;j<3;j++) wire(g,0,y+4.9-j*.53,d*.44,side*21.5,y-9-j*.76,d*.44,3+j*.53)
        }
      } else {
        townhouse(g,a,w,d,y,act,style)
        if(engine)factory(g,a,w,d,y,side,x,s,chimneys,rotors)
        else if(act===3&&landmark) {
          derrick(g,0,y+2.8,0,(a()-.5)*.39,.88+a()*.56)
        } else if(landmark&&style===3){
          const height=14+a()*16
          chimney(g,-2,y+.3,0,1.52,height,true)
          chimneys.push({x,y:y+.68+height,s:s+2*side})
          reservoir(g,3.3,y+2,0,3.12,6.7,mahogany)
        } else if(style===3&&a()<.84&&!(side===1&&index===0)&&act!==2){
          reservoir(g,0,y+.54,0,4.4,6+a()*9,pick(a,[tank,patina,ironClad]))
        }
      }
    })
  }
  if(!detail) {
    if(firstClock||secondClock)g.at(side*37.5,firstClock?20.5:25,-index*W-9,-side*.39,()=>clockTower(g))
    if(act===2) railway(g,r,side,index*W)
  }
}

export function createCity(scene) {
  const mat=districtMaterial(), g=new Bricklayer()
  const root=new T.Group();root.name='The Meridian districts';scene.add(root)
  const batches=[],rotors=[],chimneys=[]
  // Continue the lower cloud bank behind the last fully fogged block, so the
  // skyline texture does not appear suspended over the street at its far end.
  const veil=new T.Mesh(new T.PlaneGeometry(96,135),new T.ShaderMaterial({
    uniforms:{mist:{value:scene.fog?.color||new T.Color(0xa8a2a1)}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 st;
      void main(){ st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform vec3 mist; varying vec2 st;
      void main(){
        float a=(1.-smoothstep(.808,.991,st.y))*(1.-smoothstep(.37,.495,abs(st.x-.5)));
        gl_FragColor=vec4(mix(vec3(.008,.022,.032),mist,smoothstep(.1,.63,st.y)),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  const back=veil.clone()
  root.add(veil,back)
  const range=[[215,257,292],[216,224,236],[146,150,155]]
  const add=(slice,depth,name)=>{
    const m=g.build(mat,name)
    root.add(m)
    batches.push({m,s:slice*W+32,depth})
  }
  for(let i=-4;i<=32;i++){
    const act=Math.max(0,Math.min(3,Math.floor((i*W+32)/460)))
    for(const side of [-1,1]){
      skyline(g,randomStream(8827+i*341+side*191),side,i,act)
      add(i,0,'Outer wards')
      for(let detail=0;detail<=1;detail++) {
        district(g,randomStream(73089+i*3441+side*97),side,i,act,chimneys,rotors,detail)
        add(i,detail+1,detail?'Iron balconies':'Street elevation')
      }
    }
    ravine(g,randomStream(87483+i*23),i)
    add(i,1,'Foundations')
  }
  const chime=makeClockwork(g,mat,root)
  const commute=express(g,mat,root)
  flywheel(g,1)
  g.at(.54,0,.24,0,()=>g.drum(0,.02,0,.099,.41,brass,12),R)
  const master=g.build(mat,'Steam mill crank')
  g.box(0,-1,0,.11,2,.127,girder)
  g.box(0,-1,.067,.052,2,.014,brass)
  for(const y of [0,-2])g.at(0,y,0,0,()=>{
    g.drum(0,0,0,.143,.16,copper,12)
    g.drum(0,.084,0,.081,.04,steel,8)
  },R)
  const rod=g.build(mat,'Connecting rod')
  g.box(0,0,0,.82,.16,.31,steel)
  g.drum(0,-.68,0,.12,1.36,brass,10)
  const plunger=g.build(mat,'Steam piston')
  for(const m of rotors) {
    const mesh=master.clone()
    mesh.position.set(m.x,m.y,-m.s)
    mesh.rotation.y=-m.side*R
    mesh.scale.setScalar(m.radius)
    m.rod=rod.clone()
    m.piston=plunger.clone()
    for(const part of [m.rod,m.piston]){
      part.rotation.y=-m.side*R
      part.scale.setScalar(m.radius)
    }
    m.rod.position.set(m.x-m.side*m.radius*.44,m.y,-m.s)
    m.piston.position.set(m.x-m.side*m.radius*.44,m.y-2*m.radius,-m.s)
    root.add(mesh,m.rod,m.piston)
    m.mesh=mesh
  }
  function update(x,s,t,quality) {
    chime(x,-s,t)
    commute(s,t)
    veil.position.set(0,-65,-s-range[1][quality]+1)
    back.position.set(0,-65,-s+range[1][quality]-1)
    for(const b of batches) {
      const d=Math.abs(b.s-s)
      b.m.visible=d<range[b.depth][quality]+32
      b.m.castShadow=b.m.receiveShadow=b.depth!==0
    }
    for(const r of rotors){
      r.mesh.visible=r.rod.visible=r.piston.visible=Math.abs(s-r.s)<range[1][quality]
      if(r.mesh.visible) {
        const a=t*r.side*(1.37+.64*Math.sin(r.s))
        r.mesh.rotation.z=a
        // A slider-crank with a fixed-length rod keeps both pivots seated.
        const u=.54*Math.cos(a), v=.54*Math.sin(a), x=r.x-r.side*r.radius*.44
        r.rod.rotation.z=-Math.asin(u*.5)
        r.rod.position.set(x,r.y+v*r.radius,r.side*u*r.radius-r.s)
        r.piston.position.set(x,r.y+(v-Math.sqrt(4-u*u))*r.radius,-r.s)
      }
    }
  }
  update(0,0,0,2)
  return {update,chimneys,material:mat,root}
}
