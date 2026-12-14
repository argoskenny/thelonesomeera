import * as T from 'three'
const V=T.Vector3, up=new V(0,1,0), tau=Math.PI*2

// Each twig belongs to an actual branch in the tree. Rasterising small twigs
// with their individual leaves avoids drawing several million sub-pixel stems.
function sprays(random,pine){
  const c=document.createElement('canvas');c.width=c.height=1024
  const g=c.getContext('2d')
  function stroke(x,y,x2,y2,r,col){
    g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.lineWidth=r;g.strokeStyle=col;g.stroke()
  }
  function leaf(x,y,a,s){
    const tone=0.45+random()*.78, red=Math.floor((136+37*random())*tone)
    g.save();g.translate(x,y);g.rotate(a);g.scale(s,s)
    if(pine){
      for(let i=0;i<21;i++){
        const a=random()*2.55-1.27,l=12+random()*22
        stroke(0,0,Math.cos(a)*l,Math.sin(a)*l,1.4+random(),'rgb('+red+','+(red*1.23)+','+(red*.79)+')')
      }
    } else {
      g.scale(1,.22+random()*.8)
      g.beginPath();g.moveTo(0,0)
      g.bezierCurveTo(12,-16,29,-11,39,-1)
      g.bezierCurveTo(31,6,17,17,0,0)
      const f=g.createLinearGradient(0,-9,0,10)
      f.addColorStop(0,'rgb('+red+','+(red*1.19)+','+(red*.78)+')')
      f.addColorStop(.51,'rgb('+red+','+(red*1.28)+','+(red*.82)+')')
      f.addColorStop(.54,'rgb('+(red*.7)+','+(red*.84)+','+(red*.54)+')')
      f.addColorStop(1,'rgb('+(red*.83)+','+(red*.97)+','+(red*.61)+')')
      g.fillStyle=f;g.fill()
    }
    g.restore()
  }
  function twig(x,y,a,len,d){
    let u=x,v=y
    for(let j=1;j<=5;j++){
      const b=a+(random()-.5)*.36
      const px=u+Math.cos(b)*len/5,py=v+Math.sin(b)*len/5
      stroke(u,v,px,py,(d+.75)*(1.6-.12*j),'#584333')
      if(d>0 && j>1)twig(px,py,a+(j%2?-1:1)*(.46+random()*.6),len*(.43+.22*random()),d-1)
      if(d===0||d===1&&j>3)leaf(px,py,b+(j%2?-1:1)*(.32+random()*.98),.66+random()*.59)
      u=px;v=py
    }
  }
  for(let i=0;i<4;i++){
    g.save();g.translate(i%2*512,(i>>1)*512);g.beginPath();g.rect(2,2,508,508);g.clip()
    twig(258,510,-Math.PI/2+(random()-.5)*.15,pine?190:182,3)
    g.restore()
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,roughness:.62,vertexColors:true,alphaTest:.403,alphaToCoverage:true})
}

export function trees(ctx){
  let rng=ctx.rng(567874);const rand=()=>rng()-.5
  const green=sprays(rng,false),needles=sprays(rng,true)
  const bark=ctx.surfaces.wall('wood',0x58473b)
  const bush=ctx.rng(863)
  const cones=new Map()
  function tube(g,a,b,r,t){
    const idx=Math.max(1,Math.floor(t/r*10))
    if(!cones.has(idx))cones.set(idx,new T.CylinderGeometry(idx*.1,1,1,r>.12?11:6,1,true))
    const o=new T.Mesh(cones.get(idx),bark)
    o.position.lerpVectors(a,b,.5)
    const delta=b.clone().sub(a)
    o.scale.set(r,delta.length()+r*.54,r)
    o.quaternion.setFromUnitVectors(up,delta.normalize())
    g.add(o)
  }
  let id=0
  for(const {group,side,s,trees} of ctx.lots)for(const [x,z] of trees){
    id++
    const g=new T.Group();g.position.set(x,.0,z);group.add(g)
    const pine=(side>0&&s>7&&s<16)||id%4===1&&side<0||s>36&&s<44
    const hero=s>2&&s<12&&side<0
    const H=hero?9.3:pine?9.45+rng()*3:6.1+rng()*3.55
    const radius=hero?3.08:pine?2.17:2.54+rng()*.91
    const tex=[],pos=[],norm=[],tint=[],idx=[]
    // Local axes are independent, giving the crown genuine parallax.
    function spray(a,dir,l,dark){
      const axis=dir.clone().normalize(),rgt=new V(rand(),rand(),rand()).cross(axis).normalize()
      const normal=axis.clone().cross(rgt).normalize()
      const q=pos.length/3
      const col=new T.Color(pine?0x496747:[0x659135,0x65904a,0x7c993e,0x438046][Math.floor(rng()*4)])
      col.multiplyScalar(.78+rng()*1.32)
      const n=Math.floor(rng()*4),w=l*(pine?.81:1.05)
      for(let j=0;j<2;j++)for(const i of [-1,1]){
        const v=a.clone().addScaledVector(axis,j*l).addScaledVector(rgt,i*w*.5)
        pos.push(...v.toArray())
        norm.push(...normal.clone().addScaledVector(rgt,i*.43).addScaledVector(axis,j*.63).normalize().toArray())
        tex.push((n%2+(i+1)*.5)*.5,((n>>1)+j)*.5)
        tint.push(...col.clone().multiplyScalar(dark*(j?.98:.51)).toArray())
      }
      idx.push(q,q+2,q+1,q+1,q+2,q+3)
    }
    function shoot(p,theta,len,r,d,dy){
      const dx=len*Math.cos(theta),dz=len*Math.sin(theta)
      const b=p.clone().add(new V(dx*.45,dy*.36+rand()*.27,dz*.45))
      const end=p.clone().add(new V(dx,dy,dz))
      end.x=Math.min(4.05,Math.max(-4.05,end.x))
      tube(g,p,b,r,r*.82);tube(g,b,end,r*.82,r*.51)
      if(d){
        shoot(end,theta+rand()*.8,len*(.48+rng()*.36),r*.55,d-1,dy*.45+rand()*.56)
        shoot(b,theta+(rng()<.5?-1:1)*(.59+rng()*.93),len*.68,r*.47,d-1,.18+rand()*.75)
        if(d===1&&rng()<.62)shoot(end,theta+1.5,len*.47,r*.44,0,.12+rng()*.44)
      }
      if(!d||d===1){
        for(let i=0;i<(d?3:9);i++){
          const t=theta+rand()*3.93
          const u=new V(Math.cos(t),rand()*1.8+.32,Math.sin(t))
          const sz=(pine?.87:1.03)*(.63+.61*rng())
          spray(b.clone().lerp(end,rng()),u,sz,.33+end.y/H*.75)
        }
      }
      // Fine aerial roots hang from the old banyan beside the brick gate.
      if(hero && d>0 && end.y<6.75 && rng()<.42) {
        const len=.4+rng()*1.35
        for(let i=0;i<3;i++){
          const a=end.clone().lerp(b,.19*rng())
          tube(g,a,a.clone().add(new V(rand()*.065,-len*(1+rng()*.53),rand()*.08)),.008,.002)
        }
      }
    }
    const count=pine?21:12, bend=hero?.99:.65+rand()*.42
    let previous=new V(0,0,0),r=hero?.285:pine?.155:.205
    for(let j=1;j<=count;j++){
      const f=j/count
      const p=new V(-side*bend*(f+.24*Math.sin(f*3))+rand()*.17,H*f,Math.sin(f*5)*.24+rand()*.23)
      const next=(hero?.285:pine?.155:.205)*Math.pow(1-f,.77)+.012
      tube(g,previous,p,r,next)
      if(f>.33){
        const a=j*2.39+rand()*.5
        const len=radius*(pine?(1.35-f)*.76:Math.sin((f-.25)*3.51)*.47+.21)*(.68+.32*rng())
        const n=pine?3:hero?4:3
        for(let k=0;k<n;k++){
          const theta=a+k*tau/n+rand()*.5
          const toward=Math.cos(theta)*-side
          const span=len*(toward<-.15?.68:1)
          shoot(p,theta,span,r*(pine?.32:.53),pine?1:2,pine?.24+rand()*.49:.29+(.94-f)*2.41+rng()*.6)
        }
      }
      previous=p;r=next
    }

    const saved=rng;rng=bush; if(!pine) {
      const out=-side
      const b=new V(out*bend*.62,H*.445,.15)
      const turn=new V(out*(hero?1.76:1.32),H*.527,hero?1.45:-.59)
      const arc=new V(out*(hero?3.17:2.32),H*.575,hero?2.06:-1.23)
      const tip=arc.clone().add(new V(out*1.53,.46,.16))
      tube(g,b,turn,.125,.092);tube(g,turn,arc,.093,.061);tube(g,arc,tip,.061,.019)
      for(let i=0;i<14;i++){
        const base=(i<8?turn:arc).clone().lerp(i<8?arc:tip,bush())
        const a=bush()*tau
        const end=base.clone().add(new V(Math.sin(a)*.82,.8*bush()-.24,Math.cos(a)*.9))
        tube(g,base,end,.027,.008)
        if(hero && i%3===0)for(let j=0;j<7;j++){
          const p=base.clone().lerp(end,bush()*.24)
          tube(g,p,p.clone().add(new V(.019,-.44-bush()*1.05,bush()*.063)),.005,.001)
        }
        for(let k=0;k<7;k++){
          const a=bush()*tau
          spray(base.clone().lerp(end,.49+bush()*.5),new V(Math.cos(a),bush()-.42,Math.sin(a)),.51+.53*bush(),.69+bush()*.46)
        }
      }
    }
    rng=saved; const geo=new T.BufferGeometry()
    for(const [name,array,stride] of [['position',pos,3],['normal',norm,3],['color',tint,3],['uv',tex,2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(array,stride))
    geo.setIndex(idx)
    const leaves=new T.Mesh(geo,pine?needles:green)
    g.add(leaves)
    ctx.canopies.push([g.localToWorld(new V(-side*bend,H*.77,0)),radius*1.4])
  }
}
