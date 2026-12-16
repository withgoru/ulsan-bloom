// Rasterize the game's existing flower mark on an opaque ground, including the
// extra inset for adaptive Android masks. Run only when the artwork changes.
import { chromium } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const mark = await readFile(new URL('../public/bloom.svg', import.meta.url), 'base64')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage()
  for (const [name, size, inset] of [
    ['180', 180, 0.067],
    ['192', 192, 0.067],
    ['512', 512, 0.067],
    ['maskable', 512, 0.135],
  ]) {
    await page.setViewportSize({ width: size, height: size })
    await page.setContent(`<style>
      body{margin:0;display:grid;place-items:center;height:100vh;background:radial-gradient(ellipse at 24% 0,#318263,#145744 59%,#103e36)}
      img{width:${(1 - 2 * inset) * 100}%;transform:rotate(-12deg);filter:drop-shadow(0 2vh 1.5vh #0c2e2947)}
      </style><img src="data:image/svg+xml;base64,${mark}">`)
    await page.screenshot({ path: `public/icons/flower-${name}.png` })
  }
} finally {
  await browser.close()
}
