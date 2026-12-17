import { expect, test, type Page } from '@playwright/test'
import { places } from '../src/places.ts'
import { passable, trailTo } from '../src/walk.ts'
import { bearing, distance, sites, type Point } from '../src/world.ts'
import { capture, downloadPhoto, errors, expectReachable, record, reopen, setSavedState } from './browser.ts'

test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
const edges = { top: 0, right: 0, bottom: 0, left: 0 }

test('home-screen viewport fills the window while the editor, walking controls and map stay in reach', async ({
  page,
}) => {
  const failures = errors(page)
  // In a tab the toolbar consumes space. After opening the home-screen app,
  // a delayed visualViewport resize must not leave an empty strip.
  const measure = (height?: number, width?: number) =>
    page.evaluate(
      ({ height, width }) => {
        const viewport = window.visualViewport!
        for (const [name, value] of Object.entries({ height, width })) {
          if (value) Object.defineProperty(viewport, name, { configurable: true, value })
          else Reflect.deleteProperty(viewport, name)
        }
        viewport.dispatchEvent(new Event('resize'))
      },
      { height, width },
    )
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await measure(780)
  await expect(page.locator('#app')).toHaveCSS('height', '780px')
  // Ignore the previous landscape size while rotating back to portrait.
  await measure(390, 844)
  await expect(page.locator('#app')).toHaveCSS('height', '844px')
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await page.reload()
  const screen = await page.context().newCDPSession(page)
  const set = async (width: number, height: number, top = 0, bottom = 0, side = 0) => {
    const insets = { top, bottom, left: side, right: side }
    await page.setViewportSize({ width, height })
    await screen.send('Emulation.setSafeAreaInsetsOverride', { insets })
    await expect(page.locator('#app')).toHaveCSS('height', height + 'px')
    expect(await page.locator('#app').boundingBox()).toEqual({ x: 0, y: 0, width, height })
    return insets
  }
  const safe = await set(390, 844, 59, 34)
  await expect(page.locator('#open-install')).toBeHidden()
  await measure(780)
  await expect(page.locator('#app')).toHaveCSS('height', '844px')
  await measure()
  await expect(page.locator('meta[name=apple-mobile-web-app-status-bar-style]')).toHaveAttribute(
    'content',
    'black-translucent',
  )
  await expectReachable(page.locator('#begin,#utilities button:visible'), safe)
  await page.tap('#begin')
  await page.tap('#gradient')
  await page.tap('#fill-empty')
  const pixels = await page.locator('#art').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  for (const [w, h, t, b, s] of [
    [390, 844, 59, 34, 0],
    [320, 568, 20, 0, 0],
    [375, 620, 0, 0, 0],
    [360, 800, 36, 28, 0],
    [600, 600, 0, 0, 0],
    [768, 1024, 24, 20, 0],
    [844, 390, 0, 21, 47],
    [390, 844, 47, 34, 0],
  ]) {
    const insets = await set(w, h, t, b, s)
    await expectReachable(
      page.locator('#editor button:visible, #template-select:visible, #art, #utilities button:visible'),
      insets,
    )
    expect((await page.locator('#art').boundingBox())!.width).toBeGreaterThanOrEqual(w === h ? 200 : 230)
    await page.tap('#erase')
    await page.tap('#art')
    await expect(page.locator('#fill-count')).toHaveText('8 / 9')
    await page.tap('#undo')
    await page.tap('#gradient')
    expect(await page.locator('#art').evaluate((el) => (el as HTMLCanvasElement).toDataURL())).toBe(pixels)
  }
  await capture(page, 'portrait-insets')

  // The background still fills 844px when iOS reports only 780 visible pixels.
  // Test the bottom of each hit area, not just whether its centre can be tapped.
  await set(390, 844, 59, 34)
  await measure(780)
  const covered = 844 - 780
  const visible = { ...safe, bottom: covered + safe.bottom + 20 }
  await expectReachable(page.locator('#fill-empty,#plant,#colors button,#art'), visible)
  await capture(page, 'portrait-app-editor')
  await page.tap('#plant')
  await expect(page.locator('#district')).not.toBeEmpty({ timeout: 40000 })
  await expect(page.locator('#view')).toHaveCSS('height', '844px')
  const thumbs = page.locator('#pad,#open-map')
  await expectReachable(thumbs, visible)
  await capture(page, 'portrait-app-walk')
  await page.tap('#open-map')
  await expectReachable(page.locator('#map button:visible,#chart'), visible)
  await page.tap('#close-map')
  // A zero inset can arrive independently of the viewport during rotation.
  await screen.send('Emulation.setSafeAreaInsetsOverride', { insets: edges })
  await expectReachable(thumbs, { ...edges, bottom: covered + 44 })
  await measure()
  await expect(page.locator('#pad')).toHaveCSS('bottom', '44px')
  await set(844, 390, 0, 21, 47)
  await expect(page.locator('#open-map')).toHaveCSS('bottom', '21px')
  await set(390, 844, 59, 34)
  await expect(page.locator('#pad')).toHaveCSS('bottom', '54px')
  await expectReachable(thumbs, { ...safe, bottom: 54 })
  expect(failures).toEqual([])
})

// Use the real touch pad and the public path planner. Advance the browser clock
// a short step at a time so the normal collisions and pickups run at each turn.
async function touchWalk(page: Page) {
  const cdp = await page.context().newCDPSession(page)
  const step = (ms: number) => page.clock.fastForward(ms)
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchEnd',
    ...pts: { x: number; y: number; id: number }[]
  ) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts })
  const pad = (await page.locator('#pad').boundingBox())!
  const direction = (yaw: number) => ({
    id: 1,
    x: pad.x + pad.width * (0.5 + 0.41 * Math.sin(yaw)),
    y: pad.y + pad.height * (0.5 - 0.41 * Math.cos(yaw)),
  })
  async function practice() {
    const stick = direction(0),
      gaze = { x: 240, y: 344, id: 2 }
    await touch('touchStart', stick)
    await touch('touchStart', stick, gaze)
    await touch('touchMove', stick, { ...gaze, x: 296 })
    for (let i = 0; i < 4; i++) await step(112)
    await touch('touchEnd')
    await step(520)
    await expect(page.locator('#task-count')).toHaveText('2 / 3')
    const a = { x: 162, y: 364, id: 1 },
      b = { x: 226, y: 364, id: 2 }
    await touch('touchStart', a)
    await touch('touchStart', a, b)
    await touch('touchMove', { ...a, x: 78 }, { ...b, x: 310 })
    await touch('touchEnd')
    await step(62)
    await expect(page.locator('#magnification')).toHaveText('3.0×')
    await expectReachable(page.locator('#zoom-level,#field-open,#silver'), edges)
    await page.tap('#zoom-level')
    await expect(page.locator('#zoom-level')).toBeHidden()
  }
  async function walk(dest: Point) {
    const path = trailTo(dest)
    for (let leg = 0; leg < 48; leg++) {
      const { pose } = await record(page)
      if (distance(pose, dest) < 0.16) return
      const target = path(pose)
        .points.reverse()
        .find((pt) => distance(pose, pt) > 0.15 && passable(pose, pt))
      if (!target) throw Error('No passable leg to ' + JSON.stringify(dest))
      const time = (distance(pose, target) / 5.6) * 1000
      await touch('touchStart', direction(bearing(pose, target) - pose.yaw))
      const steps = Math.ceil(time / 170)
      for (let j = 0; j < steps; j++) await step(Math.round(time / steps))
      await touch('touchEnd')
      await step(520)
      expect(distance((await record(page)).pose, pose)).toBeGreaterThan(0.06)
    }
    throw Error('Could not reach ' + JSON.stringify(dest))
  }
  return { practice, walk, step }
}

test('a portrait touch walk from a colored flower to a vertical JPEG and the second garden', async ({
  page,
}, info) => {
  const full = process.env.FIELD_TRIP === '1'
  test.setTimeout(full ? 720000 : 210000)
  const failures = errors(page)
  await page.clock.install()
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await capture(page, 'portrait-home')
  await page.tap('#begin')
  await page.tap('[data-template=cherry]')
  await page.tap('#gradient')
  await page.getByLabel('분홍', { exact: true }).tap()
  await page.getByLabel('연보라', { exact: true }).tap()
  await page.tap('#fill-empty')
  await page.tap('#solid')
  await page.getByLabel('노랑', { exact: true }).tap()
  await page.tap('#art')
  await expect(page.locator('#fill-count')).toHaveText('6 / 6')
  await capture(page, 'portrait-color')
  await page.tap('#plant')
  await expect(page.locator('#district')).toHaveText('실개천 꽃길', { timeout: 35000 })
  const initial = await record(page)
  expect(initial.flower?.template).toBe('cherry')
  await expectReachable(
    page.locator('#return,#mission,#utilities button:visible,#field-open,#silver,#pad,#open-map'),
    edges,
  )
  await capture(page, 'portrait-walk')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 4000)))
  const { practice, walk, step } = await touchWalk(page)
  await step(90)
  await practice()
  await page.tap('#open-map')
  await expectReachable(page.locator('#map button:visible,#chart'), edges)
  await page.tap('#plus')
  await page.tap('#fit')
  await page.tap('#route-arch')
  await expect(page.locator('#route-arch')).toHaveAttribute('aria-pressed', 'true')
  await capture(page, 'portrait-coins')
  await page.tap('#close-map')
  await step(75)
  await step(500)
  expect((await record(page)).quest?.practice.sort()).toEqual(['look', 'map', 'walk'])
  if (full) {
    for (const id of ['arch', 'pavilion', 'milky', 'tower']) {
      const place = places.find((p) => p.id === id)!
      await walk(place.approach)
      expect((await record(page)).quest?.coins).toContain(id)
      console.log('touch pickup', id)
      await step(2650)
      if (id === 'arch') {
        await page.tap('#read-place')
        await expect(page.locator('#place-name')).toHaveText(place.name)
        await capture(page, 'portrait-sign')
        await page.tap('#close-place')
        await step(60)
      }
    }
    const { site, pose } = await record(page)
    expect(sites).toContainEqual(site)
    await page.tap('#open-map')
    await page.tap('#destination')
    await capture(page, 'portrait-map')
    await page.tap('#close-map')
    await step(80)
    const approach = trailTo(site!)(pose)
      .points.reverse()
      .find((pt) => distance(pt, site!) > 2.5 && distance(pt, site!) < 4.5 && passable(pt, site!))
    expect(approach).toBeDefined()
    await walk(approach!)
  } else {
    const site = sites.find((s) => s.id === 'sun')!
    await setSavedState(page, {
      site,
      pose: { x: site.x, z: site.z + 3.1, yaw: 0, pitch: -0.104 },
      quest: { practice: ['look', 'map', 'walk'], coins: places.map((p) => p.id) },
    })
    await page.clock.resume()
    await reopen(page)
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 3500)))
  }
  if (await page.locator('#face').isVisible()) await page.tap('#face')
  await step(90)
  await expectReachable(page.locator('#discover,#pad,#open-map'), edges)
  await page.tap('#discover')
  await page.tap('#frame')
  await step(80)
  await step(2500)
  await step(2800)
  await expectReachable(page.locator('#frame,#shoot,#portal,#pad,#open-map'), edges)
  const tips = (await page.locator('#tips').boundingBox())!
  const action = (await page.locator('.camera-actions').boundingBox())!
  expect(tips.y + tips.height).toBeLessThan(action.y)
  await capture(page, 'portrait-portal')
  await page.tap('#shoot')
  await expect(page.locator('#preview')).toBeVisible()
  await expectReachable(page.locator('#download,#again'), edges)
  const photoSize = () =>
    page.locator('#result').evaluate((el) => {
      const image = el as HTMLImageElement
      return [image.naturalWidth, image.naturalHeight]
    })
  expect(await photoSize()).toEqual([1600, 3691])
  await capture(page, 'portrait-preview')
  await downloadPhoto(page, info.outputDir, 'portrait-flower.jpg')
  await page.tap('#again')
  // The extra-long window would exceed a 4096px canvas with the footer.
  // Keep both the entire scene and its coordinates without stretching.
  await page.setViewportSize({ width: 320, height: 900 })
  await step(100)
  await expectReachable(page.locator('#frame,#shoot,#portal,#pad,#open-map'), edges)
  await page.tap('#shoot')
  await expect(page.locator('#preview')).toBeVisible()
  expect(await photoSize()).toEqual([Math.round((4096 * 1600) / (4500 + 228)), 4096])
  await page.tap('#again')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.clock.resume()
  await page.tap('#portal')
  await expect(page.locator('#district')).toHaveText('삼산·여천매립장', { timeout: 40000 })
  await expectReachable(page.locator('#mem-back,#mem-aim,#pad,#mission,#open-map'), edges)
  await capture(page, 'portrait-arrival')
  await page.tap('#open-map')
  await expectReachable(page.locator('#mem-hide,#mem-chart,[data-coin=base]'), edges)
  const atlas = page.locator('#mem-chart')
  const height = await atlas.evaluate((el) => el.clientHeight)
  const device = await page.context().newCDPSession(page)
  const tall = { ...edges, top: 59, bottom: 34 }
  await device.send('Emulation.setSafeAreaInsetsOverride', { insets: tall })
  await expect.poll(() => atlas.evaluate((el) => el.clientHeight)).toBeLessThan(height)
  await expect.poll(() => atlas.evaluate((el) => (el as HTMLCanvasElement).height - el.clientHeight)).toBe(0)
  await expectReachable(page.locator('#mem-hide,#mem-chart,[data-coin=base]'), tall)
  await page.tap('#mem-hide')
  const final = await record(page)
  expect(final.hash).toBe(initial.hash)
  expect(final.found).toBe(true)
  expect(final.memorial?.active).toBe(true)
  expect(failures).toEqual([])
})
