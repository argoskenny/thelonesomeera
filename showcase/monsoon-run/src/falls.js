// Cloudburst ravine. X runs along the cliff, +Z points down the gorge.
// All lengths are in metres relative to the centre of the timber deck.
import * as T from 'three'
const {sin,cos,abs,pow,min,max,sqrt,floor}=Math
const sat=x=>max(0,min(1,x))
const smooth=x=>sat(x)**2*(3-2*sat(x))
const mix=(a,b,t)=>a+(b-a)*t
const fract=x=>x-floor(x)

function turbulence(random){
  const dim=256,size=dim*dim,a=new Uint8Array(4*size)
  for(let i=0;i<size;i++){
    a[4*i]=97;a[4*i+1]=114;a[4*i+2]=random()*255;a[4*i+3]=255
  }
  for(let n=4;n<=dim;n*=2){
    const grid=Float32Array.from({length:n*n},()=>random()-.5)
    const at=(x,y)=>grid[(y%n)*n+x%n]
    for(let j=0;j<dim;j++)for(let i=0;i<dim;i++){
      const x=i*n/dim,y=j*n/dim,u=floor(x),v=floor(y)
      const p=smooth(fract(x)),q=smooth(fract(y))
      const val=mix(mix(at(u,v),at(u+1,v),p),mix(at(u,v+1),at(u+1,v+1),p),q)
      const k=4*(j*dim+i)
      a[k]=sat((a[k]+125*val*pow(4/n,.51))/255)*255
      if(n>=16)a[k+1]=sat((a[k+1]+117*val*pow(16/n,.39))/255)*255
    }
  }
  const tex=new T.DataTexture(a,dim,dim,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

class Patch{
  pos=[];uv=[];tint=[];faces=[]
  vertex(x,y,z,u,v,r=1,g=1,b=1){
    this.pos.push(x,y,z);this.uv.push(u,v);this.tint.push(r,g,b)
  }
  link(step){
    const i=this.pos.length/3-1
    this.faces.push(i-step-1,i-step,i-1,i-1,i-step,i)
  }
  mesh(root,material){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.tint,3))
    geo.setIndex(this.faces)
    geo.computeVertexNormals()
    const m=new T.Mesh(geo,material)
    root.add(m)
    return m
  }
}

const pre=`
  varying vec2 coords;
  varying vec3 tint;
  varying vec3 local;
  uniform float time;
  uniform float gust;
  uniform float flash;
  uniform sampler2D noiseMap;
`
const waterVertex=pre+`
  #include <fog_pars_vertex>
  void main(){
    tint=color;coords=uv;local=position;
    vec3 p=position;
    #ifdef MIST
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      float f=fract(time*color.y+color.z);
      mvPosition.xy+=(uv-.5)*color.x*(.56+.95*f)+vec2(gust*f*3.,f*3.);
      tint.x=sin(f*3.14159);
    #else
      #ifdef RIVER
        p.y+=.21*sin(p.x*1.7-p.z*.47+time*5.)+.15*sin(p.z*1.8-p.x*.86+time*3.1);
      #else
        float age=tint.x-time;
        p.x+=.082*sin(age*5.+p.z*7.)+.11*gust*tint.x*tint.x;
        p.z+=.075*cos(age*7.-p.x*5.);
      #endif
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    #endif
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`
const waterFragment=pre+`
  #include <fog_pars_fragment>
  void main(){
    vec3 c;
    float a;
    #ifdef MIST
      vec2 uv=coords-.5;
      float q=texture2D(noiseMap,coords*.65+tint.z+vec2(time*.025,-time*.05)).r;
      a=max(0.,1.-4.*dot(uv,uv))*tint.x*(.032+q*.36);
      c=vec3(.42,.489,.53);
    #else
      #ifdef RIVER
        vec2 st=coords+vec2(time*.62,-time*.38);
        vec3 q=texture2D(noiseMap,st).rgb;
        float wake=texture2D(noiseMap,st*.63+q.rr*.12+vec2(.15,-.45)*time).g;
        float white=smoothstep(.69,1.01,.48*q.r+.47*q.g+.42*wake+.1*q.b+.17*tint.y);
        float plunge=1.-smoothstep(3.,18.,length(local.xz-vec2(0.,15.)));
        c=mix(vec3(.027,.062,.067),vec3(.32,.378,.395),white*.86+plunge*.45)*(1.-.55*tint.x);
        a=1.;
      #else
        // Conserving parcel travel time rather than translating a texture at
        // constant vertical speed stretches the ripples with gravity.
        float travel=tint.x-time;
        float w=coords.x;
        float span=coords.y;
        float x=local.x*.202+tint.y;
        vec2 st=vec2(x,travel*.31);
        vec3 base=texture2D(noiseMap,st*vec2(.36,.63)).rgb;
        vec2 bend=vec2(base.r-.4,base.g-.43);
        vec3 q=texture2D(noiseMap,st*vec2(1.3,.57)+bend*.13).rgb;
        float strands=texture2D(noiseMap,vec2(x*1.93+q.g*.079,travel*.076)).g;
        float surface=texture2D(noiseMap,vec2(local.x*.132+base.r*.11,local.y*.041+travel*.038)).g;
        float turbulence=texture2D(noiseMap,vec2(x*.68+bend.x*.35,travel*.47)).g;
        float white=clamp((.52*q.r+.66*strands+.24*base.g+.12*q.b+.41*turbulence)*1.31-.48,.07,1.18);
        float edge=smoothstep(.0,.27,min(w,1.-w)+.21*(q.r-.31));
        float aeration=smoothstep(.04,.57,span);
        float plume=smoothstep(.71,1.,span);
        c=mix(vec3(.059,.108,.126),vec3(.864,.937,1.02),white*(.58+.32*aeration)+.1*plume);
        c*=mix(.36,1.25,smoothstep(.1,.74,surface))*(.78+.32*tint.z);
        a=edge*(.16+.64*white+.11*plume)*tint.z*(.74+.49*turbulence);
      #endif
    #endif
    if(a<.012)discard;
    gl_FragColor=vec4(c*(1.+1.84*flash),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`

export async function createFalls(scene,course){
  const root=new T.Group()
  root.name='雲瀑溪谷'
  const centre=course.base(304)
  root.position.set(centre.x+35*cos(centre.a),centre.y,centre.z+35*sin(centre.a))
  root.rotation.y=-centre.a-.485
  scene.add(root)
  let seed=199112
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const loader=new T.TextureLoader()
  const [stone,rockN,leaves]=await Promise.all(['terrain/stone.jpg','terrain/stone-n.jpg','forest/leaf.webp'].map(k=>loader.loadAsync('./'+k)))
  stone.colorSpace=leaves.colorSpace=T.SRGBColorSpace
  for(const map of [stone,rockN])map.wrapS=map.wrapT=T.RepeatWrapping
  const rockMat=new T.MeshStandardMaterial({map:stone,normalMap:rockN,normalScale:new T.Vector2(.43,.43),
    roughness:.65,metalness:.028,vertexColors:true,side:T.DoubleSide})
  const foliage=new T.MeshLambertMaterial({map:leaves,alphaTest:.31,vertexColors:true,side:T.DoubleSide})
  const uniforms={...T.UniformsUtils.clone(T.UniformsLib.fog),
    time:{value:0},flash:{value:0},gust:{value:.5},noiseMap:{value:turbulence(random)}}
  function shader(defines={}){
    const m=new T.ShaderMaterial({vertexShader:waterVertex,fragmentShader:waterFragment,vertexColors:true,
      uniforms,defines,transparent:!defines.RIVER,depthWrite:!!defines.RIVER,side:T.DoubleSide,fog:true})
    m.forceSinglePass=true
    return m
  }

  const rock=new Patch(),green=new Patch(),river=new Patch(),water=new Patch(),vapour=new Patch()
  function summit(x){
    return 35.2+.67*sin(x*1.1)+.39*cos(x*.52)
      +smooth((abs(x)-4)/7)*(5+4.6*sin(x*.19)+1.3*sin(x*.79))
      -38*smooth((-x-14)/15)+11*smooth((x-9)/24)
  }
  function cliff(x,y){
    const edge=abs(x)*.12
    const dip=.69*sin(x*.21+y*.31)+.36*cos(x*.31-y*.2)
    const ledge=6.4*smooth((16-y+dip)*.83)+3.9*smooth((-2-y+dip)*.4)
    const groove=1.9*sin(x*.38+.11*y)+1.31*cos(x*.97-.023*y)+.54*sin(x*2.3-.31*y)
    const ridges=1.75*sin(y*.34+x*.2)+.72*sin(y*1.7-x*.6)+.21*sin(y*4.26+x*1.82)
    return -3+ledge+dip+(.76+edge*.09)*(groove+ridges)+1.6*sin(x*.11-y*.1)+max(0,x-9)*.54
  }
  const nx=185,ny=106
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=-30+i/nx*106+(random()-.5)*.28
    const y=mix(-16,summit(x),j/ny)+.37*(random()-.5)
    const face=cliff(x,y)
    const z=face+(random()-.5)*.37
    const moss=sat(.4+.52*sin(.22*x+.37*y)+.29*cos(.93*y+.27*x)+random()*.23)
    const light=(.58+.27*cos(x*.47-y*.24)+.23*random())*(.75+.3*smooth((y+12)*.08))
    rock.vertex(x,y,z,x*.143+.08*sin(y*.41),y*.117+z*.013,
      light*(.67-.3*moss),light*(.68+.17*moss),light*(.72-.25*moss))
    if(i&&j)rock.link(nx+1)
  }
  // Irregular outcrops and river stones. A single rock draw also contains
  // the sloping buttresses that disappear under the stream.
  function boulder(x,y,z,w,h,d){
    const k=random()*9
    const steps=7
    for(let j=0;j<=5;j++)for(let i=0;i<=steps;i++){
      const a=i/steps*2*Math.PI
      const r=pow(sin(j/5*Math.PI),.63)*(1+.105*cos(a*3+j*.9+k)+.111*sin(a*4-j*.5))
      const px=x+r*w*cos(a)+w*.24*cos(j/5*Math.PI)*sin(k),py=y+h*(-cos(j/5*Math.PI)*.88+.38*cos(a+k)*r),pz=z+d*r*sin(a)
      const g=.37+.09*cos(k)+.31*j/5
      rock.vertex(px,py,pz,i/steps+k,j/5*.81,g*.52,g*.74,g*.59)
      if(i&&j)rock.link(steps+1)
    }
  }
  for(let i=0;i<153;i++){
    const x=-24+random()*87, y=-11+random()*(summit(x)+10)
    const width=.53+random()*3.1
    boulder(x,y,cliff(x,y)-.63,width,width*(.48+.84*random()),width*.78)
  }
  const ripples=[]
  for(let i=0;i<103;i++){
    const x=-73+random()*139,z=10+random()*56,d=x*.51+z-14
    const height=abs(d)<8?random()*1.26:.8+random()*2
    boulder(x,-11.63,z,height*1.9,height,height*1.47)
    ripples.push([x,z,height])
  }

  // Atlas cards face multiple directions. Rim trees use whole crowns,
  // vertical seams are colonized by plants with narrow hanging fronds.
  function blade(x,y,z,w,h,a,lean,rect,k){
    const [u,v,du,dv]=rect
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const off=(i-.5)*w
      green.vertex(x+cos(a)*off+j*lean,y+j*h,z+sin(a)*off+j*abs(lean),
        (u+du*i)/2048,1-(v+dv*(1-j))/2048,
        k*(.55+.25*j),k*(.66+.33*j),k*(.56+.18*j))
      if(i&&j)green.link(2)
    }
  }
  for(let i=0;i<195;i++){
    const x=-27+random()*98
    if(abs(x)<5.6)continue
    const h=4.5+11*random(),z=cliff(x,summit(x))-random()*7
    const rect=[random()<.5?7:690,8,662,1009]
    const y=summit(x)-2
    for(let k=0;k<3;k++)blade(x,y,z,h*.78,h,k*1.047+random()*.43,random()-.5,rect,.46+random()*.47)
  }
  for(let i=0;i<1390;i++){
    const x=-26+random()*85,y=-8+random()*(summit(x)+8)
    const z=cliff(x,y)+.12
    const h=.88+random()*4.2, k=.43+random()*.75
    const fern=random()<.4
    if(fern){
      for(let j=-1;j<=1;j++)blade(x,y,z,h*.28,-h*(.6+random()*.5),random()-.5,j*h*.34,[76,1124,177,874],k)
    }else{
      for(let j=-1;j<=1;j++)blade(x,y,z,h*.78,h*.84,random()*1.7-.85,j*h*.4,[1032,1544,496,496],k)
    }
  }
  rock.mesh(root,rockMat)
  green.mesh(root,foliage)

  function sheet(x,y,z,height,width,reach,shift,opacity){
    const rows=23,columns=8,phase=random()*12
    for(let j=0;j<=rows;j++)for(let k=0;k<=columns;k++){
      const t=j/rows,u=k/columns,edge=u-.5
      const age=sqrt(2*height/9.81)*t
      const spread=.79+.16*sin(phase+u*9.)+.61*t*t
      const px=x+shift*t+width*edge*spread+.36*sin(phase*7.4+t*9)*t
      const py=y-height*t*t+.19*sin(u*4+phase)
      const pz=z+reach*t+.31*sin(4*u+phase)+.38*sin(9*u+phase+2*t)+.08*sin(32*u+phase)
      water.vertex(px,py,pz,u,t,age,phase,opacity)
      if(k&&j)water.link(columns+1)
    }
  }
  function cascade(x,y,z,height,width,reach,shift,streams){
    sheet(x,y,z,height,width,reach,shift,.66)
    for(let i=0;i<streams;i++){
      const d=(random()-.5)*width
      const w=.29+random()*width*.33
      sheet(x+d,y+random()*.43,z+random()*1.73-.27,height+.63*random(),w,
        reach*(.78+random()*.65),shift+random()*3.19-1.65,.43+.55*random())
    }
    for(let j=0;j<44;j++){
      const px=x+shift+(random()-.5)*width*1.7,py=y-height-1+random()*1.96,pz=z+reach+1.4+random()*2.14
      const phase=random(),radius=2.35+6.4*random(),rise=.17+.35*random()
      for(let k=0;k<4;k++)vapour.vertex(px,py,pz,k%2,floor(k/2),radius,rise,phase)
      vapour.link(2)
    }
  }
  cascade(.78,35.55,-1.34,20.95,8.68,6.75,-1.71,16)
  cascade(-2.74,15.34,5.4,27.76,6.83,7.94,-2.98,14)
  cascade(2.38,15.34,4.94,27.76,3.52,6.72,1.72,9)
  cascade(-11.47,28.3,-4.8,14.29,2.49,9.21,1.04,6)
  cascade(-10.57,14.72,4.48,27.15,3.38,7.24,-.48,7)
  cascade(9.32,19.21,-1.5,32,2.17,11.61,.93,5)
  for(let j=0;j<=55;j++)for(let i=0;i<=88;i++){
    const x=-184+i*3.19,z=26-x*.51+(j-27.5)*4.35
    let occlusion=0,foam=0
    for(const [rx,rz,h] of ripples){
      const u=x-rx,v=z-rz
      const wake=((u+2.1*h)**2*.38+(v-h)**2)/(h*h+1)
      const dist=(u*u+v*v*1.62)/(h*h+1)
      occlusion=max(occlusion,1-smooth(dist/12))
      foam=max(foam,1-smooth(wake/22))
    }
    river.vertex(x,-11.65,z,x*.16,z*.18,occlusion,foam,.0)
    if(i&&j)river.link(89)
  }
  river.mesh(root,shader({RIVER:1}))
  water.mesh(root,shader()).renderOrder=0
  vapour.mesh(root,shader({MIST:1})).renderOrder=1
  function update(s,time,wind,flash){
    root.visible=s>69&&s<411
    uniforms.time.value=time
    uniforms.gust.value=wind
    uniforms.flash.value=flash
  }
  return {update,root}
}
