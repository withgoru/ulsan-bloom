import { CanvasTexture, DoubleSide, Float32BufferAttribute, MeshBasicMaterial, SRGBColorSpace } from 'three'
import { sheet, type Pen } from '../../canvas.ts'
import { Batch, color, tau, v } from '../../scene/mesh.ts'

// All the glass and enamel inserts share one sheet. The panels are separated
// by gutters so their mip levels stay clean in the garden's wider shots.
const tiles = {
  grille: [8, 8, 928, 176],
  lens: [1068, 8, 352, 352],
  hd: [8, 202, 160, 84],
  indicator: [200, 202, 328, 94],
  plate: [8, 320, 640, 220],
  script: [682, 214, 284, 106],
  rear: [680, 390, 580, 204],
  name: [8, 560, 400, 62],
} as const
type Tile = keyof typeof tiles

function gradient(c: Pen, height: number, stops: string[]) {
  const g = c.createLinearGradient(0, 0, 0, height)
  stops.forEach((t, i) => g.addColorStop(i / (stops.length - 1), t))
  return g
}

function grille(c: Pen) {
  // Recessed rectangular cells, with the bright edge on the lower lip.
  c.fillStyle = gradient(c, 176, ['#0a0e0f', '#181c1d', '#0e1214'])
  c.fillRect(0, 0, 928, 176)
  for (let x = 4; x <= 924; x += 20) {
    c.fillStyle = '#05090a'
    c.fillRect(x - 2, 0, 4, 176)
    c.fillStyle = '#43484a'
    c.fillRect(x, 0, 2, 176)
    c.fillStyle = '#888e8a'
    c.fillRect(x, 0, 0.65, 176)
  }
  for (let y = 8; y <= 168; y += 20) {
    c.fillStyle = '#090d0e'
    c.fillRect(0, y, 928, 3.8)
    c.fillStyle = '#464949'
    c.fillRect(0, y - 2.4, 928, 2.4)
    c.fillStyle = '#989c94'
    c.fillRect(0, y - 2.7, 928, 0.9)
  }
  c.fillStyle = gradient(c, 176, ['#000c', '#0001', '#0000', '#0000', '#0006'])
  c.fillRect(0, 0, 928, 176)
}

function headlight(c: Pen) {
  c.translate(176, 176)
  const ring = (r: number, ink: string | CanvasGradient) => {
    c.fillStyle = ink
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.fill()
  }
  // The silver bowl reflects a blue horizon through the fluted convex lens.
  const g = c.createLinearGradient(0, -176, 0, 176)
  ;[
    '#1f302e',
    '#79949b',
    '#e4e9de',
    '#77796a',
    '#404842',
    '#646b61',
    '#b1b8a6',
    '#fdfaed',
    '#555f60',
  ].forEach((ink, i) => g.addColorStop([0, 0.14, 0.32, 0.402, 0.46, 0.6, 0.73, 0.86, 1][i], ink))
  ring(176, g)
  for (let j = 0; j < 112; j++) {
    const a = (tau * j) / 112
    c.beginPath()
    c.moveTo(73 * Math.cos(a), 73 * Math.sin(a))
    c.arc(0, 0, 169, a, a + 0.029)
    c.fillStyle = j % 3 === 0 ? '#18202335' : '#ffffed39'
    c.fill()
  }
  const focus = c.createRadialGradient(-8, -14, 7, 0, 0, 82)
  ;['#fff8df', '#fffceb', '#8d958a', '#42473e', '#202a2844', '#ffffff0a'].forEach((ink, i) =>
    focus.addColorStop([0, 0.19, 0.29, 0.39, 0.73, 1][i], ink),
  )
  ring(82, focus)
  c.beginPath()
  c.arc(0, 0, 167, 0, tau)
  c.clip()
  // The centre and the two shoulders have different lens prisms.
  for (let x = -170; x <= 170; x += Math.abs(x) < 93 ? 9 : 15) {
    const width = Math.abs(x) < 93 ? 9 : 15
    const rib = c.createLinearGradient(x, 0, x + width, 0)
    rib.addColorStop(0, '#142b306d')
    rib.addColorStop(0.25, '#e6f9ef70')
    rib.addColorStop(0.55, '#d9eee711')
    rib.addColorStop(1, '#2635324a')
    c.fillStyle = rib
    c.fillRect(x, -170, width, 340)
  }
  for (let j = -7; j <= 7; j++) {
    c.fillStyle = '#212e3150'
    c.fillRect(-167, j * 19, 334, 2)
    c.fillStyle = '#fffff078'
    c.fillRect(-167, j * 19 + 2, 334, 1.4)
  }
  const rim = c.createRadialGradient(0, 0, 101, 0, 0, 167)
  rim.addColorStop(0, '#141f1800')
  rim.addColorStop(0.72, '#1c271a55')
  rim.addColorStop(0.82, '#f5f7e29a')
  rim.addColorStop(1, '#263127a8')
  ring(167, rim)
  c.fillStyle = '#f7ffff99'
  c.fill(new Path2D('M-133 -62Q-78 -165 36 -137L16 -112Q-49 -115 -133 -62M73 -122Q110 -107 122 -84L72 -102Z'))
  c.fillStyle = '#fffdeac9'
  c.fill(new Path2D('M-91 98Q-14 165 84 109Q12 181 -91 98'))
}

// On the early rectangular badge each of the three white shapes is solid.
// The negative spaces between the two uprights form the H in the photograph.
function badge(c: Pen) {
  c.fillStyle = '#171b1d'
  c.fillRect(0, 0, 160, 84)
  c.strokeStyle = '#e3e2d7'
  c.lineWidth = 6
  c.strokeRect(4, 4, 152, 76)
  c.fillStyle = gradient(c, 84, ['#bfc2c3', '#fffcf4', '#d6d8ce'])
  c.fill(new Path2D('M20 20H50V36H56V20H86V64H56V48H50V64H20ZM92 20H117A22 22 0 0 1 117 64H92Z'))
}

// A single continuous lower-case badge with a descending p and curled y.
function pony(c: Pen, paint: string | CanvasGradient) {
  c.fillStyle = paint
  c.fill(
    new Path2D(
      'M0 86V20Q0 0 19 0H48Q63 0 69 13Q78 0 99 0Q115 0 125 11Q130 0 148 0H174Q192 0 192 18V59H172V28Q172 18 163 18T154 28V59H134V39Q126 59 100 59Q78 59 69 43Q58 64 28 57V86Q28 97 14 97T0 86Z' +
        'M25 30A12 12 0 1 0 49 30A12 12 0 1 0 25 30ZM87 30A12 12 0 1 0 111 30A12 12 0 1 0 87 30Z' +
        'M193 0H214Q227 0 227 14V28Q227 38 236 38Q243 38 243 28V14Q243 0 256 0Q270 0 270 14V66C270 109 203 109 203 78C203 62 225 61 226 73Q228 84 238 78Q244 75 244 65V53C233 65 200 60 197 38V17Q197 6 193 0Z',
    ),
    'evenodd',
  )
}

function plate(c: Pen) {
  c.fillStyle = gradient(c, 220, ['#e5e4d8', '#fffdf5', '#f3efe4'])
  c.fillRect(0, 0, 640, 220)
  c.lineWidth = 6
  c.strokeStyle = '#b1371b'
  c.strokeRect(5, 5, 630, 210)
  c.translate(103, 29)
  c.scale(1.61, 1.65)
  pony(c, '#c43c1c')
}

function signal(c: Pen, rear: boolean) {
  const h = rear ? 204 : 94
  const strips = rear ? [0, 97, 443, 580] : [0, 134, 328]
  const white = ['#7e806d', '#fdf6cf', '#9b9270', '#fffbe0']
  const red = ['#680c14', '#e41c22', '#9e0915', '#ff4033']
  const amber = ['#9f4207', '#ffae10', '#dc6504', '#ffc239']
  const colours = rear ? [white, red, amber] : [white, amber]
  for (let i = 0; i < colours.length; i++) {
    const x = strips[i]
    const w = strips[i + 1] - x
    c.fillStyle = gradient(c, h, colours[i])
    c.fillRect(x, 0, w, h)
    c.fillStyle = '#24160ebb'
    c.fillRect(x, 0, 6, h)
    for (let j = x + 8; j < x + w - 1; j += 7) {
      c.fillStyle = '#390d0a63'
      c.fillRect(j, 0, 2, h)
      c.fillStyle = '#fffee882'
      c.fillRect(j + 2, 0, 1.6, h)
    }
    for (let k = 0; k < h; k += 11) {
      c.fillStyle = '#fff2dc55'
      c.fillRect(x + 4, k, w - 6, 1.7)
    }
    c.strokeStyle = '#3f250c83'
    c.lineWidth = 4
    c.strokeRect(x + 3, 2, w - 6, h - 4)
  }
}

function inserts() {
  const c = sheet(1440, 640)
  function paint(id: Tile, draw: (pen: Pen) => void) {
    const [x, y, w, h] = tiles[id]
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    draw(c)
    c.restore()
  }
  paint('lens', headlight)
  paint('grille', grille)
  paint('hd', badge)
  paint('plate', plate)
  paint('indicator', (c) => signal(c, false))
  paint('rear', (c) => signal(c, true))
  paint('script', (c) => pony(c, gradient(c, 100, ['#8e928a', '#fffffe', '#c0c5bd', '#ffffff'])))
  paint('name', (c) => {
    c.fillStyle = '#d3d7cc'
    c.fill(
      new Path2D(
        'M0 0H12V23H39V0H51V58H39V35H12V58H0ZM54 0H70L83 22L97 0H112L89 34V58H77V34Z' +
          'M116 0H128V46H154V0H166V57H116ZM172 0H185L211 35V0H223V58H211L184 22V58H172Z' +
          'M230 0H269L282 14V45L269 58H230ZM242 12V46H265L270 40V18L265 12Z' +
          'M286 58V14L298 0H337V58H325V39H298V58ZM298 27H325V12H303L298 18ZM344 0H356V58H344Z',
      ),
      'evenodd',
    )
  })
  const map = new CanvasTexture(c.canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return map
}

export class Inserts {
  private batch = new Batch()
  private uv: number[] = []

  // Nose faces +X. Increasing image X points to -Z at the nose and +Z at
  // the tail. Mirrored signal pairs always have their amber half outboard.
  panel(id: Tile, x: number, y: number, z: number, width: number, height: number, side = 1) {
    const [u, t, w, h] = tiles[id]
    const cols = id === 'lens' ? 12 : 1
    const at = (i: number, j: number) => {
      const a = i / cols - 0.5,
        b = j / cols - 0.5
      this.uv.push((u + 1 + (a + 0.5) * (w - 2)) / 1440, 1 - (t + 1 + (0.5 - b) * (h - 2)) / 640)
      const dome = id === 'lens' ? 0.026 * Math.max(0, 1 - 4 * (a * a + b * b)) : 0
      return v(x + dome, y + b * height, z - side * a * width)
    }
    for (let j = 0; j < cols; j++)
      for (let i = 0; i < cols; i++)
        this.batch.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), color('#ffffff'))
  }

  build() {
    const m = this.batch.build(new MeshBasicMaterial({ map: inserts(), alphaTest: 0.4, side: DoubleSide }))
    m.geometry.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    m.name = 'inserts'
    m.material.userData.localLighting = true
    return m
  }
}
