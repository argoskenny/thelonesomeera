// Shared geometry and materials for live wood, epiphytes, leaves and herbs.
// The foliage atlas has distinct UV islands for near fronds and large sprays.
import * as T from 'three'
const {abs,cos,sin,PI,max,min} = Math
export const tau=2*PI, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const dir = (a,length=1,y=0) => v(cos(a)*length,y,sin(a)*length)
export const add=(p,a,length,y)=>dir(a,length,y).add(p)
const Y=v(0,1,0), Z=v(0,0,1)
export class Batch {
  p=[]; n=[]; uv=[]; c=[]; index=[]; flex=[]
  vertex(p,n,u,w,r,g,b,flex=0){
    this.p.push(p.x,p.y,p.z); this.n.push(n.x,n.y,n.z); this.uv.push(u,w)
    this.c.push(r,g,b);this.flex.push(flex)
  }
  quad(a,b,c,d){this.index.push(a,b,c,c,b,d)}
  geometry(){
    const geo=new T.BufferGeometry()
    for (const [key,data,count] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3],['flex',this.flex,1]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,count))
    geo.setIndex(this.index)
    return geo
  }
}

// Parallel-transported frames keep the seams aligned through bends.
// Each control point carries radius, contact shade, moss and bend compliance.
export function woodyStrip(batch,points,sides,kind,phase,lobes=0){
  let u,vDist=phase/5
  const n=v(),forward=v(),side=v(),p=v()
  // The coarser wood mesh references the same control frames and vertices,
  // preserving the end points, limb joints and texture seams during LOD swaps.
  if(batch.lod){
    const step=sides>7?2:1, rings=points.length
    const radial=sides>=5?2:1,stride=sides+1
    const start=batch.flex.length
    for(let j=0;j<rings-1;j+=step){
      const a=start+j*stride,b=start+min(rings-1,j+step)*stride
      for(let i=0;i<sides;i+=radial){
        const next=min(sides,i+radial)
        batch.lod.push(a+i,a+next,b+i,b+i,a+next,b+next)
      }
    }
  }
  const reps=max(1,Math.round(points[1][1]*tau/1.26))
  for(let i=0;i<points.length;i++){
    const [center,r,light=1,moss=0,bend=0]=points[i]
    if(i>0)vDist+=center.distanceTo(points[i-1][0])*(kind?.73:.43)
    forward.subVectors(points[min(points.length-1,i+1)][0],points[max(0,i-1)][0]).normalize()
    if(!u) u=v().crossVectors(forward,abs(forward.y)>.89?Z:Y).normalize()
    side.crossVectors(forward,u).normalize()
    u.crossVectors(side,forward).normalize()
    for(let j=0;j<=sides;j++){
      const a=tau*j/sides, k=batch.flex.length
      const wave=lobes*(sin(5*a+phase+vDist*.71)*.61+cos(3*a+vDist+phase)+.35*cos(8*a-phase))
      n.copy(u).multiplyScalar(cos(a)).addScaledVector(side,sin(a))
      p.copy(center).addScaledVector(n,r*(1+wave))
      const tint=light*(1+wave*.57)
      batch.vertex(p,n,phase+j/sides*reps,vDist,tint,moss*(.77+.38*n.y-.2*n.x+.18*cos(a*3+phase)),kind,bend)
      if(i&&j)batch.quad(k-sides-2,k-sides-1,k-1,k)
    }
  }
}

const patch=(x,y,w,h,pivot=.5)=>[x/2048,1-(y+h)/2048,w/2048,h/2048,pivot]
export const atlas={
  crown:[patch(7,8,667,1009),patch(690,8,664,1009),patch(1371,8,667,1009)],
  sprig:[patch(1032,1544,496,496,.46),patch(1544,1544,496,496,.46)],
  fern:[patch(76,1124,177,874,.53),patch(303,1036,175,761,.63),patch(717,1126,159,820,.62),patch(510,1540,145,480,.54)],
  shrub:[patch(1118,1232,150,204,.58),patch(1362,1223,146,199,.55),patch(1242,1035,138,199,.65)],
  grass:[patch(1635,1403,151,80),patch(1830,1405,127,62),patch(1650,1481,125,50),patch(1823,1472,114,60)]
}

// Orient the tangent strip along its stem. A sag profile makes fern tips
// droop; the vertex AO gradient darkens the protected interior of each plant.
export function leaf(batch,start,axis,a,roll,w,rect,rgb,flex,segments=1,sag=0,rootFlex=0){
  if(batch.far){
    const first=batch.flex.length
    const stride=segments<=2?segments:segments>=8?4:2
    for(let j=0;j<segments;j+=stride){
      const a=first+2*j,b=first+2*min(segments,j+stride)
      batch.far.push(a,a+1,b,b,a+1,b+1)
    }
  }
  const side=dir(a+PI/2).applyAxisAngle(axis.clone().normalize(),roll)
  const [u0,v0,du,dv,pivot]=rect
  const n=v(),p=v(),tangent=v()
  for(let i=0;i<=segments;i++){
    const t=i/segments,k=batch.flex.length
    tangent.copy(axis);tangent.y+=sag*(1-2*t)
    n.crossVectors(side,tangent).normalize()
    if(n.y<0)n.negate()
    n.y+=.52;n.normalize()
    const tint=(segments>1?.25:.58)+(segments>1?.9:.51)*Math.sqrt(t)
    for(let j=0;j<2;j++){
      p.copy(start).addScaledVector(axis,t).addScaledVector(side,(j-pivot)*w);p.y+=t*(1-t)*sag
      batch.vertex(p,n,u0+du*j,v0+dv*t,rgb[0]*tint,rgb[1]*tint,rgb[2]*tint,rootFlex+(flex-rootFlex)*t)
    }
    if(i)batch.quad(k-2,k-1,k,k+1)
  }
}

export async function plantMaterials(ctx){
  const loader=new T.TextureLoader()
  const [bark,barkN,barkR,old,oldN,oldR,moss,leaves,surface]=await Promise.all([
    'cedar-diff','cedar-nor_gl','cedar-arm','camphor-diff','camphor-nor_gl','camphor-arm','moss','leaf','leaf-surface'
  ].map(async name=>{
    const tex=await loader.loadAsync('./assets/plants/'+name+'.webp')
    if(!/arm|nor|surface/.test(name))tex.colorSpace=T.SRGBColorSpace
    if(!name.startsWith('leaf'))tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.anisotropy=name.startsWith('leaf')?2:4
    return tex
  }))
  const wood=new T.MeshStandardMaterial({map:bark,normalMap:barkN,normalScale:new T.Vector2(1.24,1.13),roughnessMap:barkR,vertexColors:true})
  surface.repeat.y=2
  const foliage=new T.MeshStandardMaterial({map:leaves,normalMap:surface,alphaTest:.36,side:T.DoubleSide,roughness:.61,vertexColors:true})
  const leafDepth=new T.MeshDepthMaterial({map:leaves,alphaTest:.38,depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  const woodDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  function wind(s){
    s.uniforms.botanicTime=ctx.time
    s.vertexShader='uniform float botanicTime; attribute float flex;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 anchor=position;
      #ifdef USE_INSTANCING
        anchor=(instanceMatrix * vec4(position,1.)).xyz;
      #endif
      float flow=dot(anchor.xz,vec2(.49,.26));
      float gust=sin(flow+botanicTime*1.64)+.46*sin(1.9*flow+botanicTime*.86);
      float flick=.19*sin(flow*4.9+botanicTime*3.3+anchor.y*2.14);
      transformed+=vec3(gust+flick,.29*flick+gust*.08,.38*gust-.72*flick)*flex;
    `)
  }
  woodDepth.onBeforeCompile=leafDepth.onBeforeCompile=wind
  wood.onBeforeCompile=s=>{
    wind(s)
    Object.assign(s.uniforms,{oldTree:{value:old},oldNormal:{value:oldN},oldARM:{value:oldR},mossLayer:{value:moss}})
    s.fragmentShader='uniform sampler2D oldTree,oldNormal,oldARM,mossLayer;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec2 barkUV=vMapUv;
        vec3 treeColor=mix(diffuseColor.rgb*2.63,texture2D(oldTree,barkUV).rgb*.58,vColor.b);
        treeColor*=clamp(1.+(treeColor.g-.145)*3.2,.61,1.48);
        vec3 richMoss=texture2D(mossLayer,barkUV*vec2(1.43,2.1)).rgb;
        vec3 treeARM=mix(texture2D(roughnessMap,barkUV).rgb,texture2D(oldARM,barkUV).rgb,vColor.b);
        float fuzz=smoothstep(.57,.95,vColor.g+richMoss.g*.71+treeColor.r*.71+(treeARM.r-.89)*.88);
        diffuseColor.rgb=mix(treeColor,richMoss*vec3(.55,.67,.71),fuzz)*vColor.r*mix(.52,1.,treeARM.r);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=mix(.19+.43*treeARM.g,.93,fuzz);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 barkNormal=mix(texture2D(normalMap,barkUV).xyz,texture2D(oldNormal,barkUV).xyz,vColor.b)*2.-1.;
        barkNormal.xy*=normalScale;
        normal=normalize(tbn*barkNormal);
      `)
  }
  foliage.onBeforeCompile=s=>{
    wind(s)
    s.fragmentShader='uniform float botanicTime;\n'+s.fragmentShader
    // Broad, diffuse transmission from the shadowed front side of a thin leaf.
    s.fragmentShader=s.fragmentShader
      .replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        // Screen-door fade in the last 24 cm before the near plane.
        float leafProximity=smoothstep(.17,.41,length(vViewPosition));
        if(leafProximity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+botanicTime*9.))discard;
      `)
      .replace('#include <roughnessmap_fragment>',`
        // RG stores the scanned leaf slope and B a mottled wetness response.
        // The second atlas is only the understorey half of the albedo sheet.
        float leafNear=(1.-smoothstep(6.,18.,length(vViewPosition)))*step(vMapUv.y,.4995);
        vec3 leafSurface=texture2D(normalMap,vNormalMapUv).rgb;
        float roughnessFactor=mix(roughness,.302+.31*leafSurface.b,leafNear);
      `)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal*=faceDirection;
        tbn[2]=normal;
      `)
      .replace('#include <normal_fragment_maps>',`
        vec2 leafGradient=(leafSurface.xy*2.-1.)*leafNear*.83;
        normal=normalize(tbn*vec3(leafGradient,sqrt(max(.29,1.-dot(leafGradient,leafGradient)))));
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          float translucency=pow(clamp(dot(-geometryViewDir,directionalLights[0].direction),0.,1.),3.);
          reflectedLight.directDiffuse+=reflectedLight.directDiffuse*translucency*vec3(.63,.43,.19);
          float backLight=.36*max(.0,-dot(geometryNormal,directLight.direction));
          vec3 transmission=diffuseColor.rgb*(.06+backLight)*(.4+.6*translucency)*directLight.color*RECIPROCAL_PI;
          reflectedLight.directDiffuse+=transmission*vec3(1.,.97,.54);
          reflectedLight.indirectDiffuse+=.043*diffuseColor.rgb*skylight;
        #endif
      `)
  }
  return {wood,foliage,leafDepth,woodDepth}
}
