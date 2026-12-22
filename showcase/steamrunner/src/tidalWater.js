import * as T from 'three'
import { randomStream } from './cityMaterials.js'

// A periodic random field in two channels. Sample along stretched, sheared
// coordinates for long swells, fine rain ripples and white-water streaks.
function turbulence(){
 const random=randomStream(3890)
 const data=new Uint8Array(256*256*4)
 for(let i=0;i<data.length;i++)data[i]=random()*256
 const tex=new T.DataTexture(data,256,256)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.needsUpdate=true
 return tex
}
function channel(root,uniforms){
 const sea=new T.Mesh(new T.PlaneGeometry(83,266,1,64),new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,
   vertexShader:`
    varying vec3 p;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;
      // The tailrace drops away below the railway, revealing the ravine.
      p.y-=7.*smoothstep(564.,860.,-p.z)+71.*smoothstep(863.,994.,-p.z);
      p.y+=60.*smoothstep(1225.,1410.,-p.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform float time;
    uniform sampler2D turbulence;
    uniform vec3 mist;
    varying vec3 p;
    void main(){
      vec2 t=vec2(.012,.019)*time;
      vec2 st=p.xz;
      vec2 swell=texture2D(turbulence,st*vec2(.006,.011)+t).rg-.5;
      vec2 ripple=texture2D(turbulence,st*vec2(.033,.143)+swell*.009-t).ba-.5;
      vec2 foam=texture2D(turbulence,st*vec2(.058,.179)-t*.71).br;
      vec2 slope=.23*swell+.41*ripple+.12*(foam-.5);
      vec3 n=normalize(vec3(slope.x,1.,slope.y));
      vec3 eye=normalize(cameraPosition-p);
      vec3 reflected=reflect(-eye,n);
      float glint=max(0.,dot(reflected,normalize(vec3(.211,.413,-1.))));
      float fresnel=pow(1.-max(0.,dot(eye,n)),3.);
      vec3 col=mix(vec3(.002,.015,.029),vec3(.018,.077,.086),.51+swell.x);
      col+=vec3(.046,.114,.155)*(fresnel+.29*pow(foam.x,3.));
      col+=vec3(.73,1.71,2.)*pow(glint,88.);
      // The luminous line of buoys throws broken ochre wakes into the channel.
      float x=abs(st.x);
      float upper=1.-smoothstep(440.,479.,-st.y);
      // Broken reflections of the amber clerestory and the electric lock.
      vec2 lintel=vec2(x*.57+st.y*.05,st.y*.16+x*.06)+slope*1.7;
      vec2 glow=abs(fract(lintel)-.5);
      float windows=(1.-smoothstep(.075,.17,glow.x))*(1.-smoothstep(.09,.32,glow.y));
      float lamps=smoothstep(5.,14.,x)*(1.-smoothstep(16.,19.,x));
      col+=windows*vec3(.61,.27,.062)*lamps*smoothstep(.27,.74,foam.y);
      col*=.3+.7*smoothstep(3.,9.,x);
      float z=abs(mod(st.y+6.,24.)-12.);
      float wake=exp(-abs(x-10.25+3.*slope.x)*1.07-abs(z+slope.y*12.)*.26);
      col+=vec3(2.1,1.08,.19)*upper*wake*(.15+foam.x+2.*ripple.y*ripple.y);
      float edge=smoothstep(9.5,14.3,x)*(1.-smoothstep(14.3,17.2,x));
      col+=vec3(.066,.36,.38)*edge*(foam.y*.49+.93*ripple.y)*(.43+.57*upper);
      col*=mix(.3,1.,smoothstep(-34.,-5.,p.y));
      float fade=smoothstep(29.,123.,length(cameraPosition-p));
      gl_FragColor=vec4(mix(col,mist,fade),1.);
    }`
 }))
 sea.name='Tidal current'
 sea.rotation.x=-Math.PI*.5
 root.add(sea)
 return s=>{
   sea.position.set(0,-4.65,-s)
 }
}
function spillways(root,uniforms,units){
 const mat=new T.ShaderMaterial({
   uniforms,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   vertexShader:`
    uniform float time;
    varying vec3 p;
    varying vec2 st;
    void main(){
      vec3 q=position;
      st=uv;
      float h=1.-uv.y;
      q.z=2.41*sqrt(h)+.077*sin(q.x*29.+time*4.+uv.y*6.);
      q.x*=1.+h*.072;
      p=(modelMatrix*vec4(q,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform float time;
    uniform sampler2D turbulence;
    varying vec3 p;
    varying vec2 st;
    void main(){
      float h=st.y;
      float k=time*.049-sqrt(max(0.,1.-h))*.059;
      float u=st.x*.44;
      vec2 stream=texture2D(turbulence,vec2(u*.25,k)).rg;
      vec2 spray=texture2D(turbulence,vec2(u,.097*h+.124*time)+.009*stream).ba;
      float w=texture2D(turbulence,vec2(u*.48,0.)).g;
      float plume=1.-smoothstep(.12,.16+spray.r*.11,h);
      vec2 striae=texture2D(turbulence,vec2(3.6*u+.018*spray.y,k*4.4)).ba;
      float fleck=texture2D(turbulence,vec2(9.5*u,k*16.3)).r;
      float foam=stream.x*.21+spray.x*.33+w*.21+striae.x*.36+fleck*.17;
      float alpha=smoothstep(.14,.73,foam)*smoothstep(0.,.07,min(st.x,1.-st.x));
      vec3 color=mix(vec3(.008,.051,.13),vec3(.33,.8,.925),foam*foam*foam);
      color+=vec3(.34,1.09,.99)*(plume*.71+pow(h,8.))*striae.y;
      color+=vec3(.79,.86,.91)*smoothstep(.7,1.,striae.x)*fleck*fleck;
      float fade=1.-smoothstep(42.,132.,length(cameraPosition-p));
      gl_FragColor=vec4(color,alpha*fade*.88);
    }`
 })
 const geometry=new T.PlaneGeometry(1,1,16,20)
 for(const {x,y,s,width} of units){
   const m=new T.Mesh(geometry,mat)
   m.rotation.y=-Math.sign(x)*Math.PI*.5
   m.position.set(x,(y-5.34)*.5,-s)
   m.scale.set(width,y+5.34,1)
   m.renderOrder=7
   m.name='Overflow'
   root.add(m)
 }
}
// Turbulent billboards couple the foot of each fall to its channel. A
// single instanced sheet owns the whole district, with no JS particle churn.
function spray(root,uniforms,units){
 const geo=new T.InstancedBufferGeometry()
 const plane=new T.PlaneGeometry(1,1)
 geo.setIndex(plane.index)
 geo.setAttribute('position',plane.attributes.position)
 const random=randomStream(340),seeds=[]
 for(const u of units){
   const x=u.x-Math.sign(u.x)*2.33
   for(let i=0;i<17;i++){
     const z=-u.s+((i+random())/17-.5)*u.width
     seeds.push(x+.64*(random()-.5),-4.35,z,random())
   }
 }
 geo.setAttribute('foot',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 geo.instanceCount=seeds.length/4
 const cloud=new T.Mesh(geo,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,
   vertexShader:`
     attribute vec4 foot;
     uniform float time;
     varying vec2 st;
     varying float alpha;
     void main(){
       float u=fract(foot.w+time*.68);
       vec3 p=foot.xyz+vec3(-sign(foot.x)*u*1.6,u*1.6,0.);
       vec4 eye=modelViewMatrix*vec4(p,1.);
       eye.xy+=position.xy*(2.1+u*2.7);
       alpha=.61*(1.-smoothstep(24.,79.,-eye.z))*sin(u*3.14159);
       st=position.xy;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     uniform float time;
     uniform sampler2D turbulence;
     varying vec2 st;
     varying float alpha;
     void main(){
       float r=dot(st,st);
       vec2 field=texture2D(turbulence,st*.024+vec2(0.,-time*.012)).rg;
       float f=smoothstep(.021,.23,r+.041*field.r-.066*field.g);
       gl_FragColor=vec4(.59,.94,1.,alpha*(1.-f));
     }`
 }))
 cloud.frustumCulled=false;cloud.name='Spindrift';cloud.renderOrder=8
 root.add(cloud)
 return cloud
}
function downpour(root,uniforms){
 // Wrap a finite local volume in world coordinates to avoid rain sticking
 // to the camera while running. Tilt the streaks with the prevailing wind.
 const count=3250,random=randomStream(6749)
 const geometry=new T.InstancedBufferGeometry()
 const strip=new T.PlaneGeometry(1,1)
 geometry.setIndex(strip.index)
 geometry.setAttribute('position',strip.attributes.position)
 const seeds=Float32Array.from({length:count*4},random)
 geometry.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const m=new T.Mesh(geometry,new T.ShaderMaterial({
   uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:`
    uniform float time, amount;
    attribute vec4 seed;
    varying float strength;
    varying vec2 v;
    void main(){
      vec3 dim=vec3(32.,14.,32.);
      vec3 dir=vec3(3.54,-18.-seed.w*9.,3.4);
      vec3 p=mod((seed.xyz-.5)*dim+dir*time-cameraPosition,dim)-.5*dim;
      vec3 eye=(viewMatrix*vec4(p,0.)).xyz;
      vec3 fall=(viewMatrix*vec4(dir,0.)).xyz;
      float d=length(eye);
      v=position.xy*2.;
      eye+=fall*position.y*(.012+seed.w*.009);
      eye.xy+=normalize(vec2(fall.y,-fall.x))*position.x*(.008+d*.0012);
      strength=.21*amount*smoothstep(1.5,5.,d)*(1.-smoothstep(9.,16.,d))*(.6+seed.w);
      gl_Position=projectionMatrix*vec4(eye,1.);
    }`,
   fragmentShader:`
    varying float strength;
    varying vec2 v;
    void main(){
      gl_FragColor=vec4(.56,.82,1.,strength*(1.-v.x*v.x)*(1.-v.y*v.y));
    }`
 }))
 m.frustumCulled=false;m.name='Wind-driven rain';m.renderOrder=12
 root.add(m)
 return (s,quality,reduced)=>{
   const storm=T.MathUtils.smoothstep(s,872,963)
   geometry.instanceCount=[1040,2210,count][quality]
   const inside=s>460&&s<891
   uniforms.amount.value=(inside?.23:.69+storm*.52)*(reduced?.37:1)
 }
}
export function createWater(root,mist,units){
 const uniforms={time:{value:0},turbulence:{value:turbulence()},mist:{value:mist},amount:{value:1}}
 const tide=channel(root,uniforms)
 spillways(root,uniforms,units)
 const foam=spray(root,uniforms,units)
 const rain=downpour(root,uniforms)
 return (s,t,quality,reduced)=>{
   uniforms.time.value=t
   tide(s)
   foam.visible=quality>0&&s<500
   rain(s,quality,reduced)
 }
}
