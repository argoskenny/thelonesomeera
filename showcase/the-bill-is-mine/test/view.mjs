// Arena inputs shared by short visual checks and full published rounds.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

export const shots =
  process.env.SHOTS || fileURLToPath(new URL('../../../output/the-bill-is-mine/polish/', import.meta.url))
export const launch = {
  channel: 'chrome',
  headless: true,
  // Let CDP add and lift individual fingers via the active touch list.
  args: ['--enable-features=SyntheticPointerActions'],
}

async function touchControls(page) {
  const session = await page.context().newCDPSession(page)
  // Reserve room for Chrome's toolbar outside the emulated phone viewport.
  const { windowId } = await session.send('Browser.getWindowForTarget')
  await session.send('Browser.setWindowBounds', { windowId, bounds: { width: 1280, height: 1080 } })
  await page.waitForTimeout(120)
  async function point(id, name) {
    const selector = name === 'stick' ? '#stick' : `[data-act="${name}"]`
    const element = page.locator(selector + ':visible').first()
    await element.waitFor({ timeout: 5000 })
    const box = await element.boundingBox()
    assert.ok(box?.width >= 40 && box.height >= 40, name + ' touch target')
    const x = box.x + box.width / 2
    // Stay above the lower edge of the headless Chrome compositor.
    const y = Math.min(box.y + box.height / 2, 735)
    assert.ok(y > box.y && y < 750, name + ' is clipped')
    const hit = await page.evaluate(
      ([x, y, selector]) => !!document.elementFromPoint(x, y)?.matches(selector),
      [x, y, selector],
    )
    assert.ok(hit, name + ' is covered')
    return { id, x, y }
  }
  const center = await point(0, 'stick')
  const forward = { ...center, y: center.y - 43 }
  const attack = await point(1, 'attack')
  const dash = await point(2, 'guard')
  const spin = await point(2, 'spin')
  const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const trace = await page.evaluateHandle(() => {
    const counts = []
    const log = (e) => counts.push(e.touches.length)
    for (const event of ['touchstart', 'touchend', 'touchcancel']) {
      document.addEventListener(event, log, { capture: true, passive: true })
    }
    return counts
  })
  const expected = [1, 2]
  async function tap(target) {
    await send('touchMove', [forward, attack, target])
    await page.waitForTimeout(60)
    await send('touchMove', [forward, attack])
    expected.push(3, 2)
  }
  return {
    async hold() {
      await send('touchStart', [center])
      await send('touchMove', [forward])
      await send('touchMove', [forward, attack])
    },
    dash: () => tap(dash),
    spin: () => tap(spin),
    async release() {
      const counts = await trace.jsonValue()
      await send('touchEnd', [])
      await session.detach()
      await trace.dispose()
      assert.deepEqual(
        counts,
        expected,
        'Movement and attack contacts must stay down while tapping a third button',
      )
    },
  }
}

async function controls(page, kind) {
  if (kind === 'touch') return touchControls(page)
  const mouse = kind === 'mouse'
  const direction = mouse ? 'ArrowUp' : 'KeyW'
  return {
    async hold() {
      await page.keyboard.down(direction)
      if (mouse) {
        const { width, height } = page.viewportSize()
        await page.mouse.move(width / 2, height / 2)
        await page.mouse.down({ button: 'left' })
      } else await page.keyboard.down('KeyJ')
    },
    async dash() {
      if (mouse) {
        await page.mouse.down({ button: 'right' })
        await page.waitForTimeout(60)
        await page.mouse.up({ button: 'right' })
      } else await page.keyboard.press('KeyK', { delay: 60 })
    },
    spin: () => page.keyboard.press('KeyQ', { delay: 60 }),
    async release() {
      if (mouse) await page.mouse.up({ button: 'left' })
      else await page.keyboard.up('KeyJ')
      await page.keyboard.up(direction)
    },
  }
}

async function stats(page) {
  return page.evaluate(() => {
    const d = document.body.dataset
    return {
      scene: d.scene,
      winner: d.winner,
      x: Number(d.playerX),
      z: Number(d.playerZ),
      swings: Number(d.swings),
      dashes: Number(d.dashes),
      spins: Number(d.spins),
      hits: Number(d.hits),
      bumps: Number(d.bumps),
    }
  })
}

export async function playArena(page, kind, shot, full = false) {
  await page.waitForFunction(
    () => {
      const data = document.body.dataset
      return (
        data.scene === 'checkout' &&
        ['playerX', 'playerZ', 'swings', 'dashes', 'spins', 'hits', 'bumps'].every((k) =>
          Number.isFinite(Number(data[k])),
        )
      )
    },
    null,
    { timeout: 7000 },
  )
  const input = await controls(page, kind)
  const initial = await stats(page)
  const started = Date.now()
  const elapsed = () => Date.now() - started
  let state = initial
  let last = initial
  let dashAt = 420,
    spinAt = 1230
  let charged = false,
    spun = false,
    swing = false,
    contact = false
  let distance = 0,
    approach = 0
  await input.hold()
  try {
    while (state.scene !== 'result') {
      assert.ok(elapsed() < 46000, 'No result after 30s round and closing animation')
      if (state.scene === 'checkout') {
        last = state
        distance = Math.max(distance, Math.hypot(last.x - initial.x, last.z - initial.z))
        if (!swing && last.swings > initial.swings) {
          swing = true
          await shot('swing')
        }
        // A dash defaults to forward even if the stick is broken. Check
        // ordinary travel before the first dash or spin can move the player.
        if (!approach && distance > 0.1) approach = distance
        if (approach && elapsed() >= dashAt) {
          dashAt = elapsed() + 2000
          await input.dash()
        } else if (approach && elapsed() >= spinAt) {
          spinAt = elapsed() + 6000
          await input.spin()
          if (!spun) {
            spun = true
            await page.waitForTimeout(130)
            await shot('spin')
          }
        }
        if (!charged && state.dashes > initial.dashes) {
          charged = true
          await shot('dash')
        }
        if (!contact && (last.hits > initial.hits || last.bumps > initial.bumps)) {
          contact = true
          await shot('contact')
        }
        if (!full && ((charged && swing && spun && elapsed() > 1800) || elapsed() > 5200)) break
      }
      await page.waitForTimeout(85)
      state = await stats(page)
    }
  } finally {
    await input.release()
  }
  console.log('arena', { kind, approach, distance, ...last, result: state.winner, seconds: elapsed() / 1000 })
  assert.ok(approach > 0.1, kind + ' player did not move')
  assert.ok(swing, kind + ' attack did not swing the card')
  assert.ok(charged, kind + ' dash was not registered')
  if (full) {
    assert.ok(last.spins > initial.spins, kind + ' spin did not register')
    assert.ok(contact, kind + ' no physical contact')
    assert.equal(state.scene, 'result')
    await page.locator('[data-act=share]:visible').first().waitFor({ timeout: 5000 })
    await shot('result')
  }
}

async function views() {
  await mkdir(shots, { recursive: true })
  const browser = await chromium.launch(launch)
  const errors = []
  try {
    const url = process.env.URL || 'http://127.0.0.1:4398/showcase/the-bill-is-mine/index.html'
    for (const [prefix, width, height] of [
      ['wide', 1440, 900],
      ['tall', 390, 760],
      ['land', 844, 390],
    ]) {
      const mobile = prefix !== 'wide'
      const page = await browser.newPage({
        viewport: { width, height },
        locale: 'zh-TW',
        hasTouch: mobile,
        isMobile: mobile,
      })
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(url)
      await page.waitForSelector('body[data-scene=menu]', { state: 'attached', timeout: 15000 })
      const shot = (label) => page.screenshot({ path: `${shots}/${prefix}-${label}.jpg`, quality: 92 })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      await shot('title')
      await page.click('[data-act=start]')
      await page.waitForSelector('body[data-scene=checkout]', { state: 'attached' })
      await shot('opening')
      await playArena(page, mobile ? 'touch' : 'keyboard', shot)
      await page.close()
      console.log(prefix, errors)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await views()
