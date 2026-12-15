import { CanvasTexture, DoubleSide, MeshBasicMaterial, SRGBColorSpace } from 'three'
import { dot, sheet, type Pen } from '../canvas.ts'
import { random } from '../world.ts'
import { tau } from './mesh.ts'

function leaf(c: Pen, x: number, y: number, length: number, width: number, angle: number, tint: string) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.fillStyle = tint
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(width, -length * 0.55, 0, -length)
  c.quadraticCurveTo(-width * 0.75, -length * 0.6, 0, 0)
  c.fill()
  c.restore()
}

function blossom(c: Pen, r: number, petals: number, tone: string, rand: () => number) {
  c.rotate(tau * rand())
  for (let i = 0; i < petals; i++) {
    c.rotate(tau / petals)
    c.fillStyle = tone
    c.beginPath()
    c.ellipse(0, -r * 0.52, (r * 2.65) / petals, r * (0.45 + 0.12 * rand()), 0, 0, tau)
    c.fill()
    c.fillStyle = '#ffffff50'
    c.beginPath()
    c.ellipse(0, -r * 0.73, (r * 2.05) / petals, r * 0.23, 0, 0, tau)
    c.fill()
  }
  dot(c, 0, 0, r * 0.29, '#ec8126')
  dot(c, -r * 0.04, -r * 0.05, r * 0.22, '#ffce40')
  dot(c, -r * 0.12, -r * 0.12, r * 0.09, '#fff397')
}

export function foliage() {
  const c = sheet(1024),
    rand = random(3344)
  // 0-3 grass, 4-7 wildflowers, 8-11 canopies, 12-15 bamboo sprays.
  for (let i = 0; i < 16; i++) {
    c.save()
    c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
    c.beginPath()
    c.rect(3, 3, 250, 250)
    c.clip()
    if (i < 4) {
      for (let j = 0; j < 26; j++) {
        const x = 43 + rand() * 170
        leaf(
          c,
          x,
          264,
          48 + rand() * 183,
          3 + rand() * 9,
          (x - 128) * 0.005 + rand() * 0.74 - 0.37,
          ['#74a632', '#b0ce47', '#bddb69', '#599533'][j % 4],
        )
      }
    } else if (i < 8) {
      for (let j = 0; j < 4; j++) {
        const x = 43 + j * 51 + rand() * 18,
          y = 38 + rand() * 83
        c.strokeStyle = '#569037'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(128, 260)
        c.quadraticCurveTo(x, 180, x, y)
        c.stroke()
        for (let t = 0; t < 6; t++) {
          const a = rand() * 0.6 + 0.4
          leaf(
            c,
            x + (126 - x) * a * a,
            y + (255 - y) * a,
            32 + rand() * 40,
            9 + rand() * 12,
            (t % 2 ? -1 : 1) * (0.64 + rand() * 0.72),
            t % 2 ? '#73a135' : '#93ba3d',
          )
        }
        c.save()
        c.translate(x, y)
        c.scale(1, 0.52 + rand() * 0.53)
        blossom(
          c,
          21 + rand() * 16,
          i === 5 ? 12 : 8,
          ['#ff729d', '#fffde8', '#ffbe31', '#bd7cd8'][i - 4],
          rand,
        )
        c.restore()
      }
    } else if (i < 12) {
      for (let j = 0; j < 170; j++) {
        const th = rand() * tau,
          r = Math.sqrt(rand()) * 106
        const x = 128 + Math.cos(th) * r,
          y = 128 + Math.sin(th) * r * 0.83
        const b = Math.round(235 - y * 0.42 + rand() * 42)
        dot(c, x, y, 6 + rand() * 13, `rgb(${b},${b},${b})`)
        for (let k = 0; k < 4; k++) leaf(c, x, y, 13 + rand() * 20, 11, rand() * tau, '#fcffe2')
      }
    } else {
      const flip = i % 2 ? 1 : -1
      c.translate(flip === 1 ? 16 : 240, 215)
      c.scale(flip, 1)
      for (let k = 0; k < 5; k++) {
        c.save()
        c.rotate(-0.68 + 0.24 * k)
        c.lineWidth = 2.1
        c.strokeStyle = '#82a643'
        const len = 138 + rand() * 80
        c.beginPath()
        c.moveTo(0, 0)
        c.quadraticCurveTo(len * 0.37, -91, len, -64)
        c.stroke()
        for (let j = 0; j < 12; j++) {
          const t = 0.23 + j * 0.058
          leaf(
            c,
            t * len,
            -173 * t + 109 * t * t,
            41 + rand() * 51,
            8 + rand() * 11,
            j % 2 ? 0.75 + rand() * 0.7 : 1.85 + rand() * 0.9,
            ['#b6db5f', '#96c34a', '#76ad4b', '#d0e969'][j % 4],
          )
        }
        c.restore()
      }
    }
    c.restore()
  }
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return new MeshBasicMaterial({ map, vertexColors: true, side: DoubleSide, alphaTest: 0.4 })
}
