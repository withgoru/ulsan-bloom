import { test, expect, type Page } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Bloom } from '../src/storage.ts'

const evidence = process.env.EVIDENCE
if (evidence) mkdirSync(evidence, { recursive: true })
async function capture(page: Page, name: string) {
  if (!evidence) return
  await page.mouse.move(4, 4)
  await page.screenshot({ path: join(evidence, name + '.jpg'), quality: 93 })
}

async function record(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ulsan-bloom')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const row = await new Promise<Bloom>((resolve, reject) => {
      const req = db.transaction('garden').objectStore('garden').get('current')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    db.close()
    const { art, ...saved } = row
    const digest = await crypto.subtle.digest('SHA-256', await art.arrayBuffer())
    return { ...saved, hash: [...new Uint8Array(digest)].join('-'), format: art.type }
  })
}

function errors(page: Page) {
  const failures: string[] = []
  page.on('response', (r) => {
    if (
      r.status() >= 400 ||
      (r.url().startsWith('http') && !r.url().startsWith('http://127.0.0.1:4175/ulsan-bloom/'))
    )
      failures.push(r.status() + ' ' + r.url())
  })
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  return failures
}

async function studio(page: Page) {
  await page.goto('./')
  await page.evaluate(() => document.fonts.ready)
  await capture(page, '01-home')
  await page.locator('#begin').click()
  await page.locator('#plant').click()
  await expect(page.locator('#toast')).toContainText('먼저')
  await expect(page.locator('#editor')).toBeVisible()
}

async function draw(page: Page) {
  const b = (await page.locator('#art').boundingBox())!
  const move = async (x: number, y: number) =>
    page.mouse.move(b.x + b.width / 2 + b.height * x, b.y + b.height / 2 + b.height * y)
  const stroke = async (points: number[][]) => {
    await move(points[0][0], points[0][1])
    await page.mouse.down()
    for (const [x, y] of points) await move(x, y)
    await page.mouse.up()
  }
  await page.getByLabel('분홍', { exact: true }).click()
  const pts = (angle: number, r: number, t: number) => {
    const length = r * (1 - Math.cos(t))
    return [
      Math.cos(angle) * length - 0.091 * Math.sin(t) * Math.sin(angle),
      Math.sin(angle) * length + 0.091 * Math.sin(t) * Math.cos(angle),
    ]
  }
  // Six hand-drawn loops on the actual editor. No bitmap or fixture import.
  for (let j = 0; j < 6; j++) {
    const angle = (Math.PI * j) / 3 - 0.26
    await stroke(
      Array.from({ length: 21 }, (_, i) => pts(angle, 0.174 + 0.009 * Math.sin(j * 1.5), (Math.PI * i) / 10)),
    )
  }
  await page.getByLabel('노랑', { exact: true }).click()
  await stroke(
    Array.from({ length: 35 }, (_, i) => [0.003 * i * Math.cos(i * 0.56), 0.003 * i * Math.sin(i * 0.56)]),
  )
  await page.getByLabel('되돌리기').click()
  await page.getByLabel('다시 실행').click()
  await capture(page, '02-drawing')
}

async function checkMap(page: Page) {
  const before = await record(page)
  await page.locator('#open-map').click()
  await expect(page.locator('#destination')).toContainText(before.site.name)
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

async function chooseGrove(page: Page) {
  // Fix just the next draw of the site lottery, so the same walk visits the grove.
  await page.evaluate(() => {
    const next = Math.random
    Math.random = () => {
      Math.random = next
      return 0.02
    }
  })
}

async function downloadPhoto(page: Page, directory: string, filename: string) {
  const pending = page.waitForEvent('download')
  if (await page.evaluate(() => navigator.maxTouchPoints)) await page.locator('#download').tap()
  else await page.locator('#download').click()
  const download = await pending
  const path = join(evidence || directory, filename)
  await download.saveAs(path)
  const file = readFileSync(path)
  expect([...file.subarray(0, 3)]).toEqual([255, 216, 255])
  expect([...file.subarray(-2)]).toEqual([255, 217])
  expect(file.length).toBeGreaterThan(30000)
}

test('freehand flower, 3D walk, map, discovery and downloaded JPEG', async ({ page }, testInfo) => {
  const failures = errors(page)
  await page.clock.install()
  await studio(page)
  await draw(page)
  await chooseGrove(page)
  await page.locator('#plant').click()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  const before = await record(page)
  expect(before.site.id).toBe('grove')
  expect(before.found).toBe(false)
  expect(before.format).toBe('image/png')
  await expect(page.locator('#discover')).toBeHidden()
  await capture(page, '03-walk')
  await checkMap(page)
  await page.reload()
  await expect(page.locator('#district')).toHaveText('실개천 꽃길')
  expect(await record(page)).toEqual(before)
  // Use keyboard and drag events. Step browser time to decouple walk speed from software WebGL.
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 600)))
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
  await page.clock.resume()
  await page.waitForTimeout(680)
  const after = await record(page)
  console.log('walk', after.pose, 'target', after.site)
  expect(after.pose.z).toBeGreaterThan(123)
  expect(after.pose.x).toBeLessThan(264.5)
  await expect(page.locator('#district')).toHaveText('십리대숲')
  await expect(page.locator('#discover')).toBeVisible()
  await capture(page, '06-flower')
  await page.mouse.click(881, 379)
  await expect(page.locator('#shoot')).toBeVisible()
  await page.locator('#frame').click()
  await page.waitForTimeout(600)
  await page.locator('#shoot').click()
  await expect(page.locator('#preview')).toBeVisible()
  await capture(page, '07-preview')
  await downloadPhoto(page, testInfo.outputDir, 'taehwa-bloom.jpg')
  await page.locator('#again').click()
  await page.reload()
  await expect(page.locator('#shoot')).toBeVisible()
  const restored = await record(page)
  expect(restored.found).toBe(true)
  expect(restored.site).toEqual(before.site)
  expect(restored.hash).toEqual(before.hash)
  expect(failures).toEqual([])
})

test.describe('small landscape touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
  test('touch drawing, simultaneous movement and view, rotation, map and restore', async ({ page }) => {
    const failures = errors(page)
    const cdp = await page.context().newCDPSession(page)
    type Finger = { x: number; y: number; id: number }
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...touchPoints: Finger[]) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const portrait = async () => {
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(page.getByText('화면을 눕혀주세요', { exact: true })).toBeVisible()
    }
    const landscape = async () => {
      await page.setViewportSize({ width: 844, height: 390 })
      await expect(page.locator('#rotate')).toBeHidden()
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
    const finger = (i: number) => ({
      x: b.x + b.width / 2 + Math.cos(i * 0.18) * (55 + 21 * Math.cos(i * 0.9)),
      y: b.y + b.height / 2 + Math.sin(i * 0.18) * (55 + 21 * Math.cos(i * 0.9)),
      id: 1,
    })
    await send('touchStart', finger(0))
    for (let i = 1; i <= 35; i++) await send('touchMove', finger(i))
    const sketch = await bytes()
    expect(sketch).not.toBe(blank)
    await portrait()
    await capture(page, '08-portrait')
    await send('touchEnd')
    await landscape()
    expect(await bytes()).toEqual(sketch)
    await page.getByLabel('노랑', { exact: true }).tap()
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
    const marked = await bytes()
    expect(marked).not.toBe(sketch)
    await page.getByRole('button', { name: '지우개', exact: true }).tap()
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2)
    expect(await bytes()).not.toBe(marked)
    await page.getByLabel('되돌리기').tap()
    expect(await bytes()).toEqual(marked)
    await page.locator('#clear').tap()
    expect(await bytes()).toBe(blank)
    await page.locator('#undo').tap()
    expect(await bytes()).toEqual(marked)
    await capture(page, '09-touch-drawing')
    await page.locator('#plant').tap()
    await expect(page.locator('#district')).toHaveText('실개천 꽃길')
    const before = await record(page)
    const pad = (await page.locator('#pad').boundingBox())!
    const left = { x: pad.x + pad.width / 2, y: pad.y + pad.height * 0.19, id: 1 }
    const right = { x: 470, y: 154, id: 2 }
    await send('touchStart', left)
    await send('touchStart', left, right)
    await send('touchMove', left, { ...right, x: 511, y: 147 })
    await page.waitForTimeout(470)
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
    await landscape()
    await expect(page.locator('#map')).toBeVisible()
    await page.locator('#close-map').tap()
    await page.waitForTimeout(620)
    expect(await record(page)).toEqual(stopped)
    await page.reload()
    await expect(page.locator('#mission')).toContainText(stopped.site.name)
    expect(await record(page)).toEqual(stopped)
    const a = await page.locator('#portrait').getAttribute('src')
    await page.locator('#return').tap()
    await page.locator('#redraw').tap()
    await page.touchscreen.tap(451, 170)
    await page.locator('#plant').tap()
    await page.locator('#cancel').tap()
    expect(await record(page)).toEqual(stopped)
    await page.locator('#plant').tap()
    await page.locator('#yes').tap()
    await expect(page.locator('#garden')).toBeVisible()
    const second = await record(page)
    expect(second.hash).not.toEqual(stopped.hash)
    expect(await page.locator('#portrait').getAttribute('src')).not.toEqual(a)
    console.log('touch', before.site.name, stopped.pose, 'replanted', second.site.name)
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
    await page.getByLabel('파랑', { exact: true }).tap()
    const paper = (await page.locator('#art').boundingBox())!
    const cx = paper.x + paper.width / 2,
      cy = paper.y + paper.height / 2
    for (let i = 0; i <= 65; i++) {
      const a = (i * 2 * Math.PI) / 65
      const r = 52 + 25 * Math.cos(5 * a)
      await finger(i ? 'touchMove' : 'touchStart', cx + Math.sin(a) * r, cy - Math.cos(a) * r)
    }
    await finger('touchEnd')
    await page.getByLabel('노랑', { exact: true }).tap()
    await expect(page.getByLabel('노랑', { exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.touchscreen.tap(cx, cy)
    await expect
      .poll(async () =>
        page
          .locator('#art')
          .evaluate((el) => [
            ...(el as HTMLCanvasElement).getContext('2d')!.getImageData(384, 260, 1, 1).data,
          ]),
      )
      .toEqual([255, 206, 49, 255])
    await capture(page, '12-touch-art')
    await chooseGrove(page)
    await page.locator('#plant').tap()
    await expect(page.locator('#district')).toHaveText('실개천 꽃길')
    const pad = (await page.locator('#pad').boundingBox())!
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 600)))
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
    expect(near.site.id).toBe('grove')
    expect(near.found).toBe(false)
    console.log('touch walk', near.pose)
    await page.locator('#face').tap()
    await page.locator('#discover').tap()
    await expect(page.locator('#shoot')).toBeVisible()
    await page.waitForTimeout(2300)
    await capture(page, '13-touch-found')
    await page.locator('#shoot').tap()
    await expect(page.locator('#preview')).toBeVisible()
    const src = await page.locator('#result').getAttribute('src')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#rotate')).toBeVisible()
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
  await expect(page.locator('#begin')).toHaveText('꽃 그리기')
  expect(failures).toEqual([])
})

test('an obsolete map restores the original art without moving the saved flower', async ({ page }) => {
  const failures = errors(page)
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 520
    const c = canvas.getContext('2d')!
    c.fillStyle = '#bd1237'
    c.fillRect(320, 232, 120, 54)
    const art = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve))
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('ulsan-bloom')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const db = open.result
        const tx = db.transaction('garden', 'readwrite')
        tx.objectStore('garden').put(
          {
            site: { id: 'old', name: '옛 정원', x: 0, z: 0 },
            mapVersion: 0,
            art,
            found: true,
            pose: { x: 0, z: 0, yaw: 0, pitch: 0 },
          },
          'current',
        )
        tx.oncomplete = () => {
          db.close()
          resolve()
        }
        tx.onabort = () => reject(tx.error)
      }
    })
    sessionStorage.setItem('bloom-screen', 'walk')
  })
  const original = await record(page)
  await page.reload()
  await expect(page.locator('#begin')).toHaveText('그림 복구하기')
  await expect(page.locator('#toast')).toContainText('지도가 바뀌었어요')
  await page.locator('#begin').click()
  const pixel = await page
    .locator('#art')
    .evaluate((el) => [...(el as HTMLCanvasElement).getContext('2d')!.getImageData(352, 248, 1, 1).data])
  expect(pixel).toEqual([189, 18, 55, 255])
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
  expect(next.site.id).not.toBe('old')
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

test('square screens pause the guide and editor, then release the held brush', async ({ page }) => {
  const failures = errors(page)
  await page.goto('./')
  await page.locator('#sound').click()
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#sound').click()
  await page.locator('#guide').click()
  await expect(page.locator('#help')).toBeVisible()
  const square = async () => {
    await page.setViewportSize({ width: 600, height: 600 })
    await expect(page.getByText('화면을 눕혀주세요', { exact: true })).toBeVisible()
    await expect(page.locator('#app')).toHaveJSProperty('inert', true)
  }
  await square()
  await expect(page.locator('#help')).toBeHidden()
  await page.setViewportSize({ width: 920, height: 570 })
  await expect(page.locator('#help')).toBeVisible()
  await page.locator('#close-help').click()
  await page.locator('#begin').click()
  const art = page.locator('#art')
  const pixels = () => art.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  await page.locator('#weight').press('ArrowRight')
  await expect(page.locator('#stroke-value')).toHaveText('27')
  const b = (await art.boundingBox())!
  await page.mouse.move(b.x + 80, b.y + 90)
  await page.mouse.down()
  await page.mouse.move(b.x + 150, b.y + 120)
  const drawn = await pixels()
  await square()
  await page.setViewportSize({ width: 920, height: 570 })
  await expect(art).toBeVisible()
  await page.mouse.move(b.x + 190, b.y + 220)
  await page.mouse.up()
  expect(await pixels()).toEqual(drawn)
  expect(failures).toEqual([])
})

test('missing entry point or garden assets have a readable error state', async ({ page }) => {
  await page.route('**/assets/index-*.js', (route) => route.abort())
  await page.goto('./')
  await expect(page.locator('#boot-error')).toBeVisible()
  await page.unroute('**/assets/index-*.js')
  await page.route('**/assets/scene-*.js', (route) => route.abort())
  await page.reload()
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await page.locator('#plant').click()
  await expect(page.locator('#toast')).toContainText('정원 자료')
  await expect(page.locator('#editor')).toBeVisible()
  await expect(page.locator('#undo')).toBeEnabled()
})
