import * as T from 'three'
import { street } from './street.js'
import {districts,wrecks,furniture,firesites} from './districts.js'
import { fires } from './fires.js'

const {PI,abs,sin,cos,max,min}=Math
const V=(...a)=>new T.Vector3(...a)
const cars=[...wrecks,
  {x:-4.35,z:14.9,yaw:2.47}, {x:4.7,z:3.3,yaw:1.25},
  {x:-4.9,z:-8.8,yaw:.57},{x:7.4,z:-18,yaw:-.54},
  {x:-10.8,z:-30,yaw:1.19},{x:12.6,z:-32,yaw:2.27}
]
const posts=[
  [-6.1,24,.09],[-6.7,9,.25],[-6.25,-7,-.11],[8,-13,.23],[13,-28,-.16],
  [6.35,24],[6.4,11],[-6.4,3],[6.25,-4],[-6.85,-13],[-13.9,-23],[13.9,-22],[-7.7,-36],[8.6,-35]
].map(([x,z,lean])=>({x,z,kind:lean?'pole':'lamp',lean:lean||0})).concat(furniture)
export const blazes=[...firesites,
  {x:-5.08,z:15.92,y:.73,size:1.02},{x:7.83,z:3.45,y:.13,size:.58},
  {x:3.58,z:2.92,y:.8,size:.54},{x:-6.6,z:-7,y:.096,size:.63},
  {x:7.95,z:-18.94,y:.77,size:1.38},{x:-10.7,z:-30,y:.81,size:1.08},
  {x:-12,z:-12.22,y:6.35,size:1.25},{x:14,z:-35,y:.07,size:1.2},
  {x:10.15,z:-37.8,y:8.56,size:1.06},{x:-6.7,z:30,y:.1,size:.78}
]
// Batch the architectural surfaces by material. Every vertex uses the same
// metres-to-UV projection as its neighbours, including broken wall edges.
class Batch {
  constructor(material){this.mat=material;this.v=[];this.c=[];this.uv=[];this.idx=[]}
  quad(a,b,c,d,col=0xffffff,l=0,r=1,lo=0,hi=1,shade=1){
    const i=this.v.length/3
    this.v.push(...a,...b,...c,...d)
    this.uv.push(l,lo,r,lo,r,hi,l,hi)
    const color=new T.Color(col)
    for(const s of [shade,shade,1,1])this.c.push(color.r*s,color.g*s,color.b*s)
    this.idx.push(i,i+1,i+2,i+2,i+3,i)
  }
  box(x,y,z,w,h,d,col=0xffffff,yaw=0,rx=0,rz=0,scale=3.8){
    const q=new T.Quaternion().setFromEuler(new T.Euler(rx,yaw,rz,'YXZ'))
    const p=(a,b,c)=>V(a*w*.5,b*h*.5,c*d*.5).applyQuaternion(q).add(V(x,y,z)).toArray()
    const a=p(-1,-1,1),b=p(1,-1,1),c=p(1,1,1),e=p(-1,1,1)
    const A=p(-1,-1,-1),B=p(1,-1,-1),C=p(1,1,-1),E=p(-1,1,-1)
    const u=(x+z)*.317,v=(y-h*.5)/scale
    const f=(a,b,c,d,w,h,s=.72)=>this.quad(a,b,c,d,col,u,u+w/scale,v,v+h/scale,s)
    f(a,b,c,e,w,h);f(b,B,C,c,d,h);f(B,A,E,C,w,h);f(A,a,e,E,d,h)
    f(e,c,C,E,w,d,1);f(A,B,b,a,w,d)
  }
  flush(scene,cast=true){
    const geo=new T.BufferGeometry()
    for(const [k,a,n] of [['position',this.v,3],['color',this.c,3],['uv',this.uv,2]])geo.setAttribute(k,new T.Float32BufferAttribute(a,n))
    geo.setIndex(this.idx);geo.computeVertexNormals()
    this.mat.vertexColors=true
    const mesh=new T.Mesh(geo,this.mat)
    mesh.receiveShadow=true;mesh.castShadow=cast;scene.add(mesh)
    this.v=this.c=this.idx=this.uv=null
  }
}

async function textures(){
  const loader=new T.TextureLoader()
  const artBase=(import.meta.env?.BASE_URL??'/')+'art/'
  const assets={}
  await Promise.all(['stones','brick','sky','residence','church','facade','shops','station','mill'].map(async k=>{
    const tex=await loader.loadAsync(artBase+k+'.webp')
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=8;tex.wrapS=tex.wrapT=T.RepeatWrapping
    assets[k]=tex
  }))
  return assets
}
function backdrop(scene,map){
  // Project one continuous disk onto the upper hemisphere. The duplicated
  // meridian and all vertices at the zenith now sample identical texels.
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const g=new T.SphereGeometry(99,128,64)
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const horizontal=Math.hypot(x,z)
    const radius=Math.atan2(horizontal,Math.max(0,y))*2/PI
    const scale=horizontal>1e-6?radius/horizontal:0
    const north=-z*scale
    uv.setXY(i,.472+.46*x*scale,.604-.456*north-.074*north*north)
  }
  const dome=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,toneMapped:false}))
  scene.add(dome)
  return dome
}
function pavement(scene,tex,occlusion){
  const floor=new T.PlaneGeometry(165,110)
  floor.rotateX(-PI/2)
  const paving=tex.stones
  paving.repeat.set(36,24)
  const mat=new T.MeshStandardMaterial({map:paving,bumpMap:paving,bumpScale:.075,roughness:.42})
  // Local ambient occlusion and rain streaks live in a separate world UV set.
  // Wet variations modulate both stone reflectance and reflected skylight.
  mat.onBeforeCompile=shader=>{
    shader.uniforms.occ={value:occlusion}
    shader.vertexShader='varying vec3 pos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npos=position;')
    shader.fragmentShader='uniform sampler2D occ; varying vec3 pos;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 worldUV=pos.xz*vec2(1./144.,-1./96.)+vec2(.5,.5);
      vec3 ao=texture2D(occ,worldUV).rgb;
      float n=texture2D(map,vMapUv*.222+vec2(.04)).r;
      float worn=texture2D(map,vMapUv*.51).g;
      float wet=smoothstep(.08,.23,n+.65*worn);
      diffuseColor.rgb*=ao*(.58+.6*wet);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.68,.2,wet);
    `).replace('#include <opaque_fragment>',`
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      vec3 wdir=inverseTransformDirection(reflected,viewMatrix);
      float light=pow(max(0., dot(wdir,normalize(vec3(.12,.24,-1.)))),9.);
      float ripple=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      outgoingLight+=ao*wet*ripple*(.1*vec3(.67,.78,.86)+light*vec3(.75,.61,.42));
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.Mesh(floor,mat)
  mesh.receiveShadow=true;scene.add(mesh)
}

export async function town(scene){
  const tex=await textures()
  let seed=6723
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const R=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)]
  const solids=[]
  const solid=(x,z,w,d,h,yaw=0)=>solids.push({x,z,w,d,h,yaw})
  const oc=document.createElement('canvas')
  oc.width=2880;oc.height=1920
  const ctx=oc.getContext('2d')
  ctx.fillStyle='#fefefe';ctx.fillRect(0,0,oc.width,oc.height)
  function shade(x,z,w,d,a=.7,yaw=0){
    ctx.save();ctx.translate((x+72)*20,(z+48)*20);ctx.rotate(-yaw);ctx.scale(w*10,d*10)
    const gr=ctx.createRadialGradient(0,0,0,0,0,1)
    gr.addColorStop(0,'rgba(8,6,4,'+a+')');gr.addColorStop(.5,'rgba(9,8,6,'+a*.69+')');gr.addColorStop(1,'rgba(21,17,12,0)')
    ctx.fillStyle=gr;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  scene.fog=new T.FogExp2(0x98928b,.015)
  const dome=backdrop(scene,tex.sky)
  const hemi=new T.HemisphereLight(0xd0e1f6,0x9c9488,1.91)
  const sun=new T.DirectionalLight(0xffe1ba,3.72)
  sun.position.set(42.5,80,-70);sun.target.position.set(0,0,0)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-73,right:73,top:72,bottom:-60,near:.2,far:194})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.00022;sun.shadow.normalBias=.038
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
  scene.add(hemi,sun,sun.target)
  const stoneMat=(map,scale=.065)=>new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:scale,roughness:.83})
  const stone=new Batch(stoneMat(tex.brick))
  const plain=new Batch(new T.MeshStandardMaterial({roughness:.78}))
  function facade(map){
    const mat=stoneMat(map,.075)
    mat.onBeforeCompile=shader=>{
      shader.uniforms.grit={value:tex.brick}
      shader.fragmentShader='uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 micro=texture2D(grit,vMapUv*vec2(12.,16.)).rgb;
        diffuseColor.rgb *= mix(vec3(1.),.65+micro*1.8,.75*(1.-smoothstep(1.,9.,length(vViewPosition))));
      `)
    }
    return new Batch(mat)
  }
  const shops=facade(tex.facade),homes=facade(tex.residence),gothic=facade(tex.church)
  const curb=new Batch(stoneMat(tex.brick,.035))
  const palette=[0xdad0c0,0xdadce0,0xd6dbd5,0x9e9891,0xe3e1d3]
  // Rows of carved stone, broken shopfronts, hollow gables and exposed rafters.
  function building(x,z,yaw,w,h,id){
    const s=sin(yaw),c=cos(yaw)
    const pt=(a,y,b)=>[x+a*c+b*s,y,z-a*s+b*c]
    const box=(m,a,y,b,W,H,D,col,rx=0,rz=0)=>m.box(...pt(a,y,b),W,H,D,col,yaw,rx,rz)
    const half=w/2,col=pick(palette),ruin=id%3===1
    solid(x-4*s,z-4*c,w,8,h,yaw)
    shade(x,z,w*1.68,6,.87,yaw)
    // A ragged top profile cut through the plastered facade.
    const N=54,offset=R(.18,.85),height=[]
    for(let i=0;i<=N;i++){
      const loss=max(0,1-abs(i/N-offset)*R(2.4,4))*(ruin?.62:.23)
      height.push(h*(1-loss*(.78+rand()*.22)))
    }
    const face=(batch,low,high,full=false)=>{
      for(let i=0;i<N;i++){
        const u=i/N,v=(i+1)/N,L=w*u-half,H=w*v-half,a=min(high,height[i]),b=min(high,height[i+1])
        const l=full?u:.004+u*.992,r=full?v:.004+v*.992
        const k=batch.v.length/3
        batch.quad(pt(L,low,0),pt(H,low,0),pt(H,b,0),pt(L,a,0),col,l,r,low/h,b/h,low===0?.73:.93)
        batch.uv[(k+3)*2+1]=a/h
      }
    }
    if(id===4&&z>0){face(shops,0,h)}
    else if(id%2===0){face(homes,0,h*.32);face(shops,h*.32,h)}
    else face(homes,0,h)
    // Set back the burned interior from the street wall.
    box(stone,0,h*.32,-4.08,w-.12,h*.64,7.54,0x524c47)
    for(const a of [-1,1]){
      box(stone,a*(half-.14),h*.44,-4.03,.25,h*.88,8,0xbdb9ae)
      box(plain,a*(half-.29),h*.425,.065,.086,h*.85,.1,0x393a37)
      for(let j=0;j<4;j++)box(plain,a*(half-.29),h*(.07+j*.21),.073,.125,.13,.128,0x565452)
    }
    for(const floor of [.318,.548,.776,.99]){
      let start=-1
      for(let i=0;i<=N;i++){
        if(height[i]/h>floor&&i<N){if(start<0)start=i}
        else if(start>=0){
          const a=w*((start+i)/(N*2)-.5),len=(i-start)*w/N
          box(stone,a,h*floor,.07,len,.158,.36,0xb8b7af)
          box(plain,a,h*floor-.104,.07,len,.051,.29,0x666359)
          start=-1
        }
      }
    }
    for(let j=0;j<5;j++){
      let a=w*(j-2)*.199
      if(id%4===0)a*=.945
      for(let k=0;k<3;k++){
        const Y=h*(.33+k*.228)
        if(Y+.48>height[Math.floor((a/w+.5)*N)]||rand()<.29)continue
        box(stone,a,Y,.16,w*.127,.11,.46,0xc9c6be)
        if(id%2===0&&rand()<.56){
          box(plain,a,Y+.55,.38,w*.126,.039,.046,0x292727)
          for(let i=-5;i<=5;i++)box(plain,a+i*w*.0123,Y+.28,.38,.023,.54,.022,0x282727)
        }
      }
    }
    // Boarded ground-floor windows, broken frames and cast sill shadows.
    if(!(id===4&&z>0)){
      for(let j=1;j<=4;j++){
        const a=(j-2)*w*.193
        if((id*3+j*13)%5<2){
          for(let n=0;n<4;n++){
            box(stone,a,h*(.087+n*.032),.076,w*.14,.23,.085,n%2?0x865f43:0x947968,0,sin(j*4+id+n)*.21)
          }
        }
      }
    }
    const roof=ruin?.77:.96
    for(let k=0;k<12;k++){
      const a=w*(k/11-.5)
      if(height[Math.round(k/11*N)]<h*.92&&rand()<.52)continue
      box(plain,a,h*roof+.85,-2.3,.12,.14,R(4,5.3),0x3a322e,.53+R(-.18,.12))
      if(!ruin&&abs(k/11-offset)>.16)box(stone,a,h*roof+.93,-2.4,w/11+.015,.12,5.02,0x484951,.53)
    }
    box(stone,0,h*roof+.71,-6.05,w,.18,5.1,0x4c4c53,-.58)
    box(stone,half*.63,h*roof+1.09,-4.48,1.02,4.6,.86,0x877566)
    for(let k=0;k<3;k++)box(stone,half*.63+(k-1)*.31,h*roof+3.71,-4.48,.23,.85,.23,0x9e7660)
    for(let i=0;i<N;i++){
      const u=(i+.5)/N,a=w*u-half,Y=height[i]
      box(stone,a,Y-.09,-.11,w/N+.04,R(.17,.45),R(.19,.54),0xb2a18f,R(-.21,.1),R(-.45,.45))
      if(Y/h<.85&&rand()<.35)box(plain,a,Y+.36,-.11,.04,R(.6,2),.047,0x372f28,rand(),rand())
    }
  }
  building(-8.2,23,PI/2,15,13.9,0)
  building(-8.2,-5.15,PI/2,13.5,15.2,2)
  building(8.2,22.95,-PI/2,15.1,13.4,3)
  building(8.2,-4.65,-PI/2,14.9,13.2,5)
  building(0,30.5,PI,16.5,12.5,6)
  for(const side of [-1,1]){
    building(side*12.45,-12.15,PI,8.5,11.4,side<0?7:9)
    building(side*16.7,-16.78,-side*PI/2,9.38,12.35,side<0?8:2)
    building(side*14,-38.5,0,14,15.1,side<0?9:6)
  }
  // Gothic church marking the far side of the square.
  const tower=1
  solid(0,-43.3,34,10,22)
  const cone=(x,y,z,r,h,col,n=8)=>{
    const at=i=>[x+sin(i*2*PI/n)*r,y,z+cos(i*2*PI/n)*r]
    for(let i=0;i<n;i++){
      stone.quad(at(i),at(i+1),[x,y+h,z],[x,y+h,z],col,0,.67,0,h/5)
    }
  }
  for(let i=-1;i<=1;i++){
    const mid=i===0,x=tower+9*i,h=mid?21:13,w=mid?10:8,z=mid?-37.65:-38.22
    solid(x,z-3,w,6,h)
    gothic.quad([x-w/2,0,z],[x+w/2,0,z],[x+w/2,h,z],[x-w/2,h,z],mid?0xf2f0de:0xb8b3ac,0,1,0,mid?1:.66,.73)
    stone.box(x,h/2,z-4.06,w,h,8,0xcac8be)
    // Recessed arches pick up rim light around each set of oak doors.
    const doorW=w*.295
    for(const side of [-1,1]){
      const x0=x+side*(doorW*.5+.14)
      stone.box(x0,2.09,z+.08,.23,4.18,.29,0xb2ada3)
      stone.box(x0,4.12,z+.11,.37,.18,.33,0xd5ccc1)
      for(let j=0;j<11;j++){
        const q=(j+.5)*PI/22
        const r=doorW*.5+.14
        stone.box(x+side*r*cos(q),4.2+r*sin(q),z+.09,.25,r*.141,.29,0xae9f91,0,0,side*q)
      }
      for(let j=0;j<3;j++){
        const y=.76+j*1.21
        plain.box(x+side*doorW*.32,y,z+.045,doorW*.32,.087,.08,0x272523)
        for(let k=1;k<5;k++)plain.box(x+side*doorW*(.098+.077*k),y,z+.093,.035,.038,.024,0x726858)
      }
      plain.box(x+side*.126,1.5,z+.055,.056,.35,.067,0x7f6c56)
    }
    if(!mid){
      stone.box(x,8.27,z+.25,5.4,.32,1.24,0x998e7c)
      stone.box(x,8.05,z+.18,5.18,.14,.95,0x8b847c)
      for(let k=-3;k<=3;k++){
        stone.box(x+k*.71,7.71,z+.19,.31,.56,.56,0x978976,.35)
        if(i>0)plain.box(x+k*.43,8.53,z+.49,.14,.18,1.55,0x35271c,0,.24,sin(k)*.46)
      }
    }
    for(const k of [-1,1]){
      for(let j=0;j<(mid?5:3);j++){
        const X=x+k*(w/2-.48),Y=j*h/(mid?5:3)
        stone.box(X,Y+2,z+.31,1-j*.12,h/(mid?5:3)+.1,1.5-j*.21,0xadaba9)
        stone.box(X,Y+.16,z+.33,1.25-j*.12,.32,1.7-j*.21,0xd4d4ce)
      }
      cone(x+k*(w/2-.48),h,z,.62,4,0xa8a79f)
      solid(x+k*(w/2-.48),z+.23,1,1.6,h)
    }
    for(const y of [h,h-.47])stone.box(x,y,z-3.74,w+.44,.35,8.35,0xdfd5c7)
    for(let k=-4;k<=4;k++)stone.box(x+k*w/9,h+.42,z,.45,.9,.43,0xbdbab2)
    cone(x,h-.24,z-3.7,w*.53,mid?14:5,0x555861)
    shade(x,z,w*1.6,7,.86)
  }
  for(let i=0;i<8;i++){
    const a=i*PI/4
    stone.box(tower+sin(a)*2.68,28,-41.35+cos(a)*2.68,.158,15,.156,0xb2aca6,a,-.362)
    for(let j=0;j<7;j++){
      stone.box(tower+sin(a)*(5.6-j*.75),21+j*2,-41.35+cos(a)*(5.6-j*.75),.26,.45,.26,0xb8ada4)
    }
  }
  plain.box(tower,36,-41.35,.105,3.8,.105,0x292625)
  plain.box(tower,36.7,-41.35,1.63,.12,.11,0x292625)
  for(let i=0;i<3;i++)stone.box(tower,i*.105,-36.3-i*.44,7.3,.14,1.37,0x928b82)
  // Rubble, fallen bricks and heavily fractured corners around the town.
  const chipColors=[0x716962,0xc5bbb2,0x9b9081,0x968374,0x765448,0x49433e,0x928c80]
  function debris(x,z,r=.6,count=18,height=.34){
    shade(x,z,r*3.2,r*2.7)
    // A low irregular mound supports rubble above the street plane.
    if(height>.09){
      const base=i=>[x+sin(i*PI/5)*r*.87,-.01,z+cos(i*PI/5)*r*.71]
      for(let i=0;i<10;i++)curb.quad(base(i),base(i+1),[x,height,z],[x,height,z],0x786859,i*.17,i*.17+.17,0,.36)
    }
    for(let i=0;i<count;i++){
      const t=rand()*PI*2,k=rand()**.64,a=x+sin(t)*r*k,b=z+cos(t)*r*k*.79
      const w=R(.07,.37)*(1-k*.62),d=w*R(.52,1.6),h=w*R(.4,1)
      const y=(height>.09?height:0)*max(0,1-k*1.3)
      curb.box(a,y+h*.28,b,w,h,d,pick(chipColors),R(0,PI),R(-.65,.65),R(-.59,.59),.72)
      shade(a,b,w*2.4,d*2.8,.78)
    }
  }
  for(let i=0;i<90;i++){
    const z=R(-36,29),edge=z<-12?16:7.8
    const x=(i%2?1:-1)*R(edge-1.7,edge)
    debris(x,z,R(.52,2.4),42,R(.08,.47))
  }
  for(let i=0;i<120;i++){
    const z=R(-36,29),x=R(-1,1)*(z<-12?15.8:7.9)
    debris(x,z,R(.26,1.28),8,.04)
  }
  for(let i=0;i<1450;i++){
    const z=R(-37,29),x=R(-1,1)*(z<-12?16:7.9),size=R(.022,.13)
    curb.box(x,.01,z,size,size*.4,size*.77,pick(chipColors),rand()*4,rand(),rand(),.56)
    shade(x,z,size*2.3,size*2.4)
  }
  function wall(x,z,w,h,d,yaw){
    const s=sin(yaw),c=cos(yaw)
    solid(x,z,w,d,h,yaw)
    stone.box(x,h*.433,z,w,h*.88,d,0xb9b2a8,yaw)
    shade(x,z,w*1.75,d+2,.98,yaw)
    const n=Math.ceil(w/.33)
    for(let i=0;i<n;i++){
      const k=(i+.5)*w/n-w/2
      stone.box(x+k*c,h*.9,z-k*s,w/n+.035,R(.15,.39),d+R(-.05,.05),pick(palette),yaw,R(-.06,.06),R(-.27,.27))
      if(rand()<.2)plain.box(x+k*c,h,z-k*s,.027,R(.32,1.16),.027,0x423129,yaw,rand(),R(-.32,.32))
    }
    for(const a of [-.5,.5])debris(x+w*a*c,z-w*a*s,1.13,44,.38)
  }
  wall(4.75,18,4.6,1.18,1.04,-.14)
  wall(-6.65,19.8,3.12,1.66,.92,.1)
  wall(-2.18,6.55,4.08,1.04,.82,.08)
  wall(6.25,-3.25,4.15,1.82,.91,-.27)
  wall(-6.15,-4.35,3.85,1.28,1.02,.15)
  wall(2.65,-10.5,3.55,1.11,1.03,.25)
  wall(-4.9,-17.15,5.4,1.49,1.12,-.21)
  wall(-11.14,-21.2,4.2,1.93,1.1,-1.2)
  wall(12.6,-25.1,6.3,1.34,.99,.21)
  wall(3.97,-28.4,3.8,1.14,.95,.03)
  wall(-5.45,-31,2.15,1.9,1.1,.19)
  shade(-1,-23.35,8.2,8.2,.91)
  // Ruined fountain in the centre of the square.
  for(let i=0;i<12;i++){
    const a=i*PI/6,x=-1+sin(a)*2.5,z=-23.35+cos(a)*2.5
    stone.box(x,.34,z,1.382,.68,.54,0xa39c8f,a)
    stone.box(x,.69,z,1.43,.115,.61,0xcbc6bd,a)
  }
  solid(-1,-23.35,4.95,4.95,.74)
  for(const [y,w,h] of [[.27,2.48,.54],[.57,1.85,.15],[1.27,1.45,1.34],[1.97,1.78,.24],[2.4,.91,.7]]){
    stone.box(-1,y,-23.35,w,h,w,0xaea69a)
  }
  solid(-1,-23.35,1.6,1.6,2.68)
  debris(-1,-23.35,2.35,110,.6)
  for(let i=0;i<12;i++){
    const a=rand()*2*PI
    plain.box(-1+cos(a)*.28,2.85,-23.35+sin(a)*.28,.045,rand()*1.6,.045,0x3e352e,a,rand()*.41,rand()*.84)
  }
  for(let i=0;i<2;i++)for(let j=0;j<32;j++){
    const x=i?6.6:-6.6,z=j*1.33-11.6
    stone.box(x,.034,z,.23,.117,1.315,0xb4aea7)
    stone.box(x+(i?.85:-.85),.01,z,1.46,.101,1.32,0x908e8c)
  }
  const mill=facade(tex.mill),station=facade(tex.station),arcade=facade(tex.shops)
  districts({stone,plain,curb,shops,homes,mill,station,arcade,building,solid,wall,debris,shade,R})
  for(const car of cars){
    const {x,z,yaw}=car
    shade(x,z,3.7,6.8,.99,yaw);shade(x,z,2.7,5.45,.96,yaw)
    solid(x,z,1.84,4.27,.89,yaw);solid(x,z,1.6,2.35,1.38,yaw)
    debris(x,z,2.9,52,.05)
  }
  for(const {x,z} of posts){shade(x,z,1.2,1.24);solid(x,z,.19,.19,4)}
  for(const {x,z} of blazes)shade(x,z,4.3,4.7,.89)
  // Fallen beams and timbers, loose slate and splinters along both sidewalks.
  for(let i=0;i<190;i++){
    const z=R(-36,29),x=(i%2?1:-1)*R(.61,1)*(z<-12?15.9:7.8)
    const k=R(.24,2.2),yaw=R(0,PI)
    const lift=R(.01,.062),depth=R(.046,.125)
    curb.box(x,depth*.35+(abs(x)>6.55&&z>-12?lift:0),z,k,depth,R(.071,.24),pick([0x4e3728,0x4f4843,0x786857]),yaw,R(-.17,.13),R(-.08,.08),1.22)
    shade(x,z,k*1.55,.52,.78,yaw)
  }
  // Rain-darkened horizontal coping stones and fractured masonry.
  for(let i=0;i<24;i++){
    const a=i*PI/12,x=-1+sin(a)*2.51,z=-23.35+cos(a)*2.51
    stone.box(x,.08,z,.73,.16,.83,0xaaa295,a)
    stone.box(x,.59,z,.68,.08,.65,0xbcb5a5,a)
    if(i%3===0)stone.box(x,.31,z,.21,.47,.82,0xb6ac9b,a)
  }
  for(const b of [plain,stone,gothic,shops,homes,mill,station,arcade])b.flush(scene)
  curb.flush(scene,false)
  const ao=new T.CanvasTexture(oc)
  pavement(scene,tex,ao)
  street(scene,cars,posts)
  const updateFires=fires(scene,blazes)
  const lights=[0,1,2].map(()=>new T.PointLight(0xff621a,20,6,2))
  scene.add(...lights)
  let t=0
  return {solids, update(dt,camera){
    t+=dt;dome.position.copy(camera.position)
    updateFires(dt,camera)
    const dist=({x,z})=>(x-camera.position.x)**2+(z-camera.position.z)**2
    const near=blazes.slice().sort((a,b)=>dist(a)-dist(b))
    lights.forEach((l,i)=>{
      const {x,y,z,size}=near[i];l.position.set(x,y+size*.94,z)
      l.intensity=(19+sin(20*t+i)*3+sin(47*t-i)*1.8)*size
    })
  }}
}
