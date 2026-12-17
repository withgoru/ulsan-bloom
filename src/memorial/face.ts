import { DoubleSide, Group, MeshBasicMaterial, type Material } from 'three'
import { sheet, type Pen } from '../canvas.ts'
import { Batch, color, tau } from '../scene/mesh.ts'
import { clamp, random } from '../world.ts'
import { bell, painted, point, profile, surface } from './sculpt.ts'

// Horizontal contours. The jaw projects in front of the neck: in profile
// the chin returns almost to the tip of the nose. A sphere loses this line.
const sections = [
  // level, half-width, centre depth, front radius
  [244, 105, -24, 110],
  [264, 119, -11, 119],
  [282, 122, -10, 123],
  [306, 123, -9, 123],
  [328, 125, -7, 121],
  [346, 127, -6, 125],
  [369, 130, -3, 128],
  [387, 131, 0, 130],
  [407, 126, 4, 126],
  [428, 119, 9, 121],
  [444, 115, 17, 115],
  [458, 106, 27, 103],
  [472, 94, 39, 89],
  [484, 78, 54, 76],
  [498, 68, 72, 71],
  [516, 65, 87, 68],
  [532, 62, 98, 63],
  [546, 56, 107, 50],
  [558, 42, 111, 38],
  [564, 26, 113, 23],
  [567, 1, 115, 1],
]
function relief(x: number, y: number) {
  const a = Math.abs(x)
  const gaussian = (u: number, w: number, h: number, r: number) => bell(a - u, w) * bell(y - h, r)
  const eye = 340 + 0.043 * (a - 55)
  const cheek = 17 * gaussian(78, 37, 385, 31) + 4 * gaussian(93, 24, 366, 17)
  const socket = -12 * gaussian(54, 33, eye, 15) + 9 * gaussian(53, 46, 312, 12)
  const lid =
    2.3 * gaussian(55, 25, eye + 10, 3) -
    2.5 * gaussian(52, 28, eye + 16, 2.8) +
    2.1 * gaussian(57, 28, eye + 22, 5)
  const groove = -4.6 * gaussian(38 + (y - 411) * 0.65, 5, 423, 26)
  const bridge = 20 * gaussian(0, 15 + (y - 345) * 0.038, 366, 45) + 7 * gaussian(0, 25, 385, 34)
  const tip = 31 * gaussian(0, 24, 399, 19) + 7 * gaussian(8, 18, 404, 14)
  const wing = 19 * gaussian(24, 11, 404, 11) - 7 * gaussian(35, 4, 400, 13)
  const nostril = -6 * gaussian(19, 5, 411, 4)
  const smile = bell(a, 45)
  const lips = smile * (7 * bell(y - 443, 6) + 10 * bell(y - 465, 6) - 8 * bell(y - 453, 6))
  const mouth = 9 * gaussian(34, 32, 434, 29) - 7 * gaussian(48, 9, 452, 8) - 6 * gaussian(0, 41, 478, 6)
  const chin = 6 * gaussian(19, 51, 520, 26) - 2 * gaussian(0, 9, 520, 22)
  const carved = 0.43 * Math.sin(0.13 * y + Math.sin(x * 0.23)) + 0.22 * Math.cos(x * 0.29 + y * 0.18)
  const nose = bridge + tip + wing + nostril
  // Blend the rounded, bulbous end back into the carved ridge.
  const dome = 19 + 30 * Math.sqrt(Math.max(0, 1 - (x / 24) ** 2 - ((y - 400) / 18) ** 2))
  const round = Math.exp(-((a / 23) ** 6 + ((y - 400) / 18) ** 6)) * (dome - nose)
  return cheek + socket + lid + groove + nose + round + lips + mouth + chin + carved
}

function skin(x: number, y: number) {
  const w = profile(sections, y, 1)
  const depth = Math.sqrt(Math.max(0, 1 - (x / w) ** 2))
  return profile(sections, y, 2) + profile(sections, y, 3) * depth + relief(x, y) * clamp(3 * depth, 0, 1)
}
function wash(c: Pen, x: number, y: number, w: number, h: number, tone: string) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0.12, 0, 0, 1)
  g.addColorStop(0, tone)
  g.addColorStop(1, tone.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

export function pigment() {
  const c = sheet(1024, 1216),
    rand = random(100781)
  c.scale(1024 / 288, 1216 / 342)
  c.translate(144, -234)
  c.fillStyle = '#73332d'
  c.fillRect(-144, 234, 288, 342)
  wash(c, 0, 370, 129, 210, '#a9584799')
  wash(c, 0, 422, 71, 25, '#470f15b0')
  wash(c, 0, 500, 68, 61, '#a8534596')
  wash(c, 0, 266, 222, 28, '#1b101b9c')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    wash(c, 121, 394, 37, 150, '#36182161')
    wash(c, 55, 333, 62, 27, '#31141cdb')
    wash(c, 67, 373, 46, 23, '#ce846c4c')
    wash(c, 72, 417, 52, 27, '#6f241b57')
    wash(c, 37, 373, 23, 46, '#4a0e1369')
    wash(c, 19, 412, 14, 5, '#2b0b0bdc')
    wash(c, 35, 400, 5, 12, '#4614149a')
    wash(c, 47, 451, 10, 12, '#300912b0')
    wash(c, 97, 307, 31, 32, '#5025226a')
    wash(c, 52, 443, 34, 14, '#280e18aa')
    wash(c, 18, 391, 8, 11, '#f4c19d27')
    wash(c, 61, 382, 22, 8, '#ffd9bc1a')
    c.fillStyle = '#351015'
    c.beginPath()
    c.ellipse(19, 411, 6.4, 2.22, -0.26, 0, tau)
    c.fill()
    // The painted roots are also visible when the individual fibres
    // become smaller than a pixel and the distant mesh omits them.
    c.fillStyle = '#211319'
    c.fill(new Path2D('M16 320 L17 305 Q58 306 95 318 Q103 331 90 341 L86 328 Z'))
    c.fill(new Path2D('M0 424 Q30 425 65 435 Q77 461 55 484 Q68 452 41 447 Q25 441 0 442 Z'))
    c.fill(new Path2D('M0 498 Q16 499 14 504 L18 516 L0 515 Z'))
    // Narrow asymmetric openings give the mask its sidelong glance.
    const eye = new Path2D('M28 343 C35 330 56 331 76 345 C60 346 41 346 28 343Z')
    c.fillStyle = '#fff0d9'
    c.fill(eye)
    c.save()
    c.clip(eye)
    const iris = 51 - s * 3
    c.fillStyle = '#1c0e13'
    c.beginPath()
    c.arc(iris, 338, 8.1, 0, tau)
    c.fill()
    c.fillStyle = '#080911'
    c.beginPath()
    c.arc(iris, 338, 6.4, 0, tau)
    c.fill()
    c.fillStyle = '#ffecd0'
    c.beginPath()
    c.arc(iris - 2.6 * s, 336.5, 1.2, 0, tau)
    c.fill()
    c.restore()
    c.strokeStyle = '#3a1117'
    c.lineWidth = 1.32
    c.stroke(eye)
    c.strokeStyle = '#32101582'
    c.lineWidth = 1.42
    c.stroke(new Path2D('M23 341 Q40 320 73 339 M28 350 Q50 358 81 349 M34 358 Q51 368 84 355'))
    c.restore()
  }
  c.fillStyle = '#64221c'
  c.fill(new Path2D('M-42 442 Q-18 441 0 446 Q18 441 42 442 C28 456 21 476 0 473 C-21 476 -28 456 -42 442'))
  c.fillStyle = '#390d17'
  c.fill(new Path2D('M-37 445 Q0 452 37 445 Q20 465 0 466 Q-20 465 -37 445'))
  c.fillStyle = '#f6dcc5'
  c.fill(new Path2D('M-29 446 Q0 453 29 446 Q14 456 0 456 Q-14 456 -29 446'))
  c.fillStyle = '#b85a48'
  c.fill(new Path2D('M-24 459 Q0 457 24 459 Q0 481 -24 459'))
  for (let j = 0; j < 41000; j++) {
    const x = rand() * 288 - 144,
      y = 234 + rand() * 342
    c.fillStyle = rand() > 0.51 ? '#2b172317' : '#f7d6b515'
    c.fillRect(x, y, rand() * 1.9, 0.22 + rand() * 0.93)
  }
  const material = painted(c, 0.417)
  material.metalness = 0.092
  return material
}
function hair() {
  const rand = random(3918),
    b = new Batch()
  const tuft = (
    s: number,
    x: number,
    y: number,
    dx: number,
    h: number,
    curl: number,
    w: number,
    depth: number,
  ) => {
    const tone = color(
      ['#140d12', '#2a171b', '#1b1317', '#150d11', '#482729'][Math.floor(rand() * 5)],
      0.58 + rand() * 0.51,
    )
    const node = (t: number, side: number) => {
      const px = s * (x + t * dx + curl * Math.sin(Math.PI * t) + w * side * (1.11 - t))
      const py = y + h * t
      return point(px, py, skin(px, py) + 2 + depth + Math.sin(t * Math.PI) * 2.2)
    }
    for (let k = 0; k < 3; k++)
      b.quad(
        node(k / 3, 1),
        node(k / 3, -1),
        node((k + 1) / 3, -1),
        node((k + 1) / 3, 1),
        color(tone, 1 + k * 0.21),
        tone,
      )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 310; i++) {
      const q = rand()
      const x = 15 + 79 * q
      const y = 318 + 7 * q + 13 * q ** 5 + rand() * 7 + Math.sin(11 * q) * 2
      tuft(s, x, y, -4 + 6 * q + rand() * 11, -18 + 7 * q + rand() * 6, -1 + rand() * 3, 1.23, rand() * 4)
      if (q > 0.83) tuft(s, x + 6, 311 + rand() * 7, 1 - q * 6, 19 + rand() * 13, 6, 0.86, rand() * 3)
    }
    for (let i = 0; i < 530; i++) {
      const q = rand()
      const x = 1 + 65 * q,
        y = 419 + rand() * 10 + q * 10 + 1.8 * Math.sin(11 * q)
      const tail = 40 * q ** 4.5
      tuft(
        s,
        x,
        y,
        -2 + q * 9 - tail * 0.52 + rand() * 8,
        10.5 + rand() * 9 + tail,
        rand() * 4 + q ** 2 * 5.8,
        1.19,
        rand() * 3.62,
      )
    }
    for (let i = 0; i < 133; i++) {
      const x = rand() * 15
      tuft(
        s,
        x,
        495 + rand() * 6 + x * x * 0.02,
        rand() * 6 - 1 + x * 0.12,
        11 + rand() * 10 - x * 0.51,
        -1.36,
        0.98,
        rand() * 3,
      )
    }
  }
  return b.build(new MeshBasicMaterial({ side: DoubleSide, vertexColors: true }))
}
export function carving(mat: Material, far: boolean) {
  const root = new Group()
  root.add(
    surface(
      far ? 36 : 106,
      far ? 39 : 138,
      mat,
      (u, t) => {
        const x = profile(sections, 244 + t * 323, 1) * Math.sin((u - 0.5) * Math.PI)
        const y = 244 + t * 323
        return point(x, y, skin(x, y))
      },
      (q) => [q.x / 288 + 0.5, 1 - (412 - q.y - 234) / 342],
    ),
  )
  if (!far) root.add(hair())
  // A return around the hollow cheek edge keeps the shell opaque during
  // the turn, when the camera sees behind the chin.
  const inside = new MeshBasicMaterial({ color: '#29131a', side: DoubleSide })
  root.add(
    surface(far ? 12 : 38, far ? 10 : 36, inside, (u, t) => {
      const y = 244 + 323 * t,
        a = Math.PI * (0.5 + u)
      return point(
        profile(sections, y, 1) * Math.sin(a),
        y,
        profile(sections, y, 2) + profile(sections, y, 3) * Math.cos(a) * 0.78,
      )
    }),
  )
  return root
}
