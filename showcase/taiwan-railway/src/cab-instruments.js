// Instrument art lives on the actual angled panel, in two texture atlases. Only
// the small LCD atlas needs frequent uploads. Needles are independent meshes.
import * as T from 'three';

const font = '"Helvetica Neue", Arial, "PingFang TC", sans-serif';
const digits = '"SF Mono", Menlo, monospace';
const polar = (cx, cy, radius, a) => [cx + radius * Math.sin(a), cy - radius * Math.cos(a)];

export function angle(value, scale) {
  return (value / scale - .5) * 1.5 * Math.PI;
}

function write(c, x, y, str, size, fill, align = 'center', weight = 600, face = font, max = 1000) {
  c.font = `${weight} ${size}px ${face}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = fill;
  c.fillText(str, x, y + 1, max);
}

function rect(c, x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  if (!r) return c.fillRect(x, y, w, h);
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function path(c, shape, color, line) {
  c.beginPath();
  shape();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}

function atlas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  const context = canvas.getContext('2d', { alpha: false });
  // The backlight stays legible inside a bore while the faceplate catches
  // a broad, low-intensity image of the outside sky.
  const material = new T.MeshStandardMaterial({
    color: 0x0b0f12, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .97,
    roughness: .37, metalness: .05, fog: false,
  });
  const geometry = (name, width, height, circle = false) => {
    const [x, y, rw, rh] = name;
    const geo = circle ? new T.CircleGeometry(width / 2, 68) : new T.PlaneGeometry(width, height);
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + 1 + uv.getX(i) * (rw - 2)) / w, 1 - (y + 1 + (1 - uv.getY(i)) * (rh - 2)) / h);
    }
    return geo;
  };
  function draw(bounds, cb) {
    const [x, y, width, height] = bounds;
    context.save();
    context.translate(x, y);
    context.beginPath();
    context.rect(0, 0, width, height);
    context.clip();
    cb(context, width, height);
    context.restore();
    map.needsUpdate = true;
  }
  return { geometry, material, draw };
}

function gauge(c, width, pressure, limit) {
  const r = width / 2;
  c.translate(r, r);
  c.scale(r / 300, r / 300);
  const fg = pressure ? '#1a2126' : '#e6f6f4';
  const bg = c.createRadialGradient(-60, 61, 0, 0, 0, 305);
  bg.addColorStop(0, pressure ? '#e0ddd1' : '#1b242c');
  bg.addColorStop(.83, pressure ? '#c9c9c1' : '#121920');
  bg.addColorStop(.95, pressure ? '#aaa99e' : '#09141c');
  bg.addColorStop(1, pressure ? '#474847' : '#010305');
  rect(c, -300, -300, 600, 600, bg);
  const max = pressure ? 1000 : 160;
  const step = pressure ? 20 : 2;
  const arc = (radius, low, high, color, line) => path(c, () => {
    c.arc(0, 0, radius, angle(low, max) - Math.PI / 2, angle(high, max) - Math.PI / 2);
  }, color, line);
  arc(263, 0, max, fg, 2);
  if (pressure) {
    arc(277, 760, 900, '#397863', 13);
    arc(277, 900, 1000, '#b44323', 13);
  } else {
    arc(277, 0, limit, '#8dcfc5', 9);
    arc(277, limit, 140, '#7c4337', 9);
    arc(277, 140, 160, '#ed5034', 9);
    c.save();
    c.rotate(angle(limit, max));
    path(c, () => {
      c.moveTo(-16, -288);
      c.lineTo(0, -243);
      c.lineTo(16, -288);
    }, '#ffad44');
    c.restore();
  }
  for (let i = 0; i <= max; i += step) {
    const a = angle(i, max);
    const large = i % (pressure ? 100 : 10) === 0;
    path(c, () => {
      c.moveTo(...polar(0, 0, 263, a));
      c.lineTo(...polar(0, 0, large ? 228 : 245, a));
    }, fg, large ? 6 : 3);
    if (large) {
      write(c, ...polar(0, 0, 194, a), i, pressure ? 34 : 37, fg);
    }
  }
  if (pressure) {
    write(c, 0, -77, 'kPa', 38, fg);
    write(c, -32, 100, 'BC', 33, '#ad361b');
    write(c, 32, 100, 'MR', 33, fg);
    write(c, 0, 201, 'JIS   1.6', 18, '#424441', 'center', 500);
  } else {
    write(c, 0, -81, 'km/h', 32, '#bccbcf');
    write(c, 0, 238, 'SPEED', 17, '#798d92', 'center', 500, digits);
    rect(c, -109, 76, 218, 130, '#465156', 12);
    rect(c, -106, 79, 212, 124, '#020509', 9);
  }
  const gloss = c.createLinearGradient(-90, -310, 90, 40);
  gloss.addColorStop(0, 'rgba(196,221,255,.16)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  rect(c, -300, -300, 600, 400, gloss);
}

function plate(c, w, h, first, second = '', color = '#c9cfcd', background = '#21272a') {
  rect(c, 0, 0, w, h, background);
  write(c, w / 2, h * (second ? .33 : .5), first, h * (second ? .36 : .57), color, 'center', 600, font, w - 12);
  if (second) write(c, w / 2, h * .73, second, h * .27, color, 'center', 500, digits, w - 16);
}

function fixedPrint(face, regions, s) {
  const zh = s.lang === 'zh';
  face.draw(regions.speedometer, (c, w) => gauge(c, w, false, s.limit));
  face.draw(regions.pressure, (c, w) => gauge(c, w, true));
  const labels = {
    fleet: ['45ED3045', '', '#ebebdf', '#263035'],
    horn: [zh ? '鳴笛' : 'HORN'],
    emergency: [zh ? '緊急煞車' : 'EMERGENCY', '', '#181616', '#f4b337'],
    direction: [zh ? '換向' : 'REVERSER'],
    reverser: ['R    N    F'],
    notch: [zh ? '主控制器' : 'MASTER'],
    radio: [zh ? '調度無線電' : 'TRAIN RADIO', 'CH 02     408', '#dfebc3', '#384630'],
    warning: [zh ? '注意高壓' : 'HIGH VOLTAGE', 'AC   25 kV', '#282621', '#e1ad40'],
    plate: ['EMU 3000', 'ELECTRIC MULTIPLE UNIT', '#ccd0d0', '#323a40']
  };
  for (const [name, args] of Object.entries(labels)) {
    face.draw(regions[name], (c, w, h) => plate(c, w, h, ...args));
  }
  face.draw(regions.quadrant, (c, w, h) => {
    rect(c, 0, 0, w, h, '#0d1318');
    const step = h / 15;
    for (let n = 5; n >= -8; n--) {
      const y = (6 - n) * step;
      const fg = n > 0 ? '#a7e3db' : n === 0 ? '#ffffff' : n <= -8 ? '#ff5942' : '#f7b053';
      write(c, w * .4, y, notchText(n), step * .75, fg, 'center', 700, digits);
      rect(c, w * .75, y - 2, w * .22, 4, fg);
    }
  });
  face.draw(regions.paper, (c, w, h) => {
    rect(c, 0, 0, w, h, '#c7c6b7');
    write(c, w / 2, 33, zh ? '列車運轉時刻表' : 'TRAIN SCHEDULE', 30, '#223344');
    write(c, w / 2, 70, '408     EMU-3000', 26, '#294257');
    for (let i = 0; i < 11; i++) {
      const y = 92 + i * 41;
      rect(c, 16, y, w - 32, 2, '#50666e');
      if (i === 10) break;
      if (i === 0) rect(c, 20, y + 5, w - 42, 30, '#e6cf79');
      write(c, 31, y + 21, String(i + 1).padStart(2, '0'), 21, '#162d3e', 'left', 500, digits);
      write(c, 94, y + 21, i ? '—' : '08:10', 22, '#233e52', 'left', 500, digits);
      write(c, w - 62, y + 21, i ? '·' : '408', 22, '#233e52', 'center', 500, digits);
    }
    for (const x of [16, 74, 211, 304]) rect(c, x, 92, 2, 410, '#50666e');
  });
}

function notchText(n) {
  return n === -8 ? 'EB' : n < 0 ? 'B' + -n : n === 0 ? 'N' : 'P' + n;
}

const cream = '#edf6ee';
const blue = '#8de4e6';
const amber = '#ffbe55';
const green = '#75e3aa';
const red = '#ff6244';
const soft = '#a8c1c9';
const dark = '#0b151f';

function lcd(c, w, h, title, stat) {
  const shade = c.createLinearGradient(0, -5, w, h);
  shade.addColorStop(0, '#213542');
  shade.addColorStop(.6, '#0d1825');
  shade.addColorStop(1, '#0f1c28');
  rect(c, 0, 0, w, h, shade);
  rect(c, 0, 0, w, 49, '#294450');
  rect(c, 0, 49, w, 2, '#78adb7');
  write(c, 16, 25, title, 28, cream, 'left');
  write(c, w - 16, 25, stat, 29, cream, 'right', 600, digits);
}

function routePanel(c, w, h, s) {
  const zh = s.lang === 'zh';
  const doors = s.doors > .01;
  const color = doors ? amber : green;
  const elapsed = Math.max(0, Math.floor(s.time)) + 29400; // 08:10
  const clock = [elapsed / 3600 % 24, elapsed / 60 % 60, elapsed % 60]
    .map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
  lcd(c, w, h, zh ? '列車資訊   408' : 'TCMS   408', clock);
  write(c, 19, 85, zh ? '下一站' : 'NEXT', 25, soft, 'left');
  write(c, 17, 138, s.nextName, zh ? 51 : 41, cream, 'left', 650, font, 247);
  const d = Math.abs(s.nextDistance);
  const far = d >= 1000;
  write(c, w - 20, 85, far ? 'km' : 'm', 27, blue, 'right', 500);
  write(c, w - 16, 138, far ? (d / 1000).toFixed(2) : Math.round(d), 55, blue, 'right', 650, digits);
  rect(c, 17, 180, w - 34, 2, '#425566');
  // Six-car formation. Door indicators move with the actual door position.
  for (let i = 0; i < 6; i++) {
    const x = 20 + 75 * i;
    path(c, () => {
      c.moveTo(x, 239);
      c.lineTo(x + (i === 0 ? 17 : 0), 204);
      c.lineTo(x + (i === 5 ? 52 : 69), 204);
      c.lineTo(x + 69, 239);
    }, chalk(i));
    rect(c, x + 20, 211, 29, 9, dark);
    for (const offset of [14, 55]) {
      rect(c, x + offset - 5, 225, 10, 20, color);
      if (doors) rect(c, x + offset - 4 * s.doors, 225, 8 * s.doors, 20, dark);
    }
  }
  function chalk(i) {
    return i === 0 ? '#def3ed' : '#a7bac0';
  }
  write(c, 18, 278, doors ? (zh ? '車門開啟' : 'DOORS OPEN') : (zh ? '車門鎖閉' : 'LOCKED'), 29, color, 'left');
  const dir = s.direction > 0 ? (zh ? '前進' : 'FWD') : s.direction === 0 ? (zh ? '中立' : 'N') : (zh ? '後退' : 'REV');
  write(c, w - 17, 278, dir, 29, cream, 'right');
}

function drivingPanel(c, w, h, s) {
  const zh = s.lang === 'zh';
  const notch = s.effective ?? s.notch;
  const power = notch > 0;
  const braking = notch < 0;
  const color = power ? blue : notch === -8 ? red : braking ? amber : cream;
  lcd(c, w, h, zh ? '運轉監視' : 'DRIVE', s.intervention ? '' : 'ATP');
  if (s.intervention) {
    rect(c, w - 190, 5, 179, 39, amber, 5);
    write(c, w - 100, 25, zh ? 'ATP 介入' : 'ATP ACTIVE', 26, dark, 'center', 700);
  }
  const signal = s.signal === 'red' ? red : s.signal === 'yellow' ? amber : green;
  rect(c, 19, 70, 169, 173, dark, 7);
  write(c, 104, 95, zh ? '速限' : 'LIMIT', 27, soft);
  write(c, 104, 162, s.limit, 75, s.speed > s.limit + .5 ? red : amber, 'center', 700, digits);
  write(c, 104, 220, 'km/h', 23, soft);
  write(c, 314, 95, zh ? '實際段位' : 'OUTPUT', 27, soft);
  write(c, 314, 159, notchText(notch), 83, color, 'center', 650, digits);
  const bars = braking ? -notch : Math.round(notch * 8 / 5);
  for (let i = 0; i < 8; i++) {
    rect(c, 214 + i * 25, 215, 20, 22, i < bars ? color : '#344553', 1);
  }
  path(c, () => c.arc(35, 278, 11, 0, Math.PI * 2), signal);
  const aspect = s.signal === 'red' ? (zh ? '停車' : 'STOP') :
    s.signal === 'yellow' ? (zh ? '注意' : 'CAUTION') : (zh ? '進行' : 'CLEAR');
  write(c, 61, 279, aspect, 29, signal, 'left');
  write(c, w - 19, 279, power ? (zh ? '牽引' : 'POWER') : braking ? (zh ? '煞車' : 'BRAKE') : (zh ? '惰行' : 'COAST'), 29, color, 'right');
}

export function makeInstruments() {
  const face = atlas(2048, 1024);
  const screens = atlas(1024, 384);
  const regions = {
    speedometer: [0, 0, 768, 768], pressure: [768, 0, 512, 512],
    quadrant: [1280, 0, 124, 756], paper: [1420, 0, 320, 530],
    radio: [768, 524, 450, 163], plate: [1420, 547, 427, 155],
    fleet: [0, 787, 490, 105], emergency: [505, 787, 341, 94],
    horn: [505, 895, 341, 94], direction: [870, 787, 303, 94],
    reverser: [870, 895, 303, 94], notch: [1201, 787, 320, 94],
    warning: [1543, 787, 390, 199],
    route: [0, 0, 484, 307], driving: [486, 0, 434, 307],
    speed: [6, 316, 120, 66], door: [146, 316, 130, 66],
    light: [286, 316, 130, 66], wiper: [426, 316, 130, 66]
  };
  const dynamic = new Set(['speed', 'route', 'driving', 'door', 'light', 'wiper']);
  function artwork(name, width, height, circle) {
    const a = dynamic.has(name) ? screens : face;
    return [a.geometry(regions[name], width, height, circle), a.material];
  }
  let legend, reading;
  function update(s) {
    const labels = s.lang + s.limit;
    if (legend !== labels) {
      fixedPrint(face, regions, s);
      legend = labels;
    }
    const speed = Math.round(s.speed);
    const status = [s.nextName, s.signal, s.headlights, s.wipers, s.effective ?? s.notch, s.intervention, s.direction,
      Math.floor(s.time), Math.floor(s.doors * 10), speed, Math.round(s.nextDistance), labels].join('|');
    if (reading === status) return;
    reading = status;
    const zh = s.lang === 'zh';
    screens.draw(regions.route, (c, w, h) => routePanel(c, w, h, s));
    screens.draw(regions.driving, (c, w, h) => drivingPanel(c, w, h, s));
    screens.draw(regions.speed, (c, w, h) => {
      rect(c, 0, 0, w, h, '#020509');
      write(c, w / 2, h / 2, speed, 63, speed > s.limit ? red : cream, 'center', 700, digits);
    });
    for (const [name, title, active] of [
      ['door', zh ? '車門' : 'DOOR', s.doors > .01 && amber],
      ['light', zh ? '頭燈' : 'LIGHT', s.headlights && green],
      ['wiper', zh ? '雨刷' : 'WIPE', s.wipers && blue]
    ]) {
      screens.draw(regions[name], (c, w, h) => {
        plate(c, w, h, title, '', active || '#c2c6c9', active ? '#233537' : '#262d33');
        rect(c, 19, 3, w - 38, 5, active || '#454c53');
      });
    }
  }
  return { artwork, update };
}
