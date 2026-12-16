import { expect, test, type Locator, type Page } from '@playwright/test'
import { readFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Bloom } from '../src/storage.ts'

const evidence = process.env.EVIDENCE
if (evidence) mkdirSync(evidence, { recursive: true })
export async function capture(page: Page, name: string) {
  if (!evidence) return
  await page.mouse.move(4, 4)
  await page.screenshot({ path: join(evidence, name + '.jpg'), quality: 93 })
}

// Check the actual hit target as well as the edges, with half a CSS pixel
// of tolerance for fractional layout at different device scales.
export async function expectReachable(
  controls: Locator,
  insets: { left: number; right: number; top: number; bottom: number },
) {
  const { count, clipped } = await controls.evaluateAll(
    (buttons, safe) => ({
      count: buttons.length,
      clipped: buttons
        .filter((el) => {
          const b = el.getBoundingClientRect()
          return (
            b.left < safe.left - 0.5 ||
            b.right > innerWidth - safe.right + 0.5 ||
            b.top < safe.top - 0.5 ||
            b.bottom > innerHeight - safe.bottom + 0.5 ||
            el.scrollWidth > el.clientWidth + 1 ||
            el.scrollHeight > el.clientHeight + 1 ||
            !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
          )
        })
        .map((el) => el.id || el.getAttribute('title') || el.textContent),
    }),
    insets,
  )
  expect(count, controls.toString()).toBeGreaterThan(0)
  expect(clipped, controls.toString()).toEqual([])
}

export async function record(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ulsan-bloom')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    const row = await new Promise<Omit<Bloom, 'art'> & { art: Blob | ArrayBuffer }>((resolve, reject) => {
      const req = db.transaction('garden').objectStore('garden').get('current')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    db.close()
    const { art, ...saved } = row
    const data = art instanceof Blob ? await art.arrayBuffer() : art
    const digest = await crypto.subtle.digest('SHA-256', data)
    return {
      ...saved,
      hash: [...new Uint8Array(digest)].join('-'),
      format: art instanceof Blob ? art.type : 'bytes',
    }
  })
}

// Only for upgrade and interruption fixtures. Retain the drawing produced by the editor.
export async function setSavedState(page: Page, fields: Partial<Omit<Bloom, 'art'>>) {
  await page.evaluate(async (fields) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('ulsan-bloom')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('garden', 'readwrite'),
        store = tx.objectStore('garden')
      const req = store.get('current')
      req.onsuccess = () => store.put({ ...req.result, ...fields }, 'current')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  }, fields)
}

export function errors(page: Page) {
  const base = test.info().project.use.baseURL!
  const failures: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 400 || (r.url().startsWith('http') && !r.url().startsWith(base)))
      failures.push(r.status() + ' ' + r.url())
  })
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text())
  })
  return failures
}

// The landing screen is always shown, even if an older tab used to restore
// a walk automatically. Resume is explicit and must not modify the artwork.
export async function reopen(page: Page) {
  await page.reload()
  await expect(page.locator('#redraw')).toHaveText('처음부터 시작')
  await expect(page.locator('#redraw')).toBeVisible()
  await expect(page.locator('#garden')).toBeHidden()
  await expect(page.locator('#begin')).toHaveText('산책 이어가기')
  await page.locator('#begin').click()
  await expect(page.locator('#district')).not.toBeEmpty()
}

export async function downloadPhoto(page: Page, directory: string, filename: string) {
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

// A swimming bird can go behind the handrail and a flock can leave the
// frame. Advance the paused scene until the next actual discovery rather
// than waiting for a DOM assertion with the animation clock stopped.
export async function observeNext(page: Page, n: number) {
  const count = page.locator('#field-count')
  const expected = n + ' / 7'
  for (let i = 0; i < 80; i++) {
    if ((await count.textContent()) === expected) return
    await page.clock.fastForward(250)
  }
  expect(await count.textContent(), await page.locator('#field-text').innerText()).toBe(expected)
}
