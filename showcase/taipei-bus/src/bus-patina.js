import {marks,abrasionGLSL} from './damage.js'
import * as T from 'three'
import { reflectionGLSL,reflectionUniforms } from './reflections.js'

// R: tooling grain, G: faded patches, B: rain tracks and dry marks, A: scuffs.
// All the bus finishes read the same seamless texture at different scales.
export function patina() {
  const n=512, mask=n-1
  const bytes = new Uint8Array(n*n*4)
  let seed=5083
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const randomGrid=Float32Array.from({length:n*n}, random)
  const noise=(x,y)=>randomGrid[(x&mask)+n*(y&mask)]
  function cell(x,y,dx,dy=dx) {
    const a=(x/dx)|0,b=(y/dy)|0
    const u=x/dx-a,v=y/dy-b
    const x1=(a+1)%(n/dx),y1=(b+1)%(n/dy)
    return (noise(a,b)*(1-u)+noise(x1,b)*u)*(1-v)
      +(noise(a,y1)*(1-u)+noise(x1,y1)*u)*v
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i=4*(x+y*n)
    bytes[i]=255*(random()*.55 + cell(x,y,2)*.45)
    bytes[i+1]=255*(cell(x,y,8)*.32+cell(x,y,16)*.23+cell(x,y,64)*.45)
    const drip=cell(x,y,2,64)*.6+cell(x,y,8,128)*.4
    bytes[i+2]=Math.max(0,drip-.55)*560
  }
  for (let j=0;j<540;j++) {
    let x=random()*n,y=random()*n
    const a=random()*6.28, dx=Math.sin(a), dy=Math.cos(a)
    const length=5+Math.pow(random(),3)*69
    const opacity=50+random()*180
    for (let k=0;k<length;k++) {
      const index=4*((x&mask)+n*(y&mask))+3
      bytes[index]=Math.min(255,bytes[index]+opacity*(.45+.55*random())*Math.sin(Math.PI*k/length))
      x+=dx+(random()-.5)*.18
      y+=dy+(random()-.5)*.18
    }
  }
  const map=new T.DataTexture(bytes,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

export function finishFactory(mask,kind,options) {
  const m = kind===1
    ? new T.MeshPhysicalMaterial({vertexColors:true,clearcoat:.62,clearcoatRoughness:.15,...options})
    : new T.MeshStandardMaterial({vertexColors:true,...options})
  m.userData.finish=kind
  m.defines.BUS_FINISH=kind
  m.onBeforeCompile=shader=>{
    shader.uniforms.abrasion={value:mask}
    shader.uniforms.impacts=marks
    Object.assign(shader.uniforms,reflectionUniforms)
    shader.vertexShader='varying vec3 localP; varying vec2 skin; varying float crown;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', `
        #include <begin_vertex>
        localP=position;
        skin=uv;
        crown=1.-max(max(abs(normal.x),abs(normal.y)),abs(normal.z));
      `)
    shader.fragmentShader=abrasionGLSL+'uniform vec4 impacts[4];\n'+reflectionGLSL+' uniform sampler2D abrasion; varying vec3 localP; varying vec2 skin; varying float crown;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec4 stain=texture2D(abrasion,skin*0.93);
        vec4 fine=texture2D(abrasion,skin*3.87);
        float coarse=stain.g-.5;
        float polish=clamp(3.9*crown,0.,1.);
        float scratches=fine.a*.62+stain.a*.56;
        float roughDelta=(fine.r-.5)*.21 + coarse*.33;
        #if BUS_FINISH==1
          // Dirt is concentrated below the window line and behind the axles.
          float low=1.-smoothstep(.29,1.16,localP.y);
          float wake=1.-smoothstep(.52,1.6,abs(abs(localP.z-.2)-3.));
          float salt=low*clamp(.1+coarse*.38+stain.b*.18+wake*.12,0.,.36);
          diffuseColor.rgb*=.98+.18*coarse-.15*stain.b;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.099,.083,.066),salt);
          diffuseColor.rgb+=vec3(.24,.21,.19)*scratches*(.11+polish);
          roughDelta+=salt*.54-polish*.11;
        #elif BUS_FINISH==2
          // Graphite switchgear: dust, finger polish and scuffed edges.
          diffuseColor.rgb*=1.11+.28*coarse+(stain.r-.5)*.24;
          diffuseColor.rgb+=vec3(.013,.012,.011)*(stain.g*polish+scratches*2.3);
          roughDelta+=scratches*.22-.19*polish;
        #else
          // Brushed stainless and aluminium.
          float brush=texture2D(abrasion,skin*vec2(.62,15.)).r;
          diffuseColor.rgb*=.92+.22*coarse+.18*(brush-.5);
          roughDelta+=.16*(brush-.5)+scratches*.18-.08*polish;
        #endif
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+roughDelta,.14,.91);
      `).replace('#include <opaque_fragment>',`
        #if BUS_FINISH!=2
          vec3 eye=normalize(vViewPosition);
          vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          vec3 locationWorld=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec3 reflection=localRadiance(locationWorld,bounce,roughnessFactor);
          float fresnel=schlick(.064,dot(eye,normal));
          #if BUS_FINISH==1
            float amount=fresnel*(1.-salt);
          #else
            float amount=.22+.36*fresnel;
          #endif
          outgoingLight=mix(outgoingLight,min(reflection,vec3(3.1)),amount);
        #endif
        if(impacts[0].w>0. && localP.y<1.34 && (abs(localP.z)>5.64 || abs(localP.x)>1.11)) {
          for(int i=0;i<4;i++) outgoingLight=scrape(outgoingLight,localP,impacts[i]);
        }
        #include <opaque_fragment>
      `)
  }
  return c=>[m,c]
}

// Project each triangle on one plane with a constant metre-to-texel ratio.
// Averaging its normals avoids long UV streaks across rounded moulding edges.
export function surfaceUV(geo) {
  const {position:p, normal:n, uv} = geo.attributes
  for(let i=0;i<p.count;i+=3) {
    const a=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2))
    const b=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2))
    const c=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2))
    for(let j=i;j<i+3;j++) uv.setXY(j,a>=b&&a>c?p.getZ(j):p.getX(j),b>a&&b>c?p.getZ(j):p.getY(j))
  }
}
