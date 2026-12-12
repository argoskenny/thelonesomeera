import * as THREE from 'three';
import { seededRandom } from '../../shared/geometry';
import type { Palette } from './materials';

const { abs, cos, sin, floor, round, min, max, hypot } = Math;

function repeat(pixels: Uint8ClampedArray, w: number, h: number) {
  const t = new THREE.DataTexture(new Uint8Array(pixels.buffer), w, h);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

function shingles() {
  const rng = seededRandom(230), pixels = new Uint8ClampedArray(256*256*4);
  const tiles = Array.from({length: 32*16}, () => 164+rng()*80);
  for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
    const row = floor(y/16), a = (x + row%2*4)%256;
    let value = tiles[32*row+floor(a/8)] + rng()*18;
    if (a%8===0) value *= .63;
    if (y%16<2) value *= .57;
    if (y%16===2) value += 54;
    pixels.set([value,value,value,255],(x+y*256)*4);
  }
  const map = repeat(pixels,256,256);
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.082,roughness:.67,metalness:.32});
}

// Each facade bay spans a complete arch. The upper and lower registers have
// different tracery, and each building has a whole number of bays and floors.
function carvedFacade() {
  const w = 512, h = 512, pixels = new Uint8ClampedArray(w * h * 4);
  const rng = seededRandom(393);
  const rocks = Array.from({ length: 320 }, () => 202 + rng() * 28);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i % 128, y = j % 256, a = abs(x - 64);
    const row = floor(j / 16), joint = (i + (row % 2) * 24) % 48;
    const bare = rocks[(row * 10 + floor(i / 48)) % 320];
    let v = bare - (joint < 1 || y % 16 === 0 ? 58 : 0);
    let g = .961, b = .892;
    if (a > 53) v = a < 55 ? 124 : a < 58 ? 228 : a < 61 ? 186 : 245;
    if (y < 26) v = y < 5 ? 125 : y < 9 ? 244 : y < 15 ? 166 : y < 19 ? 228 : 93;
    const top = j < 256 ? 158 : 143, spring = max(0, y - top);
    const opening = max(35 - y, hypot(a + 18, spring * .79) - 53);
    if (opening < 14) {
      v = opening > 12 ? 120 : opening > 8 ? 244 : opening > 5 ? 130 : opening > 0 ? 231 : 53;
      if (opening <= -3) {
        const pane = j < 256 ? abs(a - 16) : a;
        v = 33 + y * .17 + (sin(j * .062 + i * .011) * 8);
        if ((i < 128 && j > 256) || (i >= 256 && i < 384 && j < 256)) {
          v = 159 - y * .37; g = .76; b = .48;
        } else { g = 1.12; b = 1.44; }
        const ring = hypot(a, y - 184);
        if (j < 256 && (abs(ring - 11) < 2 || (a < 2 && y < 171)
          || abs(hypot(pane, max(0, y - 153)) - 15) < 2)) {
          v = 183; g = .92; b = .76;
        } else if ((y % 26 < 2 || pane < 1.5) && y < 166) v *= .39;
        if (y > top || a > 27) v *= .75;
      }
    }
    if (a < 49 && y > 23 && y < 36) { v = y < 29 ? 86 : 245; g = .95; b = .88; }
    if (y > 216) v *= 1 - (y - 216) * .012;
    v += (rng() - .5) * 21;
    pixels.set([v, v * g, v * b, 255], 4 * (i + w * j));
  }
  const map = repeat(pixels,w,h);
  return new THREE.MeshStandardMaterial({ map, roughness: .88, bumpMap: map, bumpScale: .09 });
}

// A recessed timber double door replaces one bay at street level.
function doorway() {
  const pixels = new Uint8ClampedArray(192*256*4), rng = seededRandom(713);
  for (let y=0;y<256;y++) for (let x=0;x<192;x++) {
    const a = abs(x-96), arch = hypot(a,max(0,y-144));
    let v = y<10 ? 124 : 220 - (y%22<1 ? 44 : 0);
    let g = .96, b = .88;
    if (arch<87) {
      v = arch>83 ? 119 : arch>76 ? 237 : arch>70 ? 155 : arch>64 ? 221 : 51;
      if (y>144 && arch>64 && abs(sin(Math.atan2(y-144,a)*13))<.08) v = 87;
    }
    if (arch<57 && y>6) {
      v = 93 + 9*sin(.7*x+sin(.045*y)) - .13*y;
      g = .68; b = .47;
      if (a<2 || a%11<1) v *= .46;
      if (y===36 || y===112 || y===144) v = 134;
      if (abs(y-33)<3 || abs(y-109)<3 || abs(y-141)<3) v = 33;
      if (hypot(a-10,y-84)<4) v = 223;
      if (y>144) {
        v = (abs(sin(Math.atan2(y-144,a)*6))<.10) ? 144 : 38;
        g = .97; b = 1.02;
      }
    }
    if (y>235) v *= 1-(y-235)*.024;
    v += (rng()-.5)*16;
    pixels.set([v,v*g,v*b,255],(x+y*192)*4);
  }
  const map = repeat(pixels,192,256);
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.07,roughness:.82});
}

// Rectangular hipped, mansard or ridged roof, normalised around its eaves.
function roofProfile(rings: [number, number, number][]) {
  const pos: number[] = [], uv: number[] = [];
  const corner = (i: number, j: number, cap = false) => {
    const [x, y, z] = rings[i];
    const px = j % 4 < 2 ? x : -x, pz = j % 4 === 0 || j % 4 === 3 ? z : -z;
    pos.push(px, y, pz);
    if (cap) uv.push(.5 + px, .5 + pz);
    else uv.push(j / 2, y);
  };
  for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < 4; j++) {
      corner(i-1,j); corner(i-1,j+1); corner(i,j);
      if (rings[i][j % 2 ? 0 : 2] > 0) {
        corner(i,j); corner(i-1,j+1); corner(i,j+1);
      }
    }
  }
  if (rings[rings.length - 1][0] > 0 && rings[rings.length - 1][2] > 0) {
    for (const j of [0,1,2,0,2,3]) corner(rings.length - 1, j, true);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  return geometry;
}

function bays(count: number, floors: number) {
  const g = new THREE.BoxGeometry();
  const t = g.attributes.uv;
  for (let i = 0; i < t.count; i++) {
    const n = abs(g.attributes.normal.getX(i)) > .5 ? count + 1 : count;
    t.setXY(i, t.getX(i) * n / 4 + floors / 4, t.getY(i) * floors / 2);
  }
  return g;
}

const cupolas = [
  [24,-123,14], [-46,-108,11], [83,-169,19], [-16,-211,17],
  [-96,-198,20], [125,-106,14], [-90,21,16], [104,4,14],
];

export function buildQuarter(scene: THREE.Scene, m: Palette) {
  const rng = seededRandom(2104);
  const group = new THREE.Group();
  group.name = 'VESPER · terraced wards';
  scene.add(group);
  const placements: (() => void)[] = [];
  const world = new THREE.Matrix4(), local = new THREE.Matrix4();
  function batch(shape: THREE.BufferGeometry, material: THREE.MeshStandardMaterial) {
    const transforms: THREE.Matrix4[] = [], colors: number[] = [];
    placements.push(() => {
      if (!transforms.length) return;
      const mesh = new THREE.InstancedMesh(shape,material,transforms.length);
      mesh.castShadow = mesh.receiveShadow = true;
      const c = new THREE.Color();
      transforms.forEach((t,i) => { mesh.setMatrixAt(i,t); mesh.setColorAt(i,c.setHex(colors[i])); });
      group.add(mesh);
    });
    return (x:number,y:number,z:number,w:number,h:number,d:number,color=0xffffff) => {
      local.makeScale(w,h,d).setPosition(x,y,z);
      transforms.push(new THREE.Matrix4().multiplyMatrices(world,local));
      colors.push(color);
    };
  }
  const facade = carvedFacade();
  const storeys = [3,4,5,6,7].map(n => batch(bays(n%2 ? 3 : 4,n),facade));
  const portal = batch(new THREE.PlaneGeometry(),doorway());
  const dormer = batch(bays(1,1),facade);
  const stone = batch(new THREE.BoxGeometry(),m.stone);
  const retaining = batch(new THREE.BoxGeometry(),m.wall);
  const rim = batch(new THREE.BoxGeometry(),m.light);
  const tile = shingles();
  const roofs = [
    roofProfile([[.5,0,.5],[.34,.64,.4],[.018,1,.28]]),
    roofProfile([[.5,0,.5],[0,1,.49]]),
    roofProfile([[.5,0,.5],[.35,1,0]]),
    roofProfile([[.5,0,.5],[.36,.75,.32],[.26,1,.21]]),
    roofProfile([[.5,0,.5],[0,1,0]]),
  ].map(geo => batch(geo,tile));
  const gable = new THREE.BufferGeometry();
  gable.setAttribute('position',new THREE.Float32BufferAttribute([-.47,0,0,.47,0,0,0,.93,0],3));
  gable.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));
  gable.computeVertexNormals();
  const pediment = batch(gable,m.light);
  const oculus = batch(new THREE.CircleGeometry(.5,8),m.glass);
  const drum = new THREE.CylinderGeometry(.5,.5,1,8,1,true);
  const uv = drum.attributes.uv;
  for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*2,uv.getY(i)*.5);
  const lantern = batch(drum,facade);
  const band = batch(new THREE.CylinderGeometry(.5,.5,1,8),m.trim);
  const dome = batch(new THREE.LatheGeometry(
    [[.5,0],[.48,.29],[.39,.59],[.26,.81],[.1,.95],[0,1]].map(([x,y])=>new THREE.Vector2(x,y)),10),m.slate);
  const spire = batch(new THREE.ConeGeometry(.5,1,8),m.roof);
  const tip = batch(new THREE.ConeGeometry(.5,1,5),m.gold);

  const hues = [0xece7df,0xffffff,0xcbb69c,0xf1e5cd,0xe1e5eb,0xdec2a5,0xbfb7ae,0xffeccf];
  const metals = [0x3a5165,0x2c446e,0x89b1ca,0x788396,0x5b819c,0x524e49,0x93bbce,0xc58344,0x688b94];
  const pick = (list:number[]) => list[floor(rng()*list.length)];

  function house(x:number,z:number,pavement:number,w:number,d:number,angle:number) {
    world.makeRotationY(angle).setPosition(x,pavement,z);
    const tone = pick(hues), lead = pick(metals);
    const floors = 3 + floor(rng()*4.2);
    const h = floors * (3.42 + rng() * .65), roofStyle = floor(rng()*5);
    const rise = w * (.4 + rng()*.51) * (roofStyle === 4 ? 1.25 : 1);
    storeys[floors-3](0,h/2,0,w,h,d,tone);
    const baysWide = floors%2 ? 3 : 4, bay = w/baysWide;
    portal(baysWide===3 ? 0 : bay*.5,h/floors*.5+.11,d*.5+.042,bay,h/floors-.22,1,tone);
    stone(0,-2.83,0,w+.33,6.1,d+.33,tone);
    rim(0,h-.16,0,w+.52,.42,d+.52,tone);
    if (rng() < .54) rim(0,h*floor(floors*.55)/floors,0,w+.27,.23,d+.27,tone);
    if (rng() < .45) {
      for (const side of [-1,1]) stone(side*w*.48,h*.5,d*.495,.45,h,.34,tone);
    }
    if (rng() < .09) {
      // Round bell lantern set back behind the cornice.
      const b = w*.82, lift = w*.48;
      lantern(0,h+lift*.5,0,b,lift,b,tone);
      band(0,h+lift,0,b+.34,.42,b+.34);
      dome(0,h+lift+.15,0,b+.12,b*.56,b+.12);
      tip(0,h+lift+b*.56+.97,0,.38,1.95,.38);
      return;
    }
    roofs[roofStyle](0,h,0,w+.36,rise,d+.36,lead);
    if (roofStyle===1) {
      pediment(0,h,.5*d+.19,w+.36,rise,1,tone);
      oculus(0,h+rise*.38,.5*d+.203,w*.18,w*.18,1);
      rim(0,h+rise,0,.18,.18,d+.39,tone);
    }
    if (roofStyle===4) tip(0,h+rise+.71,0,.26,1.87,.26);
    if (roofStyle!==4 && rng() < .73) {
      const side = rng()>.5 ? 1 : -1;
      const stack = rise * .85 + 1.68;
      stone(side*w*.29,h+stack*.5,-d*.21,.81,stack,1.07,tone);
      rim(side*w*.29,h+stack,-d*.21,1.07,.36,1.33,tone);
    }
    if (roofStyle < 4 && roofStyle!==1 && rng() < .82) {
      const height = min(3.1,rise*.74);
      const z0 = d*.32;
      dormer(0,h+height*.5,z0,w*.32,height,d*.32,tone);
      roofs[1](0,h+height,z0,w*.38,height*.59,d*.35,lead);
    }
    if (rng()<.125) {
      const side = rng()>.5 ? 1 : -1;
      const b = w*.38, lift = rise*.7+.9;
      const fx = side*w*.36, fz = d*.34;
      lantern(fx,h+lift*.5-.09,fz,b,lift+.18,b,tone);
      band(fx,h+lift,fz,b+.22,.27,b+.22);
      spire(fx,h+lift+b,fz,b+.34,b*2,b+.34);
      tip(fx,h+lift+b*2+.36,fz,.2,.94,.2);
    }
  }

  // Four terraces meet the inner enceinte without occupying its courtyard.
  // Each retaining block supports several irregular lots and runs down to bedrock.
  function ward(x0:number,x1:number,z0:number,z1:number,nx:number,nz:number) {
    const dx = (x1-x0)/nx, dz = (z1-z0)/nz;
    for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) {
      const x = x0+(i+.5)*dx, z = z0+(j+.5)*dz;
      const north = z < -72;
      const slope = north ? 17 + .088 * (-z) : 20 + .042*abs(z);
      const elevation = round(slope + .042*x + 4*sin(.05*x+.028*z) + 3.5*cos(.052*z-.021*x));
      world.identity();
      retaining(x,elevation*.5-2,z,dx,elevation+4,dz);
      const plots = north ? (rng()<.24 ? 5 : 4) : (rng()<.3 ? 2 : 3);
      const rows = north ? 3 : 2;
      const pitch = dx/plots;
      const twist = .14*sin(z*.051+x*.023)+.075*cos(x*.043);
      for (let r=0;r<rows;r++) for (let q=0;q<plots;q++) {
        if (rng()<.042) continue;
        const w = pitch*(.66+.17*rng()), d = dz/rows*(.68+.14*rng());
        const a = twist+(rng()-.5)*.16;
        const sx = w*.55+.45 + abs(a)*d*.55, sz = d*.55+.45 + abs(a)*w*.55;
        const px = THREE.MathUtils.clamp(x + (q+.5-plots*.5)*pitch + (rng()-.5)*1.1,x0+sx,x1-sx);
        const pz = THREE.MathUtils.clamp(z + (r+.5-rows*.5)*dz/rows + (rng()-.5)*1.14,z0+sz,z1-sz);
        if (cupolas.some(([cx,cz,rad]) => hypot(px-cx,pz-cz)<rad+hypot(w,d)*.5+.3)) continue;
        house(px,pz,elevation,w,d,a);
      }
    }
  }
  ward(-290,290,-288,-72,18,9);
  ward(-290,-68,-72,145,7,9);
  ward(68,290,-72,145,7,9);
  ward(-290,290,145,310,18,7);
  for (const flush of placements) flush();
}
