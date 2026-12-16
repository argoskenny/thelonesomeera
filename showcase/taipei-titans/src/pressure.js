// Local-scale fog, spray and hot air. Each fragment uses a warped density
// field and an oblique optical-depth sample toward the afternoon sky.
import * as T from 'three'
const {sin,random,min,max,exp}=Math
const range=(a,b)=>a+(b-a)*random()
const sat=x=>max(0,min(1,x))

function turbulence(){
 const dim=256,field=new Float32Array(dim*dim)
 const bytes=new Uint8Array(field.length*4)
 let seed=911
 const n=Float32Array.from(field,()=>((seed=Math.imul(seed,16807)>>>0)/4294967296))
 const at=(x,y)=>n[(x&255)+256*(y&255)]
 const ease=t=>t*t*(3-2*t)
 function noise(x,y){
   const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j)
   return ((1-u)*at(i,j)+u*at(i+1,j))*(1-v)+((1-u)*at(i,j+1)+u*at(i+1,j+1))*v
 }
 for(let i=0;i<field.length;i++){
   const x=(i%dim)/128-1,y=Math.floor(i/dim)/128-1
   let u=x*3.64+1.27*(noise(2*x,2*y)-.5),v=y*3.64+1.27*(noise(2*x+13,2*y)-.5),f=0
   for(let s=.51;s>.006;s*=.56){
     f+=s*(noise(u,v)-.5)
     const a=v*1.279+u*1.624
     v=v*1.624-u*1.279;u=a
   }
   const edge=1-x*x-y*y
   field[i]=sat((edge-.36)*1.2+f*1.94)*sat(edge*4)
   bytes[4*i+2]=255*sat(noise(x*4,y*4)*.68+noise(u*.08,v*.08)*.32)
   bytes[4*i+3]=255*sat(noise(x*5+17,y*3))
 }
 const sample=(x,y)=>x<0||y>=dim?0:field[y*dim+x]
 for(let i=0;i<field.length;i++){
   const x=i%dim,y=Math.floor(i/dim)
   const occlusion=sample(x-4,y+5)*.47+sample(x-11,y+12)*.32+sample(x-24,y+32)*.21
   bytes[4*i]=field[i]*255
   bytes[4*i+1]=sat(.72-.61*occlusion+.6*(field[i]-sample(x-2,y+2)))*255
 }
 const tex=new T.DataTexture(bytes,dim,dim)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=tex.needsUpdate=true
 return tex
}

// One instanced draw for all camera-facing particles, sorted by depth.
// Premultiplied alpha lets embers and dust share the same layer.
export function vapor(scene){
 const capacity=248
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry()
 g.index=quad.index;g.setAttribute('position',quad.attributes.position)
 function attr(key,n){
   const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n)
   a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a
 }
 const at=attr('centre',3),shape=attr('form',4),tint=attr('tint',4),motion=attr('motion',2)
 const material=new T.ShaderMaterial({
  uniforms:{field:{value:turbulence()}},
  transparent:true,depthWrite:false,premultipliedAlpha:true,
  vertexShader:`
   attribute vec3 centre;
   attribute vec4 form,tint;
   attribute vec2 motion;
   varying vec2 v;
   varying vec4 light;
   varying vec4 params;
   void main(){
     vec4 p=viewMatrix*vec4(centre,1.);
     vec2 d=position.xy*form.xy;
     p.xy+=d;
     gl_Position=projectionMatrix*p;
     v=position.xy;
     light=tint;
     params=vec4(form.z,motion.x,form.w,centre.y+d.y*viewMatrix[1][1]);
   }`,
  fragmentShader:`
   uniform sampler2D field;
   varying vec2 v;
   varying vec4 light,params;
   void main(){
     float d=dot(v,v)*4.;
     if(d>=1.) discard;
     float a=params.x,t=params.y;
     vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*v+.5;
     vec4 mask=texture2D(field,p);
     float alpha=light.a;
     vec3 color=light.rgb;
     if(params.z>.5){
       // Flash in airborne grit. The core is small, with a soft scattering halo.
       alpha*=exp(-d*6.)*(1.-d)*(.7+.6*mask.b);
       gl_FragColor=vec4(color*alpha,0.);
     }else{
       vec2 offset=(mask.ba-.5)*(.18*t);
       vec2 detail=texture2D(field,p+offset).rg;
       float cloud=max(0.,mix(mask.r,detail.x,.68)-.35*t);
       float scatter=mix(mask.g,detail.y,.64);
       float sky=smoothstep(-.41,.32,v.y-.37*v.x);
       color*=.35+scatter*(.44+1.25*sky)+.37*sky;
       alpha*=cloud*smoothstep(-.16,.05,params.w)*smoothstep(0.,.22,1.-d);
       gl_FragColor=vec4(color*alpha,alpha);
     }
   }`
 })
 const mesh=new T.Mesh(g,material)
 mesh.name='懸浮塵霧與熱浪';mesh.frustumCulled=false;mesh.renderOrder=3
 g.instanceCount=0;scene.add(mesh)
 const active=[],pool=[]
 for(let i=0;i<capacity;i++)pool.push({p:new T.Vector3(),v:new T.Vector3(),color:new T.Color()})
 function puff(p,width,dur,color,alpha,v,stretch=1,delay=0,glow=false,drag=1.93){
   const item=pool.pop()
   if(!item)return
   item.p.copy(p);item.v.copy(v);item.color.set(color)
   Object.assign(item,{width,dur,age:-delay,alpha,stretch,glow,drag,angle:random()*6.28,roll:range(-.76,.76)})
   active.push(item)
 }
 function update(dt){
   for(let i=active.length-1;i>=0;i--){
     const m=active[i]
     m.age+=dt
     if(m.age>=m.dur){pool.push(m);active.splice(i,1);continue}
     if(m.age<=0)continue
     const h=min(dt,m.age)
     m.p.addScaledVector(m.v,h)
     m.v.multiplyScalar(exp(-m.drag*h))
     if(!m.glow){m.v.y+=.54*h;m.v.x-=.52*h}
   }
   // The combat camera orbits a short arc on the positive Z side.
   active.sort((a,b)=>a.p.z-b.p.z)
   let n=0
   for(const m of active){
     if(m.age<=0)continue
     const t=m.age/m.dur,k=m.width*(.54+.93*(1-exp(-2.6*t)))
     at.setXYZ(n,m.p.x,m.p.y,m.p.z)
     shape.setXYZW(n,k,k*m.stretch,m.angle+m.roll*t,+m.glow)
     tint.setXYZW(n,m.color.r,m.color.g,m.color.b,m.alpha*(1-t)**(m.glow?1.67:.82)*min(1,t*(m.glow?25:13)))
     motion.setXY(n,t,0);n++
   }
   g.instanceCount=n;mesh.visible=n>0
   if(n)at.needsUpdate=shape.needsUpdate=tint.needsUpdate=motion.needsUpdate=true
 }
 function reset(){pool.push(...active);active.length=g.instanceCount=0}
 return {puff,update,reset}
}

export function ejecta(scene){
 const limits={grain:1300,stone:280}
 const objects=new T.Object3D(),tint=new T.Color(),up=new T.Vector3(0,1,0),direction=new T.Vector3()
 const batch=(g,mat,limit)=>{
   const o=new T.InstancedMesh(g,mat,limit)
   o.frustumCulled=false;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.setColorAt(0,tint);o.renderOrder=2;scene.add(o)
   return o
 }
 const chips=batch(new T.DodecahedronGeometry(.61),new T.MeshStandardMaterial({roughness:.78,metalness:.26,flatShading:true}),limits.stone)
 chips.name='剝落裝甲與柏油';chips.receiveShadow=true
 const jets=batch(new T.OctahedronGeometry(.66),new T.MeshBasicMaterial(),limits.grain)
 jets.name='水珠與金屬火花'
 const spare=[],active=[]
 for(let i=0;i<limits.grain+limits.stone;i++)spare.push({p:new T.Vector3(),v:new T.Vector3()})
 // mode 0 is a spark, 1 a water drop and 2 a fragment
 function spawn(x,y,z,vx,vy,vz,size,color,mode,life,delay=0){
   const item=spare.pop()
   if(!item)return
   item.p.set(x,y,z);item.v.set(vx,vy,vz)
   Object.assign(item,{size,color,mode,life,age:-delay,spin:range(-9,9),angle:random()*6.28})
   active.push(item)
 }
 function update(dt){
   jets.count=chips.count=0
   for(let i=active.length-1;i>=0;i--){
     const b=active[i],{mode,p,v,life,size}=b
     b.age+=dt
     if(b.age>=life){spare.push(b);active.splice(i,1);continue}
     if(b.age<=0)continue
     const h=min(dt,b.age),t=b.age/life,rock=mode===2,drop=mode===1
     const floor=.058+(rock?.21*size:0)
     v.multiplyScalar(exp(-h*(rock?.49:drop?2.4:1.28)))
     v.y-=h*(rock?12.5:drop?16.7:10.7)
     p.addScaledVector(v,h)
     if(p.y<floor){
       if(drop){spare.push(b);active.splice(i,1);continue}
       p.y=floor;v.y=Math.abs(v.y)*.32;v.x*=.72;v.z*=.72;b.spin*=.45
     }
     const dst=rock?chips:jets
     if(dst.count>=dst.instanceMatrix.count){spare.push(b);active.splice(i,1);continue}
     objects.position.copy(p)
     tint.set(b.color)
     if(rock){
       b.angle+=b.spin*h
       objects.rotation.set(b.angle,b.angle*1.63,b.angle*.74)
       objects.scale.set(size,size*.54,size*1.26)

       objects.position.y-=size*max(0,1-(1-t)*6)
     }else{
       const speed=v.length()
       objects.quaternion.setFromUnitVectors(up,direction.copy(v).normalize())
       const radius=size*min(1,(1-t)*5)
       objects.scale.set(radius,max(radius,speed*(drop?.013:.02)),radius)
       if(!drop){
         const heat=1-t
         tint.g*=heat;tint.b*=heat*heat
         tint.multiplyScalar(7.1*heat**1.35)
       }else tint.multiplyScalar(.66+1.46*Math.abs(sin(b.angle+16*t)))
     }
     objects.updateMatrix()
     dst.setMatrixAt(dst.count,objects.matrix)
     dst.setColorAt(dst.count++,tint)
   }
   for(const m of [chips,jets]){
     m.visible=m.count>0
     if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
   }
 }
 function reset(){spare.push(...active);active.length=chips.count=jets.count=0}
 return {spawn,update,reset}
}
