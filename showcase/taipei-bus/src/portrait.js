// Eye midpoint, half pupil spacing, nose base and lip height, in millimetres
// in each original rig's bind pose. The atlas sets are original albedo
// references. Their landmarks are in pixels, measured from the top left.
import * as T from 'three'

export const landmarks = [
  [10,1545,31,40,65,114,0], [-6,1634,33,44,74,116,1], [-2,1440,33,42,67,99,4],
  [7,1628,33,46,75,117,2], [5,1436,34,44,73,94,6], [0,1593,35,42,70,100,5],
  [-9,1614,31,41,69,159,3]
]
const swatches = [
  [322,263,96,406,487], [946,257,96,393,484], [327,867,99,1006,1102], [949,864,102,1001,1099],
  [326,257,98,388,477], [956,238,106,383,485], [325,886,100,1019,1114], [945,867,107,1004,1107],
  [184,136,68,240,287], [546,116,70,218,271], [906,127,68,231,285],
  [183,472,72,582,637], [545,478,67,583,634], [911,467,76,578,636],
  [183,851,72,962,1010], [543,835,74,949,1003], [908,853,66,960,1015],
  [184,1204,73,1314,1365], [545,1214,71,1326,1381], [909,1205,73,1314,1377]
]
const atlases=[]
// Resolve all atlases before showing the first street scene.
export async function loadPortraits() {
  const loader=new T.TextureLoader()
  await Promise.all(['portraits','neighbours','xinyi'].map(async (name,i)=>{
    const t=await loader.loadAsync('./riders/'+name+'.png').catch(error=>{
      console.warn('Using original face textures',name,error)
    })
    if(!t)return
    t.colorSpace=T.SRGBColorSpace
    t.flipY=false
    t.anisotropy=4
    atlases[i]=t
  }))
}

export function portrait(shader,id,riding,muscles,profile) {
  const [x,y,eye,nose,lip,z,index]=landmarks[id]
  const n=profile?.face??(riding && id===1 ? 7 : index)
  const atlas=atlases[Math.min(n>>2,2)]
  const [u,v,span,bottom,mouth]=swatches[n]
  Object.assign(shader.uniforms,{
    faceAtlas:{value:atlas??null},
    tileBounds:{value:n>=8?new T.Vector4((n-8)%3,Math.floor((n-8)/3),3,4):new T.Vector4(n%2,(n%4)>>1,2,2)},
    hasPortrait:{value:!!atlas},
    faceOrigin:{value:new T.Vector4(x,y,z,eye)},
    features:{value:new T.Vector4(nose,lip,(bottom-v)/nose,(mouth-bottom)/(lip-nose))},
    portraitUv:{value:new T.Vector4(u,v,span/eye,id===0?1:0)},
    expression:{value:muscles},
    rainwear:{value:riding?1:0}
  })
  const props=`
    uniform vec4 faceOrigin,features,portraitUv,expression,tileBounds;
    varying vec3 anatomy;
  `
  shader.vertexShader=props+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    anatomy=position*1000.-faceOrigin.xyz;
    if (anatomy.y>-138.) {
      float jaw=1.-smoothstep(0.,39.,abs(anatomy.x));
      transformed.y+=jaw*expression.z*.002*(1.-smoothstep(-features.y-22.,-features.y,anatomy.y));
      float sway=(1.-smoothstep(-119.,-6.,anatomy.y))*step(.42,tailoring.w)*step(tailoring.w,.435);
      transformed.x+=sway*expression.w*.009;
      transformed.z+=sway*expression.w*.0032;
    }
  `)
  shader.fragmentShader=props+'uniform sampler2D faceAtlas; uniform bool hasPortrait; uniform float rainwear;\n'+shader.fragmentShader
    .replace('// portrait albedo',`
      // Map to the head in bind space so expression and surface stay on
      // the actual cheeks even during turns or large skeletal rotations.
      float skin=0.,cornea=0.,hair=0.,grain=0.;
      vec2 p=anatomy.xy;
      if (p.y>-144. && trim.w==0.) {
        float radius=length(vec2(p.x*.97,(p.y+10.)*.63));
        float cheek=(1.-smoothstep(50.,72.,radius))*smoothstep(-47.,-15.,anatomy.z)
                   *(1.-smoothstep(features.y+21.,features.y+43.,-p.y))
                   *(1.-smoothstep(47.,69.,p.y));
        float iris=abs(p.x)-faceOrigin.w;
        // Retain the source fringe as an occlusion mask, but never retain
        // the scan's original eyes, eyebrows or lips under the new ones.
        float skinMask=max(1.-smoothstep(.87,1.,max(abs(p.x)/49.,max(p.y/30.,-p.y/(features.y+12.)))),
          smoothstep(.04,.23,v));
        // The parted bob exposes a rounded forehead. Blend through
        // the fringe instead of cutting a straight edge over the brows.
        float part=p.x-5.;
        float hairline=p.y+.0105*part*part+1.45*sin(.3*p.x);
        float brow=(1.-smoothstep(39.,57.,hairline))*smoothstep(8.,22.,p.y);
        skinMask=max(skinMask,portraitUv.w*brow);
        skin=hasPortrait?cheek*skinMask:0.;
        hair=(1.-smoothstep(.011,.098,v))*(1.-skin)*faceMask;
        if(skin>.001) {
          float lid=expression.x*(1.-smoothstep(13.,20.,abs(iris)));
          float height=p.y+1.6-.0037*iris*iris;
          float centre=-3.2*lid;
          float eyelid=(height-centre)/max(.045,1.-lid*.99);
          float eyePatch=(1.-smoothstep(8.,15.,abs(height)))*(1.-smoothstep(14.,20.,abs(iris)));
          float lidShift=(clamp(eyelid,-9.,9.)-height)*eyePatch;
          vec2 gaze=vec2(expression.y,-1.7*expression.z)*vec2(2.55,.88);
          float pupil=(1.-smoothstep(6.,13.,abs(iris)))*(1.-smoothstep(2.1,5.8,abs(eyelid)));
          cornea=pupil*skin*(1.-lid);
          vec2 q=p+vec2(0.,lidShift)-pupil*gaze;
          // Animate the commissures and lower lip independently of the chin.
          float labial=1.-smoothstep(6.,19.,abs(p.y+features.y));
          q.y+=labial*(1.45-4.8*smoothstep(5.,26.,abs(p.x)))*expression.z;
          q.x+=labial*sign(p.x)*expression.z*.94;
          vec2 pix=portraitUv.xy+vec2(q.x*portraitUv.z,
            min(-q.y,features.x)*features.z+max(0.,-q.y-features.x)*features.w);
          vec2 size=vec2(textureSize(faceAtlas,0));
          vec2 cell=size/tileBounds.zw;
          vec2 uv=clamp(pix,cell*tileBounds.xy+3.,cell*(tileBounds.xy+1.)-3.)/size;
          // Sample the portrait and its contrast reference at scales
          // tied to the same footprint. A fixed reference mip reverses
          // the contrast of small features a few metres down the aisle.
          vec2 dx=dFdx(pix),dy=dFdy(pix);
          float mip=.5*log2(max(1.,max(dot(dx,dx),dot(dy,dy))));
          vec3 a=texture2D(faceAtlas,uv,-.36).rgb;
          vec3 surround=textureLod(faceAtlas,uv,max(2.,mip+1.)).rgb;
          grain=clamp((a.g-surround.g)*6.,-.32,.32);
          a=clamp(a+.33*(a-surround),.004,.82);
          a*=1.-.62*exp(-abs(height-centre)*1.6)*eyePatch*lid;
          a+=vec3(.38,.39,.42)*cornea*(1.-smoothstep(.32,1.08,length(vec2(iris*sign(p.x),eyelid)-gaze-vec2(-1.1,1.9))));
          diffuseColor.rgb=mix(diffuseColor.rgb,a*vec3(.85,.86,.92),skin);
          sampleColor=mix(sampleColor,a*.51,skin);
          fabric*=1.-skin;
        }
      }
      // Break up the broad scan highlights using individual hair fibres.
      float strand=3.3*p.x+.031*p.x*p.y+sin(.32*p.x)*.6+anatomy.z*1.17;
      float lock=sin(strand)*(1.-smoothstep(1.6,3.2,fwidth(strand)));
      diffuseColor.rgb*=1.+hair*(lock*.18-.19);
      if(trim.w==0. && faceMask<.1) {
        vec3 metricCloth=(anatomy+faceOrigin.xyz)*.001;
        if(abs(metricCloth.x)>.236 && metricCloth.y<.914)
          diffuseColor.rgb*=vec3(.79,.61,.49);
        if(rainwear>.5) {
          float coat=smoothstep(.938,1.034,metricCloth.y)*(1.-smoothstep(-150.,-120.,anatomy.y));
          float fold=1.+.06*sin(64.*metricCloth.x+15.*metricCloth.y);
          vec3 nylon=mix(vec3(.024,.068,.083),vec3(.185,.235,.184),smoothstep(1.27,1.31,metricCloth.y));
          nylon=mix(nylon,vec3(.028,.045,.05),smoothstep(.174,.196,abs(metricCloth.x)));
          diffuseColor.rgb=mix(diffuseColor.rgb,nylon*(.4+v*1.34)*fold,coat*.94);
        }
        float weft=sin(2310.*metricCloth.y+2.*sin(70.*metricCloth.x));
        float warp=sin(1987.*(metricCloth.x+metricCloth.z*.48));
        float pin=pow(.5+.5*sin((metricCloth.x+.19*metricCloth.z)*709.),9.);
        diffuseColor.rgb*=1.+.049*warp*weft+pin*.115*smoothstep(.869,1.21,metricCloth.y);
      }
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(skin>0.) {
        float oily=1.-smoothstep(9.,33.,abs(anatomy.x));
        roughnessFactor=mix(roughnessFactor,.575-oily*.126-grain*.23,skin);
        roughnessFactor=mix(roughnessFactor,.208,cornea);
        normal=normalize(mix(normal,nonPerturbedNormal,.92*skin));
      }
    `)
}
