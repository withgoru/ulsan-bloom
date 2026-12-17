import { motifs, samhoView } from '../src/silver.ts'
import { places, type Place } from '../src/places.ts'
import { passable, trailTo } from '../src/walk.ts'
import { project } from '../src/map.ts'
import {
  bamboo,
  bearing,
  bounds,
  center,
  distance,
  inside,
  p,
  pavilion,
  sites,
  taehwaru,
  type Point,
} from '../src/world.ts'
import { test, expect, type Page } from '@playwright/test'
import type { Bloom } from '../src/storage.ts'

import { capture, record, setSavedState, errors, reopen, downloadPhoto, observeNext } from './browser.ts'

async function studio(page: Page) {
  await page.goto('./')
  await page.evaluate(() => document.fonts.ready)
  await capture(page, '01-home')
  await page.locator('#begin').click()
  await page.locator('#plant').click()
  await expect(page.locator('#toast')).toContainText('한 면 이상')
  await expect(page.locator('#editor')).toBeVisible()
}

async function colorFlower(page: Page) {
  await page.locator('#solid').click()
  await page.getByLabel('노랑', { exact: true }).click()
  await page.locator('#art').click()
  await page.locator('#gradient').click()
  await page.getByLabel('분홍', { exact: true }).click()
  await page.getByLabel('연보라', { exact: true }).click()
  await page.locator('#fill-empty').click()
  await page.getByLabel('되돌리기').click()
  await page.getByLabel('다시 실행').click()
  await expect(page.locator('#fill-count')).toHaveText('9 / 9')
  await capture(page, '02-drawing')
}

async function checkMap(page: Page) {
  const before = await record(page)
  await page.locator('#open-map').click()
  await expect(page.locator('#destination')).toContainText(before.site!.name)
  await capture(page, '04-map')
  await page.locator('#plus').click()
  const b = (await page.locator('#chart').boundingBox())!
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width * 0.35, b.y + b.height * 0.3)
  await page.mouse.up()
  await page.keyboard.down('w')
  await page.waitForTimeout(260)
  await page.keyboard.up('w')
  await page.locator('#fit').click()
  await page.locator('#close-map').click()
  await expect(page.locator('#map')).toBeHidden()
  await page.waitForTimeout(560)
  expect(await record(page)).toEqual(before)
}

// Older gardens contain a fixed location but no quest. Preserve the actual
// drawing so the PC and touch photo tests can exercise this upgrade path.
async function resumeGrove(page: Page) {
  const initial = await record(page)
  expect(initial.site).toBeUndefined()
  await page.evaluate(async (site) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ulsan-bloom')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('garden', 'readwrite'),
        store = tx.objectStore('garden')
      const req = store.get('current')
      req.onsuccess = () => {
        const row = req.result
        delete row.quest
        store.put({ ...row, site }, 'current')
      }
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  }, sites[0])
  await reopen(page)
  await expect(page.locator('#site')).toHaveText(sites[0].name)
  expect((await record(page)).hash).toBe(initial.hash)
}

test('gradient flower, 3D walk, map, discovery and downloaded JPEG', async ({ page }, testInfo) => {
  const failures = errors(page)
  await page.clock.install()
  await studio(page)
  await colorFlower(page)
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  await resumeGrove(page)
  await page.keyboard.press('1')
  await expect(page.locator('#look-name')).toHaveText('햇살 정원')
  const before = await record(page)
  expect(before.site!.id).toBe('grove')
  expect(before.found).toBe(false)
  expect(before.format).toBe('image/png')
  await expect(page.locator('#discover')).toBeHidden()
  await capture(page, '03-walk')
  await checkMap(page)
  await reopen(page)
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  expect(await record(page)).toEqual(before)
  // Use keyboard and drag events. Step browser time to decouple walk speed from software WebGL.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
  await page.clock.fastForward(40)
  const walk = async (count: number) => {
    await page.keyboard.down('w')
    for (let i = 0; i < count; i++) await page.clock.fastForward(120)
    await page.keyboard.up('w')
    await page.clock.fastForward(450)
  }
  await walk(39)
  await page.mouse.move(250, 342)
  await page.mouse.down()
  await page.mouse.move(878, 344)
  await page.mouse.up()
  await page.clock.fastForward(100)
  await page.clock.fastForward(250)
  await capture(page, '05-bamboo')
  await walk(14)
  await expect(page.locator('#arrival')).toBeVisible()
  expect(
    await page.locator('#arrival').evaluate((canvas) => {
      const el = canvas as HTMLCanvasElement
      const data = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
      let lit = 0
      for (let i = 3; i < data.length; i += 4) if (data[i] > 20) lit++
      return lit
    }),
  ).toBeGreaterThan(3000)
  await capture(page, '15-arrival')
  await page.clock.resume()
  await page.waitForTimeout(680)
  const after = await record(page)
  console.log('walk', after.pose, 'target', after.site)
  expect(after.pose.z).toBeGreaterThan(123)
  expect(after.pose.x).toBeLessThan(264.5)
  await expect(page.locator('#district')).toHaveText('십리대숲')
  await expect(page.locator('#discover')).toBeVisible()
  expect(after.greeted).toBe(true)
  expect(after.found).toBe(false)
  // A reload while nearby must not trigger a second greeting or count as discovery.
  await reopen(page)
  await expect(page.locator('#discover')).toBeVisible()
  await expect(page.locator('#arrival')).toBeHidden()
  expect((await record(page)).found).toBe(false)
  await capture(page, '06-flower')
  await page.mouse.click(881, 379)
  await expect(page.locator('#shoot')).toBeVisible()
  await page.locator('#frame').click()
  await page.waitForTimeout(600)
  await page.locator('#shoot').click()
  await expect(page.locator('#preview')).toBeVisible()
  await expect(page.locator('#ribbon')).toBeHidden()
  await capture(page, '07-preview')
  await downloadPhoto(page, testInfo.outputDir, 'taehwa-bloom.jpg')
  await page.locator('#again').click()
  const pose = (await record(page)).pose
  for (const look of ['film', 'ink']) {
    if (look === 'film') {
      await page.locator('#choose-look').click()
      await page.locator('#look-film').click()
      await expect(page.locator('#looks')).toBeHidden()
      await page.locator('#choose-look').click()
      await page.waitForTimeout(350)
      await capture(page, '16-palette')
      await page.keyboard.press('Escape')
    } else await page.keyboard.press('3')
    await expect(page.locator('#look-' + look)).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#shoot').click()
    await expect(page.locator('#preview')).toBeVisible()
    await downloadPhoto(page, testInfo.outputDir, 'taehwa-' + look + '.jpg')
    await page.locator('#again').click()
    expect((await record(page)).pose).toEqual(pose)
    await expect(page.locator('#arrival')).toBeHidden()
  }
  await reopen(page)
  await expect(page.locator('#look-name')).toHaveText('수묵 담채')
  await expect(page.locator('#shoot')).toBeVisible()
  const restored = await record(page)
  expect(restored.found).toBe(true)
  expect(restored.site).toEqual(before.site)
  expect(restored.hash).toEqual(before.hash)
  expect(failures).toEqual([])
})

test.describe('small landscape touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  test('touch coloring, simultaneous movement and view, rotation, map and restore', async ({ page }) => {
    const failures = errors(page)
    const cdp = await page.context().newCDPSession(page)
    type Finger = { x: number; y: number; id: number }
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: Finger[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const portrait = async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(page.locator('#app')).toHaveJSProperty('inert', false)
      await expect(page.locator('#app')).toHaveCSS('height', '844px')
    }
    const landscape = async () => {
      await page.setViewportSize({ width: 844, height: 390 })
      await expect(page.locator('#app')).toHaveCSS('height', '390px')
    }
    await page.goto('./')
    await page.locator('#begin').tap()
    const art = page.locator('#art')
    const bytes = () =>
      art.evaluate(async (el) => {
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        )
        const canvas = el as HTMLCanvasElement
        const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
        const hash = await crypto.subtle.digest('SHA-256', pixels)
        return [...new Uint8Array(hash)].join('-')
      })
    const blank = await bytes()
    const b = (await art.boundingBox())!
    const center = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }
    const tip = { ...center, y: b.y + b.height * 0.17 }
    await send('touchStart', tip)
    await send('touchMove', center)
    await send('touchMove', tip)
    await send('touchEnd')
    expect(await bytes()).toEqual(blank)
    await page.locator('#gradient').tap()
    await page.getByLabel('보라', { exact: true }).tap()
    await page.getByLabel('연보라', { exact: true }).tap()
    await page.locator('#fill-empty').tap()
    const sketch = await bytes()
    expect(sketch).not.toBe(blank)
    await page.locator('#solid').tap()
    await send('touchStart', tip)
    await portrait()
    await expect(art).toBeInViewport({ ratio: 1 })
    expect((await art.boundingBox())!.width).toBeGreaterThan(300)
    await capture(page, '08-portrait')
    await send('touchEnd')
    await landscape()
    expect(await bytes()).toEqual(sketch)
    await page.getByLabel('노랑', { exact: true }).tap()
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
    const marked = await bytes()
    expect(marked).not.toBe(sketch)
    await page.locator('#erase').tap()
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
    expect(await bytes()).not.toBe(marked)
    await page.getByLabel('되돌리기').tap()
    expect(await bytes()).toEqual(marked)
    await page.locator('#clear').tap()
    expect(await bytes()).toBe(blank)
    await page.locator('#undo').tap()
    expect(await bytes()).toEqual(marked)
    await page.locator('#erase').tap()
    await capture(page, '09-touch-drawing')
    await page.locator('#plant').tap()
    await expect(page.locator('#district')).toHaveText('실개천 꽃길')
    const before = await record(page)
    expect(before.site).toBeUndefined()
    expect(before.quest).toEqual({ practice: [], coins: [] })
    const a1 = { x: 370, y: 185, id: 1 },
      a2 = { x: 469, y: 185, id: 2 }
    await send('touchStart', a1)
    await send('touchStart', a1, a2)
    await send('touchMove', { ...a1, x: 238 }, { ...a2, x: 608 })
    await send('touchEnd')
    await expect(page.locator('#magnification')).toHaveText('3.0×')
    await page.locator('#zoom-level').tap()
    await expect(page.locator('#zoom-level')).toBeHidden()
    expect(await record(page)).toEqual(before)
    const pad = (await page.locator('#pad').boundingBox())!
    const left = { x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.19, id: 1 }
    const right = { x: 470, y: 154, id: 2 }
    await send('touchStart', left)
    await send('touchStart', left, right)
    await send('touchMove', left, { ...right, x: 511, y: 147 })
    await expect(page.locator('#task-count')).toHaveText('2 / 3')
    await expect(page.locator('#zoom-level')).toBeHidden()
    await capture(page, '10-two-fingers')
    await portrait()
    await send('touchEnd')
    await page.waitForTimeout(650)
    const stopped = await record(page)
    expect(stopped.pose.z).toBeGreaterThan(before.pose.z)
    expect(stopped.pose.yaw).toBeGreaterThan(before.pose.yaw + 0.05)
    expect(stopped.pose.pitch).toBeGreaterThan(before.pose.pitch)
    await landscape()
    await page.waitForTimeout(900)
    expect(await record(page)).toEqual(stopped)
    await page.locator('#open-map').tap()
    await capture(page, '11-touch-map')
    await page.locator('#plus').tap()
    await send('touchStart', right)
    await send('touchMove', { ...right, x: 350 })
    await send('touchEnd')
    await portrait()
    await expect(page.locator('#chart')).toBeInViewport({ ratio: 1 })
    await page.locator('#minus').tap()
    await landscape()
    await expect(page.locator('#map')).toBeVisible()
    await page.locator('#close-map').tap()
    await page.waitForTimeout(620)
    const learned = await record(page)
    expect(learned).toEqual({
      ...stopped,
      quest: { practice: [...stopped.quest!.practice, 'map'], coins: [] },
    })
    await reopen(page)
    await expect(page.locator('#mission')).toContainText('명소 코인 모으기')
    expect(await record(page)).toEqual(learned)
    await page.locator('#mission').tap()
    await page.locator('#collection button').last().tap()
    await expect(page.locator('#site')).toHaveText('태화강 전망대 코인')
    await expect(page.locator('#journal')).toBeHidden()
    const a = await page.locator('#portrait').getAttribute('src')
    await page.locator('#return').tap()
    await page.locator('#redraw').tap()
    await page.locator('#art').tap()
    await page.locator('#plant').tap()
    await page.locator('#cancel').tap()
    expect(await record(page)).toEqual(learned)
    await page.locator('#plant').tap()
    await page.locator('#yes').tap()
    await expect(page.locator('#garden')).toBeVisible()
    const second = await record(page)
    expect(second.hash).not.toEqual(stopped.hash)
    expect(await page.locator('#portrait').getAttribute('src')).not.toEqual(a)
    expect(second.site).toBeUndefined()
    expect(second.quest).toEqual({ practice: [], coins: [] })
    console.log('touch', stopped.pose, 'restarted', second.quest)
    expect(failures).toEqual([])
  })
  test('walk with the pad, find the flower, rotate the preview and save a JPEG', async ({
    page,
  }, testInfo) => {
    const failures = errors(page)
    const cdp = await page.context().newCDPSession(page)
    const finger = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
      })
    await page.clock.install()
    await page.goto('./')
    await page.locator('#begin').tap()
    await page.locator('#gradient').tap()
    await page.getByLabel('파랑', { exact: true }).tap()
    await page.getByLabel('하늘', { exact: true }).tap()
    await page.locator('#fill-empty').tap()
    await page.locator('#solid').tap()
    const paper = (await page.locator('#art').boundingBox())!
    const cx = paper.x + paper.width / 2,
      cy = paper.y + paper.height / 2
    await page.getByLabel('노랑', { exact: true }).tap()
    await expect(page.getByLabel('노랑', { exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.touchscreen.tap(cx, cy)
    await expect
      .poll(async () =>
        page
          .locator('#art')
          .evaluate((el) => [
            ...(el as HTMLCanvasElement).getContext('2d')!.getImageData(512, 512, 1, 1).data,
          ]),
      )
      .toEqual([255, 206, 49, 255])
    await capture(page, '12-touch-art')
    await page.locator('#plant').tap()
    await expect(page.locator('#district')).toHaveText('실개천 꽃길')
    await resumeGrove(page)
    const pad = (await page.locator('#pad').boundingBox())!
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
    await page.clock.fastForward(40)
    const hold = async (x: number, y: number, count: number) => {
      await finger('touchStart', pad.x + pad.width * x, pad.y + pad.height * y)
      for (let i = 0; i < count; i++) await page.clock.fastForward(120)
      await finger('touchEnd')
      await page.clock.fastForward(450)
    }
    await hold(0.5, 0.1, 39)
    await hold(0.9, 0.5, 14)
    await page.clock.resume()
    const near = await record(page)
    expect(near.site!.id).toBe('grove')
    expect(near.found).toBe(false)
    console.log('touch walk', near.pose)
    expect(near.greeted).not.toBe(true)
    await expect(page.locator('#arrival')).toBeHidden()
    await page.locator('#face').tap()
    await expect(page.locator('#arrival')).toBeVisible()
    await page.locator('#discover').tap()
    await expect(page.locator('#arrival')).toBeHidden()
    await expect(page.locator('#shoot')).toBeVisible()
    await page.waitForTimeout(2300)
    await capture(page, '13-touch-found')
    await page.locator('#shoot').tap()
    await expect(page.locator('#preview')).toBeVisible()
    const src = await page.locator('#result').getAttribute('src')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#result')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#download')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.locator('#result')).toHaveAttribute('src', src!)
    await capture(page, '14-touch-preview')
    await downloadPhoto(page, testInfo.outputDir, 'taehwa-touch.jpg')
    await page.locator('#again').tap()
    await expect(page.locator('#shoot')).toBeVisible()
    expect((await record(page)).found).toBe(true)
    expect(failures).toEqual([])
  })
})

test('a saved walk opens at home, offers a clean start, and all screens can change scenery', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('./')
  const select = async (look: string) => {
    await page.locator('#choose-look').click()
    await expect(page.locator('#looks')).toBeVisible()
    if (look === 'ink' && (await page.locator('#home').isVisible())) await capture(page, '35-backgrounds')
    await page.locator('#look-' + look).click()
    await expect(page.locator('#looks')).toBeHidden()
    await expect(page.locator('#look-' + look)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#app')).toHaveAttribute('data-look', look)
    const path = await page.locator('#app').evaluate((el) => getComputedStyle(el).backgroundImage)
    expect(path).toContain('/' + look + '.webp')
    await page.evaluate(
      async (url) => {
        const i = new Image()
        i.src = url
        await i.decode()
      },
      path.slice(5, -2),
    )
  }
  await expect(page.locator('#look-name')).toHaveText('강변 필름')
  await select('ink')
  await capture(page, '36-ink-home')
  await page.locator('#begin').click()
  await page.locator('#art').click()
  const png = () => page.locator('#art').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const drawing = await png()
  await select('plain')
  expect(await png()).toBe(drawing)
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  await expect(page.locator('#look-name')).toHaveText('햇살 정원')
  await select('film')
  await page.keyboard.press('m')
  await page.keyboard.press('Escape')
  const saved = await record(page)
  expect(saved.quest!.practice).toEqual(['map'])
  await page.evaluate(() => sessionStorage.setItem('bloom-screen', 'walk'))
  await page.reload()
  await expect(page.locator('#redraw')).toBeVisible()
  await expect(page.locator('#home')).toBeVisible()
  await expect(page.locator('#garden')).toBeHidden()
  await expect(page.locator('#look-name')).toHaveText('강변 필름')
  await capture(page, '37-resume')
  await page.setViewportSize({ width: 390, height: 320 })
  await page.locator('#redraw').click()
  expect(await png()).not.toBe(drawing)
  const overlap = await page.evaluate(() => {
    const nav = document.getElementById('utilities')!.getBoundingClientRect()
    return Array.from(document.querySelectorAll('.studio h2,.studio p')).some((el) => {
      const box = el.getBoundingClientRect()
      return box.right > nav.left && box.top < nav.bottom
    })
  })
  expect(overlap).toBe(false)
  await page.locator('#back').click()
  expect(await record(page)).toEqual(saved)
  await page.locator('#replay').click()
  await page.locator('#cancel').click()
  expect(await record(page)).toEqual(saved)
  await page.locator('#begin').click()
  await expect(page.locator('#task-count')).toHaveText('1 / 3')
  expect(await record(page)).toEqual(saved)
  expect(failures).toEqual([])
})

test('a browser rejecting Blob writes preserves the PNG bytes and can resume after collecting a silver coin', async ({
  page,
}) => {
  const failures = errors(page)
  // Exercise the WebKit private-context fallback in the Chromium suite too.
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'garden' && value.art instanceof Blob)
        throw new DOMException('Cannot store a Blob', 'DataCloneError')
      return put.call(this, value, key)
    }
  })
  await page.goto('./')
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  await expect.poll(async () => (await record(page)).format).toBe('bytes')
  const original = await record(page)
  const near = { ...motifs[0].approach, yaw: 0, pitch: 0 }
  await setSavedState(page, { pose: near })
  await reopen(page)
  await expect(page.locator('#silver-count')).toHaveText('1 / 8')
  await expect(page.locator('#toast')).toBeHidden()
  await page.locator('#open-map').click()
  await page.locator('#close-map').click()
  await expect.poll(async () => (await record(page)).quest?.practice).toEqual(['map'])
  await reopen(page)
  const saved = await record(page)
  expect(saved.hash).toBe(original.hash)
  expect(saved.silver).toEqual(['deer'])
  expect(saved.pose).toEqual(near)
  expect(saved.quest?.practice).toEqual(['map'])
  expect(failures).toEqual([])
})

test('blocked browser storage warns and permits an in-memory walk', async ({ page }) => {
  const failures = errors(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new DOMException('Storage is disabled', 'SecurityError')
      },
    })
  })
  await page.goto('./')
  await expect(page.locator('#toast')).toContainText('저장할 수 없어요')
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await page.locator('#plant').click()
  await expect(page.locator('#loading')).toBeHidden()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  await expect(page.locator('#toast')).toContainText('이 창을 닫기 전에')
  await page.locator('#open-map').click()
  await expect(page.locator('#toast')).toBeHidden()
  await expect(page.locator('#tips')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.locator('#return').click()
  await expect(page.locator('#begin')).toHaveText('산책 이어가기')
  await page.reload()
  await expect(page.locator('#begin')).toHaveText('꽃 색칠하기')
  expect(failures).toEqual([])
})

test('an obsolete map restores the original art without moving the saved flower', async ({ page }) => {
  const failures = errors(page)
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await page.locator('#plant').click()
  await expect(page.locator('#district')).not.toBeEmpty()
  await page.locator('#return').click()
  await setSavedState(page, { mapVersion: 0, site: { ...sites[0], x: 0, z: 0 }, found: true })
  const original = await record(page)
  await page.reload()
  await expect(page.locator('#begin')).toHaveText('내 꽃 복구하기')
  await expect(page.locator('#toast')).toContainText('지도가 바뀌었어요')
  await page.locator('#begin').click()
  const pixel = await page
    .locator('#art')
    .evaluate((el) => [...(el as HTMLCanvasElement).getContext('2d')!.getImageData(512, 512, 1, 1).data])
  expect(pixel).toEqual([243, 97, 131, 255])
  await page.locator('#plant').click()
  await page.locator('#cancel').click()
  expect(await record(page)).toEqual(original)
  await page.locator('#plant').click()
  await page.locator('#yes').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  const next = await record(page)
  expect(next.hash).toEqual(original.hash)
  expect(next.mapVersion).toBeGreaterThan(0)
  expect(next.found).toBe(false)
  expect(next.site).toBeUndefined()
  expect(next.quest).toEqual({ practice: [], coins: [] })
  expect(failures).toEqual([])
})

test('unavailable WebGL keeps the drawing and reports a recovery action', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
      apply(target, canvas, args) {
        return args[0] === 'webgl2' ? null : Reflect.apply(target, canvas, args)
      },
    })
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./')
  await page.locator('#begin').click()
  await page.locator('#art').click()
  const pixels = () => page.locator('#art').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const before = await pixels()
  await page.locator('#plant').click()
  await expect(page.locator('#toast')).toContainText('WebGL 2')
  await expect(page.locator('#editor')).toBeVisible()
  await expect(page.locator('#plant')).toBeEnabled()
  expect(await pixels()).toEqual(before)
  expect(errors).toEqual([])
})

test('square screens keep the guide and editor usable and release a held petal without filling it', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('./')
  await page.locator('#guide').click()
  await expect(page.locator('#help')).toBeVisible()
  const square = async () => {
    await page.setViewportSize({ width: 600, height: 600 })
    await expect(page.locator('#app')).toHaveCSS('height', '600px')
    await expect(page.locator('#app')).toHaveJSProperty('inert', false)
  }
  await square()
  await expect(page.locator('#help')).toBeVisible()
  await expect(page.locator('#close-help')).toBeInViewport({ ratio: 1 })
  await page.setViewportSize({ width: 920, height: 570 })
  await expect(page.locator('#help')).toBeVisible()
  await page.locator('#close-help').click()
  await page.locator('#begin').click()
  const art = page.locator('#art')
  const pixels = () => art.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await art.click()
  const drawn = await pixels()
  const b = (await art.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.17)
  await page.mouse.down()
  await square()
  await page.setViewportSize({ width: 920, height: 570 })
  await expect(art).toBeVisible()
  await page.mouse.up()
  expect(await pixels()).toEqual(drawn)
  expect(failures).toEqual([])
})

test('missing entry point or garden assets have a readable error state', async ({ page }) => {
  await page.route('**/assets/index-*.js', (route) => route.abort())
  await page.goto('./')
  await expect(page.locator('#boot-error')).toBeVisible()
  await page.unroute('**/assets/index-*.js')
  // A missing chunk is unavailable both to the page and to the worker warming the offline cache.
  await page.context().route('**/assets/scene-*.js', (route) => route.abort())
  await page.reload()
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await page.locator('#plant').click()
  await expect(page.locator('#toast')).toContainText('정원 자료')
  await expect(page.locator('#editor')).toBeVisible()
  await expect(page.locator('#undo')).toBeEnabled()
})

// Traverse a single live garden with the same mouse drags and W key a visitor
// uses. Read the saved pose after a leg. The test never writes a camera pose.
test('walk from the start through both quests, signs, hidden river visit and a random flower photo', async ({
  page,
}, testInfo) => {
  // The optional longer route uses the same core walk, unmodified saved
  // state and random planting. Both versions must get a normal postcard.
  const fieldTrip = process.env.FIELD_TRIP === '1'
  test.setTimeout(fieldTrip ? 900000 : 420000)
  const failures = errors(page)
  await page.clock.install()
  await page.goto('./')
  await page.locator('#begin').click()
  await colorFlower(page)
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  const tips = page.locator('#tips')
  await expect(tips).toContainText('WASD')
  await expect(tips).toHaveCSS('font-size', '28px')
  await capture(page, '22-practice')
  await expect(page.locator('#look-name')).toHaveText('강변 필름')
  const initial = await record(page)
  expect(initial.site).toBeUndefined()
  expect(initial.quest).toEqual({ practice: [], coins: [] })
  await page.keyboard.type('blue')
  await expect(page.locator('#fieldbook')).toBeHidden()
  await expect(page.locator('#riddle')).toBeHidden()
  await expect(page.locator('#mission-title')).toHaveText('조작 연습')
  await page.locator('#mission').click()
  await capture(page, '23-checklist')
  await page.locator('#close-journal').click()
  await page.mouse.move(630, 355)
  await page.mouse.wheel(0, -2800)
  await expect(page.locator('#magnification')).toHaveText('3.0×')
  await page.waitForTimeout(650)
  await capture(page, '24-zoom')
  await page.keyboard.press('m')
  await expect(page.locator('#destination')).toBeHidden()
  await expect(page.locator('#coin-key')).toBeHidden()
  await page.mouse.wheel(0, 1350)
  await page.keyboard.press('Escape')
  await expect(page.locator('#magnification')).toHaveText('3.0×')
  await page.mouse.wheel(0, 1900)
  await expect(page.locator('#zoom-level')).toBeHidden()
  expect((await record(page)).quest!.practice).toEqual(['map'])
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
  const step = (ms: number) => page.clock.fastForward(ms)
  await step(35)
  await step(4600)
  await expect(tips).toHaveCSS('font-size', '14px')
  await expect(tips).toBeVisible()
  await capture(page, '38-guide')
  const { walk, aim } = footsteps(page, step)
  const hold = async (seconds: number) => {
    for (let i = 0; i < seconds * 4; i++) await step(250)
  }
  const note = async (count: number, name: string, seconds: number) => {
    await observeNext(page, count)
    await hold(seconds)
    const notes = (await record(page)).notes ?? {}
    console.log('observed', count, Object.keys(notes))
    expect(notes).toHaveProperty(name)
    await capture(page, 'trail-' + name)
  }
  if (fieldTrip) {
    const watch = async (yaw: number, pitch: number) => {
      await page.keyboard.press('0')
      await aim(yaw, pitch)
      await page.mouse.move(640, 360)
      await page.mouse.wheel(0, -400)
      await step(50)
      await expect(page.locator('#magnification')).toHaveText('2.0×')
    }
    await watch(Math.PI + 0.8575, -0.1525)
    await note(1, 'egret', 1)
    await note(2, 'duck', 1)
    await watch(Math.PI - 0.9125, -0.1325)
    await note(3, 'salmon', 1)
    await watch(Math.PI - 1.6525, 0.3925)
    await note(4, 'swallow', 1.75)
    await page.keyboard.press('0')
    await step(50)
  }
  const stamps: string[] = []
  const visit = async (place: Place) => {
    await page.keyboard.press('m')
    await page.locator('#route-' + place.id).click()
    await expect(page.locator('#route-' + place.id)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#destination')).toHaveAttribute('aria-pressed', 'false')
    if (place.id === 'tower') await capture(page, '17-route')
    await page.keyboard.press('Escape')
    await step(50)
    if (place.id === 'arch') {
      await walk(p(332, 80))
      await aim(bearing((await record(page)).pose, place.approach), -0.064)
      await expect(page.locator('#task-count')).toHaveText('0 / 4')
      await capture(page, '25-coin')
      await page.keyboard.press('m')
      await expect(page.locator('#coin-key')).toContainText('0/4')
      await capture(page, '26-coin-map')
      await page.keyboard.press('Escape')
      await step(42)
    }
    await walk(place.approach)
    stamps.push(place.id)
    const picked = await record(page)
    expect(picked.quest!.coins).toEqual(stamps)
    expect(picked.hash).toBe(initial.hash)
    if (stamps.length < 4) expect(picked.site).toBeUndefined()
    else expect(sites).toContainEqual(picked.site)
    if (place.id === 'arch' || place.id === 'tower') {
      await expect(page.locator('#reward-title')).toContainText(place.name)
      await capture(page, place.id === 'arch' ? '27-pickup' : '29-plant')
    }
    await expect(page.locator('#read-title')).toContainText(place.name)
    await step(place.id === 'tower' ? 4650 : 2360)
    const { pose } = await record(page)
    await aim(bearing(pose, place.board), Math.atan2(-0.31, distance(pose, place.board)))
    await capture(page, place.id + '-board')
    if (place.id === 'pavilion') await page.keyboard.press('e')
    else if (place.id === 'milky') await page.locator('#read-place').click()
    else await page.mouse.click(640, 360)
    await expect(page.locator('#place-card')).toBeVisible()
    await expect(page.locator('#place-name')).toHaveText(place.name)
    await expect(page.locator('#hall-more')).toBeHidden()
    await expect(page.locator('#hall-address')).toBeHidden()
    await expect(page.locator('#face-hall')).toBeHidden()
    await expect(page.locator('#place-story')).toHaveText(place.story)
    await expect(page.locator('#place-detail')).toHaveText(place.detail)
    await capture(page, place.id + '-card')
    const stopped = await record(page)
    await page.keyboard.down('w')
    await step(360)
    if (place.id === 'tower') {
      await page.locator('#ascend').click()
      await step(42)
      await expect(page.locator('#district')).toContainText('옥상')
      await capture(page, '18-terrace')
      await page.keyboard.type('bluu')
      await expect(page.locator('#mission-title')).toHaveText('강 건너 십리대숲')
      await page.keyboard.press('Equal')
      await step(75)
      await expect(page.locator('#magnification')).toHaveText('1.2×')
      await page.keyboard.type('blue')
      await expect(page.locator('#fieldbook')).toBeHidden()
      await step(85)
      await expect(page.locator('#film-title')).toHaveText('별을 따라 헤엄치는 고래')
      await expect(page.locator('#zoom-level')).toBeHidden()
      await step(5350)
      await capture(page, '31-whale')
      await page.locator('#pause-film').click()
      const left = await page.locator('#film-time').innerText()
      await step(5500)
      await expect(page.locator('#film-time')).toHaveText(left)
      await page.locator('#pause-film').click()
      await page.keyboard.press('m')
      await expect(page.locator('#map')).toBeVisible()
      await step(22000)
      await page.keyboard.press('Escape')
      await step(60)
      await expect(page.locator('#film-time')).toHaveText(left)
      await step(3560)
      await capture(page, '41-close')
      await step(4140)
      await capture(page, '42-bridge')
      await step(5800)
      await step(41)
      await expect(page.locator('#cinema')).toBeHidden()
      await expect(page.locator('#mission-title')).toHaveText('강 건너 십리대숲')
      await expect(page.locator('#magnification')).toHaveText('1.2×')
      await page.keyboard.press('0')
      await page.keyboard.down('a')
      for (let i = 0; i < 4; i++) await step(133)
      await page.keyboard.up('a')
      await step(490)
      await page.locator('#descend').click()
    } else await page.keyboard.press('Escape')
    await step(690)
    await page.keyboard.up('w')
    await step(490)
    await expect(page.locator('#place-card')).toBeHidden()
    expect(await record(page)).toEqual(stopped)
  }
  await visit(places[0])
  await page.locator('#mission').click()
  await expect(page.locator('#collection .taken')).toHaveCount(1)
  await capture(page, '28-collection')
  await page.locator('#close-journal').click()
  const partial = await record(page)
  await page.clock.resume()
  await reopen(page)
  await expect(page.locator('#task-count')).toHaveText('1 / 4')
  await expect(page.locator('#site')).toHaveText('만회정 코인')
  expect(await record(page)).toEqual(partial)
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
  await step(50)
  await walk(p(346, 81))
  await expect(page.locator('#district')).toHaveText('십리대밭교')
  await expect(page.locator('#read-title')).toHaveText('태화루 바라보기')
  await page.keyboard.press('e')
  await step(65)
  await step(2470)
  await expect(page.locator('#place-card')).toBeHidden()
  await expect(page.locator('#read-place')).toBeHidden()
  await walk(p(353.5, 81.17))
  await aim(0, -0.18)
  await expect(page.locator('#read-title')).toHaveText('태화루 안내판')
  const reading = await record(page)
  await capture(page, 'hall-board')
  await page.mouse.click(640, 360)
  await expect(page.locator('#place-card')).toBeVisible()
  await expect(page.locator('#place-name')).toHaveText('태화루')
  await expect(page.locator('#place-area')).toContainText('북쪽 난간')
  await expect(page.locator('#place-story')).toContainText('황룡연')
  await expect(page.locator('#place-detail')).toContainText('997년')
  await expect(page.locator('#hall-more')).toContainText('2014년')
  await expect(page.locator('#hall-address')).toBeVisible()
  await expect(page.locator('#ascend')).toBeHidden()
  const links = page.locator('#hall-more nav a[target="_blank"][rel~="noopener"]')
  expect(await links.evaluateAll((items: HTMLAnchorElement[]) => items.map((a) => a.href))).toEqual([
    'https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=686d16cd-bfca-4abc-8b4b-6e3db9e1ee03',
    'https://db.history.go.kr/id/kr_003r_0180_0020_0010',
    'https://www.grandculture.net/ulsan/toc/GC80010125',
  ])
  await capture(page, 'hall-card')
  await page.keyboard.press('Escape')
  await step(500)
  expect(await record(page)).toEqual(reading)
  await walk(p(352, 79.65))
  await expect(page.locator('#read-title')).toHaveText('태화루 안내판')
  const rail = await record(page)
  await capture(page, 'hall-turn')
  await page.keyboard.press('e')
  await page.locator('#face-hall').click()
  await step(65)
  await step(2470)
  const northeast = await record(page)
  expect(northeast.pose.yaw).toBeCloseTo(bearing(rail.pose, taehwaru))
  expect(northeast.pose.pitch).toBeGreaterThan(0)
  expect({ ...northeast, pose: { ...northeast.pose, yaw: rail.pose.yaw, pitch: rail.pose.pitch } }).toEqual(
    rail,
  )
  await expect(page.locator('#place-card')).toBeHidden()
  await expect(page.locator('#read-place')).toBeVisible()
  await expect(page.locator('#zoom-level')).toBeHidden()
  await capture(page, 'hall-walk')
  await page.mouse.move(640, 360)
  await page.mouse.wheel(0, -840)
  await step(64)
  await step(470)
  await expect(page.locator('#magnification')).toHaveText('3.0×')
  await capture(page, 'hall-zoom')
  await page.keyboard.press('e')
  await page.locator('#face-hall').click()
  await step(80)
  await expect(page.locator('#magnification')).toHaveText('3.0×')
  await page.keyboard.press('m')
  await capture(page, 'hall-map')
  await page.keyboard.press('Escape')
  await step(80)
  await expect(page.locator('#magnification')).toHaveText('3.0×')
  expect(await record(page)).toEqual(northeast)
  await page.keyboard.press('0')
  await step(62)
  await visit(places[2])
  await walk(pavilion)
  await expect(page.locator('#district')).toHaveText('만회정')
  await capture(page, '19-porch')
  if (fieldTrip) {
    await aim(Math.atan2(-0.8, -0.6), 0.01)
    await note(5, 'chime', 1.25)
  }
  await visit(places[1])
  if (fieldTrip) {
    await walk(places[1].center)
    await aim(-2.454, -0.97)
    await note(6, 'stars', 3.5)
    await hold(2.75)
    await expect(page.locator('#field-text')).toContainText('전망대')
  }
  await visit(places[3])
  await page.keyboard.press('m')
  await page.locator('#destination').click()
  await expect(page.locator('#destination')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await step(60)
  await expect(page.locator('#mission-title')).toHaveText('내 꽃을 찾아보세요')
  const final = await record(page)
  expect(final.site).toBeDefined()
  expect(final.hash).toEqual(initial.hash)
  expect(final.found).toBe(false)
  const target = final.site!
  await page.keyboard.press('m')
  await expect(page.locator('#destination')).toContainText(target.name)
  await capture(page, '32-flower-map')
  await page.keyboard.press('Escape')
  await step(48)
  const approach = trailTo(target)(final.pose)
    .points.reverse()
    .find((pt) => distance(pt, target) > 2.5 && distance(pt, target) < 4.5 && passable(pt, target))
  expect(approach).toBeDefined()
  await walk(approach!)
  const end = (await record(page)).pose
  await aim(bearing(end, target), Math.atan2(-0.51, distance(end, target)))
  await expect(page.locator('#discover')).toBeVisible()
  await page.locator('#discover').click()
  await page.locator('#frame').click()
  await step(540)
  await step(2100)
  await expect(page.locator('#portal')).toBeVisible()
  await capture(page, '33-quest-end')
  await page.locator('#shoot').click()
  await expect(page.locator('#preview')).toBeVisible()
  await downloadPhoto(page, testInfo.outputDir, 'taehwa-quest.jpg')
  if (fieldTrip) {
    await page.locator('#ribbon').click()
    await expect(page.locator('#ribbon')).toHaveAttribute('aria-pressed', 'true')
    await downloadPhoto(page, testInfo.outputDir, 'trail-print.jpg')
  }
  await page.locator('#again').click()
  await page.clock.resume()
  await reopen(page)
  await expect(page.locator('#shoot')).toBeVisible()
  let saved = await record(page)
  expect(saved.found).toBe(true)
  expect(saved.site).toEqual(target)
  expect(saved.hash).toEqual(initial.hash)
  console.log('quest completed', saved.site, saved.quest)
  // The real four-coin run must open the gate after a reload as well.
  // No pose, placement or progress is written by this test.
  await page.locator('#portal').click()
  await expect(page.locator('#site')).toContainText('금화 0/9', { timeout: 40000 })
  await page.locator('#mem-back').click()
  await expect(page.locator('#portal')).toBeVisible()
  const back = await record(page)
  expect(back.pose).toEqual(saved.pose)
  expect(back.site).toEqual(saved.site)
  expect(back.hash).toEqual(initial.hash)
  expect(back.memorial?.active).toBe(false)
  saved = back
  if (fieldTrip) {
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
    await step(50)
    // Walk around the foreground flower rather than through its stem.
    if (target.id === 'willow') await walk(p(229, 87))
    if (!inside(saved.pose, bamboo)) await walk(p(263.83, 125.31))
    await aim(-1.44, 0.89)
    await note(7, 'glow', 3.25)
    await hold(3.25)
    await expect(page.locator('#field-text')).toContainText(target.name)
    await capture(page, 'trail-direction')
    await page.keyboard.press('n')
    await expect(page.locator('#book-count')).toHaveText('7 / 7')
    await page.locator('#entry-chime').click()
    await capture(page, 'trail-book')
    await page.locator('#close-book').click()
    saved = await record(page)
    expect(saved.site).toEqual(target)
    expect(saved.hash).toEqual(initial.hash)
    await page.clock.resume()
  }
  await page.locator('#return').click()
  await page.locator('#replay').click()
  await page.locator('#cancel').click()
  expect(await record(page)).toEqual(saved)
  await page.locator('#replay').click()
  await page.locator('#yes').click()
  await expect(page.locator('#mission-title')).toHaveText('조작 연습')
  const restarted = await record(page)
  expect(restarted.site).toBeUndefined()
  expect(restarted.hash).toBe(initial.hash)
  expect(restarted.memorial).toBeUndefined()
  expect(restarted.quest).toEqual({ practice: [], coins: [] })
  expect(failures).toEqual([])
})

test.describe('touch signs and routes', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  test('select a map pin, read the board, rotate and change the style on the terrace', async ({ page }) => {
    const failures = errors(page)
    await page.goto('./?look=film')
    await page.locator('#begin').tap()
    await page.locator('#art').tap()
    await page.locator('#plant').tap()
    await expect(page.locator('#district')).toHaveText('실개천 꽃길')
    await expect(page.locator('#look-name')).toHaveText('강변 필름')
    await page.locator('#open-map').tap()
    const rect = (await page.locator('#chart').boundingBox())!
    const place = places[0]
    const pin = project(
      place.center,
      center,
      rect.width,
      rect.height,
      Math.min(rect.width / bounds.width, rect.height / bounds.height),
    )
    await page.touchscreen.tap(rect.x + pin.x, rect.y + pin.z)
    await expect(page.locator('#route-arch')).toHaveAttribute('aria-pressed', 'true')
    await page.setViewportSize({ width: 390, height: 320 })
    await expect(page.locator('#route-tower')).toBeInViewport({ ratio: 1 })
    expect(await page.locator('#routes').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    await page.locator('#route-tower').tap()
    await expect(page.locator('#route-tower')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#route-arch').tap()
    await page.setViewportSize({ width: 844, height: 390 })
    await page.locator('#close-map').tap()
    await expect(page.locator('#mission-title')).toContainText('조작 연습')
    // This test isolates the phone controls from the full inter-district walk.
    // Restore a saved approach to the tower, keeping the original user's art.
    const { board, approach } = places[3]
    const pose = {
      ...approach,
      yaw: bearing(approach, board),
      pitch: Math.atan2(-0.31, distance(approach, board)),
    }
    await setSavedState(page, { pose })
    await reopen(page)
    await expect(page.locator('#read-place')).toBeVisible()
    const before = await record(page)
    await page.touchscreen.tap(422, 195)
    await expect(page.locator('#place-name')).toHaveText('태화강 전망대')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#place-card')).toBeVisible()
    await expect(page.locator('#ascend')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('#place-card')).toBeVisible()
    const overflow = await page.locator('#place-card').evaluate((e) => e.scrollHeight - e.clientHeight)
    expect(overflow).toBeLessThan(2)
    await capture(page, '20-touch-card')
    await page.locator('#ascend').tap()
    await expect(page.locator('#pad')).toBeHidden()
    await expect(page.locator('#district')).toHaveText('태화강 전망대 옥상')
    await page.locator('#riddle').tap()
    await capture(page, '30-riddle')
    const key = async (letter: string) =>
      page.locator('#code-keys').getByRole('button', { name: letter, exact: true }).tap()
    for (const letter of 'BULL') await key(letter)
    await expect(page.locator('#riddle-hint')).toContainText('다른 색')
    for (const letter of 'BLUE') await key(letter)
    await expect(page.locator('#cipher')).toBeHidden()
    await expect(page.locator('#film-title')).toHaveText('별을 따라 헤엄치는 고래')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#cinema')).toBeVisible()
    await expect(page.locator('#pause-film')).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('#cinema')).toBeVisible()
    await page.locator('#pause-film').tap()
    await page.locator('#sound').tap()
    await page.locator('#volume').tap({ position: { x: 76, y: 22 } })
    expect(Number(await page.locator('#volume').inputValue())).toBeGreaterThan(10)
    await page.locator('#sound').tap()
    await page.locator('#pause-film').tap()
    await expect(page.locator('#film-time')).toContainText(/0:0[5-8]/)
    await capture(page, '34-touch-pod')
    await page.locator('#skip-film').tap()
    await expect(page.locator('#cinema')).toBeHidden()
    await page.locator('#descend').tap()
    await expect(page.locator('#riddle')).toBeHidden()
    await page.locator('#read-place').tap()
    await page.locator('#ascend').tap()
    await expect(page.locator('#river-label')).toHaveText('강의 암호')
    await page.locator('#choose-look').tap()
    await page.locator('#look-ink').tap()
    await expect(page.locator('#look-name')).toHaveText('수묵 담채')
    await expect(page.locator('#looks')).toBeHidden()
    await capture(page, '21-touch-terrace')
    await page.locator('#descend').tap()
    await expect(page.locator('#read-place')).toBeVisible()
    await expect(page.locator('#pad')).toBeVisible()
    expect(await record(page)).toEqual(before)
    expect(failures).toEqual([])
  })
})

test('silent start, desktop and touch volume, with one audio bus and native range keys', async ({
  browser,
}) => {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      hasTouch: mobile,
      isMobile: mobile,
      viewport: mobile ? { width: 568, height: 320 } : { width: 1280, height: 720 },
    })
    const failures = errors(page)
    // Inspect the real Web Audio signal path, including the slider's ramp.
    await page.addInitScript(() => {
      const nodes: GainNode[] = []
      Object.assign(window, { busLevel: () => nodes[0]?.gain.value ?? -1 })
      const create = AudioContext.prototype.createGain
      AudioContext.prototype.createGain = function () {
        const node = create.call(this)
        nodes.push(node)
        return node
      }
    })
    const level = () => page.evaluate(() => Reflect.get(window, 'busLevel')() as number)
    await page.goto('./')
    const toggle = page.locator('#sound'),
      slider = page.locator('#volume')
    if (mobile) await toggle.tap()
    else await toggle.click()
    await expect(slider).toHaveValue('0')
    expect(await level()).toBe(-1)
    if (mobile) await slider.tap({ position: { x: 82, y: 22 } })
    else {
      await slider.press('End')
      await expect.poll(level).toEqual(1)
      for (let i = 0; i < 4; i++) await slider.press('PageDown')
    }
    const percent = Number(await slider.inputValue())
    expect(percent).toBeGreaterThan(0)
    expect(percent).toBeLessThan(100)
    await expect(page.locator('#volume-value')).toHaveText(percent + '%')
    await expect.poll(level).toBeCloseTo((percent / 100) ** 1.6, 4)
    await capture(page, mobile ? '40-touch-volume' : '39-volume')
    await slider.press('Home')
    await expect.poll(level).toBe(0)
    await page.keyboard.press('Escape')
    await expect(slider).toBeHidden()
    await toggle.click()
    await page.locator('#choose-look').click()
    await expect(slider).toBeHidden()
    await expect(page.locator('#looks')).toBeVisible()
    await page.reload()
    await toggle.click()
    await expect(slider).toHaveValue('0')
    expect(await level()).toBe(-1)
    expect(failures).toEqual([])
    await page.close()
  }
})

function footsteps(page: Page, step: (ms: number) => Promise<void>) {
  const aim = async (yaw: number, pitch: number) => {
    const pose = (await record(page)).pose
    const d = yaw - pose.yaw
    const dx = Math.atan2(Math.sin(d), Math.cos(d)) / 0.0025
    const dy = (pose.pitch - pitch) / 0.0025
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx) / 860, Math.abs(dy) / 380)))
    for (let i = 0; i < n; i++) {
      await page.mouse.move(640 - dx / n / 2, 360 - dy / n / 2)
      await page.mouse.down()
      await page.mouse.move(640 + dx / n / 2, 360 + dy / n / 2)
      await page.mouse.up()
    }
    await step(63)
    await step(480)
  }
  const walk = async (destination: Point) => {
    const route = trailTo(destination)
    for (let leg = 0; leg < 48; leg++) {
      const { pose } = await record(page)
      if (distance(pose, destination) < 0.17) return
      const target = route(pose)
        .points.reverse()
        .find((pt) => distance(pt, pose) > 0.15 && passable(pose, pt))
      if (!target) throw Error('No route from ' + JSON.stringify(pose))
      await aim(bearing(pose, target), -0.065)
      let time = Math.round((distance(pose, target) / 5.6) * 1000)
      const n = Math.ceil(time / 174)
      await page.keyboard.down('w')
      for (let i = n; i > 0; i--) {
        const duration = Math.round(time / i)
        await step(duration)
        time -= duration
      }
      await page.keyboard.up('w')
      await step(510)
      if (await page.locator('#cinema').isVisible()) return
      const after = (await record(page)).pose
      console.log('walked to', after.x.toFixed(2), after.z.toFixed(2), 'aimed at', target.x, target.z)
      expect(distance(pose, after)).toBeGreaterThan(0.09)
    }
    throw Error('Walk did not arrive at ' + JSON.stringify(destination))
  }

  return { walk, aim }
}

test('walk the silver trail, cross to Samho and return for the last coin, rain and preservation story', async ({
  page,
}) => {
  test.setTimeout(660000)
  const failures = errors(page)
  await page.clock.install()
  await page.goto('./')
  await page.locator('#begin').click()
  await colorFlower(page)
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  await expect(page.locator('#silver-count')).toHaveText('0 / 8')
  const initial = await record(page)
  await page.locator('#silver').click()
  await expect(page.locator('#motifs button')).toHaveCount(8)
  await capture(page, '43-album')
  await page.locator('#motif-deer').click()
  await expect(page.locator('#mission-title')).toHaveText('사슴 은화')
  await page.keyboard.press('m')
  await expect(page.locator('#silver-key')).toContainText('사슴')
  await capture(page, '44-trail')
  await page.keyboard.press('Escape')
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
  const step = (ms: number) => page.clock.fastForward(ms)
  await step(65)
  const { walk, aim } = footsteps(page, step)
  await walk(p(279, 86.5))
  await aim(bearing((await record(page)).pose, motifs[0].approach), -0.114)
  await capture(page, '45-silver')
  // Walk the west end before the far eastern tiger. No camera writes,
  // quest fixture or forced pickup. Opportunistic finds count as well.
  for (const n of [0, 3, 4, 5, 6, 7, 2, 1]) {
    const m = motifs[n]
    if ((await record(page)).silver?.includes(m.id)) continue
    await page.locator('#silver').click()
    await page.locator('#motif-' + m.id).click()
    await step(55)
    await expect(page.locator('#mission-title')).toHaveText(m.name + ' 은화')
    await walk(m.approach)
    const now = await record(page)
    expect(now.hash).toEqual(initial.hash)
    expect(now.silver).toContain(m.id)
    console.log('silver', now.silver, now.pose)
    if (n === 0) {
      await capture(page, '46-silver-pickup')
      await page.clock.resume()
      await reopen(page)
      await expect(page.locator('#silver-count')).toHaveText('1 / 8')
      expect((await record(page)).silver).toEqual([m.id])
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 5000)))
      await step(50)
    }
    if (n === 7) {
      await page.locator('#silver').click()
      await capture(page, '47-stamps')
      await page.locator('#close-album').click()
      await step(60)
    }
  }
  const completed = await record(page)
  expect(new Set(completed.silver).size).toBe(8)
  expect(completed.silver?.at(-1)).toBe('tiger')
  expect(completed.memory).toBe('pending')
  expect(completed.pose).toEqual(samhoView)
  await expect(page.locator('#film-title')).toHaveText('바위에 남은 기억')
  await step(3100)
  await capture(page, '48-rise')
  await step(4780)
  await page.locator('#pause-film').click()
  await step(55)
  await expect(page.locator('#subtitle')).toBeEmpty()
  await capture(page, '49-stone')
  await page.locator('#pause-film').click()
  await page.locator('#film-map').click()
  await expect(page.locator('#map')).toBeVisible()
  await capture(page, '50-samho-map')
  const left = await page.locator('#film-time').innerText()
  await step(26000)
  await page.locator('#close-map').click()
  await step(30)
  await expect(page.locator('#film-time')).toHaveText(left)
  await step(6020)
  await expect(page.locator('#subtitle')).toContainText('비바람')
  await capture(page, '51-rain')
  await step(3100)
  await capture(page, '52-fading')
  await step(4050)
  await capture(page, '53-water')
  await step(3200)
  await expect(page.locator('#lesson')).toBeVisible()
  await expect(page.locator('#lesson')).toContainText('풍화')
  await expect(page.locator('#lesson')).toContainText('반구천')
  await capture(page, '54-conservation')
  await page.locator('#continue-walk').click()
  await step(450)
  await expect(page.locator('#district')).toHaveText('삼호지구')
  await expect(page.locator('#silver-count')).toHaveText('8 / 8')
  await capture(page, '55-samho')
  const after = await record(page)
  expect(after.memory).toBe('watched')
  expect(after.pose).toEqual(samhoView)
  expect(after.quest).toEqual(completed.quest)
  expect(after.site).toEqual(completed.site)
  expect(after.hash).toEqual(initial.hash)
  await page.keyboard.down('s')
  for (let i = 0; i < 6; i++) await step(150)
  await page.keyboard.up('s')
  await step(570)
  expect(distance((await record(page)).pose, samhoView)).toBeGreaterThan(1.4)
  await page.clock.resume()
  await reopen(page)
  await expect(page.locator('#cinema')).toBeHidden()
  await page.locator('#silver').click()
  await expect(page.locator('#motifs button:disabled')).toHaveCount(8)
  await page.locator('#memory-open').click()
  await page.locator('#revisit').click()
  await expect(page.locator('#cinema')).toBeVisible()
  await page.locator('#skip-film').click()
  await expect(page.locator('#lesson')).toBeVisible()
  await page.locator('#continue-walk').click()
  expect(failures).toEqual([])
})

test.describe('silver on a small landscape screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 568, height: 320 } })
  test('touch routes, a different final coin, interrupted film and preserved flower', async ({ page }) => {
    const failures = errors(page)
    await page.clock.install()
    await page.goto('./')
    const tap = (id: string) => page.locator('#' + id).tap()
    await tap('begin')
    await tap('art')
    await tap('plant')
    const tips = page.locator('#tips')
    await expect(tips).toHaveCSS('font-size', '22px')
    await capture(page, '56-touch-guide')
    await page.clock.fastForward(4700)
    await expect(tips).toHaveCSS('font-size', '11px')
    await expect(tips).toBeVisible()
    await tap('silver')
    await expect(page.locator('#next-silver')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#motifs button')).toHaveCount(8)
    await capture(page, '57-touch-album')
    await tap('motif-calf')
    await expect(page.locator('#mission-title')).toContainText('어미와 새끼 고래')
    await tap('open-map')
    await page.setViewportSize({ width: 390, height: 320 })
    await expect(page.locator('#silver-key')).toContainText('어미와 새끼 고래')
    expect(await page.locator('.atlas header').evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
    await capture(page, '58-touch-trail')
    const rect = (await page.locator('#chart').boundingBox())!
    const pin = project(
      motifs[6].approach,
      center,
      rect.width,
      rect.height,
      Math.min(rect.width / bounds.width, rect.height / bounds.height),
    )
    await page.touchscreen.tap(rect.x + pin.x, rect.y + pin.z)
    await expect(page.locator('#silver-key')).toContainText('물고기')
    await tap('close-map')
    await expect(page.locator('#mission-title')).toHaveText('물고기 은화')
    await page.setViewportSize({ width: 568, height: 320 })
    const initial = await record(page)
    // Restore an already discovered flower and a partly filled album. The
    // actual eighth pickup and every subsequent save are handled by the game.
    const last = motifs[4]
    const silver = motifs
      .filter((m) => m !== last)
      .map((m) => m.id)
      .reverse()
    const site = sites[0]
    const quest: NonNullable<Bloom['quest']> = {
      practice: ['look', 'walk', 'map'],
      coins: places.map((p) => p.id),
    }
    await setSavedState(page, {
      silver,
      quest,
      site,
      found: true,
      greeted: true,
      pose: { ...last.approach, yaw: 0, pitch: 0 },
    })
    const loadFilm = async () => {
      await page.reload()
      await expect(page.locator('#redraw')).toBeVisible()
      await expect(page.locator('#cinema')).toBeHidden()
      await tap('begin')
      await expect(page.locator('#film-title')).toBeVisible()
      await expect(page.locator('#film-location')).toHaveText('삼호지구 강변')
    }
    await loadFilm()
    const pending = await record(page)
    expect(pending.memory).toBe('pending')
    expect(pending.silver).toEqual([...silver, last.id])
    expect(pending.pose).toEqual(samhoView)
    // Reload during the first scene. A pending story must play on resume.
    await loadFilm()
    await page.clock.fastForward(7880)
    await tap('pause-film')
    await expect(page.locator('#subtitle')).toBeEmpty()
    await expect(page.locator('#pause-film')).toHaveAttribute('aria-label', '재생')
    const displayed = await page.locator('#film-time').innerText()
    await capture(page, '59-touch-stone')
    await page.setViewportSize({ width: 320, height: 568 })
    await expect(page.locator('#pause-film')).toHaveAttribute('aria-label', '재생')
    await expect(page.locator('#skip-film')).toBeInViewport({ ratio: 1 })
    await page.clock.fastForward(30100)
    await expect(page.locator('#film-time')).toHaveText(displayed)
    await capture(page, 'portrait-stone')
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('#film-time')).toHaveText(displayed)
    await tap('skip-film')
    await expect(page.locator('#lesson')).toContainText('3D 스캔')
    await expect(page.locator('#continue-walk')).toBeInViewport({ ratio: 1 })
    await capture(page, '60-touch-lesson')
    await tap('continue-walk')
    await expect(page.locator('#district')).toHaveText('삼호지구')
    await expect(page.locator('#silver-count')).toHaveText('8 / 8')
    await reopen(page)
    await expect(page.locator('#cinema')).toBeHidden()
    expect(await record(page)).toMatchObject({
      pose: samhoView,
      site,
      found: true,
      greeted: true,
      quest,
      memory: 'watched',
      hash: initial.hash,
      silver: [...silver, last.id],
    })
    expect(failures).toEqual([])
  })
})

// Pixels injected into the canvas or cache must never reach the game.
// Old freehand rows keep all progress until replacement is confirmed.
test('reject raw art, retain the quest and discoveries when replacing a legacy or invalid flower', async ({
  page,
}) => {
  const failures = errors(page)
  await page.goto('./')
  await page.locator('#begin').click()
  await page.locator('[data-template="tulip"]').click()
  await page.locator('#gradient').click()
  await page.locator('#fill-empty').click()
  await page.locator('#art').evaluate((el) => {
    const c = (el as HTMLCanvasElement).getContext('2d')!
    c.fillStyle = '#00ff00'
    c.fillRect(0, 0, 1024, 1024)
  })
  await page.locator('#plant').click()
  await expect(page.locator('#district')).not.toBeEmpty()
  const initial = await record(page)
  expect(initial.flower).toEqual({ version: 1, template: 'tulip', fills: Array(6).fill([0, 3]) })
  const portrait = page.locator('#portrait')
  const source = await portrait.getAttribute('src')
  const pixels = await portrait.evaluate(async (el) => {
    const img = el as HTMLImageElement
    await img.decode()
    const c = document.createElement('canvas').getContext('2d')!
    c.drawImage(img, 0, 0, 128, 128)
    return [c.getImageData(1, 1, 1, 1).data[3], c.getImageData(64, 64, 1, 1).data[0]]
  })
  expect(pixels[0]).toBe(0)
  expect(pixels[1]).toBeGreaterThan(230)
  await page.locator('#return').click()
  await expect(page.locator('#home')).toBeVisible()
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open('ulsan-bloom')
      req.onsuccess = () => resolve(req.result)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('garden', 'readwrite')
      const store = tx.objectStore('garden')
      const req = store.get('current')
      req.onsuccess = () =>
        store.put({ ...req.result, art: new Blob(['not a png'], { type: 'image/png' }) }, 'current')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  })
  expect((await record(page)).hash).not.toEqual(initial.hash)
  await reopen(page)
  expect(await portrait.getAttribute('src')).toBe(source)
  await page.locator('#return').click()
  await expect.poll(async () => (await record(page)).hash).toEqual(initial.hash)
  await setSavedState(page, {
    flower: undefined,
    site: { ...sites[0], name: 'edited outside the game' },
    found: true,
    greeted: true,
    quest: { practice: ['look', 'map', 'walk'], coins: ['arch', 'tower', 'milky', 'pavilion'] },
    silver: ['fish', 'person', 'net'],
  })
  const legacy = await record(page)
  await page.reload()
  await expect(page.locator('#replay')).toBeHidden()
  await page.locator('#begin').click()
  await expect(page.locator('#editor')).toBeVisible()
  await expect(page.locator('#garden')).toBeHidden()
  await expect(page.locator('#fill-count')).toHaveText('0 / 9')
  await page.locator('[data-template="rose"]').click()
  await page.locator('#gradient').click()
  await page.locator('.swatch[title="빨강"]').click()
  await page.locator('.swatch[title="분홍"]').click()
  await page.locator('#fill-empty').click()
  await page.locator('#plant').click()
  await expect(page.locator('#explain')).toContainText('수집')
  await capture(page, '65-replace')
  await page.locator('#cancel').click()
  expect(await record(page)).toEqual(legacy)
  await page.locator('#plant').click()
  await page.locator('#yes').click()
  await expect(page.locator('#district')).not.toBeEmpty()
  await expect(page.locator('#silver-count')).toHaveText('3 / 8')
  const next = await record(page)
  expect(next.hash).not.toEqual(legacy.hash)
  expect(next).toEqual({
    ...legacy,
    site: sites[0],
    hash: next.hash,
    flower: { version: 1, template: 'rose', fills: Array(10).fill([1, 0]) },
  })
  await page.locator('#return').click()
  await setSavedState(page, { flower: { ...next.flower!, fills: [[999]] } })
  await page.reload()
  await expect(page.locator('#replay')).toBeHidden()
  await page.locator('#begin').click()
  await expect(page.locator('#editor')).toBeVisible()
  await expect(page.locator('#garden')).toBeHidden()
  await expect(page.locator('#fill-count')).toHaveText('0 / 10')
  expect(failures).toEqual([])
})
