import { test, expect, type Page } from '@playwright/test'
import { capture, downloadPhoto, errors, observeNext, record, reopen, setSavedState } from './browser.ts'
import { sites, taehwaru, bearing, type Pose } from '../src/world.ts'
import type { Bloom } from '../src/storage.ts'

async function begin(page: Page) {
  await page.clock.install()
  await page.goto('./')
  await page.locator('#begin').click()
  await page.getByLabel('노랑', { exact: true }).click()
  await page.locator('#art').click()
  await page.locator('#gradient').click()
  await page.getByLabel('보라', { exact: true }).click()
  await page.getByLabel('분홍', { exact: true }).click()
  await page.locator('#fill-empty').click()
  await page.locator('#plant').click()
  await expect(page.locator('#district')).not.toBeEmpty()
  await expect(page.locator('#loading')).toBeHidden({ timeout: 40000 })
}

async function freeze(page: Page) {
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
  await page.clock.fastForward(40)
}

async function advance(page: Page, frames: number, step = 250) {
  for (let i = 0; i < frames; i++) await page.clock.fastForward(step)
}
async function drag(page: Page, dx: number, dy: number) {
  const x = (page.viewportSize()!.width - dx) * 0.5
  const y = (page.viewportSize()!.height - dy) * 0.5
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy)
  await page.mouse.up()
  await page.clock.fastForward(50)
}

// Jump only between isolated test locations. Each observation starts with the
// camera level, then uses the actual mouse, wheel or touch controls.
async function resumeAt(page: Page, pose: Pose, extra: Partial<Bloom> = {}) {
  await page.clock.resume()
  await page.locator('#return').click()
  await setSavedState(page, { pose, ...extra })
  await reopen(page)
  await expect(page.locator('#loading')).toBeHidden({ timeout: 40000 })
  await freeze(page)
}

async function snapshot(page: Page, id: string) {
  const img = page.locator('#' + id)
  await img.evaluate((el: HTMLImageElement) => el.decode())
  return img.evaluate((el: HTMLImageElement) => {
    const c = document.createElement('canvas').getContext('2d')!
    c.canvas.width = el.naturalWidth
    c.canvas.height = el.naturalHeight
    c.drawImage(el, 0, 0)
    const { width: w, height: h } = c.canvas
    const part = (x: number, y: number, width: number, height: number) => {
      const bytes = c.getImageData(x, y, width, height).data
      let sum = 0
      for (let i = 0; i < bytes.length; i++) sum = (Math.imul(31, sum) + bytes[i]) | 0
      return sum
    }
    return {
      w,
      h,
      scene: part(0, 0, w, h - 228),
      left: part(0, h - 208, 816, 196),
      middle: part(816, h - 208, 284, 196),
      right: part(1100, h - 208, 500, 196),
    }
  })
}

test('four animals by the creek, paused observation, field plates, restoration and optional photo prints', async ({
  page,
}, info) => {
  test.setTimeout(360000)
  const failures = errors(page)
  await begin(page)
  await freeze(page)
  const count = page.locator('#field-count')
  await page.keyboard.press('n')
  await expect(page.locator('#fieldbook')).toBeVisible()
  await capture(page, 'field-clues')
  await page.locator('#close-book').click()
  // Aim at the egret’s body, even when the ducks pass just behind it.
  await drag(page, 343, 25)
  await page.mouse.wheel(0, -360)
  await advance(page, 10)
  await expect(page.locator('#magnification')).toHaveText('1.9×')
  await expect(count).toHaveText('0 / 7')
  await page.mouse.wheel(0, -40)
  await advance(page, 5)
  await expect(page.locator('#field-text')).toContainText('백로 관찰 중')
  await capture(page, 'field-watch')
  await page.locator('#open-map').click()
  await advance(page, 1, 36000)
  await page.locator('#close-map').click()
  await advance(page, 4)
  await expect(count).toHaveText('0 / 7')
  await advance(page, 10)
  await expect(count).toHaveText('1 / 7')
  await capture(page, 'field-ink')
  await page.locator('#field-open').click()
  await expect(page.locator('#entry-name')).toHaveText('백로')
  await expect(page.locator('#entry-where')).toContainText('272.0')
  await page.locator('#entry-duck').click()
  await expect(page.locator('#entry-name')).toHaveText('두 줄의 물결')
  await page.locator('#entry-swallow').click()
  await expect(page.locator('#entry-name')).toHaveText('깃털 한 개')
  await page.locator('#close-book').click()
  await observeNext(page, 2)
  await page.locator('#zoom-level').click()
  await drag(page, -708, -8)
  await page.mouse.wheel(0, -400)
  await observeNext(page, 3)
  await advance(page, 5)
  await capture(page, 'field-salmon')
  await page.locator('#zoom-level').click()
  await drag(page, -296, -210)
  await page.mouse.wheel(0, -400)
  await observeNext(page, 4)
  await advance(page, 8)
  await capture(page, 'field-swallow')
  await page.locator('#field-open').click()
  for (const id of ['egret', 'duck', 'salmon', 'swallow']) {
    await page.locator('#entry-' + id).click()
    await expect(page.locator('#entry-where')).toContainText('가상정원')
    await capture(page, 'field-plate-' + id)
  }
  await expect(page.locator('#book-ribbon')).toBeVisible()
  await page.locator('#close-book').click()
  const before = await record(page)
  expect(Object.keys(before.notes ?? {}).sort()).toEqual(['duck', 'egret', 'salmon', 'swallow'])
  await resumeAt(page, { x: 193.5, z: 97, yaw: 0.688, pitch: 0.035 })
  expect((await record(page)).notes).toEqual(before.notes)
  await drag(page, 0, 410)
  await advance(page, 10)
  await expect(count).toHaveText('5 / 7')
  await resumeAt(page, { x: 208.4, z: 94.8, yaw: 3.13, pitch: 0.01 })
  await drag(page, 375, 0)
  await advance(page, 12)
  await expect(count).toHaveText('6 / 7')
  await resumeAt(page, { x: 263.83, z: 125.31, yaw: -1.44, pitch: -0.113 }, { site: sites[0] })
  expect((await record(page)).notes).toMatchObject(before.notes!)
  await drag(page, 0, -403)
  await advance(page, 10)
  await expect(count).toHaveText('6 / 7')
  await drag(page, 0, 403)
  await page.locator('#discover').click()
  await drag(page, 0, -403)
  await advance(page, 19)
  await expect(page.locator('#field-text')).toContainText('보라')
  await capture(page, 'field-light')
  await advance(page, 14)
  await expect(page.locator('#field-text')).toContainText('내 꽃')
  await capture(page, 'field-light-end')
  await advance(page, 12)
  await expect(count).toHaveText('7 / 7')
  await page.locator('#field-open').click()
  await page.locator('#entry-chime').click()
  await capture(page, 'field-complete')
  await page.locator('#close-book').click()
  await page.locator('#frame').click()
  await advance(page, 3)
  await page.locator('#shoot').click()
  await expect(page.locator('#preview')).toBeVisible()
  await expect(page.locator('#ribbon')).toBeVisible()
  await expect(page.locator('#ribbon')).toHaveAttribute('aria-pressed', 'false')
  const clean = await snapshot(page, 'result')
  await downloadPhoto(page, info.outputDir, 'field-photo.jpg')
  await page.locator('#ribbon').click()
  const decorated = await snapshot(page, 'result')
  expect(decorated.middle).not.toBe(clean.middle)
  expect({ ...decorated, middle: clean.middle }).toEqual(clean)
  await capture(page, 'field-print')
  await downloadPhoto(page, info.outputDir, 'field-ribbon.jpg')
  await page.locator('#ribbon').click()
  expect(await snapshot(page, 'result')).toEqual(clean)
  await page.locator('#again').click()
  await page.clock.resume()
  await reopen(page)
  await expect(count).toHaveText('7 / 7')
  const complete = await record(page)
  await page.locator('#return').click()
  await page.locator('#replay').click()
  await page.locator('#cancel').click()
  expect((await record(page)).notes).toEqual(complete.notes)
  await page.locator('#replay').click()
  await page.locator('#yes').click()
  await expect(count).toHaveText('0 / 7')
  await expect(page.locator('#mission-title')).toHaveText('조작 연습')
  const fresh = await record(page)
  expect(fresh.notes).toBeUndefined()
  expect(fresh.hash).toBe(complete.hash)
  expect(failures).toEqual([])
})

test('glass reflection, bridge direction, silent then audible chimes, and saved pavilion view', async ({
  page,
}) => {
  test.setTimeout(320000)
  const failures = errors(page)
  await page.addInitScript(() => {
    const partials: number[] = []
    Object.assign(window, { bellPeaks: () => partials })
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (when) {
      partials.push(this.frequency.value)
      start.call(this, when)
    }
  })
  await begin(page)
  await freeze(page)
  const count = page.locator('#field-count')
  await resumeAt(page, { x: 193.5, z: 97, yaw: -2.454, pitch: 0.035 })
  await advance(page, 9)
  await expect(count).toHaveText('0 / 7')
  await drag(page, 0, 410)
  await advance(page, 3)
  await capture(page, 'field-glint')
  await advance(page, 17)
  await expect(count).toHaveText('1 / 7')
  await capture(page, 'field-stars')
  await advance(page, 12)
  await expect(page.locator('#field-text')).toContainText('태화강 전망대')
  await capture(page, 'field-stars-end')
  await advance(page, 16)
  await expect(page.locator('#field-hint')).toBeHidden()
  await resumeAt(page, { x: 208.4, z: 94.8, yaw: 3.13, pitch: 0.01 })
  await advance(page, 7)
  await expect(count).toHaveText('1 / 7')
  await drag(page, 375, 0)
  await advance(page, 12)
  await expect(count).toHaveText('2 / 7')
  await capture(page, 'field-chime')
  const peaks = () => page.evaluate(() => Reflect.get(window, 'bellPeaks')() as number[])
  expect(await peaks()).toEqual([])
  await page.keyboard.press('n')
  await expect(page.locator('#entry-name')).toHaveText('풍경이 울린 자리')
  const print = () =>
    page.locator('#specimen canvas').evaluate((el: HTMLCanvasElement) => {
      const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
      return { ratio: el.width / el.height, reds: new Set(pixels.filter((_, i) => i % 4 === 0)).size }
    })
  const first = await print()
  expect(first.ratio).toBeGreaterThan(2)
  expect(first.reds).toBeGreaterThan(70)
  await capture(page, 'field-pavilion')
  await page.locator('#close-book').click()
  await advance(page, 24)
  await drag(page, -375, 0)
  await page.locator('#sound').click()
  await page.locator('#volume').press('PageUp')
  await page.keyboard.press('Escape')
  const before = await record(page)
  await drag(page, 375, 0)
  await advance(page, 14)
  expect((await peaks()).length).toBeGreaterThanOrEqual(12)
  expect((await record(page)).notes).toEqual(before.notes)
  await resumeAt(page, { x: 337, z: 80, yaw: 1.76, pitch: 0.153 })
  await page.locator('#field-open').click()
  await page.locator('#entry-chime').click()
  expect((await print()).reds).toBeGreaterThan(70)
  await capture(page, 'field-restored')
  await page.locator('#close-book').click()
  await advance(page, 3)
  await capture(page, 'field-gate')
  await expect(page.locator('#read-place')).toBeVisible()
  await page.locator('#read-place').click()
  await expect(page.locator('#place-card')).toContainText('십리대밭교')
  await capture(page, 'field-sign')
  expect(failures).toEqual([])
})

test('trunk and direction sign hide the egret until the observer steps aside', async ({ page }) => {
  test.setTimeout(270000)
  const failures = errors(page)
  await begin(page)
  await freeze(page)
  const poses = [
    { x: 269.111394, z: 93.28867, yaw: -2.986255, pitch: -0.08171 },
    { x: 278.53177, z: 101.185409, yaw: -1.729943, pitch: -0.072131 },
    // Centre the stationary torso. When the reticle is just to its right
    // a moving mallard can be closer to it than the unobstructed egret.
    { x: 270.6, z: 93.28867, yaw: -2.831841, pitch: -0.090074 },
  ]
  for (const [i, pose] of poses.entries()) {
    await resumeAt(page, pose)
    await page.mouse.wheel(0, -600)
    await advance(page, 13)
    await capture(page, ['field-board', 'field-trunk', 'field-clear'][i])
    if (i < 2) expect((await record(page)).notes?.egret).toBeUndefined()
    else expect((await record(page)).notes?.egret).toBeTruthy()
  }
  expect(failures).toEqual([])
})

test('flower lights wake a stationary grove even with no nearby wildlife or coins', async ({ page }) => {
  const failures = errors(page)
  await begin(page)
  await freeze(page)
  await resumeAt(page, { x: 332.25, z: 112.5, yaw: 2.4, pitch: 0 }, { site: sites[0], found: true })
  await advance(page, 8)
  await drag(page, 0, -354)
  // Sample only the garden, excluding the HUD and minimap. A note or a
  // caption alone is not evidence that WebGL drew the lights.
  async function violet() {
    const image = await page.screenshot({ clip: { x: 210, y: 185, width: 860, height: 300 } })
    return page.evaluate(async (bytes) => {
      const bitmap = new Image()
      bitmap.src = 'data:image/png;base64,' + bytes
      await bitmap.decode()
      const c = document.createElement('canvas').getContext('2d')!
      c.canvas.width = bitmap.width
      c.canvas.height = bitmap.height
      c.drawImage(bitmap, 0, 0)
      const data = c.getImageData(0, 0, bitmap.width, bitmap.height).data
      let total = 0
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2]
        if (b > 110 && b > g + 25 && r > g + 12) total++
      }
      return total
    }, image.toString('base64'))
  }
  await advance(page, 3)
  const leaves = await violet()
  await advance(page, 16)
  await expect(page.locator('#field-text')).toContainText('보라')
  await capture(page, 'field-quiet')
  expect(await violet()).toBeGreaterThan(leaves + 16)
  await advance(page, 18)
  await expect(page.locator('#field-text')).toContainText('내 꽃')
  expect(await violet()).toBeLessThanOrEqual(leaves + 8)
  expect(failures).toEqual([])
})

test.describe('pocket field book', () => {
  test.use({ viewport: { width: 568, height: 320 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  test('touch sightline to Taehwaru keeps the visitor on the bridge in all three looks', async ({ page }) => {
    const failures = errors(page)
    await begin(page)
    await freeze(page)
    const rail = { x: 353.5, z: 81.17, yaw: 0, pitch: -0.18 }
    await resumeAt(page, rail, { quest: { practice: ['walk', 'look', 'map'], coins: ['arch'] } })
    await advance(page, 1, 5100)
    const before = await record(page)
    const read = page.locator('#read-place')
    await expect(read).toContainText('태화루 안내판')
    await capture(page, 'hall-touch-turn')
    // The explanation and illustration remain available across rotations offline.
    await page.context().setOffline(true)
    await page.touchscreen.tap(284, 160)
    const card = page.locator('#place-card')
    await expect(card).toBeVisible()
    await expect(page.locator('#hall-more nav a')).toHaveCount(3)
    await expect(page.locator('#hall-more nav a').last()).toBeInViewport()
    expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    await capture(page, 'hall-touch-card')
    // The open dialog must remain readable on both portrait and square screens.
    for (const height of [568, 320]) {
      await page.setViewportSize({ width: 320, height })
      await advance(page, 1, 800)
      await expect(card).toBeVisible()
      await expect(page.locator('#close-place')).toBeInViewport({ ratio: 1 })
      expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
      await expect(card).toHaveJSProperty('open', true)
      if (height === 568) await capture(page, 'hall-touch-portrait')
    }
    await page.setViewportSize({ width: 568, height: 320 })
    await advance(page, 2)
    await expect(card).toBeVisible()
    await expect(page.locator('#place-name')).toHaveText('태화루')
    await expect(page.locator('#hall-more nav a').last()).toBeInViewport()
    await page.locator('#close-place').tap()
    await advance(page, 2)
    expect(await record(page)).toEqual(before)
    await read.tap()
    await page.locator('#face-hall').tap()
    await advance(page, 3, 1000)
    await expect(card).toBeHidden()
    await expect(read).toBeVisible()
    await expect(page.locator('#zoom-level')).toBeHidden()
    const after = await record(page)
    expect(after.pose.yaw).toBeCloseTo(bearing(rail, taehwaru))
    expect({ ...after, pose: { ...after.pose, yaw: rail.yaw, pitch: rail.pitch } }).toEqual(before)
    await capture(page, 'hall-touch')
    await page.context().setOffline(false)
    await page.locator('#open-map').tap()
    await capture(page, 'hall-touch-map')
    await page.locator('#close-map').tap()
    await advance(page, 2)
    for (const id of ['plain', 'ink', 'film']) {
      await page.locator('#choose-look').tap()
      await page.locator('#look-' + id).tap()
      await advance(page, 3, 480)
      await capture(page, 'hall-touch-' + id)
      expect(await record(page)).toEqual(after)
    }
    expect(failures).toEqual([])
  })
  test('touch zoom, rotation, observation and resuming the same quest', async ({ page }) => {
    const failures = errors(page)
    const cdp = await page.context().newCDPSession(page)
    const send = (
      type: 'touchStart' | 'touchMove' | 'touchEnd',
      ...touchPoints: { x: number; y: number; id: number }[]
    ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await begin(page)
    await freeze(page)
    const a = { x: 230, y: 164, id: 1 },
      b = { x: 310, y: 164, id: 2 }
    await send('touchStart', a)
    await send('touchMove', { ...a, x: 401, y: 176.5 })
    await send('touchEnd')
    await advance(page, 2)
    await send('touchStart', a)
    await send('touchStart', a, b)
    await send('touchMove', { ...a, x: 184 }, { ...b, x: 352 })
    await send('touchEnd')
    await advance(page, 4)
    await expect(page.locator('#field-text')).toContainText('백로')
    await capture(page, 'field-touch-watch')
    await page.setViewportSize({ width: 320, height: 568 })
    await advance(page, 2, 4800)
    await expect(page.locator('#zoom-level')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#field-open')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 568, height: 320 })
    await advance(page, 5)
    await expect(page.locator('#field-count')).toHaveText('0 / 7')
    // Resizing can deliver a late orientation event, which resets focus.
    // Step the paused browser clock until the two visible seconds elapse.
    await observeNext(page, 1)
    await page.locator('#field-open').tap()
    await expect(page.locator('#entry-name')).toHaveText('백로')
    await capture(page, 'field-touch')
    const before = await record(page)
    await page.locator('#entry-stars').tap()
    await expect(page.locator('#entry-note')).toContainText('유리 바닥')
    const fits = await page
      .locator('#fieldbook')
      .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight + 1)
    expect(fits).toBeTruthy()
    await page.locator('#close-book').tap()
    await page.locator('#zoom-level').tap()
    await advance(page, 4)
    expect(await record(page)).toEqual(before)
    await expect(page.locator('#task-count')).toHaveText('1 / 3')
    expect(failures).toEqual([])
  })
})
