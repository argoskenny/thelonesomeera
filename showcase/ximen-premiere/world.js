import * as THREE from 'three';
import { RADIUS, LL, SITES, createPlanet } from './planet.js';
import { projectionAssistant } from './assistant-model.js';
import { makeNavigator } from './route.js';

const NORTH = new THREE.Vector3(0, 1, 0);
const ORIGIN = new THREE.Vector3();
const SITE = new Map(SITES.map((site) => [site.id, site]));
const WALK_HEIGHT = RADIUS + 0.125;
const INTERACT = 3.0;
const skyColors = {
  day: {
    high: '#75b8cc',
    horizon: '#f3deb7',
    sun: '#ffe4ae',
    key: '#fff0cd',
    fill: '#d1e9f3',
    ground: '#b29691',
    rim: '#ffbe8d',
    keyPower: 2.35,
  },
  dusk: {
    high: '#645b90',
    horizon: '#f6a479',
    sun: '#ffd994',
    key: '#ffcc9c',
    fill: '#c7cadf',
    ground: '#af807b',
    rim: '#ff9d75',
    keyPower: 2.12,
  },
  night: {
    high: '#16213f',
    horizon: '#43506a',
    sun: '#c4ebf5',
    key: '#c4dcff',
    fill: '#aabfdb',
    ground: '#8a737e',
    rim: '#f0a29b',
    keyPower: 1.26,
  },
};

function skyDome() {
  return new THREE.Mesh(
    new THREE.SphereGeometry(180, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        localUp: { value: NORTH.clone() },
        high: { value: new THREE.Color() },
        horizon: { value: new THREE.Color() },
        sunTint: { value: new THREE.Color() },
        night: { value: 0 },
      },
      vertexShader: `varying vec3 pos;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.);
      pos = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
      fragmentShader: `varying vec3 pos;
    uniform vec3 localUp, high, horizon, sunTint;
    uniform float night;
    float hash(vec2 p) {return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);}
    float cloudBank(vec2 p, float radius) {
      float lobes = length((p - vec2(-0.25,0.0))/vec2(0.45,0.22));
      lobes = min(lobes,length((p - vec2(0.13,0.10))/vec2(0.32,0.28)));
      lobes = min(lobes,length((p - vec2(0.46,-0.01))/vec2(0.38,0.15)));
      return (1.0-smoothstep(radius-.04,radius+.04,lobes)) * smoothstep(-0.17,-0.115,p.y);
    }
    void main() {
      vec3 ray = normalize(pos - cameraPosition);
      float elevation = dot(ray, localUp);
      vec3 col = mix(horizon, high, smoothstep(-0.12, 0.57, elevation));
      vec3 axis = abs(localUp.y) > 0.99 ? vec3(0.,0.,1.) : vec3(0.,1.,0.);
      vec3 east = normalize(cross(axis,localUp));
      vec3 north = cross(localUp,east);
      float angle = atan(dot(ray,east),dot(ray,north));
      float clouds = 0.;
      for(int i=0;i<6;i++){
        float idx=float(i);
        float wind=angle-idx*1.047-0.32*sin(idx*4.1);
        float longitude=atan(sin(wind),cos(wind));
        vec2 cell=vec2(longitude/(0.34+0.15*cos(idx*1.7)),(elevation-(0.16+0.08*sin(idx*2.8)))/0.23);
        clouds=max(clouds,cloudBank(cell,1.0));
      }
      col = mix(col, mix(horizon,sunTint,0.42)*mix(1.13,0.70,night), clouds*mix(0.67,0.26,night));
      vec3 sun = normalize(vec3(-0.7,0.28,0.92));
      float sd = max(0., dot(ray, sun));
      col = mix(col, sunTint, 0.22 * pow(sd, 10.) + 0.65 * smoothstep(0.997, 0.998, sd));
      vec2 stars = vec2(atan(ray.z,ray.x)*71., asin(clamp(ray.y,-1.,1.))*71.);
      float seed = hash(floor(stars));
      float spark = 1.-smoothstep(0.025,0.10,length(fract(stars)-0.5));
      col += 0.72 * night * step(0.88,seed) * spark * smoothstep(-0.06,0.35,elevation);
      gl_FragColor = vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    })
  );
}

function tangentToward(from, to, out) {
  return out.copy(to).addScaledVector(from, -to.dot(from)).normalize();
}

function isTextField(target) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export function createWorld({
  canvas,
  onNear,
  onArrive,
  onMove,
  onMarker,
  onPins,
  onPlayerPin,
  onRouteError,
  onContextLost,
  onContextRestored,
} = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(41, 1, 0.1, 350);
  const orbit = { longitude: -12, latitude: -8, zoom: 1 };
  const composed = { x: 0.5, y: 0.5, scale: 1 };
  const planet = createPlanet();
  scene.add(planet.group);
  const actor = projectionAssistant();
  actor.group.scale.setScalar(0.83);
  scene.add(actor.group);
  const dome = skyDome();
  dome.renderOrder = -1000;
  scene.add(dome);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb79c8c, 1.9);
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(-38, 48, 55);
  const rim = new THREE.DirectionalLight(0xffd3b0, 1.45);
  rim.position.set(38, 22, -39);
  const streetFill = new THREE.DirectionalLight(0xfff1d5, 0);
  scene.add(hemi, key, rim, streetFill);
  // The architecture is stationary. One shadow bake gives awnings, eaves
  // and whole blocks contact shadows without redrawing the map as we walk.
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 8, far: 150 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00025;
  planet.group.traverse((obj) => {
    if (!obj.isMesh || (planet.orbitArt && planet.orbitArt.getObjectById(obj.id))) return;
    obj.castShadow = obj.isInstancedMesh || obj.geometry.type === 'IcosahedronGeometry';
    obj.receiveShadow = true;
  });
  renderer.shadowMap.needsUpdate = true;
  const skyLight = dome.material.uniforms;
  const normal = SITE.get('exit').point.clone(),
    heading = new THREE.Vector3(),
    facing = new THREE.Vector3();
  const eye = new THREE.Vector3(),
    focus = new THREE.Vector3(),
    cameraUp = new THREE.Vector3();
  const direction = new THREE.Vector3(),
    side = new THREE.Vector3(),
    step = new THREE.Vector3();
  const prev = new THREE.Vector3(),
    upRotation = new THREE.Quaternion();
  const axis = new THREE.Vector3(),
    tmp = new THREE.Vector3();
  const pose = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    desiredQ = new THREE.Quaternion();
  const projection = new THREE.Vector3(),
    looking = new THREE.Vector3(),
    currentRay = new THREE.Vector3();
  const joy = { x: 0, y: 0 },
    keys = new Set(),
    pointers = new Map();
  const findRoute = makeNavigator(RADIUS, (point) => planet.canWalk(point, 0.32), planet.roadDistance);
  let map = true,
    initialized = false,
    frozen = false,
    reduced = false,
    quality = false,
    autoLow = false;
  let near,
    district,
    markerSite,
    guiding = null,
    route = [],
    speed = 0;
  let pitch = 0.44,
    distanceScale = 1,
    pinchDistance = 0;
  let lastFrame = 0,
    lastPins = 0,
    lastSize = '',
    raf = 0,
    seconds = 0,
    lowFrames = 0,
    qualityTime = 0,
    disposed = false;
  let width = 1,
    height = 1,
    contextLost = false,
    liveScreen = false;
  const cleanup = new AbortController();
  const listen = (target, event, handler, options = {}) =>
    target.addEventListener(event, handler, { ...options, signal: cleanup.signal });

  function setTime(mode) {
    const p = skyColors[mode] || skyColors.day;
    skyLight.high.value.set(p.high);
    skyLight.horizon.value.set(p.horizon);
    skyLight.sunTint.value.set(p.sun);
    skyLight.night.value = mode === 'night' ? 1 : 0;
    key.color.set(p.key);
    key.intensity = p.keyPower;
    hemi.color.set(p.fill);
    hemi.groundColor.set(p.ground);
    rim.color.set(p.rim);
    hemi.intensity = mode === 'night' ? 1.25 : 1.92;
    rim.intensity = mode === 'night' ? 0.8 : 1.25;
    planet.setTime(mode);
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, quality || autoLow ? 0.9 : w < 720 ? 1.6 : 1.75);
    const key = w + 'x' + h + '@' + dpr;
    if (key === lastSize) return;
    lastSize = key;
    width = w;
    height = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function nearest() {
    let at = SITES[0],
      score = -2;
    for (const site of SITES) {
      const scoreHere = normal.dot(site.point);
      if (scoreHere > score) {
        at = site;
        score = scoreHere;
      }
    }
    const id = normal.angleTo(at.point) * RADIUS <= INTERACT ? at.id : null;
    if (id !== near) {
      near = id;
      onNear?.(near);
    }
    if (at.id !== district) {
      district = at.id;
      onMove?.(district);
    }
    markerSite = SITE.get(guiding) || (near ? at : null);
  }

  function orientTo(site) {
    tangentToward(normal, site.look, heading);
    if (heading.lengthSq() < 0.1) tangentToward(normal, NORTH, heading);
    facing.copy(heading);
  }

  function restore(id) {
    const site = SITE.get(id);
    if (!site) return;
    guiding = null;
    route = [];
    normal.copy(site.point);
    orientTo(site);
    near = undefined;
    district = undefined;
  }

  function cancelGuide() {
    guiding = null;
    route = [];
  }

  function overview(value) {
    const next = Boolean(value);
    if (map === next) return;
    map = next;
    if (map) {
      cancelGuide();
      // Center the atlas over the player on return, including the far side.
      orbit.longitude = THREE.MathUtils.radToDeg(Math.atan2(normal.x, normal.z));
      orbit.latitude = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(Math.asin(normal.y)) + 8, -75, 75);
      orbit.zoom = 1;
    }
    lastPins = -1;
    if (!map) {
      onPins?.([]);
      onPlayerPin?.({ visible: false });
    }
  }

  function goTo(id) {
    const site = SITE.get(id);
    if (!site) return false;
    const path = findRoute(normal, site.point);
    if (!path.length) {
      onRouteError?.(id);
      return false;
    }
    overview(false);
    guiding = id;
    route = path;
    return true;
  }

  function advance(dt) {
    speed = 0;
    if (map || frozen) return;
    let x =
      joy.x +
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    let y =
      joy.y +
      Number(keys.has('KeyW') || keys.has('ArrowUp')) -
      Number(keys.has('KeyS') || keys.has('ArrowDown'));
    const manual = Math.min(1, Math.hypot(x, y));
    const walking = manual > 0.04;
    let length;
    if (walking) {
      cancelGuide();
      const mag = Math.max(1, Math.hypot(x, y));
      x /= mag;
      y /= mag;
      side.crossVectors(heading, normal).normalize();
      direction.copy(heading).multiplyScalar(y).addScaledVector(side, x).normalize();
      length = dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 6.4 : 4.6) * manual;
    } else if (guiding && route.length) {
      const goal = route[0],
        remaining = normal.angleTo(goal) * RADIUS;
      length = Math.min(remaining, dt * 7.1);
      tangentToward(normal, goal, direction);
      if (remaining <= Math.max(0.025, length)) {
        route.shift();
        if (!route.length) {
          normal.copy(goal);
          const id = guiding;
          cancelGuide();
          orientTo(SITE.get(id));
          nearest();
          onArrive?.(id);
          return;
        }
      }
      // Transport the view along the curve without instant corner rotations.
      if (direction.lengthSq() > 0.01) heading.lerp(direction, 1 - Math.exp(-dt * 5.5)).normalize();
    } else return;
    if (direction.lengthSq() < 0.01) return;

    prev.copy(normal);
    step
      .copy(normal)
      .addScaledVector(direction, length / RADIUS)
      .normalize();
    if (planet.canWalk(step, 0.2)) normal.copy(step);
    else if (walking) {
      // Slide tangentially past shop fronts and corners.
      for (const degrees of [-30, 30, -60, 60, -80, 80]) {
        tmp.copy(direction).applyAxisAngle(prev, THREE.MathUtils.degToRad(degrees));
        step
          .copy(prev)
          .addScaledVector(tmp, (length * Math.cos(THREE.MathUtils.degToRad(degrees))) / RADIUS)
          .normalize();
        if (planet.canWalk(step, 0.2)) {
          normal.copy(step);
          break;
        }
      }
    } else {
      const id = guiding;
      cancelGuide();
      onRouteError?.(id);
      return;
    }
    speed = (prev.angleTo(normal) * RADIUS) / Math.max(0.001, dt);
    upRotation.setFromUnitVectors(prev, normal);
    heading.applyQuaternion(upRotation).projectOnPlane(normal).normalize();
    facing.applyQuaternion(upRotation);
    facing
      .lerp(direction, 1 - Math.exp(-dt * 14))
      .projectOnPlane(normal)
      .normalize();
  }

  function cameraPose(dt) {
    dome.visible = !map;
    if (planet.orbitArt) planet.orbitArt.visible = map;
    skyLight.localUp.value.copy(normal);
    actor.group.position.copy(normal).multiplyScalar(WALK_HEIGHT);
    axis.crossVectors(normal, facing).normalize();
    pose.makeBasis(axis, normal, facing);
    actor.group.quaternion.setFromRotationMatrix(pose);
    actor.animate(dt, speed, reduced);
    if (map) {
      camera.fov = 38;
      const halfFov = THREE.MathUtils.degToRad(camera.fov * 0.5);
      const fit = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect));
      const distance = (RADIUS + 8.7) / Math.sin(fit) / (orbit.zoom * composed.scale);
      eye.copy(LL(orbit.longitude, orbit.latitude)).multiplyScalar(distance);
      focus.copy(ORIGIN);
      cameraUp.copy(NORTH);
      streetFill.intensity = 0;
    } else {
      camera.fov = width < height ? 60 : 54;
      const boom = (width < height ? 5.7 : 6.1) * distanceScale;
      let room = boom * Math.cos(pitch);
      // Check a low boom's projected footprint, so the eye moves forward at a
      // wall while keeping the character head in view.
      for (let u = 0.42; u < room; u += 0.27) {
        step
          .copy(normal)
          .addScaledVector(heading, -u / RADIUS)
          .normalize();
        const boomHeight = 1.18 + (Math.max(0.8, boom * Math.sin(pitch)) * u) / Math.max(0.5, room);
        const unobstructed = planet.cameraClear
          ? planet.cameraClear(step, boomHeight, 0.12)
          : planet.canWalk(step, 0.1);
        if (!unobstructed) {
          room = Math.max(0.55, u - 0.26);
          break;
        }
      }
      const lift = Math.max(0.8, boom * Math.sin(pitch));
      eye
        .copy(normal)
        .multiplyScalar(WALK_HEIGHT + 1.18 + lift)
        .addScaledVector(heading, -room);
      focus
        .copy(normal)
        .multiplyScalar(WALK_HEIGHT + 1.15)
        .addScaledVector(heading, 1.35);
      cameraUp.copy(normal);
      streetFill.position.copy(normal).multiplyScalar(42).addScaledVector(heading, -10);
      streetFill.intensity = skyLight.night.value ? 0.53 : 0.78;
    }
    const alpha = !initialized || reduced ? 1 : 1 - Math.exp(-dt * (map ? 6.1 : 9.6));
    // Interpolate on a spherical shell so returning from the far side never
    // sweeps the camera through the planet interior.
    if (alpha === 1) camera.position.copy(eye);
    else {
      const oldRadius = camera.position.length(),
        newRadius = eye.length();
      currentRay.copy(camera.position).normalize();
      looking.copy(eye).normalize();
      q.setFromUnitVectors(currentRay, looking);
      desiredQ.identity().slerp(q, alpha);
      camera.position
        .copy(currentRay)
        .applyQuaternion(desiredQ)
        .multiplyScalar(THREE.MathUtils.lerp(oldRadius, newRadius, alpha));
    }
    pose.lookAt(eye, focus, cameraUp);
    desiredQ.setFromRotationMatrix(pose);
    camera.quaternion.slerp(desiredQ, alpha);
    camera.updateProjectionMatrix();
    if (map) {
      camera.projectionMatrix.elements[8] = 1 - 2 * composed.x;
      camera.projectionMatrix.elements[9] = 2 * composed.y - 1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    camera.updateMatrixWorld();
    initialized = true;
  }

  function pin(site, isMap) {
    const lift = isMap ? 2.15 : 1.92;
    projection.copy(site.point).multiplyScalar(WALK_HEIGHT + lift);
    const line = tmp.copy(camera.position).sub(projection);
    // Hide far hemisphere pins before their flat DOM labels reach the limb.
    const faceVisible = !isMap || line.dot(site.point) > 0.4;
    projection.project(camera);
    return {
      id: site.id,
      x: ((projection.x + 1) * width) / 2,
      y: ((1 - projection.y) * height) / 2,
      visible:
        faceVisible &&
        Math.abs(projection.x) < 0.98 &&
        Math.abs(projection.y) < 0.98 &&
        projection.z > -1 &&
        projection.z < 1,
    };
  }

  function updatePins(now) {
    if (now - lastPins < 70 && lastPins >= 0) return;
    lastPins = now;
    if (map && onPins) onPins(SITES.map((site) => pin(site, true)));
    if (map && onPlayerPin) onPlayerPin(pin({ id: 'player', point: normal }, true));
    if (!map && markerSite) onMarker?.(pin(markerSite, false));
    else onMarker?.({ id: null, x: 0, y: 0, visible: false });
  }

  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (document.hidden || contextLost) {
      lastFrame = 0;
      return;
    }
    if (frozen && now - lastFrame < 1000 / (liveScreen ? 24 : 12)) return;
    const elapsed = lastFrame ? Math.max(0.001, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    const dt = Math.min(0.085, elapsed);
    seconds += dt;
    resize();
    advance(dt);
    nearest();
    cameraPose(dt);
    if (liveScreen || (!frozen && !reduced)) planet.update(seconds);
    updatePins(now);
    renderer.render(scene, camera);
    if (!quality && !autoLow && !frozen) {
      qualityTime += Math.min(0.4, elapsed);
      if (elapsed > 1 / 24) lowFrames += Math.min(0.4, elapsed);
      if (qualityTime >= 10) {
        if (lowFrames >= 8.5) autoLow = true;
        qualityTime = 0;
        lowFrames = 0;
      }
    }
  }

  function clearInput() {
    keys.clear();
    joy.x = joy.y = 0;
    pointers.clear();
    pinchDistance = 0;
  }

  const controlKeys = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ShiftLeft',
    'ShiftRight',
  ]);
  listen(window, 'keydown', (event) => {
    if (
      map ||
      frozen ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      isTextField(event.target) ||
      !controlKeys.has(event.code)
    )
      return;
    event.preventDefault();
    keys.add(event.code);
  });
  listen(window, 'keyup', (event) => keys.delete(event.code));
  listen(window, 'blur', clearInput);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) clearInput();
  });
  listen(canvas, 'webglcontextlost', (event) => {
    event.preventDefault();
    clearInput();
    contextLost = true;
    onContextLost?.();
  });
  listen(canvas, 'webglcontextrestored', () => {
    contextLost = false;
    lastSize = '';
    onContextRestored?.();
  });
  listen(canvas, 'pointerdown', (event) => {
    if (frozen || event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  function zoom(factor) {
    if (map) orbit.zoom = THREE.MathUtils.clamp(orbit.zoom * factor, 0.72, 1.55);
    else distanceScale = THREE.MathUtils.clamp(distanceScale / factor, 0.67, 1.34);
  }
  listen(canvas, 'pointermove', (event) => {
    const old = pointers.get(event.pointerId);
    if (!old || frozen) return;
    const dx = event.clientX - old.x,
      dy = event.clientY - old.y;
    old.x = event.clientX;
    old.y = event.clientY;
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance > 8 && d > 8) zoom(d / pinchDistance);
      pinchDistance = d;
    } else if (map) {
      orbit.longitude -= dx * 0.28;
      orbit.latitude = THREE.MathUtils.clamp(orbit.latitude + dy * 0.22, -78, 78);
    } else {
      heading.applyAxisAngle(normal, -dx * 0.005).normalize();
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.0038, 0.12, 1.08);
    }
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    pinchDistance = 0;
  };
  listen(canvas, 'pointerup', release);
  listen(canvas, 'pointercancel', release);
  listen(canvas, 'lostpointercapture', release);
  listen(
    canvas,
    'wheel',
    (event) => {
      if (frozen || event.ctrlKey) return;
      event.preventDefault();
      zoom(Math.exp(-THREE.MathUtils.clamp(event.deltaY, -100, 100) * 0.002));
    },
    { passive: false }
  );

  function canCapture(id) {
    const site = SITE.get(id);
    return Boolean(site && !map && normal.angleTo(site.point) * RADIUS <= INTERACT + 0.02);
  }

  function frameShot(id) {
    if (!canCapture(id)) return false;
    orientTo(SITE.get(id));
    pitch = 0.32;
    return true;
  }

  function capture(id) {
    if (!canCapture(id)) return null;
    resize();
    const site = SITE.get(id);
    const lens = new THREE.PerspectiveCamera(id === 'exit' ? 58 : 46, 16 / 9, 0.08, 350);
    const aim = site.look.clone().multiplyScalar(WALK_HEIGHT + (id === 'red' ? 2.55 : 1.1));
    const baseEye = normal.clone().multiplyScalar(WALK_HEIGHT + (id === 'red' ? 1.88 : 2.65));
    const originalEye = baseEye.clone();
    const behind = tangentToward(aim.clone().normalize(), normal, new THREE.Vector3());
    const desired = id === 'red' ? 9.8 : 7.4;
    const retreat = Math.max(0, desired - aim.distanceTo(originalEye));
    const test = new THREE.Vector3();
    for (let d = 0.12; d < retreat + 0.12; d += 0.12) {
      test.copy(baseEye).addScaledVector(behind, Math.min(retreat, d));
      const height = test.length() - RADIUS;
      const free = planet.cameraClear
        ? planet.cameraClear(step.copy(test).normalize(), height, 0.24)
        : planet.canWalk(step.copy(test).normalize(), 0.24);
      if (!free) break;
      originalEye.copy(test);
    }
    lens.position.copy(originalEye);
    lens.up.copy(normal);
    lens.lookAt(aim);
    lens.updateMatrixWorld();
    const photo = document.createElement('canvas');
    photo.width = 720;
    photo.height = 405;
    const out = photo.getContext('2d');
    if (!out) return null;
    const w = Math.min(width, (height * 16) / 9),
      h = Math.min(height, (width * 9) / 16);
    // Capture immediately between renders. preserveDrawingBuffer stays off
    // during play, and the display size never changes when taking a photo.
    try {
      actor.group.visible = false;
      if (planet.orbitArt) planet.orbitArt.visible = false;
      dome.visible = true;
      renderer.setViewport(0, 0, w, h);
      renderer.render(scene, lens);
      const ratio = renderer.getPixelRatio();
      const pixelsW = Math.round(w * ratio),
        pixelsH = Math.round(h * ratio);
      out.drawImage(canvas, 0, canvas.height - pixelsH, pixelsW, pixelsH, 0, 0, 720, 405);
      return photo.toDataURL('image/jpeg', 0.88);
    } finally {
      renderer.setViewport(0, 0, width, height);
      actor.group.visible = true;
      dome.visible = !map;
      renderer.render(scene, camera);
    }
  }

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    cleanup.abort();
    const materials = new Set(),
      geometries = new Set(),
      textures = new Set();
    scene.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) {
        for (const material of [object.material].flat()) {
          materials.add(material);
          for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
        }
      }
    });
    for (const resource of [...geometries, ...materials, ...textures]) resource.dispose();
    renderer.dispose();
  }

  setTime('day');
  restore('exit');
  raf = requestAnimationFrame(frame);
  return {
    overview,
    goTo,
    stopGuide: cancelGuide,
    restore,
    setTime,
    capture,
    canCapture,
    frameShot,
    dispose,
    setArtwork(art) {
      planet.setArt(art);
    },
    setScreenCanvas(value) {
      liveScreen = Boolean(value);
      planet.setScreenCanvas?.(value);
    },
    setInput(x, y) {
      joy.x = THREE.MathUtils.clamp(x, -1, 1);
      joy.y = THREE.MathUtils.clamp(y, -1, 1);
    },
    freeze(value) {
      frozen = Boolean(value);
      if (frozen) clearInput();
    },
    setQuality(low) {
      quality = Boolean(low);
      autoLow = false;
      lowFrames = 0;
      qualityTime = 0;
    },
    setReducedMotion(value) {
      reduced = Boolean(value);
    },
    setComposition(x, y, scale = 1) {
      composed.x = THREE.MathUtils.clamp(x, 0, 1);
      composed.y = THREE.MathUtils.clamp(y, 0, 1);
      composed.scale = THREE.MathUtils.clamp(scale, 0.5, 1.8);
    },
  };
}
