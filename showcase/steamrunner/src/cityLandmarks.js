import * as T from 'three'
import {IRON} from './cityMaterials.js'
import {paint, ink, girder, steel, copper, bronze, brass, gold, stone, ash, roof, masonry,
 ironClad, mahogany, tank, patina, clock, lantern, hot, red, cloth, belfry, residences} from './cityMasonry.js'

const PI=Math.PI, TAU=2*PI
export function crown(g,x,y,z,r,h,warm=false) {
  const skin=warm?patina:roof
  g.drum(x,y+.18*h,z,r*.8,h*.36,belfry,8,r*.8,false)
  g.drum(x,y+.38*h,z,r,h*.04,brass,8,r*.98)
  g.drum(x,y+.47*h,z,r*.98,h*.14,skin,8,r*.55,false)
  g.drum(x,y+.72*h,z,r*.55,h*.36,skin,8,r*.07,false)
  g.drum(x,y+.87*h,z,r*.14,h*.26,copper,6,r*.025,false)
  g.drum(x,y+.92*h,z,r*.18,r*.25,gold,8)
}

function face(g) {
  g.plate(0,0,7.55,14.8,15,masonry)
  for(const i of [-1,1]) {
    g.box(i*7.08,0,7.7,.68,15,1.1,stone)
    g.box(i*7.08,0,8.27,.23,15,.26,brass)
    g.box(0,i*7.13,7.7,14.4,.27,.7,copper)
    // Pierced radial corner ornaments and pointed arches.
    for(const j of [-1,1]) {
      g.at(i*5.82,j*5.82,7.65,0,()=>{
        g.drum(0,.12,0,.89,.33,bronze,12)
        g.drum(0,.3,0,.71,.15,brass,12)
        g.disc(0,.399,0,.49,ink,12)
        g.disc(0,.464,0,.26,lantern,8)
      },PI/2)
      g.tie(i*3.8,j*6.9,7.86,i*6.9,j*3.8,7.86,.17,gold)
    }
  }
  g.at(0,0,7.56,0,()=>{
    g.drum(0,.14,0,6.84,.32,ink,56)
    g.drum(0,.38,0,6.71,.26,copper,56,6.53)
    g.drum(0,.54,0,6.58,.12,gold,56)
    g.drum(0,.66,0,6.4,.21,bronze,56,6.32)
    g.drum(0,.78,0,6.33,.1,brass,56,6.33,false)
    g.disc(0,.912,0,6.32,clock,72)
    g.drum(0,1.31,0,.47,1.09,brass,20,.39)
    g.disc(0,1.927,0,.316,ink,16)
    for(let i=0;i<48;i++) {
      const a=i*TAU/48
      g.at(Math.sin(a)*6.44,.62,Math.cos(a)*6.44,a,()=>{
        g.box(0,0,.06,.16,i%4===0?.83:.5,.32,i%4===0?gold:brass)
      })
    }
  },PI/2)
}

// A square Gothic lantern tower. Local origin at the centre of the four dials.
export function clockTower(g) {
  g.box(0,-53,0,12.6,90,12.6,residences[2],1,7)
  for(let y=-43;y<-10;y+=12.7) {
    g.box(0,y,0,13.8,.65,13.8,ash)
    g.box(0,y+.32,0,13.9,.14,13.9,brass)
  }
  for(let i=0;i<4;i++) g.at(0,0,0,i*.5*PI,()=>{
    g.box(0,-16.2,6.36,10.8,14,.28,belfry)
    for(let j=-2;j<=2;j++) {
      const x=j*2.16
      g.box(x+1.08,-19.5,6.66,.38,21,.51,stone)
      g.box(x+1.08,-22.6,6.96,.12,27,.23,bronze)
      g.tie(x-.82,-14.1,6.75,x,-11.7,6.75,.15,brass)
      g.tie(x+.82,-14.1,6.75,x,-11.7,6.75,.15,brass)
    }
    g.box(5.9,-32.5,5.9,2.76,49,2.76,masonry,1,6)
    g.box(6.65,-19,6.9,.91,23,.91,ash)
    g.box(7.15,-18,7.15,.4,23,.4,brass)
    g.plate(0,-33,6.47,4.8,16,cloth)
    g.box(0,-24.85,6.53,6,.21,.57,gold)
    face(g)
  })
  g.taper(0,-8.64,0,13.5,2,13.5,16.7,16.7,stone)
  g.box(0,0,0,15,15.4,15,ink)
  g.box(0,-7.72,0,17.2,.51,17.2,bronze)
  g.box(0,-7.48,0,17.25,.14,17.25,gold)
  g.box(0,7.63,0,17,.61,17,stone)
  g.box(0,7.99,0,17.37,.18,17.37,gold)
  g.box(0,9.28,0,14.5,2.4,14.5,belfry,2,1)
  g.box(0,10.66,0,15.77,.5,15.77,copper)
  g.taper(0,11.98,0,15.9,2.3,15.9,10,10,roof,2,1)
  g.box(0,13.18,0,10.4,.28,10.4,brass)
  g.taper(0,18.6,0,10,10.7,10,4.4,4.4,roof,1,2)
  g.box(0,24,0,5.3,.44,5.3,bronze)
  g.box(0,24.28,0,5.48,.21,5.48,gold)
  for(let i=0;i<4;i++) g.at(0,0,0,i*.5*PI,()=>{
    for(let j=-6;j<=6;j++) {
      g.box(j*1.08,9.29,7.47,.24,2.47,.54,brass)
      g.box(j*1.08,-8.44,8.07,.37,1.07,.53,bronze)
    }
    for(let j=-2;j<=2;j++) {
      g.tie(j*2.48,13.31,5,j*1.1,24,2.21,.164,brass)
      g.tie(j*3.95,10.8,7.94,j*2.48,13.26,5,.184,copper)
    }
    g.box(0,15.61,4.61,2.34,4.56,1.1,stone)
    g.plate(0,15.61,5.17,2.25,4.58,belfry)
    g.taper(0,18.9,4.68,3.15,2.68,2.66,.14,.16,copper)
    g.box(7.2,8.3,7.2,2.6,.55,2.6,bronze)
    crown(g,7.2,8.52,7.2,1.7,10,true)
    g.box(7.2,3.49,7.2,1.1,10,1.1,bronze)
    crown(g,5.14,11.33,5.14,.86,6.2)
  })
  crown(g,0,24.4,0,2.6,12)
  g.drum(0,36.41,0,.19,.46,red,8)
}

export function ironwork(g,x,y,z,w,h,d,n,tint=girder) {
  const b=w/n
  for(const side of [-1,1]) {
    g.box(x,y+side*h*.5,z,w,.24,d,tint)
    const Z=z+side*d*.48
    for(let i=0;i<n;i++){
      const u=x-.5*w+i*b
      g.tie(u,y-h*.5,Z,u+b,y+h*.5,Z,.15,tint)
      if(i%2===0)g.tie(u,y+h*.5,Z,u+b,y-h*.5,Z,.15,tint)
      g.box(u,y,Z,.18,h,.19,tint)
    }
  }
}

export function chimney(g,x,y,z,r,h,fluted) {
  g.drum(x,y+h*.5,z,r,h,masonry,12,r*.7,false,1,h/7)
  g.drum(x,y+h*.08,z,r*1.22,h*.16,ironClad,12,r*1.13)
  for(const f of [.17,.26,.54,.86,.931]) {
    const R=r*(1.078-f*.3)
    g.drum(x,y+h*f,z,R,.31,f>.85?brass:bronze,12,R,true)
  }
  const top=y+h
  g.drum(x,top-.63,z,r*.83,1.5,ironClad,12,r*.96)
  g.drum(x,top+.12,z,r*1.04,.34,copper,12)
  g.disc(x,top+.31,z,r*.89,ink,12)
  if(fluted) {
    for(let k=-2;k<=2;k++) {
      const a=k*PI/6
      g.tie(x+r*Math.sin(a),y+.18*h,z+r*Math.cos(a),
        x+.74*r*Math.sin(a),y+.86*h,z+.74*r*Math.cos(a),.14,girder)
    }
    g.drum(x,top-.72,z,1.31*r,.2,steel,12)
    g.drum(x,top-.49,z,1.27*r,.22,red,12)
  }
}

export function reservoir(g,x,y,z,r,h,skin=tank,details=false) {
  const t=y+h
  g.drum(x,y+h*.5,z,r,h,skin,16,r,false,3,2)
  g.drum(x,t+r*.16,z,r,r*.32,skin,16,.84*r,false,3)
  g.drum(x,t+r*.44,z,.84*r,r*.24,skin,16,.49*r,false,3)
  g.drum(x,t+r*.59,z,.49*r,r*.06,skin,16,.18*r)
  g.drum(x,t+r*.65,z,r*.18,r*.23,ironClad,12)
  g.drum(x,t+r*.76,z,r*.25,r*.07,brass,12)
  for(const f of [0,.08,.51,.94,1]) g.drum(x,y+h*f,z,r*1.066,.25,f===.51?brass:bronze,16)
  if(details) {
    g.drum(x,t-.74,z,r+1.2,.22,girder,24)
    g.drum(x,t-.88,z,r+1,.1,copper,24)
    for(let i=0;i<20;i++) {
      const a=TAU*i/20,b=TAU*(i+1)/20
      const u=Math.sin(a),v=Math.cos(a)
      const X=x+(r+1.12)*u,Z=z+(r+1.12)*v
      g.box(X,t-.1,Z,.07,1.31,.07,girder)
      g.tie(X,t+.55,Z,x+(r+1.12)*Math.sin(b),t+.55,z+(r+1.12)*Math.cos(b),.085,brass)
      if(i%2===0) g.tie(x+r*u,t,z+r*v,x+.18*r*u,t+.71*r,z+.18*r*v,.15,copper)
      if(i%2===0) g.tie(x+r*u,t,z+r*v,x+r*u,y,z+r*v,.21,girder)
      if(i%5===0) g.drum(X,t+.62,Z,.16,.27,lantern,6)
    }
  }
}

export function derrick(g,x,y,z,yaw,scale) {
  g.at(x,y,z,yaw,()=>{
    const l=22*scale,h=16*scale
    g.drum(0,.6,0,4,1.2,girder,12)
    g.drum(0,1.4,0,3.6,.6,brass,12)
    for(let i=0;i<4;i++) g.at(0,0,0,i*PI*.5,()=>{
      g.tie(-2.37,1.6,2.37,-1.01,h,1.01,.54,girder)
      for(let k=0;k<4;k++) {
        const r=2.37-k*.34,a=1.6+k*(h-1.6)/4,b=a+(h-1.6)/4
        g.tie(-r,a,r,r-.34,b,r-.34,.19,bronze)
        g.tie(-r,a,r,r,a,r,.16,girder)
      }
    })
    g.box(0,h,0,6.4,.63,5.8,steel)
    g.box(-1.43,h+1.68,0,3.12,2.9,3.7,belfry)
    g.box(-1.43,h+3.37,0,3.71,.41,4.2,bronze)
    g.at(0,h+3.74,0,0,()=>{
      ironwork(g,l*.34,0,0,l,1.5,2.3,Math.round(l/2.7))
      g.box(-l*.12,-1.5,0,l*.18,2.9,2.61,mahogany)
      g.box(-l*.12,-1.61,0,l*.19,.28,2.71,brass)
      for(let side of [-1,1]){
        g.tie(l*.79,.83,side,0,5.9,side,.086,ink)
        g.tie(-l*.16,.83,side,0,5.9,side,.11,ink)
        g.tie(0,5.9,side,-.7,.71,side,.23,girder)
        g.tie(0,5.9,side,1.32,.71,side,.23,girder)
      }
      g.box(0,6.14,0,.32,.43,.32,red)
      g.box(l*.84,.81,0,.29,.35,.36,lantern)
      g.box(l*.8,-.31*h,0,.086,.62*h,.086,ink)
      g.box(l*.8,-.62*h,0,.51,.82,.72,bronze)
      g.box(l*.8,-.66*h,0,.21,.48,.21,brass)
    },0,.146)
  })
}

export function flywheel(g,r) {
  // Cast steel rim, split counterweight, radial spokes, toothed outer race.
  const n=30
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    g.at(r*Math.sin(a),r*Math.cos(a),0,0,()=>{
      g.box(0,0,0,r*.226,r*.154,r*.18,bronze)
      g.box(0,.093*r,0,r*.104,r*.102,.162*r,steel)
      g.box(0,0,.09*r,.222*r,.087*r,.03*r,brass)
      if(i%3===0) {
        g.box(0,-r*.5,0,r*.101,r*.88,.152*r,girder)
        g.box(0,-r*.5,r*.079,r*.045,r*.88,.044*r,copper)
        g.box(0,0,r*.116,.05*r,.05*r,.031*r,ink)
      }
      if(i>12&&i<18)g.box(0,-r*.163,0,.19*r,.22*r,.17*r,bronze)
    },0,-a)
  }
  g.at(0,0,0,0,()=>{
    g.drum(0,0,0,r*.22,r*.34,tank,16)
    g.drum(0,r*.19,0,r*.17,r*.08,girder,16)
    g.drum(0,r*.23,0,r*.105,r*.07,brass,12)
  },PI*.5)
}

// The imperial observatory. Copper ribs follow a hemisphere profile;
// a high, open lantern and weathervane break the dome's silhouette.
export function observatory(g,x,y,z,r) {
  g.at(x,y,z,0,()=>{
    g.drum(0,0,0,1.06*r,.21*r,stone,20)
    g.drum(0,.43*r,0,r,.69*r,belfry,24,r,false,4)
    g.drum(0,.74*r,0,r*1.06,.11*r,bronze,24)
    g.drum(0,.81*r,0,r*1.085,.045*r,brass,24)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      const X=Math.sin(a)*r,Z=Math.cos(a)*r
      g.at(X,0,Z,a,()=>{
        g.box(0,.39*r,0,r*.096,r*.74,r*.119,stone)
        g.box(0,.65*r,0,r*.14,r*.08,r*.16,brass)
        g.box(0,.875*r,0,r*.074,r*.12,r*.079,copper)
      })
    }
    const origin=r*.83
    for(let j=0;j<6;j++){
      const a=j*PI/14,b=a+PI/14
      const y=origin+r*Math.sin(a),Y=origin+r*Math.sin(b)
      const u=r*Math.cos(a),v=r*Math.cos(b)
      g.drum(0,(Y+y)*.5,0,u,Y-y,patina,24,v,false,4)
      for(let i=0;i<12;i++){
        const sx=Math.sin(i*PI/6),sz=Math.cos(i*PI/6)
        g.tie(sx*u,y,sz*u,sx*v,Y,sz*v,r*.031,brass)
      }
    }
    crown(g,0,r*1.78,0,r*.29,r*1.27)
    g.drum(0,r*3.1,0,r*.035,r*.12,lantern,6)
    g.box(0,r*3,0,r*.46,r*.024,r*.023,bronze)
  })
}

export function steelSpire(g,x,y,z,h) {
  g.box(x,y,z,10,.94,9,ironClad)
  for(let face=0;face<4;face++)g.at(x,y,z,face*.5*PI,()=>{
    for(let j=0;j<5;j++){
      const a=j/5,b=(j+1)/5
      const u=4.9-4*a,v=4.9-4*b
      g.tie(-u,a*h,u,-v,b*h,v,.64,girder)
      g.tie(-u,a*h,u,v,b*h,v,.24,steel)
      g.tie(u,a*h,u,-v,b*h,v,.24,girder)
      g.box(0,a*h,u,u*2,.55,.55,bronze)
    }
    g.tie(4.78,0,4.78,3.25,h*.4,3.25,.97,steel)
  })
  g.drum(x,y+h*.59,z,4.6,.37,brass,10)
  g.drum(x,y+h*.61,z,3.77,1.47,mahogany,10,3.11)
  g.drum(x,y+h*.63,z,3.81,.19,hot,10)
  g.drum(x,y+h,z,2.2,.87,copper,10)
  g.drum(x,y+h+2.6,z,1.47,4.9,belfry,8)
  g.drum(x,y+h+7.6,z,1.93,5.5,ironClad,8,.18)
  g.drum(x,y+h+10.5,z,.32,.85,red,8)
}


// The three live hands are separate castings. Wide spacers between the
// concentric spindles avoid depth fighting at the far end of the avenue.
export function makeClockwork(g,mat,root) {
  const masters=[]
  const scarlet=paint(0xbd2714,IRON,.22)
  const dark=paint(0x170f0c,IRON,.13)
  for(let k=0;k<3;k++){
    const L=[3.88,5.11,5.63][k], width=[.29,.205,.128][k]
    const color=k===2?scarlet:dark
    g.box(0,L*.37,0,width,L*1.19,.097,color)
    if(k<2){
      const r=width*1.62
      g.at(0,L*.59,0,0,()=>{
        g.drum(0,0,0,r,.13,color,16)
        g.drum(0,.094,0,r*.47,.068,brass,12)
      },PI/2)
      g.taper(0,L*.865,0,width*2.12,L*.27,.143,.056,.11,color)
      g.taper(0,-L*.24,0,.056,L*.14,.11,width*2.12,.14,color)
    } else {
      g.at(0,-.87,0,0,()=>g.drum(0,0,0,.30,.15,scarlet,12),PI/2)
    }
    masters.push(g.build(mat,'Escapement'))
  }
  const dials=[]
  for(const [x,y,z,base] of [[37.5,20.5,-73,-.39],[-37.5,25,-329,.39]]) {
    for(let i=0;i<4;i++){
      const a=base+i*PI*.5,s=Math.sin(a),c=Math.cos(a)
      const group=new T.Group()
      group.rotation.y=a
      group.position.set(x+8.67*s,y,z+8.67*c)
      root.add(group)
      for(let k=0;k<3;k++){
        const hand=masters[k].clone()
        hand.position.z=.23*k
        group.add(hand)
      }
      dials.push({group,s,c})
    }
  }
  return (x,z,time)=>{
    const second=Math.floor(time),dt=time-second
    const tick=second+1-Math.cos(dt*19)*Math.exp(-dt*14)
    for(const {group,s,c} of dials) {
      const p=group.position
      group.visible=Math.abs(z-p.z)<149&&(x-p.x)*s+(z-p.z)*c>-5
      if(group.visible) {
        group.children[0].rotation.z=.955-TAU*time/43200
        group.children[1].rotation.z=-1.005-TAU*time/3600
        group.children[2].rotation.z=-TAU*(tick+34)/60
      }
    }
  }
}

// Two short trains share the same casting. Each turns around out of sight in
// one of the enclosed engine sheds at the ends of the elevated branch.
export function express(g,mat,root) {
  const enamel=paint(0x842821,IRON,.46)
  for(let i=0;i<4;i++)g.at(0,0,-i*15,0,()=>{
    g.box(0,.86,0,3.78,.44,14.6,ink)
    g.box(0,1.17,0,3.88,.22,14.9,brass)
    for(let side of [-1,1]){
      for(let p of [-5.45,-3.62,3.62,5.45]) g.at(side*1.42,.63,p,0,()=>{
        g.drum(0,0,0,.72,.66,girder,10)
        g.drum(0,side*.36,0,.51,.16,bronze,10)
        g.drum(0,side*.48,0,.23,.15,brass,10)
      },0,-PI/2)
    }
    if(i===0){
      g.at(0,2.67,1.63,0,()=>{
        g.drum(0,0,0,1.54,10.83,ironClad,16,1.54,true,2,3)
        for(let k=-2;k<=3;k++)g.drum(0,k*1.74,0,1.61,.19,copper,16)
        g.drum(0,5.49,0,1.23,.31,brass,16)
        g.drum(0,5.72,0,.93,.28,girder,16)
        g.drum(0,5.92,0,.42,.22,lantern,12)
      },PI/2)
      g.drum(0,4.61,5.21,.47,1.51,bronze,10,.86)
      g.drum(0,5.4,5.21,.97,.27,brass,10)
      g.drum(0,4.06,.54,.91,1.2,copper,10,.72)
      g.box(0,2.88,-5,3.7,3.22,4.55,enamel)
      g.box(0,4.66,-5,4,.41,4.93,ink)
      for(let side of [-1,1]){
        g.box(side*1.87,3.65,-5,.13,1.09,3.77,lantern)
        g.box(side*1.95,3.65,-5,.09,1.22,.18,ink)
        g.box(side*1.8,1.72,1.7,.13,.21,10.16,hot)
      }
    }else{
      g.box(0,2.62,0,3.84,3.27,14.51,enamel)
      g.taper(0,4.47,0,4.12,.74,14.88,2.91,14.26,ironClad)
      for(let side of [-1,1]) {
        for(let k=-3;k<=3;k++) {
          g.box(side*1.93,3.12,k*1.97,.15,1.33,1.5,brass)
          g.box(side*2.05,3.12,k*1.97,.13,1.13,1.34,lantern)
          g.box(side*2.13,3.12,k*1.97,.08,1.11,.08,ink)
        }
        g.box(side*1.97,1.77,0,.19,.16,14.51,brass)
        if(i===3)g.box(side*1.52,1.55,-7.32,.43,.5,.28,red)
      }
    }
  })
  const train=g.build(mat,'Lower Meridian Express')
  const west=train.clone()
  train.rotation.y=PI
  root.add(train,west)
  return (s,t)=>{
    const a=949+((t*35+56)%450),b=1355-((t*39+128)%450)
    train.position.set(29.25,20.72,-a)
    west.position.set(-29.25,20.72,-b)
    train.visible=Math.abs(s-a+23)<185
    west.visible=Math.abs(s-b-23)<185
  }
}
