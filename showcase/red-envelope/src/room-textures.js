// Original surface studies, ink landscape and the family's New Year's broadcast.
// All canvas maps are generated locally, including Chinese signs in the scenery.
import * as THREE from 'three'

const tau = 2 * Math.PI
const kai = '"BiauKai","Kaiti TC","STKaiti","DFKai-SB","Noto Serif TC",serif'
const hei = '"PingFang TC","Microsoft JhengHei",sans-serif'
export function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')
  draw(context, w, h)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function fill(c, color, x, y, w, h) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

function oval(c, color, x, y, a, b, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, a, b, angle, 0, tau)
  c.fillStyle = color
  c.fill()
}

function stroke(c, color, size, path) {
  c.beginPath()
  c.moveTo(path[0], path[1])
  for (let i = 2; i < path.length; i += 2) c.lineTo(path[i], path[i + 1])
  c.lineWidth = size
  c.strokeStyle = color
  c.stroke()
}

function text(c, words, x, y, size, color, ff = kai) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '900 ' + size + 'px ' + ff
  c.fillStyle = color
  c.fillText(words, x, y)
}

function noise(c, w, h, rand, amount) {
  const img = c.getImageData(0, 0, w, h)
  const data = img.data
  for (let i = 0; i < data.length; i += 4) {
    const d = rand() * amount - amount / 2
    data[i] += d
    data[i + 1] += d
    data[i + 2] += d
  }
  c.putImageData(img, 0, 0)
}

function tile(map, x = 1, y = 1) {
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.repeat.set(x, y)
  return map
}

function field(c, w, h, a, b, vertical = true) {
  const grad = c.createLinearGradient(0, 0, vertical ? 0 : w, vertical ? h : 0)
  grad.addColorStop(0, a)
  grad.addColorStop(1, b)
  fill(c, grad, 0, 0, w, h)
}

function peony(c, rand, x, y, size, red) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  for (let i = 0; i < 8; i++) {
    c.rotate(2.42)
    oval(c, i % 2 ? '#334d3b' : '#75904f', 1.05, 0, 0.84, 0.24, -0.35)
  }
  for (let i = 0; i < 45; i++) {
    const scale = 1 - i / 53
    const g = c.createRadialGradient(scale * 0.34, 0, 0, scale * 0.34, 0, scale * 0.65)
    g.addColorStop(0, red ? '#9c2138' : '#d6845a')
    g.addColorStop(0.76, red ? '#e96261' : '#f9d5a6')
    g.addColorStop(1, red ? '#ffe9be' : '#fff8de')
    c.rotate(2.5 + rand() * 0.1)
    oval(c, g, scale * 0.47, 0, scale * 0.55, scale * 0.45, rand() - 0.5)
  }
  c.restore()
}

export function surfaces(rand) {
  const terrazzo = tile(
    texture(1024, 1024, (c, w, h) => {
      fill(c, '#b5af9b', 0, 0, w, h)
      const chips = [
        '#c8c2af',
        '#eeebd9',
        '#cdc7b8',
        '#d4c1a0',
        '#e0dbc6',
        '#9e998b',
        '#888579',
        '#756553',
        '#46443f',
        '#b18366',
      ]
      for (let i = 0; i < 30000; i++) {
        const x = rand() * w,
          y = rand() * h,
          size = 1 + rand() ** 2 * 6
        c.beginPath()
        for (let j = 0; j < 6; j++) {
          const r = size * (0.4 + rand() * 0.6)
          c.lineTo(x + r * Math.sin(j * 1.047), y + r * Math.cos(j * 1.047))
        }
        c.closePath()
        c.fillStyle = chips[Math.floor(chips.length * rand() ** 1.6)]
        c.fill()
      }
      for (let i = 0; i < 4; i++) {
        const p = (i * w) / 4
        fill(c, '#7a7363', p, 0, 1.8, h)
        fill(c, '#7a7363', 0, p, w, 1.8)
        fill(c, '#f4eed8aa', p + 2, 0, 1, h)
        fill(c, '#f4eed8aa', 0, p + 2, w, 1)
      }
      noise(c, w, h, rand, 12)
    }),
    4,
    4,
  )
  const plaster = tile(
    texture(512, 512, (c, w, h) => {
      fill(c, '#f4ecda', 0, 0, w, h)
      for (let i = 0; i < 400; i++) {
        const x = rand() * w,
          y = rand() * h,
          size = rand() * 48 + 2
        const grad = c.createRadialGradient(x, y, 0, x, y, size)
        grad.addColorStop(0, '#5d401b0a')
        grad.addColorStop(1, '#7e684000')
        fill(c, grad, x - size, y - size, size * 2, size * 2)
      }
      noise(c, w, h, rand, 15)
    }),
    2,
    1,
  )
  const tiles = tile(
    texture(512, 512, (c, w, h) => {
      fill(c, '#8e806a', 0, 0, w, h)
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const x = i * 64,
            y = j * 64
          c.save()
          c.translate(x, y)
          field(c, 63, 63, '#e5e6cf', '#c6c8ac')
          fill(c, 'rgba(101,107,54,' + rand() * 0.125 + ')', 0, 0, 63, 63)
          stroke(c, '#ffffe6', 1, [0, 62, 0, 0, 62, 0])
          stroke(c, '#ab9b7f', 1, [0, 62, 62, 62, 62, 0])
          c.restore()
        }
      noise(c, w, h, rand, 6)
    }),
  )
  const wood = tile(
    texture(1024, 256, (c, w, h) => {
      field(c, w, h, '#5d2416', '#7e381c')
      for (let i = 0; i < 1600; i++) {
        const y = rand() * h,
          x = rand() * w,
          seed = rand() * 2
        const path = []
        for (let p = -32; p <= 32; p++) {
          const a = p * 10 + x
          path.push(
            a,
            y +
              3 * Math.sin(a * 0.015 + y * 0.047) +
              1.6 * Math.cos(a * 0.02 + y * 0.18 + seed) +
              1.7 * Math.sin(a * 0.007 + seed),
          )
        }
        stroke(c, rand() > 0.4 ? '#2104002a' : '#f2925125', rand() * 2, path)
      }
      noise(c, w, h, rand, 15)
    }),
  )
  const jacquard = tile(
    texture(512, 512, (c, w, h) => {
      fill(c, '#7a8871', 0, 0, w, h)
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          stroke(c, '#d9c694', 1, [
            i * 64,
            j * 64 + 32,
            i * 64 + 32,
            j * 64,
            (i + 1) * 64,
            j * 64 + 32,
            i * 64 + 32,
            j * 64 + 64,
            i * 64,
            j * 64 + 32,
          ])
          oval(c, '#a8b593', i * 64 + 32, j * 64 + 32, 4, 4)
        }
      for (let i = 0; i <= 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 128 + (j % 2) * 64,
            y = j * 128 + 64
          peony(c, rand, x, y, 32 + ((i + j) % 3) * 4, (i + j) % 2 === 0)
        }
      for (let i = 0; i < 512; i += 3) {
        fill(c, '#23110b24', i, 0, 1, h)
        fill(c, '#f8efe532', 0, i, w, 1)
      }
      noise(c, w, h, rand, 20)
    }),
  )
  const lamp = tile(
    texture(256, 512, (c, w, h) => {
      field(c, w, h, '#94070b', '#d50007')
      for (let i = 0; i < 32; i++) {
        const g = c.createLinearGradient(0, i * 16, 0, i * 16 + 16)
        g.addColorStop(0, '#ffe15c8a')
        g.addColorStop(0.2, '#ff600033')
        g.addColorStop(1, '#520004dd')
        fill(c, g, 0, i * 16, w, 16)
      }
      for (let i = 0; i < 8; i++) fill(c, '#ffb1159c', i * 32, 0, 1, h)
      noise(c, w, h, rand, 10)
    }),
  )
  return { terrazzo, plaster, tiles, wood, jacquard, lamp }
}

export function spring(words, shade = '#ffc247') {
  return texture(192, 192 * words.length, (c, w, h) => {
    field(c, w, h, '#ea2318', '#b00d0a', false)
    c.lineWidth = 3
    c.strokeStyle = '#efad33'
    c.strokeRect(7, 7, w - 14, h - 14)
    for (let i = 0; i < words.length; i++) {
      c.save()
      c.translate(w / 2, w * i + w / 2)
      for (let k = 0; k < 8; k++) {
        c.rotate(tau / 8)
        c.beginPath()
        c.ellipse(0, 56, 20, 27, 0, 0, tau)
        c.strokeStyle = '#ffd3544a'
        c.stroke()
      }
      if (words.length === 1) c.rotate(Math.PI / 4)
      text(c, words[i], 0, 5, words.length === 1 ? 136 : 153, shade)
      c.restore()
    }
  })
}

// A misty ink painting in a carved teak frame.
export function landscape(rand) {
  return texture(1280, 512, (c, w, h) => {
    field(c, w, h, '#d8ca9b', '#f3e4bb')
    oval(c, '#d44823', 854, 128, 64, 64)
    for (let i = 0; i < 4; i++) {
      let ridge = 0
      for (let x = 0; x < w; x++) {
        const u = x / w
        ridge = ridge * 0.94 + rand() * 6 - 3
        const y =
          109 +
          64 * i +
          45 * Math.sin(14 * u + i * 2) +
          42 * Math.cos(u * 34 - i) +
          12 * Math.sin(92 * u) +
          147 * Math.exp(-((u - 0.63) ** 2) * 32) +
          ridge
        const height = Math.min(391 - y, 225)
        if (height <= 0) continue
        const g = c.createLinearGradient(x, y, x, y + height)
        g.addColorStop(0, ['#8c916d', '#5a7663', '#305746', '#204538'][i])
        g.addColorStop(1, '#f9e7bc33')
        fill(c, g, x, y, 1.5, height)
        if (i > 0 && rand() < 0.14) {
          const size = rand() * (3 + i * 5)
          stroke(c, '#203932c6', 1.4, [x, y, x, y - size])
          for (let j = 0; j < 6; j++)
            oval(c, '#243e2fd6', x + rand() * 6 - 3, y - size * rand(), rand() * 5, rand() * 2)
        }
      }
    }
    for (let i = 0; i < 500; i++) {
      const x = rand() * w,
        y = 390 + rand() * 122
      stroke(c, '#38635455', 1, [x, y, x + rand() * 75, y])
    }
    for (let i = 0; i < 2; i++) {
      const x = 470 + i * 160,
        y = 457 - i * 26
      stroke(c, '#372b20', 5, [x - 49, y - 6, x - 34, y, x + 34, y, x + 49, y - 7])
      stroke(c, '#372b20', 2, [x, y, x, y - 76])
      c.beginPath()
      c.moveTo(x + 2, y - 75)
      c.quadraticCurveTo(x + 35, y - 69, x + 38, y - 16)
      c.lineTo(x + 2, y - 10)
      c.fillStyle = '#a73d24'
      c.fill()
    }
    for (let j = 0; j < 2; j++) {
      c.save()
      if (j) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      stroke(c, '#553321', 15, [-10, 480, 67, 412, 132, 385, 170, 326, 283, 299])
      for (let i = 0; i < 8; i++) {
        const x = 66 + i * 29,
          y = 440 - i * 18
        stroke(c, '#422516', 3, [x, y, x + 38, y - 70, x + 58, y - 75])
        peony(c, rand, x, y, 34 + rand() * 26, i % 3 !== 0)
      }
      c.restore()
    }
    Array.from('富貴平安').forEach((s, i) => text(c, s, 1170, 57 + 54 * i, 53, '#2e271c'))
    fill(c, '#b84019', 1097, 175, 32, 36)
    text(c, '春', 1113, 194, 27, '#faeacd')
    noise(c, w, h, rand, 23)
  })
}

export function calendar() {
  return texture(384, 552, (c, w, h) => {
    fill(c, '#f6eecb', 0, 0, w, h)
    fill(c, '#d9351a', 0, 0, w, 92)
    text(c, '農 民 曆', 192, 53, 56, '#fff1a4')
    text(c, '農曆正月', 192, 136, 56, '#271508')
    text(c, '初二', 192, 284, 174, '#ce2a0f')
    fill(c, '#cd2c1a', 8, 393, 368, 4)
    text(c, '宜　回娘家', 192, 436, 47, '#d83319')
    text(c, '忌　收紅包', 192, 503, 47, '#22251c')
  })
}

export function temple(rand) {
  return texture(512, 640, (c, w, h) => {
    field(c, w, h, '#3a0607', '#ac3517')
    for (let j = 0; j < 60; j++) {
      c.save()
      c.translate(256, 290)
      c.rotate((tau * j) / 60)
      stroke(c, '#ed9d3244', 6, [0, 90, 0, 456])
      c.restore()
    }
    for (let j = 0; j < 3; j++) {
      const y = 550 - j * 173,
        x = 256,
        a = 206 - j * 37
      fill(c, '#df9942', x - a * 0.72, y - 107, a * 1.44, 147)
      for (let k = -2; k <= 2; k++) {
        fill(c, '#831417', x + k * a * 0.26 - 13, y - 91, 26, 125)
        fill(c, '#52100c', x + k * a * 0.26 - 17, y - 99, 34, 13)
      }
      for (let k = 0; k < 100; k++) {
        const u = (k - 50) / 50
        stroke(c, k % 2 ? '#c57520' : '#ffcf62', 4, [
          x + a * u * 0.42,
          y - 170,
          x + a * u * 0.63,
          y - 123,
          x + a * u,
          y - 58 - u ** 8 * 57,
        ])
      }
      stroke(c, '#f6c960', 7, [x - a, y - 118, x - a * 0.85, y - 60, x + a * 0.85, y - 60, x + a, y - 118])
      fill(c, '#a12c19', x - 54, y - 80, 108, 44)
      text(c, ['平安', '闔家', '賜福'][j], x, y - 57, 35, '#ffda7f')
    }
    noise(c, w, h, rand, 11)
  })
}

// Distant town rooflines. Near trees and window ironwork are separate meshes.
export function neighborhood(rand) {
  return texture(1024, 768, (c, w, h) => {
    field(c, w, h, '#b0dfee', '#fff1d1')
    for (let i = 0; i < 70; i++) oval(c, '#fffaf337', rand() * w, rand() * 320, rand() * 230, rand() * 29)
    for (let i = 0; i < 3; i++) {
      const distance = ['#cfdbcf', '#adc4ae', '#8fa18c'][i]
      for (let x = 0; x < w; x++) {
        const y = 260 + i * 54 + 33 * Math.cos(x * 0.012 + i) + 11 * Math.cos(x * 0.042) + rand() * 12
        fill(c, distance, x, y, 2, h - y)
      }
    }
    for (let i = 0; i < 12; i++) {
      const x = i * 95 - 55,
        y = 305 + rand() * 159
      const ww = 120 + rand() * 120
      fill(c, i % 2 ? '#e8dbbd' : '#d8ded5', x, y, ww, h - y)
      fill(c, '#a2ad9c', x - 3, y - 10, ww + 6, 12)
      fill(c, '#9faeab', x + 22, y - 77, 48, 64)
      oval(c, '#e1e8df', x + 46, y - 77, 24, 8)
      fill(c, '#f0ebd664', x + 27, y - 72, 11, 56)
      for (let j = 0; j < 6; j++) {
        const yy = y + 26 + j * 74
        fill(c, '#788887', x + 11, yy, ww - 22, 46)
        for (let k = 21; k < ww - 11; k += 16) fill(c, '#d9e3d5', x + k, yy, 4, 46)
        fill(c, '#f6f0d9', x + 8, yy + 47, ww - 16, 6)
        fill(c, '#b1a991', x + 11, yy + 53, ww - 22, 4)
      }
    }
    for (let k = 0; k < 3; k++) {
      c.beginPath()
      c.moveTo(0, 168 + k * 32)
      c.quadraticCurveTo(489, 379 + k * 25, w, 120 + k * 12)
      c.strokeStyle = '#69595480'
      c.lineWidth = 2
      c.stroke()
    }
    for (let i = 0; i < 2750; i++) {
      const x = rand() * w,
        y = h - rand() * (128 + 160 * Math.cos(x * 0.006) ** 2)
      oval(c, ['#95af56', '#ccd778', '#788f52', '#a1b976'][i % 4], x, y, rand() * 22, rand() * 13, rand() * 3)
    }
  })
}

export function broadcast() {
  let frame = -1
  function paint(c, w, h, time) {
    field(c, w, h, '#441651', '#f12724')
    for (let j = 0; j < 4; j++) {
      c.save()
      c.translate(32 + 144 * j, 105 + (j % 2) * 64)
      for (let i = 0; i < 18; i++) {
        c.rotate(tau / 18)
        const t = (time + 0.35 * j) % 1
        stroke(c, '#fff37a', 3, [0, t * 100, 0, t * 117])
      }
      c.restore()
    }
    fill(c, '#a11b25', 0, 0, w, 53)
    text(c, '超級發財夜', 256, 31, 40, '#ffe19b', hei)
    for (let j = 0; j < 2; j++) {
      c.save()
      c.translate(158 + j * 187, 205 + 4 * Math.sin(6 * time + j))
      oval(c, j ? '#e21928' : '#252949', 0, 138, 94, 104)
      oval(c, '#25122f', 0, -19, 70, 77)
      oval(c, '#ffcd9f', 0, 0, 58, 59)
      oval(c, '#27132b', -14, -46, 52, 23, -0.24)
      for (const k of [-1, 1]) {
        stroke(c, '#2b0b10', 5, [19 * k - 8, -1, 19 * k, -6, 19 * k + 8, -1])
        oval(c, '#ec8464', 36 * k, 12, 12, 6)
      }
      oval(c, '#a5262b', 0, 25, 19, 6 + 6 * Math.sin(time * 13 + j * 2))
      stroke(c, '#090613', 13, [-44, 81, -21, 43])
      oval(c, '#46414a', -20, 39, 14, 15)
      c.restore()
    }
    fill(c, '#ffdf45', 0, 326, w, 58)
    text(c, time % 6 < 3 ? '恭 喜 發 財' : '紅 包 拿 來', 256, 355, 39, '#ad140a', hei)
  }
  const map = texture(512, 384, (c, w, h) => paint(c, w, h, 0))
  map.generateMipmaps = false
  map.minFilter = THREE.LinearFilter
  return {
    map,
    update(time) {
      const f = Math.floor(time * 6)
      if (f === frame) return
      frame = f
      paint(map.image.getContext('2d'), 512, 384, time)
      map.needsUpdate = true
    },
  }
}
