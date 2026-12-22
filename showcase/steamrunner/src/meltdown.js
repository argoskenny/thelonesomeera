import * as T from 'three'
import {randomStream} from './cityMaterials.js'

const {clamp,smoothstep}=T.MathUtils,pi=Math.PI
// A bank of soft spherical, backlit billows. Individual ramps control the
// ignition front, soot and cooling. Reuse the same filtered turbulence volume
// for the smaller lateral detonations and the rising column.
function fireMaterial(){
 const rand=randomStream(8492)
 const noise=new T.DataTexture(Uint8Array.from({length:256*256*4},()=>rand()*255),256,256)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter
 noise.generateMipmaps=noise.needsUpdate=true
 return new T.ShaderMaterial({
   depthWrite:false,transparent:true,uniforms:{turbulence:{value:noise}},
   vertexShader:`attribute vec3 phase;
   varying vec3 f;
   varying vec2 p;
   void main(){
     f=phase;
     vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     p=position.xy*2.;
     v.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
     gl_Position=projectionMatrix*v;
   }`,
   fragmentShader:`uniform sampler2D turbulence;
    varying vec3 f;
    varying vec2 p;
    float cloud(vec2 uv){
      vec2 w=uv*0.013;
      mat2 m=mat2(1.71,1.27,-1.27,1.71);
      float u=texture2D(turbulence,w).r*.453;
      w=m*w;u+=texture2D(turbulence,w).b*.264;
      w=m*w;u+=texture2D(turbulence,w).g*.156;
      w=m*w;u+=texture2D(turbulence,w).r*.084;
      w=m*w;u+=texture2D(turbulence,w).a*.043;
      return u;
    }
    void main(){
      float r=length(p);
      if(r>=1.)discard;
      float age=f.x;
      vec2 uv=p*(1.22+r*.78)+vec2(f.y,-age*.63);
      float k=cloud(uv+vec2(age*.18,0.));
      float q=cloud(1.94*uv+vec2(k*1.65,k*1.19+age*.46));
      float edge=r+.65*(k-.5)+.59*(q-.5);
      float mask=(1.-smoothstep(.58,.84,edge))*(1.-smoothstep(.84,1.,r));
      float heat=f.z+(.48-q)*1.23+(.53-k)*.53-r*.42-p.y*.14;
      float rim=pow(max(.0,dot(normalize(vec3(p,sqrt(1.01-r*r))),vec3(-.4,-.8,.45))),3.);
      vec3 soot=mix(vec3(.016,.009,.011),vec3(.146,.108,.099),k*k+rim*.74);
      vec3 c=mix(soot,vec3(.74,.056,.002),smoothstep(-.1,.37,heat));
      c=mix(c,vec3(3.1,.287,.009),smoothstep(.32,.59,heat));
      c=mix(c,vec3(5.,1.09,.039),smoothstep(.56,.86,heat));
      c=mix(c,vec3(7.,3.21,.48),smoothstep(.83,1.24,heat));
      c+=vec3(.22,.044,.002)*rim*max(.0,f.z);
      gl_FragColor=vec4(c,mask*(1.-smoothstep(3.7,5.6,age)));
    }`
 })
}
export function createMeltdown(parent){
 const group=new T.Group()
 group.name='Meltdown • secondary detonations';parent.add(group)
 const random=randomStream(65242),signed=()=>random()*2-1
 const clouds=[]
 function ignite(at,x,y,z,size,heat,up=6,vx=0){
   clouds.push({at,x,y,z,size,heat,up,vx,vz:signed()*2,seed:random()*16})
 }
 // Each demolition wave travels farther along the wings.
 for(const side of [-1,1]){
   for(let i=0;i<4;i++){
     const delay=.21+i*.314+(side>0?.12:0)
     const x=side*(18+i*11.3)
     ignite(delay,x,10+random()*16,-9,19+3*i,1.29,7,side*6)
     ignite(delay+.18,x,0,-9,22,1.17,4,side*3)
     ignite(delay+.31,x,38+i*3,-6,16+random()*10,1.13,9,side*5)
     ignite(delay+1.16,x,20,-10,23,1.16,6,side*4)
   }
 }
 for(let j=0;j<12;j++){
   const a=j*pi/6,r=8+random()*9
   ignite(.08+j*.035,Math.cos(a)*r,18+Math.sin(a)*r,-9+signed()*2,20+random()*15,1.28,5+random()*5,Math.cos(a)*6.5)
 }
 ignite(0,0,20,-10,36,1.42,13)
 ignite(.04,0,5,-13,27,1.41,7)
 // A second, larger eruption follows the shock front, then the cap rolls up.
 for(let i=0;i<34;i++){
   const x=signed()
   ignite(.53+i*.101,34*x,11+random()*19,-2+signed()*9,23+random()*20,1.37+signed()*.16,11+random()*8,x*6)
 }
 for(let j=0;j<22;j++)ignite(1.17+j*.169,signed()*47,-4+random()*9,-11+signed()*9,14+random()*15,1.25,5+random()*7,signed()*5)
 for(let j=0;j<16;j++)ignite(1.73+j*.162,signed()*23,42+random()*8,4+signed()*7,26+random()*15,1.27,9+random()*6,signed()*5)
 for(let j=0;j<19;j++){
   const side=j%2?1:-1
   ignite(1.58+j*.18,side*(14+random()*39),random()*19+3,-22,13+random()*12,1.17,7+random()*6,side*4)
 }
 for(let j=0;j<11;j++)ignite(2.22+j*.24,signed()*14,36+random()*13,-11,23+random()*18,1.24,11+random()*7,signed()*4)
 const geometry=new T.PlaneGeometry()
 const attr=new T.InstancedBufferAttribute(new Float32Array(clouds.length*3),3)
 geometry.setAttribute('phase',attr)
 const fire=new T.InstancedMesh(geometry,fireMaterial(),clouds.length)
 fire.frustumCulled=false;fire.renderOrder=4;group.add(fire)
 const dir=new T.Vector3(),object=new T.Object3D()
 const bits=Array.from({length:790},(_,j)=>{
   const side=signed(),fast=j>114
   return {x:side*43,y:random()*29-2,at:random()*2.75+Math.abs(side)*.35,
    vx:side*(random()*29+7)+signed()*12,vy:random()*51+7,vz:-random()*38-6,
    width:fast?.024+random()*.051:.23+random()*.6,
    len:fast?.6+random()*2.2:1+random()*3.85,fast}
 })
 const sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:new T.Color(7,1.85,.12)}),bits.length)
 const scrap=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0x4c372d,metalness:.7,roughness:.46}),115)
 const rings=[0,1].map(i=>{
   const ring=new T.Mesh(new T.TorusGeometry(1,i?.019:.008,8,92),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:new T.Color(3,1.2,.64)}))
   ring.rotation.x=i?1.51:.13;ring.position.set(0,i?9:17,-13);ring.renderOrder=6
   return ring
 })
 group.add(sparks,scrap,...rings)
 sparks.frustumCulled=scrap.frustumCulled=false
 // Reuse one lamp throughout the sequence to light the ship rails and brick.
 const light=new T.PointLight(0xff8731,0,175);light.position.set(0,14,-16)
 parent.add(light)
 const live=[]
 return (time,cam,quality,reduced)=>{
   group.visible=time>-.05
   light.intensity=0
   if(!group.visible)return 0
   const t=Math.max(0,time),flash=Math.exp(-t*9.37)+(t>1.28?.17*Math.exp(-(t-1.28)*5.7):0)
   light.intensity=(21800*flash+5500*(1+.15*Math.cos(t*14)))*(reduced?.38:1)
   live.length=0
   for(const c of clouds){
     const u=t-c.at
     if(u<0||u>=5.6)continue
     const drift=Math.log1p(u)
     c.a=u;c.px=c.x+drift*c.vx;c.py=c.y+u*c.up;c.pz=c.z-(1-Math.exp(-u*2))*10+u*c.vz
     live.push(c)
   }
   live.sort((a,b)=>b.pz-a.pz)
   for(let i=0;i<live.length;i++){
     const c=live[i],a=c.a
     const d=c.size*(.08+.99*(1-Math.exp(-a*6.14))+.21*Math.log1p(a))*1.82
     object.position.set(c.px,c.py,c.pz)
     object.scale.set(d,d*(.85+.14*Math.sin(c.seed)),1)
     object.rotation.set(0,0,0);object.updateMatrix();fire.setMatrixAt(i,object.matrix)
     attr.setXYZ(i,a,c.seed,c.heat-.69*a-.133)
   }
   fire.count=live.length;fire.instanceMatrix.needsUpdate=attr.needsUpdate=true
   let n=0,k=0
   for(let i=0;i<(quality===0?380:bits.length);i++){
     const b=bits[i],a=t-b.at
     if(a<0||a>4)continue
     object.position.set(b.x+a*b.vx,b.y+a*(b.vy-15*a),-13+b.vz*a)
     dir.set(b.vx,b.vy-30*a,b.vz)
     if(b.fast)object.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,dir.normalize())
     else object.rotation.set(4*a+i,a*3,7*a+3*i)
     object.scale.set(b.width,b.len,b.width);object.updateMatrix()
     if(b.fast)sparks.setMatrixAt(n++,object.matrix)
     else scrap.setMatrixAt(k++,object.matrix)
   }
   sparks.count=n;scrap.count=k;sparks.instanceMatrix.needsUpdate=scrap.instanceMatrix.needsUpdate=true
   rings.forEach((ring,i)=>{
     const a=t-.17*i
     ring.visible=a>0&&a<1.36
     ring.scale.setScalar(1+Math.max(a,0)*88)
     ring.material.opacity=(1-smoothstep(a,.11,1.2))*.51
   })
   return clamp(flash*(reduced?.29:1),0,1)
 }
}
