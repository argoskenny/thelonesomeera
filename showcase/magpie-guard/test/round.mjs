// Full wall-clock round. Only keyboard/mouse controls, no time or state changes.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { summarise } from '../tools/metrics.mjs'
const url = process.argv[2] || 'http://127.0.0.1:4208/'
const dir = process.argv[3] || 'verification/full'
fs.mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--enable-precise-memory-info',
    '--disable-background-timer-throttling',
  ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  const client = await p.context().newCDPSession(p)
  const errors = [],
    log = [],
    photos = new Set()
  if (url.startsWith('file:')) await p.context().setOffline(true)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(url + '?verify=1')
  await p.waitForSelector('body[data-mode=menu]', { timeout: 30000 })
  const shot = async (name) => {
    if (photos.has(name)) return
    photos.add(name)
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
  }
  const btn = async (button) => {
    await p.mouse.down({ button })
    await p.mouse.up({ button })
  }
  await p.waitForTimeout(1240)
  await shot('title')
  await p.locator('#play').click()
  const start = Date.now()
  let next = 0,
    last = '',
    taps = 0,
    bounces = 0,
    prevTime = 0,
    s
  const read = () => p.evaluate(() => window.__park.read())
  while (Date.now() - start < 156000) {
    s = await read()
    if (s.action !== last) {
      prevTime = s.time
      last = s.action
    }
    const since = s.time - prevTime
    if (s.time >= next || s.result) {
      next = s.time + 1
      log.push({
        ...s,
        wall: (Date.now() - start) * 0.001,
        heap: await client.send('Runtime.getHeapUsage'),
      })
      if (log.length % 6 === 1 || s.result)
        console.log(
          s.mode,
          s.time.toFixed(1),
          s.action,
          s.fps,
          s.taps,
          s.blocked,
          s.quiet,
          s.score,
          s.result,
        )
    }
    if (s.result) break
    const choice = s.visitors[0]
    if (s.action === 'perch' && choice && since > 0.35 && s.phase <= 0) {
      if (s.visitors.length > 1) await shot('pair')
      if (s.target !== choice.id) await btn('right')
      else if (s.clear && s.distance <= 14.6) {
        if (!s.taps) await shot('brood')
        if (choice.type === 'umbrella' && choice.shield > 0.48) await shot('umbrella')
        if (choice.type === 'runner') await shot('jogger')
        await btn('left')
      } else await btn('right')
    } else if (s.action === 'dive') {
      const type = s.visitors.find((v) => v.id === s.diving)?.type
      if (since > 0.53 && type) await shot('fly-' + type)
      if (s.strike > 0.67 && type) await shot('swoop-' + type)
    } else if (s.action === 'rise') {
      if (s.blocked > bounces) {
        await shot('blocked')
        bounces = s.blocked
      }
      if (s.taps > taps) {
        if (s.taps <= 3 || s.taps === 5 || s.taps === 13 || s.taps === 18) await shot('tap-' + s.taps)
        taps = s.taps
      }
      if (since > 0.38) await p.keyboard.press('e')
    } else if (s.action === 'free') await p.keyboard.press('e')
    else if (s.action === 'home' && since > 0.41) await shot('return')
    await p.waitForTimeout(s.action === 'dive' || s.action === 'rise' ? 35 : 96)
  }
  await p.waitForTimeout(330)
  await shot('result')
  const metrics = await p.evaluate(() => window.__park.metrics())
  const result = summarise(metrics, log, browser.version(), errors)
  fs.writeFileSync(dir + '/samples.json', JSON.stringify({ metrics, log }))
  fs.writeFileSync(dir + '/metrics.json', JSON.stringify(result, null, 2))
  console.log(result)
  assert.deepEqual(errors, [])
  assert.equal(s.result, 'win')
  assert(s.taps > 10 && s.blocked > 0)
  await p.keyboard.press('r')
  await p.waitForTimeout(530)
  const restart = await read()
  assert(
    restart.mode === 'play' && restart.best === s.score && restart.score === 0 && restart.quiet === 3,
  )
  console.log('PASS')
} finally {
  await browser.close()
}
