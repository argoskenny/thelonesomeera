import * as T from 'three'
import { dataMap, microFinish } from './surfaces.js'

// Exact damped response to a load held over one frame. Branches lag behind
// a gust, slender stalks spring back quickly. A long pause cannot explode it.
class Spring {
  constructor(frequency,damping) {
    this.w=frequency
    this.d=damping
    this.speed=0
    this.value=0
  }
  advance(force,dt,reset) {
    if(reset){this.speed=0;this.value=force;return force}
    const w=this.w, a=w*this.d, b=Math.sqrt(w*w-a*a)
    const decay=Math.exp(-a*dt), c=Math.cos(b*dt), s=Math.sin(b*dt)/b
    const x=this.value-force, v=this.speed
    this.value=force+decay*(x*c+(v+a*x)*s)
    this.speed=decay*(v*c-(w*w*x+a*v)*s)
    return this.value
  }
}

export function plantWeather() {
  const branch=new Spring(4.1,.52), tip=new Spring(10.6,.43)
  const climate={value:new T.Vector4()}, flow={value:new T.Vector3()}
  let last,water=0
  return {climate,flow,eye:{value:new T.Vector3(0,0,1)},update(time,weather){
    const dt=time-last
    const reset=last===undefined || dt<0 || dt>1
    last=time
    const rain=Number(weather===2)
    // Wet leaves retain water between drops and shed it after the shower.
    water=reset?rain:water+(rain-water)*(1-Math.exp(-dt*(rain?1.51:.43)))
    const pressure=[.34,.59,1,.245][weather]
      *(.87+.26*Math.sin(time*1.07)+.15*Math.sin(time*2.63+.9)+.09*Math.cos(time*4.1))
    const angle=.38+.38*Math.sin(time*.311)+.173*Math.cos(time*.92)
    flow.value.set(Math.cos(angle),Math.sin(angle),time)
    climate.value.set(branch.advance(pressure,dt,reset),tip.advance(pressure,dt,reset),water,rain)
  }}
}

// bend = branch compliance, tip compliance, intercepted water load, phase.
// Dimensions are in model metres. Wind travels in WORLD space, including
// across mirrored valleys and differently rotated/scaled plant instances.
const deformation=`
  uniform vec4 plantClimate;
  uniform vec3 plantFlow;
  attribute vec4 bend;
  attribute vec4 shapeDelta;
  attribute vec4 plantBand;
  uniform vec3 plantEye;
  vec3 displacement(vec3 p,vec4 response){
    vec3 site=p;
    vec2 wind=plantFlow.xy;
    float lever=1.;
    float t=plantFlow.z;
    #ifdef USE_INSTANCING
      site=(instanceMatrix*vec4(p,1.)).xyz;
      vec3 dir=vec3(wind.x,0.,wind.y);
      vec3 axis=instanceMatrix[0].xyz;
      float width=max(.001,length(axis));
      wind=vec2(dot(axis/width,dir),dot(normalize(instanceMatrix[2].xyz),dir));
      // Squat grass tufts are shorter than the source specimen. Limit
      // the displacement by the actual length of their flexible stems.
      lever=clamp(length(instanceMatrix[1].xyz)/width,.21,1.);
    #endif
    vec2 across=vec2(-wind.y,wind.x);
    // The spatial phase has a stable prevailing direction. Do not multiply
    // kilometre coordinates by the instantaneous heading of a gust.
    float front=dot(site.xz,vec2(.265,.093))-t*2.17;
    float eddy=dot(site.xz,vec2(-.227,.407))+site.y*.137;
    float slow=sin(front+.51*sin(eddy-.73*t));
    float wake=sin(eddy+front*.68-.56*t);
    float gustScale=.67+.48*slow+.27*wake;
    float stem=response.x*plantClimate.x;
    float leaf=response.y*plantClimate.y;
    float phase=response.w+eddy;
    float ripple=sin(phase+front*1.7-2.3*t)+.47*sin(phase*1.73+8.8*t);
    // Sparse raindrop impulses: a quick deflection and damped rebound.
    float clock=fract(t*1.31+phase*.319+sin(phase*2.1));
    float impact=plantClimate.w*exp(-clock*7.6)*sin(clock*21.);
    float gust=stem*gustScale+leaf*(gustScale+.46*ripple);
    vec2 travel=wind*gust+across*(stem*.19*wake+leaf*.34*ripple);
    float sag=response.z*(plantClimate.z+impact*min(1.,response.y*13.73))+
      .115*abs(gust)*gustScale+.118*leaf*ripple;
    return vec3(travel.x*lever,-sag,travel.y*lever);
  }
`

// Use the same deformation for the colour and cascade shadow passes.
export function flexible(mat,weather) {
  mat.userData.foliage=true
  const compile=mat.onBeforeCompile, key=mat.customProgramCacheKey()
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,
    side:T.DoubleSide,alphaTest:mat.alphaTest,map:mat.map})
  function deform(shader) {
    shader.uniforms.plantClimate=weather.climate
    shader.uniforms.plantEye=weather.eye
    shader.uniforms.plantFlow=weather.flow
    shader.vertexShader=deformation+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 response=bend;
      #ifdef USE_INSTANCING
        // Distance is measured against the main camera even when rendering
        // a shadow cascade or a water reflection. Neither projection jitter
        // nor a random screen-door mask participates in LOD selection.
        vec2 origin=instanceMatrix[3].xz;
        float metres=length(origin-plantEye.xy)/plantEye.z;
        float amount=0.;
        if(plantBand.x>0.)amount=smoothstep(.64,.83,metres/plantBand.x);
        if(plantBand.y!=0.){
          float exchange=smoothstep(22.,39.,metres);
          if(plantBand.y>0.)amount=1.-sqrt(exchange);
          else if(plantBand.y==-1.)amount=1.-sqrt(1.-exchange);
          else amount=exchange;
        }
        transformed-=amount*shapeDelta.xyz;
        if(plantBand.x>0. && shapeDelta.w!=0.)
          response.yz=mix(bend.yz,max(0.,shapeDelta.w)*vec2(.203,.128),amount);
        if(plantBand.y>0.)response.xyz*=1.-amount;
        if(plantBand.y==-1.)response.yz*=1.-amount;
      #endif
      transformed+=displacement(transformed,response);
      #ifdef USE_INSTANCING
        if(plantBand.z>0.){
          float reach=.91+.072*sin(dot(origin,vec2(.71,.51)));
          float closure=smoothstep(reach-.22,reach,metres/plantBand.z);
          transformed*=1.-closure;
        }
      #endif
    `)
  }
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer)
    deform(shader)
  }
  mat.customProgramCacheKey=()=>key+'-plant'
  depth.onBeforeCompile=deform
  depth.customProgramCacheKey=()=>'plant-shadow'
  mat.windDepth=depth
  return mat
}

// Single-blade shading. UV.x crosses the midrib, UV.y follows growth.
// The lamina is actual bent geometry. Fine lateral veins fade at distance
// and the cuticle changes roughness when it collects water.
export function leafMaterial(weather,scan=null) {
  const blade=!scan
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,
    roughness:.92,...microFinish(.18)})
  mat.userData.rainResponse=true
  mat.customProgramCacheKey=()=>blade?'ribbed-blade':'veined-leaf'
  mat.onBeforeCompile=shader=>{
    if(scan) {
      shader.uniforms.leafPhoto={value:scan}
      shader.uniforms.leafDetail={value:dataMap('land/leaf-surface.webp')}
      shader.fragmentShader='uniform sampler2D leafPhoto,leafDetail;\n'+shader.fragmentShader
    }
    shader.vertexShader='varying vec2 bladeUv;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n bladeUv=uv;')
    shader.fragmentShader='uniform vec4 plantClimate; varying vec2 bladeUv;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float wetLeaf=plantClimate.z;
        float span=abs(2.*bladeUv.x-1.);
        float rib=1.-smoothstep(.018,.087+fwidth(span),span);
        float u=${blade?'span*3.5':'(bladeUv.y-span*.21-.05*span*span)*16.'};
        float vein=cos(6.283185*u)*(1.-smoothstep(.19,.57,fwidth(u)));
        float relief=(1.-smoothstep(.16,.71,fwidth(span)));
        ${blade?'':`
          // Use the inner cuticle of an isolated leaf in the scanned atlas.
          // The outline, curvature and folds come from the mesh, not alpha.
          vec2 sampleUv=vec2(1206.-10.*bladeUv.y+(bladeUv.x-.5)*122.,644.+146.*bladeUv.y)/2048.;
          vec4 scan=texture2D(leafPhoto,sampleUv);
          vec3 detail=texture2D(leafDetail,sampleUv).rgb;
          vec3 mottling=clamp(vec3(.29)+scan.rgb*vec3(3.22,2.31,9.),vec3(.51),vec3(1.48));
          diffuseColor.rgb*=mix(vec3(1.),mottling,scan.a*.91);
          normal=normalize(normal+tbn*vec3((detail.xy-.5)*.76*scan.a,0.));
          roughnessFactor=detail.z;
        `}
        ${blade?`
          // Banana laminae have tightly spaced oblique veins, in contrast
          // to the lengthwise ribs on the sheathing pseudostem.
          if(bladeUv.y>3.5){
            float s=bladeUv.x*6.283+.27*sin(5.*bladeUv.y);
            float stain=sin(37.*s+sin(s*8.))+cos(13.*s);
            diffuseColor.rgb*=.92+.185*sin(7.*s)+.074*stain;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.182,.104,.035),.6*smoothstep(.68,2.,stain));
          } else if(bladeUv.y>1.5){
            float axis=bladeUv.y-2.;
            float side=step(.5,bladeUv.x);
            float streak=axis*117.-span*(6.1+3.3*axis)+.16*sin(axis*179.)+.56*side;
            float lines=cos(6.28318*streak);
            float band=sin(1.79*streak+.7*cos(5.14*streak));
            float falloff=1.-smoothstep(.35,1.1,fwidth(axis)*117.);
            diffuseColor.rgb*=.92+.094*band+.076*lines*falloff;
            normal=normalize(normal+tbn*vec3(.038*band,.082*lines*falloff,0.));
            float edge=smoothstep(.86,1.04,span+.079*band)*smoothstep(.21,.86,axis);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.148,.087,.026),edge*.63);
          }
        `:''}
        diffuseColor.rgb*=1.+(.29*rib+.075*vein-.08*span)*relief;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.91,.83),wetLeaf);
        roughnessFactor=mix(.68+.139*roughnessFactor,.39+.082*vein*relief,wetLeaf);
        // Resolve isolated water beads only at close range. The highlight
        // travels with the leaf surface rather than sliding through it.
        vec2 beadUV=bladeUv*vec2(8.,14.);
        float coverage=1.-smoothstep(.16,.59,max(fwidth(beadUV.x),fwidth(beadUV.y)));
        if(wetLeaf*coverage>.005){
          vec2 cell=floor(beadUV);
          vec3 scatter=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
          scatter+=dot(scatter,scatter.yzx+13.47);
          scatter=fract((scatter.xxy+scatter.yzz)*scatter.zyx);
          vec2 radial=fract(beadUV)-.22-.56*scatter.xy;
          float drop=(1.-smoothstep(.06,.18,length(radial)))*smoothstep(.62,.93,scatter.z);
          float bead=drop*coverage*wetLeaf;
          normal=normalize(normal+tbn*vec3(-4.*radial*bead,0.));
          roughnessFactor=mix(roughnessFactor,.11,bead);
        }
        // A small volume normal fills occluded leaf undersides.
        normal=normalize(normal+mat3(viewMatrix)*vec3(0.,.28,0.));
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.indirectSpecular*=.34+.27*wetLeaf;
        reflectedLight.directSpecular*=.44+.27*wetLeaf;
        #if NUM_DIR_LIGHTS > 0
          float back=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.12,1.04,.61)*
            directionalLights[0].color*(.012+.127*back*back);
        #endif
      `)
  }
  return flexible(mat,weather)
}
