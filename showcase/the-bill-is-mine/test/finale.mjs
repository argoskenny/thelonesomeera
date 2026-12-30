// The development server only. Stage each possible winner in the browser's
// response so the shipping game needs no cheat inputs or writable debug API.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = process.env.SHOTS || '../../output/the-bill-is-mine/polish'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
const cases = [
  ['player', false, 1440, 900],
  ['granny', true, 390, 780],
  ['dad', false, 1280, 720],
  ['aunt', false, 844, 390],
  ['glasses', true, 1440, 900],
  ['uncle', false, 320, 568],
]
try {
  const page = await browser.newPage({
    locale: 'zh-TW',
    viewport: { width: 1440, height: 900 },
    hasTouch: true,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/src/main.js*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const body =
      source.replace('requestAnimationFrame(render)', 'if (!window.staged) requestAnimationFrame(render)') +
      `
      window.stage = (id,timeout) => {
        window.staged = true
        reset(false)
        game.time = timeout ? limit : 12
        const star = game.cast.find(p => p.id === id)
        star.pay = timeout ? 0.78 : 1
        game.payer = timeout ? game.cast.find(p => p.id !== id) : star
        game.finish(star)
        world.draw(game, 0, time, state)
      }
      window.till = (target) => {
        while (!panel && state.endTime < target) {
          const dt = Math.min(1/24, target - state.endTime)
          closing(dt)
          if(!panel) world.draw(game,dt,time+=dt,state)
        }
      }
      window.coordinates = () => {
        const actor = world.people[game.winner]
        const pt = actor.root.position.clone()
        const project = () => {
          pt.project(world.camera)
          return [(pt.x+1)*innerWidth/2,(1-pt.y)*innerHeight/2]
        }
        actor.face.getWorldPosition(pt)
        const eyes = project()
        actor.item.localToWorld(pt.set(0,0,0.036))
        const card = project()
        const panel = document.getElementById('panel')
        const r = panel.getBoundingClientRect()
        return {eyes, card, panel:[r.left,r.top,r.right,r.bottom], overflow:panel.scrollHeight-panel.clientHeight}
      }
    `
    await route.fulfill({ response, body })
  })
  await page.goto('http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html?lang=zh')
  await page.waitForSelector('#start:visible')
  await page.click('#sound')
  await page.evaluate(() => document.fonts.ready)
  const prefix = process.env.SUFFIX || 'end'
  for (const [role, timeout, w, h] of cases) {
    if (process.env.ONLY && !process.env.ONLY.includes(role)) continue
    await page.setViewportSize({ width: w, height: h })
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const en = ['granny', 'aunt', 'uncle'].includes(role)
    if (((await page.getAttribute('html', 'lang')) === 'en') !== en)
      await page.evaluate(() => document.getElementById('lang').click())
    await page.evaluate(([id, timed]) => window.stage(id, timed), [role, timeout])
    const snap = (label) =>
      page.screenshot({ path: dir + '/' + prefix + '-' + role + '-' + label + '.jpg', quality: 94 })
    const samples = [
      [0.25, 'tap'],
      [0.66, 'lift'],
      [1.15, 'eyes'],
      [1.96, 'speak'],
      [3.4, 'pose'],
    ]
    for (const [stamp, label] of samples) {
      await page.evaluate((t) => window.till(t), stamp)
      if (label === 'speak') await page.waitForTimeout(210)
      if (!process.env.FAST || label === 'pose') await snap(label)
    }
    assert.match(await page.innerText('#endingCue'), timeout ? /TIME UP|時間到/ : /TAP TO PAY|感應付款/)
    if (role === 'granny') await page.tap('#skip')
    else if (role === 'dad') await page.keyboard.press('Space')
    else await page.evaluate(() => window.till(4))
    await page.waitForSelector('#panel[data-panel=result]:visible')
    await snap('receipt')
    const check = await page.evaluate(() => window.coordinates())
    console.log(role, check)
    assert.equal(check.overflow, 0)
    for (const [x, y] of [check.eyes, check.card]) {
      const [left, top, right, bottom] = check.panel
      assert.ok(
        x > 0 && x < w && y > 0 && y < h && (x < left || x > right || y < top || y > bottom),
        'Receipt obscures winner ' + role,
      )
    }
    assert.equal(await page.getAttribute('body', 'data-winner'), role)
    assert.match(
      await page.innerText('.verdict'),
      timeout ? /時間到|time ran out/ : /成功花掉|搶先買單|beat you/,
    )
    const receipt = await page.innerText('.receipt')
    const save = page.waitForEvent('download')
    await page.click('[data-act=share]')
    await (await save).saveAs(dir + '/' + prefix + '-' + role + '-share.png')
    const after = await page.evaluate(() => window.coordinates())
    assert.ok(Math.abs(after.eyes[0] - check.eyes[0]) < 1, 'Saving changed the camera')
    await page.click('[data-act=replay]')
    await page.waitForSelector('#finish:visible')
    await page.evaluate(() => window.till(1.76))
    await page.waitForTimeout(270)
    await snap('glint')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#panel[data-panel=result]:visible')
    assert.equal(await page.innerText('.receipt'), receipt)
    await page.click('[data-act=menu]')
  }
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
