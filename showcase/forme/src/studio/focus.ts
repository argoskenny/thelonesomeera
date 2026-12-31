import {
  DepthTexture,
  FramebufferTexture,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshNormalMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Object3D,
} from 'three'
import { ease, type Score } from '../score'
import type { Studio } from './lens'

// A half-resolution depth pass serves both ambient occlusion and focus pulls.
// The full-resolution colour already includes ACES. On mobile the sculpted
// vertex shading and analytic footprints remain and this pass is skipped.
export class Focus {
  private depth?: WebGLRenderTarget
  private colour?: FramebufferTexture
  private pixel = new Vector2()
  private normalMaterial = new MeshNormalMaterial()
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private pass = new Scene()
  private iris = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        sensor: { value: null as FramebufferTexture | null },
        z: { value: null as DepthTexture | null },
        direction: { value: null as WebGLRenderTarget['texture'] | null },
        pixel: { value: new Vector2() },
        distanceToSubject: { value: 0 },
        aperture: { value: 0 },
        limits: { value: new Vector2() },
        unproject: { value: new Matrix4() },
        occlusion: { value: 0 },
      },
      vertexShader: `
      varying vec2 p;
      void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: `
      varying vec2 p;
      uniform vec2 pixel,limits;
      uniform sampler2D sensor,z,direction;
      uniform float distanceToSubject,aperture,occlusion;
      uniform mat4 unproject;
      vec3 positionAt(vec2 uv) {
        vec4 v=unproject*vec4(2.*uv-1.,texture2D(z,uv).r*2.-1.,1.);
        return v.xyz/v.w;
      }
      // The normal and depth are sampled from the same fragment. This
      // keeps the silhouette of each leg crisp, even at a grazing angle.
      float visibility(vec2 uv) {
        vec2 cells=vec2(textureSize(z,0));
        uv=(floor(cells*uv)+.5)/cells;
        vec3 center=positionAt(uv);
        vec3 n=normalize(texture2D(direction,uv).xyz*2.-1.);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float first=6.283185*jitter;
        vec2 spin=vec2(cos(first),sin(first));
        mat2 golden=mat2(-.73737,-.67549,.67549,-.73737);
        float radius=-.138*center.z*unproject[1][1];
        float sum=0.;
        for(int i=0;i<12;i++) {
          spin=golden*spin;
          float t=(float(i)+.52+.41*jitter)/12.;
          vec2 tap=uv+spin*(.0019+.052*t*t)*cells.y/cells;
          vec3 v=positionAt((floor(cells*tap)+.5)/cells)-center;
          float d=length(v);
          float angle=max(0.,dot(v,n)/max(d,.0001)-.093);
          sum+=angle*(1.-smoothstep(.15*radius,radius,d));
        }
        return clamp(1.-.105*sum*occlusion,.68,1.);
      }
      void main(){
        float depth=texture2D(z,p).r;
        float lens=limits.x*limits.y/(limits.y-depth*(limits.y-limits.x));
        float coc=clamp(3.5*abs(1.-distanceToSubject/lens)-.035,0.,1.);
        vec3 c=texture2D(sensor,p).rgb;
        vec3 sum=c*c;
        if (coc*aperture>.18) {
          vec2 angle=vec2(1.,0.);
          mat2 golden=mat2(-.73737,-.67549,.67549,-.73737);
          for(int i=0;i<16;i++) {
            angle=golden*angle;
            vec2 tap=angle*sqrt((float(i)+.5)*.0625);
            vec3 sampleColour=texture2D(sensor,p+tap*pixel*aperture*coc).rgb;
            sum+=sampleColour*sampleColour;
          }
          c=sqrt(sum/17.);
        }
        if(occlusion>.002&&depth<.99999)c*=visibility(p);
        gl_FragColor=vec4(c,1.);
      }
    `,
    }),
  )
  constructor() {
    this.pass.add(this.iris)
  }
  prime(stage: Studio) {
    if (stage.small) return
    const target = new WebGLRenderTarget(2, 2)
    this.normals(stage, target)
    target.dispose()
  }
  private normals(stage: Studio, target: WebGLRenderTarget) {
    const { scene, gl, camera } = stage
    const transparent: Object3D[] = []
    scene.traverseVisible((m) => {
      if (m instanceof Mesh && m !== stage.ground && (m.material.transparent || !m.material.colorWrite)) {
        transparent.push(m)
        m.visible = false
      }
    })
    const shadows = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    scene.overrideMaterial = this.normalMaterial
    gl.setRenderTarget(target)
    gl.clear()
    gl.render(scene, camera)
    gl.setRenderTarget(null)
    scene.overrideMaterial = null
    gl.shadowMap.autoUpdate = shadows
    transparent.forEach((m) => (m.visible = true))
  }
  draw(stage: Studio, s: Score, focus: number, inspect: number) {
    const { gl, camera } = stage
    const macro = ease(3.6, 4.36, s.t) * ease(4.71, 4.46, s.t)
    const through = ease(11.8, 12.33, s.t) * ease(12.55, 12.4, s.t)
    const amount = s.quiet ? 0 : (macro * 7.4 + through * 5.9) * (1 - inspect)
    const strength =
      stage.occlusion *
      (1 - s.surface * (1 - inspect)) *
      (1 - s.portal) *
      ease(0.75, 0, Math.max(macro, through))
    if (stage.small || (amount < 0.1 && strength < 0.003)) {
      if (this.depth && s.chapter !== 1 && s.chapter !== 3) this.release()
      return
    }
    gl.getDrawingBufferSize(this.pixel)
    const { x: w, y: h } = this.pixel
    if (!this.depth || !this.colour || this.colour.image.width !== w || this.colour.image.height !== h) {
      this.release()
      const x = Math.floor(w * 0.5),
        y = Math.floor(h * 0.5)
      this.depth = new WebGLRenderTarget(x, y, { depthTexture: new DepthTexture(x, y) })
      this.colour = new FramebufferTexture(w, h)
      this.colour.magFilter = this.colour.minFilter = LinearFilter
    }
    gl.copyFramebufferToTexture(this.colour)
    this.normals(stage, this.depth)
    const u = this.iris.material.uniforms
    u.sensor.value = this.colour
    u.z.value = this.depth.depthTexture
    u.direction.value = this.depth.texture
    u.pixel.value.set(1 / w, 1 / h)
    u.limits.value.set(camera.near, camera.far)
    u.unproject.value.copy(camera.projectionMatrixInverse)
    u.occlusion.value = strength
    u.distanceToSubject.value = focus
    u.aperture.value = (amount * h) / 960
    gl.render(this.pass, this.camera)
  }
  private release() {
    this.colour?.dispose()
    this.depth?.dispose()
    this.depth = undefined
    this.colour = undefined
    this.iris.material.uniforms.sensor.value = null
    this.iris.material.uniforms.z.value = null
    this.iris.material.uniforms.direction.value = null
  }
  dispose() {
    this.release()
    this.normalMaterial.dispose()
    this.iris.geometry.dispose()
    this.iris.material.dispose()
  }
}
