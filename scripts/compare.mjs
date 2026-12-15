// Run with the local Vite dev server active. No camera override or test-only
// route is exposed to players in the static build.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

const directory = 'docs/evidence/looks'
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, locale: 'ko-KR' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
    if (e.text().startsWith('bamboo ')) console.log(e.text())
  })
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.locator('#begin').click()
  const box = await page.locator('#art').boundingBox()
  async function stroke(pts) {
    const move = ([x, y]) =>
      page.mouse.move(box.x + box.width / 2 + x * box.height, box.y + box.height / 2 + y * box.height)
    await move(pts[0])
    await page.mouse.down()
    for (const pt of pts) await move(pt)
    await page.mouse.up()
  }
  await page.getByLabel('분홍', { exact: true }).click()
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - 0.26
    await stroke(
      Array.from({ length: 21 }, (_, j) => {
        const t = (Math.PI * j) / 10,
          r = (0.174 + 0.009 * Math.sin(i * 1.5)) * (1 - Math.cos(t))
        return [
          Math.cos(a) * r - 0.091 * Math.sin(t) * Math.sin(a),
          Math.sin(a) * r + 0.091 * Math.sin(t) * Math.cos(a),
        ]
      }),
    )
  }
  await page.getByLabel('노랑', { exact: true }).click()
  await stroke(
    Array.from({ length: 35 }, (_, i) => [0.003 * i * Math.cos(i * 0.56), 0.003 * i * Math.sin(i * 0.56)]),
  )
  const styles = await page.evaluate(async () => {
    const { Garden } = await import('/src/scene/index.ts')
    const { looks } = await import('/src/looks.ts')
    const { sites } = await import('/src/world.ts')
    const { canWalk } = await import('/src/walk.ts')
    const { trim } = await import('/src/drawing.ts')
    const art = trim(document.querySelector('#art'))
    const view = document.createElement('canvas')
    document.body.replaceChildren(view)
    view.style = 'display:block;width:100vw;height:100vh'
    const garden = new Garden(view)
    garden.plant(
      sites.find((s) => s.id === 'grove'),
      art,
    )
    console.log('bamboo', garden.scene.userData.bambooCount)
    window.viewAt = (look, [x, z, yaw, pitch]) => {
      const roof = x === undefined
      const pose = roof ? garden.terracePose() : { x, z, yaw, pitch }
      if (!roof && !canWalk(pose)) throw Error('View outside walkable area')
      garden.setLook(look)
      garden.render(pose, 1350, false, roof)
      return view.toDataURL('image/webp', 0.91).split(',')[1]
    }
    return Object.keys(looks)
  })
  for (const [key, pose] of Object.entries(shots)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(key)) continue
    for (const style of styles) {
      const data = await page.evaluate((args) => window.viewAt(...args), [style, pose])
      if (errors.length) throw Error(errors.join('\n'))
      const file = directory + '/' + key + '-' + style + '.webp'
      await writeFile(file, Buffer.from(data, 'base64'))
      console.log(file)
    }
  }
} finally {
  await browser.close()
}
