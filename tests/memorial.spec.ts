import { test, expect, type Page } from '@playwright/test'
import { capture, downloadPhoto, errors, expectReachable, record, reopen, setSavedState } from './browser.ts'
import { sites } from '../src/world.ts'
import { places } from '../src/places.ts'
import { lessons } from '../src/journey.ts'
import { allIds, goldIds, newRecord, position, silkIds, type MemorialRecord } from '../src/memorial/plan.ts'

const site = sites.find((s) => s.id === 'sun')!
const pose = { x: site.x, z: site.z + 3.1, yaw: 0, pitch: -0.104 }
const quest = { practice: [...lessons], coins: places.map((p) => p.id) }
async function openWalk(page: Page, memorial?: MemorialRecord) {
  await page.goto('./')
  await page.locator('#begin').click()
  await page.getByLabel('노랑', { exact: true }).click()
  await page.locator('#art').click()
  await page.locator('#gradient').click()
  await page.getByLabel('분홍', { exact: true }).click()
  await page.getByLabel('보라', { exact: true }).click()
  await page.locator('#fill-empty').click()
  await page.locator('#plant').click()
  await expect(page.locator('#district')).not.toBeEmpty({ timeout: 40000 })
  await page.locator('#return').click()
  await setSavedState(page, { site, pose, quest, found: !!memorial, memorial })
  await reopen(page)
  await expect(page.locator('#loading')).toBeHidden({ timeout: 40000 })
}
test.use({ viewport: { width: 960, height: 540 } })
test('flower gate, clean postcard, first planting, map and round trip preserve both walks', async ({
  page,
}, info) => {
  if (process.env.FIELD_TRIP === '1') test.setTimeout(720000)
  const failures = errors(page)
  await openWalk(page)
  await expect(page.locator('#portal')).toBeHidden()
  const before = await record(page)
  await page.locator('#discover').click()
  await expect(page.locator('#portal')).toBeVisible()
  await expect(page.locator('#toast')).toBeHidden()
  await capture(page, 'mem-01-gate')
  await page.locator('#shoot').click()
  await downloadPhoto(page, info.outputDir, 'mem-02-photo.jpg')
  await page.locator('#again').click()
  await page.locator('#portal').click()
  await expect(page.locator('#mem-back')).toBeVisible({ timeout: 40000 })
  await expect(page.locator('#district')).toHaveText('삼산·여천매립장')
  await capture(page, 'mem-03-arrive')
  await page.keyboard.press('m')
  await expect(page.locator('#mem-options [data-coin]')).toHaveCount(1)
  await page.locator('#mem-hide').click()
  await page.keyboard.down('w')
  await expect(page.locator('#mem-film')).toBeVisible({ timeout: 30000 })
  await page.keyboard.up('w')
  await page.locator('#mem-pause').click()
  await expect(page.locator('#mem-pause')).toHaveAttribute('aria-label', '재생')
  await page.locator('#mem-skip').click()
  await expect(page.locator('#mem-article')).toBeVisible()
  await capture(page, 'mem-04-garden')
  await page.locator('#mem-next').click()
  await expect(page.locator('#site')).toContainText('금화 1/9')
  await page.locator('#open-map').click()
  await expect(page.locator('#mem-options [data-coin]:not(.done)')).toHaveCount(13)
  await capture(page, 'mem-05-map')
  await page.locator('[data-coin=ship]').click()
  await expect(page.locator('#mission-title')).toContainText('조선')
  await page.keyboard.down('w')
  await expect(page.locator('#mem-film')).toBeVisible({ timeout: 30000 })
  await page.keyboard.up('w')
  await expect(page.locator('#mem-article')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#mem-body')).toContainText('미포만')
  await capture(page, 'mem-06-ship')
  await page.locator('#mem-next').click()
  await expect(page.locator('#site')).toContainText('금화 2/9')
  await page.locator('#mem-back').click()
  await expect(page.locator('#portal')).toBeVisible()
  const after = await record(page)
  expect(after.hash).toBe(before.hash)
  expect(after.pose).toEqual(pose)
  expect(after.quest).toEqual(quest)
  expect(after.memorial?.earned).toEqual(['base', 'ship'])
  expect(after.memorial?.active).toBe(false)
  await page.locator('#portal').click()
  await expect(page.locator('#site')).toContainText('금화 2/9', { timeout: 40000 })
  await page.locator('#return').click()
  await reopen(page)
  await expect(page.locator('#site')).toContainText('금화 2/9')
  expect((await record(page)).memorial?.active).toBe(true)
  if (process.env.FIELD_TRIP === '1') await walkRemaining(page)
  expect(failures).toEqual([])
})

test('the ninth gold plants the original flower without requiring the five colours', async ({ page }) => {
  const failures = errors(page)
  const r = newRecord()
  r.earned = goldIds.slice(0, -1)
  Object.assign(r.pose, position.wind)
  await openWalk(page, r)
  await expect(page.locator('#mem-title')).toContainText('부유식')
  await expect(page.locator('#mem-article')).toBeVisible({ timeout: 35000 })
  await expect(page.locator('#mem-headline')).toContainText('바람개비')
  await capture(page, 'mem-07-wind')
  await page.locator('#mem-next').click()
  await expect(page.locator('#mem-title')).toContainText('우리가 피운')
  expect((await record(page)).memorial?.pending).toBe('finish')
  await page.locator('#mem-skip').click()
  await expect(page.locator('#mem-headline')).toContainText('내 꽃')
  await capture(page, 'mem-08-finish')
  const size = page.viewportSize()!
  await page.setViewportSize({ width: 390, height: 844 })
  await expectReachable(page.locator('#mem-article button:visible'), { left: 0, right: 0, top: 0, bottom: 0 })
  await expect(page.locator('#mem-headline')).toContainText('내 꽃')
  await capture(page, 'portrait-finish')
  await page.setViewportSize(size)
  await page.keyboard.press('Escape')
  await expect(page.locator('#site')).toContainText('금화 9/9')
  await page.locator('#mission').click()
  await expect(page.locator('[data-replay=finish]')).toBeVisible()
  await expect(page.locator('[data-replay=dance]')).toHaveCount(0)
  await page.locator('[data-coin=munsu]').click()
  await expect(page.locator('#mem-body')).toContainText('2001년')
  const stadium = () => page.screenshot({ clip: { x: 137, y: 158, width: 316, height: 204 } })
  const original = await stadium()
  await page.locator('#mem-dismiss').click()
  // HTMLDialogElement dispatches close asynchronously. Only the close
  // handler ends the shot and releases keyboard shortcuts to the garden.
  await expect(page.locator('#app')).not.toHaveAttribute('data-feature', 'munsu')
  // Switch in the garden before replaying the same still scene. In the
  // renderer a cached program can inherit the last look's uniform table.
  for (const key of ['1', '2']) {
    await page.keyboard.press(key)
    await expect(page.locator('#app')).toHaveAttribute('data-look', key === '1' ? 'plain' : 'film')
    await page.evaluate(
      () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
  }
  await page.locator('#mission').click()
  await page.locator('[data-coin=munsu]').click()
  await expect(page.locator('#mem-open-venue')).toBeVisible()
  await expect.poll(async () => (await stadium()).equals(original)).toBe(true)
  await capture(page, 'mem-venue-story')
  await page.locator('#mem-open-venue').click()
  await expect(page.locator('#mem-venue')).toBeVisible()
  await expect(page.locator('[data-venue=air]')).toHaveAttribute('aria-pressed', 'true')
  const centre = () => page.screenshot({ clip: { x: 148, y: 82, width: 666, height: 368 } })
  const aerial = await centre()
  await capture(page, 'mem-20-air')
  for (const name of ['gate', 'west', 'south', 'night']) {
    await page.locator('[data-venue=' + name + ']').click()
    await expect(page.locator('[data-venue=' + name + ']')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#mem-venue [aria-pressed=true]')).toHaveCount(1)
    await capture(page, 'mem-venue-' + name)
    expect((await centre()).equals(aerial)).toBe(false)
  }
  const lit = await centre()
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => (await centre()).equals(lit)).toBe(false)
  await page.locator('[data-venue=air]').click()
  // A stale shadow texture used to leave stripes across the pitch after dusk.
  expect((await centre()).equals(aerial)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#mem-open-venue')).toBeFocused()
  await page.locator('#mem-dismiss').click()
  await expect(page.locator('#mem-film')).toBeHidden()
  expect((await record(page)).memorial?.pending).toBeUndefined()
  expect(failures).toEqual([])
})

test('the fifth colour opens a replayable island dance independently of industry', async ({ page }) => {
  const failures = errors(page)
  const r = newRecord()
  r.earned = ['base', ...silkIds.filter((id) => id !== 'white')]
  Object.assign(r.pose, position.white)
  await openWalk(page, r)
  await expect(page.locator('#mem-title')).toContainText('처용무')
  const pause = page.locator('#mem-pause')
  const timeline = () => page.locator('#mem-time').evaluate((el) => el.style.transform)
  await pause.click()
  await expect(pause).toHaveAccessibleName('재생')
  const stopped = await timeline()
  await capture(page, 'mem-09-island')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(pause).toBeInViewport({ ratio: 1 })
  await expect(page.locator('#mem-caption')).toBeInViewport({ ratio: 1 })
  await page.evaluate(
    () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  )
  expect(await timeline()).toBe(stopped)
  await capture(page, 'portrait-island')
  await pause.click()
  await expect(pause).toHaveAccessibleName('일시 정지')
  await expect.poll(timeline).not.toBe(stopped)
  await page.locator('#mem-skip').click()
  await expect(page.locator('#mem-body')).toContainText('다섯 무용수')
  await expect(page.locator('#mem-next')).toBeInViewport({ ratio: 1 })
  await page.locator('#mem-next').click()
  await expect(page.locator('#site')).toContainText('금화 1/9  ·  오방색 5/5')
  await page.locator('#open-map').click()
  await expect(page.locator('[data-replay=finish]')).toHaveCount(0)
  await expect(page.locator('#mem-chart')).toBeInViewport({ ratio: 1 })
  await capture(page, 'portrait-atlas')
  await page.locator('[data-replay=mask]').click()
  await expect(page.locator('#mem-mask')).toBeVisible()
  await expectReachable(page.locator('#mem-mask button,#mem-model,#mem-turn'), {
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  })
  await capture(page, 'portrait-mask')
  const mask = (await page.locator('#mem-model').boundingBox())!
  await page.mouse.move(mask.x + mask.width / 2, mask.y + mask.height / 2)
  await page.mouse.down()
  await page.mouse.move(mask.x + mask.width / 3, mask.y + mask.height / 2)
  const angle = await page.locator('#mem-turn').inputValue()
  await page.setViewportSize({ width: 960, height: 540 })
  await expect(page.locator('#app')).toHaveCSS('height', '540px')
  await page.mouse.move(240, 190)
  await page.mouse.up()
  await expect(page.locator('#mem-turn')).toHaveValue(angle)
  await page.locator('[data-view=all]').click()
  await capture(page, 'mem-17-mask')
  await page.locator('[data-view=face]').click()
  await expect(page.locator('#mem-detail')).toContainText('미소')
  await capture(page, 'mem-18-face')
  await page.locator('[data-view=cap]').click()
  await expect(page.locator('#mem-detail')).toContainText('복숭아')
  const part = (await page.locator('#mem-model').boundingBox())!
  await page.mouse.move(part.x + part.width * 0.5, part.y + part.height * 0.43)
  await page.mouse.down()
  await page.mouse.move(part.x + part.width * 0.32, part.y + part.height * 0.39, { steps: 3 })
  await page.mouse.up()
  await expect(page.locator('#mem-turn')).not.toHaveValue('0')
  await capture(page, 'mem-19-hat')
  await page.keyboard.press('Escape')
  await expect(page.locator('#mem-atlas')).toBeVisible()
  await page.locator('[data-replay=dance]').click()
  await expect(page.locator('#mem-film')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#mem-next').click()
  expect((await record(page)).memorial?.earned).toEqual([...r.earned, 'white'])
  expect(failures).toEqual([])
})

// Continue from the shipyard on foot. E is the same 'face the next turn'
// control as on the HUD. The clock speeds up the walk, never the distance.
async function walkRemaining(page: Page) {
  await page.clock.install()
  await page.reload()
  await page.locator('#begin').click()
  await expect(page.locator('#site')).toContainText('금화 2/9')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2700)))
  await page.clock.fastForward(160)
  for (let i = 0; i < 431; i++) {
    if (await page.locator('#mem-film').isVisible()) {
      const shot = await page.locator('#app').getAttribute('data-feature')
      if (shot === 'dance') {
        for (let j = 0; j < 59; j++) {
          await page.clock.fastForward(350)
          if ([5, 12, 15, 16, 17, 29, 36, 43, 50, 52].includes(j)) await capture(page, 'mem-performance-' + j)
        }
      } else await page.locator('#mem-skip').click()
      await expect(page.locator('#mem-article')).toBeVisible()
      await capture(page, 'mem-tour-' + shot)
      await page.locator('#mem-next').click()
      await page.clock.fastForward(65)
      console.log('memorial visit', shot, (await record(page)).memorial?.earned.length)
      if (shot === 'dance') break
      continue
    }
    await page.keyboard.press('e')
    await page.keyboard.down('w')
    await page.clock.fastForward(180)
    await page.keyboard.up('w')
  }
  await page.clock.fastForward(600)
  await expect(page.locator('#mission-title')).toHaveText('메모리얼가든 완성')
  const result = (await record(page)).memorial
  expect(new Set(result?.earned)).toEqual(new Set(allIds))
  expect(result?.pending).toBeUndefined()
  await page.locator('#open-map').click()
  await expect(page.locator('#mem-options button.done')).toHaveCount(14)
  await capture(page, 'mem-tour-complete')
  await page.clock.resume()
}

test.describe('second walk on a small touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 740, height: 360 } })
  test('Munsu on touch, orientation changes, and returning to the unfinished story', async ({ page }) => {
    const failures = errors(page)
    const r = newRecord()
    r.earned = ['base']
    Object.assign(r.pose, position.munsu)
    await openWalk(page, r)
    // The short reveal may end before a tap arrives on a slow GPU.
    // Exercise its automatic transition here and the skip button on the paused film below.
    await expect(page.locator('#mem-title')).toHaveText('문수축구경기장')
    await expect(page.locator('#mem-article')).toBeVisible({ timeout: 35000 })
    await expect(page.locator('#mem-category')).toContainText('문수축구경기장')
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('#mem-open-yard')).toBeHidden()
    await expect(page.locator('#mem-open-venue')).toBeVisible()
    await expectReachable(page.locator('#mem-article button:visible'), {
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    })
    await capture(page, 'mem-venue-card')
    await page.locator('#mem-open-venue').tap()
    await page.locator('[data-venue=west]').tap()
    await capture(page, 'mem-venue-touch')
    await expectReachable(page.locator('#mem-venue button'), { left: 0, right: 0, top: 0, bottom: 0 })
    await page.setViewportSize({ width: 320, height: 568 })
    await expectReachable(page.locator('#mem-venue button'), { left: 0, right: 0, top: 0, bottom: 0 })
    await expect(page.locator('[data-venue=west]')).toHaveAttribute('aria-pressed', 'true')
    await capture(page, 'portrait-venue')
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('[data-venue=west]')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('[data-venue=south]').tap()
    await page.locator('[data-venue=night]').tap()
    await capture(page, 'mem-venue-night-touch')
    await page.locator('#mem-close-venue').tap()
    await expect(page.locator('#mem-article')).toBeVisible()
    expect((await record(page)).memorial?.pending).toBe('munsu')
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 2/9')
    expect((await record(page)).memorial?.earned).toEqual(['base', 'munsu'])
    expect(failures).toEqual([])
  })
  test('touch portal, movement pad, map target and orientation changes', async ({ page }) => {
    const failures = errors(page)
    await openWalk(page)
    await page.locator('#discover').tap()
    await expect(page.locator('#portal')).toBeVisible()
    await expect(page.locator('#toast')).toBeHidden()
    await page.setViewportSize({ width: 568, height: 320 })
    const canUse = (items: string) =>
      expectReachable(page.locator(items), { left: 0, top: 0, right: 0, bottom: 0 })
    await capture(page, 'mem-10-touch-gate')
    await canUse('#portal,#shoot,#frame')
    await page.locator('#portal').tap()
    await expect(page.locator('#district')).toHaveText('삼산·여천매립장', { timeout: 40000 })
    await capture(page, 'mem-11-touch-arrive')
    await canUse('#mem-aim,#mem-back,#pad,#mission,#open-map')
    await page.locator('#mem-aim').tap()
    const cdp = await page.context().newCDPSession(page)
    const pad = (await page.locator('#pad').boundingBox())!
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.1, id: 1 }],
    })
    await expect(page.locator('#mem-film')).toBeVisible({ timeout: 30000 })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.locator('#mem-pause').tap()
    await capture(page, 'mem-12-touch-base')
    const before = await record(page)
    expect(before.memorial?.earned).toEqual(['base'])
    await page.setViewportSize({ width: 320, height: 568 })
    await canUse('#mem-skip,#mem-pause')
    await expect(page.locator('#mem-pause')).toHaveAttribute('aria-label', '재생')
    await capture(page, 'mem-13-rotate')
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('#mem-pause')).toHaveAttribute('aria-label', '재생')
    expect((await record(page)).memorial).toEqual(before.memorial)
    await page.locator('#mem-skip').tap()
    await expect(page.locator('#mem-article')).toBeVisible()
    await capture(page, 'mem-14-touch-card')
    await canUse('#mem-next,#mem-dismiss')
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 1/9')
    await page.locator('#open-map').tap()
    await expect(page.locator('#mem-options [data-coin]')).toHaveCount(14)
    await capture(page, 'mem-15-touch-map')
    await page.locator('[data-coin=white]').tap()
    await expect(page.locator('#mem-atlas')).toBeHidden()
    await expect.poll(async () => (await record(page)).memorial?.target).toBe('white')
    await capture(page, 'mem-16-touch-route')
    await page.locator('#mem-back').tap()
    await expect(page.locator('#portal')).toBeVisible()
    expect(failures).toEqual([])
  })
})

test.describe('shipyard visit', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('inspect the LNG ship, operate the crane and return to the same coin', async ({ page }) => {
    test.setTimeout(240000)
    const failures = errors(page)
    const safe = { left: 0, right: 0, top: 0, bottom: 0 }
    const r = newRecord()
    r.earned = ['base']
    Object.assign(r.pose, position.ship)
    await openWalk(page, r)
    const article = page.locator('#mem-article')
    const visit = page.locator('#mem-yard')
    const rotate = async (width: number, height: number) => {
      await page.setViewportSize({ width, height })
      // visualViewport and the app's ResizeObserver can arrive a frame apart.
      await expect
        .poll(() => visit.evaluate((el) => [el.clientWidth, el.clientHeight]))
        .toEqual([width, height])
    }
    const open = page.locator('#mem-open-yard')
    const tab = (id: string) => visit.locator('[data-yard="' + id + '"]')
    const lift = visit.locator('#yard-lift')
    const hold = visit.locator('#yard-cut')
    const zoom = visit.locator('#yard-fit')
    const drag = visit.locator('.yard-drag')
    await expect(article).toBeVisible({ timeout: 40000 })
    await expect(page.locator('#mem-headline')).toContainText('말뫼의 눈물')
    await expect(page.locator('#mem-open-venue')).toBeHidden()
    await expectReachable(article.locator('button:visible'), safe)
    await expect.poll(async () => (await record(page)).memorial?.pending).toBe('ship')
    const before = await record(page)
    await capture(page, 'ship-card-portrait')
    await open.tap()
    await expect(visit).toBeVisible()
    await expect(tab('lng')).toHaveAttribute('aria-pressed', 'true')
    await expect(visit.locator('#yard-story')).toContainText('162°C')
    await expectReachable(visit.locator('button:visible'), safe)
    await capture(page, 'ship-portrait')

    // Two simultaneous touch points should operate only the inspection lens.
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx?: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          dx === undefined
            ? []
            : [
                { x: 195 - dx, y: 420, id: 1 },
                { x: 195 + dx, y: 420, id: 2 },
              ],
      })
    await touch('touchStart', 40)
    await touch('touchMove', 80)
    await touch('touchEnd')
    await expect(zoom).toHaveText('2.0×')
    await rotate(844, 390)
    await expect(zoom).toHaveText('2.0×')
    await zoom.tap()
    await expect(zoom).toHaveText('1.0×')
    await page.mouse.move(434, 196)
    await page.mouse.wheel(0, -70)
    await expect(zoom).toHaveText('1.2×')
    await page.keyboard.press('0')
    await expect(zoom).toHaveText('1.0×')
    await rotate(1280, 712)
    await visit.locator('#yard-clean').tap()
    await expect(visit.locator('footer')).toBeHidden()
    await capture(page, 'ship-sea')
    const first = await page.screenshot({ type: 'jpeg' })
    await page.mouse.move(380, 330)
    await page.mouse.down()
    await page.mouse.move(609, 420, { steps: 4 })
    await page.mouse.up()
    await expect(visit.locator('footer')).toBeHidden()
    expect((await page.screenshot({ type: 'jpeg' })).equals(first)).toBe(false)
    await page.keyboard.press('Escape')
    await expect(visit.locator('footer')).toBeVisible()
    await tab('deck').tap()
    await capture(page, 'ship-deck')
    await hold.tap()
    await expect(hold).toHaveAttribute('aria-pressed', 'true')
    await expect(visit.locator('#yard-story')).toContainText('단열재')
    await capture(page, 'ship-hold')
    await rotate(320, 568)
    await expectReachable(visit.locator('button:visible'), safe)
    await hold.tap()
    await expect(visit.locator('#yard-title')).toContainText('배관')
    await tab('bridge').tap()
    await expect(hold).toBeHidden()
    await expect(visit.locator('#yard-story')).toContainText('구명정')
    await rotate(1200, 680)
    await capture(page, 'ship-bridge')
    await tab('malmo').tap()
    await expect(visit.locator('#yard-story')).toContainText('해체비')
    await expect(lift).toBeHidden()
    await capture(page, 'ship-malmo')
    await tab('ulsan').tap()
    await capture(page, 'ship-down')
    await lift.tap()
    await expect(lift).toHaveAttribute('aria-pressed', 'true')
    await expect(lift).toHaveText('블록 내리기')
    await capture(page, 'ship-up')
    await rotate(568, 320)
    await expectReachable(visit.locator('button:visible'), safe)
    await rotate(320, 568)
    await expectReachable(visit.locator('button:visible'), safe)
    await expect(lift).toHaveAttribute('aria-pressed', 'true')
    await capture(page, 'ship-lift-phone')
    await lift.tap()
    await expect(lift).toHaveText('블록 올리기')
    await visit.locator('#yard-clean').tap()
    await drag.tap()
    await visit.locator('#yard-close').tap()
    await expect(open).toBeFocused()
    await expect(article).toBeVisible()
    const after = await record(page)
    expect(after.hash).toBe(before.hash)
    expect(after.memorial).toEqual(before.memorial)
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 2/9')
    await page.setViewportSize({ width: 980, height: 792 })
    await page.locator('#open-map').tap()
    await page.locator('[data-coin=ship]').tap()
    await expect(article).toBeVisible()
    expect((await article.boundingBox())!.x).toBeGreaterThan(490)
    await capture(page, 'ship-card-tablet')
    await open.tap()
    await expect(tab('lng')).toHaveAttribute('aria-pressed', 'true')
    await expect(zoom).toHaveText('1.0×')
    await page.keyboard.press('Escape')
    await expect(open).toBeFocused()
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 2/9')
    expect((await record(page)).memorial?.earned).toEqual(['base', 'ship'])
    expect(failures).toEqual([])
  })
})

test.describe('Pony in the industrial garden', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  test('inspect the Pony on pickup, rotate the screen and revisit it from the map', async ({ page }) => {
    const failures = errors(page)
    const r = newRecord()
    r.earned = ['base', 'ship']
    Object.assign(r.pose, position.car)
    await openWalk(page, r)
    const article = page.locator('#mem-article')
    const show = article.locator('#mem-open-car')
    const panel = page.locator('#mem-pony')
    const view = (id: string) => panel.locator('[data-pony="' + id + '"]')
    const scale = panel.locator('#pony-fit')
    const safe = { left: 0, top: 0, right: 0, bottom: 0 }
    await expect(show).toBeVisible({ timeout: 40000 })
    await expect(article.locator('#mem-open-yard')).toBeHidden()
    await expectReachable(article.locator('button:visible'), safe)
    await expect.poll(async () => (await record(page)).memorial?.pending).toBe('car')
    const before = await record(page)
    await show.tap()
    await expect(view('front')).toHaveAttribute('aria-pressed', 'true')
    await expectReachable(panel.locator('button:visible'), safe)
    await capture(page, 'pony-phone')
    await view('grille').tap()
    await expect(panel.locator('#pony-story')).toContainText('H와 D')
    await capture(page, 'pony-phone-grille')
    await panel.locator('#pony-plus').tap()
    await expect(scale).toHaveText('1.2×')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(panel).toHaveCSS('width', '844px')
    await expect(scale).toHaveText('1.2×')
    await expect(view('grille')).toHaveAttribute('aria-pressed', 'true')
    await expectReachable(panel.locator('button:visible'), safe)
    await page.keyboard.press('0')
    await expect(scale).toHaveText('1.0×')
    await page.setViewportSize({ width: 1280, height: 760 })
    await expect(panel).toHaveCSS('width', '1280px')
    for (const id of ['grille', 'angle', 'profile', 'rear', 'front']) {
      await view(id).tap()
      await expect(view(id)).toHaveAttribute('aria-pressed', 'true')
      await capture(page, 'pony-' + id)
    }
    await panel.locator('#pony-clean').tap()
    await expect(panel.locator('header')).toBeHidden()
    await capture(page, 'pony-alone')
    const first = await page.screenshot()
    // Compare the rendered face to the important regions in the 685 × 479
    // photograph. Align on the vehicle width and tyre contacts, not the UI.
    const regions = await page.evaluate(async (bytes) => {
      const bitmap = new Image()
      bitmap.src = 'data:image/png;base64,' + bytes
      await bitmap.decode()
      const c = document.createElement('canvas').getContext('2d')!
      c.canvas.width = 685
      c.canvas.height = 479
      c.drawImage(bitmap, 351 - 640 / 1.81, 429 - 724 / 1.81, 1280 / 1.81, 760 / 1.81)
      function sample(x: number, y: number, w: number, h: number) {
        const data = c.getImageData(x, y, w, h).data
        let pale = 0,
          red = 0,
          dark = 0
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
          if (r > 144 && g > 144 && b > 118) pale++
          if (r > 145 && r > g * 1.75 && g < 136) red++
          if (r < 80 && g < 80 && b < 80) dark++
        }
        return { pale, red, dark }
      }
      return {
        lamps: [168, 221, 484, 536].map((x) => sample(x - 20, 235, 40, 40)),
        badge: sample(337, 245, 30, 23),
        grille: sample(258, 244, 62, 25),
        plate: sample(314, 289, 74, 29),
      }
    }, first.toString('base64'))
    for (const lamp of regions.lamps) {
      expect(lamp.pale).toBeGreaterThan(260)
      expect(lamp.dark).toBeGreaterThan(30)
    }
    expect(regions.badge.pale).toBeGreaterThan(85)
    expect(regions.grille.dark).toBeGreaterThan(1000)
    expect(regions.plate.red).toBeGreaterThan(330)
    expect(regions.plate.pale).toBeGreaterThan(400)
    await page.mouse.move(580, 336)
    await page.mouse.down()
    await page.mouse.move(385, 386, { steps: 3 })
    await page.mouse.up()
    await expect.poll(async () => !(await page.screenshot()).equals(first)).toBe(true)
    await page.keyboard.press('Escape')
    await expect(panel.locator('header')).toBeVisible()
    await page.mouse.wheel(0, -75)
    await expect(scale).toHaveText('1.2×')
    await page.keyboard.press('Escape')
    await expect(show).toBeFocused()
    await capture(page, 'pony-story')
    const after = await record(page)
    expect(after.memorial).toEqual(before.memorial)
    expect(after.hash).toBe(before.hash)
    await article.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 3/9')
    for (const id of ['ship', 'car']) {
      await page.locator('#open-map').tap()
      await page.locator('[data-coin="' + id + '"]').tap()
      if (id === 'ship') {
        await expect(show).toBeHidden()
        await article.locator('#mem-open-yard').tap()
        await expect(page.locator('#yard-fit')).toHaveText('1.0×')
        await page.locator('#yard-close').tap()
      } else {
        await show.tap()
        await expect(scale).toHaveText('1.0×')
        await expect(view('front')).toHaveAttribute('aria-pressed', 'true')
        await panel.locator('#pony-close').tap()
      }
      await article.locator('#mem-next').tap()
    }
    expect((await record(page)).memorial?.earned).toEqual(['base', 'ship', 'car'])
    expect(failures).toEqual([])
  })
})

test.describe('night flight above the Ulsan works', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })

  test('the petrochemical coin unlocks a seekable flight and keeps the final flower and map replay', async ({
    page,
    context,
  }) => {
    const failures = errors(page)
    const r = newRecord()
    r.earned = goldIds.filter((id) => id !== 'petro')
    Object.assign(r.pose, position.petro)
    const downloads: string[] = []
    context.on('request', (req) => {
      if (req.url().endsWith('.mp4') && req.serviceWorker()) downloads.push(req.url())
    })
    await openWalk(page, r)
    const open = page.locator('#mem-open-flight')
    const panel = page.locator('#mem-flight')
    const player = page.locator('#flight-video')
    const play = page.locator('#flight-play')
    const clock = page.locator('#flight-clock')
    const safe = { top: 0, left: 0, right: 0, bottom: 0 }
    const current = () => player.evaluate((v: HTMLVideoElement) => v.currentTime)
    await expect(open).toBeVisible({ timeout: 40000 })
    await expect(page.locator('#mem-after')).toContainText('울남9경')
    await expect(page.locator('#mem-next')).toContainText('완성된 정원 보기')
    await expect(page.locator('#mem-open-car')).toBeHidden()
    await expectReachable(page.locator('#mem-article button:visible'), safe)
    await expect.poll(async () => (await record(page)).memorial?.pending).toBe('petro')
    const before = await record(page)
    await capture(page, 'works-story')
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    const savedFilms = () =>
      page.evaluate(async () =>
        (
          await Promise.all(
            (await caches.keys()).map(
              async (key) =>
                (await (await caches.open(key)).keys()).filter((req) => req.url.endsWith('.mp4')).length,
            ),
          )
        ).reduce((sum, n) => sum + n, 0),
      )
    expect(await savedFilms()).toBe(0)
    expect(downloads).toEqual([])
    await open.tap()
    await expect(panel).toBeVisible()
    await expect(play).toHaveAttribute('aria-label', '일시 정지')
    await expect.poll(current).toBeGreaterThan(0.1)
    await page.keyboard.press('Space')
    await expect(play).toHaveAttribute('aria-label', '재생')
    await expectReachable(panel.locator('button:visible,input'), safe)
    expect(
      await player.evaluate((v: HTMLVideoElement) => [
        v.duration,
        v.videoWidth,
        v.videoHeight,
        v.muted,
        v.playsInline,
      ]),
    ).toEqual([20, 1920, 1080, true, true])
    await expect.poll(savedFilms).toBe(1)
    const ranges = await player.evaluate(async (movie: HTMLVideoElement) => {
      const requests = ['bytes=0-1', 'bytes=2-5', 'bytes=-8']
      return Promise.all(
        requests.map(async (range) => {
          const res = await fetch(movie.currentSrc, { headers: { Range: range } })
          return [
            res.status,
            (await res.arrayBuffer()).byteLength,
            res.headers.get('content-range')?.split('/')[0],
          ]
        }),
      )
    })
    expect(ranges[0]).toEqual([206, 2, 'bytes 0-1'])
    expect(ranges[1]).toEqual([206, 4, 'bytes 2-5'])
    expect(ranges[2].slice(0, 2)).toEqual([206, 8])
    const source = await player.evaluate((movie: HTMLVideoElement) => movie.currentSrc)
    expect(downloads).toEqual([source])
    await capture(page, 'works-phone')
    const samples: string[] = []
    for (const [i, t] of [0, 6.5, 13.5].entries()) {
      const chapter = panel.locator('[data-flight]').nth(i)
      await chapter.tap()
      await expect(chapter).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(current).toBeCloseTo(t)
      await page.waitForFunction(() => {
        const video = document.querySelector<HTMLVideoElement>('#flight-video')!
        return video.readyState >= 2 && !video.seeking
      })
      // Check actual decoded frames. A poster or a repeated placeholder would
      // otherwise look like a working seek bar.
      samples.push(
        await player.evaluate((v: HTMLVideoElement) => {
          const c = document.createElement('canvas')
          c.width = 32
          c.height = 18
          c.getContext('2d')!.drawImage(v, 0, 0, 32, 18)
          return c.toDataURL()
        }),
      )
      if (i === 1) {
        await page.locator('#flight-fit').tap()
        await capture(page, 'works-fill')
        await page.locator('#flight-fit').tap()
        await page.setViewportSize({ width: 844, height: 390 })
        await expect(panel).toHaveCSS('width', '844px')
        await expectReachable(panel.locator('button:visible,input'), safe)
        await expect(clock).toHaveText('0:06 / 0:20')
        expect(await current()).toBeCloseTo(t)
        await capture(page, 'works-landscape')
      }
    }
    expect(new Set(samples).size).toBe(3)
    await panel.locator('#flight-clean').tap()
    await expect(panel.locator('header')).toBeHidden()
    await capture(page, 'works-harbour')
    await page.keyboard.press('Escape')
    await expect(panel.locator('header')).toBeVisible()
    await page.locator('#flight-seek').focus()
    await page.keyboard.press('End')
    await expect(clock).toHaveText('0:20 / 0:20')
    await play.tap()
    await expect.poll(current).toBeLessThan(4)
    await panel.locator('#flight-close').tap()
    await expect(open).toBeFocused()
    await expect(player).not.toHaveAttribute('src', /.+/)
    const after = await record(page)
    expect(after.memorial).toEqual(before.memorial)
    expect(after.hash).toBe(before.hash)
    await page.locator('#mem-next').tap()
    await expect(page.locator('#mem-headline')).toContainText('내 꽃')
    await expect(open).toBeHidden()
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 9/9')
    // With the connection gone, reopen the collected coin and decode again.
    await context.setOffline(true)
    await page.locator('#open-map').tap()
    await page.locator('[data-coin="petro"]').tap()
    await open.tap()
    await expect(play).toHaveAttribute('aria-label', '일시 정지')
    await expect.poll(current).toBeGreaterThan(0.15)
    await page.keyboard.press('Escape')
    await expect(open).toBeFocused()
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 9/9')
    expect((await record(page)).hash).toBe(before.hash)
    expect(failures).toEqual([])
    // Probe an impossible range after checking normal playback. The expected
    // 416 is reported by the browser as a console error and a failed response.
    const invalid = await page.evaluate(async (url) => {
      const res = await fetch(url, { headers: { Range: 'bytes=999999999-' } })
      return [res.status, res.headers.get('content-range')]
    }, source)
    expect(invalid).toEqual([416, expect.stringMatching(/^bytes \*\/\d+$/)])
  })
})

test.describe('when the film cannot be downloaded', () => {
  test.use({
    serviceWorkers: 'block',
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 568, height: 320 },
  })
  test('a missed download leaves the story and three stills available and can be retried', async ({
    page,
  }) => {
    const scriptErrors: string[] = []
    page.on('pageerror', (e) => scriptErrors.push(e.message))
    await page.route('**/*.mp4', (route) => route.abort('internetdisconnected'), { times: 1 })
    const r = newRecord()
    r.earned = ['base']
    Object.assign(r.pose, position.petro)
    await openWalk(page, r)
    await page.locator('#mem-open-flight').tap()
    const panel = page.locator('#mem-flight')
    const msg = page.locator('#flight-message')
    await expect(msg).toContainText('장면 사진')
    await expectReachable(panel.locator('button:visible'), { top: 0, left: 0, bottom: 0, right: 0 })
    const photo = panel.locator('#flight-still')
    const images = new Set<string>()
    for (const thumb of await panel.locator('[data-flight]').all()) {
      await thumb.tap()
      await expect(thumb).toHaveAttribute('aria-pressed', 'true')
      images.add(
        await photo.evaluate(async (img: HTMLImageElement) => {
          await img.decode()
          return img.currentSrc
        }),
      )
    }
    expect(images.size).toBe(3)
    await capture(page, 'works-unavailable')
    await panel.getByRole('button', { name: '다시 불러오기' }).tap()
    await expect(panel.locator('#flight-play')).toHaveAttribute('aria-label', '일시 정지')
    await expect(msg).toBeEmpty()
    await expect
      .poll(() => page.locator('#flight-video').evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThan(13.5)
    await page.locator('#flight-close').tap()
    await expect(page.locator('#mem-open-flight')).toBeFocused()
    await page.locator('#mem-next').tap()
    await expect(page.locator('#site')).toContainText('금화 2/9')
    expect(scriptErrors).toEqual([])
  })
})
