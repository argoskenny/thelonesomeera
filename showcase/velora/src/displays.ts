import * as T from 'three'
import { guides, hues, profiles } from './cockpit-copy'
import { local } from './copy'

// Rasterise only on a setting or language change, never in the render loop.
export function display(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map: texture, toneMapped: false })

  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = '#faf9f6',
    spacing = 0,
    weight = 400,
  ) {
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = weight + ' ' + size + 'px "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    ctx.letterSpacing = spacing + 'px'
    ctx.fillText(value, x + spacing / 2, y)
  }
  function rule(x: number, y: number, x2: number, y2: number, color: string, width = 2) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x2, y2)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  function arc(x: number, y: number, radius: number, a: number, b: number, color: string, width: number) {
    ctx.beginPath()
    ctx.arc(x, y, radius, a, b)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function clear(accent: string) {
    const gradient = ctx.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#202228')
    gradient.addColorStop(0.53, '#06080c')
    gradient.addColorStop(1, '#101116')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, w, h)
    const glow = ctx.createRadialGradient(w / 2, h * 0.9, 0, w / 2, h * 0.9, w * 0.48)
    glow.addColorStop(0, accent + '3c')
    glow.addColorStop(1, accent + '00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
    texture.needsUpdate = true
  }
  return { ctx, material, text, rule, arc, clear }
}

const grey = '#adafb6',
  white = '#f9f8f5'
export function instruments() {
  const dash = display(2048, 512)
  const pad = display(768, 960)
  const mode = display(256, 256)
  // Power up under the cover glass, from the middle of each display.
  const power = { value: 1 }
  for (const screen of [dash, pad, mode]) {
    screen.material.onBeforeCompile = (shader) => {
      shader.uniforms.power = power
      shader.fragmentShader =
        'uniform float power;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float edge = 1.38*power - length((vMapUv-.5)*vec2(1.8,.76));
          outgoingLight *= smoothstep(0.,.26,edge);
          outgoingLight += vec3(.12,.057,.019)*exp(-abs(edge-.09)*29.)*power;
          #include <opaque_fragment>
        `,
        )
    }
  }
  const settings = [0, 0, 0]
  function paint() {
    const [drive, info, light] = settings
    const accent = ['#ff763a', '#ff3e29', '#e8fb43'][drive]
    const { ctx, rule, arc, text } = dash
    dash.clear(accent)
    const energy = info === 1
    // Stepped power scale and recessed binnacle around the speed readout.
    const pi = Math.PI
    for (let i = 0; i < 85; i++) {
      const a = (1.5 + (i - 42) * 0.013) * pi
      const c = Math.cos(a),
        s = Math.sin(a)
      const radius = 303 - (i % 7 === 0 ? 32 : 14)
      rule(
        1024 + c * 303,
        348 + s * 303,
        1024 + c * radius,
        348 + s * radius,
        i < 15 ? '#a4ddd8' : i > 73 ? accent : '#d7dce3',
        i % 7 === 0 ? 5 : 2,
      )
    }
    arc(1024, 348, 317, 0.96 * pi, 1.128 * pi, '#9dc4c3', 6)
    arc(1024, 348, 317, 1.138 * pi, 1.914 * pi, '#787a82', 5)
    arc(1024, 348, 317, 1.923 * pi, 2.04 * pi, accent, 7)
    arc(1024, 348, 306, 1.128 * pi, 1.145 * pi, white, 28)
    text('0', 1024, 246, 214, white, 0, 300)
    text('km/h', 1024, 365, 35, grey, 5)
    text('P', 1024, 111, 55, accent, 0, 500)
    text(profiles[drive], 1024, 458, 37, accent, 11, 500)
    for (const side of [-1, 1]) {
      const x = 1024 + side * 376
      rule(x, 155, x + side * 468, 155, '#ffffff35')
      rule(x, 155, x + side * 68, 155, accent, 4)
      rule(x, 367, x + side * 468, 367, '#ffffff29')
      rule(x, 367, x + side * 68, 367, accent, 4)
    }
    if (!energy) {
      text(local(['BATTERY', '電池電量']), 391, 101, 34, grey, 5)
      text('86 %', 391, 250, 105, white, 0, 300)
      for (let i = 0; i < 36; i++) rule(163 + i * 13, 320, 163 + i * 13, 338, i < 31 ? accent : '#575255', 8)
      text('Li-ion', 391, 440, 36, grey, 6)
      text(local(['POWER', '輸出功率']), 1657, 101, 34, grey, 5)
      text('0 kW', 1657, 250, 105, white, 0, 300)
      for (let i = 0; i < 36; i++)
        rule(1429 + i * 13, 320, 1429 + i * 13, 338, i === 0 ? accent : '#575255', 8)
      text('RWD', 1657, 440, 36, grey, 6)
    } else {
      text(local(['PACK TEMP', '電池溫度']), 391, 101, 34, grey, 5)
      text('27 °C', 391, 260, 104, white, 0, 300)
      text('86 %   /   Li-ion', 391, 440, 36, grey, 3)
      text(local(['REGENERATION', '動能回收']), 1657, 101, 34, grey, 5)
      text('0 kW', 1657, 260, 104, white, 0, 300)
      text('−     II     +', 1657, 440, 44, accent, 5)
    }
    ctx.fillStyle = '#ffffff07'
    ctx.fill(new Path2D('M0 0H1650L1160 230L0 328Z'))
    mode.ctx.fillStyle = '#07080a'
    mode.ctx.fillRect(0, 0, 256, 256)
    mode.text('MODE', 128, 89, 27, grey, 3)
    mode.text(profiles[drive], 128, 149, 46, accent, 0, 600)
    mode.material.map!.needsUpdate = true

    const hue = hues[light],
      p = pad.ctx
    pad.clear(hue)
    pad.text('AERA', 128, 72, 42, white, 11, 300)
    pad.text('21.5°', 638, 72, 40, white, 1)
    pad.rule(48, 127, 720, 127, '#ffffff33')
    pad.text(local(['AMBIENT LIGHT', '座艙氛圍燈']), 384, 232, 32, grey, 6)
    pad.text(local(guides[2].options[light]), 384, 319, 62, hue, 4, 300)
    // Side elevation, etched in the glass of the console.
    p.save()
    p.strokeStyle = '#ffffffc0'
    p.lineWidth = 4
    p.stroke(
      new Path2D(
        'M55 564 Q76 490 249 476 Q333 423 435 439 L652 473 L702 459 L689 527 L648 555 L638 555 M507 565 H252 M122 563L55 564 M270 476 Q372 425 524 461 L270 476 M75 540 L137 521 M634 510 L697 499',
      ),
    )
    for (const x of [186, 573]) {
      pad.arc(x, 552, 53, 0, 2 * pi, white, 5)
      pad.arc(x, 552, 40, 0, 2 * pi, '#a5a6ad', 3)
      for (let i = 0; i < 10; i++)
        pad.rule(x, 552, x + 40 * Math.cos((i * pi) / 5), 552 + 40 * Math.sin((i * pi) / 5), '#b1b5bc', 2.5)
    }
    p.shadowBlur = 32
    p.shadowColor = hue
    pad.rule(262, 541, 492, 541, hue, 7)
    pad.rule(253, 494, 530, 481, hue, 6)
    p.restore()
    hues.forEach((c, i) => {
      pad.arc(218 + i * 166, 729, 21, 0, 2 * pi, c, 39)
      if (i === light) pad.arc(218 + i * 166, 729, 54, 0, 2 * pi, white, 4)
    })
    pad.rule(48, 831, 720, 831, '#ffffff33')
    pad.text(profiles[drive], 154, 895, 32, accent, 4)
    pad.text('P', 384, 895, 36)
    pad.text('86 %', 619, 895, 32, white, 3)
  }
  return { dash: dash.material, pad: pad.material, mode: mode.material, settings, paint, power }
}
