import * as T from 'three'
export function film(renderer,u){
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const settings={type:hdr?T.HalfFloatType:T.UnsignedByteType}
 const image=new T.WebGLRenderTarget(8,8,settings)
 const second=new T.WebGLRenderTarget(8,8,settings)
 const reflection=new T.WebGLRenderTarget(8,8,settings)
 const bloom=new T.WebGLRenderTarget(8,8,{...settings,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 image.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType)
 u.reflection={value:reflection.texture}
 const uniforms={...u,successor:{value:second.texture},blend:{value:0},raw:{value:image.texture},zbuf:{value:image.depthTexture},blur:{value:bloom.texture},pixel:{value:new T.Vector2()}}
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 function pass(fragmentShader){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D raw;uniform vec2 pixel;'+fragmentShader}))
 }
 const bright=pass(`
  void main(){
   vec2 p=pixel*1.22;
   vec3 c=(texture2D(raw,v+p).rgb+texture2D(raw,v-p).rgb+texture2D(raw,v+vec2(p.x,-p.y)).rgb+texture2D(raw,v+vec2(-p.x,p.y)).rgb)*.25;
   gl_FragColor=vec4(max(c-.67,vec3(.0)),1.);
  }`)
 const print=pass(`
  uniform sampler2D zbuf,blur,field,successor;
  uniform float blend;
  uniform float time,travel,velocity,impact,flash,other,aspect,focus;
  float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 curve(vec3 c){
   return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
  }
  void main(){
   vec2 q=v-.5;
   float z=.05/(1.-texture2D(zbuf,v).r*(1.-.05/650.));
   float immersion=smoothstep(1.036,1.138,travel)*(1.-smoothstep(1.48,1.64,travel));
   float crossCurrent=4.*blend*(1.-blend);
   vec2 drift=texture2D(field,(v*vec2(8.,12.)+vec2(time*.066,-time*.16))/256.).xy-.5;
   vec2 refraction=drift*(.0025*immersion+.025*crossCurrent);
   vec3 col=texture2D(raw,v+refraction).rgb;
   float noise=rand(gl_FragCoord.xy+fract(time*.125)*391.);
   float speed=min(.06,velocity*.048+impact*.008);
   float aperture=min(.008,max(0.,abs(1./z-1./focus)-.079)*.018);
   if(aperture>.00021||speed>.0011){
    vec3 gather=vec3(.0);
    vec2 f=vec2(.0,aperture);
    for(int i=0;i<8;i++){
     float k=(float(i)+noise)/8.;
     vec2 offset=f*sqrt(k)/vec2(aspect,1.)+q*(k-.5)*speed;
     gather+=texture2D(raw,v+offset).rgb;
     f=mat2(-.737,.676,-.676,-.737)*f;
    }
    col=mix(col,gather/8.,.8);
   }
   vec3 haze=textureLod(blur,v,2.).rgb*.25+textureLod(blur,v,4.).rgb*.46+textureLod(blur,v,5.6).rgb*.42;
   col+=haze*(.26+.33*other);
   if(blend>0.){
    float mask=blend;
    if(travel<1.2)mask=smoothstep(v.y-.31,v.y+.31,blend*1.72-.36+drift.x*.075);
    else if(travel<2.2)mask=smoothstep(-.08,.34,blend*(.5*length(vec2(aspect,1.))+.44)-length(q*vec2(aspect,1.))-.09);
    else mask=smoothstep(-.07,.34,blend*1.04-abs(q.x)-.07);
    col=mix(col,texture2D(successor,v-refraction).rgb,mask);
    if(travel<1.2)col+=vec3(.09,.38,.44)*4.*mask*(1.-mask)*(.25+drift.x*.19);
    else if(travel<2.2)col+=vec3(.75,.029,.003)*crossCurrent*(.38+drift.y*.16);
    else col+=vec3(2.,1.44,.97)*crossCurrent*exp(-2.1*abs(q.x));
   }
   if(immersion>0.){
    float h=v.y;
    float k=(q.x*aspect+.32)/(1.82-h);
    float shaft=.56*texture2D(field,vec2(k*.148+time*.00051,.74)).r+.31*texture2D(field,vec2(k*.46-time*.00065,.27)).g+.13*texture2D(field,vec2(k*1.2,.13)).r;
    float falloff=exp(-1.7*abs(k))*(.135+.86*h*h);
    col+=vec3(.27,.84,.95)*pow(shaft,3.1)*falloff*immersion;
    col*=mix(vec3(1.),vec3(.48,.94,1.),immersion);
   }
   float dark=smoothstep(.30,.54,travel)*(1.-smoothstep(.60,.74,travel));
   col*=mix(.85,.58,dark);
   col+=vec3(1.,.82,.57)*flash*exp(-dot(q,q)*3.)*2.4;
   col*=1.-.84*dot(q,q);
   col*=1.-(.38+.37*smoothstep(2.27,2.72,travel))*(1.-smoothstep(.0,.22,v.y));
   col*=1.-.68*smoothstep(.82,1.,v.y);
   col*=1.-.56*smoothstep(.72,.93,v.x)*smoothstep(.80,.98,v.y);
   col*=1.-.63*(1.-smoothstep(.28,.54,v.x))*(1.-smoothstep(.0,.2,travel));
   col=curve(col*vec3(1.,1.,1.025));
   col=pow(col,vec3(.46));
   col+=vec3(.011,.022,.036)*(1.-col.r);
   col+=(noise-.5)*.032;
   gl_FragColor=vec4(col,1.);
  }`)
 function resize(w,h){
  renderer.setSize(w,h,false)
  image.setSize(w,h)
  second.setSize(Math.round(w*.85),Math.round(h*.85))
  renderer.initRenderTarget(second)
  reflection.setSize(Math.round(w*.56),Math.round(h*.56))
  bloom.setSize(Math.round(w/4),Math.round(h/4))
  uniforms.pixel.value.set(1/w,1/h)
 }
 function paint({scene,camera:cameraMain,water,mirror},target){
  if(water?.visible){
   water.visible=false
   renderer.setRenderTarget(reflection)
   renderer.render(scene,mirror)
   water.visible=true
  }
  renderer.setRenderTarget(target)
  renderer.render(scene,cameraMain)
 }
 function draw(world,next,blend){
  uniforms.blend.value=blend
  paint(world,image)
  if(next)paint(next,second)
  renderer.setRenderTarget(bloom)
  renderer.render(bright,camera)
  renderer.setRenderTarget(null)
  renderer.render(print,camera)
 }
 // Link the programs against the HDR target and upload geometry while the
 // opening veil is still closed. The initial render targets are only 8 × 8.
 function warm(world){
  paint(world,second)
  renderer.setRenderTarget(null)
 }
 return {resize,draw,warm}
}
