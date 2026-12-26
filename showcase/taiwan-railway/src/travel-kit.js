import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { microFinish } from './surfaces.js'

// A single draw per moving article, even with the ridges, wheel hubs,
// twin telescoping rails and buckles on the small carry-on case.
export function carryOn(type,ink,handle) {
  const parts=[]
  const part=(g,tint,x,y,z)=>{
    const geo=g.index?g.toNonIndexed():g
    geo.translate(x,y,z)
    const color=new T.Color(tint)
    const data=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    for(let k=0;k<data.count;k++)data.setXYZ(k,color.r,color.g,color.b)
    geo.setAttribute('color',data)
    parts.push(geo)
  }
  const box=(w,h,d,r,...args)=>part(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),...args)
  const dark=0x202123,chrome=0xa6a7a1
  if(type==='case') {
    box(.263,.508,.346,.047,ink,0,.322,0)
    box(.267,.512,.027,.012,dark,0,.322,.034)
    for(let i=-3;i<=3;i++) box(.011,.403,.012,.004,ink,i*.03,.322,.173)
    for(const side of [-1,1]){
      box(.012,handle-.56,.023,.005,chrome,side*.066,(handle+.56)/2,-.035)
      box(.273,.328,.013,.006,ink,0,.312,side*.093)
      for(const dir of [-1,1]){
        const wheel=(r,w)=>new T.CylinderGeometry(r,r,w,14).rotateZ(Math.PI/2)
        part(wheel(.034,.034),dark,.1*side,.034,.123*dir)
        part(wheel(.014,.039),chrome,.1*side,.034,.123*dir)
        box(.024,.034,.028,0,dark,.1*side,.061,.123*dir)
      }
    }
    box(.171,.032,.039,.012,dark,0,handle,-.035)
    box(.103,.014,.037,.006,dark,0,.582,.065)
    box(.047,.072,.008,.004,0xe0b874,-.051,.512,.172)
    box(.028,.005,.002,0,dark,-.051,.521,.176)
  } else {
    box(.073,.151,.011,.006,dark,0,0,0)
    box(.065,.139,.001,0,0xb3d5d9,0,0,-.006)
    box(.031,.032,.004,.006,0x464647,-.018,.056,.006)
    for(const y of [.05,.063])part(new T.CylinderGeometry(.005,.005,.004,10).rotateX(Math.PI/2),0x12161c,-.023,y,.008)
  }
  const item=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({
    vertexColors:true,metalness:.26,roughness:.46,...microFinish(.067)
  }))
  item.castShadow=item.receiveShadow=true
  return item
}

export function apparel(source,id,dye) {
  const mat=source.clone()
  mat.map.anisotropy=4
  mat.side=T.FrontSide
  mat.roughness=.79
  const tone=new T.Color(dye)
  const threshold=[1.42,1.48,1.36,1.49,1.31,1.51,1.49][id]
  const waist=[.92,.94,.89,.92,.84,.98,.96][id]
  mat.onBeforeCompile=shader=>{
    shader.uniforms.garment={value:tone}
    shader.uniforms.cut={value:new T.Vector2(waist,threshold)}
    shader.vertexShader='attribute vec4 tailoring; varying vec4 trim; varying vec3 bindPoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n trim=tailoring;bindPoint=position;')
    shader.fragmentShader='varying vec4 trim; varying vec3 bindPoint; uniform vec3 garment; uniform vec2 cut;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 c=diffuseColor.rgb;
        float head=smoothstep(cut.y-.032,cut.y+.044,bindPoint.y);
        float sleeve=smoothstep(.214,.28,abs(bindPoint.x));
        float fabric=(1.-head)*smoothstep(cut.x-.03,cut.x+.025,bindPoint.y+.061*sleeve);
        float albedo=dot(c,vec3(.24,.64,.12));
        float face=head*smoothstep(.035,.18,albedo);
        vec3 cloth=mix(c,vec3(albedo),.83)*garment;
        // Preserve the original weave and shading on the darker jackets.
        cloth+=pow(max(albedo,0.),.68)*garment*.21;
        diffuseColor.rgb=mix(c,cloth,fabric);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.08,.91,.79),face);
        if(trim.w>0.)diffuseColor.rgb=trim.rgb;
      `).replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        roughnessFactor=trim.w>0.?trim.w:mix(.79,.51,face);
        metalnessFactor=trim.w>0.&&trim.w<.3?.67:0.;
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        float edge=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.76,.59)*(.068+.18*face);
        reflectedLight.indirectSpecular+=edge*(.023*fabric+.036*face)*vec3(.98,.9,.81);
      `)
  }
  return mat
}

export function contactShadow() {
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#120d0ac7')
  g.addColorStop(.35,'#100d0a77')
  g.addColorStop(1,'#100c0900')
  ctx.fillStyle=g
  ctx.fillRect(0,0,64,64)
  return new T.Mesh(new T.PlaneGeometry(.98,.78).rotateX(-Math.PI/2),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),transparent:true,depthWrite:false,opacity:.79
  }))
}
