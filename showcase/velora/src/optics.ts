import * as T from 'three'

// Linear half-float foreground. The cyclorama is already display-referred,
// identified by clear depth. Keep the UI out of the lens and shutter passes.
export function makeLens(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera) {
  const screen = new T.Scene()
  const frame = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const u = {
    frame: { value: frame.texture },
    depth: { value: frame.depthTexture },
    focus: { value: 1 },
    aperture: { value: 0 },
    travel: { value: 0 },
    focalRange: { value: new T.Vector2(camera.near, camera.far) },
  }
  const lens = new T.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader: `
      uniform sampler2D frame, depth;
      uniform vec2 focalRange;
      uniform float focus,aperture,travel;
      varying vec2 v;
      vec3 spill(vec2 p,float level){
        return max(textureLod(frame,p,level).rgb-vec3(.625),vec3(0.));
      }
      void main(){
        float d=texture2D(depth,v).x;
        float z=focalRange.x*focalRange.y/(focalRange.y-d*(focalRange.y-focalRange.x));
        float defocus=min(2.6,aperture*abs(z-focus)/max(z,.05));
        vec3 base=textureLod(frame,v,defocus).rgb;
        if(travel>.005&&d>.99999){
          vec2 dv=(v-vec2(.5,.54))*.019*travel;
          base=(base*2.+texture2D(frame,v-dv).rgb+texture2D(frame,v+dv).rgb)*.25;
        }
        vec3 glow=.038*spill(v,1.9)+.068*spill(v,3.25)+.096*spill(v,4.75);
        vec3 outColor=base;
        if(d<.99999)outColor=sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(base,0.)),1.)).rgb;
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
        outColor+=glow*(1.-outColor*.74);
        outColor+=vec3(.002,.003,.006)*(1.-outColor);
        gl_FragColor=vec4(outColor+grain*.011,1.);
      }
    `,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), lens)
  quad.frustumCulled = false
  screen.add(quad)
  const size = new T.Vector2()
  function resize() {
    renderer.getDrawingBufferSize(size)
    frame.setSize(size.x, size.y)
  }
  function finish(distance: number, aperture: number, run: number) {
    renderer.setRenderTarget(null)
    u.focus.value = distance
    u.aperture.value = aperture
    u.travel.value = run
    renderer.render(screen, camera)
  }
  return { resize, finish, frame }
}
