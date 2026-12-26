import * as T from 'three'
import { Surface, paint, tau, vec } from './bank-geometry.js'
import { amber, assemble, band, cyan, injector, polar } from './sunset-injector.js'
import { createTerminal } from './sunset-terminal.js'

const chalk = 0xf2f1eb, steel = 0x8e9fb6, carbon = 0x25314a, orange = 0xe3571e, gold = 0xe6a048

// A solar blanket is made of four independently framed strings, separated
// by a narrow maintenance gap. Glancing highlights follow the cell grid.
function solar(materials) {
  const cells = paint(512, 1024, (g, w, h) => {
    g.fillStyle = '#9e8393'
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 32; j++) {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = ['#233877','#224891','#253f8c','#283878'][(7*i + 11*j + i*j) % 4]
        g.fillRect(i*32+1, j*32+1, 31, 31)
      }
      g.fillStyle = '#7f93bd'
      g.fillRect(0, j*32+15, w, 1)
    }
    g.fillStyle = '#fdc792'
    for (let y = 0; y < h; y += 256) g.fillRect(0, y, w, 6)
    for (const x of [1, 254, 509]) g.fillRect(x, 0, 3, h)
  })
  const sheets = new Surface(), support = new Surface(), leds = new Surface()
  for (const side of [-1, 1]) {
    const a = side * 1.2, b = side * 29
    for (const y of [-39, 40]) {
      sheets.quad(vec(a,y-38,0), vec(b,y-38,0), vec(b,y+38,0), vec(a,y+38,0), 0xffffff)
      for (const x of [a, b]) support.block(x, y, 0, .44, 77, .52, steel)
      for (const h of [-38, 38]) support.block(15*side, y+h, 0, 28, .64, .62, gold)
    }
    leds.block(b, 77, .1, .82, 1.4, 1, amber)
    support.block(.74 * side, 0, 0, .65, 162, 2.52, chalk)
    for (let j = -80; j < 80; j += 10) {
      support.tube([vec(-1, j, 1.2 * side), vec(1, j+5, 1.2*side), vec(-1, j+10, 1.2*side)], .25, gold)
    }
  }
  const root = assemble(support, leds, materials)
  root.add(new T.Mesh(sheets.geometry(), new T.MeshStandardMaterial({
    color:0xf4f8ff, map:cells, metalness:.56, roughness:.28, side:T.DoubleSide,
    emissiveMap:cells, emissive:0x83bbff, emissiveIntensity:.52
  })))
  return root
}

function truss(s, x1, x2, y, z, radius) {
  const n = Math.ceil((x2-x1)/(radius*2.5))
  for (let j = 0; j < 4; j++) {
    const node = (k, side) => vec(x1+(x2-x1)*k/n, y+Math.sin(side*tau/4+.785)*radius,
      z+Math.cos(side*tau/4+.785)*radius)
    s.tube([node(0,j),node(n,j)], radius*.17, chalk, 8)
    for (let k = 0; k < n; k++) {
      s.tube([node(k,j),node(k,j+1),node(k+1,j)], radius*.093, k%5 ? steel : orange)
    }
  }
}

// Pressurised laboratory with a sealed hatch, portholes, insulation belts,
// service lines, anti-collision lights and a ribbed docking adaptor.
function lab(materials) {
  const hull = new Surface(), light = new Surface()
  const z = (a,b,r,c) => hull.tube([vec(0,0,a),vec(0,0,b)],r,c,40)
  z(0,-74,12, chalk)
  for (const k of [-2,-11,-14,-34,-37,-43,-61,-68,-73]) z(k,k-.94,12.46, k===-14||k===-61 ? orange : steel)
  z(4,0,[7.4,12],steel)
  z(6,3.7,7,carbon)
  z(7,6,[4,6.65],chalk)
  z(7.3,7,[0,4],gold)
  z(-74,-80,[12,6],steel)
  z(-80,-83,[6,0],carbon)
  band(light, 6.6,.45,6.22,.7,cyan)
  for (let i = 0; i < 24; i++) {
    const a = tau*i/24
    band(hull, 12.19, .3,-18,11,carbon,a,.225,3)
    band(light,12.22,.09,-19,8,i%5===0?amber:0x4996b4,a+.035,.147,3)
    band(hull,12.47,.53,-47,11,i%3===0 ? gold : 0xc1c7cd,a,.245,4)
    if (i%3) continue
    hull.tube([polar(a,8,3),polar(a,13,-3),polar(a,13,-69),polar(a,11,-74)],.28,carbon)
    light.tube([polar(a,13,-4),polar(a,13,-8)],.36,amber)
    hull.tube([polar(a,12,-33),polar(a,16,-33)],1.4,steel,12)
  }
  return assemble(hull,light,materials)
}

function habitat(materials) {
  const hull = new Surface(), light = new Surface()
  band(hull, 132, 16, 6, 21, carbon,0,tau,128)
  band(light,116,.72,6,22,cyan,0,tau,128)
  band(hull,129,9,7,24,steel,0,tau,128)
  for (let k = 0; k < 60; k++) {
    const a = k * tau/60
    band(hull,134,16,8,25,k%5===0?orange:chalk,a,.095,3)
    band(hull,130,7,8.4,1,carbon,a+.005,.084,3)
    for (let i = 0; i < 4; i++) band(light,128.5,3.6,8.6,1,i===2 ? amber : 0x6ed4ff,a+.011+i*.019,.013,1)
    if (k%10) continue
    for (const sign of [-1,1]) {
      hull.tube([polar(a+sign*.07,19,-3),polar(a+sign*.043,115,-3)],[3.2,1.6],chalk,8)
      for (let j = 0; j < 6; j++) {
        hull.tube([polar(a+sign*.045,38+j*12,-3),polar(a-sign*.045,44+j*12,-3)],.64,steel)
      }
    }
  }
  band(hull,22,6,7,26,steel)
  band(light,20,.62,7.15,1,amber)
  return assemble(hull,light,materials)
}

function dock(materials) {
  const shell = new Surface(), light = new Surface()
  band(shell,26,9,0,26,carbon)
  band(light,17,.43,0,27,cyan)
  for (let k = 0; k < 20; k++) {
    const a = tau * k/20
    band(shell,27,9,.7,29,k%5 ? chalk : orange,a,.302,5)
    band(shell,26,3,1,2,steel,a+.02,.16,4)
    band(light,21,1.6,1,2, k%5 ? 0x83d4ff : amber,a+.02,.26,4)
    for (const z of [-2,-4,-21,-23]) band(light,17.6,.85,z,.42,amber,a,.208,4)
    shell.tube([polar(a,16.6,0),polar(a,16.6,-27)],.7,steel)
  }
  return assemble(shell,light,materials)
}

// Split magnetic arches sit on the shoulders of the three loops. Keep the
// crown open so a rider can see the next stretch of track through the arch.
function loopArch(materials, tint) {
  const shell = new Surface(), light = new Surface()
  for (const side of [-1,1]) {
    shell.block(side*6.5, -.5, 0, 4, 1.15, 2.9, steel)
    shell.block(side*7.8, .5, 0, 2.4, 2, 2.2, carbon)
    for (let i=0; i<5; i++) {
      const a = side > 0 ? .24*i : Math.PI - .24*(i+1)
      band(shell,8.6,1.21,.83,1.66, i===0 ? orange : chalk, a,.232,6)
      band(shell,9.1,.55,.52,1.04,steel,a,.24,6)
      band(light,7.44,.24,.94,1.88,tint,a,.223,6)
      band(light,8.4,.36,.91,.12,tint,a+.03,.132,4)
    }
  }
  return assemble(shell,light,materials)
}

function sign() {
  const map = paint(1536, 256, (g,w,h) => {
    g.fillStyle='#142039'
    g.fillRect(0,0,w,h)
    g.fillStyle='#e86a2d'
    g.fillRect(0,0,272,h)
    g.textAlign='center'
    g.fillStyle='#fff'
    g.font='bold 186px Arial'
    g.fillText('03',134,192)
    g.font='bold 104px Arial'
    g.fillText('F O R M O S A',904,124)
    g.font='bold 54px system-ui'
    g.fillStyle='#7cdfff'
    g.fillText('福 爾 摩 沙   ／   O R B I T A L   S T A T I O N',904,206)
  })
  return new T.Mesh(new T.PlaneGeometry(38,6.34), new T.MeshBasicMaterial({ map }))
}

export function createOrbit(scene, course, camera, lite) {
  const materials = {
    hull: new T.MeshStandardMaterial({vertexColors:true, metalness:.48, roughness:.36, side:T.DoubleSide}),
    emitter: new T.MeshBasicMaterial({vertexColors:true, side:T.DoubleSide})
  }
  const launch = injector(scene,course,materials)
  const panel = solar(materials), cabin = lab(materials), torus = habitat(materials)
  const portal = dock(materials), insignia = sign()
  const ascent = course.sections.find(s => s.kind === 'ascent')
  const anchor = ascent.main.end.y, arrival = -ascent.main.end.z
  const startZ = name => -course.at(course.chapters.find(c => c.name === name).d).p.z
  const drum = startZ('centrifuge'), exit = startZ('arrays')
  const links = startZ('zeroG'), fork = (exit + links) * .5
  const groups = [], rotating = [], tracking = []
  function place(asset,x,y,s,scale=1) {
    const mesh = asset.clone()
    mesh.position.set(x,y+anchor,-s)
    mesh.scale.setScalar(scale)
    scene.add(mesh)
    groups.push({mesh, s})
    return mesh
  }
  function wing(x,y,s,angle,scale) {
    const mesh = place(panel,x,y,s,scale)
    mesh.rotation.set(-.21,angle,.1)
    tracking.push({mesh,angle})
  }
  function cluster(x,y,s,scale) {
    const structure = new Surface(), lamps = new Surface()
    truss(structure,-174,174,0,0,5)
    for (const side of [-1,1]) {
      for (const dist of [71,142]) wing(x + side*dist*scale,y,s,side*.45,scale)
      place(cabin,x + side*35*scale,y,s-22*scale,.68*scale)
      lamps.block(side*172,0,0,3,8,8,amber)
    }
    place(assemble(structure,lamps,materials), x,y,s,scale)
    place(cabin,x,y,s-37*scale,scale*1.36)
  }
  // The first turn takes the rider around the outside of the power bus.
  cluster(190,58,arrival+109,.89)
  place(portal,0,2,arrival-8,1.04)
  place(insignia,0,18,arrival-10,.81)
  cluster(-126,-98,arrival+167,.7)
  place(cabin,-51,-18,drum-95,1.37)
  // The core follows the axis of the helix. The entrance and exit spokes
  // stay on the straight portions, clear of the rotating riding corridor.
  for (let j=0; j<6; j++) place(cabin,0,57,drum+4+j*72,.97)
  for (const s of [drum+4,exit-12]) {
    const wheel = place(torus,0,57,s,.82)
    wheel.rotation.z = .09
  }
  for (const side of [-1,1]) {
    for (let i=0; i<2; i++) {
      wing(side*132,57,drum+114+i*192,side*.57,1.18)
      place(cabin,side*104,57,drum+39+i*186,2.31)
    }
  }
  // The express lane dives beneath the two photovoltaic fields.
  const wheel = place(torus,253,62,fork-94,.97)
  rotating.push(wheel)
  place(cabin,253,62,fork-147,2.6)
  cluster(0,169,fork+36,.78)
  cluster(-238,3,fork+120,.61)
  place(cabin,0,5,fork+10,.93)
  // Communications corridor.
  for (const [i,offset] of [18,226,434,637].entries()) {
    const s = links + offset
    place(cabin,49,0,s,1.1)
    const arm = new Surface(), lights = new Surface()
    truss(arm,-10,130,-22,0,3.2)
    arm.tube([vec(49,-22,0),vec(49,-9,0)],4.1,steel)
    lights.block(0,-19,0,18,.66,2,cyan)
    place(assemble(arm,lights,materials),0,0,s+30)
    wing(117,-22,s+30,-.5,.97)
    if (i%2===1) wing(163,-22,s+30,.47,.86)
  }
  place(portal,0,3,startZ('lunarLoop')-33,.87)
  const arches = [loopArch(materials, cyan), loopArch(materials, amber)]
  const loops = course.sections.filter(s => s.kind === 'loop' && s.surface === 'ion')
  for (const [i, loop] of loops.entries()) {
    for (const fraction of [.1, .25, .43, .5, .57, .75, .9]) {
      const {p, q} = course.at(loop.start + loop.main.size * fraction)
      place(arches[i%2],p.x,p.y-anchor,-p.z).quaternion.copy(q)
    }
  }
  // Hang the service complex to starboard, outside the Earth-facing turn.
  const bus = -loops[0].main.end.z
  const hub = place(torus,214,68,bus+343)
  hub.rotation.y = -.81
  rotating.push(hub)
  place(cabin,214,68,bus+343,1.65).rotation.y = -.81
  wing(124,41,bus-26,-.55,1.15)
  place(cabin,124,41,bus-59,1.1)
  cluster(-121,-100,bus+449,.78)
  const twins = -loops[1].main.end.z
  place(cabin,-157,81,twins-74,1.8)
  wing(-157,81,twins+5,.33,1.12)
  place(cabin,161,96,twins+168,1.7)
  wing(161,96,twins+232,-.44,1.2)

  const finish = -course.at(course.length).p.z
  cluster(-171,79,finish-529,.81)
  for (const side of [-1,1]) {
    place(cabin,side*162,4,finish-206,1.85)
    wing(side*204,4,finish-146,side*.47,1.38)
    wing(side*278,4,finish-146,side*.47,1.38)
  }
  const terminal = createTerminal(scene, course, materials, camera, lite)
  return (pose,r) => {
    launch(r)
    terminal(r)
    const z = -pose.p.z
    for (const {mesh,s} of groups) mesh.visible = Math.abs(z-s) < 1170
    for (const wheel of rotating) wheel.rotation.z = r.time*.045
    for (const {mesh,angle} of tracking) mesh.rotation.y = angle + .19*Math.sin(r.time*.235)
  }
}
