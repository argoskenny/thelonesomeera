import * as T from 'three'
// A linear RGBA16F G-buffer, with effective ground reflectivity stored as
// 1-alpha on opaque road fragments. Depth is also used for local occlusion.
export function post(renderer,camera){
 const buf=(depth=false)=>new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,depthBuffer:depth})
 const rt=buf(true),blur=buf(),bloom=buf(),history=[buf(),buf()]
 const vp=new T.Matrix4(),prev=new T.Matrix4(),prevCar=new T.Matrix4(),inv=new T.Matrix4()
 let sample=0,valid=false
 const pattern=[[0,-.1667],[-.25,.1667],[.25,-.3889],[-.375,-.0556],[.125,.2778],[-.125,-.2778],[.375,.0556],[-.4375,.3889]]
 rt.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType)
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2))
 quad.frustumCulled=false
 let soak=0
 const uniforms={
   spray:{value:0},eyeToCar:{value:new T.Matrix4()},
   hist:{value:null},lastClip:{value:new T.Matrix4()},invCar:{value:new T.Matrix4()},oldCar:{value:new T.Matrix4()},useHistory:{value:0},
   worldFromView:{value:new T.Matrix4()},mistColor:{value:new T.Color()},volume:{value:null},
   src:{value:rt.texture},depthMap:{value:rt.depthTexture},bloom:{value:bloom.texture},small:{value:blur.texture},
   pixel:{value:new T.Vector2()},optics:{value:new T.Vector4()},lens:{value:new T.Vector4()},upDir:{value:new T.Vector3()},time:{value:0}
 }
 function pass(code,final=false){
  return new T.ShaderMaterial({uniforms,toneMapped:final,depthWrite:false,depthTest:false,
   vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`varying vec2 uv0;
   uniform sampler2D src,small,bloom,depthMap;
   uniform vec2 pixel;uniform vec4 optics,lens;
   uniform vec3 upDir;
   uniform float time;
   #define tau 6.2831853
   `+code})
 }
 // Halton jitter and reprojection for static scenery and the independently
 // moving chassis. Reject disocclusions by clipping history to local RGB bounds.
 const temporal=pass(`
 uniform mat4 lastClip,invCar,oldCar;
 uniform float useHistory;
 uniform sampler2D hist;
 void main(){
   vec4 cur=texture2D(src,uv0);
   vec4 clip=vec4(uv0*2.-1.,texture2D(depthMap,uv0).x*2.-1.,1.);
   vec4 car=invCar*clip;
   vec3 local=car.xyz/car.w;
   bool body=abs(local.x)<1.21&&abs(local.z)<2.34&&local.y>.06&&local.y<2.05;
   vec4 old=body?oldCar*car:lastClip*clip;
   vec2 uv=.5+old.xy/old.w*.5;
   vec3 hi=cur.rgb,lo=cur.rgb;
   vec3 sum=cur.rgb;
   for(int i=0;i<4;i++){
    vec2 v=vec2(i<2?float(2*i-1):0.,i>=2?float(2*i-5):0.);
    vec3 p=texture2D(src,uv0+pixel*v).rgb;
    hi=max(hi,p);lo=min(lo,p);sum+=p;
   }
   vec4 h=texture2D(hist,uv);
   vec3 past=clamp(h.rgb,lo,hi);
   float delta=length(past-cur.rgb)/(length(cur.rgb)+.11);
   float weight=useHistory*(body?.76:.68)*(1.-.57*smoothstep(.43,1.7,delta));
   if(old.w<=0.||any(greaterThan(abs(uv-.5),vec2(.5))))weight=0.;
   vec3 resolved=mix(cur.rgb,past,weight);
   gl_FragColor=vec4(max(vec3(0.),resolved+.052*(cur.rgb-sum*.2)),cur.a);
 }`)
 const bright=pass(`
 void main(){
   vec3 sum=vec3(0.);
   for(int i=0;i<9;i++){
    vec2 dp=vec2(i%3-1,i/3-1)*pixel*1.6;
    vec3 color=texture2D(src,uv0+dp).rgb;
    sum+=min(vec3(8.),color)*smoothstep(.42,1.5,max(max(color.r,color.g),color.b));
   }
   gl_FragColor=vec4(sum/9.,1.);
 }`)
 const diffuse=pass(`
 void main(){
   vec3 sum=vec3(0.);
   for(int i=0;i<16;i++){
    float a=float(i)*2.39996;
    sum+=texture2D(small,uv0+pixel*sqrt(float(i))*vec2(cos(a),sin(a))*5.5).rgb;
   }
   gl_FragColor=vec4(sum*.0625,1.);
 }`)
 const final=pass(`
 uniform mat4 worldFromView,eyeToCar;uniform vec3 mistColor;uniform float spray;
 uniform highp sampler3D volume;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float depth(vec2 p){return optics.x/(optics.y+texture2D(depthMap,p).x*(optics.z-optics.y));}
 vec3 positionAt(vec2 uv){return vec3((uv*2.-1.)*lens.xy,-1.)*depth(uv);}
 vec3 reflectWet(vec3 pos,vec2 uv,float amount){
  float jitter=hash(floor(uv*535.));
  vec3 normal=normalize(upDir+vec3(.027*sin(uv.y*297.+time)+.011*(jitter-.5),0.,.012*sin(uv.y*1011.+uv.x*370.+time)));
  vec3 dir=reflect(normalize(pos),normal);
  vec3 p=pos;
  vec2 q=uv;
  float confidence=0.,dz=0.;
  float stepLen=.17+.013*jitter;
  for(int i=0;i<14;i++){
    p+=dir*stepLen;stepLen*=1.47;
    q=.5+.5*p.xy/(-p.z*lens.xy);
    if(q.y>1.||q.x>1.||q.x<0.)break;
    dz=-p.z-depth(q);
    if(dz>.013){
     if(dz<stepLen*1.65+.3)confidence=1.;
     break;
    }
  }
  float fresnel=pow(1.-clamp(-dot(normalize(pos),normal),0.,1.),3.);
  vec3 env=texture2D(src,clamp(q,.001,.998)).rgb;
  env=mix(vec3(.202,.274,.32),min(env,vec3(.92,1.42,1.68)),.46+.54*confidence);
  env.r=min(env.r,env.g*2.+.27);
  return env*(.23+fresnel*.68)*amount;
 }
 void main(){
  vec2 uv=uv0;
  float droplet=0.;
  if(spray>.01){
   vec2 grid=vec2(32.,18.);
   vec2 q=uv*grid-vec2(.0,-time*.76);
   vec2 id=floor(q),a=fract(q)-.5;
   float seed=hash(id);
   a+=.19*vec2(sin(seed*63.),cos(seed*18.));
   a.y*=.78;
   float rad=dot(a,a);
   droplet=(1.-smoothstep(.001,.058*seed,rad))*smoothstep(.84,.99,seed)*spray*smoothstep(.093,.45,length(uv-.5));
   uv+=droplet*.041*a;
  }
  vec3 p=positionAt(uv);
  vec4 center=texture2D(src,uv);
  vec3 c=center.rgb;
  float z=-p.z,random=hash(gl_FragCoord.xy);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(z<39.){
    float occ=0.;
    vec3 bounce=vec3(0.);
    for(int i=0;i<7;i++){
     float a=float(i)*2.39996+random*tau;
     vec2 u=uv+min(.053,.24/z)*(.17+float(i)*.13)*vec2(cos(a)*lens.y/lens.x,sin(a));
     vec3 d=positionAt(u)-p; float len=length(d);
     float weight=max(0.,dot(n,d)/max(.001,len)-.11)*(1.-smoothstep(.03,.85,len));
     occ+=weight;
     bounce+=min(vec3(1.),texture2D(src,u).rgb)*weight;
    }
    c=c*max(.48,1.-occ*.188)+c*bounce*.082;
  }
  if(center.a<.993&&z<60.)c+=reflectWet(p,uv,1.-center.a);
  vec2 outward=uv-vec2(.5,.54);
  float d=dot(outward,outward);
  vec2 movement=outward*(.003+smoothstep(.009,.32,d)*.048)*optics.w*min(1.,9./z);
  if(optics.w>.15&&d>.035){
   vec3 sum=c;
   for(int i=1;i<5;i++){
    vec2 r=uv+movement*(float(i)+random-2.5)*.25;
    float blend=clamp(abs(depth(r)-z)/max(.1,z*.31),0.,1.);
    sum+=mix(texture2D(src,r).rgb,c,blend);
   }
   c=mix(c,sum*.2,smoothstep(.04,.29,d));
  }
  // Integrate slowly advecting pockets of mist through the view frustum.
  if(z>6.){
    float path=min(56.,z);
    vec3 eye=worldFromView[3].xyz, ray=mat3(worldFromView)*(p/z);
    vec3 wind=vec3(time*-.84,time*.035,-time*.27);
    float fog=0.,shaft=0.;
    vec3 localEye=eyeToCar[3].xyz,localDir=mat3(eyeToCar)*p/z;
    for(int k=0;k<7;k++){
      float l=(float(k)+random)*path/7.;
      vec3 q=eye+ray*l;
      vec3 rel=localEye+localDir*l;
      float run=-rel.z-2.2;
      float width=clamp(run*.238,.22,3.);
      vec2 dL=vec2(max(0.,abs(rel.x)-.72),(rel.y-1.23+run*.11)*1.45)/width;
      shaft+=smoothstep(.15,1.3,run)*(1.-smoothstep(4.,16.,run))*max(0.,1.-dot(dL,dL));
      float density=texture(volume,(q+wind)*vec3(.012,.031,.012)).r;
      density+=.22*texture(volume,(q+wind)*.038).r;
      fog+=max(0.,density-.617)*smoothstep(-7.,-.6,q.y-eye.y);
    }
    c=mix(c,mistColor*1.21,min(.48,.006*fog*(path-6.)));
    c+=vec3(.0025,.0023,.0019)*shaft*path/7.;
  }
  c+=texture2D(bloom,uv).rgb*.286+texture2D(small,uv).rgb*.062;
  c=mix(c,texture2D(small,uv).rgb*.1+vec3(.115,.13,.14),droplet*.44);
  c*=1.075-.57*d;
  c=max(vec3(0.),c*vec3(.99,1.019,1.015));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=(gl_FragColor.rgb-.42)*1.055+.42+vec3(.009,.016,.02)+.014*(random-.5);
 }`,true)
 function draw(mat,dest){
   quad.material=mat;renderer.setRenderTarget(dest);renderer.render(quad,ortho)
 }
 const noise=new T.Data3DTexture(volumeNoise(),48,48,48)
 noise.format=T.RedFormat;noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping
 noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;uniforms.volume.value=noise
 return {reset(){valid=false;soak=0},resize(w,h){
   for(const b of history)b.setSize(w,h)
   valid=false
   rt.setSize(w,h);blur.setSize(Math.ceil(w/4),Math.ceil(h/4));bloom.setSize(Math.ceil(w/6),Math.ceil(h/6))
   uniforms.pixel.value.set(1/w,1/h)
 },render(scene,speed,time,vehicle,i){
   renderer.info.reset()
   const jitter=pattern[sample%8]
   camera.projectionMatrix.elements[8]=jitter[0]*2/rt.width
   camera.projectionMatrix.elements[9]=jitter[1]*2/rt.height
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   uniforms.src.value=rt.texture
   renderer.setRenderTarget(rt);renderer.render(scene,camera)
   const f=Math.tan(camera.fov*Math.PI/360)
   uniforms.upDir.value.set(0,1,0).transformDirection(camera.matrixWorldInverse)
   uniforms.lens.value.set(f*camera.aspect,f,0,0)
   uniforms.optics.value.set(camera.near*camera.far,camera.far,camera.near,Math.min(1,speed/38))
   uniforms.time.value=time
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   inv.copy(vp).invert()
   uniforms.worldFromView.value.copy(camera.matrixWorld)
   uniforms.eyeToCar.value.copy(vehicle.matrixWorld).invert().multiply(camera.matrixWorld)
   soak*=Math.exp(-i.dt*1.25)
   for(const w of i.wheels)if(w.contact)soak=Math.max(soak,Math.min(1,(w.depth-.03)*speed*.38))
   uniforms.spray.value=soak
   uniforms.mistColor.value.copy(scene.fog.color)
   uniforms.lastClip.value.multiplyMatrices(prev,inv)
   uniforms.invCar.value.copy(vehicle.matrixWorld).invert().multiply(inv)
   uniforms.oldCar.value.multiplyMatrices(prev,prevCar)
   uniforms.useHistory.value=valid?1:0
   const next=history[sample%2]
   uniforms.hist.value=history[1-sample%2].texture
   draw(temporal,next);uniforms.src.value=next.texture
   prev.copy(vp);prevCar.copy(vehicle.matrixWorld)
   valid=true;sample++
   draw(bright,blur);draw(diffuse,bloom);draw(final,null)
 },rt}
}

function volumeNoise(){
 let state=1897
 const data=new Uint8Array(48**3)
 const layers=[4,8,16].map(n=>[n,Float32Array.from({length:n**3},()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296))])
 for(let i=0;i<data.length;i++){
   let value=0,weight=.576
   for(const [n,values] of layers){
    const x=i%48*n/48,y=(Math.floor(i/48)%48)*n/48,z=Math.floor(i/2304)*n/48
    for(let j=0;j<8;j++){
      const a=j&1,b=j>>1&1,c=j>>2
      const index=(Math.floor(x)+a)%n+((Math.floor(y)+b)%n)*n+((Math.floor(z)+c)%n)*n*n
      value+=weight*values[index]*(a?x%1:1-x%1)*(b?y%1:1-y%1)*(c?z%1:1-z%1)
    }
    weight*=.5
   }
   data[i]=Math.min(255,Math.round(255*value))
 }
 return data
}
