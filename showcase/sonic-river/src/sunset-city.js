import * as T from 'three'
import { paint, rng, Surface, vec } from './bank-geometry.js'
import { architectureMaterials, gateway, grandHotel, palace, station } from './sunset-city-architecture.js'
import { asphalt, metro, shoppingStreet, skyline } from './sunset-city-centre.js'
import { storeAtlas } from './night-city-atlas.js'
import { gardens, museumPond, plazaDetails, terraces } from './sunset-city-gardens.js'

const districts = [[-350, 1250], [3400, 4600], [5320, 7200], [7200, 8320]]
const smooth = T.MathUtils.smoothstep

function paving() {
  const random = rng(9445)
  return paint(512, 512, g => {
    g.fillStyle = '#877868'
    g.fillRect(0, 0, 512, 512)
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 8; row++) {
        g.fillStyle = col === 0 || row === 0 ? '#92897c'
          : ['#c2b29c', '#cfbfac', '#cbbba6', '#bfae98'][Math.floor(random() * 4)]
        g.fillRect(col * 64, row * 64, 63, 63)
      }
    }
    for (let j = 0; j < 13000; j++) {
      g.fillStyle = random() < .5 ? '#412a191c' : '#fff3e029'
      g.fillRect(random() * 512, random() * 512, 1.8, 1.8)
    }
  }, true)
}

function terrain(x, s) {
  if (s > 3400 && s < 4600) {
    const dx = Math.max(0, Math.abs(x - 50) - 70), dz = Math.max(0, Math.abs(s - 4020) - 54)
    const knoll = 24 * (1 - smooth(Math.hypot(dx, dz), 0, 94))
    const ridge = smooth(s, 3500, 3900) * (1 - smooth(s, 4180, 4550))
    return knoll + ridge * smooth(Math.abs(x), 175, 410) * (83 + 19 * Math.sin(s * .025) + 9 * Math.cos(x * .041))
  }
  if (s > 7200) {
    const ridge = smooth(s, 7200, 7480) * (1 - smooth(s, 8080, 8320))
    return ridge * (smooth(Math.abs(x), 189, 405) + smooth(s, 7960, 8290) * (1 - smooth(x, -230, -50)))
      * (84 + 15 * Math.sin(x * .019 + s * .021) + 9 * Math.cos(x * .051))
  }
  return 0
}

function ground(group, begin, end, plaza, grass, street, canopy) {
  const town = begin < 0 || begin === 5320
  const land = new Surface(), tiles = new Surface(), roads = new Surface(), forest = new Surface()
  const cols = [-920, -660, -530, -435, -365, -302, -250, -214, -190]
  for (let i = -178; i <= 178; i += 8) cols.push(i)
  cols.push(190, 214, 250, 302, 365, 435, 530, 660, 920)
  const n = Math.ceil((end - begin) / (town ? 48 : 8))
  const cover = (x, s) => {
    if (town) return true
    if (begin === 3400) return Math.abs(x) < 32 && s < 3800 || Math.abs(x) < 27 && s > 4210
    return Math.abs(x) < 88 && s < 7650 || x > -172 && x < 135 && s < 7940
  }
  for (let j = 0; j < n; j++) {
    const s = begin + (end - begin) * j / n, t = begin + (end - begin) * (j + 1) / n
    for (let i = 1; i < cols.length; i++) {
      const x = cols[i - 1], u = cols[i]
      if (s >= 7536 && s < 7592 && x >= -90 && x < 86) continue
      const pt = (a, b) => vec(a, terrain(a, b), -b)
      const stone = cover(x, s), roadway = town && s > 270
      const hill = !stone && (Math.abs(x) > 180 || s > 7970 && x < -90)
      const layer = roadway ? roads : stone ? tiles : hill ? forest : land
      const span = roadway ? 94 : stone ? 12 : 36
      layer.quad(pt(x, s), pt(u, s), pt(u, t), pt(x, t), stone ? 0xfff6ee : 0xc1cf96, (u - x) / span, (t - s) / span)
      for (let k = layer.uvs.length - 8; k < layer.uvs.length; k += 2) {
        layer.uvs[k] += x / span
        layer.uvs[k + 1] += s / span
      }
    }
  }
  for (const [layer, mat] of [[land, grass], [tiles, plaza], [roads, street], [forest, canopy]]) {
    if (!layer.faces.length) continue
    const mesh = new T.Mesh(layer.geometry(), mat)
    mesh.receiveShadow = true
    group.add(mesh)
  }
}

export function createSunsetCity(scene, course) {
  const loader = new T.TextureLoader()
  const load = name => {
    const map = loader.load(import.meta.env.BASE_URL + 'bank/' + name)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  const materials = architectureMaterials()
  const pavingMap = paving()
  const plaza = new T.MeshStandardMaterial({ map: pavingMap, vertexColors: true, roughness: .75 })
  const grass = new T.MeshStandardMaterial({ map: load('grass.webp'), vertexColors: true, roughness: .93 })
  const canopy = new T.MeshLambertMaterial({ map: load('skyline-canopy.jpg'), color: 0xc1d18c })
  const street = new T.MeshStandardMaterial({ map: asphalt(), roughness: .86 })
  const groups = []
  function place(mesh, a, b, x, y, s) {
    if (s !== undefined) mesh.position.set(x, y, -s)
    scene.add(mesh)
    groups.push({ mesh, a, b })
  }
  place(station(materials), -300, 610)
  place(grandHotel(materials), 3020, 4490, 50, 24, 4020)
  place(gateway(materials, false), 3040, 3870, 0, 0, 3620)
  place(palace(materials), 6840, 8300, -70, 0, 7880)
  place(gateway(materials, true), 6780, 7720, 0, 0, 7460)
  for (const [begin, end] of districts) {
    const district = new T.Group()
    ground(district, begin, end, plaza, grass, street, canopy)
    place(district, begin - 1070, end + 620)
  }
  skyline(place, materials, course)
  shoppingStreet(place, materials, storeAtlas())
  gardens(place, materials, load, course, terrain, districts)
  terraces(place, materials, terrain)
  museumPond(place, materials)
  plazaDetails(place, materials)
  const train = metro(place, materials)
  return (pose, race) => {
    const s = -pose.p.z
    train(race.time)
    for (const { mesh, a, b } of groups) mesh.visible = s > a && s < b
  }
}
