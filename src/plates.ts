import { dot, sheet, type Pen } from './canvas.ts'
import { random } from './world.ts'
import type { Page } from './field.ts'

// Small field-guide plates. The same ink lines appear at both thumbnail
// size and on the open leaf. Coordinates are relative to a 280 × 166 page.
const pen = '#304947'
type Ink = string | CanvasGradient
function stroke(c: Pen, path: string, fill?: Ink, line = pen, width = 1.35) {
  const p = new Path2D(path)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke(p)
  }
}
function wash(c: Pen, y: number, h: number, ...stops: string[]) {
  const g = c.createLinearGradient(0, y, 0, y + h)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
function eye(c: Pen, x: number, y: number, r: number, tone: string) {
  dot(c, x, y, r + 1.4, tone)
  dot(c, x, y, r, pen)
  dot(c, x - 0.6, y - 0.7, r * 0.32, '#fffbea')
}
function ripples(c: Pen, y: number) {
  const rng = random(7381)
  for (let i = 0; i < 48; i++) {
    const x = 26 + rng() * 191
    const h = y + rng() * (156 - y)
    stroke(
      c,
      `M${x} ${h}q9 -1 ${rng() * 36} 0`,
      undefined,
      i % 4 ? '#2e807c4a' : '#35676985',
      0.4 + rng() * 1.8,
    )
  }
}
function egret(c: Pen) {
  ripples(c, 130)
  stroke(c, 'M127 88L124 111L109 138M141 90L145 111L142 143', undefined, '#343c42', 3.5)
  stroke(c, 'M119 81Q122 104 127 95L132 82 M136 96L141 103L145 85', '#dce1d5')
  stroke(
    c,
    'M69 96 Q93 64 112 64 C131 62 155 77 156 59 C157 45 129 32 155 17 Q164 8 175 17 L178 23 Q172 27 158 27 C146 33 171 50 169 66 Q175 103 122 94 L97 92 L84 99 L88 94Z',
    wash(c, 32, 66, '#fffef2', '#fffdf8', '#bacdc6'),
  )
  stroke(c, 'M171 18L216 25L172 24Z', '#efaf38')
  stroke(
    c,
    'M175 21L197 23M152 19Q137 19 130 26M154 21Q142 23 134 30M155 25Q142 28 140 32',
    undefined,
    '#7e8d82',
    0.95,
  )
  eye(c, 166, 19.5, 1.8, '#c8a651')
  stroke(c, 'M147 75Q123 56 99 74L66 98Q106 93 135 85Q148 82 147 75Z', '#fffcf2', '#6b837f')
  for (let i = 0; i < 8; i++)
    stroke(c, `M${133 - i * 3} ${73 + i * 0.8} q-9 12 ${-44 - i} ${17 + i}`, undefined, '#94a9a1', 0.72)
  stroke(
    c,
    'M161 76Q170 56 153 37M153 75Q155 80 152 88M119 135Q126 131 134 135M127 142Q143 138 154 142',
    undefined,
    '#648c8b',
    1.1,
  )
}
function duck(c: Pen) {
  ripples(c, 117)
  stroke(
    c,
    'M51 76Q81 84 119 73Q139 68 163 75L189 67Q230 109 181 118Q120 134 67 101Z',
    wash(c, 70, 56, '#664f36', '#b3a084', '#e4ded0'),
  )
  stroke(c, 'M60 91Q44 94 43 72L79 85Q69 81 71 75Q91 78 102 88L85 107Z', '#243836')
  stroke(c, 'M54 83Q42 80 48 70Q53 65 56 73Q56 79 50 76', undefined, '#2c4340', 3.8)
  stroke(
    c,
    'M150 77Q164 69 160 51C152 27 194 20 201 42L204 51Q201 60 185 63L190 72Q164 85 150 77Z',
    wash(c, 33, 48, '#194044', '#317857', '#14534c', '#0f3544'),
  )
  stroke(c, 'M197 49Q214 56 229 55Q231 65 196 59L193 56Z', '#efa82d')
  stroke(c, 'M205 57Q217 60 226 57', undefined, '#815831', 1.1)
  eye(c, 190, 45, 2.9, '#b99556')
  stroke(
    c,
    'M148 78Q173 86 190 70Q224 96 195 112Q185 115 172 117Q178 93 148 78',
    wash(c, 76, 38, '#89482f', '#673324', '#b5714a'),
  )
  stroke(c, 'M150 76Q168 84 189 70', undefined, '#fffbea', 5)
  stroke(c, 'M160 84Q129 63 92 82L70 89L112 102Q148 105 160 84Z', wash(c, 76, 25, '#d3c1a7', '#8d7553'))
  stroke(c, 'M75 89L127 95L121 102L86 97Z', '#515d94', '#fcf2d3', 2)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++)
      stroke(c, `M${105 + i * 7 - j * 5} ${79 + 4 * j}q2 5 7 0`, undefined, '#645241', 0.9)
  for (let i = 0; i < 12; i++)
    stroke(c, `M${117 + i * 4} ${108 + Math.sin(i * 6) * 2}l-4 5`, undefined, '#826954', 0.68)
}
function swallow(c: Pen) {
  stroke(
    c,
    'M135 77Q91 50 40 12Q81 16 126 41Q160 62 157 79Z',
    wash(c, 10, 70, '#14283c', '#35546f', '#52798a'),
  )
  stroke(
    c,
    'M107 86Q136 74 167 59Q184 40 205 53L219 56L206 62Q185 96 134 96L70 134L102 98L44 108L95 86Z',
    wash(c, 52, 51, '#253e59', '#3a576b', '#f2ddbb', '#fdf2d5'),
  )
  stroke(c, 'M180 53Q205 46 208 62L197 70L181 69Z', '#a54e34')
  stroke(c, 'M184 55Q190 45 203 51L211 59L190 56Z', '#213446')
  stroke(c, 'M203 56L220 55L205 61Z', '#303f45')
  eye(c, 196, 53.6, 2.3, '#9b7754')
  stroke(
    c,
    'M129 83Q172 61 179 76Q170 119 209 150Q142 124 129 83Z',
    wash(c, 76, 71, '#365975', '#142d47', '#233249'),
  )
  for (let i = 0; i < 7; i++) {
    stroke(
      c,
      `M${138 + i * 6} ${90 - i * 0.84}Q${150 + i * 4.4} 116 ${188 + i * 3} ${138 + i * 1.4}`,
      undefined,
      '#78959c',
      0.92,
    )
    stroke(
      c,
      `M${135 + i * 2} ${71 - i * 2}Q${112 - i * 2} 44 ${55 + i * 3} ${20 + i * 0.6}`,
      undefined,
      '#94abb2',
      0.76,
    )
  }
  stroke(c, 'M136 83Q147 98 174 90M116 80L66 100M110 95L83 121', undefined, '#a4b7b6', 1.2)
}
function salmon(c: Pen) {
  ripples(c, 135)
  c.save()
  c.translate(133, 82)
  c.rotate(-0.19)
  c.translate(-133, -82)
  const shape =
    'M68 75Q135 24 209 61Q236 68 246 85L238 85L215 83L239 90Q223 107 185 108Q100 109 66 92Q53 91 28 116Q32 90 28 58Q46 73 68 75Z'
  stroke(c, 'M118 58Q138 25 144 25L164 52Z M86 72Q99 46 107 61Z M80 86L72 118L126 101Z', '#89785a')
  stroke(c, shape, wash(c, 48, 63, '#3b6157', '#8b9781', '#aca98b', '#c47965', '#e7ceac', '#fff5df'))
  c.save()
  c.clip(new Path2D(shape))
  const rng = random(48701)
  for (let i = 0; i < 235; i++) {
    const x = 60 + rng() * 140,
      y = 45 + rng() * 53
    if (y < 75) dot(c, x, y, rng() * 1.09 + 0.2, '#17373b96')
    else stroke(c, `M${x} ${y}q-3 2 1 4`, undefined, '#fff7cb7c', 0.72)
  }
  c.restore()
  stroke(
    c,
    'M195 60Q184 76 200 96Q210 106 215 96 M200 65Q194 77 205 92M239 82L213 79',
    undefined,
    '#364946',
    1.3,
  )
  stroke(c, 'M181 91Q154 107 164 119L189 96Z M136 103L114 114L121 101', '#966949')
  eye(c, 216, 72, 3.5, '#edd69a')
  for (let i = 0; i < 7; i++) stroke(c, `M65 ${78 + i * 2}L32 ${64 + 7 * i}`, undefined, '#40554d', 0.9)
  c.restore()
}

function symbol(c: Pen, id: Page, known: boolean) {
  const ink = known ? '#1e6f62' : '#637d70'
  const path = (s: string, width = 2.5, fill?: string) => stroke(c, s, fill, ink, width)
  if (id === 'duck') path('M69 74q17 -12 36 0t36 0t36 0t36 0M80 94q15 -10 30 0t30 0t30 0t30 0')
  if (id === 'swallow') {
    path('M105 124L166 51M114 114Q95 78 139 55L137 66Q148 45 181 38Q177 79 150 87L163 86Q153 109 114 114Z')
    for (let i = 0; i < 4; i++)
      path(`M${120 + i * 9} ${105 - i * 11}l-2 -12 M${120 + i * 9} ${105 - i * 11}l13 -4`, 1)
  }
  if (id === 'egret') path('M140 128L139 41M139 95L109 61M140 95L171 59M137 111L127 120')
  if (id === 'salmon') {
    path('M88 108Q137 93 189 108M98 115Q143 124 179 115M109 82L83 57M166 80L185 50M140 70L143 31')
    for (const [x, y, r] of [
      [104, 46, 6],
      [133, 90, 9],
      [184, 76, 5],
      [168, 32, 4],
    ])
      dot(c, x, y, r, ink)
  }
  if (id === 'stars') {
    if (!known)
      path(
        'M65 106Q77 64 139 66Q208 71 214 106 M66 103L214 103M84 91L84 103 M115 69L115 103M160 69L160 103M192 80L192 103',
      )
    const pts = known
      ? [
          [56, 87],
          [105, 61],
          [165, 78],
          [193, 64],
          [218, 39],
          [204, 81],
          [153, 105],
        ]
      : [
          [111, 43],
          [166, 32],
        ]
    if (known) {
      path(
        'M56 87Q77 49 116 62Q185 89 193 64Q193 48 218 39L207 61L230 66L203 73Q172 117 119 108Q64 115 56 87Z',
        2,
        '#8bb3b9',
      )
      path('M108 97L141 125L133 94', 1.5, '#719aa3')
      path('M56 87L105 61L165 78L193 64L218 39L204 81L153 105', 1.2)
    }
    for (const [x, y] of pts) {
      dot(c, x, y, 6, ink)
      dot(c, x, y, 4, '#ecc26d')
    }
    path('M76 120q15 -8 30 0t30 0M150 122q14 -10 28 0t28 0', 1.9)
  }
  if (id === 'chime') {
    path(
      'M140 15L140 44M100 86Q117 77 113 59Q120 28 140 39Q163 32 167 59Q163 77 180 86Z M142 86L142 111M141 106Q157 117 141 130Q126 117 141 106M141 130L135 142L149 142Z',
      2,
      known ? '#b2c0a6' : undefined,
    )
    path('M106 77L173 77M114 55L166 55M191 56Q208 72 187 88M88 55Q74 68 91 84', 1.75)
  }
  if (id === 'glow') {
    path('M117 133L129 39M115 102L124 103M122 67L129 68M152 127L147 46M146 81L154 81', 4)
    for (const [x, y, s] of [
      [120, 87, -1],
      [114, 71, -1],
      [157, 74, 1],
      [142, 99, 1],
      [160, 55, 1],
    ]) {
      path(
        `M${x} ${y}q${s * 23} -18 ${s * 42} -15Q${x + s * 15} ${y + 4} ${x} ${y}Z`,
        1.6,
        known ? '#7c9e70' : undefined,
      )
    }
    for (const [x, y] of [
      [103, 47],
      [181, 111],
      [136, 79],
      [146, 29],
      [84, 99],
    ])
      dot(c, x, y, 4, known ? '#c57966' : ink)
  }
}

export function plate(id: Page, known: boolean) {
  const c = sheet(560, 332)
  c.scale(2, 2)
  c.lineJoin = c.lineCap = 'round'
  if (known) {
    const rng = random(7732)
    for (let j = 0; j < 35; j++) {
      c.beginPath()
      c.ellipse(
        79 + rng() * 122,
        48 + rng() * 73,
        26 + rng() * 31,
        13 + rng() * 26,
        rng() * 3,
        0,
        Math.PI * 2,
      )
      c.fillStyle = j % 3 ? '#6da7860c' : '#e7a6460f'
      c.fill()
    }
  }
  if (known && id === 'egret') egret(c)
  else if (known && id === 'duck') duck(c)
  else if (known && id === 'swallow') swallow(c)
  else if (known && id === 'salmon') salmon(c)
  else symbol(c, id, known)
  return c.canvas
}
