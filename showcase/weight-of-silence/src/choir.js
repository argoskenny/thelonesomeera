import * as T from 'three'
import {atmosphere,batch,noise,motes,ease,lerp,random,vec} from './elements.js'
import {createMedusa} from './medusa.js'
import {ruin} from './ruins.js'

const {PI,sin,cos,pow,abs,max,min}=Math
const oceanSky=`
void main(){
 vec3 rd=normalize(dir);
 float fade=smoothstep(1.415,1.65,travel);
 float h=max(.055,rd.y+.17);
 vec2 uv=rd.xz/h;
 float t=time*.026;
 vec2 f=uv*2.+vec2(t,-t);
 float den=fbm(f+.43*fbm(f*2.3+time*.09));
 float web=pow(1.-abs(den-.49),14.);
 float surface=smoothstep(.21,.51,rd.y);
 float ray=length(rd-normalize(vec3(-.235,.49,-1.)));
 float skylight=exp(-2.7*ray)*(.74+.57*den);
 vec3 low=vec3(.0024,.031,.048);
 vec3 c=low+vec3(.017,.23,.28)*pow(h,1.72);
 c+=vec3(.014,.33,.38)*(den*.48+web*.51)*surface;
 c+=vec3(.43,1.12,1.21)*skylight*(.47+surface*(.32+web));
 c*=.31+.69*smoothstep(-.26,.15,rd.y);
 c=mix(vec3(.007,.089,.130),c,smoothstep(-.07,.24,rd.y));
 float deep=fbm(rd.xy*vec2(6.,11.)+vec2(t,.2*t));
 c=mix(c,vec3(.001,.004,.014)+vec3(.006,.04,.077)*exp(-2.6*ray)+vec3(.015,.003,.019)*pow(deep,3.),fade);
 gl_FragColor=vec4(c,1.);
}`

// Long bones and the vertebral vault. Sweeps use a twisted elliptic section
// and a stretched, pitted material along the axis rather than uniform tubes.
function ossuary(mat){
 let vertices=[],indices=[],color=[]
 const rand=random(232)
 function sweep(points,widths,rings,segments,salt,aspect){
  const spline=new T.CatmullRomCurve3(points)
  const axes=spline.computeFrenetFrames(rings,false)
  const start=vertices.length/3
  for(let j=0;j<=rings;j++){
   const s=j/rings, p=spline.getPointAt(s),t=min(widths.length-1.0001,s*(widths.length-1)),k=Math.floor(t)
   const r=lerp(widths[k],widths[k+1],t-k)
   const center=p.clone()
   for(let i=0;i<segments;i++){
    const u=i/segments*PI*2
    const band=.037*sin(7*u+6*s+salt)+.028*cos(u*4+24*s)+.021*sin(48*s+u*3)+.012*(rand()-.5)
    const radius=r*(1.+band)
    center.copy(p).addScaledVector(axes.normals[j],radius*cos(u)).addScaledVector(axes.binormals[j],aspect*radius*sin(u))
    vertices.push(...center.toArray())
    const occlusion=(.21+.79*ease(-.25,3.5,center.y))*(.79+band*1.55)
    color.push(occlusion,occlusion*.93,occlusion*.75)
    if(j<rings){
     const a=start+j*segments+i,b=start+j*segments+(i+1)%segments
     indices.push(a,b,a+segments,b,b+segments,a+segments)
    }
   }
  }
 }
 for(let i=0;i<15;i++){
  const k=i/14, z=2.-i*2.045
  const w=6.55+.8*sin(k*PI*1.7)-2.3*k, h=13.6-4.1*k+1.2*sin(k*PI)
  const mid=sin(i*.27)*1.1
  for(let side of [-1,1]){
   const W=side*w*(1.+rand()*.09)
   const x=mid+side*.36
   const p=(u,y,d)=>vec(x+W*u,h*y,z+d)
   const spine=[p(-.02,.95,0),p(.085,.94,.1),p(.35,.856,.49),p(.7,.74,.7),p(.93,.51,.52),p(1.04,.275,0),p(.95,.085,-.78),p(.806,-.058,-1.62)]
   let widths=[.045,.75,.94,.63,.56,.46,.38,.38,.31,.23,.13,.034].map(x=>x*(1-.32*k))
   if((i===1&&side>0)||(i===4&&side<0)||i===10&&side>0){
     spine.splice(5);widths=widths.slice(0,7);widths.push(.024)
   }
   sweep(spine,widths,64,20,i,.67)
   sweep([p(.04,.94,-.2),p(.115,1,0),p(.24,1.07,-.23),p(.36,1.08,-.48)],[.09,.36,.27,.19,.02],14,12,i,.6)
  }
  const c=vec(mid,h*.98,z)
  sweep([c.clone().add(vec(0,0,1.21)),c,c.clone().add(vec(0,0,-1.21))],[.03,.97,.99,.87,.72,.8,.91,.93,.04],22,16,i,.9)
  sweep([c,c.clone().add(vec(.05,1.6,-.34)),c.clone().add(vec(.06,2.8,-1.47))],[.6,.36,.26,.15,.018],14,12,i,.74)
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(indices);g.computeVertexNormals()
 return new T.Mesh(g,mat)
}
const bed=(x,z)=>-.45+.24*sin(.51*x+.17*z)+.11*sin(z*.73+x*.42)+.07*cos(.5*x-1.2*z)+.023*sin(5*z+sin(x*2))+.007*x*x/(1.+.0024*x*x)
function floor(mat){
 const g=new T.PlaneGeometry(76,90,300,300)
 g.rotateX(-PI/2);g.translate(0,0,-19)
 let attr=g.attributes.position,colors=[]
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),z=attr.getZ(i)
  attr.setY(i,bed(x,z))
  const ao=.3+.25*sin(z*.74+x*.86)+.14*cos(x*3.1-z)
  colors.push(.24+ao*.14,.31+ao*.24,.31+ao*.31)
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const group=new T.Group()
 group.add(new T.Mesh(g,mat))
 const rand=random(712),dummy=new T.Object3D()
 const rock=new T.IcosahedronGeometry(1,1)
 const v=rock.attributes.position,cs=[]
 for(let i=0;i<v.count;i++){
   let x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   v.setXYZ(i,x*(.96+.23*sin(y*19)),y+.09*cos(z*13+x*15),z)
   const h=.35+.3*y;cs.push(h*.57,h*.65,h*.62)
 }
 rock.setAttribute('color',new T.Float32BufferAttribute(cs,3));rock.computeVertexNormals()
 const stones=new T.InstancedMesh(rock,mat,2050)
 for(let i=0;i<stones.count;i++){
  const x=(rand()-.5)*48,z=rand()*67-48
  const s=(.055+rand()**5*1.2)*(.3+ease(2,9,abs(x)))
  dummy.position.set(x,bed(x,z)-.045,z)
  dummy.scale.set(s,s*(.27+rand()*.45),s*.83)
  dummy.rotation.set(0,rand()*6,.12)
  dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix)
 }
 group.add(stones)
 return group
}

function material(u){
 const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.89,envMapIntensity:.13})
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader='varying vec3 site;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vec4 bone=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    bone=instanceMatrix*bone;
    #endif
    site=(modelMatrix*bone).xyz;
    #include <project_vertex>
  `)
  s.fragmentShader=noise+'uniform sampler2D vein;varying vec3 site;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 uvw=(site.xz+site.y*vec2(.46,.57));
    float pores=texture2D(vein,uvw*.26).g;
    float moss=fbm(uvw*.82+pores*.21);
    diffuseColor.rgb*=mix(vec3(.12,.27,.25),vec3(.95,1.,1.),smoothstep(.31,.82,moss))*pores;
    vec2 sea=site.xz*.82+vec2(.32,-.12)*site.y;
    float glow=fbm(sea+vec2(time*.068,0.)+fbm(sea*1.51-time*.12));
    float caustic=pow(clamp(1.-abs(glow-.49),0.,1.),18.);
    float band=pow(.5+.5*cos(site.z*2.48+site.x*.51-site.y*.25),3.);
    float shade=.57+.43*smoothstep(.37,.65,fbm(sea*.27+time*.015));
    diffuseColor.rgb*=shade*(1.32+caustic*1.7)*(.5+.5*band);
  `).replace('#include <opaque_fragment>',`
    float ray=length((site-vec3(0.,5.,4.)).xz);
    float wave=exp(-abs(ray-age*8.)*1.43)*echo;
    outgoingLight+=vec3(.23,1.3,1.55)*wave*(.31+pores*.69);
    #include <opaque_fragment>
  `).replace('#include <fog_fragment>',`
    #include <fog_fragment>
    vec3 rd=normalize(site-cameraPosition);
    float rayDist=length(rd-normalize(vec3(-.235,.49,-1.)));
    float d=distance(site,cameraPosition);
    float veil=smoothstep(18.,36.,d);
    vec3 mist=fogColor+vec3(.19,.49,.54)*exp(-2.7*rayDist)*smoothstep(-.07,.24,rd.y);
    float deep=fbm(rd.xy*vec2(6.,11.)+vec2(time*.026,.0052*time));
    vec3 dark=vec3(.001,.004,.014)+vec3(.006,.04,.077)*exp(-2.6*rayDist)+vec3(.015,.003,.019)*pow(deep,3.);
    mist=mix(mist,dark,smoothstep(1.49,1.639,travel));
    veil=max(veil,smoothstep(1.581,1.645,travel));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mist,veil);
  `)
 }
 return m
}

function fish(u){
 const n=3300,r=random(581),data=[],vary=[]
 for(let i=0;i<n;i++){data.push(r(),r(),r(),r());vary.push(r(),r(),r(),r())}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-.57,0,0,-.17,.14,0,-.17,-.127,0,.12,.1,0,.12,-.097,0,.39,0,0,.59,.117,0,.59,-.116,0,-.12,0,.085,-.12,0,-.085],3))
 const f=[]
 for(let c of [8,9])for(let [a,b] of [[0,1],[1,3],[3,5],[5,4],[4,2],[2,0]])f.push(a,b,c)
 g.setIndex([...f,5,6,7])
 return batch(g,n,{a:data,b:vary},u,`
 attribute vec4 a,b; varying vec3 tint;
 void main(){
  float s=fract(a.x+.012*time);
  float x=s*50.-25.;
  float angle=s*12.+time*.27;
  float rad=pow(a.z,1.35);
  float y=5.3+sin(angle)*1.98+cos(a.w*6.28)*rad*(1.1+1.75*b.z);
  float z=-5.1+sin(s*6.28+time*.121)*4.6+sin(a.w*6.28)*rad*4.;
  if(a.y>.59){y+=6.+4.*sin(s*4.);z-=16.;}
  if(a.y>.9){z-=26.;y+=3.;}
  float phase=time*3.+b.w*20.;
  vec3 c=vec3(x,y+.12*sin(phase),z+.2*cos(phase*.67));
  c.y+=b.z*.3*sin(x*1.8);
  vec3 delta=c-vec3(cursor.x*5.,5.3+cursor.y*4.,z-2.);
  c+=normalize(delta)*echo*(1.8+4.*b.x);
  vec3 v=position*smoothstep(.7,2.25,distance(c,cameraPosition));
  v.z+=.14*sin(time*8.+a.y*27.+v.x*3.)*smoothstep(.0,.6,v.x);
  v.xy=rotate(-.48*cos(angle)-.18*cos(phase)-echo*(b.x-.5)*2.)*v.xy;
  v.xz=rotate(.42*cos(angle)+sin(phase*.62)*.3)*v.xz;
  c+=v*(.135+.31*b.x*b.x);
  float glint=pow(max(0.,cos(phase*.64+angle)),16.)*max(0.,position.y*8.+.1);
  tint=mix(vec3(.001,.006,.009)+vec3(.38,.73,.77)*glint,vec3(.014,.106,.14),smoothstep(8.,44.,distance(cameraPosition,c)));
  tint+=echo*vec3(.07,.51,.52);
  tint*=1.-.95*smoothstep(1.4,1.67,travel);
  gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);
 }`,`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}`)
}
import {volume} from './elements.js'
export function choir(u,env){
 const act=volume(u,env)
 const {scene}=act
 scene.environmentIntensity=.24
 const fog=scene.fog=new T.FogExp2(0x145465,.041)
 const base=new T.Group()
 const mat=material(u)
 const side=ruin(0,mat),right=ruin(2,mat)
 side.position.set(-16,-.9,-19);side.rotation.set(.1,1.44,-.22)
 right.position.set(19,-1,-22);right.rotation.set(.07,-1.22,.039)
 for(const a of [side,right])a.scale.setScalar(1.7)
 base.add(side,right,ossuary(mat),floor(mat))
 const shoal=fish(u)
 scene.add(base,shoal,atmosphere(u,oceanSky),motes(u,3720))
 const light=new T.DirectionalLight(0xd9fffb,3.65)
 light.position.set(-4,11,-4)
 const rim=new T.DirectionalLight(0x64deff,2.1)
 rim.position.set(5,9,3)
 const hemi=new T.HemisphereLight(0x8cddff,0x183743,1.15)
 const lantern=new T.PointLight(0x71ffff,77,25)
 scene.add(light,rim,hemi,lantern)
 const host=createMedusa(u)
 scene.add(host.group)
 const drifters=[
  [-10,17,-71,.51],[10,12,-67,.43],[-6.5,10,-61,.26],
  [7.1,18,-62,.31],[-19,20,-66,.78],[15,9,-58,.59],
  [3,13,-85,.32],[-4,18,-82,.32],[18,23,-84,.48],[-13,7,-52,.34]
 ].map(([x,y,z,k],i)=>{
  const jelly=createMedusa(u,87+i,true)
  jelly.group.scale.setScalar(k);scene.add(jelly.group)
  return {jelly,x,y,z,k}
 })
 const blue=new T.Color(0x145465),black=new T.Color(0x020819)
 function update(p,t,x,y,aspect,pulse){
  const drift=ease(1.08,1.235,p)
  const up=ease(1.444,1.665,p)
  const rise=ease(1.532,1.698,p)
  const see=ease(1.415,1.65,p)
  const swim=ease(1.06,1.58,p)
  const approach=ease(1.505,1.785,p)
  const close=ease(1.765,2.057,p)
  const mobile=1-ease(.46,1.1,aspect)
  const z=26.-55.*swim-23.1*approach-13.*close+mobile*6.*(1.-close)
  const d=drift*(1.-up)
  const eye=vec(
    (-5.2+4.8*drift+1.15*sin(swim*5.7)+x*1.06)*d+(1.-up)*x*.55+rise*(1.-close)*(2.84*sin(approach*4.8-2.2)+x*.93),
    10.3-7.84*drift+1.7*swim+8.85*rise+2.*close+.48*y+.17*sin(t*.31),z)
  const center=vec(.28*sin(t*.37),5.9+9.75*ease(1.41,1.63,p)+.36*sin(t*.56),-65.)
  const aim=vec(.79*sin(swim*PI)+.25*x,3.8+2.63*drift+swim*1.8+.19*y,z-19.)
  aim.y=lerp(aim.y,center.y-1.68+close*1.87,up)
  aim.x=lerp(aim.x,center.x+x*.23,up)
  aim.z=lerp(aim.z,center.z,up)
  fog.color.copy(blue).lerp(black,see);fog.density=.042+.047*see
  lantern.position.set(-1,6.5,eye.z-6.)
  lantern.intensity=(77+pulse*120)*(1.-see)
  base.visible=p<1.657;shoal.visible=p<1.74
  host.group.position.copy(center)
  host.group.rotation.set(.075*sin(t*.34)-.13,.22*sin(t*.30),.14*sin(t*.26)+.12)
  host.update(t,pulse*up,x,.68*ease(1.17,1.35,p)+.32*see)
  host.group.visible=p>1.17
  drifters.forEach(({jelly,x:cx,y:cy,z:cz},i)=>{
   jelly.group.visible=p>1.425
   if(!jelly.group.visible)return
   jelly.group.position.set(cx+sin(t*.144+i)*.92,cy+cos(i+t*.35),cz+sin(i+t*.17))
   jelly.group.rotation.set(.3*sin(t*.16+i),i*.7,.31*cos(t*.29+i))
   jelly.update(t+i*4,pulse,x,see*(.43+sin(i*32)*.2))
  })
  const fov=lerp(57,43,approach)+mobile*7.+8.*close
  act.pose(eye,aim,fov,-.19*(1.-drift)+.08*sin(swim*PI*2)+.11*sin(approach*4)*up,lerp(19.,max(1.8,z+65.),up))
 }
 return {...act,update}
}
