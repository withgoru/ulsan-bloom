// Run with Vite on port 5173. --video also requires FFmpeg with libx264 and AAC.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const out = process.env.EVIDENCE || 'test-results/memorial-export'
const fullHD = process.argv.includes('--full-hd')
const fps = fullHD ? 48 : 24
const origin = 'http://127.0.0.1:5173'
await mkdir(out, { recursive: true })

async function record(page) {
  // Load a fresh page to release the model review's WebGL contexts.
  await page.goto(origin)
  const { duration, audio } = await page.evaluate(
    async (hd) => (await import('/scripts/cheoyongmu.js')).prepare(hd),
    fullHD,
  )
  async function* frames() {
    for (let i = 0; i < duration * fps; i++) {
      const data = await page.evaluate((time) => window.danceFrame(time), i / fps)
      if (i % fps === 0) console.log(i / fps, '/', duration)
      const bytes = Buffer.from(data, 'base64')
      if (i === Math.round(fps * 4.42)) await writeFile(join(out, 'close.jpg'), bytes)
      if (i === Math.round(fps * 6.04)) await writeFile(join(out, 'silk.jpg'), bytes)
      yield bytes
    }
  }
  const fade = Math.round(fps * 0.45)
  const filters = [
    'scale=in_range=full:out_range=tv',
    'format=yuv420p',
    'fade=in:0:' + Math.round(fps * 0.29),
    'fade=out:' + (duration * fps - fade) + ':' + fade,
  ].join(',')
  const ffmpeg = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-i',
      'pipe:3',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-c:v',
      'mjpeg',
      '-i',
      'pipe:0',
      '-map',
      '1:v',
      '-map',
      '0:a',
      '-c:v',
      'libx264',
      '-crf',
      fullHD ? '17' : '20',
      '-threads',
      '3',
      '-vf',
      filters,
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-af',
      'loudnorm=I=-16:LRA=8:TP=-1.5,aresample=48000',
      '-movflags',
      '+faststart',
      '-metadata',
      'title=달빛 아래 처용무 · 나의 꽃을 찾아서',
      join(out, fullHD ? 'cheoyongmu-1080p.mp4' : 'cheoyongmu.mp4'),
    ],
    { stdio: ['pipe', 'ignore', 'inherit', 'pipe'] },
  )
  try {
    const [[code]] = await Promise.all([
      once(ffmpeg, 'close'),
      pipeline(Readable.from([Buffer.from(audio, 'base64')]), ffmpeg.stdio[3]),
      pipeline(frames(), ffmpeg.stdin),
    ])
    if (code !== 0) throw new Error('FFmpeg failed with code ' + code)
  } finally {
    if (ffmpeg.exitCode === null) ffmpeg.kill()
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, locale: 'ko-KR' })
  await page.goto(origin + '/docs/evidence/memorial/')
  const active = page.locator('#venue.ready')
  await active.waitFor()
  await page.addStyleTag({ content: '#venue .frame{border-radius:0}' })
  for (const view of ['air', 'gate', 'west', 'south', 'night']) {
    await active.locator('[data-venue=' + view + ']').click()
    await active.locator('canvas').screenshot({ path: join(out, view + '.jpg'), quality: 95 })
  }
  if (fullHD || process.argv.includes('--video')) await record(page)
  console.log('Saved to', out)
} finally {
  await browser.close()
}
