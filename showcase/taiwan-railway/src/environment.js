import * as T from 'three'
import { daylight, imageLighting, morning, evening } from './daylight.js'
import { breakers, waterGrid } from './surf.js'
import { Water } from 'three/addons/objects/Water.js'
import { useSharedMaterials } from '../../_shared/materials.mjs'
import { point, random } from './route.js'
import { loadTexture, terrainChunk, terrainMaterial } from './terrain.js'
import { rocks } from './talus.js'
import { plantWeather } from './plant-motion.js'
import { plantMaterials, vegetation } from './flora.js'

const vec=(x,y,z)=>new T.Vector3(x,y,z)

// Separate the three construction points along the route. At line speed
// we have several seconds between them and a buffer on both sides for
// chase cameras, curved track and reversing.
const span=160
export function landscapeWindow(s,quality){
  const band=distance=>[Math.floor((s-distance)/span),Math.floor((s+distance)/span)]
  return {
    ridge:band([1360,1840,2160][quality]),
    forest:band([448,608,768][quality]),
    bank:band([202,274,300][quality])
  }
}

function createLandscape(scene,plants) {
  const relief=terrainMaterial(plants.forestPhoto)
  const sections=new Map()
  const frustum=new T.Frustum(), projection=new T.Matrix4()
  let previous='', active=[]
  return (s,quality,camera)=>{
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)
    const {ridge,forest,bank}=landscapeWindow(s,quality)
    const signature=quality+'|'+ridge+'|'+forest+'|'+bank
    if(previous!==signature){
      previous=signature
      const desired=new Set()
      const stand=plants.forQuality(quality)
      active=[]
      for(let i=ridge[0];i<=ridge[1];i++){
        const a=i*span,b=a+span
        function ensure(key,make) {
          desired.add(key)
          if(!sections.has(key)) {
            const obj=make()
            scene.add(obj)
            sections.set(key,obj)
          }
          const group=sections.get(key)
          if(group.userData.select)active.push(group.userData.select)
          return group
        }
        const land=ensure('ridge'+i,()=>terrainChunk(a,b,relief))
        const budget=quality===0?'low/':'full/'
        if(i>=forest[0]&&i<=forest[1])
          ensure('forest/'+budget+i,()=>vegetation(a,b,stand,false,land.userData.land,quality))
        if(i>=bank[0]&&i<=bank[1])
          ensure('bank/'+budget+i,()=>vegetation(a,b,stand,true,null,quality))
      }
      for(const [key,obj] of sections)if(!desired.has(key)){
        obj.removeFromParent()
        obj.traverse(c=>c.isInstancedMesh?c.dispose():c.geometry?.dispose())
        sections.delete(key)
      }
    }
    for(const select of active)select(camera.position,quality,frustum,camera.quaternion,camera.fov)
  }
}

function sea(scene,clock,rockReach) {
  const ocean = new Water(waterGrid(), {
    textureWidth: 512, textureHeight: 512,
    waterNormals: loadTexture('water-normal.jpg', true), fog: true
  })
  ocean.rotation.x = -Math.PI / 2
  ocean.receiveShadow = true
  const update = breakers(ocean, scene, rockReach)
  const reflect = ocean.onBeforeRender
  const lastEye = new T.Vector3(), lastRotation = new T.Quaternion()
  let frames = 0, every = 1, lastWeather = -1
  ocean.onBeforeRender = function(renderer, scene, camera) {
    if (camera.userData.reflection) return
    if (frames-- > 0 && camera.position.distanceToSquared(lastEye) < 16 &&
        Math.abs(lastRotation.dot(camera.quaternion)) > .998) return
    frames = every - 1
    lastEye.copy(camera.position)
    lastRotation.copy(camera.quaternion)
    reflect.call(this,renderer,scene,camera)
  }
  scene.add(ocean)
  return (s,weather,quality,inside) => {
    every = [6,3,1][quality]
    if (lastWeather !== weather) frames = 0
    lastWeather = weather
    ocean.visible = inside < .9
    update(s, quality, ocean.visible)
    if (!ocean.visible) return
    const p = point(s)
    ocean.position.set(Math.round(p.x/10)*10,0,Math.round(p.z/10)*10)
    const u = ocean.material.uniforms
    u.time.value = clock.value
    u.cloudCover.value = [0,.67,1,.085][weather]
    u.evening.value = Number(weather===3)
    u.waterColor.value.set([0x125867,0x265268,0x213f4c,0x244150][weather])
    u.sunDirection.value.copy(weather===3 ? evening : morning)
    u.sunColor.value.set([0xfff2dc,0xc5ced7,0x626c76,0xffb267][weather])
  }
}
function mist(scene,clock) {
  const rand=random(42866)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{clock,alpha:{value:.45},tint:{value:new T.Color()}},
    vertexShader:`
      varying vec2 vUv;
      varying float dist;
      void main() {
        vUv=uv;
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);
        dist=length(mv.xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float clock,alpha;
      uniform vec3 tint;
      varying vec2 vUv;
      varying float dist;
      float hash(vec2 p){return fract(sin(dot(p,vec2(37.24,45.83)))*21541.6);}
      float noise(vec2 p) {
        vec2 k=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
      }
      void main(){
        vec2 q=vUv*vec2(8.,3.)+clock*vec2(.012,.008);
        float v=noise(q)*.55+noise(q*2.6)*.29+noise(q*6.8)*.16;
        float fade=1.-smoothstep(.05,.5,length(vUv-.5));
        gl_FragColor=vec4(tint,alpha*fade*smoothstep(.2,.69,v)*(1.-smoothstep(1250.,2250.,dist)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const wisp=new T.InstancedMesh(new T.PlaneGeometry(),mat,135)
  const pose=new T.Object3D()
  for(let i=0;i<135;i++) {
    const s=rand()*11000-1200
    pose.position.copy(point(s,-80-rand()*610,43+165*rand()))
    pose.rotation.y=.32+rand()*1.4
    pose.scale.set(360+rand()*670,46+rand()*112,1)
    pose.updateMatrix()
    wisp.setMatrixAt(i,pose.matrix)
  }
  scene.add(wisp)
  return (weather,color)=>{
    mat.uniforms.alpha.value=[.46,.62,.8,.4][weather]
    mat.uniforms.tint.value.copy(color)
  }
}
function sky(scene,clock) {
  const uniforms={map:{value:loadTexture('sky.jpg')},clock,cloud:{value:0},sunset:{value:0},sun:{value:vec(1,.7,-.6)}}
  const sphere=new T.Mesh(new T.SphereGeometry(3340,50,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`
      varying vec3 dir;
      void main() {
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D map;
      uniform vec3 sun;
      uniform float clock,cloud,sunset;
      varying vec3 dir;
      void main() {
        vec3 d=normalize(dir);
        float height=max(.0,d.y);
        vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5+clock*.00042,asin(height)*.31831+.45);
        vec3 c=texture2D(map,uv).rgb;
        float skyLum=dot(c,vec3(.21,.72,.07));
        float clear=1.-smoothstep(.28,.82,skyLum);
        c=mix(c,c*vec3(.42,.72,1.05),clear*.94);
        c=mix(vec3(.57,.78,.96),c,smoothstep(-.022,.17,height));
        float u=clamp(dot(sun,d),0.,1.);
        vec3 evening=mix(vec3(1.5,.387,.128),vec3(.154,.202,.49),smoothstep(.0,.49,height));
        c=mix(c,c*evening*1.25+evening*.18,sunset);
        c=mix(c,vec3(.69,.73,.79)*(.25+.6*dot(c,vec3(.34,.5,.16))),cloud);
        c+=mix(vec3(1.5,1.29,.85),vec3(2.5,1.3,.44),sunset)
          *(pow(u,30.)*.21+pow(u,330.)*.72+pow(u,2500.)*1.7+smoothstep(.99973,.99988,u)*9.)*(1.-cloud);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sphere.renderOrder=-100
  scene.add(sphere)
  return (camera,sun,weather)=>{
    sphere.position.copy(camera.position)
    uniforms.sun.value.copy(sun)
    uniforms.sunset.value=Number(weather===3)
    uniforms.cloud.value=[0,.85,1,0][weather]
  }
}

export function createEnvironment(scene,renderer) {
  useSharedMaterials(T.DefaultLoadingManager)
  const hdr=imageLighting(scene,renderer)
  scene.fog=new T.FogExp2(0xb6cedc,.00076)
  const lightRig=daylight(scene,renderer)
  const head=new T.SpotLight(0xfff3cc,0,76,.39,.62,1.45)
  scene.add(head,head.target)
  const clock={value:0}
  const wind=plantWeather(), plants=plantMaterials(wind)
  const land=createLandscape(scene,plants), talus=rocks(scene)
  const ocean=sea(scene,clock,talus.reach), clouds=mist(scene,clock),dome=sky(scene,clock)
  return {wind,plants,hdr:Promise.all([hdr,talus.ready]), update(s,t,camera,inside,weather,quality,headlights,mode,portal) {
    const light=lightRig(s,weather,quality,inside,mode,portal)
    clock.value=t
    wind.eye.value.set(camera.position.x,camera.position.z,[.58,.81,1][quality])
    land(s,quality,camera)
    talus.update(s,quality)
    ocean(s,weather,quality,inside)
    const fog=scene.fog
    fog.color.set([0xb2d5ec,0xc6d4dd,0x91a9b4,0xe1a189][weather])
    fog.density=[.00081,.00118,.00224,.00095][weather]*(quality===0?1.35:1)
    clouds(weather,fog.color)
    dome(camera,light,weather)
    head.position.copy(point(s+.3,0,1.9))
    head.target.position.copy(point(s+23,0,.6))
    head.intensity=headlights? (inside*400+ (weather===0?14:92)) : 0
    return light
  }}
}
