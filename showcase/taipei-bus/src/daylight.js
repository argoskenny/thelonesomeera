import * as T from 'three'

// The same radiance map drives the visible sky, reflected sky and diffuse
// convolution. Measure the brightest solar texels in the source panorama
// instead of placing a second, unrelated sun behind the buildings.
function solarDirection(hdr) {
  const {width,height,data}=hdr.image
  const read=hdr.type===T.HalfFloatType?T.DataUtils.fromHalfFloat:x=>x
  const sun=new T.Vector3(), p=new T.Vector3()
  for(let y=0;y<height/2;y++) {
    const latitude=(.5-(y+.5)/height)*Math.PI
    for(let x=0;x<width;x++) {
      const intensity=read(data[4*(y*width+x)])
      if(intensity<100) continue
      const azimuth=((x+.5)/width-.5)*2*Math.PI
      p.set(Math.cos(latitude)*Math.cos(azimuth),Math.sin(latitude),Math.cos(latitude)*Math.sin(azimuth))
      sun.addScaledVector(p,intensity)
    }
  }
  return sun.normalize()
}

export function createDaylight(renderer,scene,hdr) {
  const direction=solarDirection(hdr)
  const skyFromWorld=new T.Matrix3()
  const sunDir=new T.Vector3()
  const rotate=new T.Matrix4(), angles=new T.Euler()
  hdr.mapping=T.EquirectangularReflectionMapping
  hdr.wrapS=T.RepeatWrapping
  const pmrem=new T.PMREMGenerator(renderer)
  scene.environment=pmrem.fromEquirectangular(hdr).texture
  pmrem.dispose()
  scene.environmentIntensity=.355
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{panorama:{value:hdr},skyFromWorld:{value:skyFromWorld},sunDir:{value:sunDir}},
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      #include <common>
      varying vec3 dir;
      uniform sampler2D panorama;
      uniform mat3 skyFromWorld;
      uniform vec3 sunDir;
      void main(){
        vec3 d=normalize(dir);
        vec3 lookup=skyFromWorld*d;
        vec3 sky=texture2D(panorama,equirectUv(lookup)).rgb;
        float angle=max(0.,dot(sunDir,d));
        float horizon=1.-smoothstep(.008,.28,d.y);
        float aureole=pow(angle,29.);
        vec3 mist=mix(vec3(.258,.365,.51),vec3(1.26,.474,.099),pow(angle,4.));
        vec3 radiance=sky*mix(vec3(.51,.67,.91),vec3(.94,.636,.37),pow(angle,4.));
        radiance=mix(radiance,mist,horizon*(.91-.55*aureole));
        radiance+=vec3(1.,.395,.089)*(aureole*.38+pow(angle,650.)*1.27);
        gl_FragColor=vec4(min(radiance,vec3(70.,43.,18.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  sky.material.userData.sky=true
  sky.frustumCulled=false
  sky.renderOrder=20
  scene.add(sky)
  return title=>{
    scene.environmentRotation.set(-.068,title?.714:2.19,0)
    const e=scene.environmentRotation
    skyFromWorld.setFromMatrix4(rotate.makeRotationFromEuler(angles.set(-e.x,-e.y,-e.z)))
    sunDir.copy(direction).applyMatrix3(skyFromWorld.transpose())
    skyFromWorld.transpose()
    return sunDir
  }
}
