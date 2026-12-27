import {abrasionGLSL} from './damage.js';
// Adapted from the in-house Hell Rider 3 vehicle body and decal kit.
// Fitted to the simulation's vehicle envelopes. Three coordinates are used throughout
// construction (the windscreen faces -Z). All trim shares one draw call per vehicle.
import { tools } from './coachwork.js';
import * as THREE from 'three';
import { reflectionGLSL, reflectionUniforms } from './reflections.js';
import { VEHICLES, fleetStyles } from './traffic-fleet.js';
const palette = [0xa1afbb, 0x76808b, 0x94272b, 0x323942, 0xdce2e5, 0x264460, 0xa7967c, 0x182026];
const white = 0xffffff,
  ink = 0x111519,
  trim = 0x272b2e,
  steel = 0xacb6be,
  ivory = 0xe7e9e5;
const sides = [-1, 1],
  tau = 2 * Math.PI;

// Atlas coordinates leave a gutter around every decal to keep distance mipmaps usable.
const columns = 4,
  rows = 12,
  cellW = 256,
  cellH = 96,
  pad = 8;
const atlasW = columns * cellW,
  atlasH = rows * cellH;
const plate = 1,
  grille = 11,
  head = 12,
  tail = 13,
  wheel = 14,
  windowPane = 15;
function vehicleDecals() {
  if (typeof document === 'undefined') return null;
  const sheet = document.createElement('canvas');
  sheet.width = atlasW;
  sheet.height = atlasH;
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, atlasW, atlasH);
  const rect = (col, ...args) => {
    ctx.fillStyle = col;
    ctx.fillRect(...args);
  };
  function tile(id, gradient) {
    ctx.setTransform(1, 0, 0, 1, (id % columns) * cellW + pad, Math.floor(id / columns) * cellH + pad);
    const g = ctx.createLinearGradient(0, 0, 0, 80);
    gradient.split(' ').forEach((s, i, a) => g.addColorStop(i / (a.length - 1), '#' + s));
    rect(g, -pad, -pad, cellW, cellH);
  }
  function lettering(text, color, size, y = 42, width = 221) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + size + 'px "Arial Narrow", "PingFang TC", sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(text, 120, y, width);
  }
  [
    'BFK-3715',
    'ACQ-7829',
    'BLE-6316',
    'AKN-1268',
    'BQE-7031',
    'AJX-3026',
    'BJQ-8961',
    'AYX-5073',
    'TDA-5158',
    'KLA-3217',
  ].forEach((number, i) => {
    tile(plate + i, i === 8 ? 'ffffff fef3eb' : 'cecdcc faf8ed e9e8dd');
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#555858';
    ctx.strokeRect(1, 1, 238, 78);
    for (const x of [49, 186]) rect('#666666', x, 5, 6, 5);
    lettering(number, i >= 8 ? '#ac2028' : '#16171b', 57, 43);
  });
  tile(grille, '16171a 101014 1b1d1e');
  for (let y = 2; y < 80; y += 11) {
    rect('#53585b', 0, y, 240, 1.7);
    rect('#080b0c', 0, y + 2, 240, 3);
  }
  tile(head, '182026 5a6468 232933 111318');
  for (const x of [54, 123, 184]) {
    const g = ctx.createRadialGradient(x, 33, 0, x, 33, 31);
    ['#ffffff', '#e9faff', '#d3e1e2', '#68747b', '#adbfc5', '#2a3641'].forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, 33, 31, 0, tau);
    ctx.fill();
  }
  rect('#edfaff', 10, 64, 220, 6);
  tile(tail, '400408 9e1724 610208 1f090b');
  for (let x = 10; x < 228; x += 7) rect('#d51319', x, 10, 5, 25);
  rect('#fe5340', 7, 19, 225, 8);
  rect('#ff2112', 14, 34, 211, 5);
  rect('#ecdbcd', 29, 50, 177, 12);
  for (let x = 29; x < 205; x += 8) rect('#bba79b', x, 50, 2, 12);
  tile(wheel, '080910 272d33 070708');
  ctx.translate(120, 40);
  ctx.scale(3, 1);
  const ring = (r, tint) => {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fill();
  };
  ring(39, '#363939');
  ring(38, '#1c2022');
  ring(31, '#101214');
  ring(29, '#b4b8bb');
  ring(27, '#393e42');
  ring(25, '#111316');
  for (let k = 0; k < 10; k++) {
    ctx.rotate(tau / 10);
    rect('#8f9396', -3, 3, 6, 25);
    rect('#ebebea', -2, 7, 2.5, 21);
  }
  ring(9, '#a2a8a8');
  ring(4, '#262b33');
  tile(windowPane, '111c22 425462 29393f 16232b 0d171f');
  // Faint streaks and top tint provide depth in the glass at grazing angles.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 240, 80);
  ctx.clip();
  ctx.transform(1, 0, -0.78, 1, 0, 0);
  for (const [x, w] of [
    [16, 35],
    [57, 2],
    [165, 19],
    [187, 5],
    [257, 29],
  ])
    rect('#d6e5ec16', x, 0, w, 80);
  ctx.restore();
  rect('#0b1119', 0, 0, 240, 5);
  rect('#080f13', 0, 76, 240, 4);
  rect('#18262a', 0, 5, 240, 1.5);
  ['TAXI', '台北市', '計程車', '多元車隊'].forEach((s, i) => {
    tile(16 + i, 'fffcdd ffe795');
    lettering(s, '#a21618', 59);
  });
  const routes = ['307  台北車站', '信義幹線', '藍 5  市政府', '台北 ↔ 台中'];
  routes.forEach((s, i) => {
    tile(20 + i, '111616 151512');
    lettering(s, '#ff9a30', 54);
    for (let y = 0; y < 80; y += 4) rect('#181716aa', 0, y, 240, 1);
    for (let x = 0; x < 240; x += 4) rect('#181716aa', x, 0, 1, 80);
  });
  ['台北客運', '電動公車', '市民小巴', '東海假期', '早安麵包', '大台北宅配', '低溫配送', '鮮乳專送'].forEach(
    (s, i) => {
      tile(24 + i, 'e6eaeb fdfdf9');
      lettering(s, ['#20736a', '#3152a4', '#ca3422'][i % 3], 53);
    },
  );
  tile(32, '125195 0d417e');
  lettering('BCT-5023', '#f5f5ef', 62);
  tile(33, 'ffc021 ffba14');
  lettering('北市  5158', '#aa1918', 54);
  tile(34, 'a5b0b3 e1e3de c1c8c9');
  for (let x = 4; x < 240; x += 14) {
    rect('#8c9799', x, 0, 1.5, 80);
    rect('#e1e4e3', x + 2, 0, 2, 80);
  }
  tile(35, 'fff3d7 fffbf3');
  lettering('教 練 車', '#bb0208', 52);
  tile(36, 'e6eaeb fdfdf9');
  lettering('中華郵政', '#19723e', 50);
  for (const [i, tag] of [
    'TDD-9261',
    'TBS-5379',
    'TDA-1838',
    'TCL-4180',
    'KAA-3819',
    'KLG-6703',
    'KAB-8105',
    'KAH-2695',
  ].entries()) {
    tile(37 + i, 'd6d7d4 fffdf1 e8e7de');
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#555858';
    ctx.strokeRect(1, 1, 238, 78);
    lettering(tag, '#ac2028', 57, 43);
  }
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// A single atlas and per-vertex finish let lacquer, glass, rubber and lit signs share
// a material and still respond differently to the same moving reflection.
function createAutoMaterial() {
  const material = new THREE.MeshPhysicalMaterial({ clearcoat: .94, clearcoatRoughness:.084, vertexColors: true, map: vehicleDecals(), envMapIntensity:.49 });
  material.name = '台北汽車烤漆與玻璃';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms,reflectionUniforms);
    shader.vertexShader = `
      attribute vec3 finish;
      attribute vec2 pivot;
      attribute vec4 travel;
      attribute vec4 dent;
      varying vec4 vDent;
      varying vec3 vFinish;
      varying vec2 signals;
      varying vec3 bodyPoint;
    ` + shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      mat2 turn = mat2(travel.y,-travel.x,travel.x,travel.y);
      if (pivot.x>0.) objectNormal.yz=turn*objectNormal.yz;
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vDent=dent;
      if (pivot.x>0.) transformed.yz=turn*(position.yz-pivot)+pivot;
      else if(dent.w>0.) {
        vec2 dir=vec2(sin(dent.z),cos(dent.z));
        vec2 delta=position.xz-dent.xy;
        vec2 st=vec2(dot(delta,vec2(dir.y,-dir.x)),position.y-.61);
        float d=length(vec3(delta,st.y*1.08));
        float crush=(1.-smoothstep(.05,.45+dent.w*1.03,d))*dent.w;
        float crease=sin(8.*st.x-13.*st.y)+.33*sin(22.*st.x+16.*st.y);
        float beam=st.y-.173+.21*abs(st.x)+.039*sin(6.*st.x);
        float valley=exp(-135.*beam*beam);
        float lip=exp(-125.*pow(abs(beam-.145),2.));
        transformed.xz-=dir*crush*(.36+.052*crease+.151*valley-.084*lip);
        transformed.xz+=vec2(dir.y,-dir.x)*crush*(.022*crease-.119*st.x);
        transformed.y+=crush*(.033*crease+.184*smoothstep(-.08,.35,st.y)+.042*lip-.037*valley);
      }
      vFinish=finish;
      signals=travel.zw;
      bodyPoint=position;
    `);
    shader.fragmentShader = `
      varying vec3 vFinish;
      varying vec2 signals;
      varying vec3 bodyPoint;
      varying vec4 vDent;
      ${abrasionGLSL}
      ${reflectionGLSL}
      float fleck(vec2 p) {
        vec3 r=fract(p.xyx*vec3(.1289,.3137,.2871));
        r+=dot(r,r.yzx+31.41);
        return fract((r.x+r.z)*r.y);
      }
    ` + shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
      #include <metalnessmap_fragment>
      float damageMask=vDent.w*(1.-smoothstep(.21,1.18,length(vec3(bodyPoint.xz-vDent.xy,bodyPoint.y-.68))));
      float paint=1.-step(.01,abs(vFinish.x-.235));
      float pane=1.-step(.01,abs(vFinish.x-.105));
      float lamp=1.-step(.01,abs(vFinish.z-.72));
      float tailLamp=lamp*step(diffuseColor.g*1.7,diffuseColor.r)*step(.9,bodyPoint.z);
      float roadSpray=(1.-smoothstep(.22,.65,bodyPoint.y))*(.55+.45*signals.y);
      vec2 panelUV=vec2(bodyPoint.x*1.12+bodyPoint.z,bodyPoint.y+.37*bodyPoint.z);
      float dirt=fleck(floor(panelUV*vec2(271.,91.)));
      float closeUp=1.-smoothstep(6.,22.,length(vViewPosition));
      float diffuseWear=roadSpray*(.23+.31*dirt*closeUp);
      diffuseColor.rgb*=1.-diffuseWear;
      diffuseColor.rgb*=mix(1.,.76+.37*signals.y,paint);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.095,.074),diffuseWear*.18);
      float mica=fleck(floor(panelUV*1050.))-.5;
      float sparkle=closeUp*paint*max(mica,0.)*.067;
      diffuseColor.rgb*=1.+sparkle;
      roughnessFactor = vFinish.x+roadSpray*.112+paint*(mica*.037-.079);
      metalnessFactor = vFinish.y+.118*paint;
      totalEmissiveRadiance += diffuseColor.rgb*(vFinish.z+tailLamp*(1.38+signals.x*5.8));
      float headlight=lamp*step(bodyPoint.z,-.6)*step(.39,diffuseColor.g);
      totalEmissiveRadiance += headlight*diffuseColor.rgb*vec3(4.4,3.8,2.9);
    `).replace('#include <lights_physical_fragment>',`
      if(damageMask>.01) {
        vec3 dentNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        normal=normalize(mix(normal,dentNormal,damageMask*.52));
        roughnessFactor=mix(roughnessFactor,.58,damageMask*.73);
        totalEmissiveRadiance*=1.-smoothstep(.11,.41,damageMask);
      }
      #include <lights_physical_fragment>
      material.clearcoat*=paint*(1.-roadSpray*.77)+pane*.32;
      material.clearcoatRoughness=clamp(.041+roughnessFactor*.29,.067,.57);
    `).replace('#include <opaque_fragment>',`
      // Fresnel highlights with the buildings at this intersection in the
      // paint, windows and chrome, as distinct from the distant HDR sky.
      if(vFinish.y>.29) {
        vec3 I=-normalize(vViewPosition);
        vec3 R=inverseTransformDirection(reflect(I,normal),viewMatrix);
        vec3 wpAuto=cameraPosition-vViewPosition*mat3(viewMatrix);
        float incidence=clamp(-dot(I,normal),0.,1.);
        vec3 street=localRadiance(wpAuto,R,roughnessFactor*(1.-paint*.41)+roadSpray*.16);
        float clearcoat=schlick(.142,incidence);
        float mirror=clearcoat*paint+schlick(.238,incidence)*pane+.51*step(.69,vFinish.y);
        vec3 reflected=min(street,vec3(7.))*(1.+paint*.41);
        outgoingLight=mix(outgoingLight*(1.-.55*pane-.124*paint),reflected,mirror*(1.-roadSpray*.57));
      }
      if(vDent.w>0.) {
        outgoingLight=scrape(outgoingLight,bodyPoint,vDent);
        if(pane>.5 && vDent.w>.54) {
          vec2 delta=bodyPoint.xz-vDent.xy;
          vec2 st=vec2(dot(delta,vec2(cos(vDent.z),-sin(vDent.z))),bodyPoint.y-1.127);
          float distanceToHit=length(delta);
          float visibility=(1.-smoothstep(.93,1.46,distanceToHit))*smoothstep(.54,.98,vDent.w);
          float r=length(st);
          float theta=atan(st.y,st.x);
          float line=sin(theta*8.+sin(theta*31.)*.51+.19*sin(75.*r)+.067*sin(211.*r));
          float ring=sin(r*81.+2.1*sin(9.*theta)+.72*sin(theta*29.));
          float crack=1.-smoothstep(.012,.145,abs(line));
          crack+=.76*(1.-smoothstep(.03,.26,abs(ring)))*(1.-smoothstep(.034,.243,r));
          outgoingLight+=vec3(.78,.87,.91)*crack*visibility*(1.-smoothstep(.14,.62,r));
        }
      }
      #include <opaque_fragment>
    `);
  };
  return material;
}
const lacquer = [0.235, 0.32, 0],
  rubber = [0.8, 0, 0],
  chrome = [0.2, 0.72, 0],
  glass = [0.105, 0.4, 0],
  vinyl = [0.48, 0.06, 0],
  lamp = [0.16, 0.05, 0.72],
  display = [0.35, 0, 0.95];
const pigments = new Map();
function shade(color, m = 1) {
  if (!pigments.has(color)) pigments.set(color, new THREE.Color(color));
  const c = pigments.get(color);
  return [c.r * m, c.g * m, c.b * m];
}
class Shell {
  position = [];
  color = [];
  finish = [];
  uv = [];
  index = [];
  wheels = [];
  point(p, c, f, tile = 0, u = 0.5, v = 0.5) {
    const index = this.position.length / 3;
    this.position.push(...p);
    this.color.push(...c);
    this.finish.push(...f);
    this.uv.push(
      ((tile % columns) * cellW + pad + u * (cellW - 2 * pad)) / atlasW,
      1 - (Math.floor(tile / columns) * cellH + pad + (1 - v) * (cellH - 2 * pad)) / atlasH,
    );
    return index;
  }
  quad(a, b, c, d, color, finish = lacquer, tile = 0) {
    const tint = shade(color);
    const i = this.point(a, tint, finish, tile, 0, 0);
    this.point(b, tint, finish, tile, 1, 0);
    this.point(c, tint, finish, tile, 1, 1);
    this.point(d, tint, finish, tile, 0, 1);
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  // Horizontal perimeter rings, from sill to roof. Duplicating the cap vertices keeps
  // the top folds crisp while the corners blend continuously around the bodywork.
  loft(rows, color, finish = lacquer, radius = 0.18) {
    const curved=!this.distant && rows[0][3]-rows[0][2]>1.6 && radius>.11;
    const n=this.detail?12:3;
    const coachwork=curved && this.detail && finish===lacquer;
    if(coachwork) {
      // Interpolate shoulder and rocker sections with cubic tangents. Extra
      // cross sections sample the flare of the wing and bonnet crease.
      const src=rows;
      rows=[];
      for(let j=0;j<src.length;j++) {
        const a=src[j],b=src[j+1];
        rows.push(a);
        if(!b) break;
        const lo=src[j-1]||a,hi=src[j+2]||b;
        for(const t of [1/3,2/3]) {
          rows.push([0,1,2,3,4].map(i=>{
            const v=a[i]??1,w=b[i]??1;
            const l=(w-(lo[i]??1))*.44,r=((hi[i]??1)-v)*.44;
            return v+(w-v)*t*t*(3-2*t)+t*(1-t)*((1-t)*l-t*r);
          }));
        }
      }
    }
    const rings = rows.map(([y, x, front, back, m = 1]) => {
      const r = Math.min(x * 0.78, (back - front) * 0.36, radius);
      const points = [];
      for (const [sx, sz] of [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ]) {
        const cx = sx * (x - r),
          cz = (sz === 1 ? back : front) - sz * r;
        const angle = (points.length * tau) / (this.distant ? 8 : 4*(n+1)) - Math.PI / 2;
        for (let k = 0; k <= n; k += this.distant ? n : 1) {
          const a = angle + (k * Math.PI) / (2*n);
          points.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
        }
      }
      if (curved) {
        const smooth=[];
        for (let i=0;i<points.length;i++){
          const a=points[i], next=points[(i+1)%points.length];
          smooth.push(a);
          if (i%(n+1)!==n) continue;
          const side=Math.abs(next[2]-a[2])>1;
          for (const t of (coachwork?Array.from({length:21},(_,j)=>(j+1)/22):[.065,.21,.5,.79,.935])) {
            const arc=4*t*(1-t);
            smooth.push([a[0]+t*(next[0]-a[0])+(side?.009*Math.sign(a[0])*arc:0),
              y,a[2]+t*(next[2]-a[2])+(side?0:.004*Math.sign(a[2])*arc)]);
          }
        }
        return { points:smooth, tint:shade(color,m) };
      }
      return { points, tint: shade(color, m) };
    });
    let last;
    for (const { points, tint } of rings) {
      const ids = points.map((p) => this.point(p, tint, finish));
      if (last)
        for (let k = 0; k < ids.length; k++) {
          const j = (k + 1) % ids.length;
          this.index.push(last[k], ids[k], ids[j], last[k], ids[j], last[j]);
        }
      last = ids;
    }
    for (const dir of sides) {
      const { points, tint } = rings.at(dir === 1 ? -1 : 0);
      const ids = points.map((p) => this.point(p, tint, finish));
      if (dir > 0) ids.reverse();
      for (let i = 2; i < ids.length; i++) this.index.push(ids[0], ids[i - 1], ids[i]);
    }
  }
  // Front and tail graphics use d = -1 and +1 respectively.
  face(d, x, y, z, w, h, c, f, tile, taper = 1, rake = 0) {
    const l = (d * w) / 2,
      b = y - h / 2,
      t = y + h / 2;
    if(this.detail && w>.19 && y<.97 && Math.abs(z)>1.35) {
      const nx=Math.ceil(w/.068),ny=Math.ceil(h/.068),color=shade(c);
      for(let j=0;j<=ny;j++) for(let k=0;k<=nx;k++) {
        const u=k/nx,v=j/ny;
        const i=this.point([x+l*(2*u-1)*(1+(taper-1)*v),b+v*h,z+rake*v],color,f,tile,u,v);
        const prev=i-nx-1;
        if(j && k) this.index.push(prev-1,prev,i,prev-1,i,i-1);
      }
      return;
    }
    this.quad(
      [x - l, b, z],
      [x + l, b, z],
      [x + l * taper, t, z + rake],
      [x - l * taper, t, z + rake],
      c,
      f,
      tile,
    );
  }
  side(d, x, y, z, l, h, c, f, tile) {
    const a = (d * l) / 2,
      b = y - h / 2,
      t = y + h / 2;
    this.quad([x, b, z + a], [x, b, z - a], [x, t, z - a], [x, t, z + a], c, f, tile);
  }
  box(x, y, z, w, h, l, c, f = vinyl) {
    for (const d of sides) {
      this.face(d, x, y, z + (d * l) / 2, w, h, c, f);
      this.side(d, x + (d * w) / 2, y, z, l, h, c, f);
      const a = (d * w) / 2,
        b = y + (d * h) / 2,
        k = l / 2;
      this.quad([x - a, b, z + k], [x + a, b, z + k], [x + a, b, z - k], [x - a, b, z - k], c, f);
    }
  }
  geometry(width, length, lights, axles, paint) {
    const g = new THREE.BufferGeometry();
    for (const key of ['position', 'color', 'finish', 'uv'])
      g.setAttribute(key, new THREE.Float32BufferAttribute(this[key], key === 'uv' ? 2 : 3));
    if (this.hasCabin) {
      const solid=[],windows=[];
      for (let i=0;i<this.index.length;i+=3) {
        const j=this.index[i];
        const list=this.finish[3*j]===glass[0] && this.position[3*j+1]>.885 ? windows : solid;
        list.push(j,this.index[i+1],this.index[i+2]);
      }
      g.setIndex(solid.concat(windows));
      g.addGroup(0,solid.length,0);
      g.addGroup(solid.length,windows.length,1);
    } else g.setIndex(this.index);
    if(this.detail) {
      const p=g.attributes.position;
      for(let i=0;i<this.panels;i++) {
        const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
        if(y<.166) continue;
        const step=THREE.MathUtils.smoothstep, peak=a=>Math.exp(-a*a);
        const u=Math.abs(x)/(.482*width),v=z/(.492*length);
        const shoulder=step(y,.295,.64),rake=step(y,.83,1.47);
        const door=step(u,.53,.975)*(1-step(y,.83,1.04));
        const arch=peak((Math.abs(v)-.618)/.186);
        const pressed=peak((y-.743-v*.069)/.046)*.014-peak((y-.605-v*.078)/.131)*.019;
        const side=door*(pressed+.045*arch*peak((y-.614)/.224)-.014*peak((y-.378)/.074));
        const wing=step(y,.67,.93)*step(-v,.399,.84);
        const crown=step(y,.713,1.11)*(.052-.099*u*u);
        const crease=wing*(.035*peak((u-.66-.13*(v+.8))/.11)-.014*peak((u-.49)/.12));
        const slope=(this.crossover?.092:.134)*step(-v,.42,1.08)*step(y,.227,.94);
        const bow=(.146*step(-v,.745,1.)-.097*step(v,.729,1.))*u*u;
        const haunch=step(v,-.52,.85)*(.039+.038*u)*shoulder;
        const canopy=rake*(.064*v*v+.081*u*u);
        const skin=x*(1-rake*.066)+Math.sign(x)*side;
        const raked=z*(1-.078*rake)+bow+step(-v,.81,1.1)*.052*shoulder;
        p.setXYZ(i,skin,y+crown+haunch+crease-slope-canopy,raked);
      }
    }
    g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const sx = width / (max.x - min.x),
      sz = length / (max.z - min.z);
    const cz = (min.z + max.z) / 2;
    g.translate(-(min.x + max.x) / 2, 0, -cz);
    g.scale(sx, 1, sz);
    const pivot = new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2);
    for (const [start,stop,r,z] of this.wheels)
      for (let i=start; i<stop; i++) pivot.setXY(i,r,(z-cz)*sz);
    g.setAttribute('pivot',pivot);
    for (const v of Object.values(lights)) {
      v[0] *= sx;
      v[2] = (v[2] + cz) * sz;
    }
    axles.front = (axles.front + cz) * sz;
    axles.rear = (axles.rear + cz) * sz;
    g.userData = { lights, axles, paint, optics:!!this.detail };
    if(this.seat) {
      const [x,y,z]=this.seat;
      g.userData.driver=[x*sx,y,(z-cz)*sz];
    }
    return g;
  }
}

// Bevelled tyres, tyre wells and alloy wheels. Disks use radial UVs so their
// markings stay centred even on the small delivery trucks.
function tyres(b, x, r, positions) {
  const steps = 32;
  for (const z of positions)
    for (const d of sides) {
      const vertex = (a, depth, k, color, material, tile) => {
        const dy = Math.cos(a),
          dz = Math.sin(a);
        return b.point(
          [d * (x + depth), Math.max(0, r + k * r * dy), z + d * k * r * dz],
          shade(color),
          material,
          tile,
          0.5 - dz * 0.5,
          0.5 + (k ? dy * 0.5 : 0),
        );
      };
      const circle = (depth, k, c, f, tile) =>
        Array.from({ length: steps }, (_, i) => vertex((tau * i) / steps, depth, k, c, f, tile));
      const tyre = [
        circle(-0.16, 1, ink, rubber),
        circle(0.037, 1, ink, rubber),
        circle(0.061, 0.91, trim, rubber),
      ];
      const start=b.position.length/3;
      const rim = circle(0.062, 0.91, b.detail?ink:white, vinyl, b.detail?0:wheel);
      const hub = vertex(0, 0.062, 0, b.detail?ink:white, vinyl, b.detail?0:wheel);
      // Machined outer lips, raised spokes, wheel nuts and a dark hub ring.
      const loop=(inner,outer)=>{
        for (let i=0;i<steps;i++) {
          const j=(i+1)%steps;
          b.index.push(inner[i],outer[i],outer[j],inner[i],outer[j],inner[j]);
        }
      };
      loop(circle(.067,.646,trim,rubber),circle(.074,.694,steel,chrome));
      loop(circle(.075,.694,steel,chrome),circle(.064,.74,ink,rubber));
      loop(circle(.075,.04,ink,chrome),circle(.081,.187,steel,chrome));
      const spoke=(a,depth,k,t,c)=>vertex(a+t,depth,k,c,chrome,0);
      for(let m=0;m<10;m++){
        const a=m*tau/10;
        const i=spoke(a,.08,.185,-.167,0x757e87);
        spoke(a,.072,.662,.089,0x858a8b);
        spoke(a,.072,.662,.19,0xced5dc);
        spoke(a,.085,.185,.167,0xdededd);
        b.index.push(i,i+1,i+2,i,i+2,i+3);
        if (m%2===0) b.box(d*(x+.083),r+r*.123*Math.cos(a),z+d*r*.123*Math.sin(a),.011,.013,.013,trim,chrome);
      }
      if(b.detail) {
        // Grooved shoulder, bead seat and a ventilated brake rotor sit at
        // distinct depths behind the swept split spokes. Only the wheel
        // parts are within the pivot range.
        loop(circle(.059,.91,0x232323,rubber),circle(.047,.976,0x212123,rubber));
        loop(circle(.062,.796,0x1b1c1d,rubber),circle(.063,.817,0x313031,rubber));
        loop(circle(.062,.893,0x292929,rubber),circle(.063,.91,0x191a1b,rubber));
        loop(circle(.066,.563,0x242329,vinyl),circle(.071,.606,0x464952,chrome));
        loop(circle(.065,.273,0x58585c,vinyl),circle(.065,.538,0x777873,chrome));
        loop(circle(.065,.141,ink,rubber),circle(.083,.264,0x67696a,chrome));
        for(let k=0;k<36;k++) {
          const a=k*tau/36;
          const i=vertex(a,.067,.463,0x1c2021,vinyl);
          vertex(a+.055,.067,.488,0x29292a,vinyl);
          vertex(a+.013,.067,.514,ink,vinyl);
          b.index.push(i,i+2,i+1);
          const groove=vertex(a,.042,.995,0x0c0e0e,rubber);
          vertex(a+.112,.06,.919,0x1f2021,rubber);
          vertex(a+.131,.06,.919,0x1e1f1e,rubber);
          vertex(a+.024,.042,.995,ink,rubber);
          b.index.push(groove,groove+1,groove+2,groove,groove+2,groove+3);
        }
        for(let k=0;k<5;k++) {
          const a=tau*k/5+.28;
          const i=spoke(a,.081,.223,-.1,0xd4d2cc);
          spoke(a,.077,.664,-.229,0x62666c);
          spoke(a,.079,.664,-.121,0xbdbfbe);
          spoke(a,.088,.221,.037,steel);
          b.index.push(i,i+1,i+2,i,i+2,i+3);
        }
        loop(circle(.086,.081,ink,chrome),circle(.089,.114,steel,chrome));
        loop(circle(.089,.014,0x29292a,vinyl),circle(.089,.081,0x202328,vinyl));
      }
      b.wheels.push([start,b.position.length/3,r,z]);
      if(b.detail) {
        const {rail}=tools(b);
        const arc=rad=>Array.from({length:25},(_,j)=>{
          const a=(j-12)*.147;
          return [d*(x+.029),r+rad*r*Math.cos(a),z+r*rad*Math.sin(a)];
        });
        rail(arc(1.126),.015,0x131619,rubber);
        rail(arc(1.172),.013,b.paint,lacquer);
      }
      const arc = (depth, k, c) =>
        Array.from({ length: 21 }, (_, i) => vertex((tau * (i - 10)) / steps, depth, k, c, rubber));
      const arch = arc(0.017, 1.12, 0x0a0b0c);
      const edge = arc(0.018, 1.18, trim);
      for (let i = 0; i < steps; i++) {
        const j = (i + 1) % steps;
        for (let k = 1; k < tyre.length; k++) {
          const lo = tyre[k - 1],
            hi = tyre[k];
          b.index.push(lo[i], lo[j], hi[j], lo[i], hi[j], hi[i]);
        }
        b.index.push(hub, rim[i], rim[j]);
        if (i < 20) b.index.push(arch[i], edge[i], edge[j], arch[i], edge[j], arch[j]);
        if (i >= 2 && i <= 20) b.index.push(arch[0], arch[i - 1], arch[i]);
      }
    }
}

function mirrors(b, x, y, z, paint) {
  for (const d of sides) {
    if(b.detail) {
      const {rail,dome}=tools(b);
      const cx=d*(x+.038);
      rail([[d*(x-.109),y-.063,z],[d*(x-.019),y-.039,z],[cx,y,z]],.026,trim,rubber,8,7);
      dome(cx,y,z,.086,.054,.067,0x16191d,vinyl,16,.8);
      dome(cx,y+.011,z-.009,.09,.047,.066,paint,lacquer,16,.78);
      dome(cx,y+.002,z+.046,.079,.041,.025,0x65787b,chrome);
      rail([[cx-.068,y-.002,z-.047],[cx,y-.005,z-.075],[cx+.068,y-.003,z-.047]],.005,0xe3e2d9,chrome,6,7);
      continue;
    }
    b.box(d * (x - 0.014), y - 0.048, z, 0.15, 0.045, 0.085, ink);
    b.box(d * (x + 0.051), y, z, 0.143, 0.093, 0.099, paint, lacquer);
    b.face(1, d * (x + 0.051), y, z + 0.051, 0.126, 0.073, 0x849092, glass, 0, 0.85);
    b.face(-1, d * (x + 0.051), y - 0.012, z - 0.051, 0.126, 0.012, 0xdadbd2, chrome);
  }
}

// The near LOD replaces the printed end caps. Recess the lamp bowls in the
// fenders and layer the chrome, projector, DRL, grille vanes and number plate
// in depth, so changing lanes changes their parallax and occlusion.
function coach(b,x,e,h,plateID,body,taxi,tall) {
  const {rail,ring,form,dome}=tools(b);
  const graphite=[.29,.51,0], polished=[.15,.6,0], led=[.14,.18,2.2];
  const f=-e-.018, low=tall?.421:.393;
  const nose=(w,y,height,z,ink,finish=graphite,p=.48)=>{
    form([[z+.066,w*.956,height*.93,0,y],[z+.014,w,height,0,y],[z,w*.974,height*.88,0,y]],
      ink,finish,24,p);
  };
  const wide=tall?.484:taxi?.42:.438;
  const cy=h-.058;
  nose(x*(wide+.033),cy,.121,f-.031,steel,chrome);
  nose(x*wide,cy,.112,f-.041,0x0a0e13,vinyl);
  for(let j=0;j<6;j++) {
    const y=cy-.077+j*.03,w=x*wide*(.86+Math.sin(Math.PI*j/5)*.09);
    const z=f-.052+Math.abs(2-j)*.002;
    b.box(0,y,z,w*2,.013,.018,0x282c32,graphite);
    b.box(0,y+.006,z-.01,w*1.996,taxi?.008:.0035,.004,taxi||j===4?0xc5c4bd:0x697279,chrome);
  }
  if(!taxi) for(let i=-7;i<=7;i++) b.box(.041*i,cy,f-.043,tall?.014:.006,.166,.013,trim,vinyl);
  // Lower intake has its own lip, fog lamp pods, and cooling fins.
  nose(x*.643,low,.106,f-.026,0x22262b,graphite,.61);
  nose(x*.609,low,.088,f-.033,ink,vinyl,.57);
  for(let j=-2;j<=2;j++) b.box(0,low+.029*j,f-.041,x*(1.16-.043*j-.046*j*j),.012,.019,0x363a3b,graphite);
  rail([[-x*.95,.277,f+.241],[-x*.764,.266,f+.048],[-x*.524,.26,f-.053],
    [0,.25,f-.065],[x*.524,.26,f-.053],[x*.764,.266,f+.048],[x*.95,.277,f+.241]],.022,ink,vinyl,9,22);
  rail([[-x*.76,.282,f+.031],[-x*.535,.267,f-.066],[0,.257,f-.084],
    [x*.535,.267,f-.066],[x*.76,.282,f+.031]],.006,steel,chrome,6,16);
  for(const d of sides) {
    const fog=d*x*.738;
    form([[f+.11,.128,.107,fog,low+.029,.027*d],[f+.016,.126,.098,fog,low+.024,.026*d],
      [f-.013,.109,.086,fog,low+.029,.025*d]],0x181c20,graphite,20,.52,d*.028);
    rail([[d*x*.615,low-.048,f-.048],[d*x*.801,low-.037,f-.005],[d*x*.845,low+.038,f+.019],
      [d*x*.84,low+.135,f+.024]],.009,steel,chrome,6,11);
    ring(fog,low+.042,f-.029,.036,.036,.005,steel,chrome,16);
    dome(fog,low+.042,f-.032,.03,.03,.01,0x657580,polished,12);
    b.box(fog,low-.011,f-.033,.119,.011,.022,0xe8e5cf,led);
    const ly=h-.028, center=d*x*.696, rise=d*(tall?.018:taxi?.029:.039);
    const width=x*(tall?.216:.244);
    for(const [offset,k,c,mat] of [[.016,1,0x373f45,polished],[.005,.96,0xa9b9c4,chrome],
      [-.004,.91,0x0c1117,graphite]]) {
      const z=f+.021+offset;
      form([[z+.085,width*k,.093*k,center,ly,rise],[z,width*k,.088*k,center,ly,rise],
        [z-.016,width*k*.975,.084*k,center,ly,rise]],c,mat,26,.59,d*.048);
    }
    // Small warm source behind the cooler rings, separated from the DRLs.
    if(taxi) {
      for(let j=-2;j<=2;j++)
        form([[f+.014+j*.013,.031,.034,center+d*j*.053,ly+.006*j],
          [f-.028+j*.013,.021,.024,center+d*j*.053,ly+.006*j]],j===-1||j===1?0xffeacd:0x7e92a1,j===-1||j===1?lamp:polished,12,.48);
    }
    else for(const k of [-1,1]) {
      const px=center+d*k*.073, y=ly+k*.014, z=f-.02+k*.017,r=k>0?.053:.046;
      dome(px,y,z+.014,r*1.16,r*1.14,.037,0x838b92,chrome,18);
      ring(px,y,z-.014,r,r*.964,.005,0xb6bfc6,chrome);
      dome(px,y,z-.014,r*.85,r*.86,.013,0x36485c,polished,18);
      ring(px,y,z-.025,r*.682,r*.68,.0034,0xccedff,led);
      dome(px,y,z-.031,r*.46,r*.424,.008,0xfef9ee,lamp,16);
    }
    const pipe=[[d*x*.489,ly-.065,f-.055],[d*x*.535,ly-.093,f-.046],
      [d*x*.716,ly-.071,f-.023],[d*x*.867,ly-.017,f+.017],[d*x*.943,ly+.054,f+.071]];
    rail(pipe,tall?.006:.008,0xd0e3ee,led,7,14);
    rail([[d*x*.464,ly+.023,f-.054],[d*x*.687,ly+.074,f-.023],[d*x*.887,ly+.102,f+.048],
      [d*x*.964,ly+.111,f+.173]],.009,0x303437,graphite,7,14);
    for(let j=0;j<4;j++) b.box(d*x*(.866+j*.014),ly+.029+j*.01,f+.021+j*.012,.008,.034,.012,0xce7b2c,polished);
    // Behind the lamp, a painted shoulder returns into the front wing.
    rail([[d*x*.481,h+.065,f+.025],[d*x*.57,h+.11,f+.107],
      [d*x*.643,h+.16,f+.431],[d*x*.786,h+.187,f+.927]],.004,0x454647,vinyl,5,15);
    rail([[d*x*.46,h+.063,f+.021],[d*x*.573,h+.109,f+.118],
      [d*x*.62,h+.16,f+.427],[d*x*.77,h+.187,f+.913]],.008,body,lacquer,6,13);
    for(const [z,y] of [[f-.006,.567],[e+.022,.514]])
      dome(d*x*.869,y,z+(z<0?.048:-.057),.015,.015,.009,0x878781,vinyl,8);
    const X=d*x*.687;
    form([[e-.126,x*.31,.084,X,h,.023*d],[e-.025,x*.279,.086,X,h,.033*d],
      [e+.022,x*.258,.068,X,h,.032*d]],0x410818,polished,24,.62,-d*.069);
    for(let j=0;j<2;j++)
      rail([[d*x*.386,h-.035+j*.049,e+.069],[d*x*.594,h-.051+j*.074,e+.055],
        [d*x*.792,h-.017+j*.066,e+.022],[d*x*.915,h+.036+j*.027,e-.045],
        [d*x*.976,h+.062,e-.178]],.011,0xfe1c10,lamp,7,14);
    for(let j=0;j<6;j++) {
      const x1=d*x*(.51+j*.044);
      b.box(x1,h-.014+j*.005,e+.062-j*.009,.026,.021,.009,0xb02015,lamp);
    }
    b.box(d*x*.734,.371,e-.003,.195,.029,.042,0x8b0e0a,polished);
    form([[e-.103,.094,.044,d*x*.62,.251],[e+.011,.092,.041,d*x*.62,.251]],
      steel,chrome,16,.59);
    form([[e+.011,.08,.033,d*x*.62,.251],[e+.015,.08,.033,d*x*.62,.251]],
      ink,vinyl,16,.59);
  }
  b.box(0,.288,e-.014,x*1.57,.082,.081,trim,vinyl);
  b.box(0,h-.137,e+.018,x*1.44,.019,.026,steel,chrome);
  for(const d of sides) {
    const z=d<0?f-.081:e+.057,y=d<0?.523:.527;
    b.box(0,y,z-d*.025,.445,.155,.045,ink,vinyl);
    b.face(d,0,y,z,.421,.143,white,vinyl,plateID);
    for(const side of sides) for(const row of sides)
      dome(.185*side,y+.052*row,z+.003*d,.006,.006,.004,0x5e6162,chrome,8);
    const cz=d<0?f-.08:e+.025,cy=h-.019;
    dome(0,cy,cz,.072,.044,.015,0x161923,polished);
    ring(0,cy,cz+d*.014,.061,.034,.005,steel,chrome);
    rail([[-.036,cy-.012,cz+d*.018],[0,cy+.02,cz+d*.019],[.036,cy-.012,cz+d*.018]],.005,0xe5e6e3,chrome);
  }
  return {front:[x*.699,h-.03,e+.057],rear:[x*.682,h,-e-.051]};
}

function seams(b,side,x,h,e,roofX,ft,f,bar,r,baseX,bottom,top,body) {
  const {rail,dome}=tools(b);
  const sx=v=>v*side, edge=(u,y,z)=>[sx(x*u),y,z];
  const line=[edge(.926,h+.061,-e+.114),edge(1.006,h+.034,-e+.395),
    edge(1.014,h+.024,f+.11),edge(1.014,h+.026,bar),edge(1.011,h+.051,r-.193),
    edge(.956,h+.063,e-.075)];
  rail(line,.006,body,lacquer,5,18);
  for(const z of [bar-.163,bar+.735]) {
    dome(sx(x*1.005),h+.008,z,.014,.034,.113,0x393c3c,vinyl,12);
    rail([[sx(x+.007),h+.007,z-.087],[sx(x+.031),h+.01,z-.061],
      [sx(x+.033),h+.011,z+.049],[sx(x+.008),h+.01,z+.088]],.013,body,lacquer,8,10);
    rail([[sx(x+.041),h+.019,z-.061],[sx(x+.044),h+.019,z+.049]],.003,steel,chrome);
  }
  rail([[sx(baseX+.018),bottom,f+.088],[sx(roofX+.019),top,ft+.047],
    [sx(roofX+.019),top,bar+.033]],.013,ink,rubber);
  rail([[sx(baseX+.012),bottom-.008,f+.072],[sx(baseX+.012),bottom-.009,bar],
    [sx(baseX+.012),bottom-.008,r-.125]],.009,steel,chrome);
  rail([edge(1.001,.299,f+.22),edge(1.021,.267,bar),edge(1.001,.284,r-.45)],
    .017,0x272c31,vinyl,7,7);
  rail([edge(1.003,.319,f+.22),edge(1.023,.288,bar),edge(1.003,.303,r-.45)],
    .005,0x929696,chrome,6,7);
}

function trimEnds(b, x, end, height, id, heavy = false) {
  for (const d of sides) {
    const front = d === -1,
      z = end * d;
    const low = heavy ? 0.54 : 0.44;
    const lightX = x * (heavy ? 0.74 : 0.702);
    const wide = x * (heavy ? 0.26 : 0.422);
    for (const s of sides) {
      const sign = d * s;
      const inner = s * lightX - (d * wide) / 2,
        outer = s * lightX + (d * wide) / 2;
      const h = heavy ? 0.162 : 0.148;
      const ly = height + (front ? -0.035 : 0);
      const p = (xx, top) => {
        const k = (Math.abs(xx) - lightX) / wide;
        const offset = heavy ? 0 : 0.093 * Math.max(0, k) + (top ? 0.018 : 0);
        return [
          xx,
          ly + (top ? 1 : -1) * h * (0.48 + k * 0.22) + (heavy ? 0 : 0.061 * k),
          z + d * (0.012 - offset),
        ];
      };
      const texture = front ? head : tail;
      const tint = shade(white);
      // Split across the bumper's rounded corner without restarting the lamp texture.
      const i = b.point(p(inner, false), tint, lamp, texture, 0, 0);
      b.point(p(s * lightX, false), tint, lamp, texture, 0.5, 0);
      b.point(p(outer, false), tint, lamp, texture, 1, 0);
      b.point(p(outer, true), tint, lamp, texture, 1, 1);
      b.point(p(s * lightX, true), tint, lamp, texture, 0.5, 1);
      b.point(p(inner, true), tint, lamp, texture, 0, 1);
      b.index.push(i, i + 1, i + 4, i, i + 4, i + 5, i + 1, i + 2, i + 3, i + 1, i + 3, i + 4);
      const xx = s * x;
      // Thin wraparound edge of lens on the quarter panel.
      if (!heavy) {
        const a = p(sign > 0 ? outer : inner, false),
          c = p(sign > 0 ? outer : inner, true);
        const m = [xx, ly + 0.047, z - d * 0.26],
          n = [xx * 0.985, ly + 0.09, z - d * 0.26];
        const col = front ? 0xcad5dc : 0xb2141b;
        if (sign > 0) b.quad(a, m, n, c, col, lamp);
        else b.quad(m, a, c, n, col, lamp);
      }
      b.face(d, s * x * 0.73, low - 0.021, z + d * 0.005, x * 0.19, 0.035, front ? 0xe2edf6 : 0x940818, lamp);
    }
    if (front) {
      b.face(d, 0, height - 0.065, z + d * 0.008, x * 0.984, 0.194, ink, vinyl, 0, 0.88);
      b.face(d, 0, height - 0.064, z + d * 0.01, x * 0.9, 0.155, white, vinyl, grille, 0.89);
      for(const sign of sides) {
        b.face(d, sign*x*.68, low-.04, z+d*.012, x*.285,.127,ink,rubber,0,.78);
        b.face(d, sign*x*.68, low-.051, z+d*.018, x*.214,.016,steel,chrome);
        b.face(d, sign*x*.68, low-.016, z+d*.017, x*.132,.014,0xffffdd,lamp);
      }
      b.face(d, 0, height + 0.033, z + d * 0.013, x * 0.91, 0.016, steel, chrome);
      b.face(d, 0, low - 0.046, z + d * 0.013, x * 1.21, 0.116, white, vinyl, grille, 0.85);
    } else if (!heavy) {
      b.face(d, 0, height + 0.03, z + d * 0.008, x * 1.1, 0.023, 0x7c0a13, lamp);
      b.face(d, 0, height - 0.056, z + d * 0.008, x * 0.72, 0.022, steel, chrome);
      for(const sign of sides) {
        b.face(d,sign*x*.744,low-.093,z+d*.006,x*.193,.032,0x6f0f14,vinyl);
        b.face(d,sign*x*.59,height-.066,z+d*.013,x*.164,.017,steel,chrome);
      }
      b.face(d, 0, low - 0.108, z + d * 0.001, x * 1.47, 0.052, ink, rubber);
    }
    b.face(d, 0, low + 0.088, z + d * 0.019, 0.42, 0.161, trim, rubber, 0, 1.15);
    b.face(d, 0, low + 0.088, z + d * 0.022, 0.39, 0.134, white, vinyl, id);
    b.face(d, 0, height - 0.012, z + d * 0.019, 0.078, 0.042, steel, chrome, 0, 0.83);
  }
  const place = x * (heavy ? 0.74 : 0.702);
  return { rear: [place, height, -end - 0.03], front: [place, height - 0.035, end + 0.03] };
}

// Fractions of wheel-to-bumper length used for front and rear glass rake.
const profiles = {
  hatch: [1.49, -0.265, -0.087, 0.435, 0.336],
  estate: [1.56, -0.253, -0.08, 0.466, 0.394],
  fastback: [1.424, -0.29, -0.089, 0.414, 0.143],
  notch: [1.45, -0.252, -0.081, 0.347, 0.172],
  micro: [1.53, -0.32, -0.086, 0.452, 0.368],
  mpv: [1.77, -0.348, -0.17, 0.468, 0.407],
  utility: [1.74, -0.262, -0.131, 0.448, 0.415],
  lift: [1.47, -0.304, -0.066, 0.441, 0.21],
  panel: [1.98, -0.39, -0.251, 0.477, 0.437],
};

// Curved glass reflects the sky at the centre and more street near the pillars.
function windscreen(b, d, bottom, top, z, zt, baseX, roofX, wiper) {
  const segments = b.detail?16:8,
    tint = shade(white);
  const glassPoint = (u, v, offset = 0) => {
    const s = u * 2 - 1;
    const crown = 0.04 * (1 - s * s);
    return [
      d * s * (baseX + (roofX - baseX) * v) * 0.915,
      bottom + (top - bottom) * v,
      z + (zt - z) * v + d * (0.009 + crown + offset + (b.detail?.098*v*(1-v):0)),
    ];
  };
  const steps=b.detail?7:1;
  for(let j=0;j<=segments;j++) for(let k=0;k<=steps;k++){
    const u=j/segments,v=k/steps;
    const i=b.point(glassPoint(u,v),tint,glass,windowPane,u,v),a=i-steps-1;
    if(j && k) b.index.push(a-1,i-1,i,a-1,i,a);
  }
  if(b.detail) {
    const {rail}=tools(b);
    for(const v of [.01,.957,.997])
      rail(Array.from({length:13},(_,j)=>glassPoint(j/12,v,.006)),v===.957?.012:.008,ink,rubber);
    if(d<0) for(const u of [.078,.483]){
      rail([glassPoint(u,.027,.014),glassPoint(u+.156,.068,.016),glassPoint(u+.364,.095,.019)],.008,ink,rubber);
      rail([glassPoint(u+.031,.018,.02),glassPoint(u+.212,.068,.024)],.008,0x373c41,vinyl);
    }
  }
  function stripe(u1, v1, u2, v2, thickness, color, finish) {
    b.quad(
      glassPoint(u1, v1, 0.007),
      glassPoint(u2, v2, 0.007),
      glassPoint(u2, v2 + thickness, 0.007),
      glassPoint(u1, v1 + thickness, 0.007),
      color,
      finish,
    );
  }
  if (d > 0) {
    stripe(0.387, 0.901, 0.613, 0.901, 0.051, 0xf8281c, lamp);
    if (wiper) {
      stripe(0.32, 0.083, 0.51, 0.026, 0.029, trim, rubber);
      stripe(0.192, 0.093, 0.468, 0.093, 0.041, ink, rubber);
    }
  } else {
    for (const u of [0.074, 0.479]) stripe(u, 0.024, u + 0.373, 0.074, 0.028, ink, rubber);
  }
}
// Recessed cabin. The glazing is a separate draw over opaque trim, seat
// backs, an inset parcel shelf and the front occupants.
function cabin(b,body,bottom,top,f,r,ft,rt,baseX,roofX,number,panel) {
  const H=top-bottom
  const bar=(f+r)*.5-.08
  b.box(0,bottom+.006,(f+r)*.5,baseX*1.92,.028,r-f,0x11171a,rubber)
  b.box(0,bottom+.041,f+.23,baseX*1.64,.066,.42,0x1a1f24,vinyl)
  b.box(0,bottom+.029,r-.24,baseX*1.55,.041,.43,0x202323,vinyl)
  for(const d of sides){
    const x=d*baseX*.55
    b.box(x,bottom+H*.208,bar+.04,.414,H*.46,.126,0x212326,rubber)
    b.box(x,bottom+H*.535,bar+.026,.237,H*.29,.103,0x222427,rubber)
    b.box(x,bottom+H*.325,rt-.21,.26,H*.36,.113,0x222427,rubber)
    const bx=d*(baseX+.015),tx=d*(roofX+.015)
    function pillar(az,atz,bz,btz,color,mat) {
      const p=[bx,bottom,az],q=[bx,bottom,bz],s=[tx,top,btz],t=[tx,top,atz]
      if(d>0) b.quad(q,p,t,s,color,mat)
      else b.quad(p,q,s,t,color,mat)
    }
    pillar(bar-.047,bar-.036,bar+.046,bar+.052,0x11161b,vinyl)
    pillar(f,ft,f+.12,ft+.077,body,lacquer)
    pillar(panel?bar+.035:r-(H>.56?.27:.178),panel?bar+.043:rt-.124,r,rt,body,lacquer)
    for(const end of sides){
      const z=end>0?r:f,zt=end>0?rt:ft;
      const p=[bx,bottom,z],q=[d*baseX*.908,bottom,z+.011*end],
        t=[tx,top,zt],s=[d*roofX*.908,top,zt+.011*end]
      if(d*end>0) b.quad(p,q,s,t,body,lacquer)
      else b.quad(q,p,t,s,body,lacquer)
    }
    // Silhouettes are recessed behind the glass instead of printed on it.
    if(d===1 && number%3) continue
    const z=bar-.27
    const head=bottom+Math.min(.328,H*.63)
    function volume(cx,cy,cz,rx,ry,rz,color) {
      const ring=(a,t)=>[cx+rx*Math.sin(t)*Math.cos(a),cy-ry*Math.cos(t),cz+rz*Math.sin(t)*Math.sin(a)]
      for(let i=0;i<8;i++) for(let j=0;j<4;j++){
        const a=i*tau/8,c=a+tau/8,h=j*tau/8,k=h+tau/8
        b.quad(ring(a,h),ring(a,k),ring(c,k),ring(c,h),color,rubber)
      }
    }
    if(b.detail && d<0) {
      b.seat=[x,bottom-.925,z+.034];
      const {ring,rail}=tools(b);
      ring(x,bottom+.054,z-.261,.144,.098,.014,0x1c1e21,rubber);
      rail([[x-.142,bottom+.056,z-.264],[x+.142,bottom+.056,z-.264]],.021,trim,rubber);
      continue
    }
    volume(x,bottom+.027,z,.202,.18,.119,number%2?0x49545d:0x374554)
    volume(x,head-.022,z,.087,.119,.101,0x815947)
    volume(x,head+.026,z+.019,.092,.098,.098,0x201f20)
    if(d<0) {
      b.box(x,bottom+.092,z-.251,.292,.031,.042,ink,rubber)
      b.box(x,bottom+.058,z-.245,.023,.085,.031,ink,rubber)
    }
  }
  b.box(0,top-.026,ft+.07,.176,.061,.046,ink,rubber)
  b.box(0,top-.011,(ft+rt)*.5,roofX*1.8,.022,rt-ft,0x28292b,rubber)
}

function passenger(b, m, body, number) {
  const { type, width, length: l, frame, kit } = m;
  const x = width * 0.482,
    e = l * 0.492;
  const tall = type === 'suv' || frame === 'mpv',
    panel = frame === 'panel';
  const y = tall || panel ? 1.048 : 0.931;
  const [h, a, u, c, v] = profiles[frame];
  const roof = h + (tall && h < 1.6 ? 0.157 : 0);
  const height = y - 0.16;
  b.crossover=tall;
  b.loft(
    [
      [0.175, x * 0.92, -e + 0.21, e - 0.19, 0.28],
      [0.233, x * 0.98, -e + 0.115, e - 0.1, 0.47],
      [0.32, x * 0.992, -e + 0.014, e - 0.024, 0.61],
      [0.404, x, -e, e, 0.91],
      [0.507, x*.997, -e, e, 0.82],
      [height - 0.11, x * 0.976, -e, e, 0.92],
      [height + 0.032, x, -e, e, 1.04],
      [height + 0.064, x * 0.998, -e + 0.016, e - 0.006, 0.85],
      [height + 0.11, x * 0.984, -e + 0.096, e - 0.036, 0.95],
      [y, x * 0.946, -e + 0.43, e - 0.084],
      [y + 0.026, x * 0.921, a * l, c * l],
    ],
    body,
    lacquer,
    b.detail?.386:.254,
  );
  const baseX = x * (b.detail?.944:.926),
    roofX = x * (panel ? 0.891 : tall ? 0.793 : 0.76);
  const bottom = y + 0.025,
    top = roof - 0.106;
  const f = l * a,
    r = l * c,
    ft = l * u,
    rt = l * v;
  cabin(b,body,bottom,top,f,r,ft,rt,baseX,roofX,number,panel);
  b.hasCabin=true;
  b.loft(
    [

      [top, roofX, ft, rt],
      [roof - 0.042, roofX * 0.97, ft + 0.039, rt - 0.026],
      [roof, roofX * 0.86, ft + 0.14, rt - 0.143],
      [roof + 0.018, roofX * 0.65, ft + 0.288, rt - 0.26],
    ],
    body,
    lacquer,
    0.123,
  );
  for (const d of sides) {
    const z = d === 1 ? r : f,
      zt = d === 1 ? rt : ft;
    windscreen(b, d, bottom, top, z, zt, baseX, roofX, frame !== 'notch');
    if (d === 1 && frame !== 'notch') b.box(0, roof - 0.082, rt + 0.028, roofX * 1.93, 0.048, 0.14, body, lacquer);
    const bar = (f + r) * 0.5 - 0.08;
    const spans = [[f + 0.108, ft + 0.069, bar - 0.041, bar - 0.031]];
    if (!panel) {
      const rear = r - (tall ? 0.259 : 0.167);
      if (frame === 'estate' || frame === 'mpv') {
        spans.push(
          [bar + 0.04, bar + 0.049, rear - 0.46, rt - 0.536],
          [rear - 0.397, rt - 0.47, rear, rt - 0.122],
        );
      } else spans.push([bar + 0.04, bar + 0.049, rear, rt - 0.091]);
    }
    for (const [az, atz, bz, btz] of spans) {
      const bx = d * (baseX + 0.015),
        tx = d * (roofX + 0.015);
      const p = [bx, bottom, az],
        q = [bx, bottom, bz],
        s = [tx, top, btz],
        t = [tx, top, atz];
      if (d > 0) b.quad(q, p, t, s, white, glass, windowPane);
      else b.quad(p, q, s, t, white, glass, windowPane);
    }
    b.side(d, d * (baseX + 0.018), bottom - 0.016, (f + r) / 2, r - f - 0.176, 0.022, steel, chrome);
    b.side(d, d * (x+.012), 0.29, 0, l * 0.52, 0.058, tall ? trim : body, vinyl);
    if(b.detail) seams(b,d,x,height,e,roofX,ft,f,bar,r,baseX,bottom,top,body);
    else for (const z of [bar - 0.156, bar + 0.747])
      b.box(d * (x - 0.006), y - 0.13, z, 0.039, 0.034, 0.157, steel, chrome);
    for (const z of [bar, bar - 0.94, bar + 0.894]) {
      const seam = [
        [0.34, 0.998],
        [0.5, 1.004],
        [height - 0.11, 0.992],
        [height + 0.043, 1.005],
        [y, 0.951],
      ];
      for (let i = 1; i < seam.length; i++) {
        const [lo, bx] = seam[i - 1],
          [hi, tx] = seam[i];
        b.quad(
          [d * (x * bx+.011), lo, z + d * 0.005],
          [d * (x * bx+.011), lo, z - d * 0.005],
          [d * (x * tx+.011), hi, z - d * 0.005],
          [d * (x * tx+.011), hi, z + d * 0.005],
          trim,
          rubber,
        );
      }
    }
    if (tall || kit === 'rails' || kit === 'roofbox')
      b.box(d * roofX * 0.79, roof + 0.045, (ft + rt) / 2, 0.047, 0.062, rt - ft - 0.332, steel, chrome);
    if (type === 'taxi') b.side(d, d * (x + 0.008), 0.605, bar - 0.435, 0.619, 0.169, white, vinyl, 33);
    if (panel && ['postal', 'freezer'].includes(kit))
      b.side(d, d * baseX, 1.366, 0.551, 1.78, 0.494, white, vinyl, kit === 'postal' ? 36 : 30);
  }
  mirrors(b, x, bottom + 0.069, f + 0.223, body);
  if (type === 'taxi') {
    const z = 0.04;
    b.loft(
      [
        [roof, 0.293, z - 0.162, z + 0.162],
        [roof + 0.171, 0.23, z - 0.116, z + 0.116],
        [roof + 0.19, 0.211, z - 0.107, z + 0.107],
      ],
      0xffe5a1,
      lamp,
      0.048,
    );
    for (const d of sides)
      b.face(d, 0, roof + 0.088, z + d * 0.168, 0.379, 0.141, white, display, 16, 0.96, -d * 0.038);
  }
  if (kit === 'roofbox')
    b.loft(
      [
        [roof + 0.068, 0.386, -0.63, 1.05],
        [roof + 0.21, 0.532, -0.855, 1.159],
        [roof + 0.33, 0.484, -0.522, 1],
        [roof + 0.384, 0.291, -0.264, 0.83],
      ],
      trim,
      lacquer,
      0.241,
    );
  if (kit === 'ladder') {
    for (const d of sides) b.box(d * 0.26, roof + 0.112, 0.078, 0.052, 0.071, l * 0.666, steel, chrome);
    for (let i = -4; i <= 4; i++) b.box(0, roof + 0.105, i * 0.342 + 0.074, 0.543, 0.041, 0.045, steel, chrome);
  }
  if (kit === 'spoiler') {
    for (const d of sides) b.box(d * 0.478, y + 0.068, e - 0.29, 0.046, 0.151, 0.115, ink);
    b.box(0, y + 0.151, e - 0.289, x * 1.71, 0.042, 0.17, body, lacquer);
  }
  return b.detail ? coach(b,x,e,height,number,body,type==='taxi',tall) : trimEnds(b, x, e, height, number);
}

function transit(b, m, body, number) {
  const { width, length: l, frame, kit } = m;
  const x = width * 0.482,
    e = l * 0.495;
  const shuttle = frame === 'shuttle',
    coach = frame === 'coach';
  const route = shuttle ? 2 : coach ? 3 : kit === 'battery' ? 1 : 0;
  const roof = shuttle ? 2.673 : coach ? 3.318 : 3.101;
  const sill = coach ? 1.481 : 1.132;
  b.loft(
    [
      [0.236, x * 0.962, -e + 0.063, e - 0.041, 0.45],
      [0.316, x, -e, e, 0.88],
      [0.88, x, -e, e],
      [1.06, x, -e + 0.03, e - 0.021],
    ],
    body,
    lacquer,
    0.14,
  );
  b.loft(
    [
      [1.056, x - 0.005, -e + 0.031, e - 0.022],
      [roof - 0.119, x, -e + 0.18, e - 0.094],
      [roof, x * 0.92, -e + 0.302, e - 0.212],
    ],
    ivory,
    lacquer,
    0.157,
  );
  const panes = shuttle ? 5 : coach ? 7 : 8;
  const span = (2 * e - 0.504) / panes;
  for (const d of sides) {
    const sx = x * d;
    b.side(d, sx * 1.004, (roof - 0.209 + sill) / 2, 0, l - 0.439, roof - 0.212 - sill, ink, vinyl);
    for (let i = 0; i < panes; i++) {
      const z = -e + 0.252 + (i + 0.5) * span;
      const door = d === 1 && (i === 0 || (i === 4 && !shuttle && !coach));
      const y = (roof - 0.307 + sill) / 2;
      if (door) {
        b.side(1, x + 0.009, (roof - 0.023) / 2, z, span - 0.028, roof - 0.493, trim, rubber);
        for (const s of sides)
          b.side(
            1,
            x + 0.013,
            (roof + 0.3) / 2,
            z + s * span * 0.222,
            span * 0.393,
            roof - 1.002,
            white,
            glass,
            windowPane,
          );
      } else {
        b.side(d, sx * 1.009, y, z, span - 0.077, roof - sill - 0.412, white, glass, windowPane);
        b.side(d, sx * 1.011, y + 0.193, z, span - 0.076, 0.029, ink, rubber);
        if (coach) b.side(d, sx * 1.012, 0.713, z, span - 0.037, 0.487, 0x9cabb1, chrome);
      }
    }
    b.side(d, sx * 1.008, 0.91, 0, l - 0.465, 0.052, 0xf9b429, vinyl);
    b.side(d, sx * 1.021, 0.623, -l * 0.055, 1.682, 0.428, white, vinyl, 24 + route);
    const h = roof - 1.147;
    b.face(
      d,
      0,
      1.02 + h / 2,
      d * e,
      x * 1.854,
      h,
      white,
      glass,
      windowPane,
      0.982,
      d * (d === 1 ? -0.041 : -0.115),
    );
    b.face(d, 0, roof - 0.408, d * (e - 0.015), x * 1.591, 0.366, white, display, 20 + route);
    if (d === 1) {
      b.face(1, 0, 1.275, e + 0.012, x * 1.154, 0.393, white, vinyl, 24 + route);
      b.face(1, 0, 0.807, e + 0.012, x * 0.947, 0.234, white, vinyl, grille);
    } else {
      b.box(0, 1.117, -e - 0.028, x * 1.46, 0.039, 0.042, ink);
    }
    b.box(d * (x + 0.038), 2.106, -e + 0.32, 0.125, 0.453, 0.133, trim);
    b.box(d * (x - 0.03), 2.311, -e + 0.32, 0.22, 0.059, 0.07, trim);
  }
  for (const p of route === 1 ? [-0.244, 0, 0.244] : [0.211]) {
    b.loft(
      [
        [roof, 0.76, l * p - 0.865, l * p + 0.865],
        [roof + 0.161, 0.709, l * p - 0.697, l * p + 0.697],
      ],
      0xb1b9ba,
      vinyl,
      0.102,
    );
    for (let i = -3; i <= 3; i++) b.box(0, roof + 0.163, l * p + i * 0.137, 0.983, 0.011, 0.066, trim);
  }
  return trimEnds(b, x, e, 0.784, number, true);
}

function commercial(b, m, body, number) {
  const { width, length: l, type, kit } = m;
  const large = type === 'truck',
    x = width * 0.485,
    e = l * 0.493;
  const roof = large ? 2.709 : 2.024;
  const divider = -e + (large ? 2.021 : 1.544);
  const deck = large ? 1.035 : 0.847;
  const sill = roof * 0.583;
  b.box(0, 0.537, 0, x * 1.66, 0.397, l * 0.946, ink, rubber);
  b.loft(
    [
      [0.294, x * 0.957, -e + 0.044, divider, 0.511],
      [0.382, x, -e, divider],
      [0.759, x, -e, divider],
      [sill, x, -e + 0.054, divider],
      [roof - 0.102, x * 0.964, -e + 0.289, divider],
      [roof, x * 0.871, -e + 0.433, divider - 0.095],
    ],
    body,
    lacquer,
    0.137,
  );
  b.face(
    -1,
    0,
    (roof - 0.174 + sill) / 2,
    -e + 0.023,
    x * 1.787,
    roof - 0.174 - sill,
    white,
    glass,
    windowPane,
    0.962,
    0.222,
  );
  b.face(
    1,
    0,
    (roof - 0.213 + sill) / 2,
    divider + 0.013,
    x * 1.621,
    roof - 0.213 - sill,
    white,
    glass,
    windowPane,
  );
  b.face(-1, 0, sill - 0.251, -e - 0.01, x * 1.48, 0.24, white, vinyl, grille);
  for (const d of sides) {
    const p = [d * (x + 0.007), sill, -e + 0.195],
      q = [p[0], sill, divider - 0.158];
    const r = [d * x * 0.98, roof - 0.172, divider - 0.158],
      s = [r[0], r[1], -e + 0.407];
    if (d > 0) b.quad(q, p, s, r, white, glass, windowPane);
    else b.quad(p, q, r, s, white, glass, windowPane);
    b.box(d * x, sill - 0.088, divider - 0.264, 0.036, 0.042, 0.197, ink);
    b.box(d * x * 0.973, 0.486, 0.011, 0.04, 0.091, l * 0.303, steel, chrome);
    b.box(d * x * 0.973, 0.683, 0.011, 0.04, 0.091, l * 0.303, steel, chrome);
    b.box(d * x * 0.781, 0.58, e - 0.126, 0.413, 0.268, 0.229, ink, rubber);
  }
  mirrors(b, x, sill + 0.214, -e + 0.288, trim);
  b.box(0, deck - 0.096, (divider + e) / 2, x * 2, 0.166, e - divider - 0.087, body, lacquer);
  b.box(0, 0.431, e - 0.059, x * 1.854, 0.17, 0.12, steel, chrome);
  if (['freezer', 'canvas', 'sweeper'].includes(kit)) {
    const h = roof - deck + (large ? 0.769 : 0.538);
    const canvas = kit === 'canvas';
    const start = divider + 0.086,
      z = (start + e - 0.057) / 2;
    b.loft(
      [
        [deck - 0.047, x, start, e - 0.057],
        [deck + h - 0.121, x, start, e - 0.057],
        [deck + h, x * (canvas ? 0.72 : 0.969), start + 0.043, e - 0.099],
      ],
      canvas ? 0x456648 : ivory,
      vinyl,
      0.063,
    );
    for (const d of sides) {
      if (!canvas) {
        b.side(d, d * (x + 0.003), deck + h / 2, z, e - start - 0.18, h - 0.104, white, vinyl, 34);
        b.side(
          d,
          d * (x + 0.007),
          deck + h * 0.548,
          z,
          (e - start) * 0.697,
          h * 0.304,
          white,
          vinyl,
          kit === 'cooler' ? 31 : kit === 'freezer' ? 30 : 29,
        );
      }
      b.box(d * x * 0.951, deck + h / 2, e - 0.052, 0.063, h, 0.05, steel, chrome);
      b.box(d * x * 0.324, deck + h / 2, e - 0.03, 0.043, h * 0.942, 0.054, steel, chrome);
      b.box(d * x * 0.237, deck + h * 0.267, e + 0.006, 0.285, 0.041, 0.026, trim);
      for (const t of [0.141, 0.498, 0.867])
        b.box(d * x * 0.847, deck + h * t, e - 0.02, 0.222, 0.061, 0.026, steel, chrome);
    }
    b.box(0, deck + h / 2, e - 0.04, 0.031, h, 0.043, trim);
    b.box(0, deck + h, e - 0.068, x * 1.93, 0.066, 0.092, steel, chrome);
    b.face(1, 0, deck + h * 0.744, e + 0.012, 0.685, 0.232, white, vinyl, number);
  } else if (kit !== 'compactor') {
    const h = kit === 'tipper' ? 1.151 : 0.453;
    const z = (divider + e) / 2;
    b.box(0, deck + h / 2, e - 0.061, x * 2, h, 0.085, body, lacquer);
    b.face(1, 0, deck + h / 2, e - 0.009, 1.04, 0.291, white, vinyl, 32);
    for (const d of sides) {
      b.box(d * (x - 0.023), deck + h / 2, z, 0.061, h, e - divider - 0.112, body, lacquer);
      for (let i = 0; i < 4; i++)
        b.box(
          d * (x + 0.012),
          deck + h / 2,
          divider + 0.153 + (i * (e - divider - 0.285)) / 3,
          0.055,
          h + 0.036,
          0.052,
          steel,
          chrome,
        );
      if (kit === 'cage' || kit === 'bottles') {
        for (let i = 0; i < 7; i++)
          b.box(
            d * x,
            deck + 0.838,
            divider + 0.119 + (i * (e - divider - 0.242)) / 6,
            0.032,
            1.476,
            0.033,
            steel,
            chrome,
          );
        for (let i = 0; i < 5; i++)
          b.box(d * x, deck + 0.642 + i * 0.236, z, 0.031, 0.039, e - divider - 0.143, steel, chrome);
      }
      if (kit === 'produce' || kit === 'bottles')
        for (let i = 0; i < 3; i++) {
          const pos = z + (i - 1) * 0.75;
          b.box(
            d * 0.364,
            deck + 0.426,
            pos,
            0.63,
            0.852,
            0.644,
            kit === 'produce' ? [0x9e3423, 0x378541, 0xb1802a][i] : steel,
          );
          b.box(d * 0.364, deck + 0.881, pos, 0.668, 0.059, 0.708, kit === 'produce' ? 0xd6dcac : trim);
        }
    }
  }
  return trimEnds(b, x, e, large ? 0.694 : 0.67, number, true);
}

// Carrier dimensions and variants come from the Taipei simulation. Keep the same
// paint and roof shape across the LOD boundary while omitting distant trim.
const silhouettes = {
  sedan: 'notch',
  coupe: 'fastback',
  wagon: 'estate',
  formal: 'notch',
  crossover: 'estate',
  tall: 'mpv',
  boxy: 'utility',
  fastSUV: 'fastback',
  longSUV: 'mpv',
  short: 'hatch',
  hot: 'hatch',
  compactEV: 'micro',
  cube: 'mpv',
  city: 'transit',
  evBus: 'transit',
  coach: 'coach',
  school: 'shuttle',
  shuttle: 'shuttle',
  panelVan: 'panel',
  highVan: 'panel',
  passengerVan: 'mpv',
};
const equipment = {
  batteries: 'battery',
  ladders: 'ladder',
  chiller: 'freezer',
  tarp: 'canvas',
  boom: 'tipper',
  crane: 'cage',
  rearLift: 'compactor',
  recycling: 'cage',
  barrels: 'bottles',
  sorting: 'tipper',
  branches: 'cage',
  brushes: 'sweeper',
  mast: 'roofbox',
};

function distantAuto(b, m, body, radius, front, rear) {
  const bus = m.type === 'bus',
    heavy = m.frame === 'cabover',
    tall = m.type === 'suv' || m.frame === 'mpv' || m.frame === 'panel';
  const e = m.length * 0.49,
    x = m.width * 0.466;
  b.distant = true;
  const sill = bus ? 1.13 : heavy ? 1.53 : tall ? 1.05 : 0.93;
  const roof = bus
    ? m.frame === 'shuttle'
      ? 2.7
      : 3.17
    : heavy
      ? 2.71
      : Math.max(profiles[m.frame][0], tall ? 1.65 : 0);
  const z0 = heavy || bus ? -e + 0.04 : profiles[m.frame][1] * m.length;
  const z1 = heavy ? -e + 1.96 : bus ? e - 0.04 : profiles[m.frame][3] * m.length;
  const z2 = heavy || bus ? z0 + 0.18 : profiles[m.frame][2] * m.length;
  const z3 = heavy || bus ? z1 - 0.11 : profiles[m.frame][4] * m.length;
  b.loft(
    [
      [0.16, x * 0.89, -e + 0.06, e - 0.06, 0.4],
      [0.34, x, -e, e],
      [sill, x * 0.98, -e, e],
    ],
    body,
  );
  b.loft(
    [
      [sill, x * 0.96, z0, z1],
      [roof - 0.09, x * 0.84, z2, z3],
    ],
    0x24333b,
    glass,
  );
  b.box(0, roof - 0.05, (z2 + z3) / 2, x * 1.68, 0.1, z3 - z2, bus ? ivory : body, lacquer);
  if (m.type === 'taxi') b.box(0, roof + 0.08, 0, 0.48, 0.17, 0.25, 0xffdf91, lamp);
  if (heavy) {
    const h = ['freezer', 'canvas', 'sweeper', 'compactor'].includes(m.kit) ? 2 : 0.56;
    b.box(0, sill + h / 2, (z1 + e) / 2, 2 * x, h, e - z1, m.kit === 'freezer' ? ivory : body);
  }
  const height = heavy ? 0.694 : bus ? 0.784 : sill - 0.16;
  for (const d of sides) {
    for (const sign of sides)
      b.face(d, sign * x * 0.72, height, d * (e + 0.008), x * 0.36, 0.15, white, lamp, d > 0 ? tail : head);
    for (const z of [-front, -rear]) {
      const hub = b.point([d * x, radius, z], shade(steel), vinyl, wheel);
      for (let i = 0; i <= 8; i++) {
        const c = Math.cos((i * tau) / 8),
          s = Math.sin((i * tau) / 8);
        const p = b.point(
          [d * x, radius * (1 + c), z + d * radius * s],
          shade(white),
          rubber,
          wheel,
          0.5 + s * 0.5,
          0.5 + c * 0.5,
        );
        if (i) b.index.push(hub, p - 1, p);
      }
    }
  }
  return { rear: [x * 0.72, height, -e - 0.018], front: [x * 0.72, height, e + 0.018] };
}

function compactor(b, m, body) {
  const x = m.width * 0.46,
    end = m.length * 0.485;
  b.loft(
    [
      [1, x * 0.94, -0.91, end],
      [1.29, x, -0.91, end],
      [2.67, x, -0.91, end - 0.59],
      [2.89, x * 0.81, -0.88, end - 0.89],
    ],
    body,
    lacquer,
    0.16,
  );
  b.face(1, 0, 1.67, end + 0.01, 1.6, 0.71, ink, rubber, 0, 0.95, -0.29);
  b.box(0, 1.228, end, 1.77, 0.081, 0.137, steel, chrome);
  for (const d of sides) {
    b.side(d, d * (x + 0.007), 1.62, 0.63, 2.74, 0.115, 0xe9eace, vinyl);
    b.box(d * 0.87, 1.41, end, 0.057, 0.95, 0.068, steel, chrome);
    b.box(d * 0.667, 2.95, -0.64, 0.168, 0.138, 0.16, 0xff8c20, lamp);
  }
}

function roofEquipment(b, m, kit, body) {
  const { frame, type } = m;
  const roof = profiles[frame][0] + (type === 'suv' && profiles[frame][0] < 1.6 ? 0.157 : 0);
  if (kit === 'glassRoof') {
    b.box(0, roof + 0.019, 0.144, 0.84, 0.012, 0.66, 0x1a232e, glass);
  } else if (kit === 'roofTent' || kit === 'roofBasket' || kit === 'surf') {
    for (const side of sides) b.box(0, roof + 0.065, 0.31 + side * 0.36, 1.142, 0.04, 0.049, steel, chrome);
    if (kit === 'surf') {
      b.loft(
        [
          [roof + 0.088, 0.28, -1.165, 1.45],
          [roof + 0.136, 0.26, -1.15, 1.47],
        ],
        0x4a98b5,
        lacquer,
        0.229,
      );
      for (const side of sides) b.box(0, roof + 0.133, 0.31 + side * 0.36, 0.57, 0.012, 0.035, trim);
    } else if (kit === 'roofTent') {
      b.loft(
        [
          [roof + 0.086, 0.533, -0.69, 1.32],
          [roof + 0.302, 0.48, -0.542, 1.187],
        ],
        0x87745b,
        vinyl,
        0.11,
      );
      for (const side of sides) b.box(0, roof + 0.19, 0.31 + side * 0.58, 1.055, 0.238, 0.049, trim);
    } else {
      for (const side of sides) {
        b.box(side * 0.48, roof + 0.142, 0.31, 0.029, 0.109, 1.175, trim);
        b.box(0, roof + 0.142, 0.31 + side * 0.58, 0.969, 0.109, 0.026, trim);
      }
      for (let i = -3; i <= 3; i++) b.box(i * 0.112, roof + 0.094, 0.31, 0.022, 0.02, 1.162, trim);
    }
  } else if (kit === 'spare') {
    const z = m.length * 0.45;
    const rim = (r, depth, colour, finish) => {
      const hub = b.point([0, 1.038, z + depth], shade(colour), finish);
      for (let k = 0; k <= 24; k++) {
        const a = (k * tau) / 24;
        const x = r * Math.cos(a),
          y = 1.038 + r * Math.sin(a);
        const v = b.point([x, y, z + depth], shade(colour), finish);
        b.point([x, y, z - 0.135], shade(trim), rubber);
        if (k) b.index.push(hub, v - 2, v, v - 2, v - 1, v + 1, v - 2, v + 1, v);
      }
    };
    rim(0.342, 0.174, trim, rubber);
    rim(0.284, 0.185, body, lacquer);
    b.face(1, 0, 1.038, z + 0.189, 0.112, 0.047, steel, chrome);
  }
}

function buildAuto(kind, variant, distant, detail) {
  const { w: width, l: length } = VEHICLES[kind];
  const { body: shape, equipment: kit } = fleetStyles(kind)[variant];
  const type = kind === 'garbage' ? 'truck' : kind === 'hatch' ? 'car' : kind;
  const frame = silhouettes[shape] ?? 'cabover';
  const m = { type, width, length, frame, kit: equipment[kit] ?? kit };
  const bus = type === 'bus',
    truck = type === 'truck',
    taxi = type === 'taxi';
  const id = (variant + (kind === 'hatch' ? 4 : kind === 'suv' ? 3 : 0)) % 8;
  const body = taxi
    ? kit === 'hire'
      ? 0x182528
      : 0xffb909
    : bus
      ? [0x178379, 0x25639d, 0x404e75, 0x287bbb, 0xe7ae15, 0xad4043, 0x8a4390, 0xb11520][id]
      : kind === 'garbage'
        ? [0xfeb212, 0x26825e, 0x849443, 0x177676, 0x33715d, 0xe7ab24][id]
        : truck
          ? [0x1562a2, 0x177057, 0xd4dbdc, 0x275c84, 0xdfae29, 0xb46b37][id]
          : kit === 'postal'
            ? 0x267653
            : palette[id];
  const number = taxi ? 37 + (id % 4) : bus || truck ? 41 + (id % 4) : plate + id;
  const b = new Shell();
  b.paint=body;
  b.detail=detail && !distant && !bus && !truck;
  const radius = bus ? 0.436 : truck ? 0.448 : type === 'suv' ? 0.355 : type === 'van' ? 0.333 : 0.303;
  const front = length * (truck ? 0.34 : bus ? 0.285 : 0.307);
  const rear = -length * (truck || bus ? 0.276 : 0.304);
  let lights;
  if (distant) lights = distantAuto(b, m, body, radius, front, rear);
  else {
    lights = (bus ? transit : truck ? commercial : passenger)(b, m, body, number);
    if (m.kit === 'compactor') compactor(b, m, body);
    if (kit === 'learner' || kit === 'adPanel') {
      b.box(0, 1.56, 0.58, 0.774, 0.18, 0.23, 0xffffeb, lamp);
      b.face(1, 0, 1.56, 0.7, 0.715, 0.176, white, vinyl, kit === 'learner' ? 35 : 19);
    }
    if (!bus && !truck) roofEquipment(b, m, kit, body);
    b.panels=b.position.length/3;
    tyres(b, width * 0.48, radius, [-front, -rear]);
  }
  return b.geometry(width, length, lights, { radius, front, rear }, body);
}

let paintMaterial, windowMaterial;
const models = new Map();
export function movingAuto(kind, variant, distant, detail=false) {
  const key = kind + ':' + variant + ':' + distant + ':' + detail;
  if (!models.has(key)) {
    const geometry = buildAuto(kind, variant, distant, detail);
    geometry.name = fleetStyles(kind)[variant].name;
    if (!paintMaterial) {
      paintMaterial=createAutoMaterial();
      windowMaterial=paintMaterial.clone();
      windowMaterial.onBeforeCompile=paintMaterial.onBeforeCompile;
      windowMaterial.transparent=true;
      windowMaterial.opacity=.638;
    }
    const material=geometry.groups.length ? [paintMaterial,windowMaterial] : paintMaterial;
    models.set(key,{geometry,material});
  }
  return models.get(key);
}
