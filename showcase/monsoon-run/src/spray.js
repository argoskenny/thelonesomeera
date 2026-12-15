import * as T from 'three'

// A rolling pool of ballistic particles. CPU only writes births. GPU evaluates
// position, shape, drag, expansion, screen-space streak and turbulence per frame.
const poolSize=12288, maxTracks=768
const sat=v=>Math.min(1,Math.max(0,v))

function sprayTexture(rand){
  const n=128, data=new Uint8Array(4*n*n), f=new Float32Array(n*n)
  for(let dim=4;dim<=n;dim*=2){
    const lattice=Float32Array.from({length:dim*dim},()=>rand()-.5)
    const at=(x,y)=>lattice[(y%dim)*dim+(x%dim)]
    const ease=x=>x*x*(3-2*x)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*dim/n,v=y*dim/n,a=Math.floor(u),b=Math.floor(v),p=ease(u-a),q=ease(v-b)
      f[n*y+x]+=((at(a,b)*(1-p)+at(a+1,b)*p)*(1-q)+(at(a,b+1)*(1-p)+at(a+1,b+1)*p)*q)*Math.pow(4/dim,.37)
    }
  }
  for(let i=0;i<f.length;i++){
    const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1
    const d=1-x*x-y*y
    data[4*i]=255*sat(d)*sat(.58+f[i]*.9+rand()*.15)
    data[4*i+1]=255*sat(d*3.5)*sat(.32+f[i]*1.4+rand()*.49)
    data[4*i+2]=255*sat(d*2.6)*sat(.84+f[i]*.56)
    data[4*i+3]=255*sat(d*3.3)
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

const sprayVertex=`
attribute vec4 birth;
attribute vec4 motion;
attribute vec4 shape;
uniform float clock;
uniform float gust;
uniform float flash;
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;

void main(){
  float age=clock-birth.w;
  float life=motion.w;
  if(age<0.0||age>=life){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float f=age/life;
  float size=shape.x;
  float kind=shape.y;
  float seed=shape.z;
  float water=shape.w;
  vKind=kind;
  vec3 vel=motion.xyz;
  float air=kind<1.5?2.55:.87;
  float decay=exp(-age*air);
  float displacement=(1.-decay)/air;
  vec3 p=birth.xyz+vel*displacement;
  vel*=decay;
  if(kind<.5){
    // Aerosols follow the wind as soon as they lose their initial momentum.
    p.x+=gust*(age-displacement)*2.4;
    p.y+=age*.16;
  }else{
    float acceleration=kind<1.5?6.7:9.81;
    p.y-=(age-displacement)*acceleration/air;
    vel.y-=acceleration*displacement;
    if(p.y<birth.y-.11){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
  }
  vec4 mv=viewMatrix*vec4(p,1.);
  vec2 dir=(mat3(viewMatrix)*vel).xy;
  float streak=length(dir);
  dir=dir/max(.00001,streak);
  vec2 across=vec2(dir.y,-dir.x);
  float bright=.59+.79*seed;
  float fade=smoothstep(.77,1.83,-mv.z)*(1.-smoothstep(.20,1.,f));
  vec3 color;
  float alpha;
  vec2 extent;
  if(kind<.5){
    float angle=seed*6.283185+age*(seed-.5)*3.;
    dir=vec2(sin(angle),cos(angle));
    across=vec2(dir.y,-dir.x);
    extent=vec2(.79,1.)*size*(.51+f*1.69);
    color=mix(vec3(.112,.092,.075),vec3(.282,.255,.218),water);
    alpha=fade*(.145+.211*smoothstep(.41,.88,water));
  }else if(kind<1.5){
    extent=vec2(size*(.77+.52*f),size+streak*.029);
    color=mix(vec3(.078,.041,.019),vec3(.243,.174,.121),water);
    alpha=fade*.59;
  }else if(kind<2.5){
    extent=vec2(size,size+min(.057,streak*.0026));
    color=mix(vec3(.126,.089,.057),vec3(.545,.488,.435),water);
    alpha=fade*(.44+.47*seed);
  }else{
    extent=vec2(size,size*1.35+min(.029,streak*.003));
    color=vec3(.045,.022,.006);
    alpha=fade*.96;
  }
  mv.xy+=position.x*extent.x*across+position.y*extent.y*dir;
  vUv=position.xy*.5+.5;
  vTint=vec4(color*bright*(1.+flash*1.5),alpha);
  gl_Position=projectionMatrix*mv;
}`
const sprayFragment=`
uniform sampler2D mist;
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;
void main(){
  vec4 a=texture2D(mist,vUv);
  float mask=vKind<.5?a.r:(vKind<1.5?a.g:(vKind<2.5?a.a:a.b));
  float alpha=vTint.a*mask;
  if(alpha<.008)discard;
  gl_FragColor=vec4(vTint.rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function tracks(scene,clock){
  // Continuous sidewalls + two staggered chevron tread patterns. Geometry
  // follows actual contact points rather than a plane below the car body.
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(maxTracks*12),3).setUsage(T.DynamicDrawUsage)
  const mark=new T.BufferAttribute(new Float32Array(maxTracks*16),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',pos)
  g.setAttribute('mark',mark)
  const idx=[]
  for(let i=0;i<maxTracks;i++){
    const k=i*4
    idx.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  g.setIndex(idx)
  const mat=new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`
      attribute vec4 mark;
      varying vec4 info;
      void main(){
        info=mark;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec4 info;
      void main(){
        float a=abs(info.x);
        float dist=info.y;
        float edge=1.-smoothstep(.76,1.,a+.04*sin(dist*41.));
        float lug=smoothstep(.28,.37,fract(dist*6.6+a*.36+.5*step(0.,info.x)));
        float mark=mix(.49,.81,lug)*(1.-smoothstep(.12,.96,sin(info.x*12.+.3)*.43));
        float fade=1.-smoothstep(2.,9.,clock-info.z);
        gl_FragColor=vec4(.014,.009,.004,edge*info.w*mark*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-2
  })
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false
  mesh.renderOrder=1
  scene.add(mesh)
  let head=0,visible=0
  const last=[null,null,null,null]
  function add(w,j,i,right){
    const prev=last[j]
    if(!w.contact||i.bridge||w.depth>.024){last[j]=null;return}
    const d=prev?Math.hypot(w.x-prev.x,w.z-prev.z):0
    if(prev&&d<.095)return
    const width=.16+.036*w.slip
    const point={x:w.x,y:w.y+.012,z:w.z,dx:right.x*width,dz:right.z*width,dist:(prev?.dist||0)+d}
    last[j]=point
    if(!prev||d>2.5)return
    const strength=.29+.28*w.slip
    const k=head*4
    for(let l=0;l<4;l++){
      const p=l<2?prev:point, side=l%2?1:-1
      pos.setXYZ(k+l,p.x+p.dx*side,p.y,p.z+p.dz*side)
      mark.setXYZW(k+l,side,p.dist,i.time,strength)
    }
    head=(head+1)%maxTracks
    visible=Math.min(maxTracks,visible+1)
    g.setDrawRange(0,visible*6)
    pos.needsUpdate=mark.needsUpdate=true
  }
  function reset(){
    head=visible=0
    last.fill(null)
    g.setDrawRange(0,0)
  }
  reset()
  return {add,reset}
}

export function createSpray(scene){
  let seed=474029
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  geometry.setIndex([0,1,2,2,1,3])
  const attribute=key=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(poolSize*4),4)
    a.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(key,a)
    return a
  }
  const birth=attribute('birth'),motion=attribute('motion'),shape=attribute('shape')
  const uniforms={clock:{value:0},mist:{value:sprayTexture(rand)},gust:{value:0},flash:{value:0}}
  const m=new T.ShaderMaterial({
    uniforms,vertexShader:sprayVertex,fragmentShader:sprayFragment,
    transparent:true,depthWrite:false,blending:T.NormalBlending
  })
  const mesh=new T.Mesh(geometry,m)
  mesh.frustumCulled=false
  mesh.renderOrder=3
  scene.add(mesh)
  const footprints=tracks(scene,uniforms.clock)
  const right=new T.Vector3(), back=new T.Vector3()
  const counts=new Float32Array(16)
  const prev=Array.from({length:4},()=>new T.Vector3())
  const contact=[false,false,false,false]
  let head=0,visible=0
  function reset(){
    head=visible=geometry.instanceCount=0
    counts.fill(0);contact.fill(false)
    footprints.reset()
  }
  reset()
  function update(i){
    if(i.paused||i.dt<=0)return
    const dt=Math.min(.075,i.dt)
    const speed=Math.abs(i.speed), reverse=i.speed<0?-1:1
    const drive=sat((speed-.54)/9)
    right.set(1,0,0).applyQuaternion(i.car.quaternion)
    back.set(0,0,reverse).applyQuaternion(i.car.quaternion)
    uniforms.clock.value=i.time
    uniforms.gust.value=i.wind||0
    uniforms.flash.value=i.flash||0
    const start=head
    // Track debris at the supporting side or roof when the tyres are clear.
    if(i.rub&&i.slide>0){
      const p=i.rub
      const count=Math.floor((170*dt+i.impact*27)*i.slide+rand())
      for(let j=0;j<count;j++){
        const az=rand()*6.283,r=rand()*3.5
        birth.setXYZW(head,p.x+.3*Math.cos(az),p.y+.07,p.z+.3*Math.sin(az),i.time-rand()*dt)
        motion.setXYZW(head,r*Math.cos(az),.7+rand()*(1.8+2*i.impact),r*Math.sin(az),.22+rand()*.34)
        shape.setXYZW(head,.004+rand()*.014,!i.bridge&&rand()<.42?3:2,rand(),i.bridge?.9:.44)
        head=(head+1)%poolSize
        visible=Math.min(poolSize,visible+1)
      }
    }
    for(let j=0;j<4;j++){
      const w=i.wheels[j], sign=j%2?1:-1, rear=(j>1)===(i.speed>=0)
      footprints.add(w,j,i,right)
      if(!w.contact){contact[j]=false;continue}
      if(!contact[j]||prev[j].distanceToSquared(w)>12)prev[j].set(w.x,w.y,w.z)
      contact[j]=true
      const water=sat((w.depth-.012)/.108)**.88
      const slip=sat(w.slip)
      const film=i.bridge?.37:.77+.23*i.rain
      const rate=drive*(rear?1:.67+.37*water)*film
      const power=sat(speed/28)
      for(let kind=0;kind<4;kind++){
        let amount
        if(kind===0)amount=rate*(86+168*power+133*water+54*slip)
        if(kind===1)amount=drive*(water*(165+276*power)+29*slip)
        if(kind===2)amount=rate*(292+520*power+2900*water+211*slip)
        if(kind===3)amount=i.bridge?0:rate*(84+111*slip+water*126)
        const id=4*j+kind
        counts[id]+=amount*dt
        const n=Math.floor(counts[id])
        counts[id]-=n
        for(let k=0;k<n;k++){
          const mix=(k+rand())/n
          const q=rand(), p=rand(), e=rand()
          const out=sign*(.067+.132*rand())
          const trail=.11+rand()*.19
          const x=w.x+(prev[j].x-w.x)*mix+right.x*out+back.x*trail
          const z=w.z+(prev[j].z-w.z)*mix+right.z*out+back.z*trail
          const y=w.y+(prev[j].y-w.y)*mix+.08+.09*rand()+Math.min(.16,w.depth)
          let side,up,fwd,size,life
          if(kind===0){
            side=((q-.34)*6.18+water*5.34+slip*1.35)*drive
            up=(.41+p*2.92+water*5.86)*drive
            fwd=speed*(-.21+e*.24-.34*water)
            size=(.297+q*.43+.136*water)*(.72+.58*power)
            life=.55+.42*p
          }else{
            const launch=drive*(.49+.51*power)
            side=launch*(.26+q*4.7+water*(2.7+q*9.7)+slip*1.6)
            up=launch*(.92+4.4*p+water*(3.4+8.73*p))*(1.-.29*q)
            fwd=speed*((e-.67)*.35-water*(rear?.3:.56))
            size=kind===1?(.082+.18*e):kind===2?(.0028+.0078*e):(.008+.024*q)
            life=.39+.28*p+.44*water
            if(kind===3){side*=.82;up*=.79;life*=1.1}
          }
          const vx=right.x*side*sign+back.x*fwd, vz=right.z*side*sign+back.z*fwd
          birth.setXYZW(head,x,y,z,i.time-mix*dt)
          motion.setXYZW(head,vx,up,vz,life)
          shape.setXYZW(head,size,kind,rand(),sat(.19+.64*water+.20*rand()+(i.bridge?.34:0)))
          head=(head+1)%poolSize
          visible=Math.min(poolSize,visible+1)
        }
      }
      prev[j].set(w.x,w.y,w.z)
    }
    geometry.instanceCount=visible
    if(head!==start){
      for(const a of [birth,motion,shape]){
        if(head>start)a.addUpdateRange(start*4,(head-start)*4)
        else{
          a.addUpdateRange(start*4,(poolSize-start)*4)
          if(head)a.addUpdateRange(0,head*4)
        }
        a.needsUpdate=true
      }
    }
  }
  return {update,reset}
}
