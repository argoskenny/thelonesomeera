import * as T from 'three'
import { paint, rng } from './bank-geometry.js'

// Filter highlights before downsampling and use a separable blur. The two
// small buffers are allocated only when the neon course is selected.
function highlights(source) {
  const options = { type: source.texture.type, depthBuffer: false }
  const horizontal = new T.WebGLRenderTarget(1, 1, options)
  const vertical = new T.WebGLRenderTarget(1, 1, options)
  const uniforms = { image: { value: null }, dir: { value: new T.Vector2() } }
  const material = new T.ShaderMaterial({
    uniforms, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D image;
      uniform vec2 dir;
      void main(){
        vec3 sum=vec3(0.);
        for(int i=-5;i<=5;i++){
          float x=float(i);
          vec2 uv=v+dir*x;
          vec3 c=texture2D(image,uv).rgb;
          if(dir.x>0.){
            vec2 o=vec2(0.,dir.x*.44);
            c=(c+texture2D(image,uv+o).rgb+texture2D(image,uv-o).rgb)/3.;
            c=min(c,vec3(9.))*smoothstep(.25,1.3,max(c.r,max(c.g,c.b)));
          }
          sum+=c*exp(-x*x*.095);
        }
        gl_FragColor=vec4(sum*.176,1.);
      }`
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  return {
    texture: vertical.texture,
    render(renderer, lens, size) {
      const w = Math.ceil(size.x / 4), h = Math.ceil(size.y / 4)
      horizontal.setSize(w, h)
      vertical.setSize(w, h)
      uniforms.image.value = source.texture
      uniforms.dir.value.set(1 / w, 0)
      renderer.setRenderTarget(horizontal)
      renderer.render(quad, lens)
      uniforms.image.value = horizontal.texture
      uniforms.dir.value.set(0, 1 / h)
      renderer.setRenderTarget(vertical)
      renderer.render(quad, lens)
    },
    dispose() {
      horizontal.dispose()
      vertical.dispose()
      quad.geometry.dispose()
      material.dispose()
    }
  }
}

// One linear HDR pass for contact shade, sun shafts, shock refraction, and
// speed-dependent shutter blur. Don't smear the rider or distant horizon.
export function composite(renderer, camera, night, lite = false) {
  const screen = new T.Scene()
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: lite ? null : new T.DepthTexture(1, 1), type: renderer.extensions.has('EXT_color_buffer_float') ?
      T.HalfFloatType : T.UnsignedByteType
  })
  const bloom = night && !lite ? highlights(target) : null
  const sun = new T.Vector3(), forward = new T.Vector3()
  const shader = new T.ShaderMaterial({
    depthTest: false, depthWrite: false,
    defines: lite ? { LITE: 1 } : {},
    uniforms: {
      glow: { value: bloom?.texture },
      farRatio: { value: 1 - camera.near / camera.far },
      image: { value: target.texture }, zMap: { value: target.depthTexture },
      pixel: { value: new T.Vector2() }, light: { value: new T.Vector3() },
      speed: { value: 0 }, jet: { value: 0 }, pulse: { value: 0 }, hit: { value: 0 }
    },
    vertexShader: `
      varying vec2 v;
      void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D image, zMap, glow;
      uniform vec2 pixel;
      uniform vec3 light;
      uniform float speed,jet,pulse,hit,farRatio;
      float depth(vec2 uv) {return .07 / max(1. - texture2D(zMap,uv).r * farRatio, .00001);}
      // Sample along steep silhouettes to soften wire fences and spokes.
      // Leave low-contrast stone, foliage and fabric texture sharp.
      float lightness(vec3 c){ return dot(c, vec3(.25,.65,.1)); }
      vec3 soften(vec2 uv, vec3 center) {
        vec2 stepUV=pixel*.62;
        vec3 lt=texture2D(image,uv+stepUV*vec2(-1.,1.)).rgb;
        vec3 rt=texture2D(image,uv+stepUV).rgb;
        vec3 lb=texture2D(image,uv-stepUV).rgb;
        vec3 rb=texture2D(image,uv+stepUV*vec2(1.,-1.)).rgb;
        vec2 axis=vec2(lightness(lt+rt-lb-rb),lightness(lt+lb-rt-rb));
        float strength=length(axis);
        if (strength<.08+.25*lightness(center)) return center;
        vec2 slope=axis*vec2(-1.,-1.)/strength*pixel*.57;
        vec3 along=(texture2D(image,uv-slope).rgb+texture2D(image,uv+slope).rgb)*.5;
        return mix(center, along*.73+(lt+rt+lb+rb)*.0675,.62);
      }
      void main(){
        vec2 delta=v-vec2(.5,.53);
        float radial=length(delta);
        float edge=smoothstep(.21,.71,radial);
        float wave=exp(-abs(radial-pulse)*95.)*step(.001,pulse);
        vec2 uv=v+delta*(.052*wave+.015*jet*edge);
        vec3 col=texture2D(image,uv).rgb;
        #ifndef LITE
        float z=depth(uv);
        float blur=edge*(.032*speed+.094*jet)*(1.-smoothstep(18.,100.,z));
        if(blur>.002){
          for(int i=1;i<=4;i++) col+=texture2D(image,uv-delta*blur*float(i)*.25).rgb;
          col*=.2;
        }else col=soften(uv,col);
        if(z<38.){
          float ao=0.;
          for(int i=0;i<6;i++){
            float a=float(i)*2.4;
            vec2 off=vec2(cos(a),sin(a))*pixel*(3.+float(i));
            float gap=z-depth(uv+off);
            ao+=smoothstep(.018,.12,gap)*(1.-smoothstep(.16,.93,gap));
          }
          col*=1.-.072*ao;
        }
        if(light.z>0.){
          float shaft=0.;
          vec2 sun=light.xy-uv;
          for(int i=1;i<=6;i++){
            vec2 sampleUv=uv+sun*float(i)*.04;
            shaft+=smoothstep(150.,600.,depth(sampleUv));
          }
          col+=vec3(1.,.81,.57)*(.014*shaft+.013)/(dot(sun,sun)*5.+.25);
        }
        ${night ? 'col+=texture2D(glow,uv).rgb*.52;' : ''}
        #endif
        col+=vec3(.035,.32,.74)*(wave*.72+jet*edge*.55);
        col+=vec3(1.,.09,.01)*hit*edge;
        col*=1.-edge*.26;
        col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.11);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  let jet = false, burst = -1
  const render = (scene, r, smallMotion) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    const u = shader.uniforms
    u.pixel.value.set(1 / size.x, 1 / size.y)
    camera.updateMatrixWorld()
    camera.getWorldDirection(forward)
    sun.set(55, 62, -38).normalize()
    const dot = sun.dot(forward)
    sun.add(camera.position).project(camera)
    u.light.value.set(.5 + sun.x * .5, .5 + sun.y * .5, night ? -1 : dot - .37)
    if (r.boost > .41 && !jet) burst = r.time
    jet = r.boost > .41
    u.jet.value = smallMotion ? .1 * r.boost : r.boost
    u.speed.value = smallMotion ? 0 : Math.min(1.8, r.speed / 111)
    u.pulse.value = !smallMotion && r.time - burst < .46 ? 1.9 * (r.time - burst) : 0
    u.hit.value = r.flash
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    bloom?.render(renderer, lens, size)
    renderer.setRenderTarget(null)
    renderer.render(screen, lens)
  }
  render.dispose = () => {
    target.dispose()
    bloom?.dispose()
    screen.children[0].geometry.dispose()
    shader.dispose()
  }
  return render
}

export function contactShadow() {
  const shadow = paint(128, 128, g => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, '#110910da')
    grad.addColorStop(.35, '#230d1688')
    grad.addColorStop(1, '#25041400')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  })
  return new T.Mesh(new T.PlaneGeometry(1, 3).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }))
}

// A pair of banks along the runout fires once. The streamers stay in
// road space so the orbit can look back through them as they fall.
function streamers(scene) {
  const rand = rng(618), count = 350, piece = new T.Object3D()
  const paper = new T.InstancedMesh(new T.PlaneGeometry(.034, .105),
    new T.MeshBasicMaterial({ side: T.DoubleSide }), count)
  paper.frustumCulled = false
  paper.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const colors = [0xffb22e, 0xffefad, 0xffffff, 0x4eefff, 0xff6358].map(c => new T.Color(c).multiplyScalar(1.7))
  const strips = Array.from({ length: count }, (_, i) => ({
    side: i % 2 ? 1 : -1, launch: rand() * 2.6, offset: rand() * 9 - 4.5,
    speed: 3 + rand() * 5, rise: 5 + rand() * 4, phase: rand() * 6.28,
    color: colors[i % colors.length]
  }))
  scene.add(paper)
  return (r, pose, reduced) => {
    paper.visible = !reduced && r.rollTime > 0 && r.rollTime < 5
    if (!paper.visible) return
    paper.position.copy(pose.p)
    paper.quaternion.copy(pose.q)
    paper.count = 0
    for (const s of strips) {
      const t = r.rollTime - s.launch
      if (t <= 0) continue
      const drift = 1 - Math.exp(-t * 1.9)
      const y = .36 + s.rise * drift * .78 - t * 3
      if (y < 0) continue
      piece.position.set(s.side * (4.25 - s.speed * drift * .78) + .18 * Math.sin(t * 7 + s.phase),
        y, r.streamerOffset - r.cruise * s.launch + s.offset)
      piece.rotation.set(t * s.speed, s.phase + t * 4, s.phase + t * s.rise)
      piece.updateMatrix()
      paper.setMatrixAt(paper.count, piece.matrix)
      paper.setColorAt(paper.count++, s.color)
    }
    paper.instanceMatrix.needsUpdate = true
    if (paper.instanceColor) paper.instanceColor.needsUpdate = true
  }
}

export function effects(scene, rider, camera) {
  const rand = rng(213)
  const celebrate = streamers(scene)
  const shade = contactShadow()
  scene.add(shade)
  const glow = paint(128, 512, g => {
    const grad = g.createLinearGradient(0, 0, 128, 0)
    for (const [n, c] of [[0, '#003cff00'], [.31, '#005eff73'], [.45, '#00dbffdb'], [.5, '#fff'], [.55, '#00dbffdb'], [.69, '#005eff73'], [1, '#003cff00']]) grad.addColorStop(n, c)
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 512)
    const tip = g.createLinearGradient(0, 0, 0, 58)
    tip.addColorStop(0, '#0000')
    tip.addColorStop(1, '#000')
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = tip
    g.fillRect(0, 0, 128, 512)
  })
  const trail = new T.Group()
  const tailMat = new T.MeshBasicMaterial({ map: glow, transparent: true, side: T.DoubleSide,
    depthWrite: false, blending: T.AdditiveBlending, color: new T.Color(2, 3, 5) })
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const strip = new T.PlaneGeometry(i ? .18 : .66, 5).rotateX(-Math.PI * .5).translate(0, 0, 2.5)
      strip.rotateZ(i === 2 ? .83 : -.42)
      const tail = new T.Mesh(strip, tailMat)
      tail.position.set(side * (.064 + .018 * i), .45 + i * .055, .592)
      tail.rotation.y = side * (.23 + i * .087)
      tail.rotation.x = .058 + i * .023
      trail.add(tail)
    }
  }
  rider.children[0].add(trail)
  const streaks = new T.BufferGeometry()
  const pts = new T.BufferAttribute(new Float32Array(6 * 146), 3)
  streaks.setAttribute('position', pts)
  const speedLines = new T.LineSegments(streaks, new T.LineBasicMaterial({
    color: 0xb5efff, transparent: true, blending: T.AdditiveBlending, depthWrite: false
  }))
  speedLines.frustumCulled = false
  camera.add(speedLines)
  scene.add(camera)
  const scatter = new T.BufferAttribute(new Float32Array(3 * 65), 3)
  const dust = new T.Points(new T.BufferGeometry().setAttribute('position', scatter),
    new T.PointsMaterial({ size: .057, color: 0xffddaf, transparent: true, depthWrite: false }))
  dust.frustumCulled = false
  rider.add(dust)
  const particles = Array.from({ length: 146 }, () => ({
    radius: 2 + rand() * 6, angle: rand() * Math.PI * 2, start: rand(), rate: 1 + rand()
  }))
  return (r, pose, smallMotion) => {
    celebrate(r, pose, smallMotion)
    shade.position.copy(pose.p).addScaledVector(pose.right, r.x).addScaledVector(pose.up, .045)
    shade.quaternion.copy(pose.q)
    shade.material.opacity = .78 / (1 + r.air)
    trail.visible = r.boost > .04
    tailMat.opacity = r.boost * .95
    speedLines.visible = !smallMotion && r.speed > 66
    speedLines.material.opacity = Math.min(.54, .069 + r.boost * .36)
    dust.visible = !smallMotion && !r.air && (r.recoil > 0 || r.flash > 0)
    for (let i = 0; i < particles.length; i++) {
      const { radius, angle, start, rate } = particles[i]
      const t = (r.time * rate * 1.5 + start) % 1
      const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius
      const z = -20 + t * 20
      pts.setXYZ(2 * i, x, y, z)
      pts.setXYZ(2 * i + 1, x, y, z + .2 + 1.78 * r.boost)
      if (i < scatter.count) scatter.setXYZ(i, x * t * .28, t * rate * .37, .5 + 4 * t)
    }
    pts.needsUpdate = scatter.needsUpdate = true
  }
}
