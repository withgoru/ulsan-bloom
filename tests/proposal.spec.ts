import { expect, test } from '@playwright/test'
import { errors } from './browser.ts'

test('the proposal opens independently and stays out of the game download', async ({
  page,
  request,
  baseURL,
}) => {
  const failures = errors(page)
  await page.goto('./')
  await expect(page.locator('#begin')).toBeEnabled()
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toBe(baseURL + 'sw.js')
  const cached = await page.evaluate(async () => Boolean(await caches.match('./proposal/index.html')))
  expect(cached).toBe(false)

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./proposal/')
  await expect(page).toHaveTitle(/울산국제정원박람회 홍보 협력 제안서/)
  await expect(page.getByRole('link', { name: '게임 열기', exact: true })).toHaveAttribute(
    'href',
    'https://withgoru.github.io/ulsan-bloom/',
  )
  await page.locator('#cover .view').click()
  const gallery = page.getByRole('dialog')
  const first = await gallery.getByRole('img').getAttribute('alt')
  await gallery.getByRole('button', { name: '다음 사진' }).click()
  await expect(gallery.getByRole('img')).not.toHaveAttribute('alt', first!)
  await page.keyboard.press('Escape')
  await expect(gallery).toBeHidden()
  expect(failures).toEqual([])

  const pdf = await request.get('./.hidden/ulsan-garden-proposal.pdf')
  expect(pdf.status()).toBe(404)
})
