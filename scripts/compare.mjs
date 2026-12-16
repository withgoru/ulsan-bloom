// Run with the local Vite dev server active. No camera override or test-only
// route is exposed to players in the static build.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

const covers = process.argv.includes('--covers')
const landscape = process.argv.includes('--landscape')
const directory = covers ? 'public' : landscape ? 'docs/evidence/landscape' : 'docs/evidence/looks'
const details = {
  statue: [338.55, 80.67, 0.961, 0.013, 1.23],
  gate: [337, 80, 1.76, 0.153],
  side: [340, 81, 0.324, -0.016, 1.24],
  front: [338.1, 79.23, 1.577, -0.1],
  garden: [266, 90, -1.53, 0.08],
  meadow: [241, 91, -0.1, 0.09],
  grass: [285, 98, -2.43, -0.51, 1.46],
  bamboo: [263.83, 125.31, -1.44, -0.113],
  river: [269, 100.8, -2.56, -0.19, 1.45],
  samho: [53, 47, 2.19, 0.09],
}
const shots = {
  arch: [345, 99, 0.39, 0.082],
  pavilion: [215.4, 89.55, 4.068, 0.151],
  bamboo: [263.83, 125.31, -1.44, -0.113],
  milky: [198.5, 90.91, 3.83, -0.137],
  tower: [226, 140, 1.73, 0.324],
  terrace: [],
}
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const viewport = landscape
    ? { width: 1280, height: 720 }
    : covers
      ? { width: 1920, height: 1080 }
      : { width: 1440, height: 810 }
  const page = await browser.newPage({ viewport, locale: 'ko-KR' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
    if (e.text().startsWith('bamboo ')) console.log(e.text())
  })
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.locator('#begin').click()
  await page.locator('#solid').click()
  await page.getByLabel('노랑', { exact: true }).click()
  await page.locator('#art').click()
  await page.locator('#gradient').click()
  await page.getByLabel('분홍', { exact: true }).click()
  await page.getByLabel('연보라', { exact: true }).click()
  await page.locator('#fill-empty').click()
  const styles = await page.evaluate(async (landscape) => {
    const { Garden } = await import('/src/scene/index.ts')
    const { looks } = await import('/src/looks.ts')
    const { sites } = await import('/src/world.ts')
    const { canWalk } = await import('/src/walk.ts')
    const { trim } = await import('/src/drawing.ts')
    const art = trim(document.querySelector('#art'))
    const view = document.createElement('canvas')
    document.body.append(view)
    view.style = 'display:block;position:fixed;inset:0;z-index:1000;width:100vw;height:100vh'
    const garden = new Garden(view)
    if (!landscape)
      garden.plant(
        sites.find((s) => s.id === 'grove'),
        art,
      )
    console.log('bamboo', garden.scene.userData.bambooCount)
    window.viewAt = (look, [x, z, yaw, pitch, zoom = 1], quality) => {
      const roof = x === undefined
      const pose = roof ? garden.terracePose() : { x, z, yaw, pitch }
      if (!roof && !canWalk(pose)) throw Error('View outside walkable area')
      garden.setLook(look)
      garden.setZoom(zoom)
      garden.render(pose, landscape ? 11480 : 1350, false, roof)
      return view.toDataURL(landscape ? 'image/jpeg' : 'image/webp', landscape ? 0.96 : quality).split(',')[1]
    }
    return landscape ? ['film'] : Object.keys(looks)
  }, landscape)
  const outputs = []
  const views = covers ? { home: [345, 99, 0.39, 0.389] } : landscape ? details : shots
  const selection = process.argv.slice(2).filter((arg) => !arg.startsWith('--'))
  for (const [key, pose] of Object.entries(views)) {
    if (!covers && selection.length && !selection.includes(key)) continue
    for (const style of styles) {
      const data = await page.evaluate((args) => window.viewAt(...args), [style, pose, covers ? 0.89 : 0.91])
      if (errors.length) throw Error(errors.join('\n'))
      const file = landscape
        ? directory + '/' + key + '-after.jpg'
        : directory + '/' + (covers ? '' : key + '-') + style + '.webp'
      outputs.push([file, data])
    }
  }
  // Writing public assets can reload the Vite page. Finish all captures first.
  for (const [file, data] of outputs) {
    await writeFile(file, Buffer.from(data, 'base64'))
    console.log(file)
  }
} finally {
  await browser.close()
}
