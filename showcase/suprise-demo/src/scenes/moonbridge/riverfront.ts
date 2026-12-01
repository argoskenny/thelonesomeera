import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { buildCity, riverAsset } from './river-city';
import type { Obstacle } from '../../shared/types';

function addNightSky(scene: T.Scene) {
  const map = new T.TextureLoader().load(riverAsset('moonbridge/river-sky.webp'));
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = T.RepeatWrapping;
  const sky = new T.Mesh(new T.SphereGeometry(1,44,24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { skyMap: {value:map} },
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader: `
      uniform sampler2D skyMap;
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        float u=atan(dir.x,-dir.z)/6.28318530718+.5;
        float v=1.-(1.57079632679-asin(clamp(dir.y,-1.,1.)))/2.07345115137;
        gl_FragColor=vec4(texture2D(skyMap,vec2(u,v)).rgb,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.name='河上低雲與城市天光';
  sky.renderOrder=-9999;
  sky.frustumCulled=false;
  scene.add(sky);
}

function buildWater(scene: T.Scene) {
  const small = window.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const shader = {
    name: 'Rippling river reflection',
    uniforms: {
      tDiffuse:{value:null}, color:{value:null}, textureMatrix:{value:null},
      waterNormal:{value:null}, time:{value:0}
    },
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 reflected;
      varying vec3 world;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz;
        reflected=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform sampler2D waterNormal;
      uniform float time;
      varying vec4 reflected;
      varying vec3 world;
      void main() {
        vec2 p=world.xz;
        vec2 a=texture2D(waterNormal,p*vec2(.043,.112)+time*vec2(-.010,.005)).rg*2.-1.;
        vec2 b=texture2D(waterNormal,vec2(p.y*.187,p.x*.076)+time*vec2(.014,-.009)).rg*2.-1.;
        vec2 c=texture2D(waterNormal,p*vec2(.33,.64)+time*vec2(-.021,.015)).rg*2.-1.;
        vec2 slopes=a*.62+b.yx*.26+c*.12;
        vec3 normal=normalize(vec3(slopes.x*.18,1.,slopes.y*.18));
        vec3 eye=cameraPosition-world;
        float distanceToEye=length(eye);
        float facing=max(dot(normal,normalize(eye)),0.);
        float fresnel=.085+.84*pow(1.-facing,3.);
        vec2 uv=reflected.xy/reflected.w;
        vec3 viewSlope=mat3(viewMatrix)*vec3(slopes.x,0.,slopes.y);
        vec2 distortion=vec2(viewSlope.x*.011, slopes.y*.030+viewSlope.z*.017);
        distortion*=mix(1.35,.46,smoothstep(15.,130.,distanceToEye));
        uv=clamp(uv+distortion,vec2(.002),vec2(.998));
        vec3 lights=texture2D(tDiffuse,uv).rgb*.64;
        vec2 d=distortion*.16+vec2(.0006,.00065);
        lights+=texture2D(tDiffuse,clamp(uv+d,.002,.998)).rgb*.21;
        lights+=texture2D(tDiffuse,clamp(uv-d,.002,.998)).rgb*.15;
        vec3 water=vec3(.0018,.0058,.0073)*(.70+.33*normal.y+.20*slopes.y);
        gl_FragColor=vec4(mix(water,lights,fresnel),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  };
  const water = new Reflector(new T.PlaneGeometry(1100,262),{
    shader, textureWidth:small ? 336:592, textureHeight:small ? 336:440,
    multisample:0,clipBias:.0002
  });
  const normals = new T.TextureLoader().load(riverAsset('shared/water-normal.jpg'));
  normals.wrapS=normals.wrapT=T.RepeatWrapping;
  normals.anisotropy=4;
  const material=water.material as T.ShaderMaterial;
  material.uniforms.waterNormal.value=normals;
  water.rotation.x=-Math.PI/2;
  water.position.set(0,-5.20,-43);
  water.name='帶即時橋影與風紋的河面';
  // The matrix and reflected image stay paired between updates. The wave normals
  // keep running at display rate while the distant reflection is refreshed.
  const reflect=water.onBeforeRender.bind(water);
  let lastUpdate=-Infinity;
  const lastPosition = new T.Vector3(Infinity,Infinity,Infinity);
  const lastHeading = new T.Quaternion();
  water.onBeforeRender=(renderer,world,camera,geometry,mat,group)=>{
    const now=performance.now();
    const moving=lastPosition.distanceToSquared(camera.position)>.001 || lastHeading.angleTo(camera.quaternion)>.002;
    if(now-lastUpdate<(moving ? (small ? 64:43):200))return;
    reflect(renderer,world,camera,geometry,mat,group);
    lastPosition.copy(camera.position);
    lastHeading.copy(camera.quaternion);
    lastUpdate=now;
  };
  scene.add(water);
  return (dt: number)=>{material.uniforms.time.value+=dt;};
}

export function buildRiverfront(scene: T.Scene, obstacles: Obstacle[]): (dt: number) => void {
  addNightSky(scene);
  buildCity(scene, obstacles);
  return buildWater(scene);
}
