import { paint, rng, tau } from './bank-geometry.js'

// Each window occupies a real storey, so mullions and floor slabs still
// line up when the facades have different heights and setbacks.
export function windows(office) {
  const random = rng(office ? 881 : 247)
  const lit = office ? ['#95c6e4', '#86adc7', '#ccd5e7', '#f7c483', '#f5e2b9']
    : ['#fec27d', '#fee6ac', '#dd956b', '#94cdea', '#f4b080']
  const dark = ['#11233c', '#1a2843', '#0d152d', '#233353', '#242843']
  return paint(1024, 1024, g => {
    for (let row = 0; row < 16; row++) {
      let light = null
      const y = row * 64
      for (let col = 0; col < 16; col++) {
        const x = col * 64
        if (!office || random() < .48 || !col) {
          light = random() < (office ? .28 : .35) ? lit[Math.floor(random() * lit.length)] : null
        }
        const pad = office ? 2 : 9, base = office ? 7 : 11
        const w = 64 - pad * 2, h = office ? 46 : 34
        const pane = light ?? dark[Math.floor(random() * dark.length)]
        g.fillStyle = office ? '#122038' : '#41435c'
        g.fillRect(x, y, 64, 64)
        g.fillStyle = '#070f22'
        g.fillRect(x + pad - 2, y + base - 2, w + 4, h + 4)
        g.fillStyle = pane
        g.fillRect(x + pad, y + base, w, h)
        if (light) {
          const glow = g.createLinearGradient(x, y, x, y + h)
          glow.addColorStop(0, '#20223890')
          glow.addColorStop(.39, '#ffffff00')
          glow.addColorStop(1, '#180924c8')
          g.fillStyle = glow
          g.fillRect(x + pad, y + base, w, h)
          g.fillStyle = '#ffffdb'
          g.fillRect(x + pad + 8, y + base + 6, w - 19, 2)
          g.fillStyle = '#080d27b5'
          for (let j = 0; j < 5; j++) {
            const height = 3 + 16 * random()
            g.fillRect(x + pad + random() * (w - 9), y + base + h - height, 6 + random() * 5, height)
          }
          if (random() > .53) {
            g.fillStyle = '#3825486f'
            for (let j = 0, n = 3 + random() * 7; j < n; j++) g.fillRect(x + pad, y + base + j * 3, w, 1)
          }
        }
        g.fillStyle = '#1f2842d9'
        g.fillRect(x + 31, y + base, 2, h)
        g.fillStyle = office ? '#425777' : '#646881'
        g.fillRect(x + 1, y, 64, 2)
        if (office) {
          g.fillStyle = '#3d6195'
          g.fillRect(x, y, 1, 64)
        } else if (random() < .7) {
          // Cantilevered air conditioning units and balcony grilles.
          g.fillStyle = '#212139'
          g.fillRect(x, y + 44, 64, 17)
          g.fillStyle = '#686485'
          for (let j = 0; j < 13; j++) g.fillRect(x + 1 + j * 5, y + 41, 1, 11)
          g.fillRect(x, y + 40, 64, 2)
          g.fillRect(x, y + 51, 64, 4)
          g.fillStyle = '#77728b'
          g.fillRect(x + 37, y + 42, 19, 13)
          g.fillStyle = '#373854'
          g.beginPath()
          g.arc(x + 45, y + 48, 5, 0, tau)
          g.fill()
        }
      }
    }
  }, true)
}

// One tile contains a fascia, storefront glazing and its projecting lantern
// sign. All three are placed on separate architectural surfaces in the scene.
const stores = [
  ['信義書店', 'XINYI BOOKS', '#136e80', '#fff8d6'],
  ['街角咖啡', 'COFFEE ROASTERS', '#ffb955', '#30162c'],
  ['光影劇院', 'CINEMA', '#ca224e', '#fff9ea'],
  ['午夜唱片', 'MIDNIGHT RECORDS', '#332479', '#66edff'],
  ['山海運動', 'SPORTS', '#1865b6', '#fbffff'],
  ['極光眼鏡', 'OPTICAL', '#edefe5', '#1d3762'],
  ['永春藥局', 'PHARMACY', '#0b916a', '#ffffff'],
  ['東區旅店', 'EAST HOTEL', '#531b67', '#ffe292'],
  ['手工水餃', 'DUMPLINGS', '#165754', '#ffe6a5'],
  ['老張牛肉麵', 'BEEF NOODLES', '#a32426', '#fff5c1'],
  ['鮮果冰舖', 'FRUIT ICE', '#185587', '#baf8f6'],
  ['珍珠奶茶', 'BUBBLE TEA', '#68265d', '#ffd0a9'],
  ['香酥雞排', 'FRIED CHICKEN', '#b63d11', '#fff590'],
  ['古早味豆花', 'DOUHUA', '#8b4032', '#fffce0'],
  ['炭烤串燒', 'GRILL', '#1e1933', '#ffb263'],
  ['金牌滷肉飯', 'BRAISED PORK RICE', '#e3a15a', '#691b18']
]

export const signColour = i => stores[i][2]

export function storeAtlas() {
  const rand = rng(74291)
  return paint(2048, 2048, g => {
    for (let i = 0; i < stores.length; i++) {
      const [name, english, bg, ink] = stores[i]
      g.save()
      g.translate(i % 4 * 512, (i >> 2) * 512)
      g.fillStyle = '#191727'
      g.fillRect(0, 0, 512, 512)
      g.fillStyle = bg
      g.fillRect(0, 0, 412, 106)
      g.fillRect(420, 0, 92, 482)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = g.strokeStyle = ink
      g.lineWidth = 2
      g.strokeRect(6, 5, 400, 96)
      g.strokeRect(425, 5, 82, 471)
      g.font = '900 62px system-ui'
      g.fillText(name.split('').join(' '), 206, 40, 377)
      g.font = 'bold 15px Arial'
      g.fillText(english.split('').join(' '), 206, 86, 368)
      g.font = '900 67px system-ui'
      for (let j = 0; j < name.length; j++) g.fillText(name[j], 466, 240 + (j - (name.length - 1) / 2) * 89, 74)
      const cool = i < 8 && i % 2 === 0
      const interior = g.createLinearGradient(0, 108, 0, 411)
      interior.addColorStop(0, cool ? '#70aeba' : '#fd9d4a')
      interior.addColorStop(.43, cool ? '#e9e7dd' : '#ffdb9b')
      interior.addColorStop(.67, cool ? '#455f8a' : '#905446')
      interior.addColorStop(1, '#1e1e3a')
      g.fillStyle = interior
      g.fillRect(0, 110, 412, 304)
      for (let j = 0; j < 5; j++) {
        const x = j * 85 + 36
        g.fillStyle = '#151329'
        g.fillRect(x, 108, 3, 36)
        g.fillStyle = '#fff8e4'
        g.fillRect(x - 27, 140, 61, 8)
      }
      for (let row = 0; row < 4; row++) {
        const y = 234 + row * 38
        for (let x = 5; x < 390; x += 16) {
          if (x > 132 && x < 275) continue
          g.fillStyle = ['#fde8b0', '#6b4544', '#926f53', '#ac5443', '#49495a'][Math.floor(rand() * 5)]
          g.fillRect(x, y, 15, -9 - rand() * 26)
        }
        g.fillStyle = '#302235'
        for (const x of [0, 275]) g.fillRect(x, y, 137, 6)
      }
      g.fillStyle = '#0d1730'
      for (const x of [0, 132, 200, 274, 404]) g.fillRect(x, 110, 7, 304)
      g.fillRect(0, 355, 412, 10)
      g.fillRect(0, 381, 412, 33)
      g.fillStyle = '#ffffff73'
      g.fillRect(8, 158, 398, 5)
      g.fillRect(184, 230, 4, 58)
      g.fillRect(221, 230, 4, 58)
      // Small painted vendor insignia, and corrugated shutters after hours.
      g.fillStyle = bg
      g.fillRect(0, 416, 96, 96)
      g.fillStyle = g.strokeStyle = ink
      g.lineWidth = 3
      g.beginPath()
      g.arc(48, 464, 40, 0, tau)
      g.stroke()
      g.font = '900 53px serif'
      g.fillText(name.at(-1), 48, 465)
      for (let y = 416; y < 512; y += 5) {
        g.fillStyle = '#24273c'
        g.fillRect(98, y, 314, 5)
        g.fillStyle = '#54526c'
        g.fillRect(98, y, 314, 1)
      }
      g.restore()
    }
  })
}

export function cityBlock() {
  const rand = rng(1541)
  return paint(1024, 1024, g => {
    g.fillStyle = '#16213a'
    g.fillRect(0, 0, 1024, 1024)
    // Four narrow commercial lots, a through street and service lanes.
    for (const x of [162, 578]) {
      g.fillStyle = '#282d42'
      g.fillRect(x, 71, 284, 882)
      g.fillStyle = '#494a5e'
      for (let y = 71; y <= 953; y += 14) g.fillRect(x, y, 284, 1)
      g.fillStyle = '#713641'
      g.fillRect(x, 71, 2, 882)
      g.fillRect(x + 282, 71, 2, 882)
      g.fillStyle = '#757584'
      for (let z = 126; z < 925; z += 36) {
        g.fillRect(x - 34, z, 2, 14)
        g.fillRect(x + 316, z, 2, 14)
      }
      for (let j = 0; j < 7; j++) {
        g.fillRect(x + 5 + j * 9, 7, 5, 53)
        g.fillRect(x + 5 + j * 9, 964, 5, 53)
      }
    }
    g.fillStyle = '#cc9657'
    for (const x of [0, 512, 1022]) g.fillRect(x, 82, 2, 860)
    for (let i = 0; i < 68000; i++) {
      g.fillStyle = rand() < .5 ? '#01051c33' : '#99adf71c'
      g.fillRect(rand() * 1024, rand() * 1024, 1 + rand() * 2, 1.7)
    }
  }, true)
}

export function aura() {
  return paint(128, 128, g => {
    const a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    a.addColorStop(0, '#ffffff')
    a.addColorStop(.2, '#ffffffa0')
    a.addColorStop(.6, '#ffffff32')
    a.addColorStop(1, '#ffffff00')
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  })
}
