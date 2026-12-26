import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { random } from './route.js';
import { microFinish, surface } from './surfaces.js';
import { angle, makeInstruments } from './cab-instruments.js';

const pi = Math.PI;
const up = new T.Vector3(0, 1, 0);
const v = (x, y, z) => new T.Vector3(x, y, z);
const origin = new T.Matrix4();
const trim = 0x20272d;
const carbon = 0x12171b;
const shell = 0x3c474e;
const anodized = 0x859097;

function pose(base, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ'));
  return m.premultiply(new T.Matrix4().makeTranslation(x, y, z)).premultiply(base);
}

function materials() {
  const painted = new T.MeshPhysicalMaterial({
    clearcoat: .16, clearcoatRoughness: .35,
    vertexColors: true, metalness: .1, roughness: .69, fog: false,
    ...microFinish(.63), envMapIntensity: .55
  });
  const metal = new T.MeshStandardMaterial({
    vertexColors: true, ...surface('metal', .12), metalness: .83, roughness: .38, fog: false, envMapIntensity: .85
  });
  const lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  return { painted, metal, lit };
}

// Bake each rigid assembly once. Its knobs, fasteners, trim and indicator art
// then cost one draw per material, including all the dashboard displays.
function assembly(parent, matrix, palette, name) {
  const group = new T.Group();
  group.name = name;
  matrix.decompose(group.position, group.quaternion, group.scale);
  parent.add(group);
  const batches = new Map();
  const { painted, metal } = palette;
  function add(geometry, frame, color, material = painted) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.applyMatrix4(frame);
    if (material.vertexColors) {
      const pos = g.getAttribute('position');
      const uv = g.getAttribute('uv');
      const normal = g.getAttribute('normal');
      const c = new T.Color(color);
      const rgb = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const ao = material === painted ? T.MathUtils.clamp(.96 + normal.getY(i) * .18, .7, 1) : 1;
        rgb[3 * i] = c.r * ao;
        rgb[3 * i + 1] = c.g * ao;
        rgb[3 * i + 2] = c.b * ao;
        // Physical grain scale stays independent of the bevel and panel sizes.
        uv.setXY(i, 4.5 * (pos.getX(i) + pos.getZ(i) * .91), 4.5 * (pos.getY(i) - pos.getZ(i) * .69));
      }
      g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  }
  function box(base, x, y, z, w, h, d, color, radius = 0, material) {
    add(radius ? new RoundedBoxGeometry(w, h, d, radius >= .02 ? 2 : 1, radius) : new T.BoxGeometry(w, h, d),
      pose(base, x, y, z), color, material);
  }
  function disc(base, x, y, z, r, d, color, material, n = r > .07 ? 64 : 24) {
    add(new T.CylinderGeometry(r, r, d, n), pose(base, x, y, z, pi / 2), color, material);
  }
  function ring(base, x, y, z, r, tube, color, material) {
    add(new T.TorusGeometry(r, tube, 7, r > .07 ? 64 : 26), pose(base, x, y, z), color, material);
  }
  function bar(base, from, to, r, color, material, n = 10) {
    const axis = v(...to).sub(v(...from));
    const len = axis.length();
    const mid = v(...from).addScaledVector(axis, .5);
    const turn = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(up, axis.normalize()));
    turn.setPosition(mid);
    add(new T.CylinderGeometry(r, r, len, n), turn.premultiply(base), color, material);
  }
  function screw(base, x, y, z) {
    const flange = pose(base, x, y, z, 0, 0, Math.sin(x * 839 + y * 57));
    disc(flange, 0, 0, 0, .0042, .002, 0x72787b, metal, 10);
    box(flange, 0, 0, .001, .0065, .0013, .0008, carbon);
    box(flange, 0, 0, .001, .0013, .0065, .0008, carbon);
  }
  function seal() {
    for (const [material, pieces] of batches) {
      const mesh = new T.Mesh(mergeGeometries(pieces), material);
      mesh.receiveShadow = material.isMeshStandardMaterial === true;
      group.add(mesh);
    }
    batches.clear();
    return group;
  }
  return { group, add, box, disc, ring, bar, screw, seal };
}

// Cross sections of the laminated windshield surround. Varying the rake of
// each section creates continuous rounded A-pillars and seated rubber seals.
function windshield(a, palette) {
  const rim = (width, height, round, z) => {
    const points = [];
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i <= 10; i++) {
        const f = (k + i / 10) * pi / 2;
        const y = (k < 2 ? 1 : -1) * (height - round) + round * Math.sin(f);
        const x = (k === 0 || k === 3 ? 1 : -1) * (width - round - .078 * y) + round * Math.cos(f);
        points.push([x, 2.645 + y, z]);
      }
    }
    return points;
  };
  let last = rim(1.55, .92, .11, -1.19);
  function roll(next, color, material) {
    const xyz = [];
    for (let i = 0; i < next.length; i++) {
      const j = (i + 1) % next.length;
      xyz.push(...last[i], ...last[j], ...next[j], ...last[i], ...next[j], ...next[i]);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(xyz.length / 3 * 2), 2));
    geo.computeVertexNormals();
    a.add(geo, origin, color, material);
    last = next;
  }
  roll(rim(1.348, .613, .21, -1.16), 0x495057);
  roll(rim(1.326, .594, .195, -1.147), 0x606568);
  roll(rim(1.311, .579, .192, -1.149), 0x41484a);
  roll(rim(1.268, .548, .17, -1.253), trim);
  roll(rim(1.258, .539, .164, -1.252), 0x6a7678, palette.metal);
  roll(rim(1.246, .527, .159, -1.26), 0x131a1d);
  roll(rim(1.241, .524, .156, -1.282), 0x080f12);
  roll(rim(1.228, .512, .152, -1.279), trim);
  roll(rim(1.222, .507, .148, -1.322), 0x0b1114);

  const canvas = document.createElement('canvas');
  canvas.width = 1792;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const rng = random(4511);
  const wash = ctx.createLinearGradient(0, 0, 0, 768);
  wash.addColorStop(0, 'rgba(5,23,29,.68)');
  wash.addColorStop(.09, 'rgba(20,48,60,.074)');
  wash.addColorStop(.32, 'rgba(105,162,178,.012)');
  wash.addColorStop(.74, 'rgba(183,209,222,.006)');
  wash.addColorStop(1, 'rgba(185,219,230,.078)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1792, 768);
  for (let i = 0; i < 1330; ++i) {
    const x = rng() * 1792;
    const y = rng() * 768;
    const edge = Math.hypot(x - 896, 768 - y) > 713;
    ctx.fillStyle = 'rgba(245,239,218,' + (edge ? .24 : .09) * rng() + ')';
    ctx.fillRect(x, y, 1 + rng() * 1.6, 1 + rng() * 1.5);
  }
  for (let j = 0; j < 6; j++) {
    ctx.fillStyle = '#0f171b';
    for (let x = 0; x < 1792; x += 6) {
      ctx.beginPath();
      ctx.arc(x + j % 2 * 3, 30 + j * 5, 2.9 - j * .39, 0, 2 * pi);
      ctx.fill();
    }
  }
  const tint = new T.CanvasTexture(canvas);
  tint.colorSpace = T.SRGBColorSpace;
  const glass = new T.MeshBasicMaterial({
    map: tint, transparent: true, depthWrite: false, toneMapped: false, fog: false, userData: { screen: true }
  });
  a.add(new T.PlaneGeometry(2.57, 1.09), pose(origin, 0, 2.645, -1.302), null, glass);
}

function makeWiper(group, palette) {
  const arm = assembly(group, pose(origin, 0, 2.09, -1.329), palette, 'Wiper linkage');
  arm.box(origin, 0, .605, .012, .015, .85, .009, 0x0d1216);
  arm.box(origin, 0, .58, .004, .019, .569, .008, 0x252a2c);
  arm.box(origin, -.009, .283, -.012, .016, .576, .014, trim, .003);
  arm.box(origin, .009, .283, -.012, .005, .568, .005, carbon);
  arm.box(origin, 0, .564, -.005, .039, .076, .031, 0x252a2d, .009);
  for (const y of [.32, .84]) {
    for (const end of [y - .12, y + .12]) {
      arm.bar(origin, [0, y, .002], [0, end, .013], .0055, carbon);
    }
  }
  arm.disc(origin, 0, .553, .012, .007, .011, anodized, palette.metal);
  return arm.seal();
}

function shellInterior(a, art, palette) {
  const { box, bar, disc, screw } = a;
  const { metal, lit } = palette;
  box(origin, 0, 1.2, -.08, 2.83, .13, 2.83, carbon);
  box(origin, 0, 3.51, -.08, 2.89, .22, 2.78, 0x717777);
  box(origin, 0, 2.29, 1.24, 2.9, 2.37, .13, 0x63696b);
  // Service door, recessed threshold, kick plate, closer and latch.
  const back = pose(origin, 0, 0, 1.17, 0, pi);
  box(back, 0, 2.248, 0, .88, 2.02, .065, trim, .015);
  box(back, 0, 2.248, .033, .821, 1.973, .035, 0x797e7e, .01);
  box(back, 0, 1.413, .056, .791, .253, .008, anodized, 0, metal);
  bar(back, [-.34, 2.211, .119], [-.34, 2.211, .055], .022, anodized, metal);
  bar(back, [-.34, 2.211, .119], [-.208, 2.211, .119], .015, anodized, metal);
  box(back, .218, 3.183, .08, .25, .065, .079, trim, .01);
  for (const sign of [-1, 1]) {
    const side = pose(origin, 1.405 * sign, 0, 0, 0, -sign * pi / 2);
    box(side, 0, 1.654, 0, 2.68, .949, .11, 0x61686a);
    box(side, 0, 3.315, 0, 2.68, .31, .145, 0x5b6469);
    box(side, sign * .885, 2.64, 0, .81, 1.11, .123, 0x70787c);
    box(side, -sign * 1.232, 2.64, 0, .246, 1.11, .193, 0x4a5053);
    for (const [x, y, w, h] of [
      [-1.11, 2.64, .103, 1.137], [.47, 2.64, .093, 1.137],
      [-.323, 3.156, 1.57, .095], [-.323, 2.119, 1.57, .095]
    ]) {
      box(side, sign * x, y, .069, w, h, .104, trim, .017);
      box(side, sign * x, y, .12, w * .97, h * .97, .012, 0x505960, .005, metal);
    }
    box(side, sign * .008, 2.635, .064, .044, .951, .055, trim, .006);
    box(side, sign * .02, 2.635, .1, .007, .946, .007, anodized, 0, metal);
    box(side, sign * -.011, 2.242, .114, .076, .146, .026, 0x92969a, .012, metal);
    bar(side, [-sign * .011, 2.253, .15], [-sign * .118, 2.253, .15], .017, carbon);
    box(side, sign * -.33, 2.071, .15, 1.793, .057, .161, 0x565d61, .014);
    bar(side, [sign * .623, 2.16, .152], [sign * .623, 3.049, .152], .018, 0xabb5b6, metal);
    for (const y of [2.16, 3.049]) {
      bar(side, [sign * .623, y, .152], [sign * .623, y, .036], .021, anodized, metal);
      disc(side, sign * .623, y, .077, .042, .035, trim);
    }
    box(side, sign * .97, 2.651, .077, .358, .87, .068, shell, .014);
    for (let k = 0; k < 17; k++) {
      box(side, sign * .97, 2.772 + k * .014, .114, .258, .006, .008, carbon);
    }
    art(side, 'warning', sign * .97, 2.57, .113, .224, .106);
    for (const y of [2.275, 3.037]) for (const x of [.833, 1.11]) screw(side, sign * x, y, .112);
    const strip = pose(origin, sign * 1.159, 3.352, -.118, pi / 2, 0, -sign * .1);
    box(strip, 0, 0, 0, .205, 1.939, .077, trim, .02);
    box(strip, 0, 0, .04, .147, 1.831, .022, 0xb8c4c7, .009, lit);
    // Sunshade roller, individual brackets and fasteners.
    const blind = pose(origin, sign * .626, 3.285, -1.071);
    bar(blind, [-.592, 0, 0], [.592, 0, 0], .048, 0x363d41, undefined, 20);
    box(blind, 0, -.046, .022, 1.127, .09, .019, trim, .007);
    box(blind, 0, -.09, .022, 1.161, .016, .028, carbon, .006);
    box(blind, 0, -.097, .031, .117, .031, .016, trim, .005);
    for (const x of [-.587, .587]) {
      box(blind, x, 0, -.044, .042, .135, .214, shell, .012);
      screw(blind, x, .027, .064);
    }
  }
}

function workstation(a, art, palette) {
  const { box, bar, ring, disc, screw } = a;
  const { metal, lit } = palette;
  // Full-width defroster plenum, pedestal, cowl and padded lower desk.
  box(origin, 0, 1.759, -1.139, 2.79, .974, .43, trim, .03);
  box(origin, 0, 1.628, -.876, 2.69, .752, .273, 0x434b4e, .021);
  box(origin, 0, 2.225, -1.106, 2.729, .09, .453, 0x2b3439, .021);
  box(origin, 0, 1.966, -.721, 2.633, .143, .636, shell, .04);
  box(origin, 0, 2.035, -.689, 2.625, .021, .538, 0x293337, .009);
  box(origin, 0, 2.02, -.395, 2.647, .053, .079, trim, .021);
  box(origin, 0, 1.78, -.736, .797, .194, .053, trim, .016);
  for (let y = 1.74; y <= 1.839; y += .013) box(origin, 0, y, -.707, .733, .006, .012, carbon);
  for (const sign of [-1, 1]) {
    const foot = pose(origin, .162 * sign, 1.32, -.492, -.97);
    box(foot, 0, 0, 0, .198, .268, .047, trim, .012);
    for (let y = -.111; y < .12; y += .018) box(foot, 0, y, .023, .165, .008, .005, carbon);
    box(origin, .919 * sign, 1.612, -.58, .787, .657, .608, 0x505c60, .04);
    box(origin, .919 * sign, 1.615, -.269, .685, .552, .056, trim, .016);
    for (let i = 0; i < 3; i++) {
      box(origin, .919 * sign, 1.439 + .178 * i, -.252, .665, .165, .055, shell, .008);
      box(origin, .919 * sign, 1.481 + .178 * i, -.211, .163, .028, .041, anodized, .006, metal);
    }
    for (let i = 0; i < 5; i++) box(origin, .63 * sign, 2.268, -1.139 - .017 * i, 1.132, .009, .011, carbon);
    for (let i = 0; i < 4; i++) {
      const vent = pose(origin, sign * (.187 + i * .298), 2.286, -.988, -.14);
      box(vent, 0, 0, 0, .267, .051, .033, carbon, .014);
      for (let j = 0; j < 4; j++) box(vent, 0, -.016 + j * .01, .019, .243, .005, .014, trim);
    }
  }
  const desk = pose(origin, 0, 2.046, -.536, -pi / 2);
  // Clipped card and a retained pen, a hard-wired radio handset at left.
  const clip = pose(desk, .321, .017, .005, 0, 0, -.065);
  box(clip, 0, 0, 0, .291, .191, .009, 0x55524b, .004);
  art(clip, 'paper', 0, -.001, .005, .124, .169);
  box(clip, 0, .077, .011, .079, .016, .009, anodized, .003, metal);
  bar(clip, [.099, -.067, .012], [.121, .062, .012], .005, 0x263551);
  bar(clip, [.119, .046, .012], [.124, .076, .012], .0055, anodized, metal);
  const radio = pose(origin, -1.034, 2.18, -.797, -.429, .177);
  box(radio, 0, 0, 0, .329, .283, .16, carbon, .022);
  box(radio, .032, .049, .086, .211, .108, .037, trim, .014);
  art(radio, 'radio', .032, .049, .106, .178, .07);
  for (let i = 0; i < 7; i++) {
    box(radio, .076, -.037 - .011 * i, .081, .127, .006, .006, 0x05090c);
  }
  for (const y of [-.086, -.035]) {
    disc(radio, -.037, y, .107, .021, .048, trim);
    box(radio, -.037, y + .012, .131, .003, .012, .001, 0xa4b6c3, 0, lit);
  }
  box(radio, -.12, 0, .141, .056, .233, .059, carbon, .024);
  for (const y of [-.095, .095]) {
    box(radio, -.12, y, .121, .067, .074, .091, 0x15191c, .024);
  }
  const coil = [];
  for (let i = 0; i <= 152; i++) {
    const t = i / 152;
    coil.push(v(-.12 + .157 * t, -.116 - .068 * Math.sin(pi * t) + .007 * Math.sin(i * .78), .123 + .008 * Math.cos(i * .78)));
  }
  a.add(new T.TubeGeometry(new T.CatmullRomCurve3(coil), 192, .0028, 5, false), radio, carbon);

  const aux = pose(origin, 1.083, 2.153, -.764, -.55, -.24);
  box(aux, 0, 0, 0, .426, .261, .12, trim, .021);
  box(aux, 0, 0, .06, .393, .223, .014, shell, .006);
  art(aux, 'plate', 0, .067, .068, .166, .055);
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * .069;
    ring(aux, x, -.038, .071, .017, .004, anodized, metal);
    disc(aux, x, -.038, .073, .014, .009, carbon);
    bar(aux, [x, -.038, .073], [x, -.015, .105], .006, anodized, metal);
    bar(aux, [x, -.015, .105], [x, -.004, .117], .008, j === 4 ? 0x99221a : carbon);
    disc(aux, x, -.076, .07, .005, .007, j < 2 ? 0x81e5b2 : carbon, lit);
  }
  for (const x of [-.18, .18]) for (const y of [-.095, .095]) screw(aux, x, y, .068);
  for (const x of [-.822, .817]) {
    disc(desk, x, 0, .007, .053, .013, carbon);
    ring(desk, x, 0, .014, .057, .006, anodized, metal);
  }
}

function instruments(parent, a, panel, art, hit, palette) {
  const { box, disc, ring, screw } = a;
  const { metal, lit } = palette;
  // Rolled glare shield and separate replaceable instrument trays.
  box(panel, 0, -.003, -.098, 1.772, .358, .183, trim, .031);
  box(panel, 0, .163, -.063, 1.781, .041, .211, carbon, .019);
  box(panel, 0, .171, -.041, 1.736, .015, .149, 0x333c40, .007);
  for (const [x, w] of [[-.698, .327], [-.337, .379], [0, .291], [.325, .354], [.688, .363]]) {
    box(panel, x, -.005, -.011, w, .301, .023, shell, .008);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      screw(panel, x + sx * (w / 2 - .012), -.005 + sy * .136, .002);
    }
  }
  for (const [x, name, w] of [[-.337, 'route', .298], [.325, 'driving', .265]]) {
    box(panel, x, .027, .001, w + .049, .226, .028, carbon, .012);
    box(panel, x, .027, .011, w + .033, .209, .015, 0x343f46, .006);
    box(panel, x, .027, .014, w + .017, .196, .012, 0x080d12, .005);
    art(panel, name, x, .027, .0205, w, .182);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      screw(panel, x + sx * (w / 2 + .015), .027 + sy * .095, .019);
    }
  }

  function needle(gauge, length, color, z) {
    const pointer = assembly(parent, pose(gauge, 0, 0, z), palette, 'Gauge pointer');
    pointer.box(origin, 0, length * .37, 0, .006, length * 1.22, .002, color, 0, lit);
    pointer.box(origin, 0, length * .281, 0, .009, length * .69, .0022, color, 0, lit);
    return pointer.seal();
  }
  function dial(x, y, r, name) {
    const g = pose(panel, x, y, 0);
    disc(g, 0, 0, .005, r + .018, .016, carbon);
    ring(g, 0, 0, .013, r + .011, .006, anodized, metal);
    disc(g, 0, 0, .01, r + .009, .021, 0x0b1013);
    ring(g, 0, 0, .022, r + .003, .005, trim);
    art(g, name, 0, 0, .021, r * 2, r * 2, true);
    disc(g, 0, 0, .029, .0125, .014, carbon);
    disc(g, 0, 0, .036, .0076, .002, anodized, metal);
    return g;
  }
  const speed = dial(0, -.002, .119, 'speedometer');
  art(speed, 'speed', 0, -.056, .0219, .079, .044);
  const pressure = dial(-.641, .032, .076, 'pressure');
  const spd = needle(speed, .102, 0xff6c3b, .026);
  const mr = needle(pressure, .065, 0x10171e, .025);
  const bc = needle(pressure, .065, 0xbc3316, .029);

  for (const [i, name] of ['door', 'light', 'wiper'].entries()) {
    const x = -.337 + (i - 1) * .112;
    box(panel, x, -.115, .004, .101, .058, .016, carbon, .008);
    box(panel, x, -.115, .016, .09, .048, .017, 0x4e565d, .006);
    art(panel, name, x, -.115, .025, .08, .039);
    hit(panel, name, x, -.115, .019, .101, .059, .036);
  }
  art(panel, 'fleet', .325, -.113, .002, .177, .041);
  for (const x of [.222, .428]) screw(panel, x, -.113, .003);
  const horn = pose(panel, -.643, -.108, 0);
  disc(horn, 0, 0, .011, .039, .021, carbon);
  ring(horn, 0, 0, .015, .032, .004, anodized, metal);
  disc(horn, 0, 0, .023, .027, .022, 0xdf8619);
  disc(horn, 0, 0, .035, .024, .003, 0xf2a639, lit);
  art(horn, 'horn', -.088, 0, .003, .087, .028);
  hit(horn, 'horn', -.012, 0, .027, .115, .079, .067);

  const kill = pose(panel, -.79, .026, 0);
  disc(kill, 0, 0, .006, .061, .012, 0xe49a20);
  disc(kill, 0, 0, .022, .036, .029, carbon);
  disc(kill, 0, 0, .046, .023, .037, 0x891200);
  disc(kill, 0, 0, .068, .044, .029, 0xd72713);
  ring(kill, 0, 0, .082, .041, .005, 0xcb2619);
  art(kill, 'emergency', 0, .083, .003, .109, .029);
  hit(kill, 'emergency', 0, 0, .048, .117, .128, .089);

  const rev = pose(panel, .58, -.024, .015);
  disc(rev, 0, 0, 0, .046, .029, carbon);
  ring(rev, 0, 0, .013, .043, .003, anodized, metal);
  const knob = assembly(parent, rev, palette, 'Reverser');
  knob.disc(origin, 0, 0, .025, .032, .036, trim);
  knob.box(origin, 0, 0, .052, .021, .071, .031, carbon, .008);
  knob.box(origin, 0, .026, .068, .005, .017, .002, 0xe7e8d8, 0, lit);
  const reverser = knob.seal();
  art(panel, 'reverser', .58, .048, .004, .107, .027);
  art(panel, 'direction', .58, -.106, .004, .099, .029);
  hit(rev, 'direction', 0, 0, .022, .116, .175, .086);

  // Keep the fixed +/- keys inboard, clear of the moving grip.
  box(panel, .749, -.003, .002, .188, .284, .021, trim, .008);
  box(panel, .752, -.003, .012, .043, .249, .014, 0x080c0f, .006);
  for (const x of [.727, .777]) box(panel, x, -.003, .023, .007, .26, .013, anodized, .003, metal);
  art(panel, 'quadrant', .809, -.003, .014, .045, .266);
  art(panel, 'notch', .58, .105, .004, .101, .028);
  for (const [y, sign] of [[.094, 1], [-.107, -1]]) {
    box(panel, .692, y, .023, .045, .048, .025, carbon, .007);
    box(panel, .692, y, .036, .026, .004, .002, 0xeaf1ed, 0, lit);
    if (sign > 0) box(panel, .692, y, .036, .004, .026, .002, 0xeaf1ed, 0, lit);
  }
  const shaft = assembly(parent, pose(panel, .752, 0, -.084), palette, 'Master controller');
  shaft.box(origin, 0, 0, .112, .019, .026, .198, 0xaab4b6, .004, metal);
  shaft.box(origin, 0, 0, .205, .034, .042, .055, trim, .01);
  shaft.bar(origin, [-.08, 0, .228], [.074, 0, .228], .026, carbon, undefined, 28);
  shaft.bar(origin, [-.093, 0, .228], [-.08, 0, .228], .024, 0xc23820, undefined, 24);
  for (const x of [-.071, .061]) shaft.bar(origin, [x, 0, .228], [x + .005, 0, .228], .027, anodized, metal, 24);
  for (let i = 0; i < 9; i++) {
    const x = -.054 + .013 * i;
    shaft.bar(origin, [x, 0, .228], [x + .003, 0, .228], .027, 0x262d32, undefined, 18);
  }
  shaft.box(origin, 0, 0, .254, .041, .006, .002, 0xe7e9db, 0, lit);
  const lever = shaft.seal();
  // Counter-rotate a thin hit plane at the centre of the grip. Thick boxes
  // pivoting with the shaft projected over one another at the end stops.
  const grip = new T.Group();
  grip.position.z = .228;
  lever.add(grip);
  for (const [name, dir] of [['up', 1], ['down', -1]]) {
    hit(panel, name, .706, dir * .069, .02, .108, .138, .045);
    hit(origin, name, -.009, dir * .019, 0, .179, .038, .001, grip);
  }
  for (const piece of [spd, mr, bc, reverser, lever]) piece.userData.motionGroup = true;
  return s => {
    spd.rotation.z = -angle(Math.min(Math.abs(s.speed), 160), 160);
    const brake = Math.max(0, -(s.effective ?? s.notch)) / 8;
    mr.rotation.z = -angle(871 - brake * 36 + 12 * Math.sin(s.time * .41), 1000);
    bc.rotation.z = -angle(Math.max(brake * 443, s.doors * 137), 1000);
    reverser.rotation.z = -s.direction * .88;
    grip.rotation.x = Math.asin((s.notch + 1.5) * .0178 / .228);
    lever.rotation.x = -.5 - grip.rotation.x;
  };
}

export function createCab(scene) {
  const group = new T.Group();
  group.name = '45ED3045 cab';
  const palette = materials();
  const displays = makeInstruments();
  const targets = [];
  const proxy = new T.MeshBasicMaterial();
  function hit(base, action, x, y, z, width, height, depth, parent = group) {
    const target = new T.Mesh(new T.BoxGeometry(width, height, depth), proxy);
    target.visible = false;
    target.name = action;
    pose(base, x, y, z).decompose(target.position, target.quaternion, target.scale);
    parent.add(target);
    targets.push(target);
  }
  const a = assembly(group, origin, palette, 'Cab body and controls');
  function art(frame, name, x, y, z, w, h, circular = false) {
    const [geometry, material] = displays.artwork(name, w, h, circular);
    a.add(geometry, pose(frame, x, y, z), null, material);
  }
  windshield(a, palette);
  shellInterior(a, art, palette);
  workstation(a, art, palette);
  const rotate = instruments(group, a, pose(origin, 0, 2.218, -.79, -.5), art, hit, palette);
  a.seal();
  const arm = makeWiper(group, palette);
  group.userData.motionGroup = arm.userData.motionGroup = true;
  scene.add(group);
  return {
    group,
    update(state) {
      rotate(state);
      displays.update(state);
      arm.rotation.z = (0.5 - state.sweep) * 2.78;
    },
    pick(raycaster) {
      if (!group.visible) return null;
      return raycaster.intersectObjects(targets, false)[0]?.object.name ?? null;
    }
  };
}
