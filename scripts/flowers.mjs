// Use the real studio renderer and controls. Start Vite on port 5173 first.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const out = process.env.EVIDENCE || 'docs/evidence'
await mkdir(out + '/flowers', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    locale: 'ko-KR',
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
  await page.locator('#begin').click()
  await page.evaluate(() => document.fonts.ready)
  // Each image contains the outline, a solid fill and the template example.
  const files = await page.evaluate(async () => {
    const { templates, blank } = await import('/src/templates.ts')
    const { renderFlower } = await import('/src/drawing.ts')
    const { sheet } = await import('/src/canvas.ts')
    const n = 384
    return templates.map((template) => {
      const strip = sheet(n * 3, n),
        tile = sheet(n)
      const flower = blank(template)
      const example = template.areas.map((a) => a.example)
      const solid = example.map(([a, b]) => [a === 12 && b !== undefined ? b : a])
      for (const [i, fills] of [flower.fills, solid, example].entries()) {
        renderFlower(tile, { ...flower, fills })
        strip.drawImage(tile.canvas, n * i, 0)
      }
      return [template.id, strip.canvas.toDataURL('image/webp', 0.96).split(',')[1]]
    })
  })
  assert.equal(files.length, 10)
  for (const [name, data] of files)
    await writeFile(out + '/flowers/' + name + '.webp', Buffer.from(data, 'base64'))
  const capture = async (name) => {
    await page.mouse.move(3, 3)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  }
  const choose = (name) => page.locator('[data-template="' + name + '"]').tap()
  const color = (name) => page.locator('.swatch[title="' + name + '"]').tap()
  const fill = async (x, y) => {
    const b = await page.locator('#art').boundingBox()
    await page.touchscreen.tap(b.x + (b.width * x) / 512, b.y + (b.height * y) / 512)
  }
  await choose('tulip')
  await capture('61-studio')
  await page.locator('#gradient').tap()
  await color('빨강')
  await color('노랑')
  await fill(252, 85)
  await fill(154, 312)
  await fill(334, 356)
  assert.equal(await page.locator('#fill-count').textContent(), '3 / 6')
  await capture('62-gradient')
  await page.locator('#color-a').tap()
  await color('분홍')
  await color('흰색')
  await page.locator('#fill-empty').tap()
  assert.equal(await page.locator('#fill-count').textContent(), '6 / 6')
  await page.setViewportSize({ width: 568, height: 320 })
  await capture('63-mobile')
  await page.setViewportSize({ width: 390, height: 320 })
  await page.selectOption('#template-select', 'hydrangea')
  await page.locator('#color-a').tap()
  await color('하늘')
  await color('파랑')
  await page.locator('#fill-empty').tap()
  await page.locator('#color-a').tap()
  await color('연보라')
  await color('보라')
  for (const [x, y] of [
    [374, 198],
    [254, 400],
    [79, 192],
  ])
    await fill(x, y)
  assert.equal(await page.locator('#fill-count').textContent(), '7 / 7')
  await capture('64-compact')
  if (process.argv.includes('--sites')) {
    await page.setViewportSize({ width: 800, height: 450 })
    const { data, doors, checks } = await page.evaluate(async () => {
      const { Garden } = await import('/src/scene/index.ts')
      const { start, sites, distance, bearing } = await import('/src/world.ts')
      const { trailTo, passable, canWalk } = await import('/src/walk.ts')
      const { sheet } = await import('/src/canvas.ts')
      const { artwork } = await import('/src/drawing.ts')
      const { templates, blank } = await import('/src/templates.ts')
      const view = document.createElement('canvas')
      view.style = 'position:fixed;inset:0;z-index:1000;width:100vw;height:100vh;display:block'
      document.body.append(view)
      const scene = new Garden(view)
      scene.setLook('film')
      const cols = 3,
        width = 640,
        height = 360,
        gap = 8
      const output = sheet((width + gap) * cols + gap, (height + gap) * Math.ceil(sites.length / cols) + gap)
      output.fillStyle = '#faf8eb'
      output.fillRect(0, 0, output.canvas.width, output.canvas.height)
      const label = 44
      const portals = sheet(
        output.canvas.width,
        output.canvas.height + label * Math.ceil(sites.length / cols),
      )
      portals.fillStyle = '#fbf9ef'
      portals.fillRect(0, 0, portals.canvas.width, portals.canvas.height)
      portals.fillStyle = '#123b36'
      portals.font = '600 21px GardenSans, sans-serif'
      const checks = []
      for (const [i, site] of sites.entries()) {
        // Set a separate test camera on the walking path. The user's saved
        // location and the game's random selection are never overwritten.
        const at = trailTo(site)(start).points.findLast((pt) => distance(pt, site) > 2.4)
        const t = templates[i % templates.length]
        const flower = await artwork({ ...blank(t), fills: t.areas.map((area) => area.example) })
        scene.plant(site, flower.image)
        const pose = { ...at, yaw: bearing(at, site), pitch: Math.atan2(-0.52, distance(at, site)) }
        scene.render(pose, 1350)
        const { x, y, radius, visible } = scene.projection()
        const left = gap + (i % cols) * (width + gap)
        const row = Math.floor(i / cols)
        const top = gap + row * (height + gap)
        output.drawImage(view, left, top, width, height)
        // Hold pose and time fixed. Compare the actual shutter render with
        // the unvisited scene, and hit-test just above the flower's petals.
        const before = view.toDataURL()
        scene.portal.set(true)
        scene.render(pose, 1350)
        const open = view.toDataURL() !== before
        const hit = () =>
          scene.portal.hit(
            scene.camera,
            (2 * x) / view.clientWidth - 1,
            1 - (2 * (y - 1.17 * radius)) / view.clientHeight,
          )
        const inside = hit() && !scene.portal.hit(scene.camera, -0.98, -0.98)
        portals.drawImage(view, left, top + row * label, width, height)
        const caption = String(i + 1).padStart(2, '0') + '    ' + site.name + '  ·  ' + t.name
        portals.fillText(caption, left + 12, top + row * label + height + 28)
        scene.render(pose, 1350, false, false, false, true)
        checks.push({
          site: site.name,
          open,
          inside,
          clean: !hit() && before === view.toDataURL(),
          flower: t.name,
          reachable: canWalk(at) && passable(at, site) && distance(at, site) < 4.6,
          framed:
            visible &&
            x > radius &&
            x + radius < view.clientWidth &&
            y > radius &&
            y + radius < view.clientHeight,
        })
      }
      scene.dispose()
      const jpeg = (c) => c.canvas.toDataURL('image/jpeg', 0.93).split(',')[1]
      return { data: jpeg(output), doors: jpeg(portals), checks }
    })
    console.table(checks)
    assert.equal(checks.length, 12)
    assert(checks.every((c) => c.reachable && c.framed && c.open && c.inside && c.clean))
    await mkdir(out + '/memorial', { recursive: true })
    await writeFile(out + '/memorial/portals.jpg', Buffer.from(doors, 'base64'))
    await writeFile(out + '/sites.jpg', Buffer.from(data, 'base64'))
  }
  assert.deepEqual(errors, [])
  console.log('Captured', files.length, 'templates and four studio screens')
} finally {
  await browser.close()
}
