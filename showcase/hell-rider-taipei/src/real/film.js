import * as THREE from 'three';

// One depth-aware finish pass for high quality riding. The colour buffer is
// sRGB so dark asphalt and recessed arcades keep their shadow gradations.
export function createFilm() {
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    colorSpace: THREE.SRGBColorSpace,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
    samples: 2,
  });
  const size = new THREE.Vector2();
  const uniforms = {
    source: { value: frame.texture }, depths: { value: frame.depthTexture },
    pixel: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector2() },
    focal: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = position.xy * .5 + .5;
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D source, depths;
      uniform vec2 pixel, clip;
      uniform float focal;
      varying vec2 coord;
      float distanceAt(vec2 p) {
        return clip.x / (1. - texture2D(depths, p).x * clip.y);
      }
      // Opposing samples cancel on sloping ground. Only nearby concave
      // edges contribute, so a distant background never outlines a rider.
      float crease(vec2 offset, float z, float width) {
        float a = z - distanceAt(coord + offset);
        float b = z - distanceAt(coord - offset);
        float range = .65 + .008*z;
        vec2 d = vec2(a,b);
        vec2 weights = 1. - smoothstep(vec2(range*.38),vec2(range),abs(d));
        vec2 slopes = d * inversesqrt(d*d + width*width);
        return max(dot(weights, slopes) - .09, 0.);
      }
      vec3 bright(vec2 uv) {
        vec3 col = texture2D(source,uv).rgb;
        return col * smoothstep(.55,1.,max(max(col.x,col.y),col.z));
      }
      void main() {
        float z = distanceAt(coord);
        vec3 col = texture2D(source,coord).rgb;
        if (z < 85.) {
          float span = clamp(.18*focal/z, 2., 10.);
          vec2 stepUV = pixel*span;
          float width = span*z/focal;
          float occlusion = crease(vec2(stepUV.x,0.),z,width)
            + crease(vec2(0.,stepUV.y),z,width)
            + crease(.35*stepUV,z,.495*width)
            + crease(.35*stepUV*vec2(-1.,1.),z,.495*width);
          col *= 1. - min(.58, occlusion * .145) * (1. - smoothstep(38.,85.,z));
        }
        // Soft lens scatter from brake lights, illuminated signs and sky.
        vec2 tap = pixel * clamp(.0035/pixel.y,1.5,5.);
        vec3 light = bright(coord + tap) + bright(coord - tap);
        tap.x *= -1.;
        light += bright(coord + tap) + bright(coord - tap);
        col += light * vec3(.034,.030,.028);
        float luma = dot(col,vec3(.2126,.7152,.0722));
        col = mix(vec3(luma),col,1.065);
        col = max(vec3(0.), col * 1.125 - .013);
        col *= mix(vec3(.91,.993,1.06), vec3(1.09,1.02,.96),smoothstep(.03,.62,luma));
        col += vec3(.0025,.0045,.0075);
        vec2 vignette = coord*(1.-coord);
        col *= .70 + .30*pow(16.*vignette.x*vignette.y,.46);
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const triangle = new THREE.Mesh(geo, material);
  triangle.frustumCulled = false;
  const lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function draw(renderer, scene, camera) {
    renderer.getDrawingBufferSize(size);
    if (!size.x || !size.y) return;
    frame.setSize(size.x, size.y);
    uniforms.pixel.value.set(1 / size.x, 1 / size.y);
    uniforms.clip.value.set(camera.near, 1 - camera.near / camera.far);
    uniforms.focal.value = .5 * size.y * camera.projectionMatrix.elements[5];
    const previous = renderer.getRenderTarget();
    const reset = renderer.info.autoReset;
    try {
      renderer.setRenderTarget(frame);
      renderer.render(scene, camera);
      renderer.setRenderTarget(previous);
      renderer.info.autoReset = false;
      renderer.render(triangle, lens);
    } finally {
      renderer.info.autoReset = reset;
      renderer.setRenderTarget(previous);
    }
  }
  return { draw, dispose() { frame.dispose(); geo.dispose(); material.dispose(); } };
}
