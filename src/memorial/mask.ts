import {
  DirectionalLight,
  DoubleSide,
  Group,
  LOD,
  HemisphereLight,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Scene,
} from 'three'
import { carving, pigment } from './face.ts'
import { headdress } from './headdress.ts'
import { painted, point, profile, surface } from './sculpt.ts'
import { random } from '../world.ts'
import { sheet, type Pen } from '../canvas.ts'
import { Batch, color, tau } from '../scene/mesh.ts'

export const gold = '#f1b555',
  pearl = '#fff2d0',
  black = '#151629',
  scarlet = '#c42a32',
  jade = '#087567'
export const lacquer = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })

// Soft side lighting reveals the nose, cheekbones and polished chin. The
// rest of the stage uses its own painted lighting.
export function maskLights(scene: Scene) {
  const key = new DirectionalLight('#fff6ed', 2.46)
  key.position.set(-3, 4, 4)
  const back = new DirectionalLight('#afdcff', 2.37)
  back.position.set(3, 5, -4)
  const bounce = new HemisphereLight('#e4edff', '#ffddce', 1.37)
  scene.add(key, back, bounce)
}
function woven(c: Pen) {
  const rand = random(617)
  c.fillStyle = '#161321'
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  for (let j = 0; j < 34000; j++) {
    c.fillStyle = j % 3 ? '#bab5bd19' : '#70323c23'
    c.fillRect(rand() * c.canvas.width, rand() * c.canvas.height, 1 + rand() * 1.22, 1 + rand() * 2.4)
  }
}
function emblem(c: Pen, x: number, y: number, r: number, n: number) {
  c.save()
  c.translate(x, y)
  for (let i = 0; i < n; i++) {
    c.rotate(tau / n)
    c.beginPath()
    c.ellipse(0, -r * 0.67, r * (n === 6 ? 0.257 : 0.067), r * 0.31, 0, 0, tau)
    if (n === 6) c.stroke()
    else c.fill()
  }
  c.beginPath()
  c.arc(0, 0, r * 0.29, 0, tau)
  c.stroke()
  c.restore()
}
const hatShape = [
  [105, 4, -52, 4],
  [109, 56, -52, 52],
  [123, 86, -51, 78],
  [151, 99, -53, 94],
  [162, 101, -43, 99],
  [166, 109, -32, 112],
  [185, 123, -18, 123],
  [222, 130, -8, 125],
  [259, 132, -6, 128],
  [274, 131, -6, 127],
]
function brocade() {
  const c = sheet(1536, 384)
  woven(c)
  c.fillStyle = c.strokeStyle = '#e8dfda'
  c.lineWidth = 2.32
  for (const side of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const x = 768 + side * (94 + i * 72)
      for (let j = 0; j < 4; j++) emblem(c, x + side * (j % 2) * 15, 164 + j * 60, 18, 12)
    }
  c.strokeStyle = '#d8d2cd'
  c.lineWidth = 5
  for (const s of [-1, 1]) {
    c.beginPath()
    c.moveTo(768 + s * 63, 380)
    c.lineTo(768 + s * 61, 154)
    c.lineTo(768 + s * 96, 8)
    c.stroke()
    c.beginPath()
    c.moveTo(768 + s * 48, 380)
    c.lineTo(768 + s * 46, 151)
    c.stroke()
    c.beginPath()
    c.moveTo(768 + s * 60, 139)
    c.lineTo(768 + s * 259, 140)
    c.stroke()
  }
  c.fillStyle = '#fff0df'
  for (let i = 0; i < 17; i++) c.fillRect(721, 151 + 13.9 * i, 94, 5)
  const flap = sheet(490, 224)
  flap.fillStyle = '#283459'
  flap.fillRect(0, 0, 490, 224)
  flap.strokeStyle = '#e3dbcf'
  flap.lineWidth = 4.1
  emblem(flap, 235, 112, 65, 6)
  for (const x of [329, 368]) {
    flap.beginPath()
    flap.moveTo(x, -11)
    flap.quadraticCurveTo(x - 31, 126, x + 18, 241)
    flap.stroke()
  }
  const blue = painted(flap, 0.79)
  return { black: painted(c, 0.88), blue }
}
function courtHat(root: Group, cloth: ReturnType<typeof brocade>, far: boolean) {
  const cap = surface(far ? 28 : 100, far ? 11 : 32, cloth.black, (u, t) => {
    const a = (u - 0.5) * tau,
      y = 105 + 169 * t
    const x = Math.sin(a) * profile(hatShape, y, 1)
    return point(
      x,
      y + Math.min(1, t * 2) * 6 * (1 - Math.cos(a)),
      profile(hatShape, y, 2) + Math.cos(a) * profile(hatShape, y, 3),
    )
  })
  root.add(cap)
  const hood = new MeshStandardMaterial({ color: '#171323', roughness: 0.9, side: DoubleSide })
  root.add(
    surface(far ? 24 : 54, far ? 6 : 24, hood, (u, t) => {
      const edge = 0.45 - 0.11 * t ** 6
      const a = edge * Math.PI + (2 - 2 * edge) * Math.PI * u
      const fold = 4 * Math.cos(21 * a + 3 * t)
      const width = 118 + 30 * t + 8 * Math.sin(7 * t) + fold
      return point(
        width * Math.sin(a),
        222 + 302 * t + 10 * t * Math.sin(a * 4),
        -35 + (124 + fold + 21 * t) * Math.cos(a),
      )
    }),
  )
  const copper = new MeshStandardMaterial({
    color: '#cc843e',
    metalness: 0.36,
    roughness: 0.29,
    side: DoubleSide,
  })
  const rim = new Batch()
  for (const s of [-1, 1]) {
    const paddle = (u: number, t: number) => {
      const edge = Math.sqrt(1 - (2 * u - 1) ** 2)
      return point(s * (96 + 158 * u), 214 + 59 * u + 39 * (2 * t - 1) * edge, -28 - 29 * u + 8 * edge)
    }
    root.add(surface(far ? 14 : 42, far ? 1 : 4, cloth.blue, paddle))
    if (!far)
      for (const edge of [0, 1])
        for (let j = 0; j < 42; j++)
          rim.pole(paddle(j / 42, edge), paddle((j + 1) / 42, edge), 2, 2, '#634438', 6)
    rim.ellipsoid(point(s * 123, 382, 4), 14, 32, 12, color('#784034'), 14, 8)
    rim.ellipsoid(point(s * 125, 399, 11), 5, 6, 5, color('#c69451'))
    const joint = new Group()
    joint.name = 'earring'
    joint.position.copy(point(s * 125, 399, 11))
    const loop = surface(far ? 13 : 39, far ? 4 : 9, copper, (u, t) => {
      const a = u * tau,
        h = t * tau
      const across = (14.7 + 3 * Math.cos(h)) * Math.cos(a)
      const offset = 3 * Math.sin(h)
      return point(
        s * (127 + 0.66 * across + 0.75 * offset),
        424 + (24 + 3 * Math.cos(h)) * Math.sin(a),
        9 - 0.75 * across + 0.66 * offset,
      )
    })
    loop.position.copy(joint.position).negate()
    const bead = new Batch()
    bead.ellipsoid(point(s * 128, 449, 9), 4.7, 4.7, 4.7, color('#daaf7b'))
    loop.add(bead.build(lacquer))
    joint.add(loop)
    root.add(joint)
  }
  root.add(rim.build(lacquer))
}
export function mask() {
  const root = new Group(),
    levels = new LOD(),
    cloth = brocade(),
    skin = pigment()
  // One pair of meshes for all five performers. Distant silhouettes retain
  // the same profile, hat patterns, blossoms, and eye and beard placements.
  for (const far of [false, true]) {
    const head = carving(skin, far)
    courtHat(head, cloth, far)
    headdress(head, far)
    levels.addLevel(head, far ? 5.35 : 0)
  }
  root.add(levels)
  root.scale.setScalar(0.001365)
  return root
}
