import { test, expect, type Page } from '@playwright/test'
import { templates } from '../src/templates.ts'

// A visible point on each surface at the 512-unit drawing scale. In
// particular, petals behind the rosebud and the narrow morning glory
// star must be individually reachable without selecting their neighbors.
// prettier-ignore
const inside: Record<string, number[][]>={
  cosmos: [[241,85], [349,122], [422,228], [390,352], [283,421], [160,391], [89,284], [136,161], [255,257]],
  tulip: [[252,85], [131,121], [371,139], [274,199], [154,312], [334,356]],
  cherry: [[257,114], [374,203], [340,346], [207,376], [142,216], [256,257]],
  sunflower: [[249,82], [327,95], [381,147], [416,209], [429,290], [396,362], [335,399], [274,397], [181,418], [128,367], [109,304], [130,248], [118,155], [188,130], [256,256]],
  rose: [[146,91], [65,255], [434,258], [294,449], [257,115], [249,162], [268,210], [195,268], [347,264], [252,363]],
  lotus: [[86,203], [423,196], [148,174], [364,211], [252,143], [132,314], [374,317], [254,311], [168,402], [344,403]],
  hydrangea: [[374,198], [426,372], [254,400], [137,326], [79,192], [233,117], [249,255]],
  pansy: [[177,110], [299,127], [88,250], [423,245], [342,368], [182,254], [329,259], [254,329], [256,257]],
  narcissus: [[255,99], [395,183], [396,332], [265,402], [113,332], [113,180], [192,290], [256,256]],
  morning: [[298,105], [421,254], [304,403], [140,343], [139,172], [298,224], [305,291], [237,310], [203,258], [238,207], [256,256]],
}
async function open(page: Page) {
  await page.goto('./')
  await page.locator('#begin').click()
  await expect(page.locator('#templates button')).toHaveCount(10)
  await expect(page.locator('#colors .swatch')).toHaveCount(13)
  await expect(page.locator('#editor input, #editor textarea, #editor [contenteditable]')).toHaveCount(0)
}
for (const { width, height, touch } of [
  { width: 1280, height: 720, touch: false },
  { width: 568, height: 320, touch: true },
  { width: 390, height: 320, touch: true },
]) {
  test.describe('coloring at ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
    test('every region can be filled once on each of the ten templates', async ({ page }) => {
      const failures: string[] = []
      page.on('pageerror', (e) => failures.push(e.message))
      await open(page)
      const press = async (selector: string) =>
        touch ? page.locator(selector).tap() : page.locator(selector).click()
      await press('#gradient')
      await press('.swatch[title="파랑"]')
      await press('.swatch[title="하늘"]')
      for (const t of templates) {
        if (await page.locator('#template-select').isVisible())
          await page.selectOption('#template-select', t.id)
        else await press('[data-template="' + t.id + '"]')
        const b = (await page.locator('#art').boundingBox())!
        expect(inside[t.id]).toHaveLength(t.areas.length)
        for (const [i, [cx, cy]] of inside[t.id].entries()) {
          const x = b.x + (b.width * cx) / 512,
            y = b.y + (b.height * cy) / 512
          if (touch) await page.touchscreen.tap(x, y)
          else await page.mouse.click(x, y)
          await expect(page.locator('#fill-count'), t.name + ' ' + (i + 1)).toHaveText(
            i + 1 + ' / ' + t.areas.length,
          )
        }
        await expect(page.locator('#fill-empty')).toBeDisabled()
      }
      expect(failures).toEqual([])
    })
  })
}

test('dragging never draws, and fill, erase, keyboard and history act on whole petals', async ({ page }) => {
  await open(page)
  const art = page.locator('#art')
  const state = () => art.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const pixels = () =>
    art.evaluate((el) => {
      const c = (el as HTMLCanvasElement).getContext('2d')!
      const rgb = (x: number, y: number) => [...c.getImageData(x, y, 1, 1).data]
      return { corner: rgb(14, 12), center: rgb(512, 512), base: rgb(504, 355), tip: rgb(496, 121) }
    })
  const b = (await art.boundingBox())!
  const blank = await state()
  await page.mouse.click(b.x + 7, b.y + 7)
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.16)
  await page.mouse.down()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.6, { steps: 12 })
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.16, { steps: 12 })
  await page.mouse.up()
  expect(await state()).toBe(blank)
  await expect(page.locator('#undo')).toBeDisabled()
  await page.locator('.swatch[title="노랑"]').click()
  await art.click()
  await page.locator('#gradient').click()
  await page.locator('.swatch[title="빨강"]').click()
  await page.locator('.swatch[title="파랑"]').click()
  await expect(page.locator('#sample')).toHaveAttribute('title', '빨강 → 파랑')
  await page.locator('#fill-empty').click()
  const initial = await pixels()
  expect(initial.corner[3]).toBe(0)
  expect(initial.center).toEqual([255, 206, 49, 255])
  expect(initial.base[0]).toBeGreaterThan(initial.tip[0])
  expect(initial.base[2]).toBeLessThan(initial.tip[2])
  const all = await state()
  await page.locator('#undo').click()
  await expect(page.locator('#fill-count')).toHaveText('1 / 9')
  await page.locator('#redo').click()
  expect(await state()).toBe(all)
  await page.locator('#swap').click()
  await expect(page.locator('#sample')).toHaveAttribute('title', '파랑 → 빨강')
  await page.mouse.click(b.x + b.width / 2, b.y + b.height * 0.16)
  const swapped = await pixels()
  expect(swapped.base[0]).toBeLessThan(swapped.tip[0])
  expect(swapped.center).toEqual(initial.center)
  const changed = await state()
  await page.locator('[data-template="tulip"]').click()
  await page.locator('#fill-empty').click()
  await page.locator('[data-template="cosmos"]').click()
  expect(await state()).toBe(changed)
  await page.keyboard.press('Control+z')
  expect(await state()).toBe(all)
  await page.locator('#clear').click()
  expect(await state()).toBe(blank)
  await art.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(page.locator('#fill-count')).toHaveText('2 / 9')
  await page.locator('#erase').click()
  await page.mouse.click(b.x + (b.width * 349) / 512, b.y + (b.height * 122) / 512)
  await expect(page.locator('#fill-count')).toHaveText('1 / 9')
})

test.describe('compact editor', () => {
  test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
  test('colors and actions stay usable across resizing and display cutouts', async ({ page }) => {
    await open(page)
    await page.locator('#gradient').tap()
    await page.locator('.swatch[title="보라"]').tap()
    await page.locator('.swatch[title="연보라"]').tap()
    await page.locator('#fill-empty').tap()
    await page.evaluate(() => document.fonts.ready)
    const screen = await page.context().newCDPSession(page)
    for (const [width, height, edge, bottom] of [
      [552, 500, 0, 0],
      [844, 390, 47, 21],
      [852, 393, 59, 21],
      [568, 320, 0, 0],
    ]) {
      await page.setViewportSize({ width, height })
      await screen.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { left: edge, right: edge, top: 0, bottom },
      })
      const controls = page.locator(
        '#editor button:visible, #template-select:visible, #art, #utilities button:visible',
      )
      const clipped = await controls.evaluateAll(
        (buttons, { edge, bottom }) =>
          buttons
            .filter((el) => {
              const b = el.getBoundingClientRect()
              return (
                b.left < edge - 0.5 ||
                b.right > innerWidth - edge + 0.5 ||
                b.top < 0 ||
                b.bottom > innerHeight - bottom + 0.5 ||
                el.scrollWidth > el.clientWidth + 1 ||
                el.scrollHeight > el.clientHeight + 1 ||
                !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
              )
            })
            .map((el) => el.id || el.getAttribute('title')),
        { edge, bottom },
      )
      expect(clipped, width + ' × ' + height).toEqual([])
      await page.locator('#erase').tap()
      await page.locator('#art').tap()
      await expect(page.locator('#fill-count')).toHaveText('8 / 9')
      await page.locator('#undo').tap()
      await page.locator('#gradient').tap()
      await expect(page.locator('#fill-count')).toHaveText('9 / 9')
    }
  })
})
