import * as T from 'three';
import { seededRandom } from '../../shared/geometry';

export const skyLight = `
vec3 skyAt(vec3 ray){
  float lon=atan(ray.z,ray.x)/6.2831853+.589;
  float lat=asin(clamp(ray.y,-1.,1.))/3.141593;
  vec2 uv=vec2(lon,clamp(.358+lat*1.61,.331,.997));
  vec3 sampleSky=textureLod(portSky,uv,.05).rgb;
  float luma=dot(sampleSky,vec3(.28,.57,.15));
  float density=smoothstep(-.032,.197,sampleSky.r-sampleSky.b*.27);
  float low=1.-smoothstep(-.04,.34,ray.y);
  vec3 blue=mix(vec3(.004,.117,.30),vec3(.0,.33,.66),low);
  vec3 cloud=mix(vec3(.025,.055,.12),vec3(.67,.71,.86),smoothstep(.03,.88,luma));
  vec3 c=mix(blue,cloud,density);
  c*=mix(vec3(.46,.82,1.),vec3(.69,.92,1.02),smoothstep(.01,.35,ray.y));
  c=mix(c,vec3(.25,.68,.95),.51*(1.-smoothstep(-.034,.123,ray.y)));
  c=mix(c,vec3(.019,.066,.17),smoothstep(.65,.96,ray.y));
  float d=length(ray-vec3(-.043,-.008,-.999));
  c+=vec3(7.,6.8,6.1)*exp(-d*28.)+vec3(.46,.52,.63)*exp(-d*8.);
  c+=vec3(4.,4.,3.1)*(1.-smoothstep(.026,.052,d));
  return c;
}`;

export function weather(scene:T.Scene,sky:T.Texture,touch:boolean){
  const time={value:0},panorama={value:sky};
  const dome=new T.Mesh(new T.SphereGeometry(1260,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{portSky:panorama,clockTime:time},
    vertexShader:`varying vec3 rd; void main(){rd=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 rd; uniform sampler2D portSky; uniform float clockTime;
      ${skyLight}
      void main(){
        vec3 ray=normalize(rd);
        ray.x+=.032*sin(.022*clockTime)*smoothstep(.03,.24,ray.y);
        gl_FragColor=vec4(skyAt(normalize(ray)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder=-10;
  scene.add(dome);
  scene.fog=new T.FogExp2(0x89cadd,.0033);
  const sun=new T.DirectionalLight(0xffdec4,4.24);
  sun.position.set(-226,235,58);
  sun.target.position.set(0,48,6);
  sun.castShadow=true;
  const n=touch?2048:4096;
  Object.assign(sun.shadow.camera,{left:-157,right:157,bottom:-149,top:149,near:1,far:675});
  sun.shadow.mapSize.set(n,n);
  sun.shadow.normalBias=.059;sun.shadow.bias=-.000068;sun.shadow.radius=1.63;
  sun.shadow.camera.updateProjectionMatrix();
  const rim=new T.DirectionalLight(0x8beaff,2.1);
  rim.position.set(50,105,-221);
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xa7c7ff,0xac7b98,1.14));

  const handled=new Set<T.Material>();
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const mat=o.material;
    if(!(mat instanceof T.MeshStandardMaterial)||handled.has(mat))return;
    handled.add(mat);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.portSky=panorama;
      shader.vertexShader='varying vec3 vSite;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vSite=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+cameraPosition;
      `);
      shader.fragmentShader='uniform sampler2D portSky; varying vec3 vSite;\n'+skyLight+'\n'+shader.fragmentShader
       .replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        vec2 p=vSite.xz+vec2(1.2,-.28)*(vSite.y-55.);
        float patterned=.54+.20*cos(dot(p,vec2(.067,-.04)))+.19*sin(dot(p,vec2(.02,.071)))+.07*cos(dot(p,vec2(.19,.11)));
        float cloudShade=mix(.22,1.,smoothstep(.20,.74,patterned));
        float high=smoothstep(30.,98.,vSite.y);
        float shade=mix(.25,.8+high*.2,cloudShade)*mix(.42,1.,smoothstep(2.,59.,vSite.y));
        shade*=mix(1.,.43,smoothstep(64.,98.,vSite.z));
        reflectedLight.directDiffuse*=shade;
        reflectedLight.directSpecular*=shade;
        reflectedLight.indirectDiffuse*=mix(.27,.79,smoothstep(0.,66.,vSite.y));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.0,.04,.047)*exp(-.12*abs(vSite.y));
        if(metalnessFactor>.09){
          vec3 r=reflect(-normalize(vViewPosition),normal);
          vec3 d=inverseTransformDirection(r,viewMatrix);
          vec3 env=mix(skyAt(d),vec3(.21,.34,.52),roughnessFactor*.70);
          float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),4.);
          reflectedLight.indirectSpecular+=env*(diffuseColor.rgb*1.36+vec3(.037+.163*fres))*smoothstep(-.64,.59,d.y);
          reflectedLight.indirectSpecular+=pow(max(0.,dot(d,normalize(vec3(-.66,.58,.39)))),15.)*vec3(.42,.34,.24);
        }
       `)
       .replace('#include <fog_fragment>',`
          float dist=length(vViewPosition);
          float low=1.-smoothstep(-2.,59.,vSite.y);
          vec3 sight=normalize(vSite-cameraPosition);
          float haze=1.-exp(-.00181*max(0.,dist-6.)-.00000148*dist*dist);
          float flare=exp(-5.*length(sight-vec3(-.043,-.008,-.999)));
          vec3 air=mix(vec3(.25,.55,.69),vec3(.41,.635,.78),smoothstep(180.,620.,dist));
          air=mix(air,vec3(.04,.69,.73),.62*low*(1.-smoothstep(65.,197.,dist)));
          haze+=low*.155*smoothstep(31.,107.,dist);
          air+=vec3(.28,.195,.141)*flare;
          gl_FragColor.rgb=mix(gl_FragColor.rgb,air,clamp(haze,0.,.994));
          gl_FragColor.rgb+=vec3(.05,.041,.084)*(1.-gl_FragColor.rgb);
          gl_FragColor.rgb+=vec3(.23,.217,.205)*flare*smoothstep(56.,278.,dist);
          gl_FragColor.rgb+=.012*(fract(52.982*fract(dot(gl_FragCoord.yx,vec2(.06711,.005837))))-.5);
       `);
    };
  });
  const vapor=vapour(scene,time,touch);
  return (camera:T.Camera,seconds:number)=>{
    dome.position.copy(camera.position);
    time.value=seconds;
    vapor.visible=camera.position.y<214;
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
    if(i<28){
      const t=6.283*i/28;
      if(Math.cos(t)<-.935)continue;
      pos.push(Math.sin(t)*333,70+rand()*48,Math.cos(t)*364);
      span.push(190+rand()*307,65+rand()*90,rand()*100);
      continue;
    }
    const near=i<51;
    pos.push((rand()-.5)*(near?132:710),near?9+rand()*15:14+rand()*24,near?rand()*48-12:rand()*510-315);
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
        float opacity = smoothstep(.02,.24,.245-r)*smoothstep(15.,86.,depth)*.25*smoothstep(.19,.77,n);
        gl_FragColor=vec4(mix(vec3(.09,.54,.68),vec3(.71,.9,.95),clamp(n+st.y,0.,1.)),opacity);
      }`,
  });
  const mist=new T.Mesh(geo,mat);mist.frustumCulled=false;mist.renderOrder=3;scene.add(mist);return mist;
}
