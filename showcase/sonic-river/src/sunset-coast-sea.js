import * as T from 'three'
import { rng, tau } from './bank-geometry.js'
import { chartStart, shorelineChart } from './sunset-shore.js'

export const tide = -1.55

function repeat(data, w, h) {
  const texture = new T.DataTexture(data, w, h)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

// Encode height and its derivatives together. A periodic wave packet avoids
// seams and mipmaps keep the reflected sun from aliasing at grazing angles.
export function swell() {
  const field = new Uint8ClampedArray(256 * 256 * 4)
  const random = rng(2411)
  const phasor = Float32Array.from({ length: 256 }, (_, i) => Math.sin(tau * i / 256))
  const waves = Array.from({ length: 28 }, (_, j) => {
    const k = j + 3, t = random() * tau
    return [Math.round(k * Math.cos(t)), Math.round(k * Math.sin(t)), Math.floor(random() * 256), 1 / k]
  })
  for (let z = 0; z < 256; z++) for (let x = 0; x < 256; x++) {
    let dx = 0, dz = 0, h = 0
    for (let j = 0; j < waves.length; j++) {
      const w = waves[j], phase = w[0] * x + w[1] * z + w[2]
      const grad = w[3] * phasor[phase & 255]
      dx += w[0] * grad
      dz += w[1] * grad
      h += w[3] * phasor[(phase + 64) & 255]
    }
    const i = 4 * (z * 256 + x)
    field[i] = 128 + 18 * dx
    field[i + 1] = 128 + 18 * dz
    field[i + 2] = 128 + 112 * h
    field[i + 3] = 255
  }
  return repeat(new Uint8Array(field.buffer), 256, 256)
}

export function createSea(scene, groups, lite) {
  const { map, extent } = shorelineChart(groups, tide, lite)
  const material = new T.ShaderMaterial({
    // The water is opaque at sea level. Write its depth so the speed blur
    // cannot pick up the submerged terrain as the camera passes the shore.
    transparent: true, depthWrite: true,
    uniforms: {
      t: { value: 0 }, wave: { value: swell() }, bank: { value: map }, extent: { value: extent }
    },
    vertexShader: `
      varying vec3 point;
      void main(){
        point = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 point;
      uniform sampler2D wave, bank;
      uniform vec2 extent;
      uniform float t;
      void main(){
        vec2 p = vec2(point.x, -point.z - ${chartStart.toFixed(1)});
        vec2 bent = mat2(.81,.59,-.59,.81) * p;
        vec3 a = texture2D(wave, p * vec2(.024,.048) + vec2(.017,.004)*t).xyz - .5;
        vec3 b = texture2D(wave, bent * vec2(.011,.018) - vec2(-.009,.006)*t).xyz - .5;
        vec3 c = texture2D(wave, p.yx * vec2(.003,.0052) + vec2(.001,.004)*t).xyz - .5;
        float shore = texture2D(bank, p / extent + vec2(.5,0.)).r * 63.75;
        float depth = smoothstep(0.,54.,shore + c.z * 7.);
        float offshore = smoothstep(0.,14.,shore);
        float footprint = max(length(dFdx(p)),length(dFdy(p)));
        float detail = 1. - smoothstep(.45,3.5,footprint);
        vec2 slopes = (a.xy * (.19 + .12 * detail) + b.xy * .21 + c.yx * .14) * mix(.4,1.,offshore);
        vec3 normal = normalize(vec3(slopes.x, 1., -slopes.y));
        vec3 view = normalize(point - cameraPosition);
        vec3 ray = reflect(view, normal);
        float ndv = clamp(dot(-view, normal), 0., 1.);
        vec3 sun = normalize(vec3(.43,.14,-1.));
        float glint = max(0., dot(sun, ray));
        float horizon = exp(-abs(ray.y)*4.4);
        vec3 dusk = mix(vec3(.095,.29,.54), vec3(1.,.438,.216), horizon);
        dusk += vec3(.9,.36,.14) * pow(glint, 18.);
        vec3 sea = mix(vec3(.035,.299,.28), vec3(.009,.119,.20), depth);
        sea *= 1. + .28 * c.z + .21 * b.z;
        float fresnel = .08 + .68 * pow(1. - ndv, 4.);
        vec3 color = mix(sea,dusk,fresnel);
        // Broad amber sun column with a smaller high-energy core.
        float solar = .53 * pow(glint,110.) + mix(.75,6.3,detail) * pow(glint,mix(300.,930.,detail));
        color += vec3(1.,.52,.17) * solar * mix(.16,1.,offshore);
        // A steady wash at the contact line plus a narrow, broken crest.
        // Filter the moving band once it projects to less than a few pixels.
        float swash = max(0.,shore + c.z * 2.3 + b.z * 1.86);
        float edge = 1. - smoothstep(.35,4.1,swash);
        float phase = swash * .96 + 1.42*t + dot(p,vec2(.081,.063)) + c.z*3.;
        float crest = (.5 + .5*cos(phase)) * (1. - smoothstep(2.,8.,swash));
        float bubbles = smoothstep(-.28,.41,2.*b.z + c.z*1.4 + a.z*1.7);
        float foam = edge*(.29 + .45*bubbles) + detail*(.48*crest*crest + .14*edge*a.z);
        foam = clamp(foam, 0., .89);
        color = mix(color,vec3(.89,.88,.77),foam);
        float dist = length(point - cameraPosition);
        float haze = 1. - exp(-.0000016 * dist*dist);
        color = mix(color, vec3(.98,.427,.246) + vec3(.28,.14,.04)*pow(glint,21.), haze);
        gl_FragColor = vec4(color,1. - smoothstep(135.,630.,cameraPosition.y));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  // Shorter triangles keep perspective interpolation precise at the horizon.
  const sea = new T.Mesh(new T.PlaneGeometry(12800, 14400, lite ? 48 : 96, lite ? 54 : 108).rotateX(-Math.PI / 2), material)
  sea.position.set(0, tide, -17200)
  sea.renderOrder = -1
  scene.add(sea)
  return (s, time) => {
    sea.visible = s > 9560 && s < 15650
    material.uniforms.t.value = time
  }
}
