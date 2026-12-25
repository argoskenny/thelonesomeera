import * as T from 'three'
import {course,seed,smooth,clamp} from './course.js'
import {cover} from './light.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const {abs,sin,cos,max,min}=Math
const wet=`
uniform sampler2D mud, earthN, leaves, leavesN, gravel, gravelN, rock, rockN, relief;
varying vec3 soilGI;
varying vec4 bed;
varying vec3 ws;
uniform vec4 vehicle,storm;
uniform vec2 heading;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
vec2 ring(vec2 p){
 vec2 cell=floor(p),b=fract(p);
 float n=hash(cell);
 vec2 q=b-vec2(.27+n*.42,.3+hash(cell+1.)*.4);
 float t=fract(n*7.+storm.x*2.08);
 float r=length(q)-t*.4;
 return q*sin(r*105.)*exp(-r*r*790.)*(1.-t)*3.;
}
`
function material(textures,vars){
 const mat=new T.MeshStandardMaterial({roughness:.62})
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,textures,vars)
  s.vertexShader=`attribute vec4 track; attribute vec3 bounce;
  varying vec4 bed;varying vec3 soilGI,ws;
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bed=track; soilGI=bounce;ws=position;
  `)
  s.fragmentShader=wet+s.fragmentShader.replace('#include <map_fragment>',`
  if(abs(bed.x)>12.&&smoothstep(14.,30.,abs(bed.x))>hash(floor(gl_FragCoord.xy)))discard;
  vec2 p=ws.xz;
  vec2 uvA=p*.27;
  vec4 erode=texture2D(relief,p*.126);
  vec4 grit=texture2D(relief,p*1.34);
  vec2 duv=vec2(bed.x,bed.y)*vec2(.82,.31);
  vec2 rutUV=duv+vec2(.097,.01)*(erode.r-.5);
  float rutted=bed.w;
  float edge=smoothstep(-.68,.44,bed.z+(erode.g-.52)*1.97+(grit.r-.5)*.65);
  float bank=smoothstep(1.5,5.,bed.z+2.*(erode.b-.5)+4.*(1.-vNormal.y));
  float stones=clamp((erode.r-.47)*1.85+(grit.a-.45)*.53+.12,0.,.82)*(1.-rutted);
  vec2 sideUV=mix(uvA,vec2(bed.y,ws.y+bed.x*.24)*.228,smoothstep(.3,1.5,bed.z));
  vec4 mn=texture2D(earthN,rutUV);
  vec4 gn=texture2D(gravelN,p*.7);
  vec4 ln=texture2D(leavesN,uvA*1.54);
  vec4 sn=texture2D(rockN,sideUV);
  vec3 a=mix(texture2D(mud,rutUV).rgb*vec3(.88,.60,.411),texture2D(gravel,p*.70).rgb*vec3(.52,.40,.29),stones);
  vec3 b=mix(texture2D(leaves,uvA*1.54).rgb*vec3(.34,.46,.25),texture2D(rock,sideUV).rgb*vec3(.19,.27,.195),bank);
  vec3 surface=mix(mix(mn.rgb,gn.rgb,stones),mix(ln.rgb,sn.rgb,bank),edge);
  float water=smoothstep(.001,.024,bedDepth+(grit.r+mn.z-1.2)*.032);
  vec2 rip=vec2(0.);
  if(water>.01)rip=(ring(p*2.5)+ring(p*4.1+21.))*.14;
  float wash=texture2D(relief,duv*vec2(3.,1.6)+storm.x*vec2(0.,.21)).b;
  vec2 perturb=mix((surface.xy-.5)*1.22+.11*(grit.xy-.5),vec2(.01*(wash-.5))+rip,water);
  float tire=abs(abs(bed.x-.24*sin(.084*bed.y)-.13*cos(.217*bed.y))-1.04);
  float groove=1.-smoothstep(.11,.42,tire+.124*(grit.r-.45));
  float tread=.5+.5*cos((bed.y+abs(bed.x)*.62+grit.r*.086)*38.);
  a*=1.-groove*(.16+.33*pow(tread,4.));
  float ao=clamp((.49+erode.g*.81)*(1.-rutted*.48),.38,1.2);
  diffuseColor.rgb=mix(mix(a,b,edge)*ao,vec3(.023,.016,.009),water);
  vec2 fromCar=p-vehicle.xz;
  vec2 rel=vec2(dot(fromCar,vec2(-heading.y,heading.x)),dot(fromCar,heading));
  vec2 closest=abs(rel)-vec2(.90,1.35);
  float grounded=1.-smoothstep(.35,1.5,vehicle.y-ws.y);
  float shadow=(min(.91,.96*exp(-dot(rel*vec2(.63,.41),rel*vec2(.63,.41)))+.56*exp(-dot(closest*vec2(2.8,1.8),closest*vec2(2.8,1.8)))))*grounded;
  float beam=step(0.,vehicle.w)*smoothstep(1.85,4.2,rel.y)*exp(-length(vec2(max(0.,abs(rel.x)-.83)*3.5,rel.y-5.))*0.142);
  float aim=1.-smoothstep(.24,.62,abs(rel.x)/(abs(rel.y)+.01));
  float rear=step(0.,vehicle.w)*exp(-abs(abs(rel.x)-.78)*4.-abs(rel.y+2.63)*1.18);
  `).replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(clamp(surface.z*.88-.14+edge*.19-.075*rutted,.22,.84),.074,water);`)
  .replace('#include <normal_fragment_maps>',`
  vec3 tx=normalize(cross(vec3(0.,0.,1.),normal));
  normal=normalize(normal+tx*perturb.x+cross(normal,tx)*perturb.y);
  `).replace('#include <opaque_fragment>',`
   outgoingLight=totalDiffuse*mix(.66,.32,edge)+totalSpecular*mix(.26,.075,edge)*(.86-.37*water);
   outgoingLight*=.65+.55*erode.r;
   outgoingLight+=diffuseColor.rgb*(soilGI*(.7+storm.z)+beam*aim*vec3(4.4,4.21,3.3));
   outgoingLight+=beam*aim*vec3(.145,.118,.083)*(.23+water)+vec3(1.,.024,.002)*rear*(.17+vehicle.w*.53);
   outgoingLight*=1.-shadow;
   float mirror=mix(.01+.092*rutted,.85,water)*(1.-edge)*(1.-shadow);
   gl_FragColor=vec4(mix(outgoingLight,fogColor,smoothstep(12.,27.,abs(bed.x))),1.-mirror);
  `)
  s.vertexShader='attribute float puddle;varying float bedDepth;\n'+s.vertexShader.replace('bed=track;','bed=track;bedDepth=puddle;')
  s.fragmentShader='varying float bedDepth;\n'+s.fragmentShader
 }
 return mat
}
export async function groundAssets(){
 const names=['earth','earth-n','litter','litter-n','gravel','gravel-n','stone','stone-n','relief']
 const loaders=new T.TextureLoader(),tex={}
 const maps=Promise.all(names.map(async(n,i)=>{
  const t=await loaders.loadAsync('./terrain/'+n+(i===8?'.png':'.jpg'))
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=i===8?2:4
  if(i%2===0&&i<8)t.colorSpace=T.SRGBColorSpace
  tex[['mud','earthN','leaves','leavesN','gravel','gravelN','rock','rockN','relief'][i]]={value:t}
 }))
 const [model]=await Promise.all([new GLTFLoader().loadAsync('./terrain/boulders.glb'),maps])
 return {tex,stone:model.scene.children}
}
export function ground(scene,light,vars,{tex,stone}){
 const mat=material(tex,vars),tiles=[]
 const stoneMat=stone[0].material
 stoneMat.color.setRGB(.31,.43,.342);stoneMat.roughness=.6
 const scatter=new T.MeshStandardMaterial({color:0xb7a789,roughness:.58})
 const pebble=new T.DodecahedronGeometry(1,0)
 const rng=seed(40043)
 const offsets=[0]
 for(let i=1;i<=23;i++)offsets.push(i*.24)
 offsets.push(5.9,6.4,7,8,9.5,11,14,18,23,30,40,55)
 offsets.unshift(...offsets.slice(1).reverse().map(v=>-v))
 const side=offsets.length
 for(let start=-40;start<course.length+75;start+=40){
  const group=new T.Group()
  const v=[],attr=[],bounce=[],water=[],indices=[]
  for(let i=0;i<=120;i++){
    const s=start+i/3,base=course.base(s)
    const far=Math.min(1,Math.abs(course.base(s+5).a-course.base(s-5).a)*3)
    for(let j=0;j<side;j++){
     let d=offsets[j]
     if(Math.abs(d)>18)d*=1-.63*far*smooth(Math.abs(d),18,55)
     let m=course.at(s,d)
     if(s===330)m=course.at(s+.001,d)
     if(s===256)m.y=course.at(s-.001,d).y
     v.push(m.x,m.y+m.depth,m.z)
     attr.push(d,s,abs(d)-m.w,m.rut)
     water.push(m.depth)
     light.gi(s,d).toArray(bounce,bounce.length)
     const a=i*side+j
     if(i&&j&&!course.spans.some(([lo,hi])=>s>lo&&s<=hi))indices.push(a-side-1,a-side,a-1,a-1,a-side,a)
    }
  }
  const g=new T.BufferGeometry()
  for(const [n,d,size] of [['position',v,3],['track',attr,4],['bounce',bounce,3],['puddle',water,1]])g.setAttribute(n,new T.Float32BufferAttribute(d,size))
  g.setIndex(indices);g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat)
  mesh.receiveShadow=true;group.add(mesh)
  const list=[[],[],[]],tmp=new T.Object3D()
  for(let i=0;i<670;i++){
    const s=start+40*rng(),base=course.base(s)
    if(base.bridge||s>251&&s<335)continue
    const k=i<24?0:i<72?1:2
    const sign=rng()>.5?1:-1
    const b=sign*base.open
    let r=k===0?.68+2.1*rng()+(b<-.4?2.7*rng():0):k===1?.11+rng()*.39:.014+.102*rng()**2
    const d=sign*(k===0?(base.w+.82+r*(1.32+1.04*rng())+rng()*4):k===1?(base.w-.14+rng()*2.8):(.43+5.3*rng()))
    const p=course.at(s,d)
    if((b>.6&&k===0)||p.depth>.02||k===1&&b<-.4)continue
    if(k===2&&abs(d)<base.w-.4)r*=.61
    tmp.position.set(p.x,p.y-r*(k===0?.33:.16),p.z)
    tmp.scale.set(r,r*(k===0?.79+.63*rng()+max(0,-b)*1.9:.24+.52*rng()),r*(.5+rng()*.69))
    tmp.rotation.set(rng()*.35,rng()*6.28,rng()*.26)
    tmp.updateMatrix()
    list[k].push(tmp.matrix.clone())
  }
  // Weathered stone at the two exposed abutments.
  for(const [s,sign] of [[256,-1],[330,1]])if(start<=s&&s<start+40){
   for(let j=-10;j<=10;j++){
    const d=j*2.25,p=course.at(s+sign*1.26,d)
    const r=1.6+rng()*1.7
    tmp.rotation.set(.04,rng()*6.28,.06)
    tmp.scale.set(r,Math.max(4,p.y-course.base(s).y+17),r*1.45)
    tmp.position.set(p.x,p.y-tmp.scale.y*.77+(Math.abs(j)>2?1.9*rng():-.69),p.z)
    tmp.updateMatrix();list[0].push(tmp.matrix.clone())
   }
  }
  if(start===320){
    for(let j=0;j<42;j++){
     const dd=-6-rng()*39,ss=330+rng()*23,p=course.at(ss,dd)
     const scale=4.2+2.3*rng()
     tmp.scale.set(scale,scale*(.87+rng()),scale)
     tmp.position.set(p.x,Math.max(course.base(330).y-13,p.y-.39*scale),p.z)
     tmp.rotation.set(rng()*.34,rng()*6.28,rng()*.18)
     tmp.updateMatrix();if(dd<-12)list[0].push(tmp.matrix.clone())
    }
   }
  for(let i=0;i<3;i++){
   if(!list[i].length)continue
   const m=new T.InstancedMesh(i===0?stone[2].geometry:pebble,i===0?stoneMat:scatter,list[i].length)
   list[i].forEach((a,j)=>{m.setMatrixAt(j,a);if(i)m.setColorAt(j,new T.Color().setScalar(.048+rng()*.23))})
   m.receiveShadow=true;m.castShadow=i===0;group.add(m)
  }
  tiles.push({start,group});scene.add(group)
 }
 return s=>{for(let {start,group} of tiles)group.visible=start+40>s-18&&start<s+159}
}
