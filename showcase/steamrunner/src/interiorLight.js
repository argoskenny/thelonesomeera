import * as T from 'three'

// Baked specular environment. Amber guard lamps at mezzanine level and long
// overhead skylight tubes give metal and leather readable edges indoors.
export function interiorProbe(probe,pmrem,sky){
 const dome=new T.Mesh(sky.geometry,new T.ShaderMaterial({
  side:T.BackSide,
  vertexShader:`varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
    void main(){
      vec3 d=normalize(v);
      float row=abs(fract(atan(d.x,d.z)*3.8197)-.5);
      vec3 shell=mix(vec3(.097,.039,.022),vec3(.11,.21,.26),smoothstep(-.8,.8,d.y));
      shell*=.41+max(0.,d.y)*.6;
      shell+=vec3(2.2,.92,.27)*(1.-smoothstep(.09,.31,row))*(1.-smoothstep(.043,.078,abs(abs(d.y)-.18)));
      shell+=vec3(.56,1.5,1.89)*(1.-smoothstep(.017,.044,abs(abs(d.x)-.55)))*smoothstep(.24,.62,d.y);
      shell+=vec3(5.,6.,6.)*(1.-smoothstep(.014,.063,abs(abs(d.x)-.12)))*smoothstep(.43,.69,d.y);
      shell+=vec3(2.2,.45,.069)*pow(max(-d.y,0.),14.);
      gl_FragColor=vec4(shell,1.);
    }`
 }))
 probe.remove(sky);probe.add(dome)
 const texture=pmrem.fromScene(probe,.025,.1,550,{size:128}).texture
 probe.remove(dome);dome.material.dispose();probe.add(sky)
 return texture
}
const palettes=[
 // Haze / hemisphere / bounce / key / rim / side lamp / deck lamp
 [0x634235,0xc4e5ff,0xfb7025,0xffd1a1,0x77fff5,0xff630d,0x53fee0],
 [0x1e594b,0xabf1ed,0x63f580,0xb1ffcc,0xffad4f,0x64ff9c,0xffbd63],
 [0x164773,0xa4e0ff,0x7149cf,0x83dcff,0xff9a39,0x28caff,0x858aff],
 [0x542739,0xc8dfff,0xb64731,0xffac9b,0x76ecff,0xff2616,0xff562a]
].map(row=>row.map(v=>new T.Color(v)))
export function interiorLights(scene,hemi,sun,rim){
 // One shadow map. Local bounce lights wrap by whole pillar spans,
 // with an envelope vanishing at either end of the interval.
 const sconces=[0,1].map(()=>{
   const light=new T.PointLight(0xf19632,0,47)
   light.visible=false;scene.add(light)
   return light
 })
 const key=new T.Vector3(-16,43,-49)
 return (s,time,quality,active,reduced)=>{
   for(const lamp of sconces)lamp.visible=active
   if(!active)return
   const next=Math.min(3,Math.max(1,Math.floor((s+230)/460)+1))
   const weight=T.MathUtils.smoothstep(s,next*460-38,next*460+31)
   const colors=[scene.fog.color,hemi.color,hemi.groundColor,sun.color,rim.color,sconces[0].color,sconces[1].color]
   for(let i=0;i<colors.length;i++)colors[i].lerpColors(palettes[next-1][i],palettes[next][i],weight)
   const red=T.MathUtils.smoothstep(s,1343,1390)
   scene.fog.density=.0145+.0018*Math.sin(s*.036)-.0024*red
   hemi.intensity=1.13
   sun.intensity=2.31
   rim.intensity=1.46
   sun.position.copy(sun.target.position).add(key)
   for(let i=0;i<2;i++){
     const lamp=sconces[i],n=Math.floor((s+36)/92+.5*i),u=(s+36)/92+.5*i-n
     const a=2*Math.min(u,1-u)
     lamp.position.set(i?11.6:-12.8,i?7.3:2.8,-((n-.5*i)*92+21))
     const pulse=.79+.21*Math.sin(time*3.6+i*2.8)
     lamp.intensity=(i?347:660)*T.MathUtils.smoothstep(a,0,.37)*(reduced?1:pulse)
   }
 }
}
