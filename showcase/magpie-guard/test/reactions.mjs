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
  await wait(980)
  await shot('title')
  await p.locator('#play').click()
  await p.waitForFunction(() => window.__park.read().audio)
  await p.evaluate((video) => {
    const chunks = [],
      mix = window.__soundStream
    let stream = mix
    if (video) {
      const canvas = document.createElement('canvas')
      canvas.width = 1280
      canvas.height = 720
      const ctx = canvas.getContext('2d', { alpha: false })
      stream = canvas.captureStream(30)
      stream.addTrack(mix.getAudioTracks()[0])
      const scene = document.querySelector('#world'),
        hud = document.querySelector('#hud')
      function frame() {
        ctx.drawImage(scene, 0, 0, 1280, 720)
        ctx.drawImage(hud, 0, 0, 1280, 720)
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    }
    const r = new MediaRecorder(stream, {
      mimeType: video ? 'video/webm;codecs=vp9,opus' : 'audio/webm;codecs=opus',
      videoBitsPerSecond: 7900000,
    })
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
  }, process.argv.includes('--video'))
  const set = new Set()
  await wait(750)
  await shot('perch')
  for (let n = 0; n < 4; n++) {
    await p.waitForFunction(
      () => {
        const s = window.__park.read()
        return s.action === 'perch' && s.visitors.length > 0
      },
      null,
      { timeout: 10000 },
    )
    await p.keyboard.press('Tab')
    await wait(280)
    const ready = await read()
    if (!ready.clear || ready.distance > 14.6) {
      await shot('approach-' + n)
      await p.waitForFunction(
        () => {
          const s = window.__park.read()
          return s.target >= 0 && s.clear && s.distance <= 14.6
        },
        null,
        { timeout: 6500 },
      )
    }
    await p.mouse.down()
    await p.mouse.up()
    if (n === 0) {
      await wait(490)
      await shot('dive')
    }
    await p
      .waitForFunction((n) => window.__park.read().taps > n, n, { timeout: 3600 })
      .catch(async (e) => {
        await shot('timeout')
        throw e
      })
    const target = (await read()).reactions.find((h) => h.age < 0.2)
    assert(target)
    set.add(target.pose)
    for (const [stage, clock] of [
      ['hit', 0],
      ['shock', 0.165],
      ['pose', 0.36],
      ['recover', 0.62],
      ['run', 0.92],
      ['away', 1.19],
    ]) {
      await p.waitForFunction(
        ([id, time]) => window.__park.read().reactions.some((h) => h.id === id && h.age >= time),
        [target.id, clock],
        { timeout: 2800 },
      )
      if (!process.argv.includes('--video')) await shot(n + '-' + stage)
    }
    await wait(85)
    await p.keyboard.press('e')
  }
  await wait(1450)
  fs.writeFileSync(dir + '/play.webm', Buffer.from(await p.evaluate(() => window.stopMix()), 'base64'))
  assert.equal(set.size, 4)
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
