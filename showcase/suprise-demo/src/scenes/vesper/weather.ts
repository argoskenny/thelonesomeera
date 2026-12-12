import * as T from 'three';
import { seededRandom } from '../../shared/geometry';

// Low clouds cool the skyline and cast a broken shadow across the west rampart.
// Compute in world space so that the shafts stay in place when the observer flies.
const skyFn = `
vec3 skyAt(vec3 ray){
  float longitude = atan(ray.z,ray.x)/6.2831853 + .374;
  float height = asin(clamp(ray.y,-1.,1.))/3.141593;
  vec2 uv = vec2(fract(longitude),clamp(.47+height*1.24,.04,.99));
  vec3 c = texture2D(vesperSky,uv).rgb;
  float lum = dot(c,vec3(.23,.66,.11));
  vec3 storm = mix(vec3(.017,.048,.115),vec3(.97,.85,.69),pow(lum,2.62));
  c = mix(storm,c,.12);
  c *= mix(1.53,.31,smoothstep(.096,.365,ray.y));
  c += vec3(.027,.06,.109)*smoothstep(.18,.57,ray.y);
  c = mix(c,vec3(.041,.089,.16),smoothstep(.90,1.,ray.y));
  float haze = 1.-smoothstep(-.08,.1,ray.y);
  return mix(c,vec3(.51,.54,.59),haze);
}`;

export function weather(scene:T.Scene, sky:T.Texture, touch:boolean) {
  const time = {value:0}, panorama = {value:sky};
  // March only through the lit portion of the valley. Reuse the cached
  // orthographic shadow depth for the sunbeams and dither the first sample.
  const shafts = touch ? '' : `
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 originLight = (sunMatrix * vec4(cameraPosition,1.)).xyz;
      vec3 ray = vSite-cameraPosition;
      float dither = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float lit = 0.;
      if(range>15.){
        float rayLength = min(range,260.);
        for(int i=0;i<10;++i){
          float t = (float(i)+dither)*.10*rayLength/range;
          vec3 coord = mix(originLight,vDirectionalShadowCoord[0].xyz,t);
          vec3 s = cameraPosition+ray*t;
          float gapX = s.x+1.61*(s.y-61.);
          float gapZ = s.z-.99*(s.y-61.);
          float beam = 1.-smoothstep(3.,55.,abs(gapX+20.+.52*gapZ));
          beam *= (1.-smoothstep(10.,93.,abs(gapZ+22.)))*smoothstep(4.,49.,s.y);
          float visibility = texture2DCompare(directionalShadowMap[0],coord.xy,coord.z);
          lit += beam * visibility;
        }
        float scatter = min(.43,lit*rayLength*.00030);
        gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(1.,.89,.72),scatter);
      }
    #endif
  `;
  const dome = new T.Mesh(new T.SphereGeometry(1280,48,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, uniforms:{vesperSky:panorama, clockTime:time},
    vertexShader:`varying vec3 rd;
      void main(){rd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 rd;
      uniform sampler2D vesperSky;
      uniform float clockTime;
      ${skyFn}
      void main(){
        vec3 dir=normalize(rd);
        dir.x+=.043*sin(clockTime*.012);
        gl_FragColor=vec4(skyAt(normalize(dir)) * 1.1,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = -10;
  scene.add(dome);

  const sun = new T.DirectionalLight(0xffdaa1,8.5);
  sun.position.set(-278,213,131);
  sun.target.position.set(0,40,-40);
  sun.castShadow = true;
  const size = touch ? 2048 : 4096;
  Object.assign(sun.shadow.camera,{left:-165,right:165,bottom:-175,top:175,near:5,far:710});
  sun.shadow.mapSize.set(size,size);
  sun.shadow.normalBias = .073;
  sun.shadow.bias = -.000085;
  sun.shadow.radius = 1.85;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target,new T.HemisphereLight(0xafcdff,0xaf9883,1.17));
  const bounce = new T.DirectionalLight(0x98bdff,.63);
  bounce.position.set(75,70,-100);
  scene.add(bounce);
  const handled = new Set<T.Material>();
  scene.traverse(obj=>{
    if (!(obj instanceof T.Mesh)) return;
    const mat = obj.material;
    if (!(mat instanceof T.MeshStandardMaterial) || handled.has(mat)) return;
    handled.add(mat);
    mat.onBeforeCompile = shader=>{
      shader.uniforms.vesperSky = panorama;
      shader.uniforms.sunMatrix = {value:sun.shadow.matrix};
      shader.vertexShader = 'varying vec3 vSite;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vSite = (vec4(mvPosition.xyz,0.)*viewMatrix).xyz + cameraPosition;
      `);
      shader.fragmentShader = 'uniform mat4 sunMatrix; varying vec3 vSite;\nuniform sampler2D vesperSky;\n'+skyFn+'\n'+shader.fragmentShader
        .replace('#include <aomap_fragment>',`
          #include <aomap_fragment>
          vec2 p = (vSite.xz+vec2(1.46,-.66)*(vSite.y-62.));
          float bank = 0.55+0.22*sin(p.x*.040+p.y*.033)+.16*cos(p.y*.094-p.x*.082)+.07*sin(p.x*.21+p.y*.14);
          float gap = (1.-smoothstep(0.,65.,p.y))*(1.-smoothstep(205.,324.,-p.y));
          float light = mix(.027,1., smoothstep(.18,.74,bank)*.28+gap*.87);
          light = min(1.,light) * mix(1.,.12,smoothstep(16.,64.,vSite.z));
          light *= mix(.38,1.,smoothstep(5.,48.,vSite.y));
          float shade = 1.-smoothstep(130.,260.,abs(vSite.z))*.7;
          light *= mix(.22,1.,shade + bank*.35);
          reflectedLight.directDiffuse *= light;
          reflectedLight.directSpecular *= light;
          reflectedLight.indirectDiffuse *= mix(.16,1.,smoothstep(5.,76.,vSite.y)) * mix(.53,1.,light);
          if(metalnessFactor>.1){
            vec3 r = reflect(-normalize(vViewPosition), normal);
            vec3 d = inverseTransformDirection(r,viewMatrix);
            vec3 blur = mix(skyAt(d),vec3(.18,.29,.51),roughnessFactor*.76);
            float fresnel = pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
            reflectedLight.indirectSpecular += blur*(diffuseColor.rgb*1.92 + vec3(.075+.14*fresnel))
              *smoothstep(-.44,.8,d.y)*mix(.78,1.,light);
            vec3 sunRay = normalize(vec3(-.64,.49,.71));
            float glint = pow(max(0.,dot(d,sunRay)),10.);
            glint *= .37+.47*smoothstep(.16,.85,blur.r);
            reflectedLight.indirectSpecular += (.25+.70*light)*glint*vec3(.39,.45,.56);
          }
        `)
        .replace('#include <fog_fragment>',`
          float range = length(vViewPosition);
          float low = (1.-smoothstep(8.,75.,vSite.y));
          float mist = (1.-exp(-.00185*max(range-16.,0.)))+
            .31*low*smoothstep(40.,220.,range);
          float gilded = gap*.53+.22*low;
          mist -= gap*.14*smoothstep(95.,165.,range);
          vec3 air = mix(vec3(.47,.516,.587),vec3(.98,.878,.72),gilded);
          gl_FragColor.rgb = mix(gl_FragColor.rgb,air,min(.98,mist));
          gl_FragColor.rgb += vec3(.038,.043,.053)*(1.-gl_FragColor.rgb);
          ${shafts}
          float luminance = dot(gl_FragColor.rgb,vec3(.23,.66,.11));
          gl_FragColor.rgb = mix(vec3(luminance),gl_FragColor.rgb,.84);
          gl_FragColor.rgb += vec3(.0,.007,.016)*(1.-luminance);
          gl_FragColor.rgb += vec3(.045,.025,.004)*smoothstep(.65,1.,luminance);
          gl_FragColor.rgb += .017*(fract(52.982*fract(dot(gl_FragCoord.yx,vec2(.06711,.005837))))-.5);
        `);
    };
  });
  const cloud = vapour(scene, time, touch);
  return (camera:T.Camera,seconds:number) => {
    dome.position.copy(camera.position);
    time.value = seconds;
    cloud.visible = camera.position.y < 215;
  };
}

function vapour(scene:T.Scene,time:{value:number},touch:boolean){
  const rand=seededRandom(9211);
  const base=new T.PlaneGeometry(1,1);
  const geo=new T.InstancedBufferGeometry();
  geo.index=base.index;
  geo.setAttribute('position',base.attributes.position);
  const pos=[],span=[];
  for(let i=0;i<(touch?75:150);i++){
    const near=i<19;
    pos.push((rand()-.5)*(near?132:710),near?21+rand()*18:30+rand()*36,near?rand()*48-12:rand()*510-315);
    span.push(near?50+rand()*60:90+rand()*122,near?13+rand()*21:23+rand()*46,rand()*100);
  }
  geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(pos),3));
  geo.setAttribute('span',new T.InstancedBufferAttribute(new Float32Array(span),3));
  geo.instanceCount=pos.length/3;
  const mat=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 origin, span;
      uniform float time;
      varying vec3 st;
      varying float depth;
      void main(){
        vec3 center = origin + vec3(11.*sin(time*.023+span.z),0.,0.);
        vec4 mv=modelViewMatrix*vec4(center,1.);
        depth=-mv.z;
        mv.xy+=position.xy*span.xy;
        st=vec3(position.xy,span.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 st;varying float depth;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float r = dot(st.xy,st.xy);
        if(r>.249)discard;
        vec2 p=st.xy*vec2(8.,4.)+st.z;
        float n=valueNoise(p)*.55+valueNoise(p*2.1)*.25+valueNoise(p*4.3)*.14+valueNoise(p*8.5)*.06;
        float opacity = smoothstep(.02,.24,.245-r)*smoothstep(15.,86.,depth)*.305*smoothstep(.19,.77,n);
        gl_FragColor=vec4(mix(vec3(.60,.63,.69),vec3(.94,.9,.86),clamp(n+st.y,0.,1.)),opacity);
      }`,
  });
  const mist=new T.Mesh(geo,mat);mist.frustumCulled=false;mist.renderOrder=3;scene.add(mist);return mist;
}
