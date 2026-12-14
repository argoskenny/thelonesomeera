import * as T from 'three'
import {transport} from './transport.js'

// Static diffuse radiance transport in a grid with 1/3 m cells.
// Each sweep propagates incoming radiance through empty cells and stops
// on solid geometry. Redistribute at the hit surfaces with their albedo.
const W=192,H=46,D=384, N=W*H*D, Z=W*H
const min=new T.Vector3(-10,-1/3,-93)

async function lightField(ctx){
  const {scene,lights,canopies}=ctx
  const solid=new Uint8Array(N),albedo=new Uint8Array(N*3)
  const lo=new T.Vector3(), hi=new T.Vector3(), box=new T.Box3()
  function stamp(b,c,opacity){
    lo.copy(b.min).sub(min).multiplyScalar(3).floor().max(new T.Vector3())
    hi.copy(b.max).sub(min).multiplyScalar(3).floor().min(new T.Vector3(W-1,H-1,D-1))
    for(let z=lo.z;z<=hi.z;z++) for(let y=lo.y;y<=hi.y;y++) for(let x=lo.x;x<=hi.x;x++){
      const i=z*Z+y*W+x
      if(solid[i]>opacity) continue
      solid[i]=opacity
      albedo[i*3]=Math.round(Math.min(c.r,.75)*255);albedo[i*3+1]=Math.round(Math.min(c.g,.75)*255);albedo[i*3+2]=Math.round(Math.min(c.b,.75)*255)
    }
  }
  stamp(new T.Box3(new T.Vector3(-11,-.35,-95),new T.Vector3(55,-.001,36)),new T.Color(.095,.094,.11),255)
  // Large static architectural pieces provide conservative occluders.
  scene.traverse(o=>{
    if(!o.isMesh || o.isInstancedMesh || !o.material.color || o.material.transparent)return
    const g=o.geometry
    if(!g.isBoxGeometry && g.type!=='BoxGeometry' && g.type!=='CylinderGeometry')return
    if(!g.boundingBox) g.computeBoundingBox()
    const e=o.matrixWorld.elements
    const a=g.boundingBox.getSize(lo)
    const w=a.x*Math.hypot(e[0],e[1],e[2]),h=a.y*Math.hypot(e[4],e[5],e[6]),d=a.z*Math.hypot(e[8],e[9],e[10])
    if(w*h*d<.025 || w*h+w*d+h*d<.24) return
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
    if(box.max.y<.12)return
    stamp(box,o.material.color,255)
  })
  for(const [p,r] of canopies)stamp(box.setFromCenterAndSize(p,new T.Vector3(r*1.5,r,r*1.5)),new T.Color(.065,.11,.028),52)
  const data=await transport({W,H,D,min,solid,albedo,lights})
  const tex=new T.Data3DTexture(data,W,H,D)
  tex.type=T.HalfFloatType;tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

// One light list per two-metre square, across both axes. Offset the
// lookup by half a cell in the cull so no light vanishes at its near edge.
function pack(lights){
  const street=lights.filter(l=>l.type==='lamp')
  const data=new Float32Array(24*32*64*4)
  for(let z=0;z<64;z++)for(let x=0;x<32;x++){
    const near=lights.map(l=>{
      const dx=l.p.x-(min.x+2*x+1),dz=l.p.z-(min.z+2*z+1)
      const d=dx*dx+dz*dz
      return [l,d<(l.r+1.42)**2?Math.max(l.c.r,l.c.g,l.c.b)/(1+d):0]
    }).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,12)
    near.forEach(([l],i)=>{
      const {p,c,r,type}=l
      data.set([p.x,p.y,p.z,r,c.r,c.g,c.b,type==='headlight'?2:type==='lamp'?4+street.indexOf(l):0],96*(z*32+x)+i*8)
    })
  }
  const tex=new T.DataTexture(data,24,32*64,T.RGBAFormat,T.FloatType)
  tex.needsUpdate=true
  return tex
}

export const lightGLSL=`
uniform highp sampler3D uRoom;
uniform highp sampler2D uLights;
uniform highp sampler2D uAtlas;
uniform vec2 uTiles;
float penumbra(vec2 uv,float depth,vec2 radius,float bias){
  float vis=0.;
  vec2 delta=radius*.89;
  vec2 f=vec2(.92,.38);
  for(int j=0;j<9;j++){
    f=mat2(-.737,.675,-.675,-.737)*f;
    float hit=texture(uAtlas,uv+delta*f*(float(j)+.5)/8.5).r;
    vis+=smoothstep(-bias,bias,hit-depth+bias*1.32);
  }
  return vis/9.;
}
float skyShadow(vec3 world){
  vec2 uv=vec2(.5-(world.z+29.)/128.,.5-(world.x-22.)/64.);
  if(any(greaterThan(abs(uv-.5),vec2(.49))))return 1.;
  uv.y=1.-(1.-uv.y)*2.5/uTiles.y;
  return penumbra(uv,22.-world.y,vec2(.008)/uTiles,.031);
}
float streetShadow(vec3 l,float kind){
  if(kind<3.5||l.y<=.25)return 1.;
  vec2 uv=vec2(-l.x,l.z)*.1339746/l.y;
  float mask=1.-smoothstep(.43,.49,max(abs(uv.x),abs(uv.y)));
  if(mask<=0.)return 1.;
  vec2 tile=vec2(mod(kind-4.,uTiles.x),floor((kind-4.)/uTiles.x));
  vec2 st=(tile+uv+.5)/uTiles;
  float shade=penumbra(st,l.y,vec2(.00368)/uTiles,.018+.009*l.y);
  return mix(1.,shade,mask*.89);
}
vec4 probe(vec3 p){
  return texture(uRoom, (p-vec3(-10.,-.33333,-93.))/vec3(64.,15.33333,128.));
}
int cluster(vec3 p){
  ivec2 cell=clamp(ivec2((p.xz+vec2(10.,93.))*.5),ivec2(0),ivec2(31,63));
  return cell.y*32+cell.x;
}
float decay(vec3 a,vec3 dir,float kind,float range){
  float d=dot(a,a);
  float cutoff=max(0.,1.-d*d/(range*range*range*range));
  float beam=kind==2.0?mix(.018,1.,smoothstep(.65,.97,-dir.z)):kind>.5?mix(.10,1.,smoothstep(-.28,.4,dir.y)):1.;
  return beam*cutoff*cutoff/(.28+d);
}
`

export async function illuminate(ctx){
  const lamps=ctx.lights.filter(l=>l.type==="lamp").length
  const uniforms={uAtlas:{value:null},uTiles:{value:new T.Vector2(5,Math.ceil(lamps/5)+2.5)},uBreeze:{value:0},uRoom:{value:null},uLights:{value:pack(ctx.lights)}}
  const materials=new Set()
  ctx.scene.traverse(o=>{if(o.material?.isMeshStandardMaterial) materials.add(o.material)})
  for(const m of materials){
    const prev=m.onBeforeCompile, id=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>id+'-radiosity'
    m.onBeforeCompile=function(s,r){
      prev.call(this,s,r)
      Object.assign(s.uniforms,uniforms)
      if(m.alphaTest>0 && m.vertexColors){
        s.vertexShader='uniform float uBreeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float edge=pow(fract(uv.y*1.9999),2.);
          float wind=uBreeze*1.25+.87*position.x-.39*position.z;
          transformed.x+=edge*.031*sin(wind);
          transformed.y+=edge*.017*sin(wind*1.46+.8);
        `)
      }
      s.fragmentShader=lightGLSL+s.fragmentShader.replace('#include <lights_fragment_maps>',`
        vec3 lpWorld=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 lpN=inverseTransformDirection(geometryNormal,viewMatrix);
        vec4 transport=probe(lpWorld+lpN*.38);
        #include <lights_fragment_maps>
        float access=min(1.,transport.a*1.28)*(.64+.41*skyShadow(lpWorld+lpN*.04));
        iblIrradiance*=vec3(.57,.85,1.27)*(.135+.88*access)*(.75+.25*lpN.y);
        radiance*=.10+access*.78;
        irradiance+=transport.rgb*4.15+vec3(.043,.083,.15);
        for(int i=0;i<12;i++){
          ivec2 idx=ivec2(2*i,cluster(lpWorld));
          vec4 src=texelFetch(uLights,idx,0);
          if(src.w<.01)break;
          vec3 l=src.xyz-lpWorld;
          if(dot(l,l)>src.w*src.w)continue;
          vec3 ld=normalize(l);
          if(dot(lpN,ld)<0.)continue;
          vec4 col=texelFetch(uLights,idx+ivec2(1,0),0);
          directLight.color=col.rgb*decay(l,ld,col.a,src.w)*streetShadow(l-lpN*.032,col.a);
          directLight.direction=mat3(viewMatrix)*ld;
          directLight.visible=true;
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        }
      `)
    }
  }
  uniforms.uRoom.value=await lightField(ctx)
  return uniforms
}
