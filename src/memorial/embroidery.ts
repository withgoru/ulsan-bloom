import { dot, sheet, type Pen } from '../canvas.ts'
import { tau } from '../scene/mesh.ts'
import { random } from '../world.ts'
import { black, gold, jade, pearl, scarlet } from './mask.ts'
import type { Silk } from './plan.ts'
import { painted } from './sculpt.ts'

const ground: Record<Silk, string> = {
  blue: '#2158b7',
  red: '#bf2034',
  yellow: '#f1a72e',
  black: '#242538',
  white: '#f6f0d9',
}

function blossom(c: Pen, x: number, y: number, r: number, thread: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  c.lineWidth = 0.029
  c.strokeStyle = '#68351e'
  for (let j = 0; j < 10; j++) {
    c.rotate(tau / 10)
    const petal = c.createLinearGradient(-0.2, 0, 0.21, 0.07)
    petal.addColorStop(0, thread)
    petal.addColorStop(0.65, pearl)
    petal.addColorStop(1, thread)
    c.fillStyle = petal
    c.beginPath()
    c.moveTo(0, -0.07)
    c.bezierCurveTo(-0.08, -0.26, -0.48, -0.96, 0, -1)
    c.bezierCurveTo(0.47, -0.96, 0.09, -0.28, 0, -0.07)
    c.fill()
    c.stroke()
    c.fillStyle = '#924e31'
    c.fillRect(-0.015, -0.78, 0.03, 0.62)
  }
  dot(c, 0, 0, 0.32, '#801b2e')
  dot(c, 0, 0, 0.2, gold)
  dot(c, 0, 0, 0.103, jade)
  c.restore()
}
function weave(w: number, h: number, tone: string) {
  const c = sheet(w, h)
  c.fillStyle = tone
  c.fillRect(0, 0, w, h)
  const rand = random(w + h)
  c.lineWidth = 1.2
  for (let i = 0; i < (w * h) / 33; i++) {
    c.fillStyle = rand() < 0.5 ? '#fff2ce1b' : '#3317221a'
    c.fillRect(w * rand(), h * rand(), 3 + rand() * 6, 0.86)
  }
  // Low-contrast woven ground, with larger flowers embroidered on top.
  c.save()
  c.globalAlpha = 0.082
  c.strokeStyle = '#fff2cc'
  for (let y = 0; y < h + 36; y += 36)
    for (let x = y % 72 ? 0 : 36; x < w + 50; x += 72) {
      c.save()
      c.translate(x, y)
      for (let k = 0; k < 4; k++) {
        c.rotate(tau / 4)
        c.beginPath()
        c.ellipse(0, 12, 7, 11, 0, 0, tau)
        c.stroke()
      }
      c.restore()
    }
  c.restore()
  return c
}
function band(c: Pen, y: number, h: number, tone: string) {
  c.fillStyle = tone
  c.fillRect(0, y, c.canvas.width, h)
  c.fillStyle = '#5021196e'
  c.fillRect(0, y, c.canvas.width, 2)
  c.fillStyle = '#fff3b9ae'
  c.fillRect(0, y + h - 2, c.canvas.width, 2)
}

export function robe(silk: Silk) {
  const tone = ground[silk]
  const lining = silk === 'yellow' ? '#222f68' : silk === 'blue' || silk === 'black' ? scarlet : black
  const thread = silk === 'yellow' || silk === 'white' ? '#aa442d' : '#f1b967'
  const skirt = weave(768, 512, tone)
  band(skirt, 397, 115, lining)
  band(skirt, 404, 6, '#ac7122')
  band(skirt, 498, 4, gold)
  band(skirt, 382, 8, jade)
  band(skirt, 390, 9, gold)
  for (let x = 24; x < 768; x += 48) blossom(skirt, x, 451, 11, gold)
  for (let i = 0; i < 12; i++) {
    const x = 32 + i * 64
    blossom(skirt, x, 345, i % 2 ? 20 : 17, thread)
    if (i % 3 === 0) blossom(skirt, x, 119, 21, thread)
  }
  for (const s of [-1, 1]) {
    skirt.fillStyle = gold
    skirt.fillRect(381 + s * 5, 0, 4, 392)
    for (let i = 0; i < 4; i++) blossom(skirt, 384 + s * 34, 60 + i * 72, 18, jade)
  }
  const top = weave(640, 320, tone)
  for (let i = 0; i < 10; i++) {
    blossom(top, 32 + 64 * i, 124, 19, thread)
    blossom(top, 32 + 64 * i, 206, 16, thread)
  }
  // The collar and shoulder bands share the coat UVs, including the
  // folds beneath the raised edges. They cannot disappear into the chest.
  for (const s of [-1, 1]) {
    top.save()
    top.translate(320, 0)
    top.scale(s, 1)
    for (const [w, tone] of [
      [53, '#663220'],
      [50, gold],
      [46, '#07645b'],
    ] as const) {
      top.beginPath()
      top.moveTo(152, 0)
      top.bezierCurveTo(78, 77, 94, 153, 68, 270)
      top.lineWidth = w
      top.strokeStyle = tone
      top.stroke()
    }
    for (const [x, y] of [
      [102, 59],
      [92, 96],
      [86, 134],
      [83, 171],
      [78, 206],
      [73, 243],
    ])
      blossom(top, x, y, 12, gold)
    top.restore()
  }
  for (const s of [-1, 1]) {
    top.save()
    top.translate(320, 0)
    top.scale(s, 1)
    for (const [w, tone, dx] of [
      [47, '#793313', 0],
      [44, gold, 0],
      [41, pearl, 0],
      [32, '#ad192e', 5],
    ] as const) {
      top.beginPath()
      top.moveTo(76 + dx, -10)
      top.bezierCurveTo(29 + dx, 53, 13 + dx, 158, -50 + dx, 219)
      top.lineWidth = w
      top.strokeStyle = tone
      top.stroke()
    }
    top.restore()
  }
  blossom(top, 320, 174, 18, jade)
  band(top, 262, 58, '#84172b')
  band(top, 263, 8, gold)
  band(top, 304, 6, gold)
  const arm = weave(512, 512, tone)
  for (let x = 32; x < 512; x += 64) {
    blossom(arm, x, 126, 24, thread)
    blossom(arm, x, 300, 19, thread)
    blossom(arm, x, 214, 12, gold)
  }
  band(arm, 340, 8, gold)
  band(arm, 348, 36, jade)
  band(arm, 384, 6, gold)
  band(arm, 390, 43, scarlet)
  band(arm, 432, 6, gold)
  band(arm, 438, 9, pearl)
  band(arm, 447, 48, '#591727')
  band(arm, 495, 17, '#f2f3ff')
  for (let x = 12; x < 512; x += 24) {
    blossom(arm, x, 366, 8, gold)
    dot(arm, x, 412, 3.6, '#fcdb86')
  }
  return { arm: painted(arm), top: painted(top), skirt: painted(skirt) }
}
export function cheonui() {
  const c = weave(96, 768, '#076459')
  for (const x of [3, 8, 86, 91]) {
    c.fillStyle = gold
    c.fillRect(x, 0, 2, 768)
  }
  for (let i = 0; i < 10; i++) blossom(c, 48, 40 + 76 * i, i % 2 ? 17 : 26, i % 2 ? scarlet : gold)
  band(c, 709, 6, gold)
  band(c, 715, 34, scarlet)
  band(c, 749, 7, gold)
  return painted(c)
}
