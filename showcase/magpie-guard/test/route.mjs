import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const url = process.argv[2] || 'http://127.0.0.1:4208/'
const dir = process.argv[3] || 'verification/route'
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
  if (url.startsWith('file:')) await p.context().setOffline(true)
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  await p.goto(url + '?verify=1')
  await p.waitForSelector('body[data-mode=menu]', { timeout: 30000 })
  const wait = (t) => p.waitForTimeout(t),
    read = () => p.evaluate(() => window.__park.read())
  async function shot(name) {
    const data = await read()
    fs.writeFileSync(dir + '/' + name + '.json', JSON.stringify(data, null, 2))
    console.log(
      name,
      data.mode,
      data.action,
      data.time.toFixed(2),
      data.score,
      data.taps,
      data.target,
      data.clear,
      data.notice,
      data.quiet,
      data.fps,
      data.calls,
    )
    await p.screenshot({ path: dir + '/' + name + '.jpg', quality: 95, timeout: 10000 })
    return data
  }
  await wait(780)
  await shot('menu')
  await p.locator('#birds').click()
  await wait(1180)
  assert((await shot('nursery')).closeup)
  await wait(930)
  await shot('brood')
  await p.keyboard.press('Escape')
  await wait(760)
  assert(!(await read()).closeup)
  await p.locator('#guide').click()
  await wait(350)
  await shot('guide')
  await p.locator('#ok').click()
  await p.locator('#play').click()
  await p.waitForFunction(() => window.__park.read().audio)
  await p.evaluate(() => {
    const chunks = [],
      r = new MediaRecorder(window.__soundStream, { mimeType: 'audio/webm;codecs=opus' })
    r.ondataavailable = (e) => chunks.push(e.data)
    window.stopMix = () =>
      new Promise((resolve) => {
        r.onstop = () => {
          const fr = new FileReader()
          fr.onload = () => resolve(fr.result.split(',')[1])
          fr.readAsDataURL(new Blob(chunks))
        }
        r.stop()
      })
    r.start(250)
  })
  await wait(1000)
  await shot('start')
  await p.mouse.down()
  await p.mouse.up()
  await wait(480)
  await shot('dive')
  await p.waitForFunction(() => window.__park.read().taps > 0, undefined, { timeout: 3000 })
  await shot('impact')
  await wait(335)
  await shot('rise')
  await wait(510)
  await p.keyboard.press('e')
  await wait(1650)
  await shot('perch')
  await p.mouse.down({ button: 'right' })
  await p.mouse.up({ button: 'right' })
  await wait(400)
  await shot('focus')
  await p.keyboard.press('p')
  await wait(350)
  assert.equal((await shot('pause')).mode, 'pause')
  await p.locator('#play').click()
  await wait(3900)
  await shot('guard')
  fs.writeFileSync(dir + '/play.webm', Buffer.from(await p.evaluate(() => window.stopMix()), 'base64'))
  await p.waitForSelector('body[data-mode=over]', { timeout: 42000 })
  await wait(420)
  assert.equal((await shot('loss')).result, 'fail')
  await p.keyboard.press('r')
  await wait(700)
  const restart = await shot('restart')
  assert.equal(restart.mode, 'play')
  assert.equal(restart.taps, 0)
  assert.equal(restart.quiet, 3)
  await p.keyboard.press('p')
  await p.locator('#homeMenu').click()
  await p.locator('#practice').click()
  await wait(490)
  await p.keyboard.down('Space')
  await p.keyboard.down('w')
  await wait(1300)
  const fly = await shot('fly')
  assert(fly.free && fly.air)
  await p.keyboard.press('q')
  await wait(170)
  await shot('roll')
  await p.keyboard.up('Space')
  await p.keyboard.up('w')
  await wait(550)
  await p.keyboard.press('e')
  await p.waitForFunction(() => window.__park.read().action === 'perch')
  await shot('home')
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
