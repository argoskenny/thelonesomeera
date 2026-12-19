// Orthogonal score. One instance always describes one axis-aligned rectangle.
// Half-pixel margins provide analytic coverage without rounding any corners.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec4 bounds;
layout(location=1) in vec4 surface;
uniform vec2 resolution;
uniform float scale;
flat out vec4 box;
flat out vec4 material;
void main() {
  vec2 corner=vec2(gl_VertexID & 1,gl_VertexID >> 1);
  box=bounds*scale+resolution.xyxy*.5;
  material=surface;
  vec2 xy=mix(box.xy-.5,box.zw+.5,corner);
  gl_Position=vec4(xy/resolution*2.-1.,0.,1.);
}`

const fragment = `#version 300 es
precision highp float;
flat in vec4 box;
flat in vec4 material;
uniform float scale;
uniform vec2 rhythm;
out vec4 ink;
float hash(vec2 q){
  vec3 p=fract(q.xyx*vec3(.11369,.1031,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
void main(){
  vec2 p=gl_FragCoord.xy;
  vec2 coverage=clamp(min(p+.5,box.zw)-max(p-.5,box.xy),0.,1.);
  float l=coverage.x*coverage.y*material.x;
  if(material.y>0.){
    // A single panel contains a field of square grains, or parallel straight filaments.
    float pitch=max(2.,scale*material.y);
    vec2 q=(p-box.xy)/pitch;
    vec2 cell=floor(q);
    vec2 dist=abs(fract(q)-.5)*pitch;
    float h=hash(cell+material.w);
    float diameter=max(.8,material.z*pitch);
    vec2 mask=clamp(.5*diameter+.5-dist,0.,1.);
    if(material.z>0.){
      float twinkle=fract(h*183.1+rhythm.x*.37);
      float flicker=1.-abs(2.*twinkle-1.);
      l*=mask.x*mask.y*(.15+1.7*h*h+rhythm.y*flicker);
    }else{
      float stripe=material.z == -1.?dist.x:dist.y;
      l*=clamp(.5+.14*pitch-stripe,0.,1.);
    }
  }
  ink=vec4(l,0.,0.,1.);
}`

const print = `#version 300 es
precision highp float;
uniform sampler2D image;
uniform vec4 releaseWave;
uniform vec2 halfSize;
in vec2 uv;
out vec4 color;
void main(){
  float l=texelFetch(image,ivec2(gl_FragCoord.xy),0).r;
  float paper=1.-exp(-l);
  if(releaseWave.w>0.){
    vec2 delta=abs((2.*uv-1.)*halfSize-releaseWave.xy);
    float dt=releaseWave.z-max(delta.x,delta.y)*.00036;
    float front=smoothstep(-.03,.104,dt)*(1.-smoothstep(.17,.81,dt));
    paper=mix(paper,1.-paper,front*releaseWave.w);
  }
  color=vec4(vec3(paper),1.);
}`

const sat = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => ((x = sat(x)), x * x * (3 - 2 * x))
const frac = (x) => x - Math.floor(x)
const mix = (a, b, w) => a + (b - a) * w
const dice = (i) => frac(Math.sin(i * 127.13 + 91.847) * 43758.5453)
const ease = (time, offset = 0) => {
  const step = Math.floor(time)
  return mix(dice(step + offset), dice(step + offset + 1), smooth(frac(time)))
}
// The original eight audio phrases are orchestrated into three visual movements.
const movements = ['portal', 'loom', 'divisions', 'portal', 'divisions', 'loom', 'portal', 'loom']
export function nextMovement(current, seed) {
  const choices = movements.map((_, i) => i).filter((i) => movements[i] !== movements[current])
  return choices[Math.floor(seed * choices.length)]
}

const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]

export class Orthogonal {
  constructor(gl, pipeline, screen) {
    this.gl = gl
    this.paint = pipeline(gl, vertex, fragment)
    this.print = pipeline(gl, screen, print)
    this.data = new Float32Array(8 * 65536)
    this.vao = gl.createVertexArray()
    this.buffer = gl.createBuffer()
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW)
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16)
      gl.vertexAttribDivisor(i, 1)
    }
    gl.bindVertexArray(null)
  }

  // Opposite corners, ink, then the optical screen (pitch, fill, seed).
  rect(x, y, r, b, light, pitch = 0, fill = 0, key = 0) {
    const out = this.data
    if (light * this.gain < 0.001 || this.index >= out.length || r === x || b === y) return
    let i = this.index
    out[i++] = Math.min(x, r)
    out[i++] = Math.min(y, b)
    out[i++] = Math.max(x, r)
    out[i++] = Math.max(y, b)
    out[i++] = light * this.gain
    out[i++] = pitch
    out[i++] = fill
    out[i++] = key
    this.index = i
  }

  frame(x, y, rx, ry, thick, l) {
    if (rx <= 0 || ry <= 0) return
    this.rect(x - rx, y - ry, x + rx, y - ry + thick, l)
    this.rect(x - rx, y + ry - thick, x + rx, y + ry, l)
    this.rect(x - rx, y - ry + thick, x - rx + thick, y + ry - thick, l)
    this.rect(x + rx - thick, y - ry + thick, x + rx, y + ry - thick, l)
  }

  // The local u,v basis can only change by an exact quarter turn.
  side(u, v, a, b, l, pitch = 0, fill = 0, key = 0) {
    const { ox, oy, dx, dy } = this
    if (dy && fill < 0) fill = fill === -1 ? -2 : -1
    this.rect(
      ox + dx * u - dy * v,
      oy + dy * u + dx * v,
      ox + dx * a - dy * b,
      oy + dy * a + dx * b,
      l,
      pitch,
      fill,
      key,
    )
  }

  // Fold parallel traces as a group. Shared junctions keep every end square.
  bend(left, right, base, start, end, lift, width, light, step = 3) {
    const n = Math.max(2, Math.round(width / step))
    for (let j = 0; j < n; j++) {
      const z = j / n,
        d = width * z
      const y = base + d,
        a = start + d,
        b = end - d,
        top = y + lift
      const joint = lift > 0 ? base + width : base
      const elbow = lift > 0 ? base + lift : base + lift + width
      const l = light * (0.26 + 1.14 * (1 - z) ** 3 + 0.8 * z ** 7)
      const t = j === 0 ? 1.35 : 0.76
      this.side(left - width, y, start + width, y + t, l)
      this.side(a, joint, a + t, elbow, l)
      this.side(start, top, end, top + t, l)
      this.side(b, joint, b + t, elbow, l)
      this.side(end - width, y, right + width, y + t, l)
    }
  }

  // A rectilinear pressure pulse moves whole members, never an individual
  // endpoint. A strip can change length or translate but cannot shear.
  displacement(x, y) {
    const distance = Math.max(Math.abs(x - this.mx), Math.abs(y - this.my))
    let force = this.grip * smooth(1 - distance / 258)
    for (const w of this.waves) {
      const d = Math.max(Math.abs(x - w.x), Math.abs(y - w.y))
      const phase = (d - w.r) / 105
      force += w.strength * Math.max(0, 1 - Math.abs(phase)) * Math.max(-1, Math.min(1, phase * 3))
    }
    return force
  }

  portal(t, s, m) {
    const size = 0.94 + 0.035 * m.low + 0.023 * m.beat
    const n = 8
    for (let k = 0; k < n; k++) {
      const depth = k / (n - 1)
      const d = (65 + 49 * k) * size
      const spread = 1 + 0.22 * depth
      const w = 27 + 10 * ease(t * 0.22, k + 12)
      const weight = (k === 0 ? 0.85 : k === 7 ? 0.47 : 1) * (0.73 + 0.52 * ease(t * 0.52, k * 73))
      const shift = 32 * (ease(t * 0.27, k * 99) - 0.5)
      this.ox = this.mx * (0.035 + 0.12 * depth) + shift
      this.oy = this.my * (0.03 + 0.09 * depth) + 19 * (ease(t * 0.21, k * 13) - 0.5)
      this.frame(this.ox, this.oy, d * spread, d, 0.8, weight * 0.35)
      for (let j = 0; j < 4; j++) {
        ;[this.dx, this.dy] = directions[j]
        const seed = 157 * k + 13 * j
        const across = this.dy ? d : d * spread
        const side = this.dy ? d * spread : d
        const beat = ease(t * 0.41 + depth, seed)
        const q = ease(t * 0.23 + depth, seed + 77)
        const hit = this.displacement(this.ox - this.dy * side, this.oy + this.dx * side)
        const length = across * 0.46 + 2.28 * w
        const center = (q - 0.5) * (across * 1.13 - 1.65 * w)
        const a = center - length * 0.5,
          b = center + length * 0.5
        const lift = (k === 7 ? -1 : 1) * Math.max(w + 2, w + 14 + beat * 65 + hit * 0.39 + 12 * m.mid)
        const base = side + hit * 0.25

        const lux = weight * (0.33 + 1.28 * beat)
        this.bend(-across, across, base, a, b, lift, w, lux, 2.42)
        this.side(a + w, base, b - w, base + lift, lux * 0.91, 3.25, 0.42, seed)
        if ((k + 2 * j) % 4 === 1) {
          this.side(a, base + lift, b, base + lift + 4, lux * 0.62)
          this.side(a + w, base, b - w, base + lift, lux * 0.075)
        }
        const slat = base + w + 3
        this.side(-across - w, slat, a, slat + 8, lux * 0.77, 3.4, -1)
        if ((k + j) % 3 === 0) {
          this.side(b, base, across - 6, base + w, lux * 0.092)
          this.side(b, base + w, across - 6, base + w + 1.8, lux * 1.26)
        }
        const marker = mix(-across, across, frac(t * 0.091 + seed * 0.141))
        const y = marker > a && marker < b ? base + lift : base
        this.side(marker - 2, y - 2, marker + 2, y + 2, 1.55 + m.high)
      }
    }
  }

  // Four registration plates slide independently, exchanging positive
  // and negative space. Uneven gaps expose the layer below.
  loom(t, s, m) {
    for (let j = 0; j < 4; j++) {
      ;[this.dx, this.dy] = directions[j]
      this.ox = this.mx * 0.13
      this.oy = this.my * 0.13
      for (let i = 0; i < 31; i++) {
        const key = i + 117 * j
        const x = (i - 15) * 22
        const e = ease(t * 0.4, key * 9)
        const w = 6 + 13 * dice(key)
        const h = 40 + 210 * e + 30 * m.low
        const u = x * (this.dx ? 1.52 : 0.96)
        const hit = this.displacement(
          this.ox + u * this.dx - 140 * this.dy,
          this.oy + u * this.dy + 140 * this.dx,
        )
        const y = 12 + 125 * ease(t * 0.31, key + 4) + hit * 0.63
        const lum = 0.32 + 1.47 * e + 0.37 * m.high
        this.side(u, y, u + w, y + h, lum, 3.26, 0.47, key)
        this.side(u, y + h, u + w, y + h * 1.21, lum * 1.14, 3.2, -2)
        this.side(u, y - 42, u + 1, y + h + 64, lum)
        this.side(u, y, u + w, y + 2, lum * 1.5)
        if (i % 7 === 0) this.side(u, y - 37, u + w, y + h * 0.42, lum * 0.67)
        if (i % 5 === 0) {
          const slide = mix(y, y + h, frac(0.36 * t + 0.12 * key))
          this.side(u - 2, slide, u + w + 3, slide + 5, lum * 1.54)
          this.side(u, slide, w + u, slide + 39, lum, 2.75, -1)
        }
      }
    }
  }

  // Recursive rectangular partitions. The empty cells are intentional rests.
  divisions(t, s, m) {
    const cut = (x, y, w, h, depth, key) => {
      const split = w > h
      const v = dice(key + 117)
      const p = ease(0.21 * t + depth, key)
      const hit = this.displacement(x + w * 0.5, y + h * 0.5)
      if (depth === 0 || w < 34 || h < 34 || (depth < 6 && v < 0.16)) {
        const light = 0.28 + 0.9 * p
        const rim = 1 + 2 * ease(t * 0.37, key)
        const a = x + rim,
          b = y + rim,
          r = x + w - rim,
          d = y + h - rim
        const f = sat(0.15 + 0.59 * p + hit * 0.006)
        if (v > 0.79) {
          this.rect(a, b, r, d, light * 1.36, 3.18, split ? -1 : -2, key)
          this.rect(a, b, r, d, light * 0.051)
          if (split) this.rect(a, b, a + (r - a) * f, d, light * 0.127)
          else this.rect(a, b, r, b + (d - b) * f, light * 0.127)
        } else if (v > 0.54) {
          this.rect(a, b, r, d, light * 1.31, 3.71, 0.43, key)
          this.rect(a, b, a + 1, d, light * 1.22)
          this.rect(a, d - 1, r, d, light * 1.22)
        } else if (v > 0.27) {
          const count = Math.floor(Math.min(w, h) / 6)
          for (let i = 0; i < count; i++) {
            const o = 3 * i
            const glow = light * (1 - i / count)
            this.rect(a + o, b + o, r - o, b + o + 0.91, glow)
            this.rect(a + o, b + o, a + o + 0.91, d - o, glow)
          }
        } else if (v > 0.16) {
          this.rect(a, b, r, d, light * 1.93)
        } else {
          const bar = split ? 8 : 4
          for (let i = 0; i < bar; i++) {
            const off = ((r - a) * i) / bar
            this.rect(a + off, b, a + off + (r - a) / bar, d, light * (1 - i / bar) ** 3 * 0.48)
          }
          this.frame(x + w * 0.5, y + h * 0.5, w * 0.5 - rim, h * 0.5 - rim, 1, light * 0.56)
          this.rect(a, b, r, d, light * 0.57, 3.5, -1)
        }
        return
      }
      const ratio = 0.32 + 0.36 * p + 0.08 * m.mid
      const a = split ? w * ratio : h * ratio
      cut(x, y, split ? a : w, split ? h : a, depth - 1, key * 2)
      cut(split ? x + a : x, split ? y : y + a, split ? w - a : w, split ? h : h - a, depth - 1, key * 2 + 1)
    }
    const w = 1050 + this.mx * 0.17,
      h = 748 + this.my * 0.18
    cut(-w * 0.5 + this.mx * 0.12, -h * 0.5 + this.my * 0.12, w, h, 9, 1 + Math.floor(s.seed * 13))
  }

  // Additional free grains. Each travels on a single axis within its lane.
  sparks(t, s, m) {
    for (let i = 0; i < 2250; i++) {
      const key = i * 7.193
      const rail = Math.floor(dice(key) * 52) - 26
      const progress = frac(dice(key + 51) + t * (0.025 + 0.085 * dice(75 + key)))
      const stop = 160 + 500 * dice(key + 313)
      const distance = mix(104, stop, progress) * (i % 3 ? 1 : -1)
      let x = rail * 18,
        y = distance
      if (i % 2 === 0) {
        x = distance
        y = rail * 18
      }
      const pressure = this.displacement(x, y)
      if (i % 2 === 0) x += pressure
      else y += pressure
      const l = Math.min(1, progress * 7, (1 - progress) * 4)
      const size = 0.85 + 1.76 * dice(i * 92.18) ** 8
      this.rect(x, y, x + size, y + size, l * (0.16 + 0.88 * dice(key + 62) ** 4 + m.high * 0.3))
    }
  }

  strings(s) {
    // Quantise the path and insert an elbow even for a one-event diagonal drag.
    const snap = (p) => Math.round(p / 25) * 25
    for (const stroke of s.strokes) {
      if (stroke.length < 2) continue
      let x = snap((2 * stroke[0].x - 1) * this.hx),
        y = snap((1 - 2 * stroke[0].y) * this.hy)
      for (const p of stroke) {
        const a = snap((2 * p.x - 1) * this.hx),
          b = snap((1 - 2 * p.y) * this.hy)
        if (x === a && y === b) continue
        const age = s.time - p.time
        const amp = Math.exp(-age * (1.67 - 0.65 * s.space))
        if (amp < 0.012) {
          x = a
          y = b
          continue
        }
        for (let j = -3; j <= 3; j++) {
          const w = j === 0 ? 2.2 : 1
          const off = j * (4 + 4 * amp)
          const light = amp * (j === 0 ? 3.2 : 0.94)
          if (a !== x)
            this.rect(
              Math.min(x, a) + off - w / 2,
              y + off - w / 2,
              Math.max(x, a) + off + w / 2,
              y + off + w / 2,
              light,
            )
          if (b !== y)
            this.rect(
              a + off - w / 2,
              Math.min(y, b) + off - w / 2,
              a + off + w / 2,
              Math.max(y, b) + off + w / 2,
              light,
            )
        }
        this.rect(a - 2, b - 2, a + 2, b + 2, amp * 1.6)
        x = a
        y = b
      }
    }
  }

  // Compress the two axes in succession. On release, lane groups unfold
  // from the pressed position and only then slide into the next score.
  transform(s, age, sourceX, sourceY) {
    const m = this.data,
      q = s.charge
    const force = age < 2.4 ? s.nova.power : 0
    if (!q && !force) return
    const cx = (2 * s.x - 1) * this.hx,
      cy = (1 - 2 * s.y) * this.hy
    const kx = 1 - smooth(q * 1.37),
      ky = 1 - smooth((q - 0.21) * 1.31)
    for (let i = 0; i < this.index; i += 8) {
      const id = Math.floor(i / 192)
      const dir = directions[id % 4]
      const speed = dice(id + 3.7)
      const arrive = mix(1, smooth((age - 0.18) / (0.71 + speed * 0.98)), force)
      const reach = force * (1 - arrive) * smooth(age / 0.33) * (0.3 + speed * 0.85) * 448
      const ax = mix(1, arrive, dir[0] === 0 ? 0.86 : 1)
      const ay = mix(1, arrive, dir[1] === 0 ? 0.86 : 1)
      for (let b = 0; b <= 2; b += 2) {
        const x = mix(sourceX, m[i + b], ax) + dir[0] * reach
        const y = mix(sourceY, m[i + b + 1], ay) + dir[1] * reach
        m[i + b] = mix(cx, x, kx)
        m[i + b + 1] = mix(cy, y, ky)
      }
      m[i + 4] *= (1 - q) ** 1.32 * (0.33 + 0.67 * arrive)
    }
  }

  // Square fronts propagate along the four normals of a growing perimeter.
  // Filaments travel at different speeds and fracture into smaller grains.
  burst(age, x, y, s) {
    const heat = s.nova.power * (1 - smooth(age / 1.68))
    if (heat < 0.005) return
    this.gain = heat
    this.ox = x
    this.oy = y
    for (let j = 0; j < 4; j++) {
      ;[this.dx, this.dy] = directions[j]
      for (let i = 0; i < 250; i++) {
        const k = i + j * 97 + s.seed * 23
        const speed = dice(k + 41)
        const extent = (95 + speed * 560) * (1 - Math.exp(-age * 4.8))
        const u = (dice(k + 67) * 2 - 1) * extent
        const v = extent * (1 + 0.31 * age)
        const len = (0.13 + 0.72 * dice(k + 39)) * extent * Math.exp(-1.46 * age)
        const w = 0.6 + 1.2 * dice(k + 84)
        const l = 0.19 + dice(k + 6) ** 3 * 1.6
        this.side(u, v - len, u + w, v, l)
        this.side(u, v, u + w * 2, v + w * 2, 1.4 * l)
        if (i % 4 === 0) {
          const cross = (dice(k + 23) - 0.5) * (0.3 + age) * extent
          this.side(u, v, u + cross, v + 0.83, l * 0.8)
          this.side(u + cross, v, u + cross + 0.83, v - len * 0.41, l * 0.8)
        }
      }
    }
    for (let i = 0; i < 18; i++) {
      const r = (190 + 220 * age) * (1 - Math.exp(-age * 4)) * (1.05 - 0.037 * i)
      this.frame(x, y, r, r, i % 6 === 0 ? 2 : 0.94, i % 6 === 0 ? 1.24 : 0.45)
    }
    this.gain = 1
  }

  draw(target, s, m, pickup) {
    const g = this.gl,
      { w, h } = target
    this.index = 0
    const scale = Math.min(w / 1230, h / 1000)
    this.hx = w / (2 * scale)
    this.hy = h / (2 * scale)
    const x = (p) => (p * 2 - 1) * this.hx,
      y = (p) => (1 - 2 * p) * this.hy
    this.grip = (28 + 65 * s.speed + 72 * s.drag) * s.presence
    const glide = 1 - Math.exp(-s.dt * 10)
    this.mx = mix(this.mx || 0, x(s.x) * s.presence, glide)
    this.my = mix(this.my || 0, y(s.y) * s.presence, glide)
    this.waves = s.waves.map((a) => {
      const age = s.time - a.time
      return {
        x: x(a.x),
        y: y(a.y),
        r: age * 595 + 8,
        strength: a.power * 92 * Math.exp(-1.66 * age),
        l: a.ink * Math.exp(-age * (2.55 - m.space)),
      }
    })
    const age = s.time - s.nova.time,
      sx = x(s.nova.x),
      sy = y(s.nova.y)
    const t = s.flow
    if (s.charge < 0.97) {
      this.gain = 1 - s.blend
      this[movements[s.from]](t, s, m)
      if (s.blend > 0) {
        this.gain = s.blend
        this[movements[s.to]](t, s, m)
      }
      this.gain = 1
      this.sparks(t, s, m)
      this.strings(s)
      for (const w of this.waves) {
        if (w.l < 0.025) continue
        for (let j = 0; j < 8; j++) {
          const r = w.r * (1 - j * 0.049)
          this.frame(w.x, w.y, r, r, j === 0 ? 1.85 : 1, w.l * (j === 0 ? 2.4 : 0.92 - j * 0.095))
        }
      }
      this.transform(s, age, sx, sy)
      if (age < 1.68) this.burst(age, sx, sy, s)
    }
    this.gain = 1
    if (s.charge > 0.41) {
      const q = smooth((s.charge - 0.41) / 0.56)
      const u = x(s.x),
        v = y(s.y)
      const r = Math.max(4, 4 / scale)
      this.rect(u - r, v - r, u + r, v + r, 5 * q)
      for (let i = 1; i <= 7; i++) {
        const size = r + 3 * i + 144 * (1 - q)
        this.frame(u, v, size, size, 1.1, (1 - q) * q * 2)
      }
    }
    // The live density and span of illuminated strips feed the instrument.
    let ink = 0,
      extent = 0
    for (let i = 0; i < this.index; i += 8) {
      const r = this.data
      const area = Math.abs((r[i + 2] - r[i]) * (r[i + 3] - r[i + 1]))
      ink += area * r[i + 4] * (r[i + 5] ? 0.16 : 1)
      extent += Math.max(Math.abs(r[i + 2] - r[i]), Math.abs(r[i + 3] - r[i + 1]))
    }
    const follow = 1 - Math.exp(-s.dt * 3.2)
    pickup.tension += follow * (sat(ink / 420000) - pickup.tension)
    pickup.width += follow * (sat(extent / 920000) - pickup.width)

    g.bindFramebuffer(g.FRAMEBUFFER, target.fb)
    g.viewport(0, 0, w, h)
    g.clear(g.COLOR_BUFFER_BIT)
    g.enable(g.BLEND)
    g.blendFunc(g.ONE, g.ONE)
    g.bindVertexArray(this.vao)
    g.bindBuffer(g.ARRAY_BUFFER, this.buffer)
    g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, this.index)
    const paint = this.paint()
    g.uniform2f(paint.resolution, w, h)
    g.uniform1f(paint.scale, scale)
    g.uniform2f(paint.rhythm, t, m.high)
    g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.index / 8)
    g.bindVertexArray(null)
    g.disable(g.BLEND)
    g.bindFramebuffer(g.FRAMEBUFFER, null)
    const film = this.print()
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(g.TEXTURE_2D, target.tex)
    g.uniform1i(film.image, 0)
    g.uniform2f(film.halfSize, this.hx, this.hy)
    g.uniform4f(film.releaseWave, sx, sy, age, age < 2.4 ? s.nova.flash : 0)
    g.drawArrays(g.TRIANGLES, 0, 3)
  }
}
