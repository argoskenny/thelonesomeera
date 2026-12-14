import * as T from 'three'
import {bank, height, level, noise, ponds, ramp, river} from './world.js'

const {min,max,abs,hypot,sin,cos,PI}=Math

// A longitudinal flow coordinate follows each bend. Project rock obstacles
// onto that coordinate once; sample the deflection, breaker and wake in GLSL.
function channel(obstacles){
  const position=[], pathData=[], index=[], width=29, rows=1480
  for(let j=0;j<=rows;j++){
    const z=-91+182*j/rows, center=river(z), half=bank(z), h=level(z)
    const nearby=obstacles.filter(o=>z>o.z-o.r*1.9 && z<o.z+o.r*4.2)
    for(let i=0;i<=width;i++) {
      const u=i*2/width-1, x=center+(half+.34)*u
      let eddy=0, spray=0, skew=0
      for(const o of nearby){
        const r=o.r+.044, along=(z-o.z)/r
        const lateral=(x-center-(o.x-river(o.z)))/r
        const d=hypot(lateral,along)
        if(abs(lateral)>2.8)continue
        const reach=1-ramp(.48,1.72,d)
        const current=(1-ramp(.02,3.90,along))*ramp(-.60,.50,along)*(1-ramp(.45,1.63,abs(lateral)))
        eddy=max(eddy,reach,current*.86)
        spray=max(spray,(1-ramp(.73,1.36,d))*.91,current*.86)
        skew-=lateral*r*(reach*.55+current*.33)
      }
      const depth=max(0,h-height(x,z))
      const y=h+.024*eddy+.005*(noise(x*5,z*5)-.5)
      position.push(x,y,z)
      pathData.push((x-center)*.91+skew,eddy,spray,depth)
      if(i<width && j<rows) {
        const k=j*(width+1)+i
        index.push(k,k+width+1,k+1,k+1,k+width+1,k+width+2)
      }
    }
  }
  return finish(position,pathData,index)
}
function pools(){
  const pos=[],data=[],idx=[],segments=48,rings=5
  for(const p of ponds) {
    const start=pos.length/3
    pos.push(p.x,p.y,p.z);data.push(0,0,0,.11)
    for(let r=1;r<=rings;r++)for(let k=0;k<segments;k++){
      const f=r/rings*1.17, a=2*PI*k/segments
      const x=p.x+p.rx*cos(a)*f,z=p.z+p.rz*sin(a)*f
      const n=pos.length/3, next=(k===segments-1?n+1-segments:n+1)
      pos.push(x,p.y,z);data.push(0,0,0,max(0,p.y-height(x,z)))
      if(r===1) idx.push(start,next,n)
      else idx.push(n-segments,next,n,n-segments,next-segments,next)
    }
  }
  return finish(pos,data,idx)
}
function finish(pos,data,index){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('waterData',new T.Float32BufferAttribute(data,4))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

export function stream(ctx,tex,wake){
  for(const flowing of [true,false]){
    const material = new T.MeshStandardMaterial({
      roughness:flowing?.145:.077,transparent:true,depthWrite:true,
      color:new T.Color(.017,.060,.057)
    })
    material.customProgramCacheKey=()=>flowing?'torrent':'dewpond'
    material.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{
        riverTime:ctx.time,riverMirror:ctx.reflection,riverMatrix:ctx.reflectMatrix,
        riverRings:ctx.ripples,riverNoise:tex.soil_relief
      })
      const shared='varying vec3 vRiverP; varying vec4 vRiverData; uniform float riverTime;\n'
      s.vertexShader=shared+'attribute vec4 waterData;\n'+s.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        vRiverP=position;
        vRiverData=waterData;
        ${flowing?`transformed.y+=(.003+.009*waterData.y)*(
          sin(12.*position.z-6.8*riverTime+waterData.x*4.)+.48*cos(23.*position.z-11.*riverTime-waterData.x*7.)
        );`:''}`)
      s.fragmentShader=shared+(flowing?'#define FLOWING\n':'')+waterPars+s.fragmentShader
        .replace('#include <normal_fragment_maps>',waterNormal)
        .replace('#include <opaque_fragment>',waterOptics+'\n#include <opaque_fragment>')
    }
    const mesh=new T.Mesh(flowing?channel(wake):pools(),material)
    mesh.name=flowing?'Creek':'Rain pools'
    mesh.renderOrder=-1;mesh.receiveShadow=true
    ctx.waters.add(mesh)
  }
}
const waterPars=/* glsl */`
  uniform sampler2D riverMirror;
  uniform sampler2D riverNoise;
  uniform mat4 riverMatrix;
  uniform vec4 riverRings[12];
  vec2 dropWaves(vec2 p){
    vec2 dn=vec2(0.);
    for(int j=0;j<12;j++){
      vec4 impact=riverRings[j];
      float elapsed=riverTime-impact.z;
      if(elapsed<0.||elapsed>1.88)continue;
      vec2 r=p-impact.xy;
      float d=length(r), phase=d-elapsed*.46;
      float gain=impact.w*(1.-smoothstep(.06,1.88,elapsed));
      if(phase>.063||phase<-.24)continue;
      float packet=(1.-smoothstep(.0,.146,abs(phase+.05)));
      dn+=r/max(.001,d)*(.035*sin(phase*106.)+.029*sin(phase*80.))*packet*gain;
    }
    return dn;
  }
`

const waterNormal=/* glsl */`
  vec2 pXZ=vRiverP.xz;
  float rDepth=vRiverData.w;
  float eddy=vRiverData.y;
  float milk=0.;
  vec2 waves=dropWaves(pXZ);
  #ifdef FLOWING
    vec2 longitudinal=vec2(vRiverData.x,pXZ.y-.55*riverTime);
    vec4 swell=texture2D(riverNoise,longitudinal*vec2(.164,.301));
    vec4 fine=texture2D(riverNoise,(longitudinal+vec2(.032,.12)*riverTime)*vec2(.79,1.28));
    vec4 breakUp=texture2D(riverNoise,(pXZ+vec2(.10,-.25)*riverTime)*1.18);
    vec2 tilt=vec2(.59,1.)*((swell.ga-.5)*.105 + (fine.ba-.5)*.115 + (breakUp.rg-.5)*.073);
    waves+=tilt*(.87+eddy*2.6+.18*swell.g);
    waves.y+=.016*cos(pXZ.y*12.-6.8*riverTime+vRiverData.x*4.);
    float bubbles=fine.r*.56+breakUp.g*.31+swell.a*.29;
    milk=clamp(smoothstep(.79,1.29,bubbles+vRiverData.z*.61)*vRiverData.z,0.,1.);
  #else
    vec2 rainWind=texture2D(riverNoise,pXZ*.196+riverTime*vec2(.011,.008)).ga-.5;
    waves+=rainWind*.010;
  #endif
  normal=normalize(normal+mat3(viewMatrix)*vec3(waves.x,0.,waves.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.82,.81),milk);
`
const waterOptics=/* glsl */`
  vec3 viewRay=normalize(vViewPosition);
  float riverNV=clamp(dot(viewRay,normal),0.,1.);
  float reflectance=.022+.978*pow(1.-riverNV,5.);
  vec4 projected=riverMatrix*vec4(vRiverP,1.);
  vec2 coordinates=projected.xy/max(.0001,projected.w);
  vec3 flatN=mat3(viewMatrix)*vec3(0.,1.,0.);
  coordinates+=(normal-flatN).xy*.48/max(1.,length(vViewPosition)*.13);
  vec2 safeEdge=min(coordinates,1.-coordinates);
  float valid=smoothstep(.0,.06,min(safeEdge.x,safeEdge.y))*step(.0001,projected.w);
  vec3 reflectedCreek=texture2D(riverMirror,clamp(coordinates,0.,1.)).rgb;
  // Use a shadowed directional glint with HDR IBL at the border of the planar capture.
  vec3 mirrorTerm=mix(reflectedLight.indirectSpecular,reflectedCreek*reflectance,valid*.89);
  #ifdef FLOWING
    float absorption=clamp(1.-exp(-1.55*rDepth/max(.48,riverNV)),.08,.78);
  #else
    float absorption=clamp(.10+rDepth*1.72,.10,.37);
  #endif
  absorption=mix(absorption,.93,milk);
  diffuseColor.a=max(.03,absorption+(1.-absorption)*reflectance);
  outgoingLight=(totalDiffuse*absorption*(1.-reflectance) + mirrorTerm*(1.-milk*.72)
                  + reflectedLight.directSpecular*.58)/diffuseColor.a;
`
