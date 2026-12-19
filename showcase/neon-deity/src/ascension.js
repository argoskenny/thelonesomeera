import * as THREE from 'three'

// The same particles travel between three configurations. Corresponding
// streamlines share a parameter, keeping fine braided structures intact
// during the transition and on a reversal of the scroll direction.
const tau=2*Math.PI
const {sin,cos,pow,abs}=Math
const ice=[.52,.91,1],cyan=[.005,.66,1],violet=[.32,.029,1]
const orchid=[.95,.043,.60], rose=[1,.115,.24], apricot=[1,.33,.048]
const gold=[1,.63,.18],pearl=[1,.86,.63]
const mix=(a,b,u)=>a+(b-a)*u
const tint=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
function seedRandom(seed) {
  return () => ((seed = Math.imul(seed,1664525) + 1013904223 | 0) >>> 0) / 4294967296
}

function fieldGeometry(){
  const rnd=seedRandom(2189)
  const fuzz=()=>rnd()+rnd()+rnd()-1.5
  const capacity=670000
  const from=new Float32Array(capacity*3), dest=new Float32Array(capacity*3)
  const dusk=new Float32Array(capacity*3), dawn=new Float32Array(capacity*3)
  const field=new Float32Array(capacity*4)
  let count=0
  function point(x,y,z,X,Y,Z,c,C,p,P,d,phase,kind){
    const n=rnd(), spark=n>.993
    const power=(.31+n*n*1.62)*(spark?2.19:1)
    const j=3*count, k=4*count
    from[j]=x;from[j+1]=y;from[j+2]=z
    dest[j]=X;dest[j+1]=Y;dest[j+2]=Z
    for(let m=0;m<3;m++){
      dusk[j+m]=c[m]*power*p
      dawn[j+m]=C[m]*power*P
    }
    field[k]=phase;field[k+1]=rnd();field[k+2]=kind;field[k+3]=d*(spark?1.96:1)
    count++
  }

  // Three families of logarithmic curls. Each arm transports a sheet of
  // crossing field lines plus a cloud of diffused, less energetic ions.
  // Their ends will uncoil into the six fans of the final mandala.
  for(let deck=0;deck<3;deck++){
    const n=[52,35,28][deck], steps=[754,617,529][deck]
    for(let j=0;j<n;j++){
      const v=j/(n-1),a=j*2.39996,band=sin(a*7.6)
      const tip=1-.056*rnd()-.039*sin(j*1.37)
      const ex=tip*[8.85-4.77*v*v,8.79-3.21*v,7.41-5.37*v][deck]
      const ey=[4.82-4.95*v-.8*sin(3.65*v),.83-4.15*v-.42*sin(3*v),-1.82-3.38*v+.37*cos(5*v)][deck]+fuzz()*.32
      const D=[1,.74,.65][deck]
      const c0=tint(violet,cyan,.4+.57*v)
      const c1=tint(violet,orchid,.19+.76*pow(sin(a),4))
      const C0=tint(pearl,gold,.78*v)
      const C1=tint([gold,rose,apricot][deck],deck===1?cyan:ice,.22+.66*pow(cos(a),8))
      for(let w=0;w<3;w++){
        const N=Math.floor(steps*[1,.69,.49][w])
        for(let i=0;i<N;i++){
          const t=i/N, q=1-t, b=3*t*q, hump=sin(Math.PI*t)
          const off=w===0?0:w===1?.14*cos(24*t+a):.32*fuzz()
          const fine=w===0?.013:w===1?.045:.14+.21*t
          const dx=fuzz()*fine, dy=fuzz()*fine, dz=fuzz()*fine
          const k=10*t+6*v+a
          const f=(v-.46)*1.68+off
          const r=1.67+t*(6.74+.38*band)+hump*(.58*sin(k+off)+.57*f)
          const th=6.03*pow(q,1.32)-.29*t+.145*f+[.09,.52,-.36][deck]+.093*hump*sin(k*.9)
          const tube=(.41+.38*hump)*D
          const x=r*cos(th)+dx+tube*.51*cos(14*t+5*v+off+a*.1)
          const y=r*.61*sin(th)+dy+tube*(.34*sin(k+off)+f*.79+sin(7*t+v*3+deck)*.82)
          const z=(r*.48+.32)*sin(th)+dz+tube*(.63*cos(k)+.43*f)
          const c=tint(c0,c1,.5+.48*sin(7.*t+2.3*v+deck*2.6))
          const p=(.13+t*.87)*[1,.42,.251][w]*(j%7===0?2.31:.61)
          // Nested curves with three orders of smaller curls, scallops and frost.
          const X0=1.23+.21*deck, Y0=.74-.69*deck
          let X=X0*q*q*q + (([3.59,2.68,3.05][deck]-v*.84)*q + (ex*.87-.81*v)*t)*b + ex*t*t*t
          let Y=Y0*q*q*q + (([2.96,.82,-1.14][deck]-v*2.35)*q + (ey*.36+[-1.08,-.52,.69][deck]+.51*sin(5*v))*t)*b + ey*t*t*t
          let Z=-.64-v*1.31+1.08*hump*sin(6.1*t+2.66*v)+t*(1.3*cos(5*v+deck)+.28*band)
          const wave=D*hump*(.14+.13*sin(j*.42)+off)
          const detail=.054*sin(28*t+a)+.012*sin(93*t+a)
          X+=wave*cos(k*1.33) + hump*(.16*sin(11*t+a)+off+detail)
          Y+=wave*sin(k*1.33) + hump*(.21*sin(10*t+a)+off+detail)
          Z+=hump*(.41*sin(10*t+a)+off)
          const C=tint(C0,C1,Math.min(1,t*.88+.23*pow(abs(sin(k*.37)),3)))
          const P=(.084+t*t*1.5+.46*t)*[.86,.49,.29][w]*(j%7===0?1.69:.72)
          const d=[2.36,2.14,1.96][w]
          for(let sign=-1;sign<=1;sign+=2)
            point(x*sign,y*sign,z*sign,(X+dx)*sign,Y+dy,Z+dz,c,C,p,P,d,t+j*.187+deck*.42,1)
        }
      }
    }
  }

  // Meridian curves of a toroidal neural membrane. Each fibre straightens
  // onto a diamond facet. The interior is deliberately left in shadow.
  for(let j=0;j<138;j++){
    const v=j/138, phi=tau*v, spec=pow(.5+.5*sin(phi*9),9)
    const c=tint(ice,violet,.42+.55*cos(phi*3))
    const C=tint(apricot,pearl,.15+.85*spec)
    for(let i=0;i<578;i++){
      const u=i/578,a=tau*u,phase=a*5+phi
      const r=1.39+.54*cos(phase)+.17*sin(3*a)+.011*fuzz()
      const x=r*cos(a), y=.75*r*sin(a)+.68*sin(phase),z=.5*r*sin(a)-.64*sin(phase)
      const corner=u*4%1
      const b=1.1+v*.48+spec*.06
      const h=.78*Math.sin(phi)*sin(Math.PI*corner)
      const rad=b/(abs(sin(a))+abs(cos(a)))+.075*h
      const l=.082+spec*.32
      point(x,y,z,.78*rad*cos(a),1.33*rad*sin(a),h,c,C,l,.031+spec*.093,1.96,2*u+v,2)
    }
  }
  // Passing the poles, silver orbits open into an engraved solar calendar.
  for(let j=0;j<20;j++){
    const R=[1.93,2.13,2.18,2.39,2.55,2.57,2.77,2.96,3.13,3.22,3.52,3.63,3.96,4.28,4.31,4.69,4.83,5.13,5.21,5.66][j]
    const n=Math.round(702*R)
    for(let i=0;i<n;i++){
      const u=i/n,a=tau*u
      const orbit=a+j*.719
      const band=j*.93
      const wav=sin(3*a+band)*.58
      const rad=R*(.89+.29*cos(band))+wav
      const x=rad*cos(orbit), y=.87*rad*sin(orbit)+.72*wav
      const z=sin(orbit)*rad*.41+sin(3*a+j)
      const c=j%3===0?orchid:j%3===1?cyan:violet
      const C=j%4===0?apricot:j%4===1?gold:j%4===2?ice:pearl
      const petal=j%3===2?.21*pow(.5+.5*cos(32*a),2):0
      const kind=j%2?3:4
      const peak=j<9?.47:.31
      const step= i%13===0?(i%78===0?19:6):1
      for(let m=0;m<step;m++){
        const f=R+petal+.009*m
        const luminous=(j%3||i%17<11)?peak:.01
        point(x+.012*m*cos(a),y+.012*m*sin(a),z,f*cos(a),f*sin(a),-.65-j*.062,c,C,
          m===0?.22:.08,m===0?luminous:peak*.71,m===0?1.81:1.56,u*4+j*.317,kind)
      }
    }
  }

  // Fine thread tracery and white-hot nodes suspend the outer arcs.
  for(let j=0;j<25;j++){
    const fold=j%3, a=j*tau*.618, phase=j*.369
    const ox=.51*cos(a), oy=.26*sin(a)
    for(let i=0;i<957;i++){
      const u=i/957, d=sin(u*Math.PI), f=cos(u*7+a), s=1+2.8*d
      const X=1.5+7.51*u+ox*u+.31*d*sin(8*u+a)
      const Y=.21+u*([4.86,-.89,-4.3][fold])-1.22*d+.41*d*sin(11*u+fold)+s*oy*f
      const Z=-.58+.66*sin(a*.39+7*u)*d+.36*f
      const fade=pow(d,.72), vein=i%127<7, r=1.72+7.32*u+ox
      const c=tint([ice,orchid,violet][fold],cyan,u)
      const C=tint([pearl,rose,gold][fold],ice,u)
      const theta=4.16*(1.-u)+.42*sin(a)+fold*1.23
      const x=r*cos(theta),y=.55*r*sin(theta)+2*oy*sin(10*u+a),z=.41*r*sin(theta)+.54*f
      for(let sign=-1;sign<=1;sign+=2) point(x*sign,y*sign,z*sign,X*sign,Y,Z,c,C,fade*(vein?2:.32),fade*(vein?1.24:.18),
        vein?2.93:1.56,u*1.5+phase,1)
    }
  }
  // A corona of rays, aligned with the crystalline axes of the monad.
  for(let j=0;j<152;j++){
    const a=tau*j/152, taper=pow(abs(cos(a*4)),18)
    const R=1.84+1.33*taper+1.34*rnd()
    const c=j%2?cyan:orchid
    const C=j%4?gold:pearl
    for(let i=0;i<128;i++){
      const u=i/128, d=1.65+u*(R-1.65), th=a+u*1.04
      point(d*cos(th),.84*d*sin(th),sin(th*2.9+u),d*cos(a),d*sin(a),-.46,c,C,.19*(1.-u),(.25+taper)*(1.-u),1.72,u+j*.073,5)
    }
  }
  for(let i=0;i<19800;i++){
    const x=fuzz()*14,y=fuzz()*10,z=6-rnd()*16
    const c=rnd()>.5?ice:violet
    const k=.055+.87*pow(rnd(),6)
    point(x,y,z,x,y,z,c,rnd()>.47?ice:gold,k,k,.95+1.5*rnd(),rnd(),6)
  }
  // A constellation of orbiting beacons resolves into the edges of the
  // central polyhedron. Each beacon becomes one corner or span of a rail.
  for(let j=0;j<36;j++){
    const side=j%2===0?1:-1, u=Math.floor(j*.5)/18
    const a=6.03*pow(1-u,1.32)-.29*u+.13
    const r=1.75+6.81*u
    const x=r*cos(a)*side, y=r*.61*sin(a)*side, z=.48*r*sin(a)*side
    const c=j%5===1?orchid:cyan, C=j%4===2?pearl:gold
    for(let i=0;i<760;i++){
      const v=i/760, q=Math.pow(rnd(),3)*(.19+.047*sin(j*81))
      const alpha=tau*v+j*.145
      const theta=(j+v)*tau/36
      const g=j%9, e=g===0?1.8:.57
      const d=1.105+.407*(i%2)+.009*fuzz()
      const b=d/(abs(cos(theta))+abs(sin(theta)))
      const star=pow(.5+.5*cos(4*alpha),23)
      const R=q*(1+2.6*star)
      const w=cos(alpha)*R, h=sin(alpha)*R
      point(x+w,y+h,z+q*fuzz(),.78*b*cos(theta),1.33*b*sin(theta),.036*fuzz(),
        c,C,.087+.31*star,e,2.09,u+q*.07,2)
    }
  }
  // A vertical aurora runs through the two vertices. The diamond's inner
  // cavity remains empty, apart from a tiny diffraction-limited source.
  for(let j=0;j<2;j++){
    const f=j===0?-1:1
    for(let i=0;i<4200;i++){
      const a=rnd()*tau, r=Math.pow(rnd(),1.5), v=pow(rnd(),2)
      const star=pow(.5+.5*cos(a*4),22)
      const d=r*(.025+.34*star)
      const x=d*cos(a),y=d*sin(a)
      const q=f*(1.95+v*3.6)
      const h=fuzz()*(.023+.19*v)
      point(x,y,f*.26*r,h,q,-.29+fuzz()*.29,ice,i%4?apricot:pearl,.084,.24*(1.-v),2.66,v,5)
    }
  }
  const geom=new THREE.BufferGeometry()
  for(const [name,array,stride] of [['position',dest,3],['origin',from,3],['dusk',dusk,3],['dawn',dawn,3],['flow',field,4]]){
    geom.setAttribute(name,new THREE.BufferAttribute(array.subarray(0,count*stride),stride))
  }
  return geom
}

const common = `
uniform float uTime, uCharge, uBlast, uOver, uTrans, uPulse;
uniform vec2 uTarget;
mat2 spin(float angle) {
  float c=cos(angle), s=sin(angle);
  return mat2(c,s,-s,c);
}
`

const fieldVS = common + `
attribute vec3 origin,dusk,dawn;
attribute vec4 flow;
uniform float uHeight,uProgress;
varying vec3 glow;
void main(){
  float t=uTime, phase=flow.x, seed=flow.y, layer=flow.z;
  float h=smoothstep(4.,5.,uProgress);
  float reveal=smoothstep(.03+seed*.026,.90+seed*.041,h);
  float sweep=smoothstep(5.,6.,uProgress);
  float l=length(position.xy);
  float k=clamp(.024*l+.003*seed,0.,.3);
  float split=smoothstep(k,.68+k,sweep);
  vec3 p=position;
  if(layer<1.5){
    float x=abs(p.x);
    p.z+=.094*x*sin(t*.88-x*.63+p.y*.32)+.16*sin(t*.66+p.y*1.81);
    p.y+=.053*x*sin(t*.75-.36*x)+.07*cos(t-.9*p.z);
    p.x*=.982+.037*cos(t*.75-p.y*.83);
  }else if(layer<2.5){
    p.z+=.12*cos(t*.87+p.y);
    p.xz=spin(.12*sin(.59*t))*p.xz;
  }else if(layer<4.5){
    p.xy=spin(t*(layer-3.5)*.165)*p.xy;
    p.xz=spin(.16*sin(t*.62+layer))*p.xz;
  }else if(layer<5.5){
    p.xy=spin(.05*sin(.4*t))*p.xy;
  }else{
    p.y+=sin(t*.38+phase*15.)*.31;
  }

  // Shear the accretion disk into sheets of current, keeping the near
  // surface near the viewer throughout the expansion.
  vec3 v=origin;
  float radius=length(v.xy);
  float a=atan(origin.y,origin.x)+.31*sin(phase*1.3)-t*.33;
  float diskR=2.08+radius*.76;
  vec3 disk=vec3(cos(a)*diskR,0.,sin(a)*diskR);
  disk.y=-.12*disk.z+.18*(seed-.5);
  disk.xy=spin(.13+.38*smoothstep(4.,4.7,uProgress))*disk.xy;
  v.xy=spin(.143+.094*sin(t*.32)+.043*sin(2.4*phase+.42*t))*v.xy;
  v.z+=.47*sin(.47*t+v.y*.39)+.156*sin(.81*t-v.x*.77);
  v.y+=.21*sin(.58*t+v.x*.72)+.067*cos(t*.71+v.z*1.75);
  v.xz=spin(.14*cos(.38*t))*v.xz;
  v.xy=spin(-.47*(1.-reveal))*v.xy;
  v=mix(disk,v*vec3(.932,.859,.61),reveal);

  // The edge of the transformation travels outwards from the central seal.
  // Twist the expanding strands as they turn, without resetting time.
  if(layer>1.5)split=layer<2.5?smoothstep(.027,.477,sweep):smoothstep(.1,.56,sweep);
  float arc=4.*split*(1.-split);
  float wave=sin(2.6*t-l*1.85+p.z);
  vec3 w=mix(v,p,split);
  w.z+=arc*(.31*sin(phase*7.)+.32*wave);
  // Fold the two currents around the seal before spreading the fans.
  // Neighbours share their fold angle to avoid an incoherent point cloud.
  float fold=0.;
  if(layer<1.5){
    float angle=abs(p.x)*.34-1.+.058*p.y;
    float r=2.34+.48*sin(phase*11.)+.24*abs(p.x)+.29*p.y;
    vec3 coil=vec3(sign(p.x)*r*vec2(cos(angle),sin(angle)),p.z*.61+sin(phase*5.)*.45);
    fold=smoothstep(.03,.45,split)*(1.-smoothstep(.56,.93,split));
    w=mix(w,coil,fold);
  }
  w.xy=spin(arc*(.19+.012*l))*w.xy;
  if(layer>5.5)w=p;
  w*=1.+uBlast*(.43+.13*wave+.25*seed)-uCharge*.33;
  w.xy=spin(uCharge*(.19+seed*.38)+uBlast*.46)*w.xy;
  w.z+=uCharge*.54*wave;
  w.xz=spin(uTarget.x*.117+.063*sin(.31*t))*w.xz;
  w.yz=spin(-uTarget.y*.097)*w.yz;
  vec4 view=modelViewMatrix*vec4(w,1.);
  float filament=pow(.5+.5*cos(19.*phase-3.92*t),14.);
  float pulse=.53+.13*uPulse+.91*filament+.15*sin(5.1*t+45.*seed);
  float d=flow.w*uHeight*.001*(12./max(3.,-view.z));
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(d*(1.+uBlast*.56+.22*filament),1.15,12.);
  vec3 c=mix(vec3(1.1,.31,.046)*length(dusk),dusk,smoothstep(.08,.76,h));
  c=mix(c,dawn,split*(1.-.63*fold))*(1.-.43*fold);
  float light=smoothstep(.012,.71,h)*(.28+.72*reveal);
  glow=c*light*pulse*min(1.,d*d)*(1.+uCharge*.74+uBlast*1.5);
}
`
const fieldFS=`
varying vec3 glow;
void main(){
  vec2 d=2.*gl_PointCoord-1.;
  float intensity=max(0.,1.-dot(d,d));
  gl_FragColor=vec4(glow*intensity*intensity,1.);
}
`

// Instanced triangular conductive shards spiral in from behind the skyline.
function debrisGeometry(){
  const rnd=seedRandom(701)
  const geom=new THREE.InstancedBufferGeometry()
  geom.setAttribute('position',new THREE.Float32BufferAttribute([
    -1,-.43,.16, .37,-.76,-.1, 1,.07,.21,
    -1,-.43,.16, 1,.07,.21, -.33,.84,-.4,
    -.33,.84,-.4, 1,.07,.21, .37,-.76,-.1
  ],3))
  const entropy=[]
  for(let j=0;j<32768;j++)entropy.push(rnd(),rnd(),rnd(),rnd())
  geom.setAttribute('entropy',new THREE.InstancedBufferAttribute(new Float32Array(entropy),4))
  geom.instanceCount=32768
  return geom
}
const debrisVS=common+`
attribute vec4 entropy;
varying vec3 glow;
varying vec3 local;
void main(){
  float t=uTime;
  float strand=floor(entropy.x*13.);
  float f=fract(entropy.y+t*(.026+.016*entropy.w));
  float a=2.4*strand+f*5.3+t*.54+uBlast*.72+entropy.w*.28;
  float r=(2.82+f*6.7+.7*entropy.z)*(1.52-.52*uOver-.44*uCharge+.65*uBlast);
  // Preserve each shard's orbital phase. Neighbouring strands fall at
  // different rates, then bank together into the plane of the hot gas.
  float fall=smoothstep(.025+.21*f,.81+.16*f,uTrans);
  float bank=smoothstep(.12,.88,uTrans);
  a+=fall*(2.1+1.91*(1.-f)+.27*sin(strand));
  r=mix(r,1.78+f*2.48+.63*entropy.z,fall);
  vec3 center=vec3(r*cos(a),r*.82*sin(a)+.32,-.77+2.55*sin(a*2.+strand)+entropy.z*4.-2.);
  center.y=mix(center.y,.14*r*sin(a)+.39*(entropy.z-.5),bank);
  center.z=mix(center.z,r*sin(a),bank);
  center.xy=spin(.14*bank)*center.xy;
  local=position;
  float size=.006+.009*entropy.x+.097*pow(entropy.w,20.);
  vec3 v=position*vec3(size*2.,size,size);
  v.yz=spin(t*2.43+19.*entropy.x)*v.yz;
  v.xz=spin(t*.92+27.*entropy.w)*v.xz;
  v.xy*=vec2(1.+2.6*fall,1.-.6*fall);
  v.xy=spin(a+1.57+.41*sin(strand+t))*v.xy;
  vec3 rgb=mix(vec3(.032,.47,1.),vec3(1.,.009,.10),step(.59,entropy.z));
  rgb=mix(rgb,vec3(1.42,.19+.44*fall,.06),smoothstep(.01,.44,uTrans));
  float k=pow(.5+.5*sin(44.*entropy.z+t*4.+a),7.);
  glow=(mix(rgb,vec3(.79,.9,1.),.21)*(.043+k*.87)+rgb*uPulse*.06)*
         (1.+uBlast*4.)*smoothstep(.0,.67,uOver)*(1.-smoothstep(.22,.86,uTrans))*
         smoothstep(.0,.17,f)*(1.-smoothstep(.81,1.,f));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(v+center,1.);
}
`
const debrisFS=`
varying vec3 glow,local;
void main(){
  gl_FragColor=vec4(glow*(.26+smoothstep(.25,.54,abs(local.y)+.27*abs(local.x))*1.8),1.);
}
`
export function createAscension(scene){
  const uniforms = {
    uTime:{value:0},uOver:{value:0},uTrans:{value:0},uPulse:{value:0},
    uCharge:{value:0},uBlast:{value:0},uHeight:{value:1080},uProgress:{value:0},
    uTarget:{value:new THREE.Vector2()}
  }
  const material=(vertexShader,fragmentShader)=>new THREE.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending
  })
  const sculpture=new THREE.Points(fieldGeometry(),material(fieldVS,fieldFS))
  const shards=new THREE.Mesh(debrisGeometry(),material(debrisVS,debrisFS))
  sculpture.frustumCulled=shards.frustumCulled=false
  sculpture.visible=shards.visible=false
  sculpture.renderOrder=shards.renderOrder=6
  scene.add(sculpture,shards)
  return s=>{
    uniforms.uTime.value=s.t
    uniforms.uOver.value=s.overload
    uniforms.uTrans.value=s.transcend
    uniforms.uCharge.value=s.charge
    uniforms.uPulse.value=s.pulse
    uniforms.uBlast.value=s.blast
    uniforms.uHeight.value=s.height
    uniforms.uTarget.value.set(s.mx,s.my)
    uniforms.uProgress.value=s.progress
    sculpture.visible=s.progress>4.
    shards.visible=s.overload>.004&&s.transcend<.86
    shards.geometry.instanceCount=s.quality<.58?16384:32768
  }
}
