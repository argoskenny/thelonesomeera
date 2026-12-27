import * as THREE from 'three'
import { workshop } from './room-meshes.js'
import { spring, landscape, calendar, temple, neighborhood, broadcast } from './room-textures.js'

const PI = Math.PI
const white = 0xffffff,
  cream = 0xffecc3,
  black = 0x211918,
  red = 0xcf1814,
  gold = 0xe7ab47
const dark = 0xba9686,
  green = 0x3f6b40,
  steel = 0xc8cbc5

export function createRoom(scene) {
  let state = 3564
  const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const {
    stone,
    tile,
    plaster,
    oak,
    cloth,
    lantern,
    metal,
    paint,
    matte,
    led,
    glass,
    glow,
    occlusion,
    luminous,
    poster,
    group,
    box,
    ball,
    leaf,
    tube,
    rod,
    ring,
    stripe,
    lathe,
    decal,
    shadow,
    bake,
    falloff,
  } = workshop(rand)
  const room = group(scene)
  room.name = '初二回娘家'
  const left = group(scene),
    right = group(scene)
  const items = []
  const batches = []
  const tv = broadcast()
  const springCache = new Map()
  function sign(g, words, x, y, z, w, h, angle = 0, color = '#ffcb55') {
    if (!springCache.has(words)) springCache.set(words, poster(spring(words, color)))
    const sheet = decal(g, springCache.get(words), white, x, y, z, w, h)
    sheet.rotation.z = angle
    return sheet
  }
  function frame(g, x, y, z, w, h, s, mat, tint) {
    for (const d of [-1, 1]) {
      box(g, mat, tint, x + d * (w - s) * 0.5, y, z, s, h, s)
      box(g, mat, tint, x, y + d * (h - s) * 0.5, z, w - 2 * s, s, s)
    }
  }

  // The back window is a true aperture opening onto the street below.
  function architecture() {
    const floor = decal(room, stone, white, 0, 0, 2.3, 9.4, 11.4)
    floor.rotation.x = -PI / 2
    box(room, plaster, cream, 0, 3.455, 1.05, 9.48, 0.11, 9)
    function wall(g, w) {
      box(g, plaster, white, 0, 2.17, -0.066, w, 2.49, 0.13)
      for (let x = -w / 2; x < w / 2 - 0.02; x += 1.2) {
        const width = Math.min(1.2, w / 2 - x)
        decal(g, tile, white, x + width / 2, 0.486, 0.003, width, 0.972)
      }
      box(g, paint, 0x625c4f, 0, 0.047, 0.015, w, 0.094, 0.04)
      box(g, paint, 0x647357, 0, 0.96, 0.019, w, 0.028, 0.042)
      box(g, paint, cream, 0, 0.984, 0.019, w, 0.022, 0.036)
      box(g, plaster, 0xdacfba, 0, 3.28, 0.063, w, 0.25, 0.13)
      box(g, oak, dark, 0, 3.15, 0.073, w, 0.038, 0.15)
      for (let x = 0.45 - w * 0.5; x < w * 0.5 + 0.5; x += 0.9) {
        shadow(g, x, 0, 0, 2.25, 0.82)
        decal(g, occlusion, 0x3f240e, x, 3.17, 0.009, 2.22, 0.65)
      }
    }
    wall(group(room, 1.43, 0, -3.4), 6.54)
    wall(group(room, -4.55, 0, -3.4), 0.3)
    wall(group(right, 4.7, 0, 1.05, -PI / 2), 8.9)
    wall(group(left, -4.7, 0, 1.05, PI / 2), 8.9)

    const pane = group(room, -3.12, 0, -3.4)
    box(pane, plaster, white, 0, 0.435, -0.075, 2.56, 0.87, 0.15)
    box(pane, plaster, white, 0, 3.1, -0.075, 2.56, 0.6, 0.15)
    box(pane, plaster, cream, 0, 3.28, 0.07, 2.56, 0.25, 0.15)
    box(pane, oak, dark, 0, 3.15, 0.073, 2.56, 0.038, 0.15)
    for (const d of [-1, 1]) decal(pane, tile, white, d * 0.64, 0.43, 0.003, 1.28, 0.86)
    box(pane, paint, cream, 0, 0.85, 0.025, 2.68, 0.064, 0.23, 0.012)
    frame(pane, 0, 1.84, 0.01, 2.58, 1.99, 0.052, metal, steel)
    box(pane, metal, steel, 0, 2.4, 0.024, 2.52, 0.04, 0.066)
    for (const d of [-1, 1]) {
      frame(pane, 0.61 * d, 1.64, 0.028 * d, 1.24, 1.5, 0.029, metal, steel)
      frame(pane, 0.61 * d, 2.59, 0.028 * d, 1.24, 0.37, 0.026, metal, steel)
      box(pane, metal, black, 0.036 * d, 1.67, 0.06, 0.021, 0.146, 0.036, 0.007)
    }
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.195
      rod(pane, metal, 0x5a5c51, [x, 0.87, -0.13], [x, 2.8, -0.13], 0.009)
      for (const d of [-1, 1]) {
        const loop = ring(pane, metal, 0x5a5c51, x + d * 0.047, 2.15, -0.13, 0.048, 0.006, 12)
        loop.scale.y = 2.4
      }
    }
    for (const h of [1.13, 2, 2.3]) box(pane, metal, 0x5a5c51, 0, h, -0.13, 2.58, 0.016, 0.016)
    decal(pane, luminous(neighborhood(rand), { color: 0xffffff }), white, 0, 2, -2.2, 8, 5.75)
    // Pale embroidered curtain gathered to the left with a brass tie.
    tube(pane, metal, gold, 0, 2.91, 0.173, 0.018, 2.8).rotation.z = PI / 2
    for (let i = 0; i < 12; i++) {
      const x = -1.34 + i * 0.055
      const stripeX = -1.26 + i * 0.019
      const z = 0.17 + Math.sin(i * 2.85) * 0.036
      rod(pane, matte, i % 2 ? 0xe0c79e : 0xf6e9c9, [stripeX, 1.64, 0.17], [x, 2.9, z], 0.056, 0.026, 10)
      rod(pane, matte, i % 2 ? 0xe0c79e : 0xf6e9c9, [x, 0.69, z], [stripeX, 1.64, 0.17], 0.026, 0.056, 10)
      ring(pane, metal, gold, x, 2.92, 0.17, 0.031, 0.004, 10)
    }
    tube(pane, metal, gold, -1.15, 1.63, 0.178, 0.15, 0.056).scale.z = 0.65
    for (let j = 0; j < 23; j++) {
      const x = rand() * 2.8 - 1.4
      for (let i = 0; i < 11; i++) {
        leaf(
          pane,
          [0x5d7839, 0xb6c95b, 0x84923d][i % 3],
          x + rand() * 0.38 - 0.19,
          0.85 + rand() * 0.43,
          -0.34 - rand() * 0.46,
          0.124,
        ).rotation.set(i * 0.41, i * 0.33, rand() * 2 - 1)
      }
    }
    decal(pane, glow, 0xffebb8, 0.15, 2, 0.18, 3.7, 2.9)
    decal(pane, glow, 0xffeed2, 0.08, 1.6, 0.213, 2.92, 2.24)

    // A tiled side entry with an aluminium grille and a pair of lucky banners.
    const door = group(left, -4.67, 0, 0.53, PI / 2)
    box(door, metal, 0x827e6d, 0, 1.22, 0.02, 1.92, 2.44, 0.08)
    for (const d of [-1, 1]) {
      box(door, paint, 0x88a7a0, d * 0.44, 1.45, 0.07, 0.82, 1.74, 0.032)
      frame(door, d * 0.44, 1.25, 0.1, 0.86, 2.35, 0.041, metal, steel)
      for (let i = -2; i <= 2; i++) box(door, metal, steel, d * 0.44 + i * 0.142, 1.45, 0.102, 0.017, 1.84, 0.029)
      for (const h of [0.58, 1.05, 1.85, 2.32]) box(door, metal, steel, d * 0.44, h, 0.102, 0.82, 0.025, 0.029)
      ball(door, metal, gold, 0.104 * d, 1.06, 0.147, 0.045, 0.045, 0.05)
    }
    sign(door, '福', 0, 1.56, 0.149, 0.46, 0.46, PI * 1.25)
    sign(door, '花開富貴', -1.09, 1.49, 0.044, 0.187, 0.81)
    sign(door, '福滿人間', 1.09, 1.49, 0.044, 0.187, 0.81)

    // Black lacquer frame and a layered gilt fillet around an ink landscape.
    const print = group(room, 0, 2.025, -3.325)
    decal(print, occlusion, 0x371308, 0, -0.075, -0.062, 4.23, 2.34)
    box(print, oak, dark, 0, 0, 0, 2.72, 1.145, 0.07, 0.017)
    frame(print, 0, 0, 0.039, 2.69, 1.115, 0.024, metal, gold)
    frame(print, 0, 0, 0.047, 2.61, 1.045, 0.025, oak, white)
    box(print, matte, 0xf8d99b, 0, 0, 0.04, 2.565, 1.001, 0.01)
    decal(print, poster(landscape(rand)), white, 0, 0, 0.05, 2.425, 0.91)
    frame(print, 0, 0, 0.052, 2.433, 0.918, 0.008, metal, 0xba8e4e)
    sign(room, '家和萬事興', -1.588, 1.87, -3.367, 0.221, 1.35, 0, '#241003')
    sign(room, '福到滿堂春', 1.588, 1.87, -3.367, 0.221, 1.35, 0, '#241003')
    sign(room, '福', 0, 2.86, -3.33, 0.336, 0.336, PI * 1.25)
    decal(room, poster(calendar()), white, 1.995, 1.686, -3.376, 0.393, 0.565)
    box(room, metal, gold, 1.995, 1.975, -3.357, 0.41, 0.023, 0.028)
    rod(room, matte, black, [1.84, 1.975, -3.358], [1.995, 2.084, -3.373], 0.003)
    rod(room, matte, black, [2.15, 1.975, -3.358], [1.995, 2.084, -3.373], 0.003)
  }

  function luckyLamp(x, z, s) {
    const l = group(room, x, 2.5, z)
    l.scale.setScalar(s)
    tube(l, matte, 0x96110a, 0, 0.54, 0, 0.007, 0.85)
    ball(l, lantern, white, 0, 0, 0, 0.253, 0.253, 0.253, 32)
    for (let i = 0; i < 12; i++) {
      const u = (i * PI) / 6
      const wire = ring(l, metal, 0xe49c33, 0, 0, 0, 0.254, 0.003, 24)
      wire.rotation.y = u
    }
    for (const d of [-1, 1]) {
      tube(l, metal, gold, 0, d * 0.217, 0, 0.146, 0.04, 0.146, 28)
      tube(l, paint, red, 0, d * 0.248, 0, 0.112, 0.034, 0.112, 28)
      tube(l, metal, gold, 0, d * 0.269, 0, 0.091, 0.014, 0.091, 24)
    }
    sign(l, '春', 0, 0, 0.26, 0.177, 0.177, PI / 4)
    tube(l, paint, red, 0, -0.324, 0, 0.008, 0.12)
    ball(l, metal, gold, 0, -0.382, 0, 0.029, 0.045, 0.029)
    tube(l, paint, red, 0, -0.504, 0, 0.026, 0.191, 0.047, 12)
    for (let i = 0; i < 7; i++) {
      const offset = i * 0.012 - 0.036
      rod(
        l,
        matte,
        i % 2 ? 0xff4626 : 0xf2a139,
        [offset, -0.619 + rand() * 0.03, 0.031],
        [offset * 0.38, -0.407, 0.025],
        0.003,
      )
    }
    decal(l, glow, 0xff5f1e, 0, 0, 0.271, 1.03, 1.09)
    if (z < -1.8) decal(room, glow, 0xff841f, x, 2.53, -3.339, 1.65, 1.65)
  }

  function sofa() {
    const g = group(room, 0, 0, -2.74)
    shadow(g, 0, 0, 0, 4.17, 1.58)
    box(g, oak, dark, 0, 0.256, 0, 2.83, 0.135, 0.817, 0.024)
    box(g, oak, white, 0, 0.33, 0, 2.9, 0.051, 0.847, 0.02)
    box(g, metal, gold, 0, 0.291, 0.412, 2.76, 0.007, 0.016)
    for (const x of [-1.313, -0.435, 0.435, 1.313]) {
      for (const z of [-0.318, 0.328]) {
        lathe(
          g,
          oak,
          white,
          x,
          0,
          z,
          [
            [0.061, 0],
            [0.067, 0.041],
            [0.043, 0.07],
            [0.071, 0.131],
            [0.06, 0.174],
            [0.069, 0.218],
          ],
          12,
        )
        shadow(g, x, 0, z, 0.34, 0.34)
      }
      box(g, oak, dark, x, 0.726, -0.337, 0.078, 0.858, 0.095, 0.016)
      ball(g, oak, white, x, 1.152, -0.337, 0.062, 0.071, 0.062)
      tube(g, metal, gold, x, 1.11, -0.337, 0.061, 0.012)
    }
    for (const x of [-0.83, 0, 0.83]) {
      const pillow = group(g, x, 0.702, -0.258)
      pillow.rotation.x = -0.126
      box(pillow, cloth, white, 0, 0, 0, 0.761, 0.474, 0.136, 0.062)
      box(pillow, oak, dark, 0, 0.047, -0.067, 0.813, 0.72, 0.088, 0.037)
      frame(pillow, 0, 0.003, 0.019, 0.793, 0.518, 0.023, oak, white)
      for (const d of [-1, 1]) {
        box(pillow, metal, gold, 0, d * 0.198, 0.067, 0.688, 0.005, 0.006)
        for (let k = 1; k < 5; k++) {
          const end = k * 0.078
          const y = 0.33 + 0.032 * Math.cos(k * 0.9)
          ball(pillow, oak, white, end * d, y, 0.012, 0.102, 0.077, 0.047, 10)
          ring(pillow, metal, gold, end * d, y, 0.054, 0.026, 0.004, 12)
        }
      }
      ring(pillow, oak, white, 0, 0.35, 0.031, 0.103, 0.018, 24)
      ring(pillow, metal, gold, 0, 0.35, 0.036, 0.083, 0.009, 24)
      ball(pillow, oak, dark, 0, 0.35, 0.037, 0.074, 0.074, 0.029)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        ball(
          pillow,
          metal,
          gold,
          0.037 * Math.sin(a),
          0.35 + 0.037 * Math.cos(a),
          0.064,
          0.012,
          0.026,
          0.007,
          6,
        ).rotation.z = -a
      }
      box(g, cloth, white, x, 0.376, 0.045, 0.809, 0.063, 0.638, 0.03)
      box(g, matte, 0xbba678, x, 0.373, 0.366, 0.774, 0.007, 0.008)
      for (let i = -3; i <= 3; i++) {
        const xo = x + i * 0.094
        box(g, oak, white, xo, 0.242, 0.414, 0.061, 0.058, 0.016, 0.008)
        ball(g, metal, gold, xo, 0.242, 0.427, 0.009, 0.009, 0.006, 6)
      }
    }
    for (const d of [-1, 1]) {
      const x = d * 1.352
      box(g, oak, white, x, 0.457, 0.31, 0.089, 0.295, 0.087, 0.015)
      stripe(
        g,
        oak,
        white,
        [
          [x, 0.57, 0.352],
          [x, 0.639, 0.365],
          [x, 0.65, 0.224],
          [x, 0.711, -0.11],
          [x, 0.88, -0.327],
        ],
        0.062,
        18,
      )
      for (let k = 0; k < 5; k++) {
        box(g, oak, dark, x, 0.498, 0.219 - 0.09 * k, 0.028, 0.265 + 0.034 * k, 0.041, 0.007)
      }
      ring(g, metal, gold, x, 0.586, 0.399, 0.031, 0.007)
    }
  }

  function television() {
    const g = group(room, -3.26, 0, -2.79, 0.3)
    shadow(g, 0, 0, 0, 2.18, 1.28)
    box(g, oak, dark, 0, 0.257, 0, 1.52, 0.428, 0.61, 0.022)
    box(g, oak, white, 0, 0.479, 0, 1.58, 0.053, 0.634, 0.012)
    for (const s of [-1, 1]) {
      frame(g, s * 0.365, 0.263, 0.327, 0.681, 0.323, 0.022, oak, white)
      box(g, metal, black, s * 0.365, 0.263, 0.31, 0.63, 0.268, 0.032)
      box(g, metal, steel, s * 0.12, 0.26, 0.368, 0.017, 0.096, 0.019)
    }
    box(g, paint, black, 0, 0.548, 0, 0.735, 0.096, 0.39, 0.026)
    box(g, paint, 0x2a2726, 0, 0.941, 0, 1.135, 0.747, 0.502, 0.047)
    frame(g, 0, 0.95, 0.258, 0.907, 0.685, 0.033, paint, 0x0e0a09)
    decal(g, luminous(tv.map, { toneMapped: false }), white, 0, 0.95, 0.277, 0.834, 0.616)
    for (const d of [-1, 1]) {
      for (let i = 0; i < 5; i++) box(g, matte, 0x110e0c, d * (0.47 + 0.014 * i), 0.968, 0.253, 0.007, 0.562, 0.008)
      rod(g, metal, steel, [0.125 * d, 1.3, -0.14], [0.451 * d, 1.752, -0.215], 0.006)
    }
    ball(g, led, 0xff351e, 0.49, 0.638, 0.251, 0.009, 0.007, 0.006)
    box(g, metal, steel, 0, 0.609, 0.28, 0.106, 0.014, 0.006)
    // A spindle of old video discs and a set-top box.
    for (let k = 0; k < 4; k++) {
      const disc = group(g, 0.635, 0.528 + k * 0.033, 0.069, 0.09 * Math.sin(k))
      box(disc, matte, [0x77201e, 0x846628, 0x375e6d, 0xb8a439][k], 0, 0, 0, 0.167, 0.031, 0.216, 0.005)
      box(disc, matte, cream, 0, 0, 0.108, 0.134, 0.015, 0.002)
    }
    box(g, paint, black, -0.196, 1.335, -0.02, 0.317, 0.059, 0.196, 0.009)
    box(g, paint, 0x141818, -0.196, 1.335, 0.079, 0.271, 0.037, 0.008)
    ball(g, led, 0x90ff60, -0.306, 1.337, 0.085, 0.005, 0.005, 0.003, 6)
    // The red packet taped to the CRT has been there since last year.
    sign(g, '旺', 0.436, 1.229, 0.29, 0.132, 0.132, PI * 0.25)
  }

  function fruit(g, x, y, z, scale = 1) {
    const orange = group(g, x, y, z)
    orange.scale.setScalar(scale)
    ball(orange, paint, rand() > 0.5 ? 0xf3810d : 0xf89512, 0, 0, 0, 0.05, 0.047, 0.05, 14)
    ball(orange, matte, green, 0, 0.045, 0, 0.009, 0.004, 0.008, 6)
    ball(orange, matte, 0x527333, 0.014, 0.051, 0.005, 0.021, 0.003, 0.01, 7).rotation.z = 0.23
    return orange
  }
  function porcelain(g, x, y, z, s = 1) {
    const p = group(g, x, y, z)
    p.scale.setScalar(s)
    lathe(
      p,
      paint,
      0xfff7df,
      0,
      0,
      0,
      [
        [0.032, 0],
        [0.034, 0.01],
        [0.052, 0.019],
        [0.062, 0.06],
        [0.054, 0.089],
        [0.027, 0.119],
        [0.027, 0.156],
        [0.038, 0.17],
        [0.032, 0.17],
        [0.024, 0.152],
      ],
      20,
    )
    for (const h of [0.021, 0.092, 0.149]) tube(p, paint, 0x2a5283, 0, h, 0, h < 0.1 ? 0.054 : 0.028, 0.006)
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.56
      ball(p, paint, 0x2a5283, 0.061 * Math.sin(a), 0.06, 0.061 * Math.cos(a), 0.009, 0.024, 0.009, 6)
    }
    return p
  }
  function altar() {
    const g = group(room, 3.185, 0, -2.887)
    shadow(g, 0, 0, 0, 2.86, 1.45)
    decal(g, occlusion, black, 0, 1, -0.462, 3.72, 3.81)
    box(g, oak, dark, 0, 0.535, 0, 1.84, 0.932, 0.67, 0.026)
    box(g, oak, white, 0, 1.026, 0, 1.985, 0.086, 0.78, 0.019)
    box(g, metal, gold, 0, 1.049, 0, 1.989, 0.011, 0.79)
    for (let i = -1; i < 2; i++) {
      frame(g, i * 0.565, 0.467, 0.353, 0.51, 0.58, 0.021, metal, gold)
      frame(g, i * 0.565, 0.874, 0.353, 0.51, 0.164, 0.022, oak, white)
      ball(g, metal, gold, i * 0.565, 0.88, 0.374, 0.032, 0.028, 0.023)
      ring(g, metal, gold, i * 0.565, 0.833, 0.385, 0.038, 0.006)
      sign(g, ['招', '福', '財'][i + 1], i * 0.565, 0.468, 0.354, 0.263, 0.263, PI / 4)
    }
    box(g, oak, dark, 0, 1.909, -0.284, 1.796, 1.69, 0.132)
    decal(g, poster(temple(rand)), white, 0, 1.926, -0.214, 0.931, 1.19)
    frame(g, 0, 1.926, -0.197, 0.991, 1.25, 0.033, metal, gold)
    for (let d of [-1, 1]) {
      const x = d * 0.788
      tube(g, paint, 0x911309, x, 1.865, -0.122, 0.061, 1.6)
      for (const y of [1.154, 1.21, 2.454, 2.551]) tube(g, metal, gold, x, y, -0.122, 0.073, 0.036)
      sign(g, d === 1 ? '祖德流芳遠' : '宗功世澤長', d * 0.613, 1.905, -0.199, 0.129, 1.159)
      for (let i = 0; i < 4; i++) {
        const sx = d * (0.51 + i * 0.071)
        box(g, metal, gold, sx, 2.611, -0.131, 0.038, 0.122, 0.215)
      }
      stripe(
        g,
        oak,
        white,
        [
          [d * 0.29, 2.751, -0.096],
          [x, 2.729, -0.077],
          [d * 0.961, 2.807, -0.048],
        ],
        0.044,
      )
      // Red electric prayer lights with embossed brass pedestals.
      const lampX = d * 0.521
      lathe(
        g,
        metal,
        gold,
        lampX,
        1.067,
        0.049,
        [
          [0.105, 0],
          [0.111, 0.035],
          [0.072, 0.057],
          [0.052, 0.097],
          [0.043, 0.224],
          [0.096, 0.264],
          [0.106, 0.288],
        ],
        16,
      )
      ball(g, led, 0xff3511, lampX, 1.474, 0.049, 0.083, 0.135, 0.083, 16)
      tube(g, metal, gold, lampX, 1.595, 0.049, 0.035, 0.067, 0.098)
      ball(g, metal, gold, lampX, 1.658, 0.049, 0.018, 0.058, 0.018)
      decal(g, glow, 0xff3813, lampX, 1.48, 0.142, 0.781, 0.89)
      decal(g, glow, 0xe61200, lampX, 1.51, -0.158, 0.89, 1.09)
      // Offering plates.
      tube(g, paint, cream, d * 0.31, 1.095, 0.187, 0.149, 0.049, 0.082, 20)
      for (const p of [-1, 1]) fruit(g, d * 0.31 + 0.059 * p, 1.159, 0.183)
      fruit(g, d * 0.31, 1.231, 0.187)
      const vase = porcelain(g, d * 0.778, 1.065, 0.117, 1.38)
      for (let j = 0; j < 6; j++) {
        const a = (rand() - 0.5) * 0.2,
          y = 0.243 + rand() * 0.174,
          z = rand() * 0.111
        rod(vase, matte, green, [0, 0.1, 0], [a, y, z], 0.003)
        for (let k = 0; k < 6; k++) {
          const angle = (k * PI) / 3
          ball(
            vase,
            matte,
            j % 2 ? 0xf04c4d : 0xffb829,
            a + 0.024 * Math.sin(angle),
            y + 0.024 * Math.cos(angle),
            z,
            0.02,
            0.024,
            0.014,
            6,
          )
        }
        ball(vase, matte, 0xffd85f, a, y, z + 0.014, 0.019, 0.017, 0.011, 6)
      }
    }
    box(g, oak, white, 0, 2.725, -0.138, 1.856, 0.112, 0.468, 0.023)
    box(g, metal, gold, 0, 2.68, 0.092, 1.849, 0.011, 0.016)
    const urn = group(g, 0, 1.07, 0.171)
    lathe(
      urn,
      metal,
      0xb18740,
      0,
      0,
      0,
      [
        [0.071, 0.003],
        [0.052, 0.032],
        [0.114, 0.065],
        [0.124, 0.111],
        [0.095, 0.15],
        [0.111, 0.166],
        [0.092, 0.17],
        [0.085, 0.12],
      ],
      22,
    )
    tube(urn, matte, 0xb9ab89, 0, 0.147, 0, 0.094, 0.009)
    for (const d of [-1, 1]) ring(urn, metal, gold, d * 0.123, 0.146, 0, 0.047, 0.008)
    for (let i = -1; i <= 1; i++) {
      rod(urn, matte, 0x81491b, [i * 0.026, 0.148, 0], [i * 0.047, 0.423, 0], 0.003)
      ball(urn, led, 0xff7120, i * 0.047, 0.423, 0, 0.003, 0.006, 0.003, 6)
    }
  }

  function teaTable() {
    const g = group(room, 0, 0, -1.52)
    shadow(g, 0, 0, 0, 2.66, 1.34)
    box(g, oak, dark, 0, 0.128, 0, 1.47, 0.042, 0.639, 0.014)
    for (const d of [-1, 1]) {
      for (const s of [-1, 1]) {
        const x = d * 0.705,
          z = s * 0.274
        lathe(
          g,
          oak,
          white,
          x,
          0,
          z,
          [
            [0.046, 0],
            [0.053, 0.028],
            [0.036, 0.046],
            [0.042, 0.093],
            [0.059, 0.119],
            [0.05, 0.182],
            [0.031, 0.276],
            [0.052, 0.353],
            [0.051, 0.435],
          ],
          12,
        )
        tube(g, metal, gold, x, 0.092, z, 0.048, 0.01)
        shadow(g, x, 0, z, 0.29, 0.276)
      }
    }
    frame(g, 0, 0.306, 0.312, 1.302, 0.108, 0.019, oak, white)
    for (let i = -7; i <= 7; i++) {
      box(g, oak, dark, i * 0.081, 0.306, 0.313, 0.018, 0.114, 0.022).rotation.z = 0.45
    }
    for (let i = 0; i < 2; i++) {
      box(g, oak, dark, 0, 0.393, i ? 0.344 : -0.344, 1.65, 0.113, 0.072, 0.01)
      box(g, metal, gold, 0, 0.432, i ? 0.381 : -0.381, 1.609, 0.007, 0.006)
      box(g, oak, dark, i ? -0.787 : 0.787, 0.393, 0, 0.072, 0.113, 0.628, 0.008)
    }
    box(g, glass, 0xbce4d7, 0, 0.454, 0, 1.64, 0.022, 0.756, 0.006)
    box(g, paint, 0x588777, 0, 0.452, 0.378, 1.623, 0.016, 0.004)
    box(g, matte, 0xe3dcc3, -0.346, 0.174, 0.072, 0.423, 0.042, 0.323).rotation.y = 0.062
    box(g, matte, 0xd5341a, -0.367, 0.202, 0.061, 0.418, 0.013, 0.29).rotation.y = -0.103

    const tea = group(g, -0.427, 0.466, -0.057, -0.164)
    box(tea, oak, white, 0, 0.019, 0, 0.541, 0.038, 0.327, 0.013)
    for (let i = -9; i <= 9; i++) box(tea, oak, 0x6e5143, i * 0.025, 0.039, 0, 0.011, 0.004, 0.28)
    const pot = group(tea, -0.081, 0.041, -0.04)
    lathe(pot, paint, 0x804120, 0, 0, 0, [
      [0.057, 0],
      [0.086, 0.022],
      [0.093, 0.049],
      [0.087, 0.086],
      [0.061, 0.105],
      [0.041, 0.11],
      [0, 0.11],
    ])
    ring(pot, paint, 0x704025, -0.092, 0.067, 0, 0.054, 0.009)
    stripe(
      pot,
      paint,
      0x874422,
      [
        [0.06, 0.035, 0],
        [0.113, 0.049, 0],
        [0.137, 0.092, 0],
        [0.162, 0.126, 0],
      ],
      0.018,
      9,
    )
    ball(pot, paint, 0x94512c, 0, 0.111, 0, 0.052, 0.013, 0.052)
    ball(pot, paint, 0x743719, 0, 0.131, 0, 0.016, 0.014, 0.016)
    for (let i = 0; i < 3; i++) {
      const x = [0.125, 0.176, -0.038][i],
        z = [0.051, -0.052, 0.101][i]
      tube(tea, paint, cream, x, 0.064, z, 0.037, 0.05, 0.024, 18)
      tube(tea, paint, 0x894522, x, 0.089, z, 0.03, 0.002, 0.03, 18)
      shadow(tea, x, 0.039, z, 0.111, 0.109)
    }

    const tray = group(g, 0.437, 0.465, -0.025)
    tube(tray, paint, 0xb51b0d, 0, 0.023, 0, 0.225, 0.044, 0.206, 36)
    ring(tray, metal, gold, 0, 0.049, 0, 0.213, 0.005, 36).rotation.x = PI / 2
    for (let i = 0; i < 6; i++) {
      const u = (i * PI) / 3,
        c = Math.cos(u),
        s = Math.sin(u)
      rod(tray, paint, red, [0, 0.06, 0], [c * 0.211, 0.06, s * 0.211], 0.01)
      for (let j = 0; j < 9; j++) {
        const a = u + 0.19 + rand() * 0.68,
          r = 0.09 + rand() * 0.094
        const x = r * Math.cos(a),
          z = r * Math.sin(a),
          y = 0.056 + rand() * 0.014
        if (i % 3 === 0) {
          box(tray, paint, rand() < 0.5 ? 0xf6bb52 : 0xd9902b, x, y, z, 0.026, 0.017, 0.046, 0.003).rotation.y =
            rand() * 4
        } else if (i % 3 === 1) {
          ball(tray, matte, 0xffdfb6, x, y, z, 0.012, 0.008, 0.017, 7).rotation.y = rand() * 4
          ball(tray, matte, 0x807e31, x, y + 0.007, z, 0.006, 0.004, 0.012, 6)
        } else {
          ball(tray, metal, j % 2 ? 0xe22836 : 0xfadf32, x, y, z, 0.021, 0.014, 0.014, 8).rotation.y = rand() * 4
        }
      }
    }
    tube(tray, paint, 0xd91a06, 0, 0.079, 0, 0.072, 0.064, 0.066, 20)
    sign(tray, '福', 0, 0.112, 0, 0.083, 0.083, PI / 4).rotation.x = -PI / 2

    shadow(g, 0.063, 0.466, -0.087, 0.465, 0.449)
    shadow(g, 0.437, 0.466, -0.025, 0.629, 0.607)
    shadow(g, -0.427, 0.466, -0.057, 0.738, 0.43)
    tube(g, paint, cream, 0.063, 0.493, -0.087, 0.186, 0.055, 0.101, 24)
    // Keep independent Rapier transforms, but render only one batch per finish
    // even while the tea table contents are airborne during a replay.
    const orange = fruit(new THREE.Group(), 0, 0, 0)
    const seed = new THREE.Group()
    ball(seed, matte, 0x271a12, 0, 0, 0, 0.009, 0.007, 0.019, 8)
    ball(seed, matte, 0xcfb073, 0, 0.005, 0, 0.002, 0.003, 0.016, 6)
    function looseObjects(model, kind, radius, poses) {
      const roots = poses.map(([x, y, z, angle]) => {
        const mesh = group(scene, x, y, z, angle)
        items.push({ mesh, radius, kind })
        return mesh
      })
      for (const part of bake(model).children) {
        const instances = new THREE.InstancedMesh(part.geometry, part.material, roots.length)
        instances.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
        instances.castShadow = true
        instances.receiveShadow = true
        instances.frustumCulled = false
        scene.add(instances)
        batches.push({ instances, roots })
      }
    }
    const basket = [[0.063, 0.582, -1.607, 0.72]]
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      basket.push([0.063 + 0.098 * Math.sin(a), 0.565, -1.607 + 0.098 * Math.cos(a), a])
    }
    looseObjects(orange, 'orange', 0.048, basket)
    looseObjects(
      seed,
      'seed',
      0.011,
      Array.from({ length: 12 }, () => [0.036 + rand() * 0.474, 0.473, -1.34 + rand() * 0.128, rand() * PI]),
    )
    // Red remote control left balanced against the edge.
    const remote = group(g, -0.418, 0.48, 0.264, -0.26)
    box(remote, paint, black, 0, 0, 0, 0.215, 0.026, 0.067, 0.008)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) {
        box(remote, paint, i || j ? steel : red, i * 0.022 - 0.082, 0.014, j * 0.016 - 0.016, 0.014, 0.004, 0.011)
      }
  }
  function stool() {
    const g = group(scene, 2.05, 0, 0.32)
    g.name = '紅塑膠椅'
    box(g, paint, 0xd81b12, 0, 0.419, 0, 0.335, 0.052, 0.335, 0.021)
    for (const d of [-1, 1])
      for (const s of [-1, 1]) {
        rod(g, paint, red, [d * 0.144, 0.025, s * 0.144], [d * 0.125, 0.413, s * 0.125], 0.033, 0.024, 8)
        box(g, paint, red, d * 0.144, 0.024, s * 0.144, 0.05, 0.046, 0.05, 0.009)
        box(g, paint, red, d * 0.139, 0.131, 0, 0.03, 0.046, 0.291, 0.01)
        box(g, paint, red, 0, 0.131, s * 0.139, 0.291, 0.046, 0.03, 0.01)
      }
    for (let i = -3; i <= 3; i++) box(g, paint, 0xa1100a, i * 0.031, 0.445, 0.0, 0.005, 0.002, 0.272)
    bake(g)
    return g
  }

  function clock(g) {
    tube(g, oak, white, 0, 0, 0, 0.242, 0.068, 0.253, 36).rotation.x = PI / 2
    tube(g, matte, cream, 0, 0, 0.038, 0.224, 0.021, 0.224, 36).rotation.x = PI / 2
    ring(g, metal, gold, 0, 0, 0.045, 0.225, 0.008, 36)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      box(
        g,
        paint,
        black,
        0.191 * Math.sin(a),
        0.191 * Math.cos(a),
        0.053,
        0.011,
        i % 3 ? 0.021 : 0.042,
        0.008,
      ).rotation.z = -a
    }
    // 2:12 in the afternoon, just after lunch.
    rod(g, paint, black, [0, 0, 0.062], [0.11, 0.048, 0.062], 0.009)
    rod(g, paint, black, [0, 0, 0.07], [0.162, 0.053, 0.07], 0.006)
    rod(g, paint, red, [0, 0, 0.078], [-0.082, -0.131, 0.078], 0.003)
    ball(g, metal, gold, 0, 0, 0.082, 0.014, 0.014, 0.009, 8)
    decal(g, occlusion, black, 0, -0.06, -0.033, 0.78, 0.81)
  }

  function life() {
    clock(group(left, -4.654, 2.169, -1.597, PI / 2))
    // Old TV and fan share an extension cable under the sliding window.
    const outlet = group(left, -4.655, 0.395, -2.17, PI / 2)
    box(outlet, paint, cream, 0, 0, 0, 0.159, 0.097, 0.021, 0.006)
    for (const d of [-1, 1]) {
      box(outlet, paint, black, 0.048 * d, 0, 0.038, 0.047, 0.054, 0.066, 0.008)
      const x = d === 1 ? 0.37 : -0.38
      stripe(
        outlet,
        matte,
        black,
        [
          [0.048 * d, 0, 0.067],
          [0.05 * d, -0.056, 0.126],
          [0.027 * d, -0.336, 0.154],
          [x, -0.382, 0.272],
          [x * 1.36, -0.383, 0.529],
          [x * 1.51, -0.364, 0.605],
        ],
        0.008,
      )
    }
    // Cream-coloured climate-control console above the water dispenser.
    const ac = group(right, 4.56, 2.519, -0.684, -PI / 2)
    box(ac, paint, 0xe5e1ca, 0, 0, 0, 1.191, 0.342, 0.244, 0.038)
    box(ac, paint, 0x51483b, 0, -0.105, 0.119, 1.118, 0.067, 0.027, 0.007)
    for (let i = 0; i < 3; i++) box(ac, paint, 0xe2dec9, 0, -0.122 + i * 0.021, 0.137, 1.082, 0.007, 0.034)
    box(ac, paint, 0x747773, 0.44, 0.006, 0.124, 0.166, 0.047, 0.007)
    ball(ac, led, 0x6af78d, 0.495, 0.008, 0.13, 0.006, 0.006, 0.005, 6)
    decal(ac, occlusion, black, 0, -0.09, -0.131, 2.02, 0.77)
    stripe(
      ac,
      paint,
      cream,
      [
        [-0.549, 0.01, -0.036],
        [-0.67, 0.025, -0.041],
        [-0.702, 0.311, -0.048],
        [-0.703, 0.57, -0.069],
      ],
      0.023,
    )

    const nook = group(right, 4.31, 0, -0.18, -PI / 2)
    shadow(nook, 0, 0, 0, 2.74, 1.29)
    // Enamel electric cooker, thermos and stacks of rice bowls.
    box(nook, oak, dark, 0, 0.411, 0, 1.132, 0.793, 0.554, 0.011)
    box(nook, paint, cream, 0, 0.809, 0, 1.166, 0.048, 0.574, 0.009)
    for (const d of [-1, 1]) {
      frame(nook, d * 0.282, 0.419, 0.289, 0.512, 0.712, 0.019, oak, white)
      ball(nook, metal, gold, d * 0.062, 0.699, 0.32, 0.016, 0.016, 0.018)
    }
    const cooker = group(nook, -0.196, 0.835, 0)
    tube(cooker, paint, 0xbd271a, 0, 0.125, 0, 0.166, 0.231, 0.146, 28)
    for (const d of [-1, 1]) box(cooker, paint, black, d * 0.181, 0.189, 0, 0.093, 0.037, 0.096, 0.012)
    box(cooker, paint, black, 0, 0.086, 0.159, 0.091, 0.084, 0.043, 0.009)
    box(cooker, paint, cream, 0, 0.091, 0.187, 0.036, 0.031, 0.029)
    lathe(
      cooker,
      metal,
      steel,
      0,
      0.239,
      0,
      [
        [0.172, 0],
        [0.171, 0.018],
        [0.146, 0.022],
        [0.136, 0.049],
        [0.083, 0.068],
        [0, 0.071],
      ],
      28,
    )
    tube(cooker, paint, black, 0, 0.329, 0, 0.043, 0.043, 0.026)
    for (let i = 0; i < 5; i++) tube(nook, paint, cream, 0.214, 0.889 + i * 0.035, 0.099, 0.081, 0.099, 0.042)
    tube(nook, paint, 0x748e76, 0.393, 1.025, -0.069, 0.067, 0.381)
    tube(nook, metal, steel, 0.393, 1.234, -0.069, 0.05, 0.076)
    const dispenser = group(nook, -0.877, 0, 0)
    box(dispenser, paint, 0xebead5, 0, 0.524, 0, 0.458, 1.049, 0.47, 0.041)
    tube(dispenser, paint, 0x6aabc8, 0, 1.301, 0, 0.172, 0.502, 0.172, 27)
    for (const y of [1.11, 1.426, 1.49]) tube(dispenser, paint, 0x8fc2d0, 0, y, 0, 0.181, 0.028)
    box(dispenser, paint, 0x514e4b, 0, 0.739, 0.232, 0.344, 0.374, 0.081, 0.023)
    for (const d of [-1, 1]) {
      ball(dispenser, paint, d === 1 ? 0x134c9f : red, d * 0.073, 0.839, 0.303, 0.037, 0.034, 0.068)
      tube(dispenser, metal, steel, d * 0.073, 0.798, 0.328, 0.023, 0.077)
    }
    box(dispenser, paint, 0x938f80, 0, 0.557, 0.28, 0.346, 0.037, 0.144)
    tube(dispenser, paint, cream, 0.067, 0.636, 0.284, 0.048, 0.12, 0.034)
    // A caged standing fan. The blades are the only moving part.
    const fan = group(left, -4.033, 0, -1.613, 0.654)
    shadow(fan, 0, 0, 0, 0.99, 0.94)
    tube(fan, paint, 0x558785, 0, 0.045, 0, 0.235, 0.089, 0.261, 24)
    tube(fan, metal, steel, 0, 0.538, 0, 0.039, 0.941)
    box(fan, paint, 0x7eac9d, 0, 0.522, 0, 0.128, 0.331, 0.125, 0.018)
    for (let i = 0; i < 4; i++) box(fan, paint, i ? cream : red, i * 0.029 - 0.044, 0.635, 0.07, 0.019, 0.041, 0.016)
    tube(fan, paint, 0x427b77, 0, 1.103, -0.062, 0.111, 0.215).rotation.x = PI / 2
    for (const r of [0.091, 0.231, 0.281]) ring(fan, metal, steel, 0, 1.103, 0.134, r, 0.005, 32)
    for (let i = 0; i < 32; i++) {
      const u = (i * PI) / 16
      rod(
        fan,
        metal,
        steel,
        [0, 1.103, 0.154],
        [0.282 * Math.sin(u), 1.103 + 0.282 * Math.cos(u), 0.12],
        0.0024,
        0.0024,
        5,
      )
    }
    ball(fan, paint, 0x427b77, 0, 1.103, 0.154, 0.063, 0.063, 0.031)
    const blades = group(scene, -4.033, 1.103, -1.613, 0.654)
    const rotor = group(blades)
    for (let i = 0; i < 3; i++) {
      const u = (i * PI * 2) / 3
      ball(rotor, paint, 0x65b5ae, 0.135 * Math.sin(u), 0.135 * Math.cos(u), 0.06, 0.086, 0.128, 0.016, 13).rotation.z =
        0.32 - u
    }
    bake(rotor)

    for (let i = 0; i < 4; i++) {
      const slipper = group(left, -4.155 + 0.275 * Math.floor(i / 2), 0.018, 0.458 + i * 0.168, 1.32 + rand() * 0.7)
      const tint = i < 2 ? 0x4a8589 : 0xb45234
      ball(slipper, paint, tint, 0, 0, 0, 0.066, 0.017, 0.147)
      ball(slipper, paint, tint, 0, 0.031, 0.044, 0.063, 0.043, 0.052)
      ball(slipper, matte, 0x432c25, 0, 0.022, 0.011, 0.051, 0.038, 0.027)
      shadow(slipper, 0, -0.018, 0, 0.251, 0.452)
    }

    // A kumquat tree in a glazed blue-and-white pot beside the altar.
    const tree = group(right, 4.105, 0, -1.796)
    shadow(tree, 0, 0, 0, 0.912, 0.93)
    tube(tree, paint, cream, 0, 0.231, 0, 0.228, 0.451, 0.131, 22)
    for (const h of [0.116, 0.395, 0.44]) tube(tree, paint, 0x263e78, 0, h, 0, 0.14 + h * 0.216, 0.022)
    tube(tree, matte, 0x5f3d22, 0, 0.459, 0, 0.208, 0.021)
    rod(tree, oak, dark, [0, 0.452, 0], [0.055, 1.468, 0], 0.025, 0.054)
    for (let i = 0; i < 35; i++) {
      const h = 0.76 + rand() * 0.763,
        a = rand() * PI * 2,
        r = (1.71 - h) * 0.48
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      rod(tree, oak, dark, [0.02, h - 0.22, 0], [x, h, z], 0.006, 0.016)
      for (let k = 0; k < 10; k++) {
        leaf(
          tree,
          k % 2 ? 0x407231 : 0x7d9b3c,
          x + rand() * 0.169 - 0.08,
          h + rand() * 0.166 - 0.08,
          z + rand() * 0.153 - 0.075,
          0.087,
        ).rotation.set(rand(), rand() * PI, rand() * 1.3)
      }
      fruit(tree, x, h - 0.067, z, 0.74)
    }
    return { blades, rotor }
  }

  function air() {
    // Individual drifting dust motes pick up the afternoon light. Incense rises
    // on several winding strands so it still reads against the dark red wood.
    function particles(n, size, color, opacity) {
      const geo = new THREE.BufferGeometry()
      const points = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
      geo.setAttribute('position', points)
      const mat = new THREE.PointsMaterial({
        map: falloff,
        size,
        color,
        opacity,
        depthWrite: false,
        transparent: true,
        blending: THREE.AdditiveBlending,
      })
      const system = new THREE.Points(geo, mat)
      system.frustumCulled = false
      scene.add(system)
      return points
    }
    const dust = particles(137, 0.023, 0xffeca7, 0.76)
    const smoke = particles(39, 0.084, 0xffe6cb, 0.19)
    const starts = Array.from({ length: dust.count }, () => [rand() * 5.8 - 4.48, rand() * 3, rand() * 4.86 - 3.07])
    const beamMaterial = luminous(falloff, {
      transparent: true,
      opacity: 0.098,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    for (let i = 0; i < 4; i++) {
      const beam = decal(
        room,
        beamMaterial,
        0xffdc91,
        -2.65 + i * 0.502,
        1.37,
        -1.307 + i * 0.26,
        i % 2 ? 0.372 : 1.09,
        6.45,
      )
      beam.rotation.order = 'YXZ'
      beam.rotation.set(-1.078, 0.779, 0.034)
    }
    return (time) => {
      for (let i = 0; i < starts.length; i++) {
        const p = starts[i]
        dust.setXYZ(
          i,
          p[0] + 0.11 * Math.sin(i + time * 0.36),
          (p[1] + time * 0.052) % 3.16,
          p[2] + 0.076 * Math.cos(time * 0.58 + i * 2),
        )
      }
      dust.needsUpdate = true
      for (let i = 0; i < smoke.count; i++) {
        const f = (time * 0.33 + i / smoke.count) % 1
        const x = 3.185 + 0.09 * f + f * 0.105 * Math.sin(f * 10 - time * 2.4) + 0.038 * Math.cos(i * 5)
        const y = 1.495 + f * 0.747
        smoke.setXYZ(i, x, y, -2.716 - 0.048 * f * Math.sin(time - f * 16))
      }
      smoke.needsUpdate = true
    }
  }

  architecture()
  sofa()
  television()
  altar()
  teaTable()
  luckyLamp(-1.83, -2.15, 1.08)
  luckyLamp(1.83, -2.15, 1.08)
  luckyLamp(-3.868, 0.63, 0.82)
  luckyLamp(3.868, 0.63, 0.82)
  const chair = stool()
  const contact = group(scene)
  shadow(contact, 0, 0, 0, 0.82, 0.749)
  bake(contact)
  const { blades, rotor } = life()
  const drift = air()
  bake(room, true)
  bake(left, true)
  bake(right, true)
  return {
    items,
    chair,
    setCamera(camera) {
      left.visible = camera.position.x > -4.43
      right.visible = camera.position.x < 4.43
      blades.visible = left.visible
    },
    update(time) {
      for (const { instances, roots } of batches) {
        for (let i = 0; i < roots.length; i++) {
          roots[i].updateMatrix()
          instances.setMatrixAt(i, roots[i].matrix)
        }
        instances.instanceMatrix.needsUpdate = true
      }
      tv.update(time)
      drift(time)
      rotor.rotation.z = time * 5
      contact.position.set(chair.position.x, 0, chair.position.z)
      contact.visible = chair.position.y < 0.46
    },
  }
}
