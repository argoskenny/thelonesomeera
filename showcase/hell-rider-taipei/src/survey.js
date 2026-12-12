import * as THREE from 'three';
import * as classicWorld from './world.js';

const baseShots = {
  district: {
    x: 0,
    z: 0,
    height: 9,
    distance: 635,
    azimuth: -0.15,
    elevation: 0.77,
    min: 125,
    max: 820,
  },
  101: { height: 48, distance: 148, azimuth: -0.86, elevation: 0.36, min: 68, max: 275 },
  hall: { height: 7, distance: 94, azimuth: 0.38, elevation: 0.61, min: 52, max: 190 },
  village: { height: 3, distance: 75, azimuth: -0.55, elevation: 0.59, min: 34, max: 155 },
  expo: { height: 6, distance: 87, azimuth: -0.75, elevation: 0.57, min: 45, max: 178 },
  park: { height: 2.5, distance: 73, azimuth: 0.65, elevation: 0.64, min: 36, max: 165 },
  malls: { height: 14, distance: 110, azimuth: 0.68, elevation: 0.65, min: 61, max: 220 },
  yongji: { height: 4, distance: 84, azimuth: -0.52, elevation: 0.77, min: 30, max: 165 },
  yongchun: { height: 4, distance: 86, azimuth: 0.69, elevation: 0.74, min: 30, max: 175 },
  wuxing: { height: 4, distance: 85, azimuth: -0.55, elevation: 0.75, min: 30, max: 165 },
};

const clamp = THREE.MathUtils.clamp;
const angleDifference = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// Fit every junction inside the overview, including the near corners under perspective.
// Computing the horizontal and vertical limits separately keeps portrait screens usable.
function overviewDistance(aspect, fov, shot, nodes) {
  const sy = Math.sin(shot.azimuth),
    cy = Math.cos(shot.azimuth);
  const sp = Math.sin(shot.elevation),
    cp = Math.cos(shot.elevation);
  const tan = Math.tan((fov * Math.PI) / 360);
  let distance = 0;
  for (const node of nodes) {
    const x = node.x - shot.x,
      z = node.z - shot.z,
      y = -shot.height;
    const forward = x * sy + z * cy;
    const depth = forward * cp + y * sp;
    const right = x * cy - z * sy,
      up = y * cp - forward * sp;
    distance = Math.max(
      distance,
      depth + Math.abs(right) / (tan * aspect * 0.93),
      depth + Math.abs(up) / (tan * 0.83),
    );
  }
  return distance;
}

export function createSurvey(canvas, solids, world = classicWorld) {
  const { bounds, landmarks } = world;
  const mapRadius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) / 2;
  const locations = new Map(landmarks.map((place) => [place.id, place]));
  const shots = {
    ...baseShots,
    district: {
      ...baseShots.district,
      x: (bounds.minX + bounds.maxX) / 2,
      z: (bounds.minZ + bounds.maxZ) / 2,
    },
  };
  if (world !== classicWorld)
    for (const place of landmarks) {
      let height = solids.heightAt?.(place.x, place.z) || 12;
      // The OSM 101 landmark also spans the attached shopping podium. Frame the
      // highest mapped part of the complex when the visitor selects the tower.
      if (place.id === 'tower') {
        const parts = [...solids.around(place.x, place.z, 70)].filter(
          (box) => box.building?.parent === 'w' + place.osmId,
        );
        const highest = parts.sort((a, b) => b.h - a.h)[0];
        if (highest) {
          height = highest.h;
          locations.set(place.id, { x: highest.x, z: highest.z });
        }
      }
      shots[place.id] = {
        ...baseShots.hall,
        height: height * 0.43,
        distance: Math.max(150, height * 1.55),
        max: Math.max(500, height * 3),
      };
    }
  const anchor = new THREE.Vector3(),
    destination = new THREE.Vector3();
  const pointers = new Map();
  let active = false,
    selected = 'district',
    previousCamera = null;
  let yaw = 0,
    pitch = 0,
    radius = 0,
    nextYaw = 0,
    nextPitch = 0,
    nextRadius = 0;
  let oldTouchAction = '',
    oldCursor = '';
  let lastSafeHeight = 0;
  const position = new THREE.Vector3(),
    quaternion = new THREE.Quaternion();
  let previousFov = 60,
    previousFar = 780,
    previousNear = 0.13,
    fittedAspect = 0,
    districtDistance = 0;

  function focusLandmark(id) {
    const shot = shots[id],
      location = locations.get(id) ?? shots.district;
    if (!shot) return;
    selected = id;
    destination.set(location.x, shot.height, location.z);
    nextYaw = yaw + angleDifference(shot.azimuth, yaw);
    nextPitch = shot.elevation;
    nextRadius = shot.distance;
  }
  function zoom(factor) {
    const shot = shots[selected];
    nextRadius = clamp(nextRadius * factor, shot.min, shot.max);
  }
  function points() {
    const [a, b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }
  function drag(dx, dy) {
    const size = Math.max(250, Math.min(canvas.clientWidth, canvas.clientHeight));
    nextYaw -= (dx * 4.0) / size;
    nextPitch = clamp(nextPitch + (dy * 2.6) / size, 0.32, 1.28);
  }
  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener('pointerdown', (event) => {
    if (!active || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
  }, { signal });
  canvas.addEventListener('pointermove', (event) => {
    const old = pointers.get(event.pointerId);
    if (!active || !old) return;
    const before = pointers.size === 2 ? points() : null;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (before) {
      const after = points();
      if (before.dist > 5 && after.dist > 5) zoom(before.dist / after.dist);
      drag(after.x - before.x, after.y - before.y);
    } else if (pointers.size === 1) drag(event.clientX - old.x, event.clientY - old.y);
  }, { signal });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (active && !pointers.size) canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('lostpointercapture', release, { signal });
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (!active) return;
      event.preventDefault();
      const pixels =
        event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1);
      zoom(Math.exp(clamp(pixels, -200, 200) * 0.0016));
    },
    { passive: false, signal },
  );
  window.addEventListener(
    'keydown',
    (event) => {
      if (!active || event.metaKey || event.ctrlKey || event.altKey) return;
      switch (event.key) {
        case 'ArrowLeft':
          nextYaw -= 0.13;
          break;
        case 'ArrowRight':
          nextYaw += 0.13;
          break;
        case 'ArrowUp':
          nextPitch = clamp(nextPitch + 0.08, 0.32, 1.28);
          break;
        case 'ArrowDown':
          nextPitch = clamp(nextPitch - 0.08, 0.32, 1.28);
          break;
        case '+':
        case '=':
          zoom(0.88);
          break;
        case '-':
        case '_':
          zoom(1 / 0.88);
          break;
        case 'Home':
          focusLandmark(selected);
          break;
        default:
          return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true, signal },
  );

  function draw(camera, dt) {
    if (!active) return;
    const ease = 1 - Math.exp(-Math.min(0.2, Math.max(0, dt)) * 9);
    anchor.lerp(destination, ease);
    yaw += (nextYaw - yaw) * ease;
    pitch += (nextPitch - pitch) * ease;
    const aspect = Math.max(0.25, camera.aspect || canvas.clientWidth / canvas.clientHeight);
    const fov = aspect < 0.8 ? 56 : 48;
    if (aspect !== fittedAspect) {
      fittedAspect = aspect;
      districtDistance = overviewDistance(aspect, fov, shots.district, world.nodes);
    }
    const fit =
      selected === 'district'
        ? districtDistance / shots.district.distance
        : aspect < 0.8
          ? Math.min(1.32, Math.sqrt(0.8 / aspect))
          : 1;
    const targetRadius = nextRadius * fit;
    radius = radius > 0 ? radius + (targetRadius - radius) * ease : targetRadius;
    const distance = radius,
      horizontal = Math.cos(pitch) * distance;
    const x = anchor.x + Math.sin(yaw) * horizontal,
      z = anchor.z + Math.cos(yaw) * horizontal;
    const elevation = anchor.y + Math.sin(pitch) * distance;
    let safeHeight = 0;
    if (solids?.heightAt) safeHeight = solids.heightAt(x, z, 1.4) + 3;
    else if (solids) {
      for (const box of solids.around(x, z, 2)) {
        if (Math.abs(box.x - x) < box.w / 2 + 1.4 && Math.abs(box.z - z) < box.d / 2 + 1.4)
          safeHeight = Math.max(safeHeight, (box.h ?? 10) + 3);
      }
    }
    lastSafeHeight = Math.max(safeHeight, THREE.MathUtils.lerp(lastSafeHeight, safeHeight, ease));
    camera.position.set(x, Math.max(elevation, lastSafeHeight), z);
    camera.up.set(0, 1, 0);
    camera.lookAt(anchor);
    const far = Math.max(previousFar, Math.ceil((distance * 2 + mapRadius + 50) / 250) * 250);
    const near = world === classicWorld ? previousNear : Math.max(0.5, Math.min(12, distance / 160));
    if (camera.fov !== fov || camera.far !== far || camera.near !== near) {
      camera.near = near;
      camera.fov = fov;
      camera.far = far;
      camera.updateProjectionMatrix();
    }
  }
  return {
    dispose() { this.leave(); events.abort(); },
    get focus() {
      return anchor;
    },
    get active() {
      return active;
    },
    enter(camera) {
      if (active) return;
      active = true;
      previousCamera = camera;
      position.copy(camera.position);
      quaternion.copy(camera.quaternion);
      previousFov = camera.fov;
      previousFar = camera.far;
      previousNear = camera.near;
      oldTouchAction = canvas.style.touchAction;
      oldCursor = canvas.style.cursor;
      canvas.style.touchAction = 'none';
      canvas.style.cursor = 'grab';
      lastSafeHeight = 0;
      focusLandmark('district');
      anchor.copy(destination);
      yaw = nextYaw;
      pitch = nextPitch;
      radius = 0;
      draw(camera, 0);
    },
    draw,
    focusLandmark,
    leave() {
      if (!active) return;
      active = false;
      for (const id of pointers.keys()) if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      pointers.clear();
      canvas.style.touchAction = oldTouchAction;
      canvas.style.cursor = oldCursor;
      if (previousCamera) {
        previousCamera.position.copy(position);
        previousCamera.quaternion.copy(quaternion);
        previousCamera.fov = previousFov;
        previousCamera.far = previousFar;
        previousCamera.near = previousNear;
        previousCamera.updateProjectionMatrix();
        previousCamera = null;
      }
    },
  };
}
