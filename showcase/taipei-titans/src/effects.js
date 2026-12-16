import * as T from 'three'
import {vapor,ejecta} from './pressure.js'
const V=T.Vector3,{sin,cos,PI,random,min,max,sqrt,exp}=Math
const between=(a,b)=>a+(b-a)*random(),pal=[0x9ddaf0,0xff985b]
const anchor=n=>n.getWorldPosition(new V())
const floorPos=n=>{const p=anchor(n);p.y=.09;return p}
const plane=new T.PlaneGeometry(1,1)

function shadowFalloff(){
 const dim=128,buffer=new Uint8Array(dim*dim*4)
 for(let i=0;i<dim*dim;i++){
   const u=(i%dim)/64-1,v=Math.floor(i/dim)/64-1
   buffer[4*i]=buffer[4*i+1]=buffer[4*i+2]=255
   buffer[4*i+3]=255*max(0,1-u*u-v*v)**4.1
 }
 const map=new T.DataTexture(buffer,dim,dim)
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=map.needsUpdate=true
 return map
}

// Short, speed-dependent filaments along the trailing edge, sampled from the
// actual hand and tip. Time-based decay prevents long ribbons at low FPS.
function makeTrail(scene){
 const count=14,paths=[[.96,.043,1.21],[.938,.13,.093],[.816,.012,.34],[.711,.009,.21],[.548,.006,.15]]
 const verts=new Float32Array(count*paths.length*6),colors=new Float32Array(verts.length)
 const g=new T.BufferGeometry(),index=[]
 for(let layer=0;layer<paths.length;layer++){
   for(let i=1;i<count;i++){
     const j=(i+layer*count)*2
     index.push(j-2,j-1,j,j,j-1,j+1)
   }
 }
 g.setIndex(index)
 g.setAttribute('position',new T.BufferAttribute(verts,3))
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 mesh.frustumCulled=false;mesh.visible=false;mesh.name='天穹・刃流';scene.add(mesh)
 const points=Array.from({length:count},()=>({hand:new V(),tip:new V(),age:1,heat:0}))
 const v=new V()
 function update(dt,r,a){
   const k=a.action
   const on=a.kit[k]?.damage&&!a.kit[k].beam&&a.phase>.21&&a.phase<.702
   for(const u of points)u.age+=dt
   if(on){
     const last=points[0],next=points.pop()
     r.handR.getWorldPosition(next.hand);r.tip.getWorldPosition(next.tip)
     next.heat=min(1,max(0,(next.tip.distanceTo(last.tip)/max(.001,dt)-4)*.061))
     if(last.age>.114){
       for(const u of points){u.hand.copy(next.hand);u.tip.copy(next.tip);u.heat=0;u.age=.14}
       next.heat=0
     }
     next.age=0;points.unshift(next)
   }
   mesh.visible=points[0].age<.109
   if(!mesh.visible)return
   for(let j=0;j<paths.length;j++){
     const [r0,width,intensity]=paths[j]
     for(let i=0;i<count;i++){
       const {hand,tip,age,heat}=points[i]
       const w=max(0,1-age/.109)
       for(let m=0;m<2;m++){
         const idx=6*(j*count+i)+3*m
         v.lerpVectors(hand,tip,r0-m*width*w).toArray(verts,idx)
         const e=intensity*w*w*heat*(m?.28:1)
         colors[idx]=.45*e;colors[idx+1]=e;colors[idx+2]=1.28*e
       }
     }
   }
   g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true
 }
 return {update,clear(){for(const u of points)u.age=1;mesh.visible=false}}
}

// A narrow ionised core and a softer, turbulent sheath. All directions follow
// the rig's moving emitter. The target point stays in the original hit plane.
function plasma(scene){
 const up=new V(0,1,0),origin=new V(),dir=new V(),target=new V()
 const material=new T.ShaderMaterial({
   uniforms:{uHeat:{value:1},uAge:{value:0}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    varying vec2 q;
    void main(){
      vec4 pos=modelViewMatrix*vec4(position,1.);
      // Camera direction in the plane perpendicular to the beam. The
      // across-axis distance stays stable under oblique combat cameras.
      vec3 centre=modelViewMatrix[3].xyz;
      vec2 radial=vec2(dot(centre,normalize(modelViewMatrix[0].xyz)),
                       dot(centre,normalize(modelViewMatrix[2].xyz)));
      vec2 axis=radial/max(.0001,length(radial));
      q=vec2(position.y+.5,dot(position.xz,vec2(axis.y,-axis.x)));
      gl_Position=projectionMatrix*pos;
    }`,
   fragmentShader:`
    varying vec2 q;
    uniform float uHeat,uAge;
    void main(){
      float a=q.x*50.-uAge*14.;
      float s=q.y*q.y;
      float radius=clamp(1.-uAge*uAge,.05,1.);
      float hot=exp(-s*99./radius);
      float shell=exp(-s*6./radius);
      float air=.64+.15*sin(a)+.09*sin(a*3.6)+.1*sin(a*7.);
      vec3 col=hot*vec3(5.,8.,9.)+vec3(.26,.64,.84)*air*shell;
      gl_FragColor=vec4(col,uHeat*pow(1.-uAge,.83));
    }`
 })
 const mesh=new T.Mesh(new T.CylinderGeometry(1,1,1,32,1,true),material)
 mesh.name='天穹・脈衝';mesh.visible=false;mesh.renderOrder=2;scene.add(mesh)
 let emit,life=0,age=0
 return {
   fire(src,hit,ult){emit=src;target.copy(hit);life=ult?.545:.269;age=0;mesh.visible=true},
   update(dt){
     if(!mesh.visible)return
     age+=dt
     if(age>=life){mesh.visible=false;return}
     emit.getWorldPosition(origin);dir.subVectors(target,origin)
     mesh.position.lerpVectors(origin,target,.5)
     const w=(life>.4?.87:.415)*between(.95,1.04)
     mesh.scale.set(w,dir.length(),w);mesh.quaternion.setFromUnitVectors(up,dir.normalize())
     material.uniforms.uAge.value=age/life;material.uniforms.uHeat.value=between(.9,1.16)
   },
   clear(){mesh.visible=false}
 }
}

export function effects(scene,rigs,city){
 const trail=makeTrail(scene),beam=plasma(scene),air=vapor(scene),bits=ejecta(scene)
 const {puff}=air,{spawn}=bits
 const disc=shadowFalloff()
 const shadows=rigs.map(()=>[0,1,2].map(()=>{
   const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map:disc,color:0x010309,transparent:true,depthWrite:false}))
   mesh.rotation.x=-PI/2;mesh.renderOrder=1;scene.add(mesh);return mesh
 }))
 const flare=new T.PointLight(0xffb76a,0,14,1.68);scene.add(flare)
 const flash=rigs.map(()=>{const p=new T.PointLight(0xff8536,0,10,1.5);scene.add(p);return p})
 function pulse(p,col,scale=1){
   flare.color.set(col);flare.position.copy(p);flare.intensity=48*scale
   puff(p,3.1*scale,.21,col,1.76,new V(),.71,0,true)
   puff(p,1.69*scale,.136,0xffeed7,4.2,new V(),.67,0,true)
 }
 function spray(p,n,power=1,cold=false,bias=0){
   const fan=between(-.77,.77)
   for(let i=0;i<n;i++){
     const chip=i%11===0,a=between(0,2*PI),f=(i%4===0?fan:between(-1,1))
     const v=between(2,chip?6.2:13.4)*sqrt(power)
     const vx=(sin(a)+bias*.48)*v,vy=(f*.79+.31)*v,vz=cos(a)*v
     const color=chip?(i%2?0x4a4845:0x343c42):cold?(i%3?0xb7e5ff:0xe7eff5):(i%3?0xffdf96:0xff8b30)
     spawn(p.x,p.y,p.z,vx,vy,vz,chip?between(.031,.129):between(.006,.019),color,chip?2:0,
       chip?between(1.42,2.35):between(.28,.98),i%7===0?between(.051,.16):0)
   }
 }

 // A loaded sole expels water first. A slower ground-hugging dust front
 // follows, then larger fragments bounce and settle behind it.
 function stamp(p,power=1,radius=.8,lag=0,hot=false){
   const q=sqrt(power),n=Math.ceil(6*q),jitter=random()*6.28
   for(let j=0;j<n;j++){
     const a=jitter+j*6.28/n+between(-.26,.26),x=sin(a),z=cos(a)
     const point=p.clone()
     point.x+=x*radius;point.z+=z*radius;point.y=.116
     const speed=between(2.4,5.7)*q
     const mist=between(1.39,2.55)*q
     const delay=lag+random()*.054
     puff(point,mist,between(.4,.71),0xb6c4ca,.59,new V(x*speed,between(.77,1.93)*q,z*speed),between(.32,.52),delay,false,3.3)
     const dust=hot&&j%3===0?0xc18052:j%2===0?0x675e56:0x948b7c
     puff(point,mist*1.42,between(1.01,1.86),dust,.61,new V(x*speed*.64,between(.57,1.64)*q,z*speed*.64),between(.49,.88),delay+.065)
     if(j%2===0)puff(point,mist*1.29,between(1.4,2.2),0x353b42,.37,
       new V(x*speed*.26,.35,z*speed*.26),.41,delay+.09)
     for(let u=0;u<11*q;u++){
       const rock=u%6===0,drift=between(-.38,.38),out=speed*between(.55,1.66)
       const h=between(.94,rock?4.9:5.47)*q
       spawn(point.x,.112,point.z,out*(x+drift*z),h,out*(z-drift*x),
          rock?between(.033,.089)*q:between(.006,.022),rock?(u?0x464541:0x28282a):0x94a9b8,rock?2:1,
          rock?between(1.3,2.78):.69,delay+between(0,rock?.12:.038))
     }
   }
 }

 // A travelling line of lifted asphalt, with separate delayed street bursts.
 // Placement follows the avenue and stays low to preserve attack readability.
 function quake(p,power){
   const amount=power===3?14:8
   stamp(p,power,1,0,true)
   for(let j=0;j<amount;j++){
     const dir=j%2?1:-1,dist=(2+Math.floor(j/2)*1.34)*between(.91,1.1)
     const loc=new V(p.x+dist*dir,.16,p.z+between(-2.4,1.1))
     const lag=.048+dist*.044
     const speed=between(3,6)
     puff(loc,between(2,4.6),1.89,0x827365,.81,new V(dir*speed*.58,speed*.97,between(-1,1)),.95,lag)
     puff(loc,between(3.1,5.5),1.11,0xaeaaa3,.71,new V(dir*speed,.93,.31),.39,lag+.042)
     puff(loc,3.47,.41,0xff9a52,1.76,new V(0,1.04,0),.87,lag,true)
     for(let i=0;i<24;i++){
       const chip=i%3===0
       spawn(loc.x,loc.y,loc.z,dir*between(.2,4.3),between(3.6,10.37),between(-2.2,2.2),
         chip?between(.042,.23):between(.008,.021),chip?0x373433:0xffc388,chip?2:0,
         chip?between(1.53,2.67):between(.42,1.07),lag+between(0,.073))
     }
   }
   city.impact(p.x,p.z,power)
 }

 function fire(e,actors){
   const a=actors[e.i],r=rigs[e.i],b=actors[e.j],color=pal[e.i],k=e.action
   const floor=new V(a.x,.11,a.z),end=new V(a.x+a.fx*3,.16,a.z+a.fz*3)
   const power=e.power??1
   if(e.type==='step'||e.type==='dodge'){
     const right=e.side!=null?e.side<0:Math.cos(a.walk)>0
     stamp(floorPos(right?r.footR:r.footL),power*(e.type==='dodge'?1.31:1),a.id?.96:.74)
   }
   if(e.type==='land'){
     const p=floorPos(r.core)
     stamp(p,power,power>1.2?1.65:.79)
     if(power>1.2){
       for(const s of [-1,1]){
         const q=p.clone()
         q.x+=s*1.6;q.z+=between(-.91,.91)
         stamp(q,power*.37,.66,.059)
       }
       // The fallen frame traps a cushion of air. It escapes laterally
       // from under the shoulders and flank as the torso settles.
       const lateral=new V(-a.fz,0,a.fx)
       for(const s of [-1,1]){
         for(let i=-2;i<=2;i++){
           const q=p.clone().addScaledVector(lateral,1.81*s)
           q.x+=a.fx*i*1.16;q.z+=a.fz*i*1.16
           const v=lateral.clone().multiplyScalar(s*between(3.4,5.8))
           v.y=between(1.65,3.93)
           const lag=between(.016,.037)+Math.abs(i)*.048
           puff(q,between(2.8,4.54),1.83,i%2?0x938679:0x7b736a,.81,v,.93,lag)
           puff(q,between(2.7,4.1),.79,0xbcc8cd,.59,v,.54,lag+.013)
           for(let j=0;j<11;j++)spawn(q.x,.21,q.z,v.x+between(-2,2),between(2.9,7.8),v.z+between(-2,2),
             j%4?.014:between(.055,.147),j%4?0x9fa8b2:0x423d39,j%4?1:2,j%4?.84:1.6,lag)
         }
       }
       city.impact(p.x,p.z,power*.64)
     }
   }
   if(e.type==='strike'){
     if(!a.id&&a.kit[k]?.beam){
       const emitter=k==='ult'?r.core:r.handL,from=anchor(emitter)
       const target=anchor(rigs[b.id].core)
       if(a.fx*(b.x-a.x)+a.fz*(b.z-a.z)<Math.hypot(b.x-a.x,b.z-a.z)*.973||b.inv>0)
         target.set(a.x+a.fx*27,5,a.z+a.fz*27)
       beam.fire(emitter,target,k==='ult');pulse(from,color,k==='ult'?1.71:1.02)
       spray(from,32,1,true,a.fx)
     }else if(a.id&&(k==='special2'||k==='ult'||k==='special3'&&e.n===1)){
       const strength=k==='ult'?3:2
       if(k==='special3')end.set(b.x,.16,b.z)
       pulse(end,0xffae61,strength);quake(end,strength)
     }
   }
   if(e.type==='impact'||e.type==='parry'||e.type==='grab'){
     const guard=e.blocked||e.type==='parry',tint=guard?0xc6e2ed:0xffb271
     const low=a.id&&['special2','ult','special3'].includes(k)&&e.type!=='grab'
     const p=anchor(rigs[b.id].core)
     p.x-=a.fx*.22;p.z+=.58-a.fz*.22
     if(low)p.y=1.14+b.y
     if(e.type==='parry'){
       p.x=(a.x+b.x)*.5;p.z=(a.z+b.z)*.5+.76
     }
     pulse(p,tint,guard?1:power**.79)
     spray(p,guard?69:103*power,power,guard,a.fx)
     if(!guard){
       city.impact(b.x,b.z,power)
       for(let j=0;j<power*4;j++){
         const v=new V(between(-2.1,2.1)+a.fx*2.4,between(-.71,2.36),between(-1.35,1.35))
         puff(p,between(1.04,2.34),between(.67,1.25),j%3?0x5d534a:0x322f2a,.65,v,.82,between(.014,.108))
       }
     }
   }
   if(e.type==='attack'&&(k==='special1'||k==='ult')){
     stamp(floor,k==='ult'?.85:1.06,1.14)
   }
 }
 // A drive vents through the shoulder ducts as the flywheel takes load.
 // The outlet is fixed to the chassis, but vapour trails in world space.
 function vent(a,r,charged){
   const side=random()<.5?1:-1,core=anchor(r.core)
   const forward=core.clone().sub(anchor(r.head))
   forward.y=0
   if(forward.lengthSq()<.01)forward.set(a.fx,0,a.fz)
   forward.normalize()
   const out=core.clone().addScaledVector(forward,-1)
   out.x+=side*forward.z*1.11;out.z-=side*forward.x*1.11;out.y+=.77
   const v=new V(-forward.x*1.5+side*forward.z,between(1.24,2.87),-forward.z*1.5-side*forward.x)
   puff(out,between(.65,1.42),.92,0x9babb0,charged?.47:.31,v,.87)
   if(charged&&random()<.21)spray(out,6,.32,!a.id,-a.fx)
 }
 function update(dt,time,actors,menu){
   flare.intensity*=exp(-dt*13)
   for(const a of actors){
     const r=rigs[a.id],fx=flash[a.id],f=a.transform
     shadows[a.id].forEach((o,i)=>{
       if(i){
         o.position.copy(anchor(i===1?r.footL:r.footR))
         o.material.opacity=f>.65?min(1,max(0,1-o.position.y))*.94:0
         o.scale.set(a.id?5.41:4.45,a.id?5.39:4.46,1)
       }else{
         o.position.set(a.x,0,a.z)
         const w=(a.id?18:7)*(1-f)+11*f;o.scale.set(w,w*.83,1);o.material.opacity=.67
       }
       o.position.y=.068
     })
     const special=a.action==='ult',active=special||a.action.startsWith('special')
     const raise=active?max(0,sin(a.phase*6.1)):0
     fx.color.set(pal[a.id]);fx.intensity=raise*(special?18:4.7)
     if(active){
       const p=anchor(special?r.core:a.id||a.action==='special2'?r.handL:r.tip)
       fx.position.copy(p)
       if(a.phase<.45){
         if(random()<dt*(special?16:5))vent(a,r,special)
         if(special){
           if(random()<dt*22){
             const v=new V(between(-1,1),between(.3,1.8),between(-.71,.71))
             puff(p,1.94,.18,pal[a.id],.44*raise,v,.44,0,true)
           }
           if(random()<dt*12)spray(p,5,.31,!a.id,a.fx)
         }
       }
     }
     // Slip builds only under a loaded or braking shoe. Unloaded feet do not
     // drag a permanent wake, so the planting side remains legible.
     const braking=(a.action==='hit'||a.action==='down'||a.action==='dodge'||a.action==='special1')
     if(!menu&&f>.98&&braking&&random()<dt*22){
       const p=anchor(random()<.5?r.footL:r.footR)
       if(p.y<.25){
         p.y=.13
         const sign=a.action==='hit'||a.action==='down'?1:-1
         const v=new V(a.fx*sign*between(1,3),between(.4,1.13),a.fz*sign)
         puff(p,between(1.25,2.31),.94,0xa79888,.51,v,.47)
         if(random()<.5)spray(p,7,.34,false,a.fx*sign)
       }
     }
     if(a.hp<a.kit.hp*.35&&random()<dt*8&&f===1){
       const p=anchor(r.core);p.x+=a.id?-1:1;p.z+=.46
       puff(p,1.8,1.43,0x33302c,.66,new V(-.32,1.42,0))
       if(random()<.25)spray(p,9,.5)
     }
     if(!a.id)trail.update(dt,r,a)
   }
   if(random()<dt*3.5){
     const p=new V(between(-17,17),between(.4,2.5),between(-6,-3))
     puff(p,between(6,13),5.1,random()<.7?0x687484:0xcba691,.203,new V(-1,.51,0),.69,0,false,.14)
   }
   if(menu&&random()<dt*4){
     const p=new V(between(-9,11),1.26,between(2,4))
     puff(p,between(3,7),3.5,0x666266,.29,new V(-.74,.71,0),.82,0,false,.26)
     for(let i=0;i<3;i++)spawn(p.x,p.y+between(0,8),p.z,1.04,between(1.31,3.42),0,
       between(.006,.019),0xff8036,0,between(.47,.98))
   }
   air.update(dt);bits.update(dt);beam.update(dt)
 }
 function clear(){
   air.reset();bits.reset();trail.clear();beam.clear();flare.intensity=0
   for(const fx of flash)fx.intensity=0
 }
 return {update,fire,clear,lock(a,k){
   const pos=new V(a.x,.2,a.z)
   if(k===3)stamp(pos,2,1.72)
   else{
     pos.y=k===0?.25:(a.id?3:7)
     spray(pos,69,1.41)
     pulse(pos,pal[a.id],1.16)
     for(let i=0;i<6;i++)puff(pos,2.25,1.6,0x929491,.67,new V(between(-6,6),1.4,between(-3,4)))
   }
 }}
}
