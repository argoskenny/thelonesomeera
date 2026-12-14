import * as THREE from 'three'
import {rng} from './world.js'

// Wrapped, low-frequency density noise shared by the cloud layer and valley mist.
function weatherNoise(){
  const size=64, a=new Uint8Array(size**3),random=rng(735)
  const planes=[4,8,16,32].map(n=>({n,data:Float32Array.from({length:n**3},random)}))
  const hermite=x=>x*x*(3-2*x)
  for(let i=0;i<a.length;i++){
    let result=0,amp=.54
    for(const {n,data} of planes){
      let x=(i%size)*n/size,y=((i>>6)%size)*n/size,z=(i>>12)*n/size
      const u=hermite(x%1),v=hermite(y%1),w=hermite(z%1)
      x|=0;y|=0;z|=0
      const l=x,r=(x+1)%n,h=y*n,b=((y+1)%n)*n,f=z*n*n,k=((z+1)%n)*n*n
      const bottom=((1-u)*data[l+h+f]+u*data[r+h+f])*(1-v)+((1-u)*data[l+b+f]+u*data[r+b+f])*v
      const top=((1-u)*data[l+h+k]+u*data[r+h+k])*(1-v)+((1-u)*data[l+b+k]+u*data[r+b+k])*v
      result+=amp*(bottom*(1-w)+top*w);amp*=.5
    }
    a[i]=Math.min(255,result*250)
  }
  const t=new THREE.Data3DTexture(a,size,size,size)
  t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType
  t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}

export function atmosphere(ctx){
  const {scene,renderer}=ctx
  const density=weatherNoise(), clouds={value:null}
  ctx.weather={value:density}
  const material=new THREE.ShaderMaterial({
    uniforms:{clouds,sunDir:ctx.sun,dusk:ctx.dusk,clock:ctx.time,weather:ctx.weather},
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
    varying vec3 ray;
    uniform highp sampler3D weather;
    uniform sampler2D clouds;
    uniform vec3 sunDir;
    uniform float dusk, clock;
    float mountain(vec2 p){
      return texture(weather,vec3(p,.2)).r*.67+texture(weather,vec3(p*4.,.82)).r*.24+texture(weather,vec3(p*19.,.62)).r*.09;
    }
    float cloud(vec3 p){
      vec3 q=p*vec3(.134,.22,.134)+vec3(clock*.00064,.2,0.);
      return max(0.,(texture(weather,q).r+.22*texture(weather,q*4.33).r-.537)
        *3.3-abs(p.y-1.64)*.86);
    }
    void main(){
      vec3 rd=normalize(ray);
      float y=max(rd.y,.0);
      float a=max(0.,dot(rd,sunDir));
      float l=length(rd-sunDir);
      vec3 low=mix(vec3(.87,.63,.452),vec3(.218,.215,.399),dusk);
      vec3 high=mix(vec3(.138,.35,.61),vec3(.013,.041,.119),dusk);
      vec3 rgb=mix(low,high,smoothstep(0.,.79,y));
      vec3 beam=mix(vec3(1.,.52,.18),vec3(.75,.23,.19),dusk)*(1.-.82*dusk);
      vec2 uv=vec2(.606+atan(rd.x,-rd.z)*.159155+clock*.000072,.521+asin(y)*.292);
      vec3 cirrus=texture2D(clouds,uv).rgb;
      vec3 cloudsRGB=cirrus*mix(vec3(.46,.56,.61),vec3(.066,.117,.245),dusk);
      rgb=mix(rgb,cloudsRGB,.87*smoothstep(.04,.18,y));
      rgb+=beam*(.23*pow(a,5.)+1.5*pow(a,60.)+7.*pow(a,800.)+64.*(1.-smoothstep(.009,.012,l)));
      if(rd.y>.025){
        vec3 cloudCol=vec3(0.);
        float trans=1.;
        float stepL=.126/max(y,.13);
        vec3 p=rd*(.94/max(y,.13));
        for(int i=0;i<12;i++){
          p+=rd*stepL;
          float d=cloud(p);
          if(d>.001){
            float silver=exp(-cloud(p+.29*sunDir)*3.-cloud(p+.76*sunDir)*1.8);
            vec3 c=mix(vec3(.31,.346,.465),vec3(.05,.067,.15),dusk);
            c+=beam*(.35+1.65*pow(a,6.))*(.32+silver*1.3)+vec3(.29,.31,.34)*silver*(1.-dusk);
            float alpha=1.-exp(-d*stepL*8.);
            cloudCol+=c*alpha*trans;trans*=1.-alpha;
          }
        }
        rgb=mix(rgb,rgb*trans+cloudCol,.45*smoothstep(.025,.2,rd.y));
      }
      for(int j=0;j<3;j++){
        float f=float(j);
        vec2 p=normalize(rd.xz+.0001)*(.78+.19*f)+.94*f;
        float ridge=.085-.043*f+(mountain(p)-.29)*.39;
        vec3 haze=mix(vec3(.26,.33,.37),vec3(.041,.079,.145),dusk)+beam*pow(a,5.)*.41;
        rgb=mix(rgb,haze*(1.-f*.207),1.-smoothstep(ridge-.0015,ridge+.0015,rd.y));
      }
      gl_FragColor=vec4(rgb,1.);
    }`
  })
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),material)
  sky.frustumCulled=false;sky.renderOrder=9900;scene.add(sky)
  const sun=new THREE.DirectionalLight(0xffffff,1)
  sun.castShadow=true
  sun.shadow.camera.near=1;sun.shadow.camera.far=180
  sun.shadow.bias=-.000145;sun.shadow.normalBias=.046
  sun.shadow.radius=1.5;sun.shadow.intensity=.98
  scene.add(sun,sun.target)
  scene.fog=new THREE.FogExp2(0x778895,.020)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=THREE.PCFSoftShadowMap
  let pending=true,last=-9
  const duskColor=new THREE.Color(.037,.071,.138)
  function quality(){
    const q=ctx.quality,sz=[1024,1536,2048,3072,4096][q],w=[27,31,34,37,41][q]
    sun.shadow.mapSize.set(sz,sz)
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
    Object.assign(sun.shadow.camera,{left:-w,right:w,top:w*.78,bottom:-w*.78})
    sun.shadow.camera.updateProjectionMatrix()
    pending=true
  }
  quality()
  function update(dt,t,force){
    const k=ctx.dusk.value, light=1-THREE.MathUtils.smoothstep(k,.15,.97)
    const p=ctx.camera.position
    scene.fog.color.setRGB(.163,.231,.242).lerp(duskColor,k)
    sun.color.setRGB(6.85*light+.023,(3.42-2.*k)*light+.037,(1.19-.98*k)*light+.083)
    ctx.sunColor.value.copy(sun.color)
    if(force || pending || t-last> [1,.6,.31,.175,.095][ctx.quality]){
      last=t;pending=false
      ctx.sun.value.set(.34,.277-.228*k,-.9).normalize()
      const x=Math.round(p.x/4)*4,z=Math.round(p.z/4)*4
      sun.target.position.set(x,Math.round(p.y/3)*3+6,z)
      sun.position.copy(sun.target.position).addScaledVector(ctx.sun.value,93)
      renderer.shadowMap.needsUpdate=true
    }
  }
  return {quality,update,sun,clouds}
}
