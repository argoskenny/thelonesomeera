import { Data3DTexture, RedFormat, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter } from 'three'

// A single tile at three spatial scales, sampled before deformation. Pores
// and colour variation follow the cheek and the fingers without UV seams.
let sharedGrain
function grainMap() {
  const n = 64
  const samples = new Uint8Array(n * n * n)
  let seed = 43231
  for (let j = 0; j < samples.length; j++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[j] = seed >>> 24
  }
  const grain = new Data3DTexture(samples, n, n, n)
  grain.format = RedFormat
  grain.wrapS = grain.wrapT = grain.wrapR = RepeatWrapping
  grain.magFilter = LinearFilter
  grain.minFilter = LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}
export function skinFinish(base, role = '') {
  const grain = (sharedGrain ??= grainMap())
  const material = base.clone()
  const profile = { uncle: 1, ho: 5, aunt: 2, lin: 3, matriarch: 4 }[role] ?? 0
  material.customProgramCacheKey = () => 'dermis-' + profile
  material.name = 'skin and facial detail'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.skinGrain = { value: grain }
    shader.vertexShader =
      'varying vec3 skinPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n skinPoint=position;')
    shader.fragmentShader =
      `varying vec3 skinPoint;
      uniform highp sampler3D skinGrain;
      float patchAt(vec2 point, vec2 centre, vec2 size) {
        vec2 d=(point-centre)/size;
        return exp(-dot(d,d));
      }
      const int portrait=${profile};
      ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
      vec3 albedo = diffuseColor.rgb;
      // Exclude the jewellery, hair, teeth and clothing sharing this batch.
      float skin = smoothstep(0.078,0.20,albedo.r-albedo.g) * smoothstep(0.04,0.15,albedo.g) *
        (1.0-smoothstep(0.52,0.72,albedo.g-albedo.b));
      float variation = texture(skinGrain,skinPoint * .012).r-.5;
      float flush = texture(skinGrain,skinPoint * .044).r-.5;
      float pores = texture(skinGrain,skinPoint * .205).r-.5;
      float follicle = texture(skinGrain,skinPoint * .133 + .39).r;
      float pigment = texture(skinGrain,skinPoint * .026 + .58).r;
      float oil = 0.;
      float scatter = .22;
      float stipple = smoothstep(.71,.967,follicle);
      float dotSize = fwidth(skinPoint.x)+fwidth(skinPoint.y)+fwidth(skinPoint.z);
      float fine = 1.-smoothstep(.055,.34,dotSize);
      diffuseColor.rgb *= 1.0+skin*(.083*variation + vec3(.082,.168,.196)*flush + .164*pores-.167*stipple);
      if(portrait!=0) {
        vec2 p=vec2(abs(skinPoint.x),skinPoint.y);
        float front = smoothstep(2.,8.,skinPoint.z);
        float cheek = patchAt(p,vec2(6.3,10.22),vec2(3.,2.05));
        float nose = patchAt(p,vec2(.1,10.72),vec2(2.2,2.86));
        float brow = patchAt(p,vec2(2.,18.),vec2(5.4,4.2));
        float eye = patchAt(p,vec2(4.6,11.98),vec2(2.84,1.33));
        float age = smoothstep(.72,.94,pigment+.12*variation+.08*pores) * (portrait==3?.25:portrait==4?1.55:1.);
        float beard = patchAt(p,vec2(.2,7.46),vec2(3.18,.68))+
          patchAt(p,vec2(3.7,2.49),vec2(4.29,2.11))+
          .76*patchAt(p,vec2(7.9,5.),vec2(1.48,2.09));
        scatter += .59*cheek+.43*nose;
        float whisker=(portrait==1||portrait==5?1.:0.)*front*beard;
        float freckle=smoothstep(.742,.964,texture(skinGrain,skinPoint*.069 + (portrait>2?float(portrait)*.13:0.)).r+.094*flush);
        vec3 tone=vec3(1.)-vec3(.135,.19,.27)*(age*.96+freckle*1.23)*(.27+brow+.62*cheek+eye);
        tone-=vec3(.27,.227,.198)*whisker*(.31+1.29*stipple+pores*.367+.76*freckle);
        tone+=front*vec3(.11,-.112,-.092)*(.5+flush)*(.66*cheek+.43*nose+.65*eye);
        tone-=vec3(.099,.162,.129)*eye;
        // A couple of small individual marks with a softer pigment halo.
        vec2 spot=portrait==1?vec2(7.11,9.57):vec2(-5.27,7.52);
        vec2 tip=portrait==1?vec2(-4.97,16.87):vec2(6.77,10.35);
        if(portrait==3){spot=vec2(-5.,11.3);tip=vec2(-5.47,11.1);}
        if(portrait==4){spot=vec2(4.5,6.2);tip=vec2(-7.1,14.99);}
        if(portrait==5){spot=vec2(-6.1,8.47);tip=vec2(1.4,19.1);}
        tone-=vec3(.77,.873,.88)*front*(.64*patchAt(skinPoint.xy,spot,vec2(.119,.098))+
          .31*patchAt(skinPoint.xy,tip,vec2(.073,.084))+.145*patchAt(skinPoint.xy,spot,vec2(.19)));
        diffuseColor.rgb*=mix(vec3(1.),tone,skin);
        oil=front*(.138*nose+.069*brow+.058*cheek);
      }

      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor,clamp(.569-oil+pores*.244+flush*.14,.32,.76),skin);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          // Relief from the bind-space grain. Fade subpixel detail instead
          // of allowing it to sparkle as the actors move away.
          float relief=.26*flush+.58*pores-.7*stipple;
          vec3 tx=normalize(dFdx(-vViewPosition)+vec3(0.0000001));
          vec3 ty=normalize(dFdy(-vViewPosition)+vec3(0.0000001));
          normal=normalize(normal-.128*skin*fine*(dFdx(relief)*tx+dFdy(relief)*ty));`,
        )
        .replace(
          '#include <opaque_fragment>',
          `float grazing=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.);
           outgoingLight+=skin*diffuseColor.rgb*scatter*(vec3(.072,.021,.011)+grazing*vec3(.113,.067,.048));
           #include <opaque_fragment>`,
        )
  }
  return material
}
