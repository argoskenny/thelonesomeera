import { Blast } from './blast.js?v=blast1'
import { Orthogonal } from './orthogonal.js?v=ortho1'
import {
  screen,
  simulate,
  grains,
  grainInk,
  threads,
  lineInk,
  stringVertex,
  soften,
  expose,
  display,
} from './shaders.js'
const tau = 2 * Math.PI
const clamp = (x) => Math.max(0, Math.min(1, x))

function pipeline(gl, vertex, fragment) {
  const p = gl.createProgram()
  function add(type, source) {
    const s = gl.createShader(type)
    gl.shaderSource(s, source)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
    gl.deleteShader(s)
  }
  add(gl.VERTEX_SHADER, vertex)
  add(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  const u = {}
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p, i).name
    u[name.replace('[0]', '')] = gl.getUniformLocation(p, name)
  }
  return () => {
    gl.useProgram(p)
    return u
  }
}

function target(gl, w, h, atlas = false) {
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texStorage2D(gl.TEXTURE_2D, 1, atlas ? gl.RGBA32F : gl.R16F, w, h)
  const f = atlas ? gl.NEAREST : gl.LINEAR
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const fb = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
    throw Error('Float framebuffer is not available.')
  gl.clear(gl.COLOR_BUFFER_BIT)
  return {
    w,
    h,
    fb,
    tex,
    free() {
      gl.deleteTexture(tex)
      gl.deleteFramebuffer(fb)
    },
  }
}

// Freehand strings and annular wave fronts use the same antialiased strip.
class Pen {
  constructor(gl) {
    this.gl = gl
    this.buffer = gl.createBuffer()
    this.data = new Float32Array(1024 * 1024)
    this.path = new Float32Array(2048 * 3)
    this.vao = gl.createVertexArray()
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0)
    gl.enableVertexAttribArray(0)
    gl.bindVertexArray(null)
  }
  line(count, width, sample) {
    const pts = this.path,
      out = this.data
    if (count < 2 || out.length < this.idx + 8 * count + 8) return
    for (let i = 0; i < count; i++) sample(i / (count - 1), i, pts, 3 * i)
    let k = this.idx
    if (k > 0) {
      out.copyWithin(k, k - 4, k)
      k += 8
    }
    for (let i = 0; i < count; i++) {
      const j = i * 3,
        a = Math.max(j - 3, 0),
        b = Math.min(j + 3, count * 3 - 3)
      let dx = pts[b] - pts[a],
        dy = pts[b + 1] - pts[a + 1]
      const m = width / (this.h * Math.max(0.00001, Math.hypot(dx, dy)))
      dx *= m
      dy *= m
      for (let sign = -1; sign <= 1; sign += 2) {
        out[k++] = (pts[j] + sign * dy) / this.asp
        out[k++] = pts[j + 1] - sign * dx
        out[k++] = pts[j + 2]
        out[k++] = sign
      }
    }
    if (this.idx > 0) out.copyWithin(this.idx + 4, this.idx + 8, this.idx + 12)
    this.idx = k
  }
  draw(s, aspect, height) {
    this.idx = 0
    this.asp = aspect
    this.h = height
    const px = Math.max(1, height / 520)
    const fade = (1 - s.charge) ** 2
    const X = (x) => (x * 2 - 1) * aspect,
      Y = (y) => 1 - 2 * y
    for (const w of s.waves) {
      const age = s.time - w.time
      const level = w.ink * 1.65 * fade * Math.exp(-age * (2.55 - s.space))
      if (level < 0.019) continue
      const r = age * 1.18 + 0.02
      const cx = X(w.x),
        cy = Y(w.y)
      const order = 3 + Math.floor(w.x * 7)
      const count = w.ink > 1 ? 14 : w.ink > 0.5 ? 6 : 2
      for (let j = 0; j < count; j++) {
        const rr = r * (1 - 0.042 * j)
        const gain = (level * (j === 0 ? 1.23 : 0.55)) / (1 + 0.2 * j)
        this.line(80 + Math.ceil(rr * 115), 0.74 + 0.45 * px, (q, i, a, k) => {
          const ang = q * tau
          const rad = rr * (1 + 0.013 * j * Math.sin(ang * order - 3 * age + 0.15 * j) * Math.sin(age * 4))
          a[k] = cx + rad * Math.cos(ang)
          a[k + 1] = cy + rad * Math.sin(ang)
          a[k + 2] = gain * (j === 0 ? 1 : 0.55 + 0.44 * Math.cos(ang * order + age * 3 + j * 0.42))
        })
      }
    }
    for (const stroke of s.strokes) {
      const n = stroke.length
      if (n < 2) continue
      for (let j = -4; j <= 4; j++) {
        this.line(n, 0.95 + 0.81 * px, (q, i, a, k) => {
          const p = stroke[i],
            b = stroke[Math.min(n - 1, i + 1)],
            c = stroke[Math.max(0, i - 1)]
          const age = s.time - p.time,
            life = Math.exp(-age * (1.77 - 0.74 * s.space))
          const dx = X(b.x) - X(c.x),
            dy = Y(b.y) - Y(c.y)
          const d =
            0.006 * j +
            0.057 * Math.sin(p.arc * 19 - age * 7 + j * 0.37) * Math.sin(Math.PI * q) * Math.min(1, age * 3)
          const m = d / Math.max(0.0001, Math.hypot(dx, dy))
          a[k] = X(p.x) + dy * m + age * 0.018 * Math.sin(age + p.arc * 6)
          a[k + 1] = Y(p.y) - dx * m + 0.018 * age
          a[k + 2] = (j === 0 ? 1.74 : 0.49) * life * fade
        })
      }
    }
    if (!this.idx) return
    const gl = this.gl
    gl.bindVertexArray(this.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer)
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.STREAM_DRAW, 0, this.idx)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.idx / 4)
    gl.bindVertexArray(null)
  }
}

// Read a single vibrating filament asynchronously. Turning angles describe the
// actual rendered geometry, including interference from the player's gestures.
// A delayed measurement is musical here, a blocking GPU readback is not.
class Pickup {
  constructor(gl) {
    this.gl = gl
    this.pbo = gl.createBuffer()
    this.data = new Float32Array(4096)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo)
    gl.bufferData(gl.PIXEL_PACK_BUFFER, this.data.byteLength, gl.DYNAMIC_COPY)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    this.reset()
  }
  reset() {
    if (this.fence) this.gl.deleteSync(this.fence)
    this.fence = null
    this.next = 0
    this.tension = 0.35
    this.width = 0.5
  }
  listen(atlas, s) {
    const gl = this.gl
    if (this.fence) {
      const done = gl.clientWaitSync(this.fence, 0, 0)
      if (done === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(this.fence)
      this.fence = null
      if (done === gl.WAIT_FAILED) return
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo)
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.data, 0, this.n * 4)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      let vx = 0,
        vy = 0,
        bends = 0,
        rms = 0
      const a = this.data,
        stride = (this.n / 64) * 4
      for (let i = stride; i < this.n * 4; i += stride) {
        const x = a[i],
          y = a[i + 1]
        rms += x * x + y * y
        const dx = x - a[i - stride],
          dy = y - a[i + 1 - stride]
        const len = Math.hypot(dx, dy) + 1e-7
        if (i > stride) bends += Math.abs((vy * dx - vx * dy) / len)
        vx = dx / len
        vy = dy / len
      }
      this.tension += 0.22 * (clamp(bends / 26) - this.tension)
      this.width += 0.19 * (clamp(Math.sqrt(rms / 63) * 0.82) - this.width)
    }
    if (s.time < this.next) return
    this.next = s.time + 0.123
    this.n = atlas.w
    const row = Math.floor((0.46 + 0.17 * Math.sin(s.time * 0.38)) * atlas.h)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo)
    gl.readPixels(0, row, atlas.w, 1, gl.RGBA, gl.FLOAT, 0)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }
}

export class Field {
  constructor(canvas) {
    this.canvas = canvas
    const g = (this.gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      powerPreference: 'high-performance',
    }))
    if (!g || !g.getExtension('EXT_color_buffer_float'))
      throw Error('WebGL2 with floating-point targets required')
    this.sim = pipeline(g, screen, simulate)
    this.dots = pipeline(g, grains, grainInk)
    this.lines = pipeline(g, threads, lineInk)
    this.strings = pipeline(g, stringVertex, lineInk)
    this.glow = pipeline(g, screen, soften)
    this.print = pipeline(g, screen, expose)
    this.show = pipeline(g, screen, display)
    this.orthogonal = new Orthogonal(g, pipeline, screen)
    this.blast = new Blast(g, pipeline, screen, target)
    this.pen = new Pen(g)
    this.pickup = new Pickup(g)
    this.impulses = new Float32Array(48)
    this.scale = 1
    this.frames = 0
    this.window = 0
    this.fast = 0
    this.reset()
    this.resize()
  }
  reset() {
    this.first = true
    this.pickup.reset()
  }
  resize() {
    const g = this.gl,
      c = this.canvas
    const w = c.clientWidth || 1,
      h = c.clientHeight || 1
    const ratio = Math.min(2.5, Math.max(1.25, devicePixelRatio), Math.sqrt(6800000 / (w * h))) * this.scale
    const W = Math.max(8, Math.round(w * ratio)),
      H = Math.max(8, Math.round(h * ratio))
    if (this.scene && this.scene.w === W && this.scene.h === H) return
    this.targets?.forEach((x) => x.free())
    c.width = W
    c.height = H
    const make = () => target(g, W, H)
    const quarter = () => target(g, Math.ceil(W / 4), Math.ceil(H / 4))
    this.scene = make()
    this.read = make()
    this.write = make()
    this.halo = quarter()
    this.scratch = quarter()
    this.targets = [this.scene, this.read, this.write, this.halo, this.scratch]
    const N = this.scale < 0.67 ? 640 : this.scale < 0.87 ? 832 : 1024
    const M = w < 650 || this.scale < 0.67 ? 256 : this.scale < 0.87 ? 320 : 384
    if (this.old?.w !== N || this.old?.h !== M) {
      this.old?.free()
      this.next?.free()
      this.old = target(g, N, M, true)
      this.next = target(g, N, M, true)
      this.reset()
    }
  }
  adapt(dt) {
    if (dt <= 0 || dt > 0.14) return
    this.frames++
    this.window += dt
    if (this.window < 2.4) return
    const fps = this.frames / this.window
    this.frames = this.window = 0
    this.fast = fps > 58 ? this.fast + 1 : 0
    if (fps < 52 && this.scale > 0.57) this.scale = Math.max(0.56, this.scale - 0.12)
    else if (this.fast >= 5 && this.scale < 1) {
      this.scale = Math.min(1, this.scale + 0.12)
      this.fast = 0
    } else return
    this.resize()
  }
  draw(s, m) {
    this.adapt(s.dt)
    const g = this.gl,
      { w, h } = this.scene,
      aspect = w / h
    if (s.ortho) {
      this.orthogonal.draw(this.scene, s, m, this.pickup)
      return
    }
    const fit = Math.min(1, aspect / 1.35)
    const bind = (loc, obj, i = 0) => {
      g.activeTexture(g.TEXTURE0 + i)
      g.bindTexture(g.TEXTURE_2D, obj.tex)
      g.uniform1i(loc, i)
    }
    const use = (target) => {
      g.bindFramebuffer(g.FRAMEBUFFER, target?.fb || null)
      g.viewport(0, 0, target?.w || w, target?.h || h)
    }
    const plane = () => g.drawArrays(g.TRIANGLES, 0, 3)
    const x = (p) => (p * 2 - 1) * aspect,
      y = (p) => 1 - p * 2
    const n = s.nova,
      age = s.time - n.time
    let u
    if (s.blast) {
      this.blast.draw(this.scene, s, m, this.pickup, this.old, bind, use, plane)
    } else {
      use(this.next)
      u = this.sim()
      bind(u.history, this.old)
      g.uniform4f(u.pace, s.time, s.flow, s.dt, fit)
      g.uniform4f(u.sound, m.low, m.mid, m.high, m.beat)
      g.uniform4f(u.motion, s.symmetry, s.energy, s.charge, s.drag)
      g.uniform4f(u.score, s.from, s.to, s.blend, s.seed)
      g.uniform4f(u.cursor, x(s.x), y(s.y), s.speed, s.presence)
      g.uniform4f(u.gesture, s.vx, -s.vy, s.twist, s.pitch)
      g.uniform4f(u.nova, x(n.x), y(n.y), age, n.power)
      g.uniform4f(u.lattice, this.first ? 1 : 0, s.bend, s.chaos, 0)
      for (let i = 0; i < s.waves.length; i++) {
        const a = s.waves[i]
        this.impulses.set([x(a.x), y(a.y), s.time - a.time, a.power], i * 4)
      }
      g.uniform4fv(u.wave, this.impulses)
      g.uniform4f(u.field, s.waves.length, 0, 0, s.memory)
      plane()
      this.pickup.listen(this.next, s)
      const atlas = this.next
      this.next = this.old
      this.old = atlas
      use(this.scene)
      g.clear(g.COLOR_BUFFER_BIT)
      g.enable(g.BLEND)
      g.blendFunc(g.ONE, g.ONE)
      const lens = (program) => {
        const u = program()
        bind(u.atlas, atlas)
        const pixels = Math.max(0.64, (h * fit) / 930)
        const gain = Math.pow(393216 / (atlas.w * atlas.h), 0.8)
        g.uniform4f(u.lens, aspect, h / 2, pixels, gain)
        g.uniform4f(u.detail, m.high, s.flow, 1 - s.chaos, 0.22 + 0.12 * Math.sin(s.flow * 0.43))
      }
      // Avoid hundreds of thousands of fragments at the same pixel in the singularity.
      if (s.charge < 0.84) {
        lens(this.lines)
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, atlas.w * 2, atlas.h / 2)
      }
      if (s.charge < 0.966) {
        lens(this.dots)
        const fraction = s.charge < 0.72 ? 1 : Math.max(0.035, (0.97 - s.charge) * 4)
        g.drawArrays(g.POINTS, 0, Math.floor(atlas.w * atlas.h * fraction))
      }
      this.strings()
      this.pen.draw(s, aspect, h / 2)
    }
    g.disable(g.BLEND)
    u = this.glow()
    use(this.scratch)
    bind(u.source, this.scene)
    g.uniform2f(u.delta, 1 / this.halo.w, 0)
    plane()
    use(this.halo)
    bind(u.source, this.scratch)
    g.uniform2f(u.delta, 0, 1 / this.halo.h)
    plane()
    use(this.write)
    u = this.print()
    bind(u.source, this.scene)
    bind(u.halo, this.halo, 1)
    bind(u.previous, this.read, 2)
    const tau = s.blast ? 0.018 + 0.018 * m.space : 0.009 + 0.016 * m.space + 0.022 * s.speed + 0.037 * s.chaos
    g.uniform4f(u.film, aspect, h / 2, this.first ? 0 : Math.exp(-s.dt / tau), s.charge)
    g.uniform4f(u.point, x(s.x), y(s.y), 0, 0)
    plane()
    this.first = false
    const tmp = this.read
    this.read = this.write
    this.write = tmp
    use(null)
    u = this.show()
    bind(u.source, this.read)
    g.uniform4f(u.flash, x(n.x), y(n.y), age, !s.blast && age < 1.6 ? n.flash : 0)
    g.uniform1f(u.aspect, aspect)
    plane()
  }
}
