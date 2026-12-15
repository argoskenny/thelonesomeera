import * as T from 'three'
const V=T.Vector3,{sin,cos,PI,random}=Math
const between=(a,b)=>a+(b-a)*random(),pal=[0x27eaff,0xff6b16]
const white=0xffdd9b
const anchor=n=>n.getWorldPosition(new V())
const plane=new T.PlaneGeometry(1,1)
function noiseSheet(smoke){
 const dim=256,buffer=new Uint8Array(dim*dim*4),rand=Array.from({length:dim*dim},()=>random())
 const at=(x,y)=>rand[(x&255)+256*(y&255)]
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j
  return ((1-f)*at(i,j)+f*at(i+1,j))*(1-g)+g*((1-f)*at(i,j+1)+f*at(i+1,j+1))
 }
 for(let i=0;i<dim*dim;i++){
  const u=(i%dim)/128-1,v=Math.floor(i/dim)/128-1,r=Math.hypot(u,v)
  let n=0
  if(smoke)for(let k=1;k<96;k*=2)n+=noise(3*u*k,3*v*k)*.52/k
  const light=smoke?.41+.49*n-.17*v:1
  buffer[i*4]=buffer[i*4+1]=buffer[i*4+2]=255*Math.min(1,light)
  buffer[i*4+3]=255*Math.min(1,Math.max(0,smoke?(1-r*r)*Math.max(0,2.48*n-.51):Math.pow(Math.max(0,1-r),2)))
 }
 const map=new T.DataTexture(buffer,dim,dim);map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=map.needsUpdate=true
 return map
}
function makeTrail(scene){
 const N=14,g=new T.BufferGeometry(),points=new Float32Array(6*N),colors=[],indices=[]
 for(let i=0;i<N;i++){
  const k=(1-i/N)**1.7
  colors.push(.18*k,1.4*k,2*k,.64*k,3*k,4*k)
  if(i)indices.push(i*2-2,i*2-1,i*2,i*2-1,i*2,i*2+1)
 }
 g.setIndex(indices);g.setAttribute('position',new T.BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 o.frustumCulled=false;scene.add(o)
 let timer=0
 return (dt,r,a)=>{
  const on=a.kit[a.action]?.damage&&a.action!=='special2'&&a.phase>.24&&a.phase<.71
  if(on||timer>0){
   const one=anchor(r.handR),two=anchor(r.tip)
   if(!timer)for(let i=0;i<N;i++){one.toArray(points,i*6);two.toArray(points,i*6+3)}
   else {points.copyWithin(6,0);one.toArray(points,0);two.toArray(points,3)}
   g.attributes.position.needsUpdate=true
   timer=on?.16:Math.max(0,timer-dt);o.material.opacity=.31*timer/.16
  }
  o.visible=timer>0
 }
}
export function effects(scene,rigs,city){
 const trail=makeTrail(scene),cloud=noiseSheet(true),disc=noiseSheet(false)
 const smoke=[],objects=[],up=new V(0,1,0),mat=new T.Object3D(),scratch=new T.Color()
 const shadows=rigs.map(()=>[0,1,2].map((_,j)=>{
   const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map:disc,color:0x01040a,transparent:true,depthWrite:false}))
   mesh.rotation.x=-PI/2;mesh.renderOrder=1;scene.add(mesh);return mesh
 }))
 const flare=new T.PointLight(0xff7632,0,15,1.6);scene.add(flare)
 const flash=rigs.map(()=>{const p=new T.PointLight(0xff8536,0,10,1.5);scene.add(p);return p})
 function puff(p,size,dur,tint,alpha=.6,v=new V(between(-1,1),between(.3,2),between(-1,1)),glow=false){
   let s=smoke.find(m=>!m.visible)
   if(!s){
    if(smoke.length>=130)return
    s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));scene.add(s);smoke.push(s)
   }
   s.visible=true;s.position.copy(p);s.material.color.set(tint);s.material.map=glow?disc:cloud
   s.material.rotation=random()*PI*2;s.material.blending=glow?T.AdditiveBlending:T.NormalBlending
   s.material.opacity=0;s.userData={size,age:0,dur,alpha,v,glow,roll:between(-1,1)}
 }
 const bits=[],cap=780
 const sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),cap)
 sparks.frustumCulled=false;sparks.count=0;scene.add(sparks)
 function spray(p,n,power=1,tint=white){
  for(let j=0;j<n&&bits.length<cap;j++){
   const rock=j%6===0,size=rock?between(.03,.18):between(.008,.032),v=new V(between(-1,1),between(-.4,1.1),between(-1,1)).multiplyScalar(between(2,11)*power**.44)
   bits.push({p:p.clone(),v,l:between(.26,1.15),size,color:rock?0x383132:j%3?tint:0xff640e,rock,angle:random()*9})
  }
 }
 function pulse(p,col,scale=1){
   flare.color.set(col);flare.position.copy(p);flare.intensity=52*scale
   puff(p,4*scale,.25,col,2,new V(),true);puff(p,1.6*scale,.16,0xfff0db,5,new V(),true)
 }
 function ring(p,col,w,dur,vertical=false){
  const o=new T.Mesh(new T.RingGeometry(.96,1,120),new T.MeshBasicMaterial({transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending,color:col,side:T.DoubleSide}))
  o.position.copy(p);if(!vertical)o.rotation.x=-PI/2;else o.rotation.y=PI/3
  o.position.y+=.09;scene.add(o)
  objects.push({o,dur,age:0,update:t=>{o.scale.setScalar(.24+w*(1-(1-t)**2));o.material.opacity=1.8*(1-t)**2}})
 }
 function beam(start,finish,ult){
  const vector=finish.clone().sub(start),center=finish.clone().lerp(start,.5)
  for(let j=0;j<3;j++){
   const o=new T.Mesh(new T.CylinderGeometry(1,1,vector.length(),16),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:j?0x19ddff:0xe5ffff}))
   o.position.copy(center);o.quaternion.setFromUnitVectors(up,vector.normalize());scene.add(o)
   objects.push({o,dur:ult?.57:.32,age:0,update:t=>{
    o.scale.x=o.scale.z=(ult?.42:.16)*[.75,1.55,3.75][j]*(1-t*t)*(.85+random()*.25)
    o.material.opacity=[3,1.5,.32][j]*(1-t)
   }})
  }
 }
 function burst(p,power=1,hot=false){
  for(let i=0;i<6*power;i++){
    const a=i*2.4,v=new V(sin(a),0,cos(a)).multiplyScalar(between(1.2,4.8)*power**.47)
    const l=p.clone().addScaledVector(v,.13);v.y=between(.3,1.4)
    puff(l,between(1.1,2.64)*Math.sqrt(power),between(.55,1.8),hot&&i%4===0?0xf58737:0x9c8980,.72,v)
  }
  spray(p,23*power,power)
 }
 function fire(e,actors){
  const a=actors[e.i],r=rigs[e.i],b=actors[e.j],color=pal[e.i],k=e.action
  const floor=new V(a.x,.11,a.z),end=new V(a.x+a.fx*3,.16,a.z+a.fz*3)
  if(e.type==='step'||e.type==='dodge'){
    const p=anchor(Math.cos(a.walk)>0?r.footR:r.footL);p.y=.085
    if(e.type==='dodge')burst(p,1)
    else for(let j=0;j<4;j++)puff(p,between(1.4,2.8),.88,0xae9788,.46)
  }
  if(e.type==='strike'){
   if(!a.id&&a.kit[k]?.beam){
    const from=anchor(k==='ult'?r.core:r.handL)
    const target=new V(b.x,b.y+5.53,b.z)
    if(a.fx*(b.x-a.x)+a.fz*(b.z-a.z)<Math.hypot(b.x-a.x,b.z-a.z)*.973||b.inv>0)target.set(a.x+a.fx*27,5,a.z+a.fz*27)
    beam(from,target,k==='ult');pulse(from,color,k==='ult'?2:1.28);ring(from,color,3,.42,true)
   }else if(a.id&&(k==='special2'||k==='ult'||k==='special3'&&e.n===1)){
    const s=k==='ult'?3:2
    pulse(end,0xff7624,s);ring(end,0xffaf5c,s*5,.76);burst(end,s,true)
    if(s===3)for(let j=0;j<9;j++){
     const loc=end.clone().add(new V(between(-7,7),0,between(-4,4)))
     puff(loc,7,1.4,0xff4a06,1.6,new V(0,4,0),true);spray(loc,34,1.6)
    }
    city.impact(end.x,end.z,s)
   }else if(!a.id&&k==='special3')ring(new V(a.x,4+.65*e.n,a.z),color,6.1,.34)
  }
  if(e.type==='impact'||e.type==='parry'||e.type==='grab'){
   const power=e.power||1,guard=e.blocked||e.type==='parry',tint=guard?0x86ddff:0xff7c23
   const p=new V(b.x-a.fx*1.22,b.y+(a.id&&['special2','ult','special3'].includes(k)?1.1:5.8),b.z-a.fz*1.22+.64)
   pulse(p,tint,guard?1:power*1.13);spray(p,guard?41:76*power,power,guard?0x42caff:white)
   ring(p,tint,guard?2.75:power*2.62,.36,true)
   if(!guard){
    const l=new V(b.x,.14,b.z)
    if(power>1)burst(l,power)
    city.impact(b.x,b.z,power)
    for(let j=0;j<power*3;j++)puff(p,2,.84,0x453b39,.65)
   }
  }
  if(e.type==='attack'&&(k==='special1'||k==='ult'))burst(floor,1)
  if(e.type==='attack'&&k==='ult'){
   const c=anchor(r.core)
   for(let i=0;i<4;i++){
    const o=new T.Mesh(new T.TorusGeometry(1,.008,5,86,PI*1.57),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
    scene.add(o)
    objects.push({o,age:0,dur:a.kit.ult.duration*.45,update:t=>{
     const pos=anchor(r.core)
     o.position.copy(pos)
     o.rotation.set(i*2.07+t*3.2,i*1.7-t*2.31,t*6.3+i*2.65)
     o.scale.setScalar((2.5+i*.75)*(1-t*t)+.23)
     o.material.opacity=1.72*Math.sin(PI*t)
    }})
   }
   for(let j=0;j<35;j++){
     const v=new V(between(-6,6),between(-5,5),between(-5,5))
     const seconds=between(.61,1.14)
     puff(c.clone().add(v),between(.26,.88),seconds,color,2.15,v.multiplyScalar(-1/seconds),true)
   }
  }
 }
 const ambient=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),180)
 ambient.frustumCulled=false;scene.add(ambient)
 const motes=Array.from({length:180},()=>[between(-13,13),random(),between(-4,6),between(.18,.67),between(.004,.019)])
 function update(dt,time,actors,menu){
  flare.intensity*=Math.exp(-dt*13)
  for(const a of actors){
    const r=rigs[a.id],fx=flash[a.id],f=a.transform
    shadows[a.id].forEach((o,i)=>{
     if(i){
       o.position.copy(anchor(i===1?r.footL:r.footR))
       o.material.opacity=f>.65?Math.max(0,1-o.position.y)*.94:0;o.scale.set(4.6,4.6,1)
     }else{
       o.position.set(a.x,0,a.z)
       const w=(a.id?18:7)*(1-f)+11*f;o.scale.set(w,w*.83,1);o.material.opacity=.78
     }
     o.position.y=.068
    })
    const special=a.action==='ult',active=special||a.action.startsWith('special')
    fx.color.set(pal[a.id]);fx.intensity=active?Math.max(0,sin(a.phase*6.1))*(special?23:6):0
    if(active){
      const p=anchor(a.id?r.handL:a.action==='special2'?r.handL:special?r.core:r.tip)
      fx.position.copy(p)
      if(a.phase<.45&&random()<dt*35){
       const v=new V(between(-3,3),between(-3,3),between(-3,3))
       puff(p.clone().add(v),between(.42,1.6),.27,pal[a.id],1.6,v.multiplyScalar(-3.76),true)
      }
    }
    if(a.hp<a.kit.hp*.35&&random()<dt*8&&f===1){
      const p=anchor(r.core);p.x+=a.id?-1:1;p.z+=.46
      puff(p,1.8,1.43,0x272229,.65);if(random()<.25)spray(p,9,.5)
    }
    if(!a.id)trail(dt,r,a)
  }
  for(let i=0;i<motes.length;i++){
    const [x,y,z,s,w]=motes[i]
    mat.position.set(x+sin(s*time)*1.75,((time*s*.103+y)%1)*(menu?12:8),z)
    mat.rotation.set(0,.4,-.58+sin(x+time)*.3)
    mat.scale.set(w,w*(2+s*6),w);mat.updateMatrix();ambient.setMatrixAt(i,mat.matrix)
    ambient.setColorAt(i,scratch.set(0xff520b).multiplyScalar((menu?3.9:1.3)*(1.1+sin(i+time*3))))
  }
  ambient.instanceMatrix.needsUpdate=ambient.instanceColor.needsUpdate=true
  if(random()<dt*5)puff(new V(between(-17,17),between(.4,2.5),between(-6,-3)),between(6,13),5.1,random()<.7?0x687484:0xdeb692,.26,new V(-1,.51,0))
  if(menu&&random()<dt*5)puff(new V(between(-9,11),1.26,between(2,4)),between(3,7),3.5,random()<.4?0xff954f:0x585863,.46)
  for(const s of smoke)if(s.visible){
   const m=s.userData,t=(m.age+=dt)/m.dur
   if(t>=1){s.visible=false;continue}
   s.position.addScaledVector(m.v,dt)
   s.scale.setScalar(m.size*(m.glow?1+t:.65+1.36*t))
   s.material.opacity=m.alpha*(1-t)**(m.glow?1.6:.84)*Math.min(1,t*(m.glow?36:9));s.material.rotation+=m.roll*dt
  }
  for(let i=bits.length-1;i>=0;i--){
   const h=bits[i];h.l-=dt;h.v.y-=dt*14;h.p.addScaledVector(h.v,dt)
   if(h.p.y<.07){h.p.y=.07;h.v.y*=-.42;h.v.multiplyScalar(.82)}
   if(h.l<0){bits.splice(i,1);continue}
  }
  sparks.count=bits.length
  for(let i=0;i<bits.length;i++){
   const h=bits[i]
   mat.position.copy(h.p)
   if(h.rock)mat.rotation.set(h.angle,h.l*12,h.l*7)
   else mat.quaternion.setFromUnitVectors(up,h.v.clone().normalize())
   mat.scale.set(h.size,h.rock?h.size*.67:h.size*(3+h.v.length()),h.size*.8)
   mat.updateMatrix();sparks.setMatrixAt(i,mat.matrix)
   sparks.setColorAt(i,scratch.set(h.color).multiplyScalar(h.rock?.62:Math.min(6,h.l*13)))
  }
  if(bits.length){sparks.instanceMatrix.needsUpdate=sparks.instanceColor.needsUpdate=true}
  for(let i=objects.length-1;i>=0;i--){
   const ob=objects[i],t=(ob.age+=dt)/ob.dur
   if(t>=1){scene.remove(ob.o);ob.o.geometry.dispose();ob.o.material.dispose();objects.splice(i,1)}
   else ob.update(t)
  }
 }
 function clear(){
  bits.length=0;for(const s of smoke)s.visible=false
  for(const ob of objects)ob.age=ob.dur
  flare.intensity=0
 }
 return {update,fire,clear,lock(a,k){
    const pos=new V(a.x,.2,a.z)
    if(k===3){ring(pos,pal[a.id],8,.8);burst(pos,2)}
    else {pos.y=k===0?.25:(a.id?3:7);spray(pos,58,1.4);pulse(pos,pal[a.id],1.25)}
 }}
}
