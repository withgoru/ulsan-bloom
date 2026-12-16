import { dot, type Pen } from './canvas.ts'
import { clamp, random } from './world.ts'

const tau = Math.PI * 2
const sat = (v: number) => clamp(v, 0, 1)
const rng = random(784)
const dust = Array.from({ length: 135 }, () => [rng(), rng(), rng(), rng()])

function mist(c: Pen, x: number, y: number, r: number, tone: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, tone)
  g.addColorStop(0.35, tone + '98')
  g.addColorStop(1, tone + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

export function star(c: Pen, x: number, y: number, r: number) {
  c.save()
  c.translate(x, y)
  c.globalCompositeOperation = 'lighter'
  mist(c, 0, 0, r * 2.6, '#805a14')
  c.fillStyle = '#fffeea'
  c.beginPath()
  c.moveTo(0, -1.5 * r)
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0.06 * r, -0.055 * r, r, 0)
    c.rotate(Math.PI / 2)
  }
  c.fill()
  dot(c, 0, 0, r * 0.18, '#fff6be')
  c.restore()
}

// A brush follows the margins of the frame while the subject stays clear.
export function inkBorder(c: Pen, w: number, h: number, t: number) {
  const fade = sat((2.4 - t) * 1.7) * 0.9
  if (!fade) return
  c.save()
  c.globalAlpha = fade
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const b = Math.max(9, h * 0.019)
  const path = new Path2D()
  path.roundRect(b, b, w - 2 * b, h - 2 * b, b)
  const perimeter = 2 * (w + h) - b * 9
  const len = perimeter * sat(t * 1.15)
  c.setLineDash([len + 0.01, perimeter])
  c.lineDashOffset = -perimeter * 0.78
  c.strokeStyle = '#184a41b9'
  c.lineWidth = 6
  c.stroke(path)
  c.strokeStyle = '#fff6d9'
  c.lineWidth = 2.4
  c.stroke(path)
  c.translate(3, 3)
  c.lineWidth = 0.72
  c.lineDashOffset = -perimeter * 0.8
  c.stroke(path)
  c.setLineDash([])
  for (const [a, b, u, s] of dust) {
    if (a > t * 1.4) continue
    dot(c, b < 0.5 ? 12 + u * 7 : w - 17 - u * 7, a * h, s * 2, '#fff5cfaa')
  }
  c.restore()
}

const chain = [
  [-181, -15],
  [-61, -55],
  [61, -33],
  [139, -48],
  [173, -95],
  [132, -14],
  [35, 33],
]
const outline =
  'M-181 -15 Q-179 -39 -112 -50 Q-72 -58 -25 -51 L-9 -68 Q1 -65 3 -48 Q51 -32 80 -31 Q120 -30 139 -48 C131 -68 144 -81 173 -95 Q174 -74 159 -55 Q180 -59 200 -47 Q173 -26 150 -35 Q139 -14 117 -2 Q76 23 35 33 L-14 39 Q-58 55 -130 42 Q-188 22 -181 -15Z'
const flipper = 'M-44 16 C-21 30 2 53 46 70 C35 44 12 16 -14 6'
const jaw = 'M-178 -2 Q-130 20 -71 4 Q-58 -1 -45 -1'
function whale(c: Pen, t: number) {
  const body = new Path2D(outline)
  const pectoral = new Path2D(flipper)
  const grad = c.createLinearGradient(0, -54, 0, 46)
  grad.addColorStop(0, '#91effc52')
  grad.addColorStop(0.56, '#0b44764a')
  grad.addColorStop(0.67, '#79abd877')
  grad.addColorStop(1, '#e9eac796')
  c.shadowBlur = 9
  c.shadowColor = '#b6eaff'
  c.strokeStyle = '#c4efff'
  c.lineWidth = 1.32
  c.fillStyle = grad
  c.fill(body)
  c.stroke(body)
  c.save()
  c.clip(body)
  c.shadowBlur = 0
  c.strokeStyle = '#ffe7b8a4'
  c.lineWidth = 0.73
  for (let i = 0; i < 10; i++)
    c.stroke(new Path2D(`M${-187 + i * 2} ${3 - i * 0.75} Q-132 ${85 - 8 * i} 3 ${38 - i * 3}`))
  for (const [u, v, s, d] of dust) {
    dot(c, 398 * u - 190, 180 * v - 90, s * 1.4, d + Math.sin(4 * t + u * 52) > 0.8 ? '#fffacc' : '#9ae5f786')
  }
  c.restore()
  c.stroke(new Path2D(jaw))
  c.fillStyle = '#346588'
  c.fill(pectoral)
  c.stroke(pectoral)
  dot(c, -62, 3, 4, '#112d46')
  dot(c, -62.8, 2.2, 1.6, '#fdf8d5')
  c.shadowBlur = 0
}

// Seven primary points emerge from the reflection, then the outline fills
// in between the points and the light separates toward the observatory.
export function constellation(c: Pen, x: number, y: number, size: number, t: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 400, size / 400)
  c.rotate(-0.084 + Math.sin(t * 1.25) * 0.047)
  const fade = sat(t * 1.7) * sat((6.7 - t) / 1.7)
  c.globalAlpha = 0.86 * fade
  c.save()
  c.scale(1, 0.74)
  mist(c, 0, 0, 343, '#062449')
  mist(c, 0, 0, 237, '#0e2844')
  c.restore()
  c.globalAlpha = fade
  for (const [a, b, d, s] of dust) {
    const r = Math.sqrt(a) * 247
    const theta = tau * b + t * 0.037
    dot(
      c,
      r * Math.cos(theta),
      0.61 * r * Math.sin(theta),
      0.24 + s * (1 + 0.47 * Math.sin(3 * t + 34 * d)),
      s > 0.73 ? '#fffacb' : '#9be6ff',
    )
  }
  c.globalAlpha = fade * sat((t - 1.48) * 1.14)
  whale(c, t)
  c.globalAlpha = fade
  c.lineWidth = 1.18
  c.strokeStyle = '#ffe9ab'
  const nodes = chain.map(([a, b], i) => {
    const appear = sat((t - i * 0.32) * 3.9)
    const r = sat(t - 4.7 - i * 0.087)
    return [
      a + r * r * (275 * Math.sin(angle) - a),
      b + (1 - appear) * 24 + r * r * (-235 * Math.cos(angle) - b),
      appear,
    ]
  })
  for (const [i, [a, b, u]] of nodes.entries()) {
    if (!u) continue
    if (i) {
      const [mx, my] = nodes[i - 1]
      c.beginPath()
      c.moveTo(mx, my)
      c.lineTo(mx + (a - mx) * u, my + (b - my) * u)
      c.stroke()
    }
    star(c, a, b, u * (11 + Math.cos(t * 3.8 + i * 5) * 2.2))
  }
  c.restore()
}
