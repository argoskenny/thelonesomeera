// Thin-lens approximation for the counter and the dining hall.
// Work in linear light, before the renderer's ACES curve. Blur taps use a
// golden-angle spiral, with near-depth rejection to avoid bleeding silhouettes.
import * as T from 'three'

export function lens(renderer, camera) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  })
  const size = new T.Vector2()
  const material = new T.ShaderMaterial({
    uniforms: {
      frame: { value: target.texture },
      depth: { value: target.depthTexture },
      resolution: { value: size },
      planes: { value: new T.Vector2(camera.near, camera.far) },
      focus: { value: 1 },
      strength: { value: 1 },
      radius: { value: 1 },
    },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D frame,depth;
      uniform vec2 resolution,planes;
      uniform float focus,strength,radius;
      float distanceAt(vec2 uv){
        float z=texture2D(depth,uv).x;
        return planes.x*planes.y / (planes.y-z*(planes.y-planes.x));
      }
      void main() {
        float d=distanceAt(coord);
        float blur=clamp((1.-focus/d)*strength,0.,1.);
        vec3 rgb=texture2D(frame,coord).rgb;
        if(blur>.035){
          vec2 spread=blur*min(11.,resolution.y*radius)/resolution;
          // Rotate the tap pattern per pixel, not per frame, so small bright
          // chandelier bulbs resolve to a disk without a moving halo.
          float phase=fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))*52.982)*6.28318;
          vec2 axis=vec2(cos(phase),sin(phase));
          float weight=1.;
          for(int i=0;i<16;i++){
            axis=mat2(-.73737,-.67549,.67549,-.73737)*axis;
            vec2 uv=coord+axis*spread*sqrt((float(i)+1.)/16.);
            float w=smoothstep(.68,.91,distanceAt(uv)/d);
            rgb+=texture2D(frame,uv).rgb*w;
            weight+=w;
          }
          rgb/=weight;
        }
        // A soft cool fill in the toe keeps the wood and jacket shadows
        // separate from the tungsten highlights on the floor and skin.
        float light = dot(rgb,vec3(.2126,.7152,.0722));
        vec3 fill = vec3(.001, .0031, .005) * (1.-smoothstep(.015,.29,light));
        rgb=(rgb+fill)*(1.-.39*dot(coord-.5,coord-.5));
        gl_FragColor=vec4(rgb,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor.rgb+=(grain-.5)*.014;
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const pass = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  return (scene, quality, focus, portrait = false, shot = camera) => {
    renderer.info.reset()
    if (!supported || !quality) return renderer.render(scene, shot)
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    material.uniforms.focus.value = focus
    material.uniforms.planes.value.set(shot.near, shot.far)
    material.uniforms.strength.value = portrait ? 2.36 : 1.72
    material.uniforms.radius.value = portrait ? 0.009 : 0.005
    renderer.setRenderTarget(target)
    renderer.render(scene, shot)
    renderer.setRenderTarget(null)
    renderer.render(pass, ortho)
  }
}
