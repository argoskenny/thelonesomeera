import * as T from 'three'
import {Batch,ring} from './cityMesh.js'
import {boulevard,facade,signs} from './citySurface.js'
import {streetLife} from './cityTraffic.js'

const {PI,sin,cos,abs,round,min,max}=Math
const nav=[5,.062,.012],fluor=[1.16,1.07,.92],sodium=[1.65,.53,.15],ice=[.25,.56,.7]
const wall=0x566066, ribs=0x929b9e, deck=0x303741,iron=0x242a32

// Condensed panorama. Looking northeast from the plaza, Songshan is
// on the left. The Xinyi commercial towers stand to the right.
export function createCity(scene) {
  let seed=274718
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const between=(a,b)=>a+rng()*(b-a)
  const choose=a=>a[Math.floor(rng()*a.length)]
  const group=new T.Group(); group.name='松菸 ─ 市府 ─ 信義'; scene.add(group)
  const surface=boulevard(group,rng)
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.24,envMapIntensity:.45})
  const lamp=new T.MeshBasicMaterial({vertexColors:true})
  const board=signs()
  const glass=[0,1,2,3,4].map(i=>facade(i,rng))
  const walls=glass.map(()=>new Batch()), city=new Batch(),lit=new Batch(),sign=new Batch()
  const wrecks=[]
  function office(batch,x,z,y,w,h,d,col,theta=0,bevel=0,ao=.43,storeys=round(h*5.8)){
    const lo=ring(x,y,z,w,d,theta,bevel),hi=ring(x,y+h,z,w,d,theta,bevel)
    batch.span(lo,hi,col,10.8/32,storeys/32,ao,Math.floor(rng()*32)/32)
    return hi
  }
  function rooftop(b,l,x,y,z,w,d,n,mast){
    b.box(x,y+.015,z,w+.038,.061,d+.038,wall)
    b.box(x,y+.05,z,w-.04,.025,d-.04,deck)
    for(let i=0;i<n;i++){
      const a=x+w*between(-.3,.3),u=z+d*between(-.29,.29),h=between(.046,.17)
      b.box(a,y+.052+h/2,u,w*between(.08,.23),h,d*between(.12,.27),choose([wall,0x878c89,0x464f50,0x705f50]))
      if(i===1) {
        b.box(a,y+h+.078,u,w*.07,.085,d*.09,0x788789)
        b.box(a,y+h+.096,u,w*.074,.02,d*.095,0x656c6e)
      }
    }
    if(mast) {
      const h=between(.3,1.22)
      b.box(x,y+.13,z,.32,.27,.34,wall)
      b.box(x,y+.27+h*.5,z,.027,h,.027,ribs)
      b.box(x,y+.2+h*.31,z,.059,h*.6,.059,wall)
      for(const k of [-1,1])b.rod([x+k*.158,y+.25,z],[x,y+h*.53,z],.012,wall)
      l.box(x,y+h+.274,z,.056,.057,.052,nav)
    }
  }
  function tower(x,z,w,h,d,style,detail) {
    const col=choose([0xbfafa2,0x98b3bd,0xeff3fc,0xeacba9,0x9facc3,0xe3e9e4])
    const inset=rng()<.56,step=h*(inset?between(.56,.91):1)
    const radius=detail>1?choose([0,.09,.2,.34,.38]):0
    const palette=choose([0x929598,0x575e62,0x8d7f6c,0x65716c,0x3c424a])
    const shape=choose([0,1,2,3,4])
    office(walls[style],x,z,0,w,step,d,col,0,radius)
    if(detail>1) {
      const uprights=shape===2?15:shape===3?2:shape===1?6:0
      for(let i=0;i<uprights;i++) {
        const xx=(w-2*radius)*(i/(uprights-1)-.5),th=shape===2?.025:.074
        city.box(x+xx,step*.5,z+d*.5,th,step,.072,palette)
      }
      if(shape===0||shape===4){
        const floors=round(step*5.6),spacing=shape===4?2:4
        for(let i=1;i<=floors;i+=spacing) {
          city.box(x,step*i/floors,z,w+.051,.049,d+.051,palette,0,radius)
        }
      }
      if(style===3||shape===3) {
        const k=rng()<.5?-1:1
        office(walls[style],x+w*k*.16,z+d/2,0,w*.31,step*.82,.41,col,0,.08)
        city.box(x+w*k*.16,step*.82,z+d*.5,w*.32,.052,.43,palette,0,.08)
      }
    }
    if(inset){
      city.box(x,step,z,w+.03,.09,d+.03,deck,0,radius)
      const scale=between(.55,.89)
      x+=between(-.45,.45)*(1-scale)*w
      z+=between(-.45,.45)*(1-scale)*d
      w*=scale;d*=scale
      office(walls[style],x,z,step,w,h-step,d,col,0,0,.72)
    }
    if(detail>0) {
      rooftop(city,lit,x,h,z,w,d,detail,rng()<.41)
      if(detail>1){
        const a=h*.047
        city.box(x-.1,h+a*.5,z,w*.46,a,d*.51,palette)
        city.box(x-.1,h+a,z,w*.51,.044,d*.52,deck)
        for(let i=0;i<3;i++)city.box(x-.1,h+a*.2*(i+1),z+d*.258,w*.43,.019,.038,iron)
      }
      if(h>4) {
        const neon=choose([fluor,ice,sodium])
        const y=h-.24
        if(shape===4||shape===1)lit.box(x,y,z+d*.5,w*.61,.021,.02,neon)
        if(detail>=4&&shape===2)for(const i of [-1,1]) {
          const length=inset?h-step:h
          city.box(x+i*w*.38,h-length*.5,z+d*.5,.077,length,.068,wall)
          lit.box(x+i*w*.38,h-length*.5,z+d*.5+.036,.019,length,.025,neon)
        }
        lit.box(x-w*.48,h+.053,z,.055,.056,.062,nav)
      }
    }else city.box(x,h,z,w,.07,d,deck)
  }

  // Progressively sparser distant lots. Step-backs leave views into the streets.
  for(let j=0;j<15;j++)for(let i=-18;i<=18;i++){
    const x=i*4.55+between(-.62,.62),z=-11-4.65*j+between(-.45,.45)
    if(abs(x)<23&&j<6)continue
    if(j<7&&abs(x)>60&&rng()<.4)continue
    const h=between(1.25,4.8)+Math.pow(rng(),5)*6
    tower(x,z,between(1.9,3.65),h,between(2,3.6),choose([0,1,2,3,3]),j<4?3:j<8?1:0)
  }
  for(const s of [-1,1])for(let j=0;j<5;j++)for(let i=0;i<10;i++){
    const x=s*(24+i*4.6+between(-.45,.45)),z=-6.37+j*4.55
    if(z>0 && abs(x)<34)continue
    tower(x,z,between(1.86,3.8),between(1.38,8.36),between(2,3.8),choose([1,2,3,4]),2)
  }

  // Intermediate skyline at the scale of real commercial district towers.
  const blocks=[
    [-21,-12,3,6.8,3,3],[-17,-11.7,3.65,3.15,3.7,4],[-13.5,-12,2.52,4.23,3.1,2],
    [-9.4,-12.1,3.45,2.87,3.76,3],[-5.54,-11.95,3.44,2.57,3.9,2],[-1.94,-12.1,2.79,3.21,3.4,3],
    [3.3,-12.64,4.8,2.48,3.98,0],[8.2,-12.47,3.53,3.02,3.7,2],[14.76,-12.8,2.84,4.55,3.53,1],
    [18.8,-12.5,3.78,5.06,3.6,1],[22.4,-11.4,2.77,5.9,3.4,2],
    [-21,-17,3.3,9.12,3.1,1],[-16.9,-16.7,3.68,5.61,3.78,0],[-12.2,-17.2,3.4,4.3,3.88,3],
    [-7.81,-16.8,3.6,6.12,3.72,1],[-4,-17.4,2.5,4.8,3.34,2],[.52,-16.7,3.6,5.34,3.3,0],
    [8,-18.5,2.73,7.16,3,0],[17.3,-18.3,3.82,8.14,3.5,2],[21.3,-16.87,3,5.51,3.37,0],
    [-21,-26,3.4,6.7,3,2],[-16.2,-23.8,3.62,8.72,3.65,1],[-12,-23,2.62,6.48,3.1,3],
    [-.4,-22.4,3.57,6.2,3.38,1],[12,-23.6,3.53,5.42,3.71,2],[16,-23,3.49,6.72,3.24,0],
    [21,-22.2,3.54,7.67,3.43,3],[-11,-30.1,3.82,7.38,3.78,2],[-.5,-29,3.4,8.85,3.55,1],
    [5.24,-29.3,3.5,5.6,3.72,3],[10.84,-29,3,8.56,3.6,0],[21,-29,3,9.03,3.67,2]
  ]
  for(const block of blocks)tower(...block,5)

  // Construction along the edge of the business district. The open truss
  // keeps the silhouette legible against the far ridge at a low angle.
  function crane(x,y,z,k) {
    const steel=0x825336,boom=y+2.36
    for(const side of [-1,1]){
      city.box(x+.093*side,y+1.24,z,.037,2.48,.052,steel)
      city.box(x+1.33*k,boom+.076*side,z,4.96,.037,.081,steel)
    }
    for(let i=0;i<12;i++){
      const side=i%2===1?1:-1
      city.rod([x+.094*side,y+.2*i,z],[x-.094*side,y+.2*(i+1),z],.021,ribs)
    }
    for(let i=0;i<23;i++){
      const side=i%2===1?1:-1,a=x+k*(-1.12+i*.213)
      city.rod([a,boom+.076*side,z],[a+k*.213,boom-.076*side,z],.019,steel)
    }
    city.box(x,boom+.279,z,.064,.657,.092,steel)
    city.box(x-k*.949,boom,z,.36,.274,.248,deck)
    city.box(x+.213*k,boom-.142,z,.232,.22,.218,wall)
    for(const offset of [-1.07,1.39,3.08])city.rod([x,boom+.593,z],[x+k*offset,boom+.076,z],.016,iron)
    city.box(x+3.18*k,boom-.636,z,.015,1.25,.015,iron)
    city.box(x+3.18*k,boom-1.263,z,.071,.137,.065,steel)
    for(const [u,v] of [[0,.611],[3.79,.079]])lit.box(x+k*u,boom+v,z,.057,.058,.058,nav)
  }
  crane(-21,9.12,-17,1)
  crane(17.3,8.14,-18.3,-1)

  function nanShan(x,z){
    office(walls[1],x,z,0,2.84,11.83,2.32,0xd6edff,0,.48,.28,48)
    city.box(x,11.83,z,2.88,.184,2.4,deck,0,.48)
    city.box(x,12.08,z,1.62,.5,1.7,ribs,0,.2)
    lit.box(x,12.27,z,1.4,.058,1.88,sodium,0,.2)
    for(const k of [-1,1]){
      const a=ring(x+k*.956,0,z,1.31,2.8,0,.31)
      const b=ring(x+k*1.08,10.46,z,1.56,2.72,0,.35)
      const c=ring(x+k*.68,12.12,z,1,2.52,0,.24)
      const d=ring(x+k*.26,13.6,z,.32,2.35,0,.107)
      walls[0].span(a,b,0x9eb4c0,.26,42/32,.41)
      walls[0].span(b,c,0xadc2ce,.27,6/32,.8)
      walls[0].span(c,d,0xa6c2d0,.27,5/32,.93)
      city.cap(d,ribs)
      for(const i of [0,1,2,3,5,6]){
        const pts=[a[i],b[i],c[i],d[i]]
        for(let j=1;j<4;j++){
          city.rod(pts[j-1],pts[j],.063,ribs)
          if(i<2)lit.rod(pts[j-1].map((v,k)=>v+(k===2?.037:0)),pts[j].map((v,k)=>v+(k===2?.037:0)),.026,j===3?fluor:ice)
        }
      }
      for(let i=0;i<8;i++)lit.rod(d[i],d[(i+1)%8],.051,fluor)
      for(let i=0;i<6;i++){
        const u=i/5, pts=[a,b,c,d].map(r=>[r[0][0]*u+r[1][0]*(1-u),r[0][1],r[0][2]+.009])
        for(let j=1;j<4;j++)city.rod(pts[j-1],pts[j],.017,ribs)
      }
      lit.box(x+k*.26,13.64,z,.091,.08,.09,nav)
    }
    sign.label(24,x,11.67,z+1.445,1.64,.338)
    for(let k=0;k<3;k++) {
      const shift=k%2?-.28:.15
      office(walls[2],x+shift,z,k*.6,5.31,.62,4.1,0xdbdddd,0,.39)
      city.box(x+shift,k*.6+.58,z,5.34,.09,4.14,ribs,0,.39)
    }
  }
  nanShan(4.22,-22.6)

  function a25(x,z) {
    const a=ring(x,0,z,3.27,3.26,0,.22),b=ring(x,12.41,z,3.27,3.26,0,.22)
    walls[0].span(a,b,0xc1d7de,.27,54/32,.31)
    city.cap(b,deck)
    for(let i=0;i<8;i++){
      const j=(i+1)%8, n=i%2?2:16
      for(let l=0;l<n;l++){
        const s=l/n,px=b[i][0]*s+b[j][0]*(1-s),pz=b[i][2]*s+b[j][2]*(1-s)
        city.box(px,6.63,pz,.039,13.26,.044,ribs)
        if(l%4===0)lit.box(px,12.88,pz,.045,.78,.047,ice)
      }
      lit.rod(b[i],b[j],.042,fluor)
      city.rod([b[i][0],13.22,b[i][2]],[b[j][0],13.22,b[j][2]],.062,ribs)
    }
    city.box(x,12.67,z,2,.56,2,wall,0,.21)
    lit.box(x,12.93,z,2.14,.05,2.15,fluor)
    for(const k of [-1,1])lit.box(x+k*1.41,13.28,z+1.54,.08,.071,.072,nav)
  }
  a25(16.17,-30.2)

  function skyTower(x,z){
    const circle=(y,r)=>Array.from({length:32},(_,i)=>{
      const angle=i*PI/16
      return [x+r*sin(angle),y,z+r*cos(angle)]
    })
    const a=circle(0,1.63),b=circle(10.04,1.82),c=circle(14,1.54)
    walls[1].span(a,b,0x8ab6a1,.32,1.19,.32)
    walls[1].span(b,c,0xa0c4ac,.32,.35,.83)
    city.cap(c,deck)
    for(let i=0;i<32;i++) {
      city.rod(a[i],b[i],.044,0x847e60)
      city.rod(b[i],c[i],.047,0xbcb28d)
      const j=(i+1)%32
      if(i%4===0){
        lit.rod(a[i],b[i],.047,[.42,.58,.32])
        lit.rod(b[i],c[i],.047,[.79,.66,.33])
      }
      lit.rod(c[i],c[j],.042,fluor)
      const y=13.08+.42*sin(i*.79)
      const p=circle(y,1.62)[i],q=circle(13.08+.42*sin((i+1)*.79),1.62)[j]
      lit.rod(p,q,.052,[.96,.75,.28])
    }
  }
  skyTower(-6.4,-30.8)

  // The planted terraces turn ninety degrees around a central service core.
  function agora(x,z) {
    city.box(x,2.34,z,1.2,4.67,1.2,deck,0,.3)
    for(let k=0;k<21;k++){
      const a=-PI/4+PI*k/40,y=.18+k*.212
      const lower=ring(x,y,z,3.86,1.59,a,.48),upper=ring(x,y+.174,z,3.86,1.59,a,.48)
      walls[1].span(lower,upper,0xced4c9,.24,1/32,.47,rng())
      city.box(x,y+.197,z,4.39,.061,1.93,a===0?ribs:0xbbbab0,a,.58,true)
      for(const k of [-1,1]){
        const u=k*1.52,dx=u*cos(a)+.74*sin(a),dz=-u*sin(a)+.74*cos(a)
        city.box(x+dx,y+.103,z+dz,.74,.15,.36,0x334237,a,.108)
        lit.box(x+k*1.78*cos(a),y+.151,z-k*1.78*sin(a),.05,.041,.05,fluor)
      }
    }
    for(const k of [-1,1])for(const side of [-1,1])
      city.rod([x+side*1.89,.19,z+k*1.65],[x-side*1.87,4.51,z+k*1.65],.113,0xb9bab6)
    city.box(x,4.7,z,1.65,.09,1.65,wall,PI*.25,.45)
  }
  agora(12.03,-16.51)

  // The western axis retains the low brick warehouses and pitched roofs
  // of the former Songshan tobacco factory.
  for(let j=0;j<3;j++) {
    const x=-16.74+j*2.13,z=-7.85
    office(walls[4],x,z,0,1.96,.93,3.2,0xedcfb0)
    city.box(x,.91,z,2,.102,3.3,0x794434)
    for(const s of [-1,1]) {
      const a=[x+s*1.07,.96,z+1.68],b=[x+s*1.07,.96,z-1.68]
      const c=[x,1.31,z-1.68],d=[x,1.31,z+1.68]
      const roof=s>0?[a,b,c,d]:[b,a,d,c]
      city.quad(...roof,0x453e39)
      for(let i=0;i<11;i++)city.rod([a[0],a[1],a[2]-i*.33],[d[0],d[1],d[2]-i*.33],.031,0x645f56)
    }
    city.quad([x-1,.92,z+1.642],[x+1,.92,z+1.642],[x+.011,1.31,z+1.642],[x-.011,1.31,z+1.642],0x824d39)
    for(let i=-3;i<=3;i++)city.box(x+i*.317,.475,z+1.6,.043,.95,.084,0xb67a59)
    if(j===1)sign.label(27,x,.88,z+1.65,1.45,.34)
  }
  city.box(-15.31,1.17,-9.45,.32,2.34,.32,0x7f5345,0,.084)
  city.box(-15.31,2.34,-9.45,.367,.104,.367,wall,0,.09)
  lit.box(-15.31,2.42,-9.45,.064,.055,.068,nav)

  // The administration building has paired cross wings, warm stone
  // spandrels, colonnades and a recessed main entrance.
  function hall(x,z){
    const limestone=0xac998a
    office(walls[2],x,z,0,3.68,2.24,1.4,0xddc7ad)
    for(const k of [-1,1]){
      const u=x+k*1.07
      office(walls[2],u,z,0,.815,2.32,2.71,0xe2d9bd)
      for(let j=0;j<13;j++)city.box(u,.22+j*.171,z,.87,.078,2.76,limestone)
      for(let j=-2;j<=2;j++)city.box(u+j*.206,1.19,z+1.37,.034,2.39,.064,limestone)
      rooftop(city,lit,u,2.31,z,.88,2.77,3,false)
      city.box(u,2.44,z,.7,.22,1.21,0x816e59)
    }
    for(let j=0;j<13;j++)city.box(x,.187+j*.171,z,3.74,.078,1.44,limestone)
    rooftop(city,lit,x,2.245,z,3.71,1.47,6,true)
    city.box(x,1.12,z+.75,1.22,2.24,.213,deck)
    for(let j=-4;j<=4;j++)city.box(x+j*.137,1.13,z+.89,.05,2.27,.105,limestone)
    city.box(x,.404,z+1.13,1.38,.126,.82,limestone)
    for(const k of [-1,1])city.box(x+k*.52,.183,z+1.49,.068,.378,.059,limestone)
    sign.label(26,x,.54,z+1.51,1.04,.193)
    for(let j=0;j<3;j++)city.box(x,.026+j*.026,z+1.28,1.48,.026,.94-.09*j,limestone)
  }
  hall(2.981,-8.47)
  function elevatedWalk(x,y,z,w) {
    const p=w/2
    city.box(x,y,z,w,.095,.43,wall)
    city.box(x,y+.27,z,w,.044,.46,ribs)
    for(let j=0;j<25;j++) {
      const u=x-p+w*j/25
      city.box(u,y+.144,z+.181,.018,.26,.017,ribs)
      city.rod([u,y+.04,z+.177],[u+w/25,y+.25,z+.177],.014,wall)
      if(j%3===0)lit.box(u,y+.218,z,.17,.029,.151,fluor)
    }
    for(const s of [-1,1]) {
      city.box(x+s*w*.346,y*.5,z,.116,y,.224,wall)
      city.rod([x+s*w*.346,y-.32,z],[x+s*w*.346-s*.34,y,z],.074,ribs)
    }
  }
  elevatedWalk(10.08,.53,-7.23,3.62)
  elevatedWalk(-.26,.51,-9.11,3.88)
  elevatedWalk(-10.2,.78,-11.23,4.17)

  // Arcaded walk-ups. Each physical roof with plant and signs has its own
  // pivot. Fractured glazing falls with it, revealing the floor beneath.
  function block(x,w,h,d,style,index) {
    const face=-6.1-between(0,1.24),z=face-d/2,base=h*.43,tint=choose([0xf3d7bc,0xccdbdd,0xa4a9aa,0xdecbb7])
    office(walls[style],x,z,.28,w,base-.28,d,tint,0,0,.5)
    city.box(x,base-.026,z,w,.065,d,0x3c4148)
    city.box(x,.152,z-.084,w,.304,d-.18,0x22252c)
    const n=max(2,round(w/.67))
    for(let j=0;j<n;j++) {
      const px=x-w/2+(j+.5)*w/n
      city.box(px-w/n*.46,.154,face,.04,.312,.058,ribs)
      const shutter=rng()<.25
      const width=(w/n)*between(.69,.98)
      city.box(px,.327,face,width,.14,.137,choose([iron,wall,deck]))
      if(shutter) {
        for(let row=0;row<7;row++)city.box(px,.025+row*.029,face-.037,width,.026,.041,wall)
      }else lit.box(px,.17,face-.14,w/n*.62,.127,.015,choose([ice,fluor,sodium,[.26,.29,.33]]))
      for(let i=-1;i<=1;i++)city.box(px+i*.15,.13,face-.126,.017,.26,.026,iron)
      if(!shutter)sign.label((index+j)%16+8,px,.328,face+.079,width,.117)
      city.box(px,.26,face+.048,w/n,.023,.214,0x59524e)
    }
    // Horizontal slabs and the elevator core remain after partial failure.
    for(let i=0;i<3;i++)
      city.box(x,base+i*.094,z,w*(1-.21*i),.047,d*(1-.28*i),deck)
    for(let i=0;i<5;i++)
      city.rod([x-w*.42+i*w*.205,base,z+d*.26],[x-w*.42+i*w*.2+between(-.12,.12),base+between(.1,.48),z+d*.26],.021,wall)
    const pivot=new T.Group(),shell=new Batch(),solid=new Batch(),bulb=new Batch(),poster=new Batch()
    pivot.name='街廓 '+index; pivot.position.set(x,base,z); group.add(pivot)
    const top=h-base
    office(shell,0,0,0,w,top,d,tint,0,0,.77)
    rooftop(solid,bulb,0,top,0,w,d,7,index%4===2)
    // Roof water tanks, service rails and uneven cable runs.
    for(let j=0;j<3;j++){
      const u=between(-.34,.34)*w,v=between(-.33,.34)*d
      solid.box(u,top+.153,v,.159,.192,.159,0x9aa29f,0,.046)
      for(let ring=0;ring<3;ring++)solid.box(u,top+.096+ring*.072,v,.173,.012,.173,0x646a70,0,.051)
    }
    for(let j=0;j<=8;j++)solid.box((j/8-.5)*w,top+.09,d*.486,.016,.142,.021,ribs)
    solid.box(0,top+.164,d*.486,w,.017,.017,wall)
    const fl=round(top/.2)
    if(style===3||style===4)for(let j=0;j<fl;j++) {
      const y=(j+.41)*top/fl
      for(const k of [-1,1]) {
        const xx=k*w*.35
        solid.box(xx,y,d*.5,w*.226,.044,.14,0x878781)
        solid.box(xx,y+.058,d*.5+.072,w*.226,.013,.012,0x484a45)
        for(let i=-1;i<=1;i++)solid.box(xx+w*.089*i,y+.027,d*.5+.068,.013,.073,.012,wall)
      }
    } else {
      for(let j=0;j<=12;j++)solid.box((j/12-.5)*w,top*.5,d*.5,.032,top,.059,wall)
      for(let j=0;j<fl;j++)solid.box(0,(j+.5)*top/fl,d*.5,w,.057,.112,ribs)
    }
    for(let j=0;j<4;j++) {
      const xx=between(-.4,.4)*w
      solid.box(xx,.27+top*.46,d*.5,.019,top*.53,.019,0x77776b)
      solid.box(xx,top*.45+.12,d*.5,.12,.075,.086,0xa39f93)
      solid.box(xx,top*.45+.12,d*.5+.046,.07,.053,.011,wall)
    }
    if(index%3===0||style<3) {
      const y=top-between(.148,top*.55),width=min(1.13,w*.55),u=between(-.2,.2)*w
      solid.box(u,y,d*.5+.06,width+.045,.235,.092,iron)
      poster.label([25,28,15,16,10,19,17,31,29,18,26,12][index],u,y,d*.5+.119,width,.208)
      bulb.box(u,y-.128,d*.5+.091,width,.012,.045,sodium)
    }
    const faceMesh=shell.add(pivot,glass[style],'可破裂玻璃')
    solid.add(pivot,paint,'屋頂與陽台')
    poster.add(pivot,board,'樓層招牌')
    bulb.add(pivot,lamp,'航空障礙燈')
    const attr=faceMesh.geometry.attributes.color
    wrecks.push({pivot,attr,rgb:attr.array.slice(),x,z,w,h,base,top,face,age:-1,direction:1})
  }
  let id=0
  for(const [x,w,h,d,style] of [
    [-21.1,2.93,2.93,2.52,2],[-18.75,1.62,2.08,2.05,3],
    [-8.04,1.67,1.88,2.34,4],[-6.2,1.84,2.45,2.33,3],[-4.19,1.98,1.91,2.12,4],[-2.25,1.7,2.11,2.27,3],
    [5.94,2.14,2.79,2.81,0],[7.98,1.8,1.64,2.35,3],
    [12.4,2.7,2.33,2.43,0],[15.55,3.46,3.56,2.86,1],[18.3,1.86,2.01,2.25,3],[21.02,3.32,2.92,2.63,2]
  ])block(x,w,h,d,style,id++)

  walls.forEach((b,i)=>b.add(group,glass[i],'城市立面 '+i))
  city.add(group,paint,'天際線與機房')
  lit.add(group,lamp,'夜間輪廓燈')
  sign.add(group,board,'街道招牌')
  const traffic=streetLife(group,rng,paint,lamp,board)

  function impact(x,z,power=1){
    traffic.impact(x,z,power)
    for(const w of wrecks) {
      if(w.age>=0)continue
      const dx=max(0,abs(x-w.x)-w.w*.5),dz=abs(z-w.face)
      if(Math.hypot(dx,dz)>1.25+power*2.84)continue
      w.age=0; w.direction=w.x>=x?1:-1
      for(let i=0;i<w.attr.count;i++){
        const strength=between(.07,.33)
        w.attr.setXYZ(i,w.rgb[i*3]*strength,w.rgb[i*3+1]*strength,w.rgb[i*3+2]*strength)
      }
      w.attr.needsUpdate=true
      traffic.shatter(w.x,w.h,w.face,w.w)
    }
  }
  function update(dt,time,fighters) {
    surface(fighters)
    traffic.update(dt,time,fighters)
    for(const w of wrecks) {
      if(w.age<0||w.age>1.2)continue
      w.age+=dt
      const t=min(1,w.age/.87)
      const settle=t*t+.045*Math.sin(max(0,w.age-.87)*26)*Math.exp(-14*max(0,w.age-.87))
      w.pivot.position.y=w.base-.48*w.top*settle
      w.pivot.rotation.z=-w.direction*settle*.23
      w.pivot.rotation.x=settle*.23
    }
  }
  function reset() {
    traffic.reset()
    for(const w of wrecks){
      w.age=-1
      w.pivot.position.y=w.base
      w.pivot.rotation.set(0,0,0)
      w.attr.array.set(w.rgb)
      w.attr.needsUpdate=true
    }
  }
  return {update,impact,reset}
}
