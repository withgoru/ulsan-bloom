// Record actual clicks at the studio. Only the cursor is added for recording.
// Run Vite on port 5173. The game and the deployed build never load this file.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'

const directory = process.env.EVIDENCE || 'docs/evidence'
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const fps = 24
let encoder
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    locale: 'ko-KR',
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.locator('#begin').click()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => {
    const pointer = document.createElement('div')
    pointer.style.cssText =
      'position:fixed;left:-8px;top:-8px;z-index:9999;width:16px;height:16px;border-radius:50%;background:#123932;border:3px solid white;box-shadow:0 1px 6px #062b28aa;pointer-events:none'
    const ring = document.createElement('div')
    ring.style.cssText =
      'position:absolute;inset:-10px;border:3px solid white;box-shadow:0 0 3px #053f36, inset 0 0 2px #053f36;border-radius:50%'
    pointer.append(ring)
    document.body.append(pointer)
    window.cursor = ([x, y, t]) => {
      pointer.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      ring.style.opacity = String(1 - t)
      ring.style.transform = 'scale(' + (0.5 + t * 1.5) + ')'
    }
  })
  encoder = spawn(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-an',
      '-c:v',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'fast',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      directory + '/studio.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const closed = once(encoder, 'close')
  await once(encoder, 'spawn')
  async function frame(x, y, t = 1, repeat = 1) {
    await page.evaluate((args) => window.cursor(args), [x, y, t])
    const pixels = await page.screenshot({ type: 'jpeg', quality: 97, animations: 'disabled' })
    for (let i = 0; i < repeat; i++) {
      if (!encoder.stdin.write(pixels)) await once(encoder.stdin, 'drain')
    }
  }
  const art = await page.locator('#art').boundingBox()
  let x = 391,
    y = 167
  await frame(x, y, 1, fps)
  const steps = [
    '[data-template="tulip"]',
    '#gradient',
    '.swatch[title="빨강"]',
    '.swatch[title="노랑"]',
    [252, 85],
    [154, 312],
    [334, 356],
    '#color-a',
    '.swatch[title="분홍"]',
    '.swatch[title="흰색"]',
    '#fill-empty',
    '#undo',
    '#redo',
  ]
  for (const step of steps) {
    const [tx, ty] = Array.isArray(step)
      ? [art.x + (step[0] * art.width) / 512, art.y + (step[1] * art.height) / 512]
      : await page.locator(step).evaluate((el) => {
          const b = el.getBoundingClientRect()
          return [b.x + b.width / 2, b.y + b.height / 2]
        })
    for (let i = 1; i <= 12; i++) {
      const t = (1 - Math.cos((Math.PI * i) / 12)) / 2
      const cx = x + (tx - x) * t,
        cy = y + (ty - y) * t
      await page.mouse.move(cx, cy)
      await frame(cx, cy)
    }
    x = tx
    y = ty
    await page.mouse.click(x, y)
    for (let j = 0; j < 9; j++) await frame(x, y, j / 9)
    await frame(x, y, 1, 3)
    if (step === '#undo') assert.equal(await page.locator('#fill-count').textContent(), '3 / 6')
  }
  assert.equal(await page.locator('#fill-count').textContent(), '6 / 6')
  assert.equal(await page.locator('#sample').getAttribute('title'), '분홍 → 흰색')
  await frame(-100, -100, 1, fps)
  encoder.stdin.end()
  assert.equal((await closed)[0], 0)
  assert.deepEqual(errors, [])
  console.log('Recorded', steps.length, 'clicks over', steps.length + 2, 'seconds')
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser.close()
}
