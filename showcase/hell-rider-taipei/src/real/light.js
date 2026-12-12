import * as THREE from 'three';

// The visible dome uses the cloud band only. 101 and the basin below the
// clouds are actual geometry, so the tower can't repeat when turning around.
export function createLight(scene) {
  const clouds = new THREE.TextureLoader().load('./real/sky.webp');
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = clouds;
  const sun = new THREE.DirectionalLight(0xffe1bd, 2.84);
  const hemi = new THREE.HemisphereLight(0xdceaff, 0xb29b88, 1.56);
  sun.position.set(84, 76, 39);
  scene.add(hemi, sun, sun.target);
  const uniforms = {
    clouds: { value: clouds },
    tint: { value: new THREE.Color() },
    haze: { value: scene.fog.color },
    beam: { value: sun.position.clone().normalize() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        vec4 pos = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position = pos.xyww;
      }`,
    fragmentShader: `
      uniform sampler2D clouds;
      uniform vec3 tint, haze, beam;
      varying vec3 dir;
      void main() {
        vec3 d = normalize(dir);
        float h = max(0.,d.y);
        float u = atan(d.z,d.x) / 6.2831853;
        // Mirror the eastern cloud band smoothly around the whole dome.
        float f = .5 + .5*sin(u*12.56637 - .38);
        float v = .20 + .87*h;
        float t = .53 + f*.46;
        vec3 col = texture2D(clouds, vec2(t, v)).rgb;
        col = mix(col, vec3(.14,.27,.45), smoothstep(.65,1.,h));
        col *= tint;
        col = mix(haze, col, smoothstep(.0,.19,h));
        float l = max(0.,dot(d, beam));
        col += vec3(1.,.72,.43) * (.25*pow(l,7.) + .57*pow(l,90.) + 1.7*pow(l,1000.));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), material);
  sky.name = '雨後雲層';
  sky.frustumCulled = false;
  sky.renderOrder = -5;
  scene.add(sky);
  const day = new THREE.Color(0xd3dce0), evening = new THREE.Color(0xa8b5c7);
  function update(ev) {
    scene.fog.color.copy(day).lerp(evening, ev);
    scene.fog.density = .00325 + ev*.00045;
    scene.environmentIntensity = .61 - .19*ev;
    uniforms.tint.value.setRGB(1.1-.32*ev, 1.08-.4*ev, 1.12-.28*ev);
    sun.intensity = 2.84 - 1.31*ev;
    hemi.intensity = 1.56 - .26*ev;
  }
  update(0);
  return { sky, sun, hemi, update };
}
