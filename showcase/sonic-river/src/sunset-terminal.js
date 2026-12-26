import * as T from 'three'
import { Surface, paint, rng, tau, vec } from './bank-geometry.js'
import { amber, assemble, band, cyan, polar } from './sunset-injector.js'
import { festivities } from './sunset-celebration.js'

const enamel = 0xf0f1f3, silver = 0x9aafce, gunmetal = 0x415377, navy = 0x14213c
const brass = 0xe59939, ceramic = 0x337ac0
const pearl = new T.Color(2.5, 2.9, 3.5), ice = new T.Color(.18, .94, 1.68)
const sides = [-1, 1]

// All measurements are in the finish frame. Positive Z points back to the
// chicane, negative Z is the coast-down lane inside the terminal.
const throat = 222, hallEnd = 192, bayLength = 24

function sign(width, height, draw) {
  const map = paint(1536, 288, (g, w, h) => {
    const gradient = g.createLinearGradient(0, 0, 0, h)
    gradient.addColorStop(0, '#172d4e')
    gradient.addColorStop(1, '#040f26')
    g.fillStyle = gradient
    g.fillRect(0, 0, w, h)
    g.textAlign = 'center'
    draw(g, w, h)
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }))
}

// Two concentric inhabited rings, a sunlit docking collar and a recessed
// airlock. Only the outer ring turns. The four docking arms are fixed.
function port(materials) {
  const hull = new Surface(), lamps = new Surface()
  const wheel = new Surface(), windows = new Surface()
  const sector = tau / 32
  band(wheel, 153, 24, 163, 39, gunmetal, 0, tau, 128)
  for (const radius of [152, 136, 131]) band(windows, radius, .7, 164, 1.5, ice, 0, tau, 128)
  for (let i = 0; i < 32; i++) {
    const a = sector * i
    band(wheel, 155, 11, 168, 36, i % 4 ? enamel : brass, a, sector * .94, 4)
    band(wheel, 147, 6, 169, 7, navy, a + .008, sector * .84, 4)
    band(wheel, 135, 7.6, 166, 44, silver, a + .01, sector * .88, 4)
    for (let j = 0; j < 7; j++) {
      band(windows, 145, 1.8, 169.3, .5, (j+i)%4 ? ice : pearl, a + .019 + j * .021, .014, 1)
    }
    if (i % 4) continue
    for (const side of sides) {
      wheel.tube([polar(a + side*.055, 132, 141), polar(a + side*.013, 84, 134)], [4, 6], silver, 8)
      windows.tube([polar(a + side*.055, 132, 145), polar(a + side*.013, 84, 140)], .68, ice)
    }
    wheel.tube([polar(a, 144, 138), polar(a, 172, 143)], [8, 3.5], enamel, 8)
    windows.tube([polar(a, 171, 143), polar(a, 173, 143)], 3.62, amber)
  }
  band(hull, 89, 24, 173, 87, gunmetal)
  band(hull, 85, 11, 177, 15, navy)
  band(lamps, 87, 1.2, 175, 3, cyan)
  for (const side of sides) {
    hull.block(side*183, 0, 109, 237, 8, 11, silver)
    for (const y of [-6, 6]) {
      hull.tube([vec(side*68, y, 116), vec(side*302, y, 116)], 1.6, enamel)
      for (let i = 0; i < 10; i++) {
        const x = side * (69 + i*23)
        hull.tube([vec(x,y,116), vec(x + side*23,-y,116)], .9, gunmetal)
      }
    }
  }
  band(hull, 68, 52, 192, 15, navy)
  band(hull, 62, 4, 195, 4, silver)
  band(hull, 34, 17, 212, 22, gunmetal)
  band(hull, 28, 12, throat, 14, navy)
  band(hull, 17.5, 2.5, throat + .1, 45.2, enamel)
  for (let i = 0; i < 32; i++) {
    const a = i*sector
    const tile = (r, w, z, depth, tint, target = hull, span = .95) =>
      band(target, r, w, z, depth, tint, a - span*sector/2, sector*span, 4)
    tile(89, 9, 181, 10, i%4 ? silver : brass)
    tile(79, 3, 178, 3, i%2 ? ice : pearl, lamps, .68)
    tile(66, 8, 201, 15, i%4 ? enamel : ceramic)
    tile(56, 19, 198, 7, i%2 ? 0x8392ac : 0xaabfdb)
    tile(54, 3, 199, 3, gunmetal)
    tile(48, 5, 199, 2, navy, hull, .78)
    tile(46.5, 1, 199.5, 1, ice, lamps, .6)
    if (i%4 === 0) {
      hull.tube([polar(a, 81, 169), polar(a, 56, 201), polar(a, 30, 209)], [4.5, 4, 2.8], enamel, 8)
      lamps.tube([polar(a, 56, 205), polar(a, 32, 212)], .65, amber)
    }
    tile(37, 6, 214, 22, i%4 ? silver : brass)
    tile(29, 7, 224, 14, i%8 ? enamel : brass)
    tile(27.8, 4.6, 224.4, .7, gunmetal, hull, .63)
    tile(26.5, 1.8, 224.6, .4, i%4 ? ice : amber, lamps, .42)
    tile(21, 3, 222.6, 1, i%4 ? silver : brass)
    tile(16, 1.4, 224, 2.5, i%4 ? cyan : pearl, lamps, .88)
  }
  for (const z of [219, 209, 199, 189, 179]) {
    band(hull, 15.2, 1.4, z, 2, gunmetal)
    band(lamps, 13.86, .34, z+.06, 2.12, z === 179 ? amber : ice)
  }
  for (let i = 0; i < 16; i++) {
    const a = tau * (i+.5)/16
    hull.tube([polar(a, 14.6, 222), polar(a, 14.6, 177)], .78, navy, 8)
    lamps.tube([polar(a, 13.8, 222), polar(a, 13.8, 177)], .15, i%2 ? amber : pearl)
  }
  // Raised bilingual lettering and luminous edge caps.
  hull.block(0, 23, 224, 56, 10, 6, navy)
  for (const side of sides) {
    hull.block(0, 23 + side*5, 224, 56, .64, 6.6, silver)
    lamps.block(0, 23 + side*4.78, 227.4, 54, .2, .3, ice)
    hull.block(side*28.3, 23, 224, 2.8, 9, 5, brass)
    lamps.block(side*28.3, 23, 226.6, .64, 7.5, .48, amber)
  }
  const plaque = sign(54, 9.25, (g, w) => {
    g.fillStyle = '#ffb550'
    g.font = 'italic 1000 218px Arial'
    g.fillText('03', 185, 220)
    g.fillRect(360, 44, 6, 200)
    g.fillStyle = '#fff'
    g.font = '900 125px system-ui'
    g.fillText('福爾摩沙太空站', 933, 152)
    g.fillStyle = '#89eaff'
    g.font = 'bold 52px Arial'
    g.letterSpacing = '11px'
    g.fillText('FORMOSA ORBITAL STATION', 939, 233, w-485)
  })
  plaque.position.set(0, 23, 227.1)
  const dock = assemble(hull, lamps, materials), halo = assemble(wheel, windows, materials)
  dock.add(plaque, halo)
  dock.position.y = 4
  return { dock, halo }
}

// Layered rooms behind the glass give the galleries a human scale without
// a draw call for every window. One sheet is shared by all three levels.
function gallery() {
  const map = paint(1024, 256, g => {
    const rand = rng(236)
    for (let i = 0; i < 16; i++) {
      const x = i*64, warm = i%7 < 2
      const gradient = g.createLinearGradient(0, 0, 0, 256)
      gradient.addColorStop(0, warm ? '#ffdd97' : '#9fcdf6')
      gradient.addColorStop(.13, warm ? '#9d715d' : '#416891')
      gradient.addColorStop(.7, '#12213b')
      gradient.addColorStop(1, '#070e22')
      g.fillStyle = gradient
      g.fillRect(x, 0, 64, 256)
      g.fillStyle = warm ? '#ffe3c2' : '#d9f4ff'
      g.fillRect(x+3, 12, 56, 6)
      for (let j = 0; j < 8; j++) {
        g.fillStyle = rand() < .4 ? '#1b2d4b' : '#0e182c'
        g.fillRect(x + j*8, 70 + 85*rand(), 10, 112)
        g.fillStyle = rand() < .28 ? '#ffa257' : '#7edcff'
        g.fillRect(x + j*8, 115 + 56*rand(), 5, 4)
      }
      g.fillStyle = '#d7efff'
      g.fillRect(x, 201, 60, 6)
      g.fillStyle = '#0f2038'
      g.fillRect(x, 0, 6, 256)
      if (i%4 === 0) g.fillRect(x, 0, 12, 256)
    }
  }, true)
  const glass = new Surface()
  for (const side of sides) {
    for (const [width, h] of [[47.8, 3], [44.8, 13], [40.8, 23]]) {
      const x = side*width
      glass.quad(vec(x,h,-12), vec(x,h,12), vec(x,h+6,12), vec(x,h+6,-12), pearl)
    }
  }
  return new T.Mesh(glass.geometry(), new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true }))
}

// A sun, an orbital path and a mountain ridge on pleated race pennants.
// The device is reversible so it also reads during the victory orbit.
function pennants() {
  const map = paint(256, 640, g => {
    const dye = g.createLinearGradient(0, 0, 0, 640)
    dye.addColorStop(0, '#0f1e42')
    dye.addColorStop(1, '#1354a4')
    g.fillStyle = dye
    g.fillRect(0,0,256,640)
    g.fillStyle = '#ffb032'
    for (const x of [7,243]) g.fillRect(x,0,6,640)
    g.beginPath()
    g.arc(128,194,63,0,tau)
    g.fill()
    g.strokeStyle = '#f6fbff'
    g.lineWidth = 7
    g.beginPath()
    g.ellipse(128,194,101,29,-.51,0,tau)
    g.stroke()
    g.fillStyle = '#f6fbff'
    g.beginPath()
    g.moveTo(18,400)
    for (const [x,y] of [[70,332],[90,353],[151,274],[234,400],[151,343],[99,392],[72,369]]) g.lineTo(x,y)
    g.fill()
    for (let i=0; i<3; i++) {
      const y = 428+i*64
      g.fillStyle = i === 2 ? '#ffbc46' : '#fff'
      g.beginPath()
      g.moveTo(0,y)
      g.lineTo(128,y+27)
      g.lineTo(256,y)
      g.lineTo(256,y+39)
      g.lineTo(128,y+66)
      g.lineTo(0,y+39)
      g.fill()
    }
  })
  const cloth = new T.PlaneGeometry(7.8, 19, 32, 8)
  const p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), drop = .5 - p.getY(i)/19
    p.setY(i, p.getY(i) + drop*Math.abs(x)*.44)
    p.setZ(i, .32*Math.sin(2.8*x - drop*.45) + drop*drop*.68)
  }
  cloth.computeVertexNormals()
  const banners = new T.InstancedMesh(cloth, new T.MeshStandardMaterial({
    map, side: T.DoubleSide, emissiveMap: map, emissive: 0xaaaaaa, roughness: .75
  }), 12)
  let index = 0
  for (const side of sides) {
    for (const z of [-144,-96,-48,48,96,144]) {
      banners.setMatrixAt(index++, new T.Matrix4().makeTranslation(22*side, 26.5, z))
    }
  }
  return banners
}

function concourse(materials) {
  const beams = new Surface(), lights = new Surface()
  // Faceted pressure shell, recessed glazed skylights and the arched ribs
  // of a 112 m clear span. Keep a glimpse of stars between the spines.
  const step = Math.PI/24
  for (let i = 0; i < 24; i++) {
    const a = i*step, b = a+step, sky = i >= 8 && i < 16 && i%3 !== 0
    const strip = (surface, radius, start, end, tint) =>
      surface.quad(polar(start,radius,-12), polar(end,radius,-12), polar(end,radius,12), polar(start,radius,12), tint)
    if (!sky) {
      strip(beams, 56, a, b, i%3 ? gunmetal : navy)
      strip(beams, 55.8, a+.007, b-.007, i%3 ? 0x263654 : 0x384464)
    }
    beams.tube([polar(a,55,-12), polar(a,55,12)], .8, silver)
    if (i%2 === 0) strip(lights, 54, a-.003, a+.003, ice)
    beams.tube([polar(a,54,-12), polar(b,49,-12)], .42, silver)
    beams.tube([polar(a,49,-12), polar(b,54,-12)], .42, silver)
    if (i%2) {
      beams.tube([polar(a,54,-12), polar(b,54,12)], .46, gunmetal)
      beams.tube([polar(a,54,12), polar(b,54,-12)], .46, gunmetal)
    }
  }
  const arch = (surface, radius, w, z, depth, color) => band(surface, radius, w, z, depth, color, 0, Math.PI, 32)
  arch(beams, 56.2, 2, -10.6, 2.8, silver)
  arch(beams, 50, 2, -10.5, 3, enamel)
  arch(lights, 48.1, .23, -11.2, 1.6, ice)
  arch(lights, 49.5, .25, -10.45, .2, ice)
  // Cantilevered spectator galleries and illuminated berths for the shuttles.
  for (const side of sides) {
    const box = (x, y, z, w, h, d, tint, target = beams) => target.block(side*x, y, z, w, h, d, tint)
    const rod = (a, b, radius, tint, target = beams) => target.tube(
      [vec(side*a[0], a[1], a[2]), vec(side*b[0], b[1], b[2])], radius, tint, 8)
    for (const [x, y] of [[48, 3], [45, 13], [41, 23]]) {
      box(x+1, y+3, 0, 2, 10, 24, navy)
      box(x-1, y-2, 0, 7, 3.8, 24, gunmetal)
      box(x-4, y-1.25, 0, 1.5, 1.6, 23.8, silver)
      box(x-4.8, y-.82, 0, .14, .32, 23.6, ice, lights)
      box(x-4.86, y-1.7, 0, .15, .11, 21, pearl, lights)
      box(x-3, y-3.65, 0, .49, .53, 16.4, amber, lights)
      for (const z of [-9, -3, 3, 9]) box(x-.43, y+2.9, z, 1, 6.4, .35, silver)
      rod([x-4, y-2, -12], [x-7, y+7, -12], 1.14, enamel)
      rod([x-5.1, y-2, -12], [x-8.1, y+7, -12], .24, ice, lights)
    }
    rod([43, -2, -12], [38, 21, -12], 1.45, gunmetal)
    rod([38, 18, -12], [27.9, 39.9, -12], 1.13, silver)
    rod([36.4, 18, -12], [26.4, 39.9, -12], .28, ice, lights)
    box(27,-3.82,0,54,1.4,24,navy)
    for (let i = 0; i < 6; i++) {
      box(8+i*7, -2.87, 0, 6.9, .5, 23.76, i%2 ? gunmetal : 0x546e91)
    }
    box(33, -.47, 0, 29, 4.2, 23.94, gunmetal)
    box(31, 1.66, 0, 25.3, .22, 23.94, silver)
    box(18.5, .91, 0, .35, .35, 23.45, amber, lights)
    box(18.5, .08, 0, .42, .75, 24, navy)
    box(19.4, 1.8, 0, .28, .1, 21, pearl, lights)
    // Running strips below the race barrier stay clear of the orbiting camera.
    box(7.25, -1.39, 0, 4.5, 2.7, 23.93, gunmetal)
    box(8.22, .02, 0, 2.4, .28, 23.87, silver)
    box(6.86, -.3, 0, .44, .95, 23.97, navy)
    box(7.22, .19, 0, .35, .09, 22, ice, lights)
    box(9, .2, 0, .2, .13, 22, pearl, lights)
    for (let j = 0; j < 6; j++) {
      const z = j*4-10
      box(8, .19, z, .78, .18, 2.78, navy)
      box(8, .29, z, .48, .04, 1.93, j%2 ? ice : amber, lights)
      box(16, -2.55, z, .75, .18, 2.93, ice, lights)
    }
    box(9, .72, -12, 1.8, 2.11, 1.85, navy)
    box(9, 1.09, -12, 1.88, .42, 1.93, amber, lights)
    box(9, 1.86, -12, 1.5, .18, 1.42, silver)
  }
  const bay = assemble(beams, lights, materials)
  bay.add(gallery())
  const hall = new T.Group()
  hall.add(pennants())
  const count = 2*hallEnd / bayLength
  for (const part of bay.children) {
    const mesh = new T.InstancedMesh(part.geometry, part.material, count)
    for (let i = 0; i < count; i++) {
      mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(0, 0, (i+.5)*bayLength - hallEnd))
    }
    hall.add(mesh)
  }
  return hall
}

// The observation window faces the Moon. The lower sill encloses the end
// of the moving road bed; the sky remains visible through the upper glass.
function observatory(materials) {
  const end = new Surface(), rim = new Surface()
  band(end, 63, 28, -192, 9, gunmetal)
  band(end, 54, 11, -190, 3, silver)
  band(end, 43, 8.2, -187, 7, navy)
  band(rim, 36.3, .55, -186.8, 6, cyan)
  band(rim, 51, .53, -189.8, 1.2, amber)
  for (let i = 0; i < 32; i++) {
    const a = i*tau/32
    band(end, 47.8, 8.3, -185, 6, i%4 ? silver : brass, a, .179, 4)
    band(rim, 41.3, .78, -184.9, .5, pearl, a+.015, .149, 4)
    if (i%4 === 0) end.tube([polar(a,35,-189), polar(a,28,-190)], [.71, .31], silver)
  }
  band(end, 28.5, .52, -189, 2, silver)
  end.block(0,-2,-185,105,11,15, navy)
  end.block(0,1,-177,95,4.1,3,silver)
  rim.block(0,3.2,-175,87,.34,1,amber)
  return assemble(end, rim, materials)
}

function gantry(materials) {
  const frame = new Surface(), lamps = new Surface()
  frame.block(0, 11.42, 0, 32, 5.77, 2.55, navy)
  for (const side of sides) {
    const support = (x, y, z) => vec(x*side, y, z)
    for (const z of [-144,-96,-48,48,96,144]) {
      frame.tube([support(17.5,36,z),support(29.8,36,z)],.24,brass)
      for (const x of [18.4,25.6]) {
        frame.tube([support(x,36,z),support(x,Math.sqrt(49*49-x*x),z)],.13,silver)
      }
      lamps.tube([support(18,36.3,z),support(26,36.3,z)],.14,amber)
    }
    frame.block(0, 11.42 + side*2.92, 0, 31, .34, 3, enamel)
    lamps.block(0, 11.42 + side*3.11, 0, 30.95, .18, 3, amber)
    frame.block(side*13.85, 2.1, 0, 4.85, 10, 6.1, gunmetal)
    frame.block(side*13.85, 4.8, 0, 5.32, 1.1, 6.49, brass)
    lamps.block(side*13.85, 5.77, 0, 5.12, .35, 6.31, pearl)
    for (const face of sides) {
      const z = face*2.12
      frame.tube([support(10.54,-2,z), support(10.54,6.2,z), support(13.18,9.6,z),
        support(15.25,9.6,z), support(18.62,16.7,z)], 1.05, enamel, 8)
      lamps.tube([support(9.51,-1,z), support(9.51,6.54,z), support(12.25,10.22,z)], .22, amber, 8)
      frame.tube([support(15,5,z), support(22.57,16.7,z)], .79, gunmetal, 8)
      lamps.tube([support(15,5,z+face*.8), support(22.57,16.7,z+face*.8)], .24, cyan)
      for (let i = 0; i < 6; i++) {
        const x = 16+i*.95
        frame.tube([support(x-1,7+i*1.51,z), support(x+1.7,7+i*1.51,z)], .21, brass)
      }
    }
    frame.tube([support(16,13,0), support(31.6,36,0)], 1, silver)
    lamps.tube([support(15,13,0), support(30.6,36,0)], .31, ice)
    for (let i = 0; i < 7; i++) {
      frame.block(side*(2.2+i*1.7), 14.96, 0, 1.52, .65, 1.8, gunmetal)
      lamps.block(side*(2.2+i*1.7), 15, 0, 1, .39, 2, pearl)
    }
  }
  const flag = sign(26, 5.26, (g, w, h) => {
    for (let i = 0; i < 64; i++) {
      if ((i+(i>>3))%2) continue
      g.fillStyle = '#ffbe51'
      g.fillRect(i%8*36, (i>>3)*36, 36, 36)
      g.fillRect(w-36-i%8*36, (i>>3)*36, 36, 36)
    }
    g.font = 'italic 1000 191px Arial'
    g.fillStyle = '#fff'
    g.fillText('FINISH', w/2-13, 175, 750)
    g.fillStyle = '#ffcd79'
    g.font = '900 67px system-ui'
    g.fillText('終   點', w/2, h-32)
    for (const x of [390, 900]) g.fillRect(x, 230, 246, 5)
  })
  const finish = assemble(frame, lamps, materials)
  for (const side of sides) {
    const panel = flag.clone()
    panel.position.set(0, 11.42, side*1.29)
    panel.rotation.y = side<0 ? Math.PI : 0
    finish.add(panel)
  }
  return finish
}

export function createTerminal(scene, course, materials, camera, lite) {
  const root = new T.Group()
  const finish = course.at(course.length)
  root.position.copy(finish.p)
  root.quaternion.copy(finish.q)
  scene.add(root)
  const { dock, halo } = port(materials)
  const interior = new T.Group()
  interior.add(concourse(materials), observatory(materials), gantry(materials))
  root.add(dock, interior)
  const display = festivities(interior, camera, lite)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return r => {
    const distance = course.length - r.d
    root.visible = distance < 3300
    if (!root.visible) return
    halo.rotation.z = reduced.matches ? 0 : r.time * .037
    interior.visible = distance < 990
    if (interior.visible) display(r, distance, reduced.matches)
  }
}
