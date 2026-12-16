// Capture the real HUD and WebGL surface. Only the initial walkable pose
// for each cut is supplied. No observation or effect is injected.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sites } from '../src/world.ts'

const directory = process.env.EVIDENCE || 'docs/evidence'
const url = process.env.GARDEN_URL || 'http://127.0.0.1:5173/'
const fps = 12
const clip = join(directory, 'field.mp4')
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
let encoder
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.setDefaultTimeout(90000)
  await page.clock.install()
  await page.goto(url)
  const click = (id) => page.locator('#' + id).click()
  await click('begin')
  await page.getByLabel('노랑', { exact: true }).click()
  await click('art')
  await click('gradient')
  await page.getByLabel('보라', { exact: true }).click()
  await page.getByLabel('분홍', { exact: true }).click()
  await click('fill-empty')
  await click('plant')
  const settle = async () => {
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await page.locator('#field-open').waitFor()
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 3000)))
    await page.clock.fastForward(50)
    await page.clock.fastForward(4200)
  }
  await settle()
  encoder = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      '-',
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      '19',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-threads',
      '2',
      clip,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const done = once(encoder, 'exit')
  let total = 0
  const shoot = async (seconds, still = false) => {
    let data
    for (let i = 0; i < Math.round(seconds * fps); i++) {
      if (!still || !i) {
        await page.clock.fastForward(Math.round((1000 * (i + 1)) / fps) - Math.round((1000 * i) / fps))
        data = await page.screenshot({ type: 'jpeg', quality: 93 })
      }
      if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain')
      total++
      if (errors.length) throw Error(errors.join('\n'))
    }
    console.log('frames', total, await page.locator('#field-text').textContent())
  }
  const turn = async (dx, dy) => {
    await page.mouse.move(640 - dx / 2, 360 - dy / 2)
    await page.mouse.down()
    await page.mouse.move(640 + dx / 2, 360 + dy / 2)
    await page.mouse.up()
  }
  async function resume(x, z, yaw, pitch, site) {
    if (await page.locator('#fieldbook').isVisible()) await click('close-book')
    await page.clock.resume()
    await click('return')
    await page.evaluate(
      (fields) =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('ulsan-bloom')
          req.onsuccess = () => {
            const db = req.result
            const tx = db.transaction('garden', 'readwrite')
            const store = tx.objectStore('garden')
            const read = store.get('current')
            read.onsuccess = () => store.put({ ...read.result, ...fields }, 'current')
            tx.oncomplete = () => {
              db.close()
              resolve()
            }
            tx.onabort = () => reject(tx.error)
          }
          req.onerror = () => reject(req.error)
        }),
      { pose: { x, z, yaw, pitch }, site },
    )
    await page.reload()
    await page.locator('#redraw').waitFor()
    await click('begin')
    await settle()
  }
  async function check(n) {
    assert.equal(await page.locator('#field-count').textContent(), n + ' / 7')
  }
  await turn(343, 25)
  await page.clock.fastForward(80)
  await page.clock.fastForward(350)
  await shoot(0.75)
  await page.mouse.wheel(0, -460)
  await shoot(4.5)
  await check(1)
  await click('field-open')
  await page.waitForTimeout(390)
  await shoot(2, true)
  await resume(193.5, 97, -2.454, 0.035)
  await turn(0, 410)
  await shoot(10)
  await check(2)
  await resume(208.4, 94.8, 3.13, 0.01)
  await turn(375, 0)
  await shoot(5.75)
  await check(3)
  await click('field-open')
  await page.waitForTimeout(390)
  await shoot(2, true)
  await resume(263.83, 125.31, -1.44, -0.113, sites[0])
  await click('discover')
  await shoot(1.25)
  await turn(0, -403)
  await shoot(10)
  await check(4)
  encoder.stdin.end()
  assert.equal((await done)[0], 0)
  console.log(clip, total / fps, 's')
} finally {
  if (encoder && !encoder.stdin.writableEnded) encoder.stdin.end()
  await browser.close()
}
