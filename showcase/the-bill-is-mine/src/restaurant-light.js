import * as T from 'three';
import { canvas, texture, paint, seeded } from './restaurant-kit.js';

// Broad and narrow lobes of light from the wall lanterns stay registered to
// the wooden pilasters. Fine grain keeps large plaster panels from reading flat.
export function plaster() {
  const w = 1536, h = 352;
  const c = canvas(w, h);
  const rnd = seeded(805);
  const base = c.createLinearGradient(0, 0, 0, h);
  for (const [d, tint] of [[0, '#3c1f1b'], [.24, '#a87554'], [.54, '#ae9170'], [.7, '#92674b'], [1, '#411e17']]) base.addColorStop(d, tint);
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  for (const col of [-10.65, -7.8, -3.6, 3.6, 7.8, 10.65]) {
    c.save();
    c.translate((col / 22 + .5) * w, h * .307);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 159);
    gradient.addColorStop(0, '#ffdfa4');
    gradient.addColorStop(.31, '#f89f51a6');
    gradient.addColorStop(1, '#d8754000');
    c.fillStyle = gradient;
    c.fillRect(-159, -159, 318, 318);
    c.restore();
  }
  for (let i = 0; i < 57000; i++) {
    c.fillStyle = i % 2 ? '#35120712' : '#fff6d60d';
    c.fillRect(w * rnd(), h * rnd(), .6 + rnd(), .6 + rnd());
  }
  return paint(new T.MeshStandardMaterial({ vertexColors: true, map: texture(c), roughness: .81 }), 0xf4eddb);
}

// Reflection on the tile is a projected soft light field. Only luminaires
// contribute; the HDR room capture provides the rest of the reflected color.
export function polishedFloor(mat) {
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 vTile;\n' + shader.vertexShader.replace('#include <worldpos_vertex>', `
      #include <worldpos_vertex>
      vTile = (modelMatrix * vec4(transformed, 1.)).xyz;
    `);
    shader.fragmentShader = 'varying vec3 vTile;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 slope = (vTile.xz - cameraPosition.xz) / max(.13, cameraPosition.y);
      slope *= 1. + .038 * (diffuseColor.r - diffuseColor.b);
      vec2 ceiling = vTile.xz + 4.48 * slope;
      float reach = 1. - smoothstep(10.4, 11.25, max(abs(ceiling.x), abs(ceiling.y)));
      vec2 beam = abs(mod(ceiling, vec2(7.06)) - 3.53);
      float glint = min(beam.x, beam.y);
      float border = exp(-pow(abs(glint - .29) * 6., 2.));
      vec2 lens = (mod(vTile.xz + 3.79 * slope + 3.53, 7.06) - 3.53) * vec2(1., .84);
      float chandelier = exp(-dot(lens, lens) * 1.69);
      vec2 lamp = vTile.xz + 3.49 * slope;
      vec2 lantern = vec2(abs(lamp.x) - 3.53, mod(lamp.y + .15, 3.28) - 1.64);
      float red = exp(-dot(lantern, lantern) * 3.25);
      float fresnel = min(1., .24 + .81 * (1. - abs(dot(normal, normalize(vViewPosition)))));
      float tile = smoothstep(.045, .318, diffuseColor.r);
      outgoingLight += fresnel * tile * reach * (vec3(1., .68, .42) * (.23 * border + .86 * chandelier) + vec3(.82, .09, .015) * red);
      #include <opaque_fragment>
    `);
  };
}

// Billboard halation on the lanterns and crystal drops. Each quad is depth
// tested, so the light never burns through a wall or a passing face.
export function lightBloom(root, anchors) {
  const pos = [], tint = [], radii = [], offset = [], ix = [];
  const center = new T.Vector3();
  root.updateWorldMatrix(true, true);
  for (const [point, radius, color, bias] of anchors) {
    const i = pos.length / 3;
    center.copy(point);
    const rgb = new T.Color(color);
    for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      pos.push(...center.toArray());
      tint.push(...rgb.toArray());
      radii.push(radius, bias);
      offset.push(a, b);
    }
    ix.push(i, i + 2, i + 1, i + 2, i + 3, i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(ix);
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('tint', new T.Float32BufferAttribute(tint, 3));
  geo.setAttribute('size', new T.Float32BufferAttribute(radii, 2));
  geo.setAttribute('offset', new T.Float32BufferAttribute(offset, 2));
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 offset;
      attribute vec2 size;
      varying vec2 vOffset;
      varying vec3 vTint;
      void main() {
        vTint = tint;
        vOffset = offset;
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        mv.xy += offset * size.x;
        mv.z += size.y;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec2 vOffset;
      varying vec3 vTint;
      void main() {
        float d = dot(vOffset, vOffset);
        float opacity = (.28 * exp(-d * 7.4) + .155 * exp(-d * 2.91)) * (1. - smoothstep(.55, 1., d));
        gl_FragColor = vec4(vTint, opacity);
      }
    `,
  });
  const lamp = new T.Mesh(geo, material);
  lamp.renderOrder = 4;
  root.add(lamp);
}

// Hand-drawn plum branches on the translucent silk beneath the wooden lattice.
export function paperScreen() {
  const c = canvas(768, 352);
  const rnd = seeded(297);
  const wash = c.createRadialGradient(356, 117, 12, 366, 132, 413);
  wash.addColorStop(0, '#d2ae8a');
  wash.addColorStop(.72, '#bb8965');
  wash.addColorStop(1, '#7d4a34');
  c.fillStyle = wash;
  c.fillRect(0, 0, 768, 352);
  function branch(x, y, a, length, width, depth) {
    const ex = x + Math.cos(a) * length, ey = y + Math.sin(a) * length;
    c.beginPath();
    c.lineWidth = width;
    c.lineCap = 'round';
    c.strokeStyle = '#5e351f87';
    c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2, y + (ey - y) * .33, ex, ey);
    c.stroke();
    if (depth) {
      branch(ex, ey, a + (rnd() - .5) * .88, length * .747, width * .72, depth - 1);
      branch(ex, ey, a + (rnd() - .5) * 2.26, length * .59, width * .55, depth - 1);
    } else {
      c.fillStyle = rnd() < .79 ? '#a72a2182' : '#fccea455';
      const radius = rnd() * 3 + 3;
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.ellipse(ex + radius * Math.cos(1.257 * i), ey + radius * Math.sin(1.257 * i), radius, radius * .8, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#f9da8aab';
      c.fillRect(ex - 2, ey - 2, 4, 4);
    }
  }
  branch(-12, 316, -.437, 145, 12, 6);
  branch(781, 15, 2.37, 85, 6, 6);
  for (let i = 0; i < 3700; i++) {
    c.fillStyle = i % 2 ? '#4317061c' : '#ffd08f2b';
    c.fillRect(768 * rnd(), 352 * rnd(), 1, 1 + rnd() * 9);
  }
  return paint(new T.MeshStandardMaterial({ vertexColors: true, map: texture(c), roughness: .74 }), 0xf5dfc6);
}

// The counter occupies most of the frame during contactless payment. Layer
// stone fissures, rings from wet cups, handling marks, and prop contact shadows.
export function countertop() {
  const c = canvas(1536, 384);
  const rnd = seeded(1987);
  const gradient = c.createLinearGradient(0, 0, 0, 384);
  gradient.addColorStop(0, '#33201b');
  gradient.addColorStop(.67, '#513732');
  gradient.addColorStop(1, '#38231e');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1536, 384);
  for (let j = 0; j < 149; j++) {
    c.beginPath();
    c.lineWidth = .3 + 4 * rnd() ** 4;
    const x = rnd() * 1950 - 350;
    c.moveTo(x, 0);
    for (let y = 0; y <= 392; y += 7) c.lineTo(x + .93 * y + 63 * Math.sin(y * .021 + x * .013) + 12 * Math.sin(y * .11) + 15 * rnd(), y);
    c.strokeStyle = j % 3 ? '#fae4ac0e' : '#270a0064';
    c.stroke();
  }
  for (let i = 0; i < 28000; i++) {
    c.fillStyle = i % 2 ? '#1606004c' : '#d6b69044';
    c.fillRect(1536 * rnd(), 384 * rnd(), .3 + 1.14 * rnd(), .3 + 1.3 * rnd());
  }
  c.strokeStyle = '#d1e5eb2f';
  c.lineWidth = 2;
  for (const x of [567, 948, 973]) {
    c.beginPath(); c.arc(x, 256 + rnd() * 32, 17, .65, 5.7);
    c.stroke();
  }
  for (const [x, z, w, d] of [[-1.9, .108, .37, .35], [-1.515, .281, .259, .233], [.781, .285, .209, .274],
    [1.235, -.077, .26, .29], [1.361, .318, .222, .217], [0, .475, .243, .276], [-.19, .475, .171, .15], [.204, .475, .147, .157]]) {
    c.save();
    c.translate(768 + x * 341.33, 192 + z * 334);
    c.scale(w * 302, d * 292);
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#0d0606ee');
    shade.addColorStop(.5, '#090100b9');
    shade.addColorStop(1, '#10030100');
    c.fillStyle = shade;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  return paint(new T.MeshStandardMaterial({ vertexColors: true, map: texture(c), roughness: .236, metalness: .17 }), 0xffffff);
}

// A pair of soft, curling wisps over each casserole. Attaching them to the
// intact setting makes the steam stop on the same frame the lid flies off.
export function hotPots(settings) {
  const clock = { value: 0 };
  const sheet = new T.PlaneGeometry(.73, .87);
  for (const [i, { intact }] of settings.entries()) {
    const vapour = new T.Mesh(sheet, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { clock, offset: { value: i * 3.87 } },
      vertexShader: `
        varying vec2 coord;
        void main() {
          coord = uv;
          vec4 centre = modelViewMatrix * vec4(0.,0.,0.,1.);
          centre.xy += position.xy;
          gl_Position = projectionMatrix * centre;
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform float clock, offset;
        void main(){
          float h = coord.y;
          float v = clock * 2.35 + offset;
          float w = (.031 + h * .098);
          float x = coord.x - .5 + .105 * h * sin(h * 7. - v);
          float a = (x - .155 - .034 * sin(11. * h - v * 1.4)) / w;
          float b = (x + .146 - .045 * sin(h * 12. - v + 1.3)) / w;
          float fade = smoothstep(.0, .18, h) * (1. - smoothstep(.23, .93, h));
          float alpha = (exp(-a*a) + exp(-b*b)) * fade * (.148 + .051 * sin(14.*h - v*2.));
          gl_FragColor = vec4(1., .91, .78, alpha);
        }`,
    }));
    vapour.position.set(0, 1.44, 0);
    intact.add(vapour);
  }
  return clock;
}
