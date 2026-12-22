import {shadowRig} from './shadows.js'
import * as T from 'three'
import panorama from '../assets/sunset.png'
import {interiorProbe,interiorLights} from './interiorLight.js'

// The same bank of storm clouds, seen from the far side after sundown.
// The flash at 0.22 s is the return stroke. The sound uses the view clock too.
function lightning(t){
 const dt=t%12.4
 return Math.exp(-dt*7.5)+(dt>.22?.52*Math.exp(-12*(dt-.22)):0)
}
export async function createLight(scene,renderer){
 const clouds=await new T.TextureLoader().loadAsync(panorama)
 clouds.colorSpace=T.SRGBColorSpace
 const night={value:false},phase={value:0},flash={value:0}
 const sky=new T.Mesh(new T.SphereGeometry(460,48,24),new T.ShaderMaterial({
   depthWrite:false,side:T.BackSide,uniforms:{clouds:{value:clouds},night,phase,flash},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D clouds;varying vec3 v;
    uniform bool night;
    uniform float phase,flash;
    vec3 storm(vec3 d,vec2 uv){
     vec3 moon=normalize(vec3(.189,.419,-1.));
     float r=distance(d,moon);
     float glow=exp(-r*4.);
     vec2 a=vec2(uv.x*.845+.077+sin(phase*.019)*.067, uv.y*.878+.233);
     vec3 vapor=texture2D(clouds,a).rgb;
     float depth=dot(vapor,vec3(.67,.24,.09));
     float cloud=pow(max(.001,depth),.8);
     vec3 base=vec3(.005,.009,.023)+vec3(.22,.43,.67)*cloud*(.58+glow*1.23);
     float sheet=.48+.52*smoothstep(-.53,.1,d.x)*max(0.,-d.z);
     base+=vec3(.33,.64,1.)*flash*sheet*(.52+cloud);
     base+=vec3(.113,.27,.42)*glow*glow*(.51+cloud*.7);
     base+=vec3(.36,.72,.92)*exp(-abs(r-.061)*23.)*(.2+cloud*.62);
     if(r<.064){
       vec2 q=(d.xy-moon.xy)/.062;
       float crater=texture2D(clouds,q*.227+vec2(.51,.63)).r;
       float maria=smoothstep(.035,.62,crater);
       float disk=(1.-smoothstep(.060,.062,r))*(1.-.22*dot(q,q));
       base+=disk*mix(vec3(.42,.71,.84),vec3(1.53,1.69,1.92),smoothstep(.04,.7,cloud*.91+maria*.56));
     }
     base=mix(base,vec3(.008,.016,.028),smoothstep(.74,1.,d.y));
     base=mix(vec3(.019,.035,.063),base,smoothstep(-.22,.11,d.y));
     return mix(base,vec3(.088,.177,.25),.76*exp(-abs(d.y)*9.));
    }
    void main(){
     vec3 d=normalize(v);
     float a=atan(d.x,-d.z);
     vec2 uv=vec2(0.5+asin(sin(a))/3.141593,0.117+asin(d.y)*0.688);
     vec3 sky=texture2D(clouds,uv).rgb;
     float light=max(0.,dot(d,normalize(vec3(.284,.324,-1.))));
     sky*=1.28+.86*pow(light,10.);
     sky+=vec3(1.,.73,.32)*(11.*pow(light,3600.)+1.3*pow(light,48.));
     sky=mix(sky,vec3(.06,.14,.195),smoothstep(.81,1.,uv.y));
     sky=mix(vec3(.044,.077,.095),sky,smoothstep(-.28,.03,d.y));
     sky=mix(sky,vec3(.62,.42,.28),.48*exp(-abs(d.y)*9.));
     if(night)sky=storm(d,uv);
     gl_FragColor=vec4(sky,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 }))
 sky.frustumCulled=false;sky.renderOrder=100
 const probe=new T.Scene();probe.add(sky)
 const pmrem=new T.PMREMGenerator(renderer)
 const env=pmrem.fromScene(probe,.025,.1,550,{size:128})
 night.value=true
 const lunar=pmrem.fromScene(probe,.025,.1,550,{size:128})
 night.value=false
 const inner=interiorProbe(probe,pmrem,sky)
 pmrem.dispose()
 scene.add(sky)
 scene.environment=env.texture;scene.environmentIntensity=.66
 scene.fog=new T.FogExp2(0xa8a2a1,.0093)
 const hemi=new T.HemisphereLight(0xbde6ff,0x525064,1.6)
 const sun=new T.DirectionalLight(0xffd198,4.1)
 const project=shadowRig(renderer,sun)
 scene.add(sun,sun.target,hemi)
 hemi.layers.enable(1);sun.layers.enable(1)
 const rim=new T.DirectionalLight(0x8adfff,.94);rim.position.set(-.6,.36,.5);rim.layers.enable(1);scene.add(rim)
 const dayRay=new T.Vector3(21,24,-74),moonRay=new T.Vector3(14,31,-74)
 const interior=interiorLights(scene,hemi,sun,rim)
 let closed=false
 function update(camera,t,quality,active=false,reduced=false,indoors=false){
   sky.position.copy(camera.position)
   const s=-camera.position.z
   sun.target.position.set(camera.position.x,0,-s-9);sun.position.copy(sun.target.position).add(active?moonRay:dayRay)
   const mill=Math.max(0,Math.min(1,(s-424)/100,(950-s)/110))
   const harbor=Math.max(0,Math.min(1,(s-1330)/160))
   sky.visible=!indoors
   interior(s,t,quality,indoors,reduced)
   project(s,quality,indoors)
   if(indoors){
     scene.environment=inner
     scene.environmentIntensity=.93
     closed=true
     return
   }
   if(closed||night.value!==active){
     closed=false
     night.value=active
     scene.environment=active?lunar.texture:env.texture
     scene.environmentIntensity=active?1.09:.66
     sun.color.setHex(active?0x98deff:0xffd198)
     hemi.color.setHex(active?0xb1d6ff:0xbde6ff)
     hemi.groundColor.setHex(active?0x698998:0x525064)
     rim.color.setHex(active?0xffba70:0x8adfff)
     rim.intensity=active?1.07:.94
   }
   if(active){
     phase.value=t
     const pulse=lightning(t)
     flash.value=pulse*(reduced?.18:1)
     const strike=reduced?0:pulse
     const rail=Math.max(0,Math.min(1,(s-910)/95,(1370-s)/80))
     scene.fog.density=.0113+.002*mill+.001*harbor
     scene.fog.color.setRGB(.043+.026*mill+.035*harbor+.036*strike,
                           .104-.014*mill-.027*harbor+.077*strike,
                           .162-.068*mill+.036*rail+.029*harbor+.125*strike)
     hemi.intensity=1.27-.15*mill+strike*.93
     sun.intensity=2.57-.45*mill+strike*3.19
     return
   }
   scene.fog.density=.0087+.0017*mill+.0006*harbor
   scene.fog.color.setRGB(.368-.105*mill+.107*harbor,.339-.037*mill,.335+.032*mill-.05*harbor)
   hemi.intensity=1.6-.25*mill
   sun.intensity=3.83-.8*mill+.37*harbor
 }
 return {sky,update,hemi,sun}
}
