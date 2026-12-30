import * as T from 'three';
import { group, makeKit } from './restaurant-kit.js';
import { decor, floor } from './restaurant-art.js';
import { streetscape } from './restaurant-street.js';
import { seating, service, arenaRegister } from './restaurant-furniture.js';
import { tanks } from './restaurant-tanks.js';
import { lightBloom, hotPots } from './restaurant-light.js';
import { fittings } from './restaurant-motion.js';
import { diningSpots } from './knockback.js';

// Metres, Y up. All collision, cover and path planning share these bounds.
export function floorPlan() {
  const blocks = [];
  const place = (kind, x, z, w, d, h, r) => blocks.push({ kind, x, z, w, d, h, r });
  place('table', 0, 5, 2.84, 2.84, .78, 1.42);
  place('counter', 0, -8.6, 4.5, 1.15, 1.03);
  place('tank', -6, 0, 1.35, 4.25, 2.12);
  place('drinks', 10.48, 5, 1.06, 2.07, 2.47);
  place('service', 10.53, -3.01, .9, 3.29, 1.12);
  place('sauce', 10.52, 1.595, .81, 2.43, 1.17);
  place('crate', 10.39, 7.21, .67, .89, 1.15);
  place('cart', 7.2, -1.25, .64, 1.1, 1.04);
  for (const s of [-1, 1]) {
    place('screen', s * 3.7, 4.3, .17, 3.4, 2.28);
    place('screen', s * 3.75, -3.4, 2.7, .18, 2.28);
    place('plant', s * 3.68, 2.139, .79, .79, 1.72, .395);
    place('plant', s * 2.86, -8.51, .79, .79, 1.66, .395);
    place('plant', s * 4.97, 10.34, .79, .79, 1.56, .395);
    place('guests', s * 6.55, 6.6, 3.34, 3.34, 1.2, 1.67);
  }
  for (const { x, z } of diningSpots) place('dining', x, z, 3.08, 3.08, 1.06, 1.54);
  return blocks;
}

function lightRoom(scene, renderer) {
  const sky = new T.HemisphereLight(0xb5dafe, 0xffb092, .58);
  const key = new T.DirectionalLight(0xffebd9, 1.39);
  key.position.set(5.3, 9.2, -7.9);
  key.target.position.set(0, 0, -3.7);
  scene.add(key.target);
  if (renderer?.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    Object.assign(key.shadow.camera, { left: -8.25, right: 8.25, top: 8.25, bottom: -8.25, near: .1, far: 25 });
    key.shadow.normalBias = .018;
    key.shadow.bias = -.00025;
  }
  scene.add(sky, key);
  function lamp(x, y, z, color, intensity, radius) {
    const source = new T.PointLight(color, intensity, radius, 2);
    source.position.set(x, y, z);
    scene.add(source);
  }
  lamp(0, 3.39, 5, 0xffdeb9, 18.7, 7.8);
  lamp(-.47, 3.23, -7.97, 0xffdeb3, 12.6, 7.9);
  lamp(-4.98, 1.63, .1, 0x53ebff, 11.3, 5.6);
  lamp(9.51, 1.8, 4.89, 0xb0fff7, 3.41, 4.97);
  lamp(9.42, 2.08, -3.04, 0xffdc96, 4.69, 5.32);
}

// A single HDR capture bakes the actual lanterns and windows into glossy surfaces.
// It is generated before animated actors enter the hall and reused in every mode.
function captureRoom(scene, renderer) {
  if (!renderer?.isWebGLRenderer) return;
  const target = new T.WebGLCubeRenderTarget(128, { type: T.HalfFloatType });
  const cube = new T.CubeCamera(.09, 54, target);
  cube.position.set(.09, 1.79, 4.91);
  cube.update(renderer, scene);
  const pmrem = new T.PMREMGenerator(renderer);
  const environment = pmrem.fromCubemap(target.texture);
  scene.environment = environment.texture;
  scene.environmentIntensity = .45;
  pmrem.dispose();
  target.dispose();
}

export function buildRestaurant(scene, renderer) {
  const root = group(scene);
  root.name = '金滿樓海鮮餐廳';
  const obstacles = floorPlan();
  const guests = [];
  const k = makeKit();
  const art = decor(k);
  const register = arenaRegister(root, k);
  const hall = group(root);
  // Separate the roof, camera-side (+Z) wall and hanging fittings *before*
  // merging by material. The arena camera can then clear them in one toggle.
  const canopy = group(root);
  canopy.name = '屋頂與前景';
  art.canopy(canopy);
  art.room(hall);
  const trolley = service(hall, k, art);
  const schools = tanks(hall, k);
  for (const screen of art.screens) {
    root.add(screen);
    k.batch(screen, true);
  }
  const street = group(root);
  const upperStoreys = streetscape(street, k, art);
  for (const part of [...art.lanterns, ...upperStoreys]) {
    if (part.parent !== canopy) canopy.attach(part);
  }
  k.batch(canopy, true);
  k.batch(hall, true);
  k.batch(street);
  const settings = [];
  const chairs = seating(root, k, guests, settings);
  const steam = hotPots(settings);
  const cart = trolley(root);
  for (const school of schools) root.add(school.anchor);
  floor(root, obstacles);
  lightRoom(scene, renderer);
  const furniture = fittings(chairs, art.screens, cart);
  function update(dt, seconds, cast) {
    furniture(dt, cast);
    steam.value = seconds;
    for (const school of schools) school.update(dt, seconds);
  }
  update(0, 0);
  captureRoom(scene, renderer);
  lightBloom(canopy, art.blooms);
  function setArena(active) {
    if (register.visible === active) return;
    canopy.visible = !active;
    register.visible = !!active;
    // Keep the footprint while exposing heads and card hands behind a screen.
    for (const screen of art.screens) screen.scale.y = active ? .47 : 1;
  }
  return { root, obstacles, chairs, cart, guests, settings, update, setArena };
}
