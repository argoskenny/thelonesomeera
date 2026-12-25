import * as T from 'three'

const library = new Map()
export function texture(name) {
  if (typeof document === 'undefined') return null
  if (!library.has(name)) {
    const map = new T.TextureLoader().load(import.meta.env.BASE_URL + 'architecture/' + name + '.webp')
    map.anisotropy = 8
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    library.set(name, map)
  }
  return library.get(name)
}

export const relief = `
  vec3 dpX = dFdx(-vViewPosition), dpY = dFdy(-vViewPosition);
  vec3 crossX = cross(dpY,normal), crossY = cross(normal,dpX);
  float area = dot(dpX,crossX);
  // Reduce relief at grazing angles and when a pixel spans many grooves.
  float bump = 1.-smoothstep(.012,.085,max(length(dpX),length(dpY)));
  normal = normalize(max(1.e-10,abs(area))*normal - bump*sign(area)*(dFdx(height)*crossX+dFdy(height)*crossY));
`

// The grain swims if sampled in world space. Project the texture in the
// rest pose of each rigid part and keep that projection as the body rotates.
export function enamel(mat) {
  mat.onBeforeCompile = shader => {
    shader.uniforms.grit = { value: texture('aggregate') }
    shader.vertexShader = 'varying vec3 localPos; varying vec3 localN;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        localPos=position; localN=normal;`)
    shader.fragmentShader = 'uniform sampler2D grit; varying vec3 localPos; varying vec3 localN;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 face = abs(localN);
        vec2 st = face.z>max(face.x,face.y) ? localPos.xy : face.x>face.y ? localPos.zy : localPos.xz;
        vec3 speck = texture2D(grit, st*.86).rgb;
        float stain = texture2D(grit, st*vec2(.62,.136)).g;
        float flake = 1.-smoothstep(.025,.18,speck.g * .65 + stain * .35);
        float paint = smoothstep(.07,.28,vColor.r-vColor.b);
        float mud = (1.-smoothstep(.15,.9,localPos.y))*.35;
        vec3 oxide = vec3(.071,.039,.021) + .12 * speck;
        diffuseColor.rgb *= clamp(.57+stain*.65+speck.g*.54,.33,1.17);
        diffuseColor.rgb = mix(diffuseColor.rgb, oxide, flake*(paint*.87+.09));
        diffuseColor.rgb = mix(diffuseColor.rgb, speck*vec3(.29,.2,.14), mud*.65);
        float height = (.003*speck.g - flake*.003)*(.45+paint);
      `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n'+relief+'roughnessFactor=clamp(roughnessFactor+flake*.35,.09,1.);')
  }
  return mat
}
