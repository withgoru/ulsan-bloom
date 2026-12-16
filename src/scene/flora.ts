import { CanvasTexture, SRGBColorSpace } from 'three'
import { dot, sheet, type Pen } from '../canvas.ts'
import { clamp, random } from '../world.ts'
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

// A forked twig and its actual leaf pairs occupy each card. Shade the two
// sides of each blade separately so highlights break up against the sky.
function twigs(c: Pen, rand: () => number, kind: number) {
  const willow = kind === 11
  c.lineCap = 'round'
  function blade(x: number, y: number, len: number, w: number, angle: number, value: number) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    const tip = (rand() - 0.5) * w
    for (const side of [-1, 1]) {
      const b = Math.round(clamp(value + (side === 1 ? 22 : -16), 48, 255))
      c.fillStyle = 'rgb(' + b + ',' + b + ',' + (b - (side === 1 ? 11 : 6)) + ')'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(w * side * 0.77, -len * 0.29, w * side * 0.51, -len * 0.58, tip, -len)
      c.quadraticCurveTo(tip * 0.85, -len * 0.4, 0, 0)
      c.fill()
    }
    if (w > 4.5) {
      c.strokeStyle = '#fffde461'
      c.lineWidth = 0.54
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0.6 * tip, -len * 0.73)
      c.stroke()
    }
    c.restore()
  }
  if (willow) {
    for (let i = 0; i < 29; i++) {
      let x = 21 + i * 7.3,
        y = 18 + rand() * 32
      const end = 154 + rand() * 74,
        sway = (rand() - 0.5) * 31
      for (let j = 0; y < end; j++) {
        const dx = Math.sin(j * 0.27 + i) * 1.92 + sway / 21,
          dy = 5 + rand() * 4
        c.strokeStyle = '#999477'
        c.lineWidth = 1
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + dx, y + dy)
        c.stroke()
        blade(
          x,
          y,
          15 + rand() * 15,
          3 + rand() * 3,
          Math.PI + (j % 2 ? -1 : 1) * (0.11 + rand() * 0.62),
          129 + 108 * rand(),
        )
        x += dx
        y += dy
      }
    }
    return
  }
  for (let i = 0; i < 10; i++) {
    const angle = (i / 9 - 0.5) * 2.93 + rand() * 0.28
    const reach = 75 + rand() * 33
    const endX = 126 + Math.sin(angle) * reach,
      endY = 140 - Math.cos(angle) * reach + rand() * 40
    const baseY = 196 + rand() * 18
    const xOff = (rand() - 0.5) * 35
    const pos = (t: number) => [
      128 + (endX - 128) * t,
      baseY + (endY - baseY) * t + Math.sin(t * Math.PI) * xOff,
    ]
    c.strokeStyle = '#8e775c'
    c.lineWidth = 1.4
    c.beginPath()
    c.moveTo(128, baseY)
    for (let j = 1; j <= 12; j++) {
      const [u, w] = pos(j / 12)
      c.lineTo(u, w)
    }
    c.stroke()
    for (let j = 0; j < 16; j++) {
      const [x, y] = pos(0.24 + j * 0.05)
      const dir = angle + (j % 2 ? 1 : -1) * (0.38 + rand() * 0.82)
      const size = 12 + rand() * 25
      const dx = Math.sin(dir) * size,
        dy = -Math.cos(dir) * size
      c.strokeStyle = '#ab946a'
      c.lineWidth = 0.83
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + dx, y + dy)
      c.stroke()
      const value = clamp(155 + rand() * 84 - y * 0.265 + (i % 2) * 11, 92, 235)
      for (let k = 0; k < 9; k++) {
        const t = 0.12 + k * 0.11,
          hand = k % 2 ? 1 : -1
        blade(
          x + t * dx,
          y + t * dy,
          9 + rand() * 10,
          3.9 + rand() * 5.7,
          dir + hand * (0.4 + rand() * 0.91),
          value + rand() * 47 - 9,
        )
      }
    }
  }
}

// Blades fan out of a common base. A lit fold and a shaded lower third keep
// grasses legible at a grazing angle instead of reading as a flat cutout.
function tuft(c: Pen, rand: () => number, kind: number) {
  for (let s = 0; s < 8; s++) {
    const base = 31 + rand() * 194,
      h = (kind === 3 ? 88 : 135) + rand() * 82
    for (let j = 0; j < 13; j++) {
      const x = base + (rand() - 0.5) * 28,
        y = 262 - rand() * 14
      const spread = (j / 12 - 0.5) * 1.68 + (rand() - 0.5) * 0.29
      const height = h * (0.36 + rand() * 0.61) * (1 - 0.43 * Math.abs(spread))
      const endX = x + spread * h * 0.57,
        endY = y - height
      const stalk = kind === 3 ? 4 + rand() * 6 : 1.9 + rand() * 3
      const k = (kind === 2 ? 1 : 0) + Math.floor(rand() * 3)
      const root = ['#395e35', '#4c743b', '#55763e', '#836c3b'][k]
      const tip = ['#81a547', '#a5bc54', '#becb66', '#d9bc74'][k]
      const paint = c.createLinearGradient(x, y, endX, endY)
      paint.addColorStop(0, root)
      paint.addColorStop(0.69, tip)
      paint.addColorStop(1, '#dfdc94')
      const bend = x + spread * h * 0.205
      const arc = y - height * (0.96 + Math.abs(spread) * 0.36)
      c.fillStyle = paint
      c.beginPath()
      c.moveTo(x - stalk * 0.31, y)
      c.quadraticCurveTo(bend - stalk * 0.67, arc, endX, endY)
      c.quadraticCurveTo(bend + stalk * 0.67, arc, x + stalk * 0.31, y)
      c.fill()
      c.strokeStyle = '#36542b89'
      c.lineWidth = stalk * 0.19
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(bend, arc, endX, endY)
      c.stroke()
    }
  }
  if (kind === 1 || kind === 2) {
    for (let i = 0; i < 8; i++) {
      const x = 42 + rand() * 165,
        tx = x + rand() * 75 - 42,
        y = 31 + rand() * 88
      c.strokeStyle = '#afa765'
      c.lineWidth = 1.4
      c.beginPath()
      c.moveTo(x, 267)
      c.quadraticCurveTo(x, 142, tx, y)
      c.stroke()
      for (let j = 0; j < 13; j++)
        leaf(
          c,
          tx + (x - tx) * j * 0.013,
          y + j * 2,
          6 + rand() * 9,
          1.6,
          (j % 2 ? 1 : -1) * (0.18 + rand() * 0.42),
          j % 3 ? '#d6ca88' : '#c5a768',
        )
    }
  }
}

export function foliage(fine = false) {
  const c = sheet(fine ? 1536 : 1024),
    rand = random(3344)
  if (fine) c.scale(1.5, 1.5)
  // 0-3 grass, 4-7 wildflowers, 8-11 canopies, 12-15 bamboo sprays.
  for (let i = 0; i < 16; i++) {
    c.save()
    c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
    c.beginPath()
    c.rect(3, 3, 250, 250)
    c.clip()
    if (fine && i >= 8 && i < 12) {
      twigs(c, rand, i)
    } else if (fine && i < 4) {
      tuft(c, rand, i)
      const soften = c.createLinearGradient(0, 198, 0, 246)
      soften.addColorStop(0, '#fff')
      soften.addColorStop(1, '#ffffff25')
      c.fillStyle = soften
      c.globalCompositeOperation = 'destination-in'
      c.fillRect(0, 0, 256, 256)
    } else if (i < 4) {
      for (let j = 0; j < 26; j++) {
        const x = 43 + rand() * 170
        leaf(
          c,
          x,
          264,
          48 + rand() * 183,
          fine ? 1.2 + rand() * 5 : 3 + rand() * 9,
          (x - 128) * 0.005 + rand() * 0.74 - 0.37,
          ['#74a632', '#b0ce47', '#bddb69', '#599533'][j % 4],
        )
      }
    } else if (i < 8) {
      for (let j = 0; j < (fine ? 6 : 4); j++) {
        const x = 34 + j * (fine ? 35 : 51) + rand() * 23,
          y = 38 + rand() * 83
        c.strokeStyle = fine ? '#547931' : '#569037'
        c.lineWidth = fine ? 1.61 : 3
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
          fine ? 6 + rand() * 12 : 21 + rand() * 16,
          i === 5 ? 12 : 8,
          fine
            ? [
                ['#f68996', '#df5482', '#ffd7e2'],
                ['#fbefd9', '#fff9ed', '#e1e7d8'],
                ['#fdaa2b', '#f7db79', '#f6bf4c'],
                ['#c389d1', '#b28ccd', '#de9dc7'],
              ][i - 4][j % 3]
            : ['#ff729d', '#fffde8', '#ffbe31', '#bd7cd8'][i - 4],
          rand,
        )
        c.restore()
      }
    } else if (i < 12) {
      for (let j = 0; j < 130; j++) {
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
            fine ? 4 + rand() * 8 : 8 + rand() * 11,
            j % 2 ? 0.75 + rand() * 0.7 : 1.85 + rand() * 0.9,
            fine
              ? ['#92ba4e', '#639440', '#43753b', '#c1cf64'][Math.floor(rand() * 4)]
              : ['#b6db5f', '#96c34a', '#76ad4b', '#d0e969'][j % 4],
          )
        }
        c.restore()
      }
    }
    c.restore()
  }
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  return map
}
