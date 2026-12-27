// Street-side camphor. Cross sections taper into the forks; each twig has
// its own curved fan of leaves, with muted inner leaves and lit tips.
// Atlas and bark credits are distributed in public/city/credits.txt.
import * as T from 'three'

const up = new T.Vector3(0,1,0)
const polar = (angle,r,y=0)=> new T.Vector3(Math.cos(angle)*r,y,Math.sin(angle)*r)

class Skin {
  pos=[]
  uv=[]
  color=[]
  indices=[]
  add(p,u,v,shade) {
    this.pos.push(p.x,p.y,p.z)
    this.uv.push(u,v)
    this.color.push(shade,shade,shade)
    return this.pos.length/3-1
  }
  stitch(i,n) {
    this.indices.push(i-n-1,i-1,i, i-n-1,i,i-n)
  }
  build() {
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    return g
  }
}

function taper(skin,points,widths,n) {
  let distance=0
  for (let row=0;row<points.length;row++) {
    const p=points[row]
    if(row>0) distance+=p.distanceTo(points[row-1])
    const tangent=points[Math.min(row+1,points.length-1)].clone().sub(points[Math.max(row-1,0)]).normalize()
    const q=new T.Quaternion().setFromUnitVectors(up,tangent)
    for(let j=0;j<=n;j++) {
      const a=j*Math.PI*2/n
      const offset=polar(a,widths[row]*(1+.071*Math.sin(7*a+row))).applyQuaternion(q)
      const i=skin.add(offset.add(p),j/n,distance*4.7,.5+.47*Math.min(1,p.y*7))
      if(row&&j) skin.stitch(i,n+1)
    }
  }
}

export function createCamphor(seed) {
  const bark=new Skin(), crown=new Skin()
  const random=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const twist=random()*Math.PI*2
  const centre=t=>polar(twist+t*6,t*.046,t)
  function spray(p,angle,span,rise) {
    const i0=random()<.42 ? 7:690
    const axis=polar(angle,span,rise)
    const side=polar(angle+Math.PI*.5,axis.length()*(.85+.42*random()))
    side.applyAxisAngle(axis.clone().normalize(),random()*1.89-.945)
    const shade=.86+.25*random()
    for(let r=0;r<=2;r++)for(let k=0;k<=2;k++) {
      const t=r*.5,u=(k-1)*.5
      const pt=p.clone().addScaledVector(axis,t).addScaledVector(side,u)
      pt.y+=side.length()*(t*(1-t)*.42-.57*u*u)
      const i=crown.add(pt,(i0+332*k)/2048,1-(8+1009*(1-t))/2048,shade*(.42+.61*t))
      if(k&&r) crown.stitch(i,3)
    }
  }
  taper(bark,[0,.059,.241,.391,.527,.687,.806].map(centre),[.033,.021,.018,.016,.012,.008,.003],9)
  for(let i=0; i<6; i++) {
    const a=twist+i*1.047
    taper(bark,[centre(.048),polar(a,.028,.013),polar(a,.066,.003)],[.008,.013,.003],5)
  }
  for(let j=0;j<12;j++) {
    const t=j/12, a=twist+j*2.4+random()*.31
    const start=centre(.214+t*.462+random()*.034)
    const length=.183-.08*t+random()*.05
    const elbow=start.clone().add(polar(a-.21,length*.4,.126))
    const tip=start.clone().add(polar(a+.12,length,.26-t*.119))
    const radius=.0116-.0065*t
    taper(bark,[start,elbow,tip],[radius,radius*.67,.0025],5)
    for(let k=0;k<3;k++) {
      const direction=a+(k-1)*.98+random()*.43
      const root=elbow.clone().lerp(tip,.28+.35*k)
      const branch=root.clone().add(polar(direction,.069,.041+random()*.041))
      taper(bark,[root,branch],[radius*.37,.001],4)
      for (let n=0;n<4;n++) {
        const ang=direction+(n-1.5)*1.45+random()*.38
        spray(branch,ang,.104+random()*.11,-.058+random()*.217)
      }
    }
  }
  for(let i=0;i<13;i++) spray(centre(.802),twist+i*2.4,.09+.085*random(),.128+random()*.102)
  const foliage=crown.build()
  const n=foliage.attributes.normal, p=foliage.attributes.position
  for(let i=0;i<n.count;i++) {
    n.setXYZ(i,p.getX(i)*1.47+n.getX(i)*.23,.75+n.getY(i)*.17,p.getZ(i)*1.47+n.getZ(i)*.23)
  }
  return {branch:bark.build(),fronds:foliage}
}
