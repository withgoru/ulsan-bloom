import { DoubleSide, MeshBasicMaterial, type Scene } from 'three'
import { arches, archHeight, distance, milkyWay, random } from '../world.ts'
import { heronBase, roadPiers } from '../places.ts'
import { sheet, type Pen } from '../canvas.ts'
import { Batch, color, v } from './mesh.ts'
import { shadow } from './terrain.ts'
import { Structure } from './structure.ts'

const steel = '#f5f5ee',
  silver = '#9db0b3'
const sides = [-1, 1]

function heron(m: Structure, x: number, z: number) {
  const stone = '#aeafaa'
  m.box(x, 0.42, z, 0.53, 0.84, 0.61, stone)
  m.box(x, 0.89, z, 0.64, 0.1, 0.69, '#c8c2b3')
  const c = sheet(120, 400)
  c.fillStyle = '#233639'
  c.fillRect(0, 0, 120, 400)
  c.fillStyle = '#fff7dd'
  c.font = 'bold 66px GardenSans'
  c.textAlign = 'center'
  Array.from('십리대밭교').forEach((t, i) => c.fillText(t, 60, 67 + i * 74))
  m.panel(c.canvas, x - 0.269, 0.45, z, 0.23, 0.73, -Math.PI / 2)

  const bird = '#f4eee0'
  m.ellipsoid(v(x, 1.03, z), 0.33, 0.14, 0.23, color('#87938b'))
  for (const dz of [-0.06, 0.06]) m.pole(v(x + 0.1, 1.1, z + dz), v(x, 1.34, z + dz), 0.022, 0.019, '#5c625b')
  m.ellipsoid(v(x, 1.34, z), 0.23, 0.13, 0.14, color(bird), 10, 6)
  const neck = [
    v(x - 0.12, 1.37, z),
    v(x - 0.21, 1.52, z),
    v(x - 0.1, 1.72, z),
    v(x - 0.14, 1.88, z),
    v(x - 0.26, 1.97, z),
  ]
  for (let i = 0; i < 4; i++) {
    m.pole(neck[i], neck[i + 1], 0.079 - i * 0.009, 0.07 - i * 0.009, bird, 10)
    m.ellipsoid(neck[i + 1], 0.07 - i * 0.009, 0.07 - i * 0.009, 0.07 - i * 0.009, color(bird))
  }
  m.ellipsoid(neck[4], 0.11, 0.067, 0.071, color(bird))
  m.pole(v(x - 0.32, 1.98, z), v(x - 0.58, 2.07, z), 0.04, 0.002, '#be8b43')
  for (const s of sides) {
    m.ellipsoid(v(x - 0.295, 1.994, z + s * 0.061), 0.014, 0.014, 0.014, color('#252a23'))
    const joint = v(x + 0.05, 1.67, z + s * 0.27)
    m.pole(v(x - 0.05, 1.36, z + s * 0.1), joint, 0.112, 0.132, bird, 10)
    for (let i = 0; i < 8; i++) {
      const a = i / 7
      m.pole(
        v(x - 0.018 + a * 0.158, 1.66 - a * 0.13, z + s * 0.23),
        v(x + 0.18 + a * 0.32, 2.05 - a * 0.51, z + s * (0.54 + a * 0.08)),
        0.064,
        0.009,
        color(bird, 1 - a * 0.18),
      )
    }
  }
}

export function archBridge(scene: Scene, floor: Pen) {
  const m = new Structure(),
    a = arches.points[0],
    length = distance(a, arches.points.at(-1)!),
    r = arches.width / 2
  const rand = random(349)
  const deck = (x: number, z: number, dy = 0) => v(x, archHeight(x) + dy, z)
  const boards = 116
  for (let i = 0; i < boards; i++) {
    const x = (length * i) / boards,
      next = (length * (i + 1)) / boards
    const wood = color('#977357', 0.79 + rand() * 0.3)
    m.quad(deck(x, -r), deck(x, r), deck(next, r), deck(next, -r), wood, color(wood, 0.91))
    m.quad(
      deck(x, -r, 0.004),
      deck(x, r, 0.004),
      deck(x + 0.014, r, 0.004),
      deck(x + 0.014, -r, 0.004),
      color('#4c4038'),
    )
    if (i % 5 === 0) m.box(x, archHeight(x) - 0.24, 0, 0.11, 0.18, 2 * r + 0.54, '#b2b6ad')
    // Grain and slight wear at the edge of the deck.
    m.quad(
      deck(x, r, 0.008),
      deck(x, r - 0.56, 0.008),
      deck(x + 0.04, r - 0.56, 0.008),
      deck(x + 0.04, r, 0.008),
      color(wood, 0.79),
    )
    m.quad(
      deck(x, r - 0.64, 0.008),
      deck(x, r - 0.56, 0.008),
      deck(next, r - 0.56, 0.008),
      deck(next, r - 0.64, 0.008),
      color(wood, 0.83),
    )
  }
  const mid = length * 0.39
  for (const s of sides) {
    const z = s * (r - 0.11)
    const profile = (t: number, y: number) =>
      Array.from({ length: 33 }, (_, i) => deck((length * i) / 32, t, y))
    m.girder(profile(r * s, -0.14), v(0, 0, 1), 0.23, 0.32, steel)
    m.girder(profile(z, 0.98), v(0, 0, 1), 0.102, 0.085, '#b5845c')
    for (const h of [0.14, 0.81]) m.girder(profile(z, h), v(0, 0, 1), 0.064, 0.043, '#966846')
    for (let i = 0; i <= 148; i++) {
      const x = (i * length) / 148
      if (i % 8 === 0) {
        m.box(x, archHeight(x) + 0.53, z, 0.108, 1.06, 0.108, '#805639')
        m.box(x, archHeight(x) + 1.06, z, 0.14, 0.034, 0.14, '#dbc096')
      } else m.pole(deck(x, z, 0.12), deck(x, z, 0.81), 0.021, 0.021, '#a67551', 5)
    }
    // Each of the twin ribs sits over the centre line. Hangers fan out to the deck.
    for (const small of [true, false]) {
      const reach = small ? mid - 0.2 : length - mid
      const pos = (t: number) => {
        const x = mid + (small ? -1 : 1) * reach * t
        const h = small ? 5.33 * (1 - (1 - t) ** 2) : 5.38 * 4 * t * (1 - t)
        return deck(x, s * (0.69 + (1 - h / 5.38) ** 3 * 1.49), h - 0.035)
      }
      m.girder(
        Array.from({ length: 41 }, (_, i) => pos(i / 40)),
        v(0, 0, 1),
        0.27,
        0.38,
        steel,
      )
      const count = small ? 8 : 14
      for (let i = 1; i < count; i++) {
        const top = pos(i / count)
        const foot = deck(top.x, s * (r + 0.07))
        m.pole(top, foot, 0.019, 0.019, silver, 6)
        m.pole(foot, foot.clone().lerp(top, 0.19), 0.039, 0.03, '#849799', 6)
        if (s === 1 && i % 2 === 0) m.box(top.x, top.y, 0, 0.135, 0.21, 2 * top.z, '#d5d9d6')
      }
    }
    // Split pier with an open arch between the two flaring legs.
    const pierZ = s * (r - 0.1)
    m.box(mid, -0.23, pierZ, 1.28, 0.5, 0.76, '#c7c6b5')
    m.girder([v(mid, 0, pierZ), v(mid, 0.43, pierZ), v(mid, 0.9, pierZ)], v(0, 0, 1), 0.73, 0.72, steel)
    for (const dx of sides)
      m.girder(
        [v(mid, 0.02, pierZ), v(mid + dx * 0.43, 0.68, pierZ), v(mid + dx * 1.67, 0.96, pierZ)],
        v(0, 0, 1),
        0.69,
        0.41,
        steel,
      )
    m.girder(
      Array.from({ length: 18 }, (_, i) => {
        const t = ((i / 17) * Math.PI) / 2
        return v(mid, 0.92 * Math.sin(t), s * (1.75 * Math.cos(t)))
      }),
      v(1, 0, 0),
      0.75,
      0.26,
      '#cecfbf',
    )
  }
  const hoop = Array.from({ length: 49 }, (_, i) => {
    const t = (Math.PI * i) / 48
    return v(0.65 + Math.sin(t) * 0.76, 5.39 * Math.sin(t) + 0.07, 2.34 * Math.cos(t))
  })
  m.girder(hoop, v(1, 0, 0), 0.29, 0.27, '#168e85')
  m.girder(
    hoop.map((pt) => pt.clone().add(v(-0.146, 0.036, 0))),
    v(1, 0, 0),
    0.019,
    0.031,
    '#72c6b9',
  )
  heron(m, heronBase.x, heronBase.z)
  shadow(floor, a.x + 0.45, a.z - 1.94, 1.35, 0.58)
  m.show(scene, a)
}

export function milkyBridge(scene: Scene, floor: Pen) {
  const m = new Structure(),
    glass = new Batch(),
    a = milkyWay.points[0],
    b = milkyWay.points.at(-1)!
  const angle = Math.atan2(b.z - a.z, b.x - a.x),
    len = distance(a, b),
    r = milkyWay.width / 2
  // The upper roadway is offset from the pedestrian deck at both entrances.
  const highway = len + 39
  m.box(len / 2, 4.22, 0, highway, 0.72, 7.5, '#d5cfbd')
  m.box(len / 2, 4.61, 0, highway, 0.13, 7.71, '#958f84')
  for (let z = -3; z <= 3; z += 1.5) m.box(len / 2, 3.84, z, highway, 0.33, 0.35, '#bfb9ac')
  for (const s of sides) {
    const z = s * 3.67
    m.box(len / 2, 4.8, z, highway, 0.38, 0.33, '#ccc9b9')
    m.box(len / 2, 5.47, z, highway, 0.081, 0.11, silver)
    for (let x = -19; x < highway - 20; x += 1.35) m.box(x, 5.16, z, 0.065, 0.58, 0.065, silver)
  }
  for (const { x, z } of roadPiers) {
    m.box(x, 1.55, z, 1.5, 4.59, 1.7, '#c7c5b5')
    if (z > 0) m.box(x, 3.18, 0, 1.95, 1.04, 6.5, '#d0cbb9')
  }
  const gap = 0.86,
    wood = random(515)
  for (let i = 0; i < 176; i++) {
    const x = (len * i) / 176,
      end = (len * (i + 1)) / 176
    for (const s of sides) {
      const d = i < 22 || i >= 154 ? 0 : gap
      const base = color('#855f4d', 0.63 + wood() * 0.27)
      m.quad(
        v(x, 0.105, s * d),
        v(end, 0.105, s * d),
        v(end, 0.105, s * r),
        v(x, 0.105, s * r),
        base,
        color(base, 1.21),
      )
      m.quad(
        v(x, 0.107, s * d),
        v(x + 0.011, 0.107, s * d),
        v(x + 0.011, 0.107, s * r),
        v(x, 0.107, s * r),
        color('#382d29'),
      )
    }
  }
  for (const s of sides) {
    const z = (r - 0.14) * s
    m.box(len / 2, -0.042, r * s, len, 0.31, 0.15, '#bdc5c2')
    m.box(len / 2, 0.31, z, len, 0.068, 0.069, steel)
    m.box(len / 2, 1.18, z, len, 0.08, 0.091, steel)
    m.pole(v(0, 0.9, z - 0.065 * s), v(len, 0.9, z - 0.065 * s), 0.041, 0.041, '#b5bab4', 8)
    for (let i = 0; i <= 240; i++) m.box((len * i) / 240, 0.73, z, 0.028, 0.91, 0.035, steel)
    for (let i = 0; i <= 16; i++) {
      const x = (i * len) / 16
      m.box(x, 1.95, z, 0.24, 3.74, 0.24, steel)
      m.box(x, 3.63, z, 0.37, 0.21, 0.37, '#d8d4c4')
      m.box(x, 0.16, z, 0.36, 0.11, 0.34, silver)
      for (const y of [1.54, 3.42]) m.box(x, y, z, 0.248, 0.032, 0.248, '#7a7e76')
      m.box(x, 2.08, z - 0.162 * s, 0.164, 0.29, 0.094, '#494c48')
      m.box(x, 1.929, z - 0.162 * s, 0.156, 0.019, 0.085, '#fff2c8')
      if (s === 1) m.box(x, 3.61, 0, 0.25, 0.19, 6.6, '#c5bfae')
      if (!i) continue
      const cable = (k: number) => v(x + ((k / 12 - 1) * len) / 16, 1.36 + 0.42 * (k / 6 - 1) ** 2, z)
      for (let k = 0; k < 12; k++) m.pole(cable(k), cable(k + 1), 0.038, 0.038, '#8e8e81', 6)
    }
    m.box(len / 2, 0.084, gap * s, len * 0.75, 0.08, 0.064, silver)
    m.box(len / 2, -0.092, gap * s, len * 0.75, 0.27, 0.063, '#486c64')
  }
  for (let i = 0; i <= 32; i++) {
    const x = len * (0.125 + (0.75 * i) / 32)
    m.box(x, 0.065, 0, 0.035, 0.098, gap * 2.03, '#789b90')
    if (i % 4 === 0) m.box(x, -0.11, 0, 0.12, 0.13, r * 2, '#4e695f')
    if (!i) continue
    const prev = x - (len * 0.75) / 32
    glass.quad(
      v(prev, 0.105, -gap),
      v(x, 0.105, -gap),
      v(x, 0.105, gap),
      v(prev, 0.105, gap),
      color('#4c9985'),
      color('#9ed7b9'),
    )
    for (const z of [-0.64, 0.52]) {
      glass.quad(
        v(prev, 0.107, z),
        v(x, 0.107, z + 0.05),
        v(x, 0.107, z + 0.095),
        v(prev, 0.107, z + 0.021),
        color('#d4f8e8'),
      )
    }
  }
  m.box(len / 2, 0.079, 0, 0.75 * len, 0.061, 0.041, '#77a699')
  m.root.add(
    glass.build(
      new MeshBasicMaterial({
        vertexColors: true,
        side: DoubleSide,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      }),
    ),
  )
  for (let x = -16; x < len + 18; x += 1.7)
    shadow(floor, a.x + x * Math.cos(angle), a.z + x * Math.sin(angle), 5, 0.35)
  m.show(scene, a, angle)
}
