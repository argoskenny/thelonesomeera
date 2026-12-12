import * as THREE from 'three';
import { buildCity } from './city.js';
import { createTraffic } from './traffic.js';
import { trafficBoomLimits } from './chase-camera.js';
import { makePlayer, animatePlayer } from './vehicles.js';
import { Solids } from './shift.js';
import { createSurvey } from './survey.js';
import { contactGradient } from './real/traffic-art.js';
import * as photoRider from './real/rider.js';
import { createFilm } from './real/film.js';
import { createLight } from './real/light.js';
import { updateRoad, disposeRoad } from './real/road.js';
import * as classicWorld from './world.js';

const daylight = new THREE.Color(0xe5cfb9),
  twilight = new THREE.Color(0xb3b6c7);
const zenithDay = new THREE.Color(0x70b5d3),
  zenithLate = new THREE.Color(0x767aa2);
const horizonDay = new THREE.Color(0xffcfa4),
  horizonLate = new THREE.Color(0xe9a58f);
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function skyDome(scene) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: zenithDay.clone() }, rim: { value: horizonDay.clone() } },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;uniform vec3 top;uniform vec3 rim;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(dir); float h=max(0.,d.y);vec3 col=mix(rim,top,smoothstep(0.,.48,h));
    vec2 p=d.xz/max(.07,h)*1.25;float clouds=noise(p*vec2(1.1,2.5))*.65+noise(p*vec2(2.2,5.))*.28+noise(p*6.)*.07;
    col=mix(col,vec3(1.,.82,.69),smoothstep(.54,.72,clouds)*smoothstep(.045,.21,h)*.55);
    float sun=dot(d,normalize(vec3(-.65,.33,.61)));col+=vec3(1.,.62,.27)*(.2*pow(max(sun,0.),32.)+.7*smoothstep(.9986,.9990,sun));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(580, 24, 12), material);
  sky.renderOrder = -5;
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}
function targetSign() {
  const group = new THREE.Group();
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 2.35, 32),
    new THREE.MeshBasicMaterial({
      color: 0xff803d,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.11;
  group.add(halo);
  const pins = [];
  for (const [label, color] of [
    ['取餐', '#ff633a'],
    ['送達', '#007b71'],
  ]) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 152;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#172728';
    ctx.fillRect(6, 9, 244, 108);
    ctx.fillStyle = color;
    ctx.fillRect(11, 13, 234, 99);
    ctx.fillStyle = '#fff2d7';
    ctx.font = 'bold 66px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 65);
    ctx.beginPath();
    ctx.moveTo(101, 113);
    ctx.lineTo(155, 113);
    ctx.lineTo(128, 144);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    pin.scale.set(4.45, 2.65, 1);
    group.add(pin);
    pins.push(pin);
  }
  return { group, halo, pins };
}
function routeArrows(scene) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.0);
  shape.lineTo(-0.64, 0.24);
  shape.lineTo(-0.48, 0.05);
  shape.lineTo(-0.17, 0.34);
  shape.lineTo(-0.17, -0.65);
  shape.lineTo(0.17, -0.65);
  shape.lineTo(0.17, 0.34);
  shape.lineTo(0.48, 0.05);
  shape.lineTo(0.64, 0.24);
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  const marks = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: 0xffd36c,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    72,
  );
  marks.frustumCulled = false;
  marks.count = 0;
  scene.add(marks);
  const obj = new THREE.Object3D();
  return function draw(points) {
    let n = 0,
      along = 5;
    for (let i = 1; i < points.length && n < 72; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b.x - a.x,
        dz = b.z - a.z,
        d = Math.hypot(dx, dz);
      if (!d) continue;
      for (; along < d && n < 72; along += 6.5) {
        const f = along / d;
        obj.position.set(a.x + dx * f, 0.13, a.z + dz * f);
        obj.rotation.y = -Math.atan2(dx, -dz);
        obj.updateMatrix();
        marks.setMatrixAt(n++, obj.matrix);
      }
      along -= d;
    }
    marks.count = n;
    marks.instanceMatrix.needsUpdate = true;
  };
}
export function makeView(canvas, { world = classicWorld, buildScene = buildCity, makeSimulation, realistic = false } = {}) {
  const { bounds } = world;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xffdbb3);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xe5cfb9, 0.0029);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.13, world === classicWorld ? 780 : 3600);
  const film = realistic ? createFilm() : null;
  const light = realistic ? createLight(scene) : null;
  const sun = light?.sun ?? new THREE.DirectionalLight(0xffdfbd, 2.25);
  if (!realistic) {
    sun.position.set(-65, 85, -45);
    scene.add(new THREE.HemisphereLight(0xe2eef1, 0xa7b4a7, 1.57), sun, sun.target);
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -67, right: 67, top: 67, bottom: -67, near: 3, far: 240 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.042;
  sun.shadow.bias = -0.00014;
  // Static streets keep their shadow map between frames. Contact shadows follow the fleet independently.
  renderer.shadowMap.autoUpdate = false;
  let shadowX = Infinity,
    shadowZ = Infinity,
    shadowOverview = false;
  const sky = light?.sky ?? skyDome(scene);
  const city = buildScene(scene, { realistic }),
    solids = city.solids ?? new Solids(city.colliders);
  const survey = createSurvey(canvas, solids, world),
    traffic = createTraffic(scene, 417, makeSimulation?.(world, solids), realistic);
  const bike = realistic ? photoRider.makePlayer() : makePlayer();
  const poseRider = realistic ? photoRider.animatePlayer : animatePlayer;
  bike.traverse((o) => {
    o.castShadow = false;
    o.receiveShadow = true;
  });
  scene.add(bike);
  const contactShadow = new THREE.Mesh(
    realistic ? new THREE.PlaneGeometry(2, 2) : new THREE.CircleGeometry(1, 12),
    new THREE.MeshBasicMaterial({
      color: realistic ? 0x100e18 : 0x382f39, transparent: true, opacity: realistic ? 0.55 : 0.23,
      map: realistic ? contactGradient() : null, depthWrite: false,
    }),
  );
  contactShadow.geometry.rotateX(-Math.PI / 2);
  if (realistic) contactShadow.scale.set(0.52, 1, 1.16);
  else contactShadow.scale.set(0.69, 1, 1.36);
  scene.add(contactShadow);
  const marker = targetSign();
  scene.add(marker.group);
  const setArrows = routeArrows(scene);
  const camPos = new THREE.Vector3(),
    target = new THREE.Vector3(),
    look = new THREE.Vector3();
  let boomLength = 0;
  let heading = 0,
    smoothSpeed = 0,
    route = null,
    stage = null,
    lastW = 0,
    lastH = 0,
    lastQ = '',
    lastPortrait = false;
  function renderFrom(eye, s, instant) {
    sky.position.copy(eye.position);
    if (realistic) updateRoad(city.roadSkin, {
      renderer, scene, camera: eye, high: s.settings.quality === 'high',
      survey: s.survey, time: s.shiftTime, instant,
    });
    if (film && s.settings.quality === 'high' && !s.survey) film.draw(renderer, scene, eye);
    else renderer.render(scene, eye);
  }
  function draw(s, dt, instant = false, braking = false) {
    city.updateSignals?.(traffic.time);
    const p = s.player,
      w = canvas.clientWidth,
      h = canvas.clientHeight,
      portrait = w / h < 0.8;
    if (w !== lastW || h !== lastH || s.settings.quality !== lastQ) {
      // Limit the multisampled colour and depth targets on large Retina displays.
      const maxRatio = realistic ? Math.min(1.5, Math.sqrt(3200000 / (w * h))) : 1.5;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxRatio, s.settings.quality === 'low' ? 0.85 : 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      lastW = w;
      lastH = h;
      lastQ = s.settings.quality;
    }
    const time = s.shiftTime,
      ev = 0.5 - 0.5 * Math.cos(time / 85);
    if (light) light.update(ev);
    else {
      sky.material.uniforms.top.value.copy(zenithDay).lerp(zenithLate, ev);
      sky.material.uniforms.rim.value.copy(horizonDay).lerp(horizonLate, ev);
      scene.fog.color.copy(daylight).lerp(twilight, ev);
      sun.intensity = lerp(2.25, 1.35, ev);
      scene.fog.density = world === classicWorld ? 0.0029 : 0.00115;
    }
    const high = s.settings.quality === 'high';
    if (high !== sun.castShadow) {
      sun.castShadow = high;
      renderer.shadowMap.enabled = high;
      shadowX = Infinity;
    }
    const shadowOrigin = s.survey
      ? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 }
      : p;
    if (
      high &&
      (instant ||
        shadowOverview !== s.survey ||
        Math.hypot(shadowX - shadowOrigin.x, shadowZ - shadowOrigin.z) > 17)
    ) {
      shadowX = Math.round(shadowOrigin.x);
      shadowZ = Math.round(shadowOrigin.z);
      shadowOverview = s.survey;
      const span = s.survey ? Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) * 0.55 : 67,
        scale = s.survey ? span / 68 : 1;
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
        far: s.survey ? 240 * scale : 240,
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.target.position.set(shadowX, 0, shadowZ);
      if (realistic) sun.position.set(shadowX + 84 * scale, 76 * scale, shadowZ + 39 * scale);
      else sun.position.set(shadowX - 69 * scale, 94 * scale, shadowZ - 53 * scale);
      renderer.shadowMap.needsUpdate = true;
    }
    bike.position.set(p.x, 0.02, p.z);
    bike.rotation.y = -p.heading;
    poseRider(bike, { speed: p.speed, steer: p.steer, lean: p.lean, time, braking });
    bike.visible = !(s.hit > 0.12 && Math.floor(s.hit * 12) % 2 === 1);
    contactShadow.position.set(p.x, 0.085, p.z);
    contactShadow.rotation.y = -p.heading;
    const stop = s.target();
    marker.group.visible = s.order.stage !== 'offer';
    marker.group.position.set(stop.x, 0, stop.z);
    marker.halo.material.color.setHex(s.order.stage === 'drop' ? 0x75e8ba : 0xff9d47);
    const signScale = THREE.MathUtils.clamp(Math.hypot(p.x - stop.x, p.z - stop.z) / 18, 0.55, 1);
    marker.pins.forEach((pin, i) => {
      pin.scale.set(4.45 * signScale, 2.65 * signScale, 1);
      pin.visible = (s.order.stage === 'drop' ? 1 : 0) === i;
      pin.position.y = 3.6 + 0.25 * Math.sin(time * 3.5);
    });
    if (route !== s.route || stage !== s.order.stage) {
      route = s.route;
      stage = s.order.stage;
      setArrows(stage === 'offer' ? [] : route);
    }
    if (s.survey) {
      if (!survey.active) {
        survey.enter(camera);
      }
      survey.draw(camera, dt);
      const surveyDistance = camera.position.distanceTo(survey.focus);
      scene.fog.density = Math.min(0.00085, 0.55 / Math.max(1, surveyDistance));
      if (city.update(dt, time, survey.focus, { overview: true }) && high) renderer.shadowMap.needsUpdate = true;
      traffic.present(null, camera);
      renderFrom(camera, s, instant);
      return;
    }
    if (survey.active) {
      survey.leave();
      instant = true;
    }
    if (city.update(dt, time, p) && high) renderer.shadowMap.needsUpdate = true;
    if (instant) {
      heading = p.heading;
      smoothSpeed = Math.abs(p.speed);
    }
    const ease = (rate) => (instant ? 1 : 1 - Math.exp(-rate * dt));
    heading += wrap(p.heading - heading) * ease(7);
    smoothSpeed = lerp(smoothSpeed, Math.abs(p.speed), ease(4));
    const fx = Math.sin(heading),
      fz = -Math.cos(heading),
      boom = (portrait ? 7.4 : realistic ? 5.1 : 5.75) + smoothSpeed * 0.073;
    let clear = boom;
    const eye = portrait ? 3.75 : realistic ? 2.64 : 3.25;
    const nearby = solids.heightAt ? [] : solids.around(p.x, p.z, boom + 1);
    for (let d = 0.55; d <= boom; d += 0.32) {
      const x = p.x - fx * d,
        z = p.z - fz * d,
        y = 1.15 + ((eye - 1.15) * d) / boom;
      let blocked = solids.heightAt ? solids.heightAt(x, z, 0.22) > y - 0.2 : false;
      for (const b of nearby) {
        if (
          (b.h ?? (b.w * b.d > 8 ? 12 : 1.5)) > y - 0.2 &&
          Math.abs(b.x - x) < b.w / 2 + 0.22 &&
          Math.abs(b.z - z) < b.d / 2 + 0.22
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) {
        clear = Math.max(0.7, d - 0.35);
        break;
      }
    }
    const trafficLimit = trafficBoomLimits(traffic.actors, p, fx, fz, boom, eye, traffic.geometryFor);
    clear = Math.min(clear, trafficLimit.clear);
    // Move ahead of an approaching roof, retreat smoothly once the vehicle clears,
    // and clamp immediately if a corner has already entered the camera sight line.
    const desired = Math.min(clear, trafficLimit.approaching);
    boomLength = Math.min(
      clear,
      instant ? desired : lerp(boomLength, desired, ease(desired < boomLength ? 12 : 3.8)),
    );
    const compression = 1 - Math.min(1, boomLength / 3.2);
    const shake = s.settings.shake ? s.hit * s.hit : 0;
    camPos.set(
      p.x - fx * boomLength + Math.sin(time * 74) * shake * 0.11,
      Math.max(trafficLimit.pivotRoof, 1.15 + ((eye - 1.15) * boomLength) / boom + compression * 1.2) +
        Math.cos(time * 52) * shake * 0.07,
      p.z - fz * boomLength,
    );
    // Calculate the boom from the current rider every frame so a lagging camera cannot cross a corner.
    camera.position.copy(camPos);
    const focusDistance = (5.2 + smoothSpeed * 0.12) * (1 - 0.65 * compression);
    const aimHeight = realistic && !portrait ? 1.7 - 0.3 * compression : 2.02 - 0.62 * compression;
    target.set(p.x + fx * focusDistance, aimHeight, p.z + fz * focusDistance);
    if (instant || lastPortrait !== portrait) look.copy(target);
    else look.lerp(target, ease(12));
    camera.lookAt(look);
    camera.rotateZ(s.settings.shake ? -p.lean * 0.045 : 0);
    const fov = (portrait ? 67 : 60) + Math.min(smoothSpeed * 0.34, 7);
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    lastPortrait = portrait;
    traffic.present(p, camera);
    renderFrom(camera, s, instant);
  }
  function dispose() {
    survey.dispose();
    film?.dispose();
    if (realistic) disposeRoad(city.roadSkin);
    const resources = new Set([scene.environment, sun.shadow]);
    scene.traverse((object) => {
      if (object.isInstancedMesh) resources.add(object);
      if (object.geometry) resources.add(object.geometry);
      if (!object.material) return;
      resources.add(object.material);
      if (object.material.map) resources.add(object.material.map);
    });
    for (const resource of resources) resource?.dispose();
    // Both editions reuse this canvas and its context. Restore the depth mask
    // before the next renderer clears its first shadow map.
    renderer.resetState();
    renderer.dispose();
  }
  return { renderer, scene, camera, traffic, solids, survey, streaming: city.streaming, updateCity: city.update, draw, renderFrom, dispose, realistic };
}
