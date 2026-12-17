import { test, expect, type Page } from '@playwright/test'
import { capture, errors, expectReachable } from './browser.ts'

// The OS prompt is outside the page. Simulate its single-use contract only.
async function offer(page: Page, outcome: 'accepted' | 'dismissed') {
  const automatic = await page.evaluate((outcome) => {
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        if (!navigator.userActivation.isActive) throw Error('Missing user activation')
      },
      userChoice: Promise.resolve({ outcome }),
    })
    return window.dispatchEvent(event)
  }, outcome)
  expect(automatic).toBe(false)
}

test('the desktop start screen keeps its primary game action', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await expect(page.locator('#open-install')).toBeHidden()
})

test('denied access to the service worker still allows online coloring', async ({ page }) => {
  const failures = errors(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError')
      },
    })
  })
  await page.goto('./')
  await page.locator('#begin').click()
  await page.locator('#art').click()
  await expect(page.locator('#fill-count')).toHaveText('1 / 9')
  expect(failures).toEqual([])
})

test.describe('home screen and a short landscape viewport', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 280 }, reducedMotion: 'reduce' })

  test('native install is opt-in, can be dismissed and is not offered twice', async ({ page }) => {
    const failures = errors(page)
    await page.goto('./')
    await expect(page.locator('#begin')).toBeEnabled()
    await page.evaluate(() => document.fonts.ready)
    await capture(page, 'mobile-home')
    await offer(page, 'dismissed')
    await expect(page.locator('#install')).toBeHidden()
    await page.tap('#open-install')
    await expect(page.locator('#install-app')).toBeInViewport({ ratio: 1 })
    await capture(page, 'mobile-install')
    await page.tap('#install-app')
    await expect(page.locator('#install-app')).toBeHidden()
    await expect(page.locator('#install-browser')).toContainText('Chrome')
    await expect(page.locator('#install-action')).toContainText('홈 화면에 추가')
    await page.tap('#close-install')
    await page.tap('#begin')
    await expect(page.locator('#art')).toBeVisible()
    await page.tap('#back')
    await offer(page, 'accepted')
    await page.tap('#open-install')
    await page.tap('#install-app')
    await expect(page.locator('#install')).toBeHidden()
    await expect(page.locator('#open-install')).toBeHidden()
    await expect(page.locator('#begin')).toBeEnabled()
    expect(failures).toEqual([])
  })

  test.describe('Apple home screen guidance', () => {
    test.use({
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1',
    })
    test('manual steps survive rotation, disappear in the app and never block coloring', async ({ page }) => {
      await page.goto('./')
      await page.tap('#open-install')
      await expect(page.locator('#install-browser')).toContainText('Safari')
      await expect(page.locator('#install-action')).toContainText('웹 앱으로 열기')
      await expect(page.locator('#install-app')).toBeHidden()
      await expect(page.locator('#install-note')).toBeInViewport({ ratio: 1 })
      await capture(page, 'mobile-safari')
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(page.locator('#install')).toBeVisible()
      await expect(page.locator('#install-note')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('#install-steps')).toContainText('세로')
      await capture(page, 'portrait-install')
      await page.setViewportSize({ width: 844, height: 280 })
      await page.tap('#close-install')
      await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
      await page.reload()
      await expect(page.locator('#begin')).toBeEnabled()
      await expect(page.locator('#open-install')).toBeHidden()
      await page.tap('#begin')
      await page.tap('#art')
      await expect(page.locator('#fill-count')).toHaveText('1 / 9')
    })
  })

  test('a scoped offline launch includes the editor, the lazy 3D scene and both notebooks', async ({
    page,
    context,
    baseURL,
  }) => {
    const failures = errors(page)
    await page.goto('./')
    await expect(page.locator('#begin')).toBeEnabled()
    const manifest = await page.evaluate(async () => {
      const href = document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href
      const data = await (await fetch(href)).json()
      return {
        start: new URL(data.start_url, href).href,
        scope: new URL(data.scope, href).href,
        display: data.display,
        orientation: data.orientation,
        icons: await Promise.all(
          data.icons.map(async (icon: { src: string }) => {
            const image = new Image()
            image.src = new URL(icon.src, href).href
            await image.decode()
            return image.naturalWidth
          }),
        ),
      }
    })
    expect(manifest).toMatchObject({
      start: baseURL,
      scope: baseURL,
      display: 'standalone',
      orientation: 'any',
    })
    expect(manifest.icons).toEqual(expect.arrayContaining([192, 512]))
    await expect
      .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL))
      .toBe(baseURL + 'sw.js')
    // Also block requests originating in the worker, outside the tab.
    await context.route('**/*', (route) => route.abort('internetdisconnected'))
    await context.setOffline(true)
    await page.goto('./?from=home')
    await page.tap('#begin')
    await page.tap('#gradient')
    await page.tap('.swatch[title="연보라"]')
    await page.tap('.swatch[title="분홍"]')
    await page.tap('#fill-empty')
    await expect(page.locator('#fill-count')).toHaveText('9 / 9')
    await capture(page, 'mobile-studio')
    await page.tap('#plant')
    await expect(page.locator('#district')).not.toBeEmpty({ timeout: 60000 })
    await expect(page.locator('#pad')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#open-map')).toBeInViewport({ ratio: 1 })
    const silver = (await page.locator('#silver').boundingBox())!
    const field = (await page.locator('#field-open').boundingBox())!
    expect(field.y).toEqual(silver.y)
    expect(field.x).toBeGreaterThan(silver.x + silver.width)
    await capture(page, 'mobile-walk')
    const device = await context.newCDPSession(page)
    const insets = { left: 47, right: 47, bottom: 21, top: 0 }
    await device.send('Emulation.setSafeAreaInsetsOverride', { insets })
    for (const [trigger, panel, close] of [
      ['#silver', '#album', '#close-album'],
      ['#field-open', '#fieldbook', '#close-book'],
      ['#mission', '#journal', '#close-journal'],
      ['#open-map', '.atlas', '#close-map'],
    ]) {
      await page.tap(trigger)
      await expectReachable(page.locator(panel + ' button:visible'), insets)
      if (panel === '.atlas') {
        await capture(page, 'mobile-map')
        await page.tap('#plus')
        await page.tap('#fit')
      }
      await page.tap(close)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const tall = { left: 0, right: 0, top: 59, bottom: 34 }
    await device.send('Emulation.setSafeAreaInsetsOverride', { insets: tall })
    await expect(page.locator('#view')).toHaveCSS('height', '844px')
    await expectReachable(
      page.locator('#mission,#open-map,#return,#field-open,#silver,#pad,#utilities button:visible'),
      tall,
    )
    await capture(page, 'portrait-offline')
    // Safe-area updates can arrive after rotation, without changing the
    // app's size a second time. The bitmap must follow the chart's grid cell.
    await page.tap('#open-map')
    await page.setViewportSize({ width: 320, height: 320 })
    const chart = page.locator('#chart')
    await expect(page.locator('#app')).toHaveCSS('height', '320px')
    const bitmapError = () =>
      chart.evaluate((el) => {
        const canvas = el as HTMLCanvasElement
        return [canvas.width - canvas.clientWidth, canvas.height - canvas.clientHeight]
      })
    await expect.poll(bitmapError).toEqual([0, 0])
    const before = await chart.evaluate((el) => el.clientHeight)
    const clear = { left: 0, right: 0, top: 0, bottom: 0 }
    await device.send('Emulation.setSafeAreaInsetsOverride', { insets: clear })
    await expect.poll(() => chart.evaluate((el) => el.clientHeight)).toBeGreaterThan(before)
    await expect.poll(bitmapError).toEqual([0, 0])
    await capture(page, 'portrait-map-square')
    await page.tap('#close-map')
    await page.setViewportSize({ width: 390, height: 844 })
    await device.send('Emulation.setSafeAreaInsetsOverride', { insets: tall })
    await page.reload()
    await expect(page.locator('#begin')).toHaveText('산책 이어가기')
    await expect(page.locator('#open-install')).toBeVisible()
    await expectReachable(page.locator('#begin,#redraw,#open-install,#replay'), tall)
    await context.setOffline(false)
    expect(failures).toEqual([])
  })
})
