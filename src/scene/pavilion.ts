import type { Scene, Vector3 } from 'three'
import { type Pen, sheet } from '../canvas.ts'
import { pavilion, random } from '../world.ts'
import { color, v } from './mesh.ts'
import { Structure } from './structure.ts'
import { shadow } from './terrain.ts'

const wood = '#805037',
  edge = '#aa734a',
  dark = '#553127',
  tile = '#43484a',
  stone = '#aa9e8a'
const sides = [-1, 1]

function tiledRoof(m: Structure) {
  // A hipped and gabled roof. The long slopes turn upwards at the four
  // corners. The short hips start lower, leaving a triangular timber gable.
  const hip = 0.4
  const slope = (u: number, t: number, s: number) => {
    const flare = Math.max(0, (t - hip) / (1 - hip))
    const lift = 0.44 * Math.abs(u) ** 3 * t + 0.1 * Math.abs(u) ** 5
    return v(u * (2.96 + flare * 1.36), 3.51 + 1.83 * (1 - t) ** 1.82 + lift, s * 3.15 * t)
  }
  const ridge = (pt: (t: number) => Vector3, r: number) => {
    for (let i = 0; i < 14; i++) {
      const a = pt(i / 14),
        b = pt((i + 1) / 14)
      m.pole(a, b, r, r, '#757971', 9)
      m.pole(
        a.clone().add(v(0, r * 0.78, 0)),
        b.clone().add(v(0, r * 0.78, 0)),
        r * 0.56,
        r * 0.56,
        '#535956',
        8,
      )
    }
  }
  function cover(pt: (u: number, t: number) => Vector3, n: number, out: Vector3) {
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1,
        next = ((i + 1) / n) * 2 - 1
      const shade = color(tile, 1 + Math.sin(i * 16) * 0.12)
      for (let j = 0; j < 10; j++) {
        const t = j / 10,
          a = pt(u, t),
          b = pt(u, t + 0.1)
        if (i < n) m.quad(a, pt(next, t), pt(next, t + 0.1), b, shade, color(shade, 1.27))
        m.pole(a, b, 0.042, 0.043, '#697071', 6)
      }
      const e = pt(u, 1),
        ext = e.clone().addScaledVector(out, 0.076)
      m.pole(e, ext, 0.061, 0.059, '#454d52', 8)
      m.ellipsoid(ext, 0.058, 0.056, 0.057, color('#828884'), 8, 4)
      m.ellipsoid(ext.clone().addScaledVector(out, 0.037), 0.027, 0.027, 0.027, color('#444848'), 6, 3)
      if (i === n) continue
      const f = pt(next, 1)
      m.quad(
        e,
        f,
        f.clone().add(v(0, -0.13, 0)),
        e.clone().add(v(0, -0.13, 0)),
        color('#a2a49a'),
        color('#847d71'),
      )
      const below = (p: Vector3) => p.clone().add(v(0, -0.15, 0))
      const a = below(pt(u, 0)),
        b = below(pt(next, 0))
      m.quad(a, b, below(f), below(e), color('#3b241b'), color('#633c26'))
      if (i % 2 === 0) {
        const toe = e
          .clone()
          .add(v(0, -0.19, 0))
          .addScaledVector(out, -0.05)
        const beamStart = a
          .clone()
          .lerp(toe, 0.4)
          .add(v(0, -0.13, 0))
        m.pole(beamStart, toe, 0.068, 0.059, wood, 8)
        m.ellipsoid(toe, 0.053, 0.053, 0.053, color('#c58f5a'))
        const tail = toe
          .clone()
          .add(v(0, -0.14, 0))
          .addScaledVector(out, -0.28)
        m.pole(beamStart.clone().add(v(0, -0.14, 0)), tail, 0.086, 0.074, '#61351d', 8)
        m.ellipsoid(tail, 0.068, 0.068, 0.068, color('#9f6e42'))
      }
    }
  }
  for (const s of sides) {
    cover((u, t) => slope(u, t, s), 56, v(0, 0, s))
    const side = (u: number, t: number) => {
      const at = slope(1, hip + t * (1 - hip), 1)
      return v(at.x * s, at.y - 0.48 * t * (1 - Math.abs(u) ** 3), at.z * u)
    }
    cover(side, 32, v(s, 0, 0))
    for (const k of sides) {
      const tip = slope(s, 0, k),
        base = slope(s, hip, k),
        bottom = side(0, 0)
      m.quad(tip, base, bottom, tip, color(dark), color(wood))
      m.pole(tip, base, 0.11, 0.09, edge)
      m.pole(bottom, tip, 0.075, 0.065, edge)
      ridge((t) => slope(s, t * hip, k), 0.089)
      ridge((t) => side(k, t).add(v(0, 0.049 + 0.19 * t ** 8, 0)), 0.108)
      const tipEnd = side(k, 1).add(v(0, 0.273, 0))
      m.pole(tipEnd.clone().add(v(-s * 0.15, -0.15, -k * 0.11)), tipEnd, 0.105, 0.034, '#575e59', 8)
    }
    m.pole(side(-1, 0), side(1, 0), 0.13, 0.13, '#737772', 8)
    m.pole(slope(s, 0, 1), slope(s, 0, 1).add(v(0, 0.37, 0)), 0.14, 0.045, tile, 8)
  }
  ridge((t) => slope(2 * t - 1, 0, 1).add(v(0, 0.095, 0)), 0.135)
}

export function manhoejeong(scene: Scene, floor: Pen) {
  const m = new Structure(),
    rng = random(392)
  const bays = [-3.14, -1.047, 1.047, 3.14]
  // Timber floor raised on ten stone footings. The centre stairs are stone,
  // with wider wooden steps alongside them, as seen from the approach.
  m.box(0, 0.565, 0, 6.82, 0.24, 4.58, dark)
  for (let i = 0; i < 26; i++) {
    const d = 4.6 / 26,
      z = -2.3 + d * (i + 0.5)
    for (let j = 0; j < 3; j++) {
      m.box((j - 1) * 2.27, 0.697, z, 2.26, 0.046, d - 0.009, color('#ac7a54', 0.73 + rng() * 0.29))
    }
  }
  for (const x of bays) m.box(x, 0.692, 0, 0.115, 0.062, 4.61, wood)
  for (let i = 0; i < 5; i++) {
    const z = -3.36 + i * 0.262,
      y = 0.134 * (i + 1)
    for (let k = 0; k < 5; k++) {
      m.box((k - 2) * 0.41, y / 2, z, 0.399, y, 0.26, color(stone, 0.66 + 0.35 * rng()))
    }
    m.box(-2.135, y / 2, z, 2.19, y, 0.262, '#785338')
    m.box(-2.135, y, z - 0.027, 2.23, 0.043, 0.299, '#a67952')
  }

  function pillar(x: number, z: number) {
    m.box(x, 0.18, z, 0.44, 0.34, 0.44, stone)
    m.pole(v(x, 0.34, z), v(x, 3.08, z), 0.163, 0.136, wood, 12)
    m.box(x, 2.864, z, 0.35, 0.086, 0.36, edge)
    m.box(x, 2.966, z, 0.42, 0.128, 0.48, dark)
    m.box(x, 3.04, z, 0.62, 0.09, 0.376, wood)
    for (const s of sides) {
      m.box(x + s * 0.215, 2.92, z, 0.14, 0.093, 0.19, wood)
      m.pole(v(x + s * 0.1, 2.83, z), v(x + s * 0.38, 3.07, z), 0.063, 0.098, wood)
      m.pole(v(x, 2.87, z + s * 0.11), v(x, 3.14, z + s * 0.43), 0.088, 0.125, '#734326')
      m.box(x, 3.13, z + s * 0.37, 0.25, 0.082, 0.41, edge)
    }
  }
  for (const s of sides) {
    pillar(3.14 * s, 0)
    for (const x of bays) pillar(x, 2.04 * s)
    m.box(0, 3.175, s * 2.04, 6.92, 0.25, 0.23, '#693b24')
    m.box(0, 3.29, s * 2.12, 6.94, 0.04, 0.15, edge)
    m.box(3.14 * s, 3.236, 0, 0.21, 0.213, 4.68, wood)
    m.box(0, 3.63, s, 6.49, 0.22, 0.225, wood)
  }
  for (const x of bays) {
    m.box(x, 3.357, 0, 0.255, 0.24, 4.88, wood)
    m.box(x, 3.58, 0, 0.17, 0.224, 2.47, dark)
    m.box(x, 3.91, 0, 0.19, 0.64, 0.2, wood)
    m.box(x, 4.18, 0, 0.19, 0.12, 1.14, edge)
  }
  m.box(0, 4.31, 0, 6.32, 0.19, 0.21, wood)
  // Shadowed planks seen from inside the pavilion.
  for (let k = 0; k < 23; k++) {
    const z = (k - 11) * 0.185
    m.box(0, 3.39 + (2.1 - Math.abs(z)) * 0.47, z, 6.23, 0.066, 0.188, color('#663f27', 0.69 + rng() * 0.3))
  }
  for (const s of sides) {
    for (let i = 0; i < 18; i++) m.box(s * 3.14, 0.98, (i - 8.5) * 0.224, 0.054, 0.47, 0.047, wood)
    for (const y of [0.86, 1.24]) m.box(s * 3.14, y, 0, 0.094, 0.083, 4.09, edge)
  }
  for (let i = 0; i < 29; i++) m.box((i - 14) * 0.21, 0.98, 2.04, 0.047, 0.47, 0.054, wood)
  for (const y of [0.86, 1.24]) m.box(0, y, 2.04, 6.28, 0.083, 0.094, edge)
  tiledRoof(m)
  const plaque = sheet(768, 208)
  plaque.fillStyle = '#231e1a'
  plaque.fillRect(0, 0, 768, 208)
  plaque.lineWidth = 5
  plaque.strokeStyle = '#a67a45'
  plaque.strokeRect(9, 9, 750, 190)
  plaque.fillStyle = '#f7d992'
  plaque.font = '700 151px GardenSans'
  plaque.textAlign = 'center'
  plaque.fillText('晩  悔  亭', 384, 159)
  m.box(0, 2.93, -2.243, 1.92, 0.547, 0.078, '#39261c')
  m.panel(plaque.canvas, 0, 2.93, -2.287, 1.88, 0.512, Math.PI)
  shadow(floor, pavilion.x, pavilion.z, 6.1, 0.91)
  shadow(floor, pavilion.x + 0.9, pavilion.z - 1.1, 5.5, 0.75)
  m.show(scene, pavilion, Math.atan2(0.8, 0.6))
}
