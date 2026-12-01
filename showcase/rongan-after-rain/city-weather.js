import * as THREE from 'three';
import {localAt} from './city-layout.js';
import {addRoad} from './city-road.js';

function skyDome(scene){
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`
      varying vec3 dir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 d=normalize(dir);float y=max(.001,d.y);
        vec3 col=mix(vec3(.016,.021,.031),vec3(.0017,.0041,.012),pow(y,.47));
        vec2 uv=d.xz/(y+.17);
        float n=noise2(uv*1.4)*.53+noise2(uv*3.6+23.)*.28+noise2(uv*9.)*.13+noise2(uv*21.)*.06;
        col+=vec3(.011,.012,.018)*smoothstep(.32,.71,n);
        vec3 moon=normalize(vec3(.65,.38,-.71));float md=length(d-moon);
        col+=vec3(.52,.54,.55)*exp(-md*29.)*.23+vec3(1.5,1.41,1.16)*(1.-smoothstep(.010,.012,md))*(1.-smoothstep(.55,.79,n)*.8);
        vec2 starUV=d.xz/(y+.42)*320.;float star=step(.998,hash(floor(starUV)))*(1.-smoothstep(.04,.31,length(fract(starUV)-.5)));
        col+=vec3(.34,.37,.45)*star*smoothstep(.11,.48,y)*(1.-smoothstep(.38,.7,n));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),mat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
}

function environment(){
  const faces=Array.from({length:6},(_,i)=>{
    const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d');
    const g=ctx.createLinearGradient(0,0,0,96);
    g.addColorStop(0,'#283449');g.addColorStop(.48,'#41413e');g.addColorStop(.79,'#76654c');g.addColorStop(1,'#252b29');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
    if(i!==2 && i!==3){
      for(let k=0;k<7;k++){const x=(k*29+i*21)%96;ctx.fillStyle=k%3?'#d6bd88':'#aecccd';ctx.fillRect(x,51+k%4*2,5+k%5,2);}
      ctx.fillStyle='#181c20';ctx.fillRect(0,74,96,11);
    }
    return c;
  });
  const t=new THREE.CubeTexture(faces);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
}

export function marketWeather(scene,city,assets){
  scene.background=new THREE.Color(0x192337);
  scene.fog=new THREE.FogExp2(0x292f38,.0078);
  scene.environment=environment();scene.environmentIntensity=.57;
  scene.add(new THREE.HemisphereLight(0xa9c5ef,0x947963,.42));
  const moon=new THREE.DirectionalLight(0xccdaed,.42);moon.position.set(-35,70,-25);scene.add(moon);
  skyDome(scene);
  const lights=[];
  for(let i=0;i<3;i++){const light=new THREE.PointLight(0xffd2a0,21,12,2);lights.push(light);scene.add(light);}
  const sites=city.stalls.map(s=>({...localAt(s,0,.9),height:2.55,c:s.id%9===4?0xc5e6e9:0xffce93})).concat(city.vending.map(s=>({...localAt(s,0,.8),height:1.8,c:0xb4e2d8})));
  const road=addRoad(scene,city,assets);
  let prevX=1e5,prevZ=1e5;
  return {
    update(_dt,camera){
      const pos=camera.position;
      if(Math.hypot(pos.x-prevX,pos.z-prevZ)>.9){
        prevX=pos.x;prevZ=pos.z;
        const near=sites.map(s=>[s,(s.x-pos.x)**2+(s.z-pos.z)**2]).sort((a,b)=>a[1]-b[1]).slice(0,3);
        lights.forEach((l,i)=>{const s=near[i][0];l.position.set(s.x,s.height,s.z);l.color.setHex(s.c);});
      }
    },
    setQuality:road.setQuality,
  };
}
