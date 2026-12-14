import * as THREE from 'three';
import asphaltURL from '../assets/asphalt.jpg';
import reliefURL from '../assets/relief.png';
import wetURL from '../assets/wet.png';
import weatherURL from '../assets/weather.jpg';

// All dimensions, including the mortar joints and bump heights, are metres.
// World projection also works on rotated, merged and instanced pieces, without
// adding an extra per-vertex attribute to the alley's many small details.
const ages = {
  plaster:  { roughness: .85, metalness: 0,    relief: .0025, stains: .79 },
  concrete: { roughness: .89, metalness: 0,    relief: .0047, stains: 1.0 },
  tile:     { roughness: .44, metalness: .015, relief: .0007, stains: .53 },
  brick:    { roughness: .81, metalness: 0,    relief: .0038, stains: .81 },
  wood:     { roughness: .78, metalness: 0,    relief: .0016, stains: .52 },
  metal:    { roughness: .49, metalness: .39,  relief: .0005, stains: .35 },
};

const sig = /* glsl */`
uniform sampler2D ageTexture;

float ageRand(vec2 cell) {
  vec3 p = fract(cell.xyx * vec3(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

// A surface-gradient bump in view space, preserving the real mortar depth.
vec3 ageBump(vec3 p, vec3 n, float h) {
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  vec3 a = cross(dy,n);
  vec3 b = cross(n,dx);
  float det = dot(dx,a);
  vec3 dh = dFdx(h) * a + dFdy(h) * b;
  return normalize(max(abs(det),1e-12) * n - sign(det) * dh);
}
`;

const applyAge = /* glsl */`
{
  vec3 world = cameraPosition - vViewPosition * mat3(viewMatrix);
  vec3 face = abs(normal * mat3(viewMatrix));
  bool horizontal = face.y > max(face.x,face.z);
  vec2 p = horizontal ? world.xz : vec2(face.x > face.z ? -world.z : world.x, world.y);
  vec2 fw = max(fwidth(p), vec2(.00001));
  // Stagger different walls while keeping the weathering vertical.
  vec2 origin = horizontal ? vec2(.26,.14) :
    vec2(face.x > face.z ? world.x : world.z, 0.) * vec2(.126,0.);
  vec3 a = texture2D(ageTexture, p * .267 + origin).rgb;
  vec3 b = texture2D(ageTexture, p * vec2(.731,.598) - origin.yx).rgb;
  vec3 c = texture2D(ageTexture, p * vec2(.116,.154) + vec2(.64,.37)).rgb;
  float grit = b.r - .51 + .66*(a.r-.51);
  float age = clamp(.82*a.g + .35*b.g + .28*c.g,0.,1.);
  float cloud = .6*c.b + .4*b.b;
  float porosity = smoothstep(.56,.88,cloud + .42*grit);
  float wallStain = clamp(.64*age + .36*c.g + .19*porosity,0.,1.);
  float relief = AGE_DEPTH * (.72*grit - .44*age - .24*porosity);
  // The darker capillary band and moss break up above the pavement.
  float foot = 1. - smoothstep(.045,.64,world.y+(cloud-.59)*.61);
  float damp = clamp(foot*.87 + .23*porosity + .42*a.g,0.,1.);
  if (horizontal) damp = clamp(.12+.45*foot+.53*porosity,0.,1.);
  vec3 paint = diffuseColor.rgb;
  float patina = AGE_STAIN;

  #if defined(AGE_TILE) || defined(AGE_BRICK)
    #ifdef AGE_TILE
      vec2 pitch = vec2(.232,.062);
      float seam = .00255;
    #else
      vec2 pitch = vec2(.211,.069);
      float seam = .00465;
    #endif
    vec2 grid = (p + vec2(.047,.013) + .00085*grit)/pitch;
    #ifdef AGE_BRICK
      grid.x += .5*mod(floor(grid.y),2.);
    #endif
    vec2 cell = floor(grid);
    float unitAge = ageRand(cell);
    float tint = ageRand(cell+vec2(33.,19.));
    vec2 delta = (.5-abs(fract(grid)-.5))*pitch;
    vec2 fw2 = max(fw*.58,vec2(.0005));
    vec2 edge = smoothstep(seam-fw2,seam+fw2,delta);
    vec2 fade = smoothstep(.22*pitch,.84*pitch,fw);
    edge = mix(edge,1.-2.*seam/pitch,fade);
    float faceMask = edge.x*edge.y;
    float chip = smoothstep(.83,.975,cloud+.42*grit+.16*unitAge-.1*faceMask);
    float gap = 1.-faceMask*(1.-chip*.77);
    vec3 grout;
    #ifdef AGE_TILE
      grout = min(paint*.41 + vec3(.019),vec3(.18));
      paint *= mix(.88,1.10,unitAge);
      paint *= vec3(1.,.98+.037*tint,.954+.081*tint);
      roughnessFactor += gap*.38+(tint-.48)*.12;
      relief += .00125*faceMask-.0012*chip+.00025*unitAge;
      // A few badly chipped glazed tiles, exposing their grey bed.
      float missing = (1.-smoothstep(.0004,.0018,unitAge))*smoothstep(.47,.71,c.b);
      paint = mix(paint,grout*.83,missing);
    #else
      grout = vec3(.264,.249,.213)*(.82+.29*b.b);
      paint *= mix(.63,1.2,unitAge);
      paint *= vec3(1.,.77+.45*tint,.76+.36*tint);
      relief += .00266*faceMask-.002*chip+.00072*unitAge;
    #endif
    paint = mix(paint,grout,gap);
    patina += .31*gap;
  #elif defined(AGE_WOOD)
    float bend = .008*(c.b-.5) + .002*(a.b-.5);
    vec3 grain = texture2D(ageTexture,vec2(p.x+bend,p.y)*vec2(1.7,.097)).rgb;
    float rings = .5+.5*sin((p.x + bend + .003*grain.g)*920.);
    float fibre = 1.33*(grain.r-.51)+.49*(grain.g-.25)
                 +.165*(rings-.5)*(1.-smoothstep(.001,.006,fw.x));
    paint *= vec3(1.+fibre, 1.+fibre*.83, 1.+fibre*.68);
    relief += .00118*fibre;
  #elif defined(AGE_METAL)
    float rust = smoothstep(.62,.89,.48*a.g+.33*b.g+.4*c.b+.18*foot+.39*grit);
    paint = mix(paint,vec3(.149,.064,.024)*(.65+b.b),rust);
    roughnessFactor += .3*rust;
    metalnessFactor *= 1.-.95*rust;
    relief += rust*.00061;
  #elif defined(AGE_CONCRETE)
    // Exposed cement and eroded pores.
    float pits = 1.-smoothstep(.015,.295,b.r);
    paint *= 1. + .16*(a.b-.5) - .52*pits;
    relief -= .0015*pits;
  #endif

  paint *= max(.19, 1.04 + patina*(.69*grit - .75*wallStain - .19*damp
                    - .17*smoothstep(.49,.85,a.g) + .27*(.5-cloud)));
  float moss = smoothstep(.57,.81,.49*a.b+.33*b.b+.19*c.b+.19*b.g+.34*grit);
  float growth = clamp((.85*foot+.19*wallStain)*moss*patina,0.,.9);
  if (horizontal) growth *= .43;
  paint = mix(paint,vec3(.051,.072,.023)*(.54+1.07*b.r),growth);
  relief += .0015*growth;
  diffuseColor.rgb = max(paint,vec3(.0002));
  roughnessFactor = clamp(roughnessFactor + .23*grit + .16*wallStain - .21*damp, .21,.98);
  normal = ageBump(-vViewPosition,normal,relief);
}
`;

function buildWall(kind, color, texture) {
  const age = ages[kind];
  const mat = new THREE.MeshStandardMaterial({ color, roughness: age.roughness, metalness: age.metalness });
  mat.name = 'wall-' + kind;
  mat.defines = {
    ['AGE_' + kind.toUpperCase()]: 1,
    AGE_DEPTH: age.relief.toFixed(6),
    AGE_STAIN: age.stains.toFixed(3),
  };
  mat.onBeforeCompile = shader => {
    shader.uniforms.ageTexture = { value: texture };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + sig)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + applyAge);
  };
  mat.customProgramCacheKey = () => 'after-rain/' + kind;
  return mat;
}

export async function makeSurfaces() {
  const loader = new THREE.TextureLoader();
  const load = async (src, name, srgb = false) => {
    const t = await loader.loadAsync(src);
    t.name = name;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = name === 'weather' ? 4 : 8;
    return t;
  };
  const [asphalt,relief,wet,weather] = await Promise.all([
    load(asphaltURL,'asphalt',true), load(reliefURL,'relief'),
    load(wetURL,'wet'), load(weatherURL,'weather'),
  ]);
  const cache = new Map();
  return {
    // asphalt: sRGB 6 m square. relief: tangent XYZ and perceptual roughness, 6 m.
    // wet: pool depth, repair patches, long fissures. 12 m square, threshold .59.
    road: { asphalt, relief, wet },
    wall(kind, color) {
      if (!Object.hasOwn(ages,kind)) throw new Error('Unknown surface ' + kind);
      const key = kind + ':' + new THREE.Color(color).getHexString();
      if (!cache.has(key)) cache.set(key,buildWall(kind,color,weather));
      return cache.get(key);
    },
  };
}
