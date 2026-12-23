import * as T from 'three'
import { parkShade } from './grove/shade'
import { sunDir } from './land'

// Scene-linear HDR before the display transform. A short volumetric march
// follows the view ray through the transmittance field projected by the trees.
export class Lens {
  target: T.WebGLRenderTarget
  pass: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>
  screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  enabled = true
  constructor(renderer: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    this.enabled = renderer.extensions.has('EXT_color_buffer_float')
    this.target = new T.WebGLRenderTarget(4, 4, {
      type: this.enabled ? T.HalfFloatType : T.UnsignedByteType,
      samples: 2,
      depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
    })
    const mat = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        colorTex: { value: this.target.texture },
        depthTex: { value: this.target.depthTexture },
        shadeTex: { value: parkShade },
        invProjection: { value: cam.projectionMatrixInverse },
        world: { value: cam.matrixWorld },
        sunRay: { value: sunDir },
        texel: { value: new T.Vector2() },
        focus: { value: 0 },
        zoom: { value: 0 },
        iris: { value: 0 },
        kick: { value: 0 },
      },
      vertexShader: `varying vec2 tc;
        void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
        varying vec2 tc;
        uniform sampler2D colorTex,depthTex,shadeTex;
        uniform mat4 invProjection,world;
        uniform vec2 texel;
        uniform float focus,zoom,iris,kick;
        uniform vec3 sunRay;
        vec3 clean(vec2 at) {
          vec3 c=texture2D(colorTex,at).rgb;
          if(any(isnan(c))||any(isinf(c))) {
            c=texture2D(colorTex,at+vec2(texel.x*3.,0.)).rgb;
            if(any(isnan(c))||any(isinf(c))) c=vec3(.063,.079,.036);
          }
          return c;
        }
        float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
        void main(){
          vec2 uv=tc;
          vec2 screen=uv-.5;
          float z=texture2D(depthTex,uv).x;
          vec4 q=invProjection*vec4(uv*2.-1.,z*2.-1.,1.);
          vec3 ray=q.xyz/q.w;
          float len=length(ray);
          vec3 heading=normalize(mat3(world)*ray);
          vec3 eye=world[3].xyz;
          float flicker=hash(gl_FragCoord.xy);
          vec3 color=clean(uv);
          vec3 blur=vec3(0.);
          float aperture=min(1.,abs(1.-focus/max(.001,-ray.z)));
          vec2 stepUv=texel*aperture*iris*min(9.,.0068/texel.y);
          if(focus>0. && aperture>.075){
            vec2 o=vec2(cos(flicker*6.28),sin(flicker*6.28));
            for(int i=0;i<17;i++){
              o=mat2(-.737,.676,-.676,-.737)*o;
              vec2 s=stepUv*sqrt((float(i)+.5)/17.)*o;
              blur+=min(vec3(3.5),clean(uv+s));
            }
            color=mix(color,blur/17.,smoothstep(.07,.28,aperture));
          }
          if(kick>.28){
            float k=smoothstep(.28,1.,kick);
            vec2 d=screen*min(.04,.127*dot(screen,screen))*k;
            color=(2.*color+texture2D(colorTex,uv-d).rgb+texture2D(colorTex,uv-d*.5).rgb)*.25;
            color*=1.+vec3(.135,.105,.06)*k;
          }
          if(zoom>.03){
            vec2 v=screen*zoom*.008*dot(screen,screen)*3.;
            color=(2.*color+texture2D(colorTex,uv-v).rgb+texture2D(colorTex,uv-2.*v).rgb)*.25;
          }
          if(eye.y<15.){
            float dist=min(18.,len);
            float scatter=0.;
            float phase=pow(max(dot(sunRay,heading),0.),8.);
            for(int i=0;i<10;i++){
              vec3 p=eye+heading*(float(i)+flicker)*dist*.1;
              vec2 proj=p.xz-p.y*sunRay.xz/sunRay.y;
              float through=texture2D(shadeTex,proj/180.+.5,1.25).r;
              scatter+=smoothstep(.58,.98,through)*(1.-smoothstep(4.,13.,p.y));
            }
            color+=vec3(1.,.795,.45)*scatter*(.000107+.00195*phase)*dist*(1.-smoothstep(11.,15.,eye.y));
          }
          // Short-range screen-space contact shadows from the game depth texture.
          if(len<9. && len>.12){
            vec3 dx=dFdx(ray),dy=dFdy(ray);
            vec3 product=cross(dx,dy);
            vec3 N=product/max(1.e-10,length(product));
            vec2 rot=vec2(cos(flicker*6.28),sin(flicker*6.28));
            float scale=min(.028,.038/max(.26,len));
            float occlusion=0.;
            for(int j=0;j<9;j++){
              rot=mat2(-.737,.676,-.676,-.737)*rot;
              vec2 offset=scale*rot*vec2(texel.x/texel.y,1.)*(.14+float(j)*.107);
              vec2 at=uv+offset;
              float depth=texture2D(depthTex,at).x;
              vec4 q2=invProjection*vec4(at*2.-1.,depth*2.-1.,1.);
              vec3 delta=q2.xyz/q2.w-ray;
              float r=max(.0001,length(delta));
              occlusion+=max(0.,dot(N,delta)/r-.106)*(1.-smoothstep(.012,.119,r));
            }
            color*=1.-clamp(occlusion*.087,0.,.33)*(1.-smoothstep(3.4,9.,len));
          }
          color=mix(vec3(dot(color,vec3(.21,.72,.07))),color,1.069);
          color*=1.043-.42*dot(screen,screen);
          gl_FragColor=vec4(max(color,0.),1.);
          #include <tonemapping_fragment>
          gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(1.073,1.067,1.082));
          #include <colorspace_fragment>
          gl_FragColor.rgb+=(flicker-.5)/315.;
        }`,
    })
    this.pass = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
    this.pass.frustumCulled = false
  }
  render(
    r: T.WebGLRenderer,
    scene: T.Scene,
    cam: T.PerspectiveCamera,
    focus: number,
    speed: number,
    iris = 0,
    kick = 0,
  ) {
    if (!this.enabled) {
      r.render(scene, cam)
      return
    }
    const u = this.pass.material.uniforms
    const { width: w, height: h } = r.domElement
    this.target.setSize(w, h)
    u.texel.value.set(1 / w, 1 / h)
    u.focus.value = focus
    u.iris.value = iris
    u.kick.value = kick
    u.zoom.value = Math.min(1, Math.max(0, (speed - 10) / 8))
    r.setRenderTarget(this.target)
    r.render(scene, cam)
    r.setRenderTarget(null)
    r.render(this.pass, this.screen)
  }
}
