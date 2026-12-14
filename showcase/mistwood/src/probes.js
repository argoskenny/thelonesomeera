import * as THREE from 'three'
import { height, path, river, bank } from './world.js'

// Low frequency transport. The grid encodes the two lighting bases separately:
// D65-ish sky (measured from the HDR), and unit direct sunlight. A run-time
// linear combination tracks the changing spectrum without rebaking geometry.
export function transport(ctx, hdr) {
  const W=88,H=21,S=W*W,N=S*H, pitch=2, count=20
  const opacity=new Float32Array(N), albedo=new Float32Array(N*3)
  const direct=new Float32Array(N), sky=new Float32Array(N)
  const columns = new Float32Array(S)
  const wx=i=>(i-W*.5+.5)*pitch, wy=j=>j*pitch-5
  const set=(i,alpha,r,g,b)=>{
    if(alpha<=opacity[i])return
    opacity[i]=alpha
    albedo[i*3]=r;albedo[i*3+1]=g;albedo[i*3+2]=b
  }
  for(let z=0;z<W;z++)for(let x=0;x<W;x++){
    const i=x+z*W, u=wx(x),v=wx(z),h=height(u,v)
    columns[i]=h
    const green=Math.min(Math.abs(path(v)-u),Math.abs(river(v)-u)-bank(v))>1
    for(let j=0;j<H&&wy(j)<h+.53;j++) {
      if(green)set(i+j*S,1,.088,.135,.047)
      else set(i+j*S,1,.115,.083,.054)
    }
  }
  const blob=(cx,cy,cz,rx,ry,a,r,g,b)=>{
    const ix=cx/pitch+W*.5-.5,iy=(cy+5)/pitch,iz=cz/pitch+W*.5-.5
    const dr=Math.max(.72,rx/pitch),dy=Math.max(.72,ry/pitch)
    for(let y=Math.max(0,Math.ceil(iy-dy));y<=Math.min(H-1,iy+dy);y++)
    for(let z=Math.max(0,Math.ceil(iz-dr));z<=Math.min(W-1,iz+dr);z++)
    for(let x=Math.max(0,Math.ceil(ix-dr));x<=Math.min(W-1,ix+dr);x++) {
      const d=((x-ix)**2+(z-iz)**2)/(dr*dr)+(y-iy)**2/(dy*dy)
      if(d<1)set(x+z*W+y*S,a*Math.min(1,(1-d)*2.7),r,g,b)
    }
  }
  for(const c of ctx.colliders){
    if(c.r<.35)continue
    const h=height(c.x,c.z)
    if(c.top!=null)blob(c.x,h,c.z,c.r,c.top-h,.95,.126,.138,.115)
    else blob(c.x,h+5,c.z,c.r,6,.72,.115,.073,.048)
  }
  for(const c of ctx.crowns)blob(c.x,c.y,c.z,c.r,c.ry,.46,.126,.235,.073)

  // Fibonacci sphere links. Partially occupied cells use stochastic
  // alpha tests. The same visibility graph serves every diffuse bounce.
  const links=new Int32Array(N*count)
  const rays=[]
  for(let k=0;k<=count;k++){
    const y=1-(k+.5)*2/count,a=k*2.39996,d=Math.sqrt(Math.max(0,1-y*y))
    rays.push(k===count?[.34,.27,-.9]:[Math.cos(a)*d,y,Math.sin(a)*d])
  }
  let state=1789
  for(let j=0,i=0;j<H;j++)for(let z=0;z<W;z++)for(let x=0;x<W;x++,i++){
    const ground = opacity[i]===1 && wy(j)<=columns[x+z*W]+.54
    let up=0,vis=0
    for(let k=0;k<=count;k++){
      const [dx,dy,dz]=rays[k]
      let hit=-1,T=1
      let px=x+.5,py=j+.5,pz=z+.5
      for(let s=1;s<=26;s++){
        px+=dx;py+=dy;pz+=dz
        if(px<0||px>=W||py<0||py>=H||pz<0||pz>=W)break
        const idx=(px|0)+(pz|0)*W+(py|0)*S
        if(i===idx||opacity[idx]<=0)continue
        if(k===count) {
          T*=1-opacity[idx]
          if(T<.01)break
        } else {
          state=(Math.imul(state,1664525)+1013904223)>>>0
          if(state/4294967296<opacity[idx]){hit=idx;break}
        }
      }
      if(k===count)direct[i]=T*(ground?.27:.31)
      else {
        links[i*count+k]=hit
        if(dy>0){up++;if(hit<0)vis++}
      }
    }
    sky[i]=vis/up
  }
  const illumination=hdr.image.data, skyRGB=[0,0,0]
  let weight=0
  for(let i=0;i<hdr.image.width*hdr.image.height/2;i+=43) {
    const theta=Math.PI*Math.floor(i/hdr.image.width)/hdr.image.height
    const w=Math.sin(theta)*Math.cos(theta)
    for(let c=0;c<3;c++)skyRGB[c]+=THREE.DataUtils.fromHalfFloat(illumination[i*4+c])*w
    weight+=w
  }
  const irradiance=skyRGB.map(v=>v/weight*Math.PI*.48)
  const bake=(source,skyTerm)=>{
    const result=new Uint16Array(N*4)
    let star=new Float32Array(N*3),next=new Float32Array(N*3)
    for(let i=0;i<N;i++)for(let c=0;c<3;c++)star[3*i+c]=source[i]*(skyTerm?irradiance[c]:1)*albedo[i*3+c]
    const sum=new Float32Array(N*3)
    for(let bounce=0;bounce<2;bounce++){
      for(let i=0;i<N;i++) {
        let r=0,g=0,b=0
        for(let k=0;k<count;k++){
          const l=links[i*count+k]*3
          if(l<0)continue
          r+=star[l];g+=star[l+1];b+=star[l+2]
        }
        const j=i*3
        sum[j]+=r/count;sum[j+1]+=g/count;sum[j+2]+=b/count
        next[j]=r/count*albedo[j];next[j+1]=g/count*albedo[j+1];next[j+2]=b/count*albedo[j+2]
      }
      const swap=star;star=next;next=swap
    }
    for(let i=0;i<N;i++){
      for(let c=0;c<3;c++)result[4*i+c]=THREE.DataUtils.toHalfFloat(sum[i*3+c])
      result[4*i+3]=THREE.DataUtils.toHalfFloat(source[i])
    }
    const map=new THREE.Data3DTexture(result,W,W,H)
    map.format=THREE.RGBAFormat;map.type=THREE.HalfFloatType
    map.minFilter=map.magFilter=THREE.LinearFilter
    map.needsUpdate=true
    return {value:map}
  }
  const u={bounceSun:bake(direct,false),bounceSky:bake(sky,true),giSun:ctx.sunColor,giNight:ctx.dusk}
  const patched=new Set()
  ctx.scene.traverse(obj=>{
    if(!obj.material)return
    for(const m of [obj.material].flat()){
      if(!m.isMeshStandardMaterial||patched.has(m))continue
      patched.add(m)
      const hook=m.onBeforeCompile, key=m.customProgramCacheKey()
      m.customProgramCacheKey=()=>key+'-localGI'
      m.onBeforeCompile=(shader,r)=>{
        hook.call(m,shader,r)
        // Opaque HDR target alpha doubles as the wet-surface mask.
        if(['alluvium','lichen','storm-scans'].includes(key)){
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
            #include <opaque_fragment>
            gl_FragColor.a=.45+.55*smoothstep(.12,.48,roughnessFactor);
          `)
        }
        Object.assign(shader.uniforms,u)
        shader.fragmentShader=`
          uniform highp sampler3D bounceSun;
          uniform highp sampler3D bounceSky;
          uniform vec3 giSun;
          uniform float giNight;
        `+shader.fragmentShader.replace('#include <lights_fragment_maps>',`
          #include <lights_fragment_maps>
          vec3 giP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec3 giN=inverseTransformDirection(normal,viewMatrix);
          vec3 addr=(giP+giN*.68+vec3(0.,.68,0.)).xzy/vec3(176.,176.,42.)+vec3(.5,.5,6./42.);
          vec4 localSky=texture(bounceSky,addr),localSun=texture(bounceSun,addr);
          vec3 skylight=mix(vec3(.87,.99,1.075),vec3(.19,.315,.62),giNight);
          float openSky=.25+.86*localSky.a;
          vec3 bounce=(localSky.rgb*skylight+localSun.rgb*giSun)*(.9-.32*giN.y);
          irradiance+=bounce;
          iblIrradiance*=openSky*skylight;
          radiance*=skylight*(.42+.76*localSky.a);
        `)
      }
      m.needsUpdate=true
    }
  })
  return {probes:N, surfaces:patched.size,irradiance}
}
