import * as T from 'three'
import stratus from '../assets/stratus.webp'

// Ray-march once into a linear, half-float environment. Both the reflection
// camera and the lighting convolution then see exactly the same clouds.
export async function buildSky(renderer, scene, rng, small) {
  const haze=await new T.TextureLoader().loadAsync(stratus)
  haze.wrapS=T.RepeatWrapping
  const voxels=new Uint8Array(96**3)
  for(let i=0;i<voxels.length;i++) voxels[i]=rng()*256
  const seed=new T.Data3DTexture(voxels,96,96,96)
  seed.wrapS=seed.wrapT=seed.wrapR=T.RepeatWrapping
  seed.magFilter=seed.minFilter=T.LinearFilter
  seed.format=T.RedFormat; seed.needsUpdate=true
  const mat=new T.ShaderMaterial({
    uniforms:{noiseVol:{value:seed},stratus:{value:haze}},
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 q;
    uniform highp sampler3D noiseVol;
    uniform sampler2D stratus;
    float n(vec3 p){return texture(noiseVol,p/96.).r;}

    float puff(vec3 p,vec3 c,vec3 scale){
      return 1.-length((p-c)/scale);
    }
    float tower(vec3 p,float f){
      // Overlapping, rising plumes, with a lobed surface eroded by turbulence.
      vec3 a=p-vec3(.14,1.92,-2.21);
      float shape=puff(a,vec3(-.04,-.55,.04),vec3(1.09,.77,.74));
      shape=max(shape,puff(a,vec3(.24,.02,-.1),vec3(.58,.68,.56)));
      shape=max(shape,puff(a,vec3(.04,.30,.04),vec3(.38,.45,.35)));
      shape=max(shape,puff(a,vec3(-.22,.12,.15),vec3(.28,.39,.27)));
      shape=max(shape,puff(a,vec3(.42,.37,.18),vec3(.27,.28,.26)));
      shape=max(shape,puff(a,vec3(-.44,-.20,.17),vec3(.38,.31,.47)));
      vec3 left=p-vec3(-3.01,1.66,-1.76);
      shape=max(shape,puff(left,vec3(0),vec3(.74,.79,.67)));
      shape=max(shape,puff(left,vec3(-.52,.32,.14),vec3(.55,.57,.58)));
      shape=max(shape,puff(left,vec3(.66,-.26,.19),vec3(.49,.56,.48)));
      return clamp((shape+.69*f-.41)*6.5,0.,1.);
    }
    float cloud(vec3 p, bool finer){
      float h=(p.y-.18)/2.85;
      float deck=smoothstep(.0,.12,h)*(1.-smoothstep(.26,1.,h));
      float form = n(p*vec3(.95,.52,.94)+2.8)*.61
                 + n(p*2.24)*.26 + n(p*5.9)*.13;
      float billow=abs(n(p*9.5)-.5)+abs(n(p*21.3)-.5)*.5;
      if(finer) billow+=abs(n(p*47.)-.5)*.25+abs(n(p*99.)-.5)*.12;

      float w=clamp((form+.296*deck-.705-billow*.263)*8.8,0.,1.)*deck;
      if(p.z<-.95 && p.z>-3.66 && p.x<1.55 && p.x>-4.4){
        float f=n(p*5.13)*.62+n(p*11.8)*.38+n(p*23.)*.21+n(p*49.)*.13+n(p*94.)*.065;
        float cap=tower(p,f-.18);
        return max(w,cap);
      }
      return w;
    }
    void main(){
      float a=(q.x-.5)*6.2831853;
      float elev=(q.y-.5)*3.14159265;
      vec3 d=vec3(cos(a)*cos(elev),sin(elev),sin(a)*cos(elev));
      vec3 sun=normalize(vec3(.11,.034,-1.));
      float forward=max(0.,dot(d,sun)), y=max(0.,d.y);
      float warm=pow(forward,3.);
      float rim=exp(-y*5.);
      // Preserve the low sunset framing, but map the full sky hemisphere
      // onto the dome. The source pole must coincide with the dome pole.
      float u=q.x+.425;
      float altitude=max(0.,q.y*2.-1.);
      float high=max(0.,(altitude-.25)/.75);
      float lift=.013+.53*altitude+.457*high*high;
      // The source sky is stored as logarithmic radiance with 18 codes per stop.
      vec3 sky=exp2(texture2D(stratus,vec2(u,lift)).rgb*(255./18.)-10.);
      // The last row of the photographic panorama still has small
      // azimuth variations. Converge to its pole value over the last 3°.
      vec3 zenith=exp2(texture2D(stratus,vec2(.5,1.)).rgb*(255./18.)-10.);
      sky=mix(sky,zenith,smoothstep(.96,1.,lift));
      vec3 base=vec3(.115,.23,.55)+vec3(.35,.245,.32)*exp(-y*3.);
      float hs=pow(1.-y,2.);
      sky=pow(max(sky,vec3(.001)),vec3(1.30)) * mix(vec3(.24,.42,.71),vec3(.88,.59,.67),hs);
      sky=sky/(1.+sky*.065);
      sky=mix(base,sky,.68)*mix(vec3(.20,.34,.61),vec3(.84,.50,.45),hs);
      sky+=rim*(vec3(.21,.09,.1)+vec3(2.25,.46,.033)*warm);
      sky+=vec3(2.5,.91,.21)*pow(forward,240.);
      if(d.y<.004){
        gl_FragColor=vec4(mix(vec3(.021,.024,.031),sky,smoothstep(-.045,.004,d.y)),1.);return;
      }
      vec3 color=vec3(0.);float trans=1.;
      float t0=max(.19/y,1.25);
      float t1=min(3.03/y,10.6);
      float stepSize=max(0.,(t1-t0)/80.);
      vec3 jitter=fract(gl_FragCoord.xyx*vec3(.1031,.1030,.0973));
      jitter+=dot(jitter,jitter.yzx+33.33);
      float t=t0+stepSize*fract((jitter.x+jitter.y)*jitter.z);
      vec3 shadeDir=normalize(vec3(-.79,-.34,-.58));
      for(int j=0;j<80;j++){
        vec3 p=d*t+vec3(-.32,0.,1.15);
        float f=cloud(p,true);
        if(f>.01){
          float shadow=cloud(p+shadeDir*.105,false)*.69+cloud(p+shadeDir*.27,false)*.87+cloud(p+shadeDir*.59,false)*.89;
          float sunlit=exp(-shadow*1.84);
          vec3 violet=mix(vec3(.191,.092,.184),vec3(.105,.071,.168),smoothstep(.18,.77,y));
          vec3 peach=mix(vec3(2.98,.75,.11),vec3(2.22,.51,.22),smoothstep(.22,.61,y));
          vec3 li=violet*(1.32-.58*f)+peach*(.086+.93*warm)*(.022+sunlit*.99);
          li+=vec3(.64,.25,.21)*pow(forward,26.)*sunlit;
          float fade=exp(-.0038*t*t);
          li=mix(sky,li,fade);
          float alpha=1.-exp(-f*stepSize*7.4);
          color+=trans*alpha*li; trans*=1.-alpha;
          if(trans<.012)break;
        }
        t+=stepSize;
      }
      gl_FragColor=vec4(color+trans*sky,1.);
    }`
  })
  const size=small?2048:3584
  const hdr=new T.WebGLRenderTarget(size,size/2,{type:T.HalfFloatType,depthBuffer:false})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  renderer.setRenderTarget(hdr); renderer.render(quad,camera)
  renderer.setRenderTarget(null)
  hdr.texture.mapping=T.EquirectangularReflectionMapping
  hdr.texture.wrapS=T.RepeatWrapping
  // Convolve a downsampled sky. The high-resolution texture stays on the dome.
  const env=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,depthBuffer:false})
  quad.material=new T.MeshBasicMaterial({map:hdr.texture})
  renderer.setRenderTarget(env); renderer.render(quad,camera);renderer.setRenderTarget(null)
  env.texture.mapping=T.EquirectangularReflectionMapping
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromEquirectangular(env.texture).texture
  scene.environmentIntensity=.94
  const dome=new T.Mesh(new T.SphereGeometry(1,64,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{tSky:{value:hdr.texture}},
    vertexShader:`varying vec3 dir;void main(){
      dir=position;
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=p.xyww;
    }`,
    fragmentShader:`varying vec3 dir;uniform sampler2D tSky;void main(){
      vec3 d=normalize(dir);
      vec2 u=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
      gl_FragColor=vec4(texture2D(tSky,u).rgb*.67,1.);
    }`
  }))
  dome.frustumCulled=false;dome.renderOrder=9000
  scene.add(dome)
  pmrem.dispose();seed.dispose();haze.dispose();quad.geometry.dispose();quad.material.dispose();mat.dispose();env.dispose()
}
