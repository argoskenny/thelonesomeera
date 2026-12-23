// Real-time input regression. No game state writes or time manipulation.
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const url = process.argv[2] || 'http://127.0.0.1:4208/'
const dir = process.argv[3] || 'verification/patrol'
fs.mkdirSync(dir, { recursive: true })
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  if (url.startsWith('file:')) await p.context().setOffline(true)
  await p.goto(url + '?verify=1')
  await p.waitForSelector('body[data-mode=menu]')
  const read = () => p.evaluate(() => window.__park.read()),
    wait = (t) => p.waitForTimeout(t)
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
  const down = (k) => p.keyboard.down(k),
    up = (k) => p.keyboard.up(k),
    tap = (k) => p.keyboard.press(k)
  const captures = []
  async function shot(n) {
    const s = await read()
    captures.push({ name: n, ...s })
    console.log(
      n,
      s.action,
      s.contact,
      s.position.map((x) => +x.toFixed(2)),
      s.heading.toFixed(2),
      s.fps,
      s.people,
      s.reactions[0]?.pos.map((x) => +x.toFixed(2)),
    )
    await p.screenshot({ path: dir + '/' + n + '.jpg', quality: 93 })
    return s
  }
  const home = async () => {
    await tap('e')
    await p.waitForFunction(() => window.__park.read().action === 'perch', null, { timeout: 9800 })
    await wait(450)
  }
  const look = async (yaw, pitch) => {
    await p.evaluate(
      ([yaw, pitch]) => {
        const s = window.__park.read()
        let dx = Math.round(Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) / 0.00262)
        let dy = Math.round((s.pitch - pitch) / 0.00242)
        while (dx || dy) {
          const x = Math.max(-290, Math.min(290, dx)),
            y = Math.max(-250, Math.min(250, dy))
          document.dispatchEvent(
            new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true }),
          )
          dx -= x
          dy -= y
        }
      },
      [yaw, pitch],
    )
  }
  await p.locator('#practice').click()
  await wait(680)
  const initial = await shot('start')
  assert(initial.peopleOnSite.length > 12 && initial.solid > 5000)
  const next = initial.peopleOnSite.find((a) => a.id === 1)
  assert(!next.marked)
  await tap('j')
  await p.waitForFunction(() => window.__park.read().taps === 1)
  await wait(660)
  await shot('response')
  await home()
  const watch = async () => {
    const s = await read()
    const who = s.peopleOnSite.find((a) => a.id === 0)
    assert(who && who.phase === 'flee')
    const x = who.pos[0] - s.position[0],
      z = who.pos[2] - s.position[2]
    await look(Math.atan2(x, -z), Math.atan2(1.15 - s.position[1], Math.hypot(x, z)))
    return who
  }
  await watch()
  await wait(1500)
  await watch()
  await shot('leaving')
  await wait(3400)
  await watch()
  await wait(160)
  const far = await shot('outer')
  assert(distance(far.reactions[0].pos, far.position) > 20)
  assert(distance(next.pos, far.peopleOnSite.find((a) => a.id === 1).pos) > 6)
  // Follow the runner onto the avenue, through the old 8.4 s timeout.
  await look(0.18, -0.005)
  await down('w')
  await wait(1600)
  await look(0.081, 0.027)
  await wait(2420)
  await up('w')
  await down('s')
  await wait(690)
  const chased = await shot('chase')
  assert(chased.reactions[0].age > 8.4)
  assert(distance(chased.reactions[0].pos, chased.position) < 15)
  const brakePos = chased.position
  await wait(540)
  const stopped = await shot('brake')
  assert(distance(stopped.position, brakePos) < 0.16)
  await up('s')
  await down('a')
  await wait(630)
  const turn = await shot('bank')
  assert(turn.bank > 0.25 && turn.heading < -0.68)
  await up('a')
  await home()
  // Aim through the trunk of the nesting banyan at roughly branch height.
  await look(Math.PI, 1.29)
  await wait(500)
  const upView = await shot('upView')
  assert(Math.hypot(...upView.camera.map((v, i) => v - upView.position[i])) > 0.66)
  await look(-1.51, 0.035)
  await wait(640)
  await down('Shift')
  await down('w')
  await p.waitForFunction(() => window.__park.read().contact, null, { timeout: 2200 })
  await shot('branches')
  await wait(420)
  const against = await shot('banyan')
  assert(against.position[0] > -7.28)
  await up('w')
  await up('Shift')
  await down('d')
  await down('Space')
  await wait(830)
  await up('Space')
  await up('d')
  await shot('climb')
  await home()
  const returned = await shot('home')
  assert.deepEqual(returned.position, initial.position)
  assert.deepEqual(errors, [])
  fs.writeFileSync(dir + '/checks.json', JSON.stringify(captures, null, 2))
  console.log('PASS')
} finally {
  await b.close()
}
