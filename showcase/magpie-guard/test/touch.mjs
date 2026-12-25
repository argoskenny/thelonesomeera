// Desktop Chrome with emulated coarse pointer and mobile viewport.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const url = process.argv[2] || 'http://127.0.0.1:4208/'
const dir = process.argv[3] || 'verification/touch'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const p = await browser.newPage({
    locale: 'zh-TW',
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  if (url.startsWith('file:')) await p.context().setOffline(true)
  const client = await p.context().newCDPSession(p),
    err = []
  p.on('pageerror', (e) => err.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') err.push(m.text())
  })
  const shot = async (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 90 })
  const read = () => p.evaluate(() => window.__park.read())
  const tap = async (name) => p.locator(name).tap({ timeout: 4000 })
  const wait = (t) => p.waitForTimeout(t)
  await p.goto(url + '?verify=1')
  await p.waitForSelector('body[data-mode=menu]')
  await wait(900)
  await shot('menu')
  const quality = p.getByRole('switch', { name: '低畫質' })
  const checkLow = async () => {
    const { low, lens, render } = await read()
    assert.equal(await quality.getAttribute('aria-checked'), 'true')
    assert(low && !lens && render[0] * render[1] <= 460800)
  }
  await checkLow()
  await quality.tap()
  const original = await read()
  assert(!original.low && original.render[0] * original.render[1] > 1100000)
  await p.reload()
  await p.waitForSelector('body[data-mode=menu]')
  assert.equal(await quality.getAttribute('aria-checked'), 'false')
  assert.deepEqual((await read()).render, original.render)
  await quality.press('Enter')
  await checkLow()
  await tap('#birds')
  await wait(1050)
  assert((await read()).closeup)
  await shot('nursery')
  await tap('#birds')
  await wait(750)
  assert(!(await read()).closeup)
  await tap('#guide')
  await wait(280)
  await shot('guide')
  assert.match(await p.locator('#manual').innerText(), /搖桿/)
  assert.doesNotMatch(await p.locator('#manual').innerText(), /左鍵/)
  await tap('#ok')
  await tap('#play')
  await wait(440)
  await shot('watch')
  await tap('[data-code="Tab"]')
  await wait(240)
  await tap('[data-code="KeyJ"]')
  await p.waitForFunction(() => window.__park.read().taps === 1, undefined, { timeout: 3600 })
  await shot('hit')
  await wait(400)
  await tap('[data-code="KeyE"]')
  await p.waitForFunction(() => window.__park.read().action === 'perch', undefined, {
    timeout: 4400,
  })
  await tap('.break')
  await wait(330)
  await shot('pause')
  assert.equal((await read()).mode, 'pause')
  await tap('#homeMenu')
  await p.setViewportSize({ width: 852, height: 393 })
  await wait(500)
  await checkLow()
  await shot('wide')
  await tap('#practice')
  await wait(480)
  await shot('patrol')
  const press = (type, points = []) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  await press('touchStart', [[82, 315]])
  await press('touchMove', [[82, 251]])
  await wait(950)
  await press('touchEnd')
  const s = await read()
  console.log('Stick', s.position, s.air)
  assert(s.free && s.air && s.position[2] < 1)
  const b = await p.locator('[data-code="Space"]').boundingBox()
  await press('touchStart', [[b.x + 25, b.y + 26]])
  await wait(640)
  await press('touchEnd')
  const climb = await read()
  console.log('Climb', climb.height)
  assert(climb.height > s.height + 1.2)
  await press('touchStart', [[450, 169]])
  for (let i = 1; i <= 6; i++) await press('touchMove', [[450 + 30 * i, 169 + 8 * i]])
  await press('touchEnd')
  await wait(225)
  assert(Math.abs((await read()).yaw - s.yaw) > 0.35)
  await shot('soar')
  await press('touchStart', [[82, 315]])
  await press('touchMove', [[82, 370]])
  await wait(920)
  const braking = await read()
  await wait(380)
  const stopped = await read()
  const delta = Math.hypot(
    braking.position[0] - stopped.position[0],
    braking.position[2] - stopped.position[2],
  )
  console.log('Brake drift', delta)
  assert(stopped.air && delta < 0.1)
  await press('touchMove', [[132, 315]])
  await wait(600)
  const banking = await read()
  assert(banking.bank < -0.24 && banking.heading > stopped.heading + 0.4)
  await shot('turn')
  await press('touchEnd')
  assert.deepEqual(err, [])
  console.log('PASS')
} finally {
  await browser.close()
}
