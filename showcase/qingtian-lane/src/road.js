import {castIron} from './ironwork.js'
import * as T from 'three'
import {lightGLSL} from './lighting.js'
import {lanes,junctions,APEX} from './layout.js'

function lettering(){
  const c=document.createElement('canvas')
  c.width=512;c.height=512
  const g=c.getContext('2d');g.fillStyle='#fff'
  g.textAlign='center';g.textBaseline='middle'
  g.font='900 435px "PingFang TC", "Noto Sans CJK TC", sans-serif'
  g.fillText('慢',256,268)
  g.strokeStyle='#fff';g.lineWidth=5;g.strokeText('慢',256,268)
  return new T.CanvasTexture(c)
}

// All seven strips abut the six shared squares. Each patch has its own
// local metric coordinates for the edge paint. Water stays in world space.
function pavement(){
  const vertices=[],uv=[],type=[],indices=[]
  function patch(id,lo,hi,point){
    const steps=Math.ceil((hi-lo)*4)
    for(let i=0;i<=steps;i++){
      const v=lo+(hi-lo)*i/steps
      for(const u of [-APEX,APEX]){
        const n=vertices.length/3
        vertices.push(...point(u,v))
        uv.push(u,v);type.push(id)
        if(i&&u>0)indices.push(n-3,n-2,n-1,n-2,n,n-1)
      }
    }
  }
  for(const {axis,cross,lo,hi,id} of lanes){
    patch(['main','east','south','mid','north'].indexOf(id),lo+APEX,hi-APEX,
      (u,v)=>axis?[axis(v)+u,0,-v]:[v,0,u-cross])
  }
  for(const {x,s} of junctions)patch(5,-APEX,APEX,(u,v)=>[u+x,0,-s-v])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('street',new T.Float32BufferAttribute(type,1))
  g.setIndex(indices)
  return g
}

// The pavement camera reflects the real scene around y=0. A wide projection
// gives the displacement samples a border even when looking nearly straight down.
export function road(ctx,uniforms) {
  const {scene}=ctx
  const mirror=new T.PerspectiveCamera(), mat=new T.Matrix4()
  const rt=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  const material=new T.ShaderMaterial({
    uniforms:{...uniforms,...Object.fromEntries(Object.entries(ctx.surfaces.road).map(([k,v])=>[k,{value:v}])),
      iron:{value:castIron(ctx.rng(762))},lettering:{value:lettering()},refl:{value:rt.texture},refVP:{value:mat},time:{value:0}},
    vertexShader:`
      attribute float street;
      varying vec3 wp;
      varying vec3 section;
      void main(){
        section=vec3(uv,street);
        wp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:lightGLSL+`
      varying vec3 wp;
      varying vec3 section;
      uniform sampler2D iron,lettering,refl,asphalt,relief,wet;
      uniform mat4 refVP;
      uniform float time;
      float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
      vec2 drops(vec2 p){
        vec2 g=floor(p);
        float h=hash(g),t=fract(time*.41+h*37.);
        vec2 v=fract(p)-.22-.56*vec2(h,fract(h*34.2));
        float d=length(v);
        return v/max(.001,d)*sin(154.*(d-.32*t))*exp(-abs(d-.27*t)*64.)*(1.-t)*smoothstep(.0,.08,t);
      }
      void main(){
        float lane=section.x, along=section.y;
        int street=int(section.z+.5);
        vec3 V=normalize(cameraPosition-wp);
        vec2 uv=vec2(wp.x,-wp.z);
        vec3 stone=texture2D(asphalt,uv/6.).rgb;
        vec4 bump=texture2D(relief,uv/6.);
        vec3 repair=texture2D(wet,(uv+vec2(1.4,2.65))/12.).rgb;
        float low=texture2D(wet,(uv.yx+vec2(-.45,.62))/19.).r;
        float grain=texture2D(asphalt,uv.yx*.57).r;
        float track=exp(-10.*pow(abs(abs(lane)-.82),2.));
        float crust=repair.g*.44+repair.b*.68;
        float water=repair.r+.21*(low-.47)+.029*track+.05*smoothstep(1.7,2.54,abs(lane));

        if(street==0)water+=.105*exp(-pow(abs(uv.y-3.46)*.77,2.)-pow(abs(lane+.03)*.95,2.));
        if(street==2||street==4){
          float dx=wp.x-(street==2?20.2:22.8);
          water+=.116*exp(-dx*dx*.116-lane*lane*.5);
        }
        float pool=smoothstep(.552,.631,water);
        float damp=smoothstep(.23,.59,water);
        float dry=1.-damp;
        stone*=max(.1,1.-crust)*(.85-.32*damp)*(.75+grain*2.8);
        // Curb paint, with abrasive wear and a foreshortened slow marking.
        float slow=street==0?14.65:street==1?55.5:street==3?12.8:1000.;
        float face=street==1?-1.:1.;
        vec2 tuv=.5+vec2(lane/1.45,(along-slow)/2.65)*face;
        float paint=texture2D(lettering,tuv).a;
        float curb=1.-smoothstep(.047,.057,abs(abs(lane)-2.34));
        if(street==5){
          // The outer edge wraps the bends. At the T the long side continues.
          float edgeX=lane*(wp.x<20.?-1.:1.);
          float edgeZ=abs(-wp.z-36.5)<5.?-9.:along*(wp.z>0.?-1.:1.);
          float edge=min(2.34-edgeX,2.34-edgeZ);
          curb=1.-smoothstep(.047,.057,abs(edge));
        }
        float scratches=smoothstep(.03,.116,grain+.13*bump.a-.067-repair.b*.15);
        curb*=smoothstep(.0,.2,sin((street==0||street==1?wp.z:wp.x)*.63+lane)+.73);
        if(street==3){
          float bar=1.-smoothstep(.075,.097,abs(abs(along-22.5)-16.45));
          paint=max(paint,bar*(1.-smoothstep(1.98,2.02,abs(lane))));
        }
        stone=mix(stone,vec3(.64,.60,.46),paint*scratches*.77);
        stone=mix(stone,vec3(.52,.045,.026),curb*scratches*.85);
        // Recessed ironwork is located in each strip's local frame.
        vec2 platePos=vec2(100.);
        if(street==0){
          platePos=along< -5.?vec2(.46,-16.8):along<11.?vec2(-1.19,3.55):along<33.?vec2(1.32,21.19):along<49.?vec2(-.49,43.56):along<64.?vec2(1.57,55.4):vec2(-1.4,73.15);
        }else if(street==1){
          platePos=along< -3.?vec2(1.24,-11.7):along<14.?vec2(-.78,5.65):along<36.?vec2(1.08,29.27):along<54.?vec2(-1.56,44.18):vec2(.27,65.33);
        }else if(street==2)platePos=along<22.?vec2(1.15,11.87):vec2(-.71,29.11);
        else if(street==3)platePos=along<20.?vec2(-1.56,9.1):vec2(.65,26.4);
        else if(street==4)platePos=along<26.?vec2(.9,16.44):vec2(-1.05,36.06);
        vec2 cover=(section.xy-platePos)*vec2(1.,-1.);
        float radial=length(cover);
        float edge=radial+.041*(grain-.128)+.06*(low-.5);
        float seam=smoothstep(.352,.364,edge)*(1.-smoothstep(.422,.459,edge));
        vec2 plate=mat2(.9272,.3746,-.3746,.9272)*cover/.745+.5;
        vec4 reliefIron=texture2D(iron,plate);
        float metal=1.-smoothstep(.359,.371,radial);
        stone*=1.-.59*seam;
        stone=mix(stone,vec3(.155,.142,.123)*pow(reliefIron.b*1.54,1.56),metal);
        pool*=1.-.93*metal;
        vec4 tr=probe(wp+vec3(0,.34,0));
        vec3 light=tr.rgb*1.54+vec3(.155,.24,.425)*(.14+tr.a)*(.49+.51*skyShadow(wp));
        float rough=clamp(.09+(.66*bump.a+.12)*dry+.185*(1.-pool)-.07*pool,.037,.95);
        vec2 tiny=bump.xy*2.-1.;
        vec2 wave=texture2D(relief,uv.yx*.043).xy*2.-1.;
        vec2 rings=drops(uv*1.55)*.66+drops(uv*.85+10.5)*.54;
        vec2 ripple=wave*.007+tiny*(.003+.128*(1.-pool))+.029*rings*pool;

        rough=mix(rough,.24+.19*(1.-reliefIron.w),metal);
        ripple=mix(ripple,(reliefIron.xy*2.-1.)*.19+tiny*.028,metal);
        vec3 N=normalize(vec3(ripple.x,1.,-ripple.y));
        vec4 p=refVP*vec4(wp,1.);
        vec2 ruv=p.xy/p.w*.5+.5;
        vec2 scatter=vec2(.48,1.)*ripple;
        float lod=clamp(rough*6.7-.2+1.*(1.-damp),0.,6.);
        vec3 spec=vec3(0.);
        // Anisotropic blur along the reflected elevation of the sky.
        for(int i=-2;i<=2;i++){
          spec+=textureLod(refl,ruv+scatter+vec2(.0,float(i)*(.001+rough*.021)),lod).rgb*.2;
        }
        float ndv=clamp(dot(N,V),0.,1.);
        float fresnel=.041+.919*pow(1.-ndv,4.);
        float wetness=mix(.12,.65,damp)+.35*pool;
        wetness=mix(wetness,.79*reliefIron.b,metal);
        float reflection=mix(wetness*(fresnel+.088+.145*pool),(.092+.45*fresnel)*reliefIron.b,metal);
        vec3 direct=vec3(0.);
        for(int i=0;i<12;i++){
          ivec2 idx=ivec2(2*i,cluster(wp));
          vec4 src=texelFetch(uLights,idx,0);
          if(src.w<.01)break;
          vec3 l=src.xyz-wp;
          vec3 ld=normalize(l);
          vec4 col=texelFetch(uLights,idx+ivec2(1,0),0);
          float att=decay(l,ld,col.a,src.w)*streetShadow(l,col.a);
          light+=col.rgb*att*max(.0,ld.y)*.3183;
        }
        // Very bright highlights streak all the way towards the eye. Fresnel and the
        // projected half-vector keep each streak anchored to its real lamp.
        for(int i=0;i<KEY_COUNT;i++){
          vec4 key=uKeyPos[i];vec4 li=uKeyColor[i];
          vec3 l=key.xyz-wp;
          // Block highlights projected from a different, occluded street.
          if(dot(l,l)>2700.||min(abs(l.x),abs(l.z))>5.75)continue;
          if(abs(l.x)>20.&&abs(wp.z+36.5)>3.1&&abs(wp.z+80.5)>3.1&&abs(wp.z-25.5)>3.1)continue;
          vec3 ld=normalize(l);
          vec3 h=normalize(ld+V);
          float perp=dot(h,normalize(vec3(V.z,0.,-V.x)));
          float slope=dot(h,normalize(vec3(V.x,0.,V.z)));
          float a=.045+.125*rough;
          float b=.275+.35*rough;
          float t2=pow(abs(perp/a),2.)+pow(abs(slope/b),2.);
          float falloff=1./(1.+t2);
          float head=li.a;
          float glitter=mix(pow(clamp(grain*6.5+abs(tiny.x)*.7,.02,1.6),2.),.84,pool);
          float energy=glitter*falloff*falloff*wetness/(1.8+dot(l,l));
          if(head>.5) energy*=smoothstep(.41,.94,-ld.z)*2.45;
          direct+=li.rgb*energy*1.65*(1.28+3.25*fresnel)/(1.+rough*3.);
        }
        vec3 c=stone*light*(1.-.73*pool)+spec*reflection+direct;
        float fog=1.-exp(-.008*length(wp-cameraPosition));
        gl_FragColor=vec4(mix(c,vec3(.24,.235,.30),fog*fog*1.25),1.);
      }`
  })
  const key=ctx.lights.filter(l=>l.type==='lamp'||l.type==='headlight')
  material.defines={KEY_COUNT:key.length}
  material.fragmentShader='uniform vec4 uKeyPos[KEY_COUNT],uKeyColor[KEY_COUNT];\n'+material.fragmentShader
  material.uniforms.uKeyPos={value:key.map(l=>new T.Vector4(l.p.x,l.p.y,l.p.z,1))}
  material.uniforms.uKeyColor={value:key.map(l=>new T.Vector4(l.c.r,l.c.g,l.c.b,l.type==='headlight'?1:0))}
  const mesh=new T.Mesh(pavement(),material)
  scene.add(mesh)
  const down=new T.Vector3(0,1,0),target=new T.Vector3()
  return {
    resize(w,h){rt.setSize(Math.max(2,Math.round(w*.63)),Math.max(2,Math.round(h*.63)))},
    reflect(renderer,cam,t) {
      material.uniforms.time.value=t
      mirror.position.copy(cam.position).reflect(down)
      mirror.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(down).negate()
      cam.getWorldDirection(target).reflect(down).add(mirror.position)
      mirror.lookAt(target)
      mirror.fov=cam.fov+6;mirror.aspect=cam.aspect;mirror.far=cam.far;mirror.near=cam.near
      mirror.updateProjectionMatrix();mirror.updateMatrixWorld()
      mat.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      mesh.visible=false
      renderer.setRenderTarget(rt);renderer.render(scene,mirror)
      mesh.visible=true
    }
  }
}
