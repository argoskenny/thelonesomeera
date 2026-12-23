import * as T from 'three'

// The grain follows the undeformed cloth, scalp and skin. Sampling a mip
// chain keeps tiny threads from sparkling when visitors are seen in flight.
function fibreMap() {
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  let seed = 29
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = (i * n + j) * 4
      pixels[k] = random() * 255
      pixels[k + 1] =
        127 +
        44 * Math.sin(i * Math.PI * 0.5) +
        47 * Math.cos(j * Math.PI * 0.5) +
        35 * (random() - 0.5)
      pixels[k + 2] = (random() * 0.61 + random() * 0.39) * 255
      pixels[k + 3] = 255
    }
  const t = new T.DataTexture(pixels, n, n)
  t.generateMipmaps = true
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipMapLinearFilter
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.needsUpdate = true
  return t
}

const grain = fibreMap()
export const material = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.83,
})
// Screen-door fade preserves depth ordering and fades the umbrella and body together.
// The last pixels vanish before the simulation can recycle a distant pedestrian.
export function farFade(sh: T.WebGLProgramParametersWithUniforms) {
  sh.vertexShader =
    'varying float visitorVisibility;\n' +
    sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
    visitorVisibility=1.-smoothstep(60.,70.,distance(cameraPosition,modelMatrix[3].xyz));`,
    )
  sh.fragmentShader =
    'varying float visitorVisibility;\n' +
    sh.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
    if(visitorVisibility<1. && visitorVisibility<=fract(dot(gl_FragCoord.xy,vec2(.7549,.5698))))discard;`,
    )
}
material.onBeforeCompile = (sh) => {
  farFade(sh)
  sh.uniforms.fibreMap = { value: grain }
  sh.vertexShader =
    'attribute float surface; varying vec4 vBindSurface;\n' +
    sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  vBindSurface=vec4(position,surface);`,
    )
  sh.fragmentShader =
    'varying vec4 vBindSurface; uniform sampler2D fibreMap;\n' +
    sh.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
    float kind = vBindSurface.w;
    vec3 pin = vBindSurface.xyz;
    vec2 uvThread=pin.xy+pin.z*vec2(.861,-.29);
    float comb=pin.y+sin(pin.x*19.)*.017;
    vec2 grainUV = vec2(pin.x-pin.z*.77+.18*sin(comb*8.),comb*.045);
    vec3 closeNoise=texture2D(fibreMap,uvThread*3.1).rgb-.5;
    float nap=texture2D(fibreMap,uvThread*.167).r-.5;
    float lock=texture2D(fibreMap,grainUV*2.76).r-.5;
    float fold=texture2D(fibreMap,vec2(uvThread.x*.085,uvThread.y*.36+.018*sin(uvThread.x*14.))).b-.5;
    float ripple=0.;
    if(kind>.5 && kind<1.5){
      // Skin, with a warm grazing transition and small pore variation.
      float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
      diffuseColor.rgb*=vec3(1.+.11*rim,.984,1.)*(1.+.16*closeNoise.r+.072*nap);
      roughnessFactor=.57+.086*nap;
      ripple=.041*closeNoise.b;
    } else if(kind>1.5 && kind<2.5){
      // Different warp/weft frequencies on the bias, broader creases
      // on the loose hem and the trouser legs.
      float loose=1.-smoothstep(1.05,1.44,pin.y);
      diffuseColor.rgb*=1.+.38*closeNoise.g+.169*closeNoise.r+.14*nap+.26*fold*loose;
      ripple=.112*closeNoise.g+.055*closeNoise.b+.355*fold*(.42+loose);
      roughnessFactor=.86+.17*nap;
    } else if(kind>2.5 && kind<3.5){
      diffuseColor.rgb*=1.+.71*lock+.24*nap;
      ripple=.146*lock;
      roughnessFactor=.516+.13*lock;
    } else if(kind>3.5){
      roughnessFactor=.23;
    }
    vec3 sx=normalize(dFdx(-vViewPosition));
    vec3 sy=normalize(dFdy(-vViewPosition));
    vec3 perturb=dFdx(ripple)*sx+dFdy(ripple)*sy;
    normal=normalize(normal-perturb+dot(perturb,normal)*normal);
  `,
    )
}
