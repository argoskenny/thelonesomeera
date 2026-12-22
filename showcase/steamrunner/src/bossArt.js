import * as T from 'three'
import {createArsenal} from './bossModelImpact.js'
import {mask,mandible,signs} from './bossModel.js'
import {furnace,motor,limbParts} from './bossModelDrive.js'

const PI=Math.PI,TAU=2*PI
const {lerp,smoothstep,clamp}=T.MathUtils
const vec=(...v)=>new T.Vector3(...v),down=vec(0,-1,0)
const jawFrame=new T.Matrix4()
const axis=vec(),lateral=vec(),tip=vec(),elbow=vec(),socket=vec(),direction=vec()

// Plane-space glare follows the visor, with real depth testing. Slender
// aquamarine streaks distinguish this machine from the furnace reflected in it.
function lens(head,mouth){
  const uniform={value:1}
  const mat=new T.ShaderMaterial({
    uniforms:{pressure:uniform},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv-.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float pressure;
      void main(){
        float grain=pow(max(0.,1.-2.*abs(st.x)),2.);
        float beam=exp(-96.*abs(st.y))*grain;
        float flare=exp(-length(st*vec2(16.,9.)))*.76;
        float ray=exp(-abs(st.x*42.-st.y*13.)-9.*abs(st.y));
        vec3 hue=vec3(.018,1.24,.57)*(flare+1.65*beam+.095*ray);
        gl_FragColor=vec4(hue,pressure);
      }`
  })
  const plane=new T.PlaneGeometry(11.5,4.21)
  for(const s of signs){
    const eye=new T.Mesh(plane,mat)
    eye.position.set(s*2.94,1.16,3.51)
    eye.renderOrder=7
    head.add(eye)
  }
  const flare=new T.Mesh(new T.PlaneGeometry(5.7,5.3),new T.ShaderMaterial({
    uniforms:{pressure:uniform},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,vertexShader:mat.vertexShader,
    fragmentShader:`
      varying vec2 st;uniform float pressure;
      void main(){
        float r=length(st);
        float core=pow(max(0.,1.-r*2.),2.6);
        gl_FragColor=vec4(vec3(1.83,.16,.005),pressure*core);
      }`
  }))
  flare.position.set(0,0,.672);mouth.add(flare)
  return uniform
}

// A single instanced strip for the six stacks, twin nostrils and flying
// sparks. The simulated current bends smoke back over the moving shoulders.
function smoke(parent){
  const geo=new T.InstancedBufferGeometry()
  const plane=new T.PlaneGeometry()
  geo.setIndex(plane.index)
  for(const key of ['position','uv'])geo.setAttribute(key,plane.getAttribute(key))
  const offsets=new T.InstancedBufferAttribute(new Float32Array(256*4),4)
  const colors=offsets.clone()
  geo.setAttribute('offset',offsets);geo.setAttribute('tint',colors)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 tint,offset;
      varying vec2 st;varying vec4 shade;
      void main(){
        vec4 v=modelViewMatrix*vec4(offset.xyz,1.);
        st=position.xy;
        float a=offset.y*1.216+offset.z;
        v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*offset.w;
        shade=tint;shade.a*=smoothstep(.39,2.,-v.z)*(1.-smoothstep(64.,164.,-v.z));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 st;varying vec4 shade;
      float hash(vec2 v){return fract(sin(dot(v,vec2(12.141,81.513)))*47581.63);}
      float field(vec2 v){
        vec2 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+vec2(1.)),f.x),f.y);
      }
      void main(){
        float n=field(st*5.)+.52*field(st*11.)+.31*field(st*22.);
        float a=smoothstep(0.,.83,1.-length(st)*2.+.38*(n-.86));
        gl_FragColor=vec4(shade.rgb*(.57+.57*n),a*shade.a);
      }`
  })
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false;mesh.renderOrder=8;parent.add(mesh)
  let count=0
  function puff(x,y,z,r,R,G,B,a){
    offsets.setXYZW(count,x,y,z,r)
    colors.setXYZW(count++,R,G,B,a)
  }
  return (t,b,head,roar,quality)=>{
    count=0
    const n=quality===0?5:10
    for(const s of signs){
      for(let j=0;j<3;j++)for(let i=0;i<n;i++){
        const u=(t*1.268+i/n+j*.136)%1
        const pressure=.78+.22*Math.sin(t*9.8+j*2)
        const heat=Math.max(0,1-3.9*u)
        puff(s*(5.19+.119*j+.51*u*Math.sin(2*t+7*u)),6.54-.839*j+u*5.6*pressure,
          -4.34-j*2.14-u*u*8,.85+u*4.9,.39+heat*3.1,.32+heat*.53,.28+heat*.1,(1-u)*.45)
      }
      for(let i=0;i<n;i++){
        const u=(t*2.1+i/n)%1
        const k=.66+.34*Math.sin(t*6.7)
        puff(s*(1.056+u*1.088),head.position.y-.82-u*u*2.32,5.828+2.17*u,
          .47+2.156*u,.66+(1-u)*.86,.37,.16,(1-u)*.217*k)
      }
      const sparks=quality===0?13:38
      for(let i=0;i<sparks;i++){
        const u=(t*1.34+i*.1273)%1,v=(i*.17)%1
        const intensity=.42+.58*roar
        puff(s*(.813+u*6.7*Math.sin(i*137)),-2.3+u*(3.4*Math.cos(i*51)-5.24*u),
          .49+u*(4.48+v*3.71),.109+.107*v,10,2.3,.061,(1-u)*intensity)
      }
    }
    if(b.phase==='face'){
      // Four streams of grit trail the claws as the brakes bite.
      const amount=smoothstep(b.rush,.38,.81)
      for(const side of signs)for(let i=0;i<20;i++){
        const u=(i*.05+t*1.62)%1
        puff(side*(8.93+u*2.83),-6.83+u*u*4.31,6.23-u*16.2,
          (.79+u*3.86)*amount,.7,.47,.31,amount*.45*(1-u))
      }
    }
    geo.instanceCount=count
    offsets.needsUpdate=colors.needsUpdate=true
  }
}

function legRig(root,lib,s,front){
  const [upper,bellows,shafts,cuff,claws]=lib.map(m=>m.clone())
  root.add(upper,bellows,shafts,cuff,claws)
  // The elbow is solved analytically; the wrist telescopes to absorb the
  // varying reach of a gallop and the much longer extension of a ground slam.
  function align(mesh,a,b){
    mesh.position.copy(a)
    direction.subVectors(b,a)
    mesh.quaternion.setFromUnitVectors(down,direction.normalize())
  }
  return (b,body,leap,lift,reach,impact)=>{
    const start=front?(s<0?0:12):(s<0?14:2)
    const phase=(((b.gait-start)%24+24)%24)/24
    const swing=Math.max(0,phase-.505)/.495
    const displacement=phase<.505?6.06-phase*24:-6.06+12.12*smoothstep(swing,0,1)
    const arc=Math.sin(swing*PI)
    let x=(front?10.31:9.53)+.83*arc
    let y=-6.09+4.792*arc
    let z=(front?-3.02:-19.97)+displacement
    x=lerp(x,8.33,leap)
    y=lerp(y,2.41,leap)
    z=lerp(z,front?-3.27:-20.82,leap)
    if(front){
      x=lerp(x,9.43,reach)+.9*Math.sin(PI*reach)
      x=lerp(x,6.7,impact)
      y=lerp(y,10.67,lift)
      y=lerp(y,1.41,impact)
      z=lerp(z,11.56,reach)
    }
    tip.set(s*x,y,z)
    socket.set(s*(front?5.68:4.13),body.position.y+(front?.42:-.86),front?-9.39:-20.24)
    axis.subVectors(tip,socket)
    const d=Math.max(.025,axis.length())
    axis.multiplyScalar(1/d)
    const arm=8.7,fore=clamp(d*.568,8,15.8)
    const projection=clamp((arm*arm+d*d-fore*fore)/(2*d),-arm,arm)
    const bend=Math.sqrt(Math.max(0,arm*arm-projection*projection))
    lateral.set(s*(front?.841:1),front?.19+.96*reach:.38,front?-1:1)
    lateral.addScaledVector(axis,-axis.dot(lateral)).normalize()
    elbow.copy(socket).addScaledVector(axis,projection).addScaledVector(lateral,bend)
    align(upper,socket,elbow)
    align(bellows,elbow,tip)
    align(shafts,elbow,tip);shafts.scale.y=elbow.distanceTo(tip)
    cuff.position.copy(tip);cuff.quaternion.copy(bellows.quaternion)
    claws.position.copy(tip)
    claws.rotation.set(.21*arc-.37*lift+.428*leap,-s*.146*reach,-s*.168*arc)
  }
}

// The front skid of the mandible and the rear jaw clutch cannot drop below
// the deck. Project their support hull through the three nested joints.
// This also yields a natural reverse motion when the teeth snap shut.
function floorStop(body,head,jaw,heel){
  body.updateMatrix();head.updateMatrix();jaw.updateMatrix()
  const m=jawFrame.multiplyMatrices(body.matrix,head.matrix).multiply(jaw.matrix).elements
  const y=Math.min(-3.496*m[5]+4.068*m[9]-3.31*Math.abs(m[1]),
    -3.451*m[5]+6.507*m[9]-2.81*Math.abs(m[1]),
    -3.199*m[5]+7.27*m[9]-2.08*Math.abs(m[1]))+m[13]+heel
  head.position.y+=Math.max(0,.071-y)
}

export function createBossArt(scene,material){
  const weapons=createArsenal(scene,material)
  const root=new T.Group(),frame=new T.Group()
  frame.rotation.y=PI
  root.add(frame);root.name='饕餮';root.visible=false
  scene.add(root)
  const body=furnace(),head=mask(),jaw=mandible(),rotor=motor()
  frame.add(body);body.add(head);head.add(jaw,rotor)
  jaw.position.set(0,-1.237,-2.07)
  rotor.scale.setScalar(.844)
  const flare=lens(head,rotor),vent=smoke(body)
  const pieces=limbParts()
  const legs=signs.flatMap(s=>[legRig(frame,pieces,s,true),legRig(frame,pieces,s,false)])
  return {update(g,t,menu,quality,reduced){
    const b=g.boss
    const waiting=b?.phase==='idle'&&b.s-g.p.s<314
    root.visible=!!(b?.active||waiting)&&!menu&&g.level===3
    weapons.update(g,t,menu,reduced)
    if(!root.visible)return
    const {phase,threat,crush}=b
    const f=b.current,laser=f?.kind==='laser'
    const stun=0,flinch=f?.kind==='missile'&&f.fired?Math.max(0,1-(f.age-f.impact)*4):0
    root.position.set(b.x,b.y,-b.s);root.rotation.y=b.yaw
    const leap=phase==='under'?Math.sin(Math.PI*b.pass):0
    const stride=TAU*b.gait/24
    const rush=phase==='face'?Math.sin(PI*b.rush):0
    const crouch=waiting?1:phase==='face'?1-smoothstep(b.rush,0,.42):0
    const drive=(1-leap)*(1-crush)
    const impact=phase==='block'?smoothstep(g.p.s,1760,1774):0
    const lift=laser?Math.min(f.age*1.1,1):0
    const reach=impact
    const roar=phase==='face'?1-smoothstep(b.s-g.p.s,23,46):laser?lift:impact
    const catchAge=crush?g.deathT:0
    const bite=crush*smoothstep(catchAge,.09,.31)*(1-smoothstep(catchAge,.64,.81))
    const bob=-.377*Math.sin(2*stride+.122)*drive
    body.position.set(.266*Math.sin(stride)*drive,7.91+bob-1.46*crouch-.49*rush+.63*lift-.71*impact-.96*leap-1.07*stun,-5.86)
    body.rotation.set(.032*drive*Math.sin(stride*2+.41)-.095*leap+.069*rush,0,.059*Math.sin(stride)*drive-.203*stun)
    head.position.set(0,.107*Math.sin(t*3.231)-.41*threat-.57*crush+.368*roar,-.291*stun+.241*bite+1.15*rush)
    head.rotation.set(.075+.031*Math.sin(t*4.372)-.141*roar+.204*impact+.174*stun-.38*bite-.119*crush-.129*flinch,
      .038*Math.sin(stride+.82)*drive+.026*Math.sin(t*1.851),-.033*Math.sin(stride)*drive+.247*stun+.104*flinch)
    jaw.rotation.x=.23+.047*Math.sin(t*6.53)+.091*threat+.265*roar+.126*lift-.169*impact+.31*bite-.161*crush*smoothstep(catchAge,.64,.81)
    floorStop(body,head,jaw,b.y)
    rotor.position.set(0,-2.626-2.77*jaw.rotation.x,2.037)
    rotor.scale.setScalar(.583+.472*jaw.rotation.x)
    rotor.rotation.set(.131,0,t*2.17+stride*1.76)
    flare.value=(.819+.318*roar+.361*lift+.39*bite+(reduced?0:.075*Math.sin(17*t)))*(1-stun)
    for(const leg of legs)leg(b,body,leap,lift,reach,impact)
    flare.value*=1-smoothstep(b.s-g.p.s,68,207)
    vent(t,b,head,roar+lift,quality)
  }}
}
