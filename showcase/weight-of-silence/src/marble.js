import * as T from 'three'
import data from '../assets/david.bin'

export function monument(u){
 const geometry=new T.BufferGeometry()
 const [nv,ni]=new Uint32Array(data.buffer,data.byteOffset,2)
 const packed=new T.InterleavedBuffer(new Int16Array(data.buffer,data.byteOffset+8,13*nv),13)
 const p=new Float32Array(nv*3)
 for(let i=0;i<nv;i++)for(let j=0;j<3;j++)p[i*3+j]=packed.array[i*13+j]*(6/32767)
 geometry.setAttribute('position',new T.BufferAttribute(p,3))
 const attr=(name,n,start)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(packed,n,start,true))
 attr('normal',3,3);attr('cavity',1,6);attr('impulse',4,7);attr('delay',1,11);attr('edge',1,12)
 geometry.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,data.byteOffset+8+Math.ceil(nv*26/4)*4,ni),1))
 const stone=new T.MeshStandardMaterial({roughness:.73,envMapIntensity:.38})
 stone.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  const uniforms=`
   uniform float split,impact,travel,time,other;
   varying vec3 objectP,facet;
   varying vec2 cut;
  `
  s.vertexShader=uniforms+`
   attribute vec4 impulse;
   attribute float cavity,delay,edge;
  `+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position;
   float open=max(split-delay*.7,.0);
   float spread=.021+.51*open+2.55*smoothstep(.31,.51,travel);
   float mask=smoothstep(-.45,.35,position.z);
   float strength=(.1+smoothstep(.0,.32,split))*.032;
   transformed.x+=impulse.x*(.038+spread)+impulse.y*(strength+open*.49);
   transformed.yz+=impulse.zw*(.023+.29*open);
   transformed.y+=sin(time*.74+delay*65.)*impact*.08;
   transformed.x+=mask*impulse.x*(impact*.085+.013*sin(time*.55));
   objectP=position;facet=normal;cut=vec2(cavity,edge);
  `)
  s.fragmentShader=uniforms+`
    uniform sampler2D vein,fissure;
    vec3 stoneAt(vec3 pos,vec3 n){
     vec3 w=pow(abs(normalize(n)),vec3(4.));w/=dot(w,vec3(1.));
     return texture2D(vein,pos.yz).rgb*w.x+texture2D(vein,pos.xz).rgb*w.y+texture2D(vein,pos.xy).rgb*w.z;
    }
    vec3 bump(vec3 p,vec3 norm,float h){
     vec3 dx=dFdx(p),dy=dFdy(p),u=cross(dy,norm),v=cross(norm,dx);
     float det=dot(dx,u);
     return normalize(abs(det)*norm-sign(det)*(dFdx(h)*u+dFdy(h)*v));
    }
  `+s.fragmentShader
  .replace('#include <color_fragment>',`
   if(travel>.227 && objectP.z<.3)discard;
   vec3 veins=stoneAt(objectP*.228+.41,facet);
   vec3 pore=stoneAt(objectP*1.36+.225,facet);
   float detail=texture2D(fissure,.5+objectP.xy*.1).r;
   float trace=detail*smoothstep(1.65,2.3,objectP.z);
   float front=.22+split*7.3;
   float line=trace*(1.-smoothstep(front-.37,front,length(objectP.xy)));
   float wear=clamp(veins.g*.92+.17,.02,1.);
   float occlusion=pow(clamp(cut.x,.02,1.),1.55);
   float edgeShade=smoothstep(.001,.12,cut.y);
   diffuseColor.rgb=vec3(1.,.974,.913)*wear*(.71+.35*pore.g)*mix(.16,1.,occlusion);
   diffuseColor.rgb*=1.-.93*line;
   diffuseColor.rgb*=mix(vec3(1.),vec3(.19,.12,.09),edgeShade);
  `).replace('#include <normal_fragment_maps>',`
    normal=bump(-vViewPosition,normal,.005*(veins.g+.39*pore.g)*(1.+edgeShade*7.));
  `).replace('#include <opaque_fragment>',`
    float sss=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=sss*vec3(.11,.073,.035)*occlusion;
    float burn=(.38+1.12*split+4.1*impact)*exp(-abs(objectP.y-.22)*.78);
    outgoingLight+=vec3(1.4,.43,.17)*line*impact;
    float ember=smoothstep(.0,.9,cut.y)*burn*step(-.1,objectP.z)*(1.-smoothstep(.225,.402,travel)*.90)*(.075+1.18*veins.g*veins.g);
    outgoingLight+=vec3(1.93,.66,.21)*ember;
    outgoingLight*=1.-smoothstep(.29,.425,travel)*.96;
    #include <opaque_fragment>
  `)
 }
 const head=new T.Mesh(geometry,stone)
 head.name='KAS2232';head.frustumCulled=false
 return head
}

export function quarry(u){
 const geom=new T.IcosahedronGeometry(1,2)
 const pos=geom.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const k=1+.26*Math.sin(7*x+y*14-z*19)
  pos.setXYZ(i,x*k*.66,y*k,z*k*.78)
 }
 geom.computeVertexNormals()
 const material=new T.MeshStandardMaterial({color:0xb9b3a6,roughness:.85,flatShading:true})
 const rocks=new T.InstancedMesh(geom,material,475)
 rocks.frustumCulled=false
 const o=new T.Object3D(),a=[]
 let seed=517
 const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let i=0;i<rocks.count;i++){
  a.push([rand(),rand(),rand(),rand(),rand(),rand(),rand()])
 }
 function draw(t,p,surge,age,inside){
  for(let i=0;i<a.length;i++){
   let [r,k,j,h,w,y,l]=a[i]
   let size=0
   if(i<172){
    const theta=6.28*r
    const reach=4.+k*1.85
    o.position.set(Math.cos(theta)*reach+.49,5.71+Math.sin(theta)*reach*.86+.18*Math.sin(t*.29+j*22),-1+j*3)
    if(o.position.y<1.22)o.position.y+=1.55
    size=(.012+.18*h**5)*(Math.cos(theta)<-.15?.36:1)
    if(i<40){
     o.position.set(.35+1.55*(k-.5),4.7+3*r,3.34+j*.6)
     size*=.56
    }
   }else if(i<310){
    const s=Math.max(age,0),dx=(w-.4)*6
    o.position.set(dx*s+.1,5.7+(r-.48)*2+(j-.2)*s*4.-s*s*.77,3.25+k*s*3)
    size=age>=0?(.009+h**2*.12)*Math.max(0,1.-s*.29):0
   }else{
    const d=1.4+k*1.8,alpha=r*6.28+t*.019
    o.position.set(Math.cos(alpha)*d,5.6+Math.sin(alpha)*d,-2.-j*11.)
    size=(.009+.09*h*h)*T.MathUtils.smoothstep(p,.27,.5)
   }
   o.scale.setScalar(size)
   o.rotation.set(k*8+t*.16*r,j*12+t*.085,r+t*.175*w)
   o.updateMatrix()
   rocks.setMatrixAt(i,o.matrix)
  }
  rocks.instanceMatrix.needsUpdate=true
  rocks.visible=p<.725
 }
 return {rocks,draw}
}

// Negative space inside the cast. Uneven strata compress to a throat and dilate
// towards the reverse sea. The fragment lighting uses the true surface gradient.
export function throat(u){
 const n=256,m=178,angles=[],seeds=[],index=[]
 for(let j=0;j<=m;j++){
  const s=j/m
  for(let i=0;i<n;i++){
   const a=Math.PI*2*i/n
   angles.push(Math.cos(a),Math.sin(a),s)
   const ripple=(a,f)=>Math.sin(a*f+Math.cos(s*11)*f*.045+s*(f*.5))
   const k=ripple(a,7)*.091+ripple(a,11)*.07+ripple(a,17)*.04+ripple(a,34)*.026+ripple(a,23)*.017
   const line=s*13.2+Math.sin(a*3.+s*12)*.32+Math.cos(a*7+s*18)*.23
   let seam=line-Math.floor(line)
   seeds.push(k+.017*Math.sin(i*7347.13+j*9073.8)+.075*seam,line)
   let p=i+j*n,q=(i+1)%n+j*n
   if(j<m)index.push(p,q,p+n,p+n,q,q+n)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(angles,3))
 g.setAttribute('layer',new T.Float32BufferAttribute(seeds,2))
 g.setIndex(index)
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
  vertexShader:`
   attribute vec2 layer;
   uniform float travel,bob,time;
   varying vec3 wp;
   varying vec2 detail;
   void main(){
    float s=position.z;
    float extent=smoothstep(.465,.65,travel);
    float r=1.08+.46*s+.83*pow(1.-s,8.)+extent*(.25+s*1.34);
    r*=1.+layer.x;
    vec2 axis=position.xy;
    axis.x*=.74+.24*s+.15*sin(9.*s);
    axis.y*=1.+.25*cos(s*16.);
    vec2 center=vec2(.12*sin(s*9.),5.61+bob+.17*cos(s*13.)+s*(.65-1.12*extent));
    wp=vec3(center+axis*r,2.17-s*14.+layer.x*.54);
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    detail=vec2(layer.y,s);
   }`,fragmentShader:`
   varying vec3 wp;
   varying vec2 detail;
   uniform float travel,time;
   uniform sampler2D vein;
   void main(){
    vec3 norm=normalize(cross(dFdx(wp),dFdy(wp)));
    vec3 coord=wp*vec3(.55,.58,.52);
    vec3 w=abs(norm);w*=w;w/=dot(w,vec3(1.));
    float stone=dot(w,vec3(texture2D(vein,coord.yz).g,texture2D(vein,coord.xz).g,texture2D(vein,coord.xy).g));
    float stratum=fract(detail.x+stone*.056);
    float seam=pow(abs(stratum*2.-1.),26.);
    float rim=pow(abs(norm.z),3.);
    float a=detail.y;
    float flame=.13+.81*pow(.5+.5*sin(detail.x*2.465+time*.73+wp.y*2.+stone*2.),4.);
    float window=smoothstep(.61,1.,a);
    float nearFire=exp(-a*7.);
    vec3 amber=vec3(1.,.36,.12);
    vec3 salt=vec3(.17,.24,.34);
    vec3 shade=mix(salt*.28,amber*.38,nearFire);
    shade*=mix(.085,1.,rim)*stone;
    shade+=amber*(.84*nearFire+window*.34)*(rim+.05)*stone;
    shade+=vec3(1.25,.52,.175)*seam*flame*stone*(.34+window+nearFire);
    shade+=vec3(.014,.017,.029)*a;
    gl_FragColor=vec4(shade,1.);
   }`})
 const mesh=new T.Mesh(g,mat)
 mesh.frustumCulled=false
 return mesh
}

// A tracing of hairline fractures follows the pressure front along the cheek.
// The large moving edges themselves are cut directly into the scanned mesh.
export function tracery(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1536
 const c=canvas.getContext('2d')
 c.fillStyle='black';c.fillRect(0,0,1536,1536)
 c.translate(768,768);c.scale(153,153)
 c.strokeStyle='white'
 let seed=203
 function random(){return ((seed=Math.imul(seed,48271)>>>0)/4294967296)}
 function line(x,y,angle,length,depth){
  const steps=10+Math.round(length*26)
  let bearing=angle
  for(let i=0;i<steps;i++){
   const k=i/steps
   const a=bearing+.98*(random()-.5)
   const x1=x+Math.cos(a)*length/steps,y1=y+Math.sin(a)*length/steps
   c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=.002+.0037*depth*(1.-k)*(.6+random());c.stroke()
   if(depth>0&&random()<.11)line(x1,y1,bearing+Math.sign(random()-.5)*(.38+.89*random()),length*.42*(1.-k*.5),depth-1)
   bearing+=(random()-.5)*.35+.13*(angle-bearing)
   x=x1;y=y1
  }
 }
 for(const args of [[-.35,-.45,-2.68,1.23],[-.24,-.58,-.57,1.55],[-.4,-.85,-2.48,.91],[-.47,-.83,.27,1.78],[.28,.93,1.78,.98],[.49,1.11,.35,1.48],[-.13,.24,2.7,1.08],[-.09,.21,-.12,1.7],[-.3,-1.88,-1.85,.99]])line(...args,2)
 return new T.CanvasTexture(canvas)
}
