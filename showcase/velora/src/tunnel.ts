// Analytic intersection with a chamfered tunnel. The road uses a reflected
// ray in the same cross-section, so all the light strips and their wet
// reflections stay registered throughout the chase. Colours are display RGB.
export const tunnel = /* glsl */ `
float tnHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float tnNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(tnHash(i), tnHash(i + vec2(1., 0.)), f.x),
             mix(tnHash(i + vec2(0., 1.)), tnHash(i + 1.), f.x), f.y);
}

// Convolve a repeating interval with a box shutter in longitudinal metres.
// At the vanishing point integrate a complete cycle to suppress moire.
float tnPulse(float z, float period, float lengthOn, float blur) {
  float d = abs(mod(z + .5 * period, period) - .5 * period);
  float width = min(period * .5, blur);
  float span = .5 * lengthOn;
  float coverage = clamp((span + width - d) / (2. * width), 0., min(1., span / width));
  coverage += clamp((span + width + d - period) / (2. * width), 0., 1.);
  return mix(coverage, lengthOn / period, smoothstep(.24, .5, blur / period));
}

float tnEdge(float d, float radius, float aa) {
  return (1. - smoothstep(radius - aa, radius + aa, abs(d))) * min(1., radius / aa);
}

// Hot ceramic core, narrow optical scatter and a much softer spill.
// Broader lobes on the road trade peak brightness for a longer reflection.
float tnLamp(float d, float r, float aa) {
  float a = abs(d);
  float spread = r + aa;
  return 1.31 * tnEdge(a, r, aa)
    + .47 * exp2(-a / (spread * 1.36)) * r / spread
    + .16 * exp2(-a / (r * 8. + aa));
}

vec3 tunnelScene(vec3 ro, vec3 rd, float time) {
  const vec3 xenon = vec3(.89, .945, 1.);
  const vec3 signal = vec3(1., .158, .042);
  const vec3 zinc = vec3(.78, .845, .94);
  const float halfSpan = 8.6;
  const float height = 6.2;
  const float chamfer = 12.35;
  float travel = mod(time * 80., 4800.);
  float wall = (halfSpan - ro.x * sign(rd.x)) / max(abs(rd.x), .00001);
  float ground = max(.0001, ro.y) / max(-rd.y, .00001);
  bool road = rd.y < 0. && ground < wall && ground < 660.;
  vec3 eye = ro;
  vec3 ray = rd;
  vec3 asphalt = vec3(0.);
  float wet = 0.;
  float rough = 0.;

  if (road) {
    vec2 p = ro.xz + ground * rd.xz;
    p.y += travel;
    float x = abs(p.x);
    float blur = .66 + ground * ground * .00092;
    float aa = .005 + ground * .0011;
    // The aggregate is stretched longitudinally by shutter motion. Fine
    // breakup decays with distance so the grazing angle stays stable.
    float aggregate = tnNoise(p * vec2(69., 1.37)) - .5;
    float patches = tnNoise(p * vec2(3.7, .105));
    float streaks = tnNoise(p * vec2(17., .44)) - .5;
    float nearRoad = 1. - smoothstep(8., 45., ground);
    float rut = tnEdge(abs(mod(p.x + 1.9, 3.8) - 1.9) - .84, .24, .23);
    float lightPool = tnPulse(p.y, 16., 10., blur + 3.7);
    float white = (tnEdge(x - 1.9, .071, aa) + tnEdge(x - 5.7, .071, aa))
      * tnPulse(p.y + 2., 12., 4.8, blur);
    white += tnEdge(x - 7.92, .084, aa);
    float specks = tnPulse(p.y - 1.9, 12., .25, blur) * tnEdge(x - 2.07, .047, aa);
    float base = .054 + .031 * lightPool + .027 * patches
      + nearRoad * (.065 * aggregate + .061 * streaks) - .014 * rut;
    asphalt = zinc * base + xenon * (white * (.34 + .15 * lightPool + aggregate * .14) + specks);
    asphalt += signal * (.13 * exp2(-abs(x - 8.25) * 1.27));
    asphalt *= 1. - .64 * smoothstep(8.12, 8.6, x);
    // Fold the incident ray about y=0, then perturb only the reflected
    // direction. The mirrored origin keeps the projection correct.
    eye.y = -eye.y;
    ray.y = -ray.y;
    ray.xy += nearRoad * vec2(.011 * aggregate + .009 * streaks, .027 * streaks + .016 * aggregate);
    ray.y = max(.00001, ray.y);
    rough = .104 + .21 * patches + .08 * streaks;
    wet = (.24 + .48 * pow(max(0., 1. - abs(rd.y)), 4.))
      * (.65 + .38 * patches + nearRoad * (.42 * aggregate + .23 * streaks)) * (1. - .56 * white);
    wall = (halfSpan - eye.x * sign(ray.x)) / max(abs(ray.x), .00001);
  }

  // Account for both bevels even if the camera looks across the centreline.
  float top = (height - eye.y) / max(ray.y, .00001);
  float cornerL = (chamfer - eye.y + eye.x) / max(ray.y - ray.x, .00001);
  float cornerR = (chamfer - eye.y - eye.x) / max(ray.y + ray.x, .00001);
  float bevel = min(cornerL, cornerR);
  float distanceHit = clamp(min(wall, min(top, bevel)), 0., 660.);
  vec3 p = eye + ray * distanceHit;
  float x = abs(p.x);
  float y = p.y;
  float z = p.z + travel;
  float aa = .005 + .00138 * distanceHit + rough;
  float blur = .63 + .00053 * distanceHit * distanceHit + 3.5 * rough;
  float u = wall < min(top, bevel) ? y : (top < bevel ? x : y - 3.75);
  float bays = tnPulse(z, 16., 10., blur + 1.4);
  float seam = tnPulse(z + 4., 8., .156, blur);
  float bridge = tnPulse(z + 8., 32., .98, blur);
  float concrete = tnNoise(vec2(u * 6.1, z * .46)) - .5;
  float pores = tnNoise(vec2(u * 64., z * .95)) - .5;
  float variation = (.031 * concrete + .021 * pores) * (1. - smoothstep(22., 80., distanceHit));
  float panel = .92 - .76 * seam - .5 * bridge;
  vec3 finish;
  vec3 emit;

  if (wall <= min(top, bevel)) {
    float course = abs(mod(y + .39, .78) - .39);
    float divider = tnEdge(course, .012, aa);
    float lower = 1. - smoothstep(.84, .9, y);
    float duct = tnEdge(y - 1.26, .216, aa);
    float coping = tnEdge(y - 3.44, .128, aa);
    float rib = tnPulse(z + 8.7, 32., .17, blur);
    float stone = (.113 + .068 * bays + .045 * lower + variation)
      * (1. - .5 * divider - .58 * duct - .53 * coping);
    stone += .057 * tnEdge(y - .91, .035, aa) + .045 * tnEdge(y - 3.31, .021, aa);
    stone *= smoothstep(.015, .52, y);
    finish = zinc * (stone * panel + rib * .13);
    // A recessed hazard rail, short white barrier reflectors and high
    // service lighting travel at distinct cadences.
    float red = tnPulse(z - 1.8 * sign(p.x), 32., 23.5, blur);
    float rail = tnLamp(y - 1.265, .061, aa) * (.13 + .87 * red);
    rail += .47 * tnLamp(y - 1.131, .018, aa) * red;
    float white = tnLamp(y - .52, .042, aa) * tnPulse(z, 8., 1.95, blur);
    white += .77 * tnLamp(y - 3.44, .051, aa) * tnPulse(z + 2., 32., 16., blur);
    emit = signal * rail + xenon * white;
  } else if (bevel < top) {
    // The 45-degree haunch has dark metal baffles and long satin insets.
    float s = y - (chamfer - halfSpan);
    float grooves = tnEdge(mod(s + .071, .142) - .071, .02, aa);
    float trim = tnEdge(s - .115, .055, aa) + tnEdge(s - 2.315, .035, aa);
    finish = zinc * ((.084 + .084 * bays + variation) * (1. - .39 * grooves) + trim * .109) * panel;
    emit = xenon * (.31 * tnLamp(s - 1.43, .053, aa) * tnPulse(z - 4., 16., 10.5, blur));
  } else {
    float well = tnEdge(x - 2.48, .39, aa) + tnEdge(x - 5.58, .215, aa);
    float grooves = tnEdge(mod(x + .515, 1.03) - .515, .019, aa);
    finish = zinc * (.075 + .055 * bays + variation) * panel * (1. - .7 * well - .25 * grooves);
    float lamps = tnPulse(z, 16., 11., blur);
    float outer = tnPulse(z + 4., 32., 24., blur);
    float strip = tnLamp(x - 2.48, .148, aa) * lamps;
    strip += tnLamp(x - 5.58, .067, aa) * outer * .82;
    emit = xenon * strip;
  }

  float depth = road ? ground : distanceHit;
  float mist = 1. - exp2(-.011 * depth);
  float horizon = exp2(-58. * dot(rd.xy, rd.xy));
  vec3 haze = vec3(.105, .131, .175) + xenon * (.39 * horizon * horizon);
  vec3 scene = finish + emit;
  if (road) scene = asphalt + wet * (finish * .56 + emit);
  return mix(scene, haze, mist);
}
`
