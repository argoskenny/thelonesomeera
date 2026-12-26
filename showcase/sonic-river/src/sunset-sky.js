import * as T from 'three'
import { vec, rng } from './bank-geometry.js'

// HDR irradiance for surfaces facing the sky, the low sun and the earth.
export function duskReflections() {
  const w = 256, h = 128, pixels = new Uint16Array(w * h * 4)
  const sun = vec(.43, .14, -1).normalize()
  const ray = vec()
  for (let y = 0; y < h; y++) {
    const lat = Math.PI * (y / h - .5)
    for (let x = 0; x < w; x++) {
      const lng = (x / w - .5) * 2 * Math.PI
      ray.set(Math.cos(lng) * Math.cos(lat), Math.sin(lat), Math.sin(lng) * Math.cos(lat))
      const s = Math.max(0, ray.dot(sun))
      const warm = (ray.y < 0 ? .18 : .75) * Math.exp(-Math.abs(ray.y) * 5) + s ** 45 + 28 * s ** 2600
      const sky = ray.y < 0 ? .11 : .86
      const i = 4 * (x + w * y)
      pixels[i] = T.DataUtils.toHalfFloat(warm + sky * .28)
      pixels[i + 1] = T.DataUtils.toHalfFloat(warm * .51 + sky * .5)
      pixels[i + 2] = T.DataUtils.toHalfFloat(warm * .24 + sky)
      pixels[i + 3] = T.DataUtils.toHalfFloat(1)
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}

// Slice a band of sunlit vapour around the climb. Its particles stay in
// world space, so gaps open up and sweeps of mist pass the player at speed.
export function cloudBank(scene, course) {
  const { start, ignition } = course.sections.find(s => s.kind === 'ascent')
  const layer = new T.Group(), rand = rng(9531)
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `
      varying vec3 point;
      varying vec2 v;
      void main(){
        v=uv;
        point=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      varying vec2 v;
      float hash(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=point.xy*.033+point.z*.012;
        float w=noise(p)*.54+noise(p*2.)*.22+noise(p*4.)*.16+noise(p*8.)*.08;
        float d=distance(point,cameraPosition);
        float fall=smoothstep(7.,45.,d)*(1.-smoothstep(320.,650.,d));
        float density=smoothstep(.0,.61,.86-length(v-.5)*1.98+(w-.52)*1.23);
        vec3 color=mix(vec3(.36,.25,.44),vec3(1.9,1.07,.69),smoothstep(.06,1.,v.y*.76+.66*w));
        gl_FragColor=vec4(color,.71*density*fall);
      }`
  })
  const banks = new T.InstancedMesh(new T.PlaneGeometry(1,1), material, 85)
  const matrix = new T.Object3D()
  for (let i = 0; i < banks.count; i++) {
    const path = course.at(start + (ignition - start) * (.24 + rand()*.5))
    const side = i%2 ? -1 : 1
    const size = 68 + rand()*205
    matrix.position.copy(path.p).addScaledVector(path.up, rand()*135-68)
      .addScaledVector(path.right, side * (size*.4 + rand()*118))
    matrix.quaternion.copy(path.q)
    matrix.rotateZ((rand()-.5)*.53)
    matrix.scale.set(size, size*(.47+rand()*.29), 1)
    matrix.updateMatrix()
    banks.setMatrixAt(i,matrix.matrix)
  }
  layer.add(banks)
  scene.add(layer)
  return (_, r) => { layer.visible = r.d > start-640 && r.d < ignition+210 }
}

export async function createSky(scene, camera) {
  const load = new T.TextureLoader()
  const maps = ['earth-daymap', 'earth-clouds', 'earth-nightmap', 'moon']
  const [world, clouds, cities, moon] = await Promise.all(maps.map(async name => {
    const map = await load.loadAsync(import.meta.env.BASE_URL + name + '.webp')
    map.wrapS = T.RepeatWrapping
    if (name !== 'earth-clouds') map.colorSpace = T.SRGBColorSpace
    return { value: map }
  }))
  const uniforms = { world, clouds, cities, moon, time: { value: 0 }, orbit: { value: 0 },
    climb: { value: 0 }, flash: { value: 0 }, tilt: { value: 0 }, wide: { value: 1 } }
  const sky = new T.Mesh(new T.SphereGeometry(3400, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 direction;
      uniform sampler2D world, clouds, cities, moon;
      uniform float time, orbit, climb, flash, tilt, wide;
      float hash(vec2 p){
        vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        h+=dot(h,h.yzx+33.33);
        return fract((h.x+h.y)*h.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p){
        float v=0., w=.53;
        for(int i=0;i<6;i++){
          v+=noise(p)*w;
          w*=.5;
          p=mat2(1.65,1.27,-1.27,1.65)*p+17.;
        }
        return v;
      }
      vec3 dusk(vec3 ray){
        vec3 sun=normalize(vec3(.43,.14,-1.));
        float d=distance(ray,sun), y=max(ray.y,0.);
        vec3 sky=mix(vec3(.031,.112,.36),vec3(.6,.33,.54),exp(-y*3.8));
        sky=mix(sky,vec3(1.34,.45,.19),exp(-y*10.));
        sky+=vec3(1.,.35,.085)*exp(-d*4.5)*2.;
        vec2 p=ray.xz*vec2(1.7,2.65)/(y+.11)+vec2(time*.002,0.);
        float cloud=fbm(p+6.4);
        float wisps=fbm(p*vec2(1.8,4.3)+cloud*1.7);
        float mass=cloud*.79+wisps*.31;
        float edge=fbm(p+6.4+(sun.xz-ray.xz)*.13)-cloud;
        vec3 lit=mix(vec3(1.6,.57,.3),vec3(.33,.18,.34),smoothstep(.48,.71,mass+edge));
        lit+=vec3(1.,.6,.28)*exp(-d*3.)*(1.+max(-edge,0.)*18.);
        float haze=smoothstep(.015,.27,y);
        sky=mix(sky,lit,smoothstep(.45,.62,mass)*(.55+.42*haze));
        sky+=vec3(1.,.58,.17)*(.066/(.014+d*d)+19.*(1.-smoothstep(.028,.032,d)));
        sky=mix(vec3(.86,.39,.245),sky,smoothstep(-.055,.07,ray.y));
        return mix(sky,vec3(.028,.057,.186)+vec3(.73,.41,.46)*smoothstep(.05,.23,-ray.y),climb*.76);
      }
      vec3 stars(vec3 ray){
        vec2 uv=ray.xy/(1.28-ray.z);
        vec2 p=mat2(.81,.58,-.58,.81)*uv;
        float dust=fbm(p*vec2(7.,19.)+13.);
        float gas=fbm(p*12.+dust*2.);
        float band=exp(-abs(p.y+.065+(.52-gas)*.22)*10.);
        vec3 space=vec3(.0016,.003,.013)
          +mix(vec3(.03,.1,.43),vec3(.29,.05,.35),smoothstep(.25,.68,dust))*band*gas*gas*.85;
        for(int i=0;i<3;i++){
          vec2 cell=uv*(125.+float(i)*118.);
          float seed=hash(floor(cell));
          float bright=smoothstep(.991-float(i)*.013,1.,seed);
          float r=length(fract(cell)-.5);
          float k=exp(-r*r*110.)*(i==0?3.:1.);
          space+=mix(vec3(.55,.76,1.),vec3(1.,.77,.56),fract(seed*113.))*bright*k;
        }
        return space;
      }
      vec3 cosmos(vec3 ray){
        // Level the sky through the launch transition. Once in orbit both
        // bodies stay in world space, independent of the rider and camera.
        ray.yz=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*ray.yz;
        bool lunar=ray.z<0.;
        // Leave room for the limb on tall phone screens.
        vec3 axis=normalize(lunar ? vec3(mix(vec2(-.14,.22),vec2(-.32,.16),wide),-1.)
                                  : vec3(mix(vec2(-.12,.16),vec2(-.325,.075),wide),1.));
        float a=dot(ray,axis), radius=lunar ? mix(.165,.2,wide) : mix(.21,.32,wide);
        float delta=radius*radius+a*a-1.;
        if(a<0. || delta<0.){
          vec3 sky=stars(ray);
          if(lunar) return sky;
          return sky+vec3(.06,.42,1.)*exp(-abs(delta)*280.)*max(0.,a)*1.12;
        }
        vec3 n=normalize(ray*(a-sqrt(delta))-axis);
        vec3 face=-axis;
        vec3 right=normalize(cross(axis,vec3(0.,1.,0.)));
        vec3 north=cross(face,right);
        vec3 q=vec3(dot(n,right),dot(n,north),dot(n,face));
        vec3 light=normalize(vec3(.82,.67,.22));
        float day=dot(n,light);
        if(lunar){
          vec2 uv=vec2(.5+atan(q.x,q.z)*.159155,.5+asin(clamp(q.y,-1.,1.))*.31831);
          vec3 rock=texture2D(moon,uv).rgb;
          // Earthshine on the unlit maria and a sharp airless terminator.
          vec3 sunlit=vec3(1.6,1.52,1.4)*pow(max(day,0.),.65);
          return rock*(vec3(.058,.097,.19)+sunlit);
        }
        q.yz=mat2(.94,-.341,.341,.94)*q.yz;
        vec2 uv=vec2(.83+atan(q.x,q.z)*.159155+time*.00019,.5+asin(clamp(q.y,-1.,1.))*.31831);
        vec3 land=texture2D(world,uv).rgb;
        vec3 city=texture2D(cities,uv).rgb;
        float cloud=texture2D(clouds,uv+vec2(time*.000055,.0)).r;
        float sea=smoothstep(.003,.077,land.b-land.r);
        vec3 surface=land*vec3(.94,1.2,1.34)+vec3(0.,.018,.127)*sea;
        surface+=vec3(.56,.81,1.)*sea*pow(max(0.,dot(reflect(ray,n),light)),30.);
        surface=mix(surface,vec3(.84,.92,1.),smoothstep(.018,.91,cloud));
        vec3 globe=surface*(.07+1.48*max(0.,day)) + vec3(.003,.009,.029);
        globe+=city*(1.-smoothstep(-.2,.25,day))*vec3(2.4,1.67,.85);
        float rim=1.-max(0.,dot(-ray,n));
        globe+=vec3(.045,.3,1.)*pow(rim,2.6)*(.48+max(day,0.));
        globe+=vec3(.18,.68,1.)*exp(-delta*380.)*1.9;
        return globe;
      }
      void main(){
        vec3 ray=normalize(direction);
        vec3 color=orbit<1.?dusk(ray):vec3(0.);
        if(orbit>0.)color=mix(color,cosmos(ray),orbit);
        gl_FragColor=vec4(color+flash*vec3(.55,1.13,2.35),1.);
      }`
  }))
  sky.renderOrder = -100
  scene.add(sky)
  return (r, amount, rise, pulse, tilt) => {
    sky.position.copy(camera.position)
    uniforms.time.value = r.time
    uniforms.orbit.value = amount
    uniforms.climb.value = rise
    uniforms.flash.value = pulse
    uniforms.tilt.value = tilt
    uniforms.wide.value = T.MathUtils.smoothstep(camera.aspect, .46, .98)
  }
}
